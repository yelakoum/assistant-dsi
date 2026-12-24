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
import {
  CLASS_COLORS,
  CLASS_NAMES,
  CODE,
  COMMAND,
  FILE_NAME,
  FOREST_GRID,
  FOREST_SCORE,
  GRID_X,
  GRID_Y,
  LEAF_BOX,
  OUTPUT,
  POINT_LABEL,
  POINT,
  SOME_TREES,
  TRAIN,
  TRAIN_LABELS,
  TREE_GRID,
  TREE_SCORE,
  VOTES,
  ZOOM,
} from "./data";

export const RANDOM_FOREST_ID = "random-forest";

const W = 900;
const X_DOMAIN: [number, number] = [GRID_X[0], GRID_X[GRID_X.length - 1]];
const Y_DOMAIN: [number, number] = [GRID_Y[0], GRID_Y[GRID_Y.length - 1]];
const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")} %`;

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Un seul " }, { text: "arbre", color: COLORS.green }],
  [{ text: "100 ", color: COLORS.green }, { text: "arbres" }],
  [{ text: "Tous " }, { text: "différents", color: COLORS.yellow }],
  [{ text: "Le " }, { text: "vote", color: COLORS.yellow }],
  [{ text: "Plus " }, { text: "fort", color: COLORS.green }, { text: " ensemble" }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
/** Decision regions as coloured cells; `mix` blends from grid `a` (0) to grid `b` (1). */
const Regions: React.FC<{ sc: Scales; a: number[][]; b?: number[][]; mix?: number; opacity: number }> = ({ sc, a, b, mix = 0, opacity }) => {
  if (opacity <= 0) return null;
  const dx = (GRID_X[1] - GRID_X[0]) / 2;
  const dy = (GRID_Y[1] - GRID_Y[0]) / 2;
  const cells: React.ReactNode[] = [];
  GRID_Y.forEach((y, r) =>
    GRID_X.forEach((x, c) => {
      const from = a[r][c];
      const to = b ? b[r][c] : from;
      // Cells that change flip in a left-to-right wave.
      const cls = from === to ? from : mix * 1.4 - c / GRID_X.length * 0.4 > 0.5 ? to : from;
      const x0 = sc.sx(x - dx);
      const y0 = sc.sy(y + dy);
      cells.push(<rect key={`${r}-${c}`} x={x0} y={y0} width={sc.sx(x + dx) - x0 + 0.6} height={sc.sy(y - dy) - y0 + 0.6} fill={CLASS_COLORS[cls]} />);
    }),
  );
  return <g opacity={0.32 * opacity}>{cells}</g>;
};

const Points: React.FC<{ sc: Scales; amount: number; r?: number }> = ({ sc, amount, r = 8 }) => (
  <>
    {TRAIN.map(([x, y], i) =>
      amount * TRAIN.length > i ? <circle key={i} cx={sc.sx(x)} cy={sc.sy(y)} r={r} fill={CLASS_COLORS[TRAIN_LABELS[i]]} stroke="rgba(0,0,0,0.55)" strokeWidth={2} /> : null,
    )}
  </>
);

const Star: React.FC<{ cx: number; cy: number; size: number; color: string }> = ({ cx, cy, size, color }) => {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? size : size * 0.45;
    return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
  }).join(" ");
  return <polygon points={pts} fill={color} stroke="white" strokeWidth={4} style={{ filter: `drop-shadow(0 0 12px ${color})` }} />;
};

/** Small axis-less panel for one tree of the forest. */
const MiniPanel: React.FC<{ grid: number[][]; size: number; amount: number; label: string; sample: number }> = ({ grid, size, amount, label, sample }) => {
  const h = size * 0.75;
  const sc: Scales = {
    sx: (x) => ((x - X_DOMAIN[0]) / (X_DOMAIN[1] - X_DOMAIN[0])) * size,
    sy: (y) => h - ((y - Y_DOMAIN[0]) / (Y_DOMAIN[1] - Y_DOMAIN[0])) * h,
    left: 0,
    right: size,
    top: 0,
    bottom: h,
  };
  // Bootstrap illustration: each panel shows a different random subset of points.
  const keep = (i: number) => ((i * 7919 + sample * 104729) % 100) < 63;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      <svg width={size} height={h} style={{ borderRadius: 18, backgroundColor: "rgba(13,17,23,0.85)", border: "2px solid rgba(255,255,255,0.1)" }}>
        <Regions sc={sc} a={grid} opacity={1.6} />
        {TRAIN.map(([x, y], i) => (keep(i) ? <circle key={i} cx={sc.sx(x)} cy={sc.sy(y)} r={3.2} fill={CLASS_COLORS[TRAIN_LABELS[i]]} /> : null))}
      </svg>
      <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 26, color: "white" }}>{label}</div>
    </div>
  );
};

