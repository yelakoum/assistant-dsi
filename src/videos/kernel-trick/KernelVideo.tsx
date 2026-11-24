import "../../fonts";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { CODE, COMMAND, FILE_NAME, OUTPUT } from "./data";
import { Scene3D, Scene3DState } from "./Scene3D";

export const KERNEL_TRICK_ID = "kernel-trick";

const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Le " }, { text: "problème", color: COLORS.red }],
  [{ text: "L'astuce : " }, { text: "une dimension", color: COLORS.yellow }],
  [{ text: "Regarde " }, { text: "en 3D", color: COLORS.yellow }],
  [{ text: "Un plan… " }, { text: "un cercle !", color: COLORS.yellow }],
  [{ text: "Le vrai " }, { text: "kernel trick", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

export const KernelVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, fadeOut, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Scene A: the 3D story (1-6) -----------------------------------------
  const A = scene(s1.start, s7.start, 30);
  const tiltUp = ease(cue(at(s3, "dimension", 0.2), "whoosh"), 45);
  const tiltDown = ease(cue(at(s5, "haut", 0.6), "whoosh"), 40);
  const spin = frame < s3.start ? 0 : 0.5 * Math.min(1, (frame - s3.start) / 400) * (1 - tiltDown);
  const tryAngle =
    frame < s2.start ? (frame - s1.start) / 45 : [0.3, 1.4, 2.4, 0.9][Math.min(3, Math.floor(Math.max(0, frame - at(s2, "essaie", 0.6)) / 26))];
  const scene3d: Scene3DState = {
    pointsIn: ease(s1.start + 4, 40),
    tilt: tiltUp * (1 - tiltDown),
    spin,
    lift: ease(cue(at(s4, "restent", 0.15), "whoosh"), 90),
    plane: ease(cue(at(s5, "plan", 0.2), "pop"), 20),
    circle: ease(cue(at(s5, "cercle", 0.85), "ding"), 30),
    tryLine: { angle: tryAngle, amount: (frame < s2.start ? ease(s1.start + 30) : 1) * fadeOut(s3.start, 15) },
    pairs: ease(cue(at(s6, "compare", 0.6), "pop"), 60),
    zAxis: tiltUp * (1 - tiltDown),
  };
  // Small vertical shift so the intro text fits under the chart.
  const chartH = 760;

  const impossible = pop(at(s1, "droite", 0.25));
  const introIn = pop(at(s1, "aujourdhui", 0.7));
  const topicAt = at(s1, "kernel", 0.85);
  "KERNEL TRICK".split("").forEach((c, i) => c !== " " && cue(topicAt + i * 4, "pop", { volume: 0.4 }));
  const problemRows = [pop(at(s2, "centre", 0.25)), pop(at(s2, "autour", 0.4))];
  const neverWorks = ding(at(s2, "jamais", 0.9));
  const formula = ding(at(s3, "calcule", 0.5));
  const distNote = pop(at(s3, "distance", 0.75));
  const separated = ding(at(s4, "separent", 0.85));
  const planeCard = pop(at(s5, "plan", 0.2));
  const circleCard = pop(at(s5, "cercle", 0.85));
  const noLift = pop(at(s6, "jamais", 0.3));
  const kernelFn = ding(at(s6, "noyau", 0.9));

  // ---- Scene B: code (7) ----------------------------------------------------
  const Bsc = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.25);
  const typingEnd = starts[8] + CODE[8].length * 0.25;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "soixante", 0.4)), Math.max(cmdDone + 12, at(s7, "rbf", 0.7))];
  outAt.forEach((o) => cue(o, "tick"));
  ding(outAt[1] + 8);
  const chips = outAt.map((o) => popRaw(o + 4));

  // ---- Scene C: takeaway (8) -----------------------------------------------
  const Csc = scene(s8.start, durationInFrames + 100);
  const finalScene: Scene3DState = { pointsIn: 1, tilt: 0, spin: 0, lift: 1, plane: 0, circle: 1, tryLine: null, pairs: 0, zAxis: 0 };
  const rule = ding(at(s8, "espace", 0.3));
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div
      style={{
        textAlign: "center",
        fontFamily: FONT_UI,
        fontWeight: 900,
        fontSize: size,
        color,
        opacity: Math.min(1, amount * 1.4),
        transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})`,
      }}
    >
      {text}
    </div>
  );
  const mono = (text: React.ReactNode, amount: number, size = 52, color = "white") => (
    <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size, color, textAlign: "center", whiteSpace: "nowrap", opacity: Math.min(1, amount * 1.4), transform: `translateY(${(1 - Math.min(1, amount)) * 20}px)` }}>
      {text}
    </div>
  );

  let below: React.ReactNode = null;
  if (frame < s2.start) {
    below = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="KERNEL TRICK" size={82} />
      </div>
    );
  } else if (frame < s3.start) {
    below = (
      <InfoCard label="LE PROBLÈME" color={COLORS.red}>
        {big(
          <>
            <span style={{ color: COLORS.blue }}>● BLEUS AU CENTRE</span>{" "}
            <span style={{ color: COLORS.red, opacity: Math.min(1, problemRows[1] * 1.4) }}>· ● ROUGES AUTOUR</span>
          </>,
          "white",
          problemRows[0],
          30,
        )}
        <div style={{ height: 8 }} />
        {big("✗ AUCUNE DROITE NE MARCHE", COLORS.red, neverWorks, 42)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    below = (
      <InfoCard label="ON AJOUTE UNE DIMENSION" color={COLORS.yellow}>
        {mono(<>z = x² + y²</>, formula, 64, COLORS.yellow)}
        {big("= distance au centre, au carré", "#c9d1d9", distNote, 30)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    below = (
      <InfoCard label="EN 3D" color={COLORS.green}>
        {big(<>centre → <span style={{ color: COLORS.blue }}>en bas</span> · extérieur → <span style={{ color: COLORS.red }}>en haut</span></>, "white", ease(s4.start + 20), 32)}
        <div style={{ height: 8 }} />
        {big("ILS SE SÉPARENT !", COLORS.green, separated, 50)}
      </InfoCard>
    );
  } else if (frame < s6.start) {
    below = (
      <InfoCard label="LE PLAN DE COUPE" color={COLORS.yellow}>
        {big("UN PLAN EN 3D…", "white", planeCard, 40)}
        {big("= UN CERCLE EN 2D !", COLORS.yellow, circleCard, 50)}
      </InfoCard>
    );
  } else {
    below = (
      <InfoCard label="LA FONCTION NOYAU" color={COLORS.green}>
        {big("SANS CALCULER LA 3D : ON COMPARE LES POINTS 2 À 2", "white", noLift, 28)}
        <div style={{ height: 10 }} />
        {mono(<>K(a, b) = e<sup style={{ fontSize: 30 }}>−γ‖a − b‖²</sup></>, kernelFn, 52, COLORS.green)}
        {big("noyau RBF", "#9aa4b2", kernelFn, 24)}
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {A.visible ? (
        <div style={{ ...A.style, top: frame < s2.start ? 30 : 180, gap: 18 }}>
          <div style={{ position: "relative" }}>
            <Scene3D s={scene3d} width={W} height={frame < s2.start ? 700 : chartH} frame={frame} />
            {impossible > 0 && frame < s2.start ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "46%",
                  padding: "6px 30px",
                  border: `9px solid ${COLORS.red}`,
                  borderRadius: 20,
                  color: COLORS.red,
                  backgroundColor: "rgba(0,0,0,0.6)",
                  fontFamily: FONT_UI,
                  fontWeight: 900,
                  fontSize: 84,
                  opacity: Math.min(1, impossible) * fadeOut(at(s1, "pourtant", 0.4) + 20),
                  transform: `translate(-50%, -50%) rotate(-8deg) scale(${2 - Math.min(1, impossible)})`,
                  whiteSpace: "nowrap",
                }}
              >
                IMPOSSIBLE ?
              </div>
            ) : null}
          </div>
          {below}
        </div>
      ) : null}

      {Bsc.visible ? (
        <div style={{ ...Bsc.style, gap: 22 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.25 }))}
            fileName={FILE_NAME}
            fontSize={30}
            lineHeight={48}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.red : COLORS.green })) }}
          />
          <div style={{ display: "flex", gap: 20 }}>
            {[
              { text: "LINÉAIRE : 60 %", color: COLORS.red },
              { text: "RBF : 100 %", color: COLORS.green },
            ].map((c, i) => (
              <div
                key={c.text}
                style={{
                  flex: 1,
                  textAlign: "center",
                  padding: "18px 0",
                  borderRadius: 18,
                  border: `4px solid ${c.color}`,
                  fontFamily: FONT_UI,
                  fontWeight: 900,
                  fontSize: 40,
                  color: c.color,
                  opacity: Math.min(1, chips[i] * 1.4),
                  transform: `scale(${0.6 + 0.4 * Math.min(1, chips[i])})`,
                }}
              >
                {c.text}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {Csc.visible ? (
        <div style={{ ...Csc.style, gap: 22 }}>
          <Scene3D s={finalScene} width={W} height={640} frame={frame} />
          <InfoCard label="À RETENIR" color={COLORS.yellow} style={{ opacity: Math.min(1, rule * 1.4), transform: `scale(${0.85 + 0.15 * Math.min(1, rule)})` }}>
            {big(<>PAS SÉPARABLE ? <span style={{ color: COLORS.yellow }}>CHANGE D'ESPACE !</span></>, "white", 1, 42)}
          </InfoCard>
          <Pill text="DEMAIN : LE PIÈGE DU MODÈLE « PARFAIT »" color={COLORS.yellow} amount={tomorrow} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
