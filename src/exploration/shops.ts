import {
  ColouriteNpcId,
  DialogueLine,
  KeepsakeDefinition,
  KeepsakeId,
  PlushieDefinition,
  PlushieId,
  ShopDefinition,
  ShopId,
  SnackDefinition,
  SnackId,
} from './types';

export const MAX_SNACK_HOLD_PER_TYPE = 3;
export const CLAW_MACHINE_PRIZE_COST_POUNDS = 5;
export const KEEPSAKE_SHELF_TOTAL_SLOTS = 15;

export const SHOP_CATALOGUE: Record<ShopId, ShopDefinition> = {
  rainbow_mart: {
    id: 'rainbow_mart',
    name: 'Rainbow Mart Checkout',
    keeperName: 'Till 1 Express',
    keeperRole: 'Town Centre Supermarket',
    areaId: 'rainbow_mart',
    accentColor: '#16A34A',
    tagline: 'Daily £2 Wotsits & supermarket keepsakes.',
    greeting:
      'Pick up a commemorative shelf keepsake or grab £2 Wotsits to share around town. Proper receipts included.',
    keepsakeIds: ['keepsake_wotsits_tin', 'keepsake_shopping_trolley_mini'],
    snackIds: ['snack_wotsits_bag'],
  },
  silvers_waffle_stand: {
    id: 'silvers_waffle_stand',
    name: "Silver's Waffle Stand",
    keeperName: 'Silver',
    keeperRole: 'Waffle Stand Owner · Off-Duty Officer',
    areaId: 'neighbourhood_street',
    accentColor: '#64748B',
    tagline: 'Neighbourhood-priced waffles & precinct curios.',
    greeting:
      "Forget the £54.99 sign—mates' rates apply here! Grab a hot maple waffle or a shiny memento for Green's shelf.",
    keepsakeIds: ['keepsake_waffle_mug', 'keepsake_brass_whistle'],
    snackIds: ['snack_warm_waffle'],
  },
  corals_market_stall: {
    id: 'corals_market_stall',
    name: "Coral's Market Stall",
    keeperName: 'Coral',
    keeperRole: 'Market Lane Trader',
    areaId: 'downtown_market_lane',
    accentColor: '#EA580C',
    tagline: 'Paper lanterns, glazed teaware & warm spiced buns.',
    greeting:
      'No rush, no drama. Browse the lantern wares or grab a warm spiced bun before the afternoon batch goes.',
    keepsakeIds: ['keepsake_paper_lantern', 'keepsake_ceramic_teapot'],
    snackIds: ['snack_cinnamon_bun'],
  },
  arcade_prize_counter: {
    id: 'arcade_prize_counter',
    name: 'Arcade Prize Counter',
    keeperName: 'Prize Desk',
    keeperRole: 'The Arcade · High Street',
    areaId: 'the_arcade',
    accentColor: '#D97706',
    tagline: 'Retro pixel shades, gold tokens & mini cabinets.',
    greeting:
      'Trade your exploration pounds straight for top-shelf arcade keepsakes—and try the Claw Machine next door for Colourite plushies!',
    keepsakeIds: [
      'keepsake_pixel_shades',
      'keepsake_gold_token',
      'keepsake_mini_cabinet',
    ],
    snackIds: [],
  },
};

export const ALL_SHOPS: readonly ShopDefinition[] = Object.values(SHOP_CATALOGUE);

