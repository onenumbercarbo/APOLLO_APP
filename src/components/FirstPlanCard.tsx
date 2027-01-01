import { ChevronRight } from 'lucide-react';
import type { UserProfile } from '../types/apollo';
import { hasBodyData } from '../utils';

/** Ocupa o lugar do treino enquanto a pessoa não tem um feito com os dados dela. */
export function FirstPlanCard({ profile, onCreate }: { profile: UserProfile; onCreate: () => void }) {
  const ready = hasBodyData(profile);
  return (
    <section className="hero hero-plain">
      <div className="hero-text">
        <p className="hero-kicker">Seu primeiro treino</p>
        <h2>{ready ? 'Agora, seu objetivo' : 'Comece pelos seus dados'}</h2>
        <p>
          {ready
            ? 'Escolha o objetivo e os dias da semana para montar seu treino.'
            : 'Informe idade, altura e medidas para o treino ser feito para você.'}
        </p>
        <button type="button" className="btn btn-primary btn-lg" onClick={onCreate}>
          {ready ? 'Montar meu treino' : 'Preencher meus dados'}
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
