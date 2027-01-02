// Prüft die Daten in data/vcs.js und data/experts.js, bevor gebaut wird.
// Läuft mit `npm run check`, automatisch vor jedem `npm run build` und bei jedem Pull Request auf GitHub.
// Findet nur formale Fehler (fehlende Felder, kaputte Links, Dubletten). Ob ein Fonds aufgenommen wird,
// entscheidet weiterhin ein Mensch anhand der Belege.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const errors = [];
const fail = (where, msg) => errors.push(where + ': ' + msg);

function loadData(file) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const LONG_DASH = /[–—]/;

const filled = v => typeof v === 'string' && v.trim() !== '';
// Heutiges Datum in Ortszeit als JJJJ-MM-TT. new Date('2026-12-10') wäre Mitternacht Weltzeit,
// also in Deutschland 1 Uhr (Sommer 2 Uhr): Kurz nach Mitternacht galt das heutige Datum sonst als Zukunft.
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v)) && v <= today();

function httpsUrl(v) {
  try { return new URL(v).protocol === 'https:'; } catch { return false; }
}
const domain = url => new URL(url).hostname.replace(/^www\./, '');

// Alle Textwerte eines Eintrags, auch verschachtelte (z. B. people)
const strings = o => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [];

// Für jeden Eintrag gleich: erlaubte Felder, Pflichtfelder, Striche, Dealroom, eindeutige ID
function common(list, where, allowed, required) {
  const ids = new Set();
  list.forEach((o, i) => {
    const w = where + ' ' + (o.id || '#' + (i + 1));
    for (const k of Object.keys(o)) if (!allowed.includes(k)) fail(w, 'unbekanntes Feld „' + k + '“');
    for (const k of required) if (!filled(o[k])) fail(w, 'Pflichtfeld „' + k + '“ fehlt');
    if (filled(o.id) && !ID.test(o.id)) fail(w, 'id nur aus Kleinbuchstaben, Ziffern und Bindestrichen');
    if (ids.has(o.id)) fail(w, 'id kommt doppelt vor');
    ids.add(o.id);
    for (const s of strings(o)) {
      if (LONG_DASH.test(s)) fail(w, 'langer Gedankenstrich in „' + s + '“');
      if (/dealroom/i.test(s)) fail(w, 'Dealroom ist keine Quelle: „' + s + '“');
    }
  });
}

function checkList(list, where, field, values) {
  list.forEach((o, i) => {
    const w = where + ' ' + (o.id || '#' + (i + 1));
    const v = o[field];
    if (!Array.isArray(v) || v.length === 0) return fail(w, '„' + field + '“ braucht mindestens einen Wert');
    for (const x of v) if (!values.includes(x)) fail(w, '„' + field + '“ hat unbekannten Wert „' + x + '“');
  });
}

// ─── Fonds & Programme ───
const vc = loadData('data/vcs.js');
const vcs = vc.VC_DATA;
if (!isDate(vc.LAST_UPDATED)) fail('LAST_UPDATED', 'kein gültiges Datum (JJJJ-MM-TT, nicht in der Zukunft)');

common(vcs, 'Fonds',
  ['id', 'name', 'website', 'contactUrl', 'region', 'country', 'city', 'type', 'focus', 'criterion', 'quota',
    'stages', 'ticket', 'sectors', 'fundSize', 'email', 'people', 'description'],
  ['id', 'name', 'website', 'region', 'country', 'type', 'focus', 'criterion']);
checkList(vcs, 'Fonds', 'stages', ['Pre-Seed', 'Seed', 'Series A', 'Growth']);
// Branchen nur aus der festen Liste SECTORS in data/vcs.js (wichtig für Filter und Übersetzung)
if (!Array.isArray(vc.SECTORS) || vc.SECTORS.length === 0) fail('SECTORS', 'Branchenliste fehlt');
else checkList(vcs, 'Fonds', 'sectors', vc.SECTORS);

