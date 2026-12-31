import { FIGHTERS } from './fighters';
import { getMatchupIntro } from './intros';
import {
  ASSIST_MOVES,
  computeEffectiveAssistCooldown,
  computeEffectiveTagCooldown,
  computeSharedTeamMaxHp,
  getTeamSynergy,
  isTagModeAllowedForGameMode,
  resolveDistinctPartner,
  TAG_SWAP_BASE_INVULN_FRAMES,
  TAG_SWAP_RECOVERY_FRAMES,
} from './tagTeam';
import { resolveArenaAtmosphere } from './arenaAtmosphere';
import {
  ActiveAssistEntity,
  AiDifficulty,
  ArenaTheme,
  ArenaTimeOfDay,
  ArenaWeather,
  FighterId,
  FighterState,
  GameMode,
  HudSnapshot,
  ImpactFrameFrequency,
  ImpactWeight,
  InputState,
  MatchModifier,
  MatchState,
  MoveCategory,
  MoveDefinition,
  MoveId,
  Particle,
  Platform,
  ProjectileEntity,
  PropKind,
  Rect,
  SoundEvent,
  StagePropEntity,
  StageType,
  TagPartnerRuntimeState,
} from './types';

export const FIXED_DT = 1 / 60;
export const ARENA_HALF_WIDTH = 560;
export const ROUND_DURATION_FRAMES = 99 * 60;
export const MAX_SOUL = 100;
export const MAX_REFLEX = 100;
export const REFLEX_DRAIN_PER_FRAME = MAX_REFLEX / 120; // Up to 2.0 seconds of Slow-Mo
export const REFLEX_RECHARGE_PER_FRAME = 0.45;
export const REFLEX_MIN_ACTIVATE = 12;
export const REFLEX_SLOW_MO_RATE = 0.35; // ~35% simulation speed during Colour-Rush Slow-Mo
export const BURST_SOUL_COST = 50;
export const BURST_RADIUS = 240;
export const INPUT_BUFFER_FRAMES = 12;
export const JUMP_BUFFER_FRAMES = 10;
export const PROP_PICKUP_RANGE_X = 72;
export const PROP_PICKUP_RANGE_Y = 84;
export const PARTICLE_POOL_SIZE = 220;

export const TAUNT_DURATION = 34;
export const TAUNT_CANCEL_FRAME = 18;
export const TAUNT_SOUL_GAIN = 8;
export const TAUNT_COOLDOWN = 120;
export const ROUND_INTRO_FRAMES = 84;
export const MATCHUP_INTRO_FRAMES = 132; // ~2.2 seconds of paired pre-fight animation & dialogue
export const ROUND_READY_FRAMES = 44; // Snappy ROUND 1 -> FIGHT! transition beat

const TAUNT_CALLOUTS: Record<FighterId, string> = {
  black: 'WOMP WOMP.',
  blue: 'KEEP IT PG!',
  green: "DON'T PUSH ME!",
  red: '50 STEPS AHEAD!',
  orange: "I'M TELLING GREEN!",
  white: 'WHAT AN IDIOT.',
};

const ARENA_PROP_POOLS: Record<ArenaTheme, PropKind[]> = {
  warm_room: ['wooden_chair', 'chess_piece'],
  school_hallway: ['textbook'],
  brick_yard: ['loose_brick'],
  bright_sky: ['apple', 'branch'],
  sandy_desert: ['loose_brick', 'branch'],
  turquoises_lab: ['textbook', 'chess_piece'],
  the_arcade: ['wooden_chair', 'chess_piece'],
  town_centre: ['apple', 'loose_brick'],
  neighbourhood_street: ['apple', 'loose_brick'],
  detention_classroom: ['textbook', 'wooden_chair'],
  town_hall: ['wooden_chair', 'textbook'],
  shopping_centre: ['wooden_chair', 'apple'],
  school_grounds: ['textbook', 'loose_brick'],
  forest_glade: ['apple', 'branch'],
  downtown_rooftops: ['loose_brick'],
};

export function getDefaultStageTypeForArena(theme: ArenaTheme): StageType {
  if (
    theme === 'sandy_desert' ||
    theme === 'the_arcade' ||
    theme === 'neighbourhood_street' ||
    theme === 'town_hall' ||
    theme === 'school_grounds'
  ) {
    return 'flat';
  }
  return 'platforms';
}

function isReactiveLightArena(theme: ArenaTheme): boolean {
  return (
    theme === 'school_hallway' ||
    theme === 'detention_classroom' ||
    theme === 'turquoises_lab' ||
    theme === 'the_arcade' ||
    theme === 'town_centre' ||
    theme === 'town_hall' ||
    theme === 'shopping_centre'
  );
}

export const EMPTY_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  jumpPressed: false,
  light: false,
  lightPressed: false,
  heavy: false,
  heavyPressed: false,
  special: false,
  specialPressed: false,
  dash: false,
  dashPressed: false,
  block: false,
  blockPressed: false,
  reflex: false,
  exPressed: false,
  burstPressed: false,
  tauntPressed: false,
  assistPressed: false,
  tagSwapPressed: false,
};

export function mergeInputStates(a: InputState, b: InputState): InputState {
  return {
    left: a.left || b.left,
    right: a.right || b.right,
    up: a.up || b.up,
    down: a.down || b.down,
    jump: a.jump || b.jump,
    jumpPressed: a.jumpPressed || b.jumpPressed,
    light: a.light || b.light,
    lightPressed: a.lightPressed || b.lightPressed,
    heavy: a.heavy || b.heavy,
    heavyPressed: a.heavyPressed || b.heavyPressed,
    special: a.special || b.special,
    specialPressed: a.specialPressed || b.specialPressed,
    dash: a.dash || b.dash,
    dashPressed: a.dashPressed || b.dashPressed,
    block: a.block || b.block,
    blockPressed: a.blockPressed || b.blockPressed,
    reflex: a.reflex || b.reflex,
    exPressed: a.exPressed || b.exPressed,
    burstPressed: a.burstPressed || b.burstPressed,
    tauntPressed: a.tauntPressed || b.tauntPressed,
    assistPressed: Boolean(a.assistPressed || b.assistPressed),
    tagSwapPressed: Boolean(a.tagSwapPressed || b.tagSwapPressed),
  };
}

export function createPlatforms(stageType: StageType): Platform[] {
  if (stageType === 'flat') return [];
  return [
    { x: -240, y: -135, w: 170 },
    { x: 240, y: -135, w: 170 },
    { x: 0, y: -235, w: 190 },
  ];
}

function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#141417',
      age: 0,
      maxAge: 20,
      kind: 'spark',
      gravity: 0.2,
    });
  }
  return pool;
}

export function createFighter(slot: 0 | 1, id: FighterId, startSoul = 35): FighterState {
  const cfg = FIGHTERS[id];
  return {
    slot,
    id,
    x: slot === 0 ? -210 : 210,
    y: 0,
    vx: 0,
    vy: 0,
    facing: slot === 0 ? 1 : -1,
    grounded: true,
    onPlatform: false,
    hp: cfg.maxHp,
    displayHp: cfg.maxHp,
    maxHp: cfg.maxHp,
    soul: startSoul,
    state: 'idle',
    stateFrame: 0,
    coyoteFrames: 0,
    jumpBufferFrames: 0,
    doubleJumpAvailable: true,
    airDashAvailable: true,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: 0,
    dropThroughFrames: 0,
    parryWindowFrames: 0,
    parryCooldownFrames: 0,
    stunFrames: 0,
    snareFrames: 0,
    mindControlFrames: 0,
    reflex: MAX_REFLEX,
    reflexActive: false,
    reflexCooldownFrames: 0,
    burstReady: true,
    burstCooldownFrames: 0,
    autoComboStep: 0,
    autoComboWindowFrames: 0,
    tauntCooldown: 0,
    hitFlashFrames: 0,
    invulnFrames: 0,
    angryInstallFrames: 0,
    angryInstallUsed: false,
    activeMove: null,
    bufferedAction: null,
    comboCount: 0,
    comboDamage: 0,
    comboDisplayTimer: 0,
    receivedComboHits: 0,
    squashX: 1,
    squashY: 1,
    walkCycle: 0,
    lastFrameAdvantage: 0,
    stats: {
      maxCombo: 0,
      parries: 0,
      pogos: 0,
      damageDealt: 0,
      exLanded: 0,
      taunts: 0,
      bursts: 0,
      propsThrown: 0,
    },
  };
}

function createPartnerRuntime(
  leadId: FighterId,
  partnerId: FighterId
): TagPartnerRuntimeState {
  const synergy = getTeamSynergy(leadId, partnerId);
  return {
    partnerId,
    assistCooldown: 0,
    assistMaxCooldown: computeEffectiveAssistCooldown(leadId, partnerId),
    tagCooldown: 0,
    tagMaxCooldown: computeEffectiveTagCooldown(leadId, partnerId),
    synergyTitle: synergy.title,
    synergyBonusLabel: synergy.bonusLabel,
    assistsCalled: 0,
    tagSwaps: 0,
  };
}

export function createMatchState(opts: {
  p1: FighterId;
  p2: FighterId;
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  stageType: StageType;
  arenaTheme?: ArenaTheme;
  arenaTimeOfDay?: ArenaTimeOfDay;
  arenaWeather?: ArenaWeather;
  impactFrameFrequency?: ImpactFrameFrequency;
  matchModifier?: MatchModifier;
  showHitboxes?: boolean;
  roundsToWin?: number;
  bossTitle?: string;
  bossHpMult?: number;
  bossDamageMult?: number;
  bossPhase2Enabled?: boolean;
  storyEpisodeLabel?: string;
  storyTitle?: string;
  storyP1Line?: string;
  storyP2Line?: string;
  tagTeamEnabled?: boolean;
  p1Partner?: FighterId;
  p2Partner?: FighterId;
}): MatchState {
  const isTraining = opts.mode === 'training';
  const modifier: MatchModifier = opts.matchModifier ?? 'standard';
  const resolvedArenaTheme: ArenaTheme = opts.arenaTheme ?? 'warm_room';
  const resolvedAtmo = resolveArenaAtmosphere({
    arenaTheme: resolvedArenaTheme,
    timeOfDay: opts.arenaTimeOfDay,
    weather: opts.arenaWeather,
  });
  const startSoul = isTraining ? MAX_SOUL : modifier === 'hyper_flow' ? 60 : 35;
  const tagEnabled = Boolean(opts.tagTeamEnabled) && isTagModeAllowedForGameMode(opts.mode);
  const p1PartnerId = tagEnabled ? resolveDistinctPartner(opts.p1, opts.p1Partner) : null;
  const p2PartnerId = tagEnabled ? resolveDistinctPartner(opts.p2, opts.p2Partner) : null;

  const f0 = createFighter(0, opts.p1, startSoul);
  const f1 = createFighter(1, opts.p2, startSoul);

  if (tagEnabled && p1PartnerId && p2PartnerId && modifier !== 'sudden_death') {
    const team0MaxHp = computeSharedTeamMaxHp(
      FIGHTERS[opts.p1].maxHp,
      FIGHTERS[p1PartnerId].maxHp
    );
    const team1MaxHp = computeSharedTeamMaxHp(
      FIGHTERS[opts.p2].maxHp,
      FIGHTERS[p2PartnerId].maxHp
    );
    f0.maxHp = team0MaxHp;
    f0.hp = team0MaxHp;
    f0.displayHp = team0MaxHp;
    f1.maxHp = team1MaxHp;
    f1.hp = team1MaxHp;
    f1.displayHp = team1MaxHp;
  }

  if (modifier === 'sudden_death') {
    f0.maxHp = 150;
    f0.hp = 150;
    f0.displayHp = 150;
    f1.maxHp = 150;
    f1.hp = 150;
    f1.displayHp = 150;
  } else {
    const hpMult = opts.bossHpMult && opts.bossHpMult > 0 ? opts.bossHpMult : 1.0;
    if (hpMult !== 1.0) {
      const scaledMaxHp = Math.round(f1.maxHp * hpMult);
      f1.maxHp = scaledMaxHp;
      f1.hp = scaledMaxHp;
      f1.displayHp = scaledMaxHp;
    }
  }
  if (!isTraining) {
    // Pre-round entrance starting positions (fighters dash in cleanly to ±210!)
    f0.x = -330;
    f1.x = 330;
  }
  return {
    mode: opts.mode,
    aiDifficulty: opts.aiDifficulty,
    stageType: opts.stageType,
    arenaTheme: resolvedArenaTheme,
    arenaTimeOfDay: resolvedAtmo.timeOfDay,
    arenaWeather: resolvedAtmo.effectiveWeather,
    impactFrameFrequency: opts.impactFrameFrequency ?? 'crazy',
    matchModifier: modifier,
    platforms: createPlatforms(opts.stageType),
    arenaHalfWidth: ARENA_HALF_WIDTH,
    roundNumber: 1,
    roundsWon: [0, 0],
    roundsToWin: opts.roundsToWin ?? 2,
    roundTimerFrames: ROUND_DURATION_FRAMES,
    roundPhase: isTraining ? 'fighting' : 'intro',
    phaseFrames: isTraining ? 0 : MATCHUP_INTRO_FRAMES + ROUND_READY_FRAMES,
    introDialogueActive: !isTraining,
    introElapsedFrames: 0,
    storyEpisodeLabel: opts.storyEpisodeLabel ?? '',
    storyTitle: opts.storyTitle ?? '',
    storyP1Line: opts.storyP1Line ?? '',
    storyP2Line: opts.storyP2Line ?? '',
    bannerText: '',
    bannerSubtext: '',
    winnerSlot: -1,
    fighters: [f0, f1],
    projectiles: [],
    nextProjectileId: 1,
    stageProps: [],
    nextPropId: 1,
    propSpawnTimer: modifier === 'prop_frenzy' ? 75 : 210,
    hitstopFrames: 0,
    slowMoFrames: 0,
    slowMoAccum: 0,
    reflexSlowMoSlot: -1,
    reflexSlowMoAccum: 0,
    impactFlashFrames: 0,
    impactFlashWeight: 'light',
    impactFlashX: 0,
    impactFlashY: -60,
    superFlashFrames: 0,
    superFlashSlot: 0,
    superFlashColor: '#E11D48',
    stageRattleFrames: 0,
    stageRattlePower: 0,
    lightFlickerFrames: 0,
    stageFlashFrames: 0,
    frameCount: 0,
    camera: {
      x: 0,
      y: -95,
      zoom: isTraining ? 1 : 0.94,
      tilt: 0,
      tiltVel: 0,
      punchZoom: 0,
      punchX: 0,
      punchY: -70,
      punchFrames: 0,
      leadX: 0,
      trauma: 0,
      shakeX: 0,
      shakeY: 0,
      finishFocusX: 0,
      finishFocusY: -70,
    },
    slashes: [],
    afterimages: [],
    callouts: [],
    impactBursts: [],
    decals: [],
    particles: createParticlePool(),
    particleCursor: 0,
    soundQueue: isTraining ? [] : [{ type: 'round_start' }],
    trainingInfiniteSoul: isTraining,
    trainingAutoHeal: isTraining,
    showHitboxes: Boolean(opts.showHitboxes),
    bossTitle: opts.bossTitle ?? '',
    bossDamageMult: opts.bossDamageMult ?? 1.0,
    bossPhase2Enabled: Boolean(opts.bossPhase2Enabled),
    bossPhase2Triggered: false,
    tagTeamEnabled: tagEnabled,
    tagPartners: [
      tagEnabled && p1PartnerId ? createPartnerRuntime(opts.p1, p1PartnerId) : null,
      tagEnabled && p2PartnerId ? createPartnerRuntime(opts.p2, p2PartnerId) : null,
    ],
    activeAssists: [],
  };
}

export function resetRound(state: MatchState, incrementRound = false): void {
  if (incrementRound) {
    state.roundNumber += 1;
  }
  const isTraining = state.mode === 'training';
  const startSoul = isTraining
    ? MAX_SOUL
    : state.matchModifier === 'hyper_flow'
    ? 60
    : 35;
  const prevP1MaxHp = state.fighters[0].maxHp;
  const prevP2MaxHp = state.fighters[1].maxHp;
  const prevStats: [FighterState['stats'], FighterState['stats']] = [
    { ...state.fighters[0].stats },
    { ...state.fighters[1].stats },
  ];
  state.fighters[0] = createFighter(0, state.fighters[0].id, startSoul);
  state.fighters[1] = createFighter(1, state.fighters[1].id, startSoul);
  if (state.matchModifier === 'sudden_death') {
    state.fighters[0].maxHp = 150;
    state.fighters[0].hp = 150;
    state.fighters[0].displayHp = 150;
    state.fighters[1].maxHp = 150;
    state.fighters[1].hp = 150;
    state.fighters[1].displayHp = 150;
  } else {
    if (prevP1MaxHp !== state.fighters[0].maxHp) {
      state.fighters[0].maxHp = prevP1MaxHp;
      state.fighters[0].hp = prevP1MaxHp;
      state.fighters[0].displayHp = prevP1MaxHp;
    }
    if (prevP2MaxHp !== state.fighters[1].maxHp) {
      state.fighters[1].maxHp = prevP2MaxHp;
      state.fighters[1].hp = prevP2MaxHp;
      state.fighters[1].displayHp = prevP2MaxHp;
    }
  }
  state.bossPhase2Triggered = false;
  state.fighters[0].stats = prevStats[0];
  state.fighters[1].stats = prevStats[1];
  if (!isTraining) {
    state.fighters[0].x = -330;
    state.fighters[1].x = 330;
  }
  state.projectiles = [];
  state.stageProps = [];
  state.activeAssists = [];
  for (let i = 0; i < 2; i++) {
    const partner = state.tagPartners[i];
    if (partner) {
      partner.assistCooldown = 0;
      partner.tagCooldown = 0;
    }
  }
  state.propSpawnTimer = state.matchModifier === 'prop_frenzy' ? 75 : 210;
  state.slashes = [];
  state.afterimages = [];
  state.callouts = [];
  state.impactBursts = [];
  state.decals = [];
  state.hitstopFrames = 0;
  state.slowMoFrames = 0;
  state.slowMoAccum = 0;
  state.reflexSlowMoSlot = -1;
  state.reflexSlowMoAccum = 0;
  state.impactFlashFrames = 0;
  state.superFlashFrames = 0;
  state.stageRattleFrames = 0;
  state.stageRattlePower = 0;
  state.lightFlickerFrames = 0;
  state.stageFlashFrames = 0;
  state.roundTimerFrames = ROUND_DURATION_FRAMES;
  state.roundPhase = isTraining ? 'fighting' : 'intro';
  state.phaseFrames = isTraining ? 0 : ROUND_INTRO_FRAMES;
  state.introDialogueActive = false;
  state.introElapsedFrames = 0;
  state.bannerText = isTraining ? '' : `ROUND ${state.roundNumber}`;
  state.bannerSubtext = isTraining ? '' : 'GET READY';
  state.camera.x = 0;
  state.camera.y = -95;
  state.camera.zoom = isTraining ? 1 : 0.94;
  state.camera.tilt = 0;
  state.camera.tiltVel = 0;
  state.camera.punchZoom = 0;
  state.camera.punchFrames = 0;
  state.camera.leadX = 0;
  state.camera.trauma = 0;
  if (!isTraining) {
    pushSound(state, 'round_start');
  }
}

