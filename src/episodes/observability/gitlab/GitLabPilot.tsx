import React from "react";
import { AbsoluteFill, Easing, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { C, Backdrop, Envelope, Grain, Stamp, Vignette, r01 } from "../kit";
import { Arrow, Browser, Bucket, Check, DbCylinder, Label, Logo, Phone, Terminal } from "./props";
import { VO_CHUNKS, VO_END, VO_START, VO_WORDS } from "./vo";

// Observability Deep Dive, pilot (v2): GitLab, 31 January 2017, taught as the dead man's switch.
// v2 after feedback on v1 (too abstract, not enough motion): literal props (GitLab.com, db1/db2 database servers,
// the terminal, the S3 bucket, pg_dump, the bounced emails, the restore, a pager), a moving camera rig in every shot,
// whip transitions, streaming data and parallax. Captions: the script word for word in a lower band, on ESTIMATED
// timings (scripts/observability/gitlab_est_timing.py). Sources: docs/observability/01-gitlab-backups.md.

export const GITLAB_END_START = VO_END + 10;
export const GITLAB_FRAMES = GITLAB_END_START + 120;

type Sec = Exclude<keyof typeof VO_START, "end">;
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9:']/g, "");
const at = (sec: Sec, word: string, n = 0) => {
  const hits = VO_WORDS[sec].filter(([w]) => clean(w) === clean(word));
  if (!hits[n]) throw new Error(`cue not found: ${sec}/${word}`);
  return hits[n][1];
};
const S = VO_START;
const ez = Easing.inOut(Easing.cubic);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------------- camera rig ----------------
// keys: [frame, focusX, focusY, scale]; the focus point is centred at (540, 760), the middle of the stage above the captions.
type Key = [number, number, number, number];
const cam = (f: number, keys: Key[]) => {
  let k = 0;
  while (k < keys.length - 1 && f > keys[k + 1][0]) k++;
  const a = keys[k], b = keys[Math.min(k + 1, keys.length - 1)];
  const t = b[0] === a[0] ? 1 : ez(Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0]))));
  return { fx: a[1] + (b[1] - a[1]) * t, fy: a[2] + (b[2] - a[2]) * t, s: a[3] + (b[3] - a[3]) * t };
};
// small handheld drift, plus optional shake
const drift = (f: number, amp = 6) => ({ x: Math.sin(f / 47) * amp + Math.sin(f / 23) * amp * 0.3, y: Math.cos(f / 53) * amp * 0.8 });

const Shot: React.FC<{ from: number; to: number; keys: Key[]; shake?: (f: number) => number; children: React.ReactNode }> = ({ from, to, keys, shake, children }) => {
  const f = useCurrentFrame();
  if (f < from - 10 || f > to + 10) return null;
  const c = cam(f, keys);
  const d = drift(f);
  const sh = shake ? shake(f) : 0;
  const sx = (random(`sx${f}`) - 0.5) * 16 * sh, sy = (random(`sy${f}`) - 0.5) * 16 * sh;
  // whip in from the right, whip out to the left, with motion blur
  const tin = r01(f, from - 10, from + 6, Easing.out(Easing.cubic));
  const tout = r01(f, to - 6, to + 10, Easing.in(Easing.cubic));
  const whip = (1 - tin) * 900 - tout * 900;
  const blur = (1 - tin) * 18 + tout * 18;
  return (
    <AbsoluteFill style={{ filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: Math.min(1, tin * 1.4) * Math.min(1, (1 - tout) * 1.4) }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(${540 - c.fx * c.s + d.x + sx + whip}px, ${760 - c.fy * c.s + d.y + sy}px) scale(${c.s})` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

// parallax background: a faint survey grid and floating dust that move with time
const Atmosphere: React.FC = () => {
  const f = useCurrentFrame();
  const gx = (f * 0.6) % 120, gy = (f * 0.25) % 120;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: -120, backgroundImage: "linear-gradient(rgba(0,0,0,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.045) 1px,transparent 1px)", backgroundSize: "120px 120px", transform: `translate(${-gx}px,${-gy}px)` }} />
      {Array.from({ length: 40 }, (_, i) => {
        const x = (random(`dx${i}`) * 1200 + f * (0.3 + random(`dv${i}`) * 0.8)) % 1200 - 60;
        const y = (random(`dy${i}`) * 2000 - f * (0.2 + random(`dw${i}`) * 0.5) + 4000) % 2000 - 40;
        const r = 1.5 + random(`dr${i}`) * 3;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: "rgba(40,44,48,.18)", filter: "blur(.6px)" }} />;
      })}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 60% 40% at ${50 + Math.sin(f / 90) * 12}% ${30 + Math.cos(f / 110) * 6}%, rgba(255,255,255,.35), rgba(255,255,255,0) 70%)` }} />
    </AbsoluteFill>
  );
};

// ---------------- captions (lower band) ----------------

