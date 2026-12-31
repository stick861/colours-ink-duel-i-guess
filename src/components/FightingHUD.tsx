import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Box,
  FlaskConical,
  Gamepad2,
  HelpCircle,
  Pause,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ArcadeRunState, getCurrentArcadeBout } from '../engine/arcade';
import {
  CampaignRunState,
  didCampaignPlayerSwitch,
  getCurrentCampaignStage,
} from '../engine/campaign';
import { FIGHTERS } from '../engine/fighters';
import { MATCH_MODIFIER_OPTIONS, MatchMedal } from '../engine/records';
import {
  ARENA_TIME_OPTIONS,
  ARENA_WEATHER_OPTIONS,
  isIndoorArena,
} from '../engine/arenaAtmosphere';
import {
  AiDifficulty,
  AppScreen,
  ArenaTheme,
  ArenaTimeOfDay,
  ArenaWeather,
  FighterId,
  HudSnapshot,
  ImpactFrameFrequency,
} from '../engine/types';
import { FighterPortrait } from './FighterPortrait';
import { ARENA_OPTIONS, IMPACT_FREQUENCY_OPTIONS } from './TitleSelectScreen';
import { TouchControlKey, TouchControls } from './TouchControls';

function getHudAccent(id: FighterId): string {
  switch (id) {
    case 'black':
      return '#14151C';
    case 'blue':
      return '#0000FF';
    case 'green':
      return '#22C55E';
    case 'red':
      return '#FF0000';
    case 'orange':
      return '#F97316';
    case 'white':
      return '#0284C7';
  }
}

interface FightingHUDProps {
  hud: HudSnapshot;
  screen: AppScreen;
  muted: boolean;
  showControlsModal: boolean;
  arcadeRun: ArcadeRunState | null;
  arcadeBanterOpen: boolean;
  campaignRun: CampaignRunState | null;
  matchMedals: MatchMedal[];
  touchControlsEnabled: boolean;
  onDismissArcadeBanter: () => void;
  onNextArcadeStage: () => void;
  onNextCampaignStage: () => void;
  onToggleTouchControls: () => void;
  onTouchPress: (key: TouchControlKey) => void;
  onTouchRelease: (key: TouchControlKey) => void;
  onToggleMute: () => void;
  onToggleHitboxes: () => void;
  onToggleTraining: () => void;
  onToggleControls: () => void;
  onPause: () => void;
  onResume: () => void;
  onRematch: () => void;
  onReturnToSelect: () => void;
  onReturnToTitle: () => void;
  hasExplorationReturn?: boolean;
  storySparReturnLabel?: string;
  onReturnToExploration?: () => void;
  onTrainingReset: () => void;
  onToggleInfiniteSoul: () => void;
  onToggleAutoHeal: () => void;
  onChangeAiDifficulty: (diff: AiDifficulty) => void;
  onChangeImpactFrequency: (freq: ImpactFrameFrequency) => void;
  onChangeArenaTheme: (theme: ArenaTheme) => void;
  onChangeArenaTime?: (time: ArenaTimeOfDay) => void;
  onChangeArenaWeather?: (weather: ArenaWeather) => void;
}

