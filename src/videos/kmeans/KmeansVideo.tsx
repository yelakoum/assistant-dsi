import "../../fonts";
import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { CodeRun, commandDoneAt, scheduleTyping } from "../../components/CodeRun";
import { EpisodeShell, Pill } from "../../components/Episode";
import { InfoCard } from "../../components/InfoCard";
import { Plot } from "../../components/Plot";
import { TitlePart } from "../../components/SceneTitle";
import { createCues, SfxTrack } from "../../components/Sfx";
import { TakeawayCard } from "../../components/TakeawayCard";
import { TodayWeLearn } from "../../components/TodayWeLearn";
import { springIn } from "../../lib/anim";
import { episodeTools } from "../../lib/episode";
import { TimedVideoProps } from "../../lib/timing";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { CODE, COMMAND, CUSTOMERS, FILE_NAME, GROUP_COLORS, GROUP_NAMES, OUTPUT, STEPS } from "./data";

export const KMEANS_ID = "kmeans";

const W = 900;
const GREY = "#6e7681";

const TITLES: TitlePart[][] = [
  [],
  [{ text: "Des " }, { text: "clients", color: COLORS.blue }],
  [{ text: "Étape 1 : " }, { text: "K centres", color: COLORS.yellow }],
  [{ text: "Étape 2 : " }, { text: "assigner", color: COLORS.yellow }],
  [{ text: "Étape 3 : " }, { text: "déplacer", color: COLORS.yellow }],
  [{ text: "On " }, { text: "recommence", color: COLORS.green }],
  [{ text: "En " }, { text: "Python", color: COLORS.blue }],
  [{ text: "À " }, { text: "retenir", color: COLORS.yellow }],
];

type ClusterState = {
  pointsIn: number;
  /** Labels shown, blended from `fromLabels` to `toLabels` (null = grey). */
  fromLabels: number[] | null;
  toLabels: number[] | null;
  recolor: number;
  centers: [number, number][] | null;
  centersIn: number;
  trails: [number, number][][];
  links: number;
  names: number;
};

const ClusterPlot: React.FC<{ s: ClusterState; height: number }> = ({ s, height }) => (
  <Plot
    width={W}
    height={height}
    xDomain={[10, 85]}
    yDomain={[10, 100]}
    xTicks={[20, 40, 60, 80]}
    yTicks={[20, 40, 60, 80, 100]}
    xLabel="âge"
    yLabel="dépenses (€)"
    children={(sc) => (
      <>
        {s.links > 0 && s.centers && s.toLabels
          ? CUSTOMERS.map(([x, y], i) => {
              const c = s.centers![s.toLabels![i]];
              return <line key={`l${i}`} x1={sc.sx(x)} y1={sc.sy(y)} x2={sc.sx(c[0])} y2={sc.sy(c[1])} stroke={GROUP_COLORS[s.toLabels![i]]} strokeWidth={2} opacity={0.35 * s.links} />;
            })
          : null}
        {CUSTOMERS.map(([x, y], i) => {
          if (s.pointsIn <= i / CUSTOMERS.length) return null;
          const from = s.fromLabels ? GROUP_COLORS[s.fromLabels[i]] : GREY;
          const to = s.toLabels ? GROUP_COLORS[s.toLabels[i]] : GREY;
          // Recolour sweeps through the points so it reads as a wave.
          const local = Math.min(1, Math.max(0, s.recolor * 1.6 - (i % 40) / 60));
          const color = interpolateColors(local, [0, 1], [from, to]);
          return <circle key={i} cx={sc.sx(x)} cy={sc.sy(y)} r={10} fill={color} stroke="rgba(255,255,255,0.8)" strokeWidth={2} />;
        })}
        {s.trails.map((trail, k) =>
          trail.length > 1 ? (
            <polyline key={`t${k}`} points={trail.map(([x, y]) => `${sc.sx(x)},${sc.sy(y)}`).join(" ")} fill="none" stroke={GROUP_COLORS[k]} strokeWidth={4} strokeDasharray="8 8" opacity={0.8} />
          ) : null,
        )}
        {s.centers && s.centersIn > 0
          ? s.centers.map(([x, y], k) => (
              <g key={`c${k}`} transform={`translate(${sc.sx(x)} ${sc.sy(y)}) scale(${Math.min(1.2, s.centersIn)})`}>
                <circle r={26} fill={GROUP_COLORS[k]} stroke="white" strokeWidth={5} style={{ filter: `drop-shadow(0 0 14px ${GROUP_COLORS[k]})` }} />
                <path d="M -10 -10 L 10 10 M 10 -10 L -10 10" stroke="#0b0b0b" strokeWidth={6} strokeLinecap="round" />
              </g>
            ))
          : null}
      </>
    )}
    overlay={(sc) =>
      s.names > 0 && s.centers ? (
        <>
          {s.centers.map(([x, y], k) => (
            <div
              key={k}
              style={{
                position: "absolute",
                left: sc.sx(x),
                top: sc.sy(y) + (k === 0 ? -66 : 40),
                transform: `translateX(-50%) scale(${0.6 + 0.4 * Math.min(1, s.names)})`,
                padding: "6px 14px",
                borderRadius: 12,
                backgroundColor: GROUP_COLORS[k],
                color: "#0b0b0b",
                fontFamily: FONT_UI,
                fontWeight: 900,
                fontSize: 24,
                whiteSpace: "nowrap",
                opacity: Math.min(1, s.names * 1.4),
              }}
            >
              {GROUP_NAMES[k]}
            </div>
          ))}
        </>
      ) : null
    }
  />
);

