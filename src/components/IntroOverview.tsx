import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import {
  HERO_PITCH_IMAGE,
  LEARNING_OBJECTIVES,
  POSTER_DRIBBLING_IMAGE,
  POSTER_PASSING_IMAGE,
  TECHNIQUES,
  WARMUP_STEPS,
  type ModuleKey,
  type TechniqueCategory
} from '../data/curriculum';

interface IntroOverviewProps {
  completedTechniques: Record<string, boolean>;
  quizBestScore: number | null;
  onNavigateModule: (mod: ModuleKey) => void;
}

const MODULE_CARDS: Array<{
  key: TechniqueCategory;
  number: string;
  title: string;
  subtitle: string;
  image: string;
  countLabel: string;
}> = [
  {
    key: 'menendang',
    number: 'Tahap 01',
    title: 'Menendang Bola',
    subtitle:
      'Kuasai umpan datar kaki bagian dalam, tembakan punggung kaki, dan tendangan melengkung kaki bagian luar.',
    image: POSTER_PASSING_IMAGE,
    countLabel: '3 Variasi · Simulasi 3D & Video'
  },
  {
    key: 'menggiring',
    number: 'Tahap 02',
    title: 'Menggiring Bola',
    subtitle:
      'Latih kontrol bola rapat melewati rintangan kun menggunakan sisi dalam, punggung kaki, dan sisi luar kaki.',
    image: POSTER_DRIBBLING_IMAGE,
    countLabel: '3 Variasi · Simulasi Slalom 3D'
  },
  {
    key: 'menghentikan',
    number: 'Tahap 03',
    title: 'Menghentikan Bola',
    subtitle:
      'Pelajari teknik meredam bola datar dan lambung menggunakan kaki bagian dalam, telapak kaki, dan paha.',
    image: HERO_PITCH_IMAGE,
    countLabel: '3 Variasi · Kontrol Bola 3D'
  }
];

export function IntroOverview({
  completedTechniques,
  quizBestScore,
  onNavigateModule
}: IntroOverviewProps) {
  const totalTech = TECHNIQUES.length;
  const doneCount = TECHNIQUES.filter((t) => completedTechniques[t.id]).length;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-emerald-700 font-semibold">PJOK Kelas 8</span>
            <span aria-hidden="true">·</span>
            <span>Permainan Bola Besar</span>
            <span aria-hidden="true">·</span>
            <span>Sepakbola</span>
          </div>

          <h1
            className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15]"
            style={{ textWrap: 'balance' }}
          >
            Pahami Tahapan Teknik Dasar Sepakbola Secara Visual dan Interaktif
          </h1>

          <p className="mt-4 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-xl">
            Media pembelajaran terstruktur untuk mempelajari teknik menendang, menggiring, dan menghentikan bola melalui model 3D yang dapat diputar 360° serta video tutorial gerakan langkah demi langkah.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateModule('menendang')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Mulai Tahap 1: Menendang</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateModule('evaluasi')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 text-slate-600" />
              <span>Buka Kuis Evaluasi</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
            <img
              src={HERO_PITCH_IMAGE}
              alt="Lapangan sepakbola dan bola di titik sudut lapangan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex items-end p-5">
              <div className="text-white">
                <p className="text-xs font-medium text-emerald-300">
                  9 Variasi Gerak · 3 Tahap Biomekanika
                </p>
                <p className="text-sm sm:text-base font-display font-semibold mt-0.5">
                  Sikap Awal, Pelaksanaan Gerak, dan Gerak Lanjutan
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-Column Progress & Roadmap Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 py-6">
        <div>
          <p className="text-xs text-slate-500">Progres LKPD Mandiri</p>
          <p className="mt-1 font-display text-2xl font-bold font-mono-tabular text-slate-900">
            {doneCount}/{totalTech} Teknik
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Materi Inti</p>
          <p className="mt-1 font-display text-2xl font-bold font-mono-tabular text-slate-900">
            3 Modul Utama
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Media Visual</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900">
            Animasi 3D & Video
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Skor Kuis Terbaik</p>
          <p className="mt-1 font-display text-2xl font-bold font-mono-tabular text-emerald-700">
            {quizBestScore !== null ? `${quizBestScore}%` : 'Belum Diuji'}
          </p>
        </div>
      </section>

      {/* 3 Structured Learning Modules */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Alur Belajar Terstruktur</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Pilih Tahap Teknik Sepakbola
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Disarankan berurutan dari Tahap 01 hingga Tahap 03 sebelum evaluasi
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {MODULE_CARDS.map((card) => {
            const groupTechs = TECHNIQUES.filter((t) => t.category === card.key);
            const groupDone = groupTechs.filter((t) => completedTechniques[t.id]).length;

            return (
              <div
                key={card.key}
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

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">{card.countLabel}</span>
                    <button
                      type="button"
                      onClick={() => onNavigateModule(card.key)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Pelajari</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Learning Objectives & Dynamic Warmup Guide */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-slate-200">
        <div className="lg:col-span-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Capaian Kurikulum</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Tujuan Pembelajaran PJOK Kelas 8
            </h2>
          </div>

          <div className="space-y-3">
            {LEARNING_OBJECTIVES.map((obj) => (
              <div
                key={obj.code}
                className="rounded-lg bg-white border border-slate-200 p-4 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-700">
                      {obj.code}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{obj.title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-1">
                    {obj.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-amber-700">Keselamatan Lapangan</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
              Urutan Pemanasan Sebelum Praktik
            </h2>
          </div>

          <div className="space-y-3">
            {WARMUP_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-lg bg-white border border-slate-200 p-4 flex items-start gap-3.5"
              >
                <span className="font-mono-tabular text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded shrink-0">
                  {item.step}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                      {item.duration}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-1">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
