import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { DISPLAY } from "../../theme";
import { slam } from "../worldcup/fx";
import { CL, Fade, TopCaptions } from "../shared/reel";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

// CASE FILE #009 · Where a Fortnite match lives (cinematic cut, Instagram / TikTok), cut to Nabil's voice-over.
// The official launch trailer as full-frame vertical B-roll (public/broll/fortnite/vertical, reframed and enlarged by
// scripts/fortnite/broll_vertical.py; local only, never committed) cut against four Blender shots rendered on the Mac
// mini (public/renders/fortnite): the AWS fleet, the dedicated server, autoscaling and the February 2018 outage.
// The 3D shots are rendered without text; every label is drawn here, large, on the word that names it.
// Voice: two takes (main + re-recorded ending), cleaned and laid out by the voice-over pass -> public/audio/fortnite_vo.wav
// and ./vo.ts (section start frames, word-timed captions showing the intended words).
// Sources: Unreal Engine tech blog "Unreal Engine Improvements for Fortnite: Battle Royale" (2017: one dedicated server,
// 100 players); AWS for Games blog (Fortnite runs nearly entirely on AWS); AWS "Guide to Scaling Global Game Servers"
// (Epic: almost 10x between peak and low peak in a region); Epic, "Postmortem of Service Outage at 3.4M CCU" (Feb 2018:
// six incidents over the weekend, matchmaking database writes queued, updates past 40 seconds, work moved into smaller services).

const p = PALETTES.floodlightBlue;
const CYAN = "#5EE6FF";
const VIOLET = "#8B7CFF";
const RED = "#FF5A4F";

// true once the label-free 3D renders (fortnite_<shot>_nl.mp4) are in public/renders/fortnite
const LABEL_FREE = true;
const B = (n: string) => `broll/fortnite/vertical/${n}.mp4`;
const R = (n: string) => `renders/fortnite/fortnite_${n}${LABEL_FREE ? "_nl" : ""}.mp4`;
// the second batch of 3D shots (rendered without labels from the start): home, europe, night, surge, pullback
const N = (n: string) => `renders/fortnite/fortnite_${n}.mp4`;
// Adam's home shot: the TV screen's corners in the Blender camera (SCREEN x .2112-.7146, y .4422-.6003 from the
// bottom), the source frame the TV wakes, and a still of Adam alone used to lay him back over the TV picture.
// Head: "Lee Perry-Smith" scan by Infinite-Realities, CC BY 3.0 (three.js examples). Europe map: Natural Earth 1:50m.
const TV = { left: 228, top: 767, width: 544, height: 304 };
const HOME_TV_ON = 110;
const HOME_MATTE = "renders/fortnite/fortnite_home_matte.png";

// a cut: source, first source frame, length on the timeline (0 = fill the rest of the section), playback rate
type Cut = [src: string, from: number, len: number, rate?: number];
const SECTIONS: { key: keyof typeof VO_START; cuts: Cut[] }[] = [
  // Adam at home (console wakes on "switch on", TV on "load up Fortnite"), the drop, then the Europe map: Adam and
  // 99 strangers light up, link to one data centre, and the same moment goes out to all of them
  { key: "hook", cuts: [
    [N("home"), 0, 150], [B("v_drive"), 0, 28], [B("v_chase"), 165, 30], [B("v_cyclops"), 42, 30], [B("v_thor"), 90, 27],
    [B("v_ltm"), 0, 35], [N("europe"), 0, 0]] },
  // the dive down to the data centre ("not on Adam's console ... miles away"), then the hall
  { key: "aws", cuts: [[N("europe"), 344, 136], [R("fleet"), 0, 330, 0.7], [B("v_ltm2"), 0, 45], [R("fleet"), 231, 0, 0.7]] },
  { key: "server", cuts: [[R("server"), 0, 300], [B("v_chase"), 241, 29], [B("v_cyclops"), 0, 19], [R("server"), 408, 0]] },
  // the crowd, the city at 4am then Friday night, racks all on (10x, a fortune), racks switching on, the city going to bed
  { key: "scale", cuts: [
    [B("v_chase"), 0, 66], [B("v_cyclops"), 116, 34], [B("v_thor"), 150, 30], [B("v_chase"), 200, 70],
    [N("night"), 0, 182], [R("scale"), 300, 360, 0.83], [R("scale"), 150, 100], [N("night"), 210, 0]] },
  // the Super Bowl flood with six red trouble flashes, then the jammed database and the fix
  { key: "outage", cuts: [[N("surge"), 0, 390], [B("v_thor"), 40, 36], [R("outage"), 236, 428, 0.92], [R("outage"), 630, 0, 0.56]] },
  // feet on the ground, out from Adam's match to the whole hall, back to Adam on his sofa
  { key: "end", cuts: [[B("v_cyclops"), 19, 23], [B("v_chase"), 128, 37], [N("pullback"), 0, 200, 1.5], [N("home"), 140, 0]] },
];
// each section's picture starts 6 frames before its voice; the last one runs to the end of the voice track
const placed = SECTIONS.map((s, i) => {
  const at = i === 0 ? 0 : VO_START[s.key] - 6;
  const end = i + 1 < SECTIONS.length ? VO_START[SECTIONS[i + 1].key] - 6 : VO_END;
  let t = at;
  const cuts = s.cuts.map(([src, from, len, rate = 1], k) => {
    const l = len === 0 || k === s.cuts.length - 1 ? end - t : len;
    const c = { src, from, len: l, rate, at: t };
    t += l;
    return c;
  });
  return { key: s.key, at, len: end - at, cuts };
});
const SEC = Object.fromEntries(placed.map((s) => [s.key, [s.at, s.at + s.len]])) as Record<string, [number, number]>;
const OUTRO: [number, number] = [VO_END, VO_END + 130];
const FOLLOW: [number, number] = [OUTRO[1] - 10, OUTRO[1] + 95];
export const FORTNITE_CINE_FRAMES = FOLLOW[1];

