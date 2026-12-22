import type { VowelTimbre } from '../audio/vocalSynth';

export type GestureDiagramType =
  | 'mouth-o'
  | 'mouth-a'
  | 'mouth-mmm'
  | 'mouth-la'
  | 'breath-support';

export interface CuratedVideoLesson {
  youtubeId: string;
  title: string;
  coach: string;
  whyWatch: string;
}

export interface VocalTechniqueGuide {
  gestureType: GestureDiagramType;
  vowelAudio: VowelTimbre;
  syllableLabel: string;
  mouthCueShort: string;
  postureTitle: string;
  postureSteps: [string, string, string];
  doExample: {
    title: string;
    detail: string;
  };
  avoidExample: {
    title: string;
    detail: string;
  };
  video: CuratedVideoLesson;
}

const VIDEOS = {
  mouthPosition: {
    youtubeId: 'oeNLUjN_Ap8',
    title: 'Posición correcta de la boca para cantar bien',
    coach: 'Yeka Coach',
    whyWatch: 'Mira cómo abrir la boca de forma vertical y relajada para que el sonido salga limpio y no atrapado en la garganta.',
  },
  openMouth: {
    youtubeId: '6HomD0PH_uQ',
    title: 'Cómo abrir la boca al cantar sin tensión',
    coach: 'Yeka Coach',
    whyWatch: 'Observa el espacio en la mandíbula y la postura de la lengua al cambiar de vocal.',
  },
  diaphragmSupport: {
    youtubeId: '_5He1X5l4J0',
    title: 'Cómo cantar con el diafragma y apoyo de la voz',
    coach: 'Marina Vallejo Vocal Coach',
    whyWatch: 'Fíjate cómo se expanden costillas y abdomen al inhalar sin subir los hombros ni empujar aire de golpe.',
  },
  noThroat: {
    youtubeId: 'Ilq8o9Ya5BQ',
    title: 'Cantar con el diafragma, no con la garganta',
    coach: 'Yeka Coach',
    whyWatch: 'Aprende a distinguir cuándo estás apretando el cuello y cómo liberar la garganta al sostener una nota.',
  },
  placement: {
    youtubeId: 'c1RA7MoUeL0',
    title: 'Coloca tu voz usando los resonadores en 2 pasos',
    coach: 'Técnica Vocal',
    whyWatch: 'Descubre cómo sentir la vibración hacia adelante en pómulos y nariz en lugar de empujar hacia atrás.',
  },
  pitchExercises: {
    youtubeId: '-vXvhf21tGU',
    title: '5 ejercicios para mejorar tu afinación vocal',
    coach: 'Yeka Coach',
    whyWatch: 'Mira cómo escuchar la nota mentalmente antes de cantar te ayuda a caer justo en el centro.',
  },
  intervals: {
    youtubeId: 'W8fx-fWWwB8',
    title: 'Ejercicios de canto para mejorar la entonación: Intervalos',
    coach: 'Clases de Canto',
    whyWatch: 'Fíjate en la coordinación oído-voz al dar saltos limpios entre notas separadas.',
  },
  scales: {
    youtubeId: 'hjOu4tsIRrg',
    title: 'Cómo vocalizar bien: 5 escalas diarias',
    coach: 'Técnica Vocal',
    whyWatch: 'Observa cómo mantener la misma apertura y fluidez de aire mientras subes y bajas una escala.',
  },
  practicalPitch: {
    youtubeId: '50bUvL84FPY',
    title: 'Cómo afinar mejor al cantar (ejercicios prácticos)',
    coach: 'CantaLírico',
    whyWatch: 'Consejos prácticos para conectar frases musicales completas con afinación firme.',
  },
} satisfies Record<string, CuratedVideoLesson>;

