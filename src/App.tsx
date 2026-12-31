import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { CutsceneHudSnapshot } from './components/StoryBeatOverlay';
import { TitleScreen } from './components/TitleScreen';
import { ARENA_OPTIONS, TitleSelectScreen } from './components/TitleSelectScreen';

const ExplorationHUD = lazy(() =>
  import('./components/ExplorationHUD').then((m) => ({ default: m.ExplorationHUD }))
);
const FightingHUD = lazy(() =>
  import('./components/FightingHUD').then((m) => ({ default: m.FightingHUD }))
);
const StoryBeatOverlay = lazy(() =>
  import('./components/StoryBeatOverlay').then((m) => ({ default: m.StoryBeatOverlay }))
);
import { TouchControlKey } from './components/TouchControls';
import { EXPLORATION_AREAS } from './exploration/areas';
import {
  getSparArenaThemeForArea,
  PLAYABLE_EXPLORATION_FIGHTERS,
} from './exploration/colourites';
import {
  advanceActiveDialogue,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  buyExplorationKeepsake,
  buyExplorationSnack,
  clearWorldMapDestination,
  closeActiveDialogue,
  closeActiveDiscoveryModal,
  closeActiveEncounterModal,
  closeArcadeHighScoreBoard,
  closeCharacterSwitcher,
  closeClawMachine,
  closeExplorationShop,
  closeFastTravel,
  closeKeepsakeShelf,
  closePoliceCaseBoard,
  closeStoryJournal,
  closeWorldMap,
  computeExplorationHudChangeKey,
  consumeRequestedStorySpar,
  createExplorationState,
  EXPLORATION_FIXED_DT,
  getTransitDestinations,
  giftSnackToActiveDialogueNpc,
  handoffStoryStepLead,
  openCharacterSwitcher,
  openStoryJournal,
  openWorldMap,
  recordExplorationQuickSparResult,
  replayActiveStoryScene,
  resetExplorationPlayer,
  resetExplorationStoryProgress,
  resolveExplorationClawAttempt,
  resolvePendingStorySpar,
  retryActiveChase,
  selectEncounterChoice,
  selectStoryBeatChoice,
  setExplorationStoryDifficulty,
  setExplorationWorldTimePeriod,
  setExplorationWorldWeatherOverride,
  setSameAreaPointDestination,
  setStorySandboxUnlockAll,
  setWorldMapAreaDestination,
  setWorldMapDestination,
  skipActiveStoryScene,
  spawnSpecificEncounter,
  startStoryStepChase,
  stepExploration,
  switchExplorationAvatar,
  syncActiveCharacterLocation,
  acceptOrCompleteActiveDialogueErrand,
  cancelActiveExplorationActivity,
  cancelWaffleCupSprint,
  closePostGameTheater,
  launchTheaterCutscene,
  openPostGameTheater,
  recordPostGameBossRematchWin,
  restartActiveExplorationActivity,
  selectPostGameBadge,
  startWaffleCupSprint,
  toggleStorySceneAutoAdvance,
  toggleWorldMap,
  triggerActiveInteraction,
  triggerTransitByStopId,
} from './exploration/engine';
import {
  getPostGameBossById,
  PostGameBossId,
  PostGameKeepsakeId,
} from './exploration/postGame';
import {
  getRandomEncounterById,
  getVisibleEncounterChoices,
  RANDOM_ENCOUNTERS,
} from './exploration/encounters';
import {
  MINIMAP_CSS_HEIGHT,
  MINIMAP_CSS_WIDTH,
  renderExplorationMinimap,
} from './exploration/minimapRenderer';
import { isIndoorAreaId } from './exploration/minimapThemes';
import { renderExploration } from './exploration/renderer';
import {
  findStoryMissionById,
  getStoryMissionById,
  getStoryMissionByNumber,
  isStoryMissionUnlocked,
  loadStoryProgress,
  resolveStorySparConfig,
} from './exploration/story';
import {
  AreaId,
  ClawMachineMode,
  ExplorationHudSnapshot,
  ExplorationInputState,
  ExplorationState,
  KeepsakeId,
  MinimapZoomMode,
  PendingStorySparState,
  PlushieId,
  RandomEncounterId,
  SnackId,
  StoryDifficulty,
  StoryMissionId,
  WorldMapLocationId,
} from './exploration/types';
import type { TimeOfDayPeriod } from './exploration/worldTime';
import { AiBrain, computeAiInput, createAiBrain } from './engine/ai';
import {
  ArcadeRunState,
  createArcadeRun,
  getCurrentArcadeBout,
  recordArcadeBoutResult,
} from './engine/arcade';
import { CombatAudioEngine } from './engine/audio';
import {
  resolveSoundscapeMood,
  VoiceBlipTriggerOptions,
} from './engine/soundscape';
import {
  getDefaultPartnerForLead,
  isTagModeAllowedForGameMode,
  pickCpuPartner,
  resolveDistinctPartner,
} from './engine/tagTeam';
import {
  CampaignRunState,
  CampaignVariant,
  completeCampaignCutscene,
  createCampaignRun,
  didCampaignPlayerSwitch,
  getCurrentCampaignStage,
  getPreviousStagePlayerId,
  getStagePostCutscene,
  getStagePreCutscene,
  proceedToNextCampaignStage,
  recordCampaignBoutResult,
  saveCampaignProgress,
} from './engine/campaign';
import {
  buildHudSnapshot,
  createMatchState,
  FIXED_DT,
  getDefaultStageTypeForArena,
  mergeInputStates,
  resetRound,
  stepSimulation,
} from './engine/combat';
import {
  CutsceneRuntimeState,
  advanceCutsceneBeat,
  createCutsceneRuntime,
  getActiveCutsceneBeat,
  replayCutscene,
  skipCutscene,
  stepCutscene,
} from './engine/cutscene';
import { FIGHTERS, FIGHTER_LIST } from './engine/fighters';
import {
  FighterRecordMap,
  MatchMedal,
  computeMatchMedals,
  loadFighterRecords,
  recordFighterBout,
  recordFighterClearBadge,
} from './engine/records';
import { renderCutscene, renderMatch } from './engine/renderer';
import {
  ALL_ARENA_THEMES,
  getCanonicalAreaIdForArenaTheme,
  isValidArenaWeather,
  resolveArenaAtmosphere,
  resolveExplorationCombatAtmosphere,
  resolveExplorationWeather,
  resolveMatchAtmosphereFromPreferences,
} from './engine/arenaAtmosphere';
import {
  AiDifficulty,
  AppScreen,
  ArenaTheme,
  ArenaTimeOfDay,
  ArenaTimePreference,
  ArenaWeather,
  ArenaWeatherPreference,
  FighterId,
  GameMode,
  HudSnapshot,
  ImpactFrameFrequency,
  InputState,
  MatchModifier,
  MatchState,
  StageType,
} from './engine/types';

function toCutsceneHud(
  rt: CutsceneRuntimeState | null,
  campaignRun: CampaignRunState | null = null
): CutsceneHudSnapshot | null {
  if (!rt || rt.completed) return null;
  const beat = getActiveCutsceneBeat(rt);
  if (!beat) return null;
  const showSwitchBadge =
    rt.script.phase === 'pre_fight' &&
    campaignRun !== null &&
    didCampaignPlayerSwitch(campaignRun);
  return {
    script: rt.script,
    beatIndex: rt.beatIndex,
    beatFrame: rt.beatFrame,
    beat,
    beatProgressPct: Math.min(
      100,
      (rt.beatFrame / Math.max(1, beat.durationFrames)) * 100
    ),
    autoAdvance: rt.autoAdvance,
    p1Pose: rt.actors[0].pose,
    p2Pose: rt.actors[1].pose,
    p1Emotion: rt.actors[0].emotion,
    p2Emotion: rt.actors[1].emotion,
    nowPlayingAs: showSwitchBadge
      ? {
          fighterId: rt.script.p1Id,
          switchedFrom: getPreviousStagePlayerId(campaignRun),
          isEnsemble: campaignRun.variant === 'ensemble_story',
        }
      : null,
  };
}

function readPlayer1Input(keys: Set<string>, justPressed: Set<string>): InputState {
  return {
    left: keys.has('KeyA'),
    right: keys.has('KeyD'),
    up: keys.has('KeyW'),
    down: keys.has('KeyS'),
    jump: keys.has('KeyW') || keys.has('Space'),
    jumpPressed: justPressed.has('KeyW') || justPressed.has('Space'),
    light: keys.has('KeyJ'),
    lightPressed: justPressed.has('KeyJ'),
    heavy: keys.has('KeyK'),
    heavyPressed: justPressed.has('KeyK'),
    special: keys.has('KeyL'),
    specialPressed: justPressed.has('KeyL'),
    dash: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    dashPressed: justPressed.has('ShiftLeft') || justPressed.has('ShiftRight'),
    block: keys.has('KeyU'),
    blockPressed: justPressed.has('KeyU'),
    reflex: keys.has('KeyO'),
    exPressed: justPressed.has('KeyI'),
    burstPressed: justPressed.has('KeyB'),
    tauntPressed: justPressed.has('KeyT'),
    assistPressed: justPressed.has('KeyE'),
    tagSwapPressed: justPressed.has('KeyQ'),
  };
}

function readPlayer2Input(keys: Set<string>, justPressed: Set<string>): InputState {
  return {
    left: keys.has('ArrowLeft'),
    right: keys.has('ArrowRight'),
    up: keys.has('ArrowUp'),
    down: keys.has('ArrowDown'),
    jump: keys.has('ArrowUp'),
    jumpPressed: justPressed.has('ArrowUp'),
    light: keys.has('Numpad1') || keys.has('Comma'),
    lightPressed: justPressed.has('Numpad1') || justPressed.has('Comma'),
    heavy: keys.has('Numpad2') || keys.has('Period'),
    heavyPressed: justPressed.has('Numpad2') || justPressed.has('Period'),
    special: keys.has('Numpad3') || keys.has('Slash'),
    specialPressed: justPressed.has('Numpad3') || justPressed.has('Slash'),
    dash: keys.has('Numpad5') || keys.has('Quote'),
    dashPressed: justPressed.has('Numpad5') || justPressed.has('Quote'),
    block: keys.has('Numpad6') || keys.has('BracketLeft'),
    blockPressed: justPressed.has('Numpad6') || justPressed.has('BracketLeft'),
    reflex: keys.has('Numpad0') || keys.has('BracketRight'),
    exPressed: justPressed.has('Numpad4') || justPressed.has('Semicolon'),
    burstPressed: justPressed.has('Numpad8') || keys.has('Minus'),
    tauntPressed: justPressed.has('Numpad7') || keys.has('Backslash'),
    assistPressed: justPressed.has('Numpad9') || justPressed.has('Equal'),
    tagSwapPressed: justPressed.has('NumpadMultiply') || justPressed.has('Backspace'),
  };
}

function readTouchInput(
  held: Set<TouchControlKey>,
  justPressed: Set<TouchControlKey>
): InputState {
  return {
    left: held.has('left'),
    right: held.has('right'),
    up: held.has('up'),
    down: held.has('down'),
    jump: held.has('up'),
    jumpPressed: justPressed.has('up'),
    light: held.has('light'),
    lightPressed: justPressed.has('light'),
    heavy: held.has('heavy'),
    heavyPressed: justPressed.has('heavy'),
    special: held.has('special'),
    specialPressed: justPressed.has('special'),
    dash: held.has('dash'),
    dashPressed: justPressed.has('dash'),
    block: held.has('block'),
    blockPressed: justPressed.has('block'),
    reflex: held.has('reflex'),
    exPressed: justPressed.has('ex'),
    burstPressed: justPressed.has('burst'),
    tauntPressed: justPressed.has('taunt'),
    assistPressed: false,
    tagSwapPressed: false,
  };
}

function readExplorationInput(
  keys: Set<string>,
  justPressed: Set<string>
): ExplorationInputState {
  return {
    left: keys.has('KeyA') || keys.has('ArrowLeft'),
    right: keys.has('KeyD') || keys.has('ArrowRight'),
    down: keys.has('KeyS') || keys.has('ArrowDown'),
    sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    jump: keys.has('KeyW') || keys.has('Space') || keys.has('ArrowUp'),
    jumpPressed:
      justPressed.has('KeyW') ||
      justPressed.has('Space') ||
      justPressed.has('ArrowUp'),
    interactPressed: justPressed.has('KeyE'),
    nudgePressed: justPressed.has('KeyF'),
  };
}

function detectInitialTouchControls(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem('colours_touch_controls');
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // Ignore storage access restrictions
  }
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return coarsePointer && window.innerWidth <= 1024;
}

