import React from "react";
import { interpolateColors } from "remotion";
import { COLORS, FONT_CODE } from "../../theme";

/** A grid of numbers drawn as cells; `color(v)` gives the fill. */
export const NumberGrid: React.FC<{
  values: number[][];
  cell: number;
  color: (v: number) => string;
  textColor?: (v: number) => string;
  /** How many cells are visible (row-major), for "filling" animations. */
  shown?: number;
  amount?: number;
  showNumbers?: number;
  window?: { row: number; col: number; size: number; amount: number } | null;
  highlight?: (r: number, c: number) => number;
}> = ({ values, cell, color, textColor = () => "white", shown = Infinity, amount = 1, showNumbers = 1, window = null, highlight }) => {
  const rows = values.length;
  const cols = values[0].length;
  return (
    <div style={{ position: "relative", width: cols * cell, height: rows * cell, opacity: Math.min(1, amount * 1.4) }}>
      {values.flatMap((row, r) =>
        row.map((v, c) => {
          const idx = r * cols + c;
          if (idx >= shown) return null;
          const hi = highlight ? highlight(r, c) : 0;
          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: c * cell,
                top: r * cell,
                width: cell - 3,
                height: cell - 3,
                borderRadius: 6,
                backgroundColor: color(v),
                outline: hi > 0 ? `4px solid ${COLORS.yellow}` : undefined,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONT_CODE,
                fontWeight: 700,
                fontSize: cell * 0.34,
                color: textColor(v),
                opacity: Math.min(1, amount * 1.4),
              }}
            >
              <span style={{ opacity: showNumbers }}>{v}</span>
            </div>
          );
        }),
      )}
      {window && window.amount > 0 ? (
        <div
          style={{
            position: "absolute",
            left: window.col * cell - 5,
            top: window.row * cell - 5,
            width: window.size * cell + 4,
            height: window.size * cell + 4,
            border: `6px solid ${COLORS.yellow}`,
            borderRadius: 10,
            boxShadow: `0 0 24px ${COLORS.yellow}`,
            opacity: Math.min(1, window.amount),
          }}
        />
      ) : null}
    </div>
  );
};

/** Ink intensity 0..16 → dark blue … bright white-yellow. */
export const inkColor = (v: number) => interpolateColors(v, [0, 8, 16], ["#0f1724", "#4f6d8f", "#fff6c2"]);
export const inkText = (v: number) => (v > 9 ? "#0b0b0b" : "#c9d1d9");
/** Signed values → red (negative) … dark … green (positive). */
export const signedColor = (max: number) => (v: number) => interpolateColors(v, [-max, 0, max], [COLORS.red, "#1a2230", COLORS.green]);
export const kernelColor = (v: number) => (v > 0 ? COLORS.green : v < 0 ? COLORS.red : "#2a3342");
