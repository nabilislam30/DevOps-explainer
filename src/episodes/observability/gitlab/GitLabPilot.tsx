import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { C, Backdrop, Card, Drum, Envelope, Grain, Plate, Stamp, Vignette, noise, r01, rowFs, rowPath, rowY, rows, win } from "../kit";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

// Observability Deep Dive, pilot: GitLab, 31 January 2017, taught as the dead man's switch.
// "Observatory" look (design/observability-series/). No voice-over yet: captions are the script, word for word,
// on ESTIMATED timings (scripts/observability/gitlab_est_timing.py). Script, score and sources:
// docs/observability/01-gitlab-backups.md. Rule values in the fix scene are an example, marked as such.

export const GITLAB_END_START = VO_END + 10;
export const GITLAB_FRAMES = GITLAB_END_START + 110;

type Sec = Exclude<keyof typeof VO_START, "end">;
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9:']/g, "");
// frame at which `word` (nth match) is spoken in section `sec`
const at = (sec: Sec, word: string, n = 0) => {
  const hits = VO_WORDS[sec].filter(([w]) => clean(w) === clean(word));
  if (!hits[n]) throw new Error(`cue not found: ${sec}/${word}`);
  return hits[n][1];
};
const S = VO_START;
const next = (k: Sec | "end") => (k === "end" ? GITLAB_END_START : S[k]);

// ---------------- captions ----------------

const FLAT = (Object.keys(VO_WORDS) as Sec[]).flatMap((k) => VO_WORDS[k].map(([w, t]) => ({ w, at: t, sec: k })));
const KEYS: [Sec, string][] = [
  ["hook", "nobody"], ["hook", "knew."], ["replica", "primary,"], ["replica", "300"], ["replica", "gigabytes"], ["bucket", "empty."],
  ["why", "failed."], ["why", "rejected"], ["restore", "18"], ["restore", "hours"], ["restore", "5,000"], ["restore", "projects"],
  ["fix", "dead"], ["fix", "man's"], ["fix", "switch."], ["fix", "paged."], ["quote", "last"], ["quote", "succeeded."],
];
const isKey = (sec: Sec, w: string) => KEYS.some(([s, k]) => s === sec && k === w);

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= GITLAB_END_START - 4) return null;
  let ci = -1;
  for (let i = 0; i < VO_CHUNKS.length; i++) if (VO_CHUNKS[i].from - 3 <= f) ci = i;
  if (ci < 0) return null;
  const ch = VO_CHUNKS[ci];
  const nx = VO_CHUNKS[ci + 1];
  if (f > ch.to + 26 && (!nx || f < nx.from - 3)) return null;
  const start = FLAT.findIndex((x) => x.at >= ch.from - 1);
  const words = ch.words.map((w, i) => FLAT[start + i] ?? { w, at: ch.from, sec: "hook" as Sec });
  return (
    <div style={{ position: "absolute", top: 150, left: 70, right: 70, font: "700 70px/1.12 ObsSans", letterSpacing: -1.2, color: C.ink }}>
      {words.map((w, i) => {
        const t = r01(f, w.at - 2, w.at + 6);
        const key = isKey(w.sec, w.w);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: 18, opacity: t, transform: `translateY(${(1 - t) * 20}px)`, color: key ? C.red : C.ink }}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

// ---------------- shared bits ----------------

const MAIN = { x: 50, y: 560, w: 980, h: 620 };
const ROWS = rows(6.5);
const rowOpacity = (th: number) => 0.25 + 0.75 * rowFs(th) ** 2;
const Cross: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 9, o = 1 }) => (
  <path d={`M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${y + s}`} stroke={C.red} strokeWidth={3} strokeLinecap="round" opacity={o} />
);

