import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { LineChart } from '../components/LineChart';
import { Segmented } from '../components/ui';
import type { UserDataSpace } from '../types/apollo';
import { daysAgo, fmt, shortDate } from '../utils';

/** Evolução de carga de um exercício já registrado. Não mostra números sem histórico. */
export function LoadProgress({ space, className = '' }: { space: UserDataSpace; className?: string }) {
  const { sessions } = space;
  const exercises = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const s of sessions) {
      for (const e of s.exercises) map.set(e.exerciseId, { name: e.name, count: (map.get(e.exerciseId)?.count ?? 0) + 1 });
    }
    return [...map].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.count - a.count);
  }, [sessions]);
  const [selected, setSelected] = useState('');
  const current = exercises.find((e) => e.id === selected) ?? exercises[0];

  if (!current) {
    return <p className={`card muted ${className}`}>Conclua seu primeiro treino para ver a evolução das cargas.</p>;
  }
  const points = sessions.flatMap((s) => {
    const ex = s.exercises.find((e) => e.exerciseId === current.id);
    return ex ? [{ date: s.date, label: shortDate(s.date), value: ex.maxWeight }] : [];
  });
  const first = points[0];
  const last = points[points.length - 1];
  const gain = Number((last.value - first.value).toFixed(1));

  return (
    <section className={`card stack-sm ${className}`}>
      <label className="select-title">
        <span className="muted small">Carga máxima por treino</span>
        <select value={current.id} onChange={(e) => setSelected(e.target.value)}>
          {exercises.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </label>
      <p className="big-number">{fmt(last.value)} <small>kg</small></p>
      <p className={gain > 0 ? 'accent' : 'muted'}>
        {points.length < 2
          ? 'Primeiro registro deste exercício'
          : gain === 0
            ? `Mesma carga desde ${shortDate(first.date)}`
            : `${fmt(Math.abs(gain))} kg a ${gain > 0 ? 'mais' : 'menos'} desde ${shortDate(first.date)}`}
      </p>
      {points.length > 1 && <LineChart name={current.name} unit="kg" points={points} />}
    </section>
  );
}

export function EvolutionPage({ space, onCheckIn }: { space: UserDataSpace; onCheckIn: () => void }) {
  const [tab, setTab] = useState<'loads' | 'body'>('loads');
  const [showAll, setShowAll] = useState(false);
  const { sessions, checkIns } = space;
  const recent = [...sessions].reverse();
  const visible = showAll ? recent : recent.slice(0, 8);

  return (
    <div className="page page-narrow">
      <header className="row-between">
        <h1 className="title-xl">Evolução</h1>
        <button type="button" className="btn btn-primary btn-sm" onClick={onCheckIn}>
          <Plus size={20} aria-hidden="true" />
          Check-in
        </button>
      </header>
      <Segmented label="O que ver" value={tab} onChange={setTab} options={[{ id: 'loads', label: 'Cargas' }, { id: 'body', label: 'Corpo' }]} />

      {tab === 'loads' ? (
        <>
          <LoadProgress space={space} />
          {recent.length > 0 && (
            <section>
              <h2 className="title-md">Últimos treinos</h2>
              <ul className="list">
                {visible.map((s) => (
                  <li key={s.id} className="list-row">
                    <div>
                      <strong>{s.dayTitle}</strong>
                      <p className="muted small">{shortDate(s.date)}, {s.durationMinutes} min</p>
                    </div>
                    <span className="num">{fmt(s.totalVolume, 0)} kg</span>
                  </li>
                ))}
              </ul>
              {recent.length > 8 && (
                <button type="button" className="link-btn" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? 'Mostrar menos' : `Ver todos os ${recent.length} treinos`}
                </button>
              )}
            </section>
          )}
        </>
      ) : checkIns.length === 0 ? (
        <p className="card muted">Nenhum check-in ainda. Registre suas medidas para ver a evolução do corpo.</p>
      ) : (
        <BodyHistory space={space} />
      )}
    </div>
  );
}

function BodyHistory({ space: { checkIns } }: { space: UserDataSpace }) {
  const series = [
    { label: 'Peso', unit: 'kg', field: 'weightKg' },
    { label: 'Gordura', unit: '%', field: 'bodyFatPct' },
    { label: 'Músculo', unit: '%', field: 'musclePct' },
  ] as const;
  const last = checkIns[checkIns.length - 1];
  const cell = (v: number | undefined, unit = '') => (v === undefined ? 'Sem registro' : `${fmt(v)}${unit}`);
  return (
    <>
      <p className="muted">Último check-in {daysAgo(last.date)}.</p>
      {series.map((s) => (
        <section key={s.field} className="card stack-sm">
          <h2 className="title-md">{s.label}</h2>
          <p className="big-number">{fmt(last[s.field])} <small>{s.unit}</small></p>
          {checkIns.length > 1 && (
            <LineChart name={s.label} unit={s.unit} points={checkIns.map((c) => ({ label: shortDate(c.date), value: c[s.field] }))} />
          )}
        </section>
      ))}
      <section>
        <h2 className="title-md">Todos os check-ins</h2>
        <ul className="list">
          {[...checkIns].reverse().map((c) => (
            <li key={c.id}>
              <details>
                <summary className="list-row">
                  <span>{shortDate(c.date)}</span>
                  <span className="num">{fmt(c.weightKg)} kg</span>
                </summary>
                <dl className="facts">
                  <div><dt>Gordura</dt><dd>{cell(c.bodyFatPct, '%')}</dd></div>
                  <div><dt>Músculo</dt><dd>{cell(c.musclePct, '%')}</dd></div>
                  <div><dt>IMC</dt><dd>{cell(c.bmi)}</dd></div>
                  <div><dt>Água</dt><dd>{cell(c.waterPct, '%')}</dd></div>
                  <div><dt>Gordura visceral</dt><dd>{cell(c.visceralFat)}</dd></div>
                  <div><dt>Massa esquelética</dt><dd>{cell(c.skeletalMusclePct, '%')}</dd></div>
                </dl>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
