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

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(value: string): string {
  const pad = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Gera link privado para conectar rapidamente outro aparelho ao mesmo servidor Apps Script */
export function buildDeviceConnectLink(url: string, token: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  if (url.trim()) params.set('gas', encodeBase64Url(url.trim()));
  if (token.trim()) params.set('t', encodeBase64Url(token.trim()));
  return `${base}?${params.toString()}`;
}

/** Lê e limpa imediatamente parâmetros de conexão da barra de endereços */
export function consumeDeviceConnectParams(): {
  appsScriptUrl?: string;
  appsScriptToken?: string;
} | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const gas = params.get('gas');
    const t = params.get('t');
    if (!gas && !t) return null;

    const result: { appsScriptUrl?: string; appsScriptToken?: string } = {};
    if (gas) result.appsScriptUrl = decodeBase64Url(gas);
    if (t) result.appsScriptToken = decodeBase64Url(t);

    params.delete('gas');
    params.delete('t');
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    return result;
  } catch {
    return null;
  }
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
