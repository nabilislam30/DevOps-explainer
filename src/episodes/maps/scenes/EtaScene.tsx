import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Check } from "../../../components/Icons";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";

const CARDS_AT = 34;
const RANK = 112;
const BEST = 140;

export const EtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const routes = [
    { name: "Highway", eta: 38, color: p.series[0], toll: false },
    { name: "Main roads", eta: 46, color: p.series[4], toll: false },
    { name: "Toll road", eta: 35, color: p.series[5], toll: true },
  ];

  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 4 · ETA" color={p.accent} title="Pick the fastest" />

      <div
        style={{
          position: "absolute",
          top: 455,
          left: 80,
          right: 80,
          padding: "22px 34px",
          borderRadius: 28,
          border: `4px solid ${p.accent}`,
          backgroundColor: p.containerFill,
          ...appear(frame, 6),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.accent }}>ETA SERVICE</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 40, color: p.ink, marginTop: 4 }}>
          live + past traffic → time for each route
        </div>
      </div>

      {routes.map((r, i) => {
        const at = CARDS_AT + i * 12;
        const eta = Math.round(interpolate(frame, [at, at + 28], [0, r.eta], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
        const filtered = r.toll && frame >= RANK + 6;
        const best = i === 0 && frame >= BEST;
        const loser = !best && frame >= BEST;
        return (
          <div
            key={r.name}
            style={{
              position: "absolute",
              top: 640 + i * 170,
              left: 80,
              right: 80,
              height: 150,
              padding: "0 36px",
              boxSizing: "border-box",
              borderRadius: 28,
              backgroundColor: p.panel,
              border: `4px solid ${best ? p.series[0] : p.line}`,
              boxShadow: best ? `0 0 40px ${p.series[0]}88` : "none",
              borderLeft: `16px solid ${r.color}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: filtered ? 0.3 : loser ? 0.5 : 1,
              ...(frame < at + 10 ? appear(frame, at, 30) : {}),
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: DISPLAY,
                  fontWeight: 700,
                  fontSize: 50,
                  color: p.ink,
                  textDecoration: filtered ? "line-through" : "none",
                }}
              >
                {r.name}
              </div>
              <div style={{ fontFamily: MONO, fontSize: 26, color: filtered ? p.danger : p.muted }}>
                {filtered ? "filtered: avoid tolls" : r.toll ? "has tolls" : best ? "BEST ROUTE" : "route option"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 70, color: best ? p.series[0] : p.ink }}>
                {eta} min
              </div>
              {best ? <Check size={64} color={p.safe} style={{ scale: String(pop(frame, BEST)) }} /> : null}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          top: 1160,
          left: 80,
          right: 80,
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 2,
          color: p.warn,
          scale: String(pop(frame, RANK)),
        }}
      >
        RANKER · avoid tolls · fastest first
      </div>

      <Caption from={BEST + 20} to={400} top={1260}>
        38 min. Arrives <b style={{ color: p.safe }}>7:18</b>. Flight’s at 7:40.
      </Caption>
      <Caption from={8} to={RANK} top={1260} color={p.muted}>
        Each route gets a predicted time.
      </Caption>
      <Caption from={RANK} to={BEST + 20} top={1260} color={p.muted}>
        A ranker applies her settings and sorts.
      </Caption>

      {routes.map((r, i) => (
        <Sfx key={r.name} at={CARDS_AT + i * 12} src="tick" volume={0.45} dur={10} />
      ))}
      <Sfx at={RANK + 6} src="denied" volume={0.35} />
      <Sfx at={BEST} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
