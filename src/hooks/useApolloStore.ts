import { useEffect, useState } from 'react';
import { INITIAL_STATE } from '../data/initialState';
import type {
  AdminSettings,
  ApolloState,
  BodyCheckIn,
  ThemeMode,
  UserProfile,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types/apollo';

const STORAGE_KEY = 'apollo_app_state_v1';

function loadState(): ApolloState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<ApolloState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      profile: { ...INITIAL_STATE.profile, ...parsed.profile },
      admin: { ...INITIAL_STATE.admin, ...parsed.admin },
      activePlan: parsed.activePlan ?? INITIAL_STATE.activePlan,
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : INITIAL_STATE.checkIns,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : INITIAL_STATE.sessions,
    };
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
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const updateAdmin = (patch: Partial<AdminSettings>) => {
    setState((prev) => ({
      ...prev,
      admin: { ...prev.admin, ...patch },
    }));
  };

  const saveWorkoutPlan = (plan: WorkoutPlan) => {
    setState((prev) => ({
      ...prev,
      activePlan: plan,
      nextDayIndex: 0,
    }));
  };

  const addBodyCheckIn = (input: {
    weightKg: number;
    bodyFatPct: number;
    musclePct: number;
    note?: string;
  }) => {
    const newItem: BodyCheckIn = {
      id: `ci-${Date.now()}`,
      date: new Date().toISOString(),
      ...input,
    };
    setState((prev) => ({
      ...prev,
      checkIns: [...prev.checkIns, newItem],
      profile: {
        ...prev.profile,
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct,
        musclePct: input.musclePct,
      },
      lastCheckInPromptDismissedAt: null,
    }));
  };

  const dismissCheckInBanner = () => {
    setState((prev) => ({
      ...prev,
      lastCheckInPromptDismissedAt: new Date().toISOString(),
    }));
  };

  const recordWorkoutSession = (session: WorkoutSessionLog) => {
    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, session],
      nextDayIndex: (prev.nextDayIndex + 1) % Math.max(prev.activePlan.days.length, 1),
    }));
  };

  const getPreviousMaxWeight = (exerciseId: string, fallback: number): number => {
    for (let i = state.sessions.length - 1; i >= 0; i -= 1) {
      const found = state.sessions[i].exercises.find((e) => e.exerciseId === exerciseId);
      if (found) return found.maxWeight;
    }
    return fallback;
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
      setState((prev) => ({
        ...prev,
        ...parsed,
        admin: {
          ...prev.admin,
          ...parsed.admin,
          apiKey: prev.admin.apiKey,
          appsScriptUrl: prev.admin.appsScriptUrl,
          appsScriptToken: prev.admin.appsScriptToken,
        },
      }));
      return true;
    } catch {
      return false;
    }
  };

  const replaceSyncedState = (remote: Partial<ApolloState>) => {
    setState((prev) => ({
      ...prev,
      ...remote,
      profile: { ...prev.profile, ...remote.profile },
      activePlan: remote.activePlan ?? prev.activePlan,
      checkIns: Array.isArray(remote.checkIns) ? remote.checkIns : prev.checkIns,
      sessions: Array.isArray(remote.sessions) ? remote.sessions : prev.sessions,
      admin: {
        ...prev.admin,
        ...remote.admin,
        apiKey: prev.admin.apiKey,
        appsScriptUrl: prev.admin.appsScriptUrl,
        appsScriptToken: prev.admin.appsScriptToken,
      },
    }));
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
    setTheme,
    toggleTheme,
    updateProfile,
    updateAdmin,
    saveWorkoutPlan,
    addBodyCheckIn,
    dismissCheckInBanner,
    recordWorkoutSession,
    getPreviousMaxWeight,
    exportData,
    importData,
    replaceSyncedState,
    resetDemoData,
    isCheckInDue,
  };
}
