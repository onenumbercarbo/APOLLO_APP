import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_APPS_SCRIPT_URL } from '../config';
import { DEFAULT_PLAN, INITIAL_STATE } from '../data/initialState';
import {
  adminCreateUserViaServer,
  adminDeleteUserViaServer,
  adminToggleUserViaServer,
  adminUpdateSettingsViaServer,
  adminUpdateUserViaServer,
  consumeDeviceConnectParams,
  loginViaServer,
  logoutViaServer,
  resumeSessionViaServer,
  saveUserDataViaServer,
} from '../services/appsScriptService';
import type {
  AdminSettings,
  ApolloState,
  AppUserAccount,
  BodyCheckIn,
  ThemeMode,
  UserDataSpace,
  UserProfile,
  UserRole,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types/apollo';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
export type ActionResult = { ok: boolean; error?: string };

const STORAGE_KEY = 'apollo_app_state_v1';
const LAST_ACTIVE_KEY = 'apollo_last_active_at';
const SESSION_TOKEN_KEY = 'apollo_session_token';
const SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 horas

function readLastActive(): number {
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

function writeLastActive(ts = Date.now()) {
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
}

function clearLastActive() {
  try {
    localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function readSessionToken(): string {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function writeSessionToken(token: string) {
  try {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

function clearSessionToken() {
  try {
    localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function defaultSpaceFor(name: string, isInitialAdmin = false): UserDataSpace {
  if (isInitialAdmin) {
    return {
      profile: { ...INITIAL_STATE.profile, name },
      activePlan: DEFAULT_PLAN,
      checkIns: INITIAL_STATE.checkIns,
      sessions: INITIAL_STATE.sessions,
      lastCheckInPromptDismissedAt: null,
      nextDayIndex: 0,
    };
  }
  return {
    profile: {
      name,
      sex: 'masculino',
      age: 25,
      heightCm: 175,
      weightKg: 75,
      bodyFatPct: 18,
      musclePct: 40,
      goal: 'hipertrofia',
      daysPerWeek: 4,
      level: 'iniciante',
    },
    activePlan: DEFAULT_PLAN,
    checkIns: [],
    sessions: [],
    lastCheckInPromptDismissedAt: null,
    nextDayIndex: 0,
  };
}

function extractSpace(s: Partial<ApolloState>): UserDataSpace {
  return {
    profile: { ...INITIAL_STATE.profile, ...s.profile },
    activePlan: s.activePlan ?? DEFAULT_PLAN,
    checkIns: Array.isArray(s.checkIns) ? s.checkIns : [],
    sessions: Array.isArray(s.sessions) ? s.sessions : [],
    lastCheckInPromptDismissedAt: s.lastCheckInPromptDismissedAt ?? null,
    nextDayIndex: typeof s.nextDayIndex === 'number' ? s.nextDayIndex : 0,
  };
}

function loadInitialState(): ApolloState {
  const pairing = consumeDeviceConnectParams();
  const baseUrl = pairing?.appsScriptUrl || DEFAULT_APPS_SCRIPT_URL;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...INITIAL_STATE,
        currentUserId: null,
        admin: {
          ...INITIAL_STATE.admin,
          appsScriptUrl: baseUrl,
          appsScriptToken: '',
        },
      };
    }
    const parsed = JSON.parse(raw) as Partial<ApolloState>;
    const resolvedUrl =
      pairing?.appsScriptUrl ||
      DEFAULT_APPS_SCRIPT_URL ||
      parsed.admin?.appsScriptUrl ||
      '';
    const isServerMode = Boolean(resolvedUrl.trim());
    const lastActive = readLastActive();
    const isExpired = !lastActive || Date.now() - lastActive > SESSION_TIMEOUT_MS;

    if (isServerMode) {
      // Em modo servidor, nunca mantém senhas locais e aguarda resume_session
      return {
        ...INITIAL_STATE,
        ...extractSpace(parsed),
        admin: {
          ...INITIAL_STATE.admin,
          ...parsed.admin,
          appsScriptUrl: resolvedUrl,
          appsScriptToken: '',
        },
        users: [],
        userDataById: {},
        currentUserId: null,
      };
    }

    const users: AppUserAccount[] =
      Array.isArray(parsed.users) && parsed.users.length > 0
        ? parsed.users.map((u) =>
            u.role === 'admin' && !u.password ? { ...u, password: 'apollo2026' } : u,
          )
        : INITIAL_STATE.users;
    const userDataById: Record<string, UserDataSpace> = { ...(parsed.userDataById ?? {}) };
    const fallbackAdmin = users.find((u) => u.role === 'admin') ?? users[0];
    if (!userDataById[fallbackAdmin.id]) {
      userDataById[fallbackAdmin.id] = extractSpace(parsed);
    }
    const validCurrentId =
      !isExpired &&
      parsed.currentUserId &&
      users.some((u) => u.id === parsed.currentUserId && u.active)
        ? parsed.currentUserId
        : null;
    if (isExpired) clearLastActive();
    else if (validCurrentId) writeLastActive();

    const activeSpace = validCurrentId
      ? userDataById[validCurrentId] ?? defaultSpaceFor(fallbackAdmin.name, true)
      : userDataById[fallbackAdmin.id];

    return {
      ...INITIAL_STATE,
      ...activeSpace,
      admin: {
        ...INITIAL_STATE.admin,
        ...parsed.admin,
        appsScriptUrl: '',
        appsScriptToken: '',
      },
      users,
      currentUserId: validCurrentId,
      userDataById,
    };
  } catch {
    return {
      ...INITIAL_STATE,
      currentUserId: null,
      admin: {
        ...INITIAL_STATE.admin,
        appsScriptUrl: baseUrl,
        appsScriptToken: '',
      },
    };
  }
}

export function useApolloStore() {
  const [state, setState] = useState<ApolloState>(loadInitialState);
  const [sessionToken, setSessionToken] = useState<string>(() => readSessionToken());
  const [sessionUser, setSessionUser] = useState<AppUserAccount | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const lastSavedFingerprintRef = useRef<string>('');
  const stateRef = useRef(state);
  stateRef.current = state;

  const serverUrl = (DEFAULT_APPS_SCRIPT_URL || state.admin.appsScriptUrl).trim();
  const isServerMode = Boolean(serverUrl);

  const currentUser: AppUserAccount | null = isServerMode
    ? sessionUser
    : state.users.find((u) => u.id === state.currentUserId) ?? null;

  const isAdmin = currentUser?.role === 'admin';

  // Persiste estado (em modo servidor, NÃO grava lista de usuários nem senhas no localStorage)
  useEffect(() => {
    try {
      const toStore: Partial<ApolloState> = isServerMode
        ? {
            admin: {
              ...state.admin,
              apiKey: state.admin.apiKey,
              appsScriptUrl: DEFAULT_APPS_SCRIPT_URL ? '' : state.admin.appsScriptUrl,
              appsScriptToken: '',
            },
            profile: state.profile,
            activePlan: state.activePlan,
            checkIns: state.checkIns,
            sessions: state.sessions,
            lastCheckInPromptDismissedAt: state.lastCheckInPromptDismissedAt,
            nextDayIndex: state.nextDayIndex,
          }
        : state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, isServerMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.admin.theme);
  }, [state.admin.theme]);

  const applyServerSession = useCallback(
    (
      user: AppUserAccount,
      userData: UserDataSpace | null,
      settings: { selectedModel?: ApolloState['admin']['selectedModel']; checkInIntervalDays?: number },
      users?: AppUserAccount[],
    ) => {
      const space = userData
        ? {
            profile: { ...INITIAL_STATE.profile, ...userData.profile, name: user.name },
            activePlan: userData.activePlan ?? DEFAULT_PLAN,
            checkIns: Array.isArray(userData.checkIns) ? userData.checkIns : [],
            sessions: Array.isArray(userData.sessions) ? userData.sessions : [],
            lastCheckInPromptDismissedAt: userData.lastCheckInPromptDismissedAt ?? null,
            nextDayIndex: typeof userData.nextDayIndex === 'number' ? userData.nextDayIndex : 0,
          }
        : defaultSpaceFor(user.name, user.role === 'admin');

      lastSavedFingerprintRef.current = JSON.stringify(space);
      setSessionUser(user);
      setState((prev) => ({
        ...prev,
        ...space,
        currentUserId: user.id,
        users: user.role === 'admin' && Array.isArray(users) ? users : [],
        userDataById: {},
        admin: {
          ...prev.admin,
          selectedModel: settings.selectedModel ?? prev.admin.selectedModel,
          checkInIntervalDays: settings.checkInIntervalDays ?? prev.admin.checkInIntervalDays,
        },
      }));
    },
    [],
  );

  // Restaura sessão válida no servidor ao abrir/recarregar o site (dentro de 2 horas)
  useEffect(() => {
    if (!isServerMode) {
      setAuthReady(true);
      return;
    }
    const token = readSessionToken();
    const lastActive = readLastActive();
    if (!token || !lastActive || Date.now() - lastActive > SESSION_TIMEOUT_MS) {
      clearSessionToken();
      clearLastActive();
      setSessionToken('');
      setSessionUser(null);
      setAuthReady(true);
      return;
    }

    let cancelled = false;
    setSyncStatus('syncing');
    resumeSessionViaServer(serverUrl, token)
      .then((res) => {
        if (cancelled) return;
        writeLastActive();
        setSessionToken(token);
        applyServerSession(res.user, res.userData, res.settings, res.users);
        setLastSyncAt(new Date().toISOString());
        setSyncStatus('synced');
        setAuthReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        clearSessionToken();
        clearLastActive();
        setSessionToken('');
        setSessionUser(null);
        setSyncStatus('idle');
        setAuthReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isServerMode, serverUrl, applyServerSession]);

  // Auto-save apenas dos dados do próprio usuário no servidor (debounce 1.5s)
  useEffect(() => {
    if (!isServerMode || !sessionUser || !sessionToken || !authReady) return;

    const space: UserDataSpace = {
      profile: state.profile,
      activePlan: state.activePlan,
      checkIns: state.checkIns,
      sessions: state.sessions,
      lastCheckInPromptDismissedAt: state.lastCheckInPromptDismissedAt,
      nextDayIndex: state.nextDayIndex,
    };
    const fingerprint = JSON.stringify(space);
    if (fingerprint === lastSavedFingerprintRef.current) return;

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const res = await saveUserDataViaServer(serverUrl, sessionToken, space);
        lastSavedFingerprintRef.current = fingerprint;
        setLastSyncAt(res.updatedAt);
        setSyncStatus('synced');
        writeLastActive();
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Erro ao salvar na nuvem.');
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    isServerMode,
    serverUrl,
    sessionToken,
    sessionUser,
    authReady,
    state.profile,
    state.activePlan,
    state.checkIns,
    state.sessions,
    state.lastCheckInPromptDismissedAt,
    state.nextDayIndex,
  ]);

  // Expiração local após 2 horas sem uso/acesso
  useEffect(() => {
    if (!currentUser) return;
    let lastRecorded = readLastActive() || Date.now();
    writeLastActive(lastRecorded);

    const expireIfNeeded = () => {
      const stored = readLastActive();
      if (!stored || Date.now() - stored > SESSION_TIMEOUT_MS) {
        clearLastActive();
        clearSessionToken();
        setSessionToken('');
        setSessionUser(null);
        setState((prev) => ({ ...prev, currentUserId: null, users: [] }));
        return true;
      }
      return false;
    };

    const touch = () => {
      if (expireIfNeeded()) return;
      const now = Date.now();
      if (now - lastRecorded > 30_000) {
        lastRecorded = now;
        writeLastActive(now);
      }
    };

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        if (!expireIfNeeded()) {
          lastRecorded = Date.now();
          writeLastActive(lastRecorded);
        }
      } else {
        writeLastActive(Date.now());
      }
    };

    const interval = window.setInterval(expireIfNeeded, 60_000);
    window.addEventListener('pointerdown', touch, { passive: true });
    window.addEventListener('keydown', touch, { passive: true });
    window.addEventListener('scroll', touch, { passive: true });
    window.addEventListener('touchstart', touch, { passive: true });
    window.addEventListener('focus', onVis);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.removeEventListener('scroll', touch);
      window.removeEventListener('touchstart', touch);
      window.removeEventListener('focus', onVis);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [currentUser]);

  const updateCurrentSpace = (updater: (space: UserDataSpace) => UserDataSpace) => {
    setState((prev) => {
      const currentSpace = extractSpace(prev);
      const nextSpace = updater(currentSpace);
      if (isServerMode) {
        return { ...prev, ...nextSpace };
      }
      const uid = prev.currentUserId;
      if (!uid) return prev;
      return {
        ...prev,
        ...nextSpace,
        userDataById: {
          ...prev.userDataById,
          [uid]: nextSpace,
        },
        users: prev.users.map((u) =>
          u.id === uid ? { ...u, name: nextSpace.profile.name || u.name } : u,
        ),
      };
    });
  };

  const setTheme = (theme: ThemeMode) => {
    setState((prev) => ({ ...prev, admin: { ...prev.admin, theme } }));
  };

  const toggleTheme = () => {
    setTheme(state.admin.theme === 'dark' ? 'light' : 'dark');
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    updateCurrentSpace((space) => ({
      ...space,
      profile: { ...space.profile, ...patch },
    }));
  };

  const updateAdmin = (patch: Partial<AdminSettings>) => {
    setState((prev) => ({
      ...prev,
      admin: { ...prev.admin, ...patch },
    }));
    if (
      isServerMode &&
      isAdmin &&
      sessionToken &&
      (patch.selectedModel !== undefined || patch.checkInIntervalDays !== undefined)
    ) {
      void adminUpdateSettingsViaServer(serverUrl, sessionToken, {
        selectedModel: patch.selectedModel,
        checkInIntervalDays: patch.checkInIntervalDays,
      }).catch(() => {
        // Admin verá o erro se recarregar ou testar
      });
    }
  };

  const saveWorkoutPlan = (plan: WorkoutPlan) => {
    updateCurrentSpace((space) => ({ ...space, activePlan: plan, nextDayIndex: 0 }));
  };

  const addBodyCheckIn = (input: Omit<BodyCheckIn, 'id' | 'date'>) => {
    const newItem: BodyCheckIn = {
      id: `ci-${Date.now()}`,
      date: new Date().toISOString(),
      ...input,
    };
    updateCurrentSpace((space) => ({
      ...space,
      checkIns: [...space.checkIns, newItem],
      profile: {
        ...space.profile,
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct,
        musclePct: input.musclePct,
        ...(input.bmi !== undefined ? { bmi: input.bmi } : {}),
        ...(input.fatWeightKg !== undefined ? { fatWeightKg: input.fatWeightKg } : {}),
        ...(input.skeletalMusclePct !== undefined ? { skeletalMusclePct: input.skeletalMusclePct } : {}),
        ...(input.skeletalMuscleWeightKg !== undefined ? { skeletalMuscleWeightKg: input.skeletalMuscleWeightKg } : {}),
        ...(input.muscleWeightKg !== undefined ? { muscleWeightKg: input.muscleWeightKg } : {}),
        ...(input.waterPct !== undefined ? { waterPct: input.waterPct } : {}),
        ...(input.waterWeightKg !== undefined ? { waterWeightKg: input.waterWeightKg } : {}),
        ...(input.visceralFat !== undefined ? { visceralFat: input.visceralFat } : {}),
      },
      lastCheckInPromptDismissedAt: null,
    }));
  };

  const dismissCheckInBanner = () => {
    updateCurrentSpace((space) => ({
      ...space,
      lastCheckInPromptDismissedAt: new Date().toISOString(),
    }));
  };

  const recordWorkoutSession = (session: WorkoutSessionLog) => {
    updateCurrentSpace((space) => ({
      ...space,
      sessions: [...space.sessions, session],
      nextDayIndex: (space.nextDayIndex + 1) % Math.max(space.activePlan.days.length, 1),
    }));
  };

  const getPreviousMaxWeight = (exerciseId: string, fallback: number): number => {
    for (let i = state.sessions.length - 1; i >= 0; i -= 1) {
      const found = state.sessions[i].exercises.find((e) => e.exerciseId === exerciseId);
      if (found) return found.maxWeight;
    }
    return fallback;
  };

  const loginUser = async (username: string, password: string): Promise<ActionResult> => {
    if (isServerMode) {
      try {
        setSyncStatus('syncing');
        const res = await loginViaServer(serverUrl, username, password);
        if (res.sessionToken) {
          writeSessionToken(res.sessionToken);
          setSessionToken(res.sessionToken);
        }
        writeLastActive();
        applyServerSession(res.user, res.userData, res.settings, res.users);
        setLastSyncAt(new Date().toISOString());
        setSyncStatus('synced');
        return { ok: true };
      } catch (err) {
        setSyncStatus('idle');
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Usuário ou senha inválidos.',
        };
      }
    }

    // Modo demo local (sem servidor configurado)
    const clean = username.trim().toLowerCase();
    const found = state.users.find(
      (u) => u.username.toLowerCase() === clean || u.id === username,
    );
    if (!found || !found.active) {
      return { ok: false, error: 'Usuário ou senha inválidos.' };
    }
    if (found.password && found.password !== password) {
      return { ok: false, error: 'Usuário ou senha inválidos.' };
    }
    writeLastActive();
    setState((prev) => {
      const space = prev.userDataById[found.id] ?? defaultSpaceFor(found.name, false);
      return {
        ...prev,
        ...space,
        currentUserId: found.id,
        userDataById: { ...prev.userDataById, [found.id]: space },
      };
    });
    return { ok: true };
  };

  const logoutUser = () => {
    if (isServerMode && sessionToken) {
      void logoutViaServer(serverUrl, sessionToken);
    }
    clearSessionToken();
    clearLastActive();
    setSessionToken('');
    setSessionUser(null);
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      ...(isServerMode ? { users: [], userDataById: {} } : {}),
    }));
  };

  const addUser = async (input: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
  }): Promise<ActionResult> => {
    if (isServerMode) {
      if (!sessionToken) return { ok: false, error: 'Sessão inválida.' };
      try {
        const users = await adminCreateUserViaServer(serverUrl, sessionToken, input);
        setState((prev) => ({ ...prev, users }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Erro ao criar usuário.' };
      }
    }

    const name = input.name.trim();
    const username = input.username.trim().toLowerCase().replace(/\s+/g, '');
    if (!name || !username) return { ok: false, error: 'Informe nome e usuário (login).' };
    if (state.users.some((u) => u.username.toLowerCase() === username)) {
      return { ok: false, error: 'Já existe um usuário com este login.' };
    }
    const id = `user-${Date.now()}`;
    const newUser: AppUserAccount = {
      id,
      username,
      name,
      role: input.role,
      password: input.password.trim(),
      hasPassword: Boolean(input.password.trim()),
      createdAt: new Date().toISOString(),
      active: true,
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      userDataById: { ...prev.userDataById, [id]: defaultSpaceFor(name, false) },
    }));
    return { ok: true };
  };

  const updateUser = async (input: {
    userId: string;
    name: string;
    username: string;
    password?: string;
    role: UserRole;
  }): Promise<ActionResult> => {
    if (isServerMode) {
      if (!sessionToken) return { ok: false, error: 'Sessão inválida.' };
      try {
        const users = await adminUpdateUserViaServer(serverUrl, sessionToken, input);
        setState((prev) => ({
          ...prev,
          users,
          profile:
            sessionUser?.id === input.userId
              ? { ...prev.profile, name: input.name.trim() }
              : prev.profile,
        }));
        if (sessionUser?.id === input.userId) {
          setSessionUser((prev) =>
            prev
              ? {
                  ...prev,
                  name: input.name.trim(),
                  username: input.username.trim().toLowerCase().replace(/\s+/g, ''),
                }
              : prev,
          );
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Erro ao atualizar usuário.' };
      }
    }

    const target = state.users.find((u) => u.id === input.userId);
    if (!target) return { ok: false, error: 'Usuário não encontrado.' };
    const name = input.name.trim();
    const username = input.username.trim().toLowerCase().replace(/\s+/g, '');
    if (!name || !username) return { ok: false, error: 'Informe nome e usuário (login).' };
    if (state.users.some((u) => u.id !== input.userId && u.username.toLowerCase() === username)) {
      return { ok: false, error: 'Já existe outro usuário com este login.' };
    }
    const nextPwdRaw = (input.password ?? '').trim();
    if (nextPwdRaw && nextPwdRaw.length < 4) {
      return { ok: false, error: 'A nova senha deve ter pelo menos 4 caracteres.' };
    }
    const adminCount = state.users.filter((u) => u.role === 'admin').length;
    if (target.role === 'admin' && input.role !== 'admin' && adminCount <= 1) {
      return { ok: false, error: 'O app precisa ter pelo menos 1 administrador.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === input.userId
          ? {
              ...u,
              name,
              username,
              role: input.role,
              password: nextPwdRaw ? nextPwdRaw : u.password,
              hasPassword: Boolean(nextPwdRaw ? nextPwdRaw : u.password),
            }
          : u,
      ),
      profile: prev.currentUserId === input.userId ? { ...prev.profile, name } : prev.profile,
    }));
    return { ok: true };
  };

  const toggleUserActive = async (userId: string): Promise<ActionResult> => {
    if (isServerMode) {
      if (!sessionToken) return { ok: false, error: 'Sessão inválida.' };
      try {
        const users = await adminToggleUserViaServer(serverUrl, sessionToken, userId);
        setState((prev) => ({ ...prev, users }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Erro ao alterar status.' };
      }
    }
    if (userId === state.currentUserId) {
      return { ok: false, error: 'Você não pode desativar o usuário conectado.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
    }));
    return { ok: true };
  };

  const deleteUser = async (userId: string): Promise<ActionResult> => {
    if (isServerMode) {
      if (!sessionToken) return { ok: false, error: 'Sessão inválida.' };
      try {
        const users = await adminDeleteUserViaServer(serverUrl, sessionToken, userId);
        setState((prev) => ({ ...prev, users }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Erro ao excluir usuário.' };
      }
    }
    const target = state.users.find((u) => u.id === userId);
    if (!target) return { ok: false, error: 'Usuário não encontrado.' };
    if (target.id === state.currentUserId) {
      return { ok: false, error: 'Você não pode excluir o usuário conectado.' };
    }
    const adminCount = state.users.filter((u) => u.role === 'admin').length;
    if (target.role === 'admin' && adminCount <= 1) {
      return { ok: false, error: 'O app precisa ter pelo menos 1 administrador.' };
    }
    setState((prev) => {
      const nextMap = { ...prev.userDataById };
      delete nextMap[userId];
      return { ...prev, users: prev.users.filter((u) => u.id !== userId), userDataById: nextMap };
    });
    return { ok: true };
  };

  const forceSaveNow = async (): Promise<ActionResult> => {
    if (!isServerMode || !sessionToken) {
      return { ok: false, error: 'Servidor não conectado.' };
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const space = extractSpace(stateRef.current);
      const res = await saveUserDataViaServer(serverUrl, sessionToken, space);
      lastSavedFingerprintRef.current = JSON.stringify(space);
      setLastSyncAt(res.updatedAt);
      setSyncStatus('synced');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar na nuvem.';
      setSyncStatus('error');
      setSyncError(msg);
      return { ok: false, error: msg };
    }
  };

  const exportData = (): string => {
    const safeClone = {
      profile: state.profile,
      activePlan: state.activePlan,
      checkIns: state.checkIns,
      sessions: state.sessions,
      nextDayIndex: state.nextDayIndex,
    };
    return JSON.stringify(safeClone, null, 2);
  };

  const importData = (json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as Partial<UserDataSpace>;
      if (!parsed.profile || !parsed.activePlan) return false;
      updateCurrentSpace(() => ({
        profile: { ...INITIAL_STATE.profile, ...parsed.profile },
        activePlan: parsed.activePlan ?? DEFAULT_PLAN,
        checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        lastCheckInPromptDismissedAt: parsed.lastCheckInPromptDismissedAt ?? null,
        nextDayIndex: typeof parsed.nextDayIndex === 'number' ? parsed.nextDayIndex : 0,
      }));
      return true;
    } catch {
      return false;
    }
  };

  const resetDemoData = () => {
    updateCurrentSpace(() => defaultSpaceFor(currentUser?.name || 'Usuário', isAdmin));
  };

  const isCheckInDue = (() => {
    const lastCheckIn = state.checkIns[state.checkIns.length - 1];
    if (!lastCheckIn) return true;
    const daysSinceLast = (Date.now() - new Date(lastCheckIn.date).getTime()) / 86400000;
    if (daysSinceLast < state.admin.checkInIntervalDays) return false;
    if (state.lastCheckInPromptDismissedAt) {
      const daysSinceDismiss =
        (Date.now() - new Date(state.lastCheckInPromptDismissedAt).getTime()) / 86400000;
      if (daysSinceDismiss < 3) return false;
    }
    return true;
  })();

  return {
    state,
    currentUser,
    isAdmin,
    authReady,
    isServerMode,
    serverUrl,
    sessionToken,
    syncStatus,
    lastSyncAt,
    syncError,
    setTheme,
    toggleTheme,
    updateProfile,
    updateAdmin,
    saveWorkoutPlan,
    addBodyCheckIn,
    dismissCheckInBanner,
    recordWorkoutSession,
    getPreviousMaxWeight,
    loginUser,
    logoutUser,
    addUser,
    updateUser,
    toggleUserActive,
    deleteUser,
    forceSaveNow,
    exportData,
    importData,
    resetDemoData,
    isCheckInDue,
  };
}
