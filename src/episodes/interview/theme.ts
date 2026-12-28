// Interview Questions series: shared look. Cool graphite room, cyan key light, signal red for failure, mint for
// healthy. No yellow, gold or pink anywhere (house rule). Fonts come from the house theme (bundled, offline).
import { Easing, interpolate } from "remotion";
import { DISPLAY, MONO } from "../../theme";

export { DISPLAY, MONO };

export const IQ = {
  bg: "#04060A",
  wall: "#0A0F17",
  wall2: "#111926",
  desk: "#18212E",
  deskEdge: "#2A3647",
  ink: "#EEF3F8",
  dim: "#7C899B",
  faint: "#3A4658",
  cyan: "#56D9EC",
  cyanDeep: "#1A7F96",
  red: "#FF4B55",
  redDeep: "#8E1C26",
  green: "#3BE08F",
  steel: "#AEB9C7",
  violet: "#8C7CFF",
  k8s: "#326CE5", // Kubernetes logo blue: logo and its glow only
} as const;

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);
export const INOUT = Easing.inOut(Easing.cubic);
export const BACK = Easing.out(Easing.back(1.7));
export const r01 = (f: number, a: number, b: number, e: (t: number) => number = EASE) =>
  b <= a ? (f >= a ? 1 : 0) : interpolate(f, [a, b], [0, 1], { ...CL, easing: e });
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