export function pushSound(state: MatchState, type: SoundEvent['type'], pitch = 1, volume = 1): void {
  state.soundQueue.push({ type, pitch, volume });
}

export function spawnParticle(
  state: MatchState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  maxAge: number,
  kind: Particle['kind'],
  gravity = 0.25
): void {
  const p = state.particles[state.particleCursor];
  state.particleCursor = (state.particleCursor + 1) % PARTICLE_POOL_SIZE;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.color = color;
  p.age = 0;
  p.maxAge = maxAge;
  p.kind = kind;
  p.gravity = gravity;
}

function spawnHitBurst(
  state: MatchState,
  x: number,
  y: number,
  color: string,
  count: number,
  dirX: number
): void {
  spawnParticle(state, x, y, 0, 0, 14, color, 12, 'ring', 0);
  for (let i = 0; i < count; i++) {
    const spread = (i / Math.max(1, count - 1) - 0.5) * 1.9;
    const speed = 4 + ((i * 37) % 9);
    const vx = Math.cos(spread) * speed * (dirX >= 0 ? 1 : -1) + (i % 3 - 1) * 1.6;
    const vy = Math.sin(spread) * speed - 2.5;
    spawnParticle(
      state,
      x,
      y,
      vx,
      vy,
      3.5 + (i % 4) * 1.4,
      i % 3 === 0 ? '#FFFFFF' : color,
      14 + (i % 8),
      'spark',
      0.24
    );
  }
}

function spawnDust(state: MatchState, x: number, y: number, count: number, dirBias = 0): void {
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 1.3 + dirBias;
    spawnParticle(
      state,
      x + (i % 3 - 1) * 8,
      y - 4,
      spread,
      -1.2 - (i % 3) * 0.7,
      5 + (i % 3) * 2.5,
      '#C8C3B6',
      16 + (i % 6),
      'dust',
      0.04
    );
  }
}

export function triggerStageReaction(
  state: MatchState,
  x: number,
  y: number,
  intensity: number,
  kind: 'floor' | 'wall' | 'ko' | 'ex',
  dirBias = 0
): void {
  const frames =
    kind === 'ko'
      ? Math.round(24 + intensity * 10)
      : kind === 'ex'
      ? Math.round(16 + intensity * 10)
      : Math.round(12 + intensity * 14);
  state.stageRattleFrames = Math.max(state.stageRattleFrames, frames);
  state.stageRattlePower = Math.max(state.stageRattlePower, Math.min(2.0, intensity));

  if (isReactiveLightArena(state.arenaTheme) && (intensity >= 0.65 || kind === 'ko' || kind === 'ex')) {
    state.lightFlickerFrames = Math.max(
      state.lightFlickerFrames,
      kind === 'ko' ? 42 : kind === 'ex' ? 24 : 18
    );
  }

  if (kind === 'ko' || kind === 'ex') {
    state.stageFlashFrames = Math.max(state.stageFlashFrames, kind === 'ko' ? 16 : 8);
  }

  const palette =
    state.arenaTheme === 'warm_room'
      ? ['#7C4620', '#A86736', '#E3C396']
      : state.arenaTheme === 'school_hallway'
      ? ['#D6D3C9', '#94A3B8', '#7E2133']
      : state.arenaTheme === 'brick_yard'
      ? ['#9E5A3B', '#38B84B', '#CBD5E1']
      : state.arenaTheme === 'sandy_desert'
      ? ['#E2B466', '#C98A3D', '#FEF08A']
      : state.arenaTheme === 'turquoises_lab'
      ? ['#00F08A', '#38BDF8', '#A855F7']
      : state.arenaTheme === 'the_arcade'
      ? ['#A855F7', '#38BDF8', '#FACC15']
      : state.arenaTheme === 'town_centre'
      ? ['#38BDF8', '#BAE6FD', '#CBD5E1']
      : ['#22C55E', '#15803D', '#FDE047'];

  const debrisCount = kind === 'ko' ? 24 : kind === 'ex' ? 15 : Math.round(7 + intensity * 7);
  for (let i = 0; i < debrisCount; i++) {
    const spread = ((i / Math.max(1, debrisCount - 1)) - 0.5) * (kind === 'ko' ? 12.5 : 9.5) + dirBias * 2.2;
    const up = -(kind === 'ko' ? 4.4 : 3.2) - ((i * 19) % 7) * 0.95 * Math.max(0.7, intensity);
    spawnParticle(
      state,
      x + ((i % 5) - 2) * 8,
      y - 4,
      spread,
      up,
      4.5 + (i % 4) * (kind === 'ko' ? 1.9 : 1.6),
      palette[i % palette.length],
      24 + (i % 14),
      'debris',
      0.34
    );
  }

  // Extra dramatic shockwave dust plume on KOs & EX finishers
  if (kind === 'ko' || kind === 'ex') {
    spawnParticle(state, x, Math.min(-6, y), 0, 0, kind === 'ko' ? 30 : 20, palette[2], kind === 'ko' ? 20 : 14, 'ring', 0);
    spawnDust(state, x, 0, kind === 'ko' ? 12 : 7, dirBias * 2);
  }

  if (kind === 'wall') {
    pushSound(state, 'wall_bounce', 0.96, Math.min(1.0, 0.7 + intensity * 0.3));
  } else if (kind === 'floor' || kind === 'ko') {
    pushSound(state, 'stage_rumble', kind === 'ko' ? 0.84 : 0.94, Math.min(1.0, 0.65 + intensity * 0.35));
  }
}

function addCallout(state: MatchState, x: number, y: number, text: string, color: string, scale = 1): void {
  state.callouts.push({
    x,
    y,
    text,
    color,
    age: 0,
    maxAge: 36,
    scale,
  });
}

export function getHurtbox(f: FighterState): Rect {
  const cfg = FIGHTERS[f.id];
  const crouchScale = f.state === 'crouch' || (f.state === 'block' && f.grounded && f.activeMove === null && f.squashY < 0.9) ? 0.68 : 1;
  const h = cfg.hurtboxHeight * crouchScale;
  const w = cfg.hurtboxWidth;
  return {
    x: f.x - w / 2,
    y: f.y - h,
    w,
    h,
  };
}

