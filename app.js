// Nejc Šel — portfolio interactions
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

 
  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = (el.closest('.phases,.tl') ? (i % 3) * 90 : 0) + 'ms';
    io.observe(el);
  });

  /* ---------- nav ---------- */
  const nav = document.getElementById('nav');
  const menuBtn = document.getElementById('menuBtn');
  const introEl = document.getElementById('intro');
  const links = [...document.querySelectorAll('.nav-links a')];
  // sections in page order, each mapped to the nav link it belongs to (the project carousel counts as About)
  const spyMap = [['about', 'about'], ['about-more', 'about'], ['featured', 'about'], ['orbit', 'about'], ['work', 'work'], ['journey', 'journey'], ['stack', 'stack'], ['process', 'process']]
    .map(([id, link]) => ({ el: document.getElementById(id), link: '#' + link })).filter(s => s.el);
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 20);
    // no bar on the welcome screen; it slides in once you scroll down
    if (introEl && !nav.classList.contains('open')) {
      nav.classList.toggle('tucked', introEl.getBoundingClientRect().bottom > innerHeight * .35);
    }
    // underline the link of the section you are in
    const line = innerHeight * .4;
    let current = null;
    for (const s of spyMap) if (s.el.getBoundingClientRect().top <= line) current = s;
    if (current && current.el.getBoundingClientRect().bottom < line * .5) current = null;
    // at the very bottom, keep the last section that is still on screen underlined
    if (!current && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
      for (const s of spyMap) if (s.el.getBoundingClientRect().bottom > 0) current = s;
    }
    links.forEach(l => l.classList.toggle('active', !!current && l.getAttribute('href') === current.link));
  };
  let navTick = 0;
  const queueNav = () => { if (!navTick) navTick = requestAnimationFrame(() => { navTick = 0; onScroll(); }); };
  addEventListener('scroll', queueNav, { passive: true });
  addEventListener('resize', queueNav); onScroll();
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false');
  }));

  /* ---------- before / after slider ---------- */
  document.querySelectorAll('.ba').forEach((ba) => {
    const range = ba.querySelector('input');
    const set = (v) => ba.style.setProperty('--pos', v + '%');
    range.addEventListener('input', () => set(range.value));
    set(range.value);
  });

  /* ---------- journey: on phones each entry is a compact pill that opens for the details ---------- */
  const phone = matchMedia('(max-width: 700px)');
  document.querySelectorAll('.tl-row').forEach((row, i) => {
    const card = row.querySelector('.tl-card'), date = row.querySelector('.tl-date span');
    if (!card || card.querySelector('.tl-more')) return;
    const more = document.createElement('div'); more.className = 'tl-more';
    const inner = document.createElement('div');
    const org = card.querySelector(':scope > .org');
    if (org) { const o2 = org.cloneNode(true); o2.classList.add('org-m'); inner.appendChild(o2); }
    card.querySelectorAll(':scope > .where, :scope > p').forEach((el) => inner.appendChild(el));
    more.id = `tl-more-${i}`; more.appendChild(inner); card.appendChild(more);
    const head = document.createElement('div'); head.className = 'tl-head';
    head.innerHTML = `<span class="tl-when">${date ? date.textContent : ''}</span><span class="tl-chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>`;
    card.prepend(head);
    const sync = () => {
      if (phone.matches) { card.setAttribute('role', 'button'); card.tabIndex = 0; card.setAttribute('aria-controls', more.id); card.setAttribute('aria-expanded', card.classList.contains('open')); }
      else { card.removeAttribute('role'); card.removeAttribute('tabindex'); card.removeAttribute('aria-controls'); card.removeAttribute('aria-expanded'); }
    };
    const toggle = (force) => { if (!phone.matches) return; card.classList.toggle('open', force); sync(); };
    card.addEventListener('click', (e) => { if (e.target.closest('a')) return; toggle(); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    row.openPill = () => toggle(true);
    phone.addEventListener('change', sync); sync();
  });

  /* journey scroll animation (phones): a rail fills as you scroll, dots light up, the pill nearest the middle is lit */
  const tlEl = document.querySelector('.tl');
  if (tlEl) {
    const rail = document.createElement('div'); rail.className = 'tl-rail'; rail.innerHTML = '<i></i>';
    tlEl.prepend(rail);
    const fill = rail.firstChild, rows = [...tlEl.querySelectorAll('.tl-row')];
    rows.forEach((r, i) => r.style.setProperty('--k', i % 2 ? -1 : 1));
    let tick = 0, on = false;
    const run = () => {
      tick = 0;
      if (!phone.matches) return;
      const r = tlEl.getBoundingClientRect(), mid = innerHeight * 0.55;
      const prog = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      fill.style.transform = `scaleY(${prog.toFixed(4)})`;
      let best = null, bd = 1e9;
      rows.forEach((row) => {
        const b = row.getBoundingClientRect(), c = b.top + b.height / 2;
        row.classList.toggle('lit', c < mid);
        const d = Math.abs(c - mid); if (d < bd) { bd = d; best = row; }
      });
      rows.forEach((row) => row.classList.toggle('focus', row === best && bd < innerHeight * 0.3));
    };
    const queue = () => { if (on && !tick) tick = requestAnimationFrame(run); };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; queue(); }, { rootMargin: '20% 0px' }).observe(tlEl);
    addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
    tlEl.addEventListener('transitionend', queue);
  }

  /* ---------- year ruler -> timeline ---------- */
  document.querySelectorAll('.yr-month[data-target]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.target);
    el && el.openPill && el.openPill();
    el && el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }));

  /* ---------- contact form → mailto ---------- */
  document.getElementById('cform').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = f.get('subject') || 'New project';
    const body = `${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`;
    location.href = `mailto:selnejc07@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.getElementById('formNote').textContent = 'Your email app should open now. Thanks!';
  });
})();
