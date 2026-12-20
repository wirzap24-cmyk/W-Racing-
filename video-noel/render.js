const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const fps = +process.argv[2] || 30, out = process.argv[3], only = process.argv[4];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(__dirname, 'index.html'));
  await p.waitForTimeout(500);
  const D = await p.evaluate(() => window.DURATION);
  const times = only ? only.split(',').map(Number) : [...Array(Math.round(D * fps)).keys()].map(i => i / fps);
  const el = await p.$('#stage');
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(async t => { await window.render(t); }, times[i]);
    await el.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