export function getActiveHitbox(f: FighterState): Rect | null {
  const active = f.activeMove;
  if (!active) return null;
  const m = active.move;
  const hb = m.hitbox;
  if (!hb) return null;
  if (active.frame <= m.startup || active.frame > m.startup + m.active) return null;
  const centerX = f.x + hb.offsetX * f.facing;
  const centerY = f.y + hb.offsetY;
  return {
    x: centerX - hb.w / 2,
    y: centerY - hb.h / 2,
    w: hb.w,
    h: hb.h,
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function computeComboScaling(hitsReceived: number): number {
  if (hitsReceived <= 0) return 1.0;
  return Math.max(0.45, 1.0 - hitsReceived * 0.08);
}

export function selectMoveId(
  f: FighterState,
  input: InputState,
  category: MoveCategory
): MoveId {
  const air = !f.grounded;
  const holdingForward = (f.facing === 1 && input.right) || (f.facing === -1 && input.left);
  const holdingSide = input.left || input.right;

  if (category === 'ex') {
    if (input.up) return 'ex_up';
    if (holdingSide) return 'ex_side';
    return 'ex_neutral';
  }
  if (category === 'special') {
    if (input.up) return 'special_up';
    if (holdingSide) return 'special_side';
    return 'special_neutral';
  }
  if (category === 'heavy') {
    if (air) {
      if (input.down) return 'air_heavy_down';
      return 'air_heavy_neutral';
    }
    if (input.up) return 'heavy_up';
    if (input.down) return 'heavy_down';
    return 'heavy_neutral';
  }
  // light
  if (air) {
    if (input.down) return 'air_light_down';
    if (input.up) return 'air_light_up';
    return 'air_light_neutral';
  }
  if (input.up) return 'light_up';
  if (input.down && !holdingForward) return 'light_down';
  if (input.down) return 'light_down';
  return 'light_neutral';
}

function isNeutralAutoComboInput(f: FighterState, input: InputState, category: MoveCategory): boolean {
  if (category !== 'light') return false;
  if (!f.grounded && (input.down || input.up)) return false; // Preserve Air Down-Slash Pogo & Air Up-Slash!
  if (f.grounded && (input.down || input.up)) return false; // Preserve manual Low/Up Light normals!
  return true;
}

export function resolveMoveWithAutoCombo(
  f: FighterState,
  input: InputState,
  category: MoveCategory
): { move: MoveDefinition; nextAutoStep: number } {
  const cfg = FIGHTERS[f.id];
  const baseId = selectMoveId(f, input, category);
  const baseMove = cfg.moves[baseId];

  if (!isNeutralAutoComboInput(f, input, category)) {
    return { move: baseMove, nextAutoStep: 0 };
  }

  const chainingNow =
    (f.state === 'attack' &&
      f.activeMove !== null &&
      f.autoComboStep >= 1 &&
      f.autoComboStep < 4 &&
      (f.activeMove.hasHit || f.activeMove.wasBlocked)) ||
    (f.state !== 'attack' && f.autoComboWindowFrames > 0 && f.autoComboStep >= 1 && f.autoComboStep < 4);

  const step = chainingNow ? f.autoComboStep + 1 : 1;
  const air = !f.grounded;
  const baseHb = baseMove.hitbox ?? { offsetX: 46, offsetY: -56, w: 66, h: 48 };

  if (step === 1) {
    return {
      move: {
        ...baseMove,
        cancelInto: baseMove.cancelInto.includes('light')
          ? baseMove.cancelInto
          : ['light', ...baseMove.cancelInto],
      },
      nextAutoStep: 1,
    };
  }

  if (step === 2) {
    return {
      move: {
        ...baseMove,
        name: air ? `${cfg.name} Air Rush II` : `${cfg.name} Rush II`,
        startup: 4,
        active: 4,
        recovery: 11,
        damage: Math.round(baseMove.damage * 1.15) + 6,
        hitstun: 21,
        blockstun: 11,
        knockbackX: air ? 2.4 : 2.6,
        knockbackY: air ? -3.4 : -0.6,
        hitstop: 4,
        soulGain: baseMove.soulGain + 2,
        lungeX: air ? 3.2 : 5.8,
        lungeY: air ? -3.0 : undefined,
        hitbox: {
          offsetX: baseHb.offsetX + 6,
          offsetY: baseHb.offsetY - 2,
          w: baseHb.w + 14,
          h: baseHb.h + 10,
        },
        cancelInto: ['light', 'heavy', 'special', 'ex'],
        slashStyle: 'upward',
      },
      nextAutoStep: 2,
    };
  }

  if (step === 3) {
    return {
      move: {
        ...baseMove,
        name: air ? `${cfg.name} Sky Spin III` : `${cfg.name} Rising III`,
        startup: 4,
        active: 5,
        recovery: 12,
        damage: Math.round(baseMove.damage * 1.32) + 10,
        hitstun: 24,
        blockstun: 13,
        knockbackX: air ? 2.8 : 3.2,
        knockbackY: air ? -4.2 : -3.8,
        hitstop: 5,
        soulGain: baseMove.soulGain + 3,
        lungeX: air ? 3.8 : 6.6,
        lungeY: air ? -3.6 : undefined,
        hitbox: {
          offsetX: baseHb.offsetX + 8,
          offsetY: baseHb.offsetY - 8,
          w: baseHb.w + 18,
          h: baseHb.h + 16,
        },
        cancelInto: ['light', 'heavy', 'special', 'ex'],
        slashStyle: 'spin',
      },
      nextAutoStep: 3,
    };
  }

  // Step 4: Flashy Auto-Combo Finisher (Ground Launcher OR Aerial Sky-Smash Knockdown!)
  return {
    move: {
      ...baseMove,
      name: air ? `${cfg.name} Sky Finisher` : `${cfg.name} Rush Launcher`,
      startup: 5,
      active: 5,
      recovery: 16,
      damage: air ? 76 : 78,
      chipDamage: 10,
      hitstun: air ? 28 : 31,
      blockstun: 14,
      knockbackX: air ? 10.8 : 8.6,
      knockbackY: air ? 4.8 : -10.2,
      hitstop: 7,
      soulGain: 12,
      lungeX: air ? 4.8 : 7.4,
      lungeY: air ? -2.2 : undefined,
      hitbox: {
        offsetX: baseHb.offsetX + 10,
        offsetY: air ? baseHb.offsetY + 2 : baseHb.offsetY - 12,
        w: baseHb.w + 22,
        h: baseHb.h + 22,
      },
      cancelInto: ['special', 'ex'],
      jumpCancelOnHit: !air,
      slashStyle: air ? 'slam' : 'uppercut',
      slashColor: cfg.accentColor,
    },
    nextAutoStep: 4,
  };
}

function canStartMove(f: FighterState, category: MoveCategory, move: MoveDefinition): boolean {
  if (f.soul < move.soulCost) return false;
  if (
    f.state === 'hitstun' ||
    f.state === 'blockstun' ||
    f.state === 'snared' ||
    f.state === 'knockdown' ||
    f.state === 'ko'
  ) {
    return false;
  }
  if (f.state === 'attack' && f.activeMove) {
    // Allow combo canceling on hit or block into allowed next categories (including Auto-Combo Light 1->2->3->4!)
    const current = f.activeMove;
    if ((current.hasHit || current.wasBlocked) && current.move.cancelInto.includes(category)) {
      if (category === 'light' && (f.autoComboStep <= 0 || f.autoComboStep >= 4)) {
        return false;
      }
      return true;
    }
    return false;
  }
  return true;
}

function triggerCameraPunch(
  state: MatchState,
  x: number,
  y: number,
  zoomBonus: number,
  tiltRad: number,
  frames: number
): void {
  const cam = state.camera;
  cam.punchX = x;
  cam.punchY = y;
  cam.punchZoom = Math.max(cam.punchZoom, zoomBonus);
  cam.punchFrames = Math.max(cam.punchFrames, frames);
  cam.tilt += tiltRad;
  cam.tiltVel += tiltRad * 0.35;
}

export function resolveImpactFlash(
  frequency: ImpactFrameFrequency,
  baseWeight: ImpactWeight,
  isSolidSpecialOrAerial = false
): { flashFrames: number; flashWeight: ImpactWeight; burstWeight: ImpactWeight } {
  if (frequency === 'off') {
    return { flashFrames: 0, flashWeight: baseWeight, burstWeight: baseWeight };
  }
  if (frequency === 'rare') {
    if (baseWeight === 'ko' || baseWeight === 'ex') {
      return { flashFrames: 3, flashWeight: baseWeight, burstWeight: baseWeight };
    }
    return { flashFrames: 0, flashWeight: baseWeight, burstWeight: baseWeight };
  }
  if (frequency === 'crazy') {
    if (baseWeight === 'ko' || baseWeight === 'ex') {
      return { flashFrames: 3, flashWeight: baseWeight, burstWeight: baseWeight };
    }
    if (baseWeight === 'heavy') {
      return { flashFrames: 2, flashWeight: 'heavy', burstWeight: 'heavy' };
    }
    return { flashFrames: 0, flashWeight: 'light', burstWeight: 'light' };
  }
  if (frequency === 'often') {
    if (baseWeight === 'ko' || baseWeight === 'ex') {
      return { flashFrames: 3, flashWeight: baseWeight, burstWeight: baseWeight };
    }
    if (baseWeight === 'heavy' || isSolidSpecialOrAerial) {
      return { flashFrames: 2, flashWeight: 'heavy', burstWeight: 'heavy' };
    }
    return { flashFrames: 0, flashWeight: 'light', burstWeight: 'light' };
  }
  // 'always': triggers on almost every hit for testing / maximum chaos
  if (baseWeight === 'ko' || baseWeight === 'ex') {
    return { flashFrames: 3, flashWeight: baseWeight, burstWeight: baseWeight };
  }
  return {
    flashFrames: 2,
    flashWeight: 'heavy',
    burstWeight: baseWeight === 'light' ? 'heavy' : baseWeight,
  };
}

function triggerImpactFrame(
  state: MatchState,
  x: number,
  y: number,
  dirX: number,
  weight: ImpactWeight,
  color: string,
  isSolidSpecialOrAerial = false
): void {
  const resolved = resolveImpactFlash(state.impactFrameFrequency, weight, isSolidSpecialOrAerial);

  state.impactBursts.push({
    x,
    y,
    dirX: dirX === 0 ? 1 : Math.sign(dirX),
    weight: resolved.burstWeight,
    color,
    age: 0,
    maxAge:
      resolved.burstWeight === 'ko'
        ? 20
        : resolved.burstWeight === 'ex'
        ? 16
        : resolved.burstWeight === 'heavy'
        ? 13
        : 8,
    seed: (state.frameCount * 31 + Math.round(Math.abs(x))) % 97,
  });

  if (resolved.flashFrames <= 0) return;
  state.impactFlashFrames = Math.max(state.impactFlashFrames, resolved.flashFrames);
  state.impactFlashWeight = resolved.flashWeight;
  state.impactFlashX = x;
  state.impactFlashY = y;
}

function addSurfaceDecal(
  state: MatchState,
  kind: 'ground_crack' | 'wall_crack',
  x: number,
  y: number,
  side: -1 | 0 | 1,
  scale = 1
): void {
  state.decals.push({
    kind,
    x,
    y,
    side,
    scale,
    age: 0,
    maxAge: 210,
  });
  if (state.decals.length > 10) {
    state.decals.shift();
  }
}

function startMove(
  state: MatchState,
  f: FighterState,
  move: MoveDefinition,
  input: InputState,
  nextAutoStep = 0
): void {
  const cfg = FIGHTERS[f.id];
  if (move.soulCost > 0 && !state.trainingInfiniteSoul) {
    f.soul = Math.max(0, f.soul - move.soulCost);
  }
  // Allow turning around on grounded neutral/side attacks or specials
  if (input.left && !input.right) f.facing = -1;
  else if (input.right && !input.left) f.facing = 1;

  f.state = 'attack';
  f.stateFrame = 0;
  f.autoComboStep = nextAutoStep;
  f.autoComboWindowFrames = nextAutoStep > 0 && nextAutoStep < 4 ? 22 : 0;
  f.activeMove = {
    move,
    frame: 0,
    hasHit: false,
    hitCount: 0,
    lastHitFrame: -10,
    wasBlocked: false,
    hasSpawnedProjectile: false,
    hasTeleported: false,
    armorBroken: false,
  };

  if (move.category === 'light') {
    f.squashX = nextAutoStep === 4 ? 1.22 : 1.12;
    f.squashY = nextAutoStep === 4 ? 0.84 : 0.92;
    pushSound(
      state,
      nextAutoStep === 4 ? 'whoosh_heavy' : 'whoosh_light',
      0.94 + nextAutoStep * 0.06 + (state.frameCount % 3) * 0.02
    );
  } else {
    f.squashX = 1.2;
    f.squashY = 0.85;
    pushSound(state, 'whoosh_heavy', 0.92 + (state.frameCount % 4) * 0.04);
  }

  // Green EX Neutral triggers Angry Green Install!
  if (move.triggersInstall && f.id === 'green') {
    activateAngryGreen(state, f);
  }

  // Cinematic EX Dark-Flash Cut-In (4-frame contrast flash + pose zoom!)
  if (move.category === 'ex') {
    state.superFlashFrames = 4;
    state.superFlashSlot = f.slot;
    state.superFlashColor = cfg.accentColor;
    state.hitstopFrames = Math.max(state.hitstopFrames, 4);
    triggerCameraPunch(state, f.x, f.y - cfg.hurtboxHeight * 0.52, 0.24, f.facing * 0.032, 14);
    spawnHitBurst(state, f.x, f.y - cfg.hurtboxHeight * 0.55, cfg.accentColor, 12, f.facing);
    addCallout(state, f.x, f.y - cfg.hurtboxHeight - 24, 'EX!', cfg.accentColor, 1.12);
    pushSound(state, 'ex_activate', 1.0, 0.92);
    if (isReactiveLightArena(state.arenaTheme)) {
      state.lightFlickerFrames = Math.max(state.lightFlickerFrames, 14);
    }
  }
}

export function activateAngryGreen(state: MatchState, f: FighterState): void {
  if (f.id !== 'green') return;
  f.angryInstallFrames = 480;
  f.angryInstallUsed = true;
  state.superFlashFrames = 5;
  state.superFlashSlot = f.slot;
  state.superFlashColor = '#EF4444';
  state.camera.trauma = Math.min(1, state.camera.trauma + 0.5);
  triggerCameraPunch(state, f.x, f.y - 72, 0.26, -0.045, 16);
  addSurfaceDecal(state, 'ground_crack', f.x, 0, 0, 1.25);
  spawnDust(state, f.x, 0, 10);
  triggerStageReaction(state, f.x, 0, 1.2, 'floor');
  pushSound(state, 'angry_install', 1.0, 1.0);
  addCallout(state, f.x, f.y - 148, 'ANGRY GREEN!', '#EF4444', 1.3);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    spawnParticle(
      state,
      f.x,
      f.y - 66,
      Math.cos(angle) * 7.5,
      Math.sin(angle) * 7.5,
      6,
      i % 2 === 0 ? '#12C71B' : '#EF4444',
      22,
      'rage',
      0.02
    );
  }
}

function spawnProjectileForMove(state: MatchState, attacker: FighterState, defender: FighterState, move: MoveDefinition): void {
  if (!move.projectile) return;
  let spec = move.projectile;
  const cfg = FIGHTERS[attacker.id];
  const isEx = move.category === 'ex';

  // Red's Power Steal dynamically copies the opponent's canon power (and fizzles against powerless Orange!)
  if (attacker.id === 'red' && spec.kind === 'stolen') {
    const oppCfg = FIGHTERS[defender.id];
    const stolen = oppCfg.signatureProjectile;
    if (!stolen) {
      // Canon: Orange has NO superpower — Power Steal yields nothing!
      if (!state.trainingInfiniteSoul) {
        attacker.soul = Math.min(MAX_SOUL, attacker.soul + (isEx ? 25 : 12));
      }
      spawnDust(state, attacker.x + attacker.facing * 34, attacker.y - 52, 6, attacker.facing * 1.4);
      addCallout(
        state,
        attacker.x,
        attacker.y - 122,
        'NO POWER TO STEAL!',
        '#F97316',
        1.0
      );
      pushSound(state, 'whoosh_light', 0.72, 0.85);
      return;
    }
    const speedX = (stolen.speedX + (isEx ? 2.2 : 0.6)) * attacker.facing;
    const isLow = stolen.kind === 'shockwave';
    const proj: ProjectileEntity = {
      id: state.nextProjectileId++,
      ownerSlot: attacker.slot,
      ownerId: attacker.id,
      kind: stolen.kind,
      x: attacker.x + attacker.facing * 42,
      y: isLow ? -18 : attacker.y - 54,
      vx: speedX,
      vy: 0,
      radius: stolen.radius + (isEx ? 5 : 1),
      life: stolen.life,
      maxLife: stolen.life,
      damage: Math.round(stolen.damage + (isEx ? 22 : 4)),
      hitstun: stolen.hitstun + (isEx ? 5 : 0),
      blockstun: stolen.blockstun,
      knockbackX: stolen.knockbackX + (isEx ? 2 : 0),
      knockbackY: stolen.knockbackY,
      hitstop: isEx ? 6 : stolen.hitstop,
      hitHeight: stolen.hitHeight,
      color: '#DC2626',
      accentColor: '#18181B',
      snareFrames: isEx && defender.id === 'black' ? 42 : (stolen.snareFrames ?? 0),
      mindControlFrames: stolen.mindControlFrames ? stolen.mindControlFrames + (isEx ? 10 : 0) : 0,
      pullStrength: stolen.pullStrength ?? 0,
      hitsRemaining: isEx ? 2 : 1,
      hitCooldown: 0,
      stolenFrom: defender.id,
    };
    state.projectiles.push(proj);
    const stealLabel =
      stolen.kind === 'mind_pulse'
        ? 'STOLE MIND CONTROL!'
        : stolen.kind === 'sonic_wave'
        ? 'STOLE SONIC WAVE!'
        : `STOLE ${oppCfg.name.toUpperCase()}!`;
    addCallout(
      state,
      attacker.x,
      attacker.y - 122,
      stealLabel,
      '#DC2626',
      0.95
    );
    pushSound(state, 'projectile', 1.15);
    return;
  }

  // Canon: Angry Green upgrades neutral special into his Mind Control pulse!
  if (
    attacker.id === 'green' &&
    move.id === 'special_neutral' &&
    attacker.angryInstallFrames > 0 &&
    FIGHTERS.green.signatureProjectile
  ) {
    spec = FIGHTERS.green.signatureProjectile;
    addCallout(state, attacker.x, attacker.y - 142, 'MIND CONTROL!', '#16A34A', 1.05);
  }

  const isLow = spec.kind === 'shockwave';
  const proj: ProjectileEntity = {
    id: state.nextProjectileId++,
    ownerSlot: attacker.slot,
    ownerId: attacker.id,
    kind: spec.kind,
    x: attacker.x + attacker.facing * 48,
    y: isLow ? -20 : attacker.y - cfg.hurtboxHeight * 0.54,
    vx: spec.speedX * attacker.facing,
    vy: spec.speedY,
    radius: spec.radius,
    life: spec.life,
    maxLife: spec.life,
    damage: spec.damage,
    hitstun: spec.hitstun,
    blockstun: spec.blockstun,
    knockbackX: spec.knockbackX,
    knockbackY: spec.knockbackY,
    hitstop: spec.hitstop,
    hitHeight: spec.hitHeight,
    color: spec.color ?? cfg.bodyColor,
    accentColor: cfg.accentColor,
    snareFrames: spec.snareFrames ?? 0,
    mindControlFrames: spec.mindControlFrames ?? 0,
    pullStrength: spec.pullStrength ?? 0,
    hitsRemaining: spec.multiHit ?? 1,
    hitCooldown: 0,
  };
  state.projectiles.push(proj);
  pushSound(state, 'projectile', isEx ? 0.85 : 1.0);
}

function isBlockingHit(defender: FighterState, defenderInput: InputState, hitHeight: 'high' | 'mid' | 'low', attackFromX: number): boolean {
  const canGuardState = defender.state === 'block' || defender.state === 'blockstun';
  if (!canGuardState) return false;
  // Must face toward the incoming attack (cross-ups beat block!)
  const attackIsRight = attackFromX > defender.x;
  const facingAttack = (attackIsRight && defender.facing === 1) || (!attackIsRight && defender.facing === -1);
  if (!facingAttack) return false;

  const crouchingGuard = defenderInput.down && defender.grounded;
  if (hitHeight === 'low') {
    return crouchingGuard;
  }
  if (hitHeight === 'high') {
    return !crouchingGuard;
  }
  return true; // 'mid' blocked by both standing and crouching
}

function applyHitToDefender(
  state: MatchState,
  attacker: FighterState,
  defender: FighterState,
  defenderInput: InputState,
  params: {
    damage: number;
    chipDamage: number;
    hitstun: number;
    blockstun: number;
    knockbackX: number;
    knockbackY: number;
    hitstop: number;
    hitHeight: 'high' | 'mid' | 'low';
    soulGain: number;
    snareFrames?: number;
    mindControlFrames?: number;
    pullTarget?: boolean;
    pogoBounce?: number;
    sourceX: number;
    impactX: number;
    impactY: number;
    moveRemainingFrames: number;
    isProjectile?: boolean;
  }
): 'parried' | 'blocked' | 'armored' | 'hit' {
  const atkCfg = FIGHTERS[attacker.id];
  const defCfg = FIGHTERS[defender.id];

  // Invulnerability check
  if (defender.invulnFrames > 0) return 'blocked';
  if (
    defender.state === 'attack' &&
    defender.activeMove &&
    defender.activeMove.move.invulnStartup &&
    defender.activeMove.frame <= defender.activeMove.move.startup + 2
  ) {
    return 'blocked';
  }

  // 1. PERFECT PARRY CHECK! (Tight window right when Block is pressed)
  if (defender.parryWindowFrames > 0 && defender.state !== 'hitstun' && defender.state !== 'snared') {
    defender.parryWindowFrames = 0;
    defender.parryCooldownFrames = 18;
    defender.state = 'parry_success';
    defender.stateFrame = 0;
    defender.stunFrames = 0;
    defender.invulnFrames = 14;
    defender.soul = Math.min(MAX_SOUL, defender.soul + (defender.id === 'white' ? 24 : 18));
    defender.stats.parries += 1;
    defender.lastFrameAdvantage = Math.max(12, params.moveRemainingFrames + (defender.id === 'white' ? 11 : 8));
    attacker.lastFrameAdvantage = -defender.lastFrameAdvantage;

    // Slight attacker stagger on melee parry
    if (!params.isProjectile && attacker.activeMove) {
      attacker.vx = -attacker.facing * 4.2;
    }

    state.hitstopFrames = Math.max(state.hitstopFrames, 8);
    state.slowMoFrames = Math.max(state.slowMoFrames, 6);
    state.camera.trauma = Math.min(1, state.camera.trauma + 0.4);
    triggerCameraPunch(state, params.impactX, params.impactY, 0.22, -attacker.facing * 0.045, 13);
    triggerImpactFrame(state, params.impactX, params.impactY, -attacker.facing, 'heavy', '#F59E0B');
    spawnHitBurst(state, params.impactX, params.impactY, '#F59E0B', 16, -attacker.facing);
    spawnParticle(state, params.impactX, params.impactY, 0, 0, 34, '#38BDF8', 18, 'ring', 0);
    spawnParticle(state, params.impactX, params.impactY, 0, 0, 18, '#F59E0B', 14, 'ring', 0);
    addCallout(
      state,
      defender.x,
      defender.y - defCfg.hurtboxHeight - 24,
      defender.id === 'blue' ? 'TK PARRY!' : defender.id === 'white' ? 'SONIC PARRY!' : 'PARRY!',
      defender.id === 'white' ? '#0284C7' : '#F59E0B',
      1.25
    );
    pushSound(state, 'parry', defender.id === 'white' ? 1.12 : 1.0, 1.0);
    return 'parried';
  }

  // 2. BLOCK CHECK (High / Low / Mid mixup rules)
  if (isBlockingHit(defender, defenderInput, params.hitHeight, params.sourceX)) {
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.stunFrames = params.blockstun;
    const chip = state.mode === 'training' ? params.chipDamage : Math.min(params.chipDamage, Math.max(0, defender.hp - 1));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = (params.sourceX < defender.x ? 1 : -1) * Math.min(7, Math.abs(params.knockbackX) * 0.55);
    attacker.soul = Math.min(MAX_SOUL, attacker.soul + Math.round(params.soulGain * 0.45));
    defender.soul = Math.min(MAX_SOUL, defender.soul + 5);
    defender.lastFrameAdvantage = params.moveRemainingFrames - params.blockstun;
    attacker.lastFrameAdvantage = params.blockstun - params.moveRemainingFrames;

    // Pogo still bounces slightly on block!
    if (params.pogoBounce && !attacker.grounded) {
      attacker.vy = params.pogoBounce * 0.92;
      attacker.doubleJumpAvailable = true;
      attacker.airDashAvailable = true;
      pushSound(state, 'pogo', 0.9);
    }

    state.hitstopFrames = Math.max(state.hitstopFrames, Math.max(2, params.hitstop - 1));
    state.camera.trauma = Math.min(1, state.camera.trauma + 0.14);
    spawnHitBurst(state, params.impactX, params.impactY, '#38BDF8', 6, attacker.facing);
    pushSound(state, 'block', 1.0, 0.9);
    return 'blocked';
  }

  // 3. ARMOR CHECK (EX moves or Angry Green heavy/specials absorb 1 hit!)
  const hasAngryArmor =
    defender.id === 'green' &&
    defender.angryInstallFrames > 0 &&
    defender.state === 'attack' &&
    defender.activeMove !== null &&
    defender.activeMove.move.category !== 'light' &&
    !defender.activeMove.armorBroken;
  const hasMoveArmor =
    defender.state === 'attack' &&
    defender.activeMove !== null &&
    Boolean(defender.activeMove.move.armor) &&
    !defender.activeMove.armorBroken;

  if (hasMoveArmor || hasAngryArmor) {
    if (defender.activeMove) {
      defender.activeMove.armorBroken = true;
    }
    const reducedDmg = Math.round(params.damage * 0.55);
    defender.hp = Math.max(1, defender.hp - reducedDmg);
    defender.hitFlashFrames = 5;
    state.hitstopFrames = Math.max(state.hitstopFrames, 4);
    spawnHitBurst(state, params.impactX, params.impactY, '#F59E0B', 8, attacker.facing);
    addCallout(state, defender.x, defender.y - defCfg.hurtboxHeight - 20, 'ARMOR!', '#EF4444', 0.95);
    pushSound(state, 'hit_heavy', 0.78);
    return 'armored';
  }

  // 4. CLEAN HIT!
  const wasTaunting = defender.state === 'taunt';
  const wasCounter = defender.state === 'attack' && defender.activeMove !== null;
  const angryMult = attacker.id === 'green' && attacker.angryInstallFrames > 0 ? 1.18 : 1.0;
  const counterMult = wasCounter || wasTaunting ? 1.15 : 1.0;
  const bossMult =
    attacker.slot === 1
      ? state.bossDamageMult * (state.bossPhase2Triggered ? 1.06 : 1.0)
      : 1.0;
  const scaling = computeComboScaling(defender.receivedComboHits);
  const finalDamage = Math.max(
    12,
    Math.round(params.damage * angryMult * counterMult * bossMult * scaling)
  );

  defender.hp = Math.max(0, defender.hp - finalDamage);
  defender.hitFlashFrames = 6;
  defender.activeMove = null;
  defender.autoComboStep = 0;
  defender.autoComboWindowFrames = 0;

  // Update combo tracker
  attacker.comboCount += 1;
  attacker.comboDamage += finalDamage;
  attacker.comboDisplayTimer = 95;
  attacker.stats.damageDealt += finalDamage;
  if (attacker.comboCount > attacker.stats.maxCombo) {
    attacker.stats.maxCombo = attacker.comboCount;
  }
  defender.receivedComboHits += 1;

  // Gain Soul on hit (boosted in Hyper Flow modifier)
  const soulMult = state.matchModifier === 'hyper_flow' ? 1.75 : 1.0;
  attacker.soul = Math.min(MAX_SOUL, attacker.soul + Math.round(params.soulGain * soulMult));
  defender.soul = Math.min(MAX_SOUL, defender.soul + Math.round(params.soulGain * 0.35 * soulMult));

  const defenderWasGrounded = defender.grounded;
  // Breaking a mind-controlled target with a follow-up strike clears Mind Control cleanly (no infinite stun-lock)
  defender.mindControlFrames = 0;

  // Snare vs Standard Hitstun
  if (params.snareFrames && params.snareFrames > 0) {
    defender.state = 'snared';
    defender.stateFrame = 0;
    defender.snareFrames = params.snareFrames;
    defender.stunFrames = params.snareFrames;
    defender.vx = 0;
    defender.vy = 0;
    addCallout(state, defender.x, defender.y - defCfg.hurtboxHeight - 24, 'SNARED!', '#141417', 1.15);
    pushSound(state, 'snare', 1.0);
  } else {
    defender.state = 'hitstun';
    defender.stateFrame = 0;
    defender.stunFrames = params.hitstun + (wasCounter || wasTaunting ? 4 : 0);

    // Direction of knockback (Blue's pull reverses X)
    const dir = params.sourceX <= defender.x ? 1 : -1;
    const kbX = (params.pullTarget ? -Math.abs(params.knockbackX) : params.knockbackX) / defCfg.weight;
    const kbY = params.knockbackY / defCfg.weight;
    defender.vx = dir * kbX;
    defender.vy = kbY;
    if (kbY < -2.2) {
      defender.grounded = false;
      defender.onPlatform = false;
    }

    // Apply Angry Green's canon Mind Control (or Red's stolen Mind Control!)
    if (params.mindControlFrames && params.mindControlFrames > 0 && defender.receivedComboHits <= 2) {
      defender.mindControlFrames = params.mindControlFrames;
      const mcColor = attacker.id === 'red' ? '#DC2626' : '#16A34A';
      addCallout(state, defender.x, defender.y - defCfg.hurtboxHeight - 28, 'MIND CONTROLLED!', mcColor, 1.15);
      spawnParticle(state, defender.x, defender.y - defCfg.hurtboxHeight * 0.82, 0, 0, 26, mcColor, 18, 'ring', 0);
      pushSound(state, 'snare', 1.24, 0.9);
    }
  }

  defender.squashX = 0.78;
  defender.squashY = 1.24;
  defender.lastFrameAdvantage = params.moveRemainingFrames - defender.stunFrames;
  attacker.lastFrameAdvantage = defender.stunFrames - params.moveRemainingFrames;

  // Aerial Down-Slash POGO bounce!
  if (params.pogoBounce && !attacker.grounded) {
    attacker.vy = params.pogoBounce;
    attacker.doubleJumpAvailable = true;
    attacker.airDashAvailable = true;
    attacker.stats.pogos += 1;
    addCallout(state, attacker.x, attacker.y - atkCfg.hurtboxHeight - 16, 'POGO!', '#141417', 1.0);
    pushSound(state, 'pogo', 1.05);
  }

  if (wasTaunting) {
    addCallout(state, defender.x, defender.y - defCfg.hurtboxHeight - 26, 'PUNISH!', '#E11D48', 1.15);
    pushSound(state, 'counter_hit', 1.08, 0.9);
  } else if (wasCounter) {
    addCallout(state, defender.x, defender.y - defCfg.hurtboxHeight - 26, 'COUNTER!', '#DC2626', 1.1);
    pushSound(state, 'counter_hit', 1.0, 0.85);
  }

  // Tiered impact weight: Light (snappy), Heavy/Pogo/Launcher/Counter (1-2f impact + zoom/tilt), EX (3f stark invert + punch)
  const isExHit =
    attacker.activeMove?.move.category === 'ex' ||
    Boolean(params.snareFrames && params.snareFrames > 0);
  if (isExHit) {
    attacker.stats.exLanded += 1;
  }
  const isLauncherOrSlam = Math.abs(params.knockbackY) >= 8.5 || (params.hitHeight === 'high' && params.damage >= 80);
  const isHeavyHit =
    params.damage >= 70 ||
    Boolean(params.pogoBounce) ||
    isLauncherOrSlam ||
    wasCounter ||
    wasTaunting;

  const weight: ImpactWeight = isExHit ? 'ex' : isHeavyHit ? 'heavy' : 'light';
  const impactColor =
    atkCfg.id === 'black' ? '#E11D48' : atkCfg.id === 'white' ? '#0284C7' : atkCfg.bodyColor;

  // Hitstop + camera punch-in/tilt + tiered impact frames
  state.hitstopFrames = Math.max(state.hitstopFrames, params.hitstop);
  state.camera.trauma = Math.min(
    1,
    state.camera.trauma + (weight === 'ex' ? 0.56 : weight === 'heavy' ? 0.42 : 0.18)
  );

  const isSolidSpecialOrAerial =
    attacker.activeMove?.move.category === 'special' ||
    Boolean(attacker.activeMove?.move.aerial) ||
    Boolean(params.isProjectile);

  if (weight === 'ex') {
    triggerCameraPunch(state, params.impactX, params.impactY, 0.28, attacker.facing * 0.062, 16);
    triggerStageReaction(state, defender.x, Math.min(0, defender.y), 1.15, 'ex', attacker.facing);
  } else if (weight === 'heavy') {
    triggerCameraPunch(state, params.impactX, params.impactY, 0.18, attacker.facing * 0.044, 12);
    if (wasCounter || wasTaunting) {
      state.slowMoFrames = Math.max(state.slowMoFrames, 5);
    }
    if (isReactiveLightArena(state.arenaTheme) && params.damage >= 85) {
      state.lightFlickerFrames = Math.max(state.lightFlickerFrames, 14);
    }
  }
  triggerImpactFrame(
    state,
    params.impactX,
    params.impactY,
    attacker.facing,
    weight,
    impactColor,
    isSolidSpecialOrAerial
  );

  // Ground slam crack decal + stage rattle/debris when slamming or sweeping a grounded defender
  const slashStyle = attacker.activeMove?.move.slashStyle;
  if (
    defenderWasGrounded &&
    (slashStyle === 'slam' || slashStyle === 'overhead' || (weight === 'heavy' && (params.hitHeight === 'low' || params.damage >= 85)))
  ) {
    const isSlamStyle = slashStyle === 'slam' || slashStyle === 'overhead';
    addSurfaceDecal(state, 'ground_crack', defender.x, 0, 0, isSlamStyle ? 1.05 : 0.85);
    spawnDust(state, defender.x, 0, isSlamStyle ? 10 : 6);
    triggerStageReaction(state, defender.x, 0, isSlamStyle ? 1.05 : 0.72, 'floor');
  }

  spawnHitBurst(
    state,
    params.impactX,
    params.impactY,
    impactColor,
    weight === 'ex' ? 20 : weight === 'heavy' ? 15 : 8,
    attacker.facing
  );
  pushSound(state, params.damage >= 75 ? 'hit_heavy' : 'hit_light', 0.94 + (state.frameCount % 5) * 0.03);

  // Green automatic Angry Green Install when dropping below 35% HP!
  if (
    defender.id === 'green' &&
    defender.hp > 0 &&
    defender.hp <= defender.maxHp * 0.35 &&
    !defender.angryInstallUsed &&
    defender.angryInstallFrames <= 0
  ) {
    activateAngryGreen(state, defender);
  }

  // Boss Rush / Story Climax Phase 2 Enrage at <= 50% HP!
  if (
    defender.slot === 1 &&
    state.bossPhase2Enabled &&
    !state.bossPhase2Triggered &&
    defender.hp > 0 &&
    defender.hp <= defender.maxHp * 0.5
  ) {
    state.bossPhase2Triggered = true;
    defender.soul = Math.min(MAX_SOUL, defender.soul + 40);
    defender.reflex = Math.min(100, defender.reflex + 40);
    state.stageRattleFrames = Math.max(state.stageRattleFrames, 18);
    state.stageRattlePower = Math.max(state.stageRattlePower, 0.85);
    state.stageFlashFrames = Math.max(state.stageFlashFrames, 6);
    if (isReactiveLightArena(state.arenaTheme)) {
      state.lightFlickerFrames = Math.max(state.lightFlickerFrames, 22);
    }
    spawnParticle(state, defender.x, defender.y - defCfg.hurtboxHeight * 0.5, 0, 0, 44, '#EC1414', 20, 'ring', 0);
    spawnHitBurst(state, defender.x, defender.y - defCfg.hurtboxHeight * 0.5, '#F59E0B', 16, -defender.facing);
    addCallout(
      state,
      defender.x,
      defender.y - defCfg.hurtboxHeight - 34,
      'BOSS PHASE 2!',
      '#EC1414',
      1.35
    );
    pushSound(state, 'ex_activate', 0.92, 1.0);
    if (defender.id === 'green' && defender.angryInstallFrames <= 0) {
      activateAngryGreen(state, defender);
    }
  }

  // Check KO!
  if (defender.hp <= 0) {
    if (state.mode === 'training') {
      defender.hp = 1;
    } else {
      triggerKO(state, attacker, defender, params.impactX, params.impactY);
    }
  }

  return 'hit';
}

function triggerKO(
  state: MatchState,
  winner: FighterState,
  loser: FighterState,
  impactX: number,
  impactY: number
): void {
  loser.state = 'ko';
  loser.stateFrame = 0;
  loser.activeMove = null;
  loser.vx = (winner.x <= loser.x ? 1 : -1) * 13.4;
  loser.vy = -11.2;
  loser.grounded = false;

  state.roundsWon[winner.slot] += 1;
  const isMatchPointKO = state.roundsWon[winner.slot] >= state.roundsToWin;
  state.roundPhase = 'ko_freeze';
  state.phaseFrames = isMatchPointKO ? 96 : 86;
  state.hitstopFrames = isMatchPointKO ? 18 : 15;
  state.slowMoFrames = isMatchPointKO ? 68 : 58;
  state.camera.trauma = isMatchPointKO ? 1.0 : 0.92;
  state.camera.finishFocusX = impactX;
  state.camera.finishFocusY = impactY;
  triggerCameraPunch(
    state,
    impactX,
    impactY,
    isMatchPointKO ? 0.38 : 0.34,
    winner.facing * (isMatchPointKO ? 0.078 : 0.068),
    isMatchPointKO ? 34 : 28
  );
  triggerImpactFrame(state, impactX, impactY, winner.facing, 'ko', '#EF4444');
  state.bannerText = 'FINISH!';
  state.bannerSubtext = isMatchPointKO
    ? `${FIGHTERS[winner.id].name.toUpperCase()} WINS THE DUEL!`
    : `${FIGHTERS[winner.id].name.toUpperCase()} TAKES ROUND ${state.roundNumber}`;

  spawnHitBurst(state, impactX, impactY, '#EF4444', isMatchPointKO ? 36 : 30, winner.facing);
  addSurfaceDecal(state, 'ground_crack', loser.x, 0, 0, isMatchPointKO ? 1.35 : 1.1);
  triggerStageReaction(
    state,
    impactX,
    Math.min(0, impactY),
    isMatchPointKO ? 1.85 : 1.5,
    'ko',
    winner.facing
  );
  pushSound(state, 'ko_finish', isMatchPointKO ? 0.94 : 1.0, 1.0);
}

export function canTriggerInkBurst(f: FighterState): boolean {
  return (
    (f.state === 'hitstun' || f.state === 'snared' || f.mindControlFrames > 0) &&
    f.burstCooldownFrames <= 0 &&
    (f.burstReady || f.soul >= BURST_SOUL_COST)
  );
}

function triggerInkBurst(state: MatchState, f: FighterState, opp: FighterState): void {
  const cfg = FIGHTERS[f.id];
  const spentFreeCharge = f.burstReady;
  if (f.burstReady) {
    f.burstReady = false;
  } else if (!state.trainingInfiniteSoul) {
    f.soul = Math.max(0, f.soul - BURST_SOUL_COST);
  }

  f.burstCooldownFrames = 45;
  f.stunFrames = 0;
  f.snareFrames = 0;
  f.mindControlFrames = 0;
  f.receivedComboHits = 0;
  f.invulnFrames = 18;
  f.activeMove = null;
  f.autoComboStep = 0;
  f.autoComboWindowFrames = 0;
  f.state = f.grounded ? 'idle' : 'fall';
  f.stateFrame = 0;
  f.vx = 0;
  f.vy = f.grounded ? 0 : -4.2;
  f.squashX = 1.32;
  f.squashY = 0.78;
  f.stats.bursts += 1;

  const burstCenterY = f.y - cfg.hurtboxHeight * 0.52;
  const distToOpp = Math.hypot(opp.x - f.x, (opp.y - 54) - burstCenterY);
  if (distToOpp <= BURST_RADIUS && opp.state !== 'ko') {
    const dir = opp.x >= f.x ? 1 : -1;
    opp.activeMove = null;
    opp.autoComboStep = 0;
    opp.autoComboWindowFrames = 0;
    opp.state = 'hitstun';
    opp.stateFrame = 0;
    opp.stunFrames = 18;
    opp.hitFlashFrames = 6;
    opp.vx = dir * 15.5;
    opp.vy = -8.4;
    opp.grounded = false;
    opp.onPlatform = false;
    opp.comboCount = 0;
    opp.comboDamage = 0;
    opp.comboDisplayTimer = 0;
  }

  // Clear nearby incoming projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (p.ownerSlot !== f.slot && Math.hypot(p.x - f.x, p.y - burstCenterY) <= BURST_RADIUS + 40) {
      state.projectiles.splice(i, 1);
    }
  }

  const inkCol = cfg.id === 'white' ? '#0284C7' : cfg.bodyColor;
  state.hitstopFrames = Math.max(state.hitstopFrames, 9);
  state.camera.trauma = Math.min(1, state.camera.trauma + 0.65);
  triggerCameraPunch(state, f.x, burstCenterY, 0.24, -f.facing * 0.052, 14);
  triggerStageReaction(state, f.x, Math.min(0, f.y), 1.15, 'ex', f.facing);
  triggerImpactFrame(state, f.x, burstCenterY, f.facing, 'heavy', inkCol, true);

  spawnParticle(state, f.x, burstCenterY, 0, 0, 42, inkCol, 20, 'ring', 0);
  spawnParticle(state, f.x, burstCenterY, 0, 0, 24, '#FFFFFF', 16, 'ring', 0);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const spd = 6.5 + (i % 4) * 2.4;
    spawnParticle(
      state,
      f.x,
      burstCenterY,
      Math.cos(a) * spd,
      Math.sin(a) * spd - 1.2,
      5.5 + (i % 3) * 2,
      i % 3 === 0 ? '#141417' : i % 3 === 1 ? inkCol : '#FFFFFF',
      22 + (i % 8),
      'ink',
      0.16
    );
  }

  addCallout(
    state,
    f.x,
    f.y - cfg.hurtboxHeight - 28,
    spentFreeCharge ? 'INK BURST!' : 'SOUL BURST!',
    inkCol,
    1.32
  );
  pushSound(state, 'ink_burst', 1.0, 1.0);
}

