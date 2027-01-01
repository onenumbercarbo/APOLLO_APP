import { Check, Play } from 'lucide-react';
import { FirstPlanCard } from '../components/FirstPlanCard';
import { LineChart } from '../components/LineChart';
import { findExerciseMedia } from '../data/exerciseMedia';
import type { BodyCheckIn, UserDataSpace, WorkoutDay } from '../types/apollo';
import { currentWeek, daysAgo, exerciseCount, fmt, needsFirstPlan, sessionsThisWeek, shortDate } from '../utils';
import { LoadProgress } from './EvolutionPage';

interface TodayPageProps {
  space: UserDataSpace;
  checkInIntervalDays: number;
  inProgress: boolean;
  onStart: (day: WorkoutDay) => void;
  onCheckIn: () => void;
  onCreateFirstPlan: () => void;
}

function dayImage(day: WorkoutDay): string | null {
  for (const ex of day.exercises) {
    const img = findExerciseMedia(ex.exerciseId, ex.name).image;
    if (img) return img;
  }
  return null;
}

export function TodayPage({ space, checkInIntervalDays, inProgress, onStart, onCheckIn, onCreateFirstPlan }: TodayPageProps) {
  const { profile, sessions, checkIns, activePlan, nextDayIndex } = space;
  const day = activePlan.days[nextDayIndex] ?? activePlan.days[0];
  const week = currentWeek(sessions);
  const done = sessionsThisWeek(sessions);
  const last = checkIns[checkIns.length - 1];
  const due = last && Date.now() - Date.parse(last.date) > checkInIntervalDays * 86400000;
  const image = dayImage(day);
  const recentLoads = sessions.some((s) => s.exercises.length);

  return (
    <div className="page">
      <h1 className="title-xl">Olá, {profile.name.split(' ')[0] || 'atleta'}</h1>

      {needsFirstPlan(space) && !inProgress ? (
        <FirstPlanCard profile={profile} onCreate={onCreateFirstPlan} />
      ) : (
        <section className={`hero ${image ? '' : 'hero-plain'}`}>
          {image && <img src={image} alt="" />}
          <div className="hero-text">
            <p className="hero-kicker">{inProgress ? 'Treino em andamento' : 'Próximo treino'}</p>
            <h2>{day.title}</h2>
            <p>{exerciseCount(day.exercises.length)}, cerca de {day.estimatedMinutes} min</p>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(day)}>
              <Play size={20} aria-hidden="true" />
              {inProgress ? 'Continuar treino' : `Começar treino ${day.code}`}
            </button>
          </div>
        </section>
      )}

      <div className="today-grid">
        {recentLoads && <LoadProgress space={space} className="desktop-only" />}
        <div className="stack">
          <section className="card">
            <div className="row-between">
              <h2 className="title-md">Sua semana</h2>
              <span className="muted">{done} de {profile.daysPerWeek} treinos</span>
            </div>
            <ol className="week">
              {week.map((d) => (
                <li key={d.name} className={`${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`}>
                  <span aria-hidden="true">{d.name[0]}</span>
                  <span className="week-day" aria-hidden="true">{d.done ? <Check size={18} strokeWidth={3} /> : d.day}</span>
                  <span className="sr-only">{d.name}, dia {d.day}{d.done ? ', treinou' : ''}{d.today ? ', hoje' : ''}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="stack-sm">
            <div className="row-between">
              <h2 className="title-md">Seu corpo</h2>
              <button type="button" className="link-btn" onClick={onCheckIn}>Fazer check-in</button>
            </div>
            {last ? (
              <>
                {due && <p className="muted small">Último check-in {daysAgo(last.date)}. Atualize quando puder.</p>}
                <div className="metrics">
                  <Metric label="Peso" unit="kg" field="weightKg" checkIns={checkIns} />
                  <Metric label="Gordura" unit="%" field="bodyFatPct" checkIns={checkIns} />
                  <Metric label="Músculo" unit="%" field="musclePct" checkIns={checkIns} />
                </div>
              </>
            ) : (
              <p className="card muted">Faça seu primeiro check-in para acompanhar peso, gordura e músculo ao longo do tempo.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, unit, field, checkIns }: {
  label: string;
  unit: string;
  field: 'weightKg' | 'bodyFatPct' | 'musclePct';
  checkIns: BodyCheckIn[];
}) {
  const recent = checkIns.slice(-6);
  const now = recent[recent.length - 1][field];
  const before = recent[recent.length - 2]?.[field];
  const delta = before === undefined ? null : Number((now - before).toFixed(1));
  return (
    <div className="card metric">
      <p className="muted small">{label}</p>
      <p className="metric-value">{fmt(now)} <small>{unit}</small></p>
      <p className="muted small">
        {delta === null ? 'Primeiro registro' : delta === 0 ? 'Sem mudança' : `${fmt(Math.abs(delta))} a ${delta > 0 ? 'mais' : 'menos'}`}
      </p>
      {recent.length > 1 && (
        <LineChart spark name={label} unit={unit} points={recent.map((c) => ({ label: shortDate(c.date), value: c[field] }))} />
      )}
    </div>
  );
}
