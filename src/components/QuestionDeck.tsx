import React from 'react';
import type { PresentedQuestion } from '../types/game';
import { MathText } from './MathText';

interface QuestionDeckProps {
  question: PresentedQuestion;
  selectedOptionIndex: number | null;
  isResolving: boolean;
  onSelectOption: (index: number) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuestionDeck: React.FC<QuestionDeckProps> = ({
  question,
  selectedOptionIndex,
  isResolving,
  onSelectOption,
}) => {
  return (
    <section
      aria-label="Math Challenge"
      className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-4 flex-1 flex flex-col justify-center"
    >
      {/* Question Prompt Chalkboard Card */}
      <div className="chalkboard-surface rounded-lg px-4 py-3.5 sm:px-6 sm:py-4 mb-3 sm:mb-4">
        <div className="flex items-center justify-between gap-3 mb-1.5 text-xs text-emerald-200/85 font-semibold">
          <span>
            Unit {question.item.unit}: {question.item.unitTitle}
          </span>
          <span className="font-mono-tabular">#{question.item.id}</span>
        </div>
        <div
          data-testid="question-prompt"
          className="text-base sm:text-lg md:text-xl font-semibold text-white leading-relaxed"
        >
          <MathText text={question.item.question} />
        </div>
      </div>

      {/* 4 Shuffled A / B / C / D Answer Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
        {question.shuffledOptions.map((optText, idx) => {
          const isSelected = selectedOptionIndex === idx;
          const isCorrectChoice = idx === question.correctIndex;

          let stateStyle =
            'bg-[#161e2e] border-slate-600 hover:border-amber-400 hover:bg-[#1e293d] text-slate-100 shadow-[0_4px_0_#090c12]';

          if (isResolving) {
            if (isCorrectChoice) {
              stateStyle =
                'bg-emerald-950/90 border-emerald-400 text-emerald-100 shadow-[0_4px_0_#064e3b]';
            } else if (isSelected && !isCorrectChoice) {
              stateStyle =
                'bg-rose-950/90 border-rose-400 text-rose-100 shadow-[0_4px_0_#881337]';
            } else {
              stateStyle = 'bg-[#121824] border-slate-700/70 text-slate-400 opacity-70';
            }
          }

          return (
            <button
              key={`${question.item.id}-${idx}`}
              type="button"
              disabled={isResolving}
              data-testid={`answer-option-${OPTION_LETTERS[idx]}`}
              onClick={() => onSelectOption(idx)}
              className={`group flex items-center gap-3.5 w-full text-left px-4 py-3 sm:py-3.5 rounded-lg border-2 transition-all cursor-pointer disabled:cursor-default active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${stateStyle}`}
            >
              <span
                className={`shrink-0 w-9 h-9 rounded flex items-center justify-center font-arcade text-xs border-2 ${
                  isResolving && isCorrectChoice
                    ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                    : isResolving && isSelected && !isCorrectChoice
                      ? 'bg-rose-500 border-rose-200 text-white'
                      : 'bg-[#0b1019] border-amber-500/70 text-amber-300 group-hover:border-amber-300'
                }`}
              >
                {OPTION_LETTERS[idx]}
              </span>
              <span className="flex-1 text-sm sm:text-base font-medium leading-snug break-words">
                <MathText text={optText} />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
