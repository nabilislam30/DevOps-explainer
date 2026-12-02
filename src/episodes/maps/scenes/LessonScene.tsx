import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { Plane } from "../../../components/Icons";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

export const LessonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const fly = interpolate(frame, [0, 80], [0, 1], CL);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: -160 + fly * 1400,
          top: 360 - fly * 120,
          rotate: "-12deg",
        }}
      >
        <Plane size={130} color={p.ink} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 500,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 80,
          color: p.safe,
          ...appear(frame, 10),
        }}
      >
        She makes her flight.
      </div>
      <div style={{ position: "absolute", top: 690, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(frame, 46) }}>
        THE LESSON
      </div>
      <div
        style={{
          position: "absolute",
          top: 750,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 92,
          lineHeight: 1.08,
          color: p.ink,
          ...appear(frame, 52),
        }}
      >
        Every phone on the road is also a <span style={{ color: p.warn }}>traffic sensor.</span>
      </div>

      {Array.from({ length: 7 }, (_, i) => {
        const ping = ((frame + i * 9) % 36) / 36;
        return (
          <div key={i} style={{ position: "absolute", left: 120 + i * 140, top: 1240, opacity: fadeIn(frame, 60 + i * 3) }}>
            <div
              style={{
                position: "absolute",
                left: -10 - 34 * ping,
                top: -10 - 34 * ping,
                width: 40 + 68 * ping,
                height: 40 + 68 * ping,
                borderRadius: 999,
                border: `3px solid ${p.accent}`,
                opacity: 1 - ping,
              }}
            />
            <div style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: p.ink }} />
          </div>
        );
      })}

      <Sfx at={2} src="whoosh" volume={0.5} />
      <Sfx at={54} src="boom" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
