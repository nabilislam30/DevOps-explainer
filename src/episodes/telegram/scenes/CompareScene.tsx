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
import { Check, Cross } from "../../../components/Icons";
import { C, DISPLAY, MONO } from "../../../theme";

// What's encrypted end-to-end out of the box (1:1 chats, group chats).
const ROWS = [
  { app: "Telegram", byDefault: false, groups: false },
  { app: "WhatsApp", byDefault: true, groups: true },
  { app: "Signal", byDefault: true, groups: true },
];
const ROW_AT = 26;
const ROW_GAP = 26;
const COL1 = 610;
const COL2 = 862;

const popIn = (frame: number, at: number) =>
  interpolate(frame, [at, at + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  });

export const CompareScene: React.FC = () => {
  const frame = useCurrentFrame();
  const highlight = interpolate(frame, [130, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <Interactive.Div
        name="Title"
        style={{
          position: "absolute",
          top: 230,
          left: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 104,
          color: "#F2F5F9",
          opacity: interpolate(frame, [0, 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        How it compares
      </Interactive.Div>

      {/* Column headers */}
      {[
        { x: COL1, label: ["E2EE BY", "DEFAULT"] },
        { x: COL2, label: ["GROUP", "CHATS E2EE"] },
      ].map((h) => (
        <div
          key={h.x}
          style={{
            position: "absolute",
            top: 440,
            left: h.x - 130,
            width: 260,
            textAlign: "center",
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 30,
            lineHeight: 1.3,
            letterSpacing: 2,
            color: C.muted,
            opacity: interpolate(frame, [10, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {h.label[0]}
          <br />
          {h.label[1]}
        </div>
      ))}

      {ROWS.map((row, i) => {
        const at = ROW_AT + i * ROW_GAP;
        const isTelegram = row.app === "Telegram";
        const border = isTelegram && highlight > 0 ? C.danger : C.line;
        return (
          <div
            key={row.app}
            style={{
              position: "absolute",
              top: 560 + i * 200,
              left: 80,
              width: 920,
              height: 170,
              borderRadius: 32,
              backgroundColor: "#0B111C",
              border: `4px solid ${border}`,
              boxShadow: isTelegram ? `0 0 ${50 * highlight}px ${C.danger}88` : "none",
              opacity: interpolate(frame, [at, at + 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: `${interpolate(frame, [at, at + 14], [-80, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              })}px 0px`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 44,
                top: 0,
                bottom: 0,
                display: "flex",
                alignItems: "center",
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: 64,
                color: C.ink,
              }}
            >
              {row.app}
            </div>
            {[
              { x: COL1, ok: row.byDefault, delay: 8 },
              { x: COL2, ok: row.groups, delay: 14 },
            ].map((cell) => (
              <div
                key={cell.x}
                style={{
                  position: "absolute",
                  left: cell.x - 80 - 46,
                  top: 39,
                  scale: String(popIn(frame, at + cell.delay)),
                }}
              >
                {cell.ok ? <Check size={92} color={C.safe} /> : <Cross size={92} color={C.danger} />}
              </div>
            ))}
          </div>
        );
      })}

      <Interactive.Div
        name="Footnote"
        style={{
          position: "absolute",
          top: 1200,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 50,
          lineHeight: 1.25,
          color: "#8B97AB",
          opacity: interpolate(frame, [140, 152], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        WhatsApp and Signal lock <span style={{ color: "#F2F5F9" }}>every chat</span> end-to-end, using the
        open <span style={{ color: "#F2F5F9" }}>Signal Protocol</span>.
      </Interactive.Div>

      {ROWS.map((row, i) => (
        <Sequence key={row.app} from={ROW_AT + i * ROW_GAP + 8} durationInFrames={15} layout="none">
          <Audio
            src={staticFile(row.byDefault ? "audio/tick.wav" : "audio/denied.wav")}
            volume={row.byDefault ? 0.6 : 0.45}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
