import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { ExerciseVideoPlayer } from '../components/ExerciseVideoPlayer';
import { findCatalogExercise } from '../data/exerciseCatalog';
import type {
  WorkoutDay,
  WorkoutSessionLog,
  WorkoutSetLog,
} from '../types/apollo';

interface WorkoutPlayerPageProps {
  day: WorkoutDay;
  sessions: WorkoutSessionLog[];
  getPreviousMaxWeight: (exerciseId: string, fallback: number) => number;
  onFinishSession: (session: WorkoutSessionLog) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkoutPlayerPage({
  day,
  sessions,
  getPreviousMaxWeight,
  onFinishSession,
}: WorkoutPlayerPageProps) {
  const [activeExIdx, setActiveExIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [setsByEx, setSetsByEx] = useState<Record<string, WorkoutSetLog[]>>(() => {
    const initial: Record<string, WorkoutSetLog[]> = {};
    day.exercises.forEach((ex) => {
      const prev = getPreviousMaxWeight(ex.exerciseId, ex.suggestedWeight);
      const repsNum = parseInt(ex.targetReps, 10) || 10;
      initial[ex.exerciseId] = Array.from({ length: ex.targetSets }, (_, i) => ({
        setNumber: i + 1,
        previousWeight: prev,
        weight: prev,
        reps: repsNum,
        completed: false,
      }));
    });
    return initial;
  });

  useEffect(() => {
    const timer = window.setInterval(() => setElapsedSec((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeEx = day.exercises[activeExIdx] ?? day.exercises[0];
  const catalogItem = useMemo(
    () => findCatalogExercise(activeEx.exerciseId, activeEx.name),
    [activeEx],
  );

  const activeSets = setsByEx[activeEx.exerciseId] ?? [];
  const prevMax = activeSets[0]?.previousWeight ?? activeEx.suggestedWeight;
  const currentMax = activeSets.reduce((m, s) => Math.max(m, s.weight), 0);
  const loadDelta = Number((currentMax - prevMax).toFixed(1));

  const totalCompletedExercises = day.exercises.filter((ex) =>
    (setsByEx[ex.exerciseId] ?? []).some((s) => s.completed),
  ).length;
  const progressPct = Math.round(
    (totalCompletedExercises / Math.max(day.exercises.length, 1)) * 100,
  );

  const exerciseHistory = useMemo(() => {
    const pts = sessions
      .map((s) => {
        const found = s.exercises.find((e) => e.exerciseId === activeEx.exerciseId);
        if (!found) return null;
        return {
          label: new Date(s.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
          carga: found.maxWeight,
        };
      })
      .filter((x): x is { label: string; carga: number } => Boolean(x));

    pts.push({ label: 'Hoje', carga: currentMax });
    return pts;
  }, [sessions, activeEx.exerciseId, currentMax]);

  const firstLoad = exerciseHistory[0]?.carga ?? currentMax;
  const totalGain = Number((currentMax - firstLoad).toFixed(1));

  const updateSet = (
    setNumber: number,
    patch: Partial<WorkoutSetLog>,
  ) => {
    setSetsByEx((prev) => ({
      ...prev,
      [activeEx.exerciseId]: (prev[activeEx.exerciseId] ?? []).map((s) =>
        s.setNumber === setNumber ? { ...s, ...patch } : s,
      ),
    }));
  };

  const addSet = () => {
    setSetsByEx((prev) => {
      const list = prev[activeEx.exerciseId] ?? [];
      const last = list[list.length - 1];
      return {
        ...prev,
        [activeEx.exerciseId]: [
          ...list,
          {
            setNumber: list.length + 1,
            previousWeight: last?.previousWeight ?? prevMax,
            weight: last?.weight ?? prevMax,
            reps: last?.reps ?? 10,
            completed: false,
          },
        ],
      };
    });
  };

  const handleFinish = () => {
    let totalVolume = 0;
    const exercises = day.exercises.map((ex) => {
      const sets = setsByEx[ex.exerciseId] ?? [];
      const activeDone = sets.filter((s) => s.completed);
      const used = activeDone.length > 0 ? activeDone : sets;
      const exVol = used.reduce((sum, s) => sum + s.weight * s.reps, 0);
      const maxW = used.reduce((m, s) => Math.max(m, s.weight), 0);
      totalVolume += exVol;
      return {
        exerciseId: ex.exerciseId,
        name: ex.name,
        maxWeight: maxW,
        totalVolume: Math.round(exVol),
        sets: used,
      };
    });

    onFinishSession({
      id: `sess-${Date.now()}`,
      date: new Date().toISOString(),
      dayId: day.id,
      dayCode: day.code,
      dayTitle: day.title,
      durationMinutes: Math.max(1, Math.round(elapsedSec / 60)),
      totalVolume: Math.round(totalVolume),
      exercises,
    });
  };

  return (
    <div>
      <div className="session-bar">
        <div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            TREINO EM ANDAMENTO
          </div>
          <div className="card-title" style={{ fontSize: '1.15rem' }}>
            Treino {day.code} • {day.title}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 200 }}>
          <span className="tag tabular">
            <Clock size={13} />
            {formatTimer(elapsedSec)}
          </span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="card-subtitle tabular" style={{ marginTop: 0, whiteSpace: 'nowrap' }}>
            {totalCompletedExercises} de {day.exercises.length}
          </span>
        </div>

        <button
          type="button"
          id="finish-workout-btn"
          className="btn btn-primary"
          onClick={handleFinish}
        >
          <Check size={16} />
          Finalizar Treino
        </button>
      </div>

      <div className="exercise-pills">
        {day.exercises.map((ex, idx) => (
          <button
            key={`${ex.exerciseId}-${idx}`}
            type="button"
            className={`exercise-pill ${idx === activeExIdx ? 'active' : ''}`}
            onClick={() => setActiveExIdx(idx)}
          >
            {idx + 1}. {ex.name}
          </button>
        ))}
      </div>

      <div className="player-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header" style={{ marginBottom: 12 }}>
              <div>
                <h1 className="card-title" style={{ fontSize: '1.3rem' }}>{activeEx.name}</h1>
                <p className="card-subtitle">
                  Meta: {activeEx.targetSets} séries × {activeEx.targetReps} • Descanso {activeEx.restSeconds}s
                </p>
              </div>
              <span className="tag tag-teal">{activeEx.muscleGroup}</span>
            </div>

            <ExerciseVideoPlayer
              exerciseId={activeEx.exerciseId}
              name={activeEx.name}
              pattern={catalogItem?.movementPattern ?? 'press'}
              youtubeQuery={catalogItem?.youtubeQuery ?? `${activeEx.name} execucao correta short`}
              muscleGroup={activeEx.muscleGroup}
            />
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClipboardList size={17} style={{ color: 'var(--teal)' }} />
              <h2 className="card-title" style={{ fontSize: '1rem' }}>Como executar</h2>
            </div>
            <ol className="steps-list">
              {(catalogItem?.steps ?? [
                'Mantenha a postura firme, coluna neutra e abdômen contraído.',
                'Controle a descida por 2 segundos até a amplitude confortável.',
                'Execute a subida com firmeza expirando no esforço.',
              ]).map((step, i) => (
                <li key={i}>
                  <span className="step-num">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            {catalogItem?.tip && (
              <p className="card-subtitle" style={{ marginTop: 12 }}>
                <strong>Dica:</strong> {catalogItem.tip}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Registrar Cargas &amp; Evolução</h2>
                <p className="card-subtitle">Altere a carga de cada série para acompanhar sua progressão</p>
              </div>
              <span className={`tag ${loadDelta >= 0 ? 'tag-accent' : ''}`} style={{ whiteSpace: 'nowrap' }}>
                <TrendingUp size={13} />
                {loadDelta > 0
                  ? `+${String(loadDelta).replace('.', ',')} kg vs. último`
                  : loadDelta === 0
                    ? 'Carga mantida'
                    : `${String(loadDelta).replace('.', ',')} kg`}
              </span>
            </div>

            <div className="data-table-wrap">
              <table className="sets-table">
                <thead>
                  <tr>
                    <th>Série</th>
                    <th>Anterior</th>
                    <th>Carga (kg)</th>
                    <th>Reps</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSets.map((set) => (
                    <tr key={set.setNumber}>
                      <td style={{ fontWeight: 600 }}>Série {set.setNumber}</td>
                      <td className="tabular" style={{ color: 'var(--text-muted)' }}>
                        {set.previousWeight} kg
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.5"
                          className="set-input tabular"
                          aria-label={`Carga da série ${set.setNumber}`}
                          value={set.weight}
                          onChange={(e) =>
                            updateSet(set.setNumber, {
                              weight: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="set-input tabular"
                          style={{ width: 62 }}
                          aria-label={`Repetições da série ${set.setNumber}`}
                          value={set.reps}
                          onChange={(e) =>
                            updateSet(set.setNumber, {
                              reps: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`set-check-btn ${set.completed ? 'done' : ''}`}
                          onClick={() => updateSet(set.setNumber, { completed: !set.completed })}
                        >
                          <CheckCircle2 size={14} />
                          {set.completed ? 'Concluído' : 'Marcar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 14 }}
              onClick={addSet}
            >
              <Plus size={14} />
              Adicionar Série
            </button>
          </div>

          <div className="card">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="card-title">Evolução da Carga</h2>
                <p className="card-subtitle">Histórico registrado para {activeEx.name}</p>
              </div>
              <span className="tag tag-accent tabular">
                {totalGain >= 0 ? '+' : ''}
                {String(totalGain).replace('.', ',')} kg no total
              </span>
            </div>

            <div style={{ width: '100%', height: 150 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={exerciseHistory} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradLoad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--chart-tooltip-bg)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="carga"
                    name="Carga máx (kg)"
                    stroke="var(--accent)"
                    strokeWidth={2.5}
                    fill="url(#gradLoad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
