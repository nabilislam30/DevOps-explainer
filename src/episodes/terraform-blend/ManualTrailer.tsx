import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BACK, CL } from "../../components/anim";
import { BRAND } from "../../brand";
import { MONO, PLEX, TerraformMark, ease, popIn } from "./look";
import { TrailerAudio } from "./ComicTrailer";
import { Beat, DISCLAIMER, HEAD, Line, OUT, PROVIDERS, TB, TOPICS, TOPIC_LEN, Tone } from "./trailerData";

// The Terraform trailer as a 1980s computer manual, in the colours of the chosen style frame
// (styles7/style1.jpg). One layout system for every page:
//   tag (mono, red) → headline (Plex Sans Bold, navy, line by line) → short red double rule
//   → one figure centred in the page → one caption.
// The grid paper stays put; content builds in, lives (slow push, typing, pulses), then lifts away.

const M = {
  paper: "#F1E9D8",
  card: "#FBF7EE",
  grid: "rgba(30,62,102,0.10)",
  gridMajor: "rgba(30,62,102,0.18)",
  navy: "#1E3E66",
  navySoft: "#5D7595",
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
const X = 72; // page margin
const W = 1080 - 2 * X;
const SMOOTH = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const tone = (t?: Tone) => (t === "red" ? M.hot : t === "green" ? M.green : t === "dim" ? M.dimText : M.text);

// ---------------- page system ----------------

const Paper: React.FC = () => {
  const f = useCurrentFrame();
  const drift = f * 0.12;
  return (
    <AbsoluteFill
      style={{
        background: M.paper,
        backgroundImage: `linear-gradient(${M.grid} 1px, transparent 1px), linear-gradient(90deg, ${M.grid} 1px, transparent 1px), linear-gradient(${M.gridMajor} 1.5px, transparent 1.5px), linear-gradient(90deg, ${M.gridMajor} 1.5px, transparent 1.5px)`,
        backgroundSize: "30px 30px, 30px 30px, 150px 150px, 150px 150px",
        backgroundPosition: `0 ${drift}px, 0 ${drift}px, 0 ${drift}px, 0 ${drift}px`,
      }}
    />
  );
};

// Every beat: a slow push while it is on screen, and a clean lift-away at the end
const Shot: React.FC<{ children: React.ReactNode; out?: boolean; dy?: number }> = ({ children, out = true, dy = 60 }) => {
  const f = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const push = 1 + 0.025 * (f / d);
  const o = out ? interpolate(f, [d - 9, d - 1], [1, 0], CL) : 1;
  const y = out ? interpolate(f, [d - 9, d - 1], [0, -28], CL) : 0;
  return <AbsoluteFill style={{ opacity: o, transform: `translateY(${y + dy}px) scale(${push})`, transformOrigin: "540px 900px" }}>{children}</AbsoluteFill>;
};

// Lines slide up out of a mask, one after another
const MaskLines: React.FC<{ lines: string[]; at: number; style: React.CSSProperties; lh: number; stagger?: number }> = ({ lines, at, style, lh, stagger = 4 }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {lines.map((l, i) => {
        const p = interpolate(f, [at + i * stagger, at + i * stagger + 12], [1, 0], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) });
        return (
          <div key={l} style={{ height: lh, overflow: "hidden" }}>
            <div style={{ transform: `translateY(${p * lh}px)` }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
};

const Header: React.FC<{ tag: string; title?: string[]; at?: number; top?: number }> = ({ tag, title, at = 0, top = 150 }) => {
  const f = useCurrentFrame();
  const lh = 96;
  const rulesY = top + 60 + (title ? title.length * lh + 28 : 0);
  return (
    <>
      <div style={{ position: "absolute", left: X, top, fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: M.red, clipPath: `inset(0 ${(1 - ease(f, at, at + 12)) * 100}% 0 0)` }}>{tag}</div>
      {title && <MaskLines lines={title} at={at + 3} lh={lh} style={{ position: "absolute", left: X - 4, right: X, top: top + 52, fontFamily: PLEX, fontWeight: 700, fontSize: 86, letterSpacing: -2, color: M.navy, lineHeight: `${lh}px` }} />}
      <div style={{ position: "absolute", left: X, top: rulesY, width: 200 * ease(f, at + 8, at + 22), height: 8, background: M.red }} />
      <div style={{ position: "absolute", left: X, top: rulesY + 16, width: 130 * ease(f, at + 11, at + 25), height: 8, background: M.red }} />
    </>
  );
};

const Caption: React.FC<{ at: number; top: number; children: React.ReactNode }> = ({ at, top, children }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: X,
        right: X,
        top,
        paddingLeft: 30,
        borderLeft: `8px solid ${M.red}`,
        fontFamily: PLEX,
        fontSize: 42,
        lineHeight: 1.32,
        color: M.navy,
        opacity: ease(f, at, at + 10),
        transform: `translateY(${(1 - ease(f, at, at + 14)) * 26}px)`,
      }}
    >
      {children}
    </div>
  );
};

// Beige terminal with a navy screen. Lines type in; highlighted lines get a red bar.
const Crt: React.FC<{ lines: Line[]; at: number; per?: number; top: number; size?: number; label?: string; hi?: number; hiAt?: number }> = ({
  lines,
  at,
  per = 6,
  top,
  size = 30,
  label,
  hi,
  hiAt = 999,
}) => {
  const f = useCurrentFrame();
  const lh = Math.round(size * 1.55);
  const inP = at <= 4 ? 1 : ease(f, at - 10, at);
  const lastShown = lines.reduce((acc, _, i) => (f >= (i === 0 ? at : at + 12 + i * per) ? i : acc), 0);
  return (
    <div style={{ position: "absolute", left: X, width: W, top, opacity: inP, transform: `translateY(${(1 - inP) * 30}px) scale(${0.97 + 0.03 * inP})` }}>
      {label && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: M.navy, marginBottom: 12 }}>{label}</div>}
      <div style={{ padding: 20, background: `linear-gradient(180deg, ${M.bezel}, #CEC3AE)`, borderRadius: 28, border: `4px solid ${M.navy}`, boxShadow: `0 9px 0 ${M.bezelDark}, 0 13px 0 ${M.navy}` }}>
        <div style={{ position: "relative", background: M.screen, borderRadius: 16, padding: "22px 24px", boxShadow: "inset 0 0 50px rgba(0,0,0,0.5)", overflow: "hidden" }}>
          {lines.map((segs, i) => {
            const la = i === 0 ? at : at + 12 + i * per;
            const full = segs.map((s) => s[0]).join("");
            const typed = i === 0 ? Math.floor(Math.max(0, f - la) * 1.3) : f >= la ? full.length : 0;
            let used = 0;
            const lit = hi === i ? ease(f, hiAt, hiAt + 10) : 0;
            const cursor = i === lastShown && (i > 0 || typed >= full.length ? Math.floor(f / 8) % 2 === 0 : true);
            return (
              <div key={i} style={{ position: "relative", height: lh, fontFamily: MONO, fontSize: size, lineHeight: `${lh}px`, whiteSpace: "pre" }}>
                {lit > 0 && <div style={{ position: "absolute", left: -14, top: 0, bottom: 0, width: `calc(${lit * 100}% + 28px)`, background: "rgba(255,122,102,0.22)", borderLeft: `6px solid ${M.hot}` }} />}
                {segs.map(([t, tn], j) => {
                  const take = Math.max(0, Math.min(t.length, typed - used));
                  used += t.length;
                  return (
                    <span key={j} style={{ position: "relative", color: tone(tn), fontWeight: tn === "bold" || tn === "red" ? 700 : 500 }}>
                      {t.slice(0, take)}
                    </span>
                  );
                })}
                {cursor && <span style={{ position: "relative", color: M.green }}>▌</span>}
              </div>
            );
          })}
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 4px)", pointerEvents: "none" }} />
        </div>
      </div>
    </div>
  );
};

