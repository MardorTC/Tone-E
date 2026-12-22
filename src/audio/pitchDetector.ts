export interface PitchDetectionOptions {
  minFreqHz?: number;
  maxFreqHz?: number;
  noiseGateDb?: number;
  yinThreshold?: number;
}

export interface PitchDetectionResult {
  frequencyHz: number | null;
  confidence: number;
  rms: number;
  db: number;
  isVoiced: boolean;
}

export const DEFAULT_PITCH_OPTIONS: Required<PitchDetectionOptions> = {
  minFreqHz: 65, // C2
  maxFreqHz: 1100, // C6
  noiseGateDb: -42,
  yinThreshold: 0.15,
};

/**
 * Real-time monophonic vocal pitch detection using the YIN algorithm
 * (de Cheveigne & Kawahara, 2002) with DC removal and parabolic interpolation.
 */
export function detectPitchYIN(
  rawBuffer: Float32Array,
  sampleRate: number,
  options: PitchDetectionOptions = {},
): PitchDetectionResult {
  const { minFreqHz, maxFreqHz, noiseGateDb, yinThreshold } = {
    ...DEFAULT_PITCH_OPTIONS,
    ...options,
  };

  const n = rawBuffer.length;
  if (n < 64 || sampleRate <= 0) {
    return { frequencyHz: null, confidence: 0, rms: 0, db: -100, isVoiced: false };
  }

  // Compute DC mean and RMS energy.
  let mean = 0;
  for (let i = 0; i < n; i++) {
    mean += rawBuffer[i];
  }
  mean /= n;

  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const centered = rawBuffer[i] - mean;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / n);
  const db = 20 * Math.log10(Math.max(rms, 1e-7));

  if (db < noiseGateDb) {
    return { frequencyHz: null, confidence: 0, rms, db, isVoiced: false };
  }

  const halfLen = Math.floor(n / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreqHz));
  const maxTau = Math.min(halfLen - 1, Math.ceil(sampleRate / minFreqHz));

  if (maxTau <= minTau + 2) {
    return { frequencyHz: null, confidence: 0, rms, db, isVoiced: false };
  }

  // Step 1 & 2: Difference function d(tau) and cumulative mean normalized difference d'(tau).
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let diff = 0;
    for (let j = 0; j < halfLen; j++) {
      const a = rawBuffer[j] - mean;
      const b = rawBuffer[j + tau] - mean;
      const delta = a - b;
      diff += delta * delta;
    }
    runningSum += diff;
    cmndf[tau] = runningSum === 0 ? 1 : (diff * tau) / runningSum;
  }

  // Step 3: Absolute threshold search for the first dip below yinThreshold.
  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmndf[tau] < yinThreshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback to global minimum if clarity is still reasonable for soft singing.
  if (tauEstimate === -1) {
    let minVal = Infinity;
    let bestTau = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        bestTau = tau;
      }
    }
    if (bestTau !== -1 && minVal < 0.24) {
      tauEstimate = bestTau;
    } else {
      return { frequencyHz: null, confidence: 0, rms, db, isVoiced: false };
    }
  }

  // Step 4: Parabolic interpolation for sub-sample lag accuracy.
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-12) {
      const shift = (s2 - s0) / denom;
      if (Math.abs(shift) <= 1) {
        betterTau = tauEstimate + shift;
      }
    }
  }

  const frequencyHz = sampleRate / betterTau;
  const confidence = Math.max(0, Math.min(1, 1 - cmndf[tauEstimate]));

  if (!Number.isFinite(frequencyHz) || frequencyHz < minFreqHz || frequencyHz > maxFreqHz) {
    return { frequencyHz: null, confidence: 0, rms, db, isVoiced: false };
  }

  return {
    frequencyHz,
    confidence,
    rms,
    db,
    isVoiced: true,
  };
}

/**
 * Sliding median smoother for stable real-time UI display without hiding
 * real pitch transitions.
 */
export class PitchSmoother {
  private readonly windowSize: number;
  private history: number[] = [];

  constructor(windowSize = 5) {
    this.windowSize = Math.max(1, windowSize);
  }

  reset(): void {
    this.history = [];
  }

  push(freqHz: number | null): number | null {
    if (freqHz === null) {
      this.history = [];
      return null;
    }

    this.history.push(freqHz);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const sorted = [...this.history].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }
}
