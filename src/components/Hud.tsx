import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, MONO } from "../theme";

// Persistent series chrome: case number, topic, and a progress bar.
export const Hud: React.FC<{ caseNo: string; topic: string; accent: string }> = ({
  caseNo,
  topic,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = frame / (durationInFrames - 1);
  const intro = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 8,
          width: `${progress * 100}%`,
          backgroundColor: accent,
          boxShadow: `0 0 18px ${accent}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: MONO,
          fontSize: 30,
          letterSpacing: 3,
          color: C.muted,
          opacity: intro,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: C.danger,
              opacity: Math.floor(frame / 15) % 2 === 0 ? 1 : 0.25,
            }}
          />
          <span>
            CASE FILE <span style={{ color: C.ink, fontWeight: 700 }}>#{caseNo}</span>
          </span>
        </div>
        <span style={{ color: accent }}>{topic}</span>
      </div>
    </AbsoluteFill>
  );
};
