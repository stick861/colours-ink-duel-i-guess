import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clapperboard,
  Compass,
  Disc3,
  Film,
  Flame,
  FlaskConical,
  HelpCircle,
  Play,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ENSEMBLE_STORY_OVERVIEW, STORY_ROUTE_OVERVIEWS } from '../engine/campaign';
import { FIGHTERS, FIGHTER_LIST } from '../engine/fighters';
import { FIGHTER_STAT_PROFILES, FighterRecordMap } from '../engine/records';
import { FighterId, GameMode } from '../engine/types';
import {
  advanceSecretArchiveLogoClicks,
  buildStoryTitleCardSummary,
  isSecretArchiveShortcutEvent,
  loadStoryProgress,
} from '../exploration/story';
import { ColouritePortrait } from './ColouritePortrait';
import { FighterPortrait } from './FighterPortrait';
import {
  formatTitleStoryBadge,
  getTitleFighterTheme,
} from './titleScreenHelpers';

interface TitleScreenProps {
  selectedHero: FighterId;
  records: FighterRecordMap;
  muted?: boolean;
  onToggleMute?: () => void;
  onSelectHero: (id: FighterId) => void;
  onEnterMode: (mode: GameMode) => void;
  onEnterSpectrumLeak: () => void;
  onEnterEnsembleStory: () => void;
  onEnterLegacySoloRoute: (heroId: FighterId) => void;
  onEnterExploration: () => void;
}

const CAST_STAGE_LINEUP: {
  id: FighterId;
  emotion: 'neutral' | 'angry' | 'nervous' | 'excited' | 'smug';
  delay: string;
  flip?: boolean;
  depthShift: string;
}[] = [
  { id: 'green', emotion: 'angry', delay: '0s', depthShift: 'translate-y-0' },
  { id: 'blue', emotion: 'nervous', delay: '0.45s', depthShift: '-translate-y-2' },
  { id: 'black', emotion: 'smug', delay: '0.18s', depthShift: 'translate-y-1' },
  { id: 'white', emotion: 'neutral', delay: '0.62s', flip: true, depthShift: '-translate-y-2' },
  { id: 'orange', emotion: 'excited', delay: '0.32s', flip: true, depthShift: 'translate-y-2' },
  { id: 'red', emotion: 'smug', delay: '0.78s', flip: true, depthShift: 'translate-y-1' },
];

const SLIM_MODE_ITEMS: {
  id: 'free_roam' | GameMode;
  label: string;
  cue: string;
  accent: string;
  iconBg: string;
  iconColor: string;
  icon: 'compass' | 'swords' | 'trophy' | 'flame' | 'flask';
  testId?: string;
  isStart?: boolean;
}[] = [
  {
    id: 'free_roam',
    label: 'FREE ROAM',
    cue: 'OPEN WORLD',
    accent: '#16A34A',
    iconBg: '#DCFCE7',
    iconColor: '#15803D',
    icon: 'compass',
    testId: 'enter-exploration-btn',
  },
  {
    id: 'vs_ai',
    label: 'VERSUS',
    cue: '1P / 2P',
    accent: '#FF0000',
    iconBg: '#FEE2E2',
    iconColor: '#DC2626',
    icon: 'swords',
    isStart: true,
  },
  {
    id: 'arcade',
    label: 'ARCADE',
    cue: '5 STAGES',
    accent: '#0000FF',
    iconBg: '#DBEAFE',
    iconColor: '#1D4ED8',
    icon: 'trophy',
  },
  {
    id: 'boss_rush',
    label: 'BOSS RUSH',
    cue: '4 BOSSES',
    accent: '#DC2626',
    iconBg: '#FEE2E2',
    iconColor: '#B91C1C',
    icon: 'flame',
  },
  {
    id: 'training',
    label: 'TRAINING LAB',
    cue: 'PRACTICE',
    accent: '#F97316',
    iconBg: '#FFEDD5',
    iconColor: '#C2410C',
    icon: 'flask',
  },
];

