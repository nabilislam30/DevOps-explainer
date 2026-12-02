import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { shakeAt } from "../../../components/Stamp";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const COLS = 10;
const ROWS = 8;
const PITCH = 86;
const X0 = 80 + (920 - (COLS * PITCH - 22)) / 2;
const SQUARES = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const d = Math.hypot(col - (COLS - 1) / 2, row - (ROWS - 1) / 2) / 6.4;
  return { col, row, offAt: 40 + d * 30 + random(`off-${i}`) * 8 };
});

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const hours = Math.round(
    interpolate(frame, [92, 128], [0, 73], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) }),
  );
  return (
    <AbsoluteFill style={{ translate: shakeAt(frame, 120, 16) }}>
      <div
        style={{
          position: "absolute",
          top: 250,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 40,
          letterSpacing: 8,
          color: p.accent,
          opacity: fadeIn(frame, 0),
        }}
      >
        OCTOBER 28, 2021
      </div>

      {SQUARES.map((s, i) => {
        const flicker = frame > s.offAt - 6 && frame < s.offAt && Math.floor(frame / 2) % 2 === 0;
        const on = frame < s.offAt && !flicker;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: X0 + s.col * PITCH,
              top: 340 + s.row * PITCH,
              width: 64,
              height: 64,
              borderRadius: 14,
              backgroundColor: on ? p.accent : p.panel3,
              boxShadow: on ? `0 0 18px ${withAlpha(p.accent, 0.7)}` : "none",
              opacity: fadeIn(frame, (s.col + s.row) * 0.8, 6),
            }}
          />
        );
      })}

      <div
        style={{
          position: "absolute",
          top: 1060,
          width: "100%",
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 96,
          color: p.ink,
          ...appear(frame, 74),
        }}
      >
        Roblox goes dark.
      </div>
      <div
        style={{
          position: "absolute",
          top: 1170,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 210,
          lineHeight: 1,
          color: p.danger,
          textShadow: `0 0 50px ${withAlpha(p.danger, 0.55)}`,
          opacity: fadeIn(frame, 90, 6),
        }}
      >
        {hours}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1390,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 44,
          letterSpacing: 8,
          color: p.danger,
          opacity: fadeIn(frame, 96),
        }}
      >
        HOURS OFFLINE
      </div>

      <Sfx at={42} src="powerdown" volume={0.7} dur={45} />
      <Sfx at={128} src="boom" volume={0.6} dur={50} />
    </AbsoluteFill>
  );
};