export function spawnStageProp(
  state: MatchState,
  x?: number,
  y = -250,
  kind?: PropKind
): StagePropEntity {
  const pool = ARENA_PROP_POOLS[state.arenaTheme] ?? ARENA_PROP_POOLS.warm_room;
  const chosenKind = kind ?? pool[(state.nextPropId - 1) % pool.length];
  const spawnSlots = [-180, 0, 180, -90, 90];
  const spawnX =
    x !== undefined ? x : spawnSlots[(state.nextPropId - 1) % spawnSlots.length];
  const radius = chosenKind === 'wooden_chair' ? 25 : chosenKind === 'apple' ? 18 : 22;

  const prop: StagePropEntity = {
    id: state.nextPropId++,
    kind: chosenKind,
    state: 'grounded',
    ownerSlot: -1,
    x: Math.max(-state.arenaHalfWidth + 60, Math.min(state.arenaHalfWidth - 60, spawnX)),
    y,
    vx: 0,
    vy: 0,
    rotation: 0,
    rotSpeed: 0,
    radius,
    damage: chosenKind === 'wooden_chair' ? 74 : chosenKind === 'loose_brick' ? 70 : 64,
    parryCount: 0,
    life: 960,
    hitCooldown: 0,
  };
  state.stageProps.push(prop);
  return prop;
}

function getPropDebrisColors(kind: PropKind): string[] {
  switch (kind) {
    case 'wooden_chair':
    case 'chess_piece':
    case 'branch':
      return ['#7C4620', '#A86736', '#D6B07B'];
    case 'textbook':
      return ['#DC2626', '#FAF8F2', '#1D4ED8'];
    case 'loose_brick':
      return ['#B45334', '#8C3B24', '#D6D3C9'];
    case 'apple':
      return ['#EF4444', '#FEF08A', '#22C55E'];
  }
}

function shatterProp(state: MatchState, prop: StagePropEntity, dirBias = 0): void {
  const colors = getPropDebrisColors(prop.kind);
  spawnParticle(state, prop.x, prop.y, 0, 0, 18 + prop.parryCount * 6, colors[0], 14, 'ring', 0);
  for (let i = 0; i < 12; i++) {
    const spread = ((i / 11) - 0.5) * 10 + dirBias * 2.5;
    const up = -3.2 - (i % 5) * 1.1;
    spawnParticle(
      state,
      prop.x,
      prop.y,
      spread,
      up,
      4.5 + (i % 3) * 1.8,
      colors[i % colors.length],
      22 + (i % 10),
      'debris',
      0.34
    );
  }
  pushSound(state, 'prop_break', 0.94 + Math.min(0.3, prop.parryCount * 0.08), 0.9);
}

