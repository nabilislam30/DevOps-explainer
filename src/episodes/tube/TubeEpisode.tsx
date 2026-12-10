import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Freeze, interpolate, OffthreadVideo, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { slam } from "../worldcup/fx";
import { proj, UK_PATHS } from "../worldcup/ukmap";
import { chunkScript, CL, Fade, H, Leader, Panel, Roundel, TFL, Timer, TopCaptions, W } from "../shared/reel";
import GLOBE from "../../../public/renders/globe_flight.json";
import READER from "../../../public/renders/reader_exploded.json";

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
  ["hook", "Adam spent everything in Turkey. His bank account is on zero. He lands at Heathrow."],
  ["tap", "He taps his phone on the Elizabeth line gate. And it opens. No money, but the gate still opens. So what did it actually check?"],
  ["explode", "The gate has about half a second to decide. And it doesn't ask his bank."],
  ["check", "First, it talks to the chip in his phone. It checks the chip is real, not a copy. Then it checks a list that's kept inside the gate. It's a list of cards that owe TfL money. That's called a deny list. Adam's not on it. Not yet."],
  ["bank", "So why not just ask the bank? Because the bank is too slow. At rush hour, thousands of people go through these gates. At half a second each, the queue keeps moving. If every gate waited for a bank, the whole station would back up. So the gate decides by itself, and sorts out the money later."],
  ["platform", "Adam takes the Elizabeth line to Ealing Broadway."],
  ["journey", "He changes to the Central line. Then he taps out at Shepherd's Bush. Now TfL knows where he started, and where he finished. But it still hasn't charged him a penny."],
  ["night", "That happens overnight. Every tap, from every gate in London, goes back to TfL. The travel day ends at half four in the morning. Then TfL matches each tap in with its tap out. That gives it every journey. It adds up the day. If the total is more than the daily cap, you only pay the cap. Then it sends your bank one charge for the whole day. Doing it all in one go, later on, is called batch processing."],
  ["declined", "But Adam's bank says no."],
  ["broadcast", "So his card goes on the deny list. And that list is sent to every gate in London."],
  ["refused", "The next morning, Adam taps in at Shepherd's Bush. And the gate stays shut."],
  ["end", "The gate never checked his money. It checked his record."],
  ["outro", "Next time, why Instagram never loads in Shanghai."],
];
const KEYS = new Set("zero heathrow opens check second bank chip real copy list deny slow queue itself later shepherd's bush penny overnight tfl journey cap charge batch processing no gate shut money record shanghai".split(" "));
const CHUNKS = chunkScript(S, SCRIPT, 5);

