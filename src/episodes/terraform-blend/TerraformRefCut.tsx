import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CL } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { BRAND } from "../../brand";
import { Balloon, C, CaptionBox, Key, MONO, PLEX, camera, ease, popIn } from "./look";
import { EndCard } from "./TerraformBlend";

// Trailer draft built only from the two chosen style frames (styles7/style5 = 1950s comic,
// styles7/style1 = 1980s manual). The artwork is used as it is; the code adds camera moves,
// transitions, hand-lettered captions and a legible terminal figure with real Terraform output.
//
// Two edits of the same story:
//   "camera": each comic panel fills the screen, with pans, slams and shake.
//   "page":   the comic is shown as a page and its panels are revealed in place.
// The panel images live in public/tf-blend/, so an illustrator's panels can replace them by file name.

const ART = {
  page: "tf-blend/comic_page.jpg", // 1152 x 2048, 9:16
  mast: "tf-blend/comic_mast.jpg", // 1152 x 170
  p1: "tf-blend/comic_p1.jpg", // 1136 x 494
  p2: "tf-blend/comic_p2.jpg", // 1136 x 672
  p3: "tf-blend/comic_p3.jpg", // 1136 x 661
  manual: "tf-blend/manual.jpg", // 1152 x 2048, 9:16
};
const K = 1080 / 1152; // source px -> frame px for the full-page images

export const RC = {
  comic: [0, 236],
  turn: [200, 236],
  manual: [200, 470],
  dots: [450, 500],
  ending: [475, 600],
  end: [595, 680],
} as const;
export const TF_REFCUT_FRAMES = RC.end[1];

const shake = (f: number, at: number, amp = 14, d = 16) => (f > at && f < at + d ? Math.sin((f - at) * 2.7) * amp * (1 - (f - at) / d) : 0);

const Newsprint: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#EDE4D3" }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(21,22,26,0.07) 1.4px, transparent 1.6px)", backgroundSize: "9px 9px" }} />
    {children}
  </AbsoluteFill>
);

// A comic panel image shown large, panning from x0 to x1 (offsets of the panel's left edge)
const PanelShot: React.FC<{
  src: string;
  srcW: number;
  srcH: number;
  h: number; // display height
  top: number;
  x: [number, number];
  span: [number, number];
  punch?: number; // frame of a scale punch + shake
}> = ({ src, srcW, srcH, h, top, x, span, punch }) => {
  const f = useCurrentFrame();
  const w = (srcW / srcH) * h;
  const px = interpolate(f, span, x, { ...CL, easing: (t) => 0.5 - Math.cos(Math.PI * t) / 2 });
  const s = punch === undefined ? 1 : 1 + 0.08 * interpolate(f, [punch, punch + 3, punch + 18], [0, 1, 0], CL);
  const sx = punch === undefined ? 0 : shake(f, punch);
  const sy = punch === undefined ? 0 : shake(f + 3, punch, 10);
  return (
    <div
      style={{
        position: "absolute",
        left: px + sx,
        top: top + sy,
        width: w,
        height: h,
        transform: `scale(${s})`,
        border: `8px solid ${C.ink}`,
        boxShadow: "10px 10px 0 rgba(21,22,26,0.35)",
        overflow: "hidden",
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};

const Flash: React.FC<{ at: number; strength?: number }> = ({ at, strength = 0.85 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 2, at + 10], [0, strength, 0], CL);
  return o > 0 ? <AbsoluteFill style={{ background: "#FFFFFF", opacity: o }} /> : null;
};

// ---------------- comic hook: camera edit ----------------
const MAST_IN = 0;
const P1_IN = 26;
const P2_IN = 112;
const IMPACT = 146;

const CameraHook: React.FC = () => {
  const f = useCurrentFrame();
  const mastS = interpolate(f, [MAST_IN, MAST_IN + 10], [1.5, 1], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) });
  return (
    <Newsprint>
      {/* masthead slams in, then rides up */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: interpolate(f, [P1_IN - 6, P1_IN + 10], [820, 70], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) }) + shake(f, MAST_IN + 8, 10),
          width: 1080,
          transform: `scale(${mastS})`,
          opacity: ease(f, MAST_IN, MAST_IN + 6),
        }}
      >
        <Img src={staticFile(ART.mast)} style={{ width: 1080, display: "block" }} />
      </div>
      <Sequence from={P1_IN} durationInFrames={P2_IN - P1_IN + 4} layout="none">
        <div style={{ position: "absolute", inset: 0, opacity: 1 }}>
          <PanelShot src={ART.p1} srcW={1136} srcH={494} h={760} top={560} x={[-40, -620]} span={[0, P2_IN - P1_IN]} />
        </div>
      </Sequence>
      <Sequence from={P2_IN} durationInFrames={200} layout="none">
        <PanelShot src={ART.p2} srcW={1136} srcH={672} h={1020} top={420} x={[0, -560]} span={[0, IMPACT - P2_IN + 4]} punch={IMPACT - P2_IN} />
      </Sequence>
      {f < P2_IN && (
        <>
          <CaptionBox f={f} at={P1_IN + 8} x={60} y={330} w={360} lines={["Friday, 4:52 p.m."]} bg="#EFE6D2" />
          <Balloon f={f} at={P1_IN + 24} x={360} y={1360} w={620} size={40} lines={["Just turning on encryption.", "Tiny change."]} tail={[120, -40]} />
        </>
      )}
      {f >= P2_IN && <CaptionBox f={f} at={IMPACT + 18} x={60} y={1480} w={960} size={40} bg="#EFE6D2" lines={["One changed line, and the production", "database was gone."]} />}
      <Flash at={IMPACT} />
    </Newsprint>
  );
};

