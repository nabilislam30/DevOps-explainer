import { AbsoluteFill, useCurrentFrame } from "remotion";
import { appear, fadeIn, pop } from "../../../components/anim";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const CARD_AT = [34, 92, 146];
const FOOT_AT = 196;

export const ProtocolsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();

  const cards = [
    {
      name: "RTMP",
      dir: "IN",
      color: p.series[1],
      body: (
        <>
          Real-Time Messaging Protocol. Born at <b style={{ color: p.ink }}>Macromedia</b> for Flash; now carries the stream{" "}
          <b style={{ color: p.ink }}>into</b> the platform.
        </>
      ),
      note: "Video calls (e.g. Skype) use RTC instead, for even lower latency.",
      h: 320,
    },
    {
      name: "HLS",
      dir: "OUT",
      color: p.accent,
      body: (
        <>
          HTTP Live Streaming. <b style={{ color: p.ink }}>H.264 / H.265</b> video. The format{" "}
          <b style={{ color: p.ink }}>Apple devices</b> play.
        </>
      ),
      h: 200,
    },
    {
      name: "DASH",
      dir: "OUT",
      color: p.series[2],
      body: (
        <>
          Dynamic Adaptive Streaming over HTTP. The alternative, but <b style={{ color: p.ink }}>no native Apple support.</b>
        </>
      ),
      h: 200,
    },
  ];
  const tops = [455, 795, 1015];

  return (
    <AbsoluteFill>
      <SceneHeader label="THE PROTOCOLS" color={p.accent} title="RTMP, HLS, DASH" />

      {cards.map((c, i) => (
        <div
          key={c.name}
          style={{
            position: "absolute",
            top: tops[i],
            left: 80,
            right: 80,
            height: c.h,
            padding: "24px 34px",
            boxSizing: "border-box",
            borderRadius: 30,
            backgroundColor: p.panel,
            border: `4px solid ${p.line}`,
            borderLeft: `14px solid ${c.color}`,
            boxShadow: `0 0 30px ${withAlpha(c.color, 0.12)}`,
            ...appear(frame, CARD_AT[i], 30),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 56, color: c.color }}>{c.name}</div>
            <div
              style={{
                padding: "4px 14px",
                borderRadius: 10,
                border: `3px solid ${c.color}`,
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 24,
                color: c.color,
              }}
            >
              {c.dir === "IN" ? "STREAMER → PLATFORM" : "PLATFORM → VIEWERS"}
            </div>
          </div>
          <div style={{ fontFamily: DISPLAY, fontSize: 35, lineHeight: 1.25, color: p.muted, marginTop: 10 }}>{c.body}</div>
          {c.note ? (
            <div style={{ fontFamily: MONO, fontSize: 24, color: p.warn, marginTop: 12, opacity: fadeIn(frame, CARD_AT[i] + 24) }}>
              {c.note}
            </div>
          ) : null}
        </div>
      ))}

      <div style={{ position: "absolute", top: 1245, left: 80, right: 80, textAlign: "center" }}>
        <span
          style={{
            display: "inline-block",
            padding: "14px 26px",
            borderRadius: 18,
            border: `3px solid ${p.safe}`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 30,
            color: p.safe,
            scale: String(pop(frame, FOOT_AT)),
          }}
        >
          HLS + DASH both support adaptive bitrate
        </span>
      </div>

      {CARD_AT.map((a) => (
        <Sfx key={a} at={a} src="whoosh" volume={0.35} />
      ))}
      <Sfx at={FOOT_AT} src="ding" volume={0.4} dur={40} />
    </AbsoluteFill>
  );
};
