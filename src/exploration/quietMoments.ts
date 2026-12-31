import { FighterId } from '../engine/types';
import {
  AreaId,
  DialogueLine,
  ExplorationActiveDialogue,
  QuietMomentId,
} from './types';

export interface QuietMomentDefinition {
  id: QuietMomentId;
  areaId: AreaId;
  roomLabel: string;
  title: string;
  subtitle: string;
  featuredFighterId: FighterId;
  accentColor: string;
  /** Ambient opening observation before the active Colourite's personal reflection */
  sceneIntro: string;
  /** Character-voiced quiet reflections for all 6 playable Colourites */
  characterReflections: Record<FighterId, { mood: DialogueLine['mood']; lines: string[] }>;
}

const FIGHTER_SPEAKER_META: Record<
  FighterId,
  { name: string; color: string; role: string }
> = {
  green: { name: 'Green', color: '#1E8A44', role: 'Eldest Housemate' },
  blue: { name: 'Blue', color: '#1E64D8', role: 'Voice of Reason' },
  black: { name: 'Black', color: '#1F2937', role: 'Sarcastic Orb-Bonder' },
  orange: { name: 'Orange', color: '#F97316', role: 'Youngest Housemate' },
  red: { name: 'Red', color: '#EF4444', role: 'Power-Stealing Rival' },
  white: { name: 'White', color: '#0284C7', role: 'Crafty Mastermind' },
};

/**
 * Update 2D.3 Phase 4: Six Character Quiet Moments across Green's House named bedrooms.
 *
 * Canon discipline:
 * - Honours every room's established lore (including Black's bare floorboards and lone floor pillow — zero added furniture).
 * - Optional, zero gating, zero £ farming; gives players warm character reflections on every bedroom revisit.
 */
