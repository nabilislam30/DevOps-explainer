import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { CL, appear, fadeIn, pop } from "../../components/anim";
import { Caption } from "../../components/Caption";
import { EpisodeShell, Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { Code, Plane, Server } from "../../components/Icons";
import { Mover, Nope, Panel, Tag, Tick } from "../../components/Kit";
import { SceneHeader } from "../../components/SceneHeader";
import { shakeAt, Stamp } from "../../components/Stamp";
import { PaletteName, usePalette, withAlpha } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";

// CASE FILE #007 · FINALE · "How one flight plan stopped UK flights" (NATS, 28 August 2023)
// Sources: NATS Major Incident Investigation Final Report & Preliminary Report (published by the CAA);
// CAA Independent Review (CAP2993, Nov 2024).
// 7 scenes, 6 × 15-frame transitions → 2130 − 90 = 2040 frames = 68s @ 30fps (+ follow card)
const T = () => linearTiming({ durationInFrames: 15 });
const CAP = 1250;
export const NATS_FRAMES = 2130 - 90 + FOLLOW_FRAMES - FOLLOW_TRANSITION;

// ---------- server box with on / safe-mode state ----------
const Sys: React.FC<{ x: number; y: number; w?: number; label: string; offAt: number; at?: number; offText?: string }> = ({
  x,
  y,
  w = 420,
  label,
  offAt,
  at = 0,
  offText = "SAFE MODE",
}) => {
  const f = useCurrentFrame();
  const p = usePalette();
  const off = f >= offAt;
  const c = off ? p.danger : p.safe;
  return (
    <Panel x={x} y={y} w={w} h={190} at={at} color={c} glow={off ? 0.8 : 0.3} style={{ translate: shakeAt(f, offAt) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, height: "100%", padding: "0 26px", boxSizing: "border-box" }}>
        <Server size={90} color={off ? p.danger : p.ink} />
        <div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink }}>{label}</div>
          <div style={{ marginTop: 8 }}>
            <Tag color={c} ink="#06080D" size={22}>
              {off ? offText : "RUNNING"}
            </Tag>
          </div>
        </div>
      </div>
    </Panel>
  );
};

