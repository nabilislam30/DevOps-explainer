import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Background } from "../../components/Background";
import { CaseClosed } from "../../components/CaseClosed";
import { CL, EASE_OUT, appear, fadeIn, pop } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES, withAlpha } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { Adam, blinkAt } from "./adam";
import { CITIES, labelBox, proj, UK_PATHS } from "./ukmap";
import { Ball, Clock, FlagEngland, FlagMexico, Goal, Houses, Pitch, Player, Server, Trophy, Tv, Wifi } from "./art";
import { CUE, VO_FRAMES, VO_START } from "./cues";

// CASE FILE #002 · Live streaming, explained through England v Mexico, World Cup 2026 round of 16
// (Estadio Azteca, kick-off 2am UK time; Mexico 2-3 England). Timed word by word to the voiceover.

const p = PALETTES.floodlightBlue;
const ACC = p.accent;

// Scene windows on the episode timeline (each overlaps the next by 8 frames for a soft cut)
const S = {
  intro: [0, 214],
  night: [206, 552],
  street: [544, 750],
  goals: [742, 1082],
  behind: [1074, 1478],
  pipeline: [1470, 2066],
  servers: [2058, 2478],
  buffer: [2470, 2850],
  end: [2842, 3318],
  outro: [3310, 3430],
  follow: [3415, 3520],
} as const;
export const WC_FRAMES = S.follow[1];
type SceneName = keyof typeof S;
const at = (scene: SceneName, cue: keyof typeof CUE) => CUE[cue] - S[scene][0];

// ---------- shared bits ----------
const Fade: React.FC<{ len: number; children: React.ReactNode; first?: boolean }> = ({ len, children, first }) => {
  const f = useCurrentFrame();
  const o = Math.min(first ? 1 : fadeIn(f, 0, 8), interpolate(f, [len - 8, len], [1, 0], CL));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

const Title: React.FC<{ top: number; at: number; size?: number; children: React.ReactNode; color?: string }> = ({ top, at: a, size = 72, children, color = p.ink }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: DISPLAY,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.1,
        color,
        ...appear(f, a, 26),
      }}
    >
      {children}
    </div>
  );
};

const Label: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ children, color = ACC, style }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color, ...style }}>{children}</div>
);

// Scoreboard: flags, codes, score, minute
const Score: React.FC<{ eng: number; mex: number; minute?: string; tag?: string; changedAt?: number; scale?: number }> = ({
  eng,
  mex,
  minute,
  tag,
  changedAt = -999,
  scale = 1,
}) => {
  const f = useCurrentFrame();
  const bump = interpolate(f, [changedAt, changedAt + 4, changedAt + 14], [1, 1.25, 1], CL);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 * scale, scale: String(scale) }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "18px 30px",
          borderRadius: 28,
          backgroundColor: withAlpha(p.panel, 0.92),
          border: `3px solid ${p.line}`,
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        <FlagEngland w={86} />
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink }}>ENG</span>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 64, color: p.ink, minWidth: 230, textAlign: "center", scale: String(bump), display: "inline-block" }}>
          {eng} – {mex}
        </span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink }}>MEX</span>
        <FlagMexico w={86} />
      </div>
      {minute || tag ? (
        <div style={{ display: "flex", gap: 16 }}>
          {tag ? <Label color={p.safe}>{tag}</Label> : null}
          {minute ? <Label color={p.muted}>{minute}</Label> : null}
        </div>
      ) : null}
    </div>
  );
};

// Phone playing the match
const MatchPhone: React.FC<{ w: number; eng: number; mex: number; label?: string; goal?: number; ballX?: number }> = ({ w, eng, mex, label, goal = 0, ballX = 0.5 }) => (
  <div
    style={{
      position: "relative",
      width: w,
      height: w * 1.9,
      borderRadius: w * 0.13,
      backgroundColor: "#07070D",
      border: `${Math.max(5, w * 0.025)}px solid #2A2A38`,
      boxShadow: `0 30px 80px rgba(0,0,0,0.6), 0 0 80px ${withAlpha(ACC, 0.25)}`,
      overflow: "hidden",
      boxSizing: "border-box",
    }}
  >
    <div style={{ position: "absolute", top: w * 0.18, left: w * 0.05 }}>
      <Pitch w={w * 0.9 - 10} h={(w * 0.9 - 10) * 0.5625} ballX={ballX} />
    </div>
    <div style={{ position: "absolute", top: w * 0.21, left: w * 0.08, padding: "3px 10px", borderRadius: 6, backgroundColor: "#E5484D", fontFamily: MONO, fontWeight: 700, fontSize: w * 0.06, color: "#FFF" }}>
      LIVE
    </div>
    <div
      style={{
        position: "absolute",
        top: w * 0.18 + (w * 0.9 - 10) * 0.5625 + w * 0.06,
        width: "100%",
        textAlign: "center",
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: w * 0.13,
        color: "#FFFFFF",
      }}
    >
      {eng} – {mex}
    </div>
    <div style={{ position: "absolute", top: w * 0.18 + (w * 0.9 - 10) * 0.5625 + w * 0.26, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: w * 0.075, color: p.muted }}>
      ENG v MEX
    </div>
    {label ? (
      <div style={{ position: "absolute", bottom: w * 0.12, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: w * 0.075, color: ACC }}>{label}</div>
    ) : null}
    {goal > 0 ? (
      <div style={{ position: "absolute", top: w * 0.32, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: w * 0.18, color: "#FFFFFF", opacity: goal, textShadow: "0 0 20px #000" }}>
        GOAL!
      </div>
    ) : null}
  </div>
);


