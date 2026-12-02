import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop, rise } from "../../../../components/anim";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { MiniPod } from "../../shared/Cluster";

// ---------- Step header ----------
export const LessonHeader: React.FC<{ step: number; of: number; label: string; title: React.ReactNode }> = ({ step, of, label, title }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <>
      <div style={{ position: "absolute", top: 200, left: 80, right: 80, display: "flex", alignItems: "center", gap: 14, opacity: fadeIn(frame, 0) }}>
        <div style={{ padding: "4px 12px", borderRadius: 10, backgroundColor: p.accent, color: p.accentInk, fontFamily: MONO, fontWeight: 700, fontSize: 26 }}>
          STEP {step}/{of}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 3, color: p.accent }}>{label}</div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 250,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 80,
          lineHeight: 1.05,
          color: p.ink,
          opacity: fadeIn(frame, 4),
          translate: rise(frame, 4, 20),
        }}
      >
        {title}
      </div>
    </>
  );
};

// ---------- Glossary card ----------
export const Gloss: React.FC<{
  top: number;
  at: number;
  active: boolean;
  icon: React.ReactNode;
  term: string;
  children: React.ReactNode;
  height?: number;
}> = ({ top, at, active, icon, term, children, height = 230 }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        height,
        padding: "0 30px",
        boxSizing: "border-box",
        borderRadius: 30,
        backgroundColor: p.panel,
        border: `4px solid ${active ? p.accent : p.line}`,
        boxShadow: active ? `0 0 40px ${withAlpha(p.accent, 0.3)}` : "none",
        display: "flex",
        alignItems: "center",
        gap: 28,
        opacity: fadeIn(frame, at) * (active ? 1 : 0.6),
        translate: rise(frame, at, 30),
      }}
    >
      <div style={{ width: 120, display: "flex", justifyContent: "center", flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: active ? p.accent : p.ink }}>{term}</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 36, lineHeight: 1.25, color: p.ink, marginTop: 4 }}>{children}</div>
      </div>
    </div>
  );
};

// ---------- Mid-level / Senior callout ----------
export const Callout: React.FC<{ level: "MID-LEVEL" | "SENIOR"; top: number; at: number; to?: number; children: React.ReactNode }> = ({
  level,
  top,
  at,
  to = 1e9,
  children,
}) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const color = level === "SENIOR" ? p.series[4] : p.safe;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        padding: "20px 26px",
        borderRadius: 24,
        backgroundColor: withAlpha(p.panel, 0.95),
        border: `3px solid ${color}`,
        opacity: fadeInOut(frame, at, to),
        translate: rise(frame, at, 24),
      }}
    >
      <div style={{ display: "inline-block", padding: "2px 12px", borderRadius: 8, backgroundColor: color, color: p.bg, fontFamily: MONO, fontWeight: 700, fontSize: 22, marginBottom: 8 }}>
        {level}
      </div>
      <div style={{ fontFamily: DISPLAY, fontSize: 34, lineHeight: 1.3, color: p.ink }}>{children}</div>
    </div>
  );
};

// ---------- Big statement ----------
export const Big: React.FC<{ top: number; at: number; to?: number; size?: number; children: React.ReactNode }> = ({ top, at, to = 1e9, size = 64, children }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        textAlign: "center",
        fontFamily: DISPLAY,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.12,
        color: p.ink,
        opacity: fadeInOut(frame, at, to),
        translate: rise(frame, at, 24),
      }}
    >
      {children}
    </div>
  );
};

// ---------- Node with Pod slots (positioned anywhere) ----------
export const NODE_W = 280;
export const SLOT_H = 104;
export const slotXY = (x: number, y: number, slot: number) => ({ x: x + 24, y: y + 76 + slot * (SLOT_H + 10) });
export const nodeHeight = (slots: number) => 76 + slots * (SLOT_H + 10) + 10;

export type PodSpec = { name: string; at: number; out?: number };
export const Node: React.FC<{
  x: number;
  y: number;
  label: string;
  at: number;
  pods: (PodSpec | null)[];
  slots?: number;
  hot?: boolean;
  leave?: number;
  slideFrom?: number;
  note?: string;
}> = ({ x, y, label, at, pods, slots = 3, hot = false, leave = 1e9, slideFrom = 0, note = "2 vCPU" }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const k = pop(frame, at, 16);
  const gone = interpolate(frame, [leave, leave + 18], [0, 1], CL);
  const h = nodeHeight(slots);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: NODE_W,
        height: h,
        borderRadius: 28,
        backgroundColor: p.panel,
        border: `4px solid ${hot ? p.accent : p.line}`,
        boxShadow: hot ? `0 0 40px ${withAlpha(p.accent, 0.45)}` : "0 20px 40px rgba(0,0,0,0.4)",
        opacity: Math.min(1, k * 1.4) * (1 - gone),
        translate: `${(1 - k) * slideFrom + gone * 260}px 0px`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: `3px solid ${p.line}` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 25, color: p.ink }}>{label}</div>
        <div style={{ padding: "2px 10px", borderRadius: 8, backgroundColor: p.panel2, fontFamily: MONO, fontSize: 19, color: p.muted }}>{note}</div>
      </div>
      {Array.from({ length: slots }, (_, s) => {
        const pod = pods[s];
        const ps = pod ? pop(frame, pod.at, 14) * interpolate(frame, [pod.out ?? 1e9, (pod.out ?? 1e9) + 12], [1, 0], CL) : 0;
        const flash = pod ? interpolate(frame, [pod.at, pod.at + 18], [0, 1], CL) : 0;
        return (
          <div key={s} style={{ position: "absolute", left: 14, right: 14, top: 68 + s * (SLOT_H + 10), height: SLOT_H, borderRadius: 18, border: `3px dashed ${p.line}` }}>
            {pod && frame >= pod.at ? (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 12, paddingLeft: 10, scale: String(ps), opacity: ps }}>
                <MiniPod size={80} status="running" flash={frame < pod.at + 18 ? flash : 0} />
                <div>
                  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 23, color: p.ink }}>{pod.name}</div>
                  <div style={{ fontFamily: MONO, fontSize: 20, color: p.muted }}>500m</div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

// Pending Pod that can fly into a slot
export const Floating: React.FC<{ x: number; y: number; at: number; name: string; to?: { x: number; y: number }; flyAt?: number }> = ({ x, y, at, name, to, flyAt = 1e9 }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  if (frame < at) return null;
  const s = pop(frame, at, 14);
  const f = to ? interpolate(frame, [flyAt, flyAt + 22], [0, 1], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) }) : 0;
  const landed = f >= 1;
  const bob = Math.sin(frame / 8 + x) * 6 * (1 - f);
  return (
    <div
      style={{
        position: "absolute",
        left: x + (to ? (to.x + 10 - x) * f : 0),
        top: y + (to ? (to.y + (SLOT_H - 80) / 2 - y) * f : 0) + bob,
        display: "flex",
        alignItems: "center",
        gap: 12,
        scale: String(s),
      }}
    >
      <MiniPod size={80} status={landed ? "running" : "pending"} />
      <div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 23, color: p.ink }}>{name}</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 20, color: landed ? p.safe : p.warn }}>{landed ? "Running" : "Pending"}</div>
      </div>
    </div>
  );
};

export const Src: React.FC<{ top: number; at: number; children: React.ReactNode }> = ({ top, at, children }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontSize: 20, color: withAlpha(p.muted, 0.9), opacity: fadeIn(frame, at) }}>
      {children}
    </div>
  );
};
