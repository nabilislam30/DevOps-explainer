// Live WhatsApp-style screens for the ticks episode, drawn at 1080 px wide and warped onto a phone's screen with
// a perspective (homography) transform, so typing, sending, ticks and notifications all animate on the real phone.
import React from "react";
import { Img, staticFile } from "remotion";

export const UI_SANS = "Inter, 'Helvetica Neue', Arial, sans-serif";
export type Pt = [number, number];
export type Quad = [Pt, Pt, Pt, Pt]; // top-left, top-right, bottom-right, bottom-left

// ---- homography: map the w x h rectangle onto a quad, as a CSS matrix3d ----
const solve = (A: number[][], b: number[]) => {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
};

export const matrix3d = (w: number, h: number, q: Quad) => {
  const src: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const A: number[][] = [];
  const b: number[] = [];
  src.forEach(([x, y], i) => {
    const [X, Y] = q[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]);
    b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]);
    b.push(Y);
  });
  const [h0, h1, h2, h3, h4, h5, h6, h7] = solve(A, b);
  return `matrix3d(${[h0, h3, 0, h6, h1, h4, 0, h7, 0, 0, 1, 0, h2, h5, 0, 1].join(",")})`;
};

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const quadAspect = (q: Quad) => (dist(q[0], q[3]) + dist(q[1], q[2])) / (dist(q[0], q[1]) + dist(q[3], q[2]));
export const shrink = (q: Quad, k: number): Quad => {
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4;
  const cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
  return q.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]) as Quad;
};

// Draws `children` on a 1080 x (1080 * aspect) screen and warps it into `quad`. `light` adds a glass sweep.
export const Warp: React.FC<{ quad: Quad; children: React.ReactNode; sweep?: number; glow?: number }> = ({ quad, children, sweep = -1, glow = 0 }) => {
  const h = Math.round(1080 * quadAspect(quad));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, transformOrigin: "0 0", transform: matrix3d(1080, h, quad) }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 130, overflow: "hidden", background: "#000" }}>
        {children}
        {sweep >= 0 && sweep <= 1 ? (
          <div style={{ position: "absolute", inset: -200, background: `linear-gradient(115deg, transparent ${sweep * 120 - 30}%, rgba(255,255,255,0.13) ${sweep * 120 - 18}%, transparent ${sweep * 120 - 6}%)` }} />
        ) : null}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(255,255,255,0.05), transparent 30%)" }} />
        {glow > 0 ? <div style={{ position: "absolute", inset: 0, background: `rgba(255,255,255,${glow})` }} /> : null}
      </div>
    </div>
  );
};

