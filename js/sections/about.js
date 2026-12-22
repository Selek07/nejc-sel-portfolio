// About scroll scene.
// 1) Background: assets/about-sky.webp. Inside the card: assets/about-beam.webp with floating dust on top.
// 2) While the section is pinned, scroll drives: "ABOUT ME" splits apart -> the card grows to full screen

import { reduce } from '../utils/motion.js'; // shared "less motion" check//    -> the light-beam room is revealed -> the About text fades in.
(() => {
  const sec = document.getElementById('about');
  if (!sec || !sec.classList.contains('ax')) return;
  const sky = document.getElementById('axSky');
  const dust = document.getElementById('axDust');
  const card = document.getElementById('axCard');
  const room = document.getElementById('axRoom');
  const dim = document.getElementById('axDim');
  const shade = document.getElementById('axShade');
  const content = document.getElementById('axContent');
  const title = document.getElementById('axTitle');
  const tA = title.querySelector('.ax-a'), tM = title.querySelector('.ax-m');
  const cardShade = card.querySelector('.ax-cardshade');

  /* ---------- dust floating in the light beam ---------- */
  let motes = [], dW = 0, dH = 0;
  const dctx = dust.getContext('2d');
  function sizeDust() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    dW = dust.clientWidth; dH = dust.clientHeight;
    dust.width = Math.round(dW * dpr); dust.height = Math.round(dH * dpr);
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    motes = Array.from({ length: 280 }, () => ({ t: Math.random(), u: Math.random(), s: 0.35 + Math.random() * Math.random() * 2.1, sp: 0.0004 + Math.random() * 0.0012 }));
  }
  function drawDust() {
    dctx.clearRect(0, 0, dW, dH);
    for (const m of motes) {
      m.t = (m.t + m.sp) % 1;
      // positions inside the slanted beam
      const y = m.t * dH * 0.95;
      const x = dW * (0.79 - (y / dH) * 0.39) + (m.u - 0.5) * (90 + y * 0.45) + Math.sin(m.t * 12 + m.u * 9) * 6;
      const a = (0.3 + 0.6 * Math.sin(m.t * Math.PI)) * (m.s > 1.4 ? 1 : 0.8);
      dctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      dctx.beginPath(); dctx.arc(x, y, m.s, 0, Math.PI * 2); dctx.fill();
    }
  }

  /* ---------- scroll choreography ---------- */
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let lastOn = null, lastP = -1;
  function update(force) {
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    const p = reduce ? 1 : clamp(-r.top / total);
    if (!force && Math.abs(p - lastP) < 0.00005) return;
    lastP = p;
    const W = innerWidth, H = innerHeight;

    // card: small centred window -> full screen
    const grow = ease(seg(p, 0.22, 0.62));
    const tw = titleW || W * 0.4, th = titleH || H * 0.25;
    const cw0 = Math.min(tw * 0.62, W * 0.7), ch0 = Math.min(th * 1.55, H * 0.6);
    const cw = cw0 + (W - cw0) * grow, ch = ch0 + (H - ch0) * grow;
    const ix = (W - cw) / 2, iy = (H - ch) / 2, rad = 18 * (1 - grow);
    card.style.clipPath = `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px ${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${rad.toFixed(1)}px)`;

    // the room inside the card appears as the title splits
    room.style.opacity = ease(seg(p, 0.08, 0.3)).toFixed(3);
    cardShade.style.opacity = (1 - seg(p, 0.08, 0.4)).toFixed(3);
    dim.style.opacity = (0.75 * seg(p, 0.25, 0.6)).toFixed(3);

    // "ABOUT" slides left, "ME" slides right, then fades
    const split = ease(seg(p, 0.06, 0.42));
    const dx = split * W * 0.34;
    tA.style.transform = `translate3d(${(-dx).toFixed(1)}px,${(split * 18).toFixed(1)}px,0)`;
    tM.style.transform = `translate3d(${dx.toFixed(1)}px,${(-split * 18).toFixed(1)}px,0)`;
    title.style.opacity = (1 - seg(p, 0.5, 0.66)).toFixed(3);

    // your About text over the full-screen image
    shade.style.opacity = seg(p, 0.6, 0.76).toFixed(3);
    content.style.opacity = seg(p, 0.66, 0.72).toFixed(3);
    const on = p > 0.7;
    if (on !== lastOn) { content.classList.toggle('on', on); lastOn = on; }
  }

  /* ---------- loop only while the section is on screen ---------- */
  let visible = false, raf = 0;
  const tick = () => { raf = 0; if (!visible) return; update(); if (!reduce && room.style.opacity > 0.01) drawDust(); raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick); }, { threshold: 0 }).observe(sec);

  // size of the "ABOUT ME" block, so the black box can be a bit narrower than the word
  let titleW = 0, titleH = 0;
  const measure = () => {
    const a = tA.getBoundingClientRect(), m = tM.getBoundingClientRect();
    titleW = Math.max(a.width, m.width); titleH = (m.bottom - a.top) || a.height * 2;
  };
  const resize = () => { tA.style.transform = tM.style.transform = 'none'; measure(); sizeDust(); update(true); };
  addEventListener('resize', resize);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(resize);
})();
