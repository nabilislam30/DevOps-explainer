import React, { useLayoutEffect } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { Buildings, CarFleet, Crowd, MapGround, Palms, Sky, StreetLights, Sun } from "./kit";
import { GTA_CITY, GTA_MAP_COLOURS, mapTexture } from "./city";

const SKY = { top: "#1B2A55", mid: "#E0875A", bottom: "#2A2230", sun: [1, 0.08, -0.3] as [number, number, number], sunColor: "#FFB37A" };
const LOOK = { wall: "#3A3F4C", glass: "#1C2433", lit: ["#FFD9A0", "#FFE7C2", "#9CC8FF"], litShare: 0.35 };

const Cam: React.FC<{ pos: [number, number, number]; target: [number, number, number]; fov: number }> = ({ pos, target, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = fov; camera.near = 0.3; camera.far = 6000;
    camera.position.set(...pos); camera.lookAt(...target); camera.updateProjectionMatrix();
  }, [camera, pos, target, fov]);
  return null;
};

export const KitTest: React.FC = () => {
  const f = useCurrentFrame();
  const street = f >= 1;
  const tex = mapTexture(GTA_CITY, GTA_MAP_COLOURS);
  const people = Array.from({ length: 30 }, (_, i) => ({
    p: new THREE.Vector3((random(`x${i}`) - 0.5) * 30, 0, (random(`z${i}`) - 0.5) * 30),
    yaw: random(`y${i}`) * 6.28, phase: f * 0.25 + i, walk: 1,
    shirt: ["#3B82F6", "#E5E7EB", "#EF4444", "#10B981", "#1F2937"][i % 5], legs: ["#1F2A44", "#3B3B3B", "#6B5B45"][i % 3], skin: ["#F1C7A3", "#8D5A3B", "#C68E63", "#5C3A26"][i % 4],
  }));
  const cars = Array.from({ length: 12 }, (_, i) => ({ p: new THREE.Vector3(-3 + (i % 2) * 6, 0, -60 + i * 11), yaw: i % 2 ? Math.PI : 0, color: ["#C0392B", "#ECF0F1", "#2C3E50", "#7F8C8D"][i % 4] }));
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} shadows>
        <Cam pos={street ? [14, 5, 34] : [900, 160, 420]} target={street ? [0, 2, 0] : [150, 40, -150]} fov={street ? 50 : 50} />
        <Sky look={SKY} />
        <fog attach="fog" args={["#C98A6E", 300, 2600]} />
        <hemisphereLight args={["#F2B38C", "#20222C", 0.6]} />
        <Sun dir={[1, 0.25, -0.3]} color="#FFC28F" intensity={2.4} area={street ? 120 : 1100} />
        <MapGround texture={tex} size={2200} />
        <Buildings items={GTA_CITY.buildings} tile={26} look={LOOK} seed="vc" glow={1.6} />
        <Palms items={GTA_CITY.palms} />
        <StreetLights items={GTA_CITY.lamps} h={9} />
        <Crowd people={people} />
        <CarFleet cars={cars} len={4.5} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
