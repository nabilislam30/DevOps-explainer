import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { CL, appear, fadeIn, pop } from "../../components/anim";
import { Caption } from "../../components/Caption";
import { EpisodeShell, Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { Server } from "../../components/Icons";
import { Mover, Nope, Panel, Tag, Tick } from "../../components/Kit";
import { SceneHeader } from "../../components/SceneHeader";
import { shakeAt, Stamp } from "../../components/Stamp";
import { PaletteName, usePalette, withAlpha } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";

// SYSTEM DESIGN · FIGMA · "Two people, one button, one winner"
// Sources (Figma's own engineering blog): "How Figma's multiplayer technology works";
// "Making multiplayer more reliable" (2022); "Under the hood of Figma's infrastructure".
const T = () => linearTiming({ durationInFrames: 15 });
const CAP = 1250;
const SCENES = [300, 330, 300, 420, 390, 300, 450, 210, 120];
export const FIGMA_FRAMES = SCENES.reduce((a, b) => a + b, 0) - (SCENES.length - 1) * 15 + FOLLOW_FRAMES - FOLLOW_TRANSITION;

const YUSUF = "#3B82F6";
const YAQUB = "#FF8A3D";
const BLUE_BTN = "#2563EB";
const RED_BTN = "#E5484D";

// ---------- shared drawings ----------
const Cursor: React.FC<{ x: number; y: number; color: string; name: string; press?: number }> = ({ x, y, color, name, press = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
    <svg width={44} height={56} viewBox="0 0 40 54" style={{ scale: String(1 - 0.15 * press), transformOrigin: "0 0", filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))" }}>
      <path d="M2,2 L2,44 L12,34.5 L19.5,51 L27,47.5 L19.5,31.5 L33,31.5 Z" fill={color} stroke="#FFFFFF" strokeWidth={3} strokeLinejoin="round" />
    </svg>
    <div style={{ position: "absolute", left: 30, top: 38, padding: "4px 12px", borderRadius: 10, backgroundColor: color, color: "#FFFFFF", fontFamily: DISPLAY, fontWeight: 700, fontSize: 24, whiteSpace: "nowrap" }}>{name}</div>
  </div>
);

// A design canvas with one button on it.
const Canvas: React.FC<{ x: number; y: number; w: number; h: number; btn: string; big?: number; title?: string; children?: React.ReactNode }> = ({
  x,
  y,
  w,
  h,
  btn,
  big = 0,
  title,
  children,
}) => {
  const p = usePalette();
  const bw = 230 + 90 * big;
  const bh = 84 + 26 * big;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 26,
        backgroundColor: "#F4F5F7",
        backgroundImage: "radial-gradient(#D5D9E0 1.6px, transparent 1.6px)",
        backgroundSize: "26px 26px",
        border: `4px solid ${p.line}`,
        overflow: "hidden",
        boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
      }}
    >
      {title ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 44, backgroundColor: "#FFFFFF", borderBottom: "2px solid #E3E6EB", display: "flex", alignItems: "center", padding: "0 16px", gap: 10, fontFamily: MONO, fontSize: 20, color: "#4A5160" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c }} />
          ))}
          <span style={{ marginLeft: 8 }}>{title}</span>
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: w / 2 - bw / 2,
          top: (title ? 44 : 0) + (h - (title ? 44 : 0)) / 2 - bh / 2,
          width: bw,
          height: bh,
          borderRadius: 18,
          backgroundColor: btn,
          color: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 34 + 8 * big,
          boxShadow: `0 10px 24px ${withAlpha(btn, 0.4)}`,
        }}
      >
        Buy now
      </div>
      {children}
    </div>
  );
};

