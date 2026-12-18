import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CaseClosed } from "../../components/CaseClosed";
import { FollowCard } from "../../components/FollowCard";
import { Hud } from "../../components/Hud";
import { BRAND } from "../../brand";
import { PaletteContext, PALETTES } from "../../palettes";
import { CL, Fade, TopCaptions } from "../shared/reel";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

// CASE FILE #010 · The Great Firewall, cinematic cut.
// Seven Blender shots (Cycles, rendered on the Mac mini): Adam's phone on the Bund, the wall on the night-side globe,
// then the line world for DNS injection, SNI, forged TCP resets and fully encrypted traffic, and the title.
// Voice: the user's conversational re-record (17 Dec 2026), cleaned by the voice-over pass in scripts/fortnite_vo
// (silences, breaths and mouth noise cut, polished, -16 LUFS) -> public/audio/china_vo.wav and ./vo.ts.
// Captions follow the recording word for word; mis-hearings and slips show the intended word (SNI, 2023, firewall).
//
// Sources for what the voice-over says:
// - DNS injection, a forged answer that beats the real one: GFWatch (Hoang et al., USENIX Security 2021).
// - SNI sent in plain text when a TLS connection is set up, and read by the firewall: GFWeb (Hoang et al., USENIX
//   Security 2024; a censored SNI gets RST/ACKs injected to both client and server).
// - Forged TCP resets, documented at the University of Cambridge in 2006: Clayton, Murdoch & Watson, "Ignoring the
//   Great Firewall of China" (PET 2006).
// - Fully encrypted traffic flagged from its first data, 2023: Wu et al., "How the Great Firewall of China Detects and
//   Blocks Fully Encrypted Traffic" (USENIX Security 2023).
// - Instagram blocked in mainland China since September 2014: CNN Money (29 Sep 2014); Engadget (28 Sep 2014).

const p = PALETTES.floodlightBlue;
const RED = "#FF4D4D";
const VIOLET = "#B8A6F0";
const DISSOLVE = 10;

