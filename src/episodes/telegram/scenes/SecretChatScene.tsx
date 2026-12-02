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
import { Warn } from "../../../components/Icons";
import { MessageFlow } from "../../../components/MessageFlow";
import { DISPLAY, MONO } from "../../../theme";
import { FlowCaption } from "./FlowCaption";

const CATCHES = [
  "Off by default. You have to start one manually.",
  "1-on-1 only. Groups can’t use it.",
  "Stuck on one device. No cloud sync.",
];
const CATCH_AT = 212;

export const SecretChatScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Interactive.Div
        name="Mode label"
        style={{
          position: "absolute",
          top: 220,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color: "#2EE59D",
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        MODE 02 · OPT-IN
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
        Secret Chats
      </Interactive.Div>

      <Sequence
        name="Message flow"
        from={8}
        layout="absolute-fill"
        style={{
          opacity: interpolate(frame, [205, 220], [1, 0.12], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          filter: `blur(${interpolate(frame, [205, 220], [0, 6], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}px)`,
        }}
      >
        <MessageFlow mode="secret" accent="#2AABEE" />
      </Sequence>

      <FlowCaption from={30} to={125} top={1340}>
        Locked on your phone…
      </FlowCaption>
      <FlowCaption from={125} to={210} top={1340}>
        …unlocked <span style={{ color: "#2EE59D", fontWeight: 700 }}>only</span> on your friend’s.
      </FlowCaption>

      {/* The catch */}
      <Interactive.Div
        name="Catch card"
        style={{
          position: "absolute",
          top: 640,
          left: 80,
          right: 80,
          padding: "48px 48px 20px",
          borderRadius: 36,
          border: "4px solid #FFB547",
          backgroundColor: "rgba(12,19,32,0.92)",
          opacity: interpolate(frame, [208, 218], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [208, 222], [0.92, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 44,
            letterSpacing: 6,
            color: "#FFB547",
            marginBottom: 28,
          }}
        >
          THE CATCH
        </div>
        {CATCHES.map((text, i) => (
          <div
            key={text}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              paddingBottom: 34,
              opacity: interpolate(frame, [CATCH_AT + i * 14, CATCH_AT + i * 14 + 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: `${interpolate(frame, [CATCH_AT + i * 14, CATCH_AT + i * 14 + 12], [40, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              })}px 0px`,
            }}
          >
            <Warn size={64} color="#FFB547" style={{ flexShrink: 0 }} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 52, lineHeight: 1.15, color: "#F2F5F9" }}>
              {text}
            </div>
          </div>
        ))}
      </Interactive.Div>

      {CATCHES.map((t, i) => (
        <Sequence key={t} from={CATCH_AT + i * 14} durationInFrames={10} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
