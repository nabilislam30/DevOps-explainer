import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { BRAND } from "../../brand";
import { Balloon, Boom, C, CaptionBox, HEAD, Key, MONO, PLEX, TerraformMark, camera, ease, popIn } from "./look";
import { DeskScene, Demolition, Panel, ScreenCloseUp, ScreenText, ShockFace } from "./comic";

// Draft: the Terraform series trailer in the blended look.
// Comic-strip hook (the incident) → page turn → 1980s manual page (the mechanism: reading a plan)
// → ink-dot wipe → comic-strip ending (the payoff) → end card. Facts and sources: docs/terraform-blend-draft.md

export const BL = {
  comic: [0, 240],
  turn: [206, 240],
  manual: [206, 530],
  dots: [505, 555],
  ending: [530, 650],
  end: [645, 735],
} as const;
export const TF_BLEND_FRAMES = BL.end[1];

// ---------------- 1. comic hook ----------------

const P1 = { x: 40, y: 200, w: 1000, h: 560 };
const P2 = { x: 40, y: 790, w: 490, h: 540 };
const P3 = { x: 550, y: 790, w: 490, h: 540 };
const P4 = { x: 40, y: 1360, w: 1000, h: 520 };
const AT = { p1: 0, p2: 74, p3: 102, p4: 132, crack: 146 };

const COMIC_CAM: Key[] = [
  [0, 540, 470, 1.18],
  [66, 540, 480, 1.06],
  [80, 285, 1060, 1.78],
  [98, 285, 1066, 1.7],
  [110, 795, 1060, 1.78],
  [128, 795, 1066, 1.7],
  [142, 540, 1600, 1.08],
  [176, 540, 1610, 1.02],
  [198, 540, 960, 1.0],
  [240, 540, 960, 1.0],
];

