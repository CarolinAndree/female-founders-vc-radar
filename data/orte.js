// Orte für die Weltkarte auf der Startseite (assets/karte.js).
//
// Neuer Fonds in einer Stadt, die hier steht: erscheint automatisch auf der Karte.
// Neuer Fonds in einer neuen Stadt: Stadt hier eintragen. `npm run check` bricht ab, solange sie fehlt.
// Zwei Städte im Feld „city“ mit „ & “ trennen (z. B. "New York & London"), dann gibt es zwei Punkte.
// Hat ein Eintrag keine Stadt, gilt das Land als Ort, wenn es hier steht (Singapur, Mauritius).
//
// orte:       Stadt: [Längengrad, Breitengrad, Ausschnitt, Seite der Beschriftung]
//             Ausschnitt: eu = Europa, na = Nordamerika, sa = Südamerika, af = Afrika, ap = Asien-Pazifik
//             Seite: r = rechts, l = links, o = oben, u = unten (so wählen, dass sich Nachbarn nicht überdecken)
// ohnePunkt:  ids der Einträge, die bewusst keinen Punkt haben, weil es keinen festen Ort gibt
// ausschnitte: sichtbarer Bereich je Knopf: [Länge von, bis, Höhe von, bis], Höhe nach der Projektion y()
window.KARTE = {
  orte: {
    'Berlin': [13.40, 52.52, 'eu', 'r'],
    'München': [11.58, 48.14, 'eu', 'l'],
    // Essen, Göttingen, Brüssel und Berlin liegen eng beieinander. Essen ist ein Grad nach Osten und Göttingen gut einen halben Grad nach Süden versetzt, damit die Namen lesbar bleiben.
    'Essen': [8.00, 51.46, 'eu', 'u'],
    'Göttingen': [9.93, 50.90, 'eu', 'r'],
    'Wien': [16.37, 48.21, 'eu', 'r'],
    'Kopenhagen': [12.57, 55.68, 'eu', 'l'],
    // Malmö und Kongens Lyngby liegen fast auf Kopenhagen. Beide sind etwa ein Grad versetzt, damit die Punkte sich nicht verdecken.
    'Malmö': [13.95, 55.45, 'eu', 'r'],
    'Kongens Lyngby': [12.50, 56.60, 'eu', 'o'],
    'Stockholm': [18.07, 59.33, 'eu', 'r'],
    'Helsinki': [24.94, 60.17, 'eu', 'r'],
    'Reykjavík': [-21.94, 64.15, 'eu', 'r'],
    'London': [-0.13, 51.51, 'eu', 'l'],
    'Amsterdam': [4.90, 52.37, 'eu', 'o'],
    'Brüssel': [4.35, 50.85, 'eu', 'u'],
    'Paris': [2.35, 48.86, 'eu', 'l'],
    'Barcelona': [2.17, 41.39, 'eu', 'r'],
    'Lissabon': [-9.14, 38.72, 'eu', 'l'],
    'New York': [-74.01, 40.71, 'na', 'r'],
    'Toronto': [-79.38, 43.65, 'na', 'o'],
    'Houston': [-95.37, 29.76, 'na', 'r'],
    'San Francisco': [-122.42, 37.77, 'na', 'l'],
    'Los Angeles': [-118.24, 34.05, 'na', 'l'],
    'São Paulo': [-46.63, -23.55, 'sa', 'r'],
    'Nairobi': [36.82, -1.29, 'af', 'r'],
    'Mauritius': [57.55, -20.35, 'af', 'l'],
    'Singapur': [103.82, 1.35, 'ap', 'r'],
    'Melbourne': [144.96, -37.81, 'ap', 'r']
  },
  ohnePunkt: ['joanna-invests', 'exist-women', 'women-techeu', 'cartier-wi', 'xfactor', 'chloe-capital',
    'rethink-impact', 'gingerbread', 'aliavia', 'janngo', 'madica'],
  ausschnitte: {
    welt: [-168, 180, -58, 92],
    eu: [-27, 34, 37, 80],
    na: [-130, -62, 24, 60],
    sa: [-100, -18, -58, 14],
    af: [-22, 64, -40, 40],
    ap: [88, 164, -50, 32]
  },
  // Miller-Projektion: Breitengrad → Höhe auf der Karte (gleiches Raster wie assets/welt.js)
  y: breite => 1.25 * Math.asinh(Math.tan(breite * Math.PI / 180 * 0.8)) * 180 / Math.PI,
  // Alle Orte eines Eintrags, auch unbekannte
  orteVon: d => (d.city || d.country).split(' & ')
};