function renderModeIcon(
  icon: 'compass' | 'swords' | 'trophy' | 'flame' | 'flask',
  color: string
) {
  const cls = 'h-4 w-4 shrink-0';
  switch (icon) {
    case 'compass':
      return <Compass className={cls} style={{ color }} />;
    case 'swords':
      return <Swords className={cls} style={{ color }} />;
    case 'trophy':
      return <Trophy className={cls} style={{ color }} />;
    case 'flame':
      return <Flame className={cls} style={{ color }} />;
    case 'flask':
      return <FlaskConical className={cls} style={{ color }} />;
  }
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedHero,
  records,
  muted = false,
  onToggleMute,
  onSelectHero,
  onEnterMode,
  onEnterSpectrumLeak,
  onEnterEnsembleStory,
  onEnterLegacySoloRoute,
  onEnterExploration,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'controls' | 'cast'>('cast');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [logoClickCount, setLogoClickCount] = useState(0);

  const storySummary = buildStoryTitleCardSummary(loadStoryProgress());
  const storyBadge = formatTitleStoryBadge(storySummary);
  const spotlight = FIGHTERS[selectedHero];
  const spotlightTheme = getTitleFighterTheme(selectedHero);
  const spotlightRecord = records[selectedHero];

  // Shift+A secret shortcut & Escape to dismiss Secret Classics Archive / drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSecretArchiveShortcutEvent(e)) {
        e.preventDefault();
        setDrawerOpen(false);
        setArchiveOpen((prev) => !prev);
        return;
      }
      if (e.code === 'Escape') {
        if (archiveOpen) {
          e.preventDefault();
          setArchiveOpen(false);
        } else if (drawerOpen) {
          e.preventDefault();
          setDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [archiveOpen, drawerOpen]);

  const handleLogoRingClick = () => {
    const next = advanceSecretArchiveLogoClicks(logoClickCount);
    setLogoClickCount(next.nextCount);
    if (next.shouldOpenArchive) {
      setDrawerOpen(false);
      setArchiveOpen(true);
    }
  };

  return (
    <div
      data-testid="title-screen"
      data-spotlight-hero={selectedHero}
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden text-[#14151C] transition-colors duration-300"
      style={{ backgroundColor: spotlightTheme.paperTintHex }}
    >
      {/* Layer 1: Subtle Comic Paper Halftone on Left Canvas */}
      <div
        aria-hidden="true"
        className="comic-halftone-light pointer-events-none fixed inset-0"
      />

      {/* Layer 2: Dynamic Fighter-Tinted Diagonal Comic Accent Slash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-colors duration-300"
        style={{
          backgroundColor: spotlightTheme.accentHex,
          clipPath: 'polygon(45.5% 0%, 100% 0%, 100% 100%, 34.5% 100%)',
        }}
      />

      {/* Layer 3: Mid-Tone Comic Action Stage Canvas (razor-sharp contrast for BOTH pure Black & lineless White!) */}
      <div
        aria-hidden="true"
        className="comic-halftone-light pointer-events-none fixed inset-0 transition-colors duration-300"
        style={{
          backgroundColor: spotlightTheme.stageDeckHex,
          clipPath: 'polygon(47.3% 0%, 100% 0%, 100% 100%, 36.3% 100%)',
        }}
      />

      {/* Layer 4: Bold Dark Comic Header Wedge (frames top-right controls cleanly) */}
      <div
        aria-hidden="true"
        className="comic-halftone-dark pointer-events-none fixed inset-0 bg-[#14151C]"
        style={{
          clipPath: 'polygon(47.3% 0%, 100% 0%, 100% 15.5%, 45.2% 20.5%)',
        }}
      />

      {/* Layer 5: Grounded Perspective Stage Floor Band Under the 6 Colourites */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundColor: '#14151C',
          opacity: 0.11,
          clipPath: 'polygon(37.5% 76%, 100% 66%, 100% 84%, 36.3% 84%)',
        }}
      />

      {/* Layer 6: Crisp Dark Bottom Ribbon Framing the Fighter Switcher & Tagline */}
      <div
        aria-hidden="true"
        className="comic-halftone-dark pointer-events-none fixed inset-x-0 bottom-0 h-[126px] bg-[#14151C]"
        style={{
          clipPath: 'polygon(37.8% 0%, 100% 0%, 100% 100%, 35.8% 100%)',
        }}
      />

      {/* Layer 7: Lineless Flat Comic Paint Splashes (Subtle Accent Energy) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <svg
          width="110"
          height="110"
          viewBox="0 0 64 64"
          className="animate-ink-float absolute -top-5 left-[40%]"
          style={{ opacity: 0.24 }}
        >
          <path
            d="M32 6 C40 6, 44 15, 52 17 C59 19, 60 28, 53 33 C47 38, 55 48, 46 53 C39 57, 34 49, 27 54 C19 59, 10 52, 13 43 C15 36, 6 33, 8 24 C10 15, 22 18, 25 11 C27 7, 29 6, 32 6 Z"
            fill={spotlightTheme.accentHex}
          />
          <circle cx="56" cy="11" r="4" fill={spotlightTheme.accentHex} />
        </svg>
        <svg
          width="92"
          height="92"
          viewBox="0 0 64 64"
          className="animate-ink-float absolute top-[18%] right-6"
          style={{ animationDelay: '0.9s', opacity: 0.34 }}
        >
          <path
            d="M32 6 C40 6, 44 15, 52 17 C59 19, 60 28, 53 33 C47 38, 55 48, 46 53 C39 57, 34 49, 27 54 C19 59, 10 52, 13 43 C15 36, 6 33, 8 24 C10 15, 22 18, 25 11 C27 7, 29 6, 32 6 Z"
            fill={spotlightTheme.accentHex}
          />
          <circle cx="10" cy="54" r="3.5" fill={spotlightTheme.accentHex} />
        </svg>
        <svg
          width="74"
          height="74"
          viewBox="0 0 64 64"
          className="animate-ink-float absolute bottom-8 left-[3%]"
          style={{ animationDelay: '1.6s', opacity: 0.14 }}
        >
          <path
            d="M32 6 C40 6, 44 15, 52 17 C59 19, 60 28, 53 33 C47 38, 55 48, 46 53 C39 57, 34 49, 27 54 C19 59, 10 52, 13 43 C15 36, 6 33, 8 24 C10 15, 22 18, 25 11 C27 7, 29 6, 32 6 Z"
            fill={spotlightTheme.accentHex}
          />
        </svg>
      </div>

      {/* Top-Right Tucked Corner Controls: How to Play & Cast + Audio Mute */}
      <div className="absolute top-4 right-5 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F5] px-3.5 py-2 text-xs font-extrabold tracking-wide text-[#14151C] shadow-[4px_4px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] cursor-pointer whitespace-nowrap"
        >
          <HelpCircle className="h-4 w-4 text-[#D97706]" />
          HOW TO PLAY &amp; CAST
        </button>

        {onToggleMute && (
          <button
            type="button"
            data-testid="title-mute-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            title={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg shadow-[4px_4px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] cursor-pointer ${
              muted
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#FAF9F5] text-[#14151C]'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Main Comic Fighting-Game Split Stage */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1280px] flex-1 items-center gap-6 px-7 pt-5 pb-4 lg:gap-8">
        {/* LEFT COLUMN: Bigger, Bolder Logo + Hero Story CTA + Slim Comic Mode Stack */}
        <div className="flex w-full max-w-[420px] shrink-0 flex-col items-center">
          {/* Bigger, Bolder COLOURS: INK DUEL Comic Emblem (centered cleanly over left column) */}
          <div className="relative flex w-full justify-center">
            <svg
              width="420"
              height="122"
              viewBox="0 0 440 124"
              fill="none"
              aria-label="COLOURS: INK DUEL"
              className="w-full max-w-[416px] overflow-visible"
            >
              {/* Six canon COLOURS ink bars — chunky staggered arcade splash */}
              <g transform="skewX(-6)">
                <rect x="14" y="16" width="12" height="66" rx="3" fill="#000000" />
                <rect x="29" y="24" width="12" height="58" rx="3" fill="#0000FF" />
                <rect x="44" y="8" width="12" height="74" rx="3" fill="#32CD32" />
                <rect x="59" y="28" width="12" height="54" rx="3" fill="#FFA500" />
                <rect
                  x="74"
                  y="14"
                  width="12"
                  height="68"
                  rx="3"
                  fill="#FFFFFF"
                  stroke="#14151C"
                  strokeWidth="2.6"
                />
              </g>

              {/* Interactive Hollow Red Circle Emblem (click 3x for Secret Classics Archive) */}
              <g
                role="button"
                tabIndex={0}
                data-testid="secret-archive-logo-trigger"
                aria-label="Hollow red circle emblem"
                onClick={handleLogoRingClick}
                onKeyDown={(e) => {
                  if (e.code === 'Enter' || e.code === 'Space') {
                    e.preventDefault();
                    e.stopPropagation();
                    handleLogoRingClick();
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx="98" cy="48" r="18" fill="transparent" />
                <circle
                  cx="98"
                  cy="48"
                  r="11.5"
                  stroke="#FF0000"
                  strokeWidth={logoClickCount > 0 ? '6.5' : '5.5'}
                  fill="#FFFFFF"
                />
              </g>

              {/* Hard Comic Offset Shadow Wordmark */}
              <text
                x="124"
                y="69"
                fill={spotlightTheme.accentHex}
                fontFamily="'Bricolage Grotesque', sans-serif"
                fontWeight="800"
                fontSize="68"
                letterSpacing="-0.045em"
              >
                COLOURS
              </text>
              {/* Primary Bold Ink Wordmark */}
              <text
                x="120"
                y="65"
                fill="#14151C"
                fontFamily="'Bricolage Grotesque', sans-serif"
                fontWeight="800"
                fontSize="68"
                letterSpacing="-0.045em"
              >
                COLOURS
              </text>

              {/* Clean Tilted INK DUEL Ribbon Centered Under COLOURS (Zero 60FPS clutter) */}
              <g transform="translate(184, 78) rotate(-1.6)">
                <rect x="4" y="4" width="154" height="31" rx="6" fill={spotlightTheme.accentHex} />
                <rect x="0" y="0" width="154" height="31" rx="6" fill="#14151C" />
                <text
                  x="77"
                  y="21"
                  textAnchor="middle"
                  fill="#FAF9F5"
                  fontFamily="'Bricolage Grotesque', sans-serif"
                  fontWeight="800"
                  fontSize="16.5"
                  letterSpacing="0.22em"
                >
                  INK DUEL
                </text>
              </g>
            </svg>

            {logoClickCount > 0 && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute bottom-1 left-[76px] flex items-center gap-1 rounded bg-[#14151C] px-1.5 py-0.5 text-[9px] font-extrabold tracking-widest text-[#F8FAFC]"
              >
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-1.5 rounded-full ${
                      i < logoClickCount ? 'bg-[#FF0000]' : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Primary Hero CTA: STORY MODE (Zero Truncation, Clean Breathing Room) */}
          <div className="mt-5 w-full">
            <button
              type="button"
              data-testid="enter-spectrum-leak-btn"
              onClick={onEnterSpectrumLeak}
              className="group relative flex w-full items-center justify-between gap-4 rounded-xl bg-[#14151C] px-3.5 py-3 text-left text-[#FAF9F5] shadow-[7px_7px_0px_#8B5CF6] transition-transform duration-150 hover:translate-x-1 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5CF6] cursor-pointer"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                    storySummary.leadFighterId === 'white'
                      ? 'bg-[#CBD5E1]'
                      : 'bg-[#FAF9F5]'
                  }`}
                >
                  <ColouritePortrait
                    id={storySummary.leadFighterId}
                    size={38}
                    emotion="excited"
                  />
                </div>
                <div className="min-w-0 flex-1 pr-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#C4B5FD]">
                    <Clapperboard className="h-3 w-3 shrink-0 text-[#A78BFA]" />
                    <span className="whitespace-nowrap">STORY MODE</span>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="story-mode-status"
                      className="font-mono-num whitespace-nowrap text-[#FACC15]"
                    >
                      {storyBadge.statusLabel}
                    </span>
                  </div>
                  <div className="font-display mt-0.5 text-[18px] font-extrabold leading-tight tracking-tight text-[#FFFFFF] whitespace-nowrap">
                    THE SPECTRUM LEAK
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#CBD5E1] whitespace-nowrap">
                    {storyBadge.subLabel}
                  </div>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FACC15] px-2.5 py-2 text-[11px] font-extrabold tracking-wide text-[#14151C] transition-colors group-hover:bg-[#FDE047] whitespace-nowrap">
                <Play className="h-3 w-3 fill-current" />
                {storyBadge.actionLabel}
              </span>
            </button>
          </div>

          {/* Sleek, Slim High-Contrast Comic Mode Buttons */}
          <nav
            aria-label="Game Modes"
            className="mt-3.5 flex w-full flex-col gap-2"
          >
            {SLIM_MODE_ITEMS.map((item) => {
              const handleClick = () => {
                if (item.id === 'free_roam') {
                  onEnterExploration();
                } else {
                  onEnterMode(item.id);
                }
              };
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  data-start={item.isStart ? 'true' : undefined}
                  onClick={handleClick}
                  className="group flex h-[46px] w-full items-center justify-between rounded-lg bg-[#14151C] px-3.5 text-left text-[#FAF9F5] transition-transform duration-150 hover:translate-x-2 active:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14151C] cursor-pointer"
                  style={{
                    boxShadow: `5px 5px 0px ${item.accent}`,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: item.iconBg }}
                    >
                      {renderModeIcon(item.icon, item.iconColor)}
                    </span>
                    <span className="font-display text-[17px] font-extrabold tracking-tight text-white whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#94A3B8] transition-colors group-hover:text-white whitespace-nowrap">
                      {item.cue}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      style={{ color: item.accent }}
                    />
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Minimal Bottom Start Hint (Quiet, Clean, Zero Clutter) */}
          <div className="mt-4 flex w-full items-center justify-start gap-2 pl-1 text-[11px] font-extrabold tracking-[0.16em] text-[#475569]">
            <span>ENTER / CLICK TO START</span>
          </div>
        </div>

        {/* RIGHT ZONE: Open Live 6-Fighter Comic Hero Showcase (Zero Box Clutter!) */}
        <div className="relative flex h-full flex-1 flex-col justify-end pt-16 pb-2 pl-4">
          {/* Open Roster Stage with Big, Lively Colourites Dominating the Stage */}
          <div className="relative flex flex-1 items-center justify-center pt-6 pb-8">
            {/* Dynamic Flat Comic Starburst Splash Across the Open Arena */}
            <svg
              key={selectedHero}
              viewBox="0 0 420 420"
              aria-hidden="true"
              className="animate-comic-burst-pop pointer-events-none absolute top-1/2 left-1/2 h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2"
            >
              <polygon
                points="210,10 248,96 334,42 312,134 410,140 340,208 402,288 308,284 318,382 240,320 210,410 178,320 98,382 112,284 18,288 80,208 10,140 108,134 86,42 172,96"
                fill={spotlightTheme.accentHex}
                fillOpacity="0.24"
              />
              <polygon
                points="210,54 240,124 308,84 288,158 366,168 310,220 356,280 284,272 288,346 228,298 210,368 190,298 132,346 136,272 64,280 110,220 54,168 132,158 112,84 180,124"
                fill={spotlightTheme.burstHex}
                fillOpacity="0.34"
              />
            </svg>

            {/* The 6 Colourites — Big, Energetic, Clear of Diagonal Seam */}
            <div
              data-testid="title-character-stage"
              className="relative z-10 flex w-full items-end justify-between pl-4 pr-1"
            >
              {CAST_STAGE_LINEUP.map((actor) => {
                const isPicked = selectedHero === actor.id;
                const fCfg = FIGHTERS[actor.id];
                const actorTheme = getTitleFighterTheme(actor.id);
                return (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => onSelectHero(actor.id)}
                    aria-label={`Spotlight ${fCfg.name}`}
                    aria-pressed={isPicked}
                    className={`group relative flex flex-1 flex-col items-center justify-end pb-1 transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14151C] cursor-pointer ${
                      isPicked
                        ? 'z-20 -translate-y-4 scale-[1.24]'
                        : `${actor.depthShift} z-10 opacity-95 hover:z-20 hover:-translate-y-2 hover:scale-110 hover:opacity-100`
                    }`}
                  >
                    {/* Crisp Jagged Comic Action Burst Directly Behind Selected Fighter */}
                    {isPicked && (
                      <svg
                        viewBox="0 0 140 140"
                        aria-hidden="true"
                        className="animate-comic-burst-pop pointer-events-none absolute top-[12%] h-[126px] w-[126px]"
                      >
                        <polygon
                          points="70,4 86,34 118,18 106,52 136,64 108,84 126,114 92,106 88,136 68,112 46,134 46,104 14,110 34,82 6,62 38,50 24,18 56,34"
                          fill={actor.id === 'white' ? '#0284C7' : '#FFFFFF'}
                          fillOpacity={actor.id === 'white' ? '0.88' : '0.94'}
                        />
                      </svg>
                    )}

                    {/* Character Full-Body Animated Figure */}
                    <div
                      className={
                        isPicked ? 'animate-fighter-hero-bounce' : 'animate-fighter-bob'
                      }
                      style={{ animationDelay: isPicked ? '0s' : actor.delay }}
                    >
                      <FighterPortrait
                        id={actor.id}
                        size={118}
                        variant="full"
                        emotion={actor.emotion}
                        className={actor.flip ? '-scale-x-100' : ''}
                      />
                    </div>

                    {/* Grounded Ink Accent Bar Underneath Selected Fighter */}
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-2 rounded-full transition-all duration-200"
                      style={{
                        width: isPicked ? '58px' : '0px',
                        backgroundColor: actorTheme.accentHex,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sleek Compact Fighter Switcher Strip & Punchy Tagline Bar */}
          <div className="relative z-20 flex flex-col gap-2.5 pt-2 pb-1 text-[#FAF9F5]">
            {/* Row 1: Compact 6-Fighter Swatch Switcher (Equal High Contrast for All 6) */}
            <div
              role="group"
              aria-label="Preview fighter"
              className="flex items-center justify-between gap-1.5"
            >
              {CAST_STAGE_LINEUP.map((actor) => {
                const isPicked = selectedHero === actor.id;
                const fCfg = FIGHTERS[actor.id];
                const chipTheme = getTitleFighterTheme(actor.id);
                const swatchColor =
                  fCfg.id === 'blue'
                    ? '#3B82F6'
                    : fCfg.id === 'black'
                    ? '#09090B'
                    : fCfg.bodyColor;
                return (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => onSelectHero(actor.id)}
                    aria-pressed={isPicked}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-extrabold tracking-wide transition-transform duration-150 cursor-pointer whitespace-nowrap ${
                      isPicked
                        ? '-translate-y-0.5'
                        : 'bg-[#262A3B] text-[#F8FAFC] ring-1 ring-white/20 hover:bg-[#343A50] hover:text-white'
                    }`}
                    style={
                      isPicked
                        ? {
                            backgroundColor: chipTheme.accentHex,
                            color: chipTheme.onAccentHex,
                            boxShadow: '3px 3px 0px #000000',
                          }
                        : undefined
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: swatchColor,
                        boxShadow:
                          fCfg.id === 'black'
                            ? '0 0 0 1.75px #FFFFFF'
                            : fCfg.id === 'blue'
                            ? '0 0 0 1.5px #BFDBFE'
                            : fCfg.id === 'white'
                            ? '0 0 0 1.5px #14151C'
                            : '0 0 0 1px rgba(255,255,255,0.45)',
                      }}
                    />
                    <span>{fCfg.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Row 2: Punchy Single-Line Tagline + Direct Fight CTA */}
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 truncate">
                  <span
                    className="font-display text-2xl font-extrabold tracking-tight whitespace-nowrap"
                    style={{
                      color:
                        selectedHero === 'white'
                          ? '#FFFFFF'
                          : selectedHero === 'black'
                          ? '#FDA4AF'
                          : spotlightTheme.burstHex,
                    }}
                  >
                    {spotlight.name}
                  </span>
                  <span aria-hidden="true" className="text-[#64748B] font-extrabold">
                    —
                  </span>
                  <span
                    data-testid="spotlight-tagline"
                    className="truncate text-sm font-bold text-[#F1F5F9]"
                  >
                    {spotlightTheme.tagline}
                  </span>
                </div>
                {spotlightRecord.wins > 0 && (
                  <div className="font-mono-num mt-0.5 text-[11px] font-bold text-[#94A3B8]">
                    {spotlightRecord.wins} Wins
                    {spotlightRecord.bossRushCleared ? ' · Boss Clear' : ''}
                  </div>
                )}
              </div>

              <button
                type="button"
                data-testid="fight-as-spotlight-btn"
                onClick={() => onEnterMode('vs_ai')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-[4px_4px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: spotlightTheme.accentHex,
                  color: spotlightTheme.onAccentHex,
                }}
              >
                Fight as {spotlight.name} →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Over HOW TO PLAY & CAST Drawer */}
      {drawerOpen && (
        <div
          data-testid="how-to-play-drawer"
          className="fixed inset-0 z-40 flex justify-end bg-[#14151C]/70"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-lg flex-col border-l-4 border-[#14151C] bg-[#F8FAFC] p-6 text-[#14151C] shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#14151C]/15 pb-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  How to Play &amp; Cast
                </h2>
                <p className="text-xs font-semibold text-[#475569]">
                  COLOURS: Ink Duel Combat Guide &amp; Fighter Records
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#14151C] text-[#F8FAFC] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-2 rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] p-1">
              <button
                type="button"
                onClick={() => setDrawerTab('cast')}
                className={`flex-1 rounded-md py-1.5 text-xs font-extrabold cursor-pointer ${
                  drawerTab === 'cast'
                    ? 'bg-[#14151C] text-[#F8FAFC]'
                    : 'text-[#334155] hover:text-[#14151C]'
                }`}
              >
                The 6 Fighters
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('controls')}
                className={`flex-1 rounded-md py-1.5 text-xs font-extrabold cursor-pointer ${
                  drawerTab === 'controls'
                    ? 'bg-[#14151C] text-[#F8FAFC]'
                    : 'text-[#334155] hover:text-[#14151C]'
                }`}
              >
                Controls &amp; Systems
              </button>
            </div>

            <div className="flex-1">
              {drawerTab === 'cast' ? (
                <div className="mt-4 space-y-2.5">
                  {FIGHTER_LIST.map((f) => {
                    const stats = FIGHTER_STAT_PROFILES[f.id];
                    const rec = records[f.id];
                    return (
                      <div
                        key={f.id}
                        className="flex items-center gap-3 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3"
                      >
                        <div
                          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] ${
                            f.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                          }`}
                        >
                          <FighterPortrait id={f.id} size={46} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-base font-extrabold text-[#14151C]">
                              {f.name}
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-[#475569]">
                              {rec.wins}W · {f.maxHp} HP
                            </span>
                          </div>
                          <p className="truncate text-xs font-semibold text-[#475569]">
                            {f.title}
                          </p>
                          <div className="mt-1.5 flex items-center gap-3 text-[10px] font-extrabold text-[#334155]">
                            <span>SPD {stats.speed}/5</span>
                            <span>PWR {stats.power}/5</span>
                            <span>TRK {stats.trickery}/5</span>
                            {rec.storyCleared && <span className="text-[#16A34A]">CLASSIC ★</span>}
                            {rec.bossRushCleared && <span className="text-[#DC2626]">BOSS ★</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#334155]">
                  <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4">
                    <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                      Core P1 Controls
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      <li><strong className="text-[#14151C]">A / D</strong> Move · <strong className="text-[#14151C]">W / Space</strong> Jump &amp; Double-Jump · <strong className="text-[#14151C]">S</strong> Crouch / Fast-Fall</li>
                      <li><strong className="text-[#14151C]">J</strong> Light / 4-Hit Auto-Combo / Throw Stage Prop (Air Down+J = Pogo Bounce!)</li>
                      <li><strong className="text-[#14151C]">K</strong> Heavy · <strong className="text-[#14151C]">L</strong> Special (25 Soul) · <strong className="text-[#14151C]">I</strong> EX Overdrive (50 Soul)</li>
                      <li><strong className="text-[#14151C]">Shift</strong> Ground / Air Dash · <strong className="text-[#14151C]">U</strong> Block / Perfect Parry (Parry props back!)</li>
                      <li><strong className="text-[#14151C]">O</strong> Hold Colour-Rush Slow-Mo · <strong className="text-[#14151C]">B</strong> Emergency Ink Burst · <strong className="text-[#14151C]">T</strong> Taunt</li>
                      <li><strong className="text-[#14151C]">E</strong> Call Tag Assist · <strong className="text-[#14151C]">Q</strong> Quick-Tag Swap (2v2 Tag Mode) · <strong className="text-[#14151C]">M</strong> Mute Audio</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4">
                    <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                      Story Mode &amp; Free Roam
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      <li><strong className="text-[#14151C]">E</strong> Talk / Enter Doors / Trigger Waypoints · <strong className="text-[#14151C]">C</strong> Switch Character · <strong className="text-[#14151C]">J</strong> Mission Journal</li>
                      <li><strong className="text-[#14151C]">Parry Tennis:</strong> Throw dropped chairs, textbooks, bricks, or apples with <strong>J</strong>, then tap <strong>U</strong> to smack them back faster and harder!</li>
                      <li><strong className="text-[#14151C]">Colour-Rush Slow-Mo:</strong> Hold <strong>O</strong> to slow combat to 35% speed and react to heavy swings.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Subtle Discoverable Legacy Tapes Trigger */}
            <div className="mt-6 flex items-center justify-between border-t border-[#14151C]/15 pt-3">
              <span className="text-[11px] font-semibold text-[#64748B]">
                Archived arcade-era story tapes
              </span>
              <button
                type="button"
                data-testid="secret-archive-drawer-btn"
                onClick={() => {
                  setDrawerOpen(false);
                  setArchiveOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#14151C]/40 bg-[#14151C]/5 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-[#334155] hover:border-[#14151C] hover:bg-[#14151C] hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <Film className="h-3.5 w-3.5" />
                Vault · Legacy Tapes
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Secret Classics Archive (VHS / Unreleased Tapes Modal) */}
      {archiveOpen && (
        <div
          data-testid="secret-archive-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A10]/85 p-4"
          onClick={() => setArchiveOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#FACC15] bg-[#14151C] text-[#F8FAFC] shadow-[8px_8px_0px_#FF0000]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* VHS Tape Vault Header */}
            <div className="flex items-center justify-between border-b border-white/12 bg-[#0F1016] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#FACC15] bg-[#1E202B] text-[#FACC15]">
                  <Disc3 className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#FACC15]">
                    VAULT · UNRELEASED VHS TAPES
                  </div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                    Secret Classics Archive
                  </h2>
                </div>
              </div>
              <button
                type="button"
                data-testid="close-secret-archive-btn"
                onClick={() => setArchiveOpen(false)}
                aria-label="Close Secret Classics Archive"
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-5">
              {/* Featured All-Cast Ensemble Tape */}
              <div className="rounded-xl border-2 border-[#F97316] bg-[#1E202B] p-4 shadow-[4px_4px_0px_#F97316]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#F97316] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#14151C]">
                        TAPE 00 · ENSEMBLE CLASSIC
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-[#94A3B8]">
                        {ENSEMBLE_STORY_OVERVIEW.stageCount} STAGES · ALL 6 FIGHTERS
                      </span>
                    </div>
                    <h3 className="font-display mt-1.5 text-xl font-extrabold text-white">
                      {ENSEMBLE_STORY_OVERVIEW.routeTitle}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-[#CBD5E1]">
                      {ENSEMBLE_STORY_OVERVIEW.routeTagline}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="archive-ensemble-btn"
                    onClick={() => {
                      setArchiveOpen(false);
                      onEnterEnsembleStory();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FACC15] px-4 py-2.5 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#000000] hover:bg-[#FDE047] cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Play Ensemble Tape
                  </button>
                </div>
              </div>

              {/* 6 Legacy Solo Route Tapes */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
                    Legacy Solo Story Routes (6 Tapes)
                  </h3>
                  <span className="font-mono-num text-[11px] font-bold text-[#64748B]">
                    Shift+A anytime on Title
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FIGHTER_LIST.map((f, idx) => {
                    const route = STORY_ROUTE_OVERVIEWS[f.id];
                    const rec = records[f.id];
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`archive-solo-${f.id}-btn`}
                        onClick={() => {
                          setArchiveOpen(false);
                          onEnterLegacySoloRoute(f.id);
                        }}
                        className="group flex items-center gap-3 rounded-xl border-2 border-white/15 bg-[#1B1D27] p-3 text-left transition-all hover:border-[#FACC15] hover:bg-[#232634] cursor-pointer"
                      >
                        <div
                          className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] ${
                            f.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F8FAFC]'
                          }`}
                        >
                          <FighterPortrait id={f.id} size={44} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                              TAPE 0{idx + 1} · {f.name}
                            </span>
                            {rec.storyCleared && (
                              <span className="text-[10px] font-extrabold text-[#4ADE80]">
                                CLEARED ★
                              </span>
                            )}
                          </div>
                          <div className="font-display truncate text-sm font-extrabold text-white group-hover:text-[#FACC15]">
                            {route.routeTitle}
                          </div>
                          <div className="truncate text-[11px] font-medium text-[#CBD5E1]">
                            {route.routeTagline}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