const Num: React.FC<{ n: number | string; at: number; x: number; y: number; size?: number; pulse?: boolean }> = ({ n, at, x, y, size = 54, pulse }) => {
  const f = useCurrentFrame();
  const s = popIn(f, at, 10) * (pulse && f > at + 10 ? 1 + 0.06 * Math.sin((f - at) / 4) : 1);
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        background: M.red,
        color: M.paper,
        fontFamily: PLEX,
        fontWeight: 700,
        fontSize: size * 0.54,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `scale(${s})`,
        boxShadow: `0 0 0 5px ${M.paper}`,
      }}
    >
      {n}
    </div>
  );
};

const Box: React.FC<{ x: number; y: number; w: number; h: number; at: number; children: React.ReactNode; size?: number; mono?: boolean; dark?: boolean }> = ({
  x,
  y,
  w,
  h,
  at,
  children,
  size = 40,
  mono = true,
  dark,
}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        background: dark ? M.navy : M.card,
        border: `5px solid ${M.navy}`,
        boxShadow: `8px 8px 0 rgba(30,62,102,0.22)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: mono ? MONO : PLEX,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.2,
        color: dark ? M.paper : M.navy,
        transform: `scale(${popIn(f, at, 12)})`,
      }}
    >
      {children}
    </div>
  );
};

// Line that draws itself; optional arrowhead and a pulse that travels along it
const Wire: React.FC<{ d: string; at: number; head?: boolean; pulse?: boolean; color?: string }> = ({ d, at, head = true, pulse, color = M.navy }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 12);
  const t = ((f - at - 12) % 30) / 30;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <marker id={`h${at}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} markerEnd={head && p > 0.97 ? `url(#h${at})` : undefined} />
      {pulse && f > at + 12 && <path d={d} fill="none" stroke={M.red} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="0.06 0.94" strokeDashoffset={-t} />}
    </svg>
  );
};