// the frame a word is spoken on (nth time in its section)
const wf = (sec: keyof typeof VO_WORDS, word: string, nth = 0) => {
  const hits = VO_WORDS[sec].filter(([w]) => w.toLowerCase().replace(/[^a-z0-9.']/g, "").replace(/\.$/, "") === word);
  return hits[Math.min(nth, hits.length - 1)][1];
};

// a cut: Blender shot, source frames [from, to), and the timeline frame it hands over on (omitted: end of section).
// Each cut plays its source range stretched or squeezed to fit, so the picture lands on the words.
type Cut = [shot: string, from: number, to: number, until?: number];
const SECTIONS: { key: keyof typeof VO_START; cuts: Cut[] }[] = [
  // phone up on the Bund, Instagram opening, then the endless spinner
  { key: "hook", cuts: [["china_hook", 0, 175]] },
  { key: "spin", cuts: [["china_hook", 175, 300]] },
  // the night-side globe as China's wall lights up
  { key: "wall", cuts: [["china_wall", 0, 240]] },
  // the phone and its question, Instagram opening, the question crossing the border, the fake answer fired back
  { key: "dns", cuts: [
    ["china_dns", 0, 80, wf("dns", "when") - 2],
    ["china_hook", 150, 210, wf("dns", "his", 1) - 2],
    ["china_dns", 80, 196, wf("dns", "send")],
    ["china_dns", 196, 330]] },
  // the envelope with instagram.com on the front, then the firewall reading the name
  { key: "sni", cuts: [
    ["china_sni", 0, 60, wf("sni", "even") - 2],
    ["china_sni", 60, 240, wf("sni", "firewall") - 4],
    ["china_sni", 240, 330, wf("sni", "connect")],
    ["china_sni", 330, 440]] },
  // fake packets, then "connection reset" on the phone
  { key: "rst", cuts: [["china_rst", 0, 170, wf("rst", "forcing") + 8], ["china_rst", 170, 400]] },
  // the disguised packet, caught on its first message
  { key: "fet", cuts: [["china_fet", 0, 212, wf("fet", "identify")], ["china_fet", 212, 380]] },
  // the recap walks back through each trick, then the line world rolls into the title
  { key: "recap", cuts: [
    ["china_hook", 200, 290, wf("recap", "his") - 4],
    ["china_dns", 190, 270, wf("recap", "or") - 2],
    ["china_sni", 270, 370, wf("recap", "or", 1) - 2],
    ["china_rst", 140, 320, wf("recap", "and") - 2],
    ["china_end", 0, 150]] },
  // the baked title lands on "Great Firewall"
  { key: "end", cuts: [["china_end", 150, 268, wf("end", "great")], ["china_end", 268, 420]] },
];

// each section's picture starts 6 frames before its voice; the last one runs to the end of the voice track
const placed = SECTIONS.map((s, i) => {
  const at = i === 0 ? 0 : VO_START[s.key] - 6;
  const end = i + 1 < SECTIONS.length ? VO_START[SECTIONS[i + 1].key] - 6 : VO_END;
  let t = at;
  const cuts = s.cuts.map(([shot, from, to, until], k) => {
    const e = k === s.cuts.length - 1 || until === undefined ? end : until;
    const c = { shot, from, len: e - t, rate: (to - from) / (e - t), at: t };
    t = e;
    return c;
  });
  return { key: s.key, at, len: end - at, cuts };
});
const CUTS = placed.flatMap((s) => s.cuts);
const OUTRO: [number, number] = [VO_END, VO_END + 130];
const FOLLOW: [number, number] = [OUTRO[1] - 10, OUTRO[1] + 95];
export const CHINA_CINE_FRAMES = FOLLOW[1];

const KEYS = new Set("adam shanghai instagram firewall china four dns injection phone book fake address sni encrypted name tcp reset packets 2006 cambridge 2023 identify broken 2014 sophisticated".split(" "));

// one cut; a new shot dissolves in over the tail of the one before, a continuing shot just carries on
const Clip: React.FC<{ shot: string; from: number; rate: number; fade: boolean }> = ({ shot, from, rate, fade }) => {
  const f = useCurrentFrame();
  const o = fade ? interpolate(f, [0, DISSOLVE], [0, 1], CL) : 1;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <OffthreadVideo src={staticFile(`renders/china/${shot}.mp4`)} startFrom={from} playbackRate={rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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

const SEC = Object.fromEntries(placed.map((s) => [s.key, s.at])) as Record<string, number>;
const SFX: [string, number, number][] = [
  ["whoosh", SEC.wall - 4, 0.22],
  ["whoosh", SEC.dns - 4, 0.22],
  ["glitch", wf("dns", "send"), 0.3], // the fake answer fires from the border
  ["whoosh", SEC.sni - 4, 0.2],
  ["lock", wf("sni", "read"), 0.32], // the firewall reads the name
  ["whoosh", SEC.rst - 4, 0.2],
  ["denied", wf("rst", "forcing") + 8, 0.35], // connection reset
  ["whoosh", SEC.fet - 4, 0.2],
  ["lock", wf("fet", "identify"), 0.32], // first data caught
  ["whoosh", SEC.recap - 4, 0.18],
  ["riser", wf("end", "great") - 70, 0.25],
  ["boom", wf("end", "great"), 0.35], // the title
];

export const ChinaCinematic: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={p}>
    <AbsoluteFill style={{ backgroundColor: "#04060C" }}>
      {CUTS.map((c, i) => {
        const fade = i > 0 && CUTS[i - 1].shot !== c.shot;
        const from = fade ? c.at - DISSOLVE : c.at;
        return (
          <Sequence key={i} name={`${c.shot} ${c.from}`} from={from} durationInFrames={c.len + (fade ? DISSOLVE : 0)} premountFor={30}>
            <Clip shot={c.shot} from={Math.max(0, Math.round(c.from - (fade ? DISSOLVE * c.rate : 0)))} rate={c.rate} fade={fade} />
          </Sequence>
        );
      })}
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
      <TopCaptions chunks={VO_CHUNKS} keys={KEYS} top={200} accent={RED} plate />
      <Hud caseNo="010" topic="THE GREAT FIREWALL" accent={RED} />
      <Audio name="Voice" src={staticFile("audio/china_vo.wav")} />
      {SFX.map(([name, from, vol], i) => (
        <Sequence key={i} from={Math.max(0, from)} durationInFrames={90}>
          <Audio src={staticFile(`audio/${name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        loop
        volume={(fr) => interpolate(fr, [0, 6, 14, VO_END - 10, VO_END + 20, CHINA_CINE_FRAMES - 45, CHINA_CINE_FRAMES], [0, 0.26, 0.12, 0.12, 0.3, 0.3, 0], CL)}
      />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