const Newsprint: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.paper }}>
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(rgba(21,22,26,0.07) 1.4px, transparent 1.6px)`,
        backgroundSize: "9px 9px",
      }}
    />
    {children}
  </AbsoluteFill>
);

const Masthead: React.FC<{ f: number; sub: string }> = ({ f, sub }) => (
  <div style={{ position: "absolute", left: 40, right: 40, top: 36, opacity: ease(f, 0, 8) }}>
    <div style={{ height: 6, background: C.ink }} />
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 }}>
      <div style={{ fontFamily: HEAD, fontSize: 104, lineHeight: 1, color: C.ink, letterSpacing: 2 }}>THE FRIDAY DEPLOY</div>
      <div style={{ fontFamily: HEAD, fontSize: 34, color: C.red, letterSpacing: 2 }}>{sub}</div>
    </div>
    <div style={{ height: 3, background: C.ink, marginTop: 6 }} />
  </div>
);

const ComicHook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <AbsoluteFill style={camera(f, COMIC_CAM)}>
        <div style={{ position: "absolute", width: 1080, height: 1920 }}>
          <Masthead f={f} sub="NO. 7" />
          <Panel {...P1} f={f} at={AT.p1} from="zoom">
            <DeskScene
              f={f}
              id="p1"
              mode="typing"
              screen={<ScreenText f={f} at={14} text={"$ terraform apply\n\nEnter a value: yes"} cols={18} color={C.termText} x={608} y={176} size={24} cps={0.9} />}
            />
          </Panel>
          <Panel {...P2} f={f} at={AT.p2} from="left">
            <ShockFace f={f} at={AT.p2 + 4} id="p2" />
          </Panel>
          <Panel {...P3} f={f} at={AT.p3} from="right">
            <ScreenCloseUp f={f} at={AT.p3 + 4} id="p3" />
          </Panel>
          <Panel {...P4} f={f} at={AT.p4} from="up">
            <Demolition f={f} at={AT.crack} id="p4" />
          </Panel>
          <CaptionBox f={f} at={4} x={60} y={214} w={330} lines={["Friday, 4:52 p.m."]} />
          <Balloon f={f} at={22} x={440} y={214} w={500} size={38} lines={["Just turning on encryption.", "Tiny change."]} tail={[-40, 96]} />
          <Balloon f={f} at={AT.p2 + 10} x={50} y={1208} w={480} size={35} lines={["Wait. Why is it", "destroying the database?!"]} tail={[236, -46]} shout />
          <Boom f={f} at={AT.crack + 14} x={90} y={1370} text="KRA-KOOM!" size={150} />
          <CaptionBox f={f} at={AT.crack + 30} x={70} y={1772} w={940} size={38} lines={["One changed line, and the production", "database was gone."]} />
        </div>
      </AbsoluteFill>
    </Newsprint>
  );
};

// ---------------- 2. the 1980s manual ----------------

type Seg = [string, string?, boolean?]; // text, colour, bold
const PLAN: Seg[][] = [
  [["$ ", C.termDim], ["terraform plan", C.termText, true]],
  [],
  [["Terraform will perform the following actions:", C.termText]],
  [],
  [["  # aws_db_instance.orders", C.termText, true], [" must be replaced", C.termText, true]],
  [["-", C.termRed, true], ["/", C.termText], ["+", C.termGreen, true], [' resource "aws_db_instance" "orders" {', C.termText]],
  [["      ~ storage_encrypted = false -> true ", C.termText], ["# forces replacement", C.termRed, true]],
  [["    }", C.termText]],
  [],
  [["Plan:", C.termText, true], [" 1 to add, 0 to change, 1 to destroy.", C.termText]],
];
const GUARD: Seg[][] = [
  [["$ ", C.termDim], ["terraform plan", C.termText, true]],
  [["╷", C.termRed]],
  [["│ ", C.termRed], ["Error: ", C.termRed, true], ["Instance cannot be destroyed", C.termText, true]],
  [["│", C.termRed]],
  [["│ ", C.termRed], ["Resource aws_db_instance.orders has", C.termText]],
  [["│ ", C.termRed], ["lifecycle.prevent_destroy set, but the plan", C.termText]],
  [["│ ", C.termRed], ["calls for this resource to be destroyed.", C.termText]],
  [["╵", C.termRed]],
];

const TERM_SIZE = 23;
const TERM_LH = 38;

const Terminal: React.FC<{ f: number; at: number; lines: Seg[][]; x: number; y: number; w: number; per?: number; highlight?: { line: number; at: number }[] }> = ({
  f,
  at,
  lines,
  x,
  y,
  w,
  per = 5,
  highlight = [],
}) => {
  const h = lines.length * TERM_LH + 76;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w }}>
      {/* beige monitor bezel */}
      <div
        style={{
          padding: 26,
          background: `linear-gradient(180deg, ${C.beige}, #CFC6B4)`,
          borderRadius: 30,
          border: `4px solid ${C.navy}`,
          boxShadow: `0 10px 0 ${C.beigeDark}, 0 14px 0 ${C.navy}`,
        }}
      >
        <div
          style={{
            position: "relative",
            height: h,
            background: C.term,
            borderRadius: 20,
            padding: "26px 22px",
            overflow: "hidden",
            boxShadow: "inset 0 0 50px rgba(0,0,0,0.6)",
          }}
        >
          {highlight.map(({ line, at: hat }) => (
            <div
              key={line}
              style={{
                position: "absolute",
                left: 10,
                top: 26 + line * TERM_LH - 3,
                height: TERM_LH,
                width: `${ease(f, hat, hat + 12) * 97}%`,
                background: "rgba(242,105,92,0.20)",
                borderLeft: `5px solid ${C.termRed}`,
              }}
            />
          ))}
          {lines.map((segs, i) => {
            const la = i === 0 ? at : at + 16 + i * per;
            const first = i === 0;
            const full = segs.map((s) => s[0]).join("");
            const typed = first ? Math.floor(Math.max(0, f - la) * 1.1) : f >= la ? full.length : 0;
            let used = 0;
            return (
              <div
                key={i}
                style={{ position: "relative", height: TERM_LH, fontFamily: MONO, fontSize: TERM_SIZE, lineHeight: `${TERM_LH}px`, whiteSpace: "pre" }}
              >
                {segs.map(([t, col, b], j) => {
                  const take = Math.max(0, Math.min(t.length, typed - used));
                  used += t.length;
                  return (
                    <span key={j} style={{ color: col, fontWeight: b ? 700 : 500 }}>
                      {t.slice(0, take)}
                    </span>
                  );
                })}
                {first && typed < full.length && Math.floor(f / 7) % 2 === 0 ? <span style={{ color: C.termText }}>█</span> : null}
              </div>
            );
          })}
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 2px, transparent 2px 4px)" }} />
        </div>
      </div>
    </div>
  );
};