// the frame a word is spoken on (nth time in its section)
const wf = (sec: string, word: string, nth = 0) => {
  const hits = VO_WORDS[sec].filter(([w]) => w.toLowerCase().replace(/[^a-z0-9.]/g, "").replace(/\.$/, "") === word);
  return hits[Math.min(nth, hits.length - 1)][1];
};

const KEYS = new Set("friday fortnite console battle bus 99 europe amazon centre aws server 100 decides 4am quiet queues 10 fortune autoscaling 2018 3.4 million six database lobbies 40 seconds split thousands".split(" "));

// one cut: trailer cuts get a slow push-in; the 3D shots play as rendered, with bloom
// Adam at home: the render, trailer footage on the TV from the moment it wakes, then Adam laid back over the picture
const HomeClip: React.FC<{ from: number; len: number }> = ({ from, len }) => {
  const f = useCurrentFrame();
  const on = interpolate(from + f, [HOME_TV_ON, HOME_TV_ON + 3, HOME_TV_ON + 9], [0, 1.5, 1], CL);
  const z = interpolate(f, [0, len], [1.0, 1.04], CL);
  const v = { width: "100%", height: "100%", objectFit: "cover" } as const;
  const home = staticFile(N("home"));
  const matte = `url(${staticFile(HOME_MATTE)})`;
  return (
    <AbsoluteFill style={{ transform: `scale(${z})` }}>
      <OffthreadVideo src={home} startFrom={from} muted style={v} />
      <div style={{ position: "absolute", ...TV, overflow: "hidden", opacity: Math.min(1, on), filter: `brightness(${Math.max(1, on)})`, boxShadow: "0 0 70px rgba(120,170,255,0.35)" }}>
        <OffthreadVideo src={staticFile(from < 100 ? B("v_thor") : B("v_chase"))} startFrom={from < 100 ? 0 : 20} muted style={v} />
      </div>
      <AbsoluteFill style={{ maskImage: matte, WebkitMaskImage: matte, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}>
        <OffthreadVideo src={home} startFrom={from} muted style={v} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const CutClip: React.FC<{ src: string; from: number; len: number; rate: number }> = ({ src, from, len, rate }) => {
  const f = useCurrentFrame();
  if (src.includes("fortnite_home")) return <HomeClip from={from} len={len} />;
  const broll = src.startsWith("broll/");
  const z = broll ? interpolate(f, [0, len], [1.0, 1.05], CL) : 1.02;
  // camera shake while the database is jammed (outage shot, source frames 300-630), strongest on the alarm pulses
  const sf = from + f * rate;
  const jam = src.includes("outage") && sf > 300 && sf < 630 ? 1 + 1.6 * Math.max(0, 1 - ((sf - 300) % 25) / 8) : 0;
  const sx = jam ? Math.sin(sf * 12.9898) * 5 * jam : 0;
  const sy = jam ? Math.cos(sf * 78.233) * 5 * jam : 0;
  const v = { width: "100%", height: "100%", objectFit: "cover" } as const;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${z})` }}>
      <OffthreadVideo src={staticFile(src)} startFrom={from} playbackRate={rate} muted style={v} />
      {broll ? null : (
        <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.55, filter: "blur(16px) brightness(1.35) saturate(1.25)" }}>
          <OffthreadVideo src={staticFile(src)} startFrom={from} playbackRate={rate} muted style={v} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// a short light flash on the cold-open cuts, and a soft dip into each 3D shot
const CutFx: React.FC<{ flash?: boolean; dip?: boolean }> = ({ flash, dip }) => {
  const f = useCurrentFrame();
  const o = flash ? interpolate(f, [0, 4], [0.55, 0], CL) : dip ? interpolate(f, [0, 10], [0.8, 0], CL) : 0;
  return o > 0 ? <AbsoluteFill style={{ backgroundColor: flash ? "#FFFFFF" : "#04060C", opacity: o, pointerEvents: "none" }} /> : null;
};

// the episode title lands on "where is that match actually happening?"
const Title: React.FC<{ len: number }> = ({ len }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [len - 6, len], [1, 0], CL);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, background: "radial-gradient(ellipse at center, rgba(4,6,12,0.7) 0%, rgba(4,6,12,0.2) 75%)" }}>
      <div style={{ textAlign: "center", ...slam(f, 0, 1.5) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 96, color: "#FFFFFF", lineHeight: 1.02, textShadow: "0 8px 40px rgba(0,0,0,0.7)" }}>WHERE A</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 96, color: "#FFFFFF", lineHeight: 1.02, textShadow: "0 8px 40px rgba(0,0,0,0.7)" }}>FORTNITE MATCH</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 118, color: CYAN, lineHeight: 1.02, textShadow: `0 0 40px ${CYAN}88` }}>LIVES</div>
      </div>
    </AbsoluteFill>
  );
};

// a big label in the lower third, on the word that names it (replaces the small labels that were baked into the renders)
const Callout: React.FC<{ title: string; sub: string; len: number; color?: string }> = ({ title, sub, len, color = CYAN }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 6, len - 8, len], [0, 1, 1, 0], CL);
  const s = interpolate(f, [0, 7], [0.92, 1], CL);
  const bar = interpolate(f, [2, 14], [0, 1], CL);
  return (
    <div style={{ position: "absolute", top: 1230, left: 60, right: 60, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${s})` }}>
      <div style={{ textAlign: "center", padding: "26px 40px 30px", borderRadius: 26, background: "rgba(4,7,16,0.66)", border: `1.5px solid ${color}55`, boxShadow: `0 0 50px ${color}22` }}>
        <div style={{ height: 4, width: 120 * bar, margin: "0 auto 18px", borderRadius: 2, background: color, boxShadow: `0 0 16px ${color}` }} />
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 84, lineHeight: 1.04, color: "#FFFFFF", letterSpacing: 1, textShadow: `0 0 30px ${color}66` }}>{title}</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 38, marginTop: 12, color: "#C9D3E6" }}>{sub}</div>
      </div>
    </div>
  );
};

