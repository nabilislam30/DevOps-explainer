import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, fadeIn, pop } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { BRAND } from "../../brand";
import { PaletteContext } from "../../palettes";
import { HAND, SANS, T, TF_DARK } from "./kit";

// Trailer for the "Terraform Deep Dive" series. The series draft is the reference for
// what the series covers and how it looks; this is a teaser, not the slides.
// Cold open → five questions → montage → code becomes infrastructure → logo reveal → end card.

const MONO = "JetBrains Mono";
const B = {
  apply: [0, 60],
  field: [60, 150],
  destroy: [150, 270],
  lock: [270, 375],
  drift: [375, 480],
  secret: [480, 585],
  graph: [585, 690],
  providers: [690, 795],
  fork: [795, 900],
  policy: [900, 1005],
  montage: [1005, 1185],
  build: [1185, 1395],
  reveal: [1395, 1545],
  end: [1545, 1695],
  follow: [1695, 1800],
} as const;
export const TF_TRAILER_FRAMES = B.follow[1];
type Beat = keyof typeof B;
const len = (b: Beat) => B[b][1] - B[b][0];

const RED = "#FF5C6C";
const GREEN = "#7FE0B0";
const DIM = "#A9A3C4";

// ---------- shared pieces ----------

// Deep navy stage with a soft glow and a faint dot grid
const Stage: React.FC<{ glow?: string; children?: React.ReactNode }> = ({ glow = "rgba(132, 79, 186, 0.35)", children }) => (
  <AbsoluteFill style={{ backgroundColor: "#0E0C1F" }}>
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${glow} 0%, rgba(14,12,31,0) 62%)` }} />
    <AbsoluteFill
      style={{
        backgroundImage: "radial-gradient(rgba(184,166,254,0.10) 2px, transparent 2px)",
        backgroundSize: "44px 44px",
        maskImage: "radial-gradient(circle at 50% 45%, black 20%, transparent 75%)",
      }}
    />
    {children}
    <AbsoluteFill style={{ boxShadow: "inset 0 0 260px rgba(0,0,0,0.75)", pointerEvents: "none" }} />
  </AbsoluteFill>
);

// Kinetic headline: words land one after another. "|" breaks the line, *word* is accented.
const Kinetic: React.FC<{
  text: string;
  at: number;
  top: number;
  size?: number;
  accent?: string;
  stagger?: number;
}> = ({ text, at, top, size = 84, accent = T.lilac, stagger = 3 }) => {
  const frame = useCurrentFrame();
  const lines = text.split("|").map((l) => l.trim().split(" "));
  let i = 0;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -2,
        color: T.cream,
      }}
    >
      {lines.map((words, li) => (
        <div key={li}>
          {words.map((w) => {
            const k = i++;
            const s = at + k * stagger;
            return (
              <span
                key={k}
                style={{
                  display: "inline-block",
                  marginRight: "0.26em",
                  color: w.startsWith("*") ? accent : undefined,
                  opacity: fadeIn(frame, s, 6),
                  translate: `0px ${interpolate(frame, [s, s + 10], [34, 0], { ...CL, easing: EASE_OUT })}px`,
                  filter: `blur(${interpolate(frame, [s, s + 8], [10, 0], CL)}px)`,
                }}
              >
                {w.replace(/\*/g, "")}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// White flash on a hard cut
const Flash: React.FC<{ at: number; strength?: number }> = ({ at, strength = 0.45 }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + 1, at + 6], [0, strength, 0], CL);
  return <AbsoluteFill style={{ backgroundColor: "#EDE7FF", opacity: o, pointerEvents: "none" }} />;
};

// Terminal window
const Term: React.FC<{
  title: string;
  left: number;
  top: number;
  width: number;
  height: number;
  size?: number;
  border?: string;
  children: React.ReactNode;
}> = ({ title, left, top, width, height, size = 30, border = "#34315E", children }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width,
      height,
      borderRadius: 26,
      backgroundColor: "#100F22",
      border: `2px solid ${border}`,
      boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
      overflow: "hidden",
    }}
  >
    <div style={{ height: 58, display: "flex", alignItems: "center", gap: 11, padding: "0 24px", backgroundColor: "#1E1C3A" }}>
      {["#FF6B7A", "#F5C46B", "#7FE0B0"].map((c) => (
        <div key={c} style={{ width: 16, height: 16, borderRadius: "50%", backgroundColor: c }} />
      ))}
      <div style={{ marginLeft: 12, fontFamily: MONO, fontSize: 24, color: DIM }}>{title}</div>
    </div>
    <div style={{ padding: "22px 30px", fontFamily: MONO, fontSize: size, lineHeight: 1.5, color: T.cream, whiteSpace: "pre" }}>
      {children}
    </div>
  </div>
);

const typed = (text: string, frame: number, from: number, to: number) =>
  text.slice(0, Math.round(interpolate(frame, [from, to], [0, text.length], CL)));
const Caret: React.FC<{ frame: number }> = ({ frame }) => (
  <span style={{ opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0, color: T.lilac }}>▌</span>
);

// The official Terraform symbol (path from Simple Icons, source: hashicorp.com/brand), unaltered.
const TF_BLOCKS = [
  "M8.72 4.23v7.575l6.561 3.787V8.018z",
  "M1.44 0v7.575l6.561 3.79V3.787z",
  "M8.72 12.635v7.575L15.28 24v-7.578z",
  "M22.56 4.227l-6.561 3.791v7.574l6.56-3.787z",
];

// ---------- 1 · cold open ----------
const Apply: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Term title="~/infra" left={80} top={760} width={920} height={300} size={40}>
        <span style={{ color: T.lilac }}>$ </span>
        {typed("terraform apply", f, 10, 36)}
        {f < 40 ? <Caret frame={f} /> : null}
        {"\n"}
        <span style={{ color: DIM, fontSize: 30, opacity: fadeIn(f, 42, 4) }}>Terraform will perform the following actions:</span>
      </Term>
    </Stage>
  );
};

const Field: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Term title="~/infra" left={80} top={400} width={920} height={330} size={26}>
        <span style={{ color: DIM }}>{"  # aws_db_instance.main must be replaced\n"}</span>
        <span style={{ color: RED }}>-/+</span>
        {' resource "aws_db_instance" "main" {\n'}
        <span style={{ backgroundColor: `rgba(184,166,254,${0.22 * fadeIn(f, 14, 6)})`, borderRadius: 6 }}>
          <span style={{ color: "#F5C46B" }}>{"    ~"}</span>
          {' identifier = "db" -> "db-v2"'}
        </span>
        <span style={{ color: RED, fontWeight: 700, opacity: fadeIn(f, 46, 4) }}>{" # forces replacement"}</span>
        {"\n    }"}
      </Term>
      <Kinetic text="You changed|*one* field." at={10} top={880} size={110} />
    </Stage>
  );
};

// A database cylinder that cracks and breaks apart
const PIECES = Array.from({ length: 9 }, (_, i) => ({
  col: i % 3,
  row: Math.floor(i / 3),
  dx: (random(`dx${i}`) - 0.5) * 900,
  dy: (random(`dy${i}`) - 0.25) * 700,
  rot: (random(`r${i}`) - 0.5) * 140,
}));
const Destroy: React.FC = () => {
  const f = useCurrentFrame();
  const crack = interpolate(f, [8, 22], [0, 1], CL);
  const burst = interpolate(f, [26, 60], [0, 1], { ...CL, easing: EASE_OUT });
  const shake = f >= 18 && f < 26 ? Math.sin(f * 9) * 10 : 0;
  const W = 300;
  const H = 360;
  const cyl = (
    <g>
      <ellipse cx={W / 2} cy={H - 40} rx={W / 2} ry={40} fill="#6B3D9B" />
      <rect x={0} y={40} width={W} height={H - 80} fill="#7A47AE" />
      <ellipse cx={W / 2} cy={40} rx={W / 2} ry={40} fill="#A57BD6" />
      {[130, 210].map((y) => (
        <path key={y} d={`M0,${y} A${W / 2},40 0 0 0 ${W},${y}`} fill="none" stroke="#5B3388" strokeWidth={6} />
      ))}
    </g>
  );
  return (
    <Stage glow="rgba(255, 92, 108, 0.22)">
      <svg
        width={W + 400}
        height={H + 400}
        viewBox={`-200 -200 ${W + 400} ${H + 400}`}
        style={{ position: "absolute", left: 540 - (W + 400) / 2, top: 360, translate: `${shake}px 0px` }}
      >
        <defs>
          {PIECES.map((p, i) => (
            <clipPath key={i} id={`tf-piece-${i}`}>
              <rect x={(p.col * W) / 3} y={(p.row * H) / 3} width={W / 3 + 1} height={H / 3 + 1} />
            </clipPath>
          ))}
        </defs>
        {burst === 0 ? (
          <g>
            {cyl}
            <path
              d="M150,40 L132,120 L170,170 L128,250 L156,320"
              fill="none"
              stroke={RED}
              strokeWidth={7}
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - crack}
            />
            <path
              d="M170,170 L235,205 M132,120 L70,150"
              fill="none"
              stroke={RED}
              strokeWidth={5}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - crack}
            />
          </g>
        ) : (
          PIECES.map((p, i) => (
            <g
              key={i}
              style={{
                translate: `${p.dx * burst}px ${p.dy * burst + 300 * burst * burst}px`,
                rotate: `${p.rot * burst}deg`,
                transformOrigin: `${(p.col + 0.5) * (W / 3)}px ${(p.row + 0.5) * (H / 3)}px`,
                opacity: 1 - interpolate(burst, [0.5, 1], [0, 1], CL),
              }}
            >
              <g clipPath={`url(#tf-piece-${i})`}>{cyl}</g>
            </g>
          ))
        )}
      </svg>
      <Kinetic text="Terraform wants to|*destroy*|your database." at={4} top={1010} size={92} accent={RED} />
      <div
        style={{
          position: "absolute",
          top: 1340,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 30,
          color: DIM,
          opacity: fadeIn(f, 40, 6),
        }}
      >
        Plan: 1 to add, 0 to change, <span style={{ color: RED, fontWeight: 700 }}>1 to destroy.</span>
      </div>
    </Stage>
  );
};

