import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { EpisodeShell } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { PaletteName } from "../../palettes";
import { CdnScene } from "./scenes/CdnScene";
import { HookScene } from "./scenes/HookScene";
import { IngestScene } from "./scenes/IngestScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { PlayerScene } from "./scenes/PlayerScene";
import { SpoilerScene } from "./scenes/SpoilerScene";
import { TranscodeScene } from "./scenes/TranscodeScene";

// CASE FILE #003 · "Live streaming, explained" through the Sidemen Charity Match (Wembley, 18 April 2026)
// 8 scenes, 7 × 15-frame transitions → 1905 − 105 = 1800 frames = 60.0s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });

export const LiveEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="003" topic="LIVE STREAMING">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={315}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Spoiler" durationInFrames={240}>
        <SpoilerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Send to YouTube" durationInFrames={255}>
        <IngestScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Versions & chunks" durationInFrames={300}>
        <TranscodeScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="CDN" durationInFrames={225}>
        <CdnScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Player" durationInFrames={210}>
        <PlayerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Verdict" durationInFrames={240}>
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