const EXERCISE_GUIDES: Record<string, VocalTechniqueGuide> = {
  'n1-first-note': {
    gestureType: 'mouth-o',
    vowelAudio: 'o',
    syllableLabel: 'Ooo',
    mouthCueShort: 'Boca en "O" vertical · garganta libre',
    postureTitle: 'Boca en "O" vertical y bostezo suave',
    postureSteps: [
      'Inhala despacio expandiendo el abdomen sin subir los hombros.',
      'Forma una "O" vertical suave con los labios hacia adelante (deja caer la mandíbula unos 2 dedos).',
      'Deja salir una "Ooo" cálida y relajada, sintiendo espacio detrás de la lengua como al empezar un bostezo.',
    ],
    doExample: {
      title: 'Haz esto: "O" vertical relajada',
      detail: 'Labios redondeados hacia afuera, cuello suelto y salida de aire constante desde el abdomen.',
    },
    avoidExample: {
      title: 'Evita esto: boca cerrada y garganta tensa',
      detail: 'No cantes con los dientes apretados ni empujes el sonido desde la garganta; eso ahoga el tono y desafina.',
    },
    video: VIDEOS.mouthPosition,
  },
  'n1-double-sustain': {
    gestureType: 'breath-support',
    vowelAudio: 'm',
    syllableLabel: 'Mmm → Aaa',
    mouthCueShort: 'Apoyo abdominal · hombros quietos',
    postureTitle: 'Respiración baja y cambio suave de "Mmm" a "Aaa"',
    postureSteps: [
      'Coloca una mano en el abdomen: al tomar aire debe expandirse hacia afuera mientras el pecho queda tranquilo.',
      'En la primera nota junta los labios suavemente en "Mmm" sintiendo cosquilleo en labios y nariz.',
      'En la pausa respira en silencio y abre la mandíbula en vertical para cantar la segunda nota con "Aaa".',
    ],
    doExample: {
      title: 'Haz esto: aire dosificado y ataque limpio',
      detail: 'Soltar el aire parejo de principio a fin evita que la nota pierda fuerza o se caiga al final.',
    },
    avoidExample: {
      title: 'Evita esto: levantar los hombros al respirar',
      detail: 'Inhalar inflando el pecho tensa el cuello y hace que te quedes sin aire a mitad de la nota.',
    },
    video: VIDEOS.diaphragmSupport,
  },
  'n1-neighbor-step': {
    gestureType: 'mouth-la',
    vowelAudio: 'a',
    syllableLabel: 'Laa',
    mouthCueShort: 'Mandíbula suelta · barbilla neutra',
    postureTitle: 'Cambio suave de nota sin mover la barbilla',
    postureSteps: [
      'Mantén la cabeza recta mirando al frente (imagina un libro ligero sobre tu cabeza).',
      'Usa una "Laa" suave dejando la lengua relajada detrás de los dientes inferiores.',
      'Al subir a la segunda nota, piensa el sonido un poco más brillante y adelante, sin levantar la barbilla.',
    ],
    doExample: {
      title: 'Haz esto: cabeza quieta y vocal abierta',
      detail: 'La altura cambia adentro en tus cuerdas vocales, no subiendo la cabeza ni tensando el cuello.',
    },
    avoidExample: {
      title: 'Evita esto: estirar el cuello al subir',
      detail: 'Levantar la barbilla para "alcanzar" la nota más alta comprime la laringe y genera fatiga.',
    },
    video: VIDEOS.noThroat,
  },
  'n2-up-and-down': {
    gestureType: 'mouth-o',
    vowelAudio: 'o',
    syllableLabel: 'Ooo',
    mouthCueShort: 'Boca en "O" estable al subir y bajar',
    postureTitle: 'Mantén la misma postura al subir y bajar',
    postureSteps: [
      'Forma una "O" cómoda y mantén ese mismo molde durante las 5 notas.',
      'Al subir, mantén el abdomen firme para no quedarte corto de afinación.',
      'Al bajar a la nota más grave, no hundas la barbilla hacia el pecho ni aflojes el aire.',
    ],
    doExample: {
      title: 'Haz esto: molde constante',
      detail: 'Mantener el espacio interno parejo hace que todas las notas suenen con el mismo color y afinación.',
    },
    avoidExample: {
      title: 'Evita esto: colapsar la postura en los graves',
      detail: 'Bajar la cabeza o soltar todo el apoyo hace que la nota grave suene apagada y desafinada.',
    },
    video: VIDEOS.pitchExercises,
  },
  'n2-major-third': {
    gestureType: 'mouth-a',
    vowelAudio: 'a',
    syllableLabel: 'Aaa',
    mouthCueShort: 'Apertura vertical "A" · salto directo',
    postureTitle: 'Apertura vertical para saltos limpios',
    postureSteps: [
      'Escucha el salto de tercera y repite el sonido en tu mente antes de cantar.',
      'Abre la boca verticalmente en "Aaa" (evita estirar las comisuras demasiado hacia los lados).',
      'Cae directo en el centro de la nota superior sin arrastrar la voz desde abajo.',
    ],
    doExample: {
      title: 'Haz esto: "A" vertical y ataque decidido',
      detail: 'Pensar la nota antes de emitirla reduce el deslizamiento ("scoop") y centra la afinación.',
    },
    avoidExample: {
      title: 'Evita esto: boca muy estirada horizontalmente',
      detail: 'Abrir la boca como una sonrisa forzada aplana la vocal y vuelve el sonido más gritón o tenso.',
    },
    video: VIDEOS.openMouth,
  },
  'n2-perfect-fifth': {
    gestureType: 'breath-support',
    vowelAudio: 'o',
    syllableLabel: 'Ooo',
    mouthCueShort: 'Apoyo extra antes del salto alto',
    postureTitle: 'Resonancia frontal y apoyo en saltos amplios',
    postureSteps: [
      'Antes de saltar a la quinta justa, activa suavemente el abdomen para sostener el aire.',
      'Deja caer un poco más la mandíbula en la nota alta formando una "O" profunda.',
      'Al regresar a la nota base, mantén la sensación de amplitud para no caer demasiado bajo.',
    ],
    doExample: {
      title: 'Haz esto: más espacio interno en la nota alta',
      detail: 'Darle un poco más de espacio vertical a la boca arriba libera el sonido sin apretar.',
    },
    avoidExample: {
      title: 'Evita esto: apretar la garganta en el salto',
      detail: 'Empujar volumen para llegar más alto suele dejar la nota tensa o ligeramente aguda.',
    },
    video: VIDEOS.intervals,
  },
  'n3-trichord': {
    gestureType: 'mouth-la',
    vowelAudio: 'a',
    syllableLabel: 'La–La–La',
    mouthCueShort: 'Flujo legato · lengua ligera',
    postureTitle: 'Conexión suave entre 3 notas seguidas',
    postureSteps: [
      'Conecta las 5 notas sobre una sola exhalación continua, sin cortar el aire entre cambios.',
      'Si usas "La", toca ligeramente el paladar con la punta de la lengua sin mover la mandíbula.',
      'Mantén las comisuras relajadas y la cara expresiva.',
    ],
    doExample: {
      title: 'Haz esto: una sola línea de aire',
      detail: 'Pensar la escala como un arco continuo mejora la estabilidad y suaviza las transiciones.',
    },
    avoidExample: {
      title: 'Evita esto: masticar cada nota con la mandíbula',
      detail: 'Abrir y cerrar la mandíbula bruscamente en cada nota provoca saltos de afinación.',
    },
    video: VIDEOS.scales,
  },
  'n3-pentachord-up': {
    gestureType: 'mouth-o',
    vowelAudio: 'o',
    syllableLabel: 'Ooo / Mmm',
    mouthCueShort: 'Boca en "O" · atención al semitono',
    postureTitle: 'Subida gradual controlando el medio tono',
    postureSteps: [
      'Empieza cómodo sin gastar todo el aire en las dos primeras notas.',
      'Entre la 3ª y la 4ª nota el escalón es pequeño (medio tono): escúchalo con calma.',
      'Al llegar a la 5ª nota, redondea bien la "O" y sostén con aire parejo.',
    ],
    doExample: {
      title: 'Haz esto: dosificar el aire de menos a más',
      detail: 'Guardar energía para las últimas notas mantiene la afinación alta y brillante.',
    },
    avoidExample: {
      title: 'Evita esto: quedarte sin aire en la cima',
      detail: 'Soltar demasiado aire al inicio hace que la nota más alta se caiga de afinación.',
    },
    video: VIDEOS.scales,
  },
  'n3-pentachord-full': {
    gestureType: 'breath-support',
    vowelAudio: 'a',
    syllableLabel: 'Aaa',
    mouthCueShort: 'Respiración amplia · pulso parejo',
    postureTitle: 'Escala completa en una sola respiración cómoda',
    postureSteps: [
      'Toma una respiración profunda y silenciosa hacia las costillas bajas antes del 1-2-3-4.',
      'Sube con agilidad manteniendo la boca abierta en vertical y la lengua plana.',
      'Al bajar, conserva el pulso constante sin apurarte ni perder brillo en las notas finales.',
    ],
    doExample: {
      title: 'Haz esto: bajar con la misma energía',
      detail: 'Imaginar que las notas graves siguen vibrando arriba en los pómulos evita que se desafinen.',
    },
    avoidExample: {
      title: 'Evita esto: acelerar en la bajada',
      detail: 'Es común apurarse al descender; sigue la barra vertical y el pulso del metrónomo.',
    },
    video: VIDEOS.scales,
  },
  'n4-triad-up': {
    gestureType: 'mouth-o',
    vowelAudio: 'o',
    syllableLabel: 'Ooo',
    mouthCueShort: 'Resonancia frontal · boca en "O"',
    postureTitle: 'Arpegio brillante con resonancia hacia adelante',
    postureSteps: [
      'Coloca una sonrisa interna suave en los pómulos manteniendo los labios en "O".',
      'Imagina cada nota del acorde como un peldaño firme antes de saltar al siguiente.',
      'Sostén la tercera nota con flujo estable hasta el final del bloque.',
    ],
    doExample: {
      title: 'Haz esto: resonancia en la máscara facial',
      detail: 'Sentir vibración ligera alrededor de nariz y pómulos da claridad sin esfuerzo en la garganta.',
    },
    avoidExample: {
      title: 'Evita esto: sonido "engolado" hacia atrás',
      detail: 'Retraer la lengua hacia la garganta oscurece demasiado el tono y dificulta afinar el arpegio.',
    },
    video: VIDEOS.placement,
  },
  'n4-triad-arch': {
    gestureType: 'mouth-a',
    vowelAudio: 'a',
    syllableLabel: 'Aaa',
    mouthCueShort: 'Boca abierta en la cima · cuello libre',
    postureTitle: 'Arco vocal suave subiendo y bajando el acorde',
    postureSteps: [
      'Relaja cuello y hombros antes de entrar.',
      'Abre ligeramente más la mandíbula en la nota más alta del arpegio.',
      'Desciende por las mismas notas manteniendo el espacio interno abierto.',
    ],
    doExample: {
      title: 'Haz esto: soltura de mandíbula en la cima',
      detail: 'Abrir hacia abajo (no hacia los lados) permite que el agudo salga ligero y afinado.',
    },
    avoidExample: {
      title: 'Evita esto: tensar mandíbula al llegar arriba',
      detail: 'Apretar la mandíbula cierra el paso del sonido y produce temblor en la nota superior.',
    },
    video: VIDEOS.placement,
  },
  'n4-leap-resolve': {
    gestureType: 'breath-support',
    vowelAudio: 'u',
    syllableLabel: 'Uuu / Ooo',
    mouthCueShort: 'Labios en "U/O" · salto con bajada fluida',
    postureTitle: 'Salto enfocado y descenso legato',
    postureSteps: [
      'Usa labios redondeados en "Uuu" u "Ooo" para enfocar la afinación en el salto inicial.',
      'Mantén el apoyo abdominal activo justo en el cambio de la 1ª a la 2ª nota.',
      'Baja paso a paso sin perder volumen hasta cerrar en la raíz.',
    ],
    doExample: {
      title: 'Haz esto: vocal enfocada en el salto',
      detail: 'Las vocales redondeadas ("U", "O") ayudan a centrar saltos grandes con mucha facilidad.',
    },
    avoidExample: {
      title: 'Evita esto: cortar el aire tras el salto',
      detail: 'Mantén la conexión entre la nota alta y el descenso para que la frase suene musical.',
    },
    video: VIDEOS.intervals,
  },
  'n5-twinkle': {
    gestureType: 'mouth-la',
    vowelAudio: 'a',
    syllableLabel: 'La–La',
    mouthCueShort: 'Articulación limpia · "La" suave',
    postureTitle: 'Articulación clara en notas repetidas',
    postureSteps: [
      'Separa las notas repetidas con una "L" rápida y ligera de la punta de la lengua.',
      'Mantén exactamente la misma forma de boca entre las dos notas iguales para no variar la afinación.',
      'Dale espacio extra a la nota más aguda antes de cerrar la frase.',
    ],
    doExample: {
      title: 'Haz esto: lengua ágil, mandíbula estable',
      detail: 'Articular solo con la punta de la lengua conserva la afinación intacta en melodías reales.',
    },
    avoidExample: {
      title: 'Evita esto: golpear cada nota con la garganta',
      detail: 'Evita cortes bruscos ("ha-ha") en la garganta; deja que el aire siga fluyendo suave.',
    },
    video: VIDEOS.practicalPitch,
  },
  'n5-ode': {
    gestureType: 'mouth-a',
    vowelAudio: 'a',
    syllableLabel: 'Laa / Aaa',
    mouthCueShort: 'Fraseo fluido · pulso firme',
    postureTitle: 'Frase melódica continua y expresiva',
    postureSteps: [
      'Respira tranquilo al inicio pensando en completar toda la frase con un solo flujo.',
      'Mantén el rostro relajado y la boca en apertura media vertical.',
      'Cuida la afinación hasta el último instante de la nota final.',
    ],
    doExample: {
      title: 'Haz esto: cantar pensando en la frase completa',
      detail: 'Conectar el fraseo mejora tanto el ritmo como la estabilidad de las notas cortas.',
    },
    avoidExample: {
      title: 'Evita esto: soltar la última nota antes de tiempo',
      detail: 'Sostén la nota de cierre hasta que termine la barra azul en pantalla.',
    },
    video: VIDEOS.practicalPitch,
  },
  'n5-lyrical': {
    gestureType: 'mouth-o',
    vowelAudio: 'o',
    syllableLabel: 'Ooo / Aaa',
    mouthCueShort: 'Control integral · boca libre y aire firme',
    postureTitle: 'Integración de postura, respiración y afinación',
    postureSteps: [
      'Combina postura erguida, respiración baja y boca vertical relajada.',
      'Anticipa mentalmente el salto intermedio y dale espacio cómodo.',
      'Cierra la frase sosteniendo el aire parejo sin caer de afinación ni volumen.',
    ],
    doExample: {
      title: 'Haz esto: equilibrio cuerpo-aire-vocal',
      detail: 'Cuando el cuerpo está relajado y el aire fluye parejo, afinar se vuelve mucho más natural.',
    },
    avoidExample: {
      title: 'Evita esto: forzar volumen en el clímax',
      detail: 'La claridad viene de una buena colocación vocal, no de cantar más fuerte.',
    },
    video: VIDEOS.noThroat,
  },
};

export function getVocalGuideForExercise(exerciseId: string): VocalTechniqueGuide {
  return EXERCISE_GUIDES[exerciseId] ?? EXERCISE_GUIDES['n1-first-note'];
}
