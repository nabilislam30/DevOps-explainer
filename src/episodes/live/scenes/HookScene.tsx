import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn, fadeInOut, pop } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Eye } from "../../../components/Icons";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { Phone, YusufFrame } from "../VideoFrame";

// Hook: Sidemen Charity Match, Wembley, 18 April 2026. 90,000 in the stadium, 2M+ watching live on YouTube.
// Sources: Tubefilter / Streams Charts (90,000 fans; 2.26M peak concurrent viewers).
const FANS_AT = 30;
const ONLINE_AT = 95;
const YUSUF_AT = 205;

const SW = 900;
const SH = 400;
const CROWD = Array.from({ length: 170 }, (_, i) => {
  const a = random(`ca-${i}`) * Math.PI * 2;
  const r = 0.74 + random(`cr-${i}`) * 0.22;
  return { x: SW / 2 + Math.cos(a) * (SW / 2) * r, y: SH / 2 + Math.sin(a) * (SH / 2) * r, c: i % 4, tw: random(`ct-${i}`) };
});

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const fans = Math.round(interpolate(frame, [FANS_AT, FANS_AT + 45], [0, 90000], { ...CL, easing: Easing.bezier(0.2, 0, 0.2, 1) }));
  const online = Math.round(interpolate(frame, [ONLINE_AT, ONLINE_AT + 55], [0, 2000000], { ...CL, easing: Easing.bezier(0.2, 0, 0.2, 1) }));
  const phaseA = fadeInOut(frame, 0, YUSUF_AT + 6, 10);
  const crowdColors = [p.ink, p.accent, p.series[1], p.muted];

  return (
    <AbsoluteFill>
      <div style={{ opacity: phaseA }}>
        <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 38, letterSpacing: 5, color: p.accent, opacity: fadeIn(frame, 0) }}>
          SIDEMEN CHARITY MATCH
        </div>
        <div style={{ position: "absolute", top: 276, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: p.muted, opacity: fadeIn(frame, 6) }}>
          WEMBLEY · 18 APRIL 2026
        </div>

        {/* a generic stadium: stands full of fans, pitch in the middle */}
        <svg width={SW} height={SH} style={{ position: "absolute", left: 90, top: 350, scale: String(0.9 + 0.1 * pop(frame, 4, 18)), opacity: fadeIn(frame, 4) }}>
          <ellipse cx={SW / 2} cy={SH / 2} rx={SW / 2 - 4} ry={SH / 2 - 4} fill={p.panel2} stroke={p.line} strokeWidth={6} />
          <ellipse cx={SW / 2} cy={SH / 2} rx={SW * 0.36} ry={SH * 0.34} fill={p.panel} />
          {CROWD.map((d, i) => (
            <circle
              key={i}
              cx={d.x}
              cy={d.y}
              r={5}
              fill={crowdColors[d.c]}
              opacity={frame >= FANS_AT + d.tw * 40 ? 0.55 + 0.45 * Math.abs(Math.sin(frame / 6 + i)) : 0}
            />
          ))}
          <rect x={SW / 2 - 250} y={SH / 2 - 105} width={500} height={210} rx={10} fill="#238A4E" />
          <rect x={SW / 2 - 236} y={SH / 2 - 92} width={472} height={184} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={3} />
          <line x1={SW / 2} y1={SH / 2 - 92} x2={SW / 2} y2={SH / 2 + 92} stroke="rgba(255,255,255,0.7)" strokeWidth={3} />
          <circle cx={SW / 2} cy={SH / 2} r={32} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={3} />
          {/* camera flashes */}
          {Array.from({ length: 8 }, (_, i) => {
            const t = (frame + i * 13) % 40;
            return <circle key={i} cx={CROWD[i * 17].x} cy={CROWD[i * 17].y} r={10} fill="#FFFFFF" opacity={t < 4 ? 0.9 : 0} />;
          })}
        </svg>

        {/* 90,000 in the stadium */}
        <div style={{ position: "absolute", top: 800, left: 80, right: 80, display: "flex", alignItems: "baseline", justifyContent: "center", gap: 20, ...appear(frame, FANS_AT) }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 84, color: p.ink }}>{fans.toLocaleString("en-GB")}</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 44, color: p.muted }}>in the stadium</div>
        </div>

        {/* 2M+ watching on YouTube */}
        <div style={{ position: "absolute", top: 940, left: 60, right: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, ...appear(frame, ONLINE_AT) }}>
          <Eye size={72} color={p.accent} />
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 96, color: p.accent, textShadow: `0 0 40px ${withAlpha(p.accent, 0.5)}` }}>
            {online.toLocaleString("en-GB")}
            {frame >= ONLINE_AT + 55 ? "+" : ""}
          </div>
        </div>
        <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", fontFamily: DISPLAY, fontSize: 46, color: p.ink, ...appear(frame, ONLINE_AT + 20) }}>
          more watching <b>live on YouTube</b>
        </div>
      </div>

      {/* Yusuf, watching on his phone */}
      <div style={{ opacity: fadeIn(frame, YUSUF_AT, 10) }}>
        <div style={{ position: "absolute", top: 240, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 36, letterSpacing: 5, color: p.accent }}>
          ONE OF THEM: YUSUF
        </div>
        <div style={{ position: "absolute", left: 70, top: 470, ...appear(frame, YUSUF_AT + 4, 30) }}>
          <YusufFrame w={480} h={480} />
        </div>
        <div style={{ position: "absolute", left: 600, top: 340, rotate: "6deg", ...appear(frame, YUSUF_AT + 14, 40) }}>
          <Phone w={380} ball={0.1} />
        </div>
      </div>
      <Caption from={YUSUF_AT + 20} to={330} top={1200} size={58} weight={700}>
        Watching on his <span style={{ color: p.accent }}>phone.</span>
      </Caption>

      <Sfx at={4} src="whoosh" volume={0.45} />
      <Sfx at={FANS_AT} src="tick" volume={0.5} dur={10} />
      <Sfx at={ONLINE_AT} src="tick" volume={0.5} dur={10} />
      <Sfx at={ONLINE_AT + 55} src="boom" volume={0.55} dur={45} />
      <Sfx at={YUSUF_AT} src="whoosh" volume={0.4} />
      <Sfx at={YUSUF_AT + 16} src="notify" volume={0.4} dur={20} />
    </AbsoluteFill>
  );
};
