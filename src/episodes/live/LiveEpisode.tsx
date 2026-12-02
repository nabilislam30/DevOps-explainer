import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { EpisodeShell } from "../../components/EpisodeShell";
import { PaletteName } from "../../palettes";
import { CdnScene } from "./scenes/CdnScene";
import { ChallengeScene } from "./scenes/ChallengeScene";
import { HookScene } from "./scenes/HookScene";
import { IngestScene } from "./scenes/IngestScene";
import { LessonScene } from "./scenes/LessonScene";
import { OutroScene } from "./scenes/OutroScene";
import { PackageScene } from "./scenes/PackageScene";
import { PlayerScene } from "./scenes/PlayerScene";
import { TranscodeScene } from "./scenes/TranscodeScene";

// CASE FILE #003 — "Live streaming, explained" (pipeline per ByteByteGo)
// 9 scenes, 8 × 15-frame transitions → 1920 − 120 = 1800 frames = 60.0s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });

export const LiveEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="003" topic="LIVE STREAMING">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Challenge" durationInFrames={180}>
        <ChallengeScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Ingest" durationInFrames={255}>
        <IngestScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Transcode" durationInFrames={285}>
        <TranscodeScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Package" durationInFrames={240}>
        <PackageScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="CDN" durationInFrames={255}>
        <CdnScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Player" durationInFrames={270}>
        <PlayerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Lesson" durationInFrames={165}>
        <LessonScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
        <OutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
