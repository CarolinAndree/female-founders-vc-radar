// Gemeinsame Bausteine für die englische Fassung (benutzt von translate.js, prerender.js und check.js).
//
// Deutsch ist immer die Quelle. Übersetzt werden:
//   1. Texte der Seiten index.html, expertinnen.html, ueber.html (Absätze, Überschriften, Buttons …)
//      und Attribute wie aria-label, title, placeholder, alt, meta description
//   2. Texte im JavaScript, die in T('…') stehen
//   3. freie Texte in den Daten (Beschreibung, Kriterium, Quote, Ticket, Fondsgröße, Auszeichnung)
// Feste Werte (Region, Branche, Land …) kommen nicht von DeepL, sondern aus data/glossary.js.
//
// Die Übersetzungen stehen in data/en.json:  "deutscher Text": { "en": "…", "deepl": "…" }
// "en" ist das, was auf der Seite steht. Weicht "en" von "deepl" ab, wurde von Hand korrigiert,
// und `npm run translate` fasst diesen Eintrag nie wieder an.
//
// Schreibweise der Schlüssel: Inline-Auszeichnungen (Links, fett …) stehen als <t1>…</t1>,
// nicht übersetzbare Stücke (Icons, Platzhalter) als {k1} bzw. {name}.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const PAGES = ['index.html', 'expertinnen.html', 'ueber.html'];
// Dateiname der englischen Seite unter /en/ (wo er vom deutschen abweicht)
const EN_NAME = { 'ueber.html': 'about.html', 'expertinnen.html': 'experts.html' };
const enName = file => EN_NAME[file] || file;
const JS_FILES = ['assets/render.js', 'assets/common.js', 'assets/app.js', 'assets/karte.js', 'assets/expertinnen.js', 'scripts/prerender.js'];
const EN_FILE = path.join(root, 'data/en.json');

function loadData(file) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}

// ───────── HTML zerlegen ─────────
const INLINE = new Set(['a', 'b', 'strong', 'em', 'i', 'span', 'br', 'wbr', 'code', 'abbr', 'small', 'sup', 'sub', 's', 'u', 'mark', 'time']);
const VOID = new Set(['br', 'wbr', 'img', 'input', 'meta', 'link', 'hr', 'source', 'area', 'base', 'col', 'embed', 'track']);
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
const META = ['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description'];
const LETTER = /\p{L}/u;
const PERCENT = /\d\s*%/;

const decode = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&');
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function tokenize(html) {
  const out = [];
  const re = /<!--[\s\S]*?-->|<[^>]+>|[^<]+/g;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[0], start = m.index, end = start + raw.length;
    if (raw.startsWith('<!')) out.push({ type: 'comment', raw, start, end }); // Kommentare und <!DOCTYPE>
    else if (raw.startsWith('</')) out.push({ type: 'close', name: raw.slice(2).match(/^[\w-]+/)[0].toLowerCase(), raw, start, end });
    else if (raw.startsWith('<') && /^<[a-zA-Z]/.test(raw)) {
      const name = raw.slice(1).match(/^[\w-]+/)[0].toLowerCase();
      out.push({ type: VOID.has(name) || raw.endsWith('/>') ? 'void' : 'open', name, raw, start, end });
    } else out.push({ type: 'text', raw, start, end });
  }
  return out;
}

// Ende eines Elements (gleiche Tags werden mitgezählt)
function matchClose(tokens, i) {
  const name = tokens[i].name;
  let depth = 0;
  for (let j = i; j < tokens.length; j++) {
    if (tokens[j].type === 'open' && tokens[j].name === name) depth++;
    if (tokens[j].type === 'close' && tokens[j].name === name && --depth === 0) return j;
  }
  throw new Error('Kein schließendes </' + name + '>');
}

