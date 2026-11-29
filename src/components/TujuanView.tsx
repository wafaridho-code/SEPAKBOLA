import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Cog,
  Cpu,
  FlaskConical,
  ShieldCheck
} from 'lucide-react';
import {
  LEARNING_OBJECTIVES,
  POSTER_PASSING_IMAGE,
  STEM_PILLARS,
  WARMUP_STEPS,
  type ModuleKey
} from '../data/curriculum';

const STEM_META = {
  science: { Icon: FlaskConical, accent: 'text-sky-700', badgeBg: 'bg-sky-600 text-white' },
  technology: { Icon: Cpu, accent: 'text-emerald-700', badgeBg: 'bg-emerald-600 text-white' },
  engineering: { Icon: Cog, accent: 'text-amber-700', badgeBg: 'bg-amber-600 text-white' },
  mathematics: { Icon: Calculator, accent: 'text-violet-700', badgeBg: 'bg-violet-600 text-white' }
} as const;

interface TujuanViewProps {
  onNavigateModule: (mod: ModuleKey) => void;
}

const LEARNING_FLOW = [
  {
    step: '01',
    title: 'Pahami Konsep & Sikap Tubuh',
    desc: 'Pelajari fungsi teknik, jarak kaki tumpu, dan titik perkenaan bola pada menu Materi.'
  },
  {
    step: '02',
    title: 'Amati Biomekanika pada Animasi 3D',
    desc: 'Putar kamera 360°, perlambat tempo hingga 0.25x, dan amati sudut engkel kaki pada menu Animasi 3D.'
  },
  {
    step: '03',
    title: 'Ikuti Video Pembelajaran Gerakan',
    desc: 'Tonton video peragaan langkah demi langkah dengan sudut atas dan narasi pelatih di menu Video Pembelajaran.'
  },
  {
    step: '04',
    title: 'Uji Pemahaman Lewat Evaluasi',
    desc: 'Kerjakan 10 soal HOTS analisis gerakan & strategi permainan pada menu Evaluasi untuk mengukur pencapaian belajar.'
  }
];

export function TujuanView({ onNavigateModule }: TujuanViewProps) {
  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-10">
      {/* Page Heading */}
      <div className="pb-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <span>Menu 02 · Tujuan Pembelajaran</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">Kurikulum PJOK Kelas 8</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Capaian Pembelajaran & Persiapan Praktik Sepakbola
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            Sebelum mempraktikkan teknik di lapangan atau mengamati simulasi gerakan, pahami target kompetensi serta tahapan pemanasan agar terhindar dari cedera.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateModule('materi')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
        >
          <span>Lanjut ke Materi</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Capaian Pembelajaran & Action Photo Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Tujuan Pembelajaran Spesifik (TP)
          </h2>

          <div className="space-y-3">
            {LEARNING_OBJECTIVES.map((obj) => (
              <div
                key={obj.code}
                className="rounded-xl bg-white border border-slate-200 p-5 flex items-start gap-3.5"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
                    {obj.code}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">{obj.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1">{obj.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
            <img
              src={POSTER_PASSING_IMAGE}
              alt="Siswa menendang bola dengan kaki bagian dalam di lapangan hijau"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex items-end p-5">
              <div className="text-white">
                <p className="text-xs font-medium text-emerald-300">Fokus Kompetensi</p>
                <p className="text-sm sm:text-base font-display font-semibold mt-0.5">
                  Koordinasi kaki tumpu, keseimbangan tubuh, dan akurasi perkenaan bola
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Learning Flow */}
      <section className="pt-4 border-t border-slate-200">
        <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
          Alur Tahapan Belajar Menggunakan Media Ini
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LEARNING_FLOW.map((item) => (
            <div
              key={item.step}
              className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono-tabular text-xs font-bold text-emerald-700">
                  Langkah {item.step}
                </span>
                <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Warmup & Safety Protocol */}
      <section className="pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2 mb-5">
          <ShieldCheck className="w-5 h-5 text-amber-600" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            Tahapan Pemanasan Dinamis & Keselamatan Lapangan
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {WARMUP_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl bg-white border border-slate-200 p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-tabular font-bold text-slate-700">
                  Tahap {item.step}
                </span>
                <span className="font-mono-tabular text-slate-500">{item.duration}</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STEM Integration Section */}
      <section className="pt-4 border-t border-slate-200">
        <div className="mb-5">
          <p className="text-xs font-semibold text-emerald-700">Integrasi Lintas Disiplin</p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Penerapan STEM (Sains, Teknologi, Engineering, Matematika) dalam PJOK Sepakbola
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEM_PILLARS.map((pillar) => {
            const meta = STEM_META[pillar.key];
            const Icon = meta.Icon;
            return (
              <div
                key={pillar.key}
                className="rounded-xl bg-white border border-slate-200 p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md font-display text-xs font-bold ${meta.badgeBg}`}
                  >
                    {pillar.letter}
                  </span>
                  <Icon className={`w-4 h-4 ${meta.accent}`} />
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {pillar.summary}
                </p>
                <p className={`text-xs font-semibold pt-1 ${meta.accent}`}>
                  {pillar.soccerFocus}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
