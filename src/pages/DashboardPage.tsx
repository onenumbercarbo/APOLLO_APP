import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ClipboardCheck,
  Clock,
  Play,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { ApolloState } from '../types/apollo';

interface DashboardPageProps {
  state: ApolloState;
  isCheckInDue: boolean;
  onOpenCheckIn: () => void;
  onDismissCheckIn: () => void;
  onStartWorkout: (dayId: string) => void;
  onGoToGenerator: () => void;
}

function fmt(num: number, decimals = 1): string {
  return num.toFixed(decimals).replace('.', ',');
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function DashboardPage({
  state,
  isCheckInDue,
  onOpenCheckIn,
  onDismissCheckIn,
  onStartWorkout,
  onGoToGenerator,
}: DashboardPageProps) {
  const { profile, checkIns, sessions, activePlan, nextDayIndex } = state;
  const firstName = profile.name.split(' ')[0] || 'Atleta';

  const latestCheckIn = checkIns[checkIns.length - 1];
  const prevCheckIn = checkIns.length > 1 ? checkIns[checkIns.length - 2] : undefined;

  const weightDelta = prevCheckIn ? latestCheckIn.weightKg - prevCheckIn.weightKg : 0;
  const fatDelta = prevCheckIn ? latestCheckIn.bodyFatPct - prevCheckIn.bodyFatPct : 0;
  const muscleDelta = prevCheckIn ? latestCheckIn.musclePct - prevCheckIn.musclePct : 0;

  const recentVolume = sessions.slice(-4).reduce((sum, s) => sum + s.totalVolume, 0);
  const olderVolume = sessions.slice(-8, -4).reduce((sum, s) => sum + s.totalVolume, 0);
  const volumePct =
    olderVolume > 0 ? Math.round(((recentVolume - olderVolume) / olderVolume) * 100) : 6;

  const chartData = checkIns.map((ci, idx) => {
    const sess = sessions[Math.min(idx * 2, sessions.length - 1)];
    const load = sess?.exercises?.[0]?.maxWeight ?? 65 + idx * 3;
    return {
      label: formatShortDate(ci.date),
      peso: ci.weightKg,
      musculo: ci.musclePct,
      gordura: ci.bodyFatPct,
      carga: load,
    };
  });

  const nextDay = activePlan.days[nextDayIndex] ?? activePlan.days[0];
  const volumeSpark = sessions.slice(-6).map((s, i) => ({ i, v: s.totalVolume }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Olá, {firstName}</h1>
          <p className="page-subtitle">
            Pronto para o treino de hoje? Acompanhe sua evolução corporal e de cargas.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={onOpenCheckIn}>
            <ClipboardCheck size={16} />
            Check-in
          </button>
          <button type="button" className="btn btn-primary" onClick={onGoToGenerator}>
            Gerar Novo Treino
          </button>
        </div>
      </div>

      {isCheckInDue && (
        <div className="checkin-banner">
          <div className="checkin-banner-text">
            <ClipboardCheck size={18} className="checkin-banner-icon" />
            <span>
              <strong>Check-in opcional:</strong> Atualize seu peso e % gordura/músculo para
              aferir sua evolução com precisão.
            </span>
          </div>
          <div className="checkin-banner-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onDismissCheckIn}>
              Depois
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenCheckIn}>
              Atualizar agora
            </button>
          </div>
        </div>
      )}

      <section className="kpi-grid" aria-label="Indicadores principais">
        <div className="card kpi-card">
          <div className="kpi-label">Peso Atual</div>
          <div className="kpi-row">
            <div>
              <div className="kpi-value tabular">
                {fmt(profile.weightKg)}
                <span className="kpi-unit">kg</span>
              </div>
              <div className={`kpi-delta ${weightDelta <= 0 ? 'teal' : 'neutral'}`} style={{ marginTop: 6 }}>
                {weightDelta <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {weightDelta > 0 ? '+' : ''}
                {fmt(weightDelta)} kg vs. anterior
              </div>
            </div>
            <div className="kpi-spark">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={checkIns}>
                  <Line type="monotone" dataKey="weightKg" stroke="var(--teal)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">% Gordura</div>
          <div className="kpi-row">
            <div>
              <div className="kpi-value tabular">
                {fmt(profile.bodyFatPct)}
                <span className="kpi-unit">%</span>
              </div>
              <div className={`kpi-delta ${fatDelta <= 0 ? 'teal' : 'neutral'}`} style={{ marginTop: 6 }}>
                {fatDelta <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {fatDelta > 0 ? '+' : ''}
                {fmt(fatDelta)}% vs. anterior
              </div>
            </div>
            <div className="kpi-spark">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={checkIns}>
                  <Line type="monotone" dataKey="bodyFatPct" stroke="var(--teal)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">% Músculo</div>
          <div className="kpi-row">
            <div>
              <div className="kpi-value tabular">
                {fmt(profile.musclePct)}
                <span className="kpi-unit">%</span>
              </div>
              <div className={`kpi-delta ${muscleDelta >= 0 ? 'positive' : 'neutral'}`} style={{ marginTop: 6 }}>
                {muscleDelta >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {muscleDelta >= 0 ? '+' : ''}
                {fmt(muscleDelta)}% vs. anterior
              </div>
            </div>
            <div className="kpi-spark">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={checkIns}>
                  <Line type="monotone" dataKey="musclePct" stroke="var(--accent)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">Volume Recente (4 treinos)</div>
          <div className="kpi-row">
            <div>
              <div className="kpi-value tabular">
                {recentVolume.toLocaleString('pt-BR')}
                <span className="kpi-unit">kg</span>
              </div>
              <div className={`kpi-delta ${volumePct >= 0 ? 'positive' : 'neutral'}`} style={{ marginTop: 6 }}>
                {volumePct >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {volumePct >= 0 ? '+' : ''}
                {volumePct}% vs. ciclo anterior
              </div>
            </div>
            <div className="kpi-spark">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={volumeSpark}>
                  <Line type="monotone" dataKey="v" stroke="var(--accent)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Evolução Corporal &amp; Cargas</h2>
              <p className="card-subtitle">Progresso consolidado dos seus últimos check-ins e treinos</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="tag tag-teal">Peso (kg)</span>
              <span className="tag tag-accent">% Músculo</span>
              <span className="tag tag-indigo">Carga Máx (kg)</span>
            </div>
          </div>

          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--teal)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--teal)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradLime" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--chart-tooltip-bg)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="peso" name="Peso (kg)" stroke="var(--teal)" strokeWidth={2.5} fill="url(#gradTeal)" />
                <Area type="monotone" dataKey="musculo" name="% Músculo" stroke="var(--accent)" strokeWidth={2.5} fill="url(#gradLime)" />
                <Area type="monotone" dataKey="carga" name="Carga Máx (kg)" stroke="var(--indigo)" strokeWidth={2.2} fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {nextDay && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div className="card-header" style={{ marginBottom: 8 }}>
                <div>
                  <div className="kpi-label">Próximo Treino</div>
                  <h2 className="card-title" style={{ fontSize: '1.22rem', marginTop: 2 }}>
                    {nextDay.code} — {nextDay.title}
                  </h2>
                  <p className="card-subtitle" style={{ textTransform: 'capitalize' }}>
                    Foco: {(profile.goals && profile.goals.length > 0 ? profile.goals : [profile.goal]).join(', ')} • {nextDay.focus}
                  </p>
                </div>
                <span className="tag">
                  <Clock size={12} />
                  {nextDay.estimatedMinutes} min
                </span>
              </div>

              <div className="preview-exercise-list">
                {nextDay.exercises.slice(0, 5).map((ex) => (
                  <div key={`${nextDay.id}-${ex.exerciseId}`} className="preview-exercise-row">
                    <span className="preview-exercise-name">{ex.name}</span>
                    <span className="preview-exercise-meta tabular">
                      {ex.targetSets}×{ex.targetReps}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              id="start-next-workout-btn"
              className="btn btn-primary btn-lg btn-full"
              onClick={() => onStartWorkout(nextDay.id)}
            >
              <Play size={17} />
              Iniciar Treino {nextDay.code}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