// Zerlegt eine Seite in übersetzbare Abschnitte (segments) und Attribute (attrs), jeweils mit Position.
function analyse(html) {
  const tokens = tokenize(html);
  const segments = [], attrs = [];
  let buf = [];

  const flush = () => { const b = buf; buf = []; segment(b); };

  const segment = b => {
    const isWs = t => t.type === 'text' && !t.raw.trim();
    const emptyPairAt = (arr, i) => arr[i] && arr[i].type === 'open' && arr[i + 1] && arr[i + 1].type === 'close' && arr[i + 1].name === arr[i].name;
    // Ränder ohne Text abschneiden: Leerraum, <br>, Icons/Platzhalter, leere Elemente
    for (;;) {
      if (!b.length) return;
      if (isWs(b[0]) || b[0].type === 'void' || b[0].type === 'atomic') b = b.slice(1);
      else if (emptyPairAt(b, 0)) b = b.slice(2);
      else break;
    }
    for (;;) {
      const n = b.length - 1;
      if (n < 0) return;
      if (isWs(b[n]) || b[n].type === 'void' || b[n].type === 'atomic') b = b.slice(0, n);
      else if (emptyPairAt(b, n - 1)) b = b.slice(0, n - 1);
      else break;
    }
    // Übersetzt wird, was Buchstaben enthält, und Zahlen mit Prozent (2,5 % → 2.5%)
    if (!b.some(t => t.type === 'text' && (LETTER.test(decode(t.raw)) || PERCENT.test(decode(t.raw))))) return;
    // Oberste Ebene bestimmen: Ein einziges Element außen herum wird ausgepackt,
    // reine Aufzählungen von Elementen (z. B. Links in der Navigation) werden einzeln übersetzt.
    const tops = [];
    let depth = 0, topText = false;
    for (let i = 0; i < b.length; i++) {
      const t = b[i];
      if (depth === 0) {
        if (t.type === 'open') tops.push([i]);
        else if (t.type === 'text' && t.raw.trim()) topText = true;
        else if (t.type !== 'text') tops.push([i, i]);
      }
      if (t.type === 'open') depth++;
      if (t.type === 'close' && --depth === 0) tops[tops.length - 1].push(i);
    }
    if (!topText && tops.length === 1 && b[0].type === 'open') return segment(b.slice(1, b.length - 1));
    if (!topText && tops.length > 1) return tops.forEach(([i, j]) => segment(b.slice(i, j + 1)));
    // Zu einem Schlüssel normalisieren
    const map = {}, stack = [];
    let n = 0, k = 0, key = '';
    for (let i = 0; i < b.length; i++) {
      const t = b[i];
      if (t.type === 'text') key += t.raw.replace(/\s+/g, ' ');
      else if (t.type === 'atomic' || emptyPairAt(b, i)) {
        const raw = t.type === 'atomic' ? t.raw : t.raw + b[i + 1].raw;
        if (t.type !== 'atomic') i++;
        map['k' + (++k)] = raw;
        key += '{k' + k + '}';
      } else if (t.type === 'void') {
        if (t.name !== 'br') throw new Error('Unerwartetes <' + t.name + '> im Text: ' + html.slice(b[0].start, b[b.length - 1].end));
        key += '<br>';
      } else if (t.type === 'open') {
        n++;
        map['t' + n] = t.raw;
        stack.push({ n, name: t.name });
        key += '<t' + n + '>';
      } else if (t.type === 'close') {
        const top = stack.pop();
        if (!top || top.name !== t.name) throw new Error('Verschachtelung im Text nicht eindeutig: ' + html.slice(b[0].start, b[b.length - 1].end));
        map['/t' + top.n] = t.raw;
        key += '</t' + top.n + '>';
      }
    }
    if (stack.length) throw new Error('Nicht geschlossenes Tag im Text: ' + html.slice(b[0].start, b[b.length - 1].end));
    segments.push({ start: b[0].start, end: b[b.length - 1].end, key: key.trim(), map });
  };

  const tagAttrs = t => {
    for (const a of ATTRS) {
      const m = t.raw.match(new RegExp('\\s' + a + '="([^"]*)"'));
      if (m && LETTER.test(m[1])) attrs.push({ start: t.start + m.index + m[0].indexOf('"') + 1, len: m[1].length, key: decode(m[1]) });
    }
    if (t.name === 'meta') {
      const prop = (t.raw.match(/\s(?:name|property)="([^"]*)"/) || [])[1];
      const m = t.raw.match(/\scontent="([^"]*)"/);
      if (META.includes(prop) && m) attrs.push({ start: t.start + m.index + m[0].indexOf('"') + 1, len: m[1].length, key: decode(m[1]) });
    }
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    // Vorgerenderte Bereiche werden beim Bauen getrennt gefüllt: als Ganzes überspringen
    const pre = t.type === 'comment' && t.raw.match(/^<!-- prerender:(\w+) -->$/);
    if (pre) {
      let j = i;
      while (!(tokens[j].type === 'comment' && tokens[j].raw === '<!-- /prerender:' + pre[1] + ' -->')) j++;
      buf.push({ type: 'atomic', raw: html.slice(t.start, tokens[j].end), start: t.start, end: tokens[j].end });
      i = j;
      continue;
    }
    if (t.type === 'comment') { flush(); continue; }
    if (t.type === 'open' && (t.name === 'script' || t.name === 'style')) { flush(); i = matchClose(tokens, i); continue; }
    // Icons und alles mit translate="no" bleibt unverändert
    if (t.type === 'open' && (t.name === 'svg' || /\stranslate="no"/.test(t.raw))) {
      const j = matchClose(tokens, i);
      buf.push({ type: 'atomic', raw: html.slice(t.start, tokens[j].end), start: t.start, end: tokens[j].end });
      i = j;
      continue;
    }
    if (t.type === 'open' || t.type === 'void') tagAttrs(t);
    if ((t.type === 'open' || t.type === 'close' || t.type === 'void') && !INLINE.has(t.name)) { flush(); continue; }
    buf.push(t);
  }
  flush();
  return { segments, attrs };
}

