import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { SpaceBackground } from "./Art";
import { S1OldWay } from "./S1OldWay";
import { S2Config } from "./S2Config";
import { S3Exchange } from "./S3Exchange";
import { S4Parity } from "./S4Parity";

// Kubernetes IRSA (IAM Roles for Service Accounts) explainer
// 1920×1080 @ 60fps · 1350 frames (22.5s) · 4 timed sequences
export const IrsaExplainer: React.FC = () => {
  return (
    <AbsoluteFill>
      <SpaceBackground />

      <Sequence name="1 · The Old Way (Static Keys)" from={0} durationInFrames={300}>
        <S1OldWay />
      </Sequence>
      <Sequence name="2 · The IRSA Configuration" from={300} durationInFrames={300}>
        <S2Config />
      </Sequence>
      <Sequence name="3 · Dynamic STS Token Exchange" from={600} durationInFrames={450}>
        <S3Exchange />
      </Sequence>
      <Sequence name="4 · Summary & Cloud Parity" from={1050} durationInFrames={300}>
        <S4Parity />
      </Sequence>

      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(f) =>
          interpolate(f, [0, 60, 1260, 1350], [0, 0.22, 0.22, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
    </AbsoluteFill>
  );
};
