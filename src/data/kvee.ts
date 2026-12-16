export type ThemeMode = 'dark' | 'light';

export interface ArtworkItem {
  id: string;
  index: string;
  title: string;
  year: string;
  medium: string;
  dimensions: string;
  image: string;
  landscape?: boolean;
  notes?: string;
}

export interface BioMilestone {
  year: string;
  title: string;
  location: string;
}

export interface BioData {
  artistName: string;
  moniker: string;
  portrait: string;
  portraitCaption: string;
  lead: string;
  paragraphs: string[];
  milestones: BioMilestone[];
  contacts: {
    label: string;
    value: string;
    href?: string;
  }[];
}

export interface ShopPortalData {
  statusLabel: string;
  headline: string;
  description: string;
  externalUrl: string | null;
  ctaLabel: string;
}

export interface ManifestoPillar {
  index: string;
  title: string;
  text: string;
}

export interface ManifestoCatalogueItem {
  index: string;
  title: string;
  medium: string;
}

export interface ManifestoData {
  eyebrow: string;
  headline: string;
  pullQuote: string;
  paragraphs: string[];
  pillars: ManifestoPillar[];
  exhibition: {
    label: string;
    title: string;
    paragraphs: string[];
    note: string;
  };
  catalogueLabel: string;
  catalogue: ManifestoCatalogueItem[];
  signature: {
    name: string;
    role: string;
  };
}

export interface SculptureConfig {
  id: string;
  index: string;
  label: string;
  title: string;
  subtitle: string;
  modelPath: string;
  referenceImage: string;
  materialStyle: 'wood' | 'wood-metal';
}

export interface ExhibitionHotspot {
  id: string;
  index: string;
  title: string;
  year: string;
  medium: string;
  dimensions: string;
  wall: string;
  /** Horizontal normalized UV position on 360.png (0 = left edge, 1 = right edge) */
  u: number;
  /** Vertical normalized UV position on 360.png (0 = bottom, 1 = top) */
  v: number;
}

export type SectionKind = 'manifesto' | 'gallery' | 'masonry' | 'bio' | 'shop';

export interface KveeSection {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  yearRange: string;
  kind: SectionKind;
  manifesto?: ManifestoData;
  artworks?: ArtworkItem[];
  bio?: BioData;
  shop?: ShopPortalData;
}

