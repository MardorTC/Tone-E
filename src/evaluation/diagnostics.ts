import { formatMidiNote, formatSignedCents, type NotationMode } from '../music/notes';
import type { ResolvedExercise } from '../music/vocalRange';
import type { NoteEvaluation } from './evaluator';
import { STRICTNESS_PROFILES, type StrictnessLevel } from './strictness';

export interface DiagnosticItem {
  category: 'afinacion' | 'estabilidad' | 'ritmo' | 'aire' | 'octava';
  title: string;
  detail: string;
}

export interface DiagnosticBundle {
  headline: string;
  summary: string;
  strengths: DiagnosticItem[];
  improvements: DiagnosticItem[];
}

interface BuildDiagnosticsInput {
  resolved: ResolvedExercise;
  notes: NoteEvaluation[];
  overallScore: number;
  pitchScore: number;
  stabilityScore: number;
  timingScore: number;
  breathScore: number;
  meanSignedCents: number;
  avgStabilityStdCents: number;
  avgOnsetOffsetMs: number | null;
  strictness: StrictnessLevel;
  notation: NotationMode;
}

export function buildDiagnostics(input: BuildDiagnosticsInput): DiagnosticBundle {
  const {
    resolved,
    notes,
    overallScore,
    stabilityScore,
    timingScore,
    breathScore,
    meanSignedCents,
    avgStabilityStdCents,
    avgOnsetOffsetMs,
    strictness,
    notation,
  } = input;

  const profile = STRICTNESS_PROFILES[strictness];
  const strengths: DiagnosticItem[] = [];
  const improvements: DiagnosticItem[] = [];

  const voiced = notes.filter((n) => n.status !== 'sin_voz');
  const silent = notes.filter((n) => n.status === 'sin_voz');
  const octaveErrors = notes.filter((n) => n.status === 'octava');
  const inTune = notes.filter((n) => n.status === 'afinado');

  // --- STRENGTHS (Qué hiciste bien) ---
  if (inTune.length > 0) {
    const bestNote = [...inTune].sort((a, b) => a.meanAbsCents - b.meanAbsCents)[0];
    const bestLabel = formatMidiNote(bestNote.note.midi, notation);
    if (inTune.length === notes.length) {
      strengths.push({
        category: 'afinacion',
        title: 'Todas las notas dentro de afinación',
        detail: `Acertaste ${inTune.length}/${notes.length} notas dentro de ±${profile.inTuneCents}¢. Tu mejor nota fue ${bestLabel} (${formatSignedCents(bestNote.meanSignedCents)}).`,
      });
    } else {
      strengths.push({
        category: 'afinacion',
        title: `Buena afinación en ${bestLabel}`,
        detail: `Lograste ${inTune.length} de ${notes.length} notas afinadas; destacaste especialmente en ${bestLabel} con solo ${Math.round(bestNote.meanAbsCents)}¢ de error promedio.`,
      });
    }
  }

  if (voiced.length > 0 && stabilityScore >= 80) {
    strengths.push({
      category: 'estabilidad',
      title: 'Voz firme y sin temblor',
      detail: `Tu estabilidad promedio fue excelente (variación σ = ${Math.round(avgStabilityStdCents)}¢), señal de buen control muscular al sostener la nota.`,
    });
  }

  if (voiced.length > 0 && timingScore >= 82) {
    const timingHint =
      avgOnsetOffsetMs !== null
        ? ` (desfase medio de ${avgOnsetOffsetMs >= 0 ? '+' : ''}${avgOnsetOffsetMs} ms)`
        : '';
    strengths.push({
      category: 'ritmo',
      title: 'Buen sentido del pulso y duración',
      detail: `Entraste a tiempo y sostuviste bien la duración de las notas${timingHint}.`,
    });
  }

  if (voiced.length > 0 && breathScore >= 82 && strengths.length < 3) {
    strengths.push({
      category: 'aire',
      title: 'Flujo de aire parejo',
      detail: 'Mantuviste un volumen constante durante el sostén sin quedarte sin aire al final.',
    });
  }

  if (strengths.length === 0 && voiced.length > 0) {
    strengths.push({
      category: 'ritmo',
      title: 'Completaste el intento con voz clara',
      detail: `El detector captó claramente ${voiced.length} de ${notes.length} notas. Ya tienes una referencia visual exacta para ajustar en el siguiente intento.`,
    });
  }

  // --- IMPROVEMENTS (Qué salió mal y cómo corregirlo) ---
  if (silent.length > 0) {
    const labels = silent
      .slice(0, 3)
      .map((n) => formatMidiNote(n.note.midi, notation))
      .join(', ');
    improvements.push({
      category: 'aire',
      title:
        silent.length === notes.length
          ? 'No se detectó tu voz durante el ejercicio'
          : `Faltó señal en ${silent.length} ${silent.length === 1 ? 'nota' : 'notas'} (${labels})`,
      detail:
        silent.length === notes.length
          ? 'Acerca un poco más el micrófono, canta con volumen cómodo o revisa la sensibilidad en el Afinador Libre.'
          : 'Asegúrate de cantar con volumen estable o revisa si entraste muy tarde en esas notas.',
    });
  }

  if (octaveErrors.length > 0) {
    const firstOct = octaveErrors[0];
    const dir = firstOct.octaveShift < 0 ? 'más grave' : 'más aguda';
    const noteLabel = formatMidiNote(firstOct.note.midi, notation);
    improvements.push({
      category: 'octava',
      title: `Nota correcta, pero 1 octava ${dir}`,
      detail: `En ${noteLabel}${octaveErrors.length > 1 ? ` (y ${octaveErrors.length - 1} más)` : ''} afinaste el nombre de nota correcto pero desplazado de octava. Escucha de nuevo el piano guía o recalibra tu rango vocal si te resultó incómodo.`,
    });
  }

  // Pitch bias (flat vs sharp) on non-octave voiced notes.
  const nonOctaveVoiced = voiced.filter((n) => n.status !== 'octava');
  const offPitchNotes = nonOctaveVoiced.filter((n) => n.status !== 'afinado');

  if (offPitchNotes.length > 0) {
    const worst = [...offPitchNotes].sort((a, b) => b.meanAbsCents - a.meanAbsCents)[0];
    const worstLabel = formatMidiNote(worst.note.midi, notation);
    const isHighNote =
      worst.note.midi === resolved.maxMidi && resolved.maxMidi > resolved.minMidi;

    if (meanSignedCents <= -Math.max(15, profile.inTuneCents * 0.55)) {
      improvements.push({
        category: 'afinacion',
        title: isHighNote
          ? `Te quedaste ligeramente grave en la nota alta (${worstLabel})`
          : `Tendencia general hacia lo grave (${formatSignedCents(meanSignedCents)})`,
        detail: isHighNote
          ? `En ${worstLabel} quedaste a ${formatSignedCents(worst.meanSignedCents)}. Antes de subir, toma una respiración profunda y apoya el aire desde el abdomen sin tensar el cuello.`
          : `Tu promedio quedó por debajo del tono objetivo (mayor desvío en ${worstLabel}: ${formatSignedCents(worst.meanSignedCents)}). Piensa la nota ligeramente más brillante y activa el apoyo de aire.`,
      });
    } else if (meanSignedCents >= Math.max(15, profile.inTuneCents * 0.55)) {
      improvements.push({
        category: 'afinacion',
        title: `Tendencia general hacia lo agudo (${formatSignedCents(meanSignedCents)})`,
        detail: `Empujaste el tono un poco arriba del objetivo (mayor desvío en ${worstLabel}: ${formatSignedCents(worst.meanSignedCents)}). Relaja la mandíbula y evita apretar la garganta al emitir la nota.`,
      });
    } else {
      const dirText = worst.meanSignedCents < 0 ? 'grave (baja)' : 'aguda (alta)';
      improvements.push({
        category: 'afinacion',
        title: `Ajusta la afinación en ${worstLabel}`,
        detail: `Esa nota quedó ${dirText} por ${formatSignedCents(worst.meanSignedCents)}. Prueba repetir a velocidad 0.75× y escucha la referencia del piano justo antes de cantarla.`,
      });
    }
  }

  const scoopedNotes = nonOctaveVoiced.filter((n) => n.hasScoop);
  if (scoopedNotes.length > 0) {
    const scoopLabel = formatMidiNote(scoopedNotes[0].note.midi, notation);
    improvements.push({
      category: 'ritmo',
      title: `Entrada deslizada ("scoop") en ${scoopLabel}`,
      detail:
        'Comenzaste por debajo de la nota y subiste poco a poco hasta afinarla. Escucha la altura mentalmente un instante antes de abrir la boca para atacar directo en el centro.',
    });
  }

  if (voiced.length > 0 && stabilityScore < 76) {
    const shakiest = [...voiced].sort(
      (a, b) => b.stabilityStdCents - a.stabilityStdCents,
    )[0];
    improvements.push({
      category: 'estabilidad',
      title: `Afinación inestable al sostener (${formatMidiNote(shakiest.note.midi, notation)})`,
      detail: `La afinación osciló bastante (σ = ${Math.round(shakiest.stabilityStdCents)}¢). Mantén una exhalación lenta y continua como si soplaras suavemente una vela sin apagarla.`,
    });
  }

  const breathFadeNotes = voiced.filter((n) => n.hasBreathFade);
  if (breathFadeNotes.length > 0 || (voiced.length > 0 && breathScore < 74)) {
    improvements.push({
      category: 'aire',
      title: 'Pérdida de aire hacia el final de las notas',
      detail:
        'El volumen cayó al final del sostén. Toma aire tranquilo antes de empezar y dosifica la salida de aire para llegar firme hasta el último tiempo.',
    });
  }

  if (
    voiced.length > 0 &&
    timingScore < 75 &&
    avgOnsetOffsetMs !== null &&
    Math.abs(avgOnsetOffsetMs) > profile.onsetGraceMs * 0.75
  ) {
    const timingDir = avgOnsetOffsetMs > 0 ? 'tarde' : 'antes de tiempo';
    improvements.push({
      category: 'ritmo',
      title: `Entradas ligeramente ${timingDir} (${avgOnsetOffsetMs >= 0 ? '+' : ''}${avgOnsetOffsetMs} ms)`,
      detail:
        'Activa el metrónomo o practica a 0.75× siguiendo la barra vertical del piano roll para coordinar tus entradas con el pulso.',
    });
  }

  // Headline & short summary
  let headline: string;
  let summary: string;
  if (voiced.length === 0) {
    headline = 'No captamos señal de voz';
    summary = 'Verifica tu micrófono o canta un poco más cerca y vuelve a intentarlo.';
  } else if (overallScore >= 88) {
    headline = '¡Excelente control vocal!';
    summary = `Superaste el ejercicio en nivel ${profile.label} con afinación precisa y buen dominio.`;
  } else if (overallScore >= profile.passScore) {
    headline = '¡Buen trabajo! Ejercicio superado';
    summary =
      'Vas por muy buen camino. Revisa los puntos de mejora abajo para pulirlo aún más o pasa al siguiente.';
  } else if (overallScore >= 52) {
    headline = 'Buen avance: ajusta un par de detalles';
    summary =
      'Ya estás cerca del objetivo. Escucha tu grabación sobre la gráfica y repite a 0.75× si lo necesitas.';
  } else {
    headline = 'Vamos paso a paso';
    summary =
      'Es normal al empezar: escucha primero el piano guía, activa el acompañamiento suave y enfócate en una nota a la vez.';
  }

  return {
    headline,
    summary,
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 4),
  };
}
