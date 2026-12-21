import React from "react";
import { interpolate, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { BACK, CL, EASE_OUT } from "../../components/anim";

// Blended look for the Terraform series: a 1950s newspaper comic strip and a 1980s computer manual.
// Fonts in public/fonts (SIL Open Font License, from npm @fontsource/*).
export const SFX = "Bangers"; // comic sound effects
export const LETTER = "Patrick Hand"; // hand lettering in balloons and caption boxes
export const HEAD = "Anton"; // newspaper headline
export const PLEX = "IBM Plex Sans"; // manual body
export const MONO = "IBM Plex Mono"; // terminal
loadFont({ family: SFX, url: staticFile("fonts/Bangers.woff2"), weight: "400" });
loadFont({ family: LETTER, url: staticFile("fonts/PatrickHand.woff2"), weight: "400" });
loadFont({ family: HEAD, url: staticFile("fonts/Anton.woff2"), weight: "400" });
loadFont({ family: PLEX, url: staticFile("fonts/PlexSans-400.woff2"), weight: "400" });
loadFont({ family: PLEX, url: staticFile("fonts/PlexSans-600.woff2"), weight: "600" });
loadFont({ family: PLEX, url: staticFile("fonts/PlexSans-700.woff2"), weight: "700" });
loadFont({ family: MONO, url: staticFile("fonts/PlexMono-Medium.woff2"), weight: "500" });
loadFont({ family: MONO, url: staticFile("fonts/PlexMono-Bold.woff2"), weight: "700" });

// Palette: newsprint, ink, steel blue and brick red. No yellow, gold or pink.
export const C = {
  paper: "#EFEAE0",
  paperDark: "#E2DBCD",
  ink: "#15161A",
  white: "#FBF9F4",
  blue: "#2F5E8E",
  blueMid: "#5F88B3",
  blueLight: "#A9C2DA",
  red: "#C8382B",
  redDark: "#8E2219",
  skin: "#D29A70",
  skinShade: "#A9724C",
  navy: "#1C2F4F",
  grid: "#C7D2DE",
  beige: "#D8D0C0",
  beigeDark: "#B4AA96",
  term: "#0E1B2C",
  termText: "#E7E3D9",
  termDim: "#8796AA",
  termGreen: "#71D095",
  termRed: "#F2695C",
  caption: "#D6E2EC",
  green: "#2F8F5E",
};

export const ease = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], { ...CL, easing: EASE_OUT });
export const popIn = (f: number, at: number, d = 12) => interpolate(f, [at, at + d], [0, 1], { ...CL, easing: BACK });

// Keyframed camera: [frame, focusX, focusY, scale]
export type Key = [number, number, number, number];
export const camera = (f: number, keys: Key[], w = 1080, h = 1920): React.CSSProperties => {
  const fr = keys.map((k) => k[0]);
  const opt = { ...CL, easing: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2 };
  const x = interpolate(f, fr, keys.map((k) => k[1]), opt);
  const y = interpolate(f, fr, keys.map((k) => k[2]), opt);
  const s = interpolate(f, fr, keys.map((k) => k[3]), opt);
  return { transformOrigin: "0 0", transform: `translate(${w / 2 - x * s}px, ${h / 2 - y * s}px) scale(${s})` };
};

