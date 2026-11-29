import { ArrowRight, Box, Calculator, Cog, Cpu, Film, FlaskConical, Target } from 'lucide-react';
import {
  POSTER_DRIBBLING_IMAGE,
  POSTER_PASSING_IMAGE,
  POSTER_TRAPPING_IMAGE,
  STEM_PILLARS,
  TECHNIQUES,
  type ModuleKey,
  type TechniqueCategory,
  type TechniqueId
} from '../data/curriculum';

const STEM_META = {
  science: {
    Icon: FlaskConical,
    accent: 'text-sky-700',
    badgeBg: 'bg-sky-600 text-white',
    borderTop: 'border-t-sky-500'
  },
  technology: {
    Icon: Cpu,
    accent: 'text-emerald-700',
    badgeBg: 'bg-emerald-600 text-white',
    borderTop: 'border-t-emerald-500'
  },
  engineering: {
    Icon: Cog,
    accent: 'text-amber-700',
    badgeBg: 'bg-amber-600 text-white',
    borderTop: 'border-t-amber-500'
  },
  mathematics: {
    Icon: Calculator,
    accent: 'text-violet-700',
    badgeBg: 'bg-violet-600 text-white',
    borderTop: 'border-t-violet-500'
  }
} as const;

const HERO_POSTER_SRC =
  '/assets/aistudio/Interactive_STEM_Soccer_Learning_Poster_e410ba1a.png';
const SCHOOL_LOGO_SRC = '/assets/aistudio/hqdefault-removebg-preview_47cb3d14.png';
const CREATOR_PHOTO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-11-29_at_11.08.31_6899738b.jpeg';

interface BerandaViewProps {
  completedTechniques: Record<string, boolean>;
  quizBestScore: number | null;
  onNavigateModule: (mod: ModuleKey) => void;
  onOpenTechniqueInMode: (techId: TechniqueId, mode: 'materi' | 'animasi3d' | 'video') => void;
}

const PREVIEW_CARDS: Array<{
  category: TechniqueCategory;
  defaultTechId: TechniqueId;
  number: string;
  title: string;
  subtitle: string;
  image: string;
}> = [
  {
    category: 'menendang',
    defaultTechId: 'kick_inside',
    number: 'Teknik 01',
    title: 'Menendang Bola',
    subtitle:
      'Variasi kaki bagian dalam, punggung kaki, dan kaki bagian luar untuk umpan akurat dan tembakan bertenaga.',
    image: POSTER_PASSING_IMAGE
  },
  {
    category: 'menggiring',
    defaultTechId: 'dribble_inside',
    number: 'Teknik 02',
    title: 'Menggiring Bola',
    subtitle:
      'Mengontrol jarak sentuhan dan kelincahan melewati rintangan kun dengan sisi dalam, punggung, dan sisi luar kaki.',
    image: POSTER_DRIBBLING_IMAGE
  },
  {
    category: 'menghentikan',
    defaultTechId: 'trap_inside',
    number: 'Teknik 03',
    title: 'Menghentikan Bola',
    subtitle:
      'Meredam energi pantulan bola datar maupun lambung memakai kaki bagian dalam, telapak kaki, dan paha.',
    image: POSTER_TRAPPING_IMAGE
  }
];

