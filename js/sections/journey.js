import { reduce } from '../utils/motion.js'; // ../ means "one folder up", from sections/ to js/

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