const ServerBox: React.FC<{ x: number; y: number; w: number; h: number; at?: number; label: string; sub?: string; color?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({
  x,
  y,
  w,
  h,
  at = 0,
  label,
  sub,
  color,
  style,
  children,
}) => {
  const p = usePalette();
  return (
    <Panel x={x} y={y} w={w} h={h} at={at} color={color ?? p.accent} glow={0.5} style={style}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, height: "100%", padding: "0 24px", boxSizing: "border-box" }}>
        <Server size={70} color={p.ink} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink }}>{label}</div>
          {sub ? <div style={{ fontFamily: DISPLAY, fontSize: 24, color: p.muted, marginTop: 4 }}>{sub}</div> : null}
          {children}
        </div>
      </div>
    </Panel>
  );
};

// ---------- 1 · Hook ----------
const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const CLICK = 120;
  const y = { x: interpolate(f, [20, CLICK - 6], [120, 380], { ...CL, easing: Easing.out(Easing.cubic) }), y: interpolate(f, [20, CLICK - 6], [980, 760], { ...CL, easing: Easing.out(Easing.cubic) }) };
  const s = { x: interpolate(f, [26, CLICK - 6], [900, 600], { ...CL, easing: Easing.out(Easing.cubic) }), y: interpolate(f, [26, CLICK - 6], [1020, 790], { ...CL, easing: Easing.out(Easing.cubic) }) };
  const press = interpolate(f, [CLICK - 3, CLICK, CLICK + 5], [0, 1, 0], CL);
  const half = f >= CLICK + 4;
  const ring = interpolate(f, [CLICK, CLICK + 22], [0, 1], CL);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: p.accent, opacity: fadeIn(f, 0) }}>
        ONE FILE · TWO PEOPLE
      </div>
      <Canvas x={70} y={420} w={940} h={600} btn={half ? "#7C3AED" : "#6B7280"} title="shop-app.fig">
        {half ? (
          <div style={{ position: "absolute", left: 940 / 2 - 115, top: 44 + (556 / 2) - 42, width: 230, height: 84, borderRadius: 18, overflow: "hidden", display: "flex" }}>
            <div style={{ flex: 1, backgroundColor: BLUE_BTN }} />
            <div style={{ flex: 1, backgroundColor: RED_BTN }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: "#FFFFFF" }}>Buy now</div>
          </div>
        ) : null}
      </Canvas>
      {f >= CLICK ? (
        <div style={{ position: "absolute", left: 540 - 180 * ring, top: 720 - 180 * ring, width: 360 * ring, height: 360 * ring, borderRadius: "50%", border: `6px solid ${p.accent}`, opacity: 1 - ring }} />
      ) : null}
      <Cursor x={y.x} y={y.y} color={YUSUF} name="Yusuf" press={press} />
      <Cursor x={s.x} y={s.y} color={YAQUB} name="Yaqub" press={press} />
      <div style={{ position: "absolute", top: 1060, width: "100%", display: "flex", justifyContent: "center", gap: 20, opacity: fadeIn(f, CLICK + 10) }}>
        <Tag color={BLUE_BTN} ink="#FFFFFF" size={28}>
          YUSUF: BLUE
        </Tag>
        <Tag color={RED_BTN} ink="#FFFFFF" size={28}>
          YAQUB: RED
        </Tag>
      </div>
      <Caption from={8} to={95} top={CAP}>
        Yusuf and Yaqub are working on the same Figma design.
      </Caption>
      <Caption from={97} to={215} top={CAP}>
        They click the same button at the same moment. Yusuf turns it <b style={{ color: YUSUF }}>blue</b>, and Yaqub turns it <b style={{ color: RED_BTN }}>red.</b>
      </Caption>
      <Caption from={218} to={298} top={CAP} size={76} weight={700}>
        Only one of them can win.
      </Caption>
      <Sfx at={20} src="whoosh" volume={0.4} />
      <Sfx at={CLICK} src="click" volume={0.7} dur={10} />
      <Sfx at={218} src="boom" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 2 · The click: local first, then the WebSocket ----------
const ClickScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const CLICK = 30;
  const WS = 150;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 1 · THE CLICK" color={p.accent} title="No waiting" />
      <div style={{ position: "absolute", left: 80, top: 450, fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: YUSUF, opacity: fadeIn(f, 0) }}>YUSUF&apos;S SCREEN</div>
      <Canvas x={80} y={490} w={440} h={330} btn={f >= CLICK ? BLUE_BTN : "#6B7280"} />
      <Cursor x={300} y={660} color={YUSUF} name="Yusuf" press={interpolate(f, [CLICK - 3, CLICK, CLICK + 5], [0, 1, 0], CL)} />
      <div style={{ position: "absolute", left: 80, top: 840, width: 440, textAlign: "center", opacity: fadeIn(f, CLICK + 8) }}>
        <Tag color={p.safe} ink="#06080D" size={26}>
          INSTANT · HIS SCREEN
        </Tag>
      </div>

      <ServerBox x={600} y={540} w={400} h={180} at={WS - 20} label="FIGMA SERVERS" sub="the file's program" />
      {/* WebSocket: one long-lived line, messages both ways */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: fadeIn(f, WS) }}>
        <line x1={520} y1={630} x2={600} y2={630} stroke={p.accent} strokeWidth={8} strokeLinecap="round" />
        {[0, 1, 2].map((k) => {
          const t = ((f - WS) / 30 + k / 3) % 1;
          return f >= WS ? <circle key={k} cx={520 + 80 * t} cy={622} r={6} fill={YUSUF} /> : null;
        })}
        {[0, 1].map((k) => {
          const t = ((f - WS) / 30 + k / 2) % 1;
          return f >= WS + 20 ? <circle key={`b${k}`} cx={600 - 80 * t} cy={640} r={6} fill={p.muted} /> : null;
        })}
      </svg>
      <div style={{ position: "absolute", left: 600, top: 750, width: 400, opacity: fadeIn(f, WS + 10) }}>
        <Tag color={p.accent} ink={p.accentInk} size={26}>
          WEBSOCKET
        </Tag>
        <div style={{ marginTop: 12, fontFamily: DISPLAY, fontSize: 32, lineHeight: 1.25, color: p.ink }}>a connection that stays open the whole time</div>
      </div>
      <Mover from={{ x: 300, y: 980 }} to={{ x: 800, y: 980 }} at={WS + 30} dur={34}>
        <Tag color={YUSUF} ink="#FFFFFF" size={24}>
          COLOUR → BLUE
        </Tag>
      </Mover>

      <Caption from={8} to={WS - 6} top={CAP}>
        When Yusuf clicks, the button turns blue on his screen <b style={{ color: p.safe }}>straight away.</b> He doesn&apos;t have to wait.
      </Caption>
      <Caption from={WS - 4} to={328} top={CAP}>
        His change then goes off to Figma through a <b style={{ color: p.accent }}>WebSocket</b>, which is a connection his browser keeps open the whole time.
      </Caption>
      <Sfx at={CLICK} src="click" volume={0.6} dur={10} />
      <Sfx at={CLICK + 2} src="ding" volume={0.35} dur={30} />
      <Sfx at={WS} src="whoosh" volume={0.35} />
      <Sfx at={WS + 30} src="tick" volume={0.35} dur={8} />
    </AbsoluteFill>
  );
};

