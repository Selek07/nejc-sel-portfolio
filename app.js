// Nejc Šel — portfolio interactions
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- data ---------- */
  const featured = [
    { title: 'Novi vrtovi', img: 'assets/nv-render.jpg', tag: '86 REAL FLOOR PLANS',
      text: 'An interactive 3D apartment configurator. A photo of the building opens into a camera-matched model, and every floor and apartment is drawn from real plans.',
      link: 'https://selek07.github.io/novi-vrtovi-blok-b/', linkLabel: 'Live' },
    { title: 'Kalkulator lesa', img: 'assets/kalkulator.jpg', tag: 'CNC LASER · DXF',
      text: 'A wood-consumption and profit calculator for a CNC laser shop. Drop in DXF files, auto-nest the parts on the sheet and get the material cost, price and net profit.',
      link: 'https://github.com/Selek07/Selek07-Ligis-profit-kalkulator-', linkLabel: 'GitHub' },
    { title: 'Nortpeak', img: 'assets/nortpeak-site.jpg', tag: 'CTO & FOUNDER', pos: '0% 0%',
      text: 'The website and brand of Nortpeak Technologies, the digital studio I co-founded. I lead the technical side.',
      link: 'https://selek07.github.io/norpeak-website/', linkLabel: 'Live' },
    { title: 'Vrtec Videm', img: 'assets/vrtec2.jpg', tag: 'BLENDER × DRONE',
      text: 'A planned kindergarten, built in Blender with Python and composited into a real 4K drone orbit of the plot.',
      link: '#journey', linkLabel: 'Journey' },
    { title: 'List for Videm Municipality', img: 'assets/lista-logo.jpg', tag: '8 VERTICAL EDITS', contain: true,
      text: 'A Q&A video series for a local election list. Short-form edits with animated captions and a consistent grade.',
      link: '#work', linkLabel: 'Case' },
  ];

  const frames = [
    ['AERIAL', 'OŠ Videm campus', 'assets/telovadnica-drone.jpg'],
    ['WEB TOOL', 'DXF nesting', 'assets/kalkulator.jpg'],
    ['3D WEB', 'Apartment view', 'assets/nv-apt.jpg'],
    ['AI', 'Finished garden', 'assets/house-summer.jpg'],
    ['RENDER', 'Vrtec orbit', 'assets/vrtec.jpg'],
    ['WEB', 'Nortpeak website', 'assets/nortpeak-site.jpg'],
    ['DRONE', 'Rooftop detail', 'assets/drone-roof.jpg'],
    ['3D WEB', 'Novi vrtovi hero', 'assets/nv-hero.jpg'],
    ['DRONE', 'Terrace & fire pit', 'assets/build-deck.jpg'],
    ['RENDER', 'Telovadnica frames', 'assets/telovadnica.jpg'],
  ];

  const ic = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  };

  /* ---------- hero deck ---------- */
  const deck = document.getElementById('deck');
  if (deck) {
  const dotsEl = document.getElementById('deckDots');
  const cards = featured.map((p, i) => {
    const el = document.createElement('article');
    el.className = 'pcard';
    el.setAttribute('aria-roledescription', 'slide');
    el.setAttribute('aria-label', `${i + 1} of ${featured.length}: ${p.title}`);
    const ext = p.link.startsWith('http');
    el.innerHTML = `
      <span class="pin">${ic.pin}</span>
      <div class="media" ${p.contain ? 'style="background:#fff"' : ''}>
        <img src="${p.img}" alt="" loading="${i < 2 ? 'eager' : 'lazy'}" style="${p.contain ? 'object-fit:contain;padding:18px' : ''}${p.pos ? ';object-position:' + p.pos : ''}">
      </div>
      <h3>${p.title}</h3>
      <p>${p.text}</p>
      <div class="foot"><span class="tag">${p.tag}</span>
        <a class="gh" href="${p.link}" ${ext ? 'target="_blank" rel="noopener"' : ''}>${ic.out}${p.linkLabel}</a></div>`;
    deck.insertBefore(el, deck.querySelector('.deck-ctrl'));
    const dot = document.createElement('button');
    dot.setAttribute('aria-label', `Show ${p.title}`);
    dot.addEventListener('click', () => go(i, true));
    dotsEl.appendChild(dot);
    return el;
  });

  let active = 0, timer;
  const layout = () => {
    const mobile = innerWidth <= 960;
    const n = cards.length;
    cards.forEach((el, i) => {
      const rel = (i - active + n) % n; // 0 = active, 1 = next...
      let t, o = 1, z = 10 - rel, f = 'none';
      const side = mobile ? 58 : 330, far = mobile ? 90 : 560;
      if (rel === 0) t = 'translateX(0) translateZ(0)';
      else if (rel === 1) { t = `translateX(${side}px) translateZ(-180px) rotateY(-30deg) scale(.86)`; o = mobile ? .3 : .55; f = 'brightness(.6)'; }
      else if (rel === n - 1) { t = `translateX(${-side}px) translateZ(-180px) rotateY(30deg) scale(.86)`; o = mobile ? .3 : .55; f = 'brightness(.6)'; }
      else if (rel === 2) { t = `translateX(${far}px) translateZ(-360px) rotateY(-40deg) scale(.7)`; o = mobile ? 0 : .18; f = 'brightness(.4) blur(2px)'; }
      else { t = `translateX(${-far}px) translateZ(-360px) rotateY(40deg) scale(.7)`; o = mobile ? 0 : .18; f = 'brightness(.4) blur(2px)'; }
      z = rel === 0 ? 10 : (rel === 1 || rel === n - 1) ? 6 : 2;
      el.style.transform = t; el.style.opacity = o; el.style.zIndex = z; el.style.filter = f;
      el.classList.toggle('is-active', rel === 0);
      el.setAttribute('aria-hidden', rel === 0 ? 'false' : 'true');
      el.querySelectorAll('a').forEach(a => a.tabIndex = rel === 0 ? 0 : -1);
      el.style.pointerEvents = (rel === 0 || rel === 1 || rel === n - 1) ? 'auto' : 'none';
      el.onclick = rel === 1 ? (e) => { e.preventDefault(); go(active + 1, true); }
        : rel === n - 1 ? (e) => { e.preventDefault(); go(active - 1, true); } : null;
      el.style.cursor = rel === 0 ? '' : 'pointer';
    });
    [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', i === active));
  };
  const go = (i, user) => {
    active = (i + cards.length) % cards.length;
    layout();
    if (user) restart();
  };
  const restart = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(active + 1), 6000); };
  document.getElementById('deckNext').addEventListener('click', () => go(active + 1, true));
  document.getElementById('deckPrev').addEventListener('click', () => go(active - 1, true));
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(active + 1, true);
    if (e.key === 'ArrowLeft') go(active - 1, true);
  });
  let sx = null;
  deck.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1), true);
  });
  deck.addEventListener('mouseenter', () => clearInterval(timer));
  deck.addEventListener('mouseleave', restart);
  addEventListener('resize', layout);
  layout(); restart();
  requestAnimationFrame(() => requestAnimationFrame(() => deck.classList.add('ready')));
  }

  /* ---------- orbit strip ---------- */
  const track = document.getElementById('orbitTrack');
  if (track) {
  const html = frames.map(([k, t, src]) =>
    `<figure class="ocard"><img src="${src}" alt="${t}" loading="lazy"><figcaption><small>${k}</small><strong>${t}</strong></figcaption></figure>`).join('');
  track.innerHTML = html + html.replace(/alt="[^"]*"/g, 'alt="" aria-hidden="true"');
  }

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
