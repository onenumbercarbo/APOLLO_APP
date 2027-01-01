import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Minus, Plus } from 'lucide-react';
import { HowToDialog } from '../components/ExerciseVideoPlayer';
import { ConfirmDialog, Dialog } from '../components/ui';
import { findCatalogExercise } from '../data/exerciseCatalog';
import type { WorkoutDay, WorkoutSessionLog } from '../types/apollo';
import { exerciseImage, fmt, lastWeight, parseNum } from '../utils';

interface SetDraft {
  previousWeight: number;
  weight: string;
  reps: string;
  completed: boolean;
}

interface Draft {
  dayId: string;
  startedAt: number;
  current: number;
  restEndsAt: number;
  sets: SetDraft[][];
}

interface PlayerPageProps {
  day: WorkoutDay;
  sessions: WorkoutSessionLog[];
  /** Guarda o treino em andamento na aba, para sobreviver a um recarregamento. */
  draftKey: string;
  onExit: () => void;
  onFinish: (session: WorkoutSessionLog) => void;
}

function loadDraft(key: string, day: WorkoutDay, sessions: WorkoutSessionLog[]): Draft {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null') as Draft | null;
    if (saved?.dayId === day.id && saved.sets.length === day.exercises.length) return saved;
  } catch {
    // Rascunho ilegível: começa do zero
  }
  return {
    dayId: day.id,
    startedAt: Date.now(),
    current: 0,
    restEndsAt: 0,
    sets: day.exercises.map((ex) => {
      const previous = lastWeight(sessions, ex.exerciseId) ?? ex.suggestedWeight;
      return Array.from({ length: Math.max(ex.targetSets, 1) }, () => ({
        previousWeight: previous,
        weight: fmt(previous, 2),
        reps: String(parseInt(ex.targetReps, 10) || 10),
        completed: false,
      }));
    }),
  };
}