// ---------------- 1. hook: a drum of backup runs, none of them recorded ----------------

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const a = win(f, -20, next("replica") + 8, 14);
  if (a <= 0) return null;
  const stamp = at("hook", "nobody");
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Drum id="hook" {...MAIN} spin={f / 80} opacity={r01(f, 0, 18)}>
        {(g) =>
          ROWS.map((th, k) => {
            const p = r01(f, 10 + k * 5, 22 + k * 5, Easing.linear);
            if (p <= 0) return null;
            const xs = g.x0 + 10, xe = xs + (g.x1 - 6 - xs) * p;
            const y = rowY(g, th), o = rowOpacity(th);
            return (
              <g key={th} opacity={o}>
                <path d={rowPath(g, th, (x) => noise(`h${th}`, x, 10), xs, Math.min(xe, xs + 40))} fill="none" stroke={C.trace} strokeWidth={1.6} />
                {xe > xs + 40 ? <path d={rowPath(g, th, (x) => 0.6 * Math.sin(x / 7), xs + 40, xe)} fill="none" stroke={C.red} strokeWidth={1.4} opacity={0.45} /> : null}
                {p > 0.1 ? <Cross x={xs + 52} y={y} s={7 * rowFs(th) + 2} /> : null}
              </g>
            );
          })
        }
      </Drum>
      <Stamp x={540} y={870} text="NO RECENT BACKUP" at={stamp} size={46} />
      <Plate x={70} y={1300} w={330} lines={["GITLAB.COM", "31 JAN 2017"]} opacity={r01(f, 40, 56)} />
      <Plate x={680} y={1300} w={330} lines={["CHANNEL", "DB BACKUPS", "1 ROW = 1 RUN"]} opacity={r01(f, 52, 68)} align="right" />
    </AbsoluteFill>
  );
};

// ---------------- 2. replica: wrong server ----------------

const MINI_ROWS = rows(10);
const Replica: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.replica;
  const a = win(f, s0 - 8, next("bucket") + 8, 14);
  if (a <= 0) return null;
  const broken = at("replica", "broken");
  const wipe = at("replica", "wipe");
  const primary = at("replica", "primary,");
  const gb0 = at("replica", "300"), gb1 = at("replica", "stop");
  const L = { x: 40, y: 660, w: 480, h: 380 }, R = { x: 560, y: 660, w: 480, h: 380 };
  const tx = interpolate(f, [primary, primary + 10], [R.x, L.x], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const bracket = r01(f, wipe - 4, wipe + 8);
  const erase = r01(f, gb0, gb1, Easing.in(Easing.quad)) * 0.86;
  const gb = Math.round(300 * r01(f, gb0, gb1, Easing.in(Easing.quad)));
  const brk = r01(f, broken, broken + 14);
  const line = (k: string, v: string, from: number, red = false) => (
    <div style={{ opacity: r01(f, from, from + 8), whiteSpace: "pre", color: red ? C.redSoft : C.cardText }}>
      <span style={{ color: C.cardDim }}>{k}</span> {v}
    </div>
  );
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", font: "600 24px ObsMono", letterSpacing: ".2em", color: C.dim, opacity: r01(f, s0 + 4, s0 + 18) }}>
        31 JAN 2017 · AROUND 23:30 UTC
      </div>
      <Drum id="db1" {...L} spin={f / 70} opacity={r01(f, s0, s0 + 16)}>
        {(g) =>
          MINI_ROWS.map((th, k) => {
            const gone = 1 - k / (MINI_ROWS.length - 1) < erase; // erase from the top row down
            return gone ? null : <path key={th} d={rowPath(g, th, (x) => noise(`a${th}`, x, 6), g.x0 + 8, g.x1 - 6)} fill="none" stroke={C.trace} strokeWidth={1.3} opacity={rowOpacity(th)} />;
          })
        }
      </Drum>
      <Drum id="db2" {...R} spin={f / 70} opacity={r01(f, s0 + 4, s0 + 20)}>
        {(g) =>
          MINI_ROWS.map((th) => (
            <g key={th} opacity={rowOpacity(th)}>
              <path d={rowPath(g, th, (x) => noise(`b${th}`, x, 6), g.x0 + 8, g.x1 - 6)} fill="none" stroke={C.trace} strokeWidth={1.3} opacity={1 - brk} />
              <path d={rowPath(g, th, () => 0, g.x0 + 8, g.x1 - 6)} fill="none" stroke={C.red} strokeWidth={1.3} opacity={brk} />
            </g>
          ))
        }
      </Drum>
      <Plate x={L.x + 60} y={1110} w={360} lines={["db1", "PRIMARY"]} opacity={r01(f, s0 + 10, s0 + 24)} />
      <Plate x={R.x + 60} y={1110} w={360} lines={["db2", "SECONDARY"]} opacity={r01(f, s0 + 14, s0 + 28)} />
      <Stamp x={R.x + R.w / 2} y={R.y + R.h / 2} text="REPLICATION BROKEN" at={broken + 6} size={24} rot={-3} />
      {/* target bracket: aimed at db2, the command lands on db1 */}
      <div
        style={{
          position: "absolute", left: tx - 6, top: L.y - 34, width: L.w + 12, height: L.h + 58, border: `4px ${f >= primary ? "solid" : "dashed"} ${C.red}`, borderRadius: 14,
          opacity: bracket, transform: `scale(${1.08 - 0.08 * bracket})`,
        }}
      >
        <div style={{ position: "absolute", left: 18, top: -22, background: C.paperMid, padding: "4px 12px", font: "700 22px ObsMono", letterSpacing: ".12em", color: C.red }}>
          WIPE DATA DIRECTORY
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 70, top: 1290, width: 640, padding: "24px 30px", borderRadius: 18, background: C.card, font: "500 25px/1.6 ObsMono",
          boxShadow: "0 30px 60px rgba(0,0,0,.35)", opacity: r01(f, wipe, wipe + 12), transform: `translateY(${(1 - r01(f, wipe, wipe + 12)) * 40}px)`,
        }}
      >
        {line("meant for:", "db2 (secondary)", wipe + 4)}
        {line("ran on:   ", "db1 (primary)", primary + 4, true)}
        {line("removed:  ", `${gb0 <= f ? "~" : ""}${gb} GB`, gb0, true)}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- 3. bucket: the backup drawer is empty ----------------

