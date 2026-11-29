import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckSquare,
  Cog,
  Cpu,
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
import { ThreeViewport } from './ThreeViewport';
import { VideoTutorialPlayer } from './VideoTutorialPlayer';

const STEM_STYLE = {
  science: {
    Icon: FlaskConical,
    accent: 'text-sky-700',
    badge: 'bg-sky-600 text-white'
  },
  technology: {
    Icon: Cpu,
    accent: 'text-emerald-700',
    badge: 'bg-emerald-600 text-white'
  },
  engineering: {
    Icon: Cog,
    accent: 'text-amber-700',
    badge: 'bg-amber-600 text-white'
  },
  mathematics: {
    Icon: Calculator,
    accent: 'text-violet-700',
    badge: 'bg-violet-600 text-white'
  }
} as const;

interface InteractiveLabViewProps {
  mode: '3d' | 'video';
  selectedTechId: TechniqueId;
  onSelectTechId: (id: TechniqueId) => void;
  completedTechniques: Record<string, boolean>;
  checklistState: Record<string, boolean[]>;
  onToggleChecklistItem: (techId: TechniqueId, index: number, total: number) => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

const CATEGORIES: Array<{ key: TechniqueCategory; num: string; label: string }> = [
  { key: 'menendang', num: '01', label: 'Menendang' },
  { key: 'menggiring', num: '02', label: 'Menggiring' },
  { key: 'menghentikan', num: '03', label: 'Menghentikan' }
];

export function InteractiveLabView({
  mode,
  selectedTechId,
  onSelectTechId,
  completedTechniques,
  checklistState,
  onToggleChecklistItem,
  onNavigateModule
}: InteractiveLabViewProps) {
  const technique =
    TECHNIQUES.find((t) => t.id === selectedTechId) ?? TECHNIQUES[0];
  const activeCategory = technique.category;

  const categoryTechniques = useMemo(
    () => TECHNIQUES.filter((t) => t.category === activeCategory),
    [activeCategory]
  );

  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [seekNonce, setSeekNonce] = useState(0);
  const [isExpanded3D, setIsExpanded3D] = useState(false);
  const [speakingStageKey, setSpeakingStageKey] = useState<string | null>(null);
  const [loadingStageKey, setLoadingStageKey] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    coachVoice.stop();
    setSpeakingStageKey(null);
    setLoadingStageKey(null);
    setVoiceError(null);
  }, [technique.id, mode]);

  useEffect(() => {
    return () => {
      coachVoice.stop();
    };
  }, []);

  const handleToggleStageVoice = (stageId: string, script: string) => {
    const key = `${technique.id}:${stageId}`;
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

  const activeStage =
    technique.stages.find((s) => progress >= s.startT && progress <= s.endT) ??
    technique.stages[0];

  const handleCategoryChange = (cat: TechniqueCategory) => {
    const first = TECHNIQUES.find((t) => t.category === cat);
    if (first) {
      onSelectTechId(first.id);
      setProgress(0);
      setIsPlaying(true);
      setSeekNonce((n) => n + 1);
    }
  };

  const handleSelectTechnique = (id: TechniqueId) => {
    onSelectTechId(id);
    setProgress(0);
    setIsPlaying(true);
    setSeekNonce((n) => n + 1);
  };

  const handleJumpStage = (focusT: number) => {
    setProgress(focusT);
    setIsPlaying(false);
    setSeekNonce((n) => n + 1);
  };

  const techChecks =
    checklistState[technique.id] ?? technique.checklist.map(() => false);
  const checkedCount = techChecks.filter(Boolean).length;

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      {/* Header & Category Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <span>
              {mode === '3d'
                ? 'Menu 04 · Simulasi Animasi 3D'
                : 'Menu 05 · Video Pembelajaran'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">PJOK Kelas 8 Sepakbola</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {mode === '3d'
              ? 'Laboratorium Gerak 3D Teknik Sepakbola'
              : 'Video Tutorial Gerakan Terstruktur'}
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            {mode === '3d'
              ? 'Putar sudut kamera 360°, ubah kecepatan gerakan, dan klik tahapan di sebelah kanan untuk memeriksa detail posisi kaki.'
              : 'Tonton peragaan video gerakan dari sudut samping dan atas lengkap dengan penanda fase serta narasi suara pelatih.'}
          </p>
        </div>

        {/* Category Segmented Switch */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start lg:self-auto shrink-0">
          {CATEGORIES.map((cat) => {
            const active = cat.key === activeCategory;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleCategoryChange(cat.key)}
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

      {/* Sub-technique Variation Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {categoryTechniques.map((tech, idx) => {
            const active = tech.id === technique.id;
            const done = Boolean(completedTechniques[tech.id]);
            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => handleSelectTechnique(tech.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono-tabular text-xs opacity-70">0{idx + 1}</span>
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

        <p className="text-xs text-slate-500">
          {mode === '3d'
            ? 'Seret layar untuk memutar kamera 3D · Gulir untuk zoom'
            : 'Klik penanda bab di bawah video untuk melompat ke fase gerakan'}
        </p>
      </div>

      {/* Two-Zone Sandbox Layout */}
      <div
        className={`mt-5 grid gap-6 items-start ${
          isExpanded3D && mode === '3d' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        {/* Left Stage */}
        <div
          className={
            isExpanded3D && mode === '3d' ? 'col-span-1' : 'lg:col-span-7 xl:col-span-8'
          }
        >
          {mode === '3d' ? (
            <ThreeViewport
              technique={technique}
              progress={progress}
              isPlaying={isPlaying}
              onProgressChange={setProgress}
              onPlayingChange={setIsPlaying}
              externalSeekNonce={seekNonce}
              isExpanded={isExpanded3D}
              onToggleExpand={() => setIsExpanded3D((v) => !v)}
            />
          ) : (
            <VideoTutorialPlayer
              technique={technique}
              progress={progress}
              isPlaying={isPlaying}
              onProgressChange={setProgress}
              onPlayingChange={setIsPlaying}
              externalSeekNonce={seekNonce}
            />
          )}

          {/* Biomechanical Specs Bar */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Titik Perkenaan</p>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                {technique.contactLabel}
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Sudut Kaki / Badan</p>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                {technique.footAngleLabel}
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Kaki Tumpu</p>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                {technique.supportFootDistance}
              </p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Arah Bola</p>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                {technique.ballTrajectoryLabel}
              </p>
            </div>
          </div>

          {/* Synchronized STEM Breakdown */}
          <div className="mt-4 rounded-xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                Fokus STEM Gerakan ({technique.shortTitle})
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Sains · Teknologi · Engineering · Matematika
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STEM_PILLARS.map((pillar) => {
                const style = STEM_STYLE[pillar.key];
                const Icon = style.Icon;
                return (
                  <div
                    key={pillar.key}
                    className="rounded-lg bg-slate-50/70 border border-slate-200/80 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded font-display text-[11px] font-bold ${style.badge}`}
                        >
                          {pillar.letter}
                        </span>
                        <span className={`text-xs font-bold ${style.accent}`}>
                          {pillar.title}
                        </span>
                      </div>
                      <Icon className={`w-3.5 h-3.5 ${style.accent} shrink-0`} />
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {technique.stemAnalysis[pillar.key]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Synchronized Stage Stepper & LKPD Deck */}
        <div
          className={
            isExpanded3D && mode === '3d'
              ? 'col-span-1 grid grid-cols-1 lg:grid-cols-2 gap-6'
              : 'lg:col-span-5 xl:col-span-4 space-y-5'
          }
        >
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Tahapan Gerakan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik tahap untuk melompat ke pose pada layar
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-medium text-emerald-700">
                {activeStage.number} / 03
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {technique.stages.map((stage) => {
                const isActive = activeStage.id === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-lg border transition-colors ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleJumpStage(stage.focusT)}
                      className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`font-mono-tabular text-xs font-semibold px-1.5 py-0.5 rounded ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {stage.number}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {stage.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-emerald-700 shrink-0">
                        {isActive ? 'Aktif' : 'Lihat Pose'}
                      </span>
                    </button>

                    {isActive && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-emerald-200/70 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStageVoice(
                                stage.id,
                                `${stage.narrationText} ${stage.summary}`
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                              speakingStageKey === `${technique.id}:${stage.id}` ||
                              loadingStageKey === `${technique.id}:${stage.id}`
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                            }`}
                          >
                            {loadingStageKey === `${technique.id}:${stage.id}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : speakingStageKey === `${technique.id}:${stage.id}` ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {loadingStageKey === `${technique.id}:${stage.id}`
                                ? 'Memuat Suara Pelatih...'
                                : speakingStageKey === `${technique.id}:${stage.id}`
                                ? 'Hentikan Penjelasan'
                                : 'Dengarkan Penjelasan Pelatih'}
                            </span>
                          </button>
                        </div>

                        {voiceError && (
                          <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5">
                            {voiceError}
                          </p>
                        )}

                        <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                          {stage.summary}
                        </p>

                        <ul className="space-y-1.5">
                          {stage.keyPoints.map((kp, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                            >
                              <span className="font-mono-tabular text-[11px] font-semibold text-emerald-700 mt-0.5 shrink-0">
                                •
                              </span>
                              <span>{kp}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="rounded-md bg-amber-50 border border-amber-200/80 p-2.5 flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 mt-0.5 shrink-0" />
                          <p className="text-[11px] text-amber-900 leading-relaxed">
                            <strong className="font-semibold">Hindari kesalahan: </strong>
                            {stage.commonMistake}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Lembar Pengamatan (LKPD)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tandai indikator yang sudah kamu kuasai
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-slate-700">
                {checkedCount}/{technique.checklist.length}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {technique.checklist.map((item, idx) => {
                const checked = Boolean(techChecks[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      onToggleChecklistItem(technique.id, idx, technique.checklist.length)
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
      </div>

      {/* Sequential Navigation Footer */}
      <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigateModule(mode === '3d' ? 'materi' : 'animasi3d')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{mode === '3d' ? 'Kembali ke Materi' : 'Kembali ke Animasi 3D'}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule(mode === '3d' ? 'video' : 'evaluasi')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>
            {mode === '3d' ? 'Lanjut: Video Pembelajaran' : 'Lanjut: Evaluasi'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
