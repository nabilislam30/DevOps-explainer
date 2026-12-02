import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, fadeIn, fadeInOut, rise } from "../../../components/anim";
import { SceneHeader } from "../../../components/SceneHeader";
import { usePalette } from "../../../palettes";
import { DISPLAY, MONO } from "../../../theme";
import { getLayers, Layer } from "./BeforeScene";

export const Container: React.FC<{ w: number; h: number; style?: React.CSSProperties }> = ({ w, h, style }) => {
  const p = usePalette();
  return (
  <div
    style={{
      width: w,
      height: h,
      borderRadius: 14,
      border: `4px solid ${p.accent}`,
      backgroundColor: p.containerFill,
      backgroundImage: `repeating-linear-gradient(90deg, transparent 0 14px, ${p.accent}55 14px 18px)`,
      boxShadow: `0 0 24px ${p.accent}66`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: Math.round(h * 0.3),
      color: p.ink,
      ...style,
    }}
  >
    APP
  </div>
  );
};

// Phase B: a cluster that grows and shrinks with traffic
const GRID_COLS = 6;
const GRID_ROWS = 4;
const SLOT_W = 130;
const SLOT_H = 92;
const GAP_X = 28;
const GAP_Y = 24;
const GRID_TOP = 590;
const PHASE_B = 118;

const trafficAt = (f: number) =>
  interpolate(f, [PHASE_B, 160, 215, 262, 312], [0.22, 0.22, 0.95, 0.95, 0.3], {
    ...CL,
    easing: Easing.inOut(Easing.quad),
  });
const runningAt = (f: number) => interpolate(trafficAt(f), [0.22, 0.95], [4, 18], CL);

// one tick each time a container is added
const ADD_FRAMES: number[] = [];
for (let f = 161; f <= 215; f++) {
  if (Math.floor(runningAt(f)) > Math.floor(runningAt(f - 1))) ADD_FRAMES.push(f);
}

export const ContainersScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePalette();
  const lift = interpolate(frame, [34, 70], [0, 1], { ...CL, easing: EASE_OUT });
  const phaseA = interpolate(frame, [PHASE_B - 14, PHASE_B], [1, 0], CL);
  const phaseB = fadeIn(frame, PHASE_B - 4, 12);
  const traffic = trafficAt(frame);
  const running = runningAt(frame);

  return (
    <AbsoluteFill>
      <SceneHeader label="THE MOVE" color={p.accent} title="Containers" sub="ON AMAZON ECS" />

      {/* Phase A: the app lifts out of the server */}
      <div style={{ opacity: phaseA }}>
        <div
          style={{
            position: "absolute",
            top: 520,
            left: 80,
            width: 330,
            height: 460,
            padding: 18,
            borderRadius: 28,
            border: `4px solid ${p.line}`,
            backgroundColor: p.panel,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            gap: 12,
            opacity: fadeIn(frame, 4) * interpolate(lift, [0.4, 1], [1, 0.35], CL),
            translate: rise(frame, 4, -40),
          }}
        >
          <div style={{ position: "absolute", top: 20, left: 24, fontFamily: MONO, fontSize: 28, letterSpacing: 3, color: p.muted }}>
            SERVER
          </div>
          <div style={{ height: 96 }} />
          <Layer {...getLayers(p)[1]} />
          <Layer {...getLayers(p)[2]} />
        </div>
        {/* the APP layer travelling → becoming a container */}
        <div
          style={{
            position: "absolute",
            left: 98 + lift * 520,
            top: 742 - 108 + Math.sin(lift * Math.PI) * -90,
            scale: String(interpolate(lift, [0, 1], [1, 1.25])),
            transformOrigin: "left top",
          }}
        >
          <div style={{ position: "relative", width: 294, height: 96 }}>
            <Layer {...getLayers(p)[0]} style={{ position: "absolute", inset: 0, opacity: 1 - lift }} />
            <Container w={294} h={96} style={{ position: "absolute", inset: 0, opacity: lift }} />
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: 820,
            left: 520,
            fontFamily: MONO,
            fontSize: 30,
            color: p.muted,
            letterSpacing: 2,
            opacity: fadeIn(frame, 72),
          }}
        >
          runs anywhere ✓
        </div>
      </div>

      {/* Phase B: traffic meter + cluster */}
      <div style={{ opacity: phaseB }}>
        <div style={{ position: "absolute", top: 492, left: 80, right: 80, display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 3, color: p.muted, width: 170 }}>TRAFFIC</div>
          <div style={{ flex: 1, height: 28, borderRadius: 14, backgroundColor: p.line, overflow: "hidden" }}>
            <div
              style={{
                width: `${traffic * 100}%`,
                height: "100%",
                borderRadius: 14,
                backgroundColor: traffic > 0.7 ? p.warn : p.accent,
                boxShadow: `0 0 20px ${traffic > 0.7 ? p.warn : p.accent}`,
              }}
            />
          </div>
        </div>
        {Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => {
          const col = i % GRID_COLS;
          const row = Math.floor(i / GRID_COLS);
          const s = interpolate(running - i, [0, 1], [0, 1], { ...CL, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 80 + col * (SLOT_W + GAP_X),
                top: GRID_TOP + row * (SLOT_H + GAP_Y),
                width: SLOT_W,
                height: SLOT_H,
                borderRadius: 14,
                border: `3px dashed ${p.line}`,
              }}
            >
              <Container w={SLOT_W} h={SLOT_H} style={{ position: "absolute", left: -3, top: -3, scale: String(s), opacity: s }} />
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            top: GRID_TOP + GRID_ROWS * (SLOT_H + GAP_Y) + 4,
            left: 80,
            fontFamily: MONO,
            fontSize: 32,
            color: p.muted,
            letterSpacing: 2,
          }}
        >
          RUNNING: <span style={{ color: p.ink, fontWeight: 700 }}>{Math.floor(running)}</span>
        </div>
      </div>

      {[
        { from: 20, to: PHASE_B, text: <>A container is just the app, packed in a box that <b style={{ color: p.accent }}>runs anywhere.</b></> },
        { from: PHASE_B, to: 240, text: <>Quick to start. Easy to <b style={{ color: p.warn }}>copy</b> when traffic spikes.</> },
        { from: 240, to: 400, text: <>…and easy to <b style={{ color: p.accent }}>remove</b> when it drops.</> },
      ].map((c) => (
        <div
          key={c.from}
          style={{
            position: "absolute",
            top: 1150,
            left: 80,
            right: 80,
            textAlign: "center",
            fontFamily: DISPLAY,
            fontWeight: 500,
            fontSize: 56,
            lineHeight: 1.2,
            color: p.ink,
            opacity: fadeInOut(frame, c.from, c.to),
          }}
        >
          {c.text}
        </div>
      ))}

      <Sequence from={34} durationInFrames={25} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.45} />
      </Sequence>
      {ADD_FRAMES.map((f) => (
        <Sequence key={f} from={f} durationInFrames={8} layout="none">
          <Audio src={staticFile("audio/tick.wav")} volume={0.3} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
