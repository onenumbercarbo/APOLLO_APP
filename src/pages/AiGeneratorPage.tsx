import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Dumbbell,
  Flame,
  HeartPulse,
  Loader2,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react';
import { generateWorkoutViaServer } from '../services/appsScriptService';
import {
  generateLocalDemoPlan,
  generateWorkoutWithGemini,
} from '../services/geminiService';
import type {
  AdminSettings,
  ExperienceLevel,
  UserGoal,
  UserProfile,
  WorkoutPlan,
} from '../types/apollo';

interface AiGeneratorPageProps {
  profile: UserProfile;
  admin: AdminSettings;
  activePlan: WorkoutPlan;
  isAdmin: boolean;
  isServerMode: boolean;
  serverUrl: string;
  sessionToken: string;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSavePlan: (plan: WorkoutPlan) => void;
  onStartWorkout: (dayId: string) => void;
  onOpenAdmin: () => void;
}

const GOAL_OPTIONS: { id: UserGoal; label: string; icon: typeof Dumbbell }[] = [
  { id: 'hipertrofia', label: 'Hipertrofia', icon: Dumbbell },
  { id: 'emagrecimento', label: 'Emagrecimento', icon: Flame },
  { id: 'forca', label: 'Força', icon: Zap },
  { id: 'resistencia', label: 'Resistência', icon: HeartPulse },
];

