/* A year of commits as a disc around the sun: 52 spokes of weeks, 7 orbits of weekdays.
   Three.js r128, loaded only near the GitHub section. */
(() => {
  'use strict';
  const DAY = 86400000;
  const palette = ['#3a2c22', '#8a1c2c', '#c4471d', '#f09a12', '#ffd45e'];
  const locale = window.RelV?.locale || 'id-ID', t = window.RelV?.t || ((text, values = {}) => Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, value), text));
  const format = new Intl.NumberFormat(locale);
  const dateFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthName = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  const dayMonth = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const shortDate = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' });

  // Position by calendar day, not array index; missing API days remain empty.
  function normalizeDays(input) {
    const dates = new Map();
    for (const entry of Array.isArray(input) ? input : []) {
      if (!entry || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) continue;
      const stamp = Date.parse(entry.date + 'T00:00:00Z');
      const count = Number(entry.count);
      if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== entry.date || !Number.isFinite(count) || count < 0) continue;
      dates.set(entry.date, { date: entry.date, stamp, count: Math.floor(count) });
    }
    const sorted = [...dates.values()].sort((a, b) => a.stamp - b.stamp);
    if (!sorted.length) return [];
    const cutoff = sorted[sorted.length - 1].stamp - 363 * DAY;
    return sorted.filter(day => day.stamp >= cutoff);
  }

  // Facts are computed from the calendar itself, never written by hand.
  function summarize(days) {
    let run = 0, streak = 0, previous = 0, peak = -1;
    const perWeekday = Array(7).fill(0);
    days.forEach((day, i) => {
      run = day.count > 0 ? (day.stamp - previous === DAY ? run + 1 : 1) : 0;
      if (day.count > 0) previous = day.stamp;
      streak = Math.max(streak, run); perWeekday[new Date(day.stamp).getUTCDay()] += day.count;
      if (day.count > 0 && (peak < 0 || day.count > days[peak].count)) peak = i;
    });
    return { streak, peak, active: days.filter(day => day.count > 0).length, weekday: perWeekday.indexOf(Math.max(...perWeekday)) };
  }

  function mount(container, data) {
    if (container._githubScene) return container._githubScene;
    const T = window.THREE;
    const days = normalizeDays(data.contributionGraph);
    const hasData = days.length > 0;
    // Layout reference only: no fabricated bars or contribution values.
    const referenceDay = {stamp:Date.UTC(2026,0,1)};
    const panel = container.closest('.github-card-container');
    const $ = selector => panel.querySelector(selector);
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const compact = matchMedia('(max-width: 600px)').matches;
    let reduced = motionQuery.matches, paused = reduced, visible = false, lost = false, disposed = false;
    let frame = 0, lastFrame = 0, elapsed = 0, intro = reduced ? 2 : 0, selected = days.length - 1;
    let cameraTransition = null, greeting = 0, flight = 0, orbitEnabled = true, view = 'orbit';
    const cleanups = [];
    const on = (target, event, handler, options) => {
      target.addEventListener(event, handler, options);
      cleanups.push(() => target.removeEventListener(event, handler, options));
    };
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, compact ? 1.25 : 1.5));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const canvas = renderer.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', t('Kontribusi setahun sebagai piringan 3D di sekeliling matahari. Gunakan pemilih tanggal di bawah grafik untuk membaca data setiap hari.'));
    container.replaceChildren(canvas);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(38, 1, 0.1, 180);
    const controls = new T.OrbitControls(camera, canvas);
    controls.enableZoom = false; // Wheel/touch scrolling belongs to the page.
    controls.enablePan = false;
    controls.enableDamping = false;
    controls.rotateSpeed = 0.45;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI * 0.47;
    // Touch uses view buttons + date slider; vertical swipes remain page scrolls.
    controls.touches.ONE = undefined;
    controls.touches.TWO = undefined;
    canvas.style.touchAction = 'pan-y';
    scene.add(new T.HemisphereLight(0xffe6c4, 0x2a1512, 0.5));
    const sun = new T.DirectionalLight(0xfff0dc, 0.55);
    sun.position.set(-8, 20, 12); scene.add(sun);
    const core = new T.PointLight(0xffc36a, 1.7, 46, 1.1); core.position.set(0, 2.6, 0); scene.add(core);
    const rim = new T.DirectionalLight(0xc0394b, 0.7);
    rim.position.set(12, 8, -10); scene.add(rim);

    const world = new T.Group(); scene.add(world);
    const chart = new T.Group(); world.add(chart);
    const box = new T.BoxGeometry(1, 1, 1);
    // The renderer outputs sRGB, so every authored colour has to be linear first.
    const tone = color => new T.Color(color).convertSRGBToLinear();
    const material = (color, extra = {}) => new T.MeshStandardMaterial({ color: tone(color), roughness: 0.38, metalness: 0.38, ...extra });
    function block(parent, size, position, mat) {
      const mesh = new T.Mesh(box, mat); mesh.scale.set(...size); mesh.position.set(...position); parent.add(mesh); return mesh;
    }
    function line(points, color, opacity = 1, parent = world) {
      const geometry = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)));
      const mesh = new T.Line(geometry, new T.LineBasicMaterial({ color, transparent: true, opacity })); parent.add(mesh); return mesh;
    }
    function ellipse(rx, rz, y, color, opacity) {
      return line(Array.from({ length: 161 }, (_, i) => {
        const a = i / 160 * Math.PI * 2; return [Math.cos(a) * rx, y, Math.sin(a) * rz];
      }), color, opacity);
    }
    function label(text, x, y, z, color = '#b9b2a6', height = 0.62, weight = 600, parent = world) {
      const c = document.createElement('canvas'); let context = c.getContext('2d');
      const font = `${weight} 46px Bricolage, "Segoe UI", sans-serif`; context.font = font;
      c.width = Math.ceil(context.measureText(text).width) + 16; c.height = 64;
      context = c.getContext('2d'); context.font = font; context.fillStyle = color; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(text, c.width / 2, 34);
      const texture = new T.CanvasTexture(c); texture.encoding = T.sRGBEncoding; texture.minFilter = T.LinearFilter; texture.generateMipmaps = false;
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
      sprite.position.set(x, y, z); sprite.scale.set(height * c.width / 64, height, 1); parent.add(sprite); return sprite;
    }
    // Soft round light used for the corona, nebulae, stars and glowing days.
    const softCanvas = document.createElement('canvas'); softCanvas.width = softCanvas.height = 128;
    const softPen = softCanvas.getContext('2d'), gradient = softPen.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 1], [.25, .55], [.55, .16], [1, 0]].forEach(([stop, alpha]) => gradient.addColorStop(stop, `rgba(255,255,255,${alpha})`));
    softPen.fillStyle = gradient; softPen.fillRect(0, 0, 128, 128);
    const softTexture = new T.CanvasTexture(softCanvas);
    function glow(color, size, opacity, position, parent = world, bloom = false) {
      const sprite = new T.Sprite(new T.SpriteMaterial({ map: softTexture, color: tone(color), transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, depthTest: !bloom }));
      sprite.scale.set(size, size, 1); sprite.position.set(...position); parent.add(sprite); return sprite;
    }

    const first = days[0] || referenceDay, last = days[days.length - 1] || referenceDay;
    const start = first.stamp - new Date(first.stamp).getUTCDay() * DAY;
    const weeks = hasData ? Math.floor((last.stamp - start) / (7 * DAY)) + 1 : 53;
    const INNER = 4.3, STEP = 0.72, OUTER = INNER + 7 * STEP, SEAM = 0.16;
    const slice = (Math.PI * 2 - SEAM) / weeks;
    const maxCount = Math.max(1, ...days.map(d => d.count));
    // The year runs clockwise from the back of the disc, like a clock.
    const spoke = col => -Math.PI / 2 + SEAM / 2 + (col + 0.5) * slice;
    const coordinates = days.map(day => {
      const col = Math.floor((day.stamp - start) / (7 * DAY));
      const row = new Date(day.stamp).getUTCDay();
      const ratio = day.count / maxCount, angle = spoke(col), radius = INNER + (row + 0.5) * STEP;
      return { col, angle, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, width: radius * slice * 0.76,
        height: day.count === 0 ? 0.07 : 0.28 + Math.sqrt(ratio) * 3.2, pulse: 0,
        color: tone(palette[day.count === 0 ? 0 : Math.min(4, Math.ceil(Math.sqrt(ratio) * 4))]), delay: col / Math.max(1, weeks - 1) * 0.75 + row * 0.025 };
    });

    // Disc: a dark plate with one fine orbit per weekday and a gold rim.
    const plate = new T.Mesh(new T.CylinderGeometry(OUTER + 0.25, OUTER - 0.1, 0.22, compact ? 64 : 128, 1), material(0x1f1812, { roughness: 0.6, metalness: 0.5 }));
    plate.position.y = -0.14; chart.add(plate);
    const rimRing = new T.Mesh(new T.TorusGeometry(OUTER + 0.25, 0.035, 8, compact ? 90 : 160), new T.MeshBasicMaterial({ color: tone(0xffb800) }));
    rimRing.rotation.x = Math.PI / 2; rimRing.position.y = -0.03; chart.add(rimRing);
    for (let row = 0; row <= 7; row++) ellipse(INNER + row * STEP, INNER + row * STEP, -0.02, 0xe0a050, row ? 0.13 : 0.5);

    // The sun at the centre shares its surface with the hero.
    const sunUniforms = { t: { value: 0 } };
    const star = new T.Mesh(new T.SphereGeometry(2.15, 48, 32), new T.ShaderMaterial({ uniforms: sunUniforms,
      vertexShader: 'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;varying vec3 vN;varying vec3 vP;${window.RelV?.sunNoise || 'vec3 sunSurface(vec3 n,float t){return vec3(1.,.72,0.);}'}
        void main(){float z=clamp(normalize(vN).z,0.,1.);vec3 c=sunSurface(normalize(vP),t);gl_FragColor=vec4(c*mix(.7,1.08,pow(z,.45))+vec3(.5,.2,0.)*pow(1.-z,3.),1.);}` }));
    star.position.y = 1.35; world.add(star);
    const corona = glow(0xff9a1f, 11.5, 0.34, [0, 1.35, 0], world, true);
    glow(0xffd070, 6.2, 0.1, [0, 1.35, 0], world, true);

    const barMat = material(0xffffff, { metalness: 0.2, roughness: 0.34 });
    const bars = new T.InstancedMesh(box, barMat, days.length);
    bars.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // r128 computes a shared geometry sphere, not the animated instance bounds.
    bars.frustumCulled = false;
    const caps = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: 0xffffff }), days.length);
    caps.instanceMatrix.setUsage(T.DynamicDrawUsage); caps.frustumCulled = false;
    const dummy = new T.Object3D();
    chart.add(bars, caps);
    coordinates.forEach((p, i) => { bars.setColorAt(i, p.color); caps.setColorAt(i, p.color.clone().lerp(tone('#ffe9b0'), days[i].count ? 0.07 : 0)); });
    function buildBars() {
      coordinates.forEach((p, i) => {
        const progress = Math.min(1, Math.max(0, (intro - p.delay) / 0.85));
        const h = Math.max(0.015, p.height * (1 - Math.pow(1 - progress, 3)));
        const tall = h * (1 + p.pulse * 0.45), wide = 1 + p.pulse * 0.12;
        dummy.rotation.y = -p.angle - Math.PI / 2;
        dummy.position.set(p.x, tall / 2, p.z); dummy.scale.set(p.width * wide, tall, STEP * 0.76 * wide); dummy.updateMatrix(); bars.setMatrixAt(i, dummy.matrix);
        dummy.position.y = tall + 0.012; dummy.scale.y = 0.025; dummy.updateMatrix(); caps.setMatrixAt(i, dummy.matrix);
      });
      bars.instanceMatrix.needsUpdate = true; caps.instanceMatrix.needsUpdate = true;
    }
    buildBars();
    // Month names sit just outside the rim, at the week where each month begins.
    let previousMonth = '';
    days.forEach((d, i) => {
      const month = d.date.slice(0, 7);
      if (month !== previousMonth && Number(d.date.slice(8)) <= 7) {
        const a = coordinates[i].angle, r = OUTER + 1.15;
        line([[Math.cos(a) * (OUTER + 0.3), 0, Math.sin(a) * (OUTER + 0.3)], [Math.cos(a) * (OUTER + 0.62), 0, Math.sin(a) * (OUTER + 0.62)]], 0xffb800, 0.7, chart);
        label(monthName.format(d.stamp), Math.cos(a) * r, 0.1, Math.sin(a) * r, '#d9cfbf', compact ? 0.9 : 0.66);
      }
      previousMonth = month;
    });
    const facts = summarize(days);
    // Glow above the most active days, and a flag on the record day.
    [...days.keys()].filter(i => days[i].count > maxCount * 0.55).sort((a, b) => days[b].count - days[a].count).slice(0, 8).forEach(i => {
      const p = coordinates[i]; glow(0xffa030, 2.1, 0.5, [p.x, p.height + 0.1, p.z], chart);
    });
    if (facts.peak >= 0) {
      const p = coordinates[facts.peak];
      line([[p.x, p.height, p.z], [p.x, p.height + 1.1, p.z]], 0xffe9b0, 0.8, chart);
      label(t('Rekor {n}', { n: format.format(days[facts.peak].count) }), p.x, p.height + 1.5, p.z, '#ffe9b0', compact ? 0.95 : 0.72, 800);
    }

    // Belt of small rocks between the year and the planets.
    const belt = new T.Group(); world.add(belt);
    let seed = 42; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(0.09, 0), material(0x9a7a58, { roughness: 0.9, metalness: 0.1 }), compact ? 110 : 260);
    rocks.frustumCulled = false; belt.add(rocks);
    for (let i = 0; i < rocks.count; i++) {
      const a = random() * Math.PI * 2, r = 11.7 + (random() + random() - 1) * 0.55, scale = 0.4 + random() * 1.1;
      dummy.position.set(Math.cos(a) * r, -0.35 + (random() - 0.5) * 0.4, Math.sin(a) * r); dummy.rotation.set(random() * 6, random() * 6, 0); dummy.scale.set(scale, scale * 0.8, scale); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
    }
    dummy.rotation.set(0, 0, 0);
    ellipse(13, 13, -0.35, 0xffb800, 0.18); ellipse(14.8, 14.8, -0.35, 0xc0394b, 0.24);

    // Deep space on a shell all around, because the camera travels in a full circle.
    function shell(count, size, opacity) {
      const points = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = random() * Math.PI * 2, y = random() * 1.7 - 0.85, r = 52 + random() * 26, flat = Math.sqrt(1 - y * y);
        points.set([Math.cos(a) * flat * r, y * r, Math.sin(a) * flat * r], i * 3);
      }
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(points, 3));
      const mesh = new T.Points(geometry, new T.PointsMaterial({ color: 0xffeccb, map: softTexture, size, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending })); scene.add(mesh); return mesh;
    }
    const stars = shell(compact ? 420 : 900, 0.75, 0.9), bright = shell(compact ? 40 : 90, 1.9, 0.9);
    [[0x8a1c2c, 46, 0.3, 0.4, 0.2], [0x7a2f10, 38, 0.26, 2.2, -0.35], [0x8a1c2c, 40, 0.24, 3.9, 0.35], [0x5a2a08, 44, 0.26, 5.3, -0.1]].forEach(([color, size, opacity, a, y]) => glow(color, size, opacity, [Math.cos(a) * 48, y * 40, Math.sin(a) * 48], scene));
    const comet = line([[0, 0, 0], [-5, 1.4, 0]], 0xffe9b0, 0); scene.add(comet);
    let cometAge = -4;

    // The light arm that reads the year week by week.
    const arm = new T.Mesh(new T.PlaneGeometry(OUTER - INNER + 0.5, 3.6), new T.MeshBasicMaterial({ color: tone(0xffc24a), map: softTexture, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    const armPivot = new T.Group(); arm.position.set((INNER + OUTER) / 2, 1.1, 0); armPivot.add(arm); armPivot.visible = false; chart.add(armPivot);

    // Small explorer, with a readable visor and a user-triggered wave.
    const astro = new T.Group(); world.add(astro);
    const suit = material(0xf4ede1, { roughness: 0.55, metalness: 0.1 });
    const trim = material(0x4a1a20); const accent = new T.MeshBasicMaterial({ color: tone(0xffb800) });
    const head = new T.Mesh(new T.SphereGeometry(0.38, 24, 16), suit); head.position.y = 0.57; astro.add(head);
    const visor = new T.Mesh(new T.SphereGeometry(0.315, 24, 12), material(0x4d3310, { metalness: 0.7, emissive: tone(0x5a3600), emissiveIntensity: 0.3, roughness: 0.12 }));
    visor.position.set(0, 0.58, 0.16); visor.scale.set(1, 0.75, 0.8); astro.add(visor);
    block(astro, [0.55, 0.65, 0.35], [0, 0, 0], suit);
    block(astro, [0.31, 0.22, 0.04], [0, 0.05, 0.2], trim);
    block(astro, [0.18, 0.025, 0.045], [0, 0.08, 0.23], accent);
    block(astro, [0.45, 0.55, 0.24], [0, 0.02, -0.28], trim);
    [-1, 1].forEach(sign => {
      block(astro, [0.2, 0.48, 0.24], [sign * 0.18, -0.5, 0], suit);
      block(astro, [0.23, 0.14, 0.32], [sign * 0.18, -0.76, 0.04], trim);
    });
    const leftArm = block(astro, [0.18, 0.5, 0.22], [-0.4, 0.04, 0], suit); leftArm.rotation.z = -0.22;
    const wavingArm = new T.Group(); wavingArm.position.set(0.36, 0.25, 0); astro.add(wavingArm);
    block(wavingArm, [0.18, 0.5, 0.22], [0.08, -0.19, 0], suit); wavingArm.rotation.z = 0.35;
    const flame = new T.Mesh(new T.ConeGeometry(0.16, 0.48, 12), new T.MeshBasicMaterial({ color: tone(0xff9d1c), transparent: true, opacity: 0.65 }));
    flame.rotation.x = Math.PI; flame.position.set(0, -0.5, -0.28); astro.add(flame);
    astro.scale.setScalar(1.25); world.remove(astro); scene.add(astro);

    // Planet details come from the public page, never from invented personal facts.
    const textOf=selector=>document.querySelector(selector)?.textContent.trim().replace(/\s+/g,' ') || '';
    const destinations = [
      {title:t('Profil'),href:'#home',text:textOf('.hero-description'),color:0xffb800},
      {title:t('Keahlian'),href:'#skills',text:Array.from(document.querySelectorAll('#skills .tech-item')).map(el=>el.textContent.trim()).filter(Boolean).slice(0,18).join(' · '),color:0xc0394b},
      {title:t('Karya'),href:'#featured',text:Array.from(document.querySelectorAll('#featured h3')).map(el=>el.textContent.trim()).join(' · ') || t('Jelajahi proyek yang ditampilkan di portofolio.'),color:0xe07b1a},
      {title:'GitHub',href:'https://github.com/RelV-Dev',text:t('Repositori, commit, dan aktivitas kontribusi RelV-Dev. Pilih batang atau pemilih tanggal untuk membaca kontribusi harian.'),color:0xe9d3a8}
    ];
    const navigation=document.createElement('div'); navigation.className='gh-destinations'; navigation.setAttribute('role','group'); navigation.setAttribute('aria-label',t('Jelajahi semesta Farel'));
    const detail=document.createElement('div'); detail.className='gh-destination-detail'; detail.hidden=true;
    const heading=document.createElement('strong'), description=document.createElement('p'), link=document.createElement('a'), close=document.createElement('button');
    close.type='button'; close.textContent=t('Tutup'); close.setAttribute('aria-label',t('Tutup informasi planet'));
    detail.append(heading,description,link,close);
    container.parentElement.insertBefore(navigation,container); container.parentElement.insertBefore(detail,container.nextSibling);
    let activeDestination=null;
    function openDestination(d) {
      activeDestination=d; heading.textContent=d.title; description.textContent=d.text || t('Informasi tersedia pada bagian ini di website.');
      link.textContent=t('Jelajahi')+' '+d.title+' ↗'; link.href=d.href; detail.hidden=false;
      navigation.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===d.title)));
    }
    on(close,'click',()=>{detail.hidden=true; navigation.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false')); activeDestination?.button.focus();});
    on(link,'click',()=>{detail.hidden=true;});
    // Banded surface drawn from the planet's own colour.
    function planetSkin(color, index) {
      const c=document.createElement('canvas');c.width=256;c.height=128;const pen=c.getContext('2d');
      const base=new T.Color(color), css=(amount,alpha=1)=>{const k=base.clone().offsetHSL(0,0,amount);return `rgba(${k.r*255|0},${k.g*255|0},${k.b*255|0},${alpha})`;};
      pen.fillStyle=css(0);pen.fillRect(0,0,256,128);
      for(let y=0;y<128;y+=2){const wave=Math.sin(y*(0.09+index*0.03)+index)+Math.sin(y*0.23+index*2)*0.6;pen.fillStyle=css(wave*0.09,0.8);for(let x=0;x<256;x+=8)pen.fillRect(x,y+Math.sin(x/256*Math.PI*2*2+y*0.05)*3,8,3);}
      for(let i=0;i<16;i++){const r=2+random()*7,x=20+random()*216,y=20+random()*88;pen.fillStyle=css(-0.09,0.45);pen.beginPath();pen.ellipse(x,y,r*1.5,r,0,0,7);pen.fill();}
      const texture=new T.CanvasTexture(c);texture.encoding=T.sRGBEncoding;return texture;
    }
    const place=(d,i,time)=>{const angle=d.phase+time*(i%2?0.05:0.075);d.mesh.position.set(Math.cos(angle)*d.radius,0.4+Math.sin(time*0.7+i)*0.3,Math.sin(angle)*d.radius);d.caption.position.copy(d.mesh.position);d.caption.position.y+=d.size+0.75;};
    destinations.forEach((d,i)=>{
      d.phase=i*Math.PI/2+0.5; d.radius=i%2 ? 14.8 : 13; d.size=[1.15,0.95,1.25,0.85][i];
      const spin=new T.Mesh(new T.SphereGeometry(d.size,36,24), new T.MeshStandardMaterial({map:planetSkin(d.color,i),roughness:0.75,metalness:0.05}));
      d.mesh=spin; spin.rotation.z=0.25; world.add(spin);
      if(i===1){const ring=new T.Mesh(new T.RingGeometry(d.size*1.4,d.size*2.1,72),new T.MeshBasicMaterial({color:tone(0xffb800),side:T.DoubleSide,transparent:true,opacity:0.5,depthWrite:false}));ring.rotation.x=Math.PI*0.42;spin.add(ring);}
      d.caption=label(d.title,0,0,0,'#f4ede1',compact ? 1.05 : 0.8,700);
      const button=document.createElement('button');button.type='button';button.textContent=d.title;button.setAttribute('aria-pressed','false');d.button=button;
      place(d,i,0);on(button,'click',()=>{openDestination(d);window.RelV?.sound?.note(i+2,{gain:0.12});});navigation.append(button);
    });

    const selection = new T.LineSegments(new T.EdgesGeometry(box), new T.LineBasicMaterial({ color: 0xffffff })); chart.add(selection);
    const beam = glow(0xfff0c0, 2.4, 0.7, [0, 0, 0], chart); beam.visible = false;
    const toneOf = count => count ? 5 + Math.round(Math.sqrt(count / maxCount) * 9) : 3;
    const tooltip = document.createElement('div'); tooltip.className = 'gh-tooltip'; tooltip.hidden = true; tooltip.setAttribute('aria-hidden', 'true'); container.appendChild(tooltip);
    const greetingBubble = document.createElement('div'); greetingBubble.className = 'gh-greeting'; greetingBubble.hidden = true;
    greetingBubble.setAttribute('role', 'status'); greetingBubble.textContent = t('Halo dari orbit! Terus berkarya ✧'); container.appendChild(greetingBubble);
    const slider = $('#gh-day-slider'); slider.max = String(days.length - 1);
    $('#gh-date-range').textContent = hasData ? `${shortDate.format(first.stamp)} — ${shortDate.format(last.stamp)}` : t('Menunggu data');
    slider.disabled = !hasData;
    // Weekly totals behind the slider: the whole year at a glance.
    const spark = $('#gh-spark'); spark.replaceChildren();
    const weekTotals = Array(weeks).fill(0); days.forEach((d, i) => { weekTotals[coordinates[i].col] += d.count; });
    const topWeek = Math.max(1, ...weekTotals);
    const sparkBars = hasData ? weekTotals.map(total => { const bar = document.createElement('i'); bar.style.height = `${Math.max(4, Math.sqrt(total / topWeek) * 100)}%`; spark.append(bar); return bar; }) : [];
    const fact = (id, value) => { $(id).textContent = hasData ? value : '—'; };
    fact('#gh-streak', t('{n} hari', { n: facts.streak })); fact('#gh-active', t('{n} hari', { n: facts.active }));
    fact('#gh-peak', facts.peak < 0 ? '—' : dayMonth.format(days[facts.peak].stamp));
    fact('#gh-weekday', weekday.format(Date.UTC(2026, 1, 1 + facts.weekday)));
    const anchor = new T.Vector3();
    function placeTooltip() {
      const p = coordinates[selected]; anchor.set(p.x, p.height + 0.4, p.z).project(camera);
      const half = tooltip.offsetWidth / 2 + 8, x = (anchor.x + 1) / 2 * container.clientWidth;
      tooltip.style.left = `${Math.max(half, Math.min(container.clientWidth - half, x))}px`;
      tooltip.style.top = `${Math.max(46, (1 - anchor.y) / 2 * container.clientHeight)}px`;
    }
    function selectDay(index, showTip = false) {
      if (!hasData) return;
      selected = Math.max(0, Math.min(days.length - 1, index));
      const d = days[selected], p = coordinates[selected];
      slider.value = String(selected); slider.setAttribute('aria-valuetext', `${dateFormat.format(d.stamp)}, ${format.format(d.count)} ${t('kontribusi')}`);
      $('#gh-day-date').textContent = dateFormat.format(d.stamp);
      $('#gh-day-count').textContent = `${format.format(d.count)} ${t('kontribusi')}`;
      selection.position.set(p.x, p.height / 2, p.z); selection.rotation.y = -p.angle - Math.PI / 2; selection.scale.set(p.width * 1.12, p.height + 0.1, STEP * 0.86);
      beam.position.set(p.x, p.height + 0.2, p.z);
      sparkBars.forEach((bar, week) => bar.classList.toggle('now', week === p.col));
      tooltip.textContent = `${dateFormat.format(d.stamp)} · ${format.format(d.count)} ${t('kontribusi')}`;
      tooltip.hidden = !showTip; if (showTip) placeTooltip(); invalidate();
    }
    // Listening to the year: every week plays its busiest days, taller days ring higher.
    const listen = $('#gh-listen'); let playing = false, playhead = 0, playedWeek = -1;
    const SECONDS_PER_WEEK = 0.32;
    listen.disabled = !hasData;
    function setPlaying(value) {
      playing = value && hasData; playhead = 0; playedWeek = -1; armPivot.visible = playing;
      listen.setAttribute('aria-pressed', String(playing)); listen.querySelector('span').textContent = playing ? t('Hentikan') : t('Dengarkan setahun');
      listen.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-music');
      if (!playing) { coordinates.forEach(p => { p.pulse = 0; }); buildBars(); window.RelV?.sound?.release(); }
      lastFrame = 0; invalidate();
    }
    function playWeek(col) {
      const week = days.map((d, i) => i).filter(i => coordinates[i].col === col).sort((a, b) => days[b].count - days[a].count);
      if (!week.length) return;
      week.forEach(i => { coordinates[i].pulse = days[i].count ? 1 : 0; });
      selectDay(week[0]);
      const pan = Math.cos(coordinates[week[0]].angle) * 0.7;
      week.filter(i => days[i].count).slice(0, 3).forEach((i, order) => window.RelV?.sound?.play(toneOf(days[i].count), { gain: 0.1 / (order + 1), pan, decay: 1.5, delay: order * SECONDS_PER_WEEK / 3 }));
      if (col % 4 === 0) window.RelV?.sound?.play([-5, -7, -4, -5][(col / 4) % 4], { gain: 0.11, decay: 2.6, bright: 0.4 });
    }
    on(listen, 'click', () => {
      if (playing) { setPlaying(false); return; }
      Promise.resolve(window.RelV?.sound?.borrow()).catch(() => {}).then(() => { if (!disposed) setPlaying(true); });
    });
    const languages = $('#gh-languages'); languages.replaceChildren();
    const languageList = Array.isArray(data.topLanguages) ? data.topLanguages.filter(l => l && typeof l.name === 'string').slice(0, 3) : [];
    for (const [i, language] of languageList.entries()) {
      const row = document.createElement('div'); row.className = 'gh-language';
      const dot = document.createElement('i'); dot.style.background = ['#ffb800', '#c9515f', '#e9d3a8'][i];
      const name = document.createElement('span'); name.textContent = language.name.slice(0, 40);
      const percent = document.createElement('b'); const value = Number(language.percentage);
      percent.textContent = Number.isFinite(value) && value >= 0 && value <= 100 ? `${format.format(value)}%` : '';
      row.append(dot, name, percent); languages.append(row);
    }
    if (!languageList.length) { const empty = document.createElement('span'); empty.className = 'gh-muted'; empty.textContent = t('Data bahasa belum tersedia'); languages.append(empty); }
    $('.gh-toolbar').hidden = false; $('.gh-inspector').hidden = !hasData;
    const hint = $('#gh-interaction-hint');
    if (matchMedia('(pointer: coarse)').matches) hint.textContent = t('Sentuh batang · gunakan pemilih tanggal');
    const motionButton = $('#gh-motion');
    motionButton.disabled = reduced;
    function updateMotionUI() { motionButton.textContent = reduced ? t('Gerak dikurangi') : paused ? t('Lanjutkan') : t('Jeda'); motionButton.setAttribute('aria-pressed', String(paused)); }
    updateMotionUI();

    function cameraPosition(mode) {
      const aspect = Math.max(0.45, container.clientWidth / Math.max(1, container.clientHeight));
      // Fit the disc and its month names in both orientations, including narrow phones.
      const distance = Math.max(mode === 'top' ? 36 : 28, 11.6 / (Math.tan(T.MathUtils.degToRad(19)) * aspect * (container.clientWidth > 900 ? 1 - 300 / container.clientWidth : 1)));
      return mode === 'top' ? new T.Vector3(0, distance, 0.8) : new T.Vector3(distance * 0.3, distance * 0.5, distance * 0.81);
    }
    function setView(mode, immediate = false) {
      view = mode; orbitEnabled = mode === 'orbit'; tooltip.hidden = true;
      controls.target.set(0, compact ? 0.4 : 0.1, 0);
      panel.querySelectorAll('[data-gh-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.ghView === mode)));
      const target = cameraPosition(mode);
      if (immediate || paused || reduced) { cameraTransition = null; camera.position.copy(target); controls.update(); }
      else cameraTransition = { from: camera.position.clone(), to: target, progress: 0 };
      invalidate();
    }
    function resize() {
      const width = container.clientWidth, height = container.clientHeight;
      if (!width || !height || disposed) return;
      renderer.setSize(width, height); camera.aspect = width / height;
      // The statistics float over the left of a wide stage, so the disc moves right.
      if (width > 900) camera.setViewOffset(width, height, -115, height * 0.045, width, height); else camera.clearViewOffset();
      camera.updateProjectionMatrix(); setView(view, true);
    }
    const raycaster = new T.Raycaster(), pointer = new T.Vector2();
    let pointerDown = null, dragging = false;
    function pick(event, activate = false) {
      if (dragging || intro < 1.6 || lost) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      scene.updateMatrixWorld(true); raycaster.setFromCamera(pointer, camera);
      const target = raycaster.intersectObjects([...destinations.map(d=>d.mesh), astro], true)[0];
      if (target) {
        canvas.style.cursor='pointer';
        if (activate) {
          const destination=destinations.find(d=>d.mesh===target.object);
          if (destination) openDestination(destination); else greet();
        }
        return;
      }
      const hit = hasData ? raycaster.intersectObject(bars)[0] : null;
      if (hit && hit.instanceId !== undefined) {
        if (hit.instanceId !== selected) window.RelV?.sound?.note(toneOf(days[hit.instanceId].count) - 7, { gain: 0.05, decay: 0.7 });
        selectDay(hit.instanceId, true);
      }
      else tooltip.hidden = true;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    }
    on(canvas, 'pointerdown', e => { pointerDown = { x: e.clientX, y: e.clientY }; dragging = false; cameraTransition = null; });
    on(canvas, 'pointermove', e => {
      if (pointerDown && Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) > 5) dragging = true;
      if (e.pointerType === 'mouse' && !pointerDown) pick(e);
      if (dragging) { tooltip.hidden = true; orbitEnabled = false; }
    });
    on(canvas, 'pointerup', e => { if (!dragging) pick(e, true); pointerDown = null; dragging = false; });
    on(canvas, 'pointercancel', () => { pointerDown = null; dragging = false; });
    on(canvas, 'pointerleave', () => { pointerDown = null; dragging = false; tooltip.hidden = true; });
    on(slider, 'input', () => { if (playing) setPlaying(false); selectDay(Number(slider.value)); window.RelV?.sound?.note(toneOf(days[selected].count) - 7, { gain: 0.06, decay: 0.6 }); });
    on(controls, 'change', () => invalidate());
    panel.querySelectorAll('[data-gh-view]').forEach(button => on(button, 'click', () => setView(button.dataset.ghView)));
    on($('#gh-reset'), 'click', () => setView('orbit'));
    on(motionButton, 'click', () => {
      paused = !paused;
      if (paused) { intro = 2; buildBars(); if (cameraTransition) camera.position.copy(cameraTransition.to); cameraTransition = null; greeting = 0; greetingBubble.hidden = true; controls.update(); }
      updateMotionUI(); invalidate();
    });
    // The astronaut keeps to the front right of the view, wherever the camera goes.
    function placeAstronaut(time) {
      const heading = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z), a = heading + (container.clientWidth > 1150 ? 0.62 : 0.46) + Math.sin(time * 0.2) * 0.05;
      astro.position.set(Math.sin(a) * 12.2, 3.1 + Math.sin(time * 1.1) * 0.35, Math.cos(a) * 12.2); astro.rotation.y = heading - 0.35;
    }
    function greet() {
      greeting = 2.6; flight = (flight + 1) % 3; greetingBubble.hidden = false;
      greetingBubble.textContent = [t('Halo! Pilih planet untuk mengenal Farel.'), t('Siap menjelajah! Lihat planet Karya untuk proyek saya.'), t('Selamat datang di orbit GitHub saya!')][flight];
      if (paused || reduced) wavingArm.rotation.z = -2.5;
      [4, 6, 9].forEach((step, i) => window.RelV?.sound?.note(step, { gain: 0.08, delay: i * 0.09, decay: 0.7 }));
      invalidate();
    }
    on($('#gh-greet'), 'click', greet);
    on(motionQuery, 'change', () => {
      reduced = motionQuery.matches; paused = reduced; motionButton.disabled = reduced;
      if (reduced) { intro = 2; buildBars(); cameraTransition = null; }
      updateMotionUI(); invalidate();
    });
    on(document, 'visibilitychange', () => { if (document.hidden) stop(); else invalidate(); });
    on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; stop(); hint.textContent = t('Tampilan 3D dijeda oleh perangkat. Detail tanggal tetap tersedia.'); });
    on(canvas, 'webglcontextrestored', () => { lost = false; hint.textContent = t('Tampilan 3D dipulihkan · pilih batang untuk detail'); invalidate(); });
    const visibility = new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting); if (visible) invalidate(); else stop();
    }, { threshold: 0.01 }); visibility.observe(container);
    const sizes = new ResizeObserver(resize); sizes.observe(container);
    function stop() { cancelAnimationFrame(frame); frame = 0; lastFrame = 0; }
    function invalidate() { if (!frame && visible && !document.hidden && !lost && !disposed) frame = requestAnimationFrame(tick); }
    function tick(now) {
      frame = 0;
      if (!visible || document.hidden || lost || disposed) return;
      const moving = !paused && !reduced;
      if ((moving || playing) && lastFrame && now - lastFrame < (compact ? 30 : 14)) { invalidate(); return; }
      const dt = lastFrame ? Math.min(0.06, (now - lastFrame) / 1000) : 1 / 30; lastFrame = now;
      if (moving) {
        elapsed += dt;
        if (orbitEnabled && view === 'orbit' && !cameraTransition && !pointerDown) {
          const offset=camera.position.clone().sub(controls.target);
          offset.applyAxisAngle(new T.Vector3(0,1,0),dt*0.055);
          camera.position.copy(controls.target).add(offset); camera.lookAt(controls.target);
        }
        destinations.forEach((d,i)=>{ place(d,i,elapsed); d.mesh.rotation.y+=dt*0.3; });
        if (intro < 1.8) { intro += dt; buildBars(); }
        sunUniforms.t.value = elapsed; star.rotation.y = elapsed * 0.08;
        corona.material.opacity = 0.33 + Math.sin(elapsed * 0.9) * 0.05; corona.material.rotation = elapsed * 0.05;
        belt.rotation.y = elapsed * 0.025; stars.rotation.y = elapsed * 0.004; bright.material.opacity = 0.75 + Math.sin(elapsed * 1.7) * 0.2;
        cometAge += dt;
        if (cometAge > 9) { cometAge = 0; comet.rotation.y = random() * 6.3; comet.userData.from = [(random() - 0.5) * 30, 9 + random() * 8, (random() - 0.5) * 30]; }
        if (cometAge >= 0 && cometAge < 1.3 && comet.userData.from) { const [x, y, z] = comet.userData.from; comet.position.set(x + Math.cos(comet.rotation.y) * cometAge * 26, y - cometAge * 6, z - Math.sin(comet.rotation.y) * cometAge * 26); comet.material.opacity = Math.sin(cometAge / 1.3 * Math.PI) * 0.9; }
        else comet.material.opacity = 0;
        placeAstronaut(elapsed);
        if (greeting > 0 && flight === 2) astro.rotation.x = Math.sin((2.6-greeting)/2.6*Math.PI)*Math.PI*2;
        else astro.rotation.x = 0;
        astro.rotation.z = Math.sin(elapsed * 0.7) * 0.06;
        flame.scale.y = 1 + Math.sin(elapsed * 7) * 0.15;
        if (greeting > 0) {
          greeting -= dt; wavingArm.rotation.z = -2.5 + Math.sin(elapsed * 10) * 0.3;
          if (greeting <= 0) { greetingBubble.hidden = true; wavingArm.rotation.z = 0.35; }
        }
      }
      if (playing) {
        playhead += dt / SECONDS_PER_WEEK;
        const week = Math.floor(playhead);
        if (week >= weeks) setPlaying(false);
        else {
          if (week !== playedWeek) { playedWeek = week; playWeek(week); }
          armPivot.rotation.y = -spoke(playhead - 0.5);
          coordinates.forEach(p => { p.pulse *= Math.exp(-dt * 3.2); }); if (intro < 1.8) intro = 2; buildBars();
        }
      }
      if (cameraTransition && moving) {
        cameraTransition.progress = Math.min(1, cameraTransition.progress + dt / 0.8);
        const t = cameraTransition.progress; const ease = t * t * (3 - 2 * t);
        camera.position.lerpVectors(cameraTransition.from, cameraTransition.to, ease); controls.update();
        if (t === 1) cameraTransition = null;
      }
      selection.visible = beam.visible = hasData && intro >= 1.6;
      if (!tooltip.hidden) placeTooltip();
      renderer.render(scene, camera);
      if (moving || playing) invalidate(); else lastFrame = 0;
    }
    function dispose() {
      if (disposed) return;
      if (playing) window.RelV?.sound?.release();
      disposed = true; stop(); visibility.disconnect(); sizes.disconnect(); cleanups.forEach(fn => fn()); controls.dispose();
      const geometries = new Set(), materials = new Set(), textures = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        for (const mat of object.material ? (Array.isArray(object.material) ? object.material : [object.material]) : []) { materials.add(mat); if (mat.map) textures.add(mat.map); }
      });
      textures.forEach(t => t.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); renderer.dispose();
      navigation.remove(); detail.remove();
      delete container._githubScene;
    }
    on(window, 'pagehide', event => { if (event.persisted) stop(); else dispose(); });
    on(window, 'pageshow', () => invalidate());
    resize(); selectDay(selected); placeAstronaut(0); renderer.render(scene, camera);
    container.dataset.ready = 'true';
    const api = { dispose }; container._githubScene = api; return api;
  }
  window.PortfolioGithubScene = { mount, normalizeDays, summarize };
})();
