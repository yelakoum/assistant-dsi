import React from "react";
import { COLORS, FONT_CODE, FONT_UI } from "../../theme";

export const TOKEN_COLORS = ["#4fc1ff", "#ff9f43", "#3ddc84", "#c586c0", "#ffe600", "#ff4d5e", "#4ec9b0"];

/** Generic dark chat window (no product branding): a user message and a streamed reply. */
export const ChatWindow: React.FC<{
  width: number;
  user: string;
  userIn: number;
  reply: string[]; // reply tokens
  shownTokens: number;
  replyIn: number;
  highlightTokens?: number; // colour each token like a chip
  cursor?: boolean;
  /** Small caption above the reply bubble. */
  replyLabel?: string;
  frame: number;
}> = ({ width, user, userIn, reply, shownTokens, replyIn, highlightTokens = 0, cursor = true, replyLabel, frame }) => (
  <div style={{ width, borderRadius: 26, backgroundColor: "rgba(13,17,23,0.9)", border: "2px solid rgba(255,255,255,0.1)", overflow: "hidden" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12, height: 64, padding: "0 24px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontFamily: FONT_UI, fontWeight: 800, fontSize: 24, color: "#c9d1d9" }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: COLORS.green }} />
      Assistant IA
    </div>
    <div style={{ padding: "26px 24px", display: "flex", flexDirection: "column", gap: 20, minHeight: 300 }}>
      {userIn > 0 ? (
        <div
          style={{
            alignSelf: "flex-end",
            maxWidth: "80%",
            padding: "16px 22px",
            borderRadius: "22px 22px 6px 22px",
            backgroundColor: "#2b5a8a",
            color: "white",
            fontFamily: FONT_UI,
            fontWeight: 700,
            fontSize: 34,
            opacity: Math.min(1, userIn * 1.4),
            transform: `translateY(${(1 - Math.min(1, userIn)) * 30}px)`,
          }}
        >
          {user}
        </div>
      ) : null}
      {replyIn > 0 && replyLabel ? (
        <div style={{ fontFamily: FONT_UI, fontWeight: 800, fontSize: 24, color: COLORS.yellow, marginBottom: -10, opacity: Math.min(1, replyIn * 1.4) }}>{replyLabel}</div>
      ) : null}
      {replyIn > 0 ? (
        <div style={{ alignSelf: "flex-start", maxWidth: "88%", padding: "16px 22px", borderRadius: "22px 22px 22px 6px", backgroundColor: "rgba(255,255,255,0.07)", fontFamily: FONT_UI, fontWeight: 700, fontSize: 34, color: "white", lineHeight: 1.45, opacity: Math.min(1, replyIn * 1.4) }}>
          {reply.slice(0, shownTokens).map((t, i) => (
            <span
              key={i}
              style={{
                backgroundColor: highlightTokens > 0 ? `${TOKEN_COLORS[i % TOKEN_COLORS.length]}${Math.round(highlightTokens * 70).toString(16).padStart(2, "0")}` : undefined,
                borderRadius: 6,
                whiteSpace: "pre",
              }}
            >
              {t}
            </span>
          ))}
          {cursor && shownTokens < reply.length ? <span style={{ opacity: frame % 30 < 15 ? 1 : 0.2 }}>▍</span> : null}
        </div>
      ) : null}
    </div>
  </div>
);

/** Tokens as coloured chips, optionally with their id underneath. */
export const TokenChips: React.FC<{
  tokens: string[];
  ids?: number[];
  ins: number[];
  idIn?: number[];
  highlight?: number[]; // per-token glow 0..1
  size?: number;
}> = ({ tokens, ids, ins, idIn = [], highlight = [], size = 44 }) => (
  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
    {tokens.map((t, i) => {
      const a = ins[i] ?? 0;
      const c = TOKEN_COLORS[i % TOKEN_COLORS.length];
      const h = highlight[i] ?? 0;
      return (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: Math.min(1, a * 1.4), transform: `translateY(${(1 - Math.min(1, a)) * -40}px) scale(${(0.6 + 0.4 * Math.min(1, a)) * (1 + 0.12 * h)})` }}>
          <div
            style={{
              padding: "10px 16px",
              borderRadius: 14,
              backgroundColor: `${c}33`,
              border: `4px solid ${c}`,
              boxShadow: h > 0 ? `0 0 ${28 * h}px ${c}` : undefined,
              fontFamily: FONT_CODE,
              fontWeight: 700,
              fontSize: size,
              color: "white",
              whiteSpace: "pre",
            }}
          >
            {t.replace(/ /g, "·")}
          </div>
          {ids && (idIn[i] ?? 0) > 0 ? (
            <div style={{ fontFamily: FONT_CODE, fontWeight: 700, fontSize: size * 0.62, color: c, opacity: Math.min(1, (idIn[i] ?? 0) * 1.4) }}>{ids[i]}</div>
          ) : null}
        </div>
      );
    })}
  </div>
);

/** Horizontal probability bars. */
export const ProbabilityBars: React.FC<{ labels: string[]; values: number[]; ins: number[]; max?: number; format?: (v: number, i: number) => string; highlight?: number }> = ({
  labels,
  values,
  ins,
  max = 1,
  format = (v) => `${Math.round(v * 100)} %`,
  highlight = 0,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    {labels.map((l, i) => {
      const a = ins[i] ?? 0;
      const hi = i === highlight;
      return (
        <div key={l} style={{ display: "flex", alignItems: "center", gap: 16, opacity: Math.min(1, a * 1.4) }}>
          <span style={{ width: 120, textAlign: "right", fontFamily: FONT_UI, fontWeight: 900, fontSize: 38, color: hi ? COLORS.yellow : "white" }}>{l}</span>
          <div style={{ flex: 1, height: 44, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
            <div style={{ width: `${(values[i] / max) * 100 * Math.min(1, a)}%`, height: "100%", borderRadius: 14, backgroundColor: hi ? COLORS.yellow : COLORS.blue, transition: "none" }} />
          </div>
          <span style={{ width: 130, fontFamily: FONT_CODE, fontWeight: 700, fontSize: 36, color: hi ? COLORS.yellow : "#c9d1d9" }}>{format(values[i], i)}</span>
        </div>
      );
    })}
  </div>
);
