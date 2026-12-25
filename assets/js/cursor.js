// Pointer light: a ring that snaps to controls, a flare trail, and a glow that reveals
// the star grid behind the page. Mouse only; the normal cursor always stays visible.
(() => {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const RelV = window.RelV, GRID = 44;
  const add = (tag, className) => { const node = document.createElement(tag); node.className = className; node.setAttribute('aria-hidden', 'true'); document.body.append(node); return node; };
  const glow = add('div', 'cursor-glow'), stars = document.createElement('i'); glow.append(stars);
  const canvas = add('canvas', 'cursor-trail'), pen = canvas.getContext('2d');
  const ring = add('div', 'cursor-ring'), word = document.createElement('span'); ring.append(word);

  const mouse = { x: innerWidth / 2, y: innerHeight / 2 }, at = { x: mouse.x, y: mouse.y, w: 34, h: 34, r: 17 }, light = { x: mouse.x, y: mouse.y };
  let trail = [], sparks = [], frame = 0, last = 0, shown = false, snap = null, mode = '', dark = false, ratio = 1;
  function resize() {
    ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
  }
  resize(); addEventListener('resize', resize);

  // What is under the pointer decides the ring's shape and colour.
  const CONTROLS = 'a, button, .tech-item, .filter-btn', CARDS = '.journey-card, .project-image, .gallery-card, .testimonial-card';
  function read(target) {
    if (!(target instanceof Element)) return;
    const control = target.closest(CONTROLS), box = control?.getBoundingClientRect();
    snap = control && !control.matches('.planet, .skip-link') && box.width < 330 && box.height < 130 ? control : null;
    mode = target.closest('input, textarea') ? 'hide' : target.closest('#github-3d-canvas canvas') ? 'drag' : target.closest('.planet') ? 'big' : snap ? 'snap' : target.closest(CARDS) ? 'big' : '';
    const surface = target.closest('.primary, .project, .ribbon, .skill-category, .chat-toggle, .filter-btn.active, .toast');
    dark = !!surface && (surface.matches('.seps, .ujiinaja, .mybtika, .ribbon, .primary, .chat-toggle, .active, .toast') || surface.matches('.skill-category:nth-child(2)'));
    ring.classList.toggle('dark', dark); ring.dataset.mode = mode; word.textContent = mode === 'drag' ? 'Seret' : '';
  }
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const speed = Math.hypot(event.clientX - mouse.x, event.clientY - mouse.y);
    mouse.x = event.clientX; mouse.y = event.clientY;
    if (!shown) { shown = true; Object.assign(at, mouse); Object.assign(light, mouse); document.documentElement.classList.add('has-pointer'); }
    if (RelV.paused) return;
    read(event.target);
    const now = performance.now();
    trail.push({ ...mouse, time: now, dark });
    if (speed > 14 && sparks.length < 70) for (let i = 0; i < Math.min(3, speed / 18); i++) sparks.push({ x: mouse.x, y: mouse.y, vx: (Math.random() - .5) * 70, vy: (Math.random() - .7) * 80, life: 1, size: .8 + Math.random() * 1.9, dark });
    tilt(event); wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { shown = false; document.documentElement.classList.remove('has-pointer'); release(); });
  addEventListener('scroll', () => { if (shown && snap) { snap = null; ring.dataset.mode = mode = ''; wake(); } }, { passive: true });
  addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || RelV.paused) return;
    // A press flares like a small sunburst.
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; sparks.push({ x: event.clientX, y: event.clientY, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 1, size: 1.8, ray: true, dark }); }
    ring.classList.add('down'); setTimeout(() => ring.classList.remove('down'), 160); wake();
  });

  // Images lean towards the pointer.
  let leaning = null;
  function release() { leaning?.style.setProperty('--rx', 0); leaning?.style.setProperty('--ry', 0); leaning = null; }
  function tilt(event) {
    const card = event.target.closest?.('.project-image, .gallery-image, .testimonial-card');
    if (card !== leaning) { release(); leaning = card; }
    if (!card) return;
    const box = card.getBoundingClientRect(), x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
    card.style.setProperty('--rx', ((.5 - y) * 9).toFixed(2)); card.style.setProperty('--ry', ((x - .5) * 11).toFixed(2));
    card.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  }

  function wake() { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }
  function tick(now) {
    frame = 0;
    const dt = last ? Math.min(.04, (now - last) / 1000) : 1 / 60; last = now;
    // Ring: springs to the pointer, or wraps the control it is over.
    const goal = { x: mouse.x, y: mouse.y, w: 34, h: 34, r: 17 };
    if (mode === 'snap' && snap?.isConnected) {
      const box = snap.getBoundingClientRect(), pull = .12;
      goal.w = box.width + 12; goal.h = box.height + 12; goal.r = Math.min(goal.h / 2, (parseFloat(getComputedStyle(snap).borderTopLeftRadius) || 4) + 6);
      goal.x = box.left + box.width / 2 + (mouse.x - box.left - box.width / 2) * pull; goal.y = box.top + box.height / 2 + (mouse.y - box.top - box.height / 2) * pull;
    } else if (mode === 'big' || mode === 'drag') { goal.w = goal.h = 72; goal.r = 36; }
    const ease = 1 - Math.exp(-dt * 16); let moving = 0;
    for (const key in goal) { const step = (goal[key] - at[key]) * ease; at[key] += step; moving += Math.abs(step); }
    ring.style.transform = `translate3d(${at.x - at.w / 2}px,${at.y - at.h / 2}px,0)`; ring.style.width = at.w + 'px'; ring.style.height = at.h + 'px'; ring.style.borderRadius = at.r + 'px';
    // Glow: the light moves while the star grid stays still.
    const slow = 1 - Math.exp(-dt * 7); light.x += (mouse.x - light.x) * slow; light.y += (mouse.y - light.y) * slow; moving += Math.abs(mouse.x - light.x) + Math.abs(mouse.y - light.y);
    const gx = light.x - 320, gy = light.y - 320, wrap = value => ((value % GRID) + GRID) % GRID;
    glow.style.transform = `translate3d(${gx}px,${gy}px,0)`; stars.style.transform = `translate3d(${-wrap(gx)}px,${-wrap(gy)}px,0)`;

    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, innerWidth, innerHeight);
    trail = trail.filter(point => now - point.time < 380);
    // Flare: midpoints of a quadratic curve keep fast movements round.
    for (let i = 1; i < trail.length - 1; i++) {
      const a = trail[i - 1], b = trail[i], c = trail[i + 1], life = 1 - (now - b.time) / 380, along = i / trail.length;
      pen.strokeStyle = b.dark ? `rgba(138,28,44,${life * .7})` : `rgba(255,${150 + 60 * along | 0},${40 * along | 0},${life * .75})`;
      pen.lineWidth = Math.max(.4, life * along * 9);
      pen.beginPath(); pen.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); pen.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); pen.stroke();
    }
    sparks = sparks.filter(spark => (spark.life -= dt * (spark.ray ? 2.6 : 1.5)) > 0);
    for (const spark of sparks) {
      const px = spark.x, py = spark.y; spark.x += spark.vx * dt; spark.y += spark.vy * dt;
      if (spark.ray) { spark.vx *= .93; spark.vy *= .93; }
      pen.strokeStyle = pen.fillStyle = spark.dark ? `rgba(138,28,44,${spark.life})` : `rgba(255,201,61,${spark.life})`;
      if (spark.ray) { pen.lineWidth = spark.size * spark.life + .4; pen.beginPath(); pen.moveTo(px - spark.vx * .03, py - spark.vy * .03); pen.lineTo(spark.x, spark.y); pen.stroke(); }
      else { pen.beginPath(); pen.arc(spark.x, spark.y, spark.size * spark.life, 0, 6.3); pen.fill(); }
    }
    if (!RelV.paused && (moving > .3 || trail.length || sparks.length)) frame = requestAnimationFrame(tick);
  }
  document.addEventListener('relv:motion', () => { document.documentElement.classList.toggle('pointer-off', RelV.paused); wake(); });
})();
