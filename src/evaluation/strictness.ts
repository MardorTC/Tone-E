export type StrictnessLevel = 'principiante' | 'normal' | 'estricto';

export interface StrictnessProfile {
  id: StrictnessLevel;
  label: string;
  shortLabel: string;
  description: string;
  inTuneCents: number;
  closeCents: number;
  onsetGraceMs: number;
  passScore: number;
}

export const STRICTNESS_PROFILES: Record<StrictnessLevel, StrictnessProfile> = {
  principiante: {
    id: 'principiante',
    label: 'Principiante',
    shortLabel: 'Principiante',
    description: 'Tolerancia cómoda (±35¢) pensada para empezar a entrenar oído y voz sin frustración.',
    inTuneCents: 35,
    closeCents: 60,
    onsetGraceMs: 350,
    passScore: 70,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    description: 'Tolerancia musical estándar (±22¢) para consolidar afinación limpia.',
    inTuneCents: 22,
    closeCents: 45,
    onsetGraceMs: 250,
    passScore: 75,
  },
  estricto: {
    id: 'estricto',
    label: 'Estricto',
    shortLabel: 'Estricto',
    description: 'Precisión de estudio (±12¢) para pulir afinación exacta y entradas firmes.',
    inTuneCents: 12,
    closeCents: 25,
    onsetGraceMs: 180,
    passScore: 82,
  },
};

export const STRICTNESS_ORDER: StrictnessLevel[] = ['principiante', 'normal', 'estricto'];
