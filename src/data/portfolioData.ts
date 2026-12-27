export type IoComponentId =
  | 'io-email'
  | 'io-github'
  | 'io-linkedin'
  | 'io-resume'
  | 'io-instagram'
  | 'io-anon';

export type ComponentId =
  | 'cpu'
  | 'ram-1'
  | 'ram-2'
  | 'ssd'
  | 'bios'
  | 'cmos'
  | 'battery'
  | 'fan'
  | IoComponentId;

export type Language = 'tr' | 'en';

export interface SkillCategory {
  label: string;
  items: string;
  context?: string;
}

export interface SkillGroup {
  bank: string;
  sections: {
    heading?: string;
    categories: SkillCategory[];
  }[];
}

export interface ProjectItem {
  id: string;
  name: string;
  logic: string;
  repoUrl: string;
}

export interface ExperienceItem {
  address: string;
  period: string;
  role: string;
  company: string;
  highlights: string[];
}

export interface EventItem {
  date: string;
  title: string;
  detail: string;
}

export interface CertificateItem {
  year: string;
  title: string;
  issuer: string;
  detail: string;
  credentialUrl?: string;
}

export interface ContactChannel {
  id: IoComponentId;
  port: string;
  shortLabel: string;
  label: string;
  value: string;
  href: string;
}

export interface WorkstationProfile {
  intro: string;
  currentTrainings: { title: string; detail: string }[];
  currentFocus: string[];
}

