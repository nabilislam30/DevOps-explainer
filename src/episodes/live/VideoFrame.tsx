import React from "react";
import { usePalette, withAlpha } from "../../palettes";
import { MONO } from "../../theme";

// Stylised portrait of Yusuf (kufi cap, beard, hoodie), with optional LIVE badge and quality label.
export const YusufFrame: React.FC<{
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

// The live match as it appears in the stream: a generic football pitch (no teams, kits or logos).
// `ball` 0 → 1 moves the ball from midfield into the goal on the right; `scored` flashes the net.
export const VideoFrame: React.FC<{
  w: number;
  h: number;
  live?: boolean;
  label?: string;
  labelColor?: string;
  blur?: number;
  ball?: number;
  scored?: number;
  style?: React.CSSProperties;
}> = ({ w, h, live, label, labelColor, blur = 0, ball = 0.15, scored = 0, style }) => {
  const p = usePalette();
  const line = "rgba(255,255,255,0.7)";
  const lw = Math.max(1.5, h * 0.012);
  const bx = w * (0.52 + 0.43 * ball);
  const by = h * (0.62 - 0.12 * ball);
  const players = [
    [0.3, 0.35, 0],
    [0.38, 0.7, 1],
    [0.55, 0.3, 0],
    [0.62, 0.72, 1],
    [0.74, 0.42, 1],
    [0.8, 0.6, 0],
    [0.9, 0.5, 1],
  ];
  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        borderRadius: Math.max(8, h * 0.07),
        overflow: "hidden",
        background: "repeating-linear-gradient(90deg, #1F7A45 0px, #1F7A45 " + w / 10 + "px, #238A4E " + w / 10 + "px, #238A4E " + w / 5 + "px)",
        ...style,
      }}
    >
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, filter: blur ? `blur(${blur}px)` : undefined }}>
        <rect x={w * 0.04} y={h * 0.08} width={w * 0.92} height={h * 0.84} fill="none" stroke={line} strokeWidth={lw} />
        <line x1={w / 2} y1={h * 0.08} x2={w / 2} y2={h * 0.92} stroke={line} strokeWidth={lw} />
        <circle cx={w / 2} cy={h / 2} r={h * 0.15} fill="none" stroke={line} strokeWidth={lw} />
        <rect x={w * 0.84} y={h * 0.28} width={w * 0.12} height={h * 0.44} fill="none" stroke={line} strokeWidth={lw} />
        <rect x={w * 0.04} y={h * 0.28} width={w * 0.12} height={h * 0.44} fill="none" stroke={line} strokeWidth={lw} />
        <rect x={w * 0.96} y={h * 0.4} width={w * 0.025} height={h * 0.2} fill={`rgba(255,255,255,${0.35 + 0.5 * scored})`} stroke={line} strokeWidth={lw} />
        {players.map(([x, y, t], i) => (
          <circle key={i} cx={w * x} cy={h * y} r={h * 0.035} fill={t ? "#F6F8FB" : "#1A1A2E"} stroke="rgba(0,0,0,0.35)" strokeWidth={lw * 0.6} />
        ))}
        <circle cx={bx} cy={by} r={h * 0.028} fill="#FFFFFF" stroke="#111" strokeWidth={lw * 0.5} />
      </svg>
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

// A phone held upright, with the live match playing at the top of the screen.
export const Phone: React.FC<{ w: number; ball?: number; scored?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({
  w,
  ball,
  scored,
  children,
  style,
}) => {
  const p = usePalette();
  const h = w * 2;
  const pad = w * 0.05;
  const vw = w - pad * 2;
  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: h,
        borderRadius: w * 0.14,
        backgroundColor: "#0B0B12",
        border: `${Math.max(4, w * 0.025)}px solid #2A2A38`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        overflow: "hidden",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div style={{ position: "absolute", left: pad, top: w * 0.2 }}>
        <VideoFrame w={vw} h={vw * 0.5625} live ball={ball} scored={scored} />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: pad,
            top: w * 0.2 + vw * 0.5625 + w * 0.08 + i * w * 0.11,
            width: vw * (0.9 - (i % 2) * 0.3),
            height: w * 0.05,
            borderRadius: w * 0.025,
            backgroundColor: withAlpha(p.muted, 0.25),
          }}
        />
      ))}
      {children}
    </div>
  );
};
