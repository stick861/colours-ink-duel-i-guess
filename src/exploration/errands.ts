import { FighterId } from '../engine/types';
import {
  ActiveErrandSummaryHud,
  AreaId,
  ColouriteNpcId,
  DialogueLine,
  ErrandProgressRecord,
  ErrandTargetSpec,
  ExplorationErrandDefinition,
  ExplorationErrandId,
  ExplorationSaveData,
} from './types';

function line(
  speakerId: ColouriteNpcId,
  speakerName: string,
  speakerColor: string,
  mood: DialogueLine['mood'],
  text: string
): DialogueLine {
  return { speakerId, speakerName, speakerColor, mood, text };
}

/**
 * Update 2D.2 — Phase 4: Three Multi-Step Cross-Area NPC Errands.
 *
 * Design rules:
 * - Strictly non-villain canon Colourites only (Olive, Bronze, Silver).
 * - Multi-step cross-area progression persisted cleanly in ExplorationSaveData.errandProgress.
 * - Approved reward target range: £20–£35 on completion, with matching Field Guide stamp
 *   and persistent world flag (no repeat farming).
 */
export const EXPLORATION_ERRANDS: Record<
  ExplorationErrandId,
  ExplorationErrandDefinition
> = {
  errand_olive_receipts: {
    id: 'errand_olive_receipts',
    title: 'Rent Receipts',
    giverNpcId: 'olive',
    giverAreaId: 'greens_front_yard',
    giverAreaLabel: "Green's Front Yard",
    stampId: 'errand_olive_receipts',
    rewardPounds: 25,
    worldFlag: 'errand_olive_receipts_done',
    accentColor: '#65A30D',
    summaryHint: 'Find Olive’s 3 misplaced rent receipts around Green’s House and Oak Lane.',
    returnHint: "Return the 3 rent receipts to Olive in Green's Front Yard.",
    offerLines: [
      line(
        'olive',
        'Olive',
        '#65A30D',
        'nervous',
        "Oh — thank goodness someone sensible walked out here. I opened my rent ledger on the porch and a gust took three signed receipts straight out of my fingers."
      ),
      line(
        'olive',
        'Olive',
        '#65A30D',
        'focused',
        "One blew indoors into the Living Room, one drifted out towards the Back Garden, and the last one cartwheeled right down Oak Lane."
      ),
      line(
        'olive',
        'Olive',
        '#65A30D',
        'happy',
        "If you gather all three before they turn into soggy confetti, I'll happily hand over £25 out of my petty-cash envelope."
      ),
    ],
    characterOfferOverrides: {
      green: [
        line(
          'olive',
          'Olive',
          '#65A30D',
          'nervous',
          "Green! Don't panic — you're not late this month. I just dropped three copies of the house rent receipts when a breeze hit the porch."
        ),
        line(
          'green',
          'Green',
          '#1E8A44',
          'annoyed',
          "Right. So I'm chasing paperwork through my own living room, the back garden, and down Oak Lane?"
        ),
        line(
          'olive',
          'Olive',
          '#65A30D',
          'happy',
          "Bring all three back dry and readable and there's £25 in it for you. Think of it as a very small rent rebate."
        ),
      ],
      black: [
        line(
          'olive',
          'Olive',
          '#65A30D',
          'nervous',
          "Ah, Black. Please tell me you haven't set anything near the porch on fire today — three of my rent receipts just vanished in the wind."
        ),
        line(
          'black',
          'Black',
          '#1F2937',
          'smug',
          "Relax, landlord. If they're in the Living Room, Back Garden, or down Oak Lane, I'll scoop them up. You're paying £25, yeah?"
        ),
        line(
          'olive',
          'Olive',
          '#65A30D',
          'focused',
          "£25 on the dot — uncharred, if you please."
        ),
      ],
    },
    reminderLines: [
      line(
        'olive',
        'Olive',
        '#65A30D',
        'nervous',
        "Still missing a slip or two? Check Green's Living Room, the Back Garden lawn, and along Oak Lane — they've got my green paperclips on them."
      ),
    ],
    turnInLines: [
      line(
        'olive',
        'Olive',
        '#65A30D',
        'happy',
        "One, two, three — and not even a footprint on the ink! That saves me an entire afternoon of re-signing carbon copies."
      ),
      line(
        'olive',
        'Olive',
        '#65A30D',
        'happy',
        "Here's £25 as promised. Honestly, the ledger looks calmer already."
      ),
    ],
    characterTurnInOverrides: {
      green: [
        line(
          'green',
          'Green',
          '#1E8A44',
          'chill',
          "All three receipts, intact. Nobody owes anybody extra paperwork this week."
        ),
        line(
          'olive',
          'Olive',
          '#65A30D',
          'happy',
          "Brilliant work, Green. Here's your £25 — I'll file these straight into the tin box before another breeze shows up."
        ),
      ],
    },
    targets: [
      {
        id: 'olive_receipt_living_room',
        errandId: 'errand_olive_receipts',
        areaId: 'greens_living_room',
        areaLabel: "Green's Living Room",
        label: 'Living Room Rent Receipt',
        promptText: 'Pick Up Rent Receipt',
        collectedToast: 'Found Olive’s Living Room receipt',
        x: 455,
        y: 0,
        range: 92,
        visual: 'olive_receipt',
      },
      {
        id: 'olive_receipt_back_garden',
        errandId: 'errand_olive_receipts',
        areaId: 'greens_back_garden',
        areaLabel: "Green's Back Garden",
        label: 'Garden Lawn Rent Receipt',
        promptText: 'Pick Up Rent Receipt',
        collectedToast: 'Found Olive’s Back Garden receipt',
        x: 1120,
        y: 0,
        range: 92,
        visual: 'olive_receipt',
      },
      {
        id: 'olive_receipt_oak_lane',
        errandId: 'errand_olive_receipts',
        areaId: 'neighbourhood_street',
        areaLabel: 'Neighbourhood Street',
        label: 'Oak Lane Rent Receipt',
        promptText: 'Pick Up Rent Receipt',
        collectedToast: 'Found Olive’s Oak Lane receipt',
        x: 1150,
        y: 0,
        range: 92,
        visual: 'olive_receipt',
      },
    ],
  },

  errand_bronze_flyers: {
    id: 'errand_bronze_flyers',
    title: 'Wotsits Flyer Run',
    giverNpcId: 'bronze',
    giverAreaId: 'downtown_civic_boulevard',
    giverAreaLabel: 'Civic Boulevard',
    stampId: 'errand_bronze_flyers',
    rewardPounds: 30,
    worldFlag: 'errand_bronze_flyers_done',
    accentColor: '#C2410C',
    summaryHint: 'Post Bronze’s £2 Wotsits flyers at 3 noticeboards across Downtown & Town Centre.',
    returnHint: 'Report back to Bronze on Civic Boulevard for your £30 fee.',
    offerLines: [
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'smug',
        "Hey — you look quick on your feet. I just got a fresh batch of £2 Wotsits promo posters back from the print shop, and Maroon's hogging the camera van."
      ),
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'happy',
        "Pin one up on the Shopping Centre board, one along Market Lane, and one over in Town Centre. Three boards, prime foot traffic."
      ),
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'smug',
        "Get all three flyers up and come back here — I'll pay you £30 straight out of the promo budget."
      ),
    ],
    characterOfferOverrides: {
      orange: [
        line(
          'bronze',
          'Bronze',
          '#C2410C',
          'happy',
          "Orange! Perfect colour synergy — you practically match the cheesy starburst on these £2 Wotsits flyers."
        ),
        line(
          'orange',
          'Orange',
          '#F97316',
          'happy',
          "Three noticeboards across Shopping Centre, Market Lane, and Town Centre? Easy warm-up jog!"
        ),
        line(
          'bronze',
          'Bronze',
          '#C2410C',
          'smug',
          "Love the energy. Pin all three and swing back to Civic Boulevard for £30."
        ),
      ],
      red: [
        line(
          'bronze',
          'Bronze',
          '#C2410C',
          'smug',
          "Red! Need someone who won't let shoppers push past the noticeboard. Fancy pinning up three £2 Wotsits flyers for £30?"
        ),
        line(
          'red',
          'Red',
          '#EF4444',
          'smug',
          "Thirty quid to slap posters across the Shopping Centre, Market Lane, and Town Centre? Hand 'em over."
        ),
      ],
    },
    reminderLines: [
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'focused',
        "Still got flyers left in the stack? The three boards are in the Shopping Centre atrium, west Market Lane, and east Town Centre."
      ),
    ],
    turnInLines: [
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'happy',
        "Every single board covered — I can practically hear the crisp packets flying off the Rainbow Mart shelves from here!"
      ),
      line(
        'bronze',
        'Bronze',
        '#C2410C',
        'smug',
        "Thirty quid, crisp and well earned. Best street marketing crew in town."
      ),
    ],
    targets: [
      {
        id: 'bronze_flyer_shopping',
        errandId: 'errand_bronze_flyers',
        areaId: 'downtown_shopping_centre',
        areaLabel: 'Shopping Centre',
        label: 'Atrium Noticeboard',
        promptText: 'Post £2 Wotsits Flyer',
        collectedToast: 'Posted flyer in the Shopping Centre',
        x: 2490,
        y: 0,
        range: 96,
        visual: 'bronze_flyer_board',
      },
      {
        id: 'bronze_flyer_market',
        errandId: 'errand_bronze_flyers',
        areaId: 'downtown_market_lane',
        areaLabel: 'Market Lane',
        label: 'Market Arcade Board',
        promptText: 'Post £2 Wotsits Flyer',
        collectedToast: 'Posted flyer along Market Lane',
        x: 640,
        y: 0,
        range: 96,
        visual: 'bronze_flyer_board',
      },
      {
        id: 'bronze_flyer_town',
        errandId: 'errand_bronze_flyers',
        areaId: 'town_centre',
        areaLabel: 'Town Centre',
        label: 'High Street Noticeboard',
        promptText: 'Post £2 Wotsits Flyer',
        collectedToast: 'Posted flyer in Town Centre',
        x: 3490,
        y: 0,
        range: 96,
        visual: 'bronze_flyer_board',
      },
    ],
  },

  errand_silver_coffee: {
    id: 'errand_silver_coffee',
    title: 'Beat Patrol Brew',
    giverNpcId: 'silver',
    giverAreaId: 'neighbourhood_street',
    giverAreaLabel: 'Neighbourhood Street',
    stampId: 'errand_silver_coffee',
    rewardPounds: 32,
    worldFlag: 'errand_silver_coffee_done',
    accentColor: '#64748B',
    summaryHint: 'Pick up the pastry box in Market Lane and deliver Silver’s coffee tray to the Police Station.',
    returnHint: 'Confirm the delivery with Silver back at the Waffle Stand on Neighbourhood Street.',
    offerLines: [
      line(
        'silver',
        'Silver',
        '#64748B',
        'focused',
        "Timing couldn't be better! I've brewed a fresh insulated tray of coffees for the Downtown Police Station doughnut break, but the waffle iron is smoking if I step away."
      ),
      line(
        'silver',
        'Silver',
        '#64748B',
        'happy',
        "Could you swing through east Market Lane to grab the matching glazed pastry box, then drop the whole order off at the Police Station break table?"
      ),
      line(
        'silver',
        'Silver',
        '#64748B',
        'happy',
        "Pop back here once it's delivered and I'll sort you out with £32 from the catering till."
      ),
    ],
    characterOfferOverrides: {
      blue: [
        line(
          'silver',
          'Silver',
          '#64748B',
          'happy',
          "Blue! You've got the steadiest hands in town — fancy running a catering order over to Downtown for me?"
        ),
        line(
          'blue',
          'Blue',
          '#1E64D8',
          'chill',
          "Pick up the pastry box in Market Lane, then deliver the coffee tray to the Police Station? Sure, I'll keep it upright."
        ),
        line(
          'silver',
          'Silver',
          '#64748B',
          'happy',
          "Lifesaver. Swing back to the Waffle Stand afterwards and £32 is yours."
        ),
      ],
      white: [
        line(
          'silver',
          'Silver',
          '#64748B',
          'focused',
          "White — quick logistics job if you're heading towards Downtown. Grab the glazed pastry box in east Market Lane, then deliver it with my coffee tray to the Police Station."
        ),
        line(
          'white',
          'White',
          '#0284C7',
          'focused',
          "Clear route, two stops, £32 on return. Consider it delivered on schedule."
        ),
      ],
    },
    reminderLines: [
      line(
        'silver',
        'Silver',
        '#64748B',
        'chill',
        "Don't let those cups cool down! First pick up the glazed pastry box in east Market Lane, then set the order down at the Police Station break table."
      ),
    ],
    turnInLines: [
      line(
        'silver',
        'Silver',
        '#64748B',
        'happy',
        "Delivered piping hot AND every glaze intact? You're officially better at catering runs than half the delivery vans in town."
      ),
      line(
        'silver',
        'Silver',
        '#64748B',
        'happy',
        "Here's your £32 — and next time you pass the stand, waffles are on the house."
      ),
    ],
    targets: [
      {
        id: 'silver_coffee_pastry_pickup',
        errandId: 'errand_silver_coffee',
        areaId: 'downtown_market_lane',
        areaLabel: 'Market Lane',
        label: 'Market Glazed Pastry Box',
        promptText: 'Pick Up Pastry Box',
        collectedToast: 'Picked up glazed pastries — head to the Police Station',
        x: 3240,
        y: 0,
        range: 96,
        visual: 'silver_pastry_pickup',
      },
      {
        id: 'silver_coffee_police_dropoff',
        errandId: 'errand_silver_coffee',
        areaId: 'downtown_police_station',
        areaLabel: 'Police Station',
        label: 'Break Table Delivery Mat',
        promptText: 'Deliver Coffee & Pastries',
        collectedToast: 'Delivered coffee & pastries — return to Silver!',
        x: 1320,
        y: 0,
        range: 96,
        visual: 'silver_coffee_dropoff',
        requiresFlag: 'silver_coffee_pastry_pickup',
      },
    ],
  },

  errand_turquoise_samples: {
    id: 'errand_turquoise_samples',
    title: 'Woodland Spectrum Samples',
    giverNpcId: 'turquoise',
    giverAreaId: 'turquoises_lab',
    giverAreaLabel: "Turquoise's Lab",
    isOptionalExpansion: true,
    rewardPounds: 30,
    worldFlag: 'errand_turquoise_samples_done',
    accentColor: '#0D9488',
    summaryHint:
      'Collect 3 harmless woodland botanical samples across Forest Edge Trail, Hollow Grotto, and Sunlit Glade for Turquoise.',
    returnHint: "Bring all 3 woodland samples back to Turquoise in Turquoise's Lab.",
    offerLines: [
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'happy',
        "Oh, brilliant timing! I'm calibrating my field notebook against natural woodland pigments, and I just put the kettle on."
      ),
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'focused',
        "If you're heading through the Forest District, could you clip a wild fern frond along Forest Edge Trail, a speck of glowing moss in Hollow Grotto, and a pressed wildflower from Sunlit Glade?"
      ),
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'happy',
        "Bring all three harmless samples back here and I'll happily pay £30 out of my lab grant."
      ),
    ],
    characterOfferOverrides: {
      blue: [
        line(
          'turquoise',
          'Turquoise',
          '#0D9488',
          'happy',
          "Blue! You're the only one I trust not to squash a botanical sample in your pocket."
        ),
        line(
          'blue',
          'Blue',
          '#1E64D8',
          'chill',
          "Forest Edge Trail, Hollow Grotto, and Sunlit Glade — three neat woodland samples. I'll label them cleanly for you."
        ),
        line(
          'turquoise',
          'Turquoise',
          '#0D9488',
          'happy',
          "Music to my ears. Bring all three back and £30 from the field budget is yours."
        ),
      ],
      white: [
        line(
          'turquoise',
          'Turquoise',
          '#0D9488',
          'focused',
          "White — strictly harmless field botany today, no gadgets involved. Fancy gathering three woodland samples for £30?"
        ),
        line(
          'white',
          'White',
          '#0284C7',
          'smug',
          "Three stops across Forest Edge Trail, Hollow Grotto, and Sunlit Glade? Easy detour — consider them collected."
        ),
      ],
    },
    reminderLines: [
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'chill',
        "Still tracking down the woodland samples? Check Forest Edge Trail, Hollow Grotto, and Sunlit Glade — look for the little botanical marker flags."
      ),
    ],
    turnInLines: [
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'happy',
        "Look at those colour readings — fern emerald, grotto moss, and glade gold! I'll display these specimen jars right on the workbench."
      ),
      line(
        'turquoise',
        'Turquoise',
        '#0D9488',
        'happy',
        "Here's £30 from the field grant. Properly top-notch fieldwork!"
      ),
    ],
    characterTurnInOverrides: {
      green: [
        line(
          'green',
          'Green',
          '#1E8A44',
          'chill',
          "All three woodland samples intact — and not even crushed in my pockets."
        ),
        line(
          'turquoise',
          'Turquoise',
          '#0D9488',
          'happy',
          "Brilliant job, Green! Here's your £30 — I'll line these jars straight up on the lab shelf."
        ),
      ],
    },
    targets: [
      {
        id: 'turquoise_sample_fern',
        errandId: 'errand_turquoise_samples',
        areaId: 'forest_edge_trail',
        areaLabel: 'Forest Edge Trail',
        label: 'Wild Fern Specimen',
        promptText: 'Collect Fern Specimen',
        collectedToast: 'Collected Wild Fern specimen for Turquoise',
        x: 2780,
        y: -56,
        range: 96,
        visual: 'turquoise_specimen',
      },
      {
        id: 'turquoise_sample_moss',
        errandId: 'errand_turquoise_samples',
        areaId: 'forest_hollow_grotto',
        areaLabel: 'Hollow Grotto',
        label: 'Grotto Moss Specimen',
        promptText: 'Collect Moss Specimen',
        collectedToast: 'Collected Grotto Moss specimen for Turquoise',
        x: 1040,
        y: 4,
        range: 96,
        visual: 'turquoise_specimen',
      },
      {
        id: 'turquoise_sample_blossom',
        errandId: 'errand_turquoise_samples',
        areaId: 'forest_sunlit_glade',
        areaLabel: 'Sunlit Glade',
        label: 'Glade Wildflower Specimen',
        promptText: 'Collect Wildflower Specimen',
        collectedToast: 'Collected Sunlit Glade wildflower for Turquoise',
        x: 1320,
        y: 20,
        range: 96,
        visual: 'turquoise_specimen',
      },
    ],
  },

  errand_cyan_gear: {
    id: 'errand_cyan_gear',
    title: 'Lost Sports Kit',
    giverNpcId: 'cyan',
    giverAreaId: 'school_grounds',
    giverAreaLabel: 'School Grounds',
    isOptionalExpansion: true,
    rewardPounds: 26,
    worldFlag: 'errand_cyan_gear_done',
    accentColor: '#06B6D4',
    summaryHint:
      'Retrieve Cyan’s 3 misplaced sports kit items from School Hallway, Town Centre, and the Shopping Centre.',
    returnHint: 'Return the sports kit to Cyan in the School Grounds.',
    offerLines: [
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'nervous',
        "Hey! Slight disaster — the zip on my kit bag popped open during my cross-town warm-up jog and I shed half my PE gear."
      ),
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'focused',
        "I dropped my spare track whistle down the east end of School Hallway, my training bib in Town Centre near Town Hall, and my canvas gear bag inside the Shopping Centre."
      ),
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'happy',
        "Scoop all three up before Blue lectures me about organisation and I'll hand over £26!"
      ),
    ],
    characterOfferOverrides: {
      orange: [
        line(
          'cyan',
          'Cyan',
          '#06B6D4',
          'happy',
          "Orange! Fastest pair of trainers in Green's House — reckon you can rescue my dropped sports kit across School Hallway, Town Centre, and the Shopping Centre?"
        ),
        line(
          'orange',
          'Orange',
          '#F97316',
          'happy',
          "A treasure hunt for a whistle, a bib, and a gym bag? Consider it done in record time!"
        ),
        line(
          'cyan',
          'Cyan',
          '#06B6D4',
          'happy',
          "Legend! Bring all three back here and £26 is all yours."
        ),
      ],
      blue: [
        line(
          'cyan',
          'Cyan',
          '#06B6D4',
          'nervous',
          "Blue — before you say anything, YES, I should have checked my bag zip! Any chance you can grab my whistle in School Hallway, my bib in Town Centre, and my gear bag in the Shopping Centre?"
        ),
        line(
          'blue',
          'Blue',
          '#1E64D8',
          'annoyed',
          "Honestly, Cyan... Fine. I'll gather all three — and you're buying a proper zip lock with what's left after my £26."
        ),
      ],
    },
    reminderLines: [
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'focused',
        "Still spotting pieces of my kit? Check east School Hallway, Town Centre near Town Hall, and the east concourse of the Shopping Centre."
      ),
    ],
    turnInLines: [
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'happy',
        "Whistle, training bib, and the whole canvas bag — every bit accounted for! Setting the kit right here by the track fence so I can't lose it again."
      ),
      line(
        'cyan',
        'Cyan',
        '#06B6D4',
        'happy',
        "Here's £26 — absolute lifesaver!"
      ),
    ],
    characterTurnInOverrides: {
      black: [
        line(
          'black',
          'Black',
          '#1F2937',
          'smug',
          "Here's your whistle, bib, and bag. Try zipping the pocket next time, track star."
        ),
        line(
          'cyan',
          'Cyan',
          '#06B6D4',
          'happy',
          "Haha, fair shout! Twenty-six quid as promised — cheers, Black!"
        ),
      ],
    },
    targets: [
      {
        id: 'cyan_gear_whistle',
        errandId: 'errand_cyan_gear',
        areaId: 'school_hallway',
        areaLabel: 'School Hallway',
        label: 'Spare Track Whistle',
        promptText: 'Pick Up Track Whistle',
        collectedToast: 'Found Cyan’s spare track whistle',
        x: 3205,
        y: 0,
        range: 96,
        visual: 'cyan_sports_gear',
      },
      {
        id: 'cyan_gear_bib',
        errandId: 'errand_cyan_gear',
        areaId: 'town_centre',
        areaLabel: 'Town Centre',
        label: 'Dropped Training Bib',
        promptText: 'Pick Up Training Bib',
        collectedToast: 'Found Cyan’s training bib in Town Centre',
        x: 3105,
        y: 0,
        range: 96,
        visual: 'cyan_sports_gear',
      },
      {
        id: 'cyan_gear_bag',
        errandId: 'errand_cyan_gear',
        areaId: 'downtown_shopping_centre',
        areaLabel: 'Shopping Centre',
        label: 'Canvas Sports Bag',
        promptText: 'Pick Up Sports Bag',
        collectedToast: 'Found Cyan’s sports bag — return to School Grounds!',
        x: 2960,
        y: 0,
        range: 96,
        visual: 'cyan_sports_gear',
      },
    ],
  },
};

