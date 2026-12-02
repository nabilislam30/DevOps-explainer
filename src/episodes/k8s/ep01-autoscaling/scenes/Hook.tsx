import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop, rise } from "../../../../components/anim";
import { Sfx } from "../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { Chapter, Hl, Person, SHOP, ShopCard, Sub, Subs } from "./common";

// 1 · THE SPIKE (scene-local frames, 30fps)
export const HOOK_FRAMES = 480;
const SHOP_AT = 216; // the shop card appears and stays (continues into the next scene)
const NAME_AT = 360;

const SUBS: Sub[] = [
  { from: 12, to: 205, text: <>Black Friday 2026. UK shoppers spent <Hl>£1.3 billion</Hl> online in a single day.</> },
  { from: 215, to: 345, text: <>So how does a big retailer&apos;s website <Hl>keep up</Hl>?</> },
  { from: 355, to: 474, text: <>Let&apos;s look at <Hl>John Lewis</Hl> as an example.</> },
];

const Bag: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <path d="M17 17 V13 a7 7 0 0 1 14 0 V17" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
    <path d="M8 17 H40 L37 44 H11 Z" fill={color} />
  </svg>
);
const Coin: React.FC<{ size: number; color: string; ink: string }> = ({ size, color, ink }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={21} fill={color} />
    <circle cx={24} cy={24} r={16} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={2.5} />
    <text x={24} y={32} textAnchor="middle" fontFamily={DISPLAY} fontWeight={700} fontSize={23} fill={ink}>
      £
    </text>
  </svg>
);

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const bn = interpolate(f, [36, 116], [0, 1.3], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const thump = interpolate(f, [116, 122, 134], [0, 1, 0], CL);
  const groupA = fadeInOut(f, 0, 212, 10);
  const load = interpolate(f, [236, 330, NAME_AT, 430], [0.15, 0.95, 0.95, 0.25], CL);
  const crowd = fadeInOut(f, 222, 368, 12);
  const colors = [p.accent, p.series[4], p.safe, p.series[1]];

  return (
    <AbsoluteFill>
      <Chapter n={1} label="The spike" to={470} />

      {/* ---------- A: Black Friday 2026 numbers ---------- */}
      <div style={{ opacity: groupA }}>
        {/* bags & coins rising behind the number */}
        {Array.from({ length: 30 }, (_, k) => {
          const start = 30 + random(`s${k}`) * 150;
          const dur = 90 + random(`d${k}`) * 60;
          const t = interpolate(f, [start, start + dur], [0, 1], CL);
          if (t <= 0 || t >= 1) return null;
          const x = 80 + random(`x${k}`) * 900;
          const y = 1380 - t * 1000;
          const size = 46 + random(`z${k}`) * 40;
          const c = colors[k % colors.length];
          return (
            <div key={k} style={{ position: "absolute", left: x, top: y, rotate: `${(random(`r${k}`) - 0.5) * 60 + t * 40}deg`, opacity: Math.sin(t * Math.PI) * 0.32 }}>
              {k % 3 === 0 ? <Coin size={size} color={c} ink={p.accentInk} /> : <Bag size={size} color={c} />}
            </div>
          );
        })}

        {/* calendar */}
        <div
          style={{
            position: "absolute",
            top: 360,
            left: 540 - 150,
            width: 300,
            height: 230,
            borderRadius: 30,
            overflow: "hidden",
            backgroundColor: p.panel,
            border: `4px solid ${p.accent}`,
            boxShadow: `0 0 50px ${withAlpha(p.accent, 0.35)}`,
            scale: String(pop(f, 6, 16)),
            textAlign: "center",
          }}
        >
          <div style={{ backgroundColor: p.accent, color: p.accentInk, fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 3, padding: "10px 0" }}>BLACK FRIDAY</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 104, lineHeight: 1.05, color: p.ink }}>27</div>
          <div style={{ fontFamily: MONO, fontSize: 24, color: p.muted, letterSpacing: 2 }}>FRI · NOV 2026</div>
        </div>

        {/* £1.3bn */}
        <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center", opacity: fadeIn(f, 30) }}>
          <div
            style={{
              display: "inline-block",
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 200,
              lineHeight: 1,
              color: p.ink,
              textShadow: `0 0 ${40 + 60 * thump}px ${withAlpha(p.accent, 0.5)}`,
              scale: String(1 + 0.06 * thump),
            }}
          >
            £{bn.toFixed(1)}bn
          </div>
        </div>
        <div style={{ position: "absolute", top: 870, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontSize: 48, color: p.ink, opacity: fadeIn(f, 70), translate: rise(f, 70, 20) }}>
          spent online in the UK, in <b style={{ color: p.accent }}>one day</b>
        </div>
        <div style={{ position: "absolute", top: 960, left: 120, right: 120, textAlign: "center", fontFamily: DISPLAY, fontSize: 34, lineHeight: 1.3, color: p.muted, opacity: fadeIn(f, 128), translate: rise(f, 128, 20) }}>
          The biggest online spending day Adobe has recorded in the UK
        </div>
      </div>

      {/* ---------- B: the shop and its visitors ---------- */}
      {f >= SHOP_AT ? <ShopCard load={load} at={SHOP_AT} /> : null}

      <div style={{ opacity: crowd }}>
        {/* visitors streaming up into the site */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {f > 236
            ? Array.from({ length: Math.round(8 + load * 34) }, (_, k) => {
                const t = ((f * 0.028 + random(`fp${k}`)) % 1 + 1) % 1;
                const sx = 160 + random(`fx${k}`) * 760;
                const sy = 700 + random(`fy${k}`) * 480;
                const tx = SHOP.x + 60 + random(`tx${k}`) * (SHOP.w - 120);
                const ty = SHOP.y + SHOP.h - 10;
                return <circle key={k} cx={sx + (tx - sx) * t} cy={sy + (ty - sy) * t} r={7} fill={p.accent} opacity={Math.sin(t * Math.PI) * 0.85} />;
              })
            : null}
        </svg>
        {Array.from({ length: 30 }, (_, i) => {
          const col = i % 6;
          const row = Math.floor(i / 6);
          const at = 226 + random(`pa${i}`) * 90;
          const s = pop(f, at, 12);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 150 + col * 140 + (row % 2) * 40,
                top: 700 + row * 110 + Math.sin(f / 7 + i) * 4,
                scale: String(s),
                opacity: s,
              }}
            >
              <Person c={i % 5 === 0 ? p.accent : withAlpha(p.ink, 0.85)} size={56} />
            </div>
          );
        })}
      </div>

      {/* ---------- C: the real example ---------- */}
      <div style={{ opacity: fadeInOut(f, NAME_AT, 478, 12) }}>
        <div style={{ position: "absolute", top: 700, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: p.accent, opacity: fadeIn(f, NAME_AT) }}>
          A REAL EXAMPLE
        </div>
        <div
          style={{
            position: "absolute",
            top: 760,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 140,
            color: p.ink,
            textShadow: `0 0 60px ${withAlpha(p.accent, 0.4)}`,
            scale: String(pop(f, NAME_AT + 6, 16)),
          }}
        >
          John Lewis
        </div>
        <div style={{ position: "absolute", top: 940, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, fontSize: 42, color: p.muted, opacity: fadeIn(f, NAME_AT + 18), translate: rise(f, NAME_AT + 18, 20) }}>
          UK retailer · johnlewis.com
        </div>
      </div>

      <Subs items={SUBS} />

      <Sfx at={4} src="whoosh" volume={0.4} />
      <Sfx at={6} src="tick" volume={0.45} dur={10} />
      <Sfx at={116} src="boom" volume={0.55} dur={45} />
      <Sfx at={SHOP_AT} src="whoosh" volume={0.4} />
      {[236, 262, 288, 314].map((a) => (
        <Sfx key={a} at={a} src="tick" volume={0.25} dur={8} />
      ))}
      <Sfx at={NAME_AT + 6} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
