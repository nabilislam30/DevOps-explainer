import React from "react";
import { interpolate, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { CL, EASE_OUT, appear, fadeIn, pop } from "../../components/anim";
import { Palette } from "../../palettes";

// Look of the "Terraform Deep Dive" series, taken from the series draft document.
// Fonts are bundled in public/fonts (SIL Open Font License).
export const SANS = "Plus Jakarta Sans";
export const HAND = "Caveat";
loadFont({ family: SANS, url: staticFile("fonts/PlusJakartaSans.woff2"), weight: "200 800" });
loadFont({ family: HAND, url: staticFile("fonts/Caveat.woff2"), weight: "400 700" });

// Colours sampled from the document
export const T = {
  cream: "#F1ECE4",
  ink: "#16152B",
  body: "#4C495D",
  purple: "#6944DF",
  lavender: "#DDD4FA",
  pillInk: "#3D298B",
  paper: "#FAF8F4",
  sticky: "#FAE38B",
  navy: "#1B1935",
  navyCard: "#29274F",
  lilac: "#B8A6FE",
  // Official Terraform colour (HashiCorp brand)
  terraform: "#844FBA",
  red: "#E5484D",
  green: "#2F9E6E",
};

// Palette for the shared follow card, matching the dark season pages
export const TF_DARK: Palette = {
  name: "Terraform Navy",
  description: "Navy and lilac from the Terraform Deep Dive document.",
  bestFor: "Terraform Deep Dive",
  mode: "dark",
  bg: T.navy,
  panel: T.navyCard,
  panel2: "#34315E",
  panel3: "#232045",
  line: "#3A3768",
  ink: T.cream,
  muted: "#A9A3C4",
  accent: T.lilac,
  accentInk: T.navy,
  containerFill: T.navyCard,
  safe: "#7FE0B0",
  warn: T.sticky,
  danger: "#FF6B7A",
  series: [T.lilac, T.terraform, T.purple, T.lavender, "#8FB8FF", "#7FE0B0"],
  glow: 0.3,
  vignette: "rgba(0,0,0,0.35)",
  stampBg: T.navy,
};

// The official Terraform symbol (four blocks), unaltered. Path from Simple Icons
// (source: hashicorp.com/brand). Each block can pop in on its own.
const TF_BLOCKS = [
  "M8.72 4.23v7.575l6.561 3.787V8.018z",
  "M1.44 0v7.575l6.561 3.79V3.787z",
  "M8.72 12.635v7.575L15.28 24v-7.578z",
  "M22.56 4.227l-6.561 3.791v7.574l6.56-3.787z",
];
export const TerraformMark: React.FC<{ size: number; frame?: number; at?: number; color?: string }> = ({
  size,
  frame,
  at,
  color = T.terraform,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Terraform logo">
    {TF_BLOCKS.map((d, i) => {
      const s = frame === undefined || at === undefined ? 1 : pop(frame, at + i * 6, 14);
      return (
        <path
          key={d}
          d={d}
          fill={color}
          style={{ scale: String(s), opacity: Math.min(1, s * 1.5), transformOrigin: "12px 12px", transformBox: "view-box" }}
        />
      );
    })}
  </svg>
);

// Letter-spaced section label, e.g. "SEASON 1 OF 4"
export const Label: React.FC<{ children: React.ReactNode; color: string; style?: React.CSSProperties }> = ({
  children,
  color,
  style,
}) => (
  <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 7, color, ...style }}>{children}</div>
);

// Handwritten pill, e.g. "clips 1–3"
export const Pill: React.FC<{ children: React.ReactNode; bg: string; color: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  bg,
  color,
  size = 58,
  style,
}) => (
  <span
    style={{
      display: "inline-block",
      padding: "2px 30px 8px",
      borderRadius: 22,
      backgroundColor: bg,
      color,
      fontFamily: HAND,
      fontWeight: 600,
      fontSize: size,
      lineHeight: 1.15,
      ...style,
    }}
  >
    {children}
  </span>
);

// Yellow sticky note with a strip of tape, as in the document
export const Sticky: React.FC<{
  frame: number;
  at: number;
  top: number;
  children: React.ReactNode;
  tilt?: number;
  size?: number;
}> = ({ frame, at, top, children, tilt = -2, size = 66 }) => {
  const s = interpolate(frame, [at, at + 14], [0.86, 1], { ...CL, easing: EASE_OUT });
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 90,
        right: 90,
        rotate: `${tilt}deg`,
        scale: String(s),
        opacity: fadeIn(frame, at, 8),
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -22,
          left: "50%",
          width: 190,
          height: 46,
          marginLeft: -95,
          backgroundColor: "rgba(201, 188, 245, 0.85)",
          borderRadius: 4,
          rotate: `${-tilt * 0.6}deg`,
        }}
      />
      <div
        style={{
          backgroundColor: T.sticky,
          padding: "46px 52px 50px",
          borderRadius: 6,
          boxShadow: "0 24px 50px rgba(20, 16, 40, 0.28)",
          fontFamily: HAND,
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1.12,
          color: "#2B2366",
        }}
      >
        {children}
      </div>
    </div>
  );
};

