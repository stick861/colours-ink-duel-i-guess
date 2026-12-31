import { FighterId } from '../engine/types';
import {
  ColouriteMood,
  ColouriteNpcId,
  NpcPhysicalEscalationTracker,
  PhysicalInteractionKind,
  PhysicalReactionTier,
  StoryActorPose,
  StoryListenerReaction,
} from './types';

/**
 * Update 2D.6 — "Don't Start Something" (Character Reactions & Physical Interactions).
 *
 * Pure, decoupled slapstick reaction catalogue & escalation rules for all 23
 * Colourites (6 playable + 17 neighbourhood residents) across all 6 playable
 * initiators — voiced directly from the official COLOURS Character Sheet &
 * Episode Scripts.
 *
 * Design guarantees:
 * - Pure slapstick character interaction: zero HP, zero damage, zero combat state.
 * - Distinct facial expressions, poses, recoil feel, and canon-voiced dialogue
 *   for every single Colourite.
 * - Lightweight 3-tier escalation (1: surprise/confusion -> 2: annoyance ->
 *   3: exasperation / sarcastic remark / stepping away) with automatic calm decay
 *   so there is zero permanent hostility.
 * - Cooldowns and bounded recent-line anti-repetition so reactions stay fresh.
 */

export const PLAYER_NUDGE_DURATION_FRAMES = 16;
export const PLAYER_NUDGE_COOLDOWN_FRAMES = 26;
export const PLAYER_NUDGE_REACH_PX = 120;
export const PLAYER_NUDGE_MAX_DY_PX = 66;

// Strictly above EXPLORATION_PHYSICS.maxWalkSpeed (4.5) so ordinary walking NEVER triggers bumps
export const SPRINT_BUMP_MIN_SPEED = 5.4;
export const SPRINT_BUMP_MIN_SPRINT_BLEND = 0.58;
export const SPRINT_BUMP_REACH_PX = 44;

export const NPC_REACTION_HIT_COOLDOWN_FRAMES = 44;
export const NPC_ESCALATION_DECAY_FRAMES = 1500; // ~25s at 60 FPS -> settles back to Tier 0
export const NPC_RECENT_REACTION_LINES_LIMIT = 6;

export interface ReactionTierBehavior {
  mood: ColouriteMood;
  pose: StoryActorPose;
  listenerReaction: StoryListenerReaction;
  durationFrames: number;
  recoilSpeed: number;
  hopVy: number;
  /** Optional short safe walk-away distance on Tier 3 exasperation (0 = holds ground) */
  stepAwayDistancePx?: number;
  stepAwaySpeed?: number;
}

export interface ColouritePhysicalReactionProfile {
  npcId: ColouriteNpcId;
  tiers: Record<PhysicalReactionTier, ReactionTierBehavior>;
  lines: Record<PhysicalReactionTier, readonly string[]>;
  /** Optional extra lines specifically when shoulder-bumped at full sprint */
  sprintBumpLines?: readonly string[];
  /** Character-specific responses keyed by who initiated the interaction */
  initiatorLines?: Partial<
    Record<FighterId, Partial<Record<PhysicalReactionTier, readonly string[]>>>
  >;
}

export interface ResolvedPhysicalReaction {
  tier: PhysicalReactionTier;
  lineId: string;
  bubbleText: string;
  mood: ColouriteMood;
  pose: StoryActorPose;
  listenerReaction: StoryListenerReaction;
  durationFrames: number;
  recoilSpeed: number;
  hopVy: number;
  stepAwayDistancePx: number;
  stepAwaySpeed: number;
  nextTracker: NpcPhysicalEscalationTracker;
  escalatedToTier3: boolean;
}

export function getPlayerNudgePose(avatarId: FighterId): StoryActorPose {
  switch (avatarId) {
    case 'blue':
      return 'point_accuse';
    case 'black':
      return 'casual_poke';
    case 'white':
      return 'point_accuse';
    case 'green':
    case 'orange':
    case 'red':
    default:
      return 'clash_lunge';
  }
}

export function getPlayerNudgeImpactColor(avatarId: FighterId): string {
  switch (avatarId) {
    case 'green':
      return '#86EFAC';
    case 'blue':
      return '#93C5FD';
    case 'black':
      return '#CBD5E1';
    case 'orange':
      return '#FDBA74';
    case 'red':
      return '#FCA5A5';
    case 'white':
      return '#E2E8F0';
  }
}

function makeStandardTiers(
  t1: ReactionTierBehavior,
  t2: ReactionTierBehavior,
  t3: ReactionTierBehavior
): Record<PhysicalReactionTier, ReactionTierBehavior> {
  return { 1: t1, 2: t2, 3: t3 };
}

export const PHYSICAL_REACTION_PROFILES: Record<
  ColouriteNpcId,
  ColouritePhysicalReactionProfile
