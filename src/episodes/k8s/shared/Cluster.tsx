import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop } from "../../../components/anim";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const heptagon = (r: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 7) * Math.PI * 2;
    return `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`;
  }).join(" ");

const IsoCubeGlyph: React.FC<{ stroke: string; w?: number }> = ({ stroke, w = 7 }) => (
  <g fill="none" stroke={stroke} strokeWidth={w} strokeLinejoin="round">
    <path d="M100 58 L140 80 L140 124 L100 146 L60 124 L60 80 Z" />
    <path d="M60 80 L100 102 L140 80 M100 102 L100 146" />
  </g>
);

export const K8S_BLUE = "#326CE5";

// ---------- layout (portrait 1080×1920) ----------
export const NODE_X = [80, 400, 720];
export const NODE_Y = 540;
export const NODE_W = 280;
export const NODE_H = 440;
export const SLOT_H = 112;
export const slotPos = (node: number, slot: number) => ({
  x: NODE_X[node] + 24,
  y: NODE_Y + 78 + slot * (SLOT_H + 10),
});
export const PENDING_Y = 1020;

// ---------- a Kubernetes Pod ----------
export const MiniPod: React.FC<{ size?: number; status: "running" | "pending"; flash?: number }> = ({
  size = 86,
  status,
  flash = 0,
}) => {
  const p = usePalette();
  const pending = status === "pending";
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
      <polygon
        points={heptagon(88)}
        fill={pending ? withAlpha(p.warn, 0.12) : K8S_BLUE}
        stroke={pending ? p.warn : K8S_BLUE}
        strokeWidth={pending ? 10 : 16}
        strokeDasharray={pending ? "22 16" : undefined}
        strokeLinejoin="round"
      />
      {flash > 0 ? (
        <polygon points={heptagon(88 + 30 * flash)} fill="none" stroke="#FFFFFF" strokeWidth={8} opacity={1 - flash} strokeLinejoin="round" />
      ) : null}
      <g transform="translate(0,4)">
        <IsoCubeGlyph stroke={pending ? p.warn : "#FFFFFF"} w={9} />
      </g>
    </svg>
  );
};

// Pod sitting in a node slot (with name + request)
export const SlotPod: React.FC<{ node: number; slot: number; at: number; name: string; status?: "running" | "pending"; out?: number }> = ({
  node,
  slot,
  at,
  name,
  status = "running",
  out = 1e9,
}) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const { x, y } = slotPos(node, slot);
  const s = pop(frame, at, 14) * interpolate(frame, [out, out + 12], [1, 0], CL);
  const flash = interpolate(frame, [at, at + 18], [0, 1], CL);
  if (frame < at) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: NODE_W - 48, height: SLOT_H, display: "flex", alignItems: "center", gap: 12, scale: String(s), opacity: s }}>
      <MiniPod size={86} status={status} flash={frame < at + 18 ? flash : 0} />
      <div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink }}>{name}</div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted }}>500m CPU</div>
      </div>
    </div>
  );
};

// ---------- a node (machine) with 3 slots ----------
export const NodeBox: React.FC<{ index: number; at: number; label?: string; slide?: number; hot?: boolean; leave?: number }> = ({
  index,
  at,
  label,
  slide = 0,
  hot = false,
  leave = 1e9,
}) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const k = pop(frame, at, 16);
  const gone = interpolate(frame, [leave, leave + 18], [0, 1], CL);
  return (
    <div
      style={{
        position: "absolute",
        left: NODE_X[index],
        top: NODE_Y,
        width: NODE_W,
        height: NODE_H,
        borderRadius: 30,
        backgroundColor: p.panel,
        border: `4px solid ${hot ? p.accent : p.line}`,
        boxShadow: hot ? `0 0 40px ${withAlpha(p.accent, 0.4)}` : "0 20px 40px rgba(0,0,0,0.4)",
        opacity: Math.min(1, k * 1.4) * (1 - gone),
        translate: `${(1 - k) * slide + gone * 260}px 0px`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: `3px solid ${p.line}` }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink }}>{label ?? `node-${index + 1}`}</div>
        <div style={{ padding: "2px 10px", borderRadius: 8, backgroundColor: p.panel2, fontFamily: MONO, fontSize: 20, color: p.muted }}>2 vCPU</div>
      </div>
      {[0, 1, 2].map((s) => (
        <div
          key={s}
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            top: 70 + s * (SLOT_H + 10),
            height: SLOT_H,
            borderRadius: 18,
            border: `3px dashed ${p.line}`,
          }}
        />
      ))}
    </div>
  );
};

