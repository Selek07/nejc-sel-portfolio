// Hero: a calm particle backdrop, the "I build …" word rotator,
// and a lanyard ID badge that only moves when you touch it.
import { reduce } from '../utils/motion.js'; // shared "less motion" check
(() => {
  const hero = document.getElementById('hero');
  if (!hero) return;
  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (heroVisible) { wake(); startParticles(); } }, { threshold: 0 }).observe(hero);

  /* ---------- calm particle backdrop (30 fps, grey, no mouse effects) ---------- */
  const canvas = document.getElementById('heroCanvas');
  const ctx = canvas.getContext('2d');
    let W = 0, H = 0, parts = [], fade = null;   // fade = the soft top and bottom edge
  const sizeCanvas = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // the soft edge from top (0) to bottom (1): alpha 0 = invisible, 1 = fully visible
    fade = ctx.createLinearGradient(0, 0, 0, H);
    [[0, 0], [.18, 1], [.7, 1], [.82, .6], [.88, .27], [.94, .07], [1, 0]]
      .forEach(([at, a]) => fade.addColorStop(at, `rgba(0,0,0,${a})`));
    const n = Math.round(Math.min(60, Math.max(24, (W * H) / 26000)));
    parts = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .12, vy: (Math.random() - .5) * .12, r: Math.random() * 1.1 + .4,
    }));
  };
  const LINK = 120;
  const drawParticles = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = .5;
    for (const a of parts) {
      a.x += a.vx; a.y += a.vy;
      if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10;
      if (a.y < -10) a.y = H + 10; else if (a.y > H + 10) a.y = -10;
    }
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          ctx.strokeStyle = `rgba(255,255,255,${((1 - Math.sqrt(d2) / LINK) * .09).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)';
        // keep the dots only where the fade is visible (this replaces the two CSS masks)
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';   // back to normal drawing
    for (const a of parts) { ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill(); }
  };

  /* ---------- "I build …" rotator (the one text animation we keep) ---------- */
  const words = ['3D websites', 'web tools', 'drone films', 'AI visuals', 'brand systems'];
  const rot = document.getElementById('rotator');
  let wi = 0;
  const rotate = () => {
    if (!heroVisible || document.hidden) return;
    const cur = rot.querySelector('.rw:not(.out)');
    wi = (wi + 1) % words.length;
    const nx = document.createElement('span');
    nx.className = 'rw pre'; nx.textContent = words[wi];
    rot.appendChild(nx);
    requestAnimationFrame(() => requestAnimationFrame(() => nx.classList.remove('pre')));
    if (cur) { cur.classList.add('out'); setTimeout(() => cur.remove(), 650); }
  };
  if (!reduce) setInterval(rotate, 2600);

  /* ---------- lanyard ID badge ---------- */
  const stage = document.getElementById('badgeStage');
  const card = document.getElementById('idcard');
  const strap = document.getElementById('strap');
  const strapEdge = document.getElementById('strapEdge');
  const wire = document.getElementById('introWire');
  const ringG = document.getElementById('ringG');
  const hint = document.getElementById('dragHint');
  const S = { A: { x: 0, y: 0 }, L: 240, cw: 250, ch: 370, p: { x: 0, y: 0 }, v: { x: 0, y: 0 }, th: 0, om: 0,
    drag: false, off: { x: 0, y: 0 }, last: { x: 0, y: 0, t: 0 }, asleep: true, lastNudge: 0 };

  const measureStage = () => {
    const r = stage.getBoundingClientRect();
    S.cw = card.offsetWidth; S.ch = card.offsetHeight;
    // The lanyard hangs from the ring on the welcome screen's wire and runs down into the hero.
    const wy = wire.getBoundingClientRect().top - r.top;          // negative: the wire is above the hero
    S.A = { x: r.width / 2, y: wy };
    S.L = Math.max(60, Math.min(1200, r.height - S.ch - 30 - wy));
    ringG.setAttribute('transform', `translate(${S.A.x.toFixed(1)} ${S.A.y.toFixed(1)})`);
    if (S.asleep) { S.p = { x: S.A.x, y: S.A.y + S.L }; S.v = { x: 0, y: 0 }; S.th = 0; S.om = 0; }
  };
  const toStage = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  // Mouse comes near -> the badge sways a little (an invitation to grab it).
  card.addEventListener('pointerenter', (e) => {
    if (S.drag || reduce || e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - S.lastNudge < 1400) return;
    S.lastNudge = now;
    const r = card.getBoundingClientRect();
    S.v.x += e.clientX < r.left + r.width / 2 ? 230 : -230;
    wake();
  });

  card.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    card.setPointerCapture(e.pointerId);
    const q = toStage(e);
    S.drag = true; S.off = { x: q.x - S.p.x, y: q.y - S.p.y };
    S.last = { x: q.x, y: q.y, t: performance.now() };
    S.v = { x: 0, y: 0 };
    hero.classList.add('dragging');
    hint.classList.remove('show');
    wake();
  });
  card.addEventListener('pointermove', (e) => {
    if (!S.drag) return;
    const q = toStage(e), now = performance.now(), dt = Math.max(8, now - S.last.t) / 1000;
    S.v = { x: S.v.x * .4 + ((q.x - S.last.x) / dt) * .6, y: S.v.y * .4 + ((q.y - S.last.y) / dt) * .6 };
    S.last = { x: q.x, y: q.y, t: now };
    S.p = { x: q.x - S.off.x, y: q.y - S.off.y };
  });
  const release = () => {
    if (!S.drag) return;
    S.drag = false;
    hero.classList.remove('dragging');
    const sp = Math.hypot(S.v.x, S.v.y), max = 900;
    if (sp > max) { S.v.x *= max / sp; S.v.y *= max / sp; }
  };
  card.addEventListener('pointerup', release);
  card.addEventListener('pointercancel', release);

  const G = 2600, K_ANG = 140, C_ANG = 8;
  const physics = (dt) => {
    const A = S.A, maxL = S.drag ? S.L * 1.15 : S.L;
    if (!S.drag) {
      S.v.y += G * dt;
      const damp = Math.pow(.4, dt);
      S.v.x *= damp; S.v.y *= damp;
      S.p.x += S.v.x * dt; S.p.y += S.v.y * dt;
    }
    let dx = S.p.x - A.x, dy = S.p.y - A.y, d = Math.hypot(dx, dy);
    if (d > maxL) {
      const nx = dx / d, ny = dy / d;
      S.p.x = A.x + nx * maxL; S.p.y = A.y + ny * maxL;
      const vr = S.v.x * nx + S.v.y * ny;
      if (vr > 0 && !S.drag) { S.v.x -= vr * nx; S.v.y -= vr * ny; }
      dx = S.p.x - A.x; dy = S.p.y - A.y; d = maxL;
    }
    const target = d > 4 ? Math.atan2(-dx, dy) : 0;
    S.om += (K_ANG * (target - S.th) - C_ANG * S.om) * dt;
    S.th = Math.max(-1.3, Math.min(1.3, S.th + S.om * dt));
    const sp = Math.hypot(S.v.x, S.v.y);
    if (sp > 1500) { S.v.x *= 1500 / sp; S.v.y *= 1500 / sp; }
  };
  const atRest = () => !S.drag && Math.hypot(S.v.x, S.v.y) < 8 && Math.abs(S.om) < .04 &&
    Math.abs(S.p.x - S.A.x) < 1.5 && Math.abs(S.th) < .01;

  let lastPath = '';
  const render = () => {
    const { p, th, A } = S;
    card.style.transform = `translate3d(${(p.x - S.cw / 2).toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${th.toFixed(4)}rad)`;
    const ex = p.x + Math.sin(th) * 14, ey = p.y - Math.cos(th) * 14;
    const d = Math.hypot(ex - A.x, ey - A.y), slack = Math.max(0, S.L - d);
    const cx = (A.x + ex) / 2, cy = (A.y + ey) / 2 + slack * .75;
    const path = `M${A.x.toFixed(1)} ${(A.y + 8).toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (path !== lastPath) { strap.setAttribute('d', path); strapEdge.setAttribute('d', path); lastPath = path; }
  };

  /* ---------- loops: particles at 30 fps; badge physics only while it moves ---------- */
  let lastP = 0, pRaf = 0;
  const particleLoop = (t) => {
    pRaf = 0;
    if (!heroVisible || document.hidden) return;          // sleeps off-screen; the observer wakes it
    if (t - lastP > 33) { drawParticles(); lastP = t; }
    pRaf = requestAnimationFrame(particleLoop);
  };
  function startParticles() { if (!reduce && !pRaf) pRaf = requestAnimationFrame(particleLoop); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && heroVisible) startParticles(); });

  let raf = 0, last = 0, acc = 0;
  const STEP = 1 / 120;
  const badgeLoop = (t) => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    acc += dt;
    while (acc >= STEP) { physics(STEP); acc -= STEP; }
    render();
    if (atRest()) {                       // settle exactly and stop spending frames
      S.p = { x: S.A.x, y: S.A.y + S.L }; S.v = { x: 0, y: 0 }; S.th = 0; S.om = 0;
      render(); S.asleep = true; raf = 0; placeHint(); return;
    }
    raf = requestAnimationFrame(badgeLoop);
  };
  // "grab & drag" sits centred under the resting badge; it fades out while the badge moves
  function placeHint() {
    hint.style.transform = `translate(${(S.A.x - hint.offsetWidth / 2).toFixed(0)}px,${(S.A.y + S.L + S.ch + 16).toFixed(0)}px)`;
    hint.classList.add('show');
  }
  function wake() {
    if (raf || reduce || !S || !heroVisible) return;
    S.asleep = false; last = performance.now(); acc = 0;
    hint.classList.remove('show');
    raf = requestAnimationFrame(badgeLoop);
  }

  sizeCanvas(); measureStage(); render(); placeHint();
  addEventListener('resize', () => { sizeCanvas(); measureStage(); render(); if (S.asleep) placeHint(); });
  if (!reduce) startParticles(); else drawParticles();
})();
