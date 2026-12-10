import React, { useLayoutEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Easing, interpolate, random } from "remotion";
import { DISPLAY } from "../../theme";

// A burgundy iPhone 18 Pro (iPhone 17 Pro dimensions: 150 × 71.9 × 8.75 mm, smaller Dynamic Island)
// that flips into view and opens Google Maps: type "Heathrow", pick the airport, get the route.
// Everything on the screen is drawn per frame on a canvas, so it stays sharp and deterministic.

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);

// ---------- the Google Maps pin (from the Iconify "logos" set, viewBox 256 × 367) ----------
export const MAPS_PIN: [string, string][] = [
  ["#34a853", "M70.585 271.865a371 371 0 0 1 28.911 42.642c7.374 13.982 10.448 23.463 15.837 40.31c3.305 9.308 6.292 12.086 12.714 12.086c6.998 0 10.173-4.726 12.626-12.035c5.094-15.91 9.091-28.052 15.397-39.525c12.374-22.15 27.75-41.833 42.858-60.75c4.09-5.354 30.534-36.545 42.439-61.156c0 0 14.632-27.035 14.632-64.792c0-35.318-14.43-59.813-14.43-59.813l-41.545 11.126l-25.23 66.451l-6.242 9.163l-1.248 1.66l-1.66 2.078l-2.914 3.319l-4.164 4.163l-22.467 18.304l-56.17 32.432z"],
  ["#fbbc04", "M12.612 188.892c13.709 31.313 40.145 58.839 58.031 82.995l95.001-112.534s-13.384 17.504-37.662 17.504c-27.043 0-48.89-21.595-48.89-48.825c0-18.673 11.234-31.501 11.234-31.501l-64.489 17.28z"],
  ["#4285f4", "M166.705 5.787c31.552 10.173 58.558 31.53 74.893 63.023l-75.925 90.478s11.234-13.06 11.234-31.617c0-27.864-23.463-48.68-48.81-48.68c-23.969 0-37.735 17.475-37.735 17.475v-57z"],
  ["#1a73e8", "M30.015 45.765C48.86 23.218 82.02 0 127.736 0c22.18 0 38.89 5.823 38.89 5.823L90.29 96.516H36.205z"],
  ["#ea4335", "M12.612 188.892S0 164.194 0 128.414c0-33.817 13.146-63.377 30.015-82.649l60.318 50.759z"],
];
// the app icon as an SVG, for 2D overlays
export const MapsIcon: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
    <rect x="0" y="0" width="100" height="100" rx="23" fill="#FFFFFF" />
    <g transform="translate(29 18) scale(0.1635)">
      {MAPS_PIN.map(([c, d], i) => (
        <path key={i} fill={c} d={d} />
      ))}
    </g>
  </svg>
);

// ---------- screen drawing ----------
export const SW = 600;
export const SH = 1300;
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
const drawIcon = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  c.save();
  c.fillStyle = "#FFFFFF";
  rr(c, x, y, s, s, s * 0.23);
  c.fill();
  c.translate(x + s * 0.29, y + s * 0.18);
  c.scale((s / 100) * 0.1635, (s / 100) * 0.1635);
  MAPS_PIN.forEach(([col, d]) => {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  });
  c.restore();
};
const statusBar = (c: CanvasRenderingContext2D, dark: boolean) => {
  c.fillStyle = dark ? "#FFFFFF" : "#111111";
  c.font = `700 30px ${DISPLAY}`;
  c.textAlign = "left";
  c.fillText("7:00", 62, 66);
  // signal, wifi, battery
  [0, 1, 2, 3].forEach((i) => c.fillRect(440 + i * 11, 64 - (8 + i * 5), 7, 8 + i * 5));
  c.beginPath();
  c.arc(500, 66, 18, -Math.PI * 0.78, -Math.PI * 0.22);
  c.lineTo(500, 66);
  c.fill();
  rr(c, 524, 46, 44, 22, 6);
  c.lineWidth = 2.5;
  c.strokeStyle = c.fillStyle as string;
  c.stroke();
  rr(c, 528, 50, 32, 14, 3);
  c.fill();
  // Dynamic Island (the 18 Pro's smaller one)
  c.fillStyle = "#000000";
  rr(c, 300 - 62, 34, 124, 38, 19);
  c.fill();
};
const APPS = ["#3A4A6B", "#2F5E57", "#5B3E6E", "#6B4A2E", "#2E4F7A", "#46566F", "#6A2F3A", "#2F6A4E", "#4B4F7A", "#3C6470", "#6E5A3A", "#334155", "#57406B", "#2D5C7A", "#5A5F6E", "#3F6B55", "#6B3F55", "#40506A", "#5E4A3A"];
const LABELS = ["Clock", "Weather", "Notes", "Camera", "Photos", "Mail", "Calendar", "Settings", "Music", "Files", "Wallet", "News", "Podcasts", "Translate", "Health", "Home", "Books", "Stocks", "Fitness"];
const MAPS_SLOT = { col: 1, row: 1 };
const iconRect = (col: number, row: number) => ({ x: 46 + col * 134, y: 150 + row * 158, s: 104 });

