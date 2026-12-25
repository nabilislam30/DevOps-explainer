import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";

// Observability Deep Dive, "Observatory" direction: 10 s motion test (9:16, 30 fps).
// Based on design/observability-series/frames/s1_seismo_quake.png.
// A paper drum records every tremor in ink. The paper slides under a fixed pen, a quake throws
// the needle across the paper, and the alert card fires. Readings are illustrative (no incident facts).
// Sound: scripts/observatory_test_score.py -> public/audio/observatory_test.wav.

const F = (f: string) => staticFile(`fonts/obs/${f}`);
loadFont({ family: "ObsSerif", url: F("instrument-serif-latin-400-normal.woff2"), weight: "400" });
loadFont({ family: "ObsSerif", url: F("instrument-serif-latin-400-italic.woff2"), weight: "400", style: "italic" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-400-normal.woff2"), weight: "400" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-600-normal.woff2"), weight: "600" });
loadFont({ family: "ObsSans", url: F("inter-tight-latin-700-normal.woff2"), weight: "700" });
loadFont({ family: "ObsMono", url: F("ibm-plex-mono-latin-500-normal.woff2"), weight: "500" });
loadFont({ family: "ObsMono", url: F("ibm-plex-mono-latin-600-normal.woff2"), weight: "600" });

export const OBSERVATORY_FRAMES = 300;

// Timeline (frames). penX is the virtual pen position along the signal; the paper moves at a constant speed,
// so the quake reaches the pen when penX(f) = QUAKE_X (frame 168).
export const T = { brand: 4, kicker: 10, line1: 18, penStart: 20, penEnd: 200, card: 182, line2: 204, plate: 228 };
const INK = "#1F2326";
const RED = "#C8321F";
const X0 = 90, X1 = 990, CY = 400, R = 300;
const QUAKE_X = 610, QUAKE_W = 36, PEN_X = 720;
export const penX = (f: number) => interpolate(f, [T.penStart, T.penEnd], [X0 + 10, 720], { extrapolateLeft: "clamp", extrapolateRight: "extend" });

const quakeAmp = (x: number) => {
  const q = Math.exp(-((x - QUAKE_X) ** 2) / (2 * QUAKE_W * QUAKE_W));
  return Math.sin(x / 4.2) * 120 * q + (random(`q${Math.round(x)}`) - 0.5) * 40 * q;
};
const rowNoise = (x: number, th: number) => (random(`n${th}-${x}`) - 0.5) * 7 + Math.sin(x / 9 + th) * 1.5;

