import React from "react";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";
import { fr } from "../linear-regression/data";
import { BIAS, P, sigmoid, Z } from "./data";

/** Small dots travelling along a segment to show signals flowing. */
const Flow: React.FC<{ x1: number; y1: number; x2: number; y2: number; frame: number; color: string; amount: number; offset?: number }> = ({
  x1,
  y1,
  x2,
  y2,
  frame,
  color,
  amount,
  offset = 0,
}) =>
  amount > 0 ? (
    <>
      {[0, 0.33, 0.66].map((o) => {
        const t = ((frame / 40 + o + offset) % 1 + 1) % 1;
        return <circle key={o} cx={x1 + (x2 - x1) * t} cy={y1 + (y2 - y1) * t} r={7} fill={color} opacity={amount * (1 - Math.abs(t - 0.5))} />;
      })}
    </>
  ) : null;

export type NeuronState = {
  inputsIn: [number, number];
  weightsIn: number;
  posGlow: number;
  negGlow: number;
  sumIn: number;
  biasIn: number;
  zIn: number;
  activationIn: number;
  outputIn: number;
  flow: number;
  /** Weight values shown (animated during learning). */
  w1: number;
  w2: number;
};

export const NeuronDiagram: React.FC<{ s: NeuronState; width: number; height: number; frame: number }> = ({ s, width, height, frame }) => {
  const x1 = { x: 110, y: height * 0.2 };
  const x2 = { x: 110, y: height * 0.8 };
  const sum = { x: width * 0.47, y: height / 2 };
  const act = { x: width * 0.7, y: height / 2 };
  const out = { x: width * 0.89, y: height / 2 };
  const edge = (a: { x: number; y: number }, w: number, glow: number, amount: number, label: string, offset: number) => {
    if (amount <= 0) return null;
    const color = w >= 0 ? COLORS.green : COLORS.red;
    const ex = a.x + (sum.x - a.x) * Math.min(1, amount);
    const ey = a.y + (sum.y - a.y) * Math.min(1, amount);
    return (
      <g>
        <line x1={a.x} y1={a.y} x2={ex} y2={ey} stroke={color} strokeWidth={4 + 3 * Math.abs(w)} strokeLinecap="round" opacity={0.55 + 0.45 * glow} style={{ filter: glow > 0 ? `drop-shadow(0 0 ${14 * glow}px ${color})` : undefined }} />
        <Flow x1={a.x} y1={a.y} x2={sum.x} y2={sum.y} frame={frame} color="white" amount={s.flow} offset={offset} />
        <g transform={`translate(${a.x + (sum.x - a.x) * 0.5 + 40} ${a.y + (sum.y - a.y) * 0.5 + (a.y < sum.y ? -40 : 40)})`} opacity={Math.min(1, amount)}>
          <rect x={-95} y={-24} width={190} height={48} rx={12} fill="rgba(0,0,0,0.85)" stroke={color} strokeWidth={3} />
          <text y={11} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 30, fill: color }}>
            {label}
          </text>
        </g>
      </g>
    );
  };
  const input = (c: { x: number; y: number }, name: string, value: string, amount: number) =>
    amount > 0 ? (
      <g transform={`translate(${c.x} ${c.y}) scale(${Math.min(1.1, amount)})`}>
        <circle r={62} fill="rgba(13,17,23,0.95)" stroke={COLORS.blue} strokeWidth={5} />
        <text y={-6} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 22, fill: "#c9d1d9" }}>
          {name}
        </text>
        <text y={30} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 34, fill: "white" }}>
          {value}
        </text>
      </g>
    ) : null;

  const curve = Array.from({ length: 41 }, (_, i) => {
    const z = -6 + (12 * i) / 40;
    return `${i ? "L" : "M"} ${act.x - 60 + (120 * i) / 40} ${act.y + 40 - 80 * sigmoid(z)}`;
  }).join(" ");

  return (
    <svg width={width} height={height}>
      {edge(x1, s.w1, s.posGlow, s.weightsIn, `w₁ = ${fr(s.w1, 1)}`, 0)}
      {edge(x2, s.w2, s.negGlow, s.weightsIn, `w₂ = ${fr(s.w2, 1)}`, 0.5)}
      {input(x1, "SOLEIL", "1", s.inputsIn[0])}
      {input(x2, "FATIGUE", "0,3", s.inputsIn[1])}
      {s.biasIn > 0 ? (
        <g opacity={Math.min(1, s.biasIn)}>
          <line x1={sum.x} y1={sum.y - 175} x2={sum.x} y2={sum.y - 82} stroke={COLORS.yellow} strokeWidth={4} />
          <rect x={sum.x - 90} y={sum.y - 215} width={180} height={46} rx={12} fill="rgba(0,0,0,0.85)" stroke={COLORS.yellow} strokeWidth={3} />
          <text x={sum.x} y={sum.y - 182} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 28, fill: COLORS.yellow }}>
            b = {fr(BIAS, 2)}
          </text>
        </g>
      ) : null}
      {s.sumIn > 0 ? (
        <g transform={`translate(${sum.x} ${sum.y}) scale(${Math.min(1.1, s.sumIn)})`}>
          <circle r={78} fill="rgba(13,17,23,0.95)" stroke={COLORS.yellow} strokeWidth={6} style={{ filter: `drop-shadow(0 0 16px rgba(255,230,0,0.4))` }} />
          <text y={22} textAnchor="middle" style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 76, fill: COLORS.yellow }}>
            Σ
          </text>
        </g>
      ) : null}
      {s.zIn > 0 ? (
        <text x={sum.x + 30} y={sum.y + 160} textAnchor="start" opacity={Math.min(1, s.zIn)} style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: 36, fill: "white" }}>
          z = {fr(Z, 1)}
        </text>
      ) : null}
      {s.activationIn > 0 ? (
        <g opacity={Math.min(1, s.activationIn)}>
          <line x1={sum.x + 78} y1={sum.y} x2={act.x - 75} y2={act.y} stroke="rgba(255,255,255,0.6)" strokeWidth={5} />
          <Flow x1={sum.x + 78} y1={sum.y} x2={act.x - 75} y2={act.y} frame={frame} color="white" amount={s.flow} />
          <rect x={act.x - 75} y={act.y - 60} width={150} height={120} rx={20} fill="rgba(13,17,23,0.95)" stroke={COLORS.green} strokeWidth={5} />
          <path d={curve} fill="none" stroke={COLORS.green} strokeWidth={5} />
          <text x={act.x} y={act.y + 100} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 26, fill: COLORS.green }}>
            sigmoïde σ
          </text>
        </g>
      ) : null}
      {s.outputIn > 0 ? (
        <g>
          <line x1={act.x + 75} y1={act.y} x2={out.x - 66} y2={out.y} stroke="rgba(255,255,255,0.6)" strokeWidth={5} />
          <g transform={`translate(${out.x} ${out.y}) scale(${Math.min(1.15, s.outputIn)})`}>
            <circle r={66} fill={COLORS.green} stroke="white" strokeWidth={5} style={{ filter: `drop-shadow(0 0 20px ${COLORS.green})` }} />
            <text y={14} textAnchor="middle" style={{ fontFamily: FONT_UI, fontWeight: 900, fontSize: 42, fill: "#0b0b0b" }}>
              {Math.round(P * 100)} %
            </text>
          </g>
        </g>
      ) : null}
    </svg>
  );
};

