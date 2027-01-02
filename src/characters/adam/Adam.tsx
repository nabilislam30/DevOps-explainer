import React, { useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { Bones, Face, PoseState, applyPose, controls, readBones } from "./solve";

// The one and only Adam, built by blender/adam to match the five expression sheets of 2 Jan 2027: change poses, faces, light and places, never the model.

let file: Promise<THREE.Group> | null = null;
const load = () => (file ??= new GLTFLoader().loadAsync(staticFile("adam/Adam.glb")).then((g) => Object.assign(g.scene, { animations: g.animations })));

// Load him once per composition and pass him to <Adam model={...}>. Mount the <ThreeCanvas> only once he is there:
// a canvas that is already up does not redraw when a model arrives late.
export const useAdam = () => {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [handle] = useState(() => delayRender("Loading Adam"));
  useLayoutEffect(() => {
    load().then(setModel);
  }, []);
  useLayoutEffect(() => {
    if (model) continueRender(handle);
  }, [model, handle]);
  return model;
};

const ROUGH: Record<string, number> = { skin: 0.6, hair: 0.5, overshirt: 0.9, tee: 0.92, chino: 0.9, white: 0.6, trainer: 0.6, eye: 0.35, mouth: 0.5, button: 0.45 };
// light bleeds softly past the edge of the shadow on skin, tinted warm
const softSkin = (m: THREE.MeshPhysicalMaterial) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_physical_pars_fragment>",
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );",
        `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
         float wrapNL = dot( geometryNormal, directLight.direction );
         vec3 wrapped = clamp( ( wrapNL + vec3( .34, .17, .11 ) ) / ( 1. + vec3( .34, .17, .11 ) ), 0., 1. ) - max( wrapNL, 0. );
         reflectedLight.directDiffuse += max( wrapped, 0. ) * directLight.color * BRDF_Lambert( material.diffuseContribution );`,
      ),
    );
  };
  return m;
};
// A photo studio around him: one big soft lamp high on the viewer's left, a wide fill on the right, a bright strip behind.
// Only Adam's materials use it, so it can be dimmed per scene without touching the set.
const studio = (gl: THREE.WebGLRenderer) => {
  const s = new THREE.Scene();
  const panel = (w: number, h: number, p: [number, number, number], c: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#E9E2DA").multiplyScalar(0.62), side: THREE.BackSide })));
  panel(7, 6, [-6, 6, 7], "#FFF1DF", 4.6);
  panel(7, 8, [8, 1, 6], "#F3F5FF", 1.5);
  panel(8, 3, [3, 7, -8], "#EAF2FF", 3.2);
  panel(14, 14, [0, -7, 0], "#C9B49C", 0.5);
  const pm = new THREE.PMREMGenerator(gl);
  const t = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return t;
};
const dress = (o: THREE.Mesh) => {
  const old = o.material as THREE.MeshStandardMaterial;
  const n = old.name;
  if (n === "glint") {
    o.material = new THREE.MeshBasicMaterial({ color: "#E9E6E2", toneMapped: false });
    o.castShadow = false;
    return;
  }
  if (n === "wash" || n === "tear") {
    // a blush or tired shade that fades out at its edge (alpha is stored per vertex), and wet tears
    const wet = n === "tear";
    o.material = new THREE.MeshPhysicalMaterial({ name: n, vertexColors: !wet, color: "#FFFFFF", transparent: true, opacity: wet ? 0.42 : 1, depthWrite: false, roughness: wet ? 0.08 : 0.7, specularIntensity: wet ? 1 : 0.1, toneMapped: false });
    o.castShadow = false;
    o.renderOrder = wet ? 3 : 2;
    return;
  }
  const m = new THREE.MeshPhysicalMaterial({ name: n, vertexColors: true, roughness: ROUGH[n] ?? 0.7, metalness: 0, specularIntensity: n === "hair" ? 0.5 : n === "eye" ? 0.5 : 0.25, toneMapped: false, side: old.side });
  if (old.normalMap) {
    m.normalMap = old.normalMap;
    m.normalScale.set(0.3, 0.3);
    m.normalMap.anisotropy = 8;
  }
  if (n === "overshirt" || n === "chino" || n === "tee") {
    m.sheen = 0.25;
    m.sheenRoughness = 0.7;
    m.sheenColor.set(n === "overshirt" ? "#3E5688" : "#777777");
  }
  if (n === "tee" || n === "trainer") m.color.setScalar(0.86); // keeps the folds visible on white
  if (n === "hair") m.color.set("#B9C2D4");
  o.material = n === "skin" ? softSkin(m) : m;
  o.castShadow = n !== "eye";
  o.receiveShadow = true;
};

// A clip stored in Adam.glb: its name, the second to show, and how much of it (0..1). Weights that add up to less than 1 are filled with 01_Neutral.
export type Play = { clip: string; time?: number; weight?: number };
type Props = { model: THREE.Group | null; pose?: PoseState; play?: Play[]; face?: Face; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; visible?: boolean; glow?: number; skin?: number };
export const Adam: React.FC<Props> = ({ model, pose = {}, play, face, position, rotation, scale = 1, visible = true, glow = 1, skin = 1 }) => {
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => studio(gl), [gl]);
  const me = useMemo(() => {
    if (!model) return null;
    const root = SkeletonUtils.clone(model);
    const meshes: THREE.SkinnedMesh[] = [];
    root.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (!s.isMesh) return;
      s.frustumCulled = false;
      dress(s);
      meshes.push(s);
    });
    return { root, meshes, bones: readBones(root) as Bones, mixer: new THREE.AnimationMixer(root) };
  }, [model]);
  if (!me) return null;
  if (play) {
    const list = play.map((p) => ({ time: 0, weight: 1, ...p })), rest = 1 - list.reduce((a, p) => a + p.weight, 0);
    me.mixer.stopAllAction();
    for (const p of rest > 1e-4 ? [...list, { clip: "01_Neutral", time: 0, weight: rest }] : list) {
      const c = THREE.AnimationClip.findByName(model!.animations, p.clip);
      if (!c) throw new Error(`Adam.glb has no clip called ${p.clip}`);
      const a = me.mixer.clipAction(c).reset().setEffectiveWeight(p.weight).play();
      a.time = Math.min(p.time, c.duration);
    }
    me.mixer.update(0);
  } else applyPose(me.bones, pose);
  const all = play ? null : controls(face ?? {}, pose);
  for (const m of me.meshes) {
    const mat = m.material as THREE.MeshPhysicalMaterial;
    if (mat.isMeshPhysicalMaterial) {
      mat.envMap = env;
      mat.envMapIntensity = glow;
      if (mat.name === "skin") mat.color.setScalar(skin); // lifts his skin back to its own tone on dimmer sets
    }
    if (!all || !m.morphTargetDictionary || !m.morphTargetInfluences) continue;
    for (const [k, i] of Object.entries(m.morphTargetDictionary)) m.morphTargetInfluences[i] = all[k] ?? 0;
  }
  return (
    <group position={position} rotation={rotation} scale={scale} visible={visible}>
      <primitive object={me.root} />
    </group>
  );
};
