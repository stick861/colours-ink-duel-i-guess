import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Dices,
  HelpCircle,
  Sparkles,
  Star,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { createArcadeLadder } from '../engine/arcade';
import {
  ENSEMBLE_STORY_OVERVIEW,
  STORY_ROUTE_OVERVIEWS,
  createBossRushStages,
  createEnsembleStoryStages,
  createStoryStages,
  loadCampaignProgress,
} from '../engine/campaign';
import { FIGHTERS, FIGHTER_LIST } from '../engine/fighters';
import {
  FIGHTER_STAT_PROFILES,
  FighterRecordMap,
  MATCH_MODIFIER_OPTIONS,
} from '../engine/records';
import {
  ASSIST_MOVES,
  getTeamSynergy,
  isTagModeAllowedForGameMode,
  resolveDistinctPartner,
} from '../engine/tagTeam';
import {
  ALL_ARENA_THEMES,
  ARENA_ENVIRONMENT_META,
  ARENA_TIME_OPTIONS,
  ARENA_WEATHER_OPTIONS,
  isIndoorArena,
} from '../engine/arenaAtmosphere';
import {
  AiDifficulty,
  ArenaTheme,
  ArenaTimePreference,
  ArenaWeatherPreference,
  FighterId,
  GameMode,
  ImpactFrameFrequency,
  MatchModifier,
  StageType,
} from '../engine/types';
import { FighterPortrait } from './FighterPortrait';
import {
  getFighterCompactMoves,
  getTitleFighterTheme,
} from './titleScreenHelpers';

export const ARENA_OPTIONS: {
  id: ArenaTheme;
  label: string;
  shortLabel: string;
  isIndoor: boolean;
  swatchTop: string;
  swatchBottom: string;
}[] = ALL_ARENA_THEMES.map((id) => {
  const meta = ARENA_ENVIRONMENT_META[id];
  return {
    id,
    label: meta.label,
    shortLabel: meta.shortLabel,
    isIndoor: meta.isIndoor,
    swatchTop: meta.swatchTop,
    swatchBottom: meta.swatchBottom,
  };
});

export const IMPACT_FREQUENCY_OPTIONS: {
  id: ImpactFrameFrequency;
  shortLabel: string;
  label: string;
}[] = [
  { id: 'off', shortLabel: 'Off', label: 'Off' },
  { id: 'rare', shortLabel: 'Rare', label: 'Rare (KOs & EX)' },
  { id: 'crazy', shortLabel: 'Crazy Hits', label: 'Crazy Hits Only (Default)' },
  { id: 'often', shortLabel: 'Often', label: 'Often' },
  { id: 'always', shortLabel: 'Always', label: 'Always' },
];

function getFighterSelectAccent(id: FighterId): string {
  return getTitleFighterTheme(id).accentHex;
}

