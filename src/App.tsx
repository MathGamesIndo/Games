import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeHud } from './components/ArcadeHud';
import { ArenaCanvas, type ArenaCombatEvent } from './components/ArenaCanvas';
import { EndScreen } from './components/EndScreen';
import { QuestionDeck } from './components/QuestionDeck';
import { StartScreen } from './components/StartScreen';
import { getFighterAvatar } from './game/avatars';
import {
  SHOT_CLOCK_SECONDS,
  createEmptySessionUsedByTier,
  createInitialMatchState,
  getTargetTierForBossHp,
  resolveTurnSubmission,
} from './game/engine';
import type {
  FighterAvatarId,
  GameEngineState,
  GameModeState,
  QuestionItem,
  SessionUsedByTier,
  UnitFilter,
} from './types/game';
import { sound } from './utils/sound';
import {
  type ProcessedBossSprites,
  type ProcessedPlayerSprites,
  createAllPlayerPortraits,
  loadAndProcessAllPlayerSprites,
  loadAndProcessBossSprites,
} from './utils/spriteSheet';

export default function App() {
  const [bank, setBank] = useState<QuestionItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bossSprites, setBossSprites] = useState<ProcessedBossSprites | null>(null);
  const [playerSprites, setPlayerSprites] = useState<
    Record<FighterAvatarId, ProcessedPlayerSprites> | null
  >(null);
  const [playerPortraits, setPlayerPortraits] = useState<Record<FighterAvatarId, string>>({
    kenji: '',
    sora: '',
    tariq: '',
    maya: '',
  });

  const [selectedAvatarId, setSelectedAvatarId] = useState<FighterAvatarId>('kenji');
  const [playerNameInput, setPlayerNameInput] = useState<string>('');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');

  const [mode, setMode] = useState<GameModeState>('title');
  const [engineState, setEngineState] = useState<GameEngineState | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(SHOT_CLOCK_SECONDS);
  const [muted, setMuted] = useState<boolean>(false);

  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [bannerTone, setBannerTone] = useState<'gold' | 'phase' | 'ko'>('gold');
  const [roundIntroActive, setRoundIntroActive] = useState<boolean>(false);
  const [activeTaunt, setActiveTaunt] = useState<string | null>(null);

  const [latestArenaEvent, setLatestArenaEvent] = useState<ArenaCombatEvent | null>(null);
  const eventCounterRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const autostartDoneRef = useRef<boolean>(false);
  const sessionHistoryRef = useRef<Record<string, SessionUsedByTier>>((() => {
    try {
      const raw = window.sessionStorage.getItem('dojo_session_tier_history_v2');
      return raw ? (JSON.parse(raw) as Record<string, SessionUsedByTier>) : {};
    } catch {
      return {};
    }
  })());

  const saveSessionTierHistory = useCallback(
    (filter: UnitFilter, usedByTier: SessionUsedByTier) => {
      const key = String(filter);
      sessionHistoryRef.current[key] = usedByTier;
      try {
        window.sessionStorage.setItem(
          'dojo_session_tier_history_v2',
          JSON.stringify(sessionHistoryRef.current)
        );
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    []
  );

  const clearAllPendingTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const emitArenaEvent = useCallback(
    (event: Omit<ArenaCombatEvent, 'id'>) => {
      eventCounterRef.current += 1;
      setLatestArenaEvent({ ...event, id: eventCounterRef.current });
    },
    []
  );

  // Sync document.body.dataset.state for testability & game shell state contract
  useEffect(() => {
    const mapped =
      mode === 'ko_outro' ? 'playing' : mode === 'gameover' ? 'gameover' : mode;
    document.body.dataset.state = mapped;
  }, [mode]);

  // Load question bank + process sprite sheet + generate all 4 fighter portraits on startup
  useEffect(() => {
    let active = true;
    setPlayerPortraits(createAllPlayerPortraits());

    fetch('/assets/aistudio/semester1_math_review_bank_7f6943b4.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<QuestionItem[]>;
      })
      .then((data) => {
        if (active) setBank(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Failed to load question bank'
          );
        }
      });

    loadAndProcessBossSprites()
      .then((sprites) => {
        if (active) setBossSprites(sprites);
      })
      .catch(() => {
        // Non-fatal: canvas still renders arena cleanly
      });

    loadAndProcessAllPlayerSprites()
      .then((sprites) => {
        if (!active) return;
        setPlayerSprites(sprites);
        setPlayerPortraits({
          kenji: sprites.kenji.portraitDataUrl,
          sora: sprites.sora.portraitDataUrl,
          tariq: sprites.tariq.portraitDataUrl,
          maya: sprites.maya.portraitDataUrl,
        });
      })
      .catch(() => {
        // Non-fatal: fallback procedural portraits & pixel art stay active
      });

    return () => {
      active = false;
      clearAllPendingTimers();
    };
  }, [clearAllPendingTimers]);

  const startMatch = useCallback(
    (overrideBank?: QuestionItem[]) => {
      const sourceBank = overrideBank ?? bank;
      if (!sourceBank || sourceBank.length === 0) return;

      clearAllPendingTimers();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      const effectiveName = playerNameInput.trim() || 'PLAYER 1';

      const fresh = createInitialMatchState(sourceBank, {
        playerName: effectiveName,
        avatarId: selectedAvatarId,
        unitFilter,
        sessionUsedByTier:
          sessionHistoryRef.current[String(unitFilter)] ?? createEmptySessionUsedByTier(),
      });
      saveSessionTierHistory(unitFilter, fresh.sessionUsedByTier);

      setEngineState(fresh);
      setTimeLeft(SHOT_CLOCK_SECONDS);
      setSelectedOptionIndex(null);
      setIsResolving(false);
      setActiveTaunt(null);
      setMode('playing');
      setRoundIntroActive(true);
      setBannerTone('gold');
      setBannerText('ROUND 1 — FIGHT!');
      emitArenaEvent({ type: 'reset' });

      sound.playStart();
      scheduleTimeout(() => sound.playFightBell(), 240);
      scheduleTimeout(() => {
        setBannerText(null);
        setRoundIntroActive(false);
      }, 1150);
    },
    [
      bank,
      clearAllPendingTimers,
      emitArenaEvent,
      playerNameInput,
      saveSessionTierHistory,
      scheduleTimeout,
      selectedAvatarId,
      unitFilter,
    ]
  );

  // Support ?autostart=1
  useEffect(() => {
    if (!bank || autostartDoneRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      autostartDoneRef.current = true;
      startMatch(bank);
    }
  }, [bank, startMatch]);

  const submitAnswer = useCallback(
    (selectedIndex: number | null, timedOut: boolean) => {
      if (!bank || !engineState || mode !== 'playing' || isResolving || roundIntroActive) {
        return;
      }

      setIsResolving(true);
      setSelectedOptionIndex(selectedIndex);

      const resolution = resolveTurnSubmission(
        engineState,
        selectedIndex,
        timedOut,
        bank
      );
      saveSessionTierHistory(
        resolution.nextState.unitFilter,
        resolution.nextState.sessionUsedByTier
      );

      if (resolution.isCorrect) {
        setActiveTaunt(null);
        const kind = resolution.attackKind ?? 'jab';
        if (kind === 'hadouken') sound.playHadouken();
        else if (kind === 'roundhouse') sound.playRoundhouse();
        else sound.playJab();

        emitArenaEvent({
          type: 'player_hit',
          attackKind: kind,
          comboCount: resolution.newComboStreak,
        });
      } else {
        sound.playPlayerHurt();
        if (resolution.tauntText) {
          setActiveTaunt(resolution.tauntText);
          sound.playBossTaunt();
        }
        emitArenaEvent({
          type: 'boss_hit',
          timedOut,
          tauntText: resolution.tauntText,
        });
      }

      // Check for Victory or Defeat K.O.
      if (resolution.nextState.outcome === 'victory') {
        setEngineState((prev) =>
          prev
            ? {
                ...resolution.nextState,
                currentQuestion: prev.currentQuestion,
              }
            : resolution.nextState
        );

        scheduleTimeout(() => {
          setMode('ko_outro');
          setBannerTone('ko');
          setBannerText('K.O.! YOU WIN!');
          sound.playVictory();
          emitArenaEvent({ type: 'victory_ko' });
        }, 520);

        scheduleTimeout(() => {
          setBannerText(null);
          setIsResolving(false);
          setSelectedOptionIndex(null);
          setMode('gameover');
        }, 2100);
        return;
      }

      if (resolution.nextState.outcome === 'defeat') {
        setEngineState((prev) =>
          prev
            ? {
                ...resolution.nextState,
                currentQuestion: prev.currentQuestion,
              }
            : resolution.nextState
        );

        scheduleTimeout(() => {
          setMode('ko_outro');
          setBannerTone('ko');
          setBannerText('K.O.! PAK SLADEK WINS!');
          sound.playDefeat();
          emitArenaEvent({
            type: 'defeat_ko',
            tauntText: resolution.tauntText,
          });
        }, 520);

        scheduleTimeout(() => {
          setBannerText(null);
          setIsResolving(false);
          setSelectedOptionIndex(null);
          setMode('gameover');
        }, 2100);
        return;
      }

      // Normal turn advance (silent Boss HP phase power-up animation when crossing threshold)
      const phaseMsg =
        resolution.phaseTransition === 2
          ? 'PHASE 2: PAK SLADEK POWERS UP!'
          : resolution.phaseTransition === 3
            ? 'FINAL PHASE: MAXIMUM OVERDRIVE!'
            : null;

      if (phaseMsg) {
        setEngineState((prev) =>
          prev
            ? {
                ...resolution.nextState,
                currentQuestion: prev.currentQuestion,
              }
            : resolution.nextState
        );

        scheduleTimeout(() => {
          sound.playBossPowerUp();
          setBannerTone('phase');
          setBannerText(phaseMsg);
          emitArenaEvent({ type: 'phase_up', bannerText: phaseMsg });
        }, 520);

        scheduleTimeout(() => {
          setBannerText(null);
          setEngineState(resolution.nextState);
          setSelectedOptionIndex(null);
          setTimeLeft(SHOT_CLOCK_SECONDS);
          setIsResolving(false);
        }, 1850);
      } else {
        scheduleTimeout(() => {
          setEngineState(resolution.nextState);
          setSelectedOptionIndex(null);
          setTimeLeft(SHOT_CLOCK_SECONDS);
          setIsResolving(false);
        }, 620);
      }
    },
    [
      bank,
      emitArenaEvent,
      engineState,
      isResolving,
      mode,
      roundIntroActive,
      saveSessionTierHistory,
      scheduleTimeout,
    ]
  );

  // 60-second Shot Clock countdown
  useEffect(() => {
    if (mode !== 'playing' || isResolving || roundIntroActive || !engineState) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        if (prev <= 6) {
          sound.playTimerTick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [engineState, isResolving, mode, roundIntroActive]);

  // Trigger timeout strike when shot clock reaches 0
  useEffect(() => {
    if (
      timeLeft === 0 &&
      mode === 'playing' &&
      !isResolving &&
      !roundIntroActive &&
      engineState
    ) {
      submitAnswer(null, true);
    }
  }, [engineState, isResolving, mode, roundIntroActive, submitAnswer, timeLeft]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const togglePause = useCallback(() => {
    setMode((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inFormField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA';

      if (mode === 'title') {
        if (!inFormField && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          startMatch();
        }
        return;
      }

      if (mode === 'playing' || mode === 'paused') {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          togglePause();
          return;
        }
        if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          toggleMute();
          return;
        }
      }

      if (mode === 'playing' && !isResolving && !roundIntroActive) {
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          A: 0,
          '2': 1,
          b: 1,
          B: 1,
          '3': 2,
          c: 2,
          C: 2,
          '4': 3,
          d: 3,
          D: 3,
        };
        if (e.key in keyMap) {
          e.preventDefault();
          submitAnswer(keyMap[e.key], false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isResolving, mode, roundIntroActive, startMatch, submitAnswer, toggleMute, togglePause]);

  if (loadError) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#0b0f17] p-6">
        <div className="snes-panel rounded-lg p-6 max-w-md text-center space-y-3">
          <h1 className="font-arcade text-base text-rose-400">LOAD ERROR</h1>
          <p className="text-sm text-slate-200">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!bank) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#0b0f17] p-6">
        <div className="text-center space-y-3">
          <p className="font-arcade text-sm text-amber-300 animate-arcade-blink">
            LOADING DOJO...
          </p>
        </div>
      </main>
    );
  }

  if (mode === 'title' || !engineState) {
    return (
      <StartScreen
        bossPortraitUrl={bossSprites?.portraitDataUrl ?? ''}
        playerPortraits={playerPortraits}
        selectedAvatarId={selectedAvatarId}
        playerName={playerNameInput}
        unitFilter={unitFilter}
        onSelectAvatar={setSelectedAvatarId}
        onChangePlayerName={setPlayerNameInput}
        onChangeUnitFilter={setUnitFilter}
        onStart={() => startMatch()}
      />
    );
  }

  if (mode === 'gameover') {
    return (
      <EndScreen
        state={engineState}
        bossPortraitUrl={bossSprites?.portraitDataUrl ?? ''}
        playerPortraitUrl={playerPortraits[engineState.avatarId] ?? ''}
        onRematch={() => startMatch()}
        onBackToTitle={() => {
          clearAllPendingTimers();
          setMode('title');
          setEngineState(null);
          setActiveTaunt(null);
        }}
      />
    );
  }

  const currentQuestion = engineState.currentQuestion;
  const activeTier = currentQuestion
    ? currentQuestion.item.tier
    : getTargetTierForBossHp(engineState.bossHp);
  const activeAvatar = getFighterAvatar(engineState.avatarId);

  return (
    <div className="min-h-screen w-full bg-[#0b0f17] flex flex-col">
      <ArcadeHud
        playerName={engineState.playerName}
        playerHp={engineState.playerHp}
        bossHp={engineState.bossHp}
        comboStreak={engineState.comboStreak}
        currentTier={activeTier}
        currentUnit={currentQuestion?.item.unit ?? 1}
        currentTopic={currentQuestion?.item.topic ?? ''}
        timeLeft={timeLeft}
        questionNumber={engineState.questionNumber}
        playerPortraitUrl={playerPortraits[engineState.avatarId] ?? ''}
        bossPortraitUrl={bossSprites?.portraitDataUrl ?? ''}
        muted={muted}
        paused={mode === 'paused'}
        onToggleMute={toggleMute}
        onTogglePause={togglePause}
        onRestart={() => startMatch()}
      />

      {/* 16-Bit Pixel Art Classroom Arena + Dramatic Overlay Banners */}
      <div className="relative" data-taunt={activeTaunt ?? ''}>
        <ArenaCanvas
          bossSprites={bossSprites}
          playerSprites={playerSprites}
          playerAvatar={activeAvatar}
          latestEvent={latestArenaEvent}
          paused={mode === 'paused'}
        />

        {bannerText && (
          <div
            data-testid="arena-banner"
            className="pointer-events-none absolute inset-0 flex items-center justify-center px-4"
          >
            <div
              className={`px-6 py-4 rounded border-4 shadow-[0_8px_0_#000] text-center ${
                bannerTone === 'ko'
                  ? 'bg-rose-950/95 border-rose-400 text-amber-300'
                  : bannerTone === 'phase'
                    ? 'bg-purple-950/95 border-fuchsia-400 text-amber-300'
                    : 'bg-[#0c1220]/95 border-amber-400 text-amber-300'
              }`}
            >
              <p className="font-arcade text-base sm:text-2xl md:text-3xl arcade-text-shadow-lg leading-snug">
                {bannerText}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Math Question & Shuffled A/B/C/D Answers */}
      {currentQuestion && (
        <QuestionDeck
          question={currentQuestion}
          selectedOptionIndex={selectedOptionIndex}
          isResolving={isResolving || mode === 'ko_outro'}
          onSelectOption={(idx) => submitAnswer(idx, false)}
        />
      )}

      {/* Pause Modal */}
      {mode === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="snes-panel rounded-lg p-6 sm:p-7 w-full max-w-sm text-center space-y-5">
            <h2 className="font-arcade text-lg text-amber-300 arcade-text-shadow">
              PAUSED
            </h2>
            <p className="text-sm text-slate-300">
              Catch your breath before Pak Sladek&apos;s next problem.
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-3 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-arcade text-xs border-2 border-amber-200 shadow-[0_4px_0_#92400e] cursor-pointer"
              >
                RESUME FIGHT
              </button>
              <button
                type="button"
                onClick={() => startMatch()}
                className="w-full py-3 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-600 cursor-pointer"
              >
                Restart Match
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllPendingTimers();
                  setMode('title');
                  setEngineState(null);
                  setActiveTaunt(null);
                }}
                className="w-full py-2.5 rounded bg-transparent hover:bg-slate-800/60 text-slate-300 font-semibold text-sm border border-slate-700 cursor-pointer"
              >
                Return to Title
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
