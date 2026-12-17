const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1240, height: 1400 }, deviceScaleFactor: 1 });
  await pg.goto('file://' + process.argv[2]);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: process.argv[3] });
  await b.close();
})();
