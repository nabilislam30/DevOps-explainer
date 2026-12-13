import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { slam } from "../worldcup/fx";
import { proj, UK_PATHS } from "../worldcup/ukmap";
import { chunkScript, CL, Fade, H, Leader, Roundel, TFL, Timer, TopCaptions, W } from "../shared/reel";
import GLOBE from "../../../public/renders/globe_flight.json";
import READER from "../../../public/renders/reader_exploded.json";
import LEDGER from "../../../public/renders/ledger_night.json";
import LEDGER_B from "../../../public/renders/ledger_broadcast.json";

// CASE FILE #008 · The gate that doesn't check your money.
// Adam lands at Heathrow with £0 in his account, taps in on the Elizabeth line, and the gate opens.
// Blender hero shots (globe, gate, exploded reader) under a Remotion layer in the reference-reel style.
// Facts: gate decides offline (chip check + local deny list) within ~0.5 s; taps aggregated into one daily
// charge after caps; declined cards go on the deny list sent to every station (Mastercard, TfL).

const p = PALETTES.floodlightBlue;
const GREEN = "#34E07A";
const RED = "#FF4D4D";
const CYAN = "#7FE7FF";
const ease = Easing.bezier(0.45, 0, 0.2, 1);

const S = {
  hook: [0, 240],
  tap: [232, 434],
  explode: [426, 624],
  check: [616, 1039],
  open: [1031, 1104],
  bank: [1096, 1664],
  platform: [1656, 1846],
  journey: [1838, 2210],
  night: [2202, 3070],
  declined: [3062, 3200],
  broadcast: [3192, 3400],
  refused: [3392, 3560],
  end: [3552, 3730],
  outro: [3722, 3850],
  follow: [3840, 3945],
} as const;
export const TUBE_FRAMES = S.follow[1];

const SCRIPT: [keyof typeof S, string][] = [
  ["hook", "It's the day before payday, and Adam's got 37p in his bank account. He's just flown back from Istanbul and needs to get home from Heathrow."],
  ["tap", "He heads down to the station at Terminals 2 and 3 to jump on the Elizabeth line. The journey costs way more than 37p. He taps his phone on the barrier anyway, and it opens."],
  ["explode", "That's because the barrier doesn't check how much money you've got. It has a split second to let you through, and asking your bank would take too long."],
  ["check", "So it checks two things by itself. One, that the card on his phone is real and not a copy. Two, that the card isn't on TfL's deny list, which is a list of cards that owe TfL money. Adam's card passes both, so he's through."],
  ["bank", "It has to work like this. Asking a bank takes longer than a split second. At rush hour, thousands of people go through these barriers, and if every one of them waited for a bank, the queue would go back up the escalator. So the barrier lets you through now, and TfL sorts the money out later."],
  ["platform", "Adam takes the Elizabeth line to Ealing Broadway."],
  ["journey", "Then he changes to the Central line and taps out at Shepherd's Bush. TfL now knows where he started and where he finished, but it still hasn't charged him anything."],
  ["night", "The charging happens overnight. Every tap from every barrier in London gets sent back to TfL. The travel day ends at half four in the morning. Then TfL matches each tap in with its tap out to work out every journey, and adds up the day. If it comes to more than the daily cap, you only pay the cap. Your bank gets one charge for the whole day. Doing it all in one go like this is called batch processing."],
  ["declined", "When TfL tries to take the money, Adam's bank declines it. He's still only got 37p."],
  ["broadcast", "So his card goes on the deny list, and that list is sent to every barrier in London."],
  ["refused", "The next morning, Adam taps in at Shepherd's Bush. This time the barrier stays shut."],
  ["end", "The barrier never checked his bank balance. It only checked whether his card owed TfL money."],
  ["outro", "Next time, why Instagram won't load in Shanghai."],
];
const KEYS = new Set("37p payday heathrow opens money split second bank real copy deny list both later shepherd's bush anything overnight tfl journey cap charge batch processing declines shut balance owed shanghai".split(" "));
const CHUNKS = chunkScript(S, SCRIPT, 5);

