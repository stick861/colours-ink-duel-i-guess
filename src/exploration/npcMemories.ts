import { FighterId } from '../engine/types';
import {
  AreaId,
  ColouriteMood,
  ColouriteNpcId,
  DialogueLine,
  DynamicEventId,
  ExplorationActivityId,
  ExplorationErrandId,
  ExplorationSaveData,
  NpcMemoryFamiliarityTier,
  NpcMemoryRecord,
  SnackId,
} from './types';

/**
 * Update 2D.5 Phase 4 — Persistent Memories.
 *
 * Pure, decoupled logic & canon-faithful dialogue callbacks allowing Colourites
 * to remember completed errands, gifted snacks, dynamic neighbourhood events,
 * exploration spars, timed activity medals, keepsakes/plushies, and repeat
 * visits across days and districts.
 *
 * Design guarantees:
 * - Zero DOM/Canvas/storage dependencies (100% unit-testable).
 * - Strictly isolated inside ExplorationSaveData (never mutates StorySaveData).
 * - Canon-grounded, concise, and character-voiced — zero invented backstory.
 * - Anti-repetition ring buffer (`mentionedMemoryIds`, max 10) so NPCs never
 *   nag players with the exact same memory line on back-to-back chats.
 */

export const NPC_MEMORY_MAX_MET_AREAS = 8;
export const NPC_MEMORY_MAX_MENTIONED_IDS = 10;

export const VALID_COLOURITE_NPC_IDS: ReadonlySet<ColouriteNpcId> = new Set<ColouriteNpcId>([
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
  'turquoise',
  'rose',
  'purple',
  'pink',
  'gold',
  'yellow',
  'cyan',
  'magenta',
  'brown',
  'silver',
  'teal',
  'bronze',
  'maroon',
  'olive',
  'aquamarine',
  'charcoal',
  'coral',
]);

interface SpeakerMeta {
  name: string;
  color: string;
}

const SPEAKER_META: Record<ColouriteNpcId, SpeakerMeta> = {
  green: { name: 'Green', color: '#22C55E' },
  blue: { name: 'Blue', color: '#2563EB' },
  black: { name: 'Black', color: '#18181B' },
  orange: { name: 'Orange', color: '#F97316' },
  red: { name: 'Red', color: '#EF4444' },
  white: { name: 'White', color: '#E2E8F0' },
  turquoise: { name: 'Turquoise', color: '#14B8A6' },
  rose: { name: 'Rose', color: '#F43F5E' },
  purple: { name: 'Purple', color: '#9333EA' },
  pink: { name: 'Pink', color: '#EC4899' },
  gold: { name: 'Gold', color: '#EAB308' },
  yellow: { name: 'Yellow', color: '#FACC15' },
  cyan: { name: 'Cyan', color: '#06B6D4' },
  magenta: { name: 'Magenta', color: '#D946EF' },
  brown: { name: 'Brown', color: '#92400E' },
  silver: { name: 'Silver', color: '#94A3B8' },
  teal: { name: 'Judge Teal', color: '#0D9488' },
  bronze: { name: 'Bronze', color: '#B45309' },
  maroon: { name: 'Maroon', color: '#881337' },
  olive: { name: 'Olive', color: '#65A30D' },
  aquamarine: { name: 'Aquamarine', color: '#2DD4BF' },
  charcoal: { name: 'Charcoal', color: '#475569' },
  coral: { name: 'Coral', color: '#FB7185' },
  grey: { name: 'Grey', color: '#94A3B8' },
};

const AREA_SHORT_LABEL: Partial<Record<AreaId, string>> = {
  greens_living_room: "Green's Living Room",
  greens_front_yard: 'Oak Lane Porch',
  greens_back_garden: 'Back Garden',
  neighbourhood_street: 'Oak Lane',
  school_grounds: 'COLOURS High',
  school_hallway: 'School Hallway',
  town_centre: 'Town Centre',
  rainbow_mart: 'Rainbow Mart',
  the_arcade: 'The Arcade',
  town_hall: 'Town Hall',
  forest_edge_trail: 'Whispering Trailhead',
  forest_creek_crossing: 'Mossy Creek',
  forest_deep_woods: 'Deep Woods',
  forest_pine_ridge: 'Pine Ridge',
  forest_sunlit_glade: 'Sunlit Birch Glade',
  downtown_shopping_centre: 'Downtown Mall',
  downtown_market_lane: 'Market Lane',
  downtown_civic_boulevard: 'Civic Boulevard',
  downtown_police_station: 'Police Station',
  downtown_hospital_grounds: 'Hospital Grounds',
  sandy_desert: 'Sandy Desert',
  turquoises_lab: "Turquoise's Lab",
};

const SNACK_LABEL: Record<SnackId, string> = {
  snack_wotsits_bag: 'Wotsits',
  snack_warm_waffle: 'Warm Waffle',
  snack_cinnamon_bun: 'Cinnamon Bun',
};

