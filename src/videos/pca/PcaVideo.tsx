import "../../fonts";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { Plot, Scales } from "../../components/Plot";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TakeawayCard } from "../../components/TakeawayCard";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { clampLerp } from "../../lib/anim";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { CODE, COMMAND, DIGIT_COLORS, FILE_NAME, IMAGES, LABELS, OUTPUT, POINTS, RATIO, TOY, TOY_AXES, TOY_MEAN, TOY_STD } from "./data";

export const PCA_ID = "pca";

const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Des " }, { text: "chiffres", color: COLORS.blue }],
  [{ text: "64 ", color: COLORS.red }, { text: "dimensions" }],
  [{ text: "Axe " }, { text: "1", color: COLORS.yellow }],
  [{ text: "Axe 2 et " }, { text: "projection", color: COLORS.yellow }],
  [{ text: "Le " }, { text: "résultat", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

/** One 8x8 handwritten digit; `numbers` overlays the 64 pixel values. */
const Digit: React.FC<{ img: number[]; size: number; numbers?: number; gridLines?: boolean; amount?: number }> = ({ img, size, numbers = 0, gridLines = false, amount = 1 }) => {
  const c = size / 8;
  return (
    <div style={{ position: "relative", width: size, height: size, borderRadius: size * 0.06, overflow: "hidden", border: "2px solid rgba(255,255,255,0.15)", opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {img.map((v, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: (i % 8) * c,
            top: Math.floor(i / 8) * c,
            width: c,
            height: c,
            backgroundColor: `rgb(${Math.round((v / 16) * 255)}, ${Math.round((v / 16) * 255)}, ${Math.round((v / 16) * 255)})`,
            outline: gridLines ? "1px solid rgba(79,193,255,0.35)" : undefined,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT_CODE,
            fontWeight: 800,
            fontSize: c * 0.42,
            color: v > 8 ? "#0b0b0b" : COLORS.yellow,
            opacity: 1,
          }}
        >
          {numbers * 64 > i ? v : ""}
        </div>
      ))}
    </div>
  );
};

/** Toy cloud with its principal axes and the projection on axis 1. */
const ToyPlot: React.FC<{ height: number; pointsIn: number; axis1: number; axis2: number; project: number; spread: number }> = ({ height, pointsIn, axis1, axis2, project, spread }) => {
  const [u1, u2] = TOY_AXES;
  const m = TOY_MEAN;
  const arrow = (sc: Scales, u: [number, number], len: number, amount: number, color: string, label: string) => {
    if (amount <= 0) return null;
    const L = len * Math.min(1, amount);
    const x1 = sc.sx(m[0] - u[0] * L);
    const y1 = sc.sy(m[1] - u[1] * L);
    const x2 = sc.sx(m[0] + u[0] * L);
    const y2 = sc.sy(m[1] + u[1] * L);
    return (
      <g>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={8} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
        <circle cx={x2} cy={y2} r={12} fill={color} />
        <text x={x2 + 18} y={y2 - 14} style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 32, fill: color }}>{label}</text>
      </g>
    );
  };
  return (
    <Plot
      width={W}
      height={height}
      xDomain={[-5.5, 6.5]}
      yDomain={[-4, 4.5]}
      xTicks={[-4, -2, 0, 2, 4, 6]}
      yTicks={[-4, -2, 0, 2, 4]}
      xLabel="colonne A"
      yLabel="colonne B"
      children={(sc) => (
        <>
          {arrow(sc, u1, TOY_STD[0] * 2.4, axis1, COLORS.yellow, "AXE 1")}
          {arrow(sc, u2, TOY_STD[1] * 3.2, axis2, COLORS.blue, "AXE 2")}
          {TOY.map(([x, y], i) => {
            if (pointsIn * TOY.length <= i) return null;
            const t = (x - m[0]) * u1[0] + (y - m[1]) * u1[1];
            const px = m[0] + t * u1[0];
            const py = m[1] + t * u1[1];
            const k = Math.min(1, Math.max(0, project * 1.3 - (i / TOY.length) * 0.3));
            const cx = x + (px - x) * k;
            const cy = y + (py - y) * k;
            return (
              <g key={i}>
                {project > 0 && project < 1.05 ? <line x1={sc.sx(x)} y1={sc.sy(y)} x2={sc.sx(px)} y2={sc.sy(py)} stroke="rgba(255,255,255,0.25)" strokeWidth={2} strokeDasharray="5 5" opacity={1 - k * 0.6} /> : null}
                <circle cx={sc.sx(cx)} cy={sc.sy(cy)} r={11} fill={spread > 0 ? COLORS.green : "#c9d1d9"} stroke="rgba(0,0,0,0.5)" strokeWidth={2} />
              </g>
            );
          })}
        </>
      )}
    />
  );
};

