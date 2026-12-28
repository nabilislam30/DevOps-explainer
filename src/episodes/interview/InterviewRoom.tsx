// The interview room, drawn in world space (1080x1920) for a Shot to move through: a back wall with blinds and
// light falling through them, a ticking wall clock, the interviewer's empty chair, and a desk in perspective with a
// question sheet, a pen and a cup of coffee that steams. `par` (0..1) slides the layers apart for parallax.
import React from "react";
import { useCurrentFrame } from "remotion";
import { IQ, MONO, rnd } from "./theme";

export const WallClock: React.FC<{ x: number; y: number; r: number; startSec?: number; minute?: number; hour?: number }> = ({ x, y, r, startSec = 12, minute = 41, hour = 10 }) => {
  const f = useCurrentFrame();
  const s = Math.floor(f / 30);
  const frac = (f % 30) / 30;
  // a mechanical tick: snap forward in 3 frames with a small overshoot, then settle
  const snap = frac < 0.1 ? frac / 0.1 : 1;
  const over = frac < 0.1 ? 0 : Math.sin(Math.min(1, (frac - 0.1) / 0.2) * Math.PI) * 0.18 * (1 - Math.min(1, (frac - 0.1) / 0.2));
  const sec = startSec + s - 1 + snap + over;
  const aS = sec * 6;
  const aM = (minute + sec / 60) * 6;
  const aH = ((hour % 12) + (minute + sec / 60) / 60) * 30;
  const hand = (a: number, len: number, w: number, c: string, tail = 0) => (
    <line x1={x - Math.sin((a * Math.PI) / 180) * tail} y1={y + Math.cos((a * Math.PI) / 180) * tail} x2={x + Math.sin((a * Math.PI) / 180) * len} y2={y - Math.cos((a * Math.PI) / 180) * len} stroke={c} strokeWidth={w} strokeLinecap="round" />
  );
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <radialGradient id="clockface" cx="45%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#E9EEF3" />
          <stop offset="70%" stopColor="#C3CCD6" />
          <stop offset="100%" stopColor="#8E99A6" />
        </radialGradient>
        <linearGradient id="clockrim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4B5868" />
          <stop offset="100%" stopColor="#121820" />
        </linearGradient>
      </defs>
      <circle cx={x + 10} cy={y + 18} r={r + 16} fill="rgba(0,0,0,.45)" filter="blur(10px)" />
      <circle cx={x} cy={y} r={r + 14} fill="url(#clockrim)" />
      <circle cx={x} cy={y} r={r} fill="url(#clockface)" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const big = i % 5 === 0;
        const r1 = r * (big ? 0.8 : 0.88);
        return <line key={i} x1={x + Math.sin(a) * r1} y1={y - Math.cos(a) * r1} x2={x + Math.sin(a) * r * 0.94} y2={y - Math.cos(a) * r * 0.94} stroke="#1B222C" strokeWidth={big ? 5 : 1.6} />;
      })}
      {hand(aH, r * 0.48, 9, "#141A22")}
      {hand(aM, r * 0.72, 6, "#141A22")}
      {hand(aS, r * 0.84, 2.6, IQ.red, r * 0.2)}
      <circle cx={x} cy={y} r={7} fill={IQ.red} />
      {/* glass glare */}
      <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.55} ry={r * 0.22} fill="rgba(255,255,255,.22)" transform={`rotate(-25 ${x - r * 0.3} ${y - r * 0.45})`} />
    </svg>
  );
};

const Steam: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const f = useCurrentFrame();
  return (
    <>
      {[0, 1, 2].map((i) => {
        const t = ((f + i * 22) % 66) / 66;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 18 + Math.sin(f / 14 + i * 2) * 14 + i * 12,
              top: y - t * 150,
              width: 26 + t * 30,
              height: 70,
              borderRadius: 40,
              background: "radial-gradient(closest-side, rgba(220,232,245,.32), transparent)",
              opacity: Math.sin(t * Math.PI) * 0.8,
              filter: "blur(6px)",
            }}
          />
        );
      })}
    </>
  );
};