// ---------------- beats ----------------

const Apply: React.FC = () => (
  <Shot>
    <Header tag="FRIDAY, 4:52 P.M." title={["One small", "change."]} at={-30} />
    <Crt lines={OUT.apply} at={4} per={8} top={760} size={31} />
  </Shot>
);

const Field: React.FC = () => {
  const f = useCurrentFrame();
  const rowY = 600 + 20 + 22 + 4 * 36 + 18; // highlighted plan line
  return (
    <Shot>
      <Header tag="02 — THE PLAN" title={HEAD.field} />
      <Crt lines={OUT.plan} at={6} per={3} top={600} size={23} hi={4} hiAt={40} />
      <Num n={1} at={42} x={X} y={rowY} size={50} pulse />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={`M${X},${rowY + 30} L${X},1130`} stroke={M.red} strokeWidth={5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease(f, 46, 56)} />
      </svg>
      <Caption at={52} top={1130}>
        <span style={{ fontFamily: MONO, fontWeight: 700, color: M.red, fontSize: 36 }}># forces replacement</span>
        <br />
        This field can't change in place, so Terraform replaces the whole database.
      </Caption>
    </Shot>
  );
};

const Destroy: React.FC = () => {
  const f = useCurrentFrame();
  const fit = interpolate(f, [0, 120], [1.0, 1.07], { ...CL, easing: SMOOTH });
  const shake = f > 32 && f < 46 ? Math.sin((f - 32) * 2.6) * 9 * (1 - (f - 32) / 14) : 0;
  const flash = interpolate(f, [32, 34, 44], [0, 0.35, 0], CL);
  const K = 1080 / 1152;
  const ring = (x: number, y: number, at: number) => {
    const s = popIn(f, at, 12) * (1 + 0.07 * Math.sin((f - at) / 4));
    return <div style={{ position: "absolute", left: x * K - 50, top: y * K - 50, width: 100, height: 100, borderRadius: 50, border: `6px solid ${M.red}`, transform: `scale(${f > at ? s : 0})` }} />;
  };
  return (
    <Shot dy={0}>
      <AbsoluteFill style={{ opacity: ease(f, 0, 6), transform: `translateX(${shake}px) scale(${fit})`, transformOrigin: "540px 760px" }}>
        <Img src={staticFile("tf-blend/manual.jpg")} style={{ width: 1080, height: 1920 }} />
        {ring(718, 838, 48)}
        {ring(1047, 918, 60)}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: M.red, opacity: flash, mixBlendMode: "multiply" }} />
      <div
        style={{
          position: "absolute",
          left: X,
          right: X,
          top: 1590,
          padding: "26px 34px 30px",
          background: M.card,
          border: `5px solid ${M.navy}`,
          boxShadow: `10px 10px 0 rgba(30,62,102,0.25)`,
          transform: `translateY(${(1 - ease(f, 8, 22)) * 340}px)`,
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 6, color: M.red }}>03 — REPLACEMENT</div>
        <MaskLines lines={HEAD.destroy!} at={14} lh={70} style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 60, letterSpacing: -1, color: M.navy, lineHeight: "70px", marginTop: 8 }} />
      </div>
    </Shot>
  );
};

