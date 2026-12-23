// Warp gallery: an endless, draggable strip of project cards drawn with WebGL.
// Front card flat; left cards curl toward you and fall, right cards sweep up.
// Extras: liquid ripple with drag speed, floor reflections, light film grain,
// and a large, fixed "SELEK" behind the strip.
import { reduce } from '../utils/motion.js'; // shared "less motion" check
(() => {
  const root = document.getElementById('warp');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const cap = {
    title: root.querySelector('.wp-title'), sub: root.querySelector('.wp-sub'), num: root.querySelector('.wp-num'),
    count: root.querySelector('.wp-count'), link: root.querySelector('.wp-link'), box: root.querySelector('.wp-caption'),
  };
  const bgTitle = root.querySelector('.wp-bgtitle');
  const finePointer = matchMedia('(pointer: fine)').matches;

  const items = [
    { img: '/assets/nv-hero.webp', title: 'Novi vrtovi · Blok B', short: 'NOVI VRTOVI', sub: 'Interactive 3D apartment configurator', href: 'https://selek07.github.io/novi-vrtovi-blok-b/', label: 'Live demo' },
    { img: '/assets/kalkulator-full.webp', title: 'Wood Usage Calculator', short: 'CALCULATOR', sub: 'Wood & profit calculator for a CNC laser shop', href: 'https://github.com/Selek07/Selek07-Ligis-profit-kalkulator-', label: 'GitHub' },
    { img: '/assets/nortpeak-site.webp', title: 'Nortpeak Technologies', short: 'NORTPEAK', sub: 'Studio website & brand', href: 'https://selek07.github.io/norpeak-website/', label: 'Live site' },
    { img: '/assets/house-summer.webp', title: 'New Build → Finished Home', short: 'NEW BUILD', sub: 'Raw drone shot → AI summer & winter', href: '#work', label: 'Case' },
    { img: '/assets/vrtec.webp', title: 'Vrtec Videm', short: 'VRTEC', sub: 'Blender previs on real drone footage', href: '#work', label: 'Case' },
    { img: '/assets/lista-logo.webp', title: 'List for Videm Municipality', short: 'VIDEM LIST', sub: 'Local election Q&A video series', href: '#work', label: 'Case', contain: true, bg: [1, 1, 1] },
  ];
  const N = items.length;

  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false });
  if (!gl) { root.classList.add('no-gl'); buildFallback(); return; }

  /* ---------- shaders ---------- */
  const VS = `
    attribute vec2 aPos;
    uniform vec2 uView;      // canvas size in CSS px
    uniform vec2 uSize;      // card size
    uniform float uX;        // card centre x (CSS px, 0 = canvas centre)
    uniform float uShiftY;   // cards sit a bit above centre to leave room for reflections
    uniform float uFocal;
    uniform float uCurlL, uCurlR, uR, uDrop, uRise;
    uniform float uVel;      // signed drag speed
    uniform float uTime;
    uniform float uReflect;  // 1 = draw the floor reflection
    varying vec2 vUv;
    varying float vShade, vFade, vBend;
    void main(){
      vUv = aPos;
      float x0 = uX + (aPos.x - 0.5) * uSize.x;
      float x = x0;
      float y = (0.5 - aPos.y) * uSize.y;
      if (uReflect > 0.5) y = -uSize.y - y - 18.0;            // mirror under the card
      float z = 0.0, shade = 1.0, fade = 1.0, bend = 0.0;

      // liquid ripple that runs through the strip with drag speed
      y += sin(x0 * 0.011 - uTime * 5.0) * abs(uVel) * 0.22;

      float d = uCurlL - x0;                                   // LEFT: curl toward you and fall
      if (d > 0.0) {
        float th = d / uR, tc = min(th, 1.6);
        x = uCurlL - uR * sin(tc);
        z = uR * (1.0 - cos(tc));
        float extra = max(0.0, th - 1.6) * uR;
        x -= cos(1.6) * extra; z += sin(1.6) * extra;
        y -= uDrop * d * d;
        bend = clamp(th / 1.6, 0.0, 1.0);
        shade = 1.0 - 0.35 * bend;
        fade = 1.0 - smoothstep(2.2, 3.4, th);
      }
      float e = x0 - uCurlR;                                   // RIGHT: bend a little and sweep up
      if (e > 0.0) {
        float th = e / uR, tc = min(th, 1.6);
        x = uCurlR + uR * sin(tc);
        z = uR * (1.0 - cos(tc));
        float extraR = max(0.0, th - 1.6) * uR;
        x += cos(1.6) * extraR; z += sin(1.6) * extraR;
        y += uRise * e * e;
        bend = clamp(th / 1.6, 0.0, 1.0);
        shade = 1.0 - 0.35 * bend;
        fade = 1.0 - smoothstep(2.2, 3.4, th);
      }

      float nx = clamp(x / (uView.x * 0.6), -1.0, 1.0);        // the strip bows with drag speed
      z += cos(nx * 1.5708) * uVel;
      y *= 1.0 + abs(uVel) * 0.0012 * (1.0 - nx * nx);

      vShade = shade; vFade = fade; vBend = bend;
      float w = (uFocal - z) / uFocal;
      gl_Position = vec4(x / (uView.x * 0.5), (y + uShiftY) / (uView.y * 0.5), 0.0, w);
    }`;
  const FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uTex;
    uniform vec2 uSize, uImg, uMouse;
    uniform float uContain, uLoaded, uTime, uVelA, uHover, uFront, uReflect;
    uniform vec3 uBg;
    varying vec2 vUv;
    varying float vShade, vFade, vBend;

    vec3 pick(vec2 uv){
      float pa = uSize.x / uSize.y, ia = uImg.x / uImg.y;
      if (uContain < 0.5) {
        if (ia > pa) uv.x = (uv.x - 0.5) * pa / ia + 0.5; else uv.y = (uv.y - 0.5) * ia / pa + 0.5;
        return texture2D(uTex, clamp(uv, 0.001, 0.999)).rgb;
      }
      float s = 0.8;
      if (ia > pa) { uv.y = (uv.y - 0.5) * pa / ia / s + 0.5; uv.x = (uv.x - 0.5) / s + 0.5; }
      else { uv.x = (uv.x - 0.5) * ia / pa / s + 0.5; uv.y = (uv.y - 0.5) / s + 0.5; }
      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) return texture2D(uTex, uv).rgb;
      return uBg;
    }

    void main(){
      vec2 p = (vUv - 0.5) * uSize;                           // rounded corners
      vec2 q = abs(p) - (uSize * 0.5 - 14.0);
      float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 14.0;
      float edge = 1.0 - smoothstep(-1.0, 0.6, dist);

      vec2 uv = vUv;
      // lens bulge under the cursor (front card only)
      float lens = uHover * uFront;
      if (lens > 0.001) {
        vec2 dm = uv - uMouse;
        float dd = length(dm * vec2(uSize.x / uSize.y, 1.0));
        uv -= dm * 0.22 * lens * smoothstep(0.42, 0.0, dd);
      }
      // liquid wobble with speed
      uv.y += sin(uv.x * 14.0 + uTime * 5.0) * uVelA * 0.00022;
      uv.x += sin(uv.y * 9.0 + uTime * 3.0) * uVelA * 0.00018;
      // bent cards: zoomed sideways and smeared
      uv.x = 0.5 + (uv.x - 0.5) * (1.0 - vBend * 0.35);
      float spread = vBend * 0.022 + uReflect * 0.012;
      vec3 col = pick(uv) * 0.28
        + (pick(uv + vec2(spread, 0.0)) + pick(uv - vec2(spread, 0.0))) * 0.2
        + (pick(uv + vec2(2.0 * spread, 0.0)) + pick(uv - vec2(2.0 * spread, 0.0))) * 0.11
        + (pick(uv + vec2(3.0 * spread, 0.0)) + pick(uv - vec2(3.0 * spread, 0.0))) * 0.05;

      col = mix(vec3(0.09, 0.09, 0.1), col, uLoaded);
      float n = fract(sin(dot(gl_FragCoord.xy + floor(uTime * 24.0) * 7.0, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * 0.03 * (1.0 - vBend);                 // light film grain, flat cards only
      float rim = smoothstep(-2.0, -0.5, dist) * 0.2 * (1.0 - vBend) * (1.0 - uReflect);
      col = col + rim;                                          // bends keep their true colours

      float a = edge * vFade;
      if (uReflect > 0.5) a *= smoothstep(0.45, 1.0, vUv.y) * 0.26;   // fades away from the card
      gl_FragColor = vec4(col, a);
    }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('warp gallery:', gl.getProgramInfoLog(prog)); root.classList.add('no-gl'); buildFallback(); return; }
  gl.useProgram(prog);
  const U = {};
  ['uView', 'uSize', 'uX', 'uShiftY', 'uFocal', 'uCurlL', 'uCurlR', 'uR', 'uDrop', 'uRise', 'uVel', 'uTime', 'uReflect',
   'uTex', 'uImg', 'uMouse', 'uContain', 'uLoaded', 'uVelA', 'uHover', 'uFront', 'uBg'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

  /* ---------- subdivided plane ---------- */
  const SX = 64, SY = 14;
  const verts = [], idx = [];
  for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) verts.push(i / SX, j / SY);
  for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) {
    const a = j * (SX + 1) + i, b = a + 1, c = a + SX + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

  /* ---------- textures ---------- */
  const setParams = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const tex = items.map((it) => {
    const t = gl.createTexture(); it.w = 16; it.h = 10;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([24, 24, 26, 255]));
    setParams();
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      setParams();
      it.w = img.naturalWidth; it.h = img.naturalHeight; it.fadeIn = performance.now();
      kick();
    };
        it.load = () => { img.src = it.img; };   // the download starts only when load() is called
    return t;
  });
  // start the downloads when the gallery is one screen away
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;           // not close yet, keep waiting
    near.disconnect();                       // close enough: stop watching
    items.forEach((it) => it.load());        // download the six pictures
  }, { rootMargin: '100% 0px' });            // "close" means one screen height above or below
  near.observe(root);                        // watch the gallery

  /* ---------- layout ---------- */
  let W = 0, H = 0, CW = 0, CH = 0, GAP = 0, STEP = 0, X0 = 0, SHIFT = 0;
  const layout = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = root.clientWidth;
    const mobile = W < 700;
    CW = Math.round(mobile ? W * 0.74 : Math.min(W * 0.53, 940));
    CH = Math.round(CW * (mobile ? 0.62 : 0.5));
    GAP = Math.round(Math.max(18, W * 0.028));
    const old = STEP;
    STEP = CW + GAP;
    X0 = 0;                                             // front card dead centre
    H = Math.round(CH * 2.15);
    SHIFT = Math.round(CH * 0.2);
    canvas.style.height = H + 'px';
    // SELEK sits so its top half shows above the cards and the cards pass over its lower half
    root.style.setProperty('--bgTop', Math.round(H / 2 - SHIFT - CH / 2 + 6) + 'px');
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (old) { target = Math.round(target / old) * STEP; current = target; }
    kick();
  };

  /* ---------- motion (endless) ---------- */
  let current = 0, target = 0, vel = 0, lastCur = 0, active = -1;
  const mod = (n, m) => ((n % m) + m) % m;
  const wrap = (v) => { const L = N * STEP; return v - L * Math.floor((v + L / 2) / L); };
  const idxAt = (t) => mod(Math.round(t / STEP), N);
  const step = (dir) => { target = (Math.round(target / STEP) + dir) * STEP; kick(); };

  // drag
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, t0: target, moved: 0, lx: e.clientX, lt: performance.now(), vx: 0, id: e.pointerId, captured: false };
    root.classList.add('pressing');
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.captured && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { drag.captured = true; root.classList.add('dragging'); canvas.setPointerCapture?.(drag.id); }
    if (!drag.captured) { if (Math.abs(dy) > 10) { drag = null; root.classList.remove('pressing'); } return; }
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    target = drag.t0 - dx * 1.1;
    const now = performance.now(), dt = Math.max(8, now - drag.lt);
    drag.vx = drag.vx * 0.6 + ((e.clientX - drag.lx) / dt) * 0.4;
    drag.lx = e.clientX; drag.lt = now;
    kick();
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null; root.classList.remove('dragging', 'pressing');
    if (!d.captured || d.moved < 6) { if (e && e.type === 'pointerup') clickAt(e.clientX); return; }
    target = Math.round((target - d.vx * 260) / STEP) * STEP;   // fling, then snap
    kick();
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  const frontRect = () => {
    const r = canvas.getBoundingClientRect();
    const fx = X0 + wrap(Math.round(current / STEP) * STEP - current);
    return { left: r.left + W / 2 + fx - CW / 2, top: r.top + H / 2 - SHIFT - CH / 2, r };
  };
  function clickAt(clientX) {
    const f = frontRect();
    if (clientX > f.left + CW) step(1);
    else if (clientX < f.left) step(-1);
    else openActive();
  }
  function openActive() {
    const it = items[idxAt(current)];
    if (it.href.startsWith('#')) document.querySelector(it.href)?.scrollIntoView({ behavior: 'smooth' });
    else window.open(it.href, '_blank', 'noopener');
  }

  // sideways wheel / trackpad swipes move the strip; vertical wheel still scrolls the page
  let wheelT;
  canvas.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    target += e.deltaX;
    clearTimeout(wheelT); wheelT = setTimeout(() => { target = Math.round(target / STEP) * STEP; kick(); }, 140);
    kick();
  }, { passive: false });

  root.querySelector('.wp-prev').addEventListener('click', () => step(-1));
  root.querySelector('.wp-next').addEventListener('click', () => step(1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'Enter' && e.target === root) openActive();
  });

  /* ---------- caption + giant title ---------- */
  const setCaption = (i) => {
    const it = items[i];
    cap.box.classList.remove('in'); void cap.box.offsetWidth;
    cap.title.textContent = it.title; cap.sub.textContent = it.sub;
    cap.num.textContent = String(i + 1).padStart(2, '0');
    cap.count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
    cap.link.textContent = it.label; cap.link.href = it.href;
    cap.link.target = it.href.startsWith('#') ? '' : '_blank';
    cap.box.classList.add('in');
  };

  /* ---------- render ---------- */
  let raf = 0, visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(root);
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  /* ---------- "SELEK" lights up with speed (drag/swipe, or a fast page scroll) ---------- */
  let spd = 0, glow = 0, glowIn = 0, glowDir = 0, gRaf = 0, gLast = 0, lastSY = scrollY, lastST = performance.now();
  const pushGlow = (v, dir) => {
    if (reduce || !bgTitle) return;
    if (v > glowIn) glowIn = v;
    if (dir) glowDir += (dir - glowDir) * 0.25;
    if (!gRaf) { gLast = performance.now(); gRaf = requestAnimationFrame(glowLoop); }
  };
  function glowLoop(t) {
    gRaf = 0;
    const dt = Math.min(0.05, Math.max(1 / 60, (t - gLast) / 1000)); gLast = t;   // rAF time can trail now()
    if (glowIn > glow) glow += (glowIn - glow) * Math.min(1, dt * 14);   // fast rise
    else glow = Math.max(glowIn, glow - dt * 2);                       // back to faint in ~0.5 s
    glowIn = 0;
    glowDir *= Math.pow(0.2, dt);
    bgTitle.style.setProperty('--g', glow.toFixed(3));
    bgTitle.style.setProperty('--gd', glowDir.toFixed(3));
    if (glow > 0.002) gRaf = requestAnimationFrame(glowLoop);
    else { glow = 0; bgTitle.style.setProperty('--g', '0'); }
  }
  addEventListener('scroll', () => {
    const now = performance.now(), dy = scrollY - lastSY, dt = Math.max(8, now - lastST);
    lastSY = scrollY; lastST = now;
    if (!visible) return;
    const sp = Math.abs(dy) / dt;                                      // px per ms
    if (sp > 2.2) pushGlow(Math.min(0.5, (sp - 2.2) / 6), 0);           // fast scroll only, and only "a bit"
  }, { passive: true });
  const t0 = performance.now();
  function frame(t) {
    raf = 0;
    const k = reduce ? 1 : (drag ? 0.25 : 0.085);
    current += (target - current) * k;
    const dv = current - lastCur; lastCur = current;
    vel += (Math.max(-70, Math.min(70, dv * 2.2)) - vel) * 0.2;
    // speed in cards per frame: a normal one-card step peaks near 0.085, so only real flicks light it up
    spd += (Math.abs(dv) / (STEP || 1) - spd) * 0.3;
    if (spd > 0.09) pushGlow(Math.min(1, (spd - 0.09) / 0.08), Math.sign(dv));
    const time = (t - t0) / 1000;

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uView, W, H);
    gl.uniform2f(U.uSize, CW, CH);
    gl.uniform1f(U.uShiftY, SHIFT);
    gl.uniform1f(U.uFocal, Math.max(1100, W * 1.1));
    gl.uniform1f(U.uCurlL, X0 - CW / 2 - GAP * 0.5);
    gl.uniform1f(U.uCurlR, X0 + CW / 2 + GAP * 0.5);
    gl.uniform1f(U.uR, CW * 0.3);
    gl.uniform1f(U.uDrop, (CH * 0.38) / Math.pow(W * 0.28, 2));
    gl.uniform1f(U.uRise, (CH * 0.75) / Math.pow(W * 0.3, 2));
    gl.uniform1f(U.uVel, reduce ? 0 : vel);
    gl.uniform1f(U.uVelA, reduce ? 0 : Math.abs(vel));
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uHover, 0);
    gl.uniform1i(U.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);

    // place every card on the endless loop, then draw right-to-left so curling cards sit on top
    const fi = Math.round(current / STEP);
    const list = [];
    for (let i = 0; i < N; i++) {
      const x = X0 + wrap(i * STEP - current);
      if (x > W / 2 + CW * 2 || x < -W / 2 - CW * 2.5) continue;
      list.push({ i, x });
    }
    list.sort((a, b) => b.x - a.x);
    let loading = false;
    for (const pass of [1, 0]) {                         // reflections first, cards on top
      gl.uniform1f(U.uReflect, pass);
      for (const { i, x } of list) {
        const it = items[i];
        const lf = it.fadeIn ? Math.min(1, (t - it.fadeIn) / 600) : 0;
        if (it.fadeIn && lf < 1) loading = true;
        gl.bindTexture(gl.TEXTURE_2D, tex[i]);
        gl.uniform1f(U.uX, x);
        gl.uniform2f(U.uImg, it.w, it.h);
        gl.uniform1f(U.uContain, it.contain ? 1 : 0);
        gl.uniform3f(U.uBg, ...(it.bg || [0.09, 0.09, 0.1]));
        gl.uniform1f(U.uLoaded, lf);
        gl.uniform1f(U.uFront, mod(fi, N) === i ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    const a = idxAt(current);
    if (a !== active) { active = a; setCaption(a); }
    root.style.setProperty('--progress', ((mod(current / STEP, N) / N) * 100).toFixed(2) + '%');

    const moving = Math.abs(target - current) > 0.15 || Math.abs(vel) > 0.05;
    if (drag || loading || moving) kick();
    else { current = target; vel = 0; }
  }

  addEventListener('resize', layout);
  layout();

  function buildFallback() {
    const list = document.createElement('div');
    list.className = 'wp-fallback';
    list.innerHTML = items.map((it) => `<a href="${it.href}"><img src="${it.img}" alt="${it.title}" loading="lazy"><b>${it.title}</b><span>${it.sub}</span></a>`).join('');
    canvas.replaceWith(list);
    root.querySelector('.wp-caption').remove();
  }
})();