const BASE_URL = import.meta.env.BASE_URL;
const assetPath = (relativePath: string) =>
  `${BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const KVEE_SITE = {
  brand: 'KVEE',
  artist: 'ENRICO GIOVANNI VIANELLO',
  tagline: 'ARCHIVIO OPERE — MANIFESTO / GRAFICA / PITTURA / INSTALLAZIONE',
  logoAsset: assetPath('assets/logo.svg'),
  backgroundTexture: assetPath('assets/bg.jpg'),
  sculptureModelPath: assetPath('models/sculpture.glb'),
  sculptureReferenceImage: assetPath('assets/scultura3D.jpg'),
  sculptures: [
    {
      id: 'scultura-legno',
      index: '01',
      label: '01 / LEGNO',
      title: 'SCULTURA IN LEGNO',
      subtitle: 'LEGNO SCURO',
      modelPath: assetPath('models/sculpture.glb'),
      referenceImage: assetPath('assets/scultura3D.jpg'),
      materialStyle: 'wood',
    },
    {
      id: 'argento-metallo',
      index: '02',
      label: '02 / ARGENTO',
      title: 'ARGENTO & LEGNO',
      subtitle: 'BASE LEGNO SCURO / CORPO METALLO',
      modelPath: assetPath('models/argento.glb'),
      referenceImage: assetPath('assets/argento3D.jpg'),
      materialStyle: 'wood-metal',
    },
  ] as SculptureConfig[],
  exhibition360: {
    buttonLabel: 'ESPOSIZIONE',
    eyebrow: 'ESPOSIZIONE — SALA INTERATTIVA 360°',
    imagePath: assetPath('assets/360.png'),
    dragHint: 'TRASCINA 360°',
    zoomHint: 'ZOOMA SU UN QUADRO PER I DETTAGLI',
    hotspots: [
      {
        id: 'ex-01',
        index: 'EX.01',
        title: 'Nucleo Sospeso I',
        year: '2024',
        medium: 'Legno, pietra fluviale, ferro e cornice incisa',
        dimensions: '90 × 90 × 12 cm',
        wall: 'PARETE SINISTRA',
        u: 0.095,
        v: 0.495,
      },
      {
        id: 'ex-02',
        index: 'EX.02',
        title: 'Sole Astrale',
        year: '2024',
        medium: 'Corona radiale in ferro, disco dorato e cornice incisa',
        dimensions: '90 × 90 × 12 cm',
        wall: 'PARETE SINISTRA',
        u: 0.205,
        v: 0.495,
      },
      {
        id: 'ex-03',
        index: 'EX.03',
        title: 'Equilibrio Lineare',
        year: '2024',
        medium: 'Pietra, frammenti lignei, cavi e cornice incisa',
        dimensions: '85 × 85 × 12 cm',
        wall: 'PARETE SINISTRA',
        u: 0.300,
        v: 0.495,
      },
      {
        id: 'ex-04',
        index: 'EX.04',
        title: 'Origine Ocra',
        year: '2023',
        medium: 'Elemento organico in tensione, filo d’acciaio e legno',
        dimensions: '70 × 70 × 10 cm',
        wall: 'PARETE CENTRALE',
        u: 0.398,
        v: 0.495,
      },
      {
        id: 'ex-05',
        index: 'EX.05',
        title: 'Scudo Minerale',
        year: '2023',
        medium: 'Pietra verde sospesa in cornice strutturale',
        dimensions: '70 × 70 × 10 cm',
        wall: 'PARETE CENTRALE',
        u: 0.464,
        v: 0.495,
      },
      {
        id: 'ex-06',
        index: 'EX.06',
        title: 'Punto Zero',
        year: '2023',
        medium: 'Sfera centrale in tensione radiale ed elemento basale',
        dimensions: '70 × 70 × 14 cm',
        wall: 'PARETE CENTRALE',
        u: 0.528,
        v: 0.495,
      },
      {
        id: 'ex-07',
        index: 'EX.07',
        title: 'Frammento Notturno',
        year: '2023',
        medium: 'Materia pittorica sospesa in telaio geometrico',
        dimensions: '65 × 65 × 10 cm',
        wall: 'PARETE CENTRALE',
        u: 0.588,
        v: 0.495,
      },
      {
        id: 'ex-08',
        index: 'EX.08',
        title: 'Fiore Meccanico',
        year: '2023',
        medium: 'Assemblaggio radiale su cornice ad arco in legno',
        dimensions: '65 × 65 × 12 cm',
        wall: 'PARETE CENTRALE',
        u: 0.646,
        v: 0.495,
      },
      {
        id: 'ex-09',
        index: 'EX.09',
        title: 'Mandorla d’Incrocio',
        year: '2025',
        medium: 'Cornice lignea intrecciata a rombo e nucleo centrale',
        dimensions: '80 × 80 × 12 cm',
        wall: 'PARETE DESTRA',
        u: 0.742,
        v: 0.495,
      },
      {
        id: 'ex-10',
        index: 'EX.10',
        title: 'Monolite Sospeso',
        year: '2025',
        medium: 'Pietra scolpita verde in telaio asimmetrico in legno',
        dimensions: '85 × 75 × 14 cm',
        wall: 'PARETE DESTRA',
        u: 0.818,
        v: 0.495,
      },
      {
        id: 'ex-11',
        index: 'EX.11',
        title: 'Costellazione Ottagonale',
        year: '2025',
        medium: 'Anello ottagonale, sfere in tensione e cornice nera',
        dimensions: '95 × 95 × 10 cm',
        wall: 'PARETE DESTRA',
        u: 0.910,
        v: 0.495,
      },
    ] as ExhibitionHotspot[],
  },
  intro: {
    eyebrow: 'INSTALLAZIONE 3D — 360°',
    dragHint: 'DRAG TO ORBIT 360°',
    clickHint: 'CLICK SCULPTURE TO ENTER',
    skipLabel: 'ENTER ARCHIVE',
    resetLabel: 'REPLAY 3D INTRO',
  },
  footer: {
    copyright: '© KVEE — ENRICO GIOVANNI VIANELLO',
    colophon: 'SWISS / BRUTALIST ARCHIVE SYSTEM',
  },
} as const;

export const KVEE_SECTIONS: KveeSection[] = [
  {
    id: 'grafica',
    index: '01',
    title: 'GRAFICA',
    subtitle: 'SEGNO, STAMPA E COMPOSIZIONE',
    yearRange: '2018 — 2026',
    kind: 'gallery',
    artworks: [
      {
        id: 'grafica-01',
        index: 'G.01',
        title: 'Studio Grafico I',
        year: '2024',
        medium: 'Tecnica mista su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/1.jpg'),
      },
      {
        id: 'grafica-02',
        index: 'G.02',
        title: 'Studio Grafico II',
        year: '2024',
        medium: 'Inchiostro e stampa su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/2.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-03',
        index: 'G.03',
        title: 'Studio Grafico III',
        year: '2023',
        medium: 'Segno grafico su supporto rigido',
        dimensions: '70 × 100 cm',
        image: assetPath('assets/grafica/3.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-04',
        index: 'G.04',
        title: 'Studio Grafico IV',
        year: '2022',
        medium: 'Tecnica mista su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/4.jpg'),
      },
      {
        id: 'grafica-05',
        index: 'G.05',
        title: 'Studio Grafico V',
        year: '2021',
        medium: 'Composizione grafica',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/5.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-06',
        index: 'G.06',
        title: 'Studio Grafico VI',
        year: '2026',
        medium: 'Tecnica mista su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/6.jpg'),
        landscape: true,
      },
    ],
  },
  {
    id: 'pittura',
    index: '02',
    title: 'PITTURA',
    subtitle: 'SUPERFICI, MATERIA E STRATIFICAZIONI',
    yearRange: '2016 — 2026',
    kind: 'gallery',
    artworks: [
      {
        id: 'pittura-01',
        index: 'P.01',
        title: 'Opera Pittorica I',
        year: '2025',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 120 cm',
        image: assetPath('assets/pittura/1.jpg'),
      },
      {
        id: 'pittura-02',
        index: 'P.02',
        title: 'Opera Pittorica II',
        year: '2024',
        medium: 'Acrilico e pigmenti su tela',
        dimensions: '80 × 100 cm',
        image: assetPath('assets/pittura/2.JPG'),
      },
      {
        id: 'pittura-03',
        index: 'P.03',
        title: 'Opera Pittorica III',
        year: '2023',
        medium: 'Tecnica mista su tavola',
        dimensions: '90 × 90 cm',
        image: assetPath('assets/pittura/3.jpg'),
        landscape: true,
      },
      {
        id: 'pittura-04',
        index: 'P.04',
        title: 'Opera Pittorica IV',
        year: '2022',
        medium: 'Olio e materia su tela',
        dimensions: '100 × 140 cm',
        image: assetPath('assets/pittura/4.jpg'),
      },
      {
        id: 'pittura-05',
        index: 'P.05',
        title: 'Opera Pittorica V',
        year: '2021',
        medium: 'Tecnica mista su tela',
        dimensions: '70 × 100 cm',
        image: assetPath('assets/pittura/5.jpg'),
      },
      {
        id: 'pittura-06',
        index: 'P.06',
        title: 'Opera Pittorica VI',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 120 cm',
        image: assetPath('assets/pittura/6.jpg'),
        landscape: true,
      },
    ],
  },
  {
    id: 'installazione',
    index: '03',
    title: 'INSTALLAZIONE',
    subtitle: 'SPAZIO, SCULTURA E STRUTTURE',
    yearRange: '2007 — 2026',
    kind: 'gallery',
    artworks: [
      {
        id: 'installazione-01',
        index: 'I.01',
        title: 'Installazione Spaziale I',
        year: '2025',
        medium: 'Ferro, legno e componenti assemblati',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/1.jpg'),
      },
      {
        id: 'installazione-02',
        index: 'I.02',
        title: 'Installazione Spaziale II',
        year: '2024',
        medium: 'Scultura e intervento site-specific',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/2.png'),
      },
      {
        id: 'installazione-03',
        index: 'I.03',
        title: 'Installazione Spaziale III',
        year: '2023',
        medium: 'Struttura metallica e luce',
        dimensions: '180 × 120 × 90 cm',
        image: assetPath('assets/installazione/3.jpg'),
      },
      {
        id: 'installazione-04',
        index: 'I.04',
        title: 'Installazione Spaziale IV',
        year: '2022',
        medium: 'Assemblaggio scultoreo',
        dimensions: 'Dimensioni variabili',
        image: assetPath('assets/installazione/4.JPG'),
        landscape: true,
      },
      {
        id: 'installazione-05',
        index: 'I.05',
        title: 'Installazione Spaziale V',
        year: '2021',
        medium: 'Installazione site-specific',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/5.JPG'),
      },
      {
        id: 'installazione-06',
        index: 'I.06',
        title: 'Installazione Spaziale VI',
        year: '2026',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/6.jpg'),
      },
    ],
  },
  {
    id: 'gallery',
    index: '04',
    title: 'GALLERY',
    subtitle: 'ARCHIVIO FOTOGRAFICO E STUDIO',
    yearRange: '2007 — 2026',
    kind: 'masonry',
    artworks: [
      {
        id: 'gallery-01',
        index: 'A.01',
        title: 'Archivio Studio I',
        year: '2017',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1.jpg'),
      },
      {
        id: 'gallery-02',
        index: 'A.02',
        title: 'Archivio Studio II',
        year: '2017',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/2.jpg'),
      },
      {
        id: 'gallery-03',
        index: 'A.03',
        title: 'Archivio Studio III',
        year: '2017',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/3.jpg'),
      },
      {
        id: 'gallery-04',
        index: 'A.04',
        title: 'Archivio Studio IV',
        year: '2017',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/4.jpg'),
      },
      {
        id: 'gallery-05',
        index: 'A.05',
        title: 'Atelier — Vista d’insieme',
        year: '2013',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/5.jpg'),
      },
      {
        id: 'gallery-06',
        index: 'A.06',
        title: 'Archivio Studio V',
        year: '2013',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/6.jpg'),
      },
      {
        id: 'gallery-07',
        index: 'A.07',
        title: 'Archivio Studio VI',
        year: '2013',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/7.jpg'),
      },
      {
        id: 'gallery-08',
        index: 'A.08',
        title: 'Embla',
        year: '2007',
        medium: 'Archivio storico',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/8.jpg'),
      },
      {
        id: 'gallery-09',
        index: 'A.09',
        title: 'Kapo Nord',
        year: '2017',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/9.jpg'),
      },
      {
        id: 'gallery-10',
        index: 'A.10',
        title: 'Archivio Studio VII',
        year: '2026',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/10.webp'),
      },
      {
        id: 'gallery-11',
        index: 'A.11',
        title: 'Archivio Studio VIII',
        year: '2026',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/11.webp'),
      },
      {
        id: 'gallery-12',
        index: 'A.12',
        title: 'Archivio Studio IX',
        year: '2026',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/12.webp'),
      },
    ],
  },
  {
    id: 'bio',
    index: '05',
    title: 'BIO & MANIFESTO',
    subtitle: 'ENRICO GIOVANNI VIANELLO / POETICA',
    yearRange: 'ARCHIVIO',
    kind: 'bio',
    bio: {
      artistName: 'Enrico Giovanni Vianello',
      moniker: 'KVEE',
      portrait: assetPath('assets/enricovianello.jpg'),
      portraitCaption:
        'ENRICO GIOVANNI VIANELLO — ARTISTA, PROGETTISTA, MAGO E INVENTORE',
      lead: 'La ricerca di KVEE (Enrico Giovanni Vianello) attraversa grafica, pittura e installazione scultorea, indagando il rapporto tra segno rigoroso, materia grezza e occupazione dello spazio.',
      paragraphs: [
        'Ogni ciclo di lavoro nasce come un dispositivo strutturale: dalla sintesi bidimensionale della grafica fino alla tensione fisica delle installazioni, il linguaggio mantiene un equilibrio costante tra geometria essenziale e gesto organico.',
        'Questo archivio raccoglie una selezione cronologica di opere e progetti espositivi. I testi biografici definitivi, le schede critiche e il catalogo completo delle mostre possono essere aggiornati direttamente in src/data/kvee.ts.',
      ],
      milestones: [
        {
          year: '2026',
          title: 'Archivio Digitale KVEE — Edizione Monografica',
          location: 'Venezia / Online',
        },
        {
          year: '2023',
          title: 'Ciclo Installazioni e Sculture — Selezione Opere',
          location: 'Italia',
        },
        {
          year: '2019',
          title: 'Ricerca Pittorica e Grafica — Serie Strutture',
          location: 'Italia',
        },
        {
          year: '2007',
          title: 'Premio Acquisto — Struttura Scultorea',
          location: 'Archivio Storico',
        },
      ],
      contacts: [
        {
          label: 'WEB',
          value: 'WWW.KVEE.IT',
          href: 'https://www.kvee.it',
        },
        {
          label: 'MAIL',
          value: 'INFO@KVEE.IT',
          href: 'mailto:info@kvee.it',
        },
        {
          label: 'CELL',
          value: '340 31 34 113',
          href: 'tel:+393403134113',
        },
        {
          label: 'STUDIO',
          value: 'VENEZIA / JESOLO, ITALIA',
        },
      ],
    },
    manifesto: {
      eyebrow: 'MANIFESTO POETICO — BROCHURE MONOGRAFICA',
      headline: 'AMORE UNIVERSALE E TRASPARENTE',
      pullQuote:
        '«Lo spazio che è vuoto per contenere tutto, è la vera porta in cui avviene la trasmissione.»',
      paragraphs: [
        'Mi soffermavo a contemplare il mondo, nel suo andare e venire di file di genti, nel quotidiano della propria esistenza caotica e rumorosa, nell’intreccio di anime e animali che affollano i centri, tra persone che si spostano, si agitano, più o meno consapevoli, con molte perplessità e molte perversità. Ponendomi da filtro ad ascoltare le molte sfaccettature che il genere umano racchiude in se stesso, volevo mescolare le frequenze di suoni che calcano la mente di fuori, a volte striduli, metallici, con il lieve suono di molti animi che si scaldano della propria passione.',
        'Sono immagini taglienti, istanti presi per rappresentare più caratteristiche espressive nello stesso momento: contrasti, sfumature, dove le forme cambiano a seconda della differente riflessione della luce. Il sottile limbo che divide i corpi è il vasto campo della mutazione, la volontà di essere altra cosa. Lo spazio che è vuoto per contenere tutto, è la vera porta in cui avviene la trasmissione. L’interscambio genera forme nuove, nuovi oggetti verosimili a questa realtà, ma molto più acuti, più accesi, più scintillanti e trasparenti.',
      ],
      pillars: [
        {
          index: 'M.01',
          title: 'FILTRO E FREQUENZE',
          text: 'Ascoltare le molte sfaccettature umane per mescolare i suoni striduli e metallici del quotidiano con il lieve calore degli animi accesi dalla passione.',
        },
        {
          index: 'M.02',
          title: 'LIMBO E MUTAZIONE',
          text: 'Immagini taglienti che condensano contrasti e sfumature: il sottile limbo tra i corpi diventa il campo della mutazione e della volontà di essere altra cosa.',
        },
        {
          index: 'M.03',
          title: 'TRASMISSIONE TRASPARENTE',
          text: 'Dallo spazio vuoto nasce l’interscambio che genera forme nuove, verosimili alla realtà ma più acute, accese, scintillanti e trasparenti.',
        },
      ],
      exhibition: {
        label: 'CONTESTO ESPOSITIVO — JESOLO / BIBLIOTECA CIVICA',
        title: 'Amore universale e trasparente',
        paragraphs: [
          'Il Comune di Jesolo in collaborazione con la Biblioteca Civica dedicano una serata all’amore nella settimana di San Valentino: la storia tra Frida Kahlo e Diego Rivera, un amore artistico, totale, una bruciante passione.',
          'Il gruppo di lettori «Volta la carta» dà voce a questi personaggi e alla loro storia, la musica e il canto danno un suono al loro amore. L’artista Enrico dà l’immagine del discorso con l’allestimento della sua mostra dal titolo «Amore universale e trasparente».',
        ],
        note: 'BROCHURE ESPOSITIVA — ALLESTIMENTO, LETTURE, MUSICA E DEGUSTAZIONE DI CIOCCOLATA ORIGINARIA DEL MESSICO',
      },
      catalogueLabel: 'INDICE OPERE IN BROCHURE',
      catalogue: [
        { index: '01', title: 'Amalgamazione', medium: 'Smalti su telone PVC' },
        { index: '02', title: 'Satiro di idee', medium: 'Smalti su telone termico' },
        { index: '03', title: 'L’aura', medium: 'Smalti su telone termico' },
        { index: '04', title: 'Angelo rapito', medium: 'Tecnica mista su tavola' },
        { index: '05', title: 'Costellazione di simboli', medium: 'Smalti su telone termico' },
        { index: '06', title: 'Tutto in piazza', medium: 'Smalti su canvas' },
        { index: '07', title: 'Il mio eroe', medium: 'Smalti su telone termico' },
        { index: '08', title: 'Rivelazione', medium: 'Tecnica mista su tavola' },
        { index: '09', title: 'Il bacio della finge', medium: 'Tecnica mista su tavola' },
      ],
      signature: {
        name: 'ENRICO GIOVANNI VIANELLO',
        role: 'ARTISTA, PROGETTISTA, MAGO E INVENTORE',
      },
    },
  },
  {
    id: 'shop',
    index: '06',
    title: 'SHOP',
    subtitle: 'PIATTAFORMA ESTERNA DEDICATA',
    yearRange: 'IN PREPARAZIONE',
    kind: 'shop',
    shop: {
      statusLabel: 'SEZIONE VUOTA — SITO DEDICATO',
      headline: 'LO SHOP KVEE VIVE SU UN SITO AUTONOMO.',
      description:
        'Edizioni limitate, multipli e cataloghi saranno disponibili su una piattaforma separata con layout dedicato. Nessun articolo è attualmente pubblicato in questa sezione.',
      externalUrl: null,
      ctaLabel: 'COMING SOON',
    },
  },
];
