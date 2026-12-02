import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Interactive, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, pop } from "../../../components/anim";
import { usePalette } from "../../../palettes";
import { MONO } from "../../../theme";
import { Container } from "./ContainersScene";

export const LessonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const strike = interpolate(frame, [44, 58], [0, 1], { ...CL, easing: EASE_OUT });
  const copies = interpolate(frame, [112, 128], [0, 1], { ...CL, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 260,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color: p.accent,
        }}
      >
        THE LESSON
      </div>
      <Interactive.Div
        name="Dont line"
        style={{
          position: "absolute",
          top: 330,
          left: 80,
          right: 80,
          fontFamily: "Space Grotesk",
          fontWeight: 700,
          fontSize: 96,
          lineHeight: 1.08,
          color: p.muted,
          opacity: interpolate(frame, [6, 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Don’t scale the{" "}
        <span style={{ position: "relative", display: "inline-block" }}>
          whole machine.
          <span
            style={{
              position: "absolute",
              left: -6,
              top: "52%",
              height: 12,
              width: `${strike * 104}%`,
              borderRadius: 6,
              backgroundColor: p.danger,
              rotate: "-2deg",
            }}
          />
        </span>
      </Interactive.Div>
      <Interactive.Div
        name="Do line"
        style={{
          position: "absolute",
          top: 600,
          left: 80,
          right: 80,
          fontFamily: "Space Grotesk",
          fontWeight: 700,
          fontSize: 96,
          lineHeight: 1.08,
          color: p.ink,
          opacity: interpolate(frame, [64, 74], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [64, 80], ["0px 40px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        Scale the piece that’s <span style={{ color: p.warn }}>busy.</span>
      </Interactive.Div>

      {/* 5 services in a row; the busy one gets copies */}
      {[0, 1, 2, 3, 4].map((i) => {
        const busy = i === 2;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 80 + i * 192,
              top: 1060,
              scale: String(pop(frame, 84 + i * 4)),
              opacity: busy ? 1 : 0.45,
            }}
          >
            <Container
              w={150}
              h={100}
              style={busy ? { borderColor: p.warn, boxShadow: `0 0 ${30 + 20 * Math.sin(frame / 4)}px ${p.warn}` } : undefined}
            />
          </div>
        );
      })}
      {[-1, 1].map((d) => (
        <div
          key={d}
          style={{
            position: "absolute",
            left: 80 + 2 * 192,
            top: 1060 + d * 130 * copies,
            opacity: copies,
          }}
        >
          <Container w={150} h={100} style={{ borderColor: p.warn }} />
        </div>
      ))}

      <Sequence from={44} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={66} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/boom.wav")} volume={0.5} />
      </Sequence>
      <Sequence from={114} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={0.5} />
      </Sequence>
    </AbsoluteFill>
  );
};