// ---------- 3 · One program per file ----------
const ProgramScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const files = [
    { name: "shop-app.fig", hot: true },
    { name: "logo-ideas.fig", hot: false },
    { name: "homepage.fig", hot: false },
  ];
  const FINAL = 160;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 2 · THE SERVER" color={p.accent} title="Its own program" />
      <div style={{ position: "absolute", left: 80, top: 450, fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: p.muted, opacity: fadeIn(f, 0) }}>FIGMA&apos;S SERVERS</div>
      {files.map((fl, i) => (
        <Panel key={fl.name} x={80 + i * 320} y={500} w={290} h={210} at={10 + i * 12} color={fl.hot ? p.accent : p.line} glow={fl.hot ? 0.6 : 0}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 10 }}>
            <Server size={64} color={fl.hot ? p.ink : p.muted} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, color: fl.hot ? p.ink : p.muted }}>{fl.name}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 22, color: p.muted }}>its own program</div>
          </div>
        </Panel>
      ))}
      {/* both users connect to the same program */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: fadeIn(f, 60) }}>
        <path d="M200 960 Q200 820 225 712" stroke={YUSUF} strokeWidth={6} fill="none" strokeDasharray="12 8" />
        <path d="M420 960 Q420 820 260 712" stroke={YAQUB} strokeWidth={6} fill="none" strokeDasharray="12 8" />
      </svg>
      <div style={{ position: "absolute", left: 110, top: 960, display: "flex", gap: 40, opacity: fadeIn(f, 60) }}>
        {[
          { n: "Yusuf", c: YUSUF },
          { n: "Yaqub", c: YAQUB },
        ].map((u) => (
          <div key={u.n} style={{ width: 170, padding: "12px 0", textAlign: "center", borderRadius: 16, backgroundColor: withAlpha(u.c, 0.18), border: `3px solid ${u.c}`, fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: p.ink }}>
            {u.n}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 600, top: 950, width: 400, opacity: fadeIn(f, FINAL), scale: String(pop(f, FINAL, 14)) }}>
        <Tag color={p.accent} ink={p.accentInk} size={30}>
          IT HAS THE FINAL SAY
        </Tag>
        <div style={{ marginTop: 12, fontFamily: DISPLAY, fontSize: 28, color: p.muted }}>browsers can&apos;t overrule it</div>
      </div>
      <Caption from={8} to={130} top={CAP}>
        Every Figma file gets its <b style={{ color: p.accent }}>own little program</b> on Figma&apos;s servers.
      </Caption>
      <Caption from={132} to={298} top={CAP}>
        Everyone working in that file talks to the same program, and it has <b style={{ color: p.accent }}>the final say.</b>
      </Caption>
      {[10, 22, 34].map((a) => (
        <Sfx key={a} at={a} src="tick" volume={0.35} dur={8} />
      ))}
      <Sfx at={FINAL} src="stamp" volume={0.4} dur={25} />
    </AbsoluteFill>
  );
};

// ---------- property table ----------
type Row = { k: string; v: string; c?: string; who?: string; at?: number };
const Props: React.FC<{ rows: Row[]; top: number; title: string }> = ({ rows, top, title }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  return (
    <Panel x={80} y={top} w={920} h={90 + rows.length * 96} color={p.line}>
      <div style={{ padding: "22px 30px" }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: p.muted }}>{title}</div>
        {rows.map((r) => {
          const changed = r.at !== undefined && f >= r.at;
          const flash = r.at !== undefined ? interpolate(f, [r.at, r.at + 8, r.at + 30], [0, 1, 0], CL) : 0;
          return (
            <div
              key={r.k}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 16,
                padding: "14px 20px",
                borderRadius: 16,
                backgroundColor: flash > 0 ? withAlpha(r.c ?? p.accent, 0.12 + 0.2 * flash) : p.panel2,
                border: `3px solid ${changed ? r.c ?? p.accent : "transparent"}`,
              }}
            >
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.ink }}>{r.k}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {changed && r.who ? <div style={{ fontFamily: DISPLAY, fontSize: 24, color: p.muted }}>{r.who}</div> : null}
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: changed ? r.c ?? p.accent : p.muted }}>{r.v}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

