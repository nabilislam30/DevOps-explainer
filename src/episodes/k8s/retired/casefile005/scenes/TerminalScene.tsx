import { AbsoluteFill } from "remotion";
import { Caption } from "../../../../../components/Caption";
import { Sfx } from "../../../../../components/EpisodeShell";
import { SceneHeader } from "../../../../../components/SceneHeader";
import { usePalette } from "../../../../../palettes";
import { Chip, Terminal, TermLine } from "../../../shared/Cluster";

// kubectl prints tables through text/tabwriter(minwidth 10, padding 3): each column is
// max(longest cell + 3, 10) wide; the last column is not padded.
const table = (rows: string[][]) => {
  const widths = rows[0].map((_, c) => Math.max(10, ...rows.map((r) => r[c].length + 3)));
  return rows.map((r) => r.map((cell, c) => (c === r.length - 1 ? cell : cell.padEnd(widths[c]))).join(""));
};
const HPA = table([
  ["NAME", "REFERENCE", "TARGETS", "MINPODS", "MAXPODS", "REPLICAS", "AGE"],
  ["shop", "Deployment/shop", "cpu: 30%/50%", "2", "20", "2", "41m"],
  ["shop", "Deployment/shop", "cpu: 90%/50%", "2", "20", "4", "42m"],
  ["shop", "Deployment/shop", "cpu: 100%/50%", "2", "20", "8", "42m"],
]);
const PODS = table([
  ["NAME", "READY", "STATUS", "RESTARTS", "AGE"],
  ["shop-6d8f7c9b5-x2k4p", "1/1", "Running", "0", "41m"],
  ["shop-6d8f7c9b5-q9lmn", "1/1", "Running", "0", "58s"],
  ["shop-6d8f7c9b5-7tz8w", "0/1", "Pending", "0", "12s"],
  ["shop-6d8f7c9b5-hv3rd", "0/1", "Pending", "0", "12s"],
]);

export const TerminalScene: React.FC = () => {
  const p = usePalette();
  const lines: TermLine[] = [
    { at: 8, kind: "cmd", text: "kubectl autoscale deployment shop --cpu=50% --min=2 --max=20", typeFrames: 30 },
    { at: 42, kind: "out", text: "horizontalpodautoscaler.autoscaling/shop autoscaled", color: p.safe },
    { at: 58, kind: "cmd", text: "kubectl get hpa shop --watch", typeFrames: 16 },
    { at: 78, kind: "head", text: HPA[0] },
    { at: 86, kind: "out", text: HPA[1] },
    { at: 102, kind: "out", text: HPA[2], color: p.warn },
    { at: 118, kind: "out", text: HPA[3], color: p.danger },
    { at: 138, kind: "cmd", text: "kubectl get pods", typeFrames: 12 },
    { at: 154, kind: "head", text: PODS[0] },
    { at: 160, kind: "out", text: PODS[1] },
    { at: 166, kind: "out", text: PODS[2] },
    { at: 172, kind: "out", text: PODS[3], color: p.warn },
    { at: 178, kind: "out", text: PODS[4], color: p.warn },
  ];
  return (
    <AbsoluteFill>
      <SceneHeader label="IN YOUR TERMINAL" color={p.accent} title="Real commands" />
      <Terminal lines={lines} top={420} height={640} fontSize={19} />
      <Chip top={1090} at={48} color={p.warn} size={24}>
        kubectl ≥ 1.34 · older versions use --cpu-percent=50
      </Chip>
      <Caption from={190} to={400} top={1200} size={48}>
        <b style={{ color: p.warn }}>Pending</b> Pods are the Cluster Autoscaler’s cue.
      </Caption>
      {lines.filter((l) => l.kind === "cmd").map((l) => (
        <Sfx key={l.at} at={l.at} src="tick" volume={0.35} dur={10} />
      ))}
      <Sfx at={42} src="ding" volume={0.35} dur={40} />
    </AbsoluteFill>
  );
};
