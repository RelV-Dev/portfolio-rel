// SEPS taken apart: a folding bag, panels, cells, sensors and boards, drawn from the parts list in its firmware.
(() => {
  'use strict';
  const RelV = window.RelV, section = document.querySelector('.seps-parts');
  if (!section) return;
  const view = section.querySelector('.stage-view'), canvas = view.querySelector('canvas'), tags = [...view.querySelectorAll('.stage-tag')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), ease = RelV.ease;
  let target = 0, position = 0, scene3d = null;
  RelV.follow(section, value => { target = value; scene3d?.wake(); });
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    try { const THREE = await RelV.three(); await document.fonts?.ready; scene3d = build(THREE); view.classList.add('ready'); }
    catch { section.classList.add('flat'); } // Without WebGL the photographs and the text carry the story.
  }, { rootMargin: '900px 0px' });
  // The page opens without it: loading starts with the first scroll, or at once when the visitor lands further down.
  if (scrollY > 0) near.observe(section); else addEventListener('scroll', () => near.observe(section), { once: true, passive: true });

  function build(THREE) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    const small = innerWidth < 861;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !small; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 60), root = new THREE.Group(); scene.add(root);

    // A small studio of light panels, so metal and glass have something to reflect.
    const studio = new THREE.Scene(), glow = (x, y, z, w, h, colour, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).convertSRGBToLinear().multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
    studio.background = new THREE.Color('#2a1a16').convertSRGBToLinear(); glow(-6, 6, 5, 6, 6, '#ffe2ad', 5); glow(7, 2, 3, 3, 9, '#fff4e0', 2.2); glow(0, -7, 2, 12, 5, '#7a1c2a', 1.2); glow(3, 5, -7, 9, 4, '#ffb800', 2);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(studio, .04).texture; pmrem.dispose();
    const sun = new THREE.DirectionalLight('#ffe9c4', 2.1); sun.position.set(-4, 6, 7); sun.castShadow = !small; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); scene.add(sun);
    const rim = new THREE.DirectionalLight('#ff8a5c', .9); rim.position.set(5, 1, -5); scene.add(rim);

    // Drawing helpers
    const texture = (w, h, picture) => { const c = document.createElement('canvas'); c.width = w; c.height = h; picture(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
    const paint = colour => new THREE.Color(colour).convertSRGBToLinear(); // this version of Three.js expects linear colours
    const material = (colour, roughness = .6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: paint(colour), roughness, metalness, envMapIntensity: .8, ...extra });
    const outline = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    function plate(w, h, d, r, mat, hole) {
      const shape = outline(w, h, r); if (hole) { const [hw, hh, hx = 0, hy = 0] = hole, p = new THREE.Path(); p.moveTo(hx - hw / 2, hy - hh / 2); p.lineTo(hx - hw / 2, hy + hh / 2); p.lineTo(hx + hw / 2, hy + hh / 2); p.lineTo(hx + hw / 2, hy - hh / 2); p.closePath(); shape.holes.push(p); }
      const bevel = Math.min(.02, d * .3), g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 });
      g.translate(0, 0, -d / 2 + bevel);
      const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5);
      return cast(new THREE.Mesh(g, mat));
    }
    const cast = mesh => { mesh.castShadow = mesh.receiveShadow = true; return mesh; };
    const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = cast(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
    const rod = (r, l, mat, x = 0, y = 0, z = 0, turn = 0, r2 = r) => { const m = cast(new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, 36), mat)); m.position.set(x, y, z); m.rotation.z = turn; return m; };
    const face = (w, h, map, z, extra = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .55, ...extra })); m.position.z = z; return m; };

    // Canvas cloth with a visible weave and a line of stitches.
    const weave = (w, h, print) => texture(w, h, (c) => {
      c.fillStyle = '#59292d'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = Math.random() * .16; c.fillStyle = (x + y) % 8 ? `rgba(0,0,0,${v + .06})` : `rgba(255,205,190,${v * .7})`; c.fillRect(x, y, 3, 3); }
      c.strokeStyle = '#a9787a'; c.lineWidth = 3; c.setLineDash([11, 7]); c.strokeRect(20, 20, w - 40, h - 40);
      print?.(c);
    });
    const cloth = map => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .006, roughness: .95, envMapIntensity: .7 });
    const WIDE = 2.1, TALL = 1.02, bag = new THREE.Group(); root.add(bag);
    const badge = weave(1024, 498, c => { c.setLineDash([]); c.fillStyle = '#fbf3e4'; c.textAlign = 'center'; c.font = '800 260px Bricolage, sans-serif'; c.fillText('SEPS', 512, 318); c.font = '600 40px Inter, sans-serif'; c.fillText('SMART ENERGY PORTABLE SYSTEM', 512, 384); });
    const plain = cloth(weave(1024, 498)), head = plate(WIDE, TALL, .1, .05, cloth(badge)); head.position.y = 2.05; bag.add(head);
    const steel = material('#c9c4bb', .28, .95), strap = material('#2b1517', .9);
    bag.add(box(.16, .5, .035, strap, 0, 2.72, 0));
    const hook = cast(new THREE.Mesh(new THREE.TorusGeometry(.17, .032, 14, 48), steel)); hook.scale.y = 1.65; hook.position.y = 3.16; hook.rotation.y = .5; bag.add(hook);

    const cells = texture(640, 320, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#101d3d'); g.addColorStop(.5, '#1d3767'); g.addColorStop(1, '#0c1730'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 7) { c.fillStyle = 'rgba(190,215,255,.13)'; c.fillRect(x, 0, 1.4, h); }
      c.fillStyle = '#0a1226'; for (let i = 1; i < 6; i++) c.fillRect(i * w / 6 - 2, 0, 4, h);
      c.fillStyle = '#d6dae3'; for (const y of [.25, .75]) c.fillRect(0, h * y - 2.5, w, 5);
      c.strokeStyle = '#e6e6e0'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    });
    const solar = new THREE.MeshPhysicalMaterial({ map: cells, roughness: .32, metalness: .25, clearcoat: 1, clearcoatRoughness: .06, emissive: paint('#ffb800'), emissiveIntensity: 0, emissiveMap: cells });
    const film = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .13, roughness: .08, clearcoat: 1, depthWrite: false });
    const folds = [], panels = [], windows = [];
    let parent = bag, start = head.position.y - TALL / 2;
    for (let i = 0; i < 4; i++) {
      const hinge = new THREE.Group(); hinge.position.y = start; parent.add(hinge);
      const leaf = plate(WIDE * .96, TALL * .98, .08, .04, plain, [1.32, .64]); leaf.position.y = -TALL / 2; hinge.add(leaf);
      const lining = box(1.5, .8, .012, strap, 0, -TALL / 2, -.045); hinge.add(lining);
      const panel = new THREE.Group(); panel.position.set(0, -TALL / 2, -.012); hinge.add(panel);
      panel.add(plate(1.4, .7, .035, .015, material('#d9d8d0', .5)), face(1.36, .66, null, .019)); panel.children[1].material = solar; panel.children[1].castShadow = true;
      const glass = face(1.32, .64, null, .034); glass.material = film; glass.position.y = -TALL / 2; hinge.add(glass);
      folds.push(hinge); panels.push(panel); windows.push(glass); parent = hinge; start = -TALL;
    }

    // Parts. home: inside the pocket behind the badge. out: where it floats when SEPS is open.
    const parts = {}, add = (name, out, turn, home = [0, 2.05, -.22]) => { const g = new THREE.Group(); g.userData = { home: new THREE.Vector3(...home), out: new THREE.Vector3(...out), turn: new THREE.Euler(...turn) }; root.add(g); return parts[name] = g; };
    const print = (w, h, base, details) => texture(w, h, c => { c.fillStyle = base; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { if (k % 2) x += (Math.random() - .5) * w * .4; else y += (Math.random() - .5) * h * .4; c.lineTo(x, y); } c.stroke(); } details(c); });
    const board = (g, w, h, map, side) => { g.add(plate(w, h, .05, .03, material(side, .5)), face(w - .03, h - .03, map, .027)); };
    const pins = (g, n, w, y, z = .05) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; g.add(box(w * .8, .055, .06, material('#15130f', .6), x, y, z)); g.add(box(.014, .014, .16, gold, x, y, z + .06)); } };
    const gold = material('#f0c25a', .3, .9), black = material('#17150f', .5);

    // Four 21700 cells in parallel, joined by nickel strips.
    const pack = add('pack', [2.75, 1.55, .5], [.12, -.42, 0]), wrap = texture(512, 512, (c, w, h) => { c.fillStyle = '#ffb800'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a1c2c'; c.fillRect(0, 0, w, 84); c.fillStyle = '#12100d'; c.font = '800 74px Bricolage, sans-serif'; for (const x of [20, 276]) { c.fillText('5000', x, 270); c.font = '600 42px Inter, sans-serif'; c.fillText('mAh', x, 322); c.font = '800 74px Bricolage, sans-serif'; } });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .37, cell = rod(.175, 1.16, new THREE.MeshPhysicalMaterial({ map: wrap, roughness: .35, clearcoat: .6 }), x, 0, 0); cell.rotation.y = 3.6 + i * .12; pack.add(cell, rod(.174, .03, steel, x, .59), rod(.06, .05, steel, x, .625), rod(.174, .03, steel, x, -.59)); }
    pack.add(box(1.24, .1, .014, steel, 0, .652, 0), box(1.24, .1, .014, steel, 0, -.61, 0)); pack.children.slice(-2).forEach(strip => { strip.rotation.x = Math.PI / 2; });

    const sensor = add('sensor', [2.45, .12, .75], [-.1, -.38, .04]);
    board(sensor, .86, .74, print(430, 370, '#4b2a86', c => { c.fillStyle = '#f4ede1'; c.font = '700 48px Inter, sans-serif'; c.fillText('INA219', 24, 330); c.fillStyle = '#10100f'; c.fillRect(70, 120, 90, 34); c.fillStyle = '#e8e2d4'; c.font = '700 24px Inter'; c.fillText('R100', 84, 146); }), '#3a1f6b');
    sensor.add(box(.17, .13, .05, black, .1, .03, .055)); pins(sensor, 6, .12, -.31); for (const x of [-.14, .14]) { sensor.add(box(.26, .2, .22, material('#2f8f4a', .5), x, .26, .13), rod(.05, .02, steel, x, .24, .245)); sensor.children[sensor.children.length - 1].rotation.x = Math.PI / 2; }
    const probe = add('probe', [3.6, .05, .75], [0, -.2, -.5]); probe.add(rod(.065, .62, steel, 0, -.1), rod(.05, .22, black, 0, .3, 0, 0, .07)); probe.children[0].material = steel;

    const esp = add('esp', [2.6, -1.35, .8], [-.12, -.36, .03]);
    board(esp, .92, 1.62, print(460, 810, '#191816', c => { c.fillStyle = '#f4ede1'; c.font = '700 34px Inter'; c.fillText('ESP32', 170, 770); c.font = '600 20px Inter'; for (let i = 0; i < 15; i++) { c.fillText('D' + (i + 2), 44, 120 + i * 44); c.fillText('D' + (i + 18), 372, 120 + i * 44); } }), '#100f0d');
    esp.add(plate(.6, .74, .07, .02, material('#cfcac0', .32, .9)), box(.6, .2, .02, material('#22201c', .7), 0, .72, .035)); esp.children[2].position.set(0, .22, .065);
    const etched = texture(300, 370, c => { c.fillStyle = '#c4bfb4'; c.fillRect(0, 0, 300, 370); c.fillStyle = '#4c483f'; c.font = '700 34px Inter'; c.fillText('ESP32', 40, 90); c.font = '500 24px Inter'; c.fillText('WiFi + Bluetooth', 40, 130); }); esp.add(face(.56, .7, etched, .102, { metalness: .7, roughness: .4 })); esp.children[esp.children.length - 1].position.y = .22;
    esp.add(box(.24, .16, .1, steel, 0, -.77, .06), box(.13, .13, .04, black, -.26, -.42, .05), box(.13, .13, .04, black, .26, -.42, .05)); const led = box(.05, .05, .03, material('#ff5a3c', .4, 0, { emissive: paint('#ff4a22'), emissiveIntensity: 2 }), .12, -.36, .045); esp.add(led);
    for (const x of [-.42, .42]) for (let i = 0; i < 15; i++) esp.add(box(.018, .018, .2, gold, x, .6 - i * .088, -.06));

    // The display shows the same values as the panel above, in the yellow and blue zones of the real one.
    const oled = add('oled', [2.35, -2.75, 1], [-.1, -.3, 0]), screen = document.createElement('canvas'); screen.width = 512; screen.height = 256; const ink = screen.getContext('2d'), glass = new THREE.CanvasTexture(screen); glass.encoding = THREE.sRGBEncoding;
    board(oled, 1.16, 1.06, print(580, 530, '#13243f', () => {}), '#0e1b30'); oled.add(box(1.08, .7, .06, black, 0, -.02, .05)); const lit = new THREE.Mesh(new THREE.PlaneGeometry(1, .5), new THREE.MeshBasicMaterial({ map: glass, toneMapped: false })); lit.position.set(0, .04, .082); oled.add(lit); pins(oled, 4, .12, .45);
    const speaker = add('speaker', [3.72, -2.7, .85], [-.1, -.45, 0]); speaker.add(rod(.46, .16, black), rod(.4, .02, material('#2b2823', .85), 0, .09, 0), rod(.17, .05, steel, 0, .1, 0, 0, .2)); speaker.children.forEach(m => { m.rotation.x = Math.PI / 2; [m.position.y, m.position.z] = [0, m.position.y]; });
    function paintScreen() {
      const r = RelV.seps || { watts: 2.1, battery: 82, volts: 4.02, temperature: 34 }, n = (v, d) => v.toLocaleString(RelV.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
      ink.fillStyle = '#04060a'; ink.fillRect(0, 0, 512, 256); ink.fillStyle = '#ffd21a'; ink.font = '700 44px Inter, sans-serif'; ink.fillText('SEPS', 16, 48); ink.fillRect(400, 18, 90, 34); ink.fillRect(490, 27, 8, 16); ink.fillStyle = '#04060a'; ink.fillRect(405, 23, 80 * (1 - r.battery / 100), 24);
      ink.fillStyle = '#5fc4ff'; ink.font = '800 92px Bricolage, sans-serif'; ink.fillText(`${n(r.battery, 0)}%`, 14, 158); ink.font = '600 40px Inter, sans-serif'; ink.textAlign = 'right'; ink.fillText(`${n(r.watts, 1)} W`, 496, 120); ink.fillText(`${n(r.temperature, 0)} °C`, 496, 170); ink.textAlign = 'left'; ink.fillRect(16, 196, 480 * r.battery / 100, 34); glass.needsUpdate = true;
    }
    const phone = add('phone', [1.75, -.55, .7], [-.08, -.35, .05], [1.75, -.55, .7]);
    phone.add(plate(1, 2.05, .1, .13, material('#1b1a18', .25, .6)), face(.92, 1.96, texture(460, 980, c => { const g = c.createLinearGradient(0, 0, 0, 980); g.addColorStop(0, '#5d1220'); g.addColorStop(1, '#12100d'); c.fillStyle = g; c.fillRect(0, 0, 460, 980); c.fillStyle = '#ffb800'; c.beginPath(); c.arc(230, 420, 128, 0, 7); c.fill(); c.fillStyle = '#12100d'; c.beginPath(); c.moveTo(250, 330); c.lineTo(180, 440); c.lineTo(226, 440); c.lineTo(208, 512); c.lineTo(282, 396); c.lineTo(234, 396); c.closePath(); c.fill(); c.fillStyle = '#f4ede1'; c.textAlign = 'center'; c.font = '700 52px Bricolage, sans-serif'; c.fillText('+ 5 V', 230, 640); }), .053, { emissive: '#ffffff', emissiveIntensity: .55 })); phone.children[1].material.emissiveMap = phone.children[1].material.map;

    // Wires: bent tubes between floating parts, and a cable to the phone.
    const wires = new THREE.Group(); root.add(wires);
    const wire = (from, to, colour, sag = .35, width = .017) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), m1 = a.clone().lerp(b, .33), m2 = a.clone().lerp(b, .66); m1.y -= sag * .8; m2.y -= sag; m1.z += .15; const curve = new THREE.CatmullRomCurve3([a, m1, m2, b]); const mesh = cast(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, width, 8), material(colour, .45, 0, { transparent: true }))); mesh.userData.curve = curve; return mesh; };
    const feed = wire([.95, .9, .3], [2.15, 1.2, .4], '#d8342a', .3);
    wires.add(feed, wire([.95, .8, .25], [2.3, .95, .4], '#23201b', .35), wire([2.6, .92, .5], [2.35, .4, .9], '#d8342a', .1), wire([2.75, .9, .5], [2.6, .4, .9], '#23201b', .12), wire([3.4, .35, .75], [2.85, -.65, .85], '#f4ede1', .25), wire([2.3, -.2, .85], [2.35, -.65, .85], '#f2c200', .05), wire([2.5, -.2, .85], [2.6, -.65, .85], '#3f8fd8', .06), wire([2.45, -2.1, .85], [2.35, -2.3, 1], '#3aa05a', .03), wire([2.9, -2, .85], [3.6, -2.35, .9], '#f2c200', .15));
    const cable = wire([.6, 1.55, .1], [1.75, -1.55, .72], '#f4ede1', .75, .026); root.add(cable);
    const routes = [new THREE.CatmullRomCurve3([[0, -1.6, .2], [.2, -.2, .3], [.5, .7, .3], [.95, .9, .3]].map(p => new THREE.Vector3(...p))), feed.userData.curve, cable.userData.curve];
    const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(.036, 10, 8), new THREE.MeshBasicMaterial({ color: paint('#ffc21f'), toneMapped: false }), 42); sparks.frustumCulled = false; root.add(sparks);

    // One view per step: camera, look-at point, how far SEPS is open, and which labels show.
    const VIEWS = [
      { eye: [-2.4, 2.3, 7.4], at: [0, 2.3, 0], open: 0, fold: 1 }, { eye: [-5.2, .9, 11.6], at: [.35, .1, .5], open: .75, fold: 0, lift: 1 }, { eye: [1, 2.1, 7.4], at: [2.45, 1.45, .4], open: 1, fold: 0 },
      { eye: [2.1, .5, 6.2], at: [2.9, .05, .6], open: 1, fold: 0 }, { eye: [1.1, -.9, 7], at: [2.6, -1.3, .7], open: 1, fold: 0 }, { eye: [2.2, -2.3, 6.4], at: [3, -2.7, .8], open: 1, fold: 0 }, { eye: [3, 1, 12.4], at: [.75, .35, 0], open: 0, fold: 0, phone: 1 }
    ];
    const blend = (key, i, f) => (VIEWS[i][key] || 0) * (1 - f) + (VIEWS[i + 1]?.[key] ?? VIEWS[i][key] ?? 0) * f;
    const eye = new THREE.Vector3(), at = new THREE.Vector3(), spot = new THREE.Vector3(), dummy = new THREE.Object3D(), none = new THREE.Quaternion(), turned = new THREE.Quaternion();
    const SHIFT = .17, HOLD = .22; // Each view rests a while before the next one starts.
    let width = 0, height = 0, aspect = 1, spin = 0, drag = null, frame = 0, last = 0, clock = 0, visible = false, painted = -9;

    function pose() {
      const i = Math.min(VIEWS.length - 1, Math.floor(position)), f = ease((position - i - HOLD) / (1 - HOLD * 2)), next = Math.min(i + 1, VIEWS.length - 1);
      const open = blend('open', i, f), fold = blend('fold', i, f), lift = blend('lift', i, f), charge = blend('phone', i, f), sway = reduced.matches ? 0 : Math.sin(clock * .9) * .02;
      const angles = [170, -166, 170, -166]; folds.forEach((hinge, k) => { const late = ease(fold * 1.5 - (3 - k) * .16); hinge.rotation.x = angles[k] * Math.PI / 180 * late + sway * (k ? .5 : .3); });
      panels.forEach((panel, k) => { panel.position.z = -.012 + lift * (1 + k * .12); panel.rotation.y = lift * -.16; panel.position.x = lift * .12 * k; }); windows.forEach(w => { w.visible = lift < .02; });
      solar.emissiveIntensity = (lift * .22 + charge * .2) * (1 + Math.sin(clock * 1.7) * .25);
      root.rotation.y = spin + (open < .5 ? Math.sin(clock * .35) * .05 : 0); bag.rotation.z = sway;
      Object.entries(parts).forEach(([name, g], k) => {
        const amount = name === 'phone' ? charge : ease(open * 1.35 - k * .05), { home, out, turn } = g.userData; g.visible = amount > .01;
        g.position.lerpVectors(home, out, amount); if (name === 'phone') g.position.x += (1 - charge) * 2.4;
        turned.setFromEuler(turn); g.quaternion.slerpQuaternions(none, turned, amount); g.scale.setScalar(name === 'phone' ? 1 : .55 + amount * .45);
        if (!reduced.matches) g.position.y += Math.sin(clock * .8 + k * 1.3) * .025 * amount;
      });
      const wired = ease((open - .8) / .2); wires.visible = wired > 0; wires.children.forEach(w => { w.material.opacity = wired; }); cable.visible = charge > .6; cable.material.opacity = ease((charge - .6) / .4);
      const flow = [Math.max(lift, charge), wired * (position < 2.6 ? 1 : .35), cable.visible ? charge : 0];
      for (let k = 0; k < sparks.count; k++) {
        const r = k % 3, strength = flow[r], t = (Math.floor(k / 3) / 14 + clock * .16) % 1; routes[r].getPoint(t, dummy.position); dummy.scale.setScalar(strength > .05 ? strength * Math.sin(t * Math.PI) ** .5 : 0); dummy.updateMatrix(); sparks.setMatrixAt(k, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      eye.fromArray(VIEWS[i].eye).lerp(spot.fromArray(VIEWS[next].eye), f); at.fromArray(VIEWS[i].at).lerp(spot.fromArray(VIEWS[next].at), f);
      // Narrow screens step back until everything fits.
      eye.sub(at).multiplyScalar(Math.max(1, (open > .9 ? .86 : .74) / (innerWidth < 861 ? aspect : aspect * .62))).add(at); camera.position.copy(eye); camera.lookAt(at);
      led.material.emissiveIntensity = Math.sin(clock * 5) > .2 ? 2.4 : .3;
    }
    function label() {
      const now = Math.round(position), rest = Math.abs(position - now) < .34;
      for (const tag of tags) {
        const show = rest && +tag.dataset.on === now; tag.classList.toggle('on', show); if (!show) continue;
        const name = tag.dataset.part; if (name === 'panel') panels[1].getWorldPosition(spot); else parts[name].getWorldPosition(spot);
        spot.x += +tag.dataset.x || 0; spot.y += +tag.dataset.y || 0; spot.project(camera);
        const x = Math.min(width - tag.offsetWidth - 8, Math.max(8, (spot.x * .5 + .5) * width - tag.offsetWidth / 2)), y = Math.min(height - 40, Math.max(8, (-spot.y * .5 + .5) * height)); tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    }
    function render(now) {
      frame = 0; const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || .016)); last = now; if (!RelV.paused) clock += dt;
      const still = reduced.matches, before = position; position = still ? target : position + (target - position) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - position) < .0008) position = target;
      if (!drag) spin *= Math.exp(-dt * 2.2);
      if (clock - painted > 2 || painted < 0) { painted = clock; paintScreen(); }
      pose(); renderer.render(scene, camera); label();
      if (visible && !document.hidden && (!still && !RelV.paused || before !== position || drag || Math.abs(spin) > .002)) frame = requestAnimationFrame(render);
    }
    const wake = () => { if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(render); } };
    function resize() { width = view.clientWidth; height = view.clientHeight; aspect = width / height; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.8)); renderer.setSize(width, height, false); camera.aspect = aspect;
      // On wide screens the text owns the left side, so the scene is centred in what remains.
      if (innerWidth < 861) camera.clearViewOffset(); else camera.setViewOffset(width, height, -width * SHIFT, 0, width, height);
      camera.updateProjectionMatrix(); wake(); }
    new ResizeObserver(resize).observe(view);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(view);
    canvas.addEventListener('pointerdown', event => { drag = { x: event.clientX, spin }; canvas.setPointerCapture(event.pointerId); wake(); });
    canvas.addEventListener('pointermove', event => { if (drag) { spin = Math.max(-1.3, Math.min(1.3, drag.spin + (event.clientX - drag.x) * .006)); wake(); } });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; wake(); });
    for (const type of ['relv:motion', 'visibilitychange']) document.addEventListener(type, wake);
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); cancelAnimationFrame(frame); frame = 0; }); canvas.addEventListener('webglcontextrestored', wake);
    position = target; resize();
    return { wake };
  }
})();