// ---------- 4 · The rule ----------
const RuleScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const PROPS = 120;
  const DEMO = 230;
  const showChoice = f < PROPS;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 3 · THE RULE" color={p.accent} title="One simple rule" />
      {showChoice ? (
        <div style={{ position: "absolute", left: 80, right: 80, top: 480, display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "22px 26px", borderRadius: 22, backgroundColor: p.panel, border: `3px solid ${p.line}`, ...appear(f, 10, 24) }}>
            <Nope size={56} color={p.danger} ink="#FFFFFF" />
            <div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>The Google Docs method</div>
              <div style={{ fontFamily: DISPLAY, fontSize: 28, color: p.muted }}>complicated: skipped</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "22px 26px", borderRadius: 22, backgroundColor: p.panel, border: `3px solid ${p.accent}`, ...appear(f, 45, 24) }}>
            <Tick size={56} color={p.safe} />
            <div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>One simple rule</div>
              <div style={{ fontFamily: DISPLAY, fontSize: 28, color: p.muted }}>applied to every property</div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ opacity: fadeIn(f, PROPS, 10) }}>
          <Props
            top={460}
            title="THE BUTTON'S PROPERTIES"
            rows={[
              { k: "COLOUR", v: f >= DEMO + 20 ? "BLUE" : "GREY", c: YUSUF, who: "Yusuf", at: DEMO + 20 },
              { k: "SIZE", v: f >= DEMO + 50 ? "LARGE" : "MEDIUM", c: YAQUB, who: "Yaqub", at: DEMO + 50 },
              { k: "POSITION", v: "x 420 · y 300" },
            ]}
          />
          <div style={{ position: "absolute", top: 870, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 16, opacity: fadeIn(f, DEMO + 75), scale: String(pop(f, DEMO + 75, 12)) }}>
            <Tick size={54} color={p.safe} />
            <Tag color={p.safe} ink="#06080D" size={32}>
              NO CLASH · BOTH KEPT
            </Tag>
          </div>
          <Canvas x={340} y={960} w={400} h={230} btn={f >= DEMO + 20 ? BLUE_BTN : "#6B7280"} big={interpolate(f, [DEMO + 50, DEMO + 62], [0, 1], CL)} />
        </div>
      )}
      <Caption from={8} to={PROPS - 4} top={CAP}>
        Figma decided not to use the complicated method Google Docs uses. It went with <b style={{ color: p.accent }}>one simple rule</b> instead.
      </Caption>
      <Caption from={PROPS} to={DEMO - 4} top={CAP}>
        It tracks <b style={{ color: p.accent }}>every property on its own</b>, like colour, size and position.
      </Caption>
      <Caption from={DEMO} to={418} top={CAP}>
        So if Yusuf changes the colour and Yaqub changes the size, <b style={{ color: p.safe }}>there&apos;s no clash, and both are kept.</b>
      </Caption>
      <Sfx at={10} src="denied" volume={0.3} dur={12} />
      <Sfx at={45} src="ding" volume={0.35} dur={30} />
      <Sfx at={DEMO + 20} src="tick" volume={0.4} dur={8} />
      <Sfx at={DEMO + 50} src="tick" volume={0.4} dur={8} />
      <Sfx at={DEMO + 75} src="ding" volume={0.4} dur={35} />
    </AbsoluteFill>
  );
};