// Padlock in navy line work; the shackle drops shut at `at`
const Padlock: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [at - 4, at + 2], [-34, 0], { ...CL, easing: BACK });
  const shut = f >= at;
  const s = popIn(f, 20, 12);
  return (
    <svg width={220} height={260} style={{ position: "absolute", left: x - 110, top: y, transform: `scale(${s})` }}>
      <path d={`M60,${118 + drop} V${78 + drop} a50,50 0 0 1 100,0 V${118 + drop}`} fill="none" stroke={M.navy} strokeWidth={16} strokeLinecap="round" />
      <rect x={30} y={112} width={160} height={130} rx={14} fill={shut ? M.red : M.card} stroke={M.navy} strokeWidth={8} />
      <circle cx={110} cy={168} r={14} fill={shut ? M.paper : M.navy} />
      <rect x={104} y={172} width={12} height={34} rx={4} fill={shut ? M.paper : M.navy} />
    </svg>
  );
};

const Lock: React.FC = () => (
  <Shot>
    <Header tag="04 — STATE LOCKING" title={HEAD.lock} />
    <Crt lines={OUT.lock1} at={10} per={10} top={600} size={33} label="ENGINEER 1" />
    <Crt lines={OUT.lock2} at={16} per={18} top={940} size={33} label="ENGINEER 2" />
    <Padlock at={46} x={540} y={1200} />
    <Caption at={58} top={1500}>
      The state is locked while one run uses it. The second run has to wait.
    </Caption>
  </Shot>
);

const Drift: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <Header tag="05 — DRIFT" title={HEAD.drift} />
      <Crt lines={OUT.drift} at={8} per={5} top={600} size={29} hi={5} hiAt={52} />
      <Box x={X} y={1080} w={400} h={170} at={58} size={32}>
        <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 600, letterSpacing: 4 }}>THE CODE</span>
        t3.small
      </Box>
      <Box x={1080 - X - 400} y={1080} w={400} h={170} at={64} size={32}>
        <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 600, letterSpacing: 4 }}>THE SERVER</span>
        <span style={{ color: M.red }}>t3.large</span>
      </Box>
      <div style={{ position: "absolute", left: 500, top: 1110, width: 80, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 90, color: M.red, transform: `scale(${popIn(f, 70, 10)})` }}>≠</div>
      <Caption at={74} top={1360}>
        The real server no longer matches the code. That gap is called drift.
      </Caption>
    </Shot>
  );
};

const Secret: React.FC = () => {
  const f = useCurrentFrame();
  const LH = 62;
  const TOP = 610;
  const target = 5;
  const scan = interpolate(f, [12, 44], [0, target], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 2) });
  const hit = ease(f, 46, 52);
  return (
    <Shot>
      <Header tag="06 — SECRETS IN STATE" title={HEAD.secret} />
      <div style={{ position: "absolute", left: X, top: TOP - 46, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: M.navy, opacity: ease(f, 6, 12) }}>terraform.tfstate</div>
      <div style={{ position: "absolute", left: X, width: W, top: TOP, padding: "26px 34px", boxSizing: "border-box", border: `4px dashed ${M.navy}`, background: M.card, opacity: ease(f, 6, 14) }}>
        {/* scanner */}
        <div style={{ position: "absolute", left: 10, right: 10, top: 26 + scan * LH, height: LH, border: `5px solid ${M.red}`, background: `rgba(217,70,47,${0.06 + 0.12 * hit})`, opacity: ease(f, 10, 14) }} />
        {OUT.state.map((segs, i) => {
          const t = segs[0][0];
          const red = i === target;
          return (
            <div key={i} style={{ position: "relative", height: LH, fontFamily: MONO, fontSize: 38, lineHeight: `${LH}px`, whiteSpace: "pre", color: red && hit > 0.5 ? M.red : M.navy, fontWeight: red && hit > 0.5 ? 700 : 500, opacity: ease(f, 8 + i * 2, 14 + i * 2) * (1 - 0.5 * hit * (red ? 0 : 1)) }}>
              {t}
            </div>
          );
        })}
      </div>
      <Caption at={58} top={1260}>
        State keeps every attribute, secrets included, in plain text.
      </Caption>
    </Shot>
  );
};

