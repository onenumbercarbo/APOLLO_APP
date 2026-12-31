export interface ExerciseVideoMeta {
  url: string;
  poster?: string;
  credit: 'SparkyFitness' | 'Your Move';
}

const CDN = 'https://cdn.jsdelivr.net/gh/CodeWithCJ/SparkyFitnessExerciseLibrary@main/exercises';

function sf(folder: string, file: string, credit: 'SparkyFitness' | 'Your Move'): ExerciseVideoMeta {
  const thumbFile = file.replace(/_(9_16|16_9)\.mp4$/, '_thumb.webp');
  return {
    url: `${CDN}/${folder}/${file}`,
    poster: `${CDN}/${folder}/${thumbFile}`,
    credit,
  };
}

/** Mapeamento dos exercícios do catálogo para vídeos MP4 reais em loop */
export const EXERCISE_VIDEO_BY_ID: Record<string, ExerciseVideoMeta> = {
  // PEITO
  'supino-reto-barra': sf('sf-chest-bb-0001_barbell_bench_press', 'sf-chest-bb-0001_barbell_bench_press_m_9_16.mp4', 'Your Move'),
  'supino-inclinado-halteres': sf('sf-chest-bb-0006_barbell_incline_bench_press', 'sf-chest-bb-0006_barbell_incline_bench_press_m_16_9.mp4', 'SparkyFitness'),
  'supino-declinado': sf('sf-chest-mch-0002_lever_chest_press', 'sf-chest-mch-0002_lever_chest_press_m_9_16.mp4', 'Your Move'),
  'crucifixo-polia': sf('sf-chest-cbl-0021_cable_standing_up_straight_crossovers', 'sf-chest-cbl-0021_cable_standing_up_straight_crossovers_f_9_16.mp4', 'Your Move'),
  'paralelas-peito': sf('sf-chest-mch-0002_lever_chest_press', 'sf-chest-mch-0002_lever_chest_press_m_9_16.mp4', 'Your Move'),

  // COSTAS
  'puxada-frontal': sf('sf-back-cbl-0054_wide_grip_lat_pulldown', 'sf-back-cbl-0054_wide_grip_lat_pulldown_f_9_16.mp4', 'Your Move'),
  'barra-fixa': sf('sf-back-mch-0004_lever_assisted_chin_up', 'sf-back-mch-0004_lever_assisted_chin_up_m_16_9.mp4', 'SparkyFitness'),
  'remada-curvada': sf('sf-back-db-0001_dumbbell_one_arm_bent_over_row', 'sf-back-db-0001_dumbbell_one_arm_bent_over_row_m_9_16.mp4', 'Your Move'),
  'remada-baixa-triangulo': sf('sf-back-cbl-0050_seated_cable_rows', 'sf-back-cbl-0050_seated_cable_rows_f_9_16.mp4', 'Your Move'),

  // TRAPÉZIO
  'encolhimento-barra': sf('sf-back-bb-0016_barbell_shrug_behind_the_back', 'sf-back-bb-0016_barbell_shrug_behind_the_back_m_16_9.mp4', 'SparkyFitness'),
  'encolhimento-halteres': sf('sf-back-bb-0016_barbell_shrug_behind_the_back', 'sf-back-bb-0016_barbell_shrug_behind_the_back_m_16_9.mp4', 'SparkyFitness'),
  'remada-alta': sf('sf-back-bb-0016_barbell_shrug_behind_the_back', 'sf-back-bb-0016_barbell_shrug_behind_the_back_m_16_9.mp4', 'SparkyFitness'),

  // OMBROS
  'desenvolvimento-halteres': sf('sf-shld-db-0053_dumbbell_arnold_press', 'sf-shld-db-0053_dumbbell_arnold_press_m_16_9.mp4', 'SparkyFitness'),
  'elevacao-lateral': sf('sf-shld-db-0012_dumbbell_lateral_raise', 'sf-shld-db-0012_dumbbell_lateral_raise_m_9_16.mp4', 'Your Move'),
  'elevacao-frontal': sf('sf-shld-bb-0001_barbell_front_raise', 'sf-shld-bb-0001_barbell_front_raise_m_16_9.mp4', 'SparkyFitness'),
  'face-pull': sf('sf-shld-cbl-0024_face_pull', 'sf-shld-cbl-0024_face_pull_f_9_16.mp4', 'Your Move'),

  // BÍCEPS
  'rosca-direta-barra': sf('sf-arms-db-0002_dumbbell_biceps_curl', 'sf-arms-db-0002_dumbbell_biceps_curl_m_9_16.mp4', 'SparkyFitness'),
  'rosca-alternada': sf('sf-arms-db-0001_dumbbell_alternate_biceps_curl', 'sf-arms-db-0001_dumbbell_alternate_biceps_curl_m_9_16.mp4', 'SparkyFitness'),
  'rosca-scott': sf('sf-arms-db-0009_dumbbell_incline_biceps_curl', 'sf-arms-db-0009_dumbbell_incline_biceps_curl_m_9_16.mp4', 'SparkyFitness'),
  'rosca-concentrada': sf('sf-arms-db-0004_dumbbell_concentration_curl', 'sf-arms-db-0004_dumbbell_concentration_curl_m_9_16.mp4', 'SparkyFitness'),
  'rosca-martelo': sf('sf-arms-db-0008_dumbbell_hammer_curl', 'sf-arms-db-0008_dumbbell_hammer_curl_m_9_16.mp4', 'Your Move'),

  // TRÍCEPS
  'triceps-corda': sf('sf-arms-cbl-0059_triceps_pushdown_rope_attachment', 'sf-arms-cbl-0059_triceps_pushdown_rope_attachment_f_9_16.mp4', 'Your Move'),
  'triceps-pulley-barra': sf('sf-arms-cbl-0059_triceps_pushdown_rope_attachment', 'sf-arms-cbl-0059_triceps_pushdown_rope_attachment_f_9_16.mp4', 'Your Move'),
  'triceps-frances': sf('sf-arms-cbl-0009_cable_overhead_triceps_extension_rope_attachment', 'sf-arms-cbl-0009_cable_overhead_triceps_extension_rope_attachment_f_9_16.mp4', 'Your Move'),
  'triceps-testa-halteres': sf('sf-arms-db-0006_dumbbell_decline_triceps_extension', 'sf-arms-db-0006_dumbbell_decline_triceps_extension_m_16_9.mp4', 'SparkyFitness'),
  'triceps-coice': sf('sf-arms-db-0026_dumbbell_one_arm_kickback', 'sf-arms-db-0026_dumbbell_one_arm_kickback_m_9_16.mp4', 'SparkyFitness'),

  // ANTEBRAÇO
  'rosca-inversa': sf('sf-arms-db-0020_dumbbell_lying_pronation', 'sf-arms-db-0020_dumbbell_lying_pronation_m_16_9.mp4', 'SparkyFitness'),
  'flexao-punho': sf('sf-arms-db-0021_dumbbell_lying_supination', 'sf-arms-db-0021_dumbbell_lying_supination_m_16_9.mp4', 'SparkyFitness'),

  // PERNAS
  'agachamento-livre': sf('sf-legs-bb-0008_barbell_full_squat', 'sf-legs-bb-0008_barbell_full_squat_m_9_16.mp4', 'Your Move'),
  'leg-press-45': sf('sf-legs-mch-0012_sled_45_leg_press', 'sf-legs-mch-0012_sled_45_leg_press_m_9_16.mp4', 'Your Move'),
  'afundo-passada': sf('sf-legs-bb-0013_barbell_lunge', 'sf-legs-bb-0013_barbell_lunge_m_16_9.mp4', 'SparkyFitness'),
  'stiff-barra': sf('sf-legs-kb-0016_kettlebell_romanian_deadlift', 'sf-legs-kb-0016_kettlebell_romanian_deadlift_m_9_16.mp4', 'Your Move'),
  'cadeira-extensora': sf('sf-legs-mch-0055_leg_extensions', 'sf-legs-mch-0055_leg_extensions_m_9_16.mp4', 'Your Move'),
  'mesa-flexora': sf('sf-legs-cbl-0015_lying_cable_leg_curl', 'sf-legs-cbl-0015_lying_cable_leg_curl_f_9_16.mp4', 'Your Move'),

  // GLÚTEOS
  'elevacao-pelvica': sf('sf-legs-bb-0057_barbell_hip_thrust', 'sf-legs-bb-0057_barbell_hip_thrust_m_16_9.mp4', 'SparkyFitness'),
  'cadeira-abdutora': sf('sf-legs-mch-0069_glute_kickback_machine', 'sf-legs-mch-0069_glute_kickback_machine_f_9_16.mp4', 'Your Move'),

  // PANTURRILHAS
  'panturrilha-pe': sf('sf-legs-bb-0023_barbell_seated_calf_raise', 'sf-legs-bb-0023_barbell_seated_calf_raise_m_16_9.mp4', 'SparkyFitness'),
  'panturrilha-sentado': sf('sf-legs-bb-0023_barbell_seated_calf_raise', 'sf-legs-bb-0023_barbell_seated_calf_raise_m_16_9.mp4', 'SparkyFitness'),

  // ABDÔMEN
  'prancha-isometrica': sf('sf-core-oth-0002_ab_wheel_rollout', 'sf-core-oth-0002_ab_wheel_rollout_m_16_9.mp4', 'SparkyFitness'),
  'abdominal-infra-banco': sf('sf-core-bb-0011_barbell_ab_rollout', 'sf-core-bb-0011_barbell_ab_rollout_m_16_9.mp4', 'SparkyFitness'),
  'abdominal-polia': sf('sf-core-cbl-0021_standing_cable_wood_chop', 'sf-core-cbl-0021_standing_cable_wood_chop_f_9_16.mp4', 'Your Move'),
};

