import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BACK, CL } from "../../components/anim";
import { BRAND } from "../../brand";
import { Key, MONO, PLEX, TerraformMark, camera, ease, popIn } from "./look";
import { TrailerAudio } from "./ComicTrailer";
import { Beat, DISCLAIMER, HEAD, Line, OUT, OVERLAP, PROVIDERS, TB, TOPICS, TOPIC_LEN, Tone } from "./trailerData";

// The Terraform trailer as a 1980s computer manual, in the colours of the chosen style frame
// (styles7/style1.jpg): cream paper on a grid, navy line work, red-orange rules and markers,
// a beige terminal with a navy screen and green type. The style frame itself is the destroy shot.

const M = {
  paper: "#F1E9D8",
  grid: "rgba(30,62,102,0.13)",
  gridMajor: "rgba(30,62,102,0.22)",
  navy: "#1E3E66",
  red: "#D9462F",
  screen: "#173356",
  green: "#7FD98E",
  text: "#E9E6DA",
  dimText: "#9DB0C8",
  bezel: "#D9CFBC",
  bezelDark: "#B9AE98",
};
const tone = (t?: Tone) => (t === "red" ? "#FF7A66" : t === "green" ? M.green : t === "dim" ? M.dimText : M.text);

const Grid: React.CSSProperties = {
  background: M.paper,
  backgroundImage: `linear-gradient(${M.grid} 1px, transparent 1px), linear-gradient(90deg, ${M.grid} 1px, transparent 1px), linear-gradient(${M.gridMajor} 1.5px, transparent 1.5px), linear-gradient(90deg, ${M.gridMajor} 1.5px, transparent 1.5px)`,
  backgroundSize: "30px 30px, 30px 30px, 150px 150px, 150px 150px",
};

// A manual page that slides up over the previous one
const Page: React.FC<{ n: number; section: string; title?: string[]; children?: React.ReactNode }> = ({ n, section, title, children }) => {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, 12], [1920, 0], { ...CL, easing: (t) => 1 - Math.pow(1 - t, 3) });
  return (
    <AbsoluteFill style={{ ...Grid, transform: `translateY(${y}px)`, boxShadow: "0 -30px 60px rgba(0,0,0,0.25)" }}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 60, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 24, color: M.navy, letterSpacing: 3 }}>
        <span>TERRAFORM OPERATOR'S GUIDE</span>
        <span>{n}-1</span>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 100, height: 2, background: M.navy }} />
      <div style={{ position: "absolute", left: 60, top: 140, fontFamily: PLEX, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: M.red, opacity: ease(f, 8, 16) }}>{section}</div>
      {title && (
        <>
          <div style={{ position: "absolute", left: 56, right: 40, top: 184, fontFamily: PLEX, fontWeight: 700, fontSize: 78, lineHeight: 1.08, letterSpacing: -1.5, color: M.navy, clipPath: `inset(0 ${(1 - ease(f, 10, 28)) * 100}% 0 0)` }}>
            {title.map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 60, top: 370, height: 11, width: 960 * ease(f, 14, 32), background: M.red }} />
          <div style={{ position: "absolute", left: 60, top: 390, height: 11, width: 960 * ease(f, 18, 36), background: M.red }} />
        </>
      )}
      {children}
    </AbsoluteFill>
  );
};

