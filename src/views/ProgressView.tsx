import { BarChart3, Trash2 } from 'lucide-react';
import { STRICTNESS_PROFILES } from '../evaluation/strictness';
import { ALL_EXERCISES } from '../music/curriculum';
import { formatSignedCents } from '../music/notes';
import type {
  ExerciseBestRecord,
  SessionHistoryRecord,
} from '../storage/progressStore';

interface ProgressViewProps {
  bestByExercise: Record<string, ExerciseBestRecord>;
  history: SessionHistoryRecord[];
  onResetHistory: () => void;
}

export function ProgressView({
  bestByExercise,
  history,
  onResetHistory,
}: ProgressViewProps) {
  const completedCount = ALL_EXERCISES.filter((ex) => bestByExercise[ex.id]?.passed).length;
  const totalSessions = history.length;

  const avgScore =
    totalSessions > 0
      ? Math.round(history.reduce((acc, s) => acc + s.overallScore, 0) / totalSessions)
      : 0;

  const avgBias =
    totalSessions > 0
      ? Math.round(history.reduce((acc, s) => acc + s.meanSignedCents, 0) / totalSessions)
      : 0;

  const totalMinutes = Math.max(
    0,
    Math.round(history.reduce((acc, s) => acc + s.durationSec, 0) / 60),
  );

  const biasDescription =
    totalSessions === 0
      ? 'Completa tu primera práctica para analizar tu tendencia.'
      : Math.abs(avgBias) <= 10
        ? 'Muy centrado (sin sesgo marcado).'
        : avgBias < 0
          ? 'Ligera tendencia hacia lo grave · enfócate en el apoyo de aire.'
          : 'Ligera tendencia hacia lo agudo · relaja mandíbula y garganta.';

  // Build SVG line chart for last 15 sessions (oldest to newest)
  const chartData = [...history].slice(0, 15).reverse();
  const chartW = 720;
  const chartH = 190;
  const padX = 36;
  const padY = 20;

  const pointsOverall = chartData.map((s, idx) => {
    const x =
      chartData.length === 1
        ? chartW / 2
        : padX + (idx / (chartData.length - 1)) * (chartW - padX * 2);
    const y = padY + ((100 - s.overallScore) / 100) * (chartH - padY * 2);
    return { x, y, s };
  });

  const polylineOverall = pointsOverall.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div>
      <section className="page-hero">
        <div>
          <h1>Mi progreso vocal</h1>
          <p>
            Todo tu historial se guarda localmente en este navegador para seguir tu evolución de
            afinación y estabilidad sesión tras sesión.
          </p>
        </div>

        {totalSessions > 0 && (
          <button
            id="btn-reset-history"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (window.confirm('¿Seguro que quieres borrar el historial de sesiones guardadas?')) {
                onResetHistory();
              }
            }}
          >
            <Trash2 size={14} />
            Reiniciar historial
          </button>
        )}
      </section>

      <section className="progress-summary-grid">
        <div className="studio-panel summary-card">
          <span className="stat-label">Ejercicios superados</span>
          <div className="summary-card-num">
            {completedCount} / {ALL_EXERCISES.length}
          </div>
          <div className="summary-card-sub">En la ruta de 5 niveles</div>
        </div>

        <div className="studio-panel summary-card">
          <span className="stat-label">Sesiones registradas</span>
          <div className="summary-card-num">{totalSessions}</div>
          <div className="summary-card-sub">
            {totalSessions === 0
              ? 'Listo para empezar'
              : totalMinutes > 0
                ? `~${totalMinutes} min practicados`
                : '< 1 min practicado'}
          </div>
        </div>

        <div className="studio-panel summary-card">
          <span className="stat-label">Promedio general</span>
          <div
            className="summary-card-num"
            style={{
              color:
                totalSessions === 0
                  ? 'var(--text-muted)'
                  : avgScore >= 80
                    ? 'var(--tune-good)'
                    : 'var(--accent)',
            }}
          >
            {totalSessions > 0 ? `${avgScore}%` : '—'}
          </div>
          <div className="summary-card-sub">Últimas {Math.min(60, totalSessions)} tomas</div>
        </div>

        <div className="studio-panel summary-card">
          <span className="stat-label">Tendencia de afinación</span>
          <div className="summary-card-num">
            {totalSessions > 0 ? formatSignedCents(avgBias) : '—'}
          </div>
          <div className="summary-card-sub">{biasDescription}</div>
        </div>
      </section>

      <section className="studio-panel chart-panel">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={18} style={{ color: 'var(--accent)' }} />
          Evolución de puntaje (últimas sesiones)
        </h2>

        {chartData.length > 0 ? (
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="Gráfica de evolución de puntaje por sesión"
          >
            {[0, 25, 50, 75, 100].map((val) => {
              const y = padY + ((100 - val) / 100) * (chartH - padY * 2);
              return (
                <g key={val}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="1"
                  />
                  <text
                    x={padX - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#6c778a"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {pointsOverall.length > 1 && (
              <polyline
                fill="none"
                stroke="#f0a830"
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylineOverall}
              />
            )}

            {pointsOverall.map((pt, i) => (
              <g key={pt.s.id}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill={pt.s.passed ? '#26c281' : '#f0a830'}
                  stroke="#0b0e13"
                  strokeWidth="2"
                />
                <title>
                  {`${pt.s.exerciseTitle}: ${pt.s.overallScore}% (${formatSignedCents(
                    pt.s.meanSignedCents,
                  )})`}
                </title>
                <text
                  x={pt.x}
                  y={chartH - 3}
                  textAnchor="middle"
                  fill="#6c778a"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  #{i + 1}
                </text>
              </g>
            ))}
          </svg>
        ) : (
          <p className="level-meta" style={{ margin: '12px 0 4px' }}>
            Aún no hay sesiones registradas. Completa un ejercicio en la Ruta Vocal (o prueba con
            voz demo) para ver tu gráfica de evolución aquí.
          </p>
        )}
      </section>

      <section className="studio-panel replay-panel">
        <h3>Historial reciente</h3>
        {history.length > 0 ? (
          <div className="table-scroll">
            <table className="tech-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Ejercicio</th>
                  <th>Exigencia</th>
                  <th>Puntaje</th>
                  <th>Afinación</th>
                  <th>Estabilidad</th>
                  <th>Sesgo medio</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 20).map((item) => {
                  const dt = new Date(item.timestamp);
                  const dateLabel = dt.toLocaleDateString('es-MX', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <tr key={item.id}>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {dateLabel}
                      </td>
                      <td style={{ fontWeight: 600 }}>{item.exerciseTitle}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {STRICTNESS_PROFILES[item.strictness].shortLabel}
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        <span
                          className={`status-pill ${
                            item.passed ? 'status-afinado' : 'status-cerca'
                          }`}
                        >
                          {item.overallScore}%
                        </span>
                      </td>
                      <td className="mono">{item.pitchScore}%</td>
                      <td className="mono">{item.stabilityScore}%</td>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {formatSignedCents(item.meanSignedCents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="level-meta" style={{ margin: 0 }}>
            Cuando completes tu primer ejercicio aparecerá aquí con todas sus métricas técnicas.
          </p>
        )}
      </section>
    </div>
  );
}
