export type QuestionTier = 'Direct' | 'Multilayered' | 'Combined Skills';

export type UnitFilter = 'all' | 1 | 2 | 3 | 4;

export type FighterAvatarId = 'kenji' | 'tariq' | 'sora' | 'maya';

export type FighterGender = 'Male' | 'Female';

export interface FighterAvatarConfig {
  id: FighterAvatarId;
  name: string;
  gender: FighterGender;
  styleLabel: string;
  hairStyle: 'spiky' | 'fade' | 'ponytail' | 'buns';
  giPrimary: string;
  giShade: string;
  giDeep: string;
  bandColor: string;
  bandHi: string;
  bandDark: string;
  beltColor: string;
  beltHi: string;
  gloveColor: string;
  gloveHi: string;
  gloveDark: string;
  hairColor: string;
  hairMid: string;
  hairHi: string;
  skinTone: string;
  skinHi: string;
  skinShade: string;
  skinDeep: string;
  backdropBg: string;
  backdropHi: string;
}

export interface QuestionItem {
  id: number;
  unit: 1 | 2 | 3 | 4;
  unitTitle: string;
  topic: string;
  tier: QuestionTier;
  question: string;
  options: [string, string, string, string];
  explanation: string;
}

export interface PresentedQuestion {
  item: QuestionItem;
  shuffledOptions: [string, string, string, string];
  correctIndex: number;
}

export interface MissedQuestionRecord {
  question: QuestionItem;
  selectedAnswer: string | null; // null when time expired
  timedOut: boolean;
  correctAnswer: string;
  questionNumber: number;
}

export interface BreakdownBucket {
  attempted: number;
  correct: number;
}

export interface MatchStats {
  totalAttempted: number;
  totalCorrect: number;
  maxCombo: number;
  byTier: Record<QuestionTier, BreakdownBucket>;
  byUnit: Record<1 | 2 | 3 | 4, BreakdownBucket>;
}

export type GameModeState = 'title' | 'playing' | 'paused' | 'ko_outro' | 'gameover';

export type GameOutcome = 'victory' | 'defeat' | null;

export type BossPhase = 1 | 2 | 3;

export type PlayerAttackKind = 'jab' | 'roundhouse' | 'hadouken';

export type PlayerSpritePose = 'idle' | 'jab' | 'roundhouse' | 'hadouken' | 'hurt' | 'ko';

export type BossSpritePose = 'idle' | 'powerup' | 'jab' | 'hurt' | 'ko';

export type SessionUsedByTier = Record<QuestionTier, number[]>;

export interface GameEngineState {
  playerName: string;
  avatarId: FighterAvatarId;
  unitFilter: UnitFilter;
  playerHp: number;
  bossHp: number;
  comboStreak: number;
  bossStreak: number;
  bossPhase: BossPhase;
  seenQuestionIds: number[];
  seenFallbackIds: number[];
  sessionUsedByTier: SessionUsedByTier;
  currentQuestion: PresentedQuestion | null;
  questionNumber: number;
  missedQuestions: MissedQuestionRecord[];
  stats: MatchStats;
  outcome: GameOutcome;
  tauntDeck: string[];
  tauntIndex: number;
}
