import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled in public/fonts (variable fonts, OFL licensed) so renders
// work offline and never wait on a CDN.
export const DISPLAY = "Space Grotesk";
export const MONO = "JetBrains Mono";

loadFont({ family: DISPLAY, url: staticFile("fonts/SpaceGrotesk.woff2"), weight: "300 700" });
loadFont({ family: MONO, url: staticFile("fonts/JetBrainsMono.woff2"), weight: "100 800" });

// Series palette. Each episode passes its own `accent`.
export const C = {
  bg: "#06080D",
  bg2: "#0C1320",
  ink: "#F2F5F9",
  muted: "#8B97AB",
  line: "#1E2A3C",
  danger: "#FF4D5E",
  safe: "#2EE59D",
  warn: "#FFB547",
};

// Shorts / Reels / TikTok canvas
export const VIDEO = { width: 1080, height: 1920, fps: 30 };