export const KmeansVideo: React.FC<TimedVideoProps> = ({ showTikTokOverlay, watermark, timing }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  if (!timing) return <AbsoluteFill style={{ backgroundColor: "black" }} />;

  const { seg, at, pop: popRaw, ease, scene } = episodeTools(frame, timing, durationInFrames, 8);
  const [s1, s2, s3, s4, s5, s6, s7, s8] = seg;
  const { events, cue } = createCues();
  const pop = (start: number) => popRaw(cue(start, "pop"));
  const ding = (start: number) => popRaw(cue(start, "ding"));
  seg.forEach((w, i) => i > 0 && cue(w.start, "whoosh"));

  // ---- Algorithm timeline --------------------------------------------------
  // assign[k]: points take STEPS[k].labels ; move[k]: centres go STEPS[k] → STEPS[k+1].
  const assignAt = [at(s4, "rejoint", 0.45), at(s6, "reassigne", 0.15), at(s6, "deplace", 0.3) + 40];
  const moveAt = [at(s5, "deplace", 0.5), at(s6, "deplace", 0.3), at(s6, "deplace", 0.3) + 80];
  assignAt.forEach((a) => cue(a, "whoosh", { volume: 0.25 }));
  moveAt.forEach((m) => cue(m, "pop"));
  const MOVE = 36;

  let fromLabels: number[] | null = null;
  let toLabels: number[] | null = null;
  let recolor = 0;
  assignAt.forEach((a, k) => {
    if (frame >= a) {
      fromLabels = k === 0 ? null : STEPS[k - 1].labels;
      toLabels = STEPS[k].labels;
      recolor = Math.min(1, springIn(frame - a, { damping: 200 }, 30));
    }
  });
  let centers: [number, number][] = STEPS[0].centers;
  const trails: [number, number][][] = [[], [], []];
  STEPS[0].centers.forEach((c, k) => trails[k].push(c));
  moveAt.forEach((m, k) => {
    if (frame < m || !STEPS[k + 1]) return;
    const p = Math.min(1, springIn(frame - m, { damping: 200 }, MOVE));
    centers = STEPS[k].centers.map((c, j) => [c[0] + (STEPS[k + 1].centers[j][0] - c[0]) * p, c[1] + (STEPS[k + 1].centers[j][1] - c[1]) * p] as [number, number]);
    centers.forEach((c, j) => trails[j].push(c));
  });
  const iteration = moveAt.filter((m) => frame >= m + MOVE).length;

  // ---- Scene A: the algorithm on the chart (1-6) ---------------------------
  const A = scene(s1.start, s7.start, 30);
  const inHook = frame < s2.start;
  const hookColor = ease(s1.start + 120, 40);
  const noAnswers = pop(s1.start + 10);
  const introIn = pop(at(s1, "aujourdhui", 0.6));
  const topicAt = at(s1, "kmeans", 0.85);
  "K-MEANS".split("").forEach((_, i) => cue(topicAt + i * 4, "pop", { volume: 0.4 }));

  const plotA: ClusterState = inHook
    ? {
        pointsIn: ease(s1.start + 4, 40),
        fromLabels: null,
        toLabels: STEPS[STEPS.length - 1].labels,
        recolor: hookColor,
        centers: STEPS[STEPS.length - 1].centers,
        centersIn: popRaw(s1.start + 150),
        trails: [],
        links: 0,
        names: 0,
      }
    : {
        pointsIn: frame < s3.start ? ease(s2.start + 6, 50) : 1,
        fromLabels,
        toLabels,
        recolor,
        centers: frame >= at(s3, "hasard", 0.85) ? centers : null,
        centersIn: pop(at(s3, "hasard", 0.85)),
        trails: frame >= moveAt[0] ? trails : [],
        links: frame >= assignAt[0] && frame < s5.start ? 1 : 0,
        names: ding(at(s6, "trouves", 0.85)),
      };
  if (!inHook) cue(s2.start + 6, "tick");

  const kChip = pop(at(s3, "trois", 0.5));
  const noLabels = pop(at(s2, "etiquettes", 0.7));
  const converged = ding(at(s6, "bouge", 0.5));

  // ---- Scene B: code (7) ----------------------------------------------------
  const Bsc = scene(s7.start, s8.start);
  const starts = scheduleTyping(CODE, s7.start + 8, 0.22);
  const typingEnd = starts[10] + CODE[10].length * 0.22;
  cue(starts[0], "typing", { duration: typingEnd - starts[0] });
  const terminalAt = typingEnd + 6;
  const cmdDone = commandDoneAt(terminalAt, COMMAND);
  const outAt = [Math.max(cmdDone + 6, at(s7, "centers", 0.4)), Math.max(cmdDone + 10, at(s7, "centers", 0.4) + 4), Math.max(cmdDone + 14, at(s7, "centers", 0.4) + 8), Math.max(cmdDone + 20, at(s7, "groupe", 0.9))];
  outAt.forEach((o) => cue(o, "tick"));
  const newClient = ding(outAt[3] + 6);

  // ---- Scene C: takeaway (8) -----------------------------------------------
  const Csc = scene(s8.start, durationInFrames + 100);
  const cardAt = [cue(at(s8, "assigner", 0.3), "pop"), cue(at(s8, "deplacer", 0.4), "pop"), cue(at(s8, "deplacer", 0.4) + 16, "pop")];
  const tomorrow = pop(at(s8, "demain", 0.55));
  const sub = pop(at(s8, "abonnetoi", 0.9));

  const big = (text: React.ReactNode, color: string, amount: number, size = 40) => (
    <div style={{ textAlign: "center", fontFamily: FONT_UI, fontWeight: 900, fontSize: size, color, opacity: Math.min(1, amount * 1.4), transform: `scale(${0.6 + 0.4 * Math.min(1, amount)})` }}>
      {text}
    </div>
  );

  let below: React.ReactNode = null;
  if (inHook) {
    below = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Pill text="PERSONNE NE LUI DONNE LES RÉPONSES…" color={COLORS.yellow} amount={noAnswers} fontSize={32} />
        <TodayWeLearn frame={frame} introIn={introIn} topicAt={topicAt} topic="K-MEANS" size={110} />
      </div>
    );
  } else if (frame < s3.start) {
    below = (
      <InfoCard label="LES CLIENTS D'UNE BOUTIQUE" color={COLORS.blue}>
        {big("ÂGE · DÉPENSES", "white", ease(s2.start + 10), 40)}
        {big("PAS D'ÉTIQUETTES : JUSTE DES POINTS", COLORS.yellow, noLabels, 32)}
      </InfoCard>
    );
  } else if (frame < s4.start) {
    below = (
      <InfoCard label="ÉTAPE 1" color={COLORS.yellow}>
        {big(<>K = <span style={{ color: COLORS.yellow }}>3</span> GROUPES</>, "white", kChip, 56)}
        {big("3 centres placés au hasard", "#c9d1d9", pop(at(s3, "hasard", 0.85)), 30)}
      </InfoCard>
    );
  } else if (frame < s5.start) {
    below = (
      <InfoCard label="ÉTAPE 2 · ASSIGNER" color={COLORS.yellow}>
        {big("CHAQUE CLIENT → LE CENTRE LE PLUS PROCHE", "white", ease(at(s4, "rejoint", 0.45)), 32)}
      </InfoCard>
    );
  } else if (frame < s6.start) {
    below = (
      <InfoCard label="ÉTAPE 3 · DÉPLACER" color={COLORS.yellow}>
        {big("CHAQUE CENTRE → LE MILIEU DE SON GROUPE", "white", ease(at(s5, "deplace", 0.5)), 32)}
        <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 34, color: COLORS.green, textAlign: "center", marginTop: 6, opacity: ease(at(s5, "milieu", 0.7)) }}>centre = moyenne des points</div>
      </InfoCard>
    );
  } else {
    below = (
      <InfoCard label="ON RECOMMENCE" color={COLORS.green}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 36, color: "white" }}>ITÉRATION</span>
          <span style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 60, color: COLORS.yellow }}>{Math.max(1, iteration)}</span>
        </div>
        {big("✓ PLUS RIEN NE BOUGE : CONVERGÉ", COLORS.green, converged, 34)}
      </InfoCard>
    );
  }

  return (
    <EpisodeShell timing={timing} seg={seg} titles={TITLES} durationInFrames={durationInFrames} showTikTokOverlay={showTikTokOverlay} watermark={watermark}>
      <SfxTrack events={events} />

      {A.visible ? (
        <div style={{ ...A.style, top: inHook ? 30 : 180, gap: 16 }}>
          <ClusterPlot s={plotA} height={inHook ? 700 : 680} />
          {below}
        </div>
      ) : null}

      {Bsc.visible ? (
        <div style={{ ...Bsc.style, gap: 18 }}>
          <CodeRun
            lines={CODE.map((code, i) => ({ code, typeAt: starts[i], fpc: 0.22, collapseAt: i >= 2 && i <= 5 ? starts[9] : undefined, highlight: i === 6 ? { from: at(s7, "clusters", 0.2), to: terminalAt, color: COLORS.yellow, badge: "K = 3" } : undefined }))}
            fileName={FILE_NAME}
            fontSize={28}
            lineHeight={44}
            terminal={{ at: terminalAt, command: COMMAND, outputs: OUTPUT.map((text, i) => ({ text, at: outAt[i], color: i === 3 ? COLORS.yellow : COLORS.green })) }}
          />
          <InfoCard label="NOUVEAU CLIENT" color={COLORS.yellow} style={{ opacity: Math.min(1, newClient * 1.4), transform: `scale(${0.8 + 0.2 * Math.min(1, newClient)})` }}>
            {big(<>30 ans · 35 € → <span style={{ color: GROUP_COLORS[1] }}>groupe 2 : {GROUP_NAMES[1]}</span></>, "white", 1, 32)}
          </InfoCard>
        </div>
      ) : null}

      {Csc.visible ? (
        <div style={{ ...Csc.style, gap: 16 }}>
          <ClusterPlot
            s={{ pointsIn: 1, fromLabels: null, toLabels: STEPS[STEPS.length - 1].labels, recolor: 1, centers: STEPS[STEPS.length - 1].centers, centersIn: 1, trails: [], links: 0, names: 1 }}
            height={520}
          />
          <TakeawayCard at={cardAt[0]} color={COLORS.blue} label="ASSIGNER" detail="Chaque point → centre le plus proche" />
          <TakeawayCard at={cardAt[1]} color={COLORS.yellow} label="DÉPLACER" detail="Chaque centre → milieu de son groupe" />
          <TakeawayCard at={cardAt[2]} color={COLORS.green} label="RÉPÉTER" detail="Jusqu'à ce que plus rien ne bouge" />
          <Pill text="DEMAIN : LE NEURONE ARTIFICIEL" color={COLORS.yellow} amount={tomorrow} fontSize={30} />
          <Pill text="ABONNE-TOI" color={COLORS.red} textColor="white" amount={sub} />
        </div>
      ) : null}
    </EpisodeShell>
  );
};