const ComicStatBars: React.FC<{ id: FighterId; accent: string }> = ({ id, accent }) => {
  const stats = FIGHTER_STAT_PROFILES[id];
  const rows: { label: string; value: number }[] = [
    { label: 'SPD', value: stats.speed },
    { label: 'PWR', value: stats.power },
    { label: 'TRK', value: stats.trickery },
  ];

  return (
    <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border-2 border-[#14151C] bg-[#14151C] px-2.5 py-2 text-[#FAF9F5]">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px] font-extrabold tracking-wider text-[#CBD5E1]">
            <span>{row.label}</span>
            <span className="font-mono-num text-white">{row.value}/5</span>
          </div>
          <div className="flex gap-0.5" aria-label={`${row.label} ${row.value} out of 5`}>
            {[1, 2, 3, 4, 5].map((pip) => (
              <span
                key={pip}
                className="h-2 flex-1 rounded-xs"
                style={{
                  backgroundColor: pip <= row.value ? accent : 'rgba(255,255,255,0.16)',
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

interface TitleSelectScreenProps {
  p1: FighterId;
  p2: FighterId;
  p1Partner: FighterId;
  p2Partner: FighterId;
  tagTeamEnabled: boolean;
  mode: GameMode;
  storyKind: 'solo' | 'ensemble';
  aiDifficulty: AiDifficulty;
  stageType: StageType;
  arenaTheme: ArenaTheme;
  arenaTimePreference?: ArenaTimePreference;
  arenaWeatherPreference?: ArenaWeatherPreference;
  impactFrameFrequency: ImpactFrameFrequency;
  matchModifier: MatchModifier;
  records: FighterRecordMap;
  onSelectP1: (id: FighterId) => void;
  onSelectP2: (id: FighterId) => void;
  onSelectP1Partner: (id: FighterId) => void;
  onSelectP2Partner: (id: FighterId) => void;
  onToggleTagTeam: (enabled: boolean) => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectStoryKind: (kind: 'solo' | 'ensemble') => void;
  onSelectAiDifficulty: (diff: AiDifficulty) => void;
  onSelectStage: (stage: StageType) => void;
  onSelectArenaTheme: (theme: ArenaTheme) => void;
  onSelectArenaTime?: (time: ArenaTimePreference) => void;
  onSelectArenaWeather?: (weather: ArenaWeatherPreference) => void;
  onSelectImpactFrequency: (freq: ImpactFrameFrequency) => void;
  onSelectMatchModifier: (mod: MatchModifier) => void;
  onRandomizeMatchup: () => void;
  onBackToTitle: () => void;
  onStartMatch: () => void;
}

export const TitleSelectScreen: React.FC<TitleSelectScreenProps> = ({
  p1,
  p2,
  p1Partner,
  p2Partner,
  tagTeamEnabled,
  mode,
  storyKind,
  aiDifficulty,
  stageType,
  arenaTheme,
  arenaTimePreference = 'auto',
  arenaWeatherPreference = 'auto',
  impactFrameFrequency,
  matchModifier,
  records,
  onSelectP1,
  onSelectP2,
  onSelectP1Partner,
  onSelectP2Partner,
  onToggleTagTeam,
  onSelectMode,
  onSelectStoryKind,
  onSelectAiDifficulty,
  onSelectStage,
  onSelectArenaTheme,
  onSelectArenaTime,
  onSelectArenaWeather,
  onSelectImpactFrequency,
  onSelectMatchModifier,
  onRandomizeMatchup,
  onBackToTitle,
  onStartMatch,
}) => {
  const [controlsOpen, setControlsOpen] = useState(false);
  const selectedArenaIndoor = isIndoorArena(arenaTheme);

  const f1 = FIGHTERS[p1];
  const f2 = FIGHTERS[p2];
  const theme1 = getTitleFighterTheme(p1);
  const theme2 = getTitleFighterTheme(p2);
  const accent1 = theme1.accentHex;
  const accent2 = theme2.accentHex;
  const rec1 = records[p1];
  const rec2 = records[p2];
  const moves1 = getFighterCompactMoves(p1);
  const moves2 = getFighterCompactMoves(p2);

  const isEnsembleStory = mode === 'story' && storyKind === 'ensemble';
  const arcadePreview = mode === 'arcade' ? createArcadeLadder(p1) : [];
  const storyPreview =
    mode === 'story'
      ? isEnsembleStory
        ? createEnsembleStoryStages()
        : createStoryStages(p1)
      : [];
  const storyOverview = isEnsembleStory
    ? ENSEMBLE_STORY_OVERVIEW
    : STORY_ROUTE_OVERVIEWS[p1];
  const bossRushPreview = mode === 'boss_rush' ? createBossRushStages(p1) : [];
  const campaignProgress =
    mode === 'story' || mode === 'boss_rush' ? loadCampaignProgress() : null;
  const showModifierBar = mode === 'vs_ai' || mode === 'local_2p' || mode === 'training';
  const canUseTagTeam = isTagModeAllowedForGameMode(mode);
  const activeTagMode = canUseTagTeam && tagTeamEnabled;
  const safeP1Partner = resolveDistinctPartner(p1, p1Partner);
  const safeP2Partner = resolveDistinctPartner(p2, p2Partner);
  const p1Synergy = getTeamSynergy(p1, safeP1Partner);
  const p2Synergy = getTeamSynergy(p2, safeP2Partner);
  const p1Assist = ASSIST_MOVES[safeP1Partner];
  const p2Assist = ASSIST_MOVES[safeP2Partner];

  useEffect(() => {
    if (!controlsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setControlsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [controlsOpen]);

  const rightPanelAccent =
    mode === 'story'
      ? isEnsembleStory
        ? '#F97316'
        : accent1
      : mode === 'boss_rush'
      ? '#DC2626'
      : mode === 'arcade'
      ? '#1D4ED8'
      : accent2;

  const startLabel =
    mode === 'training'
      ? 'ENTER LAB'
      : mode === 'arcade'
      ? 'START ARCADE'
      : mode === 'story'
      ? isEnsembleStory
        ? 'START ALL-CAST'
        : 'START STORY'
      : mode === 'boss_rush'
      ? 'START BOSS RUSH'
      : 'FIGHT!';

  const formatSummary =
    mode === 'arcade'
      ? '5-Stage Gauntlet · Best of 3'
      : mode === 'story'
      ? isEnsembleStory
        ? '6 Stages · Switch Fighters'
        : `${storyPreview.length} Episodes · Animated Cutscenes`
      : mode === 'boss_rush'
      ? '4 Enraged Bosses · Phase 2 Surge'
      : mode === 'training'
      ? 'Sandbox Training · Hitbox Lab'
      : activeTagMode
      ? '2v2 Tag Duel · Best of 3'
      : 'Enter / Space · Best of 3';

  return (
    <div
      data-testid="select-screen"
      data-active-fighter={p1}
      data-active-mode={mode}
      className="fixed inset-0 z-20 flex min-h-dvh w-screen flex-col overflow-x-hidden overflow-y-auto text-[#14151C] transition-colors duration-300"
      style={{ backgroundColor: theme1.paperTintHex }}
    >
      {/* Full-Bleed Edge-to-Edge Comic-Ink Backdrop (Fills 100vw x 100dvh including 21:9 Ultrawide) */}
      <div
        aria-hidden="true"
        className="comic-halftone-light pointer-events-none fixed inset-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-colors duration-300"
        style={{
          backgroundColor: accent1,
          clipPath: 'polygon(51% 0%, 100% 0%, 100% 100%, 42% 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="comic-halftone-dark pointer-events-none fixed inset-0 bg-[#1B1E2A]"
        style={{
          clipPath: 'polygon(52.6% 0%, 100% 0%, 100% 100%, 43.6% 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-colors duration-300"
        style={{
          backgroundColor: rightPanelAccent,
          opacity: 0.2,
          clipPath: 'polygon(82% 0%, 100% 0%, 100% 100%, 74% 100%)',
        }}
      />

      {/* Decluttered Comic-Ink Top Bar */}
      <header
        className="relative z-20 shrink-0 bg-[#14151C] text-[#FAF9F5]"
        style={{ borderBottom: `3px solid ${accent1}` }}
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-[clamp(0.75rem,2vw,1.75rem)] py-2">
          {/* Zone 1: Title Return + Compact COLOURS Emblem */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToTitle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F5] px-2.5 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Title
            </button>

            <div className="flex items-center gap-2">
              <div className="flex items-end gap-0.5" aria-hidden="true">
                <span className="h-4 w-1 rounded-xs bg-[#000000] ring-1 ring-white/50" />
                <span className="h-3.5 w-1 rounded-xs bg-[#0000FF]" />
                <span className="h-5 w-1 rounded-xs bg-[#32CD32]" />
                <span className="h-3 w-1 rounded-xs bg-[#FFA500]" />
                <span className="h-4 w-1 rounded-xs bg-[#FFFFFF]" />
                <span className="h-3.5 w-1 rounded-xs bg-[#FF0000]" />
              </div>
              <span className="font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap">
                COLOURS
              </span>
            </div>
          </div>

          {/* Zone 2: Compact Mode Switcher */}
          <nav
            aria-label="Combat Mode"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#232635] p-1"
          >
            {(
              [
                ['vs_ai', '1P vs AI'],
                ['story', 'Story'],
                ['boss_rush', 'Boss Rush'],
                ['arcade', 'Arcade'],
                ['local_2p', 'Local 2P'],
                ['training', 'Lab'],
              ] as [GameMode, string][]
            ).map(([m, label]) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSelectMode(m)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? m === 'boss_rush'
                        ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#000000]'
                        : m === 'story'
                        ? 'bg-[#32CD32] text-[#14151C] shadow-[2px_2px_0px_#000000]'
                        : m === 'arcade'
                        ? 'bg-[#2563EB] text-white shadow-[2px_2px_0px_#000000]'
                        : 'bg-[#FAF9F5] text-[#14151C] shadow-[2px_2px_0px_#000000]'
                      : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Clean 1v1 / 2v2 Tag Toggle + Compact ? Controls Button */}
          <div className="flex items-center gap-2 shrink-0">
            {canUseTagTeam && (
              <div
                role="group"
                aria-label="Duel Format"
                className="flex items-center gap-0.5 rounded-lg bg-[#232635] p-1"
              >
                <button
                  type="button"
                  data-testid="tag-mode-solo-btn"
                  aria-pressed={!tagTeamEnabled}
                  onClick={() => onToggleTagTeam(false)}
                  className={`rounded-md px-2.5 py-1 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !tagTeamEnabled
                      ? 'bg-[#FAF9F5] text-[#14151C] shadow-[2px_2px_0px_#000000]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  1v1
                </button>
                <button
                  type="button"
                  data-testid="tag-mode-toggle-btn"
                  aria-pressed={tagTeamEnabled}
                  onClick={() => onToggleTagTeam(true)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tagTeamEnabled
                      ? 'bg-[#FACC15] text-[#14151C] shadow-[2px_2px_0px_#000000]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <Users className="h-3 w-3" aria-hidden="true" />
                  2v2 Tag
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="select-controls-btn"
              onClick={() => setControlsOpen(true)}
              aria-label="Controls guide"
              title="Controls & Keys"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAF9F5] text-[#14151C] shadow-[3px_3px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
            >
              <HelpCircle className="h-4 w-4 text-[#D97706]" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Dynamic Responsive Stage (3-col Widescreen >=1280px -> 2-col 4:3/Split -> 1-col Portrait) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-[clamp(0.75rem,2vw,1.75rem)] py-[clamp(0.5rem,1.2vh,1.1rem)]">
        <div className="grid w-full grid-cols-1 items-stretch gap-3.5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_206px_minmax(0,1fr)] xl:items-center xl:gap-4">
          {/* LEFT PANEL: Active P1 Fighter & Roster */}
          <section
            data-testid="p1-select-panel"
            className="order-1 flex min-w-0 flex-col overflow-hidden rounded-xl border-[3px] border-[#14151C] bg-[#FAF9F5] md:col-span-1 xl:order-1"
            style={{ boxShadow: `7px 7px 0px ${accent1}` }}
          >
            {/* Dark Ink Header Bar with Fighter Identity */}
            <div className="flex items-center justify-between gap-2 bg-[#14151C] px-3.5 py-2 text-[#FAF9F5]">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                  style={{
                    backgroundColor: accent1,
                    color: theme1.onAccentHex,
                  }}
                >
                  P1
                </span>
                <span className="truncate text-xs font-extrabold text-[#CBD5E1]">
                  {f1.archetype}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono-num text-[11px] font-extrabold text-[#FAF9F5] shrink-0">
                <span>{f1.maxHp} HP</span>
                <span aria-hidden="true" className="text-[#64748B]">·</span>
                <span className="text-[#FACC15]">{rec1.wins}W</span>
                {rec1.storyCleared && (
                  <Star className="h-3.5 w-3.5 fill-[#4ADE80] text-[#4ADE80]" aria-label="Story Cleared" />
                )}
                {rec1.bossRushCleared && (
                  <Star className="h-3.5 w-3.5 fill-[#F87171] text-[#F87171]" aria-label="Boss Rush Cleared" />
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col p-3 xl:p-3.5">
              {/* Hero Showcase Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[clamp(1.45rem,2.1vw,1.9rem)] font-extrabold leading-none tracking-tight text-[#14151C]">
                    {f1.name}
                  </h2>
                  <p className="mt-1 text-xs font-bold text-[#334155]">
                    {theme1.tagline}
                  </p>
                  <ComicStatBars id={p1} accent={accent1} />
                </div>

                {/* Expressive Comic Starburst Stage Portrait */}
                <div
                  className="relative flex h-[96px] w-[90px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#14151C] shadow-[4px_4px_0px_#14151C]"
                  style={{ backgroundColor: theme1.stageDeckHex }}
                >
                  <svg
                    key={p1}
                    viewBox="0 0 120 120"
                    aria-hidden="true"
                    className="animate-comic-burst-pop pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <polygon
                      points="60,4 74,32 104,16 92,48 118,60 90,76 106,104 76,94 70,118 56,96 34,114 38,86 10,90 28,66 4,48 34,40 22,14 50,30"
                      fill={p1 === 'white' ? '#0284C7' : '#FFFFFF'}
                      fillOpacity={p1 === 'white' ? '0.82' : '0.92'}
                    />
                  </svg>
                  <div className="animate-fighter-hero-bounce relative z-10">
                    <FighterPortrait id={p1} size={64} variant="full" emotion="excited" />
                  </div>
                </div>
              </div>

              {/* Crisp Non-Truncating Move Callouts */}
              <div className="mt-2.5 space-y-1 border-t-2 border-[#14151C]/12 pt-2">
                {moves1.map((m) => (
                  <div
                    key={m.name}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-[#14151C] whitespace-nowrap">
                        {m.name}
                      </span>
                      <span className="rounded bg-[#14151C] px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-[#FACC15] whitespace-nowrap">
                        {m.input}
                      </span>
                    </div>
                    <span className="font-semibold text-[#334155]">
                      {m.summary}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bold 6-Fighter Roster Grid */}
              <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {FIGHTER_LIST.map((fighter) => {
                  const selected = p1 === fighter.id;
                  const fAccent = getFighterSelectAccent(fighter.id);
                  const fRec = records[fighter.id];
                  const hasStar = fRec.storyCleared || fRec.bossRushCleared;
                  return (
                    <button
                      key={fighter.id}
                      type="button"
                      onClick={() => onSelectP1(fighter.id)}
                      aria-label={`Select P1 ${fighter.name}`}
                      aria-pressed={selected}
                      style={
                        selected
                          ? {
                              boxShadow: `4px 4px 0px ${fAccent}`,
                              borderColor: fAccent,
                            }
                          : undefined
                      }
                      className={`relative flex min-h-[54px] flex-col items-center justify-center rounded-lg border-2 py-1 px-1 transition-transform duration-150 cursor-pointer ${
                        selected
                          ? 'bg-[#14151C] text-white -translate-y-0.5'
                          : 'border-[#14151C] bg-white text-[#14151C] hover:-translate-y-0.5 hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {hasStar && (
                        <span
                          aria-hidden="true"
                          className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#F59E0B]"
                        />
                      )}
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-md ${
                          fighter.id === 'white'
                            ? 'bg-[#CBD5E1]'
                            : selected
                            ? 'bg-white/15'
                            : 'bg-[#F1F5F9]'
                        }`}
                      >
                        <FighterPortrait id={fighter.id} size={26} />
                      </div>
                      <span className="mt-1 text-[10.5px] font-extrabold leading-none">
                        {fighter.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Optional P1 2v2 Tag Assist Partner Picker */}
              {activeTagMode && (
                <div
                  data-testid="p1-partner-picker"
                  className="mt-2.5 rounded-lg border-2 border-[#14151C] bg-[#14151C] p-2 text-[#FAF9F5]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      Partner: {FIGHTERS[safeP1Partner].name} ({p1Assist.name})
                    </span>
                    <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#14151C]">
                      {p1Synergy.title} · {p1Synergy.bonusLabel}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-6 gap-1">
                    {FIGHTER_LIST.map((fighter) => {
                      const isLead = fighter.id === p1;
                      const isPartner = fighter.id === safeP1Partner;
                      return (
                        <button
                          key={fighter.id}
                          type="button"
                          disabled={isLead}
                          onClick={() => onSelectP1Partner(fighter.id)}
                          aria-label={`Select P1 Partner ${fighter.name}`}
                          aria-pressed={isPartner}
                          className={`flex flex-col items-center justify-center rounded-md border px-1 py-1 text-[9.5px] font-extrabold transition-colors ${
                            isLead
                              ? 'border-white/10 bg-white/5 text-[#64748B] opacity-55 cursor-not-allowed'
                              : isPartner
                              ? 'border-[#FACC15] bg-[#FACC15] text-[#14151C] cursor-pointer'
                              : 'border-white/20 bg-[#262A3B] text-[#F8FAFC] hover:border-white cursor-pointer'
                          }`}
                        >
                          <div className={`rounded ${fighter.id === 'white' ? 'bg-[#CBD5E1] p-0.5' : ''}`}>
                            <FighterPortrait id={fighter.id} size={18} />
                          </div>
                          <span className="mt-0.5 leading-none">
                            {isLead ? 'LEAD' : fighter.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-[10px] font-semibold text-[#CBD5E1]">
                    {p1Synergy.introLine}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* CENTRE ACTION HUB (Stacks between on mobile, horizontal bar on 4:3/tablet, bold centrepiece on widescreen >=1280px) */}
          <div
            data-testid="select-action-hub"
            className="order-2 flex flex-col items-center justify-center gap-2.5 rounded-xl border-[3px] border-[#14151C] bg-[#14151C] px-4 py-3 text-center text-[#FAF9F5] shadow-[6px_6px_0px_#000000] md:col-span-2 md:order-3 md:flex-row md:justify-between md:px-6 xl:col-span-1 xl:order-2 xl:flex-col xl:justify-center xl:border-0 xl:bg-transparent xl:p-1 xl:shadow-none"
          >
            <div className="flex items-center gap-3 xl:flex-col xl:gap-1.5">
              {activeTagMode && (
                <span className="rounded-md border-2 border-[#14151C] bg-[#FACC15] px-2.5 py-0.5 font-mono-num text-[10.5px] font-extrabold tracking-wider text-[#14151C] shadow-[3px_3px_0px_#000000]">
                  2v2 TAG DUEL
                </span>
              )}
              <div
                className="font-display select-none text-[clamp(2.4rem,3.4vw,3.3rem)] font-extrabold italic leading-none tracking-tighter text-[#FAF9F5]"
                style={{
                  textShadow: `4px 4px 0px ${accent1}, -2px -2px 0px #14151C, 2px -2px 0px #14151C, -2px 2px 0px #14151C`,
                }}
              >
                VS
              </div>
              <p className="hidden text-left text-xs font-bold text-[#CBD5E1] md:block xl:hidden">
                {formatSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 xl:w-full xl:flex-col">
              <button
                type="button"
                data-start="true"
                onClick={onStartMatch}
                className="font-display inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-[3px] border-[#14151C] bg-[#FACC15] px-5 py-2.5 text-[clamp(0.95rem,1.25vw,1.15rem)] font-extrabold tracking-wide text-[#14151C] shadow-[6px_6px_0px_#FF0000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap xl:w-full"
              >
                <Swords className="h-4 w-4 shrink-0 text-[#DC2626]" />
                {startLabel}
              </button>

              <button
                type="button"
                onClick={onRandomizeMatchup}
                aria-label="Randomize matchup"
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#000000] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <Dices className="h-3.5 w-3.5 text-[#DC2626]" />
                Randomize
              </button>
            </div>

            <p className="rounded-md border-2 border-[#14151C] bg-[#14151C] px-2.5 py-1 text-[10.5px] font-extrabold text-[#FAF9F5] shadow-[3px_3px_0px_#000000] md:hidden xl:block">
              {formatSummary}
            </p>
          </div>

          {/* RIGHT PANEL: Gauntlet / Boss Rush / Story / P2 Matchup Card */}
          {mode === 'story' ? (
            <section
              data-testid="story-route-panel"
              className="order-3 flex min-w-0 flex-col overflow-hidden rounded-xl border-[3px] border-[#14151C] bg-[#FAF9F5] md:col-span-1 md:order-2 xl:order-3"
              style={{ boxShadow: `7px 7px 0px ${rightPanelAccent}` }}
            >
              <div className="flex items-center justify-between gap-2 bg-[#14151C] px-3.5 py-2 text-[#FAF9F5]">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
                  {isEnsembleStory ? 'All-Cast Story' : `${f1.name}'s Solo Route`}
                </span>
                <span
                  className={`font-mono-num rounded px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                    isEnsembleStory
                      ? campaignProgress?.ensembleStoryCleared
                        ? 'bg-[#32CD32] text-[#14151C]'
                        : 'bg-[#F97316] text-white'
                      : rec1.storyCleared
                      ? 'bg-[#32CD32] text-[#14151C]'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {isEnsembleStory
                    ? campaignProgress?.ensembleStoryCleared
                      ? 'ALL-CAST CLEAR'
                      : `${storyPreview.length} STAGES${
                          campaignProgress && campaignProgress.bestEnsembleStage > 0
                            ? ` · BEST ${campaignProgress.bestEnsembleStage}/${storyPreview.length}`
                            : ''
                        }`
                    : rec1.storyCleared
                    ? 'ROUTE CLEAR'
                    : `${storyPreview.length} EPISODES`}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-[clamp(0.75rem,1.4vw,1.1rem)]">
                {/* Solo vs All-Cast Switcher */}
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#14151C] p-1">
                  <button
                    type="button"
                    data-testid="story-kind-solo"
                    onClick={() => onSelectStoryKind('solo')}
                    className={`rounded-md px-2 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                      !isEnsembleStory
                        ? 'bg-[#FAF9F5] text-[#14151C]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    Solo Route ({f1.name})
                  </button>
                  <button
                    type="button"
                    data-testid="story-kind-ensemble"
                    onClick={() => onSelectStoryKind('ensemble')}
                    className={`rounded-md px-2 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                      isEnsembleStory
                        ? 'bg-[#F97316] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    All-Cast (Switch!)
                  </button>
                </div>

                <div className="mt-2.5 border-b-2 border-[#14151C]/12 pb-2">
                  <h2 className="font-display text-[clamp(1.2rem,1.8vw,1.5rem)] font-extrabold leading-tight tracking-tight text-[#14151C]">
                    {storyOverview.routeTitle}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#334155]">
                    {storyOverview.routeTagline}
                  </p>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  {storyPreview.map((ep) => {
                    const hero = FIGHTERS[ep.playerId];
                    const opp = FIGHTERS[ep.opponentId];
                    const arenaMeta = ARENA_OPTIONS.find((a) => a.id === ep.arenaTheme);
                    const isFinale = ep.stageNumber === storyPreview.length;
                    return (
                      <div
                        key={ep.stageNumber}
                        className={`flex items-center justify-between gap-2 rounded-lg border-2 px-2.5 py-1.5 ${
                          isFinale
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#14151C] bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono-num w-5 text-xs font-extrabold text-[#14151C]">
                            0{ep.stageNumber}
                          </span>
                          {isEnsembleStory && (
                            <div
                              title={`Play as ${hero.name}`}
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#14151C]/35 ${
                                ep.playerId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F8FAFC]'
                              }`}
                            >
                              <FighterPortrait id={ep.playerId} size={23} />
                            </div>
                          )}
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#14151C]/20 ${
                              ep.opponentId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                            }`}
                          >
                            <FighterPortrait id={ep.opponentId} size={23} className="-scale-x-100" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-extrabold text-[#14151C]">
                                {ep.title}
                              </span>
                              {ep.isBoss && (
                                <span className="shrink-0 rounded bg-[#DC2626] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                  BOSS
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[11px] font-semibold text-[#475569]">
                              {isEnsembleStory
                                ? `${hero.name} vs ${opp.name} · ${arenaMeta?.label ?? ep.arenaTheme}`
                                : `vs ${opp.name} · ${arenaMeta?.label ?? ep.arenaTheme}`}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num shrink-0 text-[10px] font-extrabold uppercase text-[#334155] whitespace-nowrap">
                          {ep.episodeLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : mode === 'boss_rush' ? (
            <section
              data-testid="boss-rush-panel"
              className="order-3 flex min-w-0 flex-col overflow-hidden rounded-xl border-[3px] border-[#14151C] bg-[#FAF9F5] shadow-[7px_7px_0px_#DC2626] md:col-span-1 md:order-2 xl:order-3"
            >
              <div className="flex items-center justify-between gap-2 bg-[#14151C] px-3.5 py-2 text-[#FAF9F5]">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#F87171]">
                  High-Pressure Gauntlet
                </span>
                <span
                  className={`font-mono-num rounded px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                    rec1.bossRushCleared || campaignProgress?.bossRushCleared
                      ? 'bg-[#32CD32] text-[#14151C]'
                      : 'bg-[#DC2626] text-white'
                  }`}
                >
                  {rec1.bossRushCleared
                    ? 'CLEARED'
                    : `4 BOSSES${
                        campaignProgress && campaignProgress.bestBossRushCleared > 0
                          ? ` · BEST ${campaignProgress.bestBossRushCleared}/4`
                          : ''
                      }`}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-[clamp(0.75rem,1.4vw,1.1rem)]">
                <h2 className="font-display text-[clamp(1.3rem,2vw,1.65rem)] font-extrabold tracking-tight text-[#14151C]">
                  COLOURS Boss Rush
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                  Four powered-up rivals back-to-back with Phase 2 surges.
                </p>

                <div className="mt-3 space-y-2">
                  {bossRushPreview.map((boss) => {
                    const arenaMeta = ARENA_OPTIONS.find((a) => a.id === boss.arenaTheme);
                    return (
                      <div
                        key={boss.stageNumber}
                        className="flex items-center justify-between gap-2.5 rounded-lg border-2 border-[#14151C] bg-white px-3 py-2 shadow-[3px_3px_0px_#DC2626]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#DC2626] font-mono-num text-xs font-extrabold text-white">
                            B{boss.stageNumber}
                          </span>
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#14151C]/25 ${
                              boss.opponentId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                            }`}
                          >
                            <FighterPortrait id={boss.opponentId} size={30} className="-scale-x-100" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-[#14151C]">
                              {boss.bossTitle}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                              {arenaMeta && (
                                <span
                                  aria-hidden="true"
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs border border-[#14151C]"
                                  style={{
                                    background: `linear-gradient(180deg, ${arenaMeta.swatchTop} 50%, ${arenaMeta.swatchBottom} 50%)`,
                                  }}
                                />
                              )}
                              <span className="truncate">
                                {arenaMeta?.label ?? boss.arenaTheme} · {Math.round(boss.bossHpMult * 100)}% HP
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-[#14151C] px-2 py-0.5 font-mono-num text-[9.5px] font-extrabold uppercase text-[#FACC15] whitespace-nowrap">
                          PHASE 2
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : mode === 'arcade' ? (
            <section
              data-testid="arcade-gauntlet-panel"
              className="order-3 flex min-w-0 flex-col overflow-hidden rounded-xl border-[3px] border-[#14151C] bg-[#FAF9F5] shadow-[7px_7px_0px_#1D4ED8] md:col-span-1 md:order-2 xl:order-3"
            >
              <div className="flex items-center justify-between gap-2 bg-[#14151C] px-3.5 py-2 text-[#FAF9F5]">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#60A5FA]">
                  Solo Ladder
                </span>
                <span className="font-mono-num rounded bg-[#1D4ED8] px-2 py-0.5 text-[10.5px] font-extrabold text-white whitespace-nowrap">
                  5 STAGES
                </span>
              </div>

              <div className="flex flex-1 flex-col p-[clamp(0.75rem,1.4vw,1.1rem)]">
                <h2 className="font-display text-[clamp(1.3rem,2vw,1.65rem)] font-extrabold tracking-tight text-[#14151C]">
                  COLOURS Gauntlet
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                  Defeat five rivals across iconic COLOURS arenas to claim the crown.
                </p>

                <div className="mt-3 space-y-1.5">
                  {arcadePreview.map((bout) => {
                    const opp = FIGHTERS[bout.opponentId];
                    const arenaMeta = ARENA_OPTIONS.find((a) => a.id === bout.arenaTheme);
                    return (
                      <div
                        key={bout.stageNumber}
                        className={`flex items-center justify-between gap-2.5 rounded-lg border-2 px-2.5 py-1.5 ${
                          bout.isBoss
                            ? 'border-[#DC2626] bg-[#FEF2F2] shadow-[3px_3px_0px_#DC2626]'
                            : 'border-[#14151C] bg-white shadow-[2px_2px_0px_#14151C]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-7 shrink-0 items-center justify-center rounded font-mono-num text-[11px] font-extrabold ${
                              bout.isBoss
                                ? 'bg-[#DC2626] text-white'
                                : 'bg-[#14151C] text-[#FAF9F5]'
                            }`}
                          >
                            0{bout.stageNumber}
                          </span>
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#14151C]/20 ${
                              bout.opponentId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                            }`}
                          >
                            <FighterPortrait id={bout.opponentId} size={27} className="-scale-x-100" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-extrabold text-[#14151C]">{opp.name}</span>
                              {bout.isBoss && (
                                <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                  BOSS
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                              {arenaMeta && (
                                <span
                                  aria-hidden="true"
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs border border-[#14151C]"
                                  style={{
                                    background: `linear-gradient(180deg, ${arenaMeta.swatchTop} 50%, ${arenaMeta.swatchBottom} 50%)`,
                                  }}
                                />
                              )}
                              <span className="truncate">{arenaMeta?.label ?? bout.arenaTheme}</span>
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num shrink-0 rounded bg-[#14151C]/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#14151C] whitespace-nowrap">
                          {bout.aiDifficulty === 'easy' ? 'Normal AI' : 'Pro AI'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : (
            <section
              data-testid="p2-select-panel"
              className="order-3 flex min-w-0 flex-col overflow-hidden rounded-xl border-[3px] border-[#14151C] bg-[#FAF9F5] md:col-span-1 md:order-2 xl:order-3"
              style={{ boxShadow: `7px 7px 0px ${accent2}` }}
            >
              {/* Dark Ink P2 / CPU Header with Contextual AI Difficulty Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#14151C] px-3.5 py-2 text-[#FAF9F5]">
                <div className="flex items-center gap-2 font-mono-num text-[11px] font-extrabold text-[#FAF9F5]">
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                    style={{
                      backgroundColor: mode === 'local_2p' ? accent2 : '#DC2626',
                      color: mode === 'local_2p' ? theme2.onAccentHex : '#FFFFFF',
                    }}
                  >
                    {mode === 'local_2p' ? 'P2' : 'CPU'}
                  </span>
                  <span>{f2.maxHp} HP</span>
                  <span aria-hidden="true" className="text-[#64748B]">·</span>
                  <span className="text-[#FACC15]">{rec2.wins}W</span>
                </div>

                {(mode === 'vs_ai' || mode === 'training') ? (
                  <div
                    role="group"
                    aria-label="CPU Difficulty"
                    className="flex items-center gap-0.5 rounded-md bg-[#262A3B] p-0.5"
                  >
                    {(
                      [
                        ['dummy', 'Dummy'],
                        ['easy', 'Easy'],
                        ['aggressive', 'Pro'],
                      ] as [AiDifficulty, string][]
                    ).map(([diff, label]) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => onSelectAiDifficulty(diff)}
                        aria-pressed={aiDifficulty === diff}
                        className={`rounded px-2 py-0.5 text-[10.5px] font-extrabold transition-colors cursor-pointer ${
                          aiDifficulty === diff
                            ? 'bg-[#DC2626] text-white'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="truncate text-xs font-extrabold text-[#CBD5E1]">
                    {f2.archetype}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-3 xl:p-3.5">
                {/* Mirrored P2 Hero Showcase Row */}
                <div className="flex items-center justify-between gap-3">
                  <div
                    className="relative flex h-[96px] w-[90px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#14151C] shadow-[4px_4px_0px_#14151C]"
                    style={{ backgroundColor: theme2.stageDeckHex }}
                  >
                    <svg
                      key={p2}
                      viewBox="0 0 120 120"
                      aria-hidden="true"
                      className="animate-comic-burst-pop pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <polygon
                        points="60,4 74,32 104,16 92,48 118,60 90,76 106,104 76,94 70,118 56,96 34,114 38,86 10,90 28,66 4,48 34,40 22,14 50,30"
                        fill={p2 === 'white' ? '#0284C7' : '#FFFFFF'}
                        fillOpacity={p2 === 'white' ? '0.82' : '0.92'}
                      />
                    </svg>
                    <div className="animate-fighter-bob relative z-10">
                      <FighterPortrait id={p2} size={64} variant="full" emotion="smug" className="-scale-x-100" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <h2 className="font-display text-[clamp(1.45rem,2.1vw,1.9rem)] font-extrabold leading-none tracking-tight text-[#14151C]">
                      {f2.name}
                    </h2>
                    <p className="mt-1 text-xs font-bold text-[#334155]">
                      {theme2.tagline}
                    </p>
                    <ComicStatBars id={p2} accent={accent2} />
                  </div>
                </div>

                {/* Crisp Non-Truncating P2 Move Callouts */}
                <div className="mt-2.5 space-y-1 border-t-2 border-[#14151C]/12 pt-2">
                  {moves2.map((m) => (
                    <div
                      key={m.name}
                      className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-[#14151C] whitespace-nowrap">
                          {m.name}
                        </span>
                        <span className="rounded bg-[#14151C] px-1.5 py-0.5 font-mono-num text-[9.5px] font-bold text-[#FACC15] whitespace-nowrap">
                          {m.input}
                        </span>
                      </div>
                      <span className="font-semibold text-[#334155]">
                        {m.summary}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bold P2 Roster Grid */}
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {FIGHTER_LIST.map((fighter) => {
                    const selected = p2 === fighter.id;
                    const fAccent = getFighterSelectAccent(fighter.id);
                    return (
                      <button
                        key={fighter.id}
                        type="button"
                        onClick={() => onSelectP2(fighter.id)}
                        aria-label={`Select P2 ${fighter.name}`}
                        aria-pressed={selected}
                        style={
                          selected
                            ? {
                                boxShadow: `4px 4px 0px ${fAccent}`,
                                borderColor: fAccent,
                              }
                            : undefined
                        }
                        className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg border-2 py-1 px-1 transition-transform duration-150 cursor-pointer ${
                          selected
                            ? 'bg-[#14151C] text-white -translate-y-0.5'
                            : 'border-[#14151C] bg-white text-[#14151C] hover:-translate-y-0.5 hover:bg-[#E2E8F0]'
                        }`}
                      >
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-md ${
                            fighter.id === 'white'
                              ? 'bg-[#CBD5E1]'
                              : selected
                              ? 'bg-white/15'
                              : 'bg-[#F1F5F9]'
                          }`}
                        >
                          <FighterPortrait id={fighter.id} size={26} />
                        </div>
                        <span className="mt-1 text-[10.5px] font-extrabold leading-none">
                          {fighter.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional P2 / CPU 2v2 Tag Assist Partner Picker */}
                {activeTagMode && (
                  <div
                    data-testid="p2-partner-picker"
                    className="mt-2.5 rounded-lg border-2 border-[#14151C] bg-[#14151C] p-2 text-[#FAF9F5]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FCA5A5]">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {mode === 'local_2p' ? 'P2' : 'CPU'} Partner: {FIGHTERS[safeP2Partner].name} ({p2Assist.name})
                      </span>
                      <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                        {p2Synergy.title} · {p2Synergy.bonusLabel}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-6 gap-1">
                      {FIGHTER_LIST.map((fighter) => {
                        const isLead = fighter.id === p2;
                        const isPartner = fighter.id === safeP2Partner;
                        return (
                          <button
                            key={fighter.id}
                            type="button"
                            disabled={isLead}
                            onClick={() => onSelectP2Partner(fighter.id)}
                            aria-label={`Select P2 Partner ${fighter.name}`}
                            aria-pressed={isPartner}
                            className={`flex flex-col items-center justify-center rounded-md border px-1 py-1 text-[9.5px] font-extrabold transition-colors ${
                              isLead
                                ? 'border-white/10 bg-white/5 text-[#64748B] opacity-55 cursor-not-allowed'
                                : isPartner
                                ? 'border-[#F87171] bg-[#DC2626] text-white cursor-pointer'
                                : 'border-white/20 bg-[#262A3B] text-[#F8FAFC] hover:border-white cursor-pointer'
                            }`}
                          >
                            <div className={`rounded ${fighter.id === 'white' ? 'bg-[#CBD5E1] p-0.5' : ''}`}>
                              <FighterPortrait id={fighter.id} size={18} />
                            </div>
                            <span className="mt-0.5 leading-none">
                              {isLead ? 'LEAD' : fighter.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1 text-[10px] font-semibold text-[#CBD5E1]">
                      {p2Synergy.introLine}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Bottom Sleek Dark Comic Tray: Stage, Atmosphere, Layout, Impact Frames & Match Modifiers */}
      <footer
        data-testid="select-bottom-dock"
        className="relative z-20 shrink-0 px-[clamp(0.75rem,2vw,1.75rem)] pb-2"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-1.5 rounded-xl border-[3px] border-[#14151C] bg-[#14151C] px-3 py-2 text-[#FAF9F5] shadow-[6px_6px_0px_#000000]">
          {/* Row 1: Single-Row Scrollable 15-Stage Swatch Strip */}
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
              Stage ({ARENA_OPTIONS.length})
            </span>
            <div
              data-testid="stage-selector-strip"
              className="flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto pb-0.5"
            >
              {ARENA_OPTIONS.map((arena) => {
                const selected = arenaTheme === arena.id;
                return (
                  <button
                    key={arena.id}
                    type="button"
                    data-arena-id={arena.id}
                    title={`${arena.label} (${arena.isIndoor ? 'Indoor' : 'Outdoor'})`}
                    aria-label={`${arena.label} (${arena.isIndoor ? 'Indoor' : 'Outdoor'})`}
                    onClick={() => onSelectArenaTheme(arena.id)}
                    aria-pressed={selected}
                    className={`flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#FAF9F5] text-[#14151C] shadow-[2px_2px_0px_#000000]'
                        : 'bg-[#262A3B] text-[#E2E8F0] hover:bg-[#343A50] hover:text-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 overflow-hidden rounded-xs ring-1 ring-black/40"
                      style={{
                        background: `linear-gradient(180deg, ${arena.swatchTop} 52%, ${arena.swatchBottom} 52%)`,
                      }}
                    />
                    <span>{arena.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Time of Day, Weather, Layout & Impact Frames */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-white/10 pt-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {/* Time of Day Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Time
                </span>
                <div
                  role="group"
                  aria-label="Time of Day"
                  data-testid="time-selector-group"
                  className="flex items-center gap-0.5 rounded-md bg-[#262A3B] p-0.5"
                >
                  {ARENA_TIME_OPTIONS.map((opt) => {
                    const active = arenaTimePreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-time-id={opt.id}
                        onClick={() => onSelectArenaTime?.(opt.id)}
                        aria-pressed={active}
                        className={`rounded px-1.5 py-0.5 text-[10.5px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? opt.id === 'night'
                              ? 'bg-[#6366F1] text-white'
                              : opt.id === 'dusk'
                              ? 'bg-[#F97316] text-white'
                              : 'bg-[#FAF9F5] text-[#14151C]'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weather Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Weather
                </span>
                <div
                  role="group"
                  aria-label="Stage Weather"
                  data-testid="weather-selector-group"
                  className="flex items-center gap-0.5 rounded-md bg-[#262A3B] p-0.5"
                >
                  {ARENA_WEATHER_OPTIONS.map((opt) => {
                    const active = arenaWeatherPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-weather-id={opt.id}
                        onClick={() => onSelectArenaWeather?.(opt.id)}
                        aria-pressed={active}
                        className={`rounded px-1.5 py-0.5 text-[10.5px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? opt.id === 'storm' || opt.id === 'rain'
                              ? 'bg-[#0284C7] text-white'
                              : opt.id === 'sandstorm'
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#FAF9F5] text-[#14151C]'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
                {selectedArenaIndoor &&
                  arenaWeatherPreference !== 'auto' &&
                  arenaWeatherPreference !== 'clear' && (
                    <span
                      data-testid="indoor-weather-note"
                      className="rounded bg-[#FACC15]/20 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#FACC15] whitespace-nowrap"
                    >
                      Indoor · Dry
                    </span>
                  )}
              </div>
            </div>

            {/* Layout + Impact Frames Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Layout
                </span>
                <div
                  role="group"
                  aria-label="Arena Layout"
                  className="flex items-center gap-0.5 rounded-md bg-[#262A3B] p-0.5"
                >
                  {(
                    [
                      ['flat', 'Flat'],
                      ['platforms', 'Platforms'],
                    ] as [StageType, string][]
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onSelectStage(st)}
                      aria-pressed={stageType === st}
                      className={`rounded px-1.5 py-0.5 text-[10.5px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                        stageType === st
                          ? 'bg-[#FAF9F5] text-[#14151C]'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Impact
                </span>
                <div
                  role="group"
                  aria-label="Impact Frames frequency"
                  className="flex items-center gap-0.5 rounded-md bg-[#262A3B] p-0.5"
                >
                  {IMPACT_FREQUENCY_OPTIONS.map((opt) => {
                    const active = impactFrameFrequency === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectImpactFrequency(opt.id)}
                        title={opt.label}
                        aria-pressed={active}
                        className={`rounded px-1.5 py-0.5 text-[10.5px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#DC2626] text-white'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Match Modifiers (Versus, Local 2P & Training Lab) */}
          {showModifierBar && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Modifier
                </span>
                <div
                  role="group"
                  aria-label="Match Modifier"
                  className="flex flex-wrap items-center gap-1"
                >
                  {MATCH_MODIFIER_OPTIONS.map((opt) => {
                    const active = matchModifier === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectMatchModifier(opt.id)}
                        title={opt.description}
                        aria-pressed={active}
                        style={active ? { backgroundColor: opt.accent } : undefined}
                        className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'text-white shadow-[2px_2px_0px_#000000]'
                            : 'bg-[#262A3B] text-[#E2E8F0] hover:bg-[#343A50] hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#CBD5E1]">
                {MATCH_MODIFIER_OPTIONS.find((m) => m.id === matchModifier)?.description}
              </span>
            </div>
          )}
        </div>
      </footer>

      {/* Compact ? Controls Guide Modal (Moved cleanly out of the bottom edge) */}
      {controlsOpen && (
        <div
          data-testid="select-controls-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A10]/80 p-4"
          onClick={() => setControlsOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border-[3px] border-[#14151C] bg-[#FAF9F5] text-[#14151C] shadow-[8px_8px_0px_#FF0000]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#14151C] px-5 py-3.5 text-[#FAF9F5]">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-[#FACC15]" />
                <h2 className="font-display text-lg font-extrabold tracking-tight">
                  Combat Controls &amp; Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                aria-label="Close controls guide"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5 text-xs leading-relaxed text-[#334155]">
              <div className="rounded-xl border-2 border-[#14151C] bg-white p-3.5">
                <div className="font-display text-sm font-extrabold text-[#14151C]">
                  Player 1 Keys
                </div>
                <ul className="mt-2 space-y-1.5">
                  <li><strong className="text-[#14151C]">A / D</strong> Move · <strong className="text-[#14151C]">W / Space</strong> Jump &amp; Double-Jump · <strong className="text-[#14151C]">S</strong> Crouch / Fast-Fall</li>
                  <li><strong className="text-[#14151C]">J</strong> Light / Auto-Combo / Throw Prop · <strong className="text-[#14151C]">Air S+J</strong> Pogo Bounce</li>
                  <li><strong className="text-[#14151C]">K</strong> Heavy · <strong className="text-[#14151C]">L</strong> Special (25 Soul) · <strong className="text-[#14151C]">I</strong> EX Overdrive (50 Soul)</li>
                  <li><strong className="text-[#14151C]">Shift</strong> Dash · <strong className="text-[#14151C]">U</strong> Block / Perfect Parry · <strong className="text-[#14151C]">O</strong> Hold Slow-Mo</li>
                  <li><strong className="text-[#14151C]">B</strong> Emergency Ink Burst · <strong className="text-[#14151C]">T</strong> Taunt · <strong className="text-[#14151C]">H</strong> Hitboxes · <strong className="text-[#14151C]">Esc</strong> Back / Pause</li>
                  <li><strong className="text-[#14151C]">E</strong> Call Tag Assist · <strong className="text-[#14151C]">Q</strong> Quick-Tag Swap (2v2 Tag Mode)</li>
                </ul>
              </div>

              <div className="rounded-xl border-2 border-[#14151C] bg-white p-3.5">
                <div className="font-display text-sm font-extrabold text-[#14151C]">
                  Local 2P Keys
                </div>
                <p className="mt-1">
                  <strong className="text-[#14151C]">Arrow Keys</strong> Move/Jump ·{' '}
                  <strong className="text-[#14151C]">, / . / /</strong> Light / Heavy / Special ·{' '}
                  <strong className="text-[#14151C]">;</strong> EX ·{' '}
                  <strong className="text-[#14151C]">&apos;</strong> Dash ·{' '}
                  <strong className="text-[#14151C]">[</strong> Parry ·{' '}
                  <strong className="text-[#14151C]">= / Backspace</strong> Assist / Tag Swap
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
