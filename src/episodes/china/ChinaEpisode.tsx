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
import * as THREE from "three";
import { AdamPhone, along, Beacon, BEACONS, Beam, Capsule, CoastStage, crossing, DNS_AT, Glow, IG, kIn, makeCamera, ORANGE, path, PHONE_TOP, route, Scanner, shot, toScreen } from "./coastworld";
const V = THREE.Vector3;
import WALL from "../../../public/renders/china_wall.json";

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

// ---------- the four chapters, on the Shanghai coast ----------
const NetChapter: React.FC<{ n: string; title: string }> = ({ n, title }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 56, top: 470, display: "flex", alignItems: "center", gap: 14, opacity: interpolate(f, [4, 14], [0, 1], CL), fontFamily: MONO }}>
      <span style={{ fontSize: 26, fontWeight: 700, color: "#0B1020", background: "#FFFFFF", padding: "4px 10px", borderRadius: 6 }}>{n}</span>
      <span style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#FFFFFF", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{title}</span>
    </div>
  );
};
const L = (cam: THREE.PerspectiveCamera, v: THREE.Vector3) => {
  const p = toScreen(cam, v);
  return { x: p.x, y: p.y };
};
const EAST = shot(-13, 20, 1, 7, 2.2, 0.5, 50);

// 01 · the phonebook: the question goes out over the coast, a fake answer comes back first
const Dns: React.FC = () => {
  const f = useCurrentFrame();
  const s = path(f, [
    [0, EAST],
    [80, shot(-12.5, 19.5, 0.5, 7, 2.2, 0, 50)],
    [170, shot(-10, 18, -2, 8, 2.0, -2.5, 48)],
    [380, shot(-11, 18, -1.5, 8, 2.0, -2, 48)],
  ]);
  const cam = makeCamera(s);
  const all = kIn(f, 6, 44);
  const allO = interpolate(f, [84, 104], [1, 0], CL);
  const r = route(DNS_AT);
  const qT = interpolate(f, [100, 190, 236], [0, 0.5, 1], CL);
  const q = r.at(qT);
  const fake = along(r.c, PHONE_TOP, kIn(f, 194, 250));
  const real = along(DNS_AT, PHONE_TOP, interpolate(f, [258, 362], [0, 1], CL));
  const hit = interpolate(f, [188, 194, 232], [0, 1, 0.3], CL);
  const race = 400;
  return (
    <Fade len={S.dns[1] - S.dns[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" />
          {BEACONS.map((b) => {
            const c = crossing(b.at).p;
            return (
              <React.Fragment key={b.name}>
                <Beam a={PHONE_TOP} b={c} color={CYAN} k={all} o={allO} />
                <Beam a={c} b={b.at} color={RED} k={interpolate(f, [30, 50], [0, 1], CL)} o={allO * 0.6} width={0.05} />
                <Glow at={c} color={RED} size={4.5} o={allO * interpolate(f, [30, 44], [0, 1], CL)} />
              </React.Fragment>
            );
          })}
          <Beam a={PHONE_TOP} b={r.c} color={CYAN} k={interpolate(f, [96, 190], [0, 1], CL)} o={interpolate(f, [96, 104], [0, 1], CL)} width={0.06} />
          <Beam a={r.c} b={DNS_AT} color={CYAN} k={interpolate(f, [190, 236], [0, 1], CL)} width={0.05} o={0.8} />
          {f >= 100 && f < 240 ? <Capsule at={q} dir={DNS_AT.clone().sub(PHONE_TOP)} /> : null}
          <Glow at={r.c} color={RED} size={8} o={hit} />
          {f >= 194 && f < 254 ? <Capsule at={fake} dir={PHONE_TOP.clone().sub(r.c)} color={RED} /> : null}
          {f >= 258 ? <Capsule at={real} dir={PHONE_TOP.clone().sub(DNS_AT)} color={GREEN} o={interpolate(f, [362, 380], [1, 0.25], CL)} /> : null}
        </CoastStage>
      </AbsoluteFill>
      {BEACONS.map((b) => (
        <Beacon key={b.name} name={b.name} p={toScreen(cam, b.at)} o={interpolate(f, [10, 24, 84, 104], [0, 1, 1, 0.3], CL)} />
      ))}
      <Leader {...L(cam, r.c)} dx={-200} dy={-260} title="THE WALL · ON THE COAST" sub="Natural Earth coastline" color={RED} o={interpolate(f, [40, 52, 84, 96], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, DNS_AT)} dx={-170} dy={-130} title="DNS" sub="the internet's phonebook" color={CYAN} o={interpolate(f, [104, 116, race - 10, race], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, q)} dx={-190} dy={150} title="instagram.com?" color="#FFFFFF" o={interpolate(f, [104, 114, 186, 194], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, fake)} dx={-180} dy={170} title="WRONG ANSWER" sub="fired back from the wall" color={RED} o={interpolate(f, [198, 208, 300, 312], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, real)} dx={150} dy={170} title={f > 362 ? "REAL ANSWER · TOO LATE" : "REAL ANSWER"} color={GREEN} o={interpolate(f, [262, 272, race - 10, race], [0, 1, 1, 0], CL)} />
      <NetChapter n="01" title="THE PHONEBOOK · DNS" />
      {f >= race ? (
        <Panel x={90} y={600} w={900} o={interpolate(f, [race, race + 12], [0, 1], CL)} border={RED}>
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
      <BigTitle at={race + 60} a="DNS" b="INJECTION" color={RED} />
      <Source text="GFWATCH · USENIX SECURITY 2021" at={race + 70} />
    </Fade>
  );
};

// 02 · the envelope: the site's name is read by a scanner on the coast
const Sni: React.FC = () => {
  const f = useCurrentFrame();
  const r = route(IG);
  const dir = IG.clone().sub(PHONE_TOP);
  const s = path(f, [
    [0, shot(-12, 19, 4, 6, 2.0, 2, 50)],
    [120, shot(r.c.x - 9, 9, r.c.z + 4, r.c.x, 0.8, r.c.z, 46)],
    [300, shot(r.c.x - 10, 10, r.c.z + 5, r.c.x + 2, 0.8, r.c.z, 46)],
  ]);
  const cam = makeCamera(s);
  const t = f < 120 ? interpolate(f, [10, 120], [0, 0.5], { ...CL, easing: Easing.out(Easing.cubic) }) : f < 250 ? 0.5 : interpolate(f, [250, 320], [0.5, 0.56], CL);
  const pos = r.at(t);
  const scanning = f >= 116 && f < 250;
  const read = f >= 200;
  return (
    <Fade len={S.sni[1] - S.sni[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" />
          <Beam a={PHONE_TOP} b={r.c} color={CYAN} k={Math.min(1, t / 0.5)} width={0.06} />
          <Capsule at={pos} dir={dir} />
          <Scanner at={r.c} dir={dir} color={ORANGE} spin={f / 8} o={interpolate(f, [100, 116, 250, 270], [0, 1, 1, 0.3], CL)} />
          <Glow at={r.c} color={ORANGE} size={6} o={scanning ? 0.5 + 0.2 * Math.sin(f / 4) : 0} />
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="instagram" p={toScreen(cam, IG)} o={interpolate(f, [0, 12], [0, 1], CL)} />
      <Leader {...L(cam, r.c.clone().add(new V(0, 1.2, 0)))} dx={160} dy={-230} title="SCANNER ON THE COAST" sub="reads every connection going out" color={ORANGE} o={interpolate(f, [100, 112, 290, 300], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, pos)} dx={-200} dy={-120} title="CONTENTS · ENCRYPTED" sub="sealed, like an envelope" color={GREEN} o={interpolate(f, [24, 36, 290, 300], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, pos)} dx={-160} dy={170} title={read ? "instagram.com · READ" : "instagram.com"} sub="the name on the outside" color={read ? ORANGE : "#FFFFFF"} o={interpolate(f, [40, 52, 290, 300], [0, 1, 1, 0], CL)} />
      <NetChapter n="02" title="THE ENVELOPE · SNI" />
      {f >= 300 ? (
        <Panel x={70} y={600} w={940} o={interpolate(f, [300, 312], [0, 1], CL)}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>THE FIRST MESSAGE OF AN HTTPS CONNECTION</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: MONO, fontSize: 32 }}>
            <span style={{ color: "#FFFFFF" }}>
              server name · <span style={{ color: ORANGE, fontWeight: 700 }}>instagram.com</span>
            </span>
            <span style={{ color: ORANGE, fontSize: 24 }}>READABLE</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontFamily: MONO, fontSize: 32 }}>
            <span style={{ color: "#5E6B8C" }}>posts, photos, messages · ████████</span>
            <span style={{ color: GREEN, fontSize: 24 }}>ENCRYPTED</span>
          </div>
        </Panel>
      ) : null}
      <BigTitle at={340} a="SNI" b="SERVER NAME" color={ORANGE} />
      <Source text="RAMBERT ET AL. · WWW 2021" at={350} />
    </Fade>
  );
};

// 03 · the hang-up: the wall sends forged resets both ways and the cable goes dead
const Rst: React.FC = () => {
  const f = useCurrentFrame();
  const r = route(IG);
  const s = path(f, [
    [0, shot(-11, 19, -7, 8, 2.2, 1.5, 50)],
    [220, shot(-10.5, 18.5, -6.5, 8, 2.2, 1.5, 50)],
  ]);
  const cam = makeCamera(s);
  const cut = 110;
  const toPhone = along(r.c, PHONE_TOP, kIn(f, cut, cut + 60));
  const toIg = along(r.c, IG, kIn(f, cut, cut + 60));
  const lineCol = f < cut + 60 ? CYAN : RED;
  const lineO = interpolate(f, [cut + 60, cut + 90], [1, 0.15], CL);
  const flows = [0, 26, 52, 78].map((d, i) => ({ t: ((f - d) % 70) / 70, up: i % 2 === 0, on: f >= d && f < cut }));
  return (
    <Fade len={S.rst[1] - S.rst[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode={f >= cut + 64 ? "reset" : "loading"} />
          <Beam a={PHONE_TOP} b={r.c} color={lineCol} o={lineO} width={0.07} />
          <Beam a={r.c} b={IG} color={lineCol} o={lineO} width={0.07} />
          {flows.map((p, i) => (p.on && p.t >= 0 ? <Capsule key={i} at={p.up ? r.at(p.t) : r.at(1 - p.t)} dir={p.up ? IG.clone().sub(PHONE_TOP) : PHONE_TOP.clone().sub(IG)} o={0.9} /> : null))}
          <Glow at={r.c} color={RED} size={9} o={interpolate(f, [cut - 6, cut, cut + 40], [0, 1, 0.3], CL)} />
          {f >= cut && f < cut + 64 ? (
            <>
              <Capsule at={toPhone} dir={PHONE_TOP.clone().sub(r.c)} color={RED} />
              <Capsule at={toIg} dir={IG.clone().sub(r.c)} color={RED} />
            </>
          ) : null}
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="instagram" p={toScreen(cam, IG)} blocked={f >= cut + 60} />
      <Leader {...L(cam, r.c)} dx={170} dy={150} title="THE WALL" sub="sitting in the middle of the line" color={RED} o={interpolate(f, [cut - 30, cut - 18, cut + 70, cut + 82], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, toPhone)} dx={-160} dy={170} title={`RESET · "FROM INSTAGRAM"`} color={RED} o={interpolate(f, [cut + 4, cut + 12, cut + 70, cut + 80], [0, 1, 1, 0], CL)} />
      <Leader {...L(cam, toIg)} dx={140} dy={-170} title={`RESET · "FROM ADAM"`} color={RED} o={interpolate(f, [cut + 4, cut + 12, cut + 70, cut + 80], [0, 1, 1, 0], CL)} />
      <NetChapter n="03" title="THE HANG-UP · TCP RESET" />
      <BigTitle at={cut + 150} a="TCP" b="RESET" color={RED} />
      <Source text="GFWEB · USENIX SECURITY 2024" at={cut + 160} />
    </Fade>
  );
};

// 04 · the disguise: a capsule of pure noise is caught at its first packet and dropped in the sea
const Fet: React.FC = () => {
  const f = useCurrentFrame();
  const dest = new V(14, 3.0, 0);
  const r = route(dest);
  const dir = dest.clone().sub(PHONE_TOP);
  const s = path(f, [
    [0, shot(r.c.x - 10, 10, r.c.z - 5, r.c.x + 1, 0.8, r.c.z, 46)],
    [300, shot(r.c.x - 9, 9.5, r.c.z - 4.5, r.c.x + 1, 0.7, r.c.z, 46)],
  ]);
  const cam = makeCamera(s);
  const known = [0, 45, 90, 135].map((d) => ({ t: interpolate(f, [d, d + 70], [0, 0.85], CL), on: f >= d && f < d + 70 }));
  const stopped = f >= 240;
  const fall = interpolate(f, [262, 296], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
  const noisePos = stopped ? r.c.clone().add(new V(1.2 * fall, -r.c.y * fall + 0.05, -0.8 * fall)) : r.at(interpolate(f, [185, 240], [0, 0.5], CL));
  const passing = known.some((k) => k.on && Math.abs(k.t - 0.5) < 0.05);
  const tint = stopped ? RED : passing ? GREEN : ORANGE;
  const splash = interpolate(f, [296, 330], [0, 1], CL);
  return (
    <Fade len={S.fet[1] - S.fet[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" />
          <Beam a={PHONE_TOP} b={r.c} color={CYAN} width={0.05} o={0.75} />
          <Beam a={r.c} b={dest} color={CYAN} width={0.05} o={0.5} />
          <Scanner at={r.c} dir={dir} color={tint} spin={f / 7} />
          {known.map((k, i) => (k.on ? <Capsule key={i} at={r.at(k.t)} dir={dir} o={0.95} /> : null))}
          {f >= 185 && f < 300 ? <Capsule at={noisePos} dir={dir} color={stopped ? RED : "#B9C3D6"} static={0.4 + Math.sin(f * 1.7) * 0.3} /> : null}
          {splash > 0 && splash < 1 ? (
            <mesh position={[r.c.x + 1.2, 0.02, r.c.z - 0.8]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.4 + splash * 2.6, 0.55 + splash * 2.6, 48]} />
              <meshBasicMaterial color={RED} transparent opacity={1 - splash} toneMapped={false} />
            </mesh>
          ) : null}
        </CoastStage>
      </AbsoluteFill>
      {known.map((k, i) => (k.on && k.t < 0.8 ? <Leader key={i} {...L(cam, r.at(k.t))} dx={-120} dy={-110} title="HTTPS" sub="recognisable" color={GREEN} o={0.9} /> : null))}
      {f >= 185 && f < 330 ? <Leader {...L(cam, noisePos)} dx={-180} dy={170} title={stopped ? "FIRST PACKET · BLOCKED" : "RANDOM NOISE"} sub={stopped ? "dropped" : "looks like nothing"} color={stopped ? RED : "#9FB0D6"} o={interpolate(f, [186, 196], [0, 1], CL)} /> : null}
      <Leader {...L(cam, r.c.clone().add(new V(0, 1.3, 0)))} dx={150} dy={-220} title="FIRST-PACKET CHECK" color={tint} o={interpolate(f, [10, 22, 320, 330], [0, 1, 1, 0], CL)} />
      <NetChapter n="04" title="THE DISGUISE · FIRST PACKET" />
      {f >= 330 ? (
        <Panel x={90} y={600} w={900} o={interpolate(f, [330, 342], [0, 1], CL)}>
          <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: "#9FB0D6" }}>THE FIRST PACKET OF A CONNECTION</div>
          {[
            ["Looks like something known", "PASSES", GREEN],
            ["Looks like pure noise", "STANDS OUT", RED],
          ].map(([a, b, col], i) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontFamily: MONO, fontSize: 30, color: "#FFFFFF", opacity: interpolate(f, [338 + i * 14, 348 + i * 14], [0, 1], CL) }}>
              <span>{a}</span>
              <span style={{ fontWeight: 700, color: col }}>{b}</span>
            </div>
          ))}
        </Panel>
      ) : null}
      <BigTitle at={360} a="SPOTTED" b="BY ITS SILENCE" color={RED} />
      <Source text="WU ET AL. · USENIX SECURITY 2023" at={370} />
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
