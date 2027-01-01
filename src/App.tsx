import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { CheckInModal } from './components/CheckInModal';
import { Sidebar } from './components/Sidebar';
import { useApolloStore } from './hooks/useApolloStore';
import { AdminPage } from './pages/AdminPage';
import { AiGeneratorPage } from './pages/AiGeneratorPage';
import { DashboardPage } from './pages/DashboardPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { LoginPage } from './pages/LoginPage';
import { MyWorkoutsPage } from './pages/MyWorkoutsPage';
import { WorkoutPlayerPage } from './pages/WorkoutPlayerPage';
import type { NavTab, WorkoutSessionLog } from './types/apollo';

export default function App() {
  const {
    state,
    currentUser,
    isAdmin,
    syncStatus,
    lastSyncAt,
    syncError,
    syncPullNow,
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
    exportData,
    importData,
    replaceSyncedState,
    resetDemoData,
    isCheckInDue,
  } = useApolloStore();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [activeDayId, setActiveDayId] = useState<string>(
    state.activePlan.days[state.nextDayIndex]?.id ?? state.activePlan.days[0]?.id ?? '',
  );
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  if (!currentUser) {
    return (
      <LoginPage
        theme={state.admin.theme}
        appsScriptUrl={state.admin.appsScriptUrl}
        appsScriptToken={state.admin.appsScriptToken}
        syncStatus={syncStatus}
        syncError={syncError}
        onToggleTheme={toggleTheme}
        onSyncPull={syncPullNow}
        onLogin={(username, password) => {
          const res = loginUser(username, password);
          if (res.ok) {
            setActiveTab('dashboard');
          }
          return res;
        }}
      />
    );
  }

  const effectiveTab: NavTab = !isAdmin && activeTab === 'admin' ? 'dashboard' : activeTab;

  const handleStartWorkout = (dayId: string) => {
    setActiveDayId(dayId);
    setActiveTab('player');
  };

  const handleFinishSession = (session: WorkoutSessionLog) => {
    recordWorkoutSession(session);
    setActiveTab('dashboard');
    showToast(
      `Treino ${session.dayCode} finalizado! Volume total: ${session.totalVolume.toLocaleString('pt-BR')} kg.`,
    );
  };

  const handleSaveCheckIn = (
    data: Omit<import('./types/apollo').BodyCheckIn, 'id' | 'date'>,
    recalibrateWithAi: boolean,
  ) => {
    addBodyCheckIn(data);
    setCheckInOpen(false);
    if (recalibrateWithAi) {
      setActiveTab('generator');
      showToast('Check-in salvo! Revise os dados e gere seu treino recalibrado.');
    } else {
      showToast('Check-in corporal salvo com sucesso!');
    }
  };

  const activeDay =
    state.activePlan.days.find((d) => d.id === activeDayId) ??
    state.activePlan.days[state.nextDayIndex] ??
    state.activePlan.days[0];

  const previousCheckIn = state.checkIns[state.checkIns.length - 1];
  const modelLabel = state.admin.appsScriptUrl.trim()
    ? `Apps Script • ${state.admin.selectedModel}`
    : state.admin.apiKey.trim()
      ? state.admin.selectedModel
      : 'Modo Demo';

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        theme={state.admin.theme}
        onToggleTheme={toggleTheme}
        profile={state.profile}
        modelLabel={modelLabel}
        isAdmin={isAdmin}
        onLogout={() => {
          logoutUser();
          setActiveTab('dashboard');
        }}
      />

      <main className="main-content">
        {effectiveTab === 'dashboard' && (
          <DashboardPage
            state={state}
            isCheckInDue={isCheckInDue}
            onOpenCheckIn={() => setCheckInOpen(true)}
            onDismissCheckIn={dismissCheckInBanner}
            onStartWorkout={handleStartWorkout}
            onGoToGenerator={() => setActiveTab('generator')}
          />
        )}

        {effectiveTab === 'generator' && (
          <AiGeneratorPage
            profile={state.profile}
            admin={state.admin}
            activePlan={state.activePlan}
            isAdmin={isAdmin}
            onUpdateProfile={updateProfile}
            onSavePlan={(plan) => {
              saveWorkoutPlan(plan);
              showToast(`Plano "${plan.name}" salvo como ativo!`);
            }}
            onStartWorkout={handleStartWorkout}
            onOpenAdmin={() => setActiveTab('admin')}
          />
        )}

        {effectiveTab === 'workouts' && (
          <MyWorkoutsPage
            plan={state.activePlan}
            onStartWorkout={handleStartWorkout}
          />
        )}

        {effectiveTab === 'player' && activeDay && (
          <WorkoutPlayerPage
            key={`${currentUser.id}-${activeDay.id}`}
            day={activeDay}
            sessions={state.sessions}
            getPreviousMaxWeight={getPreviousMaxWeight}
            onFinishSession={handleFinishSession}
          />
        )}

        {effectiveTab === 'evolution' && (
          <EvolutionPage
            state={state}
            onOpenCheckIn={() => setCheckInOpen(true)}
          />
        )}

        {effectiveTab === 'admin' && isAdmin && (
          <AdminPage
            state={state}
            admin={state.admin}
            currentUserId={currentUser.id}
            syncStatus={syncStatus}
            lastSyncAt={lastSyncAt}
            syncError={syncError}
            onUpdateAdmin={updateAdmin}
            onSetTheme={setTheme}
            onAddUser={addUser}
            onToggleUserActive={toggleUserActive}
            onDeleteUser={deleteUser}
            onUpdateUser={updateUser}
            onExport={exportData}
            onImport={importData}
            onReplaceSyncedState={replaceSyncedState}
            onResetDemo={resetDemoData}
            onToast={showToast}
          />
        )}
      </main>

      {checkInOpen && (
        <CheckInModal
          profile={state.profile}
          previousCheckIn={previousCheckIn}
          onClose={() => setCheckInOpen(false)}
          onSave={handleSaveCheckIn}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
