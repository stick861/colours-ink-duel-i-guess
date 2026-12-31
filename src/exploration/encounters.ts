import { ArenaTheme, FighterId } from '../engine/types';
import { getCharacterExplorationPerk } from './perks';
import { PHASE3_RANDOM_ENCOUNTERS } from './encountersPhase3';
import { PHASE3_RESTORED_ENCOUNTERS } from './encountersPhase3Restored';
import {
  ActiveWorldEncounter,
  AreaId,
  ColouriteNpcId,
  EncounterChoice,
  EncounterHudModal,
  EncounterResolvedOutcome,
  EncounterStageDefinition,
  RandomEncounterDefinition,
  RandomEncounterId,
  StoryCharacterContinuityRecord,
} from './types';

export const ENCOUNTER_CONSTANTS = {
  /** Cooldown after an encounter resolves or despawns (~15s at 60fps) */
  postResolveCooldownFrames: 900,
  /** Cooldown after an ignored encounter times out (~12s at 60fps) */
  postTimeoutCooldownFrames: 720,
  /** Short grace cooldown after GTA-style character switch (~1.5s at 60fps) */
  postSwitchCooldownFrames: 90,
  /** HUD alert banner duration (~4.2s at 60fps) */
  alertDurationFrames: 252,
  /** Periodic organic encounter roll interval while exploring eligible areas (~4s) */
  periodicCheckIntervalFrames: 240,
  /** Base probability of triggering an encounter on eligible area entry / zone roll */
  triggerChance: 0.72,
  /** Default encounter lifetime before cleanly despawning if ignored (~45s at 60fps) */
  defaultLifetimeFrames: 2700,
} as const;

export const ENCOUNTER_ELIGIBLE_AREAS: ReadonlySet<AreaId> = new Set<AreaId>([
  'neighbourhood_street',
  'school_grounds',
  'school_hallway',
  'town_centre',
  'rainbow_mart',
  'sandy_desert',
  'downtown_shopping_centre',
  'downtown_civic_boulevard',
  'downtown_police_station',
  'downtown_hospital_reception',
  'downtown_market_lane',
  'forest_edge_trail',
  'forest_creek_crossing',
  'forest_deep_woods',
  'forest_pine_ridge',
  'forest_sunlit_glade',
]);

