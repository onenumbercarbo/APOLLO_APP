import { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import type { ApolloStore } from '../hooks/useApolloStore';
import { preparePhoto } from '../services/mealPhoto';
import type { MealAnalysis, MealEstimate, MealValues } from '../types/apollo';
import { fmt } from '../utils';
import { Choice, ErrorText, Field } from './ui';

const CASES = ['min', 'provavel', 'max'] as const;
const MACROS = [
  { key: 'proteina_g', label: 'Proteína' },
  { key: 'carboidrato_g', label: 'Carboidrato' },
  { key: 'gordura_g', label: 'Gordura' },
] as const;

const about = (e: MealEstimate, key: keyof MealValues, step = 1) => {
  const [min, mid, max] = CASES.map((c) => Math.round(e[c][key] / step) * step);
  return { mid: fmt(mid), range: min === max ? '' : `${fmt(min)} a ${fmt(max)}` };
};

function sum(items: MealEstimate[]): MealEstimate {
  const add = (c: (typeof CASES)[number]) =>
    items.reduce<MealValues>((t, it) => {
      for (const k of Object.keys(t) as (keyof MealValues)[]) t[k] += it[c][k];
      return t;
    }, { porcao_g: 0, proteina_g: 0, carboidrato_g: 0, gordura_g: 0, alcool_g: 0, calorias_kcal: 0 });
  return { min: add('min'), provavel: add('provavel'), max: add('max') };
}

/** Foto da refeição: uma chamada à IA. As respostas às perguntas recalculam no aparelho. */
export function MealPhoto({ store, dailyCalories }: { store: ApolloStore; dailyCalories: number }) {
  const [photo, setPhoto] = useState('');
  const [caption, setCaption] = useState('');
  const [meal, setMeal] = useState<MealAnalysis | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file?: File) => {
    if (!file) return;
    setError('');
    setMeal(null);
    setAnswers({});
    setCaption('');
    try {
      setPhoto(await preparePhoto(file));
    } catch {
      setPhoto('');
      setError('Não foi possível abrir esta foto. Escolha outra.');
    }
  };

  const analyze = async () => {
    if (!store.api) return;
    setBusy(true);
    setError('');
    try {
      const result = await store.api.analyzeMeal(photo.slice(photo.indexOf(',') + 1), caption);
      if (result.imagem_valida) setMeal(result);
      else setError(`Não foi possível analisar. ${result.motivo_invalida || 'Tente uma foto mais clara, de cima.'}`);
    } catch (err) {
      setError(store.handleServerError(err));
    }
    setBusy(false);
  };

  return (
    <section className="card stack" aria-labelledby="meal-title">
      <div className="stack-sm">
        <h2 id="meal-title" className="title-md">Foto da refeição</h2>
        {!meal && <p className="muted">Veja uma estimativa de calorias e nutrientes do prato. Fotografe de cima, com um talher ao lado para dar a escala.</p>}
      </div>
      {photo && <img className="meal-photo" src={photo} alt="Refeição escolhida" />}

      {photo && !meal && (
        <>
          <Field label="Descrição (opcional)" value={caption} onChange={setCaption} maxLength={200} placeholder="Ex.: patinho grelhado sem óleo" disabled={busy} />
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void analyze()}>
            {busy && <Loader2 size={20} className="spin" aria-hidden="true" />}
            {busy ? 'Analisando a foto' : 'Analisar refeição'}
          </button>
        </>
      )}
      {meal && <MealResult meal={meal} answers={answers} onAnswer={(q, o) => setAnswers({ ...answers, [q]: o })} dailyCalories={dailyCalories} />}
      <ErrorText>{error}</ErrorText>

      <label className={`btn file-btn ${photo ? 'btn-secondary' : 'btn-primary'}`} aria-disabled={busy}>
        <Camera size={20} aria-hidden="true" />
        {photo ? 'Escolher outra foto' : 'Escolher ou tirar foto'}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {!meal && <p className="muted small">A foto é enviada à IA do Google para ser analisada. O Apollo não guarda a foto nem o resultado. Evite mostrar pessoas ou documentos.</p>}
    </section>
  );
}

function MealResult({ meal, answers, onAnswer, dailyCalories }: {
  meal: MealAnalysis;
  answers: Record<number, number>;
  onAnswer: (question: number, option: number) => void;
  dailyCalories: number;
}) {
  const items = meal.itens.map((item, i) => {
    const q = meal.perguntas.findIndex((p) => p.item === i);
    const option = meal.perguntas[q]?.opcoes[answers[q]];
    return option ? { ...item, min: option.min, provavel: option.provavel, max: option.max, incertezas: [] } : item;
  });
  const total = sum(items);
  const kcal = about(total, 'calorias_kcal', 10);
  return (
    <>
      <div className="stack-sm" aria-live="polite">
        <div>
          <p className="muted small">Estimativa do prato</p>
          <p className="big-number">{kcal.mid} <small>kcal</small></p>
          {kcal.range && <p className="muted">Pode variar de {kcal.range} kcal</p>}
        </div>
        <dl className="facts">
          {MACROS.map(({ key, label }) => {
            const v = about(total, key);
            return <div key={key}><dt>{label}</dt><dd>{v.mid} g{v.range && <span className="muted"> ({v.range})</span>}</dd></div>;
          })}
        </dl>
        <p>Equivale a cerca de {Math.round((total.provavel.calorias_kcal / dailyCalories) * 100)}% das calorias sugeridas para o seu dia.</p>
      </div>

      {meal.perguntas.length > 0 && (
        <div className="stack">
          <p className="muted">Responda para melhorar a estimativa:</p>
          {meal.perguntas.map((q, qi) => (
            <div key={q.item} className="stack-sm" role="group" aria-label={q.pergunta}>
              <p><strong>{q.pergunta}</strong></p>
              <div className="btn-row">
                {q.opcoes.map((o, oi) => (
                  <Choice key={o.texto} selected={answers[qi] === oi} onClick={() => onAnswer(qi, oi)}>{o.texto}</Choice>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ul className="list">
        {items.map((item, i) => {
          const cal = about(item, 'calorias_kcal', 5);
          return (
            <li key={i} className="meal-item">
              <div className="row-between">
                <strong>{item.nome}</strong>
                <span className="num">{cal.mid} kcal</span>
              </div>
              <p className="muted small">
                Cerca de {about(item, 'porcao_g', 5).mid} g. Proteína {about(item, 'proteina_g').mid} g, carboidrato {about(item, 'carboidrato_g').mid} g, gordura {about(item, 'gordura_g').mid} g.
              </p>
              {item.incertezas.map((t) => <p key={t} className="muted small">{t}</p>)}
            </li>
          );
        })}
      </ul>
      <p className="muted small">
        {meal.referencia_escala && `Escala: ${meal.referencia_escala} `}
        É uma estimativa por foto e pode errar. Não use para calcular insulina ou outro tratamento.
      </p>
    </>
  );
}
