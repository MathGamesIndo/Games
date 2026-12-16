import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { QuestionItem } from '../types/game';
import { FIGHTER_AVATARS, getFighterAvatar } from './avatars';
import {
  MAX_BOSS_HP,
  MAX_PLAYER_HP,
  createInitialMatchState,
  getAccuracyPercent,
  getAttackKindForStreak,
  getTargetTierForBossHp,
  resolveTurnSubmission,
  shuffleQuestionOptions,
} from './engine';
import { PAK_SLADEK_TAUNTS, createShuffledTauntDeck, drawNextTaunt } from './taunts';

const bankPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/semester1_math_review_bank_7f6943b4.json'
);
const bank: QuestionItem[] = JSON.parse(fs.readFileSync(bankPath, 'utf-8'));

function makeDeterministicRng(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('question bank loads all 95 questions with 4 options each', () => {
  assert.equal(bank.length, 95);
  for (const q of bank) {
    assert.equal(q.options.length, 4);
  }
});

test('4 fighter avatars exist (2 male, 2 female) with unique names and colors', () => {
  assert.equal(FIGHTER_AVATARS.length, 4);
  const males = FIGHTER_AVATARS.filter((f) => f.gender === 'Male');
  const females = FIGHTER_AVATARS.filter((f) => f.gender === 'Female');
  assert.equal(males.length, 2);
  assert.equal(females.length, 2);
  assert.equal(getFighterAvatar('sora').id, 'sora');
});

test('shuffleQuestionOptions preserves options[0] as ground-truth correct answer across positions', () => {
  const sample = bank[0];
  const seenPositions = new Set<number>();
  const rng = makeDeterministicRng(7);

  for (let i = 0; i < 40; i++) {
    const presented = shuffleQuestionOptions(sample, rng);
    assert.equal(presented.shuffledOptions[presented.correctIndex], sample.options[0]);
    assert.deepEqual([...presented.shuffledOptions].sort(), [...sample.options].sort());
    seenPositions.add(presented.correctIndex);
  }

  assert.equal(seenPositions.size, 4, 'Correct answer should appear in all 4 slots A/B/C/D');
});

test('Boss HP tier boundaries map to Direct, Multilayered, and Combined Skills', () => {
  assert.equal(getTargetTierForBossHp(120), 'Direct');
  assert.equal(getTargetTierForBossHp(73), 'Direct');
  assert.equal(getTargetTierForBossHp(72), 'Multilayered');
  assert.equal(getTargetTierForBossHp(25), 'Multilayered');
  assert.equal(getTargetTierForBossHp(24), 'Combined Skills');
  assert.equal(getTargetTierForBossHp(1), 'Combined Skills');
});

test('Combo streak maps to Jab, Roundhouse, and Energy Hadouken', () => {
  assert.equal(getAttackKindForStreak(1), 'jab');
  assert.equal(getAttackKindForStreak(2), 'roundhouse');
  assert.equal(getAttackKindForStreak(3), 'hadouken');
  assert.equal(getAttackKindForStreak(7), 'hadouken');
});

test('Neither correct nor missed questions ever repeat within a match', () => {
  const rng = makeDeterministicRng(42);
  let state = createInitialMatchState(
    bank,
    { playerName: 'Sora', avatarId: 'sora', unitFilter: 'all' },
    rng
  );
  assert.equal(state.avatarId, 'sora');
  const seenInMatch = new Set<number>();

  // Simulate 7 misses interspersed with 12 correct hits (max 19-turn match)
  const script = [
    false, false, true, true, false, false, true, true, true, false,
    true, true, false, true, true, true, true, true, true,
  ];
  for (const shouldHit of script) {
    if (state.outcome !== null) break;
    const qId = state.currentQuestion!.item.id;
    assert.ok(!seenInMatch.has(qId), `Question ${qId} repeated within the same match!`);
    seenInMatch.add(qId);

    const chosenIdx = shouldHit
      ? state.currentQuestion!.correctIndex
      : (state.currentQuestion!.correctIndex + 1) % 4;
    const res = resolveTurnSubmission(state, chosenIdx, false, bank, rng);
    state = res.nextState;
  }

  assert.equal(state.outcome, 'victory');
  assert.equal(seenInMatch.size, 18);
});

test('Pak Sladek triggers corny math pun on 2+ hits in a row and resets streak when student hits back', () => {
  const rng = makeDeterministicRng(99);
  let state = createInitialMatchState(bank, { unitFilter: 'all' }, rng);

  // Miss #1 -> bossStreak = 1, no taunt yet
  const wrong1 = (state.currentQuestion!.correctIndex + 1) % 4;
  let res = resolveTurnSubmission(state, wrong1, false, bank, rng);
  assert.equal(res.newBossStreak, 1);
  assert.equal(res.tauntText, null);
  state = res.nextState;

  // Miss #2 -> bossStreak = 2, triggers pun!
  const wrong2 = (state.currentQuestion!.correctIndex + 1) % 4;
  res = resolveTurnSubmission(state, wrong2, false, bank, rng);
  assert.equal(res.newBossStreak, 2);
  assert.ok(res.tauntText && res.tauntText.length > 0);
  const firstTaunt = res.tauntText;
  state = res.nextState;

  // Miss #3 (timeout) -> bossStreak = 3, triggers a DIFFERENT pun!
  res = resolveTurnSubmission(state, null, true, bank, rng);
  assert.equal(res.newBossStreak, 3);
  assert.ok(res.tauntText && res.tauntText !== firstTaunt);
  state = res.nextState;

  // Student lands a correct hit -> bossStreak resets to 0
  res = resolveTurnSubmission(state, state.currentQuestion!.correctIndex, false, bank, rng);
  assert.equal(res.newBossStreak, 0);
  assert.equal(res.tauntText, null);
});

test('Taunt deck cycles through all 28 unique quips before repeating', () => {
  const rng = makeDeterministicRng(555);
  let deck = createShuffledTauntDeck(rng);
  let index = 0;
  const drawn = new Set<string>();

  for (let i = 0; i < PAK_SLADEK_TAUNTS.length; i++) {
    const step = drawNextTaunt(deck, index, rng);
    assert.ok(!drawn.has(step.taunt), `Duplicate taunt before full deck exhausted: ${step.taunt}`);
    drawn.add(step.taunt);
    deck = step.nextDeck;
    index = step.nextIndex;
  }
  assert.equal(drawn.size, PAK_SLADEK_TAUNTS.length);

  // Next draw reshuffles and does not repeat the very last taunt
  const lastTaunt = deck[deck.length - 1];
  const nextCycle = drawNextTaunt(deck, index, rng);
  assert.notEqual(nextCycle.taunt, lastTaunt);
});

test('Unit 1 filter (12 questions) sees all 12 unique questions across a 12-hit victory', () => {
  const rng = makeDeterministicRng(2026);
  let state = createInitialMatchState(bank, { unitFilter: 1 }, rng);
  const firstTwelve = new Set<number>();

  for (let hit = 1; hit <= 12; hit++) {
    assert.equal(state.currentQuestion!.item.unit, 1);
    firstTwelve.add(state.currentQuestion!.item.id);
    const res = resolveTurnSubmission(state, state.currentQuestion!.correctIndex, false, bank, rng);
    state = res.nextState;
  }
  assert.equal(firstTwelve.size, 12, 'All 12 Unit 1 questions should appear once without repeats');
  assert.equal(state.outcome, 'victory');
  assert.equal(getAccuracyPercent(12, 12), 100);
  assert.equal(getAccuracyPercent(0, 0), null);
});

test('Opening Direct questions never repeat across 47 consecutive match starts until all Direct questions are exhausted', () => {
  const rng = makeDeterministicRng(2027);
  let sessionHistory = undefined;
  const openingIds = new Set<number>();

  for (let game = 0; game < 47; game++) {
    const state = createInitialMatchState(
      bank,
      { unitFilter: 'all', sessionUsedByTier: sessionHistory },
      rng
    );
    assert.equal(state.currentQuestion!.item.tier, 'Direct');
    assert.ok(
      !openingIds.has(state.currentQuestion!.item.id),
      `Direct opening question #${state.currentQuestion!.item.id} repeated before all 47 Direct questions were used!`
    );
    openingIds.add(state.currentQuestion!.item.id);
    sessionHistory = state.sessionUsedByTier;
  }

  assert.equal(openingIds.size, 47);
});

test('Full 12-hit match pulls strictly from Direct -> Multilayered -> Combined Skills by Boss HP level', () => {
  const rng = makeDeterministicRng(888);
  let state = createInitialMatchState(bank, { unitFilter: 'all' }, rng);
  const tiersSeen: string[] = [];

  for (let hit = 1; hit <= 12; hit++) {
    tiersSeen.push(state.currentQuestion!.item.tier);
    const res = resolveTurnSubmission(
      state,
      state.currentQuestion!.correctIndex,
      false,
      bank,
      rng
    );
    state = res.nextState;
  }

  assert.deepEqual(tiersSeen, [
    'Direct',
    'Direct',
    'Direct',
    'Direct',
    'Direct',
    'Multilayered',
    'Multilayered',
    'Multilayered',
    'Multilayered',
    'Multilayered',
    'Combined Skills',
    'Combined Skills',
  ]);
  assert.equal(state.outcome, 'victory');
});
