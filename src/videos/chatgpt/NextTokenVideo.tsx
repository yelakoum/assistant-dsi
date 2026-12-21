import "../../fonts";
import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TakeawayCard } from "../../components/TakeawayCard";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { clampLerp } from "../../lib/anim";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { CANDIDATES, LOGITS, NEXT_CODE, NEXT_OUTPUT, softmax } from "./data";
import { ChatWindow, ProbabilityBars } from "./parts";

export const CHATGPT_NEXT_ID = "chatgpt-next-token";
const W = 900;
const CONTINUATION = [" lait", " et", " il", " ronronne", "."];

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Des " }, { text: "scores", color: COLORS.yellow }],
  [{ text: "Des " }, { text: "probabilités", color: COLORS.yellow }],
  [{ text: "Mot " }, { text: "après mot", color: COLORS.green }],
  [{ text: "La " }, { text: "température", color: COLORS.red }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

const Prompt: React.FC<{ filled: string | null; amount: number; frame: number; size?: number }> = ({ filled, amount, frame, size = 64 }) => (
  <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color: "white", opacity: Math.min(1, amount * 1.4) }}>
    Le chat boit du{" "}
    {filled ? (
      <span style={{ color: COLORS.yellow }}>{filled}</span>
    ) : (
      <span style={{ display: "inline-block", width: size * 2.2, borderBottom: `8px solid ${COLORS.yellow}`, opacity: frame % 40 < 22 ? 1 : 0.3 }} />
    )}
  </div>
);

