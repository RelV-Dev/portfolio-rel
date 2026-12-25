// Inlined in <head>, because the new page must be ready before its first frame.
// The picture you choose grows into the picture on its own page, and shrinks back.
// The opening plays once per browser, about a second, and never for people who prefer less movement.
(() => {
  const root = document.documentElement;
  try {
    if (!root.hasAttribute('data-home') || location.hash || localStorage.getItem('opened') || localStorage.getItem('motionPaused') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    localStorage.setItem('opened', '1');
  } catch { return; }
  const end = () => { root.classList.remove('opening'); for (const type of ['pointerdown', 'wheel', 'keydown', 'touchmove']) removeEventListener(type, end); };
  root.classList.add('opening'); setTimeout(end, 1150);
  for (const type of ['pointerdown', 'wheel', 'keydown', 'touchmove']) addEventListener(type, end, { passive: true });
})();
(() => {
  const slugOf = address => { try { return new URL(address).pathname.match(/^(?:\/en)?\/(?:karya|work)\/([a-z0-9-]+)$/)?.[1]; } catch { return null; } };
  function name(slug, transition) {
    const near = node => Math.abs(node.getBoundingClientRect().top);
    const node = slug && [...document.querySelectorAll(`[data-work="${slug}"]`)].sort((a, b) => near(a) - near(b))[0];
    if (!node) return;
    node.style.viewTransitionName = 'work';
    transition.finished.finally(() => { node.style.viewTransitionName = ''; });
  }
  addEventListener('pageswap', event => { if (event.viewTransition) name(slugOf(event.activation?.entry?.url) || slugOf(location.href), event.viewTransition); });
  addEventListener('pagereveal', event => { if (event.viewTransition) name(slugOf(location.href) || slugOf(window.navigation?.activation?.from?.url), event.viewTransition); });
})();
