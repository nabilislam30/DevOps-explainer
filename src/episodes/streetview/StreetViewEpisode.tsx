import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";
import { CL, appear, fadeIn, pop } from "../../components/anim";
import { Caption } from "../../components/Caption";
import { CaseClosed } from "../../components/CaseClosed";
import { EpisodeShell, Sfx } from "../../components/EpisodeShell";
import { FollowCard } from "../../components/FollowCard";
import { Lock } from "../../components/Icons";
import { Nope, Panel, Tag, Tick } from "../../components/Kit";
import { SceneHeader } from "../../components/SceneHeader";
import { PaletteName, usePalette, withAlpha } from "../../palettes";
import { DISPLAY, MONO } from "../../theme";

// CASE FILE #007 · "How Google blurs faces and number plates on Street View"
// Sources: Frome et al., "Large-scale Privacy Protection in Google Street View", ICCV 2009 (Google Research);
// Google Street View privacy & imagery policy pages; Google Maps Help "Blur Street View imagery".
// 7 scenes, 6 × 15-frame transitions → 1890 − 90 = 1800 frames = 60s @ 30fps
const T = () => linearTiming({ durationInFrames: 15 });
const CAP = 1250;

// ---------- the street (viewBox 900 × 520) ----------
type Box = { x: number; y: number; w: number; h: number; kind: "face" | "plate"; real: boolean };
const BOXES: Box[] = [
  { x: 662, y: 132, w: 76, h: 76, kind: "face", real: false }, // round shop sign
  { x: 384, y: 196, w: 66, h: 76, kind: "face", real: false }, // face on a poster
  { x: 216, y: 258, w: 68, h: 74, kind: "face", real: true }, // Yusuf
  { x: 526, y: 449, w: 58, h: 27, kind: "plate", real: true }, // number plate
  { x: 722, y: 460, w: 44, h: 44, kind: "plate", real: false }, // tyre
];
const SW = 940;
const SH = (SW / 900) * 520;

