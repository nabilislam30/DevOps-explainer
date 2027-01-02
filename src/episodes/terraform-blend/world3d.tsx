import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { interpolate, random, useCurrentFrame } from "remotion";

// A 3D world drawn like the 1980s manual style frame (styles7/style1.jpg): cream grid floor,
// beige hardware, navy outlines, red accents. Flat Lambert shading + pixel-width outlines.

export const COL = {
  cream: "#F1E9D8",
  card: "#FBF7EE",
  beige: "#E2D6BF",
  beigeDark: "#C9BBA0",
  navy: "#1E3E66",
  navyKey: "#4E6A8F",
  red: "#D9462F",
  screen: "#173356",
  green: "#7FD98E",
  text: "#E9E6DA",
  dim: "#9DB0C8",
  hot: "#FF7A66",
  purple: "#844FBA",
};

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INOUT = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

// ---------------- outlines ----------------

const EDGE_MATS = new Map<string, LineMaterial>();
const edgeMat = (color: string, width: number) => {
  const k = `${color}-${width}`;
  if (!EDGE_MATS.has(k)) EDGE_MATS.set(k, new LineMaterial({ color, linewidth: width, resolution: new THREE.Vector2(1080, 1920), fog: true } as never));
  return EDGE_MATS.get(k)!;
};
const EDGE_GEOS = new WeakMap<THREE.BufferGeometry, LineSegmentsGeometry>();
const edgeGeo = (geo: THREE.BufferGeometry) => {
  if (!EDGE_GEOS.has(geo)) EDGE_GEOS.set(geo, new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, 28)));
  return EDGE_GEOS.get(geo)!;
};
const LAMBERT = new Map<string, THREE.MeshLambertMaterial>();
const lambert = (color: string) => {
  if (!LAMBERT.has(color)) LAMBERT.set(color, new THREE.MeshLambertMaterial({ color }));
  return LAMBERT.get(color)!;
};

type V3 = [number, number, number];

// A solid with a navy outline
export const Solid: React.FC<{
  geo: THREE.BufferGeometry;
  color?: string;
  material?: THREE.Material;
  position?: V3;
  rotation?: V3;
  scale?: V3 | number;
  edge?: string;
  width?: number;
  shadow?: boolean;
  visible?: boolean;
}> = ({ geo, color = COL.beige, material, position, rotation, scale, edge = COL.navy, width = 3.2, shadow = true, visible = true }) => {
  const lines = useMemo(() => new LineSegments2(edgeGeo(geo), edgeMat(edge, width)), [geo, edge, width]);
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible}>
      <mesh geometry={geo} material={material ?? lambert(color)} castShadow={shadow} receiveShadow />
      <primitive object={lines} />
    </group>
  );
};

// ---------------- canvas textures (redrawn every frame, so fonts are always loaded) ----------------

export const useCanvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const { cv, tex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return { cv: c, tex: t };
  }, [w, h]);
  useCurrentFrame();
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  draw(ctx);
  tex.needsUpdate = true;
  return tex;
};

export type Seg = [string, string, boolean?]; // text, colour, bold
// Terminal screen: navy glass, glowing type, scanlines. Each line is shown up to `chars`.
export const drawTerm = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lines: { segs: Seg[]; chars: number }[],
  o: { size: number; pad?: number; lh?: number; hi?: number; hiP?: number; cursor?: boolean; frame: number },
) => {
  const pad = o.pad ?? o.size * 1.2;
  const lh = o.lh ?? o.size * 1.5;
  ctx.fillStyle = COL.screen;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.9);
  g.addColorStop(0, "rgba(60,110,170,0.25)");
  g.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let lastY = pad;
  let lastX = pad;
  lines.forEach((ln, i) => {
    const y = pad + i * lh;
    if (o.hi === i && (o.hiP ?? 0) > 0) {
      ctx.fillStyle = "rgba(255,122,102,0.22)";
      ctx.fillRect(pad * 0.5, y, (w - pad) * (o.hiP ?? 0), lh);
      ctx.fillStyle = COL.hot;
      ctx.fillRect(pad * 0.5, y, 8, lh);
    }
    let x = pad;
    let left = ln.chars;
    for (const [t, c, b] of ln.segs) {
      if (left <= 0) break;
      const s = t.slice(0, left);
      left -= s.length;
      ctx.font = `${b ? 700 : 500} ${o.size}px "IBM Plex Mono"`;
      ctx.fillStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = o.size * 0.35;
      ctx.textBaseline = "middle";
      ctx.fillText(s, x, y + lh / 2);
      x += ctx.measureText(s).width;
    }
    ctx.shadowBlur = 0;
    if (ln.chars > 0) {
      lastY = y;
      lastX = x;
    }
  });
  if (o.cursor && Math.floor(o.frame / 8) % 2 === 0) {
    ctx.fillStyle = COL.green;
    ctx.shadowColor = COL.green;
    ctx.shadowBlur = 12;
    ctx.fillRect(lastX + 4, lastY + lh * 0.18, o.size * 0.55, lh * 0.64);
    ctx.shadowBlur = 0;
  }
  const sweep = ((o.frame * 14) % (h + 300)) - 300;
  const sg = ctx.createLinearGradient(0, sweep, 0, sweep + 300);
  sg.addColorStop(0, "rgba(255,255,255,0)");
  sg.addColorStop(0.5, "rgba(255,255,255,0.04)");
  sg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(0, sweep, w, 300);
};

