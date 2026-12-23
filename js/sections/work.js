// Work section as a pinned scroll wheel.
// The project cards sit on a vertical, slightly tilted wheel; scrolling rolls the next one to the front.
// The front project is in focus on the right and fully described on the left. No loop: scroll through all of them.
// Content is read from the existing .wcard articles, so the project text lives in one place (index.html).
import { reduce } from '../utils/motion.js'; // shared "less motion" check
(() => {
  const sec = document.getElementById('work');
  if (!sec) return;
  const articles = [...sec.querySelectorAll('.wcard')];
  if (!articles.length) return;

  const items = articles.map((a) => {
    const media = a.querySelector('.wmedia');
    const img = media.querySelector('img');
    const body = a.querySelector('.wbody');
    return {
      src: img.getAttribute('src'), alt: img.getAttribute('alt') || '',
      fit: media.classList.contains('contain') ? 'contain light' : media.classList.contains('dark') ? 'contain dark' : '',
      body: body.innerHTML,
      ba: (media.querySelector('.ba') || {}).outerHTML || '',
    };
  });
  const N = items.length;

  // build the pinned stage
  const pin = document.createElement('div');
  pin.className = 'wk-pin';
  pin.style.height = `${N * 85 + 30}vh`;
  pin.innerHTML = `
    <div class="wk-sticky">
      <div class="wrap wk-grid">
        <div class="wk-info wbody" aria-live="polite"></div>
        <div class="wk-stage" aria-hidden="true">
          <div class="wk-wheel">
            ${items.map((it, i) => `<figure class="wk-card ${it.fit}${it.ba ? ' wk-ba' : ''}" data-i="${i}">${it.ba || `<img src="${it.src}" alt="" loading="lazy" draggable="false">`}</figure>`).join('')}
          </div>
        </div>
      </div>
      <div class="wrap wk-foot">
        <span class="wk-count"></span>
        <div class="wk-bar"><i></i></div>
        <span class="wk-hint">Scroll to browse</span>
      </div>
    </div>`;
  sec.querySelector('.wlist').before(pin);
  sec.classList.add('wk-on');

  const info = pin.querySelector('.wk-info');
  const cards = [...pin.querySelectorAll('.wk-card')];
  const count = pin.querySelector('.wk-count');
  const wheel = pin.querySelector('.wk-wheel');
  const bar = pin.querySelector('.wk-bar i');
  const STEP = 42;                                   // degrees between cards on the wheel

  let active = -1, shown = 0, target = 0;
  const setInfo = (i) => {
    info.classList.remove('in'); void info.offsetWidth;
    info.innerHTML = items[i].body;
    info.classList.add('in');
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
  };

  const measure = () => {
    const r = pin.getBoundingClientRect();
    const total = pin.offsetHeight - innerHeight;
    const p = Math.max(0, Math.min(1, -r.top / total));
    target = p * (N - 1);
    return p;
  };

  function render() {
    // A wheel with its hub off to the right: the front card sits at the wheel's left edge,
    // the others ride the rim up-right and down-right, rotating around the hub as you scroll.
    const stage = wheel.parentElement;
    const SW = stage.clientWidth, SH = stage.clientHeight;
    const ch = cards[0].offsetHeight || 300;
    const R = Math.max(SH * 0.56, ch * 1.35);            // wheel radius
    const x0 = Math.min(SW * 0.06, 40);                   // front card a touch left of the stage centre
    wheel.style.transform = 'none';
    cards.forEach((c, i) => {
      const deg = (i - shown) * STEP;                     // 0 = front, negative = above
      const abs = Math.abs(deg);
      const vis = abs < 110;
      c.style.visibility = vis ? 'visible' : 'hidden';
      if (!vis) return;
      const r = deg * Math.PI / 180;
      const x = x0 + R * (1 - Math.cos(r));               // moves right as it goes round
      const y = R * Math.sin(r);                          // up for cards above, down for cards below
      const s = 1 - Math.min(0.35, abs / 180);
      c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(deg * 0.55 - 6).toFixed(2)}deg) scale(${s.toFixed(3)})`;
      const focus = Math.max(0, 1 - abs / STEP);
      c.style.opacity = (0.2 + 0.8 * Math.max(0, 1 - abs / 95)).toFixed(3);
      c.style.filter = `brightness(${(0.42 + 0.58 * focus).toFixed(2)})`;
      c.style.zIndex = String(100 - Math.round(abs));
      c.classList.toggle('front', focus > 0.6);
    });
    const a = Math.round(shown);
    if (a !== active) { active = a; setInfo(a); }
    bar.style.width = `${(((shown + 1) / N) * 100).toFixed(2)}%`;
  }

  let raf = 0, visible = false;
  const tick = () => {
    raf = 0;
    measure();
    shown += (target - shown) * (reduce ? 1 : 0.14);
    if (Math.abs(target - shown) < 0.0005) shown = target;
    render();
    if (visible && shown !== target) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(pin);
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);

  // before/after cards: drag to compare, buttons switch the AI version (summer / winter)
  pin.querySelectorAll('.ba').forEach((ba) => {
    const range = ba.querySelector('input'), after = ba.querySelector('.ba-after'), tag = ba.querySelector('.ba-tag.r');
    range.addEventListener('input', () => ba.style.setProperty('--pos', range.value + '%'));
    ba.querySelectorAll('.ba-themes button').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (b.classList.contains('on')) return;
      ba.querySelectorAll('.ba-themes button').forEach((x) => x.classList.toggle('on', x === b));
      const img = new Image(); img.src = b.dataset.src;
      (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
        after.classList.add('swap');
        setTimeout(() => { after.src = b.dataset.src; tag.textContent = b.dataset.tag; after.classList.remove('swap'); }, 180);
      });
    }));
        // preload the other version when the section is one screen away, so switching is instant
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;         // not close yet, keep waiting
      near.disconnect();                     // close enough: stop watching
      ba.querySelectorAll('.ba-themes button').forEach((b) => { const i = new Image(); i.src = b.dataset.src; });
    }, { rootMargin: '100% 0px' });
    near.observe(pin);                       // watch the Work section
  });

  // focusing the slider or a button must never scroll the clipped wheel area itself
  [pin.querySelector('.wk-sticky'), pin.querySelector('.wk-stage')].forEach((el) => el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; }));

  // clicking a card above or below scrolls to it
  cards.forEach((c, i) => c.addEventListener('click', () => {
    if (i === active) return;
    const total = pin.offsetHeight - innerHeight;
    const y = pin.getBoundingClientRect().top + scrollY + (i / (N - 1)) * total;
    scrollTo({ top: y + 2, behavior: 'smooth' });
  }));

  measure(); shown = target; render();
})();