// ---------- 2 · five questions ----------
const StateFile: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 220, height: 270 }}>
    <svg width={220} height={270} viewBox="0 0 220 270">
      <path d="M10,10 H150 L210,70 V260 H10 Z" fill={T.cream} />
      <path d="M150,10 V70 H210" fill="#D9D2C4" />
      {[110, 145, 180, 215].map((y, i) => (
        <rect key={y} x={36} y={y} width={i % 2 ? 110 : 148} height={14} rx={7} fill="#CFC7B8" />
      ))}
    </svg>
    <div style={{ position: "absolute", top: 32, left: 30, fontFamily: MONO, fontWeight: 700, fontSize: 24, color: T.ink }}>.tfstate</div>
  </div>
);

const Lock: React.FC = () => {
  const f = useCurrentFrame();
  const race = interpolate(f, [30, 52], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
  const slam = interpolate(f, [52, 60], [-260, 0], { ...CL, easing: Easing.in(Easing.cubic) });
  const err = fadeIn(f, 60, 3);
  return (
    <Stage>
      <Term title="engineer 1" left={60} top={300} width={460} height={200} size={22}>
        <span style={{ color: T.lilac }}>$ </span>
        {typed("terraform apply", f, 6, 24)}
        {"\n"}
        <span style={{ color: GREEN, opacity: fadeIn(f, 58, 3) }}>Acquiring state lock...</span>
      </Term>
      <Term title="engineer 2" left={560} top={300} width={460} height={200} size={22} border={err > 0.5 ? RED : "#34315E"}>
        <span style={{ color: T.lilac }}>$ </span>
        {typed("terraform apply", f, 8, 26)}
        {"\n"}
        <span style={{ color: RED, fontWeight: 700, opacity: err }}>Error acquiring the state lock</span>
      </Term>
      {/* two runs racing for the same state */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {[290, 790].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={520}
            x2={x + (540 - x) * race}
            y2={520 + (700 - 520) * race}
            stroke={i === 0 ? GREEN : RED}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray="2 18"
          />
        ))}
      </svg>
      <StateFile x={430} y={700} />
      <svg width={170} height={200} viewBox="0 0 44 52" style={{ position: "absolute", left: 455, top: 760 + slam, opacity: f >= 52 ? 1 : 0 }}>
        <rect x={4} y={22} width={36} height={28} rx={6} fill={T.lilac} />
        <path d="M12,22 V14 a10,10 0 0 1 20,0 V22" fill="none" stroke={T.lilac} strokeWidth={6} />
        <circle cx={22} cy={35} r={4} fill={T.navy} />
      </svg>
      <Kinetic text="Two engineers ran apply|at the *same time.*" at={4} top={1110} size={66} />
    </Stage>
  );
};

