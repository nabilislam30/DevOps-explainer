import React from "react";
import { usePalette, withAlpha } from "../../palettes";
import { MONO } from "../../theme";

// Stylised video frame of Yusuf (kufi cap, beard, hoodie), with optional LIVE badge and quality label.
export const VideoFrame: React.FC<{
  w: number;
  h: number;
  live?: boolean;
  label?: string;
  labelColor?: string;
  blur?: number;
  style?: React.CSSProperties;
}> = ({ w, h, live, label, labelColor, blur = 0, style }) => {
  const p = usePalette();
  const head = h * 0.3;
  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        borderRadius: Math.max(8, h * 0.07),
        overflow: "hidden",
        background: `linear-gradient(135deg, ${withAlpha(p.series[2], 0.55)}, ${withAlpha(p.accent, 0.45)})`,
        ...style,
      }}
    >
      <div style={{ position: "absolute", inset: 0, filter: blur ? `blur(${blur}px)` : undefined }}>
        {/* window light */}
        <div style={{ position: "absolute", right: w * 0.08, top: h * 0.12, width: w * 0.18, height: h * 0.4, borderRadius: h * 0.03, backgroundColor: withAlpha("#FFFFFF", 0.12) }} />
        {/* hoodie */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - h * 0.42,
            bottom: -h * 0.12,
            width: h * 0.84,
            height: h * 0.5,
            borderRadius: `${h * 0.42}px ${h * 0.42}px 0 0`,
            backgroundColor: p.series[1],
          }}
        />
        {/* head */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - head / 2,
            top: h * 0.2,
            width: head,
            height: head * 1.1,
            borderRadius: "48%",
            backgroundColor: "#F3C9A6",
          }}
        />
        {/* hair at the sides */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - head * 0.52,
            top: h * 0.2 + head * 0.14,
            width: head * 1.04,
            height: head * 0.22,
            borderRadius: head * 0.08,
            backgroundColor: "#2A1B22",
          }}
        />
        {/* kufi (prayer cap) */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - head * 0.54,
            top: h * 0.2 - head * 0.12,
            width: head * 1.08,
            height: head * 0.42,
            borderRadius: `${head * 0.54}px ${head * 0.54}px ${head * 0.06}px ${head * 0.06}px`,
            backgroundColor: "#F4F1EA",
            backgroundImage: `repeating-linear-gradient(90deg, transparent 0 ${head * 0.09}px, rgba(0,0,0,0.07) ${head * 0.09}px ${head * 0.12}px)`,
            borderBottom: `${Math.max(2, head * 0.05)}px solid #DCD6C8`,
          }}
        />
        {/* beard */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - head * 0.47,
            top: h * 0.2 + head * 0.66,
            width: head * 0.94,
            height: head * 0.46,
            borderRadius: `${head * 0.1}px ${head * 0.1}px ${head * 0.47}px ${head * 0.47}px`,
            backgroundColor: "#2A1B22",
          }}
        />
        {/* mouth gap in the beard */}
        <div
          style={{
            position: "absolute",
            left: w / 2 - head * 0.16,
            top: h * 0.2 + head * 0.78,
            width: head * 0.32,
            height: head * 0.1,
            borderRadius: head * 0.05,
            backgroundColor: "#F3C9A6",
          }}
        />
      </div>
      {live ? (
        <div
          style={{
            position: "absolute",
            left: h * 0.06,
            top: h * 0.06,
            padding: `${h * 0.015}px ${h * 0.04}px`,
            borderRadius: h * 0.025,
            backgroundColor: p.accent,
            color: "#FFFFFF",
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: Math.max(12, h * 0.07),
            letterSpacing: 2,
          }}
        >
          ● LIVE
        </div>
      ) : null}
      {label ? (
        <div
          style={{
            position: "absolute",
            right: h * 0.05,
            bottom: h * 0.05,
            padding: `${h * 0.012}px ${h * 0.035}px`,
            borderRadius: h * 0.025,
            backgroundColor: p.stampBg,
            border: `2px solid ${labelColor ?? p.ink}`,
            color: labelColor ?? p.ink,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: Math.max(12, h * 0.065),
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};

export const Heart: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 21 C5 15 2 12 2 8 C2 5 4.5 3 7 3 C9 3 11 4.5 12 6 C13 4.5 15 3 17 3 C19.5 3 22 5 22 8 C22 12 19 15 12 21 Z" fill={color} />
  </svg>
);
