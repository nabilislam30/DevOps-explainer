import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { DISPLAY, MONO } from "../../theme";
import { SH as IG_SH, SW as IG_SW } from "../maps3d/Iphone";
import { drawIgScreen, IG_TAP } from "./igScreen";
import { IG_GLYPH, IG_GLYPH_VB, IG_GRADIENT } from "./instagram";

// The chapters' stage: one vertical axis. Adam's real iPhone at the bottom (the same model as the opening),
// the Great Firewall as a single red line across the middle, the far end of the request at the top.
// Everything sits on x = 540; one moving thing at a time.

export const W = 1080;
export const H = 1920;
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const AX = 540;
export const DEST_Y = 640;
export const WALL_Y = 1000;
export const PHONE_TOP_Y = 1250;
export const RED = "#FF4D4D";
export const GREEN = "#34E07A";
export const CYAN = "#7FE7FF";
export const ORANGE = "#FF8A3D";
export const GREYTXT = "#9FB0D6";
const ease = Easing.bezier(0.45, 0, 0.2, 1);
export const k = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...CL, easing: ease });
export const win = (f: number, a: number, b: number, fade = 8) => interpolate(f, [a, a + fade, b - fade, b], [0, 1, 1, 0], CL);

export const Backdrop: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 120% 70% at 50% 34%, #101830 0%, #070B16 55%, #04060C 100%)" }}>
    {/* inside China, below the wall, a faint warm tint */}
    <AbsoluteFill style={{ top: WALL_Y, background: "linear-gradient(180deg, rgba(255,77,77,0.07) 0%, rgba(255,77,77,0) 40%)" }} />
  </AbsoluteFill>
);

