import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import type {
  ApolloState,
  GeminiModelId,
  UserProfile,
  WorkoutDay,
  WorkoutPlan,
} from '../types/apollo';

interface AppsScriptBaseResponse {
  ok: boolean;
  error?: string;
  message?: string;
}

async function postToAppsScript<T extends AppsScriptBaseResponse>(
  url: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const cleanUrl = url.trim();
  if (!cleanUrl) {
    throw new Error('Informe a URL do Web App do Google Apps Script (/exec).');
  }

  // Usa text/plain para evitar preflight CORS com Google Apps Script
  const response = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Erro HTTP ${response.status} ao comunicar com o Apps Script.`);
  }

  const data = (await response.json()) as T;
  if (!data.ok) {
    throw new Error(data.error || 'O Apps Script retornou um erro.');
  }
  return data;
}

export async function pingAppsScript(
  url: string,
  token: string,
): Promise<{
  ok: boolean;
  hasGeminiKey: boolean;
  tokenProtected: boolean;
  message: string;
}> {
  const data = await postToAppsScript<{
    ok: boolean;
    hasGeminiKey?: boolean;
    tokenProtected?: boolean;
    message?: string;
  }>(url, { action: 'ping', token });

  return {
    ok: true,
    hasGeminiKey: Boolean(data.hasGeminiKey),
    tokenProtected: Boolean(data.tokenProtected),
    message: data.message || 'Conexão validada com sucesso!',
  };
}

export async function saveStateToAppsScript(
  url: string,
  token: string,
  state: ApolloState,
): Promise<{ updatedAt: string; spreadsheetUrl?: string }> {
  const data = await postToAppsScript<{
    ok: boolean;
    updatedAt: string;
    spreadsheetUrl?: string;
  }>(url, {
    action: 'save_state',
    token,
    state,
  });

  return {
    updatedAt: data.updatedAt,
    spreadsheetUrl: data.spreadsheetUrl,
  };
}

export async function loadStateFromAppsScript(
  url: string,
  token: string,
): Promise<{ state: Partial<ApolloState> | null; updatedAt?: string }> {
  const data = await postToAppsScript<{
    ok: boolean;
    state: Partial<ApolloState> | null;
    updatedAt?: string;
  }>(url, {
    action: 'load_state',
    token,
  });

  return {
    state: data.state ?? null,
    updatedAt: data.updatedAt,
  };
}

export async function generateWorkoutViaAppsScript(
  url: string,
  token: string,
  profile: UserProfile,
  modelId: GeminiModelId,
): Promise<WorkoutPlan> {
  const catalog = EXERCISE_CATALOG.map((e) => ({
    id: e.id,
    name: e.name,
    muscleGroup: e.muscleGroup,
  }));

  const data = await postToAppsScript<{
    ok: boolean;
    plan: {
      name?: string;
      splitType?: string;
      rationale?: string;
      days?: WorkoutDay[];
    };
    modelUsed?: string;
  }>(url, {
    action: 'generate_workout',
    token,
    profile,
    modelId,
    catalog,
  });

  const parsed = data.plan || {};
  const days: WorkoutDay[] = (parsed.days || []).map((day, idx) => ({
    id: `gas-day-${Date.now()}-${idx}`,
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
    throw new Error('O Apps Script não retornou dias de treino válidos.');
  }

  return {
    id: `plan-gas-${Date.now()}`,
    name: parsed.name || `Plano Apollo • ${parsed.splitType || `${days.length} dias`}`,
    createdAt: new Date().toISOString(),
    rationale: parsed.rationale || 'Plano personalizado gerado via Google Apps Script.',
    splitType: parsed.splitType || `${days.length} dias`,
    modelUsed: data.modelUsed || modelId,
    days,
  };
}