export const InterviewRoom: React.FC<{ par?: number; clock?: { startSec?: number; minute?: number; hour?: number }; sheetGlow?: number }> = ({ par = 0, clock, sheetGlow = 0 }) => {
  const f = useCurrentFrame();
  const far = { transform: `translateY(${par * -40}px) scale(${1 + par * 0.04})`, transformOrigin: "540px 700px" };
  const mid = { transform: `translateY(${par * -90}px) scale(${1 + par * 0.09})`, transformOrigin: "540px 1100px" };
  const near = { transform: `translateY(${par * -170}px) scale(${1 + par * 0.16})`, transformOrigin: "540px 1600px" };
  const sweep = Math.sin(f / 70) * 30;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }}>
      {/* back wall */}
      <div style={{ position: "absolute", inset: 0, ...far }}>
        <div style={{ position: "absolute", left: -200, top: -200, width: 1480, height: 1700, background: `linear-gradient(180deg, #0E1520 0%, ${IQ.wall} 60%, #070A10 100%)` }} />
        {/* subtle wall panels */}
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ position: "absolute", left: -120 + i * 300, top: 120, width: 6, height: 1200, background: "linear-gradient(180deg, transparent, rgba(255,255,255,.035), transparent)" }} />
        ))}
        {/* window with blinds, left */}
        <div style={{ position: "absolute", left: 60, top: 260, width: 400, height: 640, borderRadius: 10, background: "linear-gradient(160deg, #A9DDF0 0%, #3E7F9C 55%, #10324A 100%)", boxShadow: `0 0 120px ${IQ.cyan}55, inset 0 0 0 10px #0B1119`, overflow: "hidden" }}>
          {Array.from({ length: 22 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * 29 + 4, height: 17, background: "linear-gradient(180deg, #1A2431, #0C121A)", boxShadow: "0 3px 0 rgba(0,0,0,.35)" }} />
          ))}
        </div>
        {/* light through the blinds falling across the wall */}
        <div style={{ position: "absolute", left: 380 + sweep, top: 360, width: 900, height: 900, transform: "skewY(-14deg)", mixBlendMode: "screen", opacity: 0.55 }}>
          {Array.from({ length: 14 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * 46, height: 22, background: `linear-gradient(90deg, ${IQ.cyan}55, ${IQ.cyan}10 70%, transparent)`, filter: "blur(3px)" }} />
          ))}
        </div>
        <WallClock x={790} y={470} r={128} {...clock} />
      </div>

      {/* interviewer's chair, behind the desk */}
      <div style={{ position: "absolute", inset: 0, ...mid }}>
        <div style={{ position: "absolute", left: 330, top: 820, width: 420, height: 560, borderRadius: "150px 150px 60px 60px", background: "linear-gradient(170deg, #1B2533, #0A0E15 70%)", boxShadow: `inset 10px 0 0 rgba(86,217,236,.10), inset -2px 0 30px rgba(0,0,0,.6), 0 30px 80px rgba(0,0,0,.6)` }} />
        <div style={{ position: "absolute", left: 352, top: 840, width: 12, height: 480, borderRadius: 8, background: `linear-gradient(180deg, ${IQ.cyan}66, transparent)`, filter: "blur(4px)" }} />
      </div>

      {/* desk in perspective */}
      <div style={{ position: "absolute", inset: 0, ...near }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs>
            <linearGradient id="desktop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2A3547" />
              <stop offset="35%" stopColor={IQ.desk} />
              <stop offset="100%" stopColor="#090D13" />
            </linearGradient>
            <linearGradient id="deskedge" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(86,217,236,0)" />
              <stop offset="50%" stopColor="rgba(150,230,245,.8)" />
              <stop offset="100%" stopColor="rgba(86,217,236,0)" />
            </linearGradient>
          </defs>
          <polygon points="140,1240 940,1240 1400,2100 -320,2100" fill="url(#desktop)" />
          <line x1={140} y1={1240} x2={940} y2={1240} stroke="url(#deskedge)" strokeWidth={3} />
          {/* wood-grain hairlines converging to the vanishing point */}
          {Array.from({ length: 9 }, (_, i) => {
            const x0 = 180 + i * 90;
            return <line key={i} x1={x0} y1={1242} x2={540 + (x0 - 540) * 3.1} y2={2100} stroke="rgba(255,255,255,.025)" strokeWidth={2} />;
          })}
        </svg>
        {/* question sheet */}
        <div style={{ position: "absolute", left: 300, top: 1380, width: 480, height: 330, transform: "perspective(900px) rotateX(58deg) rotateZ(-4deg)", transformOrigin: "50% 100%", borderRadius: 10, background: "linear-gradient(170deg, #EEF2F6, #C9D1DA)", boxShadow: `0 30px 60px rgba(0,0,0,.6), 0 0 ${40 + sheetGlow * 80}px ${IQ.cyan}${sheetGlow > 0.05 ? "88" : "00"}` }}>
          <div style={{ position: "absolute", left: 34, top: 30, font: `700 22px ${MONO}`, letterSpacing: ".2em", color: "#3B4757" }}>QUESTION 01</div>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ position: "absolute", left: 34, top: 84 + i * 42, width: 300 + rnd(i + 4) * 110, height: 12, borderRadius: 6, background: "#9AA6B4" }} />
          ))}
        </div>
        {/* pen */}
        <div style={{ position: "absolute", left: 800, top: 1500, width: 260, height: 16, borderRadius: 8, background: "linear-gradient(180deg, #4C5869, #161C25)", transform: "rotate(-62deg)", boxShadow: "0 14px 20px rgba(0,0,0,.5)" }} />
        {/* coffee cup */}
        <div style={{ position: "absolute", left: 90, top: 1330, width: 150, height: 150 }}>
          <div style={{ position: "absolute", left: 0, top: 30, width: 150, height: 130, borderRadius: "14px 14px 50px 50px", background: "linear-gradient(90deg, #D6DDE5, #8A95A2 70%, #5E6874)", boxShadow: "0 30px 40px rgba(0,0,0,.6)" }} />
          <div style={{ position: "absolute", left: 132, top: 60, width: 56, height: 60, borderRadius: 30, border: "12px solid #9AA5B1" }} />
          <div style={{ position: "absolute", left: 6, top: 22, width: 138, height: 30, borderRadius: "50%", background: "radial-gradient(ellipse, #2A1A12, #120A06)", border: "5px solid #E3E8EE" }} />
          <Steam x={75} y={10} />
        </div>
      </div>
    </div>
  );
};
