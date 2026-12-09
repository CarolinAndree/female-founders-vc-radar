// Über-Seite: große Nummer bei „Warum“. Das Einblenden beim Scrollen steht in assets/common.js.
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
})();