// ---------- 1 · Hook ----------
const BLIPS = Array.from({ length: 9 }, (_, i) => ({
  a: random(`ba${i}`) * Math.PI * 2,
  r: 60 + random(`br${i}`) * 180,
  v: (random(`bv${i}`) - 0.5) * 0.004,
}));
const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const MAIN_OFF = 105;
  const BACKUP_OFF = 205;
  const C = { x: 540, y: 690, r: 250 };
  const sweep = (f * 3) % 360;
  const down = f >= BACKUP_OFF;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", opacity: fadeIn(f, 0) }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: p.accent }}>28 AUGUST 2023</div>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 96, color: p.ink, marginTop: 6 }}>{f < 50 ? "08:31" : "08:32"}</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: fadeIn(f, 4) }}>
        <circle cx={C.x} cy={C.y} r={C.r} fill={withAlpha(p.accent, 0.05)} stroke={withAlpha(p.accent, 0.5)} strokeWidth={3} />
        {[0.33, 0.66].map((k) => (
          <circle key={k} cx={C.x} cy={C.y} r={C.r * k} fill="none" stroke={withAlpha(p.accent, 0.25)} strokeWidth={2} />
        ))}
        <line x1={C.x - C.r} y1={C.y} x2={C.x + C.r} y2={C.y} stroke={withAlpha(p.accent, 0.2)} strokeWidth={2} />
        <line x1={C.x} y1={C.y - C.r} x2={C.x} y2={C.y + C.r} stroke={withAlpha(p.accent, 0.2)} strokeWidth={2} />
        <line
          x1={C.x}
          y1={C.y}
          x2={C.x + Math.cos((sweep * Math.PI) / 180) * C.r}
          y2={C.y + Math.sin((sweep * Math.PI) / 180) * C.r}
          stroke={p.accent}
          strokeWidth={4}
          opacity={0.8}
        />
        {BLIPS.map((b, i) => {
          const a = b.a + f * b.v;
          const x = C.x + Math.cos(a) * b.r;
          const y = C.y + Math.sin(a) * b.r;
          return <circle key={i} cx={x} cy={y} r={9} fill={down && Math.floor(f / 8) % 2 ? p.warn : p.accent} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: C.x - 40, top: C.y - 40, opacity: 0.85 }}>
        <Plane size={80} color={p.ink} />
      </div>
      <Sys x={60} y={1000} w={470} label="FLIGHT PLAN SYSTEM" offAt={MAIN_OFF} at={20} offText="OFF" />
      <Sys x={550} y={1000} w={470} label="BACKUP" offAt={BACKUP_OFF} at={30} offText="OFF" />

      <Caption from={8} to={100} top={CAP}>
        It&apos;s 8:32 in the morning on 28 August 2023.
      </Caption>
      <Caption from={102} to={198} top={CAP}>
        The system that processes flight plans for UK air traffic control <b style={{ color: p.danger }}>switches itself off.</b>
      </Caption>
      <Caption from={200} to={298} top={CAP} size={68} weight={700}>
        And then its <span style={{ color: p.danger }}>backup</span> does the same.
      </Caption>
      <Sfx at={50} src="tick" volume={0.5} dur={10} />
      <Sfx at={MAIN_OFF} src="powerdown" volume={0.5} dur={40} />
      <Sfx at={BACKUP_OFF} src="powerdown" volume={0.55} dur={40} />
      <Sfx at={BACKUP_OFF + 4} src="boom" volume={0.4} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 2 · How it works ----------
const Doc: React.FC<{ fmt: string; color: string }> = ({ fmt, color }) => (
  <div style={{ width: 110, height: 70, borderRadius: 10, backgroundColor: "#F2F5F9", border: `4px solid ${color}`, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 10px", gap: 5, boxSizing: "border-box" }}>
    <div style={{ height: 6, borderRadius: 3, backgroundColor: color, width: "80%" }} />
    <div style={{ height: 6, borderRadius: 3, backgroundColor: "#9AA5B5", width: "60%" }} />
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 14, color: "#111" }}>{fmt}</div>
  </div>
);
const FlowScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const box = (y: number, at: number, title: string, sub: string, color: string, h = 150) => (
    <Panel x={120} y={y} w={840} h={h} at={at} color={color}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", padding: "0 34px" }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: p.ink, whiteSpace: "nowrap" }}>{title}</div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted, marginTop: 4 }}>{sub}</div>
      </div>
    </Panel>
  );
  return (
    <AbsoluteFill>
      <SceneHeader label="HOW IT WORKS" color={p.accent} title="The converter" />
      {box(450, 6, "Europe's central flight-planning system", "WHERE FLIGHT PLANS ARRIVE FROM", p.line)}
      {box(650, 40, "FPRSA-R", "NATS · CONVERTS EACH FLIGHT PLAN · MAIN + BACKUP", p.accent, 170)}
      {box(870, 70, "UK air traffic control computers", "FEED THE CONTROLLERS AT NATS'S TWO CENTRES", p.line)}
      {[0, 1, 2].map((k) => {
        const at = 40 + k * 60;
        return (
          <React.Fragment key={k}>
            <Mover from={{ x: 900, y: 610 }} to={{ x: 900, y: 735 }} at={at} dur={22}>
              <Doc fmt="FORMAT A" color={p.muted} />
            </Mover>
            <Mover from={{ x: 900, y: 790 }} to={{ x: 900, y: 940 }} at={at + 26} dur={22}>
              <Doc fmt="FORMAT B" color={p.accent} />
            </Mover>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", top: 1045, left: 120, right: 120, display: "flex", gap: 20, opacity: fadeIn(f, 110) }}>
        {[
          { name: "SWANWICK", where: "Hampshire", covers: "southern UK, inc. London" },
          { name: "PRESTWICK", where: "Ayrshire", covers: "northern UK + transatlantic" },
        ].map((c) => (
          <div key={c.name} style={{ flex: 1, padding: "14px 18px", borderRadius: 18, backgroundColor: p.panel, border: `3px solid ${p.line}`, display: "flex", alignItems: "center", gap: 14 }}>
            <Plane size={44} color={p.accent} />
            <div>
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink }}>
                {c.name} <span style={{ color: p.muted, fontWeight: 400 }}>· {c.where}</span>
              </div>
              <div style={{ fontFamily: DISPLAY, fontSize: 24, color: p.muted }}>{c.covers}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 1180, width: "100%", display: "flex", justifyContent: "center", opacity: fadeIn(f, 150) }}>
        <Tag color={p.panel2} ink={p.ink} size={24}>
          e.g. LONDON → EDINBURGH: SWANWICK, THEN PRESTWICK
        </Tag>
      </div>
      <Caption from={8} to={132} top={CAP}>
        Flight plans come in from <b style={{ color: p.accent }}>Europe&apos;s central flight-planning system.</b>
      </Caption>
      <Caption from={134} to={268} top={CAP}>
        A NATS system called <b style={{ color: p.accent }}>FPRSA-R</b> then converts them into a format the UK&apos;s air traffic control computers can use.
      </Caption>
      <Sfx at={6} src="tick" volume={0.35} dur={8} />
      <Sfx at={40} src="tick" volume={0.35} dur={8} />
      <Sfx at={70} src="tick" volume={0.35} dur={8} />
    </AbsoluteFill>
  );
};

// ---------- 3 · The trigger ----------
const TriggerScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const HI = 95;
  const PLACES = 150;
  const route = ["…", "DVL", "…", "…", "…", "DVL", "…"];
  const arc = interpolate(f, [PLACES + 20, PLACES + 50], [0, 1], CL);
  return (
    <AbsoluteFill>
      <SceneHeader label="THE TRIGGER" color={p.accent} title="Two DVLs" />
      <Panel x={80} y={450} w={920} h={290} at={6} color={p.line}>
        <div style={{ padding: "24px 30px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 23, letterSpacing: 1, color: p.muted, whiteSpace: "nowrap" }}>FLIGHT PLAN · LOS ANGELES → PARIS ORLY</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: fadeIn(f, 40) }}>
              <Tick size={40} color={p.safe} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.safe }}>VALID</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 34, justifyContent: "center" }}>
            {route.map((w, i) => {
              const dvl = w === "DVL";
              const hot = dvl && f >= HI;
              return (
                <div
                  key={i}
                  style={{
                    padding: "14px 16px",
                    borderRadius: 12,
                    backgroundColor: hot ? withAlpha(p.warn, 0.2) : p.panel2,
                    border: `3px solid ${hot ? p.warn : p.line}`,
                    fontFamily: MONO,
                    fontWeight: 700,
                    fontSize: 40,
                    color: hot ? p.warn : p.muted,
                    scale: String(hot ? 1 + 0.12 * (1 - interpolate(f, [HI, HI + 12], [0, 1], CL)) : 1),
                    opacity: fadeIn(f, 14 + i * 4),
                  }}
                >
                  {w}
                </div>
              );
            })}
          </div>
        </div>
      </Panel>

      {/* same name, two places */}
      {[
        { x: 80, name: "Devil's Lake", where: "North Dakota, USA", at: PLACES },
        { x: 570, name: "Deauville", where: "Normandy, France", at: PLACES + 12 },
      ].map((c) => (
        <Panel key={c.name} x={c.x} y={820} w={430} h={220} at={c.at} color={p.warn}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 6 }}>
            <Tag color={p.warn} ink="#06080D" size={34}>
              DVL
            </Tag>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink }}>{c.name}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 30, color: p.muted }}>{c.where}</div>
          </div>
        </Panel>
      ))}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d="M300 820 Q540 700 790 820" fill="none" stroke={p.warn} strokeWidth={5} strokeDasharray="12 10" pathLength={1} strokeDashoffset={0} opacity={arc} />
      </svg>
      <div style={{ position: "absolute", top: 1075, width: "100%", textAlign: "center", opacity: fadeIn(f, PLACES + 50) }}>
        <Tag color={p.panel2} ink={p.ink} size={26}>
          SAME CODE · DIFFERENT PLACES · FROM THE NATS REPORT
        </Tag>
      </div>
      <Caption from={8} to={132} top={CAP}>
        That morning, a <b style={{ color: p.safe }}>perfectly valid</b> flight plan came in for a flight from Los Angeles to Paris Orly.
      </Caption>
      <Caption from={134} to={298} top={CAP}>
        Its route went past two different places with the same three-letter name, <b style={{ color: p.warn }}>DVL.</b>
      </Caption>
      <Sfx at={40} src="ding" volume={0.35} dur={30} />
      <Sfx at={HI} src="glitch" volume={0.35} dur={20} />
      <Sfx at={PLACES} src="tick" volume={0.4} dur={8} />
      <Sfx at={PLACES + 12} src="tick" volume={0.4} dur={8} />
    </AbsoluteFill>
  );
};

