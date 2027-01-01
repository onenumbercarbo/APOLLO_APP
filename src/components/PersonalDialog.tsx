import { useState } from 'react';
import type { Sex, UserProfile } from '../types/apollo';
import { BODY_FIELDS, fmt, parseNum } from '../utils';
import { Dialog, ErrorText, Field, Segmented } from './ui';

const FIELDS = BODY_FIELDS.slice(0, 3);

/** Corrige sexo, idade, altura e peso sem gerar outro treino. */
export function PersonalDialog({ profile, onClose, onSave }: {
  profile: UserProfile;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => void;
}) {
  const [sex, setSex] = useState<Sex | ''>(profile.age ? profile.sex : '');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, profile[f.key] ? fmt(profile[f.key], 2) : ''])),
  );
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sex) return setError('Escolha o sexo.');
    const patch: Partial<UserProfile> = { sex, goals: profile.goals?.length ? profile.goals : [profile.goal] };
    for (const f of FIELDS) {
      const n = parseNum(values[f.key]);
      if (n === undefined || n < f.min || n > f.max) {
        return setError(`Confira o campo ${f.label}: use um valor de ${f.min} a ${f.max}.`);
      }
      patch[f.key] = n;
    }
    onSave(patch);
  };

  return (
    <Dialog title="Corrigir meus dados" onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        <p className="muted">A análise e a nutrição são recalculadas na hora. Seu treino continua o mesmo, sem usar a IA.</p>
        <Segmented<Sex | ''> label="Sexo" value={sex} onChange={setSex} options={[{ id: 'masculino', label: 'Masculino' }, { id: 'feminino', label: 'Feminino' }]} />
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label} inputMode="decimal" value={values[f.key]} onChange={(v) => setValues((prev) => ({ ...prev, [f.key]: v }))} />
        ))}
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="btn btn-primary">Salvar</button>
      </form>
    </Dialog>
  );
}
