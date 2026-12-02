import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { CODE, K, ROUND, snap } from "./style";

export const SceneTitle: React.FC<{ step: string; label: string; color: string; children: React.ReactNode }> = ({
  step,
  label,
  color,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = snap(frame, fps, 2);
  return (
    <div style={{ position: "absolute", left: 120, top: 70, opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * -60}px 0px` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            padding: "6px 16px",
            borderRadius: 14,
            backgroundColor: color,
            color: K.bg,
            fontFamily: CODE,
            fontWeight: 800,
            fontSize: 28,
          }}
        >
          {step}
        </div>
        <div style={{ fontFamily: CODE, fontWeight: 700, fontSize: 28, letterSpacing: 4, color }}>{label}</div>
      </div>
      <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 76, lineHeight: 1.1, color: K.ink, marginTop: 10 }}>{children}</div>
      <Sfx at={2} src="whoosh" volume={0.3} />
    </div>
  );
};

export const Caption: React.FC<{ from: number; to: number; top?: number; children: React.ReactNode }> = ({
  from,
  to,
  top = 968,
  children,
}) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [from, from + 10, to - 10, to], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 160,
        right: 160,
        textAlign: "center",
        fontFamily: ROUND,
        fontWeight: 800,
        fontSize: 46,
        color: K.ink,
        opacity: op,
        translate: `0px ${(1 - op) * 16}px`,
      }}
    >
      {children}
    </div>
  );
};

// Label under a character
export const Tag: React.FC<{ x: number; y: number; color?: string; children: React.ReactNode; show: number }> = ({
  x,
  y,
  color = K.ink,
  children,
  show,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - 220,
      top: y,
      width: 440,
      textAlign: "center",
      fontFamily: ROUND,
      fontWeight: 800,
      fontSize: 40,
      color,
      opacity: Math.min(1, show),
      scale: String(0.6 + 0.4 * show),
    }}
  >
    {children}
  </div>
);
