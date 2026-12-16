import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, MONO } from "../../theme";

// Cover for Case File #009 (Instagram / TikTok). The background is our own Blender render
// (the Europe map, frame 320 of fortnite_europe.mp4), so no trailer footage is on the cover.
// Title and the 100 PLAYERS line repeat the wording already used in the episode.
// All text stays between y 460 and 1440, so it survives the Instagram grid crop.

const CYAN = "#5EE6FF";
const RED = "#FF4D4D";
const SHADOW = "0 6px 30px rgba(0,0,0,0.9)";

export const FortniteThumbSocial: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#03060D" }}>
    <Img src={staticFile("thumbs/fortnite_map.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(150px) scale(1.06)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,13,1) 0%, rgba(3,6,13,0.96) 22%, rgba(3,6,13,0.78) 36%, rgba(3,6,13,0.2) 50%, rgba(3,6,13,0) 60%, rgba(3,6,13,0.35) 86%, rgba(3,6,13,0.92) 100%)" }} />
    <div style={{ position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: "#C7D2E4", padding: "10px 22px 10px 18px", borderRadius: 14, backgroundColor: "rgba(5,7,13,0.85)", border: "1.5px solid rgba(255,255,255,0.15)" }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: RED }} />
        CASE FILE <span style={{ color: "#FFFFFF", fontWeight: 700 }}>#009</span>
      </div>
    </div>
    <div style={{ position: "absolute", top: 565, left: 40, right: 40, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, lineHeight: 1.0 }}>
      <div style={{ fontSize: 104, color: "#FFFFFF", textShadow: SHADOW }}>WHERE A</div>
      <div style={{ fontSize: 104, color: "#FFFFFF", textShadow: SHADOW }}>FORTNITE MATCH</div>
      <div style={{ fontSize: 176, color: CYAN, textShadow: `0 0 60px ${CYAN}77, ${SHADOW}` }}>LIVES</div>
    </div>
    <div style={{ position: "absolute", top: 1350, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: MONO, fontSize: 36, letterSpacing: 6, color: "#FFFFFF", padding: "14px 28px", borderRadius: 16, backgroundColor: "rgba(4,7,16,0.78)", border: `1.5px solid ${CYAN}55`, boxShadow: `0 0 40px ${CYAN}22` }}>
        100 PLAYERS · 1 SERVER
      </div>
    </div>
  </AbsoluteFill>
);