export const KEEPSAKE_CATALOGUE: Record<KeepsakeId, KeepsakeDefinition> = {
  keepsake_wotsits_tin: {
    id: 'keepsake_wotsits_tin',
    name: 'Commemorative £2 Wotsits Tin',
    shopId: 'rainbow_mart',
    pricePounds: 15,
    accentColor: '#F97316',
    secondaryColor: '#FACC15',
    shelfTier: 1,
    shelfSlotIndex: 0,
    description: 'Limited-edition orange collector tin straight off Rainbow Mart Aisle 1.',
    shelfNote: 'Guaranteed £2.00 price stamp embossed on the lid.',
  },
  keepsake_shopping_trolley_mini: {
    id: 'keepsake_shopping_trolley_mini',
    name: 'Mini Rainbow Trolley',
    shopId: 'rainbow_mart',
    pricePounds: 20,
    accentColor: '#16A34A',
    secondaryColor: '#CBD5E1',
    shelfTier: 1,
    shelfSlotIndex: 1,
    description: 'Pocket-sized chrome supermarket trolley with a working miniature coin lock.',
    shelfNote: 'Wheels still wobble slightly to the left, just like the real ones.',
  },
  keepsake_waffle_mug: {
    id: 'keepsake_waffle_mug',
    name: '"Feeling Waffley" Ceramic Mug',
    shopId: 'silvers_waffle_stand',
    pricePounds: 18,
    accentColor: '#D97706',
    secondaryColor: '#FEF3C7',
    shelfTier: 1,
    shelfSlotIndex: 2,
    description: "Heavy cream stoneware mug stamped with Silver's waffle-iron crest.",
    shelfNote: 'Keeps tea piping hot even during a frosty Oak Lane morning.',
  },
  keepsake_brass_whistle: {
    id: 'keepsake_brass_whistle',
    name: 'Off-Duty Patrol Whistle',
    shopId: 'silvers_waffle_stand',
    pricePounds: 24,
    accentColor: '#64748B',
    secondaryColor: '#E2E8F0',
    shelfTier: 1,
    shelfSlotIndex: 3,
    description: "Polished silver-plated precinct whistle from Silver's spare locker.",
    shelfNote: 'Engraved: "Too young for the pool, spot-on for Oak Lane."',
  },
  keepsake_paper_lantern: {
    id: 'keepsake_paper_lantern',
    name: 'Market Lane Paper Lantern',
    shopId: 'corals_market_stall',
    pricePounds: 22,
    accentColor: '#DC2626',
    secondaryColor: '#FDE047',
    shelfTier: 1,
    shelfSlotIndex: 4,
    description: 'Warm amber silk-paper lantern strung above the Market Lane cobbles.',
    shelfNote: 'Casts a calm golden glow over Green’s living room wall.',
  },
  keepsake_ceramic_teapot: {
    id: 'keepsake_ceramic_teapot',
    name: 'Lantern Arcade Teapot',
    shopId: 'corals_market_stall',
    pricePounds: 28,
    accentColor: '#0D9488',
    secondaryColor: '#99F6E4',
    shelfTier: 2,
    shelfSlotIndex: 5,
    description: "Hand-glazed teal stoneware teapot from Coral's quiet market corner.",
    shelfNote: 'Blue insists it makes the house look 40% more respectable.',
  },
  keepsake_pixel_shades: {
    id: 'keepsake_pixel_shades',
    name: 'Neon Pixel Shades',
    shopId: 'arcade_prize_counter',
    pricePounds: 25,
    accentColor: '#1E293B',
    secondaryColor: '#38BDF8',
    shelfTier: 2,
    shelfSlotIndex: 6,
    description: 'Chunky retro 8-bit sunglasses from the top peg at The Arcade.',
    shelfNote: 'Black pretends not to like them, then tries them on when nobody is looking.',
  },
  keepsake_gold_token: {
    id: 'keepsake_gold_token',
    name: "Collector's Gold Arcade Token",
    shopId: 'arcade_prize_counter',
    pricePounds: 30,
    accentColor: '#EAB308',
    secondaryColor: '#FEF08A',
    shelfTier: 2,
    shelfSlotIndex: 7,
    description: 'Heavy stamped COLOURS Arcade medallion displayed on a velvet stand.',
    shelfNote: 'Minted to celebrate Rose and Black’s late-night high-score rivalries.',
  },
  keepsake_mini_cabinet: {
    id: 'keepsake_mini_cabinet',
    name: 'Mini Ink Duel Tabletop Cabinet',
    shopId: 'arcade_prize_counter',
    pricePounds: 40,
    accentColor: '#4F46E5',
    secondaryColor: '#F43F5E',
    shelfTier: 2,
    shelfSlotIndex: 8,
    description: 'Desktop replica of The Arcade’s flagship COLOURS: Ink Duel cabinet.',
    shelfNote: 'Tiny joystick clicks crisply; Orange keeps trying to play it with two thumbs.',
  },
};

