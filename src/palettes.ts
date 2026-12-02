import { createContext, useContext } from "react";

// Colour palettes an episode can be rendered in.
// Pick one with the episode's `palette` prop (Studio props panel, or --props on the CLI).
export type Palette = {
  name: string;
  description: string;
  bestFor: string;
  mode: "dark" | "light";
  bg: string; // page background
  panel: string; // cards / boxes
  panel2: string; // secondary fill (e.g. RUNTIME layer)
  panel3: string; // tertiary fill (e.g. OS layer)
  line: string; // borders, grid, inactive things
  ink: string; // main text
  muted: string; // secondary text
  accent: string; // brand / primary highlight
  accentInk: string; // text on top of the accent colour
  containerFill: string; // fill of the "container" boxes
  safe: string; // positive results ✓
  warn: string; // attention / highlight
  danger: string; // negative ✗, stamps
  series: [string, string, string, string, string, string]; // categorical tiles
  glow: number; // background glow strength (0–1)
  vignette: string; // edge darkening
  stampBg: string; // behind stamps
};

export const PALETTES = {
  midnight: {
    name: "Midnight Blue",
    description: "Dark navy, one electric blue, amber highlights. The current look.",
    bestFor: "Clean tech explainers. Matches CASE FILE #001.",
    mode: "dark",
    bg: "#06080D",
    panel: "#0B111C",
    panel2: "#26344A",
    panel3: "#1A2433",
    line: "#1E2A3C",
    ink: "#F2F5F9",
    muted: "#8B97AB",
    accent: "#3D7BFF",
    accentInk: "#04102A",
    containerFill: "#13254A",
    safe: "#2EE59D",
    warn: "#FFB547",
    danger: "#FF4D5E",
    series: ["#3D7BFF", "#FF4D5E", "#FFB547", "#2EE59D", "#B48CFF", "#FF8A3D"],
    glow: 1,
    vignette: "rgba(0,0,0,0.65)",
    stampBg: "rgba(6,8,13,0.82)",
  },
  faceButtons: {
    name: "Face Buttons",
    description: "PlayStation-style blue on deep navy, plus the four controller-symbol colours: teal, red, blue, pink.",
    bestFor: "Gaming episodes. Instantly reads as PlayStation without using a logo.",
    mode: "dark",
    bg: "#040A1C",
    panel: "#0A1530",
    panel2: "#1C2B52",
    panel3: "#122041",
    line: "#1B2A54",
    ink: "#F4F7FF",
    muted: "#8E9BC4",
    accent: "#2E8BFF",
    accentInk: "#020B1F",
    containerFill: "#0E2A5C",
    safe: "#3FD0B8",
    warn: "#F28DD0",
    danger: "#FF5C7A",
    series: ["#2E8BFF", "#FF5C7A", "#F28DD0", "#3FD0B8", "#8FB4FF", "#E9EEFF"],
    glow: 1.1,
    vignette: "rgba(0,0,10,0.7)",
    stampBg: "rgba(4,10,28,0.85)",
  },
  ps5White: {
    name: "PS5 White",
    description: "Light theme inspired by the white PS5 shell, with a deep Sony-style blue.",
    bestFor: "Standing out in a dark feed. Feels premium and official.",
    mode: "light",
    bg: "#EEF1F6",
    panel: "#FFFFFF",
    panel2: "#D5DDEB",
    panel3: "#E6EBF3",
    line: "#CBD3E1",
    ink: "#0A1325",
    muted: "#566178",
    accent: "#0057D9",
    accentInk: "#FFFFFF",
    containerFill: "#DCE8FF",
    safe: "#08936A",
    warn: "#D46A00",
    danger: "#DB2340",
    series: ["#0057D9", "#DB2340", "#D46A00", "#08936A", "#6D3AE0", "#0A1325"],
    glow: 0.55,
    vignette: "rgba(120,135,165,0.28)",
    stampBg: "rgba(238,241,246,0.9)",
  },
  neonArcade: {
    name: "Neon Arcade",
    description: "Near-black purple with hot magenta and cyan. High energy, very 'gamer'.",
    bestFor: "Hype hooks, launches, anything about gaming culture.",
    mode: "dark",
    bg: "#0A0512",
    panel: "#140B22",
    panel2: "#2B1A47",
    panel3: "#1E1233",
    line: "#2A1C45",
    ink: "#FBF7FF",
    muted: "#A497C4",
    accent: "#FF3EA5",
    accentInk: "#1A0010",
    containerFill: "#3A0F33",
    safe: "#19E6FF",
    warn: "#FFD23F",
    danger: "#FF4D4D",
    series: ["#FF3EA5", "#19E6FF", "#FFD23F", "#7CFF6B", "#A78BFA", "#FF8A3D"],
    glow: 1.15,
    vignette: "rgba(0,0,0,0.7)",
    stampBg: "rgba(10,5,18,0.85)",
  },
  obsidianGold: {
    name: "Obsidian Gold",
    description: "Pure black with warm gold and ivory. Minimal, cinematic, corporate.",
    bestFor: "Business and strategy angles, e.g. Sony's results or cost savings.",
    mode: "dark",
    bg: "#09090A",
    panel: "#141416",
    panel2: "#2C2B2E",
    panel3: "#1E1E21",
    line: "#2A2A2E",
    ink: "#F5F2EA",
    muted: "#9D988D",
    accent: "#E8B04A",
    accentInk: "#1A1203",
    containerFill: "#2E2410",
    safe: "#9BE3B5",
    warn: "#FF8F5A",
    danger: "#FF5A5A",
    series: ["#E8B04A", "#FF8F5A", "#D8D2C4", "#9BE3B5", "#B9A6FF", "#7FB8FF"],
    glow: 0.8,
    vignette: "rgba(0,0,0,0.75)",
    stampBg: "rgba(9,9,10,0.88)",
  },
  graphite: {
    name: "Graphite Violet",
    description: "Near-black graphite with an electric violet. Neutral, techy, a little dramatic.",
    bestFor: "Outages and post-mortems where red (failure) and green (healthy) must pop.",
    mode: "dark",
    bg: "#08080B",
    panel: "#121219",
    panel2: "#2A2838",
    panel3: "#1C1B26",
    line: "#24222F",
    ink: "#F6F5FA",
    muted: "#9A97A8",
    accent: "#9B7BFF",
    accentInk: "#120A2A",
    containerFill: "#21194A",
    safe: "#2EE59D",
    warn: "#FFB547",
    danger: "#FF4D5E",
    series: ["#9B7BFF", "#2EE59D", "#FFB547", "#FF4D5E", "#5AC8FA", "#FF8A3D"],
    glow: 1,
    vignette: "rgba(0,0,0,0.7)",
    stampBg: "rgba(8,8,11,0.85)",
  },
  mapsNight: {
    name: "Maps Night",
    description: "Night-mode map: deep blue-black, green brand accent, blue route line, traffic colours.",
    bestFor: "Maps, navigation, anything geographic.",
    mode: "dark",
    bg: "#05090C",
    panel: "#0B1218",
    panel2: "#1B2730",
    panel3: "#121B22",
    line: "#1A2630",
    ink: "#F1F6F8",
    muted: "#8DA0AB",
    accent: "#2BD98B",
    accentInk: "#03170D",
    containerFill: "#0C3324",
    safe: "#2BD98B",
    warn: "#FFB547",
    danger: "#FF4D5E",
    series: ["#4C8DFF", "#2BD98B", "#FFB547", "#FF4D5E", "#B48CFF", "#FF8A3D"],
    glow: 0.9,
    vignette: "rgba(0,0,0,0.7)",
    stampBg: "rgba(5,9,12,0.85)",
  },
  liveRed: {
    name: "Live Red",
    description: "Near-black with the red-pink of a LIVE badge, plus cyan and violet for video data.",
    bestFor: "Streaming, creators, anything happening in real time.",
    mode: "dark",
    bg: "#07060B",
    panel: "#121019",
    panel2: "#2A2433",
    panel3: "#1C1824",
    line: "#26212F",
    ink: "#F7F5FA",
    muted: "#9D97AA",
    accent: "#FF2D55",
    accentInk: "#1A0008",
    containerFill: "#3A0E1C",
    safe: "#2EE59D",
    warn: "#FFB547",
    danger: "#FF7A3D",
    series: ["#FF2D55", "#22D3EE", "#A78BFA", "#2EE59D", "#FFB547", "#FF7A3D"],
    glow: 1,
    vignette: "rgba(0,0,0,0.7)",
    stampBg: "rgba(7,6,11,0.86)",
  },
} satisfies Record<string, Palette>;

export type PaletteName = keyof typeof PALETTES;
export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[];

export const PaletteContext = createContext<Palette>(PALETTES.midnight);
export const usePalette = () => useContext(PaletteContext);

// "#RRGGBB" + alpha → "#RRGGBBAA"
export const withAlpha = (hex: string, a: number) =>
  hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");