/** The 1797 digits (700 shown) on the 2 principal axes. */
const DigitsMap: React.FC<{ height: number; pointsIn: number; labelsIn: number }> = ({ height, pointsIn, labelsIn }) => {
  const centroids = Array.from({ length: 10 }, (_, d) => {
    const pts = POINTS.filter((_, i) => LABELS[i] === d);
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  });
  return (
    <Plot
      width={W}
      height={height}
      xDomain={[-33, 34]}
      yDomain={[-32, 30]}
      xTicks={[-30, -15, 0, 15, 30]}
      yTicks={[-30, -15, 0, 15, 30]}
      xLabel="axe 1"
      yLabel="axe 2"
      children={(sc) => (
        <>
          {POINTS.map(([x, y], i) => {
            // Points fly in from the centre, in a staggered wave.
            const k = Math.min(1, Math.max(0, pointsIn * 1.5 - (i / POINTS.length) * 0.5));
            if (k <= 0) return null;
            return <circle key={i} cx={sc.sx(x * k)} cy={sc.sy(y * k)} r={height > 600 ? 6.5 : 5} fill={DIGIT_COLORS[LABELS[i]]} opacity={0.85} />;
          })}
          {labelsIn > 0
            ? centroids.map(([x, y], d) => (
                <g key={d} transform={`translate(${sc.sx(x)} ${sc.sy(y)}) scale(${Math.min(1.15, Math.max(0, labelsIn * 10 - d * 0.9))})`}>
                  <circle r={height > 600 ? 26 : 21} fill="#0d1117" stroke={DIGIT_COLORS[d]} strokeWidth={5} />
                  <text y={height > 600 ? 12 : 10} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: height > 600 ? 34 : 28, fill: DIGIT_COLORS[d] }}>
                    {d}
                  </text>
                </g>
              ))
            : null}
        </>
      )}
    />
  );
};

