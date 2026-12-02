import { AbsoluteFill, useCurrentFrame } from "remotion";
import { appear } from "../../../../../components/anim";
import { Caption } from "../../../../../components/Caption";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette } from "../../../../../palettes";
import { MONO } from "../../../../../theme";
import { CpuGauge, NodeBox, NoNode, PendingPod, SlotPod } from "../../../shared/Cluster";

const EVT = 26;

export const PendingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  return (
    <AbsoluteFill>
      <SceneHeader label="THE TWIST" color={p.danger} title="Stuck: Pending" />
      <CpuGauge value={100 - 3 * Math.abs(Math.sin(frame / 6))} />
      <NodeBox index={0} at={-30} />
      <NodeBox index={1} at={-30} />
      <NoNode index={2} opacity={0.7} />
      {[0, 1].map((n) => [0, 1, 2].map((s) => <SlotPod key={`${n}${s}`} node={n} slot={s} at={-30} name={`shop-${s * 2 + n + 1}`} />))}
      <PendingPod x={250} at={-30} name="shop-7" />
      <PendingPod x={580} at={-30} name="shop-8" />

      {/* kubectl describe pod → Events */}
      <div
        style={{
          position: "absolute",
          top: 1150,
          left: 60,
          right: 60,
          padding: "18px 24px",
          borderRadius: 20,
          backgroundColor: "#0B0B0F",
          border: `3px solid ${p.danger}`,
          fontFamily: MONO,
          fontSize: 23,
          lineHeight: 1.5,
          whiteSpace: "pre",
          color: "#E8EAF0",
          ...appear(frame, EVT, 20),
        }}
      >
        <div style={{ color: p.accent, fontWeight: 700 }}>$ kubectl describe pod shop-6d8f7c9b5-7tz8w</div>
        <div style={{ color: "#8A93A6" }}>Events:</div>
        <div>
          <span style={{ color: p.warn }}>Warning</span>  FailedScheduling  default-scheduler
        </div>
        <div style={{ color: p.danger, fontWeight: 700 }}>0/2 nodes available: insufficient cpu</div>
      </div>

      <Caption from={90} to={400} top={1360}>
        HPA can add Pods. It <b style={{ color: p.danger }}>can’t add room.</b>
      </Caption>
      <Sfx at={EVT} src="denied" volume={0.5} />
      <Sfx at={90} src="stamp" volume={0.5} />
    </AbsoluteFill>
  );
};