export const ALL_KEEPSAKES: readonly KeepsakeDefinition[] =
  Object.values(KEEPSAKE_CATALOGUE);

export const VALID_KEEPSAKE_IDS = new Set<KeepsakeId>(
  ALL_KEEPSAKES.map((k) => k.id)
);

export const PLUSHIE_CATALOGUE: Record<PlushieId, PlushieDefinition> = {
  plushie_green: {
    id: 'plushie_green',
    fighterId: 'green',
    name: 'Green Plushie',
    color: '#22C55E',
    accentColor: '#15803D',
    shelfSlotIndex: 9,
    description: 'Sturdy emerald stitched plush with Green’s trademark determined brow.',
    catchLine: 'Green Plushie secured! Looks ready to complain about the rent.',
  },
  plushie_blue: {
    id: 'plushie_blue',
    fighterId: 'blue',
    name: 'Blue Plushie',
    color: '#2563EB',
    accentColor: '#1D4ED8',
    shelfSlotIndex: 10,
    description: 'Soft cobalt plush complete with a miniature Kid-Friendly Guidelines tag.',
    catchLine: 'Blue Plushie secured! Very neat, very polite, zero crash-outs.',
  },
  plushie_black: {
    id: 'plushie_black',
    fighterId: 'black',
    name: 'Black Plushie',
    color: '#18181B',
    accentColor: '#EF4444',
    shelfSlotIndex: 11,
    description: 'Velvet charcoal plush with a tiny crimson Jail-Orb charm stitched on.',
    catchLine: 'Black Plushie secured! Still somehow looks unimpressed.',
  },
  plushie_orange: {
    id: 'plushie_orange',
    fighterId: 'orange',
    name: 'Orange Plushie',
    color: '#F97316',
    accentColor: '#EA580C',
    shelfSlotIndex: 12,
    description: 'Bouncy bright tangerine plush that Orange swears is his stunt double.',
    catchLine: 'Orange Plushie secured! Practically vibrating with arcade energy.',
  },
  plushie_red: {
    id: 'plushie_red',
    fighterId: 'red',
    name: 'Red Plushie',
    color: '#EF4444',
    accentColor: '#991B1B',
    shelfSlotIndex: 13,
    description: 'Fiery crimson plush with an embroidered smirk and flame-stitch cuffs.',
    catchLine: 'Red Plushie secured! Far safer than the real thing.',
  },
  plushie_white: {
    id: 'plushie_white',
    fighterId: 'white',
    name: 'White Plushie',
    color: '#E2E8F0',
    accentColor: '#64748B',
    shelfSlotIndex: 14,
    description: 'Crisp ivory felt plush with cool frost-slate stitching and tidy poise.',
    catchLine: 'White Plushie secured! Spotless from head to toe.',
  },
};

export const ALL_PLUSHIES: readonly PlushieDefinition[] =
  Object.values(PLUSHIE_CATALOGUE);

export const VALID_PLUSHIE_IDS = new Set<PlushieId>(
  ALL_PLUSHIES.map((p) => p.id)
);