export const NextTokenVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 7);
  const [s1, s2, s3, s4, s5, s6, s7] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));
  const probs = softmax(LOGITS);

  // ---- Hook (1) ----------------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const reply = ["Le", " chat", " boit", " du", " lait", "."];
  const replyStart = s1.start + 40;
  const shown = Math.max(0, Math.min(reply.length, Math.floor((frame - replyStart) / 16)));
  for (let k = 0; k < reply.length; k++) cue(replyStart + k * 16, "tick", { volume: 0.25 });
  const onlyThing = ding(at(s1, "suivant", 0.5));
  const introIn = pop(at(s1, "aujourdhui", 0.75));
  const topicAt = at(s1, "comment", 0.9);
  "MOT SUIVANT".split("").forEach((c, i) => c !== " " && cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Scores (2) → probabilities (3) -------------------------------------------------------
  const P = scene(s2.start, s4.start);
  const promptIn = pop(s2.start + 8);
  const scoresIn = ease(cue(at(s2, "score", 0.4), "whoosh"), 25);
  const toProb = ease(cue(at(s2, "probabilites", 0.9), "whoosh"), 30);
  const barIns = [at(s3, "soixantequatorze", 0.1), at(s3, "douze", 0.3), at(s3, "huit", 0.45), at(s3, "six", 0.6)].map((t) => popRaw(cue(t, "pop")));
  const drawAt = at(s3, "hasard", 0.85);
  const spinning = frame >= drawAt && frame < drawAt + 50;
  const landed = frame >= drawAt + 50;
  for (let k = 0; k < 10; k++) cue(drawAt + k * 5, "tick", { volume: 0.2 });
  ding(drawAt + 50);
  const pointer = spinning ? Math.floor((frame - drawAt) / 5) % CANDIDATES.length : 0;
  const shownValues = LOGITS.map((l, i) => (frame < s3.start ? (l / 3.2) * (1 - toProb) + probs[i] * toProb : probs[i]));
  const barAmounts = frame < s3.start ? LOGITS.map(() => scoresIn) : barIns.map((b, i) => Math.max(b, i === 0 ? 1 : 0, scoresIn * 0.3));

  // ---- Autoregressive loop (4) ----------------------------------------------------------------
  const A = scene(s4.start, s5.start);
  const appendAt = [at(s4, "ajoute", 0.05), at(s4, "recommence", 0.2), at(s4, "mot", 0.4), at(s4, "ecrit", 0.5), at(s4, "reponse", 0.6)];
  appendAt.forEach((t) => cue(t, "pop"));
  const appended = appendAt.filter((t) => frame >= t).length;
  const autoChip = ding(at(s4, "autoregressif", 0.85));

  // ---- Temperature (5) ----------------------------------------------------------------------------
  const Tm = scene(s5.start, s6.start);
  const lowAt = at(s5, "basse", 0.3);
  const highAt = at(s5, "haute", 0.7);
  const temp = frame < lowAt ? 1 : frame < highAt ? 1 - 0.5 * ease(cue(lowAt, "whoosh"), 30) : 0.5 + 1.5 * ease(cue(highAt, "whoosh"), 40);
  const tempProbs = softmax(LOGITS, temp);
  const predictable = pop(at(s5, "previsible", 0.6));
  const creative = ding(at(s5, "creatif", 0.92));

  // ---- Code (6) -------------------------------------------------------------------------------------
  const K = scene(s6.start, s7.start);
  const starts = scheduleTyping(NEXT_CODE, s6.start + 8, 0.28);
  const typingEnd = starts[NEXT_CODE.length - 1] + NEXT_CODE[NEXT_CODE.length - 1].length * 0.28;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, "python mot_suivant.py");
  const outAt = [cmdDone + 6, Math.max(cmdDone + 12, at(s6, "temperatures", 0.6)), Math.max(cmdDone + 18, at(s6, "facons", 0.8))];
  outAt.forEach((o) => cue(o, "tick"));

  // ---- Takeaway (7) -----------------------------------------------------------------------------------
  const Tk = scene(s7.start, durationInFrames + 100);
  const cardAt = [cue(at(s7, "predit", 0.25), "pop"), cue(at(s7, "encore", 0.35), "pop")];
  const tomorrow = pop(at(s7, "demain", 0.55));
  const sub = pop(at(s7, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const panel = (children: React.ReactNode, style: React.CSSProperties = {}) => (
    <div style={{ padding: "30px 26px", borderRadius: 26, backgroundColor: "rgba(13,17,23,0.85)", border: "2px solid rgba(255,255,255,0.08)", ...style }}>{children}</div>
  );
  const thermoColor = interpolateColors(Math.min(1, (temp - 0.5) / 1.5), [0, 1], [COLORS.blue, COLORS.red]);

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 26, alignItems: "center" }}>
          <ChatWindow width={W} user="Complète : le chat boit du…" userIn={pop(s1.start + 6)} reply={reply} shownTokens={shown} replyIn={ease(replyStart - 4)} frame={frame} />
          <Pill text="UNE SEULE CHOSE : DEVINER LE MOT SUIVANT" color={COLORS.yellow} amount={onlyThing} fontSize={32} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="MOT SUIVANT" size={100} />
        </div>
      ) : null}

      {P.visible ? (
        <div style={{ ...P.style, gap: 34, top: 300 }}>
          {panel(<Prompt filled={landed ? "lait" : spinning ? CANDIDATES[pointer] : null} amount={promptIn} frame={frame} />)}
          {panel(
            <>
              <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 26, letterSpacing: 2, color: frame < s3.start && toProb < 0.5 ? COLORS.yellow : COLORS.green, marginBottom: 20 }}>
                {frame < s3.start && toProb < 0.5 ? "SCORES DU MODÈLE (LOGITS)" : "PROBABILITÉS (SOFTMAX)"}
              </div>
              <ProbabilityBars
                labels={CANDIDATES}
                values={shownValues}
                ins={barAmounts}
                format={(v, i) => (frame < s3.start && toProb < 0.5 ? fr(LOGITS[i], 1) : `${Math.round(v * 100)} %`)}
                highlight={spinning ? pointer : 0}
              />
            </>,
          )}
          {big(landed ? "TIRÉ AU SORT : « LAIT » ✓" : "", COLORS.green, landed ? 1 : 0, 40)}
        </div>
      ) : null}

      {A.visible ? (
        <div style={{ ...A.style, gap: 34, top: 320 }}>
          {panel(
            <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 56, color: "white", lineHeight: 1.4, textAlign: "center" }}>
              Le chat boit du
              {CONTINUATION.slice(0, appended).map((t, i) => (
                <span key={i} style={{ color: i === appended - 1 ? COLORS.yellow : "white" }}>
                  {t}
                </span>
              ))}
              <span style={{ opacity: frame % 30 < 15 ? 1 : 0.2 }}>▍</span>
            </div>,
          )}
          {panel(
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, fontFamily: FONT_UI, fontWeight: 900, fontSize: 34, color: "white" }}>
              <span style={{ color: COLORS.blue }}>PRÉDIRE</span>
              <span>→</span>
              <span style={{ color: COLORS.yellow }}>AJOUTER</span>
              <span>→</span>
              <span style={{ color: COLORS.green }}>RECOMMENCER</span>
              <span style={{ fontSize: 50, color: COLORS.green, transform: `rotate(${frame * 4}deg)`, display: "inline-block" }}>↻</span>
            </div>,
          )}
          <Pill text="MODÈLE AUTORÉGRESSIF" color={COLORS.green} amount={autoChip} fontSize={36} />
          {big("(suite inventée pour l'exemple)", "#8b949e", ease(s4.start + 20), 24)}
        </div>
      ) : null}

      {Tm.visible ? (
        <div style={{ ...Tm.style, gap: 30, top: 300 }}>
          {panel(
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 34, color: "white", width: 220 }}>TEMPÉRATURE</span>
              <div style={{ flex: 1, height: 30, borderRadius: 15, background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.red})`, position: "relative" }}>
                <div style={{ position: "absolute", left: `${clampLerp(temp, [0.4, 2.1], [0, 100])}%`, top: -12, width: 14, height: 54, borderRadius: 7, backgroundColor: "white", boxShadow: `0 0 18px ${thermoColor}`, transform: "translateX(-7px)" }} />
              </div>
              <span style={{ width: 110, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 44, color: thermoColor }}>{fr(temp, 1)}</span>
            </div>,
          )}
          {panel(<ProbabilityBars labels={CANDIDATES} values={tempProbs} ins={CANDIDATES.map(() => 1)} />)}
          <div style={{ display: "flex", justifyContent: "center", gap: 18 }}>
            <Pill text="BASSE = PRÉVISIBLE" color={COLORS.blue} amount={predictable} fontSize={30} />
            <Pill text="HAUTE = CRÉATIF" color={COLORS.red} textColor="white" amount={creative} fontSize={30} />
          </div>
        </div>
      ) : null}

      {K.visible ? (
        <div style={{ ...K.style, gap: 22, top: 260 }}>
          <CodeRun
            lines={NEXT_CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.28, highlight: i === 4 ? { from: starts[4], to: terminalAt, color: COLORS.red, badge: "÷ T" } : undefined }))}
            fileName="mot_suivant.py"
            fontSize={30}
            lineHeight={50}
            statusText="Python 3.12   NumPy"
            terminal={{ at: terminalAt, command: "python mot_suivant.py", outputs: NEXT_OUTPUT.map((text, i) => ({ text, at: outAt[i], color: [COLORS.green, COLORS.blue, COLORS.red][i] })) }}
          />
          {panel(
            <div style={{ display: "flex", justifyContent: "space-around", fontFamily: FONT_UI, fontWeight: 900, fontSize: 30 }}>
              <span style={{ color: COLORS.green }}>T = 1 → 74 %</span>
              <span style={{ color: COLORS.blue }}>T = 0,5 → 96 %</span>
              <span style={{ color: COLORS.red }}>T = 2 → 50 %</span>
            </div>,
            { opacity: Math.min(1, ease(outAt[2] + 6) * 1.4), padding: "20px 20px" },
          )}
        </div>
      ) : null}

      {Tk.visible ? (
        <div style={{ ...Tk.style, gap: 22, top: 240 }}>
          {panel(<Prompt filled="lait" amount={1} frame={frame} size={56} />)}
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="MOT SUIVANT" detail="Des probabilités pour chaque token" />
          <TakeawayCard at={cardAt[1]} color={COLORS.green} label="EN BOUCLE" detail="Il ajoute le mot et recommence" />
          <TakeawayCard at={cardAt[1] + 16} color={COLORS.red} label="TEMPÉRATURE" detail="Règle le hasard : prévisible ↔ créatif" />
          <Pill text="DEMAIN : COMMENT IL COMPREND LE SENS DES MOTS" color={COLORS.yellow} amount={tomorrow} fontSize={26} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
