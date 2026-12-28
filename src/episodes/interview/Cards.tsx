// Cards for the Interview Questions template: the question reveal, "what they're really testing", the wrong answer
// struck through, the takeaway, and the labelled face-cam slots (placeholders until the user's own footage drops in).
import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { Burst } from "../whatsapp/fx";
import { glass } from "./Stage";
import { BACK, DISPLAY, IQ, MONO, r01, rnd } from "./theme";

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

// The question, word by word: each word flips up out of the dark with blur, the key term lands in red with a
// short glitch. `at` = first frame, `step` = frames between words.
export const QuestionCard: React.FC<{ number: string; text: string; at: number; step?: number; hot?: string[]; y?: number; out?: number }> = ({ number, text, at, step = 4, hot = [], y = 560, out = 1e9 }) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  const kick = r01(f, at - 14, at + 4);
  const gone = r01(f, out, out + 12, Easing.in(Easing.cubic));
  if (f < at - 16 || gone >= 1) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, perspective: 1400, opacity: 1 - gone, transform: `translateY(${-gone * 120}px) scale(${1 + gone * 0.08})`, filter: gone > 0 ? `blur(${gone * 14}px)` : undefined }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: kick, transform: `translateX(${(1 - kick) * -60}px)` }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, background: IQ.red, boxShadow: `0 0 18px ${IQ.red}`, opacity: 0.5 + 0.5 * Math.abs(Math.sin(f / 9)) }} />
        <div style={{ font: `700 30px ${MONO}`, letterSpacing: ".24em", color: IQ.cyan }}>INTERVIEW QUESTION {number}</div>
        <div style={{ flex: 1, height: 2, background: `linear-gradient(90deg, ${IQ.cyan}, transparent)`, transform: `scaleX(${kick})`, transformOrigin: "0 50%" }} />
      </div>
      <div style={{ marginTop: 34, font: `700 92px/1.06 ${DISPLAY}`, letterSpacing: -2.5, color: IQ.ink }}>
        {words.map((w, i) => {
          const t0 = at + i * step;
          const t = r01(f, t0, t0 + 12, BACK);
          const isHot = hot.some((h) => norm(h) === norm(w));
          const glitch = isHot && f > t0 && f < t0 + 14 ? (rnd(f) - 0.5) * 18 : 0;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: 22,
                opacity: Math.min(1, t * 1.6),
                transform: `translateY(${(1 - t) * 70}px) rotateX(${(1 - t) * -85}deg) translateX(${glitch}px)`,
                transformOrigin: "50% 100%",
                filter: t < 0.98 ? `blur(${(1 - t) * 10}px)` : undefined,
                color: isHot ? IQ.red : IQ.ink,
                textShadow: isHot ? `0 0 30px ${IQ.red}88, ${glitch * 0.4}px 0 0 ${IQ.cyan}` : "0 6px 30px rgba(0,0,0,.6)",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// "What they're really testing": the tempting answer dims and is crossed out, the real one rises and lights up.
export const TestingCard: React.FC<{ at: number; not: string; yes: string; y?: number }> = ({ at, not, yes, y = 620 }) => {
  const f = useCurrentFrame();
  const a = r01(f, at, at + 14);
  const strike = r01(f, at + 26, at + 38, Easing.inOut(Easing.cubic));
  const up = r01(f, at + 34, at + 52, BACK);
  const scan = ((f - at) * 22) % 1400;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, ...glass(IQ.cyan), padding: "54px 56px 64px", opacity: a, transform: `translateY(${(1 - a) * 80}px) scale(${0.94 + 0.06 * a})`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -200, top: scan - 200, width: 1400, height: 120, background: `linear-gradient(180deg, transparent, ${IQ.cyan}14, transparent)` }} />
      <div style={{ font: `700 28px ${MONO}`, letterSpacing: ".24em", color: IQ.cyan }}>WHAT THEY'RE REALLY TESTING</div>
      <div style={{ position: "relative", marginTop: 40, display: "inline-block", font: `600 62px/1.1 ${DISPLAY}`, color: IQ.dim, opacity: 1 - strike * 0.45 }}>
        {not}
        <div style={{ position: "absolute", left: -8, right: -8, top: "54%", height: 7, borderRadius: 4, background: IQ.red, transform: `scaleX(${strike}) rotate(-2deg)`, transformOrigin: "0 50%", boxShadow: `0 0 16px ${IQ.red}` }} />
      </div>
      <div style={{ marginTop: 26, font: `700 96px/1.02 ${DISPLAY}`, letterSpacing: -2.5, color: IQ.ink, opacity: up, transform: `translateY(${(1 - up) * 60}px)`, textShadow: `0 0 ${40 * up}px ${IQ.cyan}66` }}>{yes}</div>
    </div>
  );
};

