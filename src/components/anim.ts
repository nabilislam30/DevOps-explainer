import { Easing, interpolate } from "remotion";

// Small helpers for diagram elements. Headline text stays inline (Studio-editable).
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const BACK = Easing.bezier(0.34, 1.56, 0.64, 1);

export const fadeIn = (f: number, at: number, d = 10) => interpolate(f, [at, at + d], [0, 1], CL);
export const fadeInOut = (f: number, from: number, to: number, d = 10) =>
  interpolate(f, [from, from + d, to - d, to], [0, 1, 1, 0], CL);
export const rise = (f: number, at: number, px = 30) =>
  `0px ${interpolate(f, [at, at + 16], [px, 0], { ...CL, easing: EASE_OUT })}px`;
export const pop = (f: number, at: number, d = 14) =>
  interpolate(f, [at, at + d], [0, 1], { ...CL, easing: BACK });
export const appear = (f: number, at: number, px = 30) => ({
  opacity: fadeIn(f, at),
  translate: rise(f, at, px),
});
