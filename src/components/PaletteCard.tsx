import React from "react";
import { AbsoluteFill } from "remotion";
import { PaletteContext, PaletteName, PALETTE_NAMES, PALETTES } from "../palettes";
import { DISPLAY, MONO } from "../theme";
import { Background } from "./Background";

// A 1080×1920 swatch card describing one palette (rendered as a still).
export const PaletteCard: React.FC<{ palette: PaletteName; n?: number }> = ({ palette, n: num }) => {
  const p = PALETTES[palette] ?? PALETTES.midnight;
  const n = num ?? PALETTE_NAMES.indexOf(palette) + 1;
  const swatches: { role: string; hex: string }[] = [
    { role: "Background", hex: p.bg },
    { role: "Cards", hex: p.panel },
    { role: "Text", hex: p.ink },
    { role: "Muted text", hex: p.muted },
    { role: "Primary accent", hex: p.accent },
    { role: "Positive", hex: p.safe },
    { role: "Highlight", hex: p.warn },
    { role: "Alert / stamp", hex: p.danger },
  ];
  return (
    <PaletteContext.Provider value={p}>
      <AbsoluteFill>
        <Background />
        <div style={{ position: "absolute", top: 150, left: 80, right: 80 }}>
          <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 5, color: p.accent }}>
            PALETTE OPTION {n}
          </div>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 112, lineHeight: 1.05, color: p.ink, marginTop: 14 }}>
            {p.name}
          </div>
          <div style={{ fontFamily: DISPLAY, fontSize: 42, lineHeight: 1.3, color: p.muted, marginTop: 18 }}>
            {p.description}
          </div>
        </div>

        <div style={{ position: "absolute", top: 580, left: 80, right: 80, display: "flex", flexDirection: "column", gap: 16 }}>
          {swatches.map((s) => (
            <div
              key={s.role}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 32,
                padding: 12,
                borderRadius: 24,
                backgroundColor: p.panel,
                border: `3px solid ${p.line}`,
              }}
            >
              <div
                style={{
                  width: 200,
                  height: 66,
                  borderRadius: 16,
                  backgroundColor: s.hex,
                  border: `3px solid ${p.line}`,
                }}
              />
              <div style={{ flex: 1, fontFamily: DISPLAY, fontWeight: 500, fontSize: 40, color: p.ink }}>{s.role}</div>
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 38, color: p.muted, paddingRight: 18 }}>
                {s.hex.toUpperCase()}
              </div>
            </div>
          ))}
        </div>

        <div style={{ position: "absolute", top: 1530, left: 80, right: 80, display: "flex", gap: 14 }}>
          {p.series.map((c) => (
            <div key={c} style={{ flex: 1, height: 56, borderRadius: 14, backgroundColor: c, border: `3px solid ${p.line}` }} />
          ))}
        </div>
        <div style={{ position: "absolute", top: 1620, left: 80, right: 80, fontFamily: DISPLAY, fontSize: 40, lineHeight: 1.3, color: p.ink }}>
          <span style={{ color: p.accent, fontWeight: 700 }}>Best for: </span>
          {p.bestFor}
        </div>
      </AbsoluteFill>
    </PaletteContext.Provider>
  );
};