// ---------- footage helpers ----------
const Clip: React.FC<{ name: string; from?: number; rate?: number; freezeAt?: number; scale?: number; dim?: number; shift?: number }> = ({ name, from = 0, rate = 1, freezeAt, scale = 1, dim = 0, shift = 0 }) => {
  const f = useCurrentFrame();
  const v = <OffthreadVideo src={staticFile(`renders/${name}.mp4`)} startFrom={from} playbackRate={rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
  return (
    <AbsoluteFill style={{ transform: `translateY(${shift}px) scale(${scale})`, backgroundColor: "#05070E" }}>
      {freezeAt !== undefined && f >= freezeAt ? <Freeze frame={freezeAt}>{v}</Freeze> : v}
      {dim > 0 ? <AbsoluteFill style={{ backgroundColor: `rgba(4,6,16,${dim})` }} /> : null}
    </AbsoluteFill>
  );
};
// a prop rendered on transparent background (Blender), placed and sized by Remotion
const Prop: React.FC<{ name: string; x: number; y: number; size: number; freezeAt?: number; o?: number; rot?: number }> = ({ name, x, y, size, freezeAt, o = 1, rot = 0 }) => {
  const f = useCurrentFrame();
  const v = <OffthreadVideo transparent src={staticFile(`renders/${name}.webm`)} muted style={{ width: "100%", height: "100%" }} />;
  return o > 0.01 ? (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: o, rotate: `${rot}deg` }}>
      {freezeAt !== undefined && f >= freezeAt ? <Freeze frame={freezeAt}>{v}</Freeze> : v}
    </div>
  ) : null;
};
const at = <T,>(rows: T[], f: number) => rows[Math.max(0, Math.min(rows.length - 1, Math.round(f)))];
const Vignette: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,18,0.75) 0%, rgba(5,7,18,0) 26%, rgba(5,7,18,0) 70%, rgba(5,7,18,0.8) 100%)", pointerEvents: "none" }} />;
const TopShade: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,14,0.97) 0%, rgba(5,7,14,0.94) 22%, rgba(5,7,14,0) 31%)", pointerEvents: "none" }} />;
const StationTag: React.FC<{ ring: string; name: string; line: string; o?: number }> = ({ ring, name, line, o = 1 }) => (
  <div style={{ position: "absolute", left: 56, top: 1420, display: "flex", alignItems: "center", gap: 14, opacity: o }}>
    <Roundel size={84} ring={ring} />
    <div style={{ fontFamily: MONO }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: "#FFFFFF", letterSpacing: 1 }}>{name}</div>
      <div style={{ fontSize: 19, letterSpacing: 3, color: ring === TFL.purple ? "#B8A6F0" : "#FF8C86" }}>{line}</div>
    </div>
  </div>
);

// ---------- 1 · the whole planet, then Adam's flight home; his card is on £0 ----------
type G = { from: [number, number, boolean]; to: [number, number, boolean]; plane: [number, number, boolean] };
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const g = at(GLOBE, f) as unknown as G;
  const cardOut = interpolate(f, [168, 188], [0, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  return (
    <Fade len={S.hook[1] - S.hook[0]} first>
      <Clip name="globe_flight" freezeAt={209} />
      <Vignette />
      <Leader x={g.from[0] * W} y={g.from[1] * H} dx={120} dy={130} title="ISTANBUL" sub="Adam's flight home" o={interpolate(f, [66, 78, 112, 122], [0, 1, 1, 0], CL)} />
      {g.plane[2] ? <Leader x={g.plane[0] * W} y={g.plane[1] * H} dx={-150} dy={-170} title="ADAM" sub="flying home to London" color={CYAN} o={interpolate(f, [100, 110, 166, 174], [0, 1, 1, 0], CL)} /> : null}
      <Leader x={g.to[0] * W} y={g.to[1] * H} dx={140} dy={-160} title="LONDON · HEATHROW" color="#B8A6F0" o={interpolate(f, [178, 190], [0, 1], CL)} />
      {/* his debit card, and what's left on it */}
      <AbsoluteFill style={{ opacity: 1 - cardOut, translate: `0 ${cardOut * 260}px` }}>
        <Sequence from={56}>
          <Prop name="card" x={W / 2} y={1340} size={820} freezeAt={89} />
        </Sequence>
        {f >= 84 ? (
          <div style={{ position: "absolute", left: 150, right: 150, top: 1640, textAlign: "center", ...slam(f, 84, 1.3) }}>
            <span style={{ display: "inline-flex", alignItems: "baseline", gap: 16, padding: "12px 24px", borderRadius: 16, background: "rgba(8,12,30,0.85)", border: "1.5px solid rgba(255,255,255,0.25)", fontFamily: DISPLAY }}>
              <span style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 2, color: "#C8D1E6" }}>AVAILABLE</span>
              <span style={{ fontSize: 64, fontWeight: 700, color: RED }}>£0.37</span>
            </span>
          </div>
        ) : null}
      </AbsoluteFill>
    </Fade>
  );
};

