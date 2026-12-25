// Portfolio assistant. Answers are source excerpts returned by /api/chat.php.
(() => {
  'use strict';
  const { $, t, icon } = window.RelV;
  const API = '/api/chat.php', STORAGE = 'portfolioChatV2', EXPIRY = 10 * 60 * 1000;
  const chat = $('chatWindow'), toggle = $('chatToggleBtn'), form = $('chatForm'), input = $('chatInput');
  const log = $('chatMessages'), send = $('chatSendBtn'), clear = $('newChatBtn'), typing = $('typingIndicator');
  let previousSourceIds = [], previousQuestion = '', checked = false;

  function setStatus(text, online) { $('statusText').textContent = text; $('statusDot').classList.toggle('online', online); }
  async function checkStatus() {
    if (checked) return;
    checked = true;
    try {
      const response = await fetch(API), data = await response.json();
      if (!response.ok || !data.ready) throw new Error();
      setStatus(t('Siap dicoba'), true);
    } catch { setStatus(t('Belum tersedia'), false); }
  }
  function toggleChat() {
    const open = chat.classList.toggle('active');
    chat.inert = !open; toggle.setAttribute('aria-expanded', String(open));
    if (open) { checkStatus(); input.focus(); log.scrollTop = log.scrollHeight; } else toggle.focus();
  }
  toggle.addEventListener('click', toggleChat);
  $('chatCloseBtn').addEventListener('click', toggleChat);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && chat.classList.contains('active')) toggleChat(); });

  function readHistory() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE));
      if (!data || !Number.isFinite(data.timestamp) || Date.now() - data.timestamp > EXPIRY || !Array.isArray(data.messages)) return [];
      return data.messages.filter(m => m && ['user', 'bot'].includes(m.sender) && typeof m.text === 'string').slice(-50);
    } catch { return []; }
  }
  function append(sender, text, save = true) {
    const message = document.createElement('div'), body = document.createElement('div');
    message.className = `message ${sender}`; body.className = 'message-text'; body.textContent = text;
    if (sender === 'bot') { const avatar = new Image(32, 32); avatar.src = log.dataset.avatar; avatar.alt = ''; message.append(avatar); }
    message.append(body); log.append(message); log.scrollTop = log.scrollHeight;
    if (save) try { localStorage.setItem(STORAGE, JSON.stringify({ timestamp: Date.now(), messages: [...readHistory(), { sender, text }].slice(-50) })); } catch { /* Storage may be disabled. */ }
    return body;
  }
  function appendSources(body, sources) {
    if (!Array.isArray(sources)) return;
    const links = document.createElement('div'); links.className = 'chat-sources';
    for (const source of sources) {
      const place = placeOf(source.url);
      if (!place) continue;
      const link = document.createElement('a');
      link.href = place.here ? place.hash : source.url; link.innerHTML = icon(place.here ? 'target' : 'right'); link.append(' ', source.title);
      link.addEventListener('click', event => { if (place.here) { event.preventDefault(); if (narrow.matches) toggleChat(); show(place.here); } else keepOpen(); });
      links.append(link);
    }
    body.append(links); log.scrollTop = log.scrollHeight;
  }
  // Guide: scroll to a section on this page, or offer the page that has the answer.
  const narrow = matchMedia('(max-width: 860px)');
  function placeOf(address) {
    if (!/^(?:\/en)?\/?(?:(?:karya|work)(?:\/[a-z0-9-]+)?|ringkasan|summary)?(?:#[\w-]+)?$/.test(address)) return null;
    const target = new URL(address, location.href), here = target.pathname === location.pathname || (target.pathname === '/' && location.pathname === '/api/index.php');
    return { hash: target.hash, here: here && target.hash ? document.getElementById(target.hash.slice(1)) : null };
  }
  function show(node) {
    node.scrollIntoView({ block: node.offsetHeight > innerHeight * .8 ? 'start' : 'center' });
    node.classList.remove('spotlight'); void node.offsetWidth; node.classList.add('spotlight');
    setTimeout(() => node.classList.remove('spotlight'), 3200);
  }
  const keepOpen = () => { try { if (!narrow.matches) sessionStorage.setItem('chatOpen', '1'); } catch { /* Storage may be disabled. */ } };
  // "Bawa aku ke SEPS" needs no language model: the page already knows its own places.
  const places = JSON.parse($('places').textContent), plain = text => text.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  function guide(text) {
    const request = plain(text);
    if (!/^(?:tolong |bisa |please |can you )?(?:buka|bawa|antar|tunjukkan|tunjukin|pergi|lihat|ke|open|show|take|go|bring)\b/.test(request)) return false;
    const found = places.filter(place => place.names.some(name => ` ${request} `.includes(` ${plain(name)} `))).sort((a, b) => b.names[0].length - a.names[0].length)[0];
    if (!found) return false;
    append('bot', t('Siap, aku antar ke {n}.', { n: found.title }));
    const { here } = placeOf(found.url);
    if (here) { if (narrow.matches) toggleChat(); show(here); }
    else { keepOpen(); setTimeout(() => location.assign(found.url), 700); }
    return true;
  }
  const welcome = () => append('bot', t('Halo! Tanyakan proyek, prestasi, atau kontak Farel. Kamu juga bisa menulis "bawa aku ke SEPS". Jawabanku hanya bersumber dari isi portofolio ini.'), false);
  const history = readHistory();
  if (history.length) history.forEach(m => append(m.sender, m.text, false)); else welcome();
  clear.addEventListener('click', () => {
    previousSourceIds = []; previousQuestion = '';
    try { localStorage.removeItem(STORAGE); } catch { /* Storage may be disabled. */ }
    log.replaceChildren(); welcome();
  });
  document.querySelectorAll('[data-chat-question]').forEach(button => button.addEventListener('click', () => { input.value = button.dataset.chatQuestion; form.requestSubmit(); }));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;
    append('user', text); input.value = '';
    if (guide(text)) return;
    send.disabled = clear.disabled = true; typing.classList.add('active'); log.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(35000),
        body: JSON.stringify({ message: text, lang: document.documentElement.lang, previous_source_ids: previousSourceIds, previous_question: previousQuestion }) });
      const data = await response.json();
      if (!response.ok || !data.answer) throw new Error(t(data.error || 'Asisten sedang tidak tersedia.'));
      previousSourceIds = data.source_ids || []; previousQuestion = text;
      appendSources(append('bot', data.answer), data.sources);
      // The best source on this page comes into view while the answer stays open beside it.
      const first = data.sources?.map(source => placeOf(source.url)?.here).find(Boolean);
      if (first && !narrow.matches) show(first);
      if (data.provider_verified) setStatus(t('Terhubung'), true);
    } catch (error) {
      setStatus(t('Gangguan koneksi'), false);
      append('bot', error.name === 'TimeoutError' ? t('Waktu tunggu habis. Silakan coba lagi.') : (error.message || t('Gagal terhubung ke server.')), false);
    } finally {
      typing.classList.remove('active'); log.setAttribute('aria-busy', 'false');
      send.disabled = clear.disabled = false;
      if (chat.classList.contains('active')) input.focus();
    }
  });
  try { if (sessionStorage.getItem('chatOpen')) { sessionStorage.removeItem('chatOpen'); toggleChat(); } } catch { /* Storage may be disabled. */ }
})();
