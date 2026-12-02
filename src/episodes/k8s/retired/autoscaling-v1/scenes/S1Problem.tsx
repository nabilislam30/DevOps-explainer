import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { Big, LessonHeader, Src } from "../parts";

const SITES = [
  { domain: "argos.co.uk", name: "Argos", state: "busy" },
  { domain: "tesco.com", name: "Tesco", state: "queue" },
  { domain: "currys.co.uk", name: "Currys", state: "queue" },
  { domain: "boots.com", name: "Boots", state: "down" },
];
const BREAK = 92;
const NOW = 200;
const ASK = 300;

export const S1Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const beatA = interpolate(frame, [NOW - 12, NOW], [1, 0], CL);
  const bn = interpolate(frame, [NOW + 6, NOW + 50], [0, 1.3], { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill>
      <LessonHeader step={1} of={7} label="THE PROBLEM" title="Why Black Friday breaks websites" />

      {/* Beat A: UK Black Friday 2014 */}
      <div style={{ opacity: beatA }}>
        <div style={{ position: "absolute", top: 450, left: 80, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: p.danger, opacity: fadeIn(frame, 8) }}>
          28 NOV 2014 · UK BLACK FRIDAY
        </div>
        {SITES.map((s, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const broken = frame >= BREAK + i * 6;
          const spin = (frame * 12) % 360;
          return (
            <div
              key={s.name}
              style={{
                position: "absolute",
                left: 80 + col * 470,
                top: 510 + row * 290,
                width: 450,
                height: 265,
                borderRadius: 24,
                overflow: "hidden",
                backgroundColor: p.panel,
                border: `3px solid ${broken ? p.danger : p.line}`,
                scale: String(pop(frame, 16 + i * 10)),
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", backgroundColor: p.panel2 }}>
                {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
                  <div key={c} style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: c }} />
                ))}
                <div style={{ marginLeft: 8, flex: 1, padding: "4px 12px", borderRadius: 8, backgroundColor: p.panel, fontFamily: MONO, fontSize: 19, color: p.muted }}>{s.domain}</div>
              </div>
              <div style={{ padding: "16px 20px" }}>
                <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>{s.name}</div>
                {!broken ? (
                  <div style={{ marginTop: 18, width: 46, height: 46, borderRadius: 23, border: `6px solid ${p.line}`, borderTopColor: p.accent, rotate: `${spin}deg` }} />
                ) : s.state === "queue" ? (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontFamily: DISPLAY, fontSize: 28, color: p.warn }}>You’re in a queue…</div>
                    <div style={{ marginTop: 10, height: 14, borderRadius: 7, backgroundColor: p.panel2 }}>
                      <div style={{ width: `${8 + ((frame - BREAK) % 90) / 30}%`, height: "100%", borderRadius: 7, backgroundColor: p.warn }} />
                    </div>
                  </div>
                ) : s.state === "busy" ? (
                  <div style={{ marginTop: 12, fontFamily: DISPLAY, fontSize: 28, lineHeight: 1.25, color: p.danger }}>“very high volume of visitors”</div>
                ) : (
                  <div style={{ marginTop: 12, fontFamily: DISPLAY, fontSize: 28, color: p.danger }}>⚠ Site struggling</div>
                )}
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", top: 1110, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, color: p.ink, opacity: fadeIn(frame, 140) }}>
          Online queues of <span style={{ color: p.warn }}>up to an hour</span>
        </div>
        <Src top={1180} at={140}>The Drum · ITPro · HuffPost UK (Nov 2014) · screens recreated</Src>
      </div>

      {/* Beat B: Black Friday 2026 */}
      <div style={{ position: "absolute", top: 480, left: 80, right: 80, textAlign: "center", opacity: fadeInOut(frame, NOW, ASK + 4) }}>
        <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 3, color: p.accent }}>BLACK FRIDAY 2026 · UK</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 220, lineHeight: 1.05, color: p.ink, textShadow: `0 0 60px ${withAlpha(p.accent, 0.4)}` }}>£{bn.toFixed(1)}bn</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 46, color: p.ink }}>spent online in a single day</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 34, color: p.muted, marginTop: 10 }}>the UK’s biggest online spending day on record</div>
        <div style={{ fontFamily: MONO, fontSize: 20, color: p.muted, marginTop: 14 }}>Adobe · via Retail Week</div>
      </div>

      {/* Beat C */}
      <Big top={560} at={ASK} size={72}>
        How do sites survive a spike like that?
      </Big>
      <Big top={860} at={ASK + 44} size={96}>
        On Kubernetes: <span style={{ color: p.accent }}>autoscaling.</span>
      </Big>

      {SITES.map((s, i) => (
        <Sfx key={s.name} at={16 + i * 10} src="tick" volume={0.35} dur={8} />
      ))}
      <Sfx at={BREAK} src="denied" volume={0.45} />
      <Sfx at={NOW} src="whoosh" volume={0.45} />
      <Sfx at={NOW + 50} src="ding" volume={0.4} dur={40} />
      <Sfx at={ASK + 44} src="boom" volume={0.5} dur={45} />
    </AbsoluteFill>
  );
};