// Purple underline bar under headings
export const Bar: React.FC<{ color: string }> = ({ color }) => (
  <div style={{ width: 110, height: 10, borderRadius: 5, backgroundColor: color }} />
);

// "NI  Nabil Islam" signature from the document footer
export const Signature: React.FC<{ frame: number; at: number; dark?: boolean }> = ({ frame, at, dark }) => (
  <div style={{ position: "absolute", left: 80, bottom: 90, display: "flex", alignItems: "center", gap: 20, ...appear(frame, at, 16) }}>
    <div
      style={{
        width: 70,
        height: 70,
        borderRadius: "50%",
        backgroundColor: T.purple,
        color: "#FFFFFF",
        fontFamily: SANS,
        fontWeight: 700,
        fontSize: 28,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      NI
    </div>
    <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, color: dark ? T.cream : T.ink }}>Nabil Islam</div>
  </div>
);

// Header block of a season page: label, heading, underline + pill, one line of context
export const SeasonHeader: React.FC<{
  frame: number;
  season: number;
  title: React.ReactNode;
  clips: string;
  sub: string;
}> = ({ frame, season, title, clips, sub }) => (
  <div style={{ position: "absolute", top: 190, left: 80, right: 80, display: "flex", flexDirection: "column", gap: 18 }}>
    <div style={appear(frame, 4, 20)}>
      <Label color={T.lilac}>SEASON {season} OF 4</Label>
    </div>
    <div
      style={{
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: 116,
        lineHeight: 1.0,
        letterSpacing: -4,
        color: T.cream,
        ...appear(frame, 8, 30),
      }}
    >
      {title}
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 6, ...appear(frame, 16, 20) }}>
      <Bar color={T.lilac} />
      <Pill bg={T.lilac} color={T.navy} size={54}>
        {clips}
      </Pill>
    </div>
    <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: 40, lineHeight: 1.3, color: "#CFC9E3", marginTop: 6, ...appear(frame, 24, 20) }}>
      {sub}
    </div>
  </div>
);

// The clip titles of a season, as small numbered chips
export const ClipChips: React.FC<{ frame: number; at: number; top: number; clips: [string, string][] }> = ({
  frame,
  at,
  top,
  clips,
}) => (
  <div style={{ position: "absolute", top, left: 80, right: 80, display: "flex", flexWrap: "wrap", gap: 16 }}>
    {clips.map(([n, name], i) => (
      <div
        key={n}
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 14,
          padding: "12px 26px 14px",
          borderRadius: 20,
          backgroundColor: T.navyCard,
          scale: String(pop(frame, at + i * 5, 12)),
        }}
      >
        <span style={{ fontFamily: HAND, fontWeight: 600, fontSize: 40, color: T.lilac }}>{n}</span>
        <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 32, color: T.cream }}>{name}</span>
      </div>
    ))}
  </div>
);

// A terminal / editor window
export const Window: React.FC<{ title: string; top: number; height: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  title,
  top,
  height,
  children,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      top,
      left: 80,
      right: 80,
      height,
      borderRadius: 28,
      backgroundColor: "#100F22",
      border: "2px solid #34315E",
      boxShadow: "0 30px 70px rgba(0,0,0,0.35)",
      overflow: "hidden",
      ...style,
    }}
  >
    <div style={{ height: 64, display: "flex", alignItems: "center", gap: 12, padding: "0 26px", backgroundColor: "#1E1C3A" }}>
      {["#FF6B7A", "#F5C46B", "#7FE0B0"].map((c) => (
        <div key={c} style={{ width: 18, height: 18, borderRadius: "50%", backgroundColor: c }} />
      ))}
      <div style={{ marginLeft: 16, fontFamily: "JetBrains Mono", fontSize: 26, color: "#A9A3C4" }}>{title}</div>
    </div>
    <div style={{ padding: "26px 34px", fontFamily: "JetBrains Mono", fontSize: 31, lineHeight: 1.5, color: T.cream, whiteSpace: "pre" }}>
      {children}
    </div>
  </div>
);

// Reveal text one character at a time between two frames
export const typed = (text: string, frame: number, from: number, to: number) =>
  text.slice(0, Math.round(interpolate(frame, [from, to], [0, text.length], CL)));
