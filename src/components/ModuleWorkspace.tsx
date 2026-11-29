import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  CheckSquare,
  Film,
  Square
} from 'lucide-react';
import {
  TECHNIQUES,
  type ModuleKey,
  type TechniqueCategory,
  type TechniqueId
} from '../data/curriculum';
import { ThreeViewport } from './ThreeViewport';
import { VideoTutorialPlayer } from './VideoTutorialPlayer';

interface ModuleWorkspaceProps {
  category: TechniqueCategory;
  completedTechniques: Record<string, boolean>;
  checklistState: Record<string, boolean[]>;
  onToggleChecklistItem: (techId: TechniqueId, index: number, total: number) => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

type StageMediaMode = '3d' | 'video';

const CATEGORY_META: Record<
  TechniqueCategory,
  {
    stepLabel: string;
    heading: string;
    lead: string;
    prevModule: ModuleKey;
    prevLabel: string;
    nextModule: ModuleKey;
    nextLabel: string;
  }
> = {
  menendang: {
    stepLabel: 'Tahap 1 · Teknik Dasar',
    heading: 'Menendang Bola (Passing & Shooting)',
    lead: 'Pelajari posisi kaki tumpu, sudut pergelangan kaki, dan ayunan follow-through untuk menghasilkan umpan akurat maupun tembakan bertenaga.',
    prevModule: 'pengantar',
    prevLabel: 'Pengantar',
    nextModule: 'menggiring',
    nextLabel: 'Lanjut: Menggiring Bola'
  },
  menggiring: {
    stepLabel: 'Tahap 2 · Teknik Dasar',
    heading: 'Menggiring Bola (Dribbling)',
    lead: 'Kendalikan jarak sentuhan bola agar tetap dalam jangkauan satu langkah kaki sambil membaca arah rintangan di lapangan.',
    prevModule: 'menendang',
    prevLabel: 'Menendang Bola',
    nextModule: 'menghentikan',
    nextLabel: 'Lanjut: Menghentikan Bola'
  },
  menghentikan: {
    stepLabel: 'Tahap 3 · Teknik Dasar',
    heading: 'Menghentikan Bola (Controlling)',
    lead: 'Serap energi pantulan bola datar maupun lambung dengan gerakan meredam (cushioning) agar bola berhenti tenang di ruang kontrol.',
    prevModule: 'menggiring',
    prevLabel: 'Menggiring Bola',
    nextModule: 'evaluasi',
    nextLabel: 'Lanjut: Kuis Evaluasi'
  }
};

export function ModuleWorkspace({
  category,
  completedTechniques,
  checklistState,
  onToggleChecklistItem,
  onNavigateModule
}: ModuleWorkspaceProps) {
  const categoryTechniques = useMemo(
    () => TECHNIQUES.filter((t) => t.category === category),
    [category]
  );

  const [selectedId, setSelectedId] = useState<TechniqueId>(categoryTechniques[0].id);
  const [mediaMode, setMediaMode] = useState<StageMediaMode>('3d');
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [seekNonce, setSeekNonce] = useState(0);
  const [isExpanded3D, setIsExpanded3D] = useState(false);

  // Reset selected variation when switching main category
  useEffect(() => {
    setSelectedId(categoryTechniques[0].id);
    setProgress(0);
    setIsPlaying(true);
    setIsExpanded3D(false);
  }, [category, categoryTechniques]);

  const technique =
    categoryTechniques.find((t) => t.id === selectedId) ?? categoryTechniques[0];
  const meta = CATEGORY_META[category];

  const activeStage =
    technique.stages.find((s) => progress >= s.startT && progress <= s.endT) ??
    technique.stages[0];

  const handleSelectTechnique = (id: TechniqueId) => {
    setSelectedId(id);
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
      {/* Module Header & Controls Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
            <span>{meta.stepLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">PJOK Kelas 8</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {meta.heading}
          </h1>
          <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            {meta.lead}
          </p>
        </div>

        {/* Media Mode Switcher (3D Interactive vs Video Tutorial) */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMediaMode('3d')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mediaMode === '3d'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Box className="w-4 h-4 text-emerald-600" />
            <span>Simulasi 3D</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMediaMode('video');
              setIsExpanded3D(false);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mediaMode === 'video'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Film className="w-4 h-4 text-sky-600" />
            <span>Video Tutorial</span>
          </button>
        </div>
      </div>

      {/* Sub-technique variation selector bar */}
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
                    aria-label="Selesai dipelajari"
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          {mediaMode === '3d'
            ? 'Seret layar untuk memutar sudut kamera 3D · Gulir untuk zoom'
            : 'Klik penanda tahap di bawah video untuk melompat ke fase gerakan'}
        </p>
      </div>

      {/* Two-Zone Sandbox Layout: Left Visual Stage (62-65%) + Right Concept & Stage Deck (35-38%) */}
      <div
        className={`mt-5 grid gap-6 items-start ${
          isExpanded3D && mediaMode === '3d'
            ? 'grid-cols-1'
            : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        {/* Left / Primary Interactive Stage */}
        <div className={isExpanded3D && mediaMode === '3d' ? 'col-span-1' : 'lg:col-span-7 xl:col-span-8'}>
          {mediaMode === '3d' ? (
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

          {/* Biomechanical Specs Bar directly beneath Stage */}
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
        </div>

        {/* Right / Concept, 3-Stage Stepper & LKPD Checklist Deck */}
        <div
          className={
            isExpanded3D && mediaMode === '3d'
              ? 'col-span-1 grid grid-cols-1 lg:grid-cols-2 gap-6'
              : 'lg:col-span-5 xl:col-span-4 space-y-5'
          }
        >
          {/* Structured 3-Stage Biomechanical Breakdown */}
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Tahapan Gerakan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik tahap untuk memeriksa pose pada simulasi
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
                        {isActive ? 'Sedang Aktif' : 'Lihat Pose'}
                      </span>
                    </button>

                    {isActive && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-emerald-200/70 space-y-2.5">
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

          {/* LKPD Self-Check Practice Checklist */}
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Lembar Pengamatan Praktik (LKPD)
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

      {/* Bottom Sequential Stage Navigation */}
      <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigateModule(meta.prevModule)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{meta.prevLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule(meta.nextModule)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{meta.nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