export const PcaVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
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
  const Hk = scene(s1.start, s2.start, 30);
  const numbersAt = s1.start + 6;
  cue(numbersAt, "typing", { duration: 60 });
  const hookNumbers = clampLerp(frame, [numbersAt, numbersAt + 60], [0, 1]);
  const dims = pop(at(s1, "dimensions", 0.3));
  const impossible = pop(at(s1, "impossible", 0.4));
  const cheat = ding(at(s1, "triche", 0.5));
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "lacp", 0.85);
  "L'ACP".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.4 }));

  // ---- Digits (2-3) --------------------------------------------------------------
  const D = scene(s2.start, s4.start, 180);
  const thumbsAt = at(s2, "chiffres", 0.3);
  const bigDigit = pop(at(s2, "image", 0.5));
  const gridOn = frame >= at(s2, "pixels", 0.6);
  const numAt = at(s2, "soixantequatre", 0.8);
  cue(numAt, "typing", { duration: 40 });
  const nums = clampLerp(frame, [numAt, numAt + 40], [0, 1]);
  const vector = ease(s3.start + 6, 30);
  const onePoint = pop(at(s3, "dimensions", 0.4));
  const brain = pop(at(s3, "cerveau", 0.5));

  // ---- Toy axes (4-5) --------------------------------------------------------------
  const A = scene(s4.start, s6.start, 180);
  const toyIn = clampLerp(frame, [s4.start + 4, s4.start + 34], [0, 1]);
  const axis1At = at(s4, "direction", 0.4);
  cue(axis1At, "whoosh", { volume: 0.35 });
  const axis1 = ease(axis1At, 30);
  const axis1Label = ding(at(s4, "premier", 0.6));
  const axis2 = frame >= s5.start ? ease(at(s5, "perpendiculaire", 0.4), 30) : 0;
  const projectAt = at(s5, "projette", 0.4);
  cue(projectAt, "whoosh", { volume: 0.35 });
  const project = frame >= s5.start ? ease(projectAt, 50) : 0;
  const keep = pop(at(s5, "lessentiel", 0.5));

  // ---- Digits map (6) ------------------------------------------------------------
  const R = scene(s6.start, s7.start, 180);
  const mapAt = at(s6, "dessinees", 0.4);
  cue(mapAt, "typing", { duration: 50 });
  const mapIn = clampLerp(frame, [mapAt, mapAt + 60], [0, 1]);
  const labelsAt = at(s6, "regroupent", 0.4);
  Array.from({ length: 10 }).forEach((_, d) => cue(labelsAt + d * 5, "pop", { volume: 0.35 }));
  const labelsIn = clampLerp(frame, [labelsAt, labelsAt + 60], [0, 1]);
  const groups = ding(labelsAt + 55);

  // ---- Code (7) ----------------------------------------------------------------
  const C = scene(s7.start, s8.start, 170);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.3);
  const last = CODE.length - 1;
  const typingEnd = starts[last] + CODE[last].length * 0.3;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [cmdDone + 6, cmdDone + 16, Math.max(cmdDone + 26, at(s7, "vingtneuf", 0.3))];
  outAt.forEach((o) => cue(o, "tick"));
  const infoCard = ding(outAt[2] + 8);

  // ---- Takeaway (8) --------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100, 190);
  const cardAt = [cue(at(s8, "resume", 0.3), "pop"), cue(at(s8, "axes", 0.3), "pop"), cue(at(s8, "gardant", 0.4), "pop")];
  const askIn = pop(at(s8, "sujet", 0.4));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );

  const sample = IMAGES[3];
  const vectorText = `[${sample.slice(0, 12).join(", ")}, …]`;

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {Hk.visible ? (
        <div style={{ ...Hk.style, gap: 22, alignItems: "center" }}>
          <Digit img={sample} size={430} numbers={hookNumbers} amount={popRaw(s1.start)} />
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 96, color: COLORS.red, lineHeight: 1, opacity: Math.min(1, dims * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, dims)})` }}>64 DIMENSIONS</div>
          <Pill text="IMPOSSIBLE À DESSINER…" color="#30363d" textColor="white" amount={impossible} fontSize={34} />
          <Pill text="SAUF SI ON TRICHE" color={COLORS.yellow} amount={cheat} fontSize={38} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="L'ACP" size={130} />
        </div>
      ) : null}

      {D.visible ? (
        <div style={{ ...D.style, gap: 22, alignItems: "center" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {IMAGES.map((img, d) => (
              <Digit key={d} img={img} size={76} amount={popRaw(cue(thumbsAt + d * 4, "pop", { volume: 0.3 }))} />
            ))}
          </div>
          {bigDigit > 0 ? <Digit img={sample} size={frame < s3.start ? 480 : 400} numbers={nums} gridLines={gridOn} amount={bigDigit} /> : null}
          {frame < s3.start ? (
            <InfoCard label="CHIFFRES ÉCRITS À LA MAIN" color={COLORS.blue} style={{ width: W - 60 }}>
              {big("1 IMAGE = 8 × 8 PIXELS", "white", bigDigit, 40)}
              {big(<>= <span style={{ color: COLORS.yellow }}>64 NOMBRES</span> (0 = noir, 16 = blanc)</>, "white", ease(numAt), 32)}
            </InfoCard>
          ) : (
            <InfoCard label="1 IMAGE = 1 POINT" color={COLORS.red} style={{ width: W - 60 }}>
              <div style={{ textAlign: "center", fontFamily: FONT_CODE, fontWeight: 700, fontSize: 26, color: COLORS.yellow, opacity: vector }}>{vectorText}</div>
              {big(<>64 NOMBRES = <span style={{ color: COLORS.red }}>64 DIMENSIONS</span></>, "white", onePoint, 38)}
              {big("NOTRE CERVEAU : 3 MAXIMUM", COLORS.yellow, brain, 34)}
            </InfoCard>
          )}
        </div>
      ) : null}

      {A.visible ? (
        <div style={{ ...A.style, gap: 22 }}>
          <ToyPlot height={660} pointsIn={toyIn} axis1={axis1} axis2={axis2} project={project} spread={keep} />
          {frame < s5.start ? (
            <InfoCard label="L'ACP CHERCHE…" color={COLORS.yellow}>
              {big("LA DIRECTION OÙ LES DONNÉES S'ÉTALENT LE PLUS", "white", axis1, 32)}
              {big("→ C'EST L'AXE 1", COLORS.yellow, axis1Label, 44)}
            </InfoCard>
          ) : (
            <InfoCard label="PROJETER" color={COLORS.blue}>
              {big(<><span style={{ color: COLORS.blue }}>AXE 2</span> : PERPENDICULAIRE AU PREMIER</>, "white", axis2, 32)}
              {big("CHAQUE POINT → SON OMBRE SUR L'AXE 1", "white", ease(projectAt), 32)}
              {big(<>L'AXE 1 GARDE <span style={{ color: COLORS.green }}>94 %</span> DE L'ÉTALEMENT</>, COLORS.green, keep, 34)}
            </InfoCard>
          )}
        </div>
      ) : null}

      {R.visible ? (
        <div style={{ ...R.style, gap: 22 }}>
          <DigitsMap height={760} pointsIn={mapIn} labelsIn={labelsIn} />
          <InfoCard label="1797 IMAGES · 64 → 2 DIMENSIONS" color={COLORS.green}>
            {big("LES CHIFFRES SE REGROUPENT TOUT SEULS !", COLORS.green, groups, 34)}
          </InfoCard>
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 16 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({
              code,
              typeAt: starts[i],
              fpc: 0.3,
              highlight: i === 4 || i === 5 ? { from: at(s7, "pca", 0.3), to: at(s7, "deux", 0.4, 2), color: COLORS.yellow, badge: i === 4 ? "2 AXES" : undefined } : undefined,
            }))}
            fileName={FILE_NAME}
            fontSize={28}
            lineHeight={44}
            terminalFontSize={30}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 2 ? COLORS.yellow : COLORS.green })) }}
          />
          <InfoCard label="CE QU'ON GARDE" color={COLORS.green} style={{ opacity: Math.min(1, infoCard * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, infoCard)})` }}>
            {big(<>AXE 1 : {Math.round(RATIO[0] * 100)} % · AXE 2 : {Math.round(RATIO[1] * 100)} % → <span style={{ color: COLORS.green }}>29 % DE L'INFO</span></>, "white", 1, 28)}
            {big("…ET ÇA SUFFIT POUR VOIR LES GROUPES", COLORS.yellow, ease(at(s7, "suffit", 0.4)), 26)}
          </InfoCard>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          <DigitsMap height={470} pointsIn={1} labelsIn={1} />
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="AXES" detail="Les directions où les données s'étalent le plus" />
          <TakeawayCard at={cardAt[1]} color={COLORS.blue} label="PROJETER" detail="Chaque point sur quelques axes" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="RÉSUMER" detail="64 colonnes → 2, l'essentiel reste" />
          <Pill text="QUEL SUJET LA SEMAINE PROCHAINE ? DIS-LE EN COMMENTAIRE" color={COLORS.yellow} amount={askIn} fontSize={26} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