export const QUIET_MOMENT_CATALOGUE: Record<QuietMomentId, QuietMomentDefinition> = {
  moment_bedroom_green: {
    id: 'moment_bedroom_green',
    areaId: 'bedroom_green',
    roomLabel: "Green & Yellow's Room",
    title: 'House Ledger & Quiet Corner',
    subtitle: '2nd Floor · Quiet Moment',
    featuredFighterId: 'green',
    accentColor: '#1E8A44',
    sceneIntro:
      "Afternoon light settles across Green's neatly folded duvet and a dog-eared house notebook tucked beside Yellow's paused console.",
    characterReflections: {
      green: {
        mood: 'chill',
        lines: [
          "Quiet up here for once. No kitchen alarms, no doorbell, and nobody yelling about who nicked the last tea bag.",
          "Half the pages in this notebook are rent reminders and grocery lists, sure — but it still beats living anywhere else.",
        ],
      },
      blue: {
        mood: 'happy',
        lines: [
          "Green pretends he doesn't keep a strict colour-coded house checklist, yet his bed corners are practically military-grade.",
          "Funny how peaceful this room gets when Yellow's down in the garden and the stairs stop creaking.",
        ],
      },
      black: {
        mood: 'smug',
        lines: [
          "Look at this place — folded blanket, tidy plant, zero scorch marks. Honestly makes my floor pillow downstairs look avant-garde.",
          "Still, credit to Green. Somebody's gotta keep the roof over all our heads.",
        ],
      },
      orange: {
        mood: 'happy',
        lines: [
          "Whoa, Yellow paused his game right before the boss door! Don't worry, I'm not touching the controller... probably.",
          "Green's half of the room always smells like fresh laundry and sensible decisions.",
        ],
      },
      red: {
        mood: 'annoyed',
        lines: [
          "Hmph. Neatly tucked sheets and a tiny houseplant. Classic Green — everything orderly right down to the floorboards.",
          "Not gonna lie though, having a whole house of mates backing you up isn't a terrible setup.",
        ],
      },
      white: {
        mood: 'focused',
        lines: [
          "An immaculate bed opposite a glowing console and a potted fern. You can tell everything about Green and Yellow's dynamic in one glance.",
          "Quiet rooms like this are where half the best plans actually get thought through.",
        ],
      },
    },
  },

  moment_bedroom_blue: {
    id: 'moment_bedroom_blue',
    areaId: 'bedroom_blue',
    roomLabel: "Blue & Cyan's Room",
    title: 'Colour-Coded Study Desk',
    subtitle: '2nd Floor · Quiet Moment',
    featuredFighterId: 'blue',
    accentColor: '#1E64D8',
    sceneIntro:
      "Rows of tabbed revision notebooks sit millimetres apart on Blue's desk, neatly separated from Cyan's indoor trainers and training cones.",
    characterReflections: {
      blue: {
        mood: 'chill',
        lines: [
          "Every highlighter capped, every notebook lined up straight, and not a single muddy footprint on my half of the carpet.",
          "It's nice taking five minutes up here to breathe before somebody invents a brand-new crisis downstairs.",
        ],
      },
      green: {
        mood: 'happy',
        lines: [
          "Blue's desk always looks like a stationery catalogue. Even his spare pencils are sorted by length.",
          "Honestly, half the reason this house still functions is because Blue writes things down before the rest of us forget.",
        ],
      },
      black: {
        mood: 'smug',
        lines: [
          "Ten bucks says if I tilt one of Blue's notebooks three degrees to the left, he'll sense it from Town Centre.",
          "Nah — I'll leave it straight today. Even Blue deserves a quiet afternoon.",
        ],
      },
      orange: {
        mood: 'chill',
        lines: [
          "How does Blue read that many textbooks without falling asleep? At least Cyan's football keeps the room lively!",
          "Still, it's weirdly calming up here. Good spot to catch your breath.",
        ],
      },
      red: {
        mood: 'focused',
        lines: [
          "Notebooks stacked like bricks and a training whistle on the shelf. Blue's always over-prepared for everything.",
          "Fair play — it's why he's never an easy fight when things actually kick off.",
        ],
      },
      white: {
        mood: 'smug',
        lines: [
          "Structured notes, clean margins, clear contingency plans. Blue and I would make a terrifying chess club if we weren't on opposite sides.",
          "Refreshing to stand in a room where someone actually values organisation.",
        ],
      },
    },
  },

  moment_bedroom_orange: {
    id: 'moment_bedroom_orange',
    areaId: 'bedroom_orange',
    roomLabel: "Orange's Room",
    title: 'Arcade Poster & Comic Stack',
    subtitle: '2nd Floor · Quiet Moment',
    featuredFighterId: 'orange',
    accentColor: '#F97316',
    sceneIntro:
      "A bright wall of retro arcade posters hangs over Orange's console shelf, flanked by dog-eared comic annuals and spare high-score slips.",
    characterReflections: {
      orange: {
        mood: 'happy',
        lines: [
          "Best room in the whole house! Comic stack on the left, console dead centre, and all my arcade receipts taped right where I can see 'em.",
          "Even when I'm rushing around town all day, landing back here feels like hitting a save point.",
        ],
      },
      green: {
        mood: 'chill',
        lines: [
          "I swear the comic stack gets two inches taller every week, yet Orange still knows the exact page of every panel.",
          "Good kid. Loud as a fire alarm sometimes, sure, but the house wouldn't feel right without him.",
        ],
      },
      blue: {
        mood: 'happy',
        lines: [
          "Chaos by my standards, obviously — though somehow every controller cable is coiled up neatly beside the telly.",
          "Orange puts his whole heart into whatever he's excited about. Hard not to smile at that.",
        ],
      },
      black: {
        mood: 'chill',
        lines: [
          "Bright orange everything, arcade tickets pinned to the wall, zero chill. Yep, definitely the youngest's room.",
          "Still, gotta respect the dedication to beating every leaderboard in town.",
        ],
      },
      red: {
        mood: 'smug',
        lines: [
          "Look at all these arcade posters. The kid's got endless energy, I'll give him that.",
          "Kind of reminds me of chasing high scores before things got complicated.",
        ],
      },
      white: {
        mood: 'chill',
        lines: [
          "Uncluttered joy in poster form. No grand schemes here — just fast runs, loud games, and comic books.",
          "There is something genuinely enviable about keeping life that straightforward.",
        ],
      },
    },
  },

  moment_bedroom_black: {
    id: 'moment_bedroom_black',
    areaId: 'bedroom_black',
    roomLabel: "Rose & Black's Room",
    title: "Black's Bare Corner",
    subtitle: '2nd Floor · Quiet Moment',
    featuredFighterId: 'black',
    accentColor: '#1F2937',
    sceneIntro:
      "Bare floorboards and a single flat floor pillow rest quietly opposite Rose's neat bed — completely uncluttered, just how Black has always left it.",
    characterReflections: {
      black: {
        mood: 'chill',
        lines: [
          "Bare floorboards, one flat pillow, zero fuss. Everyone keeps asking why I don't drag a mattress in here — truth is, I sleep fine right here.",
          "Nice and quiet on this side of the room. Rose doesn't bother me, I don't bother Rose. Ideal arrangement.",
        ],
      },
      green: {
        mood: 'annoyed',
        lines: [
          "Still just the lone floor pillow on bare wood. I've offered to help haul a proper bed frame up the stairs three times and Black just shrugs.",
          "Stubborn as ever — though I suppose he likes having his own quiet space.",
        ],
      },
      blue: {
        mood: 'nervous',
        lines: [
          "My back aches just looking at that flat pillow on bare floorboards, yet Black insists it's peak minimalism.",
          "Still, the room's strangely peaceful when it's just afternoon dust drifting across the timber.",
        ],
      },
      orange: {
        mood: 'focused',
        lines: [
          "Not even a bedside lamp or a comic book — just one pillow and a huge stretch of wooden floor!",
          "Black's cool like that, though. Acts grumpy, still shows up whenever any of us actually need backup.",
        ],
      },
      red: {
        mood: 'chill',
        lines: [
          "No bed, no clutter, just bare boards and a single pillow. Honestly? I respect not pretending to care about interior design.",
          "Black's always been the hardest one in this house to rattle.",
        ],
      },
      white: {
        mood: 'focused',
        lines: [
          "Absolute zero excess. A lone floor pillow across from Rose's tidy half of the room.",
          "Someone who needs that little to stay comfortable is never easy to bribe or corner.",
        ],
      },
    },
  },

  moment_bedroom_purple: {
    id: 'moment_bedroom_purple',
    areaId: 'bedroom_purple',
    roomLabel: "Purple's Room",
    title: 'Third-Floor Writing Desk',
    subtitle: '3rd Floor · Quiet Moment',
    featuredFighterId: 'red',
    accentColor: '#7E22CE',
    sceneIntro:
      "Soft dusk-violet light drifts across Purple's writing desk and lavender dresser, high above the street chatter two storeys below.",
    characterReflections: {
      red: {
        mood: 'chill',
        lines: [
          "All the way up on the third floor you can barely hear Oak Lane outside. Almost as quiet as the desert dunes at sunset.",
          "Never thought I'd admit it, but this house actually has a pretty decent view from up here.",
        ],
      },
      green: {
        mood: 'chill',
        lines: [
          "Purple keeps the third floor calmer than the whole downstairs combined. Crisp desk, neat notebooks, zero drama.",
          "Good reminder to pause once in a while instead of sprinting from errand to errand.",
        ],
      },
      blue: {
        mood: 'happy',
        lines: [
          "Now THIS is a proper study corner. Quiet elevation, clean desk surface, and zero treadmill noise from the basement.",
          "Purple really nailed the peaceful atmosphere up here.",
        ],
      },
      black: {
        mood: 'chill',
        lines: [
          "Three flights up and suddenly nobody's asking me to fix the porch or pay a fine. Not bad at all.",
          "Purple's got the right idea hiding out on the top landing.",
        ],
      },
      orange: {
        mood: 'chill',
        lines: [
          "Whoa, it's super quiet up on the third floor! Even my footsteps sound softer up here.",
          "Purple's desk looks like somewhere you'd write a really cool adventure story.",
        ],
      },
      white: {
        mood: 'focused',
        lines: [
          "High elevation, uncluttered desk, calm lavender tones. A remarkably composed room tucked above a chaotic household.",
          "Every neighbourhood needs at least one quiet vantage point like this.",
        ],
      },
    },
  },

  moment_bedroom_pink: {
    id: 'moment_bedroom_pink',
    areaId: 'bedroom_pink',
    roomLabel: "Pink's Room",
    title: 'Third-Floor Vanity & Keepsake Chest',
    subtitle: '3rd Floor · Quiet Moment',
    featuredFighterId: 'white',
    accentColor: '#DB2777',
    sceneIntro:
      "Warm daylight glances off Pink's polished vanity mirror and pastel storage chest, catching faint sparkles of stray teleporter dust in the air.",
    characterReflections: {
      white: {
        mood: 'happy',
        lines: [
          "Style, precision, and a shortcut out of any room in a blink — Pink understands presentation better than almost anyone in town.",
          "A brief pause up here before heading back out is time well spent.",
        ],
      },
      green: {
        mood: 'happy',
        lines: [
          "Pink always manages to keep her room spotless — probably helps when you can teleport laundry straight downstairs in half a second.",
          "Makes the whole third floor feel bright and welcoming.",
        ],
      },
      blue: {
        mood: 'chill',
        lines: [
          "Every ribbon and trinket box lined up with surprising care. Still faintly smells like static ozone from Pink's teleports.",
          "Always a refreshing stop whenever you make it up to the top floor.",
        ],
      },
      black: {
        mood: 'smug',
        lines: [
          "Way too bright and cheerful for my taste, obviously — though I'll admit the room's got style.",
          "Least Pink never leaves teleport sparks on my floor pillow downstairs.",
        ],
      },
      orange: {
        mood: 'happy',
        lines: [
          "Cool! There's still tiny pink sparkles drifting near the mirror from when Pink zipped out earlier!",
          "Definitely the brightest room in Green's whole house.",
        ],
      },
      red: {
        mood: 'smug',
        lines: [
          "Bright colours, neat mirror, and zero dust anywhere. Pink clearly doesn't let anyone mess with her space.",
          "Fair enough — everyone needs a corner of their own.",
        ],
      },
    },
  },
};

