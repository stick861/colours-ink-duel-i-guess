import React from 'react';
import { getColouriteById } from '../exploration/colourites';
import { resolveNpcVisualProfile } from '../exploration/npcRenderer';
import { ColouriteMood, ColouriteNpcId } from '../exploration/types';
import { FighterPortrait } from './FighterPortrait';

interface ColouritePortraitProps {
  id: ColouriteNpcId;
  size?: number;
  mood?: ColouriteMood;
  emotion?: string;
  isIntercom?: boolean;
  className?: string;
}

const ORGANIC_NPC_HEAD =
  'M31.6 8.2 C44.8 8.0 56.2 18.2 55.8 32.4 C55.4 45.8 44.6 55.8 31.8 55.6 C18.4 55.8 8.0 45.4 8.2 31.8 C8.4 18.4 18.6 8.4 31.6 8.2 Z';

function resolveMoodFromEmotion(mood?: ColouriteMood, emotion?: string): ColouriteMood {
  if (mood) return mood;
  switch (emotion) {
    case 'happy':
    case 'excited':
      return 'happy';
    case 'angry':
    case 'frustrated':
    case 'annoyed':
      return 'annoyed';
    case 'intense':
    case 'determined':
      return 'intense';
    case 'nervous':
    case 'shocked':
    case 'worried':
      return 'nervous';
    case 'smug':
      return 'smug';
    case 'focused':
      return 'focused';
    case 'chill':
    case 'unimpressed':
      return 'chill';
    default:
      return 'neutral';
  }
}

