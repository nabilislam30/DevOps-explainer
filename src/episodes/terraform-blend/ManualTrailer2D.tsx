import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BACK, CL } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { BRAND } from "../../brand";
import { MONO, PLEX, TerraformMark, ease, popIn } from "./look";
import { DISCLAIMER, HEAD, Line, OUT, TOPICS, Tone } from "./trailerData";

// The Terraform trailer as a 1980s computer manual, cut as a 35-second cinematic trailer.
// Colours from the chosen style frame (styles7/style1.jpg). The manual page lies on a dark desk;
// a 3D camera tilts, orbits, cranes and tracks across it. Headlines sit in screen space so they
// stay readable while the camera moves. Whip pans, a zoom-through, impact frames, letterbox,
// grain and vignette carry it between beats.

const S = {
  hook: [0, 40],
  apply: [40, 88],
  field: [88, 166],
  destroy: [166, 246],
  lock: [246, 322],
  drift: [322, 398],
  secret: [398, 474],
  graph: [474, 550],
  policy: [550, 626],
  montage: [626, 746],
  build: [746, 856],
  reveal: [856, 990],
  end: [990, 1050],
} as const;
type B = keyof typeof S;
export const MANUAL2D_FRAMES = S.end[1];
const MONTAGE_LEN = 12;

const M = {
  paper: "#F1E9D8",
  card: "#FBF7EE",
  grid: "rgba(30,62,102,0.10)",
  gridMajor: "rgba(30,62,102,0.18)",
  navy: "#1E3E66",
  navySoft: "#5D7595",
  desk: "#0B1626",
  red: "#D9462F",
  screen: "#173356",
  green: "#7FD98E",
  text: "#E9E6DA",
  dimText: "#9DB0C8",
  hot: "#FF7A66",
  bezel: "#D9CFBC",
  bezelDark: "#B9AE98",
  slab: "#D6CDBB",
  slabDark: "#C3B8A2",
};
const X = 72;
const W = 1080 - 2 * X;
const OUTE = (t: number) => 1 - Math.pow(1 - t, 3);
const INOUT = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const tone = (t?: Tone) => (t === "red" ? M.hot : t === "green" ? M.green : t === "dim" ? M.dimText : M.text);

// Moments that hit: shake + flash + colour fringe, in global frames
const IMPACTS: { at: number; amp: number; flash: number }[] = [
  { at: S.hook[0] + 3, amp: 14, flash: 0.45 },
  { at: S.destroy[0] + 30, amp: 15, flash: 0.45 },
  { at: S.lock[0] + 44, amp: 8, flash: 0.2 },
  { at: S.secret[0] + 44, amp: 7, flash: 0.15 },
  { at: S.policy[0] + 46, amp: 11, flash: 0.28 },
  { at: S.reveal[0] + 34, amp: 9, flash: 0.12 },
  { at: S.reveal[0] + 80, amp: 6, flash: 0.18 },
];

// ---------------- camera ----------------

type Dir = "left" | "right" | "zoom" | "cut";
// [frame, focusX, focusY, scale, rotateX, rotateY]
type CamKey = [number, number, number, number, number, number];

const WHIP = [12, 28, 50, 80];
const whipFilter = (amt: number) => {
  if (amt < 6) return undefined;
  const i = amt < 20 ? 0 : amt < 40 ? 1 : amt < 65 ? 2 : 3;
  return `url(#whip${WHIP[i]})`;
};

