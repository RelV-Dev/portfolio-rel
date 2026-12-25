// Rain in Surabaya falls behind the portrait too. The chip shows the weather and can start or stop the rain.
(() => {
  'use strict';
  const RelV = window.RelV, { t, icon } = RelV, chip = document.getElementById('weatherChip'), host = document.querySelector('.hero-portrait'), panel = host.querySelector('.panel');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isRain = code => code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95;
  const heavy = code => ({ 51: .3, 53: .4, 55: .5, 61: .5, 63: .75, 80: .6, 81: .8 }[code] || 1);
  let report = null, raining = false, strength = 0, amount = 0, frame = 0, last = 0, visible = false, drops = [], splashes = [], canvas, ink, width = 0, height = 0, ratio = 1;
  function label() {
    const { code, cloud, temperature } = report, words = isRain(code) ? (code >= 95 ? 'Badai petir' : code < 60 ? 'Gerimis' : 'Hujan') : code === 45 || code === 48 ? 'Berkabut' : cloud > 65 ? 'Berawan' : 'Cerah';
    chip.innerHTML = `${icon(isRain(code) ? 'cloud-rain' : cloud > 65 || code === 45 || code === 48 ? 'cloud' : 'sun')} <span>Surabaya ${temperature}°C, ${t(words).toLowerCase()}</span>`;
    chip.setAttribute('aria-pressed', raining); chip.title = raining ? t('Hentikan hujannya') : t('Turunkan hujan'); chip.setAttribute('aria-label', `${chip.textContent.trim()}. ${chip.title}`);
  }
  function setup() {
    canvas = document.createElement('canvas'); canvas.className = 'rain'; panel.append(canvas); ink = canvas.getContext('2d');
    new ResizeObserver(() => { ratio = Math.min(devicePixelRatio || 1, 1.5); width = panel.clientWidth; height = panel.clientHeight; canvas.width = width * ratio; canvas.height = height * ratio; }).observe(panel);
    drops = Array.from({ length: 150 }, (_, i) => ({ x: Math.random() * 1.3 - .15, y: Math.random(), z: .35 + Math.random() * .65, on: i / 150 }));
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(host);
  }
  function tick(now) {
    frame = 0; const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || .016)); last = now;
    amount += ((raining ? strength : 0) - amount) * (1 - Math.exp(-dt * 1.6)); RelV.rain = amount;
    ink.setTransform(ratio, 0, 0, ratio, 0, 0); ink.clearRect(0, 0, width, height); ink.fillStyle = `rgba(24,14,18,${(amount * .42).toFixed(3)})`; ink.fillRect(0, 0, width, height); ink.lineCap = 'round';
    for (const drop of drops) {
      if (drop.on > amount) continue;
      const fall = (1.1 + drop.z * 1.5) * dt; drop.y += fall; drop.x -= fall * .16;
      if (drop.y > 1.02) { if (drop.z > .7) splashes.push({ x: drop.x * width, age: 0 }); drop.y = -.1 - Math.random() * .25; drop.x = Math.random() * 1.3 - .05; }
      const x = drop.x * width, y = drop.y * height, long = 12 + drop.z * 26; ink.strokeStyle = `rgba(250,232,205,${(drop.z * .5).toFixed(2)})`; ink.lineWidth = .6 + drop.z * 1.2; ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x + long * .16, y - long); ink.stroke();
    }
    splashes = splashes.filter(splash => (splash.age += dt * 3.4) < 1); ink.lineWidth = 1.2;
    for (const { x, age } of splashes) { ink.strokeStyle = `rgba(250,232,205,${((1 - age) * .6).toFixed(2)})`; ink.beginPath(); ink.ellipse(x, height - 7, age * 13, age * 3.6, 0, 0, 7); ink.stroke(); }
    if (visible && !document.hidden && !RelV.paused && (raining || amount > .01)) frame = requestAnimationFrame(tick);
  }
  function wake() { if (canvas && visible && !frame && !RelV.paused && (raining || amount > .01)) { last = performance.now(); frame = requestAnimationFrame(tick); } RelV.sound?.rain?.(raining && visible ? strength : 0); }
  function rain(value) { raining = value && !reduced; if (raining && !canvas) setup(); label(); wake(); }
  async function start() {
    try {
      const response = await fetch('/api/weather.php'); report = (await response.json()).weather; if (!response.ok || !report) return;
      strength = isRain(report.code) ? heavy(report.code) : .7; chip.hidden = false; chip.disabled = reduced; rain(isRain(report.code));
    } catch { /* Without a report the sky simply stays dry. */ }
  }
  chip.addEventListener('click', () => rain(!raining));
  for (const type of ['relv:motion', 'visibilitychange', 'relv:sound']) document.addEventListener(type, wake);
  new IntersectionObserver((entries, observer) => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); (window.requestIdleCallback || setTimeout)(start, { timeout: 2500 }); } }).observe(host);
})();
