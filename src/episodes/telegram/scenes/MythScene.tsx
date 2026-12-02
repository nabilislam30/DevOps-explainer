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
import { Lock } from "../../../components/Icons";
import { shakeAt, Stamp } from "../../../components/Stamp";
import { DISPLAY, MONO } from "../../../theme";

export const MythScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(frame, 54) }}>
      <Interactive.Div
        name="Label"
        style={{
          position: "absolute",
          top: 350,
          fontFamily: MONO,
          fontSize: 38,
          letterSpacing: 4,
          color: "#8B97AB",
          opacity: interpolate(frame, [8, 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        WHAT MOST PEOPLE THINK
      </Interactive.Div>

      <Interactive.Div
        name="Belief bubble"
        style={{
          position: "absolute",
          top: 450,
          width: 860,
          display: "flex",
          alignItems: "center",
          gap: 30,
          padding: "40px 48px",
          borderRadius: "48px 48px 14px 48px",
          backgroundColor: "#2AABEE",
          color: "#03121C",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.1,
          opacity: interpolate(frame, [14, 24], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [14, 30], ["0px 50px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <Lock size={110} color="#03121C" style={{ flexShrink: 0 }} />
        <span>My Telegram chats are end-to-end encrypted.</span>
      </Interactive.Div>

      <div style={{ position: "absolute", top: 790 }}>
        <Stamp at={54} color="#FF4D5E" fontSize={128} rotate={-9}>
          NOT BY
          <br />
          DEFAULT
        </Stamp>
      </div>

      <Interactive.Div
        name="Explainer"
        style={{
          position: "absolute",
          top: 1220,
          width: 900,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 58,
          lineHeight: 1.25,
          color: "#F2F5F9",
          opacity: interpolate(frame, [86, 98], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [86, 102], ["0px 30px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        Regular chats, groups and channels are{" "}
        <span style={{ color: "#FF4D5E", fontWeight: 700 }}>not end-to-end encrypted.</span>
      </Interactive.Div>

      <Sequence from={14} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={0.6} />
      </Sequence>
      <Sequence from={61} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/stamp.wav")} volume={0.6} />
      </Sequence>
    </AbsoluteFill>
  );
};
