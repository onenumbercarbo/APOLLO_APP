import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import type {
  AppUserAccount,
  GeminiModelId,
  UserDataSpace,
  UserProfile,
  UserRole,
  WorkoutDay,
  WorkoutPlan,
} from '../types/apollo';

interface AppsScriptBaseResponse {
  ok: boolean;
  error?: string;
  message?: string;
}

export interface ServerSettings {
  selectedModel: GeminiModelId;
  checkInIntervalDays: number;
}

export interface AuthSessionResponse {
  ok: true;
  sessionToken?: string;
  expiresAt: string;
  user: AppUserAccount;
  userData: UserDataSpace | null;
  settings: ServerSettings;
  users?: AppUserAccount[];
}

async function postToAppsScript<T extends AppsScriptBaseResponse>(
  url: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const cleanUrl = url.trim();
  if (!cleanUrl) {
    throw new Error('URL do servidor Google Apps Script não configurada.');
  }

  // Usa text/plain para evitar preflight CORS com Google Apps Script
  const response = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Erro HTTP ${response.status} ao comunicar com o servidor.`);
  }

  const data = (await response.json()) as T;
  if (!data.ok) {
    throw new Error(data.error || 'O servidor retornou um erro.');
  }
  return data;
}

export async function pingAppsScript(url: string): Promise<{
  ok: boolean;
  authMode?: string;
  hasGeminiKey: boolean;
  message: string;
}> {
  const data = await postToAppsScript<{
    ok: boolean;
    authMode?: string;
    hasGeminiKey?: boolean;
    message?: string;
  }>(url, { action: 'ping' });

  return {
    ok: true,
    authMode: data.authMode,
    hasGeminiKey: Boolean(data.hasGeminiKey),
    message: data.message || 'Conexão validada com sucesso!',
  };
}

export async function loginViaServer(
  url: string,
  username: string,
  password: string,
): Promise<AuthSessionResponse> {
  return postToAppsScript<AuthSessionResponse>(url, {
    action: 'login',
    username,
    password,
  });
}

export async function resumeSessionViaServer(
  url: string,
  sessionToken: string,
): Promise<AuthSessionResponse> {
  return postToAppsScript<AuthSessionResponse>(url, {
    action: 'resume_session',
    sessionToken,
  });
}

export async function logoutViaServer(
  url: string,
  sessionToken: string,
): Promise<void> {
  try {
    await postToAppsScript<{ ok: boolean }>(url, {
      action: 'logout',
      sessionToken,
    });
  } catch {
    // Mesmo se offline, encerra sessão local
  }
}

export async function saveUserDataViaServer(
  url: string,
  sessionToken: string,
  userData: UserDataSpace,
): Promise<{ updatedAt: string; expiresAt: string }> {
  const data = await postToAppsScript<{
    ok: boolean;
    updatedAt: string;
    expiresAt: string;
  }>(url, {
    action: 'save_user_data',
    sessionToken,
    userData,
  });
  return { updatedAt: data.updatedAt, expiresAt: data.expiresAt };
}

export async function generateWorkoutViaServer(
  url: string,
  sessionToken: string,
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
    sessionToken,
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
    throw new Error('O servidor não retornou dias de treino válidos.');
  }

  return {
    id: `plan-gas-${Date.now()}`,
    name: parsed.name || `Plano Apollo • ${parsed.splitType || `${days.length} dias`}`,
    createdAt: new Date().toISOString(),
    rationale: parsed.rationale || 'Plano personalizado gerado via servidor Apollo.',
    splitType: parsed.splitType || `${days.length} dias`,
    modelUsed: data.modelUsed || modelId,
    days,
  };
}

// ---- Rotas exclusivas de Admin (validadas no servidor) ----
export async function adminCreateUserViaServer(
  url: string,
  sessionToken: string,
  input: { name: string; username: string; password: string; role: UserRole },
): Promise<AppUserAccount[]> {
  const data = await postToAppsScript<{ ok: boolean; users: AppUserAccount[] }>(
    url,
    { action: 'admin_create_user', sessionToken, ...input },
  );
  return data.users;
}

export async function adminUpdateUserViaServer(
  url: string,
  sessionToken: string,
  input: {
    userId: string;
    name: string;
    username: string;
    password?: string;
    role: UserRole;
  },
): Promise<AppUserAccount[]> {
  const data = await postToAppsScript<{ ok: boolean; users: AppUserAccount[] }>(
    url,
    { action: 'admin_update_user', sessionToken, ...input },
  );
  return data.users;
}

export async function adminToggleUserViaServer(
  url: string,
  sessionToken: string,
  userId: string,
): Promise<AppUserAccount[]> {
  const data = await postToAppsScript<{ ok: boolean; users: AppUserAccount[] }>(
    url,
    { action: 'admin_toggle_user', sessionToken, userId },
  );
  return data.users;
}

export async function adminDeleteUserViaServer(
  url: string,
  sessionToken: string,
  userId: string,
): Promise<AppUserAccount[]> {
  const data = await postToAppsScript<{ ok: boolean; users: AppUserAccount[] }>(
    url,
    { action: 'admin_delete_user', sessionToken, userId },
  );
  return data.users;
}

export async function adminUpdateSettingsViaServer(
  url: string,
  sessionToken: string,
  patch: Partial<ServerSettings>,
): Promise<ServerSettings> {
  const data = await postToAppsScript<{ ok: boolean; settings: ServerSettings }>(
    url,
    { action: 'admin_update_settings', sessionToken, ...patch },
  );
  return data.settings;
}

export async function adminTestGeminiViaServer(
  url: string,
  sessionToken: string,
  modelId: GeminiModelId,
): Promise<{ ok: boolean; message: string }> {
  const data = await postToAppsScript<{ ok: boolean; message?: string }>(url, {
    action: 'admin_test_gemini',
    sessionToken,
    modelId,
  });
  return { ok: true, message: data.message || 'Gemini validado no servidor!' };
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

/** Gera link contendo apenas a URL pública do servidor (sem tokens nem senhas!) */
export function buildServerUrlLink(url: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  if (url.trim()) params.set('gas', encodeBase64Url(url.trim()));
  return `${base}?${params.toString()}`;
}

/** Lê e limpa ?gas=... da barra de endereços */
export function consumeDeviceConnectParams(): { appsScriptUrl?: string } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const gas = params.get('gas');
    if (!gas) return null;
    const appsScriptUrl = decodeBase64Url(gas);
    params.delete('gas');
    params.delete('t');
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    return { appsScriptUrl };
  } catch {
    return null;
  }
}
