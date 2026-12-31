import { RandomEncounterDefinition } from './types';

export type Phase3EncounterId =
  | 'shopping_centre_vip_queue'
  | 'civic_broadcast_interruption'
  | 'market_lane_lantern_mixup'
  | 'forest_trailhead_survey'
  | 'forest_creek_stray_parcel'
  | 'forest_glade_sparring_scout';

const DEFAULT_ENCOUNTER_LIFETIME = 2700;

/**
 * Update 2D.2 Phase 3 — Six multi-stage Downtown & Forest Random Encounters.
 * All encounters use strictly canon/approved non-evil characters (zero Villains),
 * natural British English banter, £5–£15 first-time rewards, persistent world flags,
 * physical NPC presence rules, and Red's Brazen Bluff (Option R1) where fitting.
 */
export const PHASE3_RANDOM_ENCOUNTERS: Record<
  Phase3EncounterId,
  RandomEncounterDefinition
> = {
  shopping_centre_vip_queue: {
    id: 'shopping_centre_vip_queue',
    areaId: 'downtown_shopping_centre',
    title: "Charcoal's Velvet-Rope Flex",
    locationTag: 'Main Concourse · Shopping Centre',
    alertText: 'Random Event Nearby · Velvet Rope in Shopping Centre',
    promptText: 'Check Velvet Rope',
    accentColor: '#3F3F46',
    propVisual: 'vip_velvet_rope',
    x: 1560,
    y: 0,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'charcoal',
    },
    speakerName: 'Charcoal',
    speakerRole: 'Wealthy Mall Regular',
    speakerColor: '#3F3F46',
    defaultIntro:
      'A pair of gold stanchions and a velvet rope block off half the Shopping Centre concourse around a stack of monochrome designer bags while Charcoal checks his phone.',
    characterIntros: {
      green:
        'Charcoal glances up from his phone beside a velvet rope: "Green, right? Mind not breathing near the VIP bags—my parents practically keep this whole concourse in business."',
      blue:
        'Charcoal waves a glossy loyalty card at Blue: "Sorry, blue—this section is reserved for Platinum Card holders. Unless you fancy carrying three bags to the bench for a tip?"',
      black:
        'Charcoal sizes up Black from behind the velvet rope: "Respect the monochrome, honestly—still not letting you past the rope without a VIP pass, though."',
      orange:
        'Charcoal steps sharply in front of his designer bags as Orange sprints up: "Whoa, sticky hands! Step back from the velvet rope, little guy!"',
      red:
        'Charcoal blinks nervously as Red kicks one of the gold stanchions: "Hey! Easy on the brass—do you have any idea what my dad paid to rent this rope for twenty minutes?!"',
      white:
        'Charcoal straightens his collar as White strolls over: "Ah, finally someone who looks like they understand exclusivity. Care to help settle a tiny wager over these bags?"',
    },
    choices: [
      {
        id: 'challenge_vip',
        label: 'Call out the rented velvet rope',
        nextStageId: 'charcoal_dad_text',
        outcomeSpeakerName: 'Charcoal',
        outcomeSpeakerColor: '#3F3F46',
        outcomeTitle: 'Checking With Head Office',
        outcomeText: '',
      },
      {
        id: 'play_bodyguard',
        label: 'Offer to carry the VIP bags for a proper tip',
        nextStageId: 'charcoal_bag_haul',
        outcomeSpeakerName: 'Charcoal',
        outcomeSpeakerColor: '#3F3F46',
        outcomeTitle: 'Concourse Porter',
        outcomeText: '',
      },
      {
        id: 'brazen_mall_fine',
        label: 'Pose as Mall Compliance & demand a £15 rope permit',
        requiresBrazenBluff: true,
        nextStageId: 'charcoal_bluff_scramble',
        outcomeSpeakerName: 'Charcoal',
        outcomeSpeakerColor: '#3F3F46',
        outcomeTitle: 'Caught Without a Permit',
        outcomeText: '',
      },
    ],
    stages: {
      charcoal_dad_text: {
        id: 'charcoal_dad_text',
        defaultPrompt:
          'Charcoal taps furiously on his phone: "Rented?! Excuse me, I can summon crisp notes out of thin air right now—just give me ten seconds for my dad to reply YES to my text!"',
        characterPrompts: {
          green:
            'Charcoal holds up his screen defensively: "Stop grinning, Green! Dad always replies within thirty seconds—okay, thirty-five. Want to put money on it?"',
          blue:
            'Charcoal clears his throat: "Technically it IS a superpower, Blue! Parent-approved fiscal manifestation! Look, he just sent a thumbs-up!"',
          black:
            'Charcoal glares over his phone: "Do NOT say the word allowance, Black. Watch—dad just approved a tenner... plus change."',
          orange:
            'Charcoal flushes as Orange laughs: "It is NOT pocket money, Orange! Look—ding! Approved! Now take your winnings and let me look cool!"',
          red:
            'Charcoal sweats as Red leans over his shoulder: "Look, dad literally just texted OKAY—stop glaring at my phone!"',
          white:
            'Charcoal sighs under White\'s deadpan stare: "Fine, you saw the text thread. Name your price to keep that between us."',
        },
        choices: [
          {
            id: 'call_it_allowance',
            label: 'Tease him gently & clear the stanchions',
            rewardPounds: 10,
            worldFlag: 'enc_charcoal_vip_settled',
            worldFlagNote: 'Charcoal packed away the rented velvet rope.',
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Concourse Reopened',
            outcomeText:
              'Charcoal begrudgingly snaps his fingers, summons a crisp £10 note the instant his dad\'s thumbs-up lands, and unhooks the velvet rope.',
            characterOutcomes: {
              green:
                'Green pockets the £10 and folds the stanchion neatly: "Next time just buy a coffee like a normal person, Charcoal."',
              blue:
                'Blue accepts the £10 with a polite nod and reminds Charcoal that fire exits need clear walkways.',
              black:
                'Black takes the £10 without blinking: "Tell your dad thanks for the allowance." Charcoal groans loudly.',
              orange:
                'Orange snatches the £10 with wide eyes: "WHOA!! Arcade money!! Tell your dad I said cheers!!"',
              red:
                'Red flips the £10 note and smirks: "Weakest power in town, richest wallet. Works for me."',
              white:
                'White slides the £10 away cleanly: "Your secret is safe—provided the walkway stays clear."',
            },
          },
          {
            id: 'accept_hush_voucher',
            label: 'Keep his "power" secret for a hush fee',
            rewardPounds: 13,
            worldFlag: 'enc_charcoal_vip_settled',
            worldFlagNote: 'Charcoal paid a quiet hush fee to protect his reputation.',
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Discretion Pays Well',
            outcomeText:
              'Charcoal whispers "Pleasure doing business," summons £13 straight into your palm, and smoothly folds the velvet rope out of sight.',
            characterOutcomes: {
              green:
                'Green takes the £13 and shakes his head: "Not a word to Orange—he\'d spend a week trying to learn that trick."',
              blue:
                'Blue pockets the £13 slightly awkwardly: "I wasn\'t going to gossip anyway, Charcoal, honest!"',
              black:
                'Black pockets the £13: "Thirteen quid to not mention your dad? Easiest money I\'ve made all week."',
              orange:
                'Orange zips his lips dramatically for the £13: "My mouth is SEALED! Wait, can I buy Wotsits with this?!"',
              red:
                'Red counts the £13 and grins: "Pleasure rinsing you, rich boy."',
              white:
                'White folds the £13 neatly: "A sensible investment in public relations, Charcoal."',
            },
          },
        ],
      },

      charcoal_bag_haul: {
        id: 'charcoal_bag_haul',
        defaultPrompt:
          'Charcoal brightens instantly: "Finally, proper service! There are six bags—mostly overpriced hoodies and one very fragile mug. How are we handling the delivery?"',
        characterPrompts: {
          green:
            'Charcoal hands over the heaviest handles: "Careful with the grey box, Green—I waited twenty minutes for that limited scarf."',
          blue:
            'Charcoal watches Blue steady the stack: "Oh, telekinesis? Now THAT looks properly upscale—don\'t drop the espresso cup!"',
          black:
            'Charcoal smirks as Black picks up two bags with one finger: "Try not to look SO thrilled about helping, Black."',
          orange:
            'Charcoal panics slightly as Orange hoists four bags at once: "Slow down! No sprinting through the atrium with my ceramics!"',
          red:
            'Charcoal clutches the fragile box nervously: "Red, if you singe a single ribbon, the tip is cancelled!"',
          white:
            'Charcoal nods appreciatively as White balances the parcels effortlessly: "Immaculate form. Straight over to the bench, please."',
        },
        choices: [
          {
            id: 'take_porter_tip',
            label: 'Deliver every bag intact & collect the full tip',
            rewardPounds: 12,
            worldFlag: 'enc_charcoal_vip_settled',
            worldFlagNote: 'Helped Charcoal haul his concourse shopping bags.',
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Five-Star Concierge',
            outcomeText:
              'Every bag lands spotless beside the bench. Charcoal gets the green light from his dad\'s text and flicks £12 across cleanly.',
            characterOutcomes: {
              green:
                'Green sets the last bag down effortlessly and pockets the £12: "Beats arguing over rent with Olive."',
              blue:
                'Blue floats the fragile mug safely onto the bench and smiles at the £12 tip.',
              black:
                'Black pockets the £12 without breaking a sweat: "Twelve quid for a ten-metre walk. Fair enough."',
              orange:
                'Orange zooms back grinning with £12 in hand: "Zero broken mugs! New record!"',
              red:
                'Red drops the stack with a thud—somehow unbroken—and snatches the £12.',
              white:
                'White accepts the £12 graciously: "Efficient labour deserves prompt payment."',
            },
          },
          {
            id: 'split_with_shoppers',
            label: 'Wave nearby shoppers past the rope & take a modest tip',
            rewardPounds: 9,
            worldFlag: 'enc_charcoal_vip_settled',
            worldFlagNote: 'Reopened the shopping concourse with a friendly tip.',
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Goodwill in the Atrium',
            outcomeText:
              'You unclip the rope so shoppers can pass freely while setting Charcoal\'s bags down. He rolls his eyes, mutters about "charity optics," and still hands over £9.',
            characterOutcomes: {
              green:
                'Green unhooks the stanchion cleanly. Even Charcoal admits the atrium looks less cramped now.',
              blue:
                'Blue earns appreciative nods from passing shoppers and a surprisingly polite £9 from Charcoal.',
              black:
                'Black unclips the velvet rope and tosses it over Charcoal\'s shoulder. "Still taking my nine quid."',
              orange:
                'Orange high-fives two shoppers on the way past and happily pockets Charcoal\'s £9.',
              red:
                'Red kicks the stanchion aside for everyone else and still collects £9.',
              white:
                'White observes that goodwill buys better press than velvet ropes—Charcoal reluctantly agrees.',
            },
          },
        ],
      },

      charcoal_bluff_scramble: {
        id: 'charcoal_bluff_scramble',
        defaultPrompt:
          'Charcoal goes pale as Red flashes a completely blank napkin like an official badge: "M-Mall Compliance?! Nobody told me velvet ropes needed a Grade-4 Civic Obstruction Permit!!"',
        characterPrompts: {
          red:
            'Charcoal fumbles his phone in pure panic: "Hold on, Red—I mean Officer Red! Give me five seconds to text my dad for the £15 clearance fee—don\'t confiscate my limited-edition bags!"',
        },
        choices: [
          {
            id: 'collect_inspector_fee',
            label: 'Pocket the £15 "permit fee" & let him off with a warning',
            rewardPounds: 15,
            worldFlag: 'enc_charcoal_bluffed',
            worldFlagNote: "Red bluffed Charcoal out of a £15 'velvet-rope permit'.",
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Brazen Bluff Paid Off!',
            outcomeText:
              'Charcoal frantically texts his dad "EMERGENCY COMPLIANCE FINE," manifests £15 straight into Red\'s hand, and packs the rope away in record time.',
            characterOutcomes: {
              red:
                'Red pockets the £15 with a wicked grin: "Keep the concourse tidy, rich boy. Next time it\'s thirty." Charcoal is already sprinting for the escalator.',
            },
          },
          {
            id: 'laugh_it_off',
            label: 'Crack up & let him settle for £10',
            rewardPounds: 10,
            worldFlag: 'enc_charcoal_vip_settled',
            worldFlagNote: 'Red rattled Charcoal with a mall-inspector bluff.',
            outcomeSpeakerName: 'Charcoal',
            outcomeSpeakerColor: '#3F3F46',
            outcomeTitle: 'Half-Mercy from Red',
            outcomeText:
              'Red bursts out laughing and tosses the napkin away. Charcoal groans, still hands over £10 just to make Red leave, and packs up his stanchions.',
            characterOutcomes: {
              red:
                'Red laughs all the way down the concourse with £10: "Best tenner I ever bluffed—you should\'ve seen your face!"',
            },
          },
        ],
      },
    },
  },

  civic_broadcast_interruption: {
    id: 'civic_broadcast_interruption',
    areaId: 'downtown_civic_boulevard',
    title: 'Bronze\'s Street Broadcast',
    locationTag: 'East Promenade · Civic Boulevard',
    alertText: 'Random Event Nearby · Civic Street Broadcast',
    promptText: 'Check Street Broadcast',
    accentColor: '#B45309',
    propVisual: 'broadcast_mic_rig',
    x: 3310,
    y: 0,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'bronze',
    },
    speakerName: 'Bronze',
    speakerRole: 'Local News & Advert Host',
    speakerColor: '#B45309',
    defaultIntro:
      'Bronze has wheeled a portable boom mic and glowing ON AIR clapperboard down the East Promenade while Maroon refuses to hold up the £2 Wotsits sponsor cue card.',
    characterIntros: {
      green:
        'Bronze waves Green into frame beside the boom mic: "Green! Perfect timing—Maroon flat-out refused to read the sponsor card, and we go live on local telly in thirty seconds!"',
      blue:
        'Bronze gestures eagerly at the tripod mic: "Blue! You sound sensible on camera—give me a quick street quote before Maroon walks off set!"',
      black:
        'Bronze tilts the boom mic toward Black: "Black! The viewers still recognise you from the Rainbow Mart segment—care to make a cameo before Maroon quits?"',
      orange:
        'Bronze lowers the boom mic toward Orange: "Hey Orange! Want to be on local news?! Just don\'t jump into the tripod cables!"',
      red:
        'Bronze freezes with the clapperboard halfway shut as Red strolls into the light: "Uh—Red! Keep your hands off the transmitter! Actually... wait, ratings DO spike when you show up."',
      white:
        'Bronze adjusts the focus ring as White approaches: "White? Huh—didn\'t expect you on Civic Boulevard. Fancy giving a deadpan street quote for the evening slot?"',
    },
    choices: [
      {
        id: 'step_on_camera',
        label: 'Step onto the mark for Bronze\'s street segment',
        nextStageId: 'bronze_live_question',
        outcomeSpeakerName: 'Bronze',
        outcomeSpeakerColor: '#B45309',
        outcomeTitle: 'Going Live in Three...',
        outcomeText: '',
      },
      {
        id: 'check_on_maroon',
        label: 'Back up Maroon & sort out the cue cards',
        nextStageId: 'maroon_grumble_beat',
        outcomeSpeakerName: 'Maroon',
        outcomeSpeakerColor: '#881337',
        outcomeTitle: 'Behind the Scenes',
        outcomeText: '',
      },
      {
        id: 'brazen_hijack_mic',
        label: 'Grab the live mic & announce an "Official Red Broadcast"',
        requiresBrazenBluff: true,
        nextStageId: 'bronze_live_chaos',
        outcomeSpeakerName: 'Bronze',
        outcomeSpeakerColor: '#B45309',
        outcomeTitle: 'Unscripted Breaking News',
        outcomeText: '',
      },
    ],
    stages: {
      bronze_live_question: {
        id: 'bronze_live_question',
        defaultPrompt:
          'Bronze taps the clapperboard—"And we\'re rolling! Quick street check: how\'s Civic Boulevard treating you today? Also, tiny favour—if you slip in a plug for £2 Wotsits at Rainbow Mart, the sponsor pays extra."',
        characterPrompts: {
          green:
            'Bronze grins behind the lens: "Give the viewers a classic Green quote—bonus points if you mention £2 Wotsits without bringing up your one-day police career!"',
          blue:
            'Bronze holds up the yellow card: "Just read it nice and clear, Blue—or give us your honest town update, either way it\'s solid footage!"',
          black:
            'Bronze chuckles quietly: "Look, Black, I know you hate the £2 Wotsits advert, so you can skip the plug... unless you actually want the extra sponsor cash."',
          orange:
            'Bronze points at the tally light: "Smile for the red light, Orange! Read the yellow card or tell everyone about the Arcade!"',
          red:
            'Bronze backs up half a pace: "Keep it broadcast-safe, Red! Mention the £2 Wotsits and I\'ll split the advert fee with you."',
          white:
            'Bronze nods professionally: "Crisp delivery, White—sponsor tag or straight civic commentary, your call."',
        },
        choices: [
          {
            id: 'read_wotsits_plug',
            label: 'Deliver the £2 Wotsits sponsor plug cleanly',
            rewardPounds: 14,
            worldFlag: 'enc_civic_broadcast_aired',
            worldFlagNote: 'Aired a street interview & sponsor plug with Bronze.',
            outcomeSpeakerName: 'Bronze',
            outcomeSpeakerColor: '#B45309',
            outcomeTitle: 'Sponsor Gold!',
            outcomeText:
              'Bronze snaps the clapperboard shut: "CUT! Brilliant take! Rainbow Mart pays prompt—here\'s your £14 appearance cut!"',
            characterOutcomes: {
              green:
                'Green delivers "£2 Wotsits at Rainbow Mart—buy them legally" completely deadpan. Bronze cracks up and hands over £14.',
              blue:
                'Blue reads the sponsor tagline with immaculate clarity. Bronze cheers and pays £14 on the spot.',
              black:
                'Black stares straight down the lens: "Two quid. Pay at the till. Trust me." Bronze laughs so hard he tips £14.',
              orange:
                'Orange does a full spin into the camera shouting "TWO-QUID WOTSITS!!" Bronze calls it instant viral gold and hands over £14.',
              red:
                'Red points at the lens: "£2 Wotsits—cheaper than replacing my desert snacks!" Bronze nervously hands over £14.',
              white:
                'White delivers a razor-sharp advert read in one take. Bronze pays £14 with genuine professional awe.',
            },
          },
          {
            id: 'keep_it_honest',
            label: 'Skip the advert & give an honest local quote',
            rewardPounds: 10,
            worldFlag: 'enc_civic_broadcast_aired',
            worldFlagNote: 'Gave a candid local street quote for Bronze.',
            outcomeSpeakerName: 'Bronze',
            outcomeSpeakerColor: '#B45309',
            outcomeTitle: 'Clean Street Segment',
            outcomeText:
              'Bronze nods appreciatively as the red tally light clicks off: "Honest local flavour—the evening desk loves that. Here\'s £10 for your time!"',
            characterOutcomes: {
              green:
                'Green says the boulevard finally feels quiet for once. Bronze laughs: "Give it ten minutes. Cheers for the quote—£10!"',
              blue:
                'Blue praises the tidy civic walkways and the hospital gardens. Bronze smiles and slips £10 into his hand.',
              black:
                'Black gives a three-word review—"Loud, breezy, tolerable"—and still collects £10 for authenticity.',
              orange:
                'Orange rambles happily about rooftop views and arcade scores. Bronze grins and pays £10.',
              red:
                'Red tells the viewers to stay out of the desert dunes. Bronze sighs, wraps the segment, and pays £10.',
              white:
                'White offers an understated critique of local traffic flow. Bronze hands over £10, oddly impressed.',
            },
          },
        ],
      },

      maroon_grumble_beat: {
        id: 'maroon_grumble_beat',
        speakerName: 'Maroon',
        speakerRole: 'Civic Street Correspondent',
        speakerColor: '#881337',
        defaultPrompt:
          'Maroon folds his arms beside the cue-card stack: "Unbelievable. Bronze drags me down the promenade, hands me a cardboard sign about crisps, and expects me to smile. I hate everyone."',
        characterPrompts: {
          green:
            'Maroon shoots Green a sideways glare: "Oh, fantastic—you\'re trying to be helpful. Look, hold the cue card straight for thirty seconds so Bronze wraps and leaves me alone."',
          blue:
            'Maroon sighs loudly: "At least you\'re not yelling, Blue. Hold the light reflector while Bronze finishes his intro and he\'ll pay you out of petty cash."',
          black:
            'Maroon blinks at Black: "Finally someone who understands hating loud street shoots. Help me wrap the cables early and we split the crew fee."',
          orange:
            'Maroon pinches the bridge of his nose: "Still too loud, Orange—fine, coil that yellow cable over there and don\'t trip over the tripod."',
          red:
            'Maroon deadpans at Red: "Don\'t melt the camera, Red. If you scare Bronze into wrapping early I\'ll actually owe you one."',
          white:
            'Maroon nods curtly at White: "You look tired of noise too. Help clear these cue cards so we can end this farce."',
        },
        choices: [
          {
            id: 'cover_for_maroon',
            label: 'Hold the cue cards so Bronze wraps fast',
            rewardPounds: 11,
            worldFlag: 'enc_civic_broadcast_aired',
            worldFlagNote: 'Helped Maroon and Bronze wrap the boulevard shoot quickly.',
            outcomeSpeakerName: 'Maroon',
            outcomeSpeakerColor: '#881337',
            outcomeTitle: 'Early Wrap!',
            outcomeText:
              'With the cue cards held steady, Bronze nails the outro in one take and tosses you £11 from the crew float. Maroon grunts a rare "Thanks. Now go away."',
            characterOutcomes: {
              green:
                'Green holds the card dead level. Bronze cheers, pays £11, and Maroon actually looks 5% less miserable.',
              blue:
                'Blue organises the whole cue-card stack in order. Bronze finishes in twenty seconds flat and pays £11.',
              black:
                'Black holds the board with one bored hand. Shoot done in record time; £11 earned cleanly.',
              orange:
                'Orange zooms between cue cards without dropping a single one. Bronze laughs and hands over £11.',
              red:
                'Red holds the card upside down—Bronze somehow reads it anyway and pays £11 just to wrap.',
              white:
                'White paces the cue cards like a teleprompter. Bronze pays £11 on the spot.',
            },
          },
          {
            id: 'roast_the_segment',
            label: 'Trade dry banter with Maroon off-mic',
            rewardPounds: 9,
            worldFlag: 'enc_civic_broadcast_aired',
            worldFlagNote: 'Became accidental comic relief on Bronze\'s street shoot.',
            outcomeSpeakerName: 'Bronze',
            outcomeSpeakerColor: '#B45309',
            outcomeTitle: 'Hot Mic Gold',
            outcomeText:
              'Turns out the boom mic picked up every deadpan remark—Bronze insists it\'s the funniest blooper of the month and slips you £9.',
            characterOutcomes: {
              green:
                'Green and Maroon accidentally roast Bronze\'s lighting for ten seconds straight—Bronze keeps the clip and pays £9.',
              blue:
                'Blue\'s polite attempts to calm Maroon down turn into comedy gold on tape. Bronze hands over £9.',
              black:
                'Black and Maroon bond over hating everybody for five seconds. Bronze calls it a masterpiece and pays £9.',
              orange:
                'Orange photobombs the background while Maroon groans. Bronze laughs and pays £9.',
              red:
                'Red and Maroon glare at the camera in stereo. Bronze backs away laughing and leaves £9.',
              white:
                'White delivers a surgical critique of local journalism. Bronze still pays £9 for the soundbite.',
            },
          },
        ],
      },

      bronze_live_chaos: {
        id: 'bronze_live_chaos',
        defaultPrompt:
          'Bronze stares in disbelief as Red strides straight into frame with the boom mic: "WAIT—we ARE actually live! Ratings just jumped three hundred percent—don\'t cut the feed!!"',
        characterPrompts: {
          red:
            'Bronze whispers frantically from behind the tripod: "Red! That whole speech about charging Town Centre a \'Red Appreciation Tax\' is trending already—wrap it clean and I\'ll pay you top talent rate!"',
        },
        choices: [
          {
            id: 'demand_talent_fee',
            label: 'Collect the £15 "star anchor" fee on the spot',
            rewardPounds: 15,
            worldFlag: 'enc_civic_broadcast_hijacked',
            worldFlagNote: 'Red commandeered Bronze\'s live Civic Boulevard broadcast.',
            outcomeSpeakerName: 'Bronze',
            outcomeSpeakerColor: '#B45309',
            outcomeTitle: 'Prime-Time Menace',
            outcomeText:
              'Bronze frantically hands over £15 in petty cash while Maroon refuses to stop laughing from the pavement. Best ratings Civic News has seen all month.',
            characterOutcomes: {
              red:
                'Red tosses the mic back to Bronze and pockets £15: "Call me when you want real television, microphone boy!"',
            },
          },
          {
            id: 'drop_mic_walk',
            label: 'Sign off with a smirk & take £11',
            rewardPounds: 11,
            worldFlag: 'enc_civic_broadcast_aired',
            worldFlagNote: 'Red signed off Bronze\'s broadcast with a dramatic exit.',
            outcomeSpeakerName: 'Bronze',
            outcomeSpeakerColor: '#B45309',
            outcomeTitle: 'Dramatic Sign-Off',
            outcomeText:
              'Red hands the mic back without melting the cable—Bronze sighs in pure relief and pays £11 on the spot.',
            characterOutcomes: {
              red:
                'Red points at the red camera light: "And THAT\'S the news—now stay off my dunes!" Bronze gladly hands over £11.',
            },
          },
        ],
      },
    },
  },

  market_lane_lantern_mixup: {
    id: 'market_lane_lantern_mixup',
    areaId: 'downtown_market_lane',
    title: 'Lantern Arcade Delivery Mix-Up',
    locationTag: 'East Market Ramp · Market Lane',
    alertText: 'Random Event Nearby · Market Lane Delivery Cart',
    promptText: 'Check Delivery Cart',
    accentColor: '#FF7F6B',
    propVisual: 'lantern_crate_cart',
    x: 2720,
    y: -24,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'area_resident',
      npcId: 'coral',
    },
    speakerName: 'Coral',
    speakerRole: 'Market Lane Regular',
    speakerColor: '#FF7F6B',
    defaultIntro:
      'A wooden trader\'s handcart overflowing with paper lanterns and warm bun crates sits parked on the cobbles while Coral casually inspects two swapped delivery dockets.',
    characterIntros: {
      green:
        'Coral waves lazily beside the crowded handcart: "Oh, hey Green. The delivery runner left three crates here with swapped tags and sprinted off. Want a hand sorting them?"',
      blue:
        'Coral holds up two clipped delivery slips for Blue: "Hey Blue—you look like someone who actually reads labels. Bakery and lantern stall got totally crossed over."',
      black:
        'Coral glances up from the handcart: "Hey Black. Nobody\'s yelling yet, which is nice, though the lantern stall definitely didn\'t order forty cinnamon buns."',
      orange:
        'Coral steadies a wobbling lantern box as Orange skids up: "Easy, Orange—sniff the warm buns all you want, just help me match the right crates to the right stalls!"',
      red:
        'Coral steps neatly to one side as Red approaches the wooden cart: "Whoa, chill Red—paper lanterns plus fire is a bad combo. Unless you\'re actually here to help?"',
      white:
        'Coral offers White the two delivery dockets: "Hey White. One cart, three mismatched stalls, and a delivery tip waiting at the counter. Fancy solving it?"',
    },
    choices: [
      {
        id: 'sort_delivery_tags',
        label: 'Match the stall tags & unload the crates',
        nextStageId: 'market_wrap_delivery',
        outcomeSpeakerName: 'Coral',
        outcomeSpeakerColor: '#FF7F6B',
        outcomeTitle: 'Crates Sorted',
        outcomeText: '',
      },
      {
        id: 'ask_coral_witness',
        label: 'Ask Coral which stall ordered what',
        nextStageId: 'coral_chill_clues',
        outcomeSpeakerName: 'Coral',
        outcomeSpeakerColor: '#FF7F6B',
        outcomeTitle: 'Observant Bystander',
        outcomeText: '',
      },
      {
        id: 'brazen_express_clearance',
        label: 'Declare yourself "Express Market Supervisor" & clear the lane',
        requiresBrazenBluff: true,
        nextStageId: 'market_bluff_tip',
        outcomeSpeakerName: 'Coral',
        outcomeSpeakerColor: '#FF7F6B',
        outcomeTitle: 'Instant Authority',
        outcomeText: '',
      },
    ],
    stages: {
      market_wrap_delivery: {
        id: 'market_wrap_delivery',
        defaultPrompt:
          'You re-tag the waxed lantern box for the noodle arch and wheel the steaming bun crate over to the bakery awning. The stallholders wave a thank-you pouch over the counter—how do you wrap up?',
        characterPrompts: {
          green:
            'Coral gives Green a relaxed thumbs-up: "Clean work, Green. Bakery left a courier tip on the counter—take the full cut or grab a warm bun for the road."',
          blue:
            'Coral grins: "Every single tag matched on the first try, Blue. The traders want to pay you for saving the afternoon rush."',
          black:
            'Coral nods: "Quickest crate sort I\'ve ever watched, Black. Traders left your fee right by the lantern pole."',
          orange:
            'Coral chuckles: "Zero dropped lanterns, Orange—genuinely impressed! Bakery says you earned the courier tip."',
          red:
            'Coral blinks in mild surprise: "Huh. Nothing scorched, everything delivered. Traders are genuinely grateful—here\'s their tip."',
          white:
            'Coral gestures at the spotless stalls: "Flawless logistics, White. The lane traders left a reward envelope."',
        },
        choices: [
          {
            id: 'accept_courier_tip',
            label: 'Accept the £12 courier tip from the traders',
            rewardPounds: 12,
            worldFlag: 'enc_market_crates_sorted',
            worldFlagNote: 'Sorted the Market Lane lantern and bakery deliveries.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Market Lane Running Smoothly',
            outcomeText:
              'You collect the £12 courier tip as fresh red lanterns sway overhead and the cobbles clear out smoothly.',
            characterOutcomes: {
              green:
                'Green pockets the £12 and nods to the bakers: "Happy to help—nice quiet corner of town up here."',
              blue:
                'Blue accepts the £12 with a bright smile and double-checks that the handcart brake is locked.',
              black:
                'Black pockets the £12: "Twelve quid and nobody even tried to arrest me. Market Lane\'s alright."',
              orange:
                'Orange pumps both fists with £12 in hand: "Best side gig ever!"',
              red:
                'Red flips the coins into his pocket: "Pay on time and nobody gets singed."',
              white:
                'White pockets the £12 cleanly: "Order restored across the arcade."',
            },
          },
          {
            id: 'share_warm_buns',
            label: 'Split a warm bun with Coral & take £8',
            rewardPounds: 8,
            worldFlag: 'enc_market_crates_sorted',
            worldFlagNote: 'Shared fresh bakery buns with Coral in Market Lane.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Chill Market Break',
            outcomeText:
              'You share a warm spiced bun with Coral and pocket £8 from the appreciative stallholders. Simple, calm, and zero drama.',
            characterOutcomes: {
              green:
                'Green takes a breather beside Coral: "Honestly, a quiet five minutes and eight quid beats chasing Red any day."',
              blue:
                'Blue chats happily with Coral over the warm bun before pocketing the £8 thank-you.',
              black:
                'Black takes half a bun and £8: "Respect, Coral. No drama, decent pastry."',
              orange:
                'Orange devours his bun in two bites and cheers over the £8.',
              red:
                'Red begrudgingly admits the cinnamon glaze is actually decent and pockets £8.',
              white:
                'White accepts the £8 and nods politely to Coral: "Surprisingly civilised."',
            },
          },
        ],
      },

      coral_chill_clues: {
        id: 'coral_chill_clues',
        defaultPrompt:
          'Coral points casually at the middle crate: "Easy clue—that one smells like hot cinnamon, the light rattling one is paper lanterns for the noodle arch, and the heavy crate goes by the gantry. Which one are you hauling?"',
        characterPrompts: {
          green:
            'Coral smiles: "You look like you could lift the heavy crate one-handed, Green—or hang the lanterns if you want the easy job."',
          blue:
            'Coral shrugs cheerfully: "With telekinesis you could float the lanterns straight up to the hook, Blue!"',
          black:
            'Coral glances at the steaming bakery box: "Bakery pays quickest if you don\'t want to hang around, Black."',
          orange:
            'Coral laughs: "Definitely don\'t drop the cinnamon buns, Orange—the whole lane will smell it!"',
          red:
            'Coral points at the heavy crate: "Heavy metal tins—completely fireproof, Red. Safe bet."',
          white:
            'Coral gestures at the lantern hooks: "Cleanest job on the lane is hanging the lantern crate, White."',
        },
        choices: [
          {
            id: 'carry_bakery_crate',
            label: 'Haul the heavy bakery crate to the counter',
            rewardPounds: 11,
            worldFlag: 'enc_market_crates_sorted',
            worldFlagNote: 'Delivered the heavy bakery crate cleanly in Market Lane.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Bakery Saved!',
            outcomeText:
              'The baker cheers the second the steaming crate reaches the counter and presses £11 into your hand with gratitude.',
            characterOutcomes: {
              green:
                'Green hoists the heavy crate cleanly onto the counter and pockets £11 without breaking stride.',
              blue:
                'Blue glides the crate gently onto the counter with telekinesis—the baker insists on paying £11.',
              black:
                'Black drops the crate neatly on the mark and pockets £11.',
              orange:
                'Orange sprints the crate over at top speed and cheers over the £11 tip.',
              red:
                'Red slams the metal crate onto the table—unscratched—and collects £11.',
              white:
                'White delivers the crate with effortless poise and accepts £11.',
            },
          },
          {
            id: 'hang_lantern_string',
            label: 'Restring the paper lanterns by the noodle arch',
            rewardPounds: 10,
            worldFlag: 'enc_market_crates_sorted',
            worldFlagNote: 'Hung fresh paper lanterns along Market Lane.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Lanterns Glowing Bright',
            outcomeText:
              'The warm lanterns swing evenly above the cobbles. The noodle-cart owner smiles brightly and hands over £10.',
            characterOutcomes: {
              green:
                'Green reaches the top hook effortlessly and pockets £10.',
              blue:
                'Blue clips every lantern cleanly into place from below and earns £10.',
              black:
                'Black hooks the whole string up in three seconds flat and pockets £10.',
              orange:
                'Orange hops onto the awning and hangs every lantern in a flash for £10.',
              red:
                'Red lights the glow-bulbs cleanly (without scorching a single lantern!) and pockets £10.',
              white:
                'White aligns every lantern with geometric symmetry and accepts £10.',
            },
          },
        ],
      },

      market_bluff_tip: {
        id: 'market_bluff_tip',
        defaultPrompt:
          'Red barks "EXPRESS LANE SUPERVISOR—OUT OF THE WAY!" and waves a blank receipt. The hurried delivery runner immediately salutes, shoves the express courier fee toward Red, and bolts! Coral just blinks: "Whoa. Bold move."',
        characterPrompts: {
          red:
            'Coral chuckles leaning against the stall post: "I\'m literally just existing here and you somehow talked your way into the express payout. Keeping it all, Red?"',
        },
        choices: [
          {
            id: 'pocket_express_fee',
            label: 'Keep the full £14 express payout & shove the cart clear',
            rewardPounds: 14,
            worldFlag: 'enc_market_crates_bluffed',
            worldFlagNote: 'Red bluffed his way into the Market Lane express courier payout.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Express Bluff Complete',
            outcomeText:
              'Red shoves the handcart straight to the bakery door and pockets the full £14 express fee. Coral shrugs: "Honestly, the crates got there—can\'t even complain."',
            characterOutcomes: {
              red:
                'Red pockets £14 with a cocky grin: "Confidence beats paperwork every single time, rando!"',
            },
          },
          {
            id: 'toss_coral_a_fiver',
            label: 'Toss Coral a drink tip & keep £10',
            rewardPounds: 10,
            worldFlag: 'enc_market_crates_sorted',
            worldFlagNote: 'Red split a cheeky express payout with Coral in Market Lane.',
            outcomeSpeakerName: 'Coral',
            outcomeSpeakerColor: '#FF7F6B',
            outcomeTitle: 'Unexpectedly Fair',
            outcomeText:
              'Red flicks a couple of coins to Coral for staying quiet and keeps £10. Coral nods appreciatively: "Cheers, Red—solid hustle."',
            characterOutcomes: {
              red:
                'Red grins while pocketing £10: "Don\'t tell anyone I tipped you, Coral—ruins my reputation."',
            },
          },
        ],
      },
    },
  },

  forest_trailhead_survey: {
    id: 'forest_trailhead_survey',
    areaId: 'forest_edge_trail',
    title: "Yellow's Runaway Sketchbook",
    locationTag: 'Mossy Knoll · Whispering Trailhead',
    alertText: 'Random Event Nearby · Scattered Sketches on Trailhead',
    promptText: "Check Yellow's Sketches",
    accentColor: '#EAB308',
    propVisual: 'woodland_sketch_kit',
    x: 890,
    y: -36,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'visiting_actor',
      npcId: 'yellow',
      offsetX: 54,
      mood: 'happy',
    },
    speakerName: 'Yellow',
    speakerRole: 'Cheerful Woodland Sketcher',
    speakerColor: '#EAB308',
    defaultIntro:
      'A gust of pine breeze has scattered half a sketchbook across the mossy knoll beside a gingham picnic cloth and open watercolour tin!',
    characterIntros: {
      green:
        'Yellow waves excitedly from the mossy knoll: "Green!! Oh thank goodness—a huge gust just blew my woodland drawings everywhere! Don\'t look at page four, it\'s totally NOT you glaring at the chess board!"',
      blue:
        'Yellow giggles while chasing a loose sheet of paper: "Blue! Help me grab these before they blow toward Mossy Creek—I finally got the oak leaves right!"',
      black:
        'Yellow beams as Black walks up the knoll: "Hi Black! Don\'t step on the yellow paint tin—the wind just scattered my whole trail sketchbook!"',
      orange:
        'Yellow calls out happily: "Orange!! Race the wind for me—my best drawings just drifted behind those ferns!"',
      red:
        'Yellow blinks brightly as Red walks onto the knoll: "Oh—hi Red! Please don\'t burn my sketchbook! Actually, if you catch that flying page I\'ll draw you looking super cool!"',
      white:
        'Yellow smiles politely as White steps beside a stray drawing: "Oh, careful White—that\'s my favourite pine-ridge sketch right by your shoe!"',
    },
    choices: [
      {
        id: 'gather_sketch_pages',
        label: 'Gather the scattered sketchbook pages',
        nextStageId: 'yellow_sketch_reveal',
        outcomeSpeakerName: 'Yellow',
        outcomeSpeakerColor: '#EAB308',
        outcomeTitle: 'Pages Rescued!',
        outcomeText: '',
      },
      {
        id: 'ask_about_trail',
        label: 'Weight down her picnic cloth & chat about the woods',
        nextStageId: 'yellow_forest_chat',
        outcomeSpeakerName: 'Yellow',
        outcomeSpeakerColor: '#EAB308',
        outcomeTitle: 'Woodland Catch-Up',
        outcomeText: '',
      },
    ],
    stages: {
      yellow_sketch_reveal: {
        id: 'yellow_sketch_reveal',
        defaultPrompt:
          'Yellow clips every rescued page neatly back into the ring binder—revealing a surprisingly hilarious caricature of Green grumbling over the chess set! "You saved hours of drawing! Wait—I found this spare biscuit-tin change on the trail earlier, take it!"',
        characterPrompts: {
          green:
            'Yellow hides a giggle behind the binder: "Okay fine, page four IS you at the chess board—but I gave you super heroic eyebrows! Take my trail-treat change as a thank-you!"',
          blue:
            'Yellow beams as Blue hands over the neat stack: "Every corner still flat! Please take this spare snack change—I\'m already heading back to the garden anyway!"',
          black:
            'Yellow grins: "I even drew your orb floating in the margin, Black! Here—take this finder\'s change so you don\'t say I never give you anything."',
          orange:
            'Yellow laughs: "Fastest page rescue ever, Orange! Here\'s my spare arcade change—you earned it!"',
          red:
            'Yellow smiles fearlessly: "See? You\'re actually great at catching paper, Red! Here—take these coins I found by the oak roots!"',
          white:
            'Yellow appreciates White\'s careful stacking: "Not a single smudge! Here—take these stray coins from my picnic pouch as thanks!"',
        },
        choices: [
          {
            id: 'accept_picnic_coins',
            label: 'Accept the £9 thank-you coins & wish her well',
            rewardPounds: 9,
            worldFlag: 'enc_forest_sketchbook_returned',
            worldFlagNote: "Rescued Yellow's woodland sketchbook on Whispering Trailhead.",
            outcomeSpeakerName: 'Yellow',
            outcomeSpeakerColor: '#EAB308',
            outcomeTitle: 'Sketchbook Saved',
            outcomeText:
              'Yellow packs up her paint tin with a huge smile and presses £9 into your hand before waving off toward the garden gate.',
            characterOutcomes: {
              green:
                'Green pockets the £9 and cracks a small smile: "Alright, the eyebrows ARE pretty accurate. See you back at the house, Yellow."',
              blue:
                'Blue accepts the £9 warmly and helps tuck the paint box safely into Yellow\'s tote bag.',
              black:
                'Black pockets the £9: "Keep drawing me looking cool and we\'re square."',
              orange:
                'Orange cheers over the £9: "YES!! Thanks Yellow!!"',
              red:
                'Red grunts, pockets the £9, and admits the drawing of Green actually made him laugh.',
              white:
                'White accepts the £9 politely: "A surprisingly lively portfolio, Yellow."',
            },
          },
          {
            id: 'add_quick_doodle',
            label: 'Add a quick signature sketch on the back page',
            rewardPounds: 11,
            worldFlag: 'enc_forest_sketchbook_returned',
            worldFlagNote: "Signed Yellow's woodland sketchbook on Whispering Trailhead.",
            outcomeSpeakerName: 'Yellow',
            outcomeSpeakerColor: '#EAB308',
            outcomeTitle: 'Collector\'s Edition Sketchbook!',
            outcomeText:
              'Yellow gasps with delight at your signature doodle on the back cover and insists on handing over £11 from her biscuit-tin savings!',
            characterOutcomes: {
              green:
                'Green draws a surprisingly neat little house emblem—Yellow cheers and insists on giving him £11.',
              blue:
                'Blue sketches a clean geometric star in the corner. Yellow loves it and hands over £11.',
              black:
                'Black draws a tiny deadpan stick-face saying "womp womp." Yellow laughs so hard she hands over £11.',
              orange:
                'Orange draws a blazing arcade cabinet with flame stripes. Yellow cheers and pays £11.',
              red:
                'Red scratches a sharp crimson emblem into the margin—Yellow declares it super dramatic and hands over £11.',
              white:
                'White sketches a crisp architectural silhouette of the pines. Yellow is amazed and insists on £11.',
            },
          },
        ],
      },

      yellow_forest_chat: {
        id: 'yellow_forest_chat',
        defaultPrompt:
          'Yellow pins the picnic cloth down with two smooth pebbles: "Thanks! Oh—if you\'re heading deeper east, I saw Aquamarine splashing around near Mossy Creek earlier and Cyan jogging past the birch trees!"',
        characterPrompts: {
          green:
            'Yellow grins up at Green: "Honestly, it\'s nice out here when nobody\'s yelling over the sofa! Oh—I found a little coin pouch tucked under the signpost roots earlier."',
          blue:
            'Yellow smiles warmly: "I spotted Cyan jogging out near the Birch Glade too—the whole forest is lively today! Hey, take these trail coins I picked up by the oak."',
          black:
            'Yellow laughs softly: "Quiet out here, isn\'t it, Black? Way better than Purple complaining about the third-floor stairs. Here—I found stray change near the moss!"',
          orange:
            'Yellow points east toward the pines: "Cyan\'s got agility cones set up over in the Birch Glade if you want to race! Oh, and take this spare change I found!"',
          red:
            'Yellow tilts her head cheerfully: "Even you look calmer out under the pines, Red! Here—found some coins by the trailhead boulder, take them!"',
          white:
            'Yellow nods thoughtfully: "The view from Pine Ridge is incredible today, White. Oh—I found these stray coins beneath the picnic pebble earlier!"',
        },
        choices: [
          {
            id: 'take_trail_reward',
            label: 'Thank her for the woodland tip & collect £10',
            rewardPounds: 10,
            worldFlag: 'enc_forest_sketchbook_returned',
            worldFlagNote: 'Chatted with Yellow and gathered trail notes at Whispering Trailhead.',
            outcomeSpeakerName: 'Yellow',
            outcomeSpeakerColor: '#EAB308',
            outcomeTitle: 'Friendly Trail Notes',
            outcomeText:
              'You pocket £10 and trade a wave with Yellow as the pine breeze settles peacefully over Whispering Trailhead.',
            characterOutcomes: {
              green:
                'Green pockets £10: "Good tip, Yellow. Don\'t stay out past dusk."',
              blue:
                'Blue notes Yellow\'s sightings cleanly and thanks her for the £10.',
              black:
                'Black pockets £10: "Peaceful woods and free cash. Rare combo."',
              orange:
                'Orange pockets £10 and immediately looks east toward Cyan\'s cones: "Awesome!!"',
              red:
                'Red takes the £10 with a smirk: "Tell Green I didn\'t wreck your garden."',
              white:
                'White accepts the £10 with a polite nod: "Useful reconnaissance, Yellow."',
            },
          },
          {
            id: 'check_notes_together',
            label: 'Swap notes on the hidden creek hollow',
            rewardPounds: 8,
            worldFlag: 'enc_forest_sketchbook_returned',
            worldFlagNote: 'Shared forest hollow notes with Yellow on Whispering Trailhead.',
            outcomeSpeakerName: 'Yellow',
            outcomeSpeakerColor: '#EAB308',
            outcomeTitle: 'Woodland Explorers',
            outcomeText:
              'Yellow jots down your forest notes in bright yellow ink and insists on sharing £8 from her snack jar for the local lore.',
            characterOutcomes: {
              green:
                'Green warns her to watch her step around the muddy creek bank. Yellow smiles and hands over £8.',
              blue:
                'Blue helps Yellow mark the safest timber bridge crossing and receives £8.',
              black:
                'Black mentions the root hollow shortcut casually—Yellow scribbles it down excitedly and hands over £8.',
              orange:
                'Orange enthusiastically describes every bouncing log along the creek. Yellow laughs and gives him £8.',
              red:
                'Red brags about smashing dry-root barricades in one hit. Yellow laughs and slips him £8.',
              white:
                'White sketches the creek elevation accurately for Yellow\'s map and accepts £8.',
            },
          },
        ],
      },
    },
  },

  forest_creek_stray_parcel: {
    id: 'forest_creek_stray_parcel',
    areaId: 'forest_creek_crossing',
    title: 'Mossy Creek Stray Parcel',
    locationTag: 'East Bank · Mossy Creek',
    alertText: 'Random Event Nearby · Rescued Parcel by Mossy Creek',
    promptText: 'Check Creek Parcel',
    accentColor: '#38D9C5',
    propVisual: 'creek_parcel_crate',
    x: 2960,
    y: 0,
    interactRange: 118,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'visiting_actor',
      npcId: 'aquamarine',
      offsetX: 56,
      mood: 'happy',
    },
    speakerName: 'Aquamarine',
    speakerRole: "Turquoise's Childhood Friend",
    speakerColor: '#38D9C5',
    defaultIntro:
      'A waterproof courier satchel and a damp wooden crate sit drying on the sunlit East Bank surrounded by neat ripples of creek water!',
    characterIntros: {
      green:
        'Aquamarine waves enthusiastically beside the drying satchel: "Hi Green!! I spotted this bag floating under the timber bridge and floated it right out with my water power! Wait—can you read the soggy tag?"',
      blue:
        'Aquamarine grins proudly as Blue walks up: "Hey Blue! Look what I fished out of Mossy Creek—zero water damage inside! Think it belongs to Rainbow Mart?"',
      black:
        'Aquamarine tilts her head cheerfully at Black: "Oh hi Black! I rescued a courier parcel from the creek—don\'t worry, I checked, it\'s definitely not Wotsits this time!"',
      orange:
        'Aquamarine laughs as Orange hops up the east bank: "Whoa, careful of the puddle, Orange! I pulled this waterproof bag straight out of the stream!"',
      red:
        'Aquamarine blinks cheerfully at Red—completely unfazed: "Hi Red! Can you help dry the label a tiny bit? Not TOO hot though, I don\'t want to toast the receipt!"',
      white:
        'Aquamarine beams at White: "Oh hi! You look super clever like Turquoise—can you tell which shop this courier code belongs to?"',
    },
    choices: [
      {
        id: 'read_smudged_label',
        label: 'Inspect the waterproof tag & courier slip',
        nextStageId: 'aqua_parcel_owner',
        outcomeSpeakerName: 'Aquamarine',
        outcomeSpeakerColor: '#38D9C5',
        outcomeTitle: 'Courier Slip Decoded',
        outcomeText: '',
      },
      {
        id: 'compliment_water_save',
        label: 'Praise her aquakinesis & help dry the satchel',
        nextStageId: 'aqua_turquoise_chat',
        outcomeSpeakerName: 'Aquamarine',
        outcomeSpeakerColor: '#38D9C5',
        outcomeTitle: 'Clean Water Rescue',
        outcomeText: '',
      },
    ],
    stages: {
      aqua_parcel_owner: {
        id: 'aqua_parcel_owner',
        defaultPrompt:
          'You wipe the plastic sleeve clear: "TOWN COURIER — RETURN TO DESK FOR £12 FINDER\'S CREDIT — STAMPED PRE-PAID." Aquamarine gasps: "Ooh, twelve whole pounds! You decoded it, so what should we do with the voucher?"',
        characterPrompts: {
          green:
            'Aquamarine beams: "Twelve pounds! Honestly, I\'m just glad it didn\'t float all the way down the ravine—you grab the finder\'s voucher or we can split it!"',
          blue:
            'Aquamarine smiles warmly: "Good eye, Blue! I\'d totally have read that upside down. Want the full finder\'s credit or a fair split?"',
          black:
            'Aquamarine grins: "Pre-paid courier credit, completely legal! Take the £12 voucher or split it with me for smoothies!"',
          orange:
            'Aquamarine laughs: "Whoa, imagine how many arcade tokens twelve quid buys, Orange!"',
          red:
            'Aquamarine shrugs happily: "Hey, finders keepers—or splitters! Totally up to you, Red!"',
          white:
            'Aquamarine claps her hands: "Knew you\'d read that code in two seconds! Voucher\'s right inside the clip."',
        },
        choices: [
          {
            id: 'claim_finder_credit',
            label: 'Log the courier slip & claim the £12 finder\'s credit',
            rewardPounds: 12,
            worldFlag: 'enc_creek_parcel_rescued',
            worldFlagNote: 'Logged the rescued Mossy Creek courier parcel.',
            outcomeSpeakerName: 'Aquamarine',
            outcomeSpeakerColor: '#38D9C5',
            outcomeTitle: 'Parcel Logged & Secured',
            outcomeText:
              'You set the dry satchel neatly by the trail marker for pickup and pocket the £12 pre-paid finder\'s credit. Aquamarine gives you two big thumbs-up!',
            characterOutcomes: {
              green:
                'Green clips the slip cleanly onto the marker post and pockets £12: "Nice rescue, Aquamarine."',
              blue:
                'Blue writes down the exact pickup location on the slip and happily claims the £12 credit.',
              black:
                'Black pockets £12: "Legally acquired town money. Judge Teal can\'t even complain about this one."',
              orange:
                'Orange jumps in the air clutching £12: "YES!! Creek treasure!!"',
              red:
                'Red snatches the £12 credit with a grin: "Not bad for a puddle kid."',
              white:
                'White files the courier confirmation cleanly and accepts £12.',
            },
          },
          {
            id: 'split_with_aquamarine',
            label: 'Split the rescue credit fairly with Aquamarine (£8)',
            rewardPounds: 8,
            worldFlag: 'enc_creek_parcel_rescued',
            worldFlagNote: 'Split the Mossy Creek parcel rescue reward with Aquamarine.',
            outcomeSpeakerName: 'Aquamarine',
            outcomeSpeakerColor: '#38D9C5',
            outcomeTitle: 'Team Effort!',
            outcomeText:
              'Aquamarine insists you take the bigger £8 share while she happily keeps £4 for a chilled fruit drink in Town Centre.',
            characterOutcomes: {
              green:
                'Green nods warmly: "Fair\'s fair—you fished it out of the creek." Aquamarine beams.',
              blue:
                'Blue insists on splitting fairly—Aquamarine still pushes £8 into his hand with a huge grin.',
              black:
                'Black shrugs and takes £8: "You did the wet work. Keep the rest." Aquamarine cheers.',
              orange:
                'Orange high-fives Aquamarine and happily pockets £8.',
              red:
                'Red tosses Aquamarine a few coins and keeps £8: "Don\'t make a habit of this."',
              white:
                'White divides the credit cleanly and accepts £8: "Credit where due."',
            },
          },
        ],
      },

      aqua_turquoise_chat: {
        id: 'aqua_turquoise_chat',
        defaultPrompt:
          'Aquamarine spins a tiny gleaming water droplet on her fingertip: "Wait until I tell Turquoise I rescued a parcel without flooding the path! Oh—there\'s a waterproof finder\'s pouch clipped right to the strap!"',
        characterPrompts: {
          green:
            'Aquamarine laughs brightly: "Turquoise always tells me I\'m a bit scatterbrained, so rescuing a whole crate cleanly is HUGE! Take the finder\'s pouch, Green!"',
          blue:
            'Aquamarine beams: "Our colour powers really DO make a great team, Blue! Here—grab the finder\'s reward from the strap!"',
          black:
            'Aquamarine grins: "Zero sogginess, zero drama! Take the finder\'s pouch, Black—I\'m heading back to tell Turquoise!"',
          orange:
            'Aquamarine laughs as Orange watches the floating water droplet: "Cool, right?! Take the courier reward inside the pocket!"',
          red:
            'Aquamarine smiles warmly: "Thanks for not melting the label, Red! Grab the finder\'s pouch before it dries out!"',
          white:
            'Aquamarine nods proudly: "Controlled aquakinesis—Turquoise would give that a 10 out of 10! Here\'s the courier pouch!"',
        },
        choices: [
          {
            id: 'log_delivery_voucher',
            label: 'Secure the dry satchel & accept £11',
            rewardPounds: 11,
            worldFlag: 'enc_creek_parcel_rescued',
            worldFlagNote: 'Helped Aquamarine dry and secure the Mossy Creek satchel.',
            outcomeSpeakerName: 'Aquamarine',
            outcomeSpeakerColor: '#38D9C5',
            outcomeTitle: 'Dry & Delivered',
            outcomeText:
              'You prop the crate cleanly beside the overlook trail and collect £11 from the finder\'s pouch as Aquamarine waves goodbye.',
            characterOutcomes: {
              green:
                'Green pockets £11: "Say hi to Turquoise next time you head out to the desert."',
              blue:
                'Blue pockets £11 and gives Aquamarine an encouraging thumbs-up.',
              black:
                'Black pockets £11: "Tell Turquoise her lab\'s still standing. Mostly."',
              orange:
                'Orange cheers over £11: "Show me that water trick again sometime!!"',
              red:
                'Red pockets £11: "Yeah, yeah—tell Turquoise to lock her lab door."',
              white:
                'White accepts £11 with a courteous nod: "Well executed, Aquamarine."',
            },
          },
          {
            id: 'trade_desert_news',
            label: 'Swap a quick update about Turquoise & take £9',
            rewardPounds: 9,
            worldFlag: 'enc_creek_parcel_rescued',
            worldFlagNote: 'Shared Turquoise updates with Aquamarine by Mossy Creek.',
            outcomeSpeakerName: 'Aquamarine',
            outcomeSpeakerColor: '#38D9C5',
            outcomeTitle: 'Old Friends Caught Up',
            outcomeText:
              'Aquamarine brightens hearing Turquoise is doing fine out in her desert lab, insisting you keep £9 for helping sort out the parcel.',
            characterOutcomes: {
              green:
                'Green reassures Aquamarine that Turquoise is busy tinkering safely. She smiles warmly and hands over £9.',
              blue:
                'Blue shares a detailed update on Turquoise\'s lab relays. Aquamarine beams and hands over £9.',
              black:
                'Black confirms Turquoise still hasn\'t blown up the dunes. Aquamarine laughs and hands over £9.',
              orange:
                'Orange tells Aquamarine all about the glowing potions. She giggles and hands over £9.',
              red:
                'Red grumbles that Turquoise\'s lab door is way too sturdy. Aquamarine laughs and passes over £9.',
              white:
                'White notes Turquoise\'s inventions remain admirably ambitious. Aquamarine beams and hands over £9.',
            },
          },
        ],
      },
    },
  },

  forest_glade_sparring_scout: {
    id: 'forest_glade_sparring_scout',
    areaId: 'forest_sunlit_glade',
    title: 'Birch Glade Agility Camp',
    locationTag: 'West Birch Terrace · Sunlit Birch Glade',
    alertText: 'Random Event Nearby · Birch Glade Training Camp',
    promptText: "Check Cyan's Camp",
    accentColor: '#06B6D4',
    propVisual: 'glade_training_camp',
    x: 800,
    y: -48,
    interactRange: 120,
    lifetimeFrames: DEFAULT_ENCOUNTER_LIFETIME,
    physicalPresence: {
      mode: 'visiting_actor',
      npcId: 'cyan',
      offsetX: 58,
      mood: 'focused',
    },
    sparConfig: {
      defaultOpponentId: 'blue',
      fallbackOpponentId: 'orange',
      arenaTheme: 'bright_sky',
    },
    speakerName: 'Cyan',
    speakerRole: 'After-School Training Coach',
    speakerColor: '#06B6D4',
    defaultIntro:
      'A neat row of timber agility cones and a folded sports mat are laid out on the sunlit birch terrace just west of the COLOURS High rear gate!',
    characterIntros: {
      green:
        'Cyan whistles over from the timber cones: "Yo Green! Slipped out past the Brick Yard gate for some fresh-air footwork—fancy testing whether you\'re still the quickest housemate?"',
      blue:
        'Cyan grins beside his training cones: "Hey Blue! No textbooks allowed in the Birch Glade—step up for a quick agility check or a sunlit spar!"',
      black:
        'Cyan taps a stopwatch beside the cones: "Black! Out in actual sunlight? Don\'t tell me you\'re scared of a little after-school cardio!"',
      orange:
        'Cyan laughs as Orange sprints onto the terrace: "Knew you\'d find my glade course first, Orange! Reckon you can clear my cone weave without knocking one over?"',
      red:
        'Cyan stops tossing his water bottle as Red steps between the birches: "Whoa—Red in the Birch Glade! If you\'re looking for action, keep it to the cones or a proper spar!"',
      white:
        'Cyan eyes White across the clearing: "Didn\'t expect to see you out by the school woods, White. Want to test those crisp reflexes on an open field?"',
    },
    choices: [
      {
        id: 'banter_about_gate',
        label: 'Trade banter & warm up on the terrace',
        nextStageId: 'cyan_glade_challenge',
        outcomeSpeakerName: 'Cyan',
        outcomeSpeakerColor: '#06B6D4',
        outcomeTitle: 'Warm-Up Ready',
        outcomeText: '',
      },
      {
        id: 'test_cone_run',
        label: 'Walk the timber cone course & eye the timer',
        nextStageId: 'cyan_glade_challenge',
        outcomeSpeakerName: 'Cyan',
        outcomeSpeakerColor: '#06B6D4',
        outcomeTitle: 'Course Sized Up',
        outcomeText: '',
      },
      {
        id: 'brazen_smash_cones',
        label: 'Boast you can clear the whole camp in three seconds flat',
        requiresBrazenBluff: true,
        nextStageId: 'cyan_bluff_wager',
        outcomeSpeakerName: 'Cyan',
        outcomeSpeakerColor: '#06B6D4',
        outcomeTitle: 'Stakes Raised!',
        outcomeText: '',
      },
    ],
    stages: {
      cyan_glade_challenge: {
        id: 'cyan_glade_challenge',
        defaultPrompt:
          'Cyan clicks his stopwatch twice: "Alright, two ways to settle the Birch Glade challenge—run my timed cone-weave drill cleanly, or step up for a sunlit Quick Spar right now!"',
        characterPrompts: {
          green:
            'Cyan grins: "Winner takes the afternoon sports-club kitty—£11 for the cone drill, or £15 if you step into a Quick Spar!"',
          blue:
            'Cyan raises an eyebrow playfully: "No floating the cones with telekinesis—footwork drill or a proper Quick Spar, Blue!"',
          black:
            'Cyan smirks: "Come on, Black—show the birches some speed on the cones, or jump straight into a Quick Spar!"',
          orange:
            'Cyan laughs: "Try not to overshoot the final turn, Orange—cone drill or Quick Spar, your pick!"',
          red:
            'Cyan plants his feet: "Alright Red—show off on the cone weave, or prove it in a clean Quick Spar!"',
          white:
            'Cyan holds up the stopwatch: "Precision footwork or live combat—pick your test, White!"',
        },
        choices: [
          {
            id: 'glade_quick_spar',
            label: 'Take the Sunlit Quick Spar (£15 bounty)',
            triggersSpar: true,
            rewardPounds: 15,
            worldFlag: 'enc_glade_drill_cleared',
            worldFlagNote: 'Accepted Cyan\'s Sunlit Birch Glade Quick Spar challenge.',
            outcomeSpeakerName: 'Cyan',
            outcomeSpeakerColor: '#06B6D4',
            outcomeTitle: 'Birch Glade Spar Launched!',
            outcomeText: 'Stopwatch set—launching Quick Spar under the bright open sky!',
          },
          {
            id: 'beat_cone_drill',
            label: 'Run the timed timber cone-weave drill',
            rewardPounds: 11,
            worldFlag: 'enc_glade_drill_cleared',
            worldFlagNote: 'Cleared Cyan\'s Birch Glade agility cone drill.',
            outcomeSpeakerName: 'Cyan',
            outcomeSpeakerColor: '#06B6D4',
            outcomeTitle: 'New Glade Record!',
            outcomeText:
              'You weave cleanly between every timber cone without tipping a single one! Cyan whistles at the stopwatch and hands over the £11 challenge pot.',
            characterOutcomes: {
              green:
                'Green clears the weave with solid, heavy-footed bursts. Cyan grins and hands over £11: "Still got it, Green!"',
              blue:
                'Blue threads every cone cleanly without a hint of telekinesis. Cyan applauds and pays £11.',
              black:
                'Black glides through the cones looking utterly unbothered and still smashes the record. Cyan shakes his head laughing and hands over £11.',
              orange:
                'Orange tears through the course in a blur of orange sneakers! Cyan stares at the stopwatch in awe and pays £11.',
              red:
                'Red blasts through the turns kicking up silver-birch leaves—zero knocked cones—and collects £11.',
              white:
                'White maps the shortest tangent through every single cone and beats the clock effortlessly for £11.',
            },
          },
        ],
      },

      cyan_bluff_wager: {
        id: 'cyan_bluff_wager',
        defaultPrompt:
          'Cyan laughs out loud: "Three seconds flat?! Bold talk, Red—alright, put your pride where your mouth is! Beat the cones clean for £14, or take the Quick Spar for the full £15 pot!"',
        characterPrompts: {
          red:
            'Cyan spins the stopwatch around his finger: "Whole Brick Yard\'s gonna hear about this either way, Red—you backing up that boast?"',
        },
        choices: [
          {
            id: 'glade_bluff_spar',
            label: 'Back up the boast in a Quick Spar (£15)',
            triggersSpar: true,
            rewardPounds: 15,
            worldFlag: 'enc_glade_drill_cleared',
            worldFlagNote: 'Red backed up his Birch Glade boast in a Quick Spar.',
            outcomeSpeakerName: 'Cyan',
            outcomeSpeakerColor: '#06B6D4',
            outcomeTitle: 'Glade Showdown!',
            outcomeText: 'No holding back! Launching Quick Spar under the open sky!',
          },
          {
            id: 'kick_all_cones_clean',
            label: 'Blitz the cone course in an outrageous sprint (£14)',
            rewardPounds: 14,
            worldFlag: 'enc_glade_bluffed',
            worldFlagNote: 'Red won Cyan\'s raised Birch Glade speed wager.',
            outcomeSpeakerName: 'Cyan',
            outcomeSpeakerColor: '#06B6D4',
            outcomeTitle: 'Boast Delivered!',
            outcomeText:
              'Red tears down the birch terrace in a fiery streak—rattling every cone without tipping a single one! Cyan blinks at the stopwatch and pays out £14.',
            characterOutcomes: {
              red:
                'Red snatches the £14 and smirks: "Two point nine seconds, cone boy. Tell the school yard!"',
            },
          },
        ],
      },
    },
  },
};
