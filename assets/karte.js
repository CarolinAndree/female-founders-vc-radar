// Startseite: Namensband und Weltkarte aus Punkten.
// Orte stehen in data/orte.js, die Landpunkte in assets/welt.js. Keine Speicherung, keine fremden Dateien.
(function () {
  'use strict';

  const { T } = window.RV; // aus render.js
  const { orte: ORTE, ausschnitte: SICHT, y: Y, orteVon } = window.KARTE;
  const daten = window.RV.byName(window.VC_DATA), $ = id => document.getElementById(id);
  const neu = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const verweis = d => { const a = neu('a', '', d.name); a.href = '#' + d.id; return a; };

  // Steht die Adresse schon auf #id, meldet der Browser keine Änderung: dann selbst melden, damit der Eintrag wieder aufgeht
  [$('namen'), $('karteInfo')].forEach(bereich => bereich.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a && a.hash === location.hash) { e.preventDefault(); window.dispatchEvent(new Event('hashchange')); }
  }));

  // ───────── Namensband ─────────
  // Die Namen stehen schon im HTML (scripts/prerender.js). Für die endlose Schleife kommt eine Kopie dazu, unsichtbar für Screenreader und Tastatur.
  if (!ruhig) {
    const kopie = $('namenLauf').firstElementChild.cloneNode(true);
    kopie.setAttribute('aria-hidden', 'true');
    kopie.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
    $('namenLauf').append(kopie);
    $('namen').classList.add('laeuft');
  }
  $('namenStopp').addEventListener('click', e => {
    const steht = $('namen').classList.toggle('steht');
    e.currentTarget.setAttribute('aria-label', steht ? T('Namensband weiterlaufen lassen') : T('Namensband anhalten'));
  });

  // ───────── Weltkarte ─────────
  // Bereiche, die beim Darüberfahren vergrößert werden: [Länge von, bis, Höhe von, bis]
  const ZONE = { eu: [-27, 45, 36, 84], na: [-170, -50, 14, 92], sa: [-92, -30, -58, 14], af: [-20, 62, -40, 36], ap: [62, 180, -52, 84] };

  const gruppen = new Map();
  daten.forEach(d => {
    orteVon(d).filter(o => ORTE[o]).forEach(o => gruppen.set(o, (gruppen.get(o) || []).concat(d)));
  });

  const karte = $('karte'), flaeche = $('karteFlaeche'), leinwand = flaeche.querySelector('canvas'), stift = leinwand.getContext('2d'), info = $('karteInfo');
  let B = 0, H = 0, region = 'welt', fest = false, gesperrt = false, sicht = null, lauft = 0, uhr = 0, zuUhr = 0, offen = null;

  const orte = [...gruppen].sort((a, b) => ORTE[b[0]][1] - ORTE[a[0]][1]).map(([name, fonds]) => {
    const [x, breite, r, seite] = ORTE[name], el = neu('div', 'ort'), punkt = neu('button', 'ort-punkt');
    punkt.type = 'button';
    punkt.setAttribute('aria-expanded', 'false');
    punkt.setAttribute('aria-label', T(name) + ': ' + fonds.map(f => f.name).join(', '));
    if (fonds.length > 1) punkt.append(neu('span', 'ort-zahl', fonds.length));
    const o = { name, fonds, x, y: Y(breite), r, seite, el, punkt, schild: neu('span', 'ort-name', T(name)) };
    el.append(punkt, o.schild); flaeche.append(el);
    punkt.addEventListener('click', e => { e.stopPropagation(); if (region === 'welt') { zeige(r, true); } oeffne(o); });
    punkt.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && region !== 'welt' && !lauft) oeffne(o); });
    punkt.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') schliesseBald(); });
    return o;
  });

  const passend = r => {
    const [x0, x1, y0, y1] = SICHT[r], m = Math.min(B / (x1 - x0), H / (y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, m };
  };
  const weich = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const px = o => [(o.x - sicht.x) * sicht.m + B / 2, (sicht.y - o.y) * sicht.m + H / 2];

  // Punkte im Raster von 4, 2 und 1 Grad: Beim Vergrößern blenden die feineren dazu
  function male() {
    const { x, y, m } = sicht, a2 = weich(4, 5.2, 2 * m), a1 = weich(4, 5.2, m);
    let schritt = 4 + (2 - 4) * a2; schritt += (1 - schritt) * a1;
    const r = 0.3 * schritt * m, tinte = getComputedStyle(flaeche).getPropertyValue('--ink').trim().split(/\s+/).join(',');
    stift.clearRect(0, 0, B, H);
    [[4, 1], [2, a2], [1, a1]].forEach(([s, deckkraft]) => {
      if (!deckkraft) return;
      stift.fillStyle = 'rgba(' + tinte + ',' + 0.36 * deckkraft + ')';
      stift.beginPath();
      window.WELT.zeilen.forEach((zeile, i) => {
        const gy = window.WELT.oben - i, sy = (y - gy) * m + H / 2;
        if (gy % s || sy < -r || sy > H + r) return;
        for (let k = 0; k < zeile.length; k += 2) for (let gx = zeile[k], e = gx + zeile[k + 1]; gx < e; gx++) {
          if (gx % s || (s < 4 && !(gx % (2 * s)) && !(gy % (2 * s)))) continue;
          const sx = (gx - x) * m + B / 2;
          if (sx < -r || sx > B + r) continue;
          stift.moveTo(sx + r, sy); stift.arc(sx, sy, r, 0, 6.2832);
        }
      });
      stift.fill();
    });
    orte.forEach(o => { const [a, b] = px(o); o.el.style.transform = 'translate(' + a + 'px,' + b + 'px)'; });
  }

  // Größe der roten Punkte (mehr Fonds = größer) und Platz der Städtenamen
  function groessen() {
    const nah = region !== 'welt', klein = B < 700;
    flaeche.classList.toggle('nah', nah);
    orte.forEach(o => {
      const n = o.fonds.length, g = nah ? (n > 1 ? (klein ? 14 : 24) + 2 * n : (klein ? 9 : 14)) : (klein ? 5 : 8) * Math.sqrt(n);
      o.punkt.style.width = o.punkt.style.height = g + 'px';
      const s = o.schild.style, ab = g / 2 + 7 + 'px';
      s.left = o.seite === 'r' ? ab : o.seite === 'l' ? 'auto' : '0'; s.right = o.seite === 'l' ? ab : 'auto';
      s.top = o.seite === 'u' ? ab : o.seite === 'o' ? 'auto' : '0'; s.bottom = o.seite === 'o' ? ab : 'auto';
      s.transform = o.seite === 'r' || o.seite === 'l' ? 'translateY(-50%)' : 'translateX(-50%)';
    });
  }

  // Ausschnitt wechseln. bleibt: per Klick gewählt, also nicht zurück, wenn die Maus die Karte verlässt
  function zeige(ziel, bleibt) {
    clearTimeout(uhr); uhr = 0;
    fest = !!bleibt && ziel !== 'welt';
    if (ziel === region) return;
    schliesse();
    region = ziel; groessen();
    document.querySelectorAll('[data-region]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
    const von = sicht, nach = passend(ziel), start = performance.now();
    cancelAnimationFrame(lauft); lauft = 0;
    if (ruhig) { sicht = nach; return male(); }
    const bild = jetzt => {
      const t = Math.min(1, (jetzt - start) / 700), k = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const m = von.m * Math.pow(nach.m / von.m, k), anteil = Math.abs(1 / nach.m - 1 / von.m) < 1e-6 ? k : (1 / m - 1 / von.m) / (1 / nach.m - 1 / von.m);
      sicht = { x: von.x + (nach.x - von.x) * anteil, y: von.y + (nach.y - von.y) * anteil, m };
      if (t === 1) sicht = nach;
      male();
      if (t < 1) lauft = requestAnimationFrame(bild); else { lauft = 0; if (offen) setze(offen); }
    };
    lauft = requestAnimationFrame(bild);
  }

  function setze(o) {
    if (getComputedStyle(info).position !== 'absolute') return;
    const [a, b] = px(o), g = o.punkt.offsetWidth / 2 + 4, h = info.offsetHeight, w = info.offsetWidth;
    const links = a - g - w >= 0 && (o.seite === 'l' || a + g + w > B); // zur Seite des Städtenamens, damit die Nachbarn frei bleiben
    info.style.left = Math.max(0, links ? a - g - w : Math.min(a + g, B - w)) + 'px';
    info.style.top = Math.max(0, Math.min(H - h, b - h / 2)) + 'px';
  }
  function oeffne(o) {
    clearTimeout(zuUhr);
    if (offen === o) return;
    schliesse(); offen = o; o.punkt.setAttribute('aria-expanded', 'true');
    info.replaceChildren(neu('p', 'label', T(o.name) + ' · ' + o.fonds.length));
    o.fonds.forEach(f => { const a = verweis(f); a.append(neu('small', '', T(f.focus))); info.append(a); });
    info.hidden = false; setze(o);
  }
  function schliesse() { clearTimeout(zuUhr); if (offen) offen.punkt.setAttribute('aria-expanded', 'false'); offen = null; info.hidden = true; }
  function schliesseBald() { clearTimeout(zuUhr); zuUhr = setTimeout(schliesse, 250); }
  info.addEventListener('pointerenter', () => clearTimeout(zuUhr));
  info.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') schliesseBald(); });

  const zoneBei = e => {
    const k = flaeche.getBoundingClientRect(), x = (e.clientX - k.left - B / 2) / sicht.m + sicht.x, y = sicht.y - (e.clientY - k.top - H / 2) / sicht.m;
    return Object.keys(ZONE).find(r => x >= ZONE[r][0] && x <= ZONE[r][1] && y >= ZONE[r][2] && y <= ZONE[r][3]);
  };
  let zone = null;
  flaeche.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || region !== 'welt' || gesperrt || lauft) return;
    const z = zoneBei(e);
    if (z === zone && uhr) return;
    zone = z; clearTimeout(uhr); uhr = 0;
    if (z) uhr = setTimeout(() => zeige(z), 220);
  });
  karte.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    gesperrt = false; clearTimeout(uhr); uhr = 0;
    if (!fest) uhr = setTimeout(() => zeige('welt'), 350);
  });
  karte.addEventListener('pointerenter', () => { if (region !== 'welt') { clearTimeout(uhr); uhr = 0; } });
  flaeche.addEventListener('click', e => {
    if (region === 'welt') { const z = zoneBei(e); if (z) zeige(z, true); }
    else if (offen) schliesse();
    else { gesperrt = true; zeige('welt'); }
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (offen) { offen.punkt.focus(); schliesse(); } else if (region !== 'welt') zeige('welt'); });
  document.querySelectorAll('[data-region]').forEach(b => b.addEventListener('click', () => zeige(b.dataset.region, true)));

  new ResizeObserver(() => {
    B = flaeche.clientWidth; H = flaeche.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    leinwand.width = B * d; leinwand.height = H * d; stift.setTransform(d, 0, 0, d, 0, 0);
    cancelAnimationFrame(lauft); lauft = 0;
    sicht = passend(region); groessen(); male(); if (offen) setze(offen);
  }).observe(flaeche);
  new MutationObserver(male).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
