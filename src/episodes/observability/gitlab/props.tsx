import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { C, r01 } from "../kit";

// Literal props for the GitLab pilot: database servers, a terminal, a browser window, an S3 bucket, a phone.
// Drawn in SVG/CSS in the Observatory palette (paper grey, ink, one red). Official logos only, unaltered.

export const Logo: React.FC<{ name: "gitlab-tanuki" | "gitlab-logo-wordmark" | "prometheus-logo"; w: number; style?: React.CSSProperties }> = ({ name, w, style }) => (
  <Img src={staticFile(`brand/${name}.svg`)} style={{ width: w, display: "block", ...style }} />
);

// A database server drawn as the classic cylinder, with a glass window showing how full it is.
export const DbCylinder: React.FC<{ x: number; y: number; w: number; h: number; level: number; alarm?: number; id: string }> = ({ x, y, w, h, level, alarm = 0, id }) => {
  const ry = w * 0.15;
  const bodyTop = ry, bodyBot = h - ry;
  const win = { x: w * 0.2, y: bodyTop + ry * 0.9, w: w * 0.6, h: bodyBot - bodyTop - ry * 1.6 };
  const fillH = win.h * Math.max(0, Math.min(1, level));
  const rowsN = Math.floor(fillH / 14);
  return (
    <svg width={w} height={h + 60} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <defs>
        <linearGradient id={`body-${id}`} x1="0" x2="1">
          {[[0, "#6E737A"], [0.18, "#B9BDC2"], [0.42, "#E8E9EA"], [0.7, "#A9AEB4"], [1, "#5C6168"]].map(([o, c]) => (
            <stop key={String(o)} offset={o as number} stopColor={c as string} />
          ))}
        </linearGradient>
        <radialGradient id={`shadow-${id}`}>
          <stop offset="0" stopColor="rgba(0,0,0,.28)" />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <ellipse cx={w / 2} cy={h + 26} rx={w * 0.62} ry={ry * 0.7} fill={`url(#shadow-${id})`} />
      <rect x={0} y={bodyTop} width={w} height={bodyBot - bodyTop} fill={`url(#body-${id})`} />
      <ellipse cx={w / 2} cy={bodyBot} rx={w / 2} ry={ry} fill={`url(#body-${id})`} />
      {[0.33, 0.66].map((p) => (
        <path key={p} d={`M0,${bodyTop + (bodyBot - bodyTop) * p} A${w / 2},${ry} 0 0 0 ${w},${bodyTop + (bodyBot - bodyTop) * p}`} fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={2} />
      ))}
      <ellipse cx={w / 2} cy={bodyTop} rx={w / 2} ry={ry} fill="#D4D7DA" stroke="#9EA3A9" strokeWidth={2} />
      {/* glass window with the data inside */}
      <rect x={win.x} y={win.y} width={win.w} height={win.h} rx={10} fill="#22272C" stroke="#4B5158" strokeWidth={3} />
      <rect x={win.x + 6} y={win.y + win.h - fillH + 6} width={win.w - 12} height={Math.max(0, fillH - 12)} rx={6} fill={alarm > 0.5 ? "#5A1E17" : "#2F4A5C"} />
      {Array.from({ length: Math.max(0, rowsN - 1) }, (_, i) => (
        <line key={i} x1={win.x + 14} x2={win.x + win.w - 14} y1={win.y + win.h - 12 - i * 14} y2={win.y + win.h - 12 - i * 14} stroke={alarm > 0.5 ? "#C8321F" : "#6E93AB"} strokeWidth={3} opacity={0.55} />
      ))}
      <rect x={win.x} y={win.y} width={win.w * 0.35} height={win.h} rx={10} fill="rgba(255,255,255,.06)" />
      {/* status LEDs */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={w * 0.3 + i * w * 0.2} cy={bodyBot - ry * 0.2} r={6} fill={alarm > 0.5 ? C.red : "#8FB7C9"} opacity={0.9} />
      ))}
    </svg>
  );
};

