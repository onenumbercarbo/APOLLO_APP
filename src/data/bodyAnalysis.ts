import type { UserProfile, WorkoutPlan } from '../types/apollo';
import { exerciseCount, fmt, hasBodyData } from '../utils';

/**
 * Leitura breve das medidas, calculada no aparelho, sem usar a IA.
 * Faixas: IMC da OMS (adultos) e do Ministério da Saúde (60 anos ou mais);
 * gordura por sexo e idade de Gallagher et al. (2000); massa esquelética e
 * gordura visceral dos manuais de balanças de bioimpedância Omron.
 */
export interface BodyAnalysis {
  lines: string[];
  /** Há um motivo para sugerir conversa com um médico antes de começar. */
  seeDoctor: boolean;
}

type Range = [low: number, high: number];

const byAge = (age: number, bands: [Range, Range, Range]) => bands[age < 40 ? 0 : age < 60 ? 1 : 2];

const FAT: Record<UserProfile['sex'], [Range, Range, Range]> = {
  feminino: [[21, 33], [23, 34], [24, 36]],
  masculino: [[8, 20], [11, 22], [13, 25]],
};
const SKELETAL: Record<UserProfile['sex'], [Range, Range, Range]> = {
  feminino: [[24.3, 30.3], [24.1, 30.1], [23.9, 29.9]],
  masculino: [[33.3, 39.3], [33.1, 39.1], [32.9, 38.9]],
};

const place = (value: number, [low, high]: Range) => (value < low ? 'abaixo' : value > high ? 'acima' : 'dentro');

function bmiText(bmi: number, age: number): string {
  if (age >= 60) return bmi < 22 ? 'abaixo da faixa adequada para 60 anos ou mais' : bmi <= 27 ? 'na faixa adequada para 60 anos ou mais' : 'acima da faixa adequada para 60 anos ou mais';
  if (bmi < 18.5) return 'abaixo do peso de referência';
  if (bmi < 25) return 'na faixa adequada';
  return bmi < 30 ? 'na faixa de sobrepeso' : 'na faixa de obesidade';
}

export function analyzeBody(profile: UserProfile): BodyAnalysis | null {
  if (!hasBodyData(profile)) return null;
  const { age, sex, heightCm, weightKg, bodyFatPct, skeletalMusclePct, visceralFat } = profile;
  const bmi = Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
  if (age < 20) {
    return {
      lines: [`IMC de ${fmt(bmi)} e gordura de ${fmt(bodyFatPct)}%. Antes dos 20 anos, a avaliação depende da fase de crescimento, por isso o app não classifica estes valores.`],
      seeDoctor: age < 18,
    };
  }

  const lines = [`IMC de ${fmt(bmi)}, ${bmiText(bmi, age)}.`];
  const fatRange = byAge(age, FAT[sex]);
  const fat = place(bodyFatPct, fatRange);
  lines.push(`Gordura de ${fmt(bodyFatPct)}%, ${fat} da faixa de referência para seu sexo e idade (${fatRange[0]}% a ${fatRange[1]}%).`);
  if (bmi > (age >= 60 ? 27 : 24.9) && fat !== 'acima') {
    lines.push('O IMC não separa músculo de gordura. No seu caso, o percentual de gordura diz mais.');
  }
  if (skeletalMusclePct) {
    const range = byAge(age, SKELETAL[sex]);
    lines.push(`Massa muscular esquelética de ${fmt(skeletalMusclePct)}%, ${place(skeletalMusclePct, range)} da faixa de referência (${fmt(range[0])}% a ${fmt(range[1])}%).`);
  }
  if (visceralFat) {
    lines.push(`Gordura visceral em ${fmt(visceralFat)}, nível ${visceralFat < 10 ? 'normal' : visceralFat < 15 ? 'alto' : 'muito alto'}.`);
  }
  return { lines, seeDoctor: bmi >= 30 || bmi < 18.5 || age >= 60 || (visceralFat ?? 0) >= 15 };
}

/** Resumo do plano: dias, volume e grupos com mais séries. */
export function describePlan(plan: WorkoutPlan): string {
  const sets = new Map<string, number>();
  for (const ex of plan.days.flatMap((d) => d.exercises)) {
    sets.set(ex.muscleGroup, (sets.get(ex.muscleGroup) ?? 0) + ex.targetSets);
  }
  const top = [...sets].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([group]) => group.toLowerCase());
  const total = plan.days.reduce((n, d) => n + d.exercises.length, 0);
  const days = plan.days.length === 1 ? '1 dia' : `${plan.days.length} dias`;
  const focus = top.length > 1 ? `${top.slice(0, -1).join(', ')} e ${top[top.length - 1]}` : top[0];
  return `São ${days} de treino, com ${exerciseCount(total)} no total.${focus ? ` Mais séries para ${focus}.` : ''}`;
}
