<div align="center">

# Female Founders VC Radar

**VC-Fonds, Angel-Netzwerke und Programme, die in Gründerinnen investieren: Deutschland, Europa & weltweit.**

[Live ansehen](https://gruenderinnen-radar.de/)

![Fonds](https://img.shields.io/badge/Fonds_%26_Programme-54-111111)
![Cookies](https://img.shields.io/badge/Cookies-keine-111111)
![Tracking](https://img.shields.io/badge/Tracking-keins-111111)
![Lizenz](https://img.shields.io/badge/Lizenz-MIT-e2231a)

</div>

---

## Warum?

Laut [EY Startup-Barometer](https://www.ey.com/de_de/newsroom/2026/03/ey-startup-barometer-2026-gruenderinnen-und-gruender) flossen 2025 in Deutschland rund **94 %** des Wagniskapitals an rein männliche Gründungsteams. Rein weibliche Teams erhielten etwa **1 %**, also 53 Mio. € von insgesamt 7,8 Mrd. €. Damit liegt Deutschland sogar unter dem europäischen Schnitt: Europaweit gingen 2024 laut [EU-Kommission](https://op.europa.eu/en/publication-detail/-/publication/44c1e585-272f-11f1-a7dd-01aa75ed71a1) immerhin **2,5 %** an rein weibliche Teams.

Es gibt Investor:innen, die das ändern wollen, aber sie sind schwer zu finden. Der Radar sammelt sie an einem Ort: mit Website, Phase, Region, Investment-Kriterium und Ansprechpartner:innen.

## Funktionen

| | |
|---|---|
| **Region** | Mit einem Klick durchschalten: Deutschland → Europa → Rest der Welt |
| **Filter & Suche** | Land, Phase (Pre-Seed bis Growth), Fokus, Art (VC-Fonds, Angel-Netzwerk, Programm) und Volltextsuche |
| **Nur Gründerinnen** | Ein Klick zeigt nur Fonds, die ausschließlich in Teams mit Gründerin investieren |
| **Kontakt** | Website, öffentliche E-Mail und Ansprechpartner:innen mit LinkedIn-Link |
| **CSV-Export** | Gefilterte Liste für Excel/Numbers herunterladen |
| **Hell & Dunkel** | Folgt der Systemeinstellung, umschaltbar |
| **Englisch** | Ganze Seite auch auf Englisch unter `/en/`, Umschalter DE/EN oben rechts |
| **Mobil** | Auf dem Handy werden die Zeilen zu Karten (gleiches HTML, nur anderes CSS) |

## Kategorien

**Fokus** (wie stark auf Gründerinnen ausgerichtet):


| Fokus | Bedeutung |
|---|---|
| **Nur Gründerinnen** | investiert nur, wenn mindestens eine Frau zum Gründungsteam gehört |
| **Gründerinnen-Quote** | mindestens 30 % der Unternehmen im Portfolio haben eine Gründerin, öffentlich belegt |

30 % gilt als kritische Masse. Fonds, die nur allgemein „Diversity“ versprechen, ohne eine Quote zu belegen, und Netzwerke, die nicht selbst investieren, werden nicht aufgenommen.

**Art** (welche Form von Unterstützung):

| Art | Bedeutung |
|---|---|
| **VC-Fonds** | investiert Eigenkapital aus einem Fonds |
| **Angel-Netzwerk** | Business Angels, die einzeln oder gemeinsam investieren |
| **Programm** | Accelerator, Förderprogramm oder Grant, meist ohne Beteiligung |

## Datenschutz by Design

- **Keine Cookies**, kein Local Storage. Die Seite speichert nichts im Browser.
- **Kein Tracking**, keine Analyse-Tools.
- **Keine fremden Server:** Schriften (DM Sans, JetBrains Mono) und CSS liegen im Repo, Icons sind Schriftzeichen. Kein Google Fonts, kein CDN.
- **Strenge Content Security Policy:** Der Browser darf nur Dateien von der eigenen Seite laden und kein eingebettetes JavaScript ausführen.
- **Kein Referrer:** Klicks auf externe Links verraten nicht, von welcher Seite man kommt.
- E-Mails stehen nur drin, wenn sie öffentlich auf der Website des Fonds stehen. Ohne verifiziertes LinkedIn-Profil öffnet der Link eine LinkedIn-Suche.

## Schnellstart

Als lokaler Server starten (die Links zeigen auf `/`, deshalb nicht per Doppelklick öffnen):

```bash
python3 -m http.server 3344
```

→ http://localhost:3344

## Daten pflegen

Alle Einträge stehen in [`data/vcs.js`](data/vcs.js). Neuen Eintrag anlegen: vorhandenen Block kopieren und anpassen. Danach `npm run build` ausführen (siehe [Entwicklung](#entwicklung)).

Regeln für Einträge:

- **Es zählt, wer gründet, nicht das Thema:** Aufgenommen wird nur, wer ausschließlich in Teams mit Gründerin investiert oder eine Gründerinnen-Quote von mindestens 30 % öffentlich belegt. Fonds, die nur in Frauen-Themen investieren (z. B. Women's Health), und Netzwerke, die nicht selbst investieren, werden nicht aufgenommen.
- **Nur aktive Investor:innen:** Aufgenommen werden nur Fonds und Programme mit einer belegten Neuinvestition oder offenen Ausschreibung in den letzten 18 Monaten. Wer nur noch das bestehende Portfolio betreut oder ein Programm eingestellt hat, wird entfernt.
- **Quelle angeben:** Die Angaben müssen öffentlich überprüfbar sein (Website des Fonds, Pressemitteilung, Fachpresse).
- **E-Mail** nur, wenn sie öffentlich auf der Website des Fonds steht.
- **LinkedIn-Profil** nur, wenn es eindeutig zur Person gehört, sonst weglassen, die Seite erzeugt dann eine Suche.
- **Fokus:** `Nur Gründerinnen` · `Gründerinnen-Quote`
- **Region:** `Deutschland` · `Europa` · `Nordamerika` · `Südamerika` · `Asien-Pazifik` · `Afrika` · `Weltweit`
- **Art:** `VC-Fonds` · `Angel-Netzwerk` · `Programm`
- **Branchen:** nur aus der festen Liste `SECTORS` oben in `data/vcs.js`, wichtigste zuerst.
- **Neue feste Werte** (Branche, Land, Stadt, Rolle) brauchen eine englische Entsprechung in [`data/glossary.js`](data/glossary.js). `npm run check` meldet, was fehlt.
- **Weltkarte:** Ein Fonds in einer Stadt, die schon auf der Karte ist, erscheint dort automatisch. Eine neue Stadt braucht Koordinaten in [`data/orte.js`](data/orte.js). Hat ein Fonds keinen festen Ort (z. B. „USA“ oder „Weltweit“), kommt seine `id` dort in die Liste `ohnePunkt`. `npm run check` bricht ab, solange ein Fonds weder auf der Karte noch in dieser Liste steht.

Geplant: **Aktivität pro Eintrag belegen.** Die 18-Monate-Regel ist bisher nicht in den Daten festgehalten. Vorgesehen sind zwei neue Felder je Eintrag: Datum des letzten Belegs (Neuinvestition oder offene Ausschreibung) und der Link dazu. `npm run check` soll dann warnen, sobald ein Beleg älter als 18 Monate ist, damit der Eintrag geprüft und gegebenenfalls entfernt wird. Dafür müssen alle Einträge einmal nachrecherchiert werden.

## Englische Fassung

Unter [`/en/`](https://gruenderinnen-radar.de/en/) gibt es Startseite, Expertinnen und Über auf Englisch (britisch). Impressum und Datenschutz gibt es nur auf Deutsch.

- **Deutsch ist die Quelle.** Texte werden nur auf Deutsch gepflegt, in den HTML-Seiten, in `data/` und in `T('…')` im JavaScript.
- **Übersetzen geht automatisch:** `npm run build` schickt zuerst neue oder geänderte deutsche Texte an DeepL und speichert das Ergebnis in [`data/en.json`](data/en.json). Gibt es nichts Neues, wird DeepL gar nicht angefragt. Nur wenn etwas zu übersetzen ist, muss in der Datei `.env` die Zeile `DEEPL_API_KEY=…` stehen. Die Datei kommt nie ins Repo. DeepL wird nur dabei aufgerufen, nie von der Website. Einzeln geht es mit `npm run translate`.
- **Von Hand verbessern:** In `data/en.json` den Wert `"en"` ändern. Weicht er von `"deepl"` ab, wird er nie wieder überschrieben.
- **Feste Begriffe** (Kategorien, Branchen, Länder, Städte) kommen aus [`data/glossary.js`](data/glossary.js), nicht von DeepL. Die übrigen Fachbegriffe im Glossar bekommt DeepL bei jedem Lauf mit.
- `npm run check` bricht ab, wenn ein deutscher Text noch keine Übersetzung hat. Lokal passiert das nicht, weil vorher übersetzt wird. Es greift auf GitHub, wo es keinen DeepL-Schlüssel gibt: Dort fällt auf, wenn `data/en.json` nicht mit committet wurde.

## Expertinnen

Anwältinnen, Notarinnen und Beraterinnen für Gründung, Finanzierung und Exit haben eine eigene Seite (`expertinnen.html`) und stehen in [`data/experts.js`](data/experts.js). **Einzelpersonen werden nur mit ihrer ausdrücklichen Einwilligung aufgenommen**, das Datum steht im Feld `consent`. Die Kanzlei wird erst eingetragen, wenn die Person sie bestätigt hat.

## Projektstruktur

```
├── index.html          Kapital-Radar (Fonds, Angels, Programme)
├── expertinnen.html    Expertinnen (Recht, Notariat, Exit)
├── ueber.html          Über den Radar (Warum, Kategorien, Methode, Kontakt)
├── impressum.html      Impressum
├── datenschutz.html    Datenschutzerklärung
├── 404.html            Seite für unbekannte Adressen (zeigt GitHub Pages automatisch)
├── robots.txt          Hinweis für Suchmaschinen
├── sitemap.xml         Seitenliste für Google & Bing (Datum setzt der Build aus LAST_UPDATED)
├── data/vcs.js         Alle Fonds & Programme (hier pflegen)
├── data/orte.js        Koordinaten für die Weltkarte und Einträge ohne festen Ort
├── data/experts.js     Expertinnen (nur mit Einwilligung)
├── data/glossary.js    Glossar Deutsch → Englisch (feste Begriffe, für die englische Fassung)
├── data/en.json        Englische Übersetzungen (erzeugt von npm run build, von Hand verbesserbar)
├── en/                 Englische Seiten, Über heißt dort about.html, Expertinnen experts.html (erzeugt von npm run build, nicht von Hand bearbeiten)
├── assets/
│   ├── render.js       Zeichnet Einträge aus den Daten (Browser und Build)
│   ├── common.js       Seiten-Helfer (Filter-Chips, Sortierung, Kopieren, Hell/Dunkel, roter Lese-Fortschritt, Einblenden beim Scrollen)
│   ├── app.js          Logik Kapital-Radar (Filter, Suche, Sortierung, Export)
│   ├── karte.js        Startseite: Namensband und Weltkarte
│   ├── welt.js         Landpunkte der Weltkarte (Natural Earth, gemeinfrei)
│   ├── expertinnen.js  Logik Expertinnen-Seite
│   ├── theme.js        Hell/Dunkel nach Systemeinstellung
│   ├── ueber.js        Über-Seite: große Nummer bei „Warum“
│   ├── app.css         Gebautes CSS (Tailwind)
│   ├── fonts/          DM Sans, JetBrains Mono
│   └── img/            Porträt, Vorschaubilder für Links (og.png, og-en.png)
├── scripts/check.js    Prüft die Daten vor dem Build
├── scripts/translate.js  Übersetzt neue Texte mit DeepL (läuft in npm run build)
├── scripts/i18n.js     Bausteine für die englische Fassung
├── scripts/prerender.js  Schreibt Einträge ins HTML, setzt Versionsnummern
└── src/input.css       Quelle für assets/app.css
```

## Entwicklung

Nach **jeder Änderung an Daten, JavaScript oder CSS** neu bauen (Node.js nötig):

```bash
npm install
npm run build
```

`npm run build` macht fünf Dinge:

1. **Neue Texte übersetzen** (`scripts/translate.js`, siehe [Englische Fassung](#englische-fassung)). Ohne neue Texte passiert hier nichts.
2. **Daten prüfen** (`scripts/check.js`, auch einzeln mit `npm run check`): eindeutige IDs, gültige https-Links und E-Mails, keine doppelten Fonds, Pflichtfelder, erlaubte Werte, jeder Fonds auf der Weltkarte oder bewusst ohne Punkt, keine langen Gedankenstriche, keine Dealroom-Links. Bei einem Fehler bricht der Build ab und nennt den Eintrag. Außerdem warnt die Prüfung (ohne abzubrechen), wenn `index.html` komprimiert größer als 60 KB wird.
3. **CSS bauen** (Tailwind) nach `assets/app.css`.
4. **Vorrendern** (`scripts/prerender.js`): schreibt alle Einträge als fertiges HTML in `index.html` und `expertinnen.html`, zählt die Kennzahlen für „Der Radar in Zahlen“ auf der Startseite (jede Zahl ist zugleich ein Filter), die Namen für das Namensband und das Stand-Datum in alle drei Hauptseiten (auch in den Footer), dazu die strukturierten Daten für Suchmaschinen (JSON-LD, nur Fonds, keine Expertinnen) in `index.html` und `ueber.html` das Änderungsdatum in `sitemap.xml` und die Anzahl im Badge oben in dieser README, jeweils zwischen die Markierungen `<!-- prerender:… -->`. So sehen Suchmaschinen, KI-Crawler und Link-Vorschauen die Liste auch ohne JavaScript. Den Bereich zwischen den Markierungen nicht von Hand bearbeiten.
5. **Versionsnummern setzen**: Jede eingebundene Datei bekommt `?v=` mit einem Fingerabdruck ihres Inhalts. Ändert sich eine Datei, ändert sich die Nummer, und Browser laden die neue Fassung statt einer zwischengespeicherten. Nichts von Hand ändern.

Browser und Build nutzen dieselben Bausteine aus `assets/render.js`. Im Browser übernimmt danach JavaScript (Filter, Suche, Sortierung, Aufklappen, Export).

Bei jedem Pull Request läuft auf GitHub dieselbe Prüfung samt Build (`.github/workflows/pruefung.yml`). Sie schlägt auch fehl, wenn nach dem Build Dateien anders aussehen, also `npm run build` vergessen wurde. Gemergt wird trotzdem nur von Hand.

## Veröffentlichen

Die Seite ist komplett statisch und läuft auf jedem Webspace, z. B. GitHub Pages, Netlify oder einem deutschen Hoster.
Impressum und Datenschutzerklärung sind für GitHub Pages ausgefüllt. Bei einem Wechsel des Hosting-Anbieters den Abschnitt „Hosting“ in `datenschutz.html` anpassen.

## Haftungsausschluss

Kuratiert aus öffentlich zugänglichen Quellen, ohne Gewähr. Kriterien, Ticketgrößen und Kontaktwege ändern sich. Bitte vor dem Pitch auf der Website des Fonds prüfen. Keine Anlage- oder Finanzierungsberatung.

## Lizenz

Code und Daten: [MIT](LICENSE) © 2026 SmoochyPod UG (haftungsbeschränkt)

Ausgenommen sind die Angaben zu den Expertinnen.

Mitgelieferte Drittanbieter-Dateien behalten ihre eigenen Lizenzen:
[DM Sans](https://fonts.google.com/specimen/DM+Sans/license) und [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt) (SIL Open Font License 1.1) ·
[Tailwind CSS](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) (MIT)

---

<div align="center">

Zusammengestellt von **Carolin Andree** · [LinkedIn](https://www.linkedin.com/in/carolinandree/)

</div>