const Num: React.FC<{ n: number; f: number; at: number; style?: React.CSSProperties }> = ({ n, f, at, style }) => (
  <div
    style={{
      width: 46,
      height: 46,
      borderRadius: 23,
      background: C.red,
      color: C.white,
      fontFamily: PLEX,
      fontWeight: 700,
      fontSize: 28,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transform: `scale(${popIn(f, at, 10)})`,
      flexShrink: 0,
      ...style,
    }}
  >
    {n}
  </div>
);

const M = { term: 640, legend: 452, notes: 1330, guard: 1840 };
const LINE_Y = (line: number) => M.term + 30 + 26 + 26 + line * TERM_LH + TERM_LH / 2;
const MAN = { type: 30, call1: 112, call2: 150, call3: 190, scroll: 226, listing: 238, error: 262 };
const MANUAL_CAM: Key[] = [
  [0, 540, 960, 1.0],
  [26, 540, 900, 1.0],
  [96, 540, 900, 1.06],
  [118, 540, LINE_Y(5), 1.13],
  [140, 540, LINE_Y(6), 1.15],
  [168, 540, LINE_Y(7), 1.12],
  [186, 540, 1340, 1.0],
  [214, 540, 1370, 1.0],
  [236, 540, 2210, 1.0],
  [330, 540, 2230, 1.04],
];

const Note: React.FC<{ n: number; f: number; at: number; code: string; text: string }> = ({ n, f, at, code, text }) => (
  <div style={{ display: "flex", alignItems: "flex-start", gap: 26, opacity: ease(f, at, at + 8), transform: `translateX(${(1 - ease(f, at, at + 12)) * 40}px)` }}>
    <Num n={n} f={f} at={at} />
    <div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: C.red }}>{code}</div>
      <div style={{ fontFamily: PLEX, fontSize: 36, color: C.navy, lineHeight: 1.3 }}>{text}</div>
    </div>
  </div>
);

