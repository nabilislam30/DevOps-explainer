import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, interpolate, staticFile } from "remotion";
import { Background } from "../../components/Background";
import { Hud } from "../../components/Hud";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { PaletteContext, PaletteName, PALETTES } from "../../palettes";
import { BeforeScene } from "./scenes/BeforeScene";
import { ContainersScene } from "./scenes/ContainersScene";
import { HookScene } from "./scenes/HookScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { PS5Scene } from "./scenes/PS5Scene";
import { ResultsScene } from "./scenes/ResultsScene";
import { ScaleScene } from "./scenes/ScaleScene";

// CASE FILE #001 — "How does PlayStation Network keep up?"
// Source: AWS case study (Sony Interactive Entertainment) + Sony's 123M MAU (Dec 2023).
// 8 scenes, 7 × 15-frame transitions → 1905 − 105 = 1800 frames = 60.0s @ 30fps
export const PlayStationEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => {
  const p = PALETTES[palette] ?? PALETTES.midnight;
  return (
    <PaletteContext.Provider value={p}>
    <AbsoluteFill>
      <Background />

      <TransitionSeries>
        <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Scale" durationInFrames={260}>
          <ScaleScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Before" durationInFrames={225}>
          <BeforeScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Containers" durationInFrames={345}>
          <ContainersScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="PS5" durationInFrames={315}>
          <PS5Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Results" durationInFrames={290}>
          <ResultsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Lesson" durationInFrames={200}>
          <LessonScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
          <OutroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
        <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
          <FollowCard />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Hud caseNo="001" topic="PLAYSTATION" accent={p.accent} />

      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(f) =>
          interpolate(f, [0, 30, 1830, 1890], [0, 0.32, 0.32, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
    </AbsoluteFill>
    </PaletteContext.Provider>
  );
};