function tryPickupAndThrowProp(state: MatchState, f: FighterState, input: InputState): boolean {
  if (!f.grounded && input.down) return false; // Never hijack Air Down-Slash Pogo!
  if (f.autoComboStep > 0) return false; // Don't interrupt active auto-combo string!

  const cfg = FIGHTERS[f.id];
  const fCenterY = f.y - cfg.hurtboxHeight * 0.45;
  let bestIdx = -1;
  let bestDist = Infinity;

  for (let i = 0; i < state.stageProps.length; i++) {
    const prop = state.stageProps[i];
    if (prop.state !== 'grounded') continue;
    const dx = Math.abs(prop.x - f.x);
    const dy = Math.abs(prop.y - fCenterY);
    if (dx <= PROP_PICKUP_RANGE_X && dy <= PROP_PICKUP_RANGE_Y && dx < bestDist) {
      bestDist = dx;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return false;

  const prop = state.stageProps[bestIdx];
  if (input.left && !input.right) f.facing = -1;
  else if (input.right && !input.left) f.facing = 1;

  prop.state = 'thrown';
  prop.ownerSlot = f.slot;
  prop.x = f.x + f.facing * 38;
  prop.y = f.y - cfg.hurtboxHeight * 0.54;
  prop.vx = f.facing * 14.0;
  prop.vy = -2.2;
  prop.rotSpeed = f.facing * 0.34;
  prop.life = 150;
  prop.hitCooldown = 0;

  f.bufferedAction = null;
  f.stats.propsThrown += 1;
  f.squashX = 1.24;
  f.squashY = 0.84;

  // Snappy 10-frame non-hitbox throw pose so throwing feels responsive & cartoon-weighted!
  const throwMove: MoveDefinition = {
    id: 'light_neutral',
    name: 'Prop Chuck',
    category: 'light',
    startup: 2,
    active: 2,
    recovery: 6,
    damage: 0,
    chipDamage: 0,
    hitstun: 0,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: 0,
    hitstop: 0,
    hitHeight: 'mid',
    soulGain: 0,
    soulCost: 0,
    cancelInto: [],
    slashStyle: 'horizontal',
  };
  f.state = 'attack';
  f.stateFrame = 0;
  f.activeMove = {
    move: throwMove,
    frame: 0,
    hasHit: false,
    hitCount: 0,
    lastHitFrame: -10,
    wasBlocked: false,
    hasSpawnedProjectile: false,
    hasTeleported: false,
    armorBroken: false,
  };

  addCallout(state, f.x, f.y - cfg.hurtboxHeight - 20, 'THROW!', '#F59E0B', 1.0);
  pushSound(state, 'prop_throw', 1.04, 0.95);
  return true;
}

function updateStageProps(state: MatchState, inputs: [InputState, InputState]): void {
  // Periodically drop themed COLOURS props into the arena during fighting
  if (state.roundPhase === 'fighting') {
    const isFrenzy = state.matchModifier === 'prop_frenzy';
    const maxProps = isFrenzy ? 4 : 2;
    const respawnDelay = isFrenzy ? 180 : 420;
    if (state.stageProps.length < maxProps) {
      state.propSpawnTimer -= 1;
      if (state.propSpawnTimer <= 0) {
        spawnStageProp(state);
        state.propSpawnTimer = respawnDelay;
      }
    }
  }

  for (let i = state.stageProps.length - 1; i >= 0; i--) {
    const prop = state.stageProps[i];
    prop.life -= 1;
    if (prop.hitCooldown > 0) prop.hitCooldown -= 1;

    if (prop.life <= 0) {
      state.stageProps.splice(i, 1);
      continue;
    }

    if (prop.state === 'grounded') {
      const prevY = prop.y;
      prop.vy += 0.52;
      if (prop.vy > 13) prop.vy = 13;
      prop.x += prop.vx;
      prop.y += prop.vy;
      prop.vx *= 0.88;

      // Land on platform or arena floor
      let landed = false;
      if (prop.vy >= 0) {
        for (const plat of state.platforms) {
          const halfW = plat.w * 0.5;
          if (
            prop.x >= plat.x - halfW &&
            prop.x <= plat.x + halfW &&
            prevY <= plat.y - prop.radius + 6 &&
            prop.y >= plat.y - prop.radius
          ) {
            prop.y = plat.y - prop.radius;
            prop.vy = Math.abs(prop.vy) > 3.5 ? -prop.vy * 0.28 : 0;
            landed = true;
            break;
          }
        }
      }
      if (!landed && prop.y >= -prop.radius) {
        if (prop.vy > 4) {
          spawnDust(state, prop.x, 0, 4);
        }
        prop.y = -prop.radius;
        prop.vy = Math.abs(prop.vy) > 3.5 ? -prop.vy * 0.26 : 0;
      }
      continue;
    }

    // Thrown prop flight physics!
    prop.vy += 0.09;
    prop.x += prop.vx;
    prop.y += prop.vy;
    prop.rotation += prop.rotSpeed;

    // Arena walls or floor shatter
    if (Math.abs(prop.x) > state.arenaHalfWidth - 8 || prop.y >= -prop.radius * 0.5) {
      shatterProp(state, prop, -Math.sign(prop.vx));
      state.stageProps.splice(i, 1);
      continue;
    }

    if (prop.ownerSlot === -1 || prop.hitCooldown > 0) continue;

    const defSlot = (1 - prop.ownerSlot) as 0 | 1;
    const atk = state.fighters[prop.ownerSlot];
    const def = state.fighters[defSlot];
    if (def.state === 'ko') continue;

    const pRect: Rect = {
      x: prop.x - prop.radius,
      y: prop.y - prop.radius,
      w: prop.radius * 2,
      h: prop.radius * 2,
    };
    const hurtbox = getHurtbox(def);
    if (!rectsOverlap(pRect, hurtbox)) continue;

    // PARRY BACK TENNIS! Pressing Parry (U) right before impact reflects the prop faster & stronger!
    if (def.parryWindowFrames > 0 && def.state !== 'hitstun' && def.state !== 'snared') {
      prop.ownerSlot = def.slot;
      prop.parryCount += 1;
      const dirBack = def.x <= atk.x ? 1 : -1;
      const nextSpeed = Math.min(28, Math.max(16, Math.abs(prop.vx) * 1.28));
      prop.vx = dirBack * nextSpeed;
      prop.vy = -1.6;
      prop.rotSpeed = dirBack * (0.38 + prop.parryCount * 0.14);
      prop.damage = Math.round(prop.damage * 1.32);
      prop.life = 160;
      prop.hitCooldown = 5;

      def.parryWindowFrames = 0;
      def.parryCooldownFrames = 12;
      def.state = 'parry_success';
      def.stateFrame = 0;
      def.stunFrames = 0;
      def.invulnFrames = 12;
      def.soul = Math.min(MAX_SOUL, def.soul + 18);
      def.stats.parries += 1;

      state.hitstopFrames = Math.max(state.hitstopFrames, 8);
      state.camera.trauma = Math.min(1, state.camera.trauma + 0.42);
      triggerCameraPunch(state, prop.x, prop.y, 0.22, -dirBack * 0.048, 13);
      triggerImpactFrame(state, prop.x, prop.y, dirBack, 'heavy', '#F59E0B', true);
      spawnHitBurst(state, prop.x, prop.y, '#F59E0B', 16, dirBack);
      spawnParticle(state, prop.x, prop.y, 0, 0, 34, '#38BDF8', 16, 'ring', 0);
      addCallout(
        state,
        def.x,
        def.y - FIGHTERS[def.id].hurtboxHeight - 24,
        prop.parryCount > 1 ? `PARRY x${prop.parryCount + 1}!` : 'PARRY BACK!',
        '#F59E0B',
        1.28
      );
      pushSound(state, 'parry', 1.0 + Math.min(0.6, prop.parryCount * 0.14), 1.0);
      continue;
    }

    // Standard Prop Impact (Hit / Block / Armor) -> shatter prop!
    applyHitToDefender(state, atk, def, inputs[defSlot], {
      damage: prop.damage,
      chipDamage: Math.round(prop.damage * 0.18),
      hitstun: 24 + prop.parryCount * 3,
      blockstun: 14 + prop.parryCount * 2,
      knockbackX: 9.4 + prop.parryCount * 2.4,
      knockbackY: -5.6 - prop.parryCount * 1.1,
      hitstop: 6 + Math.min(5, prop.parryCount * 2),
      hitHeight: 'mid',
      soulGain: 10,
      sourceX: prop.x,
      impactX: prop.x,
      impactY: prop.y,
      moveRemainingFrames: 12,
      isProjectile: true,
    });
    shatterProp(state, prop, Math.sign(prop.vx));
    state.stageProps.splice(i, 1);
  }
}

function bufferFighterInputs(f: FighterState, input: InputState, decay: boolean): void {
  if (input.jumpPressed) f.jumpBufferFrames = JUMP_BUFFER_FRAMES;
  else if (decay && f.jumpBufferFrames > 0) f.jumpBufferFrames -= 1;

  // Fresh Block/Parry tap is also latched cleanly even on slow-mo subframes
  if (input.blockPressed && f.parryCooldownFrames <= 0) {
    f.parryWindowFrames = f.id === 'blue' || f.id === 'white' ? 10 : 7;
  }

  if (input.exPressed || (input.specialPressed && input.heavy)) {
    f.bufferedAction = { type: 'ex', frames: INPUT_BUFFER_FRAMES };
  } else if (input.specialPressed && !input.block) {
    f.bufferedAction = { type: 'special', frames: INPUT_BUFFER_FRAMES };
  } else if (input.heavyPressed) {
    f.bufferedAction = { type: 'heavy', frames: INPUT_BUFFER_FRAMES };
  } else if (input.lightPressed) {
    f.bufferedAction = { type: 'light', frames: INPUT_BUFFER_FRAMES };
  } else if (input.dashPressed) {
    f.bufferedAction = { type: 'dash', frames: Math.max(8, INPUT_BUFFER_FRAMES - 2) };
  } else if (decay && f.bufferedAction) {
    f.bufferedAction.frames -= 1;
    if (f.bufferedAction.frames <= 0) f.bufferedAction = null;
  }
}

function updateReflexSlowMo(state: MatchState, inputs: [InputState, InputState]): void {
  if (state.roundPhase !== 'fighting') {
    state.fighters[0].reflexActive = false;
    state.fighters[1].reflexActive = false;
    state.reflexSlowMoSlot = -1;
    return;
  }

  for (let i = 0; i < 2; i++) {
    const f = state.fighters[i];
    const input = inputs[i];
    const cfg = FIGHTERS[f.id];
    const canHold =
      input.reflex &&
      f.state !== 'ko' &&
      f.state !== 'snared' &&
      (f.reflexActive ? f.reflex > 0 : f.reflex >= REFLEX_MIN_ACTIVATE);

    if (canHold) {
      if (!f.reflexActive) {
        f.reflexActive = true;
        f.reflexCooldownFrames = 0;
        spawnParticle(state, f.x, f.y - cfg.hurtboxHeight * 0.55, 0, 0, 36, '#0EA5E9', 16, 'ring', 0);
        addCallout(state, f.x, f.y - cfg.hurtboxHeight - 24, 'COLOUR RUSH!', '#0EA5E9', 1.05);
        pushSound(state, 'reflex_start', 1.0, 0.85);
      }
      f.reflex = Math.max(0, f.reflex - REFLEX_DRAIN_PER_FRAME);
      if (f.reflex <= 0) {
        f.reflexActive = false;
        f.reflexCooldownFrames = 36;
      }
    } else {
      if (f.reflexActive) {
        f.reflexActive = false;
        f.reflexCooldownFrames = Math.max(f.reflexCooldownFrames, 20);
      }
      if (f.reflexCooldownFrames > 0) {
        f.reflexCooldownFrames -= 1;
      } else if (f.reflex < MAX_REFLEX) {
        const baseRate = state.mode === 'training' ? 1.2 : REFLEX_RECHARGE_PER_FRAME;
        const rate = state.matchModifier === 'hyper_flow' ? baseRate * 2.2 : baseRate;
        f.reflex = Math.min(MAX_REFLEX, f.reflex + rate);
      }
      if (state.matchModifier === 'hyper_flow' && f.soul < MAX_SOUL) {
        f.soul = Math.min(MAX_SOUL, f.soul + 0.08);
      }
    }
  }

  state.reflexSlowMoSlot = state.fighters[0].reflexActive
    ? 0
    : state.fighters[1].reflexActive
    ? 1
    : -1;
}

function updateFighterPreMove(
  state: MatchState,
  f: FighterState,
  opp: FighterState,
  input: InputState
): void {
  const cfg = FIGHTERS[f.id];
  const speedMult = f.id === 'green' && f.angryInstallFrames > 0 ? 1.22 : 1.0;

  f.stateFrame += 1;
  if (f.hitFlashFrames > 0) f.hitFlashFrames -= 1;
  if (f.invulnFrames > 0) f.invulnFrames -= 1;
  if (f.dashCooldown > 0) f.dashCooldown -= 1;
  if (f.tauntCooldown > 0) f.tauntCooldown -= 1;
  if (f.burstCooldownFrames > 0) f.burstCooldownFrames -= 1;
  if (f.dropThroughFrames > 0) f.dropThroughFrames -= 1;
  if (f.parryWindowFrames > 0) f.parryWindowFrames -= 1;
  if (f.parryCooldownFrames > 0) f.parryCooldownFrames -= 1;
  if (f.autoComboWindowFrames > 0) {
    f.autoComboWindowFrames -= 1;
    if (f.autoComboWindowFrames === 0 && f.state !== 'attack') {
      f.autoComboStep = 0;
    }
  }
  if (f.angryInstallFrames > 0) {
    f.angryInstallFrames -= 1;
    if (state.frameCount % 4 === 0) {
      spawnParticle(
        state,
        f.x + ((state.frameCount * 13) % 44 - 22),
        f.y - 20 - ((state.frameCount * 19) % 90),
        0,
        -2.4,
        4.5,
        state.frameCount % 8 === 0 ? '#EF4444' : '#12C71B',
        16,
        'rage',
        -0.02
      );
    }
  }

  // Smooth squash recovery
  f.squashX += (1 - f.squashX) * 0.24;
  f.squashY += (1 - f.squashY) * 0.24;

  // Trailing damage ghost HP bar
  if (f.displayHp > f.hp) {
    const drain = Math.max(1.8, (f.displayHp - f.hp) * 0.08);
    f.displayHp = Math.max(f.hp, f.displayHp - drain);
  } else {
    f.displayHp = f.hp;
  }

  // Combo counter fade timer
  if (f.comboDisplayTimer > 0) {
    f.comboDisplayTimer -= 1;
    if (f.comboDisplayTimer === 0 && opp.state !== 'hitstun' && opp.state !== 'snared') {
      f.comboCount = 0;
      f.comboDamage = 0;
    }
  }

  // Reset opponent's receivedComboHits when they recover from stun
  if (f.state !== 'hitstun' && f.state !== 'snared' && f.state !== 'knockdown' && f.state !== 'ko') {
    f.receivedComboHits = 0;
  }

  // Generous input buffer (12f attacks / 10f jumps)
  bufferFighterInputs(f, input, true);

  // Coyote time
  if (f.grounded) {
    f.coyoteFrames = 6;
    f.doubleJumpAvailable = true;
    f.airDashAvailable = true;
  } else if (f.coyoteFrames > 0) {
    f.coyoteFrames -= 1;
  }

  // During intro or KO freeze, drive pre-round entrance/ready beats & KO physics cleanly
  if (state.roundPhase !== 'fighting') {
    if (f.state === 'ko') {
      f.vx *= 0.96;
      f.vy += cfg.gravity * 0.7;
    } else if (state.roundPhase === 'intro') {
      const targetX = state.introDialogueActive
        ? f.slot === 0
          ? -175
          : 175
        : f.slot === 0
        ? -210
        : 210;
      f.facing = f.slot === 0 ? 1 : -1;
      const distToMark = targetX - f.x;
      if (Math.abs(distToMark) > 3) {
        // Snappy entrance slide/stride onto the intro or dueling mark!
        f.vx = distToMark * (state.introDialogueActive ? 0.22 : 0.16);
        f.state = 'walk';
        f.walkCycle += Math.abs(f.vx) * 0.1;
        if (state.frameCount % 6 === 0) {
          spawnDust(state, f.x, 0, 2, -f.facing * 1.4);
        }
      } else {
        f.x = targetX;
        f.vx = 0;
        f.state = 'idle';
        // Crisp ready-stance beat pop right before FIGHT!
        if (state.phaseFrames === 44) {
          f.squashX = 1.12;
          f.squashY = 0.9;
          spawnDust(state, f.x, 0, 4);
        } else if (state.phaseFrames === 25) {
          f.squashX = 0.92;
          f.squashY = 1.1;
        }
      }
    } else {
      f.vx *= 0.8;
      if (f.grounded) f.state = 'idle';
    }
    return;
  }

  // Emergency Ink Burst (U + L or dedicated Burst input while in hitstun or snared!)
  const wantsBurst =
    input.burstPressed ||
    (input.block && input.specialPressed) ||
    (input.blockPressed && input.special);
  if (wantsBurst && canTriggerInkBurst(f)) {
    triggerInkBurst(state, f, opp);
    return;
  }

  // Snared / Hitstun / Blockstun / Parry recovery / Taunt
  if (f.state === 'snared') {
    f.snareFrames -= 1;
    f.stunFrames = f.snareFrames;
    f.vx = 0;
    f.vy = 0;
    if (f.snareFrames <= 0) {
      f.state = f.grounded ? 'idle' : 'fall';
      f.stateFrame = 0;
    }
    return;
  }

  if (f.state === 'hitstun' || f.state === 'blockstun') {
    f.stunFrames -= 1;
    f.vx *= f.grounded ? 0.84 : 0.97;
    if (f.stunFrames <= 0) {
      f.state = f.grounded ? (input.block && f.mindControlFrames <= 0 ? 'block' : 'idle') : 'fall';
      f.stateFrame = 0;
    }
    return;
  }

  // Active Mind Control: overrides fighter controls so they walk helplessly toward the controller!
  if (f.mindControlFrames > 0) {
    f.mindControlFrames -= 1;
    f.bufferedAction = null;
    f.jumpBufferFrames = 0;
    const towardOpp = opp.x >= f.x ? 1 : -1;
    f.facing = towardOpp;
    if (f.grounded) {
      const dist = Math.abs(opp.x - f.x);
      if (dist > 64) {
        const pullSpeed = Math.min(3.1, cfg.walkSpeed * 0.45);
        f.vx += (towardOpp * pullSpeed - f.vx) * 0.35;
        f.walkCycle += Math.abs(f.vx) * 0.08;
        f.state = 'walk';
      } else {
        f.vx *= 0.65;
        f.state = 'idle';
      }
    } else {
      f.vx *= 0.95;
      f.state = f.vy < 0 ? 'jump' : 'fall';
    }
    if (state.frameCount % 12 === 0) {
      spawnParticle(
        state,
        f.x,
        f.y - cfg.hurtboxHeight * 0.84,
        0,
        -0.4,
        16,
        opp.id === 'red' ? '#DC2626' : '#16A34A',
        14,
        'ring',
        0
      );
    }
    return;
  }

  if (f.state === 'parry_success') {
    f.vx *= 0.82;
    if (f.stateFrame >= 6) {
      f.state = f.grounded ? 'idle' : 'fall';
      f.stateFrame = 0;
    }
    // Allow immediate attack/dash cancel out of parry success!
  }

  if (f.state === 'taunt') {
    f.vx *= 0.72;
    f.facing = opp.x >= f.x ? 1 : -1;
    if (f.stateFrame === 14) {
      f.soul = Math.min(MAX_SOUL, f.soul + TAUNT_SOUL_GAIN);
      f.stats.taunts += 1;
      f.squashX = 0.9;
      f.squashY = 1.14;
      const calloutCol = cfg.id === 'white' ? '#0284C7' : cfg.id === 'black' ? '#141417' : cfg.bodyColor;
      addCallout(state, f.x, f.y - cfg.hurtboxHeight - 24, TAUNT_CALLOUTS[f.id], calloutCol, 1.02);
      spawnParticle(state, f.x, f.y - cfg.hurtboxHeight * 0.58, 0, 0, 22, '#F59E0B', 14, 'ring', 0);
      pushSound(state, 'taunt', f.id === 'orange' ? 1.15 : f.id === 'green' ? 0.84 : 1.0, 0.9);
    }
    // Mindgame cancel window after frame 18 into defensive block, dash, or jump!
    if (f.stateFrame >= TAUNT_CANCEL_FRAME) {
      if (input.block) {
        f.state = 'block';
        f.stateFrame = 0;
        if (input.blockPressed && f.parryCooldownFrames <= 0) {
          f.parryWindowFrames = f.id === 'blue' || f.id === 'white' ? 10 : 7;
        }
        return;
      }
      if (f.bufferedAction?.type === 'dash' && f.dashCooldown <= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        // Fall through to dash handler below!
      } else if (f.jumpBufferFrames > 0 && f.coyoteFrames > 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        // Fall through to jump handler below!
      } else if (f.stateFrame >= TAUNT_DURATION) {
        f.state = 'idle';
        f.stateFrame = 0;
      } else {
        return;
      }
    } else {
      return;
    }
  }

  // Handle active Dash
  if (f.state === 'dash') {
    if (f.stateFrame % 2 === 0) {
      state.afterimages.push({
        fighterId: f.id,
        x: f.x,
        y: f.y,
        facing: f.facing,
        state: 'dash',
        color: cfg.bodyColor,
        hollowHead: cfg.hollowHead,
        heightScale: cfg.heightScale,
        age: 0,
        maxAge: 14,
      });
    }
    f.vx = f.dashDirX * cfg.dashSpeed * speedMult;
    f.vy = f.dashDirY * cfg.dashSpeed * 0.55;
    // Allow dash-cancel into attack (or Auto-Combo!) after frame 3!
    if (f.stateFrame >= 4 && f.bufferedAction && f.bufferedAction.type !== 'dash') {
      const cat = f.bufferedAction.type;
      const resolved = resolveMoveWithAutoCombo(f, input, cat);
      if (f.soul >= resolved.move.soulCost) {
        f.bufferedAction = null;
        startMove(state, f, resolved.move, input, resolved.nextAutoStep);
        return;
      }
    }
    if (f.stateFrame >= cfg.dashDuration) {
      f.vx *= 0.45;
      f.state = f.grounded ? 'idle' : 'fall';
      f.stateFrame = 0;
    }
    return;
  }

  // Handle active Attack
  if (f.state === 'attack' && f.activeMove) {
    const active = f.activeMove;
    const m = active.move;
    active.frame += 1;

    // Teleport behind opponent (Red's Side Special / EX Side)
    if (m.teleportBehind && !active.hasTeleported && active.frame === Math.max(2, m.startup - 2)) {
      active.hasTeleported = true;
      state.afterimages.push({
        fighterId: f.id,
        x: f.x,
        y: f.y,
        facing: f.facing,
        state: 'attack',
        color: cfg.bodyColor,
        hollowHead: cfg.hollowHead,
        heightScale: cfg.heightScale,
        age: 0,
        maxAge: 18,
      });
      const destX = Math.max(-state.arenaHalfWidth + 40, Math.min(state.arenaHalfWidth - 40, opp.x - opp.facing * 72));
      f.x = destX;
      f.y = Math.min(0, opp.y);
      f.facing = opp.x >= f.x ? 1 : -1;
      spawnHitBurst(state, f.x, f.y - 50, '#DC2626', 8, f.facing);
      pushSound(state, 'teleport', 1.1);
    }

    // Apply lunge impulse right as active frames start
    if (active.frame === m.startup + 1) {
      if (m.lungeX) f.vx = f.facing * m.lungeX * speedMult;
      if (m.lungeY) {
        f.vy = m.lungeY;
        f.grounded = false;
        f.onPlatform = false;
      }
      // Spawn sweeping slash arc visual!
      state.slashes.push({
        x: f.x + f.facing * (m.hitbox ? m.hitbox.offsetX * 0.65 : 42),
        y: f.y + (m.hitbox ? m.hitbox.offsetY : -cfg.hurtboxHeight * 0.55),
        facing: f.facing,
        style: m.slashStyle,
        color: m.slashColor ?? cfg.bodyColor,
        coreColor: m.category === 'ex' ? '#FEF08A' : '#FFFFFF',
        age: 0,
        maxAge: m.category === 'light' ? 9 : 13,
        scale: m.category === 'light' ? 0.92 : m.category === 'ex' ? 1.32 : 1.12,
      });
    }

    // Spawn projectile on first active frame
    if (m.projectile && !active.hasSpawnedProjectile && active.frame === m.startup + 1) {
      active.hasSpawnedProjectile = true;
      spawnProjectileForMove(state, f, opp, m);
    }

    // Check combo cancel from buffered action (supports 4-hit Light Auto-Combo + manual Heavy/Special/EX!)
    if (f.bufferedAction && f.bufferedAction.type !== 'dash') {
      const cat = f.bufferedAction.type;
      const resolved = resolveMoveWithAutoCombo(f, input, cat);
      if (canStartMove(f, cat, resolved.move)) {
        f.bufferedAction = null;
        startMove(state, f, resolved.move, input, resolved.nextAutoStep);
        return;
      }
    }

    // Jump-cancel on hit for launcher normals
    if (m.jumpCancelOnHit && active.hasHit && f.jumpBufferFrames > 0) {
      f.jumpBufferFrames = 0;
      f.activeMove = null;
      f.autoComboStep = 0;
      f.vy = cfg.jumpForce;
      f.grounded = false;
      f.onPlatform = false;
      f.state = 'jump';
      f.stateFrame = 0;
      f.squashX = 0.84;
      f.squashY = 1.2;
      pushSound(state, 'jump', 1.05);
      return;
    }

    // Friction while attacking on ground; air control while aerial attacking
    if (f.grounded) {
      f.vx *= 0.82;
    } else {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0 && !m.lungeX) {
        f.vx += moveDir * 0.42;
        const maxAir = cfg.airSpeed * speedMult;
        f.vx = Math.max(-maxAir, Math.min(maxAir, f.vx));
      }
    }

    // Landing cancels aerial normals cleanly
    if (m.aerial && f.grounded && active.frame > 2) {
      f.activeMove = null;
      f.autoComboStep = 0;
      f.state = 'idle';
      f.stateFrame = 0;
      spawnDust(state, f.x, 0, 4);
      return;
    }

    const total = m.startup + m.active + m.recovery;
    if (active.frame >= total) {
      f.activeMove = null;
      f.state = f.grounded ? 'idle' : 'fall';
      f.stateFrame = 0;
    }
    return;
  }

  // Handle Taunt initiation (grounded neutral mindgame + subtle +8 Soul!)
  if (input.tauntPressed && f.grounded && f.tauntCooldown <= 0) {
    f.state = 'taunt';
    f.stateFrame = 0;
    f.tauntCooldown = TAUNT_COOLDOWN;
    f.vx *= 0.3;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.squashX = 0.92;
    f.squashY = 1.12;
    return;
  }

  // Handle Block & Perfect Parry initiation
  if (input.block && f.grounded) {
    f.state = 'block';
    f.vx *= 0.72;
    // Face opponent while blocking
    f.facing = opp.x >= f.x ? 1 : -1;
    if (input.down) {
      f.squashX = 1.08;
      f.squashY = 0.84;
    }
    return;
  }

  // Check buffered Dash
  if (f.bufferedAction?.type === 'dash' && f.dashCooldown <= 0 && (f.grounded || f.airDashAvailable)) {
    f.bufferedAction = null;
    const dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0) || f.facing;
    f.facing = dirX >= 0 ? 1 : -1;
    f.dashDirX = dirX;
    f.dashDirY = 0;
    f.state = 'dash';
    f.stateFrame = 0;
    f.dashCooldown = 18;
    if (!f.grounded) f.airDashAvailable = false;
    f.squashX = 1.32;
    f.squashY = 0.74;
    spawnDust(state, f.x, f.y, 6, -dirX * 2.5);
    pushSound(state, 'dash', 1.0);
    return;
  }

  // Check buffered Attacks (EX -> Special -> Heavy -> Light / Prop Throw / Auto-Combo!)
  if (f.bufferedAction && f.bufferedAction.type !== 'dash') {
    const cat = f.bufferedAction.type;

    // Pressing Light near a grounded stage prop picks it up and chucks it!
    if (cat === 'light' && tryPickupAndThrowProp(state, f, input)) {
      return;
    }

    const resolved = resolveMoveWithAutoCombo(f, input, cat);
    if (canStartMove(f, cat, resolved.move)) {
      f.bufferedAction = null;
      startMove(state, f, resolved.move, input, resolved.nextAutoStep);
      return;
    }
    // If tried EX without 50 soul, gracefully fallback to normal Special if >= 25 soul
    if (cat === 'ex') {
      const fallbackId = selectMoveId(f, input, 'special');
      const fallbackMove = cfg.moves[fallbackId];
      if (canStartMove(f, 'special', fallbackMove)) {
        f.bufferedAction = null;
        startMove(state, f, fallbackMove, input, 0);
        return;
      }
    }
  }

  // Platform drop-through (Down + Jump on platform)
  if (f.grounded && f.onPlatform && input.down && f.jumpBufferFrames > 0) {
    f.jumpBufferFrames = 0;
    f.dropThroughFrames = 14;
    f.grounded = false;
    f.onPlatform = false;
    f.vy = 2.5;
    f.state = 'fall';
    f.stateFrame = 0;
    return;
  }

  // Jump (Ground / Coyote / Double-Jump)
  if (f.jumpBufferFrames > 0) {
    if (f.coyoteFrames > 0) {
      f.jumpBufferFrames = 0;
      f.coyoteFrames = 0;
      f.vy = cfg.jumpForce;
      f.grounded = false;
      f.onPlatform = false;
      f.state = 'jump';
      f.stateFrame = 0;
      f.squashX = 0.82;
      f.squashY = 1.22;
      spawnDust(state, f.x, f.y, 6);
      pushSound(state, 'jump', 1.0);
    } else if (f.doubleJumpAvailable) {
      f.jumpBufferFrames = 0;
      f.doubleJumpAvailable = false;
      f.vy = cfg.doubleJumpForce;
      f.state = 'jump';
      f.stateFrame = 0;
      f.squashX = 0.84;
      f.squashY = 1.2;
      spawnParticle(state, f.x, f.y - 6, 0, 0, 22, '#FFFFFF', 12, 'ring', 0);
      pushSound(state, 'jump', 1.22);
    }
  }

  // Variable jump height cut when jump button is released early while ascending!
  if (!f.grounded && !input.jump && f.vy < -5.2) {
    f.vy *= 0.56;
  }

  // Horizontal movement — Hollow Knight crisp acceleration & deceleration!
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f.grounded) {
    if (input.down && moveDir === 0) {
      f.vx *= 0.65;
      f.state = 'crouch';
    } else if (moveDir !== 0) {
      const targetVx = moveDir * cfg.walkSpeed * speedMult * (input.down ? 0.55 : 1);
      f.vx += (targetVx - f.vx) * 0.55; // Snappy 2-frame accel!
      f.facing = moveDir > 0 ? 1 : -1;
      f.walkCycle += Math.abs(f.vx) * 0.095;
      f.state = input.down ? 'crouch' : 'walk';
    } else {
      f.vx *= 0.52; // Instant stop feel!
      if (Math.abs(f.vx) < 0.15) f.vx = 0;
      f.state = 'idle';
      // Auto-face opponent in neutral idle
      f.facing = opp.x >= f.x ? 1 : -1;
    }
  } else {
    const maxAir = cfg.airSpeed * speedMult;
    if (moveDir !== 0) {
      const targetVx = moveDir * maxAir;
      f.vx += (targetVx - f.vx) * 0.28;
      f.facing = moveDir > 0 ? 1 : -1;
    } else {
      f.vx *= 0.94;
    }
    f.state = f.vy < 0 ? 'jump' : 'fall';
  }
}

