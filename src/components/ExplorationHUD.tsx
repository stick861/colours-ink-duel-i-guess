import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Bus,
  Car,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Compass,
  FastForward,
  Film,
  Gift,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  Moon,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wind,
  X,
} from 'lucide-react';
import { getWeatherShortLabel } from '../engine/arenaAtmosphere';
import type { VoiceBlipTriggerOptions } from '../engine/soundscape';
import { ArenaWeather, FighterId } from '../engine/types';
import type { TimeOfDayPeriod } from '../exploration/worldTime';
import {
  getColouriteById,
  PLAYABLE_EXPLORATION_FIGHTERS,
} from '../exploration/colourites';
import {
  formatActivityTimeMs,
  formatMedalLabel,
} from '../exploration/activities';
import {
  CAR_FAST_TRAVEL_ZONES,
  getDefaultCarFastTravelZoneForArea,
  getTransitDestinations,
  isCurrentTransitStop,
} from '../exploration/engine';
import { formatPounds } from '../exploration/fieldGuide';
import { getCharacterExplorationPerk } from '../exploration/perks';
import {
  ALL_STORY_MISSIONS,
  ALL_STORY_SIDE_MISSIONS,
  buildDialogueTypewriterKey,
  findStoryMissionById,
  getStoryActByNumber,
  STORY_ACTS,
  STORY_DIFFICULTY_OPTIONS,
  TOTAL_CAMPAIGN_MISSIONS,
} from '../exploration/story';
import {
  AreaId,
  CarFastTravelZoneId,
  ClawMachineMode,
  ExplorationHudSnapshot,
  KeepsakeId,
  MinimapZoomMode,
  PlushieId,
  SnackId,
  StoryDifficulty,
  StoryMissionId,
  WorldMapLocationId,
} from '../exploration/types';
import { ArcadeHighScoreBoardModal } from './ArcadeHighScoreBoardModal';
import { ClawMachineModal } from './ClawMachineModal';
import { ColouritePortrait } from './ColouritePortrait';
import { ExplorationMinimap } from './ExplorationMinimap';
import { ExplorationShopModal } from './ExplorationShopModal';
import { FieldGuidePanel } from './FieldGuidePanel';
import { KeepsakeShelfModal } from './KeepsakeShelfModal';
import { PoliceCaseBoardModal } from './PoliceCaseBoardModal';
import { PostGameTheaterModal } from './PostGameTheaterModal';
import { WorldMapModal } from './WorldMapModal';
import {
  POST_GAME_KEEPSAKE_BY_ID,
  PostGameBossId,
  PostGameKeepsakeId,
  WAFFLE_CUP_SPRINT_COURSE,
} from '../exploration/postGame';

const LIGHT_BADGE_COLORS = new Set([
  '#00F08A',
  '#F59E0B',
  '#E2E8F0',
  '#F8FAFC',
  '#FACC15',
  '#94A3B8',
  '#06B6D4',
  '#F97316',
  '#32CD32',
  '#22C55E',
  '#EAB308',
  '#38D9C5',
  '#FF7F6B',
]);

function getSpeakerAccent(color: string): string {
  const upper = color.toUpperCase();
  if (upper === '#F8FAFC' || upper === '#E2E8F0' || upper === '#FFFFFF') {
    return '#0284C7';
  }
  return color;
}

function formatBranchModifier(mod: string | null | undefined): string | null {
  switch (mod) {
    case 'hyper_flow':
      return 'Hyper Flow';
    case 'prop_frenzy':
      return 'Prop Frenzy';
    case 'low_gravity':
      return 'Low Gravity';
    case 'standard':
      return 'Standard';
    default:
      return null;
  }
}

interface ExplorationHUDProps {
  hud: ExplorationHudSnapshot;
  paused: boolean;
  onPause: () => void;
  onResume: () => void;
  onResetPosition: () => void;
  onReturnToTitle: () => void;
  onDismissNotice: () => void;
  onTriggerInteract: () => void;
  onSelectTransitStop: (stopId: string) => void;
  onCloseFastTravel: () => void;
  onOpenCharacterSwitcher: () => void;
  onCloseCharacterSwitcher: () => void;
  onSwitchAvatar: (avatarId: FighterId) => void;
  onAdvanceDialogue: () => void;
  onCloseDialogue: () => void;
  onStartQuickSpar: (opponentId: FighterId) => void;
  onSelectEncounterChoice: (choiceId: string) => void;
  onCloseEncounter: () => void;
  // Phase 8 & 10: Story Theater, Choice, Handoff, Mission Switch & Journal controls
  onAdvanceStoryBeat: () => void;
  onSelectStoryChoice: (choiceId: string) => void;
  onHandoffStoryStepLead: () => void;
  onSkipStoryScene: () => void;
  onReplayStoryScene: () => void;
  onToggleStoryAuto: () => void;
  onBeginStoryMission: (missionId: StoryMissionId) => void;
  onOpenStoryJournal: () => void;
  onCloseStoryJournal: () => void;
  onOpenWorldMap: () => void;
  onCloseWorldMap: () => void;
  onClosePoliceCaseBoard: () => void;
  onCloseArcadeHighScoreBoard: () => void;
  onBuyKeepsake: (keepsakeId: KeepsakeId) => void;
  onBuySnack: (snackId: SnackId) => void;
  onCloseShop: () => void;
  onResolveClawAttempt: (attempt: {
    mode: ClawMachineMode;
    plushieId: PlushieId;
    caught: boolean;
  }) => {
    chargedPounds: number;
    newlyOwned: boolean;
    reason?: string;
  };
  onCloseClawMachine: () => void;
  onCloseKeepsakeShelf: () => void;
  onGiftSnack: (snackId: SnackId) => void;
  onSetDestination: (locationId: WorldMapLocationId) => void;
  onSetAreaDestination?: (areaId: AreaId) => void;
  onSetPointDestination?: (x: number, y: number, label: string) => void;
  onClearDestination: () => void;
  minimapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  minimapZoom: MinimapZoomMode;
  onToggleMinimapZoom: () => void;
  onResetStoryProgress: () => void;
  onSetStoryDifficulty: (difficulty: StoryDifficulty) => void;
  onToggleSandboxUnlockAll?: (enabled: boolean) => void;
  onRetryChase: () => void;
  onRestartActivity?: () => void;
  onCancelActivity?: () => void;
  onAcceptOrCompleteErrand?: () => void;
  onCloseDiscovery?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  onVoiceBlip?: (opts: VoiceBlipTriggerOptions) => void;
  onCommsStatic?: (channel: 'radio' | 'intercom') => void;
  onOpenPostGameTheater?: () => void;
  onClosePostGameTheater?: () => void;
  onLaunchBossRematch?: (bossId: PostGameBossId, difficulty: StoryDifficulty) => void;
  onLaunchTheaterCutscene?: (sceneId: string) => void;
  onStartWaffleCupSprint?: () => void;
  onCancelWaffleCupSprint?: () => void;
  onEquipPostGameBadge?: (badgeId: PostGameKeepsakeId | null) => void;
  onSetWorldWeatherOverride?: (weather: ArenaWeather | null) => void;
  onSetWorldTimePeriod?: (period: TimeOfDayPeriod) => void;
}

