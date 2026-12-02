import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fadeIn, pop, rise } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { LessonHeader } from "../parts";

const PARTS = [
  { token: "kubectl autoscale", means: "creates an HPA", at: 12 },
  { token: "deployment shop", means: "for the Deployment named “shop”", at: 58 },
  { token: "--cpu=50%", means: "target: average CPU at 50% of the request", at: 104 },
  { token: "--min=2", means: "never fewer than 2 Pods", at: 150 },
  { token: "--max=20", means: "never more than 20 Pods", at: 186 },
];

export const S4Command: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const current = [...PARTS].reverse().find((x) => frame >= x.at)?.token;
  return (
    <AbsoluteFill>
      <LessonHeader step={4} of={7} label="TRY IT" title="Set it up in one command" />
      <div
        style={{
          position: "absolute",
          top: 450,
          left: 60,
          right: 60,
          padding: "22px 24px",
          borderRadius: 22,
          backgroundColor: "#0B0B12",
          border: `3px solid ${p.line}`,
          fontFamily: MONO,
          fontSize: 23,
          whiteSpace: "pre",
          color: "#8A93A6",
          opacity: fadeIn(frame, 0),
        }}
      >
        <span style={{ color: "#8A93A6" }}>$ </span>
        {PARTS.map((x, i) => (
          <span key={x.token} style={{ color: x.token === current ? p.accent : "#E8EAF0", fontWeight: x.token === current ? 700 : 400 }}>
            {x.token}
            {i < PARTS.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
      {PARTS.map((x, i) => (
        <div
          key={x.token}
          style={{
            position: "absolute",
            top: 590 + i * 140,
            left: 80,
            right: 80,
            height: 120,
            padding: "0 26px",
            boxSizing: "border-box",
            borderRadius: 24,
            backgroundColor: p.panel,
            border: `3px solid ${x.token === current ? p.accent : p.line}`,
            display: "flex",
            alignItems: "center",
            gap: 24,
            opacity: fadeIn(frame, x.at),
            translate: rise(frame, x.at, 20),
          }}
        >
          <div style={{ minWidth: 330, fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.accent }}>{x.token}</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 32, lineHeight: 1.2, color: p.ink }}>{x.means}</div>
        </div>
      ))}
      <div style={{ position: "absolute", top: 1310, left: 80, right: 80, textAlign: "center", scale: String(pop(frame, 220)) }}>
        <span style={{ display: "inline-block", padding: "10px 20px", borderRadius: 14, border: `3px solid ${p.warn}`, fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.warn }}>
          kubectl 1.34+ · older versions: --cpu-percent=50
        </span>
      </div>
      {PARTS.map((x) => (
        <Sfx key={x.token} at={x.at} src="tick" volume={0.4} dur={10} />
      ))}
    </AbsoluteFill>
  );
};
