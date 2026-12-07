import React from "react";
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CL, EASE_OUT, appear, fadeIn, pop } from "../../components/anim";
import { Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { BRAND, FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { PaletteContext } from "../../palettes";
import {
  Bar,
  ClipChips,
  HAND,
  Label,
  Pill,
  SANS,
  SeasonHeader,
  Signature,
  Sticky,
  T,
  TF_DARK,
  TerraformMark,
  Window,
  typed,
} from "./kit";

// Trailer for the "Terraform Deep Dive" series (content and look from the series draft).
// 7 scenes + follow card, each page slides in from the right like a carousel swipe.
const SCENES = [195, 225, 300, 360, 270, 300, 150];
const TRANSITION = 15;
export const TF_TRAILER_FRAMES =
  SCENES.reduce((a, b) => a + b, 0) - TRANSITION * (SCENES.length - 1) + FOLLOW_FRAMES - FOLLOW_TRANSITION;

const Page: React.FC<{ dark?: boolean; children: React.ReactNode }> = ({ dark, children }) => (
  <AbsoluteFill style={{ backgroundColor: dark ? T.navy : T.cream }}>{children}</AbsoluteFill>
);

// Mono text that types in, coloured token by token
type Tok = [string, string];
const TypedTokens: React.FC<{ tokens: Tok[]; frame: number; from: number; to: number }> = ({ tokens, frame, from, to }) => {
  const total = tokens.reduce((n, [t]) => n + t.length, 0);
  let left = Math.round(interpolate(frame, [from, to], [0, total], CL));
  return (
    <>
      {tokens.map(([t, c], i) => {
        const shown = t.slice(0, Math.max(0, left));
        left -= t.length;
        return (
          <span key={i} style={{ color: c }}>
            {shown}
          </span>
        );
      })}
    </>
  );
};

// ---------- 1 · Cold open: a cloud built by clicking ----------
const SERVERS = [
  { name: "web-1", size: "small" },
  { name: "web-1-copy", size: "large" },
  { name: "web-final", size: "medium" },
  { name: "web-final-v2", size: "??" },
];
const CLICKS = [34, 58, 82, 106];
const ClickOps: React.FC = () => {
  const frame = useCurrentFrame();
  const BTN = { x: 310, y: 420 };
  const t = interpolate(frame, [10, 30], [0, 1], { ...CL, easing: EASE_OUT });
  const cx = interpolate(t, [0, 1], [960, BTN.x]);
  const cy = interpolate(t, [0, 1], [1560, BTN.y]);
  const press = CLICKS.reduce((m, c) => Math.max(m, interpolate(frame, [c - 2, c, c + 4], [0, 1, 0], CL)), 0);
  return (
    <Page>
      <div
        style={{
          position: "absolute",
          top: 250,
          left: 80,
          right: 80,
          height: 640,
          borderRadius: 32,
          backgroundColor: T.paper,
          border: "2px solid #E2DCD0",
          boxShadow: "0 30px 70px rgba(22, 21, 43, 0.12)",
          ...appear(frame, 0, 30),
        }}
      >
        <div style={{ height: 90, display: "flex", alignItems: "center", gap: 12, padding: "0 32px", borderBottom: "2px solid #ECE6DA" }}>
          {["#E0DACE", "#E0DACE", "#E0DACE"].map((c, i) => (
            <div key={i} style={{ width: 18, height: 18, borderRadius: "50%", backgroundColor: c }} />
          ))}
          <div style={{ marginLeft: 16, fontFamily: SANS, fontWeight: 600, fontSize: 30, color: "#8A8598" }}>cloud console</div>
        </div>
        <div
          style={{
            position: "absolute",
            top: 130,
            left: 50,
            padding: "18px 36px",
            borderRadius: 16,
            backgroundColor: T.purple,
            color: "#FFFFFF",
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: 36,
            scale: String(1 - 0.06 * press),
          }}
        >
          + Create server
        </div>
        {SERVERS.map((s, i) => (
          <div
            key={s.name}
            style={{
              position: "absolute",
              top: 260 + Math.floor(i / 2) * 160,
              left: 50 + (i % 2) * 430,
              width: 400,
              height: 130,
              borderRadius: 20,
              backgroundColor: "#FFFFFF",
              border: "2px solid #E2DCD0",
              padding: "20px 26px",
              boxSizing: "border-box",
              scale: String(pop(frame, CLICKS[i] + 3, 14)),
            }}
          >
            <div style={{ fontFamily: "JetBrains Mono", fontWeight: 700, fontSize: 32, color: T.ink }}>{s.name}</div>
            <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 26, color: "#8A8598" }}>
              size: <span style={{ color: i === 3 ? T.red : T.body, fontWeight: 700 }}>{s.size}</span>
            </div>
          </div>
        ))}
      </div>
      {/* cursor */}
      <svg
        width={64}
        height={84}
        viewBox="0 0 40 54"
        style={{ position: "absolute", left: cx, top: cy, scale: String(1 - 0.18 * press), transformOrigin: "0 0", opacity: fadeIn(frame, 8, 6) }}
      >
        <path d="M2,2 L2,44 L12,34.5 L19.5,51 L27,47.5 L19.5,31.5 L33,31.5 Z" fill="#FFFFFF" stroke={T.ink} strokeWidth={3} strokeLinejoin="round" />
      </svg>
      <Sticky frame={frame} at={22} top={1010}>
        Your cloud was built by clicking.
        <div style={{ color: T.purple, opacity: fadeIn(frame, 122, 8), marginTop: 10 }}>That&apos;s the problem.</div>
      </Sticky>
      {CLICKS.map((c) => (
        <Sfx key={c} at={c} src="tick" volume={0.45} dur={10} />
      ))}
      <Sfx at={122} src="denied" volume={0.3} dur={20} />
    </Page>
  );
};