const Cam: React.FC<{ keys: CamKey[]; enter?: Dir; exit?: Dir; desk?: boolean; children: React.ReactNode }> = ({ keys, enter = "right", exit = "left", desk = true, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const fr = keys.map((k) => k[0]);
  const at = (i: number) => interpolate(f, fr, keys.map((k) => k[i]), { ...CL, easing: INOUT });
  const fx = at(1);
  const fy = at(2);
  const s = at(3);
  const rx = at(4) * 0.6;
  const ry = at(5) * 0.6;

  const tin = interpolate(f, [0, 8], [1, 0], { ...CL, easing: OUTE });
  const tout = interpolate(f, [d - 7, d], [0, 1], { ...CL, easing: (t) => t * t });
  let tx = 0;
  let blur = 0;
  let zs = 1;
  let zblur = 0;
  let o = 1;
  if (enter === "right" || enter === "left") {
    tx += (enter === "right" ? 1 : -1) * 1000 * tin;
    blur = Math.max(blur, 90 * tin);
  }
  if (enter === "zoom") {
    zs *= 1 + 0.5 * tin;
    zblur = Math.max(zblur, 24 * tin);
    o = Math.min(o, 1 - tin * 0.6);
  }
  if (exit === "left" || exit === "right") {
    tx += (exit === "left" ? -1 : 1) * 1000 * tout;
    blur = Math.max(blur, 90 * tout);
  }
  if (exit === "zoom") {
    zs *= 1 + 2.4 * tout;
    zblur = Math.max(zblur, 30 * tout);
    o = Math.min(o, 1 - tout);
  }
  const filters = [whipFilter(blur), zblur > 0.5 ? `blur(${zblur}px)` : undefined].filter(Boolean).join(" ");
  return (
    <AbsoluteFill style={{ transform: `translateX(${tx}px) scale(${zs})`, filter: filters || undefined, opacity: o }}>
      <AbsoluteFill style={{ perspective: 2000, perspectiveOrigin: "50% 45%" }}>
        <AbsoluteFill style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, transformOrigin: "50% 50%", transformStyle: "preserve-3d" }}>
          <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${540 - fx * s}px, ${960 - fy * s}px) scale(${s})` }}>
            {desk && <PagePlane />}
            {children}
          </AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// The manual page: a sheet larger than the frame, so its edges show only on strong moves
const PagePlane: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: -160,
      top: -260,
      width: 1400,
      height: 2440,
      background: M.paper,
      backgroundImage: `linear-gradient(${M.grid} 1px, transparent 1px), linear-gradient(90deg, ${M.grid} 1px, transparent 1px), linear-gradient(${M.gridMajor} 1.5px, transparent 1.5px), linear-gradient(90deg, ${M.gridMajor} 1.5px, transparent 1.5px)`,
      backgroundSize: "30px 30px, 30px 30px, 150px 150px, 150px 150px",
      backgroundPosition: "160px 260px",
      boxShadow: "0 60px 160px rgba(0,0,0,0.6)",
    }}
  />
);

// ---------------- screen-space type ----------------

// Words snap into focus: blur and scale settle, one after another
const FocusWords: React.FC<{ lines: string[]; at: number; size: number; lh: number; color?: string; align?: "left" | "center"; stagger?: number; style?: React.CSSProperties }> = ({
  lines,
  at,
  size,
  lh,
  color = M.navy,
  align = "left",
  stagger = 2,
  style,
}) => {
  const f = useCurrentFrame();
  let k = 0;
  return (
    <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: size, lineHeight: `${lh}px`, letterSpacing: -size * 0.022, color, textAlign: align, ...style }}>
      {lines.map((l) => (
        <div key={l}>
          {l.split(" ").map((w, i, arr) => {
            const t = interpolate(f, [at + k * stagger, at + k * stagger + 10], [0, 1], { ...CL, easing: OUTE });
            k++;
            return (
              <span key={i} style={{ display: "inline-block", marginRight: i < arr.length - 1 ? size * 0.24 : 0, opacity: t, filter: t < 0.99 ? `blur(${(1 - t) * 16}px)` : undefined, transform: `translateY(${(1 - t) * 24}px) scale(${1.22 - 0.22 * t})` }}>
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// Fixed headline block with a paper fade behind it so it reads over the moving page
const Title: React.FC<{ tag: string; lines?: string[]; at?: number }> = ({ tag, lines, at = 4 }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const o = interpolate(f, [d - 6, d], [1, 0], CL);
  const typed = Math.floor(Math.max(0, f - at) * 1.6);
  const rulesY = 262 + (lines ? lines.length * 80 + 22 : 0);
  return (
    <AbsoluteFill style={{ opacity: o, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: rulesY + 150, background: `linear-gradient(${M.paper} 0%, ${M.paper} 72%, rgba(241,233,216,0))` }} />
      <div style={{ position: "absolute", left: X, top: 210, fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: M.red }}>
        {tag.slice(0, typed)}
        {typed < tag.length && <span style={{ opacity: Math.floor(f / 4) % 2 ? 1 : 0 }}>▌</span>}
      </div>
      {lines && <FocusWords lines={lines} at={at + 4} size={70} lh={80} style={{ position: "absolute", left: X - 2, right: 0, top: 256, whiteSpace: "nowrap" }} />}
      <div style={{ position: "absolute", left: X, top: rulesY, width: 200 * ease(f, at + 10, at + 22), height: 8, background: M.red }} />
      <div style={{ position: "absolute", left: X, top: rulesY + 16, width: 130 * ease(f, at + 13, at + 25), height: 8, background: M.red }} />
    </AbsoluteFill>
  );
};

const Caption: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const o = Math.min(ease(f, at, at + 8), interpolate(f, [d - 6, d], [1, 0], CL));
  return (
    <div
      style={{
        position: "absolute",
        left: X,
        right: X,
        top: 1480,
        padding: "22px 28px 24px 30px",
        background: "rgba(251,247,238,0.94)",
        borderLeft: `8px solid ${M.red}`,
        boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
        fontFamily: PLEX,
        fontSize: 40,
        lineHeight: 1.3,
        color: M.navy,
        opacity: o,
        transform: `translateY(${(1 - ease(f, at, at + 12)) * 40}px)`,
      }}
    >
      {children}
    </div>
  );
};

// ---------------- world objects ----------------

const Crt: React.FC<{ lines: Line[]; at: number; per?: number; top: number; size?: number; label?: string; hi?: number; hiAt?: number }> = ({ lines, at, per = 5, top, size = 30, label, hi, hiAt = 999 }) => {
  const f = useCurrentFrame();
  const lh = Math.round(size * 1.55);
  const power = at <= 2 ? 1 : interpolate(f, [at - 8, at - 2], [0, 1], { ...CL, easing: OUTE });
  const flick = 0.94 + 0.06 * Math.sin(f * 1.7);
  const lastShown = lines.reduce((acc, _, i) => (f >= (i === 0 ? at : at + 10 + i * per) ? i : acc), 0);
  return (
    <div style={{ position: "absolute", left: X, width: W, top }}>
      {label && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: M.navy, marginBottom: 12 }}>{label}</div>}
      <div style={{ padding: 20, background: `linear-gradient(180deg, ${M.bezel}, #CEC3AE)`, borderRadius: 28, border: `4px solid ${M.navy}`, boxShadow: `0 9px 0 ${M.bezelDark}, 0 13px 0 ${M.navy}, 0 40px 80px rgba(0,0,0,0.25)` }}>
        <div style={{ position: "relative", background: M.screen, borderRadius: 16, padding: "22px 24px", boxShadow: "inset 0 0 60px rgba(0,0,0,0.55)", overflow: "hidden" }}>
          <div style={{ transform: `scaleY(${0.02 + 0.98 * power})`, opacity: power * flick }}>
            {lines.map((segs, i) => {
              const la = i === 0 ? at : at + 10 + i * per;
              const full = segs.map((s2) => s2[0]).join("");
              const typed = i === 0 ? Math.floor(Math.max(0, f - la) * 1.4) : f >= la ? full.length : 0;
              let used = 0;
              const lit = hi === i ? ease(f, hiAt, hiAt + 8) : 0;
              return (
                <div key={i} style={{ position: "relative", height: lh, fontFamily: MONO, fontSize: size, lineHeight: `${lh}px`, whiteSpace: "pre" }}>
                  {lit > 0 && <div style={{ position: "absolute", left: -14, top: 0, bottom: 0, width: `calc(${lit * 100}% + 28px)`, background: "rgba(255,122,102,0.24)", borderLeft: `6px solid ${M.hot}` }} />}
                  {segs.map(([t, tn], j) => {
                    const take = Math.max(0, Math.min(t.length, typed - used));
                    used += t.length;
                    const c = tone(tn);
                    return (
                      <span key={j} style={{ position: "relative", color: c, fontWeight: tn === "bold" || tn === "red" ? 700 : 500, textShadow: `0 0 14px ${c}66` }}>
                        {t.slice(0, take)}
                      </span>
                    );
                  })}
                  {i === lastShown && Math.floor(f / 8) % 2 === 0 && <span style={{ position: "relative", color: M.green, textShadow: `0 0 14px ${M.green}` }}>▌</span>}
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 4px)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 0, right: 0, height: 120, top: ((f * 9) % 900) - 120, background: "linear-gradient(rgba(255,255,255,0), rgba(255,255,255,0.05), rgba(255,255,255,0))", pointerEvents: "none" }} />
        </div>
      </div>
    </div>
  );
};

