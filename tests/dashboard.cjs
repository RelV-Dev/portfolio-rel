// The dashboard from sign-in to the public page, against the local Supabase stand-in. Nothing reaches production.
// Needs PHP_BIN, @electric-sql/pglite, playwright and axe-core. Run some parts by name: node tests/dashboard.cjs content people
const {chromium} = require('playwright'), assert = require('node:assert/strict'), {spawn} = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const {start} = require('./fake-supabase.cjs');
const shots = process.env.SCREENSHOT_DIR || require('node:os').tmpdir(), PASSWORD = 'benar-sekali-1';
const PNG = fs.readFileSync('assets/img/apple-touch-icon.png');
const freePort = () => new Promise(done => { const s = require('node:net').createServer().listen(0, '127.0.0.1', () => { const {port} = s.address(); s.close(() => done(port)); }); });
const pages = [];
async function world(options = {}) {
  const web = await freePort(), data = await freePort(), fake = await start(data, options), base = `http://127.0.0.1:${web}`;
  const env = {...process.env, SUPABASE_URL: fake.base, SUPABASE_ANON_KEY: 'test-anon-key'}; delete env.SUPABASE_SERVICE_ROLE_KEY;
  const php = spawn(process.env.PHP_BIN || 'php', ['-S', `127.0.0.1:${web}`, '-t', '.', path.join(__dirname, 'router.php')], {env, stdio: 'ignore'});
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/robots.txt'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const browser = await chromium.launch({executablePath: process.env.BROWSER_EXECUTABLE || undefined}), errors = [];
  const open = async (size = {width: 1440, height: 900}) => {
    const context = await browser.newContext({viewport: size, reducedMotion: 'reduce'}), page = await context.newPage(); page.setDefaultTimeout(9000); pages.push(page);
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/status of 40[0134]|Blocked script execution|sandbox/.test(m.text())) errors.push(m.text()); });
    return page;
  };
  const login = async (page, email = 'rel@relv.biz.id', password = PASSWORD) => { await page.goto(base + '/dashboard'); await page.fill('#loginEmail', email); await page.fill('#loginPassword', password); await page.click('#loginForm [type=submit]'); };
  const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === h && !document.querySelector('.loading'), hash); };
  const html = async address => { const r = await fetch(base + address); return {status: r.status, text: await r.text(), cache: r.headers.get('cache-control')}; };
  const saved = page => page.locator('.toast.good', {hasText: 'Tersimpan'}).first().waitFor();
  const quiet = page => page.evaluate(() => document.querySelectorAll('.toast').forEach(n => n.remove()));
  const stop = async () => { await browser.close(); php.kill(); await fake.stop(); assert.deepEqual(errors, [], 'No script errors'); };
  return {fake, base, open, login, go, html, saved, quiet, stop, browser};
}
const field = (page, label) => page.locator('#main').getByLabel(label, {exact: false}).first();
const sorted = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);
const JOBS = {
  async content() {
    const w = await world(), page = await w.open();
    await w.login(page, 'rel@relv.biz.id', 'salah'); await page.locator('#loginError', {hasText: 'salah'}).waitFor();
    await w.login(page, 'visitor@test.invalid', 'benar-sekali-2'); await page.locator('#loginError', {hasText: 'belum terdaftar'}).waitFor();
    await w.login(page); await page.locator('.welcome h1').waitFor(); await page.screenshot({path: shots + '/dash-ringkasan.png', fullPage: true});
    // A new award with a certificate, in both languages.
    await w.go(page, '#/prestasi/baru'); await page.click('.save-bar .primary'); await page.locator('.field-error', {hasText: 'perlu diisi'}).first().waitFor();
    await field(page, 'Hasil').fill('Juara 1'); await field(page, 'Tahun').fill('2027'); await field(page, 'Nama lomba').fill('Lomba <b>Uji</b> Dashboard'); await field(page, 'Penyelenggara').fill('Panitia Uji');
    await page.setInputFiles('.drop input[type=file]', {name: 'Sertifikat Juara.png', mimeType: 'image/png', buffer: PNG}); await page.locator('.drop-view img').waitFor();
    await page.click('.save-bar .segments button:has-text("Inggris")'); await field(page, 'Nama lomba').fill('Dashboard Test Contest'); await page.screenshot({path: shots + '/dash-prestasi.png', fullPage: true});
    await page.click('.save-bar .primary'); await w.saved(page); await page.waitForURL(/#\/prestasi$/); await page.locator('.rows li').first().waitFor();
    assert.match(await page.locator('.rows li').first().innerText(), /Lomba <b>Uji<\/b> Dashboard/); await w.quiet(page);
    const id = await w.html('/ringkasan'), en = await w.html('/en/summary'), home = await w.html('/');
    assert.match(id.text, /Lomba &lt;b&gt;Uji&lt;\/b&gt; Dashboard/); assert.match(id.text, /storage\/v1\/object\/public\/media\/\d{4}-\d\d\/sertifikat-juara-\w+\.webp/); assert.match(en.text, /Dashboard Test Contest/); assert.ok(home.text.includes('Panitia Uji')); assert.match(id.cache, /s-maxage=300/);
    // Changing an existing award: the Edit button, a ready-made result, and its English text.
    await page.getByRole('link', {name: /^Edit .*IEEE/}).click(); await page.locator('.suggest').waitFor(); await page.screenshot({path: shots + '/dash-edit-juara.png'}); await page.getByRole('button', {name: 'Juara 3', exact: true}).click(); await page.click('.save-bar .primary'); await w.saved(page); await w.quiet(page);
    for (const [address, result] of [['/ringkasan', 'Juara 3'], ['/en/summary', JSON.parse(fs.readFileSync('data/en.json', 'utf8'))['Juara 3']]]) { const rows = (await w.html(address)).text.split('<li>'); assert.ok(rows.find(r => r.includes('IEEE') && r.includes('<strong>')).includes(`<strong>${result}</strong>`), address); }
    // Order: move the second row up, then save.
    await page.locator('.rows li').nth(1).locator('[data-move=up]').click(); await page.click('.save-bar .primary'); await w.saved(page); await w.quiet(page);
    assert.ok((await w.html('/ringkasan')).text.indexOf('Panitia Uji') > (await w.html('/ringkasan')).text.indexOf('Mahasiswa Berprestasi'));
    // Hide a project everywhere, then show it again.
    await w.go(page, '#/karya'); const eye = page.getByRole('button', {name: /UjiinAja$/}).filter({has: page.locator('use[href="#i-show"]')}); await eye.click(); await page.locator('.toast', {hasText: 'disembunyikan'}).waitFor(); await page.screenshot({path: shots + '/dash-karya.png'});
    assert.equal((await w.html('/karya/ujiinaja')).status, 404); assert.ok(!(await w.html('/sitemap.xml')).text.includes('ujiinaja')); assert.ok(!(await w.html('/')).text.includes('id="ujiinaja"'));
    await page.getByRole('button', {name: 'Tampilkan UjiinAja'}).click(); await page.locator('.toast', {hasText: 'ditampilkan'}).waitFor(); assert.equal((await w.html('/karya/ujiinaja')).status, 200); await w.quiet(page);
    // A new project: checks the address, previews before saving, then has its own page.
    await w.go(page, '#/karya/baru'); for (const [label, value] of [['Nama karya', 'Karya Uji'], ['Alamat halaman', 'seps'], ['Bidang', 'Aplikasi web'], ['Tahun', '2027'], ['Peran', 'Pembuat'], ['Ringkasan', 'Karya untuk menguji dashboard dari awal sampai tayang.']]) await field(page, label).fill(value);
    await page.click('.save-bar .primary'); await page.locator('.field-error', {hasText: 'sudah dipakai'}).waitFor(); await field(page, 'Alamat halaman').fill('karya-uji');
    await page.setInputFiles('.drop input[type=file]', {name: 'foto.png', mimeType: 'image/png', buffer: PNG}); await page.locator('.drop-view img').waitFor();
    await page.getByRole('button', {name: 'Tambah angka'}).click(); await field(page, 'Angka').fill('12 menit'); await page.locator('.item-body').getByLabel('Keterangan').fill('waktu uji');
    await page.getByRole('button', {name: 'Pratinjau'}).click(); const frame = page.frameLocator('.preview iframe'); await frame.locator('h1', {hasText: 'Karya Uji'}).waitFor(); await frame.getByText('12 menit').waitFor(); await page.waitForTimeout(500); await page.screenshot({path: shots + '/dash-pratinjau.png'});
    assert.equal((await w.html('/karya/karya-uji')).status, 404, 'A preview is not published'); await page.getByRole('button', {name: 'Tutup pratinjau'}).click();
    await page.click('.save-bar .primary'); await w.saved(page); const made = await w.html('/karya/karya-uji'); assert.equal(made.status, 200); assert.match(made.text, /12 menit/); assert.equal((await w.html('/en/work/karya-uji')).status, 200); await w.quiet(page);
    // Editing keeps the case study, and the address stays locked.
    await w.go(page, '#/karya/seps'); await field(page, 'Judul grafik').fill('Grafik uji'); await page.getByRole('button', {name: 'Tambah batang'}).click(); const bar = page.locator('.item-body:visible').last(); await bar.getByLabel('Nama').fill('Batang uji'); await bar.getByLabel('Nilai', {exact: true}).fill('12.5'); await page.keyboard.press('Control+s'); await w.saved(page); await w.quiet(page);
    const before = (await w.html('/karya/seps')).text; assert.match(before, /Batang uji/); assert.ok(!/Warning|Undefined/.test(before)); await w.go(page, '#/ringkasan'); await w.go(page, '#/karya/seps'); assert.ok(await field(page, 'Alamat halaman').getAttribute('readonly') !== null);
    await field(page, 'Peran').fill('Ketua tim uji'); await page.locator('.field-help', {hasText: 'belum ikut diubah'}).waitFor(); await page.getByLabel('Tampilkan grafik').uncheck(); await page.screenshot({path: shots + '/dash-karya-edit.png', fullPage: true}); await page.keyboard.press('Control+s'); await w.saved(page); await w.quiet(page);
    const after = (await w.html('/karya/seps')).text; assert.match(after, /Ketua tim uji/); assert.ok(before.includes('class="bars"') && !after.includes('class="bars"')); assert.ok(after.includes('Alatnya mulai bisa bicara')); assert.ok(!after.includes('Batang uji'));
    // Two tabs: the older one may not overwrite the newer one.
    const other = await page.context().newPage(); other.setDefaultTimeout(9000); await other.goto(w.base + '/dashboard#/kontak'); await other.getByLabel('Lokasi').waitFor(); await w.go(page, '#/kontak');
    await field(page, 'Lokasi').fill('Surabaya'); await page.click('.save-bar .primary'); await w.saved(page); await other.getByLabel('Lokasi').fill('Jakarta'); await other.click('.save-bar .primary'); await other.locator('.toast.bad', {hasText: 'tab lain'}).waitFor(); await other.close({runBeforeUnload: false});
    // Leaving with unsaved changes asks first. History brings an older version back.
    await w.quiet(page); await field(page, 'Lokasi').fill('Belum disimpan'); await page.click('.side a[href="#/riwayat"]'); await page.locator('#ask').getByRole('button', {name: 'Batal'}).click(); assert.equal(await field(page, 'Lokasi').inputValue(), 'Belum disimpan');
    await page.click('.side a[href="#/riwayat"]'); await page.locator('#ask').getByRole('button', {name: 'Tinggalkan'}).click(); await page.locator('h1', {hasText: 'Riwayat'}).waitFor(); await page.screenshot({path: shots + '/dash-riwayat.png'});
    const works = page.locator('.history section', {hasText: 'Karya'}).first(); await works.getByRole('button', {name: 'Kembalikan'}).last().click(); await page.locator('#ask').getByRole('button', {name: 'Kembalikan'}).click(); await w.saved(page);
    assert.equal((await w.html('/karya/karya-uji')).status, 404); assert.ok(!(await w.html('/karya/seps')).text.includes('Ketua tim uji'));
    await w.stop();
  },
  async site() {
    const w = await world(), page = await w.open(); await w.login(page); await page.locator('.welcome h1').waitFor();
    // Saving every page and item unchanged must not alter a single public page.
    const pages = ['/', '/en', '/ringkasan', '/en/summary', '/cv', '/en/cv', '/karya', '/karya/seps', '/en/work/seps', '/karya/design-system-btika', '/en/work/mybtika', '/karya/monitor-wifi-btika', '/karya/film-genre'], read = async () => Object.fromEntries(await Promise.all(pages.map(async p => [p, (await w.html(p)).text.replace(/(id="journey-data">)(.*?)(<\/script>)/, (_, a, json, z) => a + sorted(JSON.parse(json)) + z)]))), before = await read();
    for (const hash of ['#/beranda', '#/kontak', '#/peta', '#/cv', '#/karya/seps', '#/karya/design-system-btika', '#/karya/mybtika', '#/karya/monitor-wifi-btika', '#/karya/film-genre', '#/prestasi/2', '#/perjalanan/sma', '#/keahlian/1']) { await w.go(page, hash); await w.quiet(page); await page.click('.save-bar .primary'); await w.saved(page); await page.waitForFunction(() => !document.querySelector('.loading')); }
    const after = await read(); for (const p of pages) if (before[p] !== after[p]) { const [a, b] = [before[p].split('\n'), after[p].split('\n')], i = a.findIndex((l, n) => l !== b[n]); assert.fail(`${p} changed\n- ${a[i]?.slice(0, 400)}\n+ ${b[i]?.slice(0, 400)}`); }
    // Sections, contact, map, and photo.
    await w.quiet(page); await w.go(page, '#/beranda'); await page.getByLabel('Buku tamu').uncheck(); await page.setInputFiles('.drop input[type=file]', {name: 'farel.png', mimeType: 'image/png', buffer: PNG}); await page.locator('.drop-view img').waitFor(); await page.click('.save-bar .primary'); await w.saved(page); await w.quiet(page);
    let home = (await w.html('/')).text; assert.match(home, /<div hidden>\s*<section id="guestbook"/); assert.ok(!/<div hidden>\s*<section id="testimonials"/.test(home)); assert.match(home, /class="portrait"><img src="[^"]+media\/[^"]+farel-/);
    await w.go(page, '#/kontak'); await field(page, 'Nomor WhatsApp').fill('0812-3456'); await page.click('.save-bar .primary'); await page.locator('.field-error', {hasText: 'kode negara'}).waitFor(); await field(page, 'Nomor WhatsApp').fill('6281234567890'); await page.click('.save-bar .primary'); await w.saved(page); assert.match((await w.html('/')).text, /wa\.me\/6281234567890/); await w.quiet(page);
    await w.go(page, '#/peta'); await page.getByRole('button', {name: 'Tambah perhentian'}).click(); const stop = page.locator('.item-row').last(); await stop.getByLabel('Kota').selectOption('Semarang'); await stop.getByLabel('Judul').fill('Semarang uji'); await page.click('.save-bar .primary'); await w.saved(page); home = (await w.html('/')).text; assert.match(home, /data-city="Semarang"/); assert.equal((home.match(/class="map-road"/g) || []).length, 6);
    await page.goto(w.base + '/'); await page.locator('.map-city[data-city=Semarang]').waitFor({state: 'attached'}); await w.stop();
  },
  async people() {
    const w = await world(), page = await w.open();
    await w.fake.db.exec(`INSERT INTO public.guestbook(name, message, rating) VALUES ('Dina', 'Keren <img src=x onerror=alert(1)>', 4), ('Spam', 'beli sekarang', 1); INSERT INTO public.testimonials(customer_name, project_title, category, proof_type, transfer_proof) VALUES ('Lama', 'Proyek lama', 'Design', 'image', '${w.base}/assets/img/seps-tas.webp')`);
    await w.login(page); await page.locator('.tasks', {hasText: '2 pesan buku tamu'}).waitFor(); assert.equal(await page.locator('.side b').innerText(), '2');
    // Old proofs move from an open link to private storage.
    await page.getByRole('button', {name: 'Pindahkan'}).click(); await page.locator('#ask').getByRole('button', {name: 'Pindahkan'}).click(); await page.locator('.toast', {hasText: '1 berkas dipindahkan'}).waitFor();
    const moved = (await w.fake.db.query('SELECT transfer_proof FROM public.testimonials')).rows[0].transfer_proof; assert.match(moved, /^private:\d{4}-\d\d\/transfer-proof-/); assert.equal((await fetch(`${w.fake.base}/storage/v1/object/public/private/${moved.slice(8)}`)).status, 404);
    // Guestbook
    await w.go(page, '#/buku-tamu'); assert.equal(await page.locator('.messages img').count(), 0); await page.screenshot({path: shots + '/dash-buku-tamu.png'}); await page.locator('.messages li', {hasText: 'Dina'}).getByRole('button', {name: 'Tampilkan'}).click(); await page.locator('.toast', {hasText: 'tampil'}).waitFor();
    await page.locator('.messages li', {hasText: 'Spam'}).getByRole('button', {name: 'Hapus'}).click(); await page.locator('#ask').getByRole('button', {name: 'Hapus'}).click(); await page.locator('.toast', {hasText: 'dihapus'}).waitFor();
    assert.deepEqual((await w.fake.db.query('SELECT name, is_approved FROM public.guestbook')).rows, [{name: 'Dina', is_approved: true}]);
    // A client with a private transfer proof
    await w.go(page, '#/testimoni/baru'); await field(page, 'Nama klien').fill('Klien A'); await field(page, 'Kategori').fill('IoT'); await field(page, 'Nama proyek').fill('Sensor Uji'); await field(page, 'Harga').fill('150000');
    await page.locator('.field', {hasText: 'Bukti transfer'}).last().locator('input[type=file]').setInputFiles({name: 'tf.png', mimeType: 'image/png', buffer: PNG}); await page.locator('.drop-view img').waitFor(); await page.screenshot({path: shots + '/dash-klien.png', fullPage: true}); await page.click('.save-bar .primary'); await w.saved(page);
    const seen = JSON.stringify(await (await fetch(w.fake.base + '/rest/v1/public_testimonials?select=*')).json()); assert.ok(seen.includes('Sensor Uji') && !seen.includes('private:') && !seen.includes('150000'));
    // Archive: add with a PDF, filter, order, remove
    await w.quiet(page); await w.go(page, '#/arsip'); const total = await page.locator('.rows > li').count(); await w.go(page, '#/arsip/baru'); await field(page, 'Label').fill('Pelatihan, 2027'); await field(page, 'Judul').fill('Sertifikat Uji'); await field(page, 'Penjelasan').fill('Uji arsip.');
    await page.locator('.field', {hasText: 'Dokumen lengkap'}).last().locator('input[type=file]').setInputFiles({name: 'sertifikat.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 uji')}); await page.locator('a.drop-view').waitFor(); await page.click('.save-bar .primary'); await w.saved(page); await page.waitForFunction(n => document.querySelectorAll('.rows > li').length === n, total + 1); assert.match((await w.html('/')).text, /Sertifikat Uji[\s\S]+?sertifikat-\w+\.pdf/);
    await page.getByRole('button', {name: 'Proyek', exact: true}).click(); assert.ok(await page.locator('.rows > li').count() < total); await page.getByRole('button', {name: 'Semua', exact: true}).click(); await w.quiet(page);
    await page.locator('.rows > li').nth(1).locator('[data-move=up]').click(); await page.click('.save-bar .primary'); await w.saved(page); await page.getByRole('link', {name: 'Edit Sertifikat Uji'}).click(); await page.getByRole('button', {name: 'Hapus', exact: true}).last().click(); await page.locator('#ask').getByRole('button', {name: 'Hapus'}).click(); await page.waitForURL(/#\/arsip$/); await page.waitForFunction(n => document.querySelectorAll('.rows > li').length === n, total);
    // Files: the unused PDF can go, the private proof stays
    await w.quiet(page); await w.go(page, '#/berkas'); await page.screenshot({path: shots + '/dash-berkas.png'}); assert.equal(await page.getByRole('button', {name: /^Hapus tf-/}).count(), 0); await page.getByRole('button', {name: /^Hapus sertifikat-/}).click(); await page.locator('#ask').getByRole('button', {name: 'Hapus'}).click(); await page.locator('.toast', {hasText: 'Berkas dihapus'}).waitFor(); assert.ok(![...w.fake.files.keys()].some(k => k.endsWith('.pdf')));
    const [download] = await Promise.all([page.waitForEvent('download'), w.go(page, '#/akun').then(() => page.getByRole('button', {name: 'Unduh cadangan'}).click())]); const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8')); assert.ok(backup.content.projects.length > 10 && backup.tables.testimonials.length === 2);
    await page.getByRole('button', {name: 'Keluar'}).click(); await page.locator('#loginForm').waitFor(); await w.stop();
  },
  async before() { // Before migration 005 the site is unchanged and the dashboard explains itself.
    const w = await world({content: false}), page = await w.open(); assert.equal((await w.html('/karya/seps')).status, 200); assert.match((await w.html('/')).cache, /s-maxage=300/);
    await w.login(page); await page.locator('.tasks', {hasText: 'Aktifkan penyimpanan'}).waitFor(); await w.go(page, '#/prestasi'); await page.locator('.dash-note', {hasText: '005'}).waitFor(); await w.go(page, '#/karya/seps'); assert.ok(await page.locator('.save-bar .primary').isDisabled()); await w.go(page, '#/arsip'); assert.ok(await page.locator('.rows > li').count() > 5);
    for (const headers of [{}, {'X-Admin-Token': 'x'.repeat(40)}]) assert.ok([401, 403].includes((await fetch(w.base + '/api/preview.php', {method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: '{}'})).status));
    await w.stop();
  },
  async layout() {
    const w = await world(), axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); await w.fake.db.exec("INSERT INTO public.guestbook(name, message) VALUES ('Dina', 'Halo')");
    const routes = ['#/', '#/beranda', '#/karya', '#/karya/seps', '#/prestasi', '#/prestasi/1', '#/perjalanan', '#/peta', '#/keahlian/1', '#/cv', '#/kontak', '#/arsip', '#/testimoni', '#/buku-tamu', '#/berkas', '#/riwayat', '#/akun'];
    await Promise.all([360, 768, 1440].map(async width => {
      const page = await w.open({width, height: 860}); await page.goto(w.base + '/dashboard'); await page.locator('#loginForm').waitFor(); await page.screenshot({path: `${shots}/dash-masuk-${width}.png`}); await w.login(page); await page.locator('.welcome h1').waitFor();
      for (const hash of routes) {
        await w.go(page, hash); await page.waitForTimeout(80); const wide = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('.dash-main *')].filter(n => n.getBoundingClientRect().right > innerWidth + 1 && !n.closest('.welcome-sky')).slice(0, 2).map(n => n.className || n.tagName)]); assert.ok(wide[0] <= 0 && !wide[1].length, `${hash} at ${width}: ${wide}`);
        if (width === 360 || width === 1440) await page.screenshot({path: `${shots}/dash-${width}-${hash.slice(2).replace(/\W/g, '-') || 'awal'}.png`});
        if (width !== 768) { const bad = await page.evaluate(async code => { if (!window.axe) { const f = document.createElement('iframe'); document.body.append(f); f.remove(); window.eval ? null : null; } return null; }, ''); await page.context().newCDPSession(page).then(async s => { await s.send('Runtime.evaluate', {expression: axe}); const r = await s.send('Runtime.evaluate', {expression: "axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21aa']}).then(r => JSON.stringify(r.violations.map(v => v.id + ': ' + v.nodes.slice(0,2).map(n => n.html.slice(0,140)).join(' | '))))", awaitPromise: true, returnByValue: true}); await s.detach(); assert.equal(r.result.value, '[]', `${hash} at ${width}`); }); }
      }
      if (width === 360) { await w.go(page, '#/karya'); await page.click('#menuButton'); await page.waitForTimeout(100); await page.screenshot({path: `${shots}/dash-360-menu.png`}); await page.keyboard.press('Escape'); assert.equal(await page.locator('#menuButton').getAttribute('aria-expanded'), 'false'); }
    })); await w.stop();
  }
};
(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
  const results = await Promise.allSettled(names.map(name => JOBS[name]()));
  for (const page of pages) if (!page.isClosed()) console.log('on screen:', await page.evaluate(() => location.hash + ' ' + [...document.querySelectorAll('.toast, .field-error, #loginError')].map(n => n.textContent).filter(Boolean).join(' / ')).catch(() => ''));
  results.forEach((r, i) => console.log(r.status === 'fulfilled' ? 'PASS' : 'FAIL', names[i], r.status === 'fulfilled' ? '' : String(r.reason?.stack || r.reason).slice(0, 1400))); process.exit(results.some(r => r.status === 'rejected') ? 1 : 0);
})();
