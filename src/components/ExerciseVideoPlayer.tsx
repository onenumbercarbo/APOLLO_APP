import { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, Repeat } from 'lucide-react';
import type { MovementPattern } from '../types/apollo';

interface ExerciseVideoPlayerProps {
  name: string;
  pattern: MovementPattern;
  youtubeQuery: string;
}

function renderBiomechanicalSvg(pattern: MovementPattern) {
  const bone = '#94a3b8';
  const active = '#a3e635';
  const bar = '#e2e8f0';
  const teal = '#2dd4bf';

  switch (pattern) {
    case 'press':
    case 'incline_press':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <rect x="65" y="128" width="190" height="8" rx="4" fill="#232c3a" />
          <line x1="90" y1="136" x2="90" y2="160" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="230" y1="136" x2="230" y2="160" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          {/* Body on bench */}
          <circle cx="102" cy="112" r="12" fill={bone} />
          <rect x="116" y="108" width="76" height="18" rx="9" fill="#475569" />
          <line x1="188" y1="117" x2="226" y2="128" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="226" y1="128" x2="236" y2="156" stroke={bone} strokeWidth="8" strokeLinecap="round" />
          {/* Animated barbell + arms */}
          <g className="anim-press">
            <line x1="138" y1="108" x2="138" y2="66" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="172" y1="108" x2="172" y2="66" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="98" y1="64" x2="212" y2="64" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <rect x="92" y="46" width="12" height="36" rx="3" fill={teal} />
            <rect x="206" y="46" width="12" height="36" rx="3" fill={teal} />
          </g>
        </svg>
      );

    case 'pull':
    case 'row':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <line x1="160" y1="12" x2="160" y2="54" stroke="#334155" strokeWidth="4" />
          {/* Athlete torso */}
          <circle cx="160" cy="78" r="12" fill={bone} />
          <rect x="140" y="94" width="40" height="46" rx="12" fill="#475569" />
          <rect x="134" y="140" width="52" height="10" rx="5" fill="#232c3a" />
          {/* Animated bar & arms */}
          <g className="anim-pull">
            <line x1="110" y1="54" x2="210" y2="54" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <line x1="120" y1="54" x2="142" y2="96" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <line x1="200" y1="54" x2="178" y2="96" stroke={active} strokeWidth="6" strokeLinecap="round" />
            <circle cx="160" cy="54" r="5" fill={teal} />
          </g>
        </svg>
      );

    case 'squat':
    case 'calf':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <line x1="70" y1="158" x2="250" y2="158" stroke="#232c3a" strokeWidth="5" strokeLinecap="round" />
          {/* Lower legs fixed */}
          <line x1="145" y1="124" x2="142" y2="156" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="175" y1="124" x2="178" y2="156" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <g className="anim-squat">
            {/* Barbell */}
            <line x1="104" y1="68" x2="216" y2="68" stroke={bar} strokeWidth="5" strokeLinecap="round" />
            <rect x="96" y="52" width="12" height="32" rx="3" fill={teal} />
            <rect x="212" y="52" width="12" height="32" rx="3" fill={teal} />
            {/* Upper body */}
            <circle cx="160" cy="48" r="12" fill={bone} />
            <rect x="142" y="64" width="36" height="44" rx="11" fill={active} />
            <line x1="145" y1="106" x2="145" y2="128" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
            <line x1="175" y1="106" x2="175" y2="128" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'hinge':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <line x1="80" y1="158" x2="240" y2="158" stroke="#232c3a" strokeWidth="5" strokeLinecap="round" />
          <line x1="156" y1="114" x2="152" y2="156" stroke={bone} strokeWidth="10" strokeLinecap="round" />
          <g className="anim-hinge">
            <rect x="148" y="62" width="22" height="54" rx="10" fill={active} />
            <circle cx="160" cy="48" r="11" fill={bone} />
            <line x1="164" y1="74" x2="174" y2="118" stroke={bone} strokeWidth="7" strokeLinecap="round" />
            <circle cx="176" cy="122" r="12" fill={teal} />
            <circle cx="176" cy="122" r="5" fill="#0d1219" />
          </g>
        </svg>
      );

    case 'curl':
    case 'extension':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <circle cx="160" cy="46" r="13" fill={bone} />
          <rect x="140" y="64" width="40" height="62" rx="12" fill="#475569" />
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
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <circle cx="160" cy="48" r="13" fill={bone} />
          <rect x="140" y="66" width="40" height="58" rx="12" fill="#475569" />
          <g className="anim-fly">
            <line x1="94" y1="92" x2="144" y2="82" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <line x1="226" y1="92" x2="176" y2="82" stroke={active} strokeWidth="8" strokeLinecap="round" />
            <circle cx="88" cy="93" r="9" fill={teal} />
            <circle cx="232" cy="93" r="9" fill={teal} />
          </g>
          <line x1="148" y1="124" x2="144" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
          <line x1="172" y1="124" x2="176" y2="162" stroke={bone} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );

    case 'raise':
      return (
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <circle cx="160" cy="48" r="13" fill={bone} />
          <rect x="140" y="66" width="40" height="58" rx="12" fill="#475569" />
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
        <svg viewBox="0 0 320 180" width="100%" height="100%" role="img" aria-label="Demonstração de movimento">
          <line x1="56" y1="144" x2="264" y2="144" stroke="#232c3a" strokeWidth="5" strokeLinecap="round" />
          <g className="anim-core">
            <circle cx="94" cy="108" r="11" fill={bone} />
            <line x1="104" y1="112" x2="110" y2="140" stroke={bone} strokeWidth="8" strokeLinecap="round" />
            <rect x="108" y="102" width="84" height="18" rx="9" fill={active} />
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

  return (
    <div className={`video-player ${playing ? '' : 'anim-paused'}`}>
      {renderBiomechanicalSvg(pattern)}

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
