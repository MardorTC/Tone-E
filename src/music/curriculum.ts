export interface RelativeNote {
  semitoneOffset: number;
  beatStart: number;
  beatDuration: number;
  lyric?: string;
}

export interface ExerciseDefinition {
  id: string;
  levelId: number;
  order: number;
  title: string;
  subtitle: string;
  focusTag: string;
  tip: string;
  bpm: number;
  countInBeats: number;
  notes: RelativeNote[];
}

export interface CurriculumLevel {
  id: number;
  title: string;
  summary: string;
  techniqueFocus: string;
  exercises: ExerciseDefinition[];
}

export const CURRICULUM_LEVELS: CurriculumLevel[] = [
  {
    id: 1,
    title: 'Nivel 1 · Primer Tono y Sostén',
    summary: 'Encuentra tu centro vocal, iguala una nota del piano y mantén el aire parejo sin tensar la garganta.',
    techniqueFocus: 'Afinación directa, postura relajada y control de aire constante.',
    exercises: [
      {
        id: 'n1-first-note',
        levelId: 1,
        order: 1,
        title: 'Tu primera nota afinada',
        subtitle: 'Sostén una nota cómoda en el centro de tu voz durante 4 tiempos.',
        focusTag: 'Afinación base',
        tip: 'Escucha el piano, toma aire suave por la nariz y canta con una vocal abierta como "Aaa" o "Mmm".',
        bpm: 72,
        countInBeats: 4,
        notes: [{ semitoneOffset: 0, beatStart: 0, beatDuration: 4, lyric: 'Aaa' }],
      },
      {
        id: 'n1-double-sustain',
        levelId: 1,
        order: 2,
        title: 'Respiración y ataque limpio',
        subtitle: 'Dos notas largas con una pausa breve para respirar y volver a entrar exacto.',
        focusTag: 'Ataque y aire',
        tip: 'Aprovecha la pausa de 1 tiempo para relajar los hombros y entrar justo al inicio de la segunda nota sin deslizar desde abajo.',
        bpm: 72,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 3.5, lyric: 'Mmm' },
          { semitoneOffset: 0, beatStart: 4.5, beatDuration: 3.5, lyric: 'Aaa' },
        ],
      },
      {
        id: 'n1-neighbor-step',
        levelId: 1,
        order: 3,
        title: 'Dos notas vecinas',
        subtitle: 'Sube un paso suave (1 tono) y regresa con calma a tu nota inicial.',
        focusTag: 'Cambio suave',
        tip: 'Imagina la segunda nota ligeramente más adelante en tu cara; no levantes la barbilla al subir.',
        bpm: 74,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 3, lyric: 'La' },
          { semitoneOffset: 2, beatStart: 3, beatDuration: 3, lyric: 'La' },
          { semitoneOffset: 0, beatStart: 6, beatDuration: 3, lyric: 'La' },
        ],
      },
    ],
  },
  {
    id: 2,
    title: 'Nivel 2 · Dirección e Intervalos Básicos',
    summary: 'Entrena a tu oído y a tu voz para subir y bajar distancias musicales exactas sin pasarte ni quedarte corto.',
    techniqueFocus: 'Segundas, terceras mayores y saltos limpios de quinta justa.',
    exercises: [
      {
        id: 'n2-up-and-down',
        levelId: 2,
        order: 1,
        title: 'Sube, vuelve y baja',
        subtitle: 'Explora un tono arriba y un tono abajo desde tu nota central.',
        focusTag: 'Dirección',
        tip: 'Al bajar a la nota más grave, mantén el apoyo del aire para que la voz no pierda volumen ni se caiga de afinación.',
        bpm: 78,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 2, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 4, beatDuration: 2 },
          { semitoneOffset: -2, beatStart: 6, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 8, beatDuration: 3 },
        ],
      },
      {
        id: 'n2-major-third',
        levelId: 2,
        order: 2,
        title: 'Salto de tercera mayor',
        subtitle: 'Alterna entre tu raíz y una tercera mayor (+4 semitonos) con precisión.',
        focusTag: 'Tercera mayor',
        tip: 'Visualiza el escalón exacto antes de saltar; intenta caer directo en el centro de la nota sin deslizarte.',
        bpm: 80,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 4, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 6, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 8, beatDuration: 3 },
        ],
      },
      {
        id: 'n2-perfect-fifth',
        levelId: 2,
        order: 3,
        title: 'Salto de quinta justa',
        subtitle: 'Un salto amplio y brillante (+7 semitonos) que fortalece tu afinación interna.',
        focusTag: 'Quinta justa',
        tip: 'Antes de saltar a la nota alta, mantén el flujo de aire activo desde el abdomen para no quedarte ligeramente grave.',
        bpm: 78,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 2, beatDuration: 3 },
          { semitoneOffset: 0, beatStart: 5, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 7, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 9, beatDuration: 3 },
        ],
      },
    ],
  },
  {
    id: 3,
    title: 'Nivel 3 · Escalas Cortas',
    summary: 'Conecta 3 y 5 notas seguidas con fluidez manteniendo cada peldaño bien afinado y a tiempo.',
    techniqueFocus: 'Agilidad controlada, semitonos exactos y conexión legato.',
    exercises: [
      {
        id: 'n3-trichord',
        levelId: 3,
        order: 1,
        title: 'Escala de 3 notas',
        subtitle: 'Sube y baja tres peldaños seguidos (Do–Re–Mi–Re–Do relativo).',
        focusTag: 'Tricordio',
        tip: 'Conecta las notas como si fueran parte de una sola exhalación continua, sin cortar el aire entre cada una.',
        bpm: 84,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 2, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 4, beatDuration: 2 },
          { semitoneOffset: 2, beatStart: 6, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 8, beatDuration: 3 },
        ],
      },
      {
        id: 'n3-pentachord-up',
        levelId: 3,
        order: 2,
        title: 'Cinco notas ascendentes',
        subtitle: 'Domina el paso pequeño de medio tono entre el tercer y cuarto grado.',
        focusTag: 'Semitono exacto',
        tip: 'Pon atención entre la 3ª y 4ª nota: ese paso es más pequeño (medio tono) y es donde más principiantes se pasan.',
        bpm: 84,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 1.5, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 3, beatDuration: 1.5 },
          { semitoneOffset: 5, beatStart: 4.5, beatDuration: 1.5 },
          { semitoneOffset: 7, beatStart: 6, beatDuration: 3 },
        ],
      },
      {
        id: 'n3-pentachord-full',
        levelId: 3,
        order: 3,
        title: 'Pentacordio ida y vuelta',
        subtitle: 'Cinco notas subiendo y bajando en una sola frase continua.',
        focusTag: 'Escala 5 notas',
        tip: 'No te aceleres al bajar: mantén el mismo pulso firme de subida y de bajada.',
        bpm: 88,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 1.5, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 3, beatDuration: 1.5 },
          { semitoneOffset: 5, beatStart: 4.5, beatDuration: 1.5 },
          { semitoneOffset: 7, beatStart: 6, beatDuration: 2 },
          { semitoneOffset: 5, beatStart: 8, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 9.5, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 11, beatDuration: 1.5 },
          { semitoneOffset: 0, beatStart: 12.5, beatDuration: 2.5 },
        ],
      },
    ],
  },
  {
    id: 4,
    title: 'Nivel 4 · Arpegios y Control de Saltos',
    summary: 'Salta entre las notas de un acorde mayor con seguridad y aterriza siempre en el centro de cada nota.',
    techniqueFocus: 'Afinación armónica y precisión en saltos consecutivos.',
    exercises: [
      {
        id: 'n4-triad-up',
        levelId: 4,
        order: 1,
        title: 'Arpegio mayor ascendente',
        subtitle: 'Canta las tres notas de un acorde mayor (1ª – 3ª – 5ª) bien centradas.',
        focusTag: 'Tríada mayor',
        tip: 'Cada nota del arpegio debe sentirse estable antes de pasar a la siguiente; evita arrastrar el tono entre saltos.',
        bpm: 84,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 4, beatDuration: 3.5 },
        ],
      },
      {
        id: 'n4-triad-arch',
        levelId: 4,
        order: 2,
        title: 'Arco de arpegio completo',
        subtitle: 'Sube y baja por el acorde mayor manteniendo el brillo en la nota superior.',
        focusTag: 'Arco armónico',
        tip: 'Cuando llegues a la nota más alta, mantén el cuello relajado y deja espacio en la parte trasera de la boca.',
        bpm: 86,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 4, beatDuration: 2 },
          { semitoneOffset: 4, beatStart: 6, beatDuration: 2 },
          { semitoneOffset: 0, beatStart: 8, beatDuration: 3 },
        ],
      },
      {
        id: 'n4-leap-resolve',
        levelId: 4,
        order: 3,
        title: 'Salto alto con bajada suave',
        subtitle: 'Combina un salto limpio de quinta con un descenso gradual paso a paso.',
        focusTag: 'Salto + escala',
        tip: 'Administra tu respiración: guarda la mitad de tu aire para el descenso final paso a paso.',
        bpm: 84,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 2, beatDuration: 2 },
          { semitoneOffset: 5, beatStart: 4, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 5.5, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 7, beatDuration: 1.5 },
          { semitoneOffset: 0, beatStart: 8.5, beatDuration: 3 },
        ],
      },
    ],
  },
  {
    id: 5,
    title: 'Nivel 5 · Frases Melódicas Cortas',
    summary: 'Aplica afinación, ritmo y respiración en melodías reales cortas reconocibles al instante.',
    techniqueFocus: 'Musicalidad, cambios rítmicos y fraseo completo.',
    exercises: [
      {
        id: 'n5-twinkle',
        levelId: 5,
        order: 1,
        title: 'Motivo "Estrellita"',
        subtitle: 'Frase clásica con notas repetidas, salto de quinta y sexta mayor.',
        focusTag: 'Melodía clásica',
        tip: 'En las notas repetidas, sepáralas con una consonante suave ("La-la") manteniendo exactamente la misma afinación.',
        bpm: 84,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 1 },
          { semitoneOffset: 0, beatStart: 1, beatDuration: 1 },
          { semitoneOffset: 7, beatStart: 2, beatDuration: 1 },
          { semitoneOffset: 7, beatStart: 3, beatDuration: 1 },
          { semitoneOffset: 9, beatStart: 4, beatDuration: 1 },
          { semitoneOffset: 9, beatStart: 5, beatDuration: 1 },
          { semitoneOffset: 7, beatStart: 6, beatDuration: 2.5 },
        ],
      },
      {
        id: 'n5-ode',
        levelId: 5,
        order: 2,
        title: 'Motivo "Oda a la Alegría"',
        subtitle: 'Línea melódica fluida por grados conjuntos que entrena agilidad y ritmo.',
        focusTag: 'Fraseo legato',
        tip: 'Sigue el pulso con precisión y conecta toda la frase sin perder energía en la bajada final.',
        bpm: 88,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 4, beatStart: 0, beatDuration: 1 },
          { semitoneOffset: 4, beatStart: 1, beatDuration: 1 },
          { semitoneOffset: 5, beatStart: 2, beatDuration: 1 },
          { semitoneOffset: 7, beatStart: 3, beatDuration: 1 },
          { semitoneOffset: 7, beatStart: 4, beatDuration: 1 },
          { semitoneOffset: 5, beatStart: 5, beatDuration: 1 },
          { semitoneOffset: 4, beatStart: 6, beatDuration: 1 },
          { semitoneOffset: 2, beatStart: 7, beatDuration: 1 },
          { semitoneOffset: 0, beatStart: 8, beatDuration: 2.5 },
        ],
      },
      {
        id: 'n5-lyrical',
        levelId: 5,
        order: 3,
        title: 'Frase lírica expresiva',
        subtitle: 'Combina subida por pasos, salto suave y cierre sostenido para consolidar tu control.',
        focusTag: 'Control integral',
        tip: 'Concéntrate en terminar la última nota igual de afinada y estable que como empezaste.',
        bpm: 82,
        countInBeats: 4,
        notes: [
          { semitoneOffset: 0, beatStart: 0, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 1.5, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 3, beatDuration: 2 },
          { semitoneOffset: 7, beatStart: 5, beatDuration: 2 },
          { semitoneOffset: 5, beatStart: 7, beatDuration: 1.5 },
          { semitoneOffset: 4, beatStart: 8.5, beatDuration: 1.5 },
          { semitoneOffset: 2, beatStart: 10, beatDuration: 1.5 },
          { semitoneOffset: 0, beatStart: 11.5, beatDuration: 3 },
        ],
      },
    ],
  },
];

export const ALL_EXERCISES: ExerciseDefinition[] = CURRICULUM_LEVELS.flatMap(
  (level) => level.exercises,
);

export function getExerciseById(id: string): ExerciseDefinition | undefined {
  return ALL_EXERCISES.find((ex) => ex.id === id);
}

export function getNextExercise(currentId: string): ExerciseDefinition | undefined {
  const index = ALL_EXERCISES.findIndex((ex) => ex.id === currentId);
  if (index === -1 || index + 1 >= ALL_EXERCISES.length) return undefined;
  return ALL_EXERCISES[index + 1];
}
