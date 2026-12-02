import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeInOut } from "../../../../../components/anim";
import { Caption } from "../../../../../components/Caption";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette } from "../../../../../palettes";
import { MONO } from "../../../../../theme";
import { CpuGauge, Formula, NodeBox, NoNode, PendingPod, SlotPod } from "../../../shared/Cluster";

const F1 = 66;
const ADD1 = 110;
const F2 = 156;
const ADD2 = 204;

export const HpaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const cpu = interpolate(frame, [10, 58, ADD1 + 4, ADD1 + 24, F2 - 10, F2 + 20], [30, 90, 90, 72, 72, 100], CL);
  return (
    <AbsoluteFill>
      <SceneHeader label="ACT 1 · HORIZONTAL POD AUTOSCALER" color={p.accent} title="12:01 PM: the rush" />
      <CpuGauge value={cpu} />
      <NodeBox index={0} at={-30} />
      <NodeBox index={1} at={-30} />
      <NoNode index={2} opacity={0.7} />
      <SlotPod node={0} slot={0} at={-30} name="shop-1" />
      <SlotPod node={1} slot={0} at={-30} name="shop-2" />
      <SlotPod node={0} slot={1} at={ADD1} name="shop-3" />
      <SlotPod node={1} slot={1} at={ADD1 + 6} name="shop-4" />
      <SlotPod node={0} slot={2} at={ADD2} name="shop-5" />
      <SlotPod node={1} slot={2} at={ADD2 + 6} name="shop-6" />
      <PendingPod x={250} at={ADD2 + 20} name="shop-7" />
      <PendingPod x={580} at={ADD2 + 28} name="shop-8" />

      {/* HPA loop badge */}
      <div style={{ position: "absolute", top: 1030, left: 80, right: 80, textAlign: "center", opacity: fadeInOut(frame, 20, ADD2 + 14) }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: "10px 22px", borderRadius: 16, backgroundColor: p.panel2, fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.ink }}>
          <span style={{ display: "inline-block", rotate: `${frame * 8}deg`, color: p.accent }}>⟳</span>
          HPA checks every 15s
        </span>
      </div>

      <Formula at={F1} top={1150} out={F2 - 12}>
        ceil(2 × 90% ÷ 50%) = ceil(3.6) = <span style={{ color: p.accent, fontSize: 60 }}>4</span>
      </Formula>
      <Formula at={F2} top={1150}>
        ceil(4 × 100% ÷ 50%) = <span style={{ color: p.accent, fontSize: 60 }}>8</span>
      </Formula>

      <Caption from={8} to={F1} top={1290}>
        Traffic explodes. CPU blows past the 50% target.
      </Caption>
      <Caption from={F1 + 4} to={400} top={1290}>
        <span style={{ fontFamily: MONO, fontSize: 29, color: p.muted }}>desiredReplicas = ceil(current × metric ÷ target)</span>
      </Caption>

      <Sfx at={10} src="whoosh" volume={0.45} />
      <Sfx at={F1} src="tick" volume={0.5} dur={10} />
      <Sfx at={ADD1} src="lock" volume={0.45} dur={15} />
      <Sfx at={F2} src="tick" volume={0.5} dur={10} />
      <Sfx at={ADD2} src="lock" volume={0.45} dur={15} />
      <Sfx at={ADD2 + 20} src="denied" volume={0.45} />
    </AbsoluteFill>
  );
};
