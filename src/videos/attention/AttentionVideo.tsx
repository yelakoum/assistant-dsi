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
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { KineticWord } from "../entropy/Visuals";
import { ATTENTION, CHAT, CODE, COMMAND, FILE_NAME, IL, KEYS, OUTPUT, QUERY, SCORES, WORDS } from "./data";

export const ATTENTION_ID = "attention";
const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "« il » = " }, { text: "qui ?", color: COLORS.yellow }],
  [{ text: "Query " }, { text: "& Key", color: COLORS.blue }],
  [{ text: "Les " }, { text: "scores", color: COLORS.yellow }],
  [{ text: "La " }, { text: "softmax", color: COLORS.green }],
  [{ text: "Les " }, { text: "values", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

// Chip layout for "le chat boit son lait / car il a soif".
const ROWS = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8],
];
const chipW = (i: number) => 40 + WORDS[i].length * 26;
const layout = (() => {
  const pos: { x: number; y: number; w: number }[] = [];
  ROWS.forEach((row, r) => {
    const total = row.reduce((a, i) => a + chipW(i), 0) + (row.length - 1) * 18;
    let x = (W - total) / 2;
    row.forEach((i) => {
      pos[i] = { x, y: 70 + r * 120, w: chipW(i) };
      x += chipW(i) + 18;
    });
  });
  return pos;
})();

/** The sentence as chips, with attention arcs from « il ». */
const Sentence: React.FC<{
  chipsIn: number[];
  ilGlow: number;
  question: number;
  arcs: number; // 0 none, 1 = weighted by attention
  uniformArcs: number;
  percents: number;
  tint: number;
  height?: number;
  frame: number;
}> = ({ chipsIn, ilGlow, question, arcs, uniformArcs, percents, tint, height = 290, frame }) => {
  const il = layout[IL];
  const ilTop = { x: il.x + il.w / 2, y: il.y + 4 };
  return (
    <svg width={W} height={height}>
      {WORDS.map((_, i) => {
        if (i === IL) return null;
        const c = layout[i];
        const to = { x: c.x + c.w / 2, y: c.y + (c.y < il.y ? 70 : 4) };
        const ctrl = { x: (ilTop.x + to.x) / 2, y: Math.min(ilTop.y, to.y) - 70 - Math.abs(ilTop.x - to.x) * 0.1 };
        const wA = ATTENTION[i] * arcs;
        const wU = uniformArcs * (0.4 + 0.3 * Math.sin(frame / 6 + i));
        if (wA <= 0.001 && wU <= 0.001) return null;
        return (
          <path
            key={i}
            d={`M ${ilTop.x} ${ilTop.y} Q ${ctrl.x} ${ctrl.y} ${to.x} ${to.y}`}
            fill="none"
            stroke={COLORS.yellow}
            strokeWidth={arcs > 0 ? 2 + 26 * ATTENTION[i] : 3}
            opacity={arcs > 0 ? Math.min(1, 0.25 + ATTENTION[i] * 1.3) * arcs : wU}
            strokeLinecap="round"
          />
        );
      })}
      {WORDS.map((w, i) => {
        const c = layout[i];
        const a = chipsIn[i] ?? 0;
        if (a <= 0) return null;
        const isIl = i === IL;
        const isChat = i === CHAT;
        const fill = isIl ? `rgba(255,230,0,${0.15 + 0.6 * ilGlow})` : isChat && tint > 0 ? `rgba(79,193,255,${0.25 + 0.5 * tint})` : "rgba(13,17,23,0.95)";
        return (
          <g key={w + i} transform={`translate(${c.x} ${c.y}) scale(${Math.min(1.1, a)})`}>
            <rect width={c.w} height={74} rx={18} fill={fill} stroke={isIl ? COLORS.yellow : isChat && tint > 0 ? COLORS.blue : "rgba(255,255,255,0.35)"} strokeWidth={4} />
            <text x={c.w / 2} y={50} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 38, fill: "white" }}>
              {w}
            </text>
            {percents > 0 && !isIl ? (
              <text x={c.w / 2} y={c.y < il.y ? -12 : 104} textAnchor="middle" opacity={Math.min(1, percents)} style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 26, fill: i === CHAT ? COLORS.yellow : "#9aa4b2" }}>
                {Math.round(ATTENTION[i] * 100)} %
              </text>
            ) : null}
          </g>
        );
      })}
      {question > 0 ? (
        <text x={ilTop.x} y={il.y + 120} textAnchor="middle" opacity={Math.min(1, question)} style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 52, fill: COLORS.yellow }}>
          ?
        </text>
      ) : null}
    </svg>
  );
};

