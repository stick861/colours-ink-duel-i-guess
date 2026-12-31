import { RandomEncounterDefinition } from './types';

export type Phase3RestoredEncounterId =
  | 'police_doughnut_break'
  | 'hospital_lost_and_found'
  | 'forest_signpost_scramble'
  | 'forest_echoing_clearing'
  | 'forest_windswept_survey_note';

const DEFAULT_ENCOUNTER_LIFETIME = 2700;

/**
 * Update 2D.2 Phase 3 — Five restored originally approved Downtown & Forest Random Encounters,
 * bringing the complete encounter catalogue to 20 (9 legacy + 6 existing Phase 3 + 5 restored).
 * Strictly zero Villain characters, exact flat-ground coordinates (>=140px clear),
 * 2-stage conversational progression, £7–£15 first-clear rewards, and physical-presence /
 * explicit remote-notice distinction.
 */
export const PHASE3_RESTORED_ENCOUNTERS: Record<
  Phase3RestoredEncounterId,
  RandomEncounterDefinition
> = {
  police_doughnut_break: {
    id: 'police_doughnut_break',
    areaId: 'downtown_police_station',
    title: 'Police Station Doughnut Break',
    locationTag: 'Main Desk · Police Station',
    alertText: 'Random Event Nearby · Doughnut Break at Police Station',
    promptText: 'Join Doughnut Break',
    accentColor: '#94A3B8',
    propVisual: 'police_doughnut_box',
    x: 685,
    y: 0,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'visiting_actor',
      npcId: 'silver',
      offsetX: 56,
      mood: 'happy',
    },
    speakerName: 'Silver',
    speakerRole: 'Off-Duty Police Officer',
    speakerColor: '#94A3B8',
    defaultIntro:
      'An open pink bakery box of iced doughnuts sits between the reception desk and the case board while Silver happily munches through his scheduled police break.',
    characterIntros: {
      green:
        'Silver waves a glazed doughnut at Green with a huge grin: "Green! Pull up a chair—we\'re officially on doughnut break! Remember how long it took you to sit still for one of these?"',
      blue:
        'Silver grins beside a pink bakery box: "Blue! Grab a sprinkle ring before the shift sergeant gets back—turns out being too young for lifeguard training still pays well in doughnuts!"',
      black:
        'Silver freezes mid-bite as Black strolls past the case board: "Whoa—relax, Black, no £300 fines today! Just a totally peaceful station doughnut break. Want the jam one?"',
      orange:
        'Silver slides the pink bakery box slightly higher as Orange spots the icing: "Easy there, Orange! Official station rations—unless you want to help me sort the coffee order first!"',
      red:
        'Silver blinks nervously over his coffee cup as Red eyes the doughnut box: "Uh—Red! Keep the hands cool near the icing, yeah? I only just got this batch from the high street!"',
      white:
        'Silver tips his takeaway cup toward White: "Afternoon, White! Quiet shift for once—everybody\'s just waiting for the kettle and arguing over who took the last chocolate one."',
    },
    choices: [
      {
        id: 'sit_through_break',
        label: 'Test your patience & join the doughnut break',
        nextStageId: 'silver_patience_chat',
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Patience Training',
        outcomeText: '',
      },
      {
        id: 'ask_about_lifeguard',
        label: 'Ask Silver how he ended up at the station',
        nextStageId: 'silver_career_story',
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Career Detour',
        outcomeText: '',
      },
      {
        id: 'brazen_evidence_doughnuts',
        label: 'Declare the doughnut box "Contraband Evidence" & tax it',
        requiresBrazenBluff: true,
        nextStageId: 'silver_bluff_scramble',
        outcomeSpeakerName: 'Silver',
        outcomeSpeakerColor: '#94A3B8',
        outcomeTitle: 'Emergency Doughnut Audit',
        outcomeText: '',
      },
    ],
    stages: {
      silver_patience_chat: {
        id: 'silver_patience_chat',
        defaultPrompt:
          'Silver checks the station wall clock cheerfully: "See, the whole trick to police work is being patient between calls. Ten quiet minutes, two doughnuts, zero chaos—how are you holding up?"',
        characterPrompts: {
          green:
            'Silver chuckles as Green taps his foot: "Still hate waiting around, eh Green? Honestly, you lasted way longer on the force than anyone expected—even after your form hit the fireplace!"',
          blue:
            'Silver nods approvingly at Blue\'s tidy posture: "Now THAT is proper shift discipline, Blue. Reckon we should log the bakery receipt before the sergeant asks?"',
          black:
            'Silver smirks at Black\'s deadpan stare: "Come on, even you have to admit sitting here eating free doughnuts beats paying Rainbow Mart fine money."',
          orange:
            'Silver laughs as Orange bounces on his heels: "Five whole seconds without running! New station record, Orange—go on, pick your doughnut."',
          red:
            'Silver eyes Red carefully: "Look, nobody\'s arresting anyone today—just take a glazed one and don\'t melt the reception bell."',
          white:
            'Silver leans back with his mug: "Honestly, White, half the town thinks police work is car chases, when ninety percent of it is waiting for the kettle to boil."',
        },
        choices: [
          {
            id: 'tidy_break_table',
            label: 'Clear the empty cups & collect the station coffee kitty change',
            rewardPounds: 9,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Shared a quiet Episode 6 doughnut break with Silver.',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'Textbook Shift Break',
            outcomeText:
              'You stack the empty cups neatly before the dispatch radio crackles. Silver grins and passes you £9 from the station tea-and-doughnut kitty.',
            characterOutcomes: {
              green:
                'Green wipes down the counter and pockets the £9: "Still not re-applying for the badge, Silver—one career in uniform was plenty."',
              blue:
                'Blue stacks every napkin by colour and accepts the £9 politely: "Always happy to help keep civic stations organised!"',
              black:
                'Black pockets the £9 and bites into a jam doughnut: "Still owe me about two hundred and ninety-one quid in Wotsits reparations, though."',
              orange:
                'Orange zooms the empty cups to the bin in two seconds flat and grabs his £9 plus a sprinkle ring.',
              red:
                'Red shoves the cups into a stack and snatches the £9: "Easiest nine quid in Downtown."',
              white:
                'White sets the cups in a crisp row and accepts the £9: "Patience does occasionally pay a dividend."',
            },
          },
          {
            id: 'split_last_chocolate',
            label: 'Share the last chocolate doughnut & swap station stories',
            rewardPounds: 11,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Swapped shift stories with Silver over the last chocolate doughnut.',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'Good Company on Duty',
            outcomeText:
              'You split the last chocolate ring and trade dry jokes about paperwork and online applications. Silver insists on giving you £11 for covering his next bakery run.',
            characterOutcomes: {
              green:
                'Green laughs over his half: "Just don\'t mention those glasses again—Black still won\'t let the Joker joke die." Silver slides £11 across.',
              blue:
                'Blue listens attentively to Silver\'s shift tips and leaves £11 richer with a neat thank-you note.',
              black:
                'Black deadpans that the doughnut is better than Green\'s cooking. Silver cracks up and passes over £11.',
              orange:
                'Orange inhales his half in one bite and pockets £11 for "emergency arcade snacks."',
              red:
                'Red scoffs at the small talk but takes both the chocolate half and the £11.',
              white:
                'White notes how much useful town news passes through a station break room, pocketing £11 smoothly.',
            },
          },
        ],
      },

      silver_career_story: {
        id: 'silver_career_story',
        defaultPrompt:
          'Silver laughs and adjusts his collar: "Well, I wanted to be a lifeguard first, right? Turned out I was too young! So I applied here instead—between this and the waffle stand, I never sit still!"',
        characterPrompts: {
          green:
            'Silver grins at Green: "Honestly, working two jobs isn\'t even the wild part—it\'s keeping track of which uniform is in the wash! You ever miss your old licence?"',
          blue:
            'Silver beams at Blue: "Too young for the pool whistle, old enough for a police badge—don\'t ask me how town regulations work, Blue!"',
          black:
            'Silver shrugs cheerfully as Black raises an eyebrow: "Hey, waffle margins don\'t pay for themselves, Black! A workaholic\'s got to diversify."',
          orange:
            'Silver chuckles as Orange asks if he gets a siren: "No siren privileges for you, Orange—you\'d press the button all the way down Oak Lane!"',
          red:
            'Silver holds up both hands defensively: "Look, I\'m off-duty right now, Red—just clocking hours between the waffle cart and desk paperwork!"',
          white:
            'Silver grins wryly: "Lifeguard rejected my age, police accepted my enthusiasm. Call it a lateral career move, White."',
        },
        choices: [
          {
            id: 'cover_coffee_run',
            label: 'Restock the break tray so Silver can catch his breath',
            rewardPounds: 10,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Helped workaholic Officer Silver restock the station break tray.',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'Workaholic Approved',
            outcomeText:
              'You line up fresh mugs and tidy the doughnut boxes so Silver actually gets five minutes to sit down. He presses £10 into your hand with genuine relief.',
            characterOutcomes: {
              green:
                'Green sets the tray down cleanly: "Take five, Silver—you\'ll burn out before the waffle rush." Silver laughs and pays £10.',
              blue:
                'Blue arranges the sugar sachets in ascending order and happily accepts Silver\'s £10 thank-you.',
              black:
                'Black slides the kettle over and pockets £10: "Being too young to lifeguard and becoming a cop instead is peak town logic."',
              orange:
                'Orange delivers the napkins at sprint speed without knocking a single mug over, earning £10.',
              red:
                'Red dumps the stack of cups on the counter—none broken—and pockets Silver\'s £10.',
              white:
                'White observes that overworking the only joyful officer in town is inefficient, accepting £10 neatly.',
            },
          },
          {
            id: 'joke_about_lifeguard',
            label: 'Tease him about the lifeguard age rule & claim a bet',
            rewardPounds: 8,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Shared a laugh over Silver\'s rejected lifeguard career.',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'No Whistle, Still Smiles',
            outcomeText:
              'Silver groans good-naturedly at the lifeguard joke, admits he lost that wager fair and square, and hands over £8 from his tip pouch.',
            characterOutcomes: {
              green:
                'Green grins: "At least nobody asks a police officer to fish Orange out of the shallow end." Silver laughs and pays £8.',
              blue:
                'Blue promises to vouch for Silver\'s lifeguard application next summer while pocketing £8.',
              black:
                'Black pockets £8 without a flicker of emotion: "Still funnier than £54.99 waffles."',
              orange:
                'Orange promises to build Silver a backyard paddling pool with his £8 winnings.',
              red:
                'Red laughs loudly at the lifeguard story and flips Silver\'s £8 into his pocket.',
              white:
                'White files the anecdote away for future leverage and accepts £8 gracefully.',
            },
          },
        ],
      },

      silver_bluff_scramble: {
        id: 'silver_bluff_scramble',
        defaultPrompt:
          'Silver blinks twice as Red slams a hand on the reception desk: "W-wait, Internal Bakery Affairs?! Nobody told me sprinkle doughnuts needed a Station Sugar Clearance Form!!"',
        characterPrompts: {
          red:
            'Silver reaches nervously for his waffle-stand coin pouch: "Hold on, Red—I mean Inspector Red! Don\'t log a citation on my record, I\'ll pay the station clearance fee right now!"',
        },
        choices: [
          {
            id: 'collect_doughnut_tax',
            label: 'Pocket the £13 "clearance fee" & grab a glazed ring',
            rewardPounds: 13,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Red bluffed Officer Silver out of a £13 "doughnut clearance fee".',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'Brazen Bakery Inspection!',
            outcomeText:
              'Silver hastily hands over £13 and two glazed doughnuts just to keep his spotless attendance record intact—realising three seconds too late that Red has no badge whatsoever.',
            characterOutcomes: {
              red:
                'Red pockets the £13 and takes a huge bite of a glazed ring: "Pleasure inspecting your break room, Officer Silver!"',
            },
          },
          {
            id: 'let_silver_keep_box',
            label: 'Laugh it off & settle for £9 in waffle change',
            rewardPounds: 9,
            worldFlag: 'enc_police_doughnut_break',
            worldFlagNote: 'Red cracked up mid-bluff and settled for £9 from Silver.',
            outcomeSpeakerName: 'Silver',
            outcomeSpeakerColor: '#94A3B8',
            outcomeTitle: 'Almost Had Him',
            outcomeText:
              'Red bursts out laughing before Silver can write out a receipt. Silver sighs in huge relief and still flicks £9 over for the sheer nerve.',
            characterOutcomes: {
              red:
                'Red smirks and takes the £9: "Relax, shiny—keep your doughnuts. I\'ve got bigger trouble to find."',
            },
          },
        ],
      },
    },
  },

  hospital_lost_and_found: {
    id: 'hospital_lost_and_found',
    areaId: 'downtown_hospital_reception',
    title: 'Hospital Lost-and-Found',
    locationTag: 'Main Lobby · Hospital Reception',
    alertText: 'Random Event Nearby · Hospital Reception Lost-and-Found',
    promptText: 'Check Lost-and-Found',
    accentColor: '#0D9488',
    propVisual: 'hospital_lost_found_box',
    x: 430,
    y: 0,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    speakerName: 'Hospital Reception Intercom',
    speakerRole: 'Lost-and-Found Desk Notice',
    speakerColor: '#0D9488',
    defaultIntro:
      'A neat teal lost-and-found tray sits on a lobby side-stand beneath a flashing desk intercom: a crumpled scarf, a battered comic, and an unclaimed receipt tag are waiting to be logged.',
    characterIntros: {
      green:
        'The reception desk intercom crackles softly beside the lost-and-found tray: "Excuse me—if you\'re waiting in reception, could you check whether that green-striped scarf belongs to your household?"',
      blue:
        'A polite voice chimes through the hospital reception intercom: "Hello there! We\'ve got an overflowing lost-and-found tray by the waiting seats—could you help verify two unclaimed tags?"',
      black:
        'The lobby intercom buzzes over the lost-and-found stand: "Reception notice: whoever left a black hoodie tag and three arcade tokens in waiting bay two, please confirm on the logbook."',
      orange:
        'The hospital intercom chimes gently as Orange peeks into the tray: "Please don\'t juggle the spare spectacles in the lost-and-found box! If you recognise the comic book, press the desk button."',
      red:
        'The reception intercom crackles cautiously as Red taps the brass desk bell: "Attention lobby—please refrain from ringing the bell twelve times. The lost-and-found log is right beside the tray."',
      white:
        'A crisp message sounds over the reception intercom: "Lost-and-found reconciliation notice: two visitor items have mismatched locker slips. Assistance sorting the tags is appreciated."',
    },
    choices: [
      {
        id: 'sort_mismatched_tags',
        label: 'Match the stray items to the reception logbook',
        nextStageId: 'hospital_log_check',
        outcomeSpeakerName: 'Hospital Reception Intercom',
        outcomeSpeakerColor: '#0D9488',
        outcomeTitle: 'Checking Visitor Slips',
        outcomeText: '',
      },
      {
        id: 'ring_intercom_claim',
        label: 'Press the intercom & check the unmarked envelope',
        nextStageId: 'hospital_envelope_check',
        outcomeSpeakerName: 'Hospital Reception Intercom',
        outcomeSpeakerColor: '#0D9488',
        outcomeTitle: 'Intercom Verification',
        outcomeText: '',
      },
    ],
    stages: {
      hospital_log_check: {
        id: 'hospital_log_check',
        defaultPrompt:
          'The reception intercom chimes again: "Lovely—slip #14 lists a woolly scarf and a pair of backup glasses, while slip #19 lists a folded comic with \'PROPERTY OF OAK LANE\' scribbled in crayon."',
        characterPrompts: {
          green:
            'The intercom adds dryly: "Wait—the crayon note also says \'DO NOT TELL GREEN\'. Does that narrow down the owner at all?"',
          blue:
            'The intercom sounds relieved: "Brilliant, you spotted the swapped numbers straight away! Should we seal slip #19 for collection or leave a note at the desk?"',
          black:
            'The intercom crackles: "There\'s also a receipt for a single packet of crisps tucked inside the glasses case. Any idea whose that is?"',
          orange:
            'The intercom pauses amusedly: "Hang on—that crayon handwriting matches the visitor sign-in line that just says \'FASTEST GUY\'!"',
          red:
            'The intercom buzzes calmly: "Thank you for not bending the clipboard. Just confirm whether slip #14 goes in the front cubby."',
          white:
            'The intercom replies crisply: "Two swapped receipts sorted in ten seconds—our filing clerk will be thrilled."',
        },
        choices: [
          {
            id: 'file_tags_cleanly',
            label: 'Re-tag every item neatly & log the return drawer',
            rewardPounds: 10,
            worldFlag: 'enc_hospital_lost_and_found',
            worldFlagNote: 'Sorted the Hospital Reception lost-and-found logbook.',
            outcomeSpeakerName: 'Hospital Reception Intercom',
            outcomeSpeakerColor: '#0D9488',
            outcomeTitle: 'Lost-and-Found Reconciled',
            outcomeText:
              'Every slip matches its cubby cleanly. The reception intercom thanks you warmly and releases a £10 community volunteer voucher from the desk slot.',
            characterOutcomes: {
              green:
                'Green tucks Orange\'s crayon-labelled comic safely into the pick-up bin and pockets the £10 voucher: "Saves me another bus trip later."',
              blue:
                'Blue aligns every tag corner to corner and smiles as the £10 volunteer note slides neatly out of the counter tray.',
              black:
                'Black drops the receipts into the right slots and pockets £10 without looking up: "Ten quid for basic literacy. Fair deal."',
              orange:
                'Orange quickly hides his crayon signature behind the clip and grins wide at the £10 volunteer reward.',
              red:
                'Red jams the tags into the cubbies—surprisingly in the right order—and snatches the £10 voucher.',
              white:
                'White logs both corrections with immaculate handwriting and pockets the £10 smoothly.',
            },
          },
          {
            id: 'leave_oak_lane_note',
            label: 'Pin a clear Oak Lane pick-up note on the tray',
            rewardPounds: 8,
            worldFlag: 'enc_hospital_lost_and_found',
            worldFlagNote: 'Left a clear household pick-up note at Hospital Reception.',
            outcomeSpeakerName: 'Hospital Reception Intercom',
            outcomeSpeakerColor: '#0D9488',
            outcomeTitle: 'Helpful Lobby Note',
            outcomeText:
              'You leave a bold pick-up reminder clipped to the tray so the owners can grab their things straight away. The intercom chimes a cheerful thank-you and dispenses £8.',
            characterOutcomes: {
              green:
                'Green writes "ASK GREEN BEFORE LOSING ANYTHING ELSE" in tidy capitals and collects the £8.',
              blue:
                'Blue adds a neat return-hours checklist beneath the note and accepts the £8 gratefully.',
              black:
                'Black writes "TRY KEEPING TRACK OF YOUR STUFF" on the slip and still gets £8 for his trouble.',
              orange:
                'Orange draws a little smiley face on the note and happily bounces away with £8.',
              red:
                'Red scrawls "CLAIM IT OR LOSE IT" and collects £8 from the reception tray.',
              white:
                'White leaves a concise cross-referenced index card and pockets £8 cleanly.',
            },
          },
        ],
      },

      hospital_envelope_check: {
        id: 'hospital_envelope_check',
        defaultPrompt:
          'The reception intercom clicks on: "Oh! That yellow envelope was handed in by an ambulance crew—it holds a lost bus pass and a £2 coin taped to a thank-you card. Want to confirm the shelf number?"',
        characterPrompts: {
          green:
            'The intercom chimes: "It\'s got a Route 16 punch mark on it, Green—definitely someone from up near Oak Lane!"',
          blue:
            'The intercom responds brightly: "Good eye, Blue! Logging that bus pass properly will save someone a very long walk home."',
          black:
            'The intercom notes calmly: "At least whoever lost it didn\'t leave their house keys in the waiting room too."',
          orange:
            'The intercom chuckles: "Yes, Orange, the taped £2 coin belongs with the bus pass—hands off until we log it!"',
          red:
            'The intercom stays strictly professional: "Please place the yellow envelope in Drawer B—there\'s a proper finder\'s voucher waiting if you do."',
          white:
            'The intercom confirms: "Drawer B is our priority transit shelf—thank you for checking the card."',
        },
        choices: [
          {
            id: 'secure_bus_pass',
            label: 'Seal the bus pass in Priority Drawer B',
            rewardPounds: 12,
            worldFlag: 'enc_hospital_lost_and_found',
            worldFlagNote: 'Logged a lost Route 16 bus pass into Hospital Priority Drawer B.',
            outcomeSpeakerName: 'Hospital Reception Intercom',
            outcomeSpeakerColor: '#0D9488',
            outcomeTitle: 'Priority Pass Secured',
            outcomeText:
              'Drawer B clicks shut with the Route 16 pass safely logged. The intercom chimes with appreciation and slides out a £12 civic finder\'s voucher.',
            characterOutcomes: {
              green:
                'Green slots the envelope into Drawer B and pockets £12: "Route 16 is unreliable enough without losing your pass too."',
              blue:
                'Blue double-checks the drawer latch and beams at the £12 finder\'s reward.',
              black:
                'Black seals Drawer B and pockets £12: "Doing civic duty beats paying fines any day."',
              orange:
                'Orange salutes the intercom and zips off with £12 in hand.',
              red:
                'Red shoves the envelope into Drawer B and grins at the £12 payout: "Twelve quid for opening one drawer—not bad."',
              white:
                'White confirms the timestamp on the log sheet and smoothly pockets £12.',
            },
          },
          {
            id: 'post_notice_board',
            label: 'Pin a "Found Route 16 Pass" slip to the reception stand',
            rewardPounds: 7,
            worldFlag: 'enc_hospital_lost_and_found',
            worldFlagNote: 'Posted a Found Route 16 Pass alert at Hospital Reception.',
            outcomeSpeakerName: 'Hospital Reception Intercom',
            outcomeSpeakerColor: '#0D9488',
            outcomeTitle: 'Notice Posted',
            outcomeText:
              'You clip a bright reminder onto the reception stand so the owner spots it the second they walk back in. The desk slot rewards your help with £7.',
            characterOutcomes: {
              green:
                'Green pins the slip straight at eye level and pockets the £7.',
              blue:
                'Blue underlines "ROUTE 16 PASS" twice for readability and accepts £7.',
              black:
                'Black clips the note neatly and strolls off £7 richer.',
              orange:
                'Orange adds two arrows pointing at the slip and pockets £7.',
              red:
                'Red slaps the notice onto the stand and grabs the £7 voucher.',
              white:
                'White aligns the slip with the desk margin and pockets £7.',
            },
          },
        ],
      },
    },
  },

  forest_signpost_scramble: {
    id: 'forest_signpost_scramble',
    areaId: 'forest_deep_woods',
    title: 'Forest Signpost Scramble',
    locationTag: 'West Hollow · Deep Woods',
    alertText: 'Random Event Nearby · Scrambled Signpost in Deep Woods',
    promptText: 'Inspect Signpost',
    accentColor: '#D97706',
    propVisual: 'forest_scrambled_signpost',
    x: 1620,
    y: 40,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    speakerName: 'Woodland Trail Notice',
    speakerRole: 'Scrambled Junction Signpost',
    speakerColor: '#D97706',
    defaultIntro:
      'A weathered timber junction post in the middle of Deep Woods has had all four painted trail arrows spun wildly out of alignment—pointing "Pine Ridge" straight into a mud puddle and "Oak Lane" up a tree.',
    characterIntros: {
      green:
        'Green squints at the spun wooden junction post: every trail arrow is twisted backwards, and a laminated forestry note pinned below asks walkers to reset the loose wing-nuts.',
      blue:
        'Blue spots a crooked Deep Woods signpost with its painted arrows pointing in opposite directions—a forestry marker tag beneath warns that wind gusts shook the wooden blades loose.',
      black:
        'Black stops beside a completely scrambled woodland signpost pointing "Mossy Creek" straight back into the brambles, with a weathered trail-warden slip tacked to the post.',
      orange:
        'Orange giggles at the spinning wooden arrows on the Deep Woods junction post: according to the top blade, "Birch Glade" is apparently underground.',
      red:
        'Red kicks a mossy root beside the lopsided Deep Woods signpost—all four arrows are spun sideways, and a forestry maintenance tag dangles from a loose nail.',
      white:
        'White inspects the scrambled Deep Woods trail marker: the rusted wing-nuts slipped in the wind, leaving every directional blade pointing down the wrong footpath.',
    },
    choices: [
      {
        id: 'read_compass_plaque',
        label: 'Check the mossy compass plaque at the base of the post',
        nextStageId: 'signpost_compass_check',
        outcomeSpeakerName: 'Woodland Trail Notice',
        outcomeSpeakerColor: '#D97706',
        outcomeTitle: 'Checking Bearings',
        outcomeText: '',
      },
      {
        id: 'follow_trail_ribbon',
        label: 'Trace the faded trail ribbons back toward Pine Ridge',
        nextStageId: 'signpost_ribbon_check',
        outcomeSpeakerName: 'Woodland Trail Notice',
        outcomeSpeakerColor: '#D97706',
        outcomeTitle: 'Checking Trail Ribbons',
        outcomeText: '',
      },
    ],
    stages: {
      signpost_compass_check: {
        id: 'signpost_compass_check',
        defaultPrompt:
          'Brushing moss off the brass base plaque reveals the real layout: Whispering Trailhead and Mossy Creek lie west, while Pine Ridge and Sunlit Birch Glade lie east. One rusty wing-nut is stuck halfway.',
        characterPrompts: {
          green:
            'The brass plaque is crystal clear once Green rubs the moss away—the top bolt just needs a firm twist to lock "Pine Ridge" east again.',
          blue:
            'Blue matches the brass bearings to the painted blades immediately; a quick steady turn will lock every arrow back into place.',
          black:
            'Black reads the bearings in two seconds flat—fixing the post is easy, though leaving a dry comment on the forestry slip is tempting too.',
          orange:
            'Orange cheers as the compass arrows line up with the sunbeams—now he just needs to tighten the wobbly wooden blades!',
          red:
            'Red spots the jammed wing-nut immediately; one hard wrench will either line the post up cleanly or rattle loose a hidden trail coin pouch.',
          white:
            'White verifies east and west against the canopy slope and notices the forestry box beneath the plaque holds a trail-keeper\'s thank-you stipend.',
        },
        choices: [
          {
            id: 'lock_all_arrows',
            label: 'Realign & tighten all four trail arrows cleanly',
            rewardPounds: 12,
            worldFlag: 'enc_forest_signpost_scrambled',
            worldFlagNote: 'Realigned the scrambled Deep Woods junction signpost.',
            outcomeSpeakerName: 'Woodland Trail Notice',
            outcomeSpeakerColor: '#D97706',
            outcomeTitle: 'Deep Woods Bearings Restored',
            outcomeText:
              'All four wooden blades click firmly back onto true east and west. Underneath the loose maintenance flap sits a waterproof forestry volunteer envelope containing £12.',
            characterOutcomes: {
              green:
                'Green cranks the rusty wing-nuts tight with one hand and pockets the £12 forestry envelope: "Least nobody\'s wandering into the sinkhole now."',
              blue:
                'Blue aligns every blade with pinpoint precision and smiles warmly as he logs the £12 volunteer thank-you.',
              black:
                'Black snaps the final arrow east and pockets £12: "Twelve quid for fixing a stick in the woods. I\'ll take it."',
              orange:
                'Orange spins each arrow into place with a dramatic flourish and grabs the £12 reward grinning ear to ear.',
              red:
                'Red wrenches the rusted nut straight in one yank and claims the £12 forestry stipend.',
              white:
                'White verifies each bearing twice and folds the £12 volunteer note neatly away.',
            },
          },
          {
            id: 'wedge_pine_twig',
            label: 'Wedge the main arrows straight with a pine peg',
            rewardPounds: 8,
            worldFlag: 'enc_forest_signpost_scrambled',
            worldFlagNote: 'Wedged the Deep Woods trail arrows back toward Pine Ridge.',
            outcomeSpeakerName: 'Woodland Trail Notice',
            outcomeSpeakerColor: '#D97706',
            outcomeTitle: 'Quick Woodland Fix',
            outcomeText:
              'A sturdy pine twig wedges the top blades firmly toward Birch Glade and Mossy Creek. Tucked inside the maintenance tag clip are £8 in volunteer coins.',
            characterOutcomes: {
              green:
                'Green tests the wedged arrow—solid as rock—and pockets the £8.',
              blue:
                'Blue ties a neat spare ribbon around the peg so rangers spot it easily, earning £8.',
              black:
                'Black shoves the twig in place and pockets £8: "Good enough for the squirrels."',
              orange:
                'Orange proudly admires his woodland engineering and collects £8.',
              red:
                'Red jams the peg home with his heel and takes the £8.',
              white:
                'White notes the temporary fix on the maintenance slip and pockets £8.',
            },
          },
        ],
      },

      signpost_ribbon_check: {
        id: 'signpost_ribbon_check',
        defaultPrompt:
          'Following the faded blue and amber trail ribbons through the ferns confirms the creek footpath runs west while the climb toward Pine Ridge rises east—and reveals a dropped trail-warden pouch beneath the roots!',
        characterPrompts: {
          green:
            'Green spots the amber ribbon looping straight toward the Heartwood Monolith—and a little leather trail-marker pouch caught in the fern roots.',
          blue:
            'Blue traces both ribbons cleanly back to the junction post and frees the caught trail-warden tag pouch from the brambles.',
          black:
            'Black pulls the ribbon free from a thorn bush: "Turns out following the actual path works better than trusting a spinning wooden sign."',
          orange:
            'Orange spots a shiny trail-marker badge tangled right next to the amber ribbon!',
          red:
            'Red yanks the snagged ribbon loose and spots a waterproof pouch tucked under the signpost root.',
          white:
            'White maps both ribbons effortlessly and retrieves the weather-sealed forestry slip beneath the ferns.',
        },
        choices: [
          {
            id: 'retie_ribbons_and_post',
            label: 'Retie the trail ribbons & straighten the post',
            rewardPounds: 10,
            worldFlag: 'enc_forest_signpost_scrambled',
            worldFlagNote: 'Retied the Deep Woods trail ribbons and fixed the junction post.',
            outcomeSpeakerName: 'Woodland Trail Notice',
            outcomeSpeakerColor: '#D97706',
            outcomeTitle: 'Clear Footpath Marked',
            outcomeText:
              'Freshly tied ribbons mark the junction unmistakably and the wooden blades point true again. Inside the maintenance pouch is a £10 trail-helper reward.',
            characterOutcomes: {
              green:
                'Green knots the amber ribbon tight and pockets the £10: "Should keep Orange from getting lost on his next hike."',
              blue:
                'Blue ties a textbook reef knot and happily collects the £10 trail stipend.',
              black:
                'Black loops the ribbon once, straightens the board, and pockets £10.',
              orange:
                'Orange ties a massive bow on the signpost and celebrates his £10 find.',
              red:
                'Red yanks the post upright and pockets £10 without wasting another second.',
              white:
                'White secures the marker cleanly and collects £10.',
            },
          },
          {
            id: 'log_pouch_note',
            label: 'Clip the pouch back to the post & claim the finder\'s note',
            rewardPounds: 7,
            worldFlag: 'enc_forest_signpost_scrambled',
            worldFlagNote: 'Secured the dropped Deep Woods trail-warden pouch.',
            outcomeSpeakerName: 'Woodland Trail Notice',
            outcomeSpeakerColor: '#D97706',
            outcomeTitle: 'Trail Kit Recovered',
            outcomeText:
              'You hook the warden\'s marker pouch safely back onto the signpost nail and keep the £7 finder\'s note pinned to the flap.',
            characterOutcomes: {
              green:
                'Green clips the pouch out of the damp ferns and pockets the £7.',
              blue:
                'Blue seals the clasp carefully and takes the £7 thank-you.',
              black:
                'Black hooks it on the nail and moves on £7 heavier.',
              orange:
                'Orange taps the pouch for good luck and pockets £7.',
              red:
                'Red hangs the pouch back up and pockets the £7 note.',
              white:
                'White logs the recovery time on the tag and pockets £7.',
            },
          },
        ],
      },
    },
  },

  forest_echoing_clearing: {
    id: 'forest_echoing_clearing',
    areaId: 'forest_deep_woods',
    title: 'Echoing Clearing Challenge',
    locationTag: 'East Canopy · Deep Woods',
    alertText: 'Random Event Nearby · Echoing Clearing in Deep Woods',
    promptText: 'Test Echo Ring',
    accentColor: '#0EA5E9',
    propVisual: 'forest_echo_stone_ring',
    x: 3100,
    y: 24,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    speakerName: 'Echoing Clearing Marker',
    speakerRole: 'Woodland Acoustic Resonance',
    speakerColor: '#0EA5E9',
    defaultIntro:
      'A semicircle of mossy acoustic stones rings a carved timber post in the eastern clearing of Deep Woods. A brass trail plaque dares visitors to trigger a crisp three-beat woodland echo.',
    characterIntros: {
      green:
        'Green pauses beside a mossy ring of standing stones in the Deep Woods clearing—a small brass trail plaque explains the natural bowl bounces a clear three-beat echo across the canopy.',
      blue:
        'Blue leans down to read the brass plaque beside the mossy stone semicircle: "Deep Woods Echo Ring — Clap or call on the beat to test the triple woodland resonance!"',
      black:
        'Black stares at the mossy stone semicircle and its carved acoustic plaque: apparently hikers come all the way out here just to clap at trees and time the echo.',
      orange:
        'Orange\'s eyes light up the second he reads "ECHOING CLEARING CHALLENGE" on the mossy stone ring: "NO WAY!! A triple echo spot?!"',
      red:
        'Red smirks at the carved wooden acoustic post inside the stone semicircle: "A volume challenge in the middle of the woods? Nobody beats me at being loud!"',
      white:
        'White examines the natural stone amphitheatre in Deep Woods: the curved hillside reflects sound cleanly three times if you strike the exact resonance rhythm.',
    },
    choices: [
      {
        id: 'clap_triple_beat',
        label: 'Test the acoustic ring with a sharp rhythmic clap',
        nextStageId: 'echo_rhythm_test',
        outcomeSpeakerName: 'Echoing Clearing Marker',
        outcomeSpeakerColor: '#0EA5E9',
        outcomeTitle: 'Resonance Engaged',
        outcomeText: '',
      },
      {
        id: 'shout_across_canopy',
        label: 'Send a loud call bouncing across the Deep Woods bowl',
        nextStageId: 'echo_volume_test',
        outcomeSpeakerName: 'Echoing Clearing Marker',
        outcomeSpeakerColor: '#0EA5E9',
        outcomeTitle: 'Canopy Reverberation',
        outcomeText: '',
      },
      {
        id: 'brazen_echo_champ',
        label: 'Declare yourself undefeated "King of the Echo Ring"',
        requiresBrazenBluff: true,
        nextStageId: 'echo_red_boast',
        outcomeSpeakerName: 'Echoing Clearing Marker',
        outcomeSpeakerColor: '#0EA5E9',
        outcomeTitle: 'Uncontested Volume',
        outcomeText: '',
      },
    ],
    stages: {
      echo_rhythm_test: {
        id: 'echo_rhythm_test',
        defaultPrompt:
          'CLAP—clap—clap! The mossy bowl answers back with three razor-sharp beats, rattling a tiny brass hiker\'s challenge bell tucked inside the centre stone hollow!',
        characterPrompts: {
          green:
            'The triple echo rings back crisp and steady—Green notices a recessed trail-challenge coin box clicking open beneath the brass plaque!',
          blue:
            'Blue beams as the third harmonic echo lines up to the millisecond—the old wooden chime box beside the post pops its latch!',
          black:
            'Three dry claps come back identically across the clearing, nudging open the little trail-walker token box by the stones.',
          orange:
            'Orange bounces in pure delight as the clearing repeats his beat three times in a row, rattling the hidden hiker\'s prize box!',
          red:
            'The sharp clap bounces hard off the hillside, shaking loose a tucked-away trail challenge stash beside the plaque.',
          white:
            'White hits the exact resonant interval on the first attempt—the acoustic vibration clicks open the small brass marker cache.',
        },
        choices: [
          {
            id: 'complete_harmonic_sequence',
            label: 'Match the returning echo beat-for-beat to finish the challenge',
            rewardPounds: 14,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Mastered the Deep Woods Echoing Clearing rhythm challenge.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Perfect Triple Resonance',
            outcomeText:
              'Your follow-up clap lands dead on the returning beat, sending a clean chord through the clearing. Inside the unlocked trail-challenge box sits a £14 woodland hiker\'s bounty!',
            characterOutcomes: {
              green:
                'Green nails the final beat with a solid grin and pockets the £14 trail bounty: "Alright, that was actually pretty cool."',
              blue:
                'Blue finishes the acoustic cadence cleanly and logs the £14 reward in triumph.',
              black:
                'Black lands the rhythm effortlessly and pockets £14: "Fourteen quid for clapping at moss. Best gig in town."',
              orange:
                'Orange nails the beat with a spin jump and cheers over the £14 prize—echoing three times across the trees!',
              red:
                'Red cracks the final beat loud enough to scatter pine needles and snatches the £14.',
              white:
                'White executes the timing with clinical accuracy and pockets £14 smoothly.',
            },
          },
          {
            id: 'log_hiker_book',
            label: 'Sign the weathered clearing logbook & claim the marker prize',
            rewardPounds: 10,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Signed the Deep Woods Echoing Clearing trail logbook.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Clearing Record Logged',
            outcomeText:
              'You jot your name in the waterproof clearing logbook beside the stone ring and pocket the £10 visitor milestone stipend tucked inside the cover.',
            characterOutcomes: {
              green:
                'Green signs neatly under the latest date and pockets £10.',
              blue:
                'Blue records the exact echo delay time in seconds and accepts £10.',
              black:
                'Black writes "Heard myself twice. Once was enough." and pockets £10.',
              orange:
                'Orange signs in huge looping letters and happily takes £10.',
              red:
                'Red scratches his name into the page and pockets £10.',
              white:
                'White adds a tidy acoustic note and pockets £10.',
            },
          },
        ],
      },

      echo_volume_test: {
        id: 'echo_volume_test',
        defaultPrompt:
          'Your voice booms across the Deep Woods amphitheatre and rolls back three times from the pine canopy—shaking a shower of golden pine cones and a forgotten trail pouch down beside the ring!',
        characterPrompts: {
          green:
            'Green\'s shout rolls across the trees and back again—rattling a weathered hiker\'s challenge pouch loose from the hollow post!',
          blue:
            'Blue\'s cheerful "HELLO WOODS!" comes back three times crystal clear, nudging open the little marker cubby at the base.',
          black:
            'Black\'s deadpan "Womp womp" echoes back across Deep Woods three solemn times, somehow rattling the brass challenge box open anyway.',
          orange:
            'Orange\'s massive "WOOHOO!!" bounces all the way to Pine Ridge and back, shaking down a shiny trail-challenge stash!',
          red:
            'Red\'s roar rattles every fern in twenty metres and blasts the latch right off the hiker\'s challenge box!',
          white:
            'White projects a single crisp note across the clearing—the clean echo vibration pops open the marker box latch.',
        },
        choices: [
          {
            id: 'claim_echo_stash',
            label: 'Collect the clearing challenge reward & reset the latch',
            rewardPounds: 12,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Triggered the full triple echo in Deep Woods.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Canopy Answered Back',
            outcomeText:
              'The final echo fades gently into the pines. You reset the marker box latch and pocket the £12 clearing challenge prize.',
            characterOutcomes: {
              green:
                'Green chuckles as the third echo trails off and pockets £12.',
              blue:
                'Blue carefully latches the box for the next walker and smiles at £12.',
              black:
                'Black pockets £12 while the faint last "womp" fades into the distance.',
              orange:
                'Orange yells "THANK YOU TREES!" one last time and zooms off with £12.',
              red:
                'Red pockets £12 grinning: "Still loudest in the district!"',
              white:
                'White latches the box cleanly and pockets £12.',
            },
          },
          {
            id: 'time_final_decay',
            label: 'Wait for the faint fourth echo & note the acoustic record',
            rewardPounds: 10,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Logged a rare four-beat echo in Deep Woods.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Quiet Resonance',
            outcomeText:
              'Staying completely still lets a whisper-quiet fourth echo bounce back from the distant ridge. You log the reading and collect £10 from the marker tin.',
            characterOutcomes: {
              green:
                'Green nods appreciatively at the quiet woods and pockets £10.',
              blue:
                'Blue writes "4 echoes verified!" in the logbook and pockets £10.',
              black:
                'Black appreciates the sudden silence far more than the shouting, pocketing £10.',
              orange:
                'Orange somehow holds completely still for four whole seconds and celebrates his £10!',
              red:
                'Red shrugs at the quiet fourth beat and still takes the £10.',
              white:
                'White logs the precise fourth-bounce interval and pockets £10.',
            },
          },
        ],
      },

      echo_red_boast: {
        id: 'echo_red_boast',
        defaultPrompt:
          'Red cups his hands and bellows "UNDISPUTED ECHO CHAMPION!"—the entire Deep Woods bowl booms back "CHAMPION... CHAMPION... CHAMPION!" so hard the brass challenge tin pops straight off its peg!',
        characterPrompts: {
          red:
            'Even the pine trees seem reluctant to argue with Red as the brass hiker\'s prize tin lands right beside his boots!',
        },
        choices: [
          {
            id: 'claim_champion_pot',
            label: 'Claim the £15 "Undisputed Echo Champion" prize',
            rewardPounds: 15,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Red bluffed even the Deep Woods echo ring into crowning him champion.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Brazen Echo Victory!',
            outcomeText:
              'Red scoops up the full £15 trail-challenge bounty as the clearing obediently echoes "CHAMPION!" one last time.',
            characterOutcomes: {
              red:
                'Red pockets the £15 with a wicked grin: "Hear that? Even the forest knows who runs this place!"',
            },
          },
          {
            id: 'carve_score_record',
            label: 'Sign the logbook as "#1 Loudest" & take £11',
            rewardPounds: 11,
            worldFlag: 'enc_forest_echoing_clearing',
            worldFlagNote: 'Red signed the Deep Woods Echo Ring as #1 Loudest.',
            outcomeSpeakerName: 'Echoing Clearing Marker',
            outcomeSpeakerColor: '#0EA5E9',
            outcomeTitle: 'Record Standing',
            outcomeText:
              'Red leaves his name underlined twice at the top of the clearing sheet and pockets £11 from the marker box.',
            characterOutcomes: {
              red:
                'Red tosses the pencil back in the tin and smirks over £11: "Let Cyan try topping that!"',
            },
          },
        ],
      },
    },
  },

  forest_windswept_survey_note: {
    id: 'forest_windswept_survey_note',
    areaId: 'forest_pine_ridge',
    title: 'Wind-Swept Survey Note',
    locationTag: 'West Ledge · Pine Ridge',
    alertText: 'Random Event Nearby · Wind-Swept Survey Note on Pine Ridge',
    promptText: 'Catch Survey Note',
    accentColor: '#0284C7',
    propVisual: 'forest_survey_cairn_note',
    x: 1470,
    y: -232,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    speakerName: 'Pine Ridge Survey Notice',
    speakerRole: 'Weather-Beaten Field Log',
    speakerColor: '#0284C7',
    defaultIntro:
      'A weather-beaten forestry survey note flaps furiously beneath a loose slate cairn on Pine Ridge, tied to a spinning brass wind-vane with a bright red surveyor\'s ribbon.',
    characterIntros: {
      green:
        'Green catches sight of a cream survey sheet whipping wildly under a loose slate rock on the ridge ledge—one more gust and the whole ridge elevation log is gone into the valley.',
      blue:
        'Blue spots a fluttering weather-beaten field survey note pinned beneath a tiny slate cairn beside a spinning wind-vane, stamped "TOWN RIDGE SURVEY — PLEASE SECURE IF LOOSE".',
      black:
        'Black watches a stubborn ridge survey note flapping like a tiny flag under a stack of slate stones while the wind-vane whirs furiously beside it.',
      orange:
        'Orange leaps straight over a tuft of heather toward the flapping survey sheet on Pine Ridge: "WHOA! Catch that paper before it flies all the way back to Green\'s roof!"',
      red:
        'Red steps on the corner of a wildly flapping ridge survey note before the gale can rip it free—the laminated header promises a finder\'s stipend for securing the elevation data.',
      white:
        'White steadies the loose slate cairn on Pine Ridge: the spinning anemometer and weather-beaten elevation sheet belong to the district\'s high-ridge wind survey.',
    },
    choices: [
      {
        id: 'pin_survey_sheet',
        label: 'Hold the fluttering survey sheet flat & read the log',
        nextStageId: 'survey_note_reading',
        outcomeSpeakerName: 'Pine Ridge Survey Notice',
        outcomeSpeakerColor: '#0284C7',
        outcomeTitle: 'Reading Field Measurements',
        outcomeText: '',
      },
      {
        id: 'steady_wind_vane',
        label: 'Check the spinning brass wind-vane & red ribbon',
        nextStageId: 'survey_vane_check',
        outcomeSpeakerName: 'Pine Ridge Survey Notice',
        outcomeSpeakerColor: '#0284C7',
        outcomeTitle: 'Inspecting Ridge Rig',
        outcomeText: '',
      },
    ],
    stages: {
      survey_note_reading: {
        id: 'survey_note_reading',
        defaultPrompt:
          'Flattened against the slate, the weather-beaten sheet maps every ridge breeze from Whispering Trailhead to the Summit Cairn—and mentions a waterproof return tin wedged under the heaviest cairn stone.',
        characterPrompts: {
          green:
            'Green smooths the damp paper flat: the surveyor even sketched the roof of Town Hall far to the south—and clipped a finder\'s reward note inside the waterproof sleeve.',
          blue:
            'Blue reads the neat altitude figures appreciatively: the last column just needs today\'s wind direction checked off before sealing the sleeve.',
          black:
            'Black squints at the wind-speed column: "Entry 4: Too windy to write neatly." Relatable.',
          orange:
            'Orange traces the ridge sketch with one finger: "Hey! You can practically see the whole forest from right here!"',
          red:
            'Red flips straight past the wind charts to the stamped line at the bottom: "REWARD FOR SECURING LOOSE RIDGE LOGS."',
          white:
            'White scans the elevation margins immediately, noting two wind-gust spikes that match the cliff drafts up ahead.',
        },
        choices: [
          {
            id: 'seal_under_cairn',
            label: 'Log today\'s breeze & weight the sleeve under heavy slate',
            rewardPounds: 13,
            worldFlag: 'enc_forest_windswept_survey',
            worldFlagNote: 'Updated and secured the Pine Ridge weather-beaten survey log.',
            outcomeSpeakerName: 'Pine Ridge Survey Notice',
            outcomeSpeakerColor: '#0284C7',
            outcomeTitle: 'Ridge Survey Secured',
            outcomeText:
              'You tick today\'s brisk west breeze, zip the waterproof sleeve shut, and lock it under two broad slate slabs. Inside the surveyor\'s thank-you tin sits £13.',
            characterOutcomes: {
              green:
                'Green sets a heavy flat slate squarely over the sleeve and pockets £13: "Not even a storm is moving that now."',
              blue:
                'Blue records a thorough wind-direction entry, seals the sleeve tight, and smiles over the £13 field stipend.',
              black:
                'Black writes "Windy." in tidy block letters, weighs it down with slate, and pockets £13.',
              orange:
                'Orange stacks three balancing stones on top like a mini fort and celebrates his £13!',
              red:
                'Red slams a heavy slab over the paper and pockets the £13 surveyor\'s bounty.',
              white:
                'White logs the exact crosswind angle, seals the pouch, and pockets £13 cleanly.',
            },
          },
          {
            id: 'tie_ribbon_tight',
            label: 'Tie the sleeve tight to the wind-vane post & move on',
            rewardPounds: 9,
            worldFlag: 'enc_forest_windswept_survey',
            worldFlagNote: 'Tied the Pine Ridge survey sleeve safely to the wind-vane post.',
            outcomeSpeakerName: 'Pine Ridge Survey Notice',
            outcomeSpeakerColor: '#0284C7',
            outcomeTitle: 'Fastened Against the Gale',
            outcomeText:
              'A double hitch with the red surveyor\'s ribbon keeps the note snug against the post despite the ridge wind. You claim the £9 maintenance coins from the tin.',
            characterOutcomes: {
              green:
                'Green pulls the ribbon tight and pockets £9 against the brisk ridge air.',
              blue:
                'Blue secures a clean double knot and accepts the £9 thank-you.',
              black:
                'Black loops the ribbon twice and strolls along the ridge £9 richer.',
              orange:
                'Orange ties a bright red bow and pockets £9 grinning.',
              red:
                'Red cinches the ribbon shut and grabs the £9.',
              white:
                'White confirms zero slack in the tether and pockets £9.',
            },
          },
        ],
      },

      survey_vane_check: {
        id: 'survey_vane_check',
        defaultPrompt:
          'A tiny pine cone had jammed the lower brass collar of the wind-vane! Flicking it clear lets the vane swing cleanly into the ridge gale and unlocks the surveyor\'s weatherproof reward clip.',
        characterPrompts: {
          green:
            'Green pops the jammed pine cone out easily—the brass arrow immediately points crisp west-southwest.',
          blue:
            'Blue clears the pine cone without bending a single fin; the wind-vane spins silently and smoothly again.',
          black:
            'Black flicks the pine cone off the ridge: "Mystery of the rattling metal stick: solved."',
          orange:
            'Orange watches the brass vane whirr like a mini helicopter once the pine cone pops free!',
          red:
            'Red snaps the jammed cone clean out—the vane spins fast and the surveyor\'s brass clip swings open.',
          white:
            'White removes the obstruction neatly and confirms the vane\'s calibration remains true.',
        },
        choices: [
          {
            id: 'calibrate_and_anchor',
            label: 'Re-anchor the cairn base & claim the surveyor\'s stipend',
            rewardPounds: 11,
            worldFlag: 'enc_forest_windswept_survey',
            worldFlagNote: 'Cleared and anchored the Pine Ridge wind-vane survey station.',
            outcomeSpeakerName: 'Pine Ridge Survey Notice',
            outcomeSpeakerColor: '#0284C7',
            outcomeTitle: 'Wind-Vane Back Online',
            outcomeText:
              'With the vane spinning freely and the cairn stones packed tight around its pole, the ridge station is ready for the next storm. You pocket £11 from the weatherproof clip.',
            characterOutcomes: {
              green:
                'Green packs two extra slate wedges around the base and pockets £11.',
              blue:
                'Blue double-checks the spinning vane and happily collects £11.',
              black:
                'Black taps the steady cairn once and pockets £11.',
              orange:
                'Orange gives the wind-vane a cheerful high-five and collects £11.',
              red:
                'Red packs the slate down hard with his boot and pockets £11.',
              white:
                'White verifies the pole stands vertical and pockets £11.',
            },
          },
          {
            id: 'tuck_note_dry',
            label: 'Tuck the survey sheet dry inside the base tin',
            rewardPounds: 8,
            worldFlag: 'enc_forest_windswept_survey',
            worldFlagNote: 'Tucked the Pine Ridge survey note safely out of the wind.',
            outcomeSpeakerName: 'Pine Ridge Survey Notice',
            outcomeSpeakerColor: '#0284C7',
            outcomeTitle: 'Safe From the Gusts',
            outcomeText:
              'You fold the damp survey log neatly inside the weatherproof tin so the ink stays readable, claiming £8 in finder\'s change from the lid clip.',
            characterOutcomes: {
              green:
                'Green folds the paper along its original creases and pockets £8.',
              blue:
                'Blue snaps the waterproof lid shut and takes £8.',
              black:
                'Black drops it inside the tin and keeps moving with £8.',
              orange:
                'Orange clicks the lid tight and zips on with £8.',
              red:
                'Red shoves the note in the tin and pockets £8.',
              white:
                'White seals the gasket evenly and pockets £8.',
            },
          },
        ],
      },
    },
  },
};