const Drift: React.FC = () => {
  const f = useCurrentFrame();
  const paint = interpolate(f, [22, 50], [0, 1], { ...CL, easing: Easing.inOut(Easing.quad) });
  const DOOR = { x: 400, y: 470, w: 280, h: 480 };
  return (
    <Stage>
      {/* the code says blue */}
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 300,
          padding: "16px 24px",
          borderRadius: 16,
          backgroundColor: "#100F22",
          border: "2px solid #34315E",
          fontFamily: MONO,
          fontSize: 28,
          color: T.cream,
          rotate: "-3deg",
          opacity: fadeIn(f, 2, 6),
        }}
      >
        door_colour = <span style={{ color: "#8FB8FF" }}>&quot;blue&quot;</span>
      </div>
      {/* the real thing */}
      <svg width={1080} height={1100} style={{ position: "absolute", top: 0, left: 0 }}>
        <rect x={250} y={380} width={580} height={620} rx={10} fill="#2A2650" />
        <rect x={250} y={380} width={580} height={36} fill="#353064" />
        <rect x={DOOR.x - 16} y={DOOR.y - 16} width={DOOR.w + 32} height={DOOR.h + 16} rx={8} fill="#3F3A72" />
        <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={6} fill="#3D7BFF" />
        <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h * paint} rx={6} fill="#E5484D" />
        {[0, 1].map((r) =>
          [0, 1].map((c) => (
            <rect key={`${r}${c}`} x={DOOR.x + 30 + c * 120} y={DOOR.y + 40 + r * 210} width={100} height={170} rx={6} fill="rgba(0,0,0,0.14)" />
          )),
        )}
        <circle cx={DOOR.x + DOOR.w - 36} cy={DOOR.y + DOOR.h / 2} r={12} fill="#F1ECE4" />
        {/* paint roller */}
        <g style={{ translate: `0px ${DOOR.h * paint}px`, opacity: f > 18 && f < 56 ? 1 : 0 }}>
          <rect x={DOOR.x - 20} y={DOOR.y - 26} width={DOOR.w + 40} height={40} rx={20} fill="#F1ECE4" />
          <rect x={DOOR.x + DOOR.w / 2 - 6} y={DOOR.y + 14} width={12} height={110} fill="#8A8598" />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          top: 1030,
          left: 90,
          right: 90,
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 27,
          color: "#F5C46B",
          opacity: fadeIn(f, 60, 4),
        }}
      >
        Note: Objects have changed outside of Terraform
      </div>
      <Kinetic text="Someone changed|*prod* by hand." at={4} top={1140} size={92} />
    </Stage>
  );
};