// ---------- 2 · the tap ----------
const TAP_RATE = 0.6;
const CONTACT = Math.round(34 / TAP_RATE);
const OPENED = Math.round(52 / TAP_RATE);
// one clean pill, no timers
const Pill: React.FC<{ text: React.ReactNode; color: string; at: number; top?: number; o?: number }> = ({ text, color, at: a, top = 600, o = 1 }) => {
  const f = useCurrentFrame();
  return f >= a && o > 0.01 ? (
    <div style={{ position: "absolute", right: 56, top, opacity: o }}>
      <div style={{ ...slam(f, a, 1.4), fontFamily: MONO, fontSize: 30, fontWeight: 700, letterSpacing: 2, padding: "12px 20px", borderRadius: 10, background: "rgba(6,9,20,0.86)", border: `2px solid ${color}`, color: "#FFFFFF" }}>{text}</div>
    </div>
  ) : null;
};
const Tap: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.tap[1] - S.tap[0]}>
      <Clip name="gate_open" rate={TAP_RATE} freezeAt={148} />
      <TopShade />
      <StationTag ring={TFL.purple} name="Heathrow Terminals 2 & 3" line="ELIZABETH LINE" />
      {f >= CONTACT ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: interpolate(f, [CONTACT, CONTACT + 6], [0.22, 0], CL) }} /> : null}
      <Pill at={OPENED + 6} color={GREEN} text={<>GATE · <span style={{ color: GREEN }}>OPEN</span></>} o={interpolate(f, [OPENED + 6, OPENED + 12, 126, 134], [0, 1, 1, 0], CL)} />
      <Pill at={136} color={RED} text={<>BANK · <span style={{ color: RED }}>NOT ASKED</span></>} />
    </Fade>
  );
};

// ---------- 3 · inside the reader (Blender: layers separate, Adam's phone comes down over it) ----------
type RAnchor = { top: [number, number]; coil: [number, number]; board: [number, number]; memory: [number, number]; base: [number, number]; phone: [number, number] };
const READER_RATE = 0.5;
const RS = 150; // reader shots sit 150px lower, clear of the captions
const Explode: React.FC = () => {
  const f = useCurrentFrame();
  const r = at(READER, f * READER_RATE) as unknown as RAnchor;
  const P = (k: keyof RAnchor) => ({ x: r[k][0] * W, y: r[k][1] * H + RS });
  const lab = (a: number) => interpolate(f, [a, a + 10], [0, 1], CL);
  return (
    <Fade len={S.explode[1] - S.explode[0]}>
      <Clip name="reader_exploded" rate={READER_RATE} shift={RS} />
      <Leader {...P("top")} dx={-230} dy={-90} title="TOP COVER" sub="the disc you tap" size={1.25} o={lab(70)} />
      <Leader {...P("coil")} dx={250} dy={40} title="ANTENNA" sub="copper coil" color="#FF9A5C" size={1.25} o={lab(88)} />
      <Leader {...P("board")} dx={-250} dy={60} title="CIRCUIT BOARD" sub="processor + memory" size={1.25} o={lab(106)} />
      <Leader {...P("base")} dx={230} dy={70} title="BASE" size={1.25} o={lab(124)} />
    </Fade>
  );
};

