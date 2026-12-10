import { Easing, interpolate } from "remotion";
import { DISPLAY } from "../../theme";
import { SH, SW } from "../maps3d/Iphone";
import { IG_GLYPH, IG_GLYPH_VB, IG_GRADIENT, IG_WORDMARK, IG_WORDMARK_VB } from "./instagram";

// The phone screen for the China episode, drawn per frame: the home screen, a tap on Instagram,
// then the app's top bar with a loading wheel that never stops. Plain tiles stand in for other apps.

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const IG_TAP = 70;
const OPEN = [IG_TAP + 4, IG_TAP + 16];
const SLOT = { x: 330, y: 560, s: 112 };

const tile = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  // the app icon: brand gradient tile with the white glyph
  c.save();
  c.beginPath();
  c.roundRect(x, y, s, s, s * 0.23);
  c.clip();
  const g = c.createRadialGradient(x + s * 0.15, y + s * 1.05, 0, x + s * 0.15, y + s * 1.05, s * 1.45);
  IG_GRADIENT.forEach((col, i) => g.addColorStop(i / (IG_GRADIENT.length - 1), col));
  c.fillStyle = g;
  c.fillRect(x, y, s, s);
  c.translate(x + s * 0.2, y + s * 0.2);
  c.scale((s * 0.6) / IG_GLYPH_VB, (s * 0.6) / IG_GLYPH_VB);
  c.fillStyle = "#FFFFFF";
  c.fill(new Path2D(IG_GLYPH));
  c.restore();
};

const statusBar = (c: CanvasRenderingContext2D) => {
  c.fillStyle = "#FFFFFF";
  c.font = `700 30px ${DISPLAY}`;
  c.textAlign = "left";
  c.fillText("21:40", 62, 66);
  // signal bars and battery, drawn plainly
  [0, 1, 2, 3].forEach((i) => c.fillRect(440 + i * 11, 58 - i * 6, 7, 8 + i * 6));
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = 2.5;
  c.beginPath();
  c.roundRect(494, 42, 50, 24, 7);
  c.stroke();
  c.fillRect(498, 46, 34, 16);
};

const spinner = (c: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) => {
  // iOS-style activity indicator: 12 spokes, one step every 2 frames
  const step = Math.floor(t / 2) % 12;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const k = (i - step + 12) % 12;
    c.strokeStyle = `rgba(200,205,215,${0.25 + 0.75 * (1 - k / 12)})`;
    c.lineWidth = r * 0.22;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5);
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    c.stroke();
  }
};

const home = (c: CanvasRenderingContext2D, t: number) => {
  const g = c.createLinearGradient(0, 0, SW, SH);
  g.addColorStop(0, "#101C42");
  g.addColorStop(1, "#2A1650");
  c.fillStyle = g;
  c.fillRect(0, 0, SW, SH);
  statusBar(c);
  const cols = [50, 190, 330, 470];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      const x = cols[col] - 2;
      const y = 140 + row * 210;
      if (x === SLOT.x - 2 && y === SLOT.y) continue;
      c.fillStyle = "rgba(255,255,255,0.12)";
      c.beginPath();
      c.roundRect(x, y, SLOT.s, SLOT.s, SLOT.s * 0.23);
      c.fill();
    }
  const press = interpolate(t, [IG_TAP - 4, IG_TAP, IG_TAP + 4], [1, 0.88, 1], CL);
  const s = SLOT.s * press;
  tile(c, SLOT.x + (SLOT.s - s) / 2, SLOT.y + (SLOT.s - s) / 2, s);
  c.fillStyle = "#FFFFFF";
  c.font = `500 24px ${DISPLAY}`;
  c.textAlign = "center";
  c.fillText("Instagram", SLOT.x + SLOT.s / 2, SLOT.y + SLOT.s + 34);
  // the finger tap
  if (t > IG_TAP - 6 && t < IG_TAP + 10) {
    c.fillStyle = `rgba(255,255,255,${interpolate(t, [IG_TAP - 6, IG_TAP, IG_TAP + 10], [0, 0.45, 0], CL)})`;
    c.beginPath();
    c.arc(SLOT.x + SLOT.s / 2, SLOT.y + SLOT.s / 2, 70, 0, Math.PI * 2);
    c.fill();
  }
  // dock
  c.fillStyle = "rgba(255,255,255,0.14)";
  c.beginPath();
  c.roundRect(24, 1110, SW - 48, 160, 48);
  c.fill();
  [0, 1, 2, 3].forEach((i) => {
    c.fillStyle = "rgba(255,255,255,0.18)";
    c.beginPath();
    c.roundRect(56 + i * 135, 1134, SLOT.s, SLOT.s, SLOT.s * 0.23);
    c.fill();
  });
};

const app = (c: CanvasRenderingContext2D, t: number) => {
  c.fillStyle = "#000000";
  c.fillRect(0, 0, SW, SH);
  statusBar(c);
  // wordmark
  c.save();
  c.translate(36, 96);
  const k = 220 / IG_WORDMARK_VB[0];
  c.scale(k, k);
  c.fillStyle = "#FFFFFF";
  IG_WORDMARK.forEach((d) => c.fill(new Path2D(d)));
  c.restore();
  // stories row and one post, as grey placeholders that never fill in
  const shimmer = 0.1 + 0.05 * Math.sin(t / 8);
  c.fillStyle = `rgba(255,255,255,${shimmer})`;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.arc(80 + i * 118, 250, 48, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  c.arc(62, 380, 24, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.roundRect(100, 366, 200, 16, 8);
  c.fill();
  c.fillRect(0, 420, SW, 600);
  c.beginPath();
  c.roundRect(30, 1050, 360, 16, 8);
  c.fill();
  c.beginPath();
  c.roundRect(30, 1084, 250, 16, 8);
  c.fill();
  spinner(c, SW / 2, 720, 40, t);
};

export const drawIgScreen = (c: CanvasRenderingContext2D, t: number) => {
  c.clearRect(0, 0, SW, SH);
  const open = interpolate(t, OPEN, [0, 1], { ...CL, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  if (open < 1) home(c, t);
  if (open > 0) {
    // the app grows out of its icon
    const cx = SLOT.x + SLOT.s / 2;
    const cy = SLOT.y + SLOT.s / 2;
    const w = interpolate(open, [0, 1], [SLOT.s, SW]);
    const h = interpolate(open, [0, 1], [SLOT.s, SH]);
    const x = interpolate(open, [0, 1], [cx - SLOT.s / 2, 0]);
    const y = interpolate(open, [0, 1], [cy - SLOT.s / 2, 0]);
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, interpolate(open, [0, 1], [26, 0]));
    c.clip();
    c.translate(x, y);
    c.scale(w / SW, h / SH);
    app(c, t);
    c.restore();
  }
};
