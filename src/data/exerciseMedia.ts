import { findCatalogExercise } from './exerciseCatalog';

/**
 * Demonstração de cada exercício do catálogo.
 * Padrão: horizontal (16:9), boneco cinza, fundo escuro e músculo trabalhado em laranja.
 * Todo exercício do catálogo precisa de public/videos/<id>.mp4, com o movimento e o
 * equipamento exatos do nome. As animações são geradas em tools/animacoes.
 */
export interface ExerciseMedia {
  video?: string;
  image?: string;
}

const IMAGES: Record<string, string> = {
  'supino-reto-barra': 'press',
  'supino-inclinado-halteres': 'incline_press',
  'crucifixo-polia': 'fly',
  'puxada-frontal': 'pull',
  'remada-curvada': 'row',
  'encolhimento-halteres': 'shrug',
  'desenvolvimento-halteres': 'overhead_press',
  'elevacao-lateral': 'lateral_raise',
  'rosca-direta-barra': 'curl',
};

export function findExerciseMedia(exerciseId: string, name: string): ExerciseMedia {
  const id = findCatalogExercise(exerciseId, name)?.id;
  if (!id) return {};
  const base = import.meta.env.BASE_URL;
  return {
    video: `${base}videos/${id}.mp4`,
    image: IMAGES[id] && `${base}exercises/${IMAGES[id]}.jpg`,
  };
}
