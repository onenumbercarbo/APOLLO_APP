import { useEffect, useState } from 'react';
import { DEFAULT_PLAN, INITIAL_STATE } from '../data/initialState';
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

const STORAGE_KEY = 'apollo_app_state_v1';
const LAST_ACTIVE_KEY = 'apollo_last_active_at';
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

function extractSpace(s: Partial<ApolloState>): UserDataSpace {
  return {
    profile: { ...INITIAL_STATE.profile, ...s.profile },
    activePlan: s.activePlan ?? DEFAULT_PLAN,
    checkIns: Array.isArray(s.checkIns) ? s.checkIns : INITIAL_STATE.checkIns,
    sessions: Array.isArray(s.sessions) ? s.sessions : INITIAL_STATE.sessions,
    lastCheckInPromptDismissedAt: s.lastCheckInPromptDismissedAt ?? null,
    nextDayIndex: typeof s.nextDayIndex === 'number' ? s.nextDayIndex : 0,
  };
}

function normalizeState(
  parsed: Partial<ApolloState>,
  forceLogout = false,
): ApolloState {
  const users: AppUserAccount[] =
    Array.isArray(parsed.users) && parsed.users.length > 0
      ? parsed.users.map((u) =>
          u.role === 'admin' && !u.password
            ? { ...u, password: 'apollo2026' }
            : u,
        )
      : [
          {
            id: 'user-admin',
            username: 'admin',
            name: parsed.profile?.name || 'Administrador',
            role: 'admin',
            password: 'apollo2026',
            createdAt: new Date().toISOString(),
            active: true,
          },
        ];

  const userDataById: Record<string, UserDataSpace> = {
    ...(parsed.userDataById ?? {}),
  };

  const fallbackAdmin = users.find((u) => u.role === 'admin') ?? users[0];
  if (!userDataById[fallbackAdmin.id]) {
    userDataById[fallbackAdmin.id] = extractSpace(parsed);
  }

  users.forEach((u) => {
    if (!userDataById[u.id]) {
      userDataById[u.id] = {
        profile: {
          ...INITIAL_STATE.profile,
          name: u.name,
        },
        activePlan: DEFAULT_PLAN,
        checkIns: [],
        sessions: [],
        lastCheckInPromptDismissedAt: null,
        nextDayIndex: 0,
      };
    }
  });

  const validCurrentId = forceLogout
    ? null
    : parsed.currentUserId === null
      ? null
      : users.some((u) => u.id === parsed.currentUserId && u.active)
        ? (parsed.currentUserId as string)
        : null;

  const activeSpace = validCurrentId
    ? userDataById[validCurrentId]
    : userDataById[fallbackAdmin.id];

  return {
    ...INITIAL_STATE,
    ...parsed,
    ...activeSpace,
    admin: { ...INITIAL_STATE.admin, ...parsed.admin },
    users,
    currentUserId: validCurrentId,
    userDataById,
  };
}

function loadState(): ApolloState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<ApolloState>;
    const lastActive = readLastActive();
    const isExpired =
      !parsed.currentUserId ||
      !lastActive ||
      Date.now() - lastActive > SESSION_TIMEOUT_MS;
    const next = normalizeState(parsed, isExpired);
    if (!isExpired && next.currentUserId) {
      writeLastActive();
    } else if (isExpired) {
      clearLastActive();
    }
    return next;
  } catch {
    return INITIAL_STATE;
  }
}

