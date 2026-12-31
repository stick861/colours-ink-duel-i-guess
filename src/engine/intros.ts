import { FighterId } from './types';

export type IntroAnimKey =
  | 'katana_glance'
  | 'katana_point'
  | 'sarcastic_shrug'
  | 'sigh_hilt'
  | 'villain_laugh'
  | 'mock_point'
  | 'chaotic_grin'
  | 'crossed_glare'
  | 'rage_flare'
  | 'glare_down'
  | 'nervous_tk'
  | 'reason_wave'
  | 'rulebook_hover'
  | 'hyper_bounce'
  | 'stretch_hop'
  | 'sword_standoff'
  | 'cold_focus'
  | 'blade_flourish'
  | 'mirror_doubletake';

export type IntroFxKey =
  | 'clash_glint'
  | 'crimson_copy'
  | 'rage_sparks'
  | 'tk_aura'
  | 'bounce_dust'
  | 'mirror_spark'
  | 'cold_glint'
  | 'tension_lines';

export interface MatchupIntroSpec {
  key: string;
  p1: FighterId;
  p2: FighterId;
  p1Anim: IntroAnimKey;
  p2Anim: IntroAnimKey;
  fx: IntroFxKey;
  p1Line: string;
  p2Line: string;
  isMirror: boolean;
}

export const ALL_FIGHTER_IDS: FighterId[] = [
  'black',
  'blue',
  'green',
  'red',
  'orange',
  'white',
];

type RawIntroEntry = {
  key: string;
  p1Anim: IntroAnimKey;
  p2Anim: IntroAnimKey;
  fx: IntroFxKey;
  p1Line: string;
  p2Line: string;
};

/**
 * All 36 (6 x 6) unique COLOURS 1v1 matchup intros:
 * - 30 directed rival/sibling pairs (unique dialogue & choreography in BOTH P1 vs P2 orientations)
 * - 6 unique mirror-match intros with double-take comedy & twin energy
 */
