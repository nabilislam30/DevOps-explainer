import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { shakeAt, Stamp } from "../../../components/Stamp";
import { DISPLAY, MONO } from "../../../theme";

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(frame, 8) }}>
      <div style={{ position: "absolute", top: 470 }}>
        <Stamp at={8} color="#FF4D5E" fontSize={120} rotate={-6}>
          CASE
          <br />
          CLOSED
        </Stamp>
      </div>

      <Interactive.Div
        name="Next label"
        style={{
          position: "absolute",
          top: 940,
          fontFamily: MONO,
          fontSize: 36,
          letterSpacing: 6,
          color: "#8B97AB",
          opacity: interpolate(frame, [30, 40], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        NEXT CASE FILE
      </Interactive.Div>
      <Interactive.Div
        name="Next title"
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
          color: "#F2F5F9",
          opacity: interpolate(frame, [36, 48], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [36, 52], ["0px 30px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        How Netflix streams to <span style={{ color: "#E50914" }}>300M+</span> subscribers
      </Interactive.Div>
      <Interactive.Div
        name="CTA"
        style={{
          position: "absolute",
          top: 1290,
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 50,
          color: "#2AABEE",
          opacity: interpolate(frame, [56, 66], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Follow so you don’t miss it →
      </Interactive.Div>

      <Sequence from={15} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/stamp.wav")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
