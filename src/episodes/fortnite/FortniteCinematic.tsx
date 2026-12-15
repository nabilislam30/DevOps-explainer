// TODO (do in the voice-over pass, agreed with the user):
// 1. Captions: add a soft dark backing so they stay readable over bright trailer footage.
// 2. 3D labels: re-render the four Blender shots (fortnite_modes.py on the Mac) with labels
//    ~2.5x larger and kept clear of the caption band; about 4.5 h of GPU time.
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
import { chunkScript, CL, Fade, TopCaptions } from "../shared/reel";

// CASE FILE #009 · Where a Fortnite match lives (cinematic cut, Instagram / TikTok).
// The official launch trailer as full-frame vertical B-roll (public/broll/fortnite/vertical, reframed and enlarged by
// scripts/fortnite/broll_vertical.py; local only, never committed) cut against four Blender shots rendered on the Mac
// mini (public/renders/fortnite): the dedicated server, the AWS fleet, autoscaling and the February 2018 outage.
// Sources: Unreal Engine tech blog "Unreal Engine Improvements for Fortnite: Battle Royale" (2017: one dedicated server,
// 100 players); AWS for Games blog (Fortnite runs nearly entirely on AWS); AWS "Guide to Scaling Global Game Servers"
// (Epic: almost 10x between peak and low peak in a region); Epic, "Postmortem of Service Outage at 3.4M CCU" (Feb 2018).

const p = PALETTES.floodlightBlue;
const CYAN = "#5EE6FF";
const VIOLET = "#8B7CFF";

type Cut = [src: string, from: number, len: number];
const B = (n: string) => `broll/fortnite/vertical/${n}.mp4`;
const R = (n: string) => `renders/fortnite/fortnite_${n}.mp4`;

// each section is a run of cuts (source, first source frame, length); sections play back to back
const SECTIONS: { key: string; cuts: Cut[] }[] = [
  { key: "open", cuts: [[B("v_thor"), 0, 27], [B("v_chase"), 165, 30], [B("v_cyclops"), 42, 30], [B("v_thor"), 90, 27], [B("v_thor"), 120, 36]] },
  { key: "hook", cuts: [[B("v_chase"), 0, 126], [B("v_ltm"), 0, 43], [B("v_cyclops"), 74, 76], [B("v_drive"), 0, 28], [B("v_chase"), 215, 55], [B("v_ltm2"), 0, 51], [B("v_thor"), 0, 34], [B("v_chase"), 164, 52], [B("v_cyclops"), 19, 23], [B("v_chase"), 128, 40]] },
  { key: "server", cuts: [[R("server"), 0, 540], [B("v_chase"), 59, 68], [B("v_cyclops"), 0, 19], [R("server"), 540, 60]] },
  { key: "aws", cuts: [[R("fleet"), 0, 300], [B("v_thor"), 90, 30]] },
  { key: "scale", cuts: [[R("scale"), 0, 460], [B("v_ltm2"), 0, 51], [B("v_thor"), 120, 30], [B("v_cyclops"), 109, 34], [R("scale"), 460, 290]] },
  { key: "outage", cuts: [[R("outage"), 0, 600], [B("v_chase"), 241, 29], [R("outage"), 600, 150]] },
  { key: "end", cuts: [[B("v_thor"), 120, 60], [B("v_chase"), 164, 52], [B("v_cyclops"), 42, 31], [B("v_thor"), 0, 34], [B("v_drive"), 0, 28], [B("v_chase"), 0, 60], [B("v_ltm"), 0, 43]] },
];
const placed: { key: string; at: number; len: number; cuts: { src: string; from: number; len: number; at: number }[] }[] = [];
{
  let t = 0;
  for (const s of SECTIONS) {
    const start = t;
    const cuts = s.cuts.map(([src, from, len]) => {
      const c = { src, from, len, at: t };
      t += len;
      return c;
    });
    placed.push({ key: s.key, at: start, len: t - start, cuts });
  }
}
const SEC = Object.fromEntries(placed.map((s) => [s.key, [s.at, s.at + s.len]])) as Record<string, [number, number]>;
const SHOTS_END = SEC.end[1];
const OUTRO: [number, number] = [SHOTS_END, SHOTS_END + 130];
const FOLLOW: [number, number] = [OUTRO[1] - 10, OUTRO[1] + 95];
export const FORTNITE_CINE_FRAMES = FOLLOW[1];

