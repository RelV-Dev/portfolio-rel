// Scroll stages: a picture stays in place while the text beside it moves through numbered steps.
// follow(section, draw) calls draw(position) with a fractional step, so 1.5 means halfway between steps 1 and 2.
(() => {
  'use strict';
  const RelV = window.RelV, reduced = matchMedia('(prefers-reduced-motion: reduce)');
  RelV.ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  RelV.follow = (section, draw) => {
    const steps = [...section.querySelectorAll('[data-step]')], stage = section.querySelector('.stage-view');
    let queued = false, active = -1;
    function read() {
      queued = false;
      // On phones the picture covers the top of the screen, so reading happens lower down.
      const line = innerWidth < 861 ? innerHeight * .74 : innerHeight * .5;
      const centres = steps.map(node => { const box = node.getBoundingClientRect(); return box.top + box.height / 2; });
      let position = 0;
      if (centres[0] < line) { position = steps.length - 1; for (let i = 0; i < centres.length - 1; i++) if (centres[i + 1] >= line) { position = i + (line - centres[i]) / (centres[i + 1] - centres[i]); break; } }
      const now = Math.round(position);
      if (now !== active) { active = now; steps.forEach((node, i) => node.classList.toggle('current', i === now)); section.dataset.at = now; }
      draw(reduced.matches ? now : position);
    }
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(read); } };
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { addEventListener('scroll', queue, { passive: true }); queue(); } else removeEventListener('scroll', queue); }, { rootMargin: '200px' });
    seen.observe(section); addEventListener('resize', queue); queue();
    return stage;
  };
  // Three.js is large, so it loads once and only when a scene needs it.
  let loading;
  RelV.three = () => loading ||= new Promise((resolve, reject) => {
    if (window.THREE) return resolve(window.THREE);
    const script = document.createElement('script'); script.src = '/assets/three-r128/three.min.js';
    script.onload = () => resolve(window.THREE); script.onerror = () => { loading = null; script.remove(); reject(new Error('Three.js unavailable')); };
    document.head.append(script);
  });
})();
