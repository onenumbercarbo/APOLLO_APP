import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import type {
  AppSettings,
  AppUserAccount,
  DeviceSession,
  MealAnalysis,
  SecurityEvent,
  UserDataSpace,
  UserProfile,
  UserRole,
  WorkoutPlan,
} from '../types/apollo';
import { planFromAi } from './planFromAi';

/** Erro vindo do servidor. `code` diz ao app como reagir (ex.: AUTH = sessão terminou). */
export class ServerError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

export interface SessionResponse {
  sessionToken?: string;
  expiresAt: string;
  mustChangePassword: boolean;
  user: AppUserAccount;
  userData: UserDataSpace | null;
  settings: AppSettings;
  users?: AppUserAccount[];
}

async function post<T>(url: string, payload: Record<string, unknown>): Promise<T> {
  let data: { ok?: boolean; error?: string; code?: string };
  try {
    // text/plain evita a consulta CORS prévia, que o Apps Script não responde
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      credentials: 'omit',
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(String(response.status));
    data = await response.json();
  } catch {
    throw new ServerError('Sem conexão com o servidor. Verifique a internet e tente de novo.', 'NETWORK');
  }
  if (!data.ok) {
    throw new ServerError(data.error || 'O servidor não concluiu o pedido.', data.code || 'ERROR');
  }
  return data as T;
}

function describeDevice(): string {
  const ua = navigator.userAgent;
  const kind = /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Celular' : 'Computador';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /SamsungBrowser/.test(ua)
      ? 'Samsung Internet'
      : /Firefox|FxiOS/.test(ua)
        ? 'Firefox'
        : /Chrome|CriOS/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : '';
  return browser ? `${kind}, ${browser}` : kind;
}

export const pingServer = (url: string) => post<{ message: string }>(url, { action: 'ping' });

export const login = (url: string, username: string, password: string) =>
  post<SessionResponse>(url, { action: 'login', username, password, device: describeDevice() });

/** Ações que exigem sessão, já ligadas ao endereço e ao token atuais. */
export function createServerApi(url: string, sessionToken: string) {
  const call = <T>(action: string, body: Record<string, unknown> = {}) =>
    post<T>(url, { ...body, action, sessionToken });
  type Users = { users: AppUserAccount[] };
  type TempPassword = Users & { tempPassword: string };

  return {
    resume: () => call<SessionResponse>('resume_session'),
    touch: () => call('touch'),
    logout: () => call('logout'),
    save: (userData: UserDataSpace) => call<{ updatedAt: string }>('save_user_data', { userData }),
    changePassword: (newPassword: string, currentPassword?: string) =>
      call<SessionResponse>('change_password', { newPassword, currentPassword }),
    deleteMyData: (currentPassword: string) => call('delete_my_data', { currentPassword }),
    listSessions: () => call<{ sessions: DeviceSession[] }>('list_sessions').then((r) => r.sessions),
    revokeSession: (sessionId: string) =>
      call<{ sessions: DeviceSession[] }>('revoke_session', { sessionId }).then((r) => r.sessions),
    generateWorkout: async (profile: UserProfile): Promise<WorkoutPlan> => {
      const catalog = EXERCISE_CATALOG.map(({ id, name, muscleGroup }) => ({ id, name, muscleGroup }));
      const r = await call<{ plan: unknown; modelUsed: string }>('generate_workout', {
        profile: { ...profile, name: '' }, // o nome não é necessário para gerar o treino
        catalog,
      });
      return planFromAi(r.plan, r.modelUsed);
    },
    analyzeMeal: (image: string, caption: string) =>
      call<{ meal: MealAnalysis }>('analyze_meal', { image, caption }).then((r) => r.meal),
    admin: {
      securityLog: () => call<{ events: SecurityEvent[] }>('admin_security_log').then((r) => r.events),
      createUser: (input: { name: string; username: string; role: UserRole }) =>
        call<TempPassword>('admin_create_user', input),
      updateUser: (input: { userId: string; name: string; username: string; role: UserRole }) =>
        call<Users>('admin_update_user', input),
      resetPassword: (userId: string) => call<TempPassword>('admin_reset_password', { userId }),
      toggleUser: (userId: string) => call<Users>('admin_toggle_user', { userId }),
      deleteUser: (userId: string) => call<Users>('admin_delete_user', { userId }),
      updateSettings: (patch: Partial<AppSettings>) =>
        call<{ settings: AppSettings }>('admin_update_settings', patch),
      testAi: (modelId: string) => call<{ message: string }>('admin_test_gemini', { modelId }),
    },
  };
}

export type ServerApi = ReturnType<typeof createServerApi>;
