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
import { chunkScript, CL, Fade, H, Leader, TopCaptions, W } from "../shared/reel";
import { drawIgScreen, IG_TAP } from "./igScreen";
import * as THREE from "three";
import { AdamPhone, along, AT_WALL, Beacon, Beam, Capsule, CLOSE, CoastStage, DNS_AT, Glow, IG, kIn, makeCamera, ORANGE, path, PHONE_TOP, PROXY_AT, route, Scanner, toScreen, WIDE } from "./coastworld";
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
    y: interpolate(rise, [0, 1], [-260, -18]) + 2 * Math.sin(t / 20) - push * 30,
    z: push * 90,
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
    </Fade>
  );
};

// ---------- the four chapters, on the Shanghai coast ----------
// One grammar for all four: Adam's phone lower left, the request rising to the right over the coast,
// one thing to look at and one label at a time, then the scene dims and the name of the trick lands.
const NetChapter: React.FC<{ n: string; title: string }> = ({ n, title }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 56, top: 470, display: "flex", alignItems: "center", gap: 14, opacity: interpolate(f, [4, 14], [0, 1], CL), fontFamily: MONO }}>
      <span style={{ fontSize: 24, fontWeight: 700, color: "#0B1020", background: "#FFFFFF", padding: "3px 9px", borderRadius: 6 }}>{n}</span>
      <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: 4, color: "#DDE5F7", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{title}</span>
    </div>
  );
};
// a label on a point in the scene, kept inside the action band (below the captions, above the bottom UI)
const Lbl: React.FC<{ cam: THREE.PerspectiveCamera; at: THREE.Vector3; dx: number; dy: number; title: string; sub?: string; color?: string; o?: number }> = ({ cam, at, dx, dy, ...rest }) => {
  const q = toScreen(cam, at);
  if (!q.ok) return null;
  const ly = Math.max(590, Math.min(1530, q.y + dy));
  return <Leader x={q.x} y={q.y} dx={dx} dy={ly - q.y} size={1.3} {...rest} />;
};
// the end of each chapter: the scene steps back and the name gets the screen to itself
const TitleBeat: React.FC<{ at: number; a: string; b: string; color: string; source: string }> = ({ at, a, b, color, source }) => {
  const f = useCurrentFrame();
  if (f < at - 10) return null;
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#04060F", opacity: interpolate(f, [at - 10, at + 6], [0, 0.66], CL) }} />
      {f >= at ? (
        <div style={{ position: "absolute", left: 30, right: 30, top: 820, textAlign: "center", ...slam(f, at, 1.6) }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, color: "#FFFFFF", lineHeight: 1, textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>{a}</div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 112, color, lineHeight: 1, textShadow: `0 0 34px ${color}66` }}>{b}</div>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1100, display: "flex", justifyContent: "center", opacity: interpolate(f, [at + 12, at + 24], [0, 1], CL) }}>
        <div style={{ fontFamily: MONO, fontSize: 21, letterSpacing: 2, color: "#9FB0D6", padding: "7px 14px", borderRadius: 6, border: "1px solid rgba(159,176,214,0.4)", background: "rgba(8,12,28,0.7)" }}>SOURCE · {source}</div>
      </div>
    </>
  );
};
const win = (f: number, a: number, b: number, fade = 8) => interpolate(f, [a, a + fade, b - fade, b], [0, 1, 1, 0], CL);

