/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { BerandaView } from './components/BerandaView';
import { EvaluationQuiz } from './components/EvaluationQuiz';
import { InteractiveLabView } from './components/InteractiveLabView';
import { MateriView } from './components/MateriView';
import { TujuanView } from './components/TujuanView';
import { TECHNIQUES, type ModuleKey, type TechniqueId } from './data/curriculum';

const STORAGE_CHECKLIST_KEY = 'pjok8_sepakbola_checklist_v1';
const STORAGE_QUIZ_KEY = 'pjok8_sepakbola_quiz_best_v1';

const NAV_ITEMS: Array<{ key: ModuleKey; label: string }> = [
  { key: 'beranda', label: 'Beranda' },
  { key: 'tujuan', label: 'Tujuan' },
  { key: 'materi', label: 'Materi' },
  { key: 'animasi3d', label: 'Animasi 3D' },
  { key: 'video', label: 'Video Pembelajaran' },
  { key: 'evaluasi', label: 'Evaluasi' }
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleKey>('beranda');
  const [selectedTechId, setSelectedTechId] = useState<TechniqueId>('kick_inside');

  const [checklistState, setChecklistState] = useState<Record<string, boolean[]>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean[]>) : {};
    } catch {
      return {};
    }
  });

  const [quizBestScore, setQuizBestScore] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_QUIZ_KEY);
      return raw !== null ? Number(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKLIST_KEY, JSON.stringify(checklistState));
    } catch {
      // Ignore storage quota errors
    }
  }, [checklistState]);

  const completedTechniques = useMemo(() => {
    const map: Record<string, boolean> = {};
    TECHNIQUES.forEach((tech) => {
      const checks = checklistState[tech.id];
      map[tech.id] = Boolean(
        checks && checks.length === tech.checklist.length && checks.every(Boolean)
      );
    });
    return map;
  }, [checklistState]);

  const handleToggleChecklistItem = (
    techId: TechniqueId,
    index: number,
    total: number
  ) => {
    setChecklistState((prev) => {
      const current = prev[techId] ? [...prev[techId]] : Array(total).fill(false);
      current[index] = !current[index];
      return { ...prev, [techId]: current };
    });
  };

  const handleSaveQuizScore = (scorePct: number) => {
    setQuizBestScore((prev) => {
      const best = prev === null ? scorePct : Math.max(prev, scorePct);
      try {
        localStorage.setItem(STORAGE_QUIZ_KEY, String(best));
      } catch {
        // Ignore storage quota errors
      }
      return best;
    });
  };

  const handleNavigateModule = (mod: ModuleKey) => {
    setActiveModule(mod);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTechniqueInMode = (
    techId: TechniqueId,
    mode: 'materi' | 'animasi3d' | 'video'
  ) => {
    setSelectedTechId(techId);
    handleNavigateModule(mode);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar with exact requested 6 menu items */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavigateModule('beranda')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MPI Merdeka Bergerak
          </button>

          {/* Zone 2: Exact requested 6 menu items */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeModule === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavigateModule(item.key)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-emerald-600 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                handleNavigateModule(activeModule === 'beranda' ? 'materi' : 'evaluasi')
              }
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeModule === 'beranda' ? 'Mulai Belajar' : 'Mulai Evaluasi'}
            </button>
          </div>
        </div>

        {/* Tablet/Mobile horizontal nav strip */}
        <nav
          aria-label="Navigasi Mobile"
          className="lg:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigateModule(item.key)}
                className={`py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {activeModule === 'beranda' && (
          <BerandaView
            completedTechniques={completedTechniques}
            quizBestScore={quizBestScore}
            onNavigateModule={handleNavigateModule}
            onOpenTechniqueInMode={handleOpenTechniqueInMode}
          />
        )}

        {activeModule === 'tujuan' && (
          <TujuanView onNavigateModule={handleNavigateModule} />
        )}

        {activeModule === 'materi' && (
          <MateriView
            selectedTechId={selectedTechId}
            onSelectTechId={setSelectedTechId}
            completedTechniques={completedTechniques}
            checklistState={checklistState}
            onToggleChecklistItem={handleToggleChecklistItem}
            onOpenInMode={handleOpenTechniqueInMode}
            onNavigateModule={handleNavigateModule}
          />
        )}

        {activeModule === 'animasi3d' && (
          <InteractiveLabView
            mode="3d"
            selectedTechId={selectedTechId}
            onSelectTechId={setSelectedTechId}
            completedTechniques={completedTechniques}
            checklistState={checklistState}
            onToggleChecklistItem={handleToggleChecklistItem}
            onNavigateModule={handleNavigateModule}
          />
        )}

        {activeModule === 'video' && (
          <InteractiveLabView
            mode="video"
            selectedTechId={selectedTechId}
            onSelectTechId={setSelectedTechId}
            completedTechniques={completedTechniques}
            checklistState={checklistState}
            onToggleChecklistItem={handleToggleChecklistItem}
            onNavigateModule={handleNavigateModule}
          />
        )}

        {activeModule === 'evaluasi' && (
          <EvaluationQuiz
            bestScore={quizBestScore}
            onSaveScore={handleSaveQuizScore}
            onNavigateModule={handleNavigateModule}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Media Pembelajaran Interaktif PJOK Kelas 8 · SMPN 1 WULUHAN · Disusun oleh Ahmad Wafa Ridho Firmansyah
          </span>
          <span>Beranda · Tujuan · Materi · Animasi 3D · Video Pembelajaran · Evaluasi</span>
        </div>
      </footer>
    </div>
  );
}