// ---------- 1 · meet Adam ----------
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const Y = at("intro", "yusuf");
  const ENG = at("intro", "englandFan");
  const raise = interpolate(f, [ENG - 4, ENG + 6], [0, 1], { ...CL, easing: EASE_OUT });
  const armR = raise * (135 + 16 * Math.sin(f / 3.2));
  const bounce = f > Y ? Math.abs(Math.sin((f - Y) / 7)) * 6 : 0;
  return (
    <Fade len={S.intro[1] - S.intro[0]} first>
      <Title top={250} at={Y - 4} size={92}>
        Meet <span style={{ color: ACC }}>Adam</span>
      </Title>
      <div style={{ position: "absolute", left: 540 - 220, top: 500, scale: String(pop(f, Y - 6, 16)) }}>
        <Adam size={660} armR={armR} armL={raise * 20} bounce={bounce} expr="happy" blink={blinkAt(f, 10)} flag={f >= ENG - 4} wave={f / 2.6} />
      </div>
      <Sfx at={Y - 6} src="whoosh" volume={0.25} dur={20} />
    </Fade>
  );
};

// ---------- 2 · 2am, England v Mexico ----------
const Night: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.night[1] - S.night[0];
  const W = at("night", "watching");
  const shrink = interpolate(f, [W - 10, W + 6], [1, 0.62], { ...CL, easing: EASE_OUT });
  const lift = interpolate(f, [W - 10, W + 6], [0, -230], { ...CL, easing: EASE_OUT });
  const quarter = interpolate(f, [at("night", "quarter"), at("night", "quarter") + 14], [0, 1], { ...CL, easing: EASE_OUT });
  return (
    <Fade len={len}>
      <AbsoluteFill style={{ backgroundColor: "rgba(0,0,10,0.45)" }} />
      <div style={{ position: "absolute", top: 200, width: "100%", display: "flex", justifyContent: "center", scale: String(pop(f, at("night", "twoAm") - 2, 12)), opacity: interpolate(f, [W - 10, W], [1, 0], CL) }}>
        <Clock text="02:00" size={96} color={ACC} />
      </div>
      <div style={{ position: "absolute", inset: 0, scale: String(shrink), translate: `0px ${lift}px` }}>
        {/* tournament */}
        <div style={{ position: "absolute", top: 420, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 18, opacity: fadeIn(f, at("night", "england") - 6, 10) }}>
          <Trophy size={70} />
          <Label color={p.muted} style={{ fontSize: 34 }}>WORLD CUP 2026</Label>
        </div>
        {/* the match */}
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}>
          <div style={{ textAlign: "center", scale: String(pop(f, at("night", "england") - 2, 14)) }}>
            <FlagEngland w={260} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: p.ink, marginTop: 16 }}>England</div>
          </div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 60, color: p.muted, opacity: fadeIn(f, at("night", "mexico") - 6, 6) }}>v</div>
          <div style={{ textAlign: "center", scale: String(pop(f, at("night", "mexico") - 2, 14)) }}>
            <FlagMexico w={260} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: p.ink, marginTop: 16 }}>Mexico</div>
          </div>
        </div>
        {/* round of 16 → quarter-finals */}
        <div style={{ position: "absolute", top: 900, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 20 }}>
          <div style={{ padding: "14px 30px", borderRadius: 40, backgroundColor: ACC, color: p.accentInk, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, scale: String(pop(f, at("night", "round16"), 12)) }}>
            Round of 16
          </div>
          <svg width={140} height={40} style={{ opacity: quarter }}>
            <line x1={0} y1={20} x2={110 * quarter} y2={20} stroke={p.ink} strokeWidth={6} strokeDasharray="10 10" />
            <path d="M106 6 L130 20 L106 34" fill="none" stroke={p.ink} strokeWidth={6} opacity={quarter > 0.9 ? 1 : 0} />
          </svg>
          <div style={{ padding: "14px 30px", borderRadius: 40, border: `4px solid ${p.ink}`, color: p.ink, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, opacity: quarter, scale: String(0.8 + 0.2 * quarter) }}>
            Quarter-finals
          </div>
        </div>
      </div>
      {/* Adam in bed, family asleep */}
      <div style={{ opacity: fadeIn(f, W - 4, 10) }}>
        <div style={{ position: "absolute", left: 90, top: 900, width: 620, height: 520, borderRadius: 30, backgroundColor: "#0B1122", border: `3px solid ${p.line}`, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 310 - 90, top: 250, width: 180, height: 180, borderRadius: 90, background: `radial-gradient(circle, ${withAlpha(ACC, 0.55 * fadeIn(f, at("night", "phone") - 4, 8))}, transparent 70%)` }} />
          <div style={{ position: "absolute", left: 310 - 140, top: 40 }}>
            <Adam size={420} phone tilt={10 + 2 * Math.sin(f / 20)} expr="neutral" blink={blinkAt(f, 40)} bounce={Math.sin(f / 18) * 1.2} />
          </div>
          <div style={{ position: "absolute", left: 50, top: 370, width: 520, height: 160, borderRadius: 24, backgroundColor: "#24365E" }} />
        </div>
        <div style={{ position: "absolute", left: 740, top: 900, width: 250, height: 520, borderRadius: 26, backgroundColor: "#070B16", border: `3px solid ${p.line}`, opacity: fadeIn(f, at("night", "family") - 4, 10) }}>
          <svg width={90} height={90} viewBox="0 0 40 40" style={{ position: "absolute", left: 80, top: 80 }}>
            <path d="M26 6 A15 15 0 1 0 34 30 A12 12 0 1 1 26 6 Z" fill="#C9D1DF" />
          </svg>
          {[0, 1, 2].map((z) => {
            const t = ((f - at("night", "asleep") + z * 12) % 40) / 40;
            return (
              <div key={z} style={{ position: "absolute", left: 70 + z * 36 + t * 20, top: 380 - z * 50 - t * 40, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44 + z * 10, color: p.muted, opacity: f > at("night", "asleep") - 6 ? 1 - t : 0 }}>
                z
              </div>
            );
          })}
        </div>
      </div>
    </Fade>
  );
};

