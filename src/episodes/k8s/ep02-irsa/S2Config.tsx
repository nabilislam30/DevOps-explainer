import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Sfx } from "../../../components/EpisodeShell";
import { CheckDot, fadeWindow } from "./Art";
import { RoleTile, ServiceAccountTile } from "./Tiles";
import { SceneTitle } from "./Chrome";
import { alpha, bez, bezPath, CODE, K, ROUND, snap } from "./style";

const DUR = 300;
const CARD = { x: 120, y: 250, w: 1180 };
const LINE_H = 44;
const TYPE_AT = 30;
const HIGHLIGHT = 118;
const BADGES = 150;
const BRIDGE = 172;
const SA = { x: 430, y: 820 };
const ROLE = { x: 1490, y: 820 };
const A = { x: SA.x + 100, y: SA.y };
const B = { x: 820, y: 650 };
const C = { x: 1100, y: 650 };
const D = { x: ROLE.x - 100, y: ROLE.y };

type Tok = [string, string];
const LINES: Tok[][] = [
  [["apiVersion", K.cyan], [": v1", K.ink]],
  [["kind", K.cyan], [": ", K.ink], ["ServiceAccount", K.yellow]],
  [["metadata", K.cyan], [":", K.ink]],
  [["  name", K.cyan], [": s3-reader", K.ink]],
  [["  annotations", K.cyan], [":", K.ink]],
  [["    eks.amazonaws.com/role-arn", "#D9B8FF"], [": arn:aws:iam::123456789012:role/S3ReadRole", K.ink]],
];