export type TermLine = { t: string; at: number; color?: string; cps?: number };
export const Terminal: React.FC<{ x: number; y: number; w: number; title: string; lines: TermLine[]; opacity?: number; note?: string }> = ({ x, y, w, title, lines, opacity = 1, note }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, borderRadius: 16, overflow: "hidden", background: "#121518", boxShadow: "0 40px 80px rgba(0,0,0,.45)", opacity, transform: `translateY(${(1 - opacity) * 50}px)` }}>
      <div style={{ height: 46, background: "#2A2F35", display: "flex", alignItems: "center", gap: 10, padding: "0 18px" }}>
        {[0, 1, 2].map((i) => (
          <i key={i} style={{ width: 14, height: 14, borderRadius: 7, background: "#5D646C" }} />
        ))}
        <span style={{ marginLeft: 14, font: "500 20px ObsMono", color: "#A7AFB7" }}>{title}</span>
      </div>
      <div style={{ padding: "22px 26px", font: "500 26px/1.55 ObsMono", color: "#D9DEE2", minHeight: 120 }}>
        {lines.map((l, i) => {
          if (f < l.at) return null;
          const n = Math.floor((f - l.at) * (l.cps ?? 1.6));
          const shown = l.t.slice(0, n);
          const typing = n < l.t.length;
          return (
            <div key={i} style={{ color: l.color ?? "#D9DEE2", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {shown}
              {typing && Math.floor(f / 8) % 2 === 0 ? <span style={{ background: "#D9DEE2" }}>&nbsp;</span> : null}
            </div>
          );
        })}
      </div>
      {note ? <div style={{ padding: "0 26px 16px", font: "500 17px ObsMono", color: "#6F7880", letterSpacing: ".06em" }}>{note}</div> : null}
    </div>
  );
};

export const Browser: React.FC<{ x: number; y: number; w: number; h: number; url: string; opacity?: number; children?: React.ReactNode }> = ({ x, y, w, h, url, opacity = 1, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, overflow: "hidden", background: "#F7F7F5", boxShadow: "0 40px 90px rgba(0,0,0,.35)", opacity, transform: `translateY(${(1 - opacity) * 40}px)` }}>
    <div style={{ height: 58, background: "#DCDDDA", display: "flex", alignItems: "center", gap: 10, padding: "0 20px" }}>
      {[0, 1, 2].map((i) => (
        <i key={i} style={{ width: 14, height: 14, borderRadius: 7, background: "#A3A7AB" }} />
      ))}
      <div style={{ marginLeft: 18, flex: 1, height: 36, borderRadius: 18, background: "#F7F7F5", display: "flex", alignItems: "center", padding: "0 18px", font: "500 21px ObsMono", color: "#4B5258" }}>{url}</div>
    </div>
    <div style={{ position: "relative", height: h - 58 }}>{children}</div>
  </div>
);

export const Bucket: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const ry = w * 0.16;
  const bw = w * 0.74;
  return (
    <svg width={w} height={h + 40} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <defs>
        <linearGradient id="bucket-body" x1="0" x2="1">
          {[[0, "#5F646B"], [0.25, "#A9AEB4"], [0.5, "#D9DCDF"], [0.8, "#9399A0"], [1, "#575C62"]].map(([o, c]) => (
            <stop key={String(o)} offset={o as number} stopColor={c as string} />
          ))}
        </linearGradient>
        <radialGradient id="bucket-in" cx="50%" cy="35%">
          <stop offset="0" stopColor="#3A4046" />
          <stop offset="1" stopColor="#15181B" />
        </radialGradient>
        <radialGradient id="bucket-sh">
          <stop offset="0" stopColor="rgba(0,0,0,.3)" />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <ellipse cx={w / 2} cy={h + 20} rx={bw * 0.62} ry={ry * 0.6} fill="url(#bucket-sh)" />
      <path d={`M0,${ry} L${(w - bw) / 2},${h - ry * 0.7} A${bw / 2},${ry * 0.7} 0 0 0 ${(w + bw) / 2},${h - ry * 0.7} L${w},${ry} Z`} fill="url(#bucket-body)" />
      {[0.35, 0.7].map((p) => {
        const yy = ry + (h - ry * 1.7) * p, half = w / 2 - ((w - bw) / 2) * p;
        return <path key={p} d={`M${w / 2 - half},${yy} A${half},${ry * (1 - 0.3 * p)} 0 0 0 ${w / 2 + half},${yy}`} fill="none" stroke="rgba(0,0,0,.22)" strokeWidth={3} />;
      })}
      <ellipse cx={w / 2} cy={ry} rx={w / 2} ry={ry} fill="url(#bucket-in)" stroke="#C9CDD1" strokeWidth={6} />
    </svg>
  );
};

