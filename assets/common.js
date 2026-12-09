// Gemeinsame Bausteine für alle Seiten des Radars.
// Keine Cookies, kein Speicher, keine Anfragen an andere Server.
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const { T, esc, ICON } = window.RV; // aus render.js

  function fillSelect(id, allLabel, values, labelFn) {
    const el = $(id), cur = el.value;
    el.innerHTML = '<option value="ALL">' + esc(allLabel) + '</option>' +
      values.map(v => '<option value="' + esc(v) + '">' + esc(labelFn ? labelFn(v) : v) + '</option>').join('');
    if ([...el.options].some(o => o.value === cur)) el.value = cur;
  }

  // Aktive Filter als löschbare Chips
  const chipsHtml = chips => chips.map(([key, label]) =>
      '<button type="button" class="chip" data-clear="' + esc(key) + '" aria-label="' + esc(T('Filter {label} entfernen', { label })) + '">' + esc(label) + ' <span aria-hidden="true">×</span></button>').join('') +
    (chips.length > 1 ? '<button type="button" class="label px-2 underline-offset-4 hover:text-accent hover:underline" data-action="resetFilters">' + esc(T('Alle zurücksetzen')) + '</button>' : '');

  // 3-stufige Sortierung: auf, ab, aus
  function nextSort(sort, key) {
    if (sort.key !== key) return { key, dir: 1 };
    if (sort.dir === 1) return { key, dir: -1 };
    return { key: null, dir: 1 };
  }
  // Sortier-Buttons in den Spaltenköpfen: Pfeil zeigt die Richtung, aria-sort sagt sie dem Screenreader
  function markSort(sort) {
    document.querySelectorAll('button[data-sort]').forEach(btn => {
      const on = sort.key === btn.dataset.sort;
      btn.closest('th').setAttribute('aria-sort', on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none');
      btn.querySelector('.sorti').innerHTML = on ? (sort.dir === 1 ? ICON.asc : ICON.desc) : ICON.sort;
      btn.classList.toggle('text-ink', on);
    });
  }

  // Eintrag auf- oder zuklappen. Ändert nur diese Zeile, damit der Tastatur-Fokus auf dem Button bleibt.
  function toggleEntry(open, id) {
    open.has(id) ? open.delete(id) : open.add(id);
    const isOpen = open.has(id);
    const row = document.querySelector('tr[data-toggle="' + CSS.escape(id) + '"]');
    row.classList.toggle('open', isOpen);
    row.querySelector('.toggle-btn').setAttribute('aria-expanded', String(isOpen));
    $('d-' + id).hidden = !isOpen;
    // Adresse zeigt den zuletzt geöffneten Eintrag (#id), zum Teilen. replaceState: kein neuer Verlaufseintrag.
    if (isOpen) history.replaceState(null, '', '#' + id);
    else if (location.hash === '#' + id) history.replaceState(null, '', location.pathname + location.search);
  }

  // Beim Laden oder bei geänderter Adresse: Eintrag aus #id öffnen und hinscrollen
  function openFromHash(open) {
    const id = decodeURIComponent(location.hash.slice(1));
    const row = id && document.querySelector('tr[data-toggle="' + CSS.escape(id) + '"]');
    if (!row) return;
    if (!open.has(id)) toggleEntry(open, id);
    row.scrollIntoView({ block: 'start' });
  }

  // E-Mail in die Zwischenablage, mit kurzem Häkchen als Rückmeldung
  function copyEmail(btn) {
    const done = () => {
      btn.innerHTML = ICON.check;
      btn.classList.add('is-active');
      setTimeout(() => { btn.innerHTML = ICON.copy; btn.classList.remove('is-active'); }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(btn.dataset.copy).then(done, () => {});
  }

  // Aktionen: gemeinsame plus seitenspezifische (über RC.actions ergänzt)
  const actions = {
    toggleTheme: () => document.documentElement.classList.toggle('dark')
  };

  // Ein zentraler Klick-Handler statt Inline-JavaScript (erlaubt eine strenge Content Security Policy)
  document.addEventListener('click', e => {
    const copy = e.target.closest('[data-copy]');
    if (copy) return copyEmail(copy);
    const act = e.target.closest('[data-action]');
    if (act) return Object.prototype.hasOwnProperty.call(actions, act.dataset.action) && actions[act.dataset.action](act.dataset.arg);
    if (typeof window.RC.onClick === 'function') window.RC.onClick(e);
  });

  // Roter Lese-Fortschritt oben (nur wo die Seite den Balken enthält)
  const bar = $('abProgress');
  if (bar) {
    let queued = false;
    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(document.body); // z. B. nach dem Filtern
    update();
  }

  // Einblenden beim Scrollen (.reveal), auf Startseite und Über-Seite. Bei „Bewegung reduzieren“ sofort sichtbar.
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) reveals.forEach(el => el.classList.add('is-in'));
    else { const rio = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
      }), { rootMargin: '0px 0px -10% 0px' });
      reveals.forEach(el => rio.observe(el)); }
  }

  window.RC = { $, fillSelect, chipsHtml, nextSort, markSort, toggleEntry, openFromHash, actions, onClick: null };
})();