const Street: React.FC<{
  blurFace?: number;
  blurPlate?: number;
  blurHouse?: number;
  children?: React.ReactNode;
  scan?: { x: number; y: number } | null;
  uid: string;
}> = ({ blurFace = 0, blurPlate = 0, blurHouse = 0, children, scan, uid }) => {
  const p = usePalette();
  return (
    <svg width={SW} height={SH} viewBox="0 0 900 520" style={{ borderRadius: 24, overflow: "hidden", display: "block" }}>
      <defs>
        <filter id={`bf-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={blurFace * 7} />
        </filter>
        <filter id={`bp-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={blurPlate * 5} />
        </filter>
        <filter id={`bh-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={blurHouse * 9} />
        </filter>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7EB6F0" />
          <stop offset="1" stopColor="#CFE4F7" />
        </linearGradient>
      </defs>
      <rect width={900} height={520} fill={`url(#sky-${uid})`} />
      {/* Yusuf's house */}
      <g filter={blurHouse > 0 ? `url(#bh-${uid})` : undefined}>
        <rect x={30} y={150} width={280} height={260} fill="#C98B6B" />
        <polygon points="20,155 170,70 320,155" fill="#8B4A3A" />
        <rect x={60} y={200} width={70} height={60} fill="#E8F1F8" stroke="#6E4434" strokeWidth={5} />
        <rect x={200} y={200} width={70} height={60} fill="#E8F1F8" stroke="#6E4434" strokeWidth={5} />
        <rect x={140} y={300} width={56} height={110} fill="#5A3A2E" />
      </g>
      {/* shop with a poster */}
      <rect x={330} y={130} width={240} height={280} fill="#9AA7B8" />
      <rect x={370} y={180} width={94} height={130} fill="#F2EFE6" stroke="#3B4452" strokeWidth={4} />
      <circle cx={417} cy={232} r={22} fill="#E2B48C" />
      <rect x={392} y={262} width={50} height={36} rx={10} fill="#4C7BD9" />
      <rect x={480} y={190} width={70} height={110} fill="#2F3A4A" />
      {/* building with a round sign */}
      <rect x={590} y={110} width={290} height={300} fill="#7D8899" />
      <circle cx={700} cy={170} r={34} fill="#F5D0A0" stroke="#3B4452" strokeWidth={5} />
      <rect x={752} y={120} width={118} height={44} rx={4} fill="#FFFFFF" stroke="#111111" strokeWidth={3} />
      <text x={811} y={142} textAnchor="middle" fontFamily={DISPLAY} fontWeight={700} fontSize={15} fill="#111111">WILMSLOW ROAD</text>
      <text x={811} y={157} textAnchor="middle" fontFamily={DISPLAY} fontSize={11} fill="#B3261E">MANCHESTER</text>
      <rect x={620} y={240} width={60} height={60} fill="#CFE0EE" />
      <rect x={760} y={240} width={60} height={60} fill="#CFE0EE" />
      {/* pavement + road */}
      <rect x={0} y={410} width={900} height={30} fill="#B9BEC6" />
      <rect x={0} y={440} width={900} height={80} fill="#3E434B" />
      <rect x={60} y={476} width={80} height={8} fill="#E9E9E9" />
      <rect x={260} y={476} width={80} height={8} fill="#E9E9E9" />
      {/* Yusuf: friendly flat-illustration style */}
      <g>
        <rect x={236} y={384} width={12} height={24} rx={5} fill="#2B2F3A" />
        <rect x={252} y={384} width={12} height={24} rx={5} fill="#2B2F3A" />
        <ellipse cx={242} cy={409} rx={9} ry={4} fill="#1A1A1A" />
        <ellipse cx={258} cy={409} rx={9} ry={4} fill="#1A1A1A" />
        <path d="M228 342 Q216 362 219 382" stroke="#2F6FD6" strokeWidth={12} strokeLinecap="round" fill="none" />
        <path d="M272 342 Q284 362 281 382" stroke="#2F6FD6" strokeWidth={12} strokeLinecap="round" fill="none" />
        <circle cx={219} cy={385} r={6} fill="#F2C9A5" />
        <circle cx={281} cy={385} r={6} fill="#F2C9A5" />
        <path d="M224 390 V352 Q224 329 250 329 Q276 329 276 352 V390 Z" fill="#2F6FD6" />
        <path d="M235 331 Q250 344 265 331" stroke="#6E9DEB" strokeWidth={4} fill="none" strokeLinecap="round" />
        <line x1={245} y1={339} x2={245} y2={354} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
        <line x1={255} y1={339} x2={255} y2={354} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
        <rect x={244} y={318} width={12} height={13} fill="#E8B892" />
        <g filter={blurFace > 0 ? `url(#bf-${uid})` : undefined}>
          <circle cx={224} cy={298} r={5} fill="#EDBF99" />
          <circle cx={276} cy={298} r={5} fill="#EDBF99" />
          <ellipse cx={250} cy={296} rx={26} ry={27} fill="#F2C9A5" />
          <path d="M225 301 Q228 325 250 327 Q272 325 275 301 Q271 315 262 319 Q250 323 238 319 Q229 315 225 301 Z" fill="#7A5541" />
          <path d="M224 289 Q225 266 250 264 Q275 266 276 289 Z" fill="#FFFFFF" />
          <path d="M224 289 H276" stroke="#DDE2E8" strokeWidth={3} />
          <path d="M236 291 Q241 288.5 246 291 M254 291 Q259 288.5 264 291" stroke="#5A3E2C" strokeWidth={2} fill="none" strokeLinecap="round" />
          <ellipse cx={241} cy={298} rx={4.2} ry={4.6} fill="#FFFFFF" />
          <ellipse cx={259} cy={298} rx={4.2} ry={4.6} fill="#FFFFFF" />
          <circle cx={241.6} cy={298.6} r={2.7} fill="#2B1D16" />
          <circle cx={259.6} cy={298.6} r={2.7} fill="#2B1D16" />
          <circle cx={242.6} cy={297.3} r={0.9} fill="#FFFFFF" />
          <circle cx={260.6} cy={297.3} r={0.9} fill="#FFFFFF" />
          <path d="M250 301 Q248 305 251 306" stroke="#D9A07E" strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <circle cx={233} cy={307} r={4} fill="#F29A8E" opacity={0.45} />
          <circle cx={267} cy={307} r={4} fill="#F29A8E" opacity={0.45} />
          <path d="M243 310 Q250 317 257 310" stroke="#8C3B2E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* parked car: modern hatchback at the kerb, seen from the back corner (no badges) */}
      <ellipse cx={655} cy={491} rx={140} ry={7} fill="rgba(0,0,0,0.28)" />
      <path d="M585 432 L600 404 Q606 396 618 395 L705 393 Q722 393 734 404 L760 428 Q780 432 786 446 L788 470 Q788 482 778 484 L585 484 Z" fill="#3A4B63" />
      <path d="M525 440 Q526 428 538 426 L585 424 L585 484 L530 484 Q524 484 524 476 Z" fill="#2E3D52" />
      <path d="M538 426 L552 404 Q556 398 566 398 L600 397 L585 424 Z" fill="#141B26" />
      <path d="M606 426 L618 402 L662 400 L662 426 Z" fill="#141B26" />
      <path d="M668 400 L706 399 Q718 400 727 409 L742 426 L668 426 Z" fill="#141B26" />
      <path d="M622 405 L640 404" stroke="rgba(255,255,255,0.25)" strokeWidth={3} strokeLinecap="round" />
      <rect x={530} y={436} width={52} height={7} rx={3} fill="#FF4A4A" />
      <rect x={585} y={434} width={14} height={7} rx={3} fill="#FF4A4A" />
      <line x1={664} y1={428} x2={664} y2={480} stroke="#2E3D52" strokeWidth={2} />
      <ellipse cx={750} cy={420} rx={7} ry={5} fill="#2E3D52" />
      <path d="M778 446 L788 450" stroke="#CFE8FF" strokeWidth={4} strokeLinecap="round" />
      <rect x={524} y={476} width={62} height={9} rx={4} fill="#253244" />
      <circle cx={612} cy={482} r={17} fill="#151515" />
      <circle cx={612} cy={482} r={9} fill="#AEB6C0" />
      <circle cx={744} cy={482} r={17} fill="#151515" />
      <circle cx={744} cy={482} r={9} fill="#AEB6C0" />
      <g filter={blurPlate > 0 ? `url(#bp-${uid})` : undefined}>
        <rect x={532} y={455} width={46} height={15} rx={2} fill="#F7D33B" />
        <text x={555} y={466} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={8.5} fill="#111">
          QX12 ABC
        </text>
      </g>
      {scan ? <rect x={scan.x} y={scan.y} width={96} height={96} fill={withAlpha(p.accent, 0.12)} stroke={p.accent} strokeWidth={5} /> : null}
      {children}
    </svg>
  );
};

const StreetViewCar: React.FC<{ x: number; flash: number }> = ({ x, flash }) => (
  <svg width={260} height={190} viewBox="0 0 260 190" style={{ position: "absolute", left: x, top: 0 }}>
    <rect x={126} y={10} width={8} height={84} fill="#3A3A3A" />
    <circle cx={130} cy={14} r={20} fill="#1E1E1E" stroke="#D9D9D9" strokeWidth={4} />
    {[0, 1, 2, 3].map((i) => (
      <circle key={i} cx={130 + Math.cos(i * 1.6) * 11} cy={14 + Math.sin(i * 1.6) * 11} r={4} fill={flash > 0 ? "#FFFFFF" : "#5B9BFF"} />
    ))}
    <path d="M14 150 L16 132 Q18 122 30 120 L70 114 Q96 92 130 90 L178 90 Q204 92 222 110 L240 124 Q248 130 248 142 V152 Q248 158 242 158 H20 Q14 158 14 150 Z" fill="#F4F4F4" stroke="#CFCFCF" strokeWidth={2} />
    <path d="M82 114 Q100 98 128 96 L150 96 L150 114 Z" fill="#1E2A38" />
    <path d="M156 96 H178 Q198 98 212 112 L214 114 H156 Z" fill="#1E2A38" />
    <line x1={153} y1={116} x2={153} y2={154} stroke="#CFCFCF" strokeWidth={2} />
    <path d="M236 128 L246 134" stroke="#9AD0FF" strokeWidth={4} strokeLinecap="round" />
    <rect x={14} y={128} width={8} height={10} rx={2} fill="#FF4A4A" />
    <text x={150} y={142} textAnchor="middle" fontFamily={DISPLAY} fontWeight={700} fontSize={15} fill="#4A4A4A">
      Google Street View
    </text>
    <circle cx={62} cy={158} r={19} fill="#1A1A1A" />
    <circle cx={62} cy={158} r={10} fill="#BFC5CC" />
    <circle cx={200} cy={158} r={19} fill="#1A1A1A" />
    <circle cx={200} cy={158} r={10} fill="#BFC5CC" />
  </svg>
);

// ---------- 1 · Hook ----------
const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const ONLINE = 125;
  const carX = interpolate(f, [10, 118], [-300, 1100], CL);
  const blur = interpolate(f, [150, 178], [0, 1], CL);
  const online = f >= ONLINE;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: p.accent }}>
        {online ? "MONTHS LATER · ONLINE" : "WILMSLOW ROAD, MANCHESTER"}
      </div>
      <div style={{ position: "absolute", left: 70, top: 420, ...appear(f, 0, 30) }}>
        <div style={{ position: "relative", borderRadius: 30, padding: online ? 14 : 0, backgroundColor: online ? p.panel2 : "transparent" }}>
          {online ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 6px 12px", fontFamily: MONO, fontSize: 24, color: p.ink }}>
              <div style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: p.accent }} /> Street View
            </div>
          ) : null}
          <div style={{ scale: online ? String((SW - 28) / SW) : "1", transformOrigin: "top left" }}>
            <Street uid="hook" blurFace={blur} blurPlate={blur} />
          </div>
        </div>
        {!online ? (
          <div style={{ position: "absolute", left: 0, top: SH - 180, width: SW, height: 180, overflow: "hidden" }}>
            <StreetViewCar x={carX} flash={Math.floor(f / 6) % 2} />
          </div>
        ) : null}
      </div>
      <div style={{ position: "absolute", top: 1030, width: "100%", display: "flex", justifyContent: "center", gap: 20, opacity: fadeIn(f, 180) }}>
        <Tag color={p.accent} ink={p.accentInk} size={26}>
          FACE · BLURRED
        </Tag>
        <Tag color={p.accent} ink={p.accentInk} size={26}>
          NUMBER PLATE · BLURRED
        </Tag>
      </div>

      <Caption from={8} to={ONLINE - 4} top={CAP}>
        A Google Street View car drives down Wilmslow Road, in Manchester.
      </Caption>
      <Caption from={ONLINE} to={222} top={CAP}>
        Months later, the street is online, but Yusuf&apos;s <b style={{ color: p.accent }}>face</b> and <b style={{ color: p.accent }}>number plate</b> are blurred.
      </Caption>
      <Caption from={225} to={298} top={CAP} size={84} weight={700}>
        Who did that?
      </Caption>
      <Sfx at={10} src="whoosh" volume={0.45} />
      {[30, 50, 70, 90].map((a) => (
        <Sfx key={a} at={a} src="click" volume={0.25} dur={6} />
      ))}
      <Sfx at={ONLINE} src="notify" volume={0.4} dur={20} />
      <Sfx at={225} src="boom" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- 2 · Fully automatic ----------