// ---------- 4 · The crash ----------
const CrashScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const ERR = 90;
  const MAIN = 118;
  const SEND_BACKUP = 192;
  const BACKUP = 222;
  const chips = ["DVL × 2", "rare detail", "rare detail", "rare detail", "rare detail", "rare detail"];
  return (
    <AbsoluteFill>
      <SceneHeader label="THE CRASH" color={p.accent} title="Safe mode" />
      <div style={{ position: "absolute", left: 80, right: 80, top: 450, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {chips.map((c, i) => (
          <div
            key={i}
            style={{
              padding: "18px 0",
              textAlign: "center",
              borderRadius: 16,
              backgroundColor: withAlpha(p.warn, 0.16),
              border: `3px solid ${p.warn}`,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 28,
              color: p.warn,
              scale: String(pop(f, 14 + i * 10, 12)),
              opacity: fadeIn(f, 14 + i * 10),
            }}
          >
            {c}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 690, width: "100%", display: "flex", justifyContent: "center", opacity: f >= ERR ? 1 : 0, scale: String(interpolate(f, [ERR, ERR + 8], [1.8, 1], CL)) }}>
        <div style={{ padding: "14px 30px", borderRadius: 16, backgroundColor: withAlpha(p.danger, 0.15), border: `5px solid ${p.danger}`, fontFamily: MONO, fontWeight: 700, fontSize: 40, color: p.danger }}>
          ERROR · CAN&apos;T PROCESS
        </div>
      </div>
      <Sys x={60} y={830} w={470} label="MAIN" offAt={MAIN} at={60} />
      <Sys x={550} y={830} w={470} label="BACKUP" offAt={BACKUP} at={70} />
      <Mover from={{ x: 295, y: 1060 }} to={{ x: 785, y: 1060 }} at={SEND_BACKUP} dur={26}>
        <Tag color={p.warn} ink="#06080D" size={24}>
          SAME FLIGHT PLAN
        </Tag>
      </Mover>
      <div style={{ position: "absolute", top: 1050, left: 60, width: 470, textAlign: "center", fontFamily: DISPLAY, fontSize: 28, color: p.muted, opacity: f >= MAIN + 10 && f < SEND_BACKUP - 4 ? 1 : 0 }}>
        won&apos;t send controllers wrong data
      </div>

      <Caption from={8} to={112} top={CAP}>
        Along with <b style={{ color: p.warn }}>five other rare details</b>, that triggered an error the software couldn&apos;t handle.
      </Caption>
      <Caption from={114} to={190} top={CAP}>
        So it shut itself down rather than risk sending controllers <b style={{ color: p.danger }}>the wrong information.</b>
      </Caption>
      <Caption from={192} to={298} top={CAP}>
        The backup then got the same flight plan and did <b style={{ color: p.danger }}>exactly the same thing.</b>
      </Caption>
      {[14, 24, 34, 44, 54, 64].map((a) => (
        <Sfx key={a} at={a} src="tick" volume={0.3} dur={6} />
      ))}
      <Sfx at={ERR} src="denied" volume={0.45} dur={14} />
      <Sfx at={MAIN} src="powerdown" volume={0.45} dur={40} />
      <Sfx at={SEND_BACKUP} src="whoosh" volume={0.35} />
      <Sfx at={BACKUP} src="powerdown" volume={0.5} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 5 · The fallout ----------
const FalloutScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const RATE = 100;
  const CUT = 190;
  const PAX = 290;
  const typed = "FLIGHT PLAN · ROUTE · LEVEL · TIME".slice(0, Math.max(0, Math.floor((f - 14) / 2)));
  const ease = { ...CL, easing: Easing.inOut(Easing.cubic) };
  const bars = [
    { name: "SWANWICK", from: 300, to: 40 },
    { name: "PRESTWICK", from: 60, to: 20 },
  ];
  const flights = Math.round(interpolate(f, [PAX, PAX + 45], [0, 1600], { ...CL, easing: Easing.out(Easing.cubic) }));
  const pax = Math.round(interpolate(f, [PAX + 20, PAX + 65], [0, 700000], { ...CL, easing: Easing.out(Easing.cubic) }));
  return (
    <AbsoluteFill>
      <SceneHeader label="THE FALLOUT" color={p.accent} title="Typed by hand" />
      <Panel x={80} y={450} w={920} h={120} at={4} color={p.line}>
        <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 28px", fontFamily: MONO, fontWeight: 700, fontSize: 32, color: p.ink }}>
          {typed}
          <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: p.accent }}>▍</span>
        </div>
      </Panel>
      <div style={{ position: "absolute", left: 80, right: 80, top: 600, display: "flex", gap: 20, opacity: fadeIn(f, RATE) }}>
        <div style={{ flex: 1, padding: "16px 22px", borderRadius: 20, backgroundColor: p.panel, border: `3px solid ${p.safe}` }}>
          <div style={{ fontFamily: MONO, fontSize: 22, color: p.safe, letterSpacing: 2 }}>AUTOMATIC, AT PEAK</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 42, color: p.ink, whiteSpace: "nowrap" }}>800+ an hour</div>
        </div>
        <div style={{ flex: 1, padding: "16px 22px", borderRadius: 20, backgroundColor: p.panel, border: `3px solid ${p.danger}` }}>
          <div style={{ fontFamily: MONO, fontSize: 22, color: p.danger, letterSpacing: 2 }}>BY HAND</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 42, color: p.ink, whiteSpace: "nowrap" }}>couldn&apos;t keep up</div>
        </div>
      </div>
      {bars.map((b, i) => {
        const v = Math.round(interpolate(f, [CUT + 10 + i * 10, CUT + 60 + i * 10], [b.from, b.to], ease));
        return (
          <div key={b.name} style={{ position: "absolute", left: 80, right: 80, top: 790 + i * 105, opacity: fadeIn(f, CUT + i * 10) }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: p.muted }}>{b.name} · FLIGHTS AN HOUR</div>
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: v <= b.to ? p.danger : p.warn }}>{v}</div>
            </div>
            <div style={{ marginTop: 8, height: 26, borderRadius: 13, backgroundColor: p.panel2, overflow: "hidden" }}>
              <div style={{ width: `${(v / 300) * 100}%`, height: "100%", borderRadius: 13, backgroundColor: v <= b.to ? p.danger : p.warn }} />
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 80, right: 80, top: 1010, display: "flex", gap: 20, opacity: fadeIn(f, PAX) }}>
        {[
          { n: `${flights.toLocaleString("en-GB")}${f >= PAX + 45 ? "+" : ""}`, t: "flights cancelled" },
          { n: `${pax.toLocaleString("en-GB")}${f >= PAX + 65 ? "+" : ""}`, t: "passengers affected" },
        ].map((x) => (
          <div key={x.t} style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 70, color: p.ink }}>{x.n}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 32, color: p.muted }}>{x.t}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 1170, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 24, color: p.muted, opacity: fadeIn(f, PAX + 75) }}>
        British Airways alone cancelled 396 flights over 28–30 August
      </div>

      <Caption from={8} to={RATE - 4} top={CAP}>
        From then on, flight plans had to be <b style={{ color: p.accent }}>typed in by hand.</b>
      </Caption>
      <Caption from={RATE} to={CUT - 4} top={CAP}>
        Normally the system handles <b style={{ color: p.safe }}>more than 800 an hour</b> at its busiest.
      </Caption>
      <Caption from={CUT} to={PAX - 4} top={CAP}>
        Capacity was cut, at one point to <b style={{ color: p.danger }}>40 flights an hour</b> through Swanwick and 20 through Prestwick.
      </Caption>
      <Caption from={PAX} to={418} top={CAP}>
        In the end, more than <b style={{ color: p.danger }}>1,600 flights</b> were cancelled and over <b style={{ color: p.danger }}>700,000 passengers</b> were affected.
      </Caption>
      {Array.from({ length: 8 }, (_, i) => (
        <Sfx key={i} at={14 + i * 9} src="click" volume={0.2} dur={5} />
      ))}
      <Sfx at={RATE} src="tick" volume={0.4} dur={8} />
      <Sfx at={CUT + 10} src="powerdown" volume={0.35} dur={40} />
      <Sfx at={PAX} src="boom" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 6 · Verdict ----------
const VerdictScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const card = (x: number, label: string, at: number, x2: number) => (
    <Panel x={x} y={460} w={440} h={330} at={at} color={f >= x2 ? p.danger : p.line}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12 }}>
        <Server size={90} color={p.ink} />
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.ink }}>{label}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: MONO, fontSize: 22, color: p.muted }}>
          <Code size={30} color={p.muted} /> same code
        </div>
        <div style={{ scale: String(pop(f, x2, 12)), opacity: f >= x2 ? 1 : 0 }}>
          <Nope size={60} color={p.danger} ink="#FFFFFF" />
        </div>
      </div>
    </Panel>
  );
  return (
    <AbsoluteFill>
      {card(80, "MAIN", 6, 50)}
      {card(560, "BACKUP", 14, 70)}
      <div style={{ position: "absolute", top: 860, left: 80, right: 80, textAlign: "center", ...appear(f, 90) }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent }}>THE VERDICT</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 80, lineHeight: 1.08, color: p.ink, marginTop: 18 }}>
          A backup running the same code will make the <span style={{ color: p.danger }}>same mistake.</span>
        </div>
      </div>
      <Sfx at={50} src="denied" volume={0.4} dur={14} />
      <Sfx at={70} src="denied" volume={0.4} dur={14} />
      <Sfx at={90} src="boom" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 7 · Finale: case closed + next series ----------
