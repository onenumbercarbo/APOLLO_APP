import { analyzeBody, describePlan } from '../data/bodyAnalysis';
import type { UserProfile, WorkoutPlan } from '../types/apollo';

/** Como a pessoa está e por que este treino foi proposto. */
export function PlanAnalysis({ profile, plan, onEdit }: { profile: UserProfile; plan: WorkoutPlan; onEdit?: () => void }) {
  const body = analyzeBody(profile);
  return (
    <section className="card stack">
      {body && (
        <div className="stack-sm">
          <h2 className="title-md">Sua condição física</h2>
          {body.lines.map((line) => <p key={line}>{line}</p>)}
          {onEdit && <button type="button" className="link-btn" onClick={onEdit}>Corrigir altura, peso ou idade</button>}
        </div>
      )}
      <div className="stack-sm">
        <h2 className="title-md">Treino proposto</h2>
        <p>{describePlan(plan)}</p>
        {plan.rationale && <p>{plan.rationale}</p>}
      </div>
      <p className="muted small">
        {body?.seeDoctor && 'Pelos seus dados, converse com um médico antes de começar. '}
        Esta é uma leitura geral das medidas informadas, não uma avaliação médica.
      </p>
    </section>
  );
}
