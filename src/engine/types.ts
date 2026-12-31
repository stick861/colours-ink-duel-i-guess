export type FighterId = 'black' | 'blue' | 'green' | 'red' | 'orange' | 'white';

export type GameMode = 'vs_ai' | 'local_2p' | 'arcade' | 'story' | 'boss_rush' | 'training';
export type AiDifficulty = 'dummy' | 'easy' | 'aggressive';
export type StageType = 'flat' | 'platforms';
export type ArenaTheme =
  | 'warm_room'
  | 'school_hallway'
  | 'brick_yard'
  | 'bright_sky'
  | 'sandy_desert'
  | 'turquoises_lab'
  | 'the_arcade'
  | 'town_centre'
  | 'neighbourhood_street'
  | 'detention_classroom'
  | 'town_hall'
  | 'shopping_centre'
  | 'school_grounds'
  | 'forest_glade'
  | 'downtown_rooftops';
export type ArenaTimeOfDay = 'morning' | 'day' | 'dusk' | 'night';
export type ArenaWeather = 'clear' | 'overcast' | 'rain' | 'storm' | 'fog' | 'sandstorm';
export type ArenaTimePreference = 'auto' | ArenaTimeOfDay;
export type ArenaWeatherPreference = 'auto' | ArenaWeather;
export type WeatherAudioBed = 'none' | 'rain' | 'storm' | 'wind';
export type ImpactFrameFrequency = 'off' | 'rare' | 'crazy' | 'often' | 'always';
export type MatchModifier =
  | 'standard'
  | 'prop_frenzy'
  | 'hyper_flow'
  | 'low_gravity'
  | 'sudden_death';
export type AppScreen =
  | 'title'
  | 'select'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'exploration'
  | 'exploration_paused';

export type MoveCategory = 'light' | 'heavy' | 'special' | 'ex';
export type HitHeight = 'high' | 'mid' | 'low';

export type MoveId =
  | 'light_neutral'
  | 'light_up'
  | 'light_down'
  | 'air_light_neutral'
  | 'air_light_up'
  | 'air_light_down'
  | 'heavy_neutral'
  | 'heavy_up'
  | 'heavy_down'
  | 'air_heavy_neutral'
  | 'air_heavy_down'
  | 'special_neutral'
  | 'special_side'
  | 'special_up'
  | 'ex_neutral'
  | 'ex_side'
  | 'ex_up';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HitboxSpec {
  offsetX: number; // Forward from center (multiplied by facing)
  offsetY: number; // Upward/downward from feet (negative is up)
  w: number;
  h: number;
}

export interface ProjectileSpec {
  kind: 'jail_orb' | 'tk_wave' | 'mind_pulse' | 'shockwave' | 'sonic_wave' | 'blade_wave' | 'spark_burst' | 'stolen';
  speedX: number;
  speedY: number;
  radius: number;
  life: number;
  damage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitHeight: HitHeight;
  snareFrames?: number;
  mindControlFrames?: number;
  pullStrength?: number;
  multiHit?: number;
  color?: string;
}

export interface MoveDefinition {
  id: MoveId;
  name: string;
  category: MoveCategory;
  aerial?: boolean;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitHeight: HitHeight;
  soulGain: number;
  soulCost: number;
  hitbox?: HitboxSpec;
  pogoBounce?: number; // Upward velocity on aerial down-hit
  lungeX?: number; // Velocity applied at start of active frames
  lungeY?: number;
  armor?: boolean; // Absorbs 1 hit during startup/active
  invulnStartup?: boolean; // Anti-air invulnerability on startup
  snareFrames?: number;
  mindControlFrames?: number;
  pullTarget?: boolean;
  teleportBehind?: boolean;
  multiHitInterval?: number; // For multi-hit EX moves
  cancelInto: MoveCategory[];
  jumpCancelOnHit?: boolean;
  projectile?: ProjectileSpec;
  slashStyle: 'horizontal' | 'upward' | 'downward' | 'overhead' | 'thrust' | 'wave' | 'slam' | 'claw' | 'uppercut' | 'spin';
  slashColor?: string;
  triggersInstall?: boolean;
}

