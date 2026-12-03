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
import { clampLerp } from "../../lib/anim";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { CODE, COMMAND, FILE_NAME, HISTORY, OUTPUT, STEP0, STEP1 } from "./data";
import { MiniNet, MiniNetState } from "./MiniNet";

export const BACKPROP_ID = "backprop";
const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Un " }, { text: "mini-réseau", color: COLORS.blue }],
  [{ text: "Propagation " }, { text: "avant", color: COLORS.blue }],
  [{ text: "On remonte " }, { text: "l'erreur", color: COLORS.red }],
  [{ text: "Les " }, { text: "gradients", color: COLORS.red }],
  [{ text: "On " }, { text: "corrige", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

export const BackpropVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Network story (1-6) ---------------------------------------------------
  const A = scene(s1.start, s7.start, 30);
  const inHook = frame < s2.start;
  const updateAt = at(s6, "corrige", 0.1);
  const upd = ease(cue(updateAt, "whoosh"), 30);
  const forwardAt = at(s3, "traverse", 0.2);
  const backwardAt = at(s4, "remonte", 0.1);
  const net: MiniNetState = {
    nodesIn: inHook ? ease(s1.start + 6, 30) : 1,
    forward: clampLerp(frame, [cue(forwardAt, "whoosh"), forwardAt + 50], [0, 1]),
    backward: clampLerp(frame, [cue(backwardAt, "whoosh"), backwardAt + 60], [0, 1]),
    hValue: frame >= at(s3, "soixantedeux", 0.5) ? 1 : 0,
    yValue: frame >= at(s3, "vingtcinq", 0.7) ? 1 : 0,
    lossValue: inHook ? ease(s1.start + 40) : frame >= s3.start ? ding(at(s3, "cinquantesix", 0.9)) : 0,
    w1: STEP0.w1 + (STEP1.w1 - STEP0.w1) * upd,
    w2: STEP0.w2 + (STEP1.w2 - STEP0.w2) * upd,
    g1: STEP0.g1,
    g2: STEP0.g2,
    gradIn: [pop(at(s5, "quatorze", 0.9)), pop(at(s5, "quatrevingttreize", 0.4))],
    wrong: inHook || frame >= at(s3, "cinquantesix", 0.9) ? 1 : 0,
    loss: frame >= updateAt ? STEP0.loss + (STEP1.loss - STEP0.loss) * ease(at(s6, "vingt", 0.7), 20) : STEP0.loss,
  };
  if (frame >= at(s3, "soixantedeux", 0.5)) cue(at(s3, "soixantedeux", 0.5), "tick");
  cue(at(s3, "vingtcinq", 0.7), "tick");

  const whichWeight = pop(s1.start + 60);
  const introIn = pop(at(s1, "aujourdhui", 0.7));
  const topicAt = at(s1, "retropropagation", 0.85);
  "RÉTROPROPAGATION".split("").forEach((_, i) => i % 2 === 0 && cue(topicAt + i * 4, "pop", { volume: 0.35 }));
  const goalCard = pop(at(s2, "vaille", 0.9));
  const chain = ding(at(s4, "chaine", 0.9));
  const g2Row = pop(at(s5, "quatrevingttreize", 0.4));
  const g1Row = ding(at(s5, "quatorze", 0.9));
  const rule = pop(updateAt);
  const newLoss = ding(at(s6, "vingt", 0.7));
  const curve = ease(at(s6, "recommence", 0.9), 40);

  // ---- Code (7) ---------------------------------------------------------------
  const B = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 6, 0.2);
  const typingEnd = starts[CODE.length - 1] + CODE[CODE.length - 1].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "cinquantesix", 0.4)), Math.max(cmdDone + 12, at(s7, "zero", 0.45, 2))];
  outAt.forEach((o) => cue(o, "tick"));
  const torch = ding(at(s7, "backward", 0.9));

  // ---- Takeaway (8) -----------------------------------------------------------
  const C = scene(s8.start, durationInFrames + 100);
  const cardAt = [cue(at(s8, "predit", 0.25), "pop"), cue(at(s8, "corrige", 0.4), "pop"), cue(at(s8, "corrige", 0.4) + 16, "pop")];
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const mono = (text: React.ReactNode, amount: number, size = 34, color = "white") => (
    <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size, color, textAlign: "center", whiteSpace: "nowrap", opacity: Math.min(1, amount * 1.4) }}>{text}</div>
  );

  const lossCurve = (
    <Plot
      width={W}
      height={330}
      xDomain={[0, 100]}
      yDomain={[0, 0.6]}
      xTicks={[0, 25, 50, 75, 100]}
      yTicks={[0, 0.3, 0.6]}
      formatY={(v) => fr(v, 1)}
      xLabel="itérations"
      yLabel="erreur"
      children={(sc) => {
        const n = Math.round(100 * curve);
        const d = HISTORY.slice(0, n + 1).map((h, i) => `${i ? "L" : "M"} ${sc.sx(i)} ${sc.sy(h.loss)}`).join(" ");
        return n > 0 ? <path d={d} fill="none" stroke={COLORS.green} strokeWidth={6} style={{ filter: `drop-shadow(0 0 10px ${COLORS.green})` }} /> : null;
      }}
    />
  );

  let below: React.ReactNode = null;
  if (inHook) {
    below = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Pill text="QUEL POIDS CORRIGER ? ET DE COMBIEN ?" color={COLORS.yellow} amount={whichWeight} fontSize={32} />
        <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="RÉTROPROPAGATION" size={70} />
      </div>
    );
  } else if (frame < s3.start) {
    below = (
      <InfoCard label="LE BUT" color={COLORS.blue}>
        {big(<>que la sortie <span style={{ color: COLORS.blue }}>ŷ</span> vaille <span style={{ color: COLORS.green }}>1</span></>, "white", goalCard, 44)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    below = (
      <InfoCard label="PROPAGATION AVANT" color={COLORS.blue}>
        {mono(<>h = σ(0,5 × 1) = {fr(STEP0.h, 2)}</>, ease(at(s3, "soixantedeux", 0.5)), 36)}
        {mono(<>ŷ = 0,4 × {fr(STEP0.h, 2)} = {fr(STEP0.y_hat, 2)}</>, ease(at(s3, "vingtcinq", 0.7)), 36)}
        {mono(<>erreur = (ŷ − 1)² = <span style={{ color: COLORS.red }}>{fr(STEP0.loss, 2)}</span></>, ease(at(s3, "cinquantesix", 0.9)), 36)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    below = (
      <InfoCard label="LA RÈGLE DE LA CHAÎNE" color={COLORS.red}>
        {mono(<>∂L/∂w₁ = <span style={{ color: COLORS.red }}>∂L/∂ŷ</span> · <span style={{ color: COLORS.yellow }}>∂ŷ/∂h</span> · <span style={{ color: COLORS.green }}>∂h/∂w₁</span></>, chain, 36)}
        {big("on multiplie les dérivées, de la sortie vers l'entrée", "#c9d1d9", chain, 26)}
      </InfoCard>
    );
  } else if (frame < s6.start) {
    below = (
      <InfoCard label="LES GRADIENTS" color={COLORS.red}>
        {mono(<>∂L/∂w₂ = 2(ŷ−y)·h = <span style={{ color: COLORS.red }}>{fr(STEP0.g2, 2)}</span></>, g2Row, 32)}
        {mono(<>∂L/∂w₁ = 2(ŷ−y)·w₂·<span style={{ color: COLORS.green }}>h(1−h)</span>·x = <span style={{ color: COLORS.red }}>{fr(STEP0.g1, 2)}</span></>, g1Row, 28)}
      </InfoCard>
    );
  } else {
    below = (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <InfoCard label="MISE À JOUR" color={COLORS.green}>
          {mono(<>w ← w − 0,5 × gradient</>, rule, 36, COLORS.green)}
          {big(<>erreur : 0,56 → <span style={{ color: COLORS.green }}>{fr(STEP1.loss, 2)}</span> en un pas</>, "white", newLoss, 32)}
        </InfoCard>
        {curve > 0 ? lossCurve : null}
      </div>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {A.visible ? (
        <div style={{ ...A.style, top: inHook ? 60 : 190, gap: 18 }}>
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <MiniNet s={net} width={W} height={frame >= s6.start ? 420 : 520} frame={frame} />
          </div>
          {below}
        </div>
      ) : null}

      {B.visible ? (
        <div style={{ ...B.style, gap: 16 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.2 }))}
            fileName={FILE_NAME}
            fontSize={26}
            lineHeight={37}
            statusText="Python 3.12   NumPy"
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.red : COLORS.green })) }}
          />
          <Pill text="PyTorch : loss.backward() calcule tous les gradients" color={COLORS.yellow} amount={torch} fontSize={28} />
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 16 }}>
          <div style={{ borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)" }}>
            <MiniNet
              s={{ ...net, nodesIn: 1, forward: (frame / 50) % 1, backward: ((frame + 25) / 50) % 1, hValue: 1, yValue: 1, lossValue: 0, gradIn: [1, 1], wrong: 0 }}
              width={W}
              height={420}
              frame={frame}
            />
          </div>
          <TakeawayCard at={cardAt[0]} color={COLORS.blue} label="AVANT" detail="La propagation avant prédit" />
          <TakeawayCard at={cardAt[1]} color={COLORS.red} label="ARRIÈRE" detail="La rétropropagation calcule les gradients" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="CHAÎNE" detail="On multiplie les dérivées, couche par couche" />
          <Pill text="DEMAIN : 100 COUCHES SANS ACTIVATION = UNE DROITE" color={COLORS.yellow} amount={tomorrow} fontSize={26} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
