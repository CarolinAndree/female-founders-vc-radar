// Über-Seite: große Nummer bei „Warum“, Texte gleiten beim Scrollen ein.
// Nur Darstellung: keine Cookies, kein Speicher, keine Anfragen.
(function () {
  'use strict';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // „Warum“: Die große Nummer zeigt den gerade geöffneten Grund
  const num = document.getElementById('warumNum');
  const items = [...document.querySelectorAll('#warum details')];
  items.forEach((d, i) => d.addEventListener('toggle', () => {
    if (!d.open || !num) return;
    items.forEach(o => { if (o !== d) o.open = false; }); // falls der Browser name="…" nicht kennt
    num.textContent = String(i + 1);
    if (!calm) { num.classList.remove('is-new'); void num.offsetWidth; num.classList.add('is-new'); }
  }));

  // Einblenden beim Scrollen
  const els = document.querySelectorAll('.reveal');
  if (calm || !('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach(el => io.observe(el));
})();