> = {
  // ── 6 PLAYABLE COLOURITES (REACTING WHEN ANOTHER CHARACTER INTERACTS WITH THEM) ──
  // Green (19, Year 13, oldest housemate — arrogant, easily angered, loves raw paprika, bans video games)
  green: {
    npcId: 'green',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.5,
        hopVy: -2.4,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.5,
        hopVy: -1.4,
      },
      {
        mood: 'intense',
        pose: 'rage_shake',
        listenerReaction: 'none',
        durationFrames: 162,
        recoilSpeed: 2.4,
        hopVy: 0,
      }
    ),
    lines: {
      1: [
        'Oi! Watch it—you nearly made me drop my paprika!',
        'Hey—what was that for?! I am the oldest here!',
        'Excuse me?! Keep your hands to yourself!',
      ],
      2: [
        "Seriously? Don't make me go Angry Green on you!",
        'Do that again and it’s NO GAMES FOR A WEEK!',
        "You're really testing my patience right now.",
      ],
      3: [
        'Right, that’s A WHOLE MONTH without video games—BACK OFF!',
        'IN YOUR ROOM, NOW! Before I crash out!',
        'I run this house, not a punching bag!',
      ],
    },
    sprintBumpLines: [
      'Oi! Slow down before you knock the front door off again!',
      'Watch it! This is a house, not a racetrack!',
    ],
    initiatorLines: {
      blue: {
        1: ['Whoa—Blue? Since when do YOU shove people?!'],
        2: ["Aren't you the one obsessed with your Guidelines book, Blue?!"],
        3: ['No games for you OR Black if you keep poking me, Blue!'],
      },
      black: {
        1: ['Knock it off, Black! Don’t think I forgot about your Wotsits fine!'],
        2: ["Don't give me that smirk, Black—no games for ANOTHER YEAR!"],
        3: ['ONE more poke, Black, and you’re sleeping on the floor for another five years!'],
      },
      orange: {
        1: ['Orange! Stop poking me—go play chess or something!'],
        2: ['Do that again, Orange, and I’m locking you in your room!'],
        3: ['Orange, I swear—stop testing me before I take the TV remote!'],
      },
      red: {
        1: ['Oh, you REALLY want to start something, Red?!'],
        2: ['Still mad I got my mind-control back, Red?! Back off!'],
        3: ["Keep pushing, Red—you're asking for Angry Green right here!"],
      },
      white: {
        1: ['Watch the hands, White! Nobody invited the Evil Alliance!'],
        2: ['Oh, very classy, White. Real mastermind behaviour.'],
        3: ["Get out of my face, White—I'm not in the mood for your clones or pokes!"],
      },
    },
  },

  // Blue (16, Year 10 — Voice of Reason, sometimes cowardly, telekinesis, Guidelines book, "too British")
  blue: {
    npcId: 'blue',
    tiers: makeStandardTiers(
      {
        mood: 'nervous',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.8,
        hopVy: -3.1,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'nervous_fidget',
        durationFrames: 148,
        recoilSpeed: 3.8,
        hopVy: -1.8,
      },
      {
        mood: 'annoyed',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 165,
        recoilSpeed: 3.2,
        hopVy: 0,
        stepAwayDistancePx: 92,
        stepAwaySpeed: 2.6,
      }
    ),
    lines: {
      1: [
        'Whoa—hey! Easy there!',
        'Ack! Almost made me drop my Guidelines book!',
        'Excuse me! That was completely unnecessary!',
      ],
      2: [
        "Hey, that's really not very kid-friendly!",
        'Section 3 of my Guidelines clearly forbids random shoving!',
        'Could you please stop poking me?! Honestly!',
      ],
      3: [
        "STOP! I'm too British for this—stepping over here!",
        "Right, I'm moving before I have to use my telekinesis!",
        'Deep breaths, Blue... stepping away before I crash out.',
      ],
    },
    sprintBumpLines: [
      'Whoa! No running straight into people!',
      'Watch out! You nearly bowled me right over!',
    ],
    initiatorLines: {
      green: {
        1: ['Green! Come on, we JUST talked about no crashing out!'],
        2: ['Green, seriously—do not start something right now!'],
        3: ["I'm moving across the room, Green. Count to ten!"],
      },
      black: {
        1: ['Black! Was that really necessary?!'],
        2: ["Yes, very funny, Black. 'Womp womp.' Now stop it."],
        3: ["I'm walking away before you break another 3DS, Black!"],
      },
      orange: {
        1: ['Whoa, Orange! Calm down!'],
        2: ['Orange, please—don’t make me chase you around the living room again!'],
        3: ['Okay, time-out, Orange! Taking two steps back!'],
      },
      red: {
        1: ['Back off, Red! Never letting you near my head again!'],
        2: ["Don't test me, Red—keep your hands off!"],
        3: ["You're impossible, Red. Giving myself some breathing room."],
      },
      white: {
        1: ['White?! Keep your distance!'],
        2: ['Honestly, White—stooping to poking people now?'],
        3: ["I'm not rising to your bait, White. Stepping aside."],
      },
    },
  },

  // Black (15, Year 10 — sarcastic, narcissistic/NPD, hypocritical, Sword & Jail Orb, Wotsits, sleeps on floor)
  black: {
    npcId: 'black',
    tiers: makeStandardTiers(
      {
        mood: 'smug',
        pose: 'recoil',
        listenerReaction: 'head_turn',
        durationFrames: 132,
        recoilSpeed: 4.0,
        hopVy: -1.4,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'none',
        durationFrames: 146,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'smug',
        pose: 'shrug',
        listenerReaction: 'recoil_step',
        durationFrames: 162,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 88,
        stepAwaySpeed: 2.2,
      }
    ),
    lines: {
      1: [
        'LEAVE, MORTAL BEING!',
        'Uh... was that supposed to do something, colourless dummy?',
        'Careful. You almost made me drop my Wotsits.',
      ],
      2: [
        'Womp womp. Cry me a river.',
        'Hey, back off—Turquoise said I have a condition, remember?!',
        'Keep poking and I’m putting you in my Jail Orb.',
      ],
      3: [
        'Yeah, I’m moving. Standing next to you is exhausting.',
        'Shut up and leave me alone—going over here.',
        'Thrilling stuff. Call me when Stickman Land 2 drops.',
      ],
    },
    sprintBumpLines: [
      'Nice brakes, colourless dummy.',
      'Ever heard of steering around people?',
    ],
    initiatorLines: {
      green: {
        1: ['Chill, Green. Did you run out of raw paprika again?'],
        2: ['Careful, Green—keep that up and I’m hiding your police hat.'],
        3: ["Moving over here before you ban me from games for another year, Green."],
      },
      blue: {
        1: ['Whoa, look at Blue breaking his own Guidelines for a Kid-Friendly Cartoon.'],
        2: ['Hypocrite much, Blue? Aren’t you supposed to be older and more mature?'],
        3: ["Cry me a river, Blue—I'm walking away before you throw me through the roof."],
      },
      orange: {
        1: ['Ew, get off me, Orange! And NO, I am NOT playing chess!'],
        2: ['Orange, stop poking me or I’m NOT taking you anywhere!'],
        3: ["I'm walking away before you snitch to Green about nothing, Orange."],
      },
      red: {
        1: ["Ooh, big scary shove, Red. Still obsessed with me, huh?"],
        2: ['Keep poking, Red—at least I’m not short.'],
        3: ['Too dramatic for me, Red. Peace!'],
      },
      white: {
        1: ['Real subtle, White. Mastermind of the century.'],
        2: ['Keep the pokes in your secret base, White.'],
        3: ['Yeah, not humoring your evil monologue today, White. Later.'],
      },
    },
  },

  // Orange (11, Year 7 — immature, Black's younger brother, SNITCH, NO power, chess menace, scared of thunder)
  orange: {
    npcId: 'orange',
    tiers: makeStandardTiers(
      {
        mood: 'happy',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 5.2,
        hopVy: -3.6,
      },
      {
        mood: 'happy',
        pose: 'laugh_cackle',
        listenerReaction: 'lean_in',
        durationFrames: 144,
        recoilSpeed: 4.4,
        hopVy: -2.6,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'recoil_step',
        durationFrames: 158,
        recoilSpeed: 4.0,
        hopVy: -2.2,
        stepAwayDistancePx: 98,
        stepAwaySpeed: 3.1,
      }
    ),
    lines: {
      1: [
        'HEY! Watch it—I’m only 11!',
        'Whoa! Are we playing tag or chess?!',
        'Oww! Don’t shove me or I’m telling Green!',
      ],
      2: [
        'Heyy, stop poking me! I don’t even have a power!',
        'Keep doing that and I’m TOTALLY snitching!',
        'Womp womp—quit pushing me around!',
      ],
      3: [
        'OH GREEN!! Somebody won’t stop poking me!! Moving over here!',
        'Too many pokes! I’m running over here before you start thunder!',
        'Nope, I’m outta here—womp womp!',
      ],
    },
    sprintBumpLines: [
      'Whoa!! Watch where you’re running—I nearly dropped my Stickman Land plushie!',
      'EEEEEEEE!! Don’t sneak-sprint into me like that!',
    ],
    initiatorLines: {
      green: {
        1: ['Hey, Green! I didn’t even snitch on anything this time!'],
        2: ['Green! Stop picking on me—I’m only 11!'],
        3: ["Fine, I'm running away—and I'm NOT stopping till you play chess with me!"],
      },
      blue: {
        1: ['Whoa, Blue! Don’t smash me on the floor again, I didn’t touch your face!'],
        2: ['Blue, chill! You’re not being mind-controlled again, are you?!'],
        3: ['Okay Blue, truce! Zooming over here before you crash out!'],
      },
      black: {
        1: ['Hey Black! Stop shoving me or I’m logging onto your Google account!'],
        2: ['Black! Quit it or we’re playing TEN more games of chess!'],
        3: ['OH GREEN!! BLACK IS POKING ME!! Running over here!'],
      },
      red: {
        1: ['Whoa, Red! Still mad I tricked you because I don’t have a power?!'],
        2: ['Quit shoving, Red! You can’t steal a power I don’t even have!'],
        3: ['Haha, catch me if you can, Red—running away!'],
      },
      white: {
        1: ['Hey! Watch the elbows, White!'],
        2: ['Don’t poke me, White—I broke your Power Cutter 2000 by accident, okay?!'],
        3: ['Nope! Running away from the Evil Alliance!'],
      },
    },
  },

  // Red (17 — pure evil, main villain, SHORT, steals powers, "buddy boy", Evil Alliance)
  red: {
    npcId: 'red',
    tiers: makeStandardTiers(
      {
        mood: 'smug',
        pose: 'recoil',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.0,
        hopVy: -1.6,
      },
      {
        mood: 'intense',
        pose: 'battle_stance',
        listenerReaction: 'lean_in',
        durationFrames: 148,
        recoilSpeed: 3.0,
        hopVy: -1.0,
      },
      {
        mood: 'intense',
        pose: 'rage_shake',
        listenerReaction: 'none',
        durationFrames: 162,
        recoilSpeed: 2.2,
        hopVy: 0,
      }
    ),
    lines: {
      1: [
        'Heh—excuse me, buddy boy?!',
        'Watch the shoulder, buddy boy—I’m practising my EVIL PLAN!',
        'Whoa, brave little poke you got there.',
      ],
      2: [
        "Oh, you're REALLY trying to start something, huh?",
        'Keep pushing and I’ll steal whatever weak power you’ve got!',
        'They’re playing checkers, I’M PLAYING CHESS—quit poking me!',
      ],
      3: [
        "Press E if you want a real Quick Spar—quit poking like an amateur!",
        "I'll SAY WHAT I WANT—and right now I say BACK OFF!",
        'Keep that up and I’m calling the Evil Alliance—minus the flippin clones!',
      ],
    },
    sprintBumpLines: [
      'Oi! Watch your lane, buddy boy!',
      'Running straight into me? Bold strategy, buddy boy.',
    ],
    initiatorLines: {
      green: {
        1: ['Oh, look who’s throwing shoulders—big angry Green!'],
        2: ['Wanna go right now, Green? Say the word!'],
        3: ['Classic Green—all rage, zero chill! Bring it on!'],
      },
      blue: {
        1: ['Haha, Blue actually tried to shove me? Adorable.'],
        2: ['Watch it, Blue—you were way more fun when I mind-controlled you!'],
        3: ['Careful, Blue, you’re breaking your own kid-friendly rulebook!'],
      },
      black: {
        1: ['Tch—watch the elbows, buddy boy!'],
        2: ['Keep poking, Black, and let’s see how long that sword lasts!'],
        3: ["Don't smirk at me, Black—step up for a spar if you're brave enough!"],
      },
      orange: {
        1: ['Get your hands off me, you powerless little snitch!'],
        2: ['Still laughing about tricking me, Orange?! Quit poking!'],
        3: ['Go scream at a thunderstorm somewhere else, Orange!'],
      },
      white: {
        1: ['Watch it, White—don’t shove me like you shoved me in the cloning machine!'],
        2: ['Quit poking, White—work on your evil laugh instead!'],
        3: ['Back off, White—even Grey is less annoying than this!'],
      },
    },
  },

  // White (17 — COMPLETE EVIL & very crafty, sonokinesis, Power Cutter 2000, cloning machine, "What an idiot.")
  white: {
    npcId: 'white',
    tiers: makeStandardTiers(
      {
        mood: 'focused',
        pose: 'recoil',
        listenerReaction: 'head_turn',
        durationFrames: 132,
        recoilSpeed: 3.8,
        hopVy: -1.2,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'none',
        durationFrames: 148,
        recoilSpeed: 2.8,
        hopVy: 0,
      },
      {
        mood: 'smug',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 164,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 86,
        stepAwaySpeed: 2.3,
      }
    ),
    lines: {
      1: [
        'Excuse me. Do you mind?',
        'What an idiot.',
        'Hands off—I was calibrating the Power Cutter 2000.',
      ],
      2: [
        'Childish. Truly childish.',
        'Keep poking and you’re going straight into the cloning machine.',
        'Honestly, what an idiot.',
      ],
      3: [
        'Beneath my intellect. I shall relocate two paces away.',
        'Fascinating display of immaturity. Good day.',
        'Do carry on embarrassing yourself over there.',
      ],
    },
    sprintBumpLines: [
      'A little spatial awareness goes a long way.',
      'Running headlong into me—what an idiot.',
    ],
    initiatorLines: {
      green: {
        1: ['Honestly, Green—brute force is your only vocabulary.'],
        2: ['Still resorting to shoving, Green? Predictable.'],
        3: ['I refuse to stand beside a walking temper tantrum, Green.'],
      },
      blue: {
        1: ['Oh? Even Blue forgets his precious Guidelines today.'],
        2: ['Do keep your composure, Blue. Poking is beneath you.'],
        3: ['I shall step aside while you calm down, Blue.'],
      },
      black: {
        1: ['Amusing, Black. What an idiot.'],
        2: ['Do keep your hands to yourself, Black.'],
        3: ['Tedious as ever, Black. Moving along.'],
      },
      orange: {
        1: ['Good grief, Orange—keep your hands off my inventions AND me.'],
        2: ['You already broke the Power Cutter 2000, Orange—back off.'],
        3: ['Stepping away before you press another random button, Orange.'],
      },
      red: {
        1: ['How terribly crude, Red.'],
        2: ['All shouting and no patience, Red—remember our Evil Alliance.'],
        3: ['I have far better inventions to build than humoring you, Red.'],
      },
    },
  },

  // ── 17 NEIGHBOURHOOD RESIDENTS ──

  // Olive (Olive RentGuy / Mr. PayRentGuy — Green's strict landlord collecting overdue rent)
  olive: {
    npcId: 'olive',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 136,
        recoilSpeed: 4.2,
        hopVy: -2.0,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 150,
        recoilSpeed: 3.2,
        hopVy: -1.0,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 164,
        recoilSpeed: 2.6,
        hopVy: 0,
        stepAwayDistancePx: 76,
        stepAwaySpeed: 2.1,
      }
    ),
    lines: {
      1: [
        'Oi! Watch the clipboard—your rent was due three weeks ago!',
        'Excuse me! Hands off Olive RentGuy!',
      ],
      2: [
        'I’ve already extended your deadline too much—stop shoving!',
        'Seriously? Try respecting your landlord for five seconds!',
      ],
      3: [
        'That does it—stepping back before you crease my rent ledger!',
        'Unbelievable. Every week on Oak Lane, something new!',
      ],
    },
    initiatorLines: {
      green: {
        1: ['Green! Do NOT bump me while I’m checking your overdue rent!'],
        2: ['So you’ve got time to shove me, Green, but not to pay rent?!'],
        3: ['I’m stepping away, Green—and NO, I am NOT extending the deadline again!'],
      },
      blue: {
        1: ['Blue! First you renovate the house without paying rent, now you shove me?!'],
        2: ['Keep poking, Blue, and I’m locking the front door again!'],
      },
      orange: {
        1: ['Whoa, Orange—watch where you’re bouncing on my porch!'],
        2: ['Orange, quit knocking my clipboard!'],
      },
      red: {
        1: ['You don’t even pay rent here, Red—hands off!'],
      },
    },
  },

  // Silver (16 — cheerful waffle-stand seller / ex-lifeguard / rookie policeman, £54.99 waffles, weather powers, sad Rose hates him over Sliver)
  silver: {
    npcId: 'silver',
    tiers: makeStandardTiers(
      {
        mood: 'nervous',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.2,
        hopVy: -2.2,
      },
      {
        mood: 'focused',
        pose: 'point_accuse',
        listenerReaction: 'none',
        durationFrames: 146,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'none',
        durationFrames: 160,
        recoilSpeed: 2.4,
        hopVy: 0,
      }
    ),
    lines: {
      1: [
        'Whoa—easy! Nearly bumped the waffle iron!',
        'Hey there! No need to shove—feeling waffley?',
      ],
      2: [
        'Easy! I’m the real Silver, not my rogue clone Sliver!',
        'Whoa now—waffles are only £54.99 with the discount, no pushing!',
      ],
      3: [
        'Huh, tough crowd! Come back when you’re feeling waffley!',
        'Alright, easy there—and please don’t tell Maroon I’m only 16!',
      ],
    },
    initiatorLines: {
      green: {
        1: ['Whoa, easy Officer Green—well, ex-Officer Green!'],
        2: ['Still nice working with you, Green—just minus the elbows!'],
      },
      black: {
        1: ['Easy, Black—Rose already told my clone you’re annoying!'],
        2: ['Careful, Black—remember that £300 fine?'],
      },
      red: {
        1: ['Easy, Red—I already zapped your rogue clone Sliver once!'],
      },
    },
  },

  // Teal (Petty, impatient Court Judge — "Shut up!", "Case closed!", £300 fine / £4,000 bail "I'M RICH!", dropped keys grudge, Stickman Land plushie)
  teal: {
    npcId: 'teal',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'recoil',
        listenerReaction: 'double_take',
        durationFrames: 136,
        recoilSpeed: 3.8,
        hopVy: -1.4,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'none',
        durationFrames: 152,
        recoilSpeed: 2.8,
        hopVy: 0,
      },
      {
        mood: 'intense',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 164,
        recoilSpeed: 2.2,
        hopVy: 0,
        stepAwayDistancePx: 72,
        stepAwaySpeed: 2.0,
      }
    ),
    lines: {
      1: [
        'Shut up! You almost made me drop my keys again!',
        'Hey! Watch it—I’ll add that to my list!',
      ],
      2: [
        'Shut up! Keep poking and we’re handing this straight to the Crown Court!',
        'That’s a £300 fine right there—pay up!',
      ],
      3: [
        'Case closed! Stepping away before I sentence you to 3 years!',
        'Shut up! Moving over here—bail is £4,000, by the way!',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Black! You already made me drop my keys—watch it!'],
        2: ['Keep poking, Black, and you’re going straight back to prison for 3 years!'],
      },
      orange: {
        1: ['Orange! Careful—remember those 3 MINUTES in prison over my Stickman Land plushie?!'],
      },
      green: {
        1: ['You’re not Officer Green anymore—hands off!'],
      },
      blue: {
        1: ['Shut up, Blue—read your "Guide for Babies" somewhere else!'],
      },
    },
  },

  // Turquoise (15, Year 10 — quiet, sciencey girl, laptop, Cyan's sister, "NEVER TOUCH MY LAB AGAIN", 1-shots on Tuesdays, diagnosed Black's NPD)
  turquoise: {
    npcId: 'turquoise',
    tiers: makeStandardTiers(
      {
        mood: 'nervous',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 134,
        recoilSpeed: 4.5,
        hopVy: -2.8,
      },
      {
        mood: 'annoyed',
        pose: 'facepalm',
        listenerReaction: 'nervous_fidget',
        durationFrames: 148,
        recoilSpeed: 3.6,
        hopVy: -1.6,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'recoil_step',
        durationFrames: 162,
        recoilSpeed: 3.0,
        hopVy: 0,
        stepAwayDistancePx: 86,
        stepAwaySpeed: 2.5,
      }
    ),
    lines: {
      1: [
        'Ack! Watch it—I was right in the middle of something on my laptop!',
        'Excuse me—please don’t jolt me!',
      ],
      2: [
        'Seriously, stop poking—you’re worse than Orange pressing random buttons in my lab!',
        'Keep pushing your luck and hope today isn’t Tuesday.',
      ],
      3: [
        'Ugh—I’m moving over here. And NEVER TOUCH MY LAB!',
        'Way too loud here—going back to my laptop somewhere quiet.',
      ],
    },
    initiatorLines: {
      orange: {
        1: ['Orange!! Keep out of my personal space AND stay out of my lab!!'],
        2: ['Did you press the Turquoise Summoner again, Orange?! Back off!'],
      },
      black: {
        1: ['Black, having NPD is NOT an excuse to shove people.'],
      },
      white: {
        1: ['White?! Stay away from me—your Power Cutter 2000 was terrible anyway!'],
      },
      green: {
        1: ['Green! Watch it—and yes, you guys STILL owe me lab repairs!'],
      },
    },
  },

  // Cyan (16, Year 10 — sporty fit classmate & housemate in Room 2, football/basketball, 300 press-ups in 6 mins, Velociraptors, drums, £5 bet with Gold, Turquoise's brother — NOT a teacher or coach!)
  cyan: {
    npcId: 'cyan',
    tiers: makeStandardTiers(
      {
        mood: 'focused',
        pose: 'recoil',
        listenerReaction: 'double_take',
        durationFrames: 130,
        recoilSpeed: 4.2,
        hopVy: -2.0,
      },
      {
        mood: 'smug',
        pose: 'battle_stance',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.2,
        hopVy: -1.2,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 158,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 82,
        stepAwaySpeed: 2.4,
      }
    ),
    lines: {
      1: [
        'Whoa—watch it! You nearly ruined my 300-press-up count!',
        'Hey! Easy—you’re messing up my basketball dribble!',
      ],
      2: [
        'Quit poking me, bro—save it for a proper workout!',
        'Bro, I’m trying to win my £5 back from Gold, not get shoved!',
      ],
      3: [
        'Alright, my eyes are on you—AT ALL TIMES!! Stepping back!',
        'Nah, I’m heading over here before I lose my protein bar!',
      ],
    },
    initiatorLines: {
      green: {
        1: ['Easy, Green—I didn’t even play my drums in the house today!'],
        2: ['Whoa, Green! Save that energy for hide-and-seek, bro!'],
      },
      blue: {
        1: ['Whoa, Blue?! Still mad about me playing football in Room 2 all night?!'],
        2: ['Relax, Blue—I even watered your flowers when you were away!'],
      },
      black: {
        1: ['Hey Black—quit poking, you’re still quite annoying!'],
        2: ['Careful, Black—I carried you all the way to Turquoise’s lab once!'],
      },
      orange: {
        1: ['Whoa, Orange—watch the elbows, little bro!'],
      },
      red: {
        1: ['Hands off, Red—my eyes are on you!'],
      },
    },
  },

  // Rose (14, Year 9 — outcast but nice, camouflage, Room 3 pillow fights with Black, t-shirt designs, loves pancakes, HATES waffles/Silver, crushes on Black)
  rose: {
    npcId: 'rose',
    tiers: makeStandardTiers(
      {
        mood: 'nervous',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.4,
        hopVy: -2.6,
      },
      {
        mood: 'annoyed',
        pose: 'recoil',
        listenerReaction: 'nervous_fidget',
        durationFrames: 146,
        recoilSpeed: 3.6,
        hopVy: -1.4,
      },
      {
        mood: 'annoyed',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 162,
        recoilSpeed: 3.0,
        hopVy: 0,
        stepAwayDistancePx: 90,
        stepAwaySpeed: 2.5,
      }
    ),
    lines: {
      1: [
        'Oww! Hey—what was that for?!',
        'Whoa, careful! You almost messed up my t-shirt designs!',
      ],
      2: [
        'Hey, knock it off—I’m not in the mood for a pillow fight right now!',
        'Okay, okay—keep the jokes to a minimum, please!',
      ],
      3: [
        'Fine! I know when I’m not wanted—I’m going to go make pancakes!',
        'Yeeaaahhh... I’m out. Moving somewhere quieter!',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Oww—hey Black! Save it for our pillow fights in Room 3!'],
        2: ['Oh, you’re ON, Black—wait, no, hands off!'],
      },
      blue: {
        1: ['Careful, Blue—ask me for waffles again and I’m punching you!'],
      },
      green: {
        1: ['Green! Watch it—remember you’re LAST on my t-shirt list!'],
      },
      orange: {
        1: ['Easy, Orange—stop poking or I’m making your t-shirt AFTER Green’s!'],
      },
      red: {
        1: ['Hey! Watch it, Red—yeeaaahhh, definitely not sticking around for this!'],
      },
    },
  },

  // Yellow (14, Year 9 — HYPERACTIVE, nature manipulation dirt spikes, video games, bounces in Room 4, falls down stairs "MY BACK!")
  yellow: {
    npcId: 'yellow',
    tiers: makeStandardTiers(
      {
        mood: 'happy',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.8,
        hopVy: -3.2,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.8,
        hopVy: -2.0,
      },
      {
        mood: 'annoyed',
        pose: 'shrug',
        listenerReaction: 'recoil_step',
        durationFrames: 158,
        recoilSpeed: 3.4,
        hopVy: -1.4,
        stepAwayDistancePx: 88,
        stepAwaySpeed: 2.7,
      }
    ),
    lines: {
      1: [
        'Oww—MY BACK! Hey, watch it!!',
        'Whoa!! Hey, I was right in the middle of my video game!!',
      ],
      2: [
        'Heyyy!! Stop poking me—I need my entertainment D:',
        'Quit it or I’m molding dirt spikes like I did to Red!!',
      ],
      3: [
        'Okay okay TOO MUCH—bouncing way over here! Bye!!',
        'Nope nope nope, saving my back—moving over here!!',
      ],
    },
    initiatorLines: {
      green: {
        1: ['Green!! I waited till you were asleep to play video games, stop shoving me!!'],
      },
      red: {
        1: ['Watch it, Red—wanna get yeeted by dirt spikes again?!'],
      },
      orange: {
        1: ['Orange!! Don’t poke me or I’ll trip down the stairs again!!'],
      },
      black: {
        1: ['Hey Black!! Stop poking me—you don’t even like me, do you?!'],
      },
    },
  },

  // Purple (16, Year 10 — COMPLAINER, flight power, lives at Green's house, complains about Orange screaming & dumb stuff, became friends with Black)
  purple: {
    npcId: 'purple',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'recoil',
        listenerReaction: 'head_turn',
        durationFrames: 134,
        recoilSpeed: 4.0,
        hopVy: -1.6,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'none',
        durationFrames: 148,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'smug',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 162,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 86,
        stepAwaySpeed: 2.4,
      }
    ),
    lines: {
      1: [
        'Ugh, seriously?! What is WRONG with you?!',
        'Excuse me?! This is SO dumb!',
      ],
      2: [
        'Why do I ALWAYS have to tolerate this nonsense?!',
        'I have tolerated SO much today—stop poking me!',
      ],
      3: [
        'Ugh, this is pointless—I’m doing what I always do and LEAVING!',
        'Zero peace in this place—I’m moving over here!',
      ],
    },
    initiatorLines: {
      orange: {
        1: ['Orange! First the ear-piercing screaming, now poking?! I just CAN’T!'],
      },
      black: {
        1: ['Seriously, Black? And here I thought we were friends now!'],
      },
      green: {
        1: ['Green! Why did you even move us into this house if you’re gonna shove people?!'],
      },
    },
  },

  // Pink (15, Female, Year 10 — MEAN, teleportation power, lashes, calls people morons/stupid/weenie, "I AM NOT MALE!")
  pink: {
    npcId: 'pink',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.4,
        hopVy: -2.4,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 148,
        recoilSpeed: 3.4,
        hopVy: -1.4,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 162,
        recoilSpeed: 2.8,
        hopVy: 0,
        stepAwayDistancePx: 92,
        stepAwaySpeed: 2.6,
      }
    ),
    lines: {
      1: [
        'Excuse me?! Watch it, moron!',
        'Ugh, keep your clumsy hands off me!',
      ],
      2: [
        'Are you ACTUALLY stupid? Touch me again and see what happens!',
        'SHUT UP and back off before I teleport you somewhere horrible!',
      ],
      3: [
        'I cannot stand idiots like you. I’m moving.',
        'Don’t make me regret staying in this room—bye!',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Watch it, Black—look at my flipping eyelashes and back off!'],
        2: ['Seriously, Black?! I literally teleported you out of freefall and THIS is my thanks?!'],
      },
      orange: {
        1: ['Back off, Orange—you’re such a weenie!'],
      },
      blue: {
        1: ['Seriously, Blue? Didn’t I already fracture your arm at school?!'],
      },
      green: {
        1: ['Watch it, Green—I don’t care if you’re the oldest!'],
      },
    },
  },

  // Gold (13, Male, Year 8 — popular & cool, TikTok account with 4,000 followers, autographs, guitar lessons, flying, Velociraptors, Temu cardboard treadmill)
  gold: {
    npcId: 'gold',
    tiers: makeStandardTiers(
      {
        mood: 'smug',
        pose: 'recoil',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.0,
        hopVy: -1.8,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'annoyed',
        pose: 'shrug',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 84,
        stepAwaySpeed: 2.4,
      }
    ),
    lines: {
      1: [
        'Whoa—chill, bro! You nearly made me drop my phone mid-TikTok!',
        'Easy! Did you want my autograph or something?',
      ],
      2: [
        'Hey, watch it—I’m already 5 minutes late for my guitar lesson!',
        'Relax, man! My 4,000 TikTok followers are NOT gonna like this!',
      ],
      3: [
        'Alright, talk about a party pooper—moving over here!',
        'Too much chaos, bro—I’ve got a £5 workout bet with Cyan to keep!',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Chill out, Black—still mad I offered you my autograph?!'],
      },
      orange: {
        1: ['Easy, Orange—stop laughing at my TikTok comments AND stop poking me!'],
      },
      red: {
        1: ['Whoa, easy Red—don’t throw me into the desert again!'],
      },
    },
  },

  // Magenta (18, Female — "Cute one, only gives 1 chance", Super Speed, lives at Green's house, "It's Magenta, you idiots!", "Tick me off once and I will destroy you")
  magenta: {
    npcId: 'magenta',
    tiers: makeStandardTiers(
      {
        mood: 'focused',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.2,
        hopVy: -2.2,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 82,
        stepAwaySpeed: 2.6,
      }
    ),
    lines: {
      1: [
        'Whoa—excuse me, dum-dum?! Watch where you’re poking!',
        'Hey! Careful—I only give ONE chance!',
      ],
      2: [
        'Tick me off one more time and I WILL destroy you!',
        'Seriously? You’re pushing your luck with a speedster!',
      ],
      3: [
        'Right, that’s it! I cannot be around such an idiotic colour! Hmmph!',
        'Bored of this already—zipping out of your way!',
      ],
    },
    initiatorLines: {
      green: {
        1: ['Don’t shove me, Green—you’re only older than me by ONE year!'],
      },
      blue: {
        1: ['Wait, Blue—are you being possessed again or just rude?!'],
      },
      orange: {
        1: ['Orange! It’s MAGENTA, not a Pink clone—watch it!'],
      },
    },
  },

  // Brown (16, Male — CHILL, works for Red / Evil Alliance, necromancy, "Womp womp", "I want my pay!", "Ooh, custard creams!", "unnecessarily mean")
  brown: {
    npcId: 'brown',
    tiers: makeStandardTiers(
      {
        mood: 'chill',
        pose: 'recoil',
        listenerReaction: 'head_turn',
        durationFrames: 132,
        recoilSpeed: 3.8,
        hopVy: -1.4,
      },
      {
        mood: 'annoyed',
        pose: 'shrug',
        listenerReaction: 'none',
        durationFrames: 146,
        recoilSpeed: 2.8,
        hopVy: 0,
      },
      {
        mood: 'chill',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 78,
        stepAwaySpeed: 2.0,
      }
    ),
    lines: {
      1: [
        'Whoa there—easy. I’m off the clock right now.',
        'Hey, watch it—you almost made me drop my custard creams.',
      ],
      2: [
        'I’m sorry, but that was unnecessarily mean.',
        'Keep poking and I’m telling Red I want hazard pay.',
      ],
      3: [
        'Womp womp. I’m heading over here to chill.',
        'Too much effort for zero pay—see ya.',
      ],
    },
    initiatorLines: {
      red: {
        1: ['Boss, chill—if you want me to stay, I want my pay, not a shove!'],
      },
      blue: {
        1: ['Womp womp, Blue. Still mad I left you with Cyan?'],
      },
      black: {
        1: ['Relax, Black—I’m not dragging you to Red’s bunker today.'],
      },
      orange: {
        1: ['Easy, Orange—I’m off kidnapping duty today.'],
      },
    },
  },

  // Bronze (Deadpan school referee "3 2 1 GO" / "K.O." + local news anchor & Rainbow Mart Wotsits ad announcer)
  bronze: {
    npcId: 'bronze',
    tiers: makeStandardTiers(
      {
        mood: 'nervous',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.2,
        hopVy: -2.4,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'nervous_fidget',
        durationFrames: 146,
        recoilSpeed: 3.2,
        hopVy: -1.2,
      },
      {
        mood: 'annoyed',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.6,
        hopVy: 0,
        stepAwayDistancePx: 82,
        stepAwaySpeed: 2.3,
      }
    ),
    lines: {
      1: [
        'Chill out. Folks, we’re getting reports of shoving on the streets.',
        'Whoa—watch the mic! Nearly dropped my Rainbow Mart flyers!',
      ],
      2: [
        '3, 2, 1... stop poking me.',
        'Breaking news: someone can’t keep their elbows to themselves.',
      ],
      3: [
        'K.O. Stepping out of poke range.',
        'Back to the studio—moving three paces over here.',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Chill out, Black! Save it for the £2 Wotsits sale at Rainbow Mart!'],
      },
      red: {
        1: ['Folks, Red is shoving the local news crew again.'],
      },
    },
  },

  // Maroon (Grumpy police guard & city warden — "LEAVE ME ALONE!", "WILL YOU STOP SINGING?!", banned Blue for breaking his window)
  maroon: {
    npcId: 'maroon',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'recoil',
        listenerReaction: 'head_turn',
        durationFrames: 134,
        recoilSpeed: 3.8,
        hopVy: -1.2,
      },
      {
        mood: 'intense',
        pose: 'cross_arms',
        listenerReaction: 'none',
        durationFrames: 148,
        recoilSpeed: 2.8,
        hopVy: 0,
      },
      {
        mood: 'annoyed',
        pose: 'facepalm',
        listenerReaction: 'recoil_step',
        durationFrames: 164,
        recoilSpeed: 2.2,
        hopVy: 0,
        stepAwayDistancePx: 92,
        stepAwaySpeed: 2.2,
      }
    ),
    lines: {
      1: [
        'OI! Watch it!',
        'LEAVE ME ALONE!',
      ],
      2: [
        'There’s burglars on the loose and you’re poking me?! LEAVE ME ALONE!',
        'Quit shoving before you break my window too!',
      ],
      3: [
        'Wooow, greeaaattt—I’m walking over here. LEAVE ME ALONE!',
        'That’s it—out you go, I’m moving away!',
      ],
    },
    initiatorLines: {
      blue: {
        1: ['OI, Blue! You’re already on thin ice after breaking my window!'],
      },
      green: {
        1: ['Green! You already quit the force—LEAVE ME ALONE!'],
      },
      orange: {
        1: ['Slow down, Orange—LEAVE ME ALONE!'],
      },
    },
  },

  // Aquamarine (Turquoise's Childhood Friend — bright, curious creek explorer in-game)
  aquamarine: {
    npcId: 'aquamarine',
    tiers: makeStandardTiers(
      {
        mood: 'happy',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.8,
        hopVy: -3.2,
      },
      {
        mood: 'nervous',
        pose: 'recoil',
        listenerReaction: 'nervous_fidget',
        durationFrames: 146,
        recoilSpeed: 3.8,
        hopVy: -1.8,
      },
      {
        mood: 'annoyed',
        pose: 'shrug',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 3.2,
        hopVy: -1.2,
        stepAwayDistancePx: 92,
        stepAwaySpeed: 2.7,
      }
    ),
    lines: {
      1: [
        'Whoa—splash! Almost dropped my field notebook!',
        'Haha, hey! You startled me!',
      ],
      2: [
        'Heyy, watch the elbows—I’m trying to listen to the creek!',
        'Whoa, again?! Easy with the bumps!',
      ],
      3: [
        'Okay, okay—drifting downstream a couple paces!',
        'Giving myself a calmer spot over here!',
      ],
    },
    initiatorLines: {
      orange: {
        1: ['Whoa, Orange—you bounce like a skipping stone!'],
      },
    },
  },

  // Charcoal (Birthday Boys — obnoxious bragging kid who lied about Spider-Man, 50 clowns, cowboys & Harry Styles at his party, punched by Black & telekinesised by Blue)
  charcoal: {
    npcId: 'charcoal',
    tiers: makeStandardTiers(
      {
        mood: 'smug',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.2,
        hopVy: -2.0,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 148,
        recoilSpeed: 3.2,
        hopVy: -1.0,
      },
      {
        mood: 'annoyed',
        pose: 'shrug',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.6,
        hopVy: 0,
        stepAwayDistancePx: 86,
        stepAwaySpeed: 2.3,
      }
    ),
    lines: {
      1: [
        'Whoa—hey! Watch it! Did you even hear about my EPIC birthday party?!',
        'Ow! You wouldn’t shove me in front of my 50 clowns!',
      ],
      2: [
        'Okay fine, I made up Spider-Man—stop poking me!',
        'You’re just jealous you missed my huge inflatable course!',
      ],
      3: [
        'Ugh, fine—stepping away! You guys have NO taste in parties!',
        'Okay, okay—moving over here before someone throws me down the street!',
      ],
    },
    initiatorLines: {
      black: {
        1: ['Hey Black—you ALREADY punched me last week, chill!'],
      },
      blue: {
        1: ['Whoa, Blue—don’t telekinesis me out of the way again!'],
      },
    },
  },

  // Coral (Market Lane Stall Keeper — warm, lively town stall keeper in-game)
  coral: {
    npcId: 'coral',
    tiers: makeStandardTiers(
      {
        mood: 'happy',
        pose: 'shock_jolt',
        listenerReaction: 'double_take',
        durationFrames: 132,
        recoilSpeed: 4.2,
        hopVy: -2.2,
      },
      {
        mood: 'annoyed',
        pose: 'point_accuse',
        listenerReaction: 'lean_in',
        durationFrames: 146,
        recoilSpeed: 3.2,
        hopVy: -1.0,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'recoil_step',
        durationFrames: 160,
        recoilSpeed: 2.6,
        hopVy: 0,
        stepAwayDistancePx: 74,
        stepAwaySpeed: 2.2,
      }
    ),
    lines: {
      1: [
        'Whoa—watch the cinnamon tray! Fresh out of the oven!',
        'Hey there! Careful by the market stall!',
      ],
      2: [
        'Oi, elbows off the counter—my bunting took twenty minutes!',
        'Come on now, save the jostling for rush hour!',
      ],
      3: [
        'Stepping back from the counter till you cool off—no extra frosting for pokers!',
        'Alright, cheeky—give the stall keeper some room!',
      ],
    },
    initiatorLines: {
      orange: {
        1: ['Whoa, Orange—don’t bump the cinnamon bun stack!'],
      },
      green: {
        1: ['Careful, Green—keep Market Lane upright!'],
      },
    },
  },

  // Grey (Evil Alliance · 12-year-old shapeshifter — depressed, deadpan, no-nonsense)
  grey: {
    npcId: 'grey',
    tiers: makeStandardTiers(
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'head_turn',
        durationFrames: 136,
        recoilSpeed: 3.0,
        hopVy: 0,
      },
      {
        mood: 'annoyed',
        pose: 'cross_arms',
        listenerReaction: 'head_turn',
        durationFrames: 152,
        recoilSpeed: 2.6,
        hopVy: 0,
      },
      {
        mood: 'intense',
        pose: 'point_accuse',
        listenerReaction: 'recoil_step',
        durationFrames: 170,
        recoilSpeed: 2.4,
        hopVy: 0,
        stepAwayDistancePx: 84,
        stepAwaySpeed: 1.9,
      }
    ),
    lines: {
      1: [
        "...Seriously? I'm a no-nonsense kind of guy.",
        "Didn't I tell you to keep your distance.",
      ],
      2: [
        "I'm 12 and already too tired for this. Knock it off.",
        "Keep shoving and I'll shapeshift into a brick wall next time.",
      ],
      3: [
        "Fine. I'm stepping over here. No news is great news.",
        "Not worth my energy. Go bother Red instead.",
      ],
    },
    initiatorLines: {
      red: {
        1: ["Cut it out, Red. You're supposed to be on the same side."],
      },
      white: {
        1: ["Was that part of the plan, White, or are you just bored."],
      },
      orange: {
        1: ["Stop poking me, Orange. I'm 12, not a trampoline."],
      },
    },
  },
};

