import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";
import { VideoFrame } from "../VideoFrame";

const RENDITIONS = [
  { q: "1080p", h: 96 },
  { q: "720p", h: 80 },
  { q: "480p", h: 64 },
  { q: "360p", h: 50 },
];
const SPLIT = 40;
const CHOP = 118;
const STRIP = { x: 250, w: 750 };
const SEGS = 4;

export const TranscodeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const chop = interpolate(frame, [CHOP, CHOP + 30], [0, 1], { ...CL, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const gap = 18 * chop;
  const segW = (STRIP.w - gap * (SEGS - 1)) / SEGS;

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 2 · TRANSCODE" color={p.accent} title="Versions & chunks" />

      {RENDITIONS.map((r, i) => {
        const at = SPLIT + i * 14;
        const k = interpolate(frame, [at, at + 18], [0, 1], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
        const top = 560 + i * 150;
        return (
          <div key={r.q} style={{ opacity: i === 0 ? fadeIn(frame, 6) : k, translate: `0px ${i === 0 ? 0 : (1 - k) * -150 * i}px` }}>
            <div
              style={{
                position: "absolute",
                left: 80,
                top: top + r.h / 2 - 22,
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 38,
                color: i === 0 ? p.accent : p.ink,
              }}
            >
              {r.q}
            </div>
            {Array.from({ length: SEGS }, (_, s) => (
              <div
                key={s}
                style={{
                  position: "absolute",
                  left: STRIP.x + s * (segW + gap),
                  top,
                  width: segW,
                  height: r.h,
                  borderRadius: s === 0 || chop > 0.05 ? 14 : 0,
                  overflow: "hidden",
                  border: `3px solid ${chop > 0.5 ? p.accent : withAlpha(p.accent, 0.4)}`,
                  backgroundColor: p.panel,
                  display: "flex",
                  gap: 6,
                  padding: 6,
                  boxSizing: "border-box",
                }}
              >
                {Array.from({ length: 3 }, (_, f) => (
                  <VideoFrame key={f} w={(r.h - 12) * 1.6} h={r.h - 12} style={{ flexShrink: 0 }} />
                ))}
              </div>
            ))}
            {chop > 0.5 ? (
              <div
                style={{
                  position: "absolute",
                  left: STRIP.x,
                  top: top + r.h + 6,
                  width: STRIP.w,
                  display: "flex",
                  justifyContent: "space-around",
                  fontFamily: MONO,
                  fontSize: 22,
                  color: p.muted,
                  opacity: fadeIn(frame, CHOP + 20),
                }}
              >
                {Array.from({ length: SEGS }, (_, s) => (
                  <span key={s}>seg {s + 1}</span>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}

      <Caption from={10} to={CHOP} top={1200}>
        YouTube makes a few versions of it, from <b style={{ color: p.accent }}>sharp HD</b> down to low quality…
      </Caption>
      <Caption from={CHOP} to={400} top={1200}>
        …and cuts each one into chunks <b style={{ color: p.accent }}>a few seconds long.</b>
      </Caption>

      {RENDITIONS.map((r, i) => (
        <Sfx key={r.q} at={SPLIT + i * 14} src="tick" volume={0.45} dur={10} />
      ))}
      <Sfx at={CHOP} src="whoosh" volume={0.4} />
      <Sfx at={CHOP + 26} src="stamp" volume={0.4} />
    </AbsoluteFill>
  );
};
