import {
  CutsceneScript,
  buildStagePostFightCutscene,
  buildStagePreFightCutscene,
} from './cutscene';
import {
  AiDifficulty,
  ArenaTheme,
  FighterId,
  FighterState,
  StageType,
} from './types';

export type CampaignVariant = 'story' | 'ensemble_story' | 'boss_rush';

export interface StoryRouteOverview {
  routeTitle: string;
  routeTagline: string;
  accentColor: string;
  stageCount: number;
}

export const ENSEMBLE_STORY_OVERVIEW: StoryRouteOverview = {
  routeTitle: 'One Chaotic Afternoon',
  routeTagline:
    'Switch fighters every stage across all 6 COLOURS cast members in one connected afternoon of chaos!',
  accentColor: '#FF0000',
  stageCount: 6,
};

export const STORY_ROUTE_OVERVIEWS: Record<FighterId, StoryRouteOverview> = {
  black: {
    routeTitle: 'Zero Peace, Zero Patience',
    routeTagline:
      'Skip the 5-minute Stickman Land intro, dodge Green’s lectures, and stop Red from jacking your sword.',
    accentColor: '#000000',
    stageCount: 5,
  },
  red: {
    routeTitle: '50 Steps Ahead (Allegedly)',
    routeTagline:
      'Pure evil spree! Trip into Green’s house, wind everyone up, and hijack Black’s finale.',
    accentColor: '#FF0000',
    stageCount: 5,
  },
  green: {
    routeTitle: 'Oldest Brother, Zero Mercy',
    routeTagline:
      'Fast 4-stage house-rules gauntlet! Track down who snapped the TV remote and ban everyone from games.',
    accentColor: '#32CD32',
    stageCount: 4,
  },
  blue: {
    routeTitle: 'Guidelines Violated',
    routeTagline:
      'Keep the show PG with your Guidelines book until every last nerve snaps into full Crashout Blue.',
    accentColor: '#0000FF',
    stageCount: 5,
  },
  orange: {
    routeTitle: 'I’m Only 11, Stop Blaming Me!',
    routeTagline:
      'Fast 4-stage kid-brother tour! Reclaim Player One, dodge a 3 PM bedtime, and embarrass Red.',
    accentColor: '#FFA500',
    stageCount: 4,
  },
  white: {
    routeTitle: 'Calculated Precision',
    routeTagline:
      'Crafty 5-stage villain field-test: pick off Black’s allies one by one and prove you’re the real mastermind.',
    accentColor: '#0284C7',
    stageCount: 5,
  },
};

export interface CampaignStage {
  stageIndex: number;
  stageNumber: number;
  episodeLabel: string;
  title: string;
  subtitle: string;
  playerId: FighterId;
  opponentId: FighterId;
  arenaTheme: ArenaTheme;
  stageType: StageType;
  aiDifficulty: AiDifficulty;
  roundsToWin: number;
  isBoss: boolean;
  bossTitle: string;
  bossHpMult: number;
  bossDamageMult: number;
  bossPhase2Enabled: boolean;
  introP1Line: string;
  introP2Line: string;
}

export type CampaignPhase = 'pre_cutscene' | 'fighting' | 'post_cutscene' | 'summary';

export interface CampaignRunState {
  active: boolean;
  variant: CampaignVariant;
  playerId: FighterId;
  routeTitle: string;
  stages: CampaignStage[];
  currentStageIndex: number;
  lastCompletedStageIndex: number;
  phase: CampaignPhase;
  stagesCleared: number;
  bossesDefeated: number;
  totalDamageDealt: number;
  highestCombo: number;
  totalParries: number;
  totalExLanded: number;
  totalBursts: number;
  totalPropsThrown: number;
  cleared: boolean;
  failed: boolean;
}

export interface CampaignProgressRecord {
  storyCleared: boolean;
  ensembleStoryCleared: boolean;
  bossRushCleared: boolean;
  bestStoryStage: number;
  bestEnsembleStage: number;
  bestBossRushCleared: number;
  clearedStoryHeroes: FighterId[];
  clearedBossRushHeroes: FighterId[];
}

const STORAGE_KEY = 'colours_campaign_progress_v2';

const DEFAULT_PROGRESS: CampaignProgressRecord = {
  storyCleared: false,
  ensembleStoryCleared: false,
  bossRushCleared: false,
  bestStoryStage: 0,
  bestEnsembleStage: 0,
  bestBossRushCleared: 0,
  clearedStoryHeroes: [],
  clearedBossRushHeroes: [],
};

