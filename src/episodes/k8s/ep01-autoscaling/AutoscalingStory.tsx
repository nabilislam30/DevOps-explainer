import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { CL } from "../../../components/anim";
import { EpisodeShell } from "../../../components/EpisodeShell";
import { FollowCard } from "../../../components/FollowCard";
import { FOLLOW_FRAMES } from "../../../brand";
import { PaletteName } from "../../../palettes";
import { ClusterIntro, INTRO_FRAMES } from "./scenes/ClusterIntro";
import { Hook, HOOK_FRAMES } from "./scenes/Hook";
import { Lesson, LESSON_FRAMES } from "./scenes/Lesson";
import { PROBLEM_FRAMES, ProblemFix } from "./scenes/ProblemFix";

// KUBERNETES EXPLAINED · Autoscaling: HPA & Cluster Autoscaler, told through John Lewis's Black Friday prep.
// 1 The spike · 2 The setup · 3 Scaling up · 4 The problem · 5 The fix · 6 The lesson · Follow
const T_INTRO = HOOK_FRAMES;
const T_PROBLEM = T_INTRO + INTRO_FRAMES;
const T_LESSON = T_PROBLEM + PROBLEM_FRAMES;
const T_FOLLOW = T_LESSON + LESSON_FRAMES;
export const STORY_FRAMES = T_FOLLOW + FOLLOW_FRAMES;

const Fade: React.FC<{ dur: number; fadeIn?: number; fadeOut?: number; children: React.ReactNode }> = ({ dur, fadeIn = 10, fadeOut = 10, children }) => {
  const f = useCurrentFrame();
  const a = fadeIn > 0 ? interpolate(f, [0, fadeIn], [0, 1], CL) : 1;
  const b = fadeOut > 0 ? interpolate(f, [dur - fadeOut, dur], [1, 0], CL) : 1;
  return <AbsoluteFill style={{ opacity: Math.min(a, b) }}>{children}</AbsoluteFill>;
};

export const AutoscalingStory: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="" topic="AUTOSCALING" label={<span>KUBERNETES <b style={{ color: "#F6F8FB" }}>EXPLAINED</b></span>}>
    <Sequence name="1 · The spike" durationInFrames={HOOK_FRAMES}>
      <Fade dur={HOOK_FRAMES} fadeIn={8} fadeOut={0}>
        <Hook />
      </Fade>
    </Sequence>
    <Sequence name="2–3 · The setup / Scaling up" from={T_INTRO} durationInFrames={INTRO_FRAMES}>
      <Fade dur={INTRO_FRAMES} fadeIn={0} fadeOut={12}>
        <ClusterIntro />
      </Fade>
    </Sequence>
    <Sequence name="4–5 · The problem / The fix" from={T_PROBLEM} durationInFrames={PROBLEM_FRAMES}>
      <Fade dur={PROBLEM_FRAMES} fadeIn={12} fadeOut={12}>
        <ProblemFix />
      </Fade>
    </Sequence>
    <Sequence name="6 · The lesson" from={T_LESSON} durationInFrames={LESSON_FRAMES}>
      <Fade dur={LESSON_FRAMES} fadeIn={12} fadeOut={10}>
        <Lesson />
      </Fade>
    </Sequence>
    <Sequence name="Follow" from={T_FOLLOW} durationInFrames={FOLLOW_FRAMES}>
      <FollowCard heading="FOLLOW FOR MORE KUBERNETES LESSONS" tagline="Kubernetes Explained" />
    </Sequence>
  </EpisodeShell>
);