// ---------- footage helpers ----------
const Clip: React.FC<{ name: string; from?: number; rate?: number; freezeAt?: number; scale?: number; dim?: number }> = ({ name, from = 0, rate = 1, freezeAt, scale = 1, dim = 0 }) => {
  const f = useCurrentFrame();
  const v = <OffthreadVideo src={staticFile(`renders/${name}.mp4`)} startFrom={from} playbackRate={rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})`, backgroundColor: "#05070E" }}>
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
              <span style={{ fontSize: 64, fontWeight: 700, color: RED }}>£0.00</span>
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
const Tap: React.FC = () => {
  const f = useCurrentFrame();
  const t = f < CONTACT ? 0 : interpolate(f, [CONTACT, 200], [0, 0.004], CL);
  return (
    <Fade len={S.tap[1] - S.tap[0]}>
      <Clip name="gate_open" rate={TAP_RATE} freezeAt={148} />
      <Vignette />
      <StationTag ring={TFL.purple} name="Heathrow Terminals 2 & 3" line="ELIZABETH LINE" />
      {f >= CONTACT ? <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: interpolate(f, [CONTACT, CONTACT + 6], [0.35, 0], CL) }} /> : null}
      <div style={{ position: "absolute", right: 56, top: 380, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
        {[
          ["BANK", "NOT ASKED", RED, 110],
          ["FARE", "?", "#FFFFFF", 128],
          ["DESTINATION", "?", "#FFFFFF", 146],
        ].map(([k, v, c, a]) =>
          f >= (a as number) ? (
            <div key={k as string} style={{ ...slam(f, a as number, 1.5), fontFamily: MONO, fontSize: 26, padding: "8px 16px", borderRadius: 8, background: "rgba(8,12,28,0.82)", border: "1.5px solid rgba(150,170,255,0.35)", color: "#9FB0D6" }}>
              {k} · <span style={{ color: c as string, fontWeight: 700 }}>{v}</span>
            </div>
          ) : null,
        )}
      </div>
      <Timer seconds={t} o={interpolate(f, [CONTACT - 4, CONTACT], [0, 1], CL)} />
    </Fade>
  );
};

// ---------- 3 · inside the reader ----------
type RAnchor = { top: [number, number]; coil: [number, number]; board: [number, number]; memory: [number, number]; base: [number, number] };
const Explode: React.FC = () => {
  const f = useCurrentFrame();
  const r = at(READER, f) as unknown as RAnchor;
  const P = (k: keyof RAnchor) => ({ x: r[k][0] * W, y: r[k][1] * H });
  const lab = (a: number) => interpolate(f, [a, a + 10], [0, 1], CL);
  return (
    <Fade len={S.explode[1] - S.explode[0]}>
      <Clip name="reader_exploded" freezeAt={149} />
      <Vignette />
      <Leader {...P("top")} dx={-250} dy={110} title="TOP COVER" sub="the disc you tap" o={lab(70)} />
      <Leader {...P("coil")} dx={250} dy={-30} title="ANTENNA" sub="copper coil" color="#FF9A5C" o={lab(84)} />
      <Leader {...P("board")} dx={-250} dy={40} title="PROCESSOR" o={lab(98)} />
      {/* the memory chip sits right of the board centre (the anchor is the board origin) */}
      <Leader x={P("memory").x + 24} y={P("memory").y + 56} dx={206} dy={54} title="MEMORY" sub="holds the deny list" color="#B8A6F0" o={lab(112)} />
      <Leader {...P("base")} dx={-240} dy={60} title="BASE" o={lab(126)} />
      {f >= 140 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", ...slam(f, 140, 1.4) }}>
          <span style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 3, color: CYAN, padding: "8px 16px", borderRadius: 8, background: "rgba(8,12,28,0.8)", border: `1.5px solid ${CYAN}88` }}>READER FIELD · 13.56 MHz</span>
        </div>
      ) : null}
      <Timer seconds={interpolate(f, [0, 198], [0.004, 0.09], CL)} />
    </Fade>
  );
};

// ---------- 4 · two checks: a genuine chip, not on the deny list ----------
const DENY = ["•••• 4417", "•••• 9031", "•••• 1188", "•••• 6624", "•••• 3075", "•••• 8452", "•••• 0219", "•••• 7713", "•••• 5560", "•••• 2894", "•••• 6301", "•••• 1452"];
const Check: React.FC = () => {
  const f = useCurrentFrame();
  const step2 = f >= 200;
  const scan = Math.floor(interpolate(f, [230, 330], [0, DENY.length], CL));
  return (
    <Fade len={S.check[1] - S.check[0]}>
      <Clip name="reader_exploded" from={120} freezeAt={20} dim={0.35} />
      <Vignette />
      <Panel x={70} y={520} w={940} o={interpolate(f, [10, 22, 190, 200], [0, 1, 1, 0.25], CL)} border={f > 150 && !step2 ? GREEN : undefined}>
        <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>CHECK 1 · IS THE CHIP GENUINE?</div>
        <div style={{ fontFamily: MONO, fontSize: 30, color: "#FFFFFF", marginTop: 16 }}>
          GATE → CHIP <span style={{ color: CYAN }}>{f > 40 ? "4F1A 9C02 71D3" : ""}</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 30, color: "#FFFFFF", marginTop: 10 }}>
          CHIP → GATE <span style={{ color: "#B8A6F0" }}>{f > 90 ? "7C3E 91B0 5D2A E04F" : f > 70 ? "signing…" : ""}</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 18, color: "#6F7BA0", marginTop: 10 }}>a random number in, a code signed with the chip's secret key out · values illustrative</div>
        {f > 150 ? <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: GREEN, marginTop: 10, ...slam(f, 150, 1.3) }}>✓ GENUINE</div> : null}
      </Panel>
      {step2 ? (
        <Panel x={70} y={960} w={940} o={interpolate(f, [200, 214], [0, 1], CL)} border={f > 330 ? GREEN : "#B8A6F0"}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>CHECK 2 · DENY LIST · STORED ON THE GATE</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px 16px", marginTop: 14 }}>
            {DENY.map((d, i) => (
              <div key={d} style={{ fontFamily: MONO, fontSize: 26, color: i < scan ? "#5E6B8C" : "#E6ECFF", padding: "4px 8px", borderRadius: 6, background: i === scan ? "rgba(184,166,240,0.25)" : "transparent" }}>
                {d} <span style={{ color: RED }}>✗</span>
              </div>
            ))}
          </div>
          {f > 330 ? (
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, color: GREEN, marginTop: 12, ...slam(f, 330, 1.3) }}>
              ADAM · NOT ON THE LIST <span style={{ fontFamily: MONO, fontSize: 24, color: "#9FB0D6" }}>(yet)</span>
            </div>
          ) : null}
        </Panel>
      ) : null}
      <Timer seconds={interpolate(f, [0, 410], [0.09, 0.26], CL)} />
    </Fade>
  );
};

// ---------- 5 · open, in slow motion ----------
const Open: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.open[1] - S.open[0]}>
      <Clip name="gate_open" from={38} rate={0.3} />
      <Vignette />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", ...slam(f, 6, 2) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 150, color: GREEN, textShadow: `0 0 40px ${GREEN}88`, lineHeight: 1 }}>OPEN</div>
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 30, letterSpacing: 4, color: "#FFFFFF" }}>0.3 s · NO BANK ASKED</div>
      </div>
      <Timer seconds={0.3} color={GREEN} />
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

// ---------- 8 · overnight: every tap, paired, capped, one charge ----------
const PARTICLES = Array.from({ length: 220 }, (_, i) => ({ a: random(`pa${i}`) * Math.PI * 2, r: 380 + random(`pr${i}`) * 520, d: random(`pd${i}`) * 120 }));
// London on the last frame of the flight shot (from globe_flight.json)
const LAST = GLOBE[GLOBE.length - 1] as unknown as G;
const LON = { x: LAST.to[0] * W, y: LAST.to[1] * H };
const Night: React.FC = () => {
  const f = useCurrentFrame();
  const cx = LON.x;
  const cy = LON.y;
  const clockT = interpolate(f, [150, 190], [0, 1], CL);
  const gauge = interpolate(f, [360, 470], [0, 1.25], { ...CL, easing: Easing.out(Easing.cubic) });
  const capped = Math.min(gauge, 1);
  const fly = interpolate(f, [560, 640], [0, 1], { ...CL, easing: ease });
  return (
    <Fade len={S.night[1] - S.night[0]}>
      <Clip name="globe_flight" from={209} freezeAt={0} dim={0.25} />
      <Vignette />
      {/* taps streaming in from all over London */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {f < 360
          ? PARTICLES.map((q, i) => {
              const k = ((f * 1.2 + q.d) % 120) / 120;
              const px = cx + Math.cos(q.a) * q.r * (1 - k);
              const py = cy + Math.sin(q.a) * q.r * 0.8 * (1 - k);
              return <circle key={i} cx={px} cy={py} r={3.5} fill={CYAN} opacity={0.85 * (1 - k * 0.6)} />;
            })
          : null}
        <circle cx={cx} cy={cy} r={34 + 4 * Math.sin(f / 6)} fill="none" stroke={CYAN} strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: cx, top: cy, translate: "-50% -50%", fontFamily: MONO, fontWeight: 700, fontSize: 28, color: "#FFFFFF" }}>TfL</div>
      {/* the clock jumps to the end of the travel day */}
      <div style={{ position: "absolute", right: 56, top: 440, textAlign: "right", fontFamily: MONO, opacity: interpolate(f, [130, 150, 680, 698], [0, 1, 1, 0], CL) }}>
        <div style={{ fontSize: 20, letterSpacing: 4, color: "#9FB0D6" }}>{clockT < 1 ? "+6 HOURS" : "END OF THE TRAVEL DAY"}</div>
        <div style={{ fontSize: 84, fontWeight: 700, color: "#FFFFFF" }}>{clockT < 1 ? `0${Math.floor(interpolate(clockT, [0, 1], [22, 28]) % 24)}`.slice(-2) + ":" + String(Math.floor(interpolate(clockT, [0, 1], [0, 29]))).padStart(2, "0") : "04:29"}</div>
      </div>
      {/* pairing taps into journeys */}
      {f >= 200 && f < 380 ? (
        <Panel x={90} y={1060} w={900} o={interpolate(f, [200, 214, 360, 375], [0, 1, 1, 0], CL)}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>PAIRING EVERY TAP IN WITH ITS TAP OUT</div>
          {[
            ["Heathrow T2 & 3", "Shepherd's Bush", true],
            ["Stratford", "Bank", false],
            ["Brixton", "Oxford Circus", false],
          ].map(([a, b, adam], i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12, fontFamily: MONO, fontSize: 26, color: adam ? "#FFFFFF" : "#8E99B4", opacity: interpolate(f, [220 + i * 25, 235 + i * 25], [0, 1], CL) }}>
              <span>IN · {a as string}</span>
              <span style={{ color: CYAN }}>+</span>
              <span>OUT · {b as string}</span>
              <span style={{ marginLeft: "auto", color: GREEN }}>= JOURNEY</span>
            </div>
          ))}
        </Panel>
      ) : null}
      {/* the daily cap gauge */}
      {f >= 370 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1060, display: "flex", justifyContent: "center", opacity: interpolate(f, [370, 385, 540, 560], [0, 1, 1, 0], CL) }}>
          <svg width={560} height={330} viewBox="0 0 560 330">
            <path d="M 60 290 A 220 220 0 0 1 500 290" fill="none" stroke="#26304F" strokeWidth={34} strokeLinecap="round" />
            <path d="M 60 290 A 220 220 0 0 1 500 290" fill="none" stroke={capped >= 1 ? "#FF8A3D" : GREEN} strokeWidth={34} strokeLinecap="round" strokeDasharray={Math.PI * 220} strokeDashoffset={Math.PI * 220 * (1 - capped)} />
            <line x1={280} y1={290} x2={280 + 190 * Math.cos(Math.PI * (1 - capped))} y2={290 - 190 * Math.sin(Math.PI * (1 - capped))} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
            <circle cx={280} cy={290} r={14} fill="#FFFFFF" />
            <text x={500} y={326} textAnchor="end" fill="#FF8A3D" fontFamily={MONO} fontSize={22}>DAILY CAP</text>
            <text x={60} y={326} fill="#9FB0D6" fontFamily={MONO} fontSize={22}>£0</text>
          </svg>
        </div>
      ) : null}
      {gauge > 1 && f < 560 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1000, textAlign: "center", ...slam(f, 470, 1.4) }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 80, color: "#FF8A3D" }}>CAPPING</span>
        </div>
      ) : null}
      {/* one charge for the whole day flies to Adam's bank */}
      {f >= 520 ? <Prop name="bank" x={W / 2} y={1380} size={300} freezeAt={59} o={interpolate(f, [520, 534, 690, 700], [0, 1, 1, 0], CL)} /> : null}
      {f >= 540 ? (
        <div style={{ position: "absolute", left: interpolate(fly, [0, 1], [cx, W / 2]), top: interpolate(fly, [0, 1], [cy, 1180]), translate: "-50% -50%", padding: "16px 24px", borderRadius: 14, background: "#FFFFFF", fontFamily: MONO, color: "#0B1430", boxShadow: "0 0 40px rgba(127,231,255,0.5)", ...slam(f, 540, 1.3) }}>
          <div style={{ fontSize: 20, letterSpacing: 3 }}>TfL TRAVEL CHARGE</div>
          <div style={{ fontSize: 30, fontWeight: 700 }}>1 CHARGE · THE WHOLE DAY</div>
          <div style={{ fontSize: 20, letterSpacing: 2, color: "#5E6B8C" }}>→ ADAM'S BANK</div>
        </div>
      ) : null}
      {f >= 700 ? (
        <div style={{ position: "absolute", left: 40, right: 40, top: 520, textAlign: "center", ...slam(f, 700, 1.6) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, color: "#FFFFFF", lineHeight: 1 }}>BATCH</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, color: CYAN, lineHeight: 1 }}>PROCESSING</div>
        </div>
      ) : null}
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

// ---------- 10 · onto the deny list, out to every gate ----------
const Broadcast: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.broadcast[1] - S.broadcast[0]}>
      <Clip name="globe_flight" from={209} freezeAt={0} dim={0.3} />
      <Vignette />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {[0, 1, 2, 3].map((i) => {
          const k = ((f + i * 25) % 100) / 100;
          return f > 40 ? <circle key={i} cx={LON.x} cy={LON.y} r={40 + k * 560} fill="none" stroke={RED} strokeWidth={5} opacity={1 - k} /> : null;
        })}
      </svg>
      <Panel x={110} y={1080} w={860} o={interpolate(f, [10, 24], [0, 1], CL)} border={RED}>
        <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>DENY LIST</div>
        <div style={{ fontFamily: MONO, fontSize: 32, color: "#FFFFFF", marginTop: 10 }}>
          •••• 2210 · ADAM <span style={{ color: RED, fontWeight: 700 }}>{f > 30 ? "ADDED" : ""}</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 24, color: RED, marginTop: 10, opacity: interpolate(f, [60, 75], [0, 1], CL) }}>SENT TO EVERY GATE IN LONDON</div>
      </Panel>
    </Fade>
  );
};

// ---------- 11 · next morning: the gate stays shut ----------
const Refused: React.FC = () => {
  const f = useCurrentFrame();
  const c = Math.round(34 / TAP_RATE);
  return (
    <Fade len={S.refused[1] - S.refused[0]}>
      <Clip name="gate_shut" rate={TAP_RATE} freezeAt={148} />
      <Vignette />
      <StationTag ring={TFL.red} name="Shepherd's Bush" line="CENTRAL LINE · NEXT MORNING" />
      {f >= c ? <AbsoluteFill style={{ backgroundColor: RED, opacity: interpolate(f, [c, c + 8], [0.25, 0], CL) }} /> : null}
      <Timer seconds={f < c ? 0 : interpolate(f, [c, c + 40], [0, 0.3], CL)} color={f > c + 40 ? RED : "#FFFFFF"} note={f > c + 40 ? "REFUSED" : undefined} />
    </Fade>
  );
};

// ---------- 12 · the line ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <Clip name="gate_shut" from={89} freezeAt={0} dim={0.55} />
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
