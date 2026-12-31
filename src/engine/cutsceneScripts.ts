import { FIGHTERS } from './fighters';
import { ArenaTheme, FighterId, StageType } from './types';
import {
  ArenaAnchorMap,
  CutsceneActionSegment,
  CutsceneBeat,
  CutsceneEmotion,
  CutsceneEnvEvent,
  CutscenePose,
  CutsceneScript,
  getArenaAnchors,
} from './cutscene';
import {
  buildBlackEp2CouchDoorScene,
  buildBlackEp3HallwayTkScene,
  buildOrangeChaosScene,
  buildRedBrightSkyAmbushScene,
  buildWhiteBrickYardScene,
} from './cutsceneFlagship';

export interface StageCutsceneMeta {
  p1Id: FighterId;
  p2Id: FighterId;
  stageNumber: number;
  totalStages?: number;
  episodeLabel: string;
  title: string;
  subtitle: string;
  arenaTheme: ArenaTheme;
  stageType: StageType;
  isBoss: boolean;
  bossTitle: string;
  introP1Line: string;
  introP2Line: string;
  variant: 'story' | 'ensemble_story' | 'boss_rush';
}

/* ============================================================================
 * PERSONALITY PROFILES — DISTINCT ACTING SIGNATURES FOR ALL 6 FIGHTERS
 * ============================================================================ */

interface FighterActingProfile {
  entryPose: CutscenePose;
  entrySettle: CutscenePose;
  idlePose: CutscenePose;
  smugPose: CutscenePose;
  tauntPose: CutscenePose;
  signaturePose: CutscenePose;
  frustratedPose: CutscenePose;
  winPose: CutscenePose;
  lossPose: CutscenePose;
  exitPose: CutscenePose;
  defaultEmotion: CutsceneEmotion;
  challengeEmotion: CutsceneEmotion;
  signatureFx: CutsceneBeat['fx'];
}

const ACTING_PROFILES: Record<FighterId, FighterActingProfile> = {
  black: {
    entryPose: 'walk',
    entrySettle: 'cross_arms',
    idlePose: 'unimpressed_stare',
    smugPose: 'lean_back_smug',
    tauntPose: 'jail_orb_twirl',
    signaturePose: 'sword_draw',
    frustratedPose: 'facepalm',
    winPose: 'lean_back_smug',
    lossPose: 'facepalm',
    exitPose: 'walk',
    defaultEmotion: 'unimpressed',
    challengeEmotion: 'smug',
    signatureFx: 'sword_slash',
  },
  red: {
    entryPose: 'dash_in',
    entrySettle: 'laugh_cackle',
    idlePose: 'lean_back_smug',
    smugPose: 'laugh_cackle',
    tauntPose: 'taunt_beckon',
    signaturePose: 'power_steal_aura',
    frustratedPose: 'hands_up_frustrated',
    winPose: 'laugh_cackle',
    lossPose: 'hands_up_frustrated',
    exitPose: 'dash_in',
    defaultEmotion: 'smug',
    challengeEmotion: 'excited',
    signatureFx: 'crimson_sparks',
  },
  green: {
    entryPose: 'run',
    entrySettle: 'point_accuse',
    idlePose: 'cross_arms',
    smugPose: 'cross_arms',
    tauntPose: 'point_accuse',
    signaturePose: 'angry_transform',
    frustratedPose: 'rage_shake',
    winPose: 'cross_arms',
    lossPose: 'rage_shake',
    exitPose: 'walk',
    defaultEmotion: 'angry',
    challengeEmotion: 'angry',
    signatureFx: 'rage_burst',
  },
  blue: {
    entryPose: 'walk',
    entrySettle: 'nervous_fidget',
    idlePose: 'nervous_fidget',
    smugPose: 'tk_channel',
    tauntPose: 'hands_up_frustrated',
    signaturePose: 'tk_hover',
    frustratedPose: 'facepalm',
    winPose: 'tk_channel',
    lossPose: 'facepalm',
    exitPose: 'walk',
    defaultEmotion: 'nervous',
    challengeEmotion: 'frustrated',
    signatureFx: 'tk_rings',
  },
  orange: {
    entryPose: 'jump',
    entrySettle: 'wave_hi',
    idlePose: 'confused_tilt',
    smugPose: 'celebrate',
    tauntPose: 'point_accuse',
    signaturePose: 'jump',
    frustratedPose: 'hands_up_frustrated',
    winPose: 'celebrate',
    lossPose: 'nervous_fidget',
    exitPose: 'run',
    defaultEmotion: 'excited',
    challengeEmotion: 'excited',
    signatureFx: 'dust_stomp',
  },
  white: {
    entryPose: 'walk',
    entrySettle: 'cross_arms',
    idlePose: 'unimpressed_stare',
    smugPose: 'blade_salute',
    tauntPose: 'taunt_beckon',
    signaturePose: 'blade_salute',
    frustratedPose: 'unimpressed_stare',
    winPose: 'blade_salute',
    lossPose: 'unimpressed_stare',
    exitPose: 'walk',
    defaultEmotion: 'unimpressed',
    challengeEmotion: 'smug',
    signatureFx: 'blade_clash',
  },
};

/* ============================================================================
 * STORY ROUTE EPISODE SCRIPTS — UNIQUE BEAT DIALOGUE & CHOREOGRAPHY PER STAGE
 * (Zero recycled template quips; preserves every introP1Line & introP2Line)
 * ============================================================================ */

interface EpisodeNarrativeSpec {
  openLine: string;
  openSpeaker: 'p1' | 'p2';
  openDirection: string;
  escalateLine: string;
  escalateSpeaker: 'p1' | 'p2';
  escalateDirection: string;
  clashLine: string;
  clashSpeaker: 'p1' | 'p2';
  clashDirection: string;
  /** Optional custom staging mode matching exact arena props */
  staging:
    | 'warm_couch_intrude'
    | 'warm_door_rules'
    | 'warm_chess_flip'
    | 'hallway_tk_lockers'
    | 'hallway_patrol'
    | 'yard_fence_duel'
    | 'sky_ambush_drop'
    | 'sky_high_noon';
}