export const RANDOM_ENCOUNTERS: Record<RandomEncounterId, RandomEncounterDefinition> = {
  waffle_stand_rush: {
    id: 'waffle_stand_rush',
    areaId: 'neighbourhood_street',
    title: 'Waffle Stand Flash-Sale Rush',
    locationTag: "Silver's Waffle Stand",
    alertText: "Random Event Nearby · Silver's Waffle Stand",
    promptText: 'Check Waffle Rush',
    accentColor: '#F59E0B',
    propVisual: 'waffle_rush',
    x: 1365,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'silver',
    },
    speakerName: 'Silver',
    speakerRole: 'Waffle Stand Owner',
    speakerColor: '#94A3B8',
    defaultIntro:
      'Silver\'s "60% OFF — ONLY £54.99!" flash sale has whipped Oak Lane into a shouting match over a towering stack of waffle cartons.',
    characterIntros: {
      green:
        'Silver waves frantically from behind a leaning tower of waffle boxes: "Green! Tell everyone £54.99 IS the discounted price—Rose is already glaring from the corner!"',
      blue:
        'Silver spots Blue walking up: "Blue! Thank goodness—nobody believes my maths on this 60% off sign and the queue just knocked over the stanchion!"',
      black:
        'Silver calls over the commotion: "Black! Tell them these waffles are worth fifty-four ninety-nine—wait, stop laughing, you\'re making the line worse!"',
      orange:
        'Silver yells over the syrup fumes: "Orange! Don\'t touch the leaning box stack—unless you brought fifty-five quid in arcade tokens!"',
      red:
        'Silver freezes mid-pour as Red strolls up: "Uh—Red! No burning the awning! If you want a free sample just say so!"',
      white:
        'Silver squints at White: "You look like you understand pricing margins! Explain to Oak Lane why £54.99 is an absolute steal!"',
    },
    choices: [
      {
        id: 'settle_queue',
        label: 'Settle the commotion & steady the boxes',
        rewardPounds: 8,
        worldFlag: 'enc_silver_rush_settled',
        worldFlagNote: "Restored calm outside Silver's Waffle Stand on Oak Lane.",
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Order Restored at the Stand',
        outcomeText:
          'You prop the leaning cartons upright and calm the crowd. Silver tosses you a warm waffle square and £8 from the tip jar—no £54.99 invoice required.',
        characterOutcomes: {
          green:
            'One glare from Green gets the entire Oak Lane crowd standing in a neat single-file line. Silver slides a free syrup waffle and £8 across the counter in relief.',
          blue:
            'Blue organises a crisp two-lane queue and double-checks the receipts. Silver beams and slips him £8: "You\'re hired—paid in waffle crumbs and real cash!"',
          black:
            'Black deadpans that the original £137.48 price is "genuinely tragic," dispersing half the queue in stunned silence. Silver still thanks him with £8 for saving the boxes.',
          orange:
            'Orange juggles three tumbling waffle boxes back onto the table without dropping a crumb. Silver rewards him with a double-syrup tester and £8.',
          red:
            'Red barks at the crowd to clear out and kicks the fallen stanchion upright. Silver nervously hands over a fresh waffle and £8 just to stay on his good side.',
          white:
            'White calmly points out that scarcity increases perceived value—the crowd nods thoughtfully and steps back in orderly fashion as Silver tips £8.',
        },
      },
      {
        id: 'audit_menu',
        label: 'Inspect the suspicious £54.99 menu maths',
        rewardPounds: 7,
        worldFlag: 'enc_silver_menu_audited',
        worldFlagNote: "Silver revised his £54.99 Oak Lane waffle board.",
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Questionable Waffle Economics',
        outcomeText:
          'You flip the chalkboard over and find the "original price" scribbled in smudged crayon as £137.48. Silver grins sheepishly, drops the price to £3.50, and slips you £7 for keeping it quiet.',
        characterOutcomes: {
          green:
            'Green taps the chalkboard twice: "Silver, nobody on Oak Lane is paying fifty-five quid for a waffle." Silver sighs, chalks in a real discount, and tips £7.',
          blue:
            'Blue pulls out a notebook and proves the 60% discount implies a £137 waffle. Silver sweats nervously, revises the board, and hands over a £7 consultancy tip.',
          black:
            'Black stares at the chalkboard: "Bold strategy charging rent money for batter." Silver laughs, tapes a "£2.99 Local Special" over it, and tosses £7.',
          orange:
            'Orange reads the price upside down and declares it only costs "66 pence." Silver decides not to correct him, clears the rush, and slips him £7.',
          red:
            'Red laughs so hard at the £54.99 tag that he forgets to cause trouble. Silver hurriedly flips the board and slides £7 across.',
          white:
            'White examines the fine print—"waffle iron rental included"—and nods approvingly at the sheer audacity. Silver lowers the price and pays £7.',
        },
      },
      {
        id: 'brazen_waffle_inspector',
        label: 'Claim you\'re the Oak Lane Trading Standards Inspector',
        requiresBrazenBluff: true,
        rewardPounds: 13,
        worldFlag: 'enc_silver_bluffed',
        worldFlagNote: "Red bluffed Silver into paying a £13 'waffle pricing fine'.",
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Brazen Waffle Audit!',
        outcomeText:
          'Silver gasps as Red declares £54.99 a "Class-A Syrup Felony" and hastily hands over £13 from the till plus two warm waffles to avoid a citation!',
        characterOutcomes: {
          red:
            'Red pockets £13 and takes a huge bite of free waffle: "Keep your prices sane, waffle cop—or next time I\'m confiscating the iron!"',
        },
      },
    ],
  },

  route16_bus_delay: {
    id: 'route16_bus_delay',
    areaId: 'neighbourhood_street',
    title: 'Route 16 Bus Breakdown',
    locationTag: 'High School Bus Stop',
    alertText: 'Random Event Nearby · Route 16 Bus Stop',
    promptText: 'Check Bus Delay',
    accentColor: '#EF4444',
    propVisual: 'bus_delay',
    x: 2910,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    speakerName: 'Route 16 Service Intercom',
    speakerRole: 'Bus Stop Dispatch Notice',
    speakerColor: '#DC2626',
    defaultIntro:
      'Orange hazard cones ring a smoking roadside toolbox by the Route 16 shelter while the bus-stop service intercom crackles with a live delay bulletin and pinned diversion notice.',
    characterIntros: {
      green:
        'The bus-stop service intercom crackles as Green checks the cones: "Route 16 Service Alert—afternoon bus stalled at the junction. Please confirm the curb is clear for the replacement coach!"',
      blue:
        'The Route 16 shelter intercom chimes politely as Blue steps up: "Service Notice—the timetable display is out of sync after a mechanical stall. Could a passer-by verify the shelter bay?"',
      black:
        'The bus-stop speaker buzzes flatly beside the smoking toolbox: "Attention Route 16—the bus has been stalled since third period. Please leave the hazard cones standing."',
      orange:
        'The roadside service intercom squawks as Orange peers into the mechanic\'s toolbox: "Dispatch Notice—please keep hands clear of the emergency stop panel and repair kit!"',
      red:
        'The Route 16 intercom crackles beside the hazard cones: "Transit Alert—curb obstruction reported. Confirm whether the roadside toolbox is safely clear of the bus lane."',
      white:
        'A crisp dispatch bulletin echoes from the Route 16 stop speaker: "Replacement coach arriving in two minutes—curb clearance and timetable notice confirmation requested."',
    },
    choices: [
      {
        id: 'organize_queue',
        label: 'Clear the curb cones & confirm the dispatch notice',
        rewardPounds: 7,
        worldFlag: 'enc_route16_helped',
        worldFlagNote: 'Confirmed curb clearance on the Route 16 bus stop intercom.',
        outcomeSpeakerName: 'Route 16 Service Intercom',
        outcomeSpeakerColor: '#DC2626',
        outcomeTitle: 'Timetable Back on Track',
        outcomeText:
          'You straighten the hazard cones and press the curb-clear button on the live Route 16 panel. Dispatch confirms the replacement coach and releases a £7 transit courtesy voucher from the ticket slot.',
        characterOutcomes: {
          green:
            'Green lines the cones neatly along the curb and hits the confirmation switch—dispatch chimes a relieved thank-you and dispenses £7.',
          blue:
            'Blue straightens the pinned contingency timetable and verifies every stop number over the intercom, earning a £7 transit voucher.',
          black:
            'Black notes over the intercom that Town Centre is literally a ninety-second walk east anyway, taps the clearance button, and collects £7.',
          orange:
            'Orange tidies the cones at sprint speed and hits the dispatch switch with a grin, collecting the £7 ticket-slot voucher.',
          red:
            'Red kicks the roadside toolbox once and—impossibly—the shelter beacon flips green. The dispenser immediately drops £7.',
          white:
            'White aligns the hazard perimeter with textbook spacing and confirms clearance over the speaker for £7.',
        },
      },
      {
        id: 'sarcastic_quip',
        label: 'Leave a dry comment on the service intercom & check the kit',
        rewardPounds: 5,
        worldFlag: 'enc_route16_helped',
        worldFlagNote: 'Left a dry status check on the Route 16 bus stop intercom.',
        outcomeSpeakerName: 'Route 16 Service Intercom',
        outcomeSpeakerColor: '#DC2626',
        outcomeTitle: 'Classic COLOURS Transit',
        outcomeText:
          'You latch the rattling wrench box and remind dispatch that Route 16 is only ever on time when nobody needs it. The operator chuckles over the static and drops a £5 refund token.',
        characterOutcomes: {
          green:
            'Green mutters into the speaker that his hatchback is twenty metres back and never stalls like this. Dispatch sighs in agreement and drops £5.',
          blue:
            'Blue jokes politely over the intercom that at least nobody got fined £300 by Judge Teal for curb parking yet, earning a laugh and £5.',
          black:
            'Black delivers a razor-dry status report on public transport in a town with six superpowered teenagers. Dispatch laughs and dispenses £5.',
          orange:
            'Orange announces over the intercom that the stalled bus stop is now an "official parkour cone zone" until dispatch laughs and drops £5.',
          red:
            'Red smirks into the mic that he could\'ve melted the whole roadblock in three seconds. Dispatch hurriedly dispenses £5 and signs off.',
          white:
            'White files a remarkably concise efficiency critique into the intercom, earning £5 in automated refund change.',
        },
      },
    ],
  },

  hallway_contraband_sweep: {
    id: 'hallway_contraband_sweep',
    areaId: 'school_hallway',
    title: 'Locker Contraband Sweep',
    locationTag: 'East Wing · Near Room 106',
    alertText: 'Random Event Nearby · School Locker Sweep',
    promptText: 'Approach Locker Sweep',
    accentColor: '#0D9488',
    propVisual: 'contraband_sweep',
    x: 2525,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    physicalPresence: {
      mode: 'visiting_actor',
      npcId: 'teal',
      offsetX: 56,
      mood: 'focused',
    },
    speakerName: 'Judge Teal',
    speakerRole: 'Guest Hall Inspector',
    speakerColor: '#0D9488',
    defaultIntro:
      'Judge Teal has set up an impromptu locker inspection station outside Room 106, stacking confiscated foam darts and detention slips in a crate.',
    characterIntros: {
      green:
        'Judge Teal snaps his clipboard shut the instant Green appears: "Aha! Green! Out of Year 13 Careers class AND wandering near Room 106? Explain yourself before I open a fresh ledger!"',
      blue:
        'Judge Teal adjusts his collar as Blue walks up: "Ah, Blue. At least one student follows the timetable. Have you seen Green skipping sixth period again?"',
      black:
        'Judge Teal narrows his eyes at Black: "No shadow orbs in the locker wing, Black. And tell me right now—did Green pay you to cover his absence?"',
      orange:
        'Judge Teal peers down over his clipboard: "Orange! What is a Year 7 doing down by the Detention Wing—and where is your eldest housemate Green?"',
      red:
        'Judge Teal slams his gavel onto the folding table: "Red!! You do not even GO to COLOURS High! Are you here looking for Green or trying to steal another locker door?!"',
      white:
        'Judge Teal eyes White suspiciously: "Another visitor in the east corridor... You wouldn\'t happen to know where Green vanished off to, would you?"',
    },
    choices: [
      {
        id: 'cooperate_sweep',
        label: 'Cooperate with the locker inspection',
        rewardPounds: 8,
        worldFlag: 'enc_hallway_sweep_cleared',
        worldFlagNote: "Cleared Judge Teal's East Wing locker inspection.",
        outcomeSpeakerName: 'Judge Teal',
        outcomeSpeakerColor: '#0D9488',
        outcomeTitle: 'Sweep Cleared (For Now)',
        outcomeText:
          'Judge Teal stamps your hall pass with a heavy thud, returns £8 in confiscated locker-bench loose change, and packs up the crate.',
        characterOutcomes: {
          green:
            'Green flashes his Year 13 free-period slip. Judge Teal squints at the signature for ten full seconds before grumbling: "Hmph. Carry on—no running in the corridor!"',
          blue:
            'Blue hands over his spotless revision folder for inspection. Judge Teal nods stiffly: "Exemplary. Still keeping my eye on Green, though."',
          black:
            'Black opens an empty locker containing a single dry-erase marker. Judge Teal sighs and waves him past.',
          orange:
            'Orange promises he didn\'t touch the contraband foam darts—while subtly kicking an arcade token out of sight. Teal lets him off with a warning.',
          red:
            'Red sarcastically empties his pockets—nothing but desert sand—and walks past before Teal can write a £300 citation.',
          white:
            'White politely presents a spotless visitor badge nobody remembers issuing. Judge Teal blinks, confused, and approves it anyway.',
        },
      },
      {
        id: 'deflect_bluff',
        label: 'Deflect the questioning smoothly',
        rewardPounds: 9,
        worldFlag: 'enc_hallway_sweep_cleared',
        worldFlagNote: "Distracted Judge Teal away from the East Wing lockers.",
        outcomeSpeakerName: 'Judge Teal',
        outcomeSpeakerColor: '#0D9488',
        outcomeTitle: 'Teal Distracted',
        outcomeText:
          'You mention someone saw a loose Stickman Land plushie near the foyer noticeboard. Judge Teal immediately packs up—leaving £9 in unclaimed canteen vouchers on the bench.',
        characterOutcomes: {
          green:
            'Green points down the corridor: "Pretty sure I saw Gold filming a TikTok inside Room 104." Teal marches off instantly, leaving Green off the hook.',
          blue:
            'Blue politely reminds Teal that Town Hall court is back in session in ten minutes. Teal checks his watch and hurries out.',
          black:
            'Black mentions that Orange is eyeing the trophy cabinet. Judge Teal vanishes toward the foyer at record speed.',
          orange:
            'Orange yells "Hey, is that a free waffle?!" and points west. Judge Teal insists he doesn\'t care—then walks over to check anyway.',
          red:
            'Red smirks that White is outside near the car park. Teal immediately grabs his clipboard and heads for the courtyard doors.',
          white:
            'White calmly notes an unfiled paperwork error on Teal\'s clipboard, keeping the magistrate busy long enough to clear the hallway.',
        },
      },
      {
        id: 'brazen_confiscate_gavel',
        label: 'Claim Teal\'s folding table lacks a School Permit',
        requiresBrazenBluff: true,
        rewardPounds: 14,
        worldFlag: 'enc_hallway_sweep_bluffed',
        worldFlagNote: "Red bluffed Judge Teal right out of the school hallway.",
        outcomeSpeakerName: 'Judge Teal',
        outcomeSpeakerColor: '#0D9488',
        outcomeTitle: 'Judge Out-Bluffed!',
        outcomeText:
          'Red deadpans that operating a municipal gavel indoors violates Fire Code Section 12—Teal sputters in disbelief, drops £14 in canteen-fund change, and storms back toward Town Hall!',
        characterOutcomes: {
          red:
            'Red grins ear to ear pocketing £14: "Who\'s handing out £300 fines NOW, Judge?!"',
        },
      },
    ],
  },

  brick_yard_challenge: {
    id: 'brick_yard_challenge',
    areaId: 'school_grounds',
    title: 'Brick Yard Showdown',
    locationTag: 'Brick Yard & Sports Quad',
    alertText: 'Random Event Nearby · Brick Yard Challenge',
    promptText: 'Answer Brick Yard Challenge',
    accentColor: '#EF4444',
    propVisual: 'brick_yard_duel',
    x: 3075,
    y: 0,
    interactRange: 122,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'cyan',
    },
    sparConfig: {
      defaultOpponentId: 'black',
      fallbackOpponentId: 'green',
      arenaTheme: 'brick_yard',
    },
    speakerName: 'Cyan',
    speakerRole: 'Brick Yard Referee',
    speakerColor: '#06B6D4',
    defaultIntro:
      'A fresh chalk duel ring has been drawn under the Brick Yard basketball hoop—an impromptu after-school spar is waiting for a challenger!',
    characterIntros: {
      green:
        'Cyan bounces a basketball beside the chalk ring: "Yo Green! Black just called dibs on the Brick Yard court—says you\'re too rusty for a quick round after classes!"',
      blue:
        'Cyan grins beside the duel ring: "Hey Blue! They\'re running a friendly Brick Yard spar—wanna step in and show off that telekinesis?"',
      black:
        'Cyan whistles over from the hoop: "Black! Green left a challenge chalked right on the tarmac—says he\'s taking the Brick Yard crown today!"',
      orange:
        'Cyan tosses the ball up: "Orange! Big-league Brick Yard spar just opened up—you jumping in to prove you can hang with the older Colourites?"',
      red:
        'Cyan stops dribbling as Red steps into the quad: "Whoa—Red\'s crashing the Brick Yard! If you want a fight, step inside the chalk ring and make it official!"',
      white:
        'Cyan eyes White across the tarmac: "Didn\'t expect to see you at COLOURS High, White. Care to test your tactics in an honest Brick Yard spar?"',
    },
    choices: [
      {
        id: 'accept_spar',
        label: 'Step into the ring (Quick Spar)',
        triggersSpar: true,
        rewardPounds: 15,
        worldFlag: 'enc_brick_yard_sparred',
        worldFlagNote: 'Answered the Brick Yard chalk-ring challenge.',
        outcomeSpeakerName: 'Cyan',
        outcomeSpeakerColor: '#06B6D4',
        outcomeTitle: 'Brick Yard Spar Complete',
        outcomeText: 'Touch gloves! Launching Quick Spar in the Brick Yard arena.',
      },
      {
        id: 'shoot_hoops',
        label: 'Sink a trick shot & decline politely',
        rewardPounds: 8,
        worldFlag: 'enc_brick_yard_hoops',
        worldFlagNote: 'Sank a clean trick shot under the Brick Yard hoop.',
        outcomeSpeakerName: 'Cyan',
        outcomeSpeakerColor: '#06B6D4',
        outcomeTitle: 'Nothing But Net',
        outcomeText:
          'You pass on the brawl, bounce the ball once, and swish a clean bank shot off the Brick Yard backboard. Cyan cheers and tosses you £8 from the sports-court wager.',
        characterOutcomes: {
          green:
            'Green sinks a deadpan fadeaway without breaking stride: "Tell Black to keep practising." Cyan cracks up.',
          blue:
            'Blue floats the ball straight through the net with a subtle flick of telekinesis. Cyan laughs: "Alright, that counts as a win!"',
          black:
            'Black flicks a no-look shot over his shoulder—swish. "Save the cardio for later, Cyan."',
          orange:
            'Orange leaps twice his own height for a wild layup that rattles in. Cyan high-fives him before clearing the chalk ring.',
          red:
            'Red blasts the ball straight through the rim—leaving the net smoking—and smirks: "Warm-up\'s over."',
          white:
            'White calculates the exact backboard angle and drops a spotless shot straight down the centre.',
        },
      },
    ],
  },

  rainbow_mart_wotsits_spill: {
    id: 'rainbow_mart_wotsits_spill',
    areaId: 'rainbow_mart',
    title: 'Wotsits End-Cap Avalanche',
    locationTag: 'Aisle 1 · Rainbow Mart',
    alertText: 'Random Event Nearby · Rainbow Mart Wotsits Spill',
    promptText: 'Check Wotsits Spill',
    accentColor: '#F97316',
    propVisual: 'wotsits_spill',
    x: 775,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'magenta',
    },
    speakerName: 'Magenta',
    speakerRole: 'Aisle 1 Witness',
    speakerColor: '#D946EF',
    defaultIntro:
      'Someone clipped the towering £2.00 Wotsits end-cap—dozens of bright orange snack packets are scattered across Aisle 1 beside a tipped caution cone!',
    characterIntros: {
      green:
        'Magenta puts her hands on her hips beside the orange avalanche: "Green! Tell me Orange wasn\'t just sprinting through Aisle 1—every £2.00 Wotsits bag just hit the floor!"',
      blue:
        'Magenta waves Blue over to the spilled packets: "Blue! Help me stack these before checkout blames the whole house and renews your town ban!"',
      black:
        'Magenta narrows her eyes at Black: "Okay, Black—be honest. Did you try grabbing the bottom bag without paying two quid again?"',
      orange:
        'Magenta stares straight at Orange amid the sea of orange bags: "Orange... you literally have Wotsits dust on your hands right now."',
      red:
        'Magenta steps back as Red walks up to the spill: "Don\'t even think about setting the crisp aisle on fire, Red—I only give people one chance!"',
      white:
        'Magenta glances at White surveying the snack disaster: "Well? Are you going to help restack Aisle 1 or just stand there looking smug?"',
    },
    choices: [
      {
        id: 'restack_pyramid',
        label: 'Help restack the £2.00 Wotsits pyramid',
        rewardPounds: 9,
        worldFlag: 'enc_wotsits_restacked',
        worldFlagNote: 'Rebuilt the £2.00 Wotsits display in Rainbow Mart.',
        outcomeSpeakerName: 'Magenta',
        outcomeSpeakerColor: '#D946EF',
        outcomeTitle: 'Aisle 1 Saved',
        outcomeText:
          'You and Magenta rebuild the entire Wotsits pyramid in seconds flat—the store manager hands over £9 in grateful Rainbow Mart cash.',
        characterOutcomes: {
          green:
            'Green rebuilds the tower with strict House-Rules precision. Magenta grins: "Honestly, that\'s the tidiest thing I\'ve seen all week."',
          blue:
            'Blue lifts six packets at once with careful telekinesis and slots them right back onto the display. Magenta gives him a huge thumbs-up.',
          black:
            'Black casually tosses the last packet straight onto the top of the pyramid without looking—and even pays two quid for a bag at the till.',
          orange:
            'Orange zips around scooping up every bag at turbo speed—definitely only pocketing zero extra packets. Probably.',
          red:
            'Red shoves the boxes back into a surprisingly sturdy stack just to prove he can do it faster than Magenta.',
          white:
            'White arranges the bags into a mathematically stable triangular prism. Magenta blinks: "Okay, that\'s actually impressive."',
        },
      },
      {
        id: 'blame_orange',
        label: 'Blame Orange & point toward The Arcade',
        rewardPounds: 5,
        worldFlag: 'enc_wotsits_restacked',
        worldFlagNote: 'Cleared the Rainbow Mart spill with the classic Orange alibi.',
        outcomeSpeakerName: 'Magenta',
        outcomeSpeakerColor: '#D946EF',
        outcomeTitle: 'The Classic Alibi',
        outcomeText:
          'You confidently pin the entire snack avalanche on Orange. Even the checkout cashier nods like this happens every Thursday and slips you £5 for grabbing the caution cone.',
        characterOutcomes: {
          green:
            'Green sighs: "I\'m taking two quid out of Orange\'s arcade jar the second we get home." Magenta laughs and clears the aisle.',
          blue:
            'Blue checks his notes: "Statistically, 84% of Rainbow Mart incidents involve Orange or Black." Magenta can\'t argue with the data.',
          black:
            'Black deadpans: "Look at the colour of the packets. Clearly Orange\'s doing." Magenta groans but cracks a smile.',
          orange:
            'Orange points dramatically at the sliding doors: "It was a DIFFERENT orange guy! Totally taller than me!" Magenta does not buy it for a second.',
          red:
            'Red laughs: "Blame the little orange kid—I\'ve got bigger things to knock over." Magenta rolls her eyes and tidies up.',
          white:
            'White calmly cites Orange\'s well-documented impulse control record. Checkout logs it as "Usual Suspect" and moves on.',
        },
      },
    ],
  },

  arcade_highscore_dispute: {
    id: 'arcade_highscore_dispute',
    areaId: 'town_centre',
    title: 'Arcade High-Score Dispute',
    locationTag: 'Shopping Precinct · Outside The Arcade',
    alertText: 'Random Event Nearby · Arcade High-Score Dispute',
    promptText: 'Settle Arcade Dispute',
    accentColor: '#A855F7',
    propVisual: 'arcade_dispute',
    x: 2075,
    y: 0,
    interactRange: 122,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    sparConfig: {
      defaultOpponentId: 'orange',
      fallbackOpponentId: 'black',
      arenaTheme: 'the_arcade',
    },
    speakerName: 'Arcade PA System',
    speakerRole: 'Scoreboard Dispute Broadcast',
    speakerColor: '#A855F7',
    defaultIntro:
      'A glowing green bottle and spilled arcade tokens sit beside a portable trophy stand while The Arcade\'s exterior PA speaker broadcasts an urgent high-score dispute notice!',
    characterIntros: {
      green:
        'The Arcade\'s overhead PA speaker crackles beside the trophy stand: "Scoreboard Alert! Orange just posted 99,500 on the Ink Duel cabinet—and a suspicious glowing bottle was left right outside the doors!"',
      blue:
        'The Arcade PA chimes loudly over the spilled tokens: "Impartial Adjudication Requested—did Orange beat Rose\'s cabinet record fair and square, or is that glowing vial one of Turquoise\'s lab potions?"',
      black:
        'A scoreboard bulletin booms from The Arcade\'s doorway speaker: "Attention! Someone just knocked Black\'s #2 record off the Ink Duel board, and a glowing bottle was left right by the trophy stand!"',
      orange:
        'The Arcade PA blares a flashing dispute notice straight at the trophy stand: "High-Score Audit! That glowing green bottle was spotted right after Orange\'s combo streak—verify the record!"',
      red:
        'The Arcade PA chimes nervously over the portable trophy stand: "House Notice—please do not swipe the display cup while the glowing-bottle scoreboard dispute is under review!"',
      white:
        'The exterior Arcade speaker broadcasts a crisp dispute log: "High-score verification pending—unidentified glowing green vial found beside the token tray. Inspection requested."',
    },
    choices: [
      {
        id: 'settle_with_spar',
        label: 'Settle it the Ink Duel way (Quick Spar)',
        triggersSpar: true,
        rewardPounds: 15,
        worldFlag: 'enc_arcade_dispute_settled',
        worldFlagNote: 'Settled the Arcade high-score dispute in a Quick Spar.',
        outcomeSpeakerName: 'Arcade PA System',
        outcomeSpeakerColor: '#A855F7',
        outcomeTitle: 'Scoreboard Settled in Combat',
        outcomeText: 'No tokens needed! Launching a real Quick Spar to settle the dispute.',
      },
      {
        id: 'inspect_vial',
        label: 'Inspect the "potion" bottle & clear the dispute',
        rewardPounds: 9,
        worldFlag: 'enc_arcade_dispute_settled',
        worldFlagNote: 'Verified the glowing arcade bottle was just sour lime slushie.',
        outcomeSpeakerName: 'Arcade PA System',
        outcomeSpeakerColor: '#A855F7',
        outcomeTitle: 'Just Glow-in-the-Dark Slushie',
        outcomeText:
          'You pop the cork and check the prize-counter sticker—it\'s just neon-lime arcade slushie! The PA chimes "Dispute Cleared!" and the token booth slot pays out £9 in redeemed cash.',
        characterOutcomes: {
          green:
            'Green reads the sticker—"Arcade Prize Slushie (200 Tickets)"—and shakes his head: "False alarm. Still docking Orange\'s pocket money though." The booth slot drops £9.',
          blue:
            'Blue checks the bottle carefully and confirms zero Turquoise lab residue—just extreme sugar content. The PA verifies the high score and pays out £9!',
          black:
            'Black takes one look at the bottle: "It\'s prize-counter slushie. Also I\'m reclaiming my #2 spot before 22:00 anyway." He pockets the £9 token payout.',
          orange:
            'Orange holds the bottle up toward the PA speaker triumphantly: "SEE?! It\'s sour lime slushie!! Pure skill, baby!!" The booth drops £9.',
          red:
            'Red takes a sniff, wrinkles his nose at the lime syrup, and laughs: "Weak! Next time steal a REAL power!" He scoops up the £9 payout.',
          white:
            'White notes the food-colouring sediment immediately, logs the verdict at the token slot, and pockets £9.',
        },
      },
    ],
  },

  fountain_waterslide_pitch: {
    id: 'fountain_waterslide_pitch',
    areaId: 'town_centre',
    title: 'Civic Fountain Petition',
    locationTag: 'East Promenade · Civic Square',
    alertText: 'Random Event Nearby · Civic Square Petition',
    promptText: 'Check Petition Stand',
    accentColor: '#2563EB',
    propVisual: 'fountain_petition',
    x: 3685,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    speakerName: 'Town Hall Petition Board',
    speakerRole: 'Council Notice & Intercom',
    speakerColor: '#3B82F6',
    defaultIntro:
      'A rolled-up blueprint easel labelled "TOWN SQUARE WATERSLIDE PROPOSAL (V4)" sits beside Town Hall\'s wall intercom with a bright red REJECTED stamp slapped across the front.',
    characterIntros: {
      green:
        'A printed council memo clipped to the rejected blueprint easel reads: "FOURTH REJECTION — Civic Fountain is NOT a splash zone. Please inform Blue before submitting Version 5."',
      blue:
        'The Town Hall intercom box buzzes beside the stamped easel: "Automated Planning Notice—Blueprint V4\'s safety diagrams were very tidy, Blue, but Judge Teal still vetoed the fountain slide!"',
      black:
        'A red planning notice taped over the petition clipboard warns: "Signatures under fake names such as \'Definitely Not Black\' will not be counted by Town Council."',
      orange:
        'A bold post-it stuck to the rejected blueprint easel reads: "Note to whoever drew a giant orange crayon loop-de-loop on Plan V4: still not council-approved!"',
      red:
        'The Town Hall intercom crackles beside the petition easel: "Civic Notice—please do not singe the rejected planning board. Use the clipboard slot for official comments only."',
      white:
        'A stamped Town Hall planning notice beside the easel lists fourteen structural objections to a twelve-metre fountain waterslide ending in Civic Square.',
    },
    choices: [
      {
        id: 'sign_petition',
        label: 'Sign the waterslide petition anyway',
        rewardPounds: 6,
        worldFlag: 'enc_waterslide_signed',
        worldFlagNote: 'Added your signature to the Civic Fountain Waterslide V4 pitch.',
        outcomeSpeakerName: 'Town Hall Petition Board',
        outcomeSpeakerColor: '#3B82F6',
        outcomeTitle: 'One Signature Closer to Chaos',
        outcomeText:
          'You add your signature right beneath the REJECTED stamp. Somewhere behind the Town Hall doors a gavel slams furiously, while a £6 community petition jar sits unguarded on the easel tray.',
        characterOutcomes: {
          green:
            'Green signs it purely because it\'ll keep Orange entertained for a week, pocketing £6 from the easel\'s spare-change coffee tin.',
          blue:
            'Blue adds a neat Version 5 addendum with extra lifeguards and foam padding: "Version 5 is definitely getting approved!" He takes £6 in printing reimbursement.',
          black:
            'Black signs "Definitely Not Black" in bold ink just to watch Teal lose it at the next council meeting, collecting £6 from the petition tray.',
          orange:
            'Orange signs his name in giant block letters with three exclamation marks—and sketches a mini waffle stand at the bottom of the slide, grinning over £6.',
          red:
            'Red signs it with a tiny scorch mark—"Put a ramp at the end!"—and grabs £6 from the clipboard tin.',
          white:
            'White adds a meticulous structural correction to the support pillars, signs cleanly, and pockets the £6 consultation coin.',
        },
      },
      {
        id: 'pack_blueprints',
        label: 'Roll up the blueprints before Teal sees',
        rewardPounds: 8,
        worldFlag: 'enc_waterslide_packed',
        worldFlagNote: 'Saved Civic Square from another Judge Teal waterslide fine.',
        outcomeSpeakerName: 'Town Hall Petition Board',
        outcomeSpeakerColor: '#3B82F6',
        outcomeTitle: 'Civic Peace Preserved',
        outcomeText:
          'You neatly roll up the waterslide plans and slide them into the Town Hall drop-box out of Judge Teal\'s sight—triggering a grateful chime on the council intercom and an £8 civic tidy-up voucher.',
        characterOutcomes: {
          green:
            'Green rolls up the chart into the drop-box: "I\'m not bailing anyone out of Crown Court over a fountain." The intercom chimes and dispenses £8.',
          blue:
            'Blue carefully rolls up Version 4 into the return slot: "Fine, fine—I\'ll pitch a sensible community bench instead." The intercom rewards £8.',
          black:
            'Black folds the blueprint neatly behind the notice board and pockets the £8 tidy-up voucher. Crisis averted.',
          orange:
            'Orange sighs dramatically, stashes the scroll in the box for £8, then remembers he can just bounce on the back-garden trampoline instead.',
          red:
            'Red shrugs—"Boring town anyway"—shoves the roll into the return slot and pockets £8.',
          white:
            'White files the blueprint cleanly into the drop-box—mentally noting the plumbing layout—and collects £8.',
        },
      },
    ],
  },

  desert_duel_ambush: {
    id: 'desert_duel_ambush',
    areaId: 'sandy_desert',
    title: 'Desert Duel Ambush',
    locationTag: 'Outer Dunes · Near Red Outpost',
    alertText: 'Random Event Nearby · Desert Duel Ambush',
    promptText: 'Answer Desert Ambush',
    accentColor: '#EF4444',
    propVisual: 'desert_ambush',
    x: 1915,
    y: 0,
    interactRange: 122,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'red',
      fallbackNpcByPlayer: {
        red: 'white',
      },
    },
    sparConfig: {
      defaultOpponentId: 'red',
      fallbackOpponentId: 'white',
      arenaTheme: 'sandy_desert',
    },
    speakerName: 'Red',
    speakerRole: 'Power-Stealing Menace',
    speakerColor: '#EF4444',
    speakerOverrides: {
      red: {
        name: 'White',
        role: 'Crafty Mastermind',
        color: '#E2E8F0',
      },
    },
    defaultIntro:
      'A scorched challenge ring and a crimson banner are planted right across the desert trail—Red is fired up and looking for an immediate sparring match!',
    characterIntros: {
      green:
        'Red kicks up a cloud of golden sand beside the crimson banner: "Aha!! Green!! Walked right into my desert duel ring — no House Rules out here, buddy boy! Shut up and fight me!"',
      blue:
        'Red grins wildly beside the sizzling embers: "Well, well — Blue! Out in the dunes without backup! Let\'s see if that telekinesis holds up in a real spar!"',
      black:
        'Red points straight at Black from the scorched ring: "Shadow boy! Finally left your room — step on the sand and let\'s settle this!"',
      orange:
        'Red laughs beside the crimson flag: "Little Orange out in the desert?! Step in the ring and I\'ll go easy for the first three seconds!"',
      red:
        'White steps out beside the scorched ring with a cool smirk: "Setting up ambush banners in your own dunes, Red? Allow me to test whether your reflexes match your volume."',
      white:
        'Red cracks his knuckles by the crimson banner: "White! Tired of all the scheming — let\'s see how your mastermind plans handle a straight-up desert brawl!"',
    },
    choices: [
      {
        id: 'accept_desert_spar',
        label: 'Accept the Desert Duel (Quick Spar)',
        triggersSpar: true,
        rewardPounds: 15,
        worldFlag: 'enc_desert_ambush_sparred',
        worldFlagNote: 'Answered the Sandy Desert duel ring challenge.',
        outcomeSpeakerName: 'Red',
        outcomeSpeakerColor: '#EF4444',
        outcomeSpeakerOverrides: {
          red: { name: 'White', color: '#E2E8F0' },
        },
        outcomeTitle: 'Desert Showdown Launched',
        outcomeText: 'Heat rises over the dunes! Launching Quick Spar in the Sandy Desert arena.',
      },
      {
        id: 'brush_off_ambush',
        label: 'Brush off the taunt & keep moving',
        rewardPounds: 6,
        worldFlag: 'enc_desert_ambush_defused',
        worldFlagNote: 'Walked straight past the desert ambush banner unfazed.',
        outcomeSpeakerName: 'Red',
        outcomeSpeakerColor: '#EF4444',
        outcomeSpeakerOverrides: {
          red: { name: 'White', color: '#E2E8F0' },
        },
        outcomeTitle: 'Ambush Defused',
        outcomeText:
          'You kick sand over the challenge line and spot £6 in dropped loose coins by the banner peg as you keep walking.',
        characterOutcomes: {
          green:
            'Green doesn\'t even flinch: "Not today, Red. Turquoise\'s lab is right there and I\'m not fixing her doors again."',
          blue:
            'Blue calmly sidesteps the scorched ring: "Nice try, Red — not very kid-friendly!" Red groans in disbelief.',
          black:
            'Black glances at the crimson flag: "Womp womp. Cute arts-and-crafts banner." Red fumes as Black strolls right past.',
          orange:
            'Orange yells "Too slow!!" and zips past the ring before Red can even finish talking.',
          red:
            'Red scoffs at White\'s challenge: "Save it, ping-pong head — I pick when we spar!" White merely nods politely.',
          white:
            'White deadpans "What an idiot" and strolls past the crimson banner uninterrupted.',
        },
      },
    ],
  },

  loose_potion_containment: {
    id: 'loose_potion_containment',
    areaId: 'sandy_desert',
    title: 'Loose Potion Containment',
    locationTag: "West Dunes · Outside Turquoise's Lab",
    alertText: "Random Event Nearby · Loose Potion Outside Lab",
    promptText: 'Inspect Loose Potion',
    accentColor: '#00F08A',
    propVisual: 'loose_potion',
    x: 840,
    y: 0,
    interactRange: 118,
    lifetimeFrames: ENCOUNTER_CONSTANTS.defaultLifetimeFrames,
    speakerName: 'Turquoise (Intercom)',
    speakerRole: 'Lab Containment Alert',
    speakerColor: '#00F08A',
    defaultIntro:
      'An overturned lab crate sits in the sand with one of Turquoise\'s experimental vials wobbling and hissing neon vapour right beside the trail!',
    characterIntros: {
      green:
        'Turquoise\'s voice crackles from a portable lab speaker clipped to the crate: "Green!! Don\'t kick that vial—it\'s an unstable Gravity-Bounce prototype! Stabilise the stopper or stand back!"',
      blue:
        'Turquoise crackles over the crate speaker: "Blue! Thank goodness—you\'ve got steady hands! One of my vials bounced out during delivery and it\'s about to pop!"',
      black:
        'Turquoise\'s speaker buzzes urgently: "Black! Do NOT poke the wobbling vial with a stick—either seal the valve or clear the blast radius!"',
      orange:
        'Turquoise yells through the crate speaker: "ORANGE! DO NOT DRINK THAT! It\'s NOT lime soda—set it upright or step back!"',
      red:
        'Turquoise\'s voice spikes over the static: "Red!! Hands OFF my experimental containment crate! If that pops you\'ll be floating upside down until Tuesday!"',
      white:
        'Turquoise\'s speaker crackles: "White?! Don\'t even think about pocketing that prototype — it\'s pressurised and about to vent!"',
    },
    choices: [
      {
        id: 'stabilize_vial',
        label: 'Carefully seal the pressure stopper',
        rewardPounds: 11,
        worldFlag: 'enc_potion_stabilised',
        worldFlagNote: "Stabilised Turquoise's Gravity-Bounce flask outside her lab.",
        outcomeSpeakerName: 'Turquoise (Intercom)',
        outcomeSpeakerColor: '#00F08A',
        outcomeTitle: 'Prototype Stabilised!',
        outcomeText:
          'You twist the stopper shut with a sharp hiss—the neon vapour settles back inside the glass and Turquoise slides £11 in lab-assistant pay through the mail slot.',
        characterOutcomes: {
          green:
            'Green steadies the wobbling flask with one firm hand and clicks the valve shut. Turquoise sighs in relief: "Okay, maybe I DO trust you near my workbench."',
          blue:
            'Blue levitates the rattling vial cleanly into the foam slot and seals the cap. Turquoise cheers over the intercom: "Best lab assistant on the map!"',
          black:
            'Black casually flips the stopper shut with one finger without breaking eye contact with the speaker. Turquoise mutters: "Show-off... thanks though."',
          orange:
            'Orange catches the wobbling bottle mid-tip and jams the cork back in cleanly. Turquoise gasps: "Wait—you actually saved it?!"',
          red:
            'Red slams the stopper down hard—somehow sealing it perfectly on the first try. Turquoise blinks over the intercom: "...Well, that worked."',
          white:
            'White vents the side collar by two millimetres before sealing the cap cleanly. Turquoise grudgingly admits: "Clean technique, White."',
        },
      },
      {
        id: 'step_back_pop',
        label: 'Step back & let it pop safely',
        rewardPounds: 6,
        worldFlag: 'enc_potion_stabilised',
        worldFlagNote: "Cleared the blast radius for Turquoise's desert test vial.",
        outcomeSpeakerName: 'Turquoise (Intercom)',
        outcomeSpeakerColor: '#00F08A',
        outcomeTitle: 'Harmless Glitter-Vapour Pop!',
        outcomeText:
          'You take three smart steps back—POP! The vial bursts into harmless mint-green sparkles, and Turquoise pays £6 for the field safety telemetry.',
        characterOutcomes: {
          green:
            'Green backs away behind a dune just as the vial pops into harmless sparkles. "Definitely not explaining neon stains on my shoes."',
          blue:
            'Blue steps back behind a safe perimeter and notes the dispersion radius. Turquoise laughs: "Smart call—it was only a batch-zero test anyway!"',
          black:
            'Black walks ten paces away without turning around as the vial pops in cool slow-motion sparks behind him.',
          orange:
            'Orange ducks behind the crate as the mint-green glitter cloud bursts overhead: "WHOA!! Do that again, Turquoise!!"',
          red:
            'Red watches the tiny sparkle pop and scoffs: "That\'s it?! I was expecting a crater!"',
          white:
            'White observes the harmless aerosol burst from a calculated safe distance and makes a quiet note.',
        },
      },
    ],
  },

  ...PHASE3_RANDOM_ENCOUNTERS,
  ...PHASE3_RESTORED_ENCOUNTERS,
};