// 01 · the phonebook: the question goes out over the coast, a fake answer comes back first
const Dns: React.FC = () => {
  const f = useCurrentFrame();
  const D = DNS_AT;
  const s = path(f, [
    [0, CLOSE(D)],
    [60, CLOSE(D)],
    [150, WIDE(D)],
    [600, WIDE(D, 1)],
  ]);
  const cam = makeCamera(s);
  const r = route(D);
  const qT = interpolate(f, [140, 262, 332, 400], [0, 0.47, 0.53, 1], CL);
  const q = f < 140 ? PHONE_TOP.clone().add(new V(0, interpolate(f, [112, 134], [-0.4, 0.4], CL), 0)) : r.at(qT);
  const fakeT = kIn(f, 384, 446);
  const fake = along(r.c, PHONE_TOP, fakeT);
  const realT = interpolate(f, [432, 524], [0, 1], CL);
  const real = along(D, PHONE_TOP, realT);
  const dir = D.clone().sub(PHONE_TOP);
  return (
    <Fade len={S.dns[1] - S.dns[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" face={s.pos} />
          <Beam a={PHONE_TOP} b={r.c} color={CYAN} k={interpolate(qT, [0, 0.5], [0, 1], CL)} width={0.05} o={0.85} />
          <Beam a={r.c} b={D} color={CYAN} k={interpolate(qT, [0.5, 1], [0, 1], CL)} width={0.05} o={0.6} />
          {f >= 112 && f < 404 ? <Capsule at={q} dir={dir} o={interpolate(f, [112, 122], [0, 1], CL)} /> : null}
          <Scanner at={r.c} dir={dir} color={ORANGE} spin={f / 9} o={win(f, 278, 392, 10) * 0.9} />
          {f >= 384 && f < 452 ? <Capsule at={fake} dir={PHONE_TOP.clone().sub(r.c)} color={RED} /> : null}
          <Glow at={r.c} color={RED} size={7} o={interpolate(f, [378, 386, 430], [0, 0.9, 0], CL)} />
          {f >= 432 ? <Capsule at={real} dir={PHONE_TOP.clone().sub(D)} color={GREEN} o={interpolate(f, [524, 560], [1, 0], CL)} /> : null}
          <Glow at={PHONE_TOP} color={RED} size={5} o={interpolate(f, [444, 452, 600], [0, 0.8, 0.3], CL)} />
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="dns" p={toScreen(cam, D)} blocked={false} o={interpolate(f, [96, 116], [0, 1], CL)} />
      <Lbl cam={cam} at={new V(PHONE_TOP.x, 3.2, PHONE_TOP.z)} dx={260} dy={-200} title="instagram.com = ?" sub="the address it needs" color="#FFFFFF" o={win(f, 24, 96)} />
      <Lbl cam={cam} at={D} dx={-150} dy={170} title="DNS SERVER" sub="the internet's phonebook" color={CYAN} o={win(f, 104, 206)} />
      <Lbl cam={cam} at={r.c} dx={-170} dy={-170} title={f < 286 ? "THE BORDER" : "THE FIREWALL"} sub={f < 286 ? "the question crosses here" : "sees it go past"} color={f < 286 ? "#FFFFFF" : ORANGE} o={win(f, 228, 378)} />
      <Lbl cam={cam} at={fake} dx={200} dy={120} title="FAKE ANSWER" sub="sent from the border" color={RED} o={win(f, 390, 452)} />
      <Lbl cam={cam} at={real} dx={200} dy={170} title={f < 500 ? "REAL ANSWER" : "REAL ANSWER · TOO LATE"} sub="from the real server" color={GREEN} o={win(f, 456, 520)} />
      <Lbl cam={cam} at={PHONE_TOP} dx={200} dy={-120} title="FIRST ANSWER WINS" sub="the phone keeps the fake one" color={RED} o={win(f, 526, 598)} />
      <NetChapter n="01" title="THE PHONEBOOK · DNS" />
      <TitleBeat at={604} a="DNS" b="INJECTION" color={RED} source="GFWATCH · USENIX SECURITY 2021" />
    </Fade>
  );
};

// a sealed envelope with the site's name on the front: the request as the firewall sees it
const Envelope: React.FC<{ x: number; y: number; w: number; read: number; o?: number }> = ({ x, y, w, read, o = 1 }) =>
  o > 0.01 ? (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: w * 0.62, translate: "-50% -50%", opacity: o, borderRadius: 10, background: "linear-gradient(180deg, #F3F6FC 0%, #DCE3F0 100%)", boxShadow: "0 18px 40px rgba(0,0,0,0.55), 0 0 40px rgba(170,200,255,0.25)", overflow: "hidden" }}>
      <svg width={w} height={w * 0.62} viewBox="0 0 100 62" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
        <polyline points="0,0 50,34 100,0" fill="none" stroke="#B4BFD3" strokeWidth={1.2} />
      </svg>
      {/* the seal: what's inside stays private */}
      <div style={{ position: "absolute", left: "50%", top: w * 0.21, translate: "-50% -50%", width: w * 0.16, height: w * 0.16, borderRadius: "50%", background: "#1E8A57", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={w * 0.08} height={w * 0.08} viewBox="0 0 24 24">
          <rect x={5} y={10} width={14} height={11} rx={2} fill="#FFFFFF" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#FFFFFF" strokeWidth={2.4} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: w * 0.07, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: w * 0.085, color: "#0B1020" }}>
        <span style={{ padding: "2px 8px", borderRadius: 4, background: `rgba(255,138,61,${0.85 * read})`, color: read > 0.5 ? "#FFFFFF" : "#0B1020" }}>instagram.com</span>
      </div>
    </div>
  ) : null;

// 02 · the envelope: the site's name is read at the coast
const Sni: React.FC = () => {
  const f = useCurrentFrame();
  const r = route(IG);
  const dir = IG.clone().sub(PHONE_TOP);
  const s = path(f, [
    [0, CLOSE(IG)],
    [40, CLOSE(IG)],
    [110, WIDE(IG)],
    [170, WIDE(IG, 0.6)],
    [250, AT_WALL(IG)],
    [330, AT_WALL(IG, 1)],
  ]);
  const cam = makeCamera(s);
  const t = interpolate(f, [70, 256], [0, 0.5], { ...CL, easing: Easing.inOut(Easing.quad) });
  const pos = f < 70 ? PHONE_TOP.clone() : r.at(t);
  const read = interpolate(f, [276, 290], [0, 1], CL);
  const p2 = toScreen(cam, pos);
  const envW = Math.max(150, Math.min(300, 5600 / p2.depth));
  const env = interpolate(f, [96, 112], [0, 1], CL);
  return (
    <Fade len={S.sni[1] - S.sni[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" face={s.pos} />
          <Beam a={PHONE_TOP} b={r.c} color={CYAN} k={Math.min(1, t / 0.5)} width={0.05} o={0.85} />
          {f >= 60 ? <Capsule at={pos} dir={dir} o={interpolate(f, [60, 70, 96, 112], [0, 1, 1, 0], CL)} /> : null}
          {f >= 96 ? <Glow at={pos} color="#CFE0FF" size={3.4} o={0.5} /> : null}
          <Scanner at={r.c} dir={dir} color={ORANGE} spin={f / 8} o={interpolate(f, [244, 262], [0, 1], CL)} />
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="instagram" p={toScreen(cam, IG)} blocked={false} o={interpolate(f, [30, 44, 180, 210], [0, 1, 1, 0], CL)} />
      <Envelope x={p2.x} y={p2.y} w={envW} read={read} o={env} />
      <Lbl cam={cam} at={IG} dx={-160} dy={180} title="INSTAGRAM" sub="the right address this time" color="#FFFFFF" o={win(f, 40, 92)} />
      <Lbl cam={cam} at={pos} dx={-150} dy={-200} title="ENCRYPTED" sub="sealed, like an envelope" color={GREEN} o={win(f, 112, 178)} />
      <Lbl cam={cam} at={pos} dx={-150} dy={200} title="THE NAME · ON THE OUTSIDE" sub="anyone on the way can see it" color="#FFFFFF" o={win(f, 184, 268)} />
      <Lbl cam={cam} at={r.c.clone().add(new V(0, 1.1, 0))} dx={-140} dy={-220} title="READ BY THE FIREWALL" sub="instagram.com" color={ORANGE} o={win(f, 280, 322)} />
      <NetChapter n="02" title="THE ENVELOPE · SNI" />
      <TitleBeat at={326} a="SNI" b="SERVER NAME" color={ORANGE} source="RAMBERT ET AL. · WWW 2021" />
    </Fade>
  );
};

// 03 · the hang-up: the wall sends forged resets both ways and the line goes dead
const Rst: React.FC = () => {
  const f = useCurrentFrame();
  const r = route(IG);
  const s = path(f, [
    [0, WIDE(IG, 1)],
    [250, WIDE(IG)],
    [320, CLOSE(IG)],
  ]);
  const cam = makeCamera(s);
  const cut = 100;
  const toPhone = along(r.c, PHONE_TOP, kIn(f, cut, cut + 70));
  const toIg = along(r.c, IG, kIn(f, cut, cut + 70));
  const dead = interpolate(f, [222, 270], [0, 1], CL);
  const lineCol = f < cut ? CYAN : RED;
  const lineO = (f < cut ? 0.85 : 0.75) * (1 - dead * 0.85);
  const flows = [0, 22, 44, 66].map((d, i) => ({ t: ((f - d) % 66) / 66, up: i % 2 === 0, on: f >= d && f < cut - 4 }));
  return (
    <Fade len={S.rst[1] - S.rst[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode={f >= 300 ? "reset" : "loading"} face={s.pos} />
          <Beam a={PHONE_TOP} b={r.c} color={lineCol} o={lineO} width={0.05} />
          <Beam a={r.c} b={IG} color={lineCol} o={lineO} width={0.05} />
          {flows.map((p, i) => (p.on && p.t >= 0 ? <Capsule key={i} at={p.up ? r.at(p.t) : r.at(1 - p.t)} dir={p.up ? IG.clone().sub(PHONE_TOP) : PHONE_TOP.clone().sub(IG)} o={0.85} /> : null))}
          <Glow at={r.c} color={RED} size={8} o={interpolate(f, [60, 98, 140, 200], [0, 0.9, 0.9, 0.2], CL)} />
          {f >= cut && f < cut + 74 ? (
            <>
              <Capsule at={toPhone} dir={PHONE_TOP.clone().sub(r.c)} color={RED} />
              <Capsule at={toIg} dir={IG.clone().sub(r.c)} color={RED} />
            </>
          ) : null}
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="instagram" p={toScreen(cam, IG)} blocked={f >= 236} o={interpolate(f, [270, 300], [1, 0], CL)} />
      <Lbl cam={cam} at={r.c} dx={-170} dy={-190} title="ON THE LIST" sub="instagram.com" color={RED} o={win(f, 16, 98)} />
      <Lbl cam={cam} at={toPhone} dx={190} dy={150} title={`"I'M INSTAGRAM"`} sub="a reset, forged" color={RED} o={win(f, cut + 6, 216)} />
      <Lbl cam={cam} at={toIg} dx={-170} dy={-170} title={`"I'M ADAM"`} sub="a reset, forged" color={RED} o={win(f, cut + 6, 216)} />
      <Lbl cam={cam} at={r.c} dx={-170} dy={-190} title="LINE CLOSED" sub="both sides hang up" color={RED} o={win(f, 226, 284)} />
      <NetChapter n="03" title="THE HANG-UP · TCP RESET" />
      <TitleBeat at={360} a="TCP" b="RESET" color={RED} source="GFWEB · USENIX SECURITY 2024" />
    </Fade>
  );
};

// 04 · the disguise: traffic dressed as pure noise is caught at its first packet and dropped in the sea
const Fet: React.FC = () => {
  const f = useCurrentFrame();
  const D = PROXY_AT;
  const r = route(D);
  const dir = D.clone().sub(PHONE_TOP);
  const s = path(f, [
    [0, WIDE(D, 1)],
    [150, WIDE(D)],
    [240, AT_WALL(D)],
    [400, AT_WALL(D, 1)],
  ]);
  const cam = makeCamera(s);
  const stopped = f >= 300;
  const fall = interpolate(f, [318, 346], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
  const pos = stopped ? r.c.clone().add(new V(1.0 * fall, -r.c.y * fall + 0.05, 0.6 * fall)) : r.at(interpolate(f, [30, 250, 300], [0, 0.47, 0.5], CL));
  const tint = stopped ? RED : ORANGE;
  const splash = interpolate(f, [346, 380], [0, 1], CL);
  return (
    <Fade len={S.fet[1] - S.fet[0]}>
      <AbsoluteFill>
        <CoastStage s={s} f={f}>
          <AdamPhone t={f} mode="loading" face={s.pos} />
          <Beam a={PHONE_TOP} b={r.c} color="#9FB0D6" width={0.04} o={0.5 * interpolate(f, [20, 40], [0, 1], CL)} />
          <Scanner at={r.c} dir={dir} color={tint} spin={f / 7} o={interpolate(f, [196, 214], [0, 1], CL) * (1 - splash * 0.6)} />
          {f >= 30 && f < 350 ? <Capsule at={pos} dir={dir} color={stopped ? RED : "#C9D2E3"} static={0.4 + Math.sin(f * 1.7) * 0.3} /> : null}
          {splash > 0 && splash < 1 ? (
            <mesh position={[r.c.x + 1.0, 0.03, r.c.z + 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.4 + splash * 2.4, 0.52 + splash * 2.4, 48]} />
              <meshBasicMaterial color={RED} transparent opacity={1 - splash} toneMapped={false} />
            </mesh>
          ) : null}
        </CoastStage>
      </AbsoluteFill>
      <Beacon name="server" p={toScreen(cam, D)} blocked={false} o={interpolate(f, [10, 24, 190, 230], [0, 1, 1, 0], CL)} />
      <Lbl cam={cam} at={D} dx={-160} dy={170} title="A SERVER ABROAD" sub="where the app is headed" color="#FFFFFF" o={win(f, 14, 60)} />
      <Lbl cam={cam} at={pos} dx={170} dy={-170} title="RANDOM NOISE" sub="nothing to read" color="#C9D2E3" o={win(f, 66, 182)} />
      <Lbl cam={cam} at={r.c.clone().add(new V(0, 1.2, 0))} dx={-150} dy={-210} title="FIRST-PACKET CHECK" sub="what does it look like?" color={ORANGE} o={win(f, 214, 296)} />
      <Lbl cam={cam} at={pos} dx={-150} dy={190} title="LOOKS LIKE NOTHING" sub="so it's blocked" color={RED} o={win(f, 304, 358)} />
      <NetChapter n="04" title="THE DISGUISE · FIRST PACKET" />
      <TitleBeat at={362} a="NOISE IS" b="THE GIVEAWAY" color={RED} source="WU ET AL. · USENIX SECURITY 2023" />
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
        <PhoneShot t={IG_TAP + 40 + f} width={W} height={H} draw={drawIgScreen} pose={() => ({ x: 0, y: -150, z: 0, rx: 0.08, ry: -0.12 })} />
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