const K8S_BLUE = "#326CE5";
const FinaleScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(f, 8) }}>
      <div style={{ position: "absolute", top: 330 }}>
        <Stamp at={8} color={p.danger} fontSize={120} rotate={-6}>
          CASE
          <br />
          CLOSED
        </Stamp>
      </div>
      <div style={{ position: "absolute", top: 720, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 60, color: p.ink, ...appear(f, 45) }}>
        That&apos;s the final case file.
      </div>
      <div style={{ position: "absolute", top: 900, left: 80, right: 80, textAlign: "center", opacity: fadeIn(f, 110) }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 6, color: p.muted }}>NEXT SERIES</div>
        <div
          style={{
            marginTop: 18,
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 96,
            lineHeight: 1.02,
            color: p.ink,
            scale: String(pop(f, 120, 16)),
          }}
        >
          Kubernetes <span style={{ color: K8S_BLUE }}>Explained</span>
        </div>
        <div style={{ marginTop: 26, fontFamily: DISPLAY, fontSize: 44, color: p.muted, ...appear(f, 160) }}>
          First up: how John Lewis handles <b style={{ color: p.ink }}>traffic spikes</b>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1480, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontSize: 22, color: p.muted, opacity: fadeIn(f, 60) }}>
        Not affiliated with or endorsed by NATS or any organisation named.
      </div>
      <Sfx at={15} src="stamp" volume={0.6} dur={20} />
      <Sfx at={120} src="boom" volume={0.45} dur={40} />
      <Sfx at={160} src="ding" volume={0.4} dur={40} />
    </AbsoluteFill>
  );
};

export const NatsEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="007" topic="UK AIR TRAFFIC CONTROL">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={300}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="How it works" durationInFrames={270}>
        <FlowScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="The trigger" durationInFrames={300}>
        <TriggerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="The crash" durationInFrames={300}>
        <CrashScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="The fallout" durationInFrames={420}>
        <FalloutScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Verdict" durationInFrames={240}>
        <VerdictScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Finale" durationInFrames={300}>
        <FinaleScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard heading="FOLLOW FOR KUBERNETES EXPLAINED" />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
