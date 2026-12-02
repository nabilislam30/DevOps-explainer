import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  random,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Gamepad } from "../../../components/Icons";
import { shakeAt } from "../../../components/Stamp";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const COLS = 9;
const ROWS = 7;
const PADS = Array.from({ length: COLS * ROWS }, (_, i) => ({
  col: i % COLS,
  row: Math.floor(i / COLS),
  // later pads switch on faster and faster → feels like a surge
  onAt: 6 + 62 * Math.sqrt(random(`pad-${i}`)),
}));

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill style={{ translate: shakeAt(frame, 74, 18) }}>
      <Interactive.Div
        name="Label"
        style={{
          position: "absolute",
          top: 250,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 40,
          letterSpacing: 8,
          color: p.accent,
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        CHRISTMAS MORNING
      </Interactive.Div>

      {PADS.map((pad, i) => {
        const on = interpolate(frame, [pad.onAt, pad.onAt + 4], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 92 + pad.col * 102,
              top: 350 + pad.row * 82,
              opacity: 0.35 + 0.65 * on,
              filter: on > 0.5 ? `drop-shadow(0 0 12px ${p.accent})` : "none",
              scale: String(1 + 0.25 * Math.sin(Math.min(1, on) * Math.PI)),
            }}
          >
            <Gamepad size={76} color={on > 0.5 ? p.accent : p.line} hole={p.bg} />
          </div>
        );
      })}

      <Interactive.Div
        name="Headline"
        style={{
          position: "absolute",
          top: 970,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 84,
          lineHeight: 1.1,
          color: p.ink,
          opacity: interpolate(frame, [40, 50], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [40, 56], ["0px 40px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        How does
        <br />
        PlayStation Network
      </Interactive.Div>

      <Interactive.Div
        name="Headline punch"
        style={{
          position: "absolute",
          top: 1160,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 180,
          letterSpacing: -4,
          color: p.accent,
          textShadow: `0 0 60px ${withAlpha(p.accent, 0.6)}`,
          opacity: interpolate(frame, [74, 78], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [74, 82], [1.8, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.5, 0, 0.75, 0),
            output: "perceptual-scale",
          }),
        }}
      >
        keep up?
      </Interactive.Div>

      <Sequence from={4} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={81} durationInFrames={50} layout="none">
        <Audio src={staticFile("audio/boom.wav")} volume={0.65} />
      </Sequence>
    </AbsoluteFill>
  );
};
