import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  RotateCcw,
  XCircle
} from 'lucide-react';
import {
  QUIZ_QUESTIONS,
  type ModuleKey,
  type TacticalDiagramZone
} from '../data/curriculum';
import { soccerAudio } from '../utils/soundEffects';

interface EvaluationQuizProps {
  bestScore: number | null;
  onSaveScore: (scorePct: number) => void;
  onNavigateModule: (mod: ModuleKey) => void;
}

function TacticalBoardDiagram({ zone }: { zone: TacticalDiagramZone }) {
  return (
    <div className="rounded-lg border border-emerald-800/30 bg-[#1f6a37] p-3 text-white">
      <div className="flex items-center justify-between text-[11px] text-emerald-100 mb-2">
        <span className="font-medium">Papan Situasi Lapangan</span>
        <span className="font-mono-tabular text-emerald-200">Taktik 2D</span>
      </div>

      <svg
        viewBox="0 0 260 140"
        className="w-full h-auto rounded border border-white/25 bg-[#257a40]"
        role="img"
        aria-label="Diagram taktik lapangan sepakbola"
      >
        {/* Field markings */}
        <line x1="130" y1="0" x2="130" y2="140" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <circle cx="130" cy="70" r="22" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <rect x="0" y="34" width="32" height="72" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <rect x="228" y="34" width="32" height="72" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />

        {/* Dynamic Play Vector per HOTS Scenario */}
        {zone === 'passing_lane' && (
          <>
            <line x1="65" y1="88" x2="155" y2="54" stroke="#bae6fd" strokeWidth="2" strokeDasharray="4 4" />
            <path d="M 65 88 Q 112 96 148 126" fill="none" stroke="#f87171" strokeWidth="2.2" />
            <circle cx="65" cy="88" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="155" cy="54" r="7" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
            <circle cx="76" cy="90" r="4" fill="#fff" />
          </>
        )}

        {zone === 'penalty_box' && (
          <>
            <line x1="168" y1="70" x2="254" y2="62" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="5 3" />
            <circle cx="168" cy="70" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="250" cy="70" r="6" fill="#e11d48" stroke="#fff" strokeWidth="1.5" />
            <circle cx="180" cy="70" r="4" fill="#fff" />
          </>
        )}

        {zone === 'wing_curve' && (
          <>
            <path d="M 110 112 Q 168 124 205 64" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="5 3" />
            <circle cx="110" cy="112" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="158" cy="88" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="205" cy="64" r="7" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
            <circle cx="122" cy="112" r="4" fill="#fff" />
          </>
        )}

        {zone === 'slalom_mid' && (
          <>
            <path d="M 85 70 Q 115 48 138 72 T 182 70" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="4 4" />
            <circle cx="85" cy="70" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="122" cy="55" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="145" cy="88" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="96" cy="70" r="4" fill="#fff" />
          </>
        )}

        {zone === 'counter_sprint' && (
          <>
            <line x1="65" y1="106" x2="212" y2="96" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="6 3" />
            <circle cx="65" cy="106" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="42" cy="96" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="82" cy="105" r="4" fill="#fff" />
          </>
        )}

        {zone === 'shield_dribble' && (
          <>
            <path d="M 120 34 Q 145 18 182 22" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="4 3" />
            <circle cx="120" cy="34" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="136" cy="54" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="126" cy="24" r="4" fill="#fff" />
          </>
        )}

        {zone === 'cushion_trap' && (
          <>
            <line x1="24" y1="72" x2="96" y2="72" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="24" cy="72" r="7" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
            <circle cx="102" cy="72" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="126" cy="64" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="86" cy="72" r="4" fill="#fff" />
          </>
        )}

        {zone === 'sole_lock' && (
          <>
            <line x1="128" y1="70" x2="188" y2="70" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="4 3" />
            <circle cx="192" cy="70" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="206" cy="52" r="6" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="206" cy="88" r="6" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="182" cy="70" r="4" fill="#fff" />
          </>
        )}

        {zone === 'aerial_thigh' && (
          <>
            <path d="M 205 55 Q 168 18 130 70" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="4 4" />
            <circle cx="205" cy="55" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="130" cy="70" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="144" cy="58" r="4" fill="#fff" />
          </>
        )}

        {zone === 'transition' && (
          <>
            <path d="M 75 72 Q 105 32 130 70" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 3" />
            <path d="M 130 70 Q 152 88 170 68" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
            <line x1="170" y1="68" x2="215" y2="48" stroke="#10b981" strokeWidth="2.4" />
            <circle cx="130" cy="70" r="7" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
            <circle cx="155" cy="64" r="7" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <circle cx="215" cy="48" r="7" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
            <circle cx="138" cy="72" r="4" fill="#fff" />
          </>
        )}
      </svg>

      <div className="mt-2 flex items-center gap-4 text-[10px] text-emerald-100">
        <span>Hijau: Pemain Kita</span>
        <span>·</span>
        <span>Biru: Rekan</span>
        <span>·</span>
        <span>Merah: Lawan</span>
      </div>
    </div>
  );
}

