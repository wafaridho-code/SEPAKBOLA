import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Calculator,
  Check,
  CheckSquare,
  Cog,
  Cpu,
  Film,
  FlaskConical,
  Loader2,
  Square,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  STEM_PILLARS,
  TECHNIQUES,
  type ModuleKey,
  type TechniqueCategory,
  type TechniqueId
} from '../data/curriculum';
import { coachVoice } from '../utils/coachVoice';

const STEM_STYLE = {
  science: {
    Icon: FlaskConical,
    accent: 'text-sky-700',
    badge: 'bg-sky-600 text-white',
    box: 'bg-sky-50/50 border-sky-200/80'
  },
  technology: {
    Icon: Cpu,
    accent: 'text-emerald-700',
    badge: 'bg-emerald-600 text-white',
    box: 'bg-emerald-50/50 border-emerald-200/80'
  },
  engineering: {
    Icon: Cog,
    accent: 'text-amber-700',
    badge: 'bg-amber-600 text-white',
    box: 'bg-amber-50/50 border-amber-200/80'
  },
  mathematics: {
    Icon: Calculator,
    accent: 'text-violet-700',
    badge: 'bg-violet-600 text-white',
    box: 'bg-violet-50/50 border-violet-200/80'
  }
} as const;

interface MateriViewProps {
  selectedTechId: TechniqueId;
  onSelectTechId: (id: TechniqueId) => void;
  completedTechniques: Record<string, boolean>;
  checklistState: Record<string, boolean[]>;
  onToggleChecklistItem: (techId: TechniqueId, index: number, total: number) => void;
  onOpenInMode: (techId: TechniqueId, mode: 'animasi3d' | 'video') => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

const CATEGORIES: Array<{ key: TechniqueCategory; num: string; label: string }> = [
  { key: 'menendang', num: '01', label: 'Menendang Bola' },
  { key: 'menggiring', num: '02', label: 'Menggiring Bola' },
  { key: 'menghentikan', num: '03', label: 'Menghentikan Bola' }
];

export function MateriView({
  selectedTechId,
  onSelectTechId,
  completedTechniques,
  checklistState,
  onToggleChecklistItem,
  onOpenInMode,
  onNavigateModule
}: MateriViewProps) {
  const currentTech =
    TECHNIQUES.find((t) => t.id === selectedTechId) ?? TECHNIQUES[0];
  const activeCategory = currentTech.category;

  const categoryTechniques = useMemo(
    () => TECHNIQUES.filter((t) => t.category === activeCategory),
    [activeCategory]
  );

  const handleCategorySwitch = (cat: TechniqueCategory) => {
    const first = TECHNIQUES.find((t) => t.category === cat);
    if (first) onSelectTechId(first.id);
  };

  const [speakingStageKey, setSpeakingStageKey] = useState<string | null>(null);
  const [loadingStageKey, setLoadingStageKey] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    coachVoice.stop();
    setSpeakingStageKey(null);
    setLoadingStageKey(null);
    setVoiceError(null);
  }, [currentTech.id]);

  useEffect(() => {
    return () => {
      coachVoice.stop();
    };
  }, []);

  const handleToggleStageVoice = (stageId: string, script: string) => {
    const key = `${currentTech.id}:${stageId}`;
    if (speakingStageKey === key || loadingStageKey === key) {
      coachVoice.stop();
      setSpeakingStageKey(null);
      setLoadingStageKey(null);
      return;
    }
    setVoiceError(null);
    void coachVoice.speak(script, {
      onLoading: () => setLoadingStageKey(key),
      onStart: () => {
        setLoadingStageKey(null);
        setSpeakingStageKey(key);
      },
      onEnd: () => {
        setLoadingStageKey(null);
        setSpeakingStageKey(null);
      },
      onError: (msg) => {
        setLoadingStageKey(null);
        setSpeakingStageKey(null);
        setVoiceError(msg);
      }
    });
  };

  const techChecks =
    checklistState[currentTech.id] ?? currentTech.checklist.map(() => false);
  const checkedCount = techChecks.filter(Boolean).length;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      {/* Header & Category Tabs */}
      <div className="pb-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <span>Menu 03 · Materi Terstruktur</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">Permainan Bola Besar Sepakbola</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Panduan Teknik Dasar & Tahapan Gerakan
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            Pelajari prinsip biomekanika setiap variasi gerak sebelum mempraktikkan atau mengamatinya pada mode Animasi 3D dan Video Pembelajaran.
          </p>
        </div>

        {/* Category Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start lg:self-auto shrink-0">
          {CATEGORIES.map((cat) => {
            const active = cat.key === activeCategory;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleCategorySwitch(cat.key)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.num}. {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-technique Variation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {categoryTechniques.map((tech, idx) => {
            const active = tech.id === currentTech.id;
            const done = Boolean(completedTechniques[tech.id]);
            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => onSelectTechId(tech.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono-tabular text-xs opacity-75">0{idx + 1}</span>
                <span>{tech.shortTitle}</span>
                {done && (
                  <Check
                    className={`w-3.5 h-3.5 ${active ? 'text-emerald-400' : 'text-emerald-600'}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Deep links to 3D and Video */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenInMode(currentTech.id, 'animasi3d')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Box className="w-4 h-4" />
            <span>Buka Animasi 3D</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenInMode(currentTech.id, 'video')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Film className="w-4 h-4 text-sky-600" />
            <span>Tonton Video</span>
          </button>
        </div>
      </div>

      {/* Main Content Split: Photo & Specs (Left) + 3-Stage Detailed Breakdown & LKPD (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Realistic Reference Photo + Biomechanics Table */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="relative aspect-video bg-slate-900">
              <img
                src={currentTech.posterImage}
                alt={currentTech.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent flex items-end p-5">
                <div className="text-white">
                  <p className="text-xs font-medium text-emerald-300">{currentTech.subtitle}</p>
                  <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
                    {currentTech.title}
                  </h2>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">Tujuan Teknik</p>
                <p className="mt-1 text-sm text-slate-700 leading-relaxed">{currentTech.goal}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Titik Perkenaan</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900">
                    {currentTech.contactLabel}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Sudut Kaki / Badan</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900">
                    {currentTech.footAngleLabel}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Posisi Kaki Tumpu</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900">
                    {currentTech.supportFootDistance}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Arah Laju Bola</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900">
                    {currentTech.ballTrajectoryLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* LKPD Self-Check */}
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Checklist Pengamatan Praktik (LKPD)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tandai indikator yang sudah kamu pahami dan praktikkan
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                {checkedCount}/{currentTech.checklist.length}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {currentTech.checklist.map((item, idx) => {
                const checked = Boolean(techChecks[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      onToggleChecklistItem(currentTech.id, idx, currentTech.checklist.length)
                    }
                    className={`w-full text-left flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      checked
                        ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
                        : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100/70'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <span className="text-xs leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Complete 3-Stage Structured Explanation */}
        <div className="lg:col-span-7 space-y-4">
          {voiceError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
              {voiceError}
            </div>
          )}

          {currentTech.stages.map((stage) => {
            const stageKey = `${currentTech.id}:${stage.id}`;
            const isLoading = loadingStageKey === stageKey;
            const isSpeaking = speakingStageKey === stageKey;
            const stageScript = `${stage.narrationText} ${stage.summary} Hindari kesalahan: ${stage.commonMistake}`;

            return (
              <div
                key={stage.id}
                className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">
                      Tahap {stage.number}
                    </span>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {stage.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleStageVoice(stage.id, stageScript)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSpeaking || isLoading
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isLoading
                        ? 'Memuat Suara...'
                        : isSpeaking
                        ? 'Hentikan'
                        : 'Dengarkan Penjelasan'}
                    </span>
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{stage.summary}</p>

              <ul className="space-y-1.5 pt-1">
                {stage.keyPoints.map((kp, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 leading-relaxed"
                  >
                    <span className="font-mono-tabular font-bold text-emerald-700 mt-0.5 shrink-0">
                      •
                    </span>
                    <span>{kp}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-lg bg-amber-50 border border-amber-200/80 p-3 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  <strong className="font-semibold">Kesalahan Umum: </strong>
                  {stage.commonMistake}
                </p>
              </div>
            </div>
            );
          })}

          {/* Per-Technique STEM Analysis Card */}
          <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  Kajian Lintas Disiplin Gerakan
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Analisis STEM: {currentTech.shortTitle}
                </h3>
              </div>

              {(() => {
                const stemKey = `${currentTech.id}:stem`;
                const isStemLoading = loadingStageKey === stemKey;
                const isStemSpeaking = speakingStageKey === stemKey;
                const stemScript = `Analisis STEM untuk ${currentTech.title}. Pertama, Sains: ${currentTech.stemAnalysis.science}. Kedua, Teknologi: ${currentTech.stemAnalysis.technology}. Ketiga, Engineering: ${currentTech.stemAnalysis.engineering}. Keempat, Matematika: ${currentTech.stemAnalysis.mathematics}.`;

                return (
                  <button
                    type="button"
                    onClick={() => handleToggleStageVoice('stem', stemScript)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isStemSpeaking || isStemLoading
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                    }`}
                  >
                    {isStemLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isStemSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isStemLoading
                        ? 'Memuat Suara...'
                        : isStemSpeaking
                        ? 'Hentikan'
                        : 'Dengarkan Analisis STEM'}
                    </span>
                  </button>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STEM_PILLARS.map((pillar) => {
                const style = STEM_STYLE[pillar.key];
                const Icon = style.Icon;
                return (
                  <div
                    key={pillar.key}
                    className={`rounded-lg border p-3.5 space-y-1.5 ${style.box}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded font-display text-[11px] font-bold ${style.badge}`}
                        >
                          {pillar.letter}
                        </span>
                        <span className={`text-xs font-bold ${style.accent}`}>
                          {pillar.title}
                        </span>
                      </div>
                      <Icon className={`w-4 h-4 ${style.accent} shrink-0`} />
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {currentTech.stemAnalysis[pillar.key]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sequential CTA */}
      <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigateModule('tujuan')}
          className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer"
        >
          Kembali ke Tujuan
        </button>

        <button
          type="button"
          onClick={() => onOpenInMode(currentTech.id, 'animasi3d')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors cursor-pointer"
        >
          <span>Lanjut ke Animasi 3D</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
