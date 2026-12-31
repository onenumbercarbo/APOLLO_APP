import { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, Repeat } from 'lucide-react';
import type { MovementPattern } from '../types/apollo';

interface ExerciseVideoPlayerProps {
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
  if (pattern === 'curl' && group.includes('bíceps')) return `${BASE}exercises/curl.jpg`;
  if (pattern === 'curl' && group.includes('biceps')) return `${BASE}exercises/curl.jpg`;
  return null;
}

function renderBiomechanicalSvg(pattern: MovementPattern) {
  const bone = '#94a3b8';
  const torso = '#3b485b';
  const active = '#a3e635';
  const bar = '#e2e8f0';
  const teal = '#2dd4bf';
  const bench = '#263242';

  switch (pattern) {
    case 'press':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de supino/desenvolvimento">
          {/* Bench */}
          <rect x="64" y="128" width="176" height="9" rx="4" fill={bench} />
          <line x1="90" y1="137" x2="90" y2="162" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="214" y1="137" x2="214" y2="162" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          {/* Athlete */}
          <circle cx="96" cy="112" r="12" fill={bone} />
          <rect x="110" y="108" width="76" height="19" rx="9" fill={torso} />
          {/* Highlighted pec zone */}
          <ellipse cx="144" cy="111" rx="16" ry="6" fill={active} opacity="0.85" />
          <line x1="184" y1="118" x2="226" y2="128" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="226" y1="128" x2="236" y2="158" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          {/* Movement arrow */}
          <path d="M248 92 L248 56 M242 64 L248 56 L254 64" stroke={teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <g className="anim-press">
            <line x1="138" y1="108" x2="138" y2="66" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="168" y1="108" x2="168" y2="66" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="94" y1="64" x2="212" y2="64" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <rect x="88" y="46" width="12" height="36" rx="3" fill={teal} />
            <rect x="206" y="46" width="12" height="36" rx="3" fill={teal} />
          </g>
        </svg>
      );

    case 'incline_press':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de supino inclinado">
          {/* Inclined bench 35° */}
          <line x1="88" y1="74" x2="156" y2="126" stroke={bench} strokeWidth="10" strokeLinecap="round" />
          <line x1="156" y1="126" x2="216" y2="126" stroke={bench} strokeWidth="10" strokeLinecap="round" />
          <line x1="112" y1="95" x2="112" y2="158" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="196" y1="130" x2="196" y2="158" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          {/* Athlete */}
          <circle cx="96" cy="60" r="11" fill={bone} />
          <line x1="106" y1="72" x2="156" y2="112" stroke={torso} strokeWidth="19" strokeLinecap="round" />
          <ellipse cx="128" cy="86" rx="14" ry="6" transform="rotate(37 128 86)" fill={active} opacity="0.88" />
          <line x1="158" y1="118" x2="214" y2="126" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="214" y1="126" x2="226" y2="156" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          <path d="M236 86 L236 50 M230 58 L236 50 L242 58" stroke={teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <g className="anim-press">
            <line x1="132" y1="88" x2="132" y2="48" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <circle cx="132" cy="46" r="9" fill={teal} />
          </g>
        </svg>
      );

    case 'dip':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de paralelas">
          <line x1="112" y1="86" x2="112" y2="160" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="208" y1="86" x2="208" y2="160" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="94" y1="86" x2="126" y2="86" stroke={bar} strokeWidth="5" strokeLinecap="round" />
          <line x1="194" y1="86" x2="226" y2="86" stroke={bar} strokeWidth="5" strokeLinecap="round" />
          <g className="anim-squat">
            <circle cx="160" cy="42" r="12" fill={bone} />
            <rect x="142" y="56" width="36" height="44" rx="11" fill={torso} />
            <rect x="144" y="60" width="32" height="14" rx="5" fill={active} opacity="0.85" />
            <line x1="142" y1="68" x2="116" y2="86" stroke={active} strokeWidth="7" strokeLinecap="round" />
            <line x1="178" y1="68" x2="204" y2="86" stroke={active} strokeWidth="7" strokeLinecap="round" />
            <line x1="148" y1="100" x2="144" y2="136" stroke={bone} strokeWidth="8" strokeLinecap="round" />
            <line x1="172" y1="100" x2="176" y2="136" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'pull':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de puxada/barra fixa">
          <line x1="160" y1="10" x2="160" y2="48" stroke="#334155" strokeWidth="4" />
          <circle cx="160" cy="78" r="12" fill={bone} />
          <rect x="138" y="94" width="44" height="48" rx="12" fill={torso} />
          {/* Highlighted lats */}
          <path d="M138 100 L148 100 L145 130 L138 118 Z" fill={active} opacity="0.9" />
          <path d="M182 100 L172 100 L175 130 L182 118 Z" fill={active} opacity="0.9" />
          <rect x="128" y="142" width="64" height="10" rx="5" fill={bench} />
          <path d="M242 52 L242 94 M236 86 L242 94 L248 86" stroke={teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <g className="anim-pull">
            <line x1="102" y1="50" x2="218" y2="50" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <line x1="112" y1="50" x2="140" y2="96" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="208" y1="50" x2="180" y2="96" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <circle cx="160" cy="50" r="5" fill={teal} />
          </g>
        </svg>
      );

    case 'row':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de remada">
          <line x1="60" y1="158" x2="260" y2="158" stroke={bench} strokeWidth="5" strokeLinecap="round" />
          {/* Bent over torso */}
          <line x1="140" y1="112" x2="128" y2="156" stroke={bone} strokeWidth="10" strokeLinecap="round" />
          <line x1="144" y1="112" x2="186" y2="78" stroke={torso} strokeWidth="22" strokeLinecap="round" />
          <ellipse cx="166" cy="92" rx="16" ry="7" transform="rotate(-39 166 92)" fill={active} opacity="0.9" />
          <circle cx="198" cy="68" r="11" fill={bone} />
          <g className="anim-pull">
            <line x1="184" y1="84" x2="184" y2="132" stroke={active} strokeWidth="7" strokeLinecap="round" />
            <circle cx="184" cy="134" r="12" fill={teal} />
            <circle cx="184" cy="134" r="5" fill="#0d1219" />
          </g>
        </svg>
      );

    case 'shrug':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de encolhimento de trapézio">
          <circle cx="160" cy="48" r="13" fill={bone} />
          <rect x="138" y="76" width="44" height="54" rx="12" fill={torso} />
          <line x1="146" y1="130" x2="142" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="174" y1="130" x2="178" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <path d="M236 102 L236 66 M230 74 L236 66 L242 74" stroke={teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <g className="anim-press">
            {/* Highlighted traps */}
            <polygon points="148,66 172,66 186,80 134,80" fill={active} />
            <line x1="132" y1="82" x2="128" y2="132" stroke={bone} strokeWidth="7" strokeLinecap="round" />
            <line x1="188" y1="82" x2="192" y2="132" stroke={bone} strokeWidth="7" strokeLinecap="round" />
            <circle cx="126" cy="136" r="10" fill={teal} />
            <circle cx="194" cy="136" r="10" fill={teal} />
          </g>
        </svg>
      );

    case 'squat':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de agachamento">
          <line x1="64" y1="158" x2="256" y2="158" stroke={bench} strokeWidth="5" strokeLinecap="round" />
          <line x1="144" y1="122" x2="140" y2="156" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="176" y1="122" x2="180" y2="156" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <path d="M248 64 L248 112 M242 104 L248 112 L254 104" stroke={teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <g className="anim-squat">
            <line x1="100" y1="68" x2="220" y2="68" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <rect x="92" y="52" width="12" height="32" rx="3" fill={teal} />
            <rect x="216" y="52" width="12" height="32" rx="3" fill={teal} />
            <circle cx="160" cy="48" r="12" fill={bone} />
            <rect x="142" y="64" width="36" height="42" rx="11" fill={torso} />
            <line x1="146" y1="106" x2="144" y2="128" stroke={active} strokeWidth="11" strokeLinecap="round" />
            <line x1="174" y1="106" x2="176" y2="128" stroke={active} strokeWidth="11" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'hinge':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de stiff">
          <line x1="72" y1="158" x2="248" y2="158" stroke={bench} strokeWidth="5" strokeLinecap="round" />
          <line x1="156" y1="114" x2="152" y2="156" stroke={bone} strokeWidth="10" strokeLinecap="round" />
          <line x1="150" y1="118" x2="146" y2="148" stroke={active} strokeWidth="5" strokeLinecap="round" />
          <g className="anim-hinge">
            <rect x="146" y="62" width="22" height="54" rx="10" fill={torso} />
            <circle cx="158" cy="48" r="11" fill={bone} />
            <line x1="164" y1="74" x2="174" y2="118" stroke={bone} strokeWidth="7" strokeLinecap="round" />
            <circle cx="176" cy="122" r="12" fill={teal} />
            <circle cx="176" cy="122" r="5" fill="#0d1219" />
          </g>
        </svg>
      );

    case 'glute_thrust':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de elevação pélvica">
          <rect x="52" y="114" width="54" height="44" rx="6" fill={bench} />
          <line x1="40" y1="158" x2="280" y2="158" stroke={bench} strokeWidth="5" strokeLinecap="round" />
          <line x1="210" y1="118" x2="222" y2="156" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <g className="anim-press">
            <circle cx="88" cy="96" r="11" fill={bone} />
            <line x1="100" y1="108" x2="162" y2="112" stroke={torso} strokeWidth="18" strokeLinecap="round" />
            <line x1="162" y1="112" x2="210" y2="116" stroke={active} strokeWidth="14" strokeLinecap="round" />
            <circle cx="162" cy="96" r="13" fill={teal} />
            <circle cx="162" cy="96" r="5" fill="#0d1219" />
          </g>
        </svg>
      );

    case 'calf':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de panturrilha">
          <rect x="112" y="148" width="96" height="14" rx="4" fill={bench} />
          <g className="anim-press">
            <circle cx="160" cy="40" r="12" fill={bone} />
            <rect x="142" y="54" width="36" height="48" rx="11" fill={torso} />
            <line x1="148" y1="102" x2="146" y2="146" stroke={bone} strokeWidth="9" strokeLinecap="round" />
            <line x1="172" y1="102" x2="174" y2="146" stroke={bone} strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="146" cy="132" rx="6" ry="12" fill={active} />
            <ellipse cx="174" cy="132" rx="6" ry="12" fill={active} />
          </g>
        </svg>
      );

    case 'overhead_extension':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de tríceps francês">
          <circle cx="160" cy="64" r="12" fill={bone} />
          <rect x="140" y="78" width="40" height="58" rx="12" fill={torso} />
          <rect x="132" y="136" width="56" height="10" rx="5" fill={bench} />
          <g className="anim-press">
            <line x1="142" y1="84" x2="144" y2="42" stroke={active} strokeWidth="7" strokeLinecap="round" />
            <line x1="178" y1="84" x2="176" y2="42" stroke={active} strokeWidth="7" strokeLinecap="round" />
            <rect x="146" y="28" width="28" height="16" rx="5" fill={teal} />
          </g>
        </svg>
      );

    case 'curl':
    case 'extension':
    case 'wrist':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de rosca/extensão de braço">
          <circle cx="160" cy="46" r="13" fill={bone} />
          <rect x="140" y="64" width="40" height="62" rx="12" fill={torso} />
          <line x1="145" y1="72" x2="145" y2="96" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          <line x1="175" y1="72" x2="175" y2="96" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          <g className="anim-curl-l">
            <line x1="145" y1="96" x2="116" y2="96" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="110" cy="96" r="9" fill={teal} />
          </g>
          <g className="anim-curl-r">
            <line x1="175" y1="96" x2="204" y2="96" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="210" cy="96" r="9" fill={teal} />
          </g>
          <line x1="148" y1="126" x2="144" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="172" y1="126" x2="176" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );

    case 'fly':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de crucifixo/abdução">
          <circle cx="160" cy="48" r="13" fill={bone} />
          <rect x="140" y="66" width="40" height="58" rx="12" fill={torso} />
          <g className="anim-fly">
            <line x1="92" y1="92" x2="144" y2="82" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <line x1="228" y1="92" x2="176" y2="82" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="86" cy="93" r="9" fill={teal} />
            <circle cx="234" cy="93" r="9" fill={teal} />
          </g>
          <line x1="148" y1="124" x2="144" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="172" y1="124" x2="176" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );

    case 'raise':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de elevação lateral/frontal">
          <circle cx="160" cy="48" r="13" fill={bone} />
          <rect x="140" y="66" width="40" height="58" rx="12" fill={torso} />
          <g className="anim-raise-l">
            <line x1="144" y1="72" x2="144" y2="114" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="144" cy="118" r="8" fill={teal} />
          </g>
          <g className="anim-raise-r" style={{ animationDirection: 'alternate' }}>
            <line x1="176" y1="72" x2="176" y2="114" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="176" cy="118" r="8" fill={teal} />
          </g>
          <line x1="148" y1="124" x2="144" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="172" y1="124" x2="176" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );

    case 'core':
    default:
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de abdômen/core">
          <line x1="56" y1="144" x2="264" y2="144" stroke={bench} strokeWidth="5" strokeLinecap="round" />
          <g className="anim-core">
            <circle cx="94" cy="108" r="11" fill={bone} />
            <line x1="104" y1="112" x2="110" y2="140" stroke={bone} strokeWidth="8" strokeLinecap="round" />
            <rect x="108" y="102" width="84" height="18" rx="9" fill={torso} />
            <rect x="128" y="106" width="46" height="10" rx="5" fill={active} />
            <line x1="190" y1="112" x2="238" y2="140" stroke={teal} strokeWidth="9" strokeLinecap="round" />
          </g>
        </svg>
      );
  }
}

