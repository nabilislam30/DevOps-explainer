import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BACK, CL } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { BRAND } from "../../brand";
import { Boom, C, HEAD as HEAD_FONT, LETTER, MONO, SFX, TerraformMark, ease, popIn } from "./look";
import { Beat, DISCLAIMER, HEAD, Line, OUT, OVERLAP, PROVIDERS, TB, TOPICS, TOPIC_LEN, TRAILER_FRAMES, Tone } from "./trailerData";

// The Terraform trailer as a 1950s newspaper comic strip. Hero panels are the chosen style frame
// (styles7/style5.jpg, cut into public/tf-blend/); every other panel is built from print elements:
// ink borders, Ben-Day dots, speed lines, teleprinter printouts, hand-lettered caption boxes.

const NEWS = "#EDE4D3";
const PAPER = "#F7F1E3";
const tone = (t?: Tone) => (t === "red" ? C.red : t === "green" ? "#2E7D4F" : t === "dim" ? "#6C675E" : C.ink);
const shake = (f: number, at: number, amp = 12, d = 14) => (f > at && f < at + d ? Math.sin((f - at) * 2.7) * amp * (1 - (f - at) / d) : 0);

const Newsprint: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: NEWS }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(21,22,26,0.07) 1.4px, transparent 1.6px)", backgroundSize: "9px 9px" }} />
    {children}
  </AbsoluteFill>
);

