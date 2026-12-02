import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BRAND } from "../brand";
import { usePalette, withAlpha } from "../palettes";
import { DISPLAY, MONO } from "../theme";
import { CL, appear, fadeIn, pop } from "./anim";
import { Sfx } from "./EpisodeShell";

// End card: headshot + handle, a cursor glides in and clicks the name → "Following ✓".
const ENTER = 16;
const ARRIVE = 46;
const CLICK = 58;
const FLIP = CLICK + 3;
const TARGET = { x: 560, y: 1012 }; // tip of the cursor lands on the handle
const START = { x: 960, y: 1660 };

const Cursor: React.FC<{ press: number }> = ({ press }) => (
  <svg width={64} height={84} viewBox="0 0 40 54" style={{ scale: String(1 - 0.18 * press), transformOrigin: "0 0" }}>
    <path
      d="M2,2 L2,44 L12,34.5 L19.5,51 L27,47.5 L19.5,31.5 L33,31.5 Z"
      fill="#FFFFFF"
      stroke="#0A0A0F"
      strokeWidth={3}
      strokeLinejoin="round"
    />
  </svg>
);

export const FollowCard: React.FC<{ accent?: string; heading?: string; tagline?: string }> = ({
  accent,
  heading = "FOLLOW FOR MORE CASE FILES",
  tagline = BRAND.tagline,
}) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const a = accent ?? p.accent;

  // cursor path: curved glide from bottom-right to the handle, then a small drift after the click
  const t = interpolate(frame, [ENTER, ARRIVE], [0, 1], { ...CL, easing: Easing.bezier(0.33, 0, 0.15, 1) });
  const ctrl = { x: 980, y: 1180 };
  const bx = (1 - t) ** 2 * START.x + 2 * (1 - t) * t * ctrl.x + t ** 2 * TARGET.x;
  const by = (1 - t) ** 2 * START.y + 2 * (1 - t) * t * ctrl.y + t ** 2 * TARGET.y;
  const drift = interpolate(frame, [CLICK + 14, 105], [0, 1], { ...CL, easing: Easing.bezier(0.33, 0, 0.2, 1) });
  const cx = bx + drift * 70;
  const cy = by + drift * 120;
  const press = interpolate(frame, [CLICK - 2, CLICK, CLICK + 4], [0, 1, 0], CL);

  const hover = interpolate(frame, [ARRIVE - 6, ARRIVE + 4], [0, 1], CL);
  const followed = frame >= FLIP;
  const ripple = interpolate(frame, [CLICK, CLICK + 20], [0, 1], CL);
  const burst = interpolate(frame, [FLIP, FLIP + 26], [0, 1], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 455,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 6,
          color: a,
          opacity: fadeIn(frame, 4),
        }}
      >
        {heading}
      </div>

      {/* card */}
      <div
        style={{
          position: "absolute",
          top: 540,
          left: 130,
          right: 130,
          height: 800,
          borderRadius: 56,
          backgroundColor: withAlpha(p.panel, 0.88),
          border: `3px solid ${p.line}`,
          boxShadow: `0 40px 120px rgba(0,0,0,0.55), 0 0 80px ${withAlpha(a, 0.18)}`,
          scale: String(0.9 + 0.1 * pop(frame, 0, 16)),
          opacity: fadeIn(frame, 0, 8),
        }}
      />

      {/* headshot with rotating gradient ring */}
      <div
        style={{
          position: "absolute",
          top: 600,
          left: 540 - 175,
          width: 350,
          height: 350,
          borderRadius: "50%",
          background: `conic-gradient(from ${frame * 4}deg, ${a}, ${p.series[2]}, ${p.series[1]}, ${a})`,
          boxShadow: `0 0 60px ${withAlpha(a, 0.45)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(pop(frame, 4, 16)),
        }}
      >
        <div
          style={{
            width: 326,
            height: 326,
            borderRadius: "50%",
            backgroundColor: p.panel,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Img
            src={staticFile(BRAND.headshot)}
            style={{ width: 306, height: 306, borderRadius: "50%", objectFit: "cover" }}
          />
        </div>
      </div>

      {/* handle (the click target) */}
      <div
        style={{
          position: "absolute",
          top: 968,
          width: "100%",
          textAlign: "center",
          ...appear(frame, 10, 24),
        }}
      >
        <span
          style={{
            position: "relative",
            display: "inline-block",
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 90,
            letterSpacing: -1,
            color: hover > 0.5 ? a : p.ink,
            scale: String(1 + 0.04 * hover - 0.03 * press),
          }}
        >
          @{BRAND.handle}
          <span
            style={{
              position: "absolute",
              left: 0,
              bottom: -4,
              height: 7,
              borderRadius: 4,
              width: `${hover * 100}%`,
              backgroundColor: a,
            }}
          />
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1090,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontSize: 40,
          color: p.muted,
          ...appear(frame, 14, 20),
        }}
      >
        {tagline}
      </div>

      {/* follow button */}
      <div style={{ position: "absolute", top: 1180, width: "100%", display: "flex", justifyContent: "center" }}>
        <div
          style={{
            width: 400,
            height: 104,
            borderRadius: 52,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 46,
            color: followed ? p.ink : "#FFFFFF",
            backgroundColor: followed ? p.panel2 : a,
            border: `4px solid ${followed ? p.safe : a}`,
            boxShadow: followed ? `0 0 40px ${withAlpha(p.safe, 0.35)}` : `0 0 40px ${withAlpha(a, 0.5)}`,
            scale: String(pop(frame, 18, 14) * (followed ? 1 + 0.08 * (1 - burst) : 1)),
          }}
        >
          {followed ? (
            <>
              Following <span style={{ color: p.safe }}>✓</span>
            </>
          ) : (
            "Follow"
          )}
        </div>
      </div>

      {/* click ripple + particle burst */}
      <div
        style={{
          position: "absolute",
          left: TARGET.x - 20 - 90 * ripple,
          top: TARGET.y - 20 - 90 * ripple,
          width: 40 + 180 * ripple,
          height: 40 + 180 * ripple,
          borderRadius: "50%",
          border: `5px solid ${a}`,
          opacity: frame >= CLICK ? 1 - ripple : 0,
        }}
      />
      {Array.from({ length: 18 }, (_, i) => {
        const ang = (i / 18) * Math.PI * 2;
        const dist = 60 + 190 * burst * (0.7 + 0.3 * ((i * 7) % 5) / 4);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: TARGET.x + Math.cos(ang) * dist - 9,
              top: TARGET.y + Math.sin(ang) * dist - 9,
              width: 18,
              height: 18,
              borderRadius: i % 3 === 0 ? 4 : 9,
              rotate: `${burst * 180}deg`,
              backgroundColor: [a, p.series[1], p.safe, p.warn, p.series[2]][i % 5],
              opacity: frame >= FLIP ? 1 - burst : 0,
            }}
          />
        );
      })}

      {/* cursor */}
      <div style={{ position: "absolute", left: cx, top: cy, opacity: fadeIn(frame, ENTER, 6), filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))" }}>
        <Cursor press={press} />
      </div>

      <Sfx at={2} src="whoosh" volume={0.35} />
      <Sfx at={CLICK - 1} src="click" volume={0.9} dur={10} />
      <Sfx at={FLIP} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
