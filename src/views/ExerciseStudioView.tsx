import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Headphones,
  Info,
  Mic,
  Music,
  Play,
  Smile,
  Sparkles,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  generateDemoVocalFrame,
  sharedAudioInput,
  type VocalSampleFrame,
} from '../audio/audioEngine';
import { sharedSynth } from '../audio/pianoSynth';
import { PitchSmoother } from '../audio/pitchDetector';
import { vocalSynth } from '../audio/vocalSynth';
import { CentsMeter } from '../components/CentsMeter';
import { PitchRollCanvas } from '../components/PitchRollCanvas';
import { VocalGestureGuide } from '../components/VocalGestureGuide';
import { evaluateSession, type SessionEvaluation } from '../evaluation/evaluator';
import type { StrictnessLevel } from '../evaluation/strictness';
import type { ExerciseDefinition } from '../music/curriculum';
import { centsBetween, nearestMidiNote, type NotationMode } from '../music/notes';
import { getVocalGuideForExercise } from '../music/vocalGuides';
import { transposeExerciseToRange, type VocalRange } from '../music/vocalRange';
import type { UserPreferences } from '../storage/progressStore';
import { DiagnosticReport } from './DiagnosticReport';

type BoothPhase = 'ready' | 'listening' | 'count_in' | 'singing' | 'review';
type LessonTab = 'guide' | 'practice';

interface ExerciseStudioViewProps {
  exercise: ExerciseDefinition;
  vocalRange: VocalRange;
  preferences: UserPreferences;
  hasNextExercise: boolean;
  hasPriorAttempts: boolean;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onCompleteSession: (evaluation: SessionEvaluation, durationSec: number) => void;
  onBackToPath: () => void;
  onNextExercise: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25] as const;

