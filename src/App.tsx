import { useEffect, useRef, useState } from 'react';
import { BarChart3, BookOpen, Compass, SlidersHorizontal } from 'lucide-react';
import type { SessionEvaluation } from './evaluation/evaluator';
import {
  STRICTNESS_ORDER,
  STRICTNESS_PROFILES,
  type StrictnessLevel,
} from './evaluation/strictness';
import {
  getExerciseById,
  getNextExercise,
  type ExerciseDefinition,
} from './music/curriculum';
import { formatMidiNote, type NotationMode } from './music/notes';
import type { VocalRange } from './music/vocalRange';
import {
  loadAppState,
  recordCompletedSession,
  saveAppState,
  type PersistedAppState,
  type UserPreferences,
} from './storage/progressStore';
import { CalibrationModal } from './views/CalibrationModal';
import { ExerciseStudioView } from './views/ExerciseStudioView';
import { FreeTunerView } from './views/FreeTunerView';
import { PracticePathView } from './views/PracticePathView';
import { ProgressView } from './views/ProgressView';

type ActiveTab = 'path' | 'tuner' | 'progress';

export function App() {
  const [appState, setAppState] = useState<PersistedAppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('path');
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [showCalibration, setShowCalibration] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const settingsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    if (!showSettings) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSettings(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showSettings]);

  const activeExercise: ExerciseDefinition | undefined = activeExerciseId
    ? getExerciseById(activeExerciseId)
    : undefined;

  const nextExercise = activeExerciseId ? getNextExercise(activeExerciseId) : undefined;

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setAppState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const handleSaveRange = (range: VocalRange) => {
    setAppState((prev) => ({ ...prev, vocalRange: range }));
  };

  const handleCompleteSession = (evaluation: SessionEvaluation, durationSec: number) => {
    const ex = getExerciseById(evaluation.exerciseId);
    setAppState((prev) =>
      recordCompletedSession(prev, evaluation, ex?.title ?? evaluation.exerciseId, durationSec),
    );
  };

  const handleResetHistory = () => {
    setAppState((prev) => ({
      ...prev,
      bestByExercise: {},
      history: [],
    }));
  };

  const { preferences, vocalRange } = appState;

  return (
    <div className="app-shell">
      <header className="studio-header">
        <div className="studio-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              setActiveExerciseId(null);
              setActiveTab('path');
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 16V8M9 19V5M14 15V9M19 17V7"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>
              <span className="brand-name">Tone-E</span>
              <span className="brand-sub">Aprende a cantar</span>
            </span>
          </button>

          <nav className="main-nav" aria-label="Navegación principal">
            <button
              id="nav-path"
              type="button"
              className={`nav-tab ${activeTab === 'path' ? 'active' : ''}`}
              onClick={() => {
                setActiveExerciseId(null);
                setActiveTab('path');
              }}
            >
              <BookOpen size={16} />
              Aprender
            </button>
            <button
              id="nav-tuner"
              type="button"
              className={`nav-tab ${activeTab === 'tuner' ? 'active' : ''}`}
              onClick={() => {
                setActiveExerciseId(null);
                setActiveTab('tuner');
              }}
            >
              <Compass size={16} />
              Afinador
            </button>
            <button
              id="nav-progress"
              type="button"
              className={`nav-tab ${activeTab === 'progress' ? 'active' : ''}`}
              onClick={() => {
                setActiveExerciseId(null);
                setActiveTab('progress');
              }}
            >
              <BarChart3 size={16} />
              Progreso
            </button>
          </nav>

          <div className="header-controls" ref={settingsRef}>
            <button
              id="header-range-btn"
              type="button"
              className="range-chip mono"
              onClick={() => setShowCalibration(true)}
              title="Calibrar o cambiar tu rango vocal"
            >
              <span
                className={`range-chip-dot ${vocalRange.calibrated ? '' : 'uncalibrated'}`}
              />
              {formatMidiNote(vocalRange.minMidi, preferences.notation)} –{' '}
              {formatMidiNote(vocalRange.maxMidi, preferences.notation)}
            </button>

            <button
              id="header-settings-btn"
              type="button"
              className="range-chip"
              aria-expanded={showSettings}
              onClick={() => setShowSettings((open) => !open)}
              title="Cambiar notación musical y nivel de exigencia"
            >
              <SlidersHorizontal size={15} />
              Ajustes
            </button>

            {showSettings && (
              <div className="settings-popover" id="settings-popover" role="dialog" aria-label="Ajustes de práctica">
                <div>
                  <div className="stat-label" style={{ marginBottom: '6px' }}>
                    Notación musical
                  </div>
                  <div className="segmented" style={{ width: '100%' }} role="group" aria-label="Formato de notación musical">
                    {(
                      [
                        { id: 'both', label: 'Do · C' },
                        { id: 'latin', label: 'Do Re Mi' },
                        { id: 'anglo', label: 'C D E' },
                      ] as Array<{ id: NotationMode; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        id={`notation-${item.id}`}
                        type="button"
                        style={{ flex: 1 }}
                        aria-pressed={preferences.notation === item.id}
                        className={`segmented-btn ${preferences.notation === item.id ? 'active' : ''}`}
                        onClick={() => updatePreferences({ notation: item.id })}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="stat-label" style={{ marginBottom: '6px' }}>
                    Exigencia de evaluación
                  </div>
                  <div className="segmented" style={{ width: '100%' }} role="group" aria-label="Nivel de exigencia">
                    {STRICTNESS_ORDER.map((lvl: StrictnessLevel) => (
                      <button
                        key={lvl}
                        id={`strictness-${lvl}`}
                        type="button"
                        style={{ flex: 1 }}
                        aria-pressed={preferences.strictness === lvl}
                        className={`segmented-btn ${preferences.strictness === lvl ? 'active' : ''}`}
                        onClick={() => updatePreferences({ strictness: lvl })}
                      >
                        {STRICTNESS_PROFILES[lvl].shortLabel}
                      </button>
                    ))}
                  </div>
                  <p className="level-meta" style={{ margin: '6px 0 0', fontSize: '0.78rem' }}>
                    {STRICTNESS_PROFILES[preferences.strictness].description}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {activeExercise ? (
          <ExerciseStudioView
            key={activeExercise.id}
            exercise={activeExercise}
            vocalRange={vocalRange}
            preferences={preferences}
            hasNextExercise={Boolean(nextExercise)}
            hasPriorAttempts={Boolean(appState.bestByExercise[activeExercise.id]?.attempts)}
            onUpdatePreferences={updatePreferences}
            onCompleteSession={handleCompleteSession}
            onBackToPath={() => setActiveExerciseId(null)}
            onNextExercise={() => {
              if (nextExercise) setActiveExerciseId(nextExercise.id);
            }}
          />
        ) : activeTab === 'path' ? (
          <PracticePathView
            vocalRange={vocalRange}
            notation={preferences.notation}
            bestByExercise={appState.bestByExercise}
            onSelectExercise={(ex) => setActiveExerciseId(ex.id)}
            onOpenCalibration={() => setShowCalibration(true)}
            onOpenTuner={() => setActiveTab('tuner')}
          />
        ) : activeTab === 'tuner' ? (
          <FreeTunerView
            vocalRange={vocalRange}
            strictness={preferences.strictness}
            notation={preferences.notation}
            noiseGateDb={preferences.noiseGateDb}
            onChangeNoiseGate={(db) => updatePreferences({ noiseGateDb: db })}
          />
        ) : (
          <ProgressView
            bestByExercise={appState.bestByExercise}
            history={appState.history}
            onResetHistory={handleResetHistory}
          />
        )}
      </main>

      {showCalibration && (
        <CalibrationModal
          currentRange={vocalRange}
          notation={preferences.notation}
          noiseGateDb={preferences.noiseGateDb}
          onSaveRange={handleSaveRange}
          onClose={() => setShowCalibration(false)}
        />
      )}
    </div>
  );
}

export default App;
