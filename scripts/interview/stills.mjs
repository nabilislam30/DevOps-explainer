// Render preview stills of an interview episode: node scripts/interview/stills.mjs <compId> <outDir> <frame> [frame...]
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [id, outDir, ...frames] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER || null;
const chromiumOptions = process.env.GL ? { gl: process.env.GL } : {};
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = { bed: false };
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions });
for (const fr of frames) {
  const output = path.join(outDir, `${id}-${String(fr).padStart(4, "0")}.png`);
  await renderStill({ serveUrl, composition, frame: Number(fr), output, inputProps, browserExecutable, chromiumOptions, scale: 0.5 });
  console.log(output);
}
fs.rmSync(serveUrl, { recursive: true, force: true });
