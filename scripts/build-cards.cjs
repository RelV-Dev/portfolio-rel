// Draws the share cards of every page in both languages: og-*.jpg (1200 x 630, shown with a link in WhatsApp,
// LinkedIn and X) and story-*.jpg (1080 x 1920 for Instagram; its middle 1080 x 1350 also works as a feed post).
// Usage: BROWSER_EXECUTABLE=... node scripts/build-cards.cjs http://127.0.0.1:8766 [name ...]   (needs Playwright and a running PHP server)
const { chromium } = require('playwright'), fs = require('fs');
const base = process.argv[2] || 'http://127.0.0.1:8765', only = process.argv.slice(3), projects = JSON.parse(fs.readFileSync('data/projects.json', 'utf8'));
const INK = '#12100d', CREAM = '#f4ede1', GOLD = '#ffb800', MAROON = '#8a1c2c';
const LOOK = { gold: { back: GOLD, text: INK, sun: MAROON, mark: INK, pill: INK, on: GOLD, rays: 'red' }, maroon: { back: MAROON, text: CREAM, sun: GOLD, mark: GOLD, pill: GOLD, on: INK, rays: 'gold' },
  cream: { back: CREAM, text: INK, sun: GOLD, mark: MAROON, pill: MAROON, on: CREAM, rays: 'gold', glyph: MAROON }, dark: { back: INK, text: CREAM, sun: GOLD, mark: GOLD, pill: GOLD, on: INK, rays: 'gold' } };
const safe = text => String(text).replace(/[&<>]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign]);
const PAGES = [{ name: 'home', id: '/', en: '/en', theme: 'maroon' }, { name: 'works', id: '/karya', en: '/en/work', theme: 'gold' }, { name: 'summary', id: '/ringkasan', en: '/en/summary', theme: 'cream' },
  ...projects.map(p => ({ name: p.slug, id: '/karya/' + p.slug, en: '/en/work/' + p.slug, theme: p.theme, image: p.image, icon: p.icon || 'cube' }))].filter(p => !only.length || only.includes(p.name));
