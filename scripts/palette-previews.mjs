// Render palette preview boards for an episode.
//
//   node scripts/palette-previews.mjs
//
// For every palette in src/palettes.ts this renders the swatch card + 5 real
// frames of CaseFile001-PlayStation, then stitches them with ffmpeg into:
//   out/palettes/<n>-<palette>.png   (one board per palette)
//   out/palettes/compare-all.png     (every palette side by side)

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const root = process.cwd();
const outDir = path.join(root, "out", "palettes", process.argv[2] ?? "CaseFile001-PlayStation");
const tmpDir = path.join(outDir, "frames");
fs.mkdirSync(tmpDir, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER || null;

// Usage: node scripts/palette-previews.mjs [episodeId] [palette,palette,...] [frame,frame,frame,frame,frame]
const [argEp, argPal, argFrames, argStart] = process.argv.slice(2);
const START = Number(argStart ?? 1);
const EPISODE = argEp ?? "CaseFile001-PlayStation";
const frameList = (argFrames ?? "125,360,800,1070,1420").split(",").map(Number);
const FRAMES = Object.fromEntries(frameList.map((f, i) => [`f${i + 1}`, f]));
const PALETTES = (argPal ?? "midnight,faceButtons,ps5White,neonArcade,obsidianGold").split(",");

console.log("Bundling…");
const serveUrl = await bundle({
  entryPoint: path.join(root, "src", "index.ts"),
  publicDir: path.join(root, "public"),
});

const still = async (id, inputProps, frame, output) => {
  const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
  await renderStill({ serveUrl, composition, inputProps, frame, output, scale: 0.5, browserExecutable });
};

for (const [idx, palette] of PALETTES.entries()) {
  console.log(`▶ ${palette}`);
  const props = { palette };
  await still("PaletteCard", { palette, n: START + idx }, 0, path.join(tmpDir, `${palette}-card.png`));
  for (const [name, frame] of Object.entries(FRAMES)) {
    await still(EPISODE, props, frame, path.join(tmpDir, `${palette}-${name}.png`));
  }
}

// ---- stitch with ffmpeg ----
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);
const GAP = 14;

// one 3×2 board per palette: [card hook scale] / [containers ps5 results]
PALETTES.forEach((palette, i) => {
  const tiles = ["card", ...Object.keys(FRAMES)].map((t) =>
    path.join(tmpDir, `${palette}-${t}.png`),
  );
  const layout = [
    "0_0",
    `w0+${GAP}_0`,
    `w0+w1+${GAP * 2}_0`,
    `0_h0+${GAP}`,
    `w0+${GAP}_h0+${GAP}`,
    `w0+w1+${GAP * 2}_h0+${GAP}`,
  ].join("|");
  const out = path.join(outDir, `${START + i}-${palette}.png`);
  ff([...tiles.flatMap((t) => ["-i", t]), "-filter_complex", `xstack=inputs=6:layout=${layout}:fill=white`, out]);
  console.log(`✓ ${path.relative(root, out)}`);
});

// comparison: columns = palettes, rows = card / hook / ps5 / results
const rows = ["card", "f1", "f3", "f4"];
const inputs = [];
const layout = [];
const W = 360;
const H = 640;
rows.forEach((row, r) =>
  PALETTES.forEach((palette, c) => {
    inputs.push("-i", path.join(tmpDir, `${palette}-${row}.png`));
    layout.push(`${c * (W + GAP)}_${r * (H + GAP)}`);
  }),
);
const n = rows.length * PALETTES.length;
const scaled = Array.from({ length: n }, (_, k) => `[${k}]scale=${W}:${H}[s${k}]`).join(";");
const labels = Array.from({ length: n }, (_, k) => `[s${k}]`).join("");
const compare = path.join(outDir, `compare-${START}-${START + PALETTES.length - 1}.png`);
ff([...inputs, "-filter_complex", `${scaled};${labels}xstack=inputs=${n}:layout=${layout.join("|")}:fill=white`, compare]);
console.log(`✓ ${path.relative(root, compare)}`);