// ---------- 3 · the street goes wild, his phone hasn't caught up ----------
const Street: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.street[1] - S.street[0];
  const ST = at("street", "streets");
  const lit = [0, 1, 2, 3, 4].map((i) => interpolate(f, [ST + i * 4, ST + i * 4 + 6], [0, 1], CL));
  const burst = [0, 1, 2, 3, 4].map((i) => interpolate(f, [ST + 6 + i * 5, ST + 36 + i * 5], [0, 1], CL));
  const LOOK = at("street", "looks");
  const phoneIn = interpolate(f, [LOOK - 4, LOOK + 10], [700, 0], { ...CL, easing: EASE_OUT });
  const startle = f >= ST - 2 && f < ST + 24 ? Math.abs(Math.sin(((f - ST + 2) / 24) * Math.PI)) * 14 : 0;
  const expr = f >= ST - 2 && f < LOOK ? "surprised" : "neutral";
  return (
    <Fade len={len}>
      <AbsoluteFill style={{ backgroundColor: "rgba(0,0,10,0.35)" }} />
      <Label style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", ...appear(f, ST - 2, 14) }}>LONDON · 2AM</Label>
      <div style={{ position: "absolute", left: 0, top: 330, translate: `${Math.sin(f * 1.7) * (f > ST + 4 && f < ST + 50 ? 4 : 0)}px 0px` }}>
        <Houses w={1080} lit={lit} burst={burst} />
      </div>
      <div style={{ position: "absolute", left: 30, top: 1010 }}>
        <Adam
          size={460}
          expr={expr}
          tilt={f >= LOOK ? 12 : -10}
          bounce={startle}
          armL={f >= ST - 2 && f < LOOK ? 30 : 8}
          armR={f >= ST - 2 && f < LOOK ? 30 : 8}
          blink={expr === "neutral" && blinkAt(f, 20)}
        />
      </div>
      <div style={{ position: "absolute", left: 540 - 140, top: 990, translate: `0px ${phoneIn}px` }}>
        <MatchPhone w={340} eng={0} mex={0} ballX={0.55 + 0.05 * Math.sin(f / 10)} />
      </div>
      <div style={{ position: "absolute", left: 820, top: 1040, fontFamily: DISPLAY, fontWeight: 700, fontSize: 130, color: p.warn, scale: String(pop(f, at("street", "nothing"), 12)) }}>
        ?
      </div>
      <Sfx at={ST} src="boom" volume={0.2} dur={40} />
    </Fade>
  );
};

// ---------- 4 · Bellingham twice, then Kane from the spot ----------
const Shot: React.FC<{ start: number; kicker: "bellingham" | "kane" }> = ({ start, kicker }) => {
  const f = useCurrentFrame();
  const kick = interpolate(f, [start, start + 8], [0, 1], CL);
  const t = interpolate(f, [start + 6, start + 18], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
  const bx = interpolate(t, [0, 1], [610, kicker === "kane" ? 690 : 380]);
  const by = interpolate(t, [0, 1], [1230, 640]);
  const bs = interpolate(t, [0, 1], [80, 44]);
  return (
    <>
      <div style={{ position: "absolute", left: 540 - 300, top: 560 }}>
        <Goal w={600} />
      </div>
      <div style={{ position: "absolute", left: 456, top: 850 }}>
        {kicker === "bellingham" ? (
          <Player name="BELLINGHAM" skin="#6B4430" hair="#1B1410" kick={kick} height={440} />
        ) : (
          <Player name="KANE" skin="#E8B892" hair="#7A5A3A" kick={kick} height={440} />
        )}
      </div>
      <div style={{ position: "absolute", left: bx - bs / 2, top: by - bs / 2, opacity: f >= start - 20 ? 1 : 0 }}>
        <Ball size={bs} />
      </div>
    </>
  );
};
const Goals: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.goals[1] - S.goals[0];
  const SC1 = at("goals", "scores");
  const SC2 = at("goals", "twice");
  const MEXG = at("goals", "thenKane") - 2;
  const SC3 = at("goals", "spot");
  const eng = f >= SC3 ? 3 : f >= SC2 ? 2 : f >= SC1 ? 1 : 0;
  const mex = f >= MEXG ? 1 : 0;
  const changed = f >= SC3 ? SC3 : f >= MEXG ? MEXG : f >= SC2 ? SC2 : SC1;
  const minute = f >= SC3 ? "60'" : f >= MEXG ? "42'" : f >= SC2 ? "38'" : f >= SC1 ? "36'" : "";
  const timer = Math.round(interpolate(f, [at("goals", "until") + 4, at("goals", "later") + 6], [0, 20], CL));
  const timerOn = f < at("goals", "bellingham") - 2;
  const kane = f >= at("goals", "thenKane");
  const shot1 = at("goals", "bellingham") - 2;
  const shot2 = at("goals", "twice") - 12;
  const shot3 = at("goals", "penalty") + 2;
  const list: [string, string, number][] = [
    ["Bellingham 36'", "eng", SC1],
    ["Bellingham 38'", "eng", SC2],
    ["Quiñones 42'", "mex", MEXG],
    ["Kane 60' (pen)", "eng", SC3],
  ];
  return (
    <Fade len={len}>
      <div style={{ position: "absolute", top: 200, width: "100%", display: "flex", justifyContent: "center" }}>
        <Score eng={eng} mex={mex} minute={minute} changedAt={changed} scale={0.9} />
      </div>
      {timerOn ? (
        <div style={{ position: "absolute", top: 700, width: "100%", textAlign: "center", ...appear(f, at("goals", "until") - 4, 16) }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 200, color: p.warn }}>+{String(timer).padStart(2, "0")}s</div>
        </div>
      ) : (
        <>{!kane ? <Shot start={f < shot2 - 20 ? shot1 : shot2} kicker="bellingham" /> : <Shot start={shot3} kicker="kane" />}</>
      )}
      {/* the two-minute bracket */}
      <div style={{ position: "absolute", top: 420, width: "100%", textAlign: "center", opacity: interpolate(f, [at("goals", "space") - 4, at("goals", "space") + 4, MEXG - 10, MEXG - 2], [0, 1, 1, 0], CL) }}>
        <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: p.ink }}>36&apos; → 38&apos;</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.warn, marginLeft: 20 }}>2 minutes</span>
      </div>
      {/* goal list */}
      <div style={{ position: "absolute", top: 1420, left: 120, right: 120, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
        {list.map(([t, side, a]) =>
          f >= a ? (
            <div key={t} style={{ padding: "8px 18px", borderRadius: 14, backgroundColor: withAlpha(side === "eng" ? "#FFFFFF" : "#006847", 0.14), border: `2px solid ${side === "eng" ? "#FFFFFF" : "#2E9E62"}`, fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: p.ink, scale: String(pop(f, a, 10)) }}>
              {t}
            </div>
          ) : null,
        )}
      </div>
      {[SC1, SC2, SC3].map((s) => (
        <Sfx key={s} at={s} src="boom" volume={0.2} dur={40} />
      ))}
      {[shot1 + 4, shot2 + 4, shot3 + 4].map((s) => (
        <Sfx key={`k${s}`} at={s} src="click" volume={0.4} dur={10} />
      ))}
    </Fade>
  );
};