export function getEffectiveEscalationCount(
  tracker: NpcPhysicalEscalationTracker | undefined,
  currentFrame: number
): number {
  if (!tracker || tracker.count <= 0) return 0;
  if (currentFrame - tracker.lastHitFrame >= NPC_ESCALATION_DECAY_FRAMES) {
    return 0;
  }
  return Math.max(0, Math.min(3, tracker.count));
}

export function isNpcOnPhysicalReactionCooldown(
  tracker: NpcPhysicalEscalationTracker | undefined,
  currentFrame: number
): boolean {
  if (!tracker) return false;
  return currentFrame - tracker.lastHitFrame < NPC_REACTION_HIT_COOLDOWN_FRAMES;
}

/**
 * Resolves the character-specific reaction, escalation tier, animation params,
 * and anti-repetition dialogue line for a harmless physical interaction.
 */
export function resolvePhysicalReaction(params: {
  npcId: ColouriteNpcId;
  initiatorId: FighterId;
  kind: PhysicalInteractionKind;
  currentFrame: number;
  tracker?: NpcPhysicalEscalationTracker;
}): ResolvedPhysicalReaction {
  const profile =
    PHYSICAL_REACTION_PROFILES[params.npcId] ?? PHYSICAL_REACTION_PROFILES.blue;
  const prevCount = getEffectiveEscalationCount(params.tracker, params.currentFrame);
  const nextCount = Math.min(3, prevCount + 1);
  const tier = nextCount as PhysicalReactionTier;
  const behavior = profile.tiers[tier];

  // Build candidate lines prioritized by: initiator-specific -> sprint-bump -> tier default
  const candidatePool: Array<{ id: string; text: string }> = [];

  const initLines = profile.initiatorLines?.[params.initiatorId]?.[tier];
  if (initLines && initLines.length > 0) {
    initLines.forEach((text, idx) => {
      candidatePool.push({
        id: `${params.npcId}_${params.initiatorId}_t${tier}_i${idx}`,
        text,
      });
    });
  }

  if (
    params.kind === 'sprint_bump' &&
    tier === 1 &&
    profile.sprintBumpLines &&
    profile.sprintBumpLines.length > 0
  ) {
    profile.sprintBumpLines.forEach((text, idx) => {
      candidatePool.push({
        id: `${params.npcId}_sprint_${idx}`,
        text,
      });
    });
  }

  const tierLines = profile.lines[tier];
  tierLines.forEach((text, idx) => {
    candidatePool.push({
      id: `${params.npcId}_t${tier}_d${idx}`,
      text,
    });
  });

  const recentSet = new Set(params.tracker?.recentLineIds ?? []);
  const freshCandidate = candidatePool.find((c) => !recentSet.has(c.id));
  // If every candidate in this tier was recently used, pick the least-recently-used one
  let chosen = freshCandidate ?? candidatePool[0];
  if (!freshCandidate && candidatePool.length > 1) {
    const recentOrder = params.tracker?.recentLineIds ?? [];
    let bestRank = Infinity;
    for (const cand of candidatePool) {
      const idx = recentOrder.indexOf(cand.id);
      const rank = idx === -1 ? -1 : idx;
      if (rank < bestRank) {
        bestRank = rank;
        chosen = cand;
      }
    }
  }

  const nextRecent = [
    ...(params.tracker?.recentLineIds ?? []).filter((id) => id !== chosen.id),
    chosen.id,
  ].slice(-NPC_RECENT_REACTION_LINES_LIMIT);

  return {
    tier,
    lineId: chosen.id,
    bubbleText: chosen.text,
    mood: behavior.mood,
    pose: behavior.pose,
    listenerReaction: behavior.listenerReaction,
    durationFrames: behavior.durationFrames,
    recoilSpeed:
      params.kind === 'sprint_bump'
        ? behavior.recoilSpeed * 1.15
        : behavior.recoilSpeed,
    hopVy: behavior.hopVy,
    stepAwayDistancePx: behavior.stepAwayDistancePx ?? 0,
    stepAwaySpeed: behavior.stepAwaySpeed ?? 2.3,
    nextTracker: {
      count: nextCount,
      lastHitFrame: params.currentFrame,
      recentLineIds: nextRecent,
    },
    escalatedToTier3: tier === 3 && prevCount < 3,
  };
}
