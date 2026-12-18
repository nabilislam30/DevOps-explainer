import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, MONO } from "../../theme";

// Cover for Case File #010 (Instagram / TikTok). The background is our own Blender render (the night-side globe
// with China's border lit, frame 110 of china_wall.mp4), so there are no logos or photos on the cover.
// All text stays between y 460 and 1440, so it survives the Instagram grid crop.

const RED = "#FF4D4D";
const SHADOW = "0 6px 30px rgba(0,0,0,0.9)";

export const ChinaThumbSocial: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#03060D" }}>
    <Img src={staticFile("thumbs/china_wall.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(270px) scale(1.04)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,13,1) 0%, rgba(3,6,13,1) 18%, rgba(3,6,13,0.85) 34%, rgba(3,6,13,0.35) 48%, rgba(3,6,13,0) 58%, rgba(3,6,13,0.3) 86%, rgba(3,6,13,0.9) 100%)" }} />
    <div style={{ position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: "#C7D2E4", padding: "10px 22px 10px 18px", borderRadius: 14, backgroundColor: "rgba(5,7,13,0.85)", border: "1.5px solid rgba(255,255,255,0.15)" }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: RED }} />
        CASE FILE <span style={{ color: "#FFFFFF", fontWeight: 700 }}>#010</span>
      </div>
    </div>
    <div style={{ position: "absolute", top: 560, left: 40, right: 40, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, lineHeight: 1.0 }}>
      <div style={{ fontSize: 100, color: "#FFFFFF", textShadow: SHADOW }}>WHY INSTAGRAM</div>
      <div style={{ fontSize: 150, color: RED, textShadow: `0 0 60px ${RED}77, ${SHADOW}` }}>WON'T LOAD</div>
      <div style={{ fontSize: 100, color: "#FFFFFF", textShadow: SHADOW }}>IN CHINA</div>
    </div>
    <div style={{ position: "absolute", top: 1360, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 5, color: "#FFFFFF", padding: "14px 28px", borderRadius: 16, backgroundColor: "rgba(4,7,16,0.8)", border: `1.5px solid ${RED}55`, boxShadow: `0 0 40px ${RED}22` }}>
        4 TRICKS OF THE GREAT FIREWALL
      </div>
    </div>
  </AbsoluteFill>
);
