import type { ArenaWeather, FighterId } from '../engine/types';
import {
  AreaId,
  ColouriteNpcId,
  DialogueLine,
  DynamicEventHudSummary,
  DynamicEventId,
  DynamicEventVisualKind,
  ExplorationActiveDialogue,
} from './types';
import {
  getTimeOfDayPeriod,
  normalizeWorldDay,
  normalizeWorldMinutes,
  TimeOfDayPeriod,
} from './worldTime';

/**
 * Update 2D.5 Phase 3 — Dynamic Neighbourhood Events.
 *
 * Pure, decoupled definitions and deterministic scheduling helpers for
 * time-of-day neighbourhood happenings across Oak Lane, Forest District,
 * COLOURS High, Town Centre, Downtown, and the Sandy Desert.
 *
 * Design guarantees:
 * - Canon-grounded, concise, and character-voiced for all 6 playable Colourites.
 * - Strict discovery masking: events only surface for areas the player has
 *   already visited (`discoveredAreaIds`), never spoiling undiscovered zones.
 * - Optional & non-intrusive: zero combat/story gating, strictly capped daily
 *   community tokens (once per `${eventId}@d${worldDay}`), and lower interact
 *   priority than doors, NPCs, errands, shops, and set pieces.
 */

export interface DynamicEventVignetteSpec {
  mood: DialogueLine['mood'];
  hostReply: string;
  avatarLine: string;
}

export interface DynamicEventDefinition {
  id: DynamicEventId;
  areaId: AreaId;
  periods: readonly TimeOfDayPeriod[];
  /** Optional day-parity filter (0 = all days, 1 = odd days, 2 = even days) for organic rotation */
  dayCadence: 'daily' | 'odd' | 'even';
  x: number;
  range: number;
  title: string;
  subtitle: string;
  entryNotice: string;
  promptText: string;
  visualKind: DynamicEventVisualKind;
  accentColor: string;
  secondaryColor: string;
  hostNpcId: ColouriteNpcId;
  hostName: string;
  hostRole: string;
  hostColor: string;
  participantNpcIds: readonly ColouriteNpcId[];
  /** Optional modest daily community token (£0..£5) awarded at most once per event-day */
  dailyRewardPounds: number;
  dailyRewardNote: string | null;
  vignettes: Record<FighterId, DynamicEventVignetteSpec>;
}

export const DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS = 40;