export const SNACK_CATALOGUE: Record<SnackId, SnackDefinition> = {
  snack_wotsits_bag: {
    id: 'snack_wotsits_bag',
    name: '£2 Bag of Wotsits',
    shortLabel: '£2 Wotsits',
    shopId: 'rainbow_mart',
    pricePounds: 2,
    maxHeld: MAX_SNACK_HOLD_PER_TYPE,
    accentColor: '#F97316',
    description: 'Classic crunchy orange cheese puffs from Rainbow Mart. Great for sharing with friends.',
    eligibleNpcIds: ['black', 'bronze', 'magenta', 'orange', 'blue'],
  },
  snack_warm_waffle: {
    id: 'snack_warm_waffle',
    name: 'Fresh Maple Waffle',
    shortLabel: 'Maple Waffle',
    shopId: 'silvers_waffle_stand',
    pricePounds: 5,
    maxHeld: MAX_SNACK_HOLD_PER_TYPE,
    accentColor: '#D97706',
    description: "Warm golden waffle off Silver's iron, generously drizzled in maple syrup.",
    eligibleNpcIds: ['silver', 'brown', 'green', 'rose', 'olive'],
  },
  snack_cinnamon_bun: {
    id: 'snack_cinnamon_bun',
    name: 'Spiced Cinnamon Bun',
    shortLabel: 'Cinnamon Bun',
    shopId: 'corals_market_stall',
    pricePounds: 4,
    maxHeld: MAX_SNACK_HOLD_PER_TYPE,
    accentColor: '#EA580C',
    description: 'Soft glazed Market Lane pastry warm from the afternoon tray.',
    eligibleNpcIds: ['coral', 'aquamarine', 'turquoise', 'teal', 'gold'],
  },
};

export const ALL_SNACKS: readonly SnackDefinition[] =
  Object.values(SNACK_CATALOGUE);

export const VALID_SNACK_IDS = new Set<SnackId>(ALL_SNACKS.map((s) => s.id));

export const VALID_SHOP_IDS = new Set<ShopId>(ALL_SHOPS.map((s) => s.id));

/**
 * Unique, one-time-per-NPC snack gift dialogue reactions.
 * Each eligible NPC can receive a given snack only once; duplicate gifting is blocked.
 */
const SNACK_GIFT_DIALOGUES: Record<
  SnackId,
  Partial<Record<ColouriteNpcId, DialogueLine[]>>
