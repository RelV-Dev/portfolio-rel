// SEPS readings. A connected device always wins; otherwise a model of one day runs, and it is always labelled as a simulation.
(() => {
  'use strict';
  const RelV = window.RelV, { t, locale } = RelV, pill = document.querySelector('[data-live=pill]'), panel = document.querySelector('[data-live=panel]');
  if (!pill && !panel) return;
  const number = (value, digits) => Number(value).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const FRESH = 120, WATTS = 5; // seconds before a reading counts as old; power that makes the sun shine fully
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // The model: 4 panels of 1 Wp and a 20,000 mAh pack (72 Wh), as in the prototype. The same day gives every visitor the same weather.
  const PEAK = 3.4, PACK = 72, STANDBY = .17, START = 64, STEP = 5; // W after losses, Wh, W, % at midnight, minutes
  const today = new Date(), seed = today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate();
  const random = n => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const noise = x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return random(i) * (1 - s) + random(i + 1) * s; };
  const light = hour => Math.max(0, Math.sin(Math.PI * (hour - 5.3) / 12.4)) ** 1.15;
  const harvest = hour => PEAK * light(hour) * (.42 + .58 * Math.min(1, noise(hour * 1.6) * .8 + noise(hour * 6 + 90) * .5));
  const plugged = hour => hour >= 19 && hour < 20; // a phone charges in the evening
  const curve = Array.from({ length: 1440 / STEP + 1 }, (_, i) => harvest(i * STEP / 60));
  const spare = curve.slice(1).reduce((sum, watts) => sum + (watts - STANDBY) * STEP / 60, 0); // the phone takes what the day left over
  const phone = Math.max(0, spare), levels = [START];
  for (let i = 1; i < curve.length; i++) levels[i] = levels[i - 1] + (curve[i] - STANDBY - (plugged((i - .5) * STEP / 60) ? phone : 0)) * STEP / 60 / PACK * 100;
  function model(hour) {
    const at = hour * 60 / STEP, i = Math.min(levels.length - 2, Math.floor(at)), battery = levels[i] + (levels[i + 1] - levels[i]) * (at - i);
    const watts = harvest(hour) * (.97 + .06 * noise(hour * 900)), net = watts - STANDBY - (plugged(hour) ? phone : 0);
    return { watts, battery, temperature: 27 + 3 * light(hour - 1) + 9 * light(hour - .4) + noise(hour * 60) * .4, volts: 3.42 + battery / 100 * .72 + net * .012 };
  }

  let real = null, chosen = null, preview = null, timer = 0;
  const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
  const hourText = hour => new Date(2026, 0, 1, Math.floor(hour), Math.floor(hour * 60 % 60)).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const ago = seconds => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-Math.round(seconds), 'second');
  function shine(power) {
    if (RelV.power != null && Math.abs(RelV.power - power) < .02) return;
    RelV.power = power; document.dispatchEvent(new Event('relv:sky'));
  }
  function write({ watts, battery, temperature, volts }) {
    RelV.seps = { watts, battery: battery ?? 0, temperature, volts };
    const values = { power: `${number(watts, watts < 1 ? 2 : 1)} W`, battery: battery == null ? '-' : `${number(battery, 0)}%`, temperature: `${number(temperature, 1)} °C`, voltage: `${number(volts, 2)} V` };
    for (const node of panel.querySelectorAll('[data-value]')) node.textContent = values[node.dataset.value];
    panel.style.setProperty('--level', `${battery ?? 0}%`);
  }
  function draw() {
    if (pill) pill.hidden = false;
    if (panel) panel.classList.toggle('simulated', !real);
    if (real) {
      const watts = real.power_mw / 1000;
      shine(Math.min(1, Math.max(0, watts / WATTS)));
      if (pill) pill.querySelector('span').textContent = t('SEPS menyala, {n} W', { n: number(watts, 1) });
      if (panel) {
        write({ watts, battery: real.battery_pct, temperature: real.temperature_c, volts: real.voltage_v });
        panel.querySelector('.live-state span').textContent = t('Alat sedang tersambung, diperbarui {n}', { n: ago(real.age_seconds) });
      }
      return;
    }
    const hour = chosen ?? preview ?? clock(), now = model(hour);
    shine(Math.min(1, now.watts / PEAK));
    if (pill) pill.querySelector('span').textContent = now.watts > .05 ? t('Simulasi SEPS, {n} W', { n: number(now.watts, 1) }) : t('Simulasi SEPS, baterai {n}%', { n: number(now.battery, 0) });
    if (!panel) return;
    write(now);
    panel.querySelector('.live-state span').textContent = t('Simulasi, bukan data dari alat. Modelnya memakai 4 panel 1 Wp dan baterai 20.000 mAh.');
    const story = hour < 5.3 || hour >= 20 ? t('Panel beristirahat, baterai menjaga alat tetap menyala.') : plugged(hour) ? t('Ponsel sedang mengisi daya dari baterai.') : hour >= 17.7 ? t('Matahari terbenam, energi hari ini sudah tersimpan.') : t('Panel sedang mengisi baterai.');
    panel.querySelector('.day-now b').textContent = hourText(hour); panel.querySelector('.day-now span').textContent = story;
    const slider = panel.querySelector('input'), x = hour / 24 * 100;
    if (chosen == null) slider.value = Math.round(hour * 60);
    slider.setAttribute('aria-valuetext', `${hourText(hour)}, ${number(now.watts, 1)} W, ${number(now.battery, 0)}%`);
    panel.querySelector('.day').style.setProperty('--x', `${x}%`);
    panel.querySelector('.day').style.setProperty('--y', `${100 - Math.min(1, now.watts / PEAK) * 88}%`);
    panel.querySelector('.day button').hidden = chosen == null;
  }
  if (panel) {
    const points = curve.map((watts, i) => `${(i / (curve.length - 1) * 1000).toFixed(1)} ${(200 - watts / PEAK * 176).toFixed(1)}`).join('L');
    for (const path of panel.querySelectorAll('.day .area')) path.setAttribute('d', `M0 200L${points}L1000 200Z`);
    panel.querySelector('.day .line').setAttribute('d', `M${points}`);
    panel.querySelector('input').addEventListener('input', event => { chosen = Math.min(23.99, event.target.value / 60); draw(); });
    panel.querySelector('.day button').addEventListener('click', () => { chosen = null; draw(); panel.querySelector('input').focus(); });
  }
  // On the home page the simulated hour follows the sky button.
  document.addEventListener('relv:sky', () => { const hour = RelV.skyHour ?? null; if (hour !== preview) { preview = hour; draw(); } });

  function beat() { clearInterval(timer); timer = document.hidden ? 0 : setInterval(() => { if (!real && !RelV.paused) draw(); }, reduced.matches ? 30000 : 2000); }
  async function load() {
    try {
      const response = await fetch('/api/seps.php', { signal: AbortSignal.timeout(8000) }), data = await response.json();
      real = response.ok && data.reading?.age_seconds <= FRESH ? data.reading : null;
    } catch { real = null; }
    draw();
    if (real) setTimeout(() => { if (!document.hidden) load(); }, 15000);
  }
  document.addEventListener('visibilitychange', () => { beat(); if (!document.hidden) { if (real) load(); else draw(); } });
  draw(); beat();
  const start = () => (window.requestIdleCallback || setTimeout)(load, { timeout: 3000 });
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