export function loadCampaignProgress(): CampaignProgressRecord {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<CampaignProgressRecord>;
    return {
      storyCleared: Boolean(parsed.storyCleared),
      ensembleStoryCleared: Boolean(parsed.ensembleStoryCleared),
      bossRushCleared: Boolean(parsed.bossRushCleared),
      bestStoryStage: Number(parsed.bestStoryStage) || 0,
      bestEnsembleStage: Number(parsed.bestEnsembleStage) || 0,
      bestBossRushCleared: Number(parsed.bestBossRushCleared) || 0,
      clearedStoryHeroes: Array.isArray(parsed.clearedStoryHeroes)
        ? parsed.clearedStoryHeroes
        : [],
      clearedBossRushHeroes: Array.isArray(parsed.clearedBossRushHeroes)
        ? parsed.clearedBossRushHeroes
        : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveCampaignProgress(run: CampaignRunState): CampaignProgressRecord {
  const prev = loadCampaignProgress();
  const storyHeroes = new Set<FighterId>(prev.clearedStoryHeroes);
  const bossHeroes = new Set<FighterId>(prev.clearedBossRushHeroes);
  if (run.variant === 'story' && run.cleared) storyHeroes.add(run.playerId);
  if (run.variant === 'boss_rush' && run.cleared) bossHeroes.add(run.playerId);

  const next: CampaignProgressRecord = {
    storyCleared: prev.storyCleared || (run.variant === 'story' && run.cleared),
    ensembleStoryCleared:
      prev.ensembleStoryCleared || (run.variant === 'ensemble_story' && run.cleared),
    bossRushCleared: prev.bossRushCleared || (run.variant === 'boss_rush' && run.cleared),
    bestStoryStage:
      run.variant === 'story'
        ? Math.max(prev.bestStoryStage, run.stagesCleared)
        : prev.bestStoryStage,
    bestEnsembleStage:
      run.variant === 'ensemble_story'
        ? Math.max(prev.bestEnsembleStage, run.stagesCleared)
        : prev.bestEnsembleStage,
    bestBossRushCleared:
      run.variant === 'boss_rush'
        ? Math.max(prev.bestBossRushCleared, run.bossesDefeated)
        : prev.bestBossRushCleared,
    clearedStoryHeroes: Array.from(storyHeroes),
    clearedBossRushHeroes: Array.from(bossHeroes),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage access restrictions
    }
  }
  return next;
}

// 100% Bespoke, Non-Templated Solo Character Routes (Distinct Stage Counts & Narrative Arcs!)
const STORY_ROUTES: Record<FighterId, CampaignStage[]> = {
  // 1. BLACK — "Zero Peace, Zero Patience" (5 Stages)
  black: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Ep. 1',
      title: 'Five-Minute Intro',
      subtitle: 'Black tries to skip the 5-minute Stickman Land intro while Orange threatens to snitch.',
      playerId: 'black',
      opponentId: 'orange',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'Bro, I want to skip this stupid five-minute intro—sit down, Orange.',
      introP2Line: 'Touch that skip button and I’m snitching straight to Green right now!',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Ep. 2',
      title: 'House Rules Tax',
      subtitle: 'Green enforces No Swords / No Games; Black shrugs him off.',
      playerId: 'black',
      opponentId: 'green',
      arenaTheme: 'warm_room',
      stageType: 'flat',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'ANGRY GREEN · THE OLDEST',
      bossHpMult: 1.08,
      bossDamageMult: 1.04,
      bossPhase2Enabled: true,
      introP1Line: 'Relax, Green—the sword’s bonded and the game’s paused. Mostly.',
      introP2Line: 'No swords, no games for a week—actually, make that a whole month!',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Ep. 3',
      title: 'Hallway Detention',
      subtitle: 'Blue blocks the lockers with floating textbooks; Black refuses a lecture.',
      playerId: 'black',
      opponentId: 'blue',
      arenaTheme: 'school_hallway',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'OVERDRIVEN BLUE · HALLWAY PROCTOR',
      bossHpMult: 1.12,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Drop the floating textbooks, Blue—I’m not sitting through another lecture.',
      introP2Line: 'You brought a sword into school! What if we get caught?! Stay right there!',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Ep. 4',
      title: 'Stance Check',
      subtitle: 'White corners Black beside the brick yard fence to test his sloppy form.',
      playerId: 'black',
      opponentId: 'white',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'CRAFTY WHITE · EVIL TACTICIAN',
      bossHpMult: 1.16,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'You seriously camped out by the fence just to ambush me, White?',
      introP2Line: 'Relax—Red’s way too loud to finish you cleanly. Let me show him how it’s done.',
    },
    {
      stageIndex: 4,
      stageNumber: 5,
      episodeLabel: 'Finale',
      title: 'Spotlight Heist',
      subtitle: 'Red tries to swipe Black’s Jail-Orb and bonded sword under the open sky.',
      playerId: 'black',
      opponentId: 'red',
      arenaTheme: 'bright_sky',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS RED · SPOTLIGHT THIEF',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'Hands off my Jail-Orb and my sword, Red—I’m always the one doing the work here.',
      introP2Line: 'Too slow, buddy boy! You’re playing checkers—I’M PLAYING CHESS!',
    },
  ],

  // 2. RED — "50 Steps Ahead (Allegedly)" (5 Stages)
  red: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Step 1',
      title: 'Step 1: Easy Pawn',
      subtitle: 'Red trips into the living room and wildly underestimates Orange.',
      playerId: 'red',
      opponentId: 'orange',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'Step one of my fifty-step master plan: totally mean to trip and flatten the shrimp!',
      introP2Line: 'You literally tripped over the rug! Are you stupid?!',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Step 2',
      title: 'Step 2: Break the Rules',
      subtitle: 'Red kicks lockers open down the school hall to provoke Blue’s telekinesis.',
      playerId: 'red',
      opponentId: 'blue',
      arenaTheme: 'school_hallway',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'OVERDRIVEN BLUE · PROVOKED PEACEKEEPER',
      bossHpMult: 1.08,
      bossDamageMult: 1.04,
      bossPhase2Enabled: true,
      introP1Line: 'Oops, did I kick every locker open? Come on, Blue—show me that telekinesis!',
      introP2Line: 'You’re wrecking the whole corridor! That’s it—I’m throwing you out myself!',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Step 3',
      title: 'Step 3: Poke the Bear',
      subtitle: 'Red vandalizes the House Rules poster to deliberately trigger Angry Green.',
      playerId: 'red',
      opponentId: 'green',
      arenaTheme: 'warm_room',
      stageType: 'flat',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'ANGRY GREEN · BAITED LANDLORD',
      bossHpMult: 1.14,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Drew a little moustache on your House Rules poster! Gonna go Angry Green now?',
      introP2Line: 'YOU DREW ON MY HOUSE RULES?! Holy colour wheel, you are DONE, Red!',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Step 4',
      title: 'Step 4: Cold Counter',
      subtitle: 'White blocks the brick yard exit, fed up with Red’s sloppy detours.',
      playerId: 'red',
      opponentId: 'white',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'CRAFTY WHITE · COLD COUNTER',
      bossHpMult: 1.18,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'Hey! Why are you blocking the yard exit, White? We’re on the SAME team!',
      introP2Line: 'Fifty loud steps and you alerted the whole street. Stand down or I’ll make you.',
    },
    {
      stageIndex: 4,
      stageNumber: 5,
      episodeLabel: 'Finale',
      title: 'Step 5: The Main Event',
      subtitle: 'Red makes his grand play to steal Black’s spotlight and bonded sword.',
      playerId: 'red',
      opponentId: 'black',
      arenaTheme: 'bright_sky',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS BLACK · MAIN EVENT',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'Step fifty—skipped steps six through forty-nine! Today’s the day, buddy boy!',
      introP2Line: 'You planned all day just to get folded in front of a park fence? Bet.',
    },
  ],

  // 3. GREEN — "Oldest Brother, Zero Mercy" (4 Stages — Shorter, Faster Gauntlet!)
  green: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Ep. 1',
      title: 'Who Broke the Remote?',
      subtitle: 'Green confronts Orange over a snapped TV remote in the living room.',
      playerId: 'green',
      opponentId: 'orange',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'The TV remote is snapped in half—confess right now, Orange!',
      introP2Line: 'What?! I didn’t do anything! It was ALREADY cracked when I sat on it!',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Ep. 2',
      title: 'Don’t Tell Me to Calm Down',
      subtitle: 'Blue tries to calm Green down in the school hall; Green boils straight over.',
      playerId: 'green',
      opponentId: 'blue',
      arenaTheme: 'school_hallway',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'OVERDRIVEN BLUE · MEDIATOR UNDER FIRE',
      bossHpMult: 1.12,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Do NOT tell me to calm down, Blue! Somebody wrecked my remote and bolted!',
      introP2Line: 'You’re shaking every locker in this corridor—calm down or I’ll make you!',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Ep. 3',
      title: 'Found the Real Culprit',
      subtitle: 'Red taunts Green at the brick yard fence waving the stolen battery cover.',
      playerId: 'green',
      opponentId: 'red',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'SUPREME RED · BATTERY-COVER THIEF',
      bossHpMult: 1.18,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'THAT’S MY REMOTE BATTERY COVER! I knew you were behind this, Red!',
      introP2Line: 'Hahaha—yep! Stole it just because it’s funny watching you lose your mind!',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Finale',
      title: 'Final Warning',
      subtitle: 'Black is still gaming on the couch; Angry Green enforces House Rules for good.',
      playerId: 'green',
      opponentId: 'black',
      arenaTheme: 'warm_room',
      stageType: 'flat',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS BLACK · COUCH SQUATTER',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'I chased Red across town and you NEVER EVEN PAUSED THE GAME, BLACK?!',
      introP2Line: 'You got the battery cover back, didn’t you? Cool—now move, you’re blocking the TV.',
    },
  ],

  // 4. BLUE — "Guidelines Violated" (5 Stages)
  blue: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Ep. 1',
      title: 'Indoor Voices',
      subtitle: 'Blue tries to stop Orange from bouncing across the couch cushions.',
      playerId: 'blue',
      opponentId: 'orange',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'Indoor voices, feet off the sofa—Orange, please follow the guidelines once!',
      introP2Line: 'You’re not Green, Blue! You can’t ground me from the couch!',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Ep. 2',
      title: 'Hallway Etiquette',
      subtitle: 'Blue tries to stop White from bringing a sword right into the school hallway.',
      playerId: 'blue',
      opponentId: 'white',
      arenaTheme: 'school_hallway',
      stageType: 'flat',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'CRAFTY WHITE · EVIL INTRUDER',
      bossHpMult: 1.08,
      bossDamageMult: 1.04,
      bossPhase2Enabled: true,
      introP1Line: 'Excuse me—no sharp weapons in the school corridor! Put that away, White!',
      introP2Line: 'Oh, how polite. Shame my plan requires knocking you out of the way first.',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Ep. 3',
      title: 'Stop Shouting!',
      subtitle: 'Blue clashes with Green’s over-the-top grounding spree in the living room.',
      playerId: 'blue',
      opponentId: 'green',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'ANGRY GREEN · VOLUME VIOLATOR',
      bossHpMult: 1.12,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Banning the entire house from games for a month won’t fix this—stop shouting, Green!',
      introP2Line: 'Are you telling the OLDEST one here how to run MY house?! Step up then!',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Ep. 4',
      title: 'Last Straw',
      subtitle: 'Red mocks Blue’s rules at the yard fence until Blue snaps into Crashout Blue.',
      playerId: 'blue',
      opponentId: 'red',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'SUPREME RED · RULEBOOK SHREDDER',
      bossHpMult: 1.16,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'You ignored every warning and shredded my Guidelines book—SHUT UP, RED!!',
      introP2Line: 'OH! He finally snapped! Show me that aggressive Blue I’ve been waiting for!',
    },
    {
      stageIndex: 4,
      stageNumber: 5,
      episodeLabel: 'Finale',
      title: 'No More Mr. Nice Guy',
      subtitle: 'Snapped Blue refuses to hold back against Black in the open sky.',
      playerId: 'blue',
      opponentId: 'black',
      arenaTheme: 'bright_sky',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS BLACK · UNBOTHERED RIVAL',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'NO MORE MR. NICE GUY, BLACK!! I’M THROWING YOU THROUGH THE CLOUDS!!',
      introP2Line: 'Whoa, okay, Crashout Blue is out! Alright bro—let’s see what you’ve got.',
    },
  ],

  // 5. ORANGE — "I'm Only 11, Stop Blaming Me!" (4 Stages — Fast Underdog Tour!)
  orange: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Ep. 1',
      title: 'My Turn on the Controller',
      subtitle: 'Orange fights Black right in the living room to claim Player One.',
      playerId: 'orange',
      opponentId: 'black',
      arenaTheme: 'warm_room',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'Hey Black, can I play?! You’ve hogged Stickman Land for two hours!',
      introP2Line: 'No. You’re eleven and mash one button—beat me if you want Player One.',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Ep. 2',
      title: 'Not Grounded Today!',
      subtitle: 'Orange dodges Green’s ridiculous 3 PM bedtime decree.',
      playerId: 'orange',
      opponentId: 'green',
      arenaTheme: 'warm_room',
      stageType: 'flat',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'ANGRY GREEN · 3 PM BEDTIME BOSS',
      bossHpMult: 1.12,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Three in the afternoon is NOT bedtime! I’m eleven, Green—I didn’t even swear!',
      introP2Line: 'Backtalk adds another week of no games! Hold still and get upstairs!',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Ep. 3',
      title: 'Speed vs. Skill',
      subtitle: 'Orange refuses to back down against White’s ambush in the brick yard.',
      playerId: 'orange',
      opponentId: 'white',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'CRAFTY WHITE · EVIL SCHEMER',
      bossHpMult: 1.18,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'Wait—who even ARE you?! I’m only eleven, leave me alone, weirdo!',
      introP2Line: 'Bwahaha—don’t run yet. Let’s see how long a powerless kid lasts against me.',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Finale',
      title: 'Nobody Bullies the Kid!',
      subtitle: 'Orange proves he is no pushover against Red under the bright sky.',
      playerId: 'orange',
      opponentId: 'red',
      arenaTheme: 'bright_sky',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS RED · BIGGEST BULLY',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'Stop picking on me just ’cause I’m eleven—you can’t even steal a power I don’t have, Red!',
      introP2Line: 'HAHA! The little snitch made it to the finale?! Hold still so I can flatten you!',
    },
  ],

  // 6. WHITE — "Calculated Precision" (5 Stages)
  white: [
    {
      stageIndex: 0,
      stageNumber: 1,
      episodeLabel: 'Ep. 1',
      title: 'Reading Chaos',
      subtitle: 'White field-tests his blade readings against Orange in the brick yard.',
      playerId: 'white',
      opponentId: 'orange',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: false,
      bossTitle: '',
      bossHpMult: 1.0,
      bossDamageMult: 1.0,
      bossPhase2Enabled: false,
      introP1Line: 'Easy warm-up first. Bounce around all you want, kid—I’ve already mapped your pattern.',
      introP2Line: 'Hey! Why are you staring at me like a mad scientist?! Get away!',
    },
    {
      stageIndex: 1,
      stageNumber: 2,
      episodeLabel: 'Ep. 2',
      title: 'Control Under Pressure',
      subtitle: 'White ambushes Blue in the school hall—taking out Black’s backup first.',
      playerId: 'white',
      opponentId: 'blue',
      arenaTheme: 'school_hallway',
      stageType: 'flat',
      aiDifficulty: 'easy',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'OVERDRIVEN BLUE · CORNERED BACKUP',
      bossHpMult: 1.08,
      bossDamageMult: 1.04,
      bossPhase2Enabled: true,
      introP1Line: 'Every time Black fights us, you’re right beside him. So we get rid of you first, Blue.',
      introP2Line: 'Wh-what?! I literally just walked out of class! Back off, White!',
    },
    {
      stageIndex: 2,
      stageNumber: 3,
      episodeLabel: 'Ep. 3',
      title: 'Calm vs. Fury',
      subtitle: 'White baits Green’s notorious temper right inside the living room.',
      playerId: 'white',
      opponentId: 'green',
      arenaTheme: 'warm_room',
      stageType: 'flat',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'ANGRY GREEN · RAW FURY',
      bossHpMult: 1.12,
      bossDamageMult: 1.06,
      bossPhase2Enabled: true,
      introP1Line: 'Oh, sorry to barge in—ignore the hole in the wall, yeah? Now let’s test that temper.',
      introP2Line: 'YOU BROKE MY WALL?! Nobody walks in here acting smug like that—you’re DEAD!',
    },
    {
      stageIndex: 3,
      stageNumber: 4,
      episodeLabel: 'Ep. 4',
      title: 'Cutting Through Tricks',
      subtitle: 'White settles who really has the brains in the Evil Alliance beside the brick yard wall.',
      playerId: 'white',
      opponentId: 'red',
      arenaTheme: 'brick_yard',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'SUPREME RED · JEALOUS LEADER',
      bossHpMult: 1.16,
      bossDamageMult: 1.08,
      bossPhase2Enabled: true,
      introP1Line: 'Your loud Power-Steal stunts keep blowing our plans, Red. Let me show you real strategy.',
      introP2Line: 'Oh, so NOW you think you’re smarter than ME?! Watch me copy that sword right now!',
    },
    {
      stageIndex: 4,
      stageNumber: 5,
      episodeLabel: 'Finale',
      title: 'True Duelist',
      subtitle: 'White’s final trap springs on Black under an open sky—no allies left to save him.',
      playerId: 'white',
      opponentId: 'black',
      arenaTheme: 'bright_sky',
      stageType: 'platforms',
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: 'FINAL BOSS BLACK · ISOLATED TARGET',
      bossHpMult: 1.24,
      bossDamageMult: 1.12,
      bossPhase2Enabled: true,
      introP1Line: 'No Blue, no Green, no backup—just you and my blade. See? My plan actually works, Black.',
      introP2Line: 'Yeah, yeah, nice evil monologue. Let’s skip to the part where I wreck you.',
    },
  ],
};

