// The try-it-yourself parts of the project pages. Sample data only; nothing leaves the browser.
(() => {
  'use strict';
  const root = document.querySelector('[data-demo]');
  if (!root) return;
  const { t, locale, escapeHtml } = window.RelV, $ = query => root.querySelector(query), all = query => [...root.querySelectorAll(query)];
  const say = text => { $('.demo-say').textContent = text; };
  const number = (value, digits = 0) => Number(value).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const note = step => window.RelV.sound?.note(step, { gain: .06 });
  const log = text => { const list = $('.log'), row = document.createElement('li'); row.innerHTML = `<time>${new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time> ${escapeHtml(text)}`; list.prepend(row); while (list.children.length > 5) list.lastChild.remove(); };

  function player() {
    const box = $('.player'), full = $('[data-full]');
    $('.player-start').addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = box.dataset.embed; frame.title = box.dataset.title; frame.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin';
      box.classList.add('playing'); box.replaceChildren(frame); frame.addEventListener('load', () => frame.focus()); full.hidden = !box.requestFullscreen;
    });
    full.addEventListener('click', () => box.requestFullscreen().then(() => box.querySelector('iframe').focus()).catch(() => { full.hidden = true; }));
  }

  // A real QR code: byte mode, version 3, level L, mask 0. Enough for a short address.
  function qr(text) {
    const size = 29, bytes = new TextEncoder().encode(text), bits = [], put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push(value >> i & 1); };
    put(4, 4); put(bytes.length, 8); bytes.forEach(byte => put(byte, 8)); put(0, Math.min(4, 440 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let pad = 236; data.length < 55; pad ^= 253) data.push(pad);
    const exp = [], logs = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; logs[x] = i; x <<= 1; if (x > 255) x ^= 285; } const times = (a, b) => a && b ? exp[(logs[a] + logs[b]) % 255] : 0;
    let divisor = [1]; for (let i = 0; i < 15; i++) divisor = [...divisor, 0].map((value, k) => value ^ (k ? times(divisor[k - 1], exp[i]) : 0));
    const rest = [...data, ...Array(15).fill(0)]; for (let i = 0; i < 55; i++) { const lead = rest[i]; divisor.forEach((value, k) => { rest[i + k] ^= times(value, lead); }); }
    const stream = [...data, ...rest.slice(55)].flatMap(byte => Array.from({ length: 8 }, (_, i) => byte >> (7 - i) & 1));
    const grid = Array.from({ length: size }, () => Array(size).fill(null)), set = (x, y, value) => { if (x >= 0 && y >= 0 && x < size && y < size) grid[y][x] = value; };
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const ring = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, +(ring !== 2 && ring !== 4)); }
    for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(22 + x, 22 + y, +(Math.max(Math.abs(x), Math.abs(y)) !== 1));
    for (let i = 8; i < size - 8; i++) { set(i, 6, +!(i % 2)); set(6, i, +!(i % 2)); }
    const format = 0b111011111000100, bit = i => format >> i & 1; // level L, mask 0
    for (let i = 0; i < 6; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, 1);
    let at = 0; for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) { if (right === 6) right--; for (let k = 0; k < size; k++) { const y = up ? size - 1 - k : k; for (const x of [right, right - 1]) if (grid[y][x] === null) grid[y][x] = (stream[at++] || 0) ^ +((x + y) % 2 === 0); } }
    let path = ''; grid.forEach((row, y) => row.forEach((on, x) => { if (on) path += `M${x} ${y}h1v1h-1z`; }));
    return `<svg viewBox="-3 -3 35 35" shape-rendering="crispEdges"><path fill="#f4ede1" d="M-3-3h35v35h-35z"/><path fill="#12100d" d="${path}"/></svg>`;
  }
  function attendance() {
    const LIFE = 10000, names = $('select'), present = new Set(), photo = $('.qr-photo'), ticket = $('.ticket'), send = $('[data-do=send]'); let code = '', born = 0, kept = null;
    const draw = () => { code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join(''); born = performance.now(); $('.qr').innerHTML = qr(`https://relv.biz.id/karya/resnaps?k=${code}`); $('.qr').dataset.code = code; };
    const enter = (name, used) => {
      if (used !== code) { say(t('Ditolak. Kode di foto itu sudah berganti, jadi {n} harus datang sendiri.', { n: name })); log(t('Kode kedaluwarsa ditolak: {n}', { n: name })); note(0); return; }
      if (present.has(name)) { say(t('{n} sudah tercatat. Satu nama hanya bisa masuk sekali.', { n: name })); return; }
      present.add(name); $('[data-count-now]').textContent = present.size; log(t('{n} hadir', { n: name })); say(t('{n} tercatat hadir. Vouchernya siap dipakai.', { n: name })); [5, 7, 9].forEach((step, i) => setTimeout(note, i * 90, step));
      ticket.hidden = false; ticket.querySelector('strong').textContent = name; all('[data-voucher]').forEach(button => { button.disabled = false; });
    };
    $('[data-do=scan]').addEventListener('click', () => { root.querySelector('.qr').animate?.([{ filter: 'brightness(1.6)' }, { filter: 'none' }], 400); enter(names.value, code); });
    $('[data-do=photo]').addEventListener('click', () => { kept = code; photo.innerHTML = $('.qr').innerHTML; photo.hidden = send.hidden = false; say(t('Foto tersimpan. Tunggu kodenya berganti, lalu kirim ke Bima.')); });
    send.addEventListener('click', () => enter('Bima', kept));
    all('[data-voucher]').forEach(button => button.addEventListener('click', () => { button.disabled = true; say(t('Voucher {n} dipakai. Tidak bisa dipakai dua kali.', { n: button.textContent })); log(`${ticket.querySelector('strong').textContent}: ${button.textContent}`); note(8); }));
    draw(); let visible = false; new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(root);
    setInterval(() => { const age = (performance.now() - born) / LIFE; if (age >= 1 && visible) draw(); $('.qr-time i').style.transform = `scaleX(${Math.max(0, 1 - (performance.now() - born) / LIFE)})`; }, 200);
  }

  // Student's t: probability of a value at least this far from zero, through the incomplete beta function.
  const gammaLog = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -.000005395239384953]; let y = x, sum = 1.000000000190015; const base = x + 5.5 - (x + .5) * Math.log(x + 5.5); for (const v of c) sum += v / ++y; return -base + Math.log(2.5066282746310005 * sum / x); };
  function beta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a);
    const front = Math.exp(gammaLog(a + b) - gammaLog(a) - gammaLog(b) + a * Math.log(x) + b * Math.log(1 - x)); const tiny = 1e-30; let c = 1, d = 1 / Math.max(tiny, 1 - (a + b) * x / (a + 1)), h = d;
    for (let m = 1; m < 200; m++) for (const step of [m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)), -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1))]) { d = 1 / (Math.abs(1 + step * d) < tiny ? tiny : 1 + step * d); c = Math.abs(1 + step / c) < tiny ? tiny : 1 + step / c; h *= d * c; }
    return front * h / a;
  }
  const chance = (value, df) => Number.isFinite(value) ? beta(df / (df + value * value), df / 2, .5) : 0;
  const mean = list => list.reduce((sum, v) => sum + v, 0) / list.length, variance = list => { const m = mean(list); return list.reduce((sum, v) => sum + (v - m) ** 2, 0) / (list.length - 1); };
  window.RelV.stats = {
    two(a, b) { const u = variance(a) / a.length, v = variance(b) / b.length, value = (mean(b) - mean(a)) / Math.sqrt(u + v), df = (u + v) ** 2 / (u * u / (a.length - 1) + v * v / (b.length - 1)); return { value, df, p: chance(value, df), size: mean(b) - mean(a) }; },
    pair(a, b) { const d = b.map((v, i) => v - a[i]), value = mean(d) / Math.sqrt(variance(d) / d.length), df = d.length - 1; return { value, df, p: chance(value, df), size: mean(d) }; },
    link(a, b) { const x = mean(a), y = mean(b), r = a.reduce((sum, v, i) => sum + (v - x) * (b[i] - y), 0) / Math.sqrt(a.reduce((sum, v) => sum + (v - x) ** 2, 0) * b.reduce((sum, v) => sum + (v - y) ** 2, 0)), df = a.length - 2, value = r * Math.sqrt(df / (1 - r * r)); return { value, df, p: chance(value, df), size: r }; }
  };
  function statistics() {
    const A = [68, 74, 61, 79, 70, 66, 83, 72, 64, 76], NOISE = [3, -5, 6, -2, 4, -7, 1, -4, 7, -3], HOURS = [1, 2, 2.5, 3.5, 4, 5, 6, 6.5, 8, 9];
    const plot = $('.plot'), slider = $('.slide input'); let kind = 'two', first = [], second = [], held = null;
    const TEXT = { two: [t('Uji t dua kelompok (Welch)'), t('Selisih rata-rata kelas B')], pair: [t('Uji t berpasangan'), t('Kenaikan setelah latihan')], link: [t('Korelasi Pearson'), t('Kuatnya hubungan')] };
    function load() {
      const push = +slider.value;
      if (kind === 'two') { first = [...A]; second = A.map((v, i) => v + NOISE[i] + (push - 50) * .28); }
      if (kind === 'pair') { first = [...A]; second = A.map((v, i) => v + NOISE[i] * .8 + (push - 50) * .2); }
      if (kind === 'link') { first = [...HOURS]; second = HOURS.map((h, i) => 72 + (h - 4.75) * push / 100 * 4.4 + NOISE[i] * (1.9 - push / 80)); }
      second = second.map(v => Math.min(99, Math.max(41, v)));
    }
    const Y = v => 262 - (v - 40) / 60 * 232, back = y => Math.min(99, Math.max(41, 40 + (262 - y) / 232 * 60));
    function draw() {
      const result = window.RelV.stats[kind](first, second), [title, label] = TEXT[kind], sure = result.p < .05;
      $('.test-name').textContent = title; $('.slide span').textContent = label;
      let art = [40, 60, 80, 100].map(v => `<path class="grid" d="M44 ${Y(v)}H630"/><text x="34" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('');
      const X = kind === 'link' ? first.map(h => 60 + h * 58) : null, dot = (x, v, list, i) => `<circle cx="${x}" cy="${Y(v)}" r="9" class="${list}" data-list="${list}" data-i="${i}"/>`;
      if (kind === 'link') { const m = mean(first), s = second.reduce((sum, v, i) => sum + (first[i] - m) * v, 0) / first.reduce((sum, h) => sum + (h - m) ** 2, 0), at = h => Y(mean(second) + (h - m) * s); art += `<path class="trend" d="M${60 + 58 * .5} ${at(.5)}L${60 + 58 * 9.5} ${at(9.5)}"/>` + second.map((v, i) => dot(X[i], v, 'b', i)).join('') + `<text x="340" y="294" text-anchor="middle">${t('Jam belajar')}</text>`; }
      else { const names = kind === 'two' ? [t('Kelas A'), t('Kelas B')] : [t('Sebelum'), t('Sesudah')]; if (kind === 'pair') art += first.map((v, i) => `<path class="tie" d="M200 ${Y(v)}L480 ${Y(second[i])}"/>`).join('');
        [first, second].forEach((list, k) => { const c = k ? 480 : 200; art += `<path class="mean" d="M${c - 74} ${Y(mean(list))}h148"/>` + list.map((v, i) => dot(kind === 'pair' ? c : c - 54 + i * 12, v, k ? 'b' : 'a', i)).join('') + `<text x="${c}" y="294" text-anchor="middle">${names[k]}</text>`; }); }
      plot.innerHTML = art; plot.setAttribute('aria-label', `${title}. p = ${number(result.p, 3)}`);
      const odds = result.p < .001 ? t('kurang dari 1 dari 1.000 kali') : t('sekitar {n} dari 100 kali', { n: number(Math.max(result.p * 100, .1), result.p < .1 ? 1 : 0) });
      say((sure ? t('Ada petunjuk kuat.') : t('Belum cukup bukti.')) + ' ' + t('Kalau sebenarnya tidak ada apa-apa, data seperti ini muncul {n}.', { n: odds }));
      $('.plot').classList.toggle('sure', sure);
      $('.mini').innerHTML = [[kind === 'link' ? 'r' : t('Selisih'), number(result.size, kind === 'link' ? 2 : 1)], ['t', number(result.value, 2)], ['df', number(result.df, kind === 'two' ? 1 : 0)], ['p', result.p < .001 ? `< ${number(.001, 3)}` : number(result.p, 3)]].map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
    }
    all('[name=question]').forEach(input => input.addEventListener('change', () => { kind = input.value; load(); draw(); }));
    slider.addEventListener('input', () => { load(); draw(); });
    plot.addEventListener('pointerdown', event => { const dot = event.target.closest('circle'); if (dot) { held = dot.dataset; plot.setPointerCapture(event.pointerId); event.preventDefault(); } });
    plot.addEventListener('pointermove', event => { if (!held) return; const box = plot.getBoundingClientRect(); (held.list === 'a' ? first : second)[held.i] = back((event.clientY - box.top) / box.height * 300); draw(); });
    for (const type of ['pointerup', 'pointercancel']) plot.addEventListener(type, () => { held = null; });
    load(); draw();
  }

  function roster() {
    const people = ['Adi', 'Bagas', 'Candra', 'Danu', 'Eko', 'Fikri', 'Galih', 'Hendra'], jobs = [t('Dapur'), t('Kamar mandi'), t('Halaman')], away = new Set();
    const days = Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 5 + i).toLocaleDateString(locale, { weekday: 'short' }));
    $('.people div').innerHTML = people.map(name => `<button type="button" aria-pressed="false">${name}<b></b></button>`).join('');
    $('.roster thead').innerHTML = `<tr><td></td>${days.map(day => `<th scope="col">${day}</th>`).join('')}</tr>`;
    function deal() {
      const here = people.filter(name => !away.has(name)), count = Object.fromEntries(here.map(name => [name, 0])), plan = jobs.map(() => []);
      // Fewest turns first; nobody works twice on one day, and ties are settled by lot.
      days.forEach((_, day) => { const busy = new Set(); jobs.forEach((_, job) => { const free = here.filter(name => !busy.has(name)).sort((a, b) => count[a] - count[b] || Math.random() - .5), name = free[0]; if (!name) return; busy.add(name); count[name]++; plan[job][day] = name; }); });
      $('.roster tbody').innerHTML = jobs.map((job, i) => `<tr><th scope="row">${job}</th>${days.map((_, day) => `<td style="--d:${day * 3 + i}">${plan[i][day] || '-'}</td>`).join('')}</tr>`).join('');
      all('.people button').forEach((button, i) => { button.querySelector('b').textContent = away.has(people[i]) ? '' : count[people[i]]; });
      const turns = Object.values(count); say(here.length < 3 ? t('Terlalu sedikit orang untuk tiga tugas sehari.') : Math.min(...turns) === Math.max(...turns) ? t('Semua mendapat {n} giliran.', { n: turns[0] }) : t('Selisih giliran paling banyak {n}.', { n: Math.max(...turns) - Math.min(...turns) })); note(6);
    }
    all('.people button').forEach((button, i) => button.addEventListener('click', () => { away.has(people[i]) ? away.delete(people[i]) : away.add(people[i]); button.setAttribute('aria-pressed', away.has(people[i])); deal(); }));
    $('[data-do=deal]').addEventListener('click', deal); deal();
  }

  function network() {
    const floors = all('[data-floor]');
    const update = () => { const live = floors.filter(node => !node.classList.contains('cut')), total = live.reduce((sum, node) => sum + +node.dataset.points, 0), cut = floors.filter(node => node.classList.contains('cut')); $('.big-number b').textContent = `${total}/16`; say(cut.length ? t('Periksa kabel di lantai {n}.', { n: cut.map(node => node.dataset.floor).reverse().join(', ') }) : t('Semua lantai normal.')); $('.big-number').classList.toggle('bad', cut.length > 0); };
    floors.forEach(node => node.addEventListener('click', () => { const cut = node.classList.toggle('cut'); node.setAttribute('aria-pressed', cut); log(cut ? t('Lantai {n}: kabel terputus', { n: node.dataset.floor }) : t('Lantai {n}: tersambung lagi', { n: node.dataset.floor })); note(cut ? 0 : 7); update(); })); update();
  }

  function triage() {
    const boxes = all('[type=checkbox]'), others = [['K-12', 72], ['K-14', 61], ['H-25', 35], ['H-26', 20]], list = $('.queue');
    const rows = Object.fromEntries([...others, ['', 0]].map(([code]) => { const row = document.createElement('li'); list.append(row); return [code, row]; }));
    function update() {
      // Age and history only count together with a symptom, as in the prototype.
      const symptoms = boxes.slice(0, 6).filter(box => box.checked), extra = symptoms.length ? boxes.slice(6).filter(box => box.checked) : [], score = Math.min(100, [...symptoms, ...extra].reduce((sum, box) => sum + +box.value, 0));
      const kind = value => value >= 80 ? 'red' : value >= 60 ? 'yellow' : 'green', name = { red: t('Merah, darurat'), yellow: t('Kuning, mendesak'), green: t('Hijau, reguler') }[kind(score)];
      $('.score b').textContent = score; $('.score span').textContent = name; $('.triage').dataset.kind = kind(score); $('.score-bar i').style.transform = `scaleX(${score / 100})`;
      const before = new Map(Object.values(rows).map(row => [row, row.getBoundingClientRect().top])), order = [...others, ['', score]].sort((a, b) => b[1] - a[1]);
      order.forEach(([code, value]) => { const row = rows[code]; row.className = kind(value) + (code ? '' : ' me'); row.innerHTML = `<b>${code || t('Pasien ini')}</b><span>${value}</span>`; list.append(row); });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) before.forEach((top, row) => { const move = top - row.getBoundingClientRect().top; if (move) row.animate([{ transform: `translateY(${move}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
      say(t('Urutan ke-{n}. Perawat tetap memeriksa dan memutuskan.', { n: order.findIndex(([code]) => !code) + 1 }));
    }
    boxes.forEach(box => box.addEventListener('change', update)); update();
  }

  function chain() {
    const blocks = all('.chain li'), inputs = blocks.map(block => block.querySelector('input')), original = inputs.map(input => input.value), labels = blocks.map(block => block.querySelector('label').firstChild.textContent.trim()); let sealed = null, turn = 0;
    const print = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).slice(0, 4), byte => byte.toString(16).padStart(2, '0')).join('');
    async function update() {
      const mine = ++turn, now = []; for (let i = 0; i < blocks.length; i++) now.push(await print(`${i}|${labels[i]}|${inputs[i].value}|${sealed ? sealed[i - 1] || '0' : now[i - 1] || '0'}`)); if (mine !== turn) return; sealed ||= now;
      let broken = -1; blocks.forEach((block, i) => { const [own, link] = block.querySelectorAll('code'), changed = now[i] !== sealed[i]; own.textContent = now[i]; link.textContent = i ? sealed[i - 1] : '00000000'; block.classList.toggle('changed', changed); block.classList.toggle('loose', i > 0 && now[i - 1] !== sealed[i - 1]); if (changed && broken < 0) broken = i; });
      root.classList.toggle('rejected', broken >= 0); $('[data-do=restore]').hidden = broken < 0;
      say(broken < 0 ? t('Ketiga validator menyimpan catatan yang sama.') : t('Blok {n} tidak cocok dengan salinan tiga validator. Perubahannya ditolak.', { n: broken + 1 })); if (broken >= 0) note(0);
    }
    inputs.forEach(input => input.addEventListener('input', update)); $('[data-do=restore]').addEventListener('click', () => { inputs.forEach((input, i) => { input.value = original[i]; }); update(); inputs[0].focus(); [5, 7, 9].forEach((step, i) => setTimeout(note, i * 90, step)); }); update();
  }

  function poster() {
    const card = $('.poster'), title = $('input'), press = (list, node) => list.forEach(item => item.setAttribute('aria-pressed', item === node)), layouts = all('[data-layout].button'), colours = all('[data-colours]');
    const write = () => { card.querySelector('strong').textContent = title.value || ' '; }; const paint = node => node.dataset.colours.split(',').forEach((value, i) => card.style.setProperty(['--a', '--b', '--c'][i], value));
    title.addEventListener('input', write); layouts.forEach(node => node.addEventListener('click', () => { press(layouts, node); card.dataset.layout = node.dataset.layout; note(4 + +node.dataset.layout); })); colours.forEach((node, i) => node.addEventListener('click', () => { press(colours, node); paint(node); note(5 + i); })); write(); paint(colours[0]);
  }
  function letter() { const input = $('textarea'), write = () => { $('blockquote').textContent = input.value; }; input.addEventListener('input', write); write(); }
  function result() {
    $('form').addEventListener('submit', event => { event.preventDefault(); const data = new FormData(event.target), ok = data.get('number').padStart(3, '0') === '024' && data.get('birth') === '2008-08-17'; event.target.classList.toggle('passed', ok); say(ok ? t('Selamat, peserta 024 dinyatakan lolos. Hanya hasil ini yang ditampilkan.') : t('Data tidak cocok. Periksa lagi nomor dan tanggal lahirnya.')); [ok ? 5 : 0, ok ? 9 : 0].forEach((step, i) => setTimeout(note, i * 100, step)); });
  }
  ({ 'the-road-to-airlangga': player, 'lilin-jelantah': player, 'film-genre': player, resnaps: attendance, ujiinaja: statistics, mybtika: roster, 'monitor-wifi-btika': network, rujukcepat: triage, 'blockchain-anggaran': chain, 'design-system-btika': poster, laksamanago: letter, 'seleksi-osis': result })[root.dataset.demo]();
})();
