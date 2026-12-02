import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { Eye } from "../../../components/Icons";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { Heart, VideoFrame } from "../VideoFrame";

const GO = 22;
const HEARTS = Array.from({ length: 14 }, (_, i) => ({
  at: 40 + i * 7 + random(`h-${i}`) * 5,
  x: 820 + random(`hx-${i}`) * 140,
  size: 40 + random(`hs-${i}`) * 30,
}));

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const live = frame >= GO;
  const viewers = Math.round(interpolate(frame, [GO + 8, 100], [0, 10000], { ...CL, easing: Easing.bezier(0.5, 0, 0.2, 1) }));
  const press = frame >= GO - 4 && frame < GO + 2 ? 0.92 : 1;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 240,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 36,
          letterSpacing: 6,
          color: p.accent,
          opacity: fadeIn(frame, 0),
        }}
      >
        YUSUF · FIRST STREAM
      </div>

      <div style={{ position: "absolute", left: 90, top: 320, ...appear(frame, 0, 40) }}>
        <VideoFrame w={900} h={506} live={live} />
      </div>

      {/* Go Live button → viewer counter */}
      <div
        style={{
          position: "absolute",
          top: 870,
          width: "100%",
          display: "flex",
          justifyContent: "center",
        }}
      >
        {!live ? (
          <div
            style={{
              padding: "22px 60px",
              borderRadius: 50,
              backgroundColor: p.accent,
              color: "#FFFFFF",
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 52,
              scale: String(press),
              boxShadow: `0 0 40px ${withAlpha(p.accent, 0.6)}`,
            }}
          >
            Go Live
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 22, scale: String(pop(frame, GO)) }}>
            <Eye size={64} color={p.accent} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 72, color: p.ink }}>{viewers.toLocaleString("en-US")}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 44, color: p.muted }}>watching</div>
          </div>
        )}
      </div>

      {/* floating hearts */}
      {HEARTS.map((h, i) => {
        const t = interpolate(frame, [h.at, h.at + 50], [0, 1], CL);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: h.x + Math.sin((frame + i * 10) / 8) * 12,
              top: 800 - t * 420,
              opacity: frame >= h.at ? 1 - t : 0,
            }}
          >
            <Heart size={h.size} color={i % 3 === 0 ? p.series[2] : p.accent} />
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          top: 1040,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 92,
          lineHeight: 1.08,
          color: p.ink,
          ...appear(frame, 84),
        }}
      >
        How does it reach them in <span style={{ color: p.accent }}>seconds?</span>
      </div>

      <Sfx at={GO - 2} src="tick" volume={0.6} dur={10} />
      <Sfx at={GO + 2} src="notify" volume={0.5} dur={20} />
      <Sfx at={86} src="boom" volume={0.55} dur={45} />
    </AbsoluteFill>
  );
};