// ---- icons ----
const Tick1: React.FC<{ c: string; s?: number }> = ({ c, s = 1 }) => (
  <svg width={40 * s} height={30 * s} viewBox="0 0 16 11"><path d="M1.5 6 L5.2 9.6 L14.5 1.2" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Tick2: React.FC<{ c: string; s?: number }> = ({ c, s = 1 }) => (
  <svg width={50 * s} height={30 * s} viewBox="0 0 20 11"><path d="M1.2 6 L4.9 9.6 L14.2 1.2 M9.2 9.6 L18.5 1.2" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Clock: React.FC<{ c: string }> = ({ c }) => (
  <svg width={32} height={32} viewBox="0 0 16 16"><circle cx={8} cy={8} r={6.2} fill="none" stroke={c} strokeWidth={1.6} /><path d="M8 4.6V8l2.4 1.6" fill="none" stroke={c} strokeWidth={1.6} strokeLinecap="round" /></svg>
);
export const TickGlyph: React.FC<{ n: 0 | 1 | 2 | 3; s?: number }> = ({ n, s = 1 }) =>
  n === 0 ? <Clock c="#8696A0" /> : n === 1 ? <Tick1 c="#8696A0" s={s} /> : <Tick2 c={n === 3 ? "#53BDEB" : "#8696A0"} s={s} />;

const StatusBar: React.FC<{ time: string; wifi?: number; light?: boolean }> = ({ time, wifi = 1, light }) => (
  <div style={{ position: "absolute", top: 46, left: 92, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center", color: light ? "#F3F6FB" : "#F2F2F2", fontFamily: UI_SANS, fontWeight: 600, fontSize: 50, zIndex: 3 }}>
    <span>{time}</span>
    <span style={{ display: "flex", gap: 18, alignItems: "center" }}>
      <svg width={52} height={34} viewBox="0 0 34 22"><rect x={0} y={14} width={6} height={8} rx={1.5} fill="currentColor" /><rect x={9} y={10} width={6} height={12} rx={1.5} fill="currentColor" /><rect x={18} y={5} width={6} height={17} rx={1.5} fill="currentColor" /><rect x={27} y={0} width={6} height={22} rx={1.5} fill="currentColor" /></svg>
      <svg width={46} height={34} viewBox="0 0 30 22" style={{ opacity: wifi }}><path d="M15 21 l4-4.6a6 6 0 0 0-8 0z M15 5a17 17 0 0 1 12 5l-2.6 2.8a13 13 0 0 0-18.8 0L3 10a17 17 0 0 1 12-5z M15 11a10 10 0 0 1 7 3l-2.6 2.8a6.5 6.5 0 0 0-8.8 0L8 14a10 10 0 0 1 7-3z" fill="currentColor" /></svg>
      <svg width={74} height={36} viewBox="0 0 50 24"><rect x={1} y={1} width={42} height={22} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} /><rect x={4} y={4} width={28} height={16} rx={3.5} fill="currentColor" /><path d="M46 8v8a4 4 0 0 0 0-8z" fill="currentColor" fillOpacity={0.45} /></svg>
    </span>
  </div>
);

// ---- the iPhone keyboard (dark), with key pop-ups and a suggestion bar ----
export type KB = { show: number; layer: "abc" | "123"; shift: boolean; pressed?: string; sug: string[]; sugPressed?: number };
export const KB_H = 880;
const ROWS: Record<"abc" | "123", string[]> = { abc: ["qwertyuiop", "asdfghjkl", "zxcvbnm"], "123": ["1234567890", "-/:;()£&@\"", ".,?!'"] };
export const Keyboard: React.FC<{ kb: KB }> = ({ kb }) => {
  const W = 1080;
  const side = 10;
  const gap = 13;
  const kw = (W - side * 2 - gap * 9) / 10;
  const kh = 128;
  const rg = 26;
  const top0 = 128;
  const y = (r: number) => top0 + r * (kh + rg);
  const keys: { id: string; label: string; x: number; y: number; w: number; fn?: boolean }[] = [];
  const rows = ROWS[kb.layer];
  rows[0].split("").forEach((c, i) => keys.push({ id: c, label: c, x: side + i * (kw + gap), y: y(0), w: kw }));
  rows[1].split("").forEach((c, i) => keys.push({ id: c, label: c, x: side + (kb.layer === "abc" ? (kw + gap) / 2 : 0) + i * (kw + gap), y: y(1), w: kw }));
  const fnW = kw * 1.35;
  keys.push({ id: "shift", label: kb.layer === "abc" ? "⇧" : "#+=", x: side, y: y(2), w: fnW, fn: true });
  keys.push({ id: "back", label: "⌫", x: W - side - fnW, y: y(2), w: fnW, fn: true });
  if (kb.layer === "abc") {
    rows[2].split("").forEach((c, i) => keys.push({ id: c, label: c, x: side + 1.5 * (kw + gap) + i * (kw + gap), y: y(2), w: kw }));
  } else {
    const pw = (W - 2 * side - 2 * fnW - 6 * gap) / 5;
    rows[2].split("").forEach((c, i) => keys.push({ id: c, label: c, x: side + fnW + gap + i * (pw + gap), y: y(2), w: pw }));
  }
  keys.push({ id: "123", label: kb.layer === "abc" ? "123" : "ABC", x: side, y: y(3), w: kw * 1.3, fn: true });
  keys.push({ id: "emoji", label: "☺", x: side + kw * 1.3 + gap, y: y(3), w: kw, fn: true });
  const rw = kw * 2.3;
  keys.push({ id: " ", label: "space", x: side + kw * 2.3 + gap * 2, y: y(3), w: W - side * 2 - kw * 2.3 - gap * 3 - rw, fn: false });
  keys.push({ id: "return", label: "return", x: W - side - rw, y: y(3), w: rw, fn: true });
  const up = (c: string) => (kb.shift && kb.layer === "abc" && c.length === 1 ? c.toUpperCase() : c);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: KB_H, background: "#1F1F21", transform: `translateY(${(1 - kb.show) * KB_H}px)`, fontFamily: UI_SANS }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 118, display: "flex", alignItems: "center" }}>
        {kb.sug.map((t, i) => (
          <React.Fragment key={i}>
            {i ? <div style={{ width: 2, height: 56, background: "#48484A" }} /> : null}
            <div style={{ flex: 1, textAlign: "center", color: "#fff", fontSize: 44, margin: "0 10px", padding: "16px 0", borderRadius: 14, background: kb.sugPressed === i ? "#4A4A4D" : "transparent" }}>{t}</div>
          </React.Fragment>
        ))}
      </div>
      {keys.map((k) => {
        const down = kb.pressed === k.id;
        const letter = k.label.length === 1 && !k.fn;
        return (
          <React.Fragment key={k.id + k.x}>
            <div style={{ position: "absolute", left: k.x, top: k.y, width: k.w, height: kh, borderRadius: 14, background: down ? (letter ? "#7C7C80" : "#6A6A6E") : k.fn ? "#3A3A3C" : "#5B5B5E", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: letter ? 60 : k.id === " " ? 42 : 44, boxShadow: "0 3px 0 rgba(0,0,0,.5)" }}>
              {letter && down ? "" : up(k.label)}
            </div>
            {letter && down ? (
              <div style={{ position: "absolute", left: k.x + k.w / 2 - kw * 0.78, top: k.y - kh * 1.18, width: kw * 1.56, height: kh * 1.6, borderRadius: 22, background: "#8A8A8E", color: "#fff", display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: 18, fontSize: 92, boxShadow: "0 8px 24px rgba(0,0,0,.5)", zIndex: 5 }}>
                {up(k.label)}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Emoji drawn as Twemoji graphics (CC BY 4.0), inline in text.
const EMO: Record<string, string> = { "🎂": "1f382", "❤️": "2764", "🎉": "1f389", "🥰": "1f970", "🏡": "1f3e1", "🥳": "1f973", "🎈": "1f388", "😂": "1f602" };
export const Rich: React.FC<{ text: string; size?: number }> = ({ text, size = 1.15 }) => {
  const parts = text.split(/(🎂|❤️|🎉|🥰|🏡|🥳|🎈|😂)/u).filter(Boolean);
  return <>{parts.map((p, i) => (EMO[p] ? <Img key={i} src={staticFile(`whatsapp/emoji/${EMO[p]}.svg`)} style={{ width: `${size}em`, height: `${size}em`, verticalAlign: "-0.2em", margin: "0 0.04em" }} /> : <React.Fragment key={i}>{p}</React.Fragment>))}</>;
};
const pop = (a: number) => (a >= 1 ? 1 : 0.55 + 0.45 * a + Math.sin(Math.min(1, a) * Math.PI) * 0.16);

export type Bubble = { text: string; out: boolean; time: string; ticks?: 0 | 1 | 2 | 3; appear?: number; pulse?: number; from?: string; color?: string; react?: string; reactPop?: number; typing?: number; divider?: string };

// A chat screen. Messages stack from the bottom, above the input bar, like the real app.
export const ChatScreen: React.FC<{ time: string; name: string; bubbles: Bubble[]; typed?: string; caret?: boolean; wifi?: number; sendPress?: number; kb?: KB; sub?: string }> = ({ time, name, bubbles, typed = "", caret, wifi = 1, sendPress = 0, kb, sub = "tap here for contact info" }) => {
  const lift = kb ? KB_H * kb.show - (kb.show > 0 ? 40 * kb.show : 0) : 0;
  return (
  <div style={{ position: "absolute", inset: 0, background: "#0B141A", fontFamily: UI_SANS }}>
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 40%, rgba(255,255,255,0.03), transparent 60%)" }} />
    <StatusBar time={time} wifi={wifi} />
    <div style={{ position: "absolute", top: 140, left: 0, right: 0, height: 190, background: "rgba(18,24,28,0.97)", display: "flex", alignItems: "center", padding: "0 40px", gap: 22, borderBottom: "1px solid #1d272e" }}>
      <span style={{ color: "#E9EDEF", fontSize: 70, fontWeight: 300 }}>‹</span>
      <div style={{ width: 118, height: 118, borderRadius: 59, background: "linear-gradient(140deg, #4C6A7E, #2C3E4C)", color: "#E9EDEF", fontSize: 54, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center" }}>{name.startsWith("Family") ? <Rich text="🏡" size={1.1} /> : name[0]}</div>
      <div>
        <div style={{ color: "#E9EDEF", fontSize: 52, fontWeight: 600 }}><Rich text={name} /></div>
        <div style={{ color: "#8696A0", fontSize: 36, marginTop: 4 }}>{sub}</div>
      </div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, bottom: 250 + lift, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 16, padding: "0 44px" }}>
      <div style={{ alignSelf: "center", background: "#182229", color: "#8696A0", fontSize: 36, fontWeight: 500, padding: "12px 30px", borderRadius: 20, marginBottom: 14 }}>Today</div>
      {bubbles.map((b, i) => {
        const a = b.appear ?? 1;
        if (a <= 0) return null;
        if (b.divider) return <div key={i} style={{ alignSelf: "center", background: "#1D3A43", color: "#9ADCF0", fontSize: 34, fontWeight: 600, padding: "10px 30px", borderRadius: 18, opacity: a, transform: `scale(${pop(a)})` }}>{b.divider}</div>;
        if (b.typing !== undefined) {
          return (
            <div key={i} style={{ alignSelf: "flex-start", background: "#202C33", padding: "30px 40px", borderRadius: "10px 36px 36px 36px", display: "flex", gap: 14, opacity: Math.min(1, a * 2), transform: `scale(${pop(a)})`, transformOrigin: "left bottom" }}>
              {[0, 1, 2].map((d) => <div key={d} style={{ width: 22, height: 22, borderRadius: 11, background: "#8696A0", transform: `translateY(${Math.sin(b.typing! * 0.35 - d * 0.9) * 9}px)`, opacity: 0.6 + 0.4 * Math.sin(b.typing! * 0.35 - d * 0.9) }} />)}
            </div>
          );
        }
        return (
          <div key={i} style={{ position: "relative", alignSelf: b.out ? "flex-end" : "flex-start", maxWidth: 900, background: b.out ? "#005C4B" : "#202C33", color: "#E9EDEF", fontSize: 58, padding: b.from ? "18px 34px 22px 38px" : "26px 34px 22px 38px", marginBottom: b.react ? 40 : 0, borderRadius: b.out ? "36px 10px 36px 36px" : "10px 36px 36px 36px", opacity: Math.min(1, a * 1.6), transform: `translateY(${(1 - Math.min(1, a)) * 90}px) scale(${pop(a)})`, transformOrigin: b.out ? "right bottom" : "left bottom" }}>
            {b.from ? <div style={{ color: b.color ?? "#53BDEB", fontSize: 38, fontWeight: 600, marginBottom: 4 }}>{b.from}</div> : null}
            {b.react && (b.reactPop ?? 0) > 0 ? <div style={{ position: "absolute", left: b.out ? 30 : undefined, right: b.out ? undefined : 30, bottom: -46, background: "#202C33", border: "4px solid #0B141A", borderRadius: 34, padding: "4px 14px", fontSize: 44, transform: `scale(${pop(b.reactPop!) * 1.05})` }}><Rich text={b.react} /></div> : null}
            <Rich text={b.text} />
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10, marginLeft: 28, color: "rgba(233,237,239,0.6)", fontSize: 32, verticalAlign: -4 }}>
              {b.time}
              {b.out && b.ticks !== undefined ? (
                <span style={{ display: "inline-flex", transform: `scale(${1 + (b.pulse ?? 0) * 0.6})`, filter: b.pulse ? `drop-shadow(0 0 ${12 * (b.pulse ?? 0)}px #53BDEB)` : undefined }}>
                  <TickGlyph n={b.ticks} />
                </span>
              ) : null}
            </span>
          </div>
        );
      })}
    </div>
    <div style={{ position: "absolute", bottom: lift, left: 0, right: 0, height: 230, background: "#12181C", display: "flex", alignItems: "flex-start", padding: "32px 40px 0", gap: 30 }}>
      <span style={{ color: "#E9EDEF", fontSize: 64, lineHeight: "100px", fontWeight: 300 }}>+</span>
      <div style={{ flex: 1, minHeight: 104, borderRadius: 52, background: "#1F2C33", display: "flex", alignItems: "center", padding: "0 34px", color: "#E9EDEF", fontSize: 50 }}>
        <Rich text={typed} />
        {caret ? <span style={{ width: 4, height: 56, background: "#25D366", marginLeft: 4 }} /> : null}
      </div>
      <div style={{ width: 104, height: 104, borderRadius: 52, background: typed || sendPress ? "#25D366" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 - sendPress * 0.18})`, boxShadow: sendPress ? `0 0 ${40 * sendPress}px #25D366` : undefined }}>
        {typed || sendPress ? (
          <svg width={50} height={50} viewBox="0 0 24 24"><path d="M3 11.5 21 3l-6.5 18-3.2-7.3z" fill="#0B141A" /></svg>
        ) : (
          <svg width={46} height={60} viewBox="0 0 22 30"><rect x={6} y={2} width={10} height={17} rx={5} fill="none" stroke="#E9EDEF" strokeWidth={2.3} /><path d="M2 14a9 9 0 0 0 18 0M11 23v5" fill="none" stroke="#E9EDEF" strokeWidth={2.3} strokeLinecap="round" /></svg>
        )}
      </div>
    </div>
    {kb ? <Keyboard kb={kb} /> : null}
    <div style={{ position: "absolute", bottom: 22, left: "50%", transform: "translateX(-50%)", width: 380, height: 14, borderRadius: 7, background: "#E9EDEF", opacity: 0.85, zIndex: 6 }} />
  </div>
  );
};

// The lock screen: `wake` 0..1 fades the screen up from black, `note` 0..1 drops the WhatsApp notification in.
export const LockScreen: React.FC<{ time: string; date: string; wake: number; note: number }> = ({ time, date, wake, note }) => (
  <div style={{ position: "absolute", inset: 0, background: "#000" }}>
    <div style={{ position: "absolute", inset: 0, opacity: wake, transform: `scale(${1.08 - 0.08 * wake})`, background: "radial-gradient(ellipse at 50% 18%, #2B4A7A 0%, #122041 45%, #070B18 100%)", fontFamily: UI_SANS }}>
      <StatusBar time="" light />
      <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center", color: "#E6EBF5", fontSize: 58, fontWeight: 600 }}>{date}</div>
      <div style={{ position: "absolute", top: 320, width: "100%", textAlign: "center", color: "#F3F6FB", fontSize: 330, fontWeight: 700, letterSpacing: -8, lineHeight: 1 }}>{time}</div>
      {note > 0 ? (
        <div style={{ position: "absolute", top: 1180 + (1 - note) * -260, left: 44, right: 44, opacity: Math.min(1, note * 1.5), borderRadius: 56, background: "rgba(70,82,108,0.66)", padding: "38px 42px", display: "flex", gap: 32, alignItems: "center", color: "#F3F6FB", transform: `scale(${0.94 + 0.06 * note})` }}>
          <Img src={staticFile("whatsapp/whatsapp.svg")} style={{ width: 120, height: 120 }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 46, fontWeight: 600 }}>
              Adam<span style={{ color: "#C3CBDA", fontWeight: 400, fontSize: 38 }}>now</span>
            </div>
            <div style={{ fontSize: 46, marginTop: 8, color: "#E8ECF4" }}>Happy birthday!</div>
          </div>
        </div>
      ) : null}
      <div style={{ position: "absolute", bottom: 150, left: 110, right: 110, display: "flex", justifyContent: "space-between" }}>
        <div style={{ width: 140, height: 140, borderRadius: 70, background: "rgba(40,50,70,0.6)" }} />
        <div style={{ width: 140, height: 140, borderRadius: 70, background: "rgba(40,50,70,0.6)" }} />
      </div>
      <div style={{ position: "absolute", bottom: 22, left: "50%", transform: "translateX(-50%)", width: 380, height: 14, borderRadius: 7, background: "#E9EDEF", opacity: 0.85 }} />
    </div>
  </div>
);

// Message info: who has the message and who has read it.
export type InfoRow = { name: string; status: "read" | "delivered" | "waiting"; time: string; appear: number };
export const InfoScreen: React.FC<{ time: string; text: string; ticks: 1 | 2 | 3; rows: InfoRow[] }> = ({ time, text, ticks, rows }) => (
  <div style={{ position: "absolute", inset: 0, background: "#0B141A", fontFamily: UI_SANS }}>
    <StatusBar time={time} />
    <div style={{ position: "absolute", top: 190, width: "100%", textAlign: "center", color: "#E9EDEF", fontSize: 54, fontWeight: 600 }}>Message info</div>
    <div style={{ position: "absolute", top: 330, right: 44, background: "#005C4B", color: "#E9EDEF", fontSize: 54, padding: "24px 32px 20px 36px", borderRadius: "36px 10px 36px 36px" }}>
      <Rich text={text} />
      <span style={{ display: "inline-flex", alignItems: "center", gap: 10, marginLeft: 24, color: "rgba(233,237,239,0.6)", fontSize: 30 }}>23:59<TickGlyph n={ticks} /></span>
    </div>
    <div style={{ position: "absolute", top: 560, left: 44, right: 44, background: "#1F2C33", borderRadius: 34, padding: "10px 40px" }}>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 26, padding: "34px 0", borderBottom: i < rows.length - 1 ? "1px solid #2C3B44" : undefined, opacity: Math.min(1, r.appear * 1.8), transform: `translateX(${(1 - Math.min(1, r.appear)) * -60}px) scale(${pop(r.appear)})`, transformOrigin: "left center" }}>
          <div style={{ width: 96, height: 96, borderRadius: 48, background: ["#3E6B5A", "#4C5E8C", "#7A5B8C"][i % 3], color: "#fff", fontSize: 44, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center" }}>{r.name[0]}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: "#E9EDEF", fontSize: 48, fontWeight: 600 }}>{r.name}</div>
            <div style={{ color: r.status === "waiting" ? "#8696A0" : r.status === "read" ? "#53BDEB" : "#AEBAC1", fontSize: 36, marginTop: 4 }}>{r.status === "read" ? "Read" : r.status === "delivered" ? "Delivered" : "Not delivered yet"}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#8696A0", fontSize: 38 }}>
            {r.time}
            {r.status === "waiting" ? <TickGlyph n={1} /> : <TickGlyph n={r.status === "read" ? 3 : 2} />}
          </div>
        </div>
      ))}
    </div>
  </div>
);
