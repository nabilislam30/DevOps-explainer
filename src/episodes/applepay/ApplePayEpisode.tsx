import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { CL, appear, fadeIn, pop } from "../../components/anim";
import { Caption } from "../../components/Caption";
import { CaseClosed } from "../../components/CaseClosed";
import { EpisodeShell, Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { Key, Lock, Server } from "../../components/Icons";
import { Mover, Nope, Panel, Tag, Tick, Waves, Wire } from "../../components/Kit";
import { SceneHeader } from "../../components/SceneHeader";
import { PaletteName, usePalette, withAlpha } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";

// CASE FILE #005 · "What happens when you tap your phone to pay" (Apple Pay)
// Sources: Apple Pay security and privacy overview (support.apple.com/101554);
// Apple Platform Security guide: "Payment authorization with Apple Pay".
// 7 scenes, 6 × 15-frame transitions → 1890 − 90 = 1800 frames = 60s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });
const CAP = 1250;

// ---------- drawings ----------
const IPhone: React.FC<{ w: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ w, children, style }) => (
  <div
    style={{
      position: "relative",
      width: w,
      height: w * 2.05,
      borderRadius: w * 0.16,
      backgroundColor: "#0A0A0F",
      border: `${Math.max(5, w * 0.03)}px solid #2B2B36`,
      boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
      overflow: "hidden",
      boxSizing: "border-box",
      ...style,
    }}
  >
    <div style={{ position: "absolute", top: w * 0.05, left: "50%", width: w * 0.3, height: w * 0.08, marginLeft: -w * 0.15, borderRadius: w * 0.04, backgroundColor: "#000" }} />
    {children}
  </div>
);

const CardFace: React.FC<{ w: number; number: string; label: string; color: string; strike?: number }> = ({ w, number, label, color, strike = 0 }) => (
  <div
    style={{
      position: "relative",
      width: w,
      height: w * 0.63,
      borderRadius: w * 0.06,
      background: `linear-gradient(135deg, ${color}, ${withAlpha(color, 0.45)})`,
      boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
      padding: w * 0.07,
      boxSizing: "border-box",
      color: "#FFFFFF",
    }}
  >
    <div style={{ width: w * 0.16, height: w * 0.12, borderRadius: w * 0.02, backgroundColor: "rgba(255,255,255,0.75)" }} />
    <div style={{ marginTop: w * 0.09, fontFamily: MONO, fontWeight: 700, fontSize: w * 0.06, letterSpacing: 0.5, whiteSpace: "nowrap" }}>{number}</div>
    <div style={{ marginTop: w * 0.05, fontFamily: MONO, fontSize: w * 0.048, opacity: 0.85, letterSpacing: 2 }}>{label}</div>
    {strike > 0 ? (
      <div style={{ position: "absolute", left: "4%", top: "50%", height: 8, width: `${92 * strike}%`, backgroundColor: "#FF5A6E", borderRadius: 4, rotate: "-8deg" }} />
    ) : null}
  </div>
);