export function findExerciseVideo(
  exerciseId?: string,
  name?: string,
): ExerciseVideoMeta | null {
  if (exerciseId && EXERCISE_VIDEO_BY_ID[exerciseId]) {
    return EXERCISE_VIDEO_BY_ID[exerciseId];
  }
  if (name) {
    const lower = name.toLowerCase();
    if (lower.includes('supino inclinado')) return EXERCISE_VIDEO_BY_ID['supino-inclinado-halteres'];
    if (lower.includes('supino')) return EXERCISE_VIDEO_BY_ID['supino-reto-barra'];
    if (lower.includes('crucifixo') || lower.includes('crossover')) return EXERCISE_VIDEO_BY_ID['crucifixo-polia'];
    if (lower.includes('puxada')) return EXERCISE_VIDEO_BY_ID['puxada-frontal'];
    if (lower.includes('barra fixa') || lower.includes('chin')) return EXERCISE_VIDEO_BY_ID['barra-fixa'];
    if (lower.includes('remada baixa')) return EXERCISE_VIDEO_BY_ID['remada-baixa-triangulo'];
    if (lower.includes('remada')) return EXERCISE_VIDEO_BY_ID['remada-curvada'];
    if (lower.includes('encolhimento')) return EXERCISE_VIDEO_BY_ID['encolhimento-halteres'];
    if (lower.includes('desenvolvimento')) return EXERCISE_VIDEO_BY_ID['desenvolvimento-halteres'];
    if (lower.includes('elevação lateral') || lower.includes('elevacao lateral')) return EXERCISE_VIDEO_BY_ID['elevacao-lateral'];
    if (lower.includes('elevação frontal') || lower.includes('elevacao frontal')) return EXERCISE_VIDEO_BY_ID['elevacao-frontal'];
    if (lower.includes('face pull')) return EXERCISE_VIDEO_BY_ID['face-pull'];
    if (lower.includes('martelo')) return EXERCISE_VIDEO_BY_ID['rosca-martelo'];
    if (lower.includes('concentrada')) return EXERCISE_VIDEO_BY_ID['rosca-concentrada'];
    if (lower.includes('rosca')) return EXERCISE_VIDEO_BY_ID['rosca-direta-barra'];
    if (lower.includes('francês') || lower.includes('frances')) return EXERCISE_VIDEO_BY_ID['triceps-frances'];
    if (lower.includes('testa')) return EXERCISE_VIDEO_BY_ID['triceps-testa-halteres'];
    if (lower.includes('coice')) return EXERCISE_VIDEO_BY_ID['triceps-coice'];
    if (lower.includes('tríceps') || lower.includes('triceps')) return EXERCISE_VIDEO_BY_ID['triceps-corda'];
    if (lower.includes('agachamento')) return EXERCISE_VIDEO_BY_ID['agachamento-livre'];
    if (lower.includes('leg press')) return EXERCISE_VIDEO_BY_ID['leg-press-45'];
    if (lower.includes('afundo')) return EXERCISE_VIDEO_BY_ID['afundo-passada'];
    if (lower.includes('stiff') || lower.includes('terra')) return EXERCISE_VIDEO_BY_ID['stiff-barra'];
    if (lower.includes('extensora')) return EXERCISE_VIDEO_BY_ID['cadeira-extensora'];
    if (lower.includes('flexora')) return EXERCISE_VIDEO_BY_ID['mesa-flexora'];
    if (lower.includes('pélvica') || lower.includes('pelvica') || lower.includes('hip thrust')) return EXERCISE_VIDEO_BY_ID['elevacao-pelvica'];
    if (lower.includes('glúteo') || lower.includes('gluteo') || lower.includes('abdutora')) return EXERCISE_VIDEO_BY_ID['cadeira-abdutora'];
    if (lower.includes('panturrilha')) return EXERCISE_VIDEO_BY_ID['panturrilha-pe'];
    if (lower.includes('prancha') || lower.includes('abdom')) return EXERCISE_VIDEO_BY_ID['prancha-isometrica'];
  }
  return null;
}