// Placeholder where a node *could* be
export const NoNode: React.FC<{ index: number; opacity?: number }> = ({ index, opacity = 1 }) => {
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        left: NODE_X[index],
        top: NODE_Y,
        width: NODE_W,
        height: NODE_H,
        borderRadius: 30,
        border: `4px dashed ${withAlpha(p.muted, 0.35)}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: MONO,
        fontSize: 24,
        color: withAlpha(p.muted, 0.6),
        opacity,
      }}
    >
      no node
    </div>
  );
};

// Pending pod floating below the nodes
export const PendingPod: React.FC<{ x: number; at: number; flyTo?: { x: number; y: number }; flyAt?: number; name: string }> = ({
  x,
  at,
  flyTo,
  flyAt = 1e9,
  name,
}) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const s = pop(frame, at, 14);
  const fly = flyTo ? interpolate(frame, [flyAt, flyAt + 22], [0, 1], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) }) : 0;
  const bob = Math.sin(frame / 8 + x) * 6 * (1 - fly);
  const px = x + (flyTo ? (flyTo.x - x) * fly : 0);
  const py = PENDING_Y + (flyTo ? (flyTo.y - PENDING_Y) * fly : 0) + bob;
  if (frame < at) return null;
  const landed = fly >= 1;
  return (
    <div style={{ position: "absolute", left: px, top: py, display: "flex", alignItems: "center", gap: 12, scale: String(s) }}>
      <MiniPod size={86} status={landed ? "running" : "pending"} />
      <div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink }}>{name}</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, color: landed ? p.safe : p.warn }}>{landed ? "Running" : "Pending"}</div>
      </div>
    </div>
  );
};

// ---------- CPU gauge (avg utilisation of requests vs HPA target) ----------
export const CpuGauge: React.FC<{ value: number; target?: number; at?: number }> = ({ value, target = 50, at = 0 }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const color = value > 80 ? p.danger : value > target ? p.warn : p.safe;
  return (
    <div style={{ position: "absolute", top: 410, left: 80, right: 80, opacity: fadeIn(frame, at) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 2, color: p.muted }}>AVG CPU (of requests)</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color }}>{Math.round(value)}%</div>
      </div>
      <div style={{ position: "relative", height: 30, borderRadius: 15, backgroundColor: p.panel2, marginTop: 8 }}>
        <div style={{ width: `${Math.min(100, value)}%`, height: "100%", borderRadius: 15, backgroundColor: color, boxShadow: `0 0 20px ${withAlpha(color, 0.6)}` }} />
        <div style={{ position: "absolute", left: `${target}%`, top: -8, width: 5, height: 46, borderRadius: 3, backgroundColor: p.ink }} />
        <div style={{ position: "absolute", left: `calc(${target}% + 12px)`, top: 36, fontFamily: MONO, fontSize: 20, color: p.ink }}>
          target {target}%
        </div>
      </div>
    </div>
  );
};

// ---------- terminal ----------
export type TermLine = { at: number; text: string; kind: "cmd" | "out" | "head"; color?: string; typeFrames?: number };
export const Terminal: React.FC<{ lines: TermLine[]; top: number; height: number; fontSize?: number }> = ({ lines, top, height, fontSize = 19 }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 50,
        right: 50,
        height,
        borderRadius: 24,
        backgroundColor: "#0B0B0F",
        border: `3px solid ${p.line}`,
        boxShadow: "0 30px 60px rgba(0,0,0,0.55)",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 20px", backgroundColor: p.panel, borderBottom: `3px solid ${p.line}` }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c }} />
        ))}
        <div style={{ marginLeft: 10, fontFamily: MONO, fontSize: 20, color: p.muted }}>zsh · nova-kicks-prod</div>
      </div>
      <div style={{ padding: "16px 22px", fontFamily: MONO, fontSize, lineHeight: 1.55, whiteSpace: "pre", color: "#E8EAF0" }}>
        {lines.map((l, i) => {
          if (frame < l.at) return null;
          const full = l.kind === "cmd" ? `$ ${l.text}` : l.text;
          const n = l.kind === "cmd" ? Math.round(interpolate(frame, [l.at, l.at + (l.typeFrames ?? 24)], [2, full.length], CL)) : full.length;
          const caret = l.kind === "cmd" && n < full.length && Math.floor(frame / 4) % 2 === 0;
          return (
            <div key={i} style={{ color: l.color ?? (l.kind === "cmd" ? p.accent : l.kind === "head" ? "#8A93A6" : "#E8EAF0"), fontWeight: l.kind === "cmd" ? 700 : 400 }}>
              {full.slice(0, n)}
              {caret ? "▌" : ""}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Chip: React.FC<{ top: number; at: number; color: string; children: React.ReactNode; size?: number }> = ({ top, at, color, children, size = 28 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", scale: String(pop(frame, at)) }}>
      <span style={{ display: "inline-block", padding: "10px 22px", borderRadius: 16, border: `3px solid ${color}`, fontFamily: MONO, fontWeight: 700, fontSize: size, color }}>
        {children}
      </span>
    </div>
  );
};

export const Formula: React.FC<{ at: number; top: number; out?: number; children: React.ReactNode }> = ({ at, top, out = 1e9, children }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const o = interpolate(frame, [at, at + 10, out, out + 10], [0, 1, 1, 0], CL);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        padding: "22px 30px",
        borderRadius: 26,
        backgroundColor: p.panel,
        border: `3px solid ${p.accent}`,
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: 40,
        color: p.ink,
        textAlign: "center",
        opacity: o,
        translate: `0px ${(1 - o) * 20}px`,
      }}
    >
      {children}
    </div>
  );
};

export const Sub: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const p = usePalette();
  return <span style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 30, color: p.muted }}>{children}</span>;
};
