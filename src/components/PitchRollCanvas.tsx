import { useEffect, useRef } from 'react';
import type { VocalSampleFrame } from '../audio/audioEngine';
import { STRICTNESS_PROFILES, type StrictnessLevel } from '../evaluation/strictness';
import {
  analyzeOctaveRelation,
  centsBetween,
  formatMidiNote,
  freqToMidiFloat,
  type NotationMode,
} from '../music/notes';
import type { ResolvedExercise, ResolvedNote } from '../music/vocalRange';

interface PitchRollCanvasProps {
  resolved: ResolvedExercise;
  frames: VocalSampleFrame[];
  playheadSec: number | null;
  strictness: StrictnessLevel;
  notation: NotationMode;
  mode: 'live' | 'review';
  onNoteClick?: (note: ResolvedNote) => void;
}

const COLORS = {
  bg: '#0e1219',
  laneAlt: 'rgba(255, 255, 255, 0.018)',
  laneLine: 'rgba(255, 255, 255, 0.055)',
  beatLine: 'rgba(255, 255, 255, 0.045)',
  axisBg: '#0b0e14',
  axisText: '#8c97aa',
  targetFill: 'rgba(240, 168, 48, 0.17)',
  targetStroke: 'rgba(240, 168, 48, 0.62)',
  targetBand: 'rgba(38, 194, 129, 0.14)',
  targetText: '#f6d594',
  good: '#26c281',
  close: '#f0a830',
  off: '#ea5455',
  octave: '#56b4e9',
  playhead: '#f0a830',
};