export function AiGeneratorPage({
  profile,
  admin,
  activePlan,
  isAdmin,
  isServerMode,
  serverUrl,
  sessionToken,
  onUpdateProfile,
  onSavePlan,
  onStartWorkout,
  onOpenAdmin,
}: AiGeneratorPageProps) {
  const [previewPlan, setPreviewPlan] = useState<WorkoutPlan>(activePlan);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const activeDay = previewPlan.days[selectedDayIdx] ?? previewPlan.days[0];
  const hasAppsScript = isServerMode && Boolean(serverUrl.trim()) && Boolean(sessionToken);
  const hasKey = !isServerMode && Boolean(admin.apiKey.trim());
  const hasAiBackend = hasAppsScript || hasKey;

  const handleGenerate = async () => {
    setError(null);
    setSavedFlag(false);
    setLoading(true);
    try {
      let nextPlan: WorkoutPlan;
      if (hasAppsScript) {
        nextPlan = await generateWorkoutViaServer(
          serverUrl,
          sessionToken,
          profile,
          admin.selectedModel,
        );
      } else if (hasKey) {
        nextPlan = await generateWorkoutWithGemini(profile, admin.apiKey, admin.selectedModel);
      } else {
        nextPlan = generateLocalDemoPlan(profile);
      }
      setPreviewPlan(nextPlan);
      setSelectedDayIdx(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao gerar treino. Verifique sua configuração no Admin.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    onSavePlan(previewPlan);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2500);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gerador de Treino</h1>
          <p className="page-subtitle">
            Personalize seu perfil corporal e objetivo para montar a divisão mais assertiva.
          </p>
        </div>
        {isAdmin && (
          <div className="header-actions">
            <button type="button" className="tag tag-indigo" onClick={onOpenAdmin} style={{ cursor: 'pointer' }}>
              <Sparkles size={13} />
              {hasAppsScript
                ? `Servidor • ${admin.selectedModel}`
                : hasKey
                  ? `Modelo: ${admin.selectedModel}`
                  : 'Modo Demo (sem chave)'}
            </button>
          </div>
        )}
      </div>

      {!hasAiBackend && isAdmin && (
        <div className="alert alert-info" style={{ marginBottom: 18 }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Nenhum servidor configurado. Ao clicar em <strong>Gerar Treino</strong>, o Apollo
            usará o <strong>Modo Demo local</strong>. Para usar o motor completo (<code>{admin.selectedModel}</code>),{' '}
            <button
              type="button"
              onClick={onOpenAdmin}
              style={{ textDecoration: 'underline', fontWeight: 600, color: 'var(--teal)' }}
            >
              configure o Google Apps Script ou sua chave no Admin
            </button>
            .
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 18 }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Seu Perfil &amp; Objetivo</h2>
              <p className="card-subtitle">Dados enviados ao modelo para personalização</p>
            </div>
          </div>

          <div className="form-stack">
            <div className="form-group">
              <label htmlFor="prof-name" className="form-label">Nome</label>
              <input
                id="prof-name"
                type="text"
                className="input"
                value={profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <span className="form-label">Sexo</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${profile.sex === 'masculino' ? 'active' : ''}`}
                  onClick={() => onUpdateProfile({ sex: 'masculino' })}
                >
                  Masculino
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${profile.sex === 'feminino' ? 'active' : ''}`}
                  onClick={() => onUpdateProfile({ sex: 'feminino' })}
                >
                  Feminino
                </button>
              </div>
            </div>

            <div className="form-group">
              <span className="form-label" style={{ color: 'var(--accent)' }}>
                Métricas corporais (bioimpedância)
              </span>
              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="prof-weight" className="form-label">Peso (kg)</label>
                  <input
                    id="prof-weight"
                    type="number"
                    step="0.01"
                    className="input tabular"
                    value={profile.weightKg}
                    onChange={(e) => onUpdateProfile({ weightKg: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-bmi" className="form-label">IMC</label>
                  <input
                    id="prof-bmi"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 24.9"
                    value={profile.bmi ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        bmi: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row-2" style={{ marginTop: 8 }}>
                <div className="form-group">
                  <label htmlFor="prof-fat" className="form-label">Gordura (%)</label>
                  <input
                    id="prof-fat"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    value={profile.bodyFatPct}
                    onChange={(e) => onUpdateProfile({ bodyFatPct: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-fat-kg" className="form-label">Peso da gordura (kg)</label>
                  <input
                    id="prof-fat-kg"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 15.5"
                    value={profile.fatWeightKg ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        fatWeightKg: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row-2" style={{ marginTop: 8 }}>
                <div className="form-group">
                  <label htmlFor="prof-skel-pct" className="form-label">Massa musc. esquelética (%)</label>
                  <input
                    id="prof-skel-pct"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 40.6"
                    value={profile.skeletalMusclePct ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        skeletalMusclePct: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-skel-kg" className="form-label">Peso musc. esquelética (kg)</label>
                  <input
                    id="prof-skel-kg"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 28.5"
                    value={profile.skeletalMuscleWeightKg ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        skeletalMuscleWeightKg: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row-2" style={{ marginTop: 8 }}>
                <div className="form-group">
                  <label htmlFor="prof-muscle" className="form-label">Registro massa muscular (%)</label>
                  <input
                    id="prof-muscle"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    value={profile.musclePct}
                    onChange={(e) => onUpdateProfile({ musclePct: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-muscle-kg" className="form-label">Peso massa muscular (kg)</label>
                  <input
                    id="prof-muscle-kg"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 51.9"
                    value={profile.muscleWeightKg ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        muscleWeightKg: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-row-3" style={{ marginTop: 8 }}>
                <div className="form-group">
                  <label htmlFor="prof-water-pct" className="form-label">Água (%)</label>
                  <input
                    id="prof-water-pct"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 55.1"
                    value={profile.waterPct ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        waterPct: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-water-kg" className="form-label">Peso água (kg)</label>
                  <input
                    id="prof-water-kg"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 38.7"
                    value={profile.waterWeightKg ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        waterWeightKg: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="prof-visceral" className="form-label">Gordura visceral</label>
                  <input
                    id="prof-visceral"
                    type="number"
                    step="0.1"
                    className="input tabular"
                    placeholder="Ex: 10.5"
                    value={profile.visceralFat ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        visceralFat: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="prof-age" className="form-label">Idade</label>
                <input
                  id="prof-age"
                  type="number"
                  className="input tabular"
                  value={profile.age}
                  onChange={(e) => onUpdateProfile({ age: Number(e.target.value) || 18 })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="prof-height" className="form-label">Altura (cm)</label>
                <input
                  id="prof-height"
                  type="number"
                  className="input tabular"
                  value={profile.heightCm}
                  onChange={(e) => onUpdateProfile({ heightCm: Number(e.target.value) || 170 })}
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="form-label">Objetivos (selecione um ou mais)</span>
                <span className="tag tabular">
                  {(profile.goals && profile.goals.length > 0 ? profile.goals : [profile.goal]).length} selecionado(s)
                </span>
              </div>
              <div className="goal-grid">
                {GOAL_OPTIONS.map((goal) => {
                  const Icon = goal.icon;
                  const currentGoals: UserGoal[] =
                    profile.goals && profile.goals.length > 0 ? profile.goals : [profile.goal];
                  const isActive = currentGoals.includes(goal.id);

                  const toggleGoal = () => {
                    let next: UserGoal[];
                    if (isActive) {
                      if (currentGoals.length <= 1) return; // mantém pelo menos 1
                      next = currentGoals.filter((g) => g !== goal.id);
                    } else {
                      next = [...currentGoals, goal.id];
                    }
                    onUpdateProfile({ goal: next[0], goals: next });
                  };

                  return (
                    <button
                      key={goal.id}
                      type="button"
                      className={`goal-card ${isActive ? 'active' : ''}`}
                      onClick={toggleGoal}
                      aria-pressed={isActive}
                    >
                      <Icon size={16} />
                      <span>{goal.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="prof-days" className="form-label">Dias por semana</label>
                <span className="tag tag-accent tabular">{profile.daysPerWeek} dias</span>
              </div>
              <input
                id="prof-days"
                type="range"
                min={2}
                max={7}
                step={1}
                className="range-input"
                value={profile.daysPerWeek}
                onChange={(e) => onUpdateProfile({ daysPerWeek: Number(e.target.value) })}
              />
              {((profile.level === 'iniciante' && profile.daysPerWeek >= 5) ||
                (profile.level === 'intermediario' && profile.daysPerWeek >= 6) ||
                (profile.level === 'avancado' && profile.daysPerWeek === 7)) && (
                <div className="alert alert-warning" style={{ marginTop: 6, fontSize: '0.78rem' }}>
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    {profile.level === 'iniciante'
                      ? `Para nível iniciante, ${profile.daysPerWeek} dias/semana pode gerar fadiga excessiva. O mais recomendável é treinar de 3 a 4 dias por semana para permitir recuperação muscular adequada.`
                      : profile.level === 'intermediario'
                        ? `Para nível intermediário, 4 a 5 dias/semana costumam entregar o melhor resultado. Com ${profile.daysPerWeek} dias, intercale volume leve ou recuperação ativa (cardio leve/mobilidade).`
                        : 'Mesmo para avançados, treinar 7 dias seguidos sem descanso total reduz a recuperação do sistema nervoso. Recomendamos reservar ao menos 1 dia de descanso ou recuperação ativa.'}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="prof-level" className="form-label">Nível de Experiência</label>
              <select
                id="prof-level"
                className="select"
                value={profile.level}
                onChange={(e) => onUpdateProfile({ level: e.target.value as ExperienceLevel })}
              >
                <option value="iniciante">Iniciante</option>
                <option value="intermediario">Intermediário</option>
                <option value="avancado">Avançado</option>
              </select>
            </div>

            <button
              type="button"
              id="generate-workout-btn"
              className="btn btn-primary btn-lg btn-full"
              onClick={handleGenerate}
              disabled={loading}
            >
              {loading ? <Loader2 size={18} className="spin" /> : <Sparkles size={18} />}
              {loading ? 'Elaborando treino...' : hasAiBackend ? 'Gerar Treino' : 'Gerar Treino (Modo Demo)'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{previewPlan.name}</h2>
              <p className="card-subtitle">
                Divisão {previewPlan.splitType} • Gerado por {previewPlan.modelUsed}
              </p>
            </div>
            <span className="tag tag-accent">
              <Sparkles size={12} />
              Plano
            </span>
          </div>

          <div className="rationale-box">
            <Sparkles size={16} />
            <span>{previewPlan.rationale}</span>
          </div>

          <div className="tab-bar">
            {previewPlan.days.map((day, idx) => (
              <button
                key={day.id}
                type="button"
                className={`tab-btn ${idx === selectedDayIdx ? 'active' : ''}`}
                onClick={() => setSelectedDayIdx(idx)}
              >
                Treino {day.code} • {day.title}
              </button>
            ))}
          </div>

          {activeDay && (
            <>
              <div className="exercise-list">
                {activeDay.exercises.map((ex, idx) => (
                  <div key={`${activeDay.id}-${ex.exerciseId}-${idx}`} className="exercise-item">
                    <div className="exercise-item-main">
                      <span className="exercise-index">{idx + 1}</span>
                      <div style={{ minWidth: 0 }}>
                        <div className="exercise-item-title">{ex.name}</div>
                        <div className="exercise-item-sub tabular">
                          {ex.targetSets} séries × {ex.targetReps} reps
                          {ex.notes ? ` • ${ex.notes}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="exercise-item-tags">
                      <span className="tag">{ex.muscleGroup}</span>
                      <span className="tag">{ex.restSeconds}s</span>
                      {ex.suggestedWeight > 0 && (
                        <span className="tag tag-teal tabular">{ex.suggestedWeight} kg</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="generator-footer">
                <span className="card-subtitle tabular">
                  {activeDay.exercises.length} exercícios • Estimativa: {activeDay.estimatedMinutes} min
                </span>
                <div className="footer-action-group">
                  <button type="button" className="btn btn-secondary" onClick={handleSave}>
                    {savedFlag ? <Check size={16} /> : null}
                    {savedFlag ? 'Plano Salvo!' : 'Salvar Plano Ativo'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onSavePlan(previewPlan);
                      onStartWorkout(activeDay.id);
                    }}
                  >
                    <Play size={16} />
                    Iniciar Treino {activeDay.code}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