export function useApolloStore() {
  const [state, setState] = useState<ApolloState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.admin.theme);
  }, [state.admin.theme]);

  // Mantém a sessão ativa enquanto o app é usado e desloga após 2h sem acesso/atividade
  useEffect(() => {
    if (!state.currentUserId) return;

    let lastRecorded = readLastActive() || Date.now();
    writeLastActive(lastRecorded);

    const expireIfNeeded = () => {
      const stored = readLastActive();
      if (!stored || Date.now() - stored > SESSION_TIMEOUT_MS) {
        clearLastActive();
        setState((prev) => ({ ...prev, currentUserId: null }));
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

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (!expireIfNeeded()) {
          const now = Date.now();
          lastRecorded = now;
          writeLastActive(now);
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
    window.addEventListener('focus', handleVisibility);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.removeEventListener('scroll', touch);
      window.removeEventListener('touchstart', touch);
      window.removeEventListener('focus', handleVisibility);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [state.currentUserId]);

  const currentUser: AppUserAccount | null =
    state.users.find((u) => u.id === state.currentUserId) ?? null;

  const isAdmin = currentUser?.role === 'admin';

  const updateCurrentSpace = (
    updater: (space: UserDataSpace) => UserDataSpace,
  ) => {
    setState((prev) => {
      const uid = prev.currentUserId;
      if (!uid) return prev;
      const currentSpace: UserDataSpace =
        prev.userDataById[uid] ?? extractSpace(prev);
      const nextSpace = updater(currentSpace);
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
    setState((prev) => ({
      ...prev,
      admin: { ...prev.admin, theme },
    }));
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
  };

  const saveWorkoutPlan = (plan: WorkoutPlan) => {
    updateCurrentSpace((space) => ({
      ...space,
      activePlan: plan,
      nextDayIndex: 0,
    }));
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

  // Multi-user management
  const loginUser = (username: string, password: string): { ok: boolean; error?: string } => {
    const clean = username.trim().toLowerCase();
    const found = state.users.find(
      (u) => u.username.toLowerCase() === clean || u.id === username,
    );
    if (!found) return { ok: false, error: 'Usuário ou senha inválidos.' };
    if (!found.active) return { ok: false, error: 'Este usuário está desativado.' };
    if (found.password && found.password !== password) {
      return { ok: false, error: 'Usuário ou senha inválidos.' };
    }
    writeLastActive();
    setState((prev) => {
      const space = prev.userDataById[found.id] ?? {
        profile: { ...INITIAL_STATE.profile, name: found.name },
        activePlan: DEFAULT_PLAN,
        checkIns: [],
        sessions: [],
        lastCheckInPromptDismissedAt: null,
        nextDayIndex: 0,
      };
      return {
        ...prev,
        ...space,
        currentUserId: found.id,
        userDataById: {
          ...prev.userDataById,
          [found.id]: space,
        },
      };
    });
    return { ok: true };
  };

  const updateUserPassword = (
    userId: string,
    newPassword: string,
  ): { ok: boolean; error?: string } => {
    const clean = newPassword.trim();
    if (clean.length < 4) {
      return { ok: false, error: 'A senha deve ter pelo menos 4 caracteres.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, password: clean } : u,
      ),
    }));
    return { ok: true };
  };

  const updateUser = (input: {
    userId: string;
    name: string;
    username: string;
    password?: string;
    role: UserRole;
  }): { ok: boolean; error?: string } => {
    const target = state.users.find((u) => u.id === input.userId);
    if (!target) return { ok: false, error: 'Usuário não encontrado.' };

    const name = input.name.trim();
    const username = input.username.trim().toLowerCase().replace(/\s+/g, '');
    if (!name || !username) {
      return { ok: false, error: 'Informe nome e usuário (login).' };
    }

    if (
      state.users.some(
        (u) => u.id !== input.userId && u.username.toLowerCase() === username,
      )
    ) {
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
    if (target.id === state.currentUserId && input.role !== 'admin') {
      return { ok: false, error: 'Você não pode remover seu próprio acesso Admin.' };
    }

    setState((prev) => {
      const nextUsers = prev.users.map((u) =>
        u.id === input.userId
          ? {
              ...u,
              name,
              username,
              role: input.role,
              password: nextPwdRaw ? nextPwdRaw : u.password,
            }
          : u,
      );

      const existingSpace = prev.userDataById[input.userId];
      const nextUserData = existingSpace
        ? {
            ...prev.userDataById,
            [input.userId]: {
              ...existingSpace,
              profile: {
                ...existingSpace.profile,
                name,
              },
            },
          }
        : prev.userDataById;

      return {
        ...prev,
        users: nextUsers,
        userDataById: nextUserData,
        profile:
          prev.currentUserId === input.userId
            ? { ...prev.profile, name }
            : prev.profile,
      };
    });

    return { ok: true };
  };

  const logoutUser = () => {
    clearLastActive();
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const addUser = (input: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
  }): { ok: boolean; error?: string } => {
    const name = input.name.trim();
    const username = input.username.trim().toLowerCase().replace(/\s+/g, '');
    if (!name || !username) {
      return { ok: false, error: 'Informe nome e usuário (login).' };
    }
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
      createdAt: new Date().toISOString(),
      active: true,
    };
    const newSpace: UserDataSpace = {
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
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      userDataById: {
        ...prev.userDataById,
        [id]: newSpace,
      },
    }));
    return { ok: true };
  };

  const toggleUserActive = (userId: string): { ok: boolean; error?: string } => {
    const target = state.users.find((u) => u.id === userId);
    if (!target) return { ok: false, error: 'Usuário não encontrado.' };
    if (target.id === state.currentUserId) {
      return { ok: false, error: 'Você não pode desativar o usuário conectado.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, active: !u.active } : u,
      ),
    }));
    return { ok: true };
  };

  const deleteUser = (userId: string): { ok: boolean; error?: string } => {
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
      return {
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
        userDataById: nextMap,
      };
    });
    return { ok: true };
  };

  const exportData = (): string => {
    const safeClone = {
      ...state,
      admin: { ...state.admin, apiKey: '', appsScriptToken: '' },
    };
    return JSON.stringify(safeClone, null, 2);
  };

  const importData = (json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as Partial<ApolloState>;
      if (!parsed.profile || !parsed.activePlan) return false;
      setState((prev) =>
        normalizeState({
          ...parsed,
          admin: {
            ...prev.admin,
            ...parsed.admin,
            apiKey: prev.admin.apiKey,
            appsScriptUrl: prev.admin.appsScriptUrl,
            appsScriptToken: prev.admin.appsScriptToken,
          },
        }),
      );
      return true;
    } catch {
      return false;
    }
  };

  const replaceSyncedState = (remote: Partial<ApolloState>) => {
    setState((prev) =>
      normalizeState({
        ...prev,
        ...remote,
        admin: {
          ...prev.admin,
          ...remote.admin,
          apiKey: prev.admin.apiKey,
          appsScriptUrl: prev.admin.appsScriptUrl,
          appsScriptToken: prev.admin.appsScriptToken,
        },
      }),
    );
  };

  const resetDemoData = () => {
    setState((prev) => ({
      ...INITIAL_STATE,
      admin: {
        ...INITIAL_STATE.admin,
        apiKey: prev.admin.apiKey,
        theme: prev.admin.theme,
        appsScriptUrl: prev.admin.appsScriptUrl,
        appsScriptToken: prev.admin.appsScriptToken,
      },
    }));
  };

  const isCheckInDue = (() => {
    const lastCheckIn = state.checkIns[state.checkIns.length - 1];
    if (!lastCheckIn) return true;
    const daysSinceLast =
      (Date.now() - new Date(lastCheckIn.date).getTime()) / 86400000;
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
    toggleUserActive,
    deleteUser,
    updateUser,
    updateUserPassword,
    exportData,
    importData,
    replaceSyncedState,
    resetDemoData,
    isCheckInDue,
  };
}
