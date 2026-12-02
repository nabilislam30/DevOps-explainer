import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, rise } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { LessonHeader } from "../parts";

const STEPS = [
  { t: "Traffic spikes", s: "Black Friday hits", c: "danger" },
  { t: "HPA adds Pods", s: "checks every 15s", c: "accent" },
  { t: "No room → Pods Pending", s: "insufficient cpu", c: "warn" },
  { t: "CA adds a Node", s: "≈3–4 min on Google Cloud", c: "accent" },
  { t: "Pods Running", s: "customers served", c: "safe" },
] as const;
const JL = 120;
const RECAP = 340;

export const S7Recap: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const col = (c: (typeof STEPS)[number]["c"]) => ({ danger: p.danger, accent: p.accent, warn: p.warn, safe: p.safe })[c];
  const dim = interpolate(frame, [JL - 6, JL + 6], [1, 0.35], CL);
  return (
    <AbsoluteFill>
      <LessonHeader step={7} of={7} label="RECAP" title="Putting it together" />

      <div style={{ position: "absolute", top: 400, left: 80, right: 80, opacity: dim }}>
        {STEPS.map((st, i) => (
          <div key={st.t} style={{ display: "flex", alignItems: "center", gap: 22, height: 104, opacity: fadeIn(frame, 8 + i * 18), translate: rise(frame, 8 + i * 18, 16) }}>
            <div style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: col(st.c), color: p.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 700, fontSize: 26, flexShrink: 0 }}>
              {i + 1}
            </div>
            <div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.ink }}>{st.t}</div>
              <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted }}>{st.s}</div>
            </div>
          </div>
        ))}
        <div style={{ position: "absolute", right: 0, top: 30, height: 460, width: 8, borderRadius: 4, backgroundColor: p.accent, opacity: fadeIn(frame, 100) }} />
        <div style={{ position: "absolute", right: 24, top: 220, fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.accent, textAlign: "right", opacity: fadeIn(frame, 100) }}>
          ≈ 5 min
          <div style={{ fontFamily: MONO, fontSize: 20, color: p.muted }}>usually</div>
        </div>
      </div>

      {/* John Lewis */}
      <div
        style={{
          position: "absolute",
          top: 960,
          left: 60,
          right: 60,
          padding: "26px 30px",
          borderRadius: 28,
          backgroundColor: p.panel,
          border: `4px solid ${p.accent}`,
          opacity: fadeInOut(frame, JL, RECAP),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: p.accent }}>REAL WORLD · JOHN LEWIS (UK)</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 33, lineHeight: 1.35, color: p.ink, marginTop: 10 }}>
          “…certain workloads burst up to <b>several hundred Pods</b> — numbers that exceeded the typical number of Nodes… This led to new Node creation — therefore <b style={{ color: p.warn }}>slower Pod autoscaling</b>…”
        </div>
        <div style={{ fontFamily: MONO, fontSize: 20, color: p.muted, marginTop: 12 }}>Live load testing of johnlewis.com · Google Cloud blog</div>
      </div>

      {/* Recap */}
      <div style={{ position: "absolute", top: 980, left: 80, right: 80, opacity: fadeIn(frame, RECAP) }}>
        {[
          { a: "HPA", b: "adds Pods", c: p.accent },
          { a: "CA", b: "adds Nodes", c: p.accent },
        ].map((r, i) => (
          <div key={r.a} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: p.ink, opacity: fadeIn(frame, RECAP + i * 16) }}>
            <span style={{ color: r.c }}>{r.a}</span> {r.b}.
          </div>
        ))}
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, lineHeight: 1.15, color: p.ink, marginTop: 22, opacity: fadeIn(frame, RECAP + 44) }}>
          Load test <span style={{ color: p.safe }}>before</span> Black Friday, not during it.
        </div>
      </div>

      {STEPS.map((s, i) => (
        <Sfx key={s.t} at={8 + i * 18} src="tick" volume={0.35} dur={8} />
      ))}
      <Sfx at={JL} src="whoosh" volume={0.4} />
      <Sfx at={RECAP} src="ding" volume={0.4} dur={40} />
      <Sfx at={RECAP + 44} src="boom" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