function makeLine(
  speakerId: ColouriteNpcId,
  mood: ColouriteMood,
  text: string
): DialogueLine {
  const meta = SPEAKER_META[speakerId];
  return {
    speakerId,
    speakerName: meta.name,
    speakerColor: meta.color,
    mood,
    text,
  };
}

export interface MemoryCandidate {
  id: string;
  label: string;
  /** Higher priority surfaces first when multiple unmentioned milestones are ready */
  priority: number;
  /** Milestone memories surface promptly on the next chat; familiarity callbacks alternate naturally */
  isMilestone: boolean;
  buildLines: (avatarId: FighterId, currentAreaId: AreaId) => DialogueLine[];
}

export interface ResolvedNpcMemoryDialogue {
  memoryId: string;
  label: string;
  familiarity: NpcMemoryFamiliarityTier;
  lines: DialogueLine[];
}

export interface EarnedMemorySummary {
  id: string;
  label: string;
  mentioned: boolean;
}

function getAvatarName(avatarId: FighterId): string {
  return SPEAKER_META[avatarId]?.name ?? 'Green';
}

function isErrandCompleted(
  save: ExplorationSaveData,
  errandId: ExplorationErrandId
): boolean {
  return Boolean(save.errandProgress?.[errandId]?.completed);
}

function hasEventSeen(
  save: ExplorationSaveData,
  eventId: DynamicEventId
): boolean {
  return (save.seenDynamicEventIds ?? []).includes(eventId);
}

function getActivityMedal(
  save: ExplorationSaveData,
  activityId: ExplorationActivityId
): 'bronze' | 'silver' | 'gold' | null {
  return save.activityMedals?.[activityId] ?? null;
}

/**
 * Computes an NPC's organic familiarity tier from real persisted exploration deeds
 * and conversations (never gated behind grind or mandatory collectibles).
 */
export function computeNpcFamiliarityTier(
  npcId: ColouriteNpcId,
  save: ExplorationSaveData
): NpcMemoryFamiliarityTier {
  const rec = save.npcMemories?.[npcId];
  const talks = rec?.talkCount ?? 0;
  const spars = rec?.sparCount ?? 0;
  const giftedCount = (save.giftedNpcSnacks?.[npcId] ?? []).length;

  let deeds = giftedCount + (spars > 0 ? 1 : 0);

  if (npcId === 'olive' && isErrandCompleted(save, 'errand_olive_receipts')) deeds += 2;
  if (npcId === 'bronze' && isErrandCompleted(save, 'errand_bronze_flyers')) deeds += 2;
  if (npcId === 'silver' && isErrandCompleted(save, 'errand_silver_coffee')) deeds += 2;
  if (npcId === 'turquoise' && isErrandCompleted(save, 'errand_turquoise_samples')) deeds += 2;
  if (npcId === 'cyan' && isErrandCompleted(save, 'errand_cyan_gear')) deeds += 2;

  const eventHostMap: Partial<Record<ColouriteNpcId, DynamicEventId>> = {
    silver: 'evt_waffle_rush',
    magenta: 'evt_mart_restock',
    teal: 'evt_town_hall_notice',
    coral: 'evt_market_tasting',
    yellow: 'evt_arcade_showdown',
    cyan: 'evt_courtyard_kickabout',
    purple: 'evt_fountain_busking',
    brown: 'evt_porch_lanterns',
    olive: 'evt_glade_fireflies',
    turquoise: 'evt_desert_stargaze',
  };
  const hostedEvent = eventHostMap[npcId];
  if (hostedEvent && hasEventSeen(save, hostedEvent)) {
    deeds += 1;
  }

  const score = talks + deeds * 2;
  if (score <= 0) return 'new';
  if (score <= 2) return 'acquainted';
  if (score <= 5) return 'familiar';
  return 'close';
}

function buildAvatarReply(
  avatarId: FighterId,
  replies: Record<FighterId, { mood: ColouriteMood; text: string }>
): DialogueLine {
  const pick = replies[avatarId] ?? replies.green;
  return makeLine(avatarId, pick.mood, pick.text);
}

/**
 * Collects every genuinely earned memory candidate for a given NPC based on
 * persisted exploration progress (`ExplorationSaveData`).
 */
