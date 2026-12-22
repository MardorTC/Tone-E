import {
  CheckCircle2,
  Compass,
  Play,
  SlidersHorizontal,
  Star,
  Volume2,
} from 'lucide-react';
import {
  ALL_EXERCISES,
  CURRICULUM_LEVELS,
  type ExerciseDefinition,
} from '../music/curriculum';
import { formatMidiNote, type NotationMode } from '../music/notes';
import { transposeExerciseToRange, type VocalRange } from '../music/vocalRange';
import type { ExerciseBestRecord } from '../storage/progressStore';

interface PracticePathViewProps {
  vocalRange: VocalRange;
  notation: NotationMode;
  bestByExercise: Record<string, ExerciseBestRecord>;
  onSelectExercise: (exercise: ExerciseDefinition) => void;
  onOpenCalibration: () => void;
  onOpenTuner: () => void;
}

export function PracticePathView({
  vocalRange,
  notation,
  bestByExercise,
  onSelectExercise,
  onOpenCalibration,
  onOpenTuner,
}: PracticePathViewProps) {
  const completedCount = ALL_EXERCISES.filter((ex) => bestByExercise[ex.id]?.passed).length;
  const totalExercises = ALL_EXERCISES.length;

  const presetLabel =
    vocalRange.preset === 'personalizado'
      ? 'Calibrado con tu voz'
      : vocalRange.preset === 'grave'
        ? 'Perfil Voz Grave'
        : vocalRange.preset === 'aguda'
          ? 'Perfil Voz Aguda'
          : 'Perfil Voz Media';

  const nextRecommended =
    ALL_EXERCISES.find((ex) => !bestByExercise[ex.id]?.passed) ?? ALL_EXERCISES[0];

  return (
    <div>
      <section className="page-hero">
        <div>
          <h1>Ruta de entrenamiento vocal</h1>
          <p>
            Aprende a afinar desde cero en 5 niveles progresivos. Cada ejercicio se adapta
            automáticamente a tu rango vocal cómodo y evalúa afinación, estabilidad, ritmo y aire.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            id="btn-start-next-exercise"
            type="button"
            className="btn btn-primary"
            onClick={() => onSelectExercise(nextRecommended)}
          >
            <Play size={16} />
            {completedCount === 0 ? 'Empezar Nivel 1' : `Continuar: ${nextRecommended.title}`}
          </button>
          <button
            id="btn-quick-tuner"
            type="button"
            className="btn btn-secondary"
            onClick={onOpenTuner}
          >
            <Compass size={16} />
            Afinador libre
          </button>
        </div>
      </section>

      <section className="studio-panel range-banner" aria-label="Resumen de rango vocal">
        <div className="range-banner-stats">
          <div className="stat-pair">
            <span className="stat-label">Tu rango vocal</span>
            <span className="stat-value mono">
              {formatMidiNote(vocalRange.minMidi, notation)} —{' '}
              {formatMidiNote(vocalRange.maxMidi, notation)}
            </span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Centro cómodo</span>
            <span className="stat-value mono">
              {formatMidiNote(vocalRange.comfortCenterMidi, notation)}
            </span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Estado</span>
            <span className="stat-value" style={{ fontSize: '0.9rem' }}>
              {presetLabel}
            </span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Avance en ruta</span>
            <span className="stat-value mono">
              {completedCount} / {totalExercises} superados
            </span>
          </div>
        </div>

        <button
          id="btn-open-calibration"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenCalibration}
        >
          <SlidersHorizontal size={15} />
          {vocalRange.calibrated ? 'Recalibrar voz' : 'Calibrar mi rango'}
        </button>
      </section>

      <div className="coach-tip-bar" style={{ marginBottom: '26px' }}>
        <Volume2 size={17} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} />
        <div>
          <strong>Antes de cantar:</strong> mantén los hombros sueltos, respira tranquilo expandiendo
          el abdomen y usa volumen cómodo (como al hablar claro). Si activas el piano guía mientras
          cantas, usa audífonos para que el micrófono capte solo tu voz.
        </div>
      </div>

      <div className="level-list">
        {CURRICULUM_LEVELS.map((level) => {
          const levelPassed = level.exercises.filter(
            (ex) => bestByExercise[ex.id]?.passed,
          ).length;

          return (
            <section key={level.id} className="level-section">
              <div className="level-header">
                <div>
                  <h2>{level.title}</h2>
                  <div className="level-meta">{level.summary}</div>
                </div>
                <span className="mono level-meta">
                  {levelPassed}/{level.exercises.length} completados
                </span>
              </div>

              <div className="exercise-grid">
                {level.exercises.map((exercise) => {
                  const best = bestByExercise[exercise.id];
                  const preview = transposeExerciseToRange(exercise, vocalRange, 1);
                  const spanLabel =
                    preview.minMidi === preview.maxMidi
                      ? formatMidiNote(preview.minMidi, notation)
                      : `${formatMidiNote(preview.minMidi, notation)} – ${formatMidiNote(
                          preview.maxMidi,
                          notation,
                        )}`;

                  return (
                    <button
                      key={exercise.id}
                      id={`exercise-card-${exercise.id}`}
                      type="button"
                      className="exercise-card"
                      onClick={() => onSelectExercise(exercise)}
                    >
                      <div>
                        <div className="exercise-card-top">
                          <span className="exercise-tag">{exercise.focusTag}</span>
                          <div className="stars-row" aria-label={`${best?.bestStars ?? 0} de 3 estrellas`}>
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                size={14}
                                className={(best?.bestStars ?? 0) >= n ? 'filled' : ''}
                              />
                            ))}
                          </div>
                        </div>

                        <h3>{exercise.title}</h3>
                        <p>{exercise.subtitle}</p>
                      </div>

                      <div className="exercise-card-footer">
                        <span className="exercise-span mono">{spanLabel}</span>

                        {best ? (
                          <span
                            className={`status-pill mono ${
                              best.passed ? 'status-afinado' : 'status-cerca'
                            }`}
                          >
                            {best.passed && <CheckCircle2 size={12} />}
                            {best.bestScore}%
                          </span>
                        ) : (
                          <span
                            className="mono"
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: 'var(--accent)',
                            }}
                          >
                            Practicar →
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