// Card print: cream paper, navy type
export const drawCard = (ctx: CanvasRenderingContext2D, w: number, h: number, draw: () => void, border = true) => {
  ctx.fillStyle = COL.card;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = COL.navy;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  }
  draw();
};

// ---------------- floor ----------------

const GRID_TEX = (() => {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = COL.cream;
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = "rgba(30,62,102,0.42)";
  x.fillRect(0, 0, 256, 4);
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(700, 240);
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
export const Floor: React.FC<{ tint?: string }> = ({ tint = "#FFFFFF" }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[160, 0, -60]} receiveShadow>
    <planeGeometry args={[700, 240]} />
    <meshLambertMaterial map={GRID_TEX ?? undefined} color={tint} />
  </mesh>
);

// ---------------- camera + light rig ----------------

// [frame, px, py, pz, tx, ty, tz, fov, roll?]
export type CamKey = [number, number, number, number, number, number, number, number, number?];
export const camAt = (f: number, keys: CamKey[]) => {
  const fr = keys.map((k) => k[0]);
  const v = (i: number) => interpolate(f, fr, keys.map((k) => k[i] ?? 0), { ...CL, easing: INOUT });
  return { pos: new THREE.Vector3(v(1), v(2), v(3)), target: new THREE.Vector3(v(4), v(5), v(6)), fov: v(7), roll: v(8) };
};

// Slow, layered sine drift that reads as a hand-held camera
const drift = (f: number, seed: number) => Math.sin(f * 0.043 + seed) * 0.6 + Math.sin(f * 0.091 + seed * 2.1) * 0.3 + Math.sin(f * 0.17 + seed * 3.7) * 0.1;

export const Rig: React.FC<{ keys: CamKey[]; shake?: [number, number]; handheld?: number; keyI?: number; rimI?: number }> = ({ keys, shake = [0, 0], handheld = 1, keyI = 1.25, rimI = 0.55 }) => {
  const f = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const light = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const { pos, target, fov, roll } = camAt(f, keys);
  useLayoutEffect(() => {
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 400;
    const k = 0.045 * handheld;
    camera.position.set(pos.x + drift(f, 1) * k, pos.y + drift(f, 2) * k, pos.z + drift(f, 3) * k * 0.5);
    camera.lookAt(target.x + drift(f, 4) * k * 0.4, target.y + drift(f, 5) * k * 0.4, target.z);
    camera.rotateZ(roll + shake[1] * 0.002 + drift(f, 6) * 0.004 * handheld);
    camera.translateX(shake[0] * 0.004);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const l = light.current;
    if (l) {
      l.position.set(target.x - 7, target.y + 14, target.z + 9);
      l.target.position.copy(target);
      l.target.updateMatrixWorld();
    }
    const r = rim.current;
    if (r) {
      r.position.set(target.x + 8, target.y + 6, target.z - 10);
      r.target.position.copy(target);
      r.target.updateMatrixWorld();
    }
  });
  return (
    <>
    <directionalLight ref={rim} intensity={rimI} color="#CFE0F5" />
    <directionalLight
      ref={light}
      intensity={keyI}
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-11}
      shadow-camera-right={11}
      shadow-camera-top={11}
      shadow-camera-bottom={-11}
      shadow-camera-near={1}
      shadow-camera-far={60}
      shadow-bias={-0.0006}
    />
    </>
  );
};

