import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play } from 'lucide-react';
import { findCatalogExercise } from '../data/exerciseCatalog';
import { findExerciseVideo } from '../data/exerciseVideos';
import { exerciseImage } from '../utils';
import { Dialog } from './ui';

interface ExerciseRef {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  notes?: string;
}

/** Vídeo em loop do exercício, com a ilustração como alternativa. */
function ExerciseVideo({ exercise }: { exercise: ExerciseRef }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const video = findExerciseVideo(exercise.exerciseId, exercise.name);
  const catalog = findCatalogExercise(exercise.exerciseId, exercise.name);
  const image = exerciseImage(exercise.name, catalog?.movementPattern, exercise.muscleGroup);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduceMotion);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (playing) el.play().catch(() => setPlaying(false));
    else el.pause();
  }, [playing]);

  if (!video || failed) {
    return image ? (
      <img src={image} alt={`Ilustração da execução de ${exercise.name}`} className="exercise-media" />
    ) : (
      <p className="exercise-media empty">Sem demonstração para este exercício. Veja os passos abaixo ou busque no YouTube.</p>
    );
  }
  return (
    <div>
      <div className="exercise-media">
        <video
          ref={videoRef}
          src={video.url}
          poster={video.poster}
          loop
          muted
          playsInline
          preload="metadata"
          aria-label={`Vídeo da execução de ${exercise.name}`}
          onError={() => setFailed(true)}
        />
        <button type="button" className="icon-btn media-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pausar vídeo' : 'Reproduzir vídeo'}>
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>
      </div>
      <p className="muted small credit">
        {video.credit === 'Your Move' ? (
          <>Exercise video by <a href="https://ymove.app" target="_blank" rel="noopener noreferrer">Your Move</a></>
        ) : (
          <>Vídeo: <a href="https://github.com/CodeWithCJ/SparkyFitnessExerciseLibrary" target="_blank" rel="noopener noreferrer">SparkyFitness Library</a></>
        )}
      </p>
    </div>
  );
}

export function HowToDialog({ exercise, onClose }: { exercise: ExerciseRef; onClose: () => void }) {
  const catalog = findCatalogExercise(exercise.exerciseId, exercise.name);
  const query = catalog?.youtubeQuery ?? `${exercise.name} execução correta`;
  const steps = catalog?.steps ?? [
    'Mantenha a postura firme, a coluna neutra e o abdômen contraído.',
    'Controle a descida por 2 segundos, até onde for confortável.',
    'Volte à posição inicial soltando o ar, sem impulso.',
  ];
  return (
    <Dialog title={exercise.name} onClose={onClose}>
      <ExerciseVideo exercise={exercise} />
      <ol className="steps">
        {steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
      {catalog?.tip && <p><strong>Dica:</strong> {catalog.tip}</p>}
      {exercise.notes && <p><strong>No seu plano:</strong> {exercise.notes}</p>}
      <a className="btn btn-secondary" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={18} />
        Buscar no YouTube
      </a>
    </Dialog>
  );
}