// Beige 1980s terminal with a navy screen
const Crt: React.FC<{ lines: Line[]; at?: number; per?: number; x?: number; y?: number; w?: number; size?: number; label?: string; hi?: number[]; hiAt?: number }> = ({
  lines,
  at = 14,
  per = 6,
  x = 40,
  y = 480,
  w = 1000,
  size = 28,
  label,
  hi = [],
  hiAt = 999,
}) => {
  const f = useCurrentFrame();
  const lh = size * 1.55;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: ease(f, at - 10, at - 2), transform: `translateY(${(1 - ease(f, at - 10, at)) * 40}px)` }}>
      {label && <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: M.navy, marginBottom: 10 }}>{label}</div>}
      <div style={{ padding: 22, background: `linear-gradient(180deg, ${M.bezel}, #CEC3AE)`, borderRadius: 30, border: `4px solid ${M.navy}`, boxShadow: `0 10px 0 ${M.bezelDark}, 0 14px 0 ${M.navy}` }}>
        <div style={{ position: "relative", background: M.screen, borderRadius: 18, padding: "22px 22px", boxShadow: "inset 0 0 50px rgba(0,0,0,0.5)", overflow: "hidden" }}>
          {lines.map((segs, i) => {
            const la = i === 0 ? at : at + 12 + i * per;
            const full = segs.map((s) => s[0]).join("");
            const typed = i === 0 ? Math.floor(Math.max(0, f - la) * 1.3) : f >= la ? full.length : 0;
            let used = 0;
            const lit = hi.includes(i) && f >= hiAt;
            return (
              <div key={i} style={{ position: "relative", height: lh, fontFamily: MONO, fontSize: size, lineHeight: `${lh}px`, whiteSpace: "pre" }}>
                {lit && <div style={{ position: "absolute", left: -12, right: -12, top: 0, bottom: 0, background: "rgba(255,122,102,0.2)", borderLeft: `5px solid #FF7A66` }} />}
                {segs.map(([t, tn], j) => {
                  const take = Math.max(0, Math.min(t.length, typed - used));
                  used += t.length;
                  return (
                    <span key={j} style={{ position: "relative", color: tone(tn), fontWeight: tn === "bold" || tn === "red" ? 700 : 500 }}>
                      {t.slice(0, take)}
                    </span>
                  );
                })}
                {i === 0 && typed < full.length && Math.floor(f / 7) % 2 === 0 ? <span style={{ color: M.green }}>█</span> : null}
              </div>
            );
          })}
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 4px)" }} />
        </div>
      </div>
    </div>
  );
};

const Num: React.FC<{ n: number | string; at: number; x: number; y: number; size?: number }> = ({ n, at, x, y, size = 56 }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        background: M.red,
        color: M.paper,
        fontFamily: PLEX,
        fontWeight: 700,
        fontSize: size * 0.56,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `scale(${popIn(f, at, 10)})`,
      }}
    >
      {n}
    </div>
  );
};

const Note: React.FC<{ at: number; y: number; children: React.ReactNode; size?: number }> = ({ at, y, children, size = 38 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, fontFamily: PLEX, fontSize: size, lineHeight: 1.35, color: M.navy, opacity: ease(f, at, at + 10), transform: `translateX(${(1 - ease(f, at, at + 12)) * 30}px)` }}>
      {children}
    </div>
  );
};

const Fig: React.FC<{ at: number; y: number; children: React.ReactNode }> = ({ at, y, children }) => {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", left: 60, top: y, fontFamily: PLEX, fontSize: 26, color: M.navy, opacity: ease(f, at, at + 8) }}>{children}</div>;
};