export interface FighterArchetype {
  id: FighterId;
  name: string;
  title: string;
  archetype: string;
  summary: string;
  bodyColor: string;
  accentColor: string;
  secondaryColor: string;
  eyeColor: string;
  hollowHead: boolean;
  heightScale: number; // Relative to baseline 112px
  hurtboxWidth: number;
  hurtboxHeight: number;
  maxHp: number;
  walkSpeed: number;
  airSpeed: number;
  jumpForce: number;
  doubleJumpForce: number;
  dashSpeed: number;
  dashDuration: number;
  gravity: number;
  weight: number; // Knockback resistance multiplier
  signatureProjectile?: ProjectileSpec;
  moves: Record<MoveId, MoveDefinition>;
  moveHighlights: { label: string; input: string; detail: string }[];
}

export type ActionState =
  | 'idle'
  | 'walk'
  | 'crouch'
  | 'jump'
  | 'fall'
  | 'dash'
  | 'attack'
  | 'block'
  | 'parry_success'
  | 'taunt'
  | 'focus'
  | 'hitstun'
  | 'blockstun'
  | 'snared'
  | 'knockdown'
  | 'ko';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  light: boolean;
  lightPressed: boolean;
  heavy: boolean;
  heavyPressed: boolean;
  special: boolean;
  specialPressed: boolean;
  dash: boolean;
  dashPressed: boolean;
  block: boolean;
  blockPressed: boolean;
  reflex: boolean;
  exPressed: boolean;
  burstPressed: boolean;
  tauntPressed: boolean;
  assistPressed?: boolean;
  tagSwapPressed?: boolean;
}

export interface ActiveMoveState {
  move: MoveDefinition;
  frame: number; // 1-based current frame within move
  hasHit: boolean;
  hitCount: number;
  lastHitFrame: number;
  wasBlocked: boolean;
  hasSpawnedProjectile: boolean;
  hasTeleported: boolean;
  armorBroken: boolean;
}

export interface FighterState {
  slot: 0 | 1;
  id: FighterId;
  x: number;
  y: number; // Ground is 0, negative is up
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  onPlatform: boolean;
  hp: number;
  displayHp: number; // Trailing ghost damage bar
  maxHp: number;
  soul: number; // 0..100
  state: ActionState;
  stateFrame: number;
  coyoteFrames: number;
  jumpBufferFrames: number;
  doubleJumpAvailable: boolean;
  airDashAvailable: boolean;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  dropThroughFrames: number;
  parryWindowFrames: number; // Tight parry window on fresh block press
  parryCooldownFrames: number;
  stunFrames: number;
  snareFrames: number;
  mindControlFrames: number;
  reflex: number; // 0..100 Colour-Rush Slow-Mo Flow gauge
  reflexActive: boolean;
  reflexCooldownFrames: number;
  burstReady: boolean; // Free once-per-round Emergency Ink Burst charge
  burstCooldownFrames: number;
  autoComboStep: number; // 0..4 forgiving Light auto-combo chain step
  autoComboWindowFrames: number; // Generous chain window between taps
  tauntCooldown: number;
  hitFlashFrames: number;
  invulnFrames: number;
  angryInstallFrames: number; // Green's Angry Green install timer (>0 = active)
  angryInstallUsed: boolean;
  activeMove: ActiveMoveState | null;
  bufferedAction: { type: 'light' | 'heavy' | 'special' | 'ex' | 'dash'; frames: number } | null;
  comboCount: number; // Current combo dealt BY this fighter
  comboDamage: number;
  comboDisplayTimer: number;
  receivedComboHits: number; // Hits received in current juggle/combo (for scaling)
  squashX: number;
  squashY: number;
  walkCycle: number;
  lastFrameAdvantage: number;
  stats: {
    maxCombo: number;
    parries: number;
    pogos: number;
    damageDealt: number;
    exLanded: number;
    taunts: number;
    bursts: number;
    propsThrown: number;
  };
}

export type PropKind =
  | 'wooden_chair'
  | 'chess_piece'
  | 'textbook'
  | 'loose_brick'
  | 'apple'
  | 'branch';

export interface StagePropEntity {
  id: number;
  kind: PropKind;
  state: 'grounded' | 'thrown';
  ownerSlot: 0 | 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotSpeed: number;
  radius: number;
  damage: number;
  parryCount: number;
  life: number;
  hitCooldown: number;
}

