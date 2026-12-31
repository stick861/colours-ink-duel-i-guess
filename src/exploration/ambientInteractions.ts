import type { ArenaWeather } from '../engine/types';
import {
  AmbientConversationBeat,
  AmbientConversationScript,
  AreaDefinition,
  AreaId,
  ColouriteNpcId,
} from './types';
import {
  normalizeWorldDay,
  normalizeWorldMinutes,
  TimeOfDayPeriod,
  WORLD_MINUTES_PER_DAY,
} from './worldTime';

/**
 * Update 2D.5 Phase 2 — Character-to-Character Ambient Interactions.
 *
 * Pure, decoupled script catalogue, pair compatibility & cooldown rules,
 * and conversational staging geometry. Consumed by `engine.ts` without any
 * DOM/Canvas coupling so every rule is fast and unit-testable via `node:test`.
 */

export const AMBIENT_SCAN_INTERVAL_FRAMES = 75;
export const AMBIENT_INITIAL_AREA_DELAY_FRAMES = 150; // ~2.5s settle after entering an area
export const AMBIENT_AREA_BREATHER_FRAMES = 420; // ~7s breathing room between chats in the same area
export const AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES = 22;
export const AMBIENT_PLAYER_INTERRUPT_COOLDOWN_WORLD_MINUTES = 10;
export const AMBIENT_MAX_APPROACH_DISTANCE_PX = 580;
export const AMBIENT_MAX_ELEVATION_DIFF_PX = 28;
export const AMBIENT_CONVERSATION_GAP_PX = 88;
export const AMBIENT_APPROACH_TIMEOUT_FRAMES = 360;
export const AMBIENT_WRAP_UP_FRAMES = 42;
export const AMBIENT_DEFAULT_BEAT_FRAMES = 175;
export const AMBIENT_RECENT_SCRIPTS_LIMIT = 14;
export const AMBIENT_MAX_PERSISTED_PAIR_COOLDOWNS = 48;

export function getAmbientPairKey(
  a: ColouriteNpcId,
  b: ColouriteNpcId
): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

export function getAbsoluteWorldMinute(
  worldDay: number,
  worldMinutes: number
): number {
  const day = normalizeWorldDay(worldDay);
  const mins = normalizeWorldMinutes(worldMinutes);
  return (day - 1) * WORLD_MINUTES_PER_DAY + mins;
}

export function isAmbientPairOnCooldown(
  pairKey: string,
  currentAbsoluteMinute: number,
  pairLastWorldMinute: Readonly<Record<string, number>>,
  cooldownMinutes = AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES
): boolean {
  const last = pairLastWorldMinute[pairKey];
  if (typeof last !== 'number' || !Number.isFinite(last)) return false;
  const elapsed = currentAbsoluteMinute - last;
  return elapsed >= 0 && elapsed < cooldownMinutes;
}

function beat(
  speaker: ColouriteNpcId,
  text: string,
  mood: AmbientConversationBeat['mood'],
  opts?: Partial<Omit<AmbientConversationBeat, 'speaker' | 'text' | 'mood'>>
): AmbientConversationBeat {
  return {
    speaker,
    text,
    mood,
    ...opts,
  };
}

/**
 * Canon-faithful, concise, personality-driven ambient exchanges.
 *
 * Guidelines honored:
 * - Short 2–3 beat exchanges (compact comic speech bubble length).
 * - Rooted in established COLOURS personalities, running gags, and dynamics.
 * - No invented canon developments or generic filler.
 * - Mix of everyday banter, time-of-day flavour, and occasional subtle location context.
 */