const Terminal: React.FC<{ w: number; approved: number; amount?: string }> = ({ w, approved, amount = "£3.20" }) => {
  const p = usePalette();
  return (
    <div style={{ width: w, height: w * 1.45, borderRadius: w * 0.1, backgroundColor: "#16161E", border: "4px solid #2E2E3A", boxShadow: "0 24px 60px rgba(0,0,0,0.5)", padding: w * 0.08, boxSizing: "border-box" }}>
      <div
        style={{
          height: w * 0.62,
          borderRadius: w * 0.05,
          backgroundColor: approved > 0.5 ? withAlpha(p.accent, 0.18) : "#0B0B10",
          border: `3px solid ${approved > 0.5 ? p.accent : "#2E2E3A"}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        {approved > 0.5 ? (
          <>
            <Tick size={w * 0.22} color={p.accent} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: w * 0.085, color: p.accent }}>APPROVED</div>
          </>
        ) : (
          <>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: w * 0.15, color: "#FFFFFF" }}>{amount}</div>
            <Waves size={w * 0.22} color={p.muted} />
          </>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: w * 0.04, marginTop: w * 0.08 }}>
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} style={{ height: w * 0.1, borderRadius: w * 0.03, backgroundColor: "#2A2A36" }} />
        ))}
      </div>
    </div>
  );
};

const Chip: React.FC<{ w: number; label: string; color: string; children?: React.ReactNode }> = ({ w, label, color, children }) => (
  <div style={{ position: "relative", width: w, height: w * 0.78 }}>
    {/* pins */}
    {Array.from({ length: 5 }, (_, i) => (
      <React.Fragment key={i}>
        <div style={{ position: "absolute", top: -12, left: w * 0.12 + i * w * 0.18, width: w * 0.07, height: 14, borderRadius: 3, backgroundColor: withAlpha(color, 0.6) }} />
        <div style={{ position: "absolute", bottom: -12, left: w * 0.12 + i * w * 0.18, width: w * 0.07, height: 14, borderRadius: 3, backgroundColor: withAlpha(color, 0.6) }} />
      </React.Fragment>
    ))}
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: 20,
        backgroundColor: "#0E1513",
        border: `4px solid ${color}`,
        boxShadow: `0 0 40px ${withAlpha(color, 0.3)}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}
    >
      {children}
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: w * 0.075, letterSpacing: 2, color }}>{label}</div>
    </div>
  </div>
);

// ---------- 1 · Hook ----------
const TAP = 70;
const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const move = interpolate(f, [10, TAP], [0, 1], { ...CL, easing: Easing.bezier(0.4, 0, 0.2, 1) });
  const ring = interpolate(f, [TAP, TAP + 24], [0, 1], CL);
  const reveal = interpolate(f, [150, 175], [0, 1], CL);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: p.accent, opacity: fadeIn(f, 0) }}>
        A CAFÉ ON DEANSGATE, MANCHESTER
      </div>
      <div style={{ position: "absolute", left: 600, top: 420, ...appear(f, 0, 30) }}>
        <Terminal w={360} approved={f >= TAP + 14 ? 1 : 0} />
      </div>
      {/* tap ripple */}
      {f >= TAP ? (
        <div style={{ position: "absolute", left: 600 + 180 - 160 * ring, top: 560 - 160 * ring, width: 320 * ring, height: 320 * ring, borderRadius: "50%", border: `6px solid ${p.accent}`, opacity: 1 - ring }} />
      ) : null}
      <div style={{ position: "absolute", left: 90 + 270 * move, top: 470 - 30 * move, rotate: `${-14 + 10 * move}deg`, opacity: fadeIn(f, 4) }}>
        <IPhone w={240}>
          <div style={{ position: "absolute", left: 18, right: 18, top: 120 }}>
            <CardFace w={194} number="•••• 2045" label="BARCLAYS DEBIT" color="#326CE5" />
          </div>
        </IPhone>
      </div>

      {/* the card number the shop never sees */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: reveal }}>
        <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: p.muted }}>YUSUF&apos;S REAL CARD NUMBER</div>
        <div style={{ position: "relative", fontFamily: MONO, fontWeight: 700, fontSize: 64, color: p.ink, letterSpacing: 2 }}>
          4921 7730 1186 2045
          <div style={{ position: "absolute", left: -10, right: -10, top: "50%", height: 8, borderRadius: 4, backgroundColor: p.danger, scale: `${interpolate(f, [185, 205], [0, 1], CL)} 1`, transformOrigin: "left" }} />
        </div>
        <Tag color={p.danger} ink="#FFFFFF" size={28} style={{ opacity: fadeIn(f, 205) }}>
          THE SHOP NEVER SEES IT
        </Tag>
      </div>

      <Caption from={8} to={TAP + 50} top={CAP}>
        Yusuf taps his phone to pay for a coffee.
      </Caption>
      <Caption from={TAP + 52} to={268} top={CAP}>
        It&apos;s done in a second, but the shop <b style={{ color: p.accent }}>never sees his card number.</b>
      </Caption>
      <Sfx at={4} src="whoosh" volume={0.4} />
      <Sfx at={TAP} src="click" volume={0.7} dur={10} />
      <Sfx at={TAP + 14} src="ding" volume={0.5} dur={40} />
      <Sfx at={190} src="stamp" volume={0.45} dur={25} />
    </AbsoluteFill>
  );
};

