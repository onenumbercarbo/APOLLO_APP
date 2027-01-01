import { Check, Loader2, TriangleAlert } from 'lucide-react';
import type { ApolloStore } from '../hooks/useApolloStore';
import type { WorkoutSessionLog } from '../types/apollo';
import { fmt, sessionsThisWeek } from '../utils';

export interface Summary {
  session: WorkoutSessionLog;
  plannedSets: number;
  records: { name: string; before: number; now: number }[];
}

export function SummaryPage({ summary, store, onClose }: { summary: Summary; store: ApolloStore; onClose: () => void }) {
  const { session, plannedSets, records } = summary;
  const week = sessionsThisWeek(store.space?.sessions ?? []);
  const goal = store.space?.profile.daysPerWeek ?? 0;
  const done = session.exercises.reduce((n, e) => n + e.sets.length, 0);
  const stats = [
    { value: `${session.durationMinutes} min`, label: 'de treino' },
    { value: `${fmt(session.totalVolume, 0)} kg`, label: 'de volume total' },
    { value: `${done} de ${Math.max(plannedSets, done)}`, label: 'séries feitas' },
    { value: String(records.length), label: records.length === 1 ? 'recorde de carga' : 'recordes de carga' },
  ];
  return (
    <main className="auth auth-top summary">
      <img src={`${import.meta.env.BASE_URL}apollo-emblem.webp`} alt="" width={120} height={115} />
      <div>
        <h1 className="title-xl">Treino {session.dayCode} concluído</h1>
        <p className="muted">
          {week} {week === 1 ? 'treino' : 'treinos'} nesta semana. {week >= goal ? 'Meta cumprida.' : `${goal - week === 1 ? 'Falta 1' : `Faltam ${goal - week}`} para a sua meta.`}
        </p>
      </div>
      <dl className="stats">
        {stats.map((s) => <div key={s.label}><dd>{s.value}</dd><dt>{s.label}</dt></div>)}
      </dl>
      {records.map((r) => (
        <div key={r.name} className="card row-between">
          <div>
            <p className="gold">Novo recorde</p>
            <strong>{r.name}</strong>
            <p className="muted small">Antes {fmt(r.before)} kg</p>
          </div>
          <span className="record gold">{fmt(r.now)} <small>kg</small></span>
        </div>
      ))}
      <SaveState store={store} />
      <button type="button" className="btn btn-primary push" onClick={onClose}>Voltar ao início</button>
    </main>
  );
}

function SaveState({ store }: { store: ApolloStore }) {
  if (!store.isServerMode) return <p className="muted with-icon"><Check size={18} aria-hidden="true" />Salvo neste aparelho</p>;
  if (store.syncStatus === 'error') {
    return (
      <div role="alert" className="stack-sm">
        <p className="error with-icon"><TriangleAlert size={18} aria-hidden="true" />Ainda não foi salvo. {store.syncError}</p>
        <button type="button" className="btn btn-secondary" onClick={() => void store.saveNow()}>Tentar salvar de novo</button>
      </div>
    );
  }
  return store.syncStatus === 'saving' ? (
    <p className="muted with-icon" role="status"><Loader2 size={18} className="spin" aria-hidden="true" />Salvando na sua conta</p>
  ) : (
    <p className="muted with-icon" role="status"><Check size={18} className="accent" aria-hidden="true" />Salvo na sua conta</p>
  );
}
