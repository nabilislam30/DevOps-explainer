import { AbsoluteFill, useCurrentFrame } from "remotion";
import { appear, fadeIn } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { K8S_BLUE } from "../../../shared/Cluster";

export const LessonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 250, left: 80, fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent, opacity: fadeIn(frame, 0) }}>
        THE LESSON
      </div>
      <div style={{ position: "absolute", top: 310, left: 80, right: 80, fontFamily: DISPLAY, fontWeight: 700, fontSize: 96, lineHeight: 1.06, color: p.ink, ...appear(frame, 4) }}>
        <span style={{ color: "#6E9BFF" }}>HPA</span> adds Pods.
      </div>
      <div style={{ position: "absolute", top: 440, left: 80, right: 80, fontFamily: DISPLAY, fontWeight: 700, fontSize: 80, lineHeight: 1.08, color: p.ink, ...appear(frame, 26) }}>
        <span style={{ color: p.accent }}>Cluster Autoscaler</span> adds the machines to run them.
      </div>
      <div
        style={{
          position: "absolute",
          top: 860,
          left: 80,
          right: 80,
          padding: "34px 40px",
          borderRadius: 32,
          backgroundColor: p.panel,
          border: `4px solid ${K8S_BLUE}`,
          ...appear(frame, 80),
        }}
      >
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 56, lineHeight: 1.15, color: p.ink }}>
          But it takes <span style={{ color: p.warn }}>minutes.</span>
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 46, lineHeight: 1.25, color: p.muted, marginTop: 12 }}>
          So Shopify starts preparing for Black Friday <b style={{ color: p.ink }}>in March.</b>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted, marginTop: 16 }}>Shopify Engineering · BFCM readiness (2025)</div>
      </div>
      <Sfx at={4} src="boom" volume={0.45} dur={45} />
      <Sfx at={80} src="tick" volume={0.45} dur={10} />
    </AbsoluteFill>
  );
};
