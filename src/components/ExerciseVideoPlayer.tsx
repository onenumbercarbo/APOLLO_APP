import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Film, Image as ImageIcon, Pause, Play, Repeat } from 'lucide-react';
import { findExerciseVideo } from '../data/exerciseVideos';
import type { MovementPattern } from '../types/apollo';

interface ExerciseVideoPlayerProps {
  exerciseId?: string;
  name: string;
  pattern: MovementPattern;
  youtubeQuery: string;
  muscleGroup?: string;
}

const BASE = import.meta.env.BASE_URL;

function resolveExerciseImage(
  name: string,
  pattern: MovementPattern,
  muscleGroup?: string,
): string | null {
  const lower = name.toLowerCase();
  const group = (muscleGroup || '').toLowerCase();

  if (lower.includes('inclinado') && group.includes('peito')) {
    return `${BASE}exercises/incline_press.jpg`;
  }
  if (lower.includes('desenvolvimento') || (pattern === 'press' && group.includes('ombro'))) {
    return `${BASE}exercises/overhead_press.jpg`;
  }
  if (lower.includes('crucifixo') || lower.includes('crossover') || (pattern === 'fly' && group.includes('peito'))) {
    return `${BASE}exercises/fly.jpg`;
  }
  if (pattern === 'incline_press') return `${BASE}exercises/incline_press.jpg`;
  if (pattern === 'press' && group.includes('peito')) return `${BASE}exercises/press.jpg`;
  if (pattern === 'press') return `${BASE}exercises/press.jpg`;
  if (pattern === 'pull' && !group.includes('tríceps') && !group.includes('triceps')) {
    return `${BASE}exercises/pull.jpg`;
  }
  if (pattern === 'row') return `${BASE}exercises/row.jpg`;
  if (pattern === 'shrug') return `${BASE}exercises/shrug.jpg`;
  if (pattern === 'raise') return `${BASE}exercises/lateral_raise.jpg`;
  if (pattern === 'curl' && (group.includes('bíceps') || group.includes('biceps'))) {
    return `${BASE}exercises/curl.jpg`;
  }
  return null;
}

export function ExerciseVideoPlayer({
  exerciseId,
  name,
  pattern,
  youtubeQuery,
  muscleGroup,
}: ExerciseVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoMeta = findExerciseVideo(exerciseId, name);
  const illustrationUrl = resolveExerciseImage(name, pattern, muscleGroup);

  const [mode, setMode] = useState<'video' | 'anatomy'>(videoMeta ? 'video' : 'anatomy');
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setProgress(0);
    setPlaying(true);
    setVideoFailed(false);
    setMode(videoMeta ? 'video' : 'anatomy');
  }, [name, exerciseId, videoMeta]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || mode !== 'video') return;
    if (playing) {
      el.play().catch(() => {
        // Autoplay pode ser bloqueado em alguns navegadores; usuário pode tocar Play
      });
    } else {
      el.pause();
    }
  }, [playing, mode, videoMeta?.url]);

  const handleTogglePlay = () => {
    setPlaying((prev) => !prev);
  };

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !el.duration || !Number.isFinite(el.duration)) return;
    setProgress((el.currentTime / el.duration) * 100);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = videoRef.current;
    if (!el || !el.duration || !Number.isFinite(el.duration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    el.currentTime = ratio * el.duration;
    setProgress(ratio * 100);
  };

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery)}`;
  const showVideo = mode === 'video' && Boolean(videoMeta) && !videoFailed;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="video-player">
        {showVideo && videoMeta ? (
          <video
            key={videoMeta.url}
            ref={videoRef}
            src={videoMeta.url}
            poster={videoMeta.poster}
            className="ex-video-el"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onTimeUpdate={handleTimeUpdate}
            onError={() => setVideoFailed(true)}
          />
        ) : illustrationUrl ? (
          <img
            src={illustrationUrl}
            alt={`Anatomia do exercício: ${name}`}
            className="ex-3d-img-static"
          />
        ) : (
          <div style={{ color: '#94a3b8', fontSize: '0.88rem', padding: 20, textAlign: 'center' }}>
            Demonstração indisponível offline. Use o botão abaixo para abrir o vídeo no YouTube.
          </div>
        )}

        {muscleGroup && (
          <div
            className="video-loop-badge"
            style={{
              left: 12,
              right: 'auto',
              borderColor: 'rgba(255, 90, 54, 0.55)',
              color: '#ff7a5c',
            }}
          >
            Alvo: {muscleGroup}
          </div>
        )}

        <div className="video-loop-badge" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {showVideo ? (
            <>
              <Repeat size={12} />
              Em movimento
            </>
          ) : (
            <>
              <ImageIcon size={12} />
              Anatomia 3D
            </>
          )}
        </div>

        <div className="video-controls">
          {showVideo && (
            <>
              <button
                type="button"
                className="video-play-btn"
                onClick={handleTogglePlay}
                aria-label={playing ? 'Pausar vídeo' : 'Reproduzir vídeo'}
              >
                {playing ? <Pause size={14} /> : <Play size={14} />}
              </button>

              <div
                className="video-track"
                onClick={handleSeek}
                role="slider"
                aria-label="Progresso do vídeo"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                style={{ cursor: 'pointer' }}
              >
                <div className="video-progress" style={{ width: `${progress}%` }} />
              </div>
            </>
          )}

          {!showVideo && <div style={{ flex: 1 }} />}

          {videoMeta && illustrationUrl && !videoFailed && (
            <button
              type="button"
              className="video-ext-link"
              onClick={() => setMode((m) => (m === 'video' ? 'anatomy' : 'video'))}
              title={mode === 'video' ? 'Ver destaque muscular 3D' : 'Ver vídeo em movimento'}
            >
              {mode === 'video' ? <ImageIcon size={12} /> : <Film size={12} />}
              {mode === 'video' ? 'Músculo 3D' : 'Vídeo'}
            </button>
          )}

          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="video-ext-link"
            title="Abrir vídeo curto real no YouTube"
          >
            <ExternalLink size={12} />
            YouTube
          </a>
        </div>
      </div>

      {showVideo && videoMeta && (
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
          {videoMeta.credit === 'Your Move' ? (
            <>
              Exercise video by{' '}
              <a
                href="https://ymove.app"
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'underline', color: 'var(--text-secondary)' }}
              >
                Your Move
              </a>
            </>
          ) : (
            <>
              Demonstração 3D:{' '}
              <a
                href="https://github.com/CodeWithCJ/SparkyFitnessExerciseLibrary"
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'underline', color: 'var(--text-secondary)' }}
              >
                SparkyFitness Library
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
