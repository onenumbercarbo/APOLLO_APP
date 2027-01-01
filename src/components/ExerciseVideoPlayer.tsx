import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play } from 'lucide-react';
import { findCatalogExercise } from '../data/exerciseCatalog';
import { findExerciseMedia } from '../data/exerciseMedia';
import { Dialog } from './ui';

interface ExerciseRef {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  notes?: string;
}

/** Vídeo em loop do exercício. Sem vídeo, a ilustração; sem ela, um aviso. */
function ExerciseVideo({ exercise }: { exercise: ExerciseRef }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { video, image, credited, note } = findExerciseMedia(exercise.exerciseId, exercise.name);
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
      <p className="exercise-media empty">Ainda não há vídeo deste exercício. Siga os passos abaixo ou busque no YouTube.</p>
    );
  }
  return (
    <div>
      <div className="exercise-media">
        <video
          ref={videoRef}
          src={video}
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
      {note && <p className="credit">{note}</p>}
      {credited && (
        <p className="muted small credit">
          Vídeo: <a href="https://github.com/CodeWithCJ/SparkyFitnessExerciseLibrary" target="_blank" rel="noopener noreferrer">SparkyFitness Library</a>
        </p>
      )}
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
