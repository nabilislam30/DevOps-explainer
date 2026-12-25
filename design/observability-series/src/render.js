// Renders every src/*.html frame to frames/<name>.png at 1080x1920.
// Usage: node design/observability-series/src/render.js [name ...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = __dirname, out = path.join(dir, '..', 'frames');
  const want = process.argv.slice(2);
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') && (!want.length || want.includes(f.replace('.html', ''))));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const f of files) {
    await page.goto('file://' + path.join(dir, f));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, f.replace('.html', '.png')) });
    console.log('rendered', f);
  }
  await browser.close();
})();
