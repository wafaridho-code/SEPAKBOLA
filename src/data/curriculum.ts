export type ModuleKey = 'pengantar' | 'menendang' | 'menggiring' | 'menghentikan' | 'evaluasi';

export type TechniqueCategory = 'menendang' | 'menggiring' | 'menghentikan';

export type TechniqueId =
  | 'kick_inside'
  | 'kick_instep'
  | 'kick_outside'
  | 'dribble_inside'
  | 'dribble_instep'
  | 'dribble_outside'
  | 'trap_inside'
  | 'trap_sole'
  | 'trap_thigh';

export type ContactZoneType = 'inside' | 'instep' | 'outside' | 'sole' | 'thigh';

export interface TechniqueStage {
  id: 'sikap_awal' | 'pelaksanaan' | 'gerak_lanjutan';
  number: string;
  title: string;
  startT: number;
  endT: number;
  focusT: number;
  summary: string;
  keyPoints: string[];
  commonMistake: string;
  narrationText: string;
}

export interface TechniqueSpec {
  id: TechniqueId;
  category: TechniqueCategory;
  title: string;
  shortTitle: string;
  subtitle: string;
  contactZone: ContactZoneType;
  contactLabel: string;
  footAngleLabel: string;
  supportFootDistance: string;
  ballTrajectoryLabel: string;
  posterImage: string;
  goal: string;
  stages: TechniqueStage[];
  checklist: string[];
  videoDurationSec: number;
}