// 7. ALL-CAST ENSEMBLE STORY — "One Chaotic Afternoon" (6 Stages, Switches Fighter Every Stage!)
const ENSEMBLE_STORY_STAGES: CampaignStage[] = [
  {
    stageIndex: 0,
    stageNumber: 1,
    episodeLabel: 'Act 1 · 1/6',
    title: 'Remote Rumble',
    subtitle: 'Orange fights Black for control of the living-room TV remote.',
    playerId: 'orange',
    opponentId: 'black',
    arenaTheme: 'warm_room',
    stageType: 'platforms',
    aiDifficulty: 'easy',
    roundsToWin: 2,
    isBoss: false,
    bossTitle: '',
    bossHpMult: 1.0,
    bossDamageMult: 1.0,
    bossPhase2Enabled: false,
    introP1Line: 'Give me the TV remote, Black—or I’m telling Green about your secret snacks!',
    introP2Line: 'Snitch all you want, Orange. You change the channel every four seconds.',
  },
  {
    stageIndex: 1,
    stageNumber: 2,
    episodeLabel: 'Act 2 · 2/6',
    title: 'Living Room Lockdown',
    subtitle: 'Switch to Green! Green storms in to ban everyone from the living room.',
    playerId: 'green',
    opponentId: 'orange',
    arenaTheme: 'warm_room',
    stageType: 'flat',
    aiDifficulty: 'easy',
    roundsToWin: 2,
    isBoss: false,
    bossTitle: '',
    bossHpMult: 1.04,
    bossDamageMult: 1.02,
    bossPhase2Enabled: false,
    introP1Line: 'ALRIGHT, NO TV AND NO GAMES FOR A WEEK! Everybody out of my living room!',
    introP2Line: 'Hey—Black started it! Why am I always the one getting yelled at?!',
  },
  {
    stageIndex: 2,
    stageNumber: 3,
    episodeLabel: 'Act 3 · 3/6',
    title: 'Hallway Rampage',
    subtitle: 'Switch to Blue! Blue steps in to stop Green’s rampage in the school hall.',
    playerId: 'blue',
    opponentId: 'green',
    arenaTheme: 'school_hallway',
    stageType: 'platforms',
    aiDifficulty: 'aggressive',
    roundsToWin: 2,
    isBoss: true,
    bossTitle: 'ANGRY GREEN · UNSTOPPABLE RAMPAGE',
    bossHpMult: 1.1,
    bossDamageMult: 1.05,
    bossPhase2Enabled: true,
    introP1Line: 'Green, calm down, bro! You chased an argument about a remote all the way to school!',
    introP2Line: 'Move aside, Blue—nobody gets a free pass until this whole house learns respect!',
  },
  {
    stageIndex: 3,
    stageNumber: 4,
    episodeLabel: 'Act 4 · 4/6',
    title: 'Villain Hijack',
    subtitle: 'Switch to Red! Villain turn—Red hijacks the chaos to test stolen powers on Blue.',
    playerId: 'red',
    opponentId: 'blue',
    arenaTheme: 'school_hallway',
    stageType: 'platforms',
    aiDifficulty: 'aggressive',
    roundsToWin: 2,
    isBoss: true,
    bossTitle: 'OVERDRIVEN BLUE · CORNERED PEACEKEEPER',
    bossHpMult: 1.14,
    bossDamageMult: 1.06,
    bossPhase2Enabled: true,
    introP1Line: 'HAHA! Thanks for softening up the hallway—now hand over that telekinesis, Blue!',
    introP2Line: 'Red?! Wait—why are YOU here?! I literally just got Green to stop yelling!',
  },
  {
    stageIndex: 4,
    stageNumber: 5,
    episodeLabel: 'Act 5 · 5/6',
    title: 'Fence Intercept',
    subtitle: 'Switch to White! White cuts Red off at the brick yard fence for blowing their Evil Alliance setup.',
    playerId: 'white',
    opponentId: 'red',
    arenaTheme: 'brick_yard',
    stageType: 'platforms',
    aiDifficulty: 'aggressive',
    roundsToWin: 2,
    isBoss: true,
    bossTitle: 'SUPREME RED · ROGUE PARTNER',
    bossHpMult: 1.18,
    bossDamageMult: 1.08,
    bossPhase2Enabled: true,
    introP1Line: 'You just led half the school straight to our yard, Red. You’re ruining MY plan.',
    introP2Line: 'Relax, White, I’m 50 steps ahead! Move or I’ll steal your sword too!',
  },
  {
    stageIndex: 5,
    stageNumber: 6,
    episodeLabel: 'Finale · 6/6',
    title: 'Settling the Afternoon',
    subtitle: 'Switch to Black! Finale—Black settles Red’s afternoon mess once and for all.',
    playerId: 'black',
    opponentId: 'red',
    arenaTheme: 'bright_sky',
    stageType: 'platforms',
    aiDifficulty: 'aggressive',
    roundsToWin: 2,
    isBoss: true,
    bossTitle: 'FINAL BOSS RED · AFTERNOON MENACE',
    bossHpMult: 1.26,
    bossDamageMult: 1.12,
    bossPhase2Enabled: true,
    introP1Line: 'All I wanted was one lazy afternoon with my Wotsits. Shut up and fight me, Red.',
    introP2Line: 'Six fights, full cast, open sky—let’s see if buddy boy survives my stolen powers!',
  },
];