export function ExerciseStudioView({
  exercise,
  vocalRange,
  preferences,
  hasNextExercise,
  hasPriorAttempts,
  onUpdatePreferences,
  onCompleteSession,
  onBackToPath,
  onNextExercise,
}: ExerciseStudioViewProps) {
  // First-time learners start on the gesture/sound/video guide tab; returning learners can jump straight in or switch tabs anytime.
  const [lessonTab, setLessonTab] = useState<LessonTab>(hasPriorAttempts ? 'practice' : 'guide');
  const [phase, setPhase] = useState<BoothPhase>('ready');
  const [playheadSec, setPlayheadSec] = useState<number | null>(null);
  const [countInBeat, setCountInBeat] = useState<number>(1);
  const [capturedFrames, setCapturedFrames] = useState<VocalSampleFrame[]>([]);
  const [liveMidi, setLiveMidi] = useState<number | null>(null);
  const [liveFreqHz, setLiveFreqHz] = useState<number | null>(null);
  const [liveCents, setLiveCents] = useState<number | null>(null);
  const [liveTargetMidi, setLiveTargetMidi] = useState<number | null>(null);
  const [liveVolumePct, setLiveVolumePct] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [isDemoTake, setIsDemoTake] = useState<boolean>(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);

  const guide = useMemo(() => getVocalGuideForExercise(exercise.id), [exercise.id]);

  const resolved = useMemo(
    () => transposeExerciseToRange(exercise, vocalRange, preferences.tempoScale),
    [exercise, vocalRange, preferences.tempoScale],
  );

  const rafRef = useRef<number | null>(null);
  const framesRef = useRef<VocalSampleFrame[]>([]);
  const smootherRef = useRef(new PitchSmoother(4));
  const runIdRef = useRef(0);
  const recordingUrlRef = useRef<string | null>(null);

  const clearAudioUrl = useCallback(() => {
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
    }
    setRecordingUrl(null);
  }, []);

  const stopSession = useCallback((returnToReady = true) => {
    runIdRef.current++;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    sharedSynth.stopAll();
    vocalSynth.stopAll();
    void sharedAudioInput.stopRecording();
    smootherRef.current.reset();
    setPlayheadSec(null);
    setLiveMidi(null);
    setLiveFreqHz(null);
    setLiveCents(null);
    setLiveTargetMidi(null);
    setLiveVolumePct(0);
    if (returnToReady) {
      setPhase('ready');
    }
  }, []);

  const evaluation: SessionEvaluation | null = useMemo(() => {
    if (phase !== 'review' || capturedFrames.length === 0) return null;
    return evaluateSession(
      resolved,
      capturedFrames,
      preferences.strictness,
      preferences.notation,
    );
  }, [phase, capturedFrames, resolved, preferences.strictness, preferences.notation]);

  // Cleanup on unmount
  useEffect(() => {
    const runRef = runIdRef;
    const urlRef = recordingUrlRef;
    return () => {
      runRef.current++;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      sharedSynth.stopAll();
      vocalSynth.stopAll();
      void sharedAudioInput.stopRecording();
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
      }
    };
  }, []);

  const startSingPhase = useCallback(
    (activeRunId: number, useDemoVoice: boolean) => {
      if (runIdRef.current !== activeRunId) return;

      const ctxStart = sharedSynth.currentTime + 0.04;
      const totalBeats = Math.ceil(resolved.totalDurationSec / resolved.beatDurationSec);

      if (preferences.guidePianoDuringSing || useDemoVoice) {
        sharedSynth.scheduleNotes(resolved.notes, ctxStart, useDemoVoice ? 0.14 : 0.16);
      }
      if (preferences.metronomeDuringSing) {
        sharedSynth.scheduleMetronome(ctxStart, resolved.beatDurationSec, totalBeats, 0.14);
      }

      framesRef.current = [];
      setCapturedFrames([]);
      smootherRef.current.reset();
      setPhase('singing');

      if (!useDemoVoice) {
        sharedAudioInput.startRecording();
      }

      const endSec = resolved.totalDurationSec + 0.25;

      const loop = () => {
        if (runIdRef.current !== activeRunId) return;
        const elapsed = sharedSynth.currentTime - ctxStart;

        if (elapsed >= endSec) {
          sharedSynth.stopAll();
          const finalFrames = [...framesRef.current];
          setCapturedFrames(finalFrames);
          setPlayheadSec(null);

          const finish = async () => {
            const url = useDemoVoice ? null : await sharedAudioInput.stopRecording();
            if (runIdRef.current !== activeRunId) {
              if (url) URL.revokeObjectURL(url);
              return;
            }
            if (url) {
              recordingUrlRef.current = url;
              setRecordingUrl(url);
            }
            const result = evaluateSession(
              resolved,
              finalFrames,
              preferences.strictness,
              preferences.notation,
            );
            setPhase('review');
            onCompleteSession(result, resolved.totalDurationSec);
          };
          void finish();
          return;
        }

        if (elapsed >= 0) {
          setPlayheadSec(elapsed);

          const sample: VocalSampleFrame = useDemoVoice
            ? generateDemoVocalFrame(resolved, elapsed)
            : (() => {
                const det = sharedAudioInput.samplePitch(preferences.noiseGateDb);
                return {
                  timeSec: elapsed,
                  frequencyHz: det.frequencyHz,
                  confidence: det.confidence,
                  rms: det.rms,
                  db: det.db,
                  isVoiced: det.isVoiced,
                };
              })();

          framesRef.current.push(sample);
          if (framesRef.current.length % 2 === 0) {
            setCapturedFrames([...framesRef.current]);
          }

          const volPct = Math.max(0, Math.min(100, ((sample.db + 60) / 50) * 100));
          setLiveVolumePct(volPct);

          const activeNote = resolved.notes.find(
            (n) => elapsed >= n.startTimeSec && elapsed <= n.endTimeSec,
          );
          setLiveTargetMidi(activeNote ? activeNote.midi : null);

          const smoothedFreq = smootherRef.current.push(sample.frequencyHz);
          if (smoothedFreq) {
            const nearest = nearestMidiNote(smoothedFreq);
            setLiveFreqHz(smoothedFreq);
            setLiveMidi(nearest.midi);
            if (activeNote) {
              setLiveCents(centsBetween(smoothedFreq, activeNote.freqHz));
            } else {
              setLiveCents(nearest.cents);
            }
          } else {
            setLiveFreqHz(null);
            setLiveMidi(null);
            setLiveCents(null);
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    },
    [
      resolved,
      preferences.guidePianoDuringSing,
      preferences.metronomeDuringSing,
      preferences.noiseGateDb,
      preferences.strictness,
      preferences.notation,
      onCompleteSession,
    ],
  );

  const startCountIn = useCallback(
    (activeRunId: number, useDemoVoice: boolean) => {
      if (runIdRef.current !== activeRunId) return;

      const beats = exercise.countInBeats;
      const beatDur = resolved.beatDurationSec;
      const startCtx = sharedSynth.currentTime + 0.05;

      sharedSynth.scheduleMetronome(startCtx, beatDur, beats, 0.24);
      setPhase('count_in');
      setPlayheadSec(0);
      setCountInBeat(1);

      const loop = () => {
        if (runIdRef.current !== activeRunId) return;
        const elapsed = sharedSynth.currentTime - startCtx;
        const totalCountIn = beats * beatDur;

        if (elapsed >= totalCountIn) {
          startSingPhase(activeRunId, useDemoVoice);
          return;
        }

        if (elapsed >= 0) {
          const currentBeat = Math.min(beats, Math.floor(elapsed / beatDur) + 1);
          setCountInBeat(currentBeat);
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    },
    [exercise.countInBeats, resolved.beatDurationSec, startSingPhase],
  );

  const handleStartExercise = async (useDemoVoice = false, skipListen = false) => {
    stopSession(false);
    clearAudioUrl();
    setCapturedFrames([]);
    setMicError(null);
    setIsDemoTake(useDemoVoice);
    setLessonTab('practice');

    if (!useDemoVoice) {
      const ok = await sharedAudioInput.ensureMicrophone();
      if (!ok) {
        setMicError(sharedAudioInput.getErrorMessage());
        setPhase('ready');
        return;
      }
    }

    const activeRunId = ++runIdRef.current;

    if (skipListen) {
      startCountIn(activeRunId, useDemoVoice);
      return;
    }

    const startCtx = sharedSynth.currentTime + 0.06;
    sharedSynth.scheduleNotes(resolved.notes, startCtx, 0.29);
    setPhase('listening');
    setPlayheadSec(0);

    const listenEnd = resolved.totalDurationSec + 0.35;
    const loop = () => {
      if (runIdRef.current !== activeRunId) return;
      const elapsed = sharedSynth.currentTime - startCtx;
      if (elapsed >= listenEnd) {
        startCountIn(activeRunId, useDemoVoice);
        return;
      }
      setPlayheadSec(Math.max(0, elapsed));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const handlePreviewPianoOnly = () => {
    stopSession(false);
    const activeRunId = ++runIdRef.current;
    const startCtx = sharedSynth.currentTime + 0.05;
    sharedSynth.scheduleNotes(resolved.notes, startCtx, 0.29);
    setPhase('listening');
    setPlayheadSec(0);

    const listenEnd = resolved.totalDurationSec + 0.2;
    const loop = () => {
      if (runIdRef.current !== activeRunId) return;
      const elapsed = sharedSynth.currentTime - startCtx;
      if (elapsed >= listenEnd) {
        setPhase('ready');
        setPlayheadSec(null);
        return;
      }
      setPlayheadSec(Math.max(0, elapsed));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const handlePreviewVocalOnly = () => {
    stopSession(false);
    const activeRunId = ++runIdRef.current;
    const startCtx = sharedSynth.currentTime + 0.05;
    vocalSynth.playExerciseExample(resolved.notes, guide.vowelAudio);
    setPhase('listening');
    setPlayheadSec(0);

    const listenEnd = resolved.totalDurationSec + 0.25;
    const loop = () => {
      if (runIdRef.current !== activeRunId) return;
      const elapsed = sharedSynth.currentTime - startCtx;
      if (elapsed >= listenEnd) {
        setPhase('ready');
        setPlayheadSec(null);
        return;
      }
      setPlayheadSec(Math.max(0, elapsed));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const isRunning = phase === 'listening' || phase === 'count_in' || phase === 'singing';

  const stepClass = (target: BoothPhase) => {
    const order: BoothPhase[] = ['listening', 'count_in', 'singing', 'review'];
    const currentIdx = order.indexOf(phase);
    const targetIdx = order.indexOf(target);
    if (phase === target) return 'phase-step active';
    if (currentIdx > targetIdx) return 'phase-step completed';
    return 'phase-step';
  };

  const handleRetrySlow = () => {
    onUpdatePreferences({ tempoScale: 0.75 });
    setPhase('ready');
    setCapturedFrames([]);
    clearAudioUrl();
  };

  return (
    <div>
      <div className="studio-topbar">
        <div className="studio-title-group">
          <button
            id="btn-back-to-path"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              stopSession(true);
              onBackToPath();
            }}
          >
            <ArrowLeft size={15} />
            Ruta
          </button>
          <div>
            <h1>{exercise.title}</h1>
            <p>{exercise.subtitle}</p>
          </div>
        </div>

        <div className="transport-options">
          <div className="segmented" role="group" aria-label="Velocidad del ejercicio">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                className={`segmented-btn mono ${preferences.tempoScale === spd ? 'active' : ''}`}
                disabled={isRunning}
                onClick={() => onUpdatePreferences({ tempoScale: spd })}
              >
                {spd}×
              </button>
            ))}
          </div>

          <span className="mono level-meta">{resolved.bpmEffective} BPM</span>
        </div>
      </div>

      {/* 2-Tab Lesson Switcher: 1. Technique & Video Guide  |  2. Mic Practice & Evaluation */}
      <div className="lesson-mode-tabs" role="tablist" aria-label="Pasos de la lección">
        <button
          id="tab-lesson-guide"
          type="button"
          role="tab"
          aria-selected={lessonTab === 'guide'}
          className={`lesson-mode-tab ${lessonTab === 'guide' ? 'active' : ''}`}
          disabled={isRunning}
          onClick={() => setLessonTab('guide')}
        >
          <BookOpen size={17} />
          1. Gesticulación, sonido y video
        </button>

        <button
          id="tab-lesson-practice"
          type="button"
          role="tab"
          aria-selected={lessonTab === 'practice'}
          className={`lesson-mode-tab ${lessonTab === 'practice' ? 'active' : ''}`}
          onClick={() => {
            vocalSynth.stopAll();
            sharedSynth.stopAll();
            setLessonTab('practice');
          }}
        >
          <Mic size={17} />
          2. Practicar y evaluar mi voz
        </button>
      </div>

      {lessonTab === 'guide' ? (
        <VocalGestureGuide
          guide={guide}
          resolved={resolved}
          onGoToPractice={() => setLessonTab('practice')}
        />
      ) : (
        <>
          {/* 4-Step Phase Strip */}
          <div className="phase-strip" aria-label="Fases del ejercicio">
            <div className={stepClass('listening')}>
              <span className="phase-num">1</span>
              Escucha el piano
            </div>
            <div className={stepClass('count_in')}>
              <span className="phase-num">2</span>
              Cuenta 1-2-3-4
            </div>
            <div className={stepClass('singing')}>
              <span className="phase-num">3</span>
              ¡Tu turno de cantar!
            </div>
            <div className={stepClass('review')}>
              <span className="phase-num">4</span>
              Diagnóstico
            </div>
          </div>

          {micError && (
            <div className="error-banner" style={{ marginBottom: '14px' }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <div>
                <strong>Problema con el micrófono:</strong> {micError} Puedes usar{' '}
                <strong>Probar con voz demo</strong> para explorar la evaluación mientras tanto.
              </div>
            </div>
          )}

          {phase === 'review' && evaluation ? (
            <DiagnosticReport
              resolved={resolved}
              frames={capturedFrames}
              evaluation={evaluation}
              audioUrl={recordingUrl}
              isDemoTake={isDemoTake}
              strictness={preferences.strictness}
              notation={preferences.notation}
              hasNextExercise={hasNextExercise}
              onRetry={() => void handleStartExercise(isDemoTake, false)}
              onRetrySlow={handleRetrySlow}
              onNextExercise={onNextExercise}
            />
          ) : (
            <section className="studio-panel booth-stage">
              {/* Compact Gesture Reminder */}
              <div className="gesture-reminder-strip">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Smile size={18} />
                  Recuerda tu postura: {guide.mouthCueShort} (canta "{guide.syllableLabel}")
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={isRunning}
                  onClick={() => setLessonTab('guide')}
                >
                  Ver gesticulación y video
                </button>
              </div>

              <div className="pitch-canvas-wrap">
                <PitchRollCanvas
                  resolved={resolved}
                  frames={capturedFrames}
                  playheadSec={playheadSec}
                  strictness={preferences.strictness}
                  notation={preferences.notation}
                  mode="live"
                  onNoteClick={(note) => {
                    if (!isRunning) {
                      sharedSynth.playNoteNow(note.midi, 0.85, 0.28);
                    }
                  }}
                />

                {phase === 'listening' && (
                  <div className="phase-overlay-banner" style={{ color: 'var(--sky-text)' }}>
                    <Volume2 size={15} />
                    Escucha la frase de referencia...
                  </div>
                )}

                {phase === 'singing' && (
                  <div className="phase-overlay-banner" style={{ color: 'var(--tune-good-text)' }}>
                    <Mic size={15} />
                    {isDemoTake ? 'Simulando voz demo...' : 'Grabando tu voz...'}
                  </div>
                )}

                {phase === 'count_in' && (
                  <div className="countdown-overlay">
                    <div style={{ textAlign: 'center' }}>
                      <div className="countdown-number">{countInBeat}</div>
                      <div className="countdown-sub">
                        Respira tranquilo · prepara "{guide.syllableLabel}"
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Telemetry */}
              <div className="telemetry-row">
                <CentsMeter
                  detectedMidi={liveMidi}
                  detectedFreqHz={liveFreqHz}
                  centsOffset={liveCents}
                  targetMidi={liveTargetMidi}
                  strictness={preferences.strictness as StrictnessLevel}
                  notation={preferences.notation as NotationMode}
                  compact
                />

                <div className="studio-panel-recessed volume-card">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '6px',
                      }}
                    >
                      <span className="stat-label">Nivel de voz / aire</span>
                      <span
                        className="mono"
                        style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}
                      >
                        {Math.round(liveVolumePct)}%
                      </span>
                    </div>
                    <div className="volume-bar-track">
                      <div
                        className="volume-bar-fill"
                        style={{ width: `${liveVolumePct}%` }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.45,
                      fontWeight: 600,
                    }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>Enfócate en:</strong>{' '}
                    {guide.doExample.detail}
                  </div>
                </div>
              </div>

              {preferences.guidePianoDuringSing && (
                <div className="warning-banner">
                  <Headphones size={16} style={{ flexShrink: 0 }} />
                  <span>
                    Tienes activado el <strong>piano guía durante el canto</strong>. Usa audífonos
                    para que el micrófono capte únicamente tu voz.
                  </span>
                </div>
              )}

              {/* Transport Bar */}
              <div className="transport-bar">
                <div className="transport-actions">
                  {!isRunning ? (
                    <>
                      <button
                        id="btn-start-exercise"
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void handleStartExercise(false, false)}
                      >
                        <Mic size={16} />
                        Iniciar (Escucha y repite)
                      </button>

                      <button
                        id="btn-preview-vocal"
                        type="button"
                        className="btn btn-sky btn-sm"
                        onClick={handlePreviewVocalOnly}
                      >
                        <Volume2 size={15} />
                        Oír voz "{guide.syllableLabel}"
                      </button>

                      <button
                        id="btn-preview-piano"
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handlePreviewPianoOnly}
                      >
                        <Play size={14} />
                        Solo piano
                      </button>

                      <button
                        id="btn-demo-voice"
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void handleStartExercise(true, true)}
                        title="Ejecuta una toma simulada para ver cómo funciona la gráfica y el diagnóstico sin micrófono"
                      >
                        <Sparkles size={14} />
                        Probar con voz demo
                      </button>
                    </>
                  ) : (
                    <button
                      id="btn-stop-exercise"
                      type="button"
                      className="btn btn-danger"
                      onClick={() => stopSession(true)}
                    >
                      <Square size={15} />
                      Detener
                    </button>
                  )}
                </div>

                <div className="transport-options">
                  <button
                    id="toggle-guide-piano"
                    type="button"
                    className={`toggle-chip ${preferences.guidePianoDuringSing ? 'active' : ''}`}
                    disabled={isRunning}
                    onClick={() =>
                      onUpdatePreferences({
                        guidePianoDuringSing: !preferences.guidePianoDuringSing,
                      })
                    }
                  >
                    <Music size={14} />
                    Piano guía al cantar
                  </button>

                  <button
                    id="toggle-metronome"
                    type="button"
                    className={`toggle-chip ${preferences.metronomeDuringSing ? 'active' : ''}`}
                    disabled={isRunning}
                    onClick={() =>
                      onUpdatePreferences({
                        metronomeDuringSing: !preferences.metronomeDuringSing,
                      })
                    }
                  >
                    <Timer size={14} />
                    Metrónomo
                  </button>
                </div>
              </div>

              <div className="coach-tip-bar">
                <Info
                  size={16}
                  style={{ color: 'var(--sky-text)', flexShrink: 0, marginTop: '2px' }}
                />
                <span>
                  Haz clic sobre cualquier bloque azul de la gráfica para escuchar esa nota en el
                  piano antes de cantar.
                </span>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