const drawMap = (c: CanvasRenderingContext2D, zoom: number, route: number) => {
  c.save();
  c.fillStyle = "#1D2430";
  c.fillRect(0, 0, SW, SH);
  c.translate(SW / 2, 760);
  c.scale(zoom, zoom);
  c.translate(-SW / 2, -760);
  // blocks
  for (let i = 0; i < 90; i++) {
    c.fillStyle = random(`mb${i}`) < 0.15 ? "#22382F" : "#232B38";
    c.fillRect(random(`mx${i}`) * 900 - 150, random(`my${i}`) * 1700 - 200, 40 + random(`mw${i}`) * 90, 40 + random(`mh${i}`) * 90);
  }
  // river
  c.strokeStyle = "#16263E";
  c.lineWidth = 46;
  c.beginPath();
  c.moveTo(-150, 520);
  c.bezierCurveTo(150, 420, 300, 700, 760, 560);
  c.stroke();
  // roads
  c.strokeStyle = "#3A4456";
  c.lineWidth = 9;
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.moveTo(-150, i * 190 - 100);
    c.lineTo(760, i * 190 + 40 - random(`r${i}`) * 120);
    c.stroke();
    c.beginPath();
    c.moveTo(i * 110 - 150, -200);
    c.lineTo(i * 110 - 60 + random(`q${i}`) * 80, 1600);
    c.stroke();
  }
  // motorway towards the airport
  c.strokeStyle = "#5B6476";
  c.lineWidth = 18;
  c.beginPath();
  c.moveTo(300, 900);
  c.bezierCurveTo(260, 700, 140, 560, 90, 260);
  c.stroke();
  if (route > 0) {
    c.strokeStyle = "#669DF6";
    c.lineWidth = 16;
    c.lineCap = "round";
    c.setLineDash([2000 * route, 3000]);
    c.beginPath();
    c.moveTo(300, 900);
    c.bezierCurveTo(260, 700, 140, 560, 90, 260);
    c.stroke();
    c.setLineDash([]);
    // destination pin
    if (route > 0.95) {
      c.fillStyle = "#EA4335";
      c.beginPath();
      c.arc(90, 228, 22, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(72, 240);
      c.lineTo(90, 272);
      c.lineTo(108, 240);
      c.fill();
      c.fillStyle = "#7A1F18";
      c.beginPath();
      c.arc(90, 228, 8, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
};

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const WORD = "Heathrow";

export const drawScreen = (c: CanvasRenderingContext2D, t: number) => {
  c.clearRect(0, 0, SW, SH);
  const open = interpolate(t, [24, 36], [0, 1], { ...CL, easing: ease });
  // ----- home screen -----
  if (open < 1) {
    const g = c.createLinearGradient(0, 0, SW, SH);
    g.addColorStop(0, "#14203F");
    g.addColorStop(1, "#33193A");
    c.fillStyle = g;
    c.fillRect(0, 0, SW, SH);
    let n = 0;
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 4; col++) {
        const { x, y, s } = iconRect(col, row);
        const isMaps = col === MAPS_SLOT.col && row === MAPS_SLOT.row;
        if (isMaps) drawIcon(c, x, y, s);
        else {
          c.fillStyle = APPS[n % APPS.length];
          rr(c, x, y, s, s, s * 0.23);
          c.fill();
          c.fillStyle = "rgba(255,255,255,0.22)";
          c.beginPath();
          c.arc(x + s / 2, y + s / 2, s * 0.22, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#FFFFFF";
        c.font = `500 21px ${DISPLAY}`;
        c.textAlign = "center";
        c.fillText(isMaps ? "Google Maps" : LABELS[n % LABELS.length], x + s / 2, y + s + 28);
        if (!isMaps) n++;
      }
    // dock
    c.fillStyle = "rgba(255,255,255,0.16)";
    rr(c, 24, 1110, 552, 150, 46);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = APPS[(i * 5 + 3) % APPS.length];
      rr(c, 48 + i * 134, 1133, 104, 104, 24);
      c.fill();
    }
    statusBar(c, true);
    // the tap
    if (t >= 18 && t < 30) {
      const { x, y, s } = iconRect(MAPS_SLOT.col, MAPS_SLOT.row);
      const k = (t - 18) / 12;
      c.fillStyle = `rgba(255,255,255,${0.45 * (1 - k)})`;
      c.beginPath();
      c.arc(x + s / 2, y + s / 2, 30 + 70 * k, 0, Math.PI * 2);
      c.fill();
    }
  }
  if (open <= 0) return;
  // ----- the app zooms out of its icon -----
  const { x: ix, y: iy, s: is } = iconRect(MAPS_SLOT.col, MAPS_SLOT.row);
  c.save();
  if (open < 1) {
    const x = ix * (1 - open);
    const y = iy * (1 - open);
    const w = is + (SW - is) * open;
    const h = is + (SH - is) * open;
    rr(c, x, y, w, h, 24 * (1 - open) + 4);
    c.clip();
  }
  const picked = t >= 104;
  const routeT = interpolate(t, [110, 140], [0, 1], { ...CL, easing: ease });
  drawMap(c, picked ? 1 - 0.25 * routeT : 1, routeT);
  if (open < 1) {
    // the launch: white card growing out of the icon, the pin staying centred in it
    c.fillStyle = `rgba(255,255,255,${1 - open})`;
    c.fillRect(0, 0, SW, SH);
    const cx = ix + is / 2 + (SW / 2 - ix - is / 2) * open;
    const cy = iy + is / 2 + (SH / 2 - iy - is / 2) * open;
    const size = is + (140 - is) * open;
    c.globalAlpha = 1 - open * 0.6;
    drawIcon(c, cx - size / 2, cy - size / 2, size);
    c.globalAlpha = 1;
  }
  // location dot
  c.fillStyle = "rgba(102,157,246,0.25)";
  c.beginPath();
  c.arc(300, 900, 46 + 6 * Math.sin(t / 5), 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(300, 900, 19, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#4285F4";
  c.beginPath();
  c.arc(300, 900, 14, 0, Math.PI * 2);
  c.fill();
  statusBar(c, true);

  const typed = WORD.slice(0, Math.max(0, Math.min(WORD.length, Math.floor((t - 50) / 4) + 1)));
  if (!picked) {
    // search bar
    c.fillStyle = "#303846";
    rr(c, 28, 100, 544, 86, 43);
    c.fill();
    drawIcon(c, 50, 121, 44);
    c.font = `500 32px ${DISPLAY}`;
    c.textAlign = "left";
    if (t < 50) {
      c.fillStyle = "#9AA4B5";
      c.fillText("Search here", 116, 155);
    } else {
      c.fillStyle = "#FFFFFF";
      c.fillText(typed, 116, 155);
      if (Math.floor(t / 8) % 2 === 0) {
        const w = c.measureText(typed).width;
        c.fillRect(118 + w, 128, 3, 38);
      }
    }
    c.fillStyle = "#6B4FA8";
    c.beginPath();
    c.arc(528, 143, 24, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#FFFFFF";
    c.font = `700 24px ${DISPLAY}`;
    c.textAlign = "center";
    c.fillText("A", 528, 152);
    // suggestions
    if (t >= 78) {
      const rows: [string, string][] = [
        ["Heathrow Airport", "London, UK"],
        ["Heathrow Terminal 5", "Heathrow Airport"],
        ["Heathrow Terminals 2 & 3", "Heathrow Airport"],
      ];
      c.fillStyle = "#232A36";
      rr(c, 28, 200, 544, 300, 26);
      c.fill();
      rows.forEach(([a, b], i) => {
        const y = 210 + i * 96;
        if (i === 0 && t >= 96) {
          c.fillStyle = "rgba(102,157,246,0.22)";
          rr(c, 36, y, 528, 88, 18);
          c.fill();
        }
        c.fillStyle = "#3A4456";
        c.beginPath();
        c.arc(82, y + 44, 24, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#C9D1DD";
        c.beginPath();
        c.arc(82, y + 40, 8, 0, Math.PI * 2);
        c.fill();
        c.textAlign = "left";
        c.fillStyle = "#FFFFFF";
        c.font = `600 28px ${DISPLAY}`;
        c.fillText(a, 124, y + 40);
        c.fillStyle = "#9AA4B5";
        c.font = `400 22px ${DISPLAY}`;
        c.fillText(b, 124, y + 70);
      });
    }
    // keyboard
    if (t >= 42) {
      const up = interpolate(t, [42, 50], [1, 0], { ...CL, easing: ease });
      const y0 = 880 + up * 420;
      c.fillStyle = "#2A2C31";
      c.fillRect(0, y0, SW, SH - y0);
      const press = WORD[Math.floor((t - 50) / 4)]?.toLowerCase();
      KEYS.forEach((rowKeys, r) => {
        const kw = 52;
        const total = rowKeys.length * (kw + 6) - 6;
        rowKeys.split("").forEach((k, i) => {
          const x = (SW - total) / 2 + i * (kw + 6);
          const y = y0 + 24 + r * 92;
          const on = t >= 50 && t < 50 + WORD.length * 4 && press === k && (t - 50) % 4 < 3;
          c.fillStyle = on ? "#8E949E" : "#4A4D54";
          rr(c, x, y, kw, 76, 9);
          c.fill();
          c.fillStyle = "#FFFFFF";
          c.font = `500 30px ${DISPLAY}`;
          c.textAlign = "center";
          c.fillText(r === 0 && i === 0 && typed.length === 0 ? "Q" : k, x + kw / 2, y + 49);
        });
      });
      c.fillStyle = "#4A4D54";
      rr(c, 140, y0 + 300, 320, 76, 9);
      c.fill();
    }
  } else {
    // directions: from your location to the airport
    const card = interpolate(t, [104, 116], [0, 1], { ...CL, easing: ease });
    c.globalAlpha = card;
    c.fillStyle = "#232A36";
    rr(c, 28, 96, 544, 150, 28);
    c.fill();
    c.textAlign = "left";
    c.font = `500 26px ${DISPLAY}`;
    c.fillStyle = "#4285F4";
    c.beginPath();
    c.arc(64, 140, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#EA4335";
    c.beginPath();
    c.arc(64, 204, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#C9D1DD";
    c.fillText("Your location", 96, 149);
    c.fillStyle = "#FFFFFF";
    c.fillText("Heathrow Airport", 96, 213);
    // bottom sheet
    const sheetY = 960 + (1 - card) * 340;
    c.fillStyle = "#232A36";
    rr(c, 0, sheetY, SW, SH - sheetY + 40, 36);
    c.fill();
    c.fillStyle = "#59606D";
    rr(c, 270, sheetY + 14, 60, 8, 4);
    c.fill();
    c.fillStyle = "#81C995";
    c.font = `700 50px ${DISPLAY}`;
    c.fillText("1 hr 10 min", 44, sheetY + 96);
    c.fillStyle = "#C9D1DD";
    c.font = `500 26px ${DISPLAY}`;
    c.fillText("Arrive 08:10 · fastest route now", 44, sheetY + 140);
    const tap = t >= 168 && t < 178;
    c.fillStyle = tap ? "#8AB4F8" : "#669DF6";
    rr(c, 44, sheetY + 176, 200, 74, 37);
    c.fill();
    c.fillStyle = "#0B1A33";
    c.font = `700 30px ${DISPLAY}`;
    c.textAlign = "center";
    c.fillText("Start", 144, sheetY + 223);
    c.globalAlpha = 1;
  }
  c.restore();
};

// ---------- the phone ----------
const PW = 71.9;
const PH = 150;
const PD = 8.75;
const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
};
const planeUV = (g: THREE.BufferGeometry, w: number, h: number) => {
  const p = g.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / w + 0.5;
    uv[i * 2 + 1] = p.getY(i) / h + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};
const BURGUNDY = "#5E1626";

const Env: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
};
const Cam: React.FC = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = 26;
    camera.near = 1;
    camera.far = 3000;
    camera.position.set(0, 0, 640);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
};

type Draw = (c: CanvasRenderingContext2D, t: number) => void;
const Phone: React.FC<{ t: number; draw?: Draw }> = ({ t, draw = drawScreen }) => {
  const canvas = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = SW;
    cv.height = SH;
    return cv;
  }, []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(canvas);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [canvas]);
  draw(canvas.getContext("2d")!, t);
  tex.needsUpdate = true;
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(PW - 1.2, PH - 1.2, 10.5), { depth: PD - 1.2, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 4, curveSegments: 28 });
    g.translate(0, 0, -(PD - 1.2) / 2);
    return g;
  }, []);
  const screenGeo = useMemo(() => planeUV(new THREE.ShapeGeometry(roundedRect(PW - 3.6, PH - 3.6, 9.2), 28), PW - 3.6, PH - 3.6), []);
  const backGeo = useMemo(() => new THREE.ShapeGeometry(roundedRect(PW - 1.4, PH - 1.4, 10.2), 28), []);
  const plateau = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(PW - 1.6, 34, 9), { depth: 1.6, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 3, curveSegments: 20 });
    return g;
  }, []);
  const metal = <meshStandardMaterial color={BURGUNDY} metalness={0.85} roughness={0.3} envMapIntensity={1.2} />;
  const lens = (x: number, y: number, r = 6.3) => (
    <group position={[x, y, -PD / 2 - 2.4]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[r, r, 1.6, 40]} />
        <meshStandardMaterial color="#2A1A1E" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.85, 0]}>
        <cylinderGeometry args={[r * 0.72, r * 0.72, 0.2, 40]} />
        <meshPhysicalMaterial color="#05070C" metalness={0.2} roughness={0.05} clearcoat={1} envMapIntensity={1.5} />
      </mesh>
      <mesh position={[0, -0.95, 0]}>
        <cylinderGeometry args={[r * 0.3, r * 0.3, 0.05, 30]} />
        <meshBasicMaterial color="#1B2A4A" />
      </mesh>
    </group>
  );
  return (
    <group>
      <mesh geometry={geo}>
        <meshPhysicalMaterial attach="material-0" color="#06080C" metalness={0.1} roughness={0.08} clearcoat={1} envMapIntensity={1} />
        <meshStandardMaterial attach="material-1" color={BURGUNDY} metalness={0.85} roughness={0.3} envMapIntensity={1.2} />
      </mesh>
      {/* screen */}
      <mesh geometry={screenGeo} position={[0, 0, PD / 2 + 0.02]}>
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* back glass and the camera plateau */}
      <mesh geometry={backGeo} position={[0, 0, -PD / 2 - 0.02]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial color="#6A1C2C" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh geometry={plateau} position={[0, PH / 2 - 21, -PD / 2 - 1.9]}>
        {metal}
      </mesh>
      {lens(-22, PH / 2 - 13)}
      {lens(-22, PH / 2 - 29)}
      {lens(-8, PH / 2 - 21)}
      <mesh position={[20, PH / 2 - 14, -PD / 2 - 2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.4, 2.4, 0.4, 24]} />
        <meshBasicMaterial color="#EDEDED" />
      </mesh>
      <mesh position={[20, PH / 2 - 27, -PD / 2 - 2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.2, 2.2, 0.4, 24]} />
        <meshBasicMaterial color="#0A0A0A" />
      </mesh>
      {/* side buttons */}
      {[
        [-PW / 2 - 0.5, 42, 1, 6],
        [-PW / 2 - 0.5, 28, 1, 12],
        [-PW / 2 - 0.5, 12, 1, 12],
        [PW / 2 + 0.5, 30, 1, 18],
        [PW / 2 + 0.4, -18, 0.8, 14],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]}>
          <boxGeometry args={[w, h, 2.6]} />
          {i === 4 ? <meshPhysicalMaterial color="#1A0A0F" roughness={0.1} clearcoat={1} /> : metal}
        </mesh>
      ))}
    </group>
  );
};

