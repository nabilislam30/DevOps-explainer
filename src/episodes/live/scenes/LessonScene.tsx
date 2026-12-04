import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const ROW_W = 760;
const SEG = 95;

export const LessonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const lag = interpolate(frame, [70, 100], [0, SEG * 3], CL);
  const scroll = (frame * 1.6) % SEG;

  const row = (label: string, top: number, offset: number, color: string) => (
    <div style={{ position: "absolute", left: 80, top, width: 920, height: 80, opacity: fadeIn(frame, 60) }}>
      <div style={{ position: "absolute", left: 0, top: 22, fontFamily: MONO, fontWeight: 700, fontSize: 28, color }}>{label}</div>
      <div style={{ position: "absolute", left: 160, top: 0, width: ROW_W, height: 80, overflow: "hidden", borderRadius: 14, backgroundColor: p.panel }}>
        {Array.from({ length: 12 }, (_, k) => (
          <div
            key={k}
            style={{
              position: "absolute",
              left: k * SEG - scroll + offset - SEG * 3,
              top: 10,
              width: SEG - 10,
              height: 60,
              borderRadius: 10,
              background: `linear-gradient(135deg, ${withAlpha(p.series[2], 0.8)}, ${withAlpha(color, 0.8)})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 22,
              color: "#FFFFFF",
            }}
          >
            {(k + Math.floor((frame * 1.6) / SEG)) % 100}
          </div>
        ))}
        {/* "now" line */}
        <div style={{ position: "absolute", left: ROW_W - 120, top: 0, width: 4, height: 80, backgroundColor: p.ink }} />
      </div>
    </div>
  );

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 240, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(frame, 0) }}>
        THE VERDICT
      </div>
      <div style={{ position: "absolute", top: 300, left: 80, right: 80, fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, lineHeight: 1.08, color: p.ink, ...appear(frame, 4) }}>
        Live is always a few seconds <span style={{ color: p.accent }}>behind.</span>
      </div>
      <div style={{ position: "absolute", top: 450, left: 80, right: 80, fontFamily: DISPLAY, fontWeight: 500, fontSize: 64, lineHeight: 1.15, color: p.muted, ...appear(frame, 40) }}>
        Your phone downloads it in <span style={{ color: p.ink, fontWeight: 700 }}>tiny chunks.</span>
      </div>
      {row("PITCH", 900, 0, p.accent)}
      {row("PHONE", 1010, lag, p.series[1])}
      <div
        style={{
          position: "absolute",
          top: 1110,
          left: 240 + ROW_W - 120 - SEG * 3,
          width: SEG * 3,
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 26,
          color: p.warn,
          borderTop: `4px solid ${p.warn}`,
          paddingTop: 8,
          opacity: fadeIn(frame, 100),
        }}
      >
        a few seconds
      </div>
      <div style={{ position: "absolute", top: 1230, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 54, lineHeight: 1.15, color: p.ink, ...appear(frame, 130) }}>
        That’s how millions can <span style={{ color: p.accent }}>watch at once.</span>
      </div>
      <div style={{ position: "absolute", top: 1420, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 1, color: p.safe, opacity: fadeIn(frame, 175) }}>
        The match raised £6.2 million for charity
      </div>
      <Sfx at={4} src="boom" volume={0.45} dur={45} />
      <Sfx at={70} src="whoosh" volume={0.4} />
    </AbsoluteFill>
  );
};
