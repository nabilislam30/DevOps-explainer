import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Opening, OPENING_FRAMES } from "./opening/Opening";
import { WhyIac, WHY_IAC_FRAMES } from "./clip01/WhyIac";

// Terraform Deep Dive, episode 1: the opening story runs straight into clip 1.
// The opening's music rings on for a moment under the clip, so it sits outside its sequence.

export const EPISODE_01_FRAMES = OPENING_FRAMES + WHY_IAC_FRAMES;
export const Episode01: React.FC = () => (
  <AbsoluteFill>
    <Sequence name="Opening" durationInFrames={OPENING_FRAMES}><Opening /></Sequence>
    <Sequence name="Clip 1" from={OPENING_FRAMES}><WhyIac /></Sequence>
    <Audio name="Opening score" src={staticFile("audio/tf_opening_score.wav")} volume={0.56} />
  </AbsoluteFill>
);
