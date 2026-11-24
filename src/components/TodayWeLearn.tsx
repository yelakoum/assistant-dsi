import React from "react";
import { COLORS, FONT_UI } from "../theme";
import { KineticWord } from "../videos/entropy/Visuals";

/** Standard intro block: "AUJOURD'HUI, ON APPREND :" then the topic dropping in letter by letter. */
export const TodayWeLearn: React.FC<{
  frame: number;
  introIn: number;
  topicAt: number;
  topic: string;
  size?: number;
}> = ({ frame, introIn, topicAt, topic, size = 110 }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
    <div
      style={{
        fontFamily: FONT_UI,
        fontWeight: 900,
        fontSize: 40,
        color: "#c9d1d9",
        opacity: Math.min(1, introIn * 1.4),
        transform: `scale(${0.6 + 0.4 * Math.min(1, introIn)})`,
      }}
    >
      AUJOURD'HUI, ON APPREND :
    </div>
    {frame >= topicAt - 2 ? (
      <KineticWord text={topic} at={topicAt} stagger={4} size={size} color={COLORS.yellow} />
    ) : (
      <div style={{ height: size * 1.25 }} />
    )}
  </div>
);
