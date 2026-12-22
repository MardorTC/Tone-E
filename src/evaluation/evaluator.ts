import type { VocalSampleFrame } from '../audio/audioEngine';
import { analyzeOctaveRelation, centsBetween, type NotationMode } from '../music/notes';
import type { ResolvedExercise, ResolvedNote } from '../music/vocalRange';
import { STRICTNESS_PROFILES, type StrictnessLevel } from './strictness';
import { buildDiagnostics, type DiagnosticItem } from './diagnostics';

export type NoteVerdictStatus = 'afinado' | 'cerca' | 'desafinado' | 'octava' | 'sin_voz';

export interface NoteEvaluation {
  note: ResolvedNote;
  status: NoteVerdictStatus;
  voicedFrameCount: number;
  coverageRatio: number;
  medianFreqHz: number | null;
  meanSignedCents: number;
  meanAbsCents: number;
  inTuneRatio: number;
  stabilityStdCents: number;
  onsetOffsetMs: number | null;
  octaveShift: number;
  hasScoop: boolean;
  hasBreathFade: boolean;
  breathDropDb: number;
  pitchScore: number;
  stabilityScore: number;
  timingScore: number;
  breathScore: number;
  overallNoteScore: number;
}

export interface SessionEvaluation {
  exerciseId: string;
  strictness: StrictnessLevel;
  overallScore: number;
  pitchScore: number;
  stabilityScore: number;
  timingScore: number;
  breathScore: number;
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
  meanSignedCents: number;
  meanAbsCents: number;
  avgStabilityStdCents: number;
  avgOnsetOffsetMs: number | null;
  voicedNotesCount: number;
  inTuneNotesCount: number;
  octaveErrorNotesCount: number;
  headline: string;
  summary: string;
  strengths: DiagnosticItem[];
  improvements: DiagnosticItem[];
  notes: NoteEvaluation[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[], avg?: number): number {
  if (values.length < 2) return 0;
  const m = avg ?? mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - m) * (v - m), 0) / values.length;
  return Math.sqrt(variance);
}

