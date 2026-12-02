import { AbsoluteFill, useCurrentFrame } from "remotion";
import { appear } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY } from "../../../theme";

const Clock: React.FC<{ c: string; frame: number }> = ({ c, frame }) => (
  <svg width={80} height={80} viewBox="0 0 48 48">
    <circle cx={24} cy={24} r={19} fill="none" stroke={c} strokeWidth={4.5} />
    <line x1={24} y1={24} x2={24} y2={12} stroke={c} strokeWidth={4.5} strokeLinecap="round" style={{ transformOrigin: "24px 24px", rotate: `${frame * 12}deg` }} />
    <line x1={24} y1={24} x2={32} y2={24} stroke={c} strokeWidth={4.5} strokeLinecap="round" />
  </svg>
);
const Chip: React.FC<{ c: string }> = ({ c }) => (
  <svg width={80} height={80} viewBox="0 0 48 48">
    <rect x={12} y={12} width={24} height={24} rx={4} fill="none" stroke={c} strokeWidth={4.5} />
    <rect x={19} y={19} width={10} height={10} rx={2} fill={c} />
    {[16, 24, 32].map((v) => (
      <g key={v} stroke={c} strokeWidth={3.5} strokeLinecap="round">
        <line x1={v} y1={4} x2={v} y2={10} />
        <line x1={v} y1={38} x2={v} y2={44} />
        <line x1={4} y1={v} x2={10} y2={v} />
        <line x1={38} y1={v} x2={44} y2={v} />
      </g>
    ))}
  </svg>
);
const Screens: React.FC<{ c: string }> = ({ c }) => (
  <svg width={80} height={80} viewBox="0 0 48 48">
    <rect x={3} y={8} width={30} height={20} rx={3} fill="none" stroke={c} strokeWidth={4} />
    <line x1={12} y1={34} x2={24} y2={34} stroke={c} strokeWidth={4} strokeLinecap="round" />
    <rect x={32} y={18} width={13} height={24} rx={3} fill="none" stroke={c} strokeWidth={4} />
  </svg>
);

export const ChallengeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const cards = [
    { icon: <Clock c={p.accent} frame={frame} />, title: "Real time", body: "no time to prepare anything", color: p.accent },
    { icon: <Chip c={p.series[1]} />, title: "Heavy processing", body: "video is compute-hungry", color: p.series[1] },
    { icon: <Screens c={p.series[2]} />, title: "Every device", body: "TVs, laptops, phones on bad Wi-Fi", color: p.series[2] },
  ];
  return (
    <AbsoluteFill>
      <SceneHeader label="THE CHALLENGE" color={p.accent} title="Live is hard" />
      {cards.map((c, i) => (
        <div
          key={c.title}
          style={{
            position: "absolute",
            top: 470 + i * 220,
            left: 80,
            right: 80,
            height: 190,
            padding: "0 40px",
            boxSizing: "border-box",
            borderRadius: 32,
            backgroundColor: p.panel,
            border: `4px solid ${p.line}`,
            borderLeft: `14px solid ${c.color}`,
            display: "flex",
            alignItems: "center",
            gap: 34,
            boxShadow: `0 0 30px ${withAlpha(c.color, 0.12)}`,
            ...appear(frame, 14 + i * 22, 30),
          }}
        >
          {c.icon}
          <div>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 58, color: p.ink }}>{c.title}</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 40, color: p.muted }}>{c.body}</div>
          </div>
        </div>
      ))}
      <Caption from={95} to={400} top={1180}>
        Every frame is processed and shipped <b style={{ color: p.accent }}>as it happens.</b>
      </Caption>
      {[0, 1, 2].map((i) => (
        <Sfx key={i} at={14 + i * 22} src="tick" volume={0.5} dur={10} />
      ))}
    </AbsoluteFill>
  );
};