const Num: React.FC<{ n: number | string; at: number; x: number; y: number; size?: number }> = ({ n, at, x, y, size = 54 }) => {
  const f = useCurrentFrame();
  const s = popIn(f, at, 10) * (f > at + 10 ? 1 + 0.06 * Math.sin((f - at) / 4) : 1);
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, background: M.red, color: M.paper, fontFamily: PLEX, fontWeight: 700, fontSize: size * 0.54, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s})`, boxShadow: `0 0 0 5px ${M.paper}` }}>
      {n}
    </div>
  );
};

const Box: React.FC<{ x: number; y: number; w: number; h: number; at: number; children: React.ReactNode; size?: number; mono?: boolean }> = ({ x, y, w, h, at, children, size = 40, mono = true }) => {
  const f = useCurrentFrame();
  const t = popIn(f, at, 12);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        background: M.card,
        border: `5px solid ${M.navy}`,
        boxShadow: `8px 8px 0 rgba(30,62,102,0.22), 0 30px 60px rgba(0,0,0,${0.18 * Math.min(1, t)})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: mono ? MONO : PLEX,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.2,
        color: M.navy,
        transform: `translateY(${(1 - Math.min(1, t)) * -60}px) scale(${t})`,
      }}
    >
      {children}
    </div>
  );
};

const Wire: React.FC<{ d: string; at: number; pulse?: boolean }> = ({ d, at, pulse }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 10);
  const t = ((f - at - 10) % 24) / 24;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <marker id={`h${at}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={M.navy} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={M.navy} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} markerEnd={p > 0.97 ? `url(#h${at})` : undefined} />
      {pulse && f > at + 10 && <path d={d} fill="none" stroke={M.red} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="0.07 0.93" strokeDashoffset={-t} />}
    </svg>
  );
};

// ---------------- beats ----------------

// Flash-forward: the crash at 5:01, then a tape rewind to 4:52
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const rw = interpolate(f, [22, 40], [0, 1], CL);
  const typed = Math.floor(Math.max(0, f - 4) * 1.8);
  const TAG = "FRIDAY, 5:01 P.M.";
  return (
    <>
      <Cam keys={[[0, 650, 1080, 2.0, 0, 0], [22, 640, 1050, 1.55, 0, -2], [40, 300, 660, 2.8, 0, 0]]} enter="cut" exit="cut" desk={false}>
        <div style={{ position: "absolute", left: -400, top: -400, width: 1880, height: 2720, background: M.desk }} />
        <Img src={staticFile("tf-blend/manual.jpg")} style={{ position: "absolute", width: 1080, height: 1920 }} />
      </Cam>
      <AbsoluteFill style={{ background: M.desk, opacity: interpolate(f, [3, 6, 22], [0, 0.45, 0.2], CL) * (1 - rw) }} />
      {/* tape rewind: rolling bands, colour fringe, reverse arrows */}
      <AbsoluteFill
        style={{
          opacity: rw * 0.9,
          backgroundImage: "repeating-linear-gradient(180deg, rgba(255,255,255,0.0) 0 46px, rgba(255,255,255,0.55) 46px 52px, rgba(11,22,38,0.35) 52px 60px, rgba(255,255,255,0.0) 60px 140px)",
          backgroundPosition: `0 ${f * 70}px`,
          mixBlendMode: "screen",
        }}
      />
      <AbsoluteFill style={{ background: M.desk, opacity: rw * 0.35 }} />
      <div style={{ position: "absolute", right: X, top: 200, fontFamily: MONO, fontWeight: 700, fontSize: 64, color: M.paper, letterSpacing: -8, opacity: rw > 0 ? (Math.floor(f / 3) % 2 ? 1 : 0.4) : 0, textShadow: "0 0 18px rgba(255,255,255,0.6)" }}>◀◀</div>
      <div style={{ position: "absolute", left: X, top: 210, padding: "8px 16px", background: "rgba(11,22,38,0.85)", fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 6, color: M.hot, opacity: 1 - rw }}>
        {TAG.slice(0, typed)}
      </div>
    </>
  );
};

const Apply: React.FC = () => (
  <>
    <Cam keys={[[0, 250, 850, 2.8, 0, 0], [26, 540, 860, 1.12, 8, -4], [48, 540, 860, 1.06, 4, -2]]} enter="cut" exit="left">
      <Crt lines={OUT.apply} at={0} per={8} top={760} size={31} />
    </Cam>
    <Title tag="FRIDAY, 4:52 P.M." lines={["One small", "change."]} at={18} />
  </>
);

