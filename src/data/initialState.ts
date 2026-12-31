import type { ApolloState, BodyCheckIn, WorkoutPlan, WorkoutSessionLog } from '../types/apollo';

export const DEFAULT_PLAN: WorkoutPlan = {
  id: 'plan-abcd-hypertrophy',
  name: 'Apollo Hypertrophy • ABCD',
  createdAt: new Date(Date.now() - 28 * 86400000).toISOString(),
  rationale:
    'Divisão ABCD estruturada para hipertrofia com estímulo moderado/alto, foco em progressão de carga semanal e recuperação adequada entre grandes grupamentos.',
  splitType: 'ABCD',
  modelUsed: 'gemini-helium',
  days: [
    {
      id: 'day-a',
      code: 'A',
      title: 'Peito e Tríceps',
      focus: 'Empurrar horizontal + tríceps',
      estimatedMinutes: 55,
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          name: 'Supino Reto com Barra',
          muscleGroup: 'Peito',
          secondaryMuscles: ['Tríceps', 'Ombros'],
          targetSets: 4,
          targetReps: '8-10',
          restSeconds: 90,
          suggestedWeight: 72.5,
          notes: 'Priorize progressão de +2,5 kg quando completar 4x10.',
        },
        {
          exerciseId: 'supino-inclinado-halteres',
          name: 'Supino Inclinado com Halteres',
          muscleGroup: 'Peito',
          secondaryMuscles: ['Ombros'],
          targetSets: 3,
          targetReps: '10-12',
          restSeconds: 90,
          suggestedWeight: 24,
        },
        {
          exerciseId: 'crucifixo-polia',
          name: 'Crucifixo na Polia (Crossover)',
          muscleGroup: 'Peito',
          targetSets: 3,
          targetReps: '12-15',
          restSeconds: 60,
          suggestedWeight: 18,
        },
        {
          exerciseId: 'triceps-corda',
          name: 'Tríceps Corda na Polia',
          muscleGroup: 'Tríceps',
          targetSets: 4,
          targetReps: '12',
          restSeconds: 60,
          suggestedWeight: 27.5,
        },
        {
          exerciseId: 'triceps-testa-halteres',
          name: 'Tríceps Testa com Halteres',
          muscleGroup: 'Tríceps',
          targetSets: 3,
          targetReps: '10-12',
          restSeconds: 60,
          suggestedWeight: 12,
        },
      ],
    },
    {
      id: 'day-b',
      code: 'B',
      title: 'Costas e Bíceps',
      focus: 'Puxadas verticais/horizontais + bíceps',
      estimatedMinutes: 55,
      exercises: [
        {
          exerciseId: 'puxada-frontal',
          name: 'Puxada Frontal Aberta',
          muscleGroup: 'Costas',
          targetSets: 4,
          targetReps: '8-12',
          restSeconds: 90,
          suggestedWeight: 60,
        },
        {
          exerciseId: 'remada-curvada',
          name: 'Remada Curvada com Barra',
          muscleGroup: 'Costas',
          targetSets: 4,
          targetReps: '8-10',
          restSeconds: 90,
          suggestedWeight: 62.5,
        },
        {
          exerciseId: 'remada-baixa-triangulo',
          name: 'Remada Baixa com Triângulo',
          muscleGroup: 'Costas',
          targetSets: 3,
          targetReps: '10-12',
          restSeconds: 75,
          suggestedWeight: 55,
        },
        {
          exerciseId: 'rosca-direta-barra',
          name: 'Rosca Direta com Barra W',
          muscleGroup: 'Bíceps',
          targetSets: 3,
          targetReps: '10-12',
          restSeconds: 60,
          suggestedWeight: 28,
        },
        {
          exerciseId: 'rosca-martelo',
          name: 'Rosca Martelo com Halteres',
          muscleGroup: 'Bíceps',
          targetSets: 3,
          targetReps: '10-12',
          restSeconds: 60,
          suggestedWeight: 14,
        },
      ],
    },
    {
      id: 'day-c',
      code: 'C',
      title: 'Pernas Completas',
      focus: 'Quadríceps, posterior e panturrilhas',
      estimatedMinutes: 60,
      exercises: [
        {
          exerciseId: 'agachamento-livre',
          name: 'Agachamento Livre com Barra',
          muscleGroup: 'Pernas',
          targetSets: 4,
          targetReps: '8-10',
          restSeconds: 120,
          suggestedWeight: 85,
        },
        {
          exerciseId: 'leg-press-45',
          name: 'Leg Press 45°',
          muscleGroup: 'Pernas',
          targetSets: 4,
          targetReps: '10-12',
          restSeconds: 90,
          suggestedWeight: 190,
        },
        {
          exerciseId: 'stiff-barra',
          name: 'Stiff com Barra',
          muscleGroup: 'Pernas',
          targetSets: 4,
          targetReps: '10-12',
          restSeconds: 90,
          suggestedWeight: 65,
        },
        {
          exerciseId: 'cadeira-extensora',
          name: 'Cadeira Extensora',
          muscleGroup: 'Pernas',
          targetSets: 3,
          targetReps: '12-15',
          restSeconds: 60,
          suggestedWeight: 55,
        },
        {
          exerciseId: 'mesa-flexora',
          name: 'Mesa Flexora',
          muscleGroup: 'Pernas',
          targetSets: 3,
          targetReps: '12-15',
          restSeconds: 60,
          suggestedWeight: 40,
        },
        {
          exerciseId: 'panturrilha-pe',
          name: 'Panturrilha em Pé',
          muscleGroup: 'Pernas',
          targetSets: 4,
          targetReps: '15-20',
          restSeconds: 45,
          suggestedWeight: 60,
        },
      ],
    },
    {
      id: 'day-d',
      code: 'D',
      title: 'Ombros e Abdômen',
      focus: 'Deltoides completos + estabilidade de core',
      estimatedMinutes: 48,
      exercises: [
        {
          exerciseId: 'desenvolvimento-halteres',
          name: 'Desenvolvimento com Halteres',
          muscleGroup: 'Ombros',
          targetSets: 4,
          targetReps: '8-12',
          restSeconds: 90,
          suggestedWeight: 22,
        },
        {
          exerciseId: 'elevacao-lateral',
          name: 'Elevação Lateral com Halteres',
          muscleGroup: 'Ombros',
          targetSets: 4,
          targetReps: '12-15',
          restSeconds: 60,
          suggestedWeight: 10,
        },
        {
          exerciseId: 'face-pull',
          name: 'Face Pull na Polia',
          muscleGroup: 'Ombros',
          targetSets: 3,
          targetReps: '12-15',
          restSeconds: 60,
          suggestedWeight: 20,
        },
        {
          exerciseId: 'prancha-isometrica',
          name: 'Prancha Abdominal',
          muscleGroup: 'Abdômen',
          targetSets: 3,
          targetReps: '45s',
          restSeconds: 45,
          suggestedWeight: 0,
        },
        {
          exerciseId: 'abdominal-infra-banco',
          name: 'Abdominal Infra no Banco',
          muscleGroup: 'Abdômen',
          targetSets: 3,
          targetReps: '15',
          restSeconds: 45,
          suggestedWeight: 0,
        },
      ],
    },
  ],
};

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export const INITIAL_CHECK_INS: BodyCheckIn[] = [
  { id: 'ci-1', date: daysAgoIso(77), weightKg: 81.2, bodyFatPct: 18.8, musclePct: 40.4 },
  { id: 'ci-2', date: daysAgoIso(63), weightKg: 80.5, bodyFatPct: 18.1, musclePct: 40.9 },
  { id: 'ci-3', date: daysAgoIso(49), weightKg: 79.9, bodyFatPct: 17.5, musclePct: 41.4 },
  { id: 'ci-4', date: daysAgoIso(35), weightKg: 79.6, bodyFatPct: 17.0, musclePct: 41.9 },
  { id: 'ci-5', date: daysAgoIso(18), weightKg: 78.4, bodyFatPct: 16.2, musclePct: 42.8 },
];