const STORY_STAGE_SPECS: Record<FighterId, EpisodeNarrativeSpec[]> = {
  black: [
    // Ep 1: Five-Minute Intro (Warm Room vs Orange)
    {
      openSpeaker: 'p1',
      openLine: 'No chores, no lectures, fresh bag of Wotsits—just me and Stickman Land.',
      openDirection: 'Black slouches comfortably on the sofa while Orange bursts down the stairs.',
      escalateSpeaker: 'p2',
      escalateLine: 'Wait—are you skipping the five-minute intro?! I’m telling Green!',
      escalateDirection: 'Orange hops wildly near the chessboard while Black rubs his temples.',
      clashSpeaker: 'p1',
      clashLine: 'Womp womp, Orange. Beat me if you want Player One—just don’t break the TV.',
      clashDirection: 'Black draws his bonded blade as Orange springs forward in a clash!',
      staging: 'warm_couch_intrude',
    },
    // Ep 2: House Rules Tax (Warm Room vs Green) — Flagship bespoke script in cutsceneFlagship.ts
    {
      openSpeaker: 'p2',
      openLine: 'Why does it sound like somebody is swinging a sword in my living room?!',
      openDirection: 'Green throws open the STAY OUT door and points straight at HOUSE RULES.',
      escalateSpeaker: 'p1',
      escalateLine: 'Chill out, Green—the House Rules poster was already crooked.',
      escalateDirection: 'Black glances over his shoulder with a lazy shrug while Green fumes.',
      clashSpeaker: 'p2',
      clashLine: 'THAT IS IT! No games for a month—put that sword down right now!',
      clashDirection: 'Green explodes into Angry Green aura as Black rises and draws steel!',
      staging: 'warm_door_rules',
    },
    // Ep 3: Hallway Detention (School Hallway vs Blue)
    {
      openSpeaker: 'p1',
      openLine: 'Great. Dodged Green’s lecture just to run straight into Blue.',
      openDirection: 'Black strolls past Room 104 twirling a Jail-Orb as lockers begin humming.',
      escalateSpeaker: 'p2',
      escalateLine: 'Black, you brought a sword into school! What if we get caught?!',
      escalateDirection: 'Blue hovers with cyan glow, lifting textbooks into orbit around the desks!',
      clashSpeaker: 'p1',
      clashLine: 'Whoa—okay, floating textbooks. Guess we’re skipping class the hard way.',
      clashDirection: 'Black dashes under the orbiting textbooks as Blue fires a mind pulse!',
      staging: 'hallway_tk_lockers',
    },
    // Ep 4: Stance Check (Brick Yard vs White)
    {
      openSpeaker: 'p2',
      openLine: 'Skipping out behind the yard alone, Black? Makes my job much easier.',
      openDirection: 'White leans calmly by the chain-link fence as Black enters the brick yard.',
      escalateSpeaker: 'p1',
      escalateLine: 'Let me guess—Red sent you out here because he couldn’t finish the job?',
      escalateDirection: 'Black smirks and twirls his blade while White executes a razor salute.',
      clashSpeaker: 'p2',
      clashLine: 'Please—Red just makes noise. I actually know how to end a fight.',
      clashDirection: 'The chain-link fence rattles as both bladesmen lunge into center yard!',
      staging: 'yard_fence_duel',
    },
    // Ep 5: Spotlight Heist (Bright Sky vs Red)
    {
      openSpeaker: 'p2',
      openLine: 'Behind you, buddy boy! Walked right into step fifty of my master plan!',
      openDirection: 'Red drops dramatically from the bright sky as a wind gust bends the trees!',
      escalateSpeaker: 'p1',
      escalateLine: 'Bro, you tracked me all the way past the park fence for another ambush?',
      escalateDirection: 'Black holds up a glowing Jail-Orb while Red sparks with stolen energy.',
      clashSpeaker: 'p2',
      clashLine: 'Shut up and fight me now! Your sword and your finale are MINE!',
      clashDirection: 'Wind whips across the grass as Black and Red collide at full speed!',
      staging: 'sky_ambush_drop',
    },
  ],
  red: [
    // Step 1: Easy Pawn (Warm Room vs Orange)
    {
      openSpeaker: 'p1',
      openLine: 'Door unlocked, nobody watching—whoa! Totally meant to trip over that rug!',
      openDirection: 'Red zips through the door and cackles right beside the living-room chessboard.',
      escalateSpeaker: 'p2',
      escalateLine: 'You face-planted right into the chessboard! Wait till Green sees this!',
      escalateDirection: 'Orange leaps off the couch cushions, pointing furiously at Red!',
      clashSpeaker: 'p1',
      clashLine: 'Quiet, you little snitch! Step one is flattening you off the sofa!',
      clashDirection: 'Red sparks with crimson power as Orange launches a turbo pogo!',
      staging: 'warm_chess_flip',
    },
    // Step 2: Break the Rules (School Hallway vs Blue)
    {
      openSpeaker: 'p1',
      openLine: 'Empty hallway, shiny lockers—and one super stressed Blue waiting to snap!',
      openDirection: 'Red skids past Room 104 tapping lockers while Blue hurries from Room 105.',
      escalateSpeaker: 'p2',
      escalateLine: 'Red! Stop kicking the locker doors—keep this school PG, please!',
      escalateDirection: 'Blue snaps into telekinetic hover as textbooks swirl around the hallway!',
      clashSpeaker: 'p1',
      clashLine: 'Hahaha, fat chance! One clean hit and your telekinesis is MINE!',
      clashDirection: 'Crimson sparks clash against cyan rings down the flickering corridor!',
      staging: 'hallway_tk_lockers',
    },
    // Step 3: Poke the Bear (Warm Room vs Green)
    {
      openSpeaker: 'p1',
      openLine: 'There—a nice little moustache on the House Rules poster. Wait for it...',
      openDirection: 'Red taps the framed HOUSE RULES sign crooked just as the left door slams!',
      escalateSpeaker: 'p2',
      escalateLine: 'WHO DREW ON MY POSTER?! RED, GET OVER HERE RIGHT NOW!',
      escalateDirection: 'Green storms out shaking with rage, rattling the couch and chess table!',
      clashSpeaker: 'p1',
      clashLine: 'HAHA! Hook, line, and Angry Green! Let’s see how loud you get!',
      clashDirection: 'Red beckons smugly as Angry Green charges across the floorboards!',
      staging: 'warm_door_rules',
    },
    // Step 4: Cold Counter (Brick Yard vs White)
    {
      openSpeaker: 'p2',
      openLine: 'You tripped in their living room AND wrecked the school. What an idiot.',
      openDirection: 'White waits stiff-backed by the chain-link fence as Red strolls in grinning.',
      escalateSpeaker: 'p1',
      escalateLine: 'Hey! Watch it, White—I’m 50 steps ahead and we’re on the SAME team!',
      escalateDirection: 'Red kicks up yard dust and channels crimson power while White draws steel.',
      clashSpeaker: 'p2',
      clashLine: 'You’re blowing our cover. Stand down before I slice that smirk off.',
      clashDirection: 'Fence links rattle loudly as Red rushes straight at White’s raised blade!',
      staging: 'yard_fence_duel',
    },
    // Step 5: The Main Event (Bright Sky vs Black)
    {
      openSpeaker: 'p2',
      openLine: 'You wrecked our chessboard, vandalised Green’s poster, and now you want my sword?',
      openDirection: 'Black stands firm outside the park fence as Red drops from the blue sky.',
      escalateSpeaker: 'p1',
      escalateLine: 'Because it’s funny watching you try, buddy boy! Dance, sword boy, dance!',
      escalateDirection: 'Red cackles with swirling stolen aura while Black readies his Jail-Orb.',
      clashSpeaker: 'p2',
      clashLine: 'Oh, to heck with this. Let’s end your villain monologue right now.',
      clashDirection: 'A sharp gust sweeps the grass as Black and Red lunge into the final clash!',
      staging: 'sky_ambush_drop',
    },
  ],
  green: [
    // Ep 1: Who Broke the Remote? (Warm Room vs Orange)
    {
      openSpeaker: 'p1',
      openLine: 'Bit early to be wrecking my furniture, isn’t it? Who snapped the TV remote?!',
      openDirection: 'Green kicks open the bedroom door to catch Orange mid-hop on the couch!',
      escalateSpeaker: 'p2',
      escalateLine: 'Wasn’t me! I’m only eleven, stop blaming me for every broken thing!',
      escalateDirection: 'Orange bounces past the chess table waving cheekily while Green fumes.',
      clashSpeaker: 'p1',
      clashLine: 'Get off that sofa right now—no games for a week until you confess!',
      clashDirection: 'Green stomps the floorboards as Orange springs into a cheeky stance!',
      staging: 'warm_couch_intrude',
    },
    // Ep 2: Don't Tell Me to Calm Down (School Hallway vs Blue)
    {
      openSpeaker: 'p1',
      openLine: 'Move out of the hallway, Blue—somebody snapped my remote and ran this way!',
      openDirection: 'Green storms down the hallway rattling lockers as Blue scrambles to explain.',
      escalateSpeaker: 'p2',
      escalateLine: 'Calm down, bro! You’re rattling every locker in school over a remote!',
      escalateDirection: 'Blue finally snaps, levitating desks and textbooks in a bright cyan surge!',
      clashSpeaker: 'p1',
      clashLine: 'Don’t tell the oldest one to calm down—or I go Angry Green on YOU too!',
      clashDirection: 'Fluorescent lights flicker as Green charges straight into Blue’s TK wave!',
      staging: 'hallway_tk_lockers',
    },
    // Ep 3: Found the Real Culprit (Brick Yard vs Red)
    {
      openSpeaker: 'p2',
      openLine: 'Looking for this battery cover, Green? Took it right off your coffee table!',
      openDirection: 'Red smirks near the chain-link fence as Green storms into the brick yard!',
      escalateSpeaker: 'p1',
      escalateLine: 'I KNEW IT! You broke into my house just to steal a remote cover?!',
      escalateDirection: 'Green cracks his knuckles in roaring rage while Red sparks crimson!',
      clashSpeaker: 'p2',
      clashLine: 'Hahaha—yep! Watching your veins pop is worth every second!',
      clashDirection: 'Curb dust explodes under Green’s stomp as Red dashes straight in!',
      staging: 'yard_fence_duel',
    },
    // Ep 4: Final Warning (Warm Room vs Black)
    {
      openSpeaker: 'p1',
      openLine: 'Right, got the battery cover back—wait a second... BLACK, ARE YOU STILL ON MY COUCH?!',
      openDirection: 'Green marches past the tilted HOUSE RULES poster pointing straight at Black.',
      escalateSpeaker: 'p2',
      escalateLine: 'Bro, I was holding down the couch. Also you’re standing right in front of the TV.',
      escalateDirection: 'Black leans back on the sofa unimpressed before rising slowly to his feet.',
      clashSpeaker: 'p1',
      clashLine: 'HOLY COLOUR WHEEL! No games for a whole MONTH—get up and face me!',
      clashDirection: 'Green ignites his Angry aura as Black whips steel out in response!',
      staging: 'warm_door_rules',
    },
  ],
  blue: [
    // Ep 1: Indoor Voices (Warm Room vs Orange)
    {
      openSpeaker: 'p1',
      openLine: 'Orange, please—my Guidelines book says no jumping on the sofa!',
      openDirection: 'Blue hurries toward the couch rubbing his forehead while Orange hops nonstop.',
      escalateSpeaker: 'p2',
      escalateLine: 'Womp womp, Blue! You’re not Green, you can’t tell me what to do!',
      escalateDirection: 'Orange springs high off the cushions as Blue’s hands start glowing faint cyan.',
      clashSpeaker: 'p1',
      clashLine: 'Deep breath... keep it PG... nope, get down from there RIGHT NOW!',
      clashDirection: 'Blue snaps into a glowing mind-pulse stance as Orange grins and dives in!',
      staging: 'warm_couch_intrude',
    },
    // Ep 2: Hallway Etiquette (School Hallway vs White)
    {
      openSpeaker: 'p1',
      openLine: 'Wait—you’re not even a student here! You can’t bring a sword into school!',
      openDirection: 'Blue steps out waving frantically as White stands calmly by the lockers.',
      escalateSpeaker: 'p2',
      escalateLine: 'Relax, I’m only here to knock Black’s favourite backup out of commission.',
      escalateDirection: 'White draws steel with cold poise as hallway lights begin to flicker!',
      clashSpeaker: 'p1',
      clashLine: 'Oh, brilliant—another villain ambush. I’m way too British for this!',
      clashDirection: 'Fluorescent bulbs flicker as Blue raises a cyan barrier against White’s lunge!',
      staging: 'hallway_patrol',
    },
    // Ep 3: Stop Shouting! (Warm Room vs Green)
    {
      openSpeaker: 'p2',
      openLine: 'Nobody touches the TV for a month—as I am the oldest, that’s final!',
      openDirection: 'Green slams the bedroom door and jabs a finger toward the HOUSE RULES wall.',
      escalateSpeaker: 'p1',
      escalateLine: 'Green, I clean up after everyone here and you’re banning ME too?!',
      escalateDirection: 'Blue rises off the floor in cyan fury, rattling the chess table and poster!',
      clashSpeaker: 'p2',
      clashLine: 'You raising your voice at me in MY house?! Let’s see what you’ve got!',
      clashDirection: 'Green roars forward as Blue unleashes a full-room telekinetic shockwave!',
      staging: 'warm_door_rules',
    },
    // Ep 4: Last Straw (Brick Yard vs Red)
    {
      openSpeaker: 'p2',
      openLine: 'Aw, look at Blue waving his little kid-friendly rulebook! Oops—ripped it!',
      openDirection: 'Red grins by the chain-link fence as Blue hurries into the brick yard.',
      escalateSpeaker: 'p1',
      escalateLine: 'You... you just shredded my Guidelines for a Kid-Friendly Cartoon?!',
      escalateDirection: 'Blue’s aura erupts into blazing cyan as the chain-link fence shivers!',
      clashSpeaker: 'p2',
      clashLine: 'Hahaha, YES! Come on, Crashout Blue—show me what happens when you snap!',
      clashDirection: 'Cyan energy flares across the concrete as Red lunges to intercept!',
      staging: 'yard_fence_duel',
    },
    // Ep 5: No More Mr. Nice Guy (Bright Sky vs Black)
    {
      openSpeaker: 'p1',
      openLine: 'Every sword fight, every mess, every migraine—SHUT UP AND FIGHT ME, BLACK!!',
      openDirection: 'Blue marches out into the open grass with glowing hands as wind kicks up.',
      escalateSpeaker: 'p2',
      escalateLine: 'Whoa, chill bro—why am I catching strays for Red ripping your book?!',
      escalateDirection: 'Black steps back half a pace and draws steel while Blue levitates high!',
      clashSpeaker: 'p1',
      clashLine: 'BECAUSE YOU NEVER LISTEN UNTIL I THROW SOMEBODY THROUGH THE CLOUDS!!',
      clashDirection: 'Wind and cyan rings swirl together as Blue and Black crash head-on!',
      staging: 'sky_high_noon',
    },
  ],
  orange: [
    // Ep 1: My Turn on the Controller (Warm Room vs Black)
    {
      openSpeaker: 'p1',
      openLine: 'Black! My turn on Stickman Land—you’ve been hogging the sofa all day!',
      openDirection: 'Orange zooms down the living room stairs bouncing off the couch cushions!',
      escalateSpeaker: 'p2',
      escalateLine: 'No chance, Orange. Go play chess or bother Green—Player One is mine.',
      escalateDirection: 'Black shrugs lazily and twirls a Jail-Orb as Orange bounces impatiently.',
      clashSpeaker: 'p1',
      clashLine: 'Fine! Beat me right now or I’m snitching about the Wotsit crumbs!',
      clashDirection: 'Orange springs high into the air as Black flicks out his bonded blade!',
      staging: 'warm_couch_intrude',
    },
    // Ep 2: Not Grounded Today! (Warm Room vs Green)
    {
      openSpeaker: 'p1',
      openLine: 'Green, it’s literally three in the afternoon! I’m NOT going to bed!',
      openDirection: 'Orange hops proudly in front of HOUSE RULES just as the left door blasts open!',
      escalateSpeaker: 'p2',
      escalateLine: 'You backtalked the oldest brother—bedtime just moved up to RIGHT NOW!',
      escalateDirection: 'Green stomps out in blazing Angry Green fury, rattling every prop in sight!',
      clashSpeaker: 'p1',
      clashLine: 'You’re huge and slow! Good luck catching me when I hop off the couch!',
      clashDirection: 'Orange leaps sky-high straight toward Angry Green’s roaring stance!',
      staging: 'warm_door_rules',
    },
    // Ep 3: Speed vs. Skill (Brick Yard vs White)
    {
      openSpeaker: 'p1',
      openLine: 'Uh—hi? Why are you blocking the brick yard staring at me like a creep?!',
      openDirection: 'Orange zips across the brick yard, kicking up curb dust beside the fence.',
      escalateSpeaker: 'p2',
      escalateLine: 'Bwahaha—just testing my edge on Black’s loud little brother first.',
      escalateDirection: 'White shakes his head slightly and raises his steel in a cold salute.',
      clashSpeaker: 'p1',
      clashLine: 'HOW AM I EVEN A THREAT, I’M ONLY ELEVEN?! Stay back, weirdo!',
      clashDirection: 'The chain-link fence trembles as Orange rockets at White’s ready steel!',
      staging: 'yard_fence_duel',
    },
    // Ep 4: Nobody Bullies the Kid! (Bright Sky vs Red)
    {
      openSpeaker: 'p2',
      openLine: 'Wait—hold on! How did the powerless eleven-year-old make it to the finale?!',
      openDirection: 'Red drops onto the grass looking genuinely baffled while Orange hops smugly!',
      escalateSpeaker: 'p1',
      escalateLine: 'No sword, no magic, nothing for you to copy—are you stupid, Red?!',
      escalateDirection: 'Orange celebrates mid-hop while Red sparks frantically trying to scan a power.',
      clashSpeaker: 'p2',
      clashLine: 'Oh, you little snitch! I don’t need a stolen power to flatten YOU!',
      clashDirection: 'A bright breeze sweeps the field as Orange and Red launch into the finale!',
      staging: 'sky_ambush_drop',
    },
  ],
  white: [
    // Ep 1: Reading Chaos (Brick Yard vs Orange)
    {
      openSpeaker: 'p1',
      openLine: 'First target spotted. Let’s see how long Black’s loud little brother lasts.',
      openDirection: 'White stands poised beside the chain-link fence as Orange skids into view.',
      escalateSpeaker: 'p2',
      escalateLine: 'Hey! Why are you pulling a sword on an eleven-year-old?! I’m telling Green!',
      escalateDirection: 'Orange bounces eagerly along the brick wall while White tilts his head coolly.',
      clashSpeaker: 'p1',
      clashLine: 'Run your mouth all you want—you won’t even land a scratch on me.',
      clashDirection: 'White executes a sharp blade salute as Orange springs into battle!',
      staging: 'yard_fence_duel',
    },
    // Ep 2: Control Under Pressure (School Hallway vs Blue)
    {
      openSpeaker: 'p1',
      openLine: 'Class dismissed, Blue. Didn’t think we’d leave you standing around unguarded, did you?',
      openDirection: 'White walks calmly from Room 104 while Blue hovers nervously by the lockers.',
      escalateSpeaker: 'p2',
      escalateLine: 'Wh-what?! I was literally heading to class—get out of this corridor, White!',
      escalateDirection: 'Blue snaps, raising orbiting textbooks and flickering the hallway lights!',
      clashSpeaker: 'p1',
      clashLine: 'How touching. Let’s see if your telekinesis holds up when you’re alone.',
      clashDirection: 'White’s blade glints cyan as he dashes into Blue’s telekinetic storm!',
      staging: 'hallway_tk_lockers',
    },
    // Ep 3: Calm vs. Fury (Warm Room vs Green)
    {
      openSpeaker: 'p1',
      openLine: 'House Rules framed on the wall... cute. Let’s see how fast the oldest brother snaps.',
      openDirection: 'White strolls cleanly past the couch just as Green throws the door wide open!',
      escalateSpeaker: 'p2',
      escalateLine: 'YOU CUT A HOLE IN MY HOUSE?! Nobody walks in here acting smug like that!',
      escalateDirection: 'Green stomps furiously, tilting HOUSE RULES and bouncing the chess pieces!',
      clashSpeaker: 'p1',
      clashLine: 'Predictable as ever. Charge straight into my blade, Angry Green.',
      clashDirection: 'White glides into a crisp counter-stance against Green’s roaring charge!',
      staging: 'warm_door_rules',
    },
    // Ep 4: Cutting Through Tricks (Brick Yard vs Red)
    {
      openSpeaker: 'p2',
      openLine: 'Oh great, dramatic fence lighting! Missed your glorious leader, White?',
      openDirection: 'Red blink-dashes into the brick yard grinning as White slowly draws steel.',
      escalateSpeaker: 'p1',
      escalateLine: 'Your reckless stunts keep ruining my setups, Red. Let’s settle who runs this.',
      escalateDirection: 'White holds a razor-steady blade salute while Red sparks with crimson claws.',
      clashSpeaker: 'p2',
      clashLine: 'Hahaha, bold talk! Watch me steal your fancy counter right off your blade!',
      clashDirection: 'The chain-link fence rattles as Red lunges straight at White’s steel!',
      staging: 'yard_fence_duel',
    },
    // Ep 5: True Duelist (Bright Sky vs Black)
    {
      openSpeaker: 'p1',
      openLine: 'Right on schedule, Black. You walked straight out here without checking who’s left standing?',
      openDirection: 'White steps calmly into the open grass as Black arrives outside the fence.',
      escalateSpeaker: 'p2',
      escalateLine: 'Bro, you set up a whole dramatic field trap just for a 1v1? Womp womp.',
      escalateDirection: 'Black grins smugly, twirling his Jail-Orb before drawing his bonded blade.',
      clashSpeaker: 'p1',
      clashLine: 'Bwahaha—laugh while you still can. Let’s finish this cleanly.',
      clashDirection: 'Wind rushes through the park trees as both bladesmen collide center-stage!',
      staging: 'sky_high_noon',
    },
  ],
};

