import type { ExerciseDefinition } from './curriculum';
import { midiToFreq } from './notes';

export type VoicePresetId = 'grave' | 'media' | 'aguda' | 'personalizado';

export interface VocalRange {
  minMidi: number;
  maxMidi: number;
  comfortCenterMidi: number;
  preset: VoicePresetId;
  calibrated: boolean;
}

export interface VoicePresetMeta {
  id: Exclude<VoicePresetId, 'personalizado'>;
  label: string;
  subtitle: string;
  range: VocalRange;
}

export const VOICE_PRESETS: VoicePresetMeta[] = [
  {
    id: 'grave',
    label: 'Voz Grave',
    subtitle: 'Barítono / Bajo · cómodo en notas graves y medias',
    range: {
      minMidi: 43, // G2
      maxMidi: 64, // E4
      comfortCenterMidi: 52, // E3
      preset: 'grave',
      calibrated: false,
    },
  },
  {
    id: 'media',
    label: 'Voz Media',
    subtitle: 'Tenor / Mezzosoprano · rango intermedio versátil',
    range: {
      minMidi: 48, // C3
      maxMidi: 69, // A4
      comfortCenterMidi: 57, // A3
      preset: 'media',
      calibrated: false,
    },
  },
  {
    id: 'aguda',
    label: 'Voz Aguda',
    subtitle: 'Soprano / Contralto aguda · cómodo en registro alto',
    range: {
      minMidi: 53, // F3
      maxMidi: 74, // D5
      comfortCenterMidi: 62, // D4
      preset: 'aguda',
      calibrated: false,
    },
  },
];

export const DEFAULT_VOCAL_RANGE: VocalRange = VOICE_PRESETS[1].range;

export function createRangeFromBounds(rawMinMidi: number, rawMaxMidi: number): VocalRange {
  const low = Math.max(36, Math.min(76, Math.round(Math.min(rawMinMidi, rawMaxMidi))));
  let high = Math.max(45, Math.min(84, Math.round(Math.max(rawMinMidi, rawMaxMidi))));

  // Ensure a practical minimum span of 10 semitones so exercises fit comfortably.
  if (high - low < 10) {
    high = Math.min(84, low + 10);
  }

  const comfortCenterMidi = Math.round(low + (high - low) * 0.42);
  return {
    minMidi: low,
    maxMidi: high,
    comfortCenterMidi,
    preset: 'personalizado',
    calibrated: true,
  };
}

export interface ResolvedNote {
  index: number;
  midi: number;
  freqHz: number;
  beatStart: number;
  beatDuration: number;
  startTimeSec: number;
  durationSec: number;
  endTimeSec: number;
  label?: string;
}

export interface ResolvedExercise {
  exercise: ExerciseDefinition;
  rootMidi: number;
  bpmEffective: number;
  beatDurationSec: number;
  totalDurationSec: number;
  minMidi: number;
  maxMidi: number;
  notes: ResolvedNote[];
}

/**
 * Transposes a relative-semitone exercise into the most comfortable center
 * of the user's vocal range while keeping all notes strictly inside bounds.
 */
export function transposeExerciseToRange(
  exercise: ExerciseDefinition,
  range: VocalRange,
  tempoScale = 1,
): ResolvedExercise {
  const offsets = exercise.notes.map((n) => n.semitoneOffset);
  const minOffset = Math.min(...offsets);
  const maxOffset = Math.max(...offsets);
  const exerciseSpan = maxOffset - minOffset;
  const userSpan = range.maxMidi - range.minMidi;

  // Leave a 2-semitone comfort buffer at top & bottom if user range permits.
  const safetyMargin = userSpan >= exerciseSpan + 4 ? 2 : 0;
  const allowedLow = range.minMidi + safetyMargin;
  const allowedHigh = range.maxMidi - safetyMargin;

  // Aim to place the exercise midpoint near the user's comfort center.
  const exerciseMidOffset = (minOffset + maxOffset) / 2;
  let rootMidi = Math.round(range.comfortCenterMidi - exerciseMidOffset);

  // Clamp so lowest and highest notes stay within allowed vocal bounds.
  const lowestNote = rootMidi + minOffset;
  const highestNote = rootMidi + maxOffset;
  if (lowestNote < allowedLow) {
    rootMidi += allowedLow - lowestNote;
  } else if (highestNote > allowedHigh) {
    rootMidi -= highestNote - allowedHigh;
  }

  // Final hard clamp to user range.
  if (rootMidi + minOffset < range.minMidi) {
    rootMidi = range.minMidi - minOffset;
  }
  if (rootMidi + maxOffset > range.maxMidi) {
    rootMidi = range.maxMidi - maxOffset;
  }

  const safeTempoScale = Math.max(0.5, Math.min(1.5, tempoScale));
  const bpmEffective = Math.round(exercise.bpm * safeTempoScale);
  const beatDurationSec = 60 / bpmEffective;

  const notes: ResolvedNote[] = exercise.notes.map((item, idx) => {
    const midi = rootMidi + item.semitoneOffset;
    const startTimeSec = item.beatStart * beatDurationSec;
    const durationSec = item.beatDuration * beatDurationSec;
    return {
      index: idx,
      midi,
      freqHz: midiToFreq(midi),
      beatStart: item.beatStart,
      beatDuration: item.beatDuration,
      startTimeSec,
      durationSec,
      endTimeSec: startTimeSec + durationSec,
      label: item.lyric,
    };
  });

  const totalDurationSec = notes.reduce((acc, n) => Math.max(acc, n.endTimeSec), 0);

  return {
    exercise,
    rootMidi,
    bpmEffective,
    beatDurationSec,
    totalDurationSec,
    minMidi: rootMidi + minOffset,
    maxMidi: rootMidi + maxOffset,
    notes,
  };
}
