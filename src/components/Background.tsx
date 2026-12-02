import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C } from "../theme";

// Dark "case file" backdrop: drifting blueprint grid + soft accent glow.
export const Background: React.FC<{ accent: string; glowY?: number }> = ({
  accent,
  glowY = 0.42,
}) => {
  const frame = useCurrentFrame();
  const drift = (frame * 0.4) % 60;
  const pulse = interpolate(Math.sin(frame / 40), [-1, 1], [0.22, 0.34]);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 80% 45% at 50% ${glowY * 100}%, ${accent}${Math.round(
            pulse * 255,
          )
            .toString(16)
            .padStart(2, "0")} 0%, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line}55 1px, transparent 1px), linear-gradient(90deg, ${C.line}55 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          backgroundPosition: `0px ${drift}px`,
          maskImage:
            "radial-gradient(ellipse 90% 70% at 50% 45%, black 30%, transparent 85%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 70% at 50% 45%, black 30%, transparent 85%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.65) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