export interface ProjectileEntity {
  id: number;
  ownerSlot: 0 | 1;
  ownerId: FighterId;
  kind: ProjectileSpec['kind'];
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitHeight: HitHeight;
  color: string;
  accentColor: string;
  snareFrames: number;
  mindControlFrames: number;
  pullStrength: number;
  hitsRemaining: number;
  hitCooldown: number;
  stolenFrom?: FighterId;
}

export interface SlashArcEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  style: MoveDefinition['slashStyle'];
  color: string;
  coreColor: string;
  age: number;
  maxAge: number;
  scale: number;
}

export interface AfterimageEffect {
  fighterId: FighterId;
  x: number;
  y: number;
  facing: 1 | -1;
  state: ActionState;
  color: string;
  hollowHead: boolean;
  heightScale: number;
  age: number;
  maxAge: number;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  scale: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  maxAge: number;
  kind: 'spark' | 'dust' | 'ring' | 'soul' | 'rage' | 'ink' | 'debris';
  gravity: number;
}

export interface Platform {
  x: number;
  y: number; // Negative = above ground
  w: number;
}

export type SoundEventType =
  | 'whoosh_light'
  | 'whoosh_heavy'
  | 'hit_light'
  | 'hit_heavy'
  | 'block'
  | 'parry'
  | 'pogo'
  | 'jump'
  | 'dash'
  | 'land'
  | 'projectile'
  | 'snare'
  | 'teleport'
  | 'focus_tick'
  | 'focus_heal'
  | 'angry_install'
  | 'ex_activate'
  | 'stage_rumble'
  | 'wall_bounce'
  | 'counter_hit'
  | 'ko_finish'
  | 'round_start'
  | 'taunt'
  | 'reflex_start'
  | 'ink_burst'
  | 'prop_throw'
  | 'prop_break';

export interface SoundEvent {
  type: SoundEventType;
  pitch?: number;
  volume?: number;
}

export type ImpactWeight = 'light' | 'heavy' | 'ex' | 'ko';

export interface ImpactBurstEffect {
  x: number;
  y: number;
  dirX: number;
  weight: ImpactWeight;
  color: string;
  age: number;
  maxAge: number;
  seed: number;
}

export interface SurfaceDecal {
  kind: 'ground_crack' | 'wall_crack';
  x: number;
  y: number;
  side: -1 | 0 | 1;
  scale: number;
  age: number;
  maxAge: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  tilt: number;
  tiltVel: number;
  punchZoom: number;
  punchX: number;
  punchY: number;
  punchFrames: number;
  leadX: number;
  trauma: number;
  shakeX: number;
  shakeY: number;
  finishFocusX: number;
  finishFocusY: number;
}

export interface TagPartnerRuntimeState {
  partnerId: FighterId;
  assistCooldown: number;
  assistMaxCooldown: number;
  tagCooldown: number;
  tagMaxCooldown: number;
  synergyTitle: string;
  synergyBonusLabel: string;
  assistsCalled: number;
  tagSwaps: number;
}

export interface ActiveAssistEntity {
  slot: 0 | 1;
  fighterId: FighterId;
  phase: 'entering' | 'active' | 'exiting';
  frame: number;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  hasHit: boolean;
  hasTriggeredEffect: boolean;
}

export type RoundPhase = 'intro' | 'fighting' | 'ko_freeze' | 'round_over' | 'match_over';

