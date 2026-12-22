import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Mic, MicOff, Target, Volume2 } from 'lucide-react';
import { sharedAudioInput } from '../audio/audioEngine';
import { PitchSmoother } from '../audio/pitchDetector';
import { CentsMeter } from '../components/CentsMeter';
import { MiniPiano } from '../components/MiniPiano';
import { STRICTNESS_PROFILES, type StrictnessLevel } from '../evaluation/strictness';
import {
  centsBetween,
  formatMidiNote,
  freqToMidiFloat,
  midiToFreq,
  nearestMidiNote,
  type NotationMode,
} from '../music/notes';
import type { VocalRange } from '../music/vocalRange';

interface FreeTunerViewProps {
  vocalRange: VocalRange;
  strictness: StrictnessLevel;
  notation: NotationMode;
  noiseGateDb: number;
  onChangeNoiseGate: (db: number) => void;
}

interface RibbonPoint {
  ts: number;
  midiFloat: number | null;
  cents: number;
}

export function FreeTunerView({
  vocalRange,
  strictness,
  notation,
  noiseGateDb,
  onChangeNoiseGate,
}: FreeTunerViewProps) {
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [lockedTargetMidi, setLockedTargetMidi] = useState<number | null>(null);
  const [detectedMidi, setDetectedMidi] = useState<number | null>(null);
  const [detectedFreqHz, setDetectedFreqHz] = useState<number | null>(null);
  const [centsOffset, setCentsOffset] = useState<number | null>(null);
  const [volumePct, setVolumePct] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const historyRef = useRef<RibbonPoint[]>([]);
  const smootherRef = useRef(new PitchSmoother(4));
  const noiseGateRef = useRef(noiseGateDb);
  const lockedTargetRef = useRef<number | null>(lockedTargetMidi);
  const strictnessRef = useRef(strictness);

  useEffect(() => {
    noiseGateRef.current = noiseGateDb;
  }, [noiseGateDb]);

  useEffect(() => {
    lockedTargetRef.current = lockedTargetMidi;
  }, [lockedTargetMidi]);

  useEffect(() => {
    strictnessRef.current = strictness;
  }, [strictness]);

  const drawRibbon = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;
    if (width <= 0 || height <= 0) return;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0e1219';
    ctx.fillRect(0, 0, width, height);

    const now = performance.now();
    const windowMs = 9000;
    const points = historyRef.current.filter((p) => now - p.ts <= windowMs);
    historyRef.current = points;

    const minMidi = vocalRange.minMidi - 2;
    const maxMidi = vocalRange.maxMidi + 2;
    const span = Math.max(12, maxMidi - minMidi);
    const padY = 16;
    const plotH = height - padY * 2;
    const midiToY = (m: number) => padY + ((maxMidi - m) / span) * plotH;

    // Subtle horizontal semitone grid every 2 semitones
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (let m = Math.ceil(minMidi); m <= Math.floor(maxMidi); m += 2) {
      const y = midiToY(m);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Locked target reference band
    const profile = STRICTNESS_PROFILES[strictnessRef.current];
    if (lockedTargetRef.current !== null) {
      const yTarget = midiToY(lockedTargetRef.current);
      const bandPx = Math.max(6, (profile.inTuneCents / 100) * (plotH / span));
      ctx.fillStyle = 'rgba(38, 194, 129, 0.16)';
      ctx.fillRect(0, yTarget - bandPx, width, bandPx * 2);
      ctx.strokeStyle = 'rgba(240, 168, 48, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, yTarget);
      ctx.lineTo(width, yTarget);
      ctx.stroke();
    }

    // Pitch history trace
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    let prev: { x: number; y: number; ts: number; m: number } | null = null;

    for (const pt of points) {
      if (pt.midiFloat === null) {
        prev = null;
        continue;
      }
      const x = width - ((now - pt.ts) / windowMs) * width;
      const clampedM = Math.max(minMidi, Math.min(maxMidi, pt.midiFloat));
      const y = midiToY(clampedM);

      const absC = Math.abs(pt.cents);
      const color =
        absC <= profile.inTuneCents
          ? '#26c281'
          : absC <= profile.closeCents
            ? '#f0a830'
            : '#ea5455';

      if (prev && pt.ts - prev.ts < 140 && Math.abs(clampedM - prev.m) < 4) {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      prev = { x, y, ts: pt.ts, m: clampedM };
    }
  }, [vocalRange.minMidi, vocalRange.maxMidi]);

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    smootherRef.current.reset();
    setIsListening(false);
    setDetectedMidi(null);
    setDetectedFreqHz(null);
    setCentsOffset(null);
    setVolumePct(0);
  }, []);

  const startListening = async () => {
    setMicError(null);
    const ok = await sharedAudioInput.ensureMicrophone();
    if (!ok) {
      setMicError(sharedAudioInput.getErrorMessage());
      return;
    }
    historyRef.current = [];
    smootherRef.current.reset();
    setIsListening(true);

    const loop = () => {
      const result = sharedAudioInput.samplePitch(noiseGateRef.current);
      const volPct = Math.max(0, Math.min(100, ((result.db + 60) / 50) * 100));
      setVolumePct(volPct);

      const smoothedFreq = smootherRef.current.push(result.frequencyHz);
      const now = performance.now();

      if (smoothedFreq) {
        const nearest = nearestMidiNote(smoothedFreq);
        const target = lockedTargetRef.current;
        const cents =
          target !== null
            ? centsBetween(smoothedFreq, midiToFreq(target))
            : nearest.cents;

        setDetectedMidi(nearest.midi);
        setDetectedFreqHz(smoothedFreq);
        setCentsOffset(cents);
        historyRef.current.push({
          ts: now,
          midiFloat: freqToMidiFloat(smoothedFreq),
          cents,
        });
      } else {
        setDetectedMidi(null);
        setDetectedFreqHz(null);
        setCentsOffset(null);
        historyRef.current.push({ ts: now, midiFloat: null, cents: 0 });
      }

      drawRibbon();
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    drawRibbon();
  }, [drawRibbon, lockedTargetMidi, strictness]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div>
      <section className="page-hero">
        <div>
          <h1>Afinador visual libre</h1>
          <p>
            Canta cualquier nota para ver tu afinación exacta en tiempo real. También puedes tocar
            una tecla del piano abajo para fijarla como nota objetivo y practicar igualarla.
          </p>
        </div>

        <button
          id="btn-toggle-tuner-mic"
          type="button"
          className={`btn ${isListening ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => {
            if (isListening) stopListening();
            else void startListening();
          }}
        >
          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
          {isListening ? 'Detener micrófono' : 'Activar micrófono'}
        </button>
      </section>

      {micError && (
        <div className="error-banner" style={{ marginBottom: '16px' }}>
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{micError}</span>
        </div>
      )}

      <div className="tuner-layout">
        <section className="studio-panel tuner-main-card">
          <div className="tuner-big-note">
            <div
              className="tuner-big-note-name"
              style={{
                color:
                  detectedMidi === null
                    ? 'var(--text-muted)'
                    : Math.abs(centsOffset ?? 0) <= STRICTNESS_PROFILES[strictness].inTuneCents
                      ? 'var(--tune-good)'
                      : Math.abs(centsOffset ?? 0) <= STRICTNESS_PROFILES[strictness].closeCents
                        ? 'var(--tune-close)'
                        : 'var(--tune-off)',
              }}
            >
              {detectedMidi !== null ? formatMidiNote(detectedMidi, notation) : '—'}
            </div>
            <div className="tuner-big-note-sub mono">
              {detectedFreqHz !== null
                ? `${detectedFreqHz.toFixed(1)} Hz`
                : isListening
                  ? 'Esperando tu voz...'
                  : 'Activa el micrófono para medir tu afinación'}
            </div>
          </div>

          <CentsMeter
            detectedMidi={detectedMidi}
            detectedFreqHz={detectedFreqHz}
            centsOffset={centsOffset}
            targetMidi={lockedTargetMidi}
            strictness={strictness}
            notation={notation}
          />

          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <span className="stat-label">Historial en vivo (últimos 9 segundos)</span>
              {lockedTargetMidi !== null && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLockedTargetMidi(null)}
                >
                  Soltar objetivo ({formatMidiNote(lockedTargetMidi, notation)})
                </button>
              )}
            </div>
            <div className="tuner-ribbon-wrap">
              <canvas ref={canvasRef} className="pitch-canvas" />
            </div>
          </div>
        </section>

        <aside className="studio-panel tuner-side-card">
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700 }}>
              Teclado de referencia
            </h2>
            <p className="level-meta" style={{ margin: 0 }}>
              Pulsa cualquier tecla para escuchar la nota y fijarla como objetivo de práctica.
            </p>
          </div>

          <MiniPiano
            startMidi={Math.max(36, vocalRange.minMidi - 2)}
            endMidi={Math.min(84, vocalRange.maxMidi + 2)}
            activeMidi={detectedMidi}
            notation={notation}
            onSelectNote={(midi) => setLockedTargetMidi(midi)}
          />

          {lockedTargetMidi !== null && (
            <div className="coach-tip-bar">
              <Target size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                Objetivo fijado en{' '}
                <strong className="mono">
                  {formatMidiNote(lockedTargetMidi, notation)} (
                  {midiToFreq(lockedTargetMidi).toFixed(1)} Hz)
                </strong>
                . Intenta mantener la aguja dentro de la franja verde.
              </div>
            </div>
          )}

          <div className="studio-panel-recessed" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span className="stat-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Volume2 size={13} />
                Nivel de entrada
              </span>
              <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {Math.round(volumePct)}%
              </span>
            </div>
            <div className="volume-bar-track" style={{ marginBottom: '14px' }}>
              <div className="volume-bar-fill" style={{ width: `${volumePct}%` }} />
            </div>

            <div className="slider-field">
              <label htmlFor="noise-gate-slider">
                <span>Compuerta de ruido (sensibilidad)</span>
                <span className="mono">{noiseGateDb} dB</span>
              </label>
              <input
                id="noise-gate-slider"
                type="range"
                min={-55}
                max={-28}
                step={1}
                value={noiseGateDb}
                onChange={(e) => onChangeNoiseGate(Number(e.target.value))}
              />
              <span className="level-meta" style={{ fontSize: '0.76rem' }}>
                Súbela (ej. -34 dB) si hay ruido ambiente; bájala (ej. -48 dB) si cantas muy suave.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
