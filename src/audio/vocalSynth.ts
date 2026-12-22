import { midiToFreq } from '../music/notes';
import type { ResolvedNote } from '../music/vocalRange';
import { sharedSynth } from './pianoSynth';

export type VowelTimbre = 'o' | 'a' | 'm' | 'u';

interface FormantSpec {
  f1: number;
  f2: number;
  f3: number;
  q1: number;
  q2: number;
  q3: number;
  g1: number;
  g2: number;
  g3: number;
  bodyGain: number;
}

/**
 * Acoustic vocal-tract formant presets (F1, F2, F3) for Spanish singing vowels
 * so beginners can hear a warm vowel sound example at their exact vocal range.
 */
const VOWEL_FORMANTS: Record<VowelTimbre, FormantSpec> = {
  o: {
    f1: 500,
    f2: 860,
    f3: 2400,
    q1: 6.5,
    q2: 7.5,
    q3: 9.0,
    g1: 0.95,
    g2: 0.55,
    g3: 0.16,
    bodyGain: 0.25,
  },
  a: {
    f1: 730,
    f2: 1120,
    f3: 2450,
    q1: 6.0,
    q2: 7.2,
    q3: 8.5,
    g1: 0.9,
    g2: 0.65,
    g3: 0.22,
    bodyGain: 0.22,
  },
  u: {
    f1: 330,
    f2: 760,
    f3: 2300,
    q1: 7.0,
    q2: 8.0,
    q3: 9.0,
    g1: 1.0,
    g2: 0.42,
    g3: 0.12,
    bodyGain: 0.3,
  },
  m: {
    f1: 270,
    f2: 1100,
    f3: 2200,
    q1: 5.5,
    q2: 8.0,
    q3: 10.0,
    g1: 0.95,
    g2: 0.25,
    g3: 0.06,
    bodyGain: 0.42,
  },
};

class VocalFormantSynth {
  private activeNodes: Set<AudioNode> = new Set();
  private endTimer: number | null = null;

  playNoteAt(
    midi: number,
    startTime: number,
    durationSec: number,
    vowel: VowelTimbre = 'o',
    volume = 0.24,
  ): void {
    const ctx = sharedSynth.ensureContext();
    const freq = midiToFreq(midi);
    const spec = VOWEL_FORMANTS[vowel];
    const safeDur = Math.max(0.22, durationSec);

    // Glottal-like harmonic source (sawtooth + gentle natural vibrato)
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    const vibratoOsc = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    vibratoOsc.type = 'sine';
    vibratoOsc.frequency.setValueAtTime(5.3, startTime);
    // Gentle ±6 cents vibrato after 180ms onset
    const vibHz = freq * (Math.pow(2, 6 / 1200) - 1);
    vibratoGain.gain.setValueAtTime(0, startTime);
    vibratoGain.gain.linearRampToValueAtTime(vibHz, startTime + Math.min(0.22, safeDur * 0.4));
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    // Master vocal amplitude envelope (soft breath onset, smooth sustain, warm release)
    const masterGain = ctx.createGain();
    const attack = Math.min(0.085, safeDur * 0.25);
    const release = Math.min(0.14, safeDur * 0.28);
    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.linearRampToValueAtTime(volume, startTime + attack);
    masterGain.gain.setValueAtTime(volume * 0.92, Math.max(startTime + attack, startTime + safeDur - release));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDur + 0.05);
    masterGain.connect(ctx.destination);

    // Parallel 3-formant vocal tract filter bank
    const formants = [
      { freq: spec.f1, q: spec.q1, gain: spec.g1 },
      { freq: spec.f2, q: spec.q2, gain: spec.g2 },
      { freq: spec.f3, q: spec.q3, gain: spec.g3 },
    ];

    for (const f of formants) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f.freq, startTime);
      bp.Q.setValueAtTime(f.q, startTime);

      const fg = ctx.createGain();
      fg.gain.setValueAtTime(f.gain, startTime);

      osc.connect(bp);
      bp.connect(fg);
      fg.connect(masterGain);
      this.activeNodes.add(bp);
      this.activeNodes.add(fg);
    }

    // Soft fundamental warmth layer
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.max(420, freq * 2.2), startTime);
    const bodyG = ctx.createGain();
    bodyG.gain.setValueAtTime(spec.bodyGain, startTime);
    osc.connect(lp);
    lp.connect(bodyG);
    bodyG.connect(masterGain);

    const stopAt = startTime + safeDur + 0.08;
    osc.start(startTime);
    vibratoOsc.start(startTime);
    osc.stop(stopAt);
    vibratoOsc.stop(stopAt);

    this.activeNodes.add(osc);
    this.activeNodes.add(vibratoOsc);
    this.activeNodes.add(vibratoGain);
    this.activeNodes.add(lp);
    this.activeNodes.add(bodyG);
    this.activeNodes.add(masterGain);

    osc.onended = () => {
      this.activeNodes.delete(osc);
      this.activeNodes.delete(vibratoOsc);
      this.activeNodes.delete(masterGain);
      try {
        masterGain.disconnect();
      } catch {
        // ignore
      }
    };
  }

  playExerciseExample(
    notes: ResolvedNote[],
    vowel: VowelTimbre,
    onComplete?: () => void,
  ): void {
    this.stopAll();
    const ctx = sharedSynth.ensureContext();
    const startAt = ctx.currentTime + 0.05;
    let totalDur = 0;

    for (const note of notes) {
      this.playNoteAt(
        note.midi,
        startAt + note.startTimeSec,
        Math.max(0.24, note.durationSec * 0.94),
        vowel,
        0.25,
      );
      totalDur = Math.max(totalDur, note.endTimeSec);
    }

    if (onComplete) {
      this.endTimer = window.setTimeout(() => {
        this.endTimer = null;
        onComplete();
      }, Math.ceil((totalDur + 0.18) * 1000));
    }
  }

  stopAll(): void {
    if (this.endTimer !== null) {
      window.clearTimeout(this.endTimer);
      this.endTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if (node instanceof OscillatorNode) {
          node.stop();
        }
        node.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.activeNodes.clear();
  }
}

export const vocalSynth = new VocalFormantSynth();