// ---------- 4 · two checks, both inside the gate ----------
const DENY = ["•••• 4417", "•••• 9031", "•••• 1188", "•••• 6624", "•••• 3075", "•••• 8452"];
const CHECK_FROM = 100;
const CHECK_RATE = 0.55;
const Check: React.FC = () => {
  const f = useCurrentFrame();
  const r = at(READER, Math.min(235, CHECK_FROM + f * CHECK_RATE)) as unknown as RAnchor;
  const P = (k: keyof RAnchor) => ({ x: r[k][0] * W, y: r[k][1] * H + RS });
  const genuine = f >= 126;
  const clear = f >= 362;
  const scan = Math.floor(interpolate(f, [176, 350], [0, DENY.length], CL));
  const mem = { x: P("board").x + 70, y: P("board").y + 40 };
  return (
    <Fade len={S.check[1] - S.check[0]}>
      {/* reader_check.mp4: reader frames 100-236, then the seamless 40-frame ring cycle repeated (camera is still) */}
      <Clip name="reader_check" rate={CHECK_RATE} shift={RS} />
      <Leader {...P("phone")} dx={-200} dy={150} title={genuine ? "✓ GENUINE CHIP" : "CHECK 1 · IS THE CHIP REAL?"} sub={genuine ? "not a copy" : "a random number in, a signed answer out"} color={genuine ? GREEN : CYAN} size={1.25} o={interpolate(f, [8, 18, 146, 156], [0, 1, 1, 0], CL)} />
      <Leader {...mem} dx={230} dy={170} title={clear ? "✓ ADAM · NOT ON IT" : "CHECK 2 · DENY LIST"} sub={clear ? "not yet" : "kept inside the gate"} color={clear ? GREEN : "#B8A6F0"} size={1.25} o={interpolate(f, [160, 172], [0, 1], CL)} />
      {/* the list itself: cards that owe TfL money */}
      <div style={{ position: "absolute", left: 40, top: 600, width: 300, opacity: interpolate(f, [176, 188, 362, 374], [0, 1, 1, 0.35], CL), fontFamily: MONO, padding: "14px 18px", borderRadius: 12, background: "rgba(6,9,20,0.86)", border: "1.5px solid rgba(184,166,240,0.6)" }}>
        <div style={{ fontSize: 18, letterSpacing: 3, color: "#B8A6F0", marginBottom: 8 }}>OWE TfL MONEY</div>
        {DENY.map((d, i) => (
          <div key={d} style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: i < scan ? "#5E6B8C" : "#E6ECFF", padding: "3px 6px", borderRadius: 6, background: i === scan ? "rgba(184,166,240,0.22)" : "transparent" }}>
            <span>{d}</span>
            <span style={{ color: RED }}>✗</span>
          </div>
        ))}
      </div>
    </Fade>
  );
};

// ---------- 5 · open, in slow motion ----------
const Open: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.open[1] - S.open[0]}>
      <Clip name="gate_open" from={38} rate={0.3} />
      <TopShade />
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", ...slam(f, 6, 2) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 150, color: GREEN, textShadow: `0 0 40px ${GREEN}88`, lineHeight: 1 }}>OPEN</div>
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: "#FFFFFF" }}>NO BANK ASKED</div>
      </div>
    </Fade>
  );
};