> = {
  snack_wotsits_bag: {
    black: [
      {
        speakerId: 'black',
        speakerName: 'Black',
        speakerColor: '#18181B',
        mood: 'smug',
        text: "Hold on—you actually PAID two quid for these at the till and brought me a bag?",
      },
      {
        speakerId: 'black',
        speakerName: 'Black',
        speakerColor: '#18181B',
        mood: 'chill',
        text: "Not bad. Saves me another £300 courtroom lecture from Judge Teal. Cheers.",
      },
    ],
    bronze: [
      {
        speakerId: 'bronze',
        speakerName: 'Bronze',
        speakerColor: '#B45309',
        mood: 'happy',
        text: "Aha! Genuine £2 Rainbow Mart Wotsits—my favourite sponsor in solid snack form!",
      },
      {
        speakerId: 'bronze',
        speakerName: 'Bronze',
        speakerColor: '#B45309',
        mood: 'chill',
        text: "Appreciate the drop-off. I'll keep these tucked safely behind the tripod before Maroon spots them.",
      },
    ],
    magenta: [
      {
        speakerId: 'magenta',
        speakerName: 'Magenta',
        speakerColor: '#D946EF',
        mood: 'happy',
        text: "Ooh, you saved me a bag of Wotsits! That's genuinely really thoughtful of you!",
      },
      {
        speakerId: 'magenta',
        speakerName: 'Magenta',
        speakerColor: '#D946EF',
        mood: 'chill',
        text: "You're definitely in my good books today. Crunch time!",
      },
    ],
    orange: [
      {
        speakerId: 'orange',
        speakerName: 'Orange',
        speakerColor: '#F97316',
        mood: 'happy',
        text: "WOTSITS!! Wait, for ME?! Best snack delivery in the entire arcade!",
      },
      {
        speakerId: 'orange',
        speakerName: 'Orange',
        speakerColor: '#F97316',
        mood: 'smug',
        text: "Don't worry, I'll wipe the cheese dust off my fingers before touching the arcade joystick. Probably!",
      },
    ],
    blue: [
      {
        speakerId: 'blue',
        speakerName: 'Blue',
        speakerColor: '#2563EB',
        mood: 'happy',
        text: "Oh, cheers! A properly paid-for bag of Wotsits with zero shoplifting drama attached.",
      },
      {
        speakerId: 'blue',
        speakerName: 'Blue',
        speakerColor: '#2563EB',
        mood: 'chill',
        text: "Honestly, that's practically a miracle in this neighbourhood. Thank you!",
      },
    ],
  },

  snack_warm_waffle: {
    silver: [
      {
        speakerId: 'silver',
        speakerName: 'Silver',
        speakerColor: '#94A3B8',
        mood: 'happy',
        text: "WAIT—you bought one of MY waffles and handed it straight back to me for my tea break?!",
      },
      {
        speakerId: 'silver',
        speakerName: 'Silver',
        speakerColor: '#94A3B8',
        mood: 'chill',
        text: "Top-class partner behaviour! Now I'm REALLY feeling waffley!",
      },
    ],
    brown: [
      {
        speakerId: 'brown',
        speakerName: 'Brown',
        speakerColor: '#8B5A2B',
        mood: 'happy',
        text: "Whoa—a hot maple waffle from Silver's stand? And you didn't even charge me fifty-four ninety-nine!",
      },
      {
        speakerId: 'brown',
        speakerName: 'Brown',
        speakerColor: '#8B5A2B',
        mood: 'chill',
        text: "Legend. Way better afternoon than listening to Red's latest desert plan.",
      },
    ],
    green: [
      {
        speakerId: 'green',
        speakerName: 'Green',
        speakerColor: '#22C55E',
        mood: 'happy',
        text: "Wait—a proper warm waffle? Alright, fair play, I'm not turning that down.",
      },
      {
        speakerId: 'green',
        speakerName: 'Green',
        speakerColor: '#22C55E',
        mood: 'chill',
        text: "Cheers. Maybe Silver's stand actually is worth the fuss when it's not £54.99.",
      },
    ],
    rose: [
      {
        speakerId: 'rose',
        speakerName: 'Rose',
        speakerColor: '#F43F5E',
        mood: 'annoyed',
        text: "Excuse me—did you really just hand me a WAFFLE?! You saw my 'NO MORE WAFFLES' poster, right?!",
      },
      {
        speakerId: 'rose',
        speakerName: 'Rose',
        speakerColor: '#F43F5E',
        mood: 'chill',
        text: "...Ugh, fine, it DOES smell incredible. Tell Silver NOTHING about me eating this.",
      },
    ],
    olive: [
      {
        speakerId: 'olive',
        speakerName: 'Olive',
        speakerColor: '#6B7F2A',
        mood: 'happy',
        text: "Well, well—a fresh maple waffle while I'm reviewing the Oak Lane ledger?",
      },
      {
        speakerId: 'olive',
        speakerName: 'Olive',
        speakerColor: '#6B7F2A',
        mood: 'smug',
        text: "Consider the basement gym inspection postponed until Friday. Very civilised.",
      },
    ],
  },

  snack_cinnamon_bun: {
    coral: [
      {
        speakerId: 'coral',
        speakerName: 'Coral',
        speakerColor: '#FF7F6B',
        mood: 'happy',
        text: "Oh nice, a warm cinnamon bun from the afternoon tray. Cheers—goes great with my drink.",
      },
      {
        speakerId: 'coral',
        speakerName: 'Coral',
        speakerColor: '#FF7F6B',
        mood: 'chill',
        text: "Best part of Market Lane: zero superpowers required to appreciate good pastry.",
      },
    ],
    aquamarine: [
      {
        speakerId: 'aquamarine',
        speakerName: 'Aquamarine',
        speakerColor: '#38D9C5',
        mood: 'happy',
        text: "Ooh, a spiced cinnamon bun!! Thank you so much—it's still warm!",
      },
      {
        speakerId: 'aquamarine',
        speakerName: 'Aquamarine',
        speakerColor: '#38D9C5',
        mood: 'chill',
        text: "I'm totally saving half to show Turquoise later... okay, maybe a quarter!",
      },
    ],
    turquoise: [
      {
        speakerId: 'turquoise',
        speakerName: 'Turquoise',
        speakerColor: '#06B6D4',
        mood: 'happy',
        text: "A fresh Market Lane cinnamon bun? Excellent fuel for calibrating dimensional capacitors!",
      },
      {
        speakerId: 'turquoise',
        speakerName: 'Turquoise',
        speakerColor: '#06B6D4',
        mood: 'chill',
        text: "Much obliged—I'll make sure no glaze lands on the Transdimensionalizer console.",
      },
    ],
    teal: [
      {
        speakerId: 'teal',
        speakerName: 'Judge Teal',
        speakerColor: '#0D9488',
        mood: 'focused',
        text: "Ahem! Attempting to bribe the magistrate with a... remarkably fragrant spiced cinnamon bun?",
      },
      {
        speakerId: 'teal',
        speakerName: 'Judge Teal',
        speakerColor: '#0D9488',
        mood: 'chill',
        text: "Court accepts this as an unsolicited community pastry gesture. Dismissed with thanks!",
      },
    ],
    gold: [
      {
        speakerId: 'gold',
        speakerName: 'Gold',
        speakerColor: '#EAB308',
        mood: 'happy',
        text: "Aha! A cinnamon bun right before my afternoon warm-up—splendid timing!",
      },
      {
        speakerId: 'gold',
        speakerName: 'Gold',
        speakerColor: '#EAB308',
        mood: 'smug',
        text: "Much more reliable than my experimental speed potions, I must admit. Cheers!",
      },
    ],
  },
};