const STATE_LINES = [
  '"type": "aws_db_instance",',
  '"name": "main",',
  '"attributes": {',
  '  "engine": "postgres",',
  '  "username": "admin",',
  '  "password": "Sup3rS3cret!",',
  '  "port": 5432,',
  "}",
];
const Secret: React.FC = () => {
  const f = useCurrentFrame();
  const LINE = 52;
  const TOP = 380;
  const target = 5;
  const scan = interpolate(f, [8, 42], [0, target], { ...CL, easing: Easing.out(Easing.quad) });
  const hit = fadeIn(f, 44, 4);
  const zoom = interpolate(f, [44, 70], [1, 1.12], { ...CL, easing: EASE_OUT });
  return (
    <Stage>
      <div style={{ position: "absolute", inset: 0, scale: String(zoom), transformOrigin: `540px ${TOP + 90 + target * LINE}px` }}>
        <Term title="terraform.tfstate" left={80} top={TOP} width={920} height={560} size={32}>
          {STATE_LINES.map((l, i) => (
            <div
              key={l}
              style={{
                height: LINE,
                color: i === target && hit > 0.5 ? RED : T.cream,
                fontWeight: i === target && hit > 0.5 ? 700 : 400,
                backgroundColor: i === target ? `rgba(255,92,108,${0.18 * hit})` : "transparent",
                borderRadius: 6,
                opacity: i === target ? 1 : 1 - 0.55 * hit,
              }}
            >
              {l}
            </div>
          ))}
        </Term>
        {/* scanner */}
        <div
          style={{
            position: "absolute",
            left: 90,
            right: 90,
            top: TOP + 80 + scan * LINE,
            height: LINE,
            borderTop: `3px solid ${T.lilac}`,
            borderBottom: `3px solid ${T.lilac}`,
            background: "linear-gradient(180deg, rgba(184,166,254,0.22), rgba(184,166,254,0.05))",
            opacity: interpolate(f, [4, 8, 44, 52], [0, 1, 1, 0], CL),
          }}
        />
      </div>
      <Kinetic text="Your passwords|are sitting in|*plain text.*" at={4} top={1060} size={88} accent={RED} />
    </Stage>
  );
};

const NODES = [
  { id: "network", x: 140, y: 420, step: 0 },
  { id: "bucket", x: 640, y: 420, step: 0 },
  { id: "subnet", x: 140, y: 610, step: 1 },
  { id: "server", x: 60, y: 800, step: 2 },
  { id: "database", x: 420, y: 800, step: 2 },
];
const EDGES = [
  ["network", "subnet"],
  ["subnet", "server"],
  ["subnet", "database"],
];
const STEP_AT = [18, 34, 50];
const Graph: React.FC = () => {
  const f = useCurrentFrame();
  const node = (id: string) => NODES.find((n) => n.id === id) ?? NODES[0];
  return (
    <Stage>
      <svg width={1080} height={1100} style={{ position: "absolute", inset: 0 }}>
        {EDGES.map(([a, b], i) => {
          const A = node(a);
          const Bn = node(b);
          const d = interpolate(f, [4 + i * 4, 16 + i * 4], [0, 1], CL);
          const x1 = A.x + 150;
          const y1 = A.y + 84;
          const x2 = Bn.x + 150;
          const y2 = Bn.y;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x1 + (x2 - x1) * d}
              y2={y1 + (y2 - y1) * d}
              stroke={f >= STEP_AT[Bn.step] ? T.lilac : "#3A3768"}
              strokeWidth={6}
            />
          );
        })}
      </svg>
      {NODES.map((n) => {
        const lit = f >= STEP_AT[n.step];
        const flash = interpolate(f, [STEP_AT[n.step], STEP_AT[n.step] + 10], [1, 0], CL);
        return (
          <div
            key={n.id}
            style={{
              position: "absolute",
              left: n.x,
              top: n.y,
              width: 300,
              height: 84,
              borderRadius: 20,
              border: `3px solid ${lit ? T.lilac : "#3A3768"}`,
              backgroundColor: lit ? T.purple : "#1B1935",
              boxShadow: lit ? `0 0 ${30 + 40 * flash}px rgba(184,166,254,0.6)` : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              fontFamily: MONO,
              fontSize: 32,
              fontWeight: 700,
              color: T.cream,
              scale: String(pop(f, 2, 10)),
            }}
          >
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                backgroundColor: lit ? T.cream : "#3A3768",
                color: T.purple,
                fontSize: 24,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {n.step + 1}
            </span>
            {n.id}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 650,
          top: 540,
          fontFamily: HAND,
          fontWeight: 600,
          fontSize: 48,
          lineHeight: 1.05,
          color: T.lilac,
          rotate: "-4deg",
          opacity: fadeIn(f, 24, 6),
        }}
      >
        nothing it needs,
        <br />
        so it starts at once
      </div>
      <Kinetic text="How does Terraform|know what to|build *first?*" at={4} top={1060} size={84} />
    </Stage>
  );
};

const Fork: React.FC = () => {
  const f = useCurrentFrame();
  const trunk = interpolate(f, [4, 26], [0, 1], { ...CL, easing: EASE_OUT });
  const split = interpolate(f, [26, 52], [0, 1], { ...CL, easing: EASE_OUT });
  return (
    <Stage>
      <svg width={1080} height={1100} style={{ position: "absolute", inset: 0 }}>
        <line x1={60} y1={650} x2={60 + 440 * trunk} y2={650} stroke={T.lilac} strokeWidth={12} strokeLinecap="round" />
        {[150, 300, 450].map((x) => (
          <circle key={x} cx={x} cy={650} r={18} fill="#0E0C1F" stroke={T.lilac} strokeWidth={8} opacity={60 + 440 * trunk > x ? 1 : 0} />
        ))}
        <path
          d="M500,650 C640,650 660,470 820,470 L1000,470"
          fill="none"
          stroke={T.terraform}
          strokeWidth={12}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - split}
        />
        <path
          d="M500,650 C640,650 660,830 820,830 L1000,830"
          fill="none"
          stroke={GREEN}
          strokeWidth={12}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - split}
        />
        <circle cx={500} cy={650} r={26} fill={T.cream} opacity={fadeIn(f, 24, 4)} />
      </svg>
      <div style={{ position: "absolute", left: 640, top: 390, fontFamily: SANS, fontWeight: 800, fontSize: 52, color: T.cream, opacity: fadeIn(f, 48, 6) }}>
        Terraform
      </div>
      <div style={{ position: "absolute", left: 640, top: 860, fontFamily: SANS, fontWeight: 800, fontSize: 52, color: GREEN, opacity: fadeIn(f, 52, 6) }}>
        OpenTofu
      </div>
      <Kinetic text="Why did Terraform|get *forked?*" at={4} top={1090} size={92} />
    </Stage>
  );
};


