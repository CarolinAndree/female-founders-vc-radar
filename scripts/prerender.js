// Schreibt die Einträge vorab als fertiges HTML in index.html und expertinnen.html,
// dazu das Stand-Datum in ueber.html und im Footer und die strukturierten Daten (JSON-LD). Setzt außerdem in allen Seiten die Versionsnummer ?v= der Dateien.
// So sehen auch Suchmaschinen, KI-Crawler und Link-Vorschauen die Liste, ohne JavaScript.
// Im Browser übernimmt danach assets/app.js bzw. assets/expertinnen.js (Filter, Suche, Aufklappen).
// Nutzt nur Node selbst und dieselben Bausteine wie der Browser (assets/render.js).
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RV = require('../assets/render.js');

const root = path.join(__dirname, '..');

// Datendatei so laden, wie der Browser sie lädt (sie setzt window.…)
function loadData(file) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}

// Ersetzt den Inhalt zwischen <!-- prerender:NAME --> und <!-- /prerender:NAME -->
function fill(html, name, content) {
  const re = new RegExp('(<!-- prerender:' + name + ' -->)[\\s\\S]*?(<!-- /prerender:' + name + ' -->)');
  if (!re.test(html)) throw new Error('Markierung „prerender:' + name + '“ fehlt');
  return html.replace(re, (m, open, close) => open + content + close);
}

function page(file, parts) {
  const p = path.join(root, file);
  let html = fs.readFileSync(p, 'utf8');
  for (const [name, content] of Object.entries(parts)) html = fill(html, name, content);
  fs.writeFileSync(p, html);
  console.log('vorgerendert: ' + file);
}

// Strukturierte Daten (JSON-LD) für Suchmaschinen: wird nur gelesen, nie ausgeführt, daher ohne CSP-Ausnahme.
// Enthält nur die Fonds, bewusst keine Angaben zu den Expertinnen.
const SITE = 'https://gruenderinnen-radar.de/';
const PERSON = {
  '@type': 'Person',
  '@id': SITE + 'ueber.html#von',
  name: 'Carolin Andree',
  url: SITE + 'ueber.html',
  sameAs: ['https://www.linkedin.com/in/carolinandree/', 'https://github.com/CarolinAndree']
};
// "<" maskieren, damit nichts im Text das <script>-Element vorzeitig schließen kann
const jsonLd = obj => '<script type="application/ld+json">' +
  JSON.stringify({ '@context': 'https://schema.org', ...obj }).replace(/</g, '\\u003c') + '</script>';

const vc = loadData('data/vcs.js');
const vcs = RV.byName(vc.VC_DATA);
// Stand und Anzahl im Footer aller drei Seiten
const stand = RV.esc(RV.updatedText(vc.LAST_UPDATED)) + '<br>' + vcs.length + ' Fonds &amp; Programme';
page('index.html', {
  jsonld: jsonLd({
    '@type': 'Dataset',
    name: 'Female Founders VC Radar',
    alternateName: 'Gründerinnen-Radar',
    description: 'Kuratierte Liste von VC-Fonds, Angel-Netzwerken und Programmen, die in Gründerinnen investieren: ' +
      'nur mit mindestens einer Gründerin im Team oder mit öffentlich belegter Gründerinnen-Quote von mindestens 30 %. ' +
      'Mit Region, Phase, Kriterium und Kontaktweg, jeder Eintrag öffentlich belegt.',
    url: SITE,
    inLanguage: 'de',
    isAccessibleForFree: true,
    license: 'https://github.com/CarolinAndree/female-founders-vc-radar/blob/main/LICENSE',
    dateModified: vc.LAST_UPDATED,
    creator: PERSON,
    publisher: { '@type': 'Organization', name: 'SmoochyPod UG (haftungsbeschränkt)' },
    about: {
      '@type': 'ItemList',
      numberOfItems: vcs.length,
      itemListElement: vcs.map((d, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: { '@type': 'Organization', name: d.name, url: d.website }
      }))
    }
  }),
  updated: RV.esc(RV.updatedText(vc.LAST_UPDATED)),
  total: String(vcs.length),
  label: RV.esc(RV.vcCount(vcs.length, vcs.length)),
  rows: vcs.map(d => RV.vcRow(d, false)).join(''),
  cards: vcs.map(d => RV.vcCard(d, false)).join(''),
  stand
});

const ex = loadData('data/experts.js');
const experts = ex.EXPERT_DATA;
page('expertinnen.html', {
  updated: RV.esc(RV.updatedText(ex.EXPERTS_UPDATED)),
  total: String(experts.length),
  label: RV.esc(RV.expertCount(experts.length, experts.length)),
  rows: experts.map(e => RV.expertRow(e, false)).join(''),
  cards: experts.map(e => RV.expertCard(e, false)).join(''),
  stand
});

page('ueber.html', {
  jsonld: jsonLd(PERSON),
  updated: RV.esc(RV.updatedText(vc.LAST_UPDATED)),
  date: RV.esc(new Date(vc.LAST_UPDATED).toLocaleDateString('de-DE')),
  stand
});

// Versionsnummer ?v= = Fingerabdruck des Dateiinhalts: ändert sich nur, wenn sich die Datei ändert.
// So laden Browser nach einer Änderung die neue Fassung statt einer zwischengespeicherten.
// Muss nach dem CSS-Build laufen (siehe package.json), damit app.css schon fertig ist.
const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 10);
for (const file of ['index.html', 'expertinnen.html', 'ueber.html', 'impressum.html', 'datenschutz.html']) {
  const p = path.join(root, file);
  const html = fs.readFileSync(p, 'utf8');
  const next = html.replace(/="([\w./-]+)\?v=[\w]*"/g, (m, asset) => '="' + asset + '?v=' + hashOf(asset) + '"');
  if (next !== html) fs.writeFileSync(p, next);
}
console.log('Versionsnummern gesetzt');