export const DYNAMIC_EVENTS: readonly DynamicEventDefinition[] = [
  {
    id: 'evt_waffle_rush',
    areaId: 'neighbourhood_street',
    periods: ['morning'],
    dayCadence: 'daily',
    x: 1440,
    range: 92,
    title: "Silver's Morning Waffle Rush",
    subtitle: 'Oak Lane · Fresh Batch Out',
    entryNotice: "Fresh waffles are steaming down by Silver's Waffle Stand.",
    promptText: 'Help Pass Napkins at Waffle Stand',
    visualKind: 'waffle_steam',
    accentColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
    hostNpcId: 'silver',
    hostName: 'Silver',
    hostRole: 'Waffle Stand Owner',
    hostColor: '#94A3B8',
    participantNpcIds: ['silver', 'maroon', 'brown'],
    dailyRewardPounds: 4,
    dailyRewardNote: 'Silver slips you £4 from the tip jar for helping with the morning queue.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Morning, Green! Grab a stack of napkins for the queue — the cinnamon iron's working overtime.",
        avatarLine: "Smells brilliant out here, Silver. Always good to see Oak Lane awake early.",
      },
      blue: {
        mood: 'chill',
        hostReply: "Two crisp batches just came off the grill, Blue. Keep the syrup bottles lined up for me?",
        avatarLine: "Already sorted by flavour, Silver. You've got half the street waiting patiently.",
      },
      black: {
        mood: 'smug',
        hostReply: "Careful, Black — one sarcastic look at the queue and Maroon will order six more.",
        avatarLine: "Relax, I'm only here for the waffle smell. Here's your napkin stack.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Whoa, steady hands, Orange! Thanks for passing the plates down the counter!",
        avatarLine: "Best job on Oak Lane! Do we get extra syrup on the tester waffles?",
      },
      red: {
        mood: 'smug',
        hostReply: "Didn't peg you for morning waffle duty, Red, but I'll take the extra pair of hands.",
        avatarLine: "Tch. Keep the griddle hot — I like my breakfast fast, not standing in a line.",
      },
      white: {
        mood: 'focused',
        hostReply: "Efficient timing as usual, White. Hand those trays across before they cool.",
        avatarLine: "A well-run queue moves twice as fast. Impressive turnover this morning, Silver.",
      },
    },
  },
  {
    id: 'evt_mart_restock',
    areaId: 'rainbow_mart',
    periods: ['morning'],
    dayCadence: 'odd',
    x: 780,
    range: 90,
    title: 'Rainbow Mart Wotsits Delivery',
    subtitle: 'Rainbow Mart · Fresh Crates',
    entryNotice: 'Magenta just wheeled out a fresh morning shipment of Wotsits crates.',
    promptText: 'Straighten Wotsits Delivery Stack',
    visualKind: 'mart_crates',
    accentColor: '#EC4899',
    secondaryColor: '#FCE7F3',
    hostNpcId: 'magenta',
    hostName: 'Magenta',
    hostRole: 'Rainbow Mart Clerk',
    hostColor: '#D946EF',
    participantNpcIds: ['magenta', 'turquoise', 'charcoal'],
    dailyRewardPounds: 4,
    dailyRewardNote: 'Magenta hands over £4 for helping stack the fresh Wotsits crates.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Lifesaver, Green! These cheese puff boxes arrived ten minutes early and nearly blocked aisle one.",
        avatarLine: "Happy to help, Magenta — if we run out of Wotsits at home, Orange stages a protest.",
      },
      blue: {
        mood: 'chill',
        hostReply: "Honestly, Blue, you stack displays straighter than the delivery driver ever manages.",
        avatarLine: "Labels facing forward, heaviest cartons at the base. That shelf won't budge.",
      },
      black: {
        mood: 'chill',
        hostReply: "Look at you lending a hand before noon, Black. Don't worry, I won't tell anyone.",
        avatarLine: "Good. Keep it quiet and make sure the family packs stay on the lower shelf.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Easy, Orange — stack the boxes, don't build a castle out of them!",
        avatarLine: "Aww, even a tiny fort? Fine, neat pyramid it is! Fresh Wotsits smell unbeatable!",
      },
      red: {
        mood: 'focused',
        hostReply: "One lift per crate? Show-off. Still, you just saved me twenty minutes, Red.",
        avatarLine: "Light work. Least the aisles aren't cluttered while I'm walking through.",
      },
      white: {
        mood: 'chill',
        hostReply: "Appreciate the assist, White. That pallet was wedged right across the checkout sightline.",
        avatarLine: "Orderly shelves mean smoother foot traffic. Consider aisle one restored.",
      },
    },
  },
  {
    id: 'evt_town_hall_notice',
    areaId: 'town_hall',
    periods: ['morning'],
    dayCadence: 'even',
    x: 950,
    range: 90,
    title: 'Civic Notice Board Posting',
    subtitle: 'Town Hall · Morning Bulletins',
    entryNotice: 'Fresh community notices are pinned up in the Town Hall lobby.',
    promptText: 'Read Morning Civic Notices',
    visualKind: 'civic_bulletin',
    accentColor: '#0D9488',
    secondaryColor: '#CCFBF1',
    hostNpcId: 'teal',
    hostName: 'Judge Teal',
    hostRole: 'Town Hall Magistrate',
    hostColor: '#0D9488',
    participantNpcIds: ['teal', 'olive', 'bronze'],
    dailyRewardPounds: 0,
    dailyRewardNote: null,
    vignettes: {
      green: {
        mood: 'chill',
        hostReply: "All neighbourhood notices posted on schedule: Oak Lane hedge trim Friday, Route 16 timetable updated.",
        avatarLine: "Good to check in early, Judge Teal — looks like a peaceful week on the books.",
      },
      blue: {
        mood: 'focused',
        hostReply: "Ah, Blue — someone who actually reads the bylaws instead of skimming the headline.",
        avatarLine: "Clear minutes and tidy margins. Even the market stall permits are colour-coded.",
      },
      black: {
        mood: 'smug',
        hostReply: "No outstanding noise complaints for Oak Lane today, Black. Try to keep the streak alive.",
        avatarLine: "No promises when Orange borrows the stereo, Judge, but I'll pass the memo along.",
      },
      orange: {
        mood: 'happy',
        hostReply: "There's even a notice about Saturday's park tidy-up if you're looking for something lively, Orange.",
        avatarLine: "Ooh, and someone pinned a lost-hat sketch! Whoever drew that actually nailed the brim.",
      },
      red: {
        mood: 'annoyed',
        hostReply: "Public notices are open to every citizen, Red — even those who prefer shortcuts over paperwork.",
        avatarLine: "Just seeing what's going on in town. Half these notices are about trimmed hedges anyway.",
      },
      white: {
        mood: 'focused',
        hostReply: "Keeping track of civic announcements, White? Sensible habit.",
        avatarLine: "Every town reveals its rhythm on its notice board. Quite informative, Judge Teal.",
      },
    },
  },
  {
    id: 'evt_market_tasting',
    areaId: 'downtown_market_lane',
    periods: ['afternoon'],
    dayCadence: 'daily',
    x: 1280,
    range: 92,
    title: "Coral's Midday Market Hour",
    subtitle: 'Market Lane · Bunting & Bargains',
    entryNotice: 'Market Lane is buzzing under colourful bunting for Coral’s midday spread.',
    promptText: 'Browse Midday Market Spread',
    visualKind: 'market_bunting',
    accentColor: '#F97316',
    secondaryColor: '#FFEDD5',
    hostNpcId: 'coral',
    hostName: 'Coral',
    hostRole: 'Market Stall Keeper',
    hostColor: '#FB7185',
    participantNpcIds: ['coral', 'pink', 'rose'],
    dailyRewardPounds: 4,
    dailyRewardNote: 'Coral shares £4 from the stall box after you help hang the loose bunting corner.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Cheers for pinning that bunting line back up, Green! Market Lane looks proper lively now.",
        avatarLine: "Anytime, Coral. Nothing beats the midday buzz down here when the stalls are out.",
      },
      blue: {
        mood: 'happy',
        hostReply: "Look how evenly those flags hang now! You've got a good eye for spacing, Blue.",
        avatarLine: "Just tightened the knot so the breeze from Civic Boulevard won't tangle it again.",
      },
      black: {
        mood: 'chill',
        hostReply: "Thanks for catching that banner before it bonked Pink, Black. Smooth save.",
        avatarLine: "Pure reflexes. That cinnamon glaze smell is doing all the advertising anyway.",
      },
      orange: {
        mood: 'happy',
        hostReply: "High jump, Orange! You reached the top hook without even needing the step-stool!",
        avatarLine: "Parkour skills finally paying off! Those bright flags make the whole lane pop!",
      },
      red: {
        mood: 'smug',
        hostReply: "Fast tie-off, Red. Market crowd's already drifting over from the mall.",
        avatarLine: "Hmph. Can't have sloppy banners flapping in the wind over a decent market lane.",
      },
      white: {
        mood: 'chill',
        hostReply: "Much cleaner line across the awning now, White. Appreciate the help!",
        avatarLine: "Presentation draws the crowd before a single word is spoken. Smart layout, Coral.",
      },
    },
  },
  {
    id: 'evt_arcade_showdown',
    areaId: 'the_arcade',
    periods: ['afternoon'],
    dayCadence: 'odd',
    x: 1100,
    range: 90,
    title: 'Afternoon High-Score Crowd',
    subtitle: 'The Arcade · Cabinet Buzz',
    entryNotice: 'A lively afternoon crowd is trading cabinet tips inside The Arcade.',
    promptText: 'Watch Arcade Cabinet Rally',
    visualKind: 'arcade_crowd',
    accentColor: '#7C3AED',
    secondaryColor: '#EDE9FE',
    hostNpcId: 'yellow',
    hostName: 'Yellow',
    hostRole: 'Housemate & Gamer',
    hostColor: '#EAB308',
    participantNpcIds: ['yellow', 'gold', 'cyan'],
    dailyRewardPounds: 3,
    dailyRewardNote: 'You spot £3 in loose arcade change tucked politely into the return slot.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Green! Watch this combo string — Gold nearly took my spot on the cabinet board!",
        avatarLine: "Careful not to wear out the joystick, Yellow — I'm cheering from right here.",
      },
      blue: {
        mood: 'chill',
        hostReply: "Don't say it, Blue — yes, I finished my homework before coming to the arcade!",
        avatarLine: "I didn't say a word. Nice timing on that frame-tight parry, though.",
      },
      black: {
        mood: 'smug',
        hostReply: "Think you can beat my afternoon streak, Black? Cabinet two's warmed up!",
        avatarLine: "Give me two minutes and a cold drink, Yellow — your initials won't last till evening.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Orange! Take player two — Cyan swears nobody can clear Stage 4 co-op without losing a credit!",
        avatarLine: "Oh, we are SO clearing Stage 4! Save me the blue joystick!",
      },
      red: {
        mood: 'focused',
        hostReply: "Whoa, Red actually stopped by the arcade crowd! Wanna test your reflexes on the cabinet?",
        avatarLine: "Hmph. If there's a top score sitting there, it's practically asking to be beaten.",
      },
      white: {
        mood: 'smug',
        hostReply: "Memorising the boss patterns just by watching, White? That feels unfair!",
        avatarLine: "Three frames of startup on the uppercut. Predictable patterns are easy to solve.",
      },
    },
  },
  {
    id: 'evt_courtyard_kickabout',
    areaId: 'school_grounds',
    periods: ['afternoon'],
    dayCadence: 'even',
    x: 2040,
    range: 96,
    title: 'After-School Courtyard Kickabout',
    subtitle: 'COLOURS High · Friendly Match',
    entryNotice: 'Cyan and friends have set up cones for an afternoon courtyard kickabout.',
    promptText: 'Pass the Stray Ball Back',
    visualKind: 'courtyard_ball',
    accentColor: '#06B6D4',
    secondaryColor: '#CFFAFE',
    hostNpcId: 'cyan',
    hostName: 'Cyan',
    hostRole: 'Track & Courtyard Athlete',
    hostColor: '#06B6D4',
    participantNpcIds: ['cyan', 'yellow', 'rose'],
    dailyRewardPounds: 3,
    dailyRewardNote: 'Cyan tosses you £3 from the snack-run kitty for rescuing the stray ball.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Clean volley, Green! Thought that one was heading straight over the brick fence.",
        avatarLine: "Still got decent footwork! Good to see the courtyard buzzing after classes.",
      },
      blue: {
        mood: 'happy',
        hostReply: "Nice controlled pass, Blue — right between the cones on the first bounce!",
        avatarLine: "Angles aren't so different from geometry class once you spot the bounce.",
      },
      black: {
        mood: 'smug',
        hostReply: "Backheel pass? Okay, Black, I'll admit that looked cooler than my kick.",
        avatarLine: "Effortless. Try aiming away from the notice board next time.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Whoa, curve shot! Orange, you're officially drafted onto our side next round!",
        avatarLine: "Yes! Put me up front — nobody catches me across the courtyard!",
      },
      red: {
        mood: 'smug',
        hostReply: "Oof, stinging pass, Red! My trainers nearly skidded stopping that one!",
        avatarLine: "Keep your guard up if you're playing fast. Decent stop, though.",
      },
      white: {
        mood: 'chill',
        hostReply: "Pinpoint return, White — right to the centre cone without even breaking stride.",
        avatarLine: "Simple trajectory. Enjoy the rest of your match before sunset.",
      },
    },
  },
  {
    id: 'evt_fountain_busking',
    areaId: 'town_centre',
    periods: ['evening'],
    dayCadence: 'daily',
    x: 3110,
    range: 96,
    title: 'Town Centre Golden-Hour Gathering',
    subtitle: 'Town Centre · Lanterns & Music',
    entryNotice: 'Warm lanterns and evening chatter are lighting up Town Centre Plaza.',
    promptText: 'Pause by Evening Plaza Lanterns',
    visualKind: 'fountain_lanterns',
    accentColor: '#A855F7',
    secondaryColor: '#F3E8FF',
    hostNpcId: 'purple',
    hostName: 'Purple',
    hostRole: 'Housemate & Stylist',
    hostColor: '#9333EA',
    participantNpcIds: ['purple', 'pink', 'coral'],
    dailyRewardPounds: 0,
    dailyRewardNote: null,
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Look at the sky reflecting off the square, Green — Town Centre always softens up at golden hour.",
        avatarLine: "Best time to wander down High Street. Everyone's finally slowing down for the day.",
      },
      blue: {
        mood: 'chill',
        hostReply: "See, Blue? Even you have to admit stepping away from the desk for sunset beats another checklist.",
        avatarLine: "Fair point, Purple. The lanterns look especially sharp against the dusk sky tonight.",
      },
      black: {
        mood: 'chill',
        hostReply: "Pink said you'd pretend you weren't enjoying the evening air, Black.",
        avatarLine: "I'm enjoying the breeze, not the small talk. Still — decent view out here.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Pink's trying to count every lantern before nightfall — care to beat her score, Orange?",
        avatarLine: "Challenge accepted! Wait till the fountain lights kick on too!",
      },
      red: {
        mood: 'chill',
        hostReply: "Rare seeing you take five in Town Centre without rushing off somewhere, Red.",
        avatarLine: "Even I take a breather when the street cools down. Not a bad evening.",
      },
      white: {
        mood: 'chill',
        hostReply: "Quiet crowd, warm glow, zero commotion — almost suspiciously calm for this town, isn't it, White?",
        avatarLine: "Enjoy the calm while it holds, Purple. Even busy plazas deserve an unhurried evening.",
      },
    },
  },
  {
    id: 'evt_porch_lanterns',
    areaId: 'greens_front_yard',
    periods: ['evening'],
    dayCadence: 'daily',
    x: 720,
    range: 92,
    title: 'Oak Lane Evening Porch Catch-Up',
    subtitle: "Green's Front Lawn · Warm Tea & Lanterns",
    entryNotice: 'Porch lanterns are glowing warmly out on Green’s Front Lawn.',
    promptText: 'Share a Quick Evening Mug',
    visualKind: 'porch_lanterns',
    accentColor: '#D97706',
    secondaryColor: '#FEF3C7',
    hostNpcId: 'brown',
    hostName: 'Brown',
    hostRole: 'Oak Lane Neighbour',
    hostColor: '#92400E',
    participantNpcIds: ['brown', 'olive'],
    dailyRewardPounds: 0,
    dailyRewardNote: null,
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Just put the kettle on before dusk, Green! Grab a warm mug while the porch lamps come up.",
        avatarLine: "Nothing beats coming back to Oak Lane at sunset. Cheers, Brown — Olive's got the yard looking sharp too.",
      },
      blue: {
        mood: 'chill',
        hostReply: "Evening, Blue! Olive and I were just admiring how peaceful the street gets after five.",
        avatarLine: "A hot cup of tea on the porch is exactly what this evening needed. Thanks, Brown.",
      },
      black: {
        mood: 'chill',
        hostReply: "Set a plain mug aside for you, Black — no sugar, just how you like it.",
        avatarLine: "You remembered. Appreciate it, Brown — porch breeze actually feels decent tonight.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Made hot chocolate in the striped mug for you, Orange! Careful, it's still steaming.",
        avatarLine: "Ooh, marshmallows too?! Oak Lane evenings are officially undefeated!",
      },
      red: {
        mood: 'chill',
        hostReply: "Passing through Oak Lane at dusk, Red? Plenty in the pot if you want a quick cup.",
        avatarLine: "...Alright, just a quick one. Not bad tea, neighbour.",
      },
      white: {
        mood: 'chill',
        hostReply: "Good evening, White! Pull up a spot by the lawn lanterns for a minute.",
        avatarLine: "Gracious hospitality as ever, Brown. A remarkably peaceful corner of town.",
      },
    },
  },
  {
    id: 'evt_glade_fireflies',
    areaId: 'forest_sunlit_glade',
    periods: ['evening', 'night'],
    dayCadence: 'daily',
    x: 1120,
    range: 100,
    title: 'Twilight Fireflies in Birch Glade',
    subtitle: 'Forest District · Glowing Clearing',
    entryNotice: 'Soft golden fireflies are drifting across Sunlit Birch Glade.',
    promptText: 'Watch the Birch Glade Fireflies',
    visualKind: 'glade_fireflies',
    accentColor: '#84CC16',
    secondaryColor: '#ECFCCB',
    hostNpcId: 'olive',
    hostName: 'Olive',
    hostRole: 'Garden & Woodland Keeper',
    hostColor: '#65A30D',
    participantNpcIds: ['olive', 'aquamarine'],
    dailyRewardPounds: 0,
    dailyRewardNote: null,
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "They always gather between the silver birches once the air cools, Green. Quietest magic in the district.",
        avatarLine: "Glad we wandered out here tonight. Makes the whole forest feel like it's breathing.",
      },
      blue: {
        mood: 'chill',
        hostReply: "Every time I think I know these woods, the glade puts on a lantern show like this, Blue.",
        avatarLine: "You can't schedule a view like that. Worth every step up the woodland trail.",
      },
      black: {
        mood: 'chill',
        hostReply: "Even the sarcastic ones go quiet when the birch clearing lights up, eh, Black?",
        avatarLine: "...Fine. I'll give the forest this one. Pretty peaceful out here.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Hold your palm still, Orange — one might land right on your sleeve before floating off!",
        avatarLine: "Whoa, it's blinking right next to my nose! Like tiny floating sparks!",
      },
      red: {
        mood: 'chill',
        hostReply: "Good clearing for clearing your head after sundown, isn't it, Red?",
        avatarLine: "Hmph. Quiet, wide open, nobody shouting. Yeah... not a bad spot at all.",
      },
      white: {
        mood: 'focused',
        hostReply: "Synchronised flashes across the birch canopy — Aquamarine was just jotting notes on the rhythm.",
        avatarLine: "Nature's own signal pattern. Remarkably calming to observe up close.",
      },
    },
  },
  {
    id: 'evt_desert_stargaze',
    areaId: 'sandy_desert',
    periods: ['night'],
    dayCadence: 'daily',
    x: 920,
    range: 98,
    title: 'Desert Night Stargazing & Signal Check',
    subtitle: 'Sandy Desert · Clear Sky Scope',
    entryNotice: 'Turquoise has set up a stargazing tripod out on the quiet desert ridge.',
    promptText: "Peek Through Turquoise's Scope",
    visualKind: 'desert_stargaze',
    accentColor: '#0EA5E9',
    secondaryColor: '#E0F2FE',
    hostNpcId: 'turquoise',
    hostName: 'Turquoise',
    hostRole: 'Desert Scientist',
    hostColor: '#14B8A6',
    participantNpcIds: ['turquoise', 'aquamarine', 'gold'],
    dailyRewardPounds: 4,
    dailyRewardNote: 'Turquoise slides over £4 for helping steady the desert antenna readings.',
    vignettes: {
      green: {
        mood: 'happy',
        hostReply: "Zero streetlamps out here, Green — take a look through the lens, the stars are razor sharp tonight!",
        avatarLine: "Whoa, you can see twice as many out past Town Centre! Just don't blow another fuse out here.",
      },
      blue: {
        mood: 'focused',
        hostReply: "Hold the tripod leg steady for two seconds, Blue — perfect! Signal clarity just jumped twelve percent.",
        avatarLine: "Crystal clear sky out on the dunes. Your calibration's actually spot on tonight, Turquoise.",
      },
      black: {
        mood: 'smug',
        hostReply: "Before you ask, Black — no, this tripod isn't going to explode. It's strictly stargazing gear.",
        avatarLine: "Give it ten minutes. Still, gotta admit the desert sky beats ceiling plaster.",
      },
      orange: {
        mood: 'happy',
        hostReply: "Look right above the eastern dune, Orange — you can spot a shooting star almost every minute!",
        avatarLine: "I saw one!! Wait, there goes another! Best midnight trip ever!",
      },
      red: {
        mood: 'focused',
        hostReply: "Didn't expect company on the ridge this late, Red — care to check the horizon reading?",
        avatarLine: "Clear all the way to the frontier line. Good spot to keep watch over the dunes.",
      },
      white: {
        mood: 'focused',
        hostReply: "Clean atmospheric data and zero interference from Town Centre, White — care to inspect the lens?",
        avatarLine: "Impressive optical alignment, Turquoise. The desert night rewards careful instruments.",
      },
    },
  },
];