// ---------- 6 · what if it asked the bank? ----------
const NODES = ["GATE", "TfL", "CARD NETWORK", "ADAM'S BANK"];
const Bank: React.FC = () => {
  const f = useCurrentFrame();
  const t = interpolate(f, [30, 380], [0, 2.4], CL);
  const rewind = f > 450;
  const shown = rewind ? interpolate(f, [450, 500], [t, 0.3], CL) : t;
  const queue = Math.round(rewind ? interpolate(f, [450, 500], [44, 0], CL) : interpolate(f, [60, 380], [0, 44], { ...CL, easing: Easing.in(Easing.quad) }));
  const hop = (i: number) => interpolate(f, [40 + i * 60, 90 + i * 60], [0, 1], { ...CL, easing: ease });
  const ys = [580, 740, 900, 1040];
  return (
    <Fade len={S.bank[1] - S.bank[0]}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1B2A6B 0%, #0B1030 55%, #05070E 100%)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.18 }} viewBox="-120 160 1300 1700">
        {UK_PATHS.map((d, i) => (
          <path key={i} d={d} fill="#3B4F9E" stroke="#7F95E0" strokeWidth={3} />
        ))}
        <circle cx={proj(51.47, -0.45).x} cy={proj(51.47, -0.45).y} r={14} fill="#FFFFFF" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", fontFamily: MONO, fontSize: 26, letterSpacing: 4, color: "#FF7A70", opacity: rewind ? 0 : 1 }}>WHAT IF THE GATE ASKED THE BANK?</div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: interpolate(f, [450, 480], [1, 0.12], CL) }}>
        {NODES.slice(0, -1).map((_, i) => {
          const k = hop(i);
          const y0 = ys[i];
          const y1 = ys[i + 1];
          return k > 0 ? <path key={i} d={`M 540 ${y0} C 760 ${y0}, 760 ${y1}, 540 ${y1}`} fill="none" stroke={rewind ? "#3A4A7A" : "#8FB4FF"} strokeWidth={4} strokeDasharray="600" strokeDashoffset={600 * (1 - k)} /> : null;
        })}
        {NODES.slice(0, -1).map((_, i) => {
          const k = interpolate(f, [230 + i * 50, 280 + i * 50], [0, 1], CL);
          const y0 = ys[3 - i];
          const y1 = ys[2 - i];
          return k > 0 && !rewind ? <path key={`b${i}`} d={`M 540 ${y0} C 320 ${y0}, 320 ${y1}, 540 ${y1}`} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="600" strokeDashoffset={600 * (1 - k)} /> : null;
        })}
      </svg>
      {/* Adam's bank: the building itself */}
      <Sequence from={180}>
        <Prop name="bank" x={540} y={1060} size={300} freezeAt={59} o={interpolate(f, [180, 192, 450, 480], [0, 1, 1, 0.15], CL)} />
      </Sequence>
      {NODES.slice(0, 3).map((n, i) => (
        <div key={n} style={{ position: "absolute", left: 540, top: ys[i], translate: "-50% -50%", opacity: interpolate(f, [20 + i * 60, 34 + i * 60], [0, 1], CL) * interpolate(f, [450, 480], [1, 0.12], CL), fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#FFFFFF", padding: "12px 22px", borderRadius: 12, background: "rgba(8,12,30,0.9)", border: `2px solid ${i === 3 ? "#FF7A70" : "#8FB4FF"}` }}>
          {n}
        </div>
      ))}
      {/* the queue behind the gate */}
      <div style={{ position: "absolute", left: 540, top: 1205, translate: "-50% -50%", fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "#FFFFFF", opacity: interpolate(f, [190, 204], [0, 1], CL) * interpolate(f, [450, 480], [1, 0.12], CL) }}>ADAM'S BANK</div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1310, display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
        {Array.from({ length: queue }, (_, i) => (
          <svg key={i} width={26} height={42} viewBox="0 0 26 42">
            <circle cx={13} cy={8} r={7} fill={i % 3 ? "#C8D1E6" : "#FF7A70"} />
            <rect x={5} y={17} width={16} height={24} rx={6} fill={i % 3 ? "#C8D1E6" : "#FF7A70"} />
          </svg>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1262, textAlign: "center", fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: "#9FB0D6" }}>QUEUE BEHIND THE GATE · {queue}</div>
      {rewind ? (
        <div style={{ position: "absolute", left: 40, right: 40, top: 640, textAlign: "center", ...slam(f, 470, 1.6) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 118, color: "#FFFFFF", lineHeight: 1 }}>DECIDE AT</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 118, color: GREEN, lineHeight: 1 }}>THE GATE</div>
        </div>
      ) : null}
      <Timer seconds={shown} label={rewind ? "SINCE TAP · DECIDED AT THE GATE" : "IF IT WAITED FOR THE BANK"} color={rewind ? GREEN : shown > 0.5 ? RED : "#FFFFFF"} note={!rewind && shown > 0.5 ? "OVER HALF A SECOND · QUEUE BUILDS" : undefined} />
    </Fade>
  );
};

// ---------- 7a · on the platform: the Elizabeth line train pulls in ----------
const Platform: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.platform[1] - S.platform[0]}>
      <Clip name="platform" rate={0.82} freezeAt={181} />
      <Vignette />
      <StationTag ring={TFL.purple} name="Heathrow Terminals 2 & 3" line="ELIZABETH LINE · PLATFORM" o={interpolate(f, [6, 18], [0, 1], CL)} />
      {f >= 30 ? (
        <div style={{ position: "absolute", right: 56, top: 470, ...slam(f, 30, 1.3), fontFamily: MONO, fontSize: 24, letterSpacing: 2, padding: "8px 14px", borderRadius: 8, background: "rgba(8,12,28,0.82)", border: "1.5px solid #B8A6F088", color: "#FFFFFF" }}>
          NEXT · ABBEY WOOD
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 7 · the journey on the real lines ----------
const LINE_E = ["Heathrow Terminals 2 & 3", "Hayes & Harlington", "Southall", "Hanwell", "West Ealing", "Ealing Broadway"];
const LINE_C = ["West Acton", "North Acton", "East Acton", "White City", "Shepherd's Bush"];
const STOPS = [...LINE_E, ...LINE_C];
const Y0 = 520;
const DY = 74;
const Journey: React.FC = () => {
  const f = useCurrentFrame();
  const pos = interpolate(f, [16, 250], [0, STOPS.length - 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const out = f >= 250;
  const x = 300;
  return (
    <Fade len={S.journey[1] - S.journey[0]}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 45%, #16224F 0%, #0A0F26 60%, #05070E 100%)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <line x1={x} y1={Y0} x2={x} y2={Y0 + DY * (LINE_E.length - 1)} stroke={TFL.purple} strokeWidth={22} strokeLinecap="round" />
        <line x1={x} y1={Y0 + DY * (LINE_E.length - 1)} x2={x} y2={Y0 + DY * (STOPS.length - 1)} stroke={TFL.red} strokeWidth={22} strokeLinecap="round" />
        {STOPS.map((s, i) => {
          const interchange = i === LINE_E.length - 1;
          const y = Y0 + DY * i;
          return interchange ? (
            <circle key={s} cx={x} cy={y} r={20} fill="#FFFFFF" stroke="#0B1020" strokeWidth={7} />
          ) : (
            <line key={s} x1={x + 10} y1={y} x2={x + 30} y2={y} stroke={i < LINE_E.length ? TFL.purple : TFL.red} strokeWidth={9} />
          );
        })}
        {/* Adam */}
        <circle cx={x} cy={Y0 + DY * pos} r={18} fill="#7FE7FF" stroke="#FFFFFF" strokeWidth={5} />
      </svg>
      {STOPS.map((s, i) => (
        <div key={s} style={{ position: "absolute", left: x + 48, top: Y0 + DY * i, translate: "0 -50%", fontFamily: DISPLAY, fontWeight: i === 0 || i === STOPS.length - 1 || i === LINE_E.length - 1 ? 700 : 500, fontSize: 30, color: "#FFFFFF" }}>
          {s}
        </div>
      ))}
      <div style={{ position: "absolute", left: 90, top: Y0 - 40, translate: "0 -50%" }}>
        <Roundel size={110} ring={TFL.purple} />
      </div>
      <div style={{ position: "absolute", left: 90, top: Y0 + DY * (STOPS.length - 1) + 40, translate: "0 -50%" }}>
        <Roundel size={110} ring={TFL.red} />
      </div>
      <div style={{ position: "absolute", left: 700, top: Y0 + DY * 2, fontFamily: MONO, fontSize: 22, letterSpacing: 3, color: "#B8A6F0", fontWeight: 700 }}>ELIZABETH LINE</div>
      <div style={{ position: "absolute", left: 700, top: Y0 + DY * 8, fontFamily: MONO, fontSize: 22, letterSpacing: 3, color: "#FF8C86", fontWeight: 700 }}>CENTRAL LINE</div>
      {/* tap in + tap out snap into one journey */}
      <div style={{ position: "absolute", left: 70, right: 70, top: 1400, display: "flex", gap: 18, justifyContent: "center" }}>
        {[
          ["TAP IN", "Heathrow T2 & 3", 10],
          ["TAP OUT", "Shepherd's Bush", 250],
        ].map(([k, v, a]) =>
          f >= (a as number) ? (
            <div key={k as string} style={{ ...slam(f, a as number, 1.4), transform: `translateX(${out ? interpolate(f, [270, 296], [0, k === "TAP IN" ? 150 : -150], CL) : 0}px)`, opacity: out ? interpolate(f, [278, 298], [1, 0], CL) : 1, padding: "14px 20px", borderRadius: 14, background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.3)", fontFamily: MONO, color: "#FFFFFF" }}>
              <div style={{ fontSize: 20, letterSpacing: 3, color: "#9FB0D6" }}>{k}</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{v}</div>
            </div>
          ) : null,
        )}
      </div>
      {f >= 300 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1540, textAlign: "center", ...slam(f, 300, 1.6) }}>
          <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#0B1430", padding: "12px 22px", borderRadius: 12, background: "#FFFFFF", border: "3px solid #0B1430" }}>
            1 JOURNEY · CHARGED <span style={{ color: TFL.red }}>£0</span> SO FAR
          </span>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 8 · overnight: every tap back to TfL, paired, capped, one charge (Blender: tube_ledger.py) ----------
type LN = Record<"hub" | "field" | "in0" | "out0" | "bar0" | "stack" | "cap" | "excess" | "paid" | "bank", [number, number]>;
const LEDGER_END = 729;
const TitleBeat: React.FC<{ at: number; a: string; b: string; color: string }> = ({ at: a, a: l1, b: l2, color }) => {
  const f = useCurrentFrame();
  if (f < a - 10) return null;
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#04060F", opacity: interpolate(f, [a - 10, a + 6], [0, 0.62], CL) }} />
      {f >= a ? (
        <div style={{ position: "absolute", left: 30, right: 30, top: 820, textAlign: "center", ...slam(f, a, 1.6) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, color: "#FFFFFF", lineHeight: 1 }}>{l1}</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, color, lineHeight: 1, textShadow: `0 0 34px ${color}66` }}>{l2}</div>
        </div>
      ) : null}
    </>
  );
};
const Night: React.FC = () => {
  const f = useCurrentFrame();
  const n = at(LEDGER, f) as unknown as LN;
  const P = (k: keyof LN) => ({ x: n[k][0] * W, y: n[k][1] * H });
  const win = (a: number, b: number) => interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], CL);
  const closed = f >= 226;
  return (
    <Fade len={S.night[1] - S.night[0]}>
      <Clip name="ledger_night" freezeAt={LEDGER_END} />
      <Leader {...P("field")} dx={-200} dy={-150} title="EVERY GATE IN LONDON" sub="sending its taps" color={GREEN} size={1.25} o={win(40, 132)} />
      <Leader {...P("hub")} dx={190} dy={-170} title="TfL" sub="back office" color={CYAN} size={1.25} o={win(134, 186)} />
      {/* the travel day closes */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", opacity: win(180, 282), fontFamily: MONO }}>
        <div style={{ fontSize: 22, letterSpacing: 5, color: "#9FB0D6" }}>{closed ? "TRAVEL DAY CLOSED" : "THE TRAVEL DAY ENDS AT"}</div>
        <div style={{ fontSize: 120, fontWeight: 700, color: "#FFFFFF", lineHeight: 1.1 }}>{closed ? "04:30" : `04:${String(Math.floor(interpolate(f, [186, 226], [20, 29], CL))).padStart(2, "0")}`}</div>
      </div>
      <Leader {...P("in0")} dx={-230} dy={150} title="TAP IN" color={CYAN} size={1.25} o={win(296, 344)} />
      <Leader {...P("out0")} dx={230} dy={150} title="TAP OUT" color="#B8A6F0" size={1.25} o={win(344, 384)} />
      <Leader {...P("bar0")} dx={220} dy={170} title="= ONE JOURNEY" color="#FFFFFF" size={1.25} o={win(392, 434)} />
      <Leader {...P("stack")} dx={-220} dy={120} title="ONE CARD · ONE DAY" sub="example, fares stacked" color="#FFFFFF" size={1.25} o={win(446, 512)} />
      <Leader {...P("cap")} dx={60} dy={170} title="DAILY CAP" color={CYAN} size={1.25} o={win(514, 606)} />
      <Leader {...P("excess")} dx={-240} dy={-120} title="ABOVE THE CAP" sub="not charged" color="#9AA3BC" size={1.25} o={win(556, 612)} />
      <Leader {...P("paid")} dx={-200} dy={170} title="1 CHARGE" sub="the whole day" color={CYAN} size={1.25} o={win(626, 700)} />
      <Leader {...P("bank")} dx={-220} dy={-150} title="YOUR BANK" color="#FFFFFF" size={1.25} o={win(694, 740)} />
      <TitleBeat at={744} a="BATCH" b="PROCESSING" color={CYAN} />
    </Fade>
  );
};

// ---------- 9 · declined ----------
const Declined: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 40], [0, 1], { ...CL, easing: ease });
  return (
    <Fade len={S.declined[1] - S.declined[0]}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #2A1030 0%, #0B0820 60%, #05070E 100%)" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <path d="M 230 1180 C 330 760, 730 760, 830 1130" fill="none" stroke={f > 45 ? RED : "#8FB4FF"} strokeWidth={6} strokeDasharray="1200" strokeDashoffset={1200 * (1 - k)} />
      </svg>
      <div style={{ position: "absolute", left: 230, top: 1200, translate: "-50% 0", fontFamily: MONO, fontWeight: 700, fontSize: 30, color: "#FFFFFF", padding: "12px 20px", borderRadius: 12, background: "rgba(8,12,30,0.9)", border: "2px solid #8FB4FF" }}>TfL</div>
      <Prop name="bank" x={830} y={1250} size={340} freezeAt={59} />
      <div style={{ position: "absolute", left: 830, top: 1410, translate: "-50% 0", fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "#FFFFFF" }}>ADAM'S BANK</div>
      {/* the card the charge went to */}
      <Prop name="card" x={540} y={600} size={700} freezeAt={89} o={interpolate(f, [4, 14], [0, 1], CL)} />
      {f > 45 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 540, textAlign: "center", ...slam(f, 45, 2.2) }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 130, color: RED, border: `8px solid ${RED}`, borderRadius: 18, padding: "0 30px", display: "inline-block", transform: "rotate(-6deg)", background: "rgba(10,6,20,0.55)" }}>DECLINED</span>
        </div>
      ) : null}
    </Fade>
  );
};

