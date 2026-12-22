import { detectPitchYIN, type PitchDetectionResult } from './pitchDetector';
import type { ResolvedExercise } from '../music/vocalRange';
import { midiToFreq } from '../music/notes';

export type MicStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'unsupported' | 'error';

export interface VocalSampleFrame {
  timeSec: number;
  frequencyHz: number | null;
  confidence: number;
  rms: number;
  db: number;
  isVoiced: boolean;
}

/**
 * Manages live microphone input (AnalyserNode with music-safe constraints)
 * and synchronized audio recording (MediaRecorder) for post-take playback.
 */
export class AudioInputEngine {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private buffer: Float32Array<ArrayBuffer> = new Float32Array(2048);

  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private status: MicStatus = 'idle';
  private lastErrorMessage = '';

  getStatus(): MicStatus {
    return this.status;
  }

  getErrorMessage(): string {
    return this.lastErrorMessage;
  }

  isReady(): boolean {
    return this.status === 'ready' && this.analyser !== null && this.ctx !== null;
  }

  async ensureMicrophone(): Promise<boolean> {
    if (this.isReady() && this.stream?.active) {
      if (this.ctx?.state === 'suspended') {
        await this.ctx.resume();
      }
      return true;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.status = 'unsupported';
      this.lastErrorMessage = 'Tu navegador no soporta acceso al micrófono (Web Audio API).';
      return false;
    }

    this.status = 'requesting';
    this.lastErrorMessage = '';

    try {
      // Disable voice-call processing so sustained singing notes aren't distorted or suppressed.
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0;
      this.source.connect(this.analyser);
      this.buffer = new Float32Array(this.analyser.fftSize);

      this.status = 'ready';
      return true;
    } catch (err) {
      const domErr = err as DOMException | undefined;
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        this.status = 'denied';
        this.lastErrorMessage =
          'Permiso de micrófono denegado. Habilita el micrófono en la barra de dirección del navegador.';
      } else if (domErr?.name === 'NotFoundError') {
        this.status = 'error';
        this.lastErrorMessage = 'No se detectó ningún micrófono conectado en este dispositivo.';
      } else {
        this.status = 'error';
        this.lastErrorMessage =
          domErr?.message || 'No se pudo inicializar el micrófono en este dispositivo.';
      }
      return false;
    }
  }

  samplePitch(noiseGateDb = -42): PitchDetectionResult {
    if (!this.analyser || !this.ctx) {
      return { frequencyHz: null, confidence: 0, rms: 0, db: -100, isVoiced: false };
    }
    this.analyser.getFloatTimeDomainData(this.buffer);
    return detectPitchYIN(this.buffer, this.ctx.sampleRate, { noiseGateDb });
  }

  startRecording(): void {
    if (!this.stream || typeof MediaRecorder === 'undefined') return;
    this.recordedChunks = [];

    const preferredTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
    ];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));

    try {
      this.mediaRecorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.start(100);
    } catch {
      this.mediaRecorder = null;
    }
  }

  async stopRecording(): Promise<string | null> {
    const recorder = this.mediaRecorder;
    this.mediaRecorder = null;
    if (!recorder || recorder.state === 'inactive') {
      return null;
    }

    return new Promise<string | null>((resolve) => {
      recorder.onstop = () => {
        if (this.recordedChunks.length === 0) {
          resolve(null);
          return;
        }
        const blob = new Blob(this.recordedChunks, {
          type: recorder.mimeType || 'audio/webm',
        });
        resolve(URL.createObjectURL(blob));
      };
      try {
        recorder.stop();
      } catch {
        resolve(null);
      }
    });
  }

  release(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.mediaRecorder = null;
    this.source?.disconnect();
    this.analyser?.disconnect();
    this.stream?.getTracks().forEach((track) => track.stop());
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.source = null;
    this.analyser = null;
    this.stream = null;
    this.ctx = null;
    this.status = 'idle';
  }
}

export const sharedAudioInput = new AudioInputEngine();

/**
 * Generates realistic beginner-like synthetic vocal frames so users can preview
 * Tone-E's live pitch roll and diagnostic engine even without a microphone attached.
 */
export function generateDemoVocalFrame(
  resolved: ResolvedExercise,
  timeSec: number,
): VocalSampleFrame {
  const activeNote = resolved.notes.find(
    (n) => timeSec >= n.startTimeSec + 0.06 && timeSec <= n.endTimeSec - 0.04,
  );

  if (!activeNote) {
    return {
      timeSec,
      frequencyHz: null,
      confidence: 0,
      rms: 0.002,
      db: -54,
      isVoiced: false,
    };
  }

  const localT = timeSec - activeNote.startTimeSec;
  const normProgress = localT / Math.max(0.2, activeNote.durationSec);
  const isHighest = activeNote.midi === resolved.maxMidi && resolved.notes.length > 1;

  // Simulate natural human vibrato + realistic beginner quirks (slight scoop on entry, slightly flat on top note).
  const vibratoCents = Math.sin(timeSec * 2 * Math.PI * 5.2) * 7;
  const scoopCents = localT < 0.24 ? -48 * (1 - localT / 0.24) : 0;
  const highNoteBias = isHighest ? -40 : activeNote.index % 2 === 1 ? 8 : -4;
  const totalCents = highNoteBias + vibratoCents + scoopCents;

  const targetFreq = midiToFreq(activeNote.midi);
  const freqHz = targetFreq * Math.pow(2, totalCents / 1200);

  // Simulate slight breath fade near the end of long notes.
  const breathFade = normProgress > 0.78 ? (normProgress - 0.78) * 18 : 0;
  const db = -19 - breathFade + Math.sin(timeSec * 4) * 0.9;
  const rms = Math.pow(10, db / 20);

  return {
    timeSec,
    frequencyHz: freqHz,
    confidence: 0.94,
    rms,
    db,
    isVoiced: true,
  };
}