const ManualPage: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F3F0E8" }}>
      <AbsoluteFill style={camera(f, MANUAL_CAM)}>
        <div
          style={{
            position: "absolute",
            width: 1080,
            height: 2700,
            background: "#F3F0E8",
            backgroundImage: `linear-gradient(${C.grid} 1px, transparent 1px), linear-gradient(90deg, ${C.grid} 1px, transparent 1px), linear-gradient(rgba(28,47,79,0.18) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(28,47,79,0.18) 1.5px, transparent 1.5px)`,
            backgroundSize: "30px 30px, 30px 30px, 150px 150px, 150px 150px",
          }}
        >
          {/* running head */}
          <div style={{ position: "absolute", left: 60, right: 60, top: 60, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 24, color: C.navy, letterSpacing: 3 }}>
            <span>TERRAFORM OPERATOR'S GUIDE</span>
            <span>7-3</span>
          </div>
          <div style={{ position: "absolute", left: 60, right: 60, top: 100, height: 2, background: C.navy }} />
          <div style={{ position: "absolute", left: 60, top: 136, fontFamily: PLEX, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: C.red, opacity: ease(f, 6, 14) }}>
            SECTION 7
          </div>
          <div style={{ position: "absolute", left: 56, top: 172, fontFamily: PLEX, fontWeight: 700, fontSize: 104, letterSpacing: -2, color: C.navy, clipPath: `inset(0 ${(1 - ease(f, 8, 26)) * 100}% 0 0)` }}>
            Reading the plan
          </div>
          <div style={{ position: "absolute", left: 60, top: 316, height: 12, width: 960 * ease(f, 12, 30), background: C.navy }} />
          <div style={{ position: "absolute", left: 60, top: 336, height: 5, width: 960 * ease(f, 16, 34), background: C.red }} />
          <div style={{ position: "absolute", left: 60, right: 60, top: 372, fontFamily: PLEX, fontSize: 36, lineHeight: 1.35, color: C.navy, opacity: ease(f, 18, 28) }}>
            Terraform prints a plan before it changes anything.
          </div>
          {/* symbol legend */}
          <div style={{ position: "absolute", left: 60, right: 60, top: M.legend + 2, display: "flex", gap: 16 }}>
            {[
              ["+", "create", C.green],
              ["~", "update in place", C.navy],
              ["-", "destroy", C.red],
              ["-/+", "replace", C.red],
            ].map(([sym, word, col], i) => (
              <div
                key={word}
                style={{
                  flex: 1,
                  border: `3px solid ${C.navy}`,
                  background: "#FBF9F4",
                  padding: "14px 10px 12px",
                  textAlign: "center",
                  transform: `translateY(${(1 - ease(f, 20 + i * 4, 32 + i * 4)) * 30}px)`,
                  opacity: ease(f, 20 + i * 4, 30 + i * 4),
                  boxShadow: i === 3 && f > MAN.call1 ? `0 0 0 6px ${C.red}` : "none",
                }}
              >
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: col, lineHeight: 1.1 }}>{sym}</div>
                <div style={{ fontFamily: PLEX, fontWeight: 600, fontSize: 26, color: C.navy }}>{word}</div>
              </div>
            ))}
          </div>
          <Terminal f={f} at={MAN.type} lines={PLAN} x={40} y={M.term} w={1000} per={6} highlight={[{ line: 6, at: MAN.call2 }, { line: 9, at: MAN.call3 }]} />
          {/* callout markers on the figure */}
          <Num n={1} f={f} at={MAN.call1} style={{ position: "absolute", left: 0, top: LINE_Y(5) - 23 }} />
          <Num n={2} f={f} at={MAN.call2} style={{ position: "absolute", left: 0, top: LINE_Y(6) - 23 }} />
          <Num n={3} f={f} at={MAN.call3} style={{ position: "absolute", left: 0, top: LINE_Y(9) - 23 }} />
          <div style={{ position: "absolute", left: 60, top: M.term + 620, fontFamily: PLEX, fontSize: 26, color: C.navy, opacity: ease(f, 80, 90) }}>
            <b>Fig. 7.1</b> Plan output, trimmed.
          </div>
          <div style={{ position: "absolute", left: 60, right: 60, top: M.notes, display: "flex", flexDirection: "column", gap: 42 }}>
            <Note n={1} f={f} at={MAN.call1 + 6} code="-/+" text="Destroy it, then create a new one." />
            <Note n={2} f={f} at={MAN.call2 + 6} code="# forces replacement" text="This field can't change in place." />
            <Note n={3} f={f} at={MAN.call3 + 6} code="1 to destroy" text="Read this line before you apply." />
          </div>
          {/* 7.2 the guard rail */}
          <div style={{ position: "absolute", left: 60, right: 60, top: M.guard, height: 2, background: C.navy }} />
          <div style={{ position: "absolute", left: 60, top: M.guard + 30, fontFamily: PLEX, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: C.red }}>SECTION 7.2</div>
          <div style={{ position: "absolute", left: 56, top: M.guard + 66, fontFamily: PLEX, fontWeight: 700, fontSize: 72, letterSpacing: -1, color: C.navy }}>The guard rail</div>
          <div
            style={{
              position: "absolute",
              left: 60,
              right: 60,
              top: M.guard + 180,
              padding: "22px 30px",
              border: `3px dashed ${C.navy}`,
              background: "#FBF9F4",
              fontFamily: MONO,
              fontSize: 34,
              lineHeight: 1.35,
              color: C.navy,
              whiteSpace: "pre",
              opacity: ease(f, MAN.listing, MAN.listing + 8),
            }}
          >
            {'resource "aws_db_instance" "orders" {\n  lifecycle {\n    '}
            <span style={{ background: "rgba(200,56,43,0.16)", color: C.red, fontWeight: 700 }}>prevent_destroy = true</span>
            {"\n  }\n}"}
          </div>
          <Terminal f={f} at={MAN.error} lines={GUARD} x={40} y={M.guard + 480} w={1000} per={3} />
          <div style={{ position: "absolute", left: 60, top: M.guard + 1000, fontFamily: PLEX, fontSize: 26, color: C.navy, opacity: ease(f, MAN.error + 20, MAN.error + 30) }}>
            <b>Fig. 7.2</b> The plan stops before anything is destroyed.
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- transitions ----------------

