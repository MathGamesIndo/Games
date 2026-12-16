import React from 'react';
import type { MissedQuestionRecord } from '../types/game';
import { MathText } from './MathText';

interface ChalkboardReviewProps {
  missedQuestions: MissedQuestionRecord[];
  title: string;
  subtitle: string;
}

export const ChalkboardReview: React.FC<ChalkboardReviewProps> = ({
  missedQuestions,
  title,
  subtitle,
}) => {
  return (
    <section className="chalkboard-surface rounded-lg p-5 sm:p-7">
      <div className="mb-5 pb-4 border-b border-white/15">
        <h2 className="font-arcade text-sm sm:text-base text-amber-300 arcade-text-shadow">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-emerald-100/90">{subtitle}</p>
      </div>

      {missedQuestions.length === 0 ? (
        <div
          data-testid="flawless-banner"
          className="py-8 px-4 text-center bg-black/25 rounded-lg border-2 border-amber-400/70"
        >
          <p className="font-arcade text-sm sm:text-lg text-amber-300 arcade-text-shadow leading-relaxed">
            FLAWLESS VICTORY — ZERO MISSED QUESTIONS!
          </p>
          <p className="mt-2 text-sm text-emerald-100">
            Every strike landed cleanly. Pak Sladek bows in respect!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {missedQuestions.map((rec, index) => (
            <article
              key={`${rec.question.id}-${rec.questionNumber}-${index}`}
              data-testid="missed-question-card"
              className="bg-black/30 rounded-lg border border-white/15 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200/85">
                <span className="font-bold">
                  Question #{rec.questionNumber} · Unit {rec.question.unit}: {rec.question.topic}
                </span>
                <span className="font-arcade text-[9px] text-amber-300">
                  {rec.question.tier.toUpperCase()}
                </span>
              </div>

              <div className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                <MathText text={rec.question.question} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded bg-rose-950/60 border border-rose-500/50 px-3.5 py-2.5">
                  <div className="text-xs font-bold uppercase tracking-wide text-rose-300 mb-1">
                    Your Answer
                  </div>
                  <div className="text-rose-100 font-medium">
                    {rec.timedOut || rec.selectedAnswer === null ? (
                      <span className="italic font-semibold">Time Expired (60s)</span>
                    ) : (
                      <MathText text={rec.selectedAnswer} />
                    )}
                  </div>
                </div>

                <div className="rounded bg-emerald-950/60 border border-emerald-500/50 px-3.5 py-2.5">
                  <div className="text-xs font-bold uppercase tracking-wide text-emerald-300 mb-1">
                    Correct Answer
                  </div>
                  <div className="text-emerald-100 font-semibold">
                    <MathText text={rec.correctAnswer} />
                  </div>
                </div>
              </div>

              <div className="rounded bg-[#0f291c] border border-emerald-800/70 px-3.5 py-2.5 text-sm text-slate-100 leading-relaxed">
                <span className="font-bold text-amber-300 mr-1.5">Step-by-Step Solution:</span>
                <MathText text={rec.question.explanation} />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
