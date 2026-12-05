import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { appear, fadeIn, pop } from "../../../components/anim";
import { SceneHeader } from "../../../components/SceneHeader";
import { Palette, usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { local, sfx } from "../timing";

export const Layer: React.FC<{ label: string; fill: string; ink: string; style?: React.CSSProperties }> = ({
  label,
  fill,
  ink,
  style,
}) => (
  <div
    style={{
      height: 96,
      borderRadius: 16,
      backgroundColor: fill,
      color: ink,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 32,
      letterSpacing: 3,
      ...style,
    }}
  >
    {label}
  </div>
);

export const getLayers = (p: Palette) => [
  { label: "APP", fill: p.accent, ink: p.accentInk },
  { label: "RUNTIME", fill: p.panel2, ink: p.ink },
  { label: "OS", fill: p.panel3, ink: p.muted },
];

// Each chore pops on its word: "patch, update and keep an eye on"
const CHORES = [
  { label: "patch", at: local("before", "patch") },
  { label: "update", at: local("before", "update") },
  { label: "keep an eye on", at: local("before", "keepAnEye") },
];
const RAN = local("before", "ran");
const EACH_ONE = local("before", "eachOne");

export const BeforeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill>
      <SceneHeader label="BEFORE · PS3 & PS4" color={p.muted} title="Virtual servers" sub="AMAZON EC2" />

      {[0, 1, 2].map((b) => {
        const at = RAN + b * 10;
        return (
          <div
            key={b}
            style={{
              position: "absolute",
              top: 500,
              left: 80 + b * 325,
              width: 270,
              height: 470,
              padding: 18,
              borderRadius: 28,
              border: `4px solid ${p.line}`,
              backgroundColor: p.panel,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              gap: 12,
              ...appear(frame, at, -60),
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 20,
                left: 24,
                fontFamily: MONO,
                fontSize: 28,
                letterSpacing: 3,
                color: p.muted,
              }}
            >
              SERVER {b + 1}
            </div>
            {getLayers(p).map((l, i) => (
              <Layer
                key={l.label}
                {...l}
                style={{ opacity: fadeIn(frame, at + 28 - i * 7, 8), translate: `0px ${(1 - fadeIn(frame, at + 28 - i * 7, 8)) * -20}px` }}
              />
            ))}
          </div>
        );
      })}

      {CHORES.map((c, i) => (
        <div
          key={c.label}
          style={{
            position: "absolute",
            top: 1000,
            left: 80 + i * 325,
            width: 270,
            textAlign: "center",
            padding: "14px 0",
            borderRadius: 40,
            border: `3px solid ${p.warn}`,
            color: p.warn,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: c.label.length > 8 ? 27 : 34,
            lineHeight: "42px",
            scale: String(pop(frame, c.at)),
          }}
        >
          {c.label}
        </div>
      ))}

      <div
        style={{
          position: "absolute",
          top: 1150,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 58,
          lineHeight: 1.2,
          color: p.ink,
          ...appear(frame, EACH_ONE - 4),
        }}
      >
        Each one is a <span style={{ color: p.warn, fontWeight: 700 }}>whole computer.</span>
      </div>

      {CHORES.map((c) => (
        <Sequence key={c.label} from={c.at} durationInFrames={10} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={sfx(0.5)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
