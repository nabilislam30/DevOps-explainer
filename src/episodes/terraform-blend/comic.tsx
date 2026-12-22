import React from "react";
import { interpolate, random } from "remotion";
import { CL } from "../../components/anim";
import { C, Defs, MONO, ease } from "./look";

// Ink-drawn comic panels. All drawings are original SVG: an engineer at a 1980s-style terminal,
// his shocked face, the terminal close-up and the database being demolished.

const INK = { stroke: C.ink, strokeWidth: 6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// Panel frame: thick ink border, clipped content, halftone shading on top
export const Panel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  f: number;
  at: number;
  from?: "left" | "right" | "up" | "zoom";
  children: React.ReactNode;
}> = ({ x, y, w, h, f, at, from = "zoom", children }) => {
  const p = ease(f, at, at + 14);
  const off = (1 - p) * 140;
  const t =
    from === "left"
      ? `translateX(${-off}px)`
      : from === "right"
        ? `translateX(${off}px)`
        : from === "up"
          ? `translateY(${off}px)`
          : `scale(${1.25 - 0.25 * p})`;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        overflow: "hidden",
        border: `8px solid ${C.ink}`,
        background: C.white,
        opacity: Math.min(1, p * 2),
        transform: t,
        boxShadow: `8px 8px 0 rgba(21,22,26,0.25)`,
      }}
    >
      {children}
    </div>
  );
};

// Terminal text that types on, wrapped at `cols` characters like a narrow 1980s screen
export const ScreenText: React.FC<{
  f: number;
  at: number;
  text: string;
  cols: number;
  color: string;
  x: number;
  y: number;
  size: number;
  cps?: number; // characters per frame
  cursor?: boolean;
}> = ({ f, at, text, cols, color, x, y, size, cps = 1.2, cursor = true }) => {
  const n = Math.max(0, Math.floor((f - at) * cps));
  const shown = text.slice(0, n);
  const rows: string[] = [];
  for (const part of shown.split("\n")) for (let i = 0; i < Math.max(1, part.length); i += cols) rows.push(part.slice(i, i + cols));
  if (rows.length === 0) rows.push("");
  const blink = Math.floor(f / 8) % 2 === 0;
  return (
    <g>
      {rows.map((r, i) => (
        <text key={i} x={x} y={y + i * size * 1.25} fontFamily={MONO} fontWeight={500} fontSize={size} fill={color} xmlSpace="preserve">
          {r}
          {cursor && i === rows.length - 1 && blink ? "\u2588" : ""}
        </text>
      ))}
    </g>
  );
};

