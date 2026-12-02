import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../components/anim";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

export const ResultsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const deploys = interpolate(frame, [16, 56], [1, 4], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const after = interpolate(frame, [104, 140], [1, 0.1], { ...CL, easing: Easing.bezier(0.65, 0, 0.35, 1) });

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 220,
          left: 80,
          fontFamily: MONO,
          fontSize: 34,
          letterSpacing: 4,
          color: p.safe,
          opacity: fadeIn(frame, 0),
        }}
      >
        THE RESULT
      </div>

      {/* Card 1 — deployments */}
      <div
        style={{
          position: "absolute",
          top: 290,
          left: 80,
          right: 80,
          height: 360,
          padding: "30px 48px",
          boxSizing: "border-box",
          borderRadius: 36,
          backgroundColor: p.panel,
          border: `4px solid ${p.line}`,
          ...appear(frame, 8),
        }}
      >
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 200, lineHeight: 1, color: p.safe, letterSpacing: -6 }}>
          {frame >= 56 ? "~4×" : `${deploys.toFixed(1)}×`}
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 56, color: p.ink, marginTop: 14 }}>
          more deployments a year
        </div>
      </div>

      {/* Card 2 — lead time */}
      <div
        style={{
          position: "absolute",
          top: 690,
          left: 80,
          right: 80,
          height: 470,
          padding: "30px 48px",
          boxSizing: "border-box",
          borderRadius: 36,
          backgroundColor: p.panel,
          border: `4px solid ${p.line}`,
          ...appear(frame, 86),
        }}
      >
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 200, lineHeight: 1, color: p.safe, letterSpacing: -6 }}>
          1/10
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 56, color: p.ink, marginTop: 14 }}>
          the time to ship a change
        </div>
        {[
          { label: "BEFORE", w: 1, color: p.muted },
          { label: "AFTER", w: after, color: p.safe },
        ].map((b, i) => (
          <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: i === 0 ? 30 : 14 }}>
            <div style={{ width: 150, fontFamily: MONO, fontSize: 28, letterSpacing: 2, color: b.color }}>{b.label}</div>
            <div style={{ flex: 1 }}>
              <div style={{ width: `${b.w * 100}%`, height: 30, borderRadius: 15, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          top: 1210,
          left: 80,
          right: 80,
          fontFamily: DISPLAY,
          fontWeight: 500,
          fontSize: 50,
          color: p.ink,
          ...appear(frame, 170),
        }}
      >
        Next step: <b style={{ color: p.accent }}>Kubernetes on Amazon EKS</b>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1300,
          left: 80,
          right: 80,
          fontFamily: MONO,
          fontSize: 28,
          letterSpacing: 1,
          color: p.muted,
          opacity: fadeIn(frame, 180),
        }}
      >
        Source: AWS case study, Sony Interactive Entertainment
      </div>

      <Sequence from={20} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/ding.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={104} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.4} />
      </Sequence>
      <Sequence from={140} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/ding.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={170} durationInFrames={10} layout="none">
        <Audio src={staticFile("audio/tick.wav")} volume={0.5} />
      </Sequence>
    </AbsoluteFill>
  );
};
