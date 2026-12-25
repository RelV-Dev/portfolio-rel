// Prints /cv and /en/cv to the PDFs that visitors download.
// Usage: BROWSER_EXECUTABLE=... node scripts/build-cv.cjs http://127.0.0.1:8765   (needs Playwright and a running PHP server)
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2] || 'http://127.0.0.1:8765';
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
  const page = await browser.newPage();
  for (const [path, suffix] of [['/cv', ''], ['/en/cv', '-en']]) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const height = await page.locator('.sheet').evaluate(node => node.scrollHeight / node.offsetWidth * 210);
    if (height > 297.6) throw new Error(`${path} is ${height.toFixed(1)} mm tall and no longer fits one A4 page`);
    await page.pdf({ path: `assets/files/cv-farel-putra-firmansyah${suffix}.pdf`, preferCSSPageSize: true, printBackground: true });
  }
  await browser.close();
})().catch(error => { console.error(error.message); process.exit(1); });
