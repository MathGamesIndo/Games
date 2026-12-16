import type {
  BossPhase,
  FighterAvatarId,
  GameEngineState,
  MatchStats,
  PlayerAttackKind,
  PresentedQuestion,
  QuestionItem,
  QuestionTier,
  UnitFilter,
} from '../types/game';
import { createShuffledTauntDeck, drawNextTaunt } from './taunts';

export const MAX_PLAYER_HP = 80;
export const MAX_BOSS_HP = 120;
export const DAMAGE_PER_HIT = 10;
export const SHOT_CLOCK_SECONDS = 60;

export const UNIT_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Unit 1: Algebraic Foundations',
  2: 'Unit 2: Functions, Transformations & Inverses',
  3: 'Unit 3: Linear & Quadratic Functions',
  4: 'Unit 4: Exponents, Radicals & Rationals',
};

export const ALL_TIERS: QuestionTier[] = ['Direct', 'Multilayered', 'Combined Skills'];

export function getPhaseForBossHp(bossHp: number): BossPhase {
  if (bossHp >= 73) return 1;
  if (bossHp >= 25) return 2;
  return 3;
}

export function getTargetTierForBossHp(bossHp: number): QuestionTier {
  const phase = getPhaseForBossHp(bossHp);
  if (phase === 1) return 'Direct';
  if (phase === 2) return 'Multilayered';
  return 'Combined Skills';
}

export function getAttackKindForStreak(streak: number): PlayerAttackKind {
  if (streak >= 3) return 'hadouken';
  if (streak === 2) return 'roundhouse';
  return 'jab';
}

export function createEmptyStats(): MatchStats {
  return {
    totalAttempted: 0,
    totalCorrect: 0,
    maxCombo: 0,
    byTier: {
      Direct: { attempted: 0, correct: 0 },
      Multilayered: { attempted: 0, correct: 0 },
      'Combined Skills': { attempted: 0, correct: 0 },
    },
    byUnit: {
      1: { attempted: 0, correct: 0 },
      2: { attempted: 0, correct: 0 },
      3: { attempted: 0, correct: 0 },
      4: { attempted: 0, correct: 0 },
    },
  };
}

export function createCryptoRng(): () => number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    return () => {
      const buf = new Uint32Array(1);
      cryptoObj.getRandomValues(buf);
      return buf[0] / 4294967296;
    };
  }
  return Math.random;
}

export function createEmptySessionUsedByTier(): import('../types/game').SessionUsedByTier {
  return {
    Direct: [],
    Multilayered: [],
    'Combined Skills': [],
  };
}

function cloneSessionUsedByTier(
  src?: Partial<import('../types/game').SessionUsedByTier>
): import('../types/game').SessionUsedByTier {
  return {
    Direct: [...(src?.Direct ?? [])],
    Multilayered: [...(src?.Multilayered ?? [])],
    'Combined Skills': [...(src?.['Combined Skills'] ?? [])],
  };
}

/**
 * Dynamically shuffles a copy of question.options using Fisher-Yates,
 * always tracking options[0] as the ground-truth correct answer.
 */
