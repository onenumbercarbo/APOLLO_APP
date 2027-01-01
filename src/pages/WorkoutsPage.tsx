import { useState } from 'react';
import { ChevronRight, Loader2, Play, Sparkles } from 'lucide-react';
import { HowToDialog } from '../components/ExerciseVideoPlayer';
import { Choice, ErrorText, Field, Segmented } from '../components/ui';
import type { ApolloStore } from '../hooks/useApolloStore';
import { generateLocalDemoPlan, generateWorkoutWithGemini } from '../services/geminiService';
import type { ExperienceLevel, UserDataSpace, UserGoal, UserProfile, WorkoutDay, WorkoutExercise, WorkoutPlan } from '../types/apollo';
import { exerciseCount, fmt, GOAL_LABELS, parseNum } from '../utils';

interface WorkoutsPageProps {
  store: ApolloStore;
  space: UserDataSpace;
  generating: boolean;
  onGenerating: (on: boolean) => void;
  onStart: (day: WorkoutDay) => void;
  onToast: (text: string) => void;
}

export function WorkoutsPage({ store, space, generating, onGenerating, onStart, onToast }: WorkoutsPageProps) {
  const plan = space.activePlan;
  if (generating) {
    return (
      <Generator
        store={store}
        profile={space.profile}
        onCancel={() => onGenerating(false)}
        onSave={(next) => {
          store.savePlan(next);
          onGenerating(false);
          onToast('Novo treino salvo.');
        }}
      />
    );
  }
  return (
    <div className="page page-narrow">
      <header className="row-between wrap">
        <div>
          <h1 className="title-xl">Seus treinos</h1>
          <p className="muted">{plan.name}</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => onGenerating(true)}>
          <Sparkles size={20} aria-hidden="true" />
          Gerar novo treino
        </button>
      </header>
      <PlanView plan={plan} initialDay={space.nextDayIndex} onStart={onStart} />
      {plan.rationale && <p className="muted">{plan.rationale}</p>}
    </div>
  );
}

function PlanView({ plan, initialDay = 0, onStart }: { plan: WorkoutPlan; initialDay?: number; onStart?: (day: WorkoutDay) => void }) {
  const [selected, setSelected] = useState(initialDay);
  const [howTo, setHowTo] = useState<WorkoutExercise | null>(null);
  const day = plan.days[selected] ?? plan.days[0];
  return (
    <section className="stack">
      <div className="day-tabs" role="group" aria-label="Dias do plano">
        {plan.days.map((d) => (
          <button key={d.id} type="button" aria-pressed={d === day} aria-label={`Treino ${d.code}, ${d.title}`} onClick={() => setSelected(plan.days.indexOf(d))}>{d.code}</button>
        ))}
      </div>
      <div>
        <h2 className="title-lg">{day.title}</h2>
        <p className="muted">{exerciseCount(day.exercises.length)}, cerca de {day.estimatedMinutes} min</p>
      </div>
      {onStart && (
        <button type="button" className="btn btn-primary" onClick={() => onStart(day)}>
          <Play size={20} aria-hidden="true" />
          Começar treino {day.code}
        </button>
      )}
      <ul className="list">
        {day.exercises.map((ex, i) => (
          <li key={i}>
            <button type="button" className="list-row" onClick={() => setHowTo(ex)}>
              <span>
                <strong>{ex.name}</strong>
                <span className="muted small block">
                  {ex.targetSets} séries de {ex.targetReps.replace('-', ' a ')}, descanso de {ex.restSeconds} s
                </span>
              </span>
              {ex.suggestedWeight > 0 && <span className="num">{fmt(ex.suggestedWeight)} kg</span>}
              <ChevronRight size={18} className="muted" aria-hidden="true" />
              <span className="sr-only">Ver como fazer</span>
            </button>
          </li>
        ))}
      </ul>
      {howTo && <HowToDialog exercise={howTo} onClose={() => setHowTo(null)} />}
    </section>
  );
}

const LEVELS: { id: ExperienceLevel; label: string }[] = [
  { id: 'iniciante', label: 'Iniciante' },
  { id: 'intermediario', label: 'Intermediário' },
  { id: 'avancado', label: 'Avançado' },
];
const BODY_FIELDS = [
  { key: 'age', label: 'Idade', min: 12, max: 110 },
  { key: 'heightCm', label: 'Altura (cm)', min: 100, max: 250 },
  { key: 'weightKg', label: 'Peso (kg)', min: 20, max: 400 },
  { key: 'bodyFatPct', label: 'Gordura (%)', min: 1, max: 80 },
  { key: 'musclePct', label: 'Massa muscular (%)', min: 1, max: 95 },
] as const;
const TITLES = ['Confira seus dados', 'Qual é o seu objetivo?', 'Tudo pronto?'];

