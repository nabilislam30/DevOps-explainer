import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { appear, fadeIn, pop } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

export const LessonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const flame = 0.6 + 0.4 * random(`lesson-flame-${Math.floor(frame / 2)}`);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 260, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(frame, 0) }}>
        THE LESSON
      </div>
      <div
        style={{
          position: "absolute",
          top: 330,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 100,
          lineHeight: 1.06,
          color: p.muted,
          ...appear(frame, 6),
        }}
      >
        Things still<br />go wrong.
      </div>
      <div
        style={{
          position: "absolute",
          top: 600,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 100,
          lineHeight: 1.06,
          color: p.ink,
          ...appear(frame, 52),
        }}
      >
        Now it stays<br />in <span style={{ color: p.accent }}>one cell.</span>
      </div>

      {[0, 1, 2].map((i) => {
        const fire = i === 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 80 + i * 320,
              top: 1000,
              width: 280,
              height: 200,
              borderRadius: 30,
              border: `${fire ? 8 : 4}px solid ${fire ? p.ink : p.line}`,
              backgroundColor: fire ? withAlpha(p.danger, 0.15 + 0.25 * flame) : p.panel,
              boxShadow: fire ? `0 0 ${36 * flame}px ${p.danger}, 0 0 0 10px ${withAlpha(p.accent, 0.35)}` : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 34,
              color: fire ? p.danger : p.safe,
              scale: String(pop(frame, 70 + i * 6)),
            }}
          >
            {fire ? "CONTAINED" : "OK"}
          </div>
        );
      })}

      <Sfx at={52} src="boom" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
