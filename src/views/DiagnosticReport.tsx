import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
} from 'lucide-react';
import type { VocalSampleFrame } from '../audio/audioEngine';
import { sharedSynth } from '../audio/pianoSynth';
import { PitchRollCanvas } from '../components/PitchRollCanvas';
import type { NoteVerdictStatus, SessionEvaluation } from '../evaluation/evaluator';
import { STRICTNESS_PROFILES, type StrictnessLevel } from '../evaluation/strictness';
import {
  formatMidiNote,
  formatSignedCents,
  type NotationMode,
} from '../music/notes';
import type { ResolvedExercise, ResolvedNote } from '../music/vocalRange';

interface DiagnosticReportProps {
  resolved: ResolvedExercise;
  frames: VocalSampleFrame[];
  evaluation: SessionEvaluation;
  audioUrl: string | null;
  isDemoTake: boolean;
  strictness: StrictnessLevel;
  notation: NotationMode;
  hasNextExercise: boolean;
  onRetry: () => void;
  onRetrySlow: () => void;
  onNextExercise: () => void;
}

const STATUS_LABELS: Record<NoteVerdictStatus, string> = {
  afinado: 'Afinado',
  cerca: 'Cerca',
  desafinado: 'Desafinado',
  octava: 'Otra octava',
  sin_voz: 'Sin voz',
};

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--tune-good)';
  if (score >= 60) return 'var(--tune-close)';
  return 'var(--tune-off)';
}

