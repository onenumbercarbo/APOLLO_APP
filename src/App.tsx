import { useEffect, useRef, useState } from 'react';
import { Loader2, TriangleAlert } from 'lucide-react';
import { CheckInDialog } from './components/CheckInDialog';
import { Navigation } from './components/Navigation';
import { ConfirmDialog } from './components/ui';
import { useApolloStore } from './hooks/useApolloStore';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { CreatePasswordPage, LoginPage } from './pages/LoginPage';
import { NutritionPage } from './pages/NutritionPage';
import { PlayerPage } from './pages/PlayerPage';
import { SummaryPage, type Summary } from './pages/SummaryPage';
import { TodayPage } from './pages/TodayPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import type { NavTab, WorkoutDay, WorkoutSessionLog } from './types/apollo';
import { bestWeight, hasBodyData, needsFirstPlan } from './utils';

const draftKeyFor = (userId: string) => `apollo_treino_${userId}`;

function draftDayId(key: string): string | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null')?.dayId ?? null;
  } catch {
    return null;
  }
}

export default function App() {
  const store = useApolloStore();
  const { currentUser, space, isAdmin, api } = store;
  const [tab, setTab] = useState<NavTab>('today');
  const [activeDay, setActiveDay] = useState<WorkoutDay | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [generating, setGenerating] = useState(false);
  const [checkIn, setCheckIn] = useState(false);
  const [unsavedExit, setUnsavedExit] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(0);

  const showToast = (text: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(''), 4000);
  };

  // Cada pessoa que entra começa do início, sem telas abertas por outra
  const userId = currentUser?.id;
  useEffect(() => {
    setTab('today');
    setActiveDay(null);
    setSummary(null);
    setGenerating(false);
    setCheckIn(false);
    setUnsavedExit(false);
  }, [userId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, generating, activeDay, summary]);

  if (!store.authReady) {
    return <main className="loading" role="status"><Loader2 size={24} className="spin" aria-hidden="true" />Carregando</main>;
  }
  if (!currentUser) return <LoginPage store={store} />;
  if (store.mustChangePassword) return <CreatePasswordPage store={store} />;
  if (!space) return null;

  const draftKey = draftKeyFor(currentUser.id);

  const finishWorkout = (session: WorkoutSessionLog) => {
    const records = session.exercises.flatMap((e) => {
      const before = bestWeight(space.sessions, e.exerciseId);
      return before !== null && e.maxWeight > before ? [{ name: e.name, before, now: e.maxWeight }] : [];
    });
    store.recordSession(session);
    setSummary({ session, records, plannedSets: activeDay?.exercises.reduce((n, e) => n + e.targetSets, 0) ?? 0 });
    setActiveDay(null);
    setTab('today');
  };

  if (activeDay) {
    return (
      <PlayerPage
        key={activeDay.id}
        day={activeDay}
        sessions={space.sessions}
        draftKey={draftKey}
        onExit={() => setActiveDay(null)}
        onFinish={finishWorkout}
      />
    );
  }
  if (summary) return <SummaryPage summary={summary} store={store} onClose={() => setSummary(null)} />;

  const pendingId = draftDayId(draftKey);
  const pendingIndex = space.activePlan.days.findIndex((d) => d.id === pendingId);
  const todaySpace = pendingIndex === -1 ? space : { ...space, nextDayIndex: pendingIndex };
  const activeTab = tab === 'admin' && !isAdmin ? 'today' : tab;

  const firstPlan = needsFirstPlan(space);
  /** Primeiro os dados, depois o treino. */
  const createFirstPlan = () => {
    if (!hasBodyData(space.profile)) {
      setCheckIn(true);
      return;
    }
    setTab('workouts');
    setGenerating(true);
  };

  const exit = async (force = false) => {
    if (!(await store.logout(force))) {
      setUnsavedExit(true);
      return;
    }
    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      // Nada a limpar
    }
  };

  return (
    <div className="shell">
      <Navigation
        active={activeTab}
        isAdmin={isAdmin}
        onSelect={(next) => {
          setGenerating(false);
          setTab(next);
        }}
      />
      <main className="content">
        {store.syncStatus === 'error' && (
          <div className="banner" role="alert">
            <TriangleAlert size={20} aria-hidden="true" />
            <span className="grow">Há dados não salvos. {store.syncError}</span>
            <button type="button" className="link-btn" onClick={() => void store.saveNow()}>Salvar agora</button>
          </div>
        )}
        {activeTab === 'today' && (
          <TodayPage
            space={todaySpace}
            inProgress={pendingIndex !== -1}
            checkInIntervalDays={store.settings.checkInIntervalDays}
            onStart={setActiveDay}
            onCheckIn={() => setCheckIn(true)}
            onCreateFirstPlan={createFirstPlan}
          />
        )}
        {activeTab === 'workouts' && (
          <WorkoutsPage store={store} space={space} generating={generating} onGenerating={setGenerating} onStart={setActiveDay} onToast={showToast} onCreateFirstPlan={createFirstPlan} />
        )}
        {activeTab === 'nutrition' && <NutritionPage store={store} profile={space.profile} onFillData={() => setCheckIn(true)} />}
        {activeTab === 'evolution' && <EvolutionPage space={space} onCheckIn={() => setCheckIn(true)} />}
        {activeTab === 'account' && (
          <AccountPage store={store} onOpenAdmin={() => setTab('admin')} onLogout={() => void exit()} onToast={showToast} />
        )}
        {activeTab === 'admin' && api && <AdminPage store={store} api={api} onToast={showToast} />}
      </main>

      {checkIn && (
        <CheckInDialog
          profile={space.profile}
          firstPlan={firstPlan}
          previous={space.checkIns[space.checkIns.length - 1]}
          onClose={() => setCheckIn(false)}
          onSave={(data, personal, generate) => {
            store.addCheckIn(data, personal);
            setCheckIn(false);
            showToast('Check-in salvo.');
            if (generate) {
              setTab('workouts');
              setGenerating(true);
            }
          }}
        />
      )}
      {unsavedExit && (
        <ConfirmDialog
          danger
          title="Sair sem salvar?"
          text="Seus últimos dados não chegaram ao servidor e serão perdidos se você sair agora."
          action="Sair e perder"
          onClose={() => setUnsavedExit(false)}
          onConfirm={() => void exit(true)}
        />
      )}
      <div className="toast-area" role="status">{toast && <p className="toast">{toast}</p>}</div>
    </div>
  );
}