// ---------- 5 · The clash: last one wins ----------
const ClashScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const SEND = 40;
  const Y_ARR = SEND + 34;
  const S_ARR = SEND + 52;
  const BROADCAST = 200;
  const colour = f >= S_ARR ? "RED" : f >= Y_ARR ? "BLUE" : "GREY";
  const colourC = f >= S_ARR ? RED_BTN : f >= Y_ARR ? BLUE_BTN : p.muted;
  const final = f >= BROADCAST + 20 ? RED_BTN : null;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 3 · THE CLASH" color={p.accent} title="Last one wins" />
      <ServerBox x={240} y={460} w={600} h={190} at={0} label="SHOP-APP.FIG PROGRAM" sub="receives changes in order">
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontFamily: MONO, fontSize: 26, color: p.muted }}>COLOUR =</div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: colourC, scale: String(1 + 0.2 * interpolate(f, [S_ARR, S_ARR + 6, S_ARR + 18], [0, 1, 0], CL)) }}>{colour}</div>
        </div>
      </ServerBox>
      {/* two changes race to the server */}
      <Mover from={{ x: 230, y: 1000 }} to={{ x: 440, y: 650 }} at={SEND} dur={34}>
        <Tag color={YUSUF} ink="#FFFFFF" size={24}>
          COLOUR → BLUE · 1st
        </Tag>
      </Mover>
      <Mover from={{ x: 850, y: 1000 }} to={{ x: 640, y: 650 }} at={SEND} dur={52}>
        <Tag color={YAQUB} ink="#FFFFFF" size={24}>
          COLOUR → RED · 2nd
        </Tag>
      </Mover>
      <div style={{ position: "absolute", top: 700, width: "100%", display: "flex", justifyContent: "center", opacity: fadeIn(f, S_ARR + 10), scale: String(pop(f, S_ARR + 10, 12)) }}>
        <Tag color={RED_BTN} ink="#FFFFFF" size={34}>
          LAST TO ARRIVE WINS
        </Tag>
      </div>
      {/* both screens */}
      {[
        { x: 80, who: "YUSUF", c: YUSUF, own: BLUE_BTN },
        { x: 560, who: "YAQUB", c: YAQUB, own: RED_BTN },
      ].map((s) => (
        <React.Fragment key={s.who}>
          <div style={{ position: "absolute", left: s.x, top: 820, fontFamily: MONO, fontSize: 22, letterSpacing: 2, color: s.c }}>{s.who}&apos;S SCREEN</div>
          <Canvas x={s.x} y={860} w={440} h={300} btn={final ?? s.own} />
        </React.Fragment>
      ))}
      {f >= BROADCAST ? (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {[300, 780].map((x) => {
            const t = interpolate(f, [BROADCAST, BROADCAST + 20], [0, 1], CL);
            return <line key={x} x1={540} y1={650} x2={540 + (x - 540) * t} y2={650 + (860 - 650) * t} stroke={RED_BTN} strokeWidth={6} strokeDasharray="12 8" />;
          })}
        </svg>
      ) : null}
      <Caption from={8} to={130} top={CAP}>
        But this time they both changed the colour. In that case, whichever change <b style={{ color: p.accent }}>reaches the server last</b> wins.
      </Caption>
      <Caption from={132} to={388} top={CAP}>
        Yaqub&apos;s gets there a split second later, so the button turns <b style={{ color: RED_BTN }}>red on both their screens.</b>
      </Caption>
      <Sfx at={SEND} src="whoosh" volume={0.4} />
      <Sfx at={Y_ARR} src="tick" volume={0.45} dur={8} />
      <Sfx at={S_ARR} src="tick" volume={0.45} dur={8} />
      <Sfx at={S_ARR + 10} src="stamp" volume={0.45} dur={25} />
      <Sfx at={BROADCAST} src="whoosh" volume={0.35} />
      <Sfx at={BROADCAST + 20} src="ding" volume={0.4} dur={35} />
    </AbsoluteFill>
  );
};

