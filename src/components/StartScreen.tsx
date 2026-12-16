import React from 'react';
import { FIGHTER_AVATARS } from '../game/avatars';
import { UNIT_LABELS } from '../game/engine';
import type { FighterAvatarId, UnitFilter } from '../types/game';

interface StartScreenProps {
  bossPortraitUrl: string;
  playerPortraits: Record<FighterAvatarId, string>;
  selectedAvatarId: FighterAvatarId;
  playerName: string;
  unitFilter: UnitFilter;
  onSelectAvatar: (id: FighterAvatarId) => void;
  onChangePlayerName: (name: string) => void;
  onChangeUnitFilter: (filter: UnitFilter) => void;
  onStart: () => void;
}

const UNIT_OPTIONS: Array<{ value: UnitFilter; label: string }> = [
  { value: 'all', label: 'All Units (Semester 1)' },
  { value: 1, label: UNIT_LABELS[1] },
  { value: 2, label: UNIT_LABELS[2] },
  { value: 3, label: UNIT_LABELS[3] },
  { value: 4, label: UNIT_LABELS[4] },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  bossPortraitUrl,
  playerPortraits,
  selectedAvatarId,
  playerName,
  unitFilter,
  onSelectAvatar,
  onChangePlayerName,
  onChangeUnitFilter,
  onStart,
}) => {
  const displayName = playerName.trim() || 'PLAYER 1';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart();
  };

  return (
    <main className="min-h-screen w-full bg-[#0b0f17] flex flex-col items-center justify-between px-4 py-6 sm:py-8 relative overflow-hidden">
      {/* Retro 16-bit classroom chalkboard subtle horizon backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, #132a20 0%, #0b0f17 65%), repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
        }}
      />

      <div className="relative z-10 w-full max-w-5xl my-auto">
        {/* Custom Arcade Emblem & Title Lockup */}
        <div className="text-center mb-6 sm:mb-7">
          <svg
            viewBox="0 0 640 72"
            className="w-full max-w-xl mx-auto h-auto mb-2 drop-shadow-[0_4px_0_#000]"
            aria-hidden="true"
          >
            <rect x="24" y="8" width="592" height="54" rx="4" fill="#182234" stroke="#f59e0b" strokeWidth="4" />
            <rect x="30" y="14" width="580" height="42" rx="2" fill="#0f172a" stroke="#b45309" strokeWidth="2" />
            <text
              x="320"
              y="43"
              textAnchor="middle"
              fill="#fde047"
              fontFamily="'Press Start 2P', monospace"
              fontSize="21"
              letterSpacing="1.5"
            >
              SEMESTER SHOWDOWN
            </text>
          </svg>

          <h1 className="font-arcade text-lg sm:text-2xl md:text-3xl text-white arcade-text-shadow-lg tracking-wide text-balance">
            PAK SLADEK&apos;S DOJO
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 font-semibold">
            Math 2 Final Review Battle
          </p>
        </div>

        {/* Asymmetric Arcade VS Showcase + Match Setup */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.08fr] gap-6 items-stretch">
          {/* Left: Clean Fighter Matchup Chalkboard Card */}
          <section className="chalkboard-surface rounded-lg p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 my-auto py-3">
              {/* Selected Challenger Portrait */}
              <div className="flex flex-col items-center text-center flex-1">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-amber-400 bg-sky-500 overflow-hidden shadow-[0_6px_0_#000]">
                  {playerPortraits[selectedAvatarId] && (
                    <img
                      src={playerPortraits[selectedAvatarId]}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover pixelated scale-110"
                    />
                  )}
                </div>
                <span className="mt-3 font-arcade text-[11px] text-amber-300 arcade-text-shadow truncate max-w-[150px]">
                  {displayName}
                </span>
                <span className="text-xs text-emerald-200/85 mt-1 font-medium">
                  The Student
                </span>
              </div>

              {/* Arcade VS Emblem */}
              <div className="shrink-0 flex flex-col items-center px-1">
                <span className="font-arcade text-2xl sm:text-3xl text-rose-400 arcade-text-shadow-lg italic">
                  VS
                </span>
                <span className="mt-2 text-[11px] font-bold text-emerald-200 tracking-wide">
                  60s CLOCK
                </span>
              </div>

              {/* Boss Portrait: Pak Sladek */}
              <div className="flex flex-col items-center text-center flex-1">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-sky-400 bg-sky-500 overflow-hidden shadow-[0_6px_0_#000]">
                  {bossPortraitUrl ? (
                    <img
                      src={bossPortraitUrl}
                      alt="Pak Sladek Boss Portrait"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover pixelated scale-110"
                    />
                  ) : (
                    <div className="w-full h-full bg-sky-500" />
                  )}
                </div>
                <span className="mt-3 font-arcade text-[11px] text-sky-300 arcade-text-shadow">
                  PAK SLADEK
                </span>
                <span className="text-xs text-emerald-200/85 mt-1 font-medium">
                  Math 2 Sensei
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="bg-black/25 rounded p-2.5">
                <div className="font-arcade text-[9px] text-amber-300">1 HIT</div>
                <div className="text-slate-100 font-semibold mt-1">Quick Jab</div>
              </div>
              <div className="bg-black/25 rounded p-2.5">
                <div className="font-arcade text-[9px] text-amber-300">2 COMBO</div>
                <div className="text-slate-100 font-semibold mt-1">Roundhouse</div>
              </div>
              <div className="bg-black/25 rounded p-2.5">
                <div className="font-arcade text-[9px] text-sky-300">3+ COMBO</div>
                <div className="text-slate-100 font-semibold mt-1">Hadouken</div>
              </div>
            </div>
          </section>

          {/* Right: Avatar Picker, Match Configuration & Press Start */}
          <form
            onSubmit={handleSubmit}
            className="snes-panel rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              {/* 4 Selectable Student Avatars */}
              <div>
                <div className="font-arcade text-[10px] text-amber-300 mb-2">
                  CHOOSE YOUR FIGHTER
                </div>
                <div className="grid grid-cols-4 gap-2.5">
                  {FIGHTER_AVATARS.map((fighter, idx) => {
                    const isSelected = fighter.id === selectedAvatarId;
                    return (
                      <button
                        key={fighter.id}
                        type="button"
                        data-testid={`avatar-option-${fighter.id}`}
                        aria-label={`Select fighter avatar ${idx + 1}`}
                        aria-pressed={isSelected}
                        onClick={() => onSelectAvatar(fighter.id)}
                        className={`flex items-center justify-center p-2.5 rounded border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                          isSelected
                            ? 'bg-amber-400/15 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                            : 'bg-[#0c111a] border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <div
                          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 bg-sky-500 ${
                            isSelected ? 'border-amber-300' : 'border-slate-600'
                          }`}
                        >
                          {playerPortraits[fighter.id] && (
                            <img
                              src={playerPortraits[fighter.id]}
                              alt={`Fighter avatar ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover pixelated scale-110"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="player-name-input"
                    className="block font-arcade text-[9px] text-amber-300 mb-1.5"
                  >
                    FIGHTER NAME (OPTIONAL)
                  </label>
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={16}
                    value={playerName}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="PLAYER 1"
                    className="w-full px-3 py-2 rounded bg-[#0c111a] border-2 border-slate-600 text-sm text-white font-semibold placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="unit-filter-select"
                    className="block font-arcade text-[9px] text-amber-300 mb-1.5"
                  >
                    UNIT SELECTOR (OPTIONAL)
                  </label>
                  <select
                    id="unit-filter-select"
                    value={String(unitFilter)}
                    onChange={(e) => {
                      const v = e.target.value;
                      onChangeUnitFilter(v === 'all' ? 'all' : (Number(v) as 1 | 2 | 3 | 4));
                    }}
                    className="w-full px-3 py-2 rounded bg-[#0c111a] border-2 border-slate-600 text-sm text-white font-semibold focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {UNIT_OPTIONS.map((opt) => (
                      <option key={String(opt.value)} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed bg-[#0c111a] border border-slate-800 rounded p-3">
                No repeated questions during a match. Watch out—if Pak Sladek hits you twice in a row, expect his corniest math puns!
              </div>
            </div>

            <button
              type="submit"
              data-start="true"
              className="w-full py-4 px-6 rounded bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-arcade text-sm sm:text-base tracking-wide border-2 border-amber-200 shadow-[0_5px_0_#92400e] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            >
              PRESS START
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Flat Control Hint */}
      <p className="relative z-10 mt-6 text-xs text-slate-400 text-center">
        Press Enter or Space to Start · Keys A–D or 1–4 Answer · P Pause · M Mute
      </p>
    </main>
  );
};
