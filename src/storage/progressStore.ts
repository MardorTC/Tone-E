import type { SessionEvaluation } from '../evaluation/evaluator';
import type { StrictnessLevel } from '../evaluation/strictness';
import type { NotationMode } from '../music/notes';
import { DEFAULT_VOCAL_RANGE, type VocalRange } from '../music/vocalRange';

const STORAGE_KEY = 'tone-e:state:v1';

export interface UserPreferences {
  notation: NotationMode;
  strictness: StrictnessLevel;
  guidePianoDuringSing: boolean;
  metronomeDuringSing: boolean;
  noiseGateDb: number;
  tempoScale: number;
}

export interface ExerciseBestRecord {
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  attempts: number;
  passed: boolean;
  lastPracticedAt: string;
}

export interface SessionHistoryRecord {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  timestamp: string;
  overallScore: number;
  pitchScore: number;
  stabilityScore: number;
  timingScore: number;
  breathScore: number;
  meanSignedCents: number;
  strictness: StrictnessLevel;
  durationSec: number;
  passed: boolean;
}

export interface PersistedAppState {
  version: 1;
  vocalRange: VocalRange;
  preferences: UserPreferences;
  bestByExercise: Record<string, ExerciseBestRecord>;
  history: SessionHistoryRecord[];
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  notation: 'both',
  strictness: 'principiante',
  guidePianoDuringSing: false,
  metronomeDuringSing: true,
  noiseGateDb: -42,
  tempoScale: 1,
};

export function createDefaultState(): PersistedAppState {
  return {
    version: 1,
    vocalRange: { ...DEFAULT_VOCAL_RANGE },
    preferences: { ...DEFAULT_PREFERENCES },
    bestByExercise: {},
    history: [],
  };
}

export function loadAppState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const defaults = createDefaultState();

    return {
      version: 1,
      vocalRange: parsed.vocalRange
        ? { ...defaults.vocalRange, ...parsed.vocalRange }
        : defaults.vocalRange,
      preferences: parsed.preferences
        ? { ...defaults.preferences, ...parsed.preferences }
        : defaults.preferences,
      bestByExercise: parsed.bestByExercise ?? {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 60) : [],
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private browsing errors gracefully
  }
}

export function recordCompletedSession(
  state: PersistedAppState,
  evaluation: SessionEvaluation,
  exerciseTitle: string,
  durationSec: number,
): PersistedAppState {
  const nowIso = new Date().toISOString();
  const prevBest = state.bestByExercise[evaluation.exerciseId];

  const nextBest: ExerciseBestRecord = {
    bestScore: Math.max(prevBest?.bestScore ?? 0, evaluation.overallScore),
    bestStars: Math.max(prevBest?.bestStars ?? 0, evaluation.stars) as 0 | 1 | 2 | 3,
    attempts: (prevBest?.attempts ?? 0) + 1,
    passed: Boolean(prevBest?.passed || evaluation.passed),
    lastPracticedAt: nowIso,
  };

  const entry: SessionHistoryRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    exerciseId: evaluation.exerciseId,
    exerciseTitle,
    timestamp: nowIso,
    overallScore: evaluation.overallScore,
    pitchScore: evaluation.pitchScore,
    stabilityScore: evaluation.stabilityScore,
    timingScore: evaluation.timingScore,
    breathScore: evaluation.breathScore,
    meanSignedCents: Math.round(evaluation.meanSignedCents),
    strictness: evaluation.strictness,
    durationSec: Math.round(durationSec),
    passed: evaluation.passed,
  };

  return {
    ...state,
    bestByExercise: {
      ...state.bestByExercise,
      [evaluation.exerciseId]: nextBest,
    },
    history: [entry, ...state.history].slice(0, 60),
  };
}