// Dedicated 6-act narrative specs for Ensemble Story ("One Chaotic Afternoon")
const ENSEMBLE_STAGE_SPECS: EpisodeNarrativeSpec[] = [
  // Act 1: Remote Rumble (Warm Room — Orange vs Black)
  {
    openSpeaker: 'p1',
    openLine: 'Hand over the TV remote, Black—you’ve watched nothing for an hour!',
    openDirection: 'Orange zips down the stairs toward Black lounging lazily on the orange sofa.',
    escalateSpeaker: 'p2',
    escalateLine: 'No way, kid. You flip channels every three seconds and give me a headache.',
    escalateDirection: 'Black shrugs with a smirk while Orange bounces indignantly by the chessboard.',
    clashSpeaker: 'p1',
    clashLine: 'Fine—two rounds for the remote! Try not to cry when I win!',
    clashDirection: 'Orange springs forward as Black hops off the couch and flicks out steel!',
    staging: 'warm_couch_intrude',
  },
  // Act 2: Living Room Lockdown (Warm Room — Green vs Orange)
  {
    openSpeaker: 'p1',
    openLine: 'WHAT IS ALL THAT SHOUTING?! Who is wrestling over MY TV remote?!',
    openDirection: 'Green bursts through the STAY OUT door, rattling the HOUSE RULES frame!',
    escalateSpeaker: 'p2',
    escalateLine: 'Black started it! He wouldn’t share—why are you always blaming ME?!',
    escalateDirection: 'Orange hops back nervously past the chess table while Green fumes.',
    clashSpeaker: 'p1',
    clashLine: 'I don’t care who started it—no TV, no games for a week! Out!',
    clashDirection: 'Green charges across the rug as Orange springs into a frantic dodge!',
    staging: 'warm_door_rules',
  },
  // Act 3: Hallway Rampage (School Hallway — Blue vs Green)
  {
    openSpeaker: 'p1',
    openLine: 'Hold on—why is the hallway shaking?! Wait, GREEN, what are you doing at school?!',
    openDirection: 'Blue steps out beside Room 104 waving frantically as Green storms down the hall!',
    escalateSpeaker: 'p2',
    escalateLine: 'Stay out of this, Blue! Nobody in that house respects House Rules anymore!',
    escalateDirection: 'Lockers rattle under Green’s stomp as textbooks lift into cyan orbit around Blue!',
    clashSpeaker: 'p1',
    clashLine: 'People are trying to have class! Calm down before I make you calm down!',
    clashDirection: 'Fluorescent bulbs flicker as Blue unleashes a mind wave against Green’s charge!',
    staging: 'hallway_tk_lockers',
  },
  // Act 4: Villain Hijack (School Hallway — Red vs Blue)
  {
    openSpeaker: 'p1',
    openLine: 'HAHA! Green already wore you out—perfect time to swipe that telekinesis!',
    openDirection: 'Red skids past Room 104 grinning as an exhausted Blue spins around!',
    escalateSpeaker: 'p2',
    escalateLine: 'Red?! Give me a break—I literally JUST stopped Green from wrecking Room 104!',
    escalateDirection: 'Blue snaps back into telekinetic hover while Red sparks with crimson power!',
    clashSpeaker: 'p1',
    clashLine: 'Sucks to be you, nerd! Hand over those mind waves right now!',
    clashDirection: 'Crimson sparks crash straight into Blue’s cyan rings down the corridor!',
    staging: 'hallway_tk_lockers',
  },
  // Act 5: Fence Intercept (Brick Yard — White vs Red)
  {
    openSpeaker: 'p1',
    openLine: 'You just dragged half the school straight to our meeting spot. What an idiot.',
    openDirection: 'White waits coldly by the chain-link fence as Red skids into the brick yard.',
    escalateSpeaker: 'p2',
    escalateLine: 'Chill out, White! It’s called improvising—I’m still 50 steps ahead!',
    escalateDirection: 'Red sparks defensively while White draws steel with icy irritation.',
    clashSpeaker: 'p1',
    clashLine: 'You blew my entire setup. Move out of my way before I cut you down myself.',
    clashDirection: 'The chain-link fence rattles as both villains collide center-yard!',
    staging: 'yard_fence_duel',
  },
  // Act 6: Settling the Afternoon (Bright Sky — Black vs Red)
  {
    openSpeaker: 'p1',
    openLine: 'Seriously? One argument over a TV remote turned into a whole season finale with Red?',
    openDirection: 'Black steps into the open grass twirling a Jail-Orb as Red drops from above!',
    escalateSpeaker: 'p2',
    escalateLine: 'Aw, poor buddy boy! Six fights, whole cast, open sky—try surviving my stolen powers!',
    escalateDirection: 'Wind whips the park trees as Red cackles and Black whips out his bonded sword!',
    clashSpeaker: 'p1',
    clashLine: 'Yeah, yeah, skip the speech. Let’s wrap this up before my Wotsits go stale.',
    clashDirection: 'Both rivals rocket into the final clash beneath the bright blue sky!',
    staging: 'sky_ambush_drop',
  },
];

/* ============================================================================
 * HELPER: BUILD VARIED 5-BEAT PRE-FIGHT CHOREOGRAPHY FOR REMAINING STORY EPISODES
 * ============================================================================ */

