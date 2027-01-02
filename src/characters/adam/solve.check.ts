// Is his skeleton in the videos the same as in Blender? npx esbuild src/characters/adam/solve.check.ts --bundle --platform=node | node
import tests from "../../../blender/adam/test-poses.json";
import { PoseState, solve } from "./solve";

for (const t of tests) {
  const { G } = solve(t.pose as unknown as PoseState);
  let worst = 0, where = "";
  for (const [b, m] of Object.entries(t.G)) (m as number[]).forEach((v, i) => {
    const e = Math.abs(v - G[b][i]);
    if (e > worst) [worst, where] = [e, b];
  });
  console.log(t.action, t.frame, "largest difference", worst.toFixed(5), where, worst < 0.002 ? "ok" : "DIFFERENT");
}
