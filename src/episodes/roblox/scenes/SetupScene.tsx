import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

export const SetupScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const flow = interpolate(frame, [40, 70], [0, 1], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const box = (top: number, title: string, sub: string, at: number) => (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        width: 320,
        height: 130,
        padding: "22px 28px",
        boxSizing: "border-box",
        borderRadius: 26,
        border: `4px solid ${p.line}`,
        backgroundColor: p.panel,
        ...appear(frame, at, 30),
      }}
    >
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, color: p.ink }}>{title}</div>
      <div style={{ fontFamily: MONO, fontSize: 26, color: p.muted, marginTop: 4 }}>{sub}</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <SceneHeader label="BEFORE THE FALL" color={p.accent} title="Super efficient" sub="TENS OF THOUSANDS OF SERVERS" />

      {box(500, "Linux", "services", 14)}
      {box(670, "Windows", "game servers", 22)}

      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {[565, 735].map((y) => (
          <path
            key={y}
            d={`M400,${y} C500,${y} 500,650 600,650`}
            fill="none"
            stroke={p.accent}
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - flow}
          />
        ))}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 545,
          left: 600,
          width: 400,
          height: 210,
          padding: "30px 32px",
          boxSizing: "border-box",
          borderRadius: 30,
          border: `4px solid ${p.accent}`,
          backgroundColor: p.containerFill,
          boxShadow: `0 0 40px ${withAlpha(p.accent, 0.35)}`,
          scale: String(pop(frame, 62)),
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 3, color: p.accent }}>HASHICORP</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: p.ink }}>Nomad</div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: p.muted }}>one way to deploy</div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 775,
          left: 600,
          width: 400,
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 28,
          color: p.muted,
          ...appear(frame, 80, 16),
        }}
      >
        11,000+ nodes · 20 clusters
      </div>

      <div
        style={{
          position: "absolute",
          top: 860,
          left: 80,
          right: 80,
          padding: "30px 44px",
          borderRadius: 32,
          backgroundColor: p.panel,
          border: `4px solid ${p.line}`,
          display: "flex",
          alignItems: "center",
          gap: 36,
          ...appear(frame, 110),
        }}
      >
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 130, lineHeight: 1, color: p.safe }}>$10M+</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 46, lineHeight: 1.15, color: p.ink }}>
          saved on Windows licences
        </div>
      </div>

      <Caption from={160} to={400} top={1140}>
        One tool to deploy. One directory to find everything:
      </Caption>
      <Caption from={205} to={400} top={1280} size={110} weight={700} color={p.accent}>
        Consul.
      </Caption>

      <Sfx at={40} src="whoosh" volume={0.4} />
      <Sfx at={62} src="tick" volume={0.5} />
      <Sfx at={112} src="ding" volume={0.4} dur={45} />
      <Sfx at={205} src="boom" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