function buildArenaGroundedStoryScene(
  meta: StageCutsceneMeta,
  spec: EpisodeNarrativeSpec,
  a: ArenaAnchorMap
): CutsceneScript {
  const p1Prof = ACTING_PROFILES[meta.p1Id];
  const p2Prof = ACTING_PROFILES[meta.p2Id];
  const p1Name = FIGHTERS[meta.p1Id].name;
  const p2Name = FIGHTERS[meta.p2Id].name;

  // Determine grounded arena anchors & environmental beats per staging type
  const isWarmCouch = spec.staging === 'warm_couch_intrude';
  const isWarmDoor = spec.staging === 'warm_door_rules';
  const isWarmChess = spec.staging === 'warm_chess_flip';
  const isHallwayTk = spec.staging === 'hallway_tk_lockers';
  const isHallwayPatrol = spec.staging === 'hallway_patrol';
  const isYardFence = spec.staging === 'yard_fence_duel';
  const isSkyDrop = spec.staging === 'sky_ambush_drop';

  // Beat 1 staging: natural establishing movement tied to real landmarks
  const b1Env: CutsceneEnvEvent[] = [];
  const b2Env: CutsceneEnvEvent[] = [];
  const b3Env: CutsceneEnvEvent[] = [];
  const b4Env: CutsceneEnvEvent[] = [];
  const b5Env: CutsceneEnvEvent[] = [];

  if (isWarmCouch) {
    b1Env.push(
      { frame: 18, duration: 24, kind: 'couch_bounce', intensity: 0.9 },
      { frame: 55, duration: 22, kind: 'chess_rattle', intensity: 0.7 }
    );
    b2Env.push({ frame: 14, duration: 24, kind: 'couch_bounce', intensity: 1.0 });
    b3Env.push({ frame: 20, duration: 28, kind: 'chess_rattle', intensity: 1.0 });
    b4Env.push({ frame: 16, duration: 24, kind: 'ground_dust', x: 60, intensity: 1.0 });
    b5Env.push({ frame: 12, duration: 24, kind: 'chess_rattle', intensity: 0.9 });
  } else if (isWarmDoor) {
    b1Env.push(
      { frame: 20, duration: 30, kind: 'door_slam_left', intensity: 1.15 },
      { frame: 24, duration: 34, kind: 'house_rules_tilt', intensity: 0.9 }
    );
    b2Env.push(
      { frame: 18, duration: 32, kind: 'house_rules_tilt', intensity: 1.2 },
      { frame: 22, duration: 24, kind: 'couch_bounce', intensity: 0.9 }
    );
    b3Env.push({ frame: 16, duration: 30, kind: 'chess_rattle', intensity: 1.15 });
    b4Env.push(
      { frame: 14, duration: 34, kind: 'house_rules_tilt', intensity: 1.35 },
      { frame: 18, duration: 24, kind: 'ground_dust', x: -120, intensity: 1.2 }
    );
    b5Env.push({ frame: 12, duration: 28, kind: 'house_rules_tilt', intensity: 1.35 });
  } else if (isWarmChess) {
    b1Env.push(
      { frame: 16, duration: 26, kind: 'door_slam_left', intensity: 0.95 },
      { frame: 54, duration: 32, kind: 'chess_rattle', intensity: 1.25 }
    );
    b2Env.push({ frame: 20, duration: 26, kind: 'couch_bounce', intensity: 1.0 });
    b3Env.push({ frame: 18, duration: 30, kind: 'chess_rattle', intensity: 1.1 });
    b4Env.push({ frame: 16, duration: 24, kind: 'house_rules_tilt', intensity: 0.9 });
    b5Env.push({ frame: 12, duration: 26, kind: 'chess_rattle', intensity: 1.1 });
  } else if (isHallwayTk) {
    b1Env.push(
      { frame: 16, duration: 26, kind: 'door_slam_left', intensity: 0.9 },
      { frame: 52, duration: 36, kind: 'locker_rattle', intensity: 0.85 }
    );
    b2Env.push(
      { frame: 12, duration: 150, kind: 'tk_textbooks', intensity: 0.85 },
      { frame: 28, duration: 30, kind: 'locker_rattle', intensity: 1.0 }
    );
    b3Env.push(
      { frame: 0, duration: 165, kind: 'tk_textbooks', intensity: 1.2 },
      { frame: 18, duration: 32, kind: 'desk_hop', intensity: 1.0 },
      { frame: 20, duration: 36, kind: 'light_flicker', intensity: 1.0 }
    );
    b4Env.push(
      { frame: 0, duration: 140, kind: 'tk_textbooks', intensity: 1.0 },
      { frame: 18, duration: 30, kind: 'locker_rattle', intensity: 1.1 }
    );
    b5Env.push(
      { frame: 0, duration: 130, kind: 'tk_textbooks', intensity: 0.95 },
      { frame: 10, duration: 28, kind: 'light_flicker', intensity: 1.0 }
    );
  } else if (isHallwayPatrol) {
    b1Env.push(
      { frame: 16, duration: 26, kind: 'door_slam_left', intensity: 1.0 },
      { frame: 60, duration: 24, kind: 'ground_dust', x: -165, intensity: 0.9 }
    );
    b2Env.push({ frame: 22, duration: 28, kind: 'locker_rattle', intensity: 0.9 });
    b3Env.push({ frame: 18, duration: 26, kind: 'desk_hop', intensity: 0.85 });
    b4Env.push({ frame: 16, duration: 30, kind: 'locker_rattle', intensity: 1.1 });
    b5Env.push({ frame: 12, duration: 26, kind: 'light_flicker', intensity: 1.0 });
  } else if (isYardFence) {
    b1Env.push(
      { frame: 32, duration: 24, kind: 'ground_dust', x: -180, intensity: 0.9 },
      { frame: 64, duration: 28, kind: 'fence_rattle', intensity: 0.7 }
    );
    b2Env.push({ frame: 24, duration: 28, kind: 'fence_rattle', intensity: 0.9 });
    b3Env.push(
      { frame: 18, duration: 34, kind: 'fence_rattle', intensity: 1.2 },
      { frame: 20, duration: 24, kind: 'ground_dust', x: 150, intensity: 1.0 }
    );
    b4Env.push({ frame: 16, duration: 28, kind: 'fence_rattle', intensity: 1.0 });
    b5Env.push(
      { frame: 12, duration: 32, kind: 'fence_rattle', intensity: 1.25 },
      { frame: 14, duration: 24, kind: 'ground_dust', x: 0, intensity: 1.1 }
    );
  } else {
    // Bright Sky open field (ambush drop or high noon)
    b1Env.push(
      { frame: 12, duration: 90, kind: 'wind_gust', intensity: 1.0 },
      { frame: 46, duration: 24, kind: 'ground_dust', x: isSkyDrop ? 185 : -170, intensity: 1.1 }
    );
    b2Env.push({ frame: 24, duration: 80, kind: 'wind_gust', intensity: 0.85 });
    b3Env.push(
      { frame: 16, duration: 85, kind: 'wind_gust', intensity: 1.2 },
      { frame: 20, duration: 24, kind: 'ground_dust', x: 135, intensity: 1.0 }
    );
    b4Env.push({ frame: 14, duration: 80, kind: 'wind_gust', intensity: 1.0 });
    b5Env.push(
      { frame: 10, duration: 90, kind: 'wind_gust', intensity: 1.3 },
      { frame: 14, duration: 24, kind: 'ground_dust', x: 0, intensity: 1.2 }
    );
  }

  // Beat 1 actor choreography (multi-segment, arena-grounded!)
  const p1B1: CutsceneActionSegment[] = isWarmCouch && meta.p1Id === 'black'
    ? [
        {
          startFrame: 0,
          endFrame: 78,
          fromX: a.couchCenterX,
          toX: a.couchCenterX,
          fromY: a.couchSeatY,
          toY: a.couchSeatY,
          facing: 1,
          pose: 'sit_couch',
          emotion: 'smug',
        },
        {
          startFrame: 78,
          endFrame: 165,
          fromX: a.couchCenterX,
          toX: a.couchCenterX,
          fromY: a.couchSeatY,
          toY: a.couchSeatY,
          facing: 1,
          pose: 'look_over_shoulder',
          emotion: 'unimpressed',
          popup: 'question',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 66,
          fromX: isWarmDoor ? a.doorLeftX : isHallwayTk || isHallwayPatrol ? a.door104X : a.entryLeftX,
          toX: a.centerLeftX - 30,
          facing: 1,
          pose: p1Prof.entryPose,
          emotion: p1Prof.defaultEmotion,
          ease: 'easeOut',
          hopCount: meta.p1Id === 'orange' ? 2 : 0,
          jumpHeight: meta.p1Id === 'orange' ? 56 : 0,
          spawnAfterimages: meta.p1Id === 'red' || meta.p1Id === 'black',
        },
        {
          startFrame: 66,
          endFrame: 102,
          fromX: a.centerLeftX - 30,
          toX: a.centerLeftX - 18,
          facing: 1,
          pose: meta.p1Id === 'orange' || meta.p1Id === 'red' ? 'skid_stop' : 'turn_look',
          emotion: p1Prof.defaultEmotion,
        },
        {
          startFrame: 102,
          endFrame: 165,
          fromX: a.centerLeftX - 18,
          toX: a.centerLeftX - 18,
          facing: 1,
          pose: p1Prof.entrySettle,
          emotion: spec.openSpeaker === 'p1' ? p1Prof.challengeEmotion : p1Prof.defaultEmotion,
          popup: spec.openSpeaker === 'p1' ? 'spark' : 'none',
        },
      ];

  const p2B1: CutsceneActionSegment[] = isSkyDrop
    ? [
        {
          startFrame: 0,
          endFrame: 44,
          fromX: a.centerRightX + 35,
          toX: a.centerRightX + 35,
          fromY: -260,
          toY: 0,
          facing: -1,
          pose: 'dramatic_drop',
          emotion: 'smug',
          ease: 'easeOut',
        },
        {
          startFrame: 44,
          endFrame: 76,
          fromX: a.centerRightX + 35,
          toX: a.centerRightX + 35,
          facing: -1,
          pose: 'land_crouch',
          emotion: 'smug',
        },
        {
          startFrame: 76,
          endFrame: 165,
          fromX: a.centerRightX + 35,
          toX: a.centerRightX + 18,
          facing: -1,
          pose: p2Prof.entrySettle,
          emotion: p2Prof.challengeEmotion,
          popup: 'star',
        },
      ]
    : isYardFence && meta.p2Id === 'white'
      ? [
          {
            startFrame: 0,
            endFrame: 74,
            fromX: a.fenceRightX - 32,
            toX: a.fenceRightX - 32,
            facing: -1,
            pose: 'cross_arms',
            emotion: 'unimpressed',
          },
          {
            startFrame: 74,
            endFrame: 122,
            fromX: a.fenceRightX - 32,
            toX: a.centerRightX + 28,
            facing: -1,
            pose: 'walk',
            emotion: 'unimpressed',
          },
          {
            startFrame: 122,
            endFrame: 165,
            fromX: a.centerRightX + 28,
            toX: a.centerRightX + 28,
            facing: -1,
            pose: 'unimpressed_stare',
            emotion: 'unimpressed',
          },
        ]
      : isWarmCouch && meta.p2Id === 'orange'
        ? [
            {
              startFrame: 0,
              endFrame: 52,
              fromX: a.stairsStepX,
              toX: a.stairsBaseX - 18,
              fromY: a.stairsStepY,
              toY: 0,
              facing: -1,
              pose: 'jump',
              emotion: 'excited',
              jumpHeight: 46,
            },
            {
              startFrame: 52,
              endFrame: 118,
              fromX: a.stairsBaseX - 18,
              toX: a.centerRightX + 15,
              facing: -1,
              pose: 'jump',
              emotion: 'excited',
              hopCount: 2,
              jumpHeight: 54,
            },
            {
              startFrame: 118,
              endFrame: 165,
              fromX: a.centerRightX + 15,
              toX: a.centerRightX + 15,
              facing: -1,
              pose: 'point_accuse',
              emotion: 'excited',
              popup: 'alert',
            },
          ]
        : [
            {
              startFrame: 0,
              endFrame: 70,
              fromX: isHallwayTk || isHallwayPatrol ? a.door105X : a.entryRightX,
              toX: a.centerRightX + 24,
              facing: -1,
              pose: p2Prof.entryPose,
              emotion: p2Prof.defaultEmotion,
              ease: 'easeOut',
              hopCount: meta.p2Id === 'orange' ? 2 : 0,
              jumpHeight: meta.p2Id === 'orange' ? 54 : 0,
              spawnAfterimages: meta.p2Id === 'red' || meta.p2Id === 'black',
            },
            {
              startFrame: 70,
              endFrame: 165,
              fromX: a.centerRightX + 24,
              toX: a.centerRightX + 18,
              facing: -1,
              pose: p2Prof.entrySettle,
              emotion: meta.isBoss ? 'angry' : p2Prof.defaultEmotion,
              popup: meta.isBoss ? 'alert' : 'none',
            },
          ];

  const p1B1EndX = p1B1[p1B1.length - 1].toX;
  const p1B1EndY = p1B1[p1B1.length - 1].toY ?? 0;
  const p2B1EndX = p2B1[p2B1.length - 1].toX;

  // Beat 2: P1 delivers introP1Line with physical acting + P2 reacts continuously!
  const p1B2: CutsceneActionSegment[] =
    p1B1EndY < -5
      ? [
          {
            startFrame: 0,
            endFrame: 34,
            fromX: p1B1EndX,
            toX: a.centerLeftX - 24,
            fromY: p1B1EndY,
            toY: 0,
            facing: 1,
            pose: 'stand_up',
            emotion: p1Prof.challengeEmotion,
          },
          {
            startFrame: 34,
            endFrame: 86,
            fromX: a.centerLeftX - 24,
            toX: a.centerLeftX + 16,
            facing: 1,
            pose: 'walk',
            emotion: p1Prof.challengeEmotion,
          },
          {
            startFrame: 86,
            endFrame: 175,
            fromX: a.centerLeftX + 16,
            toX: a.centerLeftX + 16,
            facing: 1,
            pose: p1Prof.signaturePose,
            emotion: p1Prof.challengeEmotion,
            popup: 'spark',
            hopCount: meta.p1Id === 'orange' ? 2 : 0,
            jumpHeight: meta.p1Id === 'orange' ? 56 : 0,
          },
        ]
      : [
          {
            startFrame: 0,
            endFrame: 52,
            fromX: p1B1EndX,
            toX: a.centerLeftX + 22,
            facing: 1,
            pose: meta.p1Id === 'orange' ? 'jump' : 'walk',
            emotion: p1Prof.challengeEmotion,
            jumpHeight: meta.p1Id === 'orange' ? 58 : 0,
          },
          {
            startFrame: 52,
            endFrame: 118,
            fromX: a.centerLeftX + 22,
            toX: a.centerLeftX + 22,
            facing: 1,
            pose: p1Prof.signaturePose,
            emotion: p1Prof.challengeEmotion,
            popup: meta.p1Id === 'green' ? 'anger' : 'spark',
            glintAtFrame: meta.p1Id === 'white' || meta.p1Id === 'black' ? 14 : undefined,
          },
          {
            startFrame: 118,
            endFrame: 175,
            fromX: a.centerLeftX + 22,
            toX: a.centerLeftX + 22,
            facing: 1,
            pose: p1Prof.tauntPose,
            emotion: p1Prof.challengeEmotion,
          },
        ];

  const p2B2: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 46,
      fromX: p2B1EndX,
      toX: p2B1EndX,
      facing: -1,
      pose: p2Prof.idlePose,
      emotion: p2Prof.defaultEmotion,
    },
    {
      startFrame: 46,
      endFrame: 96,
      fromX: p2B1EndX,
      toX: p2B1EndX + 22,
      facing: -1,
      pose: meta.p2Id === 'white' ? 'unimpressed_stare' : 'shock_jolt',
      emotion: meta.p2Id === 'white' ? 'unimpressed' : 'shocked',
      popup: meta.p2Id === 'white' ? 'none' : 'question',
    },
    {
      startFrame: 96,
      endFrame: 175,
      fromX: p2B1EndX + 22,
      toX: p2B1EndX + 10,
      facing: -1,
      pose: p2Prof.frustratedPose,
      emotion: meta.p2Id === 'green' ? 'angry' : 'frustrated',
    },
  ];

  // Beat 3: P2 fires back with introP2Line & signature showoff + P1 reacts!
  const p2B3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 44,
      fromX: p2B1EndX + 10,
      toX: a.centerRightX - 24,
      facing: -1,
      pose: meta.p2Id === 'red' ? 'dash_in' : meta.p2Id === 'orange' ? 'jump' : 'walk',
      emotion: p2Prof.challengeEmotion,
      jumpHeight: meta.p2Id === 'orange' ? 62 : 0,
      spawnAfterimages: meta.p2Id === 'red',
    },
    {
      startFrame: 44,
      endFrame: 122,
      fromX: a.centerRightX - 24,
      toX: a.centerRightX - 24,
      facing: -1,
      pose: p2Prof.signaturePose,
      emotion: meta.isBoss || meta.p2Id === 'green' ? 'angry' : p2Prof.challengeEmotion,
      popup: meta.p2Id === 'green' ? 'anger' : meta.p2Id === 'red' ? 'star' : 'spark',
      hopCount: meta.p2Id === 'orange' ? 2 : 0,
      jumpHeight: meta.p2Id === 'orange' ? 56 : 0,
    },
    {
      startFrame: 122,
      endFrame: 180,
      fromX: a.centerRightX - 24,
      toX: a.centerRightX - 24,
      facing: -1,
      pose: p2Prof.tauntPose,
      emotion: meta.p2Id === 'green' ? 'angry' : p2Prof.challengeEmotion,
    },
  ];

  const p1B3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 56,
      fromX: a.centerLeftX + 22,
      toX: a.centerLeftX - 8,
      facing: 1,
      pose: meta.p1Id === 'white' ? 'step_back' : 'recoil',
      emotion: meta.p1Id === 'white' ? 'unimpressed' : 'shocked',
      popup: 'alert',
    },
    {
      startFrame: 56,
      endFrame: 120,
      fromX: a.centerLeftX - 8,
      toX: a.centerLeftX - 8,
      facing: 1,
      pose: meta.p1Id === 'black' || meta.p1Id === 'blue' ? 'facepalm' : 'shrug',
      emotion: meta.p1Id === 'green' ? 'angry' : 'unimpressed',
    },
    {
      startFrame: 120,
      endFrame: 180,
      fromX: a.centerLeftX - 8,
      toX: a.centerLeftX - 4,
      facing: 1,
      pose: p1Prof.smugPose,
      emotion: p1Prof.challengeEmotion,
    },
  ];

  // Beat 4: Escalation & comedy / tension beat before the clash
  const p1B4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 78,
      fromX: a.centerLeftX - 4,
      toX: a.centerLeftX + 14,
      facing: 1,
      pose: spec.escalateSpeaker === 'p1' ? p1Prof.tauntPose : p1Prof.frustratedPose,
      emotion: spec.escalateSpeaker === 'p1' ? p1Prof.challengeEmotion : 'frustrated',
      popup: spec.escalateSpeaker === 'p1' ? 'spark' : 'sweat',
    },
    {
      startFrame: 78,
      endFrame: 160,
      fromX: a.centerLeftX + 14,
      toX: a.centerLeftX + 24,
      facing: 1,
      pose: 'battle_stance',
      emotion: p1Prof.challengeEmotion,
    },
  ];

  const p2B4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 78,
      fromX: a.centerRightX - 24,
      toX: a.centerRightX - 18,
      facing: -1,
      pose: spec.escalateSpeaker === 'p2' ? p2Prof.signaturePose : p2Prof.frustratedPose,
      emotion: spec.escalateSpeaker === 'p2' ? p2Prof.challengeEmotion : 'angry',
      popup: spec.escalateSpeaker === 'p2' ? 'anger' : 'none',
      hopCount: meta.p2Id === 'orange' && spec.escalateSpeaker === 'p2' ? 2 : 0,
      jumpHeight: meta.p2Id === 'orange' ? 54 : 0,
    },
    {
      startFrame: 78,
      endFrame: 160,
      fromX: a.centerRightX - 18,
      toX: a.centerRightX - 28,
      facing: -1,
      pose: 'battle_stance',
      emotion: meta.p2Id === 'green' ? 'angry' : p2Prof.challengeEmotion,
    },
  ];

  // Vary dialogue pacing & camera rhythms per arena/episode so remaining stories feel distinct too
  const pacingOffset = ((meta.stageNumber * 7 + meta.p1Id.charCodeAt(0)) % 3) * 8;
  const b1Dur = 152 + pacingOffset;
  const b2Dur = 166 + (meta.p1Id === 'white' ? -8 : pacingOffset * 0.5);
  const b3Dur = 172 + (meta.p2Id === 'green' ? 6 : 0);
  const b4Dur = 148 + (spec.escalateSpeaker === 'p2' ? 8 : 0);
  const b5Dur = 138;

  const b2Direction =
    meta.p1Id === 'green'
      ? `Green storms forward pointing furiously while ${p2Name} braces for impact.`
      : meta.p1Id === 'red'
        ? `Red grins wide and darts closer with crimson mischief while ${p2Name} tenses up.`
        : meta.p1Id === 'blue'
          ? `Blue steps up with glowing cyan hands as ${p2Name} reacts to the rising static.`
          : meta.p1Id === 'white'
            ? `White glides forward with cold calculation while ${p2Name} eyes his blade.`
            : `${p1Name} strides forward mid-sentence while ${p2Name} reacts!`;

  const b3Direction = meta.isBoss
    ? `${meta.bossTitle || p2Name} surges with unmistakable boss intensity across the arena!`
    : meta.p2Id === 'blue'
      ? `Blue snaps into telekinetic focus, sending nearby props humming in cyan rings!`
      : meta.p2Id === 'green'
        ? `Green erupts with floor-shaking oldest-brother fury!`
        : meta.p2Id === 'black'
          ? `Black shrugs off the warning and whips out his bonded blade with a smirk!`
          : `${p2Name} fires back with signature flair as the stage rattles!`;

  // Beat 5: Climactic clash freeze-frame straight into FIGHT!
  const beats: CutsceneBeat[] = [
    {
      id: `${meta.p1Id}-s${meta.stageNumber}-b1`,
      speaker: spec.openSpeaker,
      line: spec.openLine,
      stageDirection: spec.openDirection,
      durationFrames: Math.round(b1Dur),
      cameraShot: isWarmDoor ? 'wide' : 'establishing',
      cameraTrack: isWarmDoor
        ? [
            { frame: 0, shot: 'establishing', offsetX: -90, lerp: 0.1 },
            { frame: 36, shot: 'whip_p1', lerp: 0.22 },
            { frame: 102, shot: 'medium_two', lerp: 0.11 },
          ]
        : [
            { frame: 0, shot: 'establishing', lerp: 0.09 },
            { frame: 68, shot: spec.openSpeaker === 'p1' ? 'follow_p1' : 'follow_p2', lerp: 0.12 },
            { frame: 114, shot: 'medium_two', lerp: 0.11 },
          ],
      envEvents: b1Env,
      fxEvents:
        meta.p1Id === 'red' || meta.p2Id === 'red'
          ? [{ frame: 20, duration: 36, kind: 'crimson_sparks' }]
          : undefined,
      p1Segments: p1B1,
      p2Segments: p2B1,
    },
    {
      id: `${meta.p1Id}-s${meta.stageNumber}-b2`,
      speaker: 'p1',
      line: meta.introP1Line,
      stageDirection: b2Direction,
      durationFrames: Math.round(b2Dur),
      cameraShot: 'focus_p1',
      cameraTrack:
        meta.p1Id === 'white'
          ? [
              { frame: 0, shot: 'medium_two', lerp: 0.11 },
              { frame: 64, shot: 'closeup_p1', lerp: 0.12 },
            ]
          : [
              { frame: 0, shot: 'follow_p1', lerp: 0.14 },
              { frame: 68, shot: 'focus_p1', lerp: 0.13 },
            ],
      envEvents: b2Env,
      fxEvents: [
        {
          frame: 54,
          duration: 36,
          kind: p1Prof.signatureFx ?? 'none',
          shakeFrames: meta.p1Id === 'green' ? 9 : 5,
          shakeIntensity: meta.p1Id === 'green' ? 8 : 5,
        },
      ],
      p1Segments: p1B2,
      p2Segments: p2B2,
    },
    {
      id: `${meta.p1Id}-s${meta.stageNumber}-b3`,
      speaker: 'p2',
      line: meta.introP2Line,
      stageDirection: b3Direction,
      durationFrames: Math.round(b3Dur),
      cameraShot: 'whip_p2',
      cameraTrack: [
        { frame: 0, shot: 'whip_p2', lerp: 0.24 },
        { frame: 74, shot: meta.isBoss || meta.p2Id === 'green' ? 'low_dramatic' : 'focus_p2', lerp: 0.12 },
      ],
      envEvents: b3Env,
      fxEvents: [
        {
          frame: 44,
          duration: 42,
          kind: p2Prof.signatureFx ?? 'none',
          shakeFrames: meta.isBoss ? 10 : 6,
          shakeIntensity: meta.isBoss ? 8 : 5,
          impactFlashFrames: meta.isBoss ? 2 : 0,
        },
      ],
      p1Segments: p1B3,
      p2Segments: p2B3,
    },
    {
      id: `${meta.p1Id}-s${meta.stageNumber}-b4`,
      speaker: spec.escalateSpeaker,
      line: spec.escalateLine,
      stageDirection: spec.escalateDirection,
      durationFrames: Math.round(b4Dur),
      cameraShot: 'medium_two',
      cameraTrack: [
        { frame: 0, shot: spec.escalateSpeaker === 'p1' ? 'focus_p1' : 'focus_p2', lerp: 0.13 },
        { frame: 78, shot: 'low_dramatic', lerp: 0.12 },
      ],
      envEvents: b4Env,
      p1Segments: p1B4,
      p2Segments: p2B4,
    },
    {
      id: `${meta.p1Id}-s${meta.stageNumber}-b5`,
      speaker: spec.clashSpeaker,
      line: spec.clashLine,
      stageDirection: spec.clashDirection,
      durationFrames: b5Dur,
      cameraShot: 'clash_zoom',
      cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.21 }],
      shakeFrames: 12,
      shakeIntensity: 9,
      impactFlashFrames: 2,
      freezePunchline: true,
      fx: meta.p1Id === 'white' || meta.p2Id === 'white' ? 'blade_clash' : 'speed_lines',
      envEvents: b5Env,
      p1Segments: [
        {
          startFrame: 0,
          endFrame: b5Dur,
          fromX: a.centerLeftX + 24,
          toX: -82,
          facing: 1,
          pose: 'clash_lunge',
          emotion: meta.p1Id === 'white' ? 'smug' : 'excited',
          popup: 'spark',
        },
      ],
      p2Segments: [
        {
          startFrame: 0,
          endFrame: b5Dur,
          fromX: a.centerRightX - 28,
          toX: 82,
          facing: -1,
          pose: 'clash_lunge',
          emotion: meta.p2Id === 'white' ? 'smug' : 'angry',
          popup: meta.p2Id === 'white' ? 'spark' : 'anger',
        },
      ],
    },
  ];

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats,
  };
}

