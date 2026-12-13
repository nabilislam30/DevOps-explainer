// Draws the two iPhone screens for Adam's phone in the Blender shots: the wallet with his (made-up) debit card
// "Hold near reader", and the same card with a tick once the reader has read it. 1179 x 2556, the iPhone 15 Pro
// screen resolution; corners and the Dynamic Island are drawn in, so the screen is a single texture.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
const root = "/home/user/case-files";
const W = 1179, H = 2556;
const font = (n) => fs.readFileSync(path.join(root, "public/fonts", `${n}.woff2`)).toString("base64");
const card = fs.readFileSync(path.join(root, "blender/assets/debit_card_face.png")).toString("base64");
const page = (done) => `<!doctype html><html><head><style>
@font-face{font-family:SG;src:url(data:font/woff2;base64,${font("SpaceGrotesk")})}
@font-face{font-family:JK;src:url(data:font/woff2;base64,${font("PlusJakartaSans")})}
html,body{margin:0;background:transparent}
.s{position:relative;width:${W}px;height:${H}px;border-radius:165px;overflow:hidden;font-family:JK;color:#fff;
 background:radial-gradient(90% 55% at 50% 28%, #3B2E9A 0%, #1C2468 45%, #0A0F2E 80%, #05070F 100%)}
.island{position:absolute;left:50%;top:38px;transform:translateX(-50%);width:372px;height:110px;border-radius:55px;background:#000}
.time{position:absolute;left:120px;top:62px;font-size:56px;font-weight:700;letter-spacing:-1px}
.bars{position:absolute;right:250px;top:72px;display:flex;gap:7px;align-items:flex-end}
.bars i{display:block;width:11px;background:#fff;border-radius:3px}
.batt{position:absolute;right:110px;top:70px;width:92px;height:44px;border-radius:13px;border:3px solid rgba(255,255,255,0.55);box-sizing:border-box;padding:5px}
.batt b{display:block;width:72%;height:100%;background:#fff;border-radius:6px}
.card{position:absolute;left:72px;top:${done ? 420 : 470}px;width:${W - 144}px;border-radius:60px;box-shadow:0 40px 90px rgba(0,0,0,0.55), 0 0 120px rgba(120,110,255,0.35)}
.card img{display:block;width:100%;border-radius:60px}
.msg{position:absolute;left:0;right:0;top:1360px;text-align:center}
.ring{margin:0 auto;width:300px;height:300px;border-radius:50%;display:flex;align-items:center;justify-content:center;
 ${done ? "background:#2F7BFF;box-shadow:0 0 80px rgba(47,123,255,0.6)" : "border:10px solid rgba(255,255,255,0.85)"}}
.t{margin-top:70px;font-size:86px;font-weight:700;letter-spacing:-1px}
.sub{margin-top:24px;font-size:52px;color:rgba(255,255,255,0.62)}
.home{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);width:440px;height:16px;border-radius:8px;background:rgba(255,255,255,0.85)}
</style></head><body><div class="s">
<div class="island"></div><div class="time">07:42</div>
<div class="bars"><i style="height:20px"></i><i style="height:28px"></i><i style="height:36px"></i><i style="height:44px"></i></div>
<div class="batt"><b></b></div>
<div class="card"><img src="data:image/png;base64,${card}"/></div>
<div class="msg"><div class="ring">${done
  ? '<svg width="170" height="170" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  : '<svg width="170" height="170" viewBox="0 0 60 70" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M8 22 Q16 35 8 48"/><path d="M20 15 Q32 35 20 55"/><path d="M32 8 Q48 35 32 62"/><path d="M44 2 Q64 35 44 68"/></svg>'}</div>
<div class="t">${done ? "Done" : "Hold Near Reader"}</div><div class="sub">${done ? "Debit •••• 2210" : "Express Mode"}</div></div>
<div class="home"></div></div></body></html>`;
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: W, height: H } });
for (const [done, name] of [[false, "wallet_hold"], [true, "wallet_done"]]) {
  await p.setContent(page(done));
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(root, `blender/assets/${name}.png`), omitBackground: true });
}
await browser.close();
console.log("wallet screens written");
