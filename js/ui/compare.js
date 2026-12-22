/* ---------- before / after slider ---------- */
  document.querySelectorAll('.ba').forEach((ba) => {
    const range = ba.querySelector('input');
    const set = (v) => ba.style.setProperty('--pos', v + '%');
    range.addEventListener('input', () => set(range.value));
    set(range.value);
  });