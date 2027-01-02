import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { BRAND } from "../../brand";
import { Sfx } from "../../components/EpisodeShell";
import { DISCLAIMER } from "../terraform-blend/trailerData";
import { TerraformMark } from "../terraform-blend/look";
import { COL, CamKey, Floor, Rig } from "../terraform-blend/world3d";
import { Captions, EffectDefs, Finish, FocusWords, Impact, Lights, MONO, MoodContext, MoodKey, PLEX, Title, V3, Word, ease, impactState, moodAt, popIn, worldFilter } from "./kit";
import { useAdam } from "../../characters/adam/Adam";
import { Stage } from "./Actor";

// What every lesson from clip 2 on shares: the 3D world with its stations, titles, captions, end card and sound.

export type Hit = [number, string, number, number?]; // frame, sound in public/audio, volume, how long it rings
export type Lesson = {
  words: Word[];
  score: string;
  stations: [React.FC, number, number][]; // what stands there, and the frames it is on set
  keys: CamKey[];
  focus: [number, V3][]; // where the spotlight hangs
  moods: MoodKey[];
  impacts: Impact[];
  titles: { tag: string; lines: string[]; from: number; to: number }[];
  hits: Hit[];
  end: number; // the end card comes up
  next: string[];
};
// a camera key next to a station at x
export const cam = (x: number, f: number, p: V3, t: V3, fov = 34, roll = 0): CamKey => [f, x + p[0], p[1], p[2], x + t[0], t[1], t[2], fov, roll];

const World: React.FC<{ show: Lesson }> = ({ show }) => {
  const f = useCurrentFrame();
  const mood = moodAt(f, show.moods);
  const { sx, sy, split } = impactState(f, show.impacts);
  const model = useAdam();
  if (!model) return null;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(1.02)`, filter: worldFilter(f, show.keys, split) }}>
      <ThreeCanvas width={1080} height={1920} flat shadows>
        <Lights mood={mood} at={show.focus.filter((k) => k[0] <= f).pop()![1]} />
        <Rig keys={show.keys} shake={[sx, sy]} keyI={mood.key} rimI={mood.rim} handheld={0.8} />
        <Floor tint={mood.floor} />
        <Stage model={model} mood={mood}>
          {show.stations.map(([S, a, b], i) => (f >= a && f < b ? <S key={i} /> : null))}
        </Stage>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ from: number; next: string[] }> = ({ from, next }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const a = from + 2, size = Math.min(112, 1500 / Math.max(...next.map((l) => l.length)));
  return (
    <AbsoluteFill style={{ background: "#0B1626", clipPath: `inset(${(1 - ease(f, from, from + 14)) * 100}% 0 0 0)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(40,78,128,0.95) 0%, rgba(11,22,38,1) 62%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center" }}>
        <TerraformMark size={170} f={f} at={a + 6} />
      </div>
      <FocusWords lines={["Terraform Deep Dive"]} at={a + 14} size={64} lh={80} color={COL.cream} align="center" style={{ position: "absolute", left: 0, right: 0, top: 540 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 716, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 8, color: COL.hot, opacity: ease(f, a + 20, a + 30) }}>NEXT CLIP</div>
      <FocusWords lines={next} at={a + 24} size={size} lh={124} color={COL.cream} align="center" style={{ position: "absolute", left: 0, right: 0, top: 780 }} />
      <div style={{ position: "absolute", left: 540 - 220 * ease(f, a + 34, a + 48), width: 440 * ease(f, a + 34, a + 48), top: 1062, height: 10, background: COL.red }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1150, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "24px 52px", background: COL.cream, color: COL.navy, fontFamily: PLEX, fontWeight: 700, fontSize: 60, transform: `scale(${popIn(f, a + 52, 12)})`, boxShadow: `10px 10px 0 ${COL.red}` }}>Follow @{BRAND.socialHandle}</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 1610, textAlign: "center", fontFamily: PLEX, fontSize: 25, lineHeight: 1.45, color: COL.cream, opacity: 0.65 }}>{DISCLAIMER.replace("by HashiCorp.", "by HashiCorp or AWS.")}</div>
    </AbsoluteFill>
  );
};

export const Show: React.FC<{ show: Lesson }> = ({ show }) => {
  const f = useCurrentFrame();
  return (
    <MoodContext.Provider value={show.moods}>
      <AbsoluteFill style={{ background: COL.cream }}>
        <EffectDefs />
        {f < show.end + 16 && <World show={show} />}
        {show.titles.map((t) => <Title key={t.from} {...t} />)}
        <EndCard from={show.end} next={show.next} />
        <Captions words={show.words} />
        <Finish flash={impactState(f, show.impacts).flash} />
        <Audio name="Score" src={staticFile(`audio/${show.score}`)} volume={0.5} />
        {show.hits.map(([at, src, volume, dur = 26], i) => <Sfx key={i} at={at} src={src} volume={volume} dur={dur} />)}
      </AbsoluteFill>
    </MoodContext.Provider>
  );
};
// one shot: arrive ten frames after the scene starts, drift slowly until the next one
export const shot = (x: number, a: number, b: number, p: V3, q: V3, t: V3, fov = 34, t2: V3 = t): CamKey[] => [cam(x, a + 10, p, t, fov), cam(x, b, q, t2, fov)];
