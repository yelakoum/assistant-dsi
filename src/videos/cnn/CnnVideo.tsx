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
import { CODE, COMMAND, EXAMPLE, FEATURE_MAP, FILE_NAME, IMAGE, KERNEL, OUTPUT } from "./data";
import { inkColor, inkText, kernelColor, NumberGrid, signedColor } from "./Grids";

export const CNN_ID = "cnn";

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Une image = " }, { text: "des nombres", color: COLORS.yellow }],
  [{ text: "Le " }, { text: "filtre", color: COLORS.green }],
  [{ text: "Multiplier, " }, { text: "additionner", color: COLORS.yellow }],
  [{ text: "On fait " }, { text: "glisser", color: COLORS.yellow }],
  [{ text: "Un vrai " }, { text: "CNN", color: COLORS.blue }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

const products = KERNEL.map((row, r) => row.map((k, c) => k * IMAGE[EXAMPLE[0] + r][EXAMPLE[1] + c]));
const productSum = products.flat().reduce((a, b) => a + b, 0); // 40

const FILTERS: { name: string; k: number[][] }[] = [
  { name: "bords verticaux", k: KERNEL },
  { name: "bords horizontaux", k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  { name: "diagonales", k: [[0, 1, 1], [-1, 0, 1], [-1, -1, 0]] },
  { name: "coins", k: [[1, 1, 0], [1, -1, -1], [0, -1, -1]] },
];

export const CnnVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Hook (1) + the image (2) -------------------------------------------------
  const H = scene(s1.start, s2.start, 40);
  const imgIn = ease(s1.start + 4, 30);
  const numbersOn = ease(cue(at(s1, "nombres", 0.3), "whoosh"), 20);
  const introIn = pop(at(s1, "aujourdhui", 0.7));
  const topicAt = at(s1, "convolution", 0.88);
  "CONVOLUTION".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.35 }));
  const I = scene(s2.start, s3.start);
  const zeroHi = ease(at(s2, "fond", 0.75));
  const inkHi = ease(at(s2, "lencre", 0.9));
  const scaleCard = pop(at(s2, "nombre", 0.6));

  // ---- Convolution (3-5) -----------------------------------------------------------
  const F = scene(s3.start, s6.start);
  const kernelIn = pop(at(s3, "filtre", 0.1));
  const minusHi = ease(at(s3, "moins", 0.6));
  const plusHi = ease(at(s3, "plus", 0.85));
  const windowIn = pop(at(s4, "pose", 0.05));
  const productsIn = pop(at(s4, "multiplie", 0.3));
  const sumIn = ding(at(s4, "quarante", 0.85));
  const slideAt = at(s5, "glisser", 0.1);
  const STEP = 5;
  const slideIdx = Math.max(0, Math.min(35, Math.floor((frame - slideAt) / STEP)));
  for (let k = 0; k < 36; k += 3) cue(slideAt + k * STEP, "tick", { volume: 0.18 });
  const sliding = frame >= slideAt;
  const win = sliding ? { row: Math.floor(slideIdx / 6), col: slideIdx % 6 } : { row: EXAMPLE[0], col: EXAMPLE[1] };
  const mapShown = sliding ? slideIdx + 1 : 0;
  const edgeHi = ease(at(s5, "commence", 0.75));
  const verticalChip = ding(at(s5, "verticaux", 0.9));

  // ---- Real CNN (6) ------------------------------------------------------------------
  const R = scene(s6.start, s7.start);
  const filtersIn = [pop(at(s6, "bords", 0.35)), pop(at(s6, "coins", 0.42)), pop(at(s6, "courbes", 0.5)), popRaw(at(s6, "courbes", 0.5) + 10)];
  const pipeline = [pop(at(s6, "couches", 0.65)), pop(at(s6, "combinent", 0.75)), pop(at(s6, "reconnaitre", 0.85)), ding(at(s6, "chiffre", 0.92))];

  // ---- Code (7) -------------------------------------------------------------------------
  const C = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 6, 0.22);
  const typingEnd = starts[CODE.length - 1] + CODE[CODE.length - 1].length * 0.22;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "six", 0.75)), Math.max(cmdDone + 12, at(s7, "quarante", 0.92))];
  outAt.forEach((o) => cue(o, "tick"));
  const chips = outAt.map((o) => popRaw(o + 4));

  // ---- Takeaway (8) -------------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100);
  const cardAt = [cue(at(s8, "glisse", 0.2), "pop"), cue(at(s8, "multiplie", 0.3), "pop"), cue(at(s8, "additionne", 0.4), "pop")];
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );
  const panel = (children: React.ReactNode, style: React.CSSProperties = {}) => (
    <div style={{ padding: 20, borderRadius: 24, backgroundColor: "rgba(13,17,23,0.85)", border: "2px solid rgba(255,255,255,0.08)", ...style }}>{children}</div>
  );
  const mapColor = signedColor(40);

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {H.visible ? (
        <div style={{ ...H.style, gap: 24, alignItems: "center" }}>
          {panel(<NumberGrid values={IMAGE} cell={86} color={inkColor} textColor={inkText} amount={imgIn} showNumbers={numbersOn} />)}
          {big(<>POUR UNE IA = <span style={{ color: COLORS.yellow }}>UN TABLEAU DE NOMBRES</span></>, "white", numbersOn, 36)}
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="CONVOLUTION" size={88} />
        </div>
      ) : null}

      {I.visible ? (
        <div style={{ ...I.style, gap: 24, alignItems: "center" }}>
          {panel(
            <NumberGrid
              values={IMAGE}
              cell={96}
              color={inkColor}
              textColor={inkText}
              highlight={(r, c) => (IMAGE[r][c] === 0 ? zeroHi * (1 - inkHi) : IMAGE[r][c] >= 15 ? inkHi : 0)}
            />,
          )}
          <InfoCard label="8 × 8 PIXELS" color={COLORS.yellow} style={{ width: 860, boxSizing: "border-box", opacity: Math.min(1, scaleCard * 1.4) }}>
            {big(<><span style={{ color: "#8b949e" }}>0 = le fond</span> · <span style={{ color: COLORS.yellow }}>16 = l'encre</span></>, "white", 1, 38)}
          </InfoCard>
        </div>
      ) : null}

      {F.visible ? (
        <div style={{ ...F.style, gap: 18 }}>
          <div style={{ display: "flex", gap: 18, alignItems: "stretch" }}>
            {panel(<NumberGrid values={IMAGE} cell={58} color={inkColor} textColor={inkText} window={{ ...win, size: 3, amount: windowIn }} />, { padding: 14 })}
            {panel(
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: 290 }}>
                <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 24, color: COLORS.green, letterSpacing: 1 }}>FILTRE 3 × 3</div>
                <NumberGrid
                  values={KERNEL}
                  cell={80}
                  color={kernelColor}
                  textColor={() => "white"}
                  amount={kernelIn}
                  highlight={(_, c) => (c === 0 ? minusHi * (1 - plusHi) : c === 2 ? plusHi : 0)}
                />
                {productsIn > 0 && !sliding ? (
                  <>
                    <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 22, color: "#c9d1d9" }}>pixel × filtre</div>
                    <NumberGrid values={products} cell={62} color={(v) => (v > 0 ? "rgba(61,220,132,0.35)" : v < 0 ? "rgba(255,77,94,0.35)" : "#1a2230")} amount={productsIn} />
                  </>
                ) : null}
                {sumIn > 0 && !sliding ? (
                  <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 44, color: COLORS.yellow, opacity: Math.min(1, sumIn * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, sumIn)})` }}>
                    Σ = {productSum}
                  </div>
                ) : null}
              </div>,
              { padding: 14, flex: 1, display: "flex", justifyContent: "center" },
            )}
          </div>
          {sliding ? (
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {panel(
                <NumberGrid
                  values={FEATURE_MAP}
                  cell={62}
                  color={mapColor}
                  shown={mapShown}
                  highlight={(r, c) => (FEATURE_MAP[r][c] >= 30 ? edgeHi : r === win.row && c === win.col ? 1 : 0)}
                />,
                { padding: 14 },
              )}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
                {big("CARTE 6 × 6", "white", 1, 34)}
                {big(<><span style={{ color: COLORS.green }}>vert</span> = l'encre commence</>, "#c9d1d9", edgeHi, 26)}
                <Pill text="BORDS VERTICAUX" color={COLORS.green} amount={verticalChip} fontSize={30} />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {R.visible ? (
        <div style={{ ...R.style, gap: 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            {FILTERS.map((f, i) =>
              panel(
                <div key={f.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                  <NumberGrid values={f.k} cell={60} color={kernelColor} amount={filtersIn[i]} />
                  <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 26, color: "white", opacity: filtersIn[i] }}>{f.name}</div>
                </div>,
                { opacity: Math.min(1, filtersIn[i] * 1.4) },
              ),
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
            {["PIXELS", "BORDS", "FORMES", "« 0 »"].map((t, i) => (
              <React.Fragment key={t}>
                {i > 0 ? <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: "#8b949e", opacity: pipeline[i] }}>→</span> : null}
                <Pill text={t} color={i === 3 ? COLORS.yellow : COLORS.blue} amount={pipeline[i]} fontSize={32} />
              </React.Fragment>
            ))}
          </div>
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.22 }))}
            fileName={FILE_NAME}
            fontSize={28}
            lineHeight={42}
            statusText="Python 3.12   SciPy"
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: COLORS.green })) }}
          />
          <div style={{ display: "flex", gap: 18 }}>
            {["8 × 8 → 6 × 6", "MAX = 40"].map((t, i) => (
              <div key={t} style={{ flex: 1, textAlign: "center", padding: "16px 0", borderRadius: 18, border: `4px solid ${COLORS.green}`, fontFamily: FONT_UI, fontWeight: 900, fontSize: 36, color: COLORS.green, opacity: Math.min(1, chips[i] * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, chips[i])})` }}>
                {t}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 24 }}>
            {panel(<NumberGrid values={IMAGE} cell={44} color={inkColor} textColor={inkText} showNumbers={0} />, { padding: 12 })}
            <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 60, color: COLORS.yellow }}>→</span>
            {panel(<NumberGrid values={FEATURE_MAP} cell={56} color={mapColor} showNumbers={0} />, { padding: 12 })}
          </div>
          <TakeawayCard at={cardAt[0]} color={COLORS.blue} label="GLISSE" detail="Le filtre parcourt toute l'image" />
          <TakeawayCard at={cardAt[1]} color={COLORS.yellow} label="MULTIPLIE" detail="Case par case" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="ADDITIONNE" detail="Un nombre par position → une carte" />
          <Pill text="DEMAIN : LE SECRET DE ChatGPT, L'ATTENTION" color={COLORS.yellow} amount={tomorrow} fontSize={28} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
