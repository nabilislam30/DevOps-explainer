// Burned-in captions for the Interview Questions template: the script word for word, in pages, each word rising in
// on its cue. Key words light up. Works with estimated timings or Whisper timings (same vo.ts shape).
import React from "react";
import { useCurrentFrame } from "remotion";
import { DISPLAY, IQ, r01 } from "./theme";

export type VoData = {
  chunks: { from: number; to: number; words: string[] }[];
  words: Record<string, [string, number][]>;
};

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");

// Spoken-word fixes: if the voice-over mispronounces a word, map what Whisper heard to the intended word here.
export const Captions: React.FC<{
  vo: VoData;
  offset: number;
  until: number;
  keys?: string[];
  top?: number;
  keyColor?: string;
}> = ({ vo, offset, until, keys = [], top = 1500, keyColor = IQ.cyan }) => {
  const f = useCurrentFrame() - offset;
  if (f < 0 || f >= until - offset) return null;
  const flat = Object.values(vo.words).flat();
  let ci = -1;
  for (let i = 0; i < vo.chunks.length; i++)
    if (vo.chunks[i].from - 3 <= f) ci = i;
  if (ci < 0) return null;
  const ch = vo.chunks[ci];
  const nx = vo.chunks[ci + 1];
  if (f > ch.to + 24 && (!nx || f < nx.from - 3)) return null;
  const start = flat.findIndex(([, t]) => t >= ch.from - 1);
  const keySet = new Set(keys.map(clean));
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: top - 70,
          height: 300,
          background:
            "linear-gradient(180deg, rgba(4,6,10,0), rgba(4,6,10,.62) 35%, rgba(4,6,10,.62) 70%, rgba(4,6,10,0))",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top,
          left: 70,
          right: 70,
          textAlign: "center",
          font: `700 64px/1.14 ${DISPLAY}`,
          letterSpacing: -1,
          color: IQ.ink,
        }}
      >
        {ch.words.map((w, i) => {
          const at = flat[start + i]?.[1] ?? ch.from;
          const t = r01(f, at - 2, at + 6);
          const hot = keySet.has(clean(w));
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "0 10px",
                opacity: 0.45 + 0.55 * t,
                transform: `translateY(${(1 - t) * 16}px) scale(${0.95 + 0.05 * t})`,
                color: hot ? keyColor : IQ.ink,
                textShadow:
                  "0 4px 24px rgba(0,0,0,.95), 0 0 2px rgba(0,0,0,.9)",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </>
  );
};
