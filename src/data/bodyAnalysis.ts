import type { UserProfile, WorkoutPlan } from '../types/apollo';
import { exerciseCount, fmt, hasBodyData } from '../utils';

/**
 * Leitura breve das medidas, calculada no aparelho, sem usar a IA. Fontes das faixas:
 * - IMC, 20 a 59 anos: OMS. 60 anos ou mais: SISVAN/Ministério da Saúde (22,0 já é baixo, 27,0 já é acima).
 * - Gordura: Gallagher et al. (2000), por sexo e idade. O teto equivale ao IMC 25, por isso fica fora da faixa.
 *   Os valores são da amostra branca do estudo, que foi até 79 anos.
 * - Massa esquelética e gordura visceral: manuais Omron (HBF-510 e HBF-514). São escalas da marca:
 *   a Tanita, por exemplo, mede gordura visceral de 1 a 59.
 * O IMC é arredondado antes de classificar, para o texto nunca contradizer o número mostrado.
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

function bmiText(bmi: number, age: number): string {
  if (age >= 60) {
    const where = bmi <= 22 ? 'abaixo da' : bmi < 27 ? 'na' : 'acima da';
    return `${where} faixa adequada para 60 anos ou mais`;
  }
  if (bmi < 18.5) return 'abaixo do peso de referência';
  if (bmi < 25) return 'na faixa adequada';
  return bmi < 30 ? 'na faixa de sobrepeso' : 'na faixa de obesidade';
}

/** IMC com uma casa decimal. */
export const calcBmi = ({ weightKg, heightCm }: UserProfile) => Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;

/** IMC digitado que não bate com o peso e a altura salvos: um dos dois deve estar errado. */
export function bmiMismatch(profile: UserProfile): string {
  const { bmi: typed, weightKg, heightCm } = profile;
  const bmi = calcBmi(profile);
  if (!typed || Math.abs(typed - bmi) <= 0.5) return '';
  return `Você informou IMC de ${fmt(typed)}, mas ${fmt(weightKg)} kg e ${fmt(heightCm)} cm resultam em ${fmt(bmi)}. Confira a altura e o peso.`;
}

export function bodyFatStatus({ age, sex, bodyFatPct }: UserProfile): 'abaixo' | 'dentro' | 'acima' {
  const [low, high] = byAge(age, FAT[sex]);
  return bodyFatPct < low ? 'abaixo' : bodyFatPct < high ? 'dentro' : 'acima';
}

export function analyzeBody(profile: UserProfile): BodyAnalysis | null {
  if (!hasBodyData(profile)) return null;
  const { age, sex, bodyFatPct, skeletalMusclePct, visceralFat } = profile;
  const bmi = calcBmi(profile);
  if (age < 20) {
    return {
      lines: [`IMC de ${fmt(bmi)} e gordura de ${fmt(bodyFatPct)}%. Antes dos 20 anos, a avaliação depende da fase de crescimento, por isso o app não classifica estes valores.`],
      seeDoctor: age < 18,
    };
  }

  const lines = [`IMC de ${fmt(bmi)}, ${bmiText(bmi, age)}. Calculado com ${fmt(profile.weightKg)} kg e ${fmt(profile.heightCm)} cm.`];
  const mismatch = bmiMismatch(profile);
  if (mismatch) lines.push(mismatch);
  const [fatLow, fatHigh] = byAge(age, FAT[sex]);
  const fat = bodyFatStatus(profile);
  lines.push(`Gordura de ${fmt(bodyFatPct)}%, ${fat} da faixa de referência para seu sexo e idade (de ${fatLow}% a menos de ${fatHigh}%).`);
  if (bmi >= (age >= 60 ? 27 : 25) && fat !== 'acima') {
    lines.push('O IMC não separa músculo de gordura. No seu caso, o percentual de gordura diz mais.');
  }
  if (skeletalMusclePct) {
    const [low, high] = byAge(age, SKELETAL[sex]);
    const where = skeletalMusclePct < low ? 'abaixo da' : skeletalMusclePct <= high ? 'dentro da' : 'acima da';
    lines.push(`Massa muscular esquelética de ${fmt(skeletalMusclePct)}%, ${where} faixa normal das balanças Omron (${fmt(low)}% a ${fmt(high)}%).${skeletalMusclePct > high ? ' Costuma ser um bom sinal, comum em quem treina força.' : ''}`);
  }
  if (visceralFat) {
    const level = visceralFat < 10 ? 'normal' : visceralFat < 15 ? 'alto' : 'muito alto';
    lines.push(`Gordura visceral em ${fmt(visceralFat)}, nível ${level} na escala Omron.`);
  }
  if (skeletalMusclePct || visceralFat) {
    lines.push('Se sua balança for de outra marca, compare a massa esquelética e a gordura visceral com o manual dela.');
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