// Profile of the engineer at his desk, facing a beige terminal. Panel coordinates 1000 x 560.
export const DeskScene: React.FC<{
  f: number;
  id: string;
  mode: "typing" | "reading";
  screen: React.ReactNode;
}> = ({ f, id, mode, screen }) => {
  const typing = mode === "typing" ? Math.sin(f * 1.4) * 4 : 0;
  const breathe = Math.sin(f / 9) * 2;
  return (
    <svg viewBox="0 0 1000 560" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs id={id} />
      {/* wall: steel blue with halftone falloff and a window of light */}
      <rect width="1000" height="560" fill={C.blueLight} />
      <rect width="1000" height="560" fill={`url(#${id}-dots)`} opacity="0.16" />
      <rect x="40" y="40" width="200" height="250" fill={C.white} stroke={C.ink} strokeWidth="6" />
      <line x1="140" y1="40" x2="140" y2="290" stroke={C.ink} strokeWidth="6" />
      <line x1="40" y1="165" x2="240" y2="165" stroke={C.ink} strokeWidth="6" />
      <rect x="40" y="40" width="200" height="250" fill={`url(#${id}-hatch)`} opacity="0.12" />
      {/* desk */}
      <rect x="-10" y="452" width="1020" height="120" fill={C.navy} stroke={C.ink} strokeWidth="6" />
      <rect x="-10" y="452" width="1020" height="18" fill={C.blue} stroke={C.ink} strokeWidth="5" />
      <rect x="-10" y="470" width="1020" height="100" fill={`url(#${id}-dots)`} opacity="0.35" />

      {/* terminal */}
      <g>
        <path d="M600,420 L880,420 L900,456 L580,456 Z" fill={C.beigeDark} {...INK} />
        <rect x="560" y="96" width="360" height="330" rx="26" fill={C.beige} {...INK} />
        <rect x="560" y="300" width="360" height="126" rx="20" fill={`url(#${id}-dots)`} opacity="0.18" />
        <rect x="592" y="126" width="296" height="232" rx="22" fill={C.term} stroke={C.ink} strokeWidth="5" />
        <path d="M606,140 Q700,128 760,140 L740,170 Q680,160 620,172 Z" fill="#FFFFFF" opacity="0.08" />
        <g>{screen}</g>
        <circle cx="880" cy="392" r="8" fill={C.red} stroke={C.ink} strokeWidth="3" />
        <rect x="610" y="378" width="120" height="14" rx="5" fill={C.beigeDark} stroke={C.ink} strokeWidth="3" />
      </g>
      {/* keyboard */}
      <path d="M470,438 L760,438 L790,470 L440,470 Z" fill={C.beige} {...INK} />
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={488 + i * 32} y1="446" x2={478 + i * 34} y2="462" stroke={C.ink} strokeWidth="3" />
      ))}
      {/* coffee mug */}
      <g transform="translate(930,388)">
        <path d="M-30,0 L30,0 L26,64 L-26,64 Z" fill={C.white} {...INK} />
        <path d="M30,14 Q54,16 50,36 Q46,52 28,50" fill="none" {...INK} />
        <path d="M-12,-14 Q-4,-30 -12,-46 M8,-14 Q16,-30 8,-46" fill="none" stroke={C.ink} strokeWidth="3" opacity="0.5" />
      </g>

      {/* engineer */}
      <g transform={`translate(0, ${breathe})`}>
        {/* torso */}
        <path d="M140,600 C150,440 200,360 300,342 C392,348 452,400 470,600 Z" fill={C.white} {...INK} />
        <path d="M170,600 C180,470 210,400 250,372 L240,600 Z" fill={`url(#${id}-hatch)`} opacity="0.35" />
        {/* tie */}
        <path d="M296,350 L326,350 L336,470 L312,512 L288,470 Z" fill={C.navy} {...INK} strokeWidth={5} />
        {/* collar */}
        <path d="M276,336 L306,356 L292,376 Z M346,336 L316,356 L330,376 Z" fill={C.white} {...INK} strokeWidth={5} />
        {/* neck */}
        <path d="M282,276 L336,276 L340,344 L282,344 Z" fill={C.skinShade} {...INK} strokeWidth={5} />
        {/* head */}
        <path
          d="M236,196 C232,124 282,92 334,100 C378,108 398,142 396,180 L414,214 L398,222 C400,252 384,282 344,292 C300,300 258,282 246,246 Z"
          fill={C.skin}
          {...INK}
        />
        <path d="M246,246 C258,282 300,300 344,292 C318,288 290,270 280,240 Z" fill={C.skinShade} opacity="0.6" />
        {/* ear */}
        <ellipse cx="270" cy="208" rx="15" ry="24" fill={C.skin} {...INK} strokeWidth={5} />
        {/* hair */}
        <path d="M232,190 C226,118 282,78 342,90 C386,98 404,132 398,166 C372,146 330,140 302,152 C282,162 266,182 256,204 Z" fill={C.ink} />
        {/* eyebrow, eye, glasses */}
        <path d="M352,170 L392,166" stroke={C.ink} strokeWidth="6" strokeLinecap="round" />
        <circle cx="380" cy="196" r="5" fill={C.ink} />
        <rect x="350" y="180" width="50" height="32" rx="7" fill="#FFFFFF" fillOpacity="0.25" stroke={C.ink} strokeWidth="6" />
        <path d="M350,192 L284,198" stroke={C.ink} strokeWidth="5" />
        {/* mouth */}
        {mode === "typing" ? (
          <path d="M362,252 Q376,262 390,250" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
        ) : (
          <path d="M364,256 L390,252" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
        )}
        {/* arm */}
        {mode === "typing" ? (
          <g transform={`translate(0, ${typing})`}>
            <path d="M380,392 C440,400 500,412 548,428" fill="none" stroke={C.ink} strokeWidth="56" strokeLinecap="round" />
            <path d="M380,392 C440,400 500,412 548,428" fill="none" stroke={C.white} strokeWidth="44" strokeLinecap="round" />
            <path d="M488,412 L590,440" stroke={C.ink} strokeWidth="38" strokeLinecap="round" />
            <path d="M488,412 L590,440" stroke={C.skin} strokeWidth="26" strokeLinecap="round" />
            <ellipse cx="604" cy="444" rx="26" ry="15" fill={C.skin} {...INK} strokeWidth={5} />
          </g>
        ) : (
          <g>
            {/* holding a long printout */}
            <path d="M380,392 C430,380 470,350 500,320" fill="none" stroke={C.ink} strokeWidth="56" strokeLinecap="round" />
            <path d="M380,392 C430,380 470,350 500,320" fill="none" stroke={C.white} strokeWidth="44" strokeLinecap="round" />
            <g transform="rotate(-8 500 260)">
              <rect x="452" y="150" width="120" height="250" fill={C.white} {...INK} strokeWidth={5} />
              {Array.from({ length: 9 }).map((_, i) => (
                <line key={i} x1="468" y1={176 + i * 22} x2={i === 6 ? 520 : 556} y2={176 + i * 22} stroke={i === 6 ? C.red : C.ink} strokeWidth={i === 6 ? 6 : 3} opacity={i === 6 ? 1 : 0.55} />
              ))}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <circle key={i} cx="460" cy={160 + i * 24} r="3" fill={C.ink} opacity="0.4" />
              ))}
            </g>
            <ellipse cx="500" cy="318" rx="24" ry="16" fill={C.skin} {...INK} strokeWidth={5} />
          </g>
        )}
      </g>
      <rect width="1000" height="560" filter={`url(#${id}-grain)`} />
    </svg>
  );
};

