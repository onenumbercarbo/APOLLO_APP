import { DEFAULT_PLAN } from './data/initialState';
import type { UserDataSpace, UserGoal, UserProfile, WorkoutSessionLog } from './types/apollo';

export const GOAL_LABELS: Record<UserGoal, string> = {
  hipertrofia: 'Hipertrofia',
  emagrecimento: 'Emagrecer',
  forca: 'Força',
  resistencia: 'Resistência',
};

export function fmt(n: number, maxDecimals = 1): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: maxDecimals });
}

export function exerciseCount(n: number): string {
  return n === 1 ? '1 exercício' : `${n} exercícios`;
}

/** Lê um número digitado com vírgula ou ponto. Vazio ou inválido vira undefined. */
export function parseNum(text: string): number | undefined {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(clean)) return undefined;
  return Number(clean);
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace(/ de |\./g, ' ').trim();
}

export function dateTime(iso?: string): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return '';
  const d = new Date(iso);
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const days = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000);
  return `${days === 0 ? 'Hoje' : days === 1 ? 'Ontem' : shortDate(iso)}, ${time}`;
}

export function daysAgo(iso: string): string {
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86400000);
  return days <= 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

export function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Os 7 dias da semana atual, de segunda a domingo. */
export function currentWeek(sessions: WorkoutSessionLog[]) {
  const now = new Date();
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  const trained = new Set(sessions.map((s) => startOfDay(new Date(s.date))));
  const names = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  return names.map((name, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), monday + i);
    return {
      name,
      day: date.getDate(),
      done: trained.has(date.getTime()),
      today: date.getTime() === startOfDay(now),
    };
  });
}

export function sessionsThisWeek(sessions: WorkoutSessionLog[]): number {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
  return sessions.filter((s) => Date.parse(s.date) >= monday).length;
}

/** Maior carga já registrada no exercício, ou null se ele nunca foi feito. */
export function bestWeight(sessions: WorkoutSessionLog[], exerciseId: string): number | null {
  let best: number | null = null;
  for (const s of sessions) {
    for (const e of s.exercises) {
      if (e.exerciseId === exerciseId) best = Math.max(best ?? 0, e.maxWeight);
    }
  }
  return best;
}

export function lastWeight(sessions: WorkoutSessionLog[], exerciseId: string): number | null {
  for (let i = sessions.length - 1; i >= 0; i -= 1) {
    const found = sessions[i].exercises.find((e) => e.exerciseId === exerciseId);
    if (found) return found.maxWeight;
  }
  return null;
}

export const BODY_FIELDS = [
  { key: 'age', label: 'Idade', min: 12, max: 110 },
  { key: 'heightCm', label: 'Altura (cm)', min: 100, max: 250 },
  { key: 'weightKg', label: 'Peso (kg)', min: 20, max: 400 },
  { key: 'bodyFatPct', label: 'Gordura (%)', min: 1, max: 80 },
  { key: 'musclePct', label: 'Massa muscular (%)', min: 1, max: 95 },
] as const;

const filled = (profile: UserProfile, fields: readonly (typeof BODY_FIELDS)[number][]) =>
  fields.every((f) => profile[f.key] >= f.min && profile[f.key] <= f.max);

/** Idade e altura informadas. O check-in pede as duas enquanto faltarem. */
export const hasAgeAndHeight = (profile: UserProfile) => filled(profile, BODY_FIELDS.slice(0, 2));

/** Todos os dados do corpo que o treino usa. */
export const hasBodyData = (profile: UserProfile) => filled(profile, BODY_FIELDS);

/** Ainda no plano de exemplo e sem treinos: o primeiro treino precisa ser gerado com os dados da pessoa. */
export const needsFirstPlan = (space: UserDataSpace) =>
  space.activePlan.id === DEFAULT_PLAN.id && !space.sessions.length;
