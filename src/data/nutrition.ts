import type { UserProfile } from '../types/apollo';
import { hasBodyData } from '../utils';
import { bodyFatStatus, calcBmi } from './bodyAnalysis';

/**
 * Orientação geral de nutrição, calculada no aparelho, sem usar a IA.
 * - Gasto em repouso: Mifflin-St Jeor (1990). Atividade: fatores usuais 1,375 e 1,55.
 * - Proteína: dentro de 1,4 a 2,0 g/kg, da ISSN (2017) para quem treina.
 * - Gorduras: 25% a 30% das calorias, dentro dos 20% a 35% das National Academies. Carboidrato: o restante.
 * - Líquidos: 30 a 35 ml/kg (25 a 30 a partir dos 60 anos). Regra prática, sem norma oficial.
 * Os ajustes por objetivo, os pisos de calorias e o peso ajustado na obesidade são escolhas prudentes do app.
 */
type Range = [low: number, high: number];

export interface NutritionGuide {
  calories: number;
  protein: Range;
  carbs: Range;
  fat: Range;
  liquids: Range;
  /** Como se chegou aos números, em frases prontas. */
  why: string;
  restingCalories: number;
  activityFactor: number;
  proteinPerKg: Range;
  liquidsPerKg: Range;
  adjustedWeight: boolean;
}

export const MIN_AGE = 20;

const roundTo = (n: number, step: number) => Math.round(n / step) * step;
const range = (low: number, high: number, step: number): Range => [roundTo(low, step), roundTo(high, step)];

function goalAdjustment(profile: UserProfile, bmi: number): { change: number; why: string } {
  const goals = profile.goals?.length ? profile.goals : [profile.goal];
  const lose = goals.includes('emagrecimento');
  const gain = goals.includes('hipertrofia');
  if (lose) {
    if (profile.age >= 60 ? bmi <= 22 : bmi < 18.5) {
      return { change: 0, why: 'Seu peso já está abaixo da referência, por isso o app não sugere reduzir calorias. Converse com um nutricionista ou médico.' };
    }
    return goals.length === 1
      ? { change: -0.15, why: 'Para emagrecer, sugerimos cerca de 15% menos calorias do que você gasta.' }
      : { change: -0.1, why: 'Para emagrecer e também ganhar desempenho, sugerimos cerca de 10% menos calorias do que você gasta.' };
  }
  if (gain) {
    return bodyFatStatus(profile) === 'acima'
      ? { change: 0, why: 'Para ganhar músculo com a gordura acima da referência, sugerimos comer o mesmo que você gasta, sem acréscimo.' }
      : { change: 0.1, why: 'Para ganhar músculo, sugerimos cerca de 10% mais calorias do que você gasta.' };
  }
  return { change: 0, why: 'Para seu objetivo, sugerimos calorias próximas do que você gasta.' };
}

export function nutritionGuide(profile: UserProfile): NutritionGuide | null {
  if (!hasBodyData(profile) || profile.age < MIN_AGE) return null;
  const { sex, age, heightCm, weightKg, daysPerWeek } = profile;
  const bmi = calcBmi(profile);
  const female = sex === 'feminino';
  const resting = 10 * weightKg + 6.25 * heightCm - 5 * age + (female ? -161 : 5);
  const activityFactor = daysPerWeek >= 4 ? 1.55 : 1.375;
  const { change, why } = goalAdjustment(profile, bmi);
  const calories = roundTo(Math.max(resting * activityFactor * (1 + change), resting, female ? 1200 : 1500), 50);

  // Na obesidade, usar o peso inteiro superestimaria proteína e líquidos
  const weightAtBmi25 = 25 * (heightCm / 100) ** 2;
  const adjustedWeight = bmi >= 30;
  const weight = adjustedWeight ? weightAtBmi25 + 0.25 * (weightKg - weightAtBmi25) : weightKg;

  const goals = profile.goals?.length ? profile.goals : [profile.goal];
  const proteinPerKg: Range = goals.every((g) => g === 'resistencia') ? [1.4, 1.6] : [1.6, 2];
  const proteinCalories = ((proteinPerKg[0] + proteinPerKg[1]) / 2) * weight * 4;
  const liquidsPerKg: Range = age >= 60 ? [25, 30] : [30, 35];
  return {
    calories,
    protein: range(weight * proteinPerKg[0], weight * proteinPerKg[1], 5),
    carbs: range((calories * 0.7 - proteinCalories) / 4, (calories * 0.75 - proteinCalories) / 4, 5),
    fat: range((calories * 0.25) / 9, (calories * 0.3) / 9, 5),
    liquids: [roundTo((weight * liquidsPerKg[0]) / 100, 1) / 10, roundTo((weight * liquidsPerKg[1]) / 100, 1) / 10],
    why,
    restingCalories: Math.round(resting),
    activityFactor,
    proteinPerKg,
    liquidsPerKg,
    adjustedWeight,
  };
}