// ---------- 2 · Stand-in number ----------
const StandInScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const bank = { x: 860, y: 600 };
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 1 · ADD THE CARD" color={p.accent} title="A stand-in" />

      <div style={{ position: "absolute", left: 80, top: 480, ...appear(f, 6, 30) }}>
        <CardFace w={330} number="4921 7730 1186 2045" label="BARCLAYS DEBIT" color="#326CE5" />
      </div>
      <Wire x1={420} y1={585} x2={760} y2={585} at={30} color={p.muted} />
      <Panel x={760} y={480} w={240} h={220} at={34} color={p.series[1]}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 8 }}>
          <Server size={90} color={p.ink} />
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink }}>BARCLAYS</div>
        </div>
      </Panel>

      {/* the bank creates a stand-in number → into the phone's Secure Element */}
      <Mover from={bank} to={{ x: 540, y: 900 }} at={90} dur={36} arc={60} hide={false}>
        <div style={{ opacity: f < 130 ? 1 : 0 }}>
          <Tag color={p.accent} ink={p.accentInk} size={26}>
            STAND-IN 5310 •••• 8842
          </Tag>
        </div>
      </Mover>
      <div style={{ position: "absolute", left: 540 - 190, top: 770, ...appear(f, 60, 30) }}>
        <Chip w={380} label="SECURE ELEMENT" color={p.accent}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: fadeIn(f, 126) }}>
            <Lock size={46} color={p.accent} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink }}>5310 •••• 8842</div>
          </div>
        </Chip>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1110, display: "flex", justifyContent: "center", gap: 24 }}>
        {[
          { at: 175, t: "Apple can't read it" },
          { at: 205, t: "Not backed up to iCloud" },
        ].map((b) => (
          <div key={b.t} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 18, backgroundColor: p.panel, border: `3px solid ${p.line}`, ...appear(f, b.at, 20) }}>
            <Nope size={34} color={p.danger} ink="#FFFFFF" />
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, color: p.ink }}>{b.t}</div>
          </div>
        ))}
      </div>

      <Caption from={8} to={150} top={CAP}>
        When Yusuf added his Barclays card, Barclays created a <b style={{ color: p.accent }}>stand-in number</b> just for his phone.
      </Caption>
      <Caption from={152} to={298} top={CAP}>
        It&apos;s kept in a separate chip called the <b style={{ color: p.accent }}>Secure Element.</b>
      </Caption>
      <Sfx at={34} src="tick" volume={0.4} dur={10} />
      <Sfx at={90} src="whoosh" volume={0.4} />
      <Sfx at={126} src="lock" volume={0.5} dur={20} />
      <Sfx at={175} src="tick" volume={0.35} dur={8} />
      <Sfx at={205} src="tick" volume={0.35} dur={8} />
    </AbsoluteFill>
  );
};

