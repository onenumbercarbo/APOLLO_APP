import { useState } from 'react';
import { bmiMismatch } from '../data/bodyAnalysis';
import type { BodyCheckIn, Sex, UserProfile } from '../types/apollo';
import { BODY_FIELDS, fmt, hasAgeAndHeight, parseNum } from '../utils';
import { Dialog, ErrorText, Field, Segmented } from './ui';

const PERSONAL = BODY_FIELDS.slice(0, 2);

type Metric = Exclude<keyof BodyCheckIn, 'id' | 'date' | 'note'>;

const MAIN: { key: Metric; label: string; unit: string; min: number; max: number }[] = [
  { key: 'weightKg', label: 'Peso (kg)', unit: 'kg', min: 20, max: 400 },
  { key: 'bodyFatPct', label: 'Gordura (%)', unit: '%', min: 1, max: 80 },
  { key: 'musclePct', label: 'Massa muscular (%)', unit: '%', min: 1, max: 95 },
];
const EXTRA: { key: Metric; label: string }[] = [
  { key: 'bmi', label: 'IMC' },
  { key: 'visceralFat', label: 'Gordura visceral' },
  { key: 'fatWeightKg', label: 'Peso da gordura (kg)' },
  { key: 'muscleWeightKg', label: 'Peso da massa muscular (kg)' },
  { key: 'skeletalMusclePct', label: 'Massa esquelética (%)' },
  { key: 'skeletalMuscleWeightKg', label: 'Peso da massa esquelética (kg)' },
  { key: 'waterPct', label: 'Água (%)' },
  { key: 'waterWeightKg', label: 'Peso da água (kg)' },
];

export function CheckInDialog({ profile, firstPlan, previous, onClose, onSave }: {
  profile: UserProfile;
  /** A pessoa ainda não tem treino próprio: o check-in leva direto à criação dele. */
  firstPlan: boolean;
  previous?: BodyCheckIn;
  onClose: () => void;
  onSave: (data: Omit<BodyCheckIn, 'id' | 'date'>, personal: Partial<UserProfile>, generate: boolean) => void;
}) {
  const [values, setValues] = useState<Partial<Record<Metric, string>>>({});
  const [generate, setGenerate] = useState(firstPlan);
  const askPersonal = !hasAgeAndHeight(profile);
  const [sex, setSex] = useState<Sex | ''>('');
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [warned, setWarned] = useState('');
  const set = (key: Metric) => (v: string) => setValues((prev) => ({ ...prev, [key]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const about: Partial<UserProfile> = {};
    if (askPersonal) {
      if (!sex) return setError('Escolha o sexo.');
      about.sex = sex;
      about.goals = profile.goals?.length ? profile.goals : [profile.goal];
      for (const f of PERSONAL) {
        const n = parseNum(personal[f.key] ?? '');
        if (n === undefined || n < f.min || n > f.max) {
          return setError(`Confira o campo ${f.label}: use um valor de ${f.min} a ${f.max}.`);
        }
        about[f.key] = n;
      }
    }
    const out: Partial<Record<Metric, number>> = {};
    for (const m of MAIN) {
      const n = parseNum(values[m.key] ?? '');
      if (n === undefined || n < m.min || n > m.max) {
        return setError(`Confira o campo ${m.label}: use um valor de ${m.min} a ${m.max}.`);
      }
      out[m.key] = n;
    }
    for (const m of EXTRA) {
      const text = values[m.key]?.trim();
      if (!text) continue;
      const n = parseNum(text);
      if (n === undefined || n > 500) return setError(`Confira o campo ${m.label}.`);
      out[m.key] = n;
    }
    // Avisa uma vez; salvar de novo sem mudar nada confirma os valores
    const mismatch = bmiMismatch({ ...profile, bmi: undefined, ...about, ...out });
    if (mismatch && mismatch !== warned) {
      setWarned(mismatch);
      return setError(`${mismatch} Se estiverem certos, salve de novo.`);
    }
    onSave(out as Omit<BodyCheckIn, 'id' | 'date'>, about, generate);
  };

  return (
    <Dialog title={askPersonal ? 'Seus dados' : 'Novo check-in'} onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        {askPersonal && (
          <>
            <p className="muted">Usamos estes dados para montar seu treino. Sexo, idade e altura são pedidos só desta vez.</p>
            <Segmented<Sex | ''> label="Sexo" value={sex} onChange={setSex} options={[{ id: 'masculino', label: 'Masculino' }, { id: 'feminino', label: 'Feminino' }]} />
            <div className="grid-2">
              {PERSONAL.map((f) => (
                <Field key={f.key} label={f.label} inputMode="decimal" value={personal[f.key] ?? ''} onChange={(v) => setPersonal((prev) => ({ ...prev, [f.key]: v }))} />
              ))}
            </div>
          </>
        )}
        {MAIN.map((m) => (
          <Field
            key={m.key}
            label={m.label}
            inputMode="decimal"
            value={values[m.key] ?? ''}
            onChange={set(m.key)}
            hint={previous ? `Último: ${fmt(previous[m.key] ?? 0)} ${m.unit}` : undefined}
          />
        ))}
        <details open={askPersonal}>
          <summary>Mais medidas da balança (opcional)</summary>
          <div className="grid-2">
            {EXTRA.map((m) => (
              <Field key={m.key} label={m.label} inputMode="decimal" value={values[m.key] ?? ''} onChange={set(m.key)} />
            ))}
          </div>
        </details>
        <label className="check-row">
          <input type="checkbox" checked={generate} onChange={(e) => setGenerate(e.target.checked)} />
          {firstPlan ? 'Montar meu treino com estes dados' : 'Gerar um treino novo com estes dados'}
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="btn btn-primary">{firstPlan && generate ? 'Salvar e continuar' : 'Salvar check-in'}</button>
      </form>
    </Dialog>
  );
}