const Thumb: React.FC<{ blurred: boolean }> = ({ blurred }) => (
  <svg width={150} height={100} viewBox="0 0 150 100">
    <rect width={150} height={100} rx={10} fill="#9DC3EC" />
    <rect y={70} width={150} height={30} fill="#3E434B" />
    <g style={{ filter: blurred ? "blur(4px)" : undefined }}>
      <circle cx={45} cy={46} r={14} fill="#E2B48C" />
      <rect x={90} y={78} width={44} height={12} fill="#F7D33B" />
    </g>
  </svg>
);
const AutoScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const MISS = 125;
  return (
    <AbsoluteFill>
      <SceneHeader label="NO ONE BY HAND" color={p.accent} title="Fully automatic" />
      {/* conveyor through the blurring system */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 520, height: 140, overflow: "hidden" }}>
        {Array.from({ length: 8 }, (_, i) => {
          const x = ((i * 190 + f * 4) % 1520) - 220;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 20 }}>
              <Thumb blurred={x > 470} />
            </div>
          );
        })}
      </div>
      <Panel x={420} y={490} w={240} h={200} at={4} color={p.accent} glow={0.6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 6 }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: p.accent }}>BLUR</div>
          <div style={{ fontFamily: DISPLAY, fontSize: 24, color: p.muted }}>every image</div>
        </div>
      </Panel>

      {/* ready-made detectors miss faces */}
      <Panel x={80} y={760} w={920} h={330} at={MISS - 10} color={p.line}>
        <div style={{ padding: "22px 30px" }}>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: p.muted }}>READY-MADE FACE DETECTORS</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
            {[true, false, true, false, true].map((found, i) => (
              <div key={i} style={{ position: "relative", width: 130, height: 130, borderRadius: 65, backgroundColor: "#E2B48C", opacity: fadeIn(f, MISS + i * 6) }}>
                <div style={{ position: "absolute", left: 38, top: 50, width: 12, height: 12, borderRadius: 6, backgroundColor: "#2B1D16" }} />
                <div style={{ position: "absolute", right: 38, top: 50, width: 12, height: 12, borderRadius: 6, backgroundColor: "#2B1D16" }} />
                <div style={{ position: "absolute", right: -10, bottom: -10, scale: String(pop(f, MISS + 30 + i * 6, 10)) }}>
                  {found ? <Tick size={52} color={p.safe} /> : <Nope size={52} color={p.danger} ink="#FFFFFF" />}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>
      <div style={{ position: "absolute", top: 1120, width: "100%", textAlign: "center", opacity: fadeIn(f, MISS + 70) }}>
        <Tag color={p.accent} ink={p.accentInk} size={28}>
          SO GOOGLE BUILT ITS OWN
        </Tag>
      </div>

      <Caption from={8} to={MISS - 4} top={CAP}>
        No one by hand. Google blurs <b style={{ color: p.accent }}>every Street View image</b> automatically.
      </Caption>
      <Caption from={MISS} to={238} top={CAP}>
        Ready-made face detectors missed too many, so Google&apos;s researchers <b style={{ color: p.accent }}>built their own.</b>
      </Caption>
      <Sfx at={4} src="whoosh" volume={0.35} />
      <Sfx at={MISS + 42} src="denied" volume={0.35} dur={14} />
      <Sfx at={MISS + 70} src="ding" volume={0.4} dur={40} />
    </AbsoluteFill>
  );
};

// ---------- flag boxes drawn on the street ----------
const FlagBoxes: React.FC<{ show: number[]; verdict?: number[]; fade?: number }> = ({ show, verdict = [], fade = 0 }) => {
  const f = useCurrentFrame();
  const p = usePalette();
  return (
    <>
      {BOXES.map((b, i) => {
        if (f < show[i]) return null;
        const decided = verdict[i] !== undefined && f >= verdict[i];
        const dropped = decided && !b.real;
        const color = decided ? (b.real ? p.safe : p.muted) : p.danger;
        const gone = dropped ? interpolate(f, [verdict[i] + 10, verdict[i] + 24], [1, 0], CL) : 1;
        const k = pop(f, show[i], 10);
        return (
          <g key={i} opacity={gone * (1 - fade)} transform={`translate(${b.x + b.w / 2} ${b.y + b.h / 2}) scale(${0.6 + 0.4 * k}) translate(${-b.x - b.w / 2} ${-b.y - b.h / 2})`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={withAlpha(color, 0.12)} stroke={color} strokeWidth={5} strokeDasharray={decided ? undefined : "10 6"} rx={6} />
            <rect x={b.x} y={b.y - 26} width={decided ? 70 : 30} height={24} rx={5} fill={color} />
            <text x={b.x + (decided ? 35 : 15)} y={b.y - 8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={17} fill="#06080D">
              {decided ? (b.real ? "KEEP" : "DROP") : "?"}
            </text>
          </g>
        );
      })}
    </>
  );
};

// ---------- 3 · Step 1: catch everything ----------
const SHOW = [55, 85, 115, 140, 158];
const CatchScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const t = interpolate(f, [15, 175], [0, 1], CL);
  const rows = 5;
  const r = Math.min(rows - 1, Math.floor(t * rows));
  const within = t * rows - r;
  const scan = f < 178 ? { x: within * 804, y: 20 + r * 100 } : null;
  const flagged = SHOW.filter((s) => f >= s).length;
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 1 · CATCH EVERYTHING" color={p.accent} title="Be paranoid" />
      <div style={{ position: "absolute", left: 70, top: 470, ...appear(f, 0, 30) }}>
        <Street uid="catch" scan={scan}>
          <FlagBoxes show={SHOW} />
        </Street>
      </div>
      <div style={{ position: "absolute", top: 1050, width: "100%", display: "flex", justifyContent: "center", gap: 18, alignItems: "center" }}>
        <Tag color={p.danger} ink="#FFFFFF" size={30}>
          FLAGGED: {flagged}
        </Tag>
        <div style={{ fontFamily: DISPLAY, fontSize: 32, color: p.muted, opacity: fadeIn(f, 180) }}>a sign, a poster, a tyre…</div>
      </div>
      <Caption from={8} to={165} top={CAP}>
        A detector scans each image, <b style={{ color: p.accent }}>piece by piece.</b>
      </Caption>
      <Caption from={167} to={328} top={CAP}>
        It flags anything that might be a face or a plate, <b style={{ color: p.danger }}>even if it&apos;s wrong.</b>
      </Caption>
      {SHOW.map((s) => (
        <Sfx key={s} at={s} src="tick" volume={0.4} dur={8} />
      ))}
    </AbsoluteFill>
  );
};

// ---------- 4 · Step 2: clean up ----------
const VERDICT = [80, 105, 165, 185, 130];
const CleanScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const BLUR = 215;
  const blur = interpolate(f, [BLUR, BLUR + 24], [0, 1], CL);
  return (
    <AbsoluteFill>
      <SceneHeader label="STEP 2 · CLEAN UP" color={p.accent} title="Drop false alarms" />
      <div style={{ position: "absolute", left: 70, top: 470 }}>
        <Street uid="clean" blurFace={blur} blurPlate={blur}>
          <FlagBoxes show={[0, 0, 0, 0, 0]} verdict={VERDICT} fade={interpolate(f, [BLUR, BLUR + 20], [0, 1], CL)} />
        </Street>
      </div>
      <Panel x={160} y={1030} w={760} h={110} at={30} color={p.accent}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 18 }}>
          <Tag color={p.accent} ink={p.accentInk} size={26}>
            SECOND CHECK
          </Tag>
          <div style={{ fontFamily: DISPLAY, fontSize: 32, color: p.ink }}>uses street-scene clues</div>
        </div>
      </Panel>
      <Caption from={8} to={150} top={CAP}>
        Then a fast second check throws out the <b style={{ color: p.accent }}>false alarms</b>…
      </Caption>
      <Caption from={152} to={298} top={CAP}>
        …using clues about street scenes that the first detector doesn&apos;t have.
      </Caption>
      {VERDICT.map((v, i) => (
        <Sfx key={i} at={v} src={BOXES[i].real ? "ding" : "denied"} volume={0.3} dur={BOXES[i].real ? 30 : 12} />
      ))}
      <Sfx at={BLUR} src="whoosh" volume={0.4} />
    </AbsoluteFill>
  );
};

