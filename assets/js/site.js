// Navigation, archive filter, journey dialog and image viewer.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  // English pages carry a word list; Indonesian text is the source and the fallback.
  const words = JSON.parse($('words')?.textContent || '{}'), locale = document.documentElement.lang === 'en' ? 'en-GB' : 'id-ID';
  const t = (text, values = {}) => Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, value), words[text] || text);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  function escapeHtml(value) {
    return String(value).replace(/["&'<>]/g, c => ({ '"': '&quot;', '&': '&amp;', "'": '&#39;', '<': '&lt;', '>': '&gt;' }[c]));
  }
  function safeUrl(value) {
    if (!value) return '';
    try { const url = new URL(value, location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
  }
  function toast(message, type = 'success') {
    const node = document.createElement('div');
    node.className = `toast ${type}`; node.textContent = message;
    $('toastContainer').append(node);
    setTimeout(() => node.remove(), 5000);
  }
  function renderPagination(container, page, total, onChange) {
    container.replaceChildren();
    if (total <= 1) return;
    const add = (html, target, label, current = false) => {
      const button = document.createElement('button');
      button.type = 'button'; button.innerHTML = html; button.setAttribute('aria-label', label);
      button.disabled = target < 1 || target > total;
      if (current) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => onChange(target));
      container.append(button);
    };
    add(icon('left'), page - 1, t('Halaman sebelumnya'));
    for (let i = 1; i <= total; i++) add(String(i), i, t('Halaman {n}', { n: i }), i === page);
    add(icon('right'), page + 1, t('Halaman berikutnya'));
  }
  window.RelV = { $, t, locale, icon, escapeHtml, safeUrl, toast, renderPagination };

  // Mobile menu
  const toggle = document.querySelector('.menu-toggle'), links = $('primaryNav');
  function setMenu(open) {
    links.classList.toggle('active', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', t(open ? 'Tutup menu' : 'Buka menu'));
  }
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('active')));
  links.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && links.classList.contains('active')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) setMenu(false); });

  // Highlight the section being read.
  const navLinks = new Map([...links.querySelectorAll('a[href^="#"]')].map(a => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(entry => {
    const link = navLinks.get(entry.target.id);
    if (entry.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  navLinks.forEach((_, id) => { if ($(id)) spy.observe($(id)); });

  // Full-size image viewer
  const viewer = $('lightboxFullImg'), full = $('fullImgSrc');
  let opener = null;
  const closeViewer = () => { if (!viewer.classList.contains('active')) return; viewer.classList.remove('active'); full.removeAttribute('src'); opener?.focus(); opener = null; };
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-full-image]');
    if (target) { opener = target; full.src = safeUrl(target.dataset.fullImage); full.alt = target.dataset.alt || ''; viewer.classList.add('active'); }
  });
  viewer.addEventListener('click', closeViewer);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeViewer(); });

  // Share dialog. Phones can hand the picture straight to Instagram; other browsers save it.
  const share = $('shareDialog');
  if (share) {
    const picture = share.querySelector('img'), send = share.querySelector('[data-way=picture]'), status = share.querySelector('.share-status'); let file = null;
    const load = async () => {
      picture.src = share.dataset.picture; if (file || !navigator.canShare) return;
      try { const ready = new File([await (await fetch(share.dataset.picture)).blob()], share.dataset.file, { type: 'image/jpeg' }); if (navigator.canShare({ files: [ready] })) { file = ready; send.hidden = false; } } catch { /* Saving the picture still works. */ }
    };
    document.addEventListener('click', event => { if (event.target.closest('[data-share]')) { status.textContent = ''; share.showModal(); load(); } });
    share.addEventListener('click', event => { if (event.target === share || event.target.closest('[data-close]')) share.close(); });
    send.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => {}));
    share.querySelector('[data-way=copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(share.dataset.url); status.textContent = t('Tautan tersalin.'); } catch { status.textContent = t('Tautan tidak bisa disalin. Salin dari kolom alamat.'); }
    });
  }

  if (!$('gallery')) return; // The rest belongs to the homepage.

  // Archive filter and pages
  const PER_PAGE = 6;
  const cards = [...document.querySelectorAll('.gallery-card')], filters = [...document.querySelectorAll('.filter-btn')];
  let filter = 'all', page = 1;
  function showPage() {
    const matches = cards.filter(card => filter === 'all' || card.dataset.category === filter);
    const visible = new Set(matches.slice((page - 1) * PER_PAGE, page * PER_PAGE));
    let order = 0;
    cards.forEach(card => { card.hidden = !visible.has(card); if (!card.hidden) card.style.setProperty('--n', order++); });
    filters.forEach(button => {
      button.classList.toggle('active', button.dataset.filter === filter);
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });
    renderPagination($('galleryPagination'), page, Math.ceil(matches.length / PER_PAGE), next => {
      page = next; showPage(); $('gallery').scrollIntoView();
    });
  }
  filters.forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; page = 1; showPage(); }));
  function revealLinkedWork() {
    if (!/^#work-\d+$/.test(location.hash)) return;
    const index = cards.findIndex(card => '#' + card.id === location.hash);
    if (index < 0) return;
    filter = 'all'; page = Math.floor(index / PER_PAGE) + 1; showPage();
    requestAnimationFrame(() => cards[index].scrollIntoView({ block: 'center' }));
  }
  addEventListener('hashchange', revealLinkedWork);
  showPage(); revealLinkedWork();

  // Journey dialog
  const journey = JSON.parse($('journey-data').textContent), modal = $('journeyModal');
  const list = (title, items) => items?.length ? `<h3>${title}</h3><ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
  function openJourney(key) {
    const stage = journey[key];
    if (!stage) return;
    $('journeyModalYear').textContent = stage.year;
    $('journeyModalTitle').textContent = stage.title;
    const certs = (stage.certs || []).filter(cert => safeUrl(cert.url));
    $('journeyModalBody').innerHTML = list(t('Prestasi & peran'), stage.achievements) + list(t('Organisasi & kegiatan'), stage.orgs) + (certs.length
      ? `<h3>${t('Sertifikat')}</h3><div class="cert-grid">${certs.map(cert => /\.pdf$/i.test(cert.url) ? `<a class="button small" href="${escapeHtml(safeUrl(cert.url))}" target="_blank" rel="noopener noreferrer">${icon('award')} ${escapeHtml(cert.title)}</a>` : `<button type="button" data-full-image="${escapeHtml(safeUrl(cert.url))}"><img src="${escapeHtml(safeUrl(cert.url).replace('/upload/', '/upload/c_limit,w_480,q_auto,f_auto/'))}" alt="" loading="lazy">${escapeHtml(cert.title)}</button>`).join('')}</div>` : '');
    modal.hidden = false;
  }
  document.querySelectorAll('.journey-card').forEach(card => card.addEventListener('click', () => openJourney(card.dataset.period)));
  $('journeyModalClose').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', event => { if (event.target === modal) modal.hidden = true; });
})();