export function ExerciseVideoPlayer({
  name,
  pattern,
  youtubeQuery,
  muscleGroup,
}: ExerciseVideoPlayerProps) {
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(0);
    setPlaying(true);
  }, [name]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 240);
    return () => window.clearInterval(timer);
  }, [playing]);

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery)}`;
  const illustrationUrl = resolveExerciseImage(name, pattern, muscleGroup);

  return (
    <div className={`video-player ${playing ? '' : 'anim-paused'}`}>
      {illustrationUrl ? (
        <img
          src={illustrationUrl}
          alt={`Execução: ${name}`}
          className="ex-3d-img"
        />
      ) : (
        renderBiomechanicalSvg(pattern)
      )}

      {muscleGroup && (
        <div
          className="video-loop-badge"
          style={{
            left: 12,
            right: 'auto',
            borderColor: illustrationUrl
              ? 'rgba(255, 90, 54, 0.55)'
              : 'rgba(163, 230, 53, 0.45)',
            color: illustrationUrl ? '#ff7a5c' : '#a3e635',
          }}
        >
          Alvo: {muscleGroup}
        </div>
      )}

      <div className="video-loop-badge">
        <Repeat size={12} />
        Vídeo curto • 12s
      </div>

      <div className="video-controls">
        <button
          type="button"
          className="video-play-btn"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pausar demonstração' : 'Reproduzir demonstração'}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <div className="video-track" aria-hidden="true">
          <div className="video-progress" style={{ width: `${progress}%` }} />
        </div>

        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="video-ext-link"
          title="Abrir vídeo curto real no YouTube"
        >
          <ExternalLink size={12} />
          YouTube Short
        </a>
      </div>
    </div>
  );
}
