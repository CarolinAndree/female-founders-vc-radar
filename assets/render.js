// Bausteine, die aus den Daten HTML bauen. Ohne Zugriff auf die Seite (DOM):
// Dieselben Funktionen zeichnen die Liste im Browser und schreiben sie beim Build
// vorab in die HTML-Dateien (scripts/prerender.js). So gibt es nur eine Version.
(function () {
  'use strict';

  // Sprache: Deutsch ist die Quelle. Auf den englischen Seiten (/en/) lädt vorher assets/i18n.en.js
  // ein Wörterbuch Deutsch → Englisch (erzeugt aus data/en.json und data/glossary.js).
  // T('Text') gibt die Übersetzung zurück oder den deutschen Text. {name} wird durch vars.name ersetzt.
  // Texte für T() immer als einfachen String in 'einfachen Anführungszeichen' schreiben,
  // damit „npm run translate“ sie findet.
  let LANG = 'de', DICT = {};
  if (typeof window === 'object' && window.I18N) { LANG = window.I18N.lang; DICT = window.I18N.dict; }
  const setLang = (lang, dict) => { LANG = lang; DICT = dict || {}; };
  const lang = () => LANG;
  const T = (s, vars) => {
    // Ein Zusatz nach | unterscheidet gleiche deutsche Wörter mit verschiedener Übersetzung (z. B. 'Expertinnen|Anzahl', ohne Leerzeichen um den Strich)
    let r = LANG !== 'de' && s && Object.prototype.hasOwnProperty.call(DICT, s) ? DICT[s] : String(s ?? '').split(/(?<=\S)\|(?=\S)/)[0];
    if (vars) r = String(r).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return r;
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Nur https- und mailto-Links zulassen (Schutz gegen javascript:-Links in den Daten)
  const safeUrl = u => (/^(https:\/\/|mailto:)/i.test(String(u || '')) ? esc(u) : '#');
  const liSearch = q => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(q);
  const liCompany = q => 'https://www.linkedin.com/search/results/companies/?keywords=' + encodeURIComponent(q);
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  const extLink = (href, cls, inner, title) =>
    '<a href="' + safeUrl(href) + '" target="_blank" rel="noopener noreferrer"' + (title ? ' title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') + ' class="' + cls + '">' + inner + '</a>';
  const place = x => [T(x.city), T(x.country)].filter(Boolean).join(', ');

  // Kleine Strich-Icons als SVG (keine Icon-Schrift, keine externen Dateien)
  const svg = d => '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter" aria-hidden="true">' + d + '</svg>';
  // Kleine Icons im Textfluss, so groß wie die Schrift (Pfeile als SVG, weil die eigenen Schriften ↗ und ↕ nicht enthalten)
  const inline = d => '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" aria-hidden="true"><path d="' + d + '"/></svg>';
  const ICON = {
    ext: inline('M5 3.5h7.5V11M12.5 3.5l-9 9'),
    sort: inline('M4.5 6L8 2.5 11.5 6M4.5 10L8 13.5 11.5 10'),
    asc: inline('M8 13.5v-11M4.5 6L8 2.5 11.5 6'),
    desc: inline('M8 2.5v11M4.5 10L8 13.5 11.5 10'),
    web: svg('<circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c2.2 2 2.2 11 0 13M8 1.5c-2.2 2-2.2 11 0 13"/>'),
    mail: svg('<rect x="1.5" y="3.5" width="13" height="9"/><path d="M1.5 4l6.5 5 6.5-5"/>'),
    copy: svg('<rect x="5.5" y="5.5" width="8.5" height="8.5"/><path d="M3 10.5V2h8.5"/>'),
    check: svg('<path d="M2.5 8.5l3.5 3.5 7.5-8"/>'),
    li: '<span class="font-mono text-[11px] font-semibold leading-none" aria-hidden="true">in</span>'
  };

  // Zeile einer Definitionsliste: Monospace-Label links, Inhalt rechts, harte Linie oben
  const fact = (label, value) => value
    ? '<div class="grid grid-cols-[7rem_1fr] gap-4 border-t border-ink/20 py-2.5 sm:grid-cols-[9rem_1fr]"><dt class="label pt-0.5">' + label + '</dt><dd>' + value + '</dd></div>'
    : '';

  // Ein Eintrag = eine Tabellenzeile plus Detailzeile. Auf dem Desktop eine Tabelle, auf dem Handy
  // ordnet das CSS dieselben Zellen als Karte an (Klassen .entry und .cell-* in src/input.css).
  // Die Details stehen immer im HTML (für Suchmaschinen und KI-Crawler), zugeklappt per hidden-Attribut.
  // Aufklappen per Klick auf die Zeile oder per Tastatur über den Button im Namen (aria-expanded).
  // Zellen: cell-meta (auf dem Handy nebeneinander), cell-contact (eigene Zeile), cell-wide (nur Desktop).
  // Klassennamen immer ausschreiben, damit Tailwind sie beim Build findet.
  const row = (id, open, name, sub, cells, detail) =>
    '<tr id="' + esc(id) + '" data-toggle="' + esc(id) + '" class="entry' + (open ? ' open' : '') + '">' +
      '<td class="cell cell-name"><button type="button" class="toggle-btn" aria-expanded="' + open + '" aria-controls="d-' + esc(id) + '">' + esc(name) + '</button>' +
        '<div class="mt-1 text-xs text-ink/65">' + sub + '</div></td>' +
      cells.map(c => '<td class="cell ' + c.as + (c.cls ? ' ' + c.cls : '') + '">' + c.html + '</td>').join('') +
      '<td class="cell-toggle"><span class="toggle-sign" aria-hidden="true"></span></td></tr>' +
    '<tr id="d-' + esc(id) + '" class="entry-detail"' + (open ? '' : ' hidden') + '><td colspan="' + (cells.length + 2) + '">' + detail() + '</td></tr>';

  // ───────── Kapital ─────────
  // Fokus-Kategorie als typografische Markierung statt Farbfläche
  const FOCUS_MARK = { 'Nur Gründerinnen': 'mark-nur', 'Gründerinnen-Quote': 'mark-quote' };
  const focusTag = d => '<span class="tag"><span class="mark ' + (FOCUS_MARK[d.focus] || '') + '"></span>' + esc(T(d.focus)) + '</span>';
  const stageText = d => '<span class="font-mono text-xs">' + d.stages.map(esc).join(' / ') + '</span>';

  function vcContact(d) {
    let h = extLink(d.website, 'icon-btn', ICON.web, T('Website: {host}', { host: host(d.website) }));
    if (d.email) {
      h += extLink('mailto:' + d.email, 'icon-btn', ICON.mail, T('E-Mail an {email}', { email: d.email }));
      h += '<button type="button" class="icon-btn" data-copy="' + esc(d.email) + '" title="' + esc(T('E-Mail kopieren')) + '" aria-label="' + esc(T('E-Mail {email} kopieren', { email: d.email })) + '">' + ICON.copy + '</button>';
    }
    const p = (d.people || [])[0];
    h += p
      ? extLink(p.linkedin || liSearch(p.name + ' ' + d.name), 'icon-btn', ICON.li, 'LinkedIn: ' + p.name)
      : extLink(liCompany(d.name), 'icon-btn', ICON.li, T('LinkedIn-Suche: {name}', { name: d.name }));
    return '<div class="flex flex-wrap gap-1">' + h + '</div>';
  }

  // Aufgeklappter Eintrag: Editorial-Layout aus Text-, Fakten- und Personenspalte
  function vcDetails(d) {
    const people = (d.people || []).length
      ? d.people.map(p =>
          '<li class="border-t border-ink/20 py-2.5">' +
            extLink(p.linkedin || liSearch(p.name + ' ' + d.name), 'font-semibold hover:text-accent', esc(p.name) + ' ' + ICON.ext) +
            '<div class="label mt-1 normal-case tracking-normal">' + esc(p.role) + (p.linkedin ? '' : ' · ' + esc(T('LinkedIn-Suche'))) + '</div>' +
          '</li>').join('')
      : '<li class="border-t border-ink/20 py-2.5 text-ink/60">' + esc(T('Keine Person hinterlegt.')) + ' ' + extLink(liCompany(d.name), 'underline underline-offset-4 hover:text-accent', esc(T('Auf LinkedIn suchen')) + ' ' + ICON.ext) + '</li>';

    return '<div class="detail-grid">' +
      '<div class="col-span-12 lg:col-span-5">' +
        '<p class="label mb-3">' + esc(T('Über')) + '</p>' +
        (d.description ? '<p class="text-lg leading-relaxed">' + esc(T(d.description)) + '</p>' : '') +
        '<div class="mt-6 border border-accent p-4">' +
          '<p class="label text-accent">' + esc(T('Investment-Kriterium')) + '</p>' +
          '<p class="mt-2 text-base font-semibold leading-snug">' + esc(T(d.criterion)) + '</p>' +
        '</div>' +
        '<div class="mt-6 flex flex-wrap gap-2">' +
          extLink(d.website, 'btn btn-accent', esc(host(d.website)) + ' ' + ICON.ext) +
          (d.contactUrl ? extLink(d.contactUrl, 'btn', esc(T('Kontakt / Pitch')) + ' ' + ICON.ext) : '') +
        '</div>' +
      '</div>' +
      '<div class="col-span-12 sm:col-span-7 lg:col-span-4">' +
        '<p class="label mb-3">' + esc(T('Eckdaten')) + '</p>' +
        '<dl class="border-b border-ink/20">' +
          fact(T('Standort'), esc(place(d))) +
          fact(T('Art'), esc(T(d.type))) +
          fact(T('Gründerinnen-Quote'), esc(T(d.quota))) +
          fact(T('Phase'), esc(d.stages.map(x => T(x)).join(' / '))) +
          fact(T('Branchen'), esc(d.sectors.map(x => T(x)).join(' · '))) +
          fact(T('Ticket'), esc(T(d.ticket))) +
          fact(T('Fondsgröße'), esc(T(d.fundSize))) +
          fact(T('E-Mail'), d.email ? extLink('mailto:' + d.email, 'font-mono text-xs underline underline-offset-4 break-all hover:text-accent', esc(d.email)) : '') +
        '</dl>' +
      '</div>' +
      '<div class="col-span-12 sm:col-span-5 lg:col-span-3">' +
        '<p class="label mb-3">' + esc(T('Ansprechpartner:innen')) + '</p>' +
        '<ul class="border-b border-ink/20">' + people + '</ul>' +
      '</div>' +
    '</div>';
  }

  const vcRow = (d, open) => row(d.id, open, d.name, esc(place(d) || T(d.region)) + ' · ' + esc(T(d.type)), [
    { as: 'cell-meta', html: focusTag(d) },
    { as: 'cell-meta', html: stageText(d) },
    { as: 'cell-wide', html: esc(T(d.ticket)) || '<span class="text-ink/65">' + esc(T('nicht veröffentlicht')) + '</span>', cls: 'max-w-[200px] text-xs' },
    { as: 'cell-contact', html: vcContact(d) }
  ], () => vcDetails(d));

  // ───────── Expertinnen ─────────
  // Rolle steht in der Box, wie der Fokus auf der Kapital-Seite: danach filtern die Schnellfilter
  const roleTags = e => e.roles.map(r => '<span class="tag">' + esc(T(r)) + '</span>').join('');
  const phaseText = e => '<span class="font-mono text-xs">' + e.phases.map(p => esc(T(p))).join(' / ') + '</span>';
  const expertContact = e => '<div class="flex flex-wrap gap-1">' +
    (e.linkedin ? extLink(e.linkedin, 'icon-btn', ICON.li, 'LinkedIn: ' + e.name) : '') + '</div>';

  function expertDetails(e) {
    return '<div class="detail-grid">' +
      '<div class="col-span-12 lg:col-span-5">' +
        '<p class="label mb-3">' + esc(T('Schwerpunkt')) + '</p>' +
        '<p class="text-lg leading-relaxed">' + esc(T('{roles} mit Schwerpunkt {fields}.', { roles: e.roles.map(r => T(r)).join(' & '), fields: e.fields.map(f => T(f)).join(', ') })) + '</p>' +
        '<div class="mt-6 flex flex-wrap gap-2">' +
          (e.linkedin ? extLink(e.linkedin, 'btn btn-accent', esc(T('LinkedIn-Profil')) + ' ' + ICON.ext) : '') +
        '</div>' +
      '</div>' +
      '<div class="col-span-12 lg:col-span-7">' +
        '<p class="label mb-3">' + esc(T('Eckdaten')) + '</p>' +
        '<dl class="border-b border-ink/20">' +
          fact(T('Rolle'), esc(e.roles.map(r => T(r)).join(', '))) +
          fact(T('Fachgebiet'), esc(e.fields.map(f => T(f)).join(', '))) +
          fact(T('Phase'), esc(e.phases.map(p => T(p)).join(' / '))) +
          fact(T('Ort'), esc(place(e))) +
          fact(T('Kanzlei'), esc(e.firm)) +
          fact(T('Auszeichnung'), esc(T(e.recognition))) +
        '</dl>' +
      '</div>' +
    '</div>';
  }

  const expertRow = (e, open) => row(e.id, open, e.name, esc(place(e)) + (e.firm ? ' · ' + esc(e.firm) : ''), [
    { as: 'cell-meta', html: '<div class="flex flex-wrap gap-1">' + roleTags(e) + '</div>' },
    { as: 'cell-meta', html: esc(e.fields.map(f => T(f)).join(', ')), cls: 'max-md:text-xs' },
    { as: 'cell-meta', html: phaseText(e) },
    { as: 'cell-contact', html: expertContact(e) }
  ], () => expertDetails(e));

  // Zahl und Beschriftung über der Liste
  const ofTotal = (n, total) => (n === total ? '' : ' ' + T('von {total}', { total }));
  const vcCount = (n, total) => (n === 1 ? T('Eintrag gefunden') : T('Einträge gefunden')) + ofTotal(n, total);
  const expertCount = (n, total) => (n === 1 ? T('Expertin|Anzahl') : T('Expertinnen|Anzahl')) + ofTotal(n, total);
  // Standard-Reihenfolge der Liste: alphabetisch nach Name (deutsche Sortierung)
  const byName = list => list.slice().sort((a, b) => a.name.localeCompare(b.name, 'de'));
  // Datum: deutsch 7.12.2026, englisch 7 December 2026. In Weltzeit lesen, sonst zeigen Browser
  // westlich von Greenwich (z. B. in den USA) den Vortag an.
  const dateText = date => LANG === 'de' ? new Date(date).toLocaleDateString('de-DE', { timeZone: 'UTC' })
    : new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const updatedText = date => T('Stand {date}', { date: dateText(date) });

  const api = { T, setLang, lang, esc, safeUrl, host, extLink, ICON, FOCUS_MARK, vcRow, vcCount, byName, expertRow, expertCount, updatedText, dateText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.RV = api;
})();
