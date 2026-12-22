import { describe, expect, it } from 'vitest';
import { ALL_EXERCISES } from '../curriculum';
import {
  analyzeOctaveRelation,
  formatMidiNote,
  formatSignedCents,
  midiToFreq,
  nearestMidiNote,
} from '../notes';
import {
  createRangeFromBounds,
  transposeExerciseToRange,
  VOICE_PRESETS,
} from '../vocalRange';

describe('music notes & formatting', () => {
  it('converts MIDI to Hz and back accurately', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 4);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
    const nearest = nearestMidiNote(440);
    expect(nearest.midi).toBe(69);
    expect(nearest.cents).toBeCloseTo(0, 4);
  });

  it('formats notes in both, latin, and anglo modes', () => {
    expect(formatMidiNote(60, 'both')).toBe('Do4 · C4');
    expect(formatMidiNote(60, 'latin')).toBe('Do4');
    expect(formatMidiNote(60, 'anglo')).toBe('C4');
    expect(formatMidiNote(61, 'both')).toBe('Do#4 · C#4');
    expect(formatSignedCents(12.4)).toBe('+12¢');
    expect(formatSignedCents(-18.6)).toBe('-19¢');
    expect(formatSignedCents(0)).toBe('0¢');
  });

  it('identifies octave errors cleanly', () => {
    const oneOctaveDown = analyzeOctaveRelation(midiToFreq(48), 60);
    expect(oneOctaveDown.isOctaveError).toBe(true);
    expect(oneOctaveDown.octaveShift).toBe(-1);

    const slightlyFlat = analyzeOctaveRelation(midiToFreq(60) * Math.pow(2, -25 / 1200), 60);
    expect(slightlyFlat.isOctaveError).toBe(false);
    expect(slightlyFlat.octaveShift).toBe(0);
  });
});

describe('vocalRange transposition', () => {
  it('transposes every curriculum exercise strictly inside all voice presets', () => {
    for (const preset of VOICE_PRESETS) {
      for (const ex of ALL_EXERCISES) {
        const resolved = transposeExerciseToRange(ex, preset.range, 1);
        expect(resolved.minMidi).toBeGreaterThanOrEqual(preset.range.minMidi);
        expect(resolved.maxMidi).toBeLessThanOrEqual(preset.range.maxMidi);
        expect(resolved.notes.length).toBe(ex.notes.length);
      }
    }
  });

  it('enforces safe minimum span on custom calibrated ranges', () => {
    const tight = createRangeFromBounds(55, 58);
    expect(tight.maxMidi - tight.minMidi).toBeGreaterThanOrEqual(10);
    expect(tight.calibrated).toBe(true);
  });

  it('provides a complete gesture, sound, and video guide for every exercise', async () => {
    const { getVocalGuideForExercise } = await import('../vocalGuides');
    for (const ex of ALL_EXERCISES) {
      const guide = getVocalGuideForExercise(ex.id);
      expect(guide.syllableLabel.length).toBeGreaterThan(0);
      expect(guide.postureSteps.length).toBe(3);
      expect(guide.doExample.title.length).toBeGreaterThan(0);
      expect(guide.avoidExample.title.length).toBeGreaterThan(0);
      expect(guide.video.youtubeId.length).toBe(11);
    }
  });
});