const Bucket: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.bucket;
  const a = win(f, s0 - 8, next("why") + 8, 12);
  if (a <= 0) return null;
  const open = r01(f, at("bucket", "latest") - 4, at("bucket", "latest") + 22, Easing.out(Easing.cubic));
  const empty = at("bucket", "empty.");
  const pull = open * 300;
  return (
    <AbsoluteFill style={{ opacity: a }}>
      {/* cabinet */}
      <div style={{ position: "absolute", left: 170, top: 620, width: 740, height: 560, borderRadius: 16, background: "linear-gradient(180deg,#9A9EA3,#6C7177)", boxShadow: "0 40px 80px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.4)" }} />
      {/* drawer interior, revealed as the front slides toward us */}
      <div style={{ position: "absolute", left: 210, top: 700, width: 660, height: 60 + pull, borderRadius: 10, background: "linear-gradient(180deg,#2A2E32,#3E4348 70%,#50555B)", boxShadow: "inset 0 18px 30px rgba(0,0,0,.6)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 40 + pull * 0.35, textAlign: "center", font: "600 24px ObsMono", letterSpacing: ".2em", color: "#9AA1A8", opacity: r01(f, empty, empty + 10) }}>
          0 OBJECTS
        </div>
      </div>
      {/* drawer front */}
      <div
        style={{
          position: "absolute", left: 196, top: 740 + pull, width: 688, height: 210, borderRadius: 12, background: "linear-gradient(180deg,#B9BDC2,#8A8F95)",
          boxShadow: `0 ${20 + open * 30}px ${40 + open * 30}px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.5)`, transform: `scale(${1 + open * 0.05})`,
        }}
      >
        <div style={{ position: "absolute", left: 194, top: 38, width: 300, padding: "12px 0", textAlign: "center", background: "#F1F0EC", border: "2px solid #5E6369", font: "600 24px ObsMono", letterSpacing: ".1em", color: C.ink }}>
          S3 · DB BACKUPS
        </div>
        <div style={{ position: "absolute", left: 264, top: 132, width: 160, height: 26, borderRadius: 13, background: "linear-gradient(180deg,#5E6369,#3A3E42)" }} />
      </div>
      <Stamp x={540} y={760 + pull * 0.4} text="EMPTY" at={empty} size={64} rot={-6} />
    </AbsoluteFill>
  );
};

// ---------------- 4. why: every run failed, every warning bounced ----------------

const MAIL = { x: 540, y: 1395 };
const Why: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.why;
  const a = win(f, s0 - 8, next("restore") + 8, 12);
  if (a <= 0) return null;
  const vers = at("why", "older");
  const mail = at("why", "each");
  const rej = at("why", "rejected");
  const sent = [2, 5, 8, 11, 14, 17]; // rows whose warning emails we follow
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Drum id="why" {...MAIN} spin={f / 80} opacity={r01(f, s0 - 6, s0 + 10)}>
        {(g) =>
          ROWS.map((th, k) => {
            const p = r01(f, s0 + 4 + k * 4, s0 + 12 + k * 4, Easing.linear);
            if (p <= 0) return null;
            const xs = g.x0 + 10, xf = xs + 60 + ((k * 37) % 50);
            return (
              <g key={th} opacity={rowOpacity(th)}>
                <path d={rowPath(g, th, (x) => noise(`w${th}`, x, 9), xs, xs + (xf - xs) * p)} fill="none" stroke={C.trace} strokeWidth={1.6} />
                {p >= 1 ? <Cross x={xf + 12} y={rowY(g, th)} s={7 * rowFs(th) + 2} /> : null}
              </g>
            );
          })
        }
      </Drum>
      {/* version mismatch */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, opacity: r01(f, vers, vers + 12), transform: `translateY(${(1 - r01(f, vers, vers + 12)) * 20}px)` }}>
        <div style={{ padding: "12px 22px", borderRadius: 10, background: C.card, color: C.cardText, font: "600 30px ObsMono" }}>pg_dump 9.2</div>
        <div style={{ font: "italic 400 64px ObsSerif", color: C.red, lineHeight: 1 }}>≠</div>
        <div style={{ padding: "12px 22px", borderRadius: 10, background: C.card, color: C.cardText, font: "600 30px ObsMono" }}>PostgreSQL 9.6</div>
      </div>
      {/* warning emails fly to the mail server and bounce */}
      {sent.map((k, i) => {
        const th = ROWS[k];
        const sx = MAIN.x + 40 + 10 + 60 + ((k * 37) % 50) + 12, sy = MAIN.y + 310 - 300 * Math.sin((th * Math.PI) / 180);
        const go = r01(f, mail + i * 4, mail + i * 4 + 22, Easing.inOut(Easing.cubic));
        const back = r01(f, rej + i * 2, rej + i * 2 + 24, Easing.in(Easing.quad));
        if (go <= 0) return null;
        const tx = MAIL.x - 150 + i * 60, ty = MAIL.y - 70;
        const x = interpolate(go, [0, 1], [sx, tx]) - back * (80 + i * 30);
        const y = interpolate(go, [0, 1], [sy, ty]) - Math.sin(go * Math.PI) * 120 + back * 220;
        return <Envelope key={k} x={x} y={y} s={1.1} color={back > 0 ? "#F3D6D1" : "#F4F3EF"} opacity={1 - back} rot={back * -40 + (1 - go) * 10} />;
      })}
      <Plate x={MAIL.x - 260} y={MAIL.y - 30} w={520} lines={["RECEIVING MAIL SERVER"]} opacity={r01(f, mail - 6, mail + 8)} align="left" />
      <Stamp x={MAIL.x} y={MAIL.y + 100} text="REJECTED" at={rej + 4} size={44} rot={-3} />
    </AbsoluteFill>
  );
};

