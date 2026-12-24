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
import { CODE, COMMAND, FILE_NAME, OUTPUT, PREDICTED, RATINGS, SIMS, USERS, VIDEO_COLORS, VIDEOS } from "./data";

export const RECOMMENDATION_ID = "recommendation";

const fr = (v: number, d: number) => v.toFixed(d).replace(".", ",");

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Un grand " }, { text: "tableau", color: COLORS.blue }],
  [{ text: "Et " }, { text: "toi ?", color: COLORS.yellow }],
  [{ text: "Qui te " }, { text: "ressemble ?", color: COLORS.yellow }],
  [{ text: "Ta " }, { text: "jumelle", color: COLORS.green }],
  [{ text: "On te " }, { text: "recommande", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

// ---------------------------------------------------------------------------
// Ratings matrix
// ---------------------------------------------------------------------------
type MatrixState = {
  rowsIn: number[];
  headerIn: number;
  valuesIn: number;
  /** Highlight of Toi's row. */
  toiFocus: number;
  /** Extra glow on given [row, col] cells. */
  glow: { r: number; c: number; amount: number; color: string }[];
  question: number;
  /** Similarity chips (Sara, Adam, Lina). */
  simIn: number[];
  /** Fade of the rows that are not Toi/Sara. */
  dimOthers: number;
  arrow: number;
  reveal: number;
};

const NAME_W = 170;
const CELL_W = 132;
const CELL_H = 138;
const HEAD_H = 64;
const MATRIX_W = NAME_W + CELL_W * 5;

const cellColor = (v: number) => interpolateColors(v / 5, [0, 1], ["#1c2330", "#1f6feb"]);

const Matrix: React.FC<{ s: MatrixState; frame: number }> = ({ s, frame }) => {
  const valuesShown = (r: number, c: number) => s.valuesIn * 20 > r * 5 + c;
  const pulse = 1 + 0.06 * Math.sin(frame / 5);
  const cellX = (c: number) => NAME_W + c * CELL_W;
  const rowY = (r: number) => HEAD_H + r * CELL_H;
  return (
    <div style={{ position: "relative", width: MATRIX_W, height: HEAD_H + CELL_H * 4, alignSelf: "center" }}>
      {VIDEOS.map((v, c) => (
        <div
          key={v}
          style={{
            position: "absolute",
            left: cellX(c),
            top: 0,
            width: CELL_W,
            height: HEAD_H - 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT_UI,
            fontWeight: 900,
            fontSize: v.length > 6 ? 23 : 27,
            color: VIDEO_COLORS[c],
            letterSpacing: 1,
            opacity: Math.min(1, s.headerIn * 1.4),
            transform: `translateY(${(1 - Math.min(1, s.headerIn)) * -30}px)`,
          }}
        >
          {v}
        </div>
      ))}
      {USERS.map((name, r) => {
        const rowIn = s.rowsIn[r];
        if (rowIn <= 0) return null;
        const dim = r >= 2 ? 1 - 0.65 * s.dimOthers : 1;
        const isToi = r === 0;
        const sim = r > 0 ? s.simIn[r - 1] : 0;
        const simColor = r === 1 ? COLORS.green : COLORS.red;
        return (
          <div key={name} style={{ position: "absolute", left: 0, top: rowY(r), width: MATRIX_W, height: CELL_H, opacity: Math.min(1, rowIn * 1.4) * dim, transform: `translateX(${(1 - Math.min(1, rowIn)) * -80}px)` }}>
            {isToi && s.toiFocus > 0 ? (
              <div style={{ position: "absolute", left: -8, top: 2, width: MATRIX_W + 16, height: CELL_H - 4, borderRadius: 22, border: `4px solid ${COLORS.yellow}`, opacity: s.toiFocus, boxShadow: `0 0 30px rgba(255,230,0,${0.35 * s.toiFocus})` }} />
            ) : null}
            <div style={{ position: "absolute", left: 10, top: 0, height: CELL_H, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
              <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 38, color: isToi ? COLORS.yellow : "white" }}>{name}</div>
              {sim > 0 ? (
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: "2px 12px",
                    borderRadius: 10,
                    backgroundColor: simColor,
                    color: "#0b0b0b",
                    fontFamily: FONT_CODE,
                    fontWeight: 800,
                    fontSize: 26,
                    transform: `scale(${0.5 + 0.5 * Math.min(1.1, sim)})`,
                    transformOrigin: "left center",
                    opacity: Math.min(1, sim * 1.5),
                  }}
                >
                  sim {fr(SIMS[r - 1], 2)}
                </div>
              ) : null}
            </div>
            {RATINGS[r].map((v, c) => {
              const unknown = isToi && c === 4;
              const g = s.glow.find((x) => x.r === r && x.c === c);
              const shown = valuesShown(r, c);
              let content: React.ReactNode = shown ? v : "";
              let bg = shown ? cellColor(v) : "#161b22";
              let color = "white";
              let scale = 1;
              if (unknown && shown) {
                if (s.reveal > 0) {
                  content = fr(PREDICTED, 1);
                  bg = interpolateColors(Math.min(1, s.reveal), [0, 1], ["#3a3200", "#1a7f45"]);
                  scale = 0.6 + 0.4 * Math.min(1.15, s.reveal);
                } else {
                  content = s.question > 0 ? "?" : "–";
                  bg = s.question > 0 ? "#3a3200" : "#161b22";
                  color = COLORS.yellow;
                  scale = s.question > 0 ? (0.6 + 0.4 * Math.min(1.1, s.question)) * pulse : 1;
                }
              }
              return (
                <div
                  key={c}
                  style={{
                    position: "absolute",
                    left: cellX(c) + 6,
                    top: 6,
                    width: CELL_W - 12,
                    height: CELL_H - 12,
                    borderRadius: 18,
                    backgroundColor: bg,
                    border: g && g.amount > 0 ? `4px solid ${g.color}` : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: g && g.amount > 0 ? `0 0 ${30 * g.amount}px ${g.color}` : undefined,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: FONT_CODE,
                    fontWeight: 800,
                    fontSize: unknown && s.reveal > 0 ? 40 : 50,
                    color,
                    transform: `scale(${scale * (g ? 1 + 0.08 * Math.min(1, g.amount) : 1)})`,
                  }}
                >
                  {content}
                </div>
              );
            })}
          </div>
        );
      })}
      {s.arrow > 0 ? (
        <svg width={MATRIX_W} height={HEAD_H + CELL_H * 4} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs>
            <marker id="recoArrow" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill={COLORS.green} />
            </marker>
          </defs>
          {(() => {
            const x = cellX(4) + CELL_W - 2;
            const y1 = rowY(1) + CELL_H / 2;
            const y0 = rowY(0) + CELL_H / 2;
            const len = 200;
            return (
              <path
                d={`M ${x} ${y1} C ${x + 34} ${y1}, ${x + 34} ${y0}, ${x + 6} ${y0}`}
                fill="none"
                stroke={COLORS.green}
                strokeWidth={6}
                strokeDasharray={len}
                strokeDashoffset={len * (1 - Math.min(1, s.arrow))}
                markerEnd={s.arrow > 0.9 ? "url(#recoArrow)" : undefined}
              />
            );
          })()}
        </svg>
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Hook: a "Pour toi" feed
// ---------------------------------------------------------------------------
const FEED = [
  { label: "CHATS", color: VIDEO_COLORS[0] },
  { label: "CUISINE", color: VIDEO_COLORS[2] },
  { label: "IA", color: VIDEO_COLORS[4] },
];

const Phone: React.FC<{ scroll: number; amount: number; question: number }> = ({ scroll, amount, question }) => {
  const W = 440;
  const H = 700;
  return (
    <div
      style={{
        position: "relative",
        alignSelf: "center",
        width: W,
        height: H,
        borderRadius: 54,
        border: "10px solid #2d333b",
        backgroundColor: "#0d1117",
        overflow: "hidden",
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
        opacity: Math.min(1, amount * 1.4),
        transform: `scale(${0.7 + 0.3 * Math.min(1, amount)})`,
      }}
    >
      {FEED.map((f, i) => (
        <div
          key={f.label}
          style={{
            position: "absolute",
            left: 0,
            top: (i - scroll) * H,
            width: W - 20,
            height: H - 20,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            background: `linear-gradient(160deg, ${f.color}, #0d1117 85%)`,
          }}
        >
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "rgba(255,255,255,0.75)", letterSpacing: 3 }}>VIDÉO</div>
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 76, color: "white", textShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>{f.label}</div>
        </div>
      ))}
      <div style={{ position: "absolute", top: 26, left: 0, right: 0, textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 28, color: "white" }}>
        <span style={{ opacity: 0.55 }}>Abonnements · </span>
        <span style={{ borderBottom: "4px solid white", paddingBottom: 4 }}>Pour toi</span>
      </div>
      {question > 0 ? (
        <div
          style={{
            position: "absolute",
            right: 26,
            bottom: 60,
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: COLORS.yellow,
            color: "#0b0b0b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT_UI,
            fontWeight: 900,
            fontSize: 84,
            transform: `scale(${Math.min(1.15, question)})`,
            boxShadow: "0 0 40px rgba(255,230,0,0.6)",
          }}
        >
          ?
        </div>
      ) : null}
    </div>
  );
};

export const RecommendationVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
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
  const H = scene(s1.start, s2.start, 20);
  const phoneIn = popRaw(s1.start);
  const swipe1 = s1.start + 30;
  const swipe2 = at(s1, "aimer", 0.3);
  [swipe1, swipe2].forEach((f) => cue(f, "whoosh", { volume: 0.3 }));
  const scroll = ease(swipe1, 18) + ease(swipe2, 18);
  const hookQuestion = pop(at(s1, "toi", 0.4));
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "filtrage", 0.85);
  "FILTRAGE COLLABORATIF".split("").forEach((ch, i) => ch !== " " && i % 2 === 0 && cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Matrix timeline (2-6) ---------------------------------------------------
  const M = scene(s2.start, s7.start, 180);
  const rowAt = at(s2, "ligne", 0.25);
  const rowsIn = USERS.map((_, r) => popRaw(cue(rowAt + r * 8, "pop", { volume: 0.4 })));
  const headerIn = pop(at(s2, "colonne", 0.5));
  const valuesAt = at(s2, "case", 0.75);
  cue(valuesAt, "typing", { duration: 40 });
  const valuesIn = clampLerp(frame, [valuesAt, valuesAt + 40], [0, 1]);

  const toiFocus = frame >= s3.start && frame < s4.start ? ease(s3.start + 4) : frame >= s6.start && frame < s7.start ? ease(at(s6, "recommande", 0.6)) : 0;
  const chatsAt = at(s3, "chats", 0.2);
  const cuisineAt = at(s3, "cuisine", 0.3);
  const questionAt = at(s3, "jamais", 0.6);
  const glow: MatrixState["glow"] = [];
  if (frame >= s3.start && frame < s4.start) {
    glow.push({ r: 0, c: 0, amount: pop(chatsAt), color: COLORS.yellow });
    glow.push({ r: 0, c: 2, amount: pop(cuisineAt), color: COLORS.yellow });
  }
  const question = frame >= questionAt ? pop(questionAt) : 0;
  if (frame >= questionAt && frame < questionAt + 2) cue(questionAt, "ding");

  // Similarities (4-5)
  const compareAt = at(s4, "compare", 0.4);
  const compareRow = frame >= s4.start && frame < s5.start ? Math.min(2, Math.floor(clampLerp(frame, [compareAt, compareAt + 120], [0, 2.999]))) : -1;
  if (frame >= s4.start && frame < s5.start) {
    for (let c = 0; c < 4; c++) {
      glow.push({ r: 0, c, amount: ease(compareAt, 10), color: COLORS.yellow });
      if (compareRow >= 0) glow.push({ r: compareRow + 1, c, amount: 1, color: COLORS.blue });
    }
  }
  [0, 1, 2].forEach((k) => cue(compareAt + k * 40, "tick"));
  const saraSimAt = at(s5, "quatrevingtdixhuit", 0.2);
  const othersSimAt = at(s5, "adam", 0.6);
  const simIn = [
    frame >= s5.start ? ding(saraSimAt) : 0,
    frame >= s5.start ? pop(othersSimAt) : 0,
    frame >= s5.start ? pop(othersSimAt + 10) : 0,
  ];
  const twin = pop(at(s5, "jumelle", 0.5));
  const dimOthers = frame >= s5.start ? ease(at(s5, "differents", 0.7), 20) : 0;

  // Recommendation (6)
  const saraIaAt = at(s6, "cinq", 0.6);
  if (frame >= s6.start && frame < s7.start) glow.push({ r: 1, c: 4, amount: pop(saraIaAt), color: COLORS.green });
  const arrowAt = at(s6, "donc", 0.4);
  cue(arrowAt, "whoosh", { volume: 0.35 });
  const arrow = frame >= s6.start ? ease(arrowAt, 24) : 0;
  const revealAt = at(s6, "haute", 0.5);
  const reveal = frame >= s6.start ? ding(revealAt) : 0;
  const stamp = pop(at(s6, "recommande", 0.6));
  const others = pop(at(s6, "autres", 0.6));

  const matrix: MatrixState = { rowsIn, headerIn, valuesIn, toiFocus, glow, question, simIn, dimOthers, arrow, reveal };

  // ---- Code (7) ----------------------------------------------------------------
  const C = scene(s7.start, s8.start, 170);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.2);
  const last = CODE.length - 1;
  const typingEnd = starts[last] + CODE[last].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "similarite", 0.5)), Math.max(cmdDone + 16, at(s7, "trois", 0.3))];
  outAt.forEach((o) => cue(o, "tick"));
  const predCard = ding(outAt[1] + 8);

  // ---- Takeaway (8) --------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100, 190);
  const cardAt = [cue(at(s8, "goûts", 0.2), "pop"), cue(at(s8, "recommandations", 0.3), "pop"), cue(at(s8, "recommandations", 0.3) + 18, "pop")];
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
      <InfoCard label="LE TABLEAU DES NOTES" color={COLORS.blue}>
        {big("1 LIGNE = 1 PERSONNE", "white", rowsIn[0], 36)}
        {big("1 COLONNE = 1 TYPE DE VIDÉO", "white", headerIn, 36)}
        {big("1 CASE = UNE NOTE DE 0 À 5", COLORS.yellow, ease(valuesAt), 36)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    below = (
      <InfoCard label="TOI" color={COLORS.yellow}>
        {big(<>TU ADORES : <span style={{ color: VIDEO_COLORS[0] }}>CHATS</span> · <span style={{ color: VIDEO_COLORS[2] }}>CUISINE</span></>, "white", ease(chatsAt), 36)}
        {big("JAMAIS VU : LES VIDÉOS IA → ?", COLORS.yellow, question, 36)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    below = (
      <InfoCard label="SIMILARITÉ COSINUS" color={COLORS.blue}>
        <div style={{ textAlign: "center", fontFamily: FONT_CODE, fontWeight: 700, fontSize: 36, color: "white", whiteSpace: "nowrap", opacity: ease(at(s4, "similarite", 0.3)) }}>
          cos = <span style={{ color: COLORS.yellow }}>toi·elle</span> / (‖toi‖×‖elle‖)
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, opacity: ease(at(s4, "score", 0.3)) }}>
          <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: COLORS.red }}>0 = RIEN EN COMMUN</span>
          <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: COLORS.green }}>1 = MÊMES GOÛTS</span>
        </div>
      </InfoCard>
    );
  } else if (frame < s6.start) {
    below = (
      <InfoCard label="RÉSULTAT" color={COLORS.green}>
        {big(<>SARA : <span style={{ color: COLORS.green }}>{fr(SIMS[0], 2)}</span> → TA JUMELLE</>, "white", twin, 40)}
        {big(<>ADAM {fr(SIMS[1], 2)} · LINA {fr(SIMS[2], 2)} → TRÈS DIFFÉRENTS</>, COLORS.red, simIn[1], 30)}
      </InfoCard>
    );
  } else {
    below = (
      <InfoCard label="TA NOTE PRÉDITE" color={COLORS.green}>
        <div style={{ textAlign: "center", fontFamily: FONT_CODE, fontWeight: 700, fontSize: 28, color: "#c9d1d9", opacity: ease(arrowAt) }}>
          ({fr(SIMS[0], 2)}×5 + {fr(SIMS[1], 2)}×2 + {fr(SIMS[2], 2)}×1) / {fr(SIMS.reduce((t, v) => t + Math.round(v * 100) / 100, 0), 2)}
        </div>
        {big(<>= <span style={{ color: COLORS.green }}>{fr(PREDICTED, 1)} / 5</span></>, "white", reveal, 52)}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
          <Pill text="✓ RECOMMANDÉ POUR TOI" color={COLORS.green} amount={stamp} fontSize={36} />
        </div>
        {big("LES AUTRES CHOISISSENT POUR TOI", COLORS.yellow, others, 28)}
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 22 }}>
          <Phone scroll={scroll} amount={phoneIn} question={hookQuestion} />
          <Pill text="COMMENT IL SAIT CE QUE TU VAS AIMER ?" color={COLORS.yellow} amount={hookQuestion} fontSize={30} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="FILTRAGE COLLABORATIF" size={54} />
        </div>
      ) : null}

      {M.visible ? (
        <div style={{ ...M.style, gap: 24 }}>
          <Matrix s={matrix} frame={frame} />
          {below}
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({
              code,
              typeAt: starts[i],
              fpc: 0.2,
              collapseAt: i <= 2 ? starts[8] : undefined,
              highlight: i === 14 ? { from: outAt[1], to: durationInFrames, color: COLORS.green, badge: "NOTE IA" } : i >= 8 && i <= 11 ? { from: at(s7, "cosinus", 0.2), to: at(s7, "moyenne", 0.2), color: COLORS.blue } : undefined,
            }))}
            fileName={FILE_NAME}
            fontSize={26}
            lineHeight={38}
            terminalFontSize={30}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 1 ? COLORS.yellow : COLORS.green })) }}
          />
          <InfoCard label="TA NOTE PRÉDITE POUR L'IA" color={COLORS.green} style={{ opacity: Math.min(1, predCard * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, predCard)})` }}>
            {big(<><span style={{ color: COLORS.green }}>3,9 / 5</span> → ÇA VA TE PLAIRE</>, "white", 1, 38)}
          </InfoCard>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          <div style={{ height: (HEAD_H + CELL_H * 4) * 0.68, display: "flex", justifyContent: "center" }}>
            <div style={{ transform: "scale(0.68)", transformOrigin: "top center" }}>
              <Matrix s={{ rowsIn: [1, 1, 1, 1], headerIn: 1, valuesIn: 1, toiFocus: 0, glow: [{ r: 0, c: 4, amount: 1, color: COLORS.green }], question: 1, simIn: [1, 1, 1], dimOthers: 0, arrow: 1, reveal: 1 }} frame={frame} />
            </div>
          </div>
          <TakeawayCard at={cardAt[0]} color={COLORS.blue} label="COMPARER" detail="Trouver les gens aux goûts proches (cosinus)" />
          <TakeawayCard at={cardAt[1]} color={COLORS.yellow} label="PRÉDIRE" detail="Moyenne de leurs notes, pondérée" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="RECOMMANDER" detail="Les vidéos aux notes prédites les plus hautes" />
          <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 700, fontSize: 24, color: "#8b949e", opacity: ease(cardAt[2] + 10) }}>
            Les vraies applis combinent cette idée avec bien d'autres signaux.
          </div>
          <Pill text="DEMAIN : LE MODÈLE À 99 %… NUL" color={COLORS.yellow} amount={tomorrow} fontSize={32} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
