import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { EpisodeShell } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { PaletteName } from "../../palettes";
import { CdnScene } from "./scenes/CdnScene";
import { CompareScene } from "./scenes/CompareScene";
import { HookScene } from "./scenes/HookScene";
import { IngestScene } from "./scenes/IngestScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { PackageScene } from "./scenes/PackageScene";
import { PlayerScene } from "./scenes/PlayerScene";
import { ProtocolsScene } from "./scenes/ProtocolsScene";
import { TranscodeScene } from "./scenes/TranscodeScene";

// CASE FILE #003 — "Live streaming, explained" (pipeline per ByteByteGo)
// 10 scenes, 9 × 15-frame transitions → 1935 − 135 = 1800 frames = 60.0s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });

export const LiveEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="003" topic="LIVE STREAMING">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Live vs regular" durationInFrames={195}>
        <CompareScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Ingest" durationInFrames={225}>
        <IngestScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Transcode" durationInFrames={225}>
        <TranscodeScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Package" durationInFrames={210}>
        <PackageScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Protocols" durationInFrames={240}>
        <ProtocolsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="CDN" durationInFrames={195}>
        <CdnScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Player" durationInFrames={225}>
        <PlayerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Lesson" durationInFrames={150}>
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