function evaluateSingleNote(
  note: ResolvedNote,
  frames: VocalSampleFrame[],
  strictness: StrictnessLevel,
): NoteEvaluation {
  const profile = STRICTNESS_PROFILES[strictness];
  const windowFrames = frames.filter(
    (f) => f.timeSec >= note.startTimeSec && f.timeSec <= note.endTimeSec,
  );
  const voicedInWindow = windowFrames.filter((f) => f.isVoiced && f.frequencyHz !== null);

  // Also inspect slightly before the target start to measure early onset accurately.
  const searchOnsetStart = Math.max(0, note.startTimeSec - 0.18);
  const onsetCandidate = frames.find(
    (f) =>
      f.timeSec >= searchOnsetStart &&
      f.timeSec <= note.endTimeSec &&
      f.isVoiced &&
      f.frequencyHz !== null,
  );

  const coverageRatio =
    windowFrames.length > 0 ? voicedInWindow.length / windowFrames.length : 0;

  if (voicedInWindow.length < 3 || coverageRatio < 0.14) {
    return {
      note,
      status: 'sin_voz',
      voicedFrameCount: voicedInWindow.length,
      coverageRatio,
      medianFreqHz: null,
      meanSignedCents: 0,
      meanAbsCents: 0,
      inTuneRatio: 0,
      stabilityStdCents: 0,
      onsetOffsetMs: null,
      octaveShift: 0,
      hasScoop: false,
      hasBreathFade: false,
      breathDropDb: 0,
      pitchScore: 0,
      stabilityScore: 0,
      timingScore: 0,
      breathScore: 0,
      overallNoteScore: 0,
    };
  }

  // Exclude short initial onset grace and final release tail when measuring sustained pitch.
  const graceSec = Math.min(profile.onsetGraceMs / 1000, note.durationSec * 0.28);
  const releaseTrimSec = Math.min(0.08, note.durationSec * 0.1);
  const sustainStart = note.startTimeSec + graceSec;
  const sustainEnd = note.endTimeSec - releaseTrimSec;

  const sustainFrames = voicedInWindow.filter(
    (f) => f.timeSec >= sustainStart && f.timeSec <= sustainEnd,
  );
  const analysisFrames = sustainFrames.length >= 3 ? sustainFrames : voicedInWindow;

  const freqs = analysisFrames.map((f) => f.frequencyHz as number);
  const medianFreqHz = median(freqs);
  const signedCentsList = freqs.map((f) => centsBetween(f, note.freqHz));
  const absCentsList = signedCentsList.map((c) => Math.abs(c));

  const meanSignedCents = mean(signedCentsList);
  const meanAbsCents = mean(absCentsList);
  const stabilityStdCents = stdDev(signedCentsList, meanSignedCents);
  const inTuneFrames = absCentsList.filter((c) => c <= profile.inTuneCents).length;
  const inTuneRatio = inTuneFrames / absCentsList.length;

  // Detect octave mismatch (right pitch class in a different octave).
  const octaveRel = analyzeOctaveRelation(
    medianFreqHz,
    note.midi,
    Math.max(38, profile.inTuneCents + 10),
  );
  const isOctaveError = octaveRel.isOctaveError;
  const octaveShift = isOctaveError ? octaveRel.octaveShift : 0;

  // Pitch score: blends time-in-tune ratio with smooth error decay.
  let pitchScore: number;
  if (isOctaveError) {
    // Give partial credit for matching the pitch class, while signaling the octave error clearly.
    const pcAccuracy = clamp(
      100 - (Math.abs(octaveRel.pitchClassCents) / (profile.closeCents * 1.4)) * 45,
      35,
      62,
    );
    pitchScore = Math.round(pcAccuracy);
  } else {
    const errorRatio = meanAbsCents / profile.closeCents;
    const smoothErrorScore = clamp(100 * (1 - 0.55 * errorRatio), 0, 100);
    const ratioScore = inTuneRatio * 100;
    pitchScore = Math.round(clamp(ratioScore * 0.58 + smoothErrorScore * 0.42, 0, 100));
  }

  // Stability score: penalizes pitch wobble beyond gentle natural vibrato (~10-14¢).
  const excessWobble = Math.max(0, stabilityStdCents - 9);
  const stabilityScore = Math.round(clamp(100 - excessWobble * 2.4, 15, 100));

  // Onset & timing score.
  const firstVoicedInNote = voicedInWindow[0];
  const effectiveOnsetSec =
    onsetCandidate && onsetCandidate.timeSec < note.startTimeSec
      ? onsetCandidate.timeSec
      : firstVoicedInNote.timeSec;
  const onsetOffsetMs = Math.round((effectiveOnsetSec - note.startTimeSec) * 1000);
  const onsetAbsMs = Math.abs(onsetOffsetMs);
  const onsetPenalty = Math.max(0, onsetAbsMs - profile.onsetGraceMs * 0.65) * 0.12;
  const coverageScore = clamp((coverageRatio / 0.78) * 100, 0, 100);
  const timingScore = Math.round(
    clamp(coverageScore * 0.65 + (100 - onsetPenalty) * 0.35, 10, 100),
  );

  // Detect scooping (entering notably flat in the first 220ms and sliding up).
  const attackFrames = voicedInWindow.filter(
    (f) => f.timeSec <= note.startTimeSec + Math.min(0.24, note.durationSec * 0.25),
  );
  const attackMeanCents =
    attackFrames.length >= 2
      ? mean(attackFrames.map((f) => centsBetween(f.frequencyHz as number, note.freqHz)))
      : meanSignedCents;
  const hasScoop =
    !isOctaveError &&
    attackFrames.length >= 2 &&
    meanSignedCents - attackMeanCents >= 34 &&
    attackMeanCents <= -profile.inTuneCents;

  // Breath / volume consistency score.
  const dbValues = analysisFrames.map((f) => f.db);
  const dbStd = stdDev(dbValues);
  const midCount = Math.max(1, Math.floor(dbValues.length * 0.5));
  const tailStart = Math.max(1, Math.floor(dbValues.length * 0.72));
  const bodyMeanDb = mean(dbValues.slice(0, midCount));
  const tailMeanDb = mean(dbValues.slice(tailStart));
  const breathDropDb = Math.max(0, bodyMeanDb - tailMeanDb);
  const hasBreathFade = note.durationSec >= 1.15 && breathDropDb >= 5.5;

  const breathPenalty = Math.max(0, dbStd - 2.2) * 8 + (hasBreathFade ? (breathDropDb - 4) * 4 : 0);
  const breathScore = Math.round(clamp(100 - breathPenalty, 20, 100));

  // Verdict classification.
  let status: NoteVerdictStatus;
  if (isOctaveError) {
    status = 'octava';
  } else if (Math.abs(meanSignedCents) <= profile.inTuneCents && inTuneRatio >= 0.55) {
    status = 'afinado';
  } else if (Math.abs(meanSignedCents) <= profile.closeCents || inTuneRatio >= 0.32) {
    status = 'cerca';
  } else {
    status = 'desafinado';
  }

  const overallNoteScore = Math.round(
    pitchScore * 0.52 + stabilityScore * 0.2 + timingScore * 0.15 + breathScore * 0.13,
  );

  return {
    note,
    status,
    voicedFrameCount: voicedInWindow.length,
    coverageRatio,
    medianFreqHz,
    meanSignedCents,
    meanAbsCents,
    inTuneRatio,
    stabilityStdCents,
    onsetOffsetMs,
    octaveShift,
    hasScoop,
    hasBreathFade,
    breathDropDb,
    pitchScore,
    stabilityScore,
    timingScore,
    breathScore,
    overallNoteScore,
  };
}

