import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Freeze, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";
import { slam } from "../worldcup/fx";
import { PhoneShot, Pose } from "../maps3d/Iphone";
import { chunkScript, CL, Fade, H, Leader, Panel, Timer, TopCaptions, W } from "../shared/reel";
import { drawIgScreen, IG_TAP } from "./igScreen";
import WALL from "../../../public/renders/china_wall.json";
import DNS from "../../../public/renders/china_dns.json";
import ENV from "../../../public/renders/china_envelope.json";
import HANG from "../../../public/renders/china_hangup.json";
import PARCEL from "../../../public/renders/china_parcel.json";

// CASE FILE #010 · The four ways China says no.
// Adam opens Instagram in Shanghai and it just spins. His request is lied to (DNS injection), read (SNI),
// hung up on (forged TCP resets), and, for traffic dressed as noise, spotted from its first packet.
// Sources: GFWatch (USENIX Security 2021); Rambert et al., "Chinese Wall or Swiss Cheese?" (WWW 2021);
// Hoang et al., GFWeb (USENIX Security 2024: a censored SNI gets RST/ACKs injected to both client and server);
// Clayton, Murdoch & Watson (PET 2006); Wu et al. (USENIX Security 2023).

const p = PALETTES.floodlightBlue;
const GREEN = "#34E07A";
const RED = "#FF4D4D";
const CYAN = "#7FE7FF";
const VIOLET = "#B8A6F0";

const S = {
  hook: [0, 230],
  spin: [230, 352],
  wall: [344, 560],
  dns: [552, 1212],
  sni: [1204, 1630],
  rst: [1622, 2030],
  fet: [2022, 2450],
  recap: [2442, 2720],
  end: [2712, 2870],
  outro: [2862, 2990],
  follow: [2980, 3085],
} as const;
export const CHINA_FRAMES = S.follow[1];

const SCRIPT: [keyof typeof S, string][] = [
  ["hook", "Adam's in Shanghai for work. He opens Instagram to post the skyline. And it just spins."],
  ["spin", "No error. No warning. It just never loads."],
  ["wall", "So what happened to his request? Let's slow it right down."],
  ["dns", "First, his phone needs Instagram's address. So it asks the internet's phonebook. That's called DNS. The question has to cross the border. And at the border, a machine sees it go past. It sends back a fake answer, before the real one can get there. And phones trust the first answer they get. That's called DNS injection."],
  ["sni", "Say the phone gets the right address anyway. Instagram is encrypted. Think of it like a sealed envelope. But the name of the site is written on the outside. And the firewall can read it. That's called the SNI. It stands for server name indication."],
  ["rst", "If that name is on its list, the firewall cuts in. It sends a message to both sides, pretending to be the other one. And the message says, I'm hanging up. Adam's phone just sees, connection reset. That's called a TCP reset."],
  ["fet", "Some apps try to hide. They make their traffic look like random noise, so there's nothing to read. But researchers found the firewall checks the very first packet. And if it looks like nothing at all, that's exactly what gives it away."],
  ["recap", "So nobody switched the internet off. Adam's phone was lied to. It was read. And it was hung up on. All before the page could even start to load."],
  ["end", "That's the Great Firewall."],
];
const KEYS = new Set("shanghai spins error warning loads request dns phonebook border fake first injection envelope encrypted outside name sni read hanging reset tcp noise packet nothing away lied hung off firewall".split(" "));
const CHUNKS = chunkScript(S, SCRIPT, 5);