// ---------------- 5. restore: the 6-hour snapshot and what was lost ----------------

const Restore: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.restore;
  const a = win(f, s0 - 8, next("fix") + 8, 12);
  if (a <= 0) return null;
  const snap = at("restore", "snapshot");
  const lost = at("restore", "earlier,");
  const down = at("restore", "18");
  const proj = at("restore", "5,000");
  // strip runs 16:00 -> 01:00 UTC
  const W = 1160, H = 440, t2x = (h: number) => 60 + ((h - 16) / 9) * (W - 120);
  const draw = r01(f, s0, s0 + 70, Easing.inOut(Easing.quad));
  const xEnd = 30 + (W - 60) * draw;
  const wipeX = t2x(23.5);
  let d = "";
  for (let x = 30; x <= xEnd; x += 2) {
    const y = 250 + (x < wipeX ? noise("r", x, 22) + Math.sin(x / 5) * 6 : 0);
    d += `${x === 30 ? "M" : "L"}${x},${y.toFixed(1)}`;
  }
  const big = (n: number) => r01(f, n, n + 12, Easing.out(Easing.back(1.6)));
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <div style={{ position: "absolute", left: -40, top: 620, width: W, height: H, transform: "rotate(-3deg)", background: "#F1F2EF", boxShadow: "0 50px 90px rgba(0,0,0,.35),0 4px 10px rgba(0,0,0,.3)" }}>
        <svg width={W} height={H}>
          {Array.from({ length: Math.floor(W / 20) + 1 }, (_, i) => (
            <line key={`v${i}`} x1={i * 20} x2={i * 20} y1={0} y2={H} stroke={i % 5 === 0 ? "#B5BDC4" : "#DCE1E5"} strokeWidth={i % 5 === 0 ? 1.3 : 0.8} />
          ))}
          {Array.from({ length: Math.floor(H / 20) + 1 }, (_, i) => (
            <line key={`h${i}`} y1={i * 20} y2={i * 20} x1={0} x2={W} stroke={i % 5 === 0 ? "#B5BDC4" : "#DCE1E5"} strokeWidth={i % 5 === 0 ? 1.3 : 0.8} />
          ))}
          {/* lost window 17:20 - 00:00 */}
          <rect x={t2x(17 + 20 / 60)} y={40} width={t2x(24) - t2x(17 + 20 / 60)} height={330} fill="rgba(200,50,31,.12)" opacity={r01(f, lost, lost + 14)} />
          {[18, 20, 22, 24].map((h) => (
            <text key={h} x={t2x(h)} y={410} textAnchor="middle" fontFamily="ObsMono" fontSize={22} fill="#4E5A64">{`${String(h % 24).padStart(2, "0")}:00`}</text>
          ))}
          <path d={d} fill="none" stroke={C.trace} strokeWidth={3.2} strokeLinejoin="round" />
          {/* snapshot flag */}
          <g opacity={r01(f, snap, snap + 10)}>
            <line x1={t2x(17 + 20 / 60)} x2={t2x(17 + 20 / 60)} y1={60} y2={370} stroke={C.ink} strokeWidth={3} />
            <rect x={t2x(17 + 20 / 60) + 8} y={60} width={250} height={74} rx={8} fill={C.card} />
            <text x={t2x(17 + 20 / 60) + 24} y={92} fontFamily="ObsMono" fontWeight={600} fontSize={22} fill={C.cardText}>SNAPSHOT</text>
            <text x={t2x(17 + 20 / 60) + 24} y={122} fontFamily="ObsMono" fontSize={20} fill={C.cardDim}>~17:20 UTC</text>
          </g>
          {/* wipe marker */}
          <g opacity={r01(f, s0 + 50, s0 + 60)}>
            <line x1={wipeX} x2={wipeX} y1={60} y2={370} stroke={C.red} strokeWidth={3} strokeDasharray="10 8" />
            <text x={wipeX - 12} y={92} textAnchor="end" fontFamily="ObsMono" fontWeight={600} fontSize={22} fill={C.red}>WIPE ~23:30</text>
          </g>
          <text x={(t2x(17.33) + t2x(24)) / 2} y={350} textAnchor="middle" fontFamily="ObsMono" fontWeight={600} fontSize={22} letterSpacing="2" fill={C.red} opacity={r01(f, lost + 6, lost + 18)}>
            CHANGES LOST · 17:20 TO 00:00 UTC
          </text>
        </svg>
      </div>
      <div style={{ position: "absolute", left: 70, top: 1150, opacity: big(down), transform: `scale(${0.9 + 0.1 * big(down)})`, transformOrigin: "left center" }}>
        <div style={{ font: "400 200px/0.9 ObsSerif", color: C.ink }}>18 h</div>
        <div style={{ font: "600 24px ObsMono", letterSpacing: ".2em", color: C.dim, marginTop: 10 }}>GITLAB.COM DOWN</div>
      </div>
      <div style={{ position: "absolute", right: 70, top: 1150, textAlign: "right", opacity: big(proj), transform: `scale(${0.9 + 0.1 * big(proj)})`, transformOrigin: "right center" }}>
        <div style={{ font: "italic 400 200px/0.9 ObsSerif", color: C.red }}>~5,000</div>
        <div style={{ font: "600 24px ObsMono", letterSpacing: ".2em", color: C.dim, marginTop: 10 }}>PROJECTS AFFECTED</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- 6. fix: the dead man's switch ----------------

