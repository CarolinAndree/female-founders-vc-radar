// Seite „Kapital“: VC-Fonds, Angel-Netzwerke, Programme.
// Zeichnen: render.js (RV), Seiten-Helfer: common.js (RC).
(function () {
  'use strict';
  const { T, FOCUS_MARK, vcRow, vcCount, byName } = window.RV;
  const { $, fillSelect, chipsHtml, nextSort, markSort, toggleEntry, openFromHash, actions } = window.RC;

  const DATA = byName(window.VC_DATA || []);
  const STAGES = ['Pre-Seed', 'Seed', 'Series A', 'Growth'];
  const REGION_LABEL = {
    ALL: T('Alle'), Deutschland: T('Deutschland'), Europa: T('Europa (ohne DE)'), WORLD: T('Rest der Welt'),
    Nordamerika: T('Nordamerika'), 'Südamerika': T('Südamerika'), 'Asien-Pazifik': T('Asien-Pazifik'), Afrika: T('Afrika'), Weltweit: T('Weltweit (global)')
  };

  const state = { region: 'ALL', flags: { exclusive: false, email: false }, sort: { key: null, dir: 1 }, open: new Set(), advanced: false };

  // ───────── Filtern & Sortieren ─────────
  function inRegion(d, r) {
    if (r === 'ALL') return true;
    if (r === 'WORLD') return d.region !== 'Deutschland' && d.region !== 'Europa';
    return d.region === r;
  }

  function baseFiltered(ignoreCountry) {
    const q = $('searchInput').value.trim().toLowerCase();
    const country = $('fCountry').value, stage = $('fStage').value, focus = $('fFocus').value, type = $('fType').value;
    return DATA.filter(d => {
      if (!inRegion(d, state.region)) return false;
      if (!ignoreCountry && country !== 'ALL' && d.country !== country) return false;
      if (stage !== 'ALL' && !d.stages.includes(stage)) return false;
      if (focus !== 'ALL' && d.focus !== focus) return false;
      if (type !== 'ALL' && d.type !== type) return false;
      if (q) {
        // Gesucht wird im deutschen Text und (auf /en/) zusätzlich in der Übersetzung
        const de = [d.name, d.city, d.country, d.region, ...d.sectors, d.criterion, d.description, d.focus, d.type, d.email,
          ...(d.people || []).map(p => p.name + ' ' + p.role)];
        const hay = de.concat(de.map(x => T(x))).join(' ').toLowerCase();
        if (!q.split(/\s+/).every(t => hay.includes(t))) return false;
      }
      return true;
    });
  }

  const applyFlags = list => list.filter(d =>
    (!state.flags.exclusive || d.focus === 'Nur Gründerinnen') && (!state.flags.email || d.email));

  function sortList(list) {
    const { key, dir } = state.sort;
    if (!key) return list;
    const v = d => ({
      name: d.name.toLowerCase(),
      focus: Object.keys(FOCUS_MARK).indexOf(d.focus), stage: Math.min(...d.stages.map(s => STAGES.indexOf(s))),
      ticket: d.ticket ? 0 : 1
    }[key]);
    return list.slice().sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * dir);
  }

  function activeFilters() {
    const out = [];
    const q = $('searchInput').value.trim();
    if (q) out.push(['search', T('Suche: {q}', { q })]);
    if (state.flags.exclusive) out.push(['exclusive', T('Nur Gründerinnen')]);
    if (state.flags.email) out.push(['email', T('Mit E-Mail')]);
    if (state.region !== 'ALL') out.push(['region', REGION_LABEL[state.region] || state.region]);
    [['fCountry', 'country'], ['fStage', 'stage'], ['fFocus', 'focus'], ['fType', 'type']].forEach(([id, key]) => {
      const v = $(id).value;
      if (v !== 'ALL') out.push([key, T(v)]);
    });
    return out;
  }

  // ───────── Zeichnen ─────────
  function render() {
    // Das gewählte Land bleibt in der Liste, auch wenn es mit den anderen Filtern gerade 0 Treffer hat.
    // Sonst würde die Auswahl unbemerkt auf „Alle Länder“ springen und fremde Länder anzeigen.
    const chosen = $('fCountry').value;
    const countries = [...new Set(baseFiltered(true).map(d => d.country).concat(chosen && chosen !== 'ALL' ? [chosen] : []))].sort((a, b) => T(a).localeCompare(T(b), 'de'));
    fillSelect('fCountry', T('Alle Länder'), countries, T);
    $('fRegion').value = state.region;

    const list = sortList(applyFlags(baseFiltered(false)));

    $('statTotal').textContent = list.length;
    $('statLabel').textContent = vcCount(list.length, DATA.length);
    $('pillExclusive').classList.toggle('is-active', state.flags.exclusive);
    $('pillEmail').classList.toggle('is-active', state.flags.email);
    document.querySelectorAll('[data-action="setRegion"]').forEach(b => b.classList.toggle('is-active', state.region === b.dataset.arg));
    document.querySelectorAll('[data-action="stat"]').forEach(b => {
      const on = statActive(b.dataset.arg);
      b.classList.toggle('is-active', on);
      if (b.dataset.arg !== 'all') b.setAttribute('aria-pressed', String(on));
    });
    $('advFilters').classList.toggle('hidden', !state.advanced);
    $('advFilters').classList.toggle('grid', state.advanced);
    $('advToggle').textContent = state.advanced ? T('Weniger Filter −') : T('Weitere Filter +');
    $('advToggle').setAttribute('aria-expanded', String(state.advanced));
    markSort(state.sort);
    $('chips').innerHTML = chipsHtml(activeFilters());

    $('emptyState').hidden = list.length > 0;
    $('tableWrap').hidden = list.length === 0;

    $('tbody').innerHTML = list.map(d => vcRow(d, state.open.has(d.id))).join('');
  }

  // ───────── Der Radar in Zahlen ─────────
  // Kachel an/aus, passend zu den Zahlen aus scripts/prerender.js
  const QUOTA = 'Gründerinnen-Quote';
  function statActive(k) {
    return { exclusive: state.flags.exclusive, quota: $('fFocus').value === QUOTA }[k] || false;
  }
  function stat(k) {
    if (k === 'all') return resetFilters(), $('dirTitle').scrollIntoView();
    if (k === 'exclusive') { state.flags.exclusive = !state.flags.exclusive; if (state.flags.exclusive) $('fFocus').value = 'ALL'; }
    if (k === 'quota') { $('fFocus').value = $('fFocus').value === QUOTA ? 'ALL' : QUOTA; state.flags.exclusive = false; }
    render();
    if (statActive(k)) $('dirTitle').scrollIntoView();
  }

  // ───────── Aktionen ─────────
  function exportCSV() {
    const list = sortList(applyFlags(baseFiltered(false)));
    const cols = ['Name', 'Region', 'Land', 'Stadt', 'Art', 'Fokus', 'Kriterium', 'Gründerinnen-Quote', 'Phasen', 'Ticket', 'Branchen', 'Website', 'E-Mail', 'Ansprechpartner'].map(c => T(c));
    // Schutz vor Formel-Injection in Excel: Zellen, die (nach Leerzeichen) mit = + - @ | beginnen, werden entschärft
    const q = v => { let s = String(v ?? ''); if (/^[\s]*[=+\-@|]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = list.map(d => [d.name, T(d.region), T(d.country), T(d.city), T(d.type), T(d.focus), T(d.criterion), T(d.quota), d.stages.join(' / '), T(d.ticket), d.sectors.map(x => T(x)).join(' / '), d.website, d.email,
      (d.people || []).map(p => p.name + ' (' + p.role + ')').join('; ')].map(q).join(';'));
    const blob = new Blob(['﻿' + [cols.map(q).join(';'), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'female-founders-vc-radar.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function resetFilters() {
    $('searchInput').value = '';
    ['fCountry', 'fStage', 'fFocus', 'fType'].forEach(id => { $(id).value = 'ALL'; });
    state.region = 'ALL';
    state.flags.exclusive = false;
    state.flags.email = false;
    render();
  }

  function clearFilter(key) {
    const sel = { country: 'fCountry', stage: 'fStage', focus: 'fFocus', type: 'fType' }[key];
    if (key === 'search') $('searchInput').value = '';
    else if (key === 'region') { state.region = 'ALL'; $('fCountry').value = 'ALL'; }
    else if (key in state.flags) state.flags[key] = false;
    else if (sel) $(sel).value = 'ALL';
    render();
  }

  Object.assign(actions, {
    exportCSV, resetFilters, stat,
    toggleAdvanced: () => { state.advanced = !state.advanced; render(); },
    setRegion: r => { state.region = state.region === r ? 'ALL' : r; $('fCountry').value = 'ALL'; render(); },
    toggleFlag: f => { if (f in state.flags) { state.flags[f] = !state.flags[f]; render(); } },
    toListTop: () => {
      const t = $('dirTitle');
      t.scrollIntoView({ block: 'start' });
      t.setAttribute('tabindex', '-1'); // Fokus auf die Überschrift, nicht ins Suchfeld (sonst öffnet sich am Handy die Tastatur)
      t.focus({ preventScroll: true });
    }
  });

  // Knopf oben zum Verzeichnis: springt, ohne „#dirTitle“ an die Adresse zu hängen. Ohne JavaScript bleibt er ein normaler Link.
  document.querySelector('a[href="#dirTitle"]').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // in neuem Tab oder Fenster öffnen
    e.preventDefault();
    actions.toListTop();
  });
  // Wer noch einen alten Link mit „#dirTitle“ öffnet, landet beim Verzeichnis, und die Adresse wird danach aufgeräumt.
  window.addEventListener('load', () => {
    if (location.hash === '#dirTitle') history.replaceState(null, '', location.pathname + location.search);
  });

  // Pfeil zum Anfang der Liste: sichtbar, solange die Liste im Bild ist und die Filter darüber nicht mehr
  {
    const btn = $('toListTop'), filters = $('dirTitle').closest('section'), list = document.querySelector('.entries');
    let queued = false;
    const update = () => {
      queued = false;
      btn.hidden = !(filters.getBoundingClientRect().bottom < 0 && list.getBoundingClientRect().bottom > window.innerHeight * 0.5);
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  // Seitenspezifische Klicks: Chip entfernen, sortieren, Zeile aufklappen
  window.RC.onClick = e => {
    const clear = e.target.closest('[data-clear]');
    if (clear) return clearFilter(clear.dataset.clear);
    const sortBtn = e.target.closest('button[data-sort]');
    if (sortBtn) { state.sort = nextSort(state.sort, sortBtn.dataset.sort); return render(); }
    if (e.target.closest('a, select, input, button:not(.toggle-btn)')) return;
    const row = e.target.closest('[data-toggle]');
    if (row) toggleEntry(state.open, row.dataset.toggle);
  };

  // ───────── Start ─────────
  fillSelect('fRegion', T('Alle'), ['Deutschland', 'Europa', 'WORLD', 'Nordamerika', 'Südamerika', 'Asien-Pazifik', 'Afrika', 'Weltweit'], v => REGION_LABEL[v]);
  fillSelect('fStage', T('Alle'), STAGES, T);
  fillSelect('fFocus', T('Alle'), Object.keys(FOCUS_MARK), T);
  fillSelect('fType', T('Alle'), [...new Set(DATA.map(d => d.type))].sort(), T);
  $('searchInput').addEventListener('input', render);
  $('fRegion').addEventListener('change', e => { state.region = e.target.value; $('fCountry').value = 'ALL'; render(); });
  ['fCountry', 'fStage', 'fFocus', 'fType'].forEach(id => $(id).addEventListener('change', render));

  render();
  openFromHash(state.open);
  // Klick im Namensband oder auf der Karte: Ist der Eintrag gerade weggefiltert, erst die Filter zurücksetzen
  window.addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (DATA.some(d => d.id === id) && !document.querySelector('tr[data-toggle="' + CSS.escape(id) + '"]')) resetFilters();
    openFromHash(state.open);
  });

  // „Der Radar in Zahlen“: Die Zahlen zählen hoch, sobald der Bereich ins Bild kommt (einmal, leicht versetzt).
  // Die richtigen Zahlen stehen schon im HTML (für Suchmaschinen und ohne JavaScript). Bei „Bewegung reduzieren“ passiert nichts.
  const nums = [...document.querySelectorAll('.stat-num')];
  if (nums.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ease = t => 1 - Math.pow(2, -10 * t); // schnell los, langsam ankommen
    const count = (el, delay) => {
      const target = +el.textContent;
      let start = null;
      el.textContent = '0';
      const step = now => {
        if (start === null) start = now + delay;
        const t = Math.min(Math.max((now - start) / 1600, 0), 1);
        el.textContent = String(Math.round(ease(t) * target));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      nums.forEach((el, i) => count(el, i * 150));
    }, { threshold: 0.4 });
    io.observe(nums[0].closest('.stats'));
  }
})();