// the whole shot: the phone flips in, opens Maps, then pushes towards the screen
export type Pose = { x?: number; y: number; z: number; rx: number; ry: number; rz?: number };
// draw and pose let another episode reuse the phone with its own screen and camera move; the defaults are the Maps shot
export const PhoneShot: React.FC<{ t: number; width: number; height: number; draw?: Draw; pose?: (t: number) => Pose }> = ({ t, width, height, draw, pose }) => {
  const flip = interpolate(t, [0, 26], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const out = interpolate(t, [176, 192], [0, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  const ry = Math.PI * (1 - flip) - 0.22 + 0.1 * interpolate(t, [26, 176], [0, 1], CL);
  const rx = 0.35 * (1 - flip) + 0.05;
  const y = 28 - 150 * (1 - flip) + 2 * Math.sin(t / 18);
  const z = 330 * out;
  const P: Pose = pose ? pose(t) : { y, z, rx, ry: ry * (1 - out) };
  return (
    <ThreeCanvas width={width} height={height}>
      <Cam />
      <Env />
      <ambientLight intensity={0.35} />
      <directionalLight position={[120, 160, 260]} intensity={1.6} />
      <directionalLight position={[-200, -40, 120]} intensity={0.5} color="#8FB1FF" />
      <group position={[P.x ?? 0, P.y, P.z]} rotation={[P.rx, P.ry, P.rz ?? 0]}>
        <Phone t={t} draw={draw} />
      </group>
    </ThreeCanvas>
  );
};