export interface QuizQuestion {
  id: number;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const HERO_PITCH_IMAGE = '/src/assets/images/hero_sepakbola_pitch_1795917195782.jpg';
export const POSTER_PASSING_IMAGE = '/src/assets/images/poster_passing_technique_1795917196480.jpg';
export const POSTER_DRIBBLING_IMAGE = '/src/assets/images/poster_dribbling_cones_1795917195708.jpg';

export const LEARNING_OBJECTIVES = [
  {
    code: 'TP 8.1',
    title: 'Menendang Bola (Passing & Shooting)',
    description:
      'Menganalisis dan mempraktikkan variasi menendang bola menggunakan kaki bagian dalam, punggung kaki, dan kaki bagian luar dengan koordinasi kaki tumpu yang tepat.'
  },
  {
    code: 'TP 8.2',
    title: 'Menggiring Bola (Dribbling)',
    description:
      'Mengontrol laju bola sambil bergerak melewati rintangan menggunakan sentuhan halus kaki bagian dalam, punggung kaki, dan kaki bagian luar.'
  },
  {
    code: 'TP 8.3',
    title: 'Menghentikan Bola (Controlling)',
    description:
      'Meredam energi pantul bola datar maupun lambung menggunakan kaki bagian dalam, telapak kaki, dan paha agar siap dilanjutkan ke umpan berikutnya.'
  }
];

export const WARMUP_STEPS = [
  {
    step: '01',
    title: 'Peregangan Dinamis Sendi Engkel & Pinggul',
    duration: '3 Menit',
    detail: 'Putar pergelangan kaki ke dalam dan ke luar (10x tiap kaki), lanjutkan ayunan tungkai depan-belakang untuk mencegah cedera engkel dan hamstring.'
  },
  {
    step: '02',
    title: 'Jogging Ringan & Langkah Samping (Side Shuffle)',
    duration: '4 Menit',
    detail: 'Lari santai mengelilingi setengah lapangan diselingi langkah menyamping untuk mengaktifkan koordinasi keseimbangan kaki tumpu.'
  },
  {
    step: '03',
    title: 'Sentuhan Bola Statis (Toe Taps & Tick-Tock)',
    duration: '3 Menit',
    detail: 'Sentuh bagian atas bola bergantian kiri-kanan dan pantulkan bola perlahan di antara kedua kaki bagian dalam sebelum masuk ke teknik inti.'
  }
];

export const TECHNIQUES: TechniqueSpec[] = [
  // =========================================================
  // 1. MENENDANG BOLA
  // =========================================================
  {
    id: 'kick_inside',
    category: 'menendang',
    title: 'Menendang dengan Kaki Bagian Dalam',
    shortTitle: 'Kaki Bagian Dalam',
    subtitle: 'Umpan datar jarak pendek dan menengah dengan akurasi tinggi',
    contactZone: 'inside',
    contactLabel: 'Sisi lengkung dalam kaki (arch)',
    footAngleLabel: '90° terbuka keluar',
    supportFootDistance: '10–15 cm di samping bola',
    ballTrajectoryLabel: 'Datar menyusur rumput',
    posterImage: POSTER_PASSING_IMAGE,
    goal: 'Menghasilkan operan (passing) akurat ke rekan satu tim karena bidang perkenaan kaki yang lebar dan stabil.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.34,
        focusT: 0.22,
        summary: 'Berdiri menghadap arah sasaran, kaki tumpu diletakkan sejajar di samping bola dengan lutut sedikit ditekuk.',
        keyPoints: [
          'Kaki tumpu berada 10–15 cm di sebelah bola, ujung kaki mengarah lurus ke target.',
          'Pergelangan kaki tendang diputar keluar hingga membentuk sudut 90° dan dikunci kuat.',
          'Kedua lengan direntangkan ringan di samping badan untuk menjaga keseimbangan.'
        ],
        commonMistake: 'Meletakkan kaki tumpu terlalu jauh di belakang bola sehingga tubuh condong ke belakang dan bola melambung.',
        narrationText: 'Tahap satu, sikap awal. Letakkan kaki tumpu di samping bola menghadap sasaran, lalu putar kaki tendang keluar sembilan puluh derajat.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.34,
        endT: 0.7,
        focusT: 0.54,
        summary: 'Ayunkan kaki tendang dari pangkal paha ke depan dan kenakan bagian tengah belakang bola dengan sisi dalam kaki.',
        keyPoints: [
          'Pandangan terfokus ke titik tengah bola sesaat sebelum perkenaan.',
          'Engkel tetap terkunci kaku saat kaki bagian dalam menyentuh pusat bola.',
          'Bahu sedikit condong ke depan agar laju bola tetap datar menyusur tanah.'
        ],
        commonMistake: 'Pergelangan kaki lemas saat menyentuh bola sehingga umpan berbelok dan kehilangan tenaga.',
        narrationText: 'Tahap dua, pelaksanaan. Ayunkan kaki dari pangkal paha dan tendang tepat di bagian tengah bola dengan engkel terkunci.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Follow-Through)',
        startT: 0.7,
        endT: 1,
        focusT: 0.85,
        summary: 'Biarkan kaki tendang terus mengayun ke arah sasaran mengikuti laju bola sebelum menapak kembali ke tanah.',
        keyPoints: [
          'Ayunan kaki tidak langsung dihentikan mendadak setelah menyentuh bola.',
          'Berat badan berpindah mulus ke kaki depan mengikuti arah umpan.',
          'Segera kembali ke posisi siap bergerak untuk mendukung permainan tim.'
        ],
        commonMistake: 'Menarik kaki langsung setelah menendang (menusuk bola) sehingga arah bola tidak stabil.',
        narrationText: 'Tahap tiga, gerak lanjutan. Lanjutkan ayunan kaki ke arah sasaran untuk menjaga akurasi dan kestabilan umpan.'
      }
    ],
    checklist: [
      'Kaki tumpu sejajar 10–15 cm di samping bola mengarah ke sasaran.',
      'Engkel kaki tendang diputar 90° dan terkunci saat perkenaan.',
      'Bola meluncur datar lurus menuju target tanpa melambung tinggi.'
    ]
  },
  {
    id: 'kick_instep',
    category: 'menendang',
    title: 'Menendang dengan Punggung Kaki',
    shortTitle: 'Punggung Kaki',
    subtitle: 'Tembakan keras ke gawang (shooting) dan umpan jarak jauh',
    contactZone: 'instep',
    contactLabel: 'Punggung kaki (tali sepatu)',
    footAngleLabel: 'Ujung jari kaki menunjuk ke bawah',
    supportFootDistance: '15 cm di samping bola',
    ballTrajectoryLabel: 'Cepat mendatar atau melambung bertenaga',
    posterImage: POSTER_PASSING_IMAGE,
    goal: 'Menghasilkan tenaga maksimal dan kecepatan bola tinggi untuk tembakan ke arah gawang atau umpan lambung jauh.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.34,
        focusT: 0.22,
        summary: 'Ambil awalan langkah agak serong sekitar 30°, condongkan tubuh sedikit ke depan dengan lutut kaki tumpu ditekuk.',
        keyPoints: [
          'Kaki tumpu menapak mantap di samping bola agar ruang ayun punggung kaki leluasa.',
          'Tungkai kaki tendang ditarik jauh ke belakang dari sendi panggul dan lutut.',
          'Ujung jari kaki tendang diarahkan ke bawah (plantar flexion) sehingga tali sepatu menghadap bola.'
        ],
        commonMistake: 'Jari kaki mengarah ke atas sehingga ujung sepatu mencongkel bagian bawah bola atau tersangkut rumput.',
        narrationText: 'Tahap satu, sikap awal. Tarik tungkai ke belakang dan luruskan punggung kaki dengan ujung jari menunjuk ke bawah.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.34,
        endT: 0.7,
        focusT: 0.54,
        summary: 'Lecutkan tungkai bawah ke depan dan hantam bagian tengah bola menggunakan area tali sepatu.',
        keyPoints: [
          'Lutut kaki tendang berada tepat di atas bola saat momen tumbukan.',
          'Perkenaan tepat pada punggung kaki penuh agar transfer energi optimal.',
          'Tubuh sedikit condong ke depan untuk mencegah tembakan melambung terlalu tinggi.'
        ],
        commonMistake: 'Menendang dengan ujung jari sepatu (cocor) yang membuat arah tendangan tidak terkendali.',
        narrationText: 'Tahap dua, pelaksanaan. Lecutkan tungkai dan hantam bagian tengah bola menggunakan punggung kaki penuh.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Follow-Through)',
        startT: 0.7,
        endT: 1,
        focusT: 0.85,
        summary: 'Lanjutkan ayunan kaki hingga terangkat ke depan dan mendarat pada kaki tendang setelah tolakan kuat.',
        keyPoints: [
          'Pinggul berputar mengikuti arah tembakan agar gaya dorong maksimal.',
          'Kaki tumpu boleh terangkat ringan saat momentum tembakan sangat kuat.',
          'Mendarat dengan lutut mengeper untuk meredam benturan sendi.'
        ],
        commonMistake: 'Tubuh terjatuh ke belakang setelah menendang karena kurang condong ke depan.',
        narrationText: 'Tahap tiga, gerak lanjutan. Teruskan ayunan tungkai ke depan dan mendarat dengan seimbang mengikuti arah tembakan.'
      }
    ],
    checklist: [
      'Posisi badan condong ke depan dan lutut berada di atas bola saat kontak.',
      'Perkenaan tepat pada punggung kaki (area tali sepatu), bukan ujung jari.',
      'Tendangan bertenaga dengan arah lurus menuju sasaran gawang.'
    ]
  },
  {
    id: 'kick_outside',
    category: 'menendang',
    title: 'Menendang dengan Kaki Bagian Luar',
    shortTitle: 'Kaki Bagian Luar',
    subtitle: 'Umpan terobosan menyamping dan tembakan berputaran melengkung',
    contactZone: 'outside',
    contactLabel: 'Sisi luar punggung kaki',
    footAngleLabel: 'Diputar masuk 35°–45°',
    supportFootDistance: '15–20 cm di samping bola',
    ballTrajectoryLabel: 'Melengkung keluar (spin)',
    posterImage: POSTER_PASSING_IMAGE,
    goal: 'Mengirim umpan cepat ke sisi luar tanpa mengubah arah hadap badan secara penuh serta menghasilkan efek bola melengkung.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.34,
        focusT: 0.22,
        summary: 'Posisikan kaki tumpu sedikit lebih jauh di samping bola agar kaki tendang leluasa memutar ke dalam.',
        keyPoints: [
          'Kaki tumpu diletakkan agak serong di samping belakang bola.',
          'Pergelangan kaki tendang diputar ke dalam (inversi) dan jari kaki mengarah ke bawah.',
          'Bahu sedikit miring ke sisi kaki tumpu untuk menciptakan ruang ayun.'
        ],
        commonMistake: 'Kaki tumpu terlalu rapat dengan bola sehingga kaki tendang terhambat saat memutar ke dalam.',
        narrationText: 'Tahap satu, sikap awal. Beri jarak kaki tumpu sedikit lebih lebar, lalu putar pergelangan kaki tendang ke arah dalam.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.34,
        endT: 0.7,
        focusT: 0.54,
        summary: 'Ayunkan kaki menyilang ringan dan sentuh sisi samping-tengah bola dengan kaki bagian luar.',
        keyPoints: [
          'Gunakan sisi luar di dekat kelingking kaki hingga punggung kaki luar.',
          'Sentuhan pada sisi agak samping bola menghasilkan putaran melengkung (curve).',
          'Pertahankan kunci engkel agar dorongan bola tetap tajam.'
        ],
        commonMistake: 'Menyentuh bola terlalu bawah sehingga bola hanya berputar di tempat tanpa kecepatan maju.',
        narrationText: 'Tahap dua, pelaksanaan. Ayunkan kaki menyilang ringan dan dorong sisi samping bola menggunakan kaki bagian luar.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Follow-Through)',
        startT: 0.7,
        endT: 1,
        focusT: 0.85,
        summary: 'Biarkan kaki menyilang ke depan tubuh secara alami sambil menjaga keseimbangan lengan.',
        keyPoints: [
          'Tungkai mengikuti lintasan lengkung ayunan kaki ke sisi berlawanan.',
          'Lengan membantu mengimbangi rotasi pinggul.',
          'Pandangan memantau arah lengkungan bola ke rekan setim.'
        ],
        commonMistake: 'Menghentikan ayunan terlalu cepat sehingga kehilangan efek putaran bola.',
        narrationText: 'Tahap tiga, gerak lanjutan. Biarkan kaki mengayun menyilang secara alami mengikuti putaran bola.'
      }
    ],
    checklist: [
      'Pergelangan kaki diputar ke dalam dan terkunci mantap.',
      'Jarak kaki tumpu cukup lebar sehingga ayunan tidak terhalang.',
      'Bola meluncur dengan putaran ringan ke arah sudut luar.'
    ]
  },

  // =========================================================
  // 2. MENGGIRING BOLA
  // =========================================================
  {
    id: 'dribble_inside',
    category: 'menggiring',
    title: 'Menggiring dengan Kaki Bagian Dalam',
    shortTitle: 'Kaki Bagian Dalam',
    subtitle: 'Kontrol bola rapat di area sempit dengan perubahan arah cepat',
    contactZone: 'inside',
    contactLabel: 'Sisi dalam kaki (sentuhan berulang)',
    footAngleLabel: 'Terbuka ringan 45° saat menyentuh',
    supportFootDistance: 'Langkah pendek menjaga bola dekat',
    ballTrajectoryLabel: 'Zig-zag terkontrol dekat kaki',
    posterImage: POSTER_DRIBBLING_IMAGE,
    goal: 'Membawa bola tetap dalam jangkauan tubuh (maksimal satu langkah) sambil berkelok melewati rintangan atau lawan.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.3,
        focusT: 0.18,
        summary: 'Berdiri di belakang bola dengan lutut sedikit ditekuk, badan condong ke depan, dan pandangan terbagi antara bola dan jalur.',
        keyPoints: [
          'Titik berat badan rendah dengan kedua lutut lentur.',
          'Pandangan tidak terpaku terus ke bawah; lakukan sapuan pandangan (scanning) ke depan.',
          'Kedua lengan siap menjaga keseimbangan tubuh.'
        ],
        commonMistake: 'Badan terlalu tegak dan kepala menunduk terus sehingga tidak melihat posisi rintangan atau teman.',
        narrationText: 'Tahap satu, sikap awal. Rendahkan pusat gravitasi tubuh dengan lutut lentur dan arahkan pandangan ke depan.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.3,
        endT: 0.78,
        focusT: 0.55,
        summary: 'Dorong bola perlahan dengan kaki bagian dalam tiap langkah pendek agar bola selalu bergulir di depan kaki.',
        keyPoints: [
          'Sentuh bola secara lembut (bukan menendang) pada bagian tengah belakang bola.',
          'Gunakan irama langkah pendek bergantian kanan dan kiri saat melewati kun (cone).',
          'Jaga jarak bola sekitar 30–50 cm di depan kaki.'
        ],
        commonMistake: 'Dorongan bola terlalu keras sehingga bola meluncur jauh dan lepas dari penguasaan.',
        narrationText: 'Tahap dua, pelaksanaan. Dorong bola dengan sentuhan halus kaki bagian dalam sambil bergerak zig-zag melewati rintangan.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Kontrol Akhir)',
        startT: 0.78,
        endT: 1,
        focusT: 0.9,
        summary: 'Kendalikan kecepatan langkah saat keluar dari rintangan agar siap mengoper atau menembak.',
        keyPoints: [
          'Hentikan atau perlambat laju bola dengan sentuhan pendek di ujung lintasan.',
          'Angkat kepala untuk membaca situasi lapangan setelah melewati kun.',
          'Pertahankan keseimbangan tubuh pada posisi siap mengumpan.'
        ],
        commonMistake: 'Kehabisan ruang gerak atau tersandung bola karena langkah kaki mendahului posisi bola.',
        narrationText: 'Tahap tiga, gerak lanjutan. Kontrol laju bola di akhir lintasan dengan posisi tubuh siap mengoper.'
      }
    ],
    checklist: [
      'Jarak bola selalu berada dalam jangkauan satu langkah kaki.',
      'Sentuhan bola lembut dan berirama menggunakan kaki bagian dalam.',
      'Kepala sesekali terangkat mengamati jalur kun di depan.'
    ]
  },
  {
    id: 'dribble_instep',
    category: 'menggiring',
    title: 'Menggiring dengan Punggung Kaki',
    shortTitle: 'Punggung Kaki',
    subtitle: 'Akselerasi kecepatan lari lurus di ruang terbuka',
    contactZone: 'instep',
    contactLabel: 'Punggung kaki (dorongan ritmis ke depan)',
    footAngleLabel: 'Ujung kaki sedikit menunduk saat lari',
    supportFootDistance: 'Ritme lari seimbang di samping-belakang bola',
    ballTrajectoryLabel: 'Lurus cepat sejajar jalur lari',
    posterImage: POSTER_DRIBBLING_IMAGE,
    goal: 'Memindahkan bola secepat mungkin menuju area terbuka dengan ritme lari yang alami dan efisien.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.3,
        focusT: 0.18,
        summary: 'Posisikan tubuh condong ke depan seperti awalan lari sprint ringan dengan bola tepat di depan.',
        keyPoints: [
          'Kaki pendorong bersiap menyentuh bola dengan punggung kaki bagian depan.',
          'Lengan ditekuk sekitar 90° siap mengayun seperti gerakan berlari.',
          'Fokus arah jalur lurus di depan.'
        ],
        commonMistake: 'Tubuh kaku dan lengan menggantung pasif sehingga akselerasi lari lambat.',
        narrationText: 'Tahap satu, sikap awal. Condongkan badan ke depan dan posisikan lengan seperti posisi siap berlari.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.3,
        endT: 0.78,
        focusT: 0.55,
        summary: 'Dorong bola ke depan menggunakan punggung kaki setiap 2–3 langkah lari secara ritmis.',
        keyPoints: [
          'Sentuh bola tepat dengan punggung kaki saat kaki mendarat ke depan.',
          'Sesuaikan kekuatan dorongan dengan kecepatan lari agar bola tidak tertinggal.',
          'Ayunkan lengan secara bergantian menjaga irama sprint terkontrol.'
        ],
        commonMistake: 'Menendang bola terlalu jauh ke depan sehingga tidak terkejar atau direbut lawan.',
        narrationText: 'Tahap dua, pelaksanaan. Dorong bola ke depan dengan punggung kaki secara ritmis mengikuti kecepatan langkah lari.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Transisi)',
        startT: 0.78,
        endT: 1,
        focusT: 0.9,
        summary: 'Perpendek langkah di akhir akselerasi untuk mengunci bola sebelum melakukan tembakan atau umpan.',
        keyPoints: [
          'Kurangi panjang langkah pada dua langkah terakhir.',
          'Posisikan kaki tumpu di samping bola untuk transisi ke teknik berikutnya.',
          'Jaga stabilitas napas dan postur tubuh.'
        ],
        commonMistake: 'Terlalu cepat berhenti mendadak sehingga bola terus menggelinding ke depan.',
        narrationText: 'Tahap tiga, gerak lanjutan. Perpendek langkah di akhir lintasan agar bola tetap dalam penguasaan penuh.'
      }
    ],
    checklist: [
      'Gerakan lari alami dengan ayunan lengan seimbang.',
      'Dorongan punggung kaki ritmis mengikuti laju lari.',
      'Bola tetap dalam kendali saat mengurangi kecepatan di akhir jalur.'
    ]
  },
  {
    id: 'dribble_outside',
    category: 'menggiring',
    title: 'Menggiring dengan Kaki Bagian Luar',
    shortTitle: 'Kaki Bagian Luar',
    subtitle: 'Mengubah arah mendadak dan melindungi bola dari lawan',
    contactZone: 'outside',
    contactLabel: 'Sisi luar kaki dekat kelingking',
    footAngleLabel: 'Jari kaki memutar ringan ke dalam',
    supportFootDistance: 'Kaki tumpu berada di sisi pelindung',
    ballTrajectoryLabel: 'Membelok tajam atau slalom melewati kun',
    posterImage: POSTER_DRIBBLING_IMAGE,
    goal: 'Mengubah arah lari dengan cepat ke sisi luar sekaligus menempatkan tubuh sebagai pelindung antara lawan dan bola.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.3,
        focusT: 0.18,
        summary: 'Lutut ditekuk rendah, kaki pengiring sedikit memutar engkel ke dalam saat mendekati rintangan.',
        keyPoints: [
          'Bahu agak miring mengikuti arah belokan yang direncanakan.',
          'Engkel kaki digerakkan luwes memutar ke dalam.',
          'Jaga bola berada di sisi luar kaki dominan.'
        ],
        commonMistake: 'Kaki terlalu kaku sehingga sentuhan kaki luar terdorong ke depan alih-alih menyamping.',
        narrationText: 'Tahap satu, sikap awal. Tekuk lutut rendah dan putar engkel ringan ke dalam bersiap mengubah arah.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.3,
        endT: 0.78,
        focusT: 0.55,
        summary: 'Sentuh bagian samping-belakang bola dengan sisi luar kaki untuk membelokkan bola melewati kun.',
        keyPoints: [
          'Gunakan sentuhan cepat sisi luar sepatu pada setiap perubahan sudut kun.',
          'Pindahkan berat badan seketika ke arah belokan bola.',
          'Bahu dan lengan melindungi ruang di sekitar bola.'
        ],
        commonMistake: 'Sentuhan terlalu kuat ke samping sehingga bola keluar jalur lari.',
        narrationText: 'Tahap dua, pelaksanaan. Dorong sisi bola dengan kaki bagian luar untuk berbelok lincah melewati kun.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Akselerasi Keluar)',
        startT: 0.78,
        endT: 1,
        focusT: 0.9,
        summary: 'Luruskan kembali bahu ke arah jalur bebas setelah melewati rintangan terakhir.',
        keyPoints: [
          'Segera akselerasikan langkah setelah mengubah arah.',
          'Kembalikan posisi bola tepat di depan jalur lari.',
          'Siapkan pandangan untuk opsi umpan berikutnya.'
        ],
        commonMistake: 'Terlambat memindahkan berat badan setelah belok sehingga gerakan melambat.',
        narrationText: 'Tahap tiga, gerak lanjutan. Luruskan kembali arah lari dengan akselerasi cepat setelah melewati rintangan.'
      }
    ],
    checklist: [
      'Engkel memutar luwes ke dalam saat menyentuh bola.',
      'Tubuh ikut miring seimbang mengikuti arah belokan.',
      'Mampu melewati jalur kun tanpa menyentuh rintangan.'
    ]
  },

  // =========================================================
  // 3. MENGHENTIKAN BOLA
  // =========================================================
  {
    id: 'trap_inside',
    category: 'menghentikan',
    title: 'Menghentikan Bola dengan Kaki Bagian Dalam',
    shortTitle: 'Kaki Bagian Dalam',
    subtitle: 'Meredam bola datar dari umpan rekan secara halus',
    contactZone: 'inside',
    contactLabel: 'Sisi dalam kaki (gerak menarik / cushioning)',
    footAngleLabel: '90° terbuka keluar dengan engkel rileks',
    supportFootDistance: 'Menapak mantap sejajar arah datang bola',
    ballTrajectoryLabel: 'Datar datang lalu berhenti tepat di depan kaki',
    posterImage: POSTER_PASSING_IMAGE,
    goal: 'Meredam kecepatan bola yang bergulir di tanah agar berhenti sempurna di ruang kontrol dan tidak memantul jauh.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.35,
        focusT: 0.22,
        summary: 'Hadapkan tubuh ke arah datangnya bola, kaki tumpu menapak mantap dengan lutut ditekuk ringan.',
        keyPoints: [
          'Mata mengawasi laju dan kecepatan bola yang mendekat.',
          'Kaki penerima diangkat tipis (±5 cm dari rumput) dan diputar keluar 90°.',
          'Otot pergelangan kaki dibuat rileks, tidak kaku seperti saat menendang.'
        ],
        commonMistake: 'Kaki penerima ditegangkan keras sehingga bola memantul jauh seperti membentur tembok.',
        narrationText: 'Tahap satu, sikap awal. Hadapkan tubuh ke arah datangnya bola, putar kaki penerima keluar dengan engkel rileks.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan (Meredam / Cushioning)',
        startT: 0.35,
        endT: 0.68,
        focusT: 0.5,
        summary: 'Tepat saat bola menyentuh kaki bagian dalam, tarik kaki sedikit ke belakang mengikuti arah bola.',
        keyPoints: [
          'Gerakan menarik kaki ke belakang berfungsi menyerap energi kinetik bola.',
          'Sentuh bagian tengah bola agar bola tidak melompat ke atas.',
          'Kedua tangan menjaga keseimbangan di samping badan.'
        ],
        commonMistake: 'Menahan kaki diam di tempat tanpa gerakan tarik ke belakang (cushioning).',
        narrationText: 'Tahap dua, pelaksanaan. Saat bola menyentuh sisi dalam kaki, tarik kaki sedikit ke belakang untuk meredam pantulan.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Posisi Siap)',
        startT: 0.68,
        endT: 1,
        focusT: 0.85,
        summary: 'Bola berhenti diam di depan kaki dalam jarak ideal (30 cm) sehingga siap diumpan atau digiring.',
        keyPoints: [
          'Turunkan kaki penerima kembali menapak lapangan.',
          'Jaga bola berada di depan badan, tidak terselip di bawah tubuh.',
          'Segera angkat kepala mencari posisi teman atau ruang kosong.'
        ],
        commonMistake: 'Bola berhenti terlalu dekat di antara dua tumit sehingga sulit langsung digerakkan.',
        narrationText: 'Tahap tiga, gerak lanjutan. Bola berhenti tenang di depan kaki dalam jangkauan siap dioper atau digiring.'
      }
    ],
    checklist: [
      'Engkel rileks (tidak kaku) saat menyambut datangnya bola.',
      'Ada gerakan menarik kaki ke belakang ketika bola kontak.',
      'Bola berhenti mati dalam radius 30–50 cm di depan tubuh.'
    ]
  },
  {
    id: 'trap_sole',
    category: 'menghentikan',
    title: 'Menghentikan Bola dengan Telapak Kaki',
    shortTitle: 'Telapak Kaki',
    subtitle: 'Mengunci bola datar atau pantulan rendah tepat di bawah kaki',
    contactZone: 'sole',
    contactLabel: 'Telapak kaki bagian depan (ball of foot)',
    footAngleLabel: 'Tumit rendah, ujung sepatu terangkat 25°–35°',
    supportFootDistance: 'Kaki tumpu kokoh di samping jalur bola',
    ballTrajectoryLabel: 'Datar masuk ke celah bawah telapak kaki',
    posterImage: POSTER_PASSING_IMAGE,
    goal: 'Menghentikan bola secara instan tepat di titik berdiri, efektif untuk mengontrol bola cepat di ruang sempit.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.35,
        focusT: 0.22,
        summary: 'Berdiri seimbang dengan berat badan pada kaki tumpu, lutut kaki penerima diangkat menghadap bola.',
        keyPoints: [
          'Berat badan bertumpu penuh pada satu kaki yang menapak mantap.',
          'Angkat kaki penerima dengan tumit lebih rendah daripada ujung jari sepatu.',
          'Bentuk sudut antara telapak kaki dan rumput sekitar 30°.'
        ],
        commonMistake: 'Mengangkat telapak kaki rata sejajar tanah sehingga bola lolos melewati bagian bawah kaki.',
        narrationText: 'Tahap satu, sikap awal. Bertumpu pada satu kaki, angkat ujung telapak kaki membentuk sudut tiga puluh derajat terhadap rumput.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan Gerak',
        startT: 0.35,
        endT: 0.68,
        focusT: 0.5,
        summary: 'Tekan ringan bagian atas-belakang bola dengan telapak kaki bagian depan tanpa memindahkan seluruh berat badan ke atas bola.',
        keyPoints: [
          'Kunci bola tepat di antara telapak kaki depan dan permukaan rumput.',
          'Jangan menginjak bola terlalu keras agar kaki tidak terpeleset.',
          'Lutut kaki tumpu tetap lentur untuk menjaga stabilitas.'
        ],
        commonMistake: 'Menumpukan seluruh berat badan ke atas bola sehingga siswa mudah tergelincir.',
        narrationText: 'Tahap dua, pelaksanaan. Tahan bagian atas bola dengan telapak kaki depan secara ringan tanpa memindahkan berat badan.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Siap Dorong)',
        startT: 0.68,
        endT: 1,
        focusT: 0.85,
        summary: 'Turunkan kaki kontrol atau gulirkan ringan bola ke depan untuk langsung melakukan gerakan lanjutan.',
        keyPoints: [
          'Bola diam sempurna di bawah kontrol kaki.',
          'Siap menarik atau mendorong bola ke sisi ruang kosong.',
          'Pandangan segera beralih ke arah permainan.'
        ],
        commonMistake: 'Membiarkan bola terjepit terlalu lama di bawah kaki tanpa persiapan gerakan lanjutan.',
        narrationText: 'Tahap tiga, gerak lanjutan. Bola terkunci aman di bawah telapak kaki dan siap diarahkan ke permainan.'
      }
    ],
    checklist: [
      'Tumit lebih rendah dari ujung jari kaki saat menyambut bola.',
      'Berat badan tetap di kaki tumpu, tidak bertumpu di atas bola.',
      'Bola tidak lolos melewati kolong kaki dan berhenti mantap.'
    ]
  },
  {
    id: 'trap_thigh',
    category: 'menghentikan',
    title: 'Menghentikan Bola dengan Paha',
    shortTitle: 'Kontrol Paha',
    subtitle: 'Meredam bola lambung setinggi pinggang agar jatuh dekat kaki',
    contactZone: 'thigh',
    contactLabel: 'Paha bagian tengah atas',
    footAngleLabel: 'Paha diangkat horizontal (±90° terhadap badan)',
    supportFootDistance: 'Kaki tumpu seimbang dengan lutut lentur',
    ballTrajectoryLabel: 'Melambung datang lalu jatuh lembut ke rumput',
    posterImage: POSTER_DRIBBLING_IMAGE,
    goal: 'Menguasai bola yang melambung setinggi pinggang atau dada rendah dan menjatuhkannya tepat di depan kaki.',
    videoDurationSec: 12,
    stages: [
      {
        id: 'sikap_awal',
        number: '01',
        title: 'Sikap Awal',
        startT: 0,
        endT: 0.35,
        focusT: 0.22,
        summary: 'Posisikan badan tepat di garis jatuhnya bola lambung, angkat salah satu paha hingga sejajar horizontal.',
        keyPoints: [
          'Bergerak cepat menempatkan diri di bawah lintasan bola.',
          'Angkat paha hingga membentuk sudut sekitar 90° terhadap batang tubuh.',
          'Bentangkan lengan secukupnya untuk keseimbangan berdiri satu kaki.'
        ],
        commonMistake: 'Paha terlalu menungging ke atas sehingga bola memantul ke arah wajah.',
        narrationText: 'Tahap satu, sikap awal. Tempatkan tubuh di jalur bola lambung dan angkat paha sejajar bidang datar.'
      },
      {
        id: 'pelaksanaan',
        number: '02',
        title: 'Pelaksanaan (Turunkan Paha)',
        startT: 0.35,
        endT: 0.68,
        focusT: 0.5,
        summary: 'Tepat saat bola menyentuh bagian tengah paha, turunkan paha secara lembut ke bawah mengikuti jatuhnya bola.',
        keyPoints: [
          'Perkenaan pada otot paha bagian tengah (bukan lutut yang keras).',
          'Gerakan menurunkan paha meredam pantulan bola secara efektif.',
          'Jaga badan tetap tegak dan seimbang di atas kaki tumpu.'
        ],
        commonMistake: 'Mengenai tempurung lutut atau mendorong paha ke atas saat bola datang.',
        narrationText: 'Tahap dua, pelaksanaan. Saat bola mengenai bagian tengah paha, turunkan paha perlahan untuk meredam pantulan.'
      },
      {
        id: 'gerak_lanjutan',
        number: '03',
        title: 'Gerak Lanjutan (Jatuh Dekat Kaki)',
        startT: 0.68,
        endT: 1,
        focusT: 0.85,
        summary: 'Bola jatuh lembut ke rumput tepat di depan kaki dan kaki penerima menapak siap menguasai bola.',
        keyPoints: [
          'Pastikan bola mendarat tidak lebih dari satu langkah di depan tubuh.',
          'Kaki penerima segera menapak ringan ke tanah.',
          'Lanjutkan dengan umpan atau giringan bola.'
        ],
        commonMistake: 'Bola memantul terlalu tinggi kembali setelah menyentuh paha.',
        narrationText: 'Tahap tiga, gerak lanjutan. Bola jatuh tenang ke permukaan lapangan tepat di depan jangkauan kaki.'
      }
    ],
    checklist: [
      'Paha diangkat datar saat menunggu bola, bukan menukik atau terlalu tinggi.',
      'Kontak terjadi pada bagian tengah paha, bukan lutut.',
      'Paha diturunkan saat kontak sehingga bola jatuh jinak di depan kaki.'
    ]
  }
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    category: 'Menendang Bola',
    question: 'Di manakah posisi kaki tumpu yang benar saat melakukan teknik menendang bola dengan kaki bagian dalam?',
    options: [
      'Tepat di belakang bola berjarak 40 cm',
      'Di samping bola berjarak 10–15 cm dengan ujung kaki mengarah ke target',
      'Menyilang di depan lintasan bola',
      'Sejajar jauh di sisi kanan tanpa menghadap sasaran'
    ],
    correctIndex: 1,
    explanation: 'Kaki tumpu harus diletakkan 10–15 cm di samping bola dengan ujung kaki mengarah lurus ke target agar ayunan kaki tendang stabil dan akurat.'
  },
  {
    id: 2,
    category: 'Menendang Bola',
    question: 'Jika ingin melakukan tembakan keras (shooting) ke arah gawang agar laju bola kencang, bagian kaki manakah yang paling tepat digunakan?',
    options: [
      'Telapak kaki bagian tumit',
      'Sisi dalam pergelangan kaki',
      'Punggung kaki (area tali sepatu) dengan ujung jari menunjuk ke bawah',
      'Ujung jari kaki depan (cocor)'
    ],
    correctIndex: 2,
    explanation: 'Punggung kaki penuh menghasilkan bidang hantaman kokoh dan transfer tenaga maksimal untuk tembakan keras ke arah gawang.'
  },
  {
    id: 3,
    category: 'Menendang Bola',
    question: 'Apa penyebab utama bola sering melambung tinggi tidak terkendali saat siswa menendang menggunakan punggung kaki?',
    options: [
      'Badan terlalu condong ke belakang dan kaki tumpu berada di belakang bola',
      'Pergelangan kaki dikunci terlalu rapat',
      'Pandangan mata tertuju ke bagian tengah bola',
      'Melakukan gerak lanjutan ke depan setelah menendang'
    ],
    correctIndex: 0,
    explanation: 'Posisi badan condong ke belakang menyebabkan titik perkenaan bergeser ke bagian bawah bola sehingga bola tercungkil ke atas.'
  },
  {
    id: 4,
    category: 'Menggiring Bola',
    question: 'Saat menggiring bola melewati rintangan kun (slalom) di ruang sempit, teknik sentuhan mana yang memberikan kontrol paling rapat?',
    options: [
      'Tendangan keras menggunakan punggung kaki',
      'Dorongan halus dan berirama dengan kaki bagian dalam atau luar',
      'Menginjak bola dengan telapak kaki setiap langkah',
      'Melompat di atas bola setiap dua langkah'
    ],
    correctIndex: 1,
    explanation: 'Sentuhan halus dan berirama menggunakan kaki bagian dalam atau luar menjaga bola tetap dalam radius satu langkah sehingga mudah dibelokkan.'
  },
  {
    id: 5,
    category: 'Menggiring Bola',
    question: 'Mengapa pandangan mata saat menggiring bola sebaiknya tidak menunduk terus-menerus ke bola?',
    options: [
      'Agar sepatu tidak cepat kotor terkena rumput',
      'Supaya bisa mengamati posisi rekan, ruang kosong, dan lawan di depan',
      'Agar bola bergerak lebih cepat ke luar lapangan',
      'Untuk mengurangi penggunaan otot paha'
    ],
    correctIndex: 1,
    explanation: 'Melakukan sapuan pandangan (scanning) ke depan membuat pemain mampu mengambil keputusan kapan harus berbelok, mengoper, atau menembak.'
  },
  {
    id: 6,
    category: 'Menghentikan Bola',
    question: 'Prinsip biomekanika terpenting saat meredam bola datar menggunakan kaki bagian dalam adalah...',
    options: [
      'Menegangkan engkel sekeras mungkin agar bola memantul balik',
      'Menarik kaki sedikit ke belakang tepat saat bola menyentuh kaki (cushioning)',
      'Mencondongkan kepala ke belakang menjauhi bola',
      'Menendang balik bola secara langsung tanpa jeda'
    ],
    correctIndex: 1,
    explanation: 'Gerakan menarik kaki sedikit ke belakang saat kontak menyerap energi kinetik bola sehingga bola berhenti tenang di depan kaki.'
  },
  {
    id: 7,
    category: 'Menghentikan Bola',
    question: 'Ketika menghentikan bola menggunakan telapak kaki, bagaimana posisi tumit dan ujung jari kaki yang benar?',
    options: [
      'Tumit lebih tinggi dan ujung jari menancap ke tanah',
      'Telapak kaki rata sejajar rumput',
      'Tumit lebih rendah dan ujung jari terangkat membentuk sudut ±30° terhadap tanah',
      'Kaki disilangkan di belakang kaki tumpu'
    ],
    correctIndex: 2,
    explanation: 'Sudut terbuka ±30° dengan tumit lebih rendah membentuk kantong pengunci alami agar bola tertahan di antara telapak kaki dan rumput.'
  },
  {
    id: 8,
    category: 'Menghentikan Bola',
    question: 'Bagaimana sikap pelaksanaan yang tepat ketika menerima bola lambung setinggi pinggang menggunakan paha?',
    options: [
      'Mengangkat lutut setinggi dada lalu menendang bola ke atas',
      'Menyambut bola pada bagian tengah paha lalu menurunkan paha secara lembut saat kontak',
      'Mengeraskan tempurung lutut agar bola memantul tinggi',
      'Melompat ke belakang saat bola datang'
    ],
    correctIndex: 1,
    explanation: 'Menyambut bola di otot paha tengah sambil menurunkan paha secara lembut meredam pantulan sehingga bola jatuh jinak di depan kaki.'
  }
];