// ---------- 5 · the street hears it first: TV v BBC iPlayer ----------
const Behind: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.behind[1] - S.behind[0];
  const NB = at("behind", "neighbours");
  const partA = interpolate(f, [NB - 10, NB], [1, 0], CL);
  const lag = interpolate(f, [at("behind", "twentyMore"), at("behind", "behind") + 4], [0, 1], { ...CL, easing: EASE_OUT });
  const waves = [0, 1, 2, 3];
  return (
    <Fade len={len}>
      {/* A: shouting comes in through the window before the goal shows on his phone */}
      <div style={{ opacity: partA }}>
        <div style={{ position: "absolute", left: 60, top: 300, width: 560, height: 560, borderRadius: 24, border: "14px solid #3B4A66", overflow: "hidden", backgroundColor: "#0A1020" }}>
          <div style={{ position: "absolute", left: -260, top: 30, scale: "0.62", transformOrigin: "0 0" }}>
            <Houses w={1400} lit={[1, 1, 1, 1, 1]} burst={[0, 1, 2, 3, 4].map((i) => ((f + i * 9) % 50) / 50)} />
          </div>
          <div style={{ position: "absolute", left: 266, top: 0, width: 14, height: "100%", backgroundColor: "#3B4A66" }} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {waves.map((i) => {
            const t = ((f - at("behind", "hears") + i * 10) % 40) / 40;
            return f > at("behind", "hears") - 4 ? (
              <path key={i} d={`M${640 + t * 160} 460 Q${700 + t * 160} 580 ${640 + t * 160} 700`} stroke={p.warn} strokeWidth={8} fill="none" opacity={1 - t} strokeLinecap="round" />
            ) : null;
          })}
        </svg>
        <div style={{ position: "absolute", left: 700, top: 330 }}>
          <Adam size={430} expr="surprised" armL={interpolate(f, [at("behind", "hears") - 6, at("behind", "hears") + 4], [0, 148], CL)} tilt={-8} bounce={Math.sin(f / 6) * 2} />
        </div>
        <div style={{ position: "absolute", left: 120, top: 920, ...appear(f, at("behind", "before") - 6, 16) }}>
          <MatchPhone w={300} eng={0} mex={0} />
        </div>
      </div>
      {/* B: TV v stream */}
      <div style={{ opacity: 1 - partA }}>
        <div style={{ position: "absolute", left: 70, top: 420, textAlign: "center", ...appear(f, NB, 16) }}>
          <Tv w={440}>
            <Pitch w={396} h={220} ballX={0.97} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 56, color: "#FFFFFF", textShadow: "0 0 18px #000" }}>GOAL!</div>
          </Tv>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink, marginTop: 20 }}>Neighbours</div>
          <Label color={p.muted} style={{ fontSize: 26 }}>ON TV</Label>
        </div>
        <div style={{ position: "absolute", left: 640, top: 300, textAlign: "center", ...appear(f, at("behind", "yusufIs") - 2, 16) }}>
          <MatchPhone w={300} eng={0} mex={0} />
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink, marginTop: 20 }}>Adam</div>
          <Label color={ACC} style={{ fontSize: 26, opacity: fadeIn(f, at("behind", "iplayer") - 2, 6) }}>BBC iPLAYER</Label>
        </div>
        {/* the gap */}
        <div style={{ position: "absolute", left: 100, right: 100, top: 1250, opacity: fadeIn(f, at("behind", "streams") - 6, 10) }}>
          <div style={{ position: "relative", height: 16, borderRadius: 8, backgroundColor: p.line }}>
            <div style={{ position: "absolute", left: 0, top: -14, width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFFFFF" }} />
            <div style={{ position: "absolute", left: `calc(${lag * 82}% )`, top: -14, width: 44, height: 44, borderRadius: 22, backgroundColor: ACC, boxShadow: `0 0 30px ${ACC}` }} />
            <div style={{ position: "absolute", left: 0, top: 0, height: 16, borderRadius: 8, width: `${lag * 82}%`, backgroundColor: withAlpha(p.danger, 0.7) }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 40 }}>
            <Label color="#FFFFFF">TV</Label>
            <Label color={ACC} style={{ opacity: lag }}>STREAM</Label>
          </div>
        </div>
        <div style={{ position: "absolute", top: 1420, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 84, color: p.danger, ...appear(f, at("behind", "twentyMore"), 16) }}>
          20+ seconds behind
        </div>
        <div style={{ position: "absolute", left: 540 - 110, top: 1560, ...appear(f, at("behind", "yusufIs") - 2, 16) }}>
          <Adam
            size={330}
            phone
            expr={f >= at("behind", "twentyMore") ? "sad" : "neutral"}
            tilt={f >= at("behind", "twentyMore") ? 8 * Math.sin((f - at("behind", "twentyMore")) / 4) * Math.max(0, 1 - (f - at("behind", "twentyMore")) / 40) + 6 : 10}
            blink={blinkAt(f, 55)}
            bounce={Math.sin(f / 18) * 1.2}
          />
        </div>
      </div>
      <Sfx at={at("behind", "hears")} src="boom" volume={0.2} dur={40} />
      <Sfx at={at("behind", "behind")} src="denied" volume={0.2} dur={20} />
    </Fade>
  );
};