// Front close-up of the engineer in shock, lit red by the screen. Panel coordinates 490 x 540.
export const ShockFace: React.FC<{ f: number; at: number; id: string }> = ({ f, at, id }) => {
  const t = f - at;
  const jolt = t > 0 && t < 12 ? Math.sin(t * 2.4) * 8 * (1 - t / 12) : 0;
  const lines = 26;
  return (
    <svg viewBox="0 0 490 540" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs id={id} />
      <rect width="490" height="540" fill={C.white} />
      {/* radial speed lines */}
      {Array.from({ length: lines }).map((_, i) => {
        const a = (i / lines) * Math.PI * 2 + t * 0.01;
        const r1 = 190 + random(`r${i}`) * 40;
        return (
          <path
            key={i}
            d={`M${245 + Math.cos(a) * r1},${300 + Math.sin(a) * r1} L${245 + Math.cos(a - 0.05) * 520},${300 + Math.sin(a - 0.05) * 520} L${245 + Math.cos(a + 0.05) * 520},${300 + Math.sin(a + 0.05) * 520} Z`}
            fill={i % 2 ? C.red : C.ink}
            opacity={i % 2 ? 0.85 : 0.9}
          />
        );
      })}
      <g transform={`translate(${jolt}, 0)`}>
        {/* shoulders */}
        <path d="M60,560 C80,470 150,440 245,436 C340,440 410,470 430,560 Z" fill={C.white} {...INK} />
        <path d="M232,440 L258,440 L266,540 L224,540 Z" fill={C.navy} {...INK} strokeWidth={5} />
        {/* ears */}
        <ellipse cx="128" cy="300" rx="20" ry="32" fill={C.skin} {...INK} />
        <ellipse cx="362" cy="300" rx="20" ry="32" fill={C.skin} {...INK} />
        {/* face */}
        <path d="M132,250 C132,160 182,120 245,120 C308,120 358,160 358,250 C358,350 310,420 245,420 C180,420 132,350 132,250 Z" fill={C.skin} {...INK} />
        {/* red screen light on one side */}
        <path d="M245,120 C308,120 358,160 358,250 C358,350 310,420 245,420 C290,380 300,300 296,230 C292,170 270,130 245,120 Z" fill={`url(#${id}-dotsRed)`} opacity="0.55" />
        {/* hair */}
        <path d="M128,236 C120,140 180,98 250,100 C320,102 372,140 362,236 C348,190 320,164 280,160 C240,156 200,170 176,190 C150,210 138,226 128,236 Z" fill={C.ink} />
        {/* raised eyebrows */}
        <path d="M168,212 Q196,186 226,200 M264,200 Q294,186 322,212" fill="none" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
        {/* glasses with glint */}
        <rect x="160" y="226" width="76" height="56" rx="12" fill="#FFFFFF" fillOpacity="0.55" stroke={C.ink} strokeWidth="7" />
        <rect x="254" y="226" width="76" height="56" rx="12" fill="#FFFFFF" fillOpacity="0.55" stroke={C.ink} strokeWidth="7" />
        <path d="M236,248 L254,248" stroke={C.ink} strokeWidth="7" />
        <path d="M172,236 L190,236 L176,256 Z M266,236 L284,236 L270,256 Z" fill={C.white} />
        <circle cx="200" cy="256" r="5" fill={C.ink} />
        <circle cx="292" cy="256" r="5" fill={C.ink} />
        {/* nose */}
        <path d="M245,290 L236,330 L252,332" fill="none" stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
        {/* open mouth */}
        <ellipse cx="245" cy="372" rx={26 + Math.min(1, t / 6) * 6} ry={22 + Math.min(1, t / 6) * 10} fill={C.ink} />
        <ellipse cx="245" cy="388" rx="16" ry="8" fill={C.redDark} />
        {/* sweat drops */}
        {[
          [130, 180, 0],
          [372, 196, 4],
          [352, 150, 8],
        ].map(([x, y, d], i) => {
          const fall = Math.max(0, t - d) * 1.6;
          return (
            <path
              key={i}
              d={`M${x},${y + fall} q-12,22 0,30 q12,-8 0,-30 z`}
              fill={C.blueMid}
              stroke={C.ink}
              strokeWidth="4"
              opacity={interpolate(t - d, [0, 4, 40, 50], [0, 1, 1, 0], CL)}
            />
          );
        })}
      </g>
      <rect width="490" height="540" filter={`url(#${id}-grain)`} />
    </svg>
  );
};

