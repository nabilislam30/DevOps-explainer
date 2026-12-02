import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, pop } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";
import { Big, Floating, LessonHeader, Node } from "../parts";

const N1 = 200;
const N2 = 600;
const NY = 600;
const PLACE = 40;
const PEND = 140;
const EVT = 195;
const PUNCH = 270;

export const S5Stuck: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const beam = interpolate(frame, [PLACE - 10, PLACE, PLACE + 50, PLACE + 60], [0, 1, 1, 0], CL);
  return (
    <AbsoluteFill>
      <LessonHeader step={5} of={7} label="THE LIMIT" title="Why Pods get stuck" />

      {/* the scheduler */}
      <div
        style={{
          position: "absolute",
          top: 440,
          left: 240,
          right: 240,
          padding: "14px 20px",
          borderRadius: 20,
          backgroundColor: p.panel,
          border: `3px solid ${p.accent}`,
          textAlign: "center",
          scale: String(pop(frame, 10)),
        }}
      >
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 28, color: p.accent }}>kube-scheduler</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 26, color: p.ink }}>picks a Node for every new Pod</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: beam }}>
        <line x1={480} y1={540} x2={N1 + 140} y2={NY} stroke={p.accent} strokeWidth={5} strokeDasharray="10 10" />
        <line x1={600} y1={540} x2={N2 + 140} y2={NY} stroke={p.accent} strokeWidth={5} strokeDasharray="10 10" />
      </svg>

      <Node x={N1} y={NY} label="node-1" at={-20} pods={[{ name: "shop-1", at: -20 }, { name: "shop-3", at: -20 }, { name: "shop-5", at: PLACE + 10 }]} />
      <Node x={N2} y={NY} label="node-2" at={-20} pods={[{ name: "shop-2", at: -20 }, { name: "shop-4", at: -20 }, { name: "shop-6", at: PLACE + 22 }]} />
      <Floating x={N1 + 10} y={1048} at={PEND} name="shop-7" />
      <Floating x={N2 + 10} y={1048} at={PEND + 10} name="shop-8" />

      <div
        style={{
          position: "absolute",
          top: 1170,
          left: 60,
          right: 60,
          padding: "16px 22px",
          borderRadius: 20,
          backgroundColor: "#0B0B12",
          border: `3px solid ${p.danger}`,
          fontFamily: MONO,
          fontSize: 23,
          lineHeight: 1.5,
          whiteSpace: "pre",
          color: "#E8EAF0",
          ...appear(frame, EVT, 20),
        }}
      >
        <div style={{ color: "#8A93A6" }}>Events:</div>
        <div>
          <span style={{ color: p.warn }}>Warning</span>  FailedScheduling  default-scheduler
        </div>
        <div style={{ color: p.danger, fontWeight: 700 }}>0/2 nodes available: insufficient cpu</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 26, color: "#B8BFCC", whiteSpace: "normal", marginTop: 4, opacity: fadeIn(frame, EVT + 30) }}>
          = no Node has enough CPU left for this Pod’s request
        </div>
      </div>

      <Big top={1420} at={PUNCH} size={56}>
        HPA can add Pods. It <span style={{ color: p.danger }}>can’t add Nodes.</span>
      </Big>

      <Sfx at={PLACE} src="whoosh" volume={0.35} />
      <Sfx at={PLACE + 10} src="lock" volume={0.4} dur={15} />
      <Sfx at={PEND} src="denied" volume={0.45} />
      <Sfx at={EVT} src="tick" volume={0.45} dur={10} />
      <Sfx at={PUNCH} src="stamp" volume={0.45} />
    </AbsoluteFill>
  );
};