/** Magnified view of the single tree's prediction around POINT. */
const ZoomInset: React.FC<{ size: number; amount: number }> = ({ size, amount }) => {
  const n = ZOOM.x.length;
  const cell = size / n;
  const sx = (x: number) => ((x - ZOOM.x[0]) / (ZOOM.x[n - 1] - ZOOM.x[0])) * size;
  const sy = (y: number) => size - ((y - ZOOM.y[0]) / (ZOOM.y[n - 1] - ZOOM.y[0])) * size;
  return (
    <div style={{ position: "relative", width: size, height: size, borderRadius: size / 2, overflow: "hidden", border: `6px solid ${COLORS.yellow}`, boxShadow: "0 20px 50px rgba(0,0,0,0.6)", backgroundColor: "#0d1117", opacity: Math.min(1, amount * 1.4), transform: `scale(${0.4 + 0.6 * Math.min(1, amount)})` }}>
      <svg width={size} height={size}>
        <g opacity={0.55}>
          {ZOOM.tree.map((row, r) => row.map((v, c) => <rect key={`${r}-${c}`} x={c * cell} y={size - (r + 1) * cell} width={cell + 0.5} height={cell + 0.5} fill={CLASS_COLORS[v]} />))}
        </g>
        {TRAIN.map(([x, y], i) => (Math.abs(x - POINT[0]) < 0.13 && Math.abs(y - POINT[1]) < 0.13 ? <circle key={i} cx={sx(x)} cy={sy(y)} r={11} fill={CLASS_COLORS[TRAIN_LABELS[i]]} stroke="white" strokeWidth={3} /> : null))}
        <Star cx={sx(POINT[0])} cy={sy(POINT[1])} size={26} color="white" />
      </svg>
      <div style={{ position: "absolute", bottom: 18, left: 0, right: 0, textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 22, color: COLORS.yellow }}>ZOOM ×20</div>
    </div>
  );
};

const TreeIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <rect x={17} y={26} width={6} height={12} rx={2} fill="#8b5a2b" />
    <polygon points="20,2 36,28 4,28" fill={color} />
  </svg>
);

/** 100 little trees; tree k takes its vote colour once `colored` passes k. */
const TreeVotes: React.FC<{ shown: number; colored: number; cols: number; size: number }> = ({ shown, colored, cols, size }) => (
  <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: 4, justifyContent: "center" }}>
    {VOTES.map((v, k) => (
      <div key={k} style={{ opacity: shown * 100 > k ? 1 : 0, transform: `scale(${shown * 100 > k ? 1 : 0.3})` }}>
        <TreeIcon size={size} color={colored > k ? CLASS_COLORS[v] : "#3ddc84"} />
      </div>
    ))}
  </div>
);

