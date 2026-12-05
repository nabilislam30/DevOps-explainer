import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, fadeInOut, pop } from "../../../../components/anim";
import { Lock, Server } from "../../../../components/Icons";
import { Sfx } from "../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { MiniPod } from "../../shared/Cluster";
import { Card, Chapter, CheckDot, Hl, lerp, Person, slotC, SlotLock, Stopwatch, StoryNode, Sub, Subs, Tag } from "./common";

// 4 · THE PROBLEM (0–720)  more Pods than Nodes → Cluster Autoscaler adds Nodes (minutes) → 1 copy per Node rule
// 5 · THE FIX     (720–1335) topology spread constraints → Pods share Nodes → no team changed anything
export const PROBLEM_FRAMES = 1335;
const S5 = 720;

const NX = [60, 390, 720];
const R1 = 560;
const R2 = 862;
const nodeXY = (n: number) => ({ x: NX[n % 3], y: n < 3 ? R1 : R2 });
const sc = (n: number, s: number) => {
  const { x, y } = nodeXY(n);
  return slotC(x, y, s);
};
const PEND = (k: number) => ({ x: 150 + k * 156, y: 468 });
const POD = 66;

// new Nodes from the Cluster Autoscaler
const PLACE = [190, 205, 220];
const READY = [390, 415, 440];

// timeline marks
const CA_AT = 160;
const SLOW_AT = 478;
const LOCK_AT = 530;
const RULE_AT = 575;
const FLIP = S5 + 70; // the answer flips in as "They swapped…" starts
const UNLOCK_AT = S5 + 201;
const WAVE2 = 995;
const CLEAR_AT = 1075;
const TEAMS_AT = 1195;

type WavePod = { drop: number; bounce?: { n: number; s: number; k: number }; land: { n: number; s: number }; landAt: number };
const WAVE1: WavePod[] = Array.from({ length: 6 }, (_, k) => ({
  drop: 24 + k * 14,
  bounce: { n: k % 3, s: k < 3 ? 1 : 2, k },
  land: k < 3 ? { n: 3 + k, s: 0 } : { n: k - 3, s: 1 },
  landAt: k < 3 ? READY[k] + 8 : UNLOCK_AT + 30 + (k - 3) * 8,
}));
const W2_SLOTS = [
  [0, 2],
  [1, 2],
  [2, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 1],
  [4, 1],
  [5, 1],
];
const WAVE2_PODS: WavePod[] = W2_SLOTS.map(([n, s], k) => ({ drop: WAVE2 + k * 7, land: { n, s }, landAt: WAVE2 + k * 7 }));
const FALL = 14;
const HOP = 22;
const FLY = 22;

// Locked (empty) slots: every free slot once the rule is revealed
const LOCKS: { n: number; s: number }[] = [];
for (let n = 0; n < 6; n++) for (let s = 1; s < 4; s++) LOCKS.push({ n, s });
const lockFor = (n: number): SlotLock[] =>
  LOCKS.map((l, idx) => ({ ...l, idx }))
    .filter((l) => l.n === n)
    .map((l) => ({ slot: l.s, at: LOCK_AT + l.idx * 3, off: UNLOCK_AT + l.idx * 2 }));