const PLUGINS = [
  { name: "AWS", x: 110, y: 400, from: [-500, -200] },
  { name: "Azure", x: 760, y: 400, from: [500, -200] },
  { name: "Google Cloud", x: 40, y: 640, from: [-600, 0] },
  { name: "GitHub", x: 790, y: 640, from: [600, 0] },
  { name: "Cloudflare", x: 405, y: 880, from: [700, 0] },
];
const PLUG_W: Record<string, number> = { AWS: 170, Azure: 200, "Google Cloud": 280, GitHub: 210, Cloudflare: 270 };
const Providers: React.FC = () => {
  const f = useCurrentFrame();
  const CORE = { x: 540, y: 680 };
  return (
    <Stage>
      <svg width={1080} height={1100} style={{ position: "absolute", inset: 0 }}>
        {PLUGINS.map((p, i) => {
          const land = 12 + i * 5;
          const lit = interpolate(f, [land + 8, land + 16], [0, 1], CL);
          const px = p.x + PLUG_W[p.name] / 2;
          const py = p.y + 42;
          return (
            <line
              key={p.name}
              x1={CORE.x}
              y1={CORE.y}
              x2={CORE.x + (px - CORE.x) * lit}
              y2={CORE.y + (py - CORE.y) * lit}
              stroke={T.lilac}
              strokeWidth={5}
              strokeDasharray="10 10"
              strokeDashoffset={-f * 2}
            />
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          left: CORE.x - 190,
          top: CORE.y - 75,
          width: 380,
          height: 150,
          borderRadius: 30,
          backgroundColor: T.cream,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          boxShadow: `0 0 ${40 + 20 * Math.sin(f / 5)}px rgba(184,166,254,0.45)`,
          scale: String(pop(f, 0, 12)),
        }}
      >
        <svg width={74} height={74} viewBox="0 0 24 24" role="img" aria-label="Terraform logo">
          {TF_BLOCKS.map((d) => (
            <path key={d} d={d} fill={T.terraform} />
          ))}
        </svg>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 42, lineHeight: 1.02, color: T.ink }}>
          Terraform
          <br />
          Core
        </div>
      </div>
      {PLUGINS.map((p, i) => {
        const land = 12 + i * 5;
        const t = interpolate(f, [land - 10, land], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
        const click = interpolate(f, [land, land + 3, land + 8], [1, 1.12, 1], CL);
        return (
          <div
            key={p.name}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: PLUG_W[p.name],
              height: 84,
              borderRadius: 20,
              backgroundColor: T.navyCard,
              border: `3px solid ${T.lilac}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: 36,
              color: T.cream,
              translate: `${p.from[0] * (1 - t)}px ${p.from[1] * (1 - t)}px`,
              scale: String(click),
              opacity: t,
            }}
          >
            {p.name}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 640, top: 540, fontFamily: HAND, fontWeight: 600, fontSize: 48, color: T.lilac, rotate: "-5deg", opacity: fadeIn(f, 44, 6) }}>
        plug-ins
      </div>
      <Kinetic text="Terraform doesn't|know what *AWS* is." at={4} top={1080} size={88} />
    </Stage>
  );
};

const Policy: React.FC = () => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 16], [-760, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  const STAMP = 38;
  const stamp = interpolate(f, [STAMP, STAMP + 6], [2.2, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  const shake = f >= STAMP + 6 && f < STAMP + 12 ? Math.sin(f * 10) * 8 : 0;
  return (
    <Stage glow={`rgba(255, 92, 108, ${0.25 * fadeIn(f, STAMP + 6, 6)})`}>
      <div
        style={{
          position: "absolute",
          left: 200,
          top: 300,
          padding: "14px 26px",
          borderRadius: 18,
          border: `3px solid ${T.lilac}`,
          backgroundColor: T.navyCard,
          fontFamily: MONO,
          fontSize: 30,
          color: T.cream,
          scale: String(pop(f, 6, 12)),
        }}
      >
        policy: <span style={{ color: T.lilac }}>no public storage</span>
      </div>
      <div style={{ position: "absolute", inset: 0, translate: `${slide + shake}px 0px` }}>
        <div
          style={{
            position: "absolute",
            left: 160,
            top: 440,
            width: 760,
            height: 420,
            borderRadius: 26,
            backgroundColor: T.paper,
            boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
            padding: "34px 42px",
            boxSizing: "border-box",
            fontFamily: MONO,
            fontSize: 34,
            lineHeight: 1.7,
            color: T.ink,
          }}
        >
          <div style={{ color: "#8A8598", fontSize: 28 }}>terraform plan</div>
          <div>
            <span style={{ color: T.green, fontWeight: 700 }}>+</span> storage bucket &quot;uploads&quot;
          </div>
          <div style={{ paddingLeft: 40 }}>
            public = <span style={{ color: T.red, fontWeight: 700 }}>true</span>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 330,
            top: 620,
            padding: "10px 40px 14px",
            border: `10px solid ${RED}`,
            borderRadius: 22,
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 110,
            letterSpacing: 4,
            color: RED,
            backgroundColor: "rgba(255, 92, 108, 0.08)",
            rotate: "-9deg",
            scale: String(stamp),
            opacity: f >= STAMP ? 1 : 0,
          }}
        >
          BLOCKED
        </div>
      </div>
      <Kinetic text="Block bad|infrastructure|before it *exists.*" at={4} top={1040} size={92} />
    </Stage>
  );
};

// ---------- 3 · montage ----------
const WORDS = ["state", "providers", "the graph", "plan", "modules", "environments", "drift", "secrets", "policy as code", "CI/CD"];
const WORD_LEN = 18;
const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.min(WORDS.length - 1, Math.floor(f / WORD_LEN));
  const t = f - i * WORD_LEN;
  return (
    <Stage glow={i % 2 === 0 ? "rgba(132, 79, 186, 0.4)" : "rgba(105, 68, 223, 0.3)"}>
      <div
        style={{
          position: "absolute",
          top: 780,
          width: "100%",
          textAlign: "center",
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: WORDS[i].length > 10 ? 120 : 150,
          letterSpacing: -4,
          color: i % 2 === 0 ? T.cream : T.lilac,
          scale: String(interpolate(t, [0, 6], [1.35, 1], { ...CL, easing: EASE_OUT })),
          filter: `blur(${interpolate(t, [0, 4], [6, 0], CL)}px)`,
        }}
      >
        {WORDS[i]}
      </div>
      <div style={{ position: "absolute", top: 1010, width: "100%", textAlign: "center", fontFamily: MONO, fontSize: 30, color: DIM, letterSpacing: 4 }}>
        {String(i + 1).padStart(2, "0")} / {WORDS.length}
      </div>
    </Stage>
  );
};

// ---------- 4 · code becomes infrastructure ----------
const CODE = [
  ['"aws_vpc" "main"', "vpc"],
  ['"aws_subnet" "app"', "subnet"],
  ['"aws_instance" "web"', "web"],
  ['"aws_db_instance" "db"', "db"],
];
const LINE_AT = [40, 60, 80, 100];
const drop = (f: number, at: number): React.CSSProperties => ({
  translate: `0px ${interpolate(f, [at, at + 12], [-240, 0], { ...CL, easing: Easing.in(Easing.quad) })}px`,
  opacity: fadeIn(f, at, 4),
});
const Iso: React.FC<{ cx: number; cy: number; w: number; h: number; depth: number; top: string; left: string; right: string }> = ({
  cx,
  cy,
  w,
  h,
  depth,
  top,
  left,
  right,
}) => (
  <g>
    <polygon points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + depth} ${cx - w},${cy + depth}`} fill={left} />
    <polygon points={`${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + depth} ${cx + w},${cy + depth}`} fill={right} />
    <polygon points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`} fill={top} />
  </g>
);
const Build: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Kinetic text="It starts with a few|lines of *code.*" at={4} top={210} size={76} />
      <Term title="main.tf" left={80} top={430} width={920} height={300} size={29}>
        {CODE.map(([l], i) => (
          <div
            key={l}
            style={{
              opacity: fadeIn(f, LINE_AT[i] - 14, 6),
              backgroundColor: `rgba(184,166,254,${0.2 * interpolate(f, [LINE_AT[i], LINE_AT[i] + 4, LINE_AT[i] + 16], [0, 1, 0], CL)})`,
              borderRadius: 6,
            }}
          >
            <span style={{ color: T.lilac }}>resource </span>
            <span style={{ color: "#9FE3C4" }}>{l}</span>
            <span style={{ color: DIM }}>{" { … }"}</span>
          </div>
        ))}
      </Term>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <g style={drop(f, LINE_AT[0])}>
          <Iso cx={540} cy={1080} w={400} h={200} depth={34} top="#2E2A5C" left="#221F45" right="#1A1838" />
        </g>
        <g style={drop(f, LINE_AT[1])}>
          <Iso cx={540} cy={1050} w={270} h={135} depth={24} top="#4A3F94" left="#3A3176" right="#30285F" />
        </g>
        <g style={drop(f, LINE_AT[2])}>
          <Iso cx={440} cy={970} w={80} h={40} depth={110} top="#B8A6FE" left="#7F66D6" right="#6A52BE" />
        </g>
        <g style={drop(f, LINE_AT[3])}>
          <ellipse cx={655} cy={1040} rx={65} ry={22} fill="#6B3D9B" />
          <rect x={590} y={930} width={130} height={110} fill="#7A47AE" />
          <ellipse cx={655} cy={930} rx={65} ry={22} fill="#A57BD6" />
        </g>
      </svg>
      {[
        { label: "vpc", x: 170, y: 1150, at: LINE_AT[0] },
        { label: "subnet", x: 760, y: 1110, at: LINE_AT[1] },
        { label: "web", x: 410, y: 820, at: LINE_AT[2] },
        { label: "db", x: 630, y: 840, at: LINE_AT[3] },
      ].map((l) => (
        <div key={l.label} style={{ position: "absolute", left: l.x, top: l.y, fontFamily: MONO, fontSize: 28, color: DIM, opacity: fadeIn(f, l.at + 12, 6) }}>
          {l.label}
        </div>
      ))}
      <Kinetic text="Terraform turns it into|*real* infrastructure." at={130} top={1330} size={76} />
    </Stage>
  );
};

// ---------- 5 · reveal ----------
const SLAM = [14, 21, 28, 35];
const TITLE_AT = 58;
const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const sweep = interpolate(f, [44, 70], [-12, 36], CL);
  const ts = interpolate(f, [TITLE_AT, TITLE_AT + 8], [1.45, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  const shake = (at: number) => (f >= at && f < at + 6 ? Math.sin(f * 11) * 8 : 0);
  return (
    <Stage glow={`rgba(132, 79, 186, ${interpolate(f, [14, 50], [0, 0.55], CL)})`}>
      <AbsoluteFill style={{ translate: `${shake(SLAM[0]) + shake(TITLE_AT)}px 0px` }}>
        <svg width={380} height={380} viewBox="0 0 24 24" style={{ position: "absolute", left: 350, top: 380 }} role="img" aria-label="Terraform logo">
          <defs>
            <linearGradient id="tf-sweep" gradientUnits="userSpaceOnUse" x1={sweep} y1={0} x2={sweep + 6} y2={6}>
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0} />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          {TF_BLOCKS.map((d, i) => (
            <g
              key={d}
              style={{
                scale: String(interpolate(f, [SLAM[i], SLAM[i] + 6], [2.6, 1], { ...CL, easing: Easing.in(Easing.cubic) })),
                opacity: f >= SLAM[i] ? 1 : 0,
                transformOrigin: "12px 12px",
                transformBox: "view-box",
              }}
            >
              <path d={d} fill={T.terraform} />
              <path d={d} fill="url(#tf-sweep)" />
            </g>
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            top: 860,
            width: "100%",
            textAlign: "center",
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 168,
            lineHeight: 0.95,
            letterSpacing: -7,
            color: T.cream,
            scale: String(ts),
            opacity: f >= TITLE_AT ? 1 : 0,
          }}
        >
          Terraform
          <br />
          Deep Dive
        </div>
        <div
          style={{
            position: "absolute",
            top: 1220,
            width: "100%",
            textAlign: "center",
            fontFamily: HAND,
            fontWeight: 600,
            fontSize: 76,
            color: T.lilac,
            opacity: fadeIn(f, 80, 8),
            translate: `0px ${interpolate(f, [80, 92], [20, 0], { ...CL, easing: EASE_OUT })}px`,
          }}
        >
          how Terraform really works
        </div>
      </AbsoluteFill>
    </Stage>
  );
};

const SPARKS = Array.from({ length: 26 }, (_, i) => ({
  x: random(`sx${i}`) * 1080,
  y: random(`sy${i}`) * 1920,
  size: 18 + random(`ss${i}`) * 46,
  speed: 1.2 + random(`sp${i}`) * 2.4,
  spin: (random(`sr${i}`) - 0.5) * 2,
  alpha: 0.12 + random(`sa${i}`) * 0.25,
  lilac: random(`sc${i}`) > 0.5,
}));
const DropWord: React.FC<{ word: string; at: number; top: number; size: number; color: string }> = ({ word, at, top, size, color }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        top,
        width: "100%",
        textAlign: "center",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: -8,
        lineHeight: 1,
        color,
      }}
    >
      {word.split("").map((ch, i) => {
        const s0 = at + i * 3;
        const t = interpolate(f, [s0, s0 + 12], [0, 1], { ...CL, easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(f, [s0, s0 + 4], [0, 1], CL),
              translate: `0px ${(1 - t) * -160}px`,
              rotate: `${(1 - t) * (random(`rot${word}${i}`) - 0.5) * 50}deg`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};
const SHINE_AT = 64;
const End: React.FC = () => {
  const f = useCurrentFrame();
  const float = f > 70 ? Math.sin((f - 70) / 11) * 6 : 0;
  const shine = interpolate(f, [SHINE_AT, SHINE_AT + 22], [130, -30], CL);
  const label = "TERRAFORM DEEP DIVE";
  return (
    <Stage glow={`rgba(132, 79, 186, ${0.35 + 0.12 * Math.sin(f / 9)})`}>
      {/* drifting shapes */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {SPARKS.map((p, i) => {
          const y = ((p.y - f * p.speed) % 2000 + 2000) % 2000 - 40;
          return (
            <rect
              key={i}
              x={p.x}
              y={y}
              width={p.size}
              height={p.size * 0.55}
              rx={3}
              fill={p.lilac ? T.lilac : T.terraform}
              opacity={p.alpha * fadeIn(f, 0, 20)}
              style={{ rotate: `${30 + f * p.spin}deg`, transformOrigin: `${p.x + p.size / 2}px ${y + p.size * 0.27}px` }}
            />
          );
        })}
      </svg>
      <svg
        width={140}
        height={140}
        viewBox="0 0 24 24"
        role="img"
        aria-label="Terraform logo"
        style={{
          position: "absolute",
          left: 470,
          top: 290,
          scale: String(pop(f, 0, 12)),
          filter: `drop-shadow(0 0 ${14 + 10 * Math.sin(f / 6)}px rgba(184,166,254,0.7))`,
        }}
      >
        {TF_BLOCKS.map((d) => (
          <path key={d} d={d} fill={T.terraform} />
        ))}
      </svg>
      <div style={{ position: "absolute", top: 480, width: "100%", textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 36, letterSpacing: 10, color: DIM }}>
        {typed(label, f, 6, 30)}
      </div>
      <div style={{ position: "absolute", inset: 0, translate: `0px ${float}px` }}>
        <DropWord word="Coming" at={16} top={600} size={210} color={T.cream} />
        <DropWord word="soon." at={36} top={820} size={210} color={T.lilac} />
        {/* light sweep across the words once they have landed */}
        {[
          { word: "Coming", top: 600 },
          { word: "soon.", top: 820 },
        ].map((w) => (
          <div
            key={w.word}
            style={{
              position: "absolute",
              top: w.top,
              width: "100%",
              textAlign: "center",
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: 210,
              letterSpacing: -8,
              lineHeight: 1,
              color: "transparent",
              backgroundImage: "linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.85) 50%, rgba(255,255,255,0) 60%)",
              backgroundSize: "250% 100%",
              backgroundPosition: `${shine}% 0%`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              opacity: f >= SHINE_AT && f <= SHINE_AT + 24 ? 1 : 0,
            }}
          >
            {w.word}
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            top: 1050,
            left: 540 - 230,
            width: 460 * interpolate(f, [56, 72], [0, 1], { ...CL, easing: EASE_OUT }),
            height: 14,
            borderRadius: 7,
            backgroundColor: T.lilac,
            boxShadow: "0 0 24px rgba(184,166,254,0.7)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 1100,
            width: "100%",
            textAlign: "center",
            fontFamily: HAND,
            fontWeight: 600,
            fontSize: 64,
            color: T.cream,
            clipPath: `inset(0 ${interpolate(f, [74, 104], [100, 0], CL)}% 0 0)`,
          }}
        >
          for engineers and non-engineers alike
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1440,
          left: 110,
          right: 110,
          textAlign: "center",
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1.45,
          color: "#7D7896",
          opacity: fadeIn(f, 30, 10),
        }}
      >
        Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp.
      </div>
    </Stage>
  );
};

// ---------- timeline ----------
const SCENES: [Beat, React.FC][] = [
  ["apply", Apply],
  ["field", Field],
  ["destroy", Destroy],
  ["lock", Lock],
  ["drift", Drift],
  ["secret", Secret],
  ["graph", Graph],
  ["providers", Providers],
  ["fork", Fork],
  ["policy", Policy],
  ["montage", Montage],
  ["build", Build],
  ["reveal", Reveal],
  ["end", End],
];
// Hard cuts that get a flash
const FLASH_AT = [B.destroy[0], B.lock[0], B.drift[0], B.secret[0], B.graph[0], B.providers[0], B.fork[0], B.policy[0], B.montage[0], B.build[0], B.end[0]];
const KICKS = [
  B.field[0],
  B.lock[0],
  B.drift[0],
  B.secret[0],
  B.graph[0],
  B.providers[0],
  B.fork[0],
  B.policy[0],
  ...WORDS.map((_, i) => B.montage[0] + i * WORD_LEN),
  ...LINE_AT.map((a) => B.build[0] + a + 12),
  ...SLAM.slice(1).map((s) => B.reveal[0] + s),
  B.end[0] + 16,
  B.end[0] + 36,
];

export const TerraformTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => (
  <PaletteContext.Provider value={TF_DARK}>
    <AbsoluteFill style={{ backgroundColor: "#0E0C1F" }}>
      {SCENES.map(([beat, Scene]) => (
        <Sequence key={beat} name={beat} from={B[beat][0]} durationInFrames={len(beat)}>
          <Scene />
        </Sequence>
      ))}
      <Sequence name="follow" from={B.follow[0]} durationInFrames={len("follow")}>
        <AbsoluteFill style={{ backgroundColor: T.navy }}>
          <FollowCard handle={handle} heading="FOLLOW FOR TERRAFORM DEEP DIVE" />
        </AbsoluteFill>
      </Sequence>
      {FLASH_AT.map((at) => (
        <Flash key={at} at={at} strength={at === B.end[0] ? 0.3 : 0.45} />
      ))}

      {/* sound: a music bed that drops out before the reveal, hits on the cuts */}
      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(f) =>
          interpolate(
            f,
            [0, 15, B.build[1] - 40, B.reveal[0] + 6, B.reveal[0] + 16, TF_TRAILER_FRAMES - 45, TF_TRAILER_FRAMES],
            [0, 0.34, 0.34, 0, 0.42, 0.42, 0],
            CL,
          )
        }
      />
      {KICKS.map((at) => (
        <Sfx key={`k${at}`} at={at} src="kick" volume={0.5} dur={18} />
      ))}
      <Sfx at={10} src="click" volume={0.35} dur={10} />
      <Sfx at={B.destroy[0] + 8} src="glitch" volume={0.3} dur={20} />
      <Sfx at={B.destroy[0] + 26} src="boom" volume={0.6} dur={48} />
      <Sfx at={B.lock[0] + 52} src="lock" volume={0.6} dur={20} />
      <Sfx at={B.lock[0] + 60} src="denied" volume={0.35} dur={20} />
      <Sfx at={B.drift[0] + 22} src="whoosh" volume={0.3} dur={25} />
      <Sfx at={B.secret[0] + 44} src="denied" volume={0.4} dur={20} />
      {STEP_AT.map((s) => (
        <Sfx key={`g${s}`} at={B.graph[0] + s} src="tick" volume={0.45} dur={10} />
      ))}
      {PLUGINS.map((_, i) => (
        <Sfx key={`p${i}`} at={B.providers[0] + 12 + i * 5} src="click" volume={0.4} dur={10} />
      ))}
      <Sfx at={B.fork[0] + 26} src="whoosh" volume={0.3} dur={25} />
      <Sfx at={B.policy[0] + 44} src="stamp" volume={0.55} dur={20} />
      <Sfx at={B.end[0] + SHINE_AT} src="whoosh" volume={0.25} dur={25} />
      <Sfx at={B.end[0] + 56} src="ding" volume={0.3} dur={40} />
      <Sfx at={B.build[1] - 90} src="riser" volume={0.6} dur={90} />
      <Sfx at={B.reveal[0] + SLAM[0]} src="boom" volume={0.55} dur={48} />
      <Sfx at={B.reveal[0] + TITLE_AT} src="boom" volume={0.55} dur={48} />
      <Sfx at={B.reveal[0] + TITLE_AT} src="stamp" volume={0.35} dur={20} />
    </AbsoluteFill>
  </PaletteContext.Provider>
);
