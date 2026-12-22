import {
  Check,
  Compass,
  Play,
  SlidersHorizontal,
  Smile,
  Star,
} from 'lucide-react';
import {
  ALL_EXERCISES,
  CURRICULUM_LEVELS,
  type ExerciseDefinition,
} from '../music/curriculum';
import { formatMidiNote, type NotationMode } from '../music/notes';
import { getVocalGuideForExercise } from '../music/vocalGuides';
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
        ? 'Voz Grave'
        : vocalRange.preset === 'aguda'
          ? 'Voz Aguda'
          : 'Voz Media';

  const nextRecommended =
    ALL_EXERCISES.find((ex) => !bestByExercise[ex.id]?.passed) ?? ALL_EXERCISES[0];

  return (
    <div>
      <section className="page-hero">
        <div>
          <h1>Tu ruta para aprender a cantar</h1>
          <p>
            Cada lección te enseña primero <strong>cómo colocar la boca, el aire y el sonido</strong>{' '}
            con guía visual y video, y después evalúa tu voz en tiempo real.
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
            {completedCount === 0 ? 'Empezar Lección 1' : `Continuar: ${nextRecommended.title}`}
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

      <section className="studio-panel range-banner" aria-label="Resumen de tu voz">
        <div className="range-banner-stats">
          <div className="stat-pair">
            <span className="stat-label">Tu rango vocal</span>
            <span className="stat-value mono">
              {formatMidiNote(vocalRange.minMidi, notation)} –{' '}
              {formatMidiNote(vocalRange.maxMidi, notation)}
            </span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Nota central cómoda</span>
            <span className="stat-value mono">
              {formatMidiNote(vocalRange.comfortCenterMidi, notation)}
            </span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Perfil</span>
            <span className="stat-value">{presetLabel}</span>
          </div>

          <div className="stat-pair">
            <span className="stat-label">Progreso</span>
            <span className="stat-value mono" style={{ color: 'var(--accent-text)' }}>
              {completedCount} / {totalExercises} lecciones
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

      <div className="unit-list">
        {CURRICULUM_LEVELS.map((level) => {
          const levelPassed = level.exercises.filter(
            (ex) => bestByExercise[ex.id]?.passed,
          ).length;
          const cleanTitle = level.title.replace(/^Nivel \d+\s*·\s*/, '');

          return (
            <section key={level.id} className="unit-block">
              <div className={`unit-banner unit-banner-${level.id}`}>
                <div>
                  <div className="unit-banner-eyebrow">Unidad {level.id}</div>
                  <h2>{cleanTitle}</h2>
                  <p>{level.summary}</p>
                </div>
                <span className="unit-progress-pill mono">
                  {levelPassed} / {level.exercises.length} completas
                </span>
              </div>

              <div className="lesson-path">
                {level.exercises.map((exercise) => {
                  const best = bestByExercise[exercise.id];
                  const isNext = nextRecommended.id === exercise.id;
                  const isPassed = Boolean(best?.passed);
                  const guide = getVocalGuideForExercise(exercise.id);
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
                      className={`lesson-card ${isNext ? 'is-next' : ''}`}
                      onClick={() => onSelectExercise(exercise)}
                    >
                      <div>
                        <div className="lesson-card-top">
                          <span
                            className={`lesson-step-circle ${
                              isPassed ? 'done' : isNext ? 'next' : ''
                            }`}
                          >
                            {isPassed ? <Check size={17} strokeWidth={3} /> : exercise.order}
                          </span>

                          <div
                            className="stars-row"
                            aria-label={`${best?.bestStars ?? 0} de 3 estrellas`}
                          >
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                size={15}
                                className={(best?.bestStars ?? 0) >= n ? 'filled' : ''}
                              />
                            ))}
                          </div>
                        </div>

                        <h3>{exercise.title}</h3>
                        <p>{exercise.subtitle}</p>

                        <div className="gesture-mini-pill">
                          <Smile size={14} style={{ color: 'var(--sky-text)', flexShrink: 0 }} />
                          <span>{guide.mouthCueShort}</span>
                        </div>
                      </div>

                      <div className="lesson-card-footer">
                        <span className="exercise-span mono">{spanLabel}</span>

                        {best ? (
                          <span
                            className={`status-pill mono ${
                              best.passed ? 'status-afinado' : 'status-cerca'
                            }`}
                          >
                            {best.bestScore}%
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: 900,
                              color: isNext ? 'var(--accent-text)' : 'var(--sky-text)',
                            }}
                          >
                            {isNext ? 'Empezar →' : 'Ver guía →'}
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
