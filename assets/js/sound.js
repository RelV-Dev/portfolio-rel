// Sound, synthesised in the browser: no audio files. Off until the visitor turns it on.
(() => {
  'use strict';
  const RelV = window.RelV, toggle = document.getElementById('soundToggle');
  // D major pentatonic: any two notes sound well together, whatever order the planets pass in.
  const SCALE = [146.83, 164.81, 185, 220, 246.94];
  const pitch = step => SCALE[((step % 5) + 5) % 5] * 2 ** Math.floor(step / 5);
  const CHORDS = { home: [73.42, 110, 164.81, 220], featured: [61.74, 92.5, 146.83, 220], achievements: [98, 146.83, 185, 246.94], education: [82.41, 123.47, 164.81, 220], skills: [61.74, 92.5, 146.83, 185], github: [73.42, 110, 146.83, 246.94], contact: [73.42, 110, 185, 293.66] };
  let context = null, master, wet, padGain, voices = [], enabled = false, lastHover = 0;

  function build() {
    if (context) return;
    context = new (window.AudioContext || window.webkitAudioContext)();
    master = context.createGain(); master.gain.value = 0;
    const limiter = context.createDynamicsCompressor(); master.connect(limiter).connect(context.destination);
    // Generated room: decaying noise, darker towards the end.
    const seconds = 2.8, impulse = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel); let smooth = 0;
      for (let i = 0; i < data.length; i++) { const fade = 1 - i / data.length; smooth += (Math.random() * 2 - 1 - smooth) * (.15 + fade * .5); data[i] = smooth * fade ** 2.6; }
    }
    const room = context.createConvolver(); room.buffer = impulse; wet = context.createGain(); wet.gain.value = .9; wet.connect(room).connect(master);
    // Warm pad that follows the section being read.
    padGain = context.createGain(); padGain.gain.value = 0;
    const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = .4;
    const drift = context.createOscillator(), depth = context.createGain(); drift.frequency.value = .06; depth.gain.value = 170; drift.connect(depth).connect(filter.frequency); drift.start();
    padGain.connect(filter); filter.connect(master); filter.connect(wet);
    voices = CHORDS.home.map((frequency, i) => [-4, 5].map(cents => {
      const osc = context.createOscillator(), gain = context.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine'; osc.frequency.value = frequency; osc.detune.value = cents * (i + 1) * .6; gain.gain.value = .25 / (i + 1);
      osc.connect(gain).connect(padGain); osc.start(); return osc;
    }));
  }
  function level(value, seconds = .6) {
    const now = context.currentTime; master.gain.cancelScheduledValues(now); master.gain.setTargetAtTime(value, now, seconds / 3);
  }
  // Bell: one sine bending another, with the shimmer fading before the note does.
  function strike(frequency, { gain = .12, pan = 0, decay = 1.6, delay = 0, bright = 1.6 } = {}) {
    if (!context) return;
    const now = context.currentTime + delay, body = context.createOscillator(), bend = context.createOscillator(), amount = context.createGain(), out = context.createGain(), side = context.createStereoPanner();
    body.frequency.value = frequency; bend.frequency.value = frequency * 2.004;
    amount.gain.setValueAtTime(frequency * bright, now); amount.gain.exponentialRampToValueAtTime(1, now + decay * .4);
    out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(gain, now + .006); out.gain.exponentialRampToValueAtTime(.0001, now + decay);
    side.pan.value = pan; bend.connect(amount).connect(body.frequency); body.connect(out).connect(side); side.connect(master); side.connect(wet);
    body.start(now); bend.start(now); body.stop(now + decay); bend.stop(now + decay);
  }
  // Air: filtered noise that rises or falls.
  function sweep(from, to, seconds, gain) {
    const now = context.currentTime, source = context.createBufferSource(), filter = context.createBiquadFilter(), out = context.createGain();
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    source.buffer = buffer; filter.type = 'bandpass'; filter.Q.value = 1.4; filter.frequency.setValueAtTime(from, now); filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
    out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(gain, now + seconds * .4); out.gain.linearRampToValueAtTime(0, now + seconds);
    source.connect(filter).connect(out); out.connect(master); out.connect(wet); source.start(now);
  }

  const sound = RelV.sound = {
    get on() { return enabled; },
    note(step, options) { if (enabled) strike(pitch(step + 7), options); },
    // Visitors may play their GitHub year with the page otherwise silent.
    async borrow() { build(); await context.resume(); level(.8, .2); },
    release() { if (context && !enabled) level(0, 2.4); },
    play(step, options) { strike(pitch(step), options); },
    whoosh(up = true) { if (enabled) sweep(up ? 260 : 1500, up ? 1500 : 260, .7, .035); }
  };
  // Rain: soft noise, only while the weather in the hero is wet.
  let shower = null;
  sound.rain = amount => {
    if (!context || !enabled) amount = 0;
    if (!shower && !amount) return;
    if (!shower) {
      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate), data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource(), low = context.createBiquadFilter(), high = context.createBiquadFilter(); shower = context.createGain(); shower.gain.value = 0;
      source.buffer = buffer; source.loop = true; low.type = 'lowpass'; low.frequency.value = 3400; high.type = 'highpass'; high.frequency.value = 500; source.connect(low).connect(high).connect(shower).connect(master); source.start();
    }
    shower.gain.setTargetAtTime(amount * .035, context.currentTime, .9);
  };
  async function set(value, greet) {
    enabled = value;
    toggle.setAttribute('aria-pressed', String(value)); toggle.classList.toggle('on', value);
    toggle.setAttribute('aria-label', RelV.t(value ? 'Matikan suara' : 'Nyalakan suara'));
    try { localStorage.setItem('sound', value ? '1' : '0'); } catch { /* Storage may be disabled. */ }
    if (!value) { if (context) level(0, .5); document.dispatchEvent(new Event('relv:sound')); return; }
    build(); await context.resume(); level(.8); padGain.gain.setTargetAtTime(.075, context.currentTime, 1.2); document.dispatchEvent(new Event('relv:sound'));
    if (greet) [0, 2, 3, 5, 7].forEach((step, i) => strike(pitch(step + 5), { gain: .1, delay: i * .085, pan: i * .2 - .4 }));
  }
  toggle.addEventListener('click', () => set(!enabled, true));
  // Browsers only allow sound after a gesture, so a saved choice waits for the first one.
  let saved = false;
  try { saved = localStorage.getItem('sound') === '1'; } catch { /* Storage may be disabled. */ }
  if (saved) {
    const wake = event => { removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); if (!event.target.closest?.('#soundToggle')) set(true, false); };
    addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  }
  document.addEventListener('visibilitychange', () => { if (context) document.hidden ? context.suspend() : enabled && context.resume(); });

  // Interface sounds
  const TARGETS = 'a, button, .journey-card, .tech-item, .project-list li';
  document.addEventListener('pointerover', event => {
    if (!enabled || event.pointerType !== 'mouse') return;
    const target = event.target.closest(TARGETS), now = performance.now();
    if (!target || target.contains(event.relatedTarget) || target.matches('.planet') || now - lastHover < 60) return;
    lastHover = now;
    const siblings = target.matches('.tech-item, .project-list li') ? [...target.parentElement.children].indexOf(target) : 4;
    strike(pitch(10 + siblings % 8), { gain: .022, decay: .35, bright: .5, pan: (event.clientX / innerWidth - .5) * .8 });
  });
  document.addEventListener('click', event => {
    if (!enabled || !event.target.closest('a, button, .journey-card') || event.target.closest('#soundToggle, .planet')) return;
    strike(pitch(5), { gain: .07, decay: .5, bright: .8 }); strike(pitch(8), { gain: .05, decay: .8, bright: .8, delay: .07 });
    if (event.target.closest('a[href^="#"]')) sound.whoosh();
  });
  const sections = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting || !context) return;
    CHORDS[target.id].forEach((frequency, i) => voices[i].forEach(osc => osc.frequency.setTargetAtTime(frequency, context.currentTime, 1.1)));
  }), { rootMargin: '-48% 0px -48% 0px' });
  Object.keys(CHORDS).forEach(id => { const node = document.getElementById(id); if (node) sections.observe(node); });
})();
