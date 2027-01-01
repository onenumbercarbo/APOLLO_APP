import { MealPhoto } from '../components/MealPhoto';
import { MIN_AGE, nutritionGuide, type NutritionGuide } from '../data/nutrition';
import type { ApolloStore } from '../hooks/useApolloStore';
import type { UserProfile } from '../types/apollo';
import { fmt, hasBodyData } from '../utils';

const span = ([low, high]: [number, number]) => (low === high ? fmt(low) : `${fmt(low)} a ${fmt(high)}`);

export function NutritionPage({ store, profile, onFillData }: { store: ApolloStore; profile: UserProfile; onFillData: () => void }) {
  const guide = nutritionGuide(profile);
  if (!hasBodyData(profile)) {
    return (
      <div className="page page-narrow">
        <h1 className="title-xl">Nutrição</h1>
        <section className="card stack">
          <p>Para sugerir líquidos, calorias, proteína e carboidrato, o app precisa da sua idade, altura e medidas.</p>
          <button type="button" className="btn btn-primary" onClick={onFillData}>Preencher meus dados</button>
        </section>
      </div>
    );
  }
  return (
    <div className="page page-narrow">
      <header>
        <h1 className="title-xl">Nutrição</h1>
        <p className="muted">{guide ? 'Sugestão por dia, com base nas suas medidas e no seu objetivo.' : 'Orientações simples para o dia a dia.'}</p>
      </header>

      {guide ? (
        <>
          <div className="grid-2 nutrition">
            <Amount label="Líquidos" value={span(guide.liquids)} unit="litros" />
            <Amount label="Calorias" value={fmt(guide.calories)} unit="kcal" />
            <Amount label="Proteína" value={span(guide.protein)} unit="g" />
            <Amount label="Carboidrato" value={span(guide.carbs)} unit="g" />
          </div>
          <p>{guide.why} O restante vem das gorduras, de {span(guide.fat)} g.</p>
          {store.api && <MealPhoto store={store} dailyCalories={guide.calories} />}
        </>
      ) : (
        <p className="card">Antes dos {MIN_AGE} anos, as necessidades mudam com o crescimento. Por isso o app não sugere quantidades. Um nutricionista pode orientar você.</p>
      )}

      <section className="card stack-sm" aria-labelledby="nutri-care">
        <h2 id="nutri-care" className="title-md">Antes de seguir</h2>
        <p>
          São estimativas gerais, não uma dieta. Procure um nutricionista ou médico antes de mudar a alimentação se você está grávida ou
          amamentando, ou se tem diabetes, doença nos rins, no fígado ou no coração (como insuficiência cardíaca), ou histórico de transtorno alimentar.
        </p>
      </section>

      <section className="stack-sm">
        <h2 className="title-md">No dia a dia</h2>
        <dl className="tips">
          <div>
            <dt>Líquidos</dt>
            <dd>Beba aos poucos, ao longo do dia. Em dias de treino, some cerca de meio litro por hora de exercício. Em treino intenso ou com muito calor, chegue perto de 800 ml por hora.</dd>
          </div>
          <div>
            <dt>Proteína</dt>
            <dd>
              {guide && `Divida em 4 refeições, com ${span([Math.round(guide.protein[0] / 4), Math.round(guide.protein[1] / 4)])} g em cada. `}
              Boas fontes: frango, peixe, carne magra, ovos, leite, iogurte, feijão e lentilha. Um filé de 100 g de frango grelhado tem cerca de 32 g.
            </dd>
          </div>
          <div>
            <dt>Carboidrato</dt>
            <dd>Prefira arroz, feijão, batata, mandioca, aveia e frutas. Parte dele antes e depois do treino ajuda na energia. Em 100 g de arroz cozido há cerca de 28 g.</dd>
          </div>
          <div>
            <dt>Qualidade</dt>
            <dd>Dê preferência a alimentos frescos ou pouco processados, com verduras e legumes todos os dias. Evite os ultraprocessados.</dd>
          </div>
        </dl>
      </section>

      {guide && <HowWeCalculate guide={guide} profile={profile} />}
    </div>
  );
}

function Amount({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="card metric">
      <p className="muted small">{label}</p>
      <p className="metric-value">{value} <small>{unit}</small></p>
    </div>
  );
}

function HowWeCalculate({ guide, profile }: { guide: NutritionGuide; profile: UserProfile }) {
  return (
    <details>
      <summary>Como calculamos</summary>
      <div className="stack-sm muted">
        <p>
          Calorias: seu corpo gasta cerca de {fmt(guide.restingCalories)} kcal em repouso (fórmula de Mifflin-St Jeor). Com {profile.daysPerWeek} dias
          de treino por semana, multiplicamos por {fmt(guide.activityFactor, 3)} e ajustamos ao objetivo. Em algumas pessoas o gasto real é bem diferente.
        </p>
        <p>Proteína: {span(guide.proteinPerKg)} g por kg de peso, dentro da faixa da Sociedade Internacional de Nutrição Esportiva para quem treina.</p>
        <p>Gorduras: {guide.fatShare[0] * 100}% a {guide.fatShare[1] * 100}% das calorias, com um mínimo conforme o peso. Carboidrato: o que falta para completar o total.</p>
        <p>
          Líquidos: {span(guide.liquidsPerKg)} ml por kg de peso, estimativa usada na nutrição clínica.
          {guide.liquidsFloor > 0 && ` A partir dos 60 anos, o mínimo é de ${fmt(guide.liquidsFloor)} litros, da sociedade europeia ESPEN.`}
          {' '}No treino, a referência do Colégio Americano de Medicina do Esporte é de 400 a 800 ml por hora.
        </p>
        {guide.adjustedWeight && <p>Para proteína e líquidos, usamos um peso ajustado, porque sua gordura está acima da referência e o peso total daria valores altos demais.</p>}
        <p>Os números mudam quando você faz um check-in ou troca o objetivo ao gerar um treino.</p>
      </div>
    </details>
  );
}