export function buildMemoryCandidatesForNpc(
  npcId: ColouriteNpcId,
  save: ExplorationSaveData,
  currentAreaId: AreaId
): MemoryCandidate[] {
  const candidates: MemoryCandidate[] = [];
  const rec: NpcMemoryRecord | undefined = save.npcMemories?.[npcId];

  // ── 1. COMPLETED ERRAND MEMORIES (Priority 100) ──────────────────────────
  if (npcId === 'olive' && isErrandCompleted(save, 'errand_olive_receipts')) {
    candidates.push({
      id: 'mem_errand_olive_receipts',
      label: 'Rent Receipts',
      priority: 100,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'olive',
          'happy',
          `Still grateful you chased down those rent receipts, ${getAvatarName(avatarId)}. I bought a proper brass paperweight right after.`
        ),
        buildAvatarReply(avatarId, {
          green: { mood: 'smug', text: "Good call, Olive. One paper chase down Oak Lane was plenty." },
          blue: { mood: 'happy', text: "Sensible investment — keeps the porch ledger right where it belongs." },
          black: { mood: 'smug', text: "Smart move. Next gust tries that, I'm charging double." },
          orange: { mood: 'happy', text: "Ooh, shiny paperweight! Glad they stayed dry!" },
          red: { mood: 'smug', text: "Should've weighed them down first. Consider yourself lucky I was passing." },
          white: { mood: 'chill', text: "Proper administrative foresight at last. Well done." },
        }),
      ],
    });
  }

  if (npcId === 'bronze' && isErrandCompleted(save, 'errand_bronze_flyers')) {
    candidates.push({
      id: 'mem_errand_bronze_flyers',
      label: 'Downtown Flyers',
      priority: 100,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'bronze',
          'happy',
          `Folks are still walking up asking about those flyers you posted, ${getAvatarName(avatarId)}! Best legwork Downtown's had all season.`
        ),
        buildAvatarReply(avatarId, {
          green: { mood: 'happy', text: "Glad the word got around, Bronze. Hard to miss your headlines." },
          blue: { mood: 'happy', text: "Happy to help spread the neighbourhood news cleanly." },
          black: { mood: 'chill', text: "Long as you spell my name right if I make the front page." },
          orange: { mood: 'happy', text: "Yes! I knew putting them right at eye level would work!" },
          red: { mood: 'smug', text: "Obviously it worked — I don't half-do a job." },
          white: { mood: 'focused', text: "Effective distribution yields predictable visibility." },
        }),
      ],
    });
  }

  if (npcId === 'silver' && isErrandCompleted(save, 'errand_silver_coffee')) {
    candidates.push({
      id: 'mem_errand_silver_coffee',
      label: 'Coffee Delivery',
      priority: 100,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'silver',
          'happy',
          `That warm coffee run you did kept me sharp through a whole double shift, ${getAvatarName(avatarId)}. You've got good timing.`
        ),
        buildAvatarReply(avatarId, {
          green: { mood: 'happy', text: "Anytime, Silver. Oak Lane runs on waffles and decent coffee." },
          blue: { mood: 'chill', text: "Glad it arrived hot. You keep a steady watch on this street." },
          black: { mood: 'smug', text: "Just don't tell anyone I ran an actual errand on time." },
          orange: { mood: 'happy', text: "Fastest delivery on Oak Lane! Ready for round two whenever!" },
          red: { mood: 'smug', text: "Speed's my specialty. Try not to spill the next cup." },
          white: { mood: 'chill', text: "Punctuality is appreciated, Officer. Carry on." },
        }),
      ],
    });
  }

  if (npcId === 'turquoise' && isErrandCompleted(save, 'errand_turquoise_samples')) {
    candidates.push({
      id: 'mem_errand_turquoise_samples',
      label: 'Woodland Samples',
      priority: 100,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'turquoise',
          'focused',
          `Those Woodland Spectrum Samples you brought in are still yielding clean readings, ${getAvatarName(avatarId)}. Saved me three field trips.`
        ),
        buildAvatarReply(avatarId, {
          green: { mood: 'chill', text: "Glad the forest hike paid off, Turquoise. Just don't blow up the dunes." },
          blue: { mood: 'focused', text: "Good to hear the baseline readings stayed stable in the lab." },
          black: { mood: 'smug', text: "Free fieldwork — you owe me front-row seats if the scanner sparks." },
          orange: { mood: 'happy', text: "Awesome! Forest science is way cooler than homework!" },
          red: { mood: 'annoyed', text: "Hmph. Just keep your gadgets pointed away from me." },
          white: { mood: 'smug', text: "Reliable field data makes all the difference, doesn't it?" },
        }),
      ],
    });
  }

  if (npcId === 'cyan' && isErrandCompleted(save, 'errand_cyan_gear')) {
    candidates.push({
      id: 'mem_errand_cyan_gear',
      label: 'Lost Sports Kit',
      priority: 100,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'cyan',
          'happy',
          `Got the whole sports kit zipped up and accounted for now, ${getAvatarName(avatarId)} — massive save finding every piece!`
        ),
        buildAvatarReply(avatarId, {
          green: { mood: 'happy', text: "No sweat, Cyan. Good luck beating Gold's press-up count." },
          blue: { mood: 'happy', text: "A tidy kit bag saves twenty minutes before training — just no football in Room 2." },
          black: { mood: 'smug', text: "Try keeping track of your own sports gear next time, bro." },
          orange: { mood: 'happy', text: "Teamwork! Race you across the courtyard next time!" },
          red: { mood: 'smug', text: "Don't lose it again. I'm not your equipment manager." },
          white: { mood: 'chill', text: "Preparation separates amateurs from disciplined competitors." },
        }),
      ],
    });
  }

  // ── 2. EXPLORATION SPARRING MEMORIES (Priority 95) ───────────────────────
  if (rec?.sparCount && rec.sparCount > 0 && rec.lastSparOutcome) {
    const won = rec.lastSparOutcome === 'win';
    const sparMemId = `mem_spar_${npcId}_${won ? 'win' : 'loss'}_c${rec.sparCount}`;

    if (npcId === 'green') {
      candidates.push({
        id: sparMemId,
        label: won ? 'Sparring Rematch' : 'Sparring Bout',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'green',
            won ? 'annoyed' : 'smug',
            won
              ? `Alright, ${getAvatarName(avatarId)}, you got me in that last spar — don't think I forgot. Next round I'm not holding back.`
              : `Still remember our last spar, ${getAvatarName(avatarId)}? Told you nobody out-brawls the eldest housemate.`
          ),
          makeLine(
            avatarId,
            won ? 'smug' : 'focused',
            won
              ? "Whenever you're ready for a rematch, Green — I'll be right here."
              : "Don't celebrate too early, Green. Next bout goes differently."
          ),
        ],
      });
    } else if (npcId === 'blue') {
      candidates.push({
        id: sparMemId,
        label: won ? 'Clean Spar' : 'Sparring Match',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'blue',
            won ? 'focused' : 'chill',
            won
              ? `Still thinking about our last spar, ${getAvatarName(avatarId)} — your pressure broke right past my guard. Good fundamentals.`
              : `Good spar last time, ${getAvatarName(avatarId)}. Keeping a cool head really does decide close rounds.`
          ),
          makeLine(
            avatarId,
            'happy',
            won
              ? "You always make me work for every opening, Blue."
              : "Fair play, Blue — I'll read your counter next time."
          ),
        ],
      });
    } else if (npcId === 'black') {
      candidates.push({
        id: sparMemId,
        label: won ? 'Orb Spar' : 'Sparring Match',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'black',
            won ? 'annoyed' : 'smug',
            won
              ? `Yeah, yeah, you clipped me in that last spar, ${getAvatarName(avatarId)}. My orb was barely warmed up.`
              : `Still recovering from our last spar, ${getAvatarName(avatarId)}? Womp womp. Call me when you want a rematch.`
          ),
          makeLine(
            avatarId,
            'smug',
            won
              ? "Excuses, Black. You looked plenty warmed up to me."
              : "Next round I'm dodging every single orb you throw."
          ),
        ],
      });
    } else if (npcId === 'orange') {
      candidates.push({
        id: sparMemId,
        label: 'Arcade-Speed Spar',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'orange',
            'happy',
            won
              ? `Whoa, ${getAvatarName(avatarId)}, that combo you hit me with last spar was WILD! Teach me that timing next round!`
              : `Haha! Still stoked I landed that finish in our last spar, ${getAvatarName(avatarId)}! Wanna go again sometime?`
          ),
          makeLine(
            avatarId,
            'happy',
            won
              ? "You kept it close the whole way, Orange — rematch anytime."
              : "You're getting seriously fast, Orange. I'll be ready next time."
          ),
        ],
      });
    } else if (npcId === 'red') {
      candidates.push({
        id: sparMemId,
        label: won ? 'Rival Rematch' : 'Rival Clash',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'red',
            won ? 'intense' : 'smug',
            won
              ? `Don't get smug just because you took one spar off me, ${getAvatarName(avatarId)}. Next time I'm turning the heat all the way up.`
              : `Ha! Remember how our last spar ended, ${getAvatarName(avatarId)}? Stick around if you want another lesson.`
          ),
          makeLine(
            avatarId,
            won ? 'smug' : 'intense',
            won
              ? "Bring all the heat you want, Red. Result's staying the same."
              : "Fluke round, Red. Next clash is mine."
          ),
        ],
      });
    } else if (npcId === 'white') {
      candidates.push({
        id: sparMemId,
        label: won ? 'Tactical Spar' : 'Calculated Bout',
        priority: 95,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(
            'white',
            won ? 'focused' : 'smug',
            won
              ? `I'll admit it once, ${getAvatarName(avatarId)} — you surprised me in our last spar. I've already adjusted my reads for the rematch.`
              : `Our last spar played out precisely as I calculated, ${getAvatarName(avatarId)}. Care to test a better strategy?`
          ),
          makeLine(
            avatarId,
            'focused',
            won
              ? "Good — keeps our next match interesting, White."
              : "Don't assume the same trap works twice, White."
          ),
        ],
      });
    }
  }

  // ── 3. GIFTED SNACK MEMORIES (Priority 88) ───────────────────────────────
  const giftedSnacks = save.giftedNpcSnacks?.[npcId] ?? [];
  if (giftedSnacks.length > 0) {
    const latestSnack = giftedSnacks[giftedSnacks.length - 1];
    const snackName = SNACK_LABEL[latestSnack] ?? 'snack';
    candidates.push({
      id: `mem_snack_${npcId}_${latestSnack}`,
      label: snackName,
      priority: 88,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          npcId,
          npcId === 'red' || npcId === 'black' ? 'smug' : 'happy',
          npcId === 'red'
            ? `Alright, fine — that ${snackName} you dropped off earlier wasn't half bad, ${getAvatarName(avatarId)}. Don't tell anyone.`
            : npcId === 'white'
              ? `Surprisingly thoughtful gesture bringing that ${snackName} earlier, ${getAvatarName(avatarId)}. Proper fuel for long planning.`
              : npcId === 'black'
                ? `Still thinking about that ${snackName} you gave me, ${getAvatarName(avatarId)}. Easily the best thing to happen all afternoon.`
                : `Still appreciate that ${snackName} you brought by, ${getAvatarName(avatarId)}! Really brightened up the day.`
        ),
        makeLine(
          avatarId,
          'happy',
          npcId === 'red'
            ? "Secret's safe with me, Red. Even rivals need decent snacks."
            : `Glad you enjoyed the ${snackName}, ${SPEAKER_META[npcId].name}.`
        ),
      ],
    });
  }

  // ── 4. DYNAMIC EVENT MEMORIES (Priority 82) ──────────────────────────────
  const eventCallbacks: Array<{
    npc: ColouriteNpcId;
    eventId: DynamicEventId;
    label: string;
    hostLine: (av: string) => string;
    reply: string;
  }> = [
    {
      npc: 'silver',
      eventId: 'evt_waffle_rush',
      label: 'Waffle Rush',
      hostLine: (av) => `Thanks again for pitching in during the morning Waffle Rush, ${av} — kept the whole Oak Lane queue smiling.`,
      reply: "Hard to beat fresh waffles on a bright Oak Lane morning.",
    },
    {
      npc: 'magenta',
      eventId: 'evt_mart_restock',
      label: 'Mart Restock',
      hostLine: (av) => `Still laughing at how fast we cleared those Rainbow Mart restock crates, ${av}! We nearly beat my personal time.`,
      reply: "Keeping up with your pace is basically a workout, Magenta.",
    },
    {
      npc: 'teal',
      eventId: 'evt_town_hall_notice',
      label: 'Civic Notices',
      hostLine: (av) => `Always refreshing seeing a resident actually read the Town Hall morning notices, ${av}. Keeps civic order tidy.`,
      reply: "Good to stay in the loop on what's happening around town, Judge.",
    },
    {
      npc: 'coral',
      eventId: 'evt_market_tasting',
      label: 'Market Tasting',
      hostLine: (av) => `The Market Lane bunting still looks brilliant after you helped out, ${av} — folks lingered twice as long!`,
      reply: "Market Lane's always worth a stop when the stalls are buzzing.",
    },
    {
      npc: 'yellow',
      eventId: 'evt_arcade_showdown',
      label: 'Arcade Crowd',
      hostLine: (av) => `Still buzzing from that afternoon high-score crowd at The Arcade, ${av}! We've got to run co-op again soon.`,
      reply: "Count me in next time the cabinets heat up, Yellow.",
    },
    {
      npc: 'cyan',
      eventId: 'evt_courtyard_kickabout',
      label: 'Courtyard Match',
      hostLine: (av) => `Great footwork in the after-school courtyard kickabout, ${av}! You've got an open spot on my side anytime.`,
      reply: "Nothing beats a quick kickabout before sunset, Cyan.",
    },
    {
      npc: 'purple',
      eventId: 'evt_fountain_busking',
      label: 'Plaza Lanterns',
      hostLine: (av) => `Town Centre really hits its stride at golden hour, doesn't it, ${av}? Glad we caught the lanterns together.`,
      reply: "Best atmosphere in the whole district once the lights come on.",
    },
    {
      npc: 'brown',
      eventId: 'evt_porch_lanterns',
      label: 'Porch Catch-Up',
      hostLine: (av) => `Enjoyed that evening porch mug with you, ${av}. Nice when Oak Lane slows down for five minutes.`,
      reply: "Always appreciate a quiet catch-up on the porch, Brown.",
    },
    {
      npc: 'olive',
      eventId: 'evt_glade_fireflies',
      label: 'Birch Fireflies',
      hostLine: (av) => `Those twilight fireflies in Sunlit Birch Glade were something else, weren't they, ${av}? Worth the walk every time.`,
      reply: "Easily one of the calmest spots around the whole neighbourhood.",
    },
    {
      npc: 'turquoise',
      eventId: 'evt_desert_stargaze',
      label: 'Desert Stargazing',
      hostLine: (av) => `Clear desert air really made that night stargazing session shine, ${av}. Logged three new meteor trajectories too.`,
      reply: "Seeing the stars out past the dunes was well worth staying up.",
    },
  ];

  for (const cb of eventCallbacks) {
    if (cb.npc === npcId && hasEventSeen(save, cb.eventId)) {
      candidates.push({
        id: `mem_evt_${cb.eventId}`,
        label: cb.label,
        priority: 82,
        isMilestone: true,
        buildLines: (avatarId) => [
          makeLine(npcId, 'happy', cb.hostLine(getAvatarName(avatarId))),
          makeLine(avatarId, 'chill', cb.reply),
        ],
      });
    }
  }

  // ── 5. ACTIVITY MEDALS & KEEPSAKE/PLUSHIE MEMORIES (Priority 76) ─────────
  const campusMedal = getActivityMedal(save, 'activity_campus_sprint');
  const rooftopMedal = getActivityMedal(save, 'activity_rooftop_sprint');
  if (npcId === 'cyan' && (campusMedal || rooftopMedal)) {
    const isGold = campusMedal === 'gold' || rooftopMedal === 'gold';
    const courseName = campusMedal ? 'Campus Sprint' : 'Rooftop Sprint';
    candidates.push({
      id: `mem_medal_cyan_${isGold ? 'gold' : 'tier'}`,
      label: isGold ? `${courseName} Gold` : `${courseName} Medal`,
      priority: 76,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'cyan',
          'happy',
          isGold
            ? `Heard you clocked a Gold run on ${courseName}, ${getAvatarName(avatarId)}! That's serious pace — I'll need to shave seconds off my own split.`
            : `Saw your time on the ${courseName} board, ${getAvatarName(avatarId)}! Clean footwork out there.`
        ),
        makeLine(
          avatarId,
          'smug',
          isGold
            ? "Better lace up tight if you're chasing that split, Cyan."
            : "Always fun testing a new line across the course."
        ),
      ],
    });
  }

  const gladeMedal = getActivityMedal(save, 'activity_sunlit_glade_run');
  const ridgeMedal = getActivityMedal(save, 'activity_pine_ridge_climb');
  if (npcId === 'yellow' && (gladeMedal || ridgeMedal)) {
    const isGold = gladeMedal === 'gold' || ridgeMedal === 'gold';
    const trailName = gladeMedal ? 'Sunlit Glade Run' : 'Pine Ridge Climb';
    candidates.push({
      id: `mem_medal_yellow_${isGold ? 'gold' : 'tier'}`,
      label: isGold ? `${trailName} Gold` : `${trailName} Medal`,
      priority: 76,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'yellow',
          'happy',
          isGold
            ? `You actually nailed Gold on ${trailName}, ${getAvatarName(avatarId)}?! Even the woodland birds barely clear that trail that quick!`
            : `Nice medal on ${trailName}, ${getAvatarName(avatarId)}! The birch trails are way trickier than they look.`
        ),
        makeLine(avatarId, 'happy', "Fresh forest air makes it easy to keep moving."),
      ],
    });
  }

  const relayMedal = getActivityMedal(save, 'activity_relay_circuit');
  if (npcId === 'turquoise' && relayMedal) {
    candidates.push({
      id: `mem_medal_turquoise_${relayMedal}`,
      label: relayMedal === 'gold' ? 'Relay Circuit Gold' : 'Relay Circuit',
      priority: 76,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'turquoise',
          'focused',
          relayMedal === 'gold'
            ? `A Gold calibration time on the Lab Relay Circuit, ${getAvatarName(avatarId)}! The oscillators haven't hummed that smoothly in months.`
            : `Clean work on the Lab Relay Circuit, ${getAvatarName(avatarId)} — my diagnostic gauges appreciate the exercise.`
        ),
        makeLine(avatarId, 'chill', "Happy to help keep the lab relays calibrated, Turquoise."),
      ],
    });
  }

  const ownedPlushies = save.ownedPlushieIds ?? [];
  if (npcId === 'teal' && ownedPlushies.length > 0) {
    candidates.push({
      id: `mem_plushies_teal_${ownedPlushies.length >= 6 ? 'full' : 'some'}`,
      label: ownedPlushies.length >= 6 ? 'Full Plushie Set' : 'Arcade Plushies',
      priority: 75,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'teal',
          'happy',
          ownedPlushies.length >= 6
            ? `Word reached Town Hall that you won all six Colourite plushies at the Claw Machine, ${getAvatarName(avatarId)}! Truly a distinguished collection.`
            : `I hear you've been trying your luck at the Arcade Claw Machine, ${getAvatarName(avatarId)} — fine taste in plushies, if I may say so.`
        ),
        makeLine(
          avatarId,
          'happy',
          "They look right at home on the living room shelf, Judge Teal."
        ),
      ],
    });
  }

  const ownedKeepsakes = save.ownedKeepsakeIds ?? [];
  if (
    npcId === 'coral' &&
    (ownedKeepsakes.includes('keepsake_paper_lantern') ||
      ownedKeepsakes.includes('keepsake_ceramic_teapot'))
  ) {
    candidates.push({
      id: 'mem_keepsake_coral',
      label: 'Market Keepsake',
      priority: 74,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'coral',
          'happy',
          `Hope that Market Lane keepsake is looking cosy back at Green's House, ${getAvatarName(avatarId)}! Always lovely seeing my stall's pieces find a good shelf.`
        ),
        makeLine(avatarId, 'happy', "Looks right at home on the Keepsake Shelf, Coral."),
      ],
    });
  }

  if (
    npcId === 'silver' &&
    (ownedKeepsakes.includes('keepsake_waffle_mug') ||
      ownedKeepsakes.includes('keepsake_brass_whistle'))
  ) {
    candidates.push({
      id: 'mem_keepsake_silver',
      label: 'Stand Keepsake',
      priority: 74,
      isMilestone: true,
      buildLines: (avatarId) => [
        makeLine(
          'silver',
          'chill',
          `Still getting good mileage out of that keepsake from my stand, ${getAvatarName(avatarId)}? Quality stock, every shelf item.`
        ),
        makeLine(avatarId, 'happy', "Front and centre on the shelf back home, Silver."),
      ],
    });
  }

  // ── 6. MULTI-LOCATION & REPEAT-VISIT FAMILIARITY (Priority 45..55) ───────
  const metAreas = rec?.metAreaIds ?? [];
  const otherVisitedArea = metAreas.find((a) => a !== currentAreaId);
  if (otherVisitedArea && (rec?.talkCount ?? 0) >= 2) {
    const prevAreaName = AREA_SHORT_LABEL[otherVisitedArea] ?? 'across town';
    const curAreaName = AREA_SHORT_LABEL[currentAreaId] ?? 'here';
    candidates.push({
      id: `mem_roam_${npcId}_${currentAreaId}`,
      label: `Seen at ${prevAreaName}`,
      priority: 52,
      isMilestone: false,
      buildLines: (avatarId) => [
        makeLine(
          npcId,
          npcId === 'red' ? 'smug' : 'chill',
          npcId === 'red'
            ? `First ${prevAreaName}, now ${curAreaName}? You following my route or just wandering, ${getAvatarName(avatarId)}?`
            : npcId === 'black'
              ? `Didn't I just bump into you over at ${prevAreaName}, ${getAvatarName(avatarId)}? Small neighbourhood.`
              : `Funny running into you at ${curAreaName} too, ${getAvatarName(avatarId)} — feels like I only just saw you over by ${prevAreaName}!`
        ),
        makeLine(
          avatarId,
          'happy',
          npcId === 'red'
            ? "Free street, Red. Just making the rounds."
            : "Always nice seeing familiar faces around the neighbourhood."
        ),
      ],
    });
  }

  const talkCount = rec?.talkCount ?? 0;
  if (talkCount >= 3) {
    const tier = computeNpcFamiliarityTier(npcId, save);
    candidates.push({
      id: `mem_regular_${npcId}_${tier}`,
      label: tier === 'close' ? 'Old Regular' : 'Familiar Face',
      priority: 42,
      isMilestone: false,
      buildLines: (avatarId) => [
        makeLine(
          npcId,
          npcId === 'red' || npcId === 'white' || npcId === 'black' ? 'smug' : 'happy',
          npcId === 'red'
            ? `You drop by often enough I'm starting to expect you, ${getAvatarName(avatarId)}. Stay sharp.`
            : npcId === 'white'
              ? `Consistent visits, ${getAvatarName(avatarId)}. Predictability has its own quiet charm.`
              : npcId === 'black'
                ? `Back again, ${getAvatarName(avatarId)}? Alright, pull up a patch of air and hang out.`
                : `Good seeing you again, ${getAvatarName(avatarId)} — always feels livelier around here when you stop by to chat.`
        ),
        makeLine(
          avatarId,
          'chill',
          npcId === 'red'
            ? "Gotta keep an eye on you somehow, Red."
            : `Good catching up as always, ${SPEAKER_META[npcId].name}.`
        ),
      ],
    });
  }

  const playfulNudgeCount = rec?.playfulNudgeCount ?? 0;
  if (playfulNudgeCount >= 1) {
    candidates.push({
      id: `mem_playful_nudge_${npcId}`,
      label: 'Elbow Room',
      priority: 46,
      isMilestone: false,
      buildLines: (avatarId) => [
        makeLine(
          npcId,
          npcId === 'orange' || npcId === 'yellow' ? 'happy' : 'smug',
          npcId === 'blue'
            ? `Keeping both elbows to yourself today, ${getAvatarName(avatarId)}? Good — that's much more kid-friendly.`
            : npcId === 'black'
              ? `Try poking me again today, ${getAvatarName(avatarId)}, and you're going straight in the Jail Orb.`
              : npcId === 'red'
                ? `Still testing your luck after all that shoving earlier, ${getAvatarName(avatarId)}? Bold, buddy boy.`
                : npcId === 'white'
                  ? `I trust we've moved past childish shoulder-checking, ${getAvatarName(avatarId)}. What an idiot.`
                  : npcId === 'orange'
                    ? `Haha, thought you were gonna poke me again, ${getAvatarName(avatarId)}! Don't make me tell Green!`
                    : npcId === 'cyan'
                      ? `Keeping your hands to yourself today, ${getAvatarName(avatarId)}? My eyes are STILL on you!`
                      : npcId === 'pink'
                        ? `Try poking me again, ${getAvatarName(avatarId)}, and see where I teleport you.`
                        : npcId === 'magenta'
                          ? `Remember I only give one chance, ${getAvatarName(avatarId)} — keep the elbows parked.`
                          : npcId === 'teal'
                            ? `Shut up and keep your hands to yourself today, ${getAvatarName(avatarId)} — or it's a £300 fine.`
                            : npcId === 'maroon'
                              ? `Keep your hands to yourself and LEAVE ME ALONE, ${getAvatarName(avatarId)}.`
                              : npcId === 'olive'
                                ? `Hands to yourself on my porch today, ${getAvatarName(avatarId)} — and rent is still due.`
                                : `Keeping your elbows parked today, ${getAvatarName(avatarId)}? Still remember you trying to start something earlier.`
        ),
        makeLine(
          avatarId,
          'happy',
          avatarId === 'black'
            ? 'No promises.'
            : avatarId === 'orange'
              ? 'Hehe, totally peaceful today! Mostly!'
              : avatarId === 'red'
                ? "Tch. Just keeping you on your toes."
                : 'Relax — strictly peaceful today.'
        ),
      ],
    });
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates;
}