const names = new Map();
const domains = new Map();
for (const d of vcs) {
  const w = 'Fonds ' + d.id;
  const oneOf = (field, values) => { if (!values.includes(d[field])) fail(w, '„' + field + '“ muss eines sein von: ' + values.join(', ')); };
  oneOf('region', ['Deutschland', 'Europa', 'Nordamerika', 'Südamerika', 'Afrika', 'Asien-Pazifik', 'Weltweit']);
  oneOf('type', ['VC-Fonds', 'Angel-Netzwerk', 'Programm']);
  oneOf('focus', ['Nur Gründerinnen', 'Gründerinnen-Quote']);

  if (d.focus === 'Gründerinnen-Quote' && !filled(d.quota)) fail(w, 'bei „Gründerinnen-Quote“ muss „quota“ den Beleg nennen');
  if (d.focus !== 'Gründerinnen-Quote' && d.quota !== undefined) fail(w, '„quota“ gehört nur zu „Gründerinnen-Quote“');

  if (!httpsUrl(d.website)) fail(w, 'website ist keine gültige https-Adresse');
  else {
    // Gleiche Website ist nur erlaubt, wenn es verschiedene Angebote sind (z. B. Fonds und Programm)
    const dom = domain(d.website) + ' ' + d.type;
    if (domains.has(dom)) fail(w, 'gleiche Website und Art wie ' + domains.get(dom));
    domains.set(dom, d.id);
  }
  if (filled(d.contactUrl) && !httpsUrl(d.contactUrl)) fail(w, 'contactUrl ist keine gültige https-Adresse');
  if (filled(d.email) && !EMAIL.test(d.email)) fail(w, 'E-Mail „' + d.email + '“ ist ungültig');

  const key = (d.name || '').trim().toLowerCase();
  if (names.has(key)) fail(w, 'gleicher Name wie ' + names.get(key));
  names.set(key, d.id);

  if (!Array.isArray(d.people)) fail(w, '„people“ muss eine Liste sein (darf leer sein)');
  else d.people.forEach(p => {
    for (const k of Object.keys(p)) if (!['name', 'role', 'linkedin'].includes(k)) fail(w, 'Person mit unbekanntem Feld „' + k + '“');
    if (!filled(p.name) || !filled(p.role)) fail(w, 'Person braucht „name“ und „role“');
    if (p.linkedin !== undefined && !(httpsUrl(p.linkedin) && domain(p.linkedin).endsWith('linkedin.com'))) {
      fail(w, 'LinkedIn-Link von ' + p.name + ' ist keine linkedin.com-Adresse');
    }
  });
}

// ─── Weltkarte ───
// Jeder Fonds steht auf der Karte der Startseite oder ausdrücklich in der Liste „ohnePunkt“ (data/orte.js).
{
  const K = loadData('data/orte.js').KARTE;
  const datei = 'data/orte.js';
  const benutzt = new Set();
  for (const d of vcs) {
    const w = 'Weltkarte, Fonds ' + d.id;
    const fehlt = K.orteVon(d).filter(o => !Object.hasOwn(K.orte, o));
    if (K.ohnePunkt.includes(d.id)) {
      if (!fehlt.length) fail(w, 'steht in „ohnePunkt“, hat aber einen Ort mit Koordinaten. Aus „ohnePunkt“ entfernen');
      continue;
    }
    K.orteVon(d).forEach(o => benutzt.add(o));
    for (const o of fehlt) {
      if (filled(d.city)) fail(w, '„' + o + '“ fehlt auf der Karte. Koordinaten in ' + datei + ' unter „orte“ eintragen');
      else fail(w, 'hat keine Stadt. Stadt ergänzen oder, wenn es keinen festen Ort gibt, die id in ' + datei + ' unter „ohnePunkt“ eintragen');
    }
  }
  for (const [name, [laenge, breite, ausschnitt, seite]] of Object.entries(K.orte)) {
    const w = 'Weltkarte, Ort ' + name;
    if (!benutzt.has(name)) fail(w, 'wird von keinem Fonds mehr benutzt, aus ' + datei + ' entfernen');
    if (!['r', 'l', 'o', 'u'].includes(seite)) fail(w, 'Seite der Beschriftung muss r, l, o oder u sein');
    const a = ausschnitt !== 'welt' && K.ausschnitte[ausschnitt];
    if (!a) { fail(w, 'unbekannter Ausschnitt „' + ausschnitt + '“'); continue; }
    const hoehe = K.y(breite);
    if (!(laenge >= a[0] && laenge <= a[1] && hoehe >= a[2] && hoehe <= a[3])) fail(w, 'liegt außerhalb des Ausschnitts „' + ausschnitt + '“. Längen- und Breitengrad vertauscht?');
  }
  for (const id of K.ohnePunkt) if (!vcs.some(d => d.id === id)) fail('Weltkarte, ohnePunkt', '„' + id + '“ gibt es nicht mehr, aus ' + datei + ' entfernen');
}

// ─── Expertinnen ───
const ex = loadData('data/experts.js');
const experts = ex.EXPERT_DATA;
if (!isDate(ex.EXPERTS_UPDATED)) fail('EXPERTS_UPDATED', 'kein gültiges Datum (JJJJ-MM-TT, nicht in der Zukunft)');

common(experts, 'Expertin',
  ['id', 'name', 'roles', 'fields', 'phases', 'city', 'country', 'firm', 'recognition', 'linkedin', 'consent'],
  ['id', 'name', 'city', 'country', 'linkedin', 'consent']);