const CSS = `@font-face { font-family: B; src: url(/assets/fonts/bricolage.woff2); font-weight: 200 800; } @font-face { font-family: I; src: url(/assets/fonts/inter.woff2); font-weight: 100 900; }
  * { box-sizing: border-box; margin: 0; padding: 0; } body { position: relative; overflow: hidden; background: var(--back); color: var(--text); font-family: I; }
  .art, .art > * { position: absolute; } .rays { background: url(/assets/img/rays-VAR.svg) center / contain no-repeat; opacity: .5; } .sun { border-radius: 50%; background: var(--sun); }
  .shot { object-fit: cover; border-radius: 22px; box-shadow: 0 34px 70px #0008, 0 0 0 1px #0002; } .person { object-fit: contain; object-position: bottom; }
  .glyph { fill: none; stroke: var(--glyph, var(--back)); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  h1 { font-family: B; font-weight: 800; line-height: .98; letter-spacing: -.025em; text-wrap: balance; } .kind { font-weight: 600; } p { text-wrap: pretty; }
  ul { list-style: none; font-weight: 600; } li { display: flex; align-items: center; gap: .6em; } li::before { content: ""; flex: none; width: .55em; height: .55em; border-radius: 50%; background: var(--mark); }
  .brand { display: flex; align-items: center; font-weight: 650; } .brand svg { color: var(--mark); } .address { border-radius: 99px; background: var(--pill); color: var(--on); font-weight: 700; white-space: nowrap; }
  body.link { width: 1200px; height: 630px; } .link main { position: absolute; left: 64px; top: 56px; width: 565px; height: 410px; display: flex; flex-direction: column; justify-content: center; gap: 20px; }
  .link h1 { font-size: 104px; } .link .kind { font-size: 27px; } .link p { font-size: 31px; line-height: 1.35; } .link ul { display: grid; gap: 12px; font-size: 27px; line-height: 1.25; }
  .link footer { position: absolute; left: 64px; bottom: 52px; display: flex; align-items: center; gap: 26px; } .link .brand { gap: 18px; font-size: 25px; } .link .brand svg { width: 72px; } .link .address { padding: 11px 24px; font-size: 24px; }
  .link .art { left: 640px; top: 0; width: 560px; height: 630px; } .link .rays { left: -170px; top: -135px; width: 900px; height: 900px; } .link .sun { left: 40px; top: 75px; width: 480px; height: 480px; }
  .link .shot { left: 24px; top: 315px; width: 580px; max-height: 450px; translate: 0 -50%; transform: rotate(-3deg); } .link .glyph { left: 155px; top: 190px; width: 250px; height: 250px; } .link .person { left: 12px; bottom: 0; width: 536px; height: 590px; }
  body.story { width: 1080px; height: 1920px; } .story .brand { position: absolute; left: 80px; top: 316px; gap: 24px; font-size: 38px; } .story .brand svg { width: 112px; }
  .story main { position: absolute; left: 80px; top: 440px; width: 920px; height: 440px; display: flex; flex-direction: column; justify-content: center; gap: 26px; } .story h1 { font-size: 156px; } .story .kind { font-size: 38px; } .story p { font-size: 43px; line-height: 1.34; } .story ul { display: grid; gap: 18px; font-size: 39px; line-height: 1.25; }
  .story .address { position: absolute; left: 50%; top: 1516px; translate: -50% 0; padding: 24px 46px; font-size: 39px; }
  .story .art { left: 0; top: 900px; width: 1080px; height: 1020px; } .story .rays { left: -260px; top: -505px; width: 1600px; height: 1600px; } .story .sun { left: 250px; top: 5px; width: 580px; height: 580px; }
  .story .shot { left: 100px; top: 298px; width: 880px; max-height: 556px; translate: 0 -50%; transform: rotate(-3deg); } .story .glyph { left: 390px; top: 145px; width: 300px; height: 300px; } .story .person { left: 95px; bottom: 0; width: 890px; height: 1025px; } .story .own .sun { left: 190px; width: 700px; height: 700px; }
  .fan .shot { translate: none; } .story .fan .shot { width: 620px; } .link .fan .shot { width: 400px; } .link .fan ~ main { width: 550px; }
  .link .fan .shot:nth-of-type(1) { left: 70px; top: 50px; transform: rotate(-7deg); } .link .fan .shot:nth-of-type(2) { left: 220px; top: 190px; transform: rotate(4deg); } .link .fan .shot:nth-of-type(3) { left: 50px; top: 365px; transform: rotate(-3deg); }
  .story .fan .shot:nth-of-type(1) { left: 50px; top: 10px; transform: rotate(-7deg); } .story .fan .shot:nth-of-type(2) { left: 420px; top: 90px; transform: rotate(5deg); } .story .fan .shot:nth-of-type(3) { left: 170px; top: 215px; transform: rotate(-2deg); }`;
