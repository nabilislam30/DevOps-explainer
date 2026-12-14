import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { chunkScript, CL, Fade, TopCaptions } from "../shared/reel";

// CASE FILE #010 · The Great Firewall, cinematic cut.
// Seven Blender shots (Cycles, rendered on the Mac mini): the hook in a Shanghai hotel room, the wall on the
// night-side globe, then the line world for DNS injection, SNI, forged TCP resets and fully encrypted traffic,
// and the recap with the title. Shots cross-dissolve over OV frames; captions are the script word for word.
// Sources: GFWatch (USENIX Security 2021); Hoang et al., GFWeb (USENIX Security 2024: a censored SNI gets
// RST/ACKs injected to both client and server); Clayton, Murdoch & Watson (PET 2006); Wu et al., "How the Great
// Firewall of China Detects and Blocks Fully Encrypted Traffic" (USENIX Security 2023).

const p = PALETTES.floodlightBlue;
const RED = "#FF4D4D";
const VIOLET = "#B8A6F0";
const OV = 10;

// shot clips in order, with their lengths in frames
const SHOTS: [string, number][] = [
  ["china_hook", 300],
  ["china_wall", 240],
  ["china_dns", 600],
  ["china_sni", 480],
  ["china_rst", 450],
  ["china_fet", 480],
  ["china_end", 420],
];
const STARTS = SHOTS.reduce<number[]>((acc, [, len], i) => [...acc, i === 0 ? 0 : acc[i - 1] + SHOTS[i - 1][1] - OV], []);
const at = (shot: number, f: number) => STARTS[shot] + f;
const SHOTS_END = STARTS[6] + SHOTS[6][1];
const OUTRO: [number, number] = [SHOTS_END - OV, SHOTS_END - OV + 130];
const FOLLOW: [number, number] = [OUTRO[1] - OV, OUTRO[1] - OV + 105];
export const CHINA_CINE_FRAMES = FOLLOW[1];

// caption windows (absolute frames), matched to what each shot shows
const S = {
  hook: [at(0, 10), at(0, 170)],
  spin: [at(0, 175), at(0, 296)],
  wall: [at(1, 6), at(1, 232)],
  dns: [at(2, 10), at(2, 590)],
  sni: [at(3, 10), at(3, 470)],
  rst: [at(4, 10), at(4, 440)],
  fet: [at(5, 10), at(5, 470)],
  recap: [at(6, 10), at(6, 262)],
  end: [at(6, 272), at(6, 410)],
} as const;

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

// a shot: fades in over the previous one's tail (except the first), plays straight through
const Shot: React.FC<{ name: string; len: number; first?: boolean }> = ({ name, len, first }) => {
  const f = useCurrentFrame();
  const o = first ? 1 : interpolate(f, [0, OV], [0, 1], CL);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <OffthreadVideo src={staticFile(`renders/china/${name}.mp4`)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </AbsoluteFill>
  );
};

// a gentle vignette and very fine grain, the same over every shot so they sit together
const Finish: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 52%, rgba(0,0,0,0) 55%, rgba(2,3,8,0.55) 100%)", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,5,12,0.55) 0%, rgba(3,5,12,0) 24%)", pointerEvents: "none" }} />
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
  ["whoosh", at(1, -4), 0.22],
  ["whoosh", at(2, -4), 0.22],
  ["glitch", at(2, 196), 0.3], // the fake answer fires from the border
  ["whoosh", at(3, -4), 0.2],
  ["lock", at(3, 298), 0.32], // the firewall reads the name
  ["whoosh", at(4, -4), 0.2],
  ["denied", at(4, 170), 0.35], // connection reset
  ["whoosh", at(5, -4), 0.2],
  ["lock", at(5, 212), 0.32], // first packet caught
  ["whoosh", at(6, -4), 0.2],
  ["riser", at(6, 200), 0.25],
  ["boom", at(6, 268), 0.35], // the title
];

export const ChinaCinematic: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#04060C" }}>
      {SHOTS.map(([name, len], i) => (
        <Sequence key={name} name={name} from={STARTS[i]} durationInFrames={len} premountFor={30}>
          <Shot name={name} len={len} first={i === 0} />
        </Sequence>
      ))}
      <Finish />
      <Sequence name="outro" from={OUTRO[0]} durationInFrames={OUTRO[1] - OUTRO[0]}>
        <Fade len={OUTRO[1] - OUTRO[0]}>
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
      </Sequence>
      <Sequence name="follow" from={FOLLOW[0]} durationInFrames={FOLLOW[1] - FOLLOW[0]}>
        <FollowCard handle={handle} />
      </Sequence>
      <TopCaptions chunks={CHUNKS} keys={KEYS} top={200} accent={RED} />
      <Hud caseNo="010" topic="THE GREAT FIREWALL" accent={RED} />
      {SFX.map(([name, from, vol], i) => (
        <Sequence key={i} from={Math.max(0, from)} durationInFrames={90}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 6, CHINA_CINE_FRAMES - 45, CHINA_CINE_FRAMES], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
