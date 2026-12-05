import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";

const AREA = { x: 80, y: 500, w: 920, h: 600 };
const COLS = 15;
const ROWS = 10;
const WALLS_AT = 62;

export const CellsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const wall = interpolate(frame, [WALLS_AT, WALLS_AT + 30], [0, 1], { ...CL, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const sepX = [AREA.x + AREA.w / 3, AREA.x + (AREA.w * 2) / 3];
  const sepY = AREA.y + AREA.h / 2;
  const pitchX = AREA.w / COLS;
  const pitchY = AREA.h / ROWS;

  return (
    <AbsoluteFill>
      <SceneHeader label="THE REBUILD" color={p.accent} title="Blast walls" />

      {/* server dots */}
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const c = i % COLS;
        const r = Math.floor(i / COLS);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: AREA.x + c * pitchX + (pitchX - 34) / 2,
              top: AREA.y + r * pitchY + (pitchY - 34) / 2,
              width: 34,
              height: 34,
              borderRadius: 9,
              backgroundColor: withAlpha(p.accent, 0.55 + 0.25 * wall),
              opacity: fadeIn(frame, (c + r) * 0.6, 6),
            }}
          />
        );
      })}

      {/* "one shared backend" label before the walls */}
      <div
        style={{
          position: "absolute",
          top: AREA.y + AREA.h / 2 - 50,
          left: 0,
          right: 0,
          textAlign: "center",
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "16px 34px",
            borderRadius: 20,
            backgroundColor: p.stampBg,
            border: `3px solid ${p.line}`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 40,
            letterSpacing: 4,
            color: p.ink,
            opacity: fadeInOut(frame, 10, WALLS_AT),
          }}
        >
          ONE SHARED BACKEND
        </span>
      </div>

      {/* walls */}
      {sepX.map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: x - 7,
            top: AREA.y - 10,
            width: 14,
            height: (AREA.h + 20) * wall,
            borderRadius: 7,
            backgroundColor: p.ink,
            boxShadow: `0 0 26px ${p.accent}`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: AREA.x - 10,
          top: sepY - 7,
          width: (AREA.w + 20) * wall,
          height: 14,
          borderRadius: 7,
          backgroundColor: p.ink,
          boxShadow: `0 0 26px ${p.accent}`,
        }}
      />

      {/* cell labels */}
      {Array.from({ length: 6 }, (_, k) => {
        const c = k % 3;
        const r = Math.floor(k / 3);
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: AREA.x + (AREA.w / 3) * c + 18,
              top: AREA.y + (AREA.h / 2) * r + 16,
              padding: "6px 14px",
              borderRadius: 12,
              backgroundColor: p.stampBg,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 28,
              letterSpacing: 2,
              color: p.ink,
              scale: String(pop(frame, WALLS_AT + 34 + k * 5)),
            }}
          >
            CELL {k + 1}
          </div>
        );
      })}

      {/* chips */}
      {["≤ 1,400 servers", "self-contained", "defined as code"].map((t, i) => (
        <div
          key={t}
          style={{
            position: "absolute",
            top: 1140,
            left: 80 + i * 310,
            width: 290,
            textAlign: "center",
            padding: "16px 0",
            borderRadius: 40,
            border: `3px solid ${p.accent}`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 28,
            color: p.accent,
            scale: String(pop(frame, 130 + i * 16)),
          }}
        >
          {t}
        </div>
      ))}

      <Caption from={10} to={WALLS_AT + 10} top={1260}>
        So Roblox rebuilt it.
      </Caption>
      <Caption from={WALLS_AT + 10} to={400} top={1260}>
        Instead of one giant backend, <b style={{ color: p.accent }}>lots of separate cells.</b>
      </Caption>

      <Sfx at={WALLS_AT} src="whoosh" volume={0.5} />
      <Sfx at={WALLS_AT + 26} src="stamp" volume={0.45} />
      {[0, 1, 2].map((i) => (
        <Sfx key={i} at={130 + i * 16} src="tick" volume={0.5} dur={10} />
      ))}
    </AbsoluteFill>
  );
};