// ---------- 3 · Face ID → Secure Enclave → Secure Element ----------
const FaceScan: React.FC<{ size: number; t: number; ok: boolean; color: string }> = ({ size, t, ok, color }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    {/* corners */}
    {[
      "M8 28 V8 H28",
      "M72 8 H92 V28",
      "M92 72 V92 H72",
      "M28 92 H8 V72",
    ].map((d) => (
      <path key={d} d={d} fill="none" stroke={ok ? color : "#FFFFFF"} strokeWidth={5} strokeLinecap="round" />
    ))}
    {/* face */}
    <circle cx={50} cy={50} r={26} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={3} />
    <circle cx={41} cy={45} r={2.5} fill="#FFFFFF" />
    <circle cx={59} cy={45} r={2.5} fill="#FFFFFF" />
    <path d="M41 59 Q50 65 59 59" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
    {/* scan line */}
    {!ok ? <line x1={14} x2={86} y1={18 + 64 * t} y2={18 + 64 * t} stroke={color} strokeWidth={3} opacity={0.9} /> : null}
  </svg>
);
const ConfirmScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const OK = 75;
  const GO = 150;
  const open = interpolate(f, [GO + 26, GO + 40], [0, 1], CL);
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 2 · PROVE IT'S YOU" color={p.accent} title="Two chips" />
      <div style={{ position: "absolute", left: 540 - 150, top: 440, ...appear(f, 4, 30) }}>
        <FaceScan size={300} t={(f % 40) / 40} ok={f >= OK} color={p.accent} />
      </div>
      <div style={{ position: "absolute", top: 760, width: "100%", textAlign: "center", opacity: fadeIn(f, OK) }}>
        <Tag color={p.accent} ink={p.accentInk} size={28}>
          FACE ID OR PASSCODE ✓
        </Tag>
      </div>

      <div style={{ position: "absolute", left: 70, top: 880, ...appear(f, 95, 30) }}>
        <Chip w={400} label="SECURE ENCLAVE" color={p.series[4]}>
          <Key size={60} color={p.series[4]} />
        </Chip>
      </div>
      <div style={{ position: "absolute", left: 610, top: 880, ...appear(f, 105, 30) }}>
        <Chip w={400} label="SECURE ELEMENT" color={p.accent}>
          <Lock size={60} color={open > 0 ? p.accent : p.muted} open={open} />
        </Chip>
      </div>
      <Mover from={{ x: 470, y: 1035 }} to={{ x: 700, y: 1035 }} at={GO} dur={26} hide>
        <Tag color={p.series[4]} ink="#0B0B1A" size={24}>
          GO-AHEAD
        </Tag>
      </Mover>

      <Caption from={8} to={140} top={CAP}>
        At the till, Yusuf confirms it&apos;s him with <b style={{ color: p.accent }}>Face ID</b> or his passcode.
      </Caption>
      <Caption from={142} to={283} top={CAP}>
        Only then does the <b style={{ color: p.series[4] }}>Secure Enclave</b> let the payment chip release anything.
      </Caption>
      <Sfx at={OK} src="ding" volume={0.45} dur={40} />
      <Sfx at={GO} src="whoosh" volume={0.4} />
      <Sfx at={GO + 26} src="click" volume={0.6} dur={10} />
    </AbsoluteFill>
  );
};