const Field: React.FC = () => {
  const f = useCurrentFrame();
  const rowY = 640 + 24 + 22 + 4 * 36 + 18;
  return (
    <>
      <Cam keys={[[0, 540, 900, 1.0, 14, 8], [18, 540, 880, 1.0, 3, 0], [44, 560, rowY, 1.45, 0, 0], [78, 640, rowY, 1.9, 0, 0]]} enter="right" exit="zoom">
        <Crt lines={OUT.plan} at={4} per={3} top={640} size={23} hi={4} hiAt={34} />
        <div style={{ position: "absolute", left: 560, top: rowY + 34, padding: "8px 18px", background: M.red, color: M.paper, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, transform: `scale(${popIn(f, 40, 10)})`, transformOrigin: "left top" }}>
          CAN'T CHANGE IN PLACE
        </div>
      </Cam>
      <Title tag="02 — THE PLAN" lines={HEAD.field} />
    </>
  );
};

const Destroy: React.FC = () => {
  const f = useCurrentFrame();
  const K = 1080 / 1152;
  const ring = (x: number, y: number, at: number) => {
    const s = popIn(f, at, 12) * (1 + 0.07 * Math.sin((f - at) / 4));
    return <div style={{ position: "absolute", left: x * K - 52, top: y * K - 52, width: 104, height: 104, borderRadius: 52, border: `7px solid ${M.red}`, transform: `scale(${f > at ? s : 0})` }} />;
  };
  return (
    <>
      <Cam
        keys={[
          [0, 300, 660, 3.2, 0, 0],
          [26, 540, 960, 1.0, 0, 0],
          [60, 560, 930, 1.05, 2, -3],
          [90, 580, 900, 1.1, 0, -5],
        ]}
        enter="zoom"
        exit="left"
        desk={false}
      >
        <div style={{ position: "absolute", left: -400, top: -400, width: 1880, height: 2720, background: M.desk }} />
        <Img src={staticFile("tf-blend/manual.jpg")} style={{ position: "absolute", width: 1080, height: 1920 }} />
        {ring(718, 838, 40)}
        {ring(1047, 918, 50)}
      </Cam>
      <div
        style={{
          position: "absolute",
          left: X,
          right: X,
          top: 1560,
          padding: "26px 34px 30px",
          background: M.card,
          border: `5px solid ${M.navy}`,
          boxShadow: `10px 10px 0 rgba(30,62,102,0.3), 0 30px 60px rgba(0,0,0,0.3)`,
          transform: `translateY(${(1 - ease(f, 20, 34)) * 420}px)`,
          opacity: interpolate(f, [74, 80], [1, 0], CL),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 6, color: M.red }}>03 — REPLACEMENT</div>
        <FocusWords lines={HEAD.destroy!} at={30} size={58} lh={68} style={{ marginTop: 8 }} />
      </div>
    </>
  );
};

const Padlock: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [at - 4, at + 2], [-36, 0], { ...CL, easing: BACK });
  const shut = f >= at;
  const s = popIn(f, 16, 12);
  return (
    <svg width={220} height={260} style={{ position: "absolute", left: x - 110, top: y, transform: `scale(${s * (shut ? 1 + 0.12 * Math.max(0, 1 - (f - at) / 8) : 1)})` }}>
      <path d={`M60,${118 + drop} V${78 + drop} a50,50 0 0 1 100,0 V${118 + drop}`} fill="none" stroke={M.navy} strokeWidth={16} strokeLinecap="round" />
      <rect x={30} y={112} width={160} height={130} rx={14} fill={shut ? M.red : M.card} stroke={M.navy} strokeWidth={8} />
      <circle cx={110} cy={168} r={14} fill={shut ? M.paper : M.navy} />
      <rect x={104} y={172} width={12} height={34} rx={4} fill={shut ? M.paper : M.navy} />
    </svg>
  );
};

const Lock: React.FC = () => (
  <>
    <Cam keys={[[0, 540, 1000, 1.0, 0, 18], [22, 540, 980, 1.0, 2, 4], [44, 540, 1060, 1.08, 0, 0], [78, 540, 1040, 1.04, -2, -5]]} enter="right" exit="left">
      <Crt lines={OUT.lock1} at={6} per={8} top={640} size={32} label="ENGINEER 1" />
      <Crt lines={OUT.lock2} at={12} per={18} top={960} size={32} label="ENGINEER 2" />
      <Padlock at={44} x={540} y={1210} />
    </Cam>
    <Title tag="04 — STATE LOCKING" lines={HEAD.lock} />
  </>
);

const Drift: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Cam keys={[[0, 540, 1160, 1.0, -18, 0], [22, 540, 1000, 1.0, -3, 0], [56, 540, 1140, 1.12, 2, 3], [78, 540, 1160, 1.14, 3, 4]]} enter="right" exit="left">
        <Crt lines={OUT.drift} at={4} per={4} top={640} size={29} hi={5} hiAt={40} />
        <Box x={X} y={1080} w={400} h={170} at={50} size={32}>
          <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 600, letterSpacing: 4 }}>THE CODE</span>
          t3.small
        </Box>
        <Box x={1080 - X - 400} y={1080} w={400} h={170} at={56} size={32}>
          <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 600, letterSpacing: 4 }}>THE SERVER</span>
          <span style={{ color: M.red }}>t3.large</span>
        </Box>
        <div style={{ position: "absolute", left: 500, top: 1110, width: 80, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 90, color: M.red, transform: `scale(${popIn(f, 62, 10)})` }}>≠</div>
      </Cam>
      <Title tag="05 — DRIFT" lines={HEAD.drift} />
    </>
  );
};

