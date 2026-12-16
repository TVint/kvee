export type ThemeMode = 'dark' | 'light';

export interface ArtworkItem {
  id: string;
  index: string;
  title: string;
  year: string;
  medium: string;
  dimensions: string;
  image: string;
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

export type SectionKind = 'gallery' | 'bio' | 'shop';

export interface KveeSection {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  yearRange: string;
  kind: SectionKind;
  artworks?: ArtworkItem[];
  bio?: BioData;
  shop?: ShopPortalData;
}

const BASE_URL = import.meta.env.BASE_URL;
const assetPath = (relativePath: string) =>
  `${BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const KVEE_SITE = {
  brand: 'KVEE',
  artist: 'ENRICO VIANELLO',
  tagline: 'ARCHIVIO OPERE — GRAFICA / PITTURA / INSTALLAZIONE',
  logoAsset: assetPath('assets/logo.svg'),
  sculptureModelPath: assetPath('models/sculpture.glb'),
  sculptureReferenceImage: assetPath('assets/scultura3D.jpg'),
  intro: {
    eyebrow: 'INSTALLAZIONE 3D — 360°',
    dragHint: 'DRAG TO ORBIT 360°',
    clickHint: 'CLICK SCULPTURE TO ENTER',
    skipLabel: 'ENTER ARCHIVE',
    resetLabel: 'REPLAY 3D INTRO',
  },
  footer: {
    copyright: '© KVEE — ENRICO VIANELLO',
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
      },
      {
        id: 'grafica-03',
        index: 'G.03',
        title: 'Studio Grafico III',
        year: '2023',
        medium: 'Segno grafico su supporto rigido',
        dimensions: '70 × 100 cm',
        image: assetPath('assets/grafica/3.jpg'),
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
      },
      {
        id: 'grafica-06',
        index: 'G.06',
        title: 'Studio Grafico VI',
        year: '2026',
        medium: 'Tecnica mista su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/6.jpg'),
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
    id: 'bio',
    index: '04',
    title: 'BIO',
    subtitle: 'ENRICO VIANELLO / KVEE',
    yearRange: 'ARCHIVIO',
    kind: 'bio',
    bio: {
      artistName: 'Enrico Vianello',
      moniker: 'KVEE',
      portrait: assetPath('assets/enricovianello.jpg'),
      portraitCaption: 'ARCHIVIO FOTOGRAFICO — ENRICO VIANELLO CON STRUTTURA SCULTOREA',
      lead: 'La ricerca di KVEE (Enrico Vianello) attraversa grafica, pittura e installazione scultorea, indagando il rapporto tra segno rigoroso, materia grezza e occupazione dello spazio.',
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
          label: 'STUDIO',
          value: 'VENEZIA, ITALIA',
        },
        {
          label: 'ARCHIVIO',
          value: 'INFO@KVEE.STUDIO',
          href: 'mailto:info@kvee.studio',
        },
      ],
    },
  },
  {
    id: 'shop',
    index: '05',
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
