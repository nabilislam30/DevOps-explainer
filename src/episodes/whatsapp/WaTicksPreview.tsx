// WhatsApp ticks: a 20-second moving look-test in the reference style (first-person phone shots cut with a
// diagram card), no voice yet. Four shots: 23:59 send, the server queue, 7am her phone switches on, ticks turn blue.
// Facts and sources: docs/whatsapp-ticks-script.md (tick meanings: WhatsApp Help Center; 30-day undelivered
// queue: WhatsApp Privacy Policy, "Undelivered Messages"). Logo: official WhatsApp logo (Wikimedia Commons),
// used nominatively; the episode needs "Not affiliated with WhatsApp or Meta." First-person plates: vidIQ image
// generation with green screens, the WhatsApp-style screens composited in. Server and phones: Blender on the Mac
// (~/Downloads/ticks-preview/wa_assets.py).
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";

export const WA_PREVIEW_FRAMES = 600;
const GREEN = "#3DDC84";
const SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";
const MONO = "PlexMono, 'JetBrains Mono', monospace";
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });

const Fonts: React.FC = () => (
  <style>{`
    @font-face { font-family: PlexMono; font-weight: 700; src: url(${staticFile("fonts/PlexMono-Bold.woff2")}) format("woff2"); }
    @font-face { font-family: PlexMono; font-weight: 500; src: url(${staticFile("fonts/PlexMono-Medium.woff2")}) format("woff2"); }
  `}</style>
);

// Bold top-left caption; words rise in one by one, the key word is green inside corner brackets.
const Caption: React.FC<{ words: string[]; keyIdx: number[]; start?: number; color?: string }> = ({ words, keyIdx, start = 6, color = GREEN }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 170, left: 66, right: 60, fontFamily: SANS, fontWeight: 800, fontSize: 76, lineHeight: 1.12, letterSpacing: -1.5, color: "#fff", textShadow: "0 4px 24px rgba(0,0,0,.6)" }}>
      {words.map((w, i) => {
        const t = ramp(f, start + i * 4, start + i * 4 + 9);
        const key = keyIdx.includes(i);
        const b = ramp(f, start + i * 4 + 6, start + i * 4 + 16);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: 18, opacity: t, transform: `translateY(${(1 - t) * 26}px)`, color: key ? color : "#fff", position: "relative", padding: key ? "0 10px" : 0 }}>
            {key ? (
              <>
                <span style={{ position: "absolute", left: -6, top: 2, width: 18, height: 18, borderLeft: `5px solid ${color}`, borderTop: `5px solid ${color}`, opacity: b, transform: `translate(${(1 - b) * -10}px, ${(1 - b) * -10}px)` }} />
                <span style={{ position: "absolute", right: -6, bottom: 0, width: 18, height: 18, borderRight: `5px solid ${color}`, borderBottom: `5px solid ${color}`, opacity: b, transform: `translate(${(1 - b) * 10}px, ${(1 - b) * 10}px)` }} />
              </>
            ) : null}
            {w}
          </span>
        );
      })}
    </div>
  );
};

// A leader line that draws from the anchor out to a chip, then the chip pops in.
const Callout: React.FC<{ ax: number; ay: number; cx: number; cy: number; title: string; sub: string; at: number; color?: string }> = ({ ax, ay, cx, cy, title, sub, at, color = GREEN }) => {
  const f = useCurrentFrame();
  const right = cx > 540;
  const lx = right ? cx : cx + 250;
  const mx = (ax + lx) / 2;
  const len = Math.hypot(mx - ax, cy + 40 - ay) + Math.abs(lx - mx);
  const d = ramp(f, at, at + 14);
  const ring = ramp(f, at - 4, at + 6);
  const chip = ramp(f, at + 10, at + 20);
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="cgl"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <circle cx={ax} cy={ay} r={11 + (1 - ring) * 30} fill="none" stroke={color} strokeWidth={3} opacity={ring} filter="url(#cgl)" />
        <polyline points={`${ax},${ay} ${mx},${cy + 40} ${lx},${cy + 40}`} fill="none" stroke={color} strokeWidth={3} strokeDasharray={len} strokeDashoffset={len * (1 - d)} filter="url(#cgl)" />
      </svg>
      <div style={{ position: "absolute", left: cx, top: cy, padding: "12px 18px", borderRadius: 12, background: "rgba(8,13,18,.86)", border: `1.5px solid ${color}99`, boxShadow: `0 0 26px ${color}33`, fontFamily: MONO, whiteSpace: "nowrap", opacity: chip, transform: `scale(${0.85 + chip * 0.15})`, transformOrigin: right ? "left center" : "right center" }}>
        <div style={{ color: "#fff", fontSize: 26, fontWeight: 700, letterSpacing: 2 }}>{title}</div>
        <div style={{ color: "#9FB3C4", fontSize: 21, fontWeight: 500, letterSpacing: 1, marginTop: 3 }}>{sub}</div>
      </div>
    </>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const n = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='${f % 7}' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
  return (
    <>
      <AbsoluteFill style={{ opacity: 0.08, mixBlendMode: "overlay", backgroundImage: n }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 65% at 50% 50%, transparent 55%, rgba(0,0,0,.6) 100%)" }} />
    </>
  );
};

