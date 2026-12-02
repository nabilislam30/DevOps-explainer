import { AbsoluteFill, Interactive, interpolate, Sequence, useCurrentFrame } from "remotion";
import { MessageFlow } from "../../../components/MessageFlow";
import { DISPLAY, MONO } from "../../../theme";
import { FlowCaption } from "./FlowCaption";

export const CloudChatScene: React.FC = () => {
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
          color: "#2AABEE",
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        MODE 01 · THE DEFAULT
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
        Cloud Chats
      </Interactive.Div>

      <Sequence name="Message flow" from={8} layout="absolute-fill">
        <MessageFlow mode="cloud" accent="#2AABEE" />
      </Sequence>

      <FlowCaption from={30} to={120} top={1340}>
        Your message is locked on its way to Telegram…
      </FlowCaption>
      <FlowCaption from={120} to={400} top={1340}>
        …then <span style={{ color: "#FF4D5E", fontWeight: 700 }}>unlocked</span> on Telegram’s servers.
      </FlowCaption>
      <FlowCaption from={200} to={400} top={1490} size={64} color="#FFB547">
        <b>Telegram holds the keys.</b>
      </FlowCaption>
    </AbsoluteFill>
  );
};