export function createStoryStages(playerId: FighterId): CampaignStage[] {
  return STORY_ROUTES[playerId].map((stage) => ({ ...stage }));
}

export function createEnsembleStoryStages(): CampaignStage[] {
  return ENSEMBLE_STORY_STAGES.map((stage) => ({ ...stage }));
}

function resolveDistinctOpponent(
  preferred: FighterId,
  fallback: FighterId,
  playerId: FighterId
): FighterId {
  return preferred === playerId ? fallback : preferred;
}

export function createBossRushStages(playerId: FighterId): CampaignStage[] {
  const b1 = resolveDistinctOpponent('green', 'orange', playerId);
  const b2 = resolveDistinctOpponent('blue', 'black', playerId);
  const b3 = resolveDistinctOpponent('white', 'black', playerId);
  const b4 = resolveDistinctOpponent('red', 'white', playerId);

  const bossMeta: Record<
    FighterId,
    { title: string; subtitle: string; p1Line: string; p2Line: string }
  > = {
    green: {
      title: 'ANGRY GREEN · THE OLDEST',
      subtitle: 'Enraged older-brother powerhouse with explosive Phase 2 fury.',
      p1Line: 'First boss and you’re already shouting? Let’s get this over with.',
      p2Line: 'NO GAMES, NO EXCUSES! Face full-power Angry Green right now!',
    },
    blue: {
      title: 'OVERDRIVEN BLUE · CRASHOUT STORM',
      subtitle: 'Snapped telekinetic zoner pushing relentless hallway pressure.',
      p1Line: 'Lockers are levitating again—somebody really pushed Blue over the edge!',
      p2Line: 'I tried keeping this show PG—NOW THE WHOLE HALLWAY ANSWERS TO ME!!',
    },
    white: {
      title: 'CRAFTY WHITE · EVIL TACTICIAN',
      subtitle: 'Cold scheming counter-parry master with razor-sharp EX blade severing.',
      p1Line: 'One sloppy move and he counters everything—stay sharp from frame one.',
      p2Line: 'Bwahaha—don’t insult the laugh. Let’s see how long you last against my blade.',
    },
    red: {
      title: 'SUPREME RED · MASTERMIND POWER THIEF',
      subtitle: 'Pure-evil final boss stealing moves and accelerating Phase 2 mayhem.',
      p1Line: 'Final boss of the gauntlet—no more cheap tricks to save you, Red!',
      p2Line: 'HAHAHA! Four bosses, zero breaks—WELCOME TO MY CHESSBOARD, BUDDY BOY!!',
    },
    black: {
      title: 'SHADOW BLACK · ORB MASTER',
      subtitle: 'High-speed bonded katana & Jail-Orb rushdown boss.',
      p1Line: 'Fast sword, nasty Jail-Orb traps—don’t give him an inch!',
      p2Line: 'Boss Rush? Womp womp. Let me speedrun your health bar so I can go home.',
    },
    orange: {
      title: 'TURBO ORANGE · HOUSE SNITCH',
      subtitle: 'Non-stop cheeky rushdown & pogo boss who refuses to sit still.',
      p1Line: 'Hold still for two seconds so this boss fight can actually start!',
      p2Line: 'WAIT, I’M A BOSS?! I’m only eleven and I’m STILL beating you!!',
    },
  };

  const picks: {
    id: FighterId;
    arena: ArenaTheme;
    stageType: StageType;
    hpMult: number;
    dmgMult: number;
  }[] = [
    { id: b1, arena: 'warm_room', stageType: 'platforms', hpMult: 1.18, dmgMult: 1.08 },
    { id: b2, arena: 'school_hallway', stageType: 'flat', hpMult: 1.22, dmgMult: 1.10 },
    { id: b3, arena: 'brick_yard', stageType: 'platforms', hpMult: 1.26, dmgMult: 1.12 },
    { id: b4, arena: 'bright_sky', stageType: 'platforms', hpMult: 1.32, dmgMult: 1.16 },
  ];

  return picks.map((pick, idx) => {
    const meta = bossMeta[pick.id];
    return {
      stageIndex: idx,
      stageNumber: idx + 1,
      episodeLabel: `Boss ${idx + 1} / ${picks.length}`,
      title: meta.title,
      subtitle: meta.subtitle,
      playerId,
      opponentId: pick.id,
      arenaTheme: pick.arena,
      stageType: pick.stageType,
      aiDifficulty: 'aggressive',
      roundsToWin: 2,
      isBoss: true,
      bossTitle: meta.title,
      bossHpMult: pick.hpMult,
      bossDamageMult: pick.dmgMult,
      bossPhase2Enabled: true,
      introP1Line: meta.p1Line,
      introP2Line: meta.p2Line,
    };
  });
}

