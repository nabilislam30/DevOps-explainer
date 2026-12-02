import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../../../brand";
import { EpisodeShell } from "../../../../components/EpisodeShell";
import { FollowCard } from "../../../../components/FollowCard";
import { PaletteName } from "../../../../palettes";
import { CaScene } from "./scenes/CaScene";
import { CalmScene } from "./scenes/CalmScene";
import { HookScene } from "./scenes/HookScene";
import { HpaScene } from "./scenes/HpaScene";
import { LessonScene } from "./scenes/LessonScene";
import { MidnightScene } from "./scenes/MidnightScene";
import { OutroScene } from "./scenes/OutroScene";
import { PendingScene } from "./scenes/PendingScene";
import { TerminalScene } from "./scenes/TerminalScene";

// CASE FILE #005 — Black Friday vs. Kubernetes: HPA + Cluster Autoscaler
// Facts & sources: FACTS-005-autoscaling.md
// 9 scenes − 8×15 transitions = 1800 frames (60s) + follow card (+90) = 1890 frames
const T = () => linearTiming({ durationInFrames: 15 });

export const AutoscaleEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="005" topic="AUTOSCALING">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Calm" durationInFrames={165}>
        <CalmScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="HPA" durationInFrames={285}>
        <HpaScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Pending" durationInFrames={225}>
        <PendingScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Cluster Autoscaler" durationInFrames={300}>
        <CaScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Terminal" durationInFrames={270}>
        <TerminalScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Midnight" durationInFrames={240}>
        <MidnightScene />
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