const Fix: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.fix;
  const a = win(f, s0 - 8, next("quote") + 8, 12);
  if (a <= 0) return null;
  const miss = at("fix", "doesn't");
  const paged = at("fix", "paged.");
  const nOk = 12; // rows that checked in; the two silent rows land at the front of the drum
  const hours = Math.round(interpolate(f, [miss - 10, paged], [6, 52], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const late = hours > 48;
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Drum id="fix" {...MAIN} spin={f / 80} opacity={r01(f, s0 - 6, s0 + 10)}>
        {(g) =>
          ROWS.slice(0, nOk + 2).map((th, k) => {
            const silent = k >= nOk;
            const t0 = silent ? miss - 6 + (k - nOk) * 22 : s0 + 4 + k * 4;
            const p = r01(f, t0, t0 + (silent ? 18 : 8), Easing.linear);
            if (p <= 0) return null;
            const xs = g.x0 + 10, xe = xs + (g.x1 - 6 - xs) * p;
            return (
              <path
                key={th}
                d={rowPath(g, th, (x) => noise(`f${th}`, x, 5) - (silent ? 0 : 46 * Math.exp(-((x - 330) ** 2) / (2 * 9 * 9))), xs, xe)}
                fill="none"
                stroke={silent ? C.red : C.trace}
                strokeWidth={silent ? 2.2 : 1.5}
                opacity={rowOpacity(th)}
              />
            );
          })
        }
      </Drum>
      <div style={{ position: "absolute", left: MAIN.x + 40 + 330 - 120, top: 520, width: 240, textAlign: "center", font: "600 20px ObsMono", letterSpacing: ".16em", color: C.dim, opacity: r01(f, at("fix", "checks"), at("fix", "checks") + 10) }}>
        CHECK-IN
      </div>
      <Card x={70} y={1270} w={600} head="DEAD MAN'S SWITCH" headColor="#C9CED2" at={s0 + 30} lines={[["expects:", "check-in after every run"], ["page if:", "silent for 48h"]]} />
      {f >= paged ? <Card x={70} y={1270} w={600} head="PAGING ON-CALL" at={paged} pulseFrom={paged} lines={[["reason: ", "no backup check-in"], ["silent: ", `${hours}h`]]} revealStep={0} /> : null}
      <div style={{ position: "absolute", right: 70, top: 1290, width: 300, padding: "18px 22px", borderRadius: 10, background: late ? C.red : "linear-gradient(160deg,#8C9096,#5E6369)", color: "#F4F4F2", font: "600 19px/1.6 ObsMono", letterSpacing: ".1em", opacity: r01(f, miss - 10, miss) }}>
        <div>LAST CHECK-IN</div>
        <div style={{ font: "600 44px ObsMono", letterSpacing: 0 }}>{hours}h ago</div>
      </div>
      <div style={{ position: "absolute", right: 70, top: 1440, font: "500 18px ObsMono", letterSpacing: ".1em", color: C.dim, opacity: r01(f, s0 + 40, s0 + 50) }}>EXAMPLE RULE</div>
    </AbsoluteFill>
  );
};

