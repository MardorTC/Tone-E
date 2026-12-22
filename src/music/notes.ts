export type NotationMode = 'both' | 'latin' | 'anglo';

const LATIN_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'] as const;
const ANGLO_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const BLACK_KEY_CLASSES = new Set([1, 3, 6, 8, 10]);

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidiFloat(freq: number): number {
  if (freq <= 0) return 0;
  return 69 + 12 * Math.log2(freq / 440);
}

export function centsBetween(freq: number, targetFreq: number): number {
  if (freq <= 0 || targetFreq <= 0) return 0;
  return 1200 * Math.log2(freq / targetFreq);
}

export interface NearestNoteInfo {
  midi: number;
  cents: number;
  exactFreq: number;
}

export function nearestMidiNote(freq: number): NearestNoteInfo {
  const midiFloat = freqToMidiFloat(freq);
  const midi = Math.round(midiFloat);
  const exactFreq = midiToFreq(midi);
  const cents = centsBetween(freq, exactFreq);
  return { midi, cents, exactFreq };
}

export function formatMidiNote(midi: number, mode: NotationMode, includeOctave = true): string {
  const rounded = Math.round(midi);
  const pitchClass = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const oct = includeOctave ? String(octave) : '';

  const latin = `${LATIN_NAMES[pitchClass]}${oct}`;
  const anglo = `${ANGLO_NAMES[pitchClass]}${oct}`;

  if (mode === 'latin') return latin;
  if (mode === 'anglo') return anglo;
  return `${latin} · ${anglo}`;
}

export function formatMidiShort(midi: number, mode: NotationMode): string {
  return formatMidiNote(midi, mode, true);
}

export function isBlackKey(midi: number): boolean {
  const pitchClass = ((Math.round(midi) % 12) + 12) % 12;
  return BLACK_KEY_CLASSES.has(pitchClass);
}

export interface OctaveRelation {
  exactCents: number;
  octaveShift: number;
  pitchClassCents: number;
  isOctaveError: boolean;
}

/**
 * Detects whether a sung frequency matches the target note's pitch class
 * but shifted by one or more octaves.
 */
export function analyzeOctaveRelation(
  freq: number,
  targetMidi: number,
  pitchClassToleranceCents = 45,
): OctaveRelation {
  const targetFreq = midiToFreq(targetMidi);
  const exactCents = centsBetween(freq, targetFreq);
  const rawShift = Math.round(exactCents / 1200);
  const octaveShift = rawShift === 0 ? 0 : rawShift;
  const pitchClassCents = exactCents - octaveShift * 1200;
  const isOctaveError =
    octaveShift !== 0 && Math.abs(pitchClassCents) <= pitchClassToleranceCents;

  return {
    exactCents,
    octaveShift,
    pitchClassCents,
    isOctaveError,
  };
}

export function formatSignedCents(cents: number): string {
  const rounded = Math.round(cents);
  if (rounded === 0) return '0¢';
  return rounded > 0 ? `+${rounded}¢` : `${rounded}¢`;
}
