import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { fadeWindow, KeyIcon } from "./Art";
import { PodTile, S3Tile, StsTile } from "./Tiles";
import { Caption, SceneTitle, Tag } from "./Chrome";
import { alpha, bez, bezPath, CODE, K, snap } from "./style";

const DUR = 450;
const POD = { x: 300, y: 480 };
const STS = { x: 960, y: 480 };
const CREDS = { x: 1600, y: 480 };
const S3 = { x: 1600, y: 830 };
const ORB = 40;
const FLY = 70;
const ARRIVE = 128;
const OUT = 168;
const STREAM = 236;
const CYCLE = 150; // TTL ring cycle (frames)
const TA = { x: POD.x + 120, y: POD.y - 20 };
const TB = { x: 560, y: 300 };
const TC = { x: 700, y: 300 };
const TD = { x: STS.x - 130, y: STS.y - 20 };
const SA = { x: POD.x + 95, y: POD.y + 80 };
const SB = { x: POD.x + 200, y: 900 };
const SC = { x: 1000, y: 930 };
const SD = { x: S3.x - 105, y: S3.y + 10 };

export const S3Exchange: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pod = snap(frame, fps, 8);
  const sts = snap(frame, fps, 18);
  const orbPop = snap(frame, fps, ORB);
  const fly = interpolate(frame, [FLY, ARRIVE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.2, 1) });
  const orb = bez(fly, TA, TB, TC, TD);
  const processing = frame >= ARRIVE && frame < OUT + 10;
  const spin = interpolate(frame, [ARRIVE, OUT + 10], [0, 360], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const creds = snap(frame, fps, OUT);
  const outLine = interpolate(frame, [OUT - 6, OUT + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const stream = interpolate(frame, [STREAM, STREAM + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s3 = snap(frame, fps, STREAM - 14);

  // TTL ring: counts down, then auto-refreshes
  const since = Math.max(0, frame - OUT);
  const remaining = frame < OUT ? 1 : 1 - (since % CYCLE) / CYCLE;
  const sinceRefresh = since % CYCLE;
  const refreshed = since >= CYCLE && sinceRefresh < 26;
  const refreshPulse = refreshed ? 1 - sinceRefresh / 26 : 0;
  const R = 118;
  const circ = 2 * Math.PI * R;

  return (
    <AbsoluteFill style={{ opacity: fadeWindow(frame, DUR) }}>
      <SceneTitle step="03" label="AT RUNTIME" color={K.cyan}>
        Dynamic STS token exchange
      </SceneTitle>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {/* token flight path */}
        <path d={bezPath(TA, TB, TC, TD)} fill="none" stroke={alpha(K.cyan, 0.35)} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" opacity={interpolate(frame, [ORB, FLY], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
        {/* creds out of STS */}
        <line x1={STS.x + 130} y1={STS.y} x2={STS.x + 130 + (CREDS.x - R - 30 - STS.x - 130) * outLine} y2={STS.y} stroke={K.emerald} strokeWidth={8} strokeLinecap="round" />
        {/* pod → S3 data stream */}
        <path d={bezPath(SA, SB, SC, SD)} fill="none" stroke={alpha(K.emerald, 0.3)} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - stream} style={{ filter: "blur(6px)" }} />
        <path d={bezPath(SA, SB, SC, SD)} fill="none" stroke={alpha(K.emerald, 0.7)} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - stream} />
        {frame > STREAM + 20
          ? Array.from({ length: 9 }, (_, i) => {
              const t = (((frame - STREAM - 20) / 75 + i / 9) % 1 + 1) % 1;
              const pt = bez(t, SA, SB, SC, SD);
              return <rect key={i} x={pt.x - 12} y={pt.y - 12} width={24} height={24} rx={7} fill={K.emerald} opacity={Math.min(1, Math.sin(t * Math.PI) * 1.6)} />;
            })
          : null}
        {/* creds authorise the S3 call */}
        <line x1={CREDS.x} y1={CREDS.y + R + 20} x2={CREDS.x} y2={S3.y - 100} stroke={K.emerald} strokeWidth={5} strokeDasharray="10 12" opacity={stream} />
      </svg>

      {/* Pod */}
      <div style={{ position: "absolute", left: POD.x - 120, top: POD.y - 120, scale: String(pod) }}>
        <PodTile size={240} badge />
      </div>
      <Tag x={POD.x} y={POD.y + 150} show={pod}>
        Pod
      </Tag>

      {/* AWS STS */}
      <div style={{ position: "absolute", left: STS.x - 120, top: STS.y - 120, scale: String(sts) }}>
        <StsTile size={240} spin={spin} glow={processing ? "#FF5252" : undefined} />
      </div>
      <Tag x={STS.x} y={STS.y - 200} show={sts}>
        AWS STS
      </Tag>
      <div
        style={{
          position: "absolute",
          left: STS.x - 110,
          top: STS.y + 150,
          width: 220,
          textAlign: "center",
          fontFamily: CODE,
          fontWeight: 700,
          fontSize: 26,
          color: K.emerald,
          scale: String(snap(frame, fps, ARRIVE + 22)),
        }}
      >
        ✓ verified
      </div>

      {/* OIDC token orb */}
      {frame >= ORB && frame < ARRIVE + 6 ? (
        <div
          style={{
            position: "absolute",
            left: orb.x - 46,
            top: orb.y - 46,
            width: 92,
            height: 92,
            borderRadius: 46,
            background: `radial-gradient(circle at 35% 35%, #FFFFFF, ${K.cyan} 45%, ${K.cyanDark})`,
            boxShadow: `0 0 40px ${K.cyan}, 0 0 80px ${alpha(K.cyan, 0.5)}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: CODE,
            fontWeight: 800,
            fontSize: 22,
            color: K.bg,
            scale: String(orbPop * interpolate(frame, [ARRIVE - 4, ARRIVE + 6], [1, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
          }}
        >
          JWT
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 630 - 160,
          top: 228,
          width: 320,
          textAlign: "center",
          fontFamily: CODE,
          fontWeight: 700,
          fontSize: 26,
          color: K.cyan,
          opacity: interpolate(frame, [ORB + 6, ORB + 16, ARRIVE, ARRIVE + 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        OIDC token
      </div>

      {/* Temp creds with TTL ring */}
      <div style={{ position: "absolute", left: CREDS.x - 150, top: CREDS.y - 150, width: 300, height: 300, scale: String(creds * (1 + 0.12 * refreshPulse)) }}>
        <svg width={300} height={300} viewBox="0 0 300 300" style={{ position: "absolute", inset: 0 }}>
          <circle cx={150} cy={150} r={R} fill={K.panel2} stroke={alpha(K.emerald, 0.2)} strokeWidth={14} />
          <circle
            cx={150}
            cy={150}
            r={R}
            fill="none"
            stroke={K.emerald}
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${circ * remaining} ${circ}`}
            transform="rotate(-90 150 150)"
            style={{ filter: `drop-shadow(0 0 10px ${K.emerald})` }}
          />
          <g transform={`rotate(${frame * 1.5} 150 150)`}>
            <circle cx={150} cy={150} r={R + 22} fill="none" stroke={alpha(K.emerald, 0.5)} strokeWidth={4} strokeDasharray="4 18" strokeLinecap="round" />
          </g>
        </svg>
        <div style={{ position: "absolute", left: 80, top: 115 }}>
          <KeyIcon size={140} color={K.emerald} />
        </div>
      </div>
      <Tag x={CREDS.x} y={CREDS.y - 230} color={K.emerald} show={creds}>
        Temp creds
      </Tag>
      <div
        style={{
          position: "absolute",
          left: CREDS.x - 345,
          top: CREDS.y - 92,
          padding: "6px 14px",
          borderRadius: 12,
          backgroundColor: K.emerald,
          fontFamily: CODE,
          fontWeight: 800,
          fontSize: 22,
          color: K.bg,
          opacity: refreshed ? 1 : 0,
          scale: String(0.8 + 0.2 * (1 - refreshPulse)),
        }}
      >
        ↻ refreshed
      </div>

      {/* S3 */}
      <div style={{ position: "absolute", left: S3.x - 90, top: S3.y - 90, scale: String(s3) }}>
        <S3Tile size={180} />
      </div>

      <Caption from={20} to={OUT - 8}>
        The Pod hands its <span style={{ color: K.cyan }}>OIDC token</span> to AWS STS…
      </Caption>
      <Caption from={OUT - 8} to={STREAM + 30}>
        …STS verifies it and returns <span style={{ color: K.emerald }}>temporary credentials.</span>
      </Caption>
      <Caption from={STREAM + 30} to={DUR}>
        They expire and auto-rotate. <span style={{ color: K.emerald }}>No keys stored anywhere.</span>
      </Caption>

      <Sfx at={ORB} src="notify" volume={0.45} dur={20} />
      <Sfx at={FLY} src="whoosh" volume={0.45} />
      <Sfx at={ARRIVE} src="glitch" volume={0.3} />
      <Sfx at={ARRIVE + 22} src="lock" volume={0.6} dur={15} />
      <Sfx at={OUT} src="ding" volume={0.45} dur={45} />
      <Sfx at={STREAM} src="whoosh" volume={0.4} />
      <Sfx at={OUT + CYCLE} src="ding" volume={0.35} dur={45} />
    </AbsoluteFill>
  );
};
