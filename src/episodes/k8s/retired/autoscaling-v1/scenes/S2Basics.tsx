import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { MONO } from "../../../../../theme";
import { MiniPod } from "../../../shared/Cluster";
import { Gloss, LessonHeader } from "../parts";

const T = { pod: 50, node: 150, deploy: 250, cpu: 330 };

const NodeIcon: React.FC<{ c: string; line: string }> = ({ c, line }) => (
  <svg width={110} height={110} viewBox="0 0 110 110">
    <rect x={8} y={8} width={94} height={94} rx={16} fill="none" stroke={c} strokeWidth={5} />
    <line x1={8} y1={30} x2={102} y2={30} stroke={line} strokeWidth={4} />
    {[0, 1, 2].map((i) => (
      <rect key={i} x={20} y={40 + i * 20} width={70} height={14} rx={5} fill="#326CE5" />
    ))}
  </svg>
);
const DeployIcon: React.FC<{ c: string }> = ({ c }) => (
  <div style={{ position: "relative", width: 120, height: 110 }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ position: "absolute", left: 4 + i * 34, top: 22 }}>
        <MiniPod size={52} status="running" />
      </div>
    ))}
    <svg width={120} height={110} viewBox="0 0 120 110" style={{ position: "absolute", inset: 0 }}>
      <path d="M14 92 A50 22 0 0 0 106 92" fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" />
      <path d="M98 82 L107 93 L94 98" fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);
const GaugeIcon: React.FC<{ c: string; line: string }> = ({ c, line }) => (
  <svg width={110} height={80} viewBox="0 0 110 80">
    <path d="M10 72 A45 45 0 0 1 100 72" fill="none" stroke={line} strokeWidth={10} strokeLinecap="round" />
    <path d="M10 72 A45 45 0 0 1 55 27" fill="none" stroke={c} strokeWidth={10} strokeLinecap="round" />
    <line x1={55} y1={72} x2={40} y2={38} stroke={c} strokeWidth={6} strokeLinecap="round" />
  </svg>
);

export const S2Basics: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const active = frame >= T.cpu ? 3 : frame >= T.deploy ? 2 : frame >= T.node ? 1 : frame >= T.pod ? 0 : -1;
  return (
    <AbsoluteFill>
      <LessonHeader step={2} of={7} label="THE BASICS" title="4 words to know first" />
      <Gloss top={400} at={T.pod} active={active === 0} icon={<MiniPod size={100} status="running" />} term="Pod">
        The smallest thing Kubernetes runs: <b>one running copy of your app.</b>
      </Gloss>
      <Gloss top={640} at={T.node} active={active === 1} icon={<NodeIcon c={p.ink} line={p.line} />} term="Node">
        The machine Pods run on, usually a <b>virtual machine (VM).</b>
      </Gloss>
      <Gloss top={880} at={T.deploy} active={active === 2} icon={<DeployIcon c={p.accent} />} term="Deployment">
        Keeps a set of <b>identical Pods</b> running.
      </Gloss>
      <Gloss top={1120} at={T.cpu} active={active === 3} icon={<GaugeIcon c={p.accent} line={p.line} />} term="CPU request" height={330}>
        How much CPU a Pod <b>asks for</b>, in millicores.
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 30, color: p.accent }}>1000m = 1 core · 500m = ½ core</div>
        <div style={{ marginTop: 8, fontFamily: MONO, fontSize: 26, color: p.muted }}>resources.requests.cpu: 500m</div>
      </Gloss>
      {Object.values(T).map((t) => (
        <Sfx key={t} at={t} src="tick" volume={0.4} dur={10} />
      ))}
    </AbsoluteFill>
  );
};