/* ============================================================================
 * BOSS RUSH CHOREOGRAPHY — BESPOKE BOSS INTROS FOR ALL 6 POSSIBLE BOSSES
 * ============================================================================ */

interface BossRushBeatCopy {
  entranceLine: string;
  entranceDir: string;
  escalationLine: string;
  clashLine: string;
}

const BOSS_RUSH_COPY: Record<FighterId, BossRushBeatCopy> = {
  green: {
    entranceLine: 'Every door in this house stays shut until YOU learn some respect!',
    entranceDir: 'Angry Green blasts through the STAY OUT door, tilting HOUSE RULES off-kilter!',
    escalationLine: 'No games for a month, no excuses—the floorboards are already shaking!',
    clashLine: 'FACE FULL-POWER ANGRY GREEN RIGHT NOW!!',
  },
  blue: {
    entranceLine: 'I tried keeping this show PG—now the whole hallway is under lockdown!',
    entranceDir: 'Overdriven Blue levitates above the corridor as textbooks orbit in cyan rings!',
    escalationLine: 'You pushed me past my limit—watch this entire corridor lift off the ground!',
    clashLine: 'SHUT UP AND DEAL WITH FULL CRASHOUT BLUE!!',
  },
  white: {
    entranceLine: 'Bwahaha—don’t insult the laugh. Walk straight into my trap, why don’t you?',
    entranceDir: 'Crafty White steps away from the chain-link fence with a razor blade salute.',
    escalationLine: 'Three bosses left or none—I’ve already read every sloppy habit you have.',
    clashLine: 'Make one careless move and your gauntlet ends right here.',
  },
  red: {
    entranceLine: 'HAHAHA! Welcome to the final board—every stolen power is charged and ready!',
    entranceDir: 'Supreme Red drops from the sky in crimson sparks as wind whips the park trees!',
    escalationLine: 'Four bosses, zero mercy—you’re playing checkers, I’M PLAYING CHESS!',
    clashLine: 'CHECKMATE, BUDDY BOY—SHOW ME EVERYTHING YOU’VE GOT!!',
  },
  black: {
    entranceLine: 'Boss Rush? Womp womp. Let me speedrun your health bar so I can go back to my couch.',
    entranceDir: 'Shadow Black steps forward spinning a dark Jail-Orb before whipping out steel.',
    escalationLine: 'Skip the five-minute intro—I’m not dragging this out all afternoon.',
    clashLine: 'Alright, bet. Keep up or get folded right now.',
  },
  orange: {
    entranceLine: 'WAIT—I’M A BOSS?! I’m only eleven and nobody can even catch me!!',
    entranceDir: 'Turbo Orange rockets down the stairs hopping off every prop in the room!',
    escalationLine: 'Zero powers, zero brakes—and if I lose, I’m STILL telling Green!!',
    clashLine: 'BOSS-LEVEL LITTLE BROTHER COMING THROUGH!!',
  },
};

