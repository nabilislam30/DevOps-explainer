import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, fadeIn, fadeInOut, pop } from "../../../../components/anim";
import { Lock, Server } from "../../../../components/Icons";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { K8S_BLUE } from "../../shared/Cluster";

// Shared pieces for the "Kubernetes Explained · Autoscaling" story (John Lewis).
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- Chapter heading: (n) THE SPIKE ----------
export const Chapter: React.FC<{ n: number; label: string; from?: number; to?: number; note?: string }> = ({
  n,
  label,
  from = 0,
  to = 1e9,
  note,
}) => {
  const f = useCurrentFrame();
  const p = usePalette();
  const k = interpolate(f, [from, from + 18], [0, 1], { ...CL, easing: EASE_OUT });
  return (
    <div
      style={{
        position: "absolute",
        top: 190,
        left: 80,
        right: 80,
        display: "flex",
        alignItems: "center",
        gap: 22,
        opacity: fadeInOut(f, from, to, 8),
        translate: `${(1 - k) * 40}px 0px`,
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          flexShrink: 0,
          backgroundColor: p.accent,
          color: p.accentInk,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 40,
        }}
      >
        {n}
      </div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 60, color: p.ink, whiteSpace: "nowrap" }}>{label}</div>
      <div
        style={{
          flex: 1,
          height: 4,
          borderRadius: 2,
          background: `linear-gradient(90deg, ${withAlpha(p.accent, 0.7)}, transparent)`,
          scale: `${k} 1`,
          transformOrigin: "left",
        }}
      />
      {note ? <div style={{ fontFamily: MONO, fontSize: 19, color: withAlpha(p.muted, 0.8), whiteSpace: "nowrap" }}>{note}</div> : null}
    </div>
  );
};

// ---------- Narration captions ----------
export type Sub = { from: number; to: number; text: React.ReactNode };
export const SUB_Y = 1440;

export const Hl: React.FC<{ children: React.ReactNode; c?: string }> = ({ children, c }) => {
  const p = usePalette();
  return <span style={{ color: c ?? p.accent, fontWeight: 700 }}>{children}</span>;
};

