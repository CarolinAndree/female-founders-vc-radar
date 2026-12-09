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
const I = require('./i18n.js');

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
const ex = loadData('data/experts.js');
const experts = ex.EXPERT_DATA;
const T = RV.T;

// Adresse einer Seite je Sprache: index.html ist „/“ bzw. „/en/“
const url = (file, lang) => {
  const name = lang === 'en' ? I.enName(file) : file;
  return SITE + (lang === 'en' ? 'en/' : '') + (name === 'index.html' ? '' : name);
};
const alt = file => ['de', 'en'].map(l => '<link rel="alternate" hreflang="' + l + '" href="' + url(file, l) + '">').join('') +
  '<link rel="alternate" hreflang="x-default" href="' + url(file, 'de') + '">';

// „Der Radar in Zahlen“ auf der Startseite: drei große Zahlen, darunter eine schmale Zeile mit weiteren Filtern.
// Jede Zahl ist ein Filter (assets/app.js, Aktion „stat“ bzw. „setRegion“) und muss genau das ergeben, was der Filter anzeigt.
// Die Sätze enthalten bewusst keine Zahlen, damit sie nach jedem Neuzählen stimmen.
function stats() {
  const n = f => vcs.filter(f).length;
  const big = [
    ['all', T('Insgesamt'), vcs.length, T('Fonds, Angel-Netzwerke und Programme im Radar, jeder Eintrag öffentlich belegt.'), T('Alle anzeigen')],
    ['exclusive', T('Davon'), n(d => d.focus === 'Nur Gründerinnen'), T('investieren nur, wenn mindestens eine Frau im Gründungsteam ist.'), T('Anzeigen')],
    ['quota', T('Davon'), n(d => d.focus === 'Gründerinnen-Quote'), T('haben eine öffentlich belegte Gründerinnen-Quote von mindestens 30 %.'), T('Anzeigen')]
  ];
  const more = [
    ['stat', 'preseed', T('Ab Pre-Seed'), n(d => d.stages.includes('Pre-Seed'))],
    ['stat', 'email', T('Mit E-Mail-Kontakt'), n(d => d.email)]
  ];
  const regions = [['Deutschland', T('Deutschland')], ['Europa', T('Europa (ohne DE)')], ['Nordamerika', T('Nordamerika')],
    ['Afrika', T('Afrika')], ['Asien-Pazifik', T('Asien-Pazifik')], ['Weltweit', T('Weltweit')]]
    .map(([r, label]) => ['setRegion', r, label, n(d => d.region === r)]).filter(x => x[3] > 0);
  const chips = list => list.map(([action, arg, label, c]) =>
    '<button type="button" class="stats-chip" data-action="' + action + '" data-arg="' + arg + '">' + RV.esc(label) + ' <span class="font-mono">' + c + '</span></button>').join(' ');
  return '<div class="stats">' + big.map(([k, pre, num, text, go]) =>
    '<button type="button" class="stat" data-action="stat" data-arg="' + k + '"><span class="label stat-pre">' + RV.esc(pre) + '</span><span class="stat-num">' + num + '</span>' +
    '<span class="stat-text">' + RV.esc(text) + '</span><span class="stat-go">' + RV.esc(go) + ' <span aria-hidden="true">→</span></span></button>').join('') + '</div>' +
    '<div class="stats-more"><p><span class="label">' + RV.esc(T('Außerdem')) + '</span> ' + chips(more) + '</p>' +
    '<p><span class="label">' + RV.esc(T('Nach Region')) + '</span> ' + chips(regions) + '</p></div>';
}