export const S2Config: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = snap(frame, fps, 16);
  const hl = interpolate(frame, [HIGHLIGHT, HIGHLIGHT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = hl * (0.75 + 0.25 * Math.sin(frame / 6));
  const draw = interpolate(frame, [BRIDGE, BRIDGE + 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sa = snap(frame, fps, BADGES);
  const role = snap(frame, fps, BADGES + 8);
  const label = snap(frame, fps, BRIDGE + 46);
  const facts = ["Binds a ServiceAccount to an IAM Role", "Trust via OIDC federation", "Zero static credentials"];

  return (
    <AbsoluteFill style={{ opacity: fadeWindow(frame, DUR) }}>
      <SceneTitle step="02" label="THE FIX" color={K.violet}>
        IRSA: IAM Roles for Service Accounts
      </SceneTitle>

      {/* YAML card */}
      <div
        style={{
          position: "absolute",
          left: CARD.x,
          top: CARD.y,
          width: CARD.w,
          borderRadius: 28,
          backgroundColor: "#0E1430",
          border: `3px solid ${K.line}`,
          boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
          overflow: "hidden",
          scale: String(0.85 + 0.15 * card),
          opacity: Math.min(1, card * 1.5),
          transformOrigin: "left top",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 22px", backgroundColor: K.panel, borderBottom: `3px solid ${K.line}` }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c }} />
          ))}
          <div style={{ marginLeft: 12, fontFamily: CODE, fontSize: 22, color: K.muted }}>service-account.yaml</div>
        </div>
        <div style={{ position: "relative", padding: "18px 28px 22px" }}>
          {/* highlight bar behind the role-arn line */}
          <div
            style={{
              position: "absolute",
              left: 12,
              right: 12,
              top: 18 + 5 * LINE_H - 4,
              height: LINE_H + 4,
              borderRadius: 10,
              backgroundColor: alpha(K.violet, 0.28 * hl),
              border: `2px solid ${alpha(K.violet, hl)}`,
              boxShadow: `0 0 ${36 * glow}px ${alpha(K.violet, 0.9 * glow)}`,
            }}
          />
          {LINES.map((toks, i) => {
            const at = TYPE_AT + i * 12;
            const total = toks.reduce((n, [t]) => n + t.length, 0);
            let budget = Math.round(interpolate(frame, [at, at + 12], [0, total], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
            return (
              <div key={i} style={{ position: "relative", height: LINE_H, display: "flex", alignItems: "center", fontFamily: CODE, fontSize: 25, whiteSpace: "pre" }}>
                {toks.map(([t, c], k) => {
                  const shown = t.slice(0, Math.max(0, budget));
                  budget -= t.length;
                  return (
                    <span key={k} style={{ color: c, fontWeight: i === 5 && k === 0 ? 700 : 400 }}>
                      {shown}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* side facts */}
      {facts.map((f, i) => {
        const s = snap(frame, fps, HIGHLIGHT + 10 + i * 10);
        return (
          <div
            key={f}
            style={{
              position: "absolute",
              left: 1350,
              top: 300 + i * 100,
              width: 470,
              display: "flex",
              alignItems: "center",
              gap: 16,
              opacity: Math.min(1, s * 1.4),
              translate: `${(1 - s) * 40}px 0px`,
            }}
          >
            <CheckDot size={46} color={K.violet} />
            <div style={{ fontFamily: ROUND, fontWeight: 800, fontSize: 32, lineHeight: 1.15, color: K.ink }}>{f}</div>
          </div>
        );
      })}

      {/* region labels */}
      <div style={{ position: "absolute", left: SA.x - 150, width: 300, textAlign: "center", top: SA.y - 145, fontFamily: CODE, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: K.cyan, opacity: Math.min(1, sa) }}>
        EKS CLUSTER
      </div>
      <div style={{ position: "absolute", left: ROLE.x - 150, width: 300, textAlign: "center", top: ROLE.y - 145, fontFamily: CODE, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: K.aws, opacity: Math.min(1, role) }}>
        AWS ACCOUNT
      </div>

      {/* OIDC trust bridge */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={bezPath(A, B, C, D)} fill="none" stroke={alpha(K.violet, 0.45)} strokeWidth={26} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} style={{ filter: "blur(8px)" }} />
        <path d={bezPath(A, B, C, D)} fill="none" stroke={K.violet} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
        <path d={bezPath(A, B, C, D)} fill="none" stroke="#E6CCFF" strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
        {frame > BRIDGE + 50
          ? Array.from({ length: 5 }, (_, i) => {
              const t = (((frame - BRIDGE - 50) / 60 + i / 5) % 1 + 1) % 1;
              const pt = bez(t, A, B, C, D);
              return <circle key={i} cx={pt.x} cy={pt.y} r={9} fill="#FFFFFF" opacity={Math.sin(t * Math.PI)} />;
            })
          : null}
      </svg>
      <div style={{ position: "absolute", left: 960 - 130, top: 662, width: 260, display: "flex", justifyContent: "center", scale: String(label) }}>
        <div style={{ padding: "8px 22px", borderRadius: 16, backgroundColor: K.violet, fontFamily: CODE, fontWeight: 800, fontSize: 28, color: "#FFFFFF", boxShadow: `0 0 30px ${alpha(K.violet, 0.8)}` }}>
          OIDC trust
        </div>
      </div>

      {/* ServiceAccount (K8s) */}
      <div style={{ position: "absolute", left: SA.x - 90, top: SA.y - 90, scale: String(sa) }}>
        <ServiceAccountTile size={180} glow={draw > 0.95 ? K.violet : undefined} />
      </div>
      <div style={{ position: "absolute", left: SA.x - 200, top: SA.y + 100, width: 400, textAlign: "center", opacity: Math.min(1, sa) }}>
        <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 36, color: K.ink }}>ServiceAccount</div>
        <div style={{ fontFamily: CODE, fontSize: 24, color: "#D9B8FF" }}>s3-reader</div>
      </div>

      {/* IAM Role (AWS) */}
      <div style={{ position: "absolute", left: ROLE.x - 90, top: ROLE.y - 90, scale: String(role) }}>
        <RoleTile size={180} glow={draw > 0.95 ? K.aws : undefined} />
      </div>
      <div style={{ position: "absolute", left: ROLE.x - 200, top: ROLE.y + 100, width: 400, textAlign: "center", opacity: Math.min(1, role) }}>
        <div style={{ fontFamily: ROUND, fontWeight: 900, fontSize: 36, color: K.ink }}>IAM Role</div>
        <div style={{ fontFamily: CODE, fontSize: 24, color: "#FFC46B" }}>S3ReadRole</div>
      </div>

      {LINES.map((_, i) => (
        <Sfx key={i} at={TYPE_AT + i * 12} src="tick" volume={0.25} dur={8} />
      ))}
      <Sfx at={HIGHLIGHT} src="ding" volume={0.4} dur={45} />
      <Sfx at={BADGES} src="tick" volume={0.45} dur={10} />
      <Sfx at={BRIDGE} src="whoosh" volume={0.45} />
      <Sfx at={BRIDGE + 46} src="lock" volume={0.6} dur={15} />
    </AbsoluteFill>
  );
};