/**
 * Lists all currently earned memories for an NPC along with whether they have
 * already been recalled in conversation.
 */
export function listEarnedMemoriesForNpc(
  npcId: ColouriteNpcId,
  save: ExplorationSaveData,
  currentAreaId: AreaId
): EarnedMemorySummary[] {
  const mentionedSet = new Set<string>(save.npcMemories?.[npcId]?.mentionedMemoryIds ?? []);
  return buildMemoryCandidatesForNpc(npcId, save, currentAreaId).map((c) => ({
    id: c.id,
    label: c.label,
    mentioned: mentionedSet.has(c.id),
  }));
}

/**
 * Resolves an optional persistent-memory dialogue exchange for an NPC.
 *
 * Cadence rules:
 * - Never triggers when no memories have been earned (brand-new saves stay 100% standard).
 * - Unmentioned milestone memories (errands, spars, gifted snacks, dynamic events,
 *   medals, keepsakes/plushies) surface cleanly on the next chat and then get marked
 *   mentioned so they never nag repeatedly.
 * - Non-milestone familiarity callbacks (multi-location sightings, regular chats)
 *   only surface occasionally on returning visits (`variantIndex % 2 === 0`) when
 *   not already mentioned, alternating naturally with regular canon dialogue.
 */
export function resolveNpcMemoryDialogue(params: {
  npcId: ColouriteNpcId;
  avatarId: FighterId;
  areaId: AreaId;
  save: ExplorationSaveData;
  variantIndex: number;
}): ResolvedNpcMemoryDialogue | null {
  const candidates = buildMemoryCandidatesForNpc(
    params.npcId,
    params.save,
    params.areaId
  );
  if (candidates.length === 0) return null;

  const mentionedSet = new Set<string>(
    params.save.npcMemories?.[params.npcId]?.mentionedMemoryIds ?? []
  );

  // 1. Fresh milestone memory takes clean precedence (surfaces once, never spammed)
  const freshMilestone = candidates.find(
    (c) => c.isMilestone && !mentionedSet.has(c.id)
  );
  if (freshMilestone) {
    return {
      memoryId: freshMilestone.id,
      label: freshMilestone.label,
      familiarity: computeNpcFamiliarityTier(params.npcId, params.save),
      lines: freshMilestone.buildLines(params.avatarId, params.areaId),
    };
  }

  // 2. Occasional fresh familiarity/multi-location callback on returning chats
  if (params.variantIndex % 2 === 0) {
    const freshFamiliarity = candidates.find(
      (c) => !c.isMilestone && !mentionedSet.has(c.id)
    );
    if (freshFamiliarity) {
      return {
        memoryId: freshFamiliarity.id,
        label: freshFamiliarity.label,
        familiarity: computeNpcFamiliarityTier(params.npcId, params.save),
        lines: freshFamiliarity.buildLines(params.avatarId, params.areaId),
      };
    }
  }

  return null;
}