// ---------- helpers ----------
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
type Row = Record<string, [number, number]>;
// anchor rows are per Blender frame (1-based); clip frame = scene frame * rate
const anchor = (rows: unknown[], clipFrame: number, key: string) => {
  const r = rows[Math.max(0, Math.min(rows.length - 1, Math.round(clipFrame)))] as Row;
  return { x: r[key][0] * W, y: r[key][1] * H };
};
const Vignette: React.FC = () => <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,18,0.7) 0%, rgba(5,7,18,0) 26%, rgba(5,7,18,0) 70%, rgba(5,7,18,0.8) 100%)", pointerEvents: "none" }} />;
const Chapter: React.FC<{ n: string; title: string }> = ({ n, title }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 56, top: 470, display: "flex", alignItems: "center", gap: 14, opacity: interpolate(f, [4, 14], [0, 1], CL), fontFamily: MONO }}>
      <span style={{ fontSize: 26, fontWeight: 700, color: "#0B1020", background: "#FFFFFF", padding: "4px 10px", borderRadius: 6 }}>{n}</span>
      <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#FFFFFF" }}>{title}</span>
    </div>
  );
};
const BigTitle: React.FC<{ at: number; a: string; b: string; color: string; top?: number }> = ({ at, a, b, color, top = 1220 }) => {
  const f = useCurrentFrame();
  return f >= at ? (
    <div style={{ position: "absolute", left: 30, right: 30, top, textAlign: "center", ...slam(f, at, 1.6) }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, color: "#FFFFFF", lineHeight: 1, textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>{a}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, color, lineHeight: 1, textShadow: `0 0 34px ${color}66` }}>{b}</div>
    </div>
  ) : null;
};
const Source: React.FC<{ text: string; at?: number }> = ({ text, at = 20 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", right: 56, top: 1490, opacity: interpolate(f, [at, at + 12], [0, 1], CL), fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: "#9FB0D6", padding: "6px 12px", borderRadius: 6, border: "1px solid rgba(159,176,214,0.4)", background: "rgba(8,12,28,0.7)" }}>
      SOURCE · {text}
    </div>
  );
};
const Tag: React.FC<{ x: number; y: number; text: string; color: string; o?: number }> = ({ x, y, text, color, o = 1 }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: Math.max(40, Math.min(W - 40, x)), top: y, translate: "-50% -50%", opacity: o, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, whiteSpace: "nowrap", color: "#FFFFFF", padding: "8px 14px", borderRadius: 8, background: "rgba(8,12,28,0.88)", border: `2px solid ${color}` }}>
      {text}
    </div>
  ) : null;
const TIMER_LABEL = "SINCE TAP · SLOW MOTION · ILLUSTRATIVE";