export function createCampaignRun(
  variant: CampaignVariant,
  playerId: FighterId = 'black'
): CampaignRunState {
  const stages =
    variant === 'ensemble_story'
      ? createEnsembleStoryStages()
      : variant === 'story'
        ? createStoryStages(playerId)
        : createBossRushStages(playerId);
  const activePlayerId = stages[0]?.playerId ?? playerId;
  return {
    active: true,
    variant,
    playerId: activePlayerId,
    routeTitle:
      variant === 'ensemble_story'
        ? ENSEMBLE_STORY_OVERVIEW.routeTitle
        : variant === 'story'
          ? STORY_ROUTE_OVERVIEWS[playerId].routeTitle
          : 'COLOURS Boss Rush',
    stages,
    currentStageIndex: 0,
    lastCompletedStageIndex: -1,
    phase: 'pre_cutscene',
    stagesCleared: 0,
    bossesDefeated: 0,
    totalDamageDealt: 0,
    highestCombo: 0,
    totalParries: 0,
    totalExLanded: 0,
    totalBursts: 0,
    totalPropsThrown: 0,
    cleared: false,
    failed: false,
  };
}

export function getCurrentCampaignStage(run: CampaignRunState | null): CampaignStage | null {
  if (!run || !run.active) return null;
  return run.stages[run.currentStageIndex] ?? null;
}

