import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn } from "../../../../../components/anim";
import { Caption } from "../../../../../components/Caption";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../../../palettes";
import { MONO } from "../../../../../theme";
import { CpuGauge, NodeBox, NoNode, PendingPod, SLOT_H, slotPos, SlotPod } from "../../../shared/Cluster";

const SCAN = 28;
const ASK = 56;
const FF = 78;
const READY = 150;
const FLY = 172;

export const CaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const cpu = interpolate(frame, [FLY + 20, FLY + 50], [100, 75], CL);
  const ff = interpolate(frame, [FF, READY - 4], [0, 1], CL);
  const minutes = ff * 3.5;
  const steps = [
    { at: SCAN, text: "checks every 10s → finds 2 Pending Pods", color: p.warn },
    { at: ASK, text: "asks the node group: +1 node", color: p.ink },
    { at: READY, text: "node-3 Ready → Pods scheduled ✓", color: p.safe },
  ];
  const land = (slot: number) => {
    const s = slotPos(2, slot);
    return { x: s.x, y: s.y + (SLOT_H - 86) / 2 };
  };

  return (
    <AbsoluteFill>
      <SceneHeader label="ACT 2 · CLUSTER AUTOSCALER" color={p.accent} title="Add a machine" />
      <CpuGauge value={cpu} />
      <NodeBox index={0} at={-30} />
      <NodeBox index={1} at={-30} />
      {frame < READY + 6 ? <NoNode index={2} opacity={0.7 * (1 - fadeIn(frame, READY - 6, 10))} /> : null}
      <NodeBox index={2} at={READY} slide={320} hot={frame < FLY + 40} label="node-3 (new)" />
      {[0, 1].map((n) => [0, 1, 2].map((s) => <SlotPod key={`${n}${s}`} node={n} slot={s} at={-30} name={`shop-${s * 2 + n + 1}`} />))}
      <PendingPod x={250} at={-30} name="shop-7" flyTo={land(0)} flyAt={FLY} />
      <PendingPod x={580} at={-30} name="shop-8" flyTo={land(1)} flyAt={FLY + 8} />

      {/* Cluster Autoscaler panel */}
      <div
        style={{
          position: "absolute",
          top: 1140,
          left: 80,
          right: 80,
          padding: "22px 28px",
          borderRadius: 26,
          backgroundColor: p.panel,
          border: `3px solid ${p.accent}`,
          opacity: fadeIn(frame, 8),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
          <svg width={44} height={44} viewBox="0 0 44 44">
            <circle cx={22} cy={22} r={19} fill="none" stroke={p.accent} strokeWidth={3} />
            <circle cx={22} cy={22} r={10} fill="none" stroke={withAlpha(p.accent, 0.5)} strokeWidth={3} />
            <line x1={22} y1={22} x2={22 + 19 * Math.cos(frame / 5)} y2={22 + 19 * Math.sin(frame / 5)} stroke={p.accent} strokeWidth={4} strokeLinecap="round" />
          </svg>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 30, color: p.accent }}>Cluster Autoscaler</div>
        </div>
        {steps.map((s) => (
          <div key={s.text} style={{ fontFamily: MONO, fontSize: 27, lineHeight: 1.5, color: s.color, opacity: fadeIn(frame, s.at) }}>
            → {s.text}
          </div>
        ))}
        {/* provisioning wait */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8, opacity: fadeIn(frame, FF) * (frame < READY ? 1 : 0.5) }}>
          <div style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: p.panel2 }}>
            <div style={{ width: `${ff * 100}%`, height: "100%", borderRadius: 7, backgroundColor: p.accent }} />
          </div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, color: p.ink, width: 390, whiteSpace: "nowrap" }}>
            +{minutes.toFixed(1)} min · GCE: 3–4 min
          </div>
        </div>
      </div>

      <Caption from={READY + 40} to={400} top={1480} size={44}>
        Spike → Pods running: usually <b style={{ color: p.accent }}>~5 minutes.</b>
      </Caption>
      <div style={{ position: "absolute", top: 1560, left: 80, right: 80, textAlign: "center", fontFamily: MONO, fontSize: 24, color: p.muted, opacity: fadeIn(frame, 236) }}>
        The other node autoscaler backed by SIG Autoscaling: Karpenter
      </div>

      <Sfx at={SCAN} src="tick" volume={0.5} dur={10} />
      <Sfx at={ASK} src="notify" volume={0.5} dur={20} />
      <Sfx at={FF} src="whoosh" volume={0.4} />
      <Sfx at={READY} src="ding" volume={0.45} dur={45} />
      <Sfx at={FLY} src="whoosh" volume={0.4} />
    </AbsoluteFill>
  );
};