const S = {
  hook: [SEC.hook[0] + 6, SEC.hook[1] - 4],
  server: [SEC.server[0] + 6, SEC.server[1] - 4],
  aws: [SEC.aws[0] + 6, SEC.aws[1] - 4],
  scale: [SEC.scale[0] + 6, SEC.scale[1] - 4],
  outage: [SEC.outage[0] + 6, SEC.outage[1] - 4],
  end: [SEC.end[0] + 6, SEC.end[1] - 4],
} as const;

const SCRIPT: [keyof typeof S, string][] = [
  ["hook", "It's Friday night. Adam hits play on Fortnite, and a minute later he's jumping out of the Battle Bus with 99 other players. They're spread all over Europe, yet every player sees exactly what everyone else sees, at the same moment. To pull that off, the match has to live somewhere."],
  ["server", "It isn't on Adam's console. It runs on a dedicated server, a computer sitting in a data centre. Every player's game sends it what they're doing, many times a second. The server works out what really happened and sends the result back to all hundred players. If two people fire at once, the server decides who got hit."],
  ["aws", "Those servers are rented from Amazon. Epic runs almost all of Fortnite on AWS, Amazon's cloud, including the website and the databases behind it."],
  ["scale", "The hard part is that every match needs its own server, and the number of players keeps changing. At 4am it's quiet. On a Friday night, it's packed. Epic has said the busiest hours in a region need almost ten times as many servers as the quietest. Keeping all of them running around the clock would waste a fortune. So when queues start to build, more servers start up, and when people log off, they shut down again. That's autoscaling."],
  ["outage", "It doesn't always work. On Super Bowl weekend in February 2018, a record 3.4 million people were playing at once. Over that weekend, the game ran into trouble six times. The weak spot was the database behind matchmaking, the system that puts players into games. It got so overloaded that a single update took over forty seconds. Epic published a full breakdown of what went wrong. Then it split that one big system into smaller pieces, so one part failing wouldn't drag the rest down."],
  ["end", "So when Adam drops in tonight, his match is one of thousands, running on servers that only exist because people like him are online."],
];
const KEYS = new Set("friday bus 100 dedicated server console decides aws cloud autoscaling queuing ten 4am packed 2018 3.4 million six database matchmaking forty seconds smaller thousands online".split(" "));
const CHUNKS = chunkScript(S, SCRIPT, 5);

