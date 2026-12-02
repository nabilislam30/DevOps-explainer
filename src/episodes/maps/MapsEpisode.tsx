import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { EpisodeShell } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { PaletteName } from "../../palettes";
import { EtaScene } from "./scenes/EtaScene";
import { HookScene } from "./scenes/HookScene";
import { LessonScene } from "./scenes/LessonScene";
import { LocationScene } from "./scenes/LocationScene";
import { OutroScene } from "./scenes/OutroScene";
import { RerouteScene } from "./scenes/RerouteScene";
import { RouteScene } from "./scenes/RouteScene";
import { TilesScene } from "./scenes/TilesScene";

// CASE FILE #004 — "How Google Maps finds your fastest route" (system design per ByteByteGo)
// 8 scenes, 7 × 15-frame transitions → 1905 − 105 = 1800 frames = 60.0s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });

export const MapsEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="004" topic="GOOGLE MAPS">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={150}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Tiles" durationInFrames={285}>
        <TilesScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Location" durationInFrames={270}>
        <LocationScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Route" durationInFrames={360}>
        <RouteScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="ETA" durationInFrames={255}>
        <EtaScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Reroute" durationInFrames={300}>
        <RerouteScene />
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
