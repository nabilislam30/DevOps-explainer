import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { DISPLAY, MONO } from "../../theme";
import { MapsIcon } from "./Iphone";

// Covers for Case File #003. Backgrounds are frames of the episode itself (clean mode: no captions or HUD).
// The social cover keeps its text inside the centre square, so it survives the Instagram grid crop.

const TEAL = "#2DD4BF";
const RED = "#FF4D4D";

const Tag: React.FC<{ top: number }> = ({ top }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: "#C7D2E4", padding: "10px 22px 10px 18px", borderRadius: 14, backgroundColor: "rgba(5,7,13,0.85)", border: "1.5px solid rgba(255,255,255,0.15)" }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: RED }} />
      CASE FILE <span style={{ color: "#FFFFFF", fontWeight: 700 }}>#003</span>
    </div>
  </div>
);

const Shade: React.FC<{ stops: string }> = ({ stops }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, ${stops})` }} />;

export const MapsThumbLinkedIn: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070B14" }}>
    <Img src={staticFile("thumbs/maps_crash.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.06)" }} />
    <Shade stops="rgba(5,8,16,0.92) 0%, rgba(5,8,16,0.75) 34%, rgba(5,8,16,0.1) 58%, rgba(5,8,16,0) 75%, rgba(5,8,16,0.85) 100%" />
    <Tag top={330} />
    <div style={{ position: "absolute", top: 450, left: 60, right: 60, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, lineHeight: 1.02 }}>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 22, marginBottom: 26 }}>
        <MapsIcon size={104} style={{ borderRadius: 24, boxShadow: "0 10px 40px rgba(0,0,0,0.6)" }} />
      </div>
      <div style={{ fontSize: 86, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>How does Google Maps</div>
      <div style={{ fontSize: 124, color: TEAL, marginTop: 10, textShadow: `0 0 50px ${TEAL}66, 0 6px 30px rgba(0,0,0,0.85)` }}>know there's</div>
      <div style={{ fontSize: 124, color: RED, textShadow: `0 0 50px ${RED}66, 0 6px 30px rgba(0,0,0,0.85)` }}>traffic?</div>
    </div>
    <div style={{ position: "absolute", bottom: 300, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontSize: 30, letterSpacing: 4, color: "#E6ECF5", textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>
      CROWDSOURCING · GRAPHS · REAL-TIME REROUTING
    </div>
  </AbsoluteFill>
);

export const MapsThumbSocial: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#070B14" }}>
    <Img src={staticFile("thumbs/maps_berlin.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: "translateY(230px) scale(1.12)" }} />
    <Shade stops="rgba(7,11,20,1) 0%, rgba(7,11,20,1) 7%, rgba(5,8,16,0.88) 24%, rgba(5,8,16,0.6) 48%, rgba(5,8,16,0.1) 66%, rgba(5,8,16,0) 80%, rgba(5,8,16,0.6) 100%" />
    <Tag top={470} />
    <div style={{ position: "absolute", top: 570, left: 50, right: 50, textAlign: "center", fontFamily: DISPLAY, fontWeight: 700, lineHeight: 0.98 }}>
      <div style={{ fontSize: 190, color: RED, textShadow: `0 0 60px ${RED}77, 0 8px 30px rgba(0,0,0,0.85)` }}>99 phones</div>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 20, marginTop: 18 }}>
        <span style={{ fontSize: 92, color: "#FFFFFF", textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>fooled</span>
        <MapsIcon size={92} style={{ borderRadius: 21, boxShadow: "0 10px 40px rgba(0,0,0,0.6)" }} />
      </div>
      <div style={{ fontSize: 92, color: "#FFFFFF", marginTop: 8, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>Google Maps</div>
    </div>
  </AbsoluteFill>
);
