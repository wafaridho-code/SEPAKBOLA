import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { QUIZ_QUESTIONS, type ModuleKey } from '../data/curriculum';
import { soccerAudio } from '../utils/soundEffects';

interface EvaluationQuizProps {
  bestScore: number | null;
  onSaveScore: (scorePct: number) => void;
  onNavigateModule: (mod: ModuleKey) => void;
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
    const predicate =
      pct >= 88
        ? 'Sangat Baik'
        : pct >= 75
        ? 'Baik (Memenuhi KKM)'
        : pct >= 60
        ? 'Cukup (Perlu Latihan Tambahan)'
        : 'Perlu Bimbingan';

    return (
      <section className="max-w-[920px] mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-emerald-700">Hasil Evaluasi PJOK Kelas 8</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Rekap Pemahaman Teknik Sepakbola
              </h1>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Nilai Akhir</p>
              <p className="font-display text-4xl font-bold font-mono-tabular text-emerald-700">
                {pct}%
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Jawaban Benar</p>
              <p className="mt-1 font-display text-xl font-bold font-mono-tabular text-slate-900">
                {correctCount} / {QUIZ_QUESTIONS.length} Soal
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Predikat Capaian</p>
              <p className="mt-1 font-display text-xl font-bold text-slate-900">{predicate}</p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Skor Terbaik Tercatat</p>
              <p className="mt-1 font-display text-xl font-bold font-mono-tabular text-emerald-700">
                {bestScore ?? pct}%
              </p>
            </div>
          </div>

          {/* Per-question review list */}
          <div className="mt-8 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Tinjauan Jawaban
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
                    <div className="text-xs sm:text-sm">
                      <p className="font-semibold text-slate-900">
                        {idx + 1}. {item.question}
                      </p>
                      <p className="mt-1 text-slate-600">
                        Jawaban benar:{' '}
                        <span className="font-semibold text-slate-900">
                          {item.options[item.correctIndex]}
                        </span>
                      </p>
                      <p className="mt-1 text-slate-600 text-xs leading-relaxed">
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
              onClick={() => onNavigateModule('pengantar')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Pengantar</span>
            </button>

            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi Kuis Evaluasi</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[860px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-emerald-700">Tahap 4 · Evaluasi</span>
            <span aria-hidden="true">·</span>
            <span>{q.category}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Kuis Pemahaman Teknik Sepakbola
          </h1>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-slate-700">
          Soal {currentIdx + 1} / {QUIZ_QUESTIONS.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
        <div
          className="h-full bg-emerald-600 transition-transform duration-200 origin-left"
          style={{
            transform: `scaleX(${(currentIdx + (isAnswered ? 1 : 0)) / QUIZ_QUESTIONS.length})`
          }}
        />
      </div>

      {/* Question Card */}
      <div className="mt-6 rounded-xl bg-white border border-slate-200 p-6 sm:p-8">
        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
          {q.question}
        </h2>

        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = idx === q.correctIndex;

            let cardStyle = 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50';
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
                  <span className="text-sm sm:text-[15px] leading-relaxed">{opt}</span>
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

        {/* Immediate Explanatory Feedback */}
        {isAnswered && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-900">
              {selectedOption === q.correctIndex
                ? 'Jawaban Tepat'
                : 'Belum Tepat — Perhatikan Pembahasan'}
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
              {currentIdx === QUIZ_QUESTIONS.length - 1 ? 'Lihat Hasil Evaluasi' : 'Soal Berikutnya'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