export function DiagnosticReport({
  resolved,
  frames,
  evaluation,
  audioUrl,
  isDemoTake,
  strictness,
  notation,
  hasNextExercise,
  onRetry,
  onRetrySlow,
  onNextExercise,
}: DiagnosticReportProps) {
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [isPlayingReference, setIsPlayingReference] = useState(false);
  const [replayPlayheadSec, setReplayPlayheadSec] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAllReplay = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    sharedSynth.stopAll();
    setIsPlayingRecording(false);
    setIsPlayingReference(false);
    setReplayPlayheadSec(null);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      sharedSynth.stopAll();
    };
  }, []);

  const handleToggleRecording = () => {
    if (isPlayingRecording) {
      stopAllReplay();
      return;
    }
    stopAllReplay();
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    setIsPlayingRecording(true);
    void audio.play();

    const tick = () => {
      if (!audioRef.current || audioRef.current.paused || audioRef.current.ended) {
        setIsPlayingRecording(false);
        setReplayPlayheadSec(null);
        return;
      }
      setReplayPlayheadSec(audioRef.current.currentTime);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePlayReference = () => {
    if (isPlayingReference) {
      stopAllReplay();
      return;
    }
    stopAllReplay();
    const startCtx = sharedSynth.currentTime + 0.04;
    sharedSynth.scheduleNotes(resolved.notes, startCtx, 0.27);
    setIsPlayingReference(true);

    const tick = () => {
      const elapsed = sharedSynth.currentTime - startCtx;
      if (elapsed >= resolved.totalDurationSec + 0.15) {
        setIsPlayingReference(false);
        setReplayPlayheadSec(null);
        return;
      }
      setReplayPlayheadSec(Math.max(0, elapsed));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleNotePreview = (note: ResolvedNote) => {
    sharedSynth.playNoteNow(note.midi, Math.min(1.1, Math.max(0.55, note.durationSec)), 0.28);
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - evaluation.overallScore / 100);
  const ringColor = scoreColor(evaluation.overallScore);
  const profile = STRICTNESS_PROFILES[strictness];

  return (
    <div className="report-wrap" id="diagnostic-report">
      {/* Top Verdict Hero */}
      <section className="studio-panel report-hero">
        <div className="score-ring" aria-label={`Puntaje general ${evaluation.overallScore}%`}>
          <svg viewBox="0 0 92 92">
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="#e5eaf0"
              strokeWidth="8"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="score-ring-value">
            <span className="score-ring-num" style={{ color: ringColor }}>
              {evaluation.overallScore}
            </span>
            <span className="score-ring-unit">/ 100</span>
          </div>
        </div>

        <div className="report-headline">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div className="stars-row">
              {[1, 2, 3].map((n) => (
                <Star key={n} size={17} className={evaluation.stars >= n ? 'filled' : ''} />
              ))}
            </div>
            <span
              className={`status-pill ${
                evaluation.passed ? 'status-afinado' : 'status-cerca'
              }`}
            >
              {evaluation.passed ? 'Superado' : 'En progreso'} · {profile.label}
            </span>
            {isDemoTake && (
              <span className="status-pill status-octava">Toma de ejemplo (demo)</span>
            )}
          </div>

          <h2>{evaluation.headline}</h2>
          <p>{evaluation.summary}</p>

          <div className="tech-summary-row mono">
            <span>
              Sesgo medio:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {formatSignedCents(evaluation.meanSignedCents)}
              </strong>
            </span>
            <span>
              Error abs:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                ±{Math.round(evaluation.meanAbsCents)}¢
              </strong>
            </span>
            <span>
              Estabilidad:{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                σ {Math.round(evaluation.avgStabilityStdCents)}¢
              </strong>
            </span>
            {evaluation.avgOnsetOffsetMs !== null && (
              <span>
                Entrada:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {evaluation.avgOnsetOffsetMs >= 0 ? '+' : ''}
                  {evaluation.avgOnsetOffsetMs} ms
                </strong>
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '170px' }}>
          <button
            id="btn-retry-exercise"
            type="button"
            className="btn btn-primary"
            onClick={onRetry}
          >
            <RotateCcw size={15} />
            Reintentar
          </button>
          <button
            id="btn-retry-slow"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetrySlow}
          >
            <Gauge size={14} />
            Repetir lento (0.75×)
          </button>
          {hasNextExercise && (
            <button
              id="btn-next-exercise"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onNextExercise}
            >
              Siguiente ejercicio
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </section>

      {/* 4 Core Dimensions */}
      <section className="metrics-4" aria-label="Desglose por dimensión">
        {[
          { label: 'Afinación', value: evaluation.pitchScore },
          { label: 'Estabilidad', value: evaluation.stabilityScore },
          { label: 'Ritmo y ataque', value: evaluation.timingScore },
          { label: 'Control de aire', value: evaluation.breathScore },
        ].map((metric) => (
          <div key={metric.label} className="metric-tile">
            <div className="metric-tile-top">
              <span className="metric-tile-label">{metric.label}</span>
              <span
                className="metric-tile-score"
                style={{ color: scoreColor(metric.value) }}
              >
                {metric.value}%
              </span>
            </div>
            <div className="metric-bar">
              <div
                className="metric-bar-fill"
                style={{
                  width: `${metric.value}%`,
                  backgroundColor: scoreColor(metric.value),
                }}
              />
            </div>
          </div>
        ))}
      </section>

      {/* Plain-Language Diagnosis: What went right vs What went wrong */}
      <section className="feedback-columns">
        <div className="studio-panel feedback-panel">
          <h3 style={{ color: 'var(--tune-good-text)' }}>
            <CheckCircle2 size={18} />
            Lo que hiciste bien
          </h3>
          {evaluation.strengths.length > 0 ? (
            <ul className="feedback-list">
              {evaluation.strengths.map((item, idx) => (
                <li key={idx} className="feedback-item">
                  <div className="feedback-item-title">{item.title}</div>
                  <div className="feedback-item-detail">{item.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="level-meta">
              Aún no hay suficientes datos de voz en esta toma. Intenta acercarte al micrófono.
            </p>
          )}
        </div>

        <div className="studio-panel feedback-panel">
          <h3 style={{ color: 'var(--tune-close-text)' }}>
            <AlertTriangle size={18} />
            Qué salió mal y cómo corregirlo
          </h3>
          {evaluation.improvements.length > 0 ? (
            <ul className="feedback-list">
              {evaluation.improvements.map((item, idx) => (
                <li key={idx} className="feedback-item">
                  <div className="feedback-item-title">{item.title}</div>
                  <div className="feedback-item-detail">{item.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="feedback-item">
              <div className="feedback-item-title">Sin fallos destacados en este nivel</div>
              <div className="feedback-item-detail">
                ¡Gran control! Puedes subir el nivel de exigencia a{' '}
                <strong>{strictness === 'principiante' ? 'Normal' : 'Estricto'}</strong> arriba o
                avanzar al siguiente ejercicio.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Synced Visual Review + Recording Player */}
      <section className="studio-panel replay-panel">
        <div className="replay-header">
          <div>
            <h3>Tu curva vocal vs. notas objetivo</h3>
            <span className="level-meta">
              Haz clic en cualquier bloque de nota para escuchar la altura exacta de referencia.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {audioUrl && (
              <>
                <audio ref={audioRef} src={audioUrl} preload="auto" />
                <button
                  id="btn-replay-recording"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleToggleRecording}
                >
                  {isPlayingRecording ? <Pause size={14} /> : <Play size={14} />}
                  {isPlayingRecording ? 'Pausar mi voz' : 'Escuchar mi grabación'}
                </button>
              </>
            )}

            <button
              id="btn-replay-reference"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handlePlayReference}
            >
              {isPlayingReference ? <Pause size={14} /> : <Volume2 size={14} />}
              {isPlayingReference ? 'Detener piano' : 'Escuchar piano guía'}
            </button>
          </div>
        </div>

        <div className="pitch-canvas-wrap">
          <PitchRollCanvas
            resolved={resolved}
            frames={frames}
            playheadSec={replayPlayheadSec}
            strictness={strictness}
            notation={notation}
            mode="review"
            onNoteClick={handleNotePreview}
          />
        </div>
      </section>

      {/* Technical Note-by-Note Table */}
      <section className="studio-panel replay-panel">
        <div className="replay-header">
          <div>
            <h3>Desglose técnico nota por nota</h3>
            <span className="level-meta">
              Comparación exacta entre la frecuencia objetivo y tu promedio medido en cada nota.
            </span>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tech-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Nota objetivo</th>
                <th>Hz objetivo</th>
                <th>Tu Hz</th>
                <th>Desviación</th>
                <th>Estabilidad</th>
                <th>Entrada</th>
                <th>Estado</th>
                <th>Oír</th>
              </tr>
            </thead>
            <tbody>
              {evaluation.notes.map((item) => (
                <tr key={item.note.index}>
                  <td className="mono" style={{ color: 'var(--text-muted)' }}>
                    {item.note.index + 1}
                  </td>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    {formatMidiNote(item.note.midi, notation)}
                  </td>
                  <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {item.note.freqHz.toFixed(1)} Hz
                  </td>
                  <td className="mono">
                    {item.medianFreqHz ? `${item.medianFreqHz.toFixed(1)} Hz` : '—'}
                  </td>
                  <td
                    className="mono"
                    style={{
                      fontWeight: 700,
                      color:
                        item.status === 'afinado'
                          ? 'var(--tune-good-text)'
                          : item.status === 'cerca'
                            ? 'var(--tune-close-text)'
                            : item.status === 'octava'
                              ? 'var(--tune-octave-text)'
                              : item.status === 'sin_voz'
                                ? 'var(--text-muted)'
                                : 'var(--tune-off-text)',
                    }}
                  >
                    {item.status === 'sin_voz'
                      ? '—'
                      : item.status === 'octava'
                        ? `${item.octaveShift > 0 ? '+' : ''}${item.octaveShift} oct`
                        : formatSignedCents(item.meanSignedCents)}
                  </td>
                  <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {item.status === 'sin_voz' ? '—' : `σ ${Math.round(item.stabilityStdCents)}¢`}
                  </td>
                  <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                    {item.onsetOffsetMs === null
                      ? '—'
                      : `${item.onsetOffsetMs >= 0 ? '+' : ''}${item.onsetOffsetMs} ms`}
                  </td>
                  <td>
                    <span className={`status-pill status-${item.status}`}>
                      {STATUS_LABELS[item.status]}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px' }}
                      onClick={() => handleNotePreview(item.note)}
                      title={`Escuchar ${formatMidiNote(item.note.midi, notation)}`}
                    >
                      <Volume2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
