import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Music,
  Play,
  Square,
  Video,
  Volume2,
  XCircle,
} from 'lucide-react';
import { sharedSynth } from '../audio/pianoSynth';
import { vocalSynth } from '../audio/vocalSynth';
import type { GestureDiagramType, VocalTechniqueGuide } from '../music/vocalGuides';
import type { ResolvedExercise } from '../music/vocalRange';

interface VocalGestureGuideProps {
  guide: VocalTechniqueGuide;
  resolved: ResolvedExercise;
  onGoToPractice: () => void;
}

function MouthGestureSVG({
  type,
  isAnimating,
}: {
  type: GestureDiagramType;
  isAnimating: boolean;
}) {
  return (
    <svg
      width="144"
      height="136"
      viewBox="0 0 144 136"
      fill="none"
      role="img"
      aria-label={`Diagrama de gesticulación: ${type}`}
    >
      {/* Gentle sound waves when vocal example is playing */}
      {isAnimating && (
        <g stroke="#58cc02" strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
          <path d="M118 52c6 6 6 20 0 26" />
          <path d="M126 44c9 10 9 32 0 42" opacity="0.55" />
          <path d="M26 52c-6 6-6 20 0 26" />
          <path d="M18 44c-9 10-9 32 0 42" opacity="0.55" />
        </g>
      )}

      {type === 'breath-support' ? (
        <>
          {/* Upper torso + relaxed shoulders + expanding diaphragm arrows */}
          <circle cx="72" cy="24" r="14" fill="#ffe1c6" stroke="#25303d" strokeWidth="2.4" />
          <path
            d="M42 54c0-10 12-15 30-15s30 5 30 15v52H42V54z"
            fill="#e7f6ff"
            stroke="#1cb0f6"
            strokeWidth="2.5"
          />
          {/* Quiet shoulders indicator */}
          <path d="M36 48h10M98 48h10" stroke="#58cc02" strokeWidth="2.5" strokeLinecap="round" />
          {/* Diaphragm / belly expansion zone */}
          <ellipse
            cx="72"
            cy="78"
            rx={isAnimating ? 22 : 18}
            ry={isAnimating ? 14 : 11}
            fill="#ecfad9"
            stroke="#58cc02"
            strokeWidth="2.5"
          />
          <path
            d="M48 78h-8m0 0l4-4m-4 4l4 4M96 78h8m0 0l-4-4m4 4l-4 4"
            stroke="#3a8600"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="72"
            y="81"
            textAnchor="middle"
            fill="#1c7c3a"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="Nunito, sans-serif"
          >
            AIRE
          </text>
        </>
      ) : (
        <>
          {/* Friendly clean face outline */}
          <rect
            x="34"
            y="14"
            width="76"
            height="92"
            rx="38"
            fill="#fff3e6"
            stroke="#25303d"
            strokeWidth="2.6"
          />
          {/* Calm eyes */}
          <circle cx="56" cy="46" r="3.4" fill="#25303d" />
          <circle cx="88" cy="46" r="3.4" fill="#25303d" />
          {/* Soft rosy cheeks */}
          <ellipse cx="47" cy="57" rx="6" ry="3.5" fill="#ffb8b8" opacity="0.55" />
          <ellipse cx="97" cy="57" rx="6" ry="3.5" fill="#ffb8b8" opacity="0.55" />

          {/* Specific mouth shape per vocal gesture */}
          {type === 'mouth-o' && (
            <>
              <ellipse
                cx="72"
                cy="74"
                rx={isAnimating ? 11 : 10}
                ry={isAnimating ? 15.5 : 13.5}
                fill="#3a1f24"
                stroke="#e05a6d"
                strokeWidth="3.5"
              />
              {/* Vertical space arrows */}
              <path
                d="M93 62v24m0-24l-3 3m3-3l3 3m-3 21l-3-3m3 3l3-3"
                stroke="#1cb0f6"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}

          {type === 'mouth-a' && (
            <>
              <path
                d={
                  isAnimating
                    ? 'M56 66c0-5 7-7 16-7s16 2 16 7c0 14-6 23-16 23s-16-9-16-23z'
                    : 'M57 67c0-4 7-6 15-6s15 2 15 6c0 12-6 20-15 20s-15-8-15-20z'
                }
                fill="#3a1f24"
                stroke="#e05a6d"
                strokeWidth="3.2"
              />
              {/* Relaxed flat tongue */}
              <ellipse cx="72" cy="83" rx="9" ry="4" fill="#f28b97" />
              {/* Drop jaw arrow */}
              <path
                d="M72 95v10m0 0l-3.5-3.5M72 105l3.5-3.5"
                stroke="#58cc02"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </>
          )}

          {type === 'mouth-mmm' && (
            <>
              {/* Gently closed lips with forward nasal/lip resonance */}
              <path
                d="M57 74c5 3 25 3 30 0"
                stroke="#d4576a"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Resonance vibration dots at nose & lips */}
              <circle cx="72" cy="57" r={isAnimating ? 5.5 : 4} fill="#58cc02" opacity="0.45" />
              <circle cx="72" cy="57" r="2.2" fill="#3a8600" />
              <path
                d="M61 65c3-2 8-2 11 0 3-2 8-2 11 0"
                stroke="#58cc02"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}

          {type === 'mouth-la' && (
            <>
              {/* Open agile mouth with tongue tip */}
              <ellipse
                cx="72"
                cy="74"
                rx={isAnimating ? 14 : 13}
                ry={isAnimating ? 12 : 10}
                fill="#3a1f24"
                stroke="#e05a6d"
                strokeWidth="3.2"
              />
              {/* Upper teeth + light tongue tip */}
              <rect x="63" y="64" width="18" height="4" rx="2" fill="#ffffff" />
              <path
                d="M65 81c3-5 11-5 14 0"
                fill="#f28b97"
                stroke="#f28b97"
                strokeWidth="2"
              />
            </>
          )}
        </>
      )}
    </svg>
  );
}

export function VocalGestureGuide({
  guide,
  resolved,
  onGoToPractice,
}: VocalGestureGuideProps) {
  const [playingMode, setPlayingMode] = useState<'none' | 'vocal' | 'piano'>('none');

  const stopAudio = () => {
    vocalSynth.stopAll();
    sharedSynth.stopAll();
    setPlayingMode('none');
  };

  useEffect(() => {
    return () => {
      vocalSynth.stopAll();
      sharedSynth.stopAll();
    };
  }, [resolved.exercise.id]);

  const handlePlayVocal = () => {
    if (playingMode === 'vocal') {
      stopAudio();
      return;
    }
    stopAudio();
    setPlayingMode('vocal');
    vocalSynth.playExerciseExample(resolved.notes, guide.vowelAudio, () => {
      setPlayingMode('none');
    });
  };

  const handlePlayPiano = () => {
    if (playingMode === 'piano') {
      stopAudio();
      return;
    }
    stopAudio();
    setPlayingMode('piano');
    const startAt = sharedSynth.currentTime + 0.05;
    sharedSynth.scheduleNotes(resolved.notes, startAt, 0.28);
    window.setTimeout(() => {
      setPlayingMode((curr) => (curr === 'piano' ? 'none' : curr));
    }, Math.ceil((resolved.totalDurationSec + 0.25) * 1000));
  };

  const youtubeUrl = `https://www.youtube.com/watch?v=${guide.video.youtubeId}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${guide.video.youtubeId}?rel=0&modestbranding=1`;

  return (
    <div id="vocal-gesture-guide">
      <div className="guide-grid">
        {/* Left: Illustrated Mouth / Posture Guide + Sound Examples */}
        <section className="studio-panel guide-card">
          <h2>
            <Volume2 size={19} style={{ color: 'var(--accent)' }} />
            Cómo colocar tu boca y producir el sonido
          </h2>

          <div className="mouth-diagram-stage">
            <div className={`mouth-svg-box ${playingMode === 'vocal' ? 'animating' : ''}`}>
              <MouthGestureSVG
                type={guide.gestureType}
                isAnimating={playingMode === 'vocal'}
              />
              <span className="syllable-badge">Sílabas: "{guide.syllableLabel}"</span>
            </div>

            <div>
              <div
                style={{
                  fontWeight: 900,
                  fontSize: '0.96rem',
                  marginBottom: '10px',
                  color: 'var(--text-primary)',
                }}
              >
                {guide.postureTitle}
              </div>
              <ol className="posture-steps">
                {guide.postureSteps.map((stepText, idx) => (
                  <li key={idx} className="posture-step">
                    <span className="posture-step-num">{idx + 1}</span>
                    <span>{stepText}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Sound Example Controls */}
          <div className="sound-example-bar">
            <button
              id="btn-play-vocal-example"
              type="button"
              className={`btn ${playingMode === 'vocal' ? 'btn-danger' : 'btn-sky'}`}
              onClick={handlePlayVocal}
            >
              {playingMode === 'vocal' ? <Square size={15} /> : <Play size={15} />}
              {playingMode === 'vocal'
                ? 'Detener voz ejemplo'
                : `Escuchar voz guía ("${guide.syllableLabel}")`}
            </button>

            <button
              id="btn-play-piano-example"
              type="button"
              className="btn btn-secondary"
              onClick={handlePlayPiano}
            >
              {playingMode === 'piano' ? <Square size={15} /> : <Music size={15} />}
              {playingMode === 'piano' ? 'Detener piano' : 'Escuchar piano'}
            </button>
          </div>

          {/* Do vs Avoid Comparison */}
          <div className="do-dont-grid">
            <div className="do-box">
              <h3>
                <CheckCircle2 size={16} />
                {guide.doExample.title}
              </h3>
              <p>{guide.doExample.detail}</p>
            </div>

            <div className="dont-box">
              <h3>
                <XCircle size={16} />
                {guide.avoidExample.title}
              </h3>
              <p>{guide.avoidExample.detail}</p>
            </div>
          </div>
        </section>

        {/* Right: Curated Spanish Vocal Coach Video */}
        <section className="studio-panel guide-card">
          <h2>
            <Video size={20} style={{ color: '#ff4b4b' }} />
            Video de demostración (técnica y gesticulación)
          </h2>

          <div className="video-embed-frame">
            <iframe
              src={embedUrl}
              title={guide.video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>

          <div className="video-meta-box">
            <div className="video-meta-title">{guide.video.title}</div>
            <div className="video-meta-sub">Profesor(a): {guide.video.coach}</div>
            <div className="video-meta-sub" style={{ color: 'var(--text-primary)', marginTop: '3px' }}>
              <strong>En qué fijarte:</strong> {guide.video.whyWatch}
            </div>
          </div>

          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
            style={{ textDecoration: 'none', alignSelf: 'flex-start' }}
          >
            <ExternalLink size={14} />
            Abrir video en YouTube
          </a>
        </section>
      </div>

      {/* Bottom Primary CTA to jump to Microphone Practice */}
      <div className="studio-panel guide-cta-bar">
        <div>
          <div style={{ fontWeight: 900, fontSize: '1rem' }}>
            ¿Listo para intentarlo con tu voz?
          </div>
          <div className="level-meta">
            Recuerda mantener: <strong>{guide.mouthCueShort}</strong>
          </div>
        </div>

        <button
          id="btn-go-to-practice"
          type="button"
          className="btn btn-primary"
          onClick={() => {
            stopAudio();
            onGoToPractice();
          }}
        >
          ¡Vamos a practicar con micrófono!
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
