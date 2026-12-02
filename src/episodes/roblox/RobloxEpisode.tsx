import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { EpisodeShell } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { PaletteName } from "../../palettes";
import { CellsScene } from "./scenes/CellsScene";
import { FallScene } from "./scenes/FallScene";
import { HookScene } from "./scenes/HookScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { ResultsScene } from "./scenes/ResultsScene";
import { SetupScene } from "./scenes/SetupScene";
import { TestScene } from "./scenes/TestScene";

// CASE FILE #003 — "The 73-hour outage that rebuilt Roblox"
// 8 scenes, 7 × 15-frame transitions → 1905 − 105 = 1800 frames = 60.0s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });

export const RobloxEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="003" topic="ROBLOX">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Setup" durationInFrames={270}>
        <SetupScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Fall" durationInFrames={345}>
        <FallScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Cells" durationInFrames={330}>
        <CellsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Test" durationInFrames={270}>
        <TestScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Results" durationInFrames={255}>
        <ResultsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Lesson" durationInFrames={165}>
        <LessonScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
        <OutroScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
