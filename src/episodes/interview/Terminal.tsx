// A terminal for the Interview Questions template. Commands type themselves with a cursor; output lines stream in;
// highlighted substrings light up with a glowing pill when their cue arrives. Always badged EXAMPLE OUTPUT.
import React from "react";
import { useCurrentFrame } from "remotion";
import { glass } from "./Stage";
import { IQ, MONO, r01 } from "./theme";

export type Hl = { text: string; at: number; color?: string };
export type TLine = { kind: "cmd" | "out" | "dim"; text: string; at: number; hl?: Hl[] };

const CPS = 1.3; // characters typed per frame

// Total frames a command takes to type.
export const typeFrames = (cmd: string) => Math.ceil(cmd.length / CPS);

const Highlighted: React.FC<{ text: string; hl?: Hl[]; f: number }> = ({ text, hl, f }) => {
  if (!hl || hl.length === 0) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let rest = text;
  let k = 0;
  const sorted = [...hl].filter((h) => text.includes(h.text)).sort((a, b) => text.indexOf(a.text) - text.indexOf(b.text));
  for (const h of sorted) {
    const i = rest.indexOf(h.text);
    if (i < 0) continue;
    parts.push(<span key={k++}>{rest.slice(0, i)}</span>);
    const t = r01(f, h.at, h.at + 8);
    const pulse = f > h.at + 8 ? 0.5 + 0.5 * Math.sin((f - h.at) / 6) : 1;
    const c = h.color ?? IQ.red;
    parts.push(
      <span key={k++} style={{ position: "relative", display: "inline-block", color: t > 0.4 ? "#fff" : undefined }}>
        <span style={{ position: "absolute", left: -8, right: -8, top: -3, bottom: -3, borderRadius: 10, background: c, opacity: 0.85 * t, transform: `scaleX(${t})`, transformOrigin: "0 50%", boxShadow: `0 0 ${24 + 16 * pulse}px ${c}` }} />
        <span style={{ position: "relative" }}>{h.text}</span>
      </span>,
    );
    rest = rest.slice(i + h.text.length);
  }
  parts.push(<span key={k++}>{rest}</span>);
  return <>{parts}</>;
};

export const Terminal: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  lines: TLine[];
  fontSize?: number;
  o?: number;
  prompt?: string;
  accent?: string;
}> = ({ x, y, w, h, title, lines, fontSize = 30, o = 1, prompt = "$", accent = IQ.cyan }) => {
  const f = useCurrentFrame();
  const lh = fontSize * 1.45;
  const visible = lines.filter((l) => f >= l.at);
  const bodyH = h - 96;
  const maxRows = Math.floor((bodyH - 30) / lh);
  // smooth scroll as lines overflow
  const rowsShown = visible.length;
  const lastAt = visible.length ? visible[visible.length - 1].at : 0;
  const prevOver = Math.max(0, rowsShown - 1 - maxRows);
  const over = Math.max(0, rowsShown - maxRows);
  const scroll = (prevOver + (over - prevOver) * r01(f, lastAt, lastAt + 6)) * lh;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, ...glass(accent), overflow: "hidden", opacity: o }}>
      <div style={{ height: 78, display: "flex", alignItems: "center", padding: "0 30px", gap: 14, borderBottom: `1px solid ${IQ.faint}`, background: "rgba(255,255,255,.025)" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 18, height: 18, borderRadius: 9, background: i === 0 ? IQ.steel : IQ.faint }} />
        ))}
        <div style={{ marginLeft: 16, font: `600 24px ${MONO}`, color: IQ.dim, flex: 1 }}>{title}</div>
        <div style={{ padding: "6px 14px", borderRadius: 10, border: `1.5px solid ${IQ.dim}`, font: `700 18px ${MONO}`, letterSpacing: ".16em", color: IQ.steel }}>EXAMPLE OUTPUT</div>
      </div>
      <div style={{ position: "absolute", left: 34, right: 34, top: 108, bottom: 18, overflow: "hidden" }}>
        <div style={{ transform: `translateY(${-scroll}px)` }}>
          {visible.map((l, i) => {
            if (l.kind === "cmd") {
              const n = Math.min(l.text.length, Math.floor((f - l.at) * CPS));
              const typing = n < l.text.length;
              const cursorOn = typing || Math.floor(f / 15) % 2 === 0;
              const isLast = i === visible.length - 1;
              return (
                <div key={i} style={{ font: `700 ${fontSize}px/${lh}px ${MONO}`, color: IQ.ink, whiteSpace: "pre" }}>
                  <span style={{ color: IQ.green }}>{prompt} </span>
                  {l.text.slice(0, n)}
                  {isLast && cursorOn ? <span style={{ display: "inline-block", width: fontSize * 0.6, height: fontSize * 1.05, marginLeft: 2, verticalAlign: "middle", background: accent, boxShadow: `0 0 12px ${accent}` }} /> : null}
                </div>
              );
            }
            const t = r01(f, l.at, l.at + 5);
            return (
              <div key={i} style={{ font: `500 ${fontSize}px/${lh}px ${MONO}`, color: l.kind === "dim" ? IQ.dim : IQ.steel, whiteSpace: "pre", opacity: t, transform: `translateX(${(1 - t) * 14}px)` }}>
                <Highlighted text={l.text} hl={l.hl} f={f} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Build a block of output lines that stream in after a command finishes typing.
export const cmdBlock = (cmd: string, at: number, out: { text: string; kind?: "out" | "dim"; hl?: Hl[] }[], gap = 2): TLine[] => {
  const start = at + typeFrames(cmd) + 6;
  return [{ kind: "cmd", text: cmd, at }, ...out.map((o, i) => ({ kind: o.kind ?? ("out" as const), text: o.text, at: start + i * gap, hl: o.hl }))];
};