// ---------- 2 · Title ----------
const Title: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Page>
      <div style={{ position: "absolute", top: 330, left: 80 }}>
        <TerraformMark size={230} frame={frame} at={6} />
      </div>
      <Label color={T.purple} style={{ position: "absolute", top: 640, left: 80, ...appear(frame, 36, 20) }}>
        INFRASTRUCTURE AS CODE
      </Label>
      <div
        style={{
          position: "absolute",
          top: 700,
          left: 80,
          right: 60,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 150,
          lineHeight: 0.98,
          letterSpacing: -6,
          color: T.ink,
          ...appear(frame, 46, 40),
        }}
      >
        Terraform
        <br />
        Deep Dive
      </div>
      <div style={{ position: "absolute", top: 1015, left: 80, display: "flex", alignItems: "center", gap: 26, ...appear(frame, 70, 30) }}>
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 150, letterSpacing: -6, color: T.ink, lineHeight: 1 }}>in</span>
        <Pill bg={T.lavender} color={T.pillInk} size={112} style={{ rotate: "-2deg", padding: "4px 40px 14px" }}>
          16 clips
        </Pill>
      </div>
      <div style={{ position: "absolute", top: 1215, left: 80, ...appear(frame, 84, 10) }}>
        <Bar color={T.purple} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 1265,
          left: 80,
          right: 80,
          fontFamily: SANS,
          fontWeight: 400,
          fontSize: 46,
          lineHeight: 1.35,
          color: T.body,
          ...appear(frame, 96, 20),
        }}
      >
        A short-form explainer series on how Terraform really works, for engineers and non-engineers alike.
      </div>
      <Signature frame={frame} at={118} />
      <Sfx at={0} src="whoosh" volume={0.35} dur={25} />
      <Sfx at={30} src="ding" volume={0.35} dur={45} />
    </Page>
  );
};

