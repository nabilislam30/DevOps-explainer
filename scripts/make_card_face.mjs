// Draws Adam's debit card face (a made-up card) for the Blender card model.
// The number is invented and fails the Luhn check, so it can never be a real card.
// The Visa mark is the official wordmark from the Simple Icons set, used to show the card network.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
const root = "/home/user/case-files";
const visa = fs.readFileSync(process.argv[2], "utf8").replace(/<title>.*?<\/title>/, "").replace("<svg", '<svg fill="#FFFFFF"');
const W = 2048, H = Math.round((2048 * 54) / 85.6);
const font = (n) => fs.readFileSync(path.join(root, "public/fonts", `${n}.woff2`)).toString("base64");
const html = `<!doctype html><html><head><style>
@font-face{font-family:SG;src:url(data:font/woff2;base64,${font('SpaceGrotesk')})}
@font-face{font-family:JB;src:url(data:font/woff2;base64,${font('JetBrainsMono')})}
html,body{margin:0;background:transparent}
.card{position:relative;width:${W}px;height:${H}px;border-radius:${Math.round(W * 3.2 / 85.6)}px;overflow:hidden;
 background:radial-gradient(120% 140% at 85% 10%, #3A2C8C 0%, #1B2A6E 38%, #0B1433 75%, #070B1E 100%);font-family:SG;color:#fff}
.wave{position:absolute;inset:0;background:repeating-radial-gradient(circle at 110% 120%, rgba(255,255,255,0.045) 0 3px, transparent 3px 46px)}
.shine{position:absolute;inset:0;background:linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 35%, rgba(150,170,255,0.08) 70%, rgba(255,255,255,0) 100%)}
.type{position:absolute;left:150px;top:120px;font-size:66px;font-weight:600;letter-spacing:10px;color:#DCE3FF}
.chipslot{position:absolute;left:150px;top:420px;width:270px;height:205px;border-radius:34px;background:rgba(0,0,0,0.18)}
.cl{position:absolute;left:470px;top:440px;width:150px;height:170px}
.num{position:absolute;left:150px;top:720px;font-family:JB;font-size:104px;font-weight:500;letter-spacing:6px;color:#F2F5FF;text-shadow:0 3px 0 rgba(0,0,0,0.35)}
.label{position:absolute;left:150px;top:960px;font-family:JB;font-size:40px;letter-spacing:6px;color:#AEB9E0}
.name{position:absolute;left:150px;top:1015px;font-family:JB;font-size:80px;font-weight:600;letter-spacing:10px}
.exp{position:absolute;left:880px;top:1015px;font-family:JB;font-size:80px;font-weight:500;letter-spacing:6px}
.explabel{position:absolute;left:880px;top:960px;font-family:JB;font-size:40px;letter-spacing:6px;color:#AEB9E0}
.visa{position:absolute;right:130px;bottom:-10px;width:380px;height:380px}
.debit{position:absolute;right:150px;bottom:150px;font-size:54px;font-weight:600;letter-spacing:8px;color:#DCE3FF}
</style></head><body><div class="card"><div class="wave"></div><div class="shine"></div>
<div class="type">DEBIT</div>
<div class="chipslot"></div>
<svg class="cl" viewBox="0 0 60 70" fill="none" stroke="#E9EDFF" stroke-width="5" stroke-linecap="round">
 <path d="M8 22 Q16 35 8 48"/><path d="M20 15 Q32 35 20 55"/><path d="M32 8 Q48 35 32 62"/><path d="M44 2 Q64 35 44 68"/></svg>
<div class="num">4921 8830 1542 2210</div>
<div class="label">CARDHOLDER</div><div class="name">ADAM</div>
<div class="explabel">VALID THRU</div><div class="exp">09/29</div>
<div class="visa">${visa}</div>
</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html);
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(root, "blender/assets/debit_card_face.png"), omitBackground: true });
await browser.close();
console.log("card face written", W, H);
