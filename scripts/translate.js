// Übersetzt neue oder geänderte deutsche Texte mit DeepL ins Englische (britisch) und speichert sie in data/en.json.
// Läuft automatisch bei jedem `npm run build` (oder einzeln mit `npm run translate`).
// Gibt es nichts Neues, passiert nichts, auch keine Anfrage an DeepL.
// Nur wenn etwas zu übersetzen ist, wird DEEPL_API_KEY aus der Datei .env gebraucht (die nie ins Repo kommt).
//
// - Schickt nur Texte, die in data/en.json noch fehlen. Was schon übersetzt ist, wird nicht neu übersetzt.
// - Von Hand korrigierte Einträge ("en" weicht von "deepl" ab) werden nie überschrieben.
// - Nicht mehr benutzte Einträge werden entfernt, außer sie wurden von Hand korrigiert (dann nur Hinweis).
// - Das Glossar (data/glossary.js) geht bei jedem Lauf mit, damit Fachbegriffe immer gleich übersetzt werden.
// Wird nur auf dem eigenen Rechner ausgeführt, nie im Browser und nicht auf GitHub.
'use strict';

const fs = require('fs');
const path = require('path');
const I = require('./i18n.js');

// Schlüssel erst lesen, wenn wirklich übersetzt werden muss
let HOST, HEADERS;
function useKey(todo) {
  const envFile = path.join(I.root, '.env');
  const key = (process.env.DEEPL_API_KEY || '') ||
    ((fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '').match(/^DEEPL_API_KEY=(.+)$/m) || [])[1];
  if (!key) {
    console.error('Neue Texte ohne Englisch, aber kein DeepL-Schlüssel: In der Datei .env fehlt die Zeile DEEPL_API_KEY=…\n' +
      'Auf GitHub heißt das: npm run build lokal ausführen und data/en.json mit committen.\n  ' + todo.slice(0, 10).join('\n  '));
    process.exit(1);
  }
  const KEY = key.trim();
  HOST = KEY.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  HEADERS = { 'Authorization': 'DeepL-Auth-Key ' + KEY, 'Content-Type': 'application/json' };
}

// Bei vorübergehenden Fehlern (DeepL überlastet, Zeitüberschreitung) bis zu dreimal neu versuchen
async function api(method, url, body, tries = 3) {
  const res = await fetch(HOST + url, { method, headers: HEADERS, body: body && JSON.stringify(body) }).catch(e => ({ ok: false, status: 0, text: async () => e.message }));
  if ((res.status === 0 || res.status === 429 || res.status >= 500) && tries > 1) {
    console.log('DeepL antwortet nicht (' + res.status + '), neuer Versuch …');
    await new Promise(r => setTimeout(r, (4 - tries) * 5000));
    return api(method, url, body, tries - 1);
  }
  if (!res.ok) throw new Error('DeepL ' + res.status + ': ' + (await res.text()).slice(0, 300));
  return res.status === 204 ? null : res.json();
}

// Platzhalter {name} und {k1} schützen, damit DeepL sie nicht übersetzt
const protect = s => s.replace(/\{(\w+)\}/g, '<x-k translate="no">$1</x-k>');
const unprotect = s => s.replace(/<x-k translate="no">(\w+)<\/x-k>/g, '{$1}');
const escHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Britisch „32 per cent“ → „32%“, Prozent immer ohne Leerzeichen
// Keine langen Striche (– —) im Radar: DeepL setzt sie gern bei Spannen wie 100-400k
const tidy = s => s.replace(/[\u2013\u2014]/g, '-').replace(/(\d)(?:\s|&nbsp;|&#8239;| )?per\s?cent\b/g, '$1%').replace(/(\d)(?:\s|&nbsp;|&#8239;| )%/g, '$1%');
// Alle Markierungen eines Textes (für den Vergleich vorher/nachher)
const marks = s => (s.match(/<\/?t\d+>|\{\w+\}|<br>/g) || []).sort().join(' ');

async function main() {
  const en = I.readEn();
  const { html, plain } = I.collect();
  const wanted = new Map([...html.map(k => [k, 'html']), ...plain.map(k => [k, 'plain'])]);

  // Aufräumen: nicht mehr benutzte Einträge
  let removed = 0;
  for (const k of Object.keys(en)) {
    if (wanted.has(k)) continue;
    if (en[k].en !== en[k].deepl) { console.log('Hinweis: von Hand korrigiert, aber nicht mehr benutzt (bleibt stehen): ' + k); continue; }
    delete en[k];
    removed++;
  }

  const todo = [...wanted.keys()].filter(k => !en[k]);
  if (!todo.length) {
    I.writeEn(en);
    console.log('Übersetzung: nichts Neues' + (removed ? ', ' + removed + ' nicht mehr benutzte Einträge entfernt' : '') + '.');
    return;
  }
  useKey(todo);
  console.log('Übersetzung: ' + todo.length + ' neue Texte, ' + todo.join('').length + ' Zeichen');

  if (todo.length) {
    // Glossar für diesen Lauf anlegen (DeepL-Glossare sind unveränderlich, daher jedes Mal neu und danach löschen)
    const g = I.glossary();
    const entries = new Map();
    const add = obj => { for (const [de, e] of Object.entries(obj)) if (!entries.has(de) && de && e && !/[\t\n]/.test(de + e)) entries.set(de, e); };
    add(g.terms);
    for (const group of ['country', 'city']) add(g.fixed[group]);
    const tsv = [...entries].map(([de, e]) => de + '\t' + e).join('\n');
    const glossary = await api('POST', '/v2/glossaries', { name: 'gruenderinnen-radar', source_lang: 'de', target_lang: 'en', entries: tsv, entries_format: 'tsv' });

    const problems = [];
    try {
      for (let i = 0; i < todo.length; i += 40) {
        const batch = todo.slice(i, i + 40);
        const res = await api('POST', '/v2/translate', {
          text: batch.map(k => { const src = k.split(/(?<=\S)\|(?=\S)/)[0]; return protect(wanted.get(k) === 'plain' ? escHtml(src) : src); }),
          source_lang: 'DE', target_lang: 'EN-GB', tag_handling: 'html', glossary_id: glossary.glossary_id
        });
        res.translations.forEach((t, j) => {
          const k = batch[j];
          let out = tidy(unprotect(t.text));
          if (wanted.get(k) === 'plain') out = I.decode(out);
          if (marks(out) !== marks(k)) { problems.push(k + '\n  → ' + out); return; }
          en[k] = { en: out, deepl: out };
        });
        process.stdout.write('.');
      }
    } finally {
      await api('DELETE', '/v2/glossaries/' + glossary.glossary_id).catch(() => {});
    }
    console.log('');
    if (problems.length) {
      console.log('Nicht übernommen, weil DeepL Markierungen verändert hat (bitte von Hand in data/en.json eintragen):\n- ' + problems.join('\n- '));
    }
  }

  I.writeEn(en);
  const usage = await api('GET', '/v2/usage');
  console.log('data/en.json: ' + Object.keys(en).length + ' Einträge' + (removed ? ', ' + removed + ' entfernt' : '') +
    '. DeepL diesen Monat: ' + usage.character_count + ' von ' + usage.character_limit + ' Zeichen.');
}

main().catch(e => { console.error(e.message); process.exit(1); });