// Panel that slams in: ink border, coloured Ben-Day backdrop, optional speed lines
const Panel: React.FC<{
  top?: number;
  height?: number;
  bg?: string;
  dots?: string;
  lines?: boolean;
  children?: React.ReactNode;
}> = ({ top = 330, height = 1300, bg = C.blueLight, dots = "rgba(21,22,26,0.22)", lines, children }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 9], [1.14, 1], { ...CL, easing: BACK });
  const r = interpolate(f, [0, 9], [-2.2, 0], CL);
  return (
    <div
      style={{
        position: "absolute",
        left: 36,
        top,
        width: 1008,
        height,
        border: `10px solid ${C.ink}`,
        background: bg,
        overflow: "hidden",
        transform: `scale(${s}) rotate(${r}deg) translateX(${shake(f, 8, 8)}px)`,
        boxShadow: "12px 12px 0 rgba(21,22,26,0.35)",
      }}
    >
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${dots} 3.2px, transparent 3.6px)`, backgroundSize: "14px 14px" }} />
      {lines && <SpeedLines />}
      {children}
    </div>
  );
};

const SpeedLines: React.FC<{ color?: string }> = ({ color = "rgba(247,241,227,0.55)" }) => {
  const f = useCurrentFrame();
  const n = 30;
  return (
    <svg width={1008} height={1400} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + f * 0.004;
        const r1 = 300 + random(`s${i}`) * 140;
        const cx = 504;
        const cy = 640;
        return (
          <path
            key={i}
            d={`M${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1} L${cx + Math.cos(a - 0.04) * 1300},${cy + Math.sin(a - 0.04) * 1300} L${cx + Math.cos(a + 0.04) * 1300},${cy + Math.sin(a + 0.04) * 1300} Z`}
            fill={color}
          />
        );
      })}
    </svg>
  );
};

// Hand-lettered narration box at the top of the page
const Caption: React.FC<{ lines: string[]; at?: number; top?: number; size?: number }> = ({ lines, at = 3, top = 70, size = 66 }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 10);
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top,
        padding: "18px 30px 22px",
        background: PAPER,
        border: `7px solid ${C.ink}`,
        boxShadow: `9px 9px 0 ${C.ink}`,
        fontFamily: LETTER,
        fontSize: size,
        lineHeight: 1.05,
        color: C.ink,
        textTransform: "uppercase",
        letterSpacing: 1.5,
        clipPath: `inset(0 ${(1 - p) * 100}% -30px 0)`,
      }}
    >
      {lines.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  );
};

// Teleprinter printout: tractor-feed holes, faint bars, type printed line by line
const Printout: React.FC<{
  lines: Line[];
  at?: number;
  per?: number;
  x?: number;
  y?: number;
  w?: number;
  size?: number;
  rot?: number;
  label?: string;
  hi?: number; // line to circle in red
  hiAt?: number;
}> = ({ lines, at = 6, per = 6, x = 60, y = 200, w = 890, size = 30, rot = -1.5, label, hi, hiAt = 999 }) => {
  const f = useCurrentFrame();
  const lh = size * 1.5;
  const h = lines.length * lh + 80;
  const rise = interpolate(f, [at - 6, at + 6], [60, 0], CL);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + rise,
        width: w,
        height: h,
        transform: `rotate(${rot}deg)`,
        background: `repeating-linear-gradient(180deg, ${PAPER} 0 ${lh * 2}px, #E6EDF2 ${lh * 2}px ${lh * 4}px)`,
        border: `5px solid ${C.ink}`,
        boxShadow: `10px 10px 0 ${C.ink}`,
        padding: "40px 58px",
        boxSizing: "border-box",
        opacity: ease(f, at - 6, at),
      }}
    >
      {[0, 1].map((side) => (
        <div key={side} style={{ position: "absolute", top: 0, bottom: 0, [side ? "right" : "left"]: 10, width: 26, backgroundImage: `radial-gradient(${NEWS} 7px, ${C.ink} 7.5px, transparent 9px)`, backgroundSize: "26px 40px" }} />
      ))}
      {label && (
        <div style={{ position: "absolute", top: -34, left: 30, padding: "2px 16px", background: C.ink, color: PAPER, fontFamily: LETTER, fontSize: 30, letterSpacing: 2, textTransform: "uppercase" }}>{label}</div>
      )}
      {lines.map((segs, i) => {
        const la = at + i * per;
        const full = segs.map((s) => s[0]).join("");
        const typed = i === 0 ? Math.floor(Math.max(0, f - la) * 1.4) : f >= la ? full.length : 0;
        let used = 0;
        const circled = hi === i && f >= hiAt;
        return (
          <div key={i} style={{ position: "relative", height: lh, fontFamily: MONO, fontSize: size, lineHeight: `${lh}px`, whiteSpace: "pre", color: C.ink }}>
            {segs.map(([t, tn], j) => {
              const take = Math.max(0, Math.min(t.length, typed - used));
              used += t.length;
              return (
                <span key={j} style={{ color: tone(tn), fontWeight: tn === "bold" || tn === "red" ? 700 : 500 }}>
                  {t.slice(0, take)}
                </span>
              );
            })}
            {circled && (
              <svg style={{ position: "absolute", left: -24, top: -10, overflow: "visible" }} width={full.length * size * 0.6 + 48} height={lh + 20}>
                <ellipse
                  cx={(full.length * size * 0.6 + 48) / 2}
                  cy={(lh + 20) / 2}
                  rx={(full.length * size * 0.6 + 40) / 2}
                  ry={(lh + 10) / 2}
                  fill="none"
                  stroke={C.red}
                  strokeWidth={6}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - ease(f, hiAt, hiAt + 10)}
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
};

// A comic panel from the style frame, panning inside the panel window
const ArtPanel: React.FC<{ src: string; ratio: number; x: [number, number]; span?: [number, number]; punch?: number; top?: number; height?: number }> = ({
  src,
  ratio,
  x,
  span = [0, 90],
  punch,
  top = 330,
  height = 1300,
}) => {
  const f = useCurrentFrame();
  const w = ratio * height;
  const px = interpolate(f, span, x, { ...CL, easing: (t) => 0.5 - Math.cos(Math.PI * t) / 2 });
  const s = punch === undefined ? 1 : 1 + 0.07 * interpolate(f, [punch, punch + 3, punch + 18], [0, 1, 0], CL);
  return (
    <Panel top={top} height={height}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: px + (punch ? shake(f, punch, 16) : 0), top: 0, height, width: w, transform: `scale(${s})` }} />
    </Panel>
  );
};

const Flash: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 2, at + 10], [0, 0.85, 0], CL);
  return o > 0 ? <AbsoluteFill style={{ background: "#FFFFFF", opacity: o }} /> : null;
};

