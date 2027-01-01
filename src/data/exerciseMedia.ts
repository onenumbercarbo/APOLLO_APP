import { findCatalogExercise } from './exerciseCatalog';

/**
 * Demonstração de cada exercício do catálogo.
 * Padrão: horizontal (16:9), fundo claro e músculo trabalhado em vermelho.
 * Só entra aqui mídia que mostra exatamente o movimento. Na dúvida, deixe sem.
 *
 * Para incluir um vídeo novo: salve em public/videos/<id>.mp4 e acrescente o id em OWN_VIDEOS.
 */
export interface ExerciseMedia {
  video?: string;
  image?: string;
  /** Vídeo da SparkyFitness Library, que precisa de crédito. */
  credited?: boolean;
  note?: string;
}

const OWN_VIDEOS: string[] = [];

// Versão fixa da biblioteca, para que uma mudança lá não altere o app
const LIBRARY =
  'https://cdn.jsdelivr.net/gh/CodeWithCJ/SparkyFitnessExerciseLibrary@31d32aa52f1dcab0bb5c06b3a6f9489fa0c4278a/exercises';

const LIBRARY_VIDEOS: Record<string, string> = {
  'barra-fixa': 'sf-back-mch-0004_lever_assisted_chin_up',
  'encolhimento-barra': 'sf-back-bb-0016_barbell_shrug_behind_the_back',
  'elevacao-frontal': 'sf-shld-bb-0001_barbell_front_raise',
  'triceps-testa-halteres': 'sf-arms-db-0006_dumbbell_decline_triceps_extension',
  'afundo-passada': 'sf-legs-bb-0013_barbell_lunge',
  'elevacao-pelvica': 'sf-legs-bb-0057_barbell_hip_thrust',
  'panturrilha-sentado': 'sf-legs-bb-0023_barbell_seated_calf_raise',
};

/** Avisos para vídeos com o mesmo movimento, mas com equipamento ou posição diferente do nome. */
const VIDEO_NOTES: Record<string, string> = {
  'barra-fixa': 'O vídeo mostra a versão com apoio da máquina para os joelhos.',
  'encolhimento-barra': 'O vídeo mostra a barra atrás do corpo. Neste exercício, segure a barra à frente.',
  'elevacao-frontal': 'O vídeo mostra com barra. Neste exercício, use halteres.',
  'triceps-testa-halteres': 'O vídeo mostra no banco declinado. O banco reto também serve.',
  'afundo-passada': 'O vídeo mostra com barra. Neste exercício, segure um halter em cada mão.',
};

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
  const own = OWN_VIDEOS.includes(id);
  const folder = LIBRARY_VIDEOS[id];
  return {
    video: own ? `${base}videos/${id}.mp4` : folder && `${LIBRARY}/${folder}/${folder}_m_16_9.mp4`,
    image: IMAGES[id] && `${base}exercises/${IMAGES[id]}.jpg`,
    credited: !own && Boolean(folder),
    note: own ? undefined : VIDEO_NOTES[id],
  };
}