export function PitchRollCanvas({
  resolved,
  frames,
  playheadSec,
  strictness,
  notation,
  mode,
  onNoteClick,
}: PitchRollCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const noteRectsRef = useRef<Array<{ note: ResolvedNote; x: number; y: number; w: number; h: number }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    if (width <= 0 || height <= 0) return;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dimensions
    const axisWidth = notation === 'both' ? 88 : 54;
    const padRight = 18;
    const padTop = 16;
    const padBottom = 22;
    const plotWidth = Math.max(40, width - axisWidth - padRight);
    const plotHeight = Math.max(40, height - padTop - padBottom);

    // MIDI vertical bounds: add 3 semitones cushion above & below target notes.
    const minMidiPlot = resolved.minMidi - 3.5;
    const maxMidiPlot = resolved.maxMidi + 3.5;
    const midiSpan = Math.max(7, maxMidiPlot - minMidiPlot);

    const midiToY = (midiFloat: number) =>
      padTop + ((maxMidiPlot - midiFloat) / midiSpan) * plotHeight;

    const totalSec = Math.max(resolved.totalDurationSec + 0.35, 1.5);
    const timeToX = (sec: number) => axisWidth + (sec / totalSec) * plotWidth;

    const profile = STRICTNESS_PROFILES[strictness];

    // Background
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    // Semitone lanes
    const lowestInt = Math.ceil(minMidiPlot);
    const highestInt = Math.floor(maxMidiPlot);
    const semitonePx = plotHeight / midiSpan;

    for (let m = lowestInt; m <= highestInt; m++) {
      const yCenter = midiToY(m);
      const yTop = yCenter - semitonePx / 2;
      if (m % 2 === 0) {
        ctx.fillStyle = COLORS.laneAlt;
        ctx.fillRect(axisWidth, yTop, plotWidth, semitonePx);
      }
      ctx.strokeStyle = COLORS.laneLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(axisWidth, yCenter);
      ctx.lineTo(width - padRight, yCenter);
      ctx.stroke();
    }

    // Beat lines
    const totalBeats = Math.ceil(totalSec / resolved.beatDurationSec);
    ctx.strokeStyle = COLORS.beatLine;
    ctx.lineWidth = 1;
    for (let b = 0; b <= totalBeats; b++) {
      const x = timeToX(b * resolved.beatDurationSec);
      if (x > width - padRight) break;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, height - padBottom);
      ctx.stroke();
    }

    // Target note blocks + green tolerance corridor
    const rects: Array<{ note: ResolvedNote; x: number; y: number; w: number; h: number }> = [];
    const toleranceSemitones = profile.inTuneCents / 100;

    for (const note of resolved.notes) {
      const x = timeToX(note.startTimeSec);
      const xEnd = timeToX(note.endTimeSec);
      const w = Math.max(8, xEnd - x);
      const yCenter = midiToY(note.midi);
      const bandHalfPx = Math.max(6, toleranceSemitones * semitonePx);
      const blockHalfPx = Math.max(11, Math.min(18, semitonePx * 0.42));

      // In-tune tolerance corridor
      ctx.fillStyle = COLORS.targetBand;
      ctx.fillRect(x, yCenter - bandHalfPx, w, bandHalfPx * 2);

      // Note bar
      ctx.fillStyle = COLORS.targetFill;
      ctx.strokeStyle = COLORS.targetStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x, yCenter - blockHalfPx, w, blockHalfPx * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Exact center target line
      ctx.strokeStyle = 'rgba(240, 168, 48, 0.78)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 4, yCenter);
      ctx.lineTo(x + w - 4, yCenter);
      ctx.stroke();

      // Note label inside bar
      const label = formatMidiNote(note.midi, notation);
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = COLORS.targetText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (w >= 46) {
        ctx.fillText(label, x + 7, yCenter);
      }

      rects.push({ note, x, y: yCenter - blockHalfPx, w, h: blockHalfPx * 2 });
    }
    noteRectsRef.current = rects;

    // Helper to pick color for a voiced frame based on active target note
    const getFrameColor = (frame: VocalSampleFrame): string => {
      if (!frame.frequencyHz) return COLORS.off;
      const target = resolved.notes.find(
        (n) => frame.timeSec >= n.startTimeSec - 0.1 && frame.timeSec <= n.endTimeSec + 0.1,
      );
      if (!target) return '#9aa5b6';
      const cents = Math.abs(centsBetween(frame.frequencyHz, target.freqHz));
      if (cents <= profile.inTuneCents) return COLORS.good;
      const oct = analyzeOctaveRelation(frame.frequencyHz, target.midi, profile.inTuneCents + 10);
      if (oct.isOctaveError) return COLORS.octave;
      if (cents <= profile.closeCents) return COLORS.close;
      return COLORS.off;
    };

    // Draw vocal pitch curve segment by segment
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let prevPoint: { x: number; y: number; timeSec: number; midi: number } | null = null;

    for (const frame of frames) {
      if (!frame.isVoiced || frame.frequencyHz === null) {
        prevPoint = null;
        continue;
      }
      const midiFloat = freqToMidiFloat(frame.frequencyHz);
      const clampedMidi = Math.max(minMidiPlot + 0.2, Math.min(maxMidiPlot - 0.2, midiFloat));
      const x = timeToX(frame.timeSec);
      const y = midiToY(clampedMidi);
      const color = getFrameColor(frame);

      if (
        prevPoint &&
        frame.timeSec - prevPoint.timeSec < 0.14 &&
        Math.abs(midiFloat - prevPoint.midi) < 5
      ) {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(prevPoint.x, prevPoint.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      prevPoint = { x, y, timeSec: frame.timeSec, midi: midiFloat };
    }

    // Playhead cursor
    if (playheadSec !== null && playheadSec >= 0 && playheadSec <= totalSec) {
      const px = timeToX(playheadSec);
      ctx.strokeStyle = COLORS.playhead;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, padTop - 4);
      ctx.lineTo(px, height - padBottom + 4);
      ctx.stroke();

      ctx.fillStyle = COLORS.playhead;
      ctx.beginPath();
      ctx.arc(px, padTop - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left pitch ruler overlay
    ctx.fillStyle = COLORS.axisBg;
    ctx.fillRect(0, 0, axisWidth - 1, height);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(axisWidth, 0);
    ctx.lineTo(axisWidth, height);
    ctx.stroke();

    // Label target note rows and every 2nd semitone clearly
    const targetMidis = new Set(resolved.notes.map((n) => n.midi));
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let m = lowestInt; m <= highestInt; m++) {
      const isTarget = targetMidis.has(m);
      if (!isTarget && semitonePx < 19 && m % 2 !== 0) continue;
      const y = midiToY(m);
      ctx.font = isTarget
        ? '700 11px "JetBrains Mono", monospace'
        : '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = isTarget ? '#eef2f7' : COLORS.axisText;
      ctx.fillText(formatMidiNote(m, notation), axisWidth - 8, y);
    }

    // Bottom time markers
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.axisText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const stepSec = totalSec > 10 ? 2 : 1;
    for (let s = 0; s <= Math.floor(totalSec); s += stepSec) {
      const x = timeToX(s);
      if (x < axisWidth + 14 || x > width - padRight - 10) continue;
      ctx.fillText(`${s}s`, x, height - padBottom + 6);
    }
  }, [resolved, frames, playheadSec, strictness, notation, mode]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onNoteClick || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const hit = noteRectsRef.current.find(
      (item) => x >= item.x && x <= item.x + item.w && y >= item.y - 6 && y <= item.y + item.h + 6,
    );
    if (hit) {
      onNoteClick(hit.note);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="pitch-canvas"
      style={{ cursor: onNoteClick ? 'pointer' : 'default' }}
      onClick={handleClick}
      aria-label="Gráfica de afinación vocal en tiempo real"
    />
  );
}
