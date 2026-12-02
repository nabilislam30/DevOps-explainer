import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { EpisodeShell } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { PaletteName } from "../../palettes";
import { S1Problem } from "./autoscaling/S1Problem";
import { S2Basics } from "./autoscaling/S2Basics";
import { S3Hpa } from "./autoscaling/S3Hpa";
import { S4Command } from "./autoscaling/S4Command";
import { S5Stuck } from "./autoscaling/S5Stuck";
import { S6Ca } from "./autoscaling/S6Ca";
import { S7Recap } from "./autoscaling/S7Recap";

// KUBERNETES EXPLAINED · Autoscaling: HPA & Cluster Autoscaler
// Script + sources: SCRIPT-k8s-explained-autoscaling.md
// Scene starts line up with the script timestamps (each scene is padded by the 15f fade).
const T = () => linearTiming({ durationInFrames: 15 });

export const AutoscalingLesson: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="" topic="AUTOSCALING" label={<span>KUBERNETES <b style={{ color: "#F6F8FB" }}>EXPLAINED</b></span>}>
    <TransitionSeries>
      <TransitionSeries.Sequence name="1 · The problem" durationInFrames={420}>
        <S1Problem />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="2 · The basics" durationInFrames={600}>
        <S2Basics />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="3 · How the HPA decides" durationInFrames={780}>
        <S3Hpa />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="4 · One command" durationInFrames={300}>
        <S4Command />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="5 · Why Pods get stuck" durationInFrames={375}>
        <S5Stuck />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="6 · Cluster Autoscaler" durationInFrames={630}>
        <S6Ca />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="7 · Putting it together" durationInFrames={495}>
        <S7Recap />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard heading="FOLLOW FOR MORE KUBERNETES LESSONS" tagline="Kubernetes Explained · beginner to senior" />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
