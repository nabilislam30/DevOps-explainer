import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop, rise } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { CpuGauge, MiniPod } from "../../../shared/Cluster";
import { Big, Callout, LessonHeader } from "../parts";

const B = 180; // beat B: the loop
const C = 380; // beat C: the formula
const L2 = 510;
const L3 = 580;
const L4 = 630;

export const S3Hpa: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const aOut = interpolate(frame, [B - 12, B], [1, 0], CL);
  const vGrow = interpolate(frame, [70, 110], [1, 1.6], CL);
  const box = (x: number, w: number, at: number, title: string, sub: string, hot = false) => (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 470,
        width: w,
        height: 170,
        borderRadius: 24,
        backgroundColor: p.panel,
        border: `4px solid ${hot ? p.accent : p.line}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        scale: String(pop(frame, at)),
      }}
    >
      <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, lineHeight: 1.1, color: hot ? p.accent : p.ink }}>{title}</div>
      <div style={{ fontFamily: MONO, fontSize: 21, color: p.muted, marginTop: 6 }}>{sub}</div>
    </div>
  );
  const arrow = (x: number, at: number) => (
    <div style={{ position: "absolute", left: x, top: 528, fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.muted, opacity: fadeIn(frame, at) }}>→</div>
  );
  const fline = (at: number, text: React.ReactNode, size = 40, color = p.ink) => (
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, opacity: fadeIn(frame, at), translate: rise(frame, at, 16), marginTop: 10 }}>{text}</div>
  );

  return (
    <AbsoluteFill>
      <LessonHeader step={3} of={7} label="HORIZONTAL POD AUTOSCALER" title="How the HPA decides" />

      {/* Beat A: horizontal vs vertical */}
      <div style={{ opacity: aOut }}>
        {[
          { x: 80, title: "HORIZONTAL ✓", sub: "more copies · this is HPA", c: p.accent },
          { x: 560, title: "VERTICAL", sub: "a bigger Pod · not HPA", c: p.muted },
        ].map((col, i) => (
          <div
            key={col.title}
            style={{
              position: "absolute",
              left: col.x,
              top: 440,
              width: 440,
              height: 440,
              borderRadius: 30,
              backgroundColor: p.panel,
              border: `4px solid ${i === 0 ? col.c : p.line}`,
              opacity: fadeIn(frame, 8 + i * 8),
            }}
          >
            <div style={{ padding: "20px 24px", fontFamily: MONO, fontWeight: 700, fontSize: 28, color: col.c }}>{col.title}</div>
            {i === 0 ? (
              <div style={{ position: "absolute", left: 40, top: 120, display: "flex", gap: 14 }}>
                {[0, 1, 2].map((k) => (
                  <div key={k} style={{ scale: String(k === 0 ? 1 : pop(frame, 60 + k * 14)) }}>
                    <MiniPod size={110} status="running" />
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ position: "absolute", left: 160, top: 150, scale: String(vGrow), transformOrigin: "center" }}>
                <MiniPod size={110} status="running" />
              </div>
            )}
            <div style={{ position: "absolute", bottom: 26, left: 24, right: 24, fontFamily: DISPLAY, fontSize: 32, color: p.ink, opacity: fadeIn(frame, 90) }}>{col.sub}</div>
          </div>
        ))}
        <Big top={930} at={14} to={B} size={56}>
          <span style={{ color: p.accent }}>HPA</span> = <b>H</b>orizontal <b>P</b>od <b>A</b>utoscaler
        </Big>
      </div>

      {/* Beat B: the control loop */}
      <div style={{ opacity: fadeInOut(frame, B, C) }}>
        {box(60, 190, B + 4, "Pods", "use CPU")}
        {arrow(256, B + 14)}
        {box(296, 210, B + 20, "Metrics Server", "measures it")}
        {arrow(512, B + 30)}
        {box(552, 170, B + 36, "HPA", "every 15s ⟳", true)}
        {arrow(728, B + 46)}
        {box(768, 252, B + 52, "Deployment", "sets # Pods")}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 0 }}>
          <div style={{ position: "relative", top: 290 }}>
            <CpuGauge value={interpolate(frame, [B + 70, B + 120], [30, 90], CL)} at={B + 64} />
          </div>
        </div>
        <div style={{ position: "absolute", top: 860, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontSize: 40, lineHeight: 1.3, color: p.ink, opacity: fadeIn(frame, B + 130) }}>
          CPU is measured as a <b style={{ color: p.accent }}>% of each Pod’s request.</b>
          <div style={{ fontFamily: MONO, fontSize: 30, color: p.muted, marginTop: 8 }}>90% of a 500m request ≈ 450m in use</div>
        </div>
      </div>

      {/* Beat C: the formula, worked */}
      <div
        style={{
          position: "absolute",
          top: 450,
          left: 70,
          right: 70,
          padding: "26px 30px",
          borderRadius: 30,
          backgroundColor: p.panel,
          border: `4px solid ${p.accent}`,
          opacity: fadeIn(frame, C),
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 2, color: p.muted }}>THE ONE SUM HPA DOES</div>
        {fline(C + 6, <>desired = ⌈ current Pods × current CPU ÷ target ⌉</>, 29, p.ink)}
        {fline(L2, <>= ⌈ 2 × 90% ÷ 50% ⌉</>)}
        {fline(L3, <>= ⌈ 3.6 ⌉</>)}
        {fline(L4, <span style={{ color: p.accent, fontSize: 60 }}>= 4 Pods</span>)}
        <div style={{ fontFamily: DISPLAY, fontSize: 28, color: p.muted, marginTop: 12, opacity: fadeIn(frame, L3 + 10) }}>⌈ ⌉ means “round up”</div>
      </div>
      <div style={{ position: "absolute", top: 930, left: 80, right: 80, display: "flex", justifyContent: "center", gap: 18, opacity: fadeIn(frame, C + 20) }}>
        {[0, 1, 2, 3].map((k) => (
          <div key={k} style={{ scale: String(k < 2 ? 1 : pop(frame, L4 + 6 + (k - 2) * 8)) }}>
            <MiniPod size={96} status="running" flash={k >= 2 ? interpolate(frame, [L4 + 6, L4 + 26], [0, 1], CL) : 0} />
          </div>
        ))}
      </div>
      <Callout level="MID-LEVEL" top={1080} at={L4 + 14}>
        No CPU request set? HPA <b>can’t calculate CPU utilisation</b> for that Pod, so it won’t scale on CPU.
      </Callout>
      <Callout level="SENIOR" top={1290} at={L4 + 40}>
        Changes within <b>10%</b> are ignored (tolerance). Scaling <b>down</b> waits <b>5 min</b> (stabilisation window).
      </Callout>

      <Sfx at={60} src="lock" volume={0.4} dur={15} />
      <Sfx at={B} src="whoosh" volume={0.4} />
      <Sfx at={B + 36} src="tick" volume={0.45} dur={10} />
      <Sfx at={C} src="whoosh" volume={0.35} />
      <Sfx at={L2} src="tick" volume={0.4} dur={10} />
      <Sfx at={L3} src="tick" volume={0.4} dur={10} />
      <Sfx at={L4} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
