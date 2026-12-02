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
import { Badge, Code } from "../../../components/Icons";
import { C, DISPLAY, MONO } from "../../../theme";

const FlagCard: React.FC<{
  at: number;
  top: number;
  n: string;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}> = ({ at, top, n, icon, title, children }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        width: 920,
        padding: "44px 48px",
        borderRadius: 36,
        backgroundColor: "#0B111C",
        border: `4px solid ${C.line}`,
        borderLeft: `14px solid ${C.danger}`,
        opacity: interpolate(frame, [at, at + 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: `${interpolate(frame, [at, at + 16], [260, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })}px 0px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 22 }}>
        {icon}
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 36, color: C.danger }}>{n}</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: C.ink }}>{title}</div>
      </div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 400, fontSize: 48, lineHeight: 1.3, color: C.muted }}>
        {children}
      </div>
    </div>
  );
};

export const RedFlagsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const W = { color: C.ink, fontWeight: 500 } as const;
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
          color: "#FF4D5E",
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        THE FINE PRINT
      </Interactive.Div>
      <Interactive.Div
        name="Title"
        style={{
          position: "absolute",
          top: 262,
          left: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 104,
          color: "#F2F5F9",
          opacity: interpolate(frame, [4, 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        2 more red flags
      </Interactive.Div>

      <FlagCard at={22} top={480} n="01" icon={<Code size={64} color={C.danger} />} title="Home-made crypto">
        Telegram built its own protocol, <span style={W}>MTProto</span>. In 2021, researchers found{" "}
        <span style={W}>4 flaws</span> in it (since patched).
      </FlagCard>

      <FlagCard at={130} top={930} n="02" icon={<Badge size={64} color={C.danger} />} title="Data on request">
        Since late 2024, Telegram may hand your <span style={W}>IP address</span> and{" "}
        <span style={W}>phone number</span> to authorities with a valid legal order.
      </FlagCard>

      <Sequence from={22} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
      </Sequence>
      <Sequence from={130} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
      </Sequence>
    </AbsoluteFill>
  );
};
