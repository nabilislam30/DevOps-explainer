import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { Adam, useAdam } from "../../characters/adam/Adam";
import { direct } from "../../characters/adam/act";
import { Feeling, PoseState, RIG, solve } from "../../characters/adam/solve";
import { WhyIac, WHY_IAC_FRAMES } from "./clip01/WhyIac";
import { Episode01, EPISODE_01_FRAMES } from "./Episode01";
import { Declarative, DECLARATIVE_FRAMES } from "./clip02/Declarative";
import { Anatomy, ANATOMY_FRAMES } from "./clip03/Anatomy";
import { Opening, OPENING_FRAMES } from "./opening/Opening";
import tests from "../../../blender/adam/test-poses.json";

// Quick entry point for working on the series: npx remotion still src/episodes/terraform-series/dev.tsx <id> out.png

const Cam: React.FC<{ z: number; y: number; fov: number; x?: number }> = ({ z, y, fov, x = 0 }) => {
  const c = useThree((s) => s.camera) as never as import("three").PerspectiveCamera;
  c.position.set(x, y, z);
  c.fov = fov;
  c.lookAt(0, y, 0);
  c.updateProjectionMatrix();
  return null;
};
const Lab: React.FC<{ full?: boolean; feeling?: Feeling }> = ({ full, feeling = "Friendly smile" }) => {
  const f = useCurrentFrame();
  const model = useAdam();
  const { pose, face } = direct(f, { mood: [[0, feeling]], blinks: [] });
  return (
    <AbsoluteFill style={{ background: "#FBEEDA" }}>
      {model && <ThreeCanvas width={1080} height={1920} flat shadows>
        <Cam y={full ? 0.9 : 1.42} z={6} fov={full ? 20 : 10} />
        <hemisphereLight args={["#FFF3E2", "#B7A58F", 0.5]} />
        <directionalLight position={[-1.7, 3.1, 3.2]} intensity={1.5} color="#FFF4E3" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-1.2} shadow-camera-right={1.2} shadow-camera-top={1.4} shadow-camera-bottom={-1.4} shadow-bias={-0.0004} shadow-normalBias={0.006} shadow-radius={6} />
        <directionalLight position={[1.5, 2.7, -2.6]} intensity={0.9} color="#F2F7FF" />
        <Adam model={model} pose={pose} face={face} />
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
// The clips stored in Adam.glb, played by three.js alone. "portrait" frames him like the reference sheets; without a clip, frame n shows expression n + 1.
const STILLS = Object.keys(RIG.expressions).map((n, i) => `${String(i + 1).padStart(2, "0")}_${n.split(" ").map((w) => w[0].toUpperCase() + w.slice(1)).join("")}`);
const Lights: React.FC = () => (
  <>
    <hemisphereLight args={["#FFF6EA", "#C4B29C", 0.55]} />
    <directionalLight position={[-1.7, 3.4, 3.2]} intensity={1.5} color="#FFF6E8" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-1.2} shadow-camera-right={1.2} shadow-camera-top={1.4} shadow-camera-bottom={-1.4} shadow-bias={-0.0004} shadow-normalBias={0.006} shadow-radius={6} />
    <directionalLight position={[1.5, 2.7, -2.6]} intensity={0.9} color="#F2F7FF" />
  </>
);
const Glb: React.FC<{ clip?: string; view: "portrait" | "full" }> = ({ clip, view }) => {
  const f = useCurrentFrame(), model = useAdam(), { width, height, fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#FDF4E7" }}>
      {model && <ThreeCanvas width={width} height={height} flat shadows>
        {view === "portrait" ? <Cam y={1.47} z={12} fov={3.091} /> : <Cam y={0.9} z={6.6} fov={20} />}
        <Lights />
        <Adam model={model} play={[clip ? { clip, time: f / fps } : { clip: STILLS[f] }]} />
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
// his turnaround and his idle loop, 240 frames each
const Show: React.FC<{ spin: boolean }> = ({ spin }) => {
  const f = useCurrentFrame();
  const model = useAdam();
  // the idle repeats: the last second melts back into the first
  const a = direct(f, { mood: [[0, "Friendly smile"]], blinks: [40, 112, 121, 200], energy: 0 });
  const w = Math.PI * 2 / 240, br = Math.sin(f * w * 3), sw = Math.sin(f * w);
  const pose: PoseState = spin ? a.pose : { ...a.pose, armL: "soft", armR: "soft", shrug: [br * 0.8, br * 0.8], chest: [-br * 0.6, -sw * 0.8, 0], spine: [0, -sw * 1.1, 0], hips: [0, sw * 1.5, 0], pos: [sw * 0.05, 0, -0.012], head: [br * 0.4, sw * 1.2, Math.sin(f * w * 2) * 3.5], gaze: [Math.sin(f * w * 2 + 0.5) * 5, 0] };
  return (
    <AbsoluteFill style={{ background: "#FDF4E7" }}>
      {model && <ThreeCanvas width={1080} height={1920} flat shadows>
        <Cam y={0.9} z={6.6} fov={20} />
        <hemisphereLight args={["#FFF3E2", "#B7A58F", 0.5]} />
        <directionalLight position={[-1.7, 3.1, 3.2]} intensity={1.5} color="#FFF4E3" castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={1.6} shadow-camera-bottom={-1.6} shadow-bias={-0.0004} shadow-normalBias={0.006} shadow-radius={6} />
        <directionalLight position={[1.5, 2.7, -2.6]} intensity={0.9} color="#F2F7FF" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <shadowMaterial opacity={0.22} color="#1E3E66" />
        </mesh>
        <Adam model={model} pose={pose} face={a.face} rotation={[0, spin ? (f / 240) * Math.PI * 2 : 0, 0]} />
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
// the TypeScript solver against Blender's own numbers, on the rest pose data the exporter wrote
const Check: React.FC = () => {
  const G = solve({}).G;
  return <AbsoluteFill style={{ background: "#fff", fontSize: 40, padding: 60 }}>bones {Object.keys(G).length} / {RIG.bones.length}, tests {tests.length}</AbsoluteFill>;
};
const Dev: React.FC = () => (
  <>
    <Composition id="Lab" component={Lab} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ full: true }} />
    <Composition id="LabFace" component={Lab} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ full: false }} />
    <Composition id="Turnaround" component={Show} width={1080} height={1920} fps={30} durationInFrames={240} defaultProps={{ spin: true }} />
    <Composition id="Idle" component={Show} width={1080} height={1920} fps={30} durationInFrames={240} defaultProps={{ spin: false }} />
    <Composition id="GlbStills" component={Glb} width={800} height={860} fps={30} durationInFrames={29} defaultProps={{ view: "portrait" as const }} />
    <Composition id="GlbBlinking" component={Glb} width={1080} height={1080} fps={30} durationInFrames={120} defaultProps={{ view: "portrait" as const, clip: "Blinking" }} />
    <Composition id="GlbSpeech" component={Glb} width={1080} height={1080} fps={30} durationInFrames={120} defaultProps={{ view: "portrait" as const, clip: "Talk" }} />
    <Composition id="GlbTransitions" component={Glb} width={1080} height={1080} fps={30} durationInFrames={900} defaultProps={{ view: "portrait" as const, clip: "ExpressionTransitions" }} />
    <Composition id="GlbIdle" component={Glb} width={1080} height={1920} fps={30} durationInFrames={240} defaultProps={{ view: "full" as const, clip: "Idle" }} />
    <Composition id="Opening" component={Opening} width={1080} height={1920} fps={30} durationInFrames={OPENING_FRAMES} />
    <Composition id="Episode01" component={Episode01} width={1080} height={1920} fps={30} durationInFrames={EPISODE_01_FRAMES} />
    <Composition id="Clip01" component={WhyIac} width={1080} height={1920} fps={30} durationInFrames={WHY_IAC_FRAMES} />
    <Composition id="Clip02" component={Declarative} width={1080} height={1920} fps={30} durationInFrames={DECLARATIVE_FRAMES} />
    <Composition id="Clip03" component={Anatomy} width={1080} height={1920} fps={30} durationInFrames={ANATOMY_FRAMES} />
    <Composition id="Check" component={Check} width={1080} height={400} fps={30} durationInFrames={1} />
  </>
);
registerRoot(Dev);
