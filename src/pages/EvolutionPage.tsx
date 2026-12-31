import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClipboardCheck } from 'lucide-react';
import type { ApolloState } from '../types/apollo';

interface EvolutionPageProps {
  state: ApolloState;
  onOpenCheckIn: () => void;
}

export function EvolutionPage({ state, onOpenCheckIn }: EvolutionPageProps) {
  const { checkIns, sessions, activePlan } = state;

  const allExercises = useMemo(() => {
    const map = new Map<string, string>();
    activePlan.days.forEach((d) =>
      d.exercises.forEach((ex) => map.set(ex.exerciseId, ex.name)),
    );
    sessions.forEach((s) =>
      s.exercises.forEach((ex) => map.set(ex.exerciseId, ex.name)),
    );
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [activePlan, sessions]);

  const [selectedExId, setSelectedExId] = useState(
    allExercises[0]?.id ?? 'supino-reto-barra',
  );

  const bodyData = checkIns.map((ci) => ({
    date: new Date(ci.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
    peso: ci.weightKg,
    gordura: ci.bodyFatPct,
    musculo: ci.musclePct,
  }));

  const loadData = sessions
    .map((s) => {
      const ex = s.exercises.find((e) => e.exerciseId === selectedExId);
      if (!ex) return null;
      return {
        date: new Date(s.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
        carga: ex.maxWeight,
        volume: ex.totalVolume,
      };
    })
    .filter((x): x is { date: string; carga: number; volume: number } => Boolean(x));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Painel de Evolução</h1>
          <p className="page-subtitle">
            Compare sua composição corporal e a progressão de carga ao longo do tempo.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenCheckIn}>
          <ClipboardCheck size={16} />
          Novo Check-in
        </button>
      </div>

      <div className="admin-grid" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Composição Corporal</h2>
              <p className="card-subtitle">Peso (kg), % Gordura e % Músculo</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bodyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--chart-tooltip-bg)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="peso" name="Peso (kg)" stroke="var(--teal)" fill="var(--teal-soft)" strokeWidth={2.2} />
                <Area type="monotone" dataKey="musculo" name="% Músculo" stroke="var(--accent)" fill="var(--accent-soft)" strokeWidth={2.2} />
                <Area type="monotone" dataKey="gordura" name="% Gordura" stroke="var(--amber)" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ alignItems: 'center' }}>
            <div>
              <h2 className="card-title">Progressão por Exercício</h2>
              <p className="card-subtitle">Carga máxima registrada</p>
            </div>
            <select
              className="select"
              style={{ maxWidth: 210, padding: '7px 10px', fontSize: '0.82rem' }}
              value={selectedExId}
              onChange={(e) => setSelectedExId(e.target.value)}
            >
              {allExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ width: '100%', height: 240 }}>
            {loadData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={loadData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--chart-tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="carga" name="Carga Máx (kg)" stroke="var(--accent)" fill="var(--accent-soft)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Registre uma sessão com este exercício para ver o gráfico.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="admin-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Histórico de Check-ins</h2>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Peso</th>
                  <th>IMC</th>
                  <th>Gordura</th>
                  <th>Músculo</th>
                  <th>Água</th>
                  <th>Visceral</th>
                </tr>
              </thead>
              <tbody>
                {[...checkIns].reverse().map((ci) => (
                  <tr key={ci.id}>
                    <td>{new Date(ci.date).toLocaleDateString('pt-BR')}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>{ci.weightKg.toFixed(1).replace('.', ',')} kg</td>
                    <td className="tabular">{ci.bmi !== undefined ? ci.bmi.toFixed(1).replace('.', ',') : '—'}</td>
                    <td className="tabular">{ci.bodyFatPct.toFixed(1).replace('.', ',')}%</td>
                    <td className="tabular" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      {ci.musclePct.toFixed(1).replace('.', ',')}%
                    </td>
                    <td className="tabular">{ci.waterPct !== undefined ? `${ci.waterPct.toFixed(1).replace('.', ',')}%` : '—'}</td>
                    <td className="tabular">{ci.visceralFat !== undefined ? ci.visceralFat.toFixed(1).replace('.', ',') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Sessões Recentes</h2>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Treino</th>
                  <th>Duração</th>
                  <th>Volume</th>
                </tr>
              </thead>
              <tbody>
                {[...sessions].reverse().slice(0, 8).map((s) => (
                  <tr key={s.id}>
                    <td>{new Date(s.date).toLocaleDateString('pt-BR')}</td>
                    <td style={{ fontWeight: 600 }}>{s.dayCode} — {s.dayTitle}</td>
                    <td className="tabular">{s.durationMinutes} min</td>
                    <td className="tabular" style={{ color: 'var(--teal)', fontWeight: 600 }}>
                      {s.totalVolume.toLocaleString('pt-BR')} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
