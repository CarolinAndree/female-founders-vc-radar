# Mitmachen

Danke, dass du den Radar besser machen willst! Vorschläge kannst du auf zwei Wegen einreichen:
per Nachricht an Carolin Andree auf [LinkedIn](https://www.linkedin.com/in/carolinandree/) oder als Pull Request hier auf GitHub.
Jeder Vorschlag wird von Hand geprüft, bevor er aufgenommen wird.

## Wer aufgenommen wird

Es zählt, wer gründet, nicht das Thema.

- **Der Fonds investiert selbst.** Netzwerke ohne eigene Investments und reine Themenfonds
  (z. B. FemTech) nehmen wir nicht auf.
- **Nur Gründerinnen:** investiert nur, wenn mindestens eine Frau im Gründungsteam ist.
  Gemischte Teams zählen. Das Kriterium muss öffentlich nachlesbar sein.
- **Gründerinnen-Quote:** mindestens 30 % der Portfolio-Firmen haben mindestens eine Gründerin.
  Gezählt wird das Portfolio so, wie der Fonds es auf seiner Website zeigt. Unklare Fälle
  zählen als „nein“, die Angabe lautet also „mindestens X von Y, Stand Monat Jahr“.
- **Aktiv:** belegte Neuinvestition oder offene Ausschreibung in den letzten 18 Monaten.
- **Gründerinnen sind belegt:** Jede gezählte Gründerin wird öffentlich als Frau benannt
  (z. B. als „Gründerin“ oder mit „sie“ auf der Firmenseite oder in der Presse),
  nicht nur aus Vorname oder Foto erschlossen.

## Quellen

- Nur öffentlich zugängliche Quellen: Website des Fonds, Pressemitteilungen, Presseartikel.
- Kommerzielle Datenbanken gelten nicht als Beleg.
- E-Mail-Adressen nur, wenn sie auf der Website des Fonds stehen.
- LinkedIn-Profile nur, wenn sicher ist, dass es die richtige Person ist.

## So trägst du einen Fonds ein

1. Repository forken.
2. Eintrag in `data/vcs.js` in der passenden Region ergänzen. Welche Felder es gibt,
   steht oben in der Datei.
3. `npm install` und `npm run build` ausführen. Der Build prüft die Daten zuerst und nennt
   fehlende Felder, ungültige Links oder Dubletten.
4. Pull Request öffnen und die Checkliste mit den Belegen ausfüllen.

Bitte nichts zwischen den Markierungen `<!-- prerender:… -->` von Hand ändern,
das erledigt der Build.

## Expertinnen

Vorschläge für Expertinnen bitte nur per Nachricht an Carolin Andree auf
[LinkedIn](https://www.linkedin.com/in/carolinandree/), nicht als Pull Request.
Es geht um Angaben zu Personen, die wir vorher mit ihnen abstimmen.
