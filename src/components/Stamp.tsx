import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { usePalette } from "../palettes";
import { MONO } from "../theme";

// Rubber-stamp slam: scales down from 2.4x with a quick fade-in.
export const Stamp: React.FC<{
  at: number;
  color: string;
  rotate?: number;
  fontSize?: number;
  children: React.ReactNode;
}> = ({ at, color, rotate = -8, fontSize = 120, children }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div
      style={{
        display: "inline-block",
        padding: "18px 40px",
        border: `10px solid ${color}`,
        borderRadius: 24,
        color,
        fontFamily: MONO,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.0,
        letterSpacing: 4,
        textAlign: "center",
        backgroundColor: p.stampBg,
        rotate: `${rotate}deg`,
        opacity: interpolate(frame, [at, at + 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        scale: String(
          interpolate(frame, [at, at + 8], [2.4, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.5, 0, 0.75, 0),
          }),
        ),
      }}
    >
      {children}
    </div>
  );
};

// Small camera shake after an impact
export const shakeAt = (frame: number, at: number, strength = 14) => {
  const t = frame - at - 8;
  if (t < 0 || t > 10) return "0px 0px";
  const decay = 1 - t / 10;
  return `${Math.sin(t * 3.1) * strength * decay}px ${Math.cos(t * 2.3) * strength * decay}px`;
};
