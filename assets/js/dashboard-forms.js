// Form building blocks for the dashboard. Every field edits one draft object in place.
window.Dash = (() => {
  'use strict';
  const boot = JSON.parse(document.getElementById('boot').textContent);

  /** h('p.muted', { text }, child, ...) builds an element. Text is never parsed as HTML. */
  function h(selector, props = {}, ...children) {
    const [tag, ...classes] = selector.split('.'), node = document.createElement(tag || 'div');
    if (classes.length) node.className = classes.join(' ');
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'text') node.textContent = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'value' || key === 'checked' || key === 'indeterminate') node[key] = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    node.append(...children.flat(3).filter(child => child !== null && child !== undefined && child !== false));
    return node;
  }
  const SVG = 'http://www.w3.org/2000/svg';
  function icon(name) {
    const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
    svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', '#i-' + name);
    svg.append(use); return svg;
  }
  const button = (label, name, onclick, kind = '', props = {}) => h('button.button.small' + kind, { type: 'button', onclick, ...props }, name && icon(name), h('span', { text: label }));
  const iconButton = (label, name, onclick, props = {}) => h('button.icon-button', { type: 'button', 'aria-label': label, title: label, onclick, ...props }, icon(name));

  // A text is "..." or { id, en }.
  const isPair = value => !!value && typeof value === 'object' && !Array.isArray(value) && 'id' in value && Object.keys(value).every(key => key === 'id' || key === 'en');
  const text = (value, lang = 'id') => isPair(value) ? value[lang] || '' : lang === 'id' && value !== null && value !== undefined && typeof value !== 'object' ? String(value) : '';
  const webAddress = value => { try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
  /** Address of a picture that may be a site file, an upload, or a link. */
  const imageSource = value => !value ? '' : typeof value === 'object' ? webAddress(value.small || value.src) : boot.images.includes(value) ? `/assets/img/${value}.webp` : webAddress(value);
  const isPdf = value => /\.pdf(\?|$)/i.test(value || '');

  function clean(value) {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) return value.map(clean);
    if (isPair(value)) { const id = (value.id || '').trim(), en = (value.en || '').trim(); return en ? { id, en } : id; }
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, clean(entry)]));
    return value;
  }
  /** Finds the object that owns a dotted key such as case.how.intro. */
  function owner(root, path) {
    const keys = path.split('.'), key = keys.pop();
    for (const step of keys) root = root[step] && !Array.isArray(root[step]) ? root[step] : (root[step] = {});
    return [root, key];
  }
  const EMPTY = { list: () => [], lines: () => [], tags: () => [], checks: () => [], toggle: () => false, image: () => null, file: () => null, private: () => null, imageurl: () => null, number: () => 0 };
  function fill(root, fields) {
    for (const field of fields) {
      const [holder, key] = owner(root, field.key);
      if (holder[key] === undefined || holder[key] === null) holder[key] = field.start !== undefined ? structuredClone(field.start) : (EMPTY[field.type] || (() => ''))();
      if (!field.both && isPair(holder[key])) holder[key] = text(holder[key]);
      if (field.type === 'list') holder[key].forEach(item => fill(item, field.fields));
    }
    return root;
  }

  let serial = 0;
  /**
   * form({ groups, draft, lang, upload, library, signed, changed }) returns { node, setLang, validate }.
   * Groups are { title, note, fields: [{ key, label, type, both, required, help, ... }] }; "both" means Indonesian and English.
   */
  function form(options) {
    const { groups, draft, changed } = options, original = new Map(), checks = new Set();
    let lang = options.lang || 'id';
    const node = h('.form');
    groups.forEach(group => fill(draft, group.fields));

    function shell(field, input, id, extra) {
      const error = h('p.field-error', { id: id + '-e' });
      const help = field.help && h('p.field-help', { id: id + '-h', text: field.help });
      if (input.setAttribute) input.setAttribute('aria-describedby', [help && id + '-h', id + '-e'].filter(Boolean).join(' '));
      const wrap = h('.field' + (field.wide === false ? '.half' : ''), {}, h('label', { for: id }, field.label, field.required ? h('span.needed', { text: ' (wajib)' }) : null), extra, input, help, error);
      wrap.fail = message => { error.textContent = message || ''; input.toggleAttribute?.('aria-invalid', !!message); if (message) input.setAttribute?.('aria-invalid', 'true'); };
      return wrap;
    }
    function track(field, holder, key, wrap, focus) {
      const check = () => {
        if (!wrap.isConnected) return checks.delete(check), null;
        const value = field.both ? text(holder[key]) : holder[key];
        let message = '';
        if (field.required && (value === null || value === undefined || !String(value).trim())) message = field.both && lang === 'en' ? 'Isi dulu teks Indonesianya.' : 'Bagian ini perlu diisi.';
        else if (value && field.type === 'url' && !webAddress(value)) message = 'Tulis alamat lengkap yang diawali https://';
        else if (value && field.pattern && !field.pattern.test(value)) message = field.patternText;
        else if (field.check) message = field.check(value, holder) || '';
        wrap.fail(message);
        return message ? { wrap, focus } : null;
      };
      checks.add(check);
    }
    function textField(field, holder, key) {
      const id = 'f' + ++serial, area = field.type === 'area', english = field.both && lang === 'en';
      const first = original.get(holder)?.[key] ?? holder[key];
      if (!original.has(holder)) original.set(holder, {});
      original.get(holder)[key] ??= structuredClone(first);
      const input = h(area ? 'textarea' : 'input', { id, type: area ? null : { url: 'url', number: 'number', date: 'date', email: 'email' }[field.type] || 'text', maxlength: field.max, rows: area ? field.rows || 3 : null, step: field.type === 'number' ? 'any' : null,
        lang: english ? 'en' : 'id', readonly: field.locked, inputmode: field.type === 'url' ? 'url' : null, placeholder: field.placeholder, value: field.both ? text(holder[key], lang) : holder[key] ?? '' });
      const source = english && h('p.source', { text: text(holder[key]) ? 'Indonesia: ' + text(holder[key]) : 'Teks Indonesianya masih kosong.' });
      const wrap = shell(english ? { ...field, required: false, help: null, label: field.label + ' (Inggris)' } : field, input, id, source);
      const stale = h('p.field-help');
      const compare = () => { const old = original.get(holder)[key]; stale.textContent = field.both && text(old, 'en') && text(holder[key]) !== text(old) && text(holder[key], 'en') === text(old, 'en') ? 'Teks Inggrisnya belum ikut diubah.' : ''; };
      if (field.both && !Array.isArray(holder)) wrap.append(stale);
      if (field.suggest && !english) wrap.append(h('.suggest', { role: 'group', 'aria-label': 'Pilihan ' + field.label }, field.suggest.map(value => h('button', { type: 'button', text: value, onclick: () => { input.value = value; input.dispatchEvent(new Event('input')); } }))));
      const grow = () => { if (area) { input.style.height = 'auto'; input.style.height = input.scrollHeight + 2 + 'px'; } };
      input.addEventListener('input', () => {
        // Common words such as "Juara 2" have a fixed translation on the site, so an old English text must not stay behind.
        if (field.both && !english && field.suggest?.includes(input.value)) holder[key] = input.value;
        else if (field.both) holder[key] = { id: text(holder[key]), en: text(holder[key], 'en'), [lang]: input.value };
        else if (field.type === 'number') holder[key] = input.value === '' ? 0 : Number(input.value);
        else holder[key] = input.value;
        wrap.fail(''); compare(); grow(); changed(); field.after?.(holder, input.value);
      });
      if (area) requestAnimationFrame(grow);
      compare();
      track(field, holder, key, wrap, input);
      return wrap;
    }
    function selectField(field, holder, key) {
      const id = 'f' + ++serial, options = typeof field.options === 'function' ? field.options() : field.options;
      const input = h('select', { id, onchange: () => { holder[key] = input.value; wrap.fail(''); changed(); } }, options.map(([value, label]) => h('option', { value, text: label })));
      if (!options.some(([value]) => value === holder[key])) holder[key] = options[0]?.[0] ?? '';
      input.value = holder[key];
      const wrap = shell(field, input, id);
      return wrap;
    }
    function toggleField(field, holder, key) {
      const id = 'f' + ++serial, on = field.invert ? !holder[key] : !!holder[key];
      const input = h('input', { type: 'checkbox', role: 'switch', id, checked: on, onchange: () => { holder[key] = field.invert ? !input.checked : input.checked; changed(); } });
      return h('.field.toggle' + (field.wide === false ? '.half' : ''), {}, input, h('label', { for: id }, h('strong', { text: field.label }), field.help && h('span', { text: field.help })));
    }
    function checksField(field, holder, key) {
      return h('fieldset.field.checks', {}, h('legend', { text: field.label }), field.help && h('p.field-help', { text: field.help }), field.options.map(([value, label]) => {
        const id = 'f' + ++serial, input = h('input', { type: 'checkbox', role: 'switch', id, checked: !holder[key].includes(value), onchange: () => { holder[key] = holder[key].filter(entry => entry !== value); if (!input.checked) holder[key].push(value); changed(); } });
        return h('.toggle', {}, input, h('label', { for: id, text: label }));
      }));
    }
    function iconField(field, holder, key) {
      const id = 'f' + ++serial, current = h('span.disc', {}, icon(holder[key] || field.fallback || 'repo'));
      const grid = h('.icon-grid', { role: 'group', 'aria-label': 'Pilihan ikon', hidden: true }, boot.icons.map(name => h('button', { type: 'button', 'aria-label': name, title: name, 'aria-pressed': String(name === holder[key]), onclick: event => {
        holder[key] = name; current.replaceChildren(icon(name)); grid.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node === event.currentTarget))); grid.hidden = true; opener.setAttribute('aria-expanded', 'false'); opener.focus(); changed();
      } }, icon(name))));
      const opener = h('button.icon-choice', { type: 'button', id, 'aria-expanded': 'false', onclick: () => { grid.hidden = !grid.hidden; opener.setAttribute('aria-expanded', String(!grid.hidden)); } }, current, h('span', { text: 'Ganti ikon' }));
      if (!holder[key] && field.fallback) holder[key] = field.fallback;
      const wrap = shell(field, opener, id); wrap.append(grid); return wrap;
    }
    function tagsField(field, holder, key) {
      const id = 'f' + ++serial, listId = id + '-l', tags = h('ul.tags');
      const input = h('input', { id, placeholder: 'Ketik lalu Enter', list: field.suggest ? listId : null, onkeydown: event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add(); } }, onblur: () => add() });
      function add() { const value = input.value.replace(/,/g, '').trim(); input.value = ''; if (value && !holder[key].includes(value)) { holder[key].push(value); draw(); changed(); } }
      function draw() { tags.replaceChildren(...holder[key].map((value, i) => h('li', {}, value, iconButton('Hapus ' + value, 'close', () => { holder[key].splice(i, 1); draw(); changed(); input.focus(); })))); }
      draw(); const wrap = shell(field, input, id, tags);
      if (field.suggest) wrap.append(h('datalist', { id: listId }, field.suggest.map(value => h('option', { value }))));
      return wrap;
    }
    /** Pictures, PDF files and private proofs share one drop area. */
    function fileField(field, holder, key) {
      const id = 'f' + ++serial, box = h('.drop'), pdf = field.type !== 'image' && field.type !== 'imageurl';
      const input = h('input.visually-hidden', { type: 'file', id, accept: 'image/png,image/jpeg,image/webp,image/avif' + (pdf ? ',application/pdf' : ''), onchange: () => { if (input.files[0]) send(input.files[0]); input.value = ''; } });
      const wrap = shell(field, box, id);
      async function send(file) {
        wrap.fail(''); box.replaceChildren(h('p.drop-busy', { role: 'status', text: `Mengunggah ${file.name}…` }));
        try {
          const saved = await options.upload(file, { secret: field.type === 'private', small: field.type === 'image', pdf });
          holder[key] = field.type === 'image' ? saved : field.type === 'private' ? saved.path : saved.src; changed();
        } catch (error) { wrap.fail(error.message); }
        draw();
      }
      async function draw() {
        const value = holder[key];
        const choose = h('label.button.small', { for: id }, icon('upload'), h('span', { text: value ? 'Ganti' : pdf ? 'Pilih gambar atau PDF' : 'Pilih gambar' }));
        const actions = h('.drop-actions', {}, choose, field.type !== 'private' && button('Dari berkas', 'folder', async () => { const picked = await options.library({ sized: field.type === 'image', pdf }); if (picked) { holder[key] = picked; changed(); draw(); } }),
          value && button('Lepas', 'trash', () => { holder[key] = null; changed(); draw(); }));
        let view = h('span.drop-icon', {}, icon(pdf ? 'award' : 'image'));
        if (value) {
          const address = field.type === 'private' ? await options.signed(value) : imageSource(value);
          view = address ? h('a.drop-view', { href: address, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Buka berkas' }, isPdf(address.split('?')[0]) ? icon('doc') : h('img', { src: address, alt: '' })) : h('p.muted', { text: 'Berkas tidak bisa dibuka.' });
        }
        box.replaceChildren(input, view, h('div', {}, value ? null : h('p', { text: 'Tarik berkas ke sini atau pilih dari perangkat.' }), actions));
      }
      box.addEventListener('dragover', event => { event.preventDefault(); box.classList.add('over'); });
      box.addEventListener('dragleave', () => box.classList.remove('over'));
      box.addEventListener('drop', event => { event.preventDefault(); box.classList.remove('over'); if (event.dataTransfer.files[0]) send(event.dataTransfer.files[0]); });
      draw(); track(field, holder, key, wrap, input);
      return wrap;
    }
    function moveButtons(list, i, draw, name) {
      const move = (to, side) => { list.splice(to, 0, list.splice(i, 1)[0]); changed(); draw(); const row = draw.node.children[to]; (row.querySelector(`[data-move=${side}]:not(:disabled)`) || row.querySelector('[data-move]:not(:disabled)'))?.focus(); };
      return [iconButton('Naikkan ' + name, 'up', () => move(i - 1, 'up'), { disabled: i === 0, 'data-move': 'up' }), iconButton('Turunkan ' + name, 'down', () => move(i + 1, 'down'), { disabled: i === list.length - 1, 'data-move': 'down' }),
        iconButton('Hapus ' + name, 'trash', () => { list.splice(i, 1); changed(); draw(); draw.add.focus(); })];
    }
    function linesField(field, holder, key) {
      const rows = h('.lines'), list = holder[key];
      const draw = () => rows.replaceChildren(...list.map((_, i) => h('.line-row', {}, textField({ ...field, label: `${field.one || field.label} ${i + 1}`, type: 'area', rows: 2, both: true, help: null }, list, i), h('.row-tools', {}, moveButtons(list, i, draw, `${field.one || 'baris'} ${i + 1}`)))));
      draw.node = rows; draw.add = button(field.add || 'Tambah baris', 'plus', () => { list.push(''); original.get(list) && (original.get(list)[list.length - 1] = ''); changed(); draw(); rows.lastElementChild.querySelector('textarea').focus(); });
      draw(); return h('fieldset.field', {}, h('legend', { text: field.label }), field.help && h('p.field-help', { text: field.help }), rows, draw.add);
    }
    function listField(field, holder, key) {
      const rows = h('.items'), list = holder[key], open = new WeakSet();
      const name = (item, i) => text(item[field.name]) || `${field.one} ${i + 1}`;
      const draw = () => rows.replaceChildren(...list.map((item, i) => {
        const title = h('span', { text: name(item, i) });
        const body = h('.item-body.grid', {}, field.fields.map(child => render({ ...child, after: child.key === field.name ? () => { title.textContent = name(item, i); } : child.after }, item)));
        const details = h('details.item', { open: open.has(item), ontoggle: () => details.open ? open.add(item) : open.delete(item) }, h('summary', {}, icon('right'), title), body);
        return h('.item-row', {}, details, h('.row-tools', {}, moveButtons(list, i, draw, name(item, i))));
      }));
      draw.node = rows; draw.add = button('Tambah ' + field.one.toLowerCase(), 'plus', () => { const item = fill({}, field.fields); list.push(item); open.add(item); changed(); draw(); rows.lastElementChild.querySelector('.item-body input, .item-body textarea, .item-body button')?.focus(); });
      draw(); return h('fieldset.field', {}, h('legend', { text: field.label }), field.help && h('p.field-help', { text: field.help }), rows, draw.add);
    }
    const KINDS = { select: selectField, toggle: toggleField, checks: checksField, icon: iconField, tags: tagsField, image: fileField, imageurl: fileField, file: fileField, private: fileField, lines: linesField, list: listField };
    function render(field, root) { const [holder, key] = owner(root, field.key); return (KINDS[field.type] || textField)(field, holder, key); }
    function draw() {
      checks.clear();
      node.replaceChildren(...groups.map((group, i) => h('section.panel', { id: 'group' + i }, h('.panel-head', {}, h('h2', { text: group.title }), group.note && h('p', { text: group.note })), h('.grid', {}, group.fields.map(field => render(field, draft))))));
    }
    draw();
    return {
      node, setLang(next) { lang = next; draw(); },
      /** Shows every problem and moves to the first one. */
      validate() {
        const failed = [...checks].map(check => check()).filter(Boolean);
        if (!failed.length) return true;
        for (let parent = failed[0].wrap.parentElement; parent && parent !== node; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
        failed[0].focus.focus(); failed[0].wrap.scrollIntoView({ block: 'center' });
        return false;
      }
    };
  }
  return { boot, h, icon, button, iconButton, text, clean, fill, form, isPair, imageSource, webAddress, isPdf };
})();