// ---------------- comic hook: page edit ----------------
// Source panel rectangles on the 1152 x 2048 page, mapped to frame pixels
const R = {
  mast: [0, 0, 1152, 172],
  p1: [8, 176, 1144, 670],
  p2: [8, 688, 1144, 1360],
  p3: [8, 1379, 1144, 2040],
} as const;
const rect = (r: readonly number[]) => ({ left: r[0] * K, top: r[1] * K, width: (r[2] - r[0]) * K, height: (r[3] - r[1]) * K });

// Paper that hides a panel until it is revealed (wipes away left to right)
const Cover: React.FC<{ r: readonly number[]; f: number; at: number; label?: string }> = ({ r, f, at, label }) => {
  const p = ease(f, at, at + 14);
  if (p >= 1) return null;
  const b = rect(r);
  return (
    <div style={{ position: "absolute", ...b, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#E9E0CE",
          border: `6px solid ${C.ink}`,
          transform: `translateX(${p * 105}%)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Patrick Hand",
          fontSize: 44,
          color: C.ink,
          letterSpacing: 2,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
    </div>
  );
};

const PAGE_CAM: Key[] = [
  [0, 540, 960, 1.0],
  [16, 540, 960, 1.0],
  [40, 540, 400, 1.32],
  [104, 540, 410, 1.28],
  [124, 540, 960, 1.22],
  [150, 520, 960, 1.3],
  [180, 540, 960, 1.0],
  [240, 540, 960, 1.0],
];

const PageHook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <AbsoluteFill style={{ ...camera(f, PAGE_CAM), translate: `${shake(f, IMPACT)}px ${shake(f + 3, IMPACT, 10)}px` }}>
        <div style={{ position: "absolute", width: 1080, height: 1920 }}>
          <Img src={staticFile(ART.page)} style={{ width: 1080, height: 1920, display: "block" }} />
          <Cover r={R.mast} f={f} at={2} />
          <Cover r={R.p1} f={f} at={22} />
          <Cover r={R.p2} f={f} at={P2_IN} />
          <Cover r={R.p3} f={f} at={9999} label="Continued on page 7-3" />
          <CaptionBox f={f} at={34} x={40} y={196} w={300} size={34} bg="#EFE6D2" lines={["Friday, 4:52 p.m."]} />
          <CaptionBox f={f} at={IMPACT + 16} x={40} y={1180} w={1000} size={36} bg="#EFE6D2" lines={["One changed line, and the production database was gone."]} />
        </div>
      </AbsoluteFill>
      <Flash at={IMPACT} />
    </Newsprint>
  );
};

// ---------------- the 1980s manual ----------------
type Seg = [string, string, boolean?];
const G = "#7FD98E"; // terminal green from the style frame
const W = "#E9E6DA";
const RD = "#FF7A66";
const PLAN: Seg[][] = [
  [["$ terraform plan", G, true]],
  [],
  [["  # aws_db_instance.orders must be replaced", W, true]],
  [["-", RD, true], ["/", W], ["+", G, true], [' resource "aws_db_instance" "orders" {', W]],
  [["      ~ storage_encrypted = false -> true ", W], ["# forces replacement", RD, true]],
  [["    }", W]],
  [],
  [["Plan: ", W, true], ["1 to add, 0 to change, 1 to destroy.", W]],
];

// Legible terminal figure in the manual's own colours (navy screen, green type, beige bezel)
const Figure: React.FC<{ at: number; out: number }> = ({ at, out }) => {
  const f = useCurrentFrame();
  const inP = ease(f, at, at + 14);
  const outP = ease(f, out, out + 12);
  const y = (1 - inP) * 900 + outP * 1100;
  return (
    <div style={{ position: "absolute", left: 34, right: 34, top: 1170 + y, opacity: inP }}>
      <div style={{ background: "#F1E9D8", border: `4px solid #1E3E66`, padding: "22px 22px 18px", boxShadow: "0 18px 40px rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 22, color: "#1E3E66", letterSpacing: 2, marginBottom: 14 }}>
          <span>FIG. 7.1  READING THE PLAN</span>
          <span>OUTPUT TRIMMED</span>
        </div>
        <div style={{ background: "#D9CFBC", padding: 16, borderRadius: 18, border: "3px solid #1E3E66" }}>
          <div style={{ background: "#173356", borderRadius: 12, padding: "20px 18px", boxShadow: "inset 0 0 40px rgba(0,0,0,0.45)" }}>
            {PLAN.map((segs, i) => {
              const la = at + 10 + (i === 0 ? 0 : 16 + i * 5);
              const full = segs.map((s) => s[0]).join("");
              const typed = i === 0 ? Math.floor(Math.max(0, f - la) * 1.2) : f >= la ? full.length : 0;
              let used = 0;
              return (
                <div key={i} style={{ height: 36, fontFamily: MONO, fontSize: 23, lineHeight: "36px", whiteSpace: "pre" }}>
                  {segs.map(([t, col, b], j) => {
                    const take = Math.max(0, Math.min(t.length, typed - used));
                    used += t.length;
                    return (
                      <span key={j} style={{ color: col, fontWeight: b ? 700 : 500 }}>
                        {t.slice(0, take)}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ display: "flex", gap: 30, marginTop: 18, fontFamily: PLEX, fontSize: 30, color: "#1E3E66" }}>
          {[
            ["-/+", "destroy, then create"],
            ["# forces replacement", "can't change in place"],
          ].map(([a, b], i) => (
            <div key={a} style={{ opacity: ease(f, at + 70 + i * 12, at + 80 + i * 12) }}>
              <span style={{ fontFamily: MONO, fontWeight: 700, color: "#D9462F" }}>{a}</span>
              <br />
              {b}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Numbered markers already drawn in the style frame (circles 1 and 2), with manual-style labels
const MARK1 = { x: 718 * K, y: 838 * K };
const MARK2 = { x: 1047 * K, y: 918 * K };
const Legend: React.FC<{ at: number; part: "rings" | "box" }> = ({ at, part }) => {
  const f = useCurrentFrame();
  const ring = (m: { x: number; y: number }, a: number) => {
    const s = popIn(f, a, 12);
    const pulse = 1 + 0.08 * Math.sin((f - a) / 4);
    return (
      <div
        style={{
          position: "absolute",
          left: m.x - 46,
          top: m.y - 46,
          width: 92,
          height: 92,
          borderRadius: 46,
          border: "6px solid #D9462F",
          transform: `scale(${s * pulse})`,
        }}
      />
    );
  };
  if (part === "rings")
    return (
      <>
        {ring(MARK1, at)}
        {ring(MARK2, at + 14)}
      </>
    );
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: 1560,
          padding: "22px 28px",
          background: "#F1E9D8",
          border: "4px solid #1E3E66",
          fontFamily: PLEX,
          fontSize: 38,
          lineHeight: 1.45,
          color: "#1E3E66",
          opacity: ease(f, at + 4, at + 14),
          transform: `translateY(${(1 - ease(f, at + 4, at + 18)) * 60}px)`,
        }}
      >
        <div>
          <b style={{ color: "#D9462F" }}>1</b>&nbsp; The old database is destroyed.
        </div>
        <div style={{ opacity: ease(f, at + 16, at + 26) }}>
          <b style={{ color: "#D9462F" }}>2</b>&nbsp; A new one is created.
        </div>
      </div>
    </>
  );
};

const MAN_CAM: Record<"camera" | "page", Key[]> = {
  camera: [
    [0, 540, 960, 1.0],
    [30, 540, 960, 1.0],
    [62, 330, 690, 1.75],
    [74, 330, 600, 1.6],
    [150, 330, 560, 1.5],
    [176, 760, 930, 1.12],
    [270, 700, 960, 1.04],
  ],
  page: [
    [0, 540, 960, 1.0],
    [40, 540, 960, 1.0],
    [70, 420, 640, 1.35],
    [150, 420, 600, 1.3],
    [176, 540, 960, 1.0],
    [270, 540, 960, 1.03],
  ],
};

const Manual: React.FC<{ variant: "camera" | "page" }> = ({ variant }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F1E9D8" }}>
      <AbsoluteFill style={camera(f, MAN_CAM[variant])}>
        <div style={{ position: "absolute", width: 1080, height: 1920 }}>
          <Img src={staticFile(ART.manual)} style={{ width: 1080, height: 1920, display: "block" }} />
          <Legend at={186} part="rings" />
        </div>
      </AbsoluteFill>
      <Legend at={186} part="box" />
      <Figure at={70} out={164} />
    </AbsoluteFill>
  );
};

// ---------------- transitions ----------------
const PageTurn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, RC.turn, [0, 1], { ...CL, easing: (x) => x * x * (3 - 2 * x) });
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

// Halftone dots swell until the frame is ink, then shrink away
const DotWipe: React.FC = () => {
  const f = useCurrentFrame();
  const [a, b] = RC.dots;
  const mid = (a + b) / 2;
  const cell = 64;
  const dots: React.ReactNode[] = [];
  for (let r = 0; r <= 1920 / cell + 1; r++) {
    for (let c = 0; c <= 1080 / cell + 1; c++) {
      const x = c * cell + (r % 2) * (cell / 2);
      const y = r * cell;
      const d = Math.hypot(x - 540, y - 960) / 1100;
      const grow = interpolate(f, [a + d * 14, mid + d * 4], [0, 1], CL);
      const shrink = interpolate(f, [mid + 2 + d * 10, b], [0, 1], CL);
      const rr = cell * 0.78 * grow * (1 - shrink);
      if (rr > 0.5) dots.push(<circle key={`${r}-${c}`} cx={x} cy={y} r={rr} />);
    }
  }
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g fill="#1E3E66">{dots}</g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------------- comic payoff ----------------
const CameraEnding: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <PanelShot src={ART.p3} srcW={1136} srcH={661} h={1000} top={330} x={[-60, -560]} span={[0, 110]} />
      <CaptionBox f={f} at={8} x={60} y={180} w={380} bg="#EFE6D2" lines={["Monday, 9:10 a.m."]} />
      <CaptionBox f={f} at={40} x={60} y={1440} w={960} size={54} bg="#EFE6D2" lines={["Read the plan", "before you apply."]} />
    </Newsprint>
  );
};

const PAGE_END_CAM: Key[] = [
  [0, 540, 960, 1.0],
  [20, 540, 960, 1.0],
  [50, 540, 1560, 1.45],
  [125, 540, 1560, 1.5],
];
const PageEnding: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Newsprint>
      <AbsoluteFill style={camera(f, PAGE_END_CAM)}>
        <div style={{ position: "absolute", width: 1080, height: 1920 }}>
          <Img src={staticFile(ART.page)} style={{ width: 1080, height: 1920, display: "block" }} />
          <Cover r={R.p3} f={f} at={18} label="Continued on page 7-3" />
        </div>
      </AbsoluteFill>
      <CaptionBox f={f} at={56} x={60} y={1600} w={960} size={54} bg="#EFE6D2" lines={["Read the plan", "before you apply."]} />
    </Newsprint>
  );
};

// ---------------- timeline ----------------
export const TerraformRefCut: React.FC<{ variant: "camera" | "page"; handle?: string }> = ({ variant, handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: "#EDE4D3" }}>
    <Sequence name="manual" from={RC.manual[0]} durationInFrames={RC.manual[1] - RC.manual[0]}>
      <Manual variant={variant} />
    </Sequence>
    <Sequence name="comic hook" from={RC.comic[0]} durationInFrames={RC.comic[1] - RC.comic[0]}>
      <PageTurn>{variant === "camera" ? <CameraHook /> : <PageHook />}</PageTurn>
    </Sequence>
    <Sequence name="comic payoff" from={RC.ending[0]} durationInFrames={RC.ending[1] - RC.ending[0]}>
      {variant === "camera" ? <CameraEnding /> : <PageEnding />}
    </Sequence>
    <Sequence name="end card" from={RC.end[0]} durationInFrames={RC.end[1] - RC.end[0]}>
      <EndCard handle={handle} />
    </Sequence>
    <DotWipe />

    <Audio name="Music bed" src={staticFile("audio/music.wav")} volume={(fr) => interpolate(fr, [0, 12, TF_REFCUT_FRAMES - 40, TF_REFCUT_FRAMES], [0, 0.3, 0.3, 0], CL)} />
    <Sfx at={variant === "camera" ? MAST_IN + 6 : 4} src="stamp" volume={0.45} dur={20} />
    {[40, 47, 53, 60, 68].map((a) => (
      <Sfx key={`t${a}`} at={a} src="click" volume={0.25} dur={8} />
    ))}
    <Sfx at={P2_IN} src="whoosh" volume={0.35} dur={25} />
    <Sfx at={IMPACT - 2} src="boom" volume={0.7} dur={48} />
    <Sfx at={RC.turn[0]} src="whoosh" volume={0.4} dur={25} />
    {[0, 3, 4, 5, 7].map((i) => (
      <Sfx key={`l${i}`} at={RC.manual[0] + 80 + (i === 0 ? 0 : 16 + i * 5)} src="tick" volume={0.25} dur={8} />
    ))}
    <Sfx at={RC.manual[0] + 186} src="click" volume={0.45} dur={10} />
    <Sfx at={RC.manual[0] + 200} src="click" volume={0.45} dur={10} />
    <Sfx at={RC.dots[0] + 4} src="whoosh" volume={0.35} dur={25} />
    <Sfx at={RC.ending[0] + 40} src="stamp" volume={0.4} dur={20} />
    <Sfx at={RC.end[0] + 6} src="kick" volume={0.45} dur={18} />
    <Sfx at={RC.end[0] + 30} src="ding" volume={0.3} dur={40} />
  </AbsoluteFill>
);
