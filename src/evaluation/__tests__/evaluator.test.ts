import { describe, expect, it } from 'vitest';
import type { VocalSampleFrame } from '../../audio/audioEngine';
import { getExerciseById } from '../../music/curriculum';
import { midiToFreq } from '../../music/notes';
import { DEFAULT_VOCAL_RANGE, transposeExerciseToRange } from '../../music/vocalRange';
import { evaluateSession } from '../evaluator';

function buildSyntheticTake(
  exerciseId: string,
  frameBuilder: (
    noteMidi: number,
    localSec: number,
    durationSec: number,
    noteIndex: number,
  ) => { centsOffset: number; db?: number; voiced?: boolean },
) {
  const ex = getExerciseById(exerciseId)!;
  const resolved = transposeExerciseToRange(ex, DEFAULT_VOCAL_RANGE, 1);
  const frames: VocalSampleFrame[] = [];
  const dt = 0.025; // 40 fps

  for (let t = 0; t <= resolved.totalDurationSec + 0.05; t += dt) {
    const active = resolved.notes.find((n) => t >= n.startTimeSec && t <= n.endTimeSec);
    if (!active) {
      frames.push({ timeSec: t, frequencyHz: null, confidence: 0, rms: 0.001, db: -60, isVoiced: false });
      continue;
    }

    const spec = frameBuilder(active.midi, t - active.startTimeSec, active.durationSec, active.index);
    const voiced = spec.voiced ?? true;
    const db = spec.db ?? -18;
    const freqHz = voiced ? midiToFreq(active.midi) * Math.pow(2, spec.centsOffset / 1200) : null;

    frames.push({
      timeSec: t,
      frequencyHz: freqHz,
      confidence: voiced ? 0.95 : 0,
      rms: voiced ? Math.pow(10, db / 20) : 0.001,
      db,
      isVoiced: voiced,
    });
  }

  return { resolved, frames };
}

describe('evaluateSession & diagnostics', () => {
  it('gives high score, 3 stars, and positive strengths for an accurate steady take', () => {
    const { resolved, frames } = buildSyntheticTake('n1-neighbor-step', () => ({
      centsOffset: 4,
      db: -18,
    }));

    const result = evaluateSession(resolved, frames, 'principiante', 'both');
    expect(result.overallScore).toBeGreaterThanOrEqual(92);
    expect(result.stars).toBe(3);
    expect(result.passed).toBe(true);
    expect(result.strengths.length).toBeGreaterThan(0);
    expect(result.improvements.length).toBe(0);
  });

  it('detects consistent flatness and tightens score under Estricto vs Principiante', () => {
    const { resolved, frames } = buildSyntheticTake('n2-major-third', () => ({
      centsOffset: -28,
      db: -18,
    }));

    const beginnerRes = evaluateSession(resolved, frames, 'principiante', 'both');
    const strictRes = evaluateSession(resolved, frames, 'estricto', 'both');

    expect(beginnerRes.pitchScore).toBeGreaterThan(strictRes.pitchScore);
    expect(strictRes.meanSignedCents).toBeCloseTo(-28, 0);
    expect(
      strictRes.improvements.some((i) => i.category === 'afinacion' && i.title.toLowerCase().includes('grave')),
    ).toBe(true);
  });

  it('detects octave mismatch separately from random off-pitch singing', () => {
    const { resolved, frames } = buildSyntheticTake('n1-first-note', () => ({
      centsOffset: -1200, // Exact octave below
      db: -18,
    }));

    const result = evaluateSession(resolved, frames, 'normal', 'both');
    expect(result.notes[0].status).toBe('octava');
    expect(result.notes[0].octaveShift).toBe(-1);
    expect(result.improvements.some((i) => i.category === 'octava')).toBe(true);
  });

  it('flags pitch wobble/instability and breath fade-out on sustained notes', () => {
    const { resolved, frames } = buildSyntheticTake('n1-first-note', (_midi, localSec, dur) => {
      const wobble = Math.sin(localSec * 14) * 45;
      const tailFade = localSec / dur > 0.72 ? -10 : 0;
      return {
        centsOffset: wobble,
        db: -18 + tailFade,
      };
    });

    const result = evaluateSession(resolved, frames, 'normal', 'latin');
    expect(result.stabilityScore).toBeLessThan(70);
    expect(result.notes[0].hasBreathFade).toBe(true);
    expect(result.improvements.some((i) => i.category === 'estabilidad')).toBe(true);
    expect(result.improvements.some((i) => i.category === 'aire')).toBe(true);
  });

  it('detects entry scooping (starting flat and sliding up to center)', () => {
    const { resolved, frames } = buildSyntheticTake('n1-first-note', (_midi, localSec) => ({
      centsOffset: localSec < 0.22 ? -80 : 0,
      db: -18,
    }));

    const result = evaluateSession(resolved, frames, 'normal', 'both');
    expect(result.notes[0].hasScoop).toBe(true);
    expect(result.improvements.some((i) => i.title.toLowerCase().includes('scoop'))).toBe(true);
  });
});
