// Draws the picture shown when a project is shared, 1200 x 630, in both languages.
// Usage: BROWSER_EXECUTABLE=... node scripts/build-og.cjs http://127.0.0.1:8765   (needs Playwright and a running PHP server)
const { chromium } = require('playwright'), fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8765', projects = JSON.parse(fs.readFileSync('data/projects.json', 'utf8'));
const LOOK = { gold: ['#ffb800', '#12100d', '#8a1c2c'], maroon: ['#8a1c2c', '#f4ede1', '#ffb800'], cream: ['#f4ede1', '#12100d', '#ffb800'], dark: ['#1c1915', '#f4ede1', '#ffb800'] };
const escape = text => text.replace(/[&<>]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign]);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
  const draw = async (suffix, folder) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const project of projects) {
      await page.goto(`${base}${folder}${project.slug}`, { waitUntil: 'domcontentloaded' });
      const [title, lede, mark] = await page.evaluate(() => [document.querySelector('h1').textContent.trim(), document.querySelector('.case-lede').textContent.trim(), document.querySelector('#i-rv').innerHTML]);
      const [back, text, sun] = LOOK[project.theme], file = project.image && `assets/img/${project.image}.webp`;
      await page.setContent(`<base href="${base}/"><style>
        @font-face { font-family: B; src: url(/assets/fonts/bricolage.woff2); font-weight: 200 800; } @font-face { font-family: I; src: url(/assets/fonts/inter.woff2); font-weight: 100 900; }
        * { box-sizing: border-box; margin: 0; } body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: ${back}; color: ${text}; font: 500 29px/1.4 I; }
        .sun { position: absolute; left: 690px; top: 45px; width: 540px; height: 540px; border-radius: 50%; background: ${sun}; box-shadow: 0 0 0 46px ${sun}26, 0 0 0 104px ${sun}17; }
        figure { position: absolute; left: 650px; top: 0; width: 550px; height: 630px; display: grid; place-items: center; } img { max-width: 500px; max-height: 440px; border-radius: 16px; box-shadow: 0 26px 60px #0007; transform: rotate(3deg); }
        figure svg { width: 230px; height: 230px; color: ${back}; stroke-width: 1.6; }
        main { position: absolute; left: 68px; top: 0; bottom: 118px; width: 560px; display: flex; flex-direction: column; justify-content: center; gap: 22px; } h1 { font: 800 88px/.96 B; letter-spacing: -.04em; text-wrap: balance; }
        footer { position: absolute; left: 68px; bottom: 54px; display: flex; align-items: center; gap: 20px; font-size: 25px; font-weight: 600; } footer svg { width: 70px; color: ${back === '#ffb800' ? text : back === '#f4ede1' ? '#8a1c2c' : '#ffb800'}; }
      </style><div class="sun"></div><figure>${file ? `<img src="/${file}">` : ''}</figure><main><h1>${escape(title)}</h1><p>${escape(lede)}</p></main><footer><svg viewBox="36 30 366 212">${mark}</svg> Farel Putra Firmansyah</footer>`, { waitUntil: 'load' });
      if (!file) await page.evaluate(async ([address, name]) => { const text = await (await fetch(address)).text(), symbol = new DOMParser().parseFromString(text, 'text/html').querySelector(`#i-${name}`); document.querySelector('figure').innerHTML = `<svg viewBox="${symbol.getAttribute('viewBox')}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${symbol.innerHTML}</svg>`; }, [`${base}${folder}${project.slug}`, project.icon || 'cube']);
      await page.evaluate(async () => { await Promise.all([document.fonts.load('800 80px B'), document.fonts.load('500 29px I')]); const h1 = document.querySelector('h1'), main = document.querySelector('main'); for (let size = 88; size > 44 && (h1.scrollWidth > main.clientWidth || main.scrollHeight > main.clientHeight || h1.offsetHeight > 270); size -= 2) h1.style.fontSize = `${size}px`; });
      await page.screenshot({ path: `assets/img/og-${project.slug}${suffix}.jpg`, type: 'jpeg', quality: 84 });
    }
    await page.close();
  };
  await Promise.all([draw('', '/karya/'), draw('-en', '/en/work/')]);
  await browser.close();
})().catch(error => { console.error(error.message); process.exit(1); });