type PodPos = { x: number; y: number; pending: boolean; o: number; s: number; flash: number; landed: boolean };
const SPAWN = 8; // a new Pod appears in the Pending row, then the scheduler tries to place it
const hit = (pd: WavePod) => pd.drop + SPAWN + FALL;
const wavePod = (pd: WavePod, f: number): PodPos | null => {
  if (f < pd.drop) return null;
  const tgt = pd.bounce ? sc(pd.bounce.n, pd.bounce.s) : sc(pd.land.n, pd.land.s);
  const sy = PEND(0).y;
  const s = pop(f, pd.drop, 10);
  const fall = interpolate(f, [pd.drop + SPAWN, hit(pd)], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
  if (fall < 1) return { x: tgt.x, y: lerp(sy, tgt.y, fall), pending: true, o: 1, s, flash: 0, landed: false };
  if (!pd.bounce) {
    return { x: tgt.x, y: tgt.y, pending: false, o: 1, s: 1, flash: interpolate(f, [hit(pd), hit(pd) + 18], [0, 1], CL), landed: true };
  }
  const pe = PEND(pd.bounce.k);
  if (f < pd.landAt) {
    const h = interpolate(f, [hit(pd), hit(pd) + HOP], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
    const bob = Math.sin(f / 9 + pd.bounce.k) * 4 * h;
    return { x: lerp(tgt.x, pe.x, h), y: lerp(tgt.y, pe.y, h) - Math.sin(h * Math.PI) * 90 + bob, pending: true, o: 1, s: 1, flash: 0, landed: false };
  }
  const L = sc(pd.land.n, pd.land.s);
  const t = interpolate(f, [pd.landAt, pd.landAt + FLY], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  if (t < 1) return { x: lerp(pe.x, L.x, t), y: lerp(pe.y, L.y, t) - Math.sin(t * Math.PI) * 110, pending: true, o: 1, s: 1, flash: 0, landed: false };
  return { x: L.x, y: L.y, pending: false, o: 1, s: 1, flash: interpolate(f, [pd.landAt + FLY, pd.landAt + FLY + 18], [0, 1], CL), landed: true };
};

export const ProblemFix: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();

  const w1 = WAVE1.map((pd) => wavePod(pd, f));
  const w2 = WAVE2_PODS.map((pd) => wavePod(pd, f));
  const waiting = w1.filter((x) => x && x.pending).length;
  const used = (n: number) =>
    (n < 3 ? 1 : 0) + [...WAVE1.map((pd, k) => ({ pd, st: w1[k] })), ...WAVE2_PODS.map((pd, k) => ({ pd, st: w2[k] }))].filter((x) => x.pd.land.n === n && x.st?.landed).length;
  const usedPulse = interpolate(f, [SLOW_AT + 10, SLOW_AT + 20, SLOW_AT + 40], [0, 1, 0], CL);
  const fixed = f >= CLEAR_AT;
  const caOn = f >= PLACE[0] && f < READY[2] + 6;
  const swAngle = interpolate(f, [PLACE[0], READY[2]], [0, 360 * 7], CL);

  const oldRot = interpolate(f, [FLIP, FLIP + 12], [0, 90], CL);
  const newRot = interpolate(f, [FLIP + 12, FLIP + 24], [-90, 0], CL);

  const SUBS: Sub[] = [
    { from: 8, to: 140, text: <>But that was <Hl>more Pods</Hl> than they had <Hl>Nodes</Hl>.</> },
    { from: 150, to: 320, text: <>So new Nodes had to be added. That&apos;s the <Hl>Cluster Autoscaler</Hl>&apos;s job,</> },
    { from: 330, to: 500, text: <>and new machines take <Hl c={p.warn}>minutes, not seconds</Hl>. Their scaling slowed down.</> },
    { from: 510, to: 715, text: <>That’s because a rule allowed only <Hl c={p.danger}>one copy</Hl> of each app per Node.</> },
    { from: S5 + 8, to: S5 + 62, text: <>So what was the <Hl c={p.safe}>fix</Hl>?</> },
    { from: S5 + 68, to: 910, text: <>They swapped that rule for <Hl c={p.safe}>topology spread constraints</Hl>,</> },
    { from: 920, to: 1055, text: <>so busy services can put <Hl c={p.safe}>several copies</Hl> on one Node.</> },
    { from: 1065, to: 1190, text: <>Pods <Hl c={p.safe}>share Nodes</Hl> instead of waiting for new ones.</> },
    { from: 1200, to: 1330, text: <>And no team had to <Hl c={p.safe}>change a thing</Hl>.</> },
  ];

  return (
    <AbsoluteFill>
      <Chapter n={4} label="The problem" to={S5} note="simplified view" />
      <Chapter n={5} label="The fix" from={S5} note="simplified view" />

      {/* Pending row */}
      <div style={{ position: "absolute", top: 370, left: 60, right: 60, display: "flex", alignItems: "center", gap: 16, opacity: fadeIn(f, 20) }}>
        <Tag color={fixed ? p.safe : p.warn} ink={p.accentInk}>
          PENDING
        </Tag>
        <div style={{ fontFamily: DISPLAY, fontSize: 32, color: fixed ? p.safe : p.ink }}>
          {fixed ? "0 Pods waiting" : `${waiting} Pod${waiting === 1 ? "" : "s"} waiting for a Node`}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 412,
          left: 60,
          right: 60,
          height: 112,
          borderRadius: 24,
          border: `3px dashed ${withAlpha(fixed ? p.safe : p.warn, 0.45)}`,
          backgroundColor: withAlpha(fixed ? p.safe : p.warn, 0.05),
          opacity: fadeIn(f, 20),
        }}
      />

      {/* slowed / cleared notes */}
      <div
        style={{
          position: "absolute",
          top: 436,
          left: 90,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 22px",
          borderRadius: 32,
          backgroundColor: withAlpha(p.danger, 0.16),
          border: `3px solid ${p.danger}`,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 34,
          color: p.danger,
          opacity: fadeInOut(f, SLOW_AT, UNLOCK_AT, 8),
          scale: String(pop(f, SLOW_AT, 14)),
        }}
      >
        <svg width={30} height={30} viewBox="0 0 30 30">
          <path d="M15 4 V24 M6 16 L15 25 L24 16" fill="none" stroke={p.danger} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Scaling slowed down
      </div>
      <div
        style={{
          position: "absolute",
          top: 436,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: fadeIn(f, CLEAR_AT, 8),
          scale: String(pop(f, CLEAR_AT, 14)),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 24px",
            borderRadius: 32,
            backgroundColor: withAlpha(p.safe, 0.14),
            border: `3px solid ${p.safe}`,
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 34,
            color: p.safe,
          }}
        >
          <CheckDot size={34} color={p.safe} ink={p.accentInk} /> No waiting for new Nodes
        </div>
      </div>

      {/* Nodes */}
      {[0, 1, 2, 3, 4, 5].map((n) => {
        const { x, y } = nodeXY(n);
        return (
          <StoryNode
            key={n}
            x={x}
            y={y}
            label={`Node ${n + 1}`}
            at={n < 3 ? -100 : 0}
            placeholder={n >= 3 ? { from: PLACE[n - 3], ready: READY[n - 3] } : undefined}
            used={used(n)}
            usedPulse={usedPulse}
            locks={lockFor(n)}
          />
        );
      })}

      {/* rejected-slot flashes */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {WAVE1.map((pd, k) => {
          const t = interpolate(f, [hit(pd), hit(pd) + 18], [0, 1], CL);
          if (t <= 0 || t >= 1) return null;
          const c = sc(pd.bounce!.n, pd.bounce!.s);
          return (
            <g key={k} opacity={1 - t}>
              <circle cx={c.x} cy={c.y} r={30 + 40 * t} fill="none" stroke={p.danger} strokeWidth={6} />
              <path d={`M${c.x - 16} ${c.y - 16} L${c.x + 16} ${c.y + 16} M${c.x + 16} ${c.y - 16} L${c.x - 16} ${c.y + 16}`} stroke={p.danger} strokeWidth={8} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>

      {/* Pods already running */}
      {[0, 1, 2].map((n) => {
        const c = sc(n, 0);
        return (
          <div key={`e${n}`} style={{ position: "absolute", left: c.x - POD / 2, top: c.y - POD / 2, opacity: fadeIn(f, 0, 12) }}>
            <MiniPod size={POD} status="running" />
          </div>
        );
      })}
      {/* new Pods */}
      {[...w1, ...w2].map((st, i) =>
        st ? (
          <div key={`w${i}`} style={{ position: "absolute", left: st.x - POD / 2, top: st.y - POD / 2, opacity: st.o, scale: String(st.s) }}>
            <MiniPod size={POD} status={st.pending ? "pending" : "running"} flash={st.flash > 0 && st.flash < 1 ? st.flash : 0} />
          </div>
        ) : null,
      )}

      {/* ---------- bottom explainer cards ---------- */}
      {/* Cluster Autoscaler */}
      <div style={{ opacity: fadeInOut(f, CA_AT, RULE_AT + 6, 10) }}>
        <Card top={1168} height={228} color={p.accent} style={{ translate: `0px ${interpolate(f, [CA_AT, CA_AT + 16], [30, 0], CL)}px` }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <Server size={110} color={p.ink} />
            <div
              style={{
                position: "absolute",
                right: -10,
                bottom: -6,
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: p.safe,
                color: p.accentInk,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: 40,
              }}
            >
              +
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 50, color: p.accent }}>Cluster Autoscaler</div>
            <div style={{ fontFamily: DISPLAY, fontSize: 38, color: p.ink }}>adds Nodes (machines)</div>
            <div style={{ fontFamily: MONO, fontSize: 22, color: p.muted, marginTop: 6 }}>≈ 3–4 min per new Node on Google Cloud</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
            <Stopwatch size={110} angle={swAngle} color={caOn ? p.warn : p.muted} face={p.panel2} />
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: p.warn }}>MINUTES</div>
          </div>
        </Card>
      </div>

      {/* The rule → the fix (card flips) */}
      <div style={{ perspective: 1400 }}>
        <div style={{ opacity: fadeIn(f, RULE_AT, 8) * (oldRot < 90 ? 1 : 0) }}>
          <Card
            top={1168}
            height={228}
            color={p.danger}
            style={{ rotate: `x ${oldRot}deg`, translate: `0px ${interpolate(f, [RULE_AT, RULE_AT + 16], [30, 0], CL)}px` }}
          >
            <div style={{ flexShrink: 0, scale: String(pop(f, RULE_AT + 6, 14)) }}>
              <Lock size={110} color={p.danger} />
            </div>
            <div>
              <Tag color={p.danger} ink={p.accentInk}>
                THE RULE
              </Tag>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, lineHeight: 1.1, color: p.ink, marginTop: 8 }}>Only 1 copy of each app per Node</div>
              <div style={{ fontFamily: MONO, fontSize: 24, color: p.muted, marginTop: 8 }}>podAntiAffinity</div>
            </div>
          </Card>
        </div>
        <div style={{ opacity: f >= FLIP + 12 ? fadeInOut(f, FLIP + 12, TEAMS_AT + 6, 1) : 0 }}>
          <Card top={1168} height={228} color={p.safe} style={{ rotate: `x ${newRot}deg` }}>
            <div style={{ flexShrink: 0 }}>
              <Lock size={110} color={p.safe} open={interpolate(f, [FLIP + 30, FLIP + 44], [0, 1], CL)} />
            </div>
            <div>
              <Tag color={p.safe} ink={p.accentInk}>
                THE FIX
              </Tag>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 46, lineHeight: 1.1, color: p.ink, marginTop: 8 }}>Several copies per Node</div>
              <div style={{ fontFamily: MONO, fontSize: 24, color: p.muted, marginTop: 8 }}>topologySpreadConstraints</div>
            </div>
          </Card>
        </div>
      </div>

      {/* No team had to change a thing */}
      <div style={{ opacity: fadeIn(f, TEAMS_AT, 8) }}>
        <Card top={1168} height={228} color={p.safe} style={{ translate: `0px ${interpolate(f, [TEAMS_AT, TEAMS_AT + 16], [30, 0], CL)}px`, justifyContent: "center" }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ position: "relative", scale: String(pop(f, TEAMS_AT + 6 + i * 8, 14)) }}>
              <div
                style={{
                  width: 124,
                  height: 124,
                  borderRadius: 62,
                  backgroundColor: p.panel2,
                  border: `3px solid ${p.line}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  paddingTop: 6,
                  boxSizing: "border-box",
                }}
              >
                <Person c={withAlpha(p.ink, 0.55)} size={28} />
                <div style={{ marginTop: -10 }}>
                  <Person c={p.ink} size={38} />
                </div>
                <Person c={withAlpha(p.ink, 0.55)} size={28} />
              </div>
              <div style={{ position: "absolute", right: -8, bottom: -4, scale: String(pop(f, TEAMS_AT + 26 + i * 8, 12)) }}>
                <CheckDot size={46} color={p.safe} ink={p.accentInk} />
              </div>
            </div>
          ))}
          <div style={{ marginLeft: 16 }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 44, color: p.ink }}>App teams</div>
            <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: p.safe }}>no changes needed</div>
          </div>
        </Card>
      </div>

      <Subs items={SUBS} />

      {WAVE1.map((pd, k) => (
        <Sfx key={`d${k}`} at={hit(pd)} src="denied" volume={0.28} dur={14} />
      ))}
      <Sfx at={CA_AT} src="whoosh" volume={0.4} />
      {PLACE.map((a) => (
        <Sfx key={`pl${a}`} at={a} src="tick" volume={0.35} dur={8} />
      ))}
      {READY.map((a) => (
        <Sfx key={`r${a}`} at={a} src="notify" volume={0.35} dur={30} />
      ))}
      <Sfx at={SLOW_AT} src="powerdown" volume={0.35} dur={40} />
      {[0, 6, 12].map((d) => (
        <Sfx key={`l${d}`} at={LOCK_AT + d * 3} src="lock" volume={0.3} dur={14} />
      ))}
      <Sfx at={RULE_AT} src="stamp" volume={0.45} dur={30} />
      <Sfx at={FLIP} src="whoosh" volume={0.45} />
      <Sfx at={UNLOCK_AT} src="click" volume={0.5} dur={10} />
      <Sfx at={UNLOCK_AT + 18} src="click" volume={0.4} dur={10} />
      {WAVE1.slice(3).map((pd) => (
        <Sfx key={`f${pd.landAt}`} at={pd.landAt + FLY} src="tick" volume={0.35} dur={8} />
      ))}
      {WAVE2_PODS.filter((_, k) => k % 2 === 0).map((pd) => (
        <Sfx key={`v${pd.drop}`} at={hit(pd)} src="tick" volume={0.3} dur={8} />
      ))}
      <Sfx at={CLEAR_AT} src="ding" volume={0.45} dur={45} />
      <Sfx at={TEAMS_AT + 26} src="ding" volume={0.35} dur={40} />
    </AbsoluteFill>
  );
};