export const RandomForestVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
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
  const Hk = scene(s1.start, s2.start, 40);
  const oneIn = popRaw(cue(s1.start + 6, "pop"));
  const wrong = pop(at(s1, "trompe", 0.3));
  const hundredAt = at(s1, "cent", 0.4);
  cue(hundredAt, "typing", { duration: 40 });
  const hundred = clampLerp(frame, [hundredAt, hundredAt + 40], [0, 1]);
  const voteAt = at(s1, "votent", 0.5);
  const hookColored = clampLerp(frame, [voteAt, voteAt + 30], [0, 100]);
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "foret", 0.85);
  "LA FORÊT ALÉATOIRE".split("").forEach((_, i) => i % 3 === 0 && cue(topicAt + i * 4, "pop", { volume: 0.35 }));

  // ---- Single tree (2) ---------------------------------------------------------
  const P = scene(s2.start, s3.start, 180);
  const pointsIn = clampLerp(frame, [s2.start + 6, s2.start + 50], [0, 1]);
  const treeRegions = ease(at(s2, "decoupe", 0.3), 30);
  const byHeart = pop(at(s2, "coeur", 0.7));
  const treeScoreIn = pop(at(s2, "bruit", 0.8));

  // ---- 100 trees (3-4) -----------------------------------------------------------
  const F = scene(s3.start, s5.start, 180);
  const miniAt = [at(s3, "cent", 0.3), at(s3, "cent", 0.3) + 12, at(s3, "cent", 0.3) + 24].map((f) => cue(f, "pop"));
  const bootstrap = pop(at(s3, "tirage", 0.6));
  const columns = pop(at(s4, "partie", 0.5));
  const allDiff = ding(at(s4, "differents", 0.6));
  const forestIconsAt = at(s3, "arbres", 0.3) + 20;
  const forestIcons = clampLerp(frame, [forestIconsAt, forestIconsAt + 30], [0, 1]);

  // ---- Vote (5) ------------------------------------------------------------------
  const V = scene(s5.start, s6.start, 180);
  const starIn = pop(at(s5, "point", 0.3));
  const votesShown = clampLerp(frame, [at(s5, "vote", 0.5), at(s5, "vote", 0.5) + 20], [0, 1]);
  const treeSays = pop(at(s5, "bleu", 0.55));
  const colorAt = at(s5, "quatrevingtseize", 0.6);
  cue(colorAt, "typing", { duration: 50 });
  const colored = clampLerp(frame, [colorAt, colorAt + 50], [0, 100]);
  const blueCount = VOTES.filter((v, k) => v === 0 && colored > k).length;
  const orangeCount = VOTES.filter((v, k) => v === 1 && colored > k).length;
  const winner = ding(at(s5, "majorite", 0.4));

  // ---- Smoother (6) -----------------------------------------------------------------
  const S = scene(s6.start, s7.start, 180);
  const smoothAt = at(s6, "lisse", 0.5);
  cue(smoothAt, "whoosh", { volume: 0.35 });
  const mix = ease(smoothAt - 20, 50);
  const barTree = pop(at(s6, "quatrevingtcinq", 0.7));
  const barForest = ding(at(s6, "quatrevingtdix", 0.75));

  // ---- Code (7) ----------------------------------------------------------------
  const C = scene(s7.start, s8.start, 170);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.2);
  const last = CODE.length - 1;
  const typingEnd = starts[last] + CODE[last].length * 0.2;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [cmdDone + 6, Math.max(cmdDone + 20, at(s7, "jamais", 0.3))];
  outAt.forEach((o) => cue(o, "tick"));
  const compare = ding(outAt[1] + 8);

  // ---- Takeaway (8) --------------------------------------------------------------
  const T = scene(s8.start, durationInFrames + 100, 190);
  const cardAt = [cue(at(s8, "modeles", 0.3), "pop"), cue(at(s8, "votent", 0.4), "pop"), cue(at(s8, "battent", 0.5), "pop")];
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );

  const mainPlot = (height: number, regions: { a: number[][]; b?: number[][]; mix?: number; opacity: number }, extra?: (sc: Scales) => React.ReactNode) => (
    <Plot
      width={W}
      height={height}
      xDomain={X_DOMAIN}
      yDomain={Y_DOMAIN}
      xTicks={[-1, 0, 1, 2]}
      yTicks={[-1, 0, 1]}
      xLabel="x₁"
      yLabel="x₂"
      children={(sc) => (
        <>
          <Regions sc={sc} {...regions} />
          <Points sc={sc} amount={1} r={height > 600 ? 8 : 6.5} />
          {extra?.(sc)}
        </>
      )}
    />
  );

  const ScoreBar: React.FC<{ label: string; value: number; amount: number; color: string }> = ({ label, value, amount, color }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: Math.min(1, amount * 1.4) }}>
      <div style={{ width: 190, fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "white" }}>{label}</div>
      <div style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: "#21262d", overflow: "hidden" }}>
        <div style={{ width: `${((value - 0.7) / 0.3) * 100 * Math.min(1, amount)}%`, height: "100%", backgroundColor: color }} />
      </div>
      <div style={{ width: 170, textAlign: "right", fontFamily: FONT_CODE, fontWeight: 800, fontSize: 38, color }}>{pct(value)}</div>
    </div>
  );

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {Hk.visible ? (
        <div style={{ ...Hk.style, gap: 26, alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: Math.min(1, oneIn * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, oneIn)})` }}>
            <div style={{ position: "relative" }}>
              <TreeIcon size={190} color={COLORS.green} />
              {wrong > 0 ? (
                <div style={{ position: "absolute", right: -20, top: -10, width: 90, height: 90, borderRadius: 45, backgroundColor: COLORS.red, color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 64, transform: `scale(${Math.min(1.15, wrong)})` }}>
                  ✗
                </div>
              ) : null}
            </div>
            <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 54, color: "white" }}>1 EXPERT</div>
          </div>
          <div style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 54, color: COLORS.yellow, opacity: Math.min(1, hundred * 3) }}>VS 100 EXPERTS QUI VOTENT</div>
          <TreeVotes shown={hundred} colored={hookColored} cols={20} size={38} />
          <div style={{ height: 20 }} />
          <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="LA FORÊT ALÉATOIRE" size={62} />
        </div>
      ) : null}

      {P.visible ? (
        <div style={{ ...P.style, gap: 22 }}>
          <div style={{ opacity: Math.min(1, pointsIn * 3) }}>
            <Plot
              width={W}
              height={640}
              xDomain={X_DOMAIN}
              yDomain={Y_DOMAIN}
              xTicks={[-1, 0, 1, 2]}
              yTicks={[-1, 0, 1]}
              xLabel="x₁"
              yLabel="x₂"
              children={(sc) => (
                <>
                  <Regions sc={sc} a={TREE_GRID} opacity={treeRegions} />
                  <Points sc={sc} amount={pointsIn} />
                </>
              )}
            />
          </div>
          <InfoCard label="UN ARBRE DE DÉCISION" color={COLORS.green}>
            {big("DES QUESTIONS OUI / NON → DES RECTANGLES", "white", treeRegions, 32)}
            {big("⚠ IL APPREND PAR CŒUR, MÊME LE BRUIT", COLORS.red, byHeart, 32)}
            {big(<>SCORE SUR DE NOUVELLES DONNÉES : <span style={{ color: COLORS.yellow }}>{pct(TREE_SCORE)}</span></>, "white", treeScoreIn, 30)}
          </InfoCard>
        </div>
      ) : null}

      {F.visible ? (
        <div style={{ ...F.style, gap: 26 }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 18 }}>
            {SOME_TREES.map((g, k) => (
              <MiniPanel key={k} grid={g} size={280} amount={popRaw(miniAt[k])} label={`ARBRE ${k + 1}`} sample={k} />
            ))}
          </div>
          <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 40, color: COLORS.green, opacity: ease(miniAt[2] + 10) }}>… × 100 ARBRES</div>
          <InfoCard label="LES DEUX HASARDS" color={COLORS.yellow}>
            {big(<>① CHAQUE ARBRE : UN <span style={{ color: COLORS.yellow }}>TIRAGE AU HASARD</span> DES DONNÉES</>, "white", bootstrap, 30)}
            {big(<>② CHAQUE QUESTION : <span style={{ color: COLORS.yellow }}>UNE PARTIE</span> DES COLONNES</>, "white", columns, 30)}
            {big("→ 100 ARBRES, TOUS DIFFÉRENTS", COLORS.green, allDiff, 38)}
          </InfoCard>
          {forestIcons > 0 ? <TreeVotes shown={forestIcons} colored={0} cols={20} size={34} /> : null}
        </div>
      ) : null}

      {V.visible ? (
        <div style={{ ...V.style, gap: 18 }}>
          <div style={{ position: "relative" }}>
            {mainPlot(560, { a: TREE_GRID, opacity: treeSays }, (sc) => (
              <>
                {treeSays > 0 ? (
                  <rect
                    x={sc.sx(LEAF_BOX[0][0]) - 3}
                    y={sc.sy(LEAF_BOX[1][1])}
                    width={sc.sx(LEAF_BOX[1][0]) - sc.sx(LEAF_BOX[0][0]) + 6}
                    height={sc.sy(LEAF_BOX[0][1]) - sc.sy(LEAF_BOX[1][1])}
                    fill={CLASS_COLORS[1 - POINT_LABEL]}
                    stroke={COLORS.yellow}
                    strokeWidth={3}
                    opacity={Math.min(1, treeSays)}
                  />
                ) : null}
                {starIn > 0 ? <Star cx={sc.sx(POINT[0])} cy={sc.sy(POINT[1])} size={26 * Math.min(1.2, starIn)} color="white" /> : null}
              </>
            ))}
            <div style={{ position: "absolute", left: 120, top: 26 }}>
              <ZoomInset size={250} amount={treeSays} />
            </div>
          </div>
          <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: 30, color: "white", opacity: Math.min(1, treeSays * 1.4) }}>
            L'ARBRE SEUL : <span style={{ color: CLASS_COLORS[1 - POINT_LABEL] }}>{CLASS_NAMES[1 - POINT_LABEL]} ✗</span> (UN ÎLOT APPRIS PAR CŒUR)
          </div>
          <TreeVotes shown={votesShown} colored={colored} cols={20} size={34} />
          <div style={{ display: "flex", justifyContent: "center", gap: 40, fontFamily: FONT_CODE, fontWeight: 800, fontSize: 44, opacity: colored > 0 ? 1 : 0 }}>
            <span style={{ color: CLASS_COLORS[1] }}>ORANGE {orangeCount}</span>
            <span style={{ color: CLASS_COLORS[0] }}>BLEU {blueCount}</span>
          </div>
          <Pill text={`MAJORITÉ : ${CLASS_NAMES[POINT_LABEL]} ✓ LA BONNE RÉPONSE`} color={CLASS_COLORS[POINT_LABEL]} amount={winner} fontSize={30} />
        </div>
      ) : null}

      {S.visible ? (
        <div style={{ ...S.style, gap: 24 }}>
          {mainPlot(640, { a: TREE_GRID, b: FOREST_GRID, mix, opacity: 1 })}
          <div style={{ display: "flex", justifyContent: "center", gap: 40, fontFamily: FONT_UI, fontWeight: 900, fontSize: 34 }}>
            <span style={{ color: mix < 0.5 ? COLORS.yellow : "#6e7681" }}>1 ARBRE</span>
            <span style={{ color: "#6e7681" }}>→</span>
            <span style={{ color: mix >= 0.5 ? COLORS.green : "#6e7681" }}>FORÊT DE 100 ARBRES</span>
          </div>
          <InfoCard label="SCORE SUR DE NOUVELLES DONNÉES" color={COLORS.green}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <ScoreBar label="1 ARBRE" value={TREE_SCORE} amount={barTree} color={COLORS.yellow} />
              <ScoreBar label="FORÊT" value={FOREST_SCORE} amount={barForest} color={COLORS.green} />
            </div>
          </InfoCard>
        </div>
      ) : null}

      {C.visible ? (
        <div style={{ ...C.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({
              code,
              typeAt: starts[i],
              fpc: 0.2,
              collapseAt: i >= 1 && i <= 6 ? starts[11] : undefined,
              highlight:
                i === 13 || i === 14
                  ? { from: at(s7, "randomforestclassifier", 0.4), to: at(s7, "compare", 0.4), color: COLORS.green, badge: i === 13 ? "100 ARBRES" : undefined }
                  : undefined,
            }))}
            fileName={FILE_NAME}
            fontSize={26}
            lineHeight={37}
            terminalFontSize={30}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 1 ? COLORS.green : COLORS.yellow })) }}
          />
          <InfoCard label="SUR DES DONNÉES JAMAIS VUES" color={COLORS.green} style={{ opacity: Math.min(1, compare * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, compare)})` }}>
            {big(<>1 ARBRE <span style={{ color: COLORS.yellow }}>{pct(TREE_SCORE)}</span> → FORÊT <span style={{ color: COLORS.green }}>{pct(FOREST_SCORE)}</span></>, "white", 1, 36)}
          </InfoCard>
        </div>
      ) : null}

      {T.visible ? (
        <div style={{ ...T.style, gap: 18 }}>
          {mainPlot(470, { a: FOREST_GRID, opacity: 1 })}
          <TakeawayCard at={cardAt[0]} color={COLORS.yellow} label="HASARD" detail="Chaque arbre : ses données et ses colonnes" />
          <TakeawayCard at={cardAt[1]} color={COLORS.blue} label="VOTE" detail="La majorité des arbres décide" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="ENSEMBLE" detail="Les erreurs se compensent" />
          <Pill text="DEMAIN : VOIR 64 DIMENSIONS" color={COLORS.yellow} amount={tomorrow} fontSize={32} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};

