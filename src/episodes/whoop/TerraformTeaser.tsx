// End-of-episode teaser for the next series, Terraform Deep Dive. It matches the Terraform trailer's end card (navy
// glow, violet mark, cream TERRAFORM over a double red rule, red "Deep Dive", "Coming soon.") so the audience
// recognises it when the trailer drops. The only thing borrowed from this episode is the cyan/red glitch on the way in.
// The Terraform mark is the official logo, used nominatively, with the HashiCorp disclaimer.
import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { PLEX } from "../terraform-blend/look";
import { COL } from "../terraform-blend/world3d";
import { DISCLAIMER } from "../terraform-blend/trailerData";

// the trailer end card's own type and colours
const SANS = PLEX;
const T = { terraform: "#844FBA", red: COL.red, cream: COL.cream };

const CYAN = "#25F4EE";
const RED = "#FF2D3A";
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const TF_BLOCKS = [
  "M8.72 4.23v7.575l6.561 3.787V8.018z",
  "M1.44 0v7.575l6.561 3.79V3.787z",
  "M8.72 12.635v7.575L15.28 24v-7.578z",
  "M22.56 4.227l-6.561 3.791v7.574l6.56-3.787z",
];
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: random(`tx${i}`) * 1080, y: random(`ty${i}`) * 1920, r: 1 + random(`tr${i}`) * 2.2, a: 0.25 + random(`ta${i}`) * 0.6, tw: random(`tw${i}`) * 6 }));
const SLAM = [0, 5, 10, 15];
const TITLE_AT = 22;
export const TEASER_FRAMES = 100;

export const TerraformTeaser: React.FC = () => {
  const f = useCurrentFrame();
  // glitch-in: cyan/red split and slices for the first frames, one small hit when the title lands
  const g = f < 14 ? 1 - f / 14 : f >= TITLE_AT && f < TITLE_AT + 4 ? 0.5 : 0;
  const split = 30 * g;
  const out = 1 - interpolate(f, [TEASER_FRAMES - 8, TEASER_FRAMES], [0, 1], CL);
  const ts = interpolate(f, [TITLE_AT, TITLE_AT + 8], [1.4, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  const rule = interpolate(f, [TITLE_AT + 6, TITLE_AT + 18], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const deep = interpolate(f, [TITLE_AT + 10, TITLE_AT + 20], [0, 1], CL);
  const soon = interpolate(f, [TITLE_AT + 24, TITLE_AT + 34], [0, 1], CL);
  const shake = (f >= TITLE_AT && f < TITLE_AT + 6 ? Math.sin(f * 11) * 9 : 0) + (SLAM.some((s) => f >= s && f < s + 3) ? Math.sin(f * 13) * 5 : 0);
  const content = (dx: number, tint?: string) => (
    <AbsoluteFill style={{ transform: `translateX(${dx + shake}px)`, mixBlendMode: tint ? "screen" : undefined, opacity: tint ? 0.85 : 1 }}>
      <svg width={300} height={300} viewBox="0 0 24 24" style={{ position: "absolute", left: 390, top: 470 }} role="img" aria-label="Terraform logo">
        {TF_BLOCKS.map((d, i) => (
          <path key={d} d={d} fill={tint ?? T.terraform} style={{ scale: String(interpolate(f, [SLAM[i], SLAM[i] + 5], [2.4, 1], { ...CL, easing: Easing.in(Easing.cubic) })), opacity: f >= SLAM[i] ? 1 : 0, transformOrigin: "12px 12px", transformBox: "view-box", filter: tint ? undefined : "drop-shadow(0 0 30px rgba(132,79,186,.55))" }} />
        ))}
      </svg>
      <div style={{ position: "absolute", top: 815, width: "100%", textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 160, letterSpacing: -3.5, color: tint ?? T.cream, scale: String(ts), opacity: f >= TITLE_AT ? 1 : 0 }}>TERRAFORM</div>
      {tint ? null : (
        <>
          <div style={{ position: "absolute", top: 1010, left: 540 - 370 * rule, width: 740 * rule, height: 11, background: T.red }} />
          <div style={{ position: "absolute", top: 1032, left: 540 - 370 * rule, width: 740 * rule, height: 11, background: T.red }} />
          <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 130, color: T.red, opacity: deep, translate: `0px ${(1 - deep) * 24}px` }}>Deep Dive</div>
          <div style={{ position: "absolute", top: 1290, width: "100%", textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 100, color: T.cream, opacity: soon, translate: `0px ${(1 - soon) * 18}px` }}>Coming soon.</div>
          <div style={{ position: "absolute", top: 1420, width: "100%", textAlign: "center", fontFamily: SANS, fontWeight: 400, fontSize: 40, color: T.cream, opacity: 0.85 * soon }}>For engineers and non-engineers alike.</div>
        </>
      )}
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ opacity: out, background: "radial-gradient(circle at 50% 30%, rgba(40,78,128,0.95) 0%, rgba(11,22,38,1) 60%), #0B1626" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y - f * 0.4} r={s.r} fill="#C9D6FF" opacity={s.a * (0.6 + 0.4 * Math.sin(f / 9 + s.tw))} />)}
      </svg>
      {split > 0.5 ? content(-split, CYAN) : null}
      {split > 0.5 ? content(split, RED) : null}
      {content(0)}
      {g > 0 ? Array.from({ length: 7 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 420 + i * 150 + random(`gy${f}${i}`) * 60, height: 18 + random(`gh${f}${i}`) * 50, transform: `translateX(${(random(`gx${f}${i}`) - 0.5) * 200 * g}px)`, background: i % 2 ? `${CYAN}40` : `${RED}40`, borderTop: `3px solid ${i % 2 ? CYAN : RED}` }} />
      )) : null}
      <div style={{ position: "absolute", top: 1760, left: 120, right: 120, textAlign: "center", fontFamily: SANS, fontSize: 22, lineHeight: 1.45, color: T.cream, opacity: 0.6 * soon }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};