// ---------- 4 · One-time code ----------
const CodeScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const MIX = 140;
  const SEND = 205;
  const counter = f < 70 ? "0041" : "0042";
  const merge = interpolate(f, [MIX, MIX + 24], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const ingredients = [
    { at: 20, x: 80, icon: <Key size={54} color={p.series[4]} />, title: "SECRET KEY", value: "inside the chip", c: p.series[4] },
    { at: 50, x: 395, icon: <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: p.series[1] }}>{counter}</div>, title: "COUNTER", value: "goes up every time", c: p.series[1] },
    { at: 80, x: 710, icon: <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 44, color: p.warn }}>7F3A</div>, title: "RANDOM NUMBER", value: "from the card machine", c: p.warn },
  ];
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 3 · TAP" color={p.accent} title="A one-time code" />
      {ingredients.map((g) => {
        const tx = (540 - (g.x + 145)) * merge;
        const ty = 250 * merge;
        return (
          <div key={g.title} style={{ position: "absolute", left: g.x, top: 470, translate: `${tx}px ${ty}px`, scale: String(1 - 0.5 * merge), opacity: (1 - merge) * fadeIn(f, g.at) }}>
            <Panel x={0} y={0} w={290} h={260} at={g.at} color={g.c} style={{ position: "relative" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 10, padding: 10, boxSizing: "border-box", textAlign: "center" }}>
                {g.icon}
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: g.c }}>{g.title}</div>
                <div style={{ fontFamily: DISPLAY, fontSize: 26, color: p.muted }}>{g.value}</div>
              </div>
            </Panel>
          </div>
        );
      })}
      {f >= 70 && f < 80 ? <div style={{ position: "absolute", left: 395 + 145 - 40, top: 470 + 60, width: 80, height: 80, borderRadius: 40, border: `4px solid ${p.series[1]}`, opacity: 1 - (f - 70) / 10 }} /> : null}

      {/* the result */}
      <div style={{ position: "absolute", top: 790, width: "100%", display: "flex", justifyContent: "center", scale: String(pop(f, MIX + 22, 14)), opacity: fadeIn(f, MIX + 20) }}>
        <div style={{ padding: "18px 30px", borderRadius: 22, backgroundColor: withAlpha(p.accent, 0.15), border: `4px solid ${p.accent}`, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: p.accent }}>ONE-TIME CODE</div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: p.ink }}>a9c4 e71b 03d2</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 26, color: p.muted }}>only for this payment</div>
        </div>
      </div>

      {/* phone → card machine */}
      <div style={{ position: "absolute", left: 90, top: 1010, display: "flex", alignItems: "center", gap: 18, opacity: fadeIn(f, SEND - 10) }}>
        <Tag color={p.panel2} ink={p.ink} size={24}>
          PHONE
        </Tag>
      </div>
      <div style={{ position: "absolute", right: 90, top: 1010, opacity: fadeIn(f, SEND - 10) }}>
        <Tag color={p.panel2} ink={p.ink} size={24}>
          CARD MACHINE
        </Tag>
      </div>
      <Mover from={{ x: 260, y: 1110 }} to={{ x: 820, y: 1110 }} at={SEND} dur={36}>
        <div style={{ display: "flex", gap: 10 }}>
          <Tag color={p.accent} ink={p.accentInk} size={22}>
            STAND-IN NUMBER
          </Tag>
          <Tag color={p.ink} ink="#06080D" size={22}>
            + CODE
          </Tag>
        </div>
      </Mover>

      <Caption from={8} to={160} top={CAP}>
        The phone sends that stand-in number, along with a <b style={{ color: p.accent }}>code made for this one payment.</b>
      </Caption>
      <Caption from={162} to={328} top={CAP}>
        The code is built from a secret key, a counter that goes up each time he pays, and a random number from the card machine.
      </Caption>
      {[20, 50, 80].map((a) => (
        <Sfx key={a} at={a} src="tick" volume={0.4} dur={8} />
      ))}
      <Sfx at={MIX} src="whoosh" volume={0.4} />
      <Sfx at={MIX + 22} src="ding" volume={0.45} dur={40} />
      <Sfx at={SEND} src="whoosh" volume={0.35} />
    </AbsoluteFill>
  );
};