// Page turn: the comic page swings away around its left edge, revealing the manual underneath
const PageTurn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, BL.turn, [0, 1], { ...CL, easing: (x) => x * x * (3 - 2 * x) });
  return (
    <AbsoluteFill style={{ perspective: 2600, perspectiveOrigin: "0% 50%" }}>
      <AbsoluteFill
        style={{
          transformOrigin: "0% 50%",
          transform: `rotateY(${-t * 105}deg)`,
          opacity: t > 0.97 ? 0 : 1,
          boxShadow: `${20 + t * 60}px 0 ${40 + t * 80}px rgba(0,0,0,${0.15 + t * 0.35})`,
        }}
      >
        {children}
        <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(0,0,0,0) 30%, rgba(0,0,0,${t * 0.45}))` }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Ink-dot wipe: halftone dots swell from the centre until the frame is ink, then shrink away
const DotWipe: React.FC = () => {
  const f = useCurrentFrame();
  const [a, b] = BL.dots;
  const mid = (a + b) / 2;
  const cell = 64;
  const cols = Math.ceil(1080 / cell) + 1;
  const rows = Math.ceil(1920 / cell) + 1;
  const dots: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cell + (r % 2) * (cell / 2);
      const y = r * cell;
      const d = Math.hypot(x - 540, y - 960) / 1100; // 0 centre .. 1 corners
      const grow = interpolate(f, [a + d * 14, mid + d * 4], [0, 1], CL);
      const shrink = interpolate(f, [mid + 2 + d * 10, b], [0, 1], CL);
      const rr = cell * 0.78 * grow * (1 - shrink);
      if (rr > 0.5) dots.push(<circle key={`${r}-${c}`} cx={x} cy={y} r={rr} />);
    }
  }
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g fill={C.ink}>{dots}</g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------------- 3. comic ending ----------------

const E1 = { x: 40, y: 560, w: 1000, h: 560 };
const E2 = { x: 40, y: 1150, w: 490, h: 540 };
const E3 = { x: 550, y: 1150, w: 490, h: 540 };
const END_CAM: Key[] = [
  [0, 540, 840, 1.22],
  [44, 540, 860, 1.12],
  [70, 540, 950, 1.0],
  [120, 540, 940, 1.03],
];

const ComicEnding: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <AbsoluteFill style={camera(f, END_CAM)}>
        <div style={{ position: "absolute", width: 1080, height: 1920 }}>
          <Masthead f={f + 20} sub="NO. 8" />
          <Panel {...E1} f={f} at={0} from="zoom">
            <DeskScene
              f={f}
              id="e1"
              mode="reading"
              screen={<ScreenText f={f} at={4} text={"Error: Instance\ncannot be\ndestroyed"} cols={18} color={C.termRed} x={608} y={176} size={24} cps={3} cursor={false} />}
            />
          </Panel>
          <CaptionBox f={f} at={4} x={60} y={224} w={360} lines={["Monday, 9:10 a.m."]} />
          <Balloon f={f} at={14} x={220} y={330} w={600} size={40} lines={["Plan says one to destroy.", "Not today."]} tail={[150, 300]} />
          <Panel {...E2} f={f} at={52} from="left">
            <ScreenCloseUp f={f} at={56} id="e2" text={"Plan:\n1 to add,\n0 to change,\n1 to destroy."} color={C.termText} />
          </Panel>
          <Panel {...E3} f={f} at={62} from="right">
            <Demolition f={f} at={9999} id="e3" />
          </Panel>
          <CaptionBox f={f} at={74} x={60} y={1720} w={960} size={52} bg={C.white} lines={["Read the plan before you apply."]} />
        </div>
      </AbsoluteFill>
    </Newsprint>
  );
};

// ---------------- end card ----------------

export const EndCard: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: "#F3F0E8",
        backgroundImage: `linear-gradient(${C.grid} 1px, transparent 1px), linear-gradient(90deg, ${C.grid} 1px, transparent 1px)`,
        backgroundSize: "30px 30px",
        opacity: ease(f, 0, 8),
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          top: 380,
          padding: "70px 50px 60px",
          background: C.white,
          border: `8px solid ${C.ink}`,
          boxShadow: `14px 14px 0 ${C.ink}`,
          textAlign: "center",
          transform: `scale(${0.9 + 0.1 * ease(f, 0, 16)}) rotate(${(1 - ease(f, 0, 16)) * -2}deg)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "center" }}>
          <TerraformMark size={170} f={f} at={6} />
        </div>
        <div style={{ fontFamily: HEAD, fontSize: 150, lineHeight: 1.02, color: C.navy, marginTop: 30, letterSpacing: 3 }}>TERRAFORM</div>
        <div style={{ fontFamily: HEAD, fontSize: 150, lineHeight: 1.02, color: C.red, letterSpacing: 3 }}>DEEP DIVE</div>
        <div style={{ height: 10, background: C.navy, margin: "26px 40px 0", width: `${ease(f, 12, 30) * 100}%` }} />
        <div style={{ height: 4, background: C.red, margin: "8px 40px 0", width: `${ease(f, 16, 34) * 100}%` }} />
        <div style={{ fontFamily: PLEX, fontWeight: 600, fontSize: 46, color: C.navy, marginTop: 34, opacity: ease(f, 20, 30) }}>16 clips. Four seasons.</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1430,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${popIn(f, 30, 12)})`,
        }}
      >
        <div style={{ padding: "16px 40px 20px", background: C.caption, border: `5px solid ${C.ink}`, boxShadow: `6px 6px 0 ${C.ink}`, fontFamily: PLEX, fontWeight: 700, fontSize: 52, color: C.ink }}>
          Follow @{handle}
        </div>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, bottom: 110, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.4, color: C.navy, opacity: 0.85 }}>
        Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp.
      </div>
    </AbsoluteFill>
  );
};

// ---------------- timeline ----------------

export const TerraformBlend: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: C.paper }}>
    <Sequence name="manual" from={BL.manual[0]} durationInFrames={BL.manual[1] - BL.manual[0]}>
      <ManualPage />
    </Sequence>
    <Sequence name="comic hook" from={BL.comic[0]} durationInFrames={BL.comic[1] - BL.comic[0]}>
      <PageTurn>
        <ComicHook />
      </PageTurn>
    </Sequence>
    <Sequence name="comic ending" from={BL.ending[0]} durationInFrames={BL.ending[1] - BL.ending[0]}>
      <ComicEnding />
    </Sequence>
    <Sequence name="end card" from={BL.end[0]} durationInFrames={BL.end[1] - BL.end[0]}>
      <EndCard handle={handle} />
    </Sequence>
    <DotWipe />

    <Audio
      name="Music bed"
      src={staticFile("audio/music.wav")}
      volume={(fr) => interpolate(fr, [0, 12, TF_BLEND_FRAMES - 40, TF_BLEND_FRAMES], [0, 0.3, 0.3, 0], CL)}
    />
    {[16, 24, 31, 38, 46].map((a) => (
      <Sfx key={`t${a}`} at={a} src="click" volume={0.3} dur={8} />
    ))}
    <Sfx at={AT.p2} src="whoosh" volume={0.35} dur={25} />
    <Sfx at={AT.p3} src="glitch" volume={0.3} dur={20} />
    <Sfx at={AT.p4} src="whoosh" volume={0.3} dur={25} />
    <Sfx at={AT.crack} src="tick" volume={0.4} dur={10} />
    <Sfx at={AT.crack + 13} src="boom" volume={0.65} dur={48} />
    <Sfx at={BL.turn[0]} src="whoosh" volume={0.4} dur={25} />
    {[0, 2, 4, 5, 6, 9].map((i) => (
      <Sfx key={`l${i}`} at={BL.manual[0] + MAN.type + 14 + i * 6} src="tick" volume={0.25} dur={8} />
    ))}
    <Sfx at={BL.manual[0] + MAN.call1} src="click" volume={0.45} dur={10} />
    <Sfx at={BL.manual[0] + MAN.call2} src="click" volume={0.45} dur={10} />
    <Sfx at={BL.manual[0] + MAN.call3} src="click" volume={0.45} dur={10} />
    <Sfx at={BL.manual[0] + MAN.error + 6} src="denied" volume={0.4} dur={20} />
    <Sfx at={BL.dots[0] + 4} src="whoosh" volume={0.35} dur={25} />
    <Sfx at={BL.ending[0] + 14} src="click" volume={0.35} dur={10} />
    <Sfx at={BL.ending[0] + 74} src="stamp" volume={0.45} dur={20} />
    <Sfx at={BL.end[0] + 6} src="kick" volume={0.45} dur={18} />
    <Sfx at={BL.end[0] + 30} src="ding" volume={0.3} dur={40} />
  </AbsoluteFill>
);
