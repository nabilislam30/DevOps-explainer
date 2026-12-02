import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette } from "../../../../../palettes";
import { Chip, CpuGauge, Formula, NodeBox, SlotPod } from "../../../shared/Cluster";

const STAB = 40;
const SCALE_DOWN = 104;
const CA = 146;
const REMOVE = 198;

export const MidnightScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const cpu = interpolate(frame, [6, 36, SCALE_DOWN + 6, SCALE_DOWN + 30], [75, 12, 12, 48], CL);
  const keep = (n: number, s: number) => (n === 0 || n === 1) && s === 0;
  const pods: [number, number, string][] = [
    [0, 0, "shop-1"], [1, 0, "shop-2"], [0, 1, "shop-3"], [1, 1, "shop-4"],
    [0, 2, "shop-5"], [1, 2, "shop-6"], [2, 0, "shop-7"], [2, 1, "shop-8"],
  ];
  return (
    <AbsoluteFill>
      <SceneHeader label="12:00 AM" color={p.series[1]} title="The rush is over" />
      <CpuGauge value={cpu} />
      <NodeBox index={0} at={-30} />
      <NodeBox index={1} at={-30} />
      <NodeBox index={2} at={-30} label="node-3" leave={REMOVE} />
      {pods.map(([n, s, name], i) => (
        <SlotPod key={name} node={n} slot={s} at={-30} name={name} out={keep(n, s) ? 1e9 : SCALE_DOWN + i * 3} />
      ))}

      <Formula at={STAB - 10} top={1030} out={SCALE_DOWN + 30}>
        ceil(8 × 12% ÷ 50%) = <span style={{ color: p.accent, fontSize: 56 }}>2</span>
      </Formula>
      <Chip top={1170} at={STAB} color={p.series[1]}>
        HPA waits 5 min (stabilization) → 2 Pods
      </Chip>
      <Chip top={1262} at={CA} color={p.accent}>
        node-3: under 50% requested for 10 min → removed
      </Chip>
      <Chip top={1354} at={REMOVE + 14} color={p.safe} size={34}>
        You stop paying for it.
      </Chip>
      <Sfx at={SCALE_DOWN} src="whoosh" volume={0.4} />
      <Sfx at={CA} src="tick" volume={0.45} dur={10} />
      <Sfx at={REMOVE} src="whoosh" volume={0.45} />
      <Sfx at={REMOVE + 14} src="ding" volume={0.45} dur={45} />
    </AbsoluteFill>
  );
};
