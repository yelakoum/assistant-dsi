import React from "react";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { LABELS, lift, PLANE_Z, POINTS } from "./data";

const INNER = COLORS.blue;
const OUTER = COLORS.red;

export type Scene3DState = {
  pointsIn: number;
  /** 0 = top view (2D), 1 = tilted 3D view. */
  tilt: number;
  /** Camera rotation around the vertical axis (radians). */
  spin: number;
  /** 0..1 — how much the points are lifted to z = x² + y². */
  lift: number;
  plane: number;
  circle: number;
  /** A straight line through the centre that fails (angle in radians). */
  tryLine: { angle: number; amount: number } | null;
  /** Pairs of points linked (kernel = compare points two by two). */
  pairs: number;
  zAxis: number;
};

export const Scene3D: React.FC<{ s: Scene3DState; width: number; height: number; frame: number }> = ({ s, width, height, frame }) => {
  const scale = width * 0.36;
  const tiltAngle = s.tilt * 1.05; // up to ~60°
  const cx = width / 2;
  const cy = height / 2 + s.tilt * height * 0.16;
  const zScale = 0.85;
  const project = (x: number, y: number, z: number) => {
    const X = x * Math.cos(s.spin) - y * Math.sin(s.spin);
    const Y = x * Math.sin(s.spin) + y * Math.cos(s.spin);
    return [cx + X * scale, cy - Y * scale * Math.cos(tiltAngle) - z * zScale * scale * Math.sin(tiltAngle), Y] as const;
  };

  // Floor grid (z = 0).
  const grid: React.ReactNode[] = [];
  for (let i = -6; i <= 6; i++) {
    const t = (i / 6) * 1.3;
    const a1 = project(t, -1.3, 0);
    const a2 = project(t, 1.3, 0);
    const b1 = project(-1.3, t, 0);
    const b2 = project(1.3, t, 0);
    grid.push(<line key={`gx${i}`} x1={a1[0]} y1={a1[1]} x2={a2[0]} y2={a2[1]} stroke="rgba(255,255,255,0.07)" strokeWidth={2} />);
    grid.push(<line key={`gy${i}`} x1={b1[0]} y1={b1[1]} x2={b2[0]} y2={b2[1]} stroke="rgba(255,255,255,0.07)" strokeWidth={2} />);
  }

  // Points sorted back to front for a correct 3D overlap.
  const pts = POINTS.map((p, i) => {
    const z = lift(p) * s.lift;
    const [px, py, depth] = project(p[0], p[1], z);
    return { px, py, depth, i, z };
  }).sort((a, b) => b.depth - a.depth);

  const planeCorners = [
    [-1.3, -1.3],
    [1.3, -1.3],
    [1.3, 1.3],
    [-1.3, 1.3],
  ].map(([x, y]) => project(x, y, PLANE_Z * s.lift));
  const r = Math.sqrt(PLANE_Z);
  const circlePts = Array.from({ length: 73 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2;
    const [px, py] = project(r * Math.cos(a), r * Math.sin(a), PLANE_Z * s.lift);
    return `${k ? "L" : "M"} ${px.toFixed(1)} ${py.toFixed(1)}`;
  }).join(" ");

  const pairIdx = [
    [3, 17],
    [40, 91],
    [12, 150],
    [77, 120],
    [5, 60],
  ];

  return (
    <div style={{ position: "relative", width, height, borderRadius: 26, backgroundColor: "rgba(13,17,23,0.82)", border: "2px solid rgba(255,255,255,0.08)", overflow: "hidden" }}>
      <svg width={width} height={height}>
        {grid}
        {s.zAxis > 0 ? (
          (() => {
            const [ax, ay] = project(0, 0, 0);
            const [bx, by] = project(0, 0, 1.6);
            return (
              <g opacity={s.zAxis}>
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="rgba(255,255,255,0.6)" strokeWidth={4} />
                <text x={bx + 14} y={by + 10} style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 36, fill: COLORS.yellow }}>
                  z
                </text>
              </g>
            );
          })()
        ) : null}
        {s.plane > 0 ? (
          <polygon
            points={planeCorners.map((c) => `${c[0]},${c[1]}`).join(" ")}
            fill={COLORS.yellow}
            fillOpacity={0.16 * s.plane}
            stroke={COLORS.yellow}
            strokeOpacity={0.7 * s.plane}
            strokeWidth={3}
          />
        ) : null}
        {pts.map(({ px, py, i }) =>
          s.pointsIn > i / POINTS.length ? (
            <circle key={i} cx={px} cy={py} r={9} fill={LABELS[i] === 1 ? INNER : OUTER} stroke="white" strokeWidth={2} />
          ) : null,
        )}
        {s.circle > 0 ? (
          <path d={circlePts} fill="none" stroke={COLORS.yellow} strokeWidth={7} strokeDasharray={`${2000 * s.circle} 2000`} style={{ filter: `drop-shadow(0 0 12px ${COLORS.yellow})` }} />
        ) : null}
        {s.tryLine && s.tryLine.amount > 0 ? (
          (() => {
            const a = s.tryLine.angle;
            const [x1, y1] = project(-1.5 * Math.cos(a), -1.5 * Math.sin(a), 0);
            const [x2, y2] = project(1.5 * Math.cos(a), 1.5 * Math.sin(a), 0);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="white" strokeWidth={5} strokeDasharray="14 10" opacity={s.tryLine.amount} />;
          })()
        ) : null}
        {s.pairs > 0
          ? pairIdx.map(([a, b], k) => {
              const p = Math.min(1, Math.max(0, s.pairs * 5 - k));
              if (p <= 0) return null;
              const [ax, ay] = project(POINTS[a][0], POINTS[a][1], 0);
              const [bx, by] = project(POINTS[b][0], POINTS[b][1], 0);
              const pulse = 0.6 + 0.4 * Math.sin(frame / 5 + k);
              return <line key={k} x1={ax} y1={ay} x2={ax + (bx - ax) * p} y2={ay + (by - ay) * p} stroke={COLORS.green} strokeWidth={4} opacity={pulse} />;
            })
          : null}
      </svg>
      {s.lift > 0.05 && s.tilt > 0.5 ? (
        <div style={{ position: "absolute", left: 24, top: 20, fontFamily: FONT_UI, fontWeight: 900, fontSize: 28, color: "#c9d1d9" }}>VUE 3D</div>
      ) : null}
    </div>
  );
};