export const PORTFOLIO_BY_LANG = {
  tr: {
    ui: {
      boardReady: 'ANAKART HAZIR',
      booting: 'BIOS POST // BAŞLATILIYOR',
      snapBackBtn: 'Kapat',
      copied: 'Kopyalandı',
      copy: 'Kopyala',
      downloadCv: 'CV İndir',
      downloaded: 'İndirildi ✓',
      postCodes: {
        cpu: 'C0',
        'ram-1': 'A1',
        'ram-2': 'B1',
        ssd: 'd2',
        bios: 'F1',
        cmos: '3v',
        battery: 'P5',
        'io-email': 'E1',
        'io-github': 'E2',
        'io-linkedin': 'E3',
        'io-resume': 'E4',
        'io-instagram': 'E5',
        'io-anon': 'A0',
        fan: 'Fn',
      } as Record<ComponentId, string>,
    },
    profile: {
      name: 'Mahmut İhsan Avcı',
      subtitle: 'Bilgisayar Mühendisliği 1. Sınıf Öğrencisi',
      location: 'Saraybosna, Bosna-Hersek',
      bio: 'Ben Mahmut İhsan Avcı; Uluslararası Saraybosna Üniversitesi (IUS) ve Marmara Üniversitesi çift diploma programında Bilgisayar Mühendisliği 1. sınıf öğrencisiyim. Günlük hayatta Linux kullanıyorum; sadece işin yazılım tarafında değil, donanım kısmında da yerimi almak istiyorum. Hedefim akademisyen olmak, bu yüzden bir şeyin mantığını anlamakla yetinmeyip onu karşımdakine kolay ve net bir şekilde ifade edebilmeyi öğrenmem gerek falan filan.',
      education: [
        {
          institution: 'Uluslararası Saraybosna Üniversitesi (IUS)',
          degree: 'Bilgisayar Mühendisliği',
          period: 'Devam Ediyor',
        },
        {
          institution: 'Marmara Üniversitesi',
          degree: 'Bilgisayar Mühendisliği',
          period: 'Devam Ediyor',
        },
        {
          institution: 'Bandırma Birey Fen Lisesi',
          degree: '10–11–12. Sınıf',
          period: 'Mezun',
        },
        {
          institution: 'Gerede Fen Lisesi',
          degree: '',
          period: '9. Sınıf',
        },
      ],
      languages: 'Türkçe (Ana Dil) · İngilizce (B2+)',
      focusAreas: ['Öğrenmeye.'],
    },
    ramBanks: {
      'ram-1': {
        bank: 'Birikimim',
        sections: [
          {
            heading: 'Birikimim',
            categories: [
              {
                label: '',
                items: 'Bildiğim tek şey hiçbir şeyi tam bilmediğim.',
                context: '',
              },
            ],
          },
          {
            heading: 'Öğrenmeye Çalıştıklarım',
            categories: [
              {
                label: 'Linux (Pop!_OS & Ubuntu)',
                items: 'Günlük sistem kullanımı, terminal ve temel dosya/süreç yönetimi',
              },
              {
                label: 'Git ve GitHub',
                items: 'Sürüm takibi, düzenli depo yapısı ve açık kaynak paylaşımı',
              },
              {
                label: 'Python ile Pratik Araçlar',
                items: 'Günlük dertleri çözen ufak betikler ve otomasyonlar',
              },
              {
                label: 'Modern C++ ve Bellek Mantığı',
                items: 'İşaretçiler, bellek düzeni ve sistem seviyesinde programlama',
              },
              {
                label: 'Bilgisayar Mimarisi ve Donanım',
                items: 'İşlemci, bellek hiyerarşisi ve dijital mantık',
              },
            ],
          },
        ],
      } as SkillGroup,
      'ram-2': {
        bank: 'Hobilerim',
        sections: [
          {
            categories: [
              {
                label: '',
                items: 'Üşendim, bir ara yaparım.',
              },
            ],
          },
        ],
      } as SkillGroup,
    },
    workstation: {
      intro:
        'Okuldaki derslerle yetinmeyip kendimi sahiden geliştirecek, işin özünü anlatan kaynakların peşine düşüyorum. Öğrendiğim her şeyi bir kenara not alıp üzerine koya koya ilerlemeye çalışıyorum.',
      currentTrainings: [
        {
          title: 'Harvard CS50x',
          detail:
            'İşin mantığını anlatan en iyi eğitimmiş, aynı zamanda sertifikası var; daha ne olsun.',
        },
        {
          title: 'Prof. Onur Mutlu — Dijital Tasarım ve Bilgisayar Mimarisi (ETH Zürich)',
          detail:
            'Sadece yazılım tarafında kalmayıp işlemci, bellek ve donanım katmanının sahiden nasıl çalıştığını en iyi kaynaktan öğrenmek için izliyorum.',
        },
        {
          title: 'Modern C++ ve Linux İşletim Sistemi',
          detail:
            'Düşük seviyeli bellek mantığını ve işletim sisteminin arka planını günlük kullanımda pratiğe dökmek için kendi kendime derinleşiyorum.',
        },
      ],
      currentFocus: [
        'Modern C++ tarafında bellek güvenliği, sahiplik mantığı ve düşük seviyeli yapılar.',
        'Linux süreç yönetimi ve donanım-yazılım arasındaki geçiş katmanı.',
      ],
    } as WorkstationProfile,
    projects: [
      {
        id: 'proj-01',
        name: 'PhotosCrypto',
        logic:
          'Fotoğrafları ve dosyaları doğrudan düz metin bit akışına çevirip saklıyor. Meraklı biri dosyayı açtığında resim değil, anlamsız metin görüyor; şifreyi bilen kişi ise tek hamlede eski hâline geri alıyor.',
        repoUrl: 'https://github.com/hunte-av/PhotosCrypto',
      },
      {
        id: 'proj-02',
        name: 'antigravity-cockpit',
        logic:
          'Yeni bir bilgisayara geçince tüm kuralları, yetenekleri ve çalışma alışkanlıklarını tek tek baştan kurma derdini bitirmek için yaptım. Bütün çalışma düzenini tek seferde ayağa kaldırıyor.',
        repoUrl: 'https://github.com/hunte-av/antigravity-cockpit',
      },
      {
        id: 'proj-03',
        name: 'son-skills',
        logic:
          'Günlük çalışırken kullandığım güncel yetenek ve eklenti paketlerinin en son, derli toplu hâlini bir arada tuttuğum güncel çalışma deposu.',
        repoUrl: 'https://github.com/hunte-av/son-skills',
      },
      {
        id: 'proj-04',
        name: 'antigravity-ss-cleaner',
        logic:
          'Birine ekran görüntüsü atınca masaüstü kısa sürede çöplüğe dönüyor. Bu ufak araç gönderilen ekran görüntülerini fark edip sessizce çöp kutusuna taşıyor, ortalık hep temiz kalıyor.',
        repoUrl: 'https://github.com/hunte-av/antigravity-ss-cleaner',
      },
      {
        id: 'proj-05',
        name: 'antigravity-quota-reset',
        logic:
          'Yoğun çalışırken dolan kullanım kotasını takip edip zamanı geldiğinde yenileme işini yormadan halleden pratik bir yardımcı araç.',
        repoUrl: 'https://github.com/hunte-av/antigravity-quota-reset',
      },
      {
        id: 'proj-06',
        name: 'ens101-rocket-roadmap',
        logic:
          'Okuldaki roket simülasyonu projesinde kimin hangi aşamada kaldığını, neyin bittiğini ve sıradaki adımı tek bakışta görmek için çıkardığımız yol haritası.',
        repoUrl: 'https://github.com/hunte-av/ens101-rocket-roadmap',
      },
      {
        id: 'proj-07',
        name: 'turkce-belagat-uslup',
        logic:
          'Yapay zekânın çeviri kokan yavan Türkçesi yerine, klasik kaynakların temiz, duru ve oturaklı dilini yakalamak için hazırladığım üslup rehberi.',
        repoUrl: 'https://github.com/hunte-av/turkce-belagat-uslup',
      },
    ] as ProjectItem[],
    experience: [
      {
        address: '0xFFFF_0001',
        period: 'Aktif',
        role: 'Bosna-Hersek Öğrenci Elçisi',
        company: 'Teknopark İstanbul',
        highlights: [
          'Teknopark İstanbul’un girişimcilik ve teknoloji ekosistemini Bosna-Hersek’te ve üniversite topluluklarında temsil ediyorum.',
        ],
      },
      {
        address: '0xFFFF_0002',
        period: 'Aktif',
        role: 'Kurucu Ortak & Başkan Yardımcısı',
        company: 'IUS Engineering Club (IEC)',
        highlights: [
          'Hem sosyalliği hem de ufak tefek projeleri aynı anda geliştirdiğimiz bir yapı kurmaya çalışıyoruz.',
        ],
      },
    ] as ExperienceItem[],
    events: [
      {
        date: '18–19–20 Aralık 2026',
        title: 'Futures Leaders Summit (FLS 2026) — Saraybosna',
        detail: 'BH Futures Foundation tarafından düzenlenen mühendislik, yapay zekâ ve liderlik zirvesine katıldım.',
      },
      {
        date: '3 Aralık 2026',
        title: 'IUS Engineering Club — Marshmallow Challenge',
        detail: 'Kulübün IUS kampüsündeki ilk tanışma ve mühendislik etkinliğini organize ettik.',
      },
      {
        date: '15–16 Ekim 2026',
        title: 'Kiss the Future AI Summit — Saraybosna',
        detail: 'Saraybosna’daki yapay zekâ zirvesine ve Teknopark İstanbul / Cube Incubation oturumuna katıldım.',
      },
    ] as EventItem[],
    certificates: [
      {
        year: 'Aralık 2026',
        title: 'Futures Leaders Summit 2026 — Katılım Sertifikası',
        issuer: 'BH Futures Foundation',
        detail: '18–20 Aralık 2026, Saraybosna, Bosna-Hersek · Aktif Katılım',
        credentialUrl: './certificates/FLS-2026-Mahmut-Ihsan-Avci.pdf',
      },
      {
        year: 'Aralık 2026',
        title: 'Linux Unhatched',
        issuer: 'Cisco',
        detail: 'Belge No: 6838a1d7-edd7-479f-a29a-48a97578b764',
        credentialUrl: 'https://www.credly.com/badges/6838a1d7-edd7-479f-a29a-48a97578b764/public_url',
      },
      {
        year: 'Aralık 2026',
        title: 'Marshmallow Event Organizer',
        issuer: 'IUS Engineering Club',
        detail: 'Belge No: IEC-2026-U4HUQ8QA',
      },
      {
        year: 'Ekim 2026',
        title: 'Introduction to Generative AI',
        issuer: 'Google Cloud Skills Boost',
        detail: '',
        credentialUrl: 'https://www.skills.google/public_profiles/729af4d0-a134-4b72-a267-20503f6995a8',
      },
    ] as CertificateItem[],
    certificatesEmptyNote:
      'GitHub deposunda kayıtlı sertifika dosyası bulunamadı; aldığım resmî sertifikalar buraya sırayla eklenecek.',
    contacts: [
      {
        id: 'io-email',
        port: 'USB-C 01',
        shortLabel: 'MAIL',
        label: 'E-Posta',
        value: 'mahmut.ihsanavcii@gmail.com',
        href: 'mailto:mahmut.ihsanavcii@gmail.com',
      },
      {
        id: 'io-github',
        port: 'USB-C 02',
        shortLabel: 'GITHUB',
        label: 'GitHub',
        value: 'github.com/hunte-av',
        href: 'https://github.com/hunte-av',
      },
      {
        id: 'io-linkedin',
        port: 'USB-C 03',
        shortLabel: 'LINKEDIN',
        label: 'LinkedIn',
        value: 'linkedin.com/in/mahmut-ihsan-avci',
        href: 'https://www.linkedin.com/in/mahmut-ihsan-avci/',
      },
      {
        id: 'io-resume',
        port: 'HDMI 2.1',
        shortLabel: 'INSTAGRAM',
        label: 'Instagram',
        value: 'instagram.com/mahmut.avci',
        href: 'https://www.instagram.com/mahmut.avci/',
      },
    ] as ContactChannel[],
    battery: {
      mode: 'Staj ve Güzel Projelere Açığım',
      timezone: 'Saraybosna · Türkiye · Uzaktan',
      workTypes: ['Sistem / C++ Stajı', 'Açık Kaynak İş Birliği', 'Ortak Mühendislik Projeleri'],
      summary:
        'Kafama yatan yazılım ve sistem stajlarına, birlikte bir şeyler üretebileceğimiz açık kaynak işlere her zaman açığım.',
    },
  },

  en: {
    ui: {
      boardReady: 'PCB READY',
      booting: 'BIOS POST // INITIALIZING',
      snapBackBtn: 'Close',
      copied: 'Copied',
      copy: 'Copy',
      downloadCv: 'Download CV',
      downloaded: 'Downloaded ✓',
      postCodes: {
        cpu: 'C0',
        'ram-1': 'A1',
        'ram-2': 'B1',
        ssd: 'd2',
        bios: 'F1',
        cmos: '3v',
        battery: 'P5',
        'io-email': 'E1',
        'io-github': 'E2',
        'io-linkedin': 'E3',
        'io-resume': 'E4',
        'io-instagram': 'E5',
        'io-anon': 'A0',
        fan: 'Fn',
      } as Record<ComponentId, string>,
    },
    profile: {
      name: 'Mahmut İhsan Avcı',
      subtitle: 'Computer Engineering Freshman (1st Year)',
      location: 'Sarajevo, Bosnia and Herzegovina',
      bio: 'I’m Mahmut İhsan Avcı, a 1st-year Computer Engineering student in the International University of Sarajevo (IUS) and Marmara University dual-diploma program. I daily-drive Linux and want to find my place not just on the software side, but in hardware as well. My goal is to become an academic — so understanding how things work isn’t enough on its own; I also need to learn how to explain them clearly and simply to others and all that.',
      education: [
        {
          institution: 'International University of Sarajevo (IUS)',
          degree: 'Computer Engineering',
          period: 'Ongoing',
        },
        {
          institution: 'Marmara University',
          degree: 'Computer Engineering',
          period: 'Ongoing',
        },
        {
          institution: 'Bandırma Birey Science High School',
          degree: 'Grades 10–12',
          period: 'Graduated',
        },
        {
          institution: 'Gerede Science High School',
          degree: '',
          period: 'Grade 9',
        },
      ],
      languages: 'Turkish (Native) · English (B2+)',
      focusAreas: ['Learning.'],
    },
    ramBanks: {
      'ram-1': {
        bank: 'What I Know',
        sections: [
          {
            heading: 'What I Know',
            categories: [
              {
                label: '',
                items: 'The only thing I know is that I don’t fully know anything yet.',
                context: '',
              },
            ],
          },
          {
            heading: 'Currently Learning',
            categories: [
              {
                label: 'Linux (Pop!_OS & Ubuntu)',
                items: 'Daily-driver workflows, terminal & core file/process habits',
              },
              {
                label: 'Git & GitHub',
                items: 'Version control, clean repositories & open-source sharing',
              },
              {
                label: 'Python Utilities',
                items: 'Small everyday scripts and practical automations',
              },
              {
                label: 'Modern C++ & Memory Model',
                items: 'Pointers, memory layout & systems-level programming',
              },
              {
                label: 'Computer Architecture & Hardware',
                items: 'CPUs, memory hierarchy & digital logic',
              },
            ],
          },
        ],
      } as SkillGroup,
      'ram-2': {
        bank: 'Hobbies',
        sections: [
          {
            categories: [
              {
                label: '',
                items: 'Felt lazy, will do it sometime.',
              },
            ],
          },
        ],
      } as SkillGroup,
    },
    workstation: {
      intro:
        'Instead of stopping at classroom lectures, I track down solid courses and lectures that actually explain how things work under the hood, building my understanding step by step.',
      currentTrainings: [
        {
          title: 'Harvard CS50x',
          detail:
            'Known as the best course for actually learning how things work under the hood, and it also comes with a certificate — what more could you ask for.',
        },
        {
          title: 'Prof. Onur Mutlu — Digital Design & Computer Architecture (ETH Zürich)',
          detail:
            'Watching his lectures to understand how CPUs, memory, and hardware actually work straight from one of the best sources.',
        },
        {
          title: 'Modern C++ & Linux OS Internals',
          detail:
            'Self-directed practice putting low-level memory logic and OS internals to work in daily Linux use.',
        },
      ],
      currentFocus: [
        'Modern C++ memory safety, ownership patterns, and low-level structures.',
        'Linux process scheduling and the hardware-software boundary.',
      ],
    } as WorkstationProfile,
    projects: [
      {
        id: 'proj-01',
        name: 'PhotosCrypto',
        logic:
          'Turns photos and files directly into plain-text bit streams. Anyone snooping just sees meaningless text, while the person with the key restores the original file cleanly.',
        repoUrl: 'https://github.com/hunte-av/PhotosCrypto',
      },
      {
        id: 'proj-02',
        name: 'antigravity-cockpit',
        logic:
          'Built to stop setting up my entire dev ruleset and tools from scratch every time I switch machines. Brings up the whole workspace in one go.',
        repoUrl: 'https://github.com/hunte-av/antigravity-cockpit',
      },
      {
        id: 'proj-03',
        name: 'son-skills',
        logic:
          'My up-to-date working repository keeping the latest curated skills and plugin packs neatly organized in one place.',
        repoUrl: 'https://github.com/hunte-av/son-skills',
      },
      {
        id: 'proj-04',
        name: 'antigravity-ss-cleaner',
        logic:
          'Sharing screenshots quickly turns the desktop into a mess. This little tool notices sent screenshots and quietly moves them to Trash.',
        repoUrl: 'https://github.com/hunte-av/antigravity-ss-cleaner',
      },
      {
        id: 'proj-05',
        name: 'antigravity-quota-reset',
        logic:
          'A small helper utility that tracks usage quota during long work sessions and simplifies resetting when it is time.',
        repoUrl: 'https://github.com/hunte-av/antigravity-quota-reset',
      },
      {
        id: 'proj-06',
        name: 'ens101-rocket-roadmap',
        logic:
          'A clear milestone roadmap we built for our university rocket simulation project so everyone sees what is done and what comes next.',
        repoUrl: 'https://github.com/hunte-av/ens101-rocket-roadmap',
      },
      {
        id: 'proj-07',
        name: 'turkce-belagat-uslup',
        logic:
          'A writing style guide built to replace stiff, translation-like AI Turkish with clean, natural, classical Turkish phrasing.',
        repoUrl: 'https://github.com/hunte-av/turkce-belagat-uslup',
      },
    ] as ProjectItem[],
    experience: [
      {
        address: '0xFFFF_0001',
        period: 'Active',
        role: 'Bosnia and Herzegovina Student Ambassador',
        company: 'Teknopark İstanbul',
        highlights: [
          'Represents Teknopark İstanbul’s entrepreneurship and technology ecosystem in Bosnia and Herzegovina and across university communities.',
        ],
      },
      {
        address: '0xFFFF_0002',
        period: 'Active',
        role: 'Co-Founder & Vice President',
        company: 'IUS Engineering Club (IEC)',
        highlights: [
          'We are building a space where we keep socializing alive while working on small projects together.',
        ],
      },
    ] as ExperienceItem[],
    events: [
      {
        date: 'Dec 18–19–20, 2026',
        title: 'Futures Leaders Summit (FLS 2026) — Sarajevo',
        detail: 'Attended BH Futures Foundation’s annual engineering, AI, and leadership summit in Sarajevo.',
      },
      {
        date: 'Dec 3, 2026',
        title: 'IUS Engineering Club — Marshmallow Challenge',
        detail: 'Organized the club’s inaugural engineering welcome event on the IUS campus.',
      },
      {
        date: 'Oct 15–16, 2026',
        title: 'Kiss the Future AI Summit — Sarajevo',
        detail: 'Attended the AI summit in Sarajevo including the Teknopark İstanbul / Cube Incubation session.',
      },
    ] as EventItem[],
    certificates: [
      {
        year: 'Dec 2026',
        title: 'Futures Leaders Summit 2026 — Certificate of Appreciation',
        issuer: 'BH Futures Foundation',
        detail: 'Dec 18–20, 2026, Sarajevo, Bosnia and Herzegovina · Active Participation',
        credentialUrl: './certificates/FLS-2026-Mahmut-Ihsan-Avci.pdf',
      },
      {
        year: 'Dec 2026',
        title: 'Linux Unhatched',
        issuer: 'Cisco',
        detail: 'Credential ID: 6838a1d7-edd7-479f-a29a-48a97578b764',
        credentialUrl: 'https://www.credly.com/badges/6838a1d7-edd7-479f-a29a-48a97578b764/public_url',
      },
      {
        year: 'Dec 2026',
        title: 'Marshmallow Event Organizer',
        issuer: 'IUS Engineering Club',
        detail: 'Credential ID: IEC-2026-U4HUQ8QA',
      },
      {
        year: 'Oct 2026',
        title: 'Introduction to Generative AI',
        issuer: 'Google Cloud Skills Boost',
        detail: '',
        credentialUrl: 'https://www.skills.google/public_profiles/729af4d0-a134-4b72-a267-20503f6995a8',
      },
    ] as CertificateItem[],
    certificatesEmptyNote:
      'No certificate list found in public GitHub repos yet; official earned certificates will be added here.',
    contacts: [
      {
        id: 'io-email',
        port: 'USB-C 01',
        shortLabel: 'MAIL',
        label: 'Email',
        value: 'mahmut.ihsanavcii@gmail.com',
        href: 'mailto:mahmut.ihsanavcii@gmail.com',
      },
      {
        id: 'io-github',
        port: 'USB-C 02',
        shortLabel: 'GITHUB',
        label: 'GitHub',
        value: 'github.com/hunte-av',
        href: 'https://github.com/hunte-av',
      },
      {
        id: 'io-linkedin',
        port: 'USB-C 03',
        shortLabel: 'LINKEDIN',
        label: 'LinkedIn',
        value: 'linkedin.com/in/mahmut-ihsan-avci',
        href: 'https://www.linkedin.com/in/mahmut-ihsan-avci/',
      },
      {
        id: 'io-resume',
        port: 'HDMI 2.1',
        shortLabel: 'INSTAGRAM',
        label: 'Instagram',
        value: 'instagram.com/mahmut.avci',
        href: 'https://www.instagram.com/mahmut.avci/',
      },
    ] as ContactChannel[],
    battery: {
      mode: 'Open to Internships & Solid Projects',
      timezone: 'Sarajevo · Turkey · Remote',
      workTypes: ['Systems / C++ Internship', 'Open-Source Collaboration', 'Joint Engineering Builds'],
      summary:
        'Always open to good systems/software internships and hands-on open-source collaborations.',
    },
  },
} as const;