// ---------- 6 · squash, versions, chunks ----------
const VERSIONS = [
  { label: "Sharp HD", w: 1, blur: 0 },
  { label: "", w: 0.82, blur: 1 },
  { label: "", w: 0.66, blur: 2 },
  { label: "Mobile signal", w: 0.5, blur: 3.5 },
];
const Pipeline: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.pipeline[1] - S.pipeline[0];
  const PIC = at("pipeline", "pictures");
  const SQ = at("pipeline", "squashed");
  const VER = at("pipeline", "makes");
  const CH = at("pipeline", "chops");
  const intro = interpolate(f, [PIC - 10, PIC], [1, 0], CL);
  const squash = interpolate(f, [SQ, SQ + 18], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const partA = interpolate(f, [VER - 10, VER], [1, 0], CL);
  const cut = interpolate(f, [CH + 4, CH + 30], [0, 1], { ...CL, easing: EASE_OUT });
  const steps = ["Squash", "Versions", "Chunks", "Servers", "Phone"];
  const step = f >= CH ? 2 : f >= VER ? 1 : f >= PIC ? 0 : -1;
  return (
    <Fade len={len}>
      {/* progress rail */}
      <div style={{ position: "absolute", top: 200, left: 60, right: 60, display: "flex", justifyContent: "space-between", opacity: fadeIn(f, 6, 10) }}>
        {steps.map((s, i) => (
          <div key={s} style={{ textAlign: "center", width: 180 }}>
            <div style={{ width: 26, height: 26, borderRadius: 13, margin: "0 auto", backgroundColor: i <= step ? ACC : p.line, boxShadow: i === step ? `0 0 20px ${ACC}` : "none" }} />
            <div style={{ fontFamily: MONO, fontSize: 24, color: i === step ? p.ink : p.muted, marginTop: 8 }}>{s}</div>
          </div>
        ))}
      </div>
      {/* intro: a long way from the stadium to his phone */}
      <div style={{ opacity: intro }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <path
            d="M300 560 C 900 640, 160 900, 760 1010 S 300 1280, 640 1380"
            stroke={ACC}
            strokeWidth={10}
            strokeDasharray="22 18"
            fill="none"
            pathLength={1}
            opacity={0.9}
            strokeDashoffset={0}
            style={{ clipPath: `inset(0 0 ${100 - 100 * interpolate(f, [at("pipeline", "lotMore") - 6, at("pipeline", "yourPhone")], [0, 1], CL)}% 0)` }}
          />
        </svg>
        <div style={{ position: "absolute", left: 150, top: 400, textAlign: "center", ...appear(f, at("pipeline", "thingIs"), 14) }}>
          <svg width={300} height={160} viewBox="0 0 150 80">
            <ellipse cx={75} cy={50} rx={70} ry={26} fill="#1E2A44" stroke={p.ink} strokeWidth={3} />
            <ellipse cx={75} cy={48} rx={46} ry={14} fill="#1F7A43" />
            {[20, 50, 100, 130].map((x) => (
              <rect key={x} x={x} y={6} width={4} height={30} fill={p.muted} />
            ))}
          </svg>
          <Label color={p.muted}>STADIUM</Label>
        </div>
        <div style={{ position: "absolute", left: 640, top: 1280, ...appear(f, at("pipeline", "yourPhone") - 6, 14) }}>
          <MatchPhone w={200} eng={0} mex={0} />
        </div>
      </div>
      {/* A: pictures get squashed so they're small enough to send */}
      <div style={{ opacity: Math.min(1 - intro, partA) }}>
        <div
          style={{
            position: "absolute",
            left: 540 - (880 - 560 * squash) / 2,
            top: 520 + 140 * squash,
            width: 880 - 560 * squash,
            height: (880 - 560 * squash) * 0.5625,
            borderRadius: 20,
            overflow: "hidden",
            border: `4px solid ${p.ink}`,
          }}
        >
          <Pitch w={880 - 560 * squash} h={(880 - 560 * squash) * 0.5625} />
        </div>
        {[-1, 1].map((d) => (
          <div key={d} style={{ position: "absolute", top: 600, left: 540 + d * (470 - 290 * squash) - 30, width: 60, height: 360, borderRadius: 14, backgroundColor: p.warn, opacity: fadeIn(f, SQ - 6, 6) }} />
        ))}
      </div>
      {/* B: versions, then chopped into chunks */}
      <div style={{ opacity: 1 - partA }}>
        {VERSIONS.map((v, i) => {
          const W = 600 * v.w;
          const top = 500 + i * 230;
          const hi = (i === 0 && f >= at("pipeline", "sharpHD") && f < at("pipeline", "downTo")) || (i === 3 && f >= at("pipeline", "okay") - 6 && f < CH);
          const chunks = 5;
          return (
            <div key={i} style={{ position: "absolute", left: 120, top, scale: String(pop(f, VER + 8 + i * 6, 12)) }}>
              <div style={{ position: "relative", width: W, height: 170 }}>
                {Array.from({ length: chunks }, (_, c) => (
                  <div
                    key={c}
                    style={{
                      position: "absolute",
                      left: (W / chunks) * c + c * 18 * cut,
                      top: 0,
                      width: W / chunks + 1,
                      height: 170,
                      overflow: "hidden",
                      borderRadius: cut > 0.2 ? 10 : c === 0 ? "14px 0 0 14px" : c === chunks - 1 ? "0 14px 14px 0" : 0,
                      border: hi ? `4px solid ${p.warn}` : `2px solid ${withAlpha(p.ink, 0.4)}`,
                      boxSizing: "border-box",
                      filter: `blur(${v.blur}px)`,
                    }}
                  >
                    <div style={{ marginLeft: -(W / chunks) * c }}>
                      <Pitch w={W} h={170} />
                    </div>
                  </div>
                ))}
              </div>
              {v.label ? (
                <div style={{ position: "absolute", left: W + 26 + 72 * cut, top: 66, fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: hi ? p.warn : p.muted, whiteSpace: "nowrap" }}>
                  {v.label}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <Sfx at={SQ} src="whoosh" volume={0.3} dur={25} />
      <Sfx at={CH + 4} src="glitch" volume={0.25} dur={20} />
    </Fade>
  );
};

// ---------- 7 · servers everywhere, one server would fall over ----------
const SERVER_CITIES = ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Bristol", "Newcastle", "Cardiff", "Belfast", "Norwich", "Southampton", "Edinburgh", "Aberdeen", "Plymouth"];
const ONE_SERVER = { x: 830, y: 660 };
const FEED = { x: 960, y: 300 };
const Servers: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.servers[1] - S.servers[0];
  const BEC = at("servers", "because");
  const BUS = at("servers", "helped");
  const MIL = at("servers", "millions");
  const partA = interpolate(f, [BEC - 10, BEC], [1, 0], CL);
  const partC = fadeIn(f, BUS - 6, 8);
  const hot = fadeIn(f, at("servers", "sameServer") + 6, 6);
  const fall = interpolate(f, [at("servers", "fall"), at("servers", "overEnd")], [0, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  const count = Math.round(interpolate(f, [BUS + 6, at("servers", "everEnd")], [0, 48], { ...CL, easing: EASE_OUT }));
  const mapOpacity = 1 - partC;
  const cityAt = (i: number) => MIL - 6 + i * 2;
  const outline = interpolate(f, [0, 30], [0, 1], { ...CL, easing: EASE_OUT });
  return (
    <Fade len={len}>
      {/* the UK, dot by dot */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: mapOpacity }}>
        {UK_PATHS.map((d, k) => (
          <path key={k} d={d} fill={withAlpha(ACC, 0.07 * outline)} stroke={withAlpha(ACC, 0.45)} strokeWidth={2.5} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - outline} />
        ))}
        {CITIES.map(([n, lat, lon]) => {
          const c = proj(lat, lon);
          return <circle key={n} cx={c.x} cy={c.y} r={7} fill={withAlpha(p.ink, 0.35)} />;
        })}
        {/* chunks copied out to servers around the country */}
        {SERVER_CITIES.map((n, i) => {
          const city = CITIES.find((c) => c[0] === n);
          if (!city) return null;
          const c = proj(city[1], city[2]);
          const t = interpolate(f, [at("servers", "copied") + i * 3, at("servers", "copied") + 14 + i * 3], [0, 1], CL);
          return t > 0 && t < 1 ? <rect key={n} x={FEED.x + (c.x - FEED.x) * t - 10} y={FEED.y + (c.y - FEED.y) * t - 7} width={20} height={14} rx={3} fill={p.warn} opacity={partA} /> : null;
        })}
        {/* every town and city asking one server */}
        {CITIES.map(([n, lat, lon], i) => {
          const c = proj(lat, lon);
          const d = interpolate(f, [cityAt(i), cityAt(i) + 14], [0, 1], CL);
          return d > 0 ? (
            <line key={n} x1={c.x} y1={c.y} x2={c.x + (ONE_SERVER.x - c.x) * d} y2={c.y + (ONE_SERVER.y - c.y) * d} stroke={withAlpha(hot > 0.5 ? p.danger : ACC, 0.55)} strokeWidth={3} opacity={1 - partA} />
          ) : null;
        })}
      </svg>
      {/* A: servers round the country */}
      <div style={{ opacity: partA * mapOpacity }}>
        {SERVER_CITIES.map((n, i) => {
          const city = CITIES.find((c) => c[0] === n);
          if (!city) return null;
          const c = proj(city[1], city[2]);
          return (
            <div key={n} style={{ position: "absolute", left: c.x - 20, top: c.y - 48, scale: String(pop(f, at("servers", "servers") - 6 + i * 2, 10)) }}>
              <Server w={40} color={ACC} />
            </div>
          );
        })}
      </div>
      {/* B: phones in every town and city, one server */}
      <div style={{ opacity: (1 - partA) * mapOpacity }}>
        {CITIES.map(([n, lat, lon, side], i) => {
          const c = proj(lat, lon);
          const on = fadeIn(f, cityAt(i), 4);
          const box = labelBox(side, c.x, c.y);
          return (
            <React.Fragment key={n}>
              <div style={{ position: "absolute", left: c.x - 9, top: c.y - 16, width: 18, height: 32, borderRadius: 5, border: `2px solid ${p.ink}`, backgroundColor: withAlpha(ACC, 0.7), opacity: on, scale: String(pop(f, cityAt(i), 8)) }} />
              <div
                style={{
                  position: "absolute",
                  ...box,
                  fontFamily: MONO,
                  fontSize: 22,
                  color: p.ink,
                  opacity: on,
                  textShadow: "0 0 6px #000",
                }}
              >
                {n}
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ position: "absolute", left: ONE_SERVER.x - 60, top: ONE_SERVER.y - 80, rotate: `${fall * 88}deg`, transformOrigin: "100% 100%", translate: `0px ${fall * 50}px`, scale: String(pop(f, MIL - 10, 12)) }}>
          <Server w={120} color={ACC} hot={hot} />
        </div>
      </div>
      {/* C: iPlayer's busiest day */}
      <div style={{ opacity: partC }}>
        <div style={{ position: "absolute", top: 520, width: "100%", textAlign: "center" }}>
          <Label color={ACC} style={{ fontSize: 40 }}>BBC iPLAYER</Label>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 110, color: p.ink, marginTop: 30, ...appear(f, at("servers", "busiest") - 4, 20) }}>
            busiest day ever
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 96, color: p.warn, marginTop: 60 }}>{count} million</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 40, color: p.muted, marginTop: 10 }}>requests that day</div>
        </div>
      </div>
      {CITIES.map((_, i) => (i % 4 === 0 ? <Sfx key={`c${i}`} at={cityAt(i)} src="tick" volume={0.25} dur={8} /> : null))}
      <Sfx at={at("servers", "fall")} src="boom" volume={0.2} dur={40} />
      <Sfx at={at("servers", "busiest")} src="ding" volume={0.3} dur={40} />
    </Fade>
  );
};

// ---------- 8 · the phone saves a few chunks first ----------
const Buffer: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.buffer[1] - S.buffer[0];
  const ARR = [at("buffer", "phoneDoesnt"), at("buffer", "eachChunk"), at("buffer", "arrives")];
  const SAVES = at("buffer", "saves");
  const WOB = at("buffer", "wifi");
  const TOG = at("buffer", "putAll");
  const inTray = ARR.filter((a) => f >= a + 12).length - (f >= WOB + 14 ? 1 : 0);
  const strength = f >= WOB && f < at("buffer", "wobbleEnd") + 10 ? 0.15 + 0.15 * Math.sin(f) : 1;
  const partB = fadeIn(f, TOG - 6, 8);
  const SEGS = [
    { label: "squash", c: "#3B82F6" },
    { label: "versions", c: "#22C55E" },
    { label: "chunks", c: "#A78BFA" },
    { label: "servers", c: "#2EE59D" },
    { label: "saved up", c: "#FF8A3D" },
  ];
  return (
    <Fade len={len}>
      <div style={{ opacity: 1 - partB }}>
        {/* tray */}
        <div style={{ position: "absolute", left: 340, top: 420, width: 400, height: 110, borderRadius: 20, border: `3px dashed ${p.muted}`, display: "flex", alignItems: "center", gap: 16, padding: "0 20px", boxSizing: "border-box" }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 100, height: 70, borderRadius: 10, backgroundColor: i < inTray ? p.warn : "transparent", border: `2px solid ${withAlpha(p.ink, 0.3)}`, scale: String(i < inTray ? 1 : 0.9) }} />
          ))}
        </div>
        <Label color={p.muted} style={{ position: "absolute", left: 340, top: 545, fontSize: 24, opacity: fadeIn(f, SAVES - 4, 8) }}>SAVED UP</Label>
        {ARR.map((a, i) => {
          const t = interpolate(f, [a, a + 12], [0, 1], CL);
          return t > 0 && t < 1 ? <div key={i} style={{ position: "absolute", left: 540 - 50, top: 200 + 260 * t, width: 100, height: 70, borderRadius: 10, backgroundColor: p.warn }} /> : null;
        })}
        <div style={{ position: "absolute", left: 540 - 170, top: 620 }}>
          <MatchPhone w={340} eng={0} mex={0} label={f >= WOB ? "still playing" : undefined} />
        </div>
        <div style={{ position: "absolute", left: 790, top: 700, opacity: fadeIn(f, at("buffer", "soThe") - 4, 8), translate: `${f >= WOB && f < at("buffer", "wobbleEnd") + 10 ? Math.sin(f * 2.3) * 8 : 0}px 0px` }}>
          <Wifi size={140} strength={strength} color={strength < 0.5 ? p.danger : p.safe} />
          <Label color={p.muted} style={{ fontSize: 24, textAlign: "center" }}>WI-FI</Label>
        </div>
        <div style={{ position: "absolute", left: 540 - 133, top: 1360, ...appear(f, ARR[0] - 6, 16) }}>
          <Adam
            size={400}
            phone
            expr="happy"
            tilt={f >= WOB && f < at("buffer", "wobbleEnd") + 10 ? -6 : 10 + 2 * Math.sin(f / 20)}
            blink={blinkAt(f, 25)}
            bounce={Math.sin(f / 18) * 1.5}
          />
        </div>
      </div>
      {/* B: add it all up */}
      <div style={{ opacity: partB }}>
        <div style={{ position: "absolute", left: 80, right: 80, top: 640, display: "flex", height: 120, borderRadius: 18, overflow: "hidden" }}>
          {SEGS.map((s, i) => (
            <div
              key={s.label}
              style={{
                flex: interpolate(f, [TOG + 4 + i * 4, TOG + 12 + i * 4], [0, 1], CL),
                backgroundColor: s.c,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 24,
                color: "#06080D",
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              {s.label}
            </div>
          ))}
        </div>
        <svg width={920} height={80} style={{ position: "absolute", left: 80, top: 780, opacity: fadeIn(f, at("buffer", "yourTwenty") - 6, 8) }}>
          <path d="M6 6 Q6 40 40 40 H420 Q460 40 460 74 Q460 40 500 40 H880 Q914 40 914 6" stroke={p.ink} strokeWidth={5} fill="none" />
        </svg>
        <div style={{ position: "absolute", top: 900, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, color: p.danger, ...appear(f, at("buffer", "yourTwenty") - 2, 20) }}>
          ≈ 20 seconds
        </div>
      </div>
      {ARR.map((a) => (
        <Sfx key={a} at={a + 12} src="tick" volume={0.4} dur={10} />
      ))}
      <Sfx at={at("buffer", "yourTwenty")} src="boom" volume={0.2} dur={40} />
    </Fade>
  );
};

