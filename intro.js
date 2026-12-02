// Welcome section: letter-by-letter reveal, then a soft wave. It is a normal part of the page:
// scroll down into the hero, scroll back up any time. Enter / the hint smoothly scroll to the hero.
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;
  const body = document.body;
  const hero = document.getElementById('hero');

  // A refresh always opens on the welcome screen (no restored scroll, no #section jump).
  // Only a fresh visit to a shared section link (e.g. …/#work) lands on that section.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!location.hash || (navEntry && navEntry.type === 'reload')) {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    scrollTo(0, 0);
    addEventListener('load', () => scrollTo(0, 0), { once: true });
  }

  // In-page links scroll smoothly without adding #section to the address.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  let li = 0;
  intro.querySelectorAll('.intro-title .w').forEach((w) => {
    w.innerHTML = [...w.textContent].map((ch) => `<span class="l" style="--li:${li++}">${ch}</span>`).join('');
  });

  const start = () => requestAnimationFrame(() => {
    intro.classList.add('play');
    setTimeout(() => { intro.classList.add('ready'); dispatchEvent(new Event('intro:ready')); }, 2600);
    setTimeout(() => intro.classList.add('wave'), 3200);
  });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);

  /* ---------- page lock between the welcome screen and the hero ----------
     One scroll down from the welcome screen glides exactly to the hero; one scroll up from
     the top of the hero glides back. Below the hero, scrolling is normal. */
  const root = document.documentElement;
  const heroTop = () => hero.getBoundingClientRect().top + scrollY;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animating = false, lastWheel = 0;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const glideTo = (target) => {
    const from = scrollY, dist = target - from;
    if (Math.abs(dist) < 2) return;
    if (reduce) { scrollTo(0, target); return; }
    animating = true;
    const prev = root.style.scrollBehavior; root.style.scrollBehavior = 'auto';
    root.classList.add('gliding');
    const dur = 950, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      scrollTo(0, from + dist * ease(k));
      if (k < 1) requestAnimationFrame(step);
      else { animating = false; root.style.scrollBehavior = prev; root.classList.remove('gliding'); }
    };
    requestAnimationFrame(step);
  };
  window.__glideTo = glideTo;
  // which way a gesture should lock to, or null when we are past the hero and scrolling freely
  const lockTarget = (dir) => {
    const top = heroTop(), y = scrollY;
    if (dir > 0 && y < top - 2) return top;          // welcome -> hero
    if (dir < 0 && y <= top + 2 && y > 0) return 0;   // hero top -> welcome
    return null;
  };
  // A flick of the wheel or trackpad is one gesture: it locks to one screen, and the rest of
  // its momentum is absorbed until the input pauses, so it can never overshoot past the hero.
  let tailLock = false;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;                                    // pinch zoom
    const now = performance.now(), gap = now - lastWheel;
    lastWheel = now;
    if (animating) { e.preventDefault(); return; }
    if (tailLock && gap < 220) { e.preventDefault(); return; }
    tailLock = false;
    const dir = Math.sign(e.deltaY);
    if (!dir) return;
    const target = lockTarget(dir);
    if (target === null) return;
    e.preventDefault();
    tailLock = true;
    glideTo(target);
  }, { passive: false });

  // touch: let the finger move the page, then settle onto the right screen
  let ty = null, ty0 = 0;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse) root.classList.add('snap-intro');
  if (!coarse) addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; ty0 = scrollY; }, { passive: true });
  if (!coarse) addEventListener('touchend', (e) => {
    if (ty === null) return;
    const dy = ty - e.changedTouches[0].clientY; ty = null;
    const top = heroTop();
    if (ty0 > top + 2 || animating) return;                   // started below the hero: free scroll
    if (scrollY >= top - 2 && dy > 0) return;
    if (Math.abs(dy) < 8) return;
    setTimeout(() => glideTo(dy > 0 ? top : 0), 30);
  }, { passive: true });

  intro.querySelector('.intro-hint').addEventListener('click', (e) => { e.preventDefault(); glideTo(heroTop()); });

  // one Scroll cue fixed to the bottom of the screen:
  // welcome hero -> shakes now and then; name screen -> calm; further down -> hidden
  const cue = document.getElementById('scrollCue');
  if (cue) {
    const about = document.getElementById('about');
    const cueState = () => {
      const onWelcome = scrollY < intro.offsetHeight * .5;
      const pastHero = hero.getBoundingClientRect().bottom < innerHeight * .6;
      cue.classList.toggle('shake', onWelcome && intro.classList.contains('ready'));
      cue.classList.toggle('off', pastHero);
      cue.classList.toggle('past-welcome', !onWelcome);
      intro.classList.toggle('away', intro.getBoundingClientRect().bottom < 0);
    };
    let cueTick = 0;
    addEventListener('scroll', () => { if (!cueTick) cueTick = requestAnimationFrame(() => { cueTick = 0; cueState(); }); }, { passive: true });
    addEventListener('intro:ready', cueState); cueState();
    cue.addEventListener('click', (e) => {
      e.preventDefault();
      if (scrollY < heroTop() - 2) glideTo(heroTop());
      else (about || hero).scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Enter / Space / ↓ on the welcome screen glides to the hero
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'PageUp'].includes(e.key) && Math.abs(scrollY - heroTop()) < 3) { e.preventDefault(); glideTo(0); return; }
    if (scrollY > intro.offsetHeight * .5) return;
    if (e.target.closest && e.target.closest('input,textarea,button,a')) return;
    if (['Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) {
      e.preventDefault();
      glideTo(heroTop());
    }
  });
})();
