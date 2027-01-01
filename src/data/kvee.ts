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

export type IntroMaterialId = 'silver' | 'pumice' | 'wood';

export interface IntroMaterialOption {
  id: IntroMaterialId;
  index: string;
  label: string;
  title: string;
  subtitle: string;
}

export type MuseumWallId = 'north' | 'east' | 'south' | 'west';

export type ExhibitionRoomId = 'grafica' | 'pittura' | 'installazione';

export type ExhibitionFramingMode =
  | 'sculptural-cutout'
  | 'graphic-passepartout'
  | 'painting-floater';

export interface ExhibitionArtwork {
  id: string;
  index: string;
  title: string;
  year: string;
  medium: string;
  dimensions: string;
  description: string;
  wall: MuseumWallId;
  wallLabel: string;
  /** Lightweight WebP thumbnail for instant 3D room boot (~50–100 KB) */
  thumbImage: string;
  /** Crisp 2K WebP/JPG texture for WebGL State 2 close-up focus */
  hdImage: string;
  /** Original high-resolution file for State 3 100% DOM inspection */
  image: string;
  /** Exact source pixel dimensions for zero-distortion 3D framing */
  naturalWidth: number;
  naturalHeight: number;
  /** Physical hanging height in meters inside the 3D gallery */
  displayHeightMeters: number;
  /** Physical 3D mounting mode tailored to each medium */
  framingMode?: ExhibitionFramingMode;
}

export interface SectionExhibitionPortal {
  roomId: ExhibitionRoomId;
  eyebrow: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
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
  exhibitionPortal?: SectionExhibitionPortal;
}

