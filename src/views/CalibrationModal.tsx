import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Mic, X } from 'lucide-react';
import { sharedAudioInput } from '../audio/audioEngine';
import { PitchSmoother } from '../audio/pitchDetector';
import { formatMidiNote, nearestMidiNote, type NotationMode } from '../music/notes';
import {
  createRangeFromBounds,
  VOICE_PRESETS,
  type VocalRange,
} from '../music/vocalRange';

interface CalibrationModalProps {
  currentRange: VocalRange;
  notation: NotationMode;
  noiseGateDb: number;
  onSaveRange: (range: VocalRange) => void;
  onClose: () => void;
}

type CalibStep = 'choose' | 'low' | 'high' | 'confirm';

export function CalibrationModal({
  currentRange,
  notation,
  noiseGateDb,
  onSaveRange,
  onClose,
}: CalibrationModalProps) {
  const [step, setStep] = useState<CalibStep>('choose');
  const [micError, setMicError] = useState<string | null>(null);
  const [liveMidi, setLiveMidi] = useState<number | null>(null);
  const [liveFreq, setLiveFreq] = useState<number | null>(null);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [capturedLowMidi, setCapturedLowMidi] = useState<number>(currentRange.minMidi);
  const [capturedHighMidi, setCapturedHighMidi] = useState<number>(currentRange.maxMidi);

  const rafRef = useRef<number | null>(null);
  const smootherRef = useRef(new PitchSmoother(5));
  const samplesRef = useRef<number[]>([]);

  const stopCapture = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    smootherRef.current.reset();
    samplesRef.current = [];
    setLiveMidi(null);
    setLiveFreq(null);
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const beginMicStep = async (targetStep: 'low' | 'high') => {
    stopCapture();
    setMicError(null);
    const ok = await sharedAudioInput.ensureMicrophone();
    if (!ok) {
      setMicError(sharedAudioInput.getErrorMessage());
      return;
    }

    setStep(targetStep);
    const neededStableFrames = 42; // ~0.75s of steady voiced singing

    const loop = () => {
      const det = sharedAudioInput.samplePitch(noiseGateDb);
      const smoothed = smootherRef.current.push(det.frequencyHz);

      if (smoothed && det.confidence >= 0.72) {
        const nearest = nearestMidiNote(smoothed);
        setLiveMidi(nearest.midi);
        setLiveFreq(smoothed);

        const prev = samplesRef.current;
        if (prev.length === 0 || Math.abs(nearest.midi - prev[prev.length - 1]) <= 1) {
          prev.push(nearest.midi);
        } else {
          samplesRef.current = [nearest.midi];
        }

        const progress = Math.min(100, Math.round((samplesRef.current.length / neededStableFrames) * 100));
        setHoldProgress(progress);

        if (samplesRef.current.length >= neededStableFrames) {
          const sorted = [...samplesRef.current].sort((a, b) => a - b);
          const lockedMidi = sorted[Math.floor(sorted.length / 2)];
          stopCapture();

          if (targetStep === 'low') {
            setCapturedLowMidi(lockedMidi);
            void beginMicStep('high');
          } else {
            setCapturedHighMidi(lockedMidi);
            setStep('confirm');
          }
          return;
        }
      } else {
        setLiveMidi(null);
        setLiveFreq(null);
        if (samplesRef.current.length > 0) {
          samplesRef.current = samplesRef.current.slice(0, Math.max(0, samplesRef.current.length - 2));
          setHoldProgress(Math.round((samplesRef.current.length / neededStableFrames) * 100));
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  const previewCustomRange = createRangeFromBounds(capturedLowMidi, capturedHighMidi);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calibration-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopCapture();
          onClose();
        }
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="calibration-modal-title">Calibrar tu rango vocal</h2>
            <p>
              Adaptamos todos los ejercicios a tu zona cómoda para que nunca fuerces la garganta.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Cerrar calibración"
            onClick={() => {
              stopCapture();
              onClose();
            }}
          >
            <X size={16} />
          </button>
        </div>

        {micError && (
          <div className="error-banner">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{micError}</span>
          </div>
        )}

        {step === 'choose' && (
          <>
            <div className="studio-panel-recessed" style={{ padding: '16px' }}>
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                Opción recomendada: calibración guiada con micrófono (15 segundos)
              </div>
              <p className="level-meta" style={{ margin: '0 0 14px' }}>
                Solo cantarás tu nota más grave cómoda y luego tu nota más aguda cómoda, sin forzar.
              </p>
              <button
                id="btn-start-mic-calibration"
                type="button"
                className="btn btn-primary"
                onClick={() => void beginMicStep('low')}
              >
                <Mic size={16} />
                Medir mi voz con micrófono
              </button>
            </div>

            <div>
              <div className="stat-label" style={{ marginBottom: '10px' }}>
                O elige un perfil inicial rápido
              </div>
              <div className="preset-grid">
                {VOICE_PRESETS.map((preset) => {
                  const selected =
                    !currentRange.calibrated && currentRange.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      id={`preset-${preset.id}`}
                      type="button"
                      className={`preset-btn ${selected ? 'selected' : ''}`}
                      onClick={() => {
                        onSaveRange({ ...preset.range });
                        onClose();
                      }}
                    >
                      <strong>{preset.label}</strong>
                      <span className="mono">
                        {formatMidiNote(preset.range.minMidi, notation)} –{' '}
                        {formatMidiNote(preset.range.maxMidi, notation)}
                      </span>
                      <span>{preset.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {(step === 'low' || step === 'high') && (
          <div className="studio-panel-recessed" style={{ padding: '20px', textAlign: 'center' }}>
            <span className="exercise-tag">
              Paso {step === 'low' ? '1 de 2' : '2 de 2'}
            </span>
            <h3 style={{ margin: '8px 0 6px', fontSize: '1.15rem' }}>
              {step === 'low'
                ? 'Canta tu nota más GRAVE cómoda'
                : 'Ahora canta tu nota más AGUDA cómoda'}
            </h3>
            <p className="level-meta" style={{ margin: '0 0 18px' }}>
              Sostén la nota con un "Aaa" relajado durante 1 segundo hasta llenar la barra. No
              fuerces ni grites.
            </p>

            <div
              className="mono"
              style={{
                fontSize: '2.1rem',
                fontWeight: 800,
                color: liveMidi !== null ? 'var(--tune-good)' : 'var(--text-muted)',
                marginBottom: '4px',
              }}
            >
              {liveMidi !== null ? formatMidiNote(liveMidi, notation) : 'Escuchando...'}
            </div>
            <div className="mono level-meta" style={{ marginBottom: '16px' }}>
              {liveFreq ? `${liveFreq.toFixed(1)} Hz` : '0.0 Hz'}
            </div>

            <div className="volume-bar-track" style={{ height: '14px', marginBottom: '16px' }}>
              <div
                className="volume-bar-fill"
                style={{
                  width: `${holdProgress}%`,
                  background: 'var(--tune-good)',
                }}
              />
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                stopCapture();
                setStep('choose');
              }}
            >
              Cancelar y volver
            </button>
          </div>
        )}

        {step === 'confirm' && (
          <div className="studio-panel-recessed" style={{ padding: '20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--tune-good)',
                fontWeight: 700,
                marginBottom: '10px',
              }}
            >
              <CheckCircle2 size={18} />
              ¡Rango vocal detectado!
            </div>

            <div className="range-banner-stats" style={{ marginBottom: '16px' }}>
              <div className="stat-pair">
                <span className="stat-label">Nota más grave</span>
                <span className="stat-value mono">
                  {formatMidiNote(previewCustomRange.minMidi, notation)}
                </span>
              </div>
              <div className="stat-pair">
                <span className="stat-label">Nota más aguda</span>
                <span className="stat-value mono">
                  {formatMidiNote(previewCustomRange.maxMidi, notation)}
                </span>
              </div>
              <div className="stat-pair">
                <span className="stat-label">Centro cómodo</span>
                <span className="stat-value mono">
                  {formatMidiNote(previewCustomRange.comfortCenterMidi, notation)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onSaveRange(previewCustomRange);
                  onClose();
                }}
              >
                Guardar mi rango vocal
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void beginMicStep('low')}
              >
                Medir de nuevo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