export function shuffleQuestionOptions(
  item: QuestionItem,
  rng: () => number = createCryptoRng()
): PresentedQuestion {
  const indexed = item.options.map((text, origIdx) => ({ text, origIdx }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = tmp;
  }
  const correctIndex = indexed.findIndex((entry) => entry.origIdx === 0);
  const shuffledOptions: [string, string, string, string] = [
    indexed[0].text,
    indexed[1].text,
    indexed[2].text,
    indexed[3].text,
  ];
  return {
    item,
    shuffledOptions,
    correctIndex,
  };
}

function pickRandom<T>(items: T[], rng: () => number): T {
  const idx = Math.floor(rng() * items.length);
  return items[Math.min(idx, items.length - 1)];
}

export function selectNextQuestion(
  bank: QuestionItem[],
  unitFilter: UnitFilter,
  bossHp: number,
  seenQuestionIds: number[],
  previousQuestionId: number | null,
  seenFallbackIds: number[],
  rng: () => number = createCryptoRng(),
  sessionUsedByTier: import('../types/game').SessionUsedByTier = createEmptySessionUsedByTier()
): {
  presented: PresentedQuestion;
  resetFallbackPool: boolean;
  nextSessionUsedByTier: import('../types/game').SessionUsedByTier;
} {
  const seenSet = new Set(seenQuestionIds);
  const targetTier = getTargetTierForBossHp(bossHp);
  const unitPool =
    unitFilter === 'all' ? bank : bank.filter((q) => q.unit === unitFilter);
  const safePool = unitPool.length > 0 ? unitPool : bank;
  const nextSession = cloneSessionUsedByTier(sessionUsedByTier);

  const recordSessionPick = (chosen: QuestionItem) => {
    const bucket = nextSession[chosen.tier];
    if (!bucket.includes(chosen.id)) {
      bucket.push(chosen.id);
    }
  };

  // 1. Primary: Unseen-in-match questions in the target tier (Direct / Multilayered / Combined Skills)
  const unseenTarget = safePool.filter(
    (q) => q.tier === targetTier && !seenSet.has(q.id)
  );
  if (unseenTarget.length > 0) {
    // Prefer questions in this tier that haven't been used yet in recent matches this session
    const sessionSet = new Set(nextSession[targetTier]);
    const freshTierPool = unseenTarget.filter((q) => !sessionSet.has(q.id));

    let chosen: QuestionItem;
    if (freshTierPool.length > 0) {
      chosen = pickRandom(freshTierPool, rng);
    } else {
      // Every question in this tier was already seen across recent games:
      // reset this tier's session deck while preserving in-match uniqueness and avoiding immediate repeat.
      const lastIdInTier = nextSession[targetTier][nextSession[targetTier].length - 1] ?? null;
      const nonAdjacent = unseenTarget.filter(
        (q) => q.id !== previousQuestionId && q.id !== lastIdInTier
      );
      const pool = nonAdjacent.length > 0 ? nonAdjacent : unseenTarget;
      chosen = pickRandom(pool, rng);
      nextSession[targetTier] = [];
    }

    recordSessionPick(chosen);
    return {
      presented: shuffleQuestionOptions(chosen, rng),
      resetFallbackPool: false,
      nextSessionUsedByTier: nextSession,
    };
  }

  // 2. Fallback A: Any unseen-in-match question in the active unit pool across remaining tiers
  const unseenUnit = safePool.filter((q) => !seenSet.has(q.id));
  if (unseenUnit.length > 0) {
    const freshOtherPool = unseenUnit.filter(
      (q) => !nextSession[q.tier].includes(q.id)
    );
    const chosen = pickRandom(
      freshOtherPool.length > 0 ? freshOtherPool : unseenUnit,
      rng
    );
    recordSessionPick(chosen);
    return {
      presented: shuffleQuestionOptions(chosen, rng),
      resetFallbackPool: false,
      nextSessionUsedByTier: nextSession,
    };
  }

  // 3. Fallback B (only if an entire single-unit pool like Unit 1's 10 questions has been exhausted):
  // Cycle cleanly without repeating consecutively until exhausted again.
  const fallbackSet = new Set(seenFallbackIds);
  const tierFallback = safePool.filter(
    (q) => q.tier === targetTier && !fallbackSet.has(q.id) && q.id !== previousQuestionId
  );
  if (tierFallback.length > 0) {
    const chosen = pickRandom(tierFallback, rng);
    return {
      presented: shuffleQuestionOptions(chosen, rng),
      resetFallbackPool: false,
      nextSessionUsedByTier: nextSession,
    };
  }
  const anyFallback = safePool.filter(
    (q) => !fallbackSet.has(q.id) && q.id !== previousQuestionId
  );
  if (anyFallback.length > 0) {
    const chosen = pickRandom(anyFallback, rng);
    return {
      presented: shuffleQuestionOptions(chosen, rng),
      resetFallbackPool: false,
      nextSessionUsedByTier: nextSession,
    };
  }
  const resetPool = safePool.filter((q) => q.id !== previousQuestionId);
  const chosen = pickRandom(resetPool.length > 0 ? resetPool : safePool, rng);
  return {
    presented: shuffleQuestionOptions(chosen, rng),
    resetFallbackPool: true,
    nextSessionUsedByTier: nextSession,
  };
}

export function createInitialMatchState(
  bank: QuestionItem[],
  options: {
    playerName?: string;
    avatarId?: FighterAvatarId;
    unitFilter?: UnitFilter;
    sessionUsedByTier?: Partial<import('../types/game').SessionUsedByTier>;
  } = {},
  rng: () => number = createCryptoRng()
): GameEngineState {
  const playerName = (options.playerName ?? '').trim() || 'CHALLENGER';
  const avatarId: FighterAvatarId = options.avatarId ?? 'kenji';
  const unitFilter: UnitFilter = options.unitFilter ?? 'all';
  const initialSessionUsed = cloneSessionUsedByTier(options.sessionUsedByTier);

  const { presented, nextSessionUsedByTier } = selectNextQuestion(
    bank,
    unitFilter,
    MAX_BOSS_HP,
    [],
    null,
    [],
    rng,
    initialSessionUsed
  );

  return {
    playerName,
    avatarId,
    unitFilter,
    playerHp: MAX_PLAYER_HP,
    bossHp: MAX_BOSS_HP,
    comboStreak: 0,
    bossStreak: 0,
    bossPhase: 1,
    seenQuestionIds: [presented.item.id],
    seenFallbackIds: [],
    sessionUsedByTier: nextSessionUsedByTier,
    currentQuestion: presented,
    questionNumber: 1,
    missedQuestions: [],
    stats: createEmptyStats(),
    outcome: null,
    tauntDeck: createShuffledTauntDeck(rng),
    tauntIndex: 0,
  };
}

export interface TurnResolutionResult {
  nextState: GameEngineState;
  isCorrect: boolean;
  timedOut: boolean;
  attackKind: PlayerAttackKind | null;
  newComboStreak: number;
  newBossStreak: number;
  tauntText: string | null;
  phaseTransition: BossPhase | null;
  correctAnswerText: string;
}

export function resolveTurnSubmission(
  state: GameEngineState,
  selectedIndex: number | null,
  timedOut: boolean,
  bank: QuestionItem[],
  rng: () => number = createCryptoRng()
): TurnResolutionResult {
  if (!state.currentQuestion || state.outcome !== null) {
    return {
      nextState: state,
      isCorrect: false,
      timedOut,
      attackKind: null,
      newComboStreak: state.comboStreak,
      newBossStreak: state.bossStreak,
      tauntText: null,
      phaseTransition: null,
      correctAnswerText: state.currentQuestion?.item.options[0] ?? '',
    };
  }

  const current = state.currentQuestion;
  const qItem = current.item;
  const correctAnswerText = qItem.options[0];
  const isCorrect = !timedOut && selectedIndex === current.correctIndex;

  const nextStats: MatchStats = {
    totalAttempted: state.stats.totalAttempted + 1,
    totalCorrect: state.stats.totalCorrect + (isCorrect ? 1 : 0),
    maxCombo: state.stats.maxCombo,
    byTier: {
      Direct: { ...state.stats.byTier.Direct },
      Multilayered: { ...state.stats.byTier.Multilayered },
      'Combined Skills': { ...state.stats.byTier['Combined Skills'] },
    },
    byUnit: {
      1: { ...state.stats.byUnit[1] },
      2: { ...state.stats.byUnit[2] },
      3: { ...state.stats.byUnit[3] },
      4: { ...state.stats.byUnit[4] },
    },
  };

  nextStats.byTier[qItem.tier].attempted += 1;
  nextStats.byUnit[qItem.unit].attempted += 1;

  const baseSeen = state.seenQuestionIds.includes(qItem.id)
    ? state.seenQuestionIds
    : [...state.seenQuestionIds, qItem.id];

  if (isCorrect) {
    nextStats.byTier[qItem.tier].correct += 1;
    nextStats.byUnit[qItem.unit].correct += 1;

    const newCombo = state.comboStreak + 1;
    nextStats.maxCombo = Math.max(nextStats.maxCombo, newCombo);
    const nextBossHp = Math.max(0, state.bossHp - DAMAGE_PER_HIT);
    const attackKind = getAttackKindForStreak(newCombo);

    const nextPhase = nextBossHp > 0 ? getPhaseForBossHp(nextBossHp) : state.bossPhase;
    const phaseTransition = nextBossHp > 0 && nextPhase > state.bossPhase ? nextPhase : null;

    if (nextBossHp === 0) {
      return {
        nextState: {
          ...state,
          bossHp: 0,
          comboStreak: newCombo,
          bossStreak: 0,
          bossPhase: state.bossPhase,
          seenQuestionIds: baseSeen,
          stats: nextStats,
          outcome: 'victory',
        },
        isCorrect: true,
        timedOut: false,
        attackKind,
        newComboStreak: newCombo,
        newBossStreak: 0,
        tauntText: null,
        phaseTransition: null,
        correctAnswerText,
      };
    }

    const { presented, resetFallbackPool, nextSessionUsedByTier } = selectNextQuestion(
      bank,
      state.unitFilter,
      nextBossHp,
      baseSeen,
      qItem.id,
      state.seenFallbackIds,
      rng,
      state.sessionUsedByTier
    );

    const nextSeen = baseSeen.includes(presented.item.id)
      ? baseSeen
      : [...baseSeen, presented.item.id];

    return {
      nextState: {
        ...state,
        bossHp: nextBossHp,
        comboStreak: newCombo,
        bossStreak: 0,
        bossPhase: nextPhase,
        seenQuestionIds: nextSeen,
        seenFallbackIds: resetFallbackPool
          ? [qItem.id]
          : [...state.seenFallbackIds, qItem.id],
        sessionUsedByTier: nextSessionUsedByTier,
        currentQuestion: presented,
        questionNumber: state.questionNumber + 1,
        stats: nextStats,
      },
      isCorrect: true,
      timedOut: false,
      attackKind,
      newComboStreak: newCombo,
      newBossStreak: 0,
      tauntText: null,
      phaseTransition,
      correctAnswerText,
    };
  }

  // Wrong answer or time expired -> Pak Sladek counter-attacks!
  const nextPlayerHp = Math.max(0, state.playerHp - DAMAGE_PER_HIT);
  const newBossStreak = state.bossStreak + 1;

  let tauntText: string | null = null;
  let nextDeck = state.tauntDeck;
  let nextTauntIdx = state.tauntIndex;

  if (newBossStreak >= 2) {
    const drawn = drawNextTaunt(state.tauntDeck, state.tauntIndex, rng);
    tauntText = drawn.taunt;
    nextDeck = drawn.nextDeck;
    nextTauntIdx = drawn.nextIndex;
  }

  const selectedAnswerText =
    timedOut || selectedIndex === null ? null : current.shuffledOptions[selectedIndex];

  const missedRecord = {
    question: qItem,
    selectedAnswer: selectedAnswerText,
    timedOut,
    correctAnswer: correctAnswerText,
    questionNumber: state.questionNumber,
  };
  const nextMissed = [...state.missedQuestions, missedRecord];

  if (nextPlayerHp === 0) {
    return {
      nextState: {
        ...state,
        playerHp: 0,
        comboStreak: 0,
        bossStreak: newBossStreak,
        seenQuestionIds: baseSeen,
        missedQuestions: nextMissed,
        stats: nextStats,
        outcome: 'defeat',
        tauntDeck: nextDeck,
        tauntIndex: nextTauntIdx,
      },
      isCorrect: false,
      timedOut,
      attackKind: null,
      newComboStreak: 0,
      newBossStreak,
      tauntText,
      phaseTransition: null,
      correctAnswerText,
    };
  }

  const { presented, resetFallbackPool, nextSessionUsedByTier } = selectNextQuestion(
    bank,
    state.unitFilter,
    state.bossHp,
    baseSeen,
    qItem.id,
    state.seenFallbackIds,
    rng,
    state.sessionUsedByTier
  );

  const nextSeen = baseSeen.includes(presented.item.id)
    ? baseSeen
    : [...baseSeen, presented.item.id];

  return {
    nextState: {
      ...state,
      playerHp: nextPlayerHp,
      comboStreak: 0,
      bossStreak: newBossStreak,
      seenQuestionIds: nextSeen,
      seenFallbackIds: resetFallbackPool
        ? [qItem.id]
        : [...state.seenFallbackIds, qItem.id],
      sessionUsedByTier: nextSessionUsedByTier,
      missedQuestions: nextMissed,
      currentQuestion: presented,
      questionNumber: state.questionNumber + 1,
      stats: nextStats,
      tauntDeck: nextDeck,
      tauntIndex: nextTauntIdx,
    },
    isCorrect: false,
    timedOut,
    attackKind: null,
    newComboStreak: 0,
    newBossStreak,
    tauntText,
    phaseTransition: null,
    correctAnswerText,
  };
}

export function getAccuracyPercent(correct: number, attempted: number): number | null {
  if (attempted === 0) return null;
  return Math.round((correct / attempted) * 100);
}