const BASE_URL = import.meta.env.BASE_URL;
const assetPath = (relativePath: string) =>
  `${BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const KVEE_SITE = {
  brand: 'KVEE',
  artist: 'ENRICO GIOVANNI VIANELLO',
  tagline: 'ARCHIVIO OPERE — MANIFESTO / GRAFICA / PITTURA / INSTALLAZIONE',
  logoAsset: assetPath('assets/logo.svg'),
  backgroundTexture: assetPath('assets/bg.jpg?v=20261229d'),
  sculptureModelPath: assetPath('models/kvee-logo.glb'),
  introMaterials: [
    {
      id: 'silver',
      index: '01',
      label: '01 / ARGENTO',
      title: 'KVEE — ARGENTO',
      subtitle: 'ARGENTO SPAZZOLATO',
    },
    {
      id: 'pumice',
      index: '02',
      label: '02 / POMICE',
      title: 'KVEE — POMICE',
      subtitle: 'PIETRA POMICE POROSA',
    },
    {
      id: 'wood',
      index: '03',
      label: '03 / LEGNO',
      title: 'KVEE — LEGNO',
      subtitle: 'LEGNO NOCE SCURO',
    },
  ] as IntroMaterialOption[],
  exhibition360: {
    buttonLabel: 'ESPOSIZIONE',
    eyebrow: 'GALLERIA MUSEALE 3D — 10 OPERE',
    dragHint: 'TRASCINA PER ESPLORARE LA SALA',
    clickHint: 'CLICCA UN’OPERA PER AVVICINARTI',
    artworks: [
      {
        id: 'ex-01',
        index: 'EX.01',
        title: 'Scudo Minerale',
        year: '2024',
        medium: 'Pietra verde incisa, cavi in acciaio, legno e profili in ferro',
        dimensions: '70 × 70 × 12 cm',
        description:
          'Un blocco di pietra fluviale levigata e incisa sospeso in equilibrio perfetto tramite dodici punti di trazione metallica all’interno di un telaio grezzo.',
        wall: 'north',
        wallLabel: 'PARETE NORD',
        thumbImage: assetPath('assets/esposizione/thumbs/1.webp'),
        hdImage: assetPath('assets/esposizione/hd/1.webp'),
        image: assetPath('assets/esposizione/1.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-02',
        index: 'EX.02',
        title: 'Costellazione Ottagonale',
        year: '2025',
        medium: 'Anello metallico, sfere in tensione e cornice lignea nera',
        dimensions: '95 × 72 × 11 cm',
        description:
          'Geometria orbitale sospesa nel vuoto della cornice: il nucleo centrale raccoglie le tensioni asimmetriche dei tiranti come un astrolabio contemporaneo.',
        wall: 'north',
        wallLabel: 'PARETE NORD',
        thumbImage: assetPath('assets/esposizione/thumbs/2.webp'),
        hdImage: assetPath('assets/esposizione/hd/2.webp'),
        image: assetPath('assets/esposizione/2.png'),
        naturalWidth: 4000,
        naturalHeight: 3000,
        displayHeightMeters: 1.72,
      },
      {
        id: 'ex-03',
        index: 'EX.03',
        title: 'Totem Sospeso',
        year: '2024',
        medium: 'Sagoma metallica ossidata, cavi armonici e cornice nera',
        dimensions: '68 × 98 × 12 cm',
        description:
          'Una figura arcaica e simmetrica galleggia al centro dello spazio verticale, ancorata da tiranti calibrati con meccaniche di accordatura alla base.',
        wall: 'north',
        wallLabel: 'PARETE NORD',
        thumbImage: assetPath('assets/esposizione/thumbs/3.webp'),
        hdImage: assetPath('assets/esposizione/hd/3.webp'),
        image: assetPath('assets/esposizione/3.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-04',
        index: 'EX.04',
        title: 'Punto Zero',
        year: '2023',
        medium: 'Sfera minerale in tensione radiale, legno inciso e meccanismo basale',
        dimensions: '70 × 82 × 14 cm',
        description:
          'Un nucleo sferico trattiene cinque linee di forza convergenti verso un innesto meccanico inferiore, fondendo precisione industriale e segno arcaico.',
        wall: 'east',
        wallLabel: 'PARETE EST',
        thumbImage: assetPath('assets/esposizione/thumbs/4.webp'),
        hdImage: assetPath('assets/esposizione/hd/4.webp'),
        image: assetPath('assets/esposizione/4.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-05',
        index: 'EX.05',
        title: 'Equilibrio Lineare',
        year: '2024',
        medium: 'Pietra incisa, frammenti lignei, meccaniche e cornice incisa a mano',
        dimensions: '90 × 90 × 12 cm',
        description:
          'Quattro gruppi di chiavette d’accordatura tendono i cavi attorno a una pietra scolpita e a due aste incise, trasformando la cornice in strumento silenzioso.',
        wall: 'east',
        wallLabel: 'PARETE EST',
        thumbImage: assetPath('assets/esposizione/thumbs/5.webp'),
        hdImage: assetPath('assets/esposizione/hd/5.webp'),
        image: assetPath('assets/esposizione/5.png'),
        naturalWidth: 1890,
        naturalHeight: 1890,
        displayHeightMeters: 1.98,
      },
      {
        id: 'ex-06',
        index: 'EX.06',
        title: 'Monolite Sospeso',
        year: '2025',
        medium: 'Pietra verde scolpita in telaio asimmetrico in legno antico',
        dimensions: '75 × 96 × 14 cm',
        description:
          'Il telaio sagomato rompe la simmetria ortogonale per accompagnare la massa organica della pietra verde incisa, trattenuta da fasci paralleli d’acciaio.',
        wall: 'south',
        wallLabel: 'PARETE SUD',
        thumbImage: assetPath('assets/esposizione/thumbs/6.webp'),
        hdImage: assetPath('assets/esposizione/hd/6.webp'),
        image: assetPath('assets/esposizione/6.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.18,
      },
      {
        id: 'ex-07',
        index: 'EX.07',
        title: 'Nucleo di Tensione',
        year: '2023',
        medium: 'Elemento litico centrale, cavi d’acciaio e cornice lignea incisa',
        dimensions: '68 × 88 × 12 cm',
        description:
          'Quattro assi cardinali di trazione isolano la pietra centrale nel vuoto, mentre inserti grafici in bianco e nero scandiscono il perimetro interno della cornice.',
        wall: 'south',
        wallLabel: 'PARETE SUD',
        thumbImage: assetPath('assets/esposizione/thumbs/7.webp'),
        hdImage: assetPath('assets/esposizione/hd/7.webp'),
        image: assetPath('assets/esposizione/7.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-08',
        index: 'EX.08',
        title: 'Frammento Solare',
        year: '2024',
        medium: 'Elemento metallico inciso, cavi armonici e legno con inserti grafici',
        dimensions: '72 × 86 × 12 cm',
        description:
          'Un frammento curvo e inciso con motivi solari resta sospeso in tensione pentagonale, dialogando con le fasce calligrafiche applicate lungo il telaio.',
        wall: 'south',
        wallLabel: 'PARETE SUD',
        thumbImage: assetPath('assets/esposizione/thumbs/8.webp'),
        hdImage: assetPath('assets/esposizione/hd/8.webp'),
        image: assetPath('assets/esposizione/8.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-09',
        index: 'EX.09',
        title: 'Volto Litico',
        year: '2025',
        medium: 'Pietra vulcanica scolpita, cavi ortogonali e cornice lignea incisa',
        dimensions: '70 × 84 × 12 cm',
        description:
          'Una testa scolpita in pietra scura sospesa su una croce essenziale di quattro tiranti: massima economia di mezzi e forte presenza scultorea nello spazio.',
        wall: 'west',
        wallLabel: 'PARETE OVEST',
        thumbImage: assetPath('assets/esposizione/thumbs/9.webp'),
        hdImage: assetPath('assets/esposizione/hd/9.webp'),
        image: assetPath('assets/esposizione/9.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 2.15,
      },
      {
        id: 'ex-10',
        index: 'EX.10',
        title: 'Spirale Cosmica',
        year: '2025',
        medium: 'Spirale metallica incisa, cavi in tensione e nucleo circolare ossidato',
        dimensions: '90 × 115 × 12 cm',
        description:
          'Una spirale continua percorsa da segni calligrafici dorati avvolge un disco centrale in sospensione, generando un movimento centripeto di pura tensione armonica.',
        wall: 'west',
        wallLabel: 'PARETE OVEST',
        thumbImage: assetPath('assets/esposizione/thumbs/10.webp'),
        hdImage: assetPath('assets/esposizione/hd/10.webp'),
        image: assetPath('assets/esposizione/10.png'),
        naturalWidth: 3000,
        naturalHeight: 4000,
        displayHeightMeters: 3.95,
      },
    ] as ExhibitionArtwork[],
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
    id: 'bio',
    index: '01',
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
    id: 'grafica',
    index: '02',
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
      {
        id: 'grafica-07',
        index: 'G.07',
        title: 'Studio Grafico VII',
        year: '2026',
        medium: 'Composizione grafica su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/7.jpg'),
      },
      {
        id: 'grafica-08',
        index: 'G.08',
        title: 'Studio Grafico VIII',
        year: '2026',
        medium: 'Composizione grafica su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/8.jpg'),
      },
      {
        id: 'grafica-09',
        index: 'G.09',
        title: 'Studio Grafico IX',
        year: '2026',
        medium: 'Composizione grafica su carta',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/9.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-10',
        index: 'G.10',
        title: 'Studio Grafico X',
        year: '2026',
        medium: 'Segno grafico su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/10.jpg'),
      },
      {
        id: 'grafica-11',
        index: 'G.11',
        title: 'Studio Grafico XI',
        year: '2026',
        medium: 'Segno grafico su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/11.jpg'),
      },
      {
        id: 'grafica-12',
        index: 'G.12',
        title: 'Studio Grafico XII',
        year: '2026',
        medium: 'Segno grafico su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/12.jpg'),
      },
      {
        id: 'grafica-13',
        index: 'G.13',
        title: 'Studio Grafico XIII',
        year: '2026',
        medium: 'Composizione grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/13.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-14',
        index: 'G.14',
        title: 'Studio Grafico XIV',
        year: '2026',
        medium: 'Composizione grafica su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/14.jpg'),
      },
      {
        id: 'grafica-15',
        index: 'G.15',
        title: 'Studio Grafico XV',
        year: '2026',
        medium: 'Composizione grafica su carta',
        dimensions: '50 × 70 cm',
        image: assetPath('assets/grafica/15.jpg'),
      },
      {
        id: 'grafica-16',
        index: 'G.16',
        title: 'Studio Grafico XVI',
        year: '2026',
        medium: 'Segno e stampa grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/16.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-17',
        index: 'G.17',
        title: 'Studio Grafico XVII',
        year: '2026',
        medium: 'Segno e stampa grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/17.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-18',
        index: 'G.18',
        title: 'Studio Grafico XVIII',
        year: '2026',
        medium: 'Segno e stampa grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/18.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-19',
        index: 'G.19',
        title: 'Studio Grafico XIX',
        year: '2026',
        medium: 'Segno e stampa grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/19.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-20',
        index: 'G.20',
        title: 'Studio Grafico XX',
        year: '2026',
        medium: 'Composizione grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/20.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-21',
        index: 'G.21',
        title: 'Studio Grafico XXI',
        year: '2026',
        medium: 'Composizione grafica quadrata',
        dimensions: '60 × 60 cm',
        image: assetPath('assets/grafica/21.jpg'),
      },
      {
        id: 'grafica-22',
        index: 'G.22',
        title: 'Studio Grafico XXII',
        year: '2026',
        medium: 'Composizione grafica quadrata',
        dimensions: '60 × 60 cm',
        image: assetPath('assets/grafica/22.jpg'),
      },
      {
        id: 'grafica-23',
        index: 'G.23',
        title: 'Studio Grafico XXIII',
        year: '2026',
        medium: 'Composizione grafica',
        dimensions: '70 × 50 cm',
        image: assetPath('assets/grafica/23.jpg'),
        landscape: true,
      },
      {
        id: 'grafica-24',
        index: 'G.24',
        title: 'Studio Grafico XXIV',
        year: '2026',
        medium: 'Composizione grafica quadrata',
        dimensions: '60 × 60 cm',
        image: assetPath('assets/grafica/24.jpg'),
      },
    ],
    exhibitionPortal: {
      roomId: 'grafica',
      eyebrow: 'AMBIENTE 3D · GABINETTO DELLA GRAFICA',
      title: 'ESPOSIZIONE 3D — GRAFICA',
      subtitle:
        'Sala museale in ardesia antracite con 9 grafiche random in rotazione, incorniciate con passepartout d’archivio e ispezione 100%.',
      badge: '9 GRAFICHE RANDOM',
      ctaLabel: 'ENTRA NELLA SALA GRAFICA 3D ↗',
    },
  },
  {
    id: 'pittura',
    index: '03',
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
        image: assetPath('assets/pittura/1.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-02',
        index: 'P.02',
        title: 'Opera Pittorica II',
        year: '2024',
        medium: 'Acrilico e pigmenti su tela',
        dimensions: '80 × 100 cm',
        image: assetPath('assets/pittura/2.jpg?v=20261229'),
      },
      {
        id: 'pittura-03',
        index: 'P.03',
        title: 'Opera Pittorica III',
        year: '2023',
        medium: 'Tecnica mista su tavola',
        dimensions: '140 × 65 cm',
        image: assetPath('assets/pittura/3.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-04',
        index: 'P.04',
        title: 'Opera Pittorica IV',
        year: '2022',
        medium: 'Olio e materia su tela',
        dimensions: '140 × 80 cm',
        image: assetPath('assets/pittura/4.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-05',
        index: 'P.05',
        title: 'Opera Pittorica V',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '160 × 80 cm',
        image: assetPath('assets/pittura/5.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-06',
        index: 'P.06',
        title: 'Opera Pittorica VI',
        year: '2021',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 140 cm',
        image: assetPath('assets/pittura/6.jpg?v=20261229'),
      },
      {
        id: 'pittura-07',
        index: 'P.07',
        title: 'Opera Pittorica VII',
        year: '2022',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 100 cm',
        image: assetPath('assets/pittura/7.jpg?v=20261229'),
      },
      {
        id: 'pittura-08',
        index: 'P.08',
        title: 'Opera Pittorica VIII',
        year: '2023',
        medium: 'Tecnica mista su tela',
        dimensions: '90 × 140 cm',
        image: assetPath('assets/pittura/8.jpg?v=20261229'),
      },
      {
        id: 'pittura-09',
        index: 'P.09',
        title: 'Opera Pittorica IX',
        year: '2023',
        medium: 'Tecnica mista su tela',
        dimensions: '80 × 140 cm',
        image: assetPath('assets/pittura/9.jpg?v=20261229'),
      },
      {
        id: 'pittura-10',
        index: 'P.10',
        title: 'Opera Pittorica X',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '160 × 80 cm',
        image: assetPath('assets/pittura/10.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-11',
        index: 'P.11',
        title: 'Opera Pittorica XI',
        year: '2018',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 125 cm',
        image: assetPath('assets/pittura/11.jpg?v=20261229'),
      },
      {
        id: 'pittura-12',
        index: 'P.12',
        title: 'Opera Pittorica XII',
        year: '2020',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 110 cm',
        image: assetPath('assets/pittura/12.jpg?v=20261229'),
      },
      {
        id: 'pittura-13',
        index: 'P.13',
        title: 'Opera Pittorica XIII',
        year: '2021',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 125 cm',
        image: assetPath('assets/pittura/13.jpg?v=20261229'),
      },
      {
        id: 'pittura-14',
        index: 'P.14',
        title: 'Opera Pittorica XIV',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '80 × 120 cm',
        image: assetPath('assets/pittura/14.jpg?v=20261229'),
      },
      {
        id: 'pittura-15',
        index: 'P.15',
        title: 'Opera Pittorica XV',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 100 cm',
        image: assetPath('assets/pittura/15.jpg?v=20261229'),
      },
      {
        id: 'pittura-16',
        index: 'P.16',
        title: 'Opera Pittorica XVI',
        year: '2021',
        medium: 'Tecnica mista su tela',
        dimensions: '120 × 105 cm',
        image: assetPath('assets/pittura/16.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-17',
        index: 'P.17',
        title: 'Opera Pittorica XVII',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '140 × 100 cm',
        image: assetPath('assets/pittura/17.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-18',
        index: 'P.18',
        title: 'Opera Pittorica XVIII',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '100 × 135 cm',
        image: assetPath('assets/pittura/18.jpg?v=20261229'),
      },
      {
        id: 'pittura-19',
        index: 'P.19',
        title: 'Opera Pittorica XIX',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '120 × 90 cm',
        image: assetPath('assets/pittura/19.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-20',
        index: 'P.20',
        title: 'Opera Pittorica XX',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '130 × 100 cm',
        image: assetPath('assets/pittura/20.jpg?v=20261229'),
        landscape: true,
      },
      {
        id: 'pittura-21',
        index: 'P.21',
        title: 'Opera Pittorica XXI',
        year: '2026',
        medium: 'Tecnica mista su tela',
        dimensions: '110 × 100 cm',
        image: assetPath('assets/pittura/21.jpg?v=20261229'),
      },
    ],
    exhibitionPortal: {
      roomId: 'pittura',
      eyebrow: 'AMBIENTE 3D · PINACOTECA CONTEMPORANEA',
      title: 'ESPOSIZIONE 3D — PITTURA',
      subtitle:
        'Pinacoteca con parquet in legno massello e luce zenitale: 9 opere pittoriche random in rotazione montate su telaio profondo a cassetta americana.',
      badge: '9 PITTURE RANDOM',
      ctaLabel: 'ENTRA NELLA PINACOTECA 3D ↗',
    },
  },
  {
    id: 'installazione',
    index: '04',
    title: 'INSTALLAZIONE',
    subtitle: 'SPAZIO, SCULTURA E STRUTTURE',
    yearRange: '2007 — 2026',
    kind: 'gallery',
    artworks: [
      {
        id: 'installazione-01',
        index: 'I.01',
        title: 'Installazione Spaziale I',
        year: '2026',
        medium: 'Ferro, legno e componenti assemblati',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/1.jpg?v=20261229b'),
      },
      {
        id: 'installazione-02',
        index: 'I.02',
        title: 'Installazione Spaziale II',
        year: '2024',
        medium: 'Scultura e intervento site-specific',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/2.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-03',
        index: 'I.03',
        title: 'Installazione Spaziale III',
        year: '2024',
        medium: 'Struttura metallica e luce',
        dimensions: '180 × 120 × 90 cm',
        image: assetPath('assets/installazione/3.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-04',
        index: 'I.04',
        title: 'Installazione Spaziale IV',
        year: '2024',
        medium: 'Assemblaggio scultoreo',
        dimensions: 'Dimensioni variabili',
        image: assetPath('assets/installazione/4.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-05',
        index: 'I.05',
        title: 'Installazione Spaziale V',
        year: '2024',
        medium: 'Installazione site-specific',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/5.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-06',
        index: 'I.06',
        title: 'Installazione Spaziale VI',
        year: '2024',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/6.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-07',
        index: 'I.07',
        title: 'Installazione Spaziale VII',
        year: '2024',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/7.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-08',
        index: 'I.08',
        title: 'Installazione Spaziale VIII',
        year: '2024',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/8.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-09',
        index: 'I.09',
        title: 'Installazione Spaziale IX',
        year: '2024',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/9.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-10',
        index: 'I.10',
        title: 'Installazione Spaziale X',
        year: '2024',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/10.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-11',
        index: 'I.11',
        title: 'Installazione Spaziale XI',
        year: '2023',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/11.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-12',
        index: 'I.12',
        title: 'Installazione Spaziale XII',
        year: '2023',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/12.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-13',
        index: 'I.13',
        title: 'Installazione Spaziale XIII',
        year: '2023',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/13.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-14',
        index: 'I.14',
        title: 'Installazione Spaziale XIV',
        year: '2023',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/14.jpg?v=20261229b'),
        landscape: true,
      },
      {
        id: 'installazione-15',
        index: 'I.15',
        title: 'Installazione Spaziale XV',
        year: '2023',
        medium: 'Installazione scultorea',
        dimensions: 'Dimensioni ambientali',
        image: assetPath('assets/installazione/15.jpg?v=20261229b'),
        landscape: true,
      },
    ],
    exhibitionPortal: {
      roomId: 'installazione',
      eyebrow: 'AMBIENTE 3D · SALA DELLE INSTALLAZIONI SOSPESE',
      title: 'ESPOSIZIONE 3D — INSTALLAZIONE',
      subtitle:
        'Galleria architettonica in calce veneziana e cemento levigato con le 10 installazioni scultoree in tensione sospese a parete.',
      badge: '10 INSTALLAZIONI 3D',
      ctaLabel: 'ENTRA NELLA SALA INSTALLAZIONI 3D ↗',
    },
  },
  {
    id: 'gallery',
    index: '05',
    title: 'GALLERY',
    subtitle: 'ARCHIVIO FOTOGRAFICO E STUDIO',
    yearRange: '2014 — 2026',
    kind: 'masonry',
    artworks: [
      {
        id: 'gallery-01',
        index: 'A.01',
        title: 'Archivio Studio 00',
        year: '2026',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/00.jpg'),
      },
      {
        id: 'gallery-02',
        index: 'A.02',
        title: 'Archivio Storico I',
        year: '2015',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/10269360_10207521147297491_9136817474070916761_n.jpg'),
      },
      {
        id: 'gallery-03',
        index: 'A.03',
        title: 'Archivio Storico II',
        year: '2015',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/12039250_10207903494214284_1607570071981119554_n.jpg'),
      },
      {
        id: 'gallery-04',
        index: 'A.04',
        title: 'Sessione Studio 2016 I',
        year: '2016',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1469782974961.jpg'),
      },
      {
        id: 'gallery-05',
        index: 'A.05',
        title: 'Sessione Studio 2016 II',
        year: '2016',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1470866167260.jpg'),
      },
      {
        id: 'gallery-06',
        index: 'A.06',
        title: 'Ricerca Materica I',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1749924207769.jpg'),
      },
      {
        id: 'gallery-07',
        index: 'A.07',
        title: 'Ricerca Materica II',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1749932198252.jpg'),
      },
      {
        id: 'gallery-08',
        index: 'A.08',
        title: 'Ricerca Materica III',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1750048674653.jpg'),
      },
      {
        id: 'gallery-09',
        index: 'A.09',
        title: 'Ricerca Materica IV',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/1750053199576.jpg'),
      },
      {
        id: 'gallery-10',
        index: 'A.10',
        title: 'Backstage & Opera I',
        year: '2021',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/FB_IMG_1612946488159.jpg'),
      },
      {
        id: 'gallery-11',
        index: 'A.11',
        title: 'Esposizione & Studio I',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/FB_IMG_1758519350524.jpg'),
      },
      {
        id: 'gallery-12',
        index: 'A.12',
        title: 'Esposizione & Studio II',
        year: '2025',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/FB_IMG_1758519371343.jpg'),
      },
      {
        id: 'gallery-13',
        index: 'A.13',
        title: 'Atelier 2021 I',
        year: '2021',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG-20210114-WA0003.jpg'),
      },
      {
        id: 'gallery-14',
        index: 'A.14',
        title: 'Atelier 2021 II',
        year: '2021',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG-20210123-WA0002.jpg'),
      },
      {
        id: 'gallery-15',
        index: 'A.15',
        title: 'Dettaglio Studio 2022 I',
        year: '2022',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20220127_144633.jpg'),
      },
      {
        id: 'gallery-16',
        index: 'A.16',
        title: 'Lavorazione 2022 I',
        year: '2022',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20220317_090305.jpg'),
      },
      {
        id: 'gallery-17',
        index: 'A.17',
        title: 'Lavorazione 2022 II',
        year: '2022',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20220317_090429.jpg'),
      },
      {
        id: 'gallery-18',
        index: 'A.18',
        title: 'Lavorazione 2022 III',
        year: '2022',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20220317_090639.jpg'),
      },
      {
        id: 'gallery-19',
        index: 'A.19',
        title: 'Lavorazione 2022 IV',
        year: '2022',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20220317_090731.jpg'),
      },
      {
        id: 'gallery-20',
        index: 'A.20',
        title: 'Notturno Studio 2023',
        year: '2023',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20230420_211219.jpg'),
      },
      {
        id: 'gallery-21',
        index: 'A.21',
        title: 'Allestimento Luglio I',
        year: '2023',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20230727_215528.jpg'),
      },
      {
        id: 'gallery-22',
        index: 'A.22',
        title: 'Allestimento Luglio II',
        year: '2023',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20230727_220411.jpg'),
      },
      {
        id: 'gallery-23',
        index: 'A.23',
        title: 'Allestimento Luglio III',
        year: '2023',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20230727_220422.jpg'),
      },
      {
        id: 'gallery-24',
        index: 'A.24',
        title: 'Allestimento Luglio IV',
        year: '2023',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/IMG_20230727_221847.jpg'),
      },
      {
        id: 'gallery-25',
        index: 'A.25',
        title: 'PAX 11',
        year: '2024',
        medium: 'Documentazione fotografica',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/PAX%2011.jpg'),
      },
      {
        id: 'gallery-26',
        index: 'A.26',
        title: 'Murales 8',
        year: '2024',
        medium: 'Intervento urbano',
        dimensions: 'Archivio KVEE',
        image: assetPath('assets/gallery/murales%208.jpg'),
      },
    ],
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

export interface ExhibitionRoomMeta {
  id: ExhibitionRoomId;
  shortLabel: string;
  eyebrow: string;
  dragHint: string;
  clickHint: string;
  isRandomRotation: boolean;
  allowPolarityInvert?: boolean;
}

export const EXHIBITION_ROOMS: Record<ExhibitionRoomId, ExhibitionRoomMeta> = {
  grafica: {
    id: 'grafica',
    shortLabel: '01 · GRAFICA 3D',
    eyebrow: 'GABINETTO DELLA GRAFICA 3D — 9 OPERE RANDOM',
    dragHint: 'TRASCINA PER ESPLORARE IL GABINETTO GRAFICO',
    clickHint: 'CLICCA UNA GRAFICA PER AVVICINARTI',
    isRandomRotation: true,
    allowPolarityInvert: true,
  },
  pittura: {
    id: 'pittura',
    shortLabel: '02 · PITTURA 3D',
    eyebrow: 'PINACOTECA CONTEMPORANEA 3D — 9 PITTURE RANDOM',
    dragHint: 'TRASCINA PER ESPLORARE LA PINACOTECA',
    clickHint: 'CLICCA UN DIPINTO PER AVVICINARTI',
    isRandomRotation: true,
  },
  installazione: {
    id: 'installazione',
    shortLabel: '03 · INSTALLAZIONE 3D',
    eyebrow: 'SALA INSTALLAZIONI SOSPESE 3D — 10 OPERE',
    dragHint: 'TRASCINA PER ESPLORARE LA SALA',
    clickHint: 'CLICCA UN’INSTALLAZIONE PER AVVICINARTI',
    isRandomRotation: false,
  },
};

const GRAFICA_PIXEL_DIMS: Record<string, [number, number]> = {
  '1': [1080, 1550],
  '2': [2400, 1735],
  '3': [3488, 2482],
  '4': [1670, 2400],
  '5': [3409, 2199],
  '6': [3492, 2488],
  '7': [1557, 2200],
  '8': [1557, 2200],
  '9': [2200, 1546],
  '10': [1764, 2200],
  '11': [1573, 2200],
  '12': [1557, 2200],
  '13': [2200, 1675],
  '14': [1556, 2200],
  '15': [1557, 2200],
  '16': [1600, 1131],
  '17': [1600, 1131],
  '18': [1600, 1131],
  '19': [1600, 1131],
  '20': [2200, 1650],
  '21': [1920, 1920],
  '22': [1059, 1059],
  '23': [2200, 1578],
  '24': [1920, 1920],
};

const PITTURA_PIXEL_DIMS: Record<string, [number, number]> = {
  '1': [2200, 1528],
  '2': [1796, 2022],
  '3': [2200, 982],
  '4': [2200, 1240],
  '5': [2200, 1081],
  '6': [1521, 2200],
  '7': [2200, 2182],
  '8': [1379, 2200],
  '9': [1220, 2200],
  '10': [2200, 1123],
  '11': [1760, 2200],
  '12': [2052, 2200],
  '13': [1736, 2200],
  '14': [1467, 2200],
  '15': [2200, 2200],
  '16': [2200, 1938],
  '17': [2200, 1549],
  '18': [1600, 2200],
  '19': [1600, 1240],
  '20': [2200, 1682],
  '21': [2200, 2039],
};

const NINE_WORK_WALL_SLOTS: { wall: MuseumWallId; wallLabel: string }[] = [
  { wall: 'north', wallLabel: 'PARETE NORD' },
  { wall: 'north', wallLabel: 'PARETE NORD' },
  { wall: 'north', wallLabel: 'PARETE NORD' },
  { wall: 'east', wallLabel: 'PARETE EST' },
  { wall: 'east', wallLabel: 'PARETE EST' },
  { wall: 'south', wallLabel: 'PARETE SUD' },
  { wall: 'south', wallLabel: 'PARETE SUD' },
  { wall: 'west', wallLabel: 'PARETE OVEST' },
  { wall: 'west', wallLabel: 'PARETE OVEST' },
];

function pickRandomSubset<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

function extractFileNumber(imageUrl: string): string {
  const clean = imageUrl.split('?')[0];
  const file = clean.split('/').pop() || '1.jpg';
  return file.replace(/\.[^.]+$/, '');
}

/**
 * Returns the 3D gallery artwork lineup for any of the 3 rooms:
 * - 'installazione': the 10 curated sculptural installations
 * - 'grafica': 9 randomly rotated graphics from section 01 / GRAFICA
 * - 'pittura': 9 randomly rotated paintings from section 02 / PITTURA
 */
export function buildExhibitionRoomArtworks(roomId: ExhibitionRoomId): ExhibitionArtwork[] {
  if (roomId === 'installazione') {
    return KVEE_SITE.exhibition360.artworks.map((a) => ({
      ...a,
      framingMode: 'sculptural-cutout',
    }));
  }

  const section = KVEE_SECTIONS.find((s) => s.id === roomId);
  const pool = section?.artworks ?? [];
  const chosen = pickRandomSubset(pool, 9);
  const isGrafica = roomId === 'grafica';
  const dimLookup = isGrafica ? GRAFICA_PIXEL_DIMS : PITTURA_PIXEL_DIMS;

  return chosen.map((work, idx) => {
    const slot = NINE_WORK_WALL_SLOTS[idx % NINE_WORK_WALL_SLOTS.length];
    const num = extractFileNumber(work.image);
    const [natW, natH] = dimLookup[num] ?? (work.landscape ? [2200, 1550] : [1600, 2200]);
    const aspect = natW / Math.max(natH, 1);

    // Calibrate physical height so 3 works on North wall always have generous museum breathing room
    const maxPhysicalW = isGrafica ? 1.92 : 2.18;
    const maxPhysicalH = isGrafica ? 1.56 : 1.78;
    const displayHeightMeters = Number(
      Math.min(maxPhysicalH, maxPhysicalW / Math.max(aspect, 0.45)).toFixed(3)
    );

    const thumbFolder = isGrafica ? 'grafica' : 'pittura';
    const thumbImage = assetPath(`assets/${thumbFolder}/thumbs/${num}.webp`);

    const description = isGrafica
      ? 'Composizione grafica originale dell’archivio KVEE allestita con passepartout museale su parete minerale in ardesia per esaltare tensione del segno, ritmo geometrico e contrasto.'
      : 'Opera pittorica dell’archivio KVEE montata su telaio profondo a cassetta americana con illuminazione direzionale dedicata per evidenziare stratificazioni cromatiche e rilievo materico.';

    return {
      id: `${roomId}-3d-${work.id}`,
      index: work.index,
      title: work.title,
      year: work.year,
      medium: work.medium,
      dimensions: work.dimensions,
      description,
      wall: slot.wall,
      wallLabel: slot.wallLabel,
      thumbImage,
      hdImage: work.image,
      image: work.image,
      naturalWidth: natW,
      naturalHeight: natH,
      displayHeightMeters,
      framingMode: isGrafica ? 'graphic-passepartout' : 'painting-floater',
    };
  });
}
