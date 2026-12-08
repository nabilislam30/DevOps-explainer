// Frame-exact renderer for part.html. Set PART=1 or PART=2.
//   PART=1 node render.js stills <outdir> <t1,t2,...> - [handle]     -> PNG stills (the "-" is a placeholder)
//   PART=1 node render.js video  <out.mp4> <startSec> <endSec> [handle]  -> H.264 segment, 30 fps
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const FPS = 30;
const [mode, out, a, b, handle = 'nabilislam'] = process.argv.slice(2);
const PAGE = process.env.PAGE || 'part.html', PART = process.env.PART || '1';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto('file://' + path.join(__dirname, PAGE) + '?part=' + PART + '&handle=' + encodeURIComponent(handle));
  await page.evaluate(() => window.ready);
  await page.waitForTimeout(300);
  const seek = async t => page.evaluate(t => window.seek(t), t);

  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    const ts = a.split(',').map(Number);
    for (const t of ts) {
      for (let x = 0; x < t; x += 0.5) await seek(x); // walk forward so tweens record start values in order
      await seek(t);
      await page.screenshot({ path: path.join(out, `t${t.toFixed(2)}.png`) });
      await seek(0);
    }
  } else {
    const f0 = Math.round(+a * FPS), f1 = Math.round(+b * FPS);
    for (let x = 0; x < f0 / FPS; x += 0.5) await seek(x);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = f0; f < f1; f++) {
      await seek(f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 150 === 0) console.log(`${path.basename(out)} ${((f - f0) / (f1 - f0) * 100).toFixed(0)}%`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
