import { useState } from 'react';
import { Clock, Play, Video, X } from 'lucide-react';
import { ExerciseVideoPlayer } from '../components/ExerciseVideoPlayer';
import { findCatalogExercise } from '../data/exerciseCatalog';
import type { WorkoutExercise, WorkoutPlan } from '../types/apollo';

interface MyWorkoutsPageProps {
  plan: WorkoutPlan;
  onStartWorkout: (dayId: string) => void;
}

export function MyWorkoutsPage({ plan, onStartWorkout }: MyWorkoutsPageProps) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [previewEx, setPreviewEx] = useState<WorkoutExercise | null>(null);

  const day = plan.days[selectedDayIdx] ?? plan.days[0];
  const catalogPreview = previewEx
    ? findCatalogExercise(previewEx.exerciseId, previewEx.name)
    : undefined;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Meus Treinos</h1>
          <p className="page-subtitle">
            {plan.name} • Divisão {plan.splitType} ({plan.days.length} dias/semana)
          </p>
        </div>
        {day && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onStartWorkout(day.id)}
          >
            <Play size={16} />
            Iniciar Treino {day.code}
          </button>
        )}
      </div>

      <div className="card">
        <div className="tab-bar">
          {plan.days.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              className={`tab-btn ${idx === selectedDayIdx ? 'active' : ''}`}
              onClick={() => setSelectedDayIdx(idx)}
            >
              Treino {d.code} — {d.title}
            </button>
          ))}
        </div>

        {day && (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 14,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2 className="card-title">
                  Treino {day.code} • {day.title}
                </h2>
                <p className="card-subtitle">{day.focus}</p>
              </div>
              <span className="tag">
                <Clock size={12} />
                {day.estimatedMinutes} min
              </span>
            </div>

            <div className="exercise-list">
              {day.exercises.map((ex, idx) => (
                <div key={`${day.id}-${ex.exerciseId}-${idx}`} className="exercise-item">
                  <div className="exercise-item-main">
                    <span className="exercise-index">{idx + 1}</span>
                    <div>
                      <div className="exercise-item-title">{ex.name}</div>
                      <div className="exercise-item-sub tabular">
                        {ex.targetSets} séries × {ex.targetReps} reps • Descanso {ex.restSeconds}s
                        {ex.suggestedWeight > 0 ? ` • Sugerido: ${ex.suggestedWeight} kg` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="exercise-item-tags">
                    <span className="tag">{ex.muscleGroup}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPreviewEx(ex)}
                    >
                      <Video size={14} />
                      Como fazer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {previewEx && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">{previewEx.name}</h2>
                <p className="card-subtitle">{previewEx.muscleGroup}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPreviewEx(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <ExerciseVideoPlayer
              exerciseId={previewEx.exerciseId}
              name={previewEx.name}
              pattern={catalogPreview?.movementPattern ?? 'press'}
              youtubeQuery={catalogPreview?.youtubeQuery ?? `${previewEx.name} execucao correta short`}
              muscleGroup={previewEx.muscleGroup}
            />

            <div style={{ marginTop: 16 }}>
              <h3 className="card-title" style={{ fontSize: '0.95rem' }}>Como executar</h3>
              <ol className="steps-list">
                {(catalogPreview?.steps ?? [
                  'Mantenha postura firme, abdômen contraído e respiração controlada.',
                  'Execute a amplitude completa com movimento controlado na descida.',
                  'Retorne à posição inicial evitando impulsos desnecessários.',
                ]).map((step, i) => (
                  <li key={i}>
                    <span className="step-num">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {catalogPreview?.tip && (
                <div className="alert alert-info" style={{ marginTop: 14 }}>
                  <span>
                    <strong>Dica Apollo:</strong> {catalogPreview.tip}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