function buildBossRushPreFightScene(meta: StageCutsceneMeta, a: ArenaAnchorMap): CutsceneScript {
  const p1Prof = ACTING_PROFILES[meta.p1Id];
  const p2Prof = ACTING_PROFILES[meta.p2Id];
  const bossCopy = BOSS_RUSH_COPY[meta.p2Id];

  const envB1: CutsceneEnvEvent[] = [];
  const envB2: CutsceneEnvEvent[] = [];
  const envB3: CutsceneEnvEvent[] = [];

  if (meta.arenaTheme === 'warm_room') {
    envB1.push(
      { frame: 18, duration: 30, kind: 'door_slam_left', intensity: 1.2 },
      { frame: 22, duration: 36, kind: 'house_rules_tilt', intensity: 1.25 }
    );
    envB2.push(
      { frame: 16, duration: 34, kind: 'chess_rattle', intensity: 1.25 },
      { frame: 18, duration: 28, kind: 'couch_bounce', intensity: 1.1 }
    );
    envB3.push({ frame: 12, duration: 30, kind: 'house_rules_tilt', intensity: 1.4 });
  } else if (meta.arenaTheme === 'school_hallway') {
    envB1.push(
      { frame: 10, duration: 155, kind: 'tk_textbooks', intensity: 1.0 },
      { frame: 22, duration: 36, kind: 'locker_rattle', intensity: 1.1 }
    );
    envB2.push(
      { frame: 0, duration: 165, kind: 'tk_textbooks', intensity: 1.25 },
      { frame: 20, duration: 36, kind: 'light_flicker', intensity: 1.1 },
      { frame: 24, duration: 28, kind: 'desk_hop', intensity: 1.0 }
    );
    envB3.push({ frame: 0, duration: 140, kind: 'tk_textbooks', intensity: 1.1 });
  } else if (meta.arenaTheme === 'brick_yard') {
    envB1.push(
      { frame: 24, duration: 34, kind: 'fence_rattle', intensity: 1.1 },
      { frame: 30, duration: 24, kind: 'ground_dust', x: 180, intensity: 1.0 }
    );
    envB2.push({ frame: 18, duration: 34, kind: 'fence_rattle', intensity: 1.3 });
    envB3.push({ frame: 12, duration: 32, kind: 'fence_rattle', intensity: 1.25 });
  } else {
    envB1.push(
      { frame: 10, duration: 110, kind: 'wind_gust', intensity: 1.2 },
      { frame: 38, duration: 24, kind: 'ground_dust', x: 175, intensity: 1.2 }
    );
    envB2.push({ frame: 14, duration: 100, kind: 'wind_gust', intensity: 1.35 });
    envB3.push({ frame: 10, duration: 100, kind: 'wind_gust', intensity: 1.35 });
  }

  const isRedSkyBoss = meta.p2Id === 'red' && meta.arenaTheme === 'bright_sky';
  const isGreenRoomBoss = meta.p2Id === 'green' && meta.arenaTheme === 'warm_room';

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: `boss-${meta.stageNumber}-b1`,
        speaker: 'p2',
        speakerLabel: meta.bossTitle || FIGHTERS[meta.p2Id].name,
        line: bossCopy.entranceLine,
        stageDirection: bossCopy.entranceDir,
        durationFrames: 162,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', lerp: 0.1 },
          { frame: 48, shot: isRedSkyBoss ? 'whip_p2' : 'low_dramatic', lerp: 0.16 },
        ],
        envEvents: envB1,
        fxEvents: [
          {
            frame: 32,
            duration: 42,
            kind: p2Prof.signatureFx ?? 'rage_burst',
            shakeFrames: 10,
            shakeIntensity: 8,
            impactFlashFrames: 2,
          },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 66,
            fromX: isGreenRoomBoss ? a.centerLeftX + 18 : a.entryLeftX,
            toX: a.centerLeftX - 16,
            facing: 1,
            pose: isGreenRoomBoss ? 'step_back' : p1Prof.entryPose,
            emotion: isGreenRoomBoss ? 'shocked' : p1Prof.defaultEmotion,
            hopCount: !isGreenRoomBoss && meta.p1Id === 'orange' ? 2 : 0,
            jumpHeight: !isGreenRoomBoss && meta.p1Id === 'orange' ? 54 : 0,
          },
          {
            startFrame: 66,
            endFrame: 162,
            fromX: a.centerLeftX - 16,
            toX: a.centerLeftX - 10,
            facing: 1,
            pose: 'battle_stance',
            emotion: 'excited',
            popup: 'alert',
          },
        ],
        p2Segments: isGreenRoomBoss
          ? [
              {
                startFrame: 0,
                endFrame: 20,
                fromX: a.doorLeftX,
                toX: a.doorLeftX,
                facing: 1,
                pose: 'crouch',
                emotion: 'angry',
              },
              {
                startFrame: 20,
                endFrame: 76,
                fromX: a.doorLeftX,
                toX: 224,
                facing: 1,
                pose: 'run',
                emotion: 'angry',
                jumpHeight: 64,
                ease: 'easeOut',
              },
              {
                startFrame: 76,
                endFrame: 162,
                fromX: 224,
                toX: 214,
                facing: -1,
                pose: 'angry_transform',
                emotion: 'angry',
                popup: 'anger',
                propAction: 'angry_steam',
              },
            ]
          : isRedSkyBoss
            ? [
                {
                  startFrame: 0,
                  endFrame: 42,
                  fromX: a.centerRightX + 28,
                  toX: a.centerRightX + 28,
                  fromY: -265,
                  toY: 0,
                  facing: -1,
                  pose: 'dramatic_drop',
                  emotion: 'smug',
                },
                {
                  startFrame: 42,
                  endFrame: 74,
                  fromX: a.centerRightX + 28,
                  toX: a.centerRightX + 28,
                  facing: -1,
                  pose: 'land_crouch',
                  emotion: 'smug',
                },
                {
                  startFrame: 74,
                  endFrame: 162,
                  fromX: a.centerRightX + 28,
                  toX: a.centerRightX + 10,
                  facing: -1,
                  pose: 'laugh_cackle',
                  emotion: 'smug',
                  popup: 'star',
                  propAction: 'power_steal',
                },
              ]
            : [
                {
                  startFrame: 0,
                  endFrame: 46,
                  fromX: a.centerRightX + 28,
                  toX: a.centerRightX + 28,
                  fromY: meta.arenaTheme === 'bright_sky' ? -250 : 0,
                  toY: 0,
                  facing: -1,
                  pose: meta.arenaTheme === 'bright_sky' ? 'dramatic_drop' : p2Prof.entryPose,
                  emotion: 'angry',
                },
                {
                  startFrame: 46,
                  endFrame: 162,
                  fromX: a.centerRightX + 28,
                  toX: a.centerRightX + 10,
                  facing: -1,
                  pose: p2Prof.signaturePose,
                  emotion: meta.p2Id === 'red' ? 'smug' : 'angry',
                  popup: 'anger',
                },
              ],
      },
      {
        id: `boss-${meta.stageNumber}-b2`,
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection: isRedSkyBoss
          ? `Red zips mischievously behind ${FIGHTERS[meta.p1Id].name} with crimson afterimages before cackling back!`
          : `${FIGHTERS[meta.p1Id].name} stands ground against the boss pressure and fires back!`,
        durationFrames: 162,
        cameraShot: 'focus_p1',
        cameraTrack: [
          { frame: 0, shot: 'focus_p1', lerp: 0.14 },
          { frame: 80, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: envB2,
        fxEvents: [{ frame: 38, duration: 36, kind: p1Prof.signatureFx ?? 'none' }],
        p1Segments: isRedSkyBoss
          ? [
              {
                startFrame: 0,
                endFrame: 44,
                fromX: a.centerLeftX - 10,
                toX: a.centerLeftX + 16,
                facing: 1,
                pose: 'walk',
                emotion: p1Prof.challengeEmotion,
              },
              {
                startFrame: 44,
                endFrame: 108,
                fromX: a.centerLeftX + 16,
                toX: a.centerLeftX + 16,
                facing: -1,
                pose: 'look_over_shoulder',
                emotion: 'shocked',
                popup: 'question',
              },
              {
                startFrame: 108,
                endFrame: 162,
                fromX: a.centerLeftX + 16,
                toX: a.centerLeftX + 18,
                facing: 1,
                pose: p1Prof.signaturePose,
                emotion: p1Prof.challengeEmotion,
                popup: 'spark',
              },
            ]
          : [
              {
                startFrame: 0,
                endFrame: 44,
                fromX: a.centerLeftX - 10,
                toX: a.centerLeftX + 18,
                facing: 1,
                pose: 'walk',
                emotion: p1Prof.challengeEmotion,
              },
              {
                startFrame: 44,
                endFrame: 162,
                fromX: a.centerLeftX + 18,
                toX: a.centerLeftX + 18,
                facing: 1,
                pose: p1Prof.signaturePose,
                emotion: p1Prof.challengeEmotion,
                popup: 'spark',
              },
            ],
        p2Segments: isRedSkyBoss
          ? [
              {
                startFrame: 0,
                endFrame: 38,
                fromX: a.centerRightX + 10,
                toX: a.centerLeftX - 84,
                facing: -1,
                pose: 'dash_in',
                emotion: 'smug',
                spawnAfterimages: true,
                ease: 'snap',
              },
              {
                startFrame: 38,
                endFrame: 104,
                fromX: a.centerLeftX - 84,
                toX: a.centerLeftX - 84,
                facing: 1,
                pose: 'wave_hi',
                emotion: 'excited',
                popup: 'star',
                propAction: 'power_steal',
              },
              {
                startFrame: 104,
                endFrame: 162,
                fromX: a.centerLeftX - 84,
                toX: a.centerRightX - 12,
                facing: -1,
                pose: 'dash_in',
                emotion: 'smug',
                spawnAfterimages: true,
              },
            ]
          : [
              {
                startFrame: 0,
                endFrame: 84,
                fromX: isGreenRoomBoss ? 214 : a.centerRightX + 10,
                toX: isGreenRoomBoss ? 214 : a.centerRightX + 10,
                facing: -1,
                pose: p2Prof.tauntPose,
                emotion: meta.p2Id === 'white' ? 'unimpressed' : 'smug',
              },
              {
                startFrame: 84,
                endFrame: 162,
                fromX: isGreenRoomBoss ? 214 : a.centerRightX + 10,
                toX: isGreenRoomBoss ? 204 : a.centerRightX - 12,
                facing: -1,
                pose: p2Prof.signaturePose,
                emotion: 'angry',
                popup: 'anger',
              },
            ],
      },
      {
        id: `boss-${meta.stageNumber}-b3`,
        speaker: 'p2',
        speakerLabel: meta.bossTitle || FIGHTERS[meta.p2Id].name,
        line: meta.introP2Line,
        stageDirection: `${FIGHTERS[meta.p2Id].name} surges to full boss intensity!`,
        durationFrames: 162,
        cameraShot: 'whip_p2',
        cameraTrack: [
          { frame: 0, shot: 'whip_p2', lerp: 0.25 },
          { frame: 70, shot: 'closeup_p2', lerp: 0.13 },
        ],
        envEvents: envB2,
        fxEvents: [
          {
            frame: 18,
            duration: 45,
            kind: p2Prof.signatureFx ?? 'rage_burst',
            shakeFrames: 10,
            shakeIntensity: 9,
          },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 60,
            fromX: a.centerLeftX + 18,
            toX: a.centerLeftX - 4,
            facing: 1,
            pose: 'step_back',
            emotion: 'excited',
          },
          {
            startFrame: 60,
            endFrame: 162,
            fromX: a.centerLeftX - 4,
            toX: a.centerLeftX + 10,
            facing: 1,
            pose: 'battle_stance',
            emotion: 'excited',
            popup: 'spark',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 96,
            fromX: isGreenRoomBoss ? 204 : a.centerRightX - 12,
            toX: isGreenRoomBoss ? 196 : a.centerRightX - 24,
            facing: -1,
            pose: p2Prof.signaturePose,
            emotion: meta.p2Id === 'red' ? 'smug' : 'angry',
            popup: meta.p2Id === 'red' ? 'star' : 'anger',
          },
          {
            startFrame: 96,
            endFrame: 162,
            fromX: isGreenRoomBoss ? 196 : a.centerRightX - 24,
            toX: isGreenRoomBoss ? 196 : a.centerRightX - 24,
            facing: -1,
            pose: 'battle_stance',
            emotion: meta.p2Id === 'white' ? 'smug' : 'angry',
          },
        ],
      },
      {
        id: `boss-${meta.stageNumber}-b4`,
        speaker: 'p2',
        speakerLabel: meta.bossTitle || FIGHTERS[meta.p2Id].name,
        line: bossCopy.clashLine,
        stageDirection: 'BOSS CLASH! Both fighters collide in a dramatic speedline freeze-frame!',
        durationFrames: 140,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.22 }],
        shakeFrames: 12,
        shakeIntensity: 10,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'speed_lines',
        envEvents: envB3,
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 140,
            fromX: a.centerLeftX + 10,
            toX: -82,
            facing: 1,
            pose: 'clash_lunge',
            emotion: 'excited',
            popup: 'spark',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 140,
            fromX: a.centerRightX - 24,
            toX: 82,
            facing: -1,
            pose: 'clash_lunge',
            emotion: 'angry',
            popup: 'anger',
          },
        ],
      },
    ],
  };
}