export const AMBIENT_CONVERSATION_SCRIPTS: readonly AmbientConversationScript[] = [
  // ── GREEN & BLUE ────────────────────────────────────────────────────────────
  {
    id: 'amb_green_blue_guidelines',
    pair: ['green', 'blue'],
    beats: [
      beat('blue', 'Did you actually read page four of the Guidelines?', 'nervous', {
        listenerMood: 'annoyed',
        listenerReaction: 'head_turn',
      }),
      beat('green', 'Blue, I skimmed the cover. That counts.', 'annoyed', {
        pose: 'shrug',
        listenerMood: 'nervous',
      }),
      beat('blue', 'That definitely does not count, Green.', 'nervous', {
        pose: 'facepalm',
        listenerMood: 'smug',
      }),
    ],
  },
  {
    id: 'amb_green_blue_chess',
    pair: ['green', 'blue'],
    areas: ['greens_living_room'],
    beats: [
      beat('green', 'One of the white knights is missing again.', 'annoyed', {
        listenerMood: 'nervous',
      }),
      beat('blue', 'Check under the sofa before you blame Orange.', 'neutral', {
        listenerMood: 'annoyed',
        listenerReaction: 'lean_in',
      }),
      beat('green', 'I already know it was Orange.', 'smug'),
    ],
  },
  {
    id: 'amb_green_blue_evening',
    pair: ['green', 'blue'],
    periods: ['evening', 'night'],
    beats: [
      beat('blue', 'Quiet evening for once. Nobody broke a lamp.', 'happy', {
        listenerMood: 'chill',
      }),
      beat('green', 'Do not say it out loud. You always jinx it.', 'annoyed', {
        pose: 'point_accuse',
        listenerMood: 'nervous',
      }),
    ],
  },

  // ── BLACK & ROSE ────────────────────────────────────────────────────────────
  {
    id: 'amb_black_rose_pillow',
    pair: ['black', 'rose'],
    areas: ['greens_house_upstairs'],
    beats: [
      beat('rose', 'Still no luck convincing you to get an actual bed?', 'happy', {
        listenerMood: 'smug',
      }),
      beat('black', 'Floor pillow works fine. Zero creaks, zero clutter.', 'chill', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
      beat('rose', 'Haha, alright. Minimalist royalty.', 'happy'),
    ],
  },
  {
    id: 'amb_black_rose_wallpaper',
    pair: ['black', 'rose'],
    beats: [
      beat('black', 'Were you standing there five minutes ago?', 'neutral', {
        listenerMood: 'chill',
      }),
      beat('rose', 'Sorry! I kind of zoned out and matched the wall.', 'happy', {
        pose: 'shrug',
        listenerMood: 'smug',
        listenerReaction: 'double_take',
      }),
      beat('black', 'Honestly? Respect. Best way to dodge chores.', 'smug'),
    ],
  },
  {
    id: 'amb_black_rose_evening',
    pair: ['black', 'rose'],
    periods: ['evening', 'night'],
    beats: [
      beat('rose', 'House finally calmed down a bit tonight.', 'chill', {
        listenerMood: 'chill',
      }),
      beat('black', 'Give Orange ten minutes. He will find a loud game.', 'smug', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── PURPLE & PINK ───────────────────────────────────────────────────────────
  {
    id: 'amb_purple_pink_stairs',
    pair: ['purple', 'pink'],
    areas: ['greens_house_third_floor'],
    beats: [
      beat('purple', 'Three flights of stairs. I can literally fly, Pink.', 'annoyed', {
        pose: 'shrug',
        listenerMood: 'smug',
      }),
      beat('pink', 'Sounds like a skill issue. I just blink upstairs.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'annoyed',
      }),
      beat('purple', 'Ugh. You are zero help.', 'annoyed', {
        pose: 'facepalm',
      }),
    ],
  },
  {
    id: 'amb_purple_pink_snacks',
    pair: ['purple', 'pink'],
    beats: [
      beat('pink', 'If you go out later, grab something decent. Not plain crisps.', 'smug', {
        listenerMood: 'annoyed',
      }),
      beat('purple', 'You can teleport straight to the aisle yourself.', 'annoyed', {
        pose: 'point_accuse',
        listenerMood: 'chill',
      }),
      beat('pink', 'Yeah, and ruin my afternoon? Pass.', 'chill'),
    ],
  },
  {
    id: 'amb_purple_pink_carpet',
    pair: ['purple', 'pink'],
    periods: ['evening', 'night'],
    beats: [
      beat('purple', 'Still convinced this hallway carpet is getting uglier.', 'annoyed', {
        listenerMood: 'neutral',
      }),
      beat('pink', 'Just stop looking at the floor then.', 'smug', {
        pose: 'shrug',
      }),
    ],
  },

  // ── BRONZE & MAROON ─────────────────────────────────────────────────────────
  {
    id: 'amb_bronze_maroon_lighting',
    pair: ['bronze', 'maroon'],
    beats: [
      beat('bronze', 'Hold still — lighting on this side is actually crisp.', 'neutral', {
        listenerMood: 'annoyed',
        listenerReaction: 'head_turn',
      }),
      beat('maroon', 'Point that mic at me and it is going in the fountain.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'chill',
      }),
      beat('bronze', 'Fair enough. Tough crowd today.', 'chill', {
        pose: 'shrug',
      }),
    ],
  },
  {
    id: 'amb_bronze_maroon_wotsits',
    pair: ['bronze', 'maroon'],
    beats: [
      beat('bronze', 'Sponsor just renewed! Two-pound Wotsits all week.', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'Do not even start reading the ad copy out loud.', 'annoyed', {
        pose: 'facepalm',
        listenerMood: 'smug',
      }),
      beat('bronze', 'Only two pounds, Maroon. Pays for the van.', 'chill'),
    ],
  },
  {
    id: 'amb_bronze_maroon_evening',
    pair: ['bronze', 'maroon'],
    periods: ['evening', 'night'],
    beats: [
      beat('bronze', 'Slow news day. Nobody even chased a burglar.', 'chill', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'Good. Less shouting for me to listen to.', 'annoyed'),
    ],
  },

  // ── OLIVE & BROWN ───────────────────────────────────────────────────────────
  {
    id: 'amb_olive_brown_porch',
    pair: ['olive', 'brown'],
    areas: ['greens_front_yard'],
    beats: [
      beat('olive', 'New scratch by the porch rail. Keeping notes.', 'focused', {
        listenerMood: 'chill',
      }),
      beat('brown', 'Could just be wind, Olive. No need to stress Green yet.', 'chill', {
        pose: 'shrug',
        listenerMood: 'focused',
      }),
      beat('olive', 'Wind does not smell like burnt sofa cushions.', 'smug'),
    ],
  },
  {
    id: 'amb_olive_brown_oaklane',
    pair: ['olive', 'brown'],
    beats: [
      beat('brown', 'Evening, Olive. Everything quiet on your ledger?', 'chill', {
        listenerMood: 'neutral',
      }),
      beat('olive', 'Quieter than usual. Which always makes me suspicious.', 'focused', {
        listenerMood: 'chill',
        listenerReaction: 'lean_in',
      }),
      beat('brown', 'Ha. Fair enough.', 'happy'),
    ],
  },
  {
    id: 'amb_olive_brown_evening',
    pair: ['olive', 'brown'],
    periods: ['evening', 'night'],
    beats: [
      beat('olive', 'Tell me Red has stayed out in the dunes today.', 'focused', {
        listenerMood: 'neutral',
      }),
      beat('brown', 'Haven’t seen him near Oak Lane once. Keeping it that way.', 'chill'),
    ],
  },

  // ── JUDGE TEAL & OLIVE ──────────────────────────────────────────────────────
  {
    id: 'amb_teal_olive_forms',
    pair: ['teal', 'olive'],
    areas: ['town_hall'],
    beats: [
      beat('olive', 'Property ledger stamped in triplicate, Judge.', 'focused', {
        listenerMood: 'focused',
      }),
      beat('teal', 'Proper margins. Clear ink. Finally, some order.', 'focused', {
        listenerMood: 'smug',
      }),
      beat('olive', 'Someone on Oak Lane has to keep standards.', 'smug'),
    ],
  },
  {
    id: 'amb_teal_olive_fines',
    pair: ['teal', 'olive'],
    beats: [
      beat('teal', 'Any further fountain incidents on your end?', 'focused', {
        listenerMood: 'neutral',
      }),
      beat('olive', 'None. Though I still want that basement gym on file.', 'focused', {
        pose: 'point_accuse',
        listenerMood: 'focused',
      }),
      beat('teal', 'Noted. Three hundred pounds if anyone drops a weight.', 'focused'),
    ],
  },

  // ── TURQUOISE & AQUAMARINE ──────────────────────────────────────────────────
  {
    id: 'amb_turquoise_aqua_catchup',
    pair: ['turquoise', 'aquamarine'],
    beats: [
      beat('aquamarine', 'Turquoise!! You actually left the lab for fresh air!', 'happy', {
        listenerMood: 'chill',
      }),
      beat('turquoise', 'Ran out of AA batteries and snacks. Mostly snacks.', 'chill', {
        pose: 'shrug',
        listenerMood: 'happy',
      }),
      beat('aquamarine', 'Classic! Come sit by the plaza before you rush back!', 'happy'),
    ],
  },
  {
    id: 'amb_turquoise_aqua_gadget',
    pair: ['turquoise', 'aquamarine'],
    beats: [
      beat('aquamarine', 'How is the Trans-dimen-thingy going?', 'happy', {
        listenerMood: 'focused',
      }),
      beat('turquoise', 'Transdimensionalizer 2000. Only two loose wires left.', 'focused', {
        listenerMood: 'happy',
        listenerReaction: 'lean_in',
      }),
      beat('aquamarine', 'Whoa, you are seriously the smartest one in town.', 'happy'),
    ],
  },
  {
    id: 'amb_turquoise_aqua_tuesday',
    pair: ['turquoise', 'aquamarine'],
    periods: ['evening', 'night'],
    beats: [
      beat('aquamarine', 'Hope nobody bugged you out in the desert today!', 'happy', {
        listenerMood: 'smug',
      }),
      beat('turquoise', 'Red poked his nose in, then remembered Tuesdays. Left fast.', 'smug', {
        listenerMood: 'happy',
        listenerReaction: 'double_take',
      }),
    ],
  },

  // ── CORAL & MAGENTA ─────────────────────────────────────────────────────────
  {
    id: 'amb_coral_magenta_pace',
    pair: ['coral', 'magenta'],
    beats: [
      beat('magenta', 'Slowed down for once and you are still on the same drink.', 'happy', {
        listenerMood: 'chill',
      }),
      beat('coral', 'Ice lasts longer when you do not sprint everywhere.', 'chill', {
        pose: 'shrug',
        listenerMood: 'chill',
      }),
      beat('magenta', 'Honestly? You might be onto something.', 'chill'),
    ],
  },
  {
    id: 'amb_coral_magenta_evening',
    pair: ['coral', 'magenta'],
    periods: ['evening', 'night'],
    beats: [
      beat('coral', 'Busy rush at the shop earlier?', 'chill', {
        listenerMood: 'neutral',
      }),
      beat('magenta', 'Crisps aisle got wiped out twice before four.', 'annoyed', {
        pose: 'facepalm',
        listenerMood: 'chill',
      }),
      beat('coral', 'Classic High Street.', 'chill'),
    ],
  },

  // ── SILVER & MAROON ─────────────────────────────────────────────────────────
  {
    id: 'amb_silver_maroon_shift',
    pair: ['silver', 'maroon'],
    areas: ['downtown_police_station'],
    beats: [
      beat('silver', 'Evening, Maroon! Glazed doughnuts are still warm!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'I am only here for the press sheet, Silver.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
      beat('silver', 'More sprinkles for the night shift then!', 'happy'),
    ],
  },
  {
    id: 'amb_silver_maroon_waffles',
    pair: ['silver', 'maroon'],
    beats: [
      beat('silver', 'Sixty percent off waffles tomorrow if you swing by!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'Fifty-four pounds is not a discount, Silver.', 'annoyed', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── SILVER & BROWN / GOLD / CYAN ────────────────────────────────────────────
  {
    id: 'amb_silver_brown_waffles',
    pair: ['silver', 'brown'],
    beats: [
      beat('silver', 'Brown!! Fresh batch on the iron — only fifty-four ninety-nine!', 'happy', {
        listenerMood: 'chill',
      }),
      beat('brown', 'Still holding out for a ninety-nine percent off day, Silver.', 'chill', {
        pose: 'shrug',
        listenerMood: 'happy',
      }),
      beat('silver', 'Ha! You drive a hard bargain, neighbour!', 'happy'),
    ],
  },
  {
    id: 'amb_silver_gold_tiktok',
    pair: ['silver', 'gold'],
    beats: [
      beat('gold', 'Yo Silver, mind if I film a quick waffle taste test?', 'happy', {
        listenerMood: 'happy',
      }),
      beat('silver', 'Only if you mention the sixty percent off deal!', 'happy', {
        pose: 'point_accuse',
        listenerMood: 'smug',
      }),
      beat('gold', 'Deal — as long as it is on the house, bro.', 'smug'),
    ],
  },
  {
    id: 'amb_silver_cyan_night',
    pair: ['silver', 'cyan'],
    periods: ['evening', 'night'],
    beats: [
      beat('silver', 'Late lap down Oak Lane, Cyan?', 'happy', {
        listenerMood: 'happy',
      }),
      beat('cyan', 'Last cooldown mile before turning in! Keeping the pace up!', 'happy', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── YELLOW & CYAN ───────────────────────────────────────────────────────────
  {
    id: 'amb_yellow_cyan_laps',
    pair: ['yellow', 'cyan'],
    beats: [
      beat('cyan', 'Did you beat your trampoline record today, Yellow?', 'happy', {
        listenerMood: 'happy',
      }),
      beat('yellow', 'YES!! Almost saw over the pine trees!!', 'happy', {
        pose: 'laugh_cackle',
        listenerMood: 'happy',
      }),
      beat('cyan', 'Haha, solid air time! Race you to the next clearing!', 'happy'),
    ],
  },
  {
    id: 'amb_yellow_cyan_glade',
    pair: ['yellow', 'cyan'],
    areas: ['forest_sunlit_glade', 'forest_edge_trail'],
    beats: [
      beat('yellow', 'Look how bright the birch leaves are right now!!', 'happy', {
        listenerMood: 'chill',
      }),
      beat('cyan', 'Best jogging loop in the district. Way better than asphalt.', 'chill', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── YELLOW & ROSE / AQUAMARINE ──────────────────────────────────────────────
  {
    id: 'amb_yellow_rose_dinner',
    pair: ['yellow', 'rose'],
    areas: ['greens_living_room'],
    beats: [
      beat('yellow', 'I picked three fresh daisies for the dining table!!', 'happy', {
        listenerMood: 'happy',
      }),
      beat('rose', 'Aw, that actually makes the whole room look brighter.', 'happy', {
        listenerMood: 'happy',
      }),
      beat('yellow', 'Just hope Green doesn’t put his keys on them!', 'happy'),
    ],
  },
  {
    id: 'amb_yellow_rose_chill',
    pair: ['yellow', 'rose'],
    beats: [
      beat('rose', 'You have way more energy than the rest of us combined.', 'happy', {
        listenerMood: 'happy',
      }),
      beat('yellow', 'Fresh air does wonders, Rose!!', 'happy'),
    ],
  },
  {
    id: 'amb_yellow_aqua_trail',
    pair: ['yellow', 'aquamarine'],
    beats: [
      beat('aquamarine', 'Ooh, Yellow! Did you hear the creek from here?', 'happy', {
        listenerMood: 'happy',
      }),
      beat('yellow', 'Yes!! And there are clover patches right past the bend!', 'happy', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── PURPLE & GOLD ───────────────────────────────────────────────────────────
  {
    id: 'amb_purple_gold_kitchen',
    pair: ['purple', 'gold'],
    areas: ['greens_living_room'],
    beats: [
      beat('purple', 'If you are filming in the kitchen again, crop me out.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
      beat('gold', 'Relax, Purple — just grabbing post-workout snacks, bro.', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('purple', 'Your “natural” potion snacks. Right.', 'smug'),
    ],
  },
  {
    id: 'amb_purple_gold_arcade',
    pair: ['purple', 'gold'],
    areas: ['the_arcade'],
    beats: [
      beat('gold', 'Watch this high-score run — clip it if I hit gold!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('purple', 'You lost three lives on the title screen last time.', 'annoyed', {
        pose: 'shrug',
        listenerMood: 'smug',
      }),
      beat('gold', 'Warm-up round, Purple! Doesn’t count!', 'smug'),
    ],
  },
  {
    id: 'amb_purple_gold_general',
    pair: ['purple', 'gold'],
    beats: [
      beat('gold', 'Basement gym acoustics are unreal for TikToks.', 'smug', {
        listenerMood: 'annoyed',
      }),
      beat('purple', 'They carry all the way to the third floor, Gold.', 'annoyed', {
        pose: 'facepalm',
      }),
    ],
  },

  // ── ORANGE & ARCADE / HOUSEMATES ────────────────────────────────────────────
  {
    id: 'amb_orange_gold_scores',
    pair: ['orange', 'gold'],
    beats: [
      beat('orange', 'Yo Gold! Bet I beat your cabinet score in one try!', 'happy', {
        listenerMood: 'smug',
      }),
      beat('gold', 'No chance, little bro — my thumb reflexes are elite.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
      beat('orange', 'Watch me!! No potions allowed though!', 'happy'),
    ],
  },
  {
    id: 'amb_orange_purple_arcade',
    pair: ['orange', 'purple'],
    beats: [
      beat('orange', 'Whoa, Purple actually came down from the third floor!!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('purple', 'Keep yelling and I am heading right back up, Orange.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
    ],
  },
  {
    id: 'amb_orange_charcoal_allowance',
    pair: ['orange', 'charcoal'],
    beats: [
      beat('charcoal', 'Still counting out pound coins for the claw machine?', 'smug', {
        listenerMood: 'happy',
      }),
      beat('orange', 'At least I don’t gotta text my dad for snack permission!', 'smug', {
        pose: 'point_accuse',
        listenerMood: 'annoyed',
        listenerReaction: 'double_take',
      }),
      beat('charcoal', 'It is called asset authorisation, thank you.', 'annoyed'),
    ],
  },
  {
    id: 'amb_orange_bronze_arcade',
    pair: ['orange', 'bronze'],
    beats: [
      beat('orange', 'Bronze!! Put my arcade streak on the local news!!', 'happy', {
        listenerMood: 'chill',
      }),
      beat('bronze', 'Only if you shout out two-pound Wotsits on camera.', 'chill', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── CORAL & MARKET VISITORS ─────────────────────────────────────────────────
  {
    id: 'amb_coral_rose_market',
    pair: ['coral', 'rose'],
    beats: [
      beat('rose', 'Love how calm this lane feels once the crowd thins out.', 'happy', {
        listenerMood: 'chill',
      }),
      beat('coral', 'Right? Good tea, warm lanterns, zero villains.', 'chill', {
        listenerMood: 'happy',
      }),
    ],
  },
  {
    id: 'amb_coral_pink_market',
    pair: ['coral', 'pink'],
    beats: [
      beat('pink', 'Do you ever move faster than a gentle stroll, Coral?', 'smug', {
        listenerMood: 'chill',
      }),
      beat('coral', 'Tried jogging once. Dropped my drink. Never again.', 'chill', {
        pose: 'shrug',
        listenerMood: 'chill',
      }),
    ],
  },
  {
    id: 'amb_coral_charcoal_exist',
    pair: ['coral', 'charcoal'],
    beats: [
      beat('charcoal', 'Quaint stall setup. Very grounded aesthetic.', 'smug', {
        listenerMood: 'chill',
      }),
      beat('coral', 'Thanks. Mostly I just stand here and exist.', 'chill', {
        listenerMood: 'smug',
      }),
    ],
  },
  {
    id: 'amb_coral_bronze_deals',
    pair: ['coral', 'bronze'],
    beats: [
      beat('bronze', 'Ever thought about running a local advert for the stall?', 'neutral', {
        listenerMood: 'chill',
      }),
      beat('coral', 'If too many folks show up I’d have to stand up faster.', 'chill', {
        pose: 'shrug',
        listenerMood: 'chill',
      }),
    ],
  },

  // ── MAGENTA & RAINBOW MART VISITORS ─────────────────────────────────────────
  {
    id: 'amb_magenta_brown_crisps',
    pair: ['magenta', 'brown'],
    beats: [
      beat('brown', 'Still got any of those two-pound crisps left?', 'chill', {
        listenerMood: 'happy',
      }),
      beat('magenta', 'Top shelf, left side. Grab them before Black walks in.', 'smug', {
        listenerMood: 'happy',
      }),
    ],
  },
  {
    id: 'amb_magenta_pink_speed',
    pair: ['magenta', 'pink'],
    beats: [
      beat('pink', 'Beat you to the snacks aisle without breaking a sweat.', 'smug', {
        listenerMood: 'smug',
      }),
      beat('magenta', 'Teleporting in a corner shop is cheating, Pink.', 'smug', {
        pose: 'point_accuse',
        listenerMood: 'chill',
      }),
    ],
  },
  {
    id: 'amb_magenta_turquoise_evening',
    pair: ['magenta', 'turquoise'],
    beats: [
      beat('turquoise', 'Need four packs of batteries and whatever has caffeine.', 'focused', {
        listenerMood: 'happy',
      }),
      beat('magenta', 'Already set them by the counter. Don’t stay up till four.', 'happy', {
        listenerMood: 'chill',
      }),
    ],
  },
  {
    id: 'amb_magenta_bronze_sponsor',
    pair: ['magenta', 'bronze'],
    beats: [
      beat('bronze', 'Checking in on our favourite two-pound crisp stockist!', 'happy', {
        listenerMood: 'chill',
      }),
      beat('magenta', 'Just keep the camera away from the checkout queue, Bronze.', 'chill'),
    ],
  },

  // ── CHARCOAL & MALL / TOWN VISITORS ─────────────────────────────────────────
  {
    id: 'amb_charcoal_rose_mall',
    pair: ['charcoal', 'rose'],
    beats: [
      beat('charcoal', 'Honestly, half these displays lack vision.', 'smug', {
        listenerMood: 'chill',
      }),
      beat('rose', 'I think the pastel coats in the corner look cosy.', 'happy', {
        listenerMood: 'chill',
      }),
      beat('charcoal', 'Hmm. Fine, the pastels pass.', 'chill'),
    ],
  },
  {
    id: 'amb_charcoal_gold_clout',
    pair: ['charcoal', 'gold'],
    beats: [
      beat('gold', 'Yo Charcoal, sponsor my next gym reel and we both blow up!', 'happy', {
        listenerMood: 'smug',
      }),
      beat('charcoal', 'I would need to run the figures past my dad first.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'smug',
      }),
      beat('gold', 'Say less, I’ll wait by the tripod.', 'happy'),
    ],
  },
  {
    id: 'amb_charcoal_aqua_plaza',
    pair: ['charcoal', 'aquamarine'],
    beats: [
      beat('aquamarine', 'Nice day out here, right Charcoal?', 'happy', {
        listenerMood: 'chill',
      }),
      beat('charcoal', 'Acceptable. Could use a slightly fancier bench.', 'smug', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── JUDGE TEAL & CIVIC WALKERS ──────────────────────────────────────────────
  {
    id: 'amb_teal_bronze_camera',
    pair: ['teal', 'bronze'],
    beats: [
      beat('bronze', 'Quick comment on the civic fountain rules, Judge?', 'neutral', {
        listenerMood: 'focused',
      }),
      beat('teal', 'No waterslides. No exceptions. Three hundred pounds.', 'focused', {
        pose: 'point_accuse',
        listenerMood: 'chill',
      }),
      beat('bronze', 'Short, punchy, headline-ready. Appreciate it.', 'happy'),
    ],
  },
  {
    id: 'amb_teal_maroon_order',
    pair: ['teal', 'maroon'],
    beats: [
      beat('teal', 'Remarkably quiet boulevard this evening, Maroon.', 'focused', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'Don’t ruin it by bringing out the gavel.', 'annoyed', {
        listenerMood: 'focused',
      }),
    ],
  },
  {
    id: 'amb_teal_aqua_fountain',
    pair: ['teal', 'aquamarine'],
    beats: [
      beat('aquamarine', 'Hi Judge Teal! I promise I didn’t splash the steps today!', 'happy', {
        listenerMood: 'focused',
      }),
      beat('teal', 'Appreciated, Aquamarine. Keep the water inside the basin.', 'neutral', {
        listenerMood: 'happy',
      }),
    ],
  },

  // ── AQUAMARINE & MAROON / BROWN ─────────────────────────────────────────────
  {
    id: 'amb_aqua_maroon_quiet',
    pair: ['aquamarine', 'maroon'],
    beats: [
      beat('aquamarine', 'Ooh, it’s so peaceful out here! Isn’t it nice, Maroon?', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'It was until someone started narrating it.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
      beat('aquamarine', 'Haha, okay, quiet mode activated!', 'happy'),
    ],
  },
  {
    id: 'amb_aqua_brown_plaza',
    pair: ['aquamarine', 'brown'],
    beats: [
      beat('brown', 'Taking a break from looking for Turquoise?', 'chill', {
        listenerMood: 'happy',
      }),
      beat('aquamarine', 'Yep! She’ll pop into Town Centre once her snacks run out.', 'happy'),
    ],
  },

  // ── ROSE & PINK ─────────────────────────────────────────────────────────────
  {
    id: 'amb_rose_pink_upstairs',
    pair: ['rose', 'pink'],
    beats: [
      beat('pink', 'Purple is complaining about the stairs again, by the way.', 'smug', {
        listenerMood: 'happy',
      }),
      beat('rose', 'She always sounds happier once she gets a cup of tea.', 'happy', {
        listenerMood: 'chill',
      }),
    ],
  },

  // ── BROWN & CYAN ────────────────────────────────────────────────────────────
  {
    id: 'amb_brown_cyan_oaklane',
    pair: ['brown', 'cyan'],
    beats: [
      beat('brown', 'Still running laps at this hour, Cyan?', 'chill', {
        listenerMood: 'happy',
      }),
      beat('cyan', 'Just shaking out the legs! Gotta beat my own split tomorrow.', 'happy'),
    ],
  },

  // ── RED & WHITE (SANDY DESERT DUO) ──────────────────────────────────────────
  {
    id: 'amb_red_white_plan',
    pair: ['red', 'white'],
    beats: [
      beat('red', 'Why are we standing around when we could go smash something?!', 'intense', {
        pose: 'point_accuse',
        listenerMood: 'smug',
      }),
      beat('white', 'Because charging in blindly failed the last four times, Red.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'annoyed',
      }),
      beat('red', 'Tch—detail work is boring!', 'annoyed'),
    ],
  },
  {
    id: 'amb_red_white_sand',
    pair: ['red', 'white'],
    areas: ['sandy_desert'],
    beats: [
      beat('white', 'Try not to kick sand toward the dome sensor again.', 'annoyed', {
        listenerMood: 'smug',
      }),
      beat('red', 'My outpost was here first, buddy boy!', 'smug', {
        pose: 'shrug',
        listenerMood: 'smug',
      }),
      beat('white', 'What an idiot.', 'smug', {
        pose: 'facepalm',
      }),
    ],
  },
  {
    id: 'amb_red_white_evening',
    pair: ['red', 'white'],
    periods: ['evening', 'night'],
    beats: [
      beat('red', 'Dunes get freezing out here after dark.', 'annoyed', {
        listenerMood: 'smug',
      }),
      beat('white', 'Funny — it is quite comfortable inside an actual base.', 'smug'),
    ],
  },

  // ── PLAYABLE HOUSEMATES CO-LOCATIONS ────────────────────────────────────────
  {
    id: 'amb_green_black_wifi',
    pair: ['green', 'black'],
    beats: [
      beat('green', 'Did you unplug the router just to see if Orange would panic?', 'annoyed', {
        listenerMood: 'smug',
      }),
      beat('black', 'Womp womp. He lasted forty seconds before yelling.', 'smug', {
        pose: 'shrug',
        listenerMood: 'annoyed',
      }),
    ],
  },
  {
    id: 'amb_green_orange_change',
    pair: ['green', 'orange'],
    beats: [
      beat('green', 'Orange, why is my spare-change jar lighter?', 'annoyed', {
        pose: 'point_accuse',
        listenerMood: 'nervous',
        listenerReaction: 'nervous_fidget',
      }),
      beat('orange', 'Uh—inflation?! Gotta go!!', 'nervous'),
    ],
  },
  {
    id: 'amb_blue_black_mug',
    pair: ['blue', 'black'],
    beats: [
      beat('blue', 'Black, your mug has been on the landing since Tuesday.', 'nervous', {
        listenerMood: 'chill',
      }),
      beat('black', 'It’s part of the hallway décor now, Blue. Leave it.', 'smug', {
        pose: 'cross_arms',
      }),
    ],
  },
  {
    id: 'amb_blue_orange_homework',
    pair: ['blue', 'orange'],
    beats: [
      beat('blue', 'Tell me you finished your Year 7 maths sheet, Orange.', 'neutral', {
        listenerMood: 'happy',
      }),
      beat('orange', 'Counting arcade tokens is basically maths, right?!', 'happy', {
        listenerMood: 'nervous',
        listenerReaction: 'head_turn',
      }),
      beat('blue', 'No, Orange. Not even close.', 'nervous', {
        pose: 'facepalm',
      }),
    ],
  },
  {
    id: 'amb_black_orange_volume',
    pair: ['black', 'orange'],
    beats: [
      beat('orange', 'Yo Black!! Wanna see this combo I learned?!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('black', 'Lower the volume by eighty percent and maybe.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'happy',
      }),
    ],
  },

  // ── WEATHER-REACTIVE AMBIENT BANTER (Tier 3) ────────────────────────────────
  {
    id: 'amb_green_blue_rain_mud',
    pair: ['green', 'blue'],
    weathers: ['rain', 'storm'],
    beats: [
      beat('green', 'Wet grass and mud everywhere. Nobody track this onto my floorboards!', 'annoyed', {
        listenerMood: 'nervous',
      }),
      beat('blue', 'Page twelve of the Guidelines covers thunder and wet pavements, Green!', 'nervous', {
        pose: 'point_accuse',
        listenerMood: 'annoyed',
      }),
      beat('green', 'Put the soggy rulebook away before it dissolves, Blue.', 'annoyed', {
        pose: 'facepalm',
      }),
    ],
  },
  {
    id: 'amb_orange_black_puddles',
    pair: ['orange', 'black'],
    weathers: ['rain', 'storm'],
    beats: [
      beat('orange', 'CANNONBALL SPLASH!! Beat that puddle jump, Black!!', 'happy', {
        listenerMood: 'smug',
      }),
      beat('black', 'Womp womp. Green is handing you the mop the second we get home.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'nervous',
      }),
      beat('orange', 'Worth it!! Totally worth it!!', 'happy'),
    ],
  },
  {
    id: 'amb_green_orange_muddy_shoes',
    pair: ['green', 'orange'],
    weathers: ['rain', 'storm'],
    beats: [
      beat('green', 'Orange! Step AROUND the puddles, not into the deepest one!', 'annoyed', {
        pose: 'point_accuse',
        listenerMood: 'happy',
      }),
      beat('orange', 'Too late!! My trainers sound like squeaky ducks now!!', 'happy', {
        listenerMood: 'annoyed',
        listenerReaction: 'head_turn',
      }),
    ],
  },
  {
    id: 'amb_blue_black_thunder',
    pair: ['blue', 'black'],
    weathers: ['storm'],
    beats: [
      beat('blue', 'Flash to thunder — the Guidelines say to shelter indoors immediately!', 'nervous', {
        listenerMood: 'chill',
      }),
      beat('black', 'Womp womp. Stand under an awning and breathe, Blue.', 'smug', {
        pose: 'shrug',
        listenerMood: 'nervous',
      }),
    ],
  },
  {
    id: 'amb_silver_green_rain_waffles',
    pair: ['silver', 'green'],
    weathers: ['rain', 'storm', 'overcast'],
    beats: [
      beat('silver', 'Dreary sky, Green! Warm up with a hot £54.99 rainy-day waffle!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('green', 'Silver, I would rather stand in a gale than pay £54.99 for a waffle.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'smug',
      }),
      beat('silver', 'Suit yourself! Extra syrup still costs £54.99 when you cave!', 'smug'),
    ],
  },
  {
    id: 'amb_silver_orange_rain_waffles',
    pair: ['silver', 'orange'],
    weathers: ['rain', 'storm'],
    beats: [
      beat('silver', 'Soggy trainers, Orange? Warm up with a £54.99 deluxe waffle!', 'happy', {
        listenerMood: 'happy',
      }),
      beat('orange', 'Ooh!! Do you take two soggy arcade tokens and a pebble?!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('silver', 'Cash or card only, little mate. Nice try though.', 'chill'),
    ],
  },
  {
    id: 'amb_red_white_sandstorm',
    pair: ['red', 'white'],
    weathers: ['sandstorm'],
    beats: [
      beat('red', 'Gah!! Sand in my eyes, sand in my shoes — I HATE sandstorms!!', 'annoyed', {
        pose: 'shrug',
        listenerMood: 'smug',
      }),
      beat('white', 'Try facing away from the wind, Red. Basic spatial awareness.', 'smug', {
        pose: 'cross_arms',
        listenerMood: 'annoyed',
      }),
      beat('red', 'Oh, shut up, White!!', 'annoyed'),
    ],
  },
  {
    id: 'amb_red_green_sandstorm',
    pair: ['red', 'green'],
    weathers: ['sandstorm'],
    beats: [
      beat('red', 'I swear this desert wind aims straight for my face every time!', 'annoyed', {
        listenerMood: 'annoyed',
      }),
      beat('green', 'Finally something we agree on. Let us get out of this dust bowl.', 'annoyed', {
        pose: 'facepalm',
      }),
    ],
  },
  {
    id: 'amb_green_blue_fog',
    pair: ['green', 'blue'],
    weathers: ['fog'],
    beats: [
      beat('blue', 'Visibility is zero in this fog — should we check the Guidelines?', 'nervous', {
        listenerMood: 'annoyed',
      }),
      beat('green', 'Relax, Blue, I know Oak Lane by heart. Just watch the kerb.', 'chill', {
        pose: 'shrug',
      }),
    ],
  },
  {
    id: 'amb_bronze_maroon_storm_mic',
    pair: ['bronze', 'maroon'],
    weathers: ['rain', 'storm'],
    beats: [
      beat('bronze', 'Rolling live! Give me dramatic storm-chaser energy, Maroon!', 'happy', {
        listenerMood: 'annoyed',
      }),
      beat('maroon', 'I am NOT holding a metal boom mic in a storm for a £2 sponsor.', 'annoyed', {
        pose: 'cross_arms',
        listenerMood: 'chill',
      }),
    ],
  },
];

export const VALID_AMBIENT_SCRIPT_IDS: ReadonlySet<string> = new Set(
  AMBIENT_CONVERSATION_SCRIPTS.map((s) => s.id)
);

const SCRIPTS_BY_PAIR_KEY: ReadonlyMap<string, AmbientConversationScript[]> = (() => {
  const map = new Map<string, AmbientConversationScript[]>();
  for (const script of AMBIENT_CONVERSATION_SCRIPTS) {
    const key = getAmbientPairKey(script.pair[0], script.pair[1]);
    const list = map.get(key) ?? [];
    list.push(script);
    map.set(key, list);
  }
  return map;
})();

export function getScriptsForPair(
  a: ColouriteNpcId,
  b: ColouriteNpcId
): readonly AmbientConversationScript[] {
  return SCRIPTS_BY_PAIR_KEY.get(getAmbientPairKey(a, b)) ?? [];
}

/**
 * Selects a natural, non-repetitive script for `(a, b)` in the current area &
 * time of day. Prefers scripts matching area/period and strongly avoids any
 * script present in `recentScriptIds` so characters don't repeat lines across areas.
 */
export function selectAmbientConversationScript(
  a: ColouriteNpcId,
  b: ColouriteNpcId,
  areaId: AreaId,
  period: TimeOfDayPeriod,
  recentScriptIds: readonly string[],
  seed: number,
  weather?: ArenaWeather
): AmbientConversationScript | null {
  const candidates = getScriptsForPair(a, b);
  if (candidates.length === 0) return null;

  // Filter strictly by area/period/weather constraints if a script declares them
  const matching = candidates.filter((s) => {
    if (s.areas && s.areas.length > 0 && !s.areas.includes(areaId)) return false;
    if (s.periods && s.periods.length > 0 && !s.periods.includes(period)) return false;
    if (s.weathers && s.weathers.length > 0) {
      if (!weather || !s.weathers.includes(weather)) return false;
    }
    return true;
  });
  if (matching.length === 0) return null;

  const recentSet = new Set(recentScriptIds);
  const fresh = matching.filter((s) => !recentSet.has(s.id));
  const pool = fresh.length > 0 ? fresh : matching;

  // Strongly prefer weather-reactive banter when active weather is non-clear & script is fresh
  if (weather && weather !== 'clear' && fresh.length > 0) {
    const weatherSpecific = fresh.filter(
      (s) => s.weathers && s.weathers.includes(weather)
    );
    if (weatherSpecific.length > 0) {
      const idx = Math.abs(seed | 0) % weatherSpecific.length;
      return weatherSpecific[idx] ?? weatherSpecific[0] ?? null;
    }
  }

  // Prefer context-specific scripts (matching current area or time of day) when fresh
  const contextual = pool.filter(
    (s) =>
      (s.areas && s.areas.includes(areaId)) ||
      (s.periods && s.periods.includes(period))
  );
  const finalPool = contextual.length > 0 && fresh.length > 0 ? contextual : pool;
  const idx = Math.abs(seed | 0) % finalPool.length;
  return finalPool[idx] ?? finalPool[0] ?? null;
}

export interface ComputedMeetingTargets {
  meetX: number;
  targetAX: number;
  targetBX: number;
}

/**
 * Computes sensible, non-overlapping conversational stand positions for two NPCs.
 * - If one NPC is stationary (e.g. Silver at Waffle Stand or Judge Teal at Town Hall),
 *   they remain planted at their post while the mobile partner walks up to `gap` px away.
 * - If both are mobile, they meet halfway and stop `gap` px apart facing each other.
 * - Always clamped safely inside the area's interior walls.
 */
export function computeAmbientMeetingTargets(
  npcAX: number,
  npcBX: number,
  area: AreaDefinition,
  stationaryA: boolean,
  stationaryB: boolean,
  gapPx = AMBIENT_CONVERSATION_GAP_PX
): ComputedMeetingTargets | null {
  if (stationaryA && stationaryB) return null;

  const minX = area.wallThickness + 68;
  const maxX = area.worldWidth - area.wallThickness - 68;
  if (maxX - minX < gapPx + 24) return null;

  const clampX = (x: number) => Math.max(minX, Math.min(maxX, Math.round(x)));
  const aOnLeft = npcAX <= npcBX;

  if (stationaryA) {
    const targetAX = clampX(npcAX);
    const preferredBX = aOnLeft ? targetAX + gapPx : targetAX - gapPx;
    const altBX = aOnLeft ? targetAX - gapPx : targetAX + gapPx;
    const targetBX =
      preferredBX >= minX && preferredBX <= maxX ? Math.round(preferredBX) : clampX(altBX);
    if (Math.abs(targetBX - targetAX) < 64) return null;
    return {
      meetX: Math.round((targetAX + targetBX) * 0.5),
      targetAX,
      targetBX,
    };
  }

  if (stationaryB) {
    const targetBX = clampX(npcBX);
    const preferredAX = aOnLeft ? targetBX - gapPx : targetBX + gapPx;
    const altAX = aOnLeft ? targetBX + gapPx : targetBX - gapPx;
    const targetAX =
      preferredAX >= minX && preferredAX <= maxX ? Math.round(preferredAX) : clampX(altAX);
    if (Math.abs(targetBX - targetAX) < 64) return null;
    return {
      meetX: Math.round((targetAX + targetBX) * 0.5),
      targetAX,
      targetBX,
    };
  }

  const halfGap = Math.round(gapPx * 0.5);
  const rawMeetX = Math.round((npcAX + npcBX) * 0.5);
  const meetX = Math.max(minX + halfGap, Math.min(maxX - halfGap, rawMeetX));
  const targetAX = aOnLeft ? meetX - halfGap : meetX + halfGap;
  const targetBX = aOnLeft ? meetX + halfGap : meetX - halfGap;
  return { meetX, targetAX, targetBX };
}

/**
 * Checks if any solid full-height wall/obstacle blocks the horizontal walking
 * line between two x positions at ground/surface `y`. Prevents NPCs from
 * trying to chat through walls or closed solid counters.
 */
export function hasBlockingSolidBetween(
  area: AreaDefinition,
  x1: number,
  x2: number,
  y: number
): boolean {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  const npcTop = y - 108;
  for (const solid of area.solids) {
    if (solid.type !== 'solid') continue;
    const solidRight = solid.x + solid.width;
    if (solidRight <= left + 10 || solid.x >= right - 10) continue;
    if (y <= solid.y + 4 || npcTop >= solid.y + solid.height - 4) continue;
    // Tall solids (> 92px high) cannot simply be stepped/hopped over comfortably for casual chat
    if (solid.height > 92) {
      return true;
    }
  }
  return false;
}