// ───────── Alle deutschen Texte sammeln ─────────
const DATA_FIELDS = ['criterion', 'description', 'quota', 'ticket', 'fundSize'];

function collect() {
  const html = new Set(), plain = new Set();
  for (const file of PAGES) {
    const { segments, attrs } = analyse(fs.readFileSync(path.join(root, file), 'utf8'));
    segments.forEach(s => html.add(s.key));
    attrs.forEach(a => plain.add(a.key));
  }
  for (const file of JS_FILES) {
    const src = fs.readFileSync(path.join(root, file), 'utf8');
    for (const m of src.matchAll(/\bT\('([^'\\]*)'/g)) plain.add(m[1]);
  }
  const vc = loadData('data/vcs.js'), ex = loadData('data/experts.js');
  for (const d of vc.VC_DATA) for (const f of DATA_FIELDS) if (d[f]) plain.add(d[f]);
  for (const e of ex.EXPERT_DATA) if (e.recognition) plain.add(e.recognition);
  // Feste Werte kommen aus dem Glossar, nicht von DeepL
  const fixed = fixedDict();
  for (const k of Object.keys(fixed)) plain.delete(k);
  return { html: [...html], plain: [...plain].filter(s => LETTER.test(s) || PERCENT.test(s)) };
}

function glossary() { return loadData('data/glossary.js').GLOSSARY; }

function fixedDict() {
  const out = {};
  for (const group of Object.values(glossary().fixed)) Object.assign(out, group);
  return out;
}

function readEn() {
  try { return JSON.parse(fs.readFileSync(EN_FILE, 'utf8')); } catch (e) { return {}; }
}
function writeEn(obj) {
  const sorted = {};
  for (const k of Object.keys(obj).sort((a, b) => a.localeCompare(b, 'de'))) sorted[k] = obj[k];
  fs.writeFileSync(EN_FILE, JSON.stringify(sorted, null, 2) + '\n');
}

// Wörterbuch Deutsch → Englisch für Seiten und Browser: Glossar plus data/en.json
function dict() {
  const out = {};
  for (const [k, v] of Object.entries(readEn())) out[k] = v.en;
  return Object.assign(out, fixedDict());
}

// Abschnitt zurück in HTML: <t1> → ursprüngliches Tag, {k1} → ursprüngliches Stück
function restore(text, map) {
  return text
    .replace(/<(\/?)t(\d+)>/g, (m, slash, n) => {
      const v = slash ? map['/t' + n] : map['t' + n];
      if (!v) throw new Error('Unbekannte Markierung ' + m);
      return v;
    })
    .replace(/\{(k\d+)\}/g, (m, k) => {
      if (!map[k]) throw new Error('Unbekannter Platzhalter ' + m);
      return map[k];
    });
}

// Ganze Seite übersetzen (ohne die prerender-Bereiche, die füllt prerender.js)
function applyEdits(html, edits) {
  edits.sort((a, b) => b.start - a.start);
  let out = html;
  for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

function translateHtml(html, d) {
  const missing = [];
  const look = k => { if (Object.prototype.hasOwnProperty.call(d, k)) return d[k]; missing.push(k); return null; };
  // 1. Attribute (auch die in Links mitten im Text), 2. Textabschnitte
  const step1 = applyEdits(html, analyse(html).attrs.map(a => {
    const v = look(a.key);
    return { start: a.start, end: a.start + a.len, text: v === null ? html.substr(a.start, a.len) : escAttr(v) };
  }));
  const out = applyEdits(step1, analyse(step1).segments.map(s => {
    const v = look(s.key);
    return { start: s.start, end: s.end, text: v === null ? step1.slice(s.start, s.end) : restore(v, s.map) };
  }));
  if (missing.length) throw new Error('Keine Übersetzung für:\n- ' + missing.join('\n- ') + '\n„npm run translate“ ausführen.');
  return out;
}

// Prüft, ob alles übersetzt ist (für check.js)
function missingTranslations() {
  const en = readEn();
  const { html, plain } = collect();
  return [...html, ...plain].filter(k => !en[k] || typeof en[k].en !== 'string' || !en[k].en.trim());
}

module.exports = { root, PAGES, EN_NAME, enName, loadData, analyse, collect, glossary, fixedDict, readEn, writeEn, dict, restore, translateHtml, missingTranslations, decode };