// ---------- 10 · onto the deny list, out to every gate (Blender: tube_ledger.py broadcast) ----------
type LB = Record<"hub" | "adam" | "field", [number, number]>;
const Broadcast: React.FC = () => {
  const f = useCurrentFrame();
  const n = at(LEDGER_B, f) as unknown as LB;
  const P = (k: keyof LB) => ({ x: n[k][0] * W, y: n[k][1] * H });
  return (
    <Fade len={S.broadcast[1] - S.broadcast[0]}>
      <Clip name="ledger_broadcast" freezeAt={209} />
      <Leader {...P("adam")} dx={-220} dy={170} title="•••• 2210 · ADAM" sub="added to the deny list" color={RED} size={1.25} o={interpolate(f, [12, 22, 70, 80], [0, 1, 1, 0], CL)} />
      <Leader {...P("field")} dx={-180} dy={-170} title="EVERY GATE IN LONDON" sub="gets the new list" color={RED} size={1.25} o={interpolate(f, [130, 142], [0, 1], CL)} />
    </Fade>
  );
};

// ---------- 11 · next morning: the gate stays shut ----------
const Refused: React.FC = () => {
  const f = useCurrentFrame();
  const c = Math.round(37 / TAP_RATE);
  return (
    <Fade len={S.refused[1] - S.refused[0]}>
      <Clip name="gate_shut" rate={TAP_RATE} freezeAt={148} />
      <TopShade />
      <StationTag ring={TFL.red} name="Shepherd's Bush" line="CENTRAL LINE · NEXT MORNING" />
      {f >= c ? <AbsoluteFill style={{ backgroundColor: RED, opacity: interpolate(f, [c, c + 8], [0.18, 0], CL) }} /> : null}
      <Pill at={113} color={RED} text={<>GATE · <span style={{ color: RED }}>SHUT</span></>} />
    </Fade>
  );
};

