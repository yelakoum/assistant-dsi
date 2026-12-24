import "../../fonts";
import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TakeawayCard } from "../../components/TakeawayCard";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { clampLerp } from "../../lib/anim";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { CODE, COLS, COMMAND, FILE_NAME, FRAUDS, N, OUTPUT } from "./data";

export const ACCURACY_TRAP_ID = "accuracy-trap";

const TITLES: TitlePart[][] = [
  [],
  [{ text: "La " }, { text: "fraude", color: COLORS.red }],
  [{ text: "L'" }, { text: "astuce", color: COLORS.yellow }],
  [{ text: "99 % ", color: COLORS.green }, { text: "!" }],
  [{ text: "Fraudes : " }, { text: "0", color: COLORS.red }],
  [{ text: "Le " }, { text: "rappel", color: COLORS.yellow }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

const FRAUD_SET = new Set(FRAUDS);
const DOT = 22;
const DOT_Y = 27;

type GridState = {
  dotsIn: number;
  fraudIn: number;
  /** Model verdict "pas de fraude" sweeping over the grid. */
  verdict: number;
  /** Red X over the missed frauds. */
  missed: number;
  pulse: number;
};

const Grid: React.FC<{ s: GridState }> = ({ s }) => {
  const rows = Math.ceil(N / COLS);
  const W = COLS * DOT;
  const H = rows * DOT_Y;
  return (
    <svg width={W} height={H} style={{ alignSelf: "center", overflow: "visible" }}>
      {Array.from({ length: N }, (_, i) => {
        if (s.dotsIn * N <= i) return null;
        const x = (i % COLS) * DOT + DOT / 2;
        const y = Math.floor(i / COLS) * DOT_Y + DOT_Y / 2;
        const fraud = FRAUD_SET.has(i);
        const local = Math.min(1, Math.max(0, s.verdict * 1.5 - (i / N) * 0.5));
        const base = fraud ? interpolateColors(Math.min(1, s.fraudIn), [0, 1], ["#8b949e", COLORS.red]) : "#8b949e";
        const fill = fraud ? base : interpolateColors(local, [0, 1], [base, COLORS.green]);
        const r = fraud ? 7 + 4 * Math.min(1, s.fraudIn) * (1 + 0.25 * s.pulse) : 7;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill={fill} opacity={fraud ? 1 : 0.85} />
            {fraud && local > 0.5 ? <circle cx={x} cy={y} r={r + 3} fill="none" stroke={COLORS.green} strokeWidth={3} /> : null}
          </g>
        );
      })}
      {s.missed > 0
        ? FRAUDS.map((i) => {
            const x = (i % COLS) * DOT + DOT / 2;
            const y = Math.floor(i / COLS) * DOT_Y + DOT_Y / 2;
            const k = 16 * Math.min(1.2, s.missed);
            return (
              <g key={`x${i}`} stroke="white" strokeWidth={5} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 8px ${COLORS.red})` }}>
                <line x1={x - k} y1={y - k} x2={x + k} y2={y + k} />
                <line x1={x + k} y1={y - k} x2={x - k} y2={y + k} />
              </g>
            );
          })
        : null}
    </svg>
  );
};

const Bar: React.FC<{ label: string; value: number; shown: number; color: string; text: string }> = ({ label, value, shown, color, text }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: Math.min(1, shown * 1.4) }}>
    <div style={{ width: 210, fontFamily: FONT_UI, fontWeight: 900, fontSize: 32, color: "white" }}>{label}</div>
    <div style={{ flex: 1, height: 54, borderRadius: 14, backgroundColor: "#21262d", overflow: "hidden", border: `2px solid ${color}` }}>
      <div style={{ width: `${value * Math.min(1, shown) * 100}%`, height: "100%", backgroundColor: color }} />
    </div>
    <div style={{ width: 130, textAlign: "right", fontFamily: FONT_CODE, fontWeight: 800, fontSize: 44, color }}>{text}</div>
  </div>
);

export const AccuracyTrapVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Hook ------------------------------------------------------------------
  const Hk = scene(s1.start, s2.start, 60);
  const scoreAt = s1.start + 30;
  const score = Math.round(clampLerp(frame, [scoreAt, scoreAt + 40], [0, 99]));
  cue(scoreAt, "typing", { duration: 40 });
  const scoreIn = popRaw(s1.start + 4);
  const check = ding(scoreAt + 42);
  const nulAt = at(s1, "nul", 0.35);
  const nul = pop(nulAt);
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "laccuracy", 0.85);
  "L'ACCURACY".split("").forEach((_, i) => i % 2 === 0 && cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Grid scenes (2-6) ---------------------------------------------------------
  const G = scene(s2.start, s7.start, 180);
  const dotsAt = at(s2, "mille", 0.4);
  cue(dotsAt, "typing", { duration: 36 });
  const dotsIn = clampLerp(frame, [dotsAt, dotsAt + 36], [0, 1]);
  const fraudAt = at(s2, "dix", 0.6);
  const fraudIn = frame >= fraudAt ? ding(fraudAt) : 0;
  const verdictAt = at(s3, "pas", 0.6);
  cue(verdictAt, "whoosh", { volume: 0.35 });
  const verdict = ease(verdictAt, 45);
  const robot = pop(at(s3, "astuce", 0.4));
  const always = pop(at(s3, "chaque", 0.8));

  const countAt = at(s4, "raison", 0.3);
  cue(countAt, "typing", { duration: 50 });
  const correct = Math.round(clampLerp(frame, [countAt, countAt + 50], [0, 990]));
  const pct = ding(at(s4, "quatrevingtdixneuf", 0.6));

  const zeroAt = at(s5, "zero", 0.35);
  const missed = frame >= zeroAt ? popRaw(cue(zeroAt, "pop")) : 0;
  const useless = pop(at(s5, "rien", 0.7));
  const pulse = frame >= s5.start && frame < s6.start ? Math.max(0, Math.sin((frame - s5.start) / 5)) : 0;

  const recallDef = ease(at(s6, "parmi", 0.3), 20);
  const accBar = ease(at(s6, "rappel", 0.3), 30);
  const recallBar = pop(at(s6, "zero", 0.8));

  const grid: GridState = { dotsIn: frame >= s2.start ? dotsIn : 0, fraudIn, verdict: frame >= s3.start ? verdict : 0, missed, pulse };

  // ---- Code (7) ----------------------------------------------------------------
  const C = scene(s7.start, s8.start, 170);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.22);
  const last = CODE.length - 1;
  const typingEnd = starts[last] + CODE[last].length * 0.22;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [cmdDone + 6, Math.max(cmdDone + 14, at(s7, "laccuracy", 0.6)), Math.max(cmdDone + 24, at(s7, "rappel", 0.8))];
  outAt.forEach((o) => cue(o, "tick"));
  const verdictCard = ding(outAt[2] + 10);

  // ---- Takeaway (8) --------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100, 190);
  const cardAt = [cue(at(s8, "rare", 0.3), "pop"), cue(at(s8, "ment", 0.4), "pop"), cue(at(s8, "rappel", 0.6), "pop")];
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );

  let below: React.ReactNode = null;
  if (frame < s3.start) {
    below = (
      <InfoCard label="DÉTECTER LA FRAUDE BANCAIRE" color={COLORS.red}>
        {big("1000 PAIEMENTS", "white", ease(dotsAt), 44)}
        {big(<><span style={{ color: COLORS.red }}>● 10 FRAUDES</span> SEULEMENT (1 %)</>, "white", fraudIn, 38)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    below = (
      <InfoCard label="MON MODÈLE" color={COLORS.yellow}>
        {big("« PAS DE FRAUDE »", COLORS.green, robot, 50)}
        {big("À CHAQUE FOIS. POUR TOUS LES PAIEMENTS.", COLORS.yellow, always, 30)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    below = (
      <InfoCard label="BONNES RÉPONSES" color={COLORS.green}>
        <div style={{ textAlign: "center", fontFamily: FONT_CODE, fontWeight: 800, fontSize: 64, color: "white" }}>
          <span style={{ color: COLORS.green }}>{correct}</span> / 1000
        </div>
        {big(<>ACCURACY = <span style={{ color: COLORS.green }}>99 %</span></>, "white", pct, 50)}
      </InfoCard>
    );
  } else if (frame < s6.start) {
    below = (
      <InfoCard label="FRAUDES ATTRAPÉES" color={COLORS.red}>
        <div style={{ textAlign: "center", fontFamily: FONT_CODE, fontWeight: 800, fontSize: 72, color: COLORS.red, opacity: Math.min(1, missed * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1.1, missed)})` }}>
          0 / 10
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
          <Pill text="INUTILE POUR LA BANQUE" color={COLORS.red} textColor="white" amount={useless} fontSize={34} />
        </div>
      </InfoCard>
    );
  } else {
    below = (
      <InfoCard label="LE RAPPEL (RECALL)" color={COLORS.yellow}>
        <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 34, color: "white", opacity: recallDef }}>
          RAPPEL = <span style={{ color: COLORS.yellow }}>fraudes trouvées</span> / vraies fraudes
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
          <Bar label="ACCURACY" value={0.99} shown={accBar} color={COLORS.green} text="99 %" />
          <Bar label="RAPPEL" value={0} shown={recallBar} color={COLORS.red} text="0 %" />
        </div>
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {Hk.visible ? (
        <div style={{ ...Hk.style, gap: 20, alignItems: "center" }}>
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: "#c9d1d9", opacity: Math.min(1, scoreIn * 1.4) }}>MON MODÈLE :</div>
          <div style={{ position: "relative", transform: `scale(${0.6 + 0.4 * Math.min(1, scoreIn)})` }}>
            <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 250, lineHeight: 1, color: COLORS.green, textShadow: `0 0 60px rgba(61,220,132,${0.5 * check})` }}>
              {score} %
            </div>
            {nul > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: `translate(-50%, -50%) rotate(-14deg) scale(${1.8 - 0.8 * Math.min(1, nul)})`,
                  opacity: Math.min(1, nul * 1.5),
                  padding: "8px 34px",
                  border: `10px solid ${COLORS.red}`,
                  borderRadius: 20,
                  color: COLORS.red,
                  backgroundColor: "rgba(13,17,23,0.75)",
                  fontFamily: FONT_UI,
                  fontWeight: 900,
                  fontSize: 110,
                  whiteSpace: "nowrap",
                }}
              >
                NUL
              </div>
            ) : null}
          </div>
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 44, color: "white", opacity: Math.min(1, check * 1.4) }}>DE BONNES RÉPONSES ✓</div>
          <div style={{ height: 60 }} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="L'ACCURACY" size={104} />
        </div>
      ) : null}

      {G.visible ? (
        <div style={{ ...G.style, gap: 30 }}>
          <Grid s={grid} />
          {below}
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({
              code,
              typeAt: starts[i],
              fpc: 0.22,
              collapseAt: i <= 4 ? starts[9] : undefined,
              highlight: i === 9 ? { from: at(s7, "dummyclassifier", 0.4), to: at(s7, "laccuracy", 0.6), color: COLORS.yellow, badge: "RÉPOND TOUJOURS 0" } : undefined,
            }))}
            fileName={FILE_NAME}
            fontSize={26}
            lineHeight={42}
            terminalFontSize={32}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 2 ? COLORS.red : i === 1 ? COLORS.green : "#c9d1d9" })) }}
          />
          <InfoCard label="VERDICT" color={COLORS.red} style={{ opacity: Math.min(1, verdictCard * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, verdictCard)})` }}>
            {big(<>ACCURACY <span style={{ color: COLORS.green }}>0.99</span> · RAPPEL <span style={{ color: COLORS.red }}>0.0</span></>, "white", 1, 38)}
          </InfoCard>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 22 }}>
          <div style={{ transform: "scale(0.7)", transformOrigin: "top center", height: Math.ceil(N / COLS) * DOT_Y * 0.7, display: "flex", justifyContent: "center" }}>
            <Grid s={{ dotsIn: 1, fraudIn: 1, verdict: 1, missed: 1, pulse: 0 }} />
          </div>
          <TakeawayCard at={cardAt[0]} color={COLORS.red} label="CLASSE RARE" detail="Fraude, maladie, panne… très peu d'exemples" />
          <TakeawayCard at={cardAt[1]} color={COLORS.green} label="ACCURACY" detail="Peut mentir : 99 % sans rien trouver" />
          <TakeawayCard at={cardAt[2]} color={COLORS.yellow} label="RAPPEL" detail="Combien de vrais cas on attrape" />
          <Pill text="DEMAIN : 100 ARBRES > 1 ARBRE" color={COLORS.yellow} amount={tomorrow} fontSize={32} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