export const Subs: React.FC<{ items: Sub[] }> = ({ items }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  return (
    <>
      {items.map((s, i) => {
        if (f < s.from || f > s.to) return null;
        const y = interpolate(f, [s.from, s.from + 12], [16, 0], { ...CL, easing: EASE_OUT });
        return (
          <div
            key={i}
            style={{ position: "absolute", top: SUB_Y, left: 60, right: 60, display: "flex", justifyContent: "center", opacity: fadeInOut(f, s.from, s.to, 7), translate: `0px ${y}px` }}
          >
            <div
              style={{
                maxWidth: 940,
                padding: "18px 30px",
                borderRadius: 26,
                backgroundColor: withAlpha(p.bg, 0.8),
                border: `2px solid ${p.line}`,
                textAlign: "center",
                fontFamily: DISPLAY,
                fontWeight: 600,
                fontSize: 46,
                lineHeight: 1.3,
                color: p.ink,
              }}
            >
              {s.text}
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------- The shop (a generic browser card, no branding) ----------
export const SHOP = { x: 80, y: 380, w: 920, h: 176 };

export const ShopCard: React.FC<{ load: number; at?: number }> = ({ load, at = -100 }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  const s = at < 0 ? 1 : pop(f, at, 16);
  const lc = load > 0.75 ? p.danger : load > 0.45 ? p.warn : p.safe;
  return (
    <div
      style={{
        position: "absolute",
        left: SHOP.x,
        top: SHOP.y,
        width: SHOP.w,
        height: SHOP.h,
        borderRadius: 26,
        overflow: "hidden",
        backgroundColor: p.panel,
        border: `3px solid ${p.line}`,
        boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
        scale: String(s),
        opacity: Math.min(1, s * 1.5),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", backgroundColor: p.panel2 }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: c }} />
        ))}
        <div
          style={{
            marginLeft: 8,
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 10,
            backgroundColor: p.panel,
            fontFamily: MONO,
            fontSize: 24,
            color: p.ink,
          }}
        >
          <Lock size={20} color={p.muted} />
          johnlewis.com
        </div>
        <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: 2, color: p.muted, marginLeft: 6 }}>VISITORS</div>
        <div style={{ width: 150, height: 16, borderRadius: 8, backgroundColor: p.panel, overflow: "hidden" }}>
          <div style={{ width: `${load * 100}%`, height: "100%", borderRadius: 8, backgroundColor: lc, boxShadow: `0 0 12px ${lc}` }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, padding: "16px 18px" }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 82,
              borderRadius: 14,
              backgroundColor: p.panel3,
              border: `2px solid ${p.line}`,
              display: "flex",
              alignItems: "flex-end",
              padding: 10,
              gap: 8,
              boxSizing: "border-box",
            }}
          >
            <div style={{ width: 54, height: 12, borderRadius: 6, backgroundColor: withAlpha(p.muted, 0.5) }} />
            <div style={{ width: 34, height: 12, borderRadius: 6, backgroundColor: i === 1 ? p.danger : p.accent }} />
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------- A Node (machine) with 4 Pod slots ----------
export const NODE_W = 300;
export const NODE_H = 272;
export const slotC = (nx: number, ny: number, s: number) => ({
  x: nx + 18 + (s % 2) * 138 + 63,
  y: ny + 68 + Math.floor(s / 2) * 100 + 44,
});

export type SlotLock = { slot: number; at: number; off?: number };

export const StoryNode: React.FC<{
  x: number;
  y: number;
  label: string;
  at?: number;
  opacity?: number;
  glow?: number;
  used?: number;
  usedPulse?: number;
  locks?: SlotLock[];
  placeholder?: { from: number; ready: number };
}> = ({ x, y, label, at = -100, opacity = 1, glow = 0, used, usedPulse = 0, locks = [], placeholder }) => {
  const f = useCurrentFrame();
  const p = usePalette();

  if (placeholder && f < placeholder.ready) {
    if (f < placeholder.from) return null;
    const prog = interpolate(f, [placeholder.from + 6, placeholder.ready], [0, 1], CL);
    const R = 44;
    const C = 2 * Math.PI * R;
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: NODE_W,
          height: NODE_H,
          borderRadius: 28,
          border: `4px dashed ${withAlpha(p.accent, 0.7)}`,
          backgroundColor: withAlpha(p.panel, 0.4),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          opacity: fadeIn(f, placeholder.from, 8) * opacity,
          scale: String(0.9 + 0.1 * pop(f, placeholder.from, 14)),
        }}
      >
        <svg width={110} height={110} viewBox="0 0 110 110">
          <circle cx={55} cy={55} r={R} fill="none" stroke={p.line} strokeWidth={9} />
          <circle
            cx={55}
            cy={55}
            r={R}
            fill="none"
            stroke={p.accent}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={`${C * prog} ${C}`}
            transform="rotate(-90 55 55)"
          />
          <g transform="translate(33 33) scale(0.44)">
            <Server size={100} color={p.muted} />
          </g>
        </svg>
        <div style={{ fontFamily: MONO, fontSize: 22, color: p.accent }}>adding Node…</div>
      </div>
    );
  }

  const k = pop(f, placeholder ? placeholder.ready : at, 16);
  const usedColor = used === undefined ? p.muted : used <= 1 ? p.warn : used >= 4 ? p.safe : p.ink;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: NODE_W,
        height: NODE_H,
        borderRadius: 28,
        backgroundColor: p.panel,
        border: `4px solid ${glow > 0 ? withAlpha(p.accent, 0.4 + 0.6 * glow) : p.line}`,
        boxShadow: glow > 0 ? `0 0 ${40 * glow}px ${withAlpha(p.accent, 0.5 * glow)}` : "0 18px 40px rgba(0,0,0,0.4)",
        opacity: Math.min(1, k * 1.4) * opacity,
        scale: String(0.85 + 0.15 * k),
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 54,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 16px",
          borderBottom: `3px solid ${p.line}`,
        }}
      >
        <Server size={30} color={p.muted} />
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink, flex: 1 }}>{label}</div>
        {used !== undefined ? (
          <div
            style={{
              padding: "2px 10px",
              borderRadius: 8,
              backgroundColor: withAlpha(usedColor, 0.16 + 0.3 * usedPulse),
              border: `2px solid ${withAlpha(usedColor, 0.6)}`,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 19,
              color: usedColor,
              scale: String(1 + 0.15 * usedPulse),
            }}
          >
            {used}/4 used
          </div>
        ) : null}
      </div>
      {[0, 1, 2, 3].map((s) => {
        const lk = locks.find((l) => l.slot === s);
        const on = lk ? pop(f, lk.at, 10) : 0;
        const opened = lk?.off !== undefined ? interpolate(f, [lk.off, lk.off + 8], [0, 1], CL) : 0;
        const gone = lk?.off !== undefined ? interpolate(f, [lk.off + 6, lk.off + 16], [0, 1], CL) : 0;
        const freed = lk?.off !== undefined ? interpolate(f, [lk.off, lk.off + 10, lk.off + 34], [0, 1, 0], CL) : 0;
        const locked = lk && f >= lk.at && gone < 1;
        const border = freed > 0 ? withAlpha(p.safe, 0.4 + 0.6 * freed) : locked ? withAlpha(p.danger, 0.55) : p.line;
        return (
          <div
            key={s}
            style={{
              position: "absolute",
              left: 18 + (s % 2) * 138,
              top: 68 + Math.floor(s / 2) * 100,
              width: 126,
              height: 88,
              borderRadius: 16,
              border: `3px dashed ${border}`,
              backgroundColor: freed > 0 ? withAlpha(p.safe, 0.12 * freed) : locked ? withAlpha(p.danger, 0.07) : "transparent",
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {locked ? (
              <div style={{ scale: String(on * (1 + 0.5 * gone)), opacity: 1 - gone }}>
                <Lock size={46} color={opened > 0 ? p.safe : p.danger} open={opened} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

// ---------- Small icons ----------
const hept = (r: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(" ");

export const TinyPod: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <polygon points={hept(44)} fill={K8S_BLUE} stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={5} strokeLinejoin="round" />
    <circle cx={50} cy={52} r={13} fill="#FFFFFF" opacity={0.85} />
  </svg>
);

export const Person: React.FC<{ c: string; size?: number }> = ({ c, size = 46 }) => (
  <svg width={size} height={size * 1.22} viewBox="0 0 46 56">
    <circle cx={23} cy={14} r={11} fill={c} />
    <path d="M3 54 C3 36 13 30 23 30 C33 30 43 36 43 54 Z" fill={c} />
  </svg>
);

export const Stopwatch: React.FC<{ size: number; angle: number; color: string; face: string }> = ({ size, angle, color, face }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={42} y={2} width={16} height={10} rx={3} fill={color} />
    <line x1={78} y1={20} x2={86} y2={12} stroke={color} strokeWidth={6} strokeLinecap="round" />
    <circle cx={50} cy={56} r={38} fill={face} stroke={color} strokeWidth={7} />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return (
        <line
          key={i}
          x1={50 + Math.sin(a) * 28}
          y1={56 - Math.cos(a) * 28}
          x2={50 + Math.sin(a) * 33}
          y2={56 - Math.cos(a) * 33}
          stroke={color}
          strokeWidth={i % 3 === 0 ? 4 : 2}
          opacity={0.7}
        />
      );
    })}
    <line x1={50} y1={56} x2={50 + Math.sin((angle * Math.PI) / 180) * 26} y2={56 - Math.cos((angle * Math.PI) / 180) * 26} stroke={color} strokeWidth={5} strokeLinecap="round" />
    <circle cx={50} cy={56} r={5} fill={color} />
  </svg>
);

export const CheckDot: React.FC<{ size?: number; color: string; ink: string }> = ({ size = 56, color, ink }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={22} fill={color} />
    <path d="M13 25 L21 33 L36 16" fill="none" stroke={ink} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Generic panel used for the bottom "explainer" cards.
export const Card: React.FC<{ top: number; height: number; color: string; style?: React.CSSProperties; children: React.ReactNode }> = ({
  top,
  height,
  color,
  style,
  children,
}) => {
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 60,
        right: 60,
        height,
        borderRadius: 30,
        backgroundColor: withAlpha(p.panel, 0.96),
        border: `4px solid ${color}`,
        boxShadow: `0 0 40px ${withAlpha(color, 0.25)}`,
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "0 32px",
        boxSizing: "border-box",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Tag: React.FC<{ color: string; ink: string; children: React.ReactNode }> = ({ color, ink, children }) => (
  <span
    style={{
      display: "inline-block",
      padding: "3px 12px",
      borderRadius: 8,
      backgroundColor: color,
      color: ink,
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 22,
      letterSpacing: 2,
    }}
  >
    {children}
  </span>
);