const Secret: React.FC = () => {
  const f = useCurrentFrame();
  const LH = 62;
  const TOP = 660;
  const target = 5;
  const pwY = TOP + 26 + target * LH + LH / 2;
  const scan = interpolate(f, [8, 42], [0, target], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 2) });
  const hit = ease(f, 44, 50);
  return (
    <>
      <Cam keys={[[0, 540, 1000, 1.0, 12, -12], [20, 540, 1000, 1.0, 2, -2], [42, 540, 1000, 1.0, 0, 0], [54, 520, pwY, 1.6, 0, 0], [78, 540, pwY, 1.7, 0, 2]]} enter="right" exit="left">
        <div style={{ position: "absolute", left: X, top: TOP - 46, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: M.navy }}>terraform.tfstate</div>
        <div style={{ position: "absolute", left: X, width: W, top: TOP, padding: "26px 34px", boxSizing: "border-box", border: `4px dashed ${M.navy}`, background: M.card, boxShadow: "0 40px 80px rgba(0,0,0,0.2)" }}>
          <div style={{ position: "absolute", left: 10, right: 10, top: 26 + scan * LH, height: LH, border: `5px solid ${M.red}`, background: `rgba(217,70,47,${0.06 + 0.14 * hit})`, boxShadow: `0 0 ${30 * hit}px rgba(217,70,47,0.5)` }} />
          {OUT.state.map((segs, i) => {
            const red = i === target;
            return (
              <div key={i} style={{ position: "relative", height: LH, fontFamily: MONO, fontSize: 38, lineHeight: `${LH}px`, whiteSpace: "pre", color: red && hit > 0.5 ? M.red : M.navy, fontWeight: red && hit > 0.5 ? 700 : 500, opacity: red ? 1 : 1 - 0.55 * hit }}>
                {segs[0][0]}
              </div>
            );
          })}
        </div>
      </Cam>
      <Title tag="06 — SECRETS IN STATE" lines={HEAD.secret} />
    </>
  );
};

const Graph: React.FC = () => {
  const at = (s: number) => 8 + (s - 1) * 16;
  return (
    <>
      <Cam
        keys={[
          [0, 540, 1000, 1.0, 10, 0],
          [10, 540, 760, 1.35, 4, 0],
          [26, 540, 980, 1.35, 2, 0],
          [42, 540, 1180, 1.2, 0, 0],
          [60, 540, 1060, 1.0, 0, 0],
          [78, 540, 1040, 1.04, -3, 4],
        ]}
        enter="right"
        exit="left"
      >
        <Wire d="M540,822 L540,920" at={at(2) - 8} pulse />
        <Wire d="M470,1042 L300,1160" at={at(3) - 8} pulse />
        <Wire d="M610,1042 L780,1160" at={at(3) - 8} pulse />
        <Box x={390} y={700} w={300} h={120} at={at(1)}>vpc</Box>
        <Box x={390} y={922} w={300} h={120} at={at(2)}>subnet</Box>
        <Box x={150} y={1164} w={300} h={120} at={at(3)}>web</Box>
        <Box x={630} y={1164} w={300} h={120} at={at(3)}>db</Box>
        <Num n={1} at={at(1) + 4} x={390} y={700} />
        <Num n={2} at={at(2) + 4} x={390} y={922} />
        <Num n={3} at={at(3) + 4} x={150} y={1164} />
        <Num n={3} at={at(3) + 4} x={630} y={1164} />
      </Cam>
      <Title tag="07 — THE DEPENDENCY GRAPH" lines={HEAD.graph} />
      <Caption at={56}>Web and db don't depend on each other, so they build at the same time.</Caption>
    </>
  );
};

const Policy: React.FC = () => {
  const f = useCurrentFrame();
  const STAMP = 46;
  const s = interpolate(f, [STAMP, STAMP + 6], [2.6, 1], { ...CL, easing: BACK });
  return (
    <>
      <Cam keys={[[0, 540, 1000, 1.0, 0, -16], [20, 540, 1000, 1.0, 2, -3], [44, 540, 1040, 1.04, 0, 0], [50, 540, 1060, 1.14, 0, 0], [78, 540, 1060, 1.1, -2, 3]]} enter="right" exit="left">
        <Crt lines={OUT.policy} at={4} per={5} top={660} size={30} hi={3} hiAt={32} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 1060, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "8px 44px 12px", border: `11px solid ${M.red}`, fontFamily: PLEX, fontWeight: 700, fontSize: 130, letterSpacing: 12, color: M.red, background: "rgba(241,233,216,0.6)", transform: `rotate(-6deg) scale(${s})`, opacity: f >= STAMP ? 0.95 : 0 }}>BLOCKED</div>
        </div>
      </Cam>
      <Title tag="08 — POLICY AS CODE" lines={HEAD.policy} />
    </>
  );
};

const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.min(TOPICS.length - 1, Math.floor(f / MONTAGE_LEN));
  const t = f - i * MONTAGE_LEN;
  const inT = interpolate(t, [0, 5], [0, 1], { ...CL, easing: OUTE });
  const outT = i === TOPICS.length - 1 ? 0 : interpolate(t, [9, 12], [0, 1], CL);
  const dir = i % 2 ? 1 : -1;
  const [word] = TOPICS[i];
  return (
    <>
      <Cam keys={[[0, 540, 960, 1.0, 6, -8], [60, 540, 960, 1.08, -4, 8], [120, 540, 960, 1.0, 6, -8]]} enter="right" exit="zoom">
        <div style={{ position: "absolute", left: 0, right: 0, top: 860, textAlign: "center", transform: `translateX(${(1 - inT) * dir * 260 + outT * -dir * 180}px) scale(${1.5 - 0.5 * inT - 0.1 * outT})`, opacity: inT * (1 - outT), filter: inT < 0.98 || outT > 0.02 ? `blur(${(1 - inT) * 18 + outT * 12}px)` : undefined }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, letterSpacing: 8, color: M.red }}>{String(i + 1).padStart(2, "0")}</div>
          <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: word.length > 10 ? 124 : 156, letterSpacing: -4, color: M.navy, lineHeight: 1.05 }}>{word}</div>
        </div>
        <div style={{ position: "absolute", left: X, right: X, top: 1240, height: 8, display: "flex", gap: 8 }}>
          {TOPICS.map((_, k) => (
            <div key={k} style={{ flex: 1, background: k <= i ? M.red : "rgba(30,62,102,0.18)" }} />
          ))}
        </div>
      </Cam>
      <Title tag="09 — IN THIS SERIES" lines={["Coming up."]} />
    </>
  );
};