const MedalStrip: React.FC<{ medals: MatchMedal[] }> = ({ medals }) => {
  if (medals.length === 0) return null;
  return (
    <div
      data-testid="match-medals"
      className="mt-3 flex flex-wrap items-center justify-center gap-2"
    >
      {medals.map((medal) => (
        <div
          key={medal.id}
          className="flex items-center gap-2 rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-3 py-1.5 text-left"
          style={{ boxShadow: `3px 3px 0px ${medal.accent}` }}
        >
          <Award className="h-4 w-4 shrink-0" style={{ color: medal.accent }} />
          <div>
            <div className="font-display text-xs font-extrabold tracking-wide text-[#14151C] leading-none">
              {medal.label}
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-[#475569] leading-none">
              {medal.detail}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const FightingHUD: React.FC<FightingHUDProps> = ({
  hud,
  screen,
  muted,
  showControlsModal,
  arcadeRun,
  arcadeBanterOpen,
  campaignRun,
  matchMedals,
  touchControlsEnabled,
  onDismissArcadeBanter,
  onNextArcadeStage,
  onNextCampaignStage,
  onToggleTouchControls,
  onTouchPress,
  onTouchRelease,
  onToggleMute,
  onToggleHitboxes,
  onToggleTraining,
  onToggleControls,
  onPause,
  onResume,
  onRematch,
  onReturnToSelect,
  onReturnToTitle,
  hasExplorationReturn = false,
  storySparReturnLabel,
  onReturnToExploration,
  onTrainingReset,
  onToggleInfiniteSoul,
  onToggleAutoHeal,
  onChangeAiDifficulty,
  onChangeImpactFrequency,
  onChangeArenaTheme,
  onChangeArenaTime,
  onChangeArenaWeather,
}) => {
  const f1 = hud.fighters[0];
  const f2 = hud.fighters[1];
  const cfg1 = FIGHTERS[f1.id];
  const cfg2 = FIGHTERS[f2.id];
  const accent1 = getHudAccent(f1.id);
  const accent2 = getHudAccent(f2.id);
  const currentArcadeBout = getCurrentArcadeBout(arcadeRun);
  const currentCampaignStage = getCurrentCampaignStage(campaignRun);
  const activeModifierMeta =
    hud.matchModifier !== 'standard'
      ? MATCH_MODIFIER_OPTIONS.find((m) => m.id === hud.matchModifier)
      : null;
  const impactStepIndex = Math.max(
    0,
    IMPACT_FREQUENCY_OPTIONS.findIndex((o) => o.id === hud.impactFrameFrequency)
  );
  const [showPhase2Banner, setShowPhase2Banner] = useState(false);
  const prevPhase2Ref = useRef<boolean>(false);

  useEffect(() => {
    if (!hud.bossPhase2Triggered || screen !== 'playing') {
      prevPhase2Ref.current = hud.bossPhase2Triggered;
      setShowPhase2Banner(false);
      return;
    }
    if (!prevPhase2Ref.current) {
      prevPhase2Ref.current = true;
      setShowPhase2Banner(true);
      const timer = window.setTimeout(() => {
        setShowPhase2Banner(false);
      }, 1550);
      return () => window.clearTimeout(timer);
    }
  }, [hud.bossPhase2Triggered, screen]);

  const renderMeters = (
    soul: number,
    reflex: number,
    reflexActive: boolean,
    burstReady: boolean,
    canSoulBurst: boolean,
    align: 'left' | 'right'
  ) => {
    const vessels = [0, 1, 2];
    const burstLabel = burstReady ? 'BURST READY' : canSoulBurst ? 'SOUL BURST' : 'BURST USED';
    const burstBadgeStyle = burstReady
      ? 'border-[#14151C] bg-[#FF0000] text-white'
      : canSoulBurst
      ? 'border-[#14151C] bg-[#F59E0B] text-[#14151C]'
      : 'border-[#14151C]/35 bg-[#E2E8F0] text-[#64748B]';

    return (
      <div className="mt-1.5 space-y-1">
        {/* Soul Vessels */}
        <div className={`flex items-center gap-1.5 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
          <span className="font-mono-num rounded bg-[#14151C]/85 px-1.5 py-0.5 text-[10px] font-extrabold text-[#F8FAFC] whitespace-nowrap">
            SOUL {soul}
          </span>
          <div className={`flex flex-1 gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
            {vessels.map((idx) => {
              const segMin = idx * 33.33;
              const fillPct = Math.max(0, Math.min(100, ((soul - segMin) / 33.33) * 100));
              return (
                <div
                  key={idx}
                  className="h-2.5 flex-1 overflow-hidden rounded-xs border border-[#14151C] bg-[#E2E8F0]"
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${fillPct}%`,
                      marginLeft: align === 'right' ? 'auto' : undefined,
                      backgroundColor: soul >= 50 ? '#F59E0B' : '#14151C',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Colour-Rush Slow-Mo Flow Gauge & Emergency Ink Burst Indicator */}
        <div className={`flex items-center gap-2 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
          <div className={`flex flex-1 items-center gap-1.5 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
            <span
              className={`font-mono-num rounded px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap ${
                reflexActive
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-[#F8FAFC]/90 text-[#334155]'
              }`}
            >
              {reflexActive ? 'RUSH' : 'FLOW'} {reflex}%
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-xs border border-[#14151C] bg-[#E2E8F0]">
              <div
                className="h-full"
                style={{
                  width: `${Math.max(0, Math.min(100, reflex))}%`,
                  marginLeft: align === 'right' ? 'auto' : undefined,
                  backgroundColor: reflexActive ? '#38BDF8' : '#0284C7',
                }}
              />
            </div>
          </div>

          <span
            className={`font-mono-num rounded border px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide whitespace-nowrap ${burstBadgeStyle}`}
          >
            {burstLabel}
          </span>
        </div>
      </div>
    );
  };

  const renderPartnerStrip = (
    partner: HudSnapshot['partners'][0],
    align: 'left' | 'right'
  ) => {
    if (!hud.tagTeamEnabled || !partner) return null;
    const partnerAccent = getHudAccent(partner.id);
    const assistKey = align === 'left' ? 'E' : hud.mode === 'local_2p' ? '9 / =' : 'CPU';
    const tagKey = align === 'left' ? 'Q' : hud.mode === 'local_2p' ? '* / BS' : 'CPU';

    return (
      <div
        data-testid={align === 'left' ? 'p1-partner-hud' : 'p2-partner-hud'}
        className={`mt-1 flex items-center gap-2 rounded-md border-2 border-[#14151C] bg-[#F8FAFC]/95 px-2 py-0.5 ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
        style={{
          boxShadow: align === 'left' ? `2px 2px 0px ${partnerAccent}` : `-2px 2px 0px ${partnerAccent}`,
        }}
      >
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#14151C] ${
            partner.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#FFFFFF]'
          }`}
        >
          <FighterPortrait
            id={partner.id}
            size={20}
            className={align === 'right' ? '-scale-x-100' : undefined}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div
            className={`flex items-center justify-between gap-1.5 text-[10px] font-extrabold leading-none ${
              align === 'right' ? 'flex-row-reverse' : ''
            }`}
          >
            <div className={`flex items-center gap-1 min-w-0 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
              <span className="truncate text-[#14151C]">{partner.name}</span>
              <span className="hidden sm:inline truncate text-[9px] font-bold text-[#475569]">
                · {partner.assistShortTag}
              </span>
            </div>
            <div className={`flex items-center gap-1 shrink-0 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
              <span
                className={`font-mono-num rounded px-1 py-0.5 text-[9px] font-extrabold ${
                  partner.activeOnStage
                    ? 'bg-[#F59E0B] text-[#14151C]'
                    : partner.assistReady
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-[#E2E8F0] text-[#475569]'
                }`}
              >
                {partner.activeOnStage
                  ? 'IN!'
                  : partner.assistReady
                    ? `ASSIST [${assistKey}]`
                    : `${partner.assistCooldownSec.toFixed(1)}s`}
              </span>
              <span
                className={`font-mono-num rounded border px-1 py-0.5 text-[9px] font-extrabold ${
                  partner.tagReady
                    ? 'border-[#14151C] bg-[#14151C] text-[#FACC15]'
                    : 'border-[#14151C]/25 bg-[#E2E8F0] text-[#64748B]'
                }`}
              >
                {partner.tagReady ? `TAG [${tagKey}]` : `TAG ${partner.tagCooldownSec.toFixed(1)}s`}
              </span>
            </div>
          </div>

          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-xs border border-[#14151C]/80 bg-[#E2E8F0]">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${Math.round(partner.assistCooldownRatio * 100)}%`,
                marginLeft: align === 'right' ? 'auto' : undefined,
                backgroundColor: partner.assistReady ? '#22C55E' : '#F59E0B',
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Vibrant Comic-Ink Fighting HUD Bar */}
      <div className="mx-auto flex w-full max-w-6xl items-start justify-between gap-3">
        {/* P1 Vitality & Soul Cluster */}
        <div className="flex flex-1 items-start gap-2.5">
          <div
            className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] ${
              f1.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F8FAFC]'
            }`}
            style={{ boxShadow: `3px 3px 0px ${accent1}` }}
          >
            <FighterPortrait id={f1.id} size={44} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-display rounded bg-[#F8FAFC]/90 px-1.5 py-0.2 text-lg font-extrabold tracking-tight text-[#14151C]">
                  {f1.name}
                </span>
                <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-extrabold text-[#F8FAFC]">
                  P1
                </span>
                {f1.angryActive && (
                  <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    ANGRY GREEN
                  </span>
                )}
              </div>
              {/* Round Win Sockets */}
              <div className="flex items-center gap-1.5" aria-label={`Player 1 rounds won: ${hud.roundsWon[0]}`}>
                {Array.from({ length: hud.roundsToWin }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-3.5 w-3.5 rounded-full border-2 border-[#14151C] ${
                      idx < hud.roundsWon[0] ? 'bg-[#FF0000]' : 'bg-[#F8FAFC]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* HP Bar with Delayed Trailing Damage Ghost Bar */}
            <div
              className="relative mt-1 h-5 w-full overflow-hidden rounded-xs border-2 border-[#14151C] bg-[#CBD5E1]"
              style={{ boxShadow: `3px 3px 0px ${accent1}` }}
            >
              <div
                className="absolute inset-y-0 left-0 bg-[#F59E0B]"
                style={{ width: `${(f1.displayHp / f1.maxHp) * 100}%` }}
              />
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${(f1.hp / f1.maxHp) * 100}%`,
                  backgroundColor: cfg1.bodyColor,
                }}
              />
              <span
                className={`font-mono-num absolute inset-y-0 left-2 flex items-center text-[11px] font-extrabold ${
                  cfg1.id === 'white'
                    ? 'text-[#000000]'
                    : 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]'
                }`}
              >
                {f1.hp} / {f1.maxHp}
              </span>
            </div>

            {renderMeters(f1.soul, f1.reflex, f1.reflexActive, f1.burstReady, f1.canSoulBurst, 'left')}
            {renderPartnerStrip(hud.partners[0], 'left')}
          </div>
        </div>

        {/* Center Round Clock & Active Mode/Modifier Strip */}
        <div className="flex shrink-0 flex-col items-center px-2">
          <div className="flex h-13 w-16 flex-col items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#14151C] text-[#F8FAFC] shadow-[3px_3px_0px_#FF0000]">
            <span className="font-mono-num text-2xl font-extrabold leading-none">
              {hud.mode === 'training' ? '∞' : String(Math.max(0, hud.timerSeconds)).padStart(2, '0')}
            </span>
            <span className="mt-0.5 text-[10px] font-extrabold tracking-wider text-[#94A3B8]">
              {hud.mode === 'training' ? 'LAB' : `R${hud.roundNumber}`}
            </span>
          </div>

          {hud.tagTeamEnabled && (
            <div
              data-testid="hud-tag-badge"
              className="mt-1 rounded border-2 border-[#14151C] bg-[#F59E0B] px-2 py-0.5 font-mono-num text-[9px] font-extrabold tracking-wider text-[#14151C] whitespace-nowrap"
            >
              2v2 TAG
            </div>
          )}

          {activeModifierMeta && (
            <div
              className="mt-1 inline-flex items-center gap-1 rounded border-2 border-[#14151C] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white whitespace-nowrap"
              style={{ backgroundColor: activeModifierMeta.accent }}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {activeModifierMeta.shortLabel.toUpperCase()}
            </div>
          )}

          {hud.mode === 'arcade' && currentArcadeBout && (
            <div className="mt-1 rounded border-2 border-[#14151C] bg-[#0000FF] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white whitespace-nowrap">
              STAGE {currentArcadeBout.stageNumber}/{arcadeRun?.bouts.length ?? 5}
            </div>
          )}

          {(hud.mode === 'story' || hud.mode === 'boss_rush') && currentCampaignStage && (
            <div className="mt-1 flex flex-col items-center gap-0.5">
              <div className="rounded border-2 border-[#14151C] bg-[#14151C] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#F8FAFC] whitespace-nowrap">
                {currentCampaignStage.episodeLabel}
                {hud.bossTitle ? ` · ${hud.bossTitle}` : ''}
              </div>
              {hud.bossPhase2Triggered && (
                <div className="rounded border border-[#14151C] bg-[#FF0000] px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-white whitespace-nowrap">
                  PHASE 2 ENRAGED
                </div>
              )}
            </div>
          )}

          {hud.mode === 'vs_ai' && hud.bossTitle && (
            <div className="mt-1 flex flex-col items-center gap-0.5">
              <div className="rounded border-2 border-[#14151C] bg-[#14151C] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#F8FAFC] whitespace-nowrap">
                BOSS · {hud.bossTitle}
              </div>
              {hud.bossPhase2Triggered && (
                <div className="rounded border border-[#14151C] bg-[#FF0000] px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-white whitespace-nowrap">
                  PHASE 2 ENRAGED
                </div>
              )}
            </div>
          )}
        </div>

        {/* P2 Vitality & Soul Cluster */}
        <div className="flex flex-1 flex-row-reverse items-start gap-2.5">
          <div
            className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] ${
              f2.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F8FAFC]'
            }`}
            style={{ boxShadow: `-3px 3px 0px ${accent2}` }}
          >
            <FighterPortrait id={f2.id} size={44} className="-scale-x-100" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-row-reverse items-baseline justify-between gap-2">
              <div className="flex flex-row-reverse items-center gap-1.5">
                <span className="font-display rounded bg-[#F8FAFC]/90 px-1.5 py-0.2 text-lg font-extrabold tracking-tight text-[#14151C]">
                  {f2.name}
                </span>
                <span className="rounded bg-[#FF0000] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {hud.mode === 'local_2p' ? 'P2' : 'CPU'}
                </span>
                {f2.angryActive && (
                  <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    ANGRY GREEN
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5" aria-label={`Player 2 rounds won: ${hud.roundsWon[1]}`}>
                {Array.from({ length: hud.roundsToWin }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-3.5 w-3.5 rounded-full border-2 border-[#14151C] ${
                      idx < hud.roundsWon[1] ? 'bg-[#0000FF]' : 'bg-[#F8FAFC]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div
              className="relative mt-1 h-5 w-full overflow-hidden rounded-xs border-2 border-[#14151C] bg-[#CBD5E1]"
              style={{ boxShadow: `-3px 3px 0px ${accent2}` }}
            >
              <div
                className="absolute inset-y-0 right-0 bg-[#F59E0B]"
                style={{ width: `${(f2.displayHp / f2.maxHp) * 100}%` }}
              />
              <div
                className="absolute inset-y-0 right-0"
                style={{
                  width: `${(f2.hp / f2.maxHp) * 100}%`,
                  backgroundColor: cfg2.bodyColor,
                }}
              />
              <span
                className={`font-mono-num absolute inset-y-0 right-2 flex items-center text-[11px] font-extrabold ${
                  cfg2.id === 'white'
                    ? 'text-[#000000]'
                    : 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]'
                }`}
              >
                {f2.hp} / {f2.maxHp}
              </span>
            </div>

            {renderMeters(f2.soul, f2.reflex, f2.reflexActive, f2.burstReady, f2.canSoulBurst, 'right')}
            {renderPartnerStrip(hud.partners[1], 'right')}
          </div>
        </div>
      </div>

      {/* Transient Non-Intrusive Boss Phase 2 Comic Callout (~1.55s) */}
      {showPhase2Banner && screen === 'playing' && (
        <div
          data-testid="boss-phase2-banner"
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-28 z-20 -translate-x-1/2"
        >
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-5 py-2 text-[#F8FAFC] shadow-[5px_5px_0px_#FF0000]">
            <Zap className="h-5 w-5 shrink-0 text-[#FF0000]" aria-hidden="true" />
            <div className="text-center">
              <div className="font-display text-base font-black tracking-[0.14em] text-[#FFFFFF] leading-none">
                PHASE 2 · OVERDRIVE
              </div>
              {hud.bossTitle && (
                <div className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FCA5A5] leading-none">
                  {hud.bossTitle} — HIGH TEMPO
                </div>
              )}
            </div>
            <Zap className="h-5 w-5 shrink-0 text-[#FF0000]" aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Top-Right Compact Utility Controls */}
      <div
        data-testid="fighting-utility-bar"
        className={`pointer-events-auto fixed right-4 z-20 flex items-center gap-1.5 ${
          hud.tagTeamEnabled ? 'top-40' : 'top-32'
        }`}
      >
        <div className="flex h-9 items-center gap-1 rounded-lg border-2 border-[#14151C] bg-[#F8FAFC] px-2 text-xs font-extrabold text-[#14151C]">
          <Zap className="h-3.5 w-3.5 shrink-0 text-[#FF0000]" aria-hidden="true" />
          <select
            aria-label="Impact Frames frequency"
            tabIndex={-1}
            value={hud.impactFrameFrequency}
            onChange={(e) => {
              e.currentTarget.blur();
              onChangeImpactFrequency(e.target.value as ImpactFrameFrequency);
            }}
            className="bg-transparent text-xs font-extrabold text-[#14151C] focus:outline-none cursor-pointer"
          >
            {IMPACT_FREQUENCY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Impact: {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleHitboxes();
          }}
          title="Toggle Hitbox & Frame-Data Visualizer (H)"
          aria-label="Toggle Hitboxes"
          aria-pressed={hud.showHitboxes}
          className={`flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#14151C] px-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
            hud.showHitboxes
              ? 'bg-[#FF0000] text-white'
              : 'bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0]'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>H</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleTouchControls();
          }}
          title="Toggle On-Screen Touch Controls"
          aria-label="Toggle Touch Controls"
          aria-pressed={touchControlsEnabled}
          className={`flex h-9 items-center gap-1 rounded-lg border-2 border-[#14151C] px-2 text-xs font-extrabold transition-colors cursor-pointer ${
            touchControlsEnabled
              ? 'bg-[#14151C] text-[#F8FAFC]'
              : 'bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0]'
          }`}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Touch</span>
        </button>

        {hud.mode !== 'arcade' && hud.mode !== 'story' && hud.mode !== 'boss_rush' && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTraining();
            }}
            title="Toggle Training Mode"
            aria-label="Toggle Training Mode"
            aria-pressed={hud.mode === 'training'}
            className={`flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#14151C] px-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
              hud.mode === 'training'
                ? 'bg-[#0000FF] text-white'
                : 'bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0]'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Lab</span>
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleControls();
          }}
          title="Controls & Move List"
          aria-label="Show Controls"
          className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          title="Mute / Unmute Audio (M)"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          title="Pause (Esc / P)"
          aria-label="Pause game"
          className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#F8FAFC] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Live Combo Counters with Total Damage & Damage Scaling Indicator */}
      {f1.comboVisible && (
        <div className="fixed left-6 top-44 text-left">
          <div className="font-display ink-outline-text text-5xl font-extrabold italic leading-none text-[#F59E0B]">
            {f1.comboCount} HIT
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="font-mono-num rounded border-2 border-[#14151C] bg-[#F8FAFC] px-2 py-0.5 text-xs font-extrabold text-[#14151C] shadow-[2px_2px_0px_#14151C]">
              {f1.comboDamage} DMG
            </span>
            <span className="font-mono-num rounded border-2 border-[#14151C] bg-[#14151C] px-2 py-0.5 text-[11px] font-extrabold text-[#FDE047]">
              {f1.comboScalingPct <= 45 ? 'MIN 45%' : `${f1.comboScalingPct}% SCALE`}
            </span>
          </div>
        </div>
      )}

      {f2.comboVisible && (
        <div className="fixed right-6 top-44 text-right">
          <div className="font-display ink-outline-text text-5xl font-extrabold italic leading-none text-[#FF0000]">
            {f2.comboCount} HIT
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-1.5">
            <span className="font-mono-num rounded border-2 border-[#14151C] bg-[#14151C] px-2 py-0.5 text-[11px] font-extrabold text-[#FDE047]">
              {f2.comboScalingPct <= 45 ? 'MIN 45%' : `${f2.comboScalingPct}% SCALE`}
            </span>
            <span className="font-mono-num rounded border-2 border-[#14151C] bg-[#F8FAFC] px-2 py-0.5 text-xs font-extrabold text-[#14151C] shadow-[2px_2px_0px_#14151C]">
              {f2.comboDamage} DMG
            </span>
          </div>
        </div>
      )}

      {/* Center Round / FINISH! Announcement Banner */}
      {hud.bannerText && screen === 'playing' && !arcadeBanterOpen && (
        <div className="fixed inset-0 flex flex-col items-center justify-center">
          <div className="font-display ink-outline-text text-6xl font-extrabold italic tracking-tight text-[#F8FAFC] sm:text-7xl">
            {hud.bannerText}
          </div>
          {hud.bannerSubtext && (
            <div className="mt-2 rounded-md border-2 border-[#14151C] bg-[#14151C] px-4 py-1 text-xs font-extrabold tracking-widest text-[#F8FAFC]">
              {hud.bannerSubtext}
            </div>
          )}
          {campaignRun &&
            didCampaignPlayerSwitch(campaignRun) &&
            hud.roundNumber === 1 &&
            hud.roundPhase === 'intro' && (
              <div
                data-testid="hud-now-playing-badge"
                className="mt-3 inline-flex items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] px-3.5 py-1.5 text-[#14151C]"
                style={{ boxShadow: `4px 4px 0px ${accent1}` }}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#14151C] ${
                    f1.id === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                  }`}
                >
                  <FighterPortrait id={f1.id} size={28} />
                </div>
                <span className="font-display text-sm font-extrabold uppercase tracking-wide text-[#14151C]">
                  NOW PLAYING AS: {f1.name.toUpperCase()}
                </span>
              </div>
            )}
        </div>
      )}

      {/* Optional Arcade Pre-Bout Matchup Banter Card (kept if explicitly opened) */}
      {arcadeBanterOpen && screen === 'playing' && currentArcadeBout && (
        <div className="pointer-events-auto fixed inset-0 z-25 flex items-center justify-center bg-[#14151C]/50 p-4">
          <div
            data-testid="arcade-banter-modal"
            className="w-full max-w-2xl rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] p-5 shadow-[6px_6px_0px_#14151C]"
          >
            <div className="flex items-center justify-between border-b-2 border-[#14151C]/15 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono-num rounded bg-[#14151C] px-2 py-0.5 text-xs font-extrabold text-[#F8FAFC]">
                  STAGE {currentArcadeBout.stageNumber} / {arcadeRun?.bouts.length ?? 5}
                </span>
                <span className="font-display text-lg font-extrabold tracking-tight text-[#14151C]">
                  {currentArcadeBout.boutTitle}
                </span>
              </div>
              <span className="text-xs font-bold text-[#475569]">
                {ARENA_OPTIONS.find((a) => a.id === currentArcadeBout.arenaTheme)?.label}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] p-3">
                <FighterPortrait id={f1.id} size={44} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#14151C]">{f1.name}</div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-[#334155]">
                    &ldquo;{currentArcadeBout.p1Line}&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex flex-row-reverse items-start gap-3 rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] p-3 text-right">
                <FighterPortrait id={f2.id} size={44} className="shrink-0 -scale-x-100" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#FF0000]">
                    {f2.name} {currentArcadeBout.isBoss ? '· BOSS' : ''}
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-[#334155]">
                    &ldquo;{currentArcadeBout.p2Line}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold text-[#475569]">
                Press Space / Enter or click to jump straight in
              </span>
              <button
                type="button"
                data-start="true"
                onClick={onDismissArcadeBanter}
                className="font-display rounded-lg border-2 border-[#14151C] bg-[#14151C] px-5 py-2 text-sm font-extrabold text-[#F8FAFC] shadow-[3px_3px_0px_#FF0000] cursor-pointer"
              >
                FIGHT!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Training Mode Compact Lab Toolbar */}
      {hud.mode === 'training' && screen === 'playing' && (
        <div
          data-testid="training-lab-toolbar"
          className={`pointer-events-auto fixed z-20 flex w-max max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#F8FAFC] p-1.5 shadow-[3px_3px_0px_#14151C] ${
            touchControlsEnabled
              ? 'left-4 top-[174px] justify-start'
              : hud.showHitboxes
                ? 'bottom-[96px] left-1/2 -translate-x-1/2'
                : 'bottom-3 left-1/2 -translate-x-1/2'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTrainingReset();
            }}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs font-bold bg-[#14151C] text-white hover:bg-[#27272A] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            Reset [R]
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleInfiniteSoul();
            }}
            className={`rounded px-2 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
              hud.trainingInfiniteSoul ? 'bg-[#F59E0B] text-[#14151C]' : 'bg-[#E2E8F0] text-[#475569]'
            }`}
          >
            Inf Soul
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAutoHeal();
            }}
            className={`rounded px-2 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
              hud.trainingAutoHeal ? 'bg-[#32CD32] text-[#14151C]' : 'bg-[#E2E8F0] text-[#475569]'
            }`}
          >
            Auto HP
          </button>
          <select
            aria-label="Training AI behavior"
            tabIndex={-1}
            value={hud.aiDifficulty}
            onChange={(e) => {
              e.currentTarget.blur();
              onChangeAiDifficulty(e.target.value as AiDifficulty);
            }}
            className="rounded border border-[#14151C] bg-[#FFFFFF] px-1.5 py-1 text-xs font-bold text-[#14151C] cursor-pointer"
          >
            <option value="dummy">AI: Dummy</option>
            <option value="easy">AI: Easy</option>
            <option value="aggressive">AI: Aggressive</option>
          </select>

          <select
            aria-label="Select Arena Stage"
            tabIndex={-1}
            value={hud.arenaTheme}
            onChange={(e) => {
              e.currentTarget.blur();
              onChangeArenaTheme(e.target.value as ArenaTheme);
            }}
            className="rounded border border-[#14151C] bg-[#FFFFFF] px-1.5 py-1 text-xs font-bold text-[#14151C] cursor-pointer"
          >
            {ARENA_OPTIONS.map((a) => (
              <option key={a.id} value={a.id}>
                Stage: {a.label}
              </option>
            ))}
          </select>

          {onChangeArenaTime && (
            <select
              aria-label="Select Arena Time of Day"
              tabIndex={-1}
              value={hud.arenaTimeOfDay}
              onChange={(e) => {
                e.currentTarget.blur();
                onChangeArenaTime(e.target.value as ArenaTimeOfDay);
              }}
              className="rounded border border-[#14151C] bg-[#FFFFFF] px-1.5 py-1 text-xs font-bold text-[#14151C] cursor-pointer"
            >
              {ARENA_TIME_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Time: {opt.label}
                </option>
              ))}
            </select>
          )}

          {onChangeArenaWeather && (
            <select
              aria-label="Select Arena Weather"
              tabIndex={-1}
              disabled={isIndoorArena(hud.arenaTheme)}
              value={hud.arenaWeather}
              onChange={(e) => {
                e.currentTarget.blur();
                onChangeArenaWeather(e.target.value as ArenaWeather);
              }}
              className="rounded border border-[#14151C] bg-[#FFFFFF] px-1.5 py-1 text-xs font-bold text-[#14151C] disabled:opacity-55 cursor-pointer"
            >
              {ARENA_WEATHER_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isIndoorArena(hud.arenaTheme) ? 'Indoor: Dry' : `Weather: ${opt.label}`}
                </option>
              ))}
            </select>
          )}

          {/* 5-step Impact Frames slider right inside the Lab bar */}
          <label className="flex items-center gap-1.5 rounded border border-[#14151C]/35 bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-extrabold text-[#14151C]">
            <span className="whitespace-nowrap">Impact</span>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              tabIndex={-1}
              aria-label="Impact Frames slider"
              value={impactStepIndex}
              onChange={(e) => {
                const idx = Number(e.target.value);
                const picked = IMPACT_FREQUENCY_OPTIONS[idx];
                if (picked) onChangeImpactFrequency(picked.id);
                e.currentTarget.blur();
              }}
              className="w-16 accent-[#FF0000] cursor-pointer"
            />
            <span className="min-w-[58px] text-[11px] font-extrabold text-[#FF0000] whitespace-nowrap">
              {IMPACT_FREQUENCY_OPTIONS[impactStepIndex]?.shortLabel}
            </span>
          </label>
        </div>
      )}

      {/* Controls & Move List Modal */}
      {showControlsModal && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/60 p-4">
          <div className="w-full max-w-2xl rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] p-6 shadow-[6px_6px_0px_#14151C]">
            <div className="flex items-center justify-between border-b-2 border-[#14151C]/15 pb-3">
              <h2 className="font-display text-2xl font-extrabold text-[#14151C]">
                Controls &amp; Combat System
              </h2>
              <button
                type="button"
                onClick={onToggleControls}
                className="rounded-lg border-2 border-[#14151C] bg-[#14151C] px-3 py-1 text-xs font-bold text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <h3 className="font-extrabold text-[#14151C]">Player 1 Controls</h3>
                <ul className="mt-2 space-y-1.5 text-[#334155]">
                  <li><strong className="text-[#14151C]">A / D</strong> — Move · <strong className="text-[#14151C]">W / Space</strong> — Jump / Double-Jump</li>
                  <li><strong className="text-[#14151C]">S</strong> — Crouch / Fast-Fall / Drop Platform</li>
                  <li><strong className="text-[#14151C]">J</strong> — Light / 4-Hit Auto-Combo / Throw Stage Prop (Air Down+J = Pogo!)</li>
                  <li><strong className="text-[#14151C]">K</strong> — Heavy Strike (Overhead / Sweep / Launcher)</li>
                  <li><strong className="text-[#14151C]">L</strong> — Directional Special (25 Soul)</li>
                  <li><strong className="text-[#14151C]">I</strong> (or K+L) — EX Overdrive Special (50 Soul)</li>
                  <li><strong className="text-[#14151C]">Shift</strong> — Ground / Air Dash (Ghost Afterimage)</li>
                  <li><strong className="text-[#14151C]">U</strong> — Block / Perfect Parry (Parry thrown props back!)</li>
                  <li><strong className="text-[#14151C]">O</strong> — Hold Colour-Rush Slow-Mo (Drains Flow Gauge)</li>
                  <li><strong className="text-[#14151C]">U + L</strong> or <strong className="text-[#14151C]">B</strong> — Emergency Ink Burst (Escape Hitstun!)</li>
                  <li><strong className="text-[#14151C]">T</strong> — Taunt (+8 Soul &amp; Mindgame Bait)</li>
                  <li><strong className="text-[#14151C]">E</strong> — Call Assist Partner (2v2 Tag Mode) · <strong className="text-[#14151C]">Q</strong> — Quick-Tag Swap</li>
                </ul>
              </div>
              <div>
                <h3 className="font-extrabold text-[#14151C]">Player 2 (Local 2P) &amp; Mechanics</h3>
                <ul className="mt-2 space-y-1.5 text-[#334155]">
                  <li><strong className="text-[#14151C]">Arrows</strong> — Move / Jump / Crouch</li>
                  <li><strong className="text-[#14151C]">Numpad 1 / ,</strong> — Light / Auto-Combo / Throw · <strong className="text-[#14151C]">Numpad 2 / .</strong> — Heavy</li>
                  <li><strong className="text-[#14151C]">Numpad 3 / /</strong> — Special · <strong className="text-[#14151C]">Numpad 4 / ;</strong> — EX</li>
                  <li><strong className="text-[#14151C]">Numpad 5 / &apos;</strong> — Dash · <strong className="text-[#14151C]">Numpad 6 / [</strong> — Block/Parry</li>
                  <li><strong className="text-[#14151C]">Numpad 0 / ]</strong> — Slow-Mo · <strong className="text-[#14151C]">Numpad 8 / -</strong> — Ink Burst</li>
                  <li><strong className="text-[#14151C]">Numpad 7 / \</strong> — Taunt · <strong className="text-[#14151C]">Numpad 9 / =</strong> — Assist · <strong className="text-[#14151C]">Numpad * / Backspace</strong> — Tag Swap</li>
                  <li className="pt-1 font-semibold text-[#14151C]">
                    Tap Light (J) repeatedly for an effortless 4-hit Auto-Combo, or cancel into Heavy → Special / EX! Pick up dropped stage props with J and parry them back with U!
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#14151C]/15 pt-3 text-xs">
              <span className="font-bold text-[#334155]">On-Screen Touch Controls (Optional)</span>
              <button
                type="button"
                onClick={onToggleTouchControls}
                className={`rounded-lg border-2 border-[#14151C] px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  touchControlsEnabled ? 'bg-[#14151C] text-white' : 'bg-[#E2E8F0] text-[#14151C]'
                }`}
              >
                {touchControlsEnabled ? 'Touch Controls: ON' : 'Touch Controls: OFF'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {screen === 'paused' && !showControlsModal && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/60 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] text-center shadow-[6px_6px_0px_#14151C]">
            <div className="bg-[#14151C] px-5 py-3 text-[#F8FAFC]">
              <h2 className="font-display text-2xl font-extrabold tracking-tight">PAUSED</h2>
              <p className="mt-0.5 text-xs font-semibold text-[#94A3B8]">
                {f1.name} vs {f2.name} · Round {hud.roundNumber}
                {hud.mode === 'arcade' && currentArcadeBout
                  ? ` · Stage ${currentArcadeBout.stageNumber}/${arcadeRun?.bouts.length ?? 5}`
                  : ''}
              </p>
            </div>
            <div className="p-5">
              <div className="space-y-2 rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] p-3 text-left">
                <label className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#14151C]">
                  <span>Impact Frames</span>
                  <select
                    aria-label="Pause Impact Frames selector"
                    value={hud.impactFrameFrequency}
                    onChange={(e) => onChangeImpactFrequency(e.target.value as ImpactFrameFrequency)}
                    className="rounded border border-[#14151C] bg-[#F8FAFC] px-2 py-1 text-xs font-bold cursor-pointer"
                  >
                    {IMPACT_FREQUENCY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#14151C]">
                  <span>Stage Arena</span>
                  <select
                    aria-label="Pause Stage selector"
                    value={hud.arenaTheme}
                    onChange={(e) => onChangeArenaTheme(e.target.value as ArenaTheme)}
                    className="rounded border border-[#14151C] bg-[#F8FAFC] px-2 py-1 text-xs font-bold cursor-pointer"
                  >
                    {ARENA_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </label>
                {onChangeArenaTime && (
                  <label className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#14151C]">
                    <span>Time of Day</span>
                    <select
                      aria-label="Pause Time selector"
                      value={hud.arenaTimeOfDay}
                      onChange={(e) => onChangeArenaTime(e.target.value as ArenaTimeOfDay)}
                      className="rounded border border-[#14151C] bg-[#F8FAFC] px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      {ARENA_TIME_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {onChangeArenaWeather && (
                  <label className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#14151C]">
                    <span>Weather</span>
                    <select
                      aria-label="Pause Weather selector"
                      disabled={isIndoorArena(hud.arenaTheme)}
                      value={hud.arenaWeather}
                      onChange={(e) => onChangeArenaWeather(e.target.value as ArenaWeather)}
                      className="rounded border border-[#14151C] bg-[#F8FAFC] px-2 py-1 text-xs font-bold disabled:opacity-55 cursor-pointer"
                    >
                      {ARENA_WEATHER_OPTIONS.filter((o) => o.id !== 'auto').map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {isIndoorArena(hud.arenaTheme) ? 'Indoor (Dry)' : opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="flex items-center justify-between gap-2 pt-1 text-xs font-extrabold text-[#14151C]">
                  <span>Touch Controls</span>
                  <button
                    type="button"
                    onClick={onToggleTouchControls}
                    className={`rounded border border-[#14151C] px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      touchControlsEnabled ? 'bg-[#14151C] text-white' : 'bg-[#F8FAFC] text-[#14151C]'
                    }`}
                  >
                    {touchControlsEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onResume}
                  className="rounded-lg border-2 border-[#14151C] bg-[#14151C] py-2.5 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] hover:bg-[#27272A] cursor-pointer"
                >
                  Resume Fight
                </button>
                {hasExplorationReturn && onReturnToExploration && (
                  <button
                    type="button"
                    data-testid="spar-return-exploration-pause-btn"
                    onClick={onReturnToExploration}
                    className="rounded-lg border-2 border-[#14151C] bg-[#32CD32] py-2.5 text-sm font-extrabold text-[#14151C] shadow-[3px_3px_0px_#14151C] hover:bg-[#22C55E] cursor-pointer"
                  >
                    {storySparReturnLabel ?? 'Return to Free Roam'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRematch}
                  className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] py-2 text-sm font-extrabold text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  Restart Match
                </button>
                <button
                  type="button"
                  onClick={onToggleControls}
                  className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] py-2 text-sm font-extrabold text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  Controls &amp; Move List
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onReturnToSelect}
                    className="rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] py-2 text-xs font-extrabold text-[#14151C] hover:bg-[#CBD5E1] cursor-pointer"
                  >
                    Fighter Select
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToTitle}
                    className="rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] py-2 text-xs font-extrabold text-[#14151C] hover:bg-[#CBD5E1] cursor-pointer"
                  >
                    Title Screen
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Match Over / Story & Boss Rush Summary / Arcade Summary Modal */}
      {screen === 'gameover' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/65 p-4">
          {(hud.mode === 'story' || hud.mode === 'boss_rush') && campaignRun ? (() => {
            const completedStage = campaignRun.stages[campaignRun.lastCompletedStageIndex];
            const summaryHeroId = completedStage?.playerId ?? campaignRun.playerId;
            const switchesNext =
              !campaignRun.cleared &&
              !campaignRun.failed &&
              !!currentCampaignStage &&
              currentCampaignStage.playerId !== summaryHeroId;
            return (
            <div
              data-testid="campaign-summary-modal"
              className="w-full max-w-lg overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] text-center shadow-[6px_6px_0px_#14151C]"
            >
              <div className="bg-[#14151C] px-6 py-3 text-[#F8FAFC]">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  {campaignRun.routeTitle}
                </div>
                <h2 className="font-display mt-0.5 text-2xl font-extrabold">
                  {campaignRun.cleared
                    ? campaignRun.variant === 'boss_rush'
                      ? 'BOSS RUSH CONQUERED!'
                      : campaignRun.variant === 'ensemble_story'
                        ? 'ALL-CAST STORY CLEAR!'
                        : 'STORY ROUTE CLEAR!'
                    : campaignRun.failed
                    ? campaignRun.variant === 'boss_rush'
                      ? 'BOSS RUSH DEFEAT'
                      : 'EPISODE DEFEAT'
                    : campaignRun.variant === 'boss_rush'
                    ? `BOSS ${campaignRun.stagesCleared} DEFEATED!`
                    : `STAGE ${campaignRun.stagesCleared} CLEAR!`}
                </h2>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-center gap-3">
                  {campaignRun.cleared && <Trophy className="h-9 w-9 text-[#F59E0B]" />}
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-xl border-2 border-[#14151C] ${
                      summaryHeroId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <FighterPortrait
                      id={summaryHeroId}
                      size={70}
                      variant="full"
                      emotion={campaignRun.cleared ? 'excited' : campaignRun.failed ? 'nervous' : 'smug'}
                    />
                  </div>
                </div>

                <p className="font-mono-num mt-2 text-xs font-bold text-[#475569]">
                  {campaignRun.variant === 'boss_rush'
                    ? `Bosses Defeated: ${campaignRun.bossesDefeated} / ${campaignRun.stages.length}`
                    : `Stages Cleared: ${campaignRun.stagesCleared} / ${campaignRun.stages.length} · Bosses: ${campaignRun.bossesDefeated}`}
                  {!campaignRun.cleared && !campaignRun.failed && currentCampaignStage
                    ? ` · Next: ${FIGHTERS[currentCampaignStage.opponentId].name}`
                    : ''}
                </p>

                {switchesNext && currentCampaignStage && (
                  <div
                    data-testid="next-stage-switch-banner"
                    className="mt-2.5 inline-flex items-center gap-2 rounded-lg border-2 border-[#14151C] bg-[#FEFCE8] px-3 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#F97316]"
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#14151C]/40 ${
                        currentCampaignStage.playerId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#FFFFFF]'
                      }`}
                    >
                      <FighterPortrait id={currentCampaignStage.playerId} size={24} />
                    </div>
                    <span>
                      NEXT STAGE — NOW PLAYING AS:{' '}
                      {FIGHTERS[currentCampaignStage.playerId].name.toUpperCase()}
                    </span>
                  </div>
                )}

                <MedalStrip medals={matchMedals} />

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#14151C]/12 py-3 text-center sm:grid-cols-5">
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-base font-extrabold text-[#14151C]">
                      {campaignRun.totalDamageDealt}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Total DMG</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-base font-extrabold text-[#14151C]">
                      {campaignRun.highestCombo}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Max Combo</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-base font-extrabold text-[#14151C]">
                      {campaignRun.totalParries}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Parries</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-base font-extrabold text-[#FF0000]">
                      {campaignRun.totalExLanded}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">EX Landed</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-base font-extrabold text-[#0284C7]">
                      {campaignRun.totalBursts}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Bursts</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {!campaignRun.cleared && !campaignRun.failed ? (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onNextCampaignStage}
                      className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#14151C] py-3 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] cursor-pointer"
                    >
                      {switchesNext && currentCampaignStage
                        ? `Switch to ${FIGHTERS[currentCampaignStage.playerId].name} →`
                        : campaignRun.variant === 'boss_rush'
                          ? 'Next Boss →'
                          : 'Next Episode →'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onRematch}
                      className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#14151C] py-3 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] cursor-pointer"
                    >
                      {campaignRun.variant === 'boss_rush'
                        ? 'Replay Boss Rush'
                        : campaignRun.variant === 'ensemble_story'
                          ? 'Replay All-Cast Story'
                          : 'Replay Story'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onReturnToSelect}
                    className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToTitle}
                    className="rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Title
                  </button>
                </div>
              </div>
            </div>
            );
          })() : hud.mode === 'arcade' && arcadeRun ? (
            <div
              data-testid="arcade-summary-modal"
              className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] text-center shadow-[6px_6px_0px_#0000FF]"
            >
              <div className="bg-[#14151C] px-6 py-3 text-[#F8FAFC]">
                <h2 className="font-display text-2xl font-extrabold">
                  {arcadeRun.cleared
                    ? 'ARCADE CLEAR!'
                    : arcadeRun.failed
                    ? 'ARCADE RUN OVER'
                    : `STAGE ${arcadeRun.stagesCleared} CLEARED!`}
                </h2>
                <p className="font-mono-num mt-0.5 text-xs font-bold text-[#94A3B8]">
                  Stages Cleared: {arcadeRun.stagesCleared} / {arcadeRun.bouts.length}
                  {!arcadeRun.cleared && !arcadeRun.failed && currentArcadeBout
                    ? ` · Next: ${FIGHTERS[currentArcadeBout.opponentId].name}`
                    : ''}
                </p>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-center gap-3">
                  {arcadeRun.cleared && <Trophy className="h-9 w-9 text-[#F59E0B]" />}
                  <div
                    className={`flex h-18 w-18 items-center justify-center rounded-xl border-2 border-[#14151C] ${
                      arcadeRun.playerId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <FighterPortrait id={arcadeRun.playerId} size={64} />
                  </div>
                </div>

                <MedalStrip medals={matchMedals} />

                <div className="mt-4 grid grid-cols-2 gap-2 border-y border-[#14151C]/12 py-3 text-center sm:grid-cols-4">
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {arcadeRun.totalDamageDealt}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Total DMG</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {arcadeRun.highestCombo}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Best Combo</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {arcadeRun.totalParries}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Parries</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#FF0000]">
                      {arcadeRun.totalExLanded}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">EX Landed</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {!arcadeRun.cleared && !arcadeRun.failed ? (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onNextArcadeStage}
                      className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#14151C] py-3 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] cursor-pointer"
                    >
                      Next Opponent →
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onRematch}
                      className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#14151C] py-3 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] cursor-pointer"
                    >
                      Retry Arcade
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onReturnToSelect}
                    className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToTitle}
                    className="rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Title
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] text-center shadow-[6px_6px_0px_#14151C]">
              <div className="bg-[#14151C] px-6 py-3 text-[#F8FAFC]">
                <h2 className="font-display text-2xl font-extrabold">
                  {hud.winnerSlot === 1 ? f2.name.toUpperCase() : f1.name.toUpperCase()} WINS!
                </h2>
                <p className="font-mono-num mt-0.5 text-xs font-bold text-[#94A3B8]">
                  Final Score {hud.roundsWon[0]} – {hud.roundsWon[1]}
                  {activeModifierMeta ? ` · ${activeModifierMeta.label}` : ''}
                </p>
              </div>

              <div className="p-5">
                <div className="flex justify-center">
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-xl border-2 border-[#14151C] ${
                      (hud.winnerSlot === 1 ? f2.id : f1.id) === 'white'
                        ? 'bg-[#CBD5E1]'
                        : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <FighterPortrait
                      id={hud.winnerSlot === 1 ? f2.id : f1.id}
                      size={68}
                      variant="full"
                      emotion="excited"
                    />
                  </div>
                </div>

                <MedalStrip medals={matchMedals} />

                {/* Post-Match Combat Summary */}
                <div className="mt-4 grid grid-cols-2 gap-2 border-y border-[#14151C]/12 py-3 text-center sm:grid-cols-4">
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {Math.max(f1.stats.maxCombo, f2.stats.maxCombo)}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Max Combo</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {hud.winnerSlot === 1 ? f2.stats.damageDealt : f1.stats.damageDealt}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Winner DMG</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#14151C]">
                      {f1.stats.parries + f2.stats.parries}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">Parries</div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/15 bg-[#FFFFFF] px-2 py-2">
                    <div className="font-mono-num text-lg font-extrabold text-[#FF0000]">
                      {f1.stats.exLanded + f2.stats.exLanded}
                    </div>
                    <div className="text-[10px] font-bold text-[#475569]">EX Landed</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {hasExplorationReturn && onReturnToExploration && (
                    <button
                      type="button"
                      data-testid="spar-return-exploration-btn"
                      onClick={onReturnToExploration}
                      className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#32CD32] px-4 py-3 text-sm font-extrabold text-[#14151C] shadow-[3px_3px_0px_#14151C] hover:bg-[#22C55E] cursor-pointer whitespace-nowrap"
                    >
                      {storySparReturnLabel ?? 'Return to Free Roam'}
                    </button>
                  )}
                  <button
                    type="button"
                    data-start="true"
                    onClick={onRematch}
                    className="flex-1 rounded-lg border-2 border-[#14151C] bg-[#14151C] py-3 text-sm font-extrabold text-white shadow-[3px_3px_0px_#FF0000] cursor-pointer whitespace-nowrap"
                  >
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToSelect}
                    className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToTitle}
                    className="rounded-lg border-2 border-[#14151C] bg-[#E2E8F0] px-4 py-3 text-sm font-extrabold text-[#14151C] cursor-pointer"
                  >
                    Title
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional On-Screen Touch Controls */}
      {touchControlsEnabled &&
        screen === 'playing' &&
        !showControlsModal &&
        !arcadeBanterOpen && (
          <TouchControls onPress={onTouchPress} onRelease={onTouchRelease} />
        )}
    </div>
  );
};
