/* ---------- contact form → mailto ---------- */
  document.getElementById('cform').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = f.get('subject') || 'New project';
    const body = `${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`;
    location.href = `mailto:selnejc07@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.getElementById('formNote').textContent = 'Your email app should open now. Thanks!';
  });