export function BerandaView({
  completedTechniques,
  quizBestScore,
  onNavigateModule,
  onOpenTechniqueInMode
}: BerandaViewProps) {
  const totalTech = TECHNIQUES.length;
  const doneCount = TECHNIQUES.filter((t) => completedTechniques[t.id]).length;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center py-2">
          <div className="flex items-center gap-3.5 pb-4 border-b border-slate-200/80">
            <img
              src={SCHOOL_LOGO_SRC}
              alt="Logo SMPN 1 Wuluhan"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
            />
            <div>
              <p className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900">
                SMPN 1 WULUHAN
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
                <span className="text-emerald-700 font-semibold">PJOK Kelas 8</span>
                <span aria-hidden="true">·</span>
                <span>Permainan Bola Besar Sepakbola</span>
              </div>
            </div>
          </div>

          <h1
            className="mt-4 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15]"
            style={{ textWrap: 'balance' }}
          >
            Kuasai Teknik Dasar Sepakbola Melalui Simulasi 3D dan Video Pembelajaran
          </h1>

          <p className="mt-4 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Media Pembelajaran Interaktif terstruktur untuk memahami tahapan sikap awal, pelaksanaan gerak, hingga gerak lanjutan pada teknik menendang, menggiring, dan menghentikan bola.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateModule('tujuan')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Target className="w-4 h-4" />
              <span>Lihat Tujuan Belajar</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateModule('materi')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Buka Materi</span>
              <ArrowRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex items-center">
          <div className="w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
            <img
              src={HERO_POSTER_SRC}
              alt="Poster Media Pembelajaran Interaktif Permainan Sepakbola Berbasis STEM"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-Column Status Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 py-6">
        <div>
          <p className="text-xs text-slate-500">Progres Pengamatan LKPD</p>
          <p className="mt-1 font-display text-2xl font-bold font-mono-tabular text-slate-900">
            {doneCount}/{totalTech} Variasi
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Cakupan Teknik Dasar</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900">
            3 Pilar Sepakbola
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Visualisasi Gerakan</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900">
            3D Interaktif & Video
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Skor Evaluasi Terbaik</p>
          <p className="mt-1 font-display text-2xl font-bold font-mono-tabular text-emerald-700">
            {quizBestScore !== null ? `${quizBestScore}%` : 'Belum Diuji'}
          </p>
        </div>
      </section>

      {/* STEM Approach Section */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Pendekatan Terpadu PJOK Kelas 8
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Sains, Teknologi, Engineering & Matematika (STEM)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('materi')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-600 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Pelajari Analisis STEM Tiap Teknik</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEM_PILLARS.map((pillar) => {
            const meta = STEM_META[pillar.key];
            const Icon = meta.Icon;
            return (
              <div
                key={pillar.key}
                className={`rounded-xl bg-white border border-slate-200 border-t-4 ${meta.borderTop} p-5 flex flex-col justify-between space-y-3`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-display text-sm font-bold ${meta.badgeBg}`}
                    >
                      {pillar.letter}
                    </span>
                    <Icon className={`w-5 h-5 ${meta.accent}`} />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                    {pillar.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500">Fokus Lapangan</p>
                  <p className={`mt-0.5 text-xs font-semibold ${meta.accent}`}>
                    {pillar.soccerFocus}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3 Core Techniques Showcase */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Ringkasan Materi Inti</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Eksplorasi Teknik Dasar Sepakbola
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Pilih kartu teknik untuk langsung membuka Materi, Animasi 3D, atau Video Pembelajaran
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PREVIEW_CARDS.map((card) => {
            const groupTechs = TECHNIQUES.filter((t) => t.category === card.category);
            const groupDone = groupTechs.filter((t) => completedTechniques[t.id]).length;

            return (
              <div
                key={card.category}
                className="group rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col transition-colors hover:border-slate-300"
              >
                <div className="relative aspect-video bg-slate-900 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-emerald-700">{card.number}</span>
                      <span className="font-mono-tabular">
                        {groupDone}/{groupTechs.length} Selesai
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTechniqueInMode(card.defaultTechId, 'materi')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Materi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTechniqueInMode(card.defaultTechId, 'animasi3d')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Box className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Animasi 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTechniqueInMode(card.defaultTechId, 'video')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5 text-sky-600" />
                      <span>Video</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Identitas Sekolah & Pembuat Media */}
      <section className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-28 h-32 sm:w-32 sm:h-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shrink-0 shadow-xs">
              <img
                src={CREATOR_PHOTO_SRC}
                alt="Ahmad Wafa Ridho Firmansyah"
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-700">
                Identitas Sekolah & Pembuat Media
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Ahmad Wafa Ridho Firmansyah
              </h2>
              <p className="text-sm font-semibold text-slate-700">SMPN 1 WULUHAN</p>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
                Pengembang Media Pembelajaran Interaktif PJOK Kelas 8 materi Permainan Bola Besar Sepakbola (Menendang, Menggiring, dan Menghentikan Bola).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-200 md:pl-6 self-stretch md:self-auto">
            <img
              src={SCHOOL_LOGO_SRC}
              alt="Lambang SMPN 1 Wuluhan"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0"
            />
            <div>
              <p className="font-display text-sm font-bold text-slate-900">SMPN 1 WULUHAN</p>
              <p className="text-xs text-slate-500 mt-0.5">Kabupaten Jember</p>
              <p className="text-xs text-emerald-700 font-medium mt-0.5">PJOK Kelas VIII</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