export function EvaluationQuiz({
  bestScore,
  onSaveScore,
  onNavigateModule
}: EvaluationQuizProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(
    () => QUIZ_QUESTIONS.map(() => null)
  );
  const [showSummary, setShowSummary] = useState(false);

  const q = QUIZ_QUESTIONS[currentIdx];
  const selectedOption = answers[currentIdx];
  const isAnswered = selectedOption !== null;

  const handleSelectOption = (optIdx: number) => {
    if (isAnswered) return;
    const next = [...answers];
    next[currentIdx] = optIdx;
    setAnswers(next);
  };

  const handleNext = () => {
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      const correctTotal = answers.reduce<number>(
        (acc, ans, idx) => (ans === QUIZ_QUESTIONS[idx].correctIndex ? acc + 1 : acc),
        0
      );
      const pct = Math.round((correctTotal / QUIZ_QUESTIONS.length) * 100);
      onSaveScore(pct);
      soccerAudio.playWhistle();
      setShowSummary(true);
    }
  };

  const handleRetry = () => {
    setAnswers(QUIZ_QUESTIONS.map(() => null));
    setCurrentIdx(0);
    setShowSummary(false);
  };

  if (showSummary) {
    const correctCount = answers.reduce<number>(
      (acc, ans, idx) => (ans === QUIZ_QUESTIONS[idx].correctIndex ? acc + 1 : acc),
      0
    );
    const pct = Math.round((correctCount / QUIZ_QUESTIONS.length) * 100);
    const rankTitle =
      pct >= 90
        ? 'Pelatih Utama (Sangat Baik)'
        : pct >= 75
        ? 'Asisten Taktik (Baik)'
        : pct >= 60
        ? 'Pemain Inti (Cukup)'
        : 'Perlu Pendalaman Materi';

    const categoryBreakdown = [
      'Menendang Bola',
      'Menggiring Bola',
      'Menghentikan Bola',
      'Kombinasi Gerak'
    ].map((cat) => {
      const items = QUIZ_QUESTIONS.map((item, idx) => ({ item, idx })).filter(
        ({ item }) => item.category === cat
      );
      const correct = items.filter(({ item, idx }) => answers[idx] === item.correctIndex).length;
      return { cat, correct, total: items.length };
    });

    return (
      <section className="max-w-[980px] mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <Award className="w-4 h-4" />
                <span>Rapor Misi Pelatih Muda · Piala Antar-SMP</span>
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Hasil Evaluasi HOTS Sepakbola
              </h1>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Skor Akhir</p>
              <p className="font-display text-4xl font-bold font-mono-tabular text-emerald-700">
                {pct}%
              </p>
            </div>
          </div>

          {/* 3-Column Score Summary */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Analisis Kasus Tepat</p>
              <p className="mt-1 font-display text-xl font-bold font-mono-tabular text-slate-900">
                {correctCount} / {QUIZ_QUESTIONS.length} Kasus
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Predikat Taktik</p>
              <p className="mt-1 font-display text-xl font-bold text-slate-900">{rankTitle}</p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Skor Terbaik Tercatat</p>
              <p className="mt-1 font-display text-xl font-bold font-mono-tabular text-emerald-700">
                {bestScore ?? pct}%
              </p>
            </div>
          </div>

          {/* Per-Category Mastery Breakdown */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {categoryBreakdown.map((b) => (
              <div key={b.cat} className="rounded-lg border border-slate-200 p-3 bg-white">
                <p className="text-[11px] text-slate-500 truncate">{b.cat}</p>
                <p className="mt-1 font-mono-tabular text-sm font-bold text-slate-900">
                  {b.correct}/{b.total} Benar
                </p>
              </div>
            ))}
          </div>

          {/* Full 10-Case Review */}
          <div className="mt-8 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Pembahasan Seluruh 10 Kasus Pertandingan
            </h2>
            {QUIZ_QUESTIONS.map((item, idx) => {
              const userAns = answers[idx];
              const ok = userAns === item.correctIndex;
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-4 ${
                    ok ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div className="text-xs sm:text-sm space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">{item.themeTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.cognitiveLevel}</span>
                      </div>
                      <p className="font-semibold text-slate-900">{item.question}</p>
                      <p className="text-slate-700">
                        Keputusan tepat:{' '}
                        <span className="font-semibold text-slate-900">
                          {item.options[item.correctIndex]}
                        </span>
                      </p>
                      <p className="text-slate-600 text-xs leading-relaxed">
                        {item.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigateModule('beranda')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>

            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi Misi Evaluasi</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1060px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
      {/* Themed Match-Analysis Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 pb-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-emerald-700">
              Menu 06 · Misi Pelatih Muda (Piala Antar-SMP)
            </span>
            <span aria-hidden="true">·</span>
            <span>{q.cognitiveLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{q.category}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Evaluasi HOTS: Analisis Kasus Pertandingan
          </h1>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-slate-700">
          Kasus {currentIdx + 1} / {QUIZ_QUESTIONS.length}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
        <div
          className="h-full bg-emerald-600 transition-transform duration-200 origin-left"
          style={{
            transform: `scaleX(${(currentIdx + (isAnswered ? 1 : 0)) / QUIZ_QUESTIONS.length})`
          }}
        />
      </div>

      {/* Main Split: Tactical Scenario & Pitch Board (Left) + HOTS Decision Options (Right) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Match Case Brief + 2D Tactical Board */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <ClipboardList className="w-4 h-4" />
              <span>{q.themeTitle}</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{q.scenario}</p>
          </div>

          <TacticalBoardDiagram zone={q.tacticalZone} />
        </div>

        {/* Right: Analytical Question & Options */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
            {q.question}
          </h2>

          <div className="mt-5 space-y-2.5">
            {q.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === q.correctIndex;

              let cardStyle =
                'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50';
              if (isAnswered) {
                if (isCorrect) {
                  cardStyle = 'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                } else if (isSelected && !isCorrect) {
                  cardStyle = 'border-rose-400 bg-rose-50/70 text-rose-950';
                } else {
                  cardStyle = 'border-slate-200 bg-slate-50/50 text-slate-500';
                }
              }

              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left flex items-center justify-between gap-3 rounded-lg border p-4 transition-colors cursor-pointer disabled:cursor-default ${cardStyle}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0 mt-0.5">
                      {letter}
                    </span>
                    <span className="text-sm leading-relaxed">{opt}</span>
                  </div>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-900">
                {selectedOption === q.correctIndex
                  ? 'Analisis Pelatih Tepat'
                  : 'Evaluasi Ulang — Catatan Pelatih'}
              </p>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">{q.explanation}</p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <button
              type="button"
              disabled={!isAnswered}
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span>
                {currentIdx === QUIZ_QUESTIONS.length - 1
                  ? 'Lihat Rapor Evaluasi'
                  : 'Kasus Berikutnya'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