// ---------- 9 · the street saw it first; full time ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  const len = S.end[1] - S.end[0];
  const FO = at("end", "foundOut");
  const AT2 = at("end", "atTwoAm");
  const HELD = at("end", "heldOn");
  const partA = interpolate(f, [FO - 10, FO], [1, 0], CL);
  const partB = Math.min(1 - partA, interpolate(f, [HELD - 10, HELD], [1, 0], CL));
  const partC = fadeIn(f, HELD - 6, 8);
  const red = f >= at("end", "tenMen");
  return (
    <Fade len={len}>
      {/* A: the street */}
      <div style={{ opacity: partA }}>
        <div style={{ position: "absolute", left: 0, top: 560 }}>
          <Houses w={1080} lit={[1, 1, 1, 1, 1]} burst={[0, 1, 2, 3, 4].map((i) => interpolate(f, [at("end", "seeFirst") - 10 + i * 4, at("end", "seeFirst") + 26 + i * 4], [0, 1], CL))} />
        </div>
        <div style={{ position: "absolute", left: 540 - 133, top: 1280 }}>
          <Adam size={400} phone expr="neutral" tilt={12 + 2 * Math.sin(f / 16)} blink={blinkAt(f, 5)} bounce={Math.sin(f / 18) * 1.2} />
        </div>
      </div>
      {/* B: Adam gets it twenty seconds later, 2am, two up */}
      <div style={{ opacity: partB }}>
        <div style={{ position: "absolute", top: 220, width: "100%", display: "flex", justifyContent: "center", ...appear(f, AT2 - 4, 14) }}>
          <Clock text="02:00" size={72} color={ACC} />
        </div>
        <div style={{ position: "absolute", top: 400, width: "100%", display: "flex", justifyContent: "center", ...appear(f, at("end", "twoGoals") - 4, 14) }}>
          <Score eng={2} mex={0} minute="38'" scale={0.85} />
        </div>
        <div style={{ position: "absolute", left: 90, top: 640 }}>
          {(() => {
            const seen = at("end", "twentyLater");
            const cheer = interpolate(f, [seen - 4, seen + 6], [0, 1], { ...CL, easing: EASE_OUT });
            const pump = f >= at("end", "complaining") - 10 ? 20 * Math.abs(Math.sin(f / 3)) : 0;
            const jump = f >= seen ? Math.abs(Math.sin((f - seen) / 5)) * 16 : 0;
            return (
              <Adam
                size={560}
                expr={f >= seen - 4 ? "happy" : "surprised"}
                armL={cheer * 160}
                armR={cheer * 160 - pump}
                bounce={jump}
                blink={blinkAt(f, 30)}
              />
            );
          })()}
        </div>
        <div style={{ position: "absolute", left: 640, top: 700, rotate: "8deg" }}>
          <MatchPhone w={300} eng={2} mex={0} goal={fadeIn(f, at("end", "twentyLater") - 4, 6)} />
        </div>
        <div style={{ position: "absolute", left: 700, top: 600, fontFamily: MONO, fontWeight: 700, fontSize: 56, color: p.danger, ...appear(f, at("end", "twentyLater"), 12) }}>
          +20s
        </div>
      </div>
      {/* C: full time */}
      <div style={{ opacity: partC }}>
        <Label color={p.safe} style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", fontSize: 40 }}>FULL TIME</Label>
        <div style={{ position: "absolute", top: 340, width: "100%", display: "flex", justifyContent: "center" }}>
          <Score eng={3} mex={2} changedAt={at("end", "threeTwo")} />
        </div>
        <div style={{ position: "absolute", top: 560, left: 90, right: 90, display: "flex", justifyContent: "space-between", fontFamily: DISPLAY, fontSize: 32, color: p.muted, lineHeight: 1.5 }}>
          <div>
            Bellingham 36&apos;, 38&apos;
            <br />
            Kane 60&apos; (pen)
          </div>
          <div style={{ textAlign: "right" }}>
            Quiñones 42&apos;
            <br />
            Jiménez 69&apos; (pen)
          </div>
        </div>
        {/* ten men */}
        <div style={{ position: "absolute", top: 820, width: "100%", display: "flex", justifyContent: "center", gap: 18, opacity: fadeIn(f, at("end", "tenMen") - 10, 8) }}>
          {Array.from({ length: 11 }, (_, i) => (
            <div key={i} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: i === 10 && red ? "transparent" : "#FFFFFF", border: i === 10 && red ? `4px dashed ${p.muted}` : "none", position: "relative" }}>
              {i === 10 && red ? (
                <div style={{ position: "absolute", left: 14, top: -14, width: 30, height: 44, borderRadius: 5, backgroundColor: "#E5484D", rotate: "12deg", scale: String(pop(f, at("end", "tenMen"), 10)) }} />
              ) : null}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", top: 920, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 56, color: p.ink, ...appear(f, at("end", "tenMen") - 2, 12) }}>
          10 men
        </div>
        <div style={{ position: "absolute", top: 1080, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 24, ...appear(f, at("end", "homeTurf") - 4, 14) }}>
          <FlagMexico w={110} />
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 48, color: p.ink }}>
            Estadio Azteca, <span style={{ color: p.muted }}>Mexico City</span>
          </div>
        </div>
        <div style={{ position: "absolute", left: 540 - 150, top: 1290, ...appear(f, HELD - 4, 16) }}>
          <Adam
            size={450}
            expr="happy"
            flag
            wave={f / 2.6}
            armR={140 + 14 * Math.sin(f / 3.2)}
            armL={20 + 10 * Math.sin(f / 5)}
            bounce={Math.abs(Math.sin(f / 7)) * 8}
            blink={blinkAt(f, 60)}
          />
        </div>
      </div>
      <Sfx at={at("end", "threeTwo")} src="ding" volume={0.35} dur={40} />
      <Sfx at={at("end", "tenMen")} src="denied" volume={0.2} dur={20} />
    </Fade>
  );
};

