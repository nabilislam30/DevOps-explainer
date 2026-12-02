import React from "react";
import { useCurrentFrame } from "remotion";
import { usePalette } from "../palettes";
import { DISPLAY } from "../theme";
import { fadeInOut, rise } from "./anim";

// Centred caption that fades/slides in at `from` and out at `to` (scene-local frames).
export const Caption: React.FC<{
  from: number;
  to: number;
  top: number;
  size?: number;
  weight?: number;
  color?: string;
  children: React.ReactNode;
}> = ({ from, to, top, size = 56, weight = 500, color, children }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily: DISPLAY,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.2,
        color: color ?? p.ink,
        opacity: fadeInOut(frame, from, to),
        translate: rise(frame, from, 24),
      }}
    >
      {children}
    </div>
  );
};