export interface MatchState {
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  stageType: StageType;
  arenaTheme: ArenaTheme;
  arenaTimeOfDay: ArenaTimeOfDay;
  arenaWeather: ArenaWeather;
  impactFrameFrequency: ImpactFrameFrequency;
  matchModifier: MatchModifier;
  platforms: Platform[];
  arenaHalfWidth: number;
  roundNumber: number;
  roundsWon: [number, number];
  roundsToWin: number;
  roundTimerFrames: number; // 99s * 60
  roundPhase: RoundPhase;
  phaseFrames: number;
  introDialogueActive: boolean;
  introElapsedFrames: number;
  storyEpisodeLabel: string;
  storyTitle: string;
  storyP1Line: string;
  storyP2Line: string;
  bannerText: string;
  bannerSubtext: string;
  winnerSlot: 0 | 1 | -1; // -1 = draw / none
  fighters: [FighterState, FighterState];
  projectiles: ProjectileEntity[];
  nextProjectileId: number;
  stageProps: StagePropEntity[];
  nextPropId: number;
  propSpawnTimer: number;
  hitstopFrames: number;
  slowMoFrames: number;
  slowMoAccum: number;
  reflexSlowMoSlot: 0 | 1 | -1;
  reflexSlowMoAccum: number;
  impactFlashFrames: number;
  impactFlashWeight: ImpactWeight;
  impactFlashX: number;
  impactFlashY: number;
  superFlashFrames: number;
  superFlashSlot: 0 | 1;
  superFlashColor: string;
  stageRattleFrames: number;
  stageRattlePower: number;
  lightFlickerFrames: number;
  stageFlashFrames: number;
  frameCount: number;
  camera: CameraState;
  slashes: SlashArcEffect[];
  afterimages: AfterimageEffect[];
  callouts: FloatingCallout[];
  impactBursts: ImpactBurstEffect[];
  decals: SurfaceDecal[];
  particles: Particle[];
  particleCursor: number;
  soundQueue: SoundEvent[];
  trainingInfiniteSoul: boolean;
  trainingAutoHeal: boolean;
  showHitboxes: boolean;
  bossTitle: string;
  bossDamageMult: number;
  bossPhase2Enabled: boolean;
  bossPhase2Triggered: boolean;
  tagTeamEnabled: boolean;
  tagPartners: [TagPartnerRuntimeState | null, TagPartnerRuntimeState | null];
  activeAssists: ActiveAssistEntity[];
}

export interface HudSnapshot {
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  stageType: StageType;
  arenaTheme: ArenaTheme;
  arenaTimeOfDay: ArenaTimeOfDay;
  arenaWeather: ArenaWeather;
  impactFrameFrequency: ImpactFrameFrequency;
  matchModifier: MatchModifier;
  roundNumber: number;
  roundsWon: [number, number];
  roundsToWin: number;
  timerSeconds: number;
  roundPhase: RoundPhase;
  introDialogueActive: boolean;
  storyEpisodeLabel: string;
  storyTitle: string;
  bannerText: string;
  bannerSubtext: string;
  winnerSlot: 0 | 1 | -1;
  showHitboxes: boolean;
  trainingInfiniteSoul: boolean;
  trainingAutoHeal: boolean;
  reflexSlowMoSlot: 0 | 1 | -1;
  bossTitle: string;
  bossPhase2Triggered: boolean;
  tagTeamEnabled: boolean;
  partners: [
    {
      id: FighterId;
      name: string;
      assistName: string;
      assistShortTag: string;
      assistCooldownRatio: number; // 1 = ready, 0 = just used
      assistReady: boolean;
      assistCooldownSec: number;
      tagReady: boolean;
      tagCooldownSec: number;
      activeOnStage: boolean;
      synergyTitle: string;
      synergyBonusLabel: string;
    } | null,
    {
      id: FighterId;
      name: string;
      assistName: string;
      assistShortTag: string;
      assistCooldownRatio: number;
      assistReady: boolean;
      assistCooldownSec: number;
      tagReady: boolean;
      tagCooldownSec: number;
      activeOnStage: boolean;
      synergyTitle: string;
      synergyBonusLabel: string;
    } | null
  ];
  fighters: [
    {
      id: FighterId;
      name: string;
      hp: number;
      displayHp: number;
      maxHp: number;
      soul: number;
      reflex: number;
      reflexActive: boolean;
      burstReady: boolean;
      canSoulBurst: boolean;
      comboCount: number;
      comboDamage: number;
      comboScalingPct: number;
      comboVisible: boolean;
      angryActive: boolean;
      angryRatio: number;
      snared: boolean;
      mindControlled: boolean;
      state: ActionState;
      moveName: string;
      movePhase: string;
      moveFrame: number;
      moveTotal: number;
      advantage: number;
      stats: FighterState['stats'];
    },
    {
      id: FighterId;
      name: string;
      hp: number;
      displayHp: number;
      maxHp: number;
      soul: number;
      reflex: number;
      reflexActive: boolean;
      burstReady: boolean;
      canSoulBurst: boolean;
      comboCount: number;
      comboDamage: number;
      comboScalingPct: number;
      comboVisible: boolean;
      angryActive: boolean;
      angryRatio: number;
      snared: boolean;
      mindControlled: boolean;
      state: ActionState;
      moveName: string;
      movePhase: string;
      moveFrame: number;
      moveTotal: number;
      advantage: number;
      stats: FighterState['stats'];
    }
  ];
}
