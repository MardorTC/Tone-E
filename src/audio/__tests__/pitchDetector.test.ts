import { describe, expect, it } from 'vitest';
import { detectPitchYIN, PitchSmoother } from '../pitchDetector';
import { centsBetween } from '../../music/notes';

function synthesizeSignal(
  freqHz: number,
  sampleRate: number,
  length: number,
  harmonics: Array<{ mult: number; amp: number }> = [{ mult: 1, amp: 0.6 }],
  dcOffset = 0,
): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let v = dcOffset;
    for (const h of harmonics) {
      v += h.amp * Math.sin(2 * Math.PI * freqHz * h.mult * t);
    }
    buf[i] = v;
  }
  return buf;
}

describe('detectPitchYIN', () => {
  const sampleRate = 48000;
  const bufSize = 2048;

  it.each([
    ['A2 (barítono grave)', 110.0],
    ['C4 (Do central)', 261.6256],
    ['A4 (La de concierto)', 440.0],
    ['G5 (soprano agudo)', 783.9909],
  ])('detects pure sine frequency within 2 cents for %s', (_label, freq) => {
    const signal = synthesizeSignal(freq, sampleRate, bufSize);
    const result = detectPitchYIN(signal, sampleRate);

    expect(result.isVoiced).toBe(true);
    expect(result.frequencyHz).not.toBeNull();
    expect(Math.abs(centsBetween(result.frequencyHz as number, freq))).toBeLessThan(2);
    expect(result.confidence).toBeGreaterThan(0.9);
  });

  it('detects harmonic-rich vocal waveform without octave errors', () => {
    const freq = 220.0; // A3 with strong 2nd & 3rd formants
    const vocalLike = synthesizeSignal(
      freq,
      sampleRate,
      bufSize,
      [
        { mult: 1, amp: 0.45 },
        { mult: 2, amp: 0.35 },
        { mult: 3, amp: 0.22 },
        { mult: 4, amp: 0.1 },
      ],
      0.08, // DC bias
    );

    const result = detectPitchYIN(vocalLike, sampleRate);
    expect(result.isVoiced).toBe(true);
    expect(Math.abs(centsBetween(result.frequencyHz as number, freq))).toBeLessThan(3);
  });

  it('rejects silence and sub-threshold room noise', () => {
    const silence = new Float32Array(bufSize);
    expect(detectPitchYIN(silence, sampleRate).isVoiced).toBe(false);

    const tinyNoise = synthesizeSignal(300, sampleRate, bufSize, [{ mult: 1, amp: 0.001 }]);
    expect(detectPitchYIN(tinyNoise, sampleRate, { noiseGateDb: -42 }).isVoiced).toBe(false);
  });

  it('smooths transient outlier spikes with PitchSmoother', () => {
    const smoother = new PitchSmoother(5);
    expect(smoother.push(261.6)).toBeCloseTo(261.6, 1);
    expect(smoother.push(262.0)).toBeCloseTo(261.8, 1);
    expect(smoother.push(523.2)).toBeCloseTo(262.0, 1); // single octave glitch ignored
    expect(smoother.push(261.4)).toBeCloseTo(261.8, 1);
    expect(smoother.push(null)).toBeNull();
  });
});