export const DYNAMIC_EVENT_BY_ID: Readonly<Record<DynamicEventId, DynamicEventDefinition>> =
  DYNAMIC_EVENTS.reduce(
    (acc, evt) => {
      acc[evt.id] = evt;
      return acc;
    },
    {} as Record<DynamicEventId, DynamicEventDefinition>
  );

export const VALID_DYNAMIC_EVENT_IDS = new Set<DynamicEventId>(
  DYNAMIC_EVENTS.map((e) => e.id)
);

export function getDynamicEventDayKey(eventId: DynamicEventId, worldDay: number): string {
  return `${eventId}@d${normalizeWorldDay(worldDay)}`;
}

export function isDynamicEventActiveForClock(
  event: DynamicEventDefinition,
  worldDay: number,
  worldMinutes: number
): boolean {
  const period = getTimeOfDayPeriod(normalizeWorldMinutes(worldMinutes));
  if (!event.periods.includes(period)) return false;
  const day = normalizeWorldDay(worldDay);
  if (event.dayCadence === 'odd') return day % 2 === 1;
  if (event.dayCadence === 'even') return day % 2 === 0;
  return true;
}

/**
 * Returns all currently active dynamic events restricted strictly to areas
 * the player has already discovered (discovery masking), so undiscovered
 * zones are never spoiled on the HUD or World Map.
 */