// ---------- 3 · Season 1: The Basics ----------
const HCL: Tok[] = [
  ["resource ", T.lilac],
  ['"aws_s3_bucket" ', "#9FE3C4"],
  ['"logs"', "#9FE3C4"],
  [" {\n  ", T.cream],
  ["bucket", "#8FB8FF"],
  [" = ", T.cream],
  ['"app-logs"', "#9FE3C4"],
  ["\n}", T.cream],
];
const Season1: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Page dark>
      <SeasonHeader
        frame={frame}
        season={1}
        title="The Basics"
        clips="clips 1–3"
        sub="What Infrastructure as Code is, why it matters, and how Terraform reads your files."
      />
      <Window title="main.tf" top={650} height={290} style={appear(frame, 34, 30)}>
        <TypedTokens tokens={HCL} frame={frame} from={44} to={110} />
      </Window>
      <Sticky frame={frame} at={128} top={1010}>
        Terraform doesn&apos;t follow instructions. It chases a goal.
      </Sticky>
      <ClipChips
        frame={frame}
        at={196}
        top={1330}
        clips={[
          ["01", "Why IaC?"],
          ["02", "Declarative + idempotent"],
          ["03", "HCL anatomy"],
        ]}
      />
      <Sfx at={128} src="whoosh" volume={0.3} dur={25} />
    </Page>
  );
};

