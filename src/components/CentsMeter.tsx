import { STRICTNESS_PROFILES, type StrictnessLevel } from '../evaluation/strictness';
import {
  formatMidiNote,
  formatSignedCents,
  type NotationMode,
} from '../music/notes';

interface CentsMeterProps {
  detectedMidi: number | null;
  detectedFreqHz: number | null;
  centsOffset: number | null;
  targetMidi?: number | null;
  strictness: StrictnessLevel;
  notation: NotationMode;
  compact?: boolean;
}

export function CentsMeter({
  detectedMidi,
  detectedFreqHz,
  centsOffset,
  targetMidi,
  strictness,
  notation,
  compact = false,
}: CentsMeterProps) {
  const profile = STRICTNESS_PROFILES[strictness];
  const hasPitch = detectedMidi !== null && detectedFreqHz !== null && centsOffset !== null;

  const clampedCents = hasPitch ? Math.max(-50, Math.min(50, centsOffset)) : 0;
  const needlePercent = 50 + (clampedCents / 50) * 48;
  const goodZoneWidthPct = Math.min(92, (profile.inTuneCents / 50) * 100);

  let toneColor = 'var(--text-muted)';
  let directionText = 'Canta una nota para medir tu afinación';

  if (hasPitch) {
    const absC = Math.abs(centsOffset);
    if (absC <= profile.inTuneCents) {
      toneColor = 'var(--tune-good)';
      directionText = '✓ Afinado en el centro';
    } else if (absC <= profile.closeCents) {
      toneColor = 'var(--tune-close)';
      directionText =
        centsOffset < 0 ? '↑ Ligeramente grave · sube un poco' : '↓ Ligeramente agudo · baja un poco';
    } else {
      toneColor = 'var(--tune-off)';
      directionText =
        centsOffset < 0 ? '↑↑ Demasiado grave · sube el tono' : '↓↓ Demasiado agudo · baja el tono';
    }
  }

  return (
    <div className="studio-panel-recessed cents-meter-card">
      <div className="cents-meter-header">
        <div>
          <span className="stat-label">
            {targetMidi !== undefined && targetMidi !== null
              ? `Objetivo: ${formatMidiNote(targetMidi, notation)}`
              : 'Nota detectada'}
          </span>
          <div
            className="live-note-readout"
            style={{
              color: hasPitch ? toneColor : 'var(--text-muted)',
              fontSize: compact ? '1.3rem' : '1.55rem',
            }}
          >
            {hasPitch ? formatMidiNote(detectedMidi, notation) : '—'}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="mono live-hz-readout">
            {hasPitch ? `${detectedFreqHz.toFixed(1)} Hz` : '0.0 Hz'}
          </div>
          <div
            className="mono"
            style={{
              fontSize: '0.92rem',
              fontWeight: 700,
              color: hasPitch ? toneColor : 'var(--text-muted)',
            }}
          >
            {hasPitch ? formatSignedCents(centsOffset) : '— ¢'}
          </div>
        </div>
      </div>

      <div className="cents-track" aria-label="Medidor de desviación en cents">
        <div
          className="cents-zone-good"
          style={{
            left: `${50 - goodZoneWidthPct / 2}%`,
            width: `${goodZoneWidthPct}%`,
          }}
        />
        <div className="cents-center-tick" />
        {hasPitch && (
          <div
            className="cents-needle"
            style={{
              left: `${needlePercent}%`,
              backgroundColor: toneColor,
            }}
          />
        )}
      </div>

      <div className="cents-scale-labels mono">
        <span>-50¢ Grave</span>
        <span>0¢ (±{profile.inTuneCents}¢)</span>
        <span>+50¢ Agudo</span>
      </div>

      <div className="direction-cue" style={{ color: toneColor }}>
        {directionText}
      </div>
    </div>
  );
}
