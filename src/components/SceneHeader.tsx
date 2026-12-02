import React from "react";
import { useCurrentFrame } from "remotion";
import { C, DISPLAY, MONO } from "../theme";
import { appear, fadeIn } from "./anim";

// Mono label + big title (+ optional sub-label), top-left of the frame.
export const SceneHeader: React.FC<{
  label: string;
  color: string;
  title: React.ReactNode;
  sub?: string;
}> = ({ label, color, title, sub }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 220,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color,
          opacity: fadeIn(frame, 0),
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          top: 262,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 104,
          lineHeight: 1.05,
          color: C.ink,
          ...appear(frame, 4, 20),
        }}
      >
        {title}
      </div>
      {sub ? (
        <div
          style={{
            position: "absolute",
            top: 392,
            left: 80,
            fontFamily: MONO,
            fontSize: 34,
            letterSpacing: 3,
            color: C.muted,
            opacity: fadeIn(frame, 12),
          }}
        >
          {sub}
        </div>
      ) : null}
    </>
  );
};