const FLAT = (Object.keys(VO_WORDS) as Sec[]).flatMap((k) => VO_WORDS[k].map(([w, t]) => ({ w, at: t, sec: k })));
const KEYS: [Sec, string][] = [
  ["hook", "GitLab"], ["hook", "nobody"], ["hook", "knew."], ["replica", "primary,"], ["replica", "300"], ["replica", "gigabytes"], ["bucket", "empty."],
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
    <div style={{ position: "absolute", top: 1345, left: 80, right: 80, textAlign: "center", font: "700 60px/1.14 ObsSans", letterSpacing: -0.8, color: C.ink, textShadow: "0 2px 18px rgba(233,232,228,.9)" }}>
      {words.map((w, i) => {
        const t = r01(f, w.at - 2, w.at + 6);
        return (
          <span key={i} style={{ display: "inline-block", margin: "0 9px", opacity: t, transform: `translateY(${(1 - t) * 18}px) scale(${0.96 + 0.04 * t})`, color: isKey(w.sec, w.w) ? C.red : C.ink }}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

// ---------------- 1. hook: GitLab.com, and no recent backups ----------------

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const from = 0, to = S.replica;
  const stamp = at("hook", "nobody");
  const keys: Key[] = [[0, 540, 540, 2.0], [70, 540, 560, 1.4], [150, 540, 740, 1.12], [to, 540, 760, 1.2]];
  return (
    <Shot from={from} to={to} keys={keys}>
      <Browser x={110} y={260} w={860} h={560} url="gitlab.com" opacity={r01(f, 0, 12)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center", transform: `scale(${1 + 0.04 * Math.sin(f / 30)})` }}>
          <Logo name="gitlab-logo-wordmark" w={520} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", font: "600 26px ObsMono", letterSpacing: ".18em", color: C.dim, opacity: r01(f, 30, 44) }}>
          31 JANUARY 2017
        </div>
      </Browser>
      {/* the backup shelf: every slot empty */}
      <div style={{ position: "absolute", left: 110, top: 880, width: 860, font: "700 20px ObsSans", letterSpacing: ".22em", color: C.dim, opacity: r01(f, 90, 104) }}>PRODUCTION DATABASE · RECENT BACKUPS</div>
      {Array.from({ length: 6 }, (_, i) => {
        const t0 = 100 + i * 9;
        const p = r01(f, t0, t0 + 14, Easing.out(Easing.back(1.6)));
        const x = 110 + i * 146;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: 930, width: 124, height: 150, borderRadius: 12, border: `3px dashed ${f > t0 + 12 ? C.red : "#8D9296"}`, opacity: p, transform: `translateY(${(1 - p) * 60}px) rotate(${(1 - p) * 8}deg)` }}>
            <Check x={62} y={75} ok={false} o={r01(f, t0 + 12, t0 + 18)} s={52} />
          </div>
        );
      })}
      <Stamp x={540} y={1180} text="NO RECENT BACKUP" at={stamp} size={46} />
    </Shot>
  );
};

// ---------------- 2. replica: data stops flowing, the wipe runs on the wrong server ----------------

const DB1 = { x: 120, y: 300, w: 300, h: 420 }, DB2 = { x: 660, y: 300, w: 300, h: 420 };
const Replica: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.replica, to = S.bucket;
  const broken = at("replica", "broken"), wipe = at("replica", "wipe"), primary = at("replica", "primary,");
  const gb0 = at("replica", "300"), gb1 = at("replica", "stop");
  const keys: Key[] = [
    [from, 540, 560, 1.25], [broken, 600, 540, 1.4], [wipe - 6, 540, 560, 1.25], [wipe + 30, 540, 1060, 1.12],
    [primary - 4, 540, 1060, 1.15], [primary + 8, 540, 1030, 1.16], [gb0 - 4, 540, 1030, 1.14], [gb0 + 14, DB1.x + 150, 560, 1.65], [gb1 + 10, DB1.x + 170, 580, 1.5], [to, 540, 700, 1.2],
  ];
  const drain = r01(f, gb0, gb1, Easing.in(Easing.quad));
  const level1 = 0.88 - 0.86 * drain;
  const gb = Math.round(300 * drain);
  const jam = r01(f, broken, broken + 20);
  const shake = (g: number) => Math.exp(-((g - primary) ** 2) / 30) * 0.8 + (g >= gb0 && g <= gb1 ? 0.25 : 0);
  // replication stream: packets from db1 to db2; after the break they slow, bunch up and turn red
  const lineY = 520, x1 = DB1.x + DB1.w + 10, x2 = DB2.x - 10;
  const packets = Array.from({ length: 9 }, (_, i) => {
    const speed = interpolate(jam, [0, 1], [4.2, 0.0]);
    const travelled = f < broken ? (f - from) * 4.2 : (broken - from) * 4.2 + (f - broken) * speed * (1 - jam * 0.5);
    const pos = (travelled + i * ((x2 - x1) / 9)) % (x2 - x1);
    return x1 + (jam > 0.6 ? Math.min(pos, (x2 - x1) * 0.55 + i * 6) : pos);
  });
  return (
    <Shot from={from} to={to} keys={keys} shake={shake}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", font: "600 26px ObsMono", letterSpacing: ".2em", color: C.dim, opacity: r01(f, from + 4, from + 18) }}>31 JAN 2017 · AROUND 23:30 UTC</div>
      <DbCylinder id="db1" {...DB1} level={level1} alarm={drain > 0.05 ? 1 : 0} />
      <DbCylinder id="db2" {...DB2} level={0.86} alarm={jam > 0.5 ? 1 : 0} />
      <Label x={DB1.x - 60} y={DB1.y + DB1.h + 60} w={DB1.w + 120} top="db1.cluster.gitlab.com" sub="PRIMARY" o={r01(f, from + 8, from + 22)} color={drain > 0.05 ? C.red : C.ink} />
      <Label x={DB2.x - 60} y={DB2.y + DB2.h + 60} w={DB2.w + 120} top="db2.cluster.gitlab.com" sub="SECONDARY" o={r01(f, from + 12, from + 26)} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={x1} x2={x2} y1={lineY} y2={lineY} stroke={jam > 0.5 ? C.red : "#8D9296"} strokeWidth={4} strokeDasharray={jam > 0.5 ? "10 10" : undefined} />
        {packets.map((px, i) => (
          <rect key={i} x={px - 11} y={lineY - 11} width={22} height={22} rx={5} fill={jam > 0.5 ? C.red : "#2F4A5C"} opacity={0.9} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: x1, width: x2 - x1, top: lineY - 64, textAlign: "center", font: "700 18px ObsSans", letterSpacing: ".2em", color: jam > 0.5 ? C.red : C.dim, opacity: r01(f, from + 16, from + 30) }}>
        {jam > 0.5 ? "REPLICATION STOPPED" : "REPLICATION"}
      </div>
      {/* target brackets: meant for db2, landed on db1 */}
      <div style={{ position: "absolute", left: DB2.x - 30, top: DB2.y - 40, width: DB2.w + 60, height: DB2.h + 90, border: `4px dashed ${C.red}`, borderRadius: 18, opacity: r01(f, wipe, wipe + 8) * (1 - r01(f, primary, primary + 6)) }}>
        <div style={{ position: "absolute", left: 16, top: -20, padding: "2px 10px", background: C.paperMid, font: "700 20px ObsMono", color: C.red, letterSpacing: ".1em" }}>MEANT FOR</div>
      </div>
      <div style={{ position: "absolute", left: DB1.x - 30, top: DB1.y - 40, width: DB1.w + 60, height: DB1.h + 90, border: `5px solid ${C.red}`, borderRadius: 18, opacity: r01(f, primary, primary + 4), transform: `scale(${1.15 - 0.15 * r01(f, primary, primary + 6)})` }}>
        <div style={{ position: "absolute", left: 16, top: -20, padding: "2px 10px", background: C.paperMid, font: "700 20px ObsMono", color: C.red, letterSpacing: ".1em" }}>RAN ON</div>
      </div>
      {/* deleted-data counter floating over db1 */}
      <div style={{ position: "absolute", left: DB1.x - 20, top: DB1.y + 120, width: DB1.w + 40, textAlign: "center", opacity: r01(f, gb0, gb0 + 6) }}>
        <div style={{ display: "inline-block", padding: "10px 22px", borderRadius: 12, background: C.red, color: "#fff", font: "700 44px ObsMono", boxShadow: "0 16px 30px rgba(200,50,31,.35)" }}>−{gb} GB</div>
        <div style={{ marginTop: 10, font: "700 20px ObsSans", letterSpacing: ".2em", color: C.red, opacity: r01(f, gb1, gb1 + 8) }}>STOPPED</div>
      </div>
      <Terminal
        x={70}
        y={880}
        w={940}
        title="engineer's terminal"
        opacity={r01(f, wipe - 4, wipe + 10) * (1 - r01(f, gb0 - 2, gb0 + 10))}
        note="Reconstruction: the exact command wasn't published."
        lines={[
          { t: "# replica is broken: clear its data dir and resync", at: wipe + 2, color: "#7E8A93", cps: 2.4 },
          { t: "db1.cluster.gitlab.com:~$ ", at: wipe + 26, color: f >= primary ? C.redSoft : "#9FC3D6", cps: 3 },
          { t: "sudo rm -rf /var/opt/gitlab/postgresql/data", at: wipe + 36, cps: 2.2 },
        ]}
      />
    </Shot>
  );
};

// ---------------- 3. bucket: diving into an empty S3 bucket ----------------

const Bucket3: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.bucket, to = S.why;
  const empty = at("bucket", "empty.");
  const keys: Key[] = [[from, 540, 640, 1.1], [empty - 6, 540, 560, 2.1], [empty + 4, 540, 720, 1.28], [to, 540, 740, 1.22]];
  return (
    <Shot from={from} to={to} keys={keys} shake={(g) => Math.exp(-((g - empty) ** 2) / 20) * 0.7}>
      <Bucket x={240} y={380} w={600} h={520} />
      <div style={{ position: "absolute", left: 240, top: 290, width: 600, textAlign: "center", font: "700 22px ObsSans", letterSpacing: ".22em", color: C.dim }}>S3 BUCKET · DATABASE BACKUPS</div>
      {/* the panel that lists what is inside */}
      <div style={{ position: "absolute", left: 240, top: 980, width: 600, borderRadius: 16, background: C.card, color: C.cardText, padding: "22px 28px", boxShadow: "0 30px 60px rgba(0,0,0,.35)", opacity: r01(f, empty - 2, empty + 10), transform: `translateX(${(1 - r01(f, empty - 2, empty + 12)) * 300}px)` }}>
        <div style={{ font: "600 26px ObsMono" }}>Objects (0)</div>
        <div style={{ font: "500 22px ObsMono", color: C.cardDim, marginTop: 8 }}>No backups found</div>
      </div>
      <Stamp x={540} y={560} text="EMPTY" at={empty} size={72} rot={-6} />
    </Shot>
  );
};

// ---------------- 4. why: pg_dump 9.2 vs PostgreSQL 9.6, and the bounced warnings ----------------
// Vertical layout for 9:16: cron -> pg_dump -> PostgreSQL down the left; failed runs, the log and the mail server on the right.

const Why: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.why, to = S.restore;
  const vers = at("why", "older"), failed = at("why", "failed."), mail = at("why", "each"), rej = at("why", "rejected");
  const keys: Key[] = [
    [from, 290, 560, 1.45], [vers - 4, 280, 760, 1.4], [vers + 30, 300, 860, 1.4], [failed, 540, 760, 1.12], [mail - 4, 550, 820, 1.1], [rej + 10, 640, 980, 1.2], [to, 560, 780, 1.12],
  ];
  const COLX = 90, COLW = 320;
  const RUN_Y0 = 470, RUN_Y1 = 880;
  const run = (k: number) => r01(f, from + 8 + k * 26, from + 30 + k * 26, Easing.inOut(Easing.quad));
  const crash = (k: number) => from + 30 + k * 26;
  const verBadge = (txt: string, d: number) => (
    <span style={{ display: "inline-block", marginTop: 8, padding: "4px 14px", borderRadius: 8, background: f >= vers ? C.red : C.ink, color: "#fff", font: "700 30px ObsMono", transform: `scale(${1 + 0.3 * Math.exp(-((f - vers - d) ** 2) / 30)})` }}>{txt}</span>
  );
  return (
    <Shot from={from} to={to} keys={keys} shake={(g) => Array.from({ length: 10 }, (_, k) => Math.exp(-((g - crash(k)) ** 2) / 8) * 0.25).reduce((x, y) => x + y, 0)}>
      {/* cron */}
      <div style={{ position: "absolute", left: COLX, top: 270, width: COLW, height: 190, borderRadius: 18, background: C.card, color: C.cardText, padding: 24, boxShadow: "0 30px 60px rgba(0,0,0,.35)" }}>
        <div style={{ font: "700 20px ObsSans", letterSpacing: ".2em", color: C.cardDim }}>CRON</div>
        <div style={{ font: "600 32px ObsMono", marginTop: 12 }}>backup job</div>
        <div style={{ font: "500 23px ObsMono", color: C.cardDim, marginTop: 8 }}>every 24 h</div>
        <div style={{ position: "absolute", right: 22, top: 22, width: 50, height: 50, borderRadius: 25, border: "3px solid #8D969D" }}>
          <div style={{ position: "absolute", left: 22, top: 6, width: 3, height: 20, background: "#E6E8EA", transformOrigin: "50% 100%", transform: `rotate(${f * 12}deg)` }} />
        </div>
      </div>
      <Arrow x1={COLX + COLW / 2} y1={465} x2={COLX + COLW / 2} y2={555} o={0.8} />
      {/* pg_dump */}
      <div style={{ position: "absolute", left: COLX, top: 565, width: COLW, height: 190, borderRadius: 18, background: "#F4F3EF", border: `4px solid ${C.ink}`, padding: 24, boxShadow: "0 30px 60px rgba(0,0,0,.25)" }}>
        <div style={{ font: "700 20px ObsSans", letterSpacing: ".2em", color: C.dim }}>BACKUP TOOL</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ font: "600 42px ObsMono", marginTop: 8 }}>pg_dump</div>
          {verBadge("9.2", 0)}
        </div>
      </div>
      <Arrow x1={COLX + COLW / 2} y1={760} x2={COLX + COLW / 2} y2={890} color={f >= vers ? C.red : C.ink} dash={f >= vers} o={0.8} />
      <div style={{ position: "absolute", left: COLX + COLW / 2 + 26, top: 770, font: "italic 400 90px/1 ObsSerif", color: C.red, opacity: r01(f, vers + 4, vers + 12), transform: `scale(${1.6 - 0.6 * r01(f, vers + 4, vers + 12)})` }}>≠</div>
      {/* database */}
      <DbCylinder id="pg" x={COLX + 50} y={900} w={220} h={290} level={0.85} />
      <div style={{ position: "absolute", left: COLX, top: 1235, width: COLW, textAlign: "center" }}>
        <span style={{ font: "600 30px ObsMono", marginRight: 12 }}>PostgreSQL</span>
        {verBadge("9.6", 6)}
      </div>
      {/* each backup run travels down and shatters at the version check */}
      {Array.from({ length: 10 }, (_, k) => {
        const p = run(k);
        if (p <= 0 || p >= 1) return null;
        const y = interpolate(p, [0, 1], [RUN_Y0, RUN_Y1]);
        const hit = p > 0.86;
        return <div key={k} style={{ position: "absolute", left: COLX + COLW / 2 - 18, top: y - 18, width: 36, height: 36, borderRadius: 8, background: hit ? C.red : "#2F4A5C", transform: `scale(${hit ? 1.5 : 1}) rotate(${p * 120}deg)`, boxShadow: hit ? "0 0 0 10px rgba(200,50,31,.18)" : undefined }} />;
      })}
      {Array.from({ length: 10 }, (_, k) => {
        // shards flying off each crash
        const t = r01(f, crash(k), crash(k) + 14);
        if (t <= 0 || t >= 1) return null;
        return [0, 1, 2, 3, 4].map((j) => {
          const ang = -0.6 + j * 0.55 + random(`sh${k}${j}`) * 0.3;
          return <div key={`${k}-${j}`} style={{ position: "absolute", left: COLX + COLW / 2 + Math.cos(ang) * 120 * t - 6, top: RUN_Y1 - Math.sin(ang) * 80 * t + 60 * t * t - 6, width: 12, height: 12, background: C.red, opacity: 1 - t, transform: `rotate(${t * 300}deg)` }} />;
        });
      })}
      {/* right column: failed runs, the log, the mail server */}
      <div style={{ position: "absolute", left: 500, top: 270, font: "700 20px ObsSans", letterSpacing: ".2em", color: C.dim }}>FAILED RUNS</div>
      <div style={{ position: "absolute", left: 500, top: 305, width: 500, display: "flex", flexWrap: "wrap", gap: 10 }}>
        {Array.from({ length: 10 }, (_, k) => (
          <div key={k} style={{ opacity: r01(f, crash(k), crash(k) + 6), transform: `scale(${r01(f, crash(k), crash(k) + 8, Easing.out(Easing.back(2)))})` }}>
            <svg width={52} height={52} viewBox="0 0 44 44">
              <circle cx={22} cy={22} r={19} fill="none" stroke={C.red} strokeWidth={3} />
              <path d="M15,15 L29,29 M29,15 L15,29" stroke={C.red} strokeWidth={3.5} strokeLinecap="round" />
            </svg>
          </div>
        ))}
      </div>
      <Terminal
        x={500}
        y={460}
        w={510}
        title="backup log"
        opacity={r01(f, vers + 8, vers + 20)}
        lines={[{ t: "pg_dump: aborting because of server version mismatch", at: vers + 14, color: C.redSoft, cps: 2.6 }]}
      />
      <div style={{ position: "absolute", left: 540, top: 900, width: 470, borderRadius: 16, background: "linear-gradient(160deg,#8C9096,#5E6369)", color: "#F0F1F2", padding: "24px 28px", boxShadow: "0 20px 40px rgba(0,0,0,.3)", opacity: r01(f, mail - 8, mail + 6) }}>
        <div style={{ font: "700 21px ObsSans", letterSpacing: ".2em" }}>RECEIVING MAIL SERVER</div>
        <div style={{ font: "500 23px ObsMono", marginTop: 10, opacity: 0.9 }}>failure alerts → on-call</div>
      </div>
      {Array.from({ length: 7 }, (_, i) => {
        const go = r01(f, mail + i * 5, mail + i * 5 + 24, Easing.inOut(Easing.cubic));
        const t0 = Math.max(rej, mail + i * 5 + 24) + i * 2;
        const back = r01(f, t0, t0 + 22, Easing.in(Easing.quad));
        if (go <= 0 || back >= 1) return null;
        const sx = COLX + COLW, sy = 360, tx = 600 + i * 55, ty = 880;
        const x = interpolate(go, [0, 1], [sx, tx]) + back * (120 + i * 30);
        const y = interpolate(go, [0, 1], [sy, ty]) - Math.sin(go * Math.PI) * 120 - back * 200 + back * back * 520;
        return <Envelope key={i} x={x} y={y} s={1.4} color={back > 0 ? "#F3D6D1" : "#F4F3EF"} opacity={1 - back * 0.9} rot={back * 140} />;
      })}
      <Stamp x={775} y={1120} text="REJECTED" at={rej + 2} size={50} rot={-3} />
    </Shot>
  );
};

