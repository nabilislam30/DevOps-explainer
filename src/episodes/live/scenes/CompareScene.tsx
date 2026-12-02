import { AbsoluteFill, useCurrentFrame } from "remotion";
import { appear, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const LEFT_AT = 12;
const RIGHT_AT = 40;
const LATENCY_AT = 78;
const PLATFORMS_AT = 104;

export const CompareScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const col = (x: number, at: number, title: string, color: string, rows: string[], live: boolean) => (
    <div
      style={{
        position: "absolute",
        top: 470,
        left: x,
        width: 450,
        height: 520,
        padding: "32px 30px",
        boxSizing: "border-box",
        borderRadius: 32,
        backgroundColor: p.panel,
        border: `4px solid ${live ? color : p.line}`,
        boxShadow: live ? `0 0 40px ${withAlpha(color, 0.25)}` : "none",
        ...appear(frame, at, 30),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {live ? (
          <div
            style={{
              padding: "4px 12px",
              borderRadius: 8,
              backgroundColor: color,
              color: "#FFFFFF",
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 24,
              opacity: Math.floor(frame / 15) % 2 === 0 ? 1 : 0.55,
            }}
          >
            ● LIVE
          </div>
        ) : null}
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 2, color }}>{title}</div>
      </div>
      {rows.map((r, i) => (
        <div
          key={r}
          style={{
            marginTop: i === 0 ? 34 : 22,
            fontFamily: DISPLAY,
            fontWeight: 500,
            fontSize: 42,
            lineHeight: 1.15,
            color: live ? p.ink : p.muted,
            opacity: fadeIn(frame, at + 10 + i * 8),
          }}
        >
          {r}
        </div>
      ))}
    </div>
  );

  return (
    <AbsoluteFill>
      <SceneHeader label="WHAT MAKES IT LIVE?" color={p.accent} title="Live vs. regular" />

      {col(80, LEFT_AT, "REGULAR", p.muted, ["Uploaded first", "Processed ahead of time", "Watch whenever"], false)}
      {col(550, RIGHT_AT, "STREAMING", p.accent, ["Sent as it happens", "Processed in real time", "Watched right now"], true)}

      <div
        style={{
          position: "absolute",
          top: 1010,
          left: 550,
          width: 450,
          textAlign: "center",
          padding: "14px 0",
          borderRadius: 18,
          border: `3px solid ${p.warn}`,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 28,
          color: p.warn,
          scale: String(pop(frame, LATENCY_AT)),
        }}
      >
        latency: a few seconds
      </div>

      <div style={{ position: "absolute", top: 1110, left: 80, right: 80, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ fontFamily: MONO, fontSize: 28, color: p.muted, opacity: fadeIn(frame, PLATFORMS_AT) }}>USED BY</div>
        {["YouTube Live", "TikTok Live", "Twitch"].map((t, i) => (
          <div
            key={t}
            style={{
              padding: "12px 22px",
              borderRadius: 16,
              backgroundColor: p.panel2,
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 34,
              color: p.ink,
              scale: String(pop(frame, PLATFORMS_AT + 6 + i * 6)),
            }}
          >
            {t}
          </div>
        ))}
      </div>

      <Caption from={PLATFORMS_AT + 10} to={400} top={1240}>
        Video sent over the internet <b style={{ color: p.accent }}>in real time.</b>
      </Caption>

      <Sfx at={LEFT_AT} src="tick" volume={0.45} dur={10} />
      <Sfx at={RIGHT_AT} src="tick" volume={0.5} dur={10} />
      <Sfx at={LATENCY_AT} src="ding" volume={0.35} dur={40} />
      {[0, 1, 2].map((i) => (
        <Sfx key={i} at={PLATFORMS_AT + 6 + i * 6} src="tick" volume={0.35} dur={8} />
      ))}
    </AbsoluteFill>
  );
};
