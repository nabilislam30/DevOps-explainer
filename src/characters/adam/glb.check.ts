// Does Adam.glb work on its own in Three.js, without Blender? Plays every clip and measures the face against Blender.
// npx esbuild src/characters/adam/glb.check.ts --bundle --platform=node --format=cjs --outfile=<tmp>/glb.cjs && node <tmp>/glb.cjs <Adam.glb> <json from blender/adam/check_blend.py>
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

(globalThis as any).self = globalThis;
const [glb, truth] = process.argv.slice(2);
const buf = readFileSync(glb);
const jl = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jl).toString());
for (const m of json.materials) { delete m.normalTexture; delete m.pbrMetallicRoughness?.baseColorTexture; } // pictures need a browser; the shape does not
delete json.textures; delete json.images;
let js = Buffer.from(JSON.stringify(json));
js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + buf.length - 20 - jl, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const all = Buffer.concat([head, js, buf.subarray(20 + jl)]);
const t = JSON.parse(readFileSync(truth, "utf8"));

const gltf = await0(new GLTFLoader().parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer, ""));
function await0<T>(p: Promise<T>) { return p; }
gltf.then((g) => {
  const faces: THREE.SkinnedMesh[] = [];
  g.scene.traverse((o: any) => { if (o.isSkinnedMesh && o.morphTargetDictionary?.eyeBlinkLeft !== undefined && o.morphTargetDictionary.jawOpen !== undefined) faces.push(o); });
  console.log("clips", g.animations.length, "| face pieces", faces.length, "| controls", Object.keys(faces[0].morphTargetDictionary!).length);
  // every Blender point -> the same point in the web file
  const rest = t.rest.map(([x, y, z]: number[]) => [x, z, -y]);
  const where: [THREE.SkinnedMesh, number][] = rest.map(() => null);
  const best = new Float64Array(rest.length).fill(1e9);
  for (const m of faces) {
    const p = m.geometry.attributes.position;
    const grid = new Map<string, number[]>();
    const key = (x: number, y: number, z: number) => `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
    for (let i = 0; i < p.count; i++) { const k = key(p.getX(i), p.getY(i), p.getZ(i)); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
    rest.forEach((r: number[], j: number) => {
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const i of grid.get(key(r[0] + a / 2000, r[1] + b / 2000, r[2] + c / 2000)) ?? []) {
        const d = Math.hypot(p.getX(i) - r[0], p.getY(i) - r[1], p.getZ(i) - r[2]);
        if (d < best[j]) { best[j] = d; where[j] = [m, i]; }
      }
    });
  }
  const ok = where.map((w, i) => (w && best[i] < 1e-5 ? i : -1)).filter((i) => i >= 0);
  console.log("points matched", ok.length, "of", rest.length);
  const mixer = new THREE.AnimationMixer(g.scene);
  const v = new THREE.Vector3();
  let bad = 0;
  for (const [name, pts] of Object.entries<number[][]>(t.poses)) {
    mixer.stopAllAction();
    const [whole, frame] = name.split("#"), [a, pc] = whole.split("@");
    const mix = pc ? [[a, +pc / 100], ["01_Neutral", 1 - +pc / 100]] : a.split("+").map((n, _, l) => [n, 1 / l.length]);
    for (const [n, w] of mix as [string, number][]) { const c = THREE.AnimationClip.findByName(g.animations, n); if (!c) throw new Error("no clip " + n); const act = mixer.clipAction(c).reset().setEffectiveWeight(w).play(); act.time = +(frame ?? 0) / 30; }
    mixer.update(0);
    g.scene.updateMatrixWorld(true);
    let worst = 0, sum = 0;
    for (const i of ok) {
      const [m, k] = where[i];
      m.getVertexPosition(k, v).applyMatrix4(m.matrixWorld);
      const d = Math.hypot(v.x - pts[i][0], v.y - pts[i][2], v.z + pts[i][1]) * 1000;
      worst = Math.max(worst, d); sum += d;
    }
    const good = worst < 1;
    bad += good ? 0 : 1;
    console.log(name.padEnd(30), "mean", (sum / ok.length).toFixed(3), "mm  worst", worst.toFixed(3), "mm", good ? "ok" : "DIFFERENT");
  }
  console.log(bad ? `${bad} DIFFERENT` : "all the same as Blender");
});