// each label: first frame, title, subline, last frame, colour
type Label = { at: number; title: string; sub: string; until: number; color?: string };
const L = (at: number, title: string, sub: string, until: number, color = CYAN): Label => ({ at: at - 3, title, sub, until, color });
const CALLOUTS: Label[] = [
  L(wf("hook", "99"), "99 STRANGERS", "scattered across Europe", wf("hook", "where") - 10),
  L(wf("aws", "amazon"), "AMAZON DATA CENTRE", "rows of rented servers", wf("aws", "epic") - 10),
  L(wf("aws", "aws"), "AWS", "runs almost all of Fortnite", wf("aws", "covering") + 30),
  L(wf("server", "100"), "100 PLAYERS · 1 SERVER", "every player's moves, every second", wf("server", "so") - 4),
  L(wf("server", "decides"), "THE SERVER DECIDES", "who took the hit", SEC.server[1] - 2),
  L(wf("scale", "4am"), "4 AM", "the island is quiet", wf("scale", "friday") - 8),
  L(wf("scale", "friday"), "FRIDAY NIGHT", "the queues stretch out", wf("scale", "epic") - 6),
  L(wf("scale", "10"), "NEARLY 10× THE SERVERS", "busiest hours vs quietest, in one region", wf("scale", "instead") - 8),
  L(wf("scale", "autoscaling"), "AUTOSCALING", "servers on as queues build, off at bedtime", SEC.scale[1] - 2),
  L(wf("outage", "3.4"), "3.4 MILLION PLAYERS", "Super Bowl weekend, February 2018", wf("outage", "six") - 6),
  L(wf("outage", "six"), "TROUBLE 6 TIMES", "in one weekend", wf("outage", "matches") - 4),
  L(wf("outage", "database"), "MATCHMAKING DATABASE", "sorts players into lobbies", wf("outage", "40") - 8, RED),
  L(wf("outage", "40"), "40+ SECONDS", "for a single update", wf("outage", "afterwards") - 6, RED),
  L(wf("outage", "split"), "THE FIX", "split into smaller pieces", SEC.outage[1] - 2),
];

