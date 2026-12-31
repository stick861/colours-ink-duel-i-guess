import React from 'react';
import { FighterId } from '../engine/types';

interface FighterPortraitProps {
  id: FighterId;
  size?: number;
  variant?: 'head' | 'full';
  emotion?: 'neutral' | 'angry' | 'nervous' | 'excited' | 'smug';
  className?: string;
}

// Creator's exact ibisPaint brush ratios:
// Head = 602px, Body = 96px, Main Eyes/Mouth/Brows = 48px, Smaller Facial Features = 24px
const IBIS_BODY_RATIO = 96 / 602;
const IBIS_MAIN_FACE_RATIO = 48 / 602;
const IBIS_SMALL_FACE_RATIO = 24 / 602;

// Slightly organic hand-drawn head contours (matched to renderer.ts)
const ORGANIC_HEAD_FULL =
  'M47.4 13 C61.5 13.2 71.2 22.8 70.6 35.8 C70.1 48.8 60.4 58.2 47.6 58 C34.8 57.8 25.1 48.6 25.4 35.2 C25.7 22.2 34.4 12.8 47.4 13 Z';
const ORGANIC_HEAD_RING_FULL =
  'M47.6 16.5 C59.8 16.7 68 24.8 67.5 36.2 C67.1 47.4 59 55.6 47.6 55.4 C36.2 55.2 28 47.2 28.4 35.8 C28.8 24.5 36.4 16.3 47.6 16.5 Z';

const ORGANIC_HEAD_ICON =
  'M31.4 4.2 C48.2 4.5 60.2 16.4 59.6 32.4 C59 48.4 47.4 59.8 31.8 59.6 C16.2 59.4 4.1 48.2 4.4 31.8 C4.8 15.8 15.6 3.9 31.4 4.2 Z';
const ORGANIC_HEAD_RING_ICON =
  'M31.6 8.5 C46.2 8.8 56.2 18.6 55.6 32.4 C55.1 46 45.4 55.8 31.8 55.5 C18.2 55.2 8.2 45.8 8.6 32 C9 18.4 18.2 8.2 31.6 8.5 Z';