// one cut: trailer cuts get a slow push-in; the 3D shots play as rendered
const CutClip: React.FC<{ src: string; from: number; len: number }> = ({ src, from, len }) => {
  const f = useCurrentFrame();
  const broll = src.startsWith("broll/");
  const z = broll ? interpolate(f, [0, len], [1.0, 1.05], CL) : 1.02;
  // camera shake while the database is jammed (outage shot, source frames 300-630), strongest on the alarm pulses
  const sf = from + f;
  const jam = src.includes("outage") && sf > 300 && sf < 630 ? 1 + 1.6 * Math.max(0, 1 - ((sf - 300) % 25) / 8) : 0;
  const sx = jam ? Math.sin(sf * 12.9898) * 5 * jam : 0;
  const sy = jam ? Math.cos(sf * 78.233) * 5 * jam : 0;
  const v = { width: "100%", height: "100%", objectFit: "cover" } as const;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${z})` }}>
      <OffthreadVideo src={staticFile(src)} startFrom={from} muted style={v} />
      {broll ? null : (
        // bloom: a blurred, brightened copy of the 3D shot added on top, so every light glows
        <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.55, filter: "blur(16px) brightness(1.35) saturate(1.25)" }}>
          <OffthreadVideo src={staticFile(src)} startFrom={from} muted style={v} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// a short light flash on the cold-open cuts, and a soft dip into each 3D shot
const CutFx: React.FC<{ len: number; flash?: boolean; dip?: boolean }> = ({ len, flash, dip }) => {
  const f = useCurrentFrame();
  const o = flash ? interpolate(f, [0, 4], [0.55, 0], CL) : dip ? interpolate(f, [0, 10], [0.8, 0], CL) : 0;
  return o > 0 ? <AbsoluteFill style={{ backgroundColor: flash ? "#FFFFFF" : "#04060C", opacity: o, pointerEvents: "none" }} /> : null;
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  return f >= 0 ? (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: "radial-gradient(ellipse at center, rgba(4,6,12,0.55) 0%, rgba(4,6,12,0.1) 70%)" }}>
      <div style={{ textAlign: "center", ...slam(f, 0, 1.5) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 96, color: "#FFFFFF", lineHeight: 1.02, textShadow: "0 8px 40px rgba(0,0,0,0.7)" }}>WHERE A</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 96, color: "#FFFFFF", lineHeight: 1.02, textShadow: "0 8px 40px rgba(0,0,0,0.7)" }}>FORTNITE MATCH</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 118, color: CYAN, lineHeight: 1.02, textShadow: `0 0 40px ${CYAN}88` }}>LIVES</div>
      </div>
    </AbsoluteFill>
  ) : null;
};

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

const SFX: [string, number, number][] = [
  ["boom", SEC.open[1] - 36, 0.35],
  ["whoosh", SEC.server[0] - 4, 0.22],
  ["whoosh", SEC.aws[0] - 4, 0.2],
  ["whoosh", SEC.scale[0] - 4, 0.2],
  ["glitch", SEC.outage[0] + 300, 0.3],
  ["denied", SEC.outage[0] + 390, 0.32],
  ["whoosh", SEC.end[0] - 4, 0.22],
];

export const FortniteCinematic: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#04060C" }}>
      {placed.map((s) =>
        s.cuts.map((c, i) => (
          <Sequence key={`${s.key}${i}`} name={`${s.key} ${c.src.split("/").pop()}`} from={c.at} durationInFrames={c.len} premountFor={30}>
            <CutClip src={c.src} from={c.from} len={c.len} />
            <CutFx len={c.len} flash={s.key === "open" && i > 0} dip={c.src.startsWith("renders/") && (i === 0 || !s.cuts[i - 1].src.startsWith("renders/"))} />
          </Sequence>
        )),
      )}
      <Sequence name="title" from={SEC.open[1] - 36} durationInFrames={36}>
        <Title />
      </Sequence>
      <Finish />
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
            disclaimer="Not affiliated with or endorsed by Epic Games or Amazon. Fortnite is a trademark of Epic Games, Inc. Trailer footage: Fortnite official launch trailer, Epic Games. Marvel characters belong to Marvel. AWS is a trademark of Amazon.com, Inc."
          />
        </Fade>
      </Sequence>
      <Sequence name="follow" from={FOLLOW[0]} durationInFrames={FOLLOW[1] - FOLLOW[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <TopCaptions chunks={CHUNKS} keys={KEYS} top={200} accent={CYAN} />
      <Hud caseNo="009" topic="WHERE A FORTNITE MATCH LIVES" accent={CYAN} />
      {SFX.map(([name, from, vol], i) => (
        <Sequence key={i} from={Math.max(0, from)} durationInFrames={90}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, FORTNITE_CINE_FRAMES - 45, FORTNITE_CINE_FRAMES], [0, 0.3, 0.3, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