const ROWS = (() => {
  const rows: number[] = [];
  for (let th = -80; th <= 80; th += 6.5) rows.push(th);
  return rows;
})();
const isNow = (th: number) => Math.abs(th - 0.5) < 3.3;

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const reveal = (f: number, at: number, d = 14) => interpolate(f, [at, at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

const Words: React.FC<{ text: string; at: number; style: React.CSSProperties; step?: number }> = ({ text, at, style, step = 4 }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {text.split(" ").map((w, i) => {
        const t = reveal(f, at + i * step, 16);
        return (
          <span key={i} style={{ display: "inline-block", opacity: t, transform: `translateY(${(1 - t) * 28}px)`, filter: `blur(${(1 - t) * 6}px)`, marginRight: "0.24em" }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

const Drum: React.FC = () => {
  const f = useCurrentFrame();
  const px = penX(f);
  // Older rows are fixed; build their paths once.
  const staticRows = useMemo(
    () =>
      ROWS.filter((th) => !isNow(th)).map((th) => {
        const t = (th * Math.PI) / 180, yb = CY - R * Math.sin(t), fs = Math.cos(t);
        let d = "";
        for (let x = X0 + 10; x <= X1 - 6; x += 2) d += `${x === X0 + 10 ? "M" : "L"}${x},${(yb + rowNoise(x, th) * fs).toFixed(1)}`;
        return { th, d, op: 0.25 + 0.75 * fs * fs };
      }),
    [],
  );
  const nowTh = ROWS.find(isNow) ?? 0;
  const nt = (nowTh * Math.PI) / 180, nyb = CY - R * Math.sin(nt), nfs = Math.cos(nt);
  // The pen stays still at PEN_X and the paper slides left under it: screen x shows signal sample u = x + offset.
  const off = Math.round(px - PEN_X);
  const yAt = (u: number) => nyb + (rowNoise(u, nowTh) + quakeAmp(u)) * nfs;
  let nowD = "";
  for (let x = X0 + 10; x <= PEN_X; x += 2) nowD += `${x === X0 + 10 ? "M" : "L"}${x},${yAt(x + off).toFixed(1)}`;
  const tipX = PEN_X + 6, tipY = yAt(PEN_X + off) - 4;
  const elbowX = tipX + 64, elbowY = CY - 170 + (tipY - (CY - 4)) * 0.25;
  // A bolt on the end cap shows the drum turning.
  const ang = (f / 300) * Math.PI * 0.9;
  const fade = reveal(f, 0, 20);
  return (
    <svg width={1080} height={820} style={{ position: "absolute", left: 0, top: 470, opacity: fade }}>
      <defs>
        <linearGradient id="cyl" x1="0" y1="0" x2="0" y2="1">
          {[[0, "#8E8D88"], [0.18, "#D9D8D2"], [0.42, "#FBFAF7"], [0.6, "#F2F1EC"], [0.85, "#BDBCB6"], [1, "#6E6D69"]].map(([o, c]) => (
            <stop key={String(o)} offset={o as number} stopColor={c as string} />
          ))}
        </linearGradient>
        <radialGradient id="shadow">
          <stop offset="0" stopColor="rgba(0,0,0,0.24)" />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>
      <ellipse cx={540} cy={CY + R + 70} rx={540} ry={46} fill="url(#shadow)" />
      <rect x={30} y={CY - 16} width={1020} height={32} rx={16} fill="#3A3E42" />
      <ellipse cx={X0} cy={CY} rx={40} ry={R} fill="#4A4F54" />
      <rect x={X0} y={CY - R} width={X1 - X0} height={2 * R} fill="url(#cyl)" />
      <ellipse cx={X1} cy={CY} rx={40} ry={R} fill="#5A5F64" />
      <ellipse cx={X1} cy={CY} rx={26} ry={R - 24} fill="#41464B" />
      <circle cx={X1 + 18 * Math.sin(ang)} cy={CY - (R - 60) * Math.cos(ang)} r={7} fill="#8A9096" opacity={Math.max(0.15, Math.cos(ang))} />
      {staticRows.map((r) => (
        <path key={r.th} d={r.d} fill="none" stroke={INK} strokeWidth={1.5} opacity={r.op} />
      ))}
      <path d={nowD} fill="none" stroke={RED} strokeWidth={2.6} strokeLinejoin="round" />
      <path d={`M1040,40 L${elbowX},${elbowY} L${tipX},${tipY}`} fill="none" stroke="#2A2E31" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={1040} cy={40} r={22} fill="#2A2E31" />
      <circle cx={elbowX} cy={elbowY} r={10} fill="#55595D" />
      <path d={`M${tipX},${tipY} l10,-18 l8,6z`} fill={RED} />
    </svg>
  );
};

const AlertCard: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - T.card, fps, config: { damping: 15, stiffness: 140 } });
  const pulse = f >= T.card ? 0.5 + 0.5 * Math.cos(((f - T.card) / fps) * Math.PI * 2) : 0;
  const lines: [string, string][] = [["alert:", "HighLatency"], ["expr: ", "p99 > 500ms"], ["for:  ", "5m"]];
  return (
    <div
      style={{
        position: "absolute", left: 70, top: 1290, width: 600, padding: "28px 32px", borderRadius: 18, background: "#16191C", color: "#E6E8EA",
        font: "500 26px/1.55 ObsMono", boxShadow: "0 30px 60px rgba(0,0,0,.35)", opacity: s, transform: `translateY(${(1 - s) * 80}px) scale(${0.96 + 0.04 * s})`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, font: "700 24px ObsSans", letterSpacing: ".14em", color: "#FF6B57", marginBottom: 14 }}>
        <i style={{ width: 14, height: 14, borderRadius: 7, background: "#FF6B57", boxShadow: `0 0 0 ${4 + 6 * pulse}px rgba(255,107,87,${0.1 + 0.2 * pulse})` }} />
        ALERT FIRING
      </div>
      {lines.map(([k, v], i) => {
        const t = reveal(f, T.card + 8 + i * 5, 10);
        return (
          <div key={k} style={{ opacity: t, whiteSpace: "pre" }}>
            <span style={{ color: "#8D969D" }}>{k}</span> {v}
          </div>
        );
      })}
    </div>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.18, pointerEvents: "none" }}>
      <filter id="gr">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 8} />
        <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.4 -0.2" />
      </filter>
      <rect width="100%" height="100%" filter="url(#gr)" />
    </svg>
  );
};

export const ObservatoryTest: React.FC = () => {
  const f = useCurrentFrame();
  // Slow push-in, and a short camera shake while the quake passes under the pen.
  const scale = interpolate(f, [0, OBSERVATORY_FRAMES], [1.05, 1.0], { easing: Easing.out(Easing.quad) });
  const q = Math.exp(-((penX(f) - QUAKE_X) ** 2) / (2 * 30 * 30)) * (f > T.penStart ? 1 : 0);
  const sx = (random(`sx${f}`) - 0.5) * 7 * q, sy = (random(`sy${f}`) - 0.5) * 7 * q;
  const plate = reveal(f, T.plate, 16);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#E9E8E4 0%,#D9D8D3 45%,#B9B8B2 100%)", fontFamily: "ObsSans", color: "#1B1F22", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px,${sy}px) scale(${scale})`, transformOrigin: "50% 45%" }}>
        <div style={{ position: "absolute", left: 70, top: 110, font: "600 22px ObsMono", letterSpacing: ".18em", color: "#6B6F72", opacity: reveal(f, T.brand) }}>
          OBSERVABILITY DEEP DIVE · OBSERVATORY
        </div>
        <div style={{ position: "absolute", left: 70, top: 180, font: "600 26px ObsSans", letterSpacing: ".32em", color: "#6B6F72", opacity: reveal(f, T.kicker), transform: `translateX(${(1 - reveal(f, T.kicker)) * -20}px)` }}>
          STATION: CHECKOUT-API
        </div>
        <Words text="Every tremor is recorded." at={T.line1} style={{ position: "absolute", left: 70, top: 222, font: "400 90px/1.02 ObsSerif", letterSpacing: "-.005em" }} />
        <Words text="Only a quake wakes someone." at={T.line2} step={5} style={{ position: "absolute", left: 70, top: 314, font: "italic 400 90px/1.02 ObsSerif", color: RED }} />
        <Drum />
        <AlertCard />
        <div
          style={{
            position: "absolute", right: 70, top: 1300, width: 300, padding: "20px 24px", borderRadius: 10, background: "linear-gradient(160deg,#8C9096,#5E6369)", color: "#F0F1F2",
            font: "600 18px/1.6 ObsMono", letterSpacing: ".1em", boxShadow: "inset 0 1px 0 rgba(255,255,255,.4),0 10px 20px rgba(0,0,0,.25)", opacity: plate, transform: `translateY(${(1 - plate) * 30}px)`,
          }}
        >
          CHANNEL
          <br />
          P99 LATENCY
          <br />
          DRUM 1 · 24H
        </div>
        <div style={{ position: "absolute", left: 70, top: 1560, font: "500 20px ObsMono", color: "#7A7E81", letterSpacing: ".06em", opacity: plate }}>READINGS ILLUSTRATIVE</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 45%,rgba(0,0,0,0) 55%,rgba(0,0,0,.35) 100%)", pointerEvents: "none" }} />
      <Grain />
      <Audio src={staticFile("audio/observatory_test.wav")} />
    </AbsoluteFill>
  );
};
