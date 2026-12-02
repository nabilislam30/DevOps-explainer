import React from "react";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { fadeWindow, KeyIcon, Warn } from "./Art";
import { PodTile, S3Tile } from "./Tiles";
import { Caption, SceneTitle, Tag } from "./Chrome";
import { alpha, CODE, K, ROUND, snap } from "./style";

const DUR = 300;
const POD = { x: 520, y: 560 };
const S3 = { x: 1400, y: 560 };
const DROP = 60;
const RED = 118;
const BADGE = 134;
const SHATTER = 214;
const SHARDS = Array.from({ length: 14 }, (_, i) => ({
  a: (i / 14) * Math.PI * 2 + (i % 3) * 0.2,
  d: 160 + (i % 4) * 45,
  r: (i % 2 ? 1 : -1) * (120 + i * 17),
  s: 16 + (i % 3) * 8,
}));

export const S1OldWay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pod = snap(frame, fps, 10);
  const s3 = snap(frame, fps, 22);
  const gap = interpolate(frame, [38, 62], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drop = snap(frame, fps, DROP);
  const keyY = interpolate(drop, [0, 1], [-260, POD.y - 170]);
  const keyColor = interpolateColors(frame, [RED, RED + 14], [K.yellow, K.coral]);
  const danger = frame >= RED && frame < SHATTER;
  const badge = snap(frame, fps, BADGE);
  const shatter = interpolate(frame, [SHATTER, SHATTER + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const keyGone = frame >= SHATTER;
  const shake = frame >= RED && frame < RED + 16 ? Math.sin(frame * 2.3) * 8 : 0;

  return (
    <AbsoluteFill style={{ opacity: fadeWindow(frame, DUR) }}>
      <SceneTitle step="01" label="THE OLD WAY" color={K.coral}>
        Static keys inside the Pod
      </SceneTitle>

      {/* the gap the pod needs to cross */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line
          x1={POD.x + 170}
          y1={POD.y}
          x2={S3.x - 150}
          y2={POD.y}
          stroke={K.line}
          strokeWidth={8}
          strokeDasharray="18 18"
          strokeLinecap="round"
          pathLength={1}
          strokeDashoffset={0}
          opacity={gap}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 960 - 46,
          top: POD.y - 46,
          width: 92,
          height: 92,
          borderRadius: 46,
          backgroundColor: K.panel2,
          border: `5px solid ${K.line}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: ROUND,
          fontWeight: 900,
          fontSize: 56,
          color: K.muted,
          scale: String(snap(frame, fps, 44)),
          opacity: keyGone ? 1 - shatter : 1,
        }}
      >
        ?
      </div>

      {/* Pod */}
      <div style={{ position: "absolute", left: POD.x - 140, top: POD.y - 140, scale: String(pod), translate: `${shake}px 0px` }}>
        <PodTile size={280} glow={danger ? K.coral : undefined} />
      </div>
      <Tag x={POD.x} y={POD.y + 170} show={pod}>
        Pod
      </Tag>

      {/* S3 */}
      <div style={{ position: "absolute", left: S3.x - 120, top: S3.y - 120, scale: String(s3) }}>
        <S3Tile size={240} />
      </div>
      <Tag x={S3.x} y={S3.y + 170} show={s3}>
        S3 Bucket
      </Tag>

      {/* danger rings */}
      {danger
        ? [0, 1].map((k) => {
            const ph = ((frame - RED + k * 15) % 30) / 30;
            return (
              <div
                key={k}
                style={{
                  position: "absolute",
                  left: POD.x - 70 - 90 * ph,
                  top: keyY - 70 - 90 * ph + 35,
                  width: 140 + 180 * ph,
                  height: 140 + 180 * ph,
                  borderRadius: "50%",
                  border: `6px solid ${K.coral}`,
                  opacity: 1 - ph,
                }}
              />
            );
          })
        : null}

      {/* static key */}
      {!keyGone ? (
        <div style={{ position: "absolute", left: POD.x - 70, top: keyY, filter: danger ? `drop-shadow(0 0 18px ${K.coral})` : "none" }}>
          <KeyIcon size={140} color={keyColor} />
        </div>
      ) : (
        SHARDS.map((sh, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: POD.x + Math.cos(sh.a) * sh.d * shatter - sh.s / 2,
              top: keyY + 35 + Math.sin(sh.a) * sh.d * shatter + 120 * shatter * shatter - sh.s / 2,
              width: sh.s,
              height: sh.s,
              backgroundColor: K.coral,
              clipPath: "polygon(50% 0, 100% 100%, 0 80%)",
              rotate: `${sh.r * shatter}deg`,
              opacity: 1 - shatter,
            }}
          />
        ))
      )}
      <div
        style={{
          position: "absolute",
          left: POD.x - 160,
          top: keyY - 62,
          width: 320,
          textAlign: "center",
          opacity: keyGone ? 0 : Math.min(1, drop * 1.4),
        }}
      >
        <span
          style={{
            padding: "6px 14px",
            borderRadius: 10,
            backgroundColor: alpha(K.bg, 0.85),
            border: `3px solid ${keyColor}`,
            fontFamily: CODE,
            fontWeight: 700,
            fontSize: 24,
            color: keyColor,
          }}
        >
          AKIA_STATIC_KEY
        </span>
      </div>

      {/* leak badge */}
      <div
        style={{
          position: "absolute",
          left: 960 - 300,
          top: 300,
          width: 600,
          display: "flex",
          justifyContent: "center",
          scale: String(badge * (keyGone ? 1 - shatter : 1)),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "14px 26px",
            borderRadius: 18,
            backgroundColor: K.coral,
            boxShadow: `0 0 40px ${alpha(K.coral, 0.6)}`,
            fontFamily: CODE,
            fontWeight: 800,
            fontSize: 28,
            color: K.bg,
          }}
        >
          <Warn size={36} color={K.bg} />
          STATIC CREDENTIAL LEAK RISK
        </div>
      </div>

      <Caption from={14} to={RED}>Your Pod needs to reach S3. The old way? Shove AWS keys into a secret.</Caption>
      <Caption from={RED} to={SHATTER}>
        Never rotated. Sitting in your cluster. <span style={{ color: K.coral }}>One leak away from disaster.</span>
      </Caption>
      <Caption from={SHATTER + 6} to={DUR}>There’s a better way.</Caption>

      <Sfx at={DROP} src="whoosh" volume={0.45} />
      <Sfx at={DROP + 10} src="lock" volume={0.6} dur={15} />
      <Sfx at={RED} src="denied" volume={0.45} />
      <Sfx at={BADGE} src="stamp" volume={0.45} />
      <Sfx at={SHATTER} src="glitch" volume={0.5} />
    </AbsoluteFill>
  );
};