export const ALL_EXPLORATION_ERRANDS: readonly ExplorationErrandDefinition[] =
  Object.values(EXPLORATION_ERRANDS);

export const CORE_2D2_EXPLORATION_ERRANDS: readonly ExplorationErrandDefinition[] =
  ALL_EXPLORATION_ERRANDS.filter((errand) => !errand.isOptionalExpansion);

export const OPTIONAL_2D3_EXPLORATION_ERRANDS: readonly ExplorationErrandDefinition[] =
  ALL_EXPLORATION_ERRANDS.filter((errand) => Boolean(errand.isOptionalExpansion));

export function getExplorationErrandById(
  id: ExplorationErrandId
): ExplorationErrandDefinition {
  return EXPLORATION_ERRANDS[id];
}

export function getErrandProgressRecord(
  save: ExplorationSaveData,
  errandId: ExplorationErrandId
): ErrandProgressRecord {
  const existing = save.errandProgress[errandId];
  if (existing) {
    return {
      stage: existing.stage,
      completed: existing.completed,
      flags: existing.flags ? [...existing.flags] : [],
    };
  }
  return { stage: 0, completed: false, flags: [] };
}

export function getErrandForQuestGiverNpc(
  npcId: ColouriteNpcId,
  areaId: AreaId
): ExplorationErrandDefinition | null {
  return (
    ALL_EXPLORATION_ERRANDS.find(
      (e) => e.giverNpcId === npcId && e.giverAreaId === areaId
    ) ??
    ALL_EXPLORATION_ERRANDS.find((e) => e.giverNpcId === npcId) ??
    null
  );
}

