import { midiToFreq } from '../music/notes';
import type { ResolvedNote } from '../music/vocalRange';

/**
 * Lightweight Web Audio API warm piano & woodblock metronome synthesizer.
 * Uses AudioContext lookahead timestamps for drift-free scheduling.
 */
export class PianoSynth {
  private ctx: AudioContext | null = null;
  private activeNodes: Set<AudioNode> = new Set();

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  get currentTime(): number {
    return this.ensureContext().currentTime;
  }

  playNoteAt(midi: number, startTime: number, durationSec: number, volume = 0.28): void {
    const ctx = this.ensureContext();
    const freq = midiToFreq(midi);
    const safeDuration = Math.max(0.12, durationSec);
    const releaseSec = Math.min(0.28, safeDuration * 0.35);

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(700, freq * 2.5),
      startTime + safeDuration,
    );

    // Warm electric/acoustic hybrid piano envelope
    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, volume * 0.58),
      startTime + Math.min(0.25, safeDuration * 0.45),
    );
    masterGain.gain.setValueAtTime(
      Math.max(0.001, volume * 0.48),
      Math.max(startTime + 0.03, startTime + safeDuration - releaseSec),
    );
    masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDuration + 0.06);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Additive harmonic partial stack (fundamental + 2nd + 3rd + gentle 4th)
    const partials: Array<{ ratio: number; gain: number; type: OscillatorType }> = [
      { ratio: 1, gain: 0.65, type: 'triangle' },
      { ratio: 1, gain: 0.35, type: 'sine' },
      { ratio: 2, gain: 0.22, type: 'sine' },
      { ratio: 3, gain: 0.09, type: 'sine' },
      { ratio: 4, gain: 0.035, type: 'sine' },
    ];

    const stopAt = startTime + safeDuration + 0.08;
    const createdOscs: OscillatorNode[] = [];

    for (const partial of partials) {
      const osc = ctx.createOscillator();
      const partialGain = ctx.createGain();
      osc.type = partial.type;
      osc.frequency.setValueAtTime(freq * partial.ratio, startTime);
      partialGain.gain.setValueAtTime(partial.gain, startTime);

      osc.connect(partialGain);
      partialGain.connect(filter);

      osc.start(startTime);
      osc.stop(stopAt);
      this.activeNodes.add(osc);
      createdOscs.push(osc);
    }

    this.activeNodes.add(masterGain);

    const leadOsc = createdOscs[0];
    if (leadOsc) {
      leadOsc.onended = () => {
        for (const osc of createdOscs) {
          this.activeNodes.delete(osc);
        }
        this.activeNodes.delete(masterGain);
        masterGain.disconnect();
        filter.disconnect();
      };
    }
  }

  playNoteNow(midi: number, durationSec = 0.9, volume = 0.28): void {
    const ctx = this.ensureContext();
    this.playNoteAt(midi, ctx.currentTime + 0.01, durationSec, volume);
  }

  playClickAt(startTime: number, accent = false, volume = 0.22): void {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const baseFreq = accent ? 1180 : 820;
    osc.frequency.setValueAtTime(baseFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, startTime + 0.045);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(accent ? volume : volume * 0.72, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 0.07);
    this.activeNodes.add(osc);
    this.activeNodes.add(gain);

    osc.onended = () => {
      this.activeNodes.delete(osc);
      this.activeNodes.delete(gain);
      gain.disconnect();
    };
  }

  scheduleNotes(notes: ResolvedNote[], startAtSec: number, volume = 0.28): void {
    for (const note of notes) {
      this.playNoteAt(
        note.midi,
        startAtSec + note.startTimeSec,
        Math.max(0.15, note.durationSec * 0.94),
        volume,
      );
    }
  }

  scheduleMetronome(
    startAtSec: number,
    beatDurationSec: number,
    beatCount: number,
    volume = 0.2,
  ): void {
    for (let i = 0; i < beatCount; i++) {
      this.playClickAt(startAtSec + i * beatDurationSec, i % 4 === 0, volume);
    }
  }

  stopAll(): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const node of this.activeNodes) {
      try {
        if (node instanceof OscillatorNode) {
          node.stop(now);
        }
        node.disconnect();
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    this.activeNodes.clear();
  }
}

export const sharedSynth = new PianoSynth();