const Finish: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 52%, rgba(0,0,0,0) 55%, rgba(2,3,8,0.5) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,5,12,0.6) 0%, rgba(3,5,12,0) 26%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "overlay", pointerEvents: "none" }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </>
  );
};

const TITLE_AT = wf("hook", "where") - 2;
const SFX: [string, number, number][] = [
  ["boom", TITLE_AT, 0.3],
  ["whoosh", SEC.aws[0] - 4, 0.2],
  ["whoosh", SEC.server[0] - 4, 0.2],
  ["whoosh", SEC.scale[0] - 4, 0.18],
  ["glitch", SEC.outage[0] + 300, 0.22], // first red trouble flash in the surge
  ["glitch", SEC.outage[0] + 390 + 36 + 70, 0.26], // the database jams (outage source frame 300)
  ["denied", wf("outage", "40") - 2, 0.26],
  ["whoosh", SEC.end[0] - 4, 0.2],
];

export const FortniteCinematic: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#04060C" }}>
      {placed.map((s) =>
        s.cuts.map((c, i) => (
          <Sequence key={`${s.key}${i}`} name={`${s.key} ${c.src.split("/").pop()}`} from={c.at} durationInFrames={c.len} premountFor={30}>
            <CutClip src={c.src} from={c.from} len={c.len} rate={c.rate} />
            <CutFx flash={s.key === "hook" && i > 0 && i < 5} dip={c.src.startsWith("renders/") && (i === 0 || !s.cuts[i - 1].src.startsWith("renders/"))} />
          </Sequence>
        )),
      )}
      <Sequence name="title" from={TITLE_AT} durationInFrames={SEC.hook[1] - TITLE_AT}>
        <Title len={SEC.hook[1] - TITLE_AT} />
      </Sequence>
      <Finish />
      {CALLOUTS.map((c, i) => (
        <Sequence key={`co${i}`} name={`label ${c.title}`} from={c.at} durationInFrames={Math.max(20, c.until - c.at)}>
          <Callout title={c.title} sub={c.sub} len={Math.max(20, c.until - c.at)} color={c.color} />
        </Sequence>
      ))}
      <Sequence name="outro" from={OUTRO[0]} durationInFrames={OUTRO[1] - OUTRO[0]}>
        <Fade len={OUTRO[1] - OUTRO[0]}>
          <CaseClosed
            accent={CYAN}
            label="CASE FILE #009"
            next={
              <>
                Follow for <span style={{ color: VIOLET }}>the next case file</span>
              </>
            }
            disclaimer="Not affiliated with or endorsed by Epic Games or Amazon. Fortnite is a trademark of Epic Games, Inc. Trailer footage: Fortnite official launch trailer, Epic Games. Marvel characters belong to Marvel. AWS is a trademark of Amazon.com, Inc. Head scan: Lee Perry-Smith by Infinite-Realities (CC BY 3.0). Map data: Natural Earth."
          />
        </Fade>
      </Sequence>
      <Sequence name="follow" from={FOLLOW[0]} durationInFrames={FOLLOW[1] - FOLLOW[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <TopCaptions chunks={VO_CHUNKS} keys={KEYS} top={200} accent={CYAN} plate />
      <Hud caseNo="009" topic="WHERE A FORTNITE MATCH LIVES" accent={CYAN} />
      <Audio name="Voice" src={staticFile("audio/fortnite_vo.wav")} />
      {SFX.map(([name, from, vol], i) => (
        <Sequence key={i} from={Math.max(0, from)} durationInFrames={90}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      <Audio
        name="Music bed"
        loop
        src={staticFile("audio/music.wav")}
        volume={(fr) => interpolate(fr, [0, 6, 14, VO_END - 10, VO_END + 20, FORTNITE_CINE_FRAMES - 45, FORTNITE_CINE_FRAMES], [0, 0.26, 0.12, 0.12, 0.3, 0.3, 0], CL)}
      />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