function makeSession(
  id: string,
  daysAgo: number,
  dayId: string,
  dayCode: string,
  dayTitle: string,
  durationMinutes: number,
  bench: number,
  squat: number,
  row: number,
  ohp: number,
): WorkoutSessionLog {
  if (dayCode === 'A') {
    const sets = [1, 2, 3, 4].map((n) => ({
      setNumber: n,
      previousWeight: bench - 2.5,
      weight: n >= 3 ? bench + 2.5 : bench,
      reps: n >= 3 ? 8 : 10,
      completed: true,
    }));
    const vol = sets.reduce((s, x) => s + x.weight * x.reps, 0) + 24 * 30 + 27.5 * 48;
    return {
      id,
      date: daysAgoIso(daysAgo),
      dayId,
      dayCode,
      dayTitle,
      durationMinutes,
      totalVolume: Math.round(vol),
      exercises: [
        {
          exerciseId: 'supino-reto-barra',
          name: 'Supino Reto com Barra',
          maxWeight: bench + 2.5,
          totalVolume: sets.reduce((s, x) => s + x.weight * x.reps, 0),
          sets,
        },
        {
          exerciseId: 'supino-inclinado-halteres',
          name: 'Supino Inclinado com Halteres',
          maxWeight: 24,
          totalVolume: 720,
          sets: [
            { setNumber: 1, previousWeight: 22, weight: 24, reps: 10, completed: true },
            { setNumber: 2, previousWeight: 22, weight: 24, reps: 10, completed: true },
            { setNumber: 3, previousWeight: 22, weight: 24, reps: 10, completed: true },
          ],
        },
      ],
    };
  }
  if (dayCode === 'B') {
    const sets = [1, 2, 3, 4].map((n) => ({
      setNumber: n,
      previousWeight: row - 2.5,
      weight: row,
      reps: 10,
      completed: true,
    }));
    return {
      id,
      date: daysAgoIso(daysAgo),
      dayId,
      dayCode,
      dayTitle,
      durationMinutes,
      totalVolume: Math.round(row * 40 + 60 * 32 + 28 * 30),
      exercises: [
        {
          exerciseId: 'remada-curvada',
          name: 'Remada Curvada com Barra',
          maxWeight: row,
          totalVolume: row * 40,
          sets,
        },
      ],
    };
  }
  if (dayCode === 'C') {
    const sets = [1, 2, 3, 4].map((n) => ({
      setNumber: n,
      previousWeight: squat - 5,
      weight: squat,
      reps: 9,
      completed: true,
    }));
    return {
      id,
      date: daysAgoIso(daysAgo),
      dayId,
      dayCode,
      dayTitle,
      durationMinutes,
      totalVolume: Math.round(squat * 36 + 190 * 40),
      exercises: [
        {
          exerciseId: 'agachamento-livre',
          name: 'Agachamento Livre com Barra',
          maxWeight: squat,
          totalVolume: squat * 36,
          sets,
        },
      ],
    };
  }
  const sets = [1, 2, 3, 4].map((n) => ({
    setNumber: n,
    previousWeight: ohp - 2,
    weight: ohp,
    reps: 10,
    completed: true,
  }));
  return {
    id,
    date: daysAgoIso(daysAgo),
    dayId,
    dayCode,
    dayTitle,
    durationMinutes,
    totalVolume: Math.round(ohp * 40 + 10 * 52),
    exercises: [
      {
        exerciseId: 'desenvolvimento-halteres',
        name: 'Desenvolvimento com Halteres',
        maxWeight: ohp,
        totalVolume: ohp * 40,
        sets,
      },
    ],
  };
}

