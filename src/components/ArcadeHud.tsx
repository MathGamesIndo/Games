import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { QuestionTier } from '../types/game';
import { MAX_BOSS_HP, MAX_PLAYER_HP } from '../game/engine';

interface ArcadeHudProps {
  playerName: string;
  playerHp: number;
  bossHp: number;
  comboStreak: number;
  currentTier: QuestionTier;
  currentUnit: number;
  currentTopic: string;
  timeLeft: number;
  questionNumber: number;
  playerPortraitUrl: string;
  bossPortraitUrl: string;
  muted: boolean;
  paused: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

export const ArcadeHud: React.FC<ArcadeHudProps> = ({
  playerName,
  playerHp,
  bossHp,
  comboStreak,
  currentTier,
  currentUnit,
  currentTopic,
  timeLeft,
  questionNumber,
  playerPortraitUrl,
  bossPortraitUrl,
  muted,
  paused,
  onToggleMute,
  onTogglePause,
  onRestart,
}) => {
  const [playerGhostHp, setPlayerGhostHp] = useState(playerHp);
  const [bossGhostHp, setBossGhostHp] = useState(bossHp);

  useEffect(() => {
    const id = setTimeout(() => setPlayerGhostHp(playerHp), 360);
    return () => clearTimeout(id);
  }, [playerHp]);

  useEffect(() => {
    const id = setTimeout(() => setBossGhostHp(bossHp), 360);
    return () => clearTimeout(id);
  }, [bossHp]);

  const playerPct = Math.max(0, Math.min(100, (playerHp / MAX_PLAYER_HP) * 100));
  const playerGhostPct = Math.max(0, Math.min(100, (playerGhostHp / MAX_PLAYER_HP) * 100));
  const bossPct = Math.max(0, Math.min(100, (bossHp / MAX_BOSS_HP) * 100));
  const bossGhostPct = Math.max(0, Math.min(100, (bossGhostHp / MAX_BOSS_HP) * 100));

  const tierColors: Record<QuestionTier, string> = {
    Direct: 'text-emerald-300 border-emerald-500/60 bg-emerald-950/70',
    Multilayered: 'text-amber-300 border-amber-500/60 bg-amber-950/70',
    'Combined Skills': 'text-rose-300 border-rose-500/70 bg-rose-950/70',
  };

  const timerUrgent = timeLeft <= 10;

  return (
    <header className="sticky top-0 z-30 w-full bg-[#0d121c] border-b-2 border-slate-800 px-3 sm:px-6 pt-3 pb-2.5 select-none">
      <div className="max-w-6xl mx-auto">
        {/* Top Street Fighter Health Bars & Shot Clock Row */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {/* LEFT: PLAYER HEALTH BAR */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="relative shrink-0 w-11 h-11 sm:w-14 sm:h-14 rounded-full border-3 border-amber-400 bg-sky-500 overflow-hidden shadow-[0_0_0_2px_#000]">
              {playerPortraitUrl ? (
                <img
                  src={playerPortraitUrl}
                  alt={playerName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover pixelated scale-110"
                />
              ) : (
                <div className="w-full h-full bg-amber-500" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="font-arcade text-[9px] sm:text-xs text-amber-300 truncate arcade-text-shadow">
                  {playerName}
                </span>
                <span
                  data-testid="player-hp-text"
                  className="font-mono-tabular text-[11px] sm:text-xs font-bold text-slate-200 shrink-0"
                >
                  {playerHp}/{MAX_PLAYER_HP} HP
                </span>
              </div>

              <div className="relative h-5 sm:h-6 bg-red-950 border-2 border-slate-100 shadow-[0_3px_0_#000] overflow-hidden">
                <div
                  className="absolute inset-y-0 right-0 bg-red-500/80 transition-[width] duration-300"
                  style={{ width: `${playerGhostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 transition-[width] duration-150"
                  style={{ width: `${playerPct}%` }}
                />
                <div className="absolute inset-0 flex justify-between pointer-events-none opacity-25">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="w-px h-full bg-black" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* CENTER: GLOWING 60s ARCADE TIMER + UTILITY BUTTONS */}
          <div className="flex flex-col items-center justify-center px-1 sm:px-3">
            <div
              data-testid="arcade-timer"
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded border-2 bg-[#070a10] shadow-[0_0_16px_rgba(245,158,11,0.28)] ${
                timerUrgent
                  ? 'border-red-500 text-red-400 animate-pulse'
                  : 'border-amber-400 text-amber-300'
              }`}
            >
              <span className="font-arcade text-base sm:text-2xl tabular-nums arcade-text-shadow leading-none block">
                {String(timeLeft).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 mt-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                tabIndex={-1}
                aria-label={paused ? 'Resume game' : 'Pause game'}
                title="Pause (P)"
                className="w-7 h-7 flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                tabIndex={-1}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title="Mute (M)"
                className="w-7 h-7 flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                tabIndex={-1}
                aria-label="Restart match"
                title="Restart Match"
                className="w-7 h-7 flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RIGHT: PAK SLADEK BOSS HEALTH BAR */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-row-reverse">
            <div className="relative shrink-0 w-11 h-11 sm:w-14 sm:h-14 rounded-full border-3 border-sky-400 bg-sky-500 overflow-hidden shadow-[0_0_0_2px_#000]">
              {bossPortraitUrl ? (
                <img
                  src={bossPortraitUrl}
                  alt="Pak Sladek"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover pixelated scale-110"
                />
              ) : (
                <div className="w-full h-full bg-sky-500" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2 mb-1 flex-row-reverse">
                <span className="font-arcade text-[9px] sm:text-xs text-sky-300 truncate arcade-text-shadow">
                  PAK SLADEK
                </span>
                <span
                  data-testid="boss-hp-text"
                  className="font-mono-tabular text-[11px] sm:text-xs font-bold text-slate-200 shrink-0"
                >
                  {bossHp}/{MAX_BOSS_HP} HP
                </span>
              </div>

              <div className="relative h-5 sm:h-6 bg-red-950 border-2 border-slate-100 shadow-[0_3px_0_#000] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-red-500/80 transition-[width] duration-300"
                  style={{ width: `${bossGhostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 transition-[width] duration-150"
                  style={{ width: `${bossPct}%` }}
                />
                <div className="absolute inset-0 flex justify-between pointer-events-none opacity-25">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="w-px h-full bg-black" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-HUD Status Strip: Question Tier, Unit/Topic, Combo Streak */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              data-testid="tier-indicator"
              className={`font-arcade text-[9px] sm:text-[10px] px-2.5 py-1 border rounded uppercase whitespace-nowrap ${tierColors[currentTier]}`}
            >
              {currentTier.toUpperCase()}
            </span>
            <span className="text-slate-300 font-semibold truncate">
              Q{questionNumber} · Unit {currentUnit} · {currentTopic}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              data-testid="combo-badge"
              className={`font-arcade text-[10px] px-2.5 py-1 rounded border whitespace-nowrap ${
                comboStreak >= 3
                  ? 'border-sky-400 bg-sky-950/80 text-sky-300'
                  : comboStreak === 2
                    ? 'border-amber-400 bg-amber-950/80 text-amber-300'
                    : comboStreak === 1
                      ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {comboStreak >= 3
                ? `${comboStreak} HIT SUPER!`
                : comboStreak === 2
                  ? '2 HIT COMBO!'
                  : comboStreak === 1
                    ? '1 HIT STREAK'
                    : '0 COMBO'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