// ---------------- 7. quote: the key metric ----------------

const Quote: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = S.quote;
  const a = win(f, s0 - 8, GITLAB_END_START + 6, 12);
  if (a <= 0) return null;
  const key = at("quote", "last");
  return (
    <AbsoluteFill style={{ opacity: a }}>
      <Drum id="quote" {...MAIN} spin={f / 80} opacity={0.35}>
        {(g) => ROWS.map((th) => <path key={th} d={rowPath(g, th, (x) => noise(`q${th}`, x, 5) - 40 * Math.exp(-((x - 330) ** 2) / 162), g.x0 + 10, g.x1 - 6)} fill="none" stroke={C.trace} strokeWidth={1.4} opacity={rowOpacity(th)} />)}
      </Drum>
      <div style={{ position: "absolute", left: 170, right: 170, top: 700, padding: "40px 44px", borderRadius: 22, background: C.card, color: C.cardText, boxShadow: "0 40px 80px rgba(0,0,0,.4)", opacity: r01(f, s0, s0 + 14), transform: `translateY(${(1 - r01(f, s0, s0 + 14)) * 40}px)` }}>
        <div style={{ font: "600 22px ObsMono", letterSpacing: ".18em", color: C.cardDim }}>KEY METRIC OF A BATCH JOB</div>
        <div style={{ font: "italic 400 92px/1 ObsSerif", marginTop: 18, color: f >= key ? "#FF8A78" : C.cardText }}>last success time</div>
        <div style={{ font: "500 22px/1.5 ObsMono", color: C.cardDim, marginTop: 22, opacity: r01(f, key, key + 10) }}>page when it is too long ago</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1290, textAlign: "center", font: "500 20px ObsMono", letterSpacing: ".08em", color: C.dim, opacity: r01(f, s0 + 10, s0 + 20) }}>
        SOURCE: PROMETHEUS DOCS, INSTRUMENTATION
      </div>
    </AbsoluteFill>
  );
};

