export type FloorTemplate =
  | 'lobby'
  | 'theater'
  | 'learning'
  | 'media'
  | 'sponsor'
  | 'command'
  | 'organization'
  | 'department'
  | 'executive';

export type RoomModuleType =
  | 'video-wall'
  | 'pdf-kiosk'
  | 'gallery'
  | 'marketplace'
  | 'reception'
  | 'sponsor-booth'
  | 'dashboard'
  | 'press-kit'
  | 'learning-pod'
  | 'office-suite';

export type RoomModule = {
  id: string;
  type: RoomModuleType;
  title: string;
  subtitle: string;
  accent?: string;
  asset?: string;
  action?: 'open-pdf' | 'show-info';
};

export type FloorDefinition = {
  id: string;
  number: number;
  label: string;
  shortLabel: string;
  template: FloorTemplate;
  theme: {
    primary: string;
    secondary: string;
    floor: string;
    glow: string;
  };
  headline: string;
  description: string;
  modules: RoomModule[];
};

const videoPlaceholder = new URL('../../placeholder/1920x1080.mp4', import.meta.url).href;
const imagePlaceholder = new URL('../../placeholder/dummy_600x400_ffffff_cccccc.png', import.meta.url).href;
const proposalPdf = new URL('../../Proposal PERBASI TOWER Metaverse Digital Hub.pdf', import.meta.url).href;

const redTheme = {
  primary: '#c91f37',
  secondary: '#f7f2e8',
  floor: '#202733',
  glow: '#ff425d'
};

const blueTheme = {
  primary: '#1f5a96',
  secondary: '#f4f7fb',
  floor: '#202733',
  glow: '#5bb8ff'
};

const amberTheme = {
  primary: '#d99125',
  secondary: '#fff6e2',
  floor: '#24272d',
  glow: '#ffc15c'
};

const greenTheme = {
  primary: '#1d7a64',
  secondary: '#f2fbf7',
  floor: '#202833',
  glow: '#5ee1bd'
};

const purpleTheme = {
  primary: '#6550a8',
  secondary: '#f7f5ff',
  floor: '#222633',
  glow: '#b6a8ff'
};

export const sharedAssets = {
  videoPlaceholder,
  imagePlaceholder,
  proposalPdf
};

const sponsorModules: RoomModule[] = [
  {
    id: 'sponsor-01',
    type: 'sponsor-booth',
    title: 'Official Apparel Booth',
    subtitle: 'Product showcase, lead capture, dan campaign wall.',
    accent: '#e2384f',
    asset: imagePlaceholder,
    action: 'show-info'
  },
  {
    id: 'sponsor-02',
    type: 'sponsor-booth',
    title: 'Bank Partner Lounge',
    subtitle: 'Voucher event, loyalty program, dan transaksi digital.',
    accent: '#1f5a96',
    asset: imagePlaceholder,
    action: 'show-info'
  },
  {
    id: 'sponsor-03',
    type: 'sponsor-booth',
    title: 'Sports Tech Showcase',
    subtitle: 'Demo produk, engagement counter, dan request meeting.',
    accent: '#d99125',
    asset: imagePlaceholder,
    action: 'show-info'
  }
];