export const ExplorationHUD: React.FC<ExplorationHUDProps> = ({
  hud,
  paused,
  onPause,
  onResume,
  onResetPosition,
  onReturnToTitle,
  onDismissNotice,
  onTriggerInteract,
  onSelectTransitStop,
  onCloseFastTravel,
  onOpenCharacterSwitcher,
  onCloseCharacterSwitcher,
  onSwitchAvatar,
  onAdvanceDialogue,
  onCloseDialogue,
  onStartQuickSpar,
  onSelectEncounterChoice,
  onCloseEncounter,
  onAdvanceStoryBeat,
  onSelectStoryChoice,
  onHandoffStoryStepLead,
  onSkipStoryScene,
  onReplayStoryScene,
  onToggleStoryAuto,
  onBeginStoryMission,
  onOpenStoryJournal,
  onCloseStoryJournal,
  onOpenWorldMap,
  onCloseWorldMap,
  onClosePoliceCaseBoard,
  onCloseArcadeHighScoreBoard,
  onBuyKeepsake,
  onBuySnack,
  onCloseShop,
  onResolveClawAttempt,
  onCloseClawMachine,
  onCloseKeepsakeShelf,
  onGiftSnack,
  onSetDestination,
  onSetAreaDestination,
  onSetPointDestination,
  onClearDestination,
  minimapCanvasRef,
  minimapZoom,
  onToggleMinimapZoom,
  onResetStoryProgress,
  onSetStoryDifficulty,
  onToggleSandboxUnlockAll,
  onRetryChase,
  onRestartActivity,
  onCancelActivity,
  onAcceptOrCompleteErrand,
  onCloseDiscovery,
  muted = false,
  onToggleMute,
  onVoiceBlip,
  onCommsStatic,
  onOpenPostGameTheater,
  onClosePostGameTheater,
  onLaunchBossRematch,
  onLaunchTheaterCutscene,
  onStartWaffleCupSprint,
  onCancelWaffleCupSprint,
  onEquipPostGameBadge,
  onSetWorldWeatherOverride,
  onSetWorldTimePeriod,
}) => {
  const activeTransitMode = hud.transitMode ?? 'car';
  const isBusTransit = activeTransitMode === 'bus';
  const transitDestinations = getTransitDestinations(activeTransitMode);
  const activeDialogue = hud.activeDialogue;
  const activeEncounter = hud.activeEncounterModal;
  const activeDiscovery = hud.activeDiscovery;
  const activeStoryScene = hud.story.activeScene;
  const activeChase = hud.story.activeChase;
  const activeLine = activeDialogue
    ? activeDialogue.lines[activeDialogue.lineIndex] ?? activeDialogue.lines[0]
    : null;
  const isLastDialogueLine = activeDialogue
    ? activeDialogue.lineIndex >= activeDialogue.lines.length - 1
    : false;
  const isLastStoryBeat = activeStoryScene
    ? !activeStoryScene.hasMoreIncludedBeats &&
      activeStoryScene.choiceBranchRemaining === 0
    : false;

  const [confirmStoryReset, setConfirmStoryReset] = useState(false);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [journalTab, setJournalTab] = useState<'campaign' | 'field_guide'>('campaign');
  const [carZoneTab, setCarZoneTab] = useState<CarFastTravelZoneId>(() =>
    getDefaultCarFastTravelZoneForArea(hud.areaId)
  );

  useEffect(() => {
    if (!hud.story.journalOpen) {
      setConfirmStoryReset(false);
    }
  }, [hud.story.journalOpen]);

  useEffect(() => {
    if (hud.fastTravelOpen && hud.transitMode !== 'bus') {
      setCarZoneTab(getDefaultCarFastTravelZoneForArea(hud.areaId));
    }
  }, [hud.fastTravelOpen, hud.transitMode, hud.areaId]);

  useEffect(() => {
    if (!hud.fastTravelOpen || paused || hud.transitMode === 'bus') return;
    const carStops = getTransitDestinations('car');
    const zoneStops = carStops.filter(
      (d) => (d.carZoneId ?? 'oak_school') === carZoneTab
    );
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        const curIdx = CAR_FAST_TRAVEL_ZONES.findIndex((z) => z.id === carZoneTab);
        const nextIdx = (curIdx + 1) % CAR_FAST_TRAVEL_ZONES.length;
        setCarZoneTab(CAR_FAST_TRAVEL_ZONES[nextIdx].id);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        const curIdx = CAR_FAST_TRAVEL_ZONES.findIndex((z) => z.id === carZoneTab);
        const prevIdx =
          (curIdx - 1 + CAR_FAST_TRAVEL_ZONES.length) % CAR_FAST_TRAVEL_ZONES.length;
        setCarZoneTab(CAR_FAST_TRAVEL_ZONES[prevIdx].id);
      } else if (/^Digit[1-9]$/.test(e.code)) {
        const idx = Number.parseInt(e.code.replace('Digit', ''), 10) - 1;
        const picked = zoneStops[idx];
        if (picked && !isCurrentTransitStop(hud.areaId, hud.playerX, picked)) {
          e.preventDefault();
          onSelectTransitStop(picked.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hud.fastTravelOpen,
    hud.transitMode,
    hud.areaId,
    hud.playerX,
    paused,
    carZoneTab,
    onSelectTransitStop,
  ]);

  const handleOpenCampaignJournal = useCallback(() => {
    setJournalTab('campaign');
    onOpenStoryJournal();
  }, [onOpenStoryJournal]);

  const handleOpenFieldGuide = useCallback(() => {
    setJournalTab('field_guide');
    onOpenStoryJournal();
  }, [onOpenStoryJournal]);

  const anyModalOpen =
    paused ||
    hud.fastTravelOpen ||
    hud.characterSwitcherOpen ||
    hud.worldMapOpen ||
    hud.policeCaseBoardOpen ||
    hud.arcadeHighScoreBoardOpen ||
    hud.activeShopId !== null ||
    hud.clawMachineOpen ||
    hud.keepsakeShelfOpen ||
    hud.postGameTheaterOpen ||
    hud.story.journalOpen ||
    activeStoryScene !== null ||
    activeDialogue !== null ||
    activeDiscovery !== null ||
    activeEncounter !== null;

  const fullDialogueText = activeStoryScene
    ? activeStoryScene.beat.line
    : activeLine
      ? activeLine.text
      : activeEncounter
        ? activeEncounter.resolvedOutcome
          ? activeEncounter.resolvedOutcome.text
          : activeEncounter.introText
        : '';

  const isStorySceneActive = activeStoryScene !== null;
  const dialogueLineKey = buildDialogueTypewriterKey({
    storySceneId: activeStoryScene?.sceneId ?? null,
    storyBeatIndex: activeStoryScene?.beatIndex ?? null,
    storyChoiceId: activeStoryScene?.selectedChoiceId ?? null,
    storyChoiceIndex: activeStoryScene?.choiceResponseIndex ?? null,
    encounterId: activeEncounter?.id ?? null,
    encounterStageIndex: activeEncounter ? activeEncounter.stageNumber - 1 : null,
    encounterOutcomeChoiceId: activeEncounter?.resolvedOutcome?.choiceId ?? null,
    npcId: activeDialogue && activeLine ? activeDialogue.npcId : null,
    npcLineIndex: activeDialogue && activeLine ? activeDialogue.lineIndex : null,
  });

  const [revealedChars, setRevealedChars] = useState(0);
  const voiceBlipRef = React.useRef(onVoiceBlip);
  const commsStaticRef = React.useRef(onCommsStatic);
  voiceBlipRef.current = onVoiceBlip;
  commsStaticRef.current = onCommsStatic;

  const activeSpeakerId = activeStoryScene
    ? activeStoryScene.beat.speakerId
    : activeDialogue
      ? activeDialogue.npcId
      : activeEncounter
        ? activeEncounter.speakerName
        : null;
  const activeDelivery = activeStoryScene?.beat.delivery;
  const activeIsIntercom = activeStoryScene?.beat.isIntercom;
  const activeEmotion = activeStoryScene?.beat.emotion;

  useEffect(() => {
    if (!dialogueLineKey || paused) {
      setRevealedChars(0);
      return;
    }

    // Play a subtle radio/intercom static burst once at the start of remote comms beats
    if (
      isStorySceneActive &&
      (activeDelivery === 'radio' || activeDelivery === 'intercom' || activeIsIntercom)
    ) {
      commsStaticRef.current?.(activeDelivery === 'radio' ? 'radio' : 'intercom');
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setRevealedChars(fullDialogueText.length);
      return;
    }

    setRevealedChars(0);
    let rafId = 0;
    let startTs: number | null = null;
    let lastBlippedIdx = -1;
    const msPerChar = isStorySceneActive ? 16 : 18;

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;
      const nextCount = Math.min(
        fullDialogueText.length,
        Math.max(1, Math.floor(elapsed / msPerChar) + 1)
      );
      if (nextCount > lastBlippedIdx + 1 && activeSpeakerId) {
        const charIdx = nextCount - 1;
        lastBlippedIdx = charIdx;
        const ch = fullDialogueText[charIdx] ?? '';
        voiceBlipRef.current?.({
          speakerId: activeSpeakerId,
          char: ch,
          charIndex: charIdx,
          delivery: activeDelivery,
          isIntercom: activeIsIntercom,
          emotion: activeEmotion,
        });
      }
      setRevealedChars((prev) => (nextCount > prev ? nextCount : prev));
      if (nextCount < fullDialogueText.length) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    isStorySceneActive,
    dialogueLineKey,
    fullDialogueText,
    paused,
    activeSpeakerId,
    activeDelivery,
    activeIsIntercom,
    activeEmotion,
  ]);

  const isTypingDialogue =
    Boolean((activeStoryScene || (activeDialogue && activeLine) || activeEncounter) && !paused) &&
    revealedChars < fullDialogueText.length;
  const visibleDialogueText = fullDialogueText.slice(0, revealedChars);

  const handleStoryNextAction = useCallback(() => {
    if (isTypingDialogue) {
      setRevealedChars(fullDialogueText.length);
      return;
    }
    onAdvanceStoryBeat();
  }, [fullDialogueText.length, isTypingDialogue, onAdvanceStoryBeat]);

  const handleDialogueNextAction = useCallback(() => {
    if (isTypingDialogue) {
      setRevealedChars(fullDialogueText.length);
      return;
    }
    onAdvanceDialogue();
  }, [fullDialogueText.length, isTypingDialogue, onAdvanceDialogue]);

  const handleEncounterDoneAction = useCallback(() => {
    if (isTypingDialogue) {
      setRevealedChars(fullDialogueText.length);
      return;
    }
    onCloseEncounter();
  }, [fullDialogueText.length, isTypingDialogue, onCloseEncounter]);

  // First key press completes typewriter reveal cleanly before advancing to the next beat/line
  useEffect(() => {
    if (!isTypingDialogue) return;
    const handleKeyCapture = (e: KeyboardEvent) => {
      if (
        (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') &&
        !e.repeat
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setRevealedChars(fullDialogueText.length);
      }
    };
    window.addEventListener('keydown', handleKeyCapture, true);
    return () => {
      window.removeEventListener('keydown', handleKeyCapture, true);
    };
  }, [fullDialogueText.length, isTypingDialogue]);

  // ── CINEMA STORY THEATER OVERLAY (replaces standard HUD chrome cleanly during cutscenes) ──
  if (activeStoryScene && !paused) {
    const beat = activeStoryScene.beat;
    const speakerAccent = getSpeakerAccent(beat.speakerColor);
    const isWhiteSpeaker = beat.speakerId === 'white';
    const nextButtonText = isLastStoryBeat
      ? activeStoryScene.willLaunchSpar
        ? 'Start Duel'
        : 'Continue'
      : 'Next';

    return (
      <div
        data-testid="story-theater-overlay"
        data-scene-id={activeStoryScene.sceneId}
        data-beat-index={activeStoryScene.beatIndex}
        data-typing={isTypingDialogue ? 'true' : 'false'}
        className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between select-none"
      >
        {/* Top Cinema Letterbox Header */}
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[#FAF6EC]/15 bg-[#14151C]/90 px-4 py-1.5 text-[#FAF6EC] sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              data-testid="story-theater-episode"
              className="rounded-md border border-[#FAF6EC]/25 bg-[#9333EA] px-2 py-0.5 font-mono-num text-[11px] font-extrabold tracking-wider text-white whitespace-nowrap shrink-0"
            >
              {activeStoryScene.episodeLabel}
            </span>
            <h2 className="truncate font-display text-sm font-extrabold tracking-tight text-[#FAF6EC] sm:text-base">
              {activeStoryScene.sceneTitle}
            </h2>
            {activeStoryScene.activeChoiceOutcomeTag && (
              <span
                data-testid="story-theater-branch-cue"
                className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[#FACC15]/70 bg-[#FACC15]/15 px-2 py-0.5 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A] whitespace-nowrap shrink-0"
              >
                <span>{activeStoryScene.activeChoiceOutcomeTag}</span>
                {formatBranchModifier(activeStoryScene.activeSparModifier) && (
                  <span>· {formatBranchModifier(activeStoryScene.activeSparModifier)}</span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Beat progress pips */}
            <div
              className="hidden items-center gap-1 sm:flex"
              aria-label={`Beat ${activeStoryScene.visibleBeatNumber} of ${activeStoryScene.visibleTotalBeats}`}
            >
              {Array.from({ length: activeStoryScene.visibleTotalBeats }).map((_, idx) => {
                const activePipIdx = activeStoryScene.visibleBeatNumber - 1;
                return (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      idx === activePipIdx
                        ? 'w-5 bg-[#FACC15]'
                        : idx < activePipIdx
                          ? 'w-1.5 bg-[#FAF6EC]/80'
                          : 'w-1.5 bg-[#FAF6EC]/25'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              data-testid="story-theater-replay-btn"
              onClick={onReplayStoryScene}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border-2 border-[#FAF6EC]/28 bg-[#1E202B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#E2E8F0] hover:border-[#FAF6EC] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Replay scene from beat 1"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              data-testid="story-theater-auto-btn"
              onClick={onToggleStoryAuto}
              aria-pressed={activeStoryScene.autoAdvance}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border-2 px-2.5 py-0.5 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeStoryScene.autoAdvance
                  ? 'border-[#32CD32] bg-[#32CD32] text-[#14151C]'
                  : 'border-[#FAF6EC]/28 bg-[#1E202B] text-[#E2E8F0] hover:border-[#FAF6EC]'
              }`}
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Auto {activeStoryScene.autoAdvance ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              data-testid="story-theater-skip-btn"
              onClick={onSkipStoryScene}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border-2 border-[#FAF6EC]/28 bg-[#1E202B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] hover:bg-[#2B2E3D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FastForward className="h-3 w-3" />
              <span>Skip</span>
            </button>

            {onToggleMute && (
              <button
                type="button"
                data-testid="story-theater-mute-btn"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                aria-pressed={muted}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className={`inline-flex min-h-[30px] min-w-[32px] items-center justify-center rounded-lg border-2 px-2 py-0.5 text-[11px] font-extrabold transition-colors cursor-pointer shrink-0 ${
                  muted
                    ? 'border-[#EF4444]/80 bg-[#7F1D1D]/70 text-[#FECACA]'
                    : 'border-[#FAF6EC]/28 bg-[#1E202B] text-[#E2E8F0] hover:border-[#FAF6EC] hover:text-white'
                }`}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </header>

        {/* Sleek Compact Bottom Visual-Novel / Comic Stage Dock */}
        <div className="pointer-events-auto px-3 pb-4 sm:px-6 sm:pb-5">
          <div
            data-testid="story-theater-dock"
            className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC]/96 text-[#14151C]"
            style={{ boxShadow: `6px 6px 0px ${speakerAccent}` }}
          >
            {/* Speaker colour accent strip */}
            <div
              className="h-1.5 w-full transition-colors duration-200"
              style={{ backgroundColor: speakerAccent }}
            />

            <div className="flex items-center gap-3.5 px-4 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
              {/* Expressive Character Portrait Frame */}
              <div
                key={`${beat.speakerId}:${beat.emotion}:${beat.isIntercom ? 'ic' : 'live'}`}
                className={`animate-dialogue-slide-in flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#14151C] sm:h-[76px] sm:w-[76px] ${
                  beat.isIntercom
                    ? 'bg-[#0F172A]'
                    : isWhiteSpeaker
                      ? 'bg-[#CBD5E1]'
                      : 'bg-[#FFFFFF]'
                }`}
                style={{ boxShadow: `3px 3px 0px ${speakerAccent}` }}
              >
                <ColouritePortrait
                  id={beat.speakerId}
                  size={72}
                  emotion={beat.emotion}
                  isIntercom={beat.isIntercom}
                />
              </div>

              {/* Structured Speaker Nameplate, Single-Line Stage Direction, Dialogue & Controls */}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      data-testid="story-theater-speaker"
                      className="font-display truncate text-base font-extrabold leading-none tracking-tight text-[#14151C] sm:text-lg"
                    >
                      {beat.speakerName}
                    </span>
                    {(beat.isIntercom || beat.delivery === 'intercom' || beat.delivery === 'radio') && (
                      <span
                        data-testid="story-theater-comms-badge"
                        className="inline-flex shrink-0 items-center gap-1 rounded bg-[#0F172A] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold uppercase leading-none tracking-wider text-[#38BDF8]"
                      >
                        <Radio className="h-2.5 w-2.5" />
                        {beat.delivery === 'radio' ? 'RADIO' : 'INTERCOM'}
                      </span>
                    )}
                    <span className="truncate text-[11px] font-bold leading-none text-[#64748B]">
                      {beat.speakerRole}
                    </span>
                  </div>
                  <span
                    data-testid="story-theater-beat-counter"
                    className="shrink-0 rounded-md bg-[#14151C]/8 px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold leading-none text-[#475569] tabular-nums"
                  >
                    {activeStoryScene.visibleBeatNumber} / {activeStoryScene.visibleTotalBeats}
                  </span>
                </div>

                {beat.stageDirection && (
                  <div
                    data-testid="story-theater-stage-direction"
                    title={beat.stageDirection}
                    className="truncate text-[11px] font-semibold italic leading-tight text-[#6E4121]"
                  >
                    {beat.stageDirection}
                  </div>
                )}

                {/* Zero-Layout-Shift Typewriter Dialogue + Inline Next CTA */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
                  <div
                    onClick={
                      isTypingDialogue
                        ? () => setRevealedChars(fullDialogueText.length)
                        : activeStoryScene.awaitingChoice
                          ? undefined
                          : handleStoryNextAction
                    }
                    className={`relative min-h-[2.45rem] flex-1 text-[15px] font-bold leading-snug text-[#14151C] sm:text-base ${
                      isTypingDialogue || !activeStoryScene.awaitingChoice ? 'cursor-pointer' : ''
                    }`}
                  >
                    <span aria-hidden="true" className="invisible block select-none">
                      {fullDialogueText}
                    </span>
                    <p
                      data-testid="story-theater-line"
                      className="absolute inset-0 m-0"
                    >
                      {visibleDialogueText}
                      {isTypingDialogue && (
                        <span
                          aria-hidden="true"
                          className="animate-typewriter-caret ml-0.5 inline-block h-[1em] w-[2.5px] translate-y-[2px] rounded-full bg-[#14151C]"
                        />
                      )}
                    </p>
                  </div>

                  {!activeStoryScene.awaitingChoice && (
                    <button
                      type="button"
                      data-testid="story-theater-next-btn"
                      onClick={handleStoryNextAction}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 self-end rounded-xl border-2 border-[#14151C] px-3.5 py-1.5 text-xs font-extrabold transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        isLastStoryBeat && activeStoryScene.willLaunchSpar
                          ? 'bg-[#EF4444] text-white shadow-[3px_3px_0px_#14151C]'
                          : 'bg-[#14151C] text-[#FAF6EC] shadow-[3px_3px_0px_#9333EA]'
                      }`}
                    >
                      {isLastStoryBeat && activeStoryScene.willLaunchSpar && (
                        <Swords className="h-3.5 w-3.5" />
                      )}
                      <span>{nextButtonText}</span>
                      <span className="rounded bg-[#FAF6EC]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                        SPACE
                      </span>
                      {!isLastStoryBeat && <ChevronRight className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </div>

                {/* Branching Story Theater Choice Cards */}
                {activeStoryScene.awaitingChoice && beat.choices && beat.choices.length > 0 && (
                  <div
                    data-testid="story-theater-choices"
                    className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2"
                  >
                    {beat.choices.map((ch, idx) => {
                      const toneClasses =
                        ch.tone === 'bold'
                          ? 'bg-[#FEF2F2] hover:bg-[#FEE2E2] shadow-[3px_3px_0px_#EF4444]'
                          : ch.tone === 'calm'
                            ? 'bg-[#EFF6FF] hover:bg-[#DBEAFE] shadow-[3px_3px_0px_#2563EB]'
                            : 'bg-[#FFFFFF] hover:bg-[#FEF9C3] shadow-[3px_3px_0px_#14151C]';
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          data-testid={`story-choice-${ch.id}`}
                          onClick={() => onSelectStoryChoice(ch.id)}
                          className={`flex items-start gap-2 rounded-xl border-2 border-[#14151C] px-2.5 py-1.5 text-left transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${toneClasses}`}
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#14151C] font-mono-num text-[11px] font-black text-[#FACC15]">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display text-xs font-extrabold text-[#14151C] leading-tight">
                                {ch.label}
                              </span>
                              {ch.sparOpponentOverride && (
                                <span className="rounded bg-[#14151C] px-1.5 py-0.2 font-mono-num text-[9px] font-extrabold uppercase tracking-wider text-[#FCA5A5]">
                                  vs {getColouriteById(ch.sparOpponentOverride).name}
                                </span>
                              )}
                              {ch.sparModifierOverride && (
                                <span className="rounded bg-[#14151C]/10 px-1.5 py-0.2 font-mono-num text-[9px] font-extrabold uppercase tracking-wider text-[#14151C]">
                                  {formatBranchModifier(ch.sparModifierOverride)}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] font-semibold text-[#475569] leading-snug">
                              {ch.sublabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="exploration-hud"
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5 select-none"
    >
      {/* Top Bar: Location & Objective Tracker + Journal / Switch / Pause Triggers */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col items-start gap-2">
          {/* Location & Active Colourite Nameplate */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-4 py-2.5 text-[#14151C] shadow-[4px_4px_0px_#14151C]">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C]"
              style={{
                backgroundColor: hud.activeAvatarColor,
                color:
                  hud.activeAvatarId === 'black' ||
                  hud.activeAvatarId === 'blue' ||
                  hud.activeAvatarId === 'red'
                    ? '#FAF6EC'
                    : '#14151C',
              }}
            >
              <Compass className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div
                data-testid="exploration-area-name"
                className="font-display text-sm font-extrabold tracking-tight leading-tight sm:text-base"
              >
                {hud.areaName}
              </div>
              <div
                data-testid="exploration-area-subtitle"
                className="text-[11px] font-bold text-[#6E4121]"
              >
                {hud.areaSubtitle} · Playing as{' '}
                <span data-testid="exploration-active-avatar" className="text-[#14151C]">
                  {hud.activeAvatarName}
                </span>
              </div>
              <div
                data-testid="exploration-active-perk"
                className="mt-0.5 text-[10px] font-extrabold text-[#475569]"
              >
                <span style={{ color: hud.activePerk.accentColor }}>
                  {hud.activePerk.name}
                </span>
                {hud.activePerk.resonanceNearbyCount > 0 && (
                  <span
                    data-testid="exploration-resonance-count"
                    className="font-mono-num text-[#7C3AED]"
                  >
                    {' '}
                    · {hud.activePerk.resonanceNearbyCount} nearby
                  </span>
                )}
                {hud.postGameProgress.equippedBadgeId &&
                  POST_GAME_KEEPSAKE_BY_ID[hud.postGameProgress.equippedBadgeId] && (
                    <span
                      data-testid="hud-equipped-postgame-badge"
                      className="ml-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider align-middle"
                      style={{
                        backgroundColor:
                          POST_GAME_KEEPSAKE_BY_ID[hud.postGameProgress.equippedBadgeId]
                            .badgeBg,
                        color:
                          POST_GAME_KEEPSAKE_BY_ID[hud.postGameProgress.equippedBadgeId]
                            .badgeText,
                      }}
                    >
                      <Award className="h-2.5 w-2.5" />
                      {
                        POST_GAME_KEEPSAKE_BY_ID[hud.postGameProgress.equippedBadgeId]
                          .shortLabel
                      }
                    </span>
                  )}
              </div>
            </div>

            {/* Update 2D.5 Phase 1: Compact World Clock & Time-of-Day Indicator */}
            <div
              data-testid="hud-world-clock"
              data-period={hud.worldTime.period}
              data-day={hud.worldTime.day}
              className="ml-1 flex shrink-0 items-center gap-2 border-l-2 border-[#14151C]/15 pl-3"
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#14151C] ${
                  hud.worldTime.period === 'morning'
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : hud.worldTime.period === 'afternoon'
                      ? 'bg-[#E0F2FE] text-[#0369A1]'
                      : hud.worldTime.period === 'evening'
                        ? 'bg-[#FFEDD5] text-[#C2410C]'
                        : 'bg-[#1E1B4B] text-[#E0E7FF]'
                }`}
              >
                {hud.worldTime.period === 'morning' ? (
                  <Sunrise className="h-3.5 w-3.5" />
                ) : hud.worldTime.period === 'afternoon' ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : hud.worldTime.period === 'evening' ? (
                  <Sunset className="h-3.5 w-3.5" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="leading-tight">
                <div
                  data-testid="hud-world-clock-time"
                  className="font-mono-num text-xs font-black text-[#14151C] whitespace-nowrap"
                >
                  {hud.worldTime.clockLabel}
                </div>
                <div
                  data-testid="hud-world-clock-period"
                  className="text-[10px] font-extrabold text-[#6E4121] whitespace-nowrap"
                >
                  {hud.worldTime.periodLabel} · Day {hud.worldTime.day}
                </div>
              </div>
            </div>

            {/* Compact Live Weather Pill (syncs with Free Roam weather & Combat arenas) */}
            <div
              data-testid="exploration-weather-pill"
              data-weather={hud.worldWeather.effectiveWeather}
              data-outdoor-weather={hud.worldWeather.outdoorWeather}
              data-is-outdoor={hud.worldWeather.isOutdoor ? 'true' : 'false'}
              title={
                hud.worldWeather.isOutdoor
                  ? hud.worldWeather.isOverridden
                    ? `Weather override: ${hud.worldWeather.outdoorLabel}`
                    : `${hud.worldWeather.outdoorLabel} · Next: ${hud.worldWeather.nextWeatherLabel} at ${hud.worldWeather.nextWeatherClockLabel}`
                  : `Indoors · Outside: ${hud.worldWeather.outdoorLabel}`
              }
              className="ml-0.5 flex shrink-0 items-center gap-1.5 border-l-2 border-[#14151C]/15 pl-2.5"
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#14151C] ${
                  !hud.worldWeather.isOutdoor
                    ? 'bg-[#F1F5F9] text-[#334155]'
                    : hud.worldWeather.effectiveWeather === 'storm'
                      ? 'bg-[#312E81] text-[#FDE047]'
                      : hud.worldWeather.effectiveWeather === 'rain'
                        ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                        : hud.worldWeather.effectiveWeather === 'overcast'
                          ? 'bg-[#E2E8F0] text-[#334155]'
                          : hud.worldWeather.effectiveWeather === 'fog'
                            ? 'bg-[#E2E8F0] text-[#475569]'
                            : hud.worldWeather.effectiveWeather === 'sandstorm'
                              ? 'bg-[#FFEDD5] text-[#C2410C]'
                              : hud.worldTime.period === 'night'
                                ? 'bg-[#1E1B4B] text-[#E0E7FF]'
                                : 'bg-[#FEF9C3] text-[#A16207]'
                }`}
              >
                {!hud.worldWeather.isOutdoor ? (
                  <Home className="h-3.5 w-3.5" />
                ) : hud.worldWeather.effectiveWeather === 'storm' ? (
                  <CloudLightning className="h-3.5 w-3.5" />
                ) : hud.worldWeather.effectiveWeather === 'rain' ? (
                  <CloudRain className="h-3.5 w-3.5" />
                ) : hud.worldWeather.effectiveWeather === 'overcast' ? (
                  <Cloud className="h-3.5 w-3.5" />
                ) : hud.worldWeather.effectiveWeather === 'fog' ? (
                  <CloudFog className="h-3.5 w-3.5" />
                ) : hud.worldWeather.effectiveWeather === 'sandstorm' ? (
                  <Wind className="h-3.5 w-3.5" />
                ) : hud.worldTime.period === 'night' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="leading-tight">
                <div
                  data-testid="exploration-weather-label"
                  className="font-mono-num text-xs font-black text-[#14151C] whitespace-nowrap"
                >
                  {hud.worldWeather.isOutdoor ? hud.worldWeather.shortLabel : 'Indoors'}
                </div>
                <div className="text-[10px] font-extrabold text-[#6E4121] whitespace-nowrap">
                  {!hud.worldWeather.isOutdoor
                    ? hud.worldWeather.outdoorWeather !== 'clear'
                      ? `${getWeatherShortLabel(hud.worldWeather.outdoorWeather)} out`
                      : 'Sheltered'
                    : hud.worldWeather.isOverridden
                      ? 'Manual'
                      : 'Outside'}
                </div>
              </div>
            </div>
          </div>

          {/* Compact Spectrum Leak Mission Objective Tracker (hidden during active 2D chase or fresh standalone Free Roam) */}
          {!paused &&
            !hud.isTransitioning &&
            !activeChase &&
            (hud.story.sandboxUnlockAllMissions ||
              Boolean(hud.story.activeMissionId) ||
              hud.story.completedActNumbers.length > 0) && (
            <div
              data-testid="story-objective-tracker"
              className="pointer-events-auto max-w-sm rounded-xl border-2 border-[#14151C] bg-[#14151C]/92 px-3.5 py-2.5 text-[#FAF6EC] shadow-[4px_4px_0px_#9333EA]"
            >
              {hud.story.sandboxUnlockAllMissions && (
                <div
                  data-testid="story-sandbox-hud-badge"
                  className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#F59E0B] bg-[#F59E0B]/20 px-2.5 py-1 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A]"
                >
                  <span>DEBUG / SANDBOX MODE</span>
                  <span className="text-[#F59E0B]">ALL UNLOCKED</span>
                </div>
              )}

              {hud.story.activeMissionId ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-extrabold tracking-wider text-[#C084FC] uppercase">
                      {(() => {
                        const actInfo = hud.story.activeMissionAct
                          ? getStoryActByNumber(hud.story.activeMissionAct)
                          : STORY_ACTS[0];
                        const isReplay =
                          hud.story.isReplayRun ||
                          hud.story.completedMissionIds.includes(
                            hud.story.activeMissionId!
                          );
                        return `Act ${actInfo.roman}${isReplay ? ' Replay' : ''}`;
                      })()}{' '}
                      · Mission {hud.story.activeMissionNumber}/{hud.story.totalCampaignMissions}
                    </span>
                    <span className="text-[10px] font-bold text-[#94A3B8] whitespace-nowrap">
                      {hud.story.act2WorldShiftActive
                        ? 'Act II Shift'
                        : hud.story.activeWorldPhase === 'pre_mission' && hud.story.preMissionClueLabel
                          ? 'Staged Nearby'
                          : hud.story.inObjectiveArea
                            ? 'In Area'
                            : hud.story.objectiveAreaLabel ?? ''}
                    </span>
                  </div>
                  <div className="font-display text-xs font-extrabold leading-tight text-[#FAF6EC] sm:text-[13px]">
                    {hud.story.activeMissionTitle}
                  </div>
                  {hud.story.objectiveText && (
                    <p className="text-[11px] font-semibold leading-snug text-[#CBD5E1]">
                      {hud.story.objectiveText}
                    </p>
                  )}

                  {hud.story.activeCompanions.length > 0 && (
                    <div
                      data-testid="story-active-companions"
                      className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold text-[#E2E8F0]"
                    >
                      <span className="text-[#94A3B8] uppercase tracking-wider">Companion:</span>
                      {hud.story.activeCompanions.map((comp) => (
                        <span
                          key={comp.id}
                          className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: comp.color }}
                            aria-hidden="true"
                          />
                          <span>{comp.name}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {hud.story.pendingBranchCue && (
                    <div
                      data-testid="story-tracker-branch-cue"
                      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-md border border-[#FACC15]/55 bg-[#FACC15]/12 px-2 py-1 font-mono-num text-[10px] font-extrabold text-[#FDE68A]"
                    >
                      <span>Branch: {hud.story.pendingBranchCue.tag}</span>
                      {hud.story.pendingBranchCue.opponentName && (
                        <span>· vs {hud.story.pendingBranchCue.opponentName}</span>
                      )}
                      {formatBranchModifier(hud.story.pendingBranchCue.modifier) && (
                        <span>· {formatBranchModifier(hud.story.pendingBranchCue.modifier)}</span>
                      )}
                    </div>
                  )}

                  {hud.story.activeSwitchSequence && (
                    <div
                      data-testid="story-switch-sequence-hud"
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-extrabold ${
                        hud.story.activeSwitchSequence.errorFlashing
                          ? 'border-[#EF4444]/70 bg-[#EF4444]/15 text-[#FECACA]'
                          : 'border-[#22C55E]/45 bg-[#22C55E]/10 text-[#DCFCE7]'
                      }`}
                    >
                      <span className="truncate">
                        {hud.story.activeSwitchSequence.label}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {Array.from({
                            length: hud.story.activeSwitchSequence.totalCount,
                          }).map((_, idx) => {
                            const lit =
                              !hud.story.activeSwitchSequence!.errorFlashing &&
                              idx < hud.story.activeSwitchSequence!.completedCount;
                            return (
                              <span
                                key={idx}
                                className={`h-2 w-2 rounded-full ${
                                  hud.story.activeSwitchSequence!.errorFlashing
                                    ? 'bg-[#EF4444]'
                                    : lit
                                      ? 'bg-[#22C55E]'
                                      : 'bg-[#475569]'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <span className="font-mono-num tabular-nums text-[10px]">
                          {hud.story.activeSwitchSequence.completedCount}/
                          {hud.story.activeSwitchSequence.totalCount}
                        </span>
                      </div>
                    </div>
                  )}

                  {hud.story.totalOptionalCount > 0 && (
                    <div
                      data-testid="story-optional-objectives"
                      className="flex flex-col gap-1 rounded-lg border border-white/15 bg-white/6 px-2 py-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                        <span>Optional</span>
                        <span className="font-mono-num tabular-nums text-[#E2E8F0]">
                          {hud.story.completedOptionalCount}/{hud.story.totalOptionalCount}
                        </span>
                      </div>
                      {hud.story.objectives
                        .filter((obj) => obj.optional)
                        .map((obj) => (
                          <div
                            key={obj.id}
                            className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#E2E8F0]"
                          >
                            <span
                              className={
                                obj.status === 'completed'
                                  ? 'line-through text-[#86EFAC]'
                                  : obj.status === 'failed'
                                    ? 'text-[#FCA5A5]'
                                    : 'text-[#E2E8F0]'
                              }
                            >
                              {obj.label}
                            </span>
                            <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#94A3B8] shrink-0">
                              {obj.status === 'completed'
                                ? 'Done'
                                : obj.status === 'failed'
                                  ? 'Missed'
                                  : obj.kind === 'optional_encounter'
                                    ? 'Fight'
                                    : 'Opt'}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}

                  {hud.story.retryCue && (
                    <div
                      data-testid="story-retry-cue"
                      className="rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1.5 text-[11px] font-extrabold text-[#FDE68A]"
                    >
                      Rematch Ready · Return to {hud.story.retryCue.areaLabel} &amp; press E
                    </div>
                  )}

                  {hud.story.missionFailure && !hud.story.retryCue && (
                    <div
                      data-testid="story-mission-failure"
                      className="rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/15 px-2.5 py-1.5 text-[11px] font-extrabold text-[#FECACA]"
                    >
                      <div>{hud.story.missionFailure.title}</div>
                      <div className="font-semibold text-[#FEE2E2]/90">
                        {hud.story.missionFailure.detail}
                      </div>
                    </div>
                  )}

                  {hud.story.needsLeadSwitch && hud.story.activeLeadFighterName && (
                    <button
                      type="button"
                      data-testid={
                        hud.story.isStepLeadHandoff
                          ? 'story-tracker-handoff-btn'
                          : 'story-tracker-switch-btn'
                      }
                      onClick={() =>
                        hud.story.isStepLeadHandoff
                          ? onHandoffStoryStepLead()
                          : onBeginStoryMission(hud.story.activeMissionId!)
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FACC15] px-3 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>
                        {hud.story.isStepLeadHandoff
                          ? `Switch to ${hud.story.activeLeadFighterName} & Continue`
                          : `Switch to ${hud.story.activeLeadFighterName} & Begin`}
                      </span>
                    </button>
                  )}
                </div>
              ) : hud.story.completedActNumbers.length > 0 ? (
                <div
                  data-testid={
                    hud.story.campaignCompleted
                      ? 'story-campaign-complete'
                      : hud.story.act4Completed
                        ? 'story-post-act4-complete'
                        : hud.story.act3Completed
                          ? 'story-post-act3-complete'
                          : hud.story.act2Completed
                            ? 'story-post-act2-complete'
                            : 'story-post-act1-complete'
                  }
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-[#32CD32] uppercase">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span>
                          {hud.story.campaignCompleted
                            ? `Campaign Complete · ${hud.story.completedMissionIds.length}/${hud.story.totalCampaignMissions} Cleared`
                            : hud.story.act4Completed
                              ? `Act IV Complete · ${hud.story.completedMissionIds.length}/${hud.story.totalCampaignMissions} Cleared`
                              : hud.story.act3Completed
                                ? `Act III Complete · ${hud.story.completedMissionIds.length}/${hud.story.totalCampaignMissions} · Act IV Ready`
                                : hud.story.act2Completed
                                  ? hud.story.act3Part1Completed
                                    ? 'Act III Part 1 Cleared · Finale Ready'
                                    : 'Act II Complete · Act III Ready'
                                  : 'Act I Complete · Act II Ready'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-[#CBD5E1]">
                        Relays Calibrated:{' '}
                        <span className="font-mono-num text-[#00F08A]">
                          {hud.story.completedSideMissionIds.length}/{ALL_STORY_SIDE_MISSIONS.length}
                        </span>
                        {hud.story.act2Completed || hud.story.act3Completed
                          ? ' · Free Roam & Replay'
                          : hud.story.act2WorldShiftActive
                            ? ' · Leak Shift Active'
                            : ' · Free Roam & Replay'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenStoryJournal}
                      className="rounded-lg border border-[#FAF6EC]/30 bg-[#1E202B] px-2.5 py-1 text-[11px] font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Journal
                    </button>
                  </div>
                  {hud.story.nextMissionId &&
                    hud.story.nextMissionTitle &&
                    findStoryMissionById(hud.story.nextMissionId) !== null &&
                    hud.story.act2Completed &&
                    !hud.story.act3Completed && (
                      <button
                        type="button"
                        data-testid="story-tracker-start-act3-btn"
                        onClick={() => onBeginStoryMission(hud.story.nextMissionId!)}
                        className="inline-flex w-full min-w-0 items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FACC15] px-2.5 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-y-0.5 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          Act III: {hud.story.nextMissionTitle}
                        </span>
                      </button>
                    )}
                  {hud.postGameUnlocked && (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {onOpenPostGameTheater && (
                        <button
                          type="button"
                          data-testid="open-postgame-theater-btn"
                          onClick={onOpenPostGameTheater}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FACC15] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#14151C] shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-y-0.5 cursor-pointer"
                        >
                          <Film className="h-3.5 w-3.5 shrink-0" />
                          <span>Rematch Theater</span>
                        </button>
                      )}
                      {onStartWaffleCupSprint && (
                        <button
                          type="button"
                          data-testid="open-waffle-sprint-btn"
                          onClick={onStartWaffleCupSprint}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border-2 border-[#14151C] bg-[#FB923C] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#14151C] shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                        >
                          <Timer className="h-3.5 w-3.5 shrink-0" />
                          <span>Waffle Sprint</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Post-Game Living Town: Silver's Waffle Cup Sprint Live HUD */}
          {!paused && !anyModalOpen && hud.waffleSprint && (
            <div
              data-testid="waffle-sprint-hud"
              className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border-2 border-[#14151C] bg-[#14151C]/95 px-3.5 py-2 text-[#FAF6EC] shadow-[4px_4px_0px_#EA580C]"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EA580C] text-[#14151C]">
                  <Timer className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#FDBA74]">
                    Silver&apos;s Waffle Cup Sprint ·{' '}
                    <span data-testid="waffle-sprint-progress">
                      {hud.waffleSprint.completedCheckpointIds.length}/
                      {WAFFLE_CUP_SPRINT_COURSE.checkpoints.length}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-white">
                    {hud.waffleSprint.bannerMessage ??
                      (WAFFLE_CUP_SPRINT_COURSE.checkpoints[
                        hud.waffleSprint.currentCheckpointIndex
                      ]
                        ? `Next: ${
                            WAFFLE_CUP_SPRINT_COURSE.checkpoints[
                              hud.waffleSprint.currentCheckpointIndex
                            ].label
                          }`
                        : 'Finish!')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 border-l border-white/15 pl-3">
                <div className="text-right leading-tight">
                  <div
                    data-testid="waffle-sprint-timer"
                    className="font-mono-num text-sm font-black text-[#FACC15]"
                  >
                    {formatActivityTimeMs(
                      hud.waffleSprint.finishedTimeMs ??
                        Math.round((hud.waffleSprint.elapsedFrames / 60) * 1000)
                    )}
                  </div>
                  <div className="font-mono-num text-[10px] font-bold text-[#94A3B8]">
                    Left {Math.max(0, Math.ceil(hud.waffleSprint.remainingFrames / 60))}s
                    {hud.postGameProgress.waffleSprintBestMs !== null
                      ? ` · PB ${formatActivityTimeMs(
                          hud.postGameProgress.waffleSprintBestMs
                        )}`
                      : ''}
                  </div>
                </div>
                {onCancelWaffleCupSprint && (
                  <button
                    type="button"
                    data-testid="cancel-waffle-sprint-btn"
                    onClick={onCancelWaffleCupSprint}
                    className="rounded-lg border border-white/25 bg-[#1E202B] px-2.5 py-1 text-[11px] font-extrabold text-[#FAF6EC] hover:border-[#FB923C] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Compact Active NPC Errands Tracker (only visible when player has an active multi-step errand) */}
          {!paused &&
            !hud.isTransitioning &&
            !activeChase &&
            !hud.activeActivity &&
            hud.activeErrands.length > 0 && (
              <div
                data-testid="exploration-errand-tracker"
                className="pointer-events-auto max-w-sm space-y-1.5 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3 py-2 text-[#14151C] shadow-[4px_4px_0px_#14151C]"
              >
                {hud.activeErrands.map((errand) => (
                  <div
                    key={errand.id}
                    data-testid={`active-errand-${errand.id}`}
                    className="space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-display text-xs font-extrabold tracking-tight"
                        style={{ color: errand.accentColor }}
                      >
                        Errand · {errand.title}
                      </span>
                      <span className="font-mono-num text-[10px] font-black text-[#14151C]">
                        {errand.readyToTurnIn
                          ? 'Turn In!'
                          : `${errand.completedCount}/${errand.totalCount}`}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold leading-snug text-[#334155]">
                      {errand.nextStepText}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>

        <div className="flex flex-col items-end gap-4">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              data-testid="exploration-wallet-btn"
              onClick={handleOpenFieldGuide}
              title="Open Field Guide & Wallet"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3 py-2 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#15803D] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wallet className="h-4 w-4 text-[#15803D]" />
              <span
                data-testid="exploration-wallet-balance"
                className="font-mono-num text-[13px] font-black"
              >
                {formatPounds(hud.explorationProgress.pounds)}
              </span>
            </button>

            <button
              type="button"
              data-testid="exploration-map-btn"
              onClick={onOpenWorldMap}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#D97706] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="h-4 w-4 text-[#B45309]" />
              <span>Map</span>
              <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF6EC]">
                M
              </span>
            </button>

            <button
              type="button"
              data-testid="exploration-journal-btn"
              onClick={handleOpenCampaignJournal}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#9333EA] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-[#7E22CE]" />
              <span>Journal</span>
              <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF6EC]">
                J
              </span>
            </button>

            <button
              type="button"
              data-testid="exploration-switch-btn"
              onClick={onOpenCharacterSwitcher}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4" />
              <span>Switch</span>
              <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF6EC]">
                C
              </span>
            </button>

            <button
              type="button"
              data-testid="exploration-pause-btn"
              onClick={onPause}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
              <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF6EC]">
                ESC
              </span>
            </button>

            {onToggleMute && (
              <button
                type="button"
                data-testid="exploration-mute-btn"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                aria-pressed={muted}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#14151C] px-2.5 py-2 text-xs font-extrabold shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer shrink-0 ${
                  muted
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#FAF6EC]/95 text-[#14151C]'
                }`}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}
          </div>

          {/* Live 2D Exploration Minimap + Destination Guidance (hidden during cutscenes/chases/modals) */}
          {!paused && !hud.isTransitioning && !activeStoryScene && !activeChase && !anyModalOpen && (
            <ExplorationMinimap
              areaName={hud.areaName}
              areaSubtitle={hud.areaSubtitle}
              canvasRef={minimapCanvasRef}
              zoomMode={minimapZoom}
              onToggleZoom={onToggleMinimapZoom}
              navigationSummary={hud.navigationSummary}
              navigationArrivalNotice={hud.navigationArrivalNotice}
              onOpenWorldMap={onOpenWorldMap}
              onClearDestination={onClearDestination}
            />
          )}
        </div>
      </div>

      {/* Compact Top-Center 2D Chase & Pursuit HUD + Non-Blocking Live Banter */}
      {activeChase && !paused && !hud.isTransitioning && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-30 flex w-[min(92vw,440px)] -translate-x-1/2 flex-col items-center gap-2 sm:top-5">
          <div
            data-testid="story-chase-hud"
            data-chase-id={activeChase.id}
            data-chase-mode={activeChase.mode}
            data-chase-status={activeChase.status}
            className="w-full rounded-xl bg-[#14151C]/92 px-3.5 py-2.5 text-[#FAF6EC] shadow-lg backdrop-blur-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-num text-[10px] font-extrabold tracking-wider uppercase whitespace-nowrap shrink-0 ${
                    activeChase.mode === 'pursuit'
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#10B981] text-[#052E16]'
                  }`}
                >
                  {activeChase.mode === 'pursuit' ? 'Pursuit' : 'Escape'}
                </span>
                <span className="truncate font-display text-xs font-extrabold tracking-tight text-[#FAF6EC] sm:text-[13px]">
                  {activeChase.title}
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 font-mono-num text-[11px] font-extrabold">
                <span
                  data-testid="story-chase-gap"
                  className="text-[#CBD5E1]"
                >
                  {activeChase.gapMeters <= 2 ? 'CLOSE!' : `${activeChase.gapMeters}m`}
                </span>
                <span
                  data-testid="story-chase-timer"
                  className={`rounded px-1.5 py-0.5 ${
                    activeChase.remainingSeconds <= 5
                      ? 'bg-[#EF4444]/25 text-[#FCA5A5]'
                      : 'bg-white/10 text-[#FACC15]'
                  }`}
                >
                  {activeChase.remainingSeconds}s
                </span>
              </div>
            </div>

            {/* Slim dual-marker progress lane */}
            <div className="relative mt-2 h-2 w-full rounded-full bg-white/15">
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(4, Math.min(100, Math.round(activeChase.progressRatio * 100)))}%`,
                  backgroundColor: hud.activeAvatarColor,
                }}
              />
              {/* Chase actor marker dot */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#14151C]"
                style={{
                  left: `${Math.max(2, Math.min(98, activeChase.actorProgressRatio * 100))}%`,
                  backgroundColor: activeChase.actorColor,
                }}
              />
              {/* Player marker dot */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
                style={{
                  left: `${Math.max(2, Math.min(98, activeChase.progressRatio * 100))}%`,
                  backgroundColor: hud.activeAvatarColor,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold text-[#94A3B8]">
              <span className="truncate">{activeChase.objectiveLabel}</span>
              <span className="whitespace-nowrap text-[#CBD5E1]">
                Shift Sprint · Space Jump · E Relay
              </span>
            </div>
          </div>

          {/* Non-Blocking Live Mid-Chase Banter Pill (Zero Freeze) */}
          {activeChase.status === 'active' && activeChase.banter && (
            <div
              key={activeChase.banter.id}
              data-testid="story-chase-banter"
              role="status"
              className="animate-dialogue-slide-in flex max-w-full items-center gap-2 rounded-xl bg-[#FAF6EC]/96 px-3.5 py-2 text-[#14151C] shadow-md"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: getSpeakerAccent(activeChase.banter.speakerColor) }}
                aria-hidden="true"
              />
              <span className="font-display text-[11px] font-extrabold tracking-tight text-[#14151C] shrink-0">
                {activeChase.banter.speakerName}:
              </span>
              <span className="truncate text-[11px] font-semibold text-[#334155]">
                “{activeChase.banter.line}”
              </span>
            </div>
          )}
        </div>
      )}

      {/* Instant-Retry Panel on Chase Failure */}
      {activeChase && activeChase.status === 'failed' && !paused && (
        <div
          data-testid="story-chase-retry-panel"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#14151C]/45 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FAF6EC] p-5 text-center text-[#14151C] shadow-2xl">
            <div className="mx-auto mb-2 inline-flex rounded-lg bg-[#FEE2E2] px-2.5 py-1 font-mono-num text-[11px] font-extrabold uppercase tracking-wider text-[#DC2626]">
              {activeChase.failReason === 'target_escaped'
                ? `${activeChase.actorName} Escaped`
                : activeChase.failReason === 'caught_by_pursuer'
                  ? `Caught by ${activeChase.actorName}`
                  : 'Time Expired'}
            </div>
            <h3 className="font-display text-lg font-extrabold tracking-tight text-[#14151C]">
              {activeChase.title}
            </h3>
            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#475569]">
              Hold <strong className="text-[#14151C]">Shift</strong> to sprint-smash crates, use
              upper platforms for clean shortcuts, and flip relays to clear hazards.
            </p>
            <button
              type="button"
              data-testid="story-chase-retry-btn"
              onClick={onRetryChase}
              className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#14151C] px-4 py-2.5 font-display text-sm font-extrabold text-[#FAF6EC] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Instant Retry [R / E]</span>
            </button>
          </div>
        </div>
      )}

      {/* Top-Center Story Toast OR Random Encounter Alert Banner */}
      {!activeChase && hud.story.storyToast && !paused && !hud.isTransitioning && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-30 -translate-x-1/2 sm:top-5">
          <div
            key={hud.story.storyToast.id}
            data-testid="story-progress-toast"
            role="status"
            className="animate-dialogue-slide-in flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-4 py-2 text-[#14151C] shadow-[4px_4px_0px_#14151C]"
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full border-2 border-[#14151C]"
              style={{ backgroundColor: hud.story.storyToast.accentColor }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="font-display text-xs font-extrabold tracking-tight sm:text-[13px]">
                {hud.story.storyToast.title}
              </div>
              <div className="text-[11px] font-semibold text-[#475569]">
                {hud.story.storyToast.subtitle}
              </div>
            </div>
          </div>
        </div>
      )}

      {!activeChase &&
        !hud.story.storyToast &&
        hud.explorationProgress.toast &&
        !paused &&
        !hud.isTransitioning && (
          <div
            className={`pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 ${
              hud.activeActivity
                ? 'top-[11.25rem] sm:top-[11.5rem]'
                : 'top-[4.5rem] sm:top-[4.75rem]'
            }`}
          >
            <div
              key={hud.explorationProgress.toast.id}
              data-testid="exploration-progress-toast"
              role="status"
              className="animate-dialogue-slide-in flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-4 py-2 text-[#14151C] shadow-[4px_4px_0px_#14151C]"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full border-2 border-[#14151C]"
                style={{ backgroundColor: hud.explorationProgress.toast.accentColor }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="font-display text-xs font-extrabold tracking-tight sm:text-[13px]">
                  {hud.explorationProgress.toast.title}
                </div>
                <div className="text-[11px] font-semibold text-[#475569]">
                  {hud.explorationProgress.toast.subtitle}
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Phase 4 Timed Exploration Challenge HUD (positioned cleanly below top-right controls) */}
      {hud.activeActivity &&
        !activeChase &&
        !paused &&
        !hud.isTransitioning && (
          <div className="pointer-events-none fixed left-1/2 top-[4.5rem] z-30 flex w-[min(92vw,440px)] -translate-x-1/2 flex-col items-center sm:top-[4.75rem]">
            <div
              data-testid="exploration-activity-hud"
              data-activity-id={hud.activeActivity.id}
              data-activity-status={hud.activeActivity.status}
              className="pointer-events-auto w-full rounded-xl border-2 border-[#14151C] bg-[#14151C]/95 px-3.5 py-2.5 text-[#FAF6EC] shadow-[4px_4px_0px_#14151C]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="rounded-md px-2 py-0.5 font-mono-num text-[10px] font-extrabold tracking-wider uppercase whitespace-nowrap shrink-0 text-white"
                    style={{ backgroundColor: hud.activeActivity.accentColor }}
                  >
                    {hud.activeActivity.status === 'won'
                      ? 'Cleared'
                      : hud.activeActivity.status === 'failed'
                        ? 'Time Up'
                        : 'Challenge'}
                  </span>
                  <span className="truncate font-display text-xs font-extrabold tracking-tight text-[#FAF6EC] sm:text-[13px]">
                    {hud.activeActivity.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0 font-mono-num text-[11px] font-extrabold">
                  <span
                    data-testid="activity-hud-progress"
                    className="text-[#CBD5E1]"
                  >
                    {hud.activeActivity.completedCount}/
                    {hud.activeActivity.totalCount}
                  </span>
                  <span
                    data-testid="activity-hud-timer"
                    className={`rounded px-1.5 py-0.5 ${
                      hud.activeActivity.status === 'won'
                        ? 'bg-[#16A34A]/30 text-[#86EFAC]'
                        : hud.activeActivity.remainingSeconds <= 7
                          ? 'bg-[#EF4444]/30 text-[#FCA5A5]'
                          : 'bg-white/10 text-[#FACC15]'
                    }`}
                  >
                    {hud.activeActivity.status === 'won'
                      ? formatActivityTimeMs(hud.activeActivity.elapsedMs)
                      : `${hud.activeActivity.remainingSeconds}s`}
                  </span>
                </div>
              </div>

              <div className="relative mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-[width] duration-150"
                  style={{
                    width: `${Math.max(
                      4,
                      Math.round(
                        (hud.activeActivity.completedCount /
                          Math.max(1, hud.activeActivity.totalCount)) *
                          100
                      )
                    )}%`,
                    backgroundColor:
                      hud.activeActivity.status === 'won'
                        ? '#22C55E'
                        : hud.activeActivity.accentColor,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] font-bold text-[#CBD5E1]">
                <div className="flex min-w-0 items-center gap-1.5">
                  {(hud.activeActivity.status === 'won'
                    ? hud.activeActivity.earnedMedal
                    : hud.activeActivity.liveMedalTier) && (
                    <span
                      data-testid="activity-hud-medal"
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9.5px] font-black uppercase tracking-wider ${
                        (hud.activeActivity.status === 'won'
                          ? hud.activeActivity.earnedMedal
                          : hud.activeActivity.liveMedalTier) === 'gold'
                          ? 'bg-[#FACC15] text-[#14151C]'
                          : (hud.activeActivity.status === 'won'
                                ? hud.activeActivity.earnedMedal
                                : hud.activeActivity.liveMedalTier) === 'silver'
                            ? 'bg-[#E2E8F0] text-[#14151C]'
                            : 'bg-[#FDBA74] text-[#14151C]'
                      }`}
                    >
                      {formatMedalLabel(
                        (hud.activeActivity.status === 'won'
                          ? hud.activeActivity.earnedMedal
                          : hud.activeActivity.liveMedalTier)!
                      )}
                      {hud.activeActivity.status === 'active' ? ' Pace' : ''}
                    </span>
                  )}
                  <span className="truncate">
                    {hud.activeActivity.status === 'won'
                      ? hud.activeActivity.poundsAwarded > 0
                        ? `+${formatPounds(hud.activeActivity.poundsAwarded)} Earned${
                            hud.activeActivity.bestTimeMs !== null
                              ? ` · PB ${formatActivityTimeMs(hud.activeActivity.bestTimeMs)}`
                              : ''
                          }`
                        : hud.activeActivity.isNewBestTime &&
                            hud.activeActivity.bestTimeMs !== null
                          ? `New Overall Best: ${formatActivityTimeMs(hud.activeActivity.bestTimeMs)}`
                          : hud.activeActivity.isNewCharacterBest &&
                              hud.activeActivity.characterBestTimeMs !== null
                            ? `New ${hud.activeAvatarName} Best: ${formatActivityTimeMs(hud.activeActivity.characterBestTimeMs)}`
                            : 'Course Cleared!'
                      : `${hud.activeActivity.objectiveHint} · Gold ≤ ${formatActivityTimeMs(hud.activeActivity.medalThresholds.goldMs)}`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onRestartActivity && (
                    <button
                      type="button"
                      data-testid="activity-restart-btn"
                      onClick={onRestartActivity}
                      className="rounded-md border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-extrabold text-[#FAF6EC] hover:bg-white/20 cursor-pointer"
                    >
                      {hud.activeActivity.status === 'active' ? 'Restart' : 'Replay'}
                    </button>
                  )}
                  {onCancelActivity && (
                    <button
                      type="button"
                      data-testid="activity-cancel-btn"
                      onClick={onCancelActivity}
                      className="rounded-md border border-white/20 bg-transparent px-2 py-0.5 text-[10px] font-extrabold text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      {hud.activeActivity.status === 'active' ? 'Quit' : 'Close'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      {!hud.story.storyToast &&
        !hud.explorationProgress.toast &&
        hud.encounterAlert &&
        !paused &&
        !hud.isTransitioning && (
        <div className="pointer-events-none fixed left-1/2 top-[4.5rem] z-30 -translate-x-1/2 sm:top-[4.75rem]">
          <div
            key={hud.encounterAlert.id}
            data-testid="exploration-encounter-alert"
            role="status"
            className="animate-dialogue-slide-in inline-flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/95 px-3.5 py-2 text-[#14151C] shadow-[4px_4px_0px_#14151C] whitespace-nowrap"
          >
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#14151C]"
              style={{
                backgroundColor: hud.encounterAlert.accentColor,
                color: LIGHT_BADGE_COLORS.has(
                  hud.encounterAlert.accentColor.toUpperCase()
                )
                  ? '#14151C'
                  : '#FAF6EC',
              }}
              aria-hidden="true"
            >
              <AlertCircle className="h-3.5 w-3.5 stroke-[2.8]" />
            </span>
            <span className="font-display text-xs font-extrabold tracking-tight sm:text-[13px]">
              {hud.encounterAlert.alertText}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Zone: Dialogue Box / Encounter Card / Notice / Prompt + Clean Controls Hint */}
      <div className="flex flex-col items-center gap-2.5">
        {/* Dynamic Random Encounter Choice & Resolution Card */}
        {activeEncounter && !paused && (
          <div
            key={activeEncounter.id}
            data-testid="exploration-encounter-card"
            data-resolved={activeEncounter.resolvedOutcome ? 'true' : 'false'}
            data-stage={activeEncounter.stageNumber}
            data-total-stages={activeEncounter.totalStages}
            data-typing={isTypingDialogue ? 'true' : 'false'}
            role="dialog"
            aria-label={`Random Encounter: ${activeEncounter.title}`}
            className="animate-dialogue-slide-in pointer-events-auto w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[6px_6px_0px_#14151C]"
          >
            <div
              className="h-2 w-full transition-colors duration-200"
              style={{ backgroundColor: activeEncounter.accentColor }}
            />
            <div className="px-4 py-3 sm:px-5 sm:py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#14151C] text-xs font-black"
                    style={(() => {
                      const bg = activeEncounter.resolvedOutcome
                        ? activeEncounter.resolvedOutcome.speakerColor
                        : activeEncounter.speakerColor;
                      return {
                        backgroundColor: bg,
                        color: LIGHT_BADGE_COLORS.has(bg.toUpperCase())
                          ? '#14151C'
                          : '#FAF6EC',
                      };
                    })()}
                    aria-hidden="true"
                  >
                    !
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        data-testid="encounter-card-title"
                        className="font-display text-base font-extrabold tracking-tight text-[#14151C] leading-tight"
                      >
                        {activeEncounter.resolvedOutcome
                          ? activeEncounter.resolvedOutcome.title
                          : activeEncounter.title}
                      </div>
                      {!activeEncounter.resolvedOutcome && activeEncounter.totalStages > 1 && (
                        <span
                          data-testid="encounter-stage-badge"
                          className="rounded-md border border-[#14151C] bg-[#FEF9C3] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#14151C]"
                        >
                          Stage {activeEncounter.stageNumber}/{activeEncounter.totalStages}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[#64748B]">
                      {activeEncounter.resolvedOutcome
                        ? activeEncounter.resolvedOutcome.speakerName
                        : `${activeEncounter.speakerName} · ${activeEncounter.locationTag}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="encounter-close-btn"
                  onClick={onCloseEncounter}
                  aria-label="Close encounter"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                onClick={
                  isTypingDialogue
                    ? () => setRevealedChars(fullDialogueText.length)
                    : activeEncounter.resolvedOutcome
                      ? handleEncounterDoneAction
                      : undefined
                }
                className={`relative mt-2 min-h-[2.6rem] text-[15px] font-semibold leading-snug text-[#1E293B] ${
                  isTypingDialogue || activeEncounter.resolvedOutcome ? 'cursor-pointer' : ''
                }`}
              >
                <span aria-hidden="true" className="invisible block select-none">
                  {fullDialogueText}
                </span>
                <p
                  data-testid="encounter-card-text"
                  className="absolute inset-0 m-0"
                >
                  {visibleDialogueText}
                  {isTypingDialogue && (
                    <span
                      aria-hidden="true"
                      className="animate-typewriter-caret ml-0.5 inline-block h-[1em] w-[2.5px] translate-y-[2px] rounded-full bg-[#14151C]"
                    />
                  )}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {activeEncounter.resolvedOutcome ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {(activeEncounter.resolvedOutcome.poundsAwarded ?? 0) > 0 ? (
                        <span
                          data-testid="encounter-reward-pounds"
                          className="inline-flex items-center gap-1 rounded-lg border-2 border-[#14151C] bg-[#DCFCE7] px-2 py-0.5 text-xs font-black text-[#166534]"
                        >
                          <Wallet className="h-3.5 w-3.5 shrink-0" />
                          +{formatPounds(activeEncounter.resolvedOutcome.poundsAwarded ?? 0)}
                        </span>
                      ) : activeEncounter.resolvedOutcome.alreadyRewarded ? (
                        <span
                          data-testid="encounter-reward-repeat"
                          className="rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-bold text-[#475569]"
                        >
                          Reward Already Collected
                        </span>
                      ) : null}
                      {activeEncounter.resolvedOutcome.worldFlagNote ? (
                        <span
                          data-testid="encounter-world-flag-note"
                          className="text-xs font-bold text-[#6E4121]"
                        >
                          {activeEncounter.resolvedOutcome.worldFlagNote}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#6E4121]">
                          Event Resolved · Free Roam Continues
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      data-testid="encounter-done-btn"
                      onClick={handleEncounterDoneAction}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-4 py-2 text-xs font-extrabold text-[#FAF6EC] shadow-[3px_3px_0px_#6E4121] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Done</span>
                      <span className="rounded bg-[#FAF6EC]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                        E
                      </span>
                    </button>
                  </>
                ) : (
                  <div className="flex w-full flex-wrap items-center gap-2">
                    {activeEncounter.choices.map((choice, idx) => (
                      <button
                        key={choice.id}
                        type="button"
                        data-testid={`encounter-choice-${choice.id}`}
                        onClick={() => onSelectEncounterChoice(choice.id)}
                        className={
                          choice.triggersSpar
                            ? 'inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FEE2E2] px-3.5 py-2 text-xs font-extrabold text-[#991B1B] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FECACA] cursor-pointer whitespace-nowrap shrink-0'
                            : choice.isBrazenBluff
                              ? 'inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#991B1B] bg-[#FEF2F2] px-3.5 py-2 text-xs font-extrabold text-[#991B1B] shadow-[3px_3px_0px_#991B1B] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FEE2E2] cursor-pointer'
                              : 'inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FEF9C3] cursor-pointer'
                        }
                      >
                        <span
                          className={
                            choice.isBrazenBluff
                              ? 'rounded bg-[#991B1B] px-1.5 py-0.5 text-[10px] font-black text-[#FEF2F2]'
                              : 'rounded bg-[#14151C] px-1.5 py-0.5 text-[10px] font-black text-[#FACC15]'
                          }
                        >
                          {idx + 1}
                        </span>
                        {choice.triggersSpar && <Swords className="h-3.5 w-3.5 shrink-0" />}
                        <span>{choice.label}</span>
                        {choice.isBrazenBluff && (
                          <span
                            data-testid="encounter-choice-brazen-badge"
                            className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white"
                          >
                            Brazen Bluff
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Multi-Line Canon NPC Conversation Panel */}
        {activeDialogue && activeLine && !paused && (
          <div
            key={activeDialogue.npcId}
            data-testid="exploration-dialogue-box"
            data-typing={isTypingDialogue ? 'true' : 'false'}
            role="dialog"
            aria-label={`Conversation with ${activeDialogue.npcName}`}
            className="animate-dialogue-slide-in pointer-events-auto w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[6px_6px_0px_#14151C]"
          >
            <div
              className="h-2 w-full transition-colors duration-200"
              style={{
                backgroundColor: getSpeakerAccent(activeLine.speakerColor),
              }}
            />
            <div className="px-4 py-3 sm:px-5 sm:py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {(() => {
                    const speakerDef = getColouriteById(activeLine.speakerId);
                    const isPlayableSpeaker = Boolean(speakerDef.playableFighterId);
                    return (
                      <>
                        {isPlayableSpeaker ? (
                          <span
                            className="inline-flex h-4 w-4 shrink-0 rotate-45 items-center justify-center rounded-[2px] border-2 border-[#14151C] transition-colors duration-200"
                            style={{ backgroundColor: activeLine.speakerColor }}
                            aria-hidden="true"
                          >
                            <span className="h-1 w-1 rounded-full bg-white" />
                          </span>
                        ) : (
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#14151C] transition-colors duration-200"
                            style={{ backgroundColor: activeLine.speakerColor }}
                            aria-hidden="true"
                          />
                        )}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                          <span
                            data-testid="dialogue-speaker-name"
                            className="font-display text-base font-extrabold tracking-tight text-[#14151C]"
                          >
                            {activeLine.speakerName}
                          </span>
                          <span
                            data-testid="dialogue-speaker-role-badge"
                            className={
                              isPlayableSpeaker
                                ? 'rounded border border-[#FACC15] bg-[#14151C] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#FACC15]'
                                : 'rounded border border-[#64748B]/40 bg-[#E2E8F0] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#334155]'
                            }
                          >
                            {isPlayableSpeaker ? '◆ Playable' : '● NPC'}
                          </span>
                          <span className="text-xs font-semibold text-[#64748B]">
                            {speakerDef.role} ·{' '}
                            <span className="tabular-nums">
                              {activeDialogue.lineIndex + 1} / {activeDialogue.lines.length}
                            </span>
                          </span>
                          {activeDialogue.memoryContext && (
                            <span
                              data-testid="dialogue-memory-note"
                              className="text-xs font-bold text-[#B45309]"
                            >
                              · Remembers: {activeDialogue.memoryContext.label}
                            </span>
                          )}
                          {activeDialogue.errandAction && (
                            <span
                              data-testid="dialogue-errand-badge"
                              className="rounded border border-[#14151C] px-1.5 py-0.5 font-mono-num text-[9px] font-black uppercase tracking-wider text-white"
                              style={{
                                backgroundColor:
                                  activeDialogue.errandAction.accentColor,
                              }}
                            >
                              {activeDialogue.errandAction.kind === 'turn_in'
                                ? `Turn In · +${formatPounds(activeDialogue.errandAction.rewardPounds)}`
                                : activeDialogue.errandAction.kind === 'offer'
                                  ? `Errand · ${formatPounds(activeDialogue.errandAction.rewardPounds)}`
                                  : 'Errand Active'}
                            </span>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  data-testid="dialogue-close-btn"
                  onClick={onCloseDialogue}
                  aria-label="Close conversation"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                onClick={handleDialogueNextAction}
                className="relative mt-2 min-h-[2.6rem] text-[15px] font-semibold leading-snug text-[#1E293B] cursor-pointer"
              >
                <span aria-hidden="true" className="invisible block select-none">
                  {fullDialogueText}
                </span>
                <p
                  data-testid="dialogue-line-text"
                  className="absolute inset-0 m-0"
                >
                  {visibleDialogueText}
                  {isTypingDialogue && (
                    <span
                      aria-hidden="true"
                      className="animate-typewriter-caret ml-0.5 inline-block h-[1em] w-[2.5px] translate-y-[2px] rounded-full bg-[#14151C]"
                    />
                  )}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {activeDialogue.canSwap && activeDialogue.playableFighterId && (
                    <button
                      type="button"
                      data-testid="dialogue-swap-btn"
                      onClick={() => onSwitchAvatar(activeDialogue.playableFighterId!)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] px-3.5 py-2 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FEF9C3] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Play as {activeDialogue.npcName}</span>
                    </button>
                  )}

                  {activeDialogue.canSpar && activeDialogue.playableFighterId && (
                    <button
                      type="button"
                      data-testid="dialogue-spar-btn"
                      onClick={() => onStartQuickSpar(activeDialogue.playableFighterId!)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FEE2E2] px-3.5 py-2 text-xs font-extrabold text-[#991B1B] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FECACA] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      <span>Quick Spar</span>
                    </button>
                  )}

                  {activeDialogue.errandAction &&
                    activeDialogue.errandAction.kind !== 'reminder' &&
                    onAcceptOrCompleteErrand && (
                      <button
                        type="button"
                        data-testid="dialogue-errand-action-btn"
                        onClick={onAcceptOrCompleteErrand}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#F0FDF4] px-3.5 py-2 text-xs font-extrabold text-[#166534] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {activeDialogue.errandAction.kind === 'turn_in'
                            ? `Turn In (+${formatPounds(activeDialogue.errandAction.rewardPounds)})`
                            : 'Accept Errand'}
                        </span>
                      </button>
                    )}

                  {activeDialogue.giftOptions &&
                    activeDialogue.giftOptions.map((gift) => (
                      <button
                        key={gift.snackId}
                        type="button"
                        data-testid={`dialogue-gift-btn-${gift.snackId}`}
                        onClick={() => onGiftSnack(gift.snackId)}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FEF3C7] px-3.5 py-2 text-xs font-extrabold text-[#78350F] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FDE68A] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>
                          Give {gift.label} ({gift.heldCount})
                        </span>
                      </button>
                    ))}
                </div>

                <button
                  type="button"
                  data-testid="dialogue-next-btn"
                  onClick={handleDialogueNextAction}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-4 py-2 text-xs font-extrabold text-[#FAF6EC] shadow-[3px_3px_0px_#6E4121] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {isLastDialogueLine
                      ? activeDialogue.errandAction?.kind === 'offer'
                        ? 'Accept & Go'
                        : activeDialogue.errandAction?.kind === 'turn_in'
                          ? `Collect ${formatPounds(activeDialogue.errandAction.rewardPounds)}`
                          : 'Done'
                      : 'Next'}
                  </span>
                  <span className="rounded bg-[#FAF6EC]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                    E
                  </span>
                  {!isLastDialogueLine && <ChevronRight className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeDiscovery && !activeDialogue && !activeEncounter && !activeStoryScene && (
          <div
            data-testid="exploration-discovery-modal"
            role="dialog"
            aria-label={activeDiscovery.title}
            className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl border-2 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[6px_6px_0px_#14151C]"
          >
            <div
              className="h-2 w-full"
              style={{ backgroundColor: activeDiscovery.accentColor }}
            />
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-testid="discovery-modal-badge"
                      className="rounded-md border border-[#14151C] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white"
                      style={{ backgroundColor: activeDiscovery.accentColor }}
                    >
                      {activeDiscovery.isFirstDiscovery
                        ? `New Discovery · ${activeDiscovery.discoveredCount}/${activeDiscovery.totalDiscoveries}`
                        : `Field Guide Discovery · ${activeDiscovery.discoveredCount}/${activeDiscovery.totalDiscoveries}`}
                    </span>
                    <span className="text-[11px] font-bold text-[#64748B]">
                      {activeDiscovery.subtitle}
                    </span>
                  </div>
                  <h3
                    data-testid="discovery-modal-title"
                    className="font-display mt-1 text-base font-black text-[#14151C]"
                  >
                    {activeDiscovery.title}
                  </h3>
                </div>
                <button
                  type="button"
                  data-testid="discovery-close-btn"
                  onClick={onCloseDiscovery}
                  aria-label="Close discovery"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-[#14151C] bg-[#E2E8F0] text-[#14151C] hover:bg-[#CBD5E1] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2.5 rounded-xl border border-[#14151C]/15 bg-[#FFFFFF] px-3.5 py-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#475569]">
                  {activeDiscovery.loreHeading}
                </div>
                <p
                  data-testid="discovery-modal-lore"
                  className="mt-1 text-xs font-semibold leading-relaxed text-[#1E293B]"
                >
                  {activeDiscovery.loreBody}
                </p>
              </div>

              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#14151C]/15 bg-[#F1ECE0] px-3 py-2">
                <span
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#14151C]"
                  style={{ backgroundColor: activeDiscovery.characterColor }}
                  aria-hidden="true"
                />
                <div className="min-w-0 text-xs leading-snug text-[#1E293B]">
                  <span className="font-black text-[#14151C]">
                    {activeDiscovery.characterName}:
                  </span>{' '}
                  <span
                    data-testid="discovery-modal-remark"
                    className="font-semibold italic"
                  >
                    “{activeDiscovery.characterRemark}”
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  {activeDiscovery.isFirstDiscovery && (
                    <span
                      data-testid="discovery-stamp-earned-badge"
                      className="rounded-md border border-[#14151C] bg-[#FEF08A] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#14151C]"
                    >
                      Stamp Earned
                    </span>
                  )}
                  {activeDiscovery.poundsAwarded > 0 && (
                    <span
                      data-testid="discovery-reward-pounds"
                      className="rounded-md border border-[#14151C] bg-[#DCFCE7] px-2 py-0.5 font-mono-num text-[11px] font-black text-[#166534]"
                    >
                      +{formatPounds(activeDiscovery.poundsAwarded)}
                    </span>
                  )}
                  {activeDiscovery.rewardReason && (
                    <span className="text-[11px] font-bold leading-tight text-[#15803D]">
                      {activeDiscovery.rewardReason}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  data-testid="discovery-continue-btn"
                  onClick={onCloseDiscovery}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#14151C] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF6EC] shadow-[2px_2px_0px_rgba(20,21,28,0.25)] transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Continue</span>
                  <span className="rounded bg-[#FAF6EC]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                    E
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {hud.activeNotice && !activeDialogue && !activeEncounter && !activeDiscovery && (
          <div
            data-testid="exploration-notice"
            role="status"
            className="pointer-events-auto flex w-full max-w-lg items-start justify-between gap-3 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC] px-4 py-3 text-[#14151C] shadow-[5px_5px_0px_#14151C]"
          >
            <div className="min-w-0">
              <div className="font-display text-sm font-extrabold text-[#14151C]">
                {hud.activeNotice.title}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                {hud.activeNotice.body}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Dismiss notice"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-[#14151C] bg-[#E2E8F0] text-[#14151C] hover:bg-[#CBD5E1] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {hud.nearbyInteractable && !anyModalOpen && !hud.isTransitioning && (
          <button
            type="button"
            data-testid="exploration-interact-prompt"
            onClick={onTriggerInteract}
            className="pointer-events-auto inline-flex min-h-[38px] items-center gap-2 rounded-lg border-2 border-[#14151C] bg-[#FEF9C3] px-3.5 py-1.5 text-xs font-extrabold text-[#14151C] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <span className="rounded bg-[#14151C] px-1.5 py-0.5 text-[11px] font-black text-[#FACC15]">
              E
            </span>
            <span>{hud.nearbyInteractable.promptText}</span>
            {hud.nearbyInteractable.secondaryHint && (
              <span
                className={
                  hud.nearbyInteractable.isNpc && hud.nearbyInteractable.isPlayableNpc
                    ? 'rounded border border-[#FACC15] bg-[#14151C] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#FACC15]'
                    : hud.nearbyInteractable.isNpc
                      ? 'rounded border border-[#64748B]/40 bg-[#E2E8F0] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#334155]'
                      : 'rounded border border-[#14151C]/35 bg-[#FDE047]/80 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#14151C]'
                }
              >
                {hud.nearbyInteractable.isNpc
                  ? hud.nearbyInteractable.isPlayableNpc
                    ? `◆ ${hud.nearbyInteractable.secondaryHint}`
                    : `● ${hud.nearbyInteractable.secondaryHint}`
                  : hud.nearbyInteractable.secondaryHint}
              </span>
            )}
            {hud.nearbyInteractable.isNpc && (
              <span
                data-testid="interact-prompt-nudge-hint"
                className="ml-0.5 inline-flex items-center gap-1 border-l border-[#14151C]/25 pl-2 text-[11px] font-extrabold text-[#334155]"
              >
                <span className="rounded bg-[#14151C]/85 px-1.5 py-0.5 text-[10px] font-black text-[#FAF6EC]">
                  F
                </span>
                <span>Nudge</span>
              </span>
            )}
          </button>
        )}

        {!anyModalOpen && !hud.isTransitioning && (
          controlsExpanded ? (
            <div
              data-testid="exploration-controls-bar"
              className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-y-1 rounded-lg border-2 border-[#14151C]/80 bg-[#14151C]/92 px-3.5 py-1.5 text-[11px] font-bold text-[#F8FAFC]"
            >
              <span>A / D Move</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>Shift Sprint</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>Space Jump (×2)</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>E Interact</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>F Nudge</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>C Switch</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>M Map</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>J Journal</span>
              <span className="mx-2 text-[#94A3B8]">·</span>
              <span>Esc Pause</span>
              <button
                type="button"
                data-testid="exploration-controls-toggle-btn"
                onClick={() => setControlsExpanded(false)}
                aria-label="Hide controls bar"
                className="ml-2.5 inline-flex h-5 w-5 items-center justify-center rounded bg-[#FAF6EC]/15 text-[#FAF6EC] transition-colors hover:bg-[#FAF6EC]/28 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="exploration-controls-toggle-btn"
              onClick={() => setControlsExpanded(true)}
              aria-label="Show Free Roam keyboard controls"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#FAF6EC]/20 bg-[#14151C]/72 px-3 py-1 text-[10px] font-extrabold tracking-wide text-[#E2E8F0] backdrop-blur-xs transition-colors hover:bg-[#14151C]/92 hover:text-[#FAF6EC] cursor-pointer"
            >
              <span className="rounded bg-[#FAF6EC]/15 px-1 text-[9px] font-black text-[#FACC15]">
                ?
              </span>
              <span>Controls</span>
            </button>
          )
        )}
      </div>

      {/* Geographical World Map Modal (M) */}
      {hud.worldMapOpen && !paused && (
        <WorldMapModal
          currentAreaId={hud.areaId}
          discoveredAreaIds={hud.discoveredAreaIds}
          persistedBrokenSetPieces={hud.persistedBrokenSetPieces}
          persistedRelayStates={hud.persistedRelayStates}
          activeAvatarName={hud.activeAvatarName}
          activeAvatarColor={hud.activeAvatarColor}
          playerX={hud.playerX}
          playerY={hud.playerY}
          activeDestinationLocationId={hud.activeDestinationLocationId}
          activeWayfinderTarget={hud.activeWayfinderTarget}
          activeWorldEvents={hud.activeWorldEvents}
          onSetDestination={onSetDestination}
          onSetAreaDestination={onSetAreaDestination}
          onSetPointDestination={onSetPointDestination}
          onClearDestination={onClearDestination}
          onClose={onCloseWorldMap}
        />
      )}

      {/* Update 2D.1: Police Station Episode 6 Case & Notice Board Modal */}
      {hud.policeCaseBoardOpen && !paused && (
        <PoliceCaseBoardModal
          activeAvatarId={hud.activeAvatarId}
          activeAvatarName={hud.activeAvatarName}
          activeAvatarColor={hud.activeAvatarColor}
          onClose={onClosePoliceCaseBoard}
        />
      )}

      {/* Update 2D.3 Phase 2: Arcade High Score & Course Mastery Board Modal */}
      {hud.arcadeHighScoreBoardOpen && !paused && (
        <ArcadeHighScoreBoardModal
          activeAvatarId={hud.activeAvatarId}
          activeAvatarName={hud.activeAvatarName}
          activeAvatarColor={hud.activeAvatarColor}
          explorationProgress={hud.explorationProgress}
          onClose={onCloseArcadeHighScoreBoard}
        />
      )}

      {/* Update 2D.3 Phase 3: Shopping Counters Modal */}
      {hud.activeShopId !== null && !paused && (
        <ExplorationShopModal
          shopId={hud.activeShopId}
          explorationProgress={hud.explorationProgress}
          onBuyKeepsake={onBuyKeepsake}
          onBuySnack={onBuySnack}
          onClose={onCloseShop}
        />
      )}

      {/* Update 2D.3 Phase 3: The Arcade Claw Machine Modal */}
      {hud.clawMachineOpen && !paused && (
        <ClawMachineModal
          explorationProgress={hud.explorationProgress}
          onResolveAttempt={onResolveClawAttempt}
          onClose={onCloseClawMachine}
        />
      )}

      {/* Update 2D.3 Phase 3: Green's Living Room 15-Slot Keepsake Shelf Modal */}
      {hud.keepsakeShelfOpen && !paused && (
        <KeepsakeShelfModal
          explorationProgress={hud.explorationProgress}
          onClose={onCloseKeepsakeShelf}
        />
      )}

      {/* Post-Game Living Town: Boss Rematch & Cutscene Theater Modal */}
      {hud.postGameTheaterOpen &&
        !paused &&
        onClosePostGameTheater &&
        onLaunchBossRematch &&
        onLaunchTheaterCutscene &&
        onStartWaffleCupSprint &&
        onEquipPostGameBadge && (
          <PostGameTheaterModal
            postGameProgress={hud.postGameProgress}
            activeAvatarId={hud.activeAvatarId}
            onClose={onClosePostGameTheater}
            onLaunchBossRematch={onLaunchBossRematch}
            onLaunchTheaterCutscene={onLaunchTheaterCutscene}
            onStartWaffleCupSprint={onStartWaffleCupSprint}
            onEquipPostGameBadge={onEquipPostGameBadge}
          />
        )}

      {/* Mission Journal Modal (J) */}
      {hud.story.journalOpen && !paused && (
        <div
          data-testid="story-journal-modal"
          role="dialog"
          aria-modal="true"
          aria-label="The Spectrum Leak — Mission Journal"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#9333EA]">
            {/* Journal Header with Campaign / Field Guide Tab Switcher */}
            <div className="border-b-2 border-[#14151C] bg-[#14151C] px-5 py-4 text-[#FAF6EC]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono-num text-[11px] font-extrabold tracking-wider text-[#C084FC] uppercase">
                    {journalTab === 'campaign' ? (
                      <>
                        Flagship Campaign · {hud.story.completedMissionIds.length}/
                        {TOTAL_CAMPAIGN_MISSIONS} Missions Cleared ·{' '}
                        {hud.story.completedActNumbers.length}/{STORY_ACTS.length} Acts ·{' '}
                        {hud.story.sandboxUnlockAllMissions
                          ? 'DEBUG / SANDBOX OVERRIDE ACTIVE'
                          : `Linear Progression (1 → ${TOTAL_CAMPAIGN_MISSIONS})`}
                      </>
                    ) : (
                      <>
                        Exploration Progress · {hud.explorationProgress.fieldGuideStamps.length}/
                        {hud.explorationProgress.totalStamps} Stamps ·{' '}
                        {formatPounds(hud.explorationProgress.pounds)} Balance
                      </>
                    )}
                  </div>
                  <h2 className="font-display mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                    {journalTab === 'campaign'
                      ? 'The Spectrum Leak — Mission Journal'
                      : 'COLOURS Field Guide & Wallet'}
                  </h2>
                </div>
                <button
                  type="button"
                  data-testid="story-journal-close-btn"
                  onClick={onCloseStoryJournal}
                  aria-label="Close mission journal"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#FAF6EC]/30 bg-[#1E202B] text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                role="tablist"
                aria-label="Journal sections"
                className="mt-3 inline-flex items-center gap-1 rounded-xl border border-[#FAF6EC]/20 bg-[#1E202B] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={journalTab === 'campaign'}
                  data-testid="journal-tab-campaign"
                  onClick={() => setJournalTab('campaign')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    journalTab === 'campaign'
                      ? 'bg-[#FAF6EC] text-[#14151C]'
                      : 'text-[#CBD5E1] hover:text-[#FAF6EC]'
                  }`}
                >
                  Campaign ({hud.story.completedMissionIds.length}/{TOTAL_CAMPAIGN_MISSIONS})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={journalTab === 'field_guide'}
                  data-testid="journal-tab-field-guide"
                  onClick={() => setJournalTab('field_guide')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    journalTab === 'field_guide'
                      ? 'bg-[#FAF6EC] text-[#14151C]'
                      : 'text-[#CBD5E1] hover:text-[#FAF6EC]'
                  }`}
                >
                  Field Guide ({hud.explorationProgress.fieldGuideStamps.length}/
                  {hud.explorationProgress.totalStamps}) ·{' '}
                  {formatPounds(hud.explorationProgress.pounds)}
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {journalTab === 'field_guide' ? (
                <FieldGuidePanel
                  explorationProgress={hud.explorationProgress}
                  worldTime={hud.worldTime}
                  worldWeather={hud.worldWeather}
                  activeAreaId={hud.areaId}
                  activeAvatarId={hud.activeAvatarId}
                  characterLocations={hud.characterLocations}
                  discoveredAreaIds={hud.discoveredAreaIds}
                  activeWorldEvents={hud.activeWorldEvents}
                  activeWayfinderAreaId={
                    hud.activeWayfinderTarget?.kind === 'area'
                      ? hud.activeWayfinderTarget.areaId
                      : hud.navigationSummary?.targetAreaId ?? null
                  }
                  onRouteToArea={
                    onSetAreaDestination
                      ? (targetAreaId) => {
                          onSetAreaDestination(targetAreaId);
                          onCloseStoryJournal();
                        }
                      : undefined
                  }
                />
              ) : (
                <>
              {/* Story Duel Difficulty Selector */}
              <section
                data-testid="story-difficulty-panel"
                className="flex flex-col gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-extrabold text-[#14151C]">
                    Story Duel Difficulty
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                    {STORY_DIFFICULTY_OPTIONS.find((o) => o.id === hud.story.storyDifficulty)?.summary}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Story Duel Difficulty"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#14151C] bg-[#F1F5F9] p-1"
                >
                  {STORY_DIFFICULTY_OPTIONS.map((opt) => {
                    const selected = hud.story.storyDifficulty === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`story-difficulty-${opt.id}`}
                        aria-pressed={selected}
                        onClick={() => onSetStoryDifficulty(opt.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'border-2 border-[#14151C] bg-[#FACC15] text-[#14151C] shadow-[2px_2px_0px_#14151C]'
                            : 'border-2 border-transparent text-[#475569] hover:text-[#14151C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Five-Act Campaign Registry (Acts I–V, Missions 1–30) */}
              {STORY_ACTS.map((act) => {
                const actClearedCount = act.missionIds.filter((id) =>
                  hud.story.completedMissionIds.includes(id)
                ).length;
                const isActComplete = hud.story.completedActNumbers.includes(
                  act.actNumber
                );
                const prevActNumber = act.actNumber > 1 ? ((act.actNumber - 1) as 1 | 2 | 3 | 4) : null;
                const prevActRoman = prevActNumber
                  ? getStoryActByNumber(prevActNumber).roman
                  : null;
                const isPrevActComplete =
                  prevActNumber === null ||
                  hud.story.completedActNumbers.includes(prevActNumber);
                const isActLockedByProgression =
                  !isPrevActComplete && !hud.story.sandboxUnlockAllMissions;
                const hasPlayableMissions = act.playableMissions.length > 0;

                return (
                  <section
                    key={act.actNumber}
                    data-testid={`journal-act${act.actNumber}-section`}
                    className={
                      act.actNumber > 1
                        ? 'border-t-2 border-[#14151C]/12 pt-4'
                        : undefined
                    }
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display flex items-center gap-2 text-base font-extrabold text-[#14151C]">
                        {act.actNumber > 1 && (
                          <Sparkles
                            className="h-4 w-4"
                            style={{ color: act.accentColor }}
                          />
                        )}
                        <span>
                          Act {act.roman}: {act.title} ({act.missionRangeLabel})
                        </span>
                      </h3>
                      <span
                        data-testid={`journal-act${act.actNumber}-progress`}
                        className="font-mono-num text-xs font-extrabold"
                        style={{ color: act.accentColor }}
                      >
                        {isActComplete
                          ? `ACT ${act.roman} COMPLETE`
                          : isActLockedByProgression && prevActRoman
                            ? `LOCKED · CLEAR ACT ${prevActRoman} FIRST`
                            : !hasPlayableMissions
                              ? `${actClearedCount} / ${act.missionIds.length} Cleared · Upcoming`
                              : `${actClearedCount} / ${act.missionIds.length} Cleared`}
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {act.missions.map((entry) => {
                        const m = entry.definition;
                        const unlock = hud.story.missionUnlocks[entry.id];
                        const isUnlocked = Boolean(unlock?.unlocked);
                        const isSandboxOverride = Boolean(
                          isUnlocked &&
                            !unlock?.unlockedByProgression &&
                            hud.story.sandboxUnlockAllMissions
                        );
                        const isCompleted = hud.story.completedMissionIds.includes(
                          entry.id
                        );
                        const isActive = hud.story.activeMissionId === entry.id;
                        const lead = getColouriteById(entry.leadFighterId);
                        const isWhiteLead = entry.leadFighterId === 'white';
                        const missionNumLabel =
                          entry.missionNumber < 10
                            ? `0${entry.missionNumber}`
                            : `${entry.missionNumber}`;
                        const hasHandoff = Boolean(
                          m?.steps.some(
                            (s) =>
                              s.switchLeadToFighterId &&
                              s.switchLeadToFighterId !== m.leadFighterId
                          )
                        );
                        const hasChoices = Boolean(
                          m?.steps.some((s) =>
                            s.scene.beats.some((b) =>
                              Boolean(b.choices && b.choices.length > 0)
                            )
                          )
                        );
                        const hasBossPhase2 = Boolean(
                          m?.steps.some((s) =>
                            Boolean(
                              s.triggersSpar?.bossPhase2Enabled ||
                                s.triggersSpar?.isBoss
                            )
                          )
                        );
                        const subtitleText =
                          m?.subtitle ?? `Act ${act.roman}: ${act.title}`;

                        return (
                          <div
                            key={entry.id}
                            data-testid={`journal-mission-${entry.missionNumber}`}
                            data-locked={isUnlocked ? 'false' : 'true'}
                            data-playable={m ? 'true' : 'false'}
                            className={`flex flex-col justify-between gap-2.5 rounded-xl border-2 p-3.5 ${
                              !isUnlocked
                                ? 'border-[#14151C]/20 bg-[#F1F5F9]/90 opacity-80'
                                : isActive
                                  ? 'border-[#14151C] bg-[#FEF9C3]'
                                  : isCompleted
                                    ? 'border-[#14151C]/40 bg-[#F0FDF4]'
                                    : !m
                                      ? 'border-[#14151C]/25 bg-[#F8FAFC]'
                                      : 'border-[#14151C]/25 bg-[#FFFFFF]'
                            }`}
                            style={
                              isActive
                                ? { boxShadow: `4px 4px 0px ${act.accentColor}` }
                                : undefined
                            }
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#14151C] ${
                                  !isUnlocked
                                    ? 'bg-[#E2E8F0] grayscale'
                                    : isWhiteLead
                                      ? 'bg-[#CBD5E1]'
                                      : 'bg-[#F8FAFC]'
                                }`}
                              >
                                <ColouritePortrait id={entry.leadFighterId} size={44} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="font-mono-num text-[10px] font-extrabold"
                                    style={{
                                      color:
                                        act.actNumber === 1
                                          ? '#64748B'
                                          : act.accentColor,
                                    }}
                                  >
                                    MISSION {missionNumLabel}/{TOTAL_CAMPAIGN_MISSIONS} ·{' '}
                                    {lead.name.toUpperCase()}
                                    {hasBossPhase2
                                      ? act.actNumber === 3 || act.actNumber === 5
                                        ? ' · BOSS FINALE'
                                        : ' · BOSS'
                                      : hasHandoff && hasChoices
                                        ? ' · CHOICE + RELAY'
                                        : hasHandoff
                                          ? ' → RELAY'
                                          : hasChoices
                                            ? ' · CHOICE'
                                            : ''}
                                  </span>
                                  {!isUnlocked ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#64748B]">
                                      <Lock className="h-3 w-3" />
                                      Locked
                                    </span>
                                  ) : !m ? (
                                    <span
                                      className="text-[10px] font-extrabold"
                                      style={{ color: act.accentColor }}
                                    >
                                      Unlocked
                                    </span>
                                  ) : isActive && isCompleted ? (
                                    <span
                                      className="text-[10px] font-extrabold"
                                      style={{ color: act.accentColor }}
                                    >
                                      Replaying
                                    </span>
                                  ) : isCompleted ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#15803D]">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Cleared
                                    </span>
                                  ) : isSandboxOverride ? (
                                    <span className="text-[10px] font-extrabold text-[#B45309]">
                                      Sandbox
                                    </span>
                                  ) : isActive ? (
                                    <span
                                      className="text-[10px] font-extrabold"
                                      style={{ color: act.accentColor }}
                                    >
                                      Active
                                    </span>
                                  ) : null}
                                </div>
                                <div className="font-display mt-0.5 text-sm font-extrabold text-[#14151C] leading-snug">
                                  {entry.title}
                                </div>
                                <div className="mt-0.5 text-[11px] font-semibold text-[#475569]">
                                  {subtitleText}
                                </div>
                              </div>
                            </div>

                            {isUnlocked && m ? (
                              <button
                                type="button"
                                data-testid={`journal-launch-m${entry.missionNumber}`}
                                onClick={() => {
                                  if (
                                    isActive &&
                                    !isCompleted &&
                                    hud.activeAvatarId === m.leadFighterId
                                  ) {
                                    onCloseStoryJournal();
                                  } else {
                                    onBeginStoryMission(m.id);
                                  }
                                }}
                                className={`inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] px-3 py-1.5 text-xs font-extrabold transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap ${
                                  isActive
                                    ? 'bg-[#14151C] text-[#FAF6EC]'
                                    : isSandboxOverride
                                      ? 'bg-[#FEF3C7] text-[#14151C] hover:bg-[#FDE68A]'
                                      : 'bg-[#FFFFFF] text-[#14151C] hover:bg-[#F1F5F9]'
                                }`}
                              >
                                {isActive &&
                                !isCompleted &&
                                hud.activeAvatarId === m.leadFighterId ? (
                                  <Play className="h-3.5 w-3.5 text-[#FACC15]" />
                                ) : (
                                  <Users className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {isCompleted
                                    ? `Replay as ${lead.name}`
                                    : isActive &&
                                        hud.activeAvatarId === m.leadFighterId
                                      ? 'In Progress · Continue'
                                      : isSandboxOverride
                                        ? `Sandbox: Play as ${lead.name}`
                                        : hud.activeAvatarId === m.leadFighterId
                                          ? `Begin Mission as ${lead.name}`
                                          : `Switch to ${lead.name} & Begin`}
                                </span>
                              </button>
                            ) : isUnlocked && !m ? (
                              <button
                                type="button"
                                disabled
                                data-testid={`journal-upcoming-m${entry.missionNumber}`}
                                className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C]/25 bg-[#F1F5F9] px-3 py-1.5 text-[11px] font-extrabold text-[#334155] cursor-not-allowed"
                              >
                                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">
                                  Unlocked · Act {act.roman} Content Coming Soon
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                data-testid={`journal-locked-m${entry.missionNumber}`}
                                className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C]/20 bg-[#E2E8F0] px-3 py-1.5 text-[11px] font-extrabold text-[#475569] cursor-not-allowed"
                              >
                                <Lock className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">
                                  {unlock?.prerequisiteLabel ??
                                    'Complete previous mission first'}
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              {/* Turquoise's 6 Stabiliser Relay Side Missions (Act I + Act II) */}
              <section className="border-t-2 border-[#14151C]/12 pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display flex items-center gap-2 text-base font-extrabold text-[#14151C]">
                    <Radio className="h-4 w-4 text-[#059669]" />
                    <span>Side Missions · Turquoise&apos;s Stabiliser Relays</span>
                  </h3>
                  <span className="font-mono-num text-xs font-extrabold text-[#059669]">
                    {hud.story.completedSideMissionIds.length} / {ALL_STORY_SIDE_MISSIONS.length} Calibrated
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ALL_STORY_SIDE_MISSIONS.map((relay) => {
                    const done = hud.story.completedSideMissionIds.includes(relay.id);
                    const relayActLabel = relay.act === 2 ? 'Act II' : 'Act I';
                    return (
                      <div
                        key={relay.id}
                        data-testid={`journal-relay-${relay.id}`}
                        className={`rounded-xl border-2 p-3 ${
                          done
                            ? 'border-[#15803D] bg-[#ECFDF5]'
                            : 'border-[#14151C]/25 bg-[#FFFFFF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-extrabold text-[#14151C]">
                            {relay.title}
                          </span>
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                          ) : (
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#A855F7]" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] font-semibold text-[#475569]">
                          {relay.subtitle}
                        </p>
                        <div className="mt-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#059669]">
                          {done
                            ? `${relayActLabel} · Calibrated`
                            : `${relayActLabel} · Visit ${relay.areaLabel} · Press E`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Five-Act Campaign Progression Summary Banner */}
              <section
                data-testid="journal-campaign-complete-banner"
                className="border-t-2 border-[#14151C]/12 pt-4"
              >
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#14151C] px-4 py-3 text-[#14151C] ${
                    hud.story.campaignCompleted
                      ? 'bg-[#ECFDF5] shadow-[3px_3px_0px_#059669]'
                      : hud.story.sandboxUnlockAllMissions
                        ? 'bg-[#FFFBEB] shadow-[3px_3px_0px_#D97706]'
                        : 'bg-[#F8FAFC] shadow-[3px_3px_0px_#9333EA]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles
                      className={`h-4 w-4 shrink-0 ${
                        hud.story.campaignCompleted
                          ? 'text-[#059669]'
                          : hud.story.sandboxUnlockAllMissions
                            ? 'text-[#D97706]'
                            : 'text-[#7E22CE]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div
                        className={`font-display text-xs font-extrabold uppercase tracking-wider ${
                          hud.story.campaignCompleted
                            ? 'text-[#047857]'
                            : hud.story.sandboxUnlockAllMissions
                              ? 'text-[#B45309]'
                              : 'text-[#6D28D9]'
                        }`}
                      >
                        {hud.story.campaignCompleted
                          ? `Full ${TOTAL_CAMPAIGN_MISSIONS}-Mission Campaign Complete`
                          : hud.story.sandboxUnlockAllMissions
                            ? `Debug / Sandbox Mode Active — Playable Missions Temporarily Unlocked`
                            : hud.story.act3Completed
                              ? `Acts I–III Cleared (${hud.story.completedMissionIds.length}/${TOTAL_CAMPAIGN_MISSIONS}) · Act IV Ready`
                              : `Linear Campaign Progression — Clear Missions in Order (1 → ${TOTAL_CAMPAIGN_MISSIONS})`}
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#334155]">
                        {hud.story.campaignCompleted
                          ? `Every mission across Acts I–V is cleared and ready to replay anytime alongside Free Roam and Turquoise’s ${ALL_STORY_SIDE_MISSIONS.length} Stabiliser Relays.`
                          : hud.story.sandboxUnlockAllMissions
                            ? 'Playable missions are unlocked for testing only. Real StorySaveData progression, canonical flags, and completion status remain protected.'
                            : hud.story.act3Completed
                              ? 'Acts I–III are complete and Mission 19 (Quiet Hours) is unlocked in the registry. Replay any cleared mission without altering your canonical choices.'
                              : 'Complete each mission in chronological order across Acts I–V. Cleared missions stay replayable anytime without overwriting canonical choices.'}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 rounded-lg border-2 border-[#14151C] bg-[#14151C] px-2.5 py-1 text-xs font-black text-[#00F08A]">
                    {hud.story.completedMissionIds.length}/{TOTAL_CAMPAIGN_MISSIONS}
                  </span>
                </div>
              </section>

              {/* Developer / Sandbox Mission Unlock Tooling (demoted cleanly to Journal footer) */}
              {onToggleSandboxUnlockAll && (
                <section
                  data-testid="story-sandbox-panel"
                  className={`flex flex-col gap-2 rounded-xl border px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between ${
                    hud.story.sandboxUnlockAllMissions
                      ? 'border-2 border-[#D97706] bg-[#FFFBEB]'
                      : 'border-dashed border-[#14151C]/20 bg-[#F1F5F9]/75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#475569]">
                        Sandbox / Debug Mission Override
                      </span>
                      <span
                        data-testid="story-sandbox-status"
                        className={`rounded px-1.5 py-0.5 font-mono-num text-[9px] font-black uppercase ${
                          hud.story.sandboxUnlockAllMissions
                            ? 'bg-[#D97706] text-white'
                            : 'bg-[#E2E8F0] text-[#64748B]'
                        }`}
                      >
                        {hud.story.sandboxUnlockAllMissions ? 'SANDBOX ACTIVE' : 'OFF · LINEAR'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#64748B]">
                      {hud.story.sandboxUnlockAllMissions
                        ? `Temporary override active — all ${ALL_STORY_MISSIONS.length} playable missions (${TOTAL_CAMPAIGN_MISSIONS} registered) are launchable without modifying saved story progression.`
                        : `Optional replay tool: temporarily unlock all ${ALL_STORY_MISSIONS.length} playable missions (${TOTAL_CAMPAIGN_MISSIONS} registered) for testing or free replay.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="story-sandbox-toggle-btn"
                    aria-pressed={hud.story.sandboxUnlockAllMissions}
                    onClick={() =>
                      onToggleSandboxUnlockAll(!hud.story.sandboxUnlockAllMissions)
                    }
                    className={`inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#14151C]/35 px-3 py-1 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      hud.story.sandboxUnlockAllMissions
                        ? 'border-[#14151C] bg-[#F59E0B] text-[#14151C]'
                        : 'bg-[#FFFFFF] text-[#475569] hover:border-[#14151C] hover:text-[#14151C]'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    <span>
                      {hud.story.sandboxUnlockAllMissions
                        ? 'Disable Sandbox Mode'
                        : 'Enable Sandbox'}
                    </span>
                  </button>
                </section>
              )}
                </>
              )}
            </div>

            {/* Footer with Reset Story Progress & Close */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#14151C]/15 bg-[#FFFFFF] px-5 py-3">
              {!confirmStoryReset ? (
                <button
                  type="button"
                  data-testid="story-reset-btn"
                  onClick={() => setConfirmStoryReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14151C]/30 bg-[#FEF2F2] px-3 py-1.5 text-xs font-extrabold text-[#B91C1C] hover:border-[#DC2626] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Story Progress</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#B91C1C]">
                    Reset campaign missions only? (Field Guide, £ &amp; shortcuts stay saved)
                  </span>
                  <button
                    type="button"
                    data-testid="story-reset-confirm-btn"
                    onClick={() => {
                      setConfirmStoryReset(false);
                      onResetStoryProgress();
                    }}
                    className="rounded-lg border-2 border-[#14151C] bg-[#DC2626] px-3 py-1 text-xs font-extrabold text-white cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmStoryReset(false)}
                    className="rounded-lg border-2 border-[#14151C]/25 bg-[#F1F5F9] px-2.5 py-1 text-xs font-extrabold text-[#334155] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onCloseStoryJournal}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-4 py-2 text-xs font-extrabold text-[#FAF6EC] shadow-[3px_3px_0px_#9333EA] cursor-pointer whitespace-nowrap"
              >
                <span>Close Journal</span>
                <span className="rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 text-[10px] font-bold">
                  J / ESC
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Playable Colourite Character Switcher Modal */}
      {hud.characterSwitcherOpen && !paused && (
        <div
          data-testid="exploration-character-switcher"
          role="dialog"
          aria-modal="true"
          aria-label="Switch Playable Colourite"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/70 p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] p-6 text-[#14151C] shadow-[8px_8px_0px_#14151C]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#6E4121]">
                  ◆ 6 Playable Colourites · Press 1–6 or Click (Other cast members are ● NPCs)
                </div>
                <h2 className="font-display mt-0.5 text-xl font-extrabold tracking-tight">
                  Switch Colourite
                </h2>
              </div>
              <button
                type="button"
                data-testid="switcher-close-btn"
                onClick={onCloseCharacterSwitcher}
                aria-label="Close character switcher"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PLAYABLE_EXPLORATION_FIGHTERS.map((opt, idx) => {
                const isActive = opt.id === hud.activeAvatarId;
                const liveLoc = hud.characterLocations?.[opt.id]?.locationLabel ?? opt.homeLabel;
                const perk = getCharacterExplorationPerk(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isActive}
                    data-testid={`switch-avatar-${opt.id}`}
                    onClick={() => onSwitchAvatar(opt.id)}
                    className={
                      isActive
                        ? 'flex min-h-[84px] items-start gap-3 rounded-xl border-2 border-[#14151C] bg-[#FEF9C3] px-3.5 py-3 text-left text-[#14151C] shadow-[3px_3px_0px_#14151C] cursor-default'
                        : 'flex min-h-[84px] items-start gap-3 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] px-3.5 py-3 text-left text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#F8FAFC] cursor-pointer'
                    }
                  >
                    <span
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] text-xs font-black"
                      style={{
                        backgroundColor: opt.color,
                        color:
                          opt.id === 'black' || opt.id === 'blue' || opt.id === 'red'
                            ? '#FAF6EC'
                            : '#14151C',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-display text-sm font-extrabold">
                            {opt.name}
                          </span>
                          <span className="shrink-0 rounded bg-[#14151C] px-1 py-0.5 text-[8px] font-black uppercase tracking-wider text-[#FACC15]">
                            ◆ Playable
                          </span>
                        </div>
                        <span
                          className={
                            isActive
                              ? 'shrink-0 text-[11px] font-black text-[#6E4121] whitespace-nowrap'
                              : 'shrink-0 text-[11px] font-extrabold text-[#14151C] whitespace-nowrap'
                          }
                        >
                          {isActive ? 'Active' : 'Switch'}
                        </span>
                      </div>
                      <div className="truncate text-[11px] font-semibold text-[#64748B]">
                        {liveLoc} · {opt.role}
                      </div>
                      <div
                        data-testid={`switch-avatar-perk-${opt.id}`}
                        className="mt-1 text-[11px] font-bold leading-snug text-[#334155]"
                      >
                        <span style={{ color: perk.accentColor }}>{perk.name}:</span>{' '}
                        {perk.shortSummary}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="switcher-cancel-btn"
              onClick={onCloseCharacterSwitcher}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-4 py-2.5 text-sm font-extrabold text-[#FAF6EC] shadow-[4px_4px_0px_#6E4121] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Close</span>
              <span className="rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 text-[10px] font-bold">
                ESC
              </span>
            </button>
          </div>
        </div>
      )}

      {/* GTA V-Style Character Switch Transition Banner */}
      {hud.transitionBanner && !paused && (
        <div
          data-testid="exploration-switch-banner"
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4"
        >
          <div className="flex items-center gap-3 rounded-xl border-2 border-[#14151C] bg-[#FAF6EC] px-5 py-3 text-[#14151C] shadow-[5px_5px_0px_#14151C]">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-[#14151C]"
              style={{ backgroundColor: hud.transitionBanner.color }}
              aria-hidden="true"
            />
            <span className="font-display text-sm font-extrabold tracking-tight">
              {hud.transitionBanner.text}
            </span>
          </div>
        </div>
      )}

      {/* Green's Car / Route 16 Bus Transit Overlay */}
      {hud.fastTravelOpen && !paused && (() => {
        const activeEventsByArea = new Map(
          hud.activeWorldEvents.map((e) => [e.areaId, e])
        );
        const discoveredSet = new Set(hud.discoveredAreaIds);
        const visibleStops = isBusTransit
          ? transitDestinations
          : transitDestinations.filter(
              (d) => (d.carZoneId ?? 'oak_school') === carZoneTab
            );
        const activeZoneMeta =
          CAR_FAST_TRAVEL_ZONES.find((z) => z.id === carZoneTab) ??
          CAR_FAST_TRAVEL_ZONES[0];

        return (
          <div
            data-testid="exploration-fast-travel-menu"
            role="dialog"
            aria-modal="true"
            aria-label={isBusTransit ? 'Route 16 Bus Service' : "Green's Car Fast Travel"}
            className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/70 p-4"
          >
            <div
              className={`flex max-h-[88vh] w-full flex-col rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] p-5 sm:p-6 text-[#14151C] shadow-[8px_8px_0px_#14151C] ${
                isBusTransit ? 'max-w-lg' : 'max-w-2xl'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={
                      isBusTransit
                        ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14151C] bg-[#DC2626] text-[#FAF6EC]'
                        : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14151C] bg-[#32CD32] text-[#14151C]'
                    }
                  >
                    {isBusTransit ? (
                      <Bus className="h-5 w-5 stroke-[2.4]" />
                    ) : (
                      <Car className="h-5 w-5 stroke-[2.4]" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-extrabold tracking-tight leading-tight">
                      {isBusTransit ? 'Route 16 Bus' : "Green's Car"}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#475569]">
                      <span>{isBusTransit ? 'Town Bus Service' : 'Fast Travel'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {isBusTransit
                          ? `${transitDestinations.length} stops`
                          : `${transitDestinations.length} stops across ${CAR_FAST_TRAVEL_ZONES.length} districts`}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="fast-travel-close-icon-btn"
                  onClick={onCloseFastTravel}
                  aria-label={isBusTransit ? 'Close bus menu' : 'Close fast travel'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] text-[#14151C] hover:bg-[#E2E8F0] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* District Segmented Control (Green's Car only) */}
              {!isBusTransit && (
                <div
                  role="tablist"
                  aria-label="Fast Travel Districts"
                  data-testid="fast-travel-zone-tabs"
                  className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EFE9DA] p-1.5"
                >
                  {CAR_FAST_TRAVEL_ZONES.map((zone) => {
                    const zoneStops = transitDestinations.filter(
                      (d) => (d.carZoneId ?? 'oak_school') === zone.id
                    );
                    const isSelected = zone.id === carZoneTab;
                    const zoneHasLiveEvent = zoneStops.some((s) =>
                      activeEventsByArea.has(s.areaId)
                    );
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        data-testid={`fast-travel-zone-${zone.id}`}
                        onClick={() => setCarZoneTab(zone.id)}
                        className={`flex-1 min-w-fit whitespace-nowrap rounded-lg px-3 py-2 text-xs font-extrabold transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#14151C] text-[#FAF6EC] shadow-sm'
                            : 'text-[#334155] hover:bg-[#FAF6EC] hover:text-[#14151C]'
                        }`}
                      >
                        <span>{zone.shortLabel}</span>
                        <span
                          className={`ml-1.5 tabular-nums text-[11px] font-bold ${
                            isSelected ? 'text-[#FACC15]' : 'text-[#64748B]'
                          }`}
                        >
                          {zoneStops.length}
                        </span>
                        {zoneHasLiveEvent && (
                          <span
                            className={`ml-1 text-[10px] font-extrabold ${
                              isSelected ? 'text-[#FCD34D]' : 'text-[#B45309]'
                            }`}
                          >
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active District Subheader / Bus Caption */}
              <div className="mt-3.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#475569]">
                <span>
                  {isBusTransit
                    ? 'Oak Lane, COLOURS High School, and Town Centre — only five minutes late.'
                    : activeZoneMeta.label}
                </span>
                {!isBusTransit && (
                  <span className="hidden sm:inline text-[11px] font-semibold text-[#64748B]">
                    ← / → Switch District · 1–{visibleStops.length} Quick Drive
                  </span>
                )}
              </div>

              {/* Clean Destination Grid (2-col for Car so all 2–5 stops fit without scrolling!) */}
              <div
                className={
                  isBusTransit
                    ? 'mt-3 flex flex-col gap-2.5'
                    : 'mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2'
                }
              >
                {visibleStops.map((dest, index) => {
                  const isHere = isCurrentTransitStop(hud.areaId, hud.playerX, dest);
                  const liveEvt = activeEventsByArea.get(dest.areaId) ?? null;
                  const isVisited = discoveredSet.has(dest.areaId);
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      data-testid={`fast-travel-stop-${dest.id}`}
                      disabled={isHere}
                      onClick={() => onSelectTransitStop(dest.id)}
                      className={
                        isHere
                          ? 'flex min-h-[78px] w-full flex-col justify-between gap-1.5 rounded-xl border-2 border-[#14151C]/30 bg-[#E6E1D3] px-4 py-3 text-left text-[#475569] cursor-not-allowed'
                          : 'group flex min-h-[78px] w-full flex-col justify-between gap-1.5 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] px-4 py-3 text-left text-[#14151C] shadow-[3px_3px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FEF9C3] active:translate-y-0.5 cursor-pointer'
                      }
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-display text-sm font-extrabold leading-snug">
                            {dest.label}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] font-semibold text-[#64748B]">
                            {dest.subtitle}
                            {!isBusTransit && !isVisited && !isHere ? ' · New' : ''}
                          </div>
                        </div>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-black tabular-nums ${
                            isHere
                              ? 'bg-[#CBD5E1] text-[#475569]'
                              : 'bg-[#14151C] text-[#FAF6EC]'
                          }`}
                        >
                          {index + 1}
                        </span>
                      </div>

                      <div className="flex w-full items-center justify-between gap-2 pt-0.5">
                        {liveEvt ? (
                          <span className="truncate text-[11px] font-extrabold text-[#B45309]">
                            ★ {liveEvt.title}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            {isHere ? 'Parked here' : isVisited ? 'Visited' : 'Direct road access'}
                          </span>
                        )}
                        <span
                          className={
                            isHere
                              ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-extrabold text-[#475569]'
                              : isBusTransit
                                ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#DC2626]'
                                : 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-extrabold text-[#15803D]'
                          }
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          {isHere
                            ? isBusTransit
                              ? 'Current Stop'
                              : 'Here'
                            : isBusTransit
                              ? 'Board Bus'
                              : 'Drive'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="mt-5 flex items-center justify-end gap-3 border-t border-[#14151C]/12 pt-3.5">
                <button
                  type="button"
                  data-testid="fast-travel-cancel-btn"
                  onClick={onCloseFastTravel}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-5 py-2 text-sm font-extrabold text-[#FAF6EC] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <span>{isBusTransit ? 'Step Back' : 'Step Out of Car'}</span>
                  <span className="text-[11px] font-bold text-[#94A3B8]">ESC</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Exploration Pause Overlay */}
      {paused && (
        <div
          data-testid="exploration-pause-menu"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/70 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] p-5 text-[#14151C] shadow-[8px_8px_0px_#14151C]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-widest text-[#6E4121]">
                  Free Roam Paused
                </div>
                <h2 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight">
                  {hud.areaName}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                  {hud.areaSubtitle} · Playing as {hud.activeAvatarName}
                </p>
              </div>
              <span className="rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-2.5 py-1 font-mono-num text-[11px] font-black text-[#14151C] whitespace-nowrap">
                {hud.worldTime.clockLabel} ·{' '}
                {hud.worldWeather.isOutdoor
                  ? hud.worldWeather.shortLabel
                  : `Indoors`}
              </span>
            </div>

            {/* Free Roam Time & Weather Override Controls */}
            {(onSetWorldTimePeriod || onSetWorldWeatherOverride) && (
              <div
                data-testid="pause-atmosphere-controls"
                className="mt-3.5 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E4121]">
                    Time &amp; Weather
                  </span>
                  <span className="text-[10px] font-bold text-[#64748B]">
                    {activeStoryScene || activeChase
                      ? 'Locked during story scene'
                      : hud.worldWeather.isOverridden
                        ? `Override: ${hud.worldWeather.outdoorLabel}`
                        : `Next: ${hud.worldWeather.nextWeatherLabel} (${hud.worldWeather.nextWeatherClockLabel})`}
                  </span>
                </div>

                {onSetWorldTimePeriod && (
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'morning', label: 'Morning' },
                        { id: 'afternoon', label: 'Afternoon' },
                        { id: 'evening', label: 'Evening' },
                        { id: 'night', label: 'Night' },
                      ] as ReadonlyArray<{ id: TimeOfDayPeriod; label: string }>
                    ).map((opt) => {
                      const active = hud.worldTime.period === opt.id;
                      const disabled = Boolean(activeStoryScene || activeChase);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          data-testid={`pause-time-${opt.id}`}
                          onClick={() => onSetWorldTimePeriod(opt.id)}
                          className={`rounded-lg border-2 px-2 py-1.5 text-[11px] font-extrabold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#14151C] bg-[#14151C] text-[#FACC15]'
                              : 'border-[#14151C]/20 bg-[#FAF6EC] text-[#14151C] hover:border-[#14151C]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {onSetWorldWeatherOverride && (
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {(
                      [
                        { id: null, testId: 'auto', label: 'Auto' },
                        { id: 'clear', testId: 'clear', label: 'Clear' },
                        { id: 'overcast', testId: 'overcast', label: 'Cloudy' },
                        { id: 'rain', testId: 'rain', label: 'Rain' },
                        { id: 'storm', testId: 'storm', label: 'Storm' },
                        { id: 'fog', testId: 'fog', label: 'Fog' },
                        { id: 'sandstorm', testId: 'sandstorm', label: 'Wind' },
                      ] as ReadonlyArray<{
                        id: ArenaWeather | null;
                        testId: string;
                        label: string;
                      }>
                    ).map((opt) => {
                      const active = (hud.worldWeather.overrideWeather ?? null) === opt.id;
                      const disabled = Boolean(activeStoryScene || activeChase);
                      return (
                        <button
                          key={opt.testId}
                          type="button"
                          disabled={disabled}
                          data-testid={`pause-weather-${opt.testId}`}
                          onClick={() => onSetWorldWeatherOverride(opt.id)}
                          className={`rounded-lg border-2 px-1 py-1.5 text-[10.5px] font-extrabold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                            active
                              ? 'border-[#14151C] bg-[#14151C] text-[#38BDF8]'
                              : 'border-[#14151C]/20 bg-[#FAF6EC] text-[#14151C] hover:border-[#14151C]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                data-testid="exploration-resume-btn"
                onClick={onResume}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#32CD32] px-4 py-3 text-sm font-extrabold text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Exploration
              </button>

              <button
                type="button"
                data-testid="exploration-pause-map-btn"
                onClick={() => {
                  onResume();
                  onOpenWorldMap();
                }}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FEF3C7] px-4 py-2.5 text-sm font-extrabold text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <MapIcon className="h-4 w-4 text-[#B45309]" />
                World Map (M)
              </button>

              <button
                type="button"
                data-testid="exploration-reset-btn"
                onClick={onResetPosition}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] px-4 py-2.5 text-sm font-extrabold text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Position
              </button>

              <button
                type="button"
                data-testid="exploration-exit-title-btn"
                onClick={onReturnToTitle}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#14151C] bg-[#14151C] px-4 py-2.5 text-sm font-extrabold text-[#FAF6EC] shadow-[4px_4px_0px_#6E4121] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
