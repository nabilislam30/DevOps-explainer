import React from "react";
import * as THREE from "three";
import { interpolate, useCurrentFrame } from "remotion";
import { COL, Card, Computer, G, Seg, Solid, drawCard, drawTerm, useCanvasTex } from "../terraform-blend/world3d";
import { CL, Dust, FALL, SITE, V3, ease, popIn } from "./kit";

// Things the lessons keep using: a numbered server, a code card, a terminal, text plates.

const GHOST = new THREE.MeshBasicMaterial({ color: "#7FA6D6", transparent: true, opacity: 0.26, depthWrite: false });
export const falling = (f: number, at: number, from = 9) => interpolate(f, [at, at + 10], [from, 0], { ...CL, easing: FALL }); // lands at + 10

export const Srv: React.FC<{ position: V3; label?: string; at?: number; scale?: number; ghost?: boolean; rotation?: V3; tint?: string }> = ({ position, label = "web", at = -99, scale = 1, ghost = false, rotation, tint = COL.navy }) => {
  const f = useCurrentFrame();
  const face = useCanvasTex(400, 640, (ctx) => {
    ctx.fillStyle = COL.beige;
    ctx.fillRect(0, 0, 400, 640);
    ctx.fillStyle = "rgba(30,62,102,0.55)";
    for (let i = 0; i < 5; i++) ctx.fillRect(50, 60 + i * 70, 300, 26);
    ctx.fillStyle = tint;
    ctx.fillRect(36, 440, 328, 140);
    ctx.fillStyle = COL.card;
    ctx.font = `700 ${label.length > 4 ? 64 : 96}px "IBM Plex Mono"`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 200, 512);
  });
  if (ghost) return <Solid geo={SITE.server} material={GHOST} edge="#3F6CA6" width={3} shadow={false} position={[position[0], position[1] + 0.725 * scale, position[2]]} scale={scale} />;
  if (f < at) return null;
  const squash = f >= at + 10 && f < at + 18 ? 1 - 0.12 * Math.sin(((f - at - 10) / 8) * Math.PI) : 1;
  return (
    <>
      <group position={[position[0], position[1] + falling(f, at), position[2]]} rotation={rotation} scale={[scale, scale * squash, scale]}>
        <Solid geo={SITE.server} position={[0, 0.725, 0]} />
        <mesh position={[0, 0.725, 0.453]}>
          <planeGeometry args={[0.86, 1.36]} />
          <meshBasicMaterial map={face} toneMapped={false} />
        </mesh>
      </group>
      <Dust at={at + 10} position={[position[0], position[1] + 0.02, position[2]]} r={0.75 * scale} />
    </>
  );
};

export type Line = { t: string; at?: number; hot?: number; cool?: number; color?: string }; // typed from `at`, lit from `hot` until `cool`
export const Code: React.FC<{ lines: Line[]; w: number; h: number; position: V3; rotation?: V3; name?: string; size?: number; numbers?: boolean; scale?: number }> = ({ lines, w, h, position, rotation = [-0.06, 0, 0], name = "main.tf", size = 0.17, numbers = false, scale = 1 }) => {
  const f = useCurrentFrame();
  const k = 300, px = size * k;
  const tex = useCanvasTex(Math.round(w * k), Math.round(h * k), (ctx) =>
    drawCard(ctx, w * k, h * k, () => {
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = COL.red;
      ctx.font = `700 ${px}px "IBM Plex Mono"`;
      ctx.fillText(name, px, px * 1.25);
      lines.forEach((l, i) => {
        const y = px * 2.9 + i * px * 1.6;
        const on = l.hot === undefined ? 0 : ease(f, l.hot, l.hot + 6) * (1 - ease(f, l.cool ?? 1e6, (l.cool ?? 1e6) + 8));
        if (on > 0) {
          ctx.fillStyle = `rgba(217,70,47,${0.2 * on})`;
          ctx.fillRect(px * 0.5, y - px * 0.8, w * k - px, px * 1.6);
          ctx.fillStyle = `rgba(217,70,47,${on})`;
          ctx.fillRect(px * 0.5, y - px * 0.8, 9, px * 1.6);
        }
        ctx.font = `700 ${px}px "IBM Plex Mono"`;
        if (numbers) {
          ctx.fillStyle = on > 0.5 ? COL.red : "rgba(30,62,102,0.4)";
          ctx.fillText(String(i + 1), px, y);
        }
        ctx.fillStyle = l.color ?? COL.navy;
        ctx.fillText(l.t.slice(0, Math.max(0, Math.floor((f - (l.at ?? -99)) * 2.4))), px * (numbers ? 2.2 : 1), y);
      });
    }),
  );
  return <group scale={scale} position={position}><Card w={w} h={h} tex={tex} position={[0, 0, 0]} rotation={rotation} /></group>;
};