const MATCHUP_INTROS: Record<`${FighterId}:${FighterId}`, RawIntroEntry> = {
  // ======================= BLACK AS P1 =======================
  'black:black': {
    key: 'black_mirror',
    p1Anim: 'mirror_doubletake',
    p2Anim: 'katana_glance',
    fx: 'mirror_spark',
    p1Line: 'Great. Did White shove me in that cloning machine too?',
    p2Line: 'Relax, bro. I’m obviously the real one.',
  },
  'black:red': {
    key: 'black_vs_red',
    p1Anim: 'katana_glance',
    p2Anim: 'villain_laugh',
    fx: 'crimson_copy',
    p1Line: 'Give the stolen powers back, Red. I’ve got better things to do.',
    p2Line: 'Make me, buddy boy! Dance, sword boy, dance!',
  },
  'black:orange': {
    key: 'black_vs_orange',
    p1Anim: 'sigh_hilt',
    p2Anim: 'hyper_bounce',
    fx: 'bounce_dust',
    p1Line: 'Orange, stop asking to play chess for five seconds.',
    p2Line: 'Play me or I’m telling Green what you did last night!',
  },
  'black:green': {
    key: 'black_vs_green',
    p1Anim: 'sarcastic_shrug',
    p2Anim: 'crossed_glare',
    fx: 'tension_lines',
    p1Line: 'Relax, Green. Nobody even touched your paprika.',
    p2Line: 'Drop the attitude or it’s no games for a whole month!',
  },
  'black:blue': {
    key: 'black_vs_blue',
    p1Anim: 'katana_point',
    p2Anim: 'nervous_tk',
    fx: 'tk_aura',
    p1Line: 'Put the cartoon guidelines book down, Blue. It’s just a spar.',
    p2Line: 'Section 3 clearly says keep arguments passive-aggressive!',
  },
  'black:white': {
    key: 'black_vs_white',
    p1Anim: 'sword_standoff',
    p2Anim: 'sword_standoff',
    fx: 'clash_glint',
    p1Line: 'What now, White? Another weird little evil plan?',
    p2Line: 'Oh, this one actually works. Let me test it on you.',
  },

  // ======================= BLUE AS P1 =======================
  'blue:black': {
    key: 'blue_vs_black',
    p1Anim: 'rulebook_hover',
    p2Anim: 'katana_point',
    fx: 'tk_aura',
    p1Line: 'Calm down, bro—we do NOT need to fight over Wotsits!',
    p2Line: 'You literally called the police on me over Wotsits, Blue.',
  },
  'blue:blue': {
    key: 'blue_mirror',
    p1Anim: 'mirror_doubletake',
    p2Anim: 'nervous_tk',
    fx: 'mirror_spark',
    p1Line: 'Wait—is my voice really that weird?! Who ARE you?!',
    p2Line: 'Stop panicking! You’re making BOTH of us anxious!',
  },
  'blue:green': {
    key: 'blue_vs_green',
    p1Anim: 'reason_wave',
    p2Anim: 'crossed_glare',
    fx: 'rage_sparks',
    p1Line: 'Green, please don’t go Angry Green inside the house...',
    p2Line: 'TOO LATE, BLUE! STEP ASIDE!',
  },
  'blue:red': {
    key: 'blue_vs_red',
    p1Anim: 'rulebook_hover',
    p2Anim: 'villain_laugh',
    fx: 'crimson_copy',
    p1Line: 'Red! My book says keep this show PG—leave us alone!',
    p2Line: 'Guidelines?! Hahaha—shut up and fight me now!',
  },
  'blue:orange': {
    key: 'blue_vs_orange',
    p1Anim: 'reason_wave',
    p2Anim: 'hyper_bounce',
    fx: 'bounce_dust',
    p1Line: 'Orange, stop! You’re going to break something in here!',
    p2Line: 'Womp womp! You’re not the boss of me, Blue!',
  },
  'blue:white': {
    key: 'blue_vs_white',
    p1Anim: 'nervous_tk',
    p2Anim: 'cold_focus',
    fx: 'cold_glint',
    p1Line: 'Uh... you’re with Red, aren’t you? Please stay back!',
    p2Line: 'Smart of you to be nervous. Getting rid of you first makes this easy.',
  },

  // ======================= GREEN AS P1 =======================
  'green:black': {
    key: 'green_vs_black',
    p1Anim: 'crossed_glare',
    p2Anim: 'sarcastic_shrug',
    fx: 'tension_lines',
    p1Line: 'You are reading a book whether you like it or not, Black.',
    p2Line: 'Oh, to heck with that. Try making me.',
  },
  'green:blue': {
    key: 'green_vs_blue',
    p1Anim: 'crossed_glare',
    p2Anim: 'reason_wave',
    fx: 'tension_lines',
    p1Line: 'Bit early for a lecture, isn’t it, Blue?',
    p2Line: 'Someone has to keep this house in one piece!',
  },
  'green:green': {
    key: 'green_mirror',
    p1Anim: 'mirror_doubletake',
    p2Anim: 'rage_flare',
    fx: 'mirror_spark',
    p1Line: 'Hold on—I’m the oldest here! Who are YOU?!',
    p2Line: 'Wait—is THAT how annoyed I always look?!',
  },
  'green:red': {
    key: 'green_vs_red',
    p1Anim: 'rage_flare',
    p2Anim: 'mock_point',
    fx: 'rage_sparks',
    p1Line: 'Try stealing my mind control again and see what happens, Red!',
    p2Line: 'Ooh, scary! Look how constipated you get when it fails!',
  },
  'green:orange': {
    key: 'green_vs_orange',
    p1Anim: 'glare_down',
    p2Anim: 'hyper_bounce',
    fx: 'bounce_dust',
    p1Line: 'Stop bouncing off the furniture, Orange!',
    p2Line: 'Make me! Wait—don’t actually ground me!',
  },
  'green:white': {
    key: 'green_vs_white',
    p1Anim: 'rage_flare',
    p2Anim: 'blade_flourish',
    fx: 'cold_glint',
    p1Line: 'Another one of Red’s weird friends? Get out of my house!',
    p2Line: 'Oh, don’t be dramatic. I just came to see what Angry Green can do.',
  },

  // ======================= RED AS P1 =======================
  'red:black': {
    key: 'red_vs_black',
    p1Anim: 'villain_laugh',
    p2Anim: 'katana_glance',
    fx: 'crimson_copy',
    p1Line: 'Behind you, buddy boy! Ready to lose that sword?',
    p2Line: 'Touch my sword and you’re going straight in a Jail-Orb.',
  },
  'red:blue': {
    key: 'red_vs_blue',
    p1Anim: 'mock_point',
    p2Anim: 'nervous_tk',
    fx: 'crimson_copy',
    p1Line: 'Hello Blue—hello and GOODBYE! Hand over that telekinesis!',
    p2Line: 'Stay back! I’m too British to deal with this today!',
  },
  'red:green': {
    key: 'red_vs_green',
    p1Anim: 'mock_point',
    p2Anim: 'rage_flare',
    fx: 'rage_sparks',
    p1Line: 'Hey Green, the door sign says STAY OUT!',
    p2Line: 'THAT SIGN WAS NOT FOR YOU TO LAUGH AT!!',
  },
  'red:red': {
    key: 'red_mirror',
    p1Anim: 'villain_laugh',
    p2Anim: 'mirror_doubletake',
    fx: 'mirror_spark',
    p1Line: 'WAIT—Red 2?! Thought White fixed that cloning machine!',
    p2Line: 'He didn’t! Now get out of MY spotlight, fake Red!',
  },
  'red:orange': {
    key: 'red_vs_orange',
    p1Anim: 'chaotic_grin',
    p2Anim: 'stretch_hop',
    fx: 'crimson_copy',
    p1Line: 'Step aside, kid—you don’t even have a power to steal!',
    p2Line: 'HOW AM I USEFUL I’M ONLY 11—wait, don’t underestimate me!',
  },
  'red:white': {
    key: 'red_vs_white',
    p1Anim: 'chaotic_grin',
    p2Anim: 'cold_focus',
    fx: 'cold_glint',
    p1Line: 'Stop calling the shots, White—I’m the leader of the Evil Alliance!',
    p2Line: 'Then stop getting beaten by Black and maybe I’ll listen.',
  },

  // ======================= ORANGE AS P1 =======================
  'orange:black': {
    key: 'orange_vs_black',
    p1Anim: 'hyper_bounce',
    p2Anim: 'sigh_hilt',
    fx: 'bounce_dust',
    p1Line: 'Hey Black! If I win, I get the TV AND you play chess with me!',
    p2Line: 'Bro, I’m not losing to an eleven-year-old. Forget it.',
  },
  'orange:blue': {
    key: 'orange_vs_blue',
    p1Anim: 'stretch_hop',
    p2Anim: 'reason_wave',
    fx: 'bounce_dust',
    p1Line: 'Don’t go scary-Blue on me, okay?! I didn’t even do anything!',
    p2Line: 'I’m NOT scary! Just... please stop jumping off the sofa!',
  },
  'orange:green': {
    key: 'orange_vs_green',
    p1Anim: 'hyper_bounce',
    p2Anim: 'glare_down',
    fx: 'bounce_dust',
    p1Line: 'Black was on his phone too! Why am I the one in trouble?!',
    p2Line: 'Because you’re right in front of me, Orange. Hold still.',
  },
  'orange:red': {
    key: 'orange_vs_red',
    p1Anim: 'stretch_hop',
    p2Anim: 'chaotic_grin',
    fx: 'crimson_copy',
    p1Line: 'Go away, Red! I tricked you once and I’ll do it again!',
    p2Line: 'OH, THAT WAS A FLUKE! You’re getting crushed this time, shrimp!',
  },
  'orange:orange': {
    key: 'orange_mirror',
    p1Anim: 'hyper_bounce',
    p2Anim: 'mirror_doubletake',
    fx: 'mirror_spark',
    p1Line: 'WHOA—another me?! Wanna snitch on Black together?!',
    p2Line: 'YES!! Wait—who gets Player One on the console then?!',
  },
  'orange:white': {
    key: 'orange_vs_white',
    p1Anim: 'stretch_hop',
    p2Anim: 'blade_flourish',
    fx: 'cold_glint',
    p1Line: 'Wait, who are you again? One of Red’s creepy friends?',
    p2Line: 'I am the bringer of fear and—actually, never mind. Hold still.',
  },

  // ======================= WHITE AS P1 =======================
  'white:black': {
    key: 'white_vs_black',
    p1Anim: 'sword_standoff',
    p2Anim: 'sword_standoff',
    fx: 'clash_glint',
    p1Line: 'Red gets too emotional fighting you, Black. I prefer clean work.',
    p2Line: 'Great, another weirdo with a monologue. Just swing already.',
  },
  'white:blue': {
    key: 'white_vs_blue',
    p1Anim: 'blade_flourish',
    p2Anim: 'nervous_tk',
    fx: 'cold_glint',
    p1Line: 'You’re always backing Black up, Blue. So I’m removing you first.',
    p2Line: 'Wait—why do the villains always target ME first?!',
  },
  'white:green': {
    key: 'white_vs_green',
    p1Anim: 'cold_focus',
    p2Anim: 'crossed_glare',
    fx: 'cold_glint',
    p1Line: 'All that yelling makes every swing painfully obvious, Green.',
    p2Line: 'Keep talking like that and I’ll go Angry Green right now!',
  },
  'white:red': {
    key: 'white_vs_red',
    p1Anim: 'cold_focus',
    p2Anim: 'chaotic_grin',
    fx: 'crimson_copy',
    p1Line: 'Honestly, Red, do I have to fix every single plan for you?',
    p2Line: 'Hey! My plans are GENIUS—you’re the one who broke the mirror!',
  },
  'white:orange': {
    key: 'white_vs_orange',
    p1Anim: 'blade_flourish',
    p2Anim: 'hyper_bounce',
    fx: 'clash_glint',
    p1Line: 'No powers, eleven years old, and still in my way. What an idiot.',
    p2Line: 'Hey!! Don’t call me an idiot—I’m telling Green on you!',
  },
  'white:white': {
    key: 'white_mirror',
    p1Anim: 'sword_standoff',
    p2Anim: 'mirror_doubletake',
    fx: 'mirror_spark',
    p1Line: 'We do NOT talk about the cloning machine incident.',
    p2Line: 'Agreed. Still—only one of us gets to run the Evil Alliance.',
  },
};

export function getMatchupIntro(p1: FighterId, p2: FighterId): MatchupIntroSpec {
  const entry = MATCHUP_INTROS[`${p1}:${p2}`];
  return {
    ...entry,
    p1,
    p2,
    isMirror: p1 === p2,
  };
}