export function evaluateSession(
  resolved: ResolvedExercise,
  frames: VocalSampleFrame[],
  strictness: StrictnessLevel,
  notation: NotationMode,
): SessionEvaluation {
  const profile = STRICTNESS_PROFILES[strictness];
  const noteResults = resolved.notes.map((note) =>
    evaluateSingleNote(note, frames, strictness),
  );

  const totalWeight = noteResults.reduce((acc, r) => acc + r.note.durationSec, 0) || 1;
  const weightedAvg = (getter: (r: NoteEvaluation) => number) =>
    Math.round(
      noteResults.reduce((acc, r) => acc + getter(r) * r.note.durationSec, 0) / totalWeight,
    );

  const pitchScore = weightedAvg((r) => r.pitchScore);
  const stabilityScore = weightedAvg((r) => r.stabilityScore);
  const timingScore = weightedAvg((r) => r.timingScore);
  const breathScore = weightedAvg((r) => r.breathScore);
  const overallScore = Math.round(
    pitchScore * 0.5 + stabilityScore * 0.2 + timingScore * 0.15 + breathScore * 0.15,
  );

  const voicedNotes = noteResults.filter((r) => r.status !== 'sin_voz');
  const nonOctaveVoiced = voicedNotes.filter((r) => r.status !== 'octava');

  const meanSignedCents =
    nonOctaveVoiced.length > 0
      ? mean(nonOctaveVoiced.map((r) => r.meanSignedCents))
      : voicedNotes.length > 0
        ? mean(voicedNotes.map((r) => r.meanSignedCents))
        : 0;

  const meanAbsCents =
    nonOctaveVoiced.length > 0
      ? mean(nonOctaveVoiced.map((r) => r.meanAbsCents))
      : voicedNotes.length > 0
        ? mean(voicedNotes.map((r) => r.meanAbsCents))
        : 0;

  const avgStabilityStdCents =
    voicedNotes.length > 0 ? mean(voicedNotes.map((r) => r.stabilityStdCents)) : 0;

  const onsetValues = voicedNotes
    .map((r) => r.onsetOffsetMs)
    .filter((v): v is number => v !== null);
  const avgOnsetOffsetMs = onsetValues.length > 0 ? Math.round(mean(onsetValues)) : null;

  const inTuneNotesCount = noteResults.filter((r) => r.status === 'afinado').length;
  const octaveErrorNotesCount = noteResults.filter((r) => r.status === 'octava').length;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (overallScore >= 88) stars = 3;
  else if (overallScore >= 74) stars = 2;
  else if (overallScore >= 58) stars = 1;

  const passed = overallScore >= profile.passScore;

  const diagnostics = buildDiagnostics({
    resolved,
    notes: noteResults,
    overallScore,
    pitchScore,
    stabilityScore,
    timingScore,
    breathScore,
    meanSignedCents,
    avgStabilityStdCents,
    avgOnsetOffsetMs,
    strictness,
    notation,
  });

  return {
    exerciseId: resolved.exercise.id,
    strictness,
    overallScore,
    pitchScore,
    stabilityScore,
    timingScore,
    breathScore,
    stars,
    passed,
    meanSignedCents,
    meanAbsCents,
    avgStabilityStdCents,
    avgOnsetOffsetMs,
    voicedNotesCount: voicedNotes.length,
    inTuneNotesCount,
    octaveErrorNotesCount,
    headline: diagnostics.headline,
    summary: diagnostics.summary,
    strengths: diagnostics.strengths,
    improvements: diagnostics.improvements,
    notes: noteResults,
  };
}