// the wall: one line across the frame, with a slow light running along it
export const Firewall: React.FC<{ o?: number; flash?: number; color?: string }> = ({ o = 1, flash = 0, color = RED }) => {
  const f = useCurrentFrame();
  const run = ((f * 6) % (W + 400)) - 200;
  return (
    <div style={{ position: "absolute", left: 0, top: WALL_Y - 60, width: W, height: 120, opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120, background: `linear-gradient(180deg, rgba(255,77,77,0) 0%, rgba(255,77,77,${0.1 + 0.25 * flash}) 50%, rgba(255,77,77,0) 100%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 58, height: 4, background: color, boxShadow: `0 0 ${18 + 30 * flash}px ${color}` }} />
      <div style={{ position: "absolute", left: run, top: 56, width: 200, height: 8, background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,220,220,0.9) 50%, rgba(255,255,255,0) 100%)", filter: "blur(2px)" }} />
      <div style={{ position: "absolute", left: 40, top: 24, fontFamily: MONO, fontSize: 20, letterSpacing: 3, color: "#8E9AB8" }}>OUTSIDE</div>
      <div style={{ position: "absolute", left: 40, top: 76, fontFamily: MONO, fontSize: 20, letterSpacing: 3, color: "#E58A8A" }}>INSIDE CHINA</div>
      <div style={{ position: "absolute", right: 40, top: 24, fontFamily: MONO, fontSize: 20, fontWeight: 700, letterSpacing: 3, color: RED }}>THE GREAT FIREWALL</div>
    </div>
  );
};

// the far end of the request: a round card with the official mark (or a server glyph), named underneath
export const Dest: React.FC<{ kind: "dns" | "instagram" | "server"; name: string; sub?: string; o?: number; blocked?: number }> = ({ kind, name, sub, o = 1, blocked = 0 }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: 0, right: 0, top: DEST_Y - 80, display: "flex", flexDirection: "column", alignItems: "center", opacity: o }}>
      <div style={{ width: 160, height: 160, borderRadius: 40, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(180deg, #172036 0%, #0C1222 100%)", border: "1.5px solid rgba(160,185,255,0.35)", boxShadow: "0 20px 50px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)", position: "relative" }}>
        {kind === "instagram" ? (
          <svg width={92} height={92} viewBox="0 0 100 100">
            <defs>
              <radialGradient id="igd" cx="15%" cy="105%" r="145%">
                {IG_GRADIENT.map((c, i) => (
                  <stop key={c} offset={`${(i / (IG_GRADIENT.length - 1)) * 100}%`} stopColor={c} />
                ))}
              </radialGradient>
            </defs>
            <rect width={100} height={100} rx={23} fill="url(#igd)" />
            <g transform={`translate(20 20) scale(${60 / IG_GLYPH_VB})`}>
              <path d={IG_GLYPH} fill="#FFFFFF" />
            </g>
          </svg>
        ) : (
          <svg width={84} height={84} viewBox="0 0 48 48">
            {[6, 19, 32].map((y) => (
              <g key={y}>
                <rect x={6} y={y} width={36} height={10} rx={2.5} fill="none" stroke="#DCE6FF" strokeWidth={2.2} />
                <circle cx={12} cy={y + 5} r={1.8} fill={kind === "dns" ? CYAN : "#DCE6FF"} />
                <line x1={20} y1={y + 5} x2={36} y2={y + 5} stroke="#DCE6FF" strokeWidth={1.5} opacity={0.55} />
              </g>
            ))}
          </svg>
        )}
        {blocked > 0 ? <div style={{ position: "absolute", inset: -3, borderRadius: 42, border: `3px solid ${RED}`, opacity: blocked, boxShadow: `0 0 24px ${RED}88` }} /> : null}
      </div>
      <div style={{ marginTop: 16, fontFamily: MONO, fontSize: 24, fontWeight: 700, letterSpacing: 3, color: "#FFFFFF" }}>{name}</div>
      {sub ? <div style={{ marginTop: 4, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: GREYTXT }}>{sub}</div> : null}
    </div>
  ) : null;

// the route between phone and destination: a thin line, drawn from the bottom up
export const Route: React.FC<{ k?: number; color?: string; o?: number; dashed?: boolean; from?: number; to?: number }> = ({ k: kk = 1, color = "rgba(160,190,255,0.55)", o = 1, dashed = false, from = PHONE_TOP_Y - 10, to = DEST_Y + 182 }) =>
  kk > 0.001 && o > 0.01 ? (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o, pointerEvents: "none" }}>
      <line x1={AX} y1={from} x2={AX} y2={from + (to - from) * kk} stroke={color} strokeWidth={3} strokeDasharray={dashed ? "10 12" : undefined} strokeLinecap="round" />
    </svg>
  ) : null;

// a message on the route
export const Pill: React.FC<{ y: number; text: React.ReactNode; color?: string; o?: number; scale?: number; dim?: boolean }> = ({ y, text, color = "#FFFFFF", o = 1, scale = 1, dim = false }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: AX, top: y, translate: "-50% -50%", scale: String(scale), opacity: o, whiteSpace: "nowrap", fontFamily: MONO, fontSize: 28, fontWeight: 700, letterSpacing: 1, padding: "12px 22px", borderRadius: 999, color: dim ? "#5E6B8C" : "#FFFFFF", background: "linear-gradient(180deg, #151D33 0%, #0C1222 100%)", border: `2px solid ${dim ? "#3A4561" : color}`, boxShadow: dim ? "none" : `0 0 26px ${color}55, 0 10px 30px rgba(0,0,0,0.5)` }}>
      {text}
    </div>
  ) : null;

// a short note beside the axis, left or right
export const Note: React.FC<{ y: number; side: "left" | "right"; title: string; sub?: string; color?: string; o?: number }> = ({ y, side, title, sub, color = "#FFFFFF", o = 1 }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", top: y, translate: "0 -50%", [side]: 48, width: 300, textAlign: side === "left" ? "left" : "right", opacity: o, fontFamily: MONO }}>
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 2, color }}>{title}</div>
      {sub ? <div style={{ fontSize: 21, letterSpacing: 1, color: GREYTXT, marginTop: 4 }}>{sub}</div> : null}
    </div>
  ) : null;

// Adam's iPhone at the bottom of the frame, front on, drawn at full resolution so it stays sharp:
// titanium frame, black border, Dynamic Island, side buttons; the screen is the same Instagram canvas as the opening
const SCR_W = 280;
const SCR_H = Math.round((SCR_W * IG_SH) / IG_SW);
export const AdamPhone: React.FC<{ t: number; reset?: number }> = ({ t, reset = 0 }) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    drawIgScreen(c, IG_TAP + 60 + t);
    if (reset > 0) {
      c.fillStyle = `rgba(0,0,0,${0.6 * reset})`;
      c.fillRect(0, 0, IG_SW, IG_SH);
      c.globalAlpha = reset;
      c.fillStyle = "rgba(245,246,250,0.98)";
      c.beginPath();
      c.roundRect(60, 560, IG_SW - 120, 200, 34);
      c.fill();
      c.fillStyle = "#0B1020";
      c.font = `700 44px ${DISPLAY}`;
      c.textAlign = "center";
      c.fillText("Connection reset", IG_SW / 2, 650);
      c.fillStyle = "#4A5468";
      c.font = `500 32px ${DISPLAY}`;
      c.fillText("Try again", IG_SW / 2, 708);
      c.globalAlpha = 1;
    }
  }, [t, reset]);
  const bezel = 14;
  const border = 9;
  const outerW = SCR_W + 2 * (bezel + border);
  return (
    <div style={{ position: "absolute", left: AX - outerW / 2, top: PHONE_TOP_Y, width: outerW }}>
      {/* side buttons */}
      {[
        [-3, 118, 34],
        [-3, 176, 58],
        [-3, 246, 58],
      ].map(([x, y, h], i) => (
        <div key={i} style={{ position: "absolute", left: x, top: y, width: 5, height: h, borderRadius: 3, background: "linear-gradient(90deg, #2A2D33, #6A6F78)" }} />
      ))}
      <div style={{ position: "absolute", right: -3, top: 196, width: 5, height: 92, borderRadius: 3, background: "linear-gradient(90deg, #6A6F78, #2A2D33)" }} />
      {/* titanium frame */}
      <div style={{ padding: bezel, borderRadius: 64, background: "linear-gradient(145deg, #8A8F98 0%, #3A3E45 18%, #1C1E23 50%, #2E3238 82%, #7C818A 100%)", boxShadow: "0 50px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.08)" }}>
        <div style={{ padding: border, borderRadius: 52, background: "#000000", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)", position: "relative" }}>
          <canvas ref={ref} width={IG_SW} height={IG_SH} style={{ display: "block", width: SCR_W, height: SCR_H, borderRadius: 42 }} />
          {/* Dynamic Island */}
          <div style={{ position: "absolute", left: "50%", top: border + 12, translate: "-50% 0", width: 84, height: 25, borderRadius: 13, background: "#000000" }} />
          {/* glass */}
          <div style={{ position: "absolute", inset: border, borderRadius: 42, background: "linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 28%, rgba(255,255,255,0) 50%)", pointerEvents: "none" }} />
        </div>
      </div>
    </div>
  );
};

// a ring at the crossing point: the firewall looking at what goes past
export const Watch: React.FC<{ color?: string; o?: number }> = ({ color = ORANGE, o = 1 }) => {
  const f = useCurrentFrame();
  return o > 0.01 ? (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o, pointerEvents: "none" }}>
      {[0, 1].map((i) => {
        const p = ((f + i * 20) % 40) / 40;
        return <circle key={i} cx={AX} cy={WALL_Y} r={40 + p * 90} fill="none" stroke={color} strokeWidth={3} opacity={(1 - p) * 0.9} />;
      })}
      <circle cx={AX} cy={WALL_Y} r={12} fill={color} />
    </svg>
  ) : null;
};

// the chapter name, small, under the captions
export const ChapterTag: React.FC<{ n: string; title: string }> = ({ n, title }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 462, display: "flex", justifyContent: "center", alignItems: "center", gap: 12, opacity: interpolate(f, [4, 14], [0, 1], CL), fontFamily: MONO }}>
      <span style={{ fontSize: 20, fontWeight: 700, color: "#0B1020", background: "#FFFFFF", padding: "2px 8px", borderRadius: 5 }}>{n}</span>
      <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: 4, color: "#C9D3EA" }}>{title}</span>
    </div>
  );
};

// the end of each chapter: the stage dims and the name of the trick gets the screen
export const TitleBeat: React.FC<{ at: number; a: string; b: string; color: string; source: string }> = ({ at, a, b, color, source }) => {
  const f = useCurrentFrame();
  if (f < at - 10) return null;
  const s = interpolate(f, [at, at + 10], [0.94, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const o = interpolate(f, [at, at + 8], [0, 1], CL);
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#04060C", opacity: interpolate(f, [at - 10, at + 6], [0, 0.78], CL) }} />
      <div style={{ position: "absolute", left: 30, right: 30, top: 820, textAlign: "center", opacity: o, scale: String(s) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 108, color: "#FFFFFF", lineHeight: 1.02, letterSpacing: -1 }}>{a}</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 108, color, lineHeight: 1.02, letterSpacing: -1 }}>{b}</div>
        <div style={{ marginTop: 34, fontFamily: MONO, fontSize: 20, letterSpacing: 3, color: GREYTXT, opacity: interpolate(f, [at + 12, at + 24], [0, 1], CL) }}>SOURCE · {source}</div>
      </div>
    </>
  );
};
