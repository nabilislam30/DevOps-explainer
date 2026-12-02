import { loadFont } from "@remotion/fonts";
import { spring, staticFile } from "remotion";

export const ROUND = "Nunito";
export const CODE = "JetBrains Mono";
loadFont({ family: ROUND, url: staticFile("fonts/Nunito.woff2"), weight: "200 1000" });
loadFont({ family: CODE, url: staticFile("fonts/JetBrainsMono.woff2"), weight: "100 800" });

// Flat-vector space palette
export const K = {
  bg: "#0B1021",
  panel: "#141B38",
  panel2: "#1C2550",
  line: "#2A3566",
  ink: "#F4F6FF",
  muted: "#8C95B8",
  cyan: "#3BE3FF",
  cyanDark: "#12A9CC",
  coral: "#FF4D4D",
  violet: "#9D4EDD",
  emerald: "#00E676",
  yellow: "#FFC93C",
  aws: "#FF9900",
  gcp: "#4C8DF6",
  azure: "#2A9DF4",
};

// Snappy spring used for every entrance (damping 12, stiffness 180)
export const SNAP = { damping: 12, stiffness: 180 } as const;
export const snap = (frame: number, fps: number, delay: number) =>
  spring({ frame: frame - delay, fps, config: SNAP });

export const alpha = (hex: string, a: number) =>
  hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");

// cubic bezier point
export type P = { x: number; y: number };
export const bez = (t: number, a: P, b: P, c: P, d: P): P => {
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
  };
};
export const bezPath = (a: P, b: P, c: P, d: P) => `M${a.x},${a.y} C${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`;