function integratePhysics(state: MatchState, f: FighterState, input: InputState): void {
  const cfg = FIGHTERS[f.id];
  const prevY = f.y;

  if (f.state !== 'dash' && f.state !== 'snared') {
    // Fast-fall when holding down in mid-air while descending!
    const fastFallMult = !f.grounded && input.down && f.vy > 0 && f.state !== 'hitstun' && f.state !== 'ko' ? 1.72 : 1.0;
    const gravMod = state.matchModifier === 'low_gravity' ? 0.58 : 1.0;
    f.vy += cfg.gravity * fastFallMult * gravMod;
    const maxFall = (fastFallMult > 1 ? 19.5 : 15.0) * (state.matchModifier === 'low_gravity' ? 0.78 : 1.0);
    if (f.vy > maxFall) f.vy = maxFall;
  }

  f.x += f.vx;
  f.y += f.vy;

  // Arena walls
  const margin = cfg.hurtboxWidth * 0.5 + 14;
  if (f.x < -state.arenaHalfWidth + margin) {
    f.x = -state.arenaHalfWidth + margin;
    if ((f.state === 'hitstun' || f.state === 'ko') && Math.abs(f.vx) > 6) {
      // Crisp wall bounce with crack decal, dust plume, stage rattle, and Dutch tilt!
      f.vx = -f.vx * 0.45;
      addSurfaceDecal(state, 'wall_crack', -state.arenaHalfWidth, Math.min(-24, f.y - 46), -1, 1.1);
      spawnDust(state, f.x, f.y - 45, 11, 3.2);
      spawnHitBurst(state, -state.arenaHalfWidth + 6, f.y - 48, '#141417', 10, 1);
      state.camera.trauma = Math.min(1, state.camera.trauma + 0.36);
      triggerCameraPunch(state, f.x, f.y - 48, 0.14, -0.052, 10);
      triggerStageReaction(state, -state.arenaHalfWidth + 10, Math.min(-20, f.y - 44), 1.1, 'wall', 1);
      pushSound(state, 'hit_heavy', 0.82, 0.72);
    } else {
      f.vx = 0;
    }
  } else if (f.x > state.arenaHalfWidth - margin) {
    f.x = state.arenaHalfWidth - margin;
    if ((f.state === 'hitstun' || f.state === 'ko') && Math.abs(f.vx) > 6) {
      f.vx = -f.vx * 0.45;
      addSurfaceDecal(state, 'wall_crack', state.arenaHalfWidth, Math.min(-24, f.y - 46), 1, 1.1);
      spawnDust(state, f.x, f.y - 45, 11, -3.2);
      spawnHitBurst(state, state.arenaHalfWidth - 6, f.y - 48, '#141417', 10, -1);
      state.camera.trauma = Math.min(1, state.camera.trauma + 0.36);
      triggerCameraPunch(state, f.x, f.y - 48, 0.14, 0.052, 10);
      triggerStageReaction(state, state.arenaHalfWidth - 10, Math.min(-20, f.y - 44), 1.1, 'wall', -1);
      pushSound(state, 'hit_heavy', 0.82, 0.72);
    } else {
      f.vx = 0;
    }
  }

  // One-way platforms
  let landedOnPlatform = false;
  if (f.vy >= 0 && f.dropThroughFrames <= 0 && f.state !== 'ko') {
    for (const plat of state.platforms) {
      const halfW = plat.w / 2;
      if (f.x >= plat.x - halfW - 10 && f.x <= plat.x + halfW + 10) {
        if (prevY <= plat.y + 4 && f.y >= plat.y) {
          f.y = plat.y;
          if (!f.grounded && f.vy > 4) {
            f.squashX = 1.22;
            f.squashY = 0.78;
            spawnDust(state, f.x, f.y, 5);
            pushSound(state, 'land', 1.05, 0.55);
          }
          f.vy = 0;
          f.grounded = true;
          f.onPlatform = true;
          landedOnPlatform = true;
          break;
        }
      }
    }
  }

  // Main Arena Floor (y = 0)
  if (!landedOnPlatform) {
    if (f.y >= 0) {
      const wasAir = !f.grounded;
      const impactVy = f.vy;
      f.y = 0;
      f.vy = 0;
      f.grounded = true;
      f.onPlatform = false;
      if (wasAir && impactVy > 4.5) {
        f.squashX = 1.24;
        f.squashY = 0.76;
        const heavyFloorSlam = (f.state === 'hitstun' || f.state === 'ko') && impactVy > 7.5;
        spawnDust(state, f.x, 0, heavyFloorSlam ? 13 : 7);
        if (heavyFloorSlam) {
          addSurfaceDecal(state, 'ground_crack', f.x, 0, 0, 1.0);
          state.camera.trauma = Math.min(1, state.camera.trauma + 0.3);
          state.camera.tilt += (f.vx >= 0 ? 1 : -1) * 0.036;
          triggerStageReaction(state, f.x, 0, 1.05, 'floor');
          pushSound(state, 'hit_heavy', 0.74, 0.72);
        } else {
          pushSound(state, 'land', 0.95, 0.6);
        }
      }
    } else {
      f.grounded = false;
      f.onPlatform = false;
    }
  }
}

function resolvePushboxes(state: MatchState): void {
  const f1 = state.fighters[0];
  const f2 = state.fighters[1];
  if (f1.state === 'dash' || f2.state === 'dash' || f1.state === 'ko' || f2.state === 'ko') return;
  const h1 = getHurtbox(f1);
  const h2 = getHurtbox(f2);
  if (!rectsOverlap(h1, h2)) return;

  const minDist = (h1.w + h2.w) * 0.44;
  const dx = f2.x - f1.x;
  const absDx = Math.abs(dx);
  if (absDx < minDist) {
    const push = (minDist - absDx) * 0.5;
    const dir = dx === 0 ? (f1.slot === 0 ? 1 : -1) : Math.sign(dx);
    f1.x -= dir * push;
    f2.x += dir * push;
  }
}

function resolveMeleeHits(state: MatchState, inputs: [InputState, InputState]): void {
  for (let i = 0; i < 2; i++) {
    const atk = state.fighters[i];
    const def = state.fighters[1 - i];
    const active = atk.activeMove;
    if (!active || !active.move.hitbox) continue;

    const m = active.move;
    const isMultiHit = Boolean(m.multiHitInterval);
    if (active.hasHit && !isMultiHit) continue;
    if (isMultiHit && active.frame - active.lastHitFrame < (m.multiHitInterval ?? 99)) continue;

    const hitbox = getActiveHitbox(atk);
    if (!hitbox) continue;

    // Also allow Aerial Down-Slash Pogo off enemy projectiles!
    if (m.pogoBounce && !atk.grounded && !active.hasHit) {
      for (const proj of state.projectiles) {
        if (proj.ownerSlot === atk.slot) continue;
        const pRect: Rect = {
          x: proj.x - proj.radius,
          y: proj.y - proj.radius,
          w: proj.radius * 2,
          h: proj.radius * 2,
        };
        if (rectsOverlap(hitbox, pRect)) {
          active.hasHit = true;
          active.lastHitFrame = active.frame;
          atk.vy = m.pogoBounce;
          atk.doubleJumpAvailable = true;
          atk.airDashAvailable = true;
          atk.stats.pogos += 1;
          proj.life = 0;
          spawnHitBurst(state, proj.x, proj.y, '#FFFFFF', 10, atk.facing);
          addCallout(state, atk.x, atk.y - 118, 'POGO!', '#141417', 1.0);
          pushSound(state, 'pogo', 1.15);
          state.hitstopFrames = Math.max(state.hitstopFrames, 4);
          break;
        }
      }
      if (active.hasHit) continue;
    }

    const hurtbox = getHurtbox(def);
    if (!rectsOverlap(hitbox, hurtbox)) continue;

    const impactX = (Math.max(hitbox.x, hurtbox.x) + Math.min(hitbox.x + hitbox.w, hurtbox.x + hurtbox.w)) * 0.5;
    const impactY = (Math.max(hitbox.y, hurtbox.y) + Math.min(hitbox.y + hitbox.h, hurtbox.y + hurtbox.h)) * 0.5;
    const remaining = m.startup + m.active + m.recovery - active.frame;

    const outcome = applyHitToDefender(state, atk, def, inputs[1 - i], {
      damage: m.damage,
      chipDamage: m.chipDamage,
      hitstun: m.hitstun,
      blockstun: m.blockstun,
      knockbackX: m.knockbackX,
      knockbackY: m.knockbackY,
      hitstop: m.hitstop,
      hitHeight: m.hitHeight,
      soulGain: m.soulGain,
      snareFrames: m.snareFrames,
      mindControlFrames: m.mindControlFrames,
      pullTarget: m.pullTarget,
      pogoBounce: m.pogoBounce,
      sourceX: atk.x,
      impactX,
      impactY,
      moveRemainingFrames: remaining,
    });

    active.lastHitFrame = active.frame;
    active.hitCount += 1;
    if (outcome === 'blocked' || outcome === 'parried') {
      active.wasBlocked = true;
      if (!isMultiHit) active.hasHit = true;
    } else {
      active.hasHit = true;
    }
  }
}

