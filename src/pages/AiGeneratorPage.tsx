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
import { generateWorkoutViaAppsScript } from '../services/appsScriptService';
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
  const hasAppsScript = Boolean(admin.appsScriptUrl.trim());
  const hasKey = Boolean(admin.apiKey.trim());
  const hasAiBackend = hasAppsScript || hasKey;

  const handleGenerate = async () => {
    setError(null);
    setSavedFlag(false);
    setLoading(true);
    try {
      let nextPlan: WorkoutPlan;
      if (hasAppsScript) {
        nextPlan = await generateWorkoutViaAppsScript(
          admin.appsScriptUrl,
          admin.appsScriptToken,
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
          <h1 className="page-title">Gerador de Treino IA</h1>
          <p className="page-subtitle">
            Personalize seu perfil corporal e objetivo para montar a divisão mais assertiva.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="tag tag-indigo" onClick={onOpenAdmin} style={{ cursor: 'pointer' }}>
            <Sparkles size={13} />
            {hasAppsScript
              ? `Apps Script • ${admin.selectedModel}`
              : hasKey
                ? `Modelo: ${admin.selectedModel}`
                : 'Modo Demo (sem chave)'}
          </button>
        </div>
      </div>

      {!hasAiBackend && (
        <div className="alert alert-info" style={{ marginBottom: 18 }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Nenhum back-end de IA configurado. Ao clicar em <strong>Gerar Treino</strong>, o Apollo
            usará o <strong>Gerador Local (Modo Demo)</strong>. Para usar a IA real (<code>{admin.selectedModel}</code>),{' '}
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

            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="prof-weight" className="form-label">Peso (kg)</label>
                <input
                  id="prof-weight"
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={profile.weightKg}
                  onChange={(e) => onUpdateProfile({ weightKg: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="prof-fat" className="form-label">% Gordura</label>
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
                <label htmlFor="prof-muscle" className="form-label">% Músculo</label>
                <input
                  id="prof-muscle"
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={profile.musclePct}
                  onChange={(e) => onUpdateProfile({ musclePct: Number(e.target.value) || 0 })}
                />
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
              <span className="form-label">Objetivo</span>
              <div className="goal-grid">
                {GOAL_OPTIONS.map((goal) => {
                  const Icon = goal.icon;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      className={`goal-card ${profile.goal === goal.id ? 'active' : ''}`}
                      onClick={() => onUpdateProfile({ goal: goal.id })}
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
                max={5}
                step={1}
                className="range-input"
                value={profile.daysPerWeek}
                onChange={(e) => onUpdateProfile({ daysPerWeek: Number(e.target.value) })}
              />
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
              {loading ? 'Elaborando treino...' : hasAiBackend ? 'Gerar Treino com IA' : 'Gerar Treino (Modo Demo)'}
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
              IA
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
                      <div>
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

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginTop: 20,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <span className="card-subtitle tabular">
                  {activeDay.exercises.length} exercícios • Estimativa: {activeDay.estimatedMinutes} min
                </span>
                <div style={{ display: 'flex', gap: 10 }}>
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