/* ============================================================================
 * PUBLIC PRE-FIGHT & 3-BEAT POST-FIGHT BUILDERS
 * ============================================================================ */

export function buildStagePreFightCutscene(meta: StageCutsceneMeta): CutsceneScript {
  const anchors = getArenaAnchors(meta.arenaTheme);

  if (meta.variant === 'boss_rush') {
    return buildBossRushPreFightScene(meta, anchors);
  }

  const spec =
    meta.variant === 'ensemble_story'
      ? ENSEMBLE_STAGE_SPECS[Math.max(0, Math.min(ENSEMBLE_STAGE_SPECS.length - 1, meta.stageNumber - 1))]
      : STORY_STAGE_SPECS[meta.p1Id][
          Math.max(0, Math.min(STORY_STAGE_SPECS[meta.p1Id].length - 1, meta.stageNumber - 1))
        ];

  // 1. Flagship Black Ep. 2: Living room couch / STAY OUT door / HOUSE RULES episode!
  if (
    meta.variant !== 'ensemble_story' &&
    meta.p1Id === 'black' &&
    meta.stageNumber === 2 &&
    meta.arenaTheme === 'warm_room'
  ) {
    return buildBlackEp2CouchDoorScene(meta, anchors);
  }

  // 2. Flagship Black Ep. 3: School Hallway telekinetic textbook showpiece!
  if (
    meta.variant !== 'ensemble_story' &&
    meta.p1Id === 'black' &&
    meta.stageNumber === 3 &&
    meta.arenaTheme === 'school_hallway'
  ) {
    return buildBlackEp3HallwayTkScene(meta, spec, anchors);
  }

  // 3. White's composed Brick Yard steel encounters (all 7 Brick Yard bouts featuring White!)
  if (meta.arenaTheme === 'brick_yard' && (meta.p1Id === 'white' || meta.p2Id === 'white')) {
    return buildWhiteBrickYardScene(
      meta,
      spec,
      anchors,
      ACTING_PROFILES[meta.p1Id],
      ACTING_PROFILES[meta.p2Id]
    );
  }

  // 4. Red's mischievous Bright Sky ambush encounters!
  if (meta.arenaTheme === 'bright_sky' && (meta.p1Id === 'red' || meta.p2Id === 'red')) {
    return buildRedBrightSkyAmbushScene(
      meta,
      spec,
      anchors,
      ACTING_PROFILES[meta.p1Id],
      ACTING_PROFILES[meta.p2Id]
    );
  }

  // 5. Orange's lively comedic encounters in the Warm Room & School Hallway!
  if (
    (meta.p1Id === 'orange' || meta.p2Id === 'orange') &&
    (meta.arenaTheme === 'warm_room' || meta.arenaTheme === 'school_hallway')
  ) {
    return buildOrangeChaosScene(
      meta,
      spec,
      anchors,
      ACTING_PROFILES[meta.p1Id],
      ACTING_PROFILES[meta.p2Id]
    );
  }

  return buildArenaGroundedStoryScene(meta, spec, anchors);
}

const POST_DEFEAT_LINES: Record<FighterId, Record<FighterId, string>> = {
  black: {
    black: 'Alright, alright—clean copy. Next rematch is mine, bro.',
    orange: 'Ugh... fine, keep Player One! I’m STILL snitching on you to Green!',
    green: 'My floorboards... my House Rules... fine, take the round, you menace!',
    blue: 'Okay, okay, point taken! Let me set these textbooks down before anybody sees...',
    white: 'Tch... sloppy as ever, yet somehow you still slipped past my guard.',
    red: 'Ow! Rude! I was literally one second away from stealing that Jail-Orb!',
  },
  red: {
    black: 'Bro... you really got lucky with that cheap Power Steal. Don’t get used to it.',
    orange: 'Whoa, dizzy!! Okay, hollow-head wins—stay away from my snacks!',
    green: 'I cannot believe I just lost to Red in MY OWN living room!',
    blue: 'Ugh, my headache just doubled... please give my telekinesis back, Red!',
    white: 'Chaotic, loud... and infuriatingly effective. We don’t talk about this.',
    red: 'Hey, nobody steals MY evil monologue except ME!',
  },
  green: {
    black: 'Alright, alright, sword’s away! You didn’t have to dent the floorboards.',
    orange: 'Okay! Going upstairs! Stop shouting—I didn’t even swear!',
    green: 'Right... nobody saw that. House Rules still stand.',
    blue: 'Fine, Green! The hallway’s tidy! Can we PLEASE lower our voices now?!',
    white: 'Pure brute rage right through my counter... what an absolute nuisance.',
    red: 'Ow!! Note to self: never draw a moustache on Green’s poster again!',
  },
  blue: {
    black: 'Whoa—note taken. Do NOT push Blue past his limit.',
    orange: 'Okay, okay, I’m dizzy!! I’ll sit still—please don’t throw me through the roof!',
    green: 'Since WHEN can the quiet one toss me across my own living room?!',
    blue: 'Deep breaths... keep it PG... order restored.',
    white: 'Annoying... you’re actually dangerous once you stop panicking, Blue.',
    red: 'Hey! Hanging me upside-down is completely uncalled for, nerd!',
  },
  orange: {
    black: 'No way I just lost Player One to an eleven-year-old...',
    orange: 'Wait—we tied?! Womp womp!',
    green: 'Did Orange REALLY just hop over every punch I threw?!',
    blue: 'How do you have that much energy at this hour?!',
    white: 'Reckless, loud, zero powers... and somehow impossible to read. Ridiculous.',
    red: 'Wait, HOW did the kid with zero powers ruin my 50-step plan?!',
  },
  white: {
    black: 'Tch... alright, clean parry, White. Hate admitting it, you got me.',
    orange: 'Aw man, you blocked EVERY hit! Leave me alone, weirdo!',
    green: 'Ugh... fine! Your sneaky sword tricks beat my slam. Now get out of my house!',
    blue: 'You cut straight through my best wave... okay, I’m done!',
    white: 'Predictable—even against myself.',
    red: 'Ow! Fine, keep your smug little strategy! I’m still the leader, White!',
  },
};

const POST_WIN_LINES: Record<FighterId, { celebration: string; exit: string }> = {
  black: {
    celebration: 'Womp womp. Now hand me my controller and leave me alone.',
    exit: 'See ya next episode—I’m always the one cleaning up around here.',
  },
  red: {
    celebration: 'HAHAHA! Another fight wrecked—50 steps ahead, baby!',
    exit: 'Next target’s waiting! Try keeping up with a real villain!',
  },
  green: {
    celebration: 'And THAT is why I’m in charge—as I am the oldest!',
    exit: 'Now clean this mess up before I ban everyone for another month!',
  },
  blue: {
    celebration: 'Phew... okay, deep breath. Textbooks are back on the shelves.',
    exit: 'Honestly, why do I have to crash out before anybody listens to me?',
  },
  orange: {
    celebration: 'YES!! Beat you with ZERO powers! Womp womp!',
    exit: 'I’m only eleven and I STILL won—catch me if you can!',
  },
  white: {
    celebration: 'What an idiot. Walked straight into every single counter.',
    exit: 'One problem removed. On to the next piece of the plan.',
  },
};

