// Client testimonials and the moderated guestbook.
(() => {
  'use strict';
  const { $, t, locale, icon, escapeHtml, safeUrl, toast, renderPagination } = window.RelV;
  // Public anon key: row level security decides what it can read.
  const REST = 'https://srkisngeashoaeiwazcr.supabase.co/rest/v1/';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNya2lzbmdlYXNob2FlaXdhemNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA4MjM4NDcsImV4cCI6MjA5NjM5OTg0N30.85xq9c1lbpPrNOBSm8pSZNqwdv2pTh-MWgJtFunC6wI';
  async function read(path) {
    const response = await fetch(REST + path, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  function showEmpty(node, message, retry) {
    node.hidden = false; node.textContent = message;
    if (!retry) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'button small'; button.textContent = t('Coba lagi');
    button.addEventListener('click', () => { node.hidden = true; retry(); });
    node.append(' ', button);
  }

  // Testimonials
  const PER_PAGE = 3;
  let testimonials = [];
  async function loadTestimonials() {
    const container = document.querySelector('.testimonials-grid-container');
    try {
      testimonials = await read('public_testimonials?select=id,customer_name,project_title,category,project_link,demo_video_url,project_proof&order=id.desc') || [];
      container.hidden = !testimonials.length;
      if (testimonials.length) showTestimonials(1);
      else showEmpty($('testimonialEmpty'), t('Belum ada pengalaman klien yang dipublikasikan.'));
    } catch (error) {
      console.warn('Testimonials load failed:', error.message);
      container.hidden = true;
      showEmpty($('testimonialEmpty'), t('Pengalaman klien gagal dimuat.'), loadTestimonials);
    }
  }
  function showTestimonials(page) {
    $('testimonialGrid').replaceChildren(...testimonials.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(item => {
      const card = document.createElement('article'), proof = safeUrl(item.project_proof);
      card.className = 'testimonial-card';
      card.innerHTML = `${proof ? `<img src="${escapeHtml(proof)}" alt="" loading="lazy">` : `<span class="disc">${icon(/design|desain/i.test(item.category) ? 'palette' : /video|animasi/i.test(item.category) ? 'film' : 'code')}</span>`}
        <p class="project-kind">${escapeHtml(item.category)}</p><h3>${escapeHtml(item.project_title)}</h3><p>${escapeHtml(item.customer_name)}</p>
        <button type="button" class="text-link testimonial-view-btn">${t('Lihat detail')} ${icon('right')}</button>`;
      card.querySelector('.testimonial-view-btn').addEventListener('click', () => openDetail(item));
      return card;
    }));
    renderPagination($('testimonialPagination'), page, Math.ceil(testimonials.length / PER_PAGE), showTestimonials);
  }
  function openDetail(item) {
    const proof = safeUrl(item.project_proof), link = safeUrl(item.project_link), video = safeUrl(item.demo_video_url);
    $('lightboxTitle').textContent = item.project_title;
    $('lightboxBody').innerHTML = `${proof ? `<button type="button" class="proof" data-full-image="${escapeHtml(proof)}" aria-label="${t('Perbesar gambar proyek')}"><img src="${escapeHtml(proof)}" alt="${t('Hasil proyek')}"></button>` : ''}
      <dl><div><dt>${t('Klien')}</dt><dd>${escapeHtml(item.customer_name)}</dd></div><div><dt>${t('Kategori')}</dt><dd>${escapeHtml(item.category)}</dd></div></dl>
      <div class="actions">${link ? `<a class="button primary" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${t('Buka proyek')}</a>` : ''}${video ? `<a class="button" href="${escapeHtml(video)}" target="_blank" rel="noopener noreferrer">${t('Lihat demo')}</a>` : ''}</div>`;
    $('lightboxOverlay').classList.add('active');
  }
  const closeDetail = () => $('lightboxOverlay').classList.remove('active');
  $('lightboxClose').addEventListener('click', closeDetail);
  $('lightboxOverlay').addEventListener('click', event => { if (event.target === event.currentTarget) closeDetail(); });

  // Guestbook
  const grid = $('guestbookGrid'), pause = $('pauseGuestbook');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false, hovered = false, offset = 0, loop = 0;
  async function loadGuestbook() {
    cancelAnimationFrame(loop); offset = 0; grid.style.transform = '';
    try {
      const messages = await read('guestbook?select=id,name,message,rating,created_at&is_approved=eq.true&order=created_at.desc') || [];
      grid.replaceChildren(...messages.map(message => {
        const card = document.createElement('article'), rating = Math.min(5, Math.max(1, Number(message.rating) || 5));
        card.className = 'guestbook-card';
        card.innerHTML = `<p>${escapeHtml(message.message)}</p><footer><strong>${escapeHtml(message.name)}</strong><span role="img" aria-label="${t('Rating')} ${rating}/5">${icon('star').repeat(rating)}</span><time>${new Date(message.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}</time></footer>`;
        return card;
      }));
      pause.hidden = true;
      if (!messages.length) return showEmpty($('guestbookEmpty'), t('Belum ada pesan. Jadilah yang pertama menulis!'));
      // Only move when the messages do not fit; duplicates make the loop seamless.
      if (grid.scrollWidth <= grid.parentElement.clientWidth + 1) return;
      pause.hidden = false;
      const width = grid.scrollWidth + parseFloat(getComputedStyle(grid).columnGap || 0);
      [...grid.children].forEach(card => { const copy = card.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); copy.inert = true; grid.append(copy); });
      const step = () => {
        const box = grid.getBoundingClientRect();
        if (!paused && !hovered && !reduced.matches && !document.hidden && box.bottom > 0 && box.top < innerHeight) {
          offset = (offset + 0.6) % width; grid.style.transform = `translate3d(${-offset}px,0,0)`;
        }
        loop = requestAnimationFrame(step);
      };
      loop = requestAnimationFrame(step);
    } catch (error) {
      console.warn('Guestbook load failed:', error.message);
      showEmpty($('guestbookEmpty'), t('Pesan gagal dimuat.'), loadGuestbook);
    }
  }
  grid.addEventListener('mouseenter', () => { hovered = true; });
  grid.addEventListener('mouseleave', () => { hovered = false; });
  pause.addEventListener('click', () => {
    paused = !paused; pause.setAttribute('aria-pressed', String(paused));
    pause.innerHTML = paused ? `${icon('play')} <span>${t('Lanjutkan gerakan')}</span>` : `${icon('pause')} <span>${t('Jeda gerakan')}</span>`;
  });

  const overlay = $('guestbookModalOverlay'), form = $('guestbookForm'), submit = $('guestbookSubmitBtn'), rating = $('guestbookRating');
  const stars = [...document.querySelectorAll('.star-btn')];
  const paint = count => stars.forEach(star => star.classList.toggle('active', Number(star.dataset.value) <= count));
  stars.forEach(star => star.addEventListener('click', () => { rating.value = star.dataset.value; paint(Number(rating.value)); }));
  paint(5);
  const cooldown = () => { try { return Math.max(0, Math.ceil((Number(localStorage.getItem('guestbook_last_sent')) - Date.now()) / 1000)); } catch { return 0; } };
  let timer = 0;
  function updateSubmit() {
    const seconds = cooldown();
    submit.disabled = seconds > 0;
    submit.textContent = seconds ? t('Tunggu {n} detik', { n: seconds }) : t('Kirim pesan');
    if (!seconds) clearInterval(timer);
  }
  function closeForm() { overlay.classList.remove('active'); clearInterval(timer); }
  $('openGuestbookModalBtn').addEventListener('click', () => {
    overlay.classList.add('active'); clearInterval(timer); timer = setInterval(updateSubmit, 1000); updateSubmit();
  });
  $('closeGuestbookModalBtn').addEventListener('click', closeForm);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeForm(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('guestbookName').value.trim(), message = $('guestbookMessage').value.trim();
    if (!name || !message) return toast(t('Nama dan pesan wajib diisi.'), 'error');
    if (cooldown()) return;
    submit.disabled = true; submit.textContent = t('Mengirim…');
    try {
      const response = await fetch('/api/guestbook.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ name, message, rating: Number(rating.value), website: $('guestbookWebsite').value }) });
      const result = await response.json();
      if (!response.ok) throw new Error(t(result.error || 'Pesan belum tersimpan.'));
      try { localStorage.setItem('guestbook_last_sent', String(Date.now() + 60000)); } catch { /* Storage may be disabled. */ }
      form.reset(); rating.value = '5'; paint(5); closeForm();
      toast(t('Pesan terkirim dan menunggu persetujuan.'));
    } catch (error) {
      toast(t('Pesan gagal dikirim.') + ' ' + error.message, 'error'); updateSubmit();
    }
  });

  loadTestimonials(); loadGuestbook();
})();
