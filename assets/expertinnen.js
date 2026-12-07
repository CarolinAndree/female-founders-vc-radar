// Seite „Expertinnen“: Anwältinnen, Notarinnen, Beraterinnen.
// Zeichnen: render.js (RV), Seiten-Helfer: common.js (RC).
(function () {
  'use strict';
  const { T, esc, expertRow, expertCount } = window.RV;
  const { $, fillSelect, chipsHtml, nextSort, markSort, toggleEntry, openFromHash, actions } = window.RC;

  const DATA = (window.EXPERT_DATA || []).slice();
  const PHASES = ['Gründung', 'Finanzierung', 'Wachstum', 'Exit'];
  const ROLES = [...new Set(DATA.flatMap(e => e.roles))].sort((a, b) => a.localeCompare(b, 'de'));
  const FIELDS = [...new Set(DATA.flatMap(e => e.fields))].sort((a, b) => a.localeCompare(b, 'de'));
  const CITIES = [...new Set(DATA.map(e => e.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));

  const state = { role: 'ALL', sort: { key: null, dir: 1 }, open: new Set(), advanced: false };

  // ───────── Filtern & Sortieren ─────────
  function filtered() {
    const q = $('searchInput').value.trim().toLowerCase();
    const phase = $('fPhase').value, field = $('fField').value, city = $('fCity').value;
    return DATA.filter(e => {
      if (state.role !== 'ALL' && !e.roles.includes(state.role)) return false;
      if (phase !== 'ALL' && !e.phases.includes(phase)) return false;
      if (field !== 'ALL' && !e.fields.includes(field)) return false;
      if (city !== 'ALL' && e.city !== city) return false;
      if (q) {
        const de = [e.name, e.city, e.country, e.firm, e.recognition, ...e.roles, ...e.fields, ...e.phases];
        const hay = de.concat(de.map(x => T(x))).join(' ').toLowerCase();
        if (!q.split(/\s+/).every(t => hay.includes(t))) return false;
      }
      return true;
    });
  }

  function sortList(list) {
    const { key, dir } = state.sort;
    if (!key) return list;
    const v = e => ({
      name: e.name.replace(/^Dr\.\s*/, '').toLowerCase(),
      role: e.roles.join(' '), field: e.fields.join(' '),
      phase: Math.min(...e.phases.map(p => PHASES.indexOf(p)))
    }[key]);
    return list.slice().sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * dir);
  }

  function activeFilters() {
    const out = [];
    const q = $('searchInput').value.trim();
    if (q) out.push(['search', T('Suche: {q}', { q })]);
    if (state.role !== 'ALL') out.push(['role', T(state.role)]);
    [['fPhase', 'phase'], ['fField', 'field'], ['fCity', 'city']].forEach(([id, key]) => {
      const v = $(id).value;
      if (v !== 'ALL') out.push([key, T(v)]);
    });
    return out;
  }

  // ───────── Zeichnen ─────────
  function render() {
    const list = sortList(filtered());

    $('statTotal').textContent = list.length;
    $('statLabel').textContent = expertCount(list.length, DATA.length);
    document.querySelectorAll('[data-action="setRole"]').forEach(b => b.classList.toggle('is-active', state.role === b.dataset.arg));
    $('advFilters').classList.toggle('hidden', !state.advanced);
    $('advFilters').classList.toggle('grid', state.advanced);
    $('advToggle').textContent = state.advanced ? T('Weniger Filter −') : T('Weitere Filter +');
    $('advToggle').setAttribute('aria-expanded', String(state.advanced));
    markSort(state.sort);
    $('chips').innerHTML = chipsHtml(activeFilters());

    $('emptyState').hidden = list.length > 0;
    $('tableWrap').hidden = list.length === 0;

    $('tbody').innerHTML = list.map(e => expertRow(e, state.open.has(e.id))).join('');
  }

  // ───────── Aktionen ─────────
  function resetFilters() {
    $('searchInput').value = '';
    ['fPhase', 'fField', 'fCity'].forEach(id => { $(id).value = 'ALL'; });
    state.role = 'ALL';
    render();
  }

  function clearFilter(key) {
    const sel = { phase: 'fPhase', field: 'fField', city: 'fCity' }[key];
    if (key === 'search') $('searchInput').value = '';
    else if (key === 'role') state.role = 'ALL';
    else if (sel) $(sel).value = 'ALL';
    render();
  }

  Object.assign(actions, {
    resetFilters,
    toggleAdvanced: () => { state.advanced = !state.advanced; render(); },
    setRole: r => { state.role = state.role === r ? 'ALL' : r; render(); }
  });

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
  $('rolePills').innerHTML = ROLES.map(r => '<button type="button" class="pill" data-action="setRole" data-arg="' + esc(r) + '">' + esc(T(r)) + '</button>').join('');
  fillSelect('fPhase', T('Alle'), PHASES, T);
  fillSelect('fField', T('Alle'), FIELDS, T);
  fillSelect('fCity', T('Alle'), CITIES, T);
  $('searchInput').addEventListener('input', render);
  ['fPhase', 'fField', 'fCity'].forEach(id => $(id).addEventListener('change', render));

  render();
  openFromHash(state.open);
  window.addEventListener('hashchange', () => openFromHash(state.open));
})();