// Close-up of the terminal printing the destroy line. Panel coordinates 490 x 540.
export const ScreenCloseUp: React.FC<{ f: number; at: number; id: string; text?: string; color?: string }> = ({
  f,
  at,
  id,
  text = "aws_db_instance.\norders:\nDestroying...\n[id=db-7QK2M4XN5\nBRA3HEZV6PLTWY4C]",
  color = C.termRed,
}) => (
  <svg viewBox="0 0 490 540" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
    <Defs id={id} />
    <rect width="490" height="540" fill={C.blue} />
    <rect width="490" height="540" fill={`url(#${id}-dotsBig)`} opacity="0.25" />
    <rect x="20" y="40" width="450" height="460" rx="40" fill={C.beige} {...INK} strokeWidth={8} />
    <rect x="52" y="72" width="386" height="368" rx="30" fill={C.term} stroke={C.ink} strokeWidth="6" />
    <path d="M70,88 Q200,72 300,88 L280,130 Q190,118 86,132 Z" fill="#FFFFFF" opacity="0.07" />
    <ScreenText f={f} at={at} text={text} cols={18} color={color} x={78} y={134} size={30} cps={2.2} />
    <circle cx="420" cy="472" r="9" fill={C.red} stroke={C.ink} strokeWidth="3" opacity={Math.floor(f / 6) % 2 ? 1 : 0.35} />
    <rect width="490" height="540" filter={`url(#${id}-grain)`} />
  </svg>
);

