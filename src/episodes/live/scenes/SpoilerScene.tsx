import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut } from "../../../components/anim";
import { Caption } from "../../../components/Caption";
import { Sfx } from "../../../components/EpisodeShell";
import { Stamp } from "../../../components/Stamp";
import { usePalette, withAlpha } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { Phone } from "../VideoFrame";

// The spoiler: his mate at Wembley texts "GOAL!!!" before the goal shows on Yusuf's stream.
const TEXT_AT = 62;
const GOAL_AT = 168;
const STAMP_AT = 196;

export const SpoilerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const ball = interpolate(frame, [8, GOAL_AT], [0.1, 1], { ...CL, easing: Easing.bezier(0.4, 0, 0.6, 1) });
  const scored = interpolate(frame, [GOAL_AT, GOAL_AT + 6, GOAL_AT + 30], [0, 1, 0.3], CL);
  const slide = interpolate(frame, [TEXT_AT, TEXT_AT + 12], [-150, 26], { ...CL, easing: Easing.bezier(0.2, 1.2, 0.4, 1) });
  const buzz = frame >= TEXT_AT && frame < TEXT_AT + 14 ? Math.sin(frame * 2.4) * 6 : 0;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 36, letterSpacing: 5, color: p.accent, opacity: fadeIn(frame, 0) }}>
        THE SPOILER
      </div>

      <div style={{ position: "absolute", left: 540 - 220, top: 300, translate: `${buzz}px 0px` }}>
        <Phone w={440} ball={ball} scored={scored}>
          {/* text from his mate at the stadium */}
          <div
            style={{
              position: "absolute",
              left: 16,
              right: 16,
              top: slide,
              padding: "14px 16px",
              borderRadius: 22,
              backgroundColor: withAlpha("#2A2A3A", 0.97),
              boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              gap: 14,
              opacity: frame >= TEXT_AT ? 1 : 0,
            }}
          >
            <div style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: p.series[1], display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 28, color: "#FFFFFF", flexShrink: 0 }}>
              B
            </div>
            <div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 22, color: p.muted }}>Bilal · at Wembley</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 36, color: "#FFFFFF" }}>GOAL!!!</div>
            </div>
          </div>
        </Phone>
      </div>

      {/* on his screen, the ball is still on its way */}
      <div
        style={{
          position: "absolute",
          top: 1110,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 2,
          color: frame >= GOAL_AT ? p.safe : p.warn,
          opacity: fadeInOut(frame, TEXT_AT + 14, STAMP_AT, 8),
        }}
      >
        {frame >= GOAL_AT ? "…NOW IT'S IN, SECONDS LATER" : "ON HIS SCREEN: NOT YET…"}
      </div>

      <Caption from={TEXT_AT + 10} to={STAMP_AT - 4} top={1220}>
        But on Yusuf&apos;s screen, the ball <b style={{ color: p.warn }}>still hasn&apos;t gone in.</b>
      </Caption>

      <div style={{ position: "absolute", top: 1200, width: "100%", display: "flex", justifyContent: "center", opacity: frame >= STAMP_AT ? 1 : 0 }}>
        <Stamp at={STAMP_AT} color={p.accent} fontSize={68} rotate={-6}>
          A FEW SECONDS
          <br />
          BEHIND
        </Stamp>
      </div>

      <Sfx at={TEXT_AT} src="notify" volume={0.6} dur={25} />
      <Sfx at={GOAL_AT} src="boom" volume={0.4} dur={40} />
      <Sfx at={STAMP_AT} src="stamp" volume={0.6} dur={30} />
    </AbsoluteFill>
  );
};
