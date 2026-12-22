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