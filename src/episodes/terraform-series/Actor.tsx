import React, { createContext, useContext } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Adam } from "../../characters/adam/Adam";
import { Direction, Track, at, direct } from "../../characters/adam/act";
import { Face, PoseState, fromThree } from "../../characters/adam/solve";
import { Mood, V3 } from "./kit";

// Adam on a Terraform Deep Dive set. Wrap the contents of the <ThreeCanvas> in <Stage> once, then place <Actor> anywhere inside.

type StageInfo = { model: THREE.Group | null; mood: Mood };
const StageContext = createContext<StageInfo>({ model: null, mood: {} as Mood });
export const Stage: React.FC<StageInfo & { children: React.ReactNode }> = ({ model, mood, children }) => <StageContext.Provider value={{ model, mood }}>{children}</StageContext.Provider>;

const RAD = Math.PI / 180;
// how bright his own soft studio light is, following the light on the set
const glowOf = (m: Mood) => Math.min(0.62, 0.44 + 0.18 * (m.hemi / 1.05));

export type Cue = { wrist: V3; side: "L" | "R"; w: number }; // a point in the same space as his position, and how much he reaches for it
export type ActorProps = {
  path: V3 | Track<V3>; // where he stands
  turn?: number | Track<number[]>; // degrees: 0 faces the viewer, + towards the viewer's right
  tilt?: V3; // extra rotation of the whole body, for falls
  size?: number;
  d: Direction;
  extra?: PoseState;
  mouth?: Face;
  reach?: Cue[];
  glow?: number;
};
export const Actor: React.FC<ActorProps> = ({ path, turn = 0, tilt = [0, 0, 0], size = 1.3, d, extra = {}, mouth, reach = [], glow = 1 }) => {
  const f = useCurrentFrame();
  const { model, mood } = useContext(StageContext);
  const p = (Array.isArray(path[0]) ? at("pos", path as Track<V3>, f) : path) as V3;
  const y = typeof turn === "number" ? turn : at("foot", turn, f)[0];
  const ex: PoseState = { ...extra };
  for (const r of reach) {
    if (r.w <= 0) continue;
    const inv = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0] * RAD, y * RAD, tilt[2] * RAD, "YXZ")), new THREE.Vector3(size, size, size)).invert();
    const q = new THREE.Vector3(...r.wrist).applyMatrix4(inv);
    ex[r.side === "L" ? "reachL" : "reachR"] = [...fromThree([q.x, q.y, q.z]), Math.min(1, r.w)];
  }
  const { pose, face } = direct(f, d, ex, mouth);
  return (
    <group position={p} rotation={new THREE.Euler(tilt[0] * RAD, y * RAD, tilt[2] * RAD, "YXZ")}>
      <Adam model={model} pose={pose} face={face} scale={size} glow={glowOf(mood) * glow} skin={1.15} />
    </group>
  );
};