// ---------------- 5. restore: snapshot, 18 hours, what was lost ----------------

const Restore: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.restore, to = S.fix;
  const snap = at("restore", "snapshot"), lost = at("restore", "earlier,"), down = at("restore", "18"), proj = at("restore", "5,000");
  const T0 = 15.5, T1 = 24.5, tx = (h: number) => 80 + ((h - T0) / (T1 - T0)) * 1600; // timeline world is 1760 px wide
  const keys: Key[] = [
    [from, tx(16), 430, 1.35], [snap, tx(17.3), 420, 1.55], [lost - 6, tx(21.5), 420, 1.2], [lost + 18, tx(20.67), 440, 0.85],
    [down - 6, 540, 820, 1.2], [proj - 8, 540, 900, 1.15], [proj + 10, 540, 1000, 1.15], [to, 540, 990, 1.18],
  ];
  const flash = Math.exp(-((f - snap - 4) ** 2) / 6);
  const head = interpolate(f, [from, lost], [tx(16), tx(24.2)], clamp);
  const copy = r01(f, down - 6, proj - 10, Easing.linear);
  const hours = Math.round(18 * copy);
  return (
    <Shot from={from} to={to} keys={keys} shake={(g) => Math.exp(-((g - proj) ** 2) / 12) * 0.5}>
      {/* timeline: one evening, UTC */}
      <svg width={1800} height={700} style={{ position: "absolute", left: 0, top: 160, overflow: "visible" }}>
        <rect x={tx(17 + 20 / 60)} y={110} width={tx(24) - tx(17 + 20 / 60)} height={240} rx={10} fill="rgba(200,50,31,.13)" opacity={r01(f, lost, lost + 14)} />
        <line x1={tx(15.6)} x2={head} y1={230} y2={230} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        {[16, 17, 18, 19, 20, 21, 22, 23, 24].map((h) => (
          <g key={h} opacity={head >= tx(h) ? 1 : 0.15}>
            <line x1={tx(h)} x2={tx(h)} y1={214} y2={246} stroke={C.ink} strokeWidth={3} />
            <text x={tx(h)} y={300} textAnchor="middle" fontFamily="ObsMono" fontSize={30} fill="#4E5A64">{`${String(h % 24).padStart(2, "0")}:00`}</text>
          </g>
        ))}
        {/* snapshot marker with a camera flash */}
        <g opacity={r01(f, snap - 4, snap + 4)} transform={`translate(${tx(17 + 20 / 60)},230)`}>
          <circle r={26} fill={C.ink} />
          <rect x={-12} y={-8} width={24} height={17} rx={3} fill="#F1F0EC" />
          <circle r={5} fill={C.ink} />
          <circle r={40 + flash * 60} fill="rgba(255,255,255,.8)" opacity={flash} />
          <text y={-60} textAnchor="middle" fontFamily="ObsMono" fontWeight={600} fontSize={30} fill={C.ink}>SNAPSHOT ~17:20</text>
        </g>
        {/* deletion */}
        <g opacity={r01(f, from + 30, from + 40)} transform={`translate(${tx(23.5)},230)`}>
          <circle r={26} fill={C.red} />
          <path d="M-9,-9 L9,9 M9,-9 L-9,9" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
          <text y={-60} textAnchor="middle" fontFamily="ObsMono" fontWeight={600} fontSize={30} fill={C.red}>DATA DELETED ~23:30</text>
        </g>
        <text x={(tx(17.33) + tx(24)) / 2} y={400} textAnchor="middle" fontFamily="ObsMono" fontWeight={600} fontSize={34} letterSpacing="3" fill={C.red} opacity={r01(f, lost + 4, lost + 16)}>
          CHANGES LOST · 17:20 TO 00:00 UTC
        </text>
      </svg>
      {/* the restore: copying the staging copy back to production on slow disks */}
      <div style={{ position: "absolute", left: 90, top: 640, width: 900, borderRadius: 18, background: C.card, color: C.cardText, padding: "26px 30px", boxShadow: "0 30px 60px rgba(0,0,0,.35)", opacity: r01(f, down - 10, down + 4), transform: `translateY(${(1 - r01(f, down - 10, down + 6)) * 80}px)` }}>
        <div style={{ display: "flex", justifyContent: "space-between", font: "600 24px ObsMono" }}>
          <span>staging copy → production</span>
          <span style={{ color: C.redSoft }}>{hours} h</span>
        </div>
        <div style={{ position: "relative", height: 26, borderRadius: 13, background: "#2A2F35", marginTop: 18, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${copy * 100}%`, background: "repeating-linear-gradient(90deg,#6E93AB 0 18px,#2F4A5C 18px 26px)", backgroundPosition: `${f * 3}px 0` }} />
        </div>
        <div style={{ font: "500 20px ObsMono", color: C.cardDim, marginTop: 12 }}>network disks throttled to ~60 Mbps</div>
      </div>
      <div style={{ position: "absolute", left: 90, top: 880, display: "flex", alignItems: "baseline", gap: 22, opacity: r01(f, down, down + 10) }}>
        <Logo name="gitlab-tanuki" w={110} style={{ alignSelf: "center" }} />
        <div style={{ font: "400 180px/1 ObsSerif", color: C.ink }}>18 h</div>
        <div style={{ font: "700 22px ObsSans", letterSpacing: ".22em", color: C.dim }}>GITLAB.COM DOWN</div>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1090, display: "flex", justifyContent: "space-between" }}>
        {[["~5,000", "PROJECTS"], ["~5,000", "COMMENTS"], ["~700", "NEW ACCOUNTS"]].map(([n, l], i) => {
          const p = r01(f, proj + i * 8, proj + i * 8 + 12, Easing.out(Easing.back(1.8)));
          return (
            <div key={l} style={{ textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 50}px) scale(${0.8 + 0.2 * p})` }}>
              <div style={{ font: "italic 400 96px/1 ObsSerif", color: C.red }}>{n}</div>
              <div style={{ font: "700 19px ObsSans", letterSpacing: ".2em", color: C.dim, marginTop: 6 }}>{l}</div>
            </div>
          );
        })}
      </div>
    </Shot>
  );
};