function updateProjectiles(state: MatchState, inputs: [InputState, InputState]): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 1;
    if (p.hitCooldown > 0) p.hitCooldown -= 1;

    if (p.life <= 0 || Math.abs(p.x) > state.arenaHalfWidth + 120) {
      state.projectiles.splice(i, 1);
      continue;
    }

    // Check collision against opponent
    const defSlot = (1 - p.ownerSlot) as 0 | 1;
    const atk = state.fighters[p.ownerSlot];
    const def = state.fighters[defSlot];

    if (p.hitCooldown <= 0 && def.state !== 'ko') {
      const pRect: Rect = {
        x: p.x - p.radius,
        y: p.y - p.radius,
        w: p.radius * 2,
        h: p.radius * 2,
      };
      const hurtbox = getHurtbox(def);
      if (rectsOverlap(pRect, hurtbox)) {
        const outcome = applyHitToDefender(state, atk, def, inputs[defSlot], {
          damage: p.damage,
          chipDamage: Math.round(p.damage * 0.16),
          hitstun: p.hitstun,
          blockstun: p.blockstun,
          knockbackX: p.knockbackX,
          knockbackY: p.knockbackY,
          hitstop: p.hitstop,
          hitHeight: p.hitHeight,
          soulGain: 6,
          snareFrames: p.snareFrames,
          mindControlFrames: p.mindControlFrames,
          sourceX: p.x,
          impactX: p.x,
          impactY: p.y,
          moveRemainingFrames: 10,
          isProjectile: true,
        });

        p.hitsRemaining -= 1;
        p.hitCooldown = 8;
        if (outcome === 'parried' || p.hitsRemaining <= 0) {
          state.projectiles.splice(i, 1);
        }
      }
    }
  }
}

function updateEffectsAndCamera(state: MatchState): void {
  // Update pooled particles in-place (zero GC)
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.age += 1;
    if (p.age >= p.maxAge) {
      p.active = false;
      continue;
    }
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    if (p.kind === 'dust') {
      p.vx *= 0.92;
      p.size += 0.25;
    } else if (p.kind === 'ring') {
      p.size += 3.4;
    }
  }

  for (let i = state.slashes.length - 1; i >= 0; i--) {
    state.slashes[i].age += 1;
    if (state.slashes[i].age >= state.slashes[i].maxAge) {
      state.slashes.splice(i, 1);
    }
  }

  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    state.afterimages[i].age += 1;
    if (state.afterimages[i].age >= state.afterimages[i].maxAge) {
      state.afterimages.splice(i, 1);
    }
  }

  for (let i = state.callouts.length - 1; i >= 0; i--) {
    state.callouts[i].age += 1;
    state.callouts[i].y -= 0.75;
    if (state.callouts[i].age >= state.callouts[i].maxAge) {
      state.callouts.splice(i, 1);
    }
  }

  if (state.impactFlashFrames > 0) state.impactFlashFrames -= 1;
  if (state.superFlashFrames > 0) state.superFlashFrames -= 1;
  if (state.stageRattleFrames > 0) {
    state.stageRattleFrames -= 1;
    state.stageRattlePower *= 0.91;
    if (state.stageRattleFrames === 0) state.stageRattlePower = 0;
  }
  if (state.lightFlickerFrames > 0) state.lightFlickerFrames -= 1;
  if (state.stageFlashFrames > 0) state.stageFlashFrames -= 1;

  for (let i = state.impactBursts.length - 1; i >= 0; i--) {
    state.impactBursts[i].age += 1;
    if (state.impactBursts[i].age >= state.impactBursts[i].maxAge) {
      state.impactBursts.splice(i, 1);
    }
  }

  for (let i = state.decals.length - 1; i >= 0; i--) {
    state.decals[i].age += 1;
    if (state.decals[i].age >= state.decals[i].maxAge) {
      state.decals.splice(i, 1);
    }
  }

  // Reactive Fighting Camera: Knockback Lead, Hit-Zoom Punch-In, Dutch Angle Spring, and KO Finish Zoom!
  const cam = state.camera;
  const f1 = state.fighters[0];
  const f2 = state.fighters[1];

  // Spring back Dutch tilt cleanly to 0 rad
  cam.tiltVel += -cam.tilt * 0.28;
  cam.tiltVel *= 0.68;
  cam.tilt += cam.tiltVel;
  if (Math.abs(cam.tilt) < 0.0008 && Math.abs(cam.tiltVel) < 0.0008) {
    cam.tilt = 0;
    cam.tiltVel = 0;
  }

  // Decay punch-in zoom frames
  if (cam.punchFrames > 0) {
    cam.punchFrames -= 1;
  } else {
    cam.punchZoom *= 0.78;
    if (cam.punchZoom < 0.004) cam.punchZoom = 0;
  }

  // Knockback trajectory lead when a fighter is launched hard across the stage
  let targetLead = 0;
  for (const f of state.fighters) {
    if ((f.state === 'hitstun' || f.state === 'ko') && Math.abs(f.vx) > 5.5) {
      targetLead += f.vx * 13;
    }
  }
  targetLead = Math.max(-135, Math.min(135, targetLead));
  cam.leadX += (targetLead - cam.leadX) * 0.14;

  if (state.roundPhase === 'ko_freeze') {
    const loser = f1.state === 'ko' ? f1 : f2.state === 'ko' ? f2 : null;
    const trackX = loser ? cam.finishFocusX * 0.48 + loser.x * 0.52 : cam.finishFocusX;
    const trackY = loser ? Math.min(-68, cam.finishFocusY * 0.55 + (loser.y - 54) * 0.45) : cam.finishFocusY;
    const koZoom = state.roundsWon[0] >= state.roundsToWin || state.roundsWon[1] >= state.roundsToWin ? 1.46 : 1.41;
    cam.x += (Math.max(-290, Math.min(290, trackX)) - cam.x) * 0.19;
    cam.y += (trackY - cam.y) * 0.17;
    cam.zoom += (koZoom - cam.zoom) * 0.16;
  } else if (state.roundPhase === 'intro') {
    // Cinematic pre-round framing: intimate 1.08x matchup face-off during dialogue intro, then crisp duel framing!
    const introGoalZoom = state.introDialogueActive
      ? state.introElapsedFrames < 14
        ? 0.96
        : 1.09
      : state.phaseFrames > 44
      ? 0.95
      : state.phaseFrames > 24
      ? 1.06
      : 1.02;
    const introGoalY = state.introDialogueActive ? -98 : -94;
    cam.x += (0 - cam.x) * 0.14;
    cam.y += (introGoalY - cam.y) * 0.14;
    cam.zoom += (introGoalZoom - cam.zoom) * 0.11;
  } else if (state.superFlashFrames > 0) {
    const caster = state.fighters[state.superFlashSlot];
    cam.x += (Math.max(-250, Math.min(250, caster.x)) - cam.x) * 0.28;
    cam.y += ((caster.y - 72) - cam.y) * 0.26;
    cam.zoom += (1.28 - cam.zoom) * 0.26;
  } else {
    const midX = (f1.x + f2.x) * 0.5 + cam.leadX;
    const midY = Math.min(-95, (f1.y + f2.y) * 0.45 - 88);
    const dist = Math.hypot(f2.x - f1.x, f2.y - f1.y);
    const baseZoom = Math.max(0.84, Math.min(1.12, 1.16 - dist / 1450));
    const clampedBaseX = Math.max(-240, Math.min(240, midX));

    // Blend smoothly toward punch-in impact focal point when active!
    const punchBlend = cam.punchFrames > 0 ? Math.min(0.45, cam.punchZoom * 1.5) : 0;
    const goalX = clampedBaseX * (1 - punchBlend) + Math.max(-270, Math.min(270, cam.punchX)) * punchBlend;
    const goalY = midY * (1 - punchBlend) + Math.min(-75, cam.punchY) * punchBlend;
    const goalZoom = Math.min(1.34, baseZoom + cam.punchZoom);

    cam.x += (goalX - cam.x) * (punchBlend > 0 ? 0.22 : 0.12);
    cam.y += (goalY - cam.y) * (punchBlend > 0 ? 0.2 : 0.1);
    cam.zoom += (goalZoom - cam.zoom) * (punchBlend > 0 ? 0.24 : 0.09);
  }

  if (cam.trauma > 0) {
    cam.trauma = Math.max(0, cam.trauma - 0.055);
    const shake = cam.trauma * cam.trauma * 20;
    const angle = state.frameCount * 2.7;
    cam.shakeX = Math.cos(angle) * shake;
    cam.shakeY = Math.sin(angle * 1.4) * shake;
  } else {
    cam.shakeX = 0;
    cam.shakeY = 0;
  }
}

export function stepSimulation(
  state: MatchState,
  p1Input: InputState,
  p2Input: InputState
): void {
  state.frameCount += 1;
  updateEffectsAndCamera(state);

  // Training mode conveniences
  if (state.mode === 'training') {
    if (state.trainingInfiniteSoul) {
      state.fighters[0].soul = MAX_SOUL;
      state.fighters[1].soul = MAX_SOUL;
    }
    if (state.trainingAutoHeal) {
      for (const f of state.fighters) {
        if (f.state !== 'hitstun' && f.state !== 'snared' && f.state !== 'blockstun' && f.stateFrame > 70 && f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + 14);
        }
      }
    }
  }

  const inputs: [InputState, InputState] = [p1Input, p2Input];

  // Allow instant Emergency Ink Burst even during hitstop or slow-mo subframes!
  if (state.roundPhase === 'fighting') {
    for (let i = 0; i < 2; i++) {
      const inp = inputs[i];
      const f = state.fighters[i];
      const opp = state.fighters[1 - i];
      const wantsBurst =
        inp.burstPressed ||
        (inp.block && inp.specialPressed) ||
        (inp.blockPressed && inp.special);
      if (wantsBurst && canTriggerInkBurst(f)) {
        triggerInkBurst(state, f, opp);
      }
    }
  }

  // Hitstop freeze frames (world pauses while shake/flashes still tick & inputs buffer cleanly!)
  if (state.hitstopFrames > 0) {
    bufferFighterInputs(state.fighters[0], inputs[0], false);
    bufferFighterInputs(state.fighters[1], inputs[1], false);
    state.hitstopFrames -= 1;
    return;
  }

  // Colour-Rush Slow-Mo Reflex (O): drains gauge at real 60Hz and slows simulation to ~35%
  updateReflexSlowMo(state, inputs);

  // Dramatic FINISH slow-motion (steps simulation every 4 frames)
  if (state.slowMoFrames > 0) {
    state.slowMoFrames -= 1;
    state.slowMoAccum += 1;
    if (state.slowMoAccum % 4 !== 0) {
      return;
    }
  } else if (state.reflexSlowMoSlot !== -1) {
    // Capture fresh inputs even on skipped slow-mo frames so dashes/parries/counters feel ultra-crisp!
    bufferFighterInputs(state.fighters[0], inputs[0], false);
    bufferFighterInputs(state.fighters[1], inputs[1], false);
    state.reflexSlowMoAccum += REFLEX_SLOW_MO_RATE;
    if (state.reflexSlowMoAccum < 1) {
      return;
    }
    state.reflexSlowMoAccum -= 1;
  } else {
    state.reflexSlowMoAccum = 0;
  }

  // Round phase transitions (Round 1 Matchup Pre-Fight Intro -> ROUND 1 READY... -> FIGHT!)
  if (state.roundPhase === 'intro') {
    if (state.introDialogueActive) {
      state.introElapsedFrames += 1;
      const intro = getMatchupIntro(state.fighters[0].id, state.fighters[1].id);

      // Pair-specific ambient FX beats during the 2.2s matchup showcase!
      if (state.introElapsedFrames === 22 || state.introElapsedFrames === 72) {
        if (intro.fx === 'clash_glint') {
          spawnParticle(state, 0, -68, 0, 0, 26, '#FFFFFF', 14, 'ring', 0);
          spawnHitBurst(state, 0, -68, '#38BDF8', 8, 1);
          pushSound(state, 'parry', 1.26, 0.55);
        } else if (intro.fx === 'crimson_copy') {
          const redSlot = state.fighters[0].id === 'red' ? 0 : 1;
          const rf = state.fighters[redSlot];
          spawnParticle(state, rf.x, -56, 0, 0, 24, '#FF0000', 16, 'ring', 0);
          spawnHitBurst(state, rf.x, -56, '#FF0000', 6, rf.facing);
        } else if (intro.fx === 'rage_sparks') {
          const greenSlot = state.fighters[0].id === 'green' ? 0 : 1;
          const gf = state.fighters[greenSlot];
          for (let k = 0; k < 6; k++) {
            spawnParticle(state, gf.x + (k - 2.5) * 12, -88, (k - 2.5) * 0.7, -2.2, 4.5, '#EF4444', 18, 'rage', -0.02);
          }
        } else if (intro.fx === 'tk_aura') {
          const blueSlot = state.fighters[0].id === 'blue' ? 0 : 1;
          const bf = state.fighters[blueSlot];
          spawnParticle(state, bf.x, -62, 0, 0, 28, '#38BDF8', 18, 'ring', 0);
        } else if (intro.fx === 'bounce_dust') {
          const orangeSlot = state.fighters[0].id === 'orange' ? 0 : 1;
          spawnDust(state, state.fighters[orangeSlot].x, 0, 5);
        } else if (intro.fx === 'mirror_spark') {
          spawnParticle(state, 0, -76, 0, 0, 22, '#F59E0B', 14, 'ring', 0);
        }
      }

      // Allow skipping the Pre-Fight Intro cleanly after a 12-frame grace window via any button!
      const anySkipPress =
        state.introElapsedFrames >= 12 &&
        (p1Input.jumpPressed ||
          p1Input.lightPressed ||
          p1Input.heavyPressed ||
          p1Input.specialPressed ||
          p1Input.exPressed ||
          p1Input.dashPressed ||
          p2Input.jumpPressed ||
          p2Input.lightPressed ||
          p2Input.heavyPressed ||
          p2Input.specialPressed ||
          p2Input.exPressed ||
          p2Input.dashPressed);
      if (anySkipPress && state.phaseFrames > ROUND_READY_FRAMES + 1) {
        state.phaseFrames = ROUND_READY_FRAMES + 1;
      }
    }

    state.phaseFrames -= 1;
    if (state.phaseFrames === ROUND_READY_FRAMES) {
      state.introDialogueActive = false;
      state.bannerText = `ROUND ${state.roundNumber}`;
      state.bannerSubtext = 'READY...';
      pushSound(state, 'round_start', 1.0, 0.8);
    }
    if (state.phaseFrames === 24) {
      state.bannerText = 'FIGHT!';
      state.bannerSubtext = '';
      pushSound(state, 'round_start', 1.24, 0.9);
    }
    if (state.phaseFrames <= 0) {
      state.roundPhase = 'fighting';
      state.introDialogueActive = false;
      state.bannerText = '';
      state.bannerSubtext = '';
    }
  } else if (state.roundPhase === 'fighting') {
    if (state.mode !== 'training') {
      state.roundTimerFrames -= 1;
      if (state.roundTimerFrames <= 0) {
        // Time over: higher HP% wins
        const pct0 = state.fighters[0].hp / state.fighters[0].maxHp;
        const pct1 = state.fighters[1].hp / state.fighters[1].maxHp;
        const winSlot: 0 | 1 = pct0 >= pct1 ? 0 : 1;
        state.roundsWon[winSlot] += 1;
        state.roundPhase = 'round_over';
        state.phaseFrames = 95;
        state.bannerText = 'TIME OVER';
        state.bannerSubtext = `${FIGHTERS[state.fighters[winSlot].id].name.toUpperCase()} WINS ROUND`;
      }
    }
  } else if (state.roundPhase === 'ko_freeze') {
    state.phaseFrames -= 1;
    if (state.phaseFrames <= 0) {
      if (state.roundsWon[0] >= state.roundsToWin || state.roundsWon[1] >= state.roundsToWin) {
        state.roundPhase = 'match_over';
        state.winnerSlot = state.roundsWon[0] >= state.roundsToWin ? 0 : 1;
        state.bannerText = `${FIGHTERS[state.fighters[state.winnerSlot].id].name.toUpperCase()} WINS!`;
        state.bannerSubtext = 'MATCH COMPLETE';
      } else {
        state.roundPhase = 'round_over';
        state.phaseFrames = 55;
      }
    }
  } else if (state.roundPhase === 'round_over') {
    state.phaseFrames -= 1;
    if (state.phaseFrames <= 0) {
      if (state.roundsWon[0] >= state.roundsToWin || state.roundsWon[1] >= state.roundsToWin) {
        state.roundPhase = 'match_over';
        state.winnerSlot = state.roundsWon[0] >= state.roundsToWin ? 0 : 1;
      } else {
        resetRound(state, true);
      }
    }
  }

  updateFighterPreMove(state, state.fighters[0], state.fighters[1], inputs[0]);
  updateFighterPreMove(state, state.fighters[1], state.fighters[0], inputs[1]);

  integratePhysics(state, state.fighters[0], inputs[0]);
  integratePhysics(state, state.fighters[1], inputs[1]);
  resolvePushboxes(state);

  if (state.roundPhase === 'fighting') {
    if (state.tagTeamEnabled) {
      updateTagTeamSystems(state, inputs);
    }
    resolveMeleeHits(state, inputs);
    updateProjectiles(state, inputs);
    updateStageProps(state, inputs);
  }
}