const Outro: React.FC = () => (
  <CaseClosed
    accent={ACC}
    next={<>How Google Maps got <span style={{ color: ACC }}>Adam to Heathrow</span></>}
    disclaimer="Not affiliated with or endorsed by FIFA, the BBC or the FA."
  />
);

const SCENES: [SceneName, React.FC][] = [
  ["intro", Intro],
  ["night", Night],
  ["street", Street],
  ["goals", Goals],
  ["behind", Behind],
  ["pipeline", Pipeline],
  ["servers", Servers],
  ["buffer", Buffer],
  ["end", End],
  ["outro", Outro],
];

export const WorldCupEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill>
      <Background />
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <Fade len={S.follow[1] - S.follow[0]}>
          <FollowCard handle={handle} />
        </Fade>
      </Sequence>
      <Hud caseNo="002" topic="LIVE STREAMING" accent={ACC} />
      <Sequence name="Voiceover" from={VO_START} durationInFrames={VO_FRAMES} layout="none">
        <Audio src={staticFile("audio/vo/livestreaming.wav")} />
      </Sequence>
      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(fr) =>
          interpolate(fr, [0, 6, VO_START + 4, VO_START + VO_FRAMES, S.outro[0] + 10, WC_FRAMES - 45, WC_FRAMES], [0, 0.3, 0.12, 0.12, 0.3, 0.3, 0], CL)
        }
      />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