// The common wrong answer: it slams in, a red strike draws through it, the card jolts and greys out, a big X lands.
export const WrongAnswer: React.FC<{ at: number; strikeAt: number; text: string; y?: number; out?: number }> = ({ at, strikeAt, text, y = 1080, out = 1e9 }) => {
  const f = useCurrentFrame();
  const a = r01(f, at, at + 10, BACK);
  const s = r01(f, strikeAt, strikeAt + 9, Easing.inOut(Easing.quad));
  const jolt = f >= strikeAt + 8 && f < strikeAt + 20 ? Math.sin((f - strikeAt) * 2.6) * (1 - (f - strikeAt - 8) / 12) * 16 : 0;
  const x = r01(f, strikeAt + 8, strikeAt + 18, BACK);
  const gone = r01(f, out, out + 10);
  if (f < at - 2 || gone >= 1) return null;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: y, opacity: a * (1 - gone), transform: `translateX(${jolt}px) scale(${0.8 + 0.2 * a}) rotate(${(1 - a) * -6}deg)` }}>
      <div style={{ ...glass(IQ.red), padding: "40px 44px", filter: `saturate(${1 - s * 0.7})` }}>
        <div style={{ font: `700 26px ${MONO}`, letterSpacing: ".24em", color: IQ.red }}>THE COMMON WRONG ANSWER</div>
        <div style={{ position: "relative", marginTop: 22, display: "inline-block", whiteSpace: "nowrap", font: `700 54px/1.1 ${DISPLAY}`, letterSpacing: -0.8, color: s > 0.5 ? IQ.dim : IQ.ink }}>
          “{text}”
          <div style={{ position: "absolute", left: -10, right: -10, top: "52%", height: 9, borderRadius: 5, background: IQ.red, transform: `scaleX(${s}) rotate(-1.5deg)`, transformOrigin: "0 50%", boxShadow: `0 0 18px ${IQ.red}` }} />
        </div>
      </div>
      <div style={{ position: "absolute", right: -20, top: -64, width: 130, height: 130, borderRadius: 65, background: IQ.red, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${x}) rotate(${(1 - x) * 90}deg)`, boxShadow: `0 0 50px ${IQ.red}aa` }}>
        <svg width={64} height={64} viewBox="0 0 10 10">
          <path d="M2 2 L8 8 M8 2 L2 8" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
        </svg>
      </div>
      <Burst p={[900, 0]} t={(f - strikeAt - 8) / 22} n={28} colors={[IQ.red, "#FFFFFF", IQ.steel]} spread={260} seed={7} />
    </div>
  );
};

// The takeaway: one line, lit by a sweep of light; a thin rule draws under it.
export const Takeaway: React.FC<{ at: number; text: string; y?: number }> = ({ at, text, y = 700 }) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  const sweep = r01(f, at + 10, at + 46, Easing.inOut(Easing.cubic));
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: y }}>
      <div style={{ font: `700 28px ${MONO}`, letterSpacing: ".26em", color: IQ.green, opacity: r01(f, at - 6, at + 8) }}>TAKEAWAY</div>
      <div style={{ marginTop: 28, font: `700 108px/1.02 ${DISPLAY}`, letterSpacing: -3, color: IQ.ink }}>
        {words.map((w, i) => {
          const t = r01(f, at + i * 4, at + i * 4 + 14, BACK);
          const pos = (i + 0.5) / words.length;
          const lit = Math.max(0, 1 - Math.abs(sweep - pos) * 5);
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 24, opacity: t, transform: `translateY(${(1 - t) * 50}px)`, filter: t < 0.98 ? `blur(${(1 - t) * 8}px)` : undefined, color: lit > 0.05 ? "#FFFFFF" : IQ.ink, textShadow: `0 0 ${40 * lit}px ${IQ.green}, 0 6px 30px rgba(0,0,0,.6)` }}>
              {w}
            </span>
          );
        })}
      </div>
      <div style={{ marginTop: 34, height: 4, borderRadius: 2, background: `linear-gradient(90deg, ${IQ.green}, ${IQ.cyan}, transparent)`, transform: `scaleX(${r01(f, at + 20, at + 44)})`, transformOrigin: "0 50%" }} />
    </div>
  );
};

// Face-cam slot. With `src` (a clip in public/), the user's own footage plays full-frame; until then a clearly
// labelled placeholder card holds the slot so the edit keeps its timing.
export const FaceCamSlot: React.FC<{ kind: "INTRO" | "OUTRO"; seconds: number; dur: number; src?: string; note?: string; fadeIn?: boolean; fadeOut?: boolean }> = ({ kind, seconds, dur, src, note, fadeIn = true, fadeOut = true }) => {
  const f = useCurrentFrame();
  if (src) {
    return (
      <AbsoluteFill>
        <OffthreadVideo src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
    );
  }
  const a = fadeIn ? r01(f, 0, 10) : 1;
  const out = fadeOut ? r01(f, dur - 8, dur) : 0;
  const corner = (l: boolean, t: boolean) => (
    <div style={{ position: "absolute", [l ? "left" : "right"]: 90, [t ? "top" : "bottom"]: 250, width: 110, height: 110, borderColor: IQ.cyan, borderStyle: "solid", borderWidth: 0, [t ? "borderTopWidth" : "borderBottomWidth"]: 6, [l ? "borderLeftWidth" : "borderRightWidth"]: 6, borderRadius: 18, opacity: 0.85 }} />
  );
  return (
    <AbsoluteFill style={{ opacity: a * (1 - out) }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 50% at 50% ${42 + Math.sin(f / 30) * 3}%, #16324A, #070B12 70%)` }} />
      {/* head-and-shoulders guide */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <ellipse cx={540} cy={800} rx={190} ry={240} fill="none" stroke={`${IQ.steel}55`} strokeWidth={4} strokeDasharray="18 14" strokeDashoffset={-f * 1.5} />
        <path d="M 200 1520 C 230 1220, 400 1110, 540 1110 C 680 1110, 850 1220, 880 1520" fill="none" stroke={`${IQ.steel}55`} strokeWidth={4} strokeDasharray="18 14" strokeDashoffset={-f * 1.5} />
      </svg>
      {corner(true, true)}
      {corner(false, true)}
      {corner(true, false)}
      {corner(false, false)}
      <div style={{ position: "absolute", left: 130, top: 300, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 22, height: 22, borderRadius: 11, background: IQ.red, opacity: Math.floor(f / 15) % 2 ? 0.25 : 1, boxShadow: `0 0 16px ${IQ.red}` }} />
        <div style={{ font: `700 30px ${MONO}`, letterSpacing: ".2em", color: IQ.ink }}>REC</div>
      </div>
      <div style={{ position: "absolute", right: 130, top: 300, font: `600 30px ${MONO}`, color: IQ.dim }}>00:{String(Math.min(seconds, Math.floor(f / 30))).padStart(2, "0")} / 00:{String(seconds).padStart(2, "0")}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1580, textAlign: "center" }}>
        <div style={{ display: "inline-block", padding: "16px 34px", borderRadius: 40, border: `2px solid ${IQ.cyan}`, font: `700 34px ${MONO}`, letterSpacing: ".18em", color: IQ.cyan, background: "rgba(5,10,16,.7)" }}>FACE-CAM {kind} · {seconds} S</div>
        <div style={{ marginTop: 22, font: `500 32px ${DISPLAY}`, color: IQ.steel }}>{note ?? "Placeholder: your own clip goes here"}</div>
      </div>
    </AbsoluteFill>
  );
};

// Logo chip: official artwork shown unaltered on a rounded glass tile (never a hard square or white edge).
export const LogoChip: React.FC<{ src: string; label: string; size?: number; ratio?: number; o?: number }> = ({ src, label, size = 64, ratio = 1, o = 1 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 16, padding: "12px 24px 12px 14px", borderRadius: 999, background: "rgba(14,20,30,.85)", border: `1.5px solid ${IQ.k8s}55`, opacity: o }}>
    <Img src={staticFile(src)} style={{ width: size, height: size * ratio, filter: `drop-shadow(0 0 12px ${IQ.k8s}88)` }} />
    <span style={{ font: `700 28px ${DISPLAY}`, color: IQ.ink }}>{label}</span>
  </div>
);
