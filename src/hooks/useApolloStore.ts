import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SERVER_URL, normalizeServerUrl } from '../config';
import { DEFAULT_PLAN, emptySpace } from '../data/initialState';
import {
  createServerApi,
  login as loginOnServer,
  ServerError,
  type SessionResponse,
} from '../services/appsScriptService';
import type {
  AppSettings,
  AppUserAccount,
  BodyCheckIn,
  ThemeMode,
  UserDataSpace,
  UserProfile,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types/apollo';

export type SyncStatus = 'saved' | 'saving' | 'error';
export type ActionResult = { ok: boolean; error?: string };

const LOCAL_KEY = 'apollo_app_state_v1';
const PREFS_KEY = 'apollo_prefs_v1';
const TOKEN_KEY = 'apollo_session_token';
const LAST_ACTIVE_KEY = 'apollo_last_active_at';
const IDLE_LIMIT_MS = 2 * 60 * 60 * 1000;
const TOUCH_EVERY_MS = 15 * 60 * 1000;
const REFRESH_AFTER_MS = 5 * 60 * 1000;

const DEFAULT_SETTINGS: AppSettings = { selectedModel: 'gemini-helium', checkInIntervalDays: 14 };

interface Prefs {
  theme: ThemeMode;
  serverUrl: string;
}

export interface LocalProfile {
  id: string;
  name: string;
}

/** Dados do modo sem servidor: ficam só neste navegador. */
interface LocalState {
  users: LocalProfile[];
  userDataById: Record<string, UserDataSpace>;
  currentUserId: string | null;
  apiKey: string;
  settings: AppSettings;
}

function read(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function write(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Armazenamento cheio ou bloqueado: o app segue funcionando em memória
  }
}

function readJson<T>(key: string): Partial<T> | null {
  try {
    const value = JSON.parse(read(key) || 'null');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Versões anteriores gravavam idade 30 e altura 170 sem perguntar. Com o plano de exemplo e
 * sem objetivos confirmados, esses valores não vieram da pessoa e precisam ser pedidos.
 */
function dropInventedBody(space: UserDataSpace): UserDataSpace {
  const { profile, activePlan, checkIns } = space;
  if (profile.age !== 30 || profile.heightCm !== 170 || profile.goals?.length || activePlan.id !== DEFAULT_PLAN.id) return space;
  const measures = checkIns.length ? {} : { weightKg: 0, bodyFatPct: 0, musclePct: 0 };
  return { ...space, profile: { ...profile, age: 0, heightCm: 0, ...measures } };
}

function toSpace(raw: Partial<UserDataSpace> | null | undefined, name: string): UserDataSpace {
  const base = emptySpace(name);
  if (!raw) return base;
  return dropInventedBody({
    profile: { ...base.profile, ...raw.profile, name: raw.profile?.name || name },
    activePlan: raw.activePlan?.days?.length ? raw.activePlan : DEFAULT_PLAN,
    checkIns: Array.isArray(raw.checkIns) ? raw.checkIns : [],
    sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
    lastCheckInPromptDismissedAt: raw.lastCheckInPromptDismissedAt ?? null,
    nextDayIndex: typeof raw.nextDayIndex === 'number' ? raw.nextDayIndex : 0,
  });
}

// Formato gravado pelas versões anteriores, lido uma vez para não perder dados
interface StoredState extends Partial<UserDataSpace> {
  users?: { id: string; name: string }[];
  userDataById?: Record<string, UserDataSpace>;
  currentUserId?: string | null;
  apiKey?: string;
  settings?: AppSettings;
  admin?: Partial<AppSettings> & { apiKey?: string; theme?: ThemeMode; appsScriptUrl?: string };
}

function loadPrefs(): Prefs {
  const prefs = readJson<Prefs>(PREFS_KEY);
  const old = readJson<StoredState>(LOCAL_KEY)?.admin;
  return {
    theme: prefs?.theme ?? old?.theme ?? 'dark',
    serverUrl: DEFAULT_SERVER_URL || normalizeServerUrl(prefs?.serverUrl ?? old?.appsScriptUrl ?? ''),
  };
}

function loadLocal(): LocalState {
  const s = readJson<StoredState>(LOCAL_KEY) ?? {};
  const settings = { ...DEFAULT_SETTINGS, ...(s.settings ?? {}) };
  if (!s.settings && s.admin?.selectedModel) settings.selectedModel = s.admin.selectedModel;
  const apiKey = s.apiKey ?? s.admin?.apiKey ?? '';
  // Só id e nome: senhas guardadas por versões anteriores são descartadas aqui
  const users = (s.users ?? []).map(({ id, name }) => ({ id, name }));
  const userDataById = { ...s.userDataById };
  if (!users.length && s.profile) {
    users.push({ id: 'local', name: s.profile.name || 'Atleta' });
    userDataById.local = toSpace(s, s.profile.name || 'Atleta');
  } else if (users.length && s.profile && !userDataById[users[0].id]) {
    userDataById[users[0].id] = toSpace(s, users[0].name);
  }
  const currentUserId = s.settings ? (s.currentUserId ?? null) : null;
  return { users, userDataById, currentUserId, apiKey, settings };
}

function saveLocal(local: LocalState) {
  write(LOCAL_KEY, JSON.stringify(local));
}

export function useApolloStore() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const { serverUrl } = prefs;
  const isServerMode = Boolean(serverUrl);

  const [local, setLocal] = useState<LocalState>(loadLocal);
  const [token, setToken] = useState(() => (isServerMode ? read(TOKEN_KEY) : ''));
  const [serverUser, setServerUser] = useState<AppUserAccount | null>(null);
  const [space, setSpace] = useState<UserDataSpace | null>(null);
  const [users, setUsers] = useState<AppUserAccount[]>([]);
  const [serverSettings, setServerSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('saved');
  const [syncError, setSyncError] = useState('');

  const api = useMemo(
    () => (isServerMode && token ? createServerApi(serverUrl, token) : null),
    [isServerMode, serverUrl, token],
  );
  const settings = isServerMode ? serverSettings : local.settings;

  const currentUser: AppUserAccount | null = useMemo(() => {
    if (isServerMode) return serverUser;
    const u = local.users.find((x) => x.id === local.currentUserId);
    return u ? { id: u.id, name: u.name, username: '', role: 'user', active: true, createdAt: '' } : null;
  }, [isServerMode, serverUser, local.users, local.currentUserId]);

  const spaceRef = useRef(space);
  spaceRef.current = space;
  const apiRef = useRef(api);
  apiRef.current = api;
  const savedRef = useRef('');
  const savingRef = useRef<Promise<boolean> | null>(null);
  const lastContactRef = useRef(0);
  /** Dados que não chegaram ao servidor quando a sessão caiu. Só em memória. */
  const unsentRef = useRef<{ userId: string; space: UserDataSpace } | null>(null);
  const userIdRef = useRef('');
  userIdRef.current = serverUser?.id ?? '';

  const isDirty = () =>
    Boolean(apiRef.current && spaceRef.current && JSON.stringify(spaceRef.current) !== savedRef.current);

  // ---- Tema e preferências ----
  useEffect(() => {
    write(PREFS_KEY, JSON.stringify(prefs));
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const theme = prefs.theme === 'system' ? (media.matches ? 'light' : 'dark') : prefs.theme;
      document.documentElement.setAttribute('data-theme', theme);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', theme === 'light' ? '#F1F6F3' : '#08100F');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [prefs]);

  // ---- Modo local ----
  useEffect(() => {
    if (!isServerMode) {
      saveLocal(local);
      return;
    }
    // Com servidor, versões antigas deixavam uma cópia dos dados de saúde no aparelho
    const stored = readJson<StoredState>(LOCAL_KEY);
    if (stored && !stored.users?.length) write(LOCAL_KEY, '');
    else if (stored) saveLocal(local); // regrava sem as senhas antigas
  }, [local, isServerMode]);

  useEffect(() => {
    if (isServerMode || !space || !local.currentUserId) return;
    const id = local.currentUserId;
    setLocal((prev) =>
      prev.userDataById[id] === space
        ? prev
        : {
            ...prev,
            userDataById: { ...prev.userDataById, [id]: space },
            users: prev.users.map((u) => (u.id === id ? { ...u, name: space.profile.name || u.name } : u)),
          },
    );
  }, [isServerMode, space, local.currentUserId]);

  const openLocalProfile = (id?: string) => {
    const profile = local.users.find((u) => u.id === id) ?? { id: `local-${Date.now()}`, name: 'Atleta' };
    const data = toSpace(local.userDataById[profile.id], profile.name);
    setSpace(data);
    setLocal((prev) => ({
      ...prev,
      users: prev.users.some((u) => u.id === profile.id) ? prev.users : [...prev.users, profile],
      userDataById: { ...prev.userDataById, [profile.id]: data },
      currentUserId: profile.id,
    }));
  };

  // ---- Sessão no servidor ----
  const clearSession = useCallback((message = '') => {
    write(TOKEN_KEY, '');
    write(LAST_ACTIVE_KEY, '');
    savedRef.current = '';
    spaceRef.current = null;
    setToken('');
    setServerUser(null);
    setSpace(null);
    setUsers([]);
    setMustChangePassword(false);
    setSyncStatus('saved');
    setSyncError('');
    setNotice(message);
  }, []);

  const applySession = useCallback((res: SessionResponse) => {
    lastContactRef.current = Date.now();
    write(LAST_ACTIVE_KEY, String(Date.now()));
    setMustChangePassword(res.mustChangePassword);
    setServerUser(res.user);
    setServerSettings({ ...DEFAULT_SETTINGS, ...res.settings });
    setUsers(res.users ?? []);
    if (res.mustChangePassword) return;
    const data = toSpace(res.userData, res.user.name);
    data.profile.name = res.user.name;
    savedRef.current = JSON.stringify(data);
    const unsent = unsentRef.current?.userId === res.user.id ? unsentRef.current.space : null;
    unsentRef.current = null;
    setSpace(unsent ?? data);
    setSyncStatus('saved');
  }, []);

  /** Encerra a sessão local quando o servidor diz que ela terminou. */
  const handleServerError = useCallback(
    (err: unknown): string => {
      const message = err instanceof Error ? err.message : 'Não foi possível concluir.';
      if (err instanceof ServerError && err.code === 'AUTH') {
        if (isDirty() && spaceRef.current) unsentRef.current = { userId: userIdRef.current, space: spaceRef.current };
        clearSession(message);
      }
      return message;
    },
    [clearSession],
  );

  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (!isServerMode) {
      const id = local.currentUserId;
      const user = local.users.find((u) => u.id === id);
      if (user) setSpace(toSpace(local.userDataById[user.id], user.name));
      setAuthReady(true);
      return;
    }
    if (!api || Date.now() - Number(read(LAST_ACTIVE_KEY)) > IDLE_LIMIT_MS) {
      clearSession();
      setAuthReady(true);
      return;
    }
    api
      .resume()
      .then(applySession)
      .catch((err) => {
        // Sem internet, o token continua guardado para a próxima tentativa
        if (err instanceof ServerError && err.code === 'NETWORK') {
          setNotice(err.message);
          setToken('');
        } else handleServerError(err);
      })
      .finally(() => setAuthReady(true));
  }, [api, isServerMode, local, applySession, clearSession, handleServerError]);

  const login = async (username: string, password: string): Promise<ActionResult> => {
    try {
      const res = await loginOnServer(serverUrl, username, password);
      write(TOKEN_KEY, res.sessionToken ?? '');
      setToken(res.sessionToken ?? '');
      setNotice('');
      applySession(res);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Não foi possível entrar.' };
    }
  };

  const changePassword = async (newPassword: string, currentPassword?: string): Promise<ActionResult> => {
    if (!api) return { ok: false, error: 'Entre de novo para trocar a senha.' };
    try {
      await saveNow();
      const res = await api.changePassword(newPassword, currentPassword);
      if (mustChangePassword) applySession(res);
      else setServerUser(res.user);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: handleServerError(err) };
    }
  };

  // ---- Salvamento automático, um envio por vez ----
  const saveNow = useCallback((): Promise<boolean> => {
    if (savingRef.current) return savingRef.current;
    const run = async () => {
      while (apiRef.current && spaceRef.current) {
        const client = apiRef.current;
        const data = spaceRef.current;
        const json = JSON.stringify(data);
        if (json === savedRef.current) break;
        setSyncStatus('saving');
        try {
          await client.save(data);
        } catch (err) {
          if (client !== apiRef.current) return false;
          setSyncStatus('error');
          setSyncError(handleServerError(err));
          return false;
        }
        if (client !== apiRef.current) return true;
        savedRef.current = json;
        lastContactRef.current = Date.now();
      }
      setSyncStatus('saved');
      setSyncError('');
      return true;
    };
    savingRef.current = run().finally(() => {
      savingRef.current = null;
    });
    return savingRef.current;
  }, [handleServerError]);

  useEffect(() => {
    if (!api || !space) return;
    if (JSON.stringify(space) === savedRef.current) {
      setSyncStatus('saved');
      return;
    }
    setSyncStatus('saving');
    const timer = window.setTimeout(() => void saveNow(), 300);
    return () => window.clearTimeout(timer);
  }, [api, space, saveNow]);

  useEffect(() => {
    if (syncStatus !== 'error') return;
    const retry = () => void saveNow();
    const timer = window.setTimeout(retry, 30_000);
    window.addEventListener('online', retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', retry);
    };
  }, [syncStatus, saveNow]);

  // Mantém a sessão viva enquanto há uso e busca novidades ao voltar para o app
  useEffect(() => {
    if (!api || !serverUser || mustChangePassword) return;
    const expired = () => Date.now() - Number(read(LAST_ACTIVE_KEY)) > IDLE_LIMIT_MS;
    const onActivity = () => {
      if (expired()) {
        clearSession('Sua sessão terminou após 2 horas sem uso. Entre de novo.');
        return;
      }
      write(LAST_ACTIVE_KEY, String(Date.now()));
      if (Date.now() - lastContactRef.current < TOUCH_EVERY_MS) return;
      lastContactRef.current = Date.now();
      api.touch().catch(handleServerError);
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') {
        if (isDirty()) void saveNow();
        return;
      }
      if (!expired() && !isDirty() && Date.now() - lastContactRef.current > REFRESH_AFTER_MS) {
        api
          .resume()
          .then((res) => {
            if (!isDirty() && apiRef.current === api) applySession(res);
          })
          .catch(handleServerError);
      }
      onActivity();
    };
    const warn = (e: BeforeUnloadEvent) => {
      if (isDirty()) e.preventDefault();
    };
    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [api, serverUser, mustChangePassword, applySession, clearSession, handleServerError, saveNow]);

  /** Salva o que falta e sai. Retorna false se há dados que não puderam ser salvos. */
  const logout = async (force = false): Promise<boolean> => {
    if (!isServerMode) {
      setSpace(null);
      setLocal((prev) => ({ ...prev, currentUserId: null }));
      return true;
    }
    if (!force && isDirty() && !(await saveNow())) return !apiRef.current;
    void apiRef.current?.logout().catch(() => undefined);
    clearSession();
    return true;
  };

  // ---- Dados da pessoa ----
  const update = (fn: (s: UserDataSpace) => UserDataSpace) => {
    if (api) setSyncStatus('saving'); // no mesmo instante da mudança, para nunca anunciar "salvo" cedo demais
    setSpace((prev) => (prev ? fn(prev) : prev));
  };

  const updateProfile = (patch: Partial<UserProfile>) =>
    update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  /** Corrige dados pessoais. O peso corrigido vale também para o último check-in, de onde ele veio. */
  const correctProfile = (patch: Partial<UserProfile>) =>
    update((s) => {
      const last = s.checkIns.length - 1;
      const weightKg = patch.weightKg ?? s.profile.weightKg;
      return {
        ...s,
        profile: { ...s.profile, ...patch },
        checkIns: weightKg === s.profile.weightKg ? s.checkIns : s.checkIns.map((c, i) => (i === last ? { ...c, weightKg } : c)),
      };
    });

  const savePlan = (plan: WorkoutPlan) => update((s) => ({ ...s, activePlan: plan, nextDayIndex: 0 }));

  const addCheckIn = (input: Omit<BodyCheckIn, 'id' | 'date'>, personal: Partial<UserProfile> = {}) =>
    update((s) => {
      const { note: _note, ...metrics } = input;
      return {
        ...s,
        checkIns: [...s.checkIns, { ...input, id: `ci-${Date.now()}`, date: new Date().toISOString() }],
        profile: { ...s.profile, bmi: undefined, ...metrics, ...personal },
      };
    });

  const recordSession = (session: WorkoutSessionLog) =>
    update((s) => {
      const idx = s.activePlan.days.findIndex((d) => d.id === session.dayId);
      return {
        ...s,
        sessions: [...s.sessions, session],
        nextDayIndex: idx === -1 ? s.nextDayIndex : (idx + 1) % s.activePlan.days.length,
      };
    });

  const exportData = () => JSON.stringify(space, null, 2);

  const importData = (json: string): boolean => {
    try {
      const raw = JSON.parse(json) as Partial<UserDataSpace>;
      if (!raw?.profile || !raw.activePlan?.days?.length || !currentUser) return false;
      const data = toSpace(raw, currentUser.name);
      data.profile.name = currentUser.name;
      update(() => data);
      return true;
    } catch {
      return false;
    }
  };

  const deleteMyData = async (password: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false };
    const blank = emptySpace(currentUser.name);
    if (api) {
      try {
        await savingRef.current;
        await api.deleteMyData(password);
      } catch (err) {
        return { ok: false, error: handleServerError(err) };
      }
      savedRef.current = JSON.stringify(blank);
    }
    setSpace(blank);
    return { ok: true };
  };

  /** Leva para a conta os dados que estavam só neste navegador, e os remove daqui. */
  const moveLocalToAccount = async (id: string): Promise<ActionResult> => {
    if (!api || !currentUser) return { ok: false };
    const data = toSpace(local.userDataById[id], currentUser.name);
    data.profile.name = currentUser.name;
    spaceRef.current = data;
    setSpace(data);
    await savingRef.current;
    if (!(await saveNow())) return { ok: false, error: 'Não foi possível salvar. Seus dados continuam neste aparelho.' };
    const remaining = { ...local.userDataById };
    delete remaining[id];
    const next = { ...local, users: local.users.filter((u) => u.id !== id), userDataById: remaining, currentUserId: null };
    if (next.users.length) setLocal(next);
    else {
      write(LOCAL_KEY, '');
      setLocal(loadLocal());
    }
    return { ok: true };
  };

  // ---- Configurações ----
  const updateSettings = async (patch: Partial<AppSettings>): Promise<ActionResult> => {
    if (!api) {
      setLocal((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      return { ok: true };
    }
    try {
      const res = await api.admin.updateSettings(patch);
      setServerSettings(res.settings);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: handleServerError(err) };
    }
  };

  const setServerUrl = (raw: string): boolean => {
    const url = normalizeServerUrl(raw);
    if (!url && raw.trim()) return false;
    clearSession();
    setLocal((prev) => ({ ...prev, currentUserId: null }));
    setPrefs((prev) => ({ ...prev, serverUrl: url }));
    return true;
  };

  return {
    authReady,
    isServerMode,
    serverUrl,
    api,
    currentUser,
    isAdmin: isServerMode && currentUser?.role === 'admin',
    mustChangePassword,
    notice,
    space,
    settings,
    users,
    setUsers,
    handleServerError,
    syncStatus,
    syncError,
    saveNow,
    theme: prefs.theme,
    setTheme: (theme: ThemeMode) => setPrefs((prev) => ({ ...prev, theme })),
    setServerUrl,
    login,
    logout,
    changePassword,
    localProfiles: local.users,
    openLocalProfile,
    localApiKey: local.apiKey,
    setLocalApiKey: (apiKey: string) => setLocal((prev) => ({ ...prev, apiKey })),
    moveLocalToAccount,
    updateProfile,
    correctProfile,
    savePlan,
    addCheckIn,
    recordSession,
    exportData,
    importData,
    deleteMyData,
    updateSettings,
  };
}

export type ApolloStore = ReturnType<typeof useApolloStore>;
