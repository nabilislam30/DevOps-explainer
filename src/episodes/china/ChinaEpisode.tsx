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
import { AdamPhone, AX, Backdrop, ChapterTag, DEST_Y, Dest, Firewall, k, Note, ORANGE, PHONE_TOP_Y, Pill, Route, TitleBeat, WALL_Y, Watch, win } from "./stage";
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

// ---------- the four chapters: one vertical axis, phone at the bottom, the wall across the middle ----------
const QY = PHONE_TOP_Y - 62; // where a message sits as it leaves the phone
const TOP_Y = DEST_Y + 214; // where it reaches the far end (just under its name)

// 01 · the phonebook: the question crosses the wall, a fake answer comes back first
const Dns: React.FC = () => {
  const f = useCurrentFrame();
  const q = interpolate(f, [140, 262, 330, 372], [QY, WALL_Y, WALL_Y - 44, TOP_Y], CL);
  const fake = interpolate(f, [384, 444], [WALL_Y, QY], { ...CL, easing: Easing.out(Easing.cubic) });
  const real = interpolate(f, [430, 512], [TOP_Y, QY - 84], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const late = f >= 505;
  return (
    <Fade len={S.dns[1] - S.dns[0]}>
      <Backdrop />
      <Firewall flash={interpolate(f, [380, 386, 420], [0, 1, 0], CL)} />
      <Route k={k(f, 30, 120)} />
      <Dest kind="dns" name="DNS SERVER" sub="the internet's phonebook" o={k(f, 96, 116)} />
      <Watch o={win(f, 282, 380, 10)} />
      <AdamPhone t={f} />
      <Pill y={q} text="instagram.com = ?" o={interpolate(f, [28, 38, 368, 378], [0, 1, 1, 0], CL)} scale={interpolate(f, [28, 38], [0.8, 1], CL)} />
      <Pill y={fake} text="FAKE ADDRESS" color={RED} o={interpolate(f, [384, 392], [0, 1], CL)} />
      <Pill y={real} text={late ? "REAL ADDRESS · TOO LATE" : "REAL ADDRESS"} color={GREEN} dim={late} o={interpolate(f, [430, 438], [0, 1], CL)} />
      <Note y={WALL_Y - 130} side="right" title="THE FIREWALL" sub="sees it go past" color={ORANGE} o={win(f, 290, 380)} />
      <Note y={QY} side="left" title="FIRST ANSWER" sub="the phone keeps it" color={RED} o={win(f, 522, 600)} />
      <ChapterTag n="01" title="THE PHONEBOOK · DNS" />
      <TitleBeat at={604} a="DNS" b="INJECTION" color={RED} source="GFWATCH · USENIX SECURITY 2021" />
    </Fade>
  );
};

// a sealed envelope with the site's name on the front: the request as the firewall sees it
const Envelope: React.FC<{ y: number; read: number; o?: number; scale?: number }> = ({ y, read, o = 1, scale = 1 }) => {
  const w = 300;
  return o > 0.01 ? (
    <div style={{ position: "absolute", left: AX, top: y, width: w, height: w * 0.62, translate: "-50% -50%", scale: String(scale), opacity: o, borderRadius: 12, background: "linear-gradient(180deg, #F4F6FB 0%, #DDE3EF 100%)", boxShadow: "0 24px 60px rgba(0,0,0,0.55)", overflow: "hidden" }}>
      <svg width={w} height={w * 0.62} viewBox="0 0 100 62" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
        <polyline points="0,0 50,32 100,0" fill="none" stroke="#B4BFD3" strokeWidth={1} />
      </svg>
      <div style={{ position: "absolute", left: "50%", top: 62, translate: "-50% -50%", width: 46, height: 46, borderRadius: "50%", background: "#1E8A57", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 6px rgba(0,0,0,0.3)" }}>
        <svg width={22} height={22} viewBox="0 0 24 24">
          <rect x={5} y={10} width={14} height={11} rx={2} fill="#FFFFFF" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#FFFFFF" strokeWidth={2.4} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 22, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 26, color: "#0B1020" }}>
        <span style={{ padding: "3px 10px", borderRadius: 5, background: `rgba(255,138,61,${0.9 * read})`, color: read > 0.5 ? "#FFFFFF" : "#0B1020" }}>instagram.com</span>
      </div>
    </div>
  ) : null;
};

// 02 · the envelope: sealed, but the name on the front is read at the wall
const Sni: React.FC = () => {
  const f = useCurrentFrame();
  const y = interpolate(f, [96, 236], [QY - 30, WALL_Y], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const scan = interpolate(f, [266, 290], [0, 1], CL);
  return (
    <Fade len={S.sni[1] - S.sni[0]}>
      <Backdrop />
      <Firewall flash={interpolate(f, [266, 276, 310], [0, 0.8, 0.2], CL)} />
      <Route k={k(f, 24, 80)} />
      <Dest kind="instagram" name="INSTAGRAM" sub="the right address this time" o={k(f, 14, 34)} />
      <AdamPhone t={f} />
      <Envelope y={y} read={scan} o={interpolate(f, [86, 98], [0, 1], CL)} scale={interpolate(f, [86, 98], [0.7, 1], { ...CL, easing: Easing.out(Easing.back(1.6)) })} />
      {/* the firewall's read: a beam sweeping across the envelope */}
      {f >= 266 && f < 300 ? <div style={{ position: "absolute", left: AX - 170, top: WALL_Y - 100 + scan * 200, width: 340, height: 4, background: ORANGE, boxShadow: `0 0 20px ${ORANGE}`, opacity: 1 - Math.abs(scan - 0.5) }} /> : null}
      <Note y={QY - 20} side="right" title="ENCRYPTED" sub="sealed, like an envelope" color={GREEN} o={win(f, 110, 180)} />
      <Note y={QY - 20} side="left" title="THE NAME" sub="written on the outside" color="#FFFFFF" o={win(f, 186, 264)} />
      <Note y={WALL_Y - 150} side="right" title="READ" sub="by the firewall" color={ORANGE} o={win(f, 276, 324)} />
      <ChapterTag n="02" title="THE ENVELOPE · SNI" />
      <TitleBeat at={326} a="SNI" b="SERVER NAME" color={ORANGE} source="RAMBERT ET AL. · WWW 2021" />
    </Fade>
  );
};

// 03 · the hang-up: forged resets go both ways and the line goes dead
const Rst: React.FC = () => {
  const f = useCurrentFrame();
  const cut = 100;
  const up = interpolate(f, [cut, cut + 70], [WALL_Y, TOP_Y], { ...CL, easing: Easing.out(Easing.cubic) });
  const down = interpolate(f, [cut, cut + 70], [WALL_Y, QY], { ...CL, easing: Easing.out(Easing.cubic) });
  const dead = k(f, 222, 262);
  const dots = [0, 1, 2, 3, 4, 5].map((i) => {
    const p = ((f + i * 11) % 66) / 66;
    const upward = i % 2 === 0;
    return { y: upward ? QY - 40 - p * (QY - 40 - TOP_Y) : TOP_Y + p * (QY - 40 - TOP_Y), o: f < cut - 6 ? Math.sin(Math.PI * p) : 0 };
  });
  return (
    <Fade len={S.rst[1] - S.rst[0]}>
      <Backdrop />
      <Firewall flash={interpolate(f, [cut - 8, cut, cut + 40], [0, 1, 0.2], CL)} />
      <Route color={dead > 0 ? "rgba(255,77,77,0.6)" : "rgba(127,231,255,0.7)"} dashed={dead > 0.3} o={1 - dead * 0.75} />
      {dots.map((d, i) => (d.o > 0.01 ? <div key={i} style={{ position: "absolute", left: AX - 8, top: d.y - 8, width: 16, height: 16, borderRadius: 8, background: CYAN, opacity: d.o, boxShadow: `0 0 14px ${CYAN}` }} /> : null))}
      <Dest kind="instagram" name="INSTAGRAM" o={1} blocked={k(f, 236, 250)} />
      <Watch color={RED} o={win(f, 40, 112, 10)} />
      <AdamPhone t={f} reset={k(f, 290, 302)} />
      <Pill y={up} text={`RESET · "from Adam"`} color={RED} o={win(f, cut, 214)} />
      <Pill y={down} text={`RESET · "from Instagram"`} color={RED} o={win(f, cut, 214)} />
      <Note y={WALL_Y - 130} side="right" title="ON THE LIST" sub="instagram.com" color={RED} o={win(f, 30, 100)} />
      <Note y={QY} side="left" title="HUNG UP" sub="both sides" color={RED} o={win(f, 226, 286)} />
      <ChapterTag n="03" title="THE HANG-UP · TCP RESET" />
      <TitleBeat at={360} a="TCP" b="RESET" color={RED} source="GFWEB · USENIX SECURITY 2024" />
    </Fade>
  );
};

// 04 · the disguise: a message that looks like pure noise is stopped at its first packet
const NOISE = "x9#qF2@k7&Lm$v4!Zp8%rT1^wB6*";
const Fet: React.FC = () => {
  const f = useCurrentFrame();
  const y = interpolate(f, [40, 200], [QY, WALL_Y], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const stopped = f >= 300;
  const gone = k(f, 322, 346);
  const off = Math.floor(f / 2) % NOISE.length;
  const text = (NOISE + NOISE).slice(off, off + 14);
  return (
    <Fade len={S.fet[1] - S.fet[0]}>
      <Backdrop />
      <Firewall flash={interpolate(f, [300, 306, 340], [0, 1, 0.1], CL)} />
      <Route dashed k={k(f, 10, 60)} />
      <Dest kind="server" name="A SERVER ABROAD" sub="where the app is headed" o={k(f, 6, 26)} />
      <Watch color={stopped ? RED : ORANGE} o={interpolate(f, [196, 210], [0, 1], CL) * (1 - gone)} />
      <AdamPhone t={f} />
      <Pill y={y + gone * 40} text={<span style={{ letterSpacing: 2 }}>{text}</span>} color={stopped ? RED : "#C9D2E3"} o={interpolate(f, [40, 50], [0, 1], CL) * (1 - gone)} scale={1 - gone * 0.4} />
      <Note y={QY - 20} side="right" title="RANDOM NOISE" sub="nothing to read" color="#C9D2E3" o={win(f, 60, 182)} />
      <Note y={WALL_Y - 140} side="right" title="FIRST PACKET" sub="checked at the wall" color={ORANGE} o={win(f, 210, 298)} />
      <Note y={WALL_Y - 140} side="right" title="BLOCKED" sub="it looks like nothing" color={RED} o={win(f, 304, 360)} />
      <ChapterTag n="04" title="THE DISGUISE · FIRST PACKET" />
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
      <Backdrop />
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