export const ALL_QUIET_MOMENTS: readonly QuietMomentDefinition[] =
  Object.values(QUIET_MOMENT_CATALOGUE);

export const VALID_QUIET_MOMENT_IDS = new Set<QuietMomentId>(
  ALL_QUIET_MOMENTS.map((m) => m.id)
);

export function getQuietMomentById(id: QuietMomentId): QuietMomentDefinition {
  return QUIET_MOMENT_CATALOGUE[id];
}

export function getQuietMomentForArea(
  areaId: AreaId
): QuietMomentDefinition | null {
  return ALL_QUIET_MOMENTS.find((m) => m.areaId === areaId) ?? null;
}

export function buildQuietMomentDialogue(
  momentId: QuietMomentId,
  avatarId: FighterId
): ExplorationActiveDialogue {
  const def = QUIET_MOMENT_CATALOGUE[momentId];
  const meta = FIGHTER_SPEAKER_META[avatarId];
  const reflection = def.characterReflections[avatarId];

  const lines: DialogueLine[] = [
    {
      speakerId: avatarId,
      speakerName: def.title,
      speakerColor: def.accentColor,
      mood: 'chill',
      text: def.sceneIntro,
    },
    ...reflection.lines.map((text) => ({
      speakerId: avatarId,
      speakerName: meta.name,
      speakerColor: meta.color,
      mood: reflection.mood,
      text,
    })),
  ];

  return {
    npcId: avatarId,
    npcName: `${meta.name} · ${def.roomLabel}`,
    npcRole: def.subtitle,
    npcColor: def.accentColor,
    playableFighterId: null,
    canSwap: false,
    canSpar: false,
    lines,
    lineIndex: 0,
  };
}