// ---------------- 6. fix: the dead man's switch ----------------

const Fix: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.fix, to = S.quote;
  const checks = at("fix", "checks"), miss = at("fix", "doesn't"), paged = at("fix", "paged."), know = at("fix", "you'll");
  const keys: Key[] = [[from, 540, 430, 1.12], [checks, 540, 560, 1.15], [miss, 540, 760, 1.12], [paged - 6, 690, 1000, 1.3], [paged + 8, 690, 1025, 1.62], [know + 10, 560, 820, 1.18], [to, 560, 800, 1.2]];
  const period = 22;
  const lastPulse = Math.floor((miss - 8 - (from + 10)) / period);
  const nPulses = Math.max(0, Math.min(lastPulse + 1, Math.floor((f - (from + 10)) / period) + 1));
  const hours = Math.round(interpolate(f, [miss - 6, paged], [6, 49], clamp));
  const ring = f >= paged ? Math.max(0.35, Math.exp(-(f - paged) / 30)) : 0;
  // belt of nightly runs scrolling left; runs that reach the right edge after the miss are silent
  const beltShift = (f - from) * 2.4;
  const runs = Array.from({ length: 40 }, (_, k) => ({ k, x: 40 + k * 90 - beltShift, ok: from + (k * 90 - 860) / 2.4 < miss - 6 })).filter((r) => r.x > -40 && r.x < 980);
  return (
    <Shot from={from} to={to} keys={keys} shake={(g) => (g >= paged && g < paged + 20 ? 0.5 : 0)}>
      {/* job and monitor */}
      <div style={{ position: "absolute", left: 70, top: 300, width: 290, height: 200, borderRadius: 18, background: C.card, color: C.cardText, padding: 24, boxShadow: "0 30px 60px rgba(0,0,0,.35)" }}>
        <div style={{ font: "700 20px ObsSans", letterSpacing: ".2em", color: C.cardDim }}>BACKUP JOB</div>
        <div style={{ font: "600 28px ObsMono", marginTop: 14 }}>after each run:</div>
        <div style={{ font: "600 28px ObsMono", color: "#9FC3D6" }}>check in</div>
      </div>
      <div style={{ position: "absolute", left: 640, top: 270, width: 370, height: 260, borderRadius: 18, background: "#F4F3EF", border: `4px solid ${C.ink}`, padding: 24, boxShadow: "0 30px 60px rgba(0,0,0,.25)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Logo name="prometheus-logo" w={56} />
          <div style={{ font: "600 30px ObsSans" }}>Prometheus</div>
        </div>
        <div style={{ font: "700 18px ObsSans", letterSpacing: ".2em", color: C.dim, marginTop: 22 }}>LAST CHECK-IN</div>
        <div style={{ font: "600 52px ObsMono", color: hours > 48 ? C.red : C.ink }}>{f < miss - 6 ? "just now" : `${hours} h ago`}</div>
      </div>
      {/* check-in pulses travelling job -> monitor */}
      {Array.from({ length: nPulses }, (_, k) => {
        const t0 = from + 10 + k * period;
        const p = r01(f, t0, t0 + 18, Easing.inOut(Easing.quad));
        if (p <= 0 || p >= 1) return null;
        return <div key={k} style={{ position: "absolute", left: interpolate(p, [0, 1], [370, 630]) - 14, top: 386 - Math.sin(p * Math.PI) * 40, width: 28, height: 28, borderRadius: 14, background: C.ink, boxShadow: "0 0 0 8px rgba(27,31,34,.12)" }} />;
      })}
      <Arrow x1={370} y1={400} x2={630} y2={400} dash o={0.35} />
      {/* belt of nightly runs */}
      <div style={{ position: "absolute", left: 70, top: 600, width: 940, height: 110, overflow: "hidden", borderRadius: 14, background: "rgba(255,255,255,.35)" }}>
        {runs.map((r) => (
          <Check key={r.k} x={r.x} y={55} ok={r.ok} s={56} o={0.95} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 70, top: 720, font: "700 18px ObsSans", letterSpacing: ".2em", color: C.dim }}>NIGHTLY RUNS</div>
      <div style={{ position: "absolute", right: 70, top: 720, font: "700 18px ObsSans", letterSpacing: ".2em", color: C.dim }}>EXAMPLE RULE: PAGE IF SILENT 48 H</div>
      {/* the pager */}
      <Phone x={580} y={800} w={220} ring={ring} style={{ opacity: r01(f, miss - 12, miss + 4), translate: `0 ${(1 - r01(f, miss - 12, miss + 8)) * 120}px` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", font: "300 58px ObsSans", color: "#E6E8EA" }}>23:47</div>
        <div style={{ position: "absolute", left: 12, right: 12, top: 170, borderRadius: 16, background: "rgba(240,240,238,.96)", padding: "14px 16px", opacity: r01(f, paged, paged + 8), transform: `translateY(${(1 - r01(f, paged, paged + 10, Easing.out(Easing.back(1.5)))) * -60}px)` }}>
          <div style={{ font: "700 15px ObsSans", letterSpacing: ".14em", color: C.red }}>PAGE · ON-CALL</div>
          <div style={{ font: "600 19px/1.3 ObsSans", color: C.ink, marginTop: 6 }}>Backups haven&apos;t checked in for 48 h</div>
        </div>
      </Phone>
    </Shot>
  );
};

// ---------------- 7. quote: the key metric ----------------

const Quote: React.FC = () => {
  const f = useCurrentFrame();
  const from = S.quote, to = GITLAB_END_START;
  const key = at("quote", "last");
  const keys: Key[] = [[from, 540, 640, 1.15], [to, 540, 650, 1.34]];
  const secs = 2 * 3600 + 14 * 60 + Math.floor((f - from) / 3);
  const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
  return (
    <Shot from={from} to={to} keys={keys}>
      <div style={{ position: "absolute", left: 140, right: 140, top: 430, padding: "44px 46px", borderRadius: 24, background: C.card, color: C.cardText, boxShadow: "0 40px 80px rgba(0,0,0,.4)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: "#F4F3EF", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Logo name="prometheus-logo" w={52} />
          </div>
          <div style={{ font: "600 22px ObsMono", letterSpacing: ".16em", color: C.cardDim }}>KEY METRIC · BATCH JOB</div>
        </div>
        <div style={{ font: "italic 400 84px/1 ObsSerif", marginTop: 26, color: f >= key ? "#FF8A78" : C.cardText }}>last success</div>
        <div style={{ font: "600 64px ObsMono", marginTop: 18 }}>{`${hh}h ${String(mm).padStart(2, "0")}m ${String(ss).padStart(2, "0")}s ago`}</div>
        <div style={{ position: "relative", height: 16, borderRadius: 8, background: "#2A2F35", marginTop: 26 }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(secs / (48 * 3600)) * 100}%`, borderRadius: 8, background: "#9FC3D6" }} />
          <div style={{ position: "absolute", right: 0, top: -12, width: 4, height: 40, background: C.redSoft }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", font: "500 19px ObsMono", color: C.cardDim, marginTop: 10 }}>
          <span>now</span>
          <span style={{ color: C.redSoft }}>page at 48 h</span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1100, textAlign: "center", font: "500 20px ObsMono", letterSpacing: ".08em", color: C.dim }}>SOURCE: PROMETHEUS DOCS, INSTRUMENTATION</div>
    </Shot>
  );
};

// ---------------- end card ----------------

const End: React.FC = () => {
  const f = useCurrentFrame();
  const s0 = GITLAB_END_START;
  if (f < s0 - 8) return null;
  const t = (d: number) => r01(f, s0 + d, s0 + d + 14);
  const s = interpolate(f, [s0, s0 + 120], [1.06, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: r01(f, s0 - 8, s0 + 6), transform: `scale(${s})` }}>
      <div style={{ position: "absolute", left: 80, right: 80, top: 560 }}>
        <div style={{ font: "600 24px ObsMono", letterSpacing: ".22em", color: C.dim, opacity: t(0) }}>OBSERVABILITY DEEP DIVE · PILOT</div>
        <div style={{ font: "400 160px/0.95 ObsSerif", color: C.ink, marginTop: 30, opacity: t(6), transform: `translateY(${(1 - t(6)) * 40}px)` }}>Dead man&apos;s</div>
        <div style={{ font: "italic 400 160px/0.95 ObsSerif", color: C.red, opacity: t(12), transform: `translateY(${(1 - t(12)) * 40}px)` }}>switch.</div>
        <div style={{ font: "600 32px ObsSans", color: C.ink, marginTop: 56, opacity: t(22) }}>@devwithnabil</div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 1120, display: "flex", alignItems: "center", gap: 28, opacity: t(26) }}>
        <Logo name="gitlab-tanuki" w={120} />
        <Logo name="prometheus-logo" w={96} />
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 1220, font: "500 19px/1.6 ObsMono", color: C.dim, opacity: t(28) }}>
        <div>Facts: GitLab postmortem (10 Feb 2017), Prometheus docs.</div>
        <div>Logos belong to their owners, used to identify them only.</div>
        <div>Not affiliated with or endorsed by GitLab Inc. or the Prometheus project.</div>
      </div>
    </AbsoluteFill>
  );
};

const Brand: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= 100) return null; // series line only over the opening; the end card carries it after
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 96, display: "flex", justifyContent: "space-between", font: "600 20px ObsMono", letterSpacing: ".18em", color: C.dim, opacity: r01(f, 0, 14) * (1 - r01(f, 80, 96)) }}>
      <span>OBSERVABILITY DEEP DIVE</span>
      <span>PILOT</span>
    </div>
  );
};

export const GitLabPilot: React.FC = () => (
  <AbsoluteFill style={{ fontFamily: "ObsSans", overflow: "hidden" }}>
    <Backdrop />
    <Atmosphere />
    <Hook />
    <Replica />
    <Bucket3 />
    <Why />
    <Restore />
    <Fix />
    <Quote />
    <End />
    <Brand />
    <Captions />
    <Vignette />
    <Grain />
    <Audio src={staticFile("audio/obs_gitlab_bed.wav")} />
  </AbsoluteFill>
);
