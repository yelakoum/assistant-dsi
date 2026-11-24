import "../../fonts";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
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
import { fr } from "../linear-regression/data";
import { BIAS, CODE, COMMAND, FILE_NAME, INPUTS, OUTPUT, P, WEIGHTS, Z } from "./data";
import { Network, NeuronDiagram, NeuronState } from "./Diagrams";

export const NEURON_ID = "neuron";

const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Vas-tu " }, { text: "courir ?", color: COLORS.blue }],
  [{ text: "Les " }, { text: "poids", color: COLORS.yellow }],
  [{ text: "La " }, { text: "somme", color: COLORS.yellow }],
  [{ text: "L'" }, { text: "activation", color: COLORS.green }],
  [{ text: "L'" }, { text: "apprentissage", color: COLORS.green }],
  [{ text: "Le " }, { text: "réseau", color: COLORS.blue }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

export const NeuronVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 9);
  const [s1, s2, s3, s4, s5, s6, s7, s8, s9] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Scene A: hook (1) -----------------------------------------------------
  const A = scene(s1.start, s2.start, 30);
  const netIn = ease(s1.start + 4, 70);
  const aiPill = pop(s1.start + 10);
  const bricks = ding(at(s1, "briques", 0.4));
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "neurone", 0.85);
  "LE NEURONE".split("").forEach((c, i) => c !== " " && cue(topicAt + i * 4, "pop", { volume: 0.4 }));

  // ---- Scene B: one neuron (2-6) --------------------------------------------
  const B = scene(s2.start, s7.start);
  const learnStart = s6.start + 20;
  const learnP = clampLerp(frame, [learnStart, at(s6, "gradient", 0.85)], [0, 1]);
  const learning = frame >= learnStart && learnP < 1;
  const wob = (1 - learnP) * (learnP > 0 ? 1 : 0);
  const neuron: NeuronState = {
    inputsIn: [pop(at(s2, "soleil", 0.6)), pop(at(s2, "fatigue", 0.8))],
    weightsIn: ease(cue(at(s3, "poids", 0.2), "pop"), 25),
    posGlow: ease(at(s3, "positivement", 0.55)),
    negGlow: ease(at(s3, "negativement", 0.85)),
    sumIn: pop(at(s4, "additionne", 0.05)),
    biasIn: pop(at(s4, "biais", 0.25)),
    zIn: learning ? 0 : ease(at(s4, "regression", 0.65)),
    activationIn: pop(at(s5, "sigmoide", 0.2)),
    outputIn: learning ? 0 : ding(at(s5, "quatrevingtdeux", 0.65)),
    flow: frame >= at(s4, "additionne", 0.05) ? 1 : 0,
    w1: WEIGHTS.soleil + 0.9 * wob * Math.cos((frame - learnStart) / 7),
    w2: WEIGHTS.fatigue + 0.9 * wob * Math.sin((frame - learnStart) / 6),
  };
  if (frame >= learnStart) for (let k = 0; k < 6; k++) cue(learnStart + k * 22, "tick", { volume: 0.3 });

  const courir = pop(at(s2, "courir", 0.25));
  const terms = [pop(at(s4, "additionne", 0.05)), pop(at(s4, "tout", 0.12)), pop(at(s4, "biais", 0.25)), ding(at(s4, "regression", 0.65))];
  const linear = pop(at(s4, "b", 0.9));
  const run = ding(at(s5, "courir", 0.9));
  const gradient = ding(at(s6, "gradient", 0.85));

  // ---- Scene C: network (7) --------------------------------------------------
  const C = scene(s7.start, s8.start);
  const layersIn = ease(cue(at(s7, "couches", 0.2), "whoosh"), 60);
  const netChip = pop(at(s7, "reseau", 0.45));
  const deepChip = ding(at(s7, "deep", 0.8));

  // ---- Scene D: code (8) -----------------------------------------------------
  const D = scene(s8.start, s9.start);
  const starts = scheduleTyping(CODE, s8.start + 8, 0.3, { 1: at(s8, "entrees", 0.25), 2: at(s8, "poids", 0.35), 3: at(s8, "biais", 0.45), 5: at(s8, "sigmoide", 0.55) });
  const typingEnd = starts[6] + CODE[6].length * 0.3;
  CODE.forEach((c, i) => cue(starts[i], "typing", { duration: c.length * 0.3 }));
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s8, "resultat", 0.75))];
  cue(outAt[0], "tick");
  const meaning = ding(outAt[0] + 8);

  // ---- Scene E: takeaway (9) -------------------------------------------------
  const E = scene(s9.start, durationInFrames + 100);
  const cardAt = [cue(at(s9, "ponderee", 0.25), "pop"), cue(at(s9, "biais", 0.4), "pop"), cue(at(s9, "activation", 0.5), "pop")];
  const commentPill = pop(at(s9, "commentaire", 0.75));
  const sub = pop(at(s9, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const term = (text: string, amount: number, color = "white") => (
    <span style={{ color, opacity: Math.min(1, amount * 1.4), display: "inline-block", transform: `translateY(${(1 - Math.min(1, amount)) * 16}px)` }}>{text}</span>
  );

  let card: React.ReactNode = null;
  if (frame < s3.start) {
    card = (
      <InfoCard label="L'EXEMPLE" color={COLORS.blue}>
        {big(<>VAS-TU ALLER <span style={{ color: COLORS.blue }}>COURIR</span> ?</>, "white", courir, 48)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    card = (
      <InfoCard label="POIDS = IMPORTANCE" color={COLORS.yellow}>
        {big(<>soleil × <span style={{ color: COLORS.green }}>{fr(WEIGHTS.soleil, 1)}</span> → ça motive</>, "white", ease(at(s3, "positivement", 0.55)), 34)}
        {big(<>fatigue × <span style={{ color: COLORS.red }}>{fr(WEIGHTS.fatigue, 1)}</span> → ça freine</>, "white", ease(at(s3, "negativement", 0.85)), 34)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    card = (
      <InfoCard label="SOMME PONDÉRÉE + BIAIS" color={COLORS.yellow}>
        <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 32, color: "white", textAlign: "center", whiteSpace: "nowrap" }}>
          z = {term(`1×${fr(WEIGHTS.soleil, 1)}`, terms[0])} {term(`+ ${fr(INPUTS.fatigue, 1)}×(${fr(WEIGHTS.fatigue, 1)})`, terms[1])} {term(`${fr(BIAS, 2)}`, terms[2], COLORS.yellow)}{" "}
          {term(`= ${fr(Z, 1)}`, terms[3], COLORS.yellow)}
        </div>
        {big(<>= <span style={{ color: COLORS.yellow }}>w·x + b</span>, comme la régression !</>, "white", linear, 34)}
      </InfoCard>
    );
  } else if (frame < s6.start) {
    card = (
      <InfoCard label="ACTIVATION" color={COLORS.green}>
        <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 44, color: "white", textAlign: "center" }}>
          σ({fr(Z, 1)}) = <span style={{ color: COLORS.green }}>{fr(P, 2)}</span>
        </div>
        {big("→ 82 % : TU VAS COURIR !", COLORS.green, run, 40)}
      </InfoCard>
    );
  } else {
    const err = 0.9 * (1 - learnP) + 0.08;
    card = (
      <InfoCard label="L'APPRENTISSAGE" color={COLORS.green}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "#c9d1d9", width: 150 }}>ERREUR</span>
          <div style={{ flex: 1, height: 28, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <div style={{ width: `${err * 100}%`, height: "100%", borderRadius: 14, backgroundColor: err > 0.4 ? COLORS.red : COLORS.green }} />
          </div>
        </div>
        <div style={{ height: 10 }} />
        {big("LE NEURONE AJUSTE SES POIDS", "white", ease(s6.start + 20), 34)}
        <div style={{ height: 8 }} />
        <Pill text="= DESCENTE DE GRADIENT" color={COLORS.green} amount={gradient} fontSize={32} />
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {A.visible ? (
        <div style={{ ...A.style, gap: 18, alignItems: "center" }}>
          <Pill text="LES IA QUI ÉCRIVENT, DESSINENT, PARLENT…" color={COLORS.yellow} amount={aiPill} fontSize={32} />
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <Network layers={[4, 6, 6, 6, 3]} width={W} height={560} frame={frame} drawIn={netIn} highlight={bricks} />
          </div>
          {big(<>= DES <span style={{ color: COLORS.yellow }}>MILLIARDS</span> DE BRIQUES</>, "white", bricks, 40)}
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="LE NEURONE" size={96} />
        </div>
      ) : null}

      {B.visible ? (
        <div style={{ ...B.style, gap: 18 }}>
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <NeuronDiagram s={neuron} width={W} height={600} frame={frame} />
          </div>
          {card}
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 22, alignItems: "center" }}>
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <Network layers={[3, 5, 5, 4, 2]} width={W} height={640} frame={frame} drawIn={layersIn} />
          </div>
          {big("CHAQUE ROND = UN NEURONE", "#c9d1d9", layersIn, 30)}
          <div style={{ display: "flex", gap: 18 }}>
            <Pill text="RÉSEAU DE NEURONES" color={COLORS.blue} amount={netChip} fontSize={34} />
            <Pill text="DEEP LEARNING" color={COLORS.yellow} amount={deepChip} fontSize={34} />
          </div>
        </div>
      ) : null}

      {D.visible ? (
        <div style={{ ...D.style, gap: 22, top: 230 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.3 }))}
            fileName={FILE_NAME}
            statusText="Python 3.12   NumPy"
            fontSize={32}
            lineHeight={52}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: COLORS.green })) }}
          />
          <InfoCard label="RÉSULTAT" color={COLORS.green} style={{ opacity: Math.min(1, meaning * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, meaning)})` }}>
            {big(<>z = 1,5 → p = <span style={{ color: COLORS.green }}>0,82</span> → tu vas courir !</>, "white", 1, 38)}
          </InfoCard>
        </div>
      ) : null}

      {E.visible ? (
        <div style={{ ...E.style, gap: 18 }}>
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <NeuronDiagram
              s={{ inputsIn: [1, 1], weightsIn: 1, posGlow: 0, negGlow: 0, sumIn: 1, biasIn: 1, zIn: 1, activationIn: 1, outputIn: 1, flow: 1, w1: WEIGHTS.soleil, w2: WEIGHTS.fatigue }}
              width={W}
              height={480}
              frame={frame}
            />
          </div>
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="Σ wᵢxᵢ" detail="Une somme pondérée des entrées" />
          <TakeawayCard at={cardAt[1]} color={COLORS.blue} label="+ b" detail="Plus un biais" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="σ" detail="Une activation → une probabilité" />
          <Pill text="QUEL SUJET ENSUITE ? COMMENTE" color={COLORS.yellow} amount={commentPill} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
