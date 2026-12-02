import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { PaletteContext, PaletteName, PALETTES } from "../palettes";
import { Background } from "./Background";
import { Hud } from "./Hud";

// Palette + background + HUD + music bed around an episode's TransitionSeries.
export const EpisodeShell: React.FC<{
  palette: PaletteName;
  caseNo: string;
  topic: string;
  label?: React.ReactNode;
  children: React.ReactNode;
}> = ({ palette, caseNo, topic, label, children }) => {
  const p = PALETTES[palette] ?? PALETTES.midnight;
  const { durationInFrames } = useVideoConfig();
  return (
    <PaletteContext.Provider value={p}>
      <AbsoluteFill>
        <Background />
        {children}
        <Hud caseNo={caseNo} topic={topic} accent={p.accent} label={label} />
        <Audio
          name="Music bed"
          src={staticFile("audio/music.wav")}
          volume={(f) =>
            interpolate(f, [0, 30, durationInFrames - 60, durationInFrames], [0, 0.32, 0.32, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
      </AbsoluteFill>
    </PaletteContext.Provider>
  );
};

// Wrap a scene so it can be previewed on its own with the episode's palette.
export const withPalette =
  (palette: PaletteName, Scene: React.FC): React.FC =>
  () => (
    <PaletteContext.Provider value={PALETTES[palette]}>
      <Scene />
    </PaletteContext.Provider>
  );

// Play a sound effect (public/audio/<src>.wav) at a scene-local frame.
export const Sfx: React.FC<{ at: number; src: string; volume?: number; dur?: number }> = ({
  at,
  src,
  volume = 0.5,
  dur = 30,
}) => (
  <Sequence from={Math.round(at)} durationInFrames={dur} layout="none">
    <Audio src={staticFile(`audio/${src}.wav`)} volume={volume} />
  </Sequence>
);
