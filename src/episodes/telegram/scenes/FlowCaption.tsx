import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { DISPLAY } from "../../../theme";

// Caption that fades/slides in at `from` and out at `to`.
export const FlowCaption: React.FC<{
  from: number;
  to: number;
  top: number;
  size?: number;
  color?: string;
  children: React.ReactNode;
}> = ({ from, to, top, size = 54, color = "#F2F5F9", children }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily: DISPLAY,
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.2,
        color,
        opacity: interpolate(frame, [from, from + 10, to - 8, to], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: `0px ${interpolate(frame, [from, from + 14], [24, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })}px`,
      }}
    >
      {children}
    </div>
  );
};