// ---------- 4 · Season 2: Inside the Engine ----------
const PROVIDERS = [
  { name: "AWS", x: 80, y: 790 },
  { name: "Cloudflare", x: 405, y: 760 },
  { name: "Google Cloud", x: 735, y: 790 },
  { name: "Azure", x: 80, y: 1030 },
  { name: "GitHub", x: 790, y: 1030 },
];
const CORE = { x: 540, y: 930 };
const PLAN: Tok[] = [
  ["  # aws_db_instance.main must be replaced\n", "#A9A3C4"],
  ["-/+", "#FF8A95"],
  [' resource "aws_db_instance" "main" {\n', T.cream],
  ["    ~", "#F5C46B"],
  [' identifier = "db" -> "db-v2" ', T.cream],
];
const Season2: React.FC = () => {
  const frame = useCurrentFrame();
  const partA = interpolate(frame, [180, 194], [1, 0], CL);
  const partB = fadeIn(frame, 192, 10);
  const forced = fadeIn(frame, 262, 6);
  return (
    <Page dark>
      <SeasonHeader
        frame={frame}
        season={2}
        title="Inside the Engine"
        clips="clips 4–7"
        sub="What happens between typing a command and seeing infrastructure appear."
      />
      {/* A: one core, many provider plugins */}
      <div style={{ opacity: partA }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {PROVIDERS.map((pv, i) => {
            const px = pv.x + 105;
            const py = pv.y + 40;
            const draw = interpolate(frame, [40 + i * 4, 64 + i * 4], [0, 1], { ...CL, easing: EASE_OUT });
            const pulse = ((frame - 70 - i * 9) % 40) / 40;
            return (
              <g key={pv.name}>
                <line
                  x1={CORE.x}
                  y1={CORE.y}
                  x2={CORE.x + (px - CORE.x) * draw}
                  y2={CORE.y + (py - CORE.y) * draw}
                  stroke={T.lilac}
                  strokeWidth={4}
                  strokeDasharray="10 10"
                  opacity={0.7}
                />
                {frame > 70 ? (
                  <circle cx={CORE.x + (px - CORE.x) * pulse} cy={CORE.y + (py - CORE.y) * pulse} r={9} fill={T.lilac} />
                ) : null}
              </g>
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            left: CORE.x - 190,
            top: CORE.y - 70,
            width: 380,
            height: 140,
            borderRadius: 28,
            backgroundColor: T.cream,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            boxShadow: `0 0 50px rgba(184, 166, 254, 0.35)`,
            scale: String(pop(frame, 30, 16)),
          }}
        >
          <TerraformMark size={70} />
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, color: T.ink, lineHeight: 1.05 }}>
            Terraform
            <br />
            Core
          </div>
        </div>
        {PROVIDERS.map((pv, i) => (
          <div
            key={pv.name}
            style={{
              position: "absolute",
              left: pv.x,
              top: pv.y,
              padding: "16px 30px",
              borderRadius: 20,
              backgroundColor: T.navyCard,
              border: `2px solid ${T.lilac}`,
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: 34,
              color: T.cream,
              whiteSpace: "nowrap",
              scale: String(pop(frame, 56 + i * 5, 12)),
            }}
          >
            {pv.name}
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            top: 1130,
            width: "100%",
            textAlign: "center",
            fontFamily: HAND,
            fontWeight: 600,
            fontSize: 46,
            color: T.lilac,
            opacity: fadeIn(frame, 84),
          }}
        >
          each provider is a separate plugin
        </div>
        <Sticky frame={frame} at={104} top={1230}>
          Terraform doesn&apos;t know
          <br />
          what AWS is.
        </Sticky>
      </div>
      {/* B: the plan that replaces a database */}
      <div style={{ opacity: partB }}>
        <Window title="$ terraform plan" top={760} height={380}>
          <div style={{ fontSize: 25 }}>
            <TypedTokens tokens={PLAN} frame={frame} from={198} to={256} />
            <span style={{ color: "#FF8A95", opacity: forced, fontWeight: 700 }}># forces replacement</span>
            {"\n"}
            <span style={{ opacity: fadeIn(frame, 270, 4) }}>{"    }\n\n"}</span>
            <span style={{ color: T.cream, opacity: fadeIn(frame, 282, 4) }}>
              Plan: 1 to add, 0 to change, <span style={{ color: "#FF8A95", fontWeight: 700 }}>1 to destroy.</span>
            </span>
          </div>
        </Window>
        <div style={{ opacity: interpolate(frame, [180, 192], [0, 1], CL) }}>
          <Sticky frame={frame} at={224} top={1210} tilt={1.5}>
            Why did changing one field destroy your database?
          </Sticky>
        </div>
      </div>
      <Sfx at={30} src="ding" volume={0.3} dur={40} />
      <Sfx at={104} src="whoosh" volume={0.3} dur={25} />
      <Sfx at={262} src="denied" volume={0.35} dur={20} />
    </Page>
  );
};

// ---------- 5 · Season 3: Teams & Scale ----------
const Season3: React.FC = () => {
  const frame = useCurrentFrame();
  const err = fadeIn(frame, 96, 4);
  return (
    <Page dark>
      <SeasonHeader
        frame={frame}
        season={3}
        title="Teams & Scale"
        clips="clips 8–11"
        sub="How Terraform holds up when many people and environments share it."
      />
      <Window title="engineer 1" top={640} height={230} style={appear(frame, 24, 30)}>
        <div style={{ fontSize: 23 }}>
          <span style={{ color: T.lilac }}>{typed("$ terraform apply", frame, 30, 44)}</span>
          {"\n"}
          <span style={{ color: "#A9A3C4", opacity: fadeIn(frame, 54, 4) }}>Acquiring state lock. This may take a few moments...</span>
          {"\n"}
          <span style={{ color: "#7FE0B0", opacity: fadeIn(frame, 150, 4) }}>Apply complete! Resources: 1 added, 0 changed, 0 destroyed.</span>
        </div>
      </Window>
      <Window
        title="engineer 2"
        top={900}
        height={230}
        style={{ ...appear(frame, 32, 30), borderColor: err > 0.5 ? "#FF6B7A" : "#34315E" }}
      >
        <div style={{ fontSize: 23 }}>
          <span style={{ color: T.lilac }}>{typed("$ terraform apply", frame, 46, 60)}</span>
          {"\n"}
          <span style={{ color: "#A9A3C4", opacity: fadeIn(frame, 72, 4) }}>Acquiring state lock. This may take a few moments...</span>
          {"\n"}
          <span style={{ color: "#FF8A95", fontWeight: 700, opacity: err }}>Error: Error acquiring the state lock</span>
        </div>
      </Window>
      {/* the lock */}
      <svg
        width={84}
        height={100}
        viewBox="0 0 44 52"
        style={{ position: "absolute", right: 104, top: 982, scale: String(pop(frame, 92, 14)) }}
      >
        <rect x={4} y={22} width={36} height={28} rx={6} fill={T.lilac} />
        <path d="M12,22 V14 a10,10 0 0 1 20,0 V22" fill="none" stroke={T.lilac} strokeWidth={6} />
        <circle cx={22} cy={35} r={4} fill={T.navy} />
      </svg>
      <Sticky frame={frame} at={118} top={1200}>
        Two engineers ran apply at the same time…
      </Sticky>
      <ClipChips
        frame={frame}
        at={186}
        top={1480}
        clips={[
          ["08", "Remote state + locking"],
          ["09", "Modules"],
          ["10", "count vs for_each"],
          ["11", "Environments"],
        ]}
      />
      <Sfx at={96} src="denied" volume={0.35} dur={20} />
      <Sfx at={118} src="whoosh" volume={0.3} dur={25} />
    </Page>
  );
};

// ---------- 6 · Season 4: Production Reality ----------
const STATE: Tok[] = [
  ["…\n", "#A9A3C4"],
  ['"type"', "#8FB8FF"],
  [": ", T.cream],
  ['"aws_db_instance"', "#9FE3C4"],
  [",\n", T.cream],
  ['"attributes"', "#8FB8FF"],
  [": {\n  ", T.cream],
  ['"username"', "#8FB8FF"],
  [": ", T.cream],
  ['"admin"', "#9FE3C4"],
  [",\n  ", T.cream],
];
const HOOKS = [
  { at: 70, to: 150, text: <>Your passwords are sitting<br />in plain text.</> },
  { at: 150, to: 214, text: <>Someone changed prod by hand.<br />Now what?</> },
  { at: 214, to: 400, text: <>Why did Terraform get forked?</> },
];
const Season4: React.FC = () => {
  const frame = useCurrentFrame();
  const leak = fadeIn(frame, 56, 6);
  return (
    <Page dark>
      <SeasonHeader
        frame={frame}
        season={4}
        title="Production Reality"
        clips="clips 12–16"
        sub="Drift, secrets, guardrails and pipelines: running Terraform for real."
      />
      <Window title="terraform.tfstate" top={760} height={350} style={appear(frame, 24, 30)}>
        <div style={{ fontSize: 28 }}>
          <TypedTokens tokens={STATE} frame={frame} from={30} to={50} />
          <span
            style={{
              opacity: leak,
              backgroundColor: `rgba(229, 72, 77, ${0.35 * leak})`,
              borderRadius: 6,
              padding: "2px 6px",
            }}
          >
            <span style={{ color: "#8FB8FF" }}>&quot;password&quot;</span>: <span style={{ color: "#FF8A95", fontWeight: 700 }}>&quot;Sup3rS3cret!&quot;</span>
          </span>
        </div>
      </Window>
      {HOOKS.map((h, i) => (
        <div key={h.at} style={{ opacity: interpolate(frame, [h.to - 6, h.to], [1, 0], CL) }}>
          <Sticky frame={frame} at={h.at} top={1170} tilt={i % 2 === 0 ? -2 : 1.5}>
            {h.text}
          </Sticky>
        </div>
      ))}
      <ClipChips
        frame={frame}
        at={236}
        top={1440}
        clips={[
          ["12", "Drift + import + moved"],
          ["13", "Secrets in state"],
          ["14", "Policy as code"],
          ["15", "CI/CD"],
          ["16", "OpenTofu"],
        ]}
      />
      {HOOKS.map((h) => (
        <Sfx key={h.at} at={h.at} src="whoosh" volume={0.28} dur={25} />
      ))}
      <Sfx at={56} src="denied" volume={0.35} dur={20} />
    </Page>
  );
};

// ---------- 7 · What's inside ----------
const ROWS: [string, string, string][] = [
  ["01", "The Basics", "3 clips"],
  ["02", "Inside the Engine", "4 clips"],
  ["03", "Teams & Scale", "4 clips"],
  ["04", "Production Reality", "5 clips"],
];
const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Page>
      <div style={{ position: "absolute", top: 200, left: 80, display: "flex", alignItems: "center", gap: 22, ...appear(frame, 2, 20) }}>
        <TerraformMark size={64} />
        <Label color={T.purple}>COMING SOON</Label>
      </div>
      <div
        style={{
          position: "absolute",
          top: 300,
          left: 80,
          right: 60,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: 120,
          lineHeight: 0.98,
          letterSpacing: -5,
          color: T.ink,
          ...appear(frame, 8, 30),
        }}
      >
        Terraform
        <br />
        Deep Dive
      </div>
      <div style={{ position: "absolute", top: 560, left: 80, display: "flex", alignItems: "center", gap: 22, ...appear(frame, 12, 20) }}>
        <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 120, letterSpacing: -5, color: T.ink, lineHeight: 1 }}>in</span>
        <Pill bg={T.lavender} color={T.pillInk} size={92} style={{ rotate: "-2deg", padding: "2px 34px 12px" }}>
          16 clips
        </Pill>
      </div>
      {/* notebook card */}
      <div
        style={{
          position: "absolute",
          top: 760,
          left: 110,
          right: 80,
          padding: "34px 44px 30px 60px",
          borderRadius: 34,
          backgroundColor: T.paper,
          boxShadow: "0 30px 70px rgba(22, 21, 43, 0.14)",
          ...appear(frame, 16, 30),
        }}
      >
        {[0, 1, 2, 3, 4].map((r) => (
          <div
            key={r}
            style={{
              position: "absolute",
              left: -26,
              top: 70 + r * 82,
              width: 52,
              height: 22,
              borderRadius: 11,
              border: `5px solid ${T.ink}`,
              backgroundColor: T.cream,
            }}
          />
        ))}
        <div style={{ fontFamily: HAND, fontWeight: 600, fontSize: 60, color: T.purple, marginBottom: 6 }}>what&apos;s inside</div>
        {ROWS.map(([n, name, count], i) => (
          <div
            key={n}
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 24,
              padding: "20px 0",
              borderBottom: i < ROWS.length - 1 ? "3px dashed #DCD5C8" : "none",
              ...appear(frame, 26 + i * 8, 16),
            }}
          >
            <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, color: T.purple, width: 52 }}>{n}</span>
            <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40, color: T.ink, flex: 1 }}>{name}</span>
            <span style={{ fontFamily: HAND, fontWeight: 600, fontSize: 50, color: T.purple }}>{count}</span>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: 1360, left: 80, right: 80, display: "flex", alignItems: "center", gap: 24, ...appear(frame, 70, 20) }}>
        <Bar color={T.purple} />
        <span style={{ fontFamily: HAND, fontWeight: 600, fontSize: 64, color: T.purple }}>follow so you don&apos;t miss clip 01</span>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 120,
          left: 80,
          right: 80,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1.4,
          color: "#8A8598",
          opacity: fadeIn(frame, 20),
        }}
      >
        Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp.
      </div>
      {ROWS.map((_, i) => (
        <Sfx key={i} at={26 + i * 8} src="tick" volume={0.35} dur={10} />
      ))}
    </Page>
  );
};