export const AttentionVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Hook (1) -----------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const secretPill = pop(s1.start + 6);
  const wordAt = at(s1, "lattention", 0.3);
  "ATTENTION".split("").forEach((_, i) => cue(wordAt + i * 4, "pop", { volume: 0.4 }));
  const heart = ding(at(s1, "transformers", 0.85));

  // ---- Sentence (2) ----------------------------------------------------------------
  const wordTimes = WORDS.map((w, i) => at(s2, w, 0.12 + i * 0.03));
  const chipsIn = wordTimes.map((t) => pop(t));
  const allChips = WORDS.map(() => 1);
  const question = pop(at(s2, "renvoie", 0.4));
  const searching = ease(at(s2, "regarder", 0.9), 20);

  // ---- Q & K (3), scores (4) --------------------------------------------------------
  const Q = scene(s3.start, s5.start);
  const qArrow = ease(cue(at(s3, "query", 0.5), "pop"), 25);
  const keysIn = ease(cue(at(s3, "key", 0.9), "pop"), 25);
  const formula = pop(at(s4, "scalaire", 0.3));
  const sqrtD = pop(at(s4, "racine", 0.5));
  const scoreBars = ease(at(s4, "plus", 0.7), 40);
  const best = ding(at(s4, "grand", 0.92));

  // ---- Softmax (5), values (6) -------------------------------------------------------
  const S = scene(s5.start, s7.start);
  const toPercent = ease(cue(at(s5, "pourcentages", 0.3), "whoosh"), 40);
  const sixtyEight = ding(at(s5, "soixantehuit", 0.6));
  const valuesF = pop(at(s6, "values", 0.6));
  const tint = ease(at(s6, "recupere", 0.15), 40);
  const parallel = ease(at(s6, "parallele", 0.9), 25);

  // ---- Code (7) ------------------------------------------------------------------------
  const C = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 6, 0.2);
  const typingEnd = starts[CODE.length - 1] + CODE[CODE.length - 1].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "chat", 0.8)), Math.max(cmdDone + 12, at(s7, "soixantehuit", 0.95))];
  outAt.forEach((o) => cue(o, "tick"));

  // ---- Takeaway (8) --------------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100);
  const cardAt = [cue(at(s8, "query", 0.15), "pop"), cue(at(s8, "softmax", 0.3), "pop"), cue(at(s8, "transformers", 0.5), "pop")];
  const comment = pop(at(s8, "commentaire", 0.8));
  const sub = pop(at(s8, "abonnetoi", 0.92));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const mono = (text: React.ReactNode, amount: number, size = 40, color = "white") => (
    <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size, color, textAlign: "center", whiteSpace: "nowrap", opacity: Math.min(1, amount * 1.4) }}>{text}</div>
  );
  const sentenceBox = (props: Partial<React.ComponentProps<typeof Sentence>>, height = 290) => (
    <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
      <Sentence chipsIn={allChips} ilGlow={1} question={0} arcs={0} uniformArcs={0} percents={0} tint={0} height={height} frame={frame} {...props} />
    </div>
  );
  // Bars: scores (raw) morphing into attention (%).
  const bars = (mode: "scores" | "attention", amount: number) => {
    const values = mode === "scores" ? SCORES : ATTENTION;
    const max = mode === "scores" ? 3.6 : 0.75;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {WORDS.map((w, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, height: 34 }}>
            <span style={{ width: 90, textAlign: "right", fontFamily: FONT_UI, fontWeight: 900, fontSize: 26, color: i === IL ? COLORS.yellow : "white" }}>{w}</span>
            <div style={{ flex: 1, height: 22, borderRadius: 11, backgroundColor: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
              <div style={{ width: `${(values[i] / max) * 100 * Math.min(1, amount)}%`, height: "100%", borderRadius: 11, backgroundColor: i === CHAT ? COLORS.yellow : COLORS.blue }} />
            </div>
            <span style={{ width: 110, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 26, color: i === CHAT ? COLORS.yellow : "#c9d1d9", opacity: Math.min(1, amount * 1.4) }}>
              {mode === "scores" ? fr(values[i], 2) : `${Math.round(values[i] * 100)} %`}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 24, alignItems: "center", top: 60 }}>
          <Pill text="LE SECRET DE ChatGPT ?" color={COLORS.yellow} amount={secretPill} fontSize={40} />
          {sentenceBox({ chipsIn: WORDS.map((_, i) => popRaw(s1.start + 10 + i * 5)), uniformArcs: 0, arcs: ease(wordAt, 40) })}
          {frame >= wordAt - 2 ? <KineticWord text="ATTENTION" at={wordAt} stagger={4} size={120} color={COLORS.yellow} /> : <div style={{ height: 150 }} />}
          {big(<>AUJOURD'HUI : LE CŒUR DES <span style={{ color: COLORS.yellow }}>TRANSFORMERS</span></>, "white", heart, 36)}
        </div>
      ) : null}

      {frame >= s2.start && frame < s3.start + 14 ? (
        <div style={{ ...scene(s2.start, s3.start).style, gap: 24 }}>
          {sentenceBox({ chipsIn, question, uniformArcs: searching }, 340)}
          <InfoCard label="LA QUESTION" color={COLORS.yellow} style={{ opacity: Math.min(1, question * 1.4) }}>
            {big(<>« il » renvoie à <span style={{ color: COLORS.yellow }}>qui</span> ?</>, "white", question, 46)}
            {big("→ il faut regarder les autres mots", "#c9d1d9", searching, 30)}
          </InfoCard>
        </div>
      ) : null}

      {Q.visible ? (
        <div style={{ ...Q.style, gap: 16 }}>
          {sentenceBox({}, 260)}
          {frame < s4.start ? (
            <>
              <Plot
                width={W}
                height={520}
                xDomain={[-0.5, 3]}
                yDomain={[-1, 1.6]}
                xTicks={[0, 1, 2, 3]}
                yTicks={[-1, 0, 1]}
                xLabel="dimension 1"
                yLabel="dimension 2"
                children={(sc) => (
                  <>
                    {KEYS.map(([x, y], i) => (
                      <circle key={i} cx={sc.sx(x)} cy={sc.sy(y)} r={12 * keysIn} fill={i === CHAT ? COLORS.yellow : COLORS.blue} stroke="white" strokeWidth={2} />
                    ))}
                    {qArrow > 0 ? (
                      <g>
                        <line x1={sc.sx(0)} y1={sc.sy(0)} x2={sc.sx(QUERY[0] * qArrow)} y2={sc.sy(QUERY[1] * qArrow)} stroke={COLORS.yellow} strokeWidth={7} strokeLinecap="round" />
                        <circle cx={sc.sx(QUERY[0] * qArrow)} cy={sc.sy(QUERY[1] * qArrow)} r={12} fill={COLORS.yellow} />
                      </g>
                    ) : null}
                  </>
                )}
                overlay={(sc) => (
                  <>
                    {KEYS.map(([x, y], i) =>
                      keysIn > 0 && i !== IL ? (
                        <div key={i} style={{ position: "absolute", left: sc.sx(x) + 14, top: sc.sy(y) - 34, fontFamily: FONT_UI, fontWeight: 800, fontSize: 24, color: i === CHAT ? COLORS.yellow : "#c9d1d9", opacity: keysIn }}>
                          {WORDS[i]}
                        </div>
                      ) : null,
                    )}
                    {qArrow > 0.9 ? (
                      <div style={{ position: "absolute", left: sc.sx(QUERY[0]) + 12, top: sc.sy(QUERY[1]) + 8, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 28, color: COLORS.yellow }}>q (« il »)</div>
                    ) : null}
                  </>
                )}
              />
              <InfoCard label="CHAQUE MOT = UN VECTEUR" color={COLORS.blue}>
                {big(<><span style={{ color: COLORS.yellow }}>query</span> = la question · <span style={{ color: COLORS.blue }}>key</span> = l'étiquette</>, "white", Math.max(qArrow, keysIn), 32)}
              </InfoCard>
            </>
          ) : (
            <>
              <InfoCard label="LE SCORE" color={COLORS.yellow}>
                {mono(<>score = <span style={{ color: COLORS.yellow }}>q · k</span> <span style={{ opacity: sqrtD }}>/ √d</span></>, formula, 48)}
              </InfoCard>
              <InfoCard label="SCORE DE CHAQUE MOT POUR « il »" color={COLORS.blue} style={{ opacity: Math.min(1, scoreBars * 1.4) }}>
                {bars("scores", scoreBars)}
              </InfoCard>
              {big("« chat » ressemble le plus à la question", COLORS.yellow, best, 30)}
            </>
          )}
        </div>
      ) : null}

      {S.visible ? (
        <div style={{ ...S.style, gap: 16 }}>
          {sentenceBox({ arcs: toPercent, percents: toPercent, tint, uniformArcs: 0 }, 320)}
          {frame < s6.start ? (
            <>
              <InfoCard label="SOFTMAX → POURCENTAGES" color={COLORS.green}>
                {bars("attention", toPercent)}
              </InfoCard>
              {big(<>68 % DE L'ATTENTION → <span style={{ color: COLORS.yellow }}>« chat »</span></>, "white", sixtyEight, 40)}
            </>
          ) : (
            <>
              <InfoCard label="LES VALUES" color={COLORS.green}>
                {mono(<>sortie(« il ») = <span style={{ color: COLORS.green }}>Σ aᵢ · vᵢ</span></>, valuesF, 42)}
                {big("≈ 68 % de l'info de « chat » + le reste", "#c9d1d9", valuesF, 28)}
              </InfoCard>
              {big("ET CHAQUE MOT FAIT PAREIL, EN PARALLÈLE", COLORS.yellow, parallel, 32)}
            </>
          )}
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.2, highlight: i === 7 ? { from: starts[7], to: terminalAt, color: COLORS.green, badge: "SOFTMAX" } : undefined }))}
            fileName={FILE_NAME}
            fontSize={26}
            lineHeight={40}
            terminalFontSize={24}
            statusText="Python 3.12   NumPy"
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.yellow : COLORS.green })) }}
          />
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          {sentenceBox({ arcs: 1, percents: 1, tint: 1 }, 320)}
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="Q · K" detail="La question compare chaque étiquette" />
          <TakeawayCard at={cardAt[1]} color={COLORS.green} label="SOFTMAX" detail="Les scores deviennent des %" />
          <TakeawayCard at={cardAt[2]} color={COLORS.blue} label="V" detail="On mélange l'info des mots regardés" />
          <Pill text="QUEL SUJET ENSUITE ? COMMENTE" color={COLORS.yellow} amount={comment} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