export default function App() {
  const initialSearchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const validArenaParam = (() => {
    const raw = initialSearchParams?.get('arena');
    return raw && (ALL_ARENA_THEMES as readonly string[]).includes(raw)
      ? (raw as ArenaTheme)
      : 'warm_room';
  })();
  const validTimeParam = ((): ArenaTimePreference => {
    const raw = initialSearchParams?.get('time');
    if (raw === 'morning' || raw === 'day' || raw === 'dusk' || raw === 'night') return raw;
    return 'auto';
  })();
  const validWeatherParam = ((): ArenaWeatherPreference => {
    const raw = initialSearchParams?.get('weather');
    if (
      raw === 'clear' ||
      raw === 'overcast' ||
      raw === 'rain' ||
      raw === 'storm' ||
      raw === 'fog' ||
      raw === 'sandstorm'
    ) {
      return raw;
    }
    return 'auto';
  })();
  const validP1Param = ((): FighterId => {
    const raw = initialSearchParams?.get('p1');
    return raw && Object.prototype.hasOwnProperty.call(FIGHTERS, raw)
      ? (raw as FighterId)
      : 'black';
  })();
  const validP2Param = ((): FighterId => {
    const raw = initialSearchParams?.get('p2');
    return raw && Object.prototype.hasOwnProperty.call(FIGHTERS, raw)
      ? (raw as FighterId)
      : 'red';
  })();

  const [p1, setP1] = useState<FighterId>(validP1Param);
  const [p2, setP2] = useState<FighterId>(validP2Param);
  const [p1Partner, setP1Partner] = useState<FighterId>(() => getDefaultPartnerForLead(validP1Param));
  const [p2Partner, setP2Partner] = useState<FighterId>(() => getDefaultPartnerForLead(validP2Param));
  const initialTagParam = initialSearchParams?.get('tag') === '1';
  const [tagTeamEnabled, setTagTeamEnabled] = useState<boolean>(initialTagParam);
  const [mode, setMode] = useState<GameMode>('vs_ai');
  const [storyKind, setStoryKind] = useState<'solo' | 'ensemble'>('solo');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('aggressive');
  const [stageType, setStageType] = useState<StageType>('platforms');
  const [arenaTheme, setArenaTheme] = useState<ArenaTheme>(validArenaParam);
  const [arenaTimePreference, setArenaTimePreference] =
    useState<ArenaTimePreference>(validTimeParam);
  const [arenaWeatherPreference, setArenaWeatherPreference] =
    useState<ArenaWeatherPreference>(validWeatherParam);
  const [impactFrameFrequency, setImpactFrameFrequency] = useState<ImpactFrameFrequency>('crazy');
  const [matchModifier, setMatchModifier] = useState<MatchModifier>('standard');

  const initialAutoStart = initialSearchParams?.get('autostart') === '1';
  const initialExplore = initialSearchParams?.get('explore') === '1';

  const [screen, setScreen] = useState<AppScreen>(
    initialExplore ? 'exploration' : initialAutoStart ? 'playing' : 'title'
  );
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('colours_audio_muted_v1') === '1';
    } catch {
      return false;
    }
  });
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [arcadeRun, setArcadeRun] = useState<ArcadeRunState | null>(null);
  const [arcadeBanterOpen, setArcadeBanterOpen] = useState(false);
  const [campaignRun, setCampaignRun] = useState<CampaignRunState | null>(null);
  const [cutsceneHud, setCutsceneHud] = useState<CutsceneHudSnapshot | null>(null);
  const [cutsceneAutoAdvance, setCutsceneAutoAdvance] = useState<boolean>(true);
  const [fighterRecords, setFighterRecords] = useState<FighterRecordMap>(() => loadFighterRecords());
  const [lastMatchMedals, setLastMatchMedals] = useState<MatchMedal[]>([]);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState<boolean>(
    detectInitialTouchControls
  );

  const initialAtmosphere = resolveMatchAtmosphereFromPreferences({
    arenaTheme: validArenaParam,
    timePreference: validTimeParam,
    weatherPreference: validWeatherParam,
  });

  const matchRef = useRef<MatchState>(
    createMatchState({
      p1: validP1Param,
      p2: validP2Param,
      mode: 'vs_ai',
      aiDifficulty: 'aggressive',
      stageType: 'platforms',
      arenaTheme: validArenaParam,
      arenaTimeOfDay: initialAtmosphere.arenaTimeOfDay,
      arenaWeather: initialAtmosphere.arenaWeather,
      impactFrameFrequency: 'crazy',
      matchModifier: 'standard',
      showHitboxes: false,
      tagTeamEnabled: initialTagParam,
      p1Partner: getDefaultPartnerForLead(validP1Param),
      p2Partner: getDefaultPartnerForLead(validP2Param),
    })
  );

  const initialExploreAreaParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreArea')
      : null;
  const initialExploreArea: AreaId =
    initialExploreAreaParam &&
    Object.prototype.hasOwnProperty.call(EXPLORATION_AREAS, initialExploreAreaParam)
      ? (initialExploreAreaParam as AreaId)
      : 'greens_living_room';
  const initialExploreXParam =
    typeof window !== 'undefined'
      ? Number(new URLSearchParams(window.location.search).get('exploreX'))
      : Number.NaN;
  const initialExploreAvatarParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreAvatar')
      : null;
  const initialExploreEncounterParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreEncounter')
      : null;
  const initialStoryMissionParam =
    typeof window !== 'undefined'
      ? Number(new URLSearchParams(window.location.search).get('storyMission'))
      : Number.NaN;
  const initialExploreChaseParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreChase')
      : null;
  const initialExploreTimeParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreTime')
      : null;
  const initialExploreWeatherParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('exploreWeather')
      : null;

  const [hasExplorationReturn, setHasExplorationReturn] = useState(false);
  const [storySparReturnLabel, setStorySparReturnLabel] = useState<string | undefined>(undefined);
  const activeStorySparRef = useRef<PendingStorySparState | null>(null);
  const storySparWonRef = useRef<boolean>(false);
  const activePostGameBossRef = useRef<{
    bossId: PostGameBossId;
    difficulty: StoryDifficulty;
  } | null>(null);
  const postGameBossWonRef = useRef<boolean>(false);

  const explorationRef = useRef<ExplorationState>(
    (() => {
      const validAvatars: FighterId[] = ['green', 'blue', 'black', 'orange', 'red', 'white'];
      const initialAvatar: FighterId =
        initialExploreAvatarParam &&
        validAvatars.includes(initialExploreAvatarParam as FighterId)
          ? (initialExploreAvatarParam as FighterId)
          : 'green';
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
      const s = createExplorationState(initialExploreArea, vw, vh, initialAvatar);
      if (
        initialExploreTimeParam === 'morning' ||
        initialExploreTimeParam === 'afternoon' ||
        initialExploreTimeParam === 'evening' ||
        initialExploreTimeParam === 'night'
      ) {
        setExplorationWorldTimePeriod(s, initialExploreTimeParam);
      }
      if (initialExploreWeatherParam === 'auto') {
        setExplorationWorldWeatherOverride(s, null);
      } else if (isValidArenaWeather(initialExploreWeatherParam)) {
        setExplorationWorldWeatherOverride(s, initialExploreWeatherParam);
      }
      if (initialExploreChaseParam) {
        const mission = getStoryMissionById(initialExploreChaseParam as StoryMissionId);
        const chaseStep = mission?.steps.find((st) => Boolean(st.chase));
        if (
          mission &&
          chaseStep &&
          isStoryMissionUnlocked(
            mission.id,
            s.story.completedMissionIds,
            s.story.sandboxUnlockAllMissions
          )
        ) {
          startStoryStepChase(s, mission.id, chaseStep.id, {
            viewportWidth: vw,
            viewportHeight: vh,
          });
          return s;
        }
      }
      if (Number.isFinite(initialStoryMissionParam) && initialStoryMissionParam >= 1) {
        const mission = getStoryMissionByNumber(Math.floor(initialStoryMissionParam));
        if (mission) {
          const started = beginStoryMission(s, mission.id, {
            immediate: true,
            viewportWidth: vw,
            viewportHeight: vh,
          });
          if (started) {
            return s;
          }
        }
      }
      if (Number.isFinite(initialExploreXParam) && initialExploreXParam > 0) {
        const halfW = s.player.width * 0.5;
        s.player.x = Math.max(
          s.area.wallThickness + halfW,
          Math.min(s.area.worldWidth - s.area.wallThickness - halfW, initialExploreXParam)
        );
        syncActiveCharacterLocation(s);
        stepExploration(
          s,
          {
            left: false,
            right: false,
            down: false,
            sprint: false,
            jump: false,
            jumpPressed: false,
            interactPressed: false,
          },
          vw,
          vh
        );
        s.camera.x = Math.max(0, Math.min(s.area.worldWidth, s.player.x));
      }
      if (
        initialExploreEncounterParam &&
        Object.prototype.hasOwnProperty.call(RANDOM_ENCOUNTERS, initialExploreEncounterParam)
      ) {
        spawnSpecificEncounter(s, initialExploreEncounterParam as RandomEncounterId);
      }
      return s;
    })()
  );

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(matchRef.current));
  const [explorationHud, setExplorationHud] = useState<ExplorationHudSnapshot>(() =>
    buildExplorationHudSnapshot(explorationRef.current)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [minimapZoom, setMinimapZoom] = useState<MinimapZoomMode>(() => {
    try {
      return window.localStorage.getItem('colours_minimap_zoom_v1') === 'wide'
        ? 'wide'
        : 'close';
    } catch {
      return 'close';
    }
  });
  const minimapZoomRef = useRef<MinimapZoomMode>(minimapZoom);
  minimapZoomRef.current = minimapZoom;
  const handleToggleMinimapZoom = useCallback(() => {
    setMinimapZoom((prev) => {
      const next: MinimapZoomMode = prev === 'close' ? 'wide' : 'close';
      minimapZoomRef.current = next;
      try {
        window.localStorage.setItem('colours_minimap_zoom_v1', next);
      } catch {
        // Ignore storage restrictions in sandboxed environments
      }
      return next;
    });
    audioRef.current.playUiClick(1.04);
  }, []);
  const audioRef = useRef<CombatAudioEngine>(new CombatAudioEngine());
  const aiBrainRef = useRef<AiBrain>(createAiBrain());
  const keysRef = useRef<Set<string>>(new Set());
  const justPressedRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef<Set<TouchControlKey>>(new Set());
  const touchJustPressedRef = useRef<Set<TouchControlKey>>(new Set());
  const screenRef = useRef<AppScreen>(screen);
  const controlsOpenRef = useRef<boolean>(showControlsModal);
  const arcadeRunRef = useRef<ArcadeRunState | null>(arcadeRun);
  const arcadeBanterRef = useRef<boolean>(arcadeBanterOpen);
  const campaignRunRef = useRef<CampaignRunState | null>(campaignRun);
  const cutsceneRef = useRef<CutsceneRuntimeState | null>(null);
  const cutsceneAutoAdvanceRef = useRef<boolean>(cutsceneAutoAdvance);
  const fighterRecordsRef = useRef<FighterRecordMap>(fighterRecords);

  useEffect(() => {
    screenRef.current = screen;
    const inCutscene =
      screen === 'playing' && !!cutsceneRef.current && !cutsceneRef.current.completed;
    document.body.dataset.state = inCutscene ? 'cutscene' : screen;
  }, [screen]);

  useEffect(() => {
    audioRef.current.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const unlockAudio = () => {
      audioRef.current.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      audioRef.current.stopSoundscape();
    };
  }, []);

  useEffect(() => {
    if (muted) {
      audioRef.current.setSoundscapeMood('silent');
      audioRef.current.setWeatherAmbience('none');
      return;
    }
    if (screen === 'exploration') {
      const expState = explorationRef.current;
      audioRef.current.setSoundscapeMood(
        resolveSoundscapeMood({
          screen: 'explore',
          paused: false,
          muted,
          inStoryScene: Boolean(expState.story.activeScene),
          inChase: Boolean(expState.story.activeChase),
          isOutdoorArea: !isIndoorAreaId(expState.areaId),
        })
      );
      const expWeather = resolveExplorationWeather({
        worldDay: expState.worldDay,
        worldMinutes: expState.worldMinutes,
        areaId: expState.areaId,
        explicitWorldWeather: expState.worldWeather,
      });
      const suppressExpWeatherAudio = Boolean(
        expState.story.activeScene ||
          expState.story.activeChase ||
          expState.postGameTheaterOpen
      );
      audioRef.current.setWeatherAmbience(
        suppressExpWeatherAudio ? 'none' : expWeather.weatherAudioBed
      );
    } else if (screen === 'playing') {
      const st = matchRef.current;
      const inCutscene = Boolean(cutsceneRef.current && !cutsceneRef.current.completed);
      const isPausedOrOverlay = controlsOpenRef.current || arcadeBanterRef.current;
      audioRef.current.setSoundscapeMood(
        resolveSoundscapeMood({
          screen: 'playing',
          paused: isPausedOrOverlay,
          muted,
          inCutscene,
          isBossMatch: Boolean(st.bossPhase2Enabled),
          bossPhase2Active: Boolean(st.bossPhase2Triggered),
        })
      );
      const atmo = resolveArenaAtmosphere({
        arenaTheme: st.arenaTheme,
        timeOfDay: st.arenaTimeOfDay,
        weather: st.arenaWeather,
      });
      audioRef.current.setWeatherAmbience(
        inCutscene || isPausedOrOverlay ? 'none' : atmo.weatherAudioBed
      );
    } else {
      audioRef.current.setSoundscapeMood('silent');
      audioRef.current.setWeatherAmbience('none');
    }
  }, [screen, muted, arenaTheme, arenaTimePreference, arenaWeatherPreference]);

  useEffect(() => {
    controlsOpenRef.current = showControlsModal;
  }, [showControlsModal]);

  useEffect(() => {
    arcadeRunRef.current = arcadeRun;
  }, [arcadeRun]);

  useEffect(() => {
    arcadeBanterRef.current = arcadeBanterOpen;
  }, [arcadeBanterOpen]);

  useEffect(() => {
    campaignRunRef.current = campaignRun;
  }, [campaignRun]);

  useEffect(() => {
    cutsceneAutoAdvanceRef.current = cutsceneAutoAdvance;
  }, [cutsceneAutoAdvance]);

  useEffect(() => {
    fighterRecordsRef.current = fighterRecords;
  }, [fighterRecords]);

  // Auto-advance optional Arcade matchup banter card if opened
  useEffect(() => {
    if (!arcadeBanterOpen || screen !== 'playing') return;
    const timer = window.setTimeout(() => {
      setArcadeBanterOpen(false);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [arcadeBanterOpen, screen]);

  // Sync live background preview when on Title or Fighter Select screens
  useEffect(() => {
    if (screen === 'title' || screen === 'select') {
      const previewAtmo = resolveMatchAtmosphereFromPreferences({
        arenaTheme,
        timePreference: arenaTimePreference,
        weatherPreference: arenaWeatherPreference,
      });
      matchRef.current = createMatchState({
        p1,
        p2,
        mode:
          mode === 'arcade' || mode === 'story' || mode === 'boss_rush'
            ? 'vs_ai'
            : mode,
        aiDifficulty,
        stageType,
        arenaTheme,
        arenaTimeOfDay: previewAtmo.arenaTimeOfDay,
        arenaWeather: previewAtmo.arenaWeather,
        impactFrameFrequency,
        matchModifier,
        showHitboxes: matchRef.current.showHitboxes,
      });
      setHud(buildHudSnapshot(matchRef.current));
    }
  }, [
    p1,
    p2,
    mode,
    aiDifficulty,
    stageType,
    arenaTheme,
    arenaTimePreference,
    arenaWeatherPreference,
    impactFrameFrequency,
    matchModifier,
    screen,
  ]);

  const handleEnterMode = useCallback(
    (nextMode: GameMode) => {
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.08);
      setMode(nextMode);
      if (nextMode === 'story') {
        setStoryKind('solo');
      }
      if (nextMode === 'training') {
        setAiDifficulty('dummy');
      } else if (aiDifficulty === 'dummy') {
        setAiDifficulty('aggressive');
      }
      screenRef.current = 'select';
      document.body.dataset.state = 'select';
      setScreen('select');
    },
    [aiDifficulty]
  );

  const handleEnterEnsembleStory = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.12);
    setMode('story');
    setStoryKind('ensemble');
    setP1('orange');
    if (aiDifficulty === 'dummy') {
      setAiDifficulty('aggressive');
    }
    screenRef.current = 'select';
    document.body.dataset.state = 'select';
    setScreen('select');
  }, [aiDifficulty]);

  const handleEnterLegacySoloRoute = useCallback(
    (heroId: FighterId) => {
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.1);
      setMode('story');
      setStoryKind('solo');
      setP1(heroId);
      if (aiDifficulty === 'dummy') {
        setAiDifficulty('aggressive');
      }
      screenRef.current = 'select';
      document.body.dataset.state = 'select';
      setScreen('select');
    },
    [aiDifficulty]
  );

  const handleEnterSpectrumLeak = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.14);
    keysRef.current.clear();
    justPressedRef.current.clear();
    touchHeldRef.current.clear();
    touchJustPressedRef.current.clear();
    cutsceneRef.current = null;
    setCutsceneHud(null);
    setShowControlsModal(false);
    setArcadeBanterOpen(false);
    activeStorySparRef.current = null;
    activePostGameBossRef.current = null;
    postGameBossWonRef.current = false;
    storySparWonRef.current = false;
    setStorySparReturnLabel(undefined);

    const saved = loadStoryProgress();
    const fresh = createExplorationState(
      'greens_living_room',
      window.innerWidth,
      window.innerHeight
    );
    if (saved.completedActNumbers.length === 0) {
      const targetMissionId: StoryMissionId =
        saved.activeMissionId && findStoryMissionById(saved.activeMissionId)
          ? saved.activeMissionId
          : 'm1_rent_day_static_shock';
      beginStoryMission(fresh, targetMissionId, {
        immediate: true,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
    } else if (
      saved.activeMissionId &&
      findStoryMissionById(saved.activeMissionId)
    ) {
      handoffStoryStepLead(fresh, {
        immediate: true,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
    }
    explorationRef.current = fresh;
    setExplorationHud(buildExplorationHudSnapshot(fresh));
    screenRef.current = 'exploration';
    document.body.dataset.state = 'exploration';
    setScreen('exploration');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleEnterExploration = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.1);
    keysRef.current.clear();
    justPressedRef.current.clear();
    touchHeldRef.current.clear();
    touchJustPressedRef.current.clear();
    cutsceneRef.current = null;
    setCutsceneHud(null);
    setShowControlsModal(false);
    setArcadeBanterOpen(false);
    activeStorySparRef.current = null;
    activePostGameBossRef.current = null;
    postGameBossWonRef.current = false;
    storySparWonRef.current = false;
    setStorySparReturnLabel(undefined);
    const fresh = createExplorationState(
      'greens_living_room',
      window.innerWidth,
      window.innerHeight,
      'green',
      { freeRoamOnly: true }
    );
    explorationRef.current = fresh;
    setExplorationHud(buildExplorationHudSnapshot(fresh));
    screenRef.current = 'exploration';
    document.body.dataset.state = 'exploration';
    setScreen('exploration');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handlePauseExploration = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    keysRef.current.clear();
    justPressedRef.current.clear();
    screenRef.current = 'exploration_paused';
    document.body.dataset.state = 'exploration_paused';
    setScreen('exploration_paused');
  }, []);

  const handleResumeExploration = useCallback(() => {
    audioRef.current.playUiClick(1.04);
    keysRef.current.clear();
    justPressedRef.current.clear();
    screenRef.current = 'exploration';
    document.body.dataset.state = 'exploration';
    setScreen('exploration');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleResetExplorationPosition = useCallback(() => {
    audioRef.current.playUiClick(1.0);
    resetExplorationPlayer(
      explorationRef.current,
      window.innerWidth,
      window.innerHeight
    );
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    keysRef.current.clear();
    justPressedRef.current.clear();
    screenRef.current = 'exploration';
    document.body.dataset.state = 'exploration';
    setScreen('exploration');
  }, []);

  const handleDismissExplorationNotice = useCallback(() => {
    explorationRef.current.activeNotice = null;
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleTriggerExplorationInteract = useCallback(() => {
    audioRef.current.unlock();
    if (triggerActiveInteraction(explorationRef.current)) {
      audioRef.current.playUiClick(1.14);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCloseFastTravel = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeFastTravel(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleSelectTransitStop = useCallback((stopId: string) => {
    audioRef.current.unlock();
    const activeMode = explorationRef.current.transitMode ?? 'car';
    if (triggerTransitByStopId(explorationRef.current, activeMode, stopId)) {
      audioRef.current.playUiClick(1.18);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  }, []);

  const handleOpenCharacterSwitcher = useCallback(() => {
    audioRef.current.unlock();
    if (openCharacterSwitcher(explorationRef.current)) {
      audioRef.current.playUiClick(1.06);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCloseCharacterSwitcher = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeCharacterSwitcher(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleSwitchAvatar = useCallback((avatarId: FighterId) => {
    audioRef.current.unlock();
    switchExplorationAvatar(explorationRef.current, avatarId);
    audioRef.current.playUiClick(1.16);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleAdvanceDialogue = useCallback(() => {
    audioRef.current.unlock();
    const stillOpen = advanceActiveDialogue(explorationRef.current);
    audioRef.current.playUiClick(1.08);
    if (!stillOpen) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleCloseDialogue = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeActiveDialogue(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleStartQuickSpar = useCallback(
    (opponentId: FighterId, overrideArenaTheme?: ArenaTheme) => {
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.2);
      const exp = explorationRef.current;
      const heroId = exp.player.avatarId;
      closeActiveDialogue(exp);
      setExplorationHud(buildExplorationHudSnapshot(exp));

      arcadeRunRef.current = null;
      setArcadeRun(null);
      setArcadeBanterOpen(false);
      campaignRunRef.current = null;
      setCampaignRun(null);
      cutsceneRef.current = null;
      setCutsceneHud(null);
      setLastMatchMedals([]);
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();

      const sparArena = overrideArenaTheme ?? getSparArenaThemeForArea(exp.areaId);
      const sparStageType = getDefaultStageTypeForArena(sparArena);
      const worldAtmosphere = resolveExplorationCombatAtmosphere({
        worldMinutes: exp.worldMinutes,
        worldDay: exp.worldDay,
        areaId: exp.areaId,
        arenaTheme: sparArena,
        explicitWorldWeather: exp.worldWeather,
      });
      setP1(heroId);
      setP2(opponentId);
      setMode('vs_ai');
      setStageType(sparStageType);
      setArenaTheme(sparArena);
      setHasExplorationReturn(true);

      aiBrainRef.current = createAiBrain();
      matchRef.current = createMatchState({
        p1: heroId,
        p2: opponentId,
        mode: 'vs_ai',
        aiDifficulty: 'aggressive',
        stageType: sparStageType,
        arenaTheme: sparArena,
        arenaTimeOfDay: worldAtmosphere.timeOfDay,
        arenaWeather: worldAtmosphere.effectiveWeather,
        impactFrameFrequency,
        matchModifier: 'standard',
        showHitboxes: matchRef.current.showHitboxes,
      });
      setHud(buildHudSnapshot(matchRef.current));
      setShowControlsModal(false);
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [impactFrameFrequency, arenaTimePreference, arenaWeatherPreference]
  );

  const handleSelectEncounterChoice = useCallback(
    (choiceId: string) => {
      audioRef.current.unlock();
      const result = selectEncounterChoice(explorationRef.current, choiceId);
      if (result.kind === 'spar' && result.opponentId) {
        handleStartQuickSpar(result.opponentId, result.arenaTheme);
        return;
      }
      if (result.kind === 'advanced' || result.kind === 'resolved') {
        audioRef.current.playUiClick(result.kind === 'advanced' ? 1.06 : 1.14);
        keysRef.current.clear();
        justPressedRef.current.clear();
        setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
      }
    },
    [handleStartQuickSpar]
  );

  const handleCloseEncounter = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeActiveEncounterModal(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleLaunchStorySpar = useCallback(
    (req: PendingStorySparState) => {
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.22);
      const exp = explorationRef.current;
      const heroId = exp.player.avatarId;

      arcadeRunRef.current = null;
      setArcadeRun(null);
      setArcadeBanterOpen(false);
      campaignRunRef.current = null;
      setCampaignRun(null);
      cutsceneRef.current = null;
      setCutsceneHud(null);
      setLastMatchMedals([]);
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();

      const mission = getStoryMissionById(req.missionId);
      const sparConfig = resolveStorySparConfig(
        req.spec,
        mission.missionNumber,
        exp.story.storyDifficulty
      );

      activeStorySparRef.current = req;
      storySparWonRef.current = false;
      setStorySparReturnLabel('Return to Mission');
      setP1(heroId);
      setP2(req.spec.opponentId);
      setMode('vs_ai');
      setStageType(sparConfig.stageType);
      setArenaTheme(req.spec.arenaTheme);
      setHasExplorationReturn(true);

      const storyAtmosphere = resolveExplorationCombatAtmosphere({
        worldMinutes: exp.worldMinutes,
        worldDay: exp.worldDay,
        areaId: exp.areaId,
        arenaTheme: req.spec.arenaTheme,
        explicitWorldWeather: exp.worldWeather,
      });

      aiBrainRef.current = createAiBrain();
      matchRef.current = createMatchState({
        p1: heroId,
        p2: req.spec.opponentId,
        mode: 'vs_ai',
        aiDifficulty: sparConfig.aiDifficulty,
        stageType: sparConfig.stageType,
        arenaTheme: req.spec.arenaTheme,
        arenaTimeOfDay: storyAtmosphere.timeOfDay,
        arenaWeather: storyAtmosphere.effectiveWeather,
        impactFrameFrequency,
        matchModifier: sparConfig.matchModifier,
        showHitboxes: matchRef.current.showHitboxes,
        roundsToWin: 2,
        bossTitle: req.spec.bossTitle,
        bossHpMult: sparConfig.bossHpMult,
        bossDamageMult: sparConfig.bossDamageMult,
        bossPhase2Enabled: sparConfig.bossPhase2Enabled,
      });
      setHud(buildHudSnapshot(matchRef.current));
      setShowControlsModal(false);
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [impactFrameFrequency]
  );

  const handleAdvanceStoryBeat = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.08);
    advanceStorySceneBeat(explorationRef.current);
    const reqSpar = consumeRequestedStorySpar(explorationRef.current);
    if (reqSpar) {
      handleLaunchStorySpar(reqSpar);
      return;
    }
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, [handleLaunchStorySpar]);

  const handleSkipStoryScene = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.14);
    skipActiveStoryScene(explorationRef.current, { launchChase: true });
    const reqSpar = consumeRequestedStorySpar(explorationRef.current);
    if (reqSpar) {
      handleLaunchStorySpar(reqSpar);
      return;
    }
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, [handleLaunchStorySpar]);

  const handleRetryChase = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.12);
    const vw = canvasRef.current?.clientWidth || window.innerWidth || 1280;
    const vh = canvasRef.current?.clientHeight || window.innerHeight || 720;
    if (retryActiveChase(explorationRef.current, vw, vh)) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleRestartActivity = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.1);
    if (restartActiveExplorationActivity(explorationRef.current)) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCancelActivity = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(0.92);
    if (cancelActiveExplorationActivity(explorationRef.current)) {
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleAcceptOrCompleteErrand = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.14);
    if (acceptOrCompleteActiveDialogueErrand(explorationRef.current)) {
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCloseDiscovery = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.0);
    if (closeActiveDiscoveryModal(explorationRef.current)) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleToggleStoryAuto = useCallback(() => {
    audioRef.current.playUiClick(1.04);
    toggleStorySceneAutoAdvance(explorationRef.current);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleReplayStoryScene = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.02);
    replayActiveStoryScene(explorationRef.current);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleSelectStoryChoice = useCallback((choiceId: string) => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.16);
    if (selectStoryBeatChoice(explorationRef.current, choiceId)) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleHandoffStoryStepLead = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.16);
    if (
      handoffStoryStepLead(explorationRef.current, {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      })
    ) {
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleBeginStoryMission = useCallback((missionId: StoryMissionId) => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.14);
    beginStoryMission(explorationRef.current, missionId, {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleOpenStoryJournal = useCallback(() => {
    audioRef.current.unlock();
    if (openStoryJournal(explorationRef.current)) {
      audioRef.current.playUiClick(1.06);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCloseStoryJournal = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeStoryJournal(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleOpenWorldMap = useCallback(() => {
    audioRef.current.unlock();
    if (openWorldMap(explorationRef.current)) {
      audioRef.current.playUiClick(1.06);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCloseWorldMap = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeWorldMap(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleClosePoliceCaseBoard = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closePoliceCaseBoard(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleCloseArcadeHighScoreBoard = useCallback(() => {
    audioRef.current.playUiClick(0.96);
    closeArcadeHighScoreBoard(explorationRef.current);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleSetDestination = useCallback((locationId: WorldMapLocationId) => {
    audioRef.current.unlock();
    if (setWorldMapDestination(explorationRef.current, locationId)) {
      audioRef.current.playUiClick(1.15);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleSetAreaDestination = useCallback((areaId: AreaId) => {
    audioRef.current.unlock();
    if (setWorldMapAreaDestination(explorationRef.current, areaId)) {
      audioRef.current.playUiClick(1.18);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleSetPointDestination = useCallback(
    (x: number, y: number, label: string) => {
      audioRef.current.unlock();
      if (setSameAreaPointDestination(explorationRef.current, x, y, label)) {
        audioRef.current.playUiClick(1.14);
        setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
      }
    },
    []
  );

  const handleClearDestination = useCallback(() => {
    if (clearWorldMapDestination(explorationRef.current)) {
      audioRef.current.playUiClick(0.92);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleResetStoryProgress = useCallback(() => {
    audioRef.current.playUiClick(0.94);
    resetExplorationStoryProgress(explorationRef.current);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleSetStoryDifficulty = useCallback((difficulty: StoryDifficulty) => {
    audioRef.current.playUiClick(1.06);
    setExplorationStoryDifficulty(explorationRef.current, difficulty);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleToggleSandboxUnlockAll = useCallback((enabled: boolean) => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(enabled ? 1.12 : 0.94);
    setStorySandboxUnlockAll(explorationRef.current, enabled);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleBuyKeepsake = useCallback((keepsakeId: KeepsakeId) => {
    const res = buyExplorationKeepsake(explorationRef.current, keepsakeId);
    audioRef.current.playUiClick(res.ok ? 1.2 : 0.84);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleBuySnack = useCallback((snackId: SnackId) => {
    const res = buyExplorationSnack(explorationRef.current, snackId);
    audioRef.current.playUiClick(res.ok ? 1.15 : 0.84);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleCloseShop = useCallback(() => {
    closeExplorationShop(explorationRef.current);
    audioRef.current.playUiClick(0.95);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleResolveClawAttempt = useCallback(
    (attempt: { mode: ClawMachineMode; plushieId: PlushieId; caught: boolean }) => {
      const res = resolveExplorationClawAttempt(explorationRef.current, attempt);
      audioRef.current.playUiClick(attempt.caught ? 1.26 : 0.88);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
      return res;
    },
    []
  );

  const handleCloseClawMachine = useCallback(() => {
    closeClawMachine(explorationRef.current);
    audioRef.current.playUiClick(0.95);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleCloseKeepsakeShelf = useCallback(() => {
    closeKeepsakeShelf(explorationRef.current);
    audioRef.current.playUiClick(0.95);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleGiftSnack = useCallback((snackId: SnackId) => {
    if (giftSnackToActiveDialogueNpc(explorationRef.current, snackId)) {
      audioRef.current.playUiClick(1.18);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleOpenPostGameTheater = useCallback(() => {
    audioRef.current.unlock();
    if (openPostGameTheater(explorationRef.current)) {
      audioRef.current.playUiClick(1.1);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleClosePostGameTheater = useCallback(() => {
    closePostGameTheater(explorationRef.current);
    audioRef.current.playUiClick(0.95);
    keysRef.current.clear();
    justPressedRef.current.clear();
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleLaunchTheaterCutscene = useCallback((sceneId: string) => {
    audioRef.current.unlock();
    if (launchTheaterCutscene(explorationRef.current, sceneId)) {
      audioRef.current.playUiClick(1.12);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleStartWaffleCupSprint = useCallback(() => {
    audioRef.current.unlock();
    if (startWaffleCupSprint(explorationRef.current)) {
      audioRef.current.playUiClick(1.16);
      keysRef.current.clear();
      justPressedRef.current.clear();
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    }
  }, []);

  const handleCancelWaffleCupSprint = useCallback(() => {
    cancelWaffleCupSprint(explorationRef.current);
    audioRef.current.playUiClick(0.94);
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
  }, []);

  const handleEquipPostGameBadge = useCallback(
    (badgeId: PostGameKeepsakeId | null) => {
      selectPostGameBadge(explorationRef.current, badgeId);
      audioRef.current.playUiClick(1.12);
      setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    },
    []
  );

  const handleLaunchBossRematch = useCallback(
    (bossId: PostGameBossId, difficulty: StoryDifficulty) => {
      const boss = getPostGameBossById(bossId);
      if (!boss) return;
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.22);

      const exp = explorationRef.current;
      closePostGameTheater(exp);
      const heroId = exp.player.avatarId;

      arcadeRunRef.current = null;
      setArcadeRun(null);
      setArcadeBanterOpen(false);
      campaignRunRef.current = null;
      setCampaignRun(null);
      cutsceneRef.current = null;
      setCutsceneHud(null);
      setLastMatchMedals([]);
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();

      const sparConfig = resolveStorySparConfig(
        boss.sparSpec,
        boss.missionNumber,
        difficulty
      );

      activeStorySparRef.current = null;
      storySparWonRef.current = false;
      activePostGameBossRef.current = { bossId, difficulty };
      postGameBossWonRef.current = false;
      setStorySparReturnLabel('Return to Theater');
      setP1(heroId);
      setP2(boss.opponentId);
      setMode('vs_ai');
      setStageType(sparConfig.stageType);
      setArenaTheme(boss.arenaTheme);
      setHasExplorationReturn(true);

      const bossAtmosphere = resolveExplorationCombatAtmosphere({
        worldMinutes: exp.worldMinutes,
        worldDay: exp.worldDay,
        areaId: getCanonicalAreaIdForArenaTheme(boss.arenaTheme),
        arenaTheme: boss.arenaTheme,
        explicitWorldWeather: exp.worldWeather,
      });

      aiBrainRef.current = createAiBrain();
      matchRef.current = createMatchState({
        p1: heroId,
        p2: boss.opponentId,
        mode: 'vs_ai',
        aiDifficulty: sparConfig.aiDifficulty,
        stageType: sparConfig.stageType,
        arenaTheme: boss.arenaTheme,
        arenaTimeOfDay: bossAtmosphere.timeOfDay,
        arenaWeather: bossAtmosphere.effectiveWeather,
        impactFrameFrequency,
        matchModifier: sparConfig.matchModifier,
        showHitboxes: matchRef.current.showHitboxes,
        roundsToWin: 2,
        bossTitle: boss.bossTitle,
        bossHpMult: sparConfig.bossHpMult,
        bossDamageMult: sparConfig.bossDamageMult,
        bossPhase2Enabled: sparConfig.bossPhase2Enabled,
      });
      setHud(buildHudSnapshot(matchRef.current));
      setShowControlsModal(false);
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [impactFrameFrequency]
  );

  const handleSetWorldWeatherOverride = useCallback((weather: ArenaWeather | null) => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.06);
    const exp = explorationRef.current;
    if (exp.story.activeScene || exp.story.activeChase) return;
    setExplorationWorldWeatherOverride(exp, weather);
    setExplorationHud(buildExplorationHudSnapshot(exp));
  }, []);

  const handleSetWorldTimePeriod = useCallback((period: TimeOfDayPeriod) => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.08);
    const exp = explorationRef.current;
    if (exp.story.activeScene || exp.story.activeChase) return;
    setExplorationWorldTimePeriod(exp, period);
    setExplorationHud(buildExplorationHudSnapshot(exp));
  }, []);

  const handleReturnToExploration = useCallback(() => {
    audioRef.current.playUiClick(1.06);
    keysRef.current.clear();
    justPressedRef.current.clear();
    touchHeldRef.current.clear();
    touchJustPressedRef.current.clear();
    setShowControlsModal(false);
    setHasExplorationReturn(false);
    if (activePostGameBossRef.current) {
      const rematch = activePostGameBossRef.current;
      const won = postGameBossWonRef.current;
      activePostGameBossRef.current = null;
      postGameBossWonRef.current = false;
      setStorySparReturnLabel(undefined);
      if (won) {
        recordPostGameBossRematchWin(
          explorationRef.current,
          rematch.bossId,
          rematch.difficulty
        );
      }
      openPostGameTheater(explorationRef.current);
    } else if (activeStorySparRef.current) {
      const won = storySparWonRef.current;
      activeStorySparRef.current = null;
      storySparWonRef.current = false;
      setStorySparReturnLabel(undefined);
      resolvePendingStorySpar(explorationRef.current, won);
    } else {
      setStorySparReturnLabel(undefined);
      const finishedMatch = matchRef.current;
      if (
        finishedMatch.roundPhase === 'match_over' &&
        (finishedMatch.winnerSlot === 0 || finishedMatch.winnerSlot === 1)
      ) {
        recordExplorationQuickSparResult(
          explorationRef.current,
          finishedMatch.fighters[1].id,
          finishedMatch.winnerSlot === 0 ? 'win' : 'loss'
        );
      }
    }
    setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
    screenRef.current = 'exploration';
    document.body.dataset.state = 'exploration';
    setScreen('exploration');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleRandomizeMatchup = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.16);
    const ids = FIGHTER_LIST.map((f) => f.id);
    const nextP1 = ids[Math.floor(Math.random() * ids.length)] ?? 'black';
    const otherIds = ids.filter((id) => id !== nextP1);
    const nextP2 = otherIds[Math.floor(Math.random() * otherIds.length)] ?? 'red';
    const p1PartnerPool = ids.filter((id) => id !== nextP1);
    const p2PartnerPool = ids.filter((id) => id !== nextP2);
    const nextP1Partner =
      p1PartnerPool[Math.floor(Math.random() * p1PartnerPool.length)] ??
      getDefaultPartnerForLead(nextP1);
    const nextP2Partner =
      p2PartnerPool[Math.floor(Math.random() * p2PartnerPool.length)] ??
      getDefaultPartnerForLead(nextP2);
    const nextArena =
      ARENA_OPTIONS[Math.floor(Math.random() * ARENA_OPTIONS.length)]?.id ?? 'warm_room';
    setP1(nextP1);
    setP2(nextP2);
    setP1Partner(nextP1Partner);
    setP2Partner(nextP2Partner);
    setArenaTheme(nextArena);
  }, []);

  const finishActiveCutscene = useCallback(() => {
    const rt = cutsceneRef.current;
    cutsceneRef.current = null;
    setCutsceneHud(null);
    keysRef.current.clear();
    justPressedRef.current.clear();
    touchHeldRef.current.clear();
    touchJustPressedRef.current.clear();

    const currentRun = campaignRunRef.current;
    if (!currentRun) {
      document.body.dataset.state = screenRef.current;
      return;
    }

    const prevPhase = currentRun.phase;
    const nextRun = completeCampaignCutscene(currentRun);
    campaignRunRef.current = nextRun;
    setCampaignRun(nextRun);

    if (prevPhase === 'post_cutscene' || rt?.script.phase === 'post_fight') {
      screenRef.current = 'gameover';
      document.body.dataset.state = 'gameover';
      setHud(buildHudSnapshot(matchRef.current));
      setScreen('gameover');
    } else {
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setHud(buildHudSnapshot(matchRef.current));
      setScreen('playing');
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleNextCutsceneBeat = useCallback(() => {
    const rt = cutsceneRef.current;
    if (!rt || rt.completed) return;
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.08);
    advanceCutsceneBeat(rt);
    if (rt.completed) {
      finishActiveCutscene();
    } else {
      setCutsceneHud(toCutsceneHud(rt, campaignRunRef.current));
    }
  }, [finishActiveCutscene]);

  const handleSkipCutscene = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.16);
    if (cutsceneRef.current) {
      skipCutscene(cutsceneRef.current);
    }
    finishActiveCutscene();
  }, [finishActiveCutscene]);

  const handleReplayCutscene = useCallback(() => {
    const rt = cutsceneRef.current;
    if (!rt) return;
    audioRef.current.unlock();
    audioRef.current.playUiClick(0.98);
    replayCutscene(rt);
    setCutsceneHud(toCutsceneHud(rt, campaignRunRef.current));
  }, []);

  const handleToggleCutsceneAutoAdvance = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.04);
    setCutsceneAutoAdvance((prev) => {
      const next = !prev;
      cutsceneAutoAdvanceRef.current = next;
      if (cutsceneRef.current && !cutsceneRef.current.completed) {
        cutsceneRef.current.autoAdvance = next;
        setCutsceneHud(toCutsceneHud(cutsceneRef.current, campaignRunRef.current));
      }
      return next;
    });
  }, []);

  const launchArcadeBout = useCallback(
    (run: ArcadeRunState) => {
      const bout = getCurrentArcadeBout(run);
      if (!bout) return;
      cutsceneRef.current = null;
      setCutsceneHud(null);
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();
      aiBrainRef.current = createAiBrain();
      setLastMatchMedals([]);
      const arcadeAtmo = resolveMatchAtmosphereFromPreferences({
        arenaTheme: bout.arenaTheme,
        timePreference: arenaTimePreference,
        weatherPreference: arenaWeatherPreference,
      });
      matchRef.current = createMatchState({
        p1: run.playerId,
        p2: bout.opponentId,
        mode: 'arcade',
        aiDifficulty: bout.aiDifficulty,
        stageType: bout.stageType,
        arenaTheme: bout.arenaTheme,
        arenaTimeOfDay: arcadeAtmo.arenaTimeOfDay,
        arenaWeather: arcadeAtmo.arenaWeather,
        impactFrameFrequency,
        matchModifier: 'standard',
        showHitboxes: matchRef.current.showHitboxes,
        tagTeamEnabled,
        p1Partner: resolveDistinctPartner(run.playerId, p1Partner),
        p2Partner: pickCpuPartner(bout.opponentId, bout.stageNumber),
      });
      setHud(buildHudSnapshot(matchRef.current));
      setShowControlsModal(false);
      setArcadeBanterOpen(false);
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [
      impactFrameFrequency,
      tagTeamEnabled,
      p1Partner,
      arenaTimePreference,
      arenaWeatherPreference,
    ]
  );

  const launchCampaignStage = useCallback(
    (run: CampaignRunState) => {
      const stage = getCurrentCampaignStage(run);
      if (!stage) return;
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();
      aiBrainRef.current = createAiBrain();
      setLastMatchMedals([]);
      // Dynamically switch the active playable fighter to this stage's playerId!
      setP1(stage.playerId);
      const matchMode: GameMode = run.variant === 'boss_rush' ? 'boss_rush' : 'story';
      const campaignAtmo = resolveMatchAtmosphereFromPreferences({
        arenaTheme: stage.arenaTheme,
        timePreference: arenaTimePreference,
        weatherPreference: arenaWeatherPreference,
      });
      matchRef.current = createMatchState({
        p1: stage.playerId,
        p2: stage.opponentId,
        mode: matchMode,
        aiDifficulty: stage.aiDifficulty,
        stageType: stage.stageType,
        arenaTheme: stage.arenaTheme,
        arenaTimeOfDay: campaignAtmo.arenaTimeOfDay,
        arenaWeather: campaignAtmo.arenaWeather,
        impactFrameFrequency,
        matchModifier: 'standard',
        showHitboxes: matchRef.current.showHitboxes,
        roundsToWin: stage.roundsToWin,
        bossTitle: stage.bossTitle,
        bossHpMult: stage.bossHpMult,
        bossDamageMult: stage.bossDamageMult,
        bossPhase2Enabled: stage.bossPhase2Enabled,
        storyEpisodeLabel: stage.episodeLabel,
        storyTitle: stage.title,
        storyP1Line: stage.introP1Line,
        storyP2Line: stage.introP2Line,
      });
      // Animated cutscene theater replaces static Round 1 speech bubbles so skipping/finishing drops straight into ROUND 1 READY -> FIGHT!
      matchRef.current.introDialogueActive = false;
      matchRef.current.phaseFrames = 45;
      matchRef.current.bannerText = 'ROUND 1';
      matchRef.current.bannerSubtext = didCampaignPlayerSwitch(run)
        ? `NOW PLAYING AS: ${FIGHTERS[stage.playerId].name.toUpperCase()}`
        : 'READY...';

      campaignRunRef.current = run;
      setCampaignRun(run);
      setHud(buildHudSnapshot(matchRef.current));
      setShowControlsModal(false);
      setArcadeBanterOpen(false);

      const preScript =
        run.phase === 'pre_cutscene' ? getStagePreCutscene(run) : null;
      if (preScript) {
        const rt = createCutsceneRuntime(
          preScript,
          cutsceneAutoAdvanceRef.current
        );
        cutsceneRef.current = rt;
        setCutsceneHud(toCutsceneHud(rt, run));
        screenRef.current = 'playing';
        document.body.dataset.state = 'cutscene';
        setScreen('playing');
      } else {
        cutsceneRef.current = null;
        setCutsceneHud(null);
        screenRef.current = 'playing';
        document.body.dataset.state = 'playing';
        setScreen('playing');
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [impactFrameFrequency]
  );

  // Invisible deep-link support (like ?autostart=1) for direct stage cutscene playback
  const cutsceneQueryHandledRef = useRef(false);
  useEffect(() => {
    if (cutsceneQueryHandledRef.current || typeof window === 'undefined') return;
    const raw = new URLSearchParams(window.location.search).get('cutscene');
    if (!raw) return;
    cutsceneQueryHandledRef.current = true;
    const [variantRaw, heroRaw, stageRaw] = raw.split(':');
    const variant: CampaignVariant =
      variantRaw === 'boss_rush'
        ? 'boss_rush'
        : variantRaw === 'ensemble_story'
          ? 'ensemble_story'
          : 'story';
    const validHeroes: FighterId[] = ['black', 'red', 'green', 'blue', 'orange', 'white'];
    const hero: FighterId = validHeroes.includes(heroRaw as FighterId)
      ? (heroRaw as FighterId)
      : 'black';
    const stageNum = Math.max(1, Number.parseInt(stageRaw ?? '1', 10) || 1);
    const run = createCampaignRun(variant, hero);
    run.currentStageIndex = Math.min(run.stages.length - 1, stageNum - 1);
    run.playerId = run.stages[run.currentStageIndex]?.playerId ?? hero;
    setMode(variant === 'boss_rush' ? 'boss_rush' : 'story');
    if (variant === 'ensemble_story') {
      setStoryKind('ensemble');
    } else if (variant === 'story') {
      setStoryKind('solo');
    }
    setP1(run.playerId);
    launchCampaignStage(run);
  }, [launchCampaignStage]);

  const startMatch = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.1);
    if (mode === 'story' || mode === 'boss_rush') {
      arcadeRunRef.current = null;
      setArcadeRun(null);
      setArcadeBanterOpen(false);
      const campaignVariant: CampaignVariant =
        mode === 'boss_rush'
          ? 'boss_rush'
          : storyKind === 'ensemble'
            ? 'ensemble_story'
            : 'story';
      const freshCampaign = createCampaignRun(campaignVariant, p1);
      launchCampaignStage(freshCampaign);
      return;
    }

    if (mode === 'arcade') {
      campaignRunRef.current = null;
      setCampaignRun(null);
      cutsceneRef.current = null;
      setCutsceneHud(null);
      const freshRun = createArcadeRun(p1);
      arcadeRunRef.current = freshRun;
      setArcadeRun(freshRun);
      launchArcadeBout(freshRun);
      return;
    }

    arcadeRunRef.current = null;
    setArcadeRun(null);
    setArcadeBanterOpen(false);
    campaignRunRef.current = null;
    setCampaignRun(null);
    cutsceneRef.current = null;
    setCutsceneHud(null);
    setLastMatchMedals([]);
    keysRef.current.clear();
    justPressedRef.current.clear();
    touchHeldRef.current.clear();
    touchJustPressedRef.current.clear();
    aiBrainRef.current = createAiBrain();
    const allowTag = tagTeamEnabled && isTagModeAllowedForGameMode(mode);
    const matchAtmo = resolveMatchAtmosphereFromPreferences({
      arenaTheme,
      timePreference: arenaTimePreference,
      weatherPreference: arenaWeatherPreference,
    });
    matchRef.current = createMatchState({
      p1,
      p2,
      mode,
      aiDifficulty,
      stageType,
      arenaTheme,
      arenaTimeOfDay: matchAtmo.arenaTimeOfDay,
      arenaWeather: matchAtmo.arenaWeather,
      impactFrameFrequency,
      matchModifier,
      showHitboxes: matchRef.current.showHitboxes,
      tagTeamEnabled: allowTag,
      p1Partner: resolveDistinctPartner(p1, p1Partner),
      p2Partner: resolveDistinctPartner(p2, p2Partner),
    });
    setHud(buildHudSnapshot(matchRef.current));
    setShowControlsModal(false);
    screenRef.current = 'playing';
    document.body.dataset.state = 'playing';
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [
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
    arenaTimePreference,
    arenaWeatherPreference,
    impactFrameFrequency,
    matchModifier,
    launchArcadeBout,
    launchCampaignStage,
  ]);

  const handleNextArcadeStage = useCallback(() => {
    const run = arcadeRunRef.current;
    if (!run) return;
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.12);
    launchArcadeBout(run);
  }, [launchArcadeBout]);

  const handleDismissArcadeBanter = useCallback(() => {
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.15);
    setArcadeBanterOpen(false);
  }, []);

  const handleNextCampaignStage = useCallback(() => {
    const run = campaignRunRef.current;
    if (!run) return;
    audioRef.current.unlock();
    audioRef.current.playUiClick(1.12);
    const next = proceedToNextCampaignStage(run);
    launchCampaignStage(next);
  }, [launchCampaignStage]);

  const handleReturnToSelect = useCallback(() => {
    audioRef.current.playUiClick(0.95);
    keysRef.current.clear();
    touchHeldRef.current.clear();
    setShowControlsModal(false);
    setArcadeBanterOpen(false);
    cutsceneRef.current = null;
    setCutsceneHud(null);
    campaignRunRef.current = null;
    setCampaignRun(null);
    arcadeRunRef.current = null;
    setArcadeRun(null);
    setHasExplorationReturn(false);
    screenRef.current = 'select';
    document.body.dataset.state = 'select';
    setScreen('select');
  }, []);

  const handleReturnToTitle = useCallback(() => {
    audioRef.current.playUiClick(0.92);
    keysRef.current.clear();
    touchHeldRef.current.clear();
    setShowControlsModal(false);
    setArcadeBanterOpen(false);
    cutsceneRef.current = null;
    setCutsceneHud(null);
    campaignRunRef.current = null;
    setCampaignRun(null);
    arcadeRunRef.current = null;
    setArcadeRun(null);
    setHasExplorationReturn(false);
    screenRef.current = 'title';
    document.body.dataset.state = 'title';
    setScreen('title');
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    audioRef.current.playUiClick(1.06);
    setTouchControlsEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('colours_touch_controls', next ? '1' : '0');
      } catch {
        // Ignore storage access restrictions
      }
      if (!next) {
        touchHeldRef.current.clear();
        touchJustPressedRef.current.clear();
      }
      return next;
    });
  }, []);

  const handleTouchPress = useCallback((key: TouchControlKey) => {
    audioRef.current.unlock();
    if (!touchHeldRef.current.has(key)) {
      touchJustPressedRef.current.add(key);
    }
    touchHeldRef.current.add(key);
  }, []);

  const handleTouchRelease = useCallback((key: TouchControlKey) => {
    touchHeldRef.current.delete(key);
  }, []);

  const handleToggleHitboxes = useCallback(() => {
    audioRef.current.playUiClick(1.2);
    matchRef.current.showHitboxes = !matchRef.current.showHitboxes;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleToggleTraining = useCallback(() => {
    audioRef.current.playUiClick(1.05);
    const st = matchRef.current;
    if (st.mode === 'training') {
      st.mode = 'vs_ai';
      st.trainingInfiniteSoul = false;
      st.trainingAutoHeal = false;
      setMode('vs_ai');
    } else {
      st.mode = 'training';
      st.trainingInfiniteSoul = true;
      st.trainingAutoHeal = true;
      st.roundPhase = 'fighting';
      st.bannerText = '';
      st.bannerSubtext = '';
      setMode('training');
    }
    resetRound(st, false);
    setHud(buildHudSnapshot(st));
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !audioRef.current.muted;
    audioRef.current.setMuted(nextMuted);
    setMuted(nextMuted);
    try {
      window.localStorage.setItem('colours_audio_muted_v1', nextMuted ? '1' : '0');
    } catch {
      // Ignore storage restrictions in sandboxed environments
    }
    if (!nextMuted) {
      audioRef.current.unlock();
      audioRef.current.playUiClick(1.04);
    }
  }, []);

  const handleVoiceBlip = useCallback((opts: VoiceBlipTriggerOptions) => {
    audioRef.current.playVoiceBlip(opts);
  }, []);

  const handleCommsStatic = useCallback((channel: 'radio' | 'intercom') => {
    audioRef.current.playCommsStaticBurst(channel);
  }, []);

  const handleTrainingReset = useCallback(() => {
    audioRef.current.playUiClick(0.95);
    resetRound(matchRef.current, false);
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleToggleInfiniteSoul = useCallback(() => {
    matchRef.current.trainingInfiniteSoul = !matchRef.current.trainingInfiniteSoul;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleToggleAutoHeal = useCallback(() => {
    matchRef.current.trainingAutoHeal = !matchRef.current.trainingAutoHeal;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeTrainingAi = useCallback((diff: AiDifficulty) => {
    matchRef.current.aiDifficulty = diff;
    setAiDifficulty(diff);
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeImpactFrequency = useCallback((freq: ImpactFrameFrequency) => {
    audioRef.current.playUiClick(1.08);
    matchRef.current.impactFrameFrequency = freq;
    setImpactFrameFrequency(freq);
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeArenaTheme = useCallback(
    (theme: ArenaTheme) => {
      audioRef.current.playUiClick(1.04);
      const nextAtmo = resolveArenaAtmosphere({
        arenaTheme: theme,
        timeOfDay: matchRef.current.arenaTimeOfDay,
        weather:
          arenaWeatherPreference === 'auto'
            ? matchRef.current.arenaWeather
            : arenaWeatherPreference,
      });
      matchRef.current.arenaTheme = theme;
      matchRef.current.arenaWeather = nextAtmo.effectiveWeather;
      setArenaTheme(theme);
      setHud(buildHudSnapshot(matchRef.current));
      if (screenRef.current === 'playing') {
        audioRef.current.setWeatherAmbience(nextAtmo.weatherAudioBed);
      }
    },
    [arenaWeatherPreference]
  );

  const handleChangeArenaTime = useCallback((pref: ArenaTimePreference) => {
    audioRef.current.playUiClick(1.02);
    setArenaTimePreference(pref);
    const nextTime: ArenaTimeOfDay = pref === 'auto' ? 'day' : pref;
    matchRef.current.arenaTimeOfDay = nextTime;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeArenaWeather = useCallback((pref: ArenaWeatherPreference) => {
    audioRef.current.playUiClick(1.02);
    setArenaWeatherPreference(pref);
    const resolved = resolveArenaAtmosphere({
      arenaTheme: matchRef.current.arenaTheme,
      timeOfDay: matchRef.current.arenaTimeOfDay,
      weather: pref === 'auto' ? 'clear' : pref,
    });
    matchRef.current.arenaWeather = resolved.effectiveWeather;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeLiveArenaTime = useCallback((time: ArenaTimeOfDay) => {
    audioRef.current.playUiClick(1.02);
    setArenaTimePreference(time);
    matchRef.current.arenaTimeOfDay = time;
    setHud(buildHudSnapshot(matchRef.current));
  }, []);

  const handleChangeLiveArenaWeather = useCallback((weather: ArenaWeather) => {
    audioRef.current.playUiClick(1.02);
    setArenaWeatherPreference(weather);
    const resolved = resolveArenaAtmosphere({
      arenaTheme: matchRef.current.arenaTheme,
      timeOfDay: matchRef.current.arenaTimeOfDay,
      weather,
    });
    matchRef.current.arenaWeather = resolved.effectiveWeather;
    setHud(buildHudSnapshot(matchRef.current));
    if (screenRef.current === 'playing') {
      audioRef.current.setWeatherAmbience(resolved.weatherAudioBed);
    }
  }, []);

  const handleChangeMatchModifier = useCallback((mod: MatchModifier) => {
    audioRef.current.playUiClick(1.08);
    setMatchModifier(mod);
  }, []);

  // Keep latest callbacks in refs for keyboard listener and RAF loop
  const enterModeRef = useRef(handleEnterMode);
  const startMatchRef = useRef(startMatch);
  const nextArcadeStageRef = useRef(handleNextArcadeStage);
  const nextCampaignStageRef = useRef(handleNextCampaignStage);
  const returnToTitleRef = useRef(handleReturnToTitle);
  const finishActiveCutsceneRef = useRef(finishActiveCutscene);
  const nextCutsceneBeatRef = useRef(handleNextCutsceneBeat);
  const skipCutsceneRef = useRef(handleSkipCutscene);
  const replayCutsceneRef = useRef(handleReplayCutscene);
  const selectEncounterChoiceRef = useRef(handleSelectEncounterChoice);
  const launchStorySparRef = useRef(handleLaunchStorySpar);
  const advanceStoryBeatRef = useRef(handleAdvanceStoryBeat);
  const skipStorySceneRef = useRef(handleSkipStoryScene);
  const selectStoryChoiceRef = useRef(handleSelectStoryChoice);

  useEffect(() => {
    enterModeRef.current = handleEnterMode;
  }, [handleEnterMode]);
  useEffect(() => {
    startMatchRef.current = startMatch;
  }, [startMatch]);
  useEffect(() => {
    nextArcadeStageRef.current = handleNextArcadeStage;
  }, [handleNextArcadeStage]);
  useEffect(() => {
    nextCampaignStageRef.current = handleNextCampaignStage;
  }, [handleNextCampaignStage]);
  useEffect(() => {
    returnToTitleRef.current = handleReturnToTitle;
  }, [handleReturnToTitle]);
  useEffect(() => {
    finishActiveCutsceneRef.current = finishActiveCutscene;
  }, [finishActiveCutscene]);
  useEffect(() => {
    nextCutsceneBeatRef.current = handleNextCutsceneBeat;
  }, [handleNextCutsceneBeat]);
  useEffect(() => {
    skipCutsceneRef.current = handleSkipCutscene;
  }, [handleSkipCutscene]);
  useEffect(() => {
    replayCutsceneRef.current = handleReplayCutscene;
  }, [handleReplayCutscene]);
  useEffect(() => {
    selectEncounterChoiceRef.current = handleSelectEncounterChoice;
  }, [handleSelectEncounterChoice]);
  useEffect(() => {
    launchStorySparRef.current = handleLaunchStorySpar;
  }, [handleLaunchStorySpar]);
  useEffect(() => {
    advanceStoryBeatRef.current = handleAdvanceStoryBeat;
  }, [handleAdvanceStoryBeat]);
  useEffect(() => {
    skipStorySceneRef.current = handleSkipStoryScene;
  }, [handleSkipStoryScene]);
  useEffect(() => {
    selectStoryChoiceRef.current = handleSelectStoryChoice;
  }, [handleSelectStoryChoice]);

  // Unified Keyboard Input & Hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      audioRef.current.unlock();

      if (screenRef.current === 'title') {
        if (e.code === 'KeyM' && !e.repeat) {
          const nextMuted = !audioRef.current.muted;
          audioRef.current.setMuted(nextMuted);
          setMuted(nextMuted);
          try {
            window.localStorage.setItem('colours_audio_muted_v1', nextMuted ? '1' : '0');
          } catch {
            // Ignore storage restrictions
          }
          if (!nextMuted) {
            audioRef.current.playUiClick(1.04);
          }
          return;
        }
        const titleOverlayOpen =
          document.querySelector('[data-testid="secret-archive-modal"]') ||
          document.querySelector('[data-testid="how-to-play-drawer"]');
        if (!titleOverlayOpen && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          enterModeRef.current('vs_ai');
        }
        return;
      }

      if (screenRef.current === 'select') {
        if (document.querySelector('[data-testid="select-controls-modal"]')) {
          return;
        }
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          startMatchRef.current();
        } else if (e.code === 'Escape' && !e.repeat) {
          returnToTitleRef.current();
        }
        return;
      }

      if (screenRef.current === 'exploration') {
        if (explorationRef.current.story.activeScene) {
          const sceneRt = explorationRef.current.story.activeScene;
          const activeChoices = !sceneRt.choiceResponseBeat
            ? sceneRt.scene.beats[sceneRt.beatIndex]?.choices
            : undefined;
          if (activeChoices && activeChoices.length > 0 && /^Digit[1-2]$/.test(e.code) && !e.repeat) {
            const idx = Number.parseInt(e.code.replace('Digit', ''), 10) - 1;
            const picked = activeChoices[idx];
            if (picked) {
              selectStoryChoiceRef.current(picked.id);
            }
          } else if (e.code === 'Escape' && !e.repeat) {
            skipStorySceneRef.current();
          } else if (
            (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') &&
            !e.repeat
          ) {
            advanceStoryBeatRef.current();
          }
          return;
        }
        if (explorationRef.current.policeCaseBoardOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closePoliceCaseBoard(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.arcadeHighScoreBoardOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closeArcadeHighScoreBoard(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.activeShopId !== null) {
          if (e.code === 'Escape' && !e.repeat) {
            closeExplorationShop(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.clawMachineOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closeClawMachine(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.keepsakeShelfOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closeKeepsakeShelf(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.postGameTheaterOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closePostGameTheater(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.worldMapOpen) {
          if ((e.code === 'Escape' || e.code === 'KeyM') && !e.repeat) {
            closeWorldMap(explorationRef.current);
            audioRef.current.playUiClick(0.96);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          }
          return;
        }
        if (explorationRef.current.story.journalOpen) {
          if ((e.code === 'Escape' || e.code === 'KeyJ') && !e.repeat) {
            closeStoryJournal(explorationRef.current);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.fastTravelOpen) {
          if (e.code === 'Escape' && !e.repeat) {
            closeFastTravel(explorationRef.current);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          } else if (
            explorationRef.current.transitMode === 'bus' &&
            /^Digit[1-9]$/.test(e.code) &&
            !e.repeat
          ) {
            const idx = Number.parseInt(e.code.replace('Digit', ''), 10) - 1;
            const dest = getTransitDestinations('bus')[idx];
            if (dest && triggerTransitByStopId(explorationRef.current, 'bus', dest.id)) {
              audioRef.current.playUiClick(1.18);
              keysRef.current.clear();
              justPressedRef.current.clear();
              setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
            }
          }
          return;
        }
        if (explorationRef.current.characterSwitcherOpen) {
          if ((e.code === 'Escape' || e.code === 'KeyC') && !e.repeat) {
            closeCharacterSwitcher(explorationRef.current);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          } else if (/^Digit[1-6]$/.test(e.code) && !e.repeat) {
            const idx = Number.parseInt(e.code.replace('Digit', ''), 10) - 1;
            const opt = PLAYABLE_EXPLORATION_FIGHTERS[idx];
            if (opt) {
              switchExplorationAvatar(explorationRef.current, opt.id);
              audioRef.current.playUiClick(1.16);
              keysRef.current.clear();
              justPressedRef.current.clear();
              setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
            }
          }
          return;
        }
        if (explorationRef.current.activeEncounter?.engaged) {
          const enc = explorationRef.current.activeEncounter;
          if (e.code === 'Escape' && !e.repeat) {
            closeActiveEncounterModal(explorationRef.current);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          } else if (
            enc.resolved &&
            (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') &&
            !e.repeat
          ) {
            closeActiveEncounterModal(explorationRef.current);
            audioRef.current.playUiClick(1.06);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          } else if (!enc.resolved && /^Digit[1-3]$/.test(e.code) && !e.repeat) {
            const idx = Number.parseInt(e.code.replace('Digit', ''), 10) - 1;
            const def = getRandomEncounterById(enc.id);
            const visibleChoices = getVisibleEncounterChoices(
              def,
              enc.currentStageId,
              explorationRef.current.player.avatarId
            );
            const choice = visibleChoices[idx];
            if (choice) {
              selectEncounterChoiceRef.current(choice.id);
            }
          }
          return;
        }
        if (explorationRef.current.activeDiscovery) {
          if (
            (e.code === 'Escape' ||
              e.code === 'KeyE' ||
              e.code === 'Enter' ||
              e.code === 'Space') &&
            !e.repeat
          ) {
            closeActiveDiscoveryModal(explorationRef.current);
            audioRef.current.playUiClick(1.02);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.activeDialogue) {
          if (e.code === 'Escape' && !e.repeat) {
            closeActiveDialogue(explorationRef.current);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          } else if (
            (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') &&
            !e.repeat
          ) {
            advanceActiveDialogue(explorationRef.current);
            audioRef.current.playUiClick(1.08);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (explorationRef.current.story.activeChase?.status === 'failed') {
          if ((e.code === 'KeyR' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
            const vw = canvasRef.current?.clientWidth || window.innerWidth || 1280;
            const vh = canvasRef.current?.clientHeight || window.innerHeight || 720;
            retryActiveChase(explorationRef.current, vw, vh);
            audioRef.current.playUiClick(1.12);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (e.code === 'KeyC' && !e.repeat) {
          if (openCharacterSwitcher(explorationRef.current)) {
            audioRef.current.playUiClick(1.06);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (e.code === 'KeyM' && !e.repeat) {
          if (toggleWorldMap(explorationRef.current)) {
            audioRef.current.playUiClick(1.06);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (e.code === 'KeyZ' && !e.repeat) {
          handleToggleMinimapZoom();
          return;
        }
        if (e.code === 'KeyJ' && !e.repeat) {
          if (openStoryJournal(explorationRef.current)) {
            audioRef.current.playUiClick(1.06);
            keysRef.current.clear();
            justPressedRef.current.clear();
            setExplorationHud(buildExplorationHudSnapshot(explorationRef.current));
          }
          return;
        }
        if (e.code === 'Escape' && !e.repeat) {
          keysRef.current.clear();
          justPressedRef.current.clear();
          screenRef.current = 'exploration_paused';
          document.body.dataset.state = 'exploration_paused';
          setScreen('exploration_paused');
          return;
        }
        if (!keysRef.current.has(e.code)) {
          justPressedRef.current.add(e.code);
        }
        keysRef.current.add(e.code);
        return;
      }

      if (screenRef.current === 'exploration_paused') {
        if (e.code === 'Escape' && !e.repeat) {
          keysRef.current.clear();
          justPressedRef.current.clear();
          screenRef.current = 'exploration';
          document.body.dataset.state = 'exploration';
          setScreen('exploration');
        }
        return;
      }

      if (
        screenRef.current === 'playing' &&
        cutsceneRef.current &&
        !cutsceneRef.current.completed
      ) {
        if (
          (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') &&
          !e.repeat
        ) {
          skipCutsceneRef.current();
        } else if (
          (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyJ') &&
          !e.repeat
        ) {
          nextCutsceneBeatRef.current();
        } else if (e.code === 'KeyR' && !e.repeat) {
          replayCutsceneRef.current();
        }
        return;
      }

      if (arcadeBanterRef.current && screenRef.current === 'playing') {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
          setArcadeBanterOpen(false);
        }
        return;
      }

      if (screenRef.current === 'gameover') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          const cRun = campaignRunRef.current;
          if (cRun) {
            if (!cRun.cleared && !cRun.failed) {
              nextCampaignStageRef.current();
            } else {
              startMatchRef.current();
            }
            return;
          }
          const run = arcadeRunRef.current;
          if (run && !run.cleared && !run.failed) {
            nextArcadeStageRef.current();
          } else {
            startMatchRef.current();
          }
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (controlsOpenRef.current) {
          setShowControlsModal(false);
          return;
        }
        if (screenRef.current === 'playing') {
          keysRef.current.clear();
          justPressedRef.current.clear();
          touchHeldRef.current.clear();
          touchJustPressedRef.current.clear();
          setScreen('paused');
        } else if (screenRef.current === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.code === 'KeyH' && !e.repeat) {
        matchRef.current.showHitboxes = !matchRef.current.showHitboxes;
        setHud(buildHudSnapshot(matchRef.current));
        return;
      }

      if (e.code === 'KeyM' && !e.repeat) {
        const nextMuted = !audioRef.current.muted;
        audioRef.current.setMuted(nextMuted);
        setMuted(nextMuted);
        try {
          window.localStorage.setItem('colours_audio_muted_v1', nextMuted ? '1' : '0');
        } catch {
          // Ignore storage restrictions
        }
        return;
      }

      if (
        e.code === 'KeyR' &&
        !e.repeat &&
        screenRef.current === 'playing' &&
        matchRef.current.mode === 'training'
      ) {
        resetRound(matchRef.current, false);
        setHud(buildHudSnapshot(matchRef.current));
        return;
      }

      if (
        (e.code === 'Enter' || e.code === 'Space') &&
        !e.repeat &&
        screenRef.current === 'playing' &&
        matchRef.current.roundPhase === 'intro' &&
        matchRef.current.introDialogueActive &&
        matchRef.current.phaseFrames > 44
      ) {
        // Instantly skip the live in-arena Pre-Fight Clash Banter into ROUND 1 — FIGHT!
        matchRef.current.phaseFrames = 45;
        audioRef.current.playUiClick(1.12);
        return;
      }

      if (!keysRef.current.has(e.code)) {
        justPressedRef.current.add(e.code);
      }
      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearKeys = () => {
      keysRef.current.clear();
      justPressedRef.current.clear();
      touchHeldRef.current.clear();
      touchJustPressedRef.current.clear();
    };

    const handleFocusLoss = () => {
      clearKeys();
      if (
        screenRef.current === 'playing' &&
        matchRef.current.roundPhase !== 'match_over' &&
        !cutsceneRef.current
      ) {
        screenRef.current = 'paused';
        document.body.dataset.state = 'paused';
        setScreen('paused');
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handleFocusLoss();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', handleFocusLoss);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', handleFocusLoss);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Isolated 60fps Fixed-Timestep Simulation + Canvas Loop (mounted once!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTick = 0;
    let lastHudSig = '';
    let lastCutsceneSig = '';
    let lastExploreSig = '';
    let viewportW = window.innerWidth;
    let viewportH = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewportW = window.innerWidth;
      viewportH = window.innerHeight;
      canvas.width = Math.floor(viewportW * dpr);
      canvas.height = Math.floor(viewportH * dpr);
      canvas.style.width = `${viewportW}px`;
      canvas.style.height = `${viewportH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (
        screenRef.current === 'exploration' ||
        screenRef.current === 'exploration_paused'
      ) {
        const expState = explorationRef.current;
        if (screenRef.current === 'exploration') {
          accumulator += dt;
          const prevInteractions = expState.interactionCount;
          while (accumulator >= EXPLORATION_FIXED_DT) {
            const expInput = readExplorationInput(
              keysRef.current,
              justPressedRef.current
            );
            stepExploration(expState, expInput, viewportW, viewportH);
            justPressedRef.current.clear();
            touchJustPressedRef.current.clear();
            accumulator -= EXPLORATION_FIXED_DT;
          }
          if (expState.interactionCount > prevInteractions) {
            audioRef.current.playUiClick(1.14);
          }
          const reqStorySpar = consumeRequestedStorySpar(expState);
          if (reqStorySpar) {
            accumulator = 0;
            launchStorySparRef.current(reqStorySpar);
            rafId = requestAnimationFrame(frame);
            return;
          }
          hudTick += 1;
          const expSig = computeExplorationHudChangeKey(expState);
          if (expSig !== lastExploreSig) {
            lastExploreSig = expSig;
            setExplorationHud(buildExplorationHudSnapshot(expState));
          }
        } else {
          accumulator = 0;
          justPressedRef.current.clear();
          touchJustPressedRef.current.clear();
        }
        audioRef.current.setSoundscapeMood(
          resolveSoundscapeMood({
            screen: screenRef.current === 'exploration' ? 'explore' : 'paused',
            paused: screenRef.current !== 'exploration',
            muted: audioRef.current.muted,
            inStoryScene: Boolean(expState.story.activeScene),
            inChase: Boolean(expState.story.activeChase),
            isOutdoorArea: !isIndoorAreaId(expState.areaId),
          })
        );
        const liveExpWeather = resolveExplorationWeather({
          worldDay: expState.worldDay,
          worldMinutes: expState.worldMinutes,
          areaId: expState.areaId,
          explicitWorldWeather: expState.worldWeather,
        });
        const muteExpWeatherBed =
          audioRef.current.muted ||
          screenRef.current !== 'exploration' ||
          Boolean(expState.story.activeScene) ||
          Boolean(expState.story.activeChase) ||
          Boolean(expState.postGameTheaterOpen);
        audioRef.current.setWeatherAmbience(
          muteExpWeatherBed ? 'none' : liveExpWeather.weatherAudioBed
        );
        renderExploration(ctx, expState, viewportW, viewportH);

        // Paint live 2D minimap directly on its canvas (zero 60Hz React state updates)
        const mmCanvas = minimapCanvasRef.current;
        if (mmCanvas && (expState.frameCount <= 3 || expState.frameCount % 2 === 0)) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(MINIMAP_CSS_WIDTH * dpr);
          const targetH = Math.round(MINIMAP_CSS_HEIGHT * dpr);
          if (mmCanvas.width !== targetW || mmCanvas.height !== targetH) {
            mmCanvas.width = targetW;
            mmCanvas.height = targetH;
          }
          const mmCtx = mmCanvas.getContext('2d');
          if (mmCtx) {
            mmCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderExplorationMinimap(
              mmCtx,
              expState,
              MINIMAP_CSS_WIDTH,
              MINIMAP_CSS_HEIGHT,
              minimapZoomRef.current
            );
          }
        }

        rafId = requestAnimationFrame(frame);
        return;
      }

      const st = matchRef.current;
      const activeCutscene = cutsceneRef.current;

      if (
        screenRef.current === 'playing' &&
        activeCutscene &&
        !activeCutscene.completed
      ) {
        if (!controlsOpenRef.current) {
          accumulator += dt;
          const prevBeat = activeCutscene.beatIndex;
          while (accumulator >= FIXED_DT) {
            stepCutscene(activeCutscene);
            justPressedRef.current.clear();
            touchJustPressedRef.current.clear();
            if (activeCutscene.completed) {
              accumulator = 0;
              finishActiveCutsceneRef.current();
              break;
            }
            accumulator -= FIXED_DT;
          }
          hudTick += 1;
          if (
            !activeCutscene.completed &&
            (hudTick % 4 === 0 || activeCutscene.beatIndex !== prevBeat)
          ) {
            const activeBeat = activeCutscene.script.beats[activeCutscene.beatIndex];
            const totalChars = activeBeat ? activeBeat.line.length : 0;
            const revealedChars = Math.min(totalChars, Math.floor(activeCutscene.beatFrame * 1.45));
            const progressBucket = activeCutscene.autoAdvance
              ? Math.min(
                  50,
                  Math.floor(
                    (activeCutscene.beatFrame / Math.max(1, activeBeat?.durationFrames ?? 1)) * 50
                  )
                )
              : 0;
            const csSig = `${activeCutscene.script.id}|${activeCutscene.beatIndex}|${revealedChars}|${progressBucket}|${activeCutscene.actors[0].pose}|${activeCutscene.actors[1].pose}|${activeCutscene.actors[0].emotion}|${activeCutscene.actors[1].emotion}|${activeCutscene.autoAdvance ? 1 : 0}`;
            if (csSig !== lastCutsceneSig) {
              lastCutsceneSig = csSig;
              setCutsceneHud(toCutsceneHud(activeCutscene, campaignRunRef.current));
            }
          }
        }
        audioRef.current.setSoundscapeMood(
          resolveSoundscapeMood({
            screen: 'playing',
            paused: controlsOpenRef.current,
            muted: audioRef.current.muted,
            inCutscene: Boolean(cutsceneRef.current && !cutsceneRef.current.completed),
            isBossMatch: Boolean(st.bossPhase2Enabled),
            bossPhase2Active: Boolean(st.bossPhase2Triggered),
          })
        );
        if (cutsceneRef.current && !cutsceneRef.current.completed) {
          renderCutscene(ctx, cutsceneRef.current, viewportW, viewportH);
        } else {
          renderMatch(ctx, st, viewportW, viewportH);
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      if (
        screenRef.current === 'playing' &&
        !controlsOpenRef.current &&
        !arcadeBanterRef.current
      ) {
        accumulator += dt;
        while (accumulator >= FIXED_DT) {
          const kbP1 = readPlayer1Input(keysRef.current, justPressedRef.current);
          const touchP1 = readTouchInput(touchHeldRef.current, touchJustPressedRef.current);
          const p1Input = mergeInputStates(kbP1, touchP1);
          const p2Input =
            st.mode === 'local_2p'
              ? readPlayer2Input(keysRef.current, justPressedRef.current)
              : computeAiInput(st, st.fighters[1], st.fighters[0], st.aiDifficulty, aiBrainRef.current);

          stepSimulation(st, p1Input, p2Input);
          justPressedRef.current.clear();
          touchJustPressedRef.current.clear();
          audioRef.current.playQueue(st.soundQueue);
          audioRef.current.setSoundscapeMood(
            resolveSoundscapeMood({
              screen: screenRef.current === 'playing' ? 'playing' : 'paused',
              paused:
                screenRef.current !== 'playing' ||
                controlsOpenRef.current ||
                arcadeBanterRef.current,
              muted: audioRef.current.muted,
              isBossMatch: Boolean(st.bossPhase2Enabled),
              bossPhase2Active: Boolean(st.bossPhase2Triggered),
            })
          );
          const liveAtmo = resolveArenaAtmosphere({
            arenaTheme: st.arenaTheme,
            timeOfDay: st.arenaTimeOfDay,
            weather: st.arenaWeather,
          });
          audioRef.current.setWeatherAmbience(
            screenRef.current === 'playing' &&
              !controlsOpenRef.current &&
              !arcadeBanterRef.current &&
              !audioRef.current.muted
              ? liveAtmo.weatherAudioBed
              : 'none'
          );

          if (st.roundPhase === 'match_over' && screenRef.current === 'playing') {
            const winSlot = st.winnerSlot === 1 ? 1 : 0;
            const loserSlot = winSlot === 0 ? 1 : 0;
            const winnerFighter = st.fighters[winSlot];
            const medals = computeMatchMedals({
              winnerStats: winnerFighter.stats,
              winnerHpRatio: winnerFighter.hp / Math.max(1, winnerFighter.maxHp),
              winnerRounds: st.roundsWon[winSlot],
              loserRounds: st.roundsWon[loserSlot],
              playerWon: winSlot === 0,
            });
            setLastMatchMedals(medals);

            // Persist per-fighter win/combo/clear records
            let nextRecords = fighterRecordsRef.current;
            if (st.mode === 'local_2p') {
              nextRecords = recordFighterBout(
                nextRecords,
                st.fighters[0].id,
                winSlot === 0,
                st.fighters[0].stats.maxCombo
              );
              nextRecords = recordFighterBout(
                nextRecords,
                st.fighters[1].id,
                winSlot === 1,
                st.fighters[1].stats.maxCombo
              );
            } else if (st.mode !== 'training') {
              nextRecords = recordFighterBout(
                nextRecords,
                st.fighters[0].id,
                winSlot === 0,
                st.fighters[0].stats.maxCombo
              );
            }

            let enteredPostCutscene = false;
            if (
              (st.mode === 'story' || st.mode === 'boss_rush') &&
              campaignRunRef.current
            ) {
              const updatedCampaign = recordCampaignBoutResult(
                campaignRunRef.current,
                winSlot === 0,
                st.fighters[0].stats
              );
              saveCampaignProgress(updatedCampaign);
              if (updatedCampaign.cleared && updatedCampaign.variant !== 'ensemble_story') {
                nextRecords = recordFighterClearBadge(
                  nextRecords,
                  updatedCampaign.playerId,
                  updatedCampaign.variant === 'boss_rush' ? 'boss_rush' : 'story'
                );
              }
              campaignRunRef.current = updatedCampaign;
              setCampaignRun(updatedCampaign);

              if (updatedCampaign.phase === 'post_cutscene') {
                const postScript = getStagePostCutscene(updatedCampaign);
                if (postScript) {
                  const postRt = createCutsceneRuntime(
                    postScript,
                    cutsceneAutoAdvanceRef.current
                  );
                  cutsceneRef.current = postRt;
                  setCutsceneHud(toCutsceneHud(postRt, updatedCampaign));
                  document.body.dataset.state = 'cutscene';
                  enteredPostCutscene = true;
                }
              }
            } else if (st.mode === 'arcade' && arcadeRunRef.current) {
              const updatedRun = recordArcadeBoutResult(
                arcadeRunRef.current,
                winSlot === 0,
                st.fighters[0].stats
              );
              if (updatedRun.cleared) {
                nextRecords = recordFighterClearBadge(
                  nextRecords,
                  updatedRun.playerId,
                  'arcade'
                );
              }
              arcadeRunRef.current = updatedRun;
              setArcadeRun(updatedRun);
            }

            fighterRecordsRef.current = nextRecords;
            setFighterRecords(nextRecords);
            if (activePostGameBossRef.current) {
              postGameBossWonRef.current = winSlot === 0;
              setStorySparReturnLabel(
                winSlot === 0 ? 'Claim Victory · Back to Theater' : 'Return to Theater'
              );
            } else if (activeStorySparRef.current) {
              storySparWonRef.current = winSlot === 0;
              setStorySparReturnLabel(
                winSlot === 0 ? 'Continue Story →' : 'Return to Mission'
              );
            }
            setHud(buildHudSnapshot(st));
            if (!enteredPostCutscene) {
              screenRef.current = 'gameover';
              document.body.dataset.state = 'gameover';
              setScreen('gameover');
            }
            accumulator = 0;
            break;
          }
          accumulator -= FIXED_DT;
        }

        // Throttled & deduplicated HUD sync (~10Hz only when visible values change)
        hudTick += 1;
        if (hudTick % 6 === 0) {
          const next = buildHudSnapshot(st);
          const p0Sig = next.partners[0]
            ? `${next.partners[0].id}:${next.partners[0].assistCooldownRatio}:${next.partners[0].assistReady}:${next.partners[0].tagReady}:${next.partners[0].tagCooldownSec}:${next.partners[0].activeOnStage}`
            : 'none';
          const p1Sig = next.partners[1]
            ? `${next.partners[1].id}:${next.partners[1].assistCooldownRatio}:${next.partners[1].assistReady}:${next.partners[1].tagReady}:${next.partners[1].tagCooldownSec}:${next.partners[1].activeOnStage}`
            : 'none';
          const sig = `${next.roundPhase}|${next.introDialogueActive}|${next.bannerText}|${next.timerSeconds}|${next.roundsWon[0]}-${next.roundsWon[1]}|${next.showHitboxes}|${next.mode}|${next.matchModifier}|${next.arenaTheme}|${next.arenaTimeOfDay}|${next.arenaWeather}|${next.impactFrameFrequency}|${next.reflexSlowMoSlot}|${next.bossTitle}:${next.bossPhase2Triggered}|${next.tagTeamEnabled}:${p0Sig}:${p1Sig}|${next.fighters[0].id}:${next.fighters[0].hp}:${next.fighters[0].displayHp}:${next.fighters[0].soul}:${next.fighters[0].reflex}:${next.fighters[0].reflexActive}:${next.fighters[0].burstReady}:${next.fighters[0].canSoulBurst}:${next.fighters[0].comboCount}:${next.fighters[0].comboVisible}:${next.fighters[0].angryActive}|${next.fighters[1].id}:${next.fighters[1].hp}:${next.fighters[1].displayHp}:${next.fighters[1].soul}:${next.fighters[1].reflex}:${next.fighters[1].reflexActive}:${next.fighters[1].burstReady}:${next.fighters[1].canSoulBurst}:${next.fighters[1].comboCount}:${next.fighters[1].comboVisible}:${next.fighters[1].angryActive}`;
          if (sig !== lastHudSig) {
            lastHudSig = sig;
            setHud(next);
          }
        }
      } else if (arcadeBanterRef.current) {
        // Gentle idle breathing animation behind translucent banter overlay
        st.frameCount += 1;
        justPressedRef.current.clear();
        touchJustPressedRef.current.clear();
      } else if (screenRef.current === 'title' || screenRef.current === 'select') {
        justPressedRef.current.clear();
        touchJustPressedRef.current.clear();
      }

      if (screenRef.current !== 'title' && screenRef.current !== 'select') {
        if (cutsceneRef.current && !cutsceneRef.current.completed) {
          renderCutscene(ctx, cutsceneRef.current, viewportW, viewportH);
        } else {
          renderMatch(ctx, st, viewportW, viewportH);
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#F8FAFC]">
      {/* Isolated Full-Viewport 60fps Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="combat-canvas"
        className="block h-full w-full"
      />

      {/* Animated Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          selectedHero={p1}
          records={fighterRecords}
          muted={muted}
          onToggleMute={handleToggleMute}
          onSelectHero={(id) => {
            audioRef.current.playUiClick(1.0);
            setP1(id);
            setP1Partner((prev) => resolveDistinctPartner(id, prev));
          }}
          onEnterMode={handleEnterMode}
          onEnterSpectrumLeak={handleEnterSpectrumLeak}
          onEnterEnsembleStory={handleEnterEnsembleStory}
          onEnterLegacySoloRoute={handleEnterLegacySoloRoute}
          onEnterExploration={handleEnterExploration}
        />
      )}

      {/* Fighter & Stage Select Screen */}
      {screen === 'select' && (
        <TitleSelectScreen
          p1={p1}
          p2={p2}
          p1Partner={p1Partner}
          p2Partner={p2Partner}
          tagTeamEnabled={tagTeamEnabled}
          mode={mode}
          storyKind={storyKind}
          aiDifficulty={aiDifficulty}
          stageType={stageType}
          arenaTheme={arenaTheme}
          arenaTimePreference={arenaTimePreference}
          arenaWeatherPreference={arenaWeatherPreference}
          impactFrameFrequency={impactFrameFrequency}
          matchModifier={matchModifier}
          records={fighterRecords}
          onSelectP1={(id) => {
            audioRef.current.playUiClick(1.0);
            setP1(id);
            setP1Partner((prev) => resolveDistinctPartner(id, prev));
          }}
          onSelectP2={(id) => {
            audioRef.current.playUiClick(0.95);
            setP2(id);
            setP2Partner((prev) => resolveDistinctPartner(id, prev));
          }}
          onSelectP1Partner={(id) => {
            audioRef.current.playUiClick(1.04);
            setP1Partner(resolveDistinctPartner(p1, id));
          }}
          onSelectP2Partner={(id) => {
            audioRef.current.playUiClick(0.98);
            setP2Partner(resolveDistinctPartner(p2, id));
          }}
          onToggleTagTeam={(enabled) => {
            audioRef.current.playUiClick(enabled ? 1.12 : 0.92);
            setTagTeamEnabled(enabled);
          }}
          onSelectMode={(m) => {
            audioRef.current.playUiClick(1.05);
            setMode(m);
            if (m === 'training') setAiDifficulty('dummy');
            else if (aiDifficulty === 'dummy') setAiDifficulty('aggressive');
          }}
          onSelectStoryKind={(kind) => {
            audioRef.current.playUiClick(1.06);
            setStoryKind(kind);
            if (kind === 'ensemble') {
              setP1('orange');
            }
          }}
          onSelectAiDifficulty={(d) => {
            audioRef.current.playUiClick(1.0);
            setAiDifficulty(d);
          }}
          onSelectStage={(s) => {
            audioRef.current.playUiClick(1.0);
            setStageType(s);
          }}
          onSelectArenaTheme={handleChangeArenaTheme}
          onSelectArenaTime={handleChangeArenaTime}
          onSelectArenaWeather={handleChangeArenaWeather}
          onSelectImpactFrequency={handleChangeImpactFrequency}
          onSelectMatchModifier={handleChangeMatchModifier}
          onRandomizeMatchup={handleRandomizeMatchup}
          onBackToTitle={handleReturnToTitle}
          onStartMatch={startMatch}
        />
      )}

      {/* Animated Multi-Beat Story / Boss Rush Cutscene Theater */}
      <Suspense fallback={null}>
        {screen === 'playing' && cutsceneHud && (
          <StoryBeatOverlay
            snapshot={cutsceneHud}
            muted={muted}
            onToggleMute={handleToggleMute}
            onVoiceBlip={handleVoiceBlip}
            onNextBeat={handleNextCutsceneBeat}
            onSkipScene={handleSkipCutscene}
            onReplayScene={handleReplayCutscene}
            onToggleAutoAdvance={handleToggleCutsceneAutoAdvance}
          />
        )}

        {/* Free Roam Exploration Overlay */}
        {(screen === 'exploration' || screen === 'exploration_paused') && (
          <ExplorationHUD
            hud={explorationHud}
            paused={screen === 'exploration_paused'}
            onPause={handlePauseExploration}
            onResume={handleResumeExploration}
            onResetPosition={handleResetExplorationPosition}
            onReturnToTitle={handleReturnToTitle}
            onDismissNotice={handleDismissExplorationNotice}
            onTriggerInteract={handleTriggerExplorationInteract}
            onSelectTransitStop={handleSelectTransitStop}
            onCloseFastTravel={handleCloseFastTravel}
            onOpenCharacterSwitcher={handleOpenCharacterSwitcher}
            onCloseCharacterSwitcher={handleCloseCharacterSwitcher}
            onSwitchAvatar={handleSwitchAvatar}
            onAdvanceDialogue={handleAdvanceDialogue}
            onCloseDialogue={handleCloseDialogue}
            onStartQuickSpar={handleStartQuickSpar}
            onSelectEncounterChoice={handleSelectEncounterChoice}
            onCloseEncounter={handleCloseEncounter}
            onAdvanceStoryBeat={handleAdvanceStoryBeat}
            onSkipStoryScene={handleSkipStoryScene}
            onReplayStoryScene={handleReplayStoryScene}
            onToggleStoryAuto={handleToggleStoryAuto}
            onSelectStoryChoice={handleSelectStoryChoice}
            onHandoffStoryStepLead={handleHandoffStoryStepLead}
            onBeginStoryMission={handleBeginStoryMission}
            onOpenStoryJournal={handleOpenStoryJournal}
            onCloseStoryJournal={handleCloseStoryJournal}
            onOpenWorldMap={handleOpenWorldMap}
            onCloseWorldMap={handleCloseWorldMap}
            onClosePoliceCaseBoard={handleClosePoliceCaseBoard}
            onCloseArcadeHighScoreBoard={handleCloseArcadeHighScoreBoard}
            onBuyKeepsake={handleBuyKeepsake}
            onBuySnack={handleBuySnack}
            onCloseShop={handleCloseShop}
            onResolveClawAttempt={handleResolveClawAttempt}
            onCloseClawMachine={handleCloseClawMachine}
            onCloseKeepsakeShelf={handleCloseKeepsakeShelf}
            onGiftSnack={handleGiftSnack}
            onSetDestination={handleSetDestination}
            onSetAreaDestination={handleSetAreaDestination}
            onSetPointDestination={handleSetPointDestination}
            onClearDestination={handleClearDestination}
            minimapCanvasRef={minimapCanvasRef}
            minimapZoom={minimapZoom}
            onToggleMinimapZoom={handleToggleMinimapZoom}
            onResetStoryProgress={handleResetStoryProgress}
            onSetStoryDifficulty={handleSetStoryDifficulty}
            onToggleSandboxUnlockAll={handleToggleSandboxUnlockAll}
            onRetryChase={handleRetryChase}
            onRestartActivity={handleRestartActivity}
            onCancelActivity={handleCancelActivity}
            onAcceptOrCompleteErrand={handleAcceptOrCompleteErrand}
            onCloseDiscovery={handleCloseDiscovery}
            muted={muted}
            onToggleMute={handleToggleMute}
            onVoiceBlip={handleVoiceBlip}
            onCommsStatic={handleCommsStatic}
            onOpenPostGameTheater={handleOpenPostGameTheater}
            onClosePostGameTheater={handleClosePostGameTheater}
            onLaunchBossRematch={handleLaunchBossRematch}
            onLaunchTheaterCutscene={handleLaunchTheaterCutscene}
            onStartWaffleCupSprint={handleStartWaffleCupSprint}
            onCancelWaffleCupSprint={handleCancelWaffleCupSprint}
            onEquipPostGameBadge={handleEquipPostGameBadge}
            onSetWorldWeatherOverride={handleSetWorldWeatherOverride}
            onSetWorldTimePeriod={handleSetWorldTimePeriod}
          />
        )}

        {/* Active Gameplay HUD, Pause, Controls & Result Modals */}
        {(screen === 'playing' || screen === 'paused' || screen === 'gameover') && !cutsceneHud && (
          <FightingHUD
            hud={hud}
            screen={screen}
            muted={muted}
            showControlsModal={showControlsModal}
            arcadeRun={arcadeRun}
            arcadeBanterOpen={arcadeBanterOpen}
            campaignRun={campaignRun}
            matchMedals={lastMatchMedals}
            touchControlsEnabled={touchControlsEnabled}
            onDismissArcadeBanter={handleDismissArcadeBanter}
            onNextArcadeStage={handleNextArcadeStage}
            onNextCampaignStage={handleNextCampaignStage}
            onToggleTouchControls={handleToggleTouchControls}
            onTouchPress={handleTouchPress}
            onTouchRelease={handleTouchRelease}
            onToggleMute={handleToggleMute}
            onToggleHitboxes={handleToggleHitboxes}
            onToggleTraining={handleToggleTraining}
            onToggleControls={() => setShowControlsModal((v) => !v)}
            onPause={() => {
              keysRef.current.clear();
              touchHeldRef.current.clear();
              setScreen('paused');
            }}
            onResume={() => setScreen('playing')}
            onRematch={startMatch}
            onReturnToSelect={handleReturnToSelect}
            onReturnToTitle={handleReturnToTitle}
            hasExplorationReturn={hasExplorationReturn}
            storySparReturnLabel={storySparReturnLabel}
            onReturnToExploration={handleReturnToExploration}
            onTrainingReset={handleTrainingReset}
            onToggleInfiniteSoul={handleToggleInfiniteSoul}
            onToggleAutoHeal={handleToggleAutoHeal}
            onChangeAiDifficulty={handleChangeTrainingAi}
            onChangeImpactFrequency={handleChangeImpactFrequency}
            onChangeArenaTheme={handleChangeArenaTheme}
            onChangeArenaTime={handleChangeLiveArenaTime}
            onChangeArenaWeather={handleChangeLiveArenaWeather}
          />
        )}
      </Suspense>
    </main>
  );
}
