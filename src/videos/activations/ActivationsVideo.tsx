import "../../fonts";
import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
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
import { Network } from "../neuron/Diagrams";
import { CODE, COMMAND, FILE_NAME, GRID_X, GRID_Y, GRIDS, LABELS, OUTPUT, POINTS, SCORES } from "./data";

export const ACTIVATIONS_ID = "activations";
const W = 900;
const ORANGE = "#ff9f43";

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Droite " }, { text: "+ droite", color: COLORS.red }],
  [{ text: "Sans " }, { text: "activation", color: COLORS.red }],
  [{ text: "La " }, { text: "ReLU", color: COLORS.green }],
  [{ text: "Avec " }, { text: "ReLU", color: COLORS.green }],
  [{ text: "Le piège " }, { text: "sigmoïde", color: ORANGE }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

/** Moons with a network's decision regions (blend between two grids). */
const MoonsPlot: React.FC<{ mix: number; regions: number; pointsIn: number; height: number; label?: { text: string; color: string; amount: number } }> = ({
  mix,
  regions,
  pointsIn,
  height,
  label,
}) => {
  const nx = GRID_X.length;
  const dx = GRID_X[1] - GRID_X[0];
  const dy = GRID_Y[1] - GRID_Y[0];
  return (
    <Plot
      width={W}
      height={height}
      xDomain={[-1.5, 2.5]}
      yDomain={[-1, 1.5]}
      xTicks={[-1, 0, 1, 2]}
      yTicks={[-1, 0, 1]}
      xLabel="x₁"
      yLabel="x₂"
      children={(sc) => (
        <>
          {regions > 0
            ? GRID_Y.flatMap((gy, j) =>
                GRID_X.map((gx, i) => {
                  const k = j * nx + i;
                  const p = GRIDS.identity[k] * (1 - mix) + GRIDS.relu[k] * mix;
                  return (
                    <rect
                      key={k}
                      x={sc.sx(gx - dx / 2)}
                      y={sc.sy(gy + dy / 2)}
                      width={sc.sx(gx + dx / 2) - sc.sx(gx - dx / 2) + 0.5}
                      height={sc.sy(gy - dy / 2) - sc.sy(gy + dy / 2) + 0.5}
                      fill={interpolateColors(p, [0, 0.5, 1], [COLORS.blue, "#1a2230", COLORS.red])}
                      opacity={0.35 * regions}
                    />
                  );
                }),
              )
            : null}
          {POINTS.map(([x, y], i) => (
            <Dot key={i} x={sc.sx(x)} y={sc.sy(y)} r={9} color={LABELS[i] ? COLORS.red : COLORS.blue} amount={Math.min(1, Math.max(0, pointsIn * 1.5 - i / 400))} />
          ))}
        </>
      )}
      overlay={() =>
        label && label.amount > 0 ? (
          <div
            style={{
              position: "absolute",
              right: 30,
              top: 24,
              padding: "8px 18px",
              borderRadius: 14,
              backgroundColor: label.color,
              color: "#0b0b0b",
              fontFamily: FONT_UI,
              fontWeight: 900,
              fontSize: 30,
              opacity: Math.min(1, label.amount * 1.4),
              transform: `scale(${0.6 + 0.4 * Math.min(1, label.amount)})`,
            }}
          >
            {label.text}
          </div>
        ) : null
      }
    />
  );
};

/** Small function plot (ReLU, sigmoid slope…). */
const FnPlot: React.FC<{ f: (x: number) => number; draw: number; color: string; yDomain: [number, number]; yTicks: number[]; label: string; height?: number; marker?: { x: number; text: string; amount: number } }> = ({
  f,
  draw,
  color,
  yDomain,
  yTicks,
  label,
  height = 380,
  marker,
}) => (
  <Plot
    width={W}
    height={height}
    xDomain={[-4, 4]}
    yDomain={yDomain}
    xTicks={[-4, -2, 0, 2, 4]}
    yTicks={yTicks}
    formatY={(v) => fr(v, Number.isInteger(v) ? 0 : 2)}
    xLabel="entrée z"
    yLabel={label}
    children={(sc) => {
      const pts: string[] = [];
      for (let x = -4; x <= -4 + 8 * draw + 1e-9; x += 0.04) pts.push(`${pts.length ? "L" : "M"} ${sc.sx(x)} ${sc.sy(f(x))}`);
      return (
        <>
          {draw > 0 ? <path d={pts.join(" ")} fill="none" stroke={color} strokeWidth={7} style={{ filter: `drop-shadow(0 0 10px ${color})` }} /> : null}
          {marker && marker.amount > 0 ? <circle cx={sc.sx(marker.x)} cy={sc.sy(f(marker.x))} r={14 * Math.min(1.2, marker.amount)} fill={COLORS.yellow} stroke="black" strokeWidth={3} /> : null}
        </>
      );
    }}
    overlay={(sc) =>
      marker && marker.amount > 0 ? (
        <div style={{ position: "absolute", left: sc.sx(marker.x) + 24, top: sc.sy(f(marker.x)) - 20, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 30, color: COLORS.yellow, opacity: Math.min(1, marker.amount) }}>
          {marker.text}
        </div>
      ) : null
    }
  />
);

export const ActivationsVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Hook (1) ---------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const netIn = ease(s1.start + 4, 60);
  const collapse = ease(cue(at(s1, "droite", 0.35), "whoosh"), 30);
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "dactivation", 0.85);
  "ACTIVATIONS".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Line ∘ line = line (2) ------------------------------------------------
  const L = scene(s2.start, s3.start);
  const eqs = [pop(at(s2, "b", 0.3)), pop(at(s2, "appliquee", 0.5)), ding(at(s2, "reste", 0.6)), pop(at(s2, "toujours", 0.9))];

  // ---- Moons (3-5) -------------------------------------------------------------
  const M = scene(s3.start, s6.start);
  const regions = ease(cue(at(s3, "frontiere", 0.6), "whoosh"), 30);
  const wrongChip = pop(at(s3, "trompe", 0.85));
  const reluDraw = ease(at(s4, "relu", 0.2), 40);
  const reluRule = pop(at(s4, "negatif", 0.3));
  const bend = pop(at(s4, "coude", 0.7));
  const mix = ease(cue(at(s5, "courbe", 0.45), "whoosh"), 50);
  const reluChip = ding(at(s5, "epouse", 0.7));

  // ---- Vanishing gradient (6) --------------------------------------------------
  const V = scene(s6.start, s7.start);
  const slopeDraw = ease(at(s6, "sigmoide", 0.05), 40);
  const maxMark = pop(at(s6, "vingtcinq", 0.3));
  const chain = pop(at(s6, "dix", 0.45));
  const million = ding(at(s6, "millionieme", 0.6));
  const vanish = pop(at(s6, "vanishing", 0.75));
  const reluEverywhere = ding(at(s6, "partout", 0.95));

  // ---- Code (7) -------------------------------------------------------------------
  const C = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 6, 0.2);
  const typingEnd = starts[CODE.length - 1] + CODE[CODE.length - 1].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "quatrevingthuit", 0.4)), Math.max(cmdDone + 12, at(s7, "quatrevingtdixneuf", 0.75))];
  outAt.forEach((o) => cue(o, "tick"));
  const chips = outAt.map((o) => popRaw(o + 4));

  // ---- Takeaway (8) ---------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100);
  const rule = ding(at(s8, "courbe", 0.3));
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const mono = (text: React.ReactNode, amount: number, size = 40, color = "white") => (
    <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size, color, textAlign: "center", whiteSpace: "nowrap", opacity: Math.min(1, amount * 1.4), transform: `translateY(${(1 - Math.min(1, amount)) * 20}px)` }}>
      {text}
    </div>
  );
  const sigSlope = (z: number) => {
    const s = 1 / (1 + Math.exp(-z));
    return s * (1 - s);
  };

  let moonsCard: React.ReactNode;
  if (frame < s4.start) {
    moonsCard = (
      <InfoCard label="SANS ACTIVATION" color={COLORS.red}>
        {big("UNE FRONTIÈRE DROITE… QUI SE TROMPE", COLORS.red, wrongChip, 34)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    moonsCard = (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <FnPlot f={(z) => Math.max(0, z)} draw={reluDraw} color={COLORS.green} yDomain={[-0.5, 4]} yTicks={[0, 2, 4]} label="ReLU(z)" height={300} marker={{ x: 0, text: "le coude", amount: bend }} />
        {mono(<>ReLU(z) = <span style={{ color: COLORS.green }}>max(0, z)</span></>, reluRule, 38)}
      </div>
    );
  } else {
    moonsCard = (
      <InfoCard label="AVEC ReLU" color={COLORS.green}>
        {big("LA FRONTIÈRE SE COURBE ET ÉPOUSE LES LUNES", COLORS.green, reluChip, 32)}
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 16, alignItems: "center" }}>
          <div style={{ position: "relative", borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <div style={{ opacity: 1 - 0.75 * collapse }}>
              <Network layers={[3, 6, 6, 6, 6, 6, 6, 2]} width={W} height={560} frame={frame} drawIn={netIn} pulse={1 - collapse} />
            </div>
            {collapse > 0 ? (
              <svg width={W} height={560} style={{ position: "absolute", left: 0, top: 0 }}>
                <line x1={60} y1={470} x2={60 + 780 * collapse} y2={470 - 380 * collapse} stroke={COLORS.red} strokeWidth={10} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 16px ${COLORS.red})` }} />
              </svg>
            ) : null}
          </div>
          {big(<>100 COUCHES = <span style={{ color: COLORS.red }}>UNE DROITE ?!</span></>, "white", collapse, 46)}
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="ACTIVATIONS" size={90} />
        </div>
      ) : null}

      {L.visible ? (
        <div style={{ ...L.style, gap: 22, top: 260 }}>
          <InfoCard label="SANS ACTIVATION" color={COLORS.red}>
            {mono(<>couche 1 : <span style={{ color: COLORS.yellow }}>a₁x + b₁</span></>, eqs[0], 44)}
            <div style={{ height: 10 }} />
            {mono(<>couche 2 : a₂(a₁x + b₁) + b₂</>, eqs[1], 40)}
            <div style={{ height: 10 }} />
            {mono(<>= <span style={{ color: COLORS.red }}>A·x + B</span></>, eqs[2], 56)}
          </InfoCard>
          {big("UNE DROITE D'UNE DROITE = UNE DROITE", COLORS.red, eqs[2], 38)}
          {big("× 100 COUCHES → TOUJOURS UNE DROITE", "white", eqs[3], 38)}
        </div>
      ) : null}

      {M.visible ? (
        <div style={{ ...M.style, gap: 16 }}>
          <MoonsPlot
            mix={mix}
            regions={regions}
            pointsIn={ease(s3.start + 6, 40)}
            height={620}
            label={mix > 0.5 ? { text: `ReLU : ${Math.round(SCORES.relu * 100)} %`, color: COLORS.green, amount: reluChip } : { text: `sans activation : ${fr(SCORES.identity * 100, 1)} %`, color: COLORS.red, amount: wrongChip }}
          />
          {moonsCard}
        </div>
      ) : null}

      {V.visible ? (
        <div style={{ ...V.style, gap: 18 }}>
          <FnPlot f={sigSlope} draw={slopeDraw} color={ORANGE} yDomain={[0, 0.3]} yTicks={[0, 0.1, 0.2, 0.3]} label="pente de σ" height={440} marker={{ x: 0, text: "max 0,25", amount: maxMark }} />
          <InfoCard label="SUR 10 COUCHES" color={ORANGE}>
            {mono(<>0,25 × 0,25 × … × 0,25</>, chain, 40)}
            {mono(<>= 0,25¹⁰ ≈ <span style={{ color: COLORS.red }}>0,00000095</span></>, million, 42)}
          </InfoCard>
          <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
            <Pill text="VANISHING GRADIENT" color={COLORS.red} textColor="white" amount={vanish} fontSize={30} />
            <Pill text="→ ReLU PARTOUT" color={COLORS.green} amount={reluEverywhere} fontSize={30} />
          </div>
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.2, highlight: i === 7 ? { from: starts[7], to: terminalAt, color: COLORS.yellow, badge: "LA SEULE DIFFÉRENCE" } : undefined }))}
            fileName={FILE_NAME}
            fontSize={27}
            lineHeight={37}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.red : COLORS.green })) }}
          />
          <div style={{ display: "flex", gap: 18 }}>
            {[
              { text: `SANS : ${fr(SCORES.identity * 100, 1)} %`, color: COLORS.red },
              { text: `ReLU : ${Math.round(SCORES.relu * 100)} %`, color: COLORS.green },
            ].map((c, i) => (
              <div key={c.text} style={{ flex: 1, textAlign: "center", padding: "16px 0", borderRadius: 18, border: `4px solid ${c.color}`, fontFamily: FONT_UI, fontWeight: 900, fontSize: 36, color: c.color, opacity: Math.min(1, chips[i] * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, chips[i])})` }}>
                {c.text}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          <MoonsPlot mix={1} regions={1} pointsIn={1} height={560} />
          <InfoCard label="À RETENIR" color={COLORS.yellow} style={{ opacity: Math.min(1, rule * 1.4) }}>
            {big(<>SANS ACTIVATION, <span style={{ color: COLORS.yellow }}>PAS DE COURBE</span></>, "white", 1, 40)}
            {big("ReLU = le choix par défaut", COLORS.green, 1, 30)}
          </InfoCard>
          <Pill text="DEMAIN : COMMENT UNE IA VOIT UNE IMAGE" color={COLORS.yellow} amount={tomorrow} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