// Inhalte der prerender-Bereiche, in der gerade eingestellten Sprache (RV.setLang)
function parts(file, lang) {
  // Stand und Anzahl im Footer aller drei Seiten
  const stand = RV.esc(RV.updatedText(vc.LAST_UPDATED)) + '<br>' + RV.esc(T('{n} Fonds & Programme', { n: vcs.length }));
  if (file === 'index.html') return {
    alt: alt(file),
    jsonld: jsonLd({
      '@type': 'Dataset',
      name: 'Female Founders VC Radar',
      alternateName: 'Gründerinnen-Radar',
      description: T('Kuratierte Liste von VC-Fonds, Angel-Netzwerken und Programmen, die in Gründerinnen investieren: nur mit mindestens einer Gründerin im Team oder mit öffentlich belegter Gründerinnen-Quote von mindestens 30 %. Mit Region, Phase, Kriterium und Kontaktweg, jeder Eintrag öffentlich belegt.'),
      url: url(file, lang),
      inLanguage: lang,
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
    stats: stats(),
    stand
  };
  if (file === 'expertinnen.html') return {
    alt: alt(file),
    updated: RV.esc(RV.updatedText(ex.EXPERTS_UPDATED)),
    total: String(experts.length),
    label: RV.esc(RV.expertCount(experts.length, experts.length)),
    rows: experts.map(e => RV.expertRow(e, false)).join(''),
    stand
  };
  return {
    alt: alt(file),
    jsonld: jsonLd(PERSON),
    updated: RV.esc(RV.updatedText(vc.LAST_UPDATED)),
    stand
  };
}

// ───────── Deutsch ─────────
RV.setLang('de', {});
for (const file of I.PAGES) page(file, parts(file, 'de'));

// ───────── Englisch unter /en/ ─────────
// Ausgangspunkt ist die fertige deutsche Seite. Texte kommen aus data/en.json und data/glossary.js.
// Impressum und Datenschutz gibt es nur auf Deutsch, die englischen Seiten verlinken dorthin.
const dict = I.dict();
fs.mkdirSync(path.join(root, 'en'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets/i18n.en.js'),
  '// Erzeugt von scripts/prerender.js aus data/en.json und data/glossary.js. Nicht von Hand bearbeiten.\n' +
  'window.I18N = ' + JSON.stringify({ lang: 'en', dict }) + ';\n');
RV.setLang('en', dict);
for (const file of I.PAGES) {
  let html = I.translateHtml(fs.readFileSync(path.join(root, file), 'utf8'), dict);
  html = html
    .replace('<html lang="de">', '<html lang="en">')
    .replace('<meta property="og:locale" content="de_DE">', '<meta property="og:locale" content="en_GB">')
    .replace('<meta property="og:site_name" content="Gründerinnen-Radar">', '<meta property="og:site_name" content="Female Founders VC Radar">')
    .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*"/g, (m, a) => a + url(file, 'en') + '"')
    // Dateien liegen eine Ebene höher
    .replace(/(src|href)="(assets\/|data\/|favicon)/g, '$1="/$2')
    // Links auf englische Seiten mit eigenem Dateinamen (ueber.html → about.html, expertinnen.html → experts.html)
    .replace(/href="([\w-]+\.html)(#[^"]*)?"/g, (m, f, h) => (I.PAGES.includes(f) ? 'href="' + I.enName(f) + (h || '') + '"' : m))
    // Startseite der englischen Fassung
    .replace(/href="\/(#[^"]*)?"/g, (m, h) => 'href="/en/' + (h || '') + '"')
    // Impressum und Datenschutz: deutsche Seiten, so gekennzeichnet
    .replace(/(<a [^>]*href=")((?:impressum|datenschutz)\.html)("[^>]*)>([\s\S]*?)<\/a>/g, '$1/$2$3 hreflang="de">$4 (German)</a>')
    // Sprachumschalter zeigt auf die deutsche Seite
    .replace(/<a [^>]*data-lang[^>]*>EN<\/a>/, '<a href="/' + (file === 'index.html' ? '' : file) + '" class="btn" lang="de" hreflang="de" translate="no" data-lang aria-label="Deutsche Fassung">DE</a>')
    // Wörterbuch vor render.js laden
    .replace(/(\s*)<script src="\/assets\/render\.js/, '$1<script src="/assets/i18n.en.js?v="></script>$1<script src="/assets/render.js');
  for (const [name, content] of Object.entries(parts(file, 'en'))) html = fill(html, name, content);
  fs.writeFileSync(path.join(root, 'en', I.enName(file)), html);
  console.log('vorgerendert: en/' + I.enName(file));
}
RV.setLang('de', {});

// Sitemap: Änderungsdatum aller Seiten = jüngstes Stand-Datum (Fonds oder Expertinnen).
// Alle Seiten zeigen den Stand im Footer, ändern sich also mit. So muss nur LAST_UPDATED gepflegt werden.
const lastmod = [vc.LAST_UPDATED, ex.EXPERTS_UPDATED].sort().pop();
const sitemapFile = path.join(root, 'sitemap.xml');
fs.writeFileSync(sitemapFile, fs.readFileSync(sitemapFile, 'utf8').replace(/<lastmod>[^<]*<\/lastmod>/g, '<lastmod>' + lastmod + '</lastmod>'));
console.log('Sitemap-Datum: ' + lastmod);

// Anzahl im GitHub-Badge der README aus den Daten
const readmeFile = path.join(root, 'README.md');
fs.writeFileSync(readmeFile, fs.readFileSync(readmeFile, 'utf8').replace(/(badge\/Fonds_%26_Programme-)\d+/, '$1' + vcs.length));
console.log('README-Badge: ' + vcs.length);

// Versionsnummer ?v= = Fingerabdruck des Dateiinhalts: ändert sich nur, wenn sich die Datei ändert.
// So laden Browser nach einer Änderung die neue Fassung statt einer zwischengespeicherten.
// Muss nach dem CSS-Build laufen (siehe package.json), damit app.css schon fertig ist.
const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 10);
for (const file of ['index.html', 'expertinnen.html', 'ueber.html', 'impressum.html', 'datenschutz.html', '404.html', ...I.PAGES.map(f => 'en/' + I.enName(f))]) {
  const p = path.join(root, file);
  const html = fs.readFileSync(p, 'utf8');
  const next = html.replace(/="([\w./-]+)\?v=[\w]*"/g, (m, asset) => '="' + asset + '?v=' + hashOf(asset.replace(/^\//, '')) + '"');
  if (next !== html) fs.writeFileSync(p, next);
}
console.log('Versionsnummern gesetzt');