// The production database (classic stacked-disc symbol) cracking and collapsing. Panel coordinates 1000 x 520.
export const Demolition: React.FC<{ f: number; at: number; id: string }> = ({ f, at, id }) => {
  const t = f - at; // crack starts at 0, split at 14
  const crack = interpolate(t, [0, 12], [0, 1], CL);
  const split = Math.max(0, t - 14);
  const fallL = { x: -split * 4.2, y: split * split * 0.25, r: -split * 1.6 };
  const fallR = { x: split * 4.8, y: split * split * 0.22, r: split * 1.8 };
  const flash = interpolate(t, [12, 15, 24], [0, 1, 0], CL);
  const Body = (
    <>
      <path d="M330,150 L330,410 A170,46 0 0 0 670,410 L670,150 Z" fill={C.white} {...INK} strokeWidth={8} />
      <path d="M330,236 A170,46 0 0 0 670,236 M330,322 A170,46 0 0 0 670,322" fill="none" stroke={C.ink} strokeWidth="7" />
      <path d="M560,190 L560,440 A170,46 0 0 0 670,410 L670,150 Z" fill={`url(#${id}-dots)`} opacity="0.35" />
      <ellipse cx="500" cy="150" rx="170" ry="46" fill={C.blueLight} {...INK} strokeWidth={8} />
      <text x="500" y="300" textAnchor="middle" fontFamily="Anton" fontSize="64" fill={C.ink} letterSpacing="4">
        ORDERS
      </text>
    </>
  );
  return (
    <svg viewBox="0 0 1000 520" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <Defs id={id} />
      <rect width="1000" height="520" fill={C.blue} />
      {/* server racks behind */}
      {[40, 200, 760, 880].map((x, i) => (
        <g key={x}>
          <rect x={x} y={80 - (i % 2) * 30} width="110" height="460" fill={C.navy} stroke={C.ink} strokeWidth="6" />
          {Array.from({ length: 9 }).map((_, j) => (
            <rect key={j} x={x + 14} y={100 - (i % 2) * 30 + j * 46} width="82" height="30" fill={C.blueMid} stroke={C.ink} strokeWidth="3" />
          ))}
        </g>
      ))}
      <rect width="1000" height="520" fill={`url(#${id}-dotsBig)`} opacity="0.2" />
      <rect x="0" y="440" width="1000" height="80" fill={C.ink} opacity="0.85" />
      {/* the database, split in two halves along the crack */}
      <clipPath id={`${id}-L`}>
        <path d="M0,0 L520,0 L470,140 L530,230 L455,330 L515,420 L480,600 L0,600 Z" />
      </clipPath>
      <clipPath id={`${id}-R`}>
        <path d="M520,0 L1000,0 L1000,600 L480,600 L515,420 L455,330 L530,230 L470,140 Z" />
      </clipPath>
      <g clipPath={`url(#${id}-L)`} transform={`translate(${fallL.x} ${fallL.y}) rotate(${fallL.r} 400 420)`}>
        {Body}
      </g>
      <g clipPath={`url(#${id}-R)`} transform={`translate(${fallR.x} ${fallR.y}) rotate(${fallR.r} 600 420)`}>
        {Body}
      </g>
      <path
        d="M520,100 L470,140 L530,230 L455,330 L515,420 L480,460"
        fill="none"
        stroke={C.ink}
        strokeWidth="9"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - crack}
        opacity={split > 0 ? 0 : 1}
      />
      {/* flying chunks */}
      {split > 0 &&
        Array.from({ length: 14 }).map((_, i) => {
          const a = -Math.PI / 2 + (random(`a${i}`) - 0.5) * 2.6;
          const v = 10 + random(`v${i}`) * 14;
          const x = 500 + Math.cos(a) * v * split;
          const y = 260 + Math.sin(a) * v * split + 0.6 * split * split;
          const s = 14 + random(`s${i}`) * 22;
          return (
            <rect
              key={i}
              x={x - s / 2}
              y={y - s / 2}
              width={s}
              height={s * 0.8}
              fill={i % 3 ? C.white : C.blueLight}
              stroke={C.ink}
              strokeWidth="4"
              transform={`rotate(${split * (8 + i * 3)} ${x} ${y})`}
            />
          );
        })}
      {/* dust cloud */}
      {split > 0 &&
        Array.from({ length: 9 }).map((_, i) => {
          const g = Math.min(1, split / 18);
          const cx = 500 + (i - 4) * 70 * g;
          const r = (60 + random(`d${i}`) * 50) * g;
          return <circle key={i} cx={cx} cy={450 - random(`h${i}`) * 50 * g} r={r} fill={C.paperDark} stroke={C.ink} strokeWidth="5" opacity={0.95} />;
        })}
      <rect width="1000" height="520" fill={C.white} opacity={flash * 0.8} />
      <rect width="1000" height="520" filter={`url(#${id}-grain)`} />
    </svg>
  );
};
