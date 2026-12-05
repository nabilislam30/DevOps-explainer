import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { MONO } from "../../../theme";

const FIRE = 48;
const WALL = 72;
const REBUILD = 165;
const HEALED = 240;
const BAD = 3; // index of the cell that fails

export const TestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const burning = frame >= FIRE && frame < HEALED;
  const flame = burning ? 0.6 + 0.4 * random(`flame-${Math.floor(frame / 2)}`) : 0;
  const healthy = burning ? 5 : 6;
  const rebuild = interpolate(frame, [REBUILD, HEALED - 5], [0, 1], CL);

  return (
    <AbsoluteFill>
      <SceneHeader label="THE TEST" color={p.warn} title="A cell catches fire" />
      <div
        style={{
          position: "absolute",
          top: 400,
          left: 80,
          fontFamily: MONO,
          fontSize: 32,
          letterSpacing: 3,
          color: p.muted,
          opacity: fadeIn(frame, 10),
        }}
      >
        HEALTHY CELLS:{" "}
        <span style={{ color: healthy === 6 ? p.safe : p.warn, fontWeight: 700 }}>{healthy} / 6</span>
      </div>

      {Array.from({ length: 6 }, (_, k) => {
        const col = k % 2;
        const row = Math.floor(k / 2);
        const bad = k === BAD && burning;
        const left = 80 + col * 480;
        const top = 480 + row * 235;
        return (
          <div key={k}>
            {k === BAD ? (
              <div
                style={{
                  position: "absolute",
                  left: left - 16,
                  top: top - 16,
                  width: 472,
                  height: 237,
                  borderRadius: 40,
                  border: `8px solid ${p.ink}`,
                  boxShadow: `0 0 34px ${p.accent}, inset 0 0 24px ${withAlpha(p.accent, 0.5)}`,
                  opacity: frame >= WALL && frame < HEALED ? 1 : 0,
                  scale: String(interpolate(frame, [WALL, WALL + 10], [1.15, 1], CL)),
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: -26,
                    left: 30,
                    padding: "4px 14px",
                    borderRadius: 10,
                    backgroundColor: p.ink,
                    color: p.bg,
                    fontFamily: MONO,
                    fontWeight: 700,
                    fontSize: 26,
                    letterSpacing: 2,
                  }}
                >
                  BLAST WALL
                </div>
              </div>
            ) : null}
            <div
              style={{
                position: "absolute",
                left,
                top,
                width: 440,
                height: 205,
                padding: "22px 28px",
                boxSizing: "border-box",
                borderRadius: 28,
                border: `4px solid ${bad ? p.danger : p.line}`,
                backgroundColor: bad ? withAlpha(p.danger, 0.12 + 0.2 * flame) : p.panel,
                boxShadow: bad ? `0 0 ${40 * flame}px ${p.danger}` : "none",
                scale: String(pop(frame, k * 4)),
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: p.ink }}>
                  CELL {k + 1}
                </div>
                <div
                  style={{
                    padding: "4px 14px",
                    borderRadius: 10,
                    fontFamily: MONO,
                    fontWeight: 700,
                    fontSize: 24,
                    color: bad ? p.ink : p.bg,
                    backgroundColor: bad ? p.danger : p.safe,
                  }}
                >
                  {bad ? (frame >= REBUILD ? "REBUILDING" : "DOWN") : "OK"}
                </div>
              </div>
              {/* players in this cell */}
              <div style={{ display: "flex", gap: 12, marginTop: 30 }}>
                {Array.from({ length: 9 }, (_, j) => (
                  <div
                    key={j}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: bad ? p.panel3 : p.safe,
                      opacity: bad ? 0.6 : 0.5 + 0.5 * Math.abs(Math.sin(frame / 9 + j + k)),
                    }}
                  />
                ))}
              </div>
              {k === BAD && frame >= REBUILD && frame < HEALED ? (
                <div style={{ marginTop: 22, height: 16, borderRadius: 8, backgroundColor: p.line, overflow: "hidden" }}>
                  <div style={{ width: `${rebuild * 100}%`, height: "100%", backgroundColor: p.warn }} />
                </div>
              ) : null}
              {k === BAD && burning && frame < REBUILD ? (
                <div style={{ marginTop: 18, fontFamily: MONO, fontSize: 26, color: p.warn }}>bad deploy</div>
              ) : null}
            </div>
          </div>
        );
      })}

      <Caption from={36} to={150} top={1240}>
        A bad deploy takes out one cell…
      </Caption>
      <Caption from={150} to={400} top={1240}>
        …the damage <b style={{ color: p.accent }}>stays inside it.</b> Everyone else keeps playing.
      </Caption>

      <Sfx at={FIRE} src="denied" volume={0.5} />
      <Sfx at={WALL} src="stamp" volume={0.5} />
      <Sfx at={WALL + 30} src="ding" volume={0.4} dur={45} />
      <Sfx at={HEALED} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