// A first-person plate with a slow push-in; `b` swaps in (screen change) at `swap`.
const Pov: React.FC<{ a: string; b?: string; swap?: number; ox: number; oy: number; shade: number; flash?: boolean; children?: React.ReactNode }> = ({ a, b, swap = 9999, ox, oy, shade, flash, children }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, 160], [1.0, 1.075], clamp);
  const s = interpolate(f, [swap, swap + 6], [0, 1], clamp);
  const fl = flash ? interpolate(f, [swap, swap + 3, swap + 16], [0, 0.35, 0], clamp) : 0;
  const img = { position: "absolute", inset: 0, width: 1080, height: 1920, objectFit: "cover", filter: "contrast(1.06) saturate(.92) brightness(.97)" } as const;
  return (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${ox}px ${oy}px` }}>
      <Img src={staticFile(a)} style={img} />
      {b ? <Img src={staticFile(b)} style={{ ...img, opacity: s }} /> : null}
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${ox}px ${oy}px, rgba(200,230,255,${fl}) 0%, transparent 35%)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(rgba(3,6,10,${shade}) 0px, rgba(3,6,10,0) 720px)` }} />
      {children}
    </AbsoluteFill>
  );
};

const QueueCard: React.FC = () => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, 160], [1.0, 1.045], clamp);
  const srv = ramp(f, 2, 26);
  const lab = ramp(f, 18, 30);
  const ph = ramp(f, 10, 30);
  const line = ramp(f, 30, 56);
  const dot = interpolate(f, [30, 58], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const tick = ramp(f, 58, 68);
  const q = ramp(f, 66, 84);
  const dash = ramp(f, 84, 100);
  // the path from Adam's phone up into the server
  const P = (t: number) => {
    const p0 = [205, 1215], p1 = [205, 1100], p2 = [250, 1010], p3 = [330, 960];
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  };
  const [dx, dy] = P(dot);
  const chip: React.CSSProperties = { position: "absolute", display: "flex", alignItems: "center", gap: 14, padding: "10px 20px 10px 12px", borderRadius: 14, background: "rgba(9,16,22,.86)", border: `1.5px solid ${GREEN}8C`, color: "#EAF6EE", fontFamily: MONO, fontWeight: 700, fontSize: 30, boxShadow: `0 0 30px ${GREEN}2E` };
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 45% at 50% 38%, #142231 0%, #0A1018 55%, #05070B 100%)" }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: "540px 900px" }}>
        <div style={{ position: "absolute", top: 520, left: 140, width: 800, height: 480, background: `radial-gradient(closest-side, ${GREEN}21, transparent)`, opacity: srv }} />
        <Img src={staticFile("whatsapp/server.png")} style={{ position: "absolute", top: 468, left: 185, width: 720, opacity: srv, transform: `translateY(${(1 - srv) * -40}px)`, filter: "drop-shadow(0 30px 40px rgba(0,0,0,.6))" }} />
        <div style={{ ...chip, top: 478, left: 62, opacity: lab, transform: `translateX(${(1 - lab) * -20}px)` }}>
          <Img src={staticFile("whatsapp/whatsapp.svg")} style={{ width: 50, height: 50 }} />WhatsApp server
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <path d="M205 1215 C 205 1100, 250 1010, 330 960" fill="none" stroke={GREEN} strokeWidth={5} strokeDasharray={330} strokeDashoffset={330 * (1 - line)} filter="url(#gl)" opacity={0.85} />
          {dot > 0 && dot < 1 ? <circle cx={dx} cy={dy} r={10} fill="#E9FFF2" filter="url(#gl)" /> : null}
          <path d="M800 1110 C 880 1130, 880 1180, 880 1215" fill="none" stroke="#56687A" strokeWidth={4} strokeDasharray="12 12" opacity={dash} />
          <path d="M540 1000 L540 1018" stroke={GREEN} strokeWidth={4} opacity={q} />
        </svg>
        <div style={{ position: "absolute", top: 1018, left: 300, width: 500, borderRadius: 22, background: "rgba(12,20,28,.92)", border: "1.5px solid #2C3D4A", boxShadow: "0 20px 50px rgba(0,0,0,.55)", fontFamily: MONO, overflow: "hidden", opacity: q, transform: `translateY(${(1 - q) * -50}px) scale(${0.94 + q * 0.06})` }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 24px", background: "#13202A", color: "#9FB3C4", fontSize: 24, letterSpacing: 3 }}>
            <span>QUEUE · <b style={{ color: GREEN }}>SIS</b></span><span>1 WAITING</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "22px 24px 10px", color: "#EAF0F4" }}>
            <span style={{ width: 52, height: 52, borderRadius: 12, background: "#0E3B28", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width={26} height={30} viewBox="0 0 26 30"><rect x={2} y={13} width={22} height={15} rx={4} fill={GREEN} /><path d="M7 13V9a6 6 0 0 1 12 0v4" fill="none" stroke={GREEN} strokeWidth={3.2} /></svg>
            </span>
            <div>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34 }}>Happy birthday!</div>
              <div style={{ fontSize: 22, color: GREEN, letterSpacing: 1, marginTop: 4 }}>ENCRYPTED · FROM ADAM</div>
            </div>
          </div>
          <div style={{ padding: "0 24px 20px 94px", color: "#7F93A3", fontSize: 22, letterSpacing: 1 }}>KEPT FOR UP TO 30 DAYS</div>
        </div>
        <Img src={staticFile("whatsapp/phone_adam.png")} style={{ position: "absolute", top: 1210, left: 92, height: 430, opacity: ph, transform: `translateY(${(1 - ph) * 40}px)`, filter: "drop-shadow(0 24px 30px rgba(0,0,0,.7))" }} />
        <Img src={staticFile("whatsapp/phone_sis.png")} style={{ position: "absolute", top: 1210, left: 770, height: 430, opacity: ph, transform: `translateY(${(1 - ph) * 40}px)`, filter: "drop-shadow(0 24px 30px rgba(0,0,0,.7))" }} />
        <div style={{ position: "absolute", top: 1120, left: 28, display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", borderRadius: 30, background: "#1C2A33", border: "1.5px solid #4C5D69", color: "#C9D3DA", fontFamily: MONO, fontWeight: 700, fontSize: 24, opacity: tick, transform: `scale(${0.8 + tick * 0.2})` }}>
          <svg width={30} height={22} viewBox="0 0 16 11"><path d="M1.5 6 L5.2 9.6 L14.5 1.2" fill="none" stroke="#A9B4BC" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>server got it
        </div>
        {[["ADAM'S PHONE", "23:59 · 1 grey tick", 40], ["HER PHONE", "switched off", 712]].map(([t, s, x]) => (
          <div key={t as string} style={{ position: "absolute", top: 1650, left: x as number, width: 340, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: "#C9D6E0", opacity: ph }}>
            {t}<div style={{ color: "#6E8495", fontWeight: 500, fontSize: 22, marginTop: 4 }}>{s}</div>
          </div>
        ))}
        <div style={{ position: "absolute", top: 1730, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontSize: 20, color: "#5E7282", letterSpacing: 1, opacity: q }}>Source: WhatsApp Privacy Policy, "Undelivered Messages"</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Shot: React.FC<{ from: number; dur: number; children: React.ReactNode }> = ({ from, dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 10, from + dur, from + dur + 10], [0, 1, 1, 0], clamp);
  return (
    <Sequence from={from} durationInFrames={dur + 10}>
      <AbsoluteFill style={{ opacity: from === 0 ? interpolate(f, [dur, dur + 10], [1, 0], clamp) : o }}>{children}</AbsoluteFill>
    </Sequence>
  );
};

export const WaTicksPreview: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Fonts />
    <Shot from={0} dur={150}>
      <Pov a="whatsapp/night_empty.jpg" b="whatsapp/night.jpg" swap={42} ox={560} oy={1060} shade={0.55}>
        <Callout ax={719} ay={1104} cx={735} cy={870} title="1 GREY TICK" sub="not delivered yet" at={72} />
      </Pov>
      <Caption words={["At", "11:59,", "Adam", "sends", "his", "sister", "“Happy birthday”"]} keyIdx={[6]} />
    </Shot>
    <Shot from={150} dur={150}>
      <QueueCard />
      <Caption words={["in", "a", "queue", "that's", "only", "for", "her"]} keyIdx={[2]} />
    </Shot>
    <Shot from={300} dur={150}>
      <Pov a="whatsapp/bed_off.jpg" b="whatsapp/bed.jpg" swap={48} ox={540} oy={1040} shade={0.62} flash>
        <Callout ax={411} ay={1129} cx={28} cy={880} title="WHATSAPP" sub="wakes the app" at={80} />
      </Pov>
      <Caption words={["At", "7am", "the", "next", "morning,", "she", "switches", "her", "phone", "on"]} keyIdx={[9]} />
    </Shot>
    <Shot from={450} dur={150}>
      <Pov a="whatsapp/morning_grey.jpg" b="whatsapp/morning.jpg" swap={50} ox={540} oy={1150} shade={0.5}>
        <Callout ax={703} ay={1208} cx={745} cy={960} title="2 BLUE TICKS" sub="she's read it" at={62} color="#53BDEB" />
      </Pov>
      <Caption words={["and", "both", "ticks", "turn", "blue"]} keyIdx={[4]} color="#53BDEB" />
    </Shot>
    <Grain />
  </AbsoluteFill>
);
