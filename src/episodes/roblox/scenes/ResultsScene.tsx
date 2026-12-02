import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

export const ResultsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const ease = { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) };
  const mttm = Math.round(interpolate(frame, [14, 50], [0, 50], ease));
  const servers = Math.round(interpolate(frame, [80, 120], [0, 145], ease));
  const card = (top: number, at: number) => ({
    position: "absolute" as const,
    top,
    left: 80,
    right: 80,
    padding: "30px 44px",
    borderRadius: 34,
    backgroundColor: p.panel,
    border: `4px solid ${p.line}`,
    ...appear(frame, at),
  });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 220, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.safe, opacity: fadeIn(frame, 0) }}>
        THE RESULT
      </div>

      <div style={card(290, 8)}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 170, lineHeight: 1, color: p.safe, letterSpacing: -4 }}>
            −{mttm}%
          </div>
          <div
            style={{
              padding: "8px 18px",
              borderRadius: 14,
              border: `3px solid ${p.safe}`,
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 26,
              color: p.safe,
              scale: String(pop(frame, 54)),
            }}
          >
            2 YEARS IN A ROW
          </div>
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 50, color: p.ink, marginTop: 12 }}>
          time to fix incidents (MTTM)
        </div>
      </div>

      <div style={card(660, 74)}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 140, lineHeight: 1, color: p.ink, letterSpacing: -3 }}>
          ~{servers},000
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 46, color: p.muted, marginTop: 10 }}>
          servers, 3× more in two years
        </div>
      </div>

      <div style={card(990, 140)}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.accent }}>THE GOAL</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 58, color: p.ink, marginTop: 6 }}>
          99.99% uptime, every month
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 80,
          right: 80,
          fontFamily: MONO,
          fontSize: 26,
          lineHeight: 1.4,
          color: p.muted,
          opacity: fadeIn(frame, 170),
        }}
      >
        Sources: Roblox engineering blog (2022–25), InfoQ (2024), HashiCorp case study
      </div>

      <Sfx at={14} src="ding" volume={0.45} dur={45} />
      <Sfx at={80} src="tick" volume={0.5} dur={10} />
      <Sfx at={140} src="tick" volume={0.5} dur={10} />
    </AbsoluteFill>
  );
};
