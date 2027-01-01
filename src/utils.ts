import type { MovementPattern, UserGoal, WorkoutSessionLog } from './types/apollo';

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

/** Ilustração do exercício, quando existe uma no app. */
export function exerciseImage(name: string, pattern?: MovementPattern, muscleGroup = ''): string | null {
  const lower = name.toLowerCase();
  const group = muscleGroup.toLowerCase();
  const img = (file: string) => `${import.meta.env.BASE_URL}exercises/${file}.jpg`;
  if (lower.includes('inclinado') && group.includes('peito')) return img('incline_press');
  if (lower.includes('desenvolvimento') || (pattern === 'press' && group.includes('ombro'))) return img('overhead_press');
  if (lower.includes('crucifixo') || lower.includes('crossover') || (pattern === 'fly' && group.includes('peito'))) return img('fly');
  if (pattern === 'incline_press') return img('incline_press');
  if (pattern === 'press') return img('press');
  if (pattern === 'pull' && !/tr[ií]ceps/.test(group)) return img('pull');
  if (pattern === 'row') return img('row');
  if (pattern === 'shrug') return img('shrug');
  if (pattern === 'raise') return img('lateral_raise');
  if (pattern === 'curl' && /b[ií]ceps/.test(group)) return img('curl');
  return null;
}