// ---------------- beats ----------------

const Apply: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <div style={{ position: "absolute", left: 50, right: 50, top: 70, opacity: ease(f, 0, 6) }}>
        <div style={{ height: 8, background: C.ink }} />
        <div style={{ fontFamily: HEAD_FONT, fontSize: 92, color: C.ink, letterSpacing: 2, marginTop: 8 }}>FRIDAY, 4:52 P.M.</div>
        <div style={{ height: 4, background: C.ink, marginTop: 6 }} />
      </div>
      <Panel bg={C.blueLight}>
        <Printout lines={OUT.apply} at={8} per={20} y={480} size={30} />
      </Panel>
    </Newsprint>
  );
};

const Field: React.FC = () => (
  <Newsprint>
    <ArtPanel src="tf-blend/comic_p1.jpg" ratio={1136 / 494} x={[-30, -760]} span={[0, 88]} top={560} height={760} />
    <Caption lines={HEAD.field!} />
  </Newsprint>
);

const Destroy: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <ArtPanel src="tf-blend/comic_p2.jpg" ratio={1136 / 672} x={[0, -520]} span={[0, 34]} punch={34} top={440} height={1000} />
      <div style={{ position: "absolute", left: 0, top: 1660, width: 1080, transform: `translateY(${(1 - ease(f, 40, 52)) * 300}px)` }}>
        <Img src={staticFile("tf-blend/comic_mast.jpg")} style={{ width: 1080, display: "block" }} />
      </div>
      <Caption lines={HEAD.destroy!} size={60} />
      <Flash at={34} />
    </Newsprint>
  );
};

const Lock: React.FC = () => (
  <Newsprint>
    <Panel bg={C.blueLight} lines>
      <Printout lines={OUT.lock1} at={6} per={26} x={50} y={150} w={900} size={28} rot={-2} label="Engineer 1" />
      <Printout lines={OUT.lock2} at={14} per={30} x={70} y={620} w={890} size={28} rot={1.5} label="Engineer 2" />
    </Panel>
    <Boom f={useCurrentFrame()} at={46} x={260} y={1430} text="CLANK!" size={170} rot={-6} />
    <Caption lines={HEAD.lock!} />
  </Newsprint>
);

const Drift: React.FC = () => (
  <Newsprint>
    <Panel bg={C.blueLight}>
      <Printout lines={OUT.drift} at={6} per={8} y={260} size={26} hi={5} hiAt={52} />
    </Panel>
    <Boom f={useCurrentFrame()} at={54} x={330} y={1380} text="HUH?!" size={190} rot={6} />
    <Caption lines={HEAD.drift!} />
  </Newsprint>
);

const Secret: React.FC = () => (
  <Newsprint>
    <Panel bg="#D98C80" dots="rgba(142,34,25,0.35)" lines>
      <Printout lines={OUT.state} at={6} per={4} y={140} size={32} hi={5} hiAt={44} label="terraform.tfstate" />
    </Panel>
    <Boom f={useCurrentFrame()} at={50} x={250} y={1400} text="YIKES!" size={190} rot={-5} />
    <Caption lines={HEAD.secret!} />
  </Newsprint>
);