export const ALL_RANDOM_ENCOUNTER_IDS = Object.keys(
  RANDOM_ENCOUNTERS
) as RandomEncounterId[];

export function getRandomEncounterById(
  id: RandomEncounterId
): RandomEncounterDefinition {
  return RANDOM_ENCOUNTERS[id];
}

export function getEncountersForArea(areaId: AreaId): RandomEncounterDefinition[] {
  return ALL_RANDOM_ENCOUNTER_IDS.map((id) => RANDOM_ENCOUNTERS[id]).filter(
    (enc) => enc.areaId === areaId
  );
}

/** Deterministic LCG step returning [nextSeed, rollIn0To1) so unit tests are 100% reproducible. */
export function nextEncounterRandom(seed: number): { nextSeed: number; value: number } {
  const nextSeed = (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0;
  return {
    nextSeed,
    value: nextSeed / 0x100000000,
  };
}

export interface EncounterPresenceContext {
  activeAvatarId: FighterId;
  presentNpcIds: ReadonlySet<ColouriteNpcId>;
  characterContinuity?: Partial<
    Record<ColouriteNpcId, StoryCharacterContinuityRecord>
  >;
}

/**
 * Resolves which Colourite NPC anchors an encounter for the current active player
 * (handling player-identity swaps such as Desert Duel Ambush switching Red -> White).
 */
export function resolveEncounterActorNpcId(
  def: RandomEncounterDefinition,
  activeAvatarId: FighterId
): ColouriteNpcId | null {
  const req = def.physicalPresence;
  if (!req) return null;
  return req.fallbackNpcByPlayer?.[activeAvatarId] ?? req.npcId;
}

/**
 * Enforces physical NPC presence and strict anti-duplication before spawning an encounter:
 * - 'area_resident': resolved NPC must be physically present in state.npcs right now and cannot be the active player.
 * - 'visiting_actor': resolved NPC cannot be the active player, cannot already be in state.npcs in this area,
 *                     and cannot be departed, in transit, or story-pinned in another area.
 */
export function checkEncounterPhysicalPresence(
  def: RandomEncounterDefinition,
  context?: EncounterPresenceContext
): { eligible: boolean; resolvedActorNpcId: ColouriteNpcId | null } {
  const req = def.physicalPresence;
  if (!req) {
    return { eligible: true, resolvedActorNpcId: null };
  }
  if (!context) {
    return { eligible: true, resolvedActorNpcId: req.npcId };
  }

  const actorId = resolveEncounterActorNpcId(def, context.activeAvatarId);
  if (!actorId) {
    return { eligible: false, resolvedActorNpcId: null };
  }

  // Never allow the active playable avatar to talk to a clone of themselves
  if (actorId === context.activeAvatarId) {
    return { eligible: false, resolvedActorNpcId: null };
  }

  if (req.mode === 'area_resident') {
    const isPresent = context.presentNpcIds.has(actorId);
    return {
      eligible: isPresent,
      resolvedActorNpcId: isPresent ? actorId : null,
    };
  }

  // Visiting actor: must not duplicate an NPC already standing in this area,
  // and must not be departed/in-transit/pinned in another area via continuity.
  if (context.presentNpcIds.has(actorId)) {
    return { eligible: false, resolvedActorNpcId: null };
  }
  const cont = context.characterContinuity?.[actorId];
  if (cont) {
    if (cont.mode === 'departed' || cont.mode === 'in_transit') {
      return { eligible: false, resolvedActorNpcId: null };
    }
    if (
      cont.areaId !== def.areaId &&
      (cont.storyPinned ||
        cont.mode === 'following' ||
        cont.mode === 'leaving_area' ||
        cont.mode === 'traveling_to_point' ||
        cont.mode === 'arriving')
    ) {
      return { eligible: false, resolvedActorNpcId: null };
    }
  }

  return { eligible: true, resolvedActorNpcId: actorId };
}

export function getActiveEncounterStage(
  def: RandomEncounterDefinition,
  currentStageId: string | null
): EncounterStageDefinition | null {
  if (!currentStageId || !def.stages) return null;
  return def.stages[currentStageId] ?? null;
}

export function getEncounterTotalStages(def: RandomEncounterDefinition): number {
  return def.stages && Object.keys(def.stages).length > 0 ? 2 : 1;
}

export function resolveEncounterIntro(
  def: RandomEncounterDefinition,
  activeAvatarId: FighterId
): string {
  return def.characterIntros[activeAvatarId] ?? def.defaultIntro;
}

export function resolveEncounterStagePrompt(
  def: RandomEncounterDefinition,
  currentStageId: string | null,
  activeAvatarId: FighterId
): string {
  const stage = getActiveEncounterStage(def, currentStageId);
  if (!stage) {
    return resolveEncounterIntro(def, activeAvatarId);
  }
  return stage.characterPrompts?.[activeAvatarId] ?? stage.defaultPrompt;
}

export function getVisibleEncounterChoices(
  def: RandomEncounterDefinition,
  currentStageId: string | null,
  activeAvatarId: FighterId
): EncounterChoice[] {
  const stage = getActiveEncounterStage(def, currentStageId);
  const rawChoices = stage ? stage.choices : def.choices;
  const hasBluff = getCharacterExplorationPerk(activeAvatarId).hasBrazenBluff;
  return rawChoices.filter((c) => !c.requiresBrazenBluff || hasBluff);
}

export function findEncounterChoiceById(
  def: RandomEncounterDefinition,
  currentStageId: string | null,
  choiceId: string,
  activeAvatarId: FighterId
): EncounterChoice | null {
  const visible = getVisibleEncounterChoices(def, currentStageId, activeAvatarId);
  return visible.find((c) => c.id === choiceId) ?? null;
}

export function resolveEncounterChoiceOutcome(
  def: RandomEncounterDefinition,
  choiceId: string,
  activeAvatarId: FighterId,
  currentStageId: string | null = null,
  rewardMeta?: {
    poundsAwarded?: number;
    alreadyRewarded?: boolean;
    usedBrazenBluff?: boolean;
  }
): EncounterResolvedOutcome | null {
  const choice = findEncounterChoiceById(def, currentStageId, choiceId, activeAvatarId);
  if (!choice) return null;
  const text = choice.characterOutcomes?.[activeAvatarId] ?? choice.outcomeText;
  const speakerOverride = choice.outcomeSpeakerOverrides?.[activeAvatarId];
  return {
    choiceId: choice.id,
    title: choice.outcomeTitle,
    speakerName: speakerOverride?.name ?? choice.outcomeSpeakerName,
    speakerColor: speakerOverride?.color ?? choice.outcomeSpeakerColor,
    text,
    poundsAwarded: rewardMeta?.poundsAwarded,
    alreadyRewarded: rewardMeta?.alreadyRewarded,
    worldFlagNote: choice.worldFlagNote,
    usedBrazenBluff: Boolean(
      choice.requiresBrazenBluff || rewardMeta?.usedBrazenBluff
    ),
  };
}

export function resolveEncounterSparConfig(
  def: RandomEncounterDefinition,
  activeAvatarId: FighterId
): { opponentId: FighterId; arenaTheme: ArenaTheme } | null {
  if (!def.sparConfig) return null;
  const opponentId =
    def.sparConfig.defaultOpponentId === activeAvatarId
      ? def.sparConfig.fallbackOpponentId
      : def.sparConfig.defaultOpponentId;
  return {
    opponentId,
    arenaTheme: def.sparConfig.arenaTheme,
  };
}

export function createActiveWorldEncounter(
  def: RandomEncounterDefinition,
  frameCount: number,
  resolvedActorNpcId: ColouriteNpcId | null = def.physicalPresence?.npcId ?? null
): ActiveWorldEncounter {
  return {
    id: def.id,
    areaId: def.areaId,
    x: def.x,
    y: def.y,
    spawnedFrame: frameCount,
    remainingFrames: def.lifetimeFrames,
    maxFrames: def.lifetimeFrames,
    alertFrames: ENCOUNTER_CONSTANTS.alertDurationFrames,
    engaged: false,
    resolved: false,
    currentStageId: null,
    stageIndex: 0,
    resolvedActorNpcId,
    resolvedOutcome: null,
  };
}

export function pickEncounterForArea(
  areaId: AreaId,
  seed: number,
  lastEncounterId: RandomEncounterId | null,
  completedIds: RandomEncounterId[],
  forceSpawn = false,
  presenceContext?: EncounterPresenceContext
): {
  nextSeed: number;
  encounter: RandomEncounterDefinition | null;
  resolvedActorNpcId: ColouriteNpcId | null;
} {
  if (!ENCOUNTER_ELIGIBLE_AREAS.has(areaId)) {
    return { nextSeed: seed, encounter: null, resolvedActorNpcId: null };
  }
  const areaCandidates = getEncountersForArea(areaId);
  const eligibleCandidates: Array<{
    def: RandomEncounterDefinition;
    resolvedActorNpcId: ColouriteNpcId | null;
  }> = [];

  for (const def of areaCandidates) {
    const check = checkEncounterPhysicalPresence(def, presenceContext);
    if (check.eligible) {
      eligibleCandidates.push({ def, resolvedActorNpcId: check.resolvedActorNpcId });
    }
  }

  if (eligibleCandidates.length === 0) {
    return { nextSeed: seed, encounter: null, resolvedActorNpcId: null };
  }

  let curSeed = seed;
  if (!forceSpawn) {
    const triggerRoll = nextEncounterRandom(curSeed);
    curSeed = triggerRoll.nextSeed;
    if (triggerRoll.value > ENCOUNTER_CONSTANTS.triggerChance) {
      return { nextSeed: curSeed, encounter: null, resolvedActorNpcId: null };
    }
  }

  // Prefer encounters not yet completed and not immediate repeats so players progress steadily toward all 15 Street Stories
  const uncompleted = eligibleCandidates.filter(
    (c) => !completedIds.includes(c.def.id) && c.def.id !== lastEncounterId
  );
  const notImmediateRepeat = eligibleCandidates.filter(
    (c) => c.def.id !== lastEncounterId
  );
  const pool =
    uncompleted.length > 0
      ? uncompleted
      : notImmediateRepeat.length > 0
        ? notImmediateRepeat
        : eligibleCandidates;

  const pickRoll = nextEncounterRandom(curSeed);
  curSeed = pickRoll.nextSeed;
  const idx = Math.min(pool.length - 1, Math.floor(pickRoll.value * pool.length));
  const chosen = pool[idx] ?? null;
  return {
    nextSeed: curSeed,
    encounter: chosen?.def ?? null,
    resolvedActorNpcId: chosen?.resolvedActorNpcId ?? null,
  };
}

export function buildEncounterHudModal(
  enc: ActiveWorldEncounter,
  activeAvatarId: FighterId
): EncounterHudModal {
  const def = getRandomEncounterById(enc.id);
  const stage = getActiveEncounterStage(def, enc.currentStageId);
  const spar = resolveEncounterSparConfig(def, activeAvatarId);
  const speakerOverride =
    stage?.speakerOverrides?.[activeAvatarId] ??
    def.speakerOverrides?.[activeAvatarId];
  const visibleChoices = getVisibleEncounterChoices(
    def,
    enc.currentStageId,
    activeAvatarId
  );
  const totalStages = getEncounterTotalStages(def);
  const stageNumber = Math.min(totalStages, enc.stageIndex + 1);

  return {
    id: def.id,
    title: def.title,
    locationTag: def.locationTag,
    accentColor: def.accentColor,
    speakerName:
      speakerOverride?.name ?? stage?.speakerName ?? def.speakerName,
    speakerRole:
      speakerOverride?.role ?? stage?.speakerRole ?? def.speakerRole,
    speakerColor:
      speakerOverride?.color ?? stage?.speakerColor ?? def.speakerColor,
    introText: resolveEncounterStagePrompt(def, enc.currentStageId, activeAvatarId),
    stageNumber,
    totalStages,
    choices: visibleChoices.map((c) => ({
      id: c.id,
      label: c.label,
      triggersSpar: Boolean(c.triggersSpar),
      isBrazenBluff: Boolean(c.requiresBrazenBluff),
    })),
    sparOpponentId: spar?.opponentId ?? null,
    sparArenaTheme: spar?.arenaTheme ?? null,
    resolvedOutcome: enc.resolvedOutcome,
  };
}
