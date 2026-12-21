import "../../fonts";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { Plot } from "../../components/Plot";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TakeawayCard } from "../../components/TakeawayCard";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { cosine, EMB, EMB_CODE, EMB_OUTPUT } from "./data";
import { TokenChips } from "./parts";

export const CHATGPT_EMB_ID = "chatgpt-embeddings";
const W = 900;
const MAP_H = Math.round(((W - 140) / 10) * 7 + 114); // equal scales on both axes
const ORANGE = "#ff9f43";
const WORD_COLORS: Record<string, string> = { roi: COLORS.yellow, reine: COLORS.yellow, homme: COLORS.blue, femme: COLORS.blue, chat: ORANGE, chien: ORANGE };

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Un mot = " }, { text: "un vecteur", color: COLORS.yellow }],
  [{ text: "La carte " }, { text: "du sens", color: COLORS.green }],
  [{ text: "La similarité " }, { text: "cosinus", color: ORANGE }],
  [{ text: "Le calcul " }, { text: "magique", color: COLORS.yellow }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

type MapState = {
  wordsIn: Record<string, number>;
  clusters: number;
  angle: number; // chat/chien arrows + arc
  analogy: [number, number, number]; // −homme arrow, +femme arrow, landing glow
};

const EmbMap: React.FC<{ s: MapState; height?: number }> = ({ s, height = MAP_H }) => (
  <Plot
    width={W}
    height={height}
    xDomain={[0, 10]}
    yDomain={[0, 7]}
    xTicks={[0, 2, 4, 6, 8, 10]}
    yTicks={[0, 2, 4, 6]}
    xLabel="dimension 1"
    yLabel="dimension 2"
    children={(sc) => {
      const P = (v: [number, number]) => [sc.sx(v[0]), sc.sy(v[1])] as const;
      const arrow = (a: [number, number], b: [number, number], color: string, amount: number, key: string) => {
        if (amount <= 0) return null;
        const [x1, y1] = P(a);
        const [x2f, y2f] = P(b);
        const x2 = x1 + (x2f - x1) * Math.min(1, amount);
        const y2 = y1 + (y2f - y1) * Math.min(1, amount);
        const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        return (
          <g key={key}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={6} strokeLinecap="round" />
            <polygon points="0,-12 22,0 0,12" fill={color} transform={`translate(${x2} ${y2}) rotate(${ang})`} />
          </g>
        );
      };
      const [ox, oy] = P([0, 0]);
      const r = 150;
      const a1 = Math.atan2(EMB.chat[1], EMB.chat[0]);
      const a2 = Math.atan2(EMB.chien[1], EMB.chien[0]);
      return (
        <>
          {s.clusters > 0 ? (
            <>
              <ellipse cx={sc.sx(7.5)} cy={sc.sy(2)} rx={(sc.sx(1.4) - sc.sx(0))} ry={(sc.sy(0) - sc.sy(1.6))} fill={ORANGE} opacity={0.16 * s.clusters} stroke={ORANGE} strokeOpacity={0.5 * s.clusters} strokeWidth={3} />
              <ellipse cx={sc.sx(5)} cy={sc.sy(4)} rx={(sc.sx(0.8) - sc.sx(0))} ry={(sc.sy(0) - sc.sy(2.7))} fill={COLORS.yellow} opacity={0.12 * s.clusters} stroke={COLORS.yellow} strokeOpacity={0.5 * s.clusters} strokeWidth={3} />
            </>
          ) : null}
          {s.angle > 0 ? (
            <g opacity={Math.min(1, s.angle)}>
              {arrow([0, 0], EMB.chat, ORANGE, s.angle, "a-chat")}
              {arrow([0, 0], EMB.chien, ORANGE, s.angle, "a-chien")}
              <path d={`M ${ox + r * Math.cos(a1)} ${oy - r * Math.sin(a1)} A ${r} ${r} 0 0 0 ${ox + r * Math.cos(a2)} ${oy - r * Math.sin(a2)}`} fill="none" stroke={COLORS.yellow} strokeWidth={5} />
            </g>
          ) : null}
          {arrow(EMB.roi, [EMB.roi[0] - EMB.homme[0], EMB.roi[1] - EMB.homme[1]], COLORS.red, s.analogy[0], "minus")}
          {arrow([EMB.roi[0] - EMB.homme[0], EMB.roi[1] - EMB.homme[1]], EMB.reine, COLORS.green, s.analogy[1], "plus")}
          {s.analogy[2] > 0 ? <circle cx={sc.sx(EMB.reine[0])} cy={sc.sy(EMB.reine[1])} r={34 + 10 * Math.min(1, s.analogy[2])} fill="none" stroke={COLORS.green} strokeWidth={6} opacity={Math.min(1, s.analogy[2])} /> : null}
          {Object.entries(EMB).map(([w, v]) => {
            const a = s.wordsIn[w] ?? 0;
            return a > 0 ? <circle key={w} cx={sc.sx(v[0])} cy={sc.sy(v[1])} r={18 * Math.min(1.2, a)} fill={WORD_COLORS[w]} stroke="white" strokeWidth={4} /> : null;
          })}
        </>
      );
    }}
    overlay={(sc) => (
      <>
        {Object.entries(EMB).map(([w, v]) => {
          const a = s.wordsIn[w] ?? 0;
          return a > 0 ? (
            <div key={w} style={{ position: "absolute", left: sc.sx(v[0]) + 24, top: sc.sy(v[1]) - 22, fontFamily: FONT_UI, fontWeight: 900, fontSize: 32, color: WORD_COLORS[w], opacity: Math.min(1, a * 1.4), textShadow: "0 0 8px black" }}>
              {w}
            </div>
          ) : null;
        })}
        {s.analogy[0] > 0.9 ? (
          <div style={{ position: "absolute", left: sc.sx(4.5) - 150, top: sc.sy(3) - 20, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 30, color: COLORS.red, textShadow: "0 0 8px black" }}>− homme</div>
        ) : null}
        {s.analogy[1] > 0.9 ? (
          <div style={{ position: "absolute", left: sc.sx(4.6) + 20, top: sc.sy(0.9) - 10, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 30, color: COLORS.green, textShadow: "0 0 8px black" }}>+ femme</div>
        ) : null}
      </>
    )}
  />
);

export const EmbeddingsVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 7);
  const [s1, s2, s3, s4, s5, s6, s7] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));
  const all = Object.fromEntries(Object.keys(EMB).map((w) => [w, 1]));
  const none: MapState = { wordsIn: {}, clusters: 0, angle: 0, analogy: [0, 0, 0] };

  // ---- Hook (1) -----------------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const hookWords = Object.fromEntries(Object.keys(EMB).map((w, i) => [w, popRaw(cue(s1.start + 10 + i * 8, "pop", { volume: 0.25 }))]));
  const similar = ding(at(s1, "ressemblent", 0.4));
  const introIn = pop(at(s1, "aujourdhui", 0.65));
  const topicAt = at(s1, "embeddings", 0.85);
  "EMBEDDINGS".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Word → vector (2) ---------------------------------------------------------------------
  const V = scene(s2.start, s3.start);
  const chipIn = pop(s2.start + 8);
  const vecIn = ding(at(s2, "vecteur", 0.15));
  const longIn = pop(at(s2, "milliers", 0.7));
  const twoIn = pop(at(s2, "deux", 0.95));

  // ---- Map (3), cosine (4), analogy (5) ----------------------------------------------------------
  const M = scene(s3.start, s6.start);
  const mapWords: Record<string, number> = {
    chat: pop(at(s3, "chat", 0.5)),
    chien: pop(at(s3, "chien", 0.55)),
    roi: pop(at(s3, "roi", 0.75)),
    reine: pop(at(s3, "reine", 0.8)),
    homme: frame >= s5.start ? 1 : popRaw(s3.start + 20),
    femme: frame >= s5.start ? 1 : popRaw(s3.start + 26),
  };
  const map: MapState = {
    wordsIn: mapWords,
    clusters: ease(at(s3, "proches", 0.3)) * (frame < s4.start ? 1 : 0.4),
    angle: frame >= s4.start && frame < s5.start ? ease(cue(at(s4, "angle", 0.2), "whoosh"), 30) : 0,
    analogy: [
      ease(cue(at(s5, "moins", 0.5), "whoosh"), 30),
      ease(cue(at(s5, "plus", 0.7), "whoosh"), 30),
      ding(at(s5, "reine", 0.9)),
    ],
  };
  const cosIn = ding(at(s4, "quatrevingtseize", 0.8));
  const formulaIn = pop(at(s4, "cosinus", 0.45));

  // ---- Code (6) ------------------------------------------------------------------------------------
  const K = scene(s6.start, s7.start);
  const starts = scheduleTyping(EMB_CODE, s6.start + 6, 0.22);
  const typingEnd = starts[EMB_CODE.length - 1] + EMB_CODE[EMB_CODE.length - 1].length * 0.22;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, "python embeddings.py");
  const outAt = [Math.max(cmdDone + 6, at(s6, "cosinus", 0.4)), Math.max(cmdDone + 12, at(s6, "reine", 0.95))];
  outAt.forEach((o) => cue(o, "tick"));

  // ---- Takeaway (7) --------------------------------------------------------------------------------
  const T = scene(s7.start, durationInFrames + 100);
  const cardAt = [cue(at(s7, "embedding", 0.2), "pop"), cue(at(s7, "position", 0.4), "pop")];
  const tomorrow = pop(at(s7, "demain", 0.55));
  const sub = pop(at(s7, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const mono = (text: React.ReactNode, amount: number, size = 40, color = "white") => (
    <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size, color, textAlign: "center", whiteSpace: "nowrap", opacity: Math.min(1, amount * 1.4) }}>{text}</div>
  );
  const fake = [0.12, -0.83, 0.44, 0.07, -0.21, 0.95, -0.4, 0.31];

  let card: React.ReactNode = null;
  if (frame < s4.start) {
    card = big(<>sens proche = <span style={{ color: COLORS.green }}>positions proches</span></>, "white", ease(at(s3, "proches", 0.3)), 38);
  } else if (frame < s5.start) {
    card = (
      <InfoCard label="SIMILARITÉ COSINUS" color={ORANGE}>
        {mono(<>cos(chat, chien) = <span style={{ color: COLORS.yellow }}>{fr(cosine(EMB.chat, EMB.chien), 2)}</span></>, Math.max(formulaIn, cosIn), 42)}
        {big("1 = même direction · 0 = aucun rapport", "#c9d1d9", formulaIn, 26)}
      </InfoCard>
    );
  } else {
    card = (
      <InfoCard label="L'ANALOGIE" color={COLORS.green}>
        {mono(
          <>
            roi <span style={{ color: COLORS.red, opacity: map.analogy[0] }}>− homme</span> <span style={{ color: COLORS.green, opacity: map.analogy[1] }}>+ femme</span>{" "}
            <span style={{ opacity: map.analogy[2] }}>= <span style={{ color: COLORS.yellow }}>reine</span></span>
          </>,
          1,
          44,
        )}
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 22, alignItems: "center" }}>
          <EmbMap s={{ ...none, wordsIn: hookWords, clusters: ease(at(s1, "chien", 0.5)) }} height={MAP_H} />
          <Pill text="CHAT ≈ CHIEN ? COMMENT IL LE SAIT ?" color={COLORS.yellow} amount={similar} fontSize={32} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="EMBEDDINGS" size={96} />
        </div>
      ) : null}

      {V.visible ? (
        <div style={{ ...V.style, gap: 34, top: 290 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 30 }}>
            <TokenChips tokens={["chat"]} ins={[chipIn]} size={60} />
            <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 70, color: "#8b949e", opacity: vecIn }}>→</span>
            {mono(<span style={{ color: ORANGE }}>[8, 1]</span>, vecIn, 70)}
          </div>
          {big("une liste de nombres = une position sur une carte", "#c9d1d9", vecIn, 32)}
          <InfoCard label="DANS CHATGPT (EXEMPLE ILLUSTRATIF)" color={COLORS.blue} style={{ opacity: Math.min(1, longIn * 1.4) }}>
            <div style={{ fontFamily: FONT_CODE, fontSize: 30, color: "#c9d1d9", whiteSpace: "nowrap", overflow: "hidden" }}>
              [{fake.map((x) => fr(x, 2)).join(", ")}, … ]
            </div>
            {big("des MILLIERS de nombres par mot", COLORS.blue, longIn, 32)}
          </InfoCard>
          <Pill text="ICI, ON EN GARDE 2 → ON PEUT LES DESSINER" color={COLORS.yellow} amount={twoIn} fontSize={30} />
        </div>
      ) : null}

      {M.visible ? (
        <div style={{ ...M.style, gap: 18 }}>
          <EmbMap s={map} />
          {card}
        </div>
      ) : null}

      {K.visible ? (
        <div style={{ ...K.style, gap: 22, top: 220 }}>
          <CodeRun
            lines={EMB_CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.22 }))}
            fileName="embeddings.py"
            fontSize={28}
            lineHeight={44}
            statusText="Python 3.12   NumPy"
            terminal={{ at: terminalAt, command: "python embeddings.py", outputs: EMB_OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? ORANGE : COLORS.yellow })) }}
          />
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          <EmbMap s={{ ...none, wordsIn: all, clusters: 1, analogy: [1, 1, 1] }} height={560} />
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="EMBEDDING" detail="Le sens d'un mot devient une position" />
          <TakeawayCard at={cardAt[1]} color={ORANGE} label="COSINUS" detail="L'angle mesure la ressemblance" />
          <Pill text="DEMAIN : COMMENT CHATGPT A ÉTÉ ENTRAÎNÉ" color={COLORS.yellow} amount={tomorrow} fontSize={28} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