export function getErrandStatusForNpc(
  save: ExplorationSaveData,
  npcId: ColouriteNpcId,
  areaId: AreaId
): {
  errand: ExplorationErrandDefinition;
  kind: 'offer' | 'reminder' | 'turn_in';
  record: ErrandProgressRecord;
} | null {
  const errand = getErrandForQuestGiverNpc(npcId, areaId);
  if (!errand) return null;
  const record = getErrandProgressRecord(save, errand.id);
  if (record.completed) return null;
  if (record.stage === 0) {
    return { errand, kind: 'offer', record };
  }
  if (record.stage >= 2) {
    return { errand, kind: 'turn_in', record };
  }
  return { errand, kind: 'reminder', record };
}

export function isErrandTargetInteractable(
  save: ExplorationSaveData,
  target: ErrandTargetSpec
): boolean {
  const record = getErrandProgressRecord(save, target.errandId);
  if (record.completed || record.stage !== 1) return false;
  const flags = record.flags ?? [];
  if (flags.includes(target.id)) return false;
  if (target.requiresFlag && !flags.includes(target.requiresFlag)) {
    return false;
  }
  return true;
}

export function getInteractableAreaErrandTargets(
  save: ExplorationSaveData,
  areaId: AreaId
): ErrandTargetSpec[] {
  const out: ErrandTargetSpec[] = [];
  for (const errand of ALL_EXPLORATION_ERRANDS) {
    for (const target of errand.targets) {
      if (target.areaId === areaId && isErrandTargetInteractable(save, target)) {
        out.push(target);
      }
    }
  }
  return out;
}

