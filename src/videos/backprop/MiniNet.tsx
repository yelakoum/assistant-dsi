import React from "react";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";

export type MiniNetState = {
  nodesIn: number;
  forward: number; // 0..1 position of the forward pulse
  backward: number; // 0..1 position of the backward pulse (from the right)
  hValue: number;
  yValue: number;
  lossValue: number;
  w1: number;
  w2: number;
  g1: number;
  g2: number;
  gradIn: [number, number];
  wrong: number;
  loss: number;
};

/** x → (w1) → h=σ → (w2) → ŷ → compared to y = 1. */
export const MiniNet: React.FC<{ s: MiniNetState; width: number; height: number; frame: number }> = ({ s, width, height, frame }) => {
  const y = height * 0.45;
  const X = { x: 90, y };
  const H = { x: width * 0.42, y };
  const Y = { x: width * 0.72, y };
  const L = { x: width - 80, y };
  const node = (c: { x: number; y: number }, label: string, value: string | null, color: string, r = 58) => (
    <g transform={`translate(${c.x} ${c.y}) scale(${Math.min(1, s.nodesIn)})`}>
      <circle r={r} fill="rgba(13,17,23,0.95)" stroke={color} strokeWidth={5} />
      <text y={value ? -8 : 12} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: value ? 30 : 38, fill: color }}>
        {label}
      </text>
      {value ? (
        <text y={30} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 30, fill: "white" }}>
          {value}
        </text>
      ) : null}
    </g>
  );
  const edge = (a: { x: number; y: number }, b: { x: number; y: number }, label: string, grad: number, gradIn: number) => (
    <g opacity={Math.min(1, s.nodesIn)}>
      <line x1={a.x + 58} y1={a.y} x2={b.x - 58} y2={b.y} stroke="rgba(255,255,255,0.55)" strokeWidth={5} />
      <g transform={`translate(${(a.x + b.x) / 2} ${a.y - 52})`}>
        <rect x={-92} y={-26} width={184} height={50} rx={12} fill="rgba(0,0,0,0.85)" stroke={COLORS.yellow} strokeWidth={3} />
        <text y={10} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 28, fill: COLORS.yellow }}>
          {label}
        </text>
      </g>
      {gradIn > 0 ? (
        <g transform={`translate(${(a.x + b.x) / 2} ${a.y + 62}) scale(${0.6 + 0.4 * Math.min(1, gradIn)})`} opacity={Math.min(1, gradIn * 1.4)}>
          <rect x={-100} y={-26} width={200} height={50} rx={12} fill="rgba(0,0,0,0.85)" stroke={COLORS.red} strokeWidth={3} />
          <text y={10} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 26, fill: COLORS.red }}>
            ∂L = {fr(grad, 2)}
          </text>
        </g>
      ) : null}
    </g>
  );
  const pulse = (p: number, color: string, reverse: boolean) => {
    if (p <= 0 || p >= 1) return null;
    const t = reverse ? 1 - p : p;
    const px = X.x + (L.x - X.x) * t;
    return <circle cx={px} cy={y} r={16} fill={color} style={{ filter: `drop-shadow(0 0 16px ${color})` }} />;
  };
  return (
    <svg width={width} height={height}>
      {edge(X, H, `w₁ = ${fr(s.w1, 2)}`, s.g1, s.gradIn[0])}
      {edge(H, Y, `w₂ = ${fr(s.w2, 2)}`, s.g2, s.gradIn[1])}
      <line x1={Y.x + 58} y1={y} x2={L.x - 50} y2={y} stroke="rgba(255,255,255,0.55)" strokeWidth={5} opacity={Math.min(1, s.nodesIn)} />
      {node(X, "x", "1", COLORS.blue)}
      {node(H, "h = σ", s.hValue > 0 ? fr(0.62, 2) : null, COLORS.green, 62)}
      {node(Y, "ŷ", s.yValue > 0 ? fr(0.25, 2) : null, COLORS.blue)}
      <g transform={`translate(${L.x} ${y}) scale(${Math.min(1, s.nodesIn)})`}>
        <rect x={-50} y={-50} width={100} height={100} rx={18} fill="rgba(13,17,23,0.95)" stroke={s.wrong > 0 ? COLORS.red : "rgba(255,255,255,0.4)"} strokeWidth={5} />
        <text y={-6} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 22, fill: "#c9d1d9" }}>
          cible
        </text>
        <text y={30} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 34, fill: "white" }}>
          y = 1
        </text>
      </g>
      {s.lossValue > 0 ? (
        <g transform={`translate(${(Y.x + L.x) / 2} ${y + 150}) scale(${0.6 + 0.4 * Math.min(1, s.lossValue)})`} opacity={Math.min(1, s.lossValue * 1.4)}>
          <rect x={-150} y={-34} width={300} height={68} rx={16} fill={COLORS.red} />
          <text y={12} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 34, fill: "white" }}>
            erreur = {fr(s.loss, 2)}
          </text>
        </g>
      ) : null}
      {pulse(s.forward, COLORS.blue, false)}
      {pulse(s.backward, COLORS.red, true)}
      {s.backward > 0 && s.backward < 1
        ? [0.1, 0.2].map((o) => {
            const t = 1 - Math.max(0, s.backward - o);
            return <circle key={o} cx={X.x + (L.x - X.x) * t} cy={y} r={10} fill={COLORS.red} opacity={0.4} />;
          })
        : null}
    </svg>
  );
};