export function canCallAssist(state: MatchState, slot: 0 | 1): boolean {
  if (!state.tagTeamEnabled || state.roundPhase !== 'fighting') return false;
  const partner = state.tagPartners[slot];
  if (!partner || partner.assistCooldown > 0) return false;
  if (state.activeAssists.some((a) => a.slot === slot)) return false;
  const lead = state.fighters[slot];
  if (
    lead.state === 'ko' ||
    lead.state === 'hitstun' ||
    lead.state === 'snared' ||
    lead.state === 'knockdown'
  ) {
    return false;
  }
  return true;
}

export function triggerAssistCall(state: MatchState, slot: 0 | 1): boolean {
  if (!canCallAssist(state, slot)) return false;
  const partner = state.tagPartners[slot];
  if (!partner) return false;
  const lead = state.fighters[slot];
  const opp = state.fighters[1 - slot];
  const spec = ASSIST_MOVES[partner.partnerId];
  const synergy = getTeamSynergy(lead.id, partner.partnerId);
  const partnerCfg = FIGHTERS[partner.partnerId];

  const cooldown = computeEffectiveAssistCooldown(lead.id, partner.partnerId);
  partner.assistMaxCooldown = cooldown;
  partner.assistCooldown = cooldown;
  partner.assistsCalled += 1;

  const facing: 1 | -1 = opp.x >= lead.x ? 1 : -1;
  const spawnX = Math.max(
    -state.arenaHalfWidth + 32,
    Math.min(state.arenaHalfWidth - 32, lead.x - facing * 74)
  );

  const entity: ActiveAssistEntity = {
    slot,
    fighterId: partner.partnerId,
    phase: 'entering',
    frame: 0,
    x: spawnX,
    y: 0,
    vx: facing * spec.dashSpeed,
    facing,
    hasHit: false,
    hasTriggeredEffect: false,
  };
  state.activeAssists.push(entity);

  const inkCol = partnerCfg.id === 'white' ? '#0284C7' : partnerCfg.bodyColor;
  state.afterimages.push({
    fighterId: partner.partnerId,
    x: spawnX,
    y: 0,
    facing,
    state: 'dash',
    color: inkCol,
    hollowHead: partnerCfg.hollowHead,
    heightScale: partnerCfg.heightScale,
    age: 0,
    maxAge: 14,
  });
  spawnParticle(state, spawnX, -42, 0, 0, 22, inkCol, 14, 'ring', 0);
  addCallout(
    state,
    spawnX,
    -partnerCfg.hurtboxHeight - 24,
    synergy.assistCallout,
    inkCol,
    1.12
  );
  pushSound(state, 'dash', 1.12, 0.85);
  return true;
}

export function canTriggerTagSwap(state: MatchState, slot: 0 | 1): boolean {
  if (!state.tagTeamEnabled || state.roundPhase !== 'fighting') return false;
  const partner = state.tagPartners[slot];
  if (!partner || partner.tagCooldown > 0) return false;
  if (state.activeAssists.some((a) => a.slot === slot)) return false;
  const lead = state.fighters[slot];
  if (
    lead.state === 'ko' ||
    lead.state === 'hitstun' ||
    lead.state === 'snared' ||
    lead.state === 'knockdown'
  ) {
    return false;
  }
  return true;
}

export function triggerTagSwap(state: MatchState, slot: 0 | 1): boolean {
  if (!canTriggerTagSwap(state, slot)) return false;
  const partner = state.tagPartners[slot];
  if (!partner) return false;
  const lead = state.fighters[slot];
  const oldLeadId = lead.id;
  const newLeadId = partner.partnerId;
  const oldCfg = FIGHTERS[oldLeadId];
  const newCfg = FIGHTERS[newLeadId];
  const synergy = getTeamSynergy(newLeadId, oldLeadId);

  // Ghost afterimage of outgoing lead
  state.afterimages.push({
    fighterId: oldLeadId,
    x: lead.x,
    y: lead.y,
    facing: lead.facing,
    state: 'dash',
    color: oldCfg.id === 'white' ? '#0284C7' : oldCfg.bodyColor,
    hollowHead: oldCfg.hollowHead,
    heightScale: oldCfg.heightScale,
    age: 0,
    maxAge: 18,
  });

  // Swap lead <-> partner cleanly on shared team vitality pool
  lead.id = newLeadId;
  partner.partnerId = oldLeadId;
  partner.synergyTitle = synergy.title;
  partner.synergyBonusLabel = synergy.bonusLabel;
  partner.assistMaxCooldown = computeEffectiveAssistCooldown(newLeadId, oldLeadId);
  partner.tagMaxCooldown = computeEffectiveTagCooldown(newLeadId, oldLeadId);
  partner.tagCooldown = partner.tagMaxCooldown;
  partner.tagSwaps += 1;

  // Brief invulnerability + crisp tag-in hop recovery
  lead.activeMove = null;
  lead.bufferedAction = null;
  lead.autoComboStep = 0;
  lead.autoComboWindowFrames = 0;
  lead.angryInstallFrames = 0;
  lead.invulnFrames = Math.max(
    lead.invulnFrames,
    TAG_SWAP_BASE_INVULN_FRAMES + synergy.tagInvulnBonus
  );
  lead.state = 'jump';
  lead.stateFrame = Math.max(0, TAG_SWAP_RECOVERY_FRAMES - 4);
  lead.grounded = false;
  lead.onPlatform = false;
  lead.vx = lead.facing * 4.4;
  lead.vy = -5.6;
  lead.squashX = 1.26;
  lead.squashY = 0.78;
  lead.doubleJumpAvailable = true;
  lead.airDashAvailable = true;

  const newCol = newCfg.id === 'white' ? '#0284C7' : newCfg.bodyColor;
  spawnParticle(state, lead.x, lead.y - 52, 0, 0, 32, newCol, 16, 'ring', 0);
  addCallout(
    state,
    lead.x,
    lead.y - newCfg.hurtboxHeight - 26,
    `${newCfg.name.toUpperCase()} TAG IN!`,
    newCol,
    1.16
  );
  pushSound(state, 'teleport', 1.08, 0.92);
  return true;
}

function updateTagTeamSystems(state: MatchState, inputs: [InputState, InputState]): void {
  const cdTick = state.mode === 'training' && state.trainingInfiniteSoul ? 2 : 1;

  for (let i = 0; i < 2; i++) {
    const slot = i as 0 | 1;
    const partner = state.tagPartners[slot];
    if (!partner) continue;
    if (partner.assistCooldown > 0) {
      partner.assistCooldown = Math.max(0, partner.assistCooldown - cdTick);
    }
    if (partner.tagCooldown > 0) {
      partner.tagCooldown = Math.max(0, partner.tagCooldown - cdTick);
    }

    const inp = inputs[slot];
    if (inp.tagSwapPressed) {
      triggerTagSwap(state, slot);
    } else if (inp.assistPressed) {
      triggerAssistCall(state, slot);
    }
  }

  for (let idx = state.activeAssists.length - 1; idx >= 0; idx--) {
    const assist = state.activeAssists[idx];
    const spec = ASSIST_MOVES[assist.fighterId];
    const lead = state.fighters[assist.slot];
    const opp = state.fighters[1 - assist.slot];
    const oppInput = inputs[1 - assist.slot];
    const partnerCfg = FIGHTERS[assist.fighterId];
    const synergy = getTeamSynergy(lead.id, assist.fighterId);

    assist.frame += 1;

    if (assist.phase === 'entering') {
      assist.x = Math.max(
        -state.arenaHalfWidth + 28,
        Math.min(state.arenaHalfWidth - 28, assist.x + assist.vx)
      );
      if (assist.frame % 3 === 0) {
        state.afterimages.push({
          fighterId: assist.fighterId,
          x: assist.x,
          y: assist.y,
          facing: assist.facing,
          state: 'dash',
          color: partnerCfg.id === 'white' ? '#0284C7' : partnerCfg.bodyColor,
          hollowHead: partnerCfg.hollowHead,
          heightScale: partnerCfg.heightScale,
          age: 0,
          maxAge: 10,
        });
      }
      if (assist.frame >= spec.enterFrames) {
        assist.phase = 'active';
        assist.frame = 0;
        assist.vx = assist.facing * (spec.dashSpeed * 0.25);
      }
    } else if (assist.phase === 'active') {
      assist.x = Math.max(
        -state.arenaHalfWidth + 28,
        Math.min(state.arenaHalfWidth - 28, assist.x + assist.vx)
      );

      if (!assist.hasTriggeredEffect) {
        assist.hasTriggeredEffect = true;
        state.slashes.push({
          x: assist.x + assist.facing * (spec.hitboxOffsetX * 0.72),
          y: assist.y + spec.hitboxOffsetY,
          facing: assist.facing,
          style: spec.slashStyle,
          color: spec.slashColor,
          coreColor: '#FFFFFF',
          age: 0,
          maxAge: 12,
          scale: 1.05,
        });
        pushSound(state, 'whoosh_heavy', 1.06, 0.85);

        // Green's protective Shield Pulse: brief invuln for lead + clears nearby enemy shots
        if (spec.grantsLeadShield) {
          lead.invulnFrames = Math.max(lead.invulnFrames, 16);
          lead.soul = Math.min(MAX_SOUL, lead.soul + 10);
          spawnParticle(state, lead.x, lead.y - 54, 0, 0, 42, '#22C55E', 18, 'ring', 0);
          for (let pIdx = state.projectiles.length - 1; pIdx >= 0; pIdx--) {
            const p = state.projectiles[pIdx];
            if (p.ownerSlot !== assist.slot && Math.hypot(p.x - lead.x, p.y - (lead.y - 52)) <= 220) {
              state.projectiles.splice(pIdx, 1);
            }
          }
          pushSound(state, 'focus_heal', 1.1, 0.75);
        }

        // Blue's Telekinetic Nudge & White's Sonic Baton Push fire crisp assist waves
        if (spec.spawnsProjectile) {
          const isBlue = assist.fighterId === 'blue';
          const dmg = Math.round(spec.damage * synergy.assistDamageMult);
          state.projectiles.push({
            id: state.nextProjectileId++,
            ownerSlot: assist.slot,
            ownerId: assist.fighterId,
            kind: isBlue ? 'tk_wave' : 'sonic_wave',
            x: assist.x + assist.facing * 42,
            y: assist.y - 54,
            vx: assist.facing * (isBlue ? 10.6 : 13.4),
            vy: 0,
            radius: isBlue ? 24 : 26,
            life: isBlue ? 42 : 36,
            maxLife: isBlue ? 42 : 36,
            damage: dmg,
            hitstun: spec.hitstun + synergy.assistHitstunBonus,
            blockstun: spec.blockstun,
            knockbackX: spec.knockbackX,
            knockbackY: spec.knockbackY,
            hitstop: spec.hitstop,
            hitHeight: spec.hitHeight,
            color: spec.slashColor,
            accentColor: '#FFFFFF',
            snareFrames: 0,
            mindControlFrames: 0,
            pullStrength: 0,
            hitsRemaining: 1,
            hitCooldown: 0,
          });
          pushSound(state, 'projectile', isBlue ? 1.12 : 1.24, 0.85);
        }
      }

      if (!assist.hasHit && !spec.spawnsProjectile && opp.state !== 'ko') {
        const assistBox: Rect = {
          x: assist.x + assist.facing * spec.hitboxOffsetX - spec.hitboxW * 0.5,
          y: assist.y + spec.hitboxOffsetY - spec.hitboxH * 0.5,
          w: spec.hitboxW,
          h: spec.hitboxH,
        };
        const oppBox = getHurtbox(opp);
        if (rectsOverlap(assistBox, oppBox)) {
          assist.hasHit = true;
          const impactX =
            (Math.max(assistBox.x, oppBox.x) +
              Math.min(assistBox.x + assistBox.w, oppBox.x + oppBox.w)) *
            0.5;
          const impactY =
            (Math.max(assistBox.y, oppBox.y) +
              Math.min(assistBox.y + assistBox.h, oppBox.y + oppBox.h)) *
            0.5;
          const scaledDmg = Math.round(spec.damage * synergy.assistDamageMult);
          const result = applyHitToDefender(state, lead, opp, oppInput, {
            damage: scaledDmg,
            chipDamage: spec.chipDamage,
            hitstun: spec.hitstun + synergy.assistHitstunBonus,
            blockstun: spec.blockstun,
            knockbackX: spec.knockbackX,
            knockbackY: spec.knockbackY,
            hitstop: spec.hitstop,
            hitHeight: spec.hitHeight,
            soulGain: spec.soulGain + synergy.assistSoulBonus,
            sourceX: assist.x,
            impactX,
            impactY,
            moveRemainingFrames: Math.max(0, spec.activeFrames - assist.frame),
            isProjectile: true, // Prevent parry stagger from knocking back the main lead
          });
          if (result === 'hit' && synergy.assistSoulBonus > 0) {
            lead.soul = Math.min(MAX_SOUL, lead.soul + synergy.assistSoulBonus);
          }
        }
      }

      if (assist.frame >= spec.activeFrames) {
        assist.phase = 'exiting';
        assist.frame = 0;
      }
    } else {
      // Exiting cleanly backward off-stage
      assist.x -= assist.facing * 14.5;
      if (assist.frame % 4 === 0) {
        state.afterimages.push({
          fighterId: assist.fighterId,
          x: assist.x,
          y: assist.y,
          facing: assist.facing,
          state: 'dash',
          color: partnerCfg.id === 'white' ? '#0284C7' : partnerCfg.bodyColor,
          hollowHead: partnerCfg.hollowHead,
          heightScale: partnerCfg.heightScale,
          age: 0,
          maxAge: 8,
        });
      }
      if (assist.frame >= spec.exitFrames) {
        state.activeAssists.splice(idx, 1);
      }
    }
  }
}

export function getMovePhaseLabel(f: FighterState): { name: string; phase: string; frame: number; total: number } {
  if (!f.activeMove) {
    return { name: f.state.toUpperCase(), phase: 'IDLE', frame: f.stateFrame, total: 0 };
  }
  const m = f.activeMove.move;
  const fr = f.activeMove.frame;
  const total = m.startup + m.active + m.recovery;
  let phase = 'RECOVERY';
  if (fr <= m.startup) phase = 'STARTUP';
  else if (fr <= m.startup + m.active) phase = 'ACTIVE';
  return { name: m.name, phase, frame: fr, total };
}

export function buildHudSnapshot(state: MatchState): HudSnapshot {
  const mapFighter = (f: FighterState, opp: FighterState) => {
    const info = getMovePhaseLabel(f);
    const activeHits = opp.receivedComboHits > 0 ? opp.receivedComboHits : Math.max(0, f.comboCount - 1);
    return {
      id: f.id,
      name: FIGHTERS[f.id].name,
      hp: Math.round(f.hp),
      displayHp: Math.round(f.displayHp),
      maxHp: f.maxHp,
      soul: Math.round(f.soul),
      reflex: Math.round(f.reflex),
      reflexActive: f.reflexActive,
      burstReady: f.burstReady,
      canSoulBurst: f.soul >= BURST_SOUL_COST,
      comboCount: f.comboCount,
      comboDamage: Math.round(f.comboDamage),
      comboScalingPct: Math.round(computeComboScaling(activeHits) * 100),
      comboVisible: f.comboCount >= 2 && f.comboDisplayTimer > 0,
      angryActive: f.angryInstallFrames > 0,
      angryRatio: f.angryInstallFrames / 480,
      snared: f.state === 'snared',
      mindControlled: f.mindControlFrames > 0,
      state: f.state,
      moveName: info.name,
      movePhase: info.phase,
      moveFrame: info.frame,
      moveTotal: info.total,
      advantage: f.lastFrameAdvantage,
      stats: { ...f.stats },
    };
  };

  const mapPartner = (slot: 0 | 1) => {
    const p = state.tagPartners[slot];
    if (!state.tagTeamEnabled || !p) return null;
    const spec = ASSIST_MOVES[p.partnerId];
    const ratio =
      p.assistMaxCooldown > 0
        ? Math.max(0, Math.min(1, 1 - p.assistCooldown / p.assistMaxCooldown))
        : 1;
    return {
      id: p.partnerId,
      name: FIGHTERS[p.partnerId].name,
      assistName: spec.name,
      assistShortTag: spec.shortTag,
      assistCooldownRatio: Math.round(ratio * 100) / 100,
      assistReady: p.assistCooldown <= 0,
      assistCooldownSec: Math.ceil((p.assistCooldown / 60) * 10) / 10,
      tagReady: p.tagCooldown <= 0,
      tagCooldownSec: Math.ceil((p.tagCooldown / 60) * 10) / 10,
      activeOnStage: state.activeAssists.some((a) => a.slot === slot),
      synergyTitle: p.synergyTitle,
      synergyBonusLabel: p.synergyBonusLabel,
    };
  };

  return {
    mode: state.mode,
    aiDifficulty: state.aiDifficulty,
    stageType: state.stageType,
    arenaTheme: state.arenaTheme,
    arenaTimeOfDay: state.arenaTimeOfDay,
    arenaWeather: state.arenaWeather,
    impactFrameFrequency: state.impactFrameFrequency,
    matchModifier: state.matchModifier,
    roundNumber: state.roundNumber,
    roundsWon: [state.roundsWon[0], state.roundsWon[1]],
    roundsToWin: state.roundsToWin,
    timerSeconds: Math.ceil(state.roundTimerFrames / 60),
    roundPhase: state.roundPhase,
    introDialogueActive: state.introDialogueActive,
    storyEpisodeLabel: state.storyEpisodeLabel,
    storyTitle: state.storyTitle,
    bannerText: state.bannerText,
    bannerSubtext: state.bannerSubtext,
    winnerSlot: state.winnerSlot,
    showHitboxes: state.showHitboxes,
    trainingInfiniteSoul: state.trainingInfiniteSoul,
    trainingAutoHeal: state.trainingAutoHeal,
    reflexSlowMoSlot: state.reflexSlowMoSlot,
    bossTitle: state.bossTitle,
    bossPhase2Triggered: state.bossPhase2Triggered,
    tagTeamEnabled: state.tagTeamEnabled,
    partners: [mapPartner(0), mapPartner(1)],
    fighters: [
      mapFighter(state.fighters[0], state.fighters[1]),
      mapFighter(state.fighters[1], state.fighters[0]),
    ],
  };
}