const Graph: React.FC = () => {
  const at = (s: number) => 8 + (s - 1) * 18;
  return (
    <Shot>
      <Header tag="07 — THE DEPENDENCY GRAPH" title={HEAD.graph} />
      <Wire d="M540,700 L540,808" at={at(2) - 10} pulse />
      <Wire d="M470,930 L300,1060" at={at(3) - 10} pulse />
      <Wire d="M610,930 L780,1060" at={at(3) - 10} pulse />
      <Box x={390} y={580} w={300} h={120} at={at(1)}>vpc</Box>
      <Box x={390} y={810} w={300} h={120} at={at(2)}>subnet</Box>
      <Box x={150} y={1064} w={300} h={120} at={at(3)}>web</Box>
      <Box x={630} y={1064} w={300} h={120} at={at(3)}>db</Box>
      <Num n={1} at={at(1) + 4} x={390} y={580} />
      <Num n={2} at={at(2) + 4} x={390} y={810} />
      <Num n={3} at={at(3) + 4} x={150} y={1064} />
      <Num n={3} at={at(3) + 4} x={630} y={1064} />
      <Caption at={64} top={1300}>
        Each arrow is a dependency. Web and db don't need each other, so they are built at the same time.
      </Caption>
    </Shot>
  );
};

const Providers: React.FC = () => {
  const bw = 168;
  const gap = (W - 5 * bw) / 4;
  return (
    <Shot>
      <Header tag="08 — PROVIDERS" title={HEAD.providers} />
      <Crt lines={OUT.init.slice(0, 4)} at={10} per={5} top={1130} size={29} />
      <Box x={290} y={580} w={500} h={120} at={8} size={36} mono={false} dark>
        TERRAFORM CORE
      </Box>
      {PROVIDERS.map((p, i) => {
        const x = X + i * (bw + gap);
        return (
          <React.Fragment key={p}>
            <Wire d={`M540,700 L${x + bw / 2},${852}`} at={46 + i * 5} pulse />
            <Box x={x} y={856} w={bw} h={150} at={52 + i * 5} size={27} mono={false}>
              {p}
              <span style={{ fontWeight: 500, fontSize: 22, marginTop: 4 }}>provider</span>
            </Box>
          </React.Fragment>
        );
      })}
    </Shot>
  );
};

const Fork: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <Header tag="09 — OPENTOFU" title={HEAD.fork} />
      <Box x={330} y={580} w={420} h={110} at={6} size={38}>Terraform</Box>
      <Wire d="M540,690 L540,880" at={14} head={false} />
      <Wire d="M540,880 C540,980 300,960 300,1080" at={34} />
      <Wire d="M540,880 C540,980 780,960 780,1080" at={40} />
      <div style={{ position: "absolute", left: 540 - 22, top: 880 - 22, width: 44, height: 44, borderRadius: 22, background: M.red, boxShadow: `0 0 0 6px ${M.paper}`, transform: `scale(${popIn(f, 26, 10)})` }} />
      <div style={{ position: "absolute", left: 590, top: 820, width: 420, fontFamily: PLEX, fontSize: 30, lineHeight: 1.3, color: M.navy, opacity: ease(f, 28, 38) }}>
        <b style={{ color: M.red }}>August 2023</b>
        <br />
        The licence changes from MPL 2.0 to BUSL 1.1.
      </div>
      <Box x={110} y={1084} w={380} h={170} at={48} size={36}>
        Terraform
        <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 500, marginTop: 6 }}>BUSL 1.1</span>
      </Box>
      <Box x={590} y={1084} w={380} h={170} at={54} size={36}>
        OpenTofu
        <span style={{ fontFamily: PLEX, fontSize: 26, fontWeight: 500, marginTop: 6 }}>MPL 2.0</span>
      </Box>
      <Caption at={66} top={1360}>
        OpenTofu is the open-source fork, run by the Linux Foundation.
      </Caption>
    </Shot>
  );
};

const Policy: React.FC = () => {
  const f = useCurrentFrame();
  const STAMP = 46;
  const s = interpolate(f, [STAMP, STAMP + 6], [2.2, 1], { ...CL, easing: BACK });
  return (
    <Shot>
      <Header tag="10 — POLICY AS CODE" title={HEAD.policy} />
      <Crt lines={OUT.policy} at={8} per={5} top={600} size={30} hi={3} hiAt={36} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1010,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            padding: "8px 44px 12px",
            border: `11px solid ${M.red}`,
            fontFamily: PLEX,
            fontWeight: 700,
            fontSize: 130,
            letterSpacing: 12,
            color: M.red,
            transform: `rotate(-6deg) scale(${s})`,
            opacity: f >= STAMP ? 0.95 : 0,
          }}
        >
          BLOCKED
        </div>
      </div>
      <Caption at={58} top={1330}>
        A policy reads the plan and stops it before anything is built: no public buckets.
      </Caption>
    </Shot>
  );
};