// ---------------- end card ----------------

const End: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = GITLAB_END_START;
  if (f < s0 - 6) return null;
  const t = (d: number) => r01(f, s0 + d, s0 + d + 14);
  return (
    <AbsoluteFill style={{ opacity: r01(f, s0 - 6, s0 + 8) }}>
      <div style={{ position: "absolute", left: 70, right: 70, top: 560 }}>
        <div style={{ font: "600 24px ObsMono", letterSpacing: ".22em", color: C.dim, opacity: t(0) }}>OBSERVABILITY DEEP DIVE · PILOT</div>
        <div style={{ font: "400 150px/0.95 ObsSerif", color: C.ink, marginTop: 30, opacity: t(6), transform: `translateY(${(1 - t(6)) * 24}px)` }}>Dead man&apos;s</div>
        <div style={{ font: "italic 400 150px/0.95 ObsSerif", color: C.red, opacity: t(12), transform: `translateY(${(1 - t(12)) * 24}px)` }}>switch.</div>
        <div style={{ font: "600 30px ObsSans", color: C.ink, marginTop: 50, opacity: t(22) }}>@devwithnabil</div>
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1290, font: "500 19px/1.6 ObsMono", color: C.dim, opacity: t(26) }}>
        <div>Facts: GitLab postmortem (10 Feb 2017), Prometheus docs.</div>
        <div>Not affiliated with or endorsed by GitLab or the Prometheus project.</div>
      </div>
    </AbsoluteFill>
  );
};

const Brand: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= GITLAB_END_START) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 96, display: "flex", justifyContent: "space-between", font: "600 20px ObsMono", letterSpacing: ".18em", color: C.dim, opacity: r01(f, 0, 14) * (1 - r01(f, GITLAB_END_START - 10, GITLAB_END_START)) }}>
      <span>OBSERVABILITY DEEP DIVE</span>
      <span>PILOT</span>
    </div>
  );
};

export const GitLabPilot: React.FC = () => {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, GITLAB_FRAMES], [1.03, 1.0]);
  return (
    <AbsoluteFill style={{ fontFamily: "ObsSans", overflow: "hidden" }}>
      <Backdrop />
      <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: "50% 50%" }}>
        <Hook />
        <Replica />
        <Bucket />
        <Why />
        <Restore />
        <Fix />
        <Quote />
        <End />
      </AbsoluteFill>
      <Brand />
      <Captions />
      <Vignette />
      <Grain />
      <Audio src={staticFile("audio/obs_gitlab_bed.wav")} />
    </AbsoluteFill>
  );
};