export function getActiveCampaignPlayerId(run: CampaignRunState | null): FighterId | null {
  const stage = getCurrentCampaignStage(run);
  return stage?.playerId ?? run?.playerId ?? null;
}

export function getPreviousStagePlayerId(run: CampaignRunState | null): FighterId | null {
  if (!run || run.currentStageIndex <= 0) return null;
  return run.stages[run.currentStageIndex - 1]?.playerId ?? null;
}

export function didCampaignPlayerSwitch(run: CampaignRunState | null): boolean {
  if (!run) return false;
  const stage = getCurrentCampaignStage(run);
  if (!stage) return false;
  if (run.variant === 'ensemble_story') return true;
  const prev = getPreviousStagePlayerId(run);
  return prev !== null && prev !== stage.playerId;
}

export function getStagePreCutscene(run: CampaignRunState): CutsceneScript | null {
  const stage = getCurrentCampaignStage(run);
  if (!stage) return null;
  return buildStagePreFightCutscene({
    p1Id: stage.playerId,
    p2Id: stage.opponentId,
    stageNumber: stage.stageNumber,
    totalStages: run.stages.length,
    episodeLabel: stage.episodeLabel,
    title: stage.title,
    subtitle: stage.subtitle,
    arenaTheme: stage.arenaTheme,
    stageType: stage.stageType,
    isBoss: stage.isBoss,
    bossTitle: stage.bossTitle,
    introP1Line: stage.introP1Line,
    introP2Line: stage.introP2Line,
    variant: run.variant,
  });
}