// ---------- the hotel window: the real Lujiazui skyline ----------
// Photo: Daniel Lu (User:dllu), CC BY-SA 4.0, Wikimedia Commons. 1280 × 922.
const PHOTO_K = H / 922;
const PEARL = { x: 341 * PHOTO_K, y: 337 * PHOTO_K }; // the Oriental Pearl Tower's upper sphere
const Skyline: React.FC<{ pan: number; blur?: number; dim?: number }> = ({ pan, blur = 1.5, dim = 0.2 }) => (
  <AbsoluteFill style={{ backgroundColor: "#05070E", overflow: "hidden" }}>
    <Img src={staticFile("photos/lujiazui_dllu.jpg")} style={{ position: "absolute", top: 0, left: pan, height: H, width: 1280 * PHOTO_K, filter: `blur(${blur}px) saturate(1.15)` }} />
    {/* the window glass: a soft reflection and the room's darkness at the bottom */}
    <AbsoluteFill style={{ background: "linear-gradient(115deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0) 60%, rgba(140,170,255,0.06) 75%, rgba(255,255,255,0) 90%)" }} />
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(4,6,16,${dim}) 0%, rgba(4,6,16,${dim}) 55%, rgba(4,6,16,0.85) 100%)` }} />
  </AbsoluteFill>
);

// the phone: rises into frame, taps Instagram, then pushes in on the spinning wheel
const phonePose = (t: number): Pose => {
  const rise = interpolate(t, [0, 40], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const push = interpolate(t, [236, 290], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  return {
    x: 0,
    y: interpolate(rise, [0, 1], [-260, -18]) + 2 * Math.sin(t / 20) + push * 24,
    z: push * 300,
    rx: interpolate(rise, [0, 1], [0.6, 0.08]) * (1 - push),
    ry: (-0.18 + 0.06 * interpolate(t, [40, 236], [0, 1], CL)) * (1 - push),
  };
};
const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const pan = interpolate(f, [0, 352], [-150, -620], CL);
  const pearl = { x: PEARL.x + pan, y: PEARL.y };
  return (
    <Fade len={S.spin[1] - S.hook[0] + 8} first>
      <Skyline pan={pan} blur={interpolate(f, [0, 60], [0, 2.2], CL)} />
      <Leader x={pearl.x} y={pearl.y} dx={140} dy={-120} title="LUJIAZUI · SHANGHAI" sub="Oriental Pearl Tower" color={VIOLET} o={interpolate(f, [8, 20, 60, 70], [0, 1, 1, 0], CL)} />
      <AbsoluteFill>
        <PhoneShot t={f} width={W} height={H} draw={drawIgScreen} pose={phonePose} />
      </AbsoluteFill>
      {/* no error, no warning */}
      {[
        ["NO ERROR", 246],
        ["NO WARNING", 262],
        ["NEVER LOADS", 278],
      ].map(([t, a], i) => (
        <Tag key={t as string} x={W / 2} y={1060 + i * 70} text={t as string} color={RED} o={interpolate(f, [a as number, (a as number) + 6], [0, 1], CL)} />
      ))}
      <Timer seconds={f < IG_TAP ? 0 : interpolate(f, [IG_TAP, 352], [0, 0.004], CL)} label={TIMER_LABEL} o={interpolate(f, [IG_TAP, IG_TAP + 6], [0, 1], CL)} />
    </Fade>
  );
};

// ---------- the wall on the night Earth ----------
const WALL_RATE = 0.8;
const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const c = f * WALL_RATE;
  const sh = anchor(WALL, c, "shanghai");
  const hit = anchor(WALL, c, "hit");
  const hitAt = Math.round(121 / WALL_RATE);
  return (
    <Fade len={S.wall[1] - S.wall[0]}>
      <Clip name="china_wall" rate={WALL_RATE} freezeAt={Math.floor(149 / WALL_RATE)} />
      <Vignette />
      <Leader x={sh.x} y={sh.y} dx={-200} dy={150} title="SHANGHAI" sub="Adam's request leaves" color={CYAN} o={interpolate(f, [100, 112], [0, 1], CL)} />
      <Leader x={hit.x} y={hit.y} dx={-220} dy={-170} title="THE BORDER" sub="where the request stops" color={RED} o={interpolate(f, [hitAt, hitAt + 10], [0, 1], CL)} />
      {f >= hitAt ? <AbsoluteFill style={{ backgroundColor: RED, opacity: interpolate(f, [hitAt, hitAt + 10], [0.22, 0], CL) }} /> : null}
      <BigTitle at={hitAt + 8} a="THE GREAT" b="FIREWALL" color={RED} top={1180} />
      <Timer seconds={interpolate(f, [0, 216], [0.004, 0.01], CL)} label={TIMER_LABEL} />
    </Fade>
  );
};

// ---------- 01 · the phonebook: DNS injection ----------
const DNS_RATE = 0.3;
const Dns: React.FC = () => {
  const f = useCurrentFrame();
  const c = 1 + f * DNS_RATE;
  const q = anchor(DNS, c, "question");
  const m = anchor(DNS, c, "machine");
  const fk = anchor(DNS, c, "fake");
  const rl = anchor(DNS, c, "real");
  const fakeHome = Math.round(61 / DNS_RATE);
  const race = 520;
  return (
    <Fade len={S.dns[1] - S.dns[0]}>
      <Clip name="china_dns" rate={DNS_RATE} freezeAt={Math.floor(149 / DNS_RATE)} />
      <Vignette />
      <Chapter n="01" title="THE PHONEBOOK · DNS" />
      <Leader {...q} dx={170} dy={-90} title="WHERE IS INSTAGRAM?" sub="the question, heading out" color={CYAN} o={interpolate(f, [10, 22, 150, 165], [0, 1, 1, 0], CL)} />
      <Leader {...m} dx={60} dy={-170} title="A MACHINE AT THE BORDER" sub="watching the line" color={RED} o={interpolate(f, [60, 72, race - 10, race], [0, 1, 1, 0], CL)} />
      <Leader {...fk} dx={-200} dy={120} title="FAKE ANSWER" sub="sent straight back" color={RED} o={interpolate(f, [104, 112, fakeHome + 20, fakeHome + 30], [0, 1, 1, 0], CL)} />
      {f >= fakeHome ? <Tag x={W / 2} y={1320} text="FAKE ARRIVES FIRST · PHONE TRUSTS IT" color={RED} o={interpolate(f, [fakeHome, fakeHome + 8, race - 10, race], [0, 1, 1, 0], CL)} /> : null}
      <Leader {...rl} dx={-220} dy={-110} title="REAL ANSWER" sub="too late" color={GREEN} o={interpolate(f, [300, 312, race - 10, race], [0, 1, 1, 0], CL)} />
      {f >= race ? (
        <Panel x={90} y={640} w={900} o={interpolate(f, [race, race + 12], [0, 1], CL)} border={RED}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>instagram.com · WHICH ANSWER WINS?</div>
          {[
            ["1ST", "FAKE ANSWER", "TRUSTED", RED],
            ["2ND", "REAL ANSWER", "IGNORED", "#5E6B8C"],
          ].map(([n, a, b, col], i) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, fontFamily: MONO, fontSize: 32, color: "#FFFFFF", opacity: interpolate(f, [race + 8 + i * 14, race + 18 + i * 14], [0, 1], CL) }}>
              <span style={{ color: "#9FB0D6" }}>{n}</span>
              <span style={{ fontWeight: 700 }}>{a}</span>
              <span style={{ marginLeft: "auto", fontWeight: 700, color: col as string }}>{b}</span>
            </div>
          ))}
        </Panel>
      ) : null}
      <BigTitle at={race + 40} a="DNS" b="INJECTION" color={RED} />
      <Source text="GFWATCH · USENIX SECURITY 2021" at={race + 50} />
      <Timer seconds={interpolate(f, [0, 660], [0.01, 0.05], CL)} label={TIMER_LABEL} />
    </Fade>
  );
};

// ---------- 02 · the envelope: SNI ----------
const ENV_RATE = 0.36;
const Sni: React.FC = () => {
  const f = useCurrentFrame();
  const c = 1 + f * ENV_RATE;
  const lab = anchor(ENV, c, "label");
  const seal = anchor(ENV, c, "seal");
  const scan = Math.round(85 / ENV_RATE);
  const panel = 300;
  return (
    <Fade len={S.sni[1] - S.sni[0]}>
      <Clip name="china_envelope" rate={ENV_RATE} freezeAt={Math.floor(149 / ENV_RATE)} />
      <Vignette />
      <Chapter n="02" title="THE ENVELOPE · SNI" />
      <Leader {...seal} dx={-230} dy={-260} title="CONTENTS" sub="encrypted · sealed" color={GREEN} o={interpolate(f, [120, 132, panel - 10, panel], [0, 1, 1, 0], CL)} />
      <Leader {...lab} dx={180} dy={240} title="NAME ON THE OUTSIDE" sub="readable by anyone on the way" color={RED} o={interpolate(f, [scan - 20, scan - 8, panel - 10, panel], [0, 1, 1, 0], CL)} />
      {f >= scan ? <Tag x={lab.x} y={lab.y - 170} text="READ ✓" color={RED} o={interpolate(f, [scan + 30, scan + 36, panel - 10, panel], [0, 1, 1, 0], CL)} /> : null}
      {f >= panel ? (
        <Panel x={70} y={640} w={940} o={interpolate(f, [panel, panel + 12], [0, 1], CL)}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>THE FIRST MESSAGE OF AN HTTPS CONNECTION</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: MONO, fontSize: 32 }}>
            <span style={{ color: "#FFFFFF" }}>
              server name · <span style={{ color: RED, fontWeight: 700 }}>instagram.com</span>
            </span>
            <span style={{ color: RED, fontSize: 24 }}>READABLE</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontFamily: MONO, fontSize: 32 }}>
            <span style={{ color: "#5E6B8C" }}>posts, photos, messages · ████████</span>
            <span style={{ color: GREEN, fontSize: 24 }}>ENCRYPTED</span>
          </div>
        </Panel>
      ) : null}
      <BigTitle at={panel + 40} a="SNI" b="SERVER NAME" color={VIOLET} />
      <Source text="RAMBERT ET AL. · WWW 2021" at={panel + 50} />
      <Timer seconds={interpolate(f, [0, 426], [0.05, 0.12], CL)} label={TIMER_LABEL} />
    </Fade>
  );
};

// ---------- 03 · the hang-up: forged TCP resets ----------
const HANG_RATE = 0.4;
const Rst: React.FC = () => {
  const f = useCurrentFrame();
  const c = 1 + f * HANG_RATE;
  const L = anchor(HANG, c, "left");
  const R = anchor(HANG, c, "right");
  const M = anchor(HANG, c, "middle");
  const fire = Math.round(40 / HANG_RATE);
  const land = Math.round(68 / HANG_RATE);
  const k = interpolate(f, [fire, land], [0, 1], CL);
  const drop = Math.round(76 / HANG_RATE);
  return (
    <Fade len={S.rst[1] - S.rst[0]}>
      <Clip name="china_hangup" rate={HANG_RATE} freezeAt={Math.floor(149 / HANG_RATE)} />
      <Vignette />
      <Chapter n="03" title="THE HANG-UP · TCP RESET" />
      <Leader {...L} dx={-40} dy={-230} title="ADAM'S PHONE" color={CYAN} o={interpolate(f, [10, 22], [0, 1], CL)} />
      <Leader {...R} dx={40} dy={-330} title="INSTAGRAM" color={VIOLET} o={interpolate(f, [20, 32], [0, 1], CL)} />
      <Leader {...M} dx={0} dy={260} title="THE FIREWALL" sub="in the middle of the line" color={RED} o={interpolate(f, [fire - 30, fire - 18, land + 10, land + 20], [0, 1, 1, 0], CL)} />
      {f >= fire && f < drop + 20 ? (
        <>
          <Tag x={M.x + (L.x - M.x) * k} y={M.y + 120} text={`BYE · "FROM INSTAGRAM"`} color={RED} o={interpolate(f, [fire, fire + 6, drop + 10, drop + 20], [0, 1, 1, 0], CL)} />
          <Tag x={M.x + (R.x - M.x) * k} y={M.y + 190} text={`BYE · "FROM ADAM"`} color={RED} o={interpolate(f, [fire, fire + 6, drop + 10, drop + 20], [0, 1, 1, 0], CL)} />
        </>
      ) : null}
      {f >= drop + 20 ? (
        <div style={{ position: "absolute", left: 140, right: 140, top: 640, ...slam(f, drop + 20, 1.3) }}>
          <div style={{ padding: "22px 26px", borderRadius: 26, background: "rgba(245,246,250,0.94)", fontFamily: DISPLAY, color: "#0B1020", textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
            <div style={{ fontSize: 34, fontWeight: 700 }}>Connection reset</div>
            <div style={{ fontSize: 24, color: "#4A5468", marginTop: 6 }}>on Adam's phone, it looks like an ordinary glitch</div>
          </div>
        </div>
      ) : null}
      <BigTitle at={drop + 70} a="TCP" b="RESET" color={RED} />
      <Source text="GFWEB · USENIX SECURITY 2024" at={drop + 80} />
      <Timer seconds={interpolate(f, [0, 408], [0.12, 0.16], CL)} label={TIMER_LABEL} />
    </Fade>
  );
};

// ---------- 04 · the disguise: spotted from its first packet ----------
const PARCEL_RATE = 0.36;
const Fet: React.FC = () => {
  const f = useCurrentFrame();
  const c = 1 + f * PARCEL_RATE;
  const plain = anchor(PARCEL, c, "plain");
  const scanner = anchor(PARCEL, c, "scanner");
  const trip = Math.round(90 / PARCEL_RATE);
  const panel = 330;
  return (
    <Fade len={S.fet[1] - S.fet[0]}>
      <Clip name="china_parcel" rate={PARCEL_RATE} freezeAt={Math.floor(149 / PARCEL_RATE)} />
      <Vignette />
      <Chapter n="04" title="THE DISGUISE · FIRST PACKET" />
      <Leader {...scanner} dx={-160} dy={-170} title="CHECKS THE FIRST PACKET" color={GREEN} o={interpolate(f, [20, 32, panel - 10, panel], [0, 1, 1, 0], CL)} />
      <Leader {...plain} dx={-140} dy={230} title="NO LABEL AT ALL" sub="looks like random noise" color={RED} o={interpolate(f, [120, 132, trip + 60, trip + 70], [0, 1, 1, 0], CL)} />
      {f >= trip ? <Tag x={W / 2} y={1330} text="LOOKS LIKE NOTHING · THAT GIVES IT AWAY" color={RED} o={interpolate(f, [trip, trip + 8, panel - 10, panel], [0, 1, 1, 0], CL)} /> : null}
      {f >= panel ? (
        <Panel x={90} y={640} w={900} o={interpolate(f, [panel, panel + 12], [0, 1], CL)}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>THE FIRST PACKET OF A CONNECTION</div>
          {[
            ["Looks like something known", "PASSES", GREEN],
            ["Looks like pure noise", "STANDS OUT", RED],
          ].map(([a, b, col], i) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontFamily: MONO, fontSize: 30, color: "#FFFFFF", opacity: interpolate(f, [panel + 8 + i * 14, panel + 18 + i * 14], [0, 1], CL) }}>
              <span>{a}</span>
              <span style={{ fontWeight: 700, color: col }}>{b}</span>
            </div>
          ))}
        </Panel>
      ) : null}
      <BigTitle at={panel + 36} a="SPOTTED" b="BY ITS SILENCE" color={RED} />
      <Source text="WU ET AL. · USENIX SECURITY 2023" at={panel + 46} />
    </Fade>
  );
};

// ---------- recap: the four ways ----------
const FOUR: [string, string, string][] = [
  ["01", "LIED TO", "DNS INJECTION"],
  ["02", "READ", "SNI"],
  ["03", "HUNG UP ON", "TCP RESET"],
  ["04", "SPOTTED", "FIRST PACKET"],
];
const Recap: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.recap[1] - S.recap[0]}>
      <AbsoluteFill style={{ transform: `scale(${interpolate(f, [0, 278], [1.12, 1], CL)})` }}>
        <Clip name="china_wall" from={70} freezeAt={0} dim={0.35} />
      </AbsoluteFill>
      <Vignette />
      <div style={{ position: "absolute", left: 90, right: 90, top: 620, display: "flex", flexDirection: "column", gap: 18 }}>
        {FOUR.map(([n, a, b], i) =>
          f >= 20 + i * 26 ? (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 20, padding: "18px 24px", borderRadius: 16, background: "rgba(8,12,30,0.85)", border: `2px solid ${i === 3 ? RED : "rgba(150,170,255,0.4)"}`, ...slam(f, 20 + i * 26, 1.3) }}>
              <span style={{ fontFamily: MONO, fontSize: 28, color: "#9FB0D6" }}>{n}</span>
              <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 52, color: "#FFFFFF" }}>{a}</span>
              <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 24, letterSpacing: 2, color: RED }}>{b}</span>
            </div>
          ) : null,
        )}
      </div>
    </Fade>
  );
};

// ---------- end: back in the hotel room, still spinning ----------
const End: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Fade len={S.end[1] - S.end[0]}>
      <Skyline pan={-620} blur={3} dim={0.45} />
      <AbsoluteFill style={{ opacity: 0.85 }}>
        <PhoneShot t={IG_TAP + 40 + f} width={W} height={H} draw={drawIgScreen} pose={() => ({ x: 0, y: -60, z: 0, rx: 0.08, ry: -0.12 })} />
      </AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: "rgba(4,6,16,0.45)" }} />
      <div style={{ position: "absolute", left: 50, right: 50, top: 560, textAlign: "center", textTransform: "uppercase" }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 88, color: "#FFFFFF", lineHeight: 1.05, ...slam(f, 10, 1.4) }}>nobody switched</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 88, color: "#B9C2D6", lineHeight: 1.05, ...slam(f, 16, 1.4) }}>it off.</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 88, color: "#FFFFFF", lineHeight: 1.05, marginTop: 30, ...slam(f, 60, 1.4) }}>it just never</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 104, color: RED, lineHeight: 1.05, ...slam(f, 66, 2) }}>lets it through.</div>
      </div>
    </Fade>
  );
};

const Outro: React.FC = () => (
  <Fade len={S.outro[1] - S.outro[0]}>
    <CaseClosed
      accent={RED}
      label="CASE FILE #010"
      next={
        <>
          Follow for <span style={{ color: VIOLET }}>the next case file</span>
        </>
      }
      disclaimer="Not affiliated with or endorsed by Instagram or Meta. Instagram marks belong to Meta Platforms, Inc. Skyline photo: Daniel Lu (dllu), CC BY-SA 4.0, via Wikimedia Commons."
    />
  </Fade>
);

const SCENES: [keyof typeof S, React.FC, number?][] = [
  ["wall", Wall],
  ["dns", Dns],
  ["sni", Sni],
  ["rst", Rst],
  ["fet", Fet],
  ["recap", Recap],
  ["end", End],
  ["outro", Outro],
];

export const ChinaEpisode: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#05070E" }}>
      <Sequence name="opening" from={0} durationInFrames={S.spin[1] + 8} premountFor={30}>
        <Opening />
      </Sequence>
      {SCENES.map(([name, Scene]) => (
        <Sequence key={name} name={name} from={S[name][0]} durationInFrames={S[name][1] - S[name][0]} premountFor={30}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={S.follow[0]} durationInFrames={S.follow[1] - S.follow[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <TopCaptions chunks={CHUNKS} keys={KEYS} top={300} accent={RED} />
      <Hud caseNo="010" topic="THE GREAT FIREWALL" accent={RED} />
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, CHINA_FRAMES - 45, CHINA_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
