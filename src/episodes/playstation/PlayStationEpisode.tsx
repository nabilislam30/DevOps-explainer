import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { Background } from "../../components/Background";
import { Hud } from "../../components/Hud";
import { FollowCard } from "../../components/FollowCard";
import { BRAND, FOLLOW_TRANSITION } from "../../brand";

import { PaletteContext, PaletteName, PALETTES } from "../../palettes";
import { BeforeScene } from "./scenes/BeforeScene";
import { ContainersScene } from "./scenes/ContainersScene";
import { HookScene } from "./scenes/HookScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { PS5Scene } from "./scenes/PS5Scene";
import { ResultsScene } from "./scenes/ResultsScene";
import { ScaleScene } from "./scenes/ScaleScene";
import { CUE, PS_FRAMES, SCENE_START, sceneLength, TRANSITION, VO_FRAMES, VO_START } from "./timing";

// CASE FILE #001 — "How does PlayStation Network cope?"
// Source: AWS case study (Sony Interactive Entertainment) + Sony's 123M MAU (Dec 2023).
// Timed to the recorded voiceover: see timing.ts. `handle` picks the end-card handle
// (LinkedIn uses BRAND.handle, Instagram and TikTok use BRAND.socialHandle).
export const PlayStationEpisode: React.FC<{ palette: PaletteName; handle?: string }> = ({ palette, handle = BRAND.handle }) => {
  const p = PALETTES[palette] ?? PALETTES.midnight;
  return (
    <PaletteContext.Provider value={p}>
    <AbsoluteFill>
      <Background />

      <TransitionSeries>
        <TransitionSeries.Sequence name="Hook" durationInFrames={sceneLength("hook")}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Scale" durationInFrames={sceneLength("scale")}>
          <ScaleScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Before" durationInFrames={sceneLength("before")}>
          <BeforeScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="Containers" durationInFrames={sceneLength("containers")}>
          <ContainersScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="PS5" durationInFrames={sceneLength("ps5")}>
          <PS5Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Results" durationInFrames={sceneLength("results")}>
          <ResultsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Lesson" durationInFrames={sceneLength("lesson")}>
          <LessonScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={sceneLength("outro")}>
          <OutroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
        <TransitionSeries.Sequence name="Follow" durationInFrames={sceneLength("follow")}>
          <FollowCard handle={handle} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Hud caseNo="001" topic="PLAYSTATION" accent={p.accent} />

      <Sequence name="Voiceover" from={VO_START} durationInFrames={VO_FRAMES} layout="none">
        <Audio src={staticFile("audio/vo/playstation.wav")} />
      </Sequence>

      {/* Music sits about 17 dB under the voice, then comes back up for the end cards */}
      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(f) =>
          interpolate(
            f,
            [0, 6, CUE.christmas - 4, CUE.morningEnd + 6, SCENE_START.outro + 10, PS_FRAMES - 45, PS_FRAMES],
            [0, 0.3, 0.13, 0.13, 0.3, 0.3, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          )
        }
      />
    </AbsoluteFill>
    </PaletteContext.Provider>
  );
};
