// Glossar Deutsch → Englisch (britisches Englisch) für die englische Fassung unter /en/.
//
// fixed: feste Werte aus den Daten. Werden nie maschinell übersetzt, sondern 1:1 ersetzt.
//        `npm run check` meldet jeden Wert in data/vcs.js oder data/experts.js, der hier fehlt.
// terms: Fachbegriffe in freien Texten (Beschreibung, Kriterium, Quote). Gehen als Glossar an DeepL,
//        damit dort dieselben Wörter stehen wie in Filtern und Kategorien.
//
// Grundregeln: britisches Englisch (programme, organisation). Prozent ohne Leerzeichen (32%).
// Gendern entfällt (investors, founders). Nicht übersetzt werden Namen von Fonds und Personen,
// die Rollen der Ansprechpartner (schon englisch), Auszeichnungen und Begriffe wie FemTech oder Deep Tech.
// Name: auf den deutschen Seiten überall „Gründerinnen-Radar“, auf den englischen „Female Founders VC Radar“.

window.GLOSSARY = {
  fixed: {
    region: {
      'Deutschland': 'Germany',
      'Europa': 'Europe',
      'Nordamerika': 'North America',
      'Südamerika': 'South America',
      'Afrika': 'Africa',
      'Asien-Pazifik': 'Asia-Pacific',
      'Weltweit': 'Worldwide'
    },
    type: {
      'VC-Fonds': 'VC fund',
      'Angel-Netzwerk': 'Angel network',
      'Programm': 'Programme'
    },
    focus: {
      'Nur Gründerinnen': 'Female founders only',
      'Gründerinnen-Quote': 'Female founder share'
    },
    stages: {
      'Pre-Seed': 'Pre-Seed',
      'Seed': 'Seed',
      'Series A': 'Series A',
      'Growth': 'Growth'
    },
    sectors: {
      'Branchenoffen': 'Sector-agnostic',
      'Klima & Energie': 'Climate & energy',
      'Gesundheit': 'Health',
      'FemTech & Frauengesundheit': "FemTech & women's health",
      'Fintech': 'Fintech',
      'Wirtschaftliche Teilhabe': 'Economic inclusion',
      'KI': 'AI',
      'Deep Tech': 'Deep tech',
      'Software & Plattformen': 'Software & platforms',
      'Consumer & Commerce': 'Consumer & commerce',
      'Food & Landwirtschaft': 'Food & agriculture',
      'Industrie & Materialien': 'Industry & materials',
      'Logistik & Lieferketten': 'Logistics & supply chains',
      'Biotechnologie': 'Biotech',
      'Natur & Biodiversität': 'Nature & biodiversity',
      'Bildung': 'Education',
      'Arbeit, Care & Familie': 'Work, care & family',
      'Medien': 'Media'
    },
    country: {
      'Afrika (pan-afrikanisch)': 'Africa (pan-African)',
      'Australien': 'Australia',
      'Belgien': 'Belgium',
      'Brasilien': 'Brazil',
      'Deutschland': 'Germany',
      'Dänemark': 'Denmark',
      'Frankreich': 'France',
      'Schweden': 'Sweden',
      'Singapur': 'Singapore',
      'EU': 'EU',
      'Großbritannien': 'United Kingdom',
      'Kanada': 'Canada',
      'Kenia': 'Kenya',
      'Mauritius': 'Mauritius',
      'Niederlande': 'Netherlands',
      'Island': 'Iceland',
      'Finnland': 'Finland',
      'Portugal': 'Portugal',
      'Spanien': 'Spain',
      'USA': 'USA',
      'USA / Australien': 'USA / Australia',
      'USA / UK': 'USA / UK',
      'Weltweit': 'Worldwide',
      'Österreich': 'Austria'
    },
    city: {
      'Berlin': 'Berlin',
      'Essen': 'Essen',
      'Göttingen': 'Göttingen',
      'München': 'Munich',
      'Wien': 'Vienna',
      'Kopenhagen': 'Copenhagen',
      'Malmö': 'Malmö',
      'Kongens Lyngby': 'Kongens Lyngby',
      'Paris': 'Paris',
      'Stockholm': 'Stockholm',
      'London': 'London',
      'Barcelona': 'Barcelona',
      'Amsterdam': 'Amsterdam',
      'Reykjavík': 'Reykjavík',
      'Helsinki': 'Helsinki',
      'Lissabon': 'Lisbon',
      'Brüssel': 'Brussels',
      'New York': 'New York',
      'Los Angeles': 'Los Angeles',
      'New York & London': 'New York & London',
      'Houston': 'Houston',
      'San Francisco': 'San Francisco',
      'Toronto': 'Toronto',
      'Kalifornien': 'California',
      'Melbourne': 'Melbourne',
      'Nairobi': 'Nairobi',
      'São Paulo': 'São Paulo'
    },
    // Expertinnen
    roles: {
      'Rechtsanwältin': 'Lawyer',
      'Notarin': 'Civil-law notary' // ein deutscher Notar ist etwas anderes als ein „notary“ in UK/USA
    },
    fields: {
      'M&A': 'M&A'
    },
    phases: {
      'Gründung': 'Founding',
      'Finanzierung': 'Financing',
      'Wachstum': 'Growth',
      'Exit': 'Exit'
    }
  },

  terms: {
    // Namen, die DeepL unverändert lassen soll
    'Female Founders VC Radar': 'Female Founders VC Radar',
    'Gründerinnen-Radar': 'Female Founders VC Radar',
    'SmoochyPod UG (haftungsbeschränkt)': 'SmoochyPod UG (haftungsbeschränkt)',
    'Angel-Netzwerk': 'angel network',
    'Angel-Netzwerke': 'angel networks',
    'Angel-Netzwerken': 'angel networks',
    'Angel-Tickets': 'angel tickets',
    'Angel-Syndikat': 'angel syndicate',
    'Angels': 'angels',
    'Business Angels': 'business angels',
    'Syndikat': 'syndicate',
    'Über den Radar': 'About the radar',
    'Radar': 'radar',
    'weltweit': 'worldwide',
    'Impressum': 'Legal notice',
    'Datenschutz': 'Privacy policy',
    'Notariat': 'notarial services',
    'Care': 'care',
    'Gründerin': 'female founder',
    'Gründerinnen': 'female founders',
    'Gründungsteam': 'founding team',
    'Gründungsteams': 'founding teams',
    'mit mindestens einer Gründerin': 'with at least one female founder',
    'Nur Gründerinnen': 'female founders only',
    'Gründerinnen-Quote': 'female founder share',
    'Mindestens': 'At least',
    'Portfolio-Firmen': 'portfolio companies',
    'Portfolio-Seite': 'portfolio page',
    'eigene Zählung der öffentlich benannten Gründerinnen auf der Portfolio-Seite': 'own count of publicly named female founders on the portfolio page',
    'eigene Zählung': 'own count',
    'selbst nennt': 'itself reports',
    'Stand': 'as of',
    'Investment-Kriterium': 'investment criterion',
    'Kriterium': 'criterion',
    'Ticket': 'ticket size',
    'Erstinvestment': 'initial investment',
    'Ansprechpartner:innen': 'contacts',
    'Eckdaten': 'key facts',
    'Verzeichnis': 'directory',
    'Branchen': 'sectors',
    'Phase': 'stage',
    'Expertinnen': 'women experts',
    'Expertin': 'woman expert',
    'Fachgebiet': 'practice area',
    'Schwerpunkt': 'focus',
    'Auszeichnung': 'recognition',
    'Investor:innen': 'investors',
    'Gründer:innen': 'founders',
    'Accelerator': 'accelerator',
    'Förderprogramm': 'funding programme',
    'Programm': 'programme'
  }
};