export const TerraformTrailer: React.FC<{ handle?: string }> = ({ handle = BRAND.handle }) => {
  const swipe = () => slide({ direction: "from-right" });
  const timing = linearTiming({ durationInFrames: TRANSITION, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const scenes = [ClickOps, Title, Season1, Season2, Season3, Season4, Outro];
  return (
    <PaletteContext.Provider value={TF_DARK}>
      <AbsoluteFill style={{ backgroundColor: T.navy }}>
        <TransitionSeries>
          {scenes.map((Scene, i) => (
            <React.Fragment key={i}>
              {i > 0 ? <TransitionSeries.Transition presentation={swipe()} timing={timing} /> : null}
              <TransitionSeries.Sequence name={Scene.name || `Scene ${i + 1}`} durationInFrames={SCENES[i]}>
                <Scene />
              </TransitionSeries.Sequence>
            </React.Fragment>
          ))}
          <TransitionSeries.Transition presentation={swipe()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
          <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
            <AbsoluteFill style={{ backgroundColor: T.navy }}>
              <FollowCard handle={handle} heading="FOLLOW FOR TERRAFORM DEEP DIVE" />
            </AbsoluteFill>
          </TransitionSeries.Sequence>
        </TransitionSeries>
        <Audio
          name="Music bed"
          src={staticFile("audio/music.wav")}
          volume={(f) =>
            interpolate(f, [0, 20, TF_TRAILER_FRAMES - 50, TF_TRAILER_FRAMES], [0, 0.42, 0.42, 0], CL)
          }
        />
      </AbsoluteFill>
    </PaletteContext.Provider>
  );
};
