import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { CityMap } from "../CityMap";

const SQ = { x: 180, y: 470, s: 720 };
const ZOOMS = [
  { at: 14, z: 0 },
  { at: 44, z: 1 },
  { at: 74, z: 2 },
  { at: 104, z: 3 },
];
const BIG = 134;
const CDN = 205;

export const TilesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const zoom = frame >= CDN ? 2 : [...ZOOMS].reverse().find((z) => frame >= z.at)?.z ?? 0;
  const n = 2 ** zoom;
  const tiles = 4 ** zoom;
  const dim = interpolate(frame, [BIG, BIG + 10, CDN - 8, CDN], [1, 0.25, 0.25, 1], CL);

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 1 · THE MAP" color={p.accent} title="Map tiles" />

      <div style={{ opacity: dim }}>
        <CityMap left={SQ.x} top={SQ.y} width={SQ.s} height={SQ.s} slice style={{ opacity: fadeIn(frame, 0) }} />
        {/* tile grid */}
        <svg width={SQ.s} height={SQ.s} style={{ position: "absolute", left: SQ.x, top: SQ.y }}>
          <rect x={2} y={2} width={SQ.s - 4} height={SQ.s - 4} rx={30} fill="none" stroke={p.accent} strokeWidth={4} />
          {Array.from({ length: n - 1 }, (_, i) => (
            <g key={`${zoom}-${i}`}>
              <line x1={((i + 1) * SQ.s) / n} x2={((i + 1) * SQ.s) / n} y1={0} y2={SQ.s} stroke={p.accent} strokeWidth={3} />
              <line y1={((i + 1) * SQ.s) / n} y2={((i + 1) * SQ.s) / n} x1={0} x2={SQ.s} stroke={p.accent} strokeWidth={3} />
            </g>
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            left: SQ.x + 20,
            top: SQ.y + 20,
            padding: "10px 18px",
            borderRadius: 14,
            backgroundColor: p.stampBg,
            border: `3px solid ${p.accent}`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 30,
            color: p.ink,
            opacity: fadeIn(frame, 14),
          }}
        >
          ZOOM {zoom} · <span style={{ color: p.accent }}>{tiles.toLocaleString("en-US")}</span> tile{tiles > 1 ? "s" : ""}
        </div>
      </div>

      {/* the jump to zoom 21 */}
      <div
        style={{
          position: "absolute",
          top: SQ.y + 170,
          left: 80,
          right: 80,
          textAlign: "center",
          opacity: fadeInOut(frame, BIG, CDN),
          scale: String(interpolate(frame, [BIG, BIG + 12], [0.9, 1], { ...CL, easing: Easing.bezier(0.34, 1.56, 0.64, 1) })),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 48, letterSpacing: 6, color: p.accent }}>ZOOM 21</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, lineHeight: 1.05, color: p.ink }}>4.4 trillion</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 52, color: p.muted }}>tiles (4²¹), all pre-made</div>
      </div>

      {/* tiles arriving from the CDN */}
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 400,
          padding: "8px 20px",
          borderRadius: 14,
          backgroundColor: p.accent,
          color: p.accentInk,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          opacity: fadeIn(frame, CDN - 4),
        }}
      >
        CDN
      </div>
      {Array.from({ length: 16 }, (_, i) => {
        const c = i % 4;
        const r = Math.floor(i / 4);
        const at = CDN + 6 + i * 3;
        const k = interpolate(frame, [at, at + 16], [0, 1], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
        const x = SQ.x + c * (SQ.s / 4);
        const y = SQ.y + r * (SQ.s / 4);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + 6,
              top: y + 6,
              width: SQ.s / 4 - 12,
              height: SQ.s / 4 - 12,
              borderRadius: 14,
              border: `3px solid ${p.accent}`,
              backgroundColor: withAlpha(p.accent, 0.18 * (1 - k) + 0.04),
              opacity: frame >= at ? 1 - 0.7 * interpolate(frame, [at + 16, at + 30], [0, 1], CL) : 0,
              translate: `${(800 - x) * (1 - k)}px ${(410 - y) * (1 - k)}px`,
              scale: String(0.3 + 0.7 * k),
            }}
          />
        );
      })}

      <Caption from={8} to={BIG - 2} top={1250}>
        The map isn’t one image. It’s <b style={{ color: p.accent }}>tiles.</b>
      </Caption>
      <Caption from={BIG - 2} to={CDN} top={1250}>
        Pre-made for every zoom level…
      </Caption>
      <Caption from={CDN} to={400} top={1250}>
        …and served from a <b style={{ color: p.accent }}>CDN</b> close to her phone.
      </Caption>

      {ZOOMS.map((z) => (
        <Sfx key={z.at} at={z.at} src="tick" volume={0.5} dur={10} />
      ))}
      <Sfx at={BIG} src="boom" volume={0.5} dur={45} />
      <Sfx at={CDN} src="whoosh" volume={0.5} />
    </AbsoluteFill>
  );
};