const Slab: React.FC<{ cx: number; cy: number; w: number; h: number; d: number; at: number }> = ({ cx, cy, w, h, d, at }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [at, at + 10], [-420, 0], { ...CL, easing: BACK });
  return (
    <g transform={`translate(0 ${drop})`} opacity={ease(f, at, at + 3)}>
      <polygon points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx - w},${cy + d}`} fill={M.slab} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx + w},${cy + d}`} fill={M.slabDark} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`} fill={M.card} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};
const Tag: React.FC<{ at: number; text: string; x: number; y: number; to: [number, number] }> = ({ at, text, x, y, to }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 8);
  const right = x > 540;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={`M${x},${y} L${to[0]},${to[1]}`} stroke={M.navy} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        <circle cx={to[0]} cy={to[1]} r={9 * p} fill={M.red} />
      </svg>
      <div style={{ position: "absolute", left: right ? x + 10 : x - 210, width: 200, top: y - 22, textAlign: right ? "left" : "right", fontFamily: MONO, fontWeight: 700, fontSize: 32, color: M.navy, opacity: p }}>{text}</div>
    </>
  );
};
const Build: React.FC = () => {
  const f = useCurrentFrame();
  const L = [16, 28, 40, 52];
  const SWAP = 68;
  return (
    <>
      <Cam
        keys={[
          [0, 540, 760, 1.2, 10, 0],
          [36, 540, 1060, 1.12, 26, -10],
          [68, 540, 1200, 1.25, 16, -16],
          [120, 540, 1150, 1.05, 6, -6],
        ]}
        enter="right"
        exit="zoom"
      >
        <div style={{ position: "absolute", left: X, width: W, top: 640, padding: "22px 30px", boxSizing: "border-box", border: `4px dashed ${M.navy}`, background: M.card }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: M.navy, marginBottom: 8 }}>main.tf</div>
          {OUT.code.map((segs, i) => (
            <div key={i} style={{ fontFamily: MONO, fontSize: 30, lineHeight: 1.6, whiteSpace: "pre", opacity: ease(f, L[i] - 8, L[i] - 2), background: `rgba(217,70,47,${0.16 * interpolate(f, [L[i] - 2, L[i] + 2, L[i] + 14], [0, 1, 0], CL)})` }}>
              {segs.map(([t, tn], j) => (
                <span key={j} style={{ color: tn === "dim" ? M.navySoft : M.navy, fontWeight: tn === "bold" ? 700 : 500 }}>
                  {t}
                </span>
              ))}
            </div>
          ))}
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Slab cx={540} cy={1400} w={400} h={200} d={36} at={L[0]} />
          <Slab cx={540} cy={1370} w={270} h={135} d={28} at={L[1]} />
          <Slab cx={450} cy={1300} w={60} h={30} d={110} at={L[2]} />
          <g opacity={ease(f, L[3], L[3] + 3)} transform={`translate(0 ${interpolate(f, [L[3], L[3] + 10], [-420, 0], { ...CL, easing: BACK })})`}>
            <ellipse cx={640} cy={1360} rx={66} ry={22} fill={M.slabDark} stroke={M.navy} strokeWidth={5} />
            <rect x={574} y={1250} width={132} height={110} fill={M.slab} />
            <path d="M574,1250 L574,1360 M706,1250 L706,1360" stroke={M.navy} strokeWidth={5} />
            <ellipse cx={640} cy={1250} rx={66} ry={22} fill={M.card} stroke={M.navy} strokeWidth={5} />
          </g>
        </svg>
        <Tag at={SWAP + 4} text="vpc" x={250} y={1640} to={[300, 1520]} />
        <Tag at={SWAP + 8} text="subnet" x={850} y={1280} to={[760, 1350]} />
        <Tag at={SWAP + 12} text="web" x={300} y={1150} to={[420, 1240]} />
        <Tag at={SWAP + 16} text="db" x={800} y={1140} to={[680, 1225]} />
      </Cam>
      {f < SWAP ? (
        <Title tag="10 — INFRASTRUCTURE AS CODE" lines={["It starts with a few", "lines of code."]} />
      ) : (
        <Sequence from={SWAP} layout="none">
          <Title tag="10 — INFRASTRUCTURE AS CODE" lines={["Terraform turns it into", "real infrastructure."]} at={0} />
        </Sequence>
      )}
    </>
  );
};

// The four blocks of the official Terraform symbol (Simple Icons geometry), each flying in on its own
const TF_BLOCKS = [
  "M8.72 4.23v7.575l6.561 3.787V8.018z",
  "M1.44 0v7.575l6.561 3.79V3.787z",
  "M8.72 12.635v7.575L15.28 24v-7.578z",
  "M22.56 4.227l-6.561 3.791v7.574l6.56-3.787z",
];
const FLY: [number, number, number][] = [
  [-760, -520, -160],
  [-900, 260, 130],
  [120, 980, -200],
  [880, -360, 170],
];
const BLOCK_AT = [4, 10, 16, 22];
const LogoAssemble: React.FC<{ size: number }> = ({ size }) => {
  const f = useCurrentFrame();
  const done = BLOCK_AT[3] + 12;
  const glow = interpolate(f, [done, done + 4, done + 30], [0, 1, 0.45], CL);
  return (
    <div style={{ position: "relative", width: size, height: size, filter: `drop-shadow(0 0 ${10 + 50 * glow}px rgba(132,79,186,${0.35 + 0.5 * glow}))` }}>
      {TF_BLOCKS.map((d, i) => {
        const t = interpolate(f, [BLOCK_AT[i], BLOCK_AT[i] + 12], [0, 1], { ...CL, easing: OUTE });
        const [dx, dy, rot] = FLY[i];
        const settle = f > BLOCK_AT[i] + 12 && f < BLOCK_AT[i] + 20 ? 1 + 0.08 * (1 - (f - BLOCK_AT[i] - 12) / 8) : 1;
        return (
          <div
            key={d}
            style={{
              position: "absolute",
              inset: 0,
              opacity: t > 0 ? 1 : 0,
              transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t)}px) rotate(${rot * (1 - t)}deg) scale(${(2.4 - 1.4 * t) * settle})`,
              filter: t < 0.98 ? `blur(${(1 - t) * 18}px)` : undefined,
            }}
          >
            <svg width={size} height={size} viewBox="-1 -1 26 26" role="img" aria-label="Terraform logo">
              <path d={d} fill="#844FBA" stroke="#844FBA" strokeWidth={0.9} strokeLinejoin="round" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const T = 40; // title lands after the logo is complete
  const sweep = interpolate(f, [T + 18, T + 44], [-30, 130], CL);
  const push = interpolate(f, [0, 134], [1.06, 1.0], { ...CL, easing: OUTE });
  const burst = 0.55 * interpolate(f, [34, 36, 60], [0, 1, 0], CL);
  return (
    <AbsoluteFill style={{ background: M.desk }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(36,72,118,0.95) 0%, rgba(11,22,38,1) 62%)" }} />
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(241,233,216,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(241,233,216,0.05) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
          transform: `perspective(1800px) rotateX(${interpolate(f, [0, 134], [18, 8], CL)}deg) scale(1.4)`,
          transformOrigin: "50% 60%",
        }}
      />
      {/* light burst when the logo completes */}
      <div style={{ position: "absolute", left: 540 - 600, top: 410 - 600, width: 1200, height: 1200, borderRadius: 600, background: "radial-gradient(circle, rgba(160,110,220,0.55) 0%, rgba(160,110,220,0) 60%)", opacity: burst, transform: `scale(${0.6 + 0.6 * burst})` }} />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 280, display: "flex", justifyContent: "center" }}>
          <LogoAssemble size={250} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 620 }}>
          <FocusWords lines={["TERRAFORM"]} at={T} size={170} lh={190} color={M.paper} align="center" />
          <div
            style={{
              position: "absolute",
              inset: 0,
              textAlign: "center",
              fontFamily: PLEX,
              fontWeight: 700,
              fontSize: 170,
              lineHeight: "190px",
              letterSpacing: -3.7,
              color: "transparent",
              backgroundImage: "linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 60%)",
              backgroundSize: "250% 100%",
              backgroundPosition: `${100 - sweep}% 0%`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              opacity: f > T + 16 && f < T + 48 ? 1 : 0,
            }}
          >
            TERRAFORM
          </div>
        </div>
        <div style={{ position: "absolute", left: 540 - 390 * ease(f, T + 8, T + 22), width: 780 * ease(f, T + 8, T + 22), top: 830, height: 12, background: M.red }} />
        <div style={{ position: "absolute", left: 540 - 390 * ease(f, T + 11, T + 25), width: 780 * ease(f, T + 11, T + 25), top: 854, height: 12, background: M.red }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 886 }}>
          <FocusWords lines={["Deep Dive"]} at={T + 14} size={140} lh={160} color={M.red} align="center" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1074, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: M.paper, opacity: 0.8 * ease(f, T + 26, T + 36) }}>16 CLIPS · FOUR SEASONS</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1210 }}>
          <FocusWords lines={["Coming soon."]} at={80} size={110} lh={126} color={M.paper} align="center" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1356, textAlign: "center", fontFamily: PLEX, fontSize: 40, color: M.paper, opacity: 0.85 * ease(f, 94, 106) }}>For engineers and non-engineers alike.</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 230, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.paper, opacity: 0.6 * ease(f, 44, 54) }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: M.desk }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(30,62,102,0.9) 0%, rgba(11,22,38,1) 65%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={130} f={f} at={0} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 820 }}>
        <FocusWords lines={["Terraform Deep Dive"]} at={4} size={76} lh={90} color={M.paper} align="center" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 980, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "26px 56px", background: M.paper, color: M.navy, fontFamily: PLEX, fontWeight: 700, fontSize: 68, transform: `scale(${popIn(f, 12, 12)})`, boxShadow: `10px 10px 0 ${M.red}` }}>Follow @{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 230, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.paper, opacity: 0.6 }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

