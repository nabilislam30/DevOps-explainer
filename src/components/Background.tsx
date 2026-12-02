import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { usePalette, withAlpha } from "../palettes";

// "Case file" backdrop: drifting blueprint grid + soft accent glow.
// Colours come from the active palette; `accent` overrides the glow colour.
export const Background: React.FC<{ accent?: string; glowY?: number }> = ({ accent, glowY = 0.42 }) => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const glowColor = accent ?? p.accent;
  const drift = (frame * 0.4) % 60;
  const pulse = interpolate(Math.sin(frame / 40), [-1, 1], [0.22, 0.34]) * p.glow;

  return (
    <AbsoluteFill style={{ backgroundColor: p.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 45% at 50% ${glowY * 100}%, ${withAlpha(glowColor, pulse)} 0%, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${withAlpha(p.line, 0.33)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha(p.line, 0.33)} 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          backgroundPosition: `0px ${drift}px`,
          maskImage: "radial-gradient(ellipse 90% 70% at 50% 45%, black 30%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 45%, black 30%, transparent 85%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 120% 90% at 50% 45%, transparent 55%, ${p.vignette} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
