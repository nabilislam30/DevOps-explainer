import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { appear, fadeIn, pop } from "../../../components/anim";
import { SceneHeader } from "../../../components/SceneHeader";
import { C, DISPLAY, MONO } from "../../../theme";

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

export const LAYERS = [
  { label: "APP", fill: "#3D7BFF", ink: "#04102A" },
  { label: "RUNTIME", fill: "#26344A", ink: C.ink },
  { label: "OS", fill: "#1A2433", ink: C.muted },
];

const CHORES = ["patch", "update", "monitor"];

export const BeforeScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <SceneHeader label="BEFORE · PS3 & PS4" color={C.muted} title="Virtual servers" sub="AMAZON EC2" />

      {[0, 1, 2].map((b) => {
        const at = 12 + b * 8;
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
              border: `4px solid ${C.line}`,
              backgroundColor: "#0B111C",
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
                color: C.muted,
              }}
            >
              SERVER {b + 1}
            </div>
            {LAYERS.map((l, i) => (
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
          key={c}
          style={{
            position: "absolute",
            top: 1000,
            left: 80 + i * 325,
            width: 270,
            textAlign: "center",
            padding: "14px 0",
            borderRadius: 40,
            border: `3px solid ${C.warn}`,
            color: C.warn,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 34,
            scale: String(pop(frame, 110 + i * 10)),
          }}
        >
          {c}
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
          color: C.ink,
          ...appear(frame, 70),
        }}
      >
        Each one is a <span style={{ color: C.warn, fontWeight: 700 }}>whole computer</span> you have to look after.
      </div>

      {CHORES.map((c, i) => (
        <Sequence key={c} from={110 + i * 10} durationInFrames={10} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
