import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, appear, fadeIn } from "../../../../../components/anim";
import { Sfx } from "../../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../../palettes";
import { DISPLAY, MONO } from "../../../../../theme";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const ease = { ...CL, easing: Easing.bezier(0.16, 1, 0.3, 1) };
  const billions = interpolate(frame, [8, 44], [0, 13.1], ease);
  const perMin = interpolate(frame, [56, 86], [0, 6.8], ease);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 36, letterSpacing: 6, color: p.accent, opacity: fadeIn(frame, 0) }}>
        BLACK FRIDAY · NOV 27, 2026
      </div>

      <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", opacity: fadeIn(frame, 6) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 190, lineHeight: 1, color: p.ink, letterSpacing: -4, textShadow: `0 0 50px ${withAlpha(p.accent, 0.35)}` }}>
          ${billions.toFixed(1)}B
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: 44, color: p.muted, marginTop: 8 }}>spent online in the US, in one day</div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: withAlpha(p.muted, 0.8), marginTop: 6 }}>Adobe Analytics</div>
      </div>

      <div style={{ position: "absolute", top: 640, width: "100%", textAlign: "center", opacity: fadeIn(frame, 52) }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 150, lineHeight: 1, color: p.accent, letterSpacing: -3 }}>${perMin.toFixed(1)}M</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 44, color: p.ink, marginTop: 8 }}>
          in sales <b>per minute</b> at 12:01 PM EST
        </div>
        <div style={{ fontFamily: MONO, fontSize: 22, color: withAlpha(p.muted, 0.8), marginTop: 6 }}>Shopify merchants · Shopify BFCM 2026</div>
      </div>

      <div style={{ position: "absolute", top: 1040, left: 80, right: 80, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 96, lineHeight: 1.08, color: p.ink, ...appear(frame, 96) }}>
        What stops a store from <span style={{ color: p.danger }}>melting?</span>
      </div>

      <Sfx at={8} src="tick" volume={0.5} dur={10} />
      <Sfx at={56} src="ding" volume={0.4} dur={40} />
      <Sfx at={98} src="boom" volume={0.55} dur={45} />
    </AbsoluteFill>
  );
};
