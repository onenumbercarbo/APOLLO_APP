import { useState } from 'react';
import type { BodyCheckIn } from '../types/apollo';
import { fmt, parseNum } from '../utils';
import { Dialog, ErrorText, Field } from './ui';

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

export function CheckInDialog({ previous, onClose, onSave }: {
  previous?: BodyCheckIn;
  onClose: () => void;
  onSave: (data: Omit<BodyCheckIn, 'id' | 'date'>, generate: boolean) => void;
}) {
  const [values, setValues] = useState<Partial<Record<Metric, string>>>({});
  const [generate, setGenerate] = useState(false);
  const [error, setError] = useState('');
  const set = (key: Metric) => (v: string) => setValues((prev) => ({ ...prev, [key]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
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
    onSave(out as Omit<BodyCheckIn, 'id' | 'date'>, generate);
  };

  return (
    <Dialog title="Novo check-in" onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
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
        <details>
          <summary>Mais medidas da balança (opcional)</summary>
          <div className="grid-2">
            {EXTRA.map((m) => (
              <Field key={m.key} label={m.label} inputMode="decimal" value={values[m.key] ?? ''} onChange={set(m.key)} />
            ))}
          </div>
        </details>
        <label className="check-row">
          <input type="checkbox" checked={generate} onChange={(e) => setGenerate(e.target.checked)} />
          Gerar um treino novo com estes dados
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="btn btn-primary">Salvar check-in</button>
      </form>
    </Dialog>
  );
}
