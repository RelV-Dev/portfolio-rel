// Share dialog on a computer and on a phone that can send files. Run against php -S 127.0.0.1:8765
const { chromium } = require('playwright'), assert = require('assert/strict');
(async () => {
  const B = process.argv[2] || 'http://127.0.0.1:8765', browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined }), shots = process.env.SCREENSHOT_DIR;
  const desktop = await (await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(), errors = []; desktop.on('pageerror', e => errors.push(e.message));
  await desktop.addInitScript(() => { delete Navigator.prototype.canShare; }); await desktop.goto(B + '/karya/seps');
  const opener = desktop.locator('.case-hero [data-share]'), dialog = desktop.locator('#shareDialog'); assert.equal(await dialog.isVisible(), false); await opener.click(); await dialog.waitFor();
  await desktop.waitForFunction(() => document.querySelector('.share-picture').naturalWidth === 1080); assert.equal(await dialog.locator('[data-way=picture]').isVisible(), false);
  const words = decodeURIComponent((await dialog.locator('a[href^="https://wa.me"]').getAttribute('href')).split('text=')[1]); assert.match(words, /^SEPS[^\n]*\nhttps:\/\/relv\.biz\.id\/karya\/seps$/);
  await dialog.locator('[data-way=copy]').click(); await dialog.getByText('Tautan tersalin.').waitFor(); assert.equal(await desktop.evaluate(() => navigator.clipboard.readText()), 'https://relv.biz.id/karya/seps');
  const saved = desktop.waitForEvent('download'); await dialog.locator('[data-way=save]').click(); assert.equal((await saved).suggestedFilename(), 'relv-seps.jpg');
  if (shots) await desktop.screenshot({ path: shots + '/share-desktop.png' });
  await desktop.keyboard.press('Escape'); assert.equal(await dialog.isVisible(), false); assert.ok(await opener.evaluate(node => node === document.activeElement));
  for (const address of ['/en', '/en/summary', '/karya']) {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { Navigator.prototype.canShare = () => true; Navigator.prototype.share = async data => { window.sent = [data.files[0].name, data.files[0].type, data.files[0].size]; }; });
    await page.goto(B + address); const button = page.locator('.footer-links [data-share]'); await button.scrollIntoViewIfNeeded(); await button.click();
    const send = page.locator('[data-way=picture]'); await send.waitFor(); if (shots) await page.screenshot({ path: `${shots}/share-phone${address.replace(/\//g, '-')}.png` });
    await send.click(); const sent = await page.evaluate(() => window.sent); assert.equal(sent[1], 'image/jpeg'); assert.ok(sent[2] > 50000);
    assert.ok(await page.evaluate(() => { const box = document.getElementById('shareDialog'); return box.scrollWidth <= box.clientWidth && document.documentElement.scrollWidth <= innerWidth; }), address); await context.close();
  }
  assert.deepEqual(errors, []); await browser.close(); console.log('PASS share dialog: Instagram picture, WhatsApp text, copy, save, keyboard, phone and both languages');
})().catch(error => { console.error('FAIL', error.message); process.exit(1); });
