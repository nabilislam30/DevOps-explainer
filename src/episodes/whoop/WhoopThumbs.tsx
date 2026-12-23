import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, MONO } from "../../theme";

// Cover for the WHOOP episode, the final Case File (Instagram / TikTok). The background is our own Blender render
// (the wrist cutaway: green light into the wrist over red blood cells, frame 75 of whoop_ppg.mp4), so there are no
// logos or photos on the cover; WHOOP appears only as a word, used nominatively. All text stays between y 460 and
// 1440, so it survives the Instagram grid crop. TikTok-style cyan/red split on the key word, as in the video.

const RED = "#FF3B36";
const CYAN = "#25F4EE";
const SHADOW = "0 6px 30px rgba(0,0,0,0.9)";

export const WhoopThumbSocial: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0B1226" }}>
    <Img src={staticFile("thumbs/whoop_light.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(560px) scale(1.0)", filter: "saturate(1.15)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,12,28,1) 0%, rgba(8,12,28,1) 30%, rgba(8,12,28,0.7) 44%, rgba(8,12,28,0) 54%, rgba(8,12,28,0.25) 84%, rgba(8,12,28,0.92) 100%)" }} />
    <div style={{ position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: "#C7D2E4", padding: "10px 22px 10px 18px", borderRadius: 14, backgroundColor: "rgba(5,7,16,0.85)", border: `1.5px solid ${CYAN}44` }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: CYAN, boxShadow: `0 0 14px ${CYAN}` }} />
        THE <span style={{ color: "#FFFFFF", fontWeight: 700 }}>FINAL</span> CASE FILE
      </div>
    </div>
    <div style={{ position: "absolute", top: 560, left: 40, right: 40, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, lineHeight: 1.0 }}>
      <div style={{ fontSize: 92, color: "#FFFFFF", textShadow: SHADOW }}>HOW WHOOP KNOWS</div>
      <div style={{ fontSize: 92, color: "#FFFFFF", textShadow: SHADOW, marginTop: 6 }}>YOU'RE</div>
      <div style={{ fontSize: 172, color: RED, letterSpacing: -4, textShadow: `-6px 0 0 ${CYAN}, 6px 0 0 #FF2D3A99, 0 0 60px ${RED}77, ${SHADOW}` }}>STRESSED</div>
    </div>
    <div style={{ position: "absolute", top: 1360, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 5, color: "#FFFFFF", padding: "14px 28px", borderRadius: 16, backgroundColor: "rgba(4,7,16,0.82)", border: `1.5px solid ${CYAN}66`, boxShadow: `0 0 40px ${CYAN}22` }}>
        IT LEARNS YOUR NORMAL
      </div>
    </div>
  </AbsoluteFill>
);