const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const step = Math.floor(f / TOPIC_LEN);
  const pos = step === 0 ? 0 : Math.min(TOPICS.length - 1, step - 1 + ease(f - step * TOPIC_LEN, 0, 8));
  const CY = 1060;
  const GAP = 150;
  return (
    <Shot>
      <Header tag="11 — IN THIS SERIES" title={["Coming up in", "the series"]} />
      <div style={{ position: "absolute", left: X, top: CY - 58, width: 12, height: 116, background: M.red, transform: `scaleY(${ease(f, 4, 12)})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, height: 1060, overflow: "hidden", maskImage: "linear-gradient(transparent, black 22%, black 78%, transparent)" }}>
        {TOPICS.map(([w], i) => {
          const d = i - pos;
          const ad = Math.abs(d);
          const s = Math.max(0.62, 1 - ad * 0.2);
          return (
            <div
              key={w}
              style={{
                position: "absolute",
                left: X + 44,
                top: CY - 560 + d * GAP - 60,
                height: 120,
                display: "flex",
                alignItems: "center",
                gap: 28,
                transform: `scale(${s})`,
                transformOrigin: "left center",
                opacity: Math.max(0, 1 - ad * 0.32) * ease(f, 2 + i, 10 + i),
              }}
            >
              <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: M.red, width: 80 }}>{String(i + 1).padStart(2, "0")}</span>
              <span style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 104, letterSpacing: -2, color: M.navy, whiteSpace: "nowrap" }}>{w}</span>
            </div>
          );
        })}
      </div>
    </Shot>
  );
};

// Isometric slab in navy line work
const Slab: React.FC<{ cx: number; cy: number; w: number; h: number; d: number; at: number; top?: string }> = ({ cx, cy, w, h, d, at, top = M.card }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [at, at + 14], [-260, 0], { ...CL, easing: BACK });
  return (
    <g transform={`translate(0 ${drop})`} opacity={ease(f, at, at + 4)}>
      <polygon points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx - w},${cy + d}`} fill={M.slab} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx + w},${cy + d}`} fill={M.slabDark} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`} fill={top} stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};