export function resolveActiveDynamicEvents(params: {
  worldDay: number;
  worldMinutes: number;
  discoveredAreaIds: ReadonlyArray<AreaId> | ReadonlySet<AreaId>;
  participatedEventDayKeys?: ReadonlyArray<string>;
}): DynamicEventHudSummary[] {
  const discoveredSet =
    params.discoveredAreaIds instanceof Set
      ? params.discoveredAreaIds
      : new Set<AreaId>(params.discoveredAreaIds);
  const participatedSet = new Set<string>(params.participatedEventDayKeys ?? []);
  const day = normalizeWorldDay(params.worldDay);
  const minutes = normalizeWorldMinutes(params.worldMinutes);

  const active: DynamicEventHudSummary[] = [];
  for (const evt of DYNAMIC_EVENTS) {
    if (!discoveredSet.has(evt.areaId)) continue;
    if (!isDynamicEventActiveForClock(evt, day, minutes)) continue;
    const dayKey = getDynamicEventDayKey(evt.id, day);
    active.push({
      id: evt.id,
      areaId: evt.areaId,
      title: evt.title,
      subtitle: evt.subtitle,
      promptText: evt.promptText,
      accentColor: evt.accentColor,
      hostNpcId: evt.hostNpcId,
      participatedToday: participatedSet.has(dayKey),
    });
  }
  return active;
}