// ---------- 5 · Results ----------
const ResultsScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const bar = (top: number, at: number, label: string, value: string, lo: number, hi: number) => {
    const t = interpolate(f, [at, at + 40], [0, 1], CL);
    return (
      <div style={{ position: "absolute", left: 80, right: 80, top, opacity: fadeIn(f, at - 6) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: p.ink }}>{label}</div>
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 52, color: p.accent }}>{value}</div>
        </div>
        <div style={{ position: "relative", marginTop: 14, height: 40, borderRadius: 20, backgroundColor: p.panel2, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lo * t}%`, backgroundColor: p.accent, borderRadius: 20 }} />
          {hi > lo ? <div style={{ position: "absolute", left: `${lo * t}%`, top: 0, bottom: 0, width: `${(hi - lo) * t}%`, backgroundColor: withAlpha(p.accent, 0.45) }} /> : null}
        </div>
      </div>
    );
  };
  const PLATE = 150;
  return (
    <AbsoluteFill>
      <SceneHeader label="GOOGLE'S OWN TESTS" color={p.accent} title="How well?" sub="GOOGLE RESEARCH · 2009" />
      {bar(500, 20, "Faces blurred", "89%+", 89, 89)}
      {bar(680, 50, "Number plates blurred", "94–96%", 94, 96)}

      <div style={{ position: "absolute", top: 880, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: fadeIn(f, PLATE) }}>
        <div style={{ display: "flex", gap: 6, padding: "10px 18px", borderRadius: 10, backgroundColor: "#F7D33B" }}>
          {"QX1·····".split("").map((c, i) => (
            <div key={i} style={{ width: 52, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 64, color: "#111", filter: i < 3 ? undefined : "blur(7px)", opacity: i === 3 ? 0 : 1 }}>
              {i < 3 ? c : "X"}
            </div>
          ))}
        </div>
        <Tag color={p.accent} ink={p.accentInk} size={26} style={{ opacity: fadeIn(f, PLATE + 20) }}>
          3 CHARACTERS READABLE = STILL COUNTS AS READABLE
        </Tag>
      </div>
      <Caption from={8} to={PLATE - 4} top={CAP}>
        In Google&apos;s tests, it blurred <b style={{ color: p.accent }}>more than 89% of faces</b> and <b style={{ color: p.accent }}>94–96% of number plates.</b>
      </Caption>
      <Caption from={PLATE} to={268} top={CAP}>
        A plate counted as readable if just <b style={{ color: p.accent }}>three characters</b> could be made out.
      </Caption>
      <Sfx at={20} src="whoosh" volume={0.35} />
      <Sfx at={50} src="whoosh" volume={0.35} />
      <Sfx at={PLATE} src="tick" volume={0.4} dur={10} />
    </AbsoluteFill>
  );
};

// ---------- 6 · Safety net + verdict ----------
const SafetyScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePalette();
  const CLICK = 55;
  const HOUSE = 100;
  const VERD = 215;
  const house = interpolate(f, [HOUSE, HOUSE + 24], [0, 1], CL);
  const cur = { x: interpolate(f, [10, CLICK], [960, 820], CL), y: interpolate(f, [10, CLICK], [1150, 990], CL) };
  return (
    <AbsoluteFill>
      <SceneHeader label="THE SAFETY NET" color={p.accent} title="Report a problem" />
      <div style={{ position: "absolute", left: 70, top: 460, opacity: 1 - interpolate(f, [VERD - 12, VERD], [0, 1], CL) }}>
        <Street uid="safety" blurFace={1} blurPlate={1} blurHouse={house} />
        <div style={{ position: "absolute", right: 16, bottom: 16, padding: "10px 18px", borderRadius: 14, backgroundColor: p.panel, border: `3px solid ${f >= CLICK ? p.accent : p.line}`, fontFamily: DISPLAY, fontWeight: 700, fontSize: 28, color: p.ink }}>
          Report a problem
        </div>
        {f >= CLICK + 6 ? (
          <div style={{ position: "absolute", right: 16, bottom: 80, display: "flex", gap: 10, ...appear(f, CLICK + 6, 16) }}>
            {["Face", "Car", "House"].map((o) => (
              <div key={o} style={{ padding: "8px 16px", borderRadius: 12, backgroundColor: o === "House" && f >= HOUSE - 10 ? p.accent : p.panel2, color: o === "House" && f >= HOUSE - 10 ? p.accentInk : p.ink, fontFamily: DISPLAY, fontWeight: 700, fontSize: 26 }}>
                {o}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {f < VERD - 10 ? (
        <svg width={56} height={72} viewBox="0 0 40 54" style={{ position: "absolute", left: cur.x, top: cur.y, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))" }}>
          <path d="M2,2 L2,44 L12,34.5 L19.5,51 L27,47.5 L19.5,31.5 L33,31.5 Z" fill="#FFFFFF" stroke="#0A0A0F" strokeWidth={3} strokeLinejoin="round" />
        </svg>
      ) : null}
      <div style={{ position: "absolute", top: 1060, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 14, opacity: fadeInOutLocal(f, 150, VERD) }}>
        <Lock size={48} color={p.accent} />
        <Tag color={p.accent} ink={p.accentInk} size={28}>
          ONCE BLURRED, IT STAYS BLURRED
        </Tag>
      </div>

      {/* the verdict */}
      <div style={{ position: "absolute", top: 600, left: 80, right: 80, textAlign: "center", opacity: fadeIn(f, VERD), translate: `0px ${interpolate(f, [VERD, VERD + 16], [30, 0], CL)}px` }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 4, color: p.accent }}>THE VERDICT</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 92, lineHeight: 1.08, color: p.ink, marginTop: 20 }}>
          Catch everything first. Then clean up the <span style={{ color: p.accent }}>mistakes.</span>
        </div>
      </div>

      <Caption from={8} to={150} top={CAP}>
        Missed something? Anyone can tap <b style={{ color: p.accent }}>Report a problem</b> and ask Google to blur more, even a whole car or house.
      </Caption>
      <Caption from={152} to={VERD - 4} top={CAP}>
        Once it&apos;s blurred, it stays blurred.
      </Caption>
      <Sfx at={CLICK} src="click" volume={0.6} dur={10} />
      <Sfx at={HOUSE} src="whoosh" volume={0.35} />
      <Sfx at={152} src="lock" volume={0.5} dur={20} />
      <Sfx at={VERD} src="boom" volume={0.45} dur={40} />
    </AbsoluteFill>
  );
};
const fadeInOutLocal = (f: number, a: number, b: number) => Math.min(fadeIn(f, a), interpolate(f, [b - 10, b], [1, 0], CL));

const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      disclaimer="Not affiliated with or endorsed by the companies named."
      label="NEXT · THE FINAL CASE FILE"
      next={
        <>
          How one flight plan stopped <span style={{ color: "#7DD3FC" }}>UK flights</span>
        </>
      }
    />
  );
};

export const StreetViewEpisode: React.FC<{ palette: PaletteName }> = ({ palette }) => (
  <EpisodeShell palette={palette} caseNo="007" topic="STREET VIEW">
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={300}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Fully automatic" durationInFrames={240}>
        <AutoScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Step 1 · catch everything" durationInFrames={330}>
        <CatchScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Step 2 · clean up" durationInFrames={300}>
        <CleanScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Results" durationInFrames={270}>
        <ResultsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T()} />
      <TransitionSeries.Sequence name="Safety net + verdict" durationInFrames={330}>
        <SafetyScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={T()} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
        <OutroScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
      <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
        <FollowCard />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </EpisodeShell>
);