export function PlayerPage({ day, sessions, draftKey, onExit, onFinish }: PlayerPageProps) {
  const [draft, setDraft] = useState<Draft>(() => loadDraft(draftKey, day, sessions));
  const [now, setNow] = useState(Date.now);
  const [howTo, setHowTo] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Sem armazenamento, o treino segue só em memória
    }
  }, [draft, draftKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  const resting = draft.restEndsAt > now;
  const wasResting = useRef(false);
  useEffect(() => {
    if (wasResting.current && !resting && draft.restEndsAt) navigator.vibrate?.(300);
    wasResting.current = resting;
  }, [resting, draft.restEndsAt]);

  const index = draft.current;
  const ex = day.exercises[index];
  const sets = draft.sets[index];
  const catalog = findCatalogExercise(ex.exerciseId, ex.name);
  const image = exerciseImage(ex.name, catalog?.movementPattern, ex.muscleGroup);
  const last = lastWeight(sessions, ex.exerciseId);
  const inSeconds = /\d\s*s/i.test(ex.targetReps);
  const isLastExercise = index === day.exercises.length - 1;
  const allSets = draft.sets.flat();
  const doneCount = allSets.filter((s) => s.completed).length;
  const restLeft = Math.ceil(Math.max(draft.restEndsAt - now, 0) / 1000);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const patchSet = (i: number, fn: (s: SetDraft) => Partial<SetDraft>) =>
    setDraft((d) => ({
      ...d,
      sets: d.sets.map((list, e) => (e === index ? list.map((s, j) => (j === i ? { ...s, ...fn(s) } : s)) : list)),
    }));
  const step = (i: number, by: number) =>
    patchSet(i, (s) => ({ weight: fmt(Math.max(0, (parseNum(s.weight) ?? s.previousWeight) + by), 2) }));
  const goTo = (i: number) => {
    patch({ current: i });
    topRef.current?.scrollIntoView();
  };

  const toggle = (i: number) => {
    const completing = !sets[i].completed;
    patchSet(i, (s) => ({
      completed: completing,
      weight: fmt(Math.min(parseNum(s.weight) ?? s.previousWeight, 2000), 2),
      reps: String(Math.min(Math.round(parseNum(s.reps) ?? 0), 1000)),
    }));
    if (completing) patch({ restEndsAt: Date.now() + ex.restSeconds * 1000 });
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {
      // Nada a limpar
    }
  };

  const finish = () => {
    // Só entram no histórico as séries que a pessoa marcou como feitas
    const exercises = day.exercises.flatMap((e, i) => {
      const done = draft.sets[i].filter((s) => s.completed).map((s, n) => ({
        setNumber: n + 1,
        previousWeight: s.previousWeight,
        weight: parseNum(s.weight) ?? 0,
        reps: parseNum(s.reps) ?? 0,
        completed: true,
      }));
      if (!done.length) return [];
      return [{
        exerciseId: e.exerciseId,
        name: e.name,
        maxWeight: Math.max(...done.map((s) => s.weight)),
        totalVolume: Math.round(done.reduce((sum, s) => sum + s.weight * s.reps, 0)),
        sets: done,
      }];
    });
    clearDraft();
    onFinish({
      id: `sess-${Date.now()}`,
      date: new Date().toISOString(),
      dayId: day.id,
      dayCode: day.code,
      dayTitle: day.title,
      durationMinutes: Math.min(Math.max(1, Math.round((Date.now() - draft.startedAt) / 60000)), 1440),
      totalVolume: exercises.reduce((sum, e) => sum + e.totalVolume, 0),
      exercises,
    });
  };

  return (
    <div className="player" ref={topRef}>
      <main className="player-main">
        <header className="player-head">
          <button type="button" className="icon-btn" onClick={() => setLeaving(true)} aria-label="Sair do treino">
            <ArrowLeft size={24} />
          </button>
          <strong>Exercício {index + 1} de {day.exercises.length}</strong>
          <span className="muted">{Math.floor((now - draft.startedAt) / 60000)} min de treino</span>
        </header>

        <div className="segments" role="group" aria-label="Exercícios do treino">
          {day.exercises.map((e, i) => {
            const done = draft.sets[i].every((s) => s.completed);
            return (
              <button
                key={i}
                type="button"
                className={done ? 'done' : ''}
                aria-current={i === index ? 'step' : undefined}
                aria-label={`${i + 1}. ${e.name}${done ? ', concluído' : ''}`}
                onClick={() => goTo(i)}
              />
            );
          })}
        </div>

        {image && <img className="player-image" src={image} alt={`Ilustração da execução de ${ex.name}`} />}

        <div>
          <h1 className="title-lg">{ex.name}</h1>
          <div className="row-between">
            <p className="muted">
              {ex.targetSets} séries de {ex.targetReps.replace('-', ' a ')}
              {last !== null && last > 0 ? `, última vez ${fmt(last)} kg` : ''}
            </p>
            <button type="button" className="link-btn" onClick={() => setHowTo(true)}>Como fazer</button>
          </div>
        </div>

        <ol className="sets">
          {sets.map((s, i) => (
            <li key={i} className={s.completed ? 'done' : ''}>
              <span className="set-n" aria-hidden="true">{i + 1}</span>
              <div className="stepper">
                <button type="button" onClick={() => step(i, -2.5)} aria-label={`Série ${i + 1}: diminuir 2,5 kg`}><Minus size={18} /></button>
                <label>
                  <input inputMode="decimal" aria-label={`Série ${i + 1}: carga em kg`} value={s.weight} onFocus={(e) => e.target.select()} onChange={(e) => patchSet(i, () => ({ weight: e.target.value }))} />
                  <small>kg</small>
                </label>
                <button type="button" onClick={() => step(i, 2.5)} aria-label={`Série ${i + 1}: aumentar 2,5 kg`}><Plus size={18} /></button>
              </div>
              <label className="reps">
                <input inputMode="numeric" aria-label={`Série ${i + 1}: ${inSeconds ? 'segundos' : 'repetições'}`} value={s.reps} onFocus={(e) => e.target.select()} onChange={(e) => patchSet(i, () => ({ reps: e.target.value }))} />
                <small>{inSeconds ? 's' : 'reps'}</small>
              </label>
              <button type="button" className="set-check" aria-pressed={s.completed} aria-label={`Série ${i + 1} feita`} onClick={() => toggle(i)}>
                <Check size={26} strokeWidth={3} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="link-btn"
          onClick={() =>
            setDraft((d) => ({
              ...d,
              sets: d.sets.map((list, e) => (e === index ? [...list, { ...list[list.length - 1], completed: false }] : list)),
            }))
          }
        >
          Adicionar série
        </button>
      </main>

      <footer className="player-foot">
        <div className="player-foot-in">
          {resting && (
            <div className="rest">
              <div>
                <p className="muted small">Descanso</p>
                <p className="rest-time" role="timer">{Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, '0')}</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => patch({ restEndsAt: draft.restEndsAt + 15000 })}>+15 s</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => patch({ restEndsAt: 0 })}>Pular</button>
            </div>
          )}
          <div className="btn-row">
            <button type="button" className={`btn ${isLastExercise ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFinishing(true)}>Finalizar</button>
            {!isLastExercise && (
              <button type="button" className="btn btn-primary" onClick={() => goTo(index + 1)}>
                Próximo
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </footer>

      {howTo && <HowToDialog exercise={ex} onClose={() => setHowTo(false)} />}
      {finishing && (doneCount === 0 ? (
        <Dialog title="Nenhuma série marcada" onClose={() => setFinishing(false)}>
          <p className="muted">Marque as séries que você fez para salvar o treino.</p>
          <button type="button" className="btn btn-primary" onClick={() => setFinishing(false)}>Voltar ao treino</button>
        </Dialog>
      ) : (
        <ConfirmDialog
          title="Finalizar treino?"
          text={doneCount === allSets.length ? 'Todas as séries foram feitas.' : `Você fez ${doneCount} de ${allSets.length} séries. Só as séries marcadas serão salvas.`}
          action="Finalizar"
          onConfirm={finish}
          onClose={() => setFinishing(false)}
        />
      ))}
      {leaving && (
        <Dialog title="Sair do treino?" onClose={() => setLeaving(false)}>
          <p className="muted">Você pode continuar depois, enquanto esta aba estiver aberta.</p>
          <div className="stack-sm">
            <button type="button" className="btn btn-primary" onClick={onExit}>Sair e continuar depois</button>
            <button type="button" className="btn btn-danger" onClick={() => { clearDraft(); onExit(); }}>Descartar este treino</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
