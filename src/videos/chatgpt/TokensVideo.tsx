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
import { FRAISE, SENTENCE, TOKEN_IDS, TOKENS, TOKENS_CODE, TOKENS_OUTPUT } from "./data";
import { ChatWindow, TokenChips } from "./parts";

export const CHATGPT_TOKENS_ID = "chatgpt-tokens";
const W = 900;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Découpé en " }, { text: "tokens", color: COLORS.yellow }],
  [{ text: "Des " }, { text: "numéros", color: COLORS.blue }],
  [{ text: "Le piège " }, { text: "des lettres", color: COLORS.red }],
  [{ text: "Tout se compte " }, { text: "en tokens", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

export const TokensVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 7);
  const [s1, s2, s3, s4, s5, s6, s7] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Hook (1) ------------------------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const userIn = pop(s1.start + 6);
  const replyStart = s1.start + 30;
  const shown = Math.max(0, Math.min(TOKENS.length, Math.floor((frame - replyStart) / 8)));
  for (let k = 0; k < TOKENS.length; k++) cue(replyStart + k * 8, "tick", { volume: 0.2 });
  const notWords = ding(at(s1, "mots", 0.3));
  const introIn = pop(at(s1, "aujourdhui", 0.55));
  const topicAt = at(s1, "tokens", 0.9);
  "TOKENS".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.4 }));

  // ---- Split (2), ids (3) ------------------------------------------------------------
  const S = scene(s2.start, s4.start);
  const splitAt = at(s2, "decoupe", 0.15);
  cue(splitAt, "whoosh");
  const chipIns = TOKENS.map((_, i) => popRaw(cue(splitAt + i * 6, "pop", { volume: 0.3 })));
  const commonWord = pop(at(s2, "courant", 0.5));
  const boitHi = ease(at(s2, "boit", 0.65));
  const cut = ding(at(s2, "bo", 0.85));
  const idAt = at(s3, "numero", 0.2);
  const idIns = TOKEN_IDS.map((_, i) => popRaw(cue(idAt + i * 5, "tick", { volume: 0.3 })));
  const listIn = ding(at(s3, "nombres", 0.85));

  // ---- Letters trap (4) -----------------------------------------------------------------
  const L = scene(s4.start, s5.start);
  const lettersIn = pop(at(s4, "lettres", 0.3));
  const seesPieces = pop(at(s4, "morceaux", 0.6));
  const fraiseIn = ding(at(s4, "f", 0.85));

  // ---- Counted in tokens (5) ---------------------------------------------------------------
  const C = scene(s5.start, s6.start);
  const counted = pop(at(s5, "tokens", 0.3));
  const items = [pop(at(s5, "conversation", 0.6)), pop(at(s5, "prix", 0.78)), pop(at(s5, "limites", 0.9))];

  // ---- Code (6) -----------------------------------------------------------------------------
  const K = scene(s6.start, s7.start);
  const starts = scheduleTyping(TOKENS_CODE, s6.start + 8, 0.3);
  const typingEnd = starts[TOKENS_CODE.length - 1] + TOKENS_CODE[TOKENS_CODE.length - 1].length * 0.3;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, "python tokens.py");
  const outAt = [Math.max(cmdDone + 6, at(s6, "sept", 0.7)), Math.max(cmdDone + 12, at(s6, "numeros", 0.9))];
  outAt.forEach((o) => cue(o, "tick"));
  const seven = ding(outAt[1] + 6);

  // ---- Takeaway (7) --------------------------------------------------------------------------
  const T = scene(s7.start, durationInFrames + 100);
  const cardAt = [cue(at(s7, "mots", 0.3), "pop"), cue(at(s7, "tokens", 0.45), "pop")];
  const tomorrow = pop(at(s7, "demain", 0.55));
  const sub = pop(at(s7, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const panel = (children: React.ReactNode, style: React.CSSProperties = {}) => (
    <div style={{ padding: "30px 24px", borderRadius: 26, backgroundColor: "rgba(13,17,23,0.85)", border: "2px solid rgba(255,255,255,0.08)", ...style }}>{children}</div>
  );

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 26, alignItems: "center" }}>
          <ChatWindow width={W} user={SENTENCE} userIn={userIn} reply={TOKENS} shownTokens={shown} replyIn={ease(replyStart - 4)} highlightTokens={Math.max(notWords, 0.6)} replyLabel="CE QUE L'IA VOIT VRAIMENT :" frame={frame} />
          <Pill text="IL NE LIT PAS TES MOTS…" color={COLORS.red} textColor="white" amount={notWords} fontSize={40} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="LES TOKENS" size={110} />
        </div>
      ) : null}

      {S.visible ? (
        <div style={{ ...S.style, gap: 30, top: 230 }}>
          {panel(
            <>
              <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, color: "#c9d1d9", marginBottom: 30, opacity: 1 - Math.min(1, chipIns[0]) * 0.6 }}>« {SENTENCE} »</div>
              <TokenChips tokens={TOKENS} ids={TOKEN_IDS} ins={chipIns} idIn={idIns} highlight={TOKENS.map((t, i) => (i === 2 || i === 3 ? boitHi : 0))} size={46} />
            </>,
          )}
          {frame < s3.start ? (
            <>
              {big("mot courant = souvent 1 token", "white", commonWord, 36)}
              {big(<>« boit » → <span style={{ color: COLORS.yellow }}>« bo » + « it »</span> ✂</>, "white", cut, 48)}
            </>
          ) : (
            <InfoCard label="CE QUE L'IA VOIT VRAIMENT" color={COLORS.blue} style={{ opacity: Math.min(1, listIn * 1.4) }}>
              <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 36, color: COLORS.yellow, textAlign: "center" }}>[{TOKEN_IDS.join(", ")}]</div>
              {big("juste une liste de nombres", "#c9d1d9", listIn, 30)}
            </InfoCard>
          )}
        </div>
      ) : null}

      {L.visible ? (
        <div style={{ ...L.style, gap: 30, top: 240 }}>
          {panel(
            <>
              {big("TOI, TU VOIS DES LETTRES :", "#c9d1d9", lettersIn, 30)}
              <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 18, opacity: Math.min(1, lettersIn * 1.4) }}>
                {"fraise".split("").map((l, i) => (
                  <div key={i} style={{ width: 96, height: 110, borderRadius: 16, border: "4px solid rgba(255,255,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_CODE, fontWeight: 700, fontSize: 64, color: "white", textDecoration: seesPieces > 0.5 ? "line-through" : undefined, opacity: 1 - 0.6 * seesPieces }}>
                    {l}
                  </div>
                ))}
              </div>
            </>,
          )}
          {panel(
            <>
              {big("L'IA, ELLE, VOIT DES MORCEAUX :", "#c9d1d9", seesPieces, 30)}
              <div style={{ marginTop: 18 }}>
                <TokenChips tokens={FRAISE} ins={[fraiseIn, fraiseIn]} size={64} />
              </div>
            </>,
          )}
          {big("→ compter les lettres devient difficile", COLORS.red, fraiseIn, 34)}
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 26, top: 260 }}>
          {big(<>pas en mots, ni en lettres : <span style={{ color: COLORS.green }}>en tokens</span></>, "#c9d1d9", counted, 38)}
          {[
            { label: "LA LONGUEUR DE LA CONVERSATION", color: COLORS.blue },
            { label: "LE PRIX", color: COLORS.yellow },
            { label: "LES LIMITES", color: COLORS.red },
          ].map((it, i) => (
            <div key={it.label} style={{ padding: "26px 30px", borderRadius: 24, backgroundColor: "rgba(13,17,23,0.88)", borderLeft: `12px solid ${it.color}`, fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: it.color, opacity: Math.min(1, items[i] * 1.4), transform: `translateX(${(1 - Math.min(1, items[i])) * 140}px)` }}>
              {it.label}
            </div>
          ))}
        </div>
      ) : null}

      {K.visible ? (
        <div style={{ ...K.style, gap: 22, top: 260 }}>
          <CodeRun
            lines={TOKENS_CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.3 }))}
            fileName="tokens.py"
            fontSize={30}
            lineHeight={50}
            terminalFontSize={24}
            statusText="Python 3.12   tiktoken"
            terminal={{ at: terminalAt, command: "python tokens.py", outputs: TOKENS_OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 0 ? COLORS.yellow : COLORS.green })) }}
          />
          {big(<><span style={{ color: COLORS.yellow }}>7 TOKENS</span> = 7 NUMÉROS</>, "white", seven, 46)}
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 22, top: 230 }}>
          {panel(<TokenChips tokens={TOKENS} ids={TOKEN_IDS} ins={TOKENS.map(() => 1)} idIn={TOKENS.map(() => 1)} size={40} />)}
          <TakeawayCard at={cardAt[0]} color={COLORS.red} label="PAS DE MOTS" detail="Il ne lit pas les mots ni les lettres" />
          <TakeawayCard at={cardAt[1]} color={COLORS.green} label="DES TOKENS" detail="Des morceaux de texte → des numéros" />
          <Pill text="DEMAIN : COMMENT IL CHOISIT LE MOT SUIVANT" color={COLORS.yellow} amount={tomorrow} fontSize={28} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