export function getActiveDynamicEventForArea(params: {
  areaId: AreaId;
  worldDay: number;
  worldMinutes: number;
  discoveredAreaIds: ReadonlyArray<AreaId> | ReadonlySet<AreaId>;
  storyBlocking?: boolean;
}): DynamicEventDefinition | null {
  if (params.storyBlocking) return null;
  const discoveredSet =
    params.discoveredAreaIds instanceof Set
      ? params.discoveredAreaIds
      : new Set<AreaId>(params.discoveredAreaIds);
  if (!discoveredSet.has(params.areaId)) return null;

  const day = normalizeWorldDay(params.worldDay);
  const minutes = normalizeWorldMinutes(params.worldMinutes);
  for (const evt of DYNAMIC_EVENTS) {
    if (evt.areaId !== params.areaId) continue;
    if (isDynamicEventActiveForClock(evt, day, minutes)) {
      return evt;
    }
  }
  return null;
}

const PLAYABLE_SPEAKER_META: Record<
  FighterId,
  { name: string; color: string }
> = {
  green: { name: 'Green', color: '#22C55E' },
  blue: { name: 'Blue', color: '#3B82F6' },
  black: { name: 'Black', color: '#334155' },
  orange: { name: 'Orange', color: '#F97316' },
  red: { name: 'Red', color: '#EF4444' },
  white: { name: 'White', color: '#E2E8F0' },
};

