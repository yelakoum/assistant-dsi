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
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { ChapterBar } from "../entropy/Visuals";
import { Network } from "../neuron/Diagrams";
import { MINI_CODE, MINI_OUTPUT } from "./data";

export const CHATGPT_TRAINING_ID = "chatgpt-training";
const W = 900;
const STEPS = ["PRÉ-ENTRAÎNEMENT", "FINE-TUNING", "RLHF"];
const SNIPPETS = ["Il était une fois…", "def main():", "La Révolution française…", "E = mc²", "Recette : 200 g de farine", "The quick brown fox", "Bonjour à tous,", "import numpy as np", "Chapitre 1", "Selon l'article 3…"];

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Étape 1 : " }, { text: "lire", color: COLORS.blue }],
  [{ text: "Corriger " }, { text: "ses erreurs", color: COLORS.red }],
  [{ text: "Étape 2 : " }, { text: "imiter", color: COLORS.yellow }],
  [{ text: "Étape 3 : " }, { text: "préférer", color: COLORS.green }],
  [{ text: "Un " }, { text: "mini-modèle", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

const Person: React.FC<{ color: string; size?: number }> = ({ color, size = 60 }) => (
  <svg width={size} height={size} viewBox="0 0 60 60">
    <circle cx={30} cy={20} r={12} fill={color} />
    <path d="M 8 56 Q 30 26 52 56 Z" fill={color} />
  </svg>
);

export const TrainingVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 7);
  const [s1, s2, s3, s4, s5, s6, s7] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  const segIndex = seg.reduce((acc, w, i) => (frame >= w.start ? i : acc), 0);
  const step = segIndex <= 0 ? -1 : segIndex <= 2 ? 0 : segIndex === 3 ? 1 : segIndex === 4 ? 2 : -1;
  const stepsDone = segIndex >= 5 ? 3 : Math.max(0, step);

  // ---- Hook (1) ---------------------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const strong = pop(s1.start + 10);
  const stepIns = STEPS.map((_, i) => popRaw(cue(at(s1, "etapes", 0.5) + i * 10, "pop")));
  const introIn = pop(at(s1, "aujourdhui", 0.75));
  const topicAt = at(s1, "decouvre", 0.9);
  "ENTRAÎNEMENT".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.3 }));

  // ---- Pre-training (2-3) ------------------------------------------------------------------------
  const P = scene(s2.start, s4.start);
  const flowAt = at(s2, "textes", 0.4);
  const guessIn = pop(at(s2, "deviner", 0.6));
  const guessOk = ding(at(s2, "suivant", 0.65) + 20);
  const billions = ding(at(s2, "milliards", 0.8));
  if (frame >= flowAt) for (let k = 0; k < 8; k++) cue(flowAt + k * 18, "tick", { volume: 0.15 });
  const netIn = ease(s3.start + 6, 40);
  const fixIn = pop(at(s3, "corriges", 0.25));
  const backprop = ding(at(s3, "retropropagation", 0.35));
  const knowledge = ease(at(s3, "langue", 0.8), 60);

  // ---- Fine-tuning (4) ------------------------------------------------------------------------------
  const F = scene(s4.start, s5.start);
  const humans = pop(at(s4, "humains", 0.3));
  const qIn = pop(at(s4, "exemples", 0.4));
  const aIn = pop(at(s4, "reponses", 0.55));
  const assistant = ding(at(s4, "assistant", 0.9));

  // ---- RLHF (5) ---------------------------------------------------------------------------------------
  const R = scene(s5.start, s6.start);
  const answers = pop(at(s5, "plusieurs", 0.25));
  const choice = ding(at(s5, "meilleure", 0.5));
  const prefs = pop(at(s5, "preferences", 0.75));
  const rlhf = ding(at(s5, "rlhf", 0.9));

  // ---- Mini model code (6) ---------------------------------------------------------------------------
  const K = scene(s6.start, s7.start);
  const starts = scheduleTyping(MINI_CODE, s6.start + 6, 0.2);
  const typingEnd = starts[MINI_CODE.length - 1] + MINI_CODE[MINI_CODE.length - 1].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, "python mini_gpt.py");
  const outAt = [Math.max(cmdDone + 6, at(s6, "boit", 0.6)), Math.max(cmdDone + 12, at(s6, "deux", 0.65))];
  outAt.forEach((o) => cue(o, "tick"));
  const giant = ding(at(s6, "geant", 0.95));

  // ---- Takeaway (7) --------------------------------------------------------------------------------------
  const T = scene(s7.start, durationInFrames + 100);
  const cardAt = [cue(at(s7, "preentrainement", 0.15), "pop"), cue(at(s7, "finetuning", 0.25), "pop"), cue(at(s7, "rlhf", 0.35), "pop")];
  const comment = pop(at(s7, "commentaire", 0.8));
  const sub = pop(at(s7, "abonnetoi", 0.92));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const bubble = (text: string, who: "q" | "a", amount: number, extra: React.CSSProperties = {}) => (
    <div
      style={{
        alignSelf: who === "q" ? "flex-end" : "flex-start",
        maxWidth: "86%",
        padding: "16px 22px",
        borderRadius: who === "q" ? "22px 22px 6px 22px" : "22px 22px 22px 6px",
        backgroundColor: who === "q" ? "#2b5a8a" : "rgba(255,255,255,0.08)",
        fontFamily: FONT_UI,
        fontWeight: 700,
        fontSize: 32,
        color: "white",
        lineHeight: 1.35,
        opacity: Math.min(1, amount * 1.4),
        transform: `translateY(${(1 - Math.min(1, amount)) * 30}px)`,
        ...extra,
      }}
    >
      {text}
    </div>
  );
  const panel = (children: React.ReactNode, style: React.CSSProperties = {}) => (
    <div style={{ padding: "26px 24px", borderRadius: 26, backgroundColor: "rgba(13,17,23,0.85)", border: "2px solid rgba(255,255,255,0.08)", ...style }}>{children}</div>
  );

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {frame >= s2.start ? (
        <div style={{ position: "absolute", top: 158, left: 0, right: 0 }}>
          <ChapterBar chapters={STEPS} active={step} done={stepsDone} progress={frame / durationInFrames} amount={ease(s2.start, 20)} />
        </div>
      ) : null}

      {H.visible ? (
        <div style={{ ...H.style, gap: 24, alignItems: "center", top: 80 }}>
          <Pill text="COMMENT CHATGPT EST DEVENU SI FORT ?" color={COLORS.yellow} amount={strong} fontSize={34} />
          {STEPS.map((s, i) => (
            <div key={s} style={{ width: W, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 24, padding: "24px 30px", borderRadius: 26, backgroundColor: "rgba(13,17,23,0.88)", border: `4px solid ${[COLORS.blue, COLORS.yellow, COLORS.green][i]}`, opacity: Math.min(1, stepIns[i] * 1.4), transform: `translateX(${(1 - Math.min(1, stepIns[i])) * 160}px)` }}>
              <div style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: [COLORS.blue, COLORS.yellow, COLORS.green][i], display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 44, color: "#0b0b0b" }}>{i + 1}</div>
              <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 46, color: "white" }}>{s}</span>
            </div>
          ))}
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="L'ENTRAÎNEMENT" size={84} />
        </div>
      ) : null}

      {P.visible ? (
        <div style={{ ...P.style, gap: 22, top: 236 }}>
          {frame < s3.start ? (
            <>
              {panel(
                <div style={{ position: "relative", height: 380, overflow: "hidden" }}>
                  {SNIPPETS.map((t, i) => {
                    const p = ((frame - flowAt) / 90 + i / SNIPPETS.length) % 1;
                    if (frame < flowAt) return null;
                    return (
                      <div key={t} style={{ position: "absolute", left: 20 + (i % 3) * 30, top: 30 + ((i * 53) % 300), transform: `translateX(${p * 620}px) scale(${1 - p * 0.6})`, opacity: 1 - p, padding: "8px 14px", borderRadius: 10, backgroundColor: "rgba(255,255,255,0.1)", fontFamily: FONT_CODE, fontSize: 24, color: "#c9d1d9", whiteSpace: "nowrap" }}>
                        {t}
                      </div>
                    );
                  })}
                  <div style={{ position: "absolute", right: 20, top: 110, width: 170, height: 170, borderRadius: 30, backgroundColor: COLORS.blue, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 34, color: "#06121c", boxShadow: `0 0 40px ${COLORS.blue}` }}>
                    MODÈLE
                  </div>
                </div>,
              )}
              {panel(
                <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 48, color: "white", textAlign: "center", opacity: Math.min(1, guessIn * 1.4) }}>
                  « Le chat boit du <span style={{ color: guessOk > 0 ? COLORS.green : COLORS.yellow }}>{guessOk > 0 ? "lait ✓" : "???"}</span> »
                </div>,
              )}
              {big(<>× DES <span style={{ color: COLORS.yellow }}>MILLIARDS</span> DE FOIS</>, "white", billions, 50)}
            </>
          ) : (
            <>
              {panel(<Network layers={[3, 5, 5, 4, 3]} width={W - 48} height={480} frame={frame} drawIn={netIn} pulse={1} />, { padding: 10 })}
              {big(<>erreur → <span style={{ color: COLORS.red }}>poids corrigés</span></>, "white", fixIn, 42)}
              <Pill text="= LA RÉTROPROPAGATION (SEMAINE DERNIÈRE)" color={COLORS.red} textColor="white" amount={backprop} fontSize={28} />
              {panel(
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "white", width: 260 }}>LANGUE + SAVOIR</span>
                  <div style={{ flex: 1, height: 30, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                    <div style={{ width: `${knowledge * 100}%`, height: "100%", borderRadius: 15, backgroundColor: COLORS.green }} />
                  </div>
                </div>,
                { padding: "20px 24px" },
              )}
            </>
          )}
        </div>
      ) : null}

      {F.visible ? (
        <div style={{ ...F.style, gap: 24, top: 250 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, opacity: Math.min(1, humans * 1.4) }}>
            <Person color={COLORS.yellow} />
            <Person color={COLORS.blue} />
            <Person color={COLORS.green} />
            <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 36, color: "white" }}>des humains écrivent…</span>
          </div>
          {panel(
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {bubble("C'est quoi un neurone artificiel ?", "q", qIn)}
              {bubble("C'est une somme pondérée des entrées, plus un biais, suivie d'une activation.", "a", aIn)}
            </div>,
          )}
          {big("(exemple de question / réponse)", "#8b949e", qIn, 24)}
          <Pill text="→ IL APPREND À RÉPONDRE COMME UN ASSISTANT" color={COLORS.yellow} amount={assistant} fontSize={30} />
        </div>
      ) : null}

      {R.visible ? (
        <div style={{ ...R.style, gap: 24, top: 250 }}>
          {[
            { letter: "A", text: "Un neurone ? C'est compliqué, cherche sur internet.", good: false },
            { letter: "B", text: "Un neurone calcule une somme pondérée, puis une activation. Je te montre ?", good: true },
          ].map((o) => {
            const picked = choice > 0 && o.good;
            const rejected = choice > 0 && !o.good;
            return (
              <div key={o.letter} style={{ display: "flex", alignItems: "center", gap: 20, padding: "22px 26px", borderRadius: 24, backgroundColor: "rgba(13,17,23,0.88)", border: `5px solid ${picked ? COLORS.green : rejected ? "rgba(255,77,94,0.6)" : "rgba(255,255,255,0.15)"}`, boxShadow: picked ? `0 0 ${36 * Math.min(1, choice)}px ${COLORS.green}66` : undefined, opacity: Math.min(1, answers * 1.4) * (rejected ? 0.5 : 1), transform: `scale(${picked ? 1 + 0.03 * Math.min(1, choice) : 1})` }}>
                <div style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: picked ? COLORS.green : "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: "#0b0b0b", flexShrink: 0 }}>{picked ? "✓" : rejected ? "✗" : o.letter}</div>
                <span style={{ fontFamily: FONT_UI, fontWeight: 700, fontSize: 32, color: "white", lineHeight: 1.3 }}>{o.text}</span>
              </div>
            );
          })}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, opacity: Math.min(1, choice * 1.4) }}>
            <Person color={COLORS.green} size={70} />
            <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 38, color: COLORS.green }}>un humain choisit B</span>
          </div>
          {big("le modèle apprend ces préférences", "white", prefs, 36)}
          <Pill text="RLHF : APPRENTISSAGE PAR RENFORCEMENT AVEC RETOURS HUMAINS" color={COLORS.green} amount={rlhf} fontSize={22} />
        </div>
      ) : null}

      {K.visible ? (
        <div style={{ ...K.style, gap: 20, top: 236 }}>
          <CodeRun
            lines={MINI_CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.2, highlight: i === 7 ? { from: starts[7], to: terminalAt, color: COLORS.green, badge: "ON COMPTE" } : undefined }))}
            fileName="mini_gpt.py"
            fontSize={26}
            lineHeight={37}
            statusText="Python 3.12"
            terminal={{ at: terminalAt, command: "python mini_gpt.py", outputs: MINI_OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.yellow : COLORS.green })) }}
          />
          <InfoCard label="CHATGPT" color={COLORS.blue} style={{ opacity: Math.min(1, giant * 1.4) }}>
            {big("même but (le mot suivant)… avec un réseau de neurones géant", "white", 1, 30)}
          </InfoCard>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 20, top: 250 }}>
          <TakeawayCard at={cardAt[0]} color={COLORS.blue} label="1 · PRÉ-ENTRAÎNEMENT" detail="Deviner le mot suivant sur énormément de textes" />
          <TakeawayCard at={cardAt[1]} color={COLORS.yellow} label="2 · FINE-TUNING" detail="Imiter des réponses écrites par des humains" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="3 · RLHF" detail="Apprendre les préférences humaines" />
          <div style={{ height: 10 }} />
          <Pill text="QUEL SUJET ENSUITE ? COMMENTE" color={COLORS.yellow} amount={comment} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
