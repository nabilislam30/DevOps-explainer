import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { Callout, Floating, LessonHeader, Node, nodeHeight, slotXY } from "../parts";

const X = [80, 400, 720];
const NY = 470;
const SCAN = 60;
const ASK = 140;
const GROUP = 180;
const WAIT = 350;
const READY = 436;
const FLY = 450;
const DROP = 490;
const REMOVE = 575;

export const S6Ca: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const wait = interpolate(frame, [WAIT, READY - 6], [0, 1], CL);
  const unneeded = interpolate(frame, [DROP + 30, REMOVE - 6], [0, 1], CL);
  const machine = (i: number, isNew = false) => (
    <div
      key={i}
      style={{
        width: 120,
        height: 84,
        borderRadius: 14,
        border: `3px ${isNew ? "dashed" : "solid"} ${isNew ? p.accent : p.muted}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: 22,
        color: isNew ? p.accent : p.muted,
        scale: String(isNew ? pop(frame, GROUP + 60) : 1),
      }}
    >
      {isNew ? "+1" : "2 vCPU"}
    </div>
  );

  return (
    <AbsoluteFill>
      <LessonHeader step={6} of={7} label="CLUSTER AUTOSCALER" title="Adding machines: the Cluster Autoscaler" />

      <Node x={X[0]} y={NY} label="node-1" at={-20} pods={[{ name: "shop-1", at: -20 }, { name: "shop-3", at: -20 }, { name: "shop-5", at: -20 }]} />
      <Node x={X[1]} y={NY} label="node-2" at={-20} pods={[{ name: "shop-2", at: -20 }, { name: "shop-4", at: -20 }, { name: "shop-6", at: -20 }]} />
      {frame < READY ? (
        <div
          style={{
            position: "absolute",
            left: X[2],
            top: NY,
            width: 280,
            height: nodeHeight(3),
            borderRadius: 28,
            border: `4px dashed ${withAlpha(p.muted, 0.4)}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO,
            fontSize: 24,
            color: withAlpha(p.muted, 0.7),
          }}
        >
          no node yet
        </div>
      ) : null}
      <Node
        x={X[2]}
        y={NY}
        label="node-3"
        note="new"
        at={READY}
        slideFrom={320}
        hot={frame < FLY + 40}
        leave={REMOVE}
        pods={[{ name: "shop-7", at: FLY + 22, out: DROP }, { name: "shop-8", at: FLY + 30, out: DROP + 6 }]}
      />
      {frame < FLY + 22 ? <Floating x={140} y={NY + nodeHeight(3) + 14} at={-20} name="shop-7" to={slotXY(X[2], NY, 0)} flyAt={FLY} /> : null}
      {frame < FLY + 30 ? <Floating x={470} y={NY + nodeHeight(3) + 14} at={-20} name="shop-8" to={slotXY(X[2], NY, 1)} flyAt={FLY + 8} /> : null}

      {/* CA panel: scale up */}
      <div
        style={{
          position: "absolute",
          top: 1040,
          left: 60,
          right: 60,
          padding: "20px 26px",
          borderRadius: 26,
          backgroundColor: p.panel,
          border: `3px solid ${p.accent}`,
          opacity: fadeInOut(frame, 8, DROP - 4),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <svg width={40} height={40} viewBox="0 0 44 44">
            <circle cx={22} cy={22} r={19} fill="none" stroke={p.accent} strokeWidth={3} />
            <line x1={22} y1={22} x2={22 + 19 * Math.cos(frame / 5)} y2={22 + 19 * Math.sin(frame / 5)} stroke={p.accent} strokeWidth={4} strokeLinecap="round" />
          </svg>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.accent }}>Cluster Autoscaler (CA)</div>
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: 32, color: p.ink, marginTop: 10, opacity: fadeIn(frame, SCAN) }}>
          ⟳ Every <b>10s</b>: any Pending Pods? <span style={{ color: p.warn }}>Found 2.</span>
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: 32, color: p.ink, marginTop: 6, opacity: fadeIn(frame, ASK) }}>
          Would a new Node fit them? <b>Yes → ask the cloud.</b>
        </div>
        <div style={{ marginTop: 14, opacity: fadeIn(frame, GROUP) }}>
          <div style={{ fontFamily: MONO, fontSize: 24, color: p.muted }}>
            NODE GROUP = a set of identical machines · on AWS: an <span style={{ color: p.ink }}>Auto Scaling group</span>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
            {[0, 1].map((i) => machine(i))}
            {machine(2, true)}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, opacity: fadeIn(frame, WAIT) }}>
          <div style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: p.panel2 }}>
            <div style={{ width: `${wait * 100}%`, height: "100%", borderRadius: 7, backgroundColor: p.accent }} />
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink, whiteSpace: "nowrap" }}>minutes, not seconds (≈3–4 on Google Cloud)</div>
        </div>
      </div>

      {/* CA panel: scale down */}
      <div
        style={{
          position: "absolute",
          top: 1040,
          left: 60,
          right: 60,
          padding: "20px 26px",
          borderRadius: 26,
          backgroundColor: p.panel,
          border: `3px solid ${p.safe}`,
          opacity: fadeIn(frame, DROP),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.safe }}>WHEN TRAFFIC DROPS</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 32, lineHeight: 1.3, color: p.ink, marginTop: 8 }}>
          A Node whose Pods request <b>under 50%</b> of it, for <b>10 minutes</b>, is removed. You stop paying for it.
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12 }}>
          <div style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: p.panel2 }}>
            <div style={{ width: `${unneeded * 100}%`, height: "100%", borderRadius: 7, backgroundColor: p.safe }} />
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: p.ink }}>{(unneeded * 10).toFixed(0)}/10 min</div>
        </div>
      </div>

      <Callout level="SENIOR" top={1330} at={DROP + 30}>
        CA counts Pod <b>requests</b>, not real CPU usage. The other node autoscaler backed by SIG Autoscaling: <b>Karpenter</b>.
      </Callout>

      <Sfx at={SCAN} src="tick" volume={0.45} dur={10} />
      <Sfx at={ASK} src="notify" volume={0.45} dur={20} />
      <Sfx at={GROUP + 60} src="lock" volume={0.4} dur={15} />
      <Sfx at={WAIT} src="whoosh" volume={0.35} />
      <Sfx at={READY} src="ding" volume={0.45} dur={45} />
      <Sfx at={FLY} src="whoosh" volume={0.4} />
      <Sfx at={DROP} src="tick" volume={0.4} dur={10} />
      <Sfx at={REMOVE} src="whoosh" volume={0.45} />
    </AbsoluteFill>
  );
};
