// The private dashboard: sign-in, lists, editors, moderation, files, and history.
(() => {
  'use strict';
  const { boot, h, icon, button, iconButton, text, clean, fill, form, imageSource, webAddress, isPdf } = window.Dash;
  const sb = window.supabase.createClient(boot.url, boot.key);
  const $ = id => document.getElementById(id);
  const main = $('main'), DAY = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }), TIME = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  const money = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
  const state = { docs: {}, content: null, tables: {}, dirty: false, email: '' };

  // ---------- Messages ----------
  function toast(message, kind = 'good') {
    const node = h('.toast.' + kind, {}, icon(kind === 'good' ? 'check' : 'alert'), h('p', { text: message }));
    $('toasts').append(node); setTimeout(() => node.remove(), kind === 'good' ? 4500 : 9000);
  }
  function explain(error) {
    const message = error?.message || String(error);
    if (/content_conflict/.test(message)) return 'Isi ini baru saja diubah di perangkat atau tab lain. Muat ulang halaman ini supaya perubahan itu tidak tertimpa.';
    if (/PGRST20[25]|Could not find|does not exist/.test((error?.code || '') + message)) return 'Tabelnya belum ada di Supabase. Jalankan migrasi 005 dulu.';
    if (/Bucket not found/i.test(message)) return 'Tempat berkas belum ada di Supabase. Jalankan migrasi 005 dulu.';
    if (/row-level security|permission denied|not_admin|JWT/i.test(message)) return 'Akses ditolak. Coba keluar lalu masuk lagi.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(message)) return 'Tidak tersambung ke Supabase. Cek internetmu, lalu coba lagi.';
    return message;
  }
  function ask(title, message, action, kind = 'danger') {
    const dialog = $('ask');
    return new Promise(resolve => {
      const done = value => { dialog.onclose = null; dialog.close(); resolve(value); };
      dialog.onclose = () => resolve(false);
      dialog.replaceChildren(h('h2', { id: 'askTitle', text: title }), h('p', { text: message }), h('.actions', {}, button('Batal', null, () => done(false)), button(action, null, () => done(true), kind === 'danger' ? '.danger' : '.primary')));
      dialog.setAttribute('aria-labelledby', 'askTitle'); dialog.showModal();
    });
  }
  async function busy(node, work) {
    node.disabled = true; node.classList.add('busy');
    try { return await work(); } catch (error) { toast(explain(error), 'bad'); return false; } finally { node.disabled = false; node.classList.remove('busy'); }
  }

  // ---------- Data ----------
  const must = ({ data, error }) => { if (error) throw error; return data; };
  async function loadDocs() {
    const { data, error } = await sb.from('site_content').select('name,value,updated_at');
    if (error && !/PGRST205|42P01/.test(error.code || '')) throw error;
    state.content = !error; state.docs = {};
    for (const [name, value] of Object.entries(boot.defaults)) state.docs[name] = { value: structuredClone(value), stamp: null };
    for (const row of data || []) state.docs[row.name] = { value: row.value, stamp: row.updated_at };
  }
  async function saveDoc(name, value) {
    if (!state.content) throw new Error('Perubahan belum bisa disimpan. Jalankan migrasi 005 di Supabase dulu.');
    const stamp = must(await sb.rpc('save_site_content', { p_name: name, p_value: value, p_seen: state.docs[name].stamp }));
    state.docs[name] = { value: value ?? structuredClone(boot.defaults[name]), stamp };
  }
  const ORDERS = { portfolio_gallery: [['sort_order', true], ['created_at', false]], testimonials: [['created_at', false]], guestbook: [['created_at', false]] };
  async function loadTable(name) {
    let query = sb.from(name).select('*');
    for (const [column, ascending] of ORDERS[name]) query = query.order(column, { ascending });
    return state.tables[name] = must(await query);
  }

  // ---------- Files ----------
  const LIMIT = 15 * 1024 * 1024;
  async function shrink(file, width) {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Gambar ini tidak bisa dibaca. Pakai JPG, PNG, atau WebP.'); });
    const scale = Math.min(1, width / picture.width), canvas = document.createElement('canvas');
    canvas.width = Math.round(picture.width * scale); canvas.height = Math.round(picture.height * scale);
    canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .88));
    if (blob?.type !== 'image/webp') return { blob: await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9)), ending: 'jpg', w: canvas.width, h: canvas.height, full: picture.width };
    return { blob, ending: 'webp', w: canvas.width, h: canvas.height, full: picture.width };
  }
  async function put(bucket, path, blob) { must(await sb.storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })); return bucket === 'media' ? sb.storage.from('media').getPublicUrl(path).data.publicUrl : 'private:' + path; }
  async function upload(file, { secret, small, pdf }) {
    if (file.size > LIMIT) throw new Error('Berkas ini lebih dari 15 MB. Kecilkan dulu.');
    const bucket = secret ? 'private' : 'media', stem = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'berkas';
    const base = `${new Date().toISOString().slice(0, 7)}/${stem}-${crypto.randomUUID().slice(0, 8)}`;
    try {
      if (file.type === 'application/pdf') {
        if (!pdf) throw new Error('Bagian ini hanya menerima gambar.');
        const src = await put(bucket, base + '.pdf', file); return { src, path: src };
      }
      if (!file.type.startsWith('image/')) throw new Error(pdf ? 'Pakai gambar atau PDF.' : 'Pakai gambar JPG, PNG, atau WebP.');
      const large = await shrink(file, 1800), src = await put(bucket, `${base}.${large.ending}`, large.blob);
      const saved = { src, path: src, w: large.w, h: large.h };
      if (small && large.w > 800) { const copy = await shrink(file, 640); saved.small = await put(bucket, `${base}-sm.${copy.ending}`, copy.blob); }
      return small ? { src: saved.src, small: saved.small || '', w: saved.w, h: saved.h } : saved;
    } catch (error) { throw new Error(explain(error)); }
  }
  async function signed(value) {
    if (!value.startsWith('private:')) return webAddress(value);
    const { data } = await sb.storage.from('private').createSignedUrl(value.slice(8), 3600); return data?.signedUrl || '';
  }
  async function listFiles(bucket) {
    const files = [];
    for (const folder of must(await sb.storage.from(bucket).list('', { limit: 200 }))) {
      for (const file of must(await sb.storage.from(bucket).list(folder.name, { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } }))) files.push({ path: `${folder.name}/${file.name}`, name: file.name, size: file.metadata?.size || 0, at: file.created_at });
    }
    return files.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }
  const isCopy = name => /-sm\.(webp|jpg)$/.test(name), publicUrl = path => sb.storage.from('media').getPublicUrl(path).data.publicUrl;
  async function library({ sized, pdf }) {
    let files = [];
    try { files = await listFiles('media'); } catch (error) { toast(explain(error), 'bad'); }
    const dialog = $('ask'), names = new Set(files.map(file => file.path));
    return new Promise(resolve => {
      const done = value => { dialog.onclose = null; dialog.close(); resolve(value); };
      dialog.onclose = () => resolve(null);
      async function pick(src, path) {
        if (!sized) return done(src.startsWith('/') ? new URL(src, location.origin).href : src);
        const probe = new Image(); probe.src = src; await probe.decode().catch(() => {});
        const copy = path.replace(/\.(webp|jpg)$/, '-sm.$1');
        done({ src, small: names.has(copy) ? publicUrl(copy) : '', w: probe.naturalWidth, h: probe.naturalHeight });
      }
      const uploads = files.filter(file => !isCopy(file.name) && (pdf || !isPdf(file.name)));
      dialog.replaceChildren(h('h2', { id: 'askTitle', text: 'Pilih berkas' }),
        h('.library', {}, uploads.map(file => h('button', { type: 'button', title: file.name, 'aria-label': file.name, onclick: () => pick(publicUrl(file.path), file.path) }, isPdf(file.name) ? icon('doc') : h('img', { src: publicUrl(file.path), alt: '', loading: 'lazy' }))),
          sized && boot.images.map(name => h('button', { type: 'button', title: name, 'aria-label': name, onclick: () => done(name) }, h('img', { src: `/assets/img/${name}.webp`, alt: '', loading: 'lazy' }))),
          !uploads.length && !sized && h('p.muted', { text: 'Belum ada berkas yang diunggah.' })), h('.actions', {}, button('Batal', null, () => done(null))));
      dialog.setAttribute('aria-labelledby', 'askTitle'); dialog.showModal();
    });
  }

  // ---------- What can be edited ----------
  const F = (key, label, type = 'text', more = {}) => ({ key, label, type, ...more });
  const B = (key, label, type = 'text', more = {}) => ({ key, label, type, both: true, ...more });
  const half = { wide: false }, ICON = F('icon', 'Ikon', 'icon', half);
  const TECH = ['JavaScript', 'TypeScript', 'React', 'React Three Fiber', 'Next.js', 'PHP', 'Python', 'SQL', 'Supabase', 'Firebase', 'C++', 'ESP32', 'Sensor IoT', 'AI', 'Three.js', 'Blender', 'GSAP', 'Figma', 'Canva', 'Photoshop', 'Illustrator', 'Ibis Paint X', 'CapCut', 'After Effects', 'DaVinci Resolve', 'Remotion'];
  const slugs = () => state.docs.projects.value.map(p => [p.slug, text(p.title)]);
  const docSource = name => ({
    editable: () => state.content, load: async () => {}, items: () => state.docs[name].value, hidden: item => item.hidden === true,
    hide(item, value) { const copy = { ...item }; if (value) copy.hidden = true; else delete copy.hidden; return copy; },
    async put(item, old) { const list = [...this.items()], i = list.indexOf(old); if (i < 0) list[COLLECTIONS[name].top ? 'unshift' : 'push'](item); else list[i] = item; await saveDoc(name, list); },
    async drop(item) { await saveDoc(name, this.items().filter(entry => entry !== item)); },
    async order(list) { await saveDoc(name, list); }
  });
  const tableSource = table => ({
    editable: () => true, load: () => loadTable(table), items: () => state.tables[table] || [], hidden: item => !item.is_visible, hide: (item, value) => ({ ...item, is_visible: !value }),
    async put(item, old) {
      const row = Object.fromEntries(Object.entries(item).filter(([key]) => key !== 'id' && key !== 'created_at').map(([key, value]) => [key, value === '' && !COLLECTIONS[table].keepEmpty.includes(key) ? null : value]));
      const rows = must(old ? await sb.from(table).update(row).eq('id', old.id).select('id') : await sb.from(table).insert([row]).select('id'));
      if (!rows.length) throw new Error('Data ini tidak ditemukan lagi. Muat ulang halaman.');
      await loadTable(table);
    },
    async drop(item) { must(await sb.from(table).delete().eq('id', item.id)); await loadTable(table); },
    async order(list) { for (const result of await Promise.all(list.map((item, i) => item.sort_order === i ? null : sb.from(table).update({ sort_order: i }).eq('id', item.id)).filter(Boolean))) must(result); await loadTable(table); }
  });

  const PROJECT = [
    { title: 'Pengantar', note: 'Tampil di beranda, daftar karya, dan bagian atas halamannya.', fields: [
      B('title', 'Nama karya', 'text', { required: true, max: 80 }), F('slug', 'Alamat halaman', 'text', { required: true, pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, patternText: 'Pakai huruf kecil, angka, dan tanda hubung. Contoh: monitor-wifi', help: 'Bagian akhir alamat, misalnya relv.biz.id/karya/seps. Tidak bisa diubah setelah disimpan.', max: 60 }),
      B('kind', 'Bidang', 'text', { ...half, required: true, max: 60, placeholder: 'IoT & energi surya' }), B('year', 'Tahun', 'text', { ...half, required: true, max: 40, placeholder: '2025 - sekarang' }),
      B('role', 'Peran', 'text', { ...half, required: true, max: 100 }), B('status', 'Status', 'text', { ...half, max: 100, placeholder: 'Dalam pengembangan' }),
      B('summary', 'Ringkasan', 'area', { required: true, max: 320 }), F('image', 'Gambar utama', 'image', { help: 'Rasio mendatar paling pas. Tanpa gambar, sampulnya memakai ikon.' }), B('alt', 'Keterangan gambar', 'text', { max: 200, help: 'Jelaskan isi gambar untuk pembaca layar.' }),
      F('featured', 'Karya pilihan', 'toggle', { ...half, help: 'Tampil besar di beranda.' }), F('theme', 'Warna panel', 'select', { ...half, options: [['dark', 'Cokelat gelap'], ['gold', 'Emas'], ['maroon', 'Maroon'], ['cream', 'Krem']] }), { ...ICON, fallback: 'repo' },
      F('stack', 'Alat dan teknologi', 'tags', { suggest: TECH }), F('links', 'Tombol tautan', 'list', { one: 'Tautan', name: 'label', fields: [B('label', 'Tulisan tombol', 'text', { ...half, required: true }), F('url', 'Alamat', 'url', { ...half, required: true })] })] },
    { title: 'Cerita', note: 'Bagian yang kosong tidak ditampilkan.', fields: [
      B('case.lede', 'Kalimat pembuka', 'area', { max: 260 }), F('case.problem', 'Masalahnya', 'lines', { one: 'Paragraf', add: 'Tambah paragraf' }),
      F('case.process', 'Prosesnya', 'list', { one: 'Tahap', name: 'title', fields: [B('when', 'Waktu', 'text', half), B('title', 'Judul tahap', 'text', { ...half, required: true }), B('text', 'Penjelasan', 'area')] }),
      F('case.role', 'Peran saya', 'lines', { one: 'Peran', add: 'Tambah peran' }), B('case.lesson', 'Yang saya pelajari', 'area')] },
    { title: 'Cara kerja', fields: [B('case.how.intro', 'Pengantar', 'area', { rows: 2 }), F('case.how.flow', 'Alur', 'list', { one: 'Langkah', name: 'title', fields: [ICON, B('title', 'Judul', 'text', { ...half, required: true }), B('text', 'Penjelasan', 'area', { rows: 2 })] })] },
    { title: 'Hasil', note: 'Tulis angka yang bisa kamu buktikan.', fields: [
      F('case.results', 'Angka penting', 'list', { one: 'Angka', name: 'label', fields: [B('value', 'Angka', 'text', { ...half, required: true, placeholder: '10 detik' }), B('label', 'Keterangan', 'text', { ...half, required: true })] }),
      F('case.chart.hidden', 'Tampilkan grafik', 'toggle', { invert: true, help: 'Matikan untuk hasil yang belum boleh dipublikasikan.' }), B('case.chart.title', 'Judul grafik'), B('case.chart.note', 'Catatan grafik', 'area', { rows: 2 }),
      F('case.chart.bars', 'Batang grafik', 'list', { one: 'Batang', name: 'label', fields: [B('label', 'Nama', 'text', { ...half, required: true }), F('value', 'Nilai', 'number', half), B('text', 'Tulisan nilai', 'text', { ...half, placeholder: '12,5' }), F('best', 'Sorot sebagai yang terbaik', 'toggle', half)] })] },
    { title: 'Galeri', fields: [
      F('case.gallery', 'Gambar', 'list', { one: 'Gambar', name: 'caption', fields: [F('image', 'Gambar', 'image', { required: true }), B('alt', 'Keterangan gambar', 'text', half), B('caption', 'Tulisan di bawah gambar', 'text', half)] }),
      B('case.galleryNote', 'Catatan galeri', 'text', { placeholder: 'Semua nama dan angka adalah data contoh.' }), B('case.credit', 'Sumber dan kredit'),
      F('case.swatches', 'Warna karya', 'list', { one: 'Warna', name: 'name', fields: [B('name', 'Nama', 'text', { ...half, required: true }), F('hex', 'Kode warna', 'text', { ...half, required: true, pattern: /^#[0-9a-f]{6}$/i, patternText: 'Tulis seperti #FFB800' })] })] }];
  const COLLECTIONS = {
    projects: { route: 'karya', title: 'Karya', one: 'karya', icon: 'repo', source: docSource('projects'), groups: PROJECT, id: item => item.slug, name: item => text(item.title), meta: item => [text(item.kind), text(item.year)].filter(Boolean).join(', '), image: item => item.image, both: true,
      marks: item => [item.featured && ['Pilihan', 'star'], !item.image && ['Belum ada gambar', 'alert']], page: item => '/karya/' + item.slug,
      tidy(item) {
        const story = item.case || {}, empty = value => value === '' || value === null || value === false || (Array.isArray(value) && !value.length);
        if (!story.how?.flow?.length) delete story.how; if (!story.chart?.bars?.length) delete story.chart; else if (!story.chart.hidden) delete story.chart.hidden;
        for (const key of ['problem', 'role']) story[key] = (story[key] || []).filter(line => text(line));
        for (const key of Object.keys(story)) if (empty(story[key])) delete story[key];
        item.case = story; return item;
      } },
    achievements: { route: 'prestasi', title: 'Prestasi', one: 'prestasi', icon: 'trophy', top: true, source: docSource('achievements'), id: (item, i) => String(i + 1), name: item => text(item.title), meta: item => [text(item.result), text(item.by), text(item.year)].filter(Boolean).join(', '), image: item => item.proof, both: true, page: () => '/ringkasan',
      marks: item => [!item.proof && ['Belum ada bukti', 'alert']],
      groups: [{ title: 'Prestasi', fields: [B('result', 'Hasil', 'text', { ...half, required: true, suggest: ['Juara 1', 'Juara 2', 'Juara 3', 'Harapan I', 'Harapan II', 'Terpilih', 'Finalis'], max: 40 }), F('year', 'Tahun', 'text', { ...half, required: true, pattern: /^\d{4}$/, patternText: 'Tulis empat angka, misalnya 2026' }), B('title', 'Nama lomba atau penghargaan', 'text', { required: true, max: 140 }), B('by', 'Penyelenggara dan keterangan', 'text', { required: true, max: 200 }), F('proof', 'Sertifikat atau foto bukti', 'file', { help: 'Gambar atau PDF. Pastikan orang lain di foto sudah mengizinkan. Tutup dulu nomor identitas dan alamat bila ada, karena berkas ini tampil untuk umum.' })] }] },
    journey: { route: 'perjalanan', title: 'Perjalanan', one: 'masa', icon: 'school', source: docSource('journey'), id: item => item.key, name: item => text(item.title), meta: item => text(item.year), both: true, page: () => '/#education', extra: ['peta', 'Peta perjalanan', 'map'],
      tidy(item) { item.key ||= 'masa-' + Date.now().toString(36); for (const key of ['achievements', 'orgs']) item[key] = item[key].filter(line => text(line)); return item; },
      groups: [{ title: 'Masa', fields: [B('title', 'Tempat', 'text', { ...half, required: true }), B('year', 'Tahun', 'text', { ...half, required: true, placeholder: '2026 - sekarang' }), ICON, B('summary', 'Ringkasan', 'area', { required: true })] }, { title: 'Detail', fields: [F('achievements', 'Prestasi dan peran', 'lines', { one: 'Prestasi', add: 'Tambah prestasi' }), F('orgs', 'Organisasi dan kegiatan', 'lines', { one: 'Kegiatan', add: 'Tambah kegiatan' }), F('certs', 'Sertifikat', 'list', { one: 'Sertifikat', name: 'title', fields: [B('title', 'Judul', 'text', { required: true }), F('url', 'Berkas', 'file', { required: true })] })] }] },
    skills: { route: 'keahlian', title: 'Keahlian', one: 'kelompok keahlian', icon: 'layers', source: docSource('skills'), id: (item, i) => String(i + 1), name: item => text(item.title), meta: item => item.tools.join(', '), both: true, page: () => '/#skills',
      groups: [{ title: 'Kelompok keahlian', fields: [B('title', 'Nama', 'text', { ...half, required: true }), ICON, F('tools', 'Alat', 'tags', { suggest: TECH })] }] },
    portfolio_gallery: { route: 'arsip', title: 'Arsip & sertifikat', one: 'arsip', icon: 'award', source: tableSource('portfolio_gallery'), id: item => String(item.id), name: item => item.title, meta: item => `${{ projects: 'Proyek', certificates: 'Sertifikat', awards: 'Prestasi' }[item.category]}, ${item.sub_category}`, image: item => item.image_url, keepEmpty: ['title', 'sub_category', 'description'], filter: ['category', [['', 'Semua'], ['awards', 'Prestasi'], ['certificates', 'Sertifikat'], ['projects', 'Proyek']]], page: () => '/#gallery',
      marks: item => [!item.image_url && ['Belum ada gambar', 'alert']], start: { is_visible: true, sort_order: 0 },
      groups: [{ title: 'Arsip', fields: [F('category', 'Jenis', 'select', { ...half, options: [['certificates', 'Sertifikat'], ['awards', 'Prestasi'], ['projects', 'Proyek']] }), F('sub_category', 'Label', 'text', { ...half, required: true, placeholder: 'Pelatihan, 2026' }), F('title', 'Judul', 'text', { required: true }), F('description', 'Penjelasan', 'area', { required: true }), F('image_url', 'Gambar', 'imageurl'), F('detail_url', 'Dokumen lengkap', 'file', { help: 'Opsional. Gambar atau PDF.' }), F('github_url', 'Tautan kode', 'url', half), F('live_url', 'Tautan demo', 'url', half)] }] },
    testimonials: { route: 'testimoni', title: 'Pengalaman klien', one: 'pengalaman klien', icon: 'users', source: tableSource('testimonials'), fixed: true, id: item => String(item.id), name: item => item.project_title, meta: item => [item.customer_name, item.category, money(item.price)].join(', '), image: item => item.project_proof, keepEmpty: ['customer_name', 'project_title', 'category'], page: () => '/#testimonials',
      marks: item => [item.project_proof && !item.public_proof_approved && ['Gambar belum disetujui', 'alert']], start: { is_visible: true, proof_type: 'image' },
      groups: [{ title: 'Tampil di situs', fields: [F('customer_name', 'Nama klien', 'text', { ...half, required: true, help: 'Pakai nama samaran bila klien belum memberi izin.' }), F('category', 'Kategori', 'text', { ...half, required: true, suggest: ['Web Development', 'Design', 'IoT', 'Data Science', 'Video Editing', 'Other'] }), F('project_title', 'Nama proyek', 'text', { required: true }), F('project_proof', 'Gambar hasil', 'imageurl'), F('public_proof_approved', 'Klien mengizinkan gambar hasil ditampilkan', 'toggle'), F('project_link', 'Tautan proyek', 'url', half), F('demo_video_url', 'Tautan video', 'url', half)] },
        { title: 'Catatan pribadi', note: 'Hanya kamu yang bisa melihat bagian ini.', fields: [F('price', 'Harga (rupiah)', 'number', half), F('transaction_date', 'Tanggal transaksi', 'date', half), F('transfer_proof', 'Bukti transfer', 'private'), F('chat_screenshot', 'Tangkapan layar obrolan', 'private')] }] }
  };
  const REST = [['skills', 'Keahlian'], ['achievements', 'Prestasi'], ['education', 'Perjalanan'], ['gallery', 'Arsip'], ['github', 'GitHub'], ['contact', 'Kontak']];
  const PAGES = {
    beranda: { doc: 'site', title: 'Beranda', icon: 'home', page: '/', groups: [
      { title: 'Pembuka', fields: [B('intro', 'Perkenalan', 'area', { required: true, max: 320 }), F('photo', 'Foto', 'image', { help: 'Pakai foto PNG atau WebP tanpa latar supaya matahari tampil di belakangmu. Kosongkan untuk foto yang sekarang.' }), F('orbit', 'Planet di sekitar foto', 'list', { one: 'Planet', name: 'label', help: 'Enam planet pertama yang tampil.', fields: [B('label', 'Nama', 'text', { ...half, required: true, max: 24 }), ICON, F('target', 'Menuju', 'select', { options: () => [...slugs(), ...REST] })] }), F('ribbon', 'Pita berjalan', 'list', { one: 'Bidang', name: 'label', fields: [B('label', 'Nama', 'text', { ...half, required: true, max: 30 }), ICON] })] },
      { title: 'Kalimat pengantar', fields: [B('featured_text', 'Karya pilihan', 'area', { rows: 2 }), B('achievements_text', 'Prestasi', 'area', { rows: 2 }), B('archive_text', 'Arsip & sertifikat', 'area', { rows: 2 }), B('skills_text', 'Keahlian', 'area', { rows: 2 })] },
      { title: 'Bagian yang tampil', fields: [F('hide', 'Nyalakan atau matikan', 'checks', { options: [['ribbon', 'Pita berjalan'], ['archive', 'Arsip & sertifikat'], ['github', 'Semesta commit'], ['testimonials', 'Pengalaman klien'], ['guestbook', 'Buku tamu']] })] },
      { title: 'Di hasil pencarian Google', fields: [B('title', 'Judul', 'text', { required: true, max: 70, help: 'Sekitar 60 huruf supaya tidak terpotong.' }), B('description', 'Deskripsi', 'area', { required: true, max: 170, help: 'Sekitar 155 huruf.' }), F('google_verification', 'Kode verifikasi Google', 'text', { help: 'Dari Google Search Console, cara Tag HTML. Salin hanya isi content-nya.' })] }] },
    kontak: { doc: 'site', title: 'Kontak & tautan', icon: 'mail', page: '/#contact', groups: [
      { title: 'Ajakan', fields: [B('contact_title', 'Judul', 'text', { required: true }), B('contact_text', 'Penjelasan', 'area', { required: true })] },
      { title: 'Kontak', fields: [F('email', 'Email', 'email', { ...half, required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternText: 'Alamat email belum lengkap.' }), F('whatsapp', 'Nomor WhatsApp', 'text', { ...half, required: true, pattern: /^[1-9]\d{8,14}$/, patternText: 'Tulis angka saja dengan kode negara, misalnya 6281234567890' }), B('whatsapp_text', 'Pesan awal WhatsApp', 'area', { rows: 5 }), F('github', 'GitHub', 'url', { ...half, required: true }), F('instagram', 'Instagram', 'url', { ...half, required: true }), F('linkedin', 'LinkedIn', 'url', { ...half, required: true }), B('place', 'Lokasi', 'text', half)] }] },
    peta: { doc: 'site', title: 'Peta perjalanan', icon: 'map', page: '/#education', parent: 'perjalanan', groups: [{ title: 'Peta', fields: [B('journey_text', 'Pengantar', 'area', { rows: 2 }), F('stops', 'Perhentian', 'list', { one: 'Perhentian', name: 'title', help: 'Matahari kecil berjalan sesuai urutan ini. Peta tampil bila ada dua perhentian atau lebih.', fields: [F('city', 'Kota', 'select', { ...half, options: boot.cities.map(city => [city, city]) }), B('when', 'Waktu', 'text', half), ICON, B('title', 'Judul', 'text', { ...half, required: true }), B('text', 'Penjelasan', 'area', { rows: 2 })] })] }] },
    cv: { doc: 'cv', title: 'CV & ringkasan', icon: 'doc', page: '/ringkasan', groups: [
      { title: 'Profil', fields: [B('headline', 'Kalimat utama', 'area', { required: true, rows: 2 }), B('profile', 'Profil', 'area', { required: true }), F('facts', 'Fakta singkat', 'list', { one: 'Fakta', name: 'label', fields: [B('label', 'Label', 'text', { ...half, required: true }), ICON, B('value', 'Isi', 'text', { required: true })] })] },
      { title: 'Tiga karya terbaik', fields: [F('works', 'Karya', 'list', { one: 'Karya', name: 'slug', fields: [F('slug', 'Karya', 'select', { options: slugs }), B('why', 'Alasan dipilih', 'area', { rows: 2 }), B('point', 'Bukti utamanya', 'area', { rows: 2 })] })] },
      { title: 'Pengalaman', fields: [F('leadership', 'Memimpin', 'list', { one: 'Peran', name: 'title', fields: [B('title', 'Peran', 'text', { required: true }), B('by', 'Tempat', 'text', half), B('year', 'Tahun', 'text', half)] }), F('education', 'Pendidikan', 'list', { one: 'Pendidikan', name: 'title', fields: [B('title', 'Program atau sekolah', 'text', { required: true }), B('by', 'Tempat', 'text', half), B('year', 'Tahun', 'text', half)] })] },
      { title: 'Berkas PDF', note: 'Setelah mengubah isi, buka halaman CV, cetak ke PDF, lalu unggah di sini.', fields: [F('cv_id', 'CV Indonesia', 'file', { help: 'Kosongkan untuk memakai PDF bawaan.' }), F('cv_en', 'CV Inggris', 'file')] }] }
  };

  // ---------- Frame ----------
  const MENU = [['', [['', 'Ringkasan', 'gauge']]], ['Isi situs', [['beranda', 'Beranda', 'home'], ['karya', 'Karya', 'repo'], ['prestasi', 'Prestasi', 'trophy'], ['perjalanan', 'Perjalanan', 'school'], ['keahlian', 'Keahlian', 'layers'], ['cv', 'CV & ringkasan', 'doc'], ['kontak', 'Kontak & tautan', 'mail']]], ['Arsip & pengunjung', [['arsip', 'Arsip & sertifikat', 'award'], ['testimoni', 'Pengalaman klien', 'users'], ['buku-tamu', 'Buku tamu', 'inbox']]], ['Kelola', [['berkas', 'Berkas', 'folder'], ['riwayat', 'Riwayat', 'history'], ['akun', 'Akun', 'settings']]]];
  function drawMenu(active) {
    const waiting = (state.tables.guestbook || []).filter(row => !row.is_approved).length;
    $('side').replaceChildren(h('a.logo', { href: '#/', 'aria-label': 'Dashboard, ringkasan' }, (() => { const svg = document.querySelector('.dash-bar .logo svg').cloneNode(true); return svg; })()),
      ...MENU.map(([title, links]) => h('.side-group', {}, title && h('p', { text: title }), h('ul', {}, links.map(([route, label, name]) => h('li', {}, h('a', { href: '#/' + route, 'aria-current': route === active ? 'page' : null }, icon(name), h('span', { text: label }), route === 'buku-tamu' && waiting > 0 && h('b', { text: waiting, 'aria-label': waiting + ' menunggu' }))))))),
      h('.side-foot', {}, h('a', { href: '/', target: '_blank', rel: 'noopener' }, icon('external'), h('span', { text: 'Buka situs' })), h('button', { type: 'button', onclick: async () => { if (!await mayLeave()) return; await sb.auth.signOut(); } }, icon('logout'), h('span', { text: 'Keluar' }))));
  }
  const closeMenu = () => { document.body.classList.remove('menu-open'); $('menuButton').setAttribute('aria-expanded', 'false'); $('menuButton').setAttribute('aria-label', 'Buka menu'); };
  $('menuButton').addEventListener('click', () => { const open = document.body.classList.toggle('menu-open'); $('menuButton').setAttribute('aria-expanded', String(open)); $('menuButton').setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu'); if (open) $('side').querySelector('[aria-current]')?.focus(); });
  $('side').addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.classList.contains('menu-open')) { closeMenu(); $('menuButton').focus(); } });
  const head = (title, note, ...actions) => h('header.dash-head', {}, h('div', {}, h('h1', { text: title }), note && h('p', { text: note })), actions.filter(Boolean).length ? h('.dash-actions', {}, actions) : null);
  const missing = () => state.content ? null : h('.dash-note', {}, icon('alert'), h('p', {}, h('strong', { text: 'Bagian ini belum bisa disimpan. ' }), 'Jalankan migrations/005_dashboard_content.sql di Supabase SQL Editor, lalu muat ulang halaman ini.'));
  const seeSite = page => h('a.button.small', { href: page, target: '_blank', rel: 'noopener' }, icon('external'), h('span', { text: 'Lihat di situs' }));
  const PUBLISHED = 'Tersimpan. Situs memperbarui diri dalam sekitar 5 menit.';

  // ---------- Overview ----------
  async function overview() {
    const [book, clients, seps, assistant, history, archive] = await Promise.allSettled([loadTable('guestbook'), loadTable('testimonials'), sb.from('seps_live').select('recorded_at').limit(1), fetch('/api/chat.php').then(r => r.json()), sb.from('site_content_history').select('id').limit(1), loadTable('portfolio_gallery')]);
    const waiting = (book.value || []).filter(row => !row.is_approved).length, docs = state.docs, tasks = [];
    const shown = list => list.filter(item => !item.hidden), proofless = shown(docs.achievements.value).filter(item => !item.proof), bare = shown(docs.projects.value).filter(item => !item.image);
    const old = (clients.value || []).filter(row => [row.transfer_proof, row.chat_screenshot].some(value => value && !value.startsWith('private:')));
    if (!state.content) tasks.push(['database', 'Aktifkan penyimpanan dashboard', 'Jalankan migrasi 005 di Supabase supaya isi situs dan berkas bisa disimpan.', null]);
    if (waiting) tasks.push(['inbox', `${waiting} pesan buku tamu menunggu`, 'Baca dulu sebelum tampil di situs.', '#/buku-tamu', 'Baca pesan']);
    if (proofless.length) tasks.push(['award', `${proofless.length} prestasi belum punya bukti`, proofless.map(item => text(item.title)).join('; ') + '.', '#/prestasi', 'Tambah bukti']);
    if (bare.length) tasks.push(['image', `${bare.length} karya belum punya gambar`, bare.map(item => text(item.title)).join(', ') + '.', '#/karya', 'Tambah gambar']);
    if (old.length && state.content) tasks.push(['key', `${old.length} bukti klien masih di tempat lama`, 'Berkas di Cloudinary bisa dibuka siapa pun yang punya tautannya.', () => moveProofs(old), 'Pindahkan']);
    const hour = new Date().getHours(), greet = hour < 4 ? 'Selamat malam' : hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
    const reading = seps.value?.data?.[0], age = reading ? (Date.now() - new Date(reading.recorded_at)) / 6e4 : null, noTable = !!seps.value?.error;
    const conditions = [['database', 'Isi situs', state.content ? 'Tersimpan di Supabase' : 'Memakai berkas bawaan', state.content], ['zap', 'SEPS', noTable ? 'Simulasi. Migrasi 004 belum dijalankan' : age === null ? 'Simulasi. Alat belum mengirim data' : age < 5 ? 'Alat sedang mengirim data' : `Simulasi. Terakhir ${TIME.format(new Date(reading.recorded_at))}`, !noTable],
      ['bot', 'Asisten dan buku tamu', assistant.value?.ready ? 'Siap dipakai pengunjung' : 'Kunci di Vercel belum lengkap', !!assistant.value?.ready]];
    const changed = Object.entries(docs).filter(([, doc]) => doc.stamp).sort((a, b) => b[1].stamp.localeCompare(a[1].stamp)).slice(0, 4);
    drawMenu('');
    main.replaceChildren(h('header.welcome', {}, h('.welcome-sky', { 'aria-hidden': 'true' }, h('span.rays'), h('span.sun')), h('div', {}, h('h1', { text: `${greet}, Farel` }), h('p', { text: tasks.length ? `${tasks.length} hal menunggu di bawah ini.` : 'Semua sudah beres. Situsmu siap dikunjungi.' }), h('.actions', {}, h('a.button.primary', { href: '#/prestasi/baru' }, icon('plus'), h('span', { text: 'Tambah prestasi' })), h('a.button', { href: '#/karya/baru' }, icon('plus'), h('span', { text: 'Tambah karya' })), h('a.button', { href: '/', target: '_blank', rel: 'noopener' }, icon('external'), h('span', { text: 'Buka situs' }))))),
      tasks.length ? h('section.tasks', {}, h('h2', { text: 'Perlu dilengkapi' }), h('ul', {}, tasks.map(([name, title, note, go, label]) => h('li', {}, h('span.disc', {}, icon(name)), h('div', {}, h('h3', { text: title }), h('p', { text: note })), typeof go === 'function' ? button(label, null, event => busy(event.currentTarget, go)) : go && h('a.button.small', { href: go, text: label }))))) : '',
      h('.overview-grid', {}, h('section', {}, h('h2', { text: 'Kondisi situs' }), h('dl.conditions', {}, conditions.map(([name, label, value, good]) => h('div', { class: good ? 'good' : 'wait' }, h('dt', {}, icon(name), label), h('dd', { text: value }))))),
        h('section', {}, h('h2', { text: 'Isi saat ini' }), h('dl.counts', {}, [['Karya', docs.projects.value.length, 'karya'], ['Prestasi', docs.achievements.value.length, 'prestasi'], ['Arsip', (archive.value || []).length, 'arsip'], ['Klien', (clients.value || []).length, 'testimoni']].map(([label, value, route]) => h('div', {}, h('dt', {}, h('a', { href: '#/' + route, text: label })), h('dd', { text: value })))), changed.length ? h('p.muted', { text: 'Terakhir diubah: ' + changed.map(([name, doc]) => `${DOC_NAMES[name]} (${TIME.format(new Date(doc.stamp))})`).join(', ') + '.' }) : null)));
  }
  const DOC_NAMES = { projects: 'Karya', achievements: 'Prestasi', journey: 'Perjalanan', skills: 'Keahlian', cv: 'CV & ringkasan', site: 'Beranda & kontak' };
  async function moveProofs(rows) {
    if (!await ask('Pindahkan bukti klien?', `Bukti transfer dan obrolan dari ${rows.length} klien disalin ke penyimpanan pribadi. Setelah itu, hapus berkas aslinya di Cloudinary supaya tautan lamanya mati.`, 'Pindahkan', 'good')) return;
    let moved = 0;
    for (const row of rows) for (const key of ['transfer_proof', 'chat_screenshot']) {
      const value = row[key]; if (!value || value.startsWith('private:')) continue;
      const response = await fetch(value); if (!response.ok) throw new Error('Satu berkas lama tidak bisa diambil: ' + row.project_title);
      const blob = await response.blob(), saved = await upload(new File([blob], key.replace('_', '-') + '.webp', { type: blob.type }), { secret: true, pdf: true });
      must(await sb.from('testimonials').update({ [key]: saved.path }).eq('id', row.id)); moved++;
    }
    toast(`${moved} berkas dipindahkan. Hapus berkas aslinya di Cloudinary.`); await route();
  }

  // ---------- Lists ----------
  async function listView(name) {
    const type = COLLECTIONS[name], source = type.source; await source.load();
    let rows = [...source.items()], find = '', kind = '', moved = false;
    const list = h('ul.rows'), empty = h('p.empty-list', { hidden: true }), can = source.editable();
    const bar = h('.save-bar', { hidden: true }, h('p', { text: 'Urutan belum disimpan.' }), h('.actions', {}, button('Batal', null, () => { rows = [...source.items()]; setMoved(false); draw(); }), button('Simpan urutan', 'save', event => busy(event.currentTarget, async () => { await source.order(rows); rows = [...source.items()]; setMoved(false); draw(); toast(PUBLISHED); }), '.primary')));
    const setMoved = value => { moved = value; state.dirty = value; bar.hidden = !value; };
    const move = (from, to, focus) => { rows.splice(to, 0, rows.splice(from, 1)[0]); setMoved(true); draw(); if (focus) (list.children[to]?.querySelector(`[data-move=${focus}]:not(:disabled)`) || list.children[to]?.querySelector('[data-move]:not(:disabled)'))?.focus(); };
    let dragged = -1;
    function draw() {
      const free = !type.fixed && can && !find && !kind;
      const shown = rows.map((item, i) => [item, i]).filter(([item]) => (!kind || item[type.filter[0]] === kind) && (!find || (type.name(item) + ' ' + type.meta(item)).toLowerCase().includes(find)));
      empty.hidden = shown.length > 0; empty.textContent = rows.length ? 'Tidak ada yang cocok.' : `Belum ada ${type.one}. Tambahkan yang pertama.`;
      list.replaceChildren(...shown.map(([item, i]) => {
        const hidden = source.hidden(item), title = type.name(item), picture = type.image && type.image(item), address = picture && imageSource(picture), at = source.items().indexOf(item);
        return h('li' + (hidden ? '.is-hidden' : ''), { draggable: free ? 'true' : null, ondragstart: event => { dragged = i; event.dataTransfer.effectAllowed = 'move'; event.currentTarget.classList.add('drag'); }, ondragend: event => event.currentTarget.classList.remove('drag'), ondragover: event => { if (dragged >= 0) event.preventDefault(); }, ondrop: event => { event.preventDefault(); if (dragged >= 0 && dragged !== i) move(dragged, i); dragged = -1; } },
          free && h('span.grip', { 'aria-hidden': 'true' }, icon('grip')),
          type.image && h('span.thumb', {}, address && !isPdf(address) ? h('img', { src: address, alt: '', loading: 'lazy' }) : icon(address ? 'doc' : text(item.icon) || type.icon)),
          h('.row-text', {}, h('h2', {}, h('a', { href: `#/${type.route}/${encodeURIComponent(type.id(item, at))}`, text: title || 'Tanpa judul' })), h('p', { text: type.meta(item) }), h('ul.marks', {}, hidden && h('li', {}, icon('hide'), 'Disembunyikan'), (type.marks?.(item) || []).filter(Boolean).map(([label, name]) => h('li' + (name === 'alert' ? '.todo' : ''), {}, icon(name), label)))),
          h('.row-tools', {}, h('a.button.small.edit', { href: `#/${type.route}/${encodeURIComponent(type.id(item, at))}`, 'aria-label': 'Edit ' + title }, icon('pen'), h('span', { text: 'Edit' })), free && [iconButton('Naikkan ' + title, 'up', () => move(i, i - 1, 'up'), { disabled: i === 0, 'data-move': 'up' }), iconButton('Turunkan ' + title, 'down', () => move(i, i + 1, 'down'), { disabled: i === rows.length - 1, 'data-move': 'down' })],
            can && iconButton((hidden ? 'Tampilkan ' : 'Sembunyikan ') + title, hidden ? 'hide' : 'show', event => { if (moved) return toast('Simpan atau batalkan urutannya dulu.', 'bad'); return busy(event.currentTarget, async () => { await source.put(source.hide(item, !hidden), item); rows = [...source.items()]; draw(); toast(hidden ? `${title} ditampilkan lagi.` : `${title} disembunyikan.`); }); }, { 'aria-pressed': String(!hidden) })));
      }));
    }
    const tools = h('.list-tools', {}, rows.length > 5 && h('label.search', {}, icon('search'), h('input', { type: 'search', placeholder: `Cari ${type.title.toLowerCase()}`, 'aria-label': `Cari ${type.title.toLowerCase()}`, oninput: event => { find = event.target.value.toLowerCase().trim(); draw(); } })),
      type.filter && h('.segments', { role: 'group', 'aria-label': 'Saring' }, type.filter[1].map(([value, label]) => h('button', { type: 'button', 'aria-pressed': String(value === kind), onclick: event => { kind = value; event.currentTarget.parentElement.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node === event.currentTarget))); draw(); }, text: label }))));
    draw();
    main.replaceChildren(...[head(type.title, type.fixed ? '' : 'Urutan di sini sama dengan urutan di situs.', type.extra && h('a.button.small', { href: '#/' + type.extra[0] }, icon(type.extra[2]), h('span', { text: type.extra[1] })), seeSite(type.page({}).replace('/undefined', '')), can && h('a.button.small.primary', { href: `#/${type.route}/baru` }, icon('plus'), h('span', { text: `Tambah ${type.one}` }))),
      can ? null : missing(), tools, list, empty, bar].filter(Boolean));
  }

  // ---------- Editors ----------
  function editor({ title, back, groups, draft, both, canSave, save, remove, page, previewBody, note }) {
    let lang = 'id';
    const status = h('p', { role: 'status', text: '' }), changed = () => { if (!state.dirty) { state.dirty = true; status.textContent = 'Ada perubahan yang belum disimpan.'; } };
    const body = form({ groups, draft, lang, upload, library, signed, changed });
    const languages = both && h('.segments', { role: 'group', 'aria-label': 'Bahasa isian' }, [['id', 'Indonesia'], ['en', 'Inggris']].map(([value, label]) => h('button', { type: 'button', 'aria-pressed': String(value === lang), text: label, onclick: event => { lang = value; body.setLang(value); event.currentTarget.parentElement.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node === event.currentTarget))); } })));
    const submit = h('button.button.small.primary', { type: 'button', disabled: !canSave, onclick: () => run() }, icon('save'), h('span', { text: 'Simpan' }));
    async function run() {
      if (submit.disabled) return;
      if (main.querySelector('.drop-busy')) return toast('Tunggu sampai unggahannya selesai.', 'bad');
      if (!body.validate()) return toast('Masih ada bagian yang perlu diperbaiki.', 'bad');
      await busy(submit, async () => { await save(clean(draft)); state.dirty = false; status.textContent = ''; toast(PUBLISHED); if (location.hash !== here) return; if (back) location.hash = back; else await route(); });
    }
    editor.save = run;
    main.replaceChildren(...[back && h('a.back', { href: back }, icon('left'), 'Kembali'), head(title, note, page && seeSite(page)), canSave ? null : missing(),
      groups.length > 2 && h('nav.jump', { 'aria-label': 'Bagian formulir' }, groups.map((group, i) => h('button', { type: 'button', text: group.title, onclick: () => { const target = $('group' + i); target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); target.querySelector('input, textarea, select, button')?.focus({ preventScroll: true }); } }))),
      body.node, remove && h('.danger-zone', {}, button('Hapus', 'trash', event => { const node = event.currentTarget; return busy(node, async () => { if (!await ask('Hapus ini?', remove.message, 'Hapus')) return; await remove.run(); state.dirty = false; toast('Sudah dihapus.'); location.hash = back; }); }, '.danger')),
      h('.save-bar', {}, languages, status, h('.actions', {}, previewBody && button('Pratinjau', 'show', event => busy(event.currentTarget, () => preview(previewBody(clean(structuredClone(draft))), lang))), submit))].filter(Boolean));
  }
  document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && main.querySelector('.form')) { event.preventDefault(); if (!$('ask').open && !$('preview').open) editor.save(); } });

  async function itemView(name, key) {
    const type = COLLECTIONS[name], source = type.source; await source.load();
    const items = source.items(), old = key === 'baru' ? null : items.find((item, i) => type.id(item, i) === key), back = '#/' + type.route;
    if (key !== 'baru' && !old) { main.replaceChildren(h('a.back', { href: back }, icon('left'), 'Kembali'), head('Tidak ditemukan', 'Isi ini mungkin sudah dihapus atau berpindah urutan.')); return; }
    const draft = structuredClone(old || type.start || {}), tidy = value => type.tidy ? type.tidy(value) : value;
    const groups = name !== 'projects' ? type.groups : type.groups.map((group, i) => i ? group : { ...group, fields: group.fields.map(field => field.key === 'slug' ? { ...field, locked: !!old, check: value => !old && items.some(item => item.slug === value) ? 'Alamat ini sudah dipakai karya lain.' : '' } : field) });
    editor({ title: old ? type.name(old) || 'Tanpa judul' : `Tambah ${type.one}`, back, groups, draft, both: type.both, canSave: source.editable(), page: old && !source.hidden(old) ? type.page(old) : null, note: old && source.hidden(old) ? 'Sedang disembunyikan dari situs.' : '',
      save: value => source.put(tidy(value), old),
      remove: old && source.editable() ? { message: `"${type.name(old)}" hilang dari situs.${type.both ? ' Isinya masih bisa dikembalikan lewat Riwayat.' : ' Ini tidak bisa dibatalkan.'}`, run: () => source.drop(old) } : null,
      previewBody: type.both && (value => { const item = { ...tidy(value) }; delete item.hidden; const list = items.filter(entry => entry === old || !entry.hidden).map(entry => entry === old ? item : entry); if (!old) list[type.top ? 'unshift' : 'push'](item); return { name, value: list, path: type.page(item) }; }) });
  }
  function pageView(name) {
    const page = PAGES[name], doc = state.docs[page.doc], draft = structuredClone(doc.value);
    editor({ title: page.title, back: page.parent ? '#/' + page.parent : null, groups: page.groups, draft, both: true, canSave: state.content, page: page.page, save: value => saveDoc(page.doc, value), previewBody: value => ({ name: page.doc, value, path: page.page }) });
    if (name === 'cv') main.querySelector('.dash-actions').prepend(h('a.button.small', { href: '/cv', target: '_blank', rel: 'noopener' }, icon('doc'), h('span', { text: 'Buka CV untuk dicetak' })));
  }
  async function preview({ name, value, path }, lang) {
    const [address, anchor] = path.split('#'), english = { '/': '/en', '/ringkasan': '/en/summary' };
    const target = lang === 'en' ? english[address] || address.replace('/karya/', '/en/work/') : address;
    const { data } = await sb.auth.getSession();
    const response = await fetch('/api/preview.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': data.session.access_token }, body: JSON.stringify({ name, value, path: target }) });
    const html = await response.text(); if (!response.ok && response.status !== 404) throw new Error(html.slice(0, 200)); if (response.status === 404) throw new Error('Isi dulu alamat halamannya.');
    const dialog = $('preview'), frame = h('iframe', { title: 'Pratinjau', sandbox: 'allow-same-origin' });
    frame.addEventListener('load', () => { if (anchor) frame.contentDocument?.getElementById(anchor)?.scrollIntoView(); });
    frame.srcdoc = html;
    const size = (label, name, width) => h('button', { type: 'button', 'aria-pressed': String(!width), onclick: event => { frame.style.width = width; event.currentTarget.parentElement.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node === event.currentTarget))); } }, icon(name), h('span', { text: label }));
    dialog.replaceChildren(h('.preview-bar', {}, h('p', {}, h('strong', { text: 'Pratinjau' }), h('span', { text: ' Belum disimpan. Animasi tidak berjalan di sini.' })), h('.segments', { role: 'group', 'aria-label': 'Ukuran layar' }, size('Laptop', 'monitor', ''), size('HP', 'phone', '390px')), iconButton('Tutup pratinjau', 'close', () => dialog.close())), h('.preview-stage', {}, frame));
    dialog.showModal();
  }

  // ---------- Guestbook ----------
  async function guestbookView() {
    await loadTable('guestbook'); let waiting = state.tables.guestbook.some(row => !row.is_approved);
    const list = h('ul.messages'), tabs = h('.segments', { role: 'group', 'aria-label': 'Status pesan' });
    async function change(row, values) { must(values ? await sb.from('guestbook').update(values).eq('id', row.id) : await sb.from('guestbook').delete().eq('id', row.id)); await loadTable('guestbook'); drawMenu('buku-tamu'); draw(); }
    function draw() {
      const all = state.tables.guestbook, rows = all.filter(row => row.is_approved !== waiting);
      tabs.replaceChildren(...[[true, 'Menunggu'], [false, 'Tampil di situs']].map(([value, label]) => h('button', { type: 'button', 'aria-pressed': String(value === waiting), text: `${label} (${all.filter(row => row.is_approved !== value).length})`, onclick: () => { waiting = value; draw(); } })));
      list.replaceChildren(...rows.length ? rows.map(row => h('li', {}, h('.stars', { role: 'img', 'aria-label': `${row.rating} dari 5 bintang` }, Array.from({ length: 5 }, (_, i) => h('span', { class: i < row.rating ? 'on' : '' }, icon('star')))), h('p', { text: row.message }), h('p.muted', { text: `${row.name}, ${TIME.format(new Date(row.created_at))}` }),
        h('.actions', {}, button(row.is_approved ? 'Sembunyikan' : 'Tampilkan', row.is_approved ? 'hide' : 'check', event => busy(event.currentTarget, async () => { await change(row, { is_approved: !row.is_approved }); toast(row.is_approved ? 'Pesan disembunyikan.' : 'Pesan tampil di buku tamu.'); }), row.is_approved ? '' : '.primary'), button('Hapus', 'trash', event => { const node = event.currentTarget; return busy(node, async () => { if (await ask('Hapus pesan ini?', `Pesan dari ${row.name} dihapus selamanya.`, 'Hapus')) { await change(row, null); toast('Pesan dihapus.'); } }); })))) : [h('li.empty-list', { text: waiting ? 'Tidak ada pesan yang menunggu.' : 'Belum ada pesan yang tampil.' })]);
    }
    draw(); main.replaceChildren(head('Buku tamu', 'Pesan baru tidak tampil sebelum kamu setujui.', seeSite('/#guestbook')), h('.list-tools', {}, tabs), list);
  }

  // ---------- Files, history, account ----------
  async function filesView() {
    if (!state.content) { main.replaceChildren(head('Berkas'), missing()); return; }
    const [media, secret] = await Promise.all([listFiles('media'), listFiles('private')]); await Promise.all([loadTable('portfolio_gallery'), loadTable('testimonials')]);
    const used = JSON.stringify([state.docs, state.tables.portfolio_gallery, state.tables.testimonials]), stem = path => path.replace(/(-sm)?\.[a-z]+$/, '');
    const groups = new Map(); for (const file of media) { const key = stem(file.path); groups.set(key, [...groups.get(key) || [], file]); }
    const card = (files, bucket) => { const shown = files.find(file => !isCopy(file.name)) || files[0], inUse = used.includes(stem(shown.path)), size = files.reduce((sum, file) => sum + file.size, 0);
      return h('li', {}, h('span.thumb', {}, bucket === 'private' || isPdf(shown.name) ? icon(bucket === 'private' ? 'key' : 'doc') : h('img', { src: publicUrl(shown.path), alt: '', loading: 'lazy' })), h('.row-text', {}, h('h2', { text: shown.name }), h('p', { text: `${Math.max(1, Math.round(size / 1024))} KB, ${DAY.format(new Date(shown.at))}` }), h('ul.marks', {}, h('li', {}, icon(inUse ? 'check' : 'close'), inUse ? 'Dipakai' : 'Tidak dipakai'))),
        h('.row-tools', {}, iconButton('Buka ' + shown.name, 'external', async () => { const address = bucket === 'private' ? await signed('private:' + shown.path) : publicUrl(shown.path); window.open(address, '_blank', 'noopener'); }), !inUse && iconButton('Hapus ' + shown.name, 'trash', event => { const node = event.currentTarget; return busy(node, async () => { if (!await ask('Hapus berkas ini?', `${shown.name} dihapus selamanya. Versi lama di Riwayat yang memakainya akan kehilangan gambar ini.`, 'Hapus')) return; must(await sb.storage.from(bucket).remove(files.map(file => file.path))); toast('Berkas dihapus.'); await route(); }); }))); };
    main.replaceChildren(head('Berkas', 'Gambar dan PDF yang kamu unggah. Berkas yang sedang dipakai tidak bisa dihapus.'), h('section', {}, h('h2.list-heading', { text: 'Tampil di situs' }), groups.size ? h('ul.rows', {}, [...groups.values()].map(files => card(files, 'media'))) : h('p.empty-list', { text: 'Belum ada. Unggah lewat formulir karya, prestasi, atau arsip.' })),
      h('section', {}, h('h2.list-heading', { text: 'Pribadi' }), secret.length ? h('ul.rows', {}, secret.map(file => card([file], 'private'))) : h('p.empty-list', { text: 'Belum ada bukti transfer atau obrolan di sini.' })));
  }
  async function historyView() {
    if (!state.content) { main.replaceChildren(head('Riwayat'), missing()); return; }
    const rows = must(await sb.from('site_content_history').select('id,name,saved_at').order('id', { ascending: false }).limit(100));
    const restore = (name, load, title, message) => event => { const node = event.currentTarget; return busy(node, async () => { if (!await ask(title, message, 'Kembalikan', 'good')) return; await saveDoc(name, await load()); toast(PUBLISHED); await route(); }); };
    const names = Object.keys(DOC_NAMES).filter(name => state.docs[name].stamp);
    main.replaceChildren(head('Riwayat', 'Setiap kali kamu menyimpan, versi sebelumnya masuk ke sini. 30 versi terakhir tiap bagian disimpan.'),
      names.length ? h('.history', {}, names.map(name => h('section', {}, h('h2.list-heading', { text: DOC_NAMES[name] }), h('ul.rows', {}, h('li', {}, h('.row-text', {}, h('h3', { text: 'Sekarang' }), h('p', { text: TIME.format(new Date(state.docs[name].stamp)) }))),
        rows.filter(row => row.name === name).map(row => h('li', {}, h('.row-text', {}, h('h3', { text: TIME.format(new Date(row.saved_at)) })), button('Kembalikan', 'undo', restore(name, async () => must(await sb.from('site_content_history').select('value').eq('id', row.id))[0].value, 'Kembalikan versi ini?', `${DOC_NAMES[name]} kembali seperti ${TIME.format(new Date(row.saved_at))}. Versi yang sekarang tetap tersimpan di riwayat.`)))),
        h('li', {}, h('.row-text', {}, h('h3', { text: 'Isi bawaan' }), h('p', { text: 'Isi dari kode situs, sebelum diubah lewat dashboard.' })), button('Kembalikan', 'undo', restore(name, async () => null, 'Kembali ke isi bawaan?', `Semua perubahan ${DOC_NAMES[name]} lewat dashboard diganti isi bawaan. Versi yang sekarang tetap tersimpan di riwayat.`))))))) : h('p.empty-list', { text: 'Belum ada perubahan lewat dashboard.' }));
  }
  function accountView() {
    const input = h('input', { type: 'password', id: 'newPassword', autocomplete: 'new-password', minlength: 12, required: true, 'aria-describedby': 'passwordHelp' });
    main.replaceChildren(head('Akun', 'Masuk sebagai ' + state.email), h('section.panel', {}, h('.panel-head', {}, h('h2', { text: 'Ganti kata sandi' })), h('form.form.narrow', { onsubmit: event => { event.preventDefault(); return busy(event.submitter, async () => { must(await sb.auth.updateUser({ password: input.value })); input.value = ''; toast('Kata sandi diganti.'); }); } }, h('input', { type: 'email', autocomplete: 'username', value: state.email, readonly: true, hidden: true }), h('.field', {}, h('label', { for: 'newPassword', text: 'Kata sandi baru' }), input, h('p.field-help', { id: 'passwordHelp', text: 'Minimal 12 huruf atau angka.' })), h('button.button.small.primary', { type: 'submit' }, icon('key'), h('span', { text: 'Ganti kata sandi' })))),
      h('section.panel', {}, h('.panel-head', {}, h('h2', { text: 'Cadangan' }), h('p', { text: 'Semua isi situs, arsip, pengalaman klien, dan buku tamu dalam satu berkas. Isinya termasuk harga dan nama klien, jadi simpan di tempat pribadi.' })), button('Unduh cadangan', 'download', event => busy(event.currentTarget, async () => {
        await Promise.all(Object.keys(ORDERS).map(loadTable)); const blob = new Blob([JSON.stringify({ saved_at: new Date().toISOString(), content: Object.fromEntries(Object.entries(state.docs).map(([name, doc]) => [name, doc.value])), tables: state.tables }, null, 1)], { type: 'application/json' });
        const link = h('a', { href: URL.createObjectURL(blob), download: `cadangan-relv-${new Date().toISOString().slice(0, 10)}.json` }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }))));
  }

  // ---------- Moving around ----------
  const mayLeave = async () => !state.dirty || await ask('Tinggalkan tanpa menyimpan?', 'Perubahan di halaman ini akan hilang.', 'Tinggalkan');
  window.addEventListener('beforeunload', event => { if (state.dirty) event.preventDefault(); });
  let here = '', running = null, again = false;
  /** One page at a time: a slow page can never draw over the one opened after it. */
  async function route() {
    if (running) { again = true; return; }
    running = true;
    try { do { again = false; await show(); } while (again); } finally { running = null; }
  }
  async function show() {
    const [first = '', second] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const name = Object.keys(COLLECTIONS).find(key => COLLECTIONS[key].route === first);
    here = location.hash; state.dirty = false; closeMenu(); drawMenu(PAGES[first]?.parent || first);
    main.replaceChildren(h('p.loading', { role: 'status' }, h('span.sun-loader', { 'aria-hidden': 'true' }), 'Memuat…'));
    try {
      if (name) await (second ? itemView(name, second) : listView(name));
      else if (PAGES[first]) pageView(first);
      else await ({ 'buku-tamu': guestbookView, berkas: filesView, riwayat: historyView, akun: accountView }[first] || overview)();
    } catch (error) { main.replaceChildren(head('Belum bisa dimuat', explain(error)), button('Coba lagi', 'reset', route)); }
    if (again) return;
    document.title = (main.querySelector('h1')?.textContent || 'Dashboard') + ' | Dashboard RelV'; window.scrollTo(0, 0); main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', async () => {
    if ($('app').hidden || location.hash === here) return;
    const next = location.hash;
    if (state.dirty) { history.replaceState(null, '', here || '#/'); if (!await mayLeave()) return; state.dirty = false; location.hash = next; return; }
    route();
  });

  // ---------- Signing in ----------
  const showLogin = message => { state.dirty = false; $('app').hidden = true; $('login').hidden = false; $('loginError').textContent = message || ''; main.replaceChildren(); };
  async function enter(session) {
    const { data, error } = await sb.rpc('is_portfolio_admin');
    if (error) return showLogin(explain(error));
    if (data !== true) { await sb.auth.signOut(); return showLogin('Akun ini belum terdaftar sebagai admin. Jalankan migrasi 002 di Supabase dulu.'); }
    state.email = session.user.email;
    try { await loadDocs(); } catch (problem) { return showLogin(explain(problem)); }
    sb.from('guestbook').select('id,is_approved').eq('is_approved', false).then(({ data: rows }) => { if (rows && !state.tables.guestbook) { state.tables.guestbook = rows; drawMenu(document.querySelector('.side [aria-current]')?.getAttribute('href').slice(2) || ''); } });
    $('login').hidden = true; $('app').hidden = false; route();
  }
  $('loginForm').addEventListener('submit', event => {
    event.preventDefault(); $('loginError').textContent = '';
    const node = event.submitter || $('loginForm').querySelector('[type=submit]');
    busy(node, async () => {
      const { data, error } = await sb.auth.signInWithPassword({ email: $('loginEmail').value.trim(), password: $('loginPassword').value });
      if (error) { $('loginError').textContent = /invalid/i.test(error.message) ? 'Email atau kata sandinya salah.' : explain(error); return; }
      $('loginPassword').value = ''; await enter(data.session);
    });
  });
  sb.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT' && $('login').hidden) showLogin(); });
  sb.auth.getSession().then(({ data }) => data.session ? enter(data.session) : showLogin());
})();