// Halftone dot pattern + paper grain, defined once per SVG (ids are prefixed)
export const Defs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <pattern id={`${id}-dots`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
      <circle cx="6" cy="6" r="2.6" fill={C.ink} />
    </pattern>
    <pattern id={`${id}-dotsBig`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
      <circle cx="8" cy="8" r="4.2" fill={C.ink} />
    </pattern>
    <pattern id={`${id}-dotsRed`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
      <circle cx="6" cy="6" r="3" fill={C.red} />
    </pattern>
    <pattern id={`${id}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="10" stroke={C.ink} strokeWidth="2.4" />
    </pattern>
    <filter id={`${id}-grain`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
      <feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.07  0 0 0 0 0.06  0 0 0 0.10 0" />
    </filter>
  </defs>
);

// Hand-lettered speech balloon with a tail. (x, y) = top-left of the balloon.
export const Balloon: React.FC<{
  f: number;
  at: number;
  x: number;
  y: number;
  w: number;
  lines: string[];
  tail: [number, number]; // tail tip, relative to balloon top-left
  size?: number;
  shout?: boolean;
}> = ({ f, at, x, y, w, lines, tail, size = 46, shout }) => {
  const s = popIn(f, at, 12);
  const lh = size * 1.08;
  const h = lines.length * lh + 52;
  const cx = w / 2;
  const baseX = Math.max(60, Math.min(w - 60, tail[0]));
  const baseY = tail[1] > h / 2 ? h - 6 : 6;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `scale(${s})`,
        transformOrigin: `${tail[0]}px ${tail[1]}px`,
        opacity: s > 0.01 ? 1 : 0,
      }}
    >
      <svg width={w} height={h} style={{ position: "absolute", overflow: "visible" }}>
        <path
          d={`M${baseX - 26},${baseY} L${tail[0]},${tail[1]} L${baseX + 18},${baseY}`}
          fill={C.white}
          stroke={C.ink}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <rect x={0} y={0} width={w} height={h} rx={h / 2.2} fill={C.white} stroke={C.ink} strokeWidth={5} />
        <path d={`M${baseX - 22},${baseY + (baseY > 10 ? -4 : 4)} L${baseX + 14},${baseY + (baseY > 10 ? -4 : 4)}`} stroke={C.white} strokeWidth={8} />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: LETTER,
          fontSize: size,
          lineHeight: `${lh}px`,
          color: C.ink,
          letterSpacing: 1,
          textTransform: "uppercase",
          fontWeight: shout ? 700 : 400,
        }}
      >
        {lines.map((l) => (
          <div key={l} style={{ width: "100%", textAlign: "center", left: cx }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

// Rectangular caption box (narration), hand lettered
export const CaptionBox: React.FC<{
  f: number;
  at: number;
  x: number;
  y: number;
  w: number;
  lines: string[];
  size?: number;
  bg?: string;
}> = ({ f, at, x, y, w, lines, size = 40, bg = C.caption }) => {
  const p = ease(f, at, at + 10);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        padding: "14px 22px 16px",
        background: bg,
        border: `5px solid ${C.ink}`,
        boxShadow: `6px 6px 0 ${C.ink}`,
        fontFamily: LETTER,
        fontSize: size,
        lineHeight: 1.1,
        color: C.ink,
        textTransform: "uppercase",
        letterSpacing: 1,
        clipPath: `inset(0 ${(1 - p) * 100}% -20px 0)`,
      }}
    >
      {lines.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  );
};

// Comic sound-effect lettering
export const Boom: React.FC<{ f: number; at: number; x: number; y: number; text: string; size?: number; rot?: number }> = ({
  f,
  at,
  x,
  y,
  text,
  size = 170,
  rot = -8,
}) => {
  const s = popIn(f, at, 10);
  const shake = f > at && f < at + 16 ? Math.sin(f * 2.3) * 6 * (1 - (f - at) / 16) : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: x + shake,
        top: y,
        fontFamily: SFX,
        fontSize: size,
        color: C.red,
        letterSpacing: 4,
        WebkitTextStroke: `7px ${C.ink}`,
        paintOrder: "stroke fill",
        textShadow: `10px 10px 0 ${C.ink}`,
        transform: `rotate(${rot}deg) scale(${s})`,
        transformOrigin: "center",
        whiteSpace: "nowrap",
        opacity: s > 0.01 ? 1 : 0,
      }}
    >
      {text}
    </div>
  );
};

// The official Terraform symbol (Simple Icons geometry, from hashicorp.com/brand).
// Drawn with a round-joined stroke in the same colour so no corner is sharp or square.
const TF_BLOCKS = [
  "M8.72 4.23v7.575l6.561 3.787V8.018z",
  "M1.44 0v7.575l6.561 3.79V3.787z",
  "M8.72 12.635v7.575L15.28 24v-7.578z",
  "M22.56 4.227l-6.561 3.791v7.574l6.56-3.787z",
];
export const TerraformMark: React.FC<{ size: number; f?: number; at?: number; color?: string }> = ({ size, f, at, color = "#844FBA" }) => (
  <svg width={size} height={size} viewBox="-1 -1 26 26" role="img" aria-label="Terraform logo">
    {TF_BLOCKS.map((d, i) => {
      const s = f === undefined || at === undefined ? 1 : popIn(f, at + i * 5, 12);
      return (
        <path
          key={d}
          d={d}
          fill={color}
          stroke={color}
          strokeWidth={0.9}
          strokeLinejoin="round"
          style={{ scale: String(s), transformOrigin: "12px 12px", transformBox: "view-box" }}
        />
      );
    })}
  </svg>
);