function Generator({ store, profile, onCancel, onSave }: {
  store: ApolloStore;
  profile: UserProfile;
  onCancel: () => void;
  onSave: (plan: WorkoutPlan) => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [body, setBody] = useState<Record<string, string>>(() =>
    Object.fromEntries(BODY_FIELDS.map((f) => [f.key, fmt(profile[f.key], 2)])),
  );
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const goals: UserGoal[] = draft.goals?.length ? draft.goals : [draft.goal];
  const patch = (p: Partial<UserProfile>) => setDraft((d) => ({ ...d, ...p }));
  const toggleGoal = (g: UserGoal) => {
    const next = goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g];
    if (next.length) patch({ goals: next, goal: next[0] });
  };

  const next = () => {
    setError('');
    if (step === 0) {
      const values: Partial<UserProfile> = {};
      for (const f of BODY_FIELDS) {
        const n = parseNum(body[f.key]);
        if (n === undefined || n < f.min || n > f.max) {
          return setError(`Confira o campo ${f.label}: use um valor de ${f.min} a ${f.max}.`);
        }
        values[f.key] = n;
      }
      patch(values);
    }
    setStep(step + 1);
  };

  const hasAi = Boolean(store.api || store.localApiKey);
  const generate = async () => {
    setBusy(true);
    setError('');
    store.updateProfile(draft);
    try {
      setPlan(
        store.api
          ? await store.api.generateWorkout(draft)
          : store.localApiKey
            ? await generateWorkoutWithGemini(draft, store.localApiKey, store.settings.selectedModel)
            : generateLocalDemoPlan(draft),
      );
    } catch (err) {
      setError(store.handleServerError(err));
    }
    setBusy(false);
  };

  if (plan) {
    return (
      <div className="page page-narrow">
        <div>
          <h1 className="title-xl">{plan.name}</h1>
          <p className="muted">{plan.rationale}</p>
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="btn-row">
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void generate()}>
            {busy && <Loader2 size={20} className="spin" aria-hidden="true" />}
            Gerar outro
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onSave(plan)}>Usar este treino</button>
        </div>
        <PlanView key={plan.id} plan={plan} />
        <button type="button" className="link-btn" onClick={onCancel}>Descartar e manter o treino atual</button>
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <div className="stack-sm">
        <p className="muted">Passo {step + 1} de 3</p>
        <h1 className="title-lg">{TITLES[step]}</h1>
        <div className="progress" aria-hidden="true">{TITLES.map((t, i) => <span key={t} className={i <= step ? 'on' : ''} />)}</div>
      </div>

      {step === 0 && (
        <form id="step" className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
          <Segmented label="Sexo" value={draft.sex} onChange={(sex) => patch({ sex })} options={[{ id: 'masculino', label: 'Masculino' }, { id: 'feminino', label: 'Feminino' }]} />
          <div className="grid-2">
            {BODY_FIELDS.map((f) => (
              <Field key={f.key} label={f.label} inputMode="decimal" value={body[f.key]} onChange={(v) => setBody((b) => ({ ...b, [f.key]: v }))} />
            ))}
          </div>
        </form>
      )}

      {step === 1 && (
        <>
          <div className="grid-2">
            {(Object.keys(GOAL_LABELS) as UserGoal[]).map((g) => (
              <Choice key={g} selected={goals.includes(g)} onClick={() => toggleGoal(g)}>{GOAL_LABELS[g]}</Choice>
            ))}
          </div>
          <section className="stack-sm">
            <h2 className="title-md">Dias por semana</h2>
            <div className="day-tabs" role="group" aria-label="Dias por semana">
              {[2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} type="button" aria-pressed={n === draft.daysPerWeek} onClick={() => patch({ daysPerWeek: n })}>{n}</button>
              ))}
            </div>
            {draft.daysPerWeek >= 6 && <p className="muted small">Com {draft.daysPerWeek} dias, pelo menos um será de recuperação leve.</p>}
          </section>
          <section className="stack-sm">
            <h2 className="title-md">Experiência</h2>
            {LEVELS.map((l) => <Choice key={l.id} selected={l.id === draft.level} onClick={() => patch({ level: l.id })}>{l.label}</Choice>)}
          </section>
        </>
      )}

      {step === 2 && (
        <>
          <dl className="facts card">
            <div><dt>Objetivo</dt><dd>{goals.map((g) => GOAL_LABELS[g]).join(' e ')}</dd></div>
            <div><dt>Dias por semana</dt><dd>{draft.daysPerWeek}</dd></div>
            <div><dt>Experiência</dt><dd>{LEVELS.find((l) => l.id === draft.level)?.label}</dd></div>
            <div><dt>Peso</dt><dd>{fmt(draft.weightKg)} kg</dd></div>
          </dl>
          <p className="muted">
            {hasAi
              ? 'Suas medidas e objetivos serão enviados à IA do Google para montar o treino. Seu nome não é enviado.'
              : 'Sem conexão com a IA, o treino será montado por regras prontas neste aparelho.'}
          </p>
          <p className="muted small">O treino sugerido não substitui a orientação de um profissional.</p>
        </>
      )}

      <ErrorText>{error}</ErrorText>
      <div className="btn-row">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => (step ? setStep(step - 1) : onCancel())}>{step ? 'Voltar' : 'Cancelar'}</button>
        {step < 2 ? (
          <button type={step === 0 ? 'submit' : 'button'} form={step === 0 ? 'step' : undefined} key={step} className="btn btn-primary" onClick={step === 0 ? undefined : next}>
            Continuar
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void generate()}>
            {busy ? <Loader2 size={20} className="spin" aria-hidden="true" /> : <Sparkles size={20} aria-hidden="true" />}
            {busy ? 'Montando seu treino' : 'Gerar treino'}
          </button>
        )}
      </div>
    </div>
  );
}