export function getAreaErrandTargetDecorations(
  save: ExplorationSaveData,
  areaId: AreaId
): Array<{
  target: ErrandTargetSpec;
  errand: ExplorationErrandDefinition;
  state: 'interactable' | 'done';
}> {
  const out: Array<{
    target: ErrandTargetSpec;
    errand: ExplorationErrandDefinition;
    state: 'interactable' | 'done';
  }> = [];
  for (const errand of ALL_EXPLORATION_ERRANDS) {
    const record = getErrandProgressRecord(save, errand.id);
    const flags = record.flags ?? [];
    for (const target of errand.targets) {
      if (target.areaId !== areaId) continue;
      if (isErrandTargetInteractable(save, target)) {
        out.push({ target, errand, state: 'interactable' });
      } else if (
        flags.includes(target.id) &&
        (target.visual === 'bronze_flyer_board' ||
          target.visual === 'silver_coffee_dropoff')
      ) {
        // Posted £2 Wotsits flyers and delivered coffee tray remain visible in the world!
        out.push({ target, errand, state: 'done' });
      }
    }
  }
  return out;
}

export function getErrandDialogueLines(
  errand: ExplorationErrandDefinition,
  kind: 'offer' | 'reminder' | 'turn_in',
  avatarId: FighterId
): DialogueLine[] {
  if (kind === 'offer') {
    return errand.characterOfferOverrides?.[avatarId] ?? errand.offerLines;
  }
  if (kind === 'turn_in') {
    return errand.characterTurnInOverrides?.[avatarId] ?? errand.turnInLines;
  }
  return errand.reminderLines;
}

export function buildActiveErrandSummaries(
  save: ExplorationSaveData
): ActiveErrandSummaryHud[] {
  const summaries: ActiveErrandSummaryHud[] = [];
  for (const errand of ALL_EXPLORATION_ERRANDS) {
    const record = getErrandProgressRecord(save, errand.id);
    if (record.completed || record.stage <= 0) continue;
    const flags = record.flags ?? [];
    const completedCount = errand.targets.filter((t) => flags.includes(t.id)).length;
    const totalCount = errand.targets.length;
    const readyToTurnIn = record.stage >= 2 || completedCount >= totalCount;
    let nextStepText = errand.returnHint;
    if (!readyToTurnIn) {
      const nextTarget = errand.targets.find(
        (t) => !flags.includes(t.id) && (!t.requiresFlag || flags.includes(t.requiresFlag))
      );
      nextStepText = nextTarget
        ? `${nextTarget.label} (${nextTarget.areaLabel})`
        : errand.summaryHint;
    }
    summaries.push({
      id: errand.id,
      title: errand.title,
      accentColor: errand.accentColor,
      stage: record.stage,
      completedCount,
      totalCount,
      readyToTurnIn,
      nextStepText,
    });
  }
  return summaries;
}
