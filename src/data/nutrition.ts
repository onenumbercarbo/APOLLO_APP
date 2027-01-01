import type { UserProfile } from '../types/apollo';
import { hasBodyData } from '../utils';
import { bodyFatStatus, calcBmi } from './bodyAnalysis';

/**
 * Orientação geral de nutrição, calculada no aparelho, sem usar a IA.
 * - Gasto em repouso: Mifflin-St Jeor (1990). Atividade: fatores usuais 1,2 (até 1 dia), 1,375 e 1,55.
 * - Proteína: dentro de 1,4 a 2,0 g/kg, da ISSN (2017) para quem treina. No topo da faixa ao cortar calorias.
 * - Gorduras: 25% a 30% das calorias (20% a 25% só para resistência), dentro dos 20% a 35% das National
 *   Academies, com piso de 0,5 g/kg e 35 g. Carboidrato: o restante.
 * - Líquidos: estimativa clínica de 30 a 35 ml/kg (25 a 30 a partir dos 60 anos). A partir dos 60 vale o piso
 *   de bebidas da ESPEN (2022): 1,6 L para mulheres e 2,0 L para homens.
 * Os ajustes por objetivo, os pisos de calorias e o peso ajustado são escolhas prudentes do app.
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
  /** Mínimo em litros a partir dos 60 anos; 0 quando não se aplica. */
  liquidsFloor: number;
  fatShare: Range;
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
  const activityFactor = daysPerWeek >= 4 ? 1.55 : daysPerWeek >= 2 ? 1.375 : 1.2;
  const { change, why } = goalAdjustment(profile, bmi);
  const calories = roundTo(Math.max(resting * activityFactor * (1 + change), resting, female ? 1200 : 1500), 50);

  // Com gordura acima da referência, o peso inteiro superestimaria proteína e líquidos.
  // Decide pelo % de gordura, não pelo IMC, para não prejudicar quem tem muito músculo.
  const weightAtBmi25 = 25 * (heightCm / 100) ** 2;
  const adjustedWeight = weightKg > weightAtBmi25 && bodyFatStatus(profile) === 'acima';
  const weight = adjustedWeight ? weightAtBmi25 + 0.25 * (weightKg - weightAtBmi25) : weightKg;

  const goals = profile.goals?.length ? profile.goals : [profile.goal];
  const enduranceOnly = goals.every((g) => g === 'resistencia');
  const proteinPerKg: Range = change < 0 ? [1.8, 2] : enduranceOnly ? [1.4, 1.6] : [1.6, 2];
  const proteinCalories = ((proteinPerKg[0] + proteinPerKg[1]) / 2) * weight * 4;
  const fatShare: Range = enduranceOnly ? [0.2, 0.25] : [0.25, 0.3];
  const fatLow = Math.max((calories * fatShare[0]) / 9, 0.5 * weight, 35);
  const fatHigh = Math.max((calories * fatShare[1]) / 9, fatLow + 5);
  const liquidsPerKg: Range = age >= 60 ? [25, 30] : [30, 35];
  const floor = age < 60 ? 0 : female ? 1.6 : 2;
  const liters = (mlPerKg: number) => Math.max(Math.round((weight * mlPerKg) / 100) / 10, floor);
  const liquids: Range = [liters(liquidsPerKg[0]), liters(liquidsPerKg[1])];
  return {
    calories,
    protein: range(weight * proteinPerKg[0], weight * proteinPerKg[1], 5),
    carbs: range((calories - proteinCalories - fatHigh * 9) / 4, (calories - proteinCalories - fatLow * 9) / 4, 5),
    fat: range(fatLow, fatHigh, 5),
    liquids,
    liquidsFloor: floor,
    fatShare,
    why,
    restingCalories: Math.round(resting),
    activityFactor,
    proteinPerKg,
    liquidsPerKg,
    adjustedWeight,
  };
}
