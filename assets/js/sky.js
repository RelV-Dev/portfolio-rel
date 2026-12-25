// The sky behind the portrait follows the visitor's clock. The button previews other hours.
(() => {
  'use strict';
  const RelV = window.RelV, { $, t, icon } = RelV, button = $('skyToggle');
  const PHASES = ['pagi', 'siang', 'senja', 'malam'];
  const LOOK = { pagi: ['sunrise', 'Pagi'], siang: ['sun', 'Siang'], senja: ['sunset', 'Senja'], malam: ['moon', 'Malam'] };
  const phaseAt = hour => hour < 5 || hour >= 19 ? 'malam' : hour < 10 ? 'pagi' : hour < 15 ? 'siang' : 'senja';
  const HOURS = { pagi: 8, siang: 12, senja: 16.5, malam: 21 };
  let chosen = null;
  function show(phase) {
    RelV.sky = phase; RelV.skyHour = chosen ? HOURS[chosen] : null; document.documentElement.dataset.sky = phase;
    const [name, label] = LOOK[phase];
    button.innerHTML = `${icon(name)} <span>${t(label)}</span>`;
    button.title = t('Langit mengikuti jam perangkatmu. Tekan untuk melihat waktu lain.');
    button.setAttribute('aria-label', `${t(label)}. ${button.title}`);
    document.dispatchEvent(new Event('relv:sky'));
  }
  button.hidden = false;
  button.addEventListener('click', () => { chosen = PHASES[(PHASES.indexOf(RelV.sky) + 1) % 4]; show(chosen); });
  const follow = () => { const phase = phaseAt(new Date().getHours()); if (!chosen && phase !== RelV.sky) show(phase); };
  follow(); setInterval(follow, 60000);
})();
