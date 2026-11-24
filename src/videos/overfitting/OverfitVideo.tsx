import "../../fonts";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { Dot, Plot } from "../../components/Plot";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { CODE, COMMAND, ERRORS, FILE_NAME, FITS, OUTPUT, polyval, truth, X_TEST, X_TRAIN, Y_TEST, Y_TRAIN } from "./data";

export const OVERFITTING_ID = "overfitting";

const W = 900;
const ORANGE = "#ff9f43";
const DEG_COLORS = { 1: ORANGE, 3: COLORS.green, 9: COLORS.red } as const;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "10 points " }, { text: "+ du bruit", color: COLORS.blue }],
  [{ text: "Trop " }, { text: "simple", color: ORANGE }],
  [{ text: "Juste " }, { text: "bien", color: COLORS.green }],
  [{ text: "Trop " }, { text: "parfait ?", color: COLORS.red }],
  [{ text: "Le " }, { text: "test", color: COLORS.red }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

type CurveState = { degree: 1 | 3 | 9; draw: number; opacity: number };
type PlotState = {
  trainIn: number;
  trainPulse: number;
  testIn: number;
  truth: number;
  curves: CurveState[];
  residuals: number;
};

const FitPlot: React.FC<{ s: PlotState; height: number; frame: number }> = ({ s, height, frame }) => (
  <Plot
    width={W}
    height={height}
    xDomain={[0, 1]}
    yDomain={[-2.4, 2.4]}
    xTicks={[0, 0.25, 0.5, 0.75, 1]}
    yTicks={[-2, -1, 0, 1, 2]}
    formatX={(v) => fr(v, v === 0 || v === 1 ? 0 : 2)}
    xLabel="x"
    yLabel="y"
    children={(sc) => {
      const path = (f: (x: number) => number, upTo: number) => {
        const pts: string[] = [];
        for (let x = 0; x <= upTo + 1e-9; x += 0.004) pts.push(`${pts.length ? "L" : "M"} ${sc.sx(x).toFixed(1)} ${sc.sy(Math.max(-3, Math.min(3, f(x)))).toFixed(1)}`);
        return pts.join(" ");
      };
      const deg9 = FITS["9"];
      return (
        <>
          {s.truth > 0 ? <path d={path(truth, 1)} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={4} strokeDasharray="10 10" opacity={s.truth} /> : null}
          {s.curves.map((c) =>
            c.draw > 0 && c.opacity > 0 ? (
              <path
                key={c.degree}
                d={path((x) => polyval(FITS[String(c.degree) as "1" | "3" | "9"], x), Math.min(1, c.draw))}
                fill="none"
                stroke={DEG_COLORS[c.degree]}
                strokeWidth={7}
                strokeLinecap="round"
                opacity={c.opacity}
                style={{ filter: `drop-shadow(0 0 10px ${DEG_COLORS[c.degree]})` }}
              />
            ) : null,
          )}
          {s.residuals > 0
            ? X_TEST.map((x, i) => {
                const p = Math.min(1, Math.max(0, s.residuals * 1.5 - i * 0.025));
                const y0 = Y_TEST[i];
                const y1 = polyval(deg9, x);
                return p > 0 ? (
                  <line key={i} x1={sc.sx(x)} x2={sc.sx(x)} y1={sc.sy(y0)} y2={sc.sy(y0 + (Math.max(-3, Math.min(3, y1)) - y0) * p)} stroke={COLORS.red} strokeWidth={4} strokeDasharray="6 6" />
                ) : null;
              })
            : null}
          {X_TEST.map((x, i) => (
            <Dot key={`t${i}`} x={sc.sx(x)} y={sc.sy(Y_TEST[i])} r={13} color={ORANGE} amount={Math.min(1, Math.max(0, s.testIn * 1.6 - i * 0.03))} />
          ))}
          {X_TRAIN.map((x, i) => (
            <Dot key={i} x={sc.sx(x)} y={sc.sy(Y_TRAIN[i])} r={16 + 4 * s.trainPulse * (0.5 + 0.5 * Math.sin(frame / 4 + i))} color={COLORS.blue} amount={Math.min(1, Math.max(0, s.trainIn * 1.6 - i * 0.05))} />
          ))}
        </>
      );
    }}
    overlay={() => (
      <div style={{ position: "absolute", right: 30, top: 24, display: "flex", gap: 16, fontFamily: FONT_UI, fontWeight: 800, fontSize: 24 }}>
        <span style={{ color: COLORS.blue, opacity: Math.min(1, s.trainIn) }}>● entraînement</span>
        {s.testIn > 0 ? <span style={{ color: ORANGE, opacity: Math.min(1, s.testIn) }}>● test</span> : null}
      </div>
    )}
  />
);

export const OverfitVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, fadeOut, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Scene A: the plot story (1-6) ---------------------------------------
  const A = scene(s1.start, s7.start, 30);
  const inHook = frame < s2.start;
  const zeroChip = ding(at(s1, "zero", 0.1));
  const nulStamp = pop(at(s1, "nul", 0.3));
  const introIn = pop(at(s1, "aujourdhui", 0.45));
  const topicAt = at(s1, "overfitting", 0.6);
  "OVERFITTING".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.4 }));

  const d1 = ease(cue(at(s3, "droite", 0.1), "whoosh"), 30);
  const d3 = ease(cue(at(s4, "trois", 0.3), "whoosh"), 35);
  const d9 = ease(cue(at(s5, "neuf", 0.2), "whoosh"), 45);
  const plotA: PlotState = {
    trainIn: inHook ? ease(s1.start + 4, 30) : 1,
    trainPulse: ease(at(s5, "points", 0.55)) * fadeOut(s6.start),
    testIn: ease(cue(at(s6, "nouveaux", 0.1), "pop"), 30),
    truth: ease(at(s2, "tendance", 0.8)) * fadeOut(s3.start + 20),
    curves: inHook
      ? [{ degree: 9, draw: ease(s1.start + 20, 40), opacity: fadeOut(s2.start, 15) }]
      : [
          { degree: 1, draw: d1, opacity: frame < s4.start ? 1 : 0.18 },
          { degree: 3, draw: d3, opacity: frame < s5.start ? 1 : 0.18 },
          { degree: 9, draw: d9, opacity: 1 },
        ],
    residuals: ease(cue(at(s6, "catastrophe", 0.2), "pop"), 40),
  };

  // Error table: train column fills with each degree, test column on "catastrophe".
  const trainIn = { 1: pop(at(s3, "rate", 0.4)), 3: pop(at(s4, "parfait", 0.8)), 9: ding(at(s5, "zero", 0.9)) } as const;
  const testIn = ease(at(s6, "catastrophe", 0.2), 30);
  const badges = {
    under: pop(at(s3, "underfitting", 0.8)),
    perfect: pop(at(s4, "parfait", 0.8)),
    memo: ding(at(s6, "coeur", 0.65)),
  };

  // ---- Scene B: code (7) ----------------------------------------------------
  const Bsc = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.22);
  const typingEnd = starts[12] + CODE[12].length * 0.22;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [cmdDone + 8, Math.max(cmdDone + 14, at(s7, "trois", 0.3)), Math.max(cmdDone + 20, at(s7, "neuf", 0.65))];
  outAt.forEach((o) => cue(o, "tick"));
  const thirty = ding(at(s7, "trente", 0.85));

  // ---- Scene C: takeaway (8) -----------------------------------------------
  const Csc = scene(s8.start, durationInFrames + 100);
  const rule = ding(at(s8, "juge", 0.15));
  const split = ease(at(s8, "jamais", 0.3), 30);
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );

  const errorTable = (
    <InfoCard label="ERREUR (MSE) · PLUS C'EST BAS, MIEUX C'EST" color={COLORS.yellow}>
      <div style={{ display: "flex", fontFamily: FONT_UI, fontWeight: 800, fontSize: 22, color: "#9aa4b2", marginBottom: 6 }}>
        <span style={{ width: 150 }} />
        <span style={{ flex: 1, color: COLORS.blue }}>ENTRAÎNEMENT</span>
        <span style={{ flex: 1, color: ORANGE }}>TEST</span>
      </div>
      {ERRORS.map((e) => {
        const tIn = trainIn[e.degree];
        if (tIn <= 0) return null;
        const bar = (v: number, amount: number, color: string) => (
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, paddingRight: 14 }}>
            <div style={{ width: 150, height: 22, borderRadius: 11, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div style={{ width: `${Math.max(2, (v / 0.9) * 100) * Math.min(1, amount)}%`, height: "100%", backgroundColor: color }} />
            </div>
            <span style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 28, color, opacity: Math.min(1, amount * 1.4) }}>{fr(v, v === 0 ? 0 : 3)}</span>
          </div>
        );
        return (
          <div key={e.degree} style={{ display: "flex", alignItems: "center", height: 50, opacity: Math.min(1, tIn * 1.4) }}>
            <span style={{ width: 150, fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: DEG_COLORS[e.degree] }}>degré {e.degree}</span>
            {bar(e.train, tIn, COLORS.blue)}
            {bar(e.test, testIn, e.degree === 9 ? COLORS.red : ORANGE)}
          </div>
        );
      })}
    </InfoCard>
  );

  let below: React.ReactNode = null;
  if (inHook) {
    below = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", gap: 18 }}>
          <Pill text="ERREUR : 0 ✓" color={COLORS.green} amount={zeroChip} fontSize={38} />
          <Pill text="… MAIS NUL ✗" color={COLORS.red} textColor="white" amount={nulStamp} fontSize={38} />
        </div>
        <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="OVERFITTING" size={92} />
      </div>
    );
  } else if (frame < s3.start) {
    below = (
      <InfoCard label="L'EXEMPLE" color={COLORS.blue}>
        {big(<>10 POINTS <span style={{ color: COLORS.blue }}>+ DU BRUIT</span></>, "white", ease(s2.start + 10), 40)}
        {big("--- la vraie tendance (cachée)", "#c9d1d9", ease(at(s2, "tendance", 0.8)), 28)}
      </InfoCard>
    );
  } else {
    below = (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {errorTable}
        <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
          {frame < s4.start ? <Pill text="UNDERFITTING" color={ORANGE} amount={badges.under} fontSize={30} /> : null}
          {frame >= s4.start && frame < s5.start ? <Pill text="PARFAIT ✓" color={COLORS.green} amount={badges.perfect} fontSize={30} /> : null}
          {frame >= s6.start ? <Pill text="OVERFITTING : APPRIS PAR CŒUR" color={COLORS.red} textColor="white" amount={badges.memo} fontSize={30} /> : null}
        </div>
      </div>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {A.visible ? (
        <div style={{ ...A.style, top: inHook ? 30 : 180, gap: 16 }}>
          <FitPlot s={plotA} height={inHook ? 640 : 600} frame={frame} />
          {below}
        </div>
      ) : null}

      {Bsc.visible ? (
        <div style={{ ...Bsc.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.22, collapseAt: i >= 1 && i <= 7 ? starts[8] : undefined }))}
            fileName={FILE_NAME}
            fontSize={28}
            lineHeight={44}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 2 ? COLORS.red : i === 1 ? COLORS.green : ORANGE })) }}
          />
          <InfoCard label="DEGRÉ 9" color={COLORS.red} style={{ opacity: Math.min(1, thirty * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, thirty)})` }}>
            {big(<>TEST : <span style={{ color: COLORS.red }}>{fr(0.863, 3)}</span> ≈ <span style={{ color: COLORS.red }}>×29</span> le degré 3</>, "white", 1, 38)}
          </InfoCard>
        </div>
      ) : null}

      {Csc.visible ? (
        <div style={{ ...Csc.style, gap: 22 }}>
          <InfoCard label="À RETENIR" color={COLORS.yellow} style={{ opacity: Math.min(1, rule * 1.4) }}>
            {big(<>JUGE TON MODÈLE SUR DES DONNÉES <span style={{ color: COLORS.yellow }}>JAMAIS VUES</span></>, "white", 1, 40)}
          </InfoCard>
          <div style={{ display: "flex", height: 110, borderRadius: 22, overflow: "hidden", opacity: Math.min(1, split * 1.4) }}>
            <div style={{ flex: 0.8, backgroundColor: COLORS.blue, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 34, color: "#06121c" }}>
              80 % ENTRAÎNEMENT
            </div>
            <div style={{ flex: 0.2 * split + 0.0001, backgroundColor: ORANGE, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "#1c1006" }}>
              TEST
            </div>
          </div>
          <FitPlot s={{ trainIn: 1, trainPulse: 0, testIn: 1, truth: 0, curves: [{ degree: 3, draw: 1, opacity: 1 }], residuals: 0 }} height={460} frame={frame} />
          <Pill text="DEMAIN : L'ALGO QUI TROUVE DES GROUPES TOUT SEUL" color={COLORS.yellow} amount={tomorrow} fontSize={28} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
