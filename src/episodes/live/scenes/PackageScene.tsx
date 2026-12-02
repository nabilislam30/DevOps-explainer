import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Check } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const LINES = ["#EXTM3U", "#EXT-X-TARGETDURATION:4", "segment_101.ts", "segment_102.ts", "segment_103.ts"];
const TYPE_AT = 16;
const DEVICES = 140;

export const PackageScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const lineY = (i: number) => 560 + i * 62;
  const chunkY = (k: number) => 470 + k * 140;

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 3 · PACKAGE" color={p.accent} title="HLS" sub="HTTP LIVE STREAMING" />

      {/* playlist */}
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 80,
          width: 560,
          height: 420,
          padding: "26px 30px",
          boxSizing: "border-box",
          borderRadius: 28,
          backgroundColor: p.panel,
          border: `4px solid ${p.series[1]}`,
          ...appear(frame, 6),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.series[1] }}>playlist.m3u8</div>
      </div>
      {LINES.map((l, i) => {
        const at = TYPE_AT + i * 10;
        const chars = Math.round(interpolate(frame, [at, at + 10], [0, l.length], CL));
        return (
          <div
            key={l}
            style={{
              position: "absolute",
              top: lineY(i),
              left: 110,
              fontFamily: MONO,
              fontSize: 30,
              color: i < 2 ? p.muted : p.ink,
            }}
          >
            {l.slice(0, chars)}
          </div>
        );
      })}

      {/* chunks */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {[0, 1, 2].map((k) => {
          const at = TYPE_AT + (k + 2) * 10 + 12;
          const prog = interpolate(frame, [at, at + 16], [0, 1], CL);
          const y1 = lineY(k + 2) + 20;
          const y2 = chunkY(k) + 55;
          return (
            <path
              key={k}
              d={`M480,${y1} C600,${y1} 600,${y2} 700,${y2}`}
              fill="none"
              stroke={p.accent}
              strokeWidth={4}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - prog}
            />
          );
        })}
      </svg>
      {[0, 1, 2].map((k) => (
        <div
          key={k}
          style={{
            position: "absolute",
            top: chunkY(k),
            left: 700,
            width: 300,
            height: 110,
            borderRadius: 20,
            background: `linear-gradient(135deg, ${p.series[2]}, ${p.accent})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 32,
            color: "#FFFFFF",
            scale: String(pop(frame, TYPE_AT + (k + 2) * 10 + 22)),
          }}
        >
          {101 + k}.ts
        </div>
      ))}

      {/* devices */}
      <div style={{ position: "absolute", top: 960, left: 80, right: 80, display: "flex", justifyContent: "space-between" }}>
        {["Phone", "Laptop", "TV", "Tablet"].map((d, i) => (
          <div
            key={d}
            style={{
              width: 200,
              padding: "20px 0",
              borderRadius: 24,
              backgroundColor: p.panel,
              border: `3px solid ${p.line}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              scale: String(pop(frame, DEVICES + i * 8)),
            }}
          >
            <Check size={54} color={p.safe} />
            <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 36, color: p.ink }}>{d}</div>
          </div>
        ))}
      </div>

      <Caption from={10} to={DEVICES - 4} top={1200}>
        A <b style={{ color: p.series[1] }}>playlist</b>, plus the <b style={{ color: p.accent }}>chunks</b> it points to.
      </Caption>
      <Caption from={DEVICES - 4} to={400} top={1200}>
        Almost every device can play it.
      </Caption>

      {LINES.map((l, i) => (
        <Sfx key={l} at={TYPE_AT + i * 10} src="tick" volume={0.3} dur={8} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={i} at={DEVICES + i * 8} src="tick" volume={0.4} dur={8} />
      ))}
    </AbsoluteFill>
  );
};