/** Reads the words from the real page, so a card never says something else than the site. */
function read(name) {
  const text = node => node?.textContent.trim().replace(/\s+/g, ' ') || '', all = query => [...document.querySelectorAll(query)];
  const first = rows => rows.slice(0, 3).map(row => { const result = text(row.querySelector('strong')), title = text(row.querySelector('h3')).split(',')[0]; return /\d|harapan|mention/i.test(result) ? `${result} ${title}` : title; });
  const icon = id => document.getElementById('i-' + id)?.innerHTML.replace(/<\/?g[^>]*>/g, '') || '', out = { mark: document.getElementById('i-rv').innerHTML, lang: document.documentElement.lang };
  if (name === 'home') return { ...out, title: 'Farel Putra Firmansyah', list: first(all('.achievement-list li')) };
  if (name === 'summary') return { ...out, title: 'Farel Putra Firmansyah', kind: document.title.split(' | ')[0], text: text(document.querySelector('.brief-headline')) };
  if (name === 'works') return { ...out, title: text(document.querySelector('h1')), text: text(document.querySelector('.section-head p')) };
  const facts = all('.case-facts dd').map(text); return { ...out, title: text(document.querySelector('h1')), text: text(document.querySelector('.case-lede')), kind: facts[1], icons: Object.fromEntries(all('symbol').map(s => [s.id.slice(2), icon(s.id.slice(2))])) };
}
const art = (item, words) => {
  const image = name => `<img class="shot" src="/assets/img/${name}.webp">`;
  if (item.name === 'works') return `<div class="art fan"><span class="rays"></span><span class="sun"></span>${['mybtika', 'road-to-airlangga', 'ujiinaja'].map(image).join('')}</div>`;
  const inside = item.name === 'home' || item.name === 'summary' ? '<img class="person" src="/assets/img/farel-894.webp">' : item.image ? image(item.image) : `<svg class="glyph" viewBox="0 0 24 24">${words.icons[item.icon]}</svg>`;
  return `<div class="art${inside.includes('person') ? ' own' : ''}"><span class="rays"></span><span class="sun"></span>${inside}</div>`;
};
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined });
  const work = PAGES.flatMap(item => ['id', 'en'].map(lang => [item, lang]));
  const draw = async () => {
    const page = await browser.newPage(); let next;
    while ((next = work.shift())) {
      const [item, lang] = next, look = LOOK[item.theme]; await page.goto(base + item[lang], { waitUntil: 'domcontentloaded' });
      const words = await page.evaluate(read, item.name), address = 'relv.biz.id' + (item.name === 'home' && lang === 'id' ? '' : item[lang]);
      const main = `<main>${words.kind ? `<div class="kind">${safe(words.kind)}</div>` : ''}<h1>${safe(words.title)}</h1>${words.text ? `<p>${safe(words.text)}</p>` : ''}${words.list ? `<ul>${words.list.map(line => `<li>${safe(line)}</li>`).join('')}</ul>` : ''}</main>`;
      const own = ['home', 'summary'].includes(item.name), brand = `<div class="brand"><svg viewBox="36 30 366 212" fill="currentColor">${words.mark}</svg>${own ? '' : 'Farel Putra Firmansyah'}</div>`;
      for (const shape of ['link', 'story']) {
        await page.setViewportSize(shape === 'link' ? { width: 1200, height: 630 } : { width: 1080, height: 1920 });
        await page.setContent(`<base href="${base}/"><style>:root { ${Object.entries(look).map(([key, value]) => `--${key}: ${value};`).join(' ')} } ${CSS.replace('VAR', look.rays)}</style><body class="${shape}">${art(item, words)}${main}${shape === 'link' ? `<footer>${brand}<span class="address">relv.biz.id</span></footer>` : `${brand}<span class="address">${address}</span>`}`, { waitUntil: 'load' });
        await page.evaluate(async () => { await Promise.all([document.fonts.load('800 80px B'), document.fonts.load('600 29px I')]); await Promise.all([...document.images].map(image => image.decode()));
          const h1 = document.querySelector('h1'), main = document.querySelector('main'); for (let size = parseFloat(getComputedStyle(h1).fontSize); size > 46 && (h1.scrollWidth > main.clientWidth || main.scrollHeight > main.clientHeight || h1.offsetHeight > size * 2.1); size -= 2) h1.style.fontSize = size + 'px';
          if (main.scrollHeight > main.clientHeight || h1.scrollWidth > main.clientWidth) throw new Error('Text does not fit: ' + h1.textContent); });
        await page.screenshot({ path: `assets/img/${shape === 'link' ? 'og' : 'story'}-${item.name}${lang === 'en' ? '-en' : ''}.jpg`, type: 'jpeg', quality: shape === 'link' ? 86 : 80 });
      }
    }
  };
  await Promise.all([draw(), draw(), draw()]); await browser.close();
})().catch(error => { console.error(error.message); process.exit(1); });
