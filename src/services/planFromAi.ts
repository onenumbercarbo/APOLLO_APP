import type { WorkoutDay, WorkoutPlan } from '../types/apollo';

/** Converte a resposta da IA em um plano completo, preenchendo o que faltar. */
export function planFromAi(raw: unknown, modelUsed: string): WorkoutPlan {
  const plan = (raw ?? {}) as Partial<WorkoutPlan>;
  const stamp = Date.now();
  const days: WorkoutDay[] = (Array.isArray(plan.days) ? plan.days : [])
    .map((day, idx) => {
      const code = String(day.code || String.fromCharCode(65 + idx));
      return {
        id: `day-${stamp}-${idx}`,
        code,
        title: String(day.title || `Treino ${code}`),
        focus: String(day.focus || ''),
        estimatedMinutes: Number(day.estimatedMinutes) || 50,
        exercises: (Array.isArray(day.exercises) ? day.exercises : [])
          .filter((ex) => ex?.name)
          .map((ex) => ({
            exerciseId: String(ex.exerciseId || ex.name),
            name: String(ex.name),
            muscleGroup: String(ex.muscleGroup || 'Geral'),
            targetSets: Math.min(Math.max(Math.round(Number(ex.targetSets)) || 3, 1), 10),
            targetReps: String(ex.targetReps || '10-12'),
            restSeconds: Number(ex.restSeconds) || 75,
            suggestedWeight: Number(ex.suggestedWeight) || 0,
            ...(ex.notes ? { notes: String(ex.notes) } : {}),
          })),
      };
    })
    .filter((day) => day.exercises.length > 0);

  if (days.length === 0) throw new Error('A IA devolveu uma resposta incompleta. Tente gerar de novo.');

  const splitType = String(plan.splitType || `${days.length} dias`);
  return {
    id: `plan-${stamp}`,
    name: String(plan.name || `Plano ${splitType}`),
    createdAt: new Date().toISOString(),
    rationale: String(plan.rationale || ''),
    splitType,
    modelUsed,
    days,
  };
}