/** Layered network with signals travelling forward. */
export const Network: React.FC<{ layers: number[]; width: number; height: number; frame: number; drawIn: number; highlight?: number; pulse?: number }> = ({
  layers,
  width,
  height,
  frame,
  drawIn,
  highlight = 0,
  pulse = 1,
}) => {
  const nodes = layers.map((n, li) =>
    Array.from({ length: n }, (_, k) => ({
      x: 70 + ((width - 140) * li) / (layers.length - 1),
      y: height / 2 + (k - (n - 1) / 2) * Math.min(90, (height - 80) / n),
    })),
  );
  const shownLayers = drawIn * layers.length;
  return (
    <svg width={width} height={height}>
      {nodes.slice(0, -1).map((layer, li) =>
        li + 1 < shownLayers
          ? layer.flatMap((a, i) =>
              nodes[li + 1].map((b, j) => {
                const t = ((frame / 35 + (i * 7 + j * 3) / 11) % 1 + 1) % 1;
                return (
                  <g key={`${li}-${i}-${j}`}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(79,193,255,0.25)" strokeWidth={2} />
                    {pulse > 0 && (i + j + li) % 3 === 0 ? <circle cx={a.x + (b.x - a.x) * t} cy={a.y + (b.y - a.y) * t} r={4} fill={COLORS.yellow} opacity={pulse * 0.9} /> : null}
                  </g>
                );
              }),
            )
          : null,
      )}
      {nodes.map((layer, li) =>
        li < shownLayers
          ? layer.map((n, k) => {
              const isHi = highlight > 0 && li === 1 && k === 1;
              return (
                <circle
                  key={`n${li}-${k}`}
                  cx={n.x}
                  cy={n.y}
                  r={isHi ? 22 + 10 * highlight : 18}
                  fill={isHi ? COLORS.yellow : "rgba(13,17,23,0.95)"}
                  stroke={isHi ? "white" : COLORS.blue}
                  strokeWidth={4}
                  style={{ filter: isHi ? `drop-shadow(0 0 ${24 * highlight}px ${COLORS.yellow})` : undefined }}
                />
              );
            })
          : null,
      )}
    </svg>
  );
};
