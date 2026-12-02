import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fadeIn } from "../../../../../components/anim";
import { Caption } from "../../../../../components/Caption";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette } from "../../../../../palettes";
import { Chip, CpuGauge, NodeBox, NoNode, SlotPod } from "../../../shared/Cluster";

export const CalmScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill>
      <SceneHeader label="11:59 AM · NOVA KICKS (FICTIONAL)" color={p.accent} title="The calm before" />
      <CpuGauge value={30} at={6} />
      <NodeBox index={0} at={10} />
      <NodeBox index={1} at={16} />
      <NoNode index={2} opacity={fadeIn(frame, 30) * 0.7} />
      <SlotPod node={0} slot={0} at={26} name="shop-1" />
      <SlotPod node={1} slot={0} at={32} name="shop-2" />
      <Chip top={1010} at={56} color={p.accent}>
        HPA: min 2 · max 20 · target 50% CPU
      </Chip>
      <Chip top={1090} at={70} color={p.series[1]}>
        each Pod requests 500m CPU · 3 fit per node
      </Chip>
      <Caption from={86} to={400} top={1200}>
        Two Pods. Two nodes. Plenty of room… for now.
      </Caption>
      <Sfx at={10} src="tick" volume={0.4} dur={10} />
      <Sfx at={26} src="lock" volume={0.45} dur={15} />
      <Sfx at={56} src="tick" volume={0.4} dur={10} />
    </AbsoluteFill>
  );
};