export const INITIAL_SESSIONS: WorkoutSessionLog[] = [
  makeSession('sess-1', 42, 'day-a', 'A', 'Peito e Tríceps', 52, 60, 70, 50, 18),
  makeSession('sess-2', 35, 'day-a', 'A', 'Peito e Tríceps', 54, 62.5, 72.5, 52.5, 18),
  makeSession('sess-3', 31, 'day-c', 'C', 'Pernas Completas', 58, 65, 75, 55, 20),
  makeSession('sess-4', 28, 'day-a', 'A', 'Peito e Tríceps', 53, 65, 77.5, 55, 20),
  makeSession('sess-5', 22, 'day-b', 'B', 'Costas e Bíceps', 56, 67.5, 80, 57.5, 20),
  makeSession('sess-6', 18, 'day-a', 'A', 'Peito e Tríceps', 55, 67.5, 80, 57.5, 20),
  makeSession('sess-7', 14, 'day-c', 'C', 'Pernas Completas', 61, 70, 82.5, 60, 22),
  makeSession('sess-8', 11, 'day-a', 'A', 'Peito e Tríceps', 54, 70, 82.5, 60, 22),
  makeSession('sess-9', 7, 'day-b', 'B', 'Costas e Bíceps', 55, 70, 85, 62.5, 22),
  makeSession('sess-10', 5, 'day-d', 'D', 'Ombros e Abdômen', 47, 72.5, 85, 62.5, 22),
  makeSession('sess-11', 3, 'day-a', 'A', 'Peito e Tríceps', 56, 72.5, 85, 62.5, 22),
];

export const INITIAL_STATE: ApolloState = {
  profile: {
    name: 'Lucas Silva',
    sex: 'masculino',
    age: 28,
    heightCm: 178,
    weightKg: 78.4,
    bodyFatPct: 16.2,
    musclePct: 42.8,
    goal: 'hipertrofia',
    daysPerWeek: 4,
    level: 'intermediario',
  },
  admin: {
    apiKey: '',
    selectedModel: 'gemini-helium',
    checkInIntervalDays: 14,
    theme: 'dark',
    appsScriptUrl: '',
    appsScriptToken: '',
  },
  activePlan: DEFAULT_PLAN,
  checkIns: INITIAL_CHECK_INS,
  sessions: INITIAL_SESSIONS,
  lastCheckInPromptDismissedAt: null,
  nextDayIndex: 0,
  users: [
    {
      id: 'user-admin',
      username: 'admin',
      name: 'Lucas Silva',
      role: 'admin',
      password: 'apollo2026',
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      active: true,
    },
  ],
  currentUserId: null,
  userDataById: {
    'user-admin': {
      profile: {
        name: 'Lucas Silva',
        sex: 'masculino',
        age: 28,
        heightCm: 178,
        weightKg: 78.4,
        bodyFatPct: 16.2,
        musclePct: 42.8,
        goal: 'hipertrofia',
        daysPerWeek: 4,
        level: 'intermediario',
      },
      activePlan: DEFAULT_PLAN,
      checkIns: INITIAL_CHECK_INS,
      sessions: INITIAL_SESSIONS,
      lastCheckInPromptDismissedAt: null,
      nextDayIndex: 0,
    },
  },
};
