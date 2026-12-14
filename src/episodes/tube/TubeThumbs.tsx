import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, MONO } from "../../theme";

// Covers for Case File #008. Backgrounds are clean Blender frames from the episode (no captions or HUD).
// The social cover keeps its text inside the centre square, so it survives the Instagram grid crop.

const GREEN = "#34E07A";
const RED = "#FF4D4D";

const Tag: React.FC<{ top: number }> = ({ top }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: "#C7D2E4", padding: "10px 22px 10px 18px", borderRadius: 14, backgroundColor: "rgba(5,7,13,0.85)", border: "1.5px solid rgba(255,255,255,0.15)" }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: RED }} />
      CASE FILE <span style={{ color: "#FFFFFF", fontWeight: 700 }}>#008</span>
    </div>
  </div>
);
const Shade: React.FC<{ stops: string }> = ({ stops }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, ${stops})` }} />;
const glow = (c: string) => `0 0 50px ${c}66, 0 6px 30px rgba(0,0,0,0.85)`;

export const TubeThumbLinkedIn: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070B14" }}>
    <Img src={staticFile("thumbs/tube_tap.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(300px) scale(1.05)" }} />
    <Shade stops="rgba(5,8,16,1) 0%, rgba(5,8,16,0.96) 30%, rgba(5,8,16,0.7) 46%, rgba(5,8,16,0.1) 60%, rgba(5,8,16,0) 78%, rgba(5,8,16,0.8) 100%" />
    <Tag top={300} />
    <div style={{ position: "absolute", top: 410, left: 50, right: 50, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1.02 }}>
      <div style={{ fontSize: 90, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>How the Tube</div>
      <div style={{ fontSize: 128, color: GREEN, textShadow: glow(GREEN) }}>lets you in</div>
      <div style={{ fontSize: 90, color: "#FFFFFF", marginTop: 6, textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>without asking</div>
      <div style={{ fontSize: 128, color: RED, textShadow: glow(RED) }}>your bank</div>
    </div>
    <div style={{ position: "absolute", bottom: 150, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontSize: 30, letterSpacing: 4, color: "#E6ECF5", textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>
      OFFLINE CHECKS · DENY LISTS · BATCH PROCESSING
    </div>
  </AbsoluteFill>
);

export const TubeThumbSocial: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070B14" }}>
    <Img src={staticFile("thumbs/tube_shut.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(330px) scale(1.08)" }} />
    <Shade stops="rgba(7,11,20,1) 0%, rgba(7,11,20,1) 8%, rgba(5,8,16,0.9) 26%, rgba(5,8,16,0.72) 44%, rgba(5,8,16,0.15) 60%, rgba(5,8,16,0) 76%, rgba(5,8,16,0.6) 100%" />
    <Tag top={460} />
    <div style={{ position: "absolute", top: 545, left: 40, right: 40, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, lineHeight: 0.98 }}>
      <div style={{ fontSize: 230, color: RED, textShadow: glow(RED) }}>37p</div>
      <div style={{ fontSize: 96, color: "#FFFFFF", marginTop: 8, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>got him through</div>
      <div style={{ fontSize: 96, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>the barrier.</div>
      <div style={{ marginTop: 26, fontFamily: MONO, fontSize: 34, letterSpacing: 6, color: RED, textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>UNTIL THE NEXT MORNING</div>
    </div>
  </AbsoluteFill>
);
