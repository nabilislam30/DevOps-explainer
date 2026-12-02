import React from "react";
import { Audio } from "@remotion/media";
import {
  Easing,
  interpolate,
  random,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { C, DISPLAY, MONO } from "../theme";
import { Check, Eye, Key, Lock, Phone, Server } from "./Icons";

// Vertical "You → Server → Friend" diagram, built for a 1080px-wide portrait canvas.
// mode="cloud"  → server UNLOCKS and reads the message (client-server encryption)
// mode="secret" → server only ever sees ciphertext (end-to-end encryption)

const X = 230; // node column centre
const ROWS = { you: 580, server: 880, friend: 1180 };
const BOX = 190;
const PANEL_X = 380;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pop = (f: number, at: number) =>
  interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
const fadeUp = (f: number, at: number) => ({
  opacity: interpolate(f, [at, at + 10], [0, 1], clamp),
  translate: `0px ${interpolate(f, [at, at + 14], [24, 0], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) })}px`,
});

const SCRAMBLE = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789#$%&*@!?";
const scrambled = (frame: number, len: number) =>
  Array.from({ length: len }, (_, i) =>
    SCRAMBLE[Math.floor(random(`s-${Math.floor(frame / 3)}-${i}`) * SCRAMBLE.length)],
  ).join("");

const NodeBox: React.FC<{
  y: number;
  at: number;
  border: string;
  glow: number;
  children: React.ReactNode;
}> = ({ y, at, border, glow, children }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: X - BOX / 2,
        top: y - BOX / 2,
        width: BOX,
        height: BOX,
        borderRadius: 36,
        border: `4px solid ${border}`,
        backgroundColor: "#0B111C",
        boxShadow: `0 0 ${60 * glow}px ${border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        scale: String(pop(frame, at)),
      }}
    >
      {children}
    </div>
  );
};

const RowLabel: React.FC<{ y: number; at: number; children: React.ReactNode }> = ({
  y,
  at,
  children,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: PANEL_X,
        top: y - 92,
        fontFamily: MONO,
        fontSize: 32,
        letterSpacing: 3,
        color: C.muted,
        ...fadeUp(frame, at),
      }}
    >
      {children}
    </div>
  );
};

export const MessageFlow: React.FC<{
  mode: "cloud" | "secret";
  accent: string;
  message?: string;
}> = ({ mode, accent, message = "meet me at 9" }) => {
  const frame = useCurrentFrame();
  const cloud = mode === "cloud";

  // ---- token path ----
  const T = { appear: 48, leave: 58, atServer: 88, leaveServer: 150, atFriend: 180 };
  const ease = Easing.bezier(0.65, 0, 0.35, 1);
  const tokenY =
    frame < T.leaveServer
      ? interpolate(frame, [T.leave, T.atServer], [ROWS.you, ROWS.server], { ...clamp, easing: ease })
      : interpolate(frame, [T.leaveServer, T.atFriend], [ROWS.server, ROWS.friend], { ...clamp, easing: ease });

  // lock state: 0 closed, 1 open
  const serverOpen = cloud
    ? interpolate(frame, [T.atServer + 2, T.atServer + 10, T.leaveServer - 12, T.leaveServer - 4], [0, 1, 1, 0], clamp)
    : 0;
  const friendOpen = interpolate(frame, [T.atFriend + 4, T.atFriend + 12], [0, 1], clamp);
  const lockOpen = Math.max(serverOpen, friendOpen);

  // secret mode: lock shakes when the server "tries" to open it
  const shake = !cloud && frame > T.atServer && frame < T.atServer + 22 ? Math.sin(frame * 2.2) * 7 : 0;

  const serverHot = cloud
    ? interpolate(frame, [T.atServer, T.atServer + 8, T.leaveServer, T.leaveServer + 20], [0, 1, 1, 0.55], clamp)
    : 0;
  const serverBorder = cloud && serverHot > 0.05 ? C.danger : C.line;
  const tokenColor = lockOpen > 0.5 ? (frame > T.atFriend ? C.safe : C.danger) : accent;

  const wire = (from: number, to: number, at: number) => (
    <div
      style={{
        position: "absolute",
        left: X - 3,
        top: from,
        width: 6,
        height: (to - from) * interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) }),
        borderRadius: 3,
        backgroundImage: `repeating-linear-gradient(180deg, ${C.muted}99 0 12px, transparent 12px 22px)`,
        backgroundPosition: `0px ${frame * 1.5}px`,
      }}
    />
  );

  return (
    <>
      {wire(ROWS.you + BOX / 2, ROWS.server - BOX / 2, 10)}
      {wire(ROWS.server + BOX / 2, ROWS.friend - BOX / 2, 16)}

      <NodeBox y={ROWS.you} at={0} border={accent} glow={0.25}>
        <Phone size={120} color={C.ink} />
      </NodeBox>
      <NodeBox y={ROWS.server} at={6} border={serverBorder} glow={serverHot}>
        <Server size={120} color={cloud && serverHot > 0.05 ? C.danger : C.ink} />
      </NodeBox>
      <NodeBox y={ROWS.friend} at={12} border={accent} glow={0.25}>
        <Phone size={120} color={C.ink} />
      </NodeBox>

      <RowLabel y={ROWS.you} at={4}>YOU</RowLabel>
      <RowLabel y={ROWS.server} at={10}>TELEGRAM SERVER</RowLabel>
      <RowLabel y={ROWS.friend} at={16}>YOUR FRIEND</RowLabel>

      {/* Sent bubble */}
      <div
        style={{
          position: "absolute",
          left: PANEL_X,
          top: ROWS.you - 46,
          padding: "22px 34px",
          borderRadius: "34px 34px 34px 10px",
          backgroundColor: accent,
          color: "#03121C",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: 50,
          ...fadeUp(frame, 26),
        }}
      >
        “{message}”
      </div>

      {/* What the server sees */}
      <div
        style={{
          position: "absolute",
          left: PANEL_X,
          top: ROWS.server - 46,
          width: 620,
          padding: "20px 30px",
          borderRadius: 24,
          border: `3px solid ${cloud ? C.danger : C.safe}`,
          backgroundColor: cloud ? "#2A0E14" : "#0B2219",
          display: "flex",
          alignItems: "center",
          gap: 22,
          ...fadeUp(frame, T.atServer + 6),
        }}
      >
        {cloud ? <Eye size={58} color={C.danger} /> : <Lock size={56} color={C.safe} />}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 2, color: cloud ? C.danger : C.safe }}>
            {cloud ? "CAN READ:" : "SEES ONLY:"}
          </div>
          <div
            style={{
              fontFamily: cloud ? DISPLAY : MONO,
              fontWeight: 700,
              fontSize: 46,
              color: C.ink,
              whiteSpace: "nowrap",
            }}
          >
            {cloud ? `“${message}”` : scrambled(frame, 14)}
          </div>
        </div>
      </div>

      {/* Key badge on the server (cloud only) */}
      {cloud ? (
        <div
          style={{
            position: "absolute",
            left: X + BOX / 2 - 46,
            top: ROWS.server - BOX / 2 - 30,
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: C.warn,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(pop(frame, T.atServer + 18)),
            rotate: `${interpolate(frame, [T.atServer + 18, T.atServer + 40], [-40, 0], clamp)}deg`,
          }}
        >
          <Key size={48} color="#06080D" />
        </div>
      ) : null}

      {/* Received bubble */}
      <div
        style={{
          position: "absolute",
          left: PANEL_X,
          top: ROWS.friend - 46,
          display: "flex",
          alignItems: "center",
          gap: 20,
          ...fadeUp(frame, T.atFriend + 8),
        }}
      >
        <div
          style={{
            padding: "22px 34px",
            borderRadius: "34px 34px 34px 10px",
            backgroundColor: "#1C2636",
            color: C.ink,
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: 50,
          }}
        >
          “{message}”
        </div>
        <Check size={56} color={C.safe} />
      </div>

      {/* The travelling message token */}
      <div
        style={{
          position: "absolute",
          left: X - 52,
          top: tokenY - 52,
          width: 104,
          height: 104,
          borderRadius: 52,
          backgroundColor: tokenColor,
          boxShadow: `0 0 40px ${tokenColor}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(pop(frame, T.appear) * interpolate(frame, [T.atFriend + 20, T.atFriend + 34], [1, 0], clamp)),
          translate: `${shake}px 0px`,
        }}
      >
        <Lock size={62} color="#06080D" open={lockOpen} />
      </div>

      {/* SFX */}
      <Sequence from={T.appear} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/lock.wav")} volume={0.8} />
      </Sequence>
      <Sequence from={T.leave} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.35} />
      </Sequence>
      {cloud ? (
        <>
          <Sequence from={T.atServer + 2} durationInFrames={20} layout="none">
            <Audio src={staticFile("audio/lock.wav")} volume={0.9} />
          </Sequence>
          <Sequence from={T.atServer + 8} durationInFrames={20} layout="none">
            <Audio src={staticFile("audio/denied.wav")} volume={0.55} />
          </Sequence>
        </>
      ) : (
        <Sequence from={T.atServer + 2} durationInFrames={20} layout="none">
          <Audio src={staticFile("audio/glitch.wav")} volume={0.45} />
        </Sequence>
      )}
      <Sequence from={T.leaveServer} durationInFrames={20} layout="none">
        <Audio src={staticFile("audio/whoosh.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={T.atFriend + 6} durationInFrames={45} layout="none">
        <Audio src={staticFile("audio/ding.wav")} volume={0.45} />
      </Sequence>
    </>
  );
};