function buildStargazeWeatherOverrideVignette(
  avatarId: FighterId,
  weather: ArenaWeather
): DynamicEventVignetteSpec {
  const skyDesc =
    weather === 'sandstorm'
      ? 'a wall of desert sand'
      : weather === 'storm'
        ? 'a full-blown desert thunderstorm'
        : weather === 'rain'
          ? 'unexpected desert rain'
          : weather === 'fog'
            ? 'a soup of midnight mist'
            : 'solid cloud cover';

  const avatarMap: Record<
    FighterId,
    DynamicEventVignetteSpec
  > = {
    green: {
      mood: 'annoyed',
      hostReply: `Right, Green — slight hitch with the telescope. Somehow we've got ${skyDesc} parked straight over the ridge!`,
      avatarLine: "Brilliant. All the way out to the dunes for stargazing and the sky decides to pull the blinds.",
    },
    blue: {
      mood: 'nervous',
      hostReply: `Hold that tripod cover, Blue — I didn't forecast ${skyDesc} over the desert, so we're mostly observing lens fog tonight.`,
      avatarLine: "Subsection 11 of the Guidelines does advise packing away optics during sudden atmospheric interference!",
    },
    black: {
      mood: 'smug',
      hostReply: `Well, Black, good news: the tripod still isn't exploding. Bad news: ${skyDesc} just wiped out every single star.`,
      avatarLine: "Womp womp. Guess the constellations called in sick tonight.",
    },
    orange: {
      mood: 'happy',
      hostReply: `Careful with the eyepiece, Orange — ${skyDesc} rolled right over our shooting stars!`,
      avatarLine: "Whoa, if I squint REALLY hard I can almost pretend that grey smudge is Saturn!!",
    },
    red: {
      mood: 'annoyed',
      hostReply: `Bad timing on the ridge, Red — ${skyDesc} just ruined our entire visibility reading.`,
      avatarLine:
        weather === 'sandstorm'
          ? "Ugh, I HATE desert sandstorms! Grit in my boots, grit on the lens — forget this!"
          : "Tch, figures! Dragged myself out to the ridge and you can't even see the horizon!",
    },
    white: {
      mood: 'smug',
      hostReply: `An unscheduled atmospheric anomaly, White — ${skyDesc} has rather hijacked the stargazing scope.`,
      avatarLine: "Remarkably theatrical weather for a desert. Still, I admire your refusal to pack up the tripod.",
    },
  };
  return avatarMap[avatarId] ?? avatarMap.green;
}