export function getStagePostCutscene(run: CampaignRunState): CutsceneScript | null {
  const idx =
    run.lastCompletedStageIndex >= 0
      ? run.lastCompletedStageIndex
      : run.currentStageIndex;
  const stage = run.stages[idx] ?? null;
  if (!stage) return null;
  return buildStagePostFightCutscene({
    p1Id: stage.playerId,
    p2Id: stage.opponentId,
    stageNumber: stage.stageNumber,
    totalStages: run.stages.length,
    episodeLabel: stage.episodeLabel,
    title: stage.title,
    subtitle: stage.subtitle,
    arenaTheme: stage.arenaTheme,
    stageType: stage.stageType,
    isBoss: stage.isBoss,
    bossTitle: stage.bossTitle,
    introP1Line: stage.introP1Line,
    introP2Line: stage.introP2Line,
    variant: run.variant,
  });
}

export function completeCampaignCutscene(run: CampaignRunState): CampaignRunState {
  if (run.phase === 'pre_cutscene') {
    return {
      ...run,
      phase: 'fighting',
    };
  }
  if (run.phase === 'post_cutscene') {
    return {
      ...run,
      phase: 'summary',
    };
  }
  return run;
}

export function recordCampaignBoutResult(
  run: CampaignRunState,
  playerWon: boolean,
  p1Stats: FighterState['stats']
): CampaignRunState {
  const stage = getCurrentCampaignStage(run);
  const totalDamageDealt = run.totalDamageDealt + p1Stats.damageDealt;
  const highestCombo = Math.max(run.highestCombo, p1Stats.maxCombo);
  const totalParries = run.totalParries + p1Stats.parries;
  const totalExLanded = run.totalExLanded + p1Stats.exLanded;
  const totalBursts = run.totalBursts + p1Stats.bursts;
  const totalPropsThrown = run.totalPropsThrown + p1Stats.propsThrown;

  if (!playerWon) {
    return {
      ...run,
      totalDamageDealt,
      highestCombo,
      totalParries,
      totalExLanded,
      totalBursts,
      totalPropsThrown,
      failed: true,
      cleared: false,
      phase: 'summary',
    };
  }

  const nextCleared = run.stagesCleared + 1;
  const nextBosses = run.bossesDefeated + (stage?.isBoss ? 1 : 0);
  const allCleared = nextCleared >= run.stages.length;
  const nextStageIndex = allCleared ? run.currentStageIndex : run.currentStageIndex + 1;
  const nextPlayerId = run.stages[nextStageIndex]?.playerId ?? run.playerId;

  return {
    ...run,
    playerId: nextPlayerId,
    stagesCleared: nextCleared,
    bossesDefeated: nextBosses,
    lastCompletedStageIndex: run.currentStageIndex,
    currentStageIndex: nextStageIndex,
    totalDamageDealt,
    highestCombo,
    totalParries,
    totalExLanded,
    totalBursts,
    totalPropsThrown,
    cleared: allCleared,
    failed: false,
    phase: 'post_cutscene',
  };
}

export function proceedToNextCampaignStage(run: CampaignRunState): CampaignRunState {
  if (run.cleared || run.failed) return run;
  const stage = getCurrentCampaignStage(run);
  if (!stage) return run;
  return {
    ...run,
    playerId: stage.playerId,
    phase: 'pre_cutscene',
  };
}