// Box with navy outline, used for diagrams
const Box: React.FC<{ x: number; y: number; w: number; h: number; at: number; children: React.ReactNode; size?: number; mono?: boolean }> = ({ x, y, w, h, at, children, size = 40, mono = true }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        background: "#FBF7EE",
        border: `5px solid ${M.navy}`,
        boxShadow: `8px 8px 0 rgba(30,62,102,0.25)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: mono ? MONO : PLEX,
        fontWeight: 700,
        fontSize: size,
        color: M.navy,
        transform: `scale(${popIn(f, at, 12)})`,
      }}
    >
      {children}
    </div>
  );
};

const Arrow: React.FC<{ d: string; at: number }> = ({ d, at }) => {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 12);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <marker id="mh" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={M.navy} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={M.navy} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} markerEnd={p > 0.95 ? "url(#mh)" : undefined} />
    </svg>
  );
};

const Stamp: React.FC<{ at: number; x: number; y: number; text: string }> = ({ at, x, y, text }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [at, at + 6], [2.2, 1], { ...CL, easing: BACK });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        padding: "6px 36px 10px",
        border: `10px solid ${M.red}`,
        fontFamily: PLEX,
        fontWeight: 700,
        fontSize: 120,
        letterSpacing: 10,
        color: M.red,
        background: "rgba(241,233,216,0.7)",
        transform: `rotate(-8deg) scale(${s})`,
        opacity: f >= at ? 0.94 : 0,
      }}
    >
      {text}
    </div>
  );
};

// ---------------- beats ----------------

const Apply: React.FC = () => (
  <Page n={1} section="SECTION 1" title={["Friday, 4:52 p.m."]}>
    <Crt lines={OUT.apply} at={8} per={10} y={700} size={32} />
  </Page>
);

const Field: React.FC = () => (
  <Page n={2} section="SECTION 2" title={HEAD.field}>
    <Crt lines={OUT.plan} at={6} per={4} y={500} size={23} hi={[4]} hiAt={40} />
    <Num n={1} at={40} x={30} y={500 + 22 + 4 + 22 + 4.5 * 23 * 1.55 + 10} size={48} />
    <Note at={46} y={1100}>
      <span style={{ fontFamily: MONO, fontWeight: 700, color: M.red }}>1 # forces replacement</span>
      <br />
      This field can't change in place, so Terraform replaces the whole database.
    </Note>
    <Fig at={20} y={1420}>
      <b>Fig. 2.1</b> Plan output, trimmed.
    </Fig>
  </Page>
);

const DESTROY_CAM: Key[] = [
  [0, 330, 700, 1.6],
  [40, 340, 700, 1.5],
  [80, 760, 960, 1.15],
  [130, 700, 960, 1.05],
];
const Destroy: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: M.paper }}>
      <AbsoluteFill style={camera(f, DESTROY_CAM)}>
        <Img src={staticFile("tf-blend/manual.jpg")} style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1500, padding: "24px 30px", background: "#FBF7EE", border: `5px solid ${M.navy}`, boxShadow: `10px 10px 0 rgba(30,62,102,0.3)`, opacity: ease(f, 6, 16) }}>
        <div style={{ fontFamily: PLEX, fontWeight: 600, fontSize: 26, letterSpacing: 6, color: M.red }}>SECTION 3</div>
        <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 60, lineHeight: 1.1, color: M.navy }}>
          {HEAD.destroy!.map((l) => (
            <div key={l}>{l}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Lock: React.FC = () => (
  <Page n={4} section="SECTION 4" title={HEAD.lock}>
    <Crt lines={OUT.lock1} at={10} per={14} y={490} size={36} label="ENGINEER 1" />
    <Crt lines={OUT.lock2} at={16} per={18} y={960} size={36} label="ENGINEER 2" />
    <Note at={58} y={1400}>
      The state file is locked while one run uses it. The second run has to wait.
    </Note>
  </Page>
);

const Drift: React.FC = () => (
  <Page n={5} section="SECTION 5" title={HEAD.drift}>
    <Crt lines={OUT.drift} at={10} per={6} y={500} size={32} hi={[5]} hiAt={54} />
    <Note at={60} y={1200}>
      The real server no longer matches the code. That gap is called <b>drift</b>.
    </Note>
  </Page>
);

const Secret: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Page n={6} section="SECTION 6" title={HEAD.secret}>
      <div style={{ position: "absolute", left: 60, top: 470, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: M.navy }}>LISTING 6.1 terraform.tfstate</div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 510, padding: "26px 34px", border: `4px dashed ${M.navy}`, background: "#FBF7EE" }}>
        {OUT.state.map((segs, i) => {
          const t = segs[0][0];
          const red = segs[0][1] === "red";
          const lit = red && f > 44;
          return (
            <div
              key={i}
              style={{
                fontFamily: MONO,
                fontSize: 40,
                lineHeight: 1.55,
                whiteSpace: "pre",
                color: lit ? M.red : M.navy,
                fontWeight: lit ? 700 : 500,
                background: lit ? "rgba(217,70,47,0.14)" : "transparent",
                opacity: ease(f, 10 + i * 4, 16 + i * 4) * (f > 44 && !red ? 0.45 : 1),
              }}
            >
              {t}
            </div>
          );
        })}
      </div>
      <Num n={1} at={46} x={60} y={510 + 26 + 5 * 40 * 1.55 + 31} size={48} />
      <Note at={52} y={1320}>
        State keeps every attribute, secrets included, in plain text.
      </Note>
    </Page>
  );
};

const Graph: React.FC = () => {
  const at = (s: number) => 14 + (s - 1) * 16;
  return (
    <Page n={7} section="SECTION 7" title={HEAD.graph}>
      <Arrow d="M540,640 L540,760" at={at(2) - 10} />
      <Arrow d="M470,880 L300,1010" at={at(3) - 10} />
      <Arrow d="M610,880 L780,1010" at={at(3) - 10} />
      <Box x={400} y={520} w={280} h={120} at={at(1)}>vpc</Box>
      <Box x={400} y={760} w={280} h={120} at={at(2)}>subnet</Box>
      <Box x={140} y={1010} w={280} h={120} at={at(3)}>web</Box>
      <Box x={660} y={1010} w={280} h={120} at={at(3)}>db</Box>
      <Num n={1} at={at(1)} x={400} y={520} />
      <Num n={2} at={at(2)} x={400} y={760} />
      <Num n={3} at={at(3)} x={140} y={1010} />
      <Num n={3} at={at(3)} x={660} y={1010} />
      <Note at={66} y={1220}>
        Each arrow is a dependency. Web and db don't need each other, so they are built at the same time.
      </Note>
      <Fig at={30} y={1480}>
        <b>Fig. 7.1</b> The dependency graph, in build order.
      </Fig>
    </Page>
  );
};

const Providers: React.FC = () => (
  <Page n={8} section="SECTION 8" title={HEAD.providers}>
    <Box x={290} y={480} w={500} h={110} at={10} size={36} mono={false}>
      TERRAFORM CORE
    </Box>
    {PROVIDERS.map((p, i) => {
      const x = 60 + i * 196;
      const y = 760;
      return (
        <React.Fragment key={p}>
          <Arrow d={`M540,594 L${x + 88},${y - 6}`} at={20 + i * 5} />
          <Box x={x} y={y} w={176} h={130} at={28 + i * 5} size={25} mono={false}>
            {p}
            <br />
            provider
          </Box>
        </React.Fragment>
      );
    })}
    <Crt lines={OUT.init.slice(0, 4)} at={56} per={6} y={1000} size={30} />
  </Page>
);

const Fork: React.FC = () => (
  <Page n={9} section="SECTION 9" title={HEAD.fork}>
    <Arrow d="M300,500 L300,1500" at={8} />
    <Arrow d="M300,900 C300,1000 700,980 700,1100 L700,1500" at={40} />
    <Box x={110} y={480} w={380} h={100} at={8} size={34}>Terraform</Box>
    <Num n="!" at={30} x={300} y={900} size={64} />
    <Note at={30} y={760}>
      <div style={{ marginLeft: 380, fontSize: 32 }}>
        <b>Aug 2023</b>
        <br />
        License changes from MPL 2.0 to BUSL 1.1
      </div>
    </Note>
    <Box x={110} y={1500} w={380} h={130} at={50} size={30}>
      Terraform
      <br />
      BUSL 1.1
    </Box>
    <Box x={510} y={1500} w={380} h={130} at={56} size={30}>
      OpenTofu
      <br />
      MPL 2.0
    </Box>
    <Fig at={62} y={1680}>
      <b>Fig. 9.1</b> OpenTofu is the open-source fork, run by the Linux Foundation.
    </Fig>
  </Page>
);

const Policy: React.FC = () => (
  <Page n={10} section="SECTION 10" title={HEAD.policy}>
    <Crt lines={OUT.policy} at={10} per={6} y={500} size={30} hi={[3]} hiAt={40} />
    <Stamp at={46} x={230} y={900} text="BLOCKED" />
    <Note at={58} y={1180}>
      A policy reads the plan and stops it: <b>no public buckets.</b>
    </Note>
  </Page>
);

const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const cur = Math.min(TOPICS.length - 1, Math.floor(f / TOPIC_LEN));
  return (
    <Page n={11} section="INDEX" title={["Coming up in", "the series"]}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 470 }}>
        {TOPICS.map(([w, clip], i) => {
          const on = i === cur;
          const shown = i <= cur;
          return (
            <div
              key={w}
              style={{
                display: "flex",
                alignItems: "baseline",
                height: 112,
                padding: "0 18px",
                fontFamily: PLEX,
                fontWeight: on ? 700 : 500,
                fontSize: on ? 58 : 46,
                color: on ? M.paper : M.navy,
                background: on ? M.navy : "transparent",
                opacity: shown ? 1 : 0.18,
                lineHeight: "112px",
              }}
            >
              <span>{w}</span>
              <span style={{ flex: 1, borderBottom: `4px dotted ${on ? M.paper : M.navy}`, margin: "0 18px", opacity: 0.5 }} />
              <span style={{ fontFamily: MONO, fontSize: 36, color: on ? "#FF9A88" : M.red }}>CLIP {clip}</span>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

// Isometric blocks in navy line work, on the manual's grid
const Iso: React.FC<{ cx: number; cy: number; w: number; h: number; d: number; at: number; label: string }> = ({ cx, cy, w, h, d, at, label }) => {
  const f = useCurrentFrame();
  const drop = interpolate(f, [at, at + 12], [-300, 0], { ...CL, easing: BACK });
  const o = ease(f, at, at + 4);
  return (
    <g transform={`translate(0 ${drop})`} opacity={o}>
      <polygon points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx - w},${cy + d}`} fill="#D6CDBB" stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx + w},${cy} ${cx},${cy + h} ${cx},${cy + h + d} ${cx + w},${cy + d}`} fill="#C3B8A2" stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <polygon points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`} fill="#FBF7EE" stroke={M.navy} strokeWidth={5} strokeLinejoin="round" />
      <text x={cx} y={cy + 12} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={30} fill={M.navy}>
        {label}
      </text>
    </g>
  );
};
const Build: React.FC = () => {
  const f = useCurrentFrame();
  const L = [30, 50, 70, 90];
  const second = f >= 116;
  return (
    <Page n={12} section="SECTION 12" title={second ? ["Terraform turns it into", "real infrastructure."] : ["It starts with a few", "lines of code."]}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 470, padding: "20px 28px", border: `4px dashed ${M.navy}`, background: "#FBF7EE" }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 3, color: M.navy, marginBottom: 8 }}>main.tf</div>
        {OUT.code.map((segs, i) => (
          <div key={i} style={{ fontFamily: MONO, fontSize: 28, lineHeight: 1.6, whiteSpace: "pre", opacity: ease(f, L[i] - 12, L[i] - 4) }}>
            {segs.map(([t, tn], j) => (
              <span key={j} style={{ color: tn === "dim" ? "#6F829C" : M.navy, fontWeight: tn === "bold" ? 700 : 500 }}>
                {t}
              </span>
            ))}
          </div>
        ))}
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <Iso cx={540} cy={1330} w={420} h={210} d={40} at={L[0]} label="" />
        <Iso cx={540} cy={1300} w={280} h={140} d={30} at={L[1]} label="" />
        <Iso cx={440} cy={1240} w={70} h={35} d={130} at={L[2]} label="web" />
        <g opacity={ease(f, L[3], L[3] + 4)} transform={`translate(0 ${interpolate(f, [L[3], L[3] + 12], [-300, 0], { ...CL, easing: BACK })})`}>
          <ellipse cx={660} cy={1320} rx={70} ry={24} fill="#C3B8A2" stroke={M.navy} strokeWidth={5} />
          <rect x={590} y={1200} width={140} height={120} fill="#D6CDBB" />
          <path d="M590,1200 L590,1320 M730,1200 L730,1320" stroke={M.navy} strokeWidth={5} />
          <ellipse cx={660} cy={1200} rx={70} ry={24} fill="#FBF7EE" stroke={M.navy} strokeWidth={5} />
          <text x={660} y={1278} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={30} fill={M.navy}>
            db
          </text>
        </g>
      </svg>
      <Note at={L[0] + 8} y={1500}>
        <span style={{ fontFamily: MONO, fontWeight: 700 }}>vpc</span>
      </Note>
      <Note at={L[1] + 8} y={1140}>
        <span style={{ fontFamily: MONO, fontWeight: 700, marginLeft: 800 }}>subnet</span>
      </Note>
    </Page>
  );
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={Grid}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 60, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 24, color: M.navy, letterSpacing: 3 }}>
        <span>OPERATOR'S GUIDE</span>
        <span>16 CLIPS · FOUR SEASONS</span>
      </div>
      <div style={{ position: "absolute", left: 50, top: 230, fontFamily: PLEX, fontWeight: 700, fontSize: 172, letterSpacing: -5, color: M.navy, clipPath: `inset(0 ${(1 - ease(f, 4, 26)) * 100}% 0 0)` }}>TERRAFORM</div>
      <div style={{ position: "absolute", left: 60, top: 470, height: 16, width: 960 * ease(f, 20, 36), background: M.red }} />
      <div style={{ position: "absolute", left: 60, top: 500, height: 16, width: 960 * ease(f, 24, 40), background: M.red }} />
      <div style={{ position: "absolute", left: 56, top: 540, fontFamily: PLEX, fontWeight: 700, fontSize: 150, letterSpacing: -4, color: M.red, opacity: ease(f, 30, 40) }}>Deep Dive</div>
      <div style={{ position: "absolute", left: 60, top: 780 }}>
        <TerraformMark size={240} f={f} at={36} />
      </div>
      <div style={{ position: "absolute", left: 360, top: 800, right: 60, fontFamily: PLEX, fontWeight: 700, fontSize: 96, color: M.navy, transform: `scale(${popIn(f, 56, 12)})`, transformOrigin: "left center" }}>
        Coming soon.
      </div>
      <div style={{ position: "absolute", left: 360, top: 940, right: 60, fontFamily: PLEX, fontSize: 40, lineHeight: 1.3, color: M.navy, opacity: ease(f, 76, 90) }}>
        For engineers and non-engineers alike.
      </div>
      <div style={{ position: "absolute", left: 110, right: 110, bottom: 120, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.navy, opacity: 0.8 * ease(f, 30, 40) }}>{DISCLAIMER}</div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ handle: string }> = ({ handle }) => {
  const f = useCurrentFrame();
  return (
    <Page n={16} section="NEXT">
      <div style={{ position: "absolute", left: 60, right: 60, top: 600, textAlign: "center" }}>
        <div style={{ fontFamily: PLEX, fontWeight: 600, fontSize: 52, color: M.navy, opacity: ease(f, 10, 20) }}>16 clips. Four seasons.</div>
        <div style={{ display: "inline-block", marginTop: 50, padding: "24px 50px", background: M.navy, color: M.paper, fontFamily: PLEX, fontWeight: 700, fontSize: 70, transform: `scale(${popIn(f, 18, 12)})` }}>Follow @{handle}</div>
      </div>
      <div style={{ position: "absolute", left: 110, right: 110, bottom: 120, textAlign: "center", fontFamily: PLEX, fontSize: 24, lineHeight: 1.45, color: M.navy, opacity: 0.8 }}>{DISCLAIMER}</div>
    </Page>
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

export const ManualTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.socialHandle }) => (
  <AbsoluteFill style={{ background: M.paper }}>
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