export const Phone: React.FC<{ x: number; y: number; w: number; ring: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w, ring, style, children }) => {
  const f = useCurrentFrame();
  const shake = ring > 0 ? Math.sin(f * 2.2) * 4 * ring : 0;
  const h = w * 2.05;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: w * 0.14, background: "#111417", padding: w * 0.045, boxShadow: `0 40px 80px rgba(0,0,0,.45), 0 0 0 ${ring * 10}px rgba(200,50,31,${0.15 * ring})`, transform: `rotate(${shake * 0.4}deg) translateX(${shake}px)`, ...style }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: w * 0.1, overflow: "hidden", background: "linear-gradient(180deg,#2C3238,#1A1E22)" }}>
        <div style={{ position: "absolute", left: "50%", top: 14, width: w * 0.3, height: 22, marginLeft: -w * 0.15, borderRadius: 11, background: "#0A0C0E" }} />
        {children}
      </div>
    </div>
  );
};

export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; color?: string; dash?: boolean; o?: number; w?: number }> = ({ x1, y1, x2, y2, color = C.ink, dash, o = 1, w = 4 }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - 18 * Math.cos(a), hy = y2 - 18 * Math.sin(a);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: o, pointerEvents: "none" }}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeDasharray={dash ? "12 10" : undefined} strokeLinecap="round" />
      <path d={`M${x2},${y2} L${x2 - 22 * Math.cos(a - 0.45)},${y2 - 22 * Math.sin(a - 0.45)} L${x2 - 22 * Math.cos(a + 0.45)},${y2 - 22 * Math.sin(a + 0.45)} Z`} fill={color} />
    </svg>
  );
};

export const Label: React.FC<{ x: number; y: number; w: number; top: string; sub?: string; o?: number; align?: "left" | "center" | "right"; color?: string }> = ({ x, y, w, top, sub, o = 1, align = "center", color = C.ink }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, transform: `translateY(${(1 - o) * 14}px)` }}>
    <div style={{ font: "600 26px ObsMono", color, letterSpacing: ".02em" }}>{top}</div>
    {sub ? <div style={{ font: "700 19px ObsSans", color: C.dim, letterSpacing: ".22em", marginTop: 6 }}>{sub}</div> : null}
  </div>
);

export const Check: React.FC<{ x: number; y: number; ok: boolean; o?: number; s?: number }> = ({ x, y, ok, o = 1, s = 44 }) => (
  <svg width={s} height={s} viewBox="0 0 44 44" style={{ position: "absolute", left: x - s / 2, top: y - s / 2, opacity: o, overflow: "visible" }}>
    <circle cx={22} cy={22} r={20} fill={ok ? C.ink : "none"} stroke={ok ? C.ink : C.red} strokeWidth={3} strokeDasharray={ok ? undefined : "5 5"} />
    {ok ? <path d="M13,23 l6,6 l12,-13" fill="none" stroke="#F1F0EC" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /> : <path d="M15,15 L29,29 M29,15 L15,29" stroke={C.red} strokeWidth={3.5} strokeLinecap="round" />}
  </svg>
);

export const useR = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => r01(f, a, b);
};