// ---------------- finishing: grain, vignette, letterbox, impacts ----------------

const Finish: React.FC = () => {
  const f = useCurrentFrame();
  const bars = Math.max(
    interpolate(f, [0, S.apply[0] + 6, S.apply[0] + 30], [1, 1, 0], { ...CL, easing: INOUT }),
    interpolate(f, [S.reveal[0] - 4, S.reveal[0] + 10, S.end[0], S.end[0] + 12], [0, 1, 1, 0], { ...CL, easing: INOUT }),
  );
  const flash = IMPACTS.reduce((a, im) => Math.max(a, im.flash * interpolate(f, [im.at, im.at + 2, im.at + 10], [0, 1, 0], CL)), 0);
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 66%, rgba(5,10,20,0.24) 100%)", pointerEvents: "none" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.05, mixBlendMode: "multiply", pointerEvents: "none" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 24} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 0" />
        </filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>
      {flash > 0 && <AbsoluteFill style={{ background: "#FFFFFF", opacity: flash }} />}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 170 * bars, background: "#05080E" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 170 * bars, background: "#05080E" }} />
    </>
  );
};

const Impactful: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  let sx = 0;
  let sy = 0;
  let fringe = 0;
  for (const im of IMPACTS) {
    const t = f - im.at;
    if (t >= 0 && t < 16) {
      const k = 1 - t / 16;
      sx += Math.sin(t * 2.9) * im.amp * k;
      sy += Math.cos(t * 3.4) * im.amp * 0.7 * k;
      fringe = Math.max(fringe, 6 * k);
    }
  }
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${sx}px, ${sy}px)`,
        filter: fringe > 0.5 ? `drop-shadow(${fringe}px 0 0 rgba(217,70,47,0.55)) drop-shadow(${-fringe}px 0 0 rgba(60,120,200,0.55))` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

// ---------------- sound ----------------

const ManualAudio: React.FC = () => (
  <>
    <Audio
      name="Music bed"
      src={staticFile("audio/music.wav")}
      volume={(fr) => interpolate(fr, [0, 10, S.build[1] - 36, S.reveal[0] + 4, S.reveal[0] + 34, MANUAL2D_FRAMES - 40, MANUAL2D_FRAMES], [0, 0.34, 0.34, 0.06, 0.42, 0.42, 0], CL)}
    />
    {(["field", "lock", "drift", "secret", "graph", "policy", "montage", "build"] as B[]).map((b) => (
      <Sfx key={b} at={S[b][0] - 4} src="whoosh" volume={0.4} dur={25} />
    ))}
    <Sfx at={S.hook[0] + 2} src="boom" volume={0.7} dur={48} />
    <Sfx at={S.hook[0] + 22} src="glitch" volume={0.35} dur={20} />
    <Sfx at={S.hook[0] + 24} src="whoosh" volume={0.45} dur={25} />
    {[2, 5, 8, 11, 14].map((a) => (
      <Sfx key={`c${a}`} at={S.apply[0] + a} src="click" volume={0.3} dur={8} />
    ))}
    <Sfx at={S.field[0] + 34} src="tick" volume={0.45} dur={10} />
    <Sfx at={S.destroy[0] - 4} src="whoosh" volume={0.45} dur={25} />
    <Sfx at={IMPACTS[0].at - 1} src="boom" volume={0.75} dur={48} />
    <Sfx at={S.lock[0] + 44} src="lock" volume={0.65} dur={20} />
    <Sfx at={S.lock[0] + 46} src="denied" volume={0.35} dur={20} />
    <Sfx at={S.drift[0] + 40} src="glitch" volume={0.3} dur={20} />
    <Sfx at={S.drift[0] + 62} src="tick" volume={0.45} dur={10} />
    <Sfx at={S.secret[0] + 44} src="denied" volume={0.45} dur={20} />
    {[8, 24, 40].map((a) => (
      <Sfx key={`g${a}`} at={S.graph[0] + a} src="tick" volume={0.45} dur={10} />
    ))}
    <Sfx at={S.policy[0] + 46} src="stamp" volume={0.7} dur={20} />
    <Sfx at={S.policy[0] + 46} src="boom" volume={0.3} dur={40} />
    {TOPICS.map((_, i) => (
      <Sfx key={`m${i}`} at={S.montage[0] + i * MONTAGE_LEN} src="kick" volume={0.5} dur={18} />
    ))}
    {[16, 28, 40, 52].map((a) => (
      <Sfx key={`d${a}`} at={S.build[0] + a + 8} src="kick" volume={0.4} dur={18} />
    ))}
    <Sfx at={S.reveal[0] - 84} src="riser" volume={0.6} dur={90} />
    {BLOCK_AT.map((a) => (
      <Sfx key={`lb${a}`} at={S.reveal[0] + a + 11} src="kick" volume={0.5} dur={18} />
    ))}
    <Sfx at={S.reveal[0] + 34} src="boom" volume={0.6} dur={48} />
    <Sfx at={S.reveal[0] + 58} src="whoosh" volume={0.25} dur={25} />
    <Sfx at={S.reveal[0] + 80} src="boom" volume={0.4} dur={48} />
    <Sfx at={S.end[0] + 12} src="ding" volume={0.3} dur={40} />
  </>
);

// ---------------- timeline ----------------
const SCENES: [B, React.FC][] = [
  ["hook", Hook],
  ["apply", Apply],
  ["field", Field],
  ["destroy", Destroy],
  ["lock", Lock],
  ["drift", Drift],
  ["secret", Secret],
  ["graph", Graph],
  ["policy", Policy],
  ["montage", Montage],
  ["build", Build],
  ["reveal", Reveal],
];

export const ManualTrailer2D: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: M.desk }}>
    <svg width={0} height={0} style={{ position: "absolute" }}>
      {WHIP.map((n) => (
        <filter key={n} id={`whip${n}`} x="-20%" y="0" width="140%" height="100%">
          <feGaussianBlur stdDeviation={`${n} 0`} />
        </filter>
      ))}
    </svg>
    <Impactful>
      {SCENES.map(([b, Scene]) => (
        <Sequence key={b} name={b} from={S[b][0]} durationInFrames={S[b][1] - S[b][0]}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="end" from={S.end[0]} durationInFrames={S.end[1] - S.end[0]}>
        <End handle={handle} />
      </Sequence>
    </Impactful>
    <Finish />
    <ManualAudio />
  </AbsoluteFill>
);