const Label: React.FC<{ at: number; text: string; x: number; y: number; to: [number, number] }> = ({ at, text, x, y, to }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 10);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={`M${x},${y} L${to[0]},${to[1]}`} stroke={M.navy} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        <circle cx={to[0]} cy={to[1]} r={9 * p} fill={M.red} />
      </svg>
      <div style={{ position: "absolute", left: x - (x > 540 ? 0 : 200), width: 200, top: y - 40, textAlign: x > 540 ? "left" : "right", fontFamily: MONO, fontWeight: 700, fontSize: 32, color: M.navy, opacity: p }}>{text}</div>
    </>
  );
};
const Build: React.FC = () => {
  const f = useCurrentFrame();
  const L = [26, 44, 62, 80];
  const SWAP = 112;
  const second = f >= SWAP;
  return (
    <Shot>
      {!second ? (
        <Header tag="12 — INFRASTRUCTURE AS CODE" title={["It starts with a few", "lines of code."]} />
      ) : (
        <Sequence from={SWAP} layout="none">
          <Header tag="12 — INFRASTRUCTURE AS CODE" title={["Terraform turns it into", "real infrastructure."]} />
        </Sequence>
      )}
      <div style={{ position: "absolute", left: X, width: W, top: 600, padding: "22px 30px", boxSizing: "border-box", border: `4px dashed ${M.navy}`, background: M.card, opacity: ease(f, 6, 14) }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: M.navy, marginBottom: 8 }}>main.tf</div>
        {OUT.code.map((segs, i) => (
          <div key={i} style={{ fontFamily: MONO, fontSize: 30, lineHeight: 1.6, whiteSpace: "pre", opacity: ease(f, L[i] - 10, L[i] - 2), background: `rgba(217,70,47,${0.14 * interpolate(f, [L[i] - 2, L[i] + 2, L[i] + 16], [0, 1, 0], CL)})` }}>
            {segs.map(([t, tn], j) => (
              <span key={j} style={{ color: tn === "dim" ? M.navySoft : M.navy, fontWeight: tn === "bold" ? 700 : 500 }}>
                {t}
              </span>
            ))}
          </div>
        ))}
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <Slab cx={540} cy={1400} w={400} h={200} d={36} at={L[0]} />
        <Slab cx={540} cy={1370} w={270} h={135} d={28} at={L[1]} />
        <g>
          <Slab cx={450} cy={1300} w={60} h={30} d={110} at={L[2]} />
        </g>
        <g opacity={ease(f, L[3], L[3] + 4)} transform={`translate(0 ${interpolate(f, [L[3], L[3] + 14], [-260, 0], { ...CL, easing: BACK })})`}>
          <ellipse cx={640} cy={1360} rx={66} ry={22} fill={M.slabDark} stroke={M.navy} strokeWidth={5} />
          <rect x={574} y={1250} width={132} height={110} fill={M.slab} />
          <path d="M574,1250 L574,1360 M706,1250 L706,1360" stroke={M.navy} strokeWidth={5} />
          <ellipse cx={640} cy={1250} rx={66} ry={22} fill={M.card} stroke={M.navy} strokeWidth={5} />
        </g>
      </svg>
      <Label at={SWAP + 6} text="vpc" x={260} y={1690} to={[300, 1520]} />
      <Label at={SWAP + 10} text="subnet" x={860} y={1250} to={[760, 1350]} />
      <Label at={SWAP + 14} text="web" x={260} y={1170} to={[420, 1250]} />
      <Label at={SWAP + 18} text="db" x={840} y={1150} to={[690, 1230]} />
    </Shot>
  );
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Shot dy={0}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={200} f={f} at={4} />
      </div>
      <MaskLines lines={["TERRAFORM"]} at={20} lh={190} style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 176, letterSpacing: -5, color: M.navy, lineHeight: "190px" }} />
      <div style={{ position: "absolute", left: 540 - 380 * ease(f, 28, 42), width: 760 * ease(f, 28, 42), top: 768, height: 12, background: M.red }} />
      <div style={{ position: "absolute", left: 540 - 380 * ease(f, 31, 45), width: 760 * ease(f, 31, 45), top: 792, height: 12, background: M.red }} />
      <MaskLines lines={["Deep Dive"]} at={34} lh={160} style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 140, letterSpacing: -4, color: M.red, lineHeight: "160px" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1010, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 8, color: M.navy, opacity: ease(f, 44, 54) }}>16 CLIPS · FOUR SEASONS</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1190, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 104, letterSpacing: -2, color: M.navy, transform: `scale(${popIn(f, 56, 12)})` }}>Coming soon.</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1340, textAlign: "center", fontFamily: PLEX, fontSize: 42, color: M.navy, opacity: ease(f, 76, 90) }}>For engineers and non-engineers alike.</div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 120, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.navy, opacity: 0.75 * ease(f, 30, 40) }}>{DISCLAIMER}</div>
    </Shot>
  );
};

const End: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <Shot out={false} dy={0}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={130} f={f} at={2} />
      </div>
      <MaskLines lines={["Terraform Deep Dive"]} at={8} lh={90} style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 76, letterSpacing: -1.5, color: M.navy, lineHeight: "90px" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 980, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "26px 56px", background: M.navy, color: M.paper, fontFamily: PLEX, fontWeight: 700, fontSize: 68, transform: `scale(${popIn(f, 16, 12)})`, boxShadow: `10px 10px 0 ${M.red}` }}>Follow @{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 120, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.navy, opacity: 0.75 }}>{DISCLAIMER}</div>
    </Shot>
  );
};

// ---------------- timeline ----------------
const SCENES: [Beat, React.FC][] = [
  ["apply", Apply],
  ["field", Field],
  ["destroy", Destroy],
  ["lock", Lock],
  ["drift", Drift],
  ["secret", Secret],
  ["graph", Graph],
  ["providers", Providers],
  ["fork", Fork],
  ["policy", Policy],
  ["montage", Montage],
  ["build", Build],
  ["reveal", Reveal],
];

export const ManualTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: M.paper }}>
    <Paper />
    {SCENES.map(([b, Scene]) => (
      <Sequence key={b} name={b} from={TB[b][0]} durationInFrames={TB[b][1] - TB[b][0]}>
        <Scene />
      </Sequence>
    ))}
    <Sequence name="end" from={TB.end[0]} durationInFrames={TB.end[1] - TB.end[0]}>
      <End handle={handle} />
    </Sequence>
    <TrailerAudio />
  </AbsoluteFill>
);
