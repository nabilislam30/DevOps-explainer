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
import { local, sfx } from "../timing";

const COLS = 9;
const ROWS = 7;
const PADS = Array.from({ length: COLS * ROWS }, (_, i) => ({
  col: i % COLS,
  row: Math.floor(i / COLS),
  // pads switch on through "millions of new PS5s are being switched on at once", faster and faster
  onAt: local("hook", "millions") + (local("hook", "onceEnd") - local("hook", "millions") - 6) * Math.sqrt(random(`pad-${i}`)),
}));

const HOW = local("hook", "how");
const COPE = local("hook", "cope");

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill style={{ translate: shakeAt(frame, COPE, 18) }}>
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
          opacity: interpolate(frame, [local("hook", "christmas") - 10, local("hook", "christmas")], [0, 1], {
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
          opacity: interpolate(frame, [HOW - 6, HOW + 4], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [HOW - 6, HOW + 10], ["0px 40px", "0px 0px"], {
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
          opacity: interpolate(frame, [COPE, COPE + 4], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [COPE, COPE + 8], [1.8, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.5, 0, 0.75, 0),
            output: "perceptual-scale",
          }),
        }}
      >
        cope?
      </Interactive.Div>

      <Sequence from={4} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={sfx(0.45)} />
      </Sequence>
      <Sequence from={COPE + 6} durationInFrames={50} layout="none">
        <Audio src={staticFile("audio/boom.wav")} volume={sfx(0.65)} />
      </Sequence>
    </AbsoluteFill>
  );
};
