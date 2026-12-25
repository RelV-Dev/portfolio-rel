// Reveals, scroll-linked movement and the pause control. Styles are in motion.css.
(() => {
  'use strict';
  const root = document.documentElement, toggle = document.getElementById('motionToggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const clamp = value => Math.min(1, Math.max(0, value));

  // Pause control, remembered between visits.
  let paused = false;
  try { paused = localStorage.getItem('motionPaused') === '1'; } catch { /* Storage may be disabled. */ }
  function setPaused(value) {
    paused = window.RelV.paused = value;
    root.classList.toggle('motion-paused', paused);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.title = window.RelV.t(paused ? 'Lanjutkan animasi' : 'Jeda animasi');
      toggle.innerHTML = window.RelV.icon(paused ? 'play' : 'pause');
    }
    document.dispatchEvent(new Event('relv:motion'));
  }
  toggle?.addEventListener('click', () => {
    setPaused(!paused);
    try { localStorage.setItem('motionPaused', paused ? '1' : '0'); } catch { /* Storage may be disabled. */ }
  });
  // Wait for the opening animation before honouring a stored pause.
  if (paused) setTimeout(() => setPaused(true), 1800);

  // Loops only run while their section is visible.
  const loops = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('live', entry.isIntersecting)), { rootMargin: '80px' });
  all('[data-loop]').forEach(node => loops.observe(node));

  if (reduced.matches) { all('.journey-card').forEach(node => node.classList.add('lit')); return; }

  // Reveals
  const kinds = {
    head: '.case h2, .summary-page h2, .section-head h2, .achievements-side h2, .list-title, .guestbook-head h2, .contact h2',
    row: '.project-list li, .achievement-list li, .brief-awards li, .ticks li, .lead-list li, .skill-lines > div',
    right: '.journey-card',
    tile: '.tech-item, .tally div, .flow li, .figures > div, .swatches li',
    block: '.case-problem p, .steps li, .shots figure, .work-card, .brief-works li, .bars, .case-lesson p, .section-head p, .skill-category, .github-card-container, .gallery-nav, .contact p, .contact .actions',
    cup: '.cup'
  };
  const seen = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    target.classList.add('seen');
    if (target.closest('.tally')) count(target.querySelector('[data-count]'));
    // Hand transitions back to hover styles once the entrance is over.
    setTimeout(() => target.removeAttribute('data-in'), 1700);
  }), { rootMargin: '99999px 0px -8% 0px' }); // Anything already scrolled past counts, so a fast jump leaves no gaps.
  // Measure everything first, then write, so the browser lays the page out once.
  const waiting = Object.entries(kinds).flatMap(([kind, selector]) => all(selector).map(node => ({ kind, node, below: node.getBoundingClientRect().top >= innerHeight }))).filter(item => item.below);
  for (const { kind, node } of waiting) {
    const order = kind === 'tile' || kind === 'right' || node.matches('.shots figure, .work-card, .brief-works li') ? [...node.parentElement.children].indexOf(node) : 0;
    node.dataset.in = kind;
    node.style.setProperty('--d', Math.min(order, 9));
    seen.observe(node);
  }
  root.classList.add('motion');

  function count(node) {
    const total = Number(node.textContent), start = performance.now();
    const step = now => {
      const progress = clamp((now - start) / 900);
      node.textContent = Math.round(total * progress);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Scroll-linked values. All reads happen before any write.
  const tracks = all('[data-track]'), panels = all('.project'), stops = all('.journey-card'), sunPath = document.querySelector('.sun-path');
  const stacked = matchMedia('(min-width: 1000px) and (min-height: 760px)');
  let queued = false;
  function update() {
    queued = false;
    const height = innerHeight;
    const boxes = tracks.map(node => node.getBoundingClientRect());
    const tops = stacked.matches ? panels.map(node => node.getBoundingClientRect()) : [];
    const lit = stops.map(node => node.getBoundingClientRect().top < height * .62);
    const page = scrollY / Math.max(1, root.scrollHeight - height);
    sunPath.style.setProperty('--p', clamp(page));
    boxes.forEach((box, i) => {
      if (box.bottom < -200 || box.top > height + 200) return;
      const kind = tracks[i].dataset.track;
      const value = kind === 'fill' ? (height * .62 - box.top) / box.height : kind === 'rise' ? (height - box.top) / Math.min(box.height, height) : (height - box.top) / (height + box.height);
      tracks[i].style.setProperty('--p', clamp(value).toFixed(4));
    });
    panels.forEach((panel, i) => panel.style.setProperty('--covered', tops[i + 1] ? clamp(1 - (tops[i + 1].top - tops[i].top - 12) / (tops[i].height || 1)).toFixed(3) : 0));
    stops.forEach((node, i) => node.classList.toggle('lit', lit[i]));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  queue();
})();