// Ink flowchart: what depends on what, numbered in build order
const NODES = [
  { id: "vpc", x: 380, y: 140, step: 1 },
  { id: "subnet", x: 380, y: 420, step: 2 },
  { id: "web", x: 120, y: 720, step: 3 },
  { id: "db", x: 640, y: 720, step: 3 },
];
const Graph: React.FC = () => {
  const f = useCurrentFrame();
  const at = (s: number) => 8 + (s - 1) * 18;
  const edge = (x1: number, y1: number, x2: number, y2: number, a: number) => (
    <path d={`M${x1},${y1} L${x2},${y2}`} stroke={C.ink} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease(f, a, a + 10)} />
  );
  return (
    <Newsprint>
      <Panel bg={C.blueLight}>
        <svg width={1008} height={1300} style={{ position: "absolute", inset: 0 }}>
          {edge(504, 260, 504, 420, at(2) - 8)}
          {edge(450, 540, 260, 720, at(3) - 8)}
          {edge(560, 540, 760, 720, at(3) - 8)}
        </svg>
        {NODES.map((n) => {
          const s = popIn(f, at(n.step), 12);
          return (
            <div
              key={n.id}
              style={{
                position: "absolute",
                left: n.x,
                top: n.y,
                width: 250,
                height: 120,
                background: PAPER,
                border: `7px solid ${C.ink}`,
                boxShadow: `9px 9px 0 ${C.ink}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: 44,
                color: C.ink,
                transform: `scale(${s})`,
              }}
            >
              {n.id}
              <div style={{ position: "absolute", left: -30, top: -30, width: 60, height: 60, borderRadius: 30, background: C.red, border: `5px solid ${C.ink}`, color: PAPER, fontFamily: SFX, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {n.step}
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 80, right: 80, top: 960, padding: "16px 26px", background: PAPER, border: `6px solid ${C.ink}`, fontFamily: LETTER, fontSize: 46, lineHeight: 1.1, color: C.ink, textTransform: "uppercase", opacity: ease(f, 68, 78) }}>
          Web and db don't need each other, so both start at once.
        </div>
      </Panel>
      <Caption lines={HEAD.graph!} size={60} />
    </Newsprint>
  );
};

const Providers: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <Panel bg={C.blueLight} lines>
        <Printout lines={OUT.init} at={6} per={10} y={110} size={27} />
        <div style={{ position: "absolute", left: 40, right: 40, top: 640, display: "flex", flexWrap: "wrap", gap: 22, justifyContent: "center" }}>
          {PROVIDERS.map((p, i) => (
            <div
              key={p}
              style={{
                padding: "14px 28px",
                background: PAPER,
                border: `6px solid ${C.ink}`,
                boxShadow: `7px 7px 0 ${C.ink}`,
                fontFamily: SFX,
                fontSize: 58,
                letterSpacing: 2,
                color: C.ink,
                transform: `scale(${popIn(f, 52 + i * 5, 10)}) rotate(${(i % 2 ? 2 : -2)}deg)`,
              }}
            >
              {p}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 80, right: 80, top: 1000, fontFamily: LETTER, fontSize: 46, textAlign: "center", color: C.ink, textTransform: "uppercase", opacity: ease(f, 80, 90) }}>
          Each one is a plugin called a provider.
        </div>
      </Panel>
      <Caption lines={HEAD.providers!} />
    </Newsprint>
  );
};

// Fork in the road: a signpost drawn in ink
const Fork: React.FC = () => {
  const f = useCurrentFrame();
  const sign = (label: string, sub: string, y: number, dir: 1 | -1, at: number) => {
    const s = popIn(f, at, 12);
    const w = 470;
    const x = dir === 1 ? 504 : 504 - w;
    const pts = dir === 1 ? `0,0 ${w - 60},0 ${w},60 ${w - 60},120 0,120` : `60,0 ${w},0 ${w},120 60,120 0,60`;
    return (
      <g transform={`translate(${x} ${y}) rotate(${dir * -4} ${w / 2} 60) scale(${s})`} style={{ transformOrigin: `${dir === 1 ? 0 : w}px 60px` }}>
        <polygon points={pts} fill={PAPER} stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
        <text x={w / 2} y={62} textAnchor="middle" fontFamily={SFX} fontSize={56} fill={C.ink} letterSpacing={2}>
          {label}
        </text>
        <text x={w / 2} y={100} textAnchor="middle" fontFamily={LETTER} fontSize={28} fill={C.ink}>
          {sub}
        </text>
      </g>
    );
  };
  return (
    <Newsprint>
      <Panel bg={C.blueLight}>
        <svg width={1008} height={1300} style={{ position: "absolute", inset: 0 }}>
          {/* two roads splitting */}
          <path d="M380,1300 C420,1100 470,1000 504,940 C540,1000 590,1100 628,1300 Z" fill={C.paperDark} stroke={C.ink} strokeWidth={6} />
          <path d="M504,940 C430,860 250,800 0,780 L0,840 C230,860 400,910 470,980 Z" fill={C.paperDark} stroke={C.ink} strokeWidth={6} />
          <path d="M504,940 C580,860 760,800 1008,780 L1008,840 C780,860 610,910 540,980 Z" fill={C.paperDark} stroke={C.ink} strokeWidth={6} />
          <rect x={490} y={260} width={28} height={700} fill={C.ink} />
          {sign("TERRAFORM", "license: BUSL 1.1", 300, -1, 8)}
          {sign("OPENTOFU", "license: MPL 2.0", 470, 1, 26)}
        </svg>
        <div style={{ position: "absolute", left: 80, right: 80, top: 1100, padding: "12px 24px", background: PAPER, border: `6px solid ${C.ink}`, fontFamily: LETTER, fontSize: 42, textTransform: "uppercase", color: C.ink, opacity: ease(f, 50, 60) }}>
          August 2023: Terraform's license changed. A fork followed.
        </div>
      </Panel>
      <Caption lines={HEAD.fork!} />
    </Newsprint>
  );
};

const Policy: React.FC = () => {
  const f = useCurrentFrame();
  const STAMP = 46;
  const s = interpolate(f, [STAMP, STAMP + 6], [2.2, 1], { ...CL, easing: BACK });
  return (
    <Newsprint>
      <Panel bg={C.blueLight}>
        <Printout lines={OUT.policy} at={6} per={7} y={200} size={28} />
        <div
          style={{
            position: "absolute",
            left: 170,
            top: 520,
            padding: "6px 40px 0",
            border: `12px solid ${C.red}`,
            fontFamily: SFX,
            fontSize: 190,
            letterSpacing: 8,
            color: C.red,
            transform: `rotate(-10deg) scale(${s})`,
            opacity: f >= STAMP ? 0.92 : 0,
            background: "rgba(247,241,227,0.6)",
          }}
        >
          BLOCKED!
        </div>
        <div style={{ position: "absolute", left: 80, right: 80, top: 1000, fontFamily: LETTER, fontSize: 44, textAlign: "center", color: C.ink, textTransform: "uppercase", opacity: ease(f, 60, 70) }}>
          Policy: no public buckets.
        </div>
      </Panel>
      <Caption lines={HEAD.policy!} />
    </Newsprint>
  );
};

const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.min(TOPICS.length - 1, Math.floor(f / TOPIC_LEN));
  const t = f - i * TOPIC_LEN;
  const [word, clip] = TOPICS[i];
  const s = interpolate(t, [0, 5], [1.6, 1], { ...CL, easing: BACK });
  const bg = i % 2 ? "#D98C80" : C.blueLight;
  return (
    <Newsprint>
      <div style={{ position: "absolute", left: 36, top: 200, width: 1008, height: 1520, border: `10px solid ${C.ink}`, background: bg, overflow: "hidden", transform: `rotate(${(i % 2 ? 1 : -1) * 1.2}deg)` }}>
        <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(21,22,26,0.22) 3.2px, transparent 3.6px)", backgroundSize: "14px 14px" }} />
        <SpeedLines />
        <div
          style={{
            position: "absolute",
            top: 560,
            width: "100%",
            textAlign: "center",
            fontFamily: SFX,
            fontSize: word.length > 10 ? 150 : 200,
            color: PAPER,
            letterSpacing: 4,
            WebkitTextStroke: `9px ${C.ink}`,
            paintOrder: "stroke fill",
            textShadow: `12px 12px 0 ${C.ink}`,
            transform: `scale(${s}) rotate(-4deg)`,
          }}
        >
          {word.toUpperCase()}
        </div>
        <div style={{ position: "absolute", top: 900, width: "100%", textAlign: "center", fontFamily: LETTER, fontSize: 54, color: C.ink, letterSpacing: 3 }}>CLIP {clip}</div>
      </div>
      <div style={{ position: "absolute", top: 70, left: 50, right: 50, fontFamily: HEAD_FONT, fontSize: 80, color: C.ink, letterSpacing: 2, textAlign: "center" }}>COMING UP IN THE SERIES</div>
    </Newsprint>
  );
};

const Build: React.FC = () => {
  const f = useCurrentFrame();
  const SWITCH = 96;
  return (
    <Newsprint>
      {f < SWITCH + OVERLAP ? (
        <>
          <Panel bg={C.blueLight}>
            <Printout lines={OUT.code} at={14} per={14} y={330} size={30} label="main.tf" />
          </Panel>
          <Caption lines={["It starts with a few", "lines of code."]} />
        </>
      ) : null}
      <Sequence from={SWITCH} layout="none">
        <ArtPanel src="tf-blend/comic_p3.jpg" ratio={1136 / 661} x={[0, -720]} span={[0, 110]} top={440} height={1000} />
        <SeqCaption lines={["Terraform turns it into", "real infrastructure."]} />
      </Sequence>
    </Newsprint>
  );
};
const SeqCaption: React.FC<{ lines: string[] }> = ({ lines }) => <Caption lines={lines} />;

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <div style={{ position: "absolute", left: 50, right: 50, top: 150, textAlign: "center" }}>
        <div style={{ height: 10, background: C.ink, width: `${ease(f, 0, 14) * 100}%`, margin: "0 auto" }} />
        <div style={{ display: "flex", justifyContent: "center", marginTop: 50 }}>
          <TerraformMark size={220} f={f} at={6} />
        </div>
        <div style={{ fontFamily: HEAD_FONT, fontSize: 190, lineHeight: 1, color: C.ink, marginTop: 40, letterSpacing: 4, transform: `scale(${popIn(f, 20, 10)})` }}>TERRAFORM</div>
        <div style={{ fontFamily: HEAD_FONT, fontSize: 190, lineHeight: 1, color: C.red, letterSpacing: 4, transform: `scale(${popIn(f, 28, 10)})` }}>DEEP DIVE</div>
        <div style={{ height: 4, background: C.ink, marginTop: 30, width: `${ease(f, 30, 44) * 100}%`, marginLeft: "auto", marginRight: "auto" }} />
      </div>
      <Boom f={f} at={56} x={200} y={1080} text="COMING SOON!" size={130} rot={-4} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 1330, textAlign: "center", fontFamily: LETTER, fontSize: 58, color: C.ink, textTransform: "uppercase", clipPath: `inset(0 ${(1 - ease(f, 76, 100)) * 100}% 0 0)` }}>
        For engineers and non-engineers alike
      </div>
      <div style={{ position: "absolute", left: 110, right: 110, bottom: 120, textAlign: "center", fontFamily: "IBM Plex Sans", fontSize: 24, lineHeight: 1.45, color: "#5E594F", opacity: ease(f, 30, 40) }}>{DISCLAIMER}</div>
    </Newsprint>
  );
};

const End: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <div style={{ position: "absolute", left: 90, right: 90, top: 560, padding: "60px 40px", background: PAPER, border: `10px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}`, textAlign: "center", transform: `scale(${popIn(f, 0, 12)})` }}>
        <div style={{ fontFamily: LETTER, fontSize: 60, color: C.ink, textTransform: "uppercase" }}>16 clips. Four seasons.</div>
        <div style={{ fontFamily: SFX, fontSize: 120, color: C.red, letterSpacing: 3, marginTop: 20, WebkitTextStroke: `5px ${C.ink}`, paintOrder: "stroke fill" }}>FOLLOW</div>
        <div style={{ fontFamily: HEAD_FONT, fontSize: 96, color: C.ink, letterSpacing: 2 }}>@{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 110, right: 110, bottom: 120, textAlign: "center", fontFamily: "IBM Plex Sans", fontSize: 24, lineHeight: 1.45, color: "#5E594F" }}>{DISCLAIMER}</div>
    </Newsprint>
  );
};

// ---------------- timeline ----------------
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
];

export const ComicTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: NEWS }}>
    {SCENES.map(([b, Scene]) => (
      <Sequence key={b} name={b} from={TB[b][0]} durationInFrames={TB[b][1] - TB[b][0] + OVERLAP}>
        <Scene />
      </Sequence>
    ))}
    <Sequence name="end" from={TB.end[0]} durationInFrames={TB.end[1] - TB.end[0]}>
      <End handle={handle} />
    </Sequence>
    <TrailerAudio />
  </AbsoluteFill>
);

export const TrailerAudio: React.FC = () => (
  <>
    <Audio
      name="Music bed"
      src={staticFile("audio/music.wav")}
      volume={(fr) => interpolate(fr, [0, 15, TB.build[1] - 40, TB.reveal[0] + 6, TB.reveal[0] + 16, TRAILER_FRAMES - 45, TRAILER_FRAMES], [0, 0.32, 0.32, 0, 0.4, 0.4, 0], CL)}
    />
    {(["field", "destroy", "lock", "drift", "secret", "graph", "providers", "fork", "policy", "build", "reveal", "end"] as Beat[]).map((b) => (
      <Sfx key={b} at={TB[b][0]} src="whoosh" volume={0.3} dur={25} />
    ))}
    {[12, 16, 20, 24, 28].map((a) => (
      <Sfx key={`c${a}`} at={a} src="click" volume={0.3} dur={8} />
    ))}
    <Sfx at={TB.destroy[0] + 32} src="boom" volume={0.7} dur={48} />
    <Sfx at={TB.lock[0] + 44} src="lock" volume={0.6} dur={20} />
    <Sfx at={TB.lock[0] + 46} src="denied" volume={0.35} dur={20} />
    <Sfx at={TB.drift[0] + 52} src="glitch" volume={0.3} dur={20} />
    <Sfx at={TB.secret[0] + 46} src="denied" volume={0.4} dur={20} />
    {[8, 26, 44].map((a) => (
      <Sfx key={`g${a}`} at={TB.graph[0] + a} src="tick" volume={0.45} dur={10} />
    ))}
    {PROVIDERS.map((_, i) => (
      <Sfx key={`p${i}`} at={TB.providers[0] + 52 + i * 5} src="click" volume={0.4} dur={10} />
    ))}
    <Sfx at={TB.policy[0] + 46} src="stamp" volume={0.6} dur={20} />
    {TOPICS.map((_, i) => (
      <Sfx key={`m${i}`} at={TB.montage[0] + i * TOPIC_LEN} src="kick" volume={0.45} dur={18} />
    ))}
    <Sfx at={TB.build[1] - 90} src="riser" volume={0.55} dur={90} />
    <Sfx at={TB.reveal[0] + 20} src="boom" volume={0.55} dur={48} />
    <Sfx at={TB.reveal[0] + 56} src="stamp" volume={0.4} dur={20} />
    <Sfx at={TB.end[0] + 6} src="ding" volume={0.3} dur={40} />
  </>
);