// ---------- 12 · the line ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <Clip name="gate_shut" from={89} freezeAt={0} dim={0.55} />
      <TopShade />
      <div style={{ position: "absolute", left: 50, right: 50, top: 600, textAlign: "center", textTransform: "uppercase" }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, color: "#FFFFFF", lineHeight: 1.05, ...slam(f, 10, 1.4) }}>it never checked</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, color: "#B9C2D6", lineHeight: 1.05, ...slam(f, 16, 1.4) }}>his money.</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, color: "#FFFFFF", lineHeight: 1.05, marginTop: 30, ...slam(f, 70, 1.4) }}>it checked</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 110, color: RED, lineHeight: 1.05, ...slam(f, 76, 2) }}>his record.</div>
      </div>
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed accent={TFL.purple} next={<>Why Instagram <span style={{ color: "#B8A6F0" }}>never loads in Shanghai</span></>} disclaimer="Not affiliated with or endorsed by Transport for London. The roundel is a registered trade mark of TfL." />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC][] = [
  ["hook", Hook],
  ["tap", Tap],
  ["explode", Explode],
  ["check", Check],
  ["open", Open],
  ["bank", Bank],
  ["platform", Platform],
  ["journey", Journey],
  ["night", Night],
  ["declined", Declined],
  ["broadcast", Broadcast],
  ["refused", Refused],
  ["end", End],
  ["outro", Outro],
];

export const TubeEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#05070E" }}>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={30}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <TopCaptions chunks={CHUNKS} keys={KEYS} top={300} />
      <Hud caseNo="008" topic="THE TUBE" accent={TFL.purple} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, TUBE_FRAMES - 45, TUBE_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