export const floorDefinitions: FloorDefinition[] = [
  {
    id: 'main-lobby',
    number: 0,
    label: 'Main Lobby',
    shortLabel: 'Lobby',
    template: 'lobby',
    theme: redTheme,
    headline: 'The Virtual Home of Indonesian Basketball',
    description:
      'Atrium publik untuk sambutan, peta gedung, agenda pertandingan, resepsionis AI, marketplace, galeri, dan akses cepat ke lantai lain.',
    modules: [
      {
        id: 'welcome-video',
        type: 'video-wall',
        title: 'Video Sambutan',
        subtitle: 'Area video pembuka untuk pesan Ketua Umum atau campaign resmi.',
        asset: videoPlaceholder,
        action: 'show-info'
      },
      {
        id: 'proposal-kiosk',
        type: 'pdf-kiosk',
        title: 'Proposal Deck',
        subtitle: 'Placeholder materi PDF untuk proposal PERBASI Tower.',
        asset: proposalPdf,
        action: 'open-pdf'
      },
      {
        id: 'reception-ai',
        type: 'reception',
        title: 'Resepsionis AI',
        subtitle: 'Titik bantuan untuk tanya agenda, lokasi ruangan, dan informasi event.',
        action: 'show-info'
      },
      {
        id: 'gallery',
        type: 'gallery',
        title: 'PERBASI Gallery',
        subtitle: 'Museum digital sejarah basket Indonesia, hall of fame, arsip timnas, foto, video, dan trofi.',
        asset: imagePlaceholder,
        action: 'show-info'
      },
      {
        id: 'marketplace',
        type: 'marketplace',
        title: 'PERBASI Marketplace',
        subtitle: 'Merchandise resmi, produk sponsor, tiket event, voucher pelatihan, dan produk klub.',
        action: 'show-info'
      }
    ]
  },
  {
    id: 'theater',
    number: 1,
    label: 'PERBASI Theater',
    shortLabel: 'Theater',
    template: 'theater',
    theme: amberTheme,
    headline: 'Live Streaming, Webinar, dan Press Conference',
    description:
      'Ruang auditorium untuk coaching clinic, launching kompetisi, talkshow atlet, dan event publik.',
    modules: [
      {
        id: 'stage-video',
        type: 'video-wall',
        title: 'Main Stage Screen',
        subtitle: 'Placeholder live stream atau video event.',
        asset: videoPlaceholder,
        action: 'show-info'
      },
      {
        id: 'press-proposal',
        type: 'pdf-kiosk',
        title: 'Event Rundown PDF',
        subtitle: 'Kios materi presentasi atau rundown event.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  },
  {
    id: 'corporate-university',
    number: 2,
    label: 'PERBASI Corporate University',
    shortLabel: 'Edu',
    template: 'learning',
    theme: greenTheme,
    headline: 'Modul Edukasi dan Sertifikasi Digital',
    description:
      'Learning hub untuk kepelatihan, sport science, regulasi, webinar, dan sertifikat digital event.',
    modules: [
      {
        id: 'coach-module',
        type: 'learning-pod',
        title: 'Coaching Clinic Pod',
        subtitle: 'Playlist modul, latihan, dan progres peserta.',
        asset: imagePlaceholder,
        action: 'show-info'
      },
      {
        id: 'regulation-pdf',
        type: 'pdf-kiosk',
        title: 'Regulasi & Modul PDF',
        subtitle: 'Placeholder dokumen pembelajaran dan regulasi.',
        asset: proposalPdf,
        action: 'open-pdf'
      },
      {
        id: 'science-pod',
        type: 'learning-pod',
        title: 'Sports Science Lab',
        subtitle: 'Materi fisik, nutrisi, analitik performa, dan recovery.',
        asset: imagePlaceholder,
        action: 'show-info'
      }
    ]
  },
  {
    id: 'media-center',
    number: 3,
    label: 'Media Center',
    shortLabel: 'Media',
    template: 'media',
    theme: blueTheme,
    headline: 'Berita Resmi, Press Kit, dan Dokumentasi',
    description:
      'Pusat media untuk siaran pers, brand guideline, press kit, dokumentasi foto/video, dan kontak media.',
    modules: [
      {
        id: 'press-wall',
        type: 'press-kit',
        title: 'Official Press Kit',
        subtitle: 'Download logo, guideline, foto resmi, dan kontak media.',
        asset: imagePlaceholder,
        action: 'show-info'
      },
      {
        id: 'news-video',
        type: 'video-wall',
        title: 'News Video Wall',
        subtitle: 'Loop highlight, konferensi pers, dan dokumentasi event.',
        asset: videoPlaceholder,
        action: 'show-info'
      },
      {
        id: 'media-pdf',
        type: 'pdf-kiosk',
        title: 'Media Guideline PDF',
        subtitle: 'Placeholder dokumen press release atau brand guideline.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  },
  ...Array.from({ length: 7 }, (_, index): FloorDefinition => {
    const number = index + 4;
    return {
      id: `sponsor-floor-${number}`,
      number,
      label: `Sponsor Floor ${number}`,
      shortLabel: `Sponsor ${number}`,
      template: 'sponsor',
      theme: index % 2 === 0 ? redTheme : blueTheme,
      headline: 'Booth Sponsor, Product Showcase, dan Campaign Room',
      description:
        'Template lantai sponsor reusable. Konten sponsor tinggal diganti melalui data tanpa membuat komponen baru.',
      modules: sponsorModules.map((module, moduleIndex) => ({
        ...module,
        id: `${module.id}-f${number}`,
        title: `${module.title} ${moduleIndex + 1}`
      }))
    };
  }),
  {
    id: 'command-center',
    number: 11,
    label: 'Command Center',
    shortLabel: 'Command',
    template: 'command',
    theme: purpleTheme,
    headline: 'Dashboard Klub, Atlet, Akademi, dan Verifikasi',
    description:
      'Area operasional untuk profil klub, atlet, pelatih, wasit, akademi, pendaftaran, dan layanan verifikasi.',
    modules: [
      {
        id: 'dashboard-club',
        type: 'dashboard',
        title: 'Club & Athlete Dashboard',
        subtitle: 'Kartu data, status verifikasi, dan metrik aktivitas.',
        action: 'show-info'
      },
      {
        id: 'command-docs',
        type: 'pdf-kiosk',
        title: 'Public Report PDF',
        subtitle: 'Placeholder laporan publik dan dokumen kebijakan.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  },
  {
    id: 'province-floor',
    number: 15,
    label: 'Ruang Pengurus Provinsi',
    shortLabel: 'Provinsi',
    template: 'organization',
    theme: greenTheme,
    headline: 'Profil, Kontak, Agenda, Klub Terdaftar, dan Galeri',
    description:
      'Template ruang pengurus yang bisa digunakan untuk provinsi, kota/kabupaten, atau zona regional.',
    modules: [
      {
        id: 'province-office',
        type: 'office-suite',
        title: 'Pengurus Provinsi Suite',
        subtitle: 'Profil organisasi, agenda daerah, direktori klub, dan galeri kegiatan.',
        action: 'show-info'
      },
      {
        id: 'province-gallery',
        type: 'gallery',
        title: 'Provincial Gallery',
        subtitle: 'Dokumentasi event daerah dan arsip prestasi.',
        asset: imagePlaceholder,
        action: 'show-info'
      }
    ]
  },
  {
    id: 'department-data',
    number: 27,
    label: 'Department Floor Data',
    shortLabel: 'Data',
    template: 'department',
    theme: blueTheme,
    headline: 'Departemen Data dan Layanan Digital',
    description:
      'Template department floor untuk SDM, kompetisi, legal, sport science, international relations, dan bidang lain.',
    modules: [
      {
        id: 'data-dashboard',
        type: 'dashboard',
        title: 'National Basketball Data Wall',
        subtitle: 'Metrik klub, atlet, event, ranking, dan publikasi data.',
        action: 'show-info'
      },
      {
        id: 'data-doc',
        type: 'pdf-kiosk',
        title: 'Policy & Dataset PDF',
        subtitle: 'Placeholder dokumen kebijakan, SOP, atau laporan data.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  },
  {
    id: 'executive-office',
    number: 34,
    label: 'Executive Office Floor',
    shortLabel: 'Executive',
    template: 'executive',
    theme: amberTheme,
    headline: 'Ruang Wakil Ketua Umum, Sekjen, dan Bendahara',
    description:
      'Area pimpinan untuk profil, tugas fungsi, program kerja, agenda, dan laporan publik.',
    modules: [
      {
        id: 'executive-suite',
        type: 'office-suite',
        title: 'Executive Briefing Room',
        subtitle: 'Profil pimpinan, agenda prioritas, dan program kerja.',
        action: 'show-info'
      },
      {
        id: 'executive-pdf',
        type: 'pdf-kiosk',
        title: 'Executive Report PDF',
        subtitle: 'Placeholder laporan publik atau kebijakan strategis.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  },
  {
    id: 'presidential-floor',
    number: 35,
    label: 'Presidential Floor',
    shortLabel: 'Ketum',
    template: 'executive',
    theme: redTheme,
    headline: 'Visi Strategis dan Program Prioritas Ketua Umum',
    description:
      'Ruang representatif untuk pesan Ketua Umum, dokumen kebijakan, program prioritas, dan arah strategis.',
    modules: [
      {
        id: 'ketum-video',
        type: 'video-wall',
        title: 'Pesan Ketua Umum',
        subtitle: 'Placeholder video visi strategis.',
        asset: videoPlaceholder,
        action: 'show-info'
      },
      {
        id: 'ketum-pdf',
        type: 'pdf-kiosk',
        title: 'Strategic Policy PDF',
        subtitle: 'Placeholder dokumen kebijakan.',
        asset: proposalPdf,
        action: 'open-pdf'
      }
    ]
  }
];
