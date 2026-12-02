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
import { Plane } from "../../../components/Icons";
import { shakeAt } from "../../../components/Stamp";
import { DISPLAY, MONO } from "../../../theme";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const users = Math.round(
    interpolate(frame, [12, 62], [0, 1_000_000_000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    }),
  );

  return (
    <AbsoluteFill style={{ alignItems: "center", translate: shakeAt(frame, 84, 18) }}>
      {/* Paper plane flies in */}
      <div
        style={{
          position: "absolute",
          top: 330,
          left: 465,
          translate: `${interpolate(frame, [0, 22], [-620, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          })}px ${interpolate(frame, [0, 22], [260, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }) + Math.sin(frame / 12) * 8}px`,
          rotate: `${interpolate(frame, [0, 22], [-25, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}deg`,
        }}
      >
        <Plane size={150} color="#2AABEE" style={{ filter: "drop-shadow(0 0 30px #2AABEE)" }} />
      </div>

      <Interactive.Div
        name="User counter"
        style={{
          position: "absolute",
          top: 560,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 100,
          color: "#F2F5F9",
          letterSpacing: -2,
          opacity: interpolate(frame, [10, 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {users.toLocaleString("en-US")}
        {frame > 62 ? "+" : ""}
      </Interactive.Div>

      <Interactive.Div
        name="Counter label"
        style={{
          position: "absolute",
          top: 690,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontSize: 48,
          color: "#8B97AB",
          opacity: interpolate(frame, [26, 38], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        people use Telegram every month
      </Interactive.Div>

      <Interactive.Div
        name="Headline"
        style={{
          position: "absolute",
          top: 930,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 104,
          lineHeight: 1.05,
          color: "#F2F5F9",
          opacity: interpolate(frame, [66, 76], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [66, 80], ["0px 40px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        But is it actually
      </Interactive.Div>

      <Interactive.Div
        name="Headline punch"
        style={{
          position: "absolute",
          top: 1060,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 200,
          letterSpacing: -4,
          color: "#2AABEE",
          textShadow: "0 0 60px rgba(42,171,238,0.55)",
          opacity: interpolate(frame, [84, 88], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [84, 92], [1.8, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.5, 0, 0.75, 0),
            output: "perceptual-scale",
          }),
        }}
      >
        SECURE?
      </Interactive.Div>

      <Sequence from={2} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
      </Sequence>
      <Sequence from={91} durationInFrames={50} layout="none">
        <Audio src={staticFile("audio/boom.wav")} volume={0.65} />
      </Sequence>
    </AbsoluteFill>
  );
};