export function buildDynamicEventDialogue(
  event: DynamicEventDefinition,
  avatarId: FighterId,
  awardedPounds: number,
  activeWeather?: ArenaWeather | null
): ExplorationActiveDialogue {
  const isCloudedStargaze =
    event.id === 'evt_desert_stargaze' &&
    Boolean(activeWeather && activeWeather !== 'clear');
  const vignette = isCloudedStargaze
    ? buildStargazeWeatherOverrideVignette(avatarId, activeWeather as ArenaWeather)
    : event.vignettes[avatarId] ?? event.vignettes.green;
  const avatarMeta = PLAYABLE_SPEAKER_META[avatarId] ?? PLAYABLE_SPEAKER_META.green;
  const lines: DialogueLine[] = [
    {
      speakerId: event.hostNpcId,
      speakerName: event.hostName,
      speakerColor: event.hostColor,
      mood: vignette.mood,
      text: vignette.hostReply,
    },
    {
      speakerId: avatarId,
      speakerName: avatarMeta.name,
      speakerColor: avatarMeta.color,
      mood: vignette.mood,
      text: vignette.avatarLine,
    },
  ];
  if (awardedPounds > 0 && event.dailyRewardNote) {
    lines.push({
      speakerId: event.hostNpcId,
      speakerName: event.title,
      speakerColor: event.accentColor,
      mood: 'happy',
      text: event.dailyRewardNote,
    });
  }

  return {
    npcId: event.hostNpcId,
    npcName: event.title,
    npcRole: isCloudedStargaze ? 'Sandy Desert · Cloud-Cover Check' : event.subtitle,
    npcColor: event.hostColor,
    lines,
    lineIndex: 0,
    playableFighterId: null,
    canSwap: false,
    canSpar: false,
  };
}