// ---------- 6 · Checkpoints ----------
const CheckpointScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const SAVE1 = 130;
  const SAVE2 = 230;
  const ring = ((f - 90) % 100) / 100;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, left: 80, right: 80, textAlign: "center", opacity: interpolate(f, [0, 10, 80, 92], [0, 1, 1, 0], CL) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, lineHeight: 1.08, color: p.ink, marginTop: 220 }}>
          What if that server <span style={{ color: p.danger }}>crashes?</span>
        </div>
      </div>
      <div style={{ opacity: fadeIn(f, 92) }}>
        <SceneHeader label="STEP 4 · SAVING" color={p.accent} title="Checkpoints" />
        <ServerBox x={80} y={470} w={440} h={190} label="FILE PROGRAM" sub="the file, in memory" at={92} />
        <svg width={170} height={170} viewBox="0 0 100 100" style={{ position: "absolute", left: 600, top: 480 }}>
          <circle cx={50} cy={50} r={40} fill="none" stroke={p.line} strokeWidth={9} />
          <circle cx={50} cy={50} r={40} fill="none" stroke={p.accent} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${251 * (f >= 90 ? ring : 0)} 251`} transform="rotate(-90 50 50)" />
          <text x={50} y={56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={16} fill={p.ink}>
            30–60s
          </text>
        </svg>
        <div style={{ position: "absolute", left: 790, top: 520, width: 230, fontFamily: DISPLAY, fontSize: 28, color: p.muted }}>every 30 to 60 seconds</div>
        <Panel x={300} y={880} w={480} h={200} at={110} color={p.series[1]}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 6 }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.ink }}>AMAZON S3</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 26, color: p.muted }}>cloud storage</div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              {[SAVE1, SAVE2].map((a) => (
                <div key={a} style={{ padding: "4px 10px", borderRadius: 8, backgroundColor: p.panel2, fontFamily: MONO, fontSize: 20, color: p.ink, opacity: fadeIn(f, a + 30), scale: String(pop(f, a + 30, 10)) }}>
                  checkpoint
                </div>
              ))}
            </div>
          </div>
        </Panel>
        {[SAVE1, SAVE2].map((a) => (
          <Mover key={a} from={{ x: 300, y: 670 }} to={{ x: 540, y: 880 }} at={a} dur={30}>
            <Tag color={p.accent} ink={p.accentInk} size={22}>
              FULL COPY · COMPRESSED
            </Tag>
          </Mover>
        ))}
      </div>
      <Caption from={8} to={90} top={CAP} size={64} weight={700}>
        So what happens if that server crashes?
      </Caption>
      <Caption from={94} to={298} top={CAP}>
        Every 30 to 60 seconds, Figma saves a full copy of the file to Amazon&apos;s cloud storage. That copy is called a <b style={{ color: p.accent }}>checkpoint.</b>
      </Caption>
      <Sfx at={8} src="glitch" volume={0.35} dur={20} />
      <Sfx at={SAVE1} src="whoosh" volume={0.35} />
      <Sfx at={SAVE2} src="whoosh" volume={0.35} />
      <Sfx at={SAVE1 + 30} src="tick" volume={0.4} dur={8} />
      <Sfx at={SAVE2 + 30} src="tick" volume={0.4} dur={8} />
    </AbsoluteFill>
  );
};

// ---------- 7 · Journal + crash + replay ----------
const JOURNAL = [
  { n: 1041, t: "colour → red", who: "Yaqub" },
  { n: 1042, t: "size → large", who: "Yaqub" },
  { n: 1043, t: "text → Buy now", who: "Yusuf" },
  { n: 1044, t: "x → 420", who: "Yusuf" },
];
const JournalScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const CRASH = 200;
  const LOAD = 250;
  const REPLAY = 290;
  const crashed = f >= CRASH && f < LOAD;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 5 · THE DIARY" color={p.accent} title="The journal" />
      <Panel x={80} y={470} w={920} h={440} color={p.line}>
        <div style={{ padding: "22px 28px" }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: p.muted }}>JOURNAL</div>
          {JOURNAL.map((j, i) => {
            const at = 20 + i * 26;
            const replayed = f >= REPLAY + i * 14;
            return (
              <div
                key={j.n}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  marginTop: 14,
                  padding: "12px 18px",
                  borderRadius: 14,
                  backgroundColor: replayed ? withAlpha(p.safe, 0.15) : p.panel2,
                  border: `3px solid ${replayed ? p.safe : "transparent"}`,
                  opacity: fadeIn(f, at),
                  translate: `${interpolate(f, [at, at + 12], [40, 0], CL)}px 0px`,
                }}
              >
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.accent }}>#{j.n}</div>
                <div style={{ flex: 1, fontFamily: MONO, fontSize: 28, color: p.ink }}>{j.t}</div>
                <div style={{ fontFamily: DISPLAY, fontSize: 24, color: j.who === "Yaqub" ? YAQUB : YUSUF }}>{j.who}</div>
                {replayed ? <Tick size={36} color={p.safe} /> : null}
              </div>
            );
          })}
        </div>
      </Panel>
      {/* server state */}
      <Panel x={80} y={950} w={920} h={170} at={0} color={crashed ? p.danger : f >= LOAD ? p.safe : p.accent} glow={0.6} style={{ translate: shakeAt(f, CRASH) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, height: "100%", padding: "0 28px" }}>
          <Server size={70} color={crashed ? p.danger : p.ink} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.ink }}>FILE PROGRAM</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 28, color: crashed ? p.danger : p.muted }}>
              {crashed ? "crashed" : f >= REPLAY ? "replaying the journal…" : f >= LOAD ? "loading the last checkpoint…" : "running"}
            </div>
          </div>
          {f >= REPLAY + 70 ? (
            <div style={{ scale: String(pop(f, REPLAY + 70, 12)) }}>
              <Tag color={p.safe} ink="#06080D" size={26}>
                RESTORED
              </Tag>
            </div>
          ) : null}
        </div>
      </Panel>
      <Caption from={8} to={CRASH - 6} top={CAP}>
        On top of that, every single change goes into a <b style={{ color: p.accent }}>numbered journal</b>, a bit like a diary.
      </Caption>
      <Caption from={CRASH - 4} to={360} top={CAP}>
        If the server crashes, Figma loads the last checkpoint and <b style={{ color: p.safe }}>replays the diary</b> on top of it.
      </Caption>
      <Caption from={362} to={448} top={CAP}>
        The aim is to lose <b style={{ color: p.safe }}>less than a second</b> of work.
      </Caption>
      {JOURNAL.map((_, i) => (
        <Sfx key={i} at={20 + i * 26} src="tick" volume={0.3} dur={8} />
      ))}
      <Sfx at={CRASH} src="powerdown" volume={0.5} dur={40} />
      <Sfx at={LOAD} src="whoosh" volume={0.35} />
      <Sfx at={REPLAY + 70} src="ding" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 8 · Verdict ----------
const VerdictScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const lines = [
    { t: "Keep clashes small.", at: 10 },
    { t: "Let one server decide.", at: 60 },
    { t: "Write every change down.", at: 110 },
  ];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 520, left: 80, right: 80, textAlign: "center" }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(f, 0) }}>THE LESSON</div>
        {lines.map((l) => (
          <div key={l.t} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 66, lineHeight: 1.15, whiteSpace: "nowrap", color: p.ink, marginTop: 24, ...appear(f, l.at, 24) }}>
            {l.t}
          </div>
        ))}
      </div>
      {lines.map((l) => (
        <Sfx key={l.at} at={l.at} src="tick" volume={0.45} dur={10} />
      ))}
    </AbsoluteFill>
  );
};

// ---------- 9 · Case closed ----------
const OutroScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(f, 8) }}>
      <div style={{ position: "absolute", top: 600 }}>
        <Stamp at={8} color={p.danger} fontSize={120} rotate={-6}>
          CASE
          <br />
          CLOSED
        </Stamp>
      </div>
      <div style={{ position: "absolute", top: 1480, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontSize: 22, color: p.muted, opacity: fadeIn(f, 40) }}>
        Not affiliated with or endorsed by Figma.
      </div>
      <Sfx at={15} src="stamp" volume={0.6} dur={20} />
    </AbsoluteFill>
  );
};

const PARTS: [string, React.FC][] = [
  ["Hook", HookScene],
  ["The click", ClickScene],
  ["One program per file", ProgramScene],
  ["The rule", RuleScene],
  ["The clash", ClashScene],
  ["Checkpoints", CheckpointScene],
  ["Journal + crash", JournalScene],
  ["Verdict", VerdictScene],
  ["Case closed", OutroScene],
];

export const FigmaEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="" topic="FIGMA" label={<span>SYSTEM <b style={{ color: "#F6F8FB" }}>DESIGN</b></span>}>
    <TransitionSeries>
      {PARTS.map(([name, Scene], i) => (
        <React.Fragment key={name}>
          <TransitionSeries.Sequence name={name} durationInFrames={SCENES[i]}>
            <Scene />
          </TransitionSeries.Sequence>
          {i < PARTS.length - 1 ? (
            <TransitionSeries.Transition presentation={i === 4 || i === 6 ? fade() : slide({ direction: "from-right" })} timing={T()} />
          ) : null}
        </React.Fragment>
      ))}
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard heading="FOLLOW FOR MORE SYSTEM DESIGN" />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