// ---------- 5 · The bank checks ----------
const CheckScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const nodes = [
    { x: 80, label: "CARD MACHINE" },
    { x: 400, label: "CARD NETWORK" },
    { x: 720, label: "BARCLAYS" },
  ];
  const Q1 = 110;
  const Q2 = 145;
  const OK = 185;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 4 · CHECK" color={p.accent} title="The bank decides" />
      {nodes.map((n, i) => (
        <Panel key={n.label} x={n.x} y={460} w={280} h={150} at={6 + i * 10} color={i === 2 ? p.series[1] : p.line}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontFamily: MONO, fontWeight: 700, fontSize: 25, color: p.ink, textAlign: "center" }}>{n.label}</div>
        </Panel>
      ))}
      <Mover from={{ x: 220, y: 650 }} to={{ x: 860, y: 650 }} at={40} dur={50}>
        <Tag color={p.accent} ink={p.accentInk} size={22}>
          STAND-IN + CODE
        </Tag>
      </Mover>

      <Panel x={120} y={720} w={840} h={300} at={95} color={p.series[1]}>
        <div style={{ padding: "26px 34px", display: "flex", flexDirection: "column", gap: 26 }}>
          {[
            { at: Q1, t: "Is this code new?" },
            { at: Q2, t: "Did it come from Yusuf's phone?" },
          ].map((q) => (
            <div key={q.t} style={{ display: "flex", alignItems: "center", gap: 20, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink, opacity: fadeIn(f, q.at - 10) }}>
              <div style={{ scale: String(pop(f, q.at, 12)) }}>
                <Tick size={60} color={p.accent} />
              </div>
              {q.t}
            </div>
          ))}
        </div>
      </Panel>
      <div style={{ position: "absolute", top: 1060, width: "100%", display: "flex", justifyContent: "center", opacity: f >= OK ? 1 : 0, scale: String(interpolate(f, [OK, OK + 8], [2, 1], CL)) }}>
        <div style={{ padding: "12px 40px", border: `8px solid ${p.accent}`, borderRadius: 20, rotate: "-4deg", fontFamily: MONO, fontWeight: 700, fontSize: 80, color: p.accent, backgroundColor: p.stampBg }}>APPROVED</div>
      </div>

      <Caption from={8} to={175} top={CAP}>
        Barclays checks that the code is <b style={{ color: p.accent }}>new</b>, and that it <b style={{ color: p.accent }}>really came from his phone</b>…
      </Caption>
      <Caption from={177} to={298} top={CAP}>
        …and then it approves the payment.
      </Caption>
      <Sfx at={40} src="whoosh" volume={0.35} />
      <Sfx at={Q1} src="tick" volume={0.5} dur={10} />
      <Sfx at={Q2} src="tick" volume={0.5} dur={10} />
      <Sfx at={OK} src="stamp" volume={0.55} dur={25} />
    </AbsoluteFill>
  );
};

// ---------- 6 · Verdict ----------
const VerdictScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const col = (x: number, at: number, title: string, color: string, rows: { t: string; ok: boolean }[]) => (
    <Panel x={x} y={620} w={440} h={400} at={at} color={color}>
      <div style={{ padding: "26px 26px", display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color }}>{title}</div>
        {rows.map((r, i) => (
          <div key={r.t} style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: p.ink, opacity: fadeIn(f, at + 14 + i * 10) }}>
            {r.ok ? <Tick size={44} color={p.accent} /> : <Nope size={44} color={p.danger} ink="#FFFFFF" />}
            {r.t}
          </div>
        ))}
      </div>
    </Panel>
  );
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(f, 0) }}>THE VERDICT</div>
      <div style={{ position: "absolute", top: 280, left: 80, right: 80, fontFamily: DISPLAY, fontWeight: 700, fontSize: 66, lineHeight: 1.08, color: p.ink, ...appear(f, 4) }}>
        The shop gets paid. It never gets the card number.
      </div>
      {col(60, 40, "THE SHOP GETS", p.accent, [
        { t: "A stand-in number", ok: true },
        { t: "A one-time code", ok: true },
        { t: "Paid", ok: true },
      ])}
      {col(580, 80, "THE SHOP NEVER GETS", p.danger, [{ t: "The real card number", ok: false }])}

      <Caption from={110} to={282} top={CAP}>
        So the shop gets paid, but it never gets Yusuf&apos;s <b style={{ color: p.accent }}>real card number.</b>
      </Caption>
      <Sfx at={4} src="boom" volume={0.4} dur={40} />
      <Sfx at={40} src="tick" volume={0.4} dur={8} />
      <Sfx at={80} src="tick" volume={0.4} dur={8} />
    </AbsoluteFill>
  );
};

const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      disclaimer="Not affiliated with or endorsed by the companies named."
      next={
        <>
          How Google blurs your face on <span style={{ color: "#5B9BFF" }}>Street View</span>
        </>
      }
    />
  );
};

export const ApplePayEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="005" topic="APPLE PAY">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={270}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Stand-in number" durationInFrames={300}>
        <StandInScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Face ID + chips" durationInFrames={285}>
        <ConfirmScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="One-time code" durationInFrames={330}>
        <CodeScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Bank check" durationInFrames={300}>
        <CheckScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Verdict" durationInFrames={285}>
        <VerdictScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
        <OutroScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);