checkList(experts, 'Expertin', 'phases', ['Gründung', 'Finanzierung', 'Wachstum', 'Exit']);
for (const e of experts) {
  const w = 'Expertin ' + e.id;
  if (!Array.isArray(e.roles) || !e.roles.some(filled)) fail(w, '„roles“ braucht mindestens eine Rolle');
  if (!isDate(e.consent)) fail(w, '„consent“ braucht das Datum der Einwilligung (JJJJ-MM-TT)');
  if (!(httpsUrl(e.linkedin) && domain(e.linkedin).endsWith('linkedin.com'))) fail(w, 'linkedin ist keine linkedin.com-Adresse');
}

// ─── Glossar ───
// Jeder feste Wert aus den Daten braucht eine englische Entsprechung in data/glossary.js
const gl = loadData('data/glossary.js').GLOSSARY;
if (!gl || !gl.fixed || !gl.terms) fail('Glossar', 'data/glossary.js fehlt oder ist unvollständig');
else {
  const need = (group, values, where) => {
    const dict = gl.fixed[group] || {};
    for (const v of new Set(values.filter(filled))) if (!filled(dict[v])) fail('Glossar', where + ' „' + v + '“ fehlt in fixed.' + group);
  };
  need('region', vcs.map(d => d.region), 'Region');
  need('type', vcs.map(d => d.type), 'Art');
  need('focus', vcs.map(d => d.focus), 'Fokus');
  need('stages', vcs.flatMap(d => d.stages || []), 'Phase');
  need('sectors', vc.SECTORS || [], 'Branche');
  need('country', [...vcs, ...experts].map(d => d.country), 'Land');
  need('city', [...vcs, ...experts].map(d => d.city), 'Stadt');
  need('roles', experts.flatMap(e => e.roles || []), 'Rolle');
  need('fields', experts.flatMap(e => e.fields || []), 'Fachgebiet');
  need('phases', experts.flatMap(e => e.phases || []), 'Expertinnen-Phase');
  for (const s of strings(gl)) if (LONG_DASH.test(s)) fail('Glossar', 'langer Gedankenstrich in „' + s + '“');
}

// ─── Englische Fassung ───
// Jeder deutsche Text braucht eine Übersetzung in data/en.json (sonst: npm run translate)
{
  const I = require('./i18n.js');
  const missing = I.missingTranslations();
  if (missing.length) fail('Übersetzung', missing.length + ' Text(e) ohne Englisch, „npm run translate“ ausführen:\n    ' + missing.slice(0, 10).join('\n    '));
  for (const [k, v] of Object.entries(I.readEn())) {
    if (LONG_DASH.test(v.en)) fail('Übersetzung', 'langer Gedankenstrich in „' + v.en + '“ (zu „' + k + '“)');
    if (/dealroom/i.test(v.en)) fail('Übersetzung', 'Dealroom in „' + v.en + '“');
  }
}

// ─── IDs als Sprungadresse ───
// Jeder Eintrag ist unter #id erreichbar (z. B. gruenderinnen-radar.de/#nucleus-capital).
// Die id darf daher nicht mit einer festen id der Seite kollidieren. Bestehende ids nie umbenennen, sonst gehen geteilte Links kaputt.
for (const [file, list] of [['index.html', vcs], ['expertinnen.html', experts]]) {
  const html = fs.readFileSync(path.join(root, file), 'utf8').replace(/<!-- prerender:rows -->[\s\S]*?<!-- \/prerender:rows -->/, '');
  const pageIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const o of list) if (pageIds.has(o.id) || pageIds.has('d-' + o.id)) fail(file + ' ' + o.id, 'id ist auf der Seite schon vergeben');
}

// ─── Seitengröße ───
// Warnt nur, bricht nicht ab. Gemessen wird index.html, wie sie zuletzt gebaut wurde, komprimiert (gzip),
// also ungefähr das, was Besucherinnen tatsächlich laden. Grenze mit Luft: Stand Dezember 2026 rund 16 KB.
const LIMIT_KB = 60;
const gz = require('zlib').gzipSync(fs.readFileSync(path.join(root, 'index.html'))).length / 1024;
if (gz > LIMIT_KB) {
  console.warn('Warnung: index.html ist komprimiert ' + gz.toFixed(1) + ' KB groß (Grenze ' + LIMIT_KB + ' KB). ' +
    'Prüfen, ob die Einträge doppelt oder unnötig groß ins HTML geschrieben werden.');
}

if (errors.length) {
  console.error('Prüfung fehlgeschlagen (' + errors.length + '):\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('Prüfung bestanden: ' + vcs.length + ' Fonds & Programme, ' + experts.length + (experts.length === 1 ? ' Expertin' : ' Expertinnen'));
