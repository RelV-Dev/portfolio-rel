// The 3D solar system around the hero portrait: a WebGL sun, and six planets on tilted
// orbits that really pass behind and in front of the photo.
(() => {
  'use strict';
  const RelV = window.RelV;
  // Shared with the GitHub scene, so both suns have the same living surface.
  RelV.sunNoise = `
    float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}
    vec3 sunSurface(vec3 n,float t){
      vec3 q=n*2.3+vec3(0.,t*.05,0.);float w=fbm(q+t*.04);float f=fbm(q*1.5+w*2.2);
      vec3 c=mix(vec3(.93,.42,.02),vec3(1.,.72,0.),smoothstep(.22,.55,f));
      return mix(c,vec3(1.,.9,.56),smoothstep(.55,.82,f)*.85);}`;

  const host = document.querySelector('.hero-portrait'), panel = host.querySelector('.panel');
  const planets = [...host.querySelectorAll('.planet')], shades = planets.map(node => node.querySelector('.shade'));
  const back = host.querySelector('.orbit-back'), front = host.querySelector('.orbit-front');
  const behind = back.getContext('2d'), before = front.getContext('2d');
  const portrait = host.querySelector('.portrait');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  // Colours of the panel near and far from the sun, tint of the sun, strength of its rays, and how much it is a moon.
  const SKIES = {
    pagi: [.66, .26, .17, .40, .09, .10, 1.04, .98, .9, 1.05, 0], siang: [.541, .110, .173, .33, .045, .09, 1, 1, 1, 1, 0],
    senja: [.58, .13, .08, .19, .03, .09, 1.02, .70, .55, 1.25, 0], malam: [.155, .115, .13, .06, .05, .055, 1, 1, 1, .2, 1]
  };
  const skyNow = () => { const sky = [...(SKIES[RelV.sky] || SKIES.siang)]; if (RelV.power != null) sky[9] *= .6 + RelV.power * 1.3; if (RelV.rain) sky[9] *= 1 - RelV.rain * .6; return sky; };
  let sky = skyNow();
  // r: radius, inc: how open the ellipse looks, roll: tilt on screen, speed: radians per second.
  const ORBITS = [{ r: .55, inc: .3, roll: -.4, speed: .34 }, { r: .61, inc: .36, roll: .12, speed: -.25 }, { r: .67, inc: .25, roll: .52, speed: .2 }];
  const bodies = planets.map((node, i) => ({ node, shade: shades[i], orbit: ORBITS[i % 3], angle: .5 + (i % 3) * 2.2 + (i > 2 ? Math.PI : 0) }));

  let width = 0, size = 0, tall = 0, cx = 0, cy = 0, reach = 1, ratio = 1;
  let mx = 0, my = 0, tx = 0, ty = 0, energy = 0, pace = 1, hovered = null, visible = false, frame = 0, last = 0, clock = 0;

  function measure() {
    const box = host.getBoundingClientRect();
    width = box.width; reach = innerWidth < 861 ? .8 : 1; ratio = Math.min(devicePixelRatio || 1, innerWidth < 861 ? 1.25 : 1.75);
    size = width * 1.9 * reach; tall = width * 1.35 * reach; cx = width / 2; cy = box.height * .585;
    for (const canvas of [back, front]) {
      canvas.width = Math.round(size * ratio); canvas.height = Math.round(tall * ratio);
      canvas.style.cssText = `width:${size}px;height:${tall}px;left:${cx - size / 2}px;top:${cy - tall / 2}px`;
    }
  }
  // z points at the viewer. Perspective makes near planets larger, as a camera would.
  function project(orbit, angle) {
    const r = orbit.r * width * reach, roll = orbit.roll + mx * .16, open = orbit.inc + my * .1;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r, y = z * open, s = 1 / (1 - z / (width * 2.5));
    return { x: (x * Math.cos(roll) - y * Math.sin(roll)) * s, y: (x * Math.sin(roll) + y * Math.cos(roll)) * s, z: z / r, s };
  }
  // Colour and width change slowly along an orbit, so each brush stroke covers several points.
  function stroke(orbit, from, to, strokes, paint) {
    const POINTS = 5, step = (to - from) / strokes / POINTS;
    let point = project(orbit, from);
    for (let i = 0; i < strokes; i++) {
      const middle = project(orbit, from + (i + .5) * step * POINTS), layer = middle.z < 0 ? behind : before;
      paint(layer, middle, (i + 1) / strokes);
      layer.beginPath(); layer.moveTo(point.x, point.y);
      for (let k = 1; k <= POINTS; k++) { point = project(orbit, from + (i * POINTS + k) * step); layer.lineTo(point.x, point.y); }
      layer.stroke();
    }
  }
  function draw() {
    for (const layer of [behind, before]) {
      layer.setTransform(ratio, 0, 0, ratio, size * ratio / 2, tall * ratio / 2);
      layer.clearRect(-size / 2, -tall / 2, size, tall);
    }
    for (const orbit of ORBITS) stroke(orbit, 0, TAU, 20, (layer, point) => {
      layer.lineWidth = .7 + point.s * .5; layer.strokeStyle = `rgba(255,206,92,${(.2 + (point.z + 1) * .16).toFixed(3)})`;
    });
    for (const body of bodies) {
      const { orbit, node } = body, point = project(orbit, body.angle), direction = Math.sign(orbit.speed);
      // Comet tail along the path the planet has just travelled.
      stroke(orbit, body.angle - direction * 1.05, body.angle, 12, (layer, p, t) => {
        layer.lineWidth = Math.max(.5, t * t * 7 * p.s); layer.strokeStyle = `rgba(255,190,40,${(t * t * .8).toFixed(3)})`;
      });
      const grow = node === hovered ? 1.28 : 1;
      node.style.transform = `translate3d(${(cx + point.x).toFixed(1)}px,${(cy + point.y).toFixed(1)}px,0) scale(${(point.s * grow).toFixed(3)})`;
      node.style.zIndex = point.z < 0 ? 2 : 5;
      node.style.setProperty('--far', Math.max(0, -point.z * .5).toFixed(2));
      // The lit side always faces the sun behind the head.
      body.shade.style.transform = `rotate(${Math.atan2(width * .466 - cy - point.y, -point.x).toFixed(2)}rad)`;
    }
    portrait.style.transform = `translate3d(${(mx * -7).toFixed(1)}px,0,0)`;
  }

  // WebGL sun. Software renderers are refused, and the flat CSS sun stays in place.
  let sun = null;
  function createSun() {
    const canvas = document.createElement('canvas'); canvas.className = 'sun-gl';
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    const compile = (type, source) => { const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); return shader; };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 size,lean;uniform vec3 near0,far0,tint;uniform float t,beam,moon;${RelV.sunNoise}
      float beams(float a,float n,float turn,float soft){return smoothstep(.5-soft,.5+soft,.5+.5*sin(a*n+turn));}
      void main(){
        vec2 p=(gl_FragCoord.xy-vec2(size.x*.5,size.y-size.x*.466))/(size.x*.37);p-=lean*.05;
        float d=length(p),a=atan(p.y,p.x);
        // Two layers of light turning against each other give the rays depth.
        float flick=.75+.5*noise(vec3(cos(a)*2.,sin(a)*2.,t*.25));
        float far=beams(a,24.,t*.12,.32)*exp(-(d-1.)*.95),near=beams(a,11.,-t*.09,.5)*exp(-(d-1.)*1.9);
        vec3 bg=mix(near0,far0,smoothstep(1.,2.7,d));
        bg+=(vec3(.20,.06,-.02)*far*flick+vec3(.32,.19,-.03)*near*flick*.8)*beam;
        bg+=mix(vec3(.85,.72,-.12)*tint,vec3(.42,.38,.32),moon)*exp(-max(d-1.,0.)*7.)*.55;
        // Stars fade in after dark.
        vec2 grid=gl_FragCoord.xy/size.x*26.,cell=floor(grid);float seed=hash(vec3(cell,3.));
        vec2 off=fract(grid)-.5-(vec2(hash(vec3(cell,5.)),hash(vec3(cell,7.)))-.5)*.6;
        bg+=moon*step(.72,seed)*smoothstep(.085,.0,length(off))*(.45+.4*sin(t*1.5+seed*60.))*vec3(1.,.93,.78);
        vec3 col=bg;
        if(d<1.02){
          float z=sqrt(max(0.,1.-d*d));vec3 n=vec3(p,z);
          float r=t*.07+lean.x*.35,q=lean.y*.25+.25;
          n.yz=mat2(cos(q),-sin(q),sin(q),cos(q))*n.yz;n.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*n.xz;
          vec3 s=sunSurface(n,t);
          s*=tint;
          float grain=dot(s,vec3(.3,.45,.25));s=mix(s,vec3(1.,.95,.85)*(.55+grain*.55),moon);
          s*=mix(.62,1.06,pow(z,.42));s+=vec3(.45,.16,0.)*pow(1.-z,4.)*(1.-moon);
          col=mix(s,bg,smoothstep(.99,1.008,d));
        }
        gl_FragColor=vec4(col+(hash(vec3(gl_FragCoord.xy,1.))-.5)/160.,1.);
      }`));
    gl.linkProgram(program);
    // Asking for the result too early would freeze the page while the driver compiles.
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    let size, time, lean, colours, painted = 0, ready = false;
    function prepare() {
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { sun = null; return false; }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
      [size, time, lean] = ['size', 't', 'lean'].map(name => gl.getUniformLocation(program, name));
      colours = ['near0', 'far0', 'tint', 'beam', 'moon'].map(name => gl.getUniformLocation(program, name));
      panel.append(canvas); ready = true; sun.resize(); return true;
    }
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); canvas.remove(); sun = null; });
    return {
      resize() {
        if (!ready) return;
        const scale = Math.min(devicePixelRatio || 1, innerWidth < 861 ? 1.25 : 1.5);
        canvas.width = Math.round(panel.clientWidth * scale); canvas.height = Math.round(panel.clientHeight * scale);
        gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(size, canvas.width, canvas.height); painted = 0;
      },
      redraw() { painted = 0; this.draw(performance.now()); },
      draw(now) {
        if (!ready && !prepare()) return;
        if (painted && now - painted < 30) return; // The surface moves slowly; 30 fps is enough.
        painted = now;
        [0, 3, 6].forEach((at, i) => gl.uniform3f(colours[i], sky[at], sky[at + 1], sky[at + 2])); gl.uniform1f(colours[3], sky[9]); gl.uniform1f(colours[4], sky[10]);
        gl.uniform1f(time, clock); gl.uniform2f(lean, mx, -my); gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.classList.add('ready');
      }
    };
  }

  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || RelV.paused) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    const ease = 1 - Math.exp(-dt * 5), wanted = skyNow(), dawn = 1 - Math.exp(-dt * 1.8);
    sky = sky.map((value, i) => value + (wanted[i] - value) * dawn);
    mx += (tx - mx) * ease; my += (ty - my) * ease;
    energy *= Math.exp(-dt * 1.8); pace += ((hovered ? .06 : 1 + energy) - pace) * (1 - Math.exp(-dt * 6));
    clock += dt * (1 + energy * .4);
    bodies.forEach((body, i) => {
      const old = body.angle; body.angle += body.orbit.speed * pace * dt;
      // A soft note each time a planet crosses in front of the portrait.
      const turns = angle => Math.floor((angle - Math.PI / 2) / TAU);
      if (turns(old) !== turns(body.angle)) RelV.sound?.note(i, { gain: .05, pan: Math.max(-.5, Math.min(.5, mx)) });
    });
    draw(); sun?.draw(now);
    queue();
  }
  function queue() { if (!frame && !reduced) frame = requestAnimationFrame(tick); }

  function start() {
    measure(); draw(); host.classList.add('solar');
    new ResizeObserver(() => { measure(); draw(); sun?.resize(); }).observe(host);
    if (reduced) return;
    if (!navigator.connection?.saveData) sun = createSun();

    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; if (visible) queue(); }).observe(host);
    document.addEventListener('visibilitychange', queue);
    document.addEventListener('relv:motion', queue);
    // With motion paused, a new sky still appears, in a single frame.
    document.addEventListener('relv:sky', () => { if (RelV.paused) { sky = skyNow(); sun?.redraw(); } });
    let scrolled = scrollY;
    addEventListener('scroll', () => { energy = Math.min(7, energy + Math.abs(scrollY - scrolled) * .006); scrolled = scrollY; }, { passive: true });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', event => {
      if (visible) { tx = event.clientX / innerWidth * 2 - 1; ty = event.clientY / innerHeight * 2 - 1; }
    }, { passive: true });
    bodies.forEach(({ node }, i) => {
      const enter = () => { if (hovered !== node) { hovered = node; RelV.sound?.note(i, { gain: .16 }); if (RelV.paused) draw(); } };
      const leave = () => { hovered = null; if (RelV.paused) draw(); };
      node.addEventListener('pointerenter', enter); node.addEventListener('focus', enter);
      node.addEventListener('pointerleave', leave); node.addEventListener('blur', leave);
    });
  }
  // The page is readable first: start once the browser is idle and the portrait is really in view.
  // On phones it opens below the fold, so nothing is spent on it until the visitor scrolls.
  const idle = () => (window.requestIdleCallback || setTimeout)(start, { timeout: 1500 });
  const wait = () => new IntersectionObserver((entries, observer) => {
    if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); idle(); }
  }, { threshold: .4 }).observe(host);
  if (document.readyState === 'complete') wait(); else addEventListener('load', wait);
})();