export function isNpcEligibleForSnack(
  npcId: ColouriteNpcId,
  snackId: SnackId
): boolean {
  const snack = SNACK_CATALOGUE[snackId];
  return Boolean(snack && snack.eligibleNpcIds.includes(npcId));
}

export function getSnackGiftDialogueLines(
  npcId: ColouriteNpcId,
  snackId: SnackId
): DialogueLine[] {
  const custom = SNACK_GIFT_DIALOGUES[snackId]?.[npcId];
  if (custom && custom.length > 0) {
    return custom.map((l) => ({ ...l }));
  }
  return [
    {
      speakerId: npcId,
      speakerName: npcId.charAt(0).toUpperCase() + npcId.slice(1),
      speakerColor: '#475569',
      mood: 'happy',
      text: `Cheers for the ${SNACK_CATALOGUE[snackId].shortLabel}! Really appreciate it.`,
    },
  ];
}

export function getAvailableGiftOptionsForNpc(
  npcId: ColouriteNpcId,
  snackInventory: Partial<Record<SnackId, number>>,
  giftedNpcSnacks: Partial<Record<ColouriteNpcId, SnackId[]>>
): Array<{
  snackId: SnackId;
  label: string;
  heldCount: number;
  accentColor: string;
}> {
  const alreadyGifted = new Set<SnackId>(giftedNpcSnacks[npcId] ?? []);
  const options: Array<{
    snackId: SnackId;
    label: string;
    heldCount: number;
    accentColor: string;
  }> = [];

  for (const snack of ALL_SNACKS) {
    if (!snack.eligibleNpcIds.includes(npcId)) continue;
    if (alreadyGifted.has(snack.id)) continue;
    const heldCount = Math.max(0, Math.floor(snackInventory[snack.id] ?? 0));
    if (heldCount <= 0) continue;
    options.push({
      snackId: snack.id,
      label: snack.shortLabel,
      heldCount,
      accentColor: snack.accentColor,
    });
  }

  return options;
}

export function getTotalOwnedShelfItems(
  ownedKeepsakeIds: readonly KeepsakeId[],
  ownedPlushieIds: readonly PlushieId[]
): number {
  return ownedKeepsakeIds.length + ownedPlushieIds.length;
}
