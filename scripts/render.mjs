// Render episodes with the Remotion Node.js API.
//
//   node scripts/render.mjs                         → renders every episode
//   node scripts/render.mjs CaseFile001-PlayStation    → renders one
//
// Output: out/<composition-id>.mp4 (H.264, ready for TikTok / Reels / Shorts)
//         Kubernetes Explained lessons go to out/kubernetes-explained/
//   node scripts/render.mjs k8s                     → renders every Kubernetes Explained lesson
//
// Set REMOTION_BROWSER=/path/to/chrome-headless-shell to use a local browser
// instead of letting Remotion download one.

import path from "node:path";
import os from "node:os";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, getCompositions } from "@remotion/renderer";

const root = process.cwd();
const browserExecutable = process.env.REMOTION_BROWSER || null;
// 3D (WebGL) compositions need a GL backend in headless Chrome: GL=swangle renders on the CPU
const chromiumOptions = process.env.GL ? { gl: process.env.GL } : {};
const args = process.argv.slice(2);
const K8S = (id) => id.startsWith("K8sExplained-") && !id.endsWith("IconStyles");
const outFor = (id) => (id.startsWith("K8sExplained-") ? path.join("out", "kubernetes-explained") : "out");

console.log("Bundling…");
const serveUrl = await bundle({
  entryPoint: path.join(root, "src", "index.ts"),
  publicDir: path.join(root, "public"),
});

// Episodes are the top-level compositions whose id starts with "CaseFile"
const all = await getCompositions(serveUrl, { browserExecutable, chromiumOptions });
const episodes = all
  .map((c) => c.id)
  .filter((id) => (args.length === 0 ? id.startsWith("CaseFile") : args.includes("k8s") ? K8S(id) : args.includes(id)));

if (episodes.length === 0) {
  console.error("No matching episodes. Available:", all.map((c) => c.id).join(", "));
  process.exit(1);
}

for (const id of episodes) {
  const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
  const outputLocation = path.join(root, outFor(id), `${id}.mp4`);
  const started = Date.now();
  let last = -1;
  console.log(`\n▶ ${id}  (${composition.durationInFrames} frames @ ${composition.fps}fps, ${composition.width}×${composition.height})`);

  await renderMedia({
    serveUrl,
    composition,
    codec: "h264",
    crf: 18,
    audioCodec: "aac",
    outputLocation,
    browserExecutable,
    chromiumOptions,
    concurrency: Math.max(1, os.cpus().length),
    // 3D scenes build big textures on their first frame; give them time
    timeoutInMilliseconds: 300000,
    // Standard web video: limited-range yuv420p, BT.709 (what LinkedIn, Instagram and TikTok expect)
    imageFormat: "png",
    pixelFormat: "yuv420p",
    colorSpace: "bt709",
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct % 10 === 0 && pct !== last) {
        last = pct;
        console.log(`  ${pct}%`);
      }
    },
  });

  console.log(`✓ ${path.relative(root, outputLocation)}  in ${((Date.now() - started) / 1000).toFixed(0)}s`);
}