export type TermLine = { segs: Seg[]; at: number; fast?: boolean };
export const Terminal: React.FC<{ lines: TermLine[]; position?: V3; rotation?: V3; scale?: number; size?: number }> = ({ lines, position, rotation, scale, size = 92 }) => {
  const f = useCurrentFrame();
  const screen = useCanvasTex(2048, 1456, (ctx) =>
    drawTerm(ctx, 2048, 1456, lines.filter((l) => f >= l.at).slice(-9).map((l) => ({ segs: l.segs, chars: Math.floor((f - l.at) * (l.fast ? 9 : 1.9)) })), { size, cursor: true, frame: f }),
  );
  return <Computer screen={screen} position={position} rotation={rotation} scale={scale} />;
};

// a thick tile with words on it
export const Plate: React.FC<{ text: string; position: V3; w?: number; h?: number; bg?: string; fg?: string; rotation?: V3; scale?: number; align?: "left" | "center"; font?: number; depth?: number }> = ({ text, h = 0.44, w = text.length * 0.155 + 0.24, position, bg = COL.card, fg = COL.navy, rotation, scale = 1, align = "center", font = 0.255, depth = 0.16 }) => {
  const k = 260;
  const tex = useCanvasTex(Math.round(w * k), Math.round(h * k), (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w * k, h * k);
    ctx.strokeStyle = COL.navy;
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, w * k - 6, h * k - 6);
    ctx.fillStyle = fg;
    ctx.font = `700 ${font * k}px "IBM Plex Mono"`;
    ctx.textBaseline = "middle";
    ctx.textAlign = align;
    ctx.fillText(text, align === "center" ? (w * k) / 2 : 0.13 * k, h * k * 0.53);
  });
  return scale > 0.01 ? <group scale={scale} position={position}><Card w={w} h={h} tex={tex} position={[0, 0, 0]} rotation={rotation} depth={depth} /></group> : null;
};

// a sheet of light that sweeps over things while Terraform checks them
const SHEET = new THREE.MeshBasicMaterial({ color: "#7FD98E", transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
export const Scan: React.FC<{ from: number; to: number; a: number; b: number; z?: number; h?: number; d?: number }> = ({ from, to, a, b, z = 0, h = 1.9, d = 2.4 }) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  return (
    <mesh material={SHEET} position={[a + (b - a) * ease(f, from, to), h / 2, z]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[d, h]} />
    </mesh>
  );
};
export const BOX = G.box(1, 1, 1);
export { popIn };

// a big red button on a post. press(f, [frames]) is how far down it is, 0 to 1.
export const press = (f: number, list: number[]) => Math.max(0, ...list.map((p) => interpolate(f, [p - 4, p, p + 2, p + 8], [0, 1, 1, 0], CL)));
const BTN = { post: G.box(0.62, 0.86, 0.5), lip: G.cyl(0.27, 0.29, 0.08, 36), cap: G.cyl(0.22, 0.22, 0.16, 36) };
export const Button: React.FC<{ position: V3; text: string; down: number }> = ({ position, text, down }) => (
  <group position={position}>
    <Solid geo={BTN.post} position={[0, 0.43, 0]} />
    <Solid geo={BTN.lip} position={[0, 0.9, 0]} color={COL.beigeDark} />
    <Solid geo={BTN.cap} position={[0, 1.0 - 0.09 * down, 0]} color={COL.red} />
    <Plate text={text} w={0.56} h={0.26} font={0.14} depth={0.03} position={[0, 0.5, 0.26]} bg={COL.navy} fg={COL.card} />
  </group>
);
// where a hand must be to press it
export const onButton = (b: V3, down: number): V3 => [b[0] + 0.06, b[1] + 1.3 - 0.13 * down, b[2] - 0.04];
