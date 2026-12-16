import React from 'react';
import {
  ALL_TIERS,
  UNIT_LABELS,
  getAccuracyPercent,
} from '../game/engine';
import type { GameEngineState } from '../types/game';
import { ChalkboardReview } from './ChalkboardReview';

interface EndScreenProps {
  state: GameEngineState;
  bossPortraitUrl: string;
  playerPortraitUrl: string;
  onRematch: () => void;
  onBackToTitle: () => void;
}

export const EndScreen: React.FC<EndScreenProps> = ({
  state,
  bossPortraitUrl,
  playerPortraitUrl,
  onRematch,
  onBackToTitle,
}) => {
  const isVictory = state.outcome === 'victory';
  const overallAcc =
    getAccuracyPercent(state.stats.totalCorrect, state.stats.totalAttempted) ?? 0;

  return (
    <main className="min-h-screen w-full bg-[#0b0f17] px-4 py-6 sm:py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Outcome Hero Banner */}
        <section className="snes-panel rounded-lg p-5 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 overflow-hidden shrink-0 ${
                isVictory ? 'border-amber-400 bg-amber-500' : 'border-sky-400 bg-sky-500'
              }`}
            >
              <img
                src={isVictory ? playerPortraitUrl : bossPortraitUrl}
                alt={isVictory ? state.playerName : 'Pak Sladek'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pixelated scale-110"
              />
            </div>

            <div>
              <h1
                data-testid="end-screen-heading"
                className={`font-arcade text-lg sm:text-2xl arcade-text-shadow-lg ${
                  isVictory ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {isVictory ? 'K.O.! YOU WIN!' : 'K.O.! PAK SLADEK WINS!'}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-200">
                {isVictory
                  ? `${state.playerName} defeated Pak Sladek with ${state.playerHp} HP remaining!`
                  : `"BACK TO CLASS" Study Mode — Review the ${state.missedQuestions.length} missed ${
                      state.missedQuestions.length === 1 ? 'problem' : 'problems'
                    } below before your rematch.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={onRematch}
              className="px-5 py-3.5 rounded bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-arcade text-xs sm:text-sm border-2 border-amber-200 shadow-[0_4px_0_#92400e] transition-all cursor-pointer"
            >
              {isVictory ? 'PLAY AGAIN' : 'BACK TO THE DOJO (REMATCH)'}
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="px-4 py-3.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs sm:text-sm border border-slate-600 transition-colors cursor-pointer"
            >
              Title Screen
            </button>
          </div>
        </section>

        {/* Victory Match Stats & Accuracy Breakdown by Tier and Unit */}
        {isVictory && (
          <section
            data-testid="victory-breakdown"
            className="snes-panel rounded-lg p-5 sm:p-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-700">
              <h2 className="font-arcade text-xs sm:text-sm text-amber-300">
                MATCH STATS &amp; ACCURACY BREAKDOWN
              </h2>
              <div className="flex items-center gap-5 text-sm font-mono-tabular">
                <span>
                  Accuracy: <strong className="text-emerald-300">{overallAcc}%</strong> (
                  {state.stats.totalCorrect}/{state.stats.totalAttempted})
                </span>
                <span>
                  Max Streak: <strong className="text-sky-300">{state.stats.maxCombo}</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* By Question Tier */}
              <div className="space-y-3">
                <h3 className="text-xs font-arcade text-slate-300">BY QUESTION TIER</h3>
                {ALL_TIERS.map((tier) => {
                  const bucket = state.stats.byTier[tier];
                  const pct = getAccuracyPercent(bucket.correct, bucket.attempted);
                  return (
                    <div key={tier} className="space-y-1">
                      <div className="flex justify-between text-xs sm:text-sm font-semibold">
                        <span className="text-slate-200">{tier}</span>
                        <span className="font-mono-tabular text-slate-300">
                          {pct === null
                            ? '— (0/0)'
                            : `${pct}% (${bucket.correct}/${bucket.attempted})`}
                        </span>
                      </div>
                      <div className="h-3 rounded bg-slate-900 border border-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-300"
                          style={{ width: `${pct ?? 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* By Unit 1-4 */}
              <div className="space-y-3">
                <h3 className="text-xs font-arcade text-slate-300">BY UNIT (1–4)</h3>
                {([1, 2, 3, 4] as const).map((unitNum) => {
                  const bucket = state.stats.byUnit[unitNum];
                  const pct = getAccuracyPercent(bucket.correct, bucket.attempted);
                  return (
                    <div key={unitNum} className="space-y-1">
                      <div className="flex justify-between text-xs sm:text-sm font-semibold gap-2">
                        <span className="text-slate-200 truncate">{UNIT_LABELS[unitNum]}</span>
                        <span className="font-mono-tabular text-slate-300 shrink-0">
                          {pct === null
                            ? '— (0/0)'
                            : `${pct}% (${bucket.correct}/${bucket.attempted})`}
                        </span>
                      </div>
                      <div className="h-3 rounded bg-slate-900 border border-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-sky-400 transition-all duration-300"
                          style={{ width: `${pct ?? 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Missed Questions Chalkboard Review (Missed Only!) */}
        <ChalkboardReview
          missedQuestions={state.missedQuestions}
          title={
            isVictory
              ? 'MISSED QUESTIONS CHALKBOARD REVIEW'
              : '"BACK TO CLASS" CHALKBOARD STUDY REVIEW'
          }
          subtitle={
            isVictory
              ? 'Only questions missed or timed out during your victory run are listed below.'
              : 'Study the step-by-step solutions for the exact questions you missed before jumping back into the dojo.'
          }
        />
      </div>
    </main>
  );
};
