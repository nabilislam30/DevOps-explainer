import { Audio } from "@remotion/media";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Check, Cross } from "../../../components/Icons";
import { C, DISPLAY, MONO } from "../../../theme";

const Row: React.FC<{ at: number; top: number; ok: boolean; children: React.ReactNode }> = ({
  at,
  top,
  ok,
  children,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        display: "flex",
        alignItems: "center",
        gap: 32,
        opacity: interpolate(frame, [at, at + 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: `0px ${interpolate(frame, [at, at + 14], [30, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })}px`,
      }}
    >
      {ok ? <Check size={88} color={C.safe} /> : <Cross size={88} color={C.danger} />}
      <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 56, lineHeight: 1.15, color: C.ink }}>
        {children}
      </div>
    </div>
  );
};

export const VerdictScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Interactive.Div
        name="Label"
        style={{
          position: "absolute",
          top: 220,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color: "#2AABEE",
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        THE VERDICT
      </Interactive.Div>

      <Row at={10} top={310} ok>
        Safe from hackers on public Wi-Fi
      </Row>
      <Row at={40} top={470} ok={false}>
        Private from Telegram itself
      </Row>

      <Interactive.Div
        name="Big statement"
        style={{
          position: "absolute",
          top: 690,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 96,
          lineHeight: 1.08,
          color: "#F2F5F9",
          opacity: interpolate(frame, [80, 92], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [80, 96], ["0px 40px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        Telegram is a <span style={{ color: "#2AABEE" }}>cloud messenger</span>,{" "}
        <span style={{ color: "#FF4D5E" }}>not a private one.</span>
      </Interactive.Div>

      <Interactive.Div
        name="Tip box"
        style={{
          position: "absolute",
          top: 1110,
          left: 80,
          right: 80,
          padding: "40px 48px",
          borderRadius: 36,
          border: "4px solid #2EE59D",
          backgroundColor: "#0B2219",
          opacity: interpolate(frame, [150, 160], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [150, 164], [0.9, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.34, 1.56, 0.64, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: "#2EE59D", marginBottom: 14 }}>
          NEED REAL PRIVACY?
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, lineHeight: 1.15, color: "#F2F5F9" }}>
          Use Secret Chats, or switch to Signal.
        </div>
      </Interactive.Div>

      <Sequence from={12} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/ding.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={42} durationInFrames={15} layout="none">
        <Audio src={staticFile("audio/denied.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={80} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/boom.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={150} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