export const ColouritePortrait: React.FC<ColouritePortraitProps> = ({
  id,
  size = 64,
  mood,
  emotion,
  isIntercom = false,
  className = '',
}) => {
  const def = getColouriteById(id);
  const resolvedMood = resolveMoodFromEmotion(mood, emotion);

  // Core 6 fighters delegate directly to the canonical hand-drawn FighterPortrait
  if (def.playableFighterId) {
    const emotionMap: Record<ColouriteMood, 'neutral' | 'angry' | 'nervous' | 'excited' | 'smug'> = {
      neutral: 'neutral',
      happy: 'excited',
      annoyed: 'angry',
      nervous: 'nervous',
      smug: 'smug',
      focused: 'neutral',
      intense: 'angry',
      chill: 'neutral',
    };
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`}>
        <FighterPortrait
          id={def.playableFighterId}
          variant="head"
          size={size}
          emotion={emotionMap[resolvedMood]}
        />
        {isIntercom && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#2DD4BF]/80 bg-[#0D9488]/10"
          />
        )}
      </div>
    );
  }

  const profile = resolveNpcVisualProfile(def);
  const arch = profile.faceArchetype;
  const ink = profile.featureInkColor;
  const isHalfLidded =
    (profile.defaultHalfLidded && resolvedMood !== 'nervous' && resolvedMood !== 'happy') ||
    resolvedMood === 'chill' ||
    (arch === 'deadpan_critic' && resolvedMood !== 'nervous');
  const isJoyArcs = resolvedMood === 'happy' && (arch === 'bubbly' || arch === 'bright_pal');
  const browBaseY = def.accessory === 'headband' ? 23.8 : 21.8;
  const activeMood = resolvedMood;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label={def.name}
    >
      <path d={ORGANIC_NPC_HEAD} fill={def.color} />

      {/* Cyan's crisp athletic headband */}
      {def.accessory === 'headband' && (
        <g>
          <path
            d="M10.2 21.8 Q32.5 18.8 53.8 21.8"
            stroke="#F8FAFC"
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M10.6 24.0 Q32.5 21.2 53.4 24.0"
            stroke="rgba(15, 23, 42, 0.25)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M11 22.0 Q5.2 26.2 3.2 31.2 M11 23.2 Q6.6 28.4 5.2 33.4"
            stroke="#F8FAFC"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Judge Teal's subtle courtroom collar accent at lower edge */}
      {def.accessory === 'judge_collar' && (
        <path
          d="M24 54 L40 54 L37 61 L32 58 L27 61 Z"
          fill="#F8FAFC"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}

      {/* 3/4 Directional Face Cluster matching in-world drawColouriteFace */}
      <g
        transform="translate(3.2, 0)"
        stroke={ink}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Eyebrows */}
        {activeMood === 'annoyed' || activeMood === 'intense' ? (
          <path
            d={`M19.5 ${browBaseY - 1.2} L29.5 ${browBaseY + 2.8} M34.5 ${browBaseY + 2.8} L44.8 ${browBaseY - 1.4}`}
            strokeWidth="3.2"
          />
        ) : activeMood === 'nervous' ? (
          <path
            d={`M20.2 ${browBaseY + 1.0} Q25.0 ${browBaseY - 2.6} 29.4 ${browBaseY - 1.0} M34.8 ${browBaseY - 1.0} Q39.4 ${browBaseY - 2.6} 44.2 ${browBaseY + 1.0}`}
            strokeWidth="2.5"
          />
        ) : activeMood === 'smug' || arch === 'cocky_creator' || arch === 'sassy' ? (
          <path
            d={`M20.0 ${browBaseY + 1.2} L29.2 ${browBaseY + 1.8} M34.8 ${browBaseY + 0.4} Q39.8 ${browBaseY - 3.2} 44.6 ${browBaseY + 0.2}`}
            strokeWidth="2.6"
          />
        ) : activeMood === 'focused' || arch === 'stern_judge' || arch === 'focused_athlete' ? (
          <path
            d={`M19.8 ${browBaseY + 0.4} L29.4 ${browBaseY + 2.1} M34.8 ${browBaseY + 2.1} L44.6 ${browBaseY + 0.2}`}
            strokeWidth="3.2"
          />
        ) : activeMood === 'happy' || arch === 'bubbly' || arch === 'bright_pal' ? (
          <path
            d={`M20.8 ${browBaseY + 0.2} Q25.2 ${browBaseY - 2.6} 29.4 ${browBaseY - 0.2} M35.0 ${browBaseY - 0.2} Q39.4 ${browBaseY - 2.6} 43.8 ${browBaseY + 0.2}`}
            strokeWidth="2.5"
          />
        ) : arch === 'deadpan_critic' || arch === 'chill_relaxed' || activeMood === 'chill' ? (
          <path
            d={`M20.4 ${browBaseY + 1.6} L29.2 ${browBaseY + 1.8} M35.0 ${browBaseY + 1.8} L44.0 ${browBaseY + 1.4}`}
            strokeWidth="2.6"
          />
        ) : (
          <path
            d={`M20.4 ${browBaseY + 1.0} L29.2 ${browBaseY + 1.3} M35.0 ${browBaseY + 0.6} Q39.4 ${browBaseY - 1.2} 44.0 ${browBaseY + 0.8}`}
            strokeWidth="2.5"
          />
        )}

        {/* Eyes */}
        {isJoyArcs ? (
          <path
            d="M21.5 32.0 Q25.8 25.8 30.0 32.0 M34.8 32.0 Q39.0 25.8 43.2 32.0"
            strokeWidth="3.4"
          />
        ) : isHalfLidded ? (
          <>
            <path d="M20.2 27.2 L29.4 27.6 M34.8 27.6 L44.2 27.0" strokeWidth="3.4" />
            <path d="M25.2 27.8 L25.2 34.0 M39.6 27.8 L39.6 34.0" strokeWidth="3.2" />
          </>
        ) : (
          <path d="M25.4 26.2 L25.4 34.4 M39.4 25.9 L39.4 34.2" strokeWidth="3.6" />
        )}

        {/* Eyelashes */}
        {profile.hasLashes && !isJoyArcs && (
          <path
            d={
              isHalfLidded
                ? 'M23.4 27.2 L19.6 24.8 M41.4 27.0 L45.6 24.4'
                : 'M23.4 27.8 L19.6 25.4 M41.4 27.5 L45.6 25.0'
            }
            strokeWidth="2.2"
          />
        )}

        {/* Mouth */}
        {activeMood === 'happy' ? (
          arch === 'bubbly' || arch === 'bright_pal' ? (
            <path d="M24.2 40.4 Q32.4 50.0 40.6 40.4 Q32.4 41.8 24.2 40.4 Z" fill={ink} stroke="none" />
          ) : (
            <path d="M25.2 41.4 Q32.4 47.4 39.8 41.2" strokeWidth="3.2" />
          )
        ) : activeMood === 'smug' || arch === 'cocky_creator' || arch === 'sassy' ? (
          <path d="M26.2 43.0 Q33.4 44.4 40.4 39.6" strokeWidth="3.1" />
        ) : activeMood === 'annoyed' ? (
          <path d="M25.6 44.0 Q32.4 40.8 39.4 44.2" strokeWidth="3.1" />
        ) : activeMood === 'intense' ? (
          <rect x="25.6" y="41.0" width="13.4" height="5.6" rx="2.4" fill={ink} stroke="none" />
        ) : activeMood === 'nervous' ? (
          <path d="M25.2 43.8 Q29.0 41.2 32.4 43.8 Q35.8 45.8 39.4 42.8" strokeWidth="2.9" />
        ) : activeMood === 'focused' || arch === 'stern_judge' || arch === 'deadpan_critic' ? (
          <path d="M26.0 43.0 L38.6 42.6" strokeWidth="3.1" />
        ) : arch === 'bubbly' || arch === 'bright_pal' ? (
          <path d="M25.2 41.4 Q32.4 46.8 39.8 41.2" strokeWidth="3.1" />
        ) : (
          <path d="M26.2 42.2 Q32.4 45.2 38.8 41.8" strokeWidth="3.0" />
        )}
      </g>
      {isIntercom && (
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke="#2DD4BF"
          strokeWidth="2.4"
          strokeDasharray="4 3"
          opacity="0.85"
        />
      )}
    </svg>
  );
};
