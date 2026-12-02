import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { usePalette } from "../palettes";
import { DISPLAY, MONO } from "../theme";
import { appear, fadeIn } from "./anim";
import { shakeAt, Stamp } from "./Stamp";

// Series outro: CASE CLOSED stamp + next-episode teaser.
export const CaseClosed: React.FC<{ accent: string; next: React.ReactNode }> = ({ accent, next }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(frame, 8) }}>
      <div style={{ position: "absolute", top: 470 }}>
        <Stamp at={8} color={p.danger} fontSize={120} rotate={-6}>
          CASE
          <br />
          CLOSED
        </Stamp>
      </div>
      <div
        style={{
          position: "absolute",
          top: 940,
          fontFamily: MONO,
          fontSize: 36,
          letterSpacing: 6,
          color: p.muted,
          opacity: fadeIn(frame, 30),
        }}
      >
        NEXT CASE FILE
      </div>
      <div
        style={{
          position: "absolute",
          top: 1010,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 84,
          lineHeight: 1.1,
          color: p.ink,
          ...appear(frame, 36),
        }}
      >
        {next}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1290,
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 50,
          color: accent,
          opacity: fadeIn(frame, 56),
        }}
      >
        Follow so you don’t miss it →
      </div>
      <Sequence from={15} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/stamp.wav")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