// ---------------- shared geometry ----------------

export const G = {
  box: (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt: number, rb: number, h: number, seg = 48, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open),
};

// ---------------- 80s computer ----------------

const PC = {
  base: G.box(3.0, 0.55, 2.3),
  body: G.box(2.8, 2.15, 1.9),
  slot: G.box(0.95, 0.07, 0.03),
  kb: G.box(2.9, 0.16, 0.95),
  key: G.box(0.15, 0.06, 0.15),
};
const KEY_POS: V3[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) KEY_POS.push([-1.25 + c * 0.192 + (r % 2) * 0.05, 0.11, -0.3 + r * 0.2]);

export const SCREEN = { w: 2.25, h: 1.6, y: 1.67, z: 0.735 };
export const Computer: React.FC<{ position?: V3; rotation?: V3; scale?: number; screen: THREE.Texture; keyboard?: boolean }> = ({ position, rotation, scale = 1, screen, keyboard = true }) => {
  const keys = useMemo(() => {
    const m = new THREE.InstancedMesh(PC.key, lambert(COL.navyKey), KEY_POS.length);
    const o = new THREE.Object3D();
    KEY_POS.forEach((p, i) => {
      o.position.set(...p);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = true;
    return m;
  }, []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Solid geo={PC.base} position={[0, 0.275, 0]} />
      <Solid geo={PC.slot} color={COL.navy} position={[0.7, 0.33, 1.16]} shadow={false} />
      <Solid geo={PC.body} position={[0, 1.6, -0.24]} />
      <mesh position={[0, SCREEN.y, SCREEN.z]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      {keyboard && <group position={[0, 0, 2.0]}>
        <Solid geo={PC.kb} position={[0, 0.08, 0]} />
        <primitive object={keys} />
      </group>}
    </group>
  );
};

// ---------------- the database and its shatter ----------------

const DISC = G.cyl(0.95, 0.95, 0.5);
const CUBE = G.box(0.3, 0.3, 0.3);
type Piece = { p: V3; v: V3; rv: V3; navy: boolean };
const PIECES: Piece[] = (() => {
  const out: Piece[] = [];
  let k = 0;
  for (let layer = 0; layer < 5; layer++) {
    for (let a = 0; a < 14; a++) {
      const r = a < 10 ? 0.75 : 0.32;
      const ang = (a < 10 ? a / 10 : (a - 10) / 4) * Math.PI * 2 + layer * 0.4;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = 0.18 + layer * 0.32;
      const sp = 2.2 + random(`v${k}`) * 2.6;
      const n = Math.hypot(x, z) || 1;
      out.push({
        p: [x, y, z],
        v: [(x / n) * sp + (random(`x${k}`) - 0.5), 1.6 + random(`u${k}`) * 3.2, (z / n) * sp + (random(`z${k}`) - 0.5)],
        rv: [random(`a${k}`) * 9 - 4.5, random(`b${k}`) * 9 - 4.5, random(`c${k}`) * 9 - 4.5],
        navy: random(`n${k}`) > 0.62,
      });
      k++;
    }
  }
  return out;
})();
const pieceAt = (pc: Piece, t: number) => {
  const half = 0.15;
  // time when it lands
  const a = 4.9;
  const disc = pc.v[1] * pc.v[1] + 4 * a * (pc.p[1] - half);
  const tl = (pc.v[1] + Math.sqrt(Math.max(0, disc))) / (2 * a);
  const tt = Math.min(t, tl);
  const y = Math.max(half, pc.p[1] + pc.v[1] * tt - a * tt * tt);
  return {
    pos: [pc.p[0] + pc.v[0] * tt, y, pc.p[2] + pc.v[2] * tt] as V3,
    rot: [pc.rv[0] * tt, pc.rv[1] * tt, pc.rv[2] * tt] as V3,
  };
};

// Name printed around the side of the drum, facing the camera (crisp at any angle)
const SideLabel: React.FC<{ text: string; tag?: string; facing: number; y: number }> = ({ text, tag, facing, y }) => {
  const tex = useCanvasTex(2048, 360, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 190px "IBM Plex Sans"';
    const tw = ctx.measureText(text).width;
    const tagW = tag ? 300 : 0;
    const x0 = 1024 - (tw + (tag ? tagW + 50 : 0)) / 2;
    ctx.fillStyle = COL.navy;
    ctx.textAlign = "left";
    ctx.fillText(text, x0, 190);
    if (tag) {
      const tx = x0 + tw + 50;
      ctx.fillStyle = COL.red;
      ctx.fillRect(tx, 105, tagW, 170);
      ctx.fillStyle = COL.card;
      ctx.font = '700 110px "IBM Plex Mono"';
      ctx.textAlign = "center";
      ctx.fillText(tag, tx + tagW / 2, 194);
    }
  });
  const arc = 1.9;
  const geo = useMemo(() => new THREE.CylinderGeometry(0.958, 0.958, 0.36, 96, 1, true, facing - arc / 2, arc), [facing]);
  return (
    <mesh geometry={geo} position={[0, y, 0]}>
      <meshBasicMaterial map={tex} transparent toneMapped={false} side={THREE.FrontSide} />
    </mesh>
  );
};

// t: 0 intact, >0 shattering (seconds of flight)
export const Database: React.FC<{ position: V3; t: number; label: string; tag?: string; rise?: number; facing?: number }> = ({ position, t, label, tag, rise = 1, facing = 0.36 }) => {
  if (rise <= 0) return null;
  const intact = t <= 0.02;
  return (
    <group position={position}>
      {intact ? (
        <group scale={[1, rise, 1]}>
          {[0, 1, 2].map((i) => (
            <Solid key={i} geo={DISC} position={[0, 0.25 + i * 0.54, 0]} />
          ))}
          <SideLabel text={label} tag={tag} facing={facing} y={0.79} />
        </group>
      ) : (
        PIECES.map((pc, i) => {
          const s = pieceAt(pc, t);
          return <Solid key={i} geo={CUBE} color={pc.navy ? COL.navyKey : COL.beige} position={s.pos} rotation={s.rot} width={2.4} />;
        })
      )}
    </group>
  );
};

// ---------------- a flat card standing on the floor, printed with a canvas ----------------

export const Card: React.FC<{ w: number; h: number; tex: THREE.Texture; position: V3; rotation?: V3; depth?: number }> = ({ w, h, tex, position, rotation, depth = 0.08 }) => {
  const geo = useMemo(() => G.box(w, h, depth), [w, h, depth]);
  return (
    <group position={position} rotation={rotation}>
      <Solid geo={geo} color={COL.card} />
      <mesh position={[0, 0, depth / 2 + 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

// Sprite label that always faces the camera
export const Label: React.FC<{ tex: THREE.Texture; position: V3; scale: [number, number]; opacity?: number }> = ({ tex, position, scale, opacity = 1 }) => (
  <sprite position={position} scale={[scale[0], scale[1], 1]}>
    <spriteMaterial map={tex} transparent opacity={opacity} toneMapped={false} depthTest={false} />
  </sprite>
);

// ---------------- padlock ----------------

const LOCK = { body: G.box(0.95, 0.78, 0.36), shackle: new THREE.TorusGeometry(0.3, 0.075, 14, 32, Math.PI) };
export const Padlock: React.FC<{ position: V3; shut: number }> = ({ position, shut }) => (
  <group position={position}>
    <Solid geo={LOCK.shackle} color={COL.navyKey} position={[0, 0.39 + 0.16 * (1 - shut), 0]} />
    <Solid geo={LOCK.body} color={shut > 0.5 ? COL.red : COL.card} />
  </group>
);

// ---------------- Terraform symbol as four extruded, bevelled blocks ----------------

const BLOCK_PTS: [number, number][][] = [
  [[8.72, 4.23], [8.72, 11.805], [15.281, 15.592], [15.281, 8.018]],
  [[1.44, 0], [1.44, 7.575], [8.001, 11.365], [8.001, 3.787]],
  [[8.72, 12.635], [8.72, 20.21], [15.28, 24], [15.28, 16.422]],
  [[22.56, 4.227], [15.999, 8.018], [15.999, 15.592], [22.559, 11.805]],
];
export const LOGO_GEOS = BLOCK_PTS.map((pts) => {
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? sh.lineTo((x - 12) * 0.1, (12 - y) * 0.1) : sh.moveTo((x - 12) * 0.1, (12 - y) * 0.1)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 4 });
  g.translate(0, 0, -0.11);
  return g;
});
