import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CL, fadeIn, pop, rise } from "../../../../components/anim";
import { Server } from "../../../../components/Icons";
import { Sfx } from "../../../../components/EpisodeShell";
import { usePalette, withAlpha } from "../../../../palettes";
import { DISPLAY, MONO } from "../../../../theme";
import { MiniPod } from "../../shared/Cluster";
import { Chapter, CheckDot, Hl, Stopwatch, Sub, Subs, TinyPod } from "./common";

// 6 · THE LESSON
export const LESSON_FRAMES = 360;
const RACE = 24;
const POD_DONE = RACE + 26;
const NODE_DONE = RACE + 120;
const TAKE1 = 172;
const TAKE2 = 236;

export const Lesson: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const podFill = interpolate(f, [RACE, POD_DONE], [0, 1], CL);
  const nodeFill = interpolate(f, [RACE, NODE_DONE], [0, 1], CL);

  const SUBS: Sub[] = [
    { from: 8, to: 150, text: <>Adding Pods is <Hl c={p.safe}>quick</Hl>. Adding Nodes takes <Hl c={p.warn}>minutes</Hl>.</> },
    { from: 160, to: 355, text: <>So let your Pods <Hl>share Nodes</Hl>, and <Hl>load test</Hl> before the big day.</> },
  ];

  const lane = (top: number, icon: React.ReactNode, label: string, fill: number, color: string, done: number, word: string, extra?: React.ReactNode) => (
    <div style={{ position: "absolute", top, left: 80, right: 80, opacity: fadeIn(f, 6), translate: rise(f, 6, 24) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {icon}
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 48, color: p.ink, flex: 1 }}>{label}</div>
        {extra}
        <div
          style={{
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 46,
            color,
            opacity: fadeIn(f, done, 6),
            scale: String(pop(f, done, 12)),
          }}
        >
          {word}
        </div>
      </div>
      <div style={{ marginTop: 18, height: 30, borderRadius: 15, backgroundColor: p.panel2, overflow: "hidden" }}>
        <div style={{ width: `${fill * 100}%`, height: "100%", borderRadius: 15, backgroundColor: color, boxShadow: `0 0 20px ${withAlpha(color, 0.6)}` }} />
      </div>
    </div>
  );

  const take = (top: number, at: number, icon: React.ReactNode, text: React.ReactNode) => (
    <div
      style={{
        position: "absolute",
        top,
        left: 60,
        right: 60,
        height: 190,
        borderRadius: 30,
        backgroundColor: p.panel,
        border: `4px solid ${p.accent}`,
        boxShadow: `0 0 40px ${withAlpha(p.accent, 0.22)}`,
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "0 32px",
        boxSizing: "border-box",
        opacity: fadeIn(f, at),
        translate: rise(f, at, 30),
      }}
    >
      <div style={{ flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1, fontFamily: DISPLAY, fontWeight: 700, fontSize: 48, lineHeight: 1.12, color: p.ink }}>{text}</div>
      <div style={{ scale: String(pop(f, at + 20, 12)), flexShrink: 0 }}>
        <CheckDot size={64} color={p.safe} ink={p.accentInk} />
      </div>
    </div>
  );

  // Node icon with four Pods sharing it
  const shared = (
    <div style={{ width: 120, height: 120, borderRadius: 22, border: `4px solid ${p.ink}`, display: "grid", gridTemplateColumns: "1fr 1fr", padding: 10, gap: 6, boxSizing: "border-box" }}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center", scale: String(pop(f, TAKE1 + 8 + i * 4, 10)) }}>
          <TinyPod size={42} />
        </div>
      ))}
    </div>
  );
  const calendar = (
    <div style={{ width: 120, height: 120, borderRadius: 22, overflow: "hidden", border: `4px solid ${p.ink}`, textAlign: "center", boxSizing: "border-box" }}>
      <div style={{ backgroundColor: p.accent, color: p.accentInk, fontFamily: MONO, fontWeight: 700, fontSize: 18, padding: "5px 0" }}>TEST</div>
      <svg width={70} height={70} viewBox="0 0 48 48" style={{ marginTop: 6 }}>
        <path d="M10 25 L20 35 L38 14" fill="none" stroke={p.safe} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );

  return (
    <AbsoluteFill>
      <Chapter n={6} label="The lesson" />

      <div
        style={{
          position: "absolute",
          top: 380,
          left: 50,
          right: 50,
          height: 480,
          borderRadius: 34,
          backgroundColor: withAlpha(p.panel3, 0.6),
          border: `3px solid ${p.line}`,
          opacity: fadeIn(f, 0),
        }}
      />
      {lane(430, <MiniPod size={92} status="running" />, "Add a Pod", podFill, p.safe, POD_DONE, "quick")}
      {lane(
        650,
        <Server size={92} color={p.ink} />,
        "Add a Node",
        nodeFill,
        p.warn,
        NODE_DONE,
        "minutes",
        f < NODE_DONE ? <Stopwatch size={64} angle={f * 14} color={p.warn} face={p.panel2} /> : null,
      )}

      {take(910, TAKE1, shared, <>Let your Pods <span style={{ color: p.accent }}>share Nodes</span></>)}
      {take(1130, TAKE2, calendar, <>Load test <span style={{ color: p.accent }}>before</span> the big day</>)}

      <Subs items={SUBS} />

      <Sfx at={RACE} src="whoosh" volume={0.35} />
      <Sfx at={POD_DONE} src="ding" volume={0.4} dur={40} />
      <Sfx at={NODE_DONE} src="tick" volume={0.45} dur={10} />
      <Sfx at={TAKE1 + 20} src="ding" volume={0.35} dur={40} />
      <Sfx at={TAKE2 + 20} src="ding" volume={0.35} dur={40} />
    </AbsoluteFill>
  );
};
