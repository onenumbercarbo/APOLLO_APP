import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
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

  if (!authReady) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg-app)',
          color: 'var(--text-secondary)',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
          <Loader2 size={20} className="spin" style={{ color: 'var(--accent)' }} />
          Verificando sessão...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginPage
        theme={state.admin.theme}
        serverUrl={serverUrl}
        onToggleTheme={toggleTheme}
        onSetServerUrl={(url) => updateAdmin({ appsScriptUrl: url })}
        onLogin={async (username, password) => {
          const res = await loginUser(username, password);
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
  const modelLabel = isServerMode
    ? `Servidor • ${state.admin.selectedModel}`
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
            isServerMode={isServerMode}
            serverUrl={serverUrl}
            sessionToken={sessionToken}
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
            isServerMode={isServerMode}
            serverUrl={serverUrl}
            sessionToken={sessionToken}
            syncStatus={syncStatus}
            lastSyncAt={lastSyncAt}
            syncError={syncError}
            onUpdateAdmin={updateAdmin}
            onSetTheme={setTheme}
            onAddUser={addUser}
            onToggleUserActive={toggleUserActive}
            onDeleteUser={deleteUser}
            onUpdateUser={updateUser}
            onForceSave={forceSaveNow}
            onExport={exportData}
            onImport={importData}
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