export function buildStagePostFightCutscene(meta: StageCutsceneMeta): CutsceneScript {
  const p1Cfg = FIGHTERS[meta.p1Id];
  const p2Cfg = FIGHTERS[meta.p2Id];
  const p1Prof = ACTING_PROFILES[meta.p1Id];
  const p2Prof = ACTING_PROFILES[meta.p2Id];
  const anchors = getArenaAnchors(meta.arenaTheme);

  const defeatLine = POST_DEFEAT_LINES[meta.p1Id][meta.p2Id];
  const winCopy = POST_WIN_LINES[meta.p1Id];

  const targetFinalStage =
    meta.totalStages ??
    (meta.variant === 'boss_rush' ? 4 : meta.variant === 'ensemble_story' ? 6 : 5);
  const isFinalStage = meta.stageNumber >= targetFinalStage;

  const finaleTag =
    meta.variant === 'boss_rush'
      ? 'Boss Rush cleared!'
      : meta.variant === 'ensemble_story'
        ? 'All-Cast Story cleared!'
        : 'Route finale complete!';

  const exitLine = isFinalStage
    ? `${winCopy.exit} (${finaleTag})`
    : winCopy.exit;

  const exitX =
    meta.arenaTheme === 'warm_room'
      ? anchors.stairsBaseX + 36
      : meta.arenaTheme === 'school_hallway'
        ? anchors.door105X
        : anchors.entryRightX - 30;

  // Rival-specific comedic interactions & environmental payoffs (zero generic "celebrate while slumped" boilerplate!)
  const blackReclaimsCouch =
    meta.p1Id === 'black' && meta.arenaTheme === 'warm_room' && !isFinalStage;
  const orangeVictoryLap = meta.p1Id === 'orange';
  const blueTidiesBooks = meta.p1Id === 'blue' && meta.arenaTheme === 'school_hallway';
  const greenFixesPoster = meta.p2Id === 'green' && meta.arenaTheme === 'warm_room';
  const redSneakyEscape = meta.p2Id === 'red';
  const whiteDignifiedLoss = meta.p2Id === 'white';

  // Beat 1: Loser's character-specific defeat reaction (White takes a knee, Red scrambles indignantly, Green fumes, etc.)
  const p2Beat1: CutsceneActionSegment[] = whiteDignifiedLoss
    ? [
        {
          startFrame: 0,
          endFrame: 56,
          fromX: 118,
          toX: 146,
          facing: -1,
          pose: 'crouch',
          emotion: 'disappointed',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 56,
          endFrame: 145,
          fromX: 146,
          toX: 146,
          facing: -1,
          pose: 'stand_up',
          emotion: 'unimpressed',
          propAction: 'sword_sheathed',
        },
      ]
    : redSneakyEscape
      ? [
          {
            startFrame: 0,
            endFrame: 50,
            fromX: 112,
            toX: 158,
            facing: -1,
            pose: 'recoil',
            emotion: 'shocked',
            popup: 'alert',
          },
          {
            startFrame: 50,
            endFrame: 145,
            fromX: 158,
            toX: 158,
            facing: -1,
            pose: 'hands_up_frustrated',
            emotion: 'frustrated',
            popup: 'sweat',
          },
        ]
      : meta.p2Id === 'green'
        ? [
            {
              startFrame: 0,
              endFrame: 52,
              fromX: 115,
              toX: 148,
              facing: -1,
              pose: 'recoil',
              emotion: 'angry',
              popup: 'anger',
            },
            {
              startFrame: 52,
              endFrame: 145,
              fromX: 148,
              toX: 148,
              facing: -1,
              pose: 'rage_shake',
              emotion: 'frustrated',
              popup: 'anger',
            },
          ]
        : [
            {
              startFrame: 0,
              endFrame: 58,
              fromX: 115,
              toX: 152,
              facing: -1,
              pose: 'ko_slump',
              emotion: 'defeated',
              popup: 'sweat',
            },
            {
              startFrame: 58,
              endFrame: 145,
              fromX: 152,
              toX: 152,
              facing: -1,
              pose: p2Prof.lossPose,
              emotion: meta.p2Id === 'orange' ? 'shocked' : 'disappointed',
              popup: 'sweat',
            },
          ];

  // Beat 2: Comedic aftermath & rival-specific loser reaction (no passive slump!)
  const p1Beat2: CutsceneActionSegment[] = orangeVictoryLap
    ? [
        {
          startFrame: 0,
          endFrame: 78,
          fromX: -115,
          toX: 52,
          facing: 1,
          pose: 'jump',
          emotion: 'excited',
          hopCount: 3,
          jumpHeight: 68,
          popup: 'star',
        },
        {
          startFrame: 78,
          endFrame: 150,
          fromX: 52,
          toX: -48,
          facing: 1,
          pose: 'celebrate',
          emotion: 'excited',
          popup: 'star',
        },
      ]
    : blueTidiesBooks
      ? [
          {
            startFrame: 0,
            endFrame: 74,
            fromX: -115,
            toX: -62,
            facing: 1,
            pose: 'tk_channel',
            emotion: 'neutral',
            propAction: 'tk_glow',
          },
          {
            startFrame: 74,
            endFrame: 150,
            fromX: -62,
            toX: -62,
            facing: 1,
            pose: 'facepalm',
            emotion: 'disappointed',
            popup: 'sweat',
          },
        ]
      : meta.p1Id === 'white'
        ? [
            {
              startFrame: 0,
              endFrame: 76,
              fromX: -115,
              toX: -72,
              facing: 1,
              pose: 'blade_salute',
              emotion: 'smug',
              propAction: 'sword_ready',
              glintAtFrame: 12,
            },
            {
              startFrame: 76,
              endFrame: 150,
              fromX: -72,
              toX: -72,
              facing: 1,
              pose: 'cross_arms',
              emotion: 'neutral',
              propAction: 'sword_sheathed',
            },
          ]
        : meta.p1Id === 'red'
          ? [
              {
                startFrame: 0,
                endFrame: 66,
                fromX: -115,
                toX: -40,
                facing: 1,
                pose: 'laugh_cackle',
                emotion: 'excited',
                popup: 'star',
              },
              {
                startFrame: 66,
                endFrame: 150,
                fromX: -40,
                toX: -40,
                facing: 1,
                pose: 'power_steal_aura',
                emotion: 'smug',
                popup: 'spark',
                propAction: 'power_steal',
              },
            ]
          : [
              {
                startFrame: 0,
                endFrame: 54,
                fromX: -115,
                toX: -62,
                facing: 1,
                pose: 'walk',
                emotion: 'smug',
                propAction: meta.p1Id === 'black' ? 'sword_sheathed' : undefined,
              },
              {
                startFrame: 54,
                endFrame: 150,
                fromX: -62,
                toX: -62,
                facing: 1,
                pose: meta.p1Id === 'black' ? 'jail_orb_twirl' : p1Prof.winPose,
                emotion: meta.p1Id === 'green' ? 'angry' : 'smug',
                popup: 'star',
                propAction: meta.p1Id === 'black' ? 'jail_orb' : undefined,
              },
            ];

  const p2Beat2: CutsceneActionSegment[] = greenFixesPoster
    ? [
        {
          startFrame: 0,
          endFrame: 74,
          fromX: 148,
          toX: anchors.houseRulesX + 24,
          facing: -1,
          pose: 'walk',
          emotion: 'frustrated',
        },
        {
          startFrame: 74,
          endFrame: 150,
          fromX: anchors.houseRulesX + 24,
          toX: anchors.houseRulesX + 24,
          facing: -1,
          pose: 'hands_up_frustrated',
          emotion: 'angry',
          popup: 'anger',
        },
      ]
    : whiteDignifiedLoss
      ? [
          {
            startFrame: 0,
            endFrame: 150,
            fromX: 146,
            toX: 146,
            facing: -1,
            pose: 'cross_arms',
            emotion: 'unimpressed',
            propAction: 'sword_sheathed',
          },
        ]
      : redSneakyEscape
        ? [
            {
              startFrame: 0,
              endFrame: 80,
              fromX: 158,
              toX: 196,
              facing: -1,
              pose: 'step_back',
              emotion: 'smug',
            },
            {
              startFrame: 80,
              endFrame: 150,
              fromX: 196,
              toX: 196,
              facing: -1,
              pose: 'taunt_beckon',
              emotion: 'smug',
              popup: 'spark',
            },
          ]
        : meta.p2Id === 'orange'
          ? [
              {
                startFrame: 0,
                endFrame: 76,
                fromX: 152,
                toX: 142,
                facing: -1,
                pose: 'nervous_fidget',
                emotion: 'shocked',
              },
              {
                startFrame: 76,
                endFrame: 150,
                fromX: 142,
                toX: 142,
                facing: -1,
                pose: 'wave_hi',
                emotion: 'excited',
                popup: 'question',
              },
            ]
          : [
              {
                startFrame: 0,
                endFrame: 78,
                fromX: 152,
                toX: 156,
                facing: -1,
                pose: orangeVictoryLap ? 'confused_tilt' : 'facepalm',
                emotion: orangeVictoryLap ? 'shocked' : 'disappointed',
                popup: orangeVictoryLap ? 'question' : 'sweat',
              },
              {
                startFrame: 78,
                endFrame: 150,
                fromX: 156,
                toX: 156,
                facing: -1,
                pose: meta.p2Id === 'black' ? 'shrug' : 'nervous_fidget',
                emotion: 'disappointed',
              },
            ];

  // Beat 3: Memorable transition / comedic exit!
  const p1Beat3Start = p1Beat2[p1Beat2.length - 1].toX;
  const p2Beat3Start = p2Beat2[p2Beat2.length - 1].toX;

  const p1Beat3: CutsceneActionSegment[] = blackReclaimsCouch
    ? [
        {
          startFrame: 0,
          endFrame: 62,
          fromX: p1Beat3Start,
          toX: anchors.couchCenterX,
          facing: -1,
          pose: 'walk',
          emotion: 'smug',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 62,
          endFrame: 138,
          fromX: anchors.couchCenterX,
          toX: anchors.couchCenterX,
          fromY: anchors.couchSeatY,
          toY: anchors.couchSeatY,
          facing: 1,
          pose: 'sit_couch',
          emotion: 'smug',
          seated: true,
          popup: 'star',
          propAction: 'sword_sheathed',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 42,
          fromX: p1Beat3Start,
          toX: p1Beat3Start,
          facing: 1,
          pose: meta.p1Id === 'orange' ? 'wave_hi' : meta.p1Id === 'white' ? 'turn_look' : 'look_over_shoulder',
          emotion: meta.p1Id === 'white' ? 'neutral' : 'smug',
          propAction: meta.p1Id === 'white' || meta.p1Id === 'black' ? 'sword_sheathed' : undefined,
        },
        {
          startFrame: 42,
          endFrame: 138,
          fromX: p1Beat3Start,
          toX: exitX,
          facing: 1,
          pose: p1Prof.exitPose,
          emotion: meta.p1Id === 'white' ? 'neutral' : 'excited',
          ease: 'easeInOut',
          hopCount: meta.p1Id === 'orange' ? 3 : 0,
          jumpHeight: meta.p1Id === 'orange' ? 56 : 0,
          spawnAfterimages: meta.p1Id === 'red',
          propAction: meta.p1Id === 'white' || meta.p1Id === 'black' ? 'sword_sheathed' : undefined,
        },
      ];

  const p2Beat3: CutsceneActionSegment[] = redSneakyEscape
    ? [
        {
          startFrame: 0,
          endFrame: 42,
          fromX: p2Beat3Start,
          toX: p2Beat3Start,
          facing: -1,
          pose: 'laugh_cackle',
          emotion: 'smug',
        },
        {
          startFrame: 42,
          endFrame: 138,
          fromX: p2Beat3Start,
          toX: anchors.entryRightX + 40,
          facing: 1,
          pose: 'dash_in',
          emotion: 'smug',
          spawnAfterimages: true,
          ease: 'snap',
        },
      ]
    : whiteDignifiedLoss
      ? [
          {
            startFrame: 0,
            endFrame: 138,
            fromX: p2Beat3Start,
            toX: p2Beat3Start,
            facing: -1,
            pose: 'turn_look',
            emotion: 'neutral',
            propAction: 'sword_sheathed',
          },
        ]
      : greenFixesPoster
        ? [
            {
              startFrame: 0,
              endFrame: 138,
              fromX: p2Beat3Start,
              toX: p2Beat3Start,
              facing: 1,
              pose: 'point_accuse',
              emotion: 'angry',
              popup: 'anger',
            },
          ]
        : [
            {
              startFrame: 0,
              endFrame: 138,
              fromX: p2Beat3Start,
              toX: p2Beat3Start + 6,
              facing: -1,
              pose: meta.p2Id === 'orange' ? 'wave_hi' : meta.p2Id === 'black' ? 'shrug' : 'facepalm',
              emotion: meta.p2Id === 'orange' ? 'excited' : 'disappointed',
            },
          ];

  const beat2Direction = blackReclaimsCouch
    ? `Black twirls a Jail-Orb smugly while ${p2Cfg.name} realizes the living room belongs to Player One.`
    : orangeVictoryLap
      ? `Orange bounces triumphant victory laps right past a bewildered ${p2Cfg.name}!`
      : blueTidiesBooks
        ? `Blue exhales and telekinetically floats the hallway textbooks neatly back into order.`
        : greenFixesPoster
          ? `Green marches straight back to the crooked HOUSE RULES frame while ${p1Cfg.name} celebrates!`
          : meta.p1Id === 'white'
            ? `White executes a crisp finishing salute and sheathes steel cleanly as ${p2Cfg.name} concedes.`
            : `${p1Cfg.name} celebrates in signature style while ${p2Cfg.name} reacts!`;

  const beat3Direction = blackReclaimsCouch
    ? `Black casually hops right back onto the orange couch as if nothing happened.`
    : redSneakyEscape
      ? `Red cackles and zip-dashes off-stage before ${p1Cfg.name} can catch him!`
      : `${p1Cfg.name} glances back with a parting gesture and heads toward the next scene!`;

  const beat2Env: CutsceneEnvEvent[] = [];
  if (blueTidiesBooks) beat2Env.push({ frame: 0, duration: 130, kind: 'tk_textbooks', intensity: 0.72 });
  if (greenFixesPoster) beat2Env.push({ frame: 72, duration: 48, kind: 'house_rules_tilt', intensity: 0.9 });
  if (meta.arenaTheme === 'bright_sky') beat2Env.push({ frame: 10, duration: 90, kind: 'wind_gust', intensity: 0.9 });

  const beat3Env: CutsceneEnvEvent[] = [];
  if (blackReclaimsCouch) beat3Env.push({ frame: 62, duration: 24, kind: 'couch_bounce', intensity: 0.85 });
  if (meta.arenaTheme === 'school_hallway') beat3Env.push({ frame: 96, duration: 24, kind: 'door_slam_right', intensity: 0.85 });
  if (greenFixesPoster) beat3Env.push({ frame: 20, duration: 40, kind: 'house_rules_tilt', intensity: 0.65 });

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-post`,
    episodeLabel: `${meta.episodeLabel} · CLEAR`,
    title: meta.title,
    subtitle: `${p1Cfg.name} wins the bout!`,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'post_fight',
    beats: [
      {
        id: `${meta.p1Id}-s${meta.stageNumber}-post1`,
        speaker: 'p2',
        line: defeatLine,
        stageDirection: whiteDignifiedLoss
          ? `White drops to one knee in composed defeat before rising cleanly.`
          : `${p2Cfg.name} reacts in comedic defeat as ${p1Cfg.name} settles into a smirk.`,
        durationFrames: 142,
        cameraShot: 'focus_p2',
        cameraTrack: [
          { frame: 0, shot: 'medium_two', lerp: 0.14 },
          { frame: 28, shot: 'focus_p2', lerp: 0.13 },
        ],
        shakeFrames: 5,
        shakeIntensity: 4,
        envEvents: [
          { frame: 4, duration: 22, kind: 'ground_dust', x: 140, intensity: 0.9 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 52,
            fromX: -125,
            toX: -115,
            facing: 1,
            pose: 'idle',
            emotion: meta.p1Id === 'white' ? 'neutral' : 'smug',
          },
          {
            startFrame: 52,
            endFrame: 142,
            fromX: -115,
            toX: -115,
            facing: 1,
            pose: p1Prof.smugPose,
            emotion: meta.p1Id === 'white' ? 'neutral' : 'smug',
          },
        ],
        p2Segments: p2Beat1,
      },
      {
        id: `${meta.p1Id}-s${meta.stageNumber}-post2`,
        speaker: 'p1',
        line: winCopy.celebration,
        stageDirection: beat2Direction,
        durationFrames: 150,
        cameraShot: 'focus_p1',
        cameraTrack: [
          { frame: 0, shot: 'focus_p1', lerp: 0.15 },
          { frame: 74, shot: greenFixesPoster || orangeVictoryLap ? 'medium_two' : 'closeup_p1', lerp: 0.12 },
        ],
        envEvents: beat2Env.length > 0 ? beat2Env : undefined,
        p1Segments: p1Beat2,
        p2Segments: p2Beat2,
      },
      {
        id: `${meta.p1Id}-s${meta.stageNumber}-post3`,
        speaker: 'p1',
        line: exitLine,
        stageDirection: beat3Direction,
        durationFrames: 138,
        cameraShot: 'wide',
        cameraTrack: [
          { frame: 0, shot: 'medium_two', lerp: 0.12 },
          { frame: 52, shot: blackReclaimsCouch ? 'focus_p1' : 'wide', lerp: 0.1 },
        ],
        freezePunchline: isFinalStage,
        fx: isFinalStage ? 'speed_lines' : 'none',
        envEvents: beat3Env.length > 0 ? beat3Env : undefined,
        p1Segments: p1Beat3,
        p2Segments: p2Beat3,
      },
    ],
  };
}
