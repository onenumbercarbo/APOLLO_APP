import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import type {
  GeminiModelId,
  UserProfile,
  WorkoutDay,
  WorkoutPlan,
} from '../types/apollo';

export interface GeminiModelInfo {
  id: GeminiModelId;
  label: string;
  badge: string;
  cost: string;
  speed: string;
  description: string;
}

export const GEMINI_MODELS: GeminiModelInfo[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    badge: 'Padrão recomendado',
    cost: '$1,50 / $7,50 por 1M tokens',
    speed: 'Rápida',
    description:
      'Melhor equilíbrio entre assertividade na prescrição de treinos, velocidade e custo-benefício. Ideal para geração e recalibração semanal.',
  },
  {
    id: 'gemini-4-neon',
    label: 'Gemini 4 Neon',
    badge: 'Máxima precisão',
    cost: '$3,00 / $15,00 por 1M tokens',
    speed: 'Moderada',
    description:
      'Raciocínio avançado para periodizações mais detalhadas, analisando histórico completo de cargas e composição corporal.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    badge: 'Ultra econômico',
    cost: '$0,30 / $2,50 por 1M tokens',
    speed: 'Muito rápida',
    description:
      'Ótima opção para respostas instantâneas, substituições rápidas de exercícios e ajustes simples de rotina.',
  },
];

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function testGeminiConnection(
  apiKey: string,
  modelId: GeminiModelId,
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) {
    return { ok: false, message: 'Informe uma chave da API Gemini antes de testar.' };
  }
  try {
    const res = await fetch(
      `${GEMINI_ENDPOINT}/${encodeURIComponent(modelId)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          contents: [
            { parts: [{ text: 'Responda apenas: OK' }] },
          ],
          generationConfig: { maxOutputTokens: 10 },
        }),
      },
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = err?.error?.message || `HTTP ${res.status}`;
      return { ok: false, message: `Falha ao conectar (${msg}).` };
    }
    return { ok: true, message: `Conexão validada com ${modelId}!` };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? `Erro de rede: ${error.message}`
          : 'Não foi possível conectar à API Gemini.',
    };
  }
}

export async function generateWorkoutWithGemini(
  profile: UserProfile,
  apiKey: string,
  modelId: GeminiModelId,
): Promise<WorkoutPlan> {
  const catalogIds = EXERCISE_CATALOG.map((e) => ({
    id: e.id,
    name: e.name,
    muscleGroup: e.muscleGroup,
  }));

  const goalLabel: Record<UserProfile['goal'], string> = {
    hipertrofia: 'Hipertrofia (ganho de massa muscular)',
    emagrecimento: 'Emagrecimento e preservação muscular',
    forca: 'Ganho de força máxima',
    resistencia: 'Resistência muscular e condicionamento',
  };

  const selectedGoals =
    profile.goals && profile.goals.length > 0 ? profile.goals : [profile.goal];
  const goalsText = selectedGoals.map((g) => goalLabel[g]).join(' + ');

  const prompt = `Você é um treinador de musculação especialista em fisiologia do exercício.
Crie um plano de treino semanal altamente assertivo para o seguinte perfil:
- Sexo: ${profile.sex}
- Idade: ${profile.age} anos
- Altura: ${profile.heightCm} cm
- Peso atual: ${profile.weightKg} kg${profile.bmi !== undefined ? `\n- IMC: ${profile.bmi}` : ''}
- Gordura (%): ${profile.bodyFatPct}%${profile.fatWeightKg !== undefined ? `\n- Peso da gordura: ${profile.fatWeightKg} kg` : ''}${profile.skeletalMusclePct !== undefined ? `\n- Massa muscular esquelética (%): ${profile.skeletalMusclePct}%` : ''}${profile.skeletalMuscleWeightKg !== undefined ? `\n- Peso da massa muscular esquelética: ${profile.skeletalMuscleWeightKg} kg` : ''}
- Registro de massa muscular (%): ${profile.musclePct}%${profile.muscleWeightKg !== undefined ? `\n- Peso da massa muscular: ${profile.muscleWeightKg} kg` : ''}${profile.waterPct !== undefined ? `\n- Água corporal (%): ${profile.waterPct}%` : ''}${profile.waterWeightKg !== undefined ? `\n- Peso da água: ${profile.waterWeightKg} kg` : ''}${profile.visceralFat !== undefined ? `\n- Gordura visceral: ${profile.visceralFat}` : ''}
- Objetivos principais: ${goalsText}
- Dias disponíveis por semana: ${profile.daysPerWeek}
- Nível de experiência: ${profile.level}

Use preferencialmente os exercícios deste catálogo (respeitando exatamente o "id" quando usar um deles):
${JSON.stringify(catalogIds)}

Retorne EXCLUSIVAMENTE um JSON válido com este formato exato (em português do Brasil):
{
  "name": "Nome curto do plano",
  "splitType": "Ex: ABC, ABCD, ABCDE ou ABCDEF",
  "rationale": "Justificativa objetiva de 2 frases explicando por que este treino é assertivo para o perfil e objetivos.",
  "days": [
    {
      "code": "A",
      "title": "Título do treino (ex: Peito e Tríceps)",
      "focus": "Foco principal",
      "estimatedMinutes": 55,
      "exercises": [
        {
          "exerciseId": "id-do-catalogo",
          "name": "Nome do exercício",
          "muscleGroup": "Peito",
          "targetSets": 4,
          "targetReps": "8-10",
          "restSeconds": 90,
          "suggestedWeight": 40,
          "notes": "Dica curta de progressão"
        }
      ]
    }
  ]
}
Crie exatamente ${Math.min(Math.max(profile.daysPerWeek, 2), 7)} dias de treino (se 6 ou 7 dias, inclua ao menos 1 dia de recuperação ativa/core/mobilidade para evitar overtraining), cada um com 4 a 6 exercícios.`;

  const response = await fetch(
    `${GEMINI_ENDPOINT}/${encodeURIComponent(modelId)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro na API Gemini (HTTP ${response.status})`);
  }

  const data = await response.json();
  const rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawText) {
    throw new Error('A API Gemini retornou uma resposta vazia.');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  const parsed = JSON.parse(cleaned);

  const days: WorkoutDay[] = (parsed.days || []).map((day: WorkoutDay, idx: number) => ({
    id: `day-${Date.now()}-${idx}`,
    code: day.code || String.fromCharCode(65 + idx),
    title: day.title || `Treino ${String.fromCharCode(65 + idx)}`,
    focus: day.focus || 'Treino equilibrado',
    estimatedMinutes: Number(day.estimatedMinutes) || 50,
    exercises: (day.exercises || []).map((ex) => ({
      exerciseId: ex.exerciseId || 'supino-reto-barra',
      name: ex.name,
      muscleGroup: ex.muscleGroup || 'Geral',
      targetSets: Number(ex.targetSets) || 3,
      targetReps: String(ex.targetReps || '10-12'),
      restSeconds: Number(ex.restSeconds) || 75,
      suggestedWeight: Number(ex.suggestedWeight) || 0,
      notes: ex.notes,
    })),
  }));

  if (days.length === 0) {
    throw new Error('Nenhum dia de treino foi retornado pela IA.');
  }

  return {
    id: `plan-${Date.now()}`,
    name: parsed.name || `Plano Apollo • ${parsed.splitType || `${days.length} dias`}`,
    createdAt: new Date().toISOString(),
    rationale: parsed.rationale || 'Plano personalizado gerado com Gemini.',
    splitType: parsed.splitType || `${days.length} dias`,
    modelUsed: modelId,
    days,
  };
}

/** Smart local generator for testing on GitHub Pages without an API key */
export function generateLocalDemoPlan(profile: UserProfile): WorkoutPlan {
  const factor =
    profile.sex === 'feminino'
      ? profile.level === 'avancado'
        ? 0.85
        : profile.level === 'intermediario'
          ? 0.7
          : 0.5
      : profile.level === 'avancado'
        ? 1.15
        : profile.level === 'intermediario'
          ? 0.95
          : 0.65;

  const repRange =
    profile.goal === 'forca'
      ? '5-6'
      : profile.goal === 'resistencia'
        ? '15-18'
        : profile.goal === 'emagrecimento'
          ? '12-15'
          : '8-12';

  const rest = profile.goal === 'forca' ? 120 : profile.goal === 'resistencia' ? 45 : 75;
  const sets = profile.goal === 'forca' ? 4 : profile.level === 'iniciante' ? 3 : 4;
  const round25 = (n: number) => Math.max(0, Math.round(n / 2.5) * 2.5);

  const dayTemplates: WorkoutDay[] = [
    {
      id: `demo-a-${Date.now()}`,
      code: 'A',
      title: 'Peito e Tríceps',
      focus: 'Empurrar horizontal + tríceps',
      estimatedMinutes: 52,
      exercises: [
        { exerciseId: 'supino-reto-barra', name: 'Supino Reto com Barra', muscleGroup: 'Peito', targetSets: sets, targetReps: repRange, restSeconds: rest, suggestedWeight: round25(profile.weightKg * 0.85 * factor) },
        { exerciseId: 'supino-inclinado-halteres', name: 'Supino Inclinado com Halteres', muscleGroup: 'Peito', targetSets: 3, targetReps: repRange, restSeconds: rest, suggestedWeight: round25(24 * factor) },
        { exerciseId: 'crucifixo-polia', name: 'Crucifixo na Polia (Crossover)', muscleGroup: 'Peito', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(18 * factor) },
        { exerciseId: 'triceps-corda', name: 'Tríceps Corda na Polia', muscleGroup: 'Tríceps', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(26 * factor) },
        { exerciseId: 'triceps-testa-halteres', name: 'Tríceps Testa com Halteres', muscleGroup: 'Tríceps', targetSets: 3, targetReps: '10-12', restSeconds: 60, suggestedWeight: round25(12 * factor) },
      ],
    },
    {
      id: `demo-b-${Date.now()}`,
      code: 'B',
      title: 'Costas e Bíceps',
      focus: 'Puxadas e remadas + bíceps',
      estimatedMinutes: 54,
      exercises: [
        { exerciseId: 'puxada-frontal', name: 'Puxada Frontal Aberta', muscleGroup: 'Costas', targetSets: sets, targetReps: repRange, restSeconds: rest, suggestedWeight: round25(profile.weightKg * 0.72 * factor) },
        { exerciseId: 'remada-curvada', name: 'Remada Curvada com Barra', muscleGroup: 'Costas', targetSets: sets, targetReps: repRange, restSeconds: rest, suggestedWeight: round25(profile.weightKg * 0.75 * factor) },
        { exerciseId: 'remada-baixa-triangulo', name: 'Remada Baixa com Triângulo', muscleGroup: 'Costas', targetSets: 3, targetReps: '10-12', restSeconds: 60, suggestedWeight: round25(55 * factor) },
        { exerciseId: 'rosca-direta-barra', name: 'Rosca Direta com Barra W', muscleGroup: 'Bíceps', targetSets: 3, targetReps: '10-12', restSeconds: 60, suggestedWeight: round25(26 * factor) },
        { exerciseId: 'rosca-martelo', name: 'Rosca Martelo com Halteres', muscleGroup: 'Bíceps', targetSets: 3, targetReps: '12', restSeconds: 60, suggestedWeight: round25(14 * factor) },
      ],
    },
    {
      id: `demo-c-${Date.now()}`,
      code: 'C',
      title: 'Pernas Completas',
      focus: 'Quadríceps, posterior e panturrilhas',
      estimatedMinutes: 60,
      exercises: [
        { exerciseId: 'agachamento-livre', name: 'Agachamento Livre com Barra', muscleGroup: 'Pernas', targetSets: sets, targetReps: repRange, restSeconds: Math.max(rest, 90), suggestedWeight: round25(profile.weightKg * 1.05 * factor) },
        { exerciseId: 'leg-press-45', name: 'Leg Press 45°', muscleGroup: 'Pernas', targetSets: 4, targetReps: repRange, restSeconds: 90, suggestedWeight: round25(185 * factor) },
        { exerciseId: 'stiff-barra', name: 'Stiff com Barra', muscleGroup: 'Pernas', targetSets: 4, targetReps: '10-12', restSeconds: 90, suggestedWeight: round25(profile.weightKg * 0.8 * factor) },
        { exerciseId: 'cadeira-extensora', name: 'Cadeira Extensora', muscleGroup: 'Pernas', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(55 * factor) },
        { exerciseId: 'mesa-flexora', name: 'Mesa Flexora', muscleGroup: 'Pernas', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(40 * factor) },
        { exerciseId: 'panturrilha-pe', name: 'Panturrilha em Pé', muscleGroup: 'Pernas', targetSets: 4, targetReps: '15-20', restSeconds: 45, suggestedWeight: round25(55 * factor) },
      ],
    },
    {
      id: `demo-d-${Date.now()}`,
      code: 'D',
      title: 'Ombros e Abdômen',
      focus: 'Deltoides completos + core',
      estimatedMinutes: 46,
      exercises: [
        { exerciseId: 'desenvolvimento-halteres', name: 'Desenvolvimento com Halteres', muscleGroup: 'Ombros', targetSets: sets, targetReps: repRange, restSeconds: rest, suggestedWeight: round25(22 * factor) },
        { exerciseId: 'elevacao-lateral', name: 'Elevação Lateral com Halteres', muscleGroup: 'Ombros', targetSets: 4, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(10 * factor) },
        { exerciseId: 'face-pull', name: 'Face Pull na Polia', muscleGroup: 'Ombros', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(20 * factor) },
        { exerciseId: 'prancha-isometrica', name: 'Prancha Abdominal', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '45s', restSeconds: 45, suggestedWeight: 0 },
        { exerciseId: 'abdominal-infra-banco', name: 'Abdominal Infra no Banco', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '15', restSeconds: 45, suggestedWeight: 0 },
      ],
    },
    {
      id: `demo-e-${Date.now()}`,
      code: 'E',
      title: 'Ênfase Braços e Core',
      focus: 'Bíceps, tríceps e abdômen extra',
      estimatedMinutes: 45,
      exercises: [
        { exerciseId: 'rosca-direta-barra', name: 'Rosca Direta com Barra W', muscleGroup: 'Bíceps', targetSets: 4, targetReps: '10-12', restSeconds: 60, suggestedWeight: round25(28 * factor) },
        { exerciseId: 'triceps-corda', name: 'Tríceps Corda na Polia', muscleGroup: 'Tríceps', targetSets: 4, targetReps: '10-12', restSeconds: 60, suggestedWeight: round25(28 * factor) },
        { exerciseId: 'rosca-martelo', name: 'Rosca Martelo com Halteres', muscleGroup: 'Bíceps', targetSets: 3, targetReps: '12', restSeconds: 60, suggestedWeight: round25(14 * factor) },
        { exerciseId: 'triceps-testa-halteres', name: 'Tríceps Testa com Halteres', muscleGroup: 'Tríceps', targetSets: 3, targetReps: '12', restSeconds: 60, suggestedWeight: round25(12 * factor) },
        { exerciseId: 'prancha-isometrica', name: 'Prancha Abdominal', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '60s', restSeconds: 45, suggestedWeight: 0 },
      ],
    },
    {
      id: `demo-f-${Date.now()}`,
      code: 'F',
      title: 'Posterior & Glúteos',
      focus: 'Ênfase posterior, lombar e core',
      estimatedMinutes: 45,
      exercises: [
        { exerciseId: 'stiff-barra', name: 'Stiff com Barra', muscleGroup: 'Pernas', targetSets: 4, targetReps: '10-12', restSeconds: 90, suggestedWeight: round25(profile.weightKg * 0.72 * factor) },
        { exerciseId: 'mesa-flexora', name: 'Mesa Flexora', muscleGroup: 'Pernas', targetSets: 3, targetReps: '12-15', restSeconds: 60, suggestedWeight: round25(38 * factor) },
        { exerciseId: 'panturrilha-pe', name: 'Panturrilha em Pé', muscleGroup: 'Pernas', targetSets: 4, targetReps: '15-20', restSeconds: 45, suggestedWeight: round25(50 * factor) },
        { exerciseId: 'abdominal-infra-banco', name: 'Abdominal Infra no Banco', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '15', restSeconds: 45, suggestedWeight: 0 },
      ],
    },
    {
      id: `demo-g-${Date.now()}`,
      code: 'G',
      title: 'Recuperação Ativa & Core',
      focus: 'Volume leve, mobilidade e estabilidade',
      estimatedMinutes: 35,
      exercises: [
        { exerciseId: 'face-pull', name: 'Face Pull na Polia', muscleGroup: 'Ombros', targetSets: 3, targetReps: '15', restSeconds: 45, suggestedWeight: round25(15 * factor) },
        { exerciseId: 'elevacao-lateral', name: 'Elevação Lateral com Halteres', muscleGroup: 'Ombros', targetSets: 2, targetReps: '15', restSeconds: 45, suggestedWeight: round25(6 * factor) },
        { exerciseId: 'prancha-isometrica', name: 'Prancha Abdominal', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '45s', restSeconds: 45, suggestedWeight: 0 },
        { exerciseId: 'abdominal-infra-banco', name: 'Abdominal Infra no Banco', muscleGroup: 'Abdômen', targetSets: 3, targetReps: '12', restSeconds: 45, suggestedWeight: 0 },
      ],
    },
  ];

  const count = Math.min(Math.max(profile.daysPerWeek, 2), 7);
  const selectedDays = dayTemplates.slice(0, count);
  const splitName = selectedDays.map((d) => d.code).join('');
  const goalList =
    profile.goals && profile.goals.length > 0 ? profile.goals : [profile.goal];
  const goalsJoined = goalList.join(', ');

  return {
    id: `plan-demo-${Date.now()}`,
    name: `Apollo • ${splitName}`,
    createdAt: new Date().toISOString(),
    rationale: `Plano calculado localmente (Modo Demo) para ${profile.sex}, ${profile.weightKg} kg (${profile.bodyFatPct}% gordura / ${profile.musclePct}% músculo) com foco em: ${goalsJoined}.`,
    splitType: splitName,
    modelUsed: 'modo-demo-local',
    days: selectedDays,
  };
}