export const FighterPortrait: React.FC<FighterPortraitProps> = ({
  id,
  size = 56,
  variant = 'head',
  emotion = 'neutral',
  className = '',
}) => {
  if (variant === 'full') {
    // Full-body SVG unified with renderer.ts: H = 45px -> bodyStroke = 7.18, mainFace = 3.59, smallFace = 1.79
    // Fixed COLOURS proportions (602:96:48:24 & true lineup heights) + VN curved stances & expressive cartoon feet!
    const H = 45;
    const bodyW = Number((H * IBIS_BODY_RATIO).toFixed(2)); // ~7.18
    const mainF = Number((H * IBIS_MAIN_FACE_RATIO).toFixed(2)); // ~3.59
    const smallF = Number((H * IBIS_SMALL_FACE_RATIO).toFixed(2)); // ~1.79

    // Vertical head/torso offset so Green is tallest, Blue & White tall, Black medium, Orange short, Red shortest
    const headShiftY =
      id === 'green'
        ? 0
        : id === 'blue'
        ? 6
        : id === 'white'
        ? 8
        : id === 'black'
        ? 14
        : id === 'orange'
        ? 21
        : 25;

    const showAngerVein = emotion === 'angry';
    const showSweat = emotion === 'nervous';
    const showExclaim = emotion === 'excited';

    return (
      <svg
        width={size}
        height={Math.round(size * 1.45)}
        viewBox="0 0 96 140"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        {/* Subtle grounded contact shadow */}
        <ellipse cx="48" cy="133.5" rx="26" ry="3.2" fill="#000000" fillOpacity="0.14" />

        {id === 'black' && (
          <g>
            {/* Cool S-slouched #000000 posture with natural weight shift & expressive curved cartoon feet */}
            <path
              d={`M49 ${52 + headShiftY} Q41 ${74 + headShiftY * 0.5} 47 93 M47 93 Q41 112 37 129 Q34 131 30 130 M47 93 Q56 111 58 129 Q62 131 66 130 M47 ${60 + headShiftY} Q33 ${74 + headShiftY} 44 ${80 + headShiftY} M48 ${60 + headShiftY} Q60 ${69 + headShiftY} 66 ${72 + headShiftY}`}
              stroke="#000000"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Crisp VN-inspired cel-shaded two-tone sword held casually upright */}
            <g transform={`translate(66, ${72 + headShiftY}) rotate(-38)`}>
              <rect x="-7" y="-2.6" width="9" height="5.2" rx="1.5" fill="#18181B" stroke="#000000" strokeWidth="1.5" />
              <rect x="0.5" y="-7.5" width="4" height="15" rx="1.5" fill="#E11D48" stroke="#000000" strokeWidth="1.5" />
              <path d="M4.5 -3.4 L30 -2.2 L36 0 L30 2.5 L4.5 3.4 Z" fill="#F4F4F5" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
              <path d="M6 -0.3 L31 -0.3" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
            </g>
            {/* Organic pure #000000 head sitting directly onto torso — ZERO outer outline */}
            <g transform={`translate(2, ${headShiftY})`}>
              <path d={ORGANIC_HEAD_FULL} fill="#000000" />
              {/* Black's clean single-stroke sharp deadpan / sarcastic face (zero forehead clutter!) */}
              {emotion === 'angry' ? (
                <>
                  <path
                    d="M38.2 28.4 L47.6 32.4 M51.2 32.4 L61.2 28.2"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.98}
                    strokeLinecap="round"
                  />
                  <path
                    d="M43.8 31.6 L43.8 38.2 M55.8 31.6 L55.8 38.2"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.92}
                    strokeLinecap="round"
                  />
                  <path d="M44.2 44.6 L57.2 43.0 L56.0 46.2 L45.0 46.8 Z" fill="#FFFFFF" />
                </>
              ) : emotion === 'nervous' ? (
                <>
                  <path
                    d="M39.5 26.8 Q44.0 24.4 47.6 26.4 M51.6 26.4 Q56.0 24.4 60.2 26.8"
                    stroke="#FFFFFF"
                    strokeWidth={smallF * 1.25}
                    strokeLinecap="round"
                  />
                  <path
                    d="M44.0 30.2 L44.0 38.2 M55.8 30.2 L55.8 38.2"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.96}
                    strokeLinecap="round"
                  />
                  <path
                    d="M44.5 45.2 Q50.2 44.0 56.0 45.2"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.86}
                    strokeLinecap="round"
                  />
                </>
              ) : emotion === 'smug' || emotion === 'excited' ? (
                <>
                  <path
                    d="M39.0 30.8 L47.6 31.2 M51.4 30.4 Q56.6 27.2 61.2 30.4"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.98}
                    strokeLinecap="round"
                  />
                  <path
                    d="M43.8 31.6 L43.8 38.0 M56.0 30.8 L56.0 37.4"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.92}
                    strokeLinecap="round"
                  />
                  <path
                    d="M44.6 45.2 Q51.6 46.4 58.6 41.6"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.88}
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M39.0 30.8 L47.6 31.2 M51.4 31.2 L60.8 30.6"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.98}
                    strokeLinecap="round"
                  />
                  <path
                    d="M43.8 31.6 L43.8 38.0 M56.0 31.5 L56.0 37.9"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.92}
                    strokeLinecap="round"
                  />
                  <path
                    d="M44.8 45.2 Q51.0 45.6 57.2 43.6"
                    stroke="#FFFFFF"
                    strokeWidth={mainF * 0.88}
                    strokeLinecap="round"
                  />
                </>
              )}
            </g>
          </g>
        )}

        {id === 'blue' && (
          <g>
            {/* Tall, upright, anxious/telekinetic #0000FF posture with gentle knee tension & curved feet */}
            <path
              d={`M48 ${52 + headShiftY} Q46 ${72 + headShiftY * 0.5} 48 92 M48 92 Q42 111 40 129 Q36 131 33 130 M48 92 Q54 111 56 129 Q60 131 63 130 M48 ${60 + headShiftY} Q36 ${70 + headShiftY} 38 ${80 + headShiftY} M48 ${60 + headShiftY} Q62 ${68 + headShiftY} 65 ${63 + headShiftY}`}
              stroke="#0000FF"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Cyan telekinetic energy rings around raised hand */}
            <circle cx="67" cy={61 + headShiftY} r="9.5" stroke="#38BDF8" strokeWidth="2.4" fill="rgba(56,189,248,0.18)" />
            <path d={`M59 ${53 + headShiftY} Q67 ${48 + headShiftY} 75 ${54 + headShiftY}`} stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
            {/* Organic #0000FF head with #000000 3/4 anxious face */}
            <g transform={`translate(0, ${headShiftY})`}>
              <path d={ORGANIC_HEAD_FULL} fill="#0000FF" />
              <path
                d="M32 25 Q35 19.5 40.5 19.5"
                stroke="#000000"
                strokeWidth={mainF * 0.88}
                strokeLinecap="round"
              />
              <path
                d="M55.5 22.8 Q59.5 21.4 62.5 24.8"
                stroke="#000000"
                strokeWidth={smallF * 1.25}
                strokeLinecap="round"
              />
              {emotion === 'nervous' ? (
                <>
                  <circle cx="49.5" cy="33.5" r="4.3" stroke="#000000" strokeWidth={smallF * 1.25} />
                  <circle cx="59.5" cy="33.0" r="4.3" stroke="#000000" strokeWidth={smallF * 1.25} />
                  <circle cx="49.5" cy="33.5" r="1.5" fill="#000000" />
                  <circle cx="59.5" cy="33.0" r="1.5" fill="#000000" />
                  <ellipse cx="54" cy="45.5" rx="5.2" ry="3.8" fill="#000000" />
                </>
              ) : (
                <>
                  <path
                    d="M50.5 29.8 L50 38.6 M59.4 29.2 L58.8 37.8"
                    stroke="#000000"
                    strokeWidth={mainF}
                    strokeLinecap="round"
                  />
                  <path d="M47.8 44 Q53.2 49.8 58.6 44.4 Q53.4 42.2 47.8 44 Z" fill="#000000" />
                </>
              )}
            </g>
          </g>
        )}

        {id === 'green' && (
          <g>
            {/* Optional VN Angry Green jagged rage aura when emotion === 'angry' */}
            {showAngerVein && (
              <path
                d="M48 4 L64 16 L84 18 L74 44 L86 72 L72 96 L80 124 L48 118 L16 124 L24 96 L10 72 L22 44 L12 18 L32 16 Z"
                fill="rgba(50,205,50,0.22)"
                stroke="#16A34A"
                strokeWidth="2.4"
                strokeDasharray="6 4"
              />
            )}
            {/* Tallest, lanky #32CD32 older-sibling posture with impatient curved hunch & cartoon feet */}
            <path
              d={
                showAngerVein
                  ? 'M47 52 Q43 72 48 92 M48 92 Q41 111 37 129 Q32 131 28 130 M48 92 Q55 111 59 129 Q64 131 68 130 M47 60 Q28 56 20 42 M47 60 Q68 56 76 42'
                  : 'M47 52 Q43 73 48 92 M48 92 Q43 111 40 129 Q36 131 32 130 M48 92 Q53 111 56 129 Q61 131 65 130 M47 61 Q62 71 57 65 M47 61 Q54 77 63 70'
              }
              stroke="#32CD32"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Organic #32CD32 head with #000000 impatient / Angry Green 3/4 face */}
            <g>
              <path d={ORGANIC_HEAD_FULL} fill="#32CD32" />
              {showAngerVein ? (
                <>
                  <path d="M36 22 L49 30.5 M64 21.5 L53 30.5" stroke="#000000" strokeWidth={mainF * 1.08} strokeLinecap="round" />
                  <path d="M46 31.5 L46 38.5 M57 31.5 L57 38.5" stroke="#000000" strokeWidth={mainF} strokeLinecap="round" />
                  <path d="M42 46 Q51 39.5 60 46 Q51 50.5 42 46 Z" fill="#000000" />
                </>
              ) : (
                <>
                  <path
                    d="M47.5 18 Q43.8 23.5 46 29.2 M57.2 25.5 L66.5 25.5"
                    stroke="#000000"
                    strokeWidth={mainF}
                    strokeLinecap="round"
                  />
                  <path
                    d="M49 31.2 L50.8 38.8 M59 30.2 L60.8 37.8"
                    stroke="#000000"
                    strokeWidth={mainF * 0.96}
                    strokeLinecap="round"
                  />
                  <path
                    d="M47.5 45.2 Q53.8 43.4 60 45.6"
                    stroke="#000000"
                    strokeWidth={mainF * 0.88}
                    strokeLinecap="round"
                  />
                </>
              )}
            </g>
          </g>
        )}

        {id === 'red' && (
          <g>
            {/* Shortest #FF0000 chaotic villain: iconic wide raised curved V-pose arms (\o/) & bouncy feet */}
            <path
              d={`M48 ${54 + headShiftY} Q46 ${76 + headShiftY * 0.5} 48 98 M48 98 Q41 114 35 129 Q30 131 27 129.5 M48 98 Q55 114 61 129 Q66 131 69 129.5 M48 ${62 + headShiftY} Q32 ${60 + headShiftY} 17 ${44 + headShiftY} M48 ${62 + headShiftY} Q64 ${60 + headShiftY} 79 ${44 + headShiftY}`}
              stroke="#FF0000"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Hollow #FF0000 ring head with pure #FFFFFF filled interior */}
            <g transform={`translate(0, ${headShiftY})`}>
              <path
                d={ORGANIC_HEAD_RING_FULL}
                fill="#FFFFFF"
                stroke="#FF0000"
                strokeWidth={bodyW}
              />
              {/* Wide-set #FF0000 dot eyes (24px small-feature scale) + wide mischievous grin */}
              <circle cx="43.5" cy="32.5" r={smallF * 1.18} fill="#FF0000" />
              <circle cx="54.2" cy="32.5" r={smallF * 1.18} fill="#FF0000" />
              <path
                d="M36.5 39.2 Q48.8 51.5 61 39.2"
                stroke="#FF0000"
                strokeWidth={mainF * 0.95}
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </g>
        )}

        {id === 'orange' && (
          <g>
            {/* Short, hyper, bouncy #FFA500 little-brother stance: springy bent knees & outward curved feet */}
            <path
              d={`M49 ${52 + headShiftY} Q52 ${74 + headShiftY * 0.5} 47 96 M47 96 Q54 113 38 129 Q33 131 30 129.5 M47 96 Q61 113 58 129 Q63 131 66 129.5 M49 ${60 + headShiftY} Q34 ${62 + headShiftY} 26 ${52 + headShiftY} M49 ${60 + headShiftY} Q64 ${62 + headShiftY} 72 ${52 + headShiftY}`}
              stroke="#FFA500"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Organic #FFA500 head with #000000 floating outer brows + wide eager or happy ^^ eyes */}
            <g transform={`translate(1, ${headShiftY})`}>
              <path d={ORGANIC_HEAD_FULL} fill="#FFA500" />
              <path
                d="M35.5 24 Q36.2 17.8 41.4 17.2 M60.2 17.6 Q64.8 19.2 65.8 24"
                stroke="#000000"
                strokeWidth={mainF * 0.86}
                strokeLinecap="round"
              />
              {emotion === 'excited' ? (
                <>
                  <path d="M41.5 35 Q45.5 29.5 49.5 35 M53 35 Q57 29.5 61 35" stroke="#000000" strokeWidth={mainF * 0.94} strokeLinecap="round" />
                  <path d="M44 43.5 Q51.5 51.5 59 43.5 Z" fill="#000000" />
                </>
              ) : (
                <>
                  <path
                    d="M48 29.2 L48 38.4 M57 28.8 L57 38.0"
                    stroke="#000000"
                    strokeWidth={mainF}
                    strokeLinecap="round"
                  />
                  <ellipse cx="52.5" cy="45.8" rx="4.8" ry="5.9" fill="#000000" />
                </>
              )}
            </g>
          </g>
        )}

        {id === 'white' && (
          <g>
            {/* Pure solid #FFFFFF duelist stance with grounded curved feet — ZERO outer black outline! */}
            <path
              d={`M48 ${52 + headShiftY} Q51 ${72 + headShiftY * 0.5} 48 93 M48 93 Q42 111 35 129 Q31 131 27 130 M48 93 Q55 111 60 129 Q64 131 68 130 M48 ${60 + headShiftY} Q37 ${72 + headShiftY} 58 ${72 + headShiftY} M48 ${60 + headShiftY} Q59 ${69 + headShiftY} 66 ${68 + headShiftY}`}
              stroke="#FFFFFF"
              strokeWidth={bodyW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Sleek cel-shaded duelist blade with cobalt guard */}
            <g transform={`translate(66, ${68 + headShiftY}) rotate(-42)`}>
              <rect x="-8" y="-2.5" width="10" height="5" rx="1.5" fill="#0284C7" stroke="#000000" strokeWidth="1.5" />
              <rect x="0.5" y="-8" width="4" height="16" rx="1.5" fill="#18181B" stroke="#000000" strokeWidth="1.5" />
              <path d="M4.5 -3.1 L33 -1.9 L40 0 L33 2.1 L4.5 3.1 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
              <path d="M6 -0.2 L35 -0.2" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
            </g>
            {/* Organic pure #FFFFFF head — ZERO outer outline, crisp #000000 fierce V-brows & face */}
            <g transform={`translate(0, ${headShiftY})`}>
              <path d={ORGANIC_HEAD_FULL} fill="#FFFFFF" />
              <path
                d="M38.5 24 L49 30.2 M63.5 23.5 L53.8 29.8"
                stroke="#000000"
                strokeWidth={mainF}
                strokeLinecap="round"
              />
              <path
                d="M64.2 30 L65.8 32.8"
                stroke="#000000"
                strokeWidth={smallF * 1.15}
                strokeLinecap="round"
              />
              <path
                d="M46.5 32.2 L46.5 39.0 M57 31.8 L57 38.6"
                stroke="#000000"
                strokeWidth={mainF * 0.96}
                strokeLinecap="round"
              />
              <ellipse cx="48.2" cy="45.2" rx="5.0" ry="3.4" transform="rotate(-8 48.2 45.2)" fill="#000000" />
            </g>
          </g>
        )}

        {/* Optional VN Comic Emotion Overlays (Anger Vein 💢, Sweat Drop 💧, Exclamation Marks !!) */}
        {showAngerVein && (
          <g transform={`translate(71, ${14 + headShiftY})`}>
            <path d="M-5 -5 Q-1 -1 -6 2 M5 -5 Q1 -1 6 2 M-5 6 Q-1 2 -6 -1 M5 6 Q1 2 6 -1" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        )}
        {showSweat && (
          <path
            d={`M23 ${26 + headShiftY} Q28 ${34 + headShiftY} 23 ${37 + headShiftY} Q18 ${34 + headShiftY} 23 ${26 + headShiftY} Z`}
            fill="#38BDF8"
            stroke="#000000"
            strokeWidth="1.6"
          />
        )}
        {showExclaim && (
          <g transform={`translate(74, ${18 + headShiftY}) rotate(10)`}>
            <path d="M0 -8 L0 1 M6 -7 L5 2" stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="0" cy="5.5" r="1.6" fill="#EF4444" />
            <circle cx="5" cy="6.2" r="1.6" fill="#EF4444" />
          </g>
        )}
      </svg>
    );
  }

  // Head icon variant (viewBox 64x64, H = 56 -> bodyStroke = 8.93, mainFace = 4.46, smallFace = 2.23)
  const H = 56;
  const ringW = Number((H * IBIS_BODY_RATIO).toFixed(2));
  const mainF = Number((H * IBIS_MAIN_FACE_RATIO).toFixed(2));
  const smallF = Number((H * IBIS_SMALL_FACE_RATIO).toFixed(2));

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {id === 'black' && (
        <>
          <path d={ORGANIC_HEAD_ICON} fill="#000000" />
          {/* Black's clean single-stroke sharp deadpan / sarcastic face (zero forehead clutter!) */}
          {emotion === 'angry' ? (
            <>
              <path d="M21.0 24.4 L31.6 29.0 M35.8 29.0 L46.8 24.2" stroke="#FFFFFF" strokeWidth={mainF * 0.98} strokeLinecap="round" />
              <path d="M27.2 28.2 L27.2 35.8 M40.6 28.2 L40.6 35.8" stroke="#FFFFFF" strokeWidth={mainF * 0.92} strokeLinecap="round" />
              <path d="M27.2 42.6 L42.2 40.8 L40.8 44.6 L28.2 45.2 Z" fill="#FFFFFF" />
            </>
          ) : emotion === 'nervous' ? (
            <>
              <path d="M22.5 22.4 Q27.5 19.6 31.6 21.8 M36.2 21.8 Q41.0 19.6 45.8 22.4" stroke="#FFFFFF" strokeWidth={smallF * 1.25} strokeLinecap="round" />
              <path d="M27.4 26.2 L27.4 35.4 M40.6 26.2 L40.6 35.4" stroke="#FFFFFF" strokeWidth={mainF * 0.96} strokeLinecap="round" />
              <path d="M27.6 43.2 Q34.2 41.8 40.8 43.2" stroke="#FFFFFF" strokeWidth={mainF * 0.86} strokeLinecap="round" />
            </>
          ) : emotion === 'smug' || emotion === 'excited' ? (
            <>
              <path d="M21.8 26.8 L31.6 27.2 M35.8 26.4 Q41.5 22.8 46.8 26.4" stroke="#FFFFFF" strokeWidth={mainF * 0.98} strokeLinecap="round" />
              <path d="M27.2 27.6 L27.2 35.2 M40.8 26.8 L40.8 34.4" stroke="#FFFFFF" strokeWidth={mainF * 0.92} strokeLinecap="round" />
              <path d="M28.0 43.4 Q35.8 44.8 43.6 39.2" stroke="#FFFFFF" strokeWidth={mainF * 0.88} strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M21.8 26.8 L31.6 27.2 M35.8 27.2 L46.4 26.6" stroke="#FFFFFF" strokeWidth={mainF * 0.98} strokeLinecap="round" />
              <path d="M27.2 27.6 L27.2 35.2 M40.8 27.5 L40.8 35.1" stroke="#FFFFFF" strokeWidth={mainF * 0.92} strokeLinecap="round" />
              <path d="M28.0 43.2 Q35.2 43.8 42.2 41.4" stroke="#FFFFFF" strokeWidth={mainF * 0.88} strokeLinecap="round" />
            </>
          )}
        </>
      )}

      {id === 'blue' && (
        <>
          <path d={ORGANIC_HEAD_ICON} fill="#0000FF" />
          {/* Detached worried curved brow near upper-back rim */}
          <path d="M12.5 18.8 Q16.2 12.2 23 12.2" stroke="#000000" strokeWidth={mainF * 0.88} strokeLinecap="round" />
          <path d="M41.5 16.5 Q46.2 14.8 50 18.8" stroke="#000000" strokeWidth={smallF * 1.25} strokeLinecap="round" />
          {/* Tall vertical oval eyes shifted 3/4 right */}
          <path d="M35.5 25 L34.8 36 M46.4 24.2 L45.6 35" stroke="#000000" strokeWidth={mainF} strokeLinecap="round" />
          <path d="M32 42.6 Q38.8 49.8 45.4 43.2 Q39 40.4 32 42.6 Z" fill="#000000" />
        </>
      )}

      {id === 'green' && (
        <>
          <path d={ORGANIC_HEAD_ICON} fill="#32CD32" />
          {/* Tired/annoyed older-sibling brows & short angled tick eyes */}
          <path
            d="M31.5 10.2 Q27 17.2 29.8 24.4 M43.8 19.6 L55.4 19.6"
            stroke="#000000"
            strokeWidth={mainF}
            strokeLinecap="round"
          />
          <path d="M33.5 26.8 L35.8 36.2 M46 25.6 L48.2 35" stroke="#000000" strokeWidth={mainF * 0.96} strokeLinecap="round" />
          <path d="M31.8 44.2 Q39.5 42 47.4 44.8" stroke="#000000" strokeWidth={mainF * 0.88} strokeLinecap="round" />
        </>
      )}

      {id === 'red' && (
        <>
          <path d={ORGANIC_HEAD_RING_ICON} fill="#FFFFFF" stroke="#FF0000" strokeWidth={ringW} />
          <circle cx="26" cy="27.8" r={smallF * 1.2} fill="#FF0000" />
          <circle cx="39" cy="27.8" r={smallF * 1.2} fill="#FF0000" />
          <path d="M17.8 35.8 Q32.5 50.8 47.2 35.8" stroke="#FF0000" strokeWidth={mainF * 0.95} strokeLinecap="round" fill="none" />
        </>
      )}

      {id === 'orange' && (
        <>
          <path d={ORGANIC_HEAD_ICON} fill="#FFA500" />
          {/* Signature pair of detached floating curved outer brows */}
          <path
            d="M16.5 18.2 Q17.5 10.4 24 9.8 M47.2 10.2 Q53 12.2 54.2 18.2"
            stroke="#000000"
            strokeWidth={mainF * 0.86}
            strokeLinecap="round"
          />
          <path d="M32.2 24.4 L32.2 35.8 M43.4 24 L43.4 35.2" stroke="#000000" strokeWidth={mainF} strokeLinecap="round" />
          <ellipse cx="37.8" cy="44.8" rx="6.0" ry="7.2" fill="#000000" />
        </>
      )}

      {id === 'white' && (
        <>
          <path d={ORGANIC_HEAD_ICON} fill="#FFFFFF" />
          <path d="M20.2 18.2 L33.4 25.8 M51.2 17.6 L39.2 25.4" stroke="#000000" strokeWidth={mainF} strokeLinecap="round" />
          <path d="M52.2 25.6 L54.2 29.2" stroke="#000000" strokeWidth={smallF * 1.15} strokeLinecap="round" />
          <path d="M30.2 28.4 L30.2 36.8 M43.2 27.8 L43.2 36.4" stroke="#000000" strokeWidth={mainF * 0.96} strokeLinecap="round" />
          <ellipse cx="32.4" cy="44.2" rx="6.2" ry="4.2" transform="rotate(-8 32.4 44.2)" fill="#000000" />
        </>
      )}
    </svg>
  );
};
