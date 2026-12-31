import type { FighterId } from '../engine/types';
import type {
  AreaId,
  ColouriteMood,
  ColouriteNpcId,
  DialogueLine,
  WorldMapLocationId,
} from './types';
import { getMapLocationIdForArea } from './worldMap';

// =============================================================================
// INTENTIONAL E-TO-INTERACT LOCATION & CHARACTER DIALOGUE CATALOG
// Triggered ONLY when the player approaches a physically present character
// (NPC or other playable character) and presses E to interact.
//
// Writing & Design Principles:
// - ZERO automatic triggers on area entry, landmark entry, or proximity.
// - ZERO conversations involving characters who are not physically present.
// - Every speaker is strictly either the character being spoken to (`npcId`)
//   or the currently controlled playable character (`activeAvatarId`).
// - Subtle location-influenced banter: the place shapes the mood or topic
//   organically without characters acting like tour guides or explaining
//   minimap routes, switches, shortcuts, or controls.
// - Distinct voices: `avatarOverrides` tailors player replies (and occasional
//   NPC reactions) so Green, Blue, Black, Orange, Red, and White each respond
//   in character instead of sharing generic one-size-fits-all lines.
// =============================================================================

export interface InteractiveDialogueBeatSpec {
  /** 'npc' = character being interacted with; 'player' = active controlled fighter */
  speaker: 'npc' | 'player';
  mood: ColouriteMood;
  text: string;
  /** Optional per-avatar overrides so each playable character speaks in their own voice */
  avatarOverrides?: Partial<
    Record<FighterId, { mood?: ColouriteMood; text: string }>
  >;
}

export interface LocationCharacterDialogueEntry {
  id: string;
  locationId: WorldMapLocationId;
  /** Optional area restriction within the location */
  areaIds?: readonly AreaId[];
  /** Character being interacted with (NPC or parked playable character) */
  npcId: ColouriteNpcId;
  /** Optional restriction to specific active controlled avatars */
  activeAvatarIds?: readonly FighterId[];
  beats: readonly InteractiveDialogueBeatSpec[];
}

export const LOCATION_CHARACTER_DIALOGUE_CATALOG: readonly LocationCharacterDialogueEntry[] = [
  // ===========================================================================
  // 1. GREEN'S HOUSE (loc_greens_house)
  // ===========================================================================
  {
    id: 'house_blue_green_guidelines',
    locationId: 'loc_greens_house',
    areaIds: ['greens_living_room', 'greens_front_yard', 'greens_garage'],
    npcId: 'blue',
    activeAvatarIds: ['green'],
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Hey Green — before you ask, I already cleared the juice cartons off the sofa. Page four of the Guidelines says tidy rooms prevent crashing out.",
      },
      {
        speaker: 'player',
        mood: 'annoyed',
        text: "I am NOT crashing out today, Blue. ...Although if Orange leaves his controllers on the stairs again, no promises.",
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Fair enough — I'll move his controllers before you trip on them. No promises about the crisp crumbs though.",
      },
    ],
  },
  {
    id: 'house_green_orange_snacks',
    locationId: 'loc_greens_house',
    areaIds: ['greens_living_room', 'greens_front_yard', 'greens_garage'],
    npcId: 'green',
    activeAvatarIds: ['orange'],
    beats: [
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Orange. Before you sprint out the front door — who ate the last crisps out of the kitchen?",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "UH!! Maybe it was Purple?! Wait — don't check upstairs, I gotta go check out Town Centre!!",
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Purple doesn't even eat crisps, Orange! Get back here!",
      },
    ],
  },
  {
    id: 'house_yellow_back_garden_clover',
    locationId: 'loc_greens_house',
    areaIds: ['greens_back_garden'],
    npcId: 'yellow',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "HI!! I just bounced so high on the trampoline I swear I saw Silver waving a spatula from two streets away!!",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "You're going to launch yourself into the neighbour's hedge if you keep bouncing like that, Yellow.",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "Yellow, please don't clear the fence — Olive's already glaring at our guttering.",
          },
          blue: {
            mood: 'nervous',
            text: "Please tell me you're at least bouncing in the middle of the mat, Yellow!",
          },
          black: {
            mood: 'smug',
            text: "If you land on the roof, I'm not fetching the ladder.",
          },
          orange: {
            mood: 'happy',
            text: "NO WAY!! Move over, bet I can bounce way higher than that!!",
          },
          red: {
            mood: 'annoyed',
            text: "Why am I listening to someone brag about a backyard trampoline?",
          },
          white: {
            mood: 'smug',
            text: "An inspiring triumph of enthusiasm over basic physics.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Relax, I've got total control!! ...Okay, maybe mostly control!!",
        avatarOverrides: {
          orange: {
            mood: 'happy',
            text: "YES!! Double bounce on three — don't tell Green!!",
          },
        },
      },
    ],
  },
  {
    id: 'house_gold_basement_gym',
    locationId: 'loc_greens_house',
    areaIds: ['greens_basement'],
    npcId: 'gold',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Yo, check the lighting down here! Basement Gym Vlog #42 is about to shatter the views record — pure natural Colourite strength, bro!",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Uh-huh. Just make sure Turquoise doesn't notice any missing bottles from her lab shelf.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Gold, you're shaking the floorboards upstairs. Also Turquoise is still asking about that missing vial.",
          },
          blue: {
            mood: 'nervous',
            text: "Wait — you DID ask Turquoise before borrowing anything from her lab, right?",
          },
          black: {
            mood: 'smug',
            text: "Pure natural strength, sure. Tell Turquoise I said hi when she checks her shelves.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Put me in the background of the vlog, I'll flex too!!",
          },
          red: {
            mood: 'smug',
            text: "All that lifting and you still wouldn't last ten seconds against me, bro.",
          },
          white: {
            mood: 'smug',
            text: "Remarkable how loud a man can be while lifting a single dumbbell.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Whoa, keep your voice down! These dumbbells are 100% legit, I swear!",
        avatarOverrides: {
          orange: {
            mood: 'happy',
            text: "Haha, alright little bro — just don't mention Turquoise on camera!",
          },
          red: {
            mood: 'intense',
            text: "Hey, don't wreck the lighting setup! We're live in three!",
          },
        },
      },
    ],
  },
  {
    id: 'house_purple_upstairs_sketch',
    locationId: 'loc_greens_house',
    areaIds: ['greens_house_upstairs'],
    npcId: 'purple',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Hey. Just sketching by the landing window before everybody starts yelling downstairs again.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Give it five minutes — someone's bound to lose a remote or accuse Orange of eating their snacks.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "I don't yell THAT much! ...Okay, maybe when nobody washes a single plate.",
          },
          orange: {
            mood: 'happy',
            text: "Ooh, whatcha drawing?! Draw me beating Black at the arcade!!",
          },
          black: {
            mood: 'chill',
            text: "Smart. Downstairs has been loud since nine this morning.",
          },
          red: {
            mood: 'annoyed',
            text: "Riveting hobby. Watching clouds from a hallway.",
          },
          white: {
            mood: 'chill',
            text: "At least someone in this house appreciates silence.",
          },
        },
      },
    ],
  },
  {
    id: 'house_black_upstairs_banter',
    locationId: 'loc_greens_house',
    areaIds: ['greens_house_upstairs', 'greens_house_third_floor', 'greens_living_room'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Look who finally wandered up here. Let me guess — Wi-Fi acting up or Green's lecturing everybody about mugs in the sink again?",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Bit of both, honestly. Thought I'd hide up here for a minute.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Two of those mugs are YOURS, Black! One of them's been there since Thursday!",
          },
          blue: {
            mood: 'nervous',
            text: "Actually, the Wi-Fi's fine — I just wanted to check nobody left the tap running.",
          },
          orange: {
            mood: 'happy',
            text: "Neither!! I'm hiding because Green noticed the crisps are gone!!",
          },
          red: {
            mood: 'annoyed',
            text: "Don't flatter yourself, I'm not hiding from anybody.",
          },
          white: {
            mood: 'smug',
            text: "Domestic chaos does seem to be this house's primary export.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Womp womp. Wake me up when somebody orders takeaway.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "It's soaking, Green. That's a valid kitchen strategy.",
          },
          orange: {
            mood: 'smug',
            text: "Bold move hiding ten feet away from the guy who owns the house, kid.",
          },
        },
      },
    ],
  },
  {
    id: 'greens_yard_olive_landlord',
    locationId: 'loc_greens_house',
    areaIds: ['greens_front_yard'],
    npcId: 'olive',
    beats: [
      {
        speaker: 'npc',
        mood: 'focused',
        text: "Right. Fresh scuff on the porch railing, mystery dent in the garage door, and someone's been bouncing hard enough out back to rattle the guttering.",
      },
      {
        speaker: 'player',
        mood: 'nervous',
        text: "Wait — you're not raising the rent on Green's House again, are you, Olive?",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "Hey Olive! Uh—that scuff was definitely already there! Please don't add another tax line to the bill!",
          },
          black: {
            mood: 'smug',
            text: "Blame Yellow and Orange. I haven't touched a single piece of drywall all week.",
          },
          orange: {
            mood: 'nervous',
            text: "I DIDN'T DENT THE GARAGE DOOR!! ...Wait, how big is the dent?",
          },
          red: {
            mood: 'smug',
            text: "Not my house, not my problem. Charge Green double if you want.",
          },
          white: {
            mood: 'smug',
            text: "Frankly, it's impressive the structure is still standing at all.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Not today. Just keep everybody from knocking through another wall before quarter-end.",
      },
    ],
  },

  // ===========================================================================
  // 2. OAK LANE / NEIGHBOURHOOD STREET (loc_oak_lane)
  // ===========================================================================
  {
    id: 'oak_lane_silver_waffle_pitch',
    locationId: 'loc_oak_lane',
    areaIds: ['neighbourhood_street'],
    npcId: 'silver',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Step right up!! Silver's Waffle Stand has a ONE-DAY-ONLY Oak Lane special — 60% off, down to a bargain £54.99!",
      },
      {
        speaker: 'player',
        mood: 'annoyed',
        text: "Silver, £54.99 is STILL the price of an entire week's shopping!",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Silver, sixty percent off WHAT?! Who's paying over a hundred quid for batter?!",
          },
          blue: {
            mood: 'nervous',
            text: "Er... I'd love to support a local business, Silver, truly, I just don't carry fifty-five pounds for breakfast.",
          },
          black: {
            mood: 'smug',
            text: "Incredible deal. Still walking straight past.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA, sixty percent off?! Wait—I only have three pounds fifty, does that get me a crumb?!",
          },
          red: {
            mood: 'annoyed',
            text: "Fifty-five quid for a waffle?! You're robbing people in broad daylight!",
          },
          white: {
            mood: 'smug',
            text: "A truly audacious pricing model. I almost respect the nerve.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Artisan batter doesn't come cheap! Come back when you're feeling waffley!",
      },
    ],
  },
  {
    id: 'oak_lane_silver_ep6_lifeguard',
    locationId: 'loc_oak_lane',
    areaIds: ['neighbourhood_street'],
    npcId: 'silver',
    activeAvatarIds: ['green'],
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Officer Green!! Remember when we sat through that doughnut break and I told you I only became a police officer because I was too young to be a lifeguard?!",
      },
      {
        speaker: 'player',
        mood: 'annoyed',
        text: "Silver, that STILL makes zero sense! How is the swimming pool stricter than the COLOURS Police Station?!",
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Pool safety is serious business! Now grab a £54.99 waffle — 60% off for former partners!",
      },
    ],
  },
  {
    id: 'oak_lane_brown_conscience',
    locationId: 'loc_oak_lane',
    areaIds: ['neighbourhood_street'],
    npcId: 'brown',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "My phone's buzzed six times in ten minutes. I haven't even checked the screen and I already know it's Red.",
      },
      {
        speaker: 'player',
        mood: 'neutral',
        text: "Let me guess — another 'brilliant' plan he wants you to take the blame for?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Good call ignoring him, Brown. Every time he starts texting, somebody's fence ends up flattened.",
          },
          blue: {
            mood: 'happy',
            text: "Honestly, I'm really glad you're taking a break from his schemes, Brown.",
          },
          black: {
            mood: 'smug',
            text: "Put him on mute. Best thing I ever did with half our group chat.",
          },
          orange: {
            mood: 'happy',
            text: "Ooh, is he mad about something?! He's ALWAYS mad about something!!",
          },
          white: {
            mood: 'smug',
            text: "Red does tend to confuse shouting with leadership.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Yeah, honestly? I'd rather just hang out here in the fresh air than get dragged into another desert mess.",
      },
    ],
  },
  {
    id: 'oak_lane_brown_red_tension',
    locationId: 'loc_oak_lane',
    areaIds: ['neighbourhood_street'],
    npcId: 'brown',
    activeAvatarIds: ['red'],
    beats: [
      {
        speaker: 'npc',
        mood: 'neutral',
        text: "Oh — hey, Red. Look, I know I usually back you up, man, but what you're pulling out by the desert feels way too far.",
      },
      {
        speaker: 'player',
        mood: 'annoyed',
        text: "Since when do you grow a conscience on Oak Lane, Brown?! Whatever, I don't need backup anyway!",
      },
    ],
  },

  // ===========================================================================
  // 3. COLOURS HIGH SCHOOL (loc_colours_high)
  // ===========================================================================
  {
    id: 'school_cyan_laps_chat',
    locationId: 'loc_colours_high',
    areaIds: ['school_grounds'],
    npcId: 'cyan',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Lap nineteen!! Invited Gold to come run with me this morning and he looked at me like I'd suggested jumping off a bridge.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Sounds about right — Gold's idea of cardio is walking downstairs to film himself lifting.",
        avatarOverrides: {
          green: {
            mood: 'happy',
            text: "Haha, don't feel bad — he told me lifting a protein shake counts as endurance training.",
          },
          blue: {
            mood: 'chill',
            text: "Nineteen laps?! Make sure you're actually drinking water between sets, Cyan.",
          },
          black: {
            mood: 'smug',
            text: "Gold had the right idea. Running in circles for fun sounds like a punishment.",
          },
          red: {
            mood: 'smug',
            text: "All that jogging and you're still slower than a decent punch, Cyan.",
          },
          white: {
            mood: 'smug',
            text: "Gold does prefer exercises that allow him to stare at a mirror.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Haha, exact words he used!! Wait till he realises arms alone can't win a footrace!",
      },
    ],
  },
  {
    id: 'school_cyan_orange_race',
    locationId: 'loc_colours_high',
    areaIds: ['school_grounds'],
    npcId: 'cyan',
    activeAvatarIds: ['orange'],
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Yo Orange! Ready for a sprint from the Sports Quad to the school gates? No wall-kicking shortcuts!",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "WHAT?! Wall-kicking is my best move!! Okay fine, straight sprint — I'm STILL gonna beat you!!",
      },
    ],
  },
  {
    id: 'school_rose_hallway_watch',
    locationId: 'loc_colours_high',
    areaIds: ['school_hallway'],
    npcId: 'rose',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Walk, don't sprint down the corridor — the vice principal already has detention packed twice a week.",
      },
      {
        speaker: 'player',
        mood: 'neutral',
        text: "Relax, I'm barely moving. Somebody else must've set him off today.",
        avatarOverrides: {
          orange: {
            mood: 'nervous',
            text: "That wasn't sprinting!! That was... enthusiastic power-walking!!",
          },
          green: {
            mood: 'chill',
            text: "Hey, I'm just walking! Tell that to Cyan and Orange next time they race past the lockers.",
          },
          black: {
            mood: 'smug',
            text: "Rose, have you ever seen me sprint indoors in my entire life?",
          },
          blue: {
            mood: 'nervous',
            text: "Oh! Sorry — I wasn't running, I swear! Rule twelve is strictly walking pace!",
          },
          red: {
            mood: 'annoyed',
            text: "Since when are you hallway monitor? I walk however fast I want.",
          },
          white: {
            mood: 'smug',
            text: "Running in a corridor is beneath me anyway.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Tell that to whoever left trainer skid marks right past the lockers yesterday.",
        avatarOverrides: {
          black: {
            mood: 'happy',
            text: "Fair point. If you ran, I'd assume the building was on fire.",
          },
        },
      },
    ],
  },
  {
    id: 'school_pink_classroom_notes',
    locationId: 'loc_colours_high',
    areaIds: ['classroom_year13'],
    npcId: 'pink',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Oh hey! I finally finished organising the Year 13 study notes — and nobody set off a prank alarm this period!",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "A new record for COLOURS High. Keep the chalk safe from Orange.",
        avatarOverrides: {
          orange: {
            mood: 'happy',
            text: "HEY!! I only drew ONE moustache on the board, and it was hilarious!!",
          },
          blue: {
            mood: 'happy',
            text: "Colour-coded tabs too? Honestly, Pink, that's a thing of beauty.",
          },
          black: {
            mood: 'chill',
            text: "Give it ten minutes. The quiet never lasts past lunch.",
          },
          red: {
            mood: 'annoyed',
            text: "Study notes. Thrilling. Glad I stopped by.",
          },
          white: {
            mood: 'chill',
            text: "Rare to see competence inside these four walls.",
          },
        },
      },
    ],
  },

  // ===========================================================================
  // 4. TOWN CENTRE (loc_town_centre)
  // ===========================================================================
  {
    id: 'town_centre_green_plaza',
    locationId: 'loc_town_centre',
    areaIds: ['town_centre'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Tell me how I walked all the way into town for ONE errand and completely forgot what I came out here to buy.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Probably crisps. It's always crisps.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "Did you write it on a list? Because I have a spare notepad right here if you need one!",
          },
          black: {
            mood: 'smug',
            text: "Classic. Definitely crisps. Or dish soap — the kitchen's been out since Monday.",
          },
          orange: {
            mood: 'happy',
            text: "OOOH!! Maybe you came out here to buy me a slushie!!",
          },
          red: {
            mood: 'smug',
            text: "Hahaha, big brain leader of the house can't even remember a shopping list!",
          },
          white: {
            mood: 'smug',
            text: "Inspiring focus, Green. Truly.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Not helping. If I walk back empty-handed, Yellow's going to ask where the biscuits are.",
      },
    ],
  },
  {
    id: 'town_centre_blue_hub',
    locationId: 'loc_town_centre',
    areaIds: ['town_centre'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "I swear Orange was standing right next to me thirty seconds ago. I blinked once to check my watch and he vanished into the crowd.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Check the arcade. He's either spending his pocket money or yelling at a high-score screen.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Don't panic, Blue — he's definitely glued to an arcade cabinet. Every single time.",
          },
          black: {
            mood: 'chill',
            text: "Give him five minutes. He'll run out of coins and wander back asking for two quid.",
          },
          red: {
            mood: 'smug',
            text: "Sounds like a win to me. Way quieter without the little loudmouth.",
          },
          white: {
            mood: 'smug',
            text: "Hardly a mystery, Blue. Follow the noise.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Why does nobody else worry when he disappears in the middle of town?!",
      },
    ],
  },
  {
    id: 'town_centre_orange_plaza',
    locationId: 'loc_town_centre',
    areaIds: ['town_centre'],
    npcId: 'orange',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Wait — don't tell Green, okay? I brought ALL my pocket money today and I can't decide between giant snacks or trying to wreck Black's arcade score.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Get the snacks — at least you know you'll win that one.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Orange... you are literally telling Green right now.",
          },
          black: {
            mood: 'smug',
            text: "Save your coins, kid. You aren't touching my leaderboard score.",
          },
          blue: {
            mood: 'nervous',
            text: "Maybe only spend half of it? That way you still have bus fare home!",
          },
          red: {
            mood: 'smug',
            text: "Spend all of it! Green's face when you show up broke is always hilarious.",
          },
          white: {
            mood: 'smug',
            text: "A truly agonising financial dilemma.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Ugh!! Why is every single decision so hard?!",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "WAIT—I MEANT DON'T TELL BLUE!! Haha, hi Green!!",
          },
        },
      },
    ],
  },
  {
    id: 'town_centre_aquamarine_turquoise',
    locationId: 'loc_town_centre',
    areaIds: ['town_centre'],
    npcId: 'aquamarine',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Ooh, hi!! Turquoise got SO mad at me earlier because her toaster was smoking and I tried to cool it down with a splash of water!",
      },
      {
        speaker: 'player',
        mood: 'nervous',
        text: "Aquamarine... please tell me the toaster wasn't still plugged in.",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "Wait — you threw water on an electrical appliance?! No wonder Turquoise lost her mind!",
          },
          blue: {
            mood: 'nervous',
            text: "Oh no! Never mix water and plug sockets, Aquamarine — that's page one of safety!",
          },
          black: {
            mood: 'smug',
            text: "Incredible problem-solving. How's her kitchen looking now?",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Did it shoot sparks?! I bet it shot HUGE sparks!!",
          },
          red: {
            mood: 'smug',
            text: "Ha! Might actually pay to see Turquoise's face when that happened.",
          },
          white: {
            mood: 'smug',
            text: "Miraculous that the laboratory hasn't levelled the entire desert yet.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "I mean, it stopped smoking!! That technically counts as helping, right?!",
      },
    ],
  },

  // ===========================================================================
  // 5. RAINBOW MART (loc_rainbow_mart)
  // ===========================================================================
  {
    id: 'rainbow_mart_magenta_wotsits',
    locationId: 'loc_rainbow_mart',
    areaIds: ['rainbow_mart'],
    npcId: 'magenta',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Zipped in right before the rush! Still a whole shelf of £2.00 Wotsits left — way better deal than Silver's £54.99 waffles.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Honestly, anything's a better deal than Silver's stand. Leave a bag for the house!",
        avatarOverrides: {
          black: {
            mood: 'annoyed',
            text: "Don't mention £2 Wotsits in front of me. Those crisps cost me £300 last time.",
          },
          green: {
            mood: 'annoyed',
            text: "Please don't remind me about those Wotsits. I had to quit a job over one bag.",
          },
          orange: {
            mood: 'happy',
            text: "TWO POUNDS?! Save me the cheesy ones!!",
          },
          red: {
            mood: 'smug',
            text: "Silver's waffles are a scam anyway. Grab me the spicy crisps while you're there.",
          },
          white: {
            mood: 'smug',
            text: "A modest victory in budget snack acquisition.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'neutral',
        text: "Be polite at the checkout and I might save you two. You know I only give people one chance.",
        avatarOverrides: {
          black: {
            mood: 'smug',
            text: "Well yeah, paying for them first tends to keep the price at two quid, Black.",
          },
        },
      },
    ],
  },
  {
    id: 'rainbow_mart_magenta_speed_tip',
    locationId: 'loc_rainbow_mart',
    areaIds: ['rainbow_mart'],
    npcId: 'magenta',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Someone stacked the spicy crisps on the very top shelf again. Do I look like I have time to climb shelving?",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Hold on, I'll grab one down before you knock the whole display over.",
        avatarOverrides: {
          green: {
            mood: 'happy',
            text: "Finally being the tall one pays off — hang on, I've got it.",
          },
          black: {
            mood: 'smug',
            text: "Womp womp. Should've brought a step stool, Magenta.",
          },
          orange: {
            mood: 'happy',
            text: "Ooh! Give me a boost and I'll chuck three bags down!!",
          },
          blue: {
            mood: 'nervous',
            text: "Careful! If we pull from the bottom row the whole pyramid's coming down!",
          },
          red: {
            mood: 'smug',
            text: "Watch and learn — I'm grabbing the last packet for myself anyway.",
          },
          white: {
            mood: 'smug',
            text: "A tragic defeat at the hands of retail shelving.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Touch the last bag and I'll beat you to the till before you even blink.",
      },
    ],
  },

  // ===========================================================================
  // 6. THE ARCADE (loc_the_arcade)
  // ===========================================================================
  {
    id: 'arcade_orange_high_score',
    locationId: 'loc_the_arcade',
    areaIds: ['the_arcade'],
    npcId: 'orange',
    activeAvatarIds: ['green', 'red', 'white'],
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "HOLD EVERYTHING!! I just beat Black's top score on Ink Fighter Turbo by FOUR HUNDRED POINTS!!",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "No way — if Black sees that cabinet, he's gonna camp here until midnight.",
        avatarOverrides: {
          red: {
            mood: 'smug',
            text: "Ha! Serves Black right — wait till I smash BOTH your scores.",
          },
          white: {
            mood: 'smug',
            text: "Truly, a milestone for the history books.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Let him try!! I'm taking a photo of the screen before he unplugs the machine out of spite!!",
      },
    ],
  },
  {
    id: 'arcade_orange_black_rivalry',
    locationId: 'loc_the_arcade',
    areaIds: ['the_arcade'],
    npcId: 'orange',
    activeAvatarIds: ['black'],
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "OH!! BLACK!! Check the leaderboard on cabinet two!! Read those initials out loud!!",
      },
      {
        speaker: 'player',
        mood: 'annoyed',
        text: "Womp womp. Give me one coin and five minutes, Orange.",
      },
    ],
  },

  // ===========================================================================
  // 7. TOWN HALL (loc_town_hall)
  // ===========================================================================
  {
    id: 'town_hall_teal_order',
    locationId: 'loc_town_hall',
    areaIds: ['town_hall'],
    npcId: 'teal',
    beats: [
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Order! Someone left an empty crisp packet on the courthouse steps and I am THIS close to declaring a civic emergency!",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Relax, Judge Teal — it's one crisp packet, not a bank robbery.",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "Don't look at me! Nobody from my house even eats salt-and-vinegar!",
          },
          blue: {
            mood: 'nervous',
            text: "I didn't drop it, Judge Teal, I swear! I'll go put it in the bin right now!",
          },
          black: {
            mood: 'smug',
            text: "Definitely wasn't me. My crisp incidents happen indoors.",
          },
          orange: {
            mood: 'nervous',
            text: "Whoa, that's a crazy crime!! Definitely wasn't me either!!",
          },
          red: {
            mood: 'smug',
            text: "Oh no, a crisp packet! Call the army, Judge!",
          },
          white: {
            mood: 'smug',
            text: "Truly, the justice system rests in steady hands.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'neutral',
        text: "Hmmph. Fine. Three hundred pounds' worth of suspicion, reduced to a stern glare!",
      },
    ],
  },
  {
    id: 'town_hall_teal_civic_update',
    locationId: 'loc_town_hall',
    areaIds: ['town_hall'],
    npcId: 'teal',
    beats: [
      {
        speaker: 'npc',
        mood: 'neutral',
        text: "Let's see the afternoon docket... noise complaint on Oak Lane, unpaid waffle tax, and — hang on, why is there a receipt for a Stickman Land plushie stapled to this?",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Pretty sure you mixed your shopping bag into the court files again, Judge.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "How are you still allowed to hand out £300 fines when you can't even sort your own desk?!",
          },
          blue: {
            mood: 'nervous',
            text: "Er — should I help you file those properly before the next hearing, Judge Teal?",
          },
          black: {
            mood: 'smug',
            text: "Classic Teal. Don't worry, nobody reads the docket anyway.",
          },
          orange: {
            mood: 'happy',
            text: "WAIT — you've got a Stickman Land plushie?! Where'd you get it?!",
          },
          red: {
            mood: 'smug',
            text: "Haha, throw the whole stack in the bin and go home, Judge!",
          },
          white: {
            mood: 'smug',
            text: "Bureaucratic excellence at its finest.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Dismissed! All of it! Except whoever owes me £300 — you know who you are!",
      },
    ],
  },

  // ===========================================================================
  // 8. SANDY DESERT & WHITE'S BASE (loc_sandy_desert)
  // ===========================================================================
  {
    id: 'desert_red_duel_challenge',
    locationId: 'loc_sandy_desert',
    areaIds: ['sandy_desert'],
    npcId: 'red',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Ha! Look who wandered out into my dunes, buddy boy! Too hot for Town Centre, or did you come looking for a real fight?",
      },
      {
        speaker: 'player',
        mood: 'intense',
        text: "Keep dreaming, Red. Just making sure you aren't raiding Turquoise's lab again.",
        avatarOverrides: {
          green: {
            mood: 'intense',
            text: "They aren't YOUR dunes, Red! And stay away from Turquoise's lab!",
          },
          blue: {
            mood: 'nervous',
            text: "Nobody's looking for a fight, Red — we're just passing through!",
          },
          black: {
            mood: 'smug',
            text: "Relax, tough guy. Nobody walked out into forty-degree sand just to hear you brag.",
          },
          orange: {
            mood: 'intense',
            text: "I'm not scared of you, Red!! ...Wait, Green's right behind me, right?!",
          },
          white: {
            mood: 'smug',
            text: "Your dunes? Curious — I don't recall seeing your name on the lease.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Shut up and fight me if you've got the nerve — otherwise stop kicking sand on my shoes!",
      },
    ],
  },
  {
    id: 'desert_white_base_survey',
    locationId: 'loc_sandy_desert',
    areaIds: ['sandy_desert'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Out in the heat again? I'd have thought the shade back in town suited your temperament better.",
      },
      {
        speaker: 'player',
        mood: 'neutral',
        text: "You always sound like you're two steps into a monologue, White.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "I wouldn't have to walk out here if you and Red stopped cooking up schemes in the sand!",
          },
          blue: {
            mood: 'nervous',
            text: "Please tell me you aren't planning anything loud out here today, White.",
          },
          black: {
            mood: 'smug',
            text: "Says the guy voluntarily living in a giant sandbox with zero air conditioning.",
          },
          orange: {
            mood: 'happy',
            text: "Whoa, don't you ever get sand in your socks out here?!",
          },
          red: {
            mood: 'annoyed',
            text: "Quit talking like a textbook, White. It's annoying.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Hardly a monologue. I simply prefer conversations where I'm the smartest person standing in the sand.",
      },
    ],
  },

  // ===========================================================================
  // 9. TURQUOISE'S LAB (loc_turquoises_lab)
  // ===========================================================================
  {
    id: 'lab_turquoise_containment',
    locationId: 'loc_turquoises_lab',
    areaIds: ['turquoises_lab'],
    npcId: 'turquoise',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Don't lean on the containment console! The Super Strength vials are FINALLY calibrated — well, except the one Gold definitely didn't borrow.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Hands off the red buttons, promise. Wait — did Gold actually swipe one?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Wait, THAT'S why he's been rattling the floorboards downstairs?! I'm confiscating his dumbbells!",
          },
          blue: {
            mood: 'nervous',
            text: "Oh dear — are those vials even safe to take to a basement gym?!",
          },
          black: {
            mood: 'smug',
            text: "Explains the gym vlog. He claimed it was 'pure natural Colourite strength.'",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Wait — what happens if you press the shiny red button?!",
          },
          red: {
            mood: 'smug',
            text: "Super Strength vials, huh? Should've put a better lock on the shelf.",
          },
          white: {
            mood: 'smug',
            text: "Lab security defeated by a gym vlogger. Impressive.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "He tried telling me his weights 'just felt lighter lately.' I'm putting three padlocks on the cabinet.",
        avatarOverrides: {
          orange: {
            mood: 'intense',
            text: "DO NOT TOUCH THE RED BUTTON, ORANGE! I mean it!",
          },
        },
      },
    ],
  },
  {
    id: 'lab_turquoise_back_room',
    locationId: 'loc_turquoises_lab',
    areaIds: ['turquoises_lab'],
    npcId: 'turquoise',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "If Yellow and Cyan think I don't know they used my back storage room for hide-and-seek, they're mistaken.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Haha, your secret's safe — they swore nobody would ever figure it out.",
        avatarOverrides: {
          orange: {
            mood: 'happy',
            text: "WAIT — that's where they were hiding?! I looked for twenty minutes!!",
          },
          red: {
            mood: 'smug',
            text: "A secret lab turned into a playground. Sad.",
          },
          white: {
            mood: 'smug',
            text: "Truly a cutting-edge research facility.",
          },
        },
      },
    ],
  },

  // ===========================================================================
  // 10. SHOPPING CENTRE (loc_shopping_centre)
  // ===========================================================================
  {
    id: 'shopping_centre_orange_skybridge',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'orange',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Okay, hear me out — if I tell Green I need a new school backpack, do you think he'll notice it has a giant neon dragon on it?",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Orange, it's glowing from three shops away. He'll spot it from the front gate.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "I'm standing right here, Orange, and the answer is no — it costs forty-five quid!",
          },
          blue: {
            mood: 'happy',
            text: "Honestly, it IS pretty cool... though maybe ask before you take the tags off.",
          },
          black: {
            mood: 'smug',
            text: "Zero chance. Just tell him it's for Year 7 morale and see what happens.",
          },
          red: {
            mood: 'smug',
            text: "Buy it anyway. Watching Green crash out over a dragon backpack would make my week.",
          },
          white: {
            mood: 'smug',
            text: "Subtlety has never been your strong suit, has it?",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Ugh, you're right, he's totally gonna make me get the boring plain one...",
      },
    ],
  },
  {
    id: 'shopping_centre_black_escalators',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Honestly, I didn't even come in here to buy anything. The air conditioning's free and nobody's asking me to do the washing up.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "You walked all the way into town just to dodge chores?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "You left three mugs in the sink this morning, Black! Walking here took MORE effort than washing them!",
          },
          blue: {
            mood: 'nervous',
            text: "Wait — whose turn IS it on the washing-up rota today?!",
          },
          orange: {
            mood: 'happy',
            text: "Wait, we're NOT getting food?! Why'd I follow you in here then?!",
          },
          red: {
            mood: 'smug',
            text: "Lazy as ever. Respect, honestly.",
          },
          white: {
            mood: 'smug',
            text: "A modest ambition, even for you.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "It's about the principle. Already worth the walk.",
      },
    ],
  },
  {
    id: 'shopping_centre_green_prices',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Six pounds for a tiny jar of paprika. SIX POUNDS. Who is out here buying luxury dust?!",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Still cheaper than Silver's waffle stand, Green.",
        avatarOverrides: {
          black: {
            mood: 'smug',
            text: "Relax, still cheaper than bailing me out over crisps.",
          },
          blue: {
            mood: 'nervous',
            text: "Maybe it's imported? Or... very fancy paprika?",
          },
          orange: {
            mood: 'happy',
            text: "Ooh, is paprika the red stuff that makes chips taste good?!",
          },
          red: {
            mood: 'smug',
            text: "Hahaha, cry harder about groceries, buddy boy!",
          },
          white: {
            mood: 'smug',
            text: "Watching you debate spice prices is strangely entertaining.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "I'm sticking to Rainbow Mart next time, I swear.",
      },
    ],
  },
  {
    id: 'shopping_centre_blue_atrium',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Green asked me to pick up sponges, dish soap, and 'whatever stops the kitchen smelling weird.' That last one isn't even a real product!",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Just grab the lemon spray and call it a day.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "It's air freshener, Blue! You know what I meant!",
          },
          black: {
            mood: 'smug',
            text: "Tell him to bin Orange's trainers. Problem solved for free.",
          },
          orange: {
            mood: 'annoyed',
            text: "HEY!! Wait — why's everybody looking at my shoes?!",
          },
          red: {
            mood: 'smug',
            text: "Sounds like a you problem, Guidelines.",
          },
          white: {
            mood: 'smug',
            text: "Riveting domestic drama.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Right, I'm buying the lemon one and hoping nobody complains.",
      },
    ],
  },
  {
    id: 'shopping_centre_red_mezzanine',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'red',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Every jacket in that window looks like something White would wear to read a book. Awful taste.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Wait a second — are you actually window-shopping, Red?",
        avatarOverrides: {
          white: {
            mood: 'smug',
            text: "At least I possess taste, Red.",
          },
          green: {
            mood: 'smug',
            text: "Hold on, were you seriously checking out the clothes displays?",
          },
          black: {
            mood: 'smug',
            text: "Don't lie, you were squinting at the price tag two seconds ago.",
          },
          orange: {
            mood: 'happy',
            text: "Whoa, get the shiny red one!! It matches your vibe!!",
          },
          blue: {
            mood: 'chill',
            text: "I actually thought the navy hoodie looked pretty comfy...",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Shut up! I'm not buying anything, I was just walking past!",
      },
    ],
  },
  {
    id: 'shopping_centre_white_architecture',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Fascinating how people will wander in circles for two hours just to leave with a bag of overpriced socks.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "And yet here you are, standing right outside the sock shop.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Says the guy who's been staring into a candle display for five minutes.",
          },
          black: {
            mood: 'smug',
            text: "Careful, White — stand here much longer and people'll think you're waiting for a sale.",
          },
          blue: {
            mood: 'happy',
            text: "Wait — are socks on sale? Mine have a hole in the heel!",
          },
          orange: {
            mood: 'happy',
            text: "Hey, the stripy ones are awesome!!",
          },
          red: {
            mood: 'annoyed',
            text: "Quit acting like you're above everyone, White. It's tired.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Observing a crowd is not the same as joining it.",
      },
    ],
  },
  {
    id: 'shopping_centre_charcoal_wealth',
    locationId: 'loc_shopping_centre',
    areaIds: ['downtown_shopping_centre'],
    npcId: 'charcoal',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Window-shopping? Embarrassing. If anything on this floor caught my eye I'd just summon the cash for it right now.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Right after you text your parents for permission first, right?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Sure you would — once your mum replies to your permission text.",
          },
          blue: {
            mood: 'chill',
            text: "Honestly, checking with your parents before spending money is very sensible, Charcoal!",
          },
          black: {
            mood: 'smug',
            text: "Womp womp. Call me when they sign off on your snack budget.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Summon ten quid right now!! Wait — why are you checking your phone?!",
          },
          red: {
            mood: 'smug',
            text: "Big talk for a kid who needs parental approval to buy a fizzy drink!",
          },
          white: {
            mood: 'smug',
            text: "An allowance with extra steps. How charming.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "That's just responsible wealth management! My parents have very strict approval forms!",
      },
    ],
  },

  // ===========================================================================
  // 11. CIVIC BOULEVARD (loc_civic_precinct)
  // ===========================================================================
  {
    id: 'civic_boulevard_blue_terrace',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Do you think the news crew only parks out here when something's about to go wrong, or are they just waiting for Green to shout at somebody?",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Bit of both. Never underestimate how fast trouble finds this crew.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "I ended up on the evening news ONE time, Blue, and I was literally chasing a burglar!",
          },
          black: {
            mood: 'smug',
            text: "Relax. Bronze mostly just waits for an excuse to film another crisp advert.",
          },
          orange: {
            mood: 'happy',
            text: "Ooh! If I do a handstand behind the camera do you think I'll get on TV?!",
          },
          red: {
            mood: 'annoyed',
            text: "If they point that lens at me, they're buying a new camera.",
          },
          white: {
            mood: 'smug',
            text: "Local journalism in this town is mostly waiting for Green's blood pressure to spike.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Just try to look normal until we're past the van, okay?",
      },
    ],
  },
  {
    id: 'civic_boulevard_red_precinct',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'red',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Don't make eye contact with the guy holding the microphone. Last thing I need is Bronze asking me for a comment about 'local disturbances.'",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Maybe stop causing local disturbances then, Red.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Funny how loud you are until a microphone shows up, Red.",
          },
          blue: {
            mood: 'nervous',
            text: "To be fair, you DID shout at Judge Teal in public yesterday...",
          },
          black: {
            mood: 'chill',
            text: "Relax, he's probably rehearsing another £2 Wotsits spot.",
          },
          orange: {
            mood: 'happy',
            text: "Can I wave behind you if he interviews you?! I'll make bunny ears!!",
          },
          white: {
            mood: 'smug',
            text: "Hardly your best angle anyway.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Keep moving before I chuck that microphone into the fountain!",
      },
    ],
  },
  {
    id: 'civic_boulevard_white_sealed_gates',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Judge Teal's courthouse, the police station, and a news crew — all within fifty paces, and somehow this town still runs on pure improvisation.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Hey, it mostly holds together. Mostly.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "You're half the reason everyone on this street stays busy, White.",
          },
          blue: {
            mood: 'nervous',
            text: "I mean... the Guidelines would really help if the council ever read my letter.",
          },
          black: {
            mood: 'smug',
            text: "To be fair, Judge Teal couldn't organise a toaster.",
          },
          orange: {
            mood: 'happy',
            text: "Improvisation's way more fun anyway!!",
          },
          red: {
            mood: 'smug',
            text: "Makes it way easier to mess with them.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Frankly, it's a miracle the streetlights stay on.",
      },
    ],
  },
  {
    id: 'civic_boulevard_green_walk',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Every time I walk past these steps, somebody yells 'Morning, Officer!' I worked ONE shift!",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Shouldn't have looked so sharp in the uniform, Officer Green.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "It WAS a very memorable afternoon, to be fair!",
          },
          black: {
            mood: 'smug',
            text: "Between the hat and the Joker glasses, you made an impression.",
          },
          orange: {
            mood: 'happy',
            text: "Wait — did they let you keep the hat?! Can I wear it?!",
          },
          red: {
            mood: 'smug',
            text: "Hahaha, shortest police career in history!",
          },
          white: {
            mood: 'smug',
            text: "An illustrious six-hour legacy.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "I'm moving to the woods, I swear.",
      },
    ],
  },
  {
    id: 'civic_bronze_ep6_report',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'bronze',
    beats: [
      {
        speaker: 'npc',
        mood: 'neutral',
        text: "You know what still gets the highest replay numbers on the channel? Green and Silver sprinting after that burglar.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Were the £2 Rainbow Mart Wotsits adverts really necessary right in the middle of the broadcast?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "You cut away from an actual chase to advertise £2 crisps, Bronze!",
          },
          black: {
            mood: 'annoyed',
            text: "Your advert cost me £300, Bronze. I'm still not over it.",
          },
          orange: {
            mood: 'happy',
            text: "Oh!! I remember that advert!! Made me super hungry!!",
          },
          red: {
            mood: 'smug',
            text: "Best part of the broadcast was watching Green look stressed on live telly.",
          },
          white: {
            mood: 'smug',
            text: "Peak broadcast journalism, truly.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Absolutely. Quality crisps at an unbeatable price — plus sponsors keep the press van fuelled.",
      },
    ],
  },
  {
    id: 'civic_maroon_ep6_coverage',
    locationId: 'loc_civic_precinct',
    areaIds: ['downtown_civic_boulevard'],
    npcId: 'maroon',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Let me save us both ten seconds: yes, I covered the police chase. No, I don't want to chat about it. I hate everyone equally.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Fair enough, Maroon. Nobody's going to accuse you of being overly cheerful.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Relax, I wasn't even going to ask about the chase!",
          },
          blue: {
            mood: 'nervous',
            text: "Oh! Sorry to bother you, Maroon — hope your afternoon gets better!",
          },
          black: {
            mood: 'chill',
            text: "Honestly? Respect the honesty. Carry on.",
          },
          orange: {
            mood: 'happy',
            text: "Whoa, you're even grumpier than Black in the morning!!",
          },
          red: {
            mood: 'annoyed',
            text: "Don't flatter yourself, I wasn't trying to make friends either.",
          },
          white: {
            mood: 'smug',
            text: "Refreshingly direct, at least.",
          },
        },
      },
    ],
  },

  // ===========================================================================
  // 12. WHISPERING TRAILHEAD (loc_forest_edge)
  // ===========================================================================
  {
    id: 'forest_trailhead_green_entry',
    locationId: 'loc_forest_edge',
    areaIds: ['forest_edge_trail'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Five minutes out of earshot of the house and my headache's already gone. Funny how that works.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Give it ten minutes — Orange'll text you asking where the toaster went.",
        avatarOverrides: {
          blue: {
            mood: 'nervous',
            text: "Wait — before we left, did you switch the kettle off?",
          },
          black: {
            mood: 'smug',
            text: "Enjoy it while you can. Someone's definitely breaking something in the living room right now.",
          },
          orange: {
            mood: 'annoyed',
            text: "HEY!! I'm not THAT loud!! ...Right?",
          },
          red: {
            mood: 'smug',
            text: "Aww, poor Green needs a quiet walk in the bushes.",
          },
          white: {
            mood: 'smug',
            text: "Peace is somewhat wasted on someone who shouts at breakfast.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Never mind. The headache's back.",
      },
    ],
  },
  {
    id: 'forest_trailhead_blue_map_note',
    locationId: 'loc_forest_edge',
    areaIds: ['forest_edge_trail'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Tell me honestly — if we hear a twig snap out here, is it a squirrel, or is it Red hiding behind a bush to jump-scare us?",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Definitely a squirrel. Red's way louder than a twig.",
        avatarOverrides: {
          green: {
            mood: 'chill',
            text: "Fifty-fifty, honestly. Red's too impatient to stay quiet behind a bush for long though.",
          },
          black: {
            mood: 'smug',
            text: "Squirrel. Red would've started yelling thirty seconds ago.",
          },
          orange: {
            mood: 'happy',
            text: "If it's a squirrel I'm naming it!!",
          },
          red: {
            mood: 'annoyed',
            text: "Don't flatter yourself, Guidelines — I've got better things to do than hide in ferns.",
          },
          white: {
            mood: 'smug',
            text: "Your paranoia is almost impressive, Blue.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Okay, well, I'm staying right on the dirt path either way.",
      },
    ],
  },

  // ===========================================================================
  // 13. MOSSY CREEK & MOSSY ROOT HOLLOW (loc_forest_creek)
  // ===========================================================================
  {
    id: 'forest_creek_black_bridge',
    locationId: 'loc_forest_creek',
    areaIds: ['forest_creek_crossing'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "You know what I love about standing near running water? Even if somebody's calling my name from back in town, I can honestly say I didn't hear them.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "You put way too much thought into avoiding people, Black.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Good to know! Next time I'm looking for you, I'm checking every puddle in town.",
          },
          blue: {
            mood: 'happy',
            text: "Haha, I think that's just called wanting a bit of quiet, Black!",
          },
          orange: {
            mood: 'happy',
            text: "WAIT — does that mean if I yell right now you'll pretend not to hear me?!",
          },
          red: {
            mood: 'smug',
            text: "Hiding from your own housemates by a creek. Sad.",
          },
          white: {
            mood: 'chill',
            text: "Honestly, one of your better ideas.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Plausible deniability. Best thing in nature.",
      },
    ],
  },
  {
    id: 'forest_creek_orange_winch',
    locationId: 'loc_forest_creek',
    areaIds: ['forest_creek_crossing'],
    npcId: 'orange',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Bet I can skip a flat stone FIVE times across the water!! Watch — okay, that one just sank straight to the bottom. Doesn't count, it was too chunky!!",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "That wasn't even a flat stone, Orange, that was basically a brick.",
        avatarOverrides: {
          green: {
            mood: 'chill',
            text: "You've got to flick your wrist flat, not chuck it like a bowling ball.",
          },
          blue: {
            mood: 'nervous',
            text: "Careful not to splash your trainers — Green's going to lose it if you track mud inside!",
          },
          black: {
            mood: 'smug',
            text: "Zero skips. New personal record.",
          },
          red: {
            mood: 'smug',
            text: "Move over, kid, you're throwing it like a toddler.",
          },
          white: {
            mood: 'smug',
            text: "Truly an inspiring display of aerodynamics.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Give me two seconds, I'm finding a flatter rock!!",
      },
    ],
  },
  {
    id: 'forest_hollow_white_grotto',
    locationId: 'loc_forest_creek',
    areaIds: ['forest_hollow_grotto'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Damp moss, tree roots, and zero phone signal. Truly, whoever decided climbing underground counts as leisure needs evaluating.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "You're the one who walked down here, White.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Nobody forced you down here! Thought you liked dramatic secret hideouts?",
          },
          blue: {
            mood: 'chill',
            text: "I don't know, the light coming through the roots is actually kind of peaceful.",
          },
          black: {
            mood: 'chill',
            text: "Zero phone signal? Honestly, might hang out down here more often.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Listen — does it echo down here?! HELLOOO!!",
          },
          red: {
            mood: 'annoyed',
            text: "Finally something we agree on. This place smells like wet bark.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "At least nobody from Oak Lane is shouting down here. Small mercies.",
        avatarOverrides: {
          orange: {
            mood: 'annoyed',
            text: "Spoke far too soon.",
          },
        },
      },
    ],
  },
  {
    id: 'forest_hollow_red_caverns',
    locationId: 'loc_forest_creek',
    areaIds: ['forest_hollow_grotto'],
    npcId: 'red',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Great. Stepped straight in a puddle down here. My sock's soaked and there isn't even anyone decent to fight!",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Serves you right for stomping around in the dark, Red.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Ha! What's wrong, tough guy, beaten by a puddle?",
          },
          blue: {
            mood: 'nervous',
            text: "Oh no — wet socks are genuinely the worst! Watch your footing on the moss!",
          },
          black: {
            mood: 'smug',
            text: "Womp womp. Wet sock energy suits you.",
          },
          orange: {
            mood: 'happy',
            text: "HAHAHA!! Squelch, squelch, squelch!!",
          },
          white: {
            mood: 'smug',
            text: "Tragic. Defeated by two inches of groundwater.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'intense',
        text: "Laugh all you want, buddy boy — you're the one who followed me into a hole in the ground!",
      },
    ],
  },

  // ===========================================================================
  // 14. DEEP WOODLAND CLEARING (loc_forest_deep_woods)
  // ===========================================================================
  {
    id: 'forest_deep_woods_blue_loop',
    locationId: 'loc_forest_deep_woods',
    areaIds: ['forest_deep_woods'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Okay, don't panic, I'm NOT lost — I just... definitely recognise that exact moss-covered stump from ten minutes ago.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Every stump in the woods looks identical, Blue. We're fine.",
        avatarOverrides: {
          green: {
            mood: 'happy',
            text: "Blue, we literally walked in a straight line. Relax.",
          },
          black: {
            mood: 'smug',
            text: "Every tree out here looks the same, mate. You're overthinking a log.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Maybe we're stuck in a forest time loop!!",
          },
          red: {
            mood: 'smug',
            text: "Hahaha, rulebook boy can't even read a footpath!",
          },
          white: {
            mood: 'smug',
            text: "Inspirational navigation as always, Blue.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Fine, fine — you take the lead then! I'm putting my compass away.",
      },
    ],
  },
  {
    id: 'forest_deep_woods_green_canopy',
    locationId: 'loc_forest_deep_woods',
    areaIds: ['forest_deep_woods'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Think Yellow would lose her mind if we brought back a giant pinecone? Actually no — she'd paint a face on it and insist it gets a chair at dinner.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "One hundred percent. She'd name it Mr Piney within thirty seconds.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "Honestly? That sounds kind of sweet! We do have a spare coaster.",
          },
          black: {
            mood: 'smug',
            text: "Leave the pinecone. We're already out of sofa space.",
          },
          orange: {
            mood: 'happy',
            text: "YES!! Bring it back!! I'll give it my spare sunglasses!!",
          },
          red: {
            mood: 'annoyed',
            text: "You lot have the dumbest conversations in the world.",
          },
          white: {
            mood: 'smug',
            text: "Truly, the intellectual heights of Green's House.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Yeah, we've got enough clutter in the living room already. Leave the pinecone.",
      },
    ],
  },

  // ===========================================================================
  // 15. SUNLIT BIRCH GLADE (loc_forest_sunlit_glade)
  // ===========================================================================
  {
    id: 'forest_glade_green_school_gate',
    locationId: 'loc_forest_sunlit_glade',
    areaIds: ['forest_sunlit_glade'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Cyan swears cutting through here shaves four minutes off the walk to school. Mostly I think he just likes sprinting past people.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Honestly, Cyan treats walking to the kitchen like an Olympic sprint.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "To be fair, the sunlight through the birch trees really does wake you up in the morning!",
          },
          black: {
            mood: 'smug',
            text: "If I'm late to school, I'm not jogging through grass to fix it.",
          },
          orange: {
            mood: 'happy',
            text: "He's right though!! Bet I could shave SIX minutes off!!",
          },
          red: {
            mood: 'annoyed',
            text: "Who cares how fast you get to school? Only nerds hurry to class.",
          },
          white: {
            mood: 'smug',
            text: "Hurrying is merely a symptom of poor time management.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "If I tried jogging at Cyan's pace before first period, I'd pull something before the bell.",
      },
    ],
  },
  {
    id: 'forest_glade_orange_birch_climb',
    locationId: 'loc_forest_sunlit_glade',
    areaIds: ['forest_sunlit_glade'],
    npcId: 'orange',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Quick question — if you race a squirrel through the trees and it cheats by running straight up a trunk, who actually wins?",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "The squirrel. Every single time.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Wait — were you just racing a squirrel, Orange?",
          },
          blue: {
            mood: 'nervous',
            text: "Please tell me you didn't try climbing up the bark after it...",
          },
          black: {
            mood: 'smug',
            text: "You lost to a squirrel, Orange. Own it.",
          },
          red: {
            mood: 'smug',
            text: "Haha, got smoked by a rodent, kid!",
          },
          white: {
            mood: 'smug',
            text: "A riveting philosophical dilemma.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "I'm counting it as a draw!! It totally had a head start!!",
      },
    ],
  },

  // ===========================================================================
  // 16. PINE RIDGE OVERLOOK (loc_forest_pine_ridge)
  // ===========================================================================
  {
    id: 'forest_ridge_white_vista',
    locationId: 'loc_forest_pine_ridge',
    areaIds: ['forest_pine_ridge'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Funny how everyone down there acts like their petty arguments are the centre of the universe. From up here they're barely worth squinting at.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "You realise you're arguing with them half the time too, right?",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Says the guy who literally built a dramatic desert base just to brood in.",
          },
          blue: {
            mood: 'happy',
            text: "I don't know, seeing the whole valley from up here actually makes me kind of fond of the place.",
          },
          black: {
            mood: 'smug',
            text: "Bold speech from the guy who gets winded arguing with Green every Tuesday.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Look, I can almost see our roof from up here!!",
          },
          red: {
            mood: 'annoyed',
            text: "Quit trying to sound deep, White, it's embarrassing.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Perspective is wasted on this crowd.",
      },
    ],
  },
  {
    id: 'forest_ridge_black_quiet',
    locationId: 'loc_forest_pine_ridge',
    areaIds: ['forest_pine_ridge'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Cool breeze, zero chores, and nobody yelling about waffles or asking where the remote went. Might stay up here until Tuesday.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "You'd be back by dinner the second you get hungry.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Hold on — DO you know where the telly remote went?!",
          },
          blue: {
            mood: 'chill',
            text: "You didn't even bring a jacket, Black — you'll freeze by sunset!",
          },
          orange: {
            mood: 'happy',
            text: "Ooh! Can I bring snacks up here and camp out too?!",
          },
          red: {
            mood: 'smug',
            text: "Suits me. Less of your smart mouth down in town.",
          },
          white: {
            mood: 'chill',
            text: "Finally, a sensible life choice.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Fair point. Still giving it another ten minutes though.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Check under the left sofa cushion, Green. Not my problem.",
          },
          orange: {
            mood: 'annoyed',
            text: "Only if you don't talk for five whole minutes. So no.",
          },
        },
      },
    ],
  },

  // ===========================================================================
  // 17. MARKET LANE (loc_market_lane)
  // ===========================================================================
  {
    id: 'market_lane_orange_awnings',
    locationId: 'loc_market_lane',
    areaIds: ['downtown_market_lane'],
    npcId: 'orange',
    beats: [
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Wait — if I buy spicy noodles AND a fizzy drink, do I still have enough left for two rounds at the arcade? Quick, do the maths!!",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Not even close, Orange. Pick food or games.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "You're in Year 7, do your own maths! Also you're definitely short.",
          },
          blue: {
            mood: 'happy',
            text: "You'd be about fifty pence short, Orange — maybe skip the fizzy drink?",
          },
          black: {
            mood: 'smug',
            text: "Get the noodles. You'd lose at the arcade anyway.",
          },
          red: {
            mood: 'chill',
            text: "Grab the noodles, kid. That cart's actually decent.",
          },
          white: {
            mood: 'smug',
            text: "Watching you attempt mental arithmetic is genuinely tragic.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Ugh!! Fine, noodles first, arcade later!!",
      },
    ],
  },
  {
    id: 'market_lane_green_stalls',
    locationId: 'loc_market_lane',
    areaIds: ['downtown_market_lane'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Somebody in this lane is frying garlic noodles and I am trying VERY hard not to buy a bowl when there's pasta waiting at home.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Honestly? Give in. Leftover pasta can wait till tomorrow.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "You've had a long week, Green — treat yourself! I won't tell the budget sheet.",
          },
          black: {
            mood: 'smug',
            text: "Get two bowls. I'm not eating reheated pasta either.",
          },
          orange: {
            mood: 'happy',
            text: "YES!! Buy it!! And let me steal one forkful!!",
          },
          red: {
            mood: 'smug',
            text: "Imagine stressing over buying a bowl of noodles. Weak.",
          },
          white: {
            mood: 'smug',
            text: "A heroic struggle against lunchtime temptation.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Don't encourage me. ...Okay, maybe a small bowl.",
      },
    ],
  },
  {
    id: 'market_lane_red_noodles',
    locationId: 'loc_market_lane',
    areaIds: ['downtown_market_lane'],
    npcId: 'red',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Say what you like about Downtown, that noodle cart actually smells brilliant. Beats dry biscuits from the school canteen any day!",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Careful, Red — people might catch you enjoying a normal afternoon.",
        avatarOverrides: {
          green: {
            mood: 'smug',
            text: "Wait, hold on — did Red just say something nice about town?! Somebody call Bronze!",
          },
          blue: {
            mood: 'happy',
            text: "Right?! Their chilli broth is so good — I'm glad you like it too, Red!",
          },
          black: {
            mood: 'smug',
            text: "Whoa. Careful or you'll ruin your whole tough-guy image.",
          },
          orange: {
            mood: 'happy',
            text: "I KNEW IT!! Even villains love garlic noodles!!",
          },
          white: {
            mood: 'smug',
            text: "Even a broken clock appreciates decent street food.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "I'm not 'enjoying the afternoon,' I'm just hungry! Mind your own business!",
      },
    ],
  },
  {
    id: 'market_lane_coral_vibes',
    locationId: 'loc_market_lane',
    areaIds: ['downtown_market_lane'],
    npcId: 'coral',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Hey. Everybody in this town always looks like they're running late to an explosion. Somebody had to just stand here and drink a lemonade.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Honestly, Coral, someone around here needs to take it easy.",
        avatarOverrides: {
          green: {
            mood: 'chill',
            text: "You have no idea how jealous I am of your entire lifestyle right now.",
          },
          blue: {
            mood: 'happy',
            text: "That actually sounds really nice! Is the lemonade from the stall down the lane?",
          },
          black: {
            mood: 'chill',
            text: "Finally, someone who gets it.",
          },
          orange: {
            mood: 'happy',
            text: "Wait — you don't even have a dramatic rivalry or anything?! Just lemonade?!",
          },
          red: {
            mood: 'annoyed',
            text: "Standing around doing nothing. Thrilling life you've got there, rando.",
          },
          white: {
            mood: 'chill',
            text: "An enviable lack of ambition.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Underrated hobby. You should try doing nothing sometime.",
      },
    ],
  },

  // ===========================================================================
  // 18. DOWNTOWN ROOFTOPS & WATER TOWER (loc_downtown_rooftops)
  // ===========================================================================
  {
    id: 'downtown_rooftops_black_skyline',
    locationId: 'loc_downtown_rooftops',
    areaIds: ['downtown_rooftops'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Look down near the square. Tell me that tiny orange dot isn't trying to race a pigeon.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Five quid says the pigeon wins.",
        avatarOverrides: {
          green: {
            mood: 'nervous',
            text: "Oh no. If he trips into a display stand again I'm pretending I don't know him.",
          },
          orange: {
            mood: 'annoyed',
            text: "HEY!! I'm standing RIGHT HERE, Black!! Wait — who's the other orange dot?!",
          },
          blue: {
            mood: 'nervous',
            text: "Wait — should we shout down to him, or will that distract him and make him bump into someone?",
          },
          red: {
            mood: 'smug',
            text: "Ha! Five quid says the pigeon smokes him.",
          },
          white: {
            mood: 'smug',
            text: "Truly, the finest minds of our generation.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Too late, the pigeon took off. Honestly, better entertainment than telly.",
        avatarOverrides: {
          orange: {
            mood: 'smug',
            text: "Relax, it's a traffic cone. Still nearly beat you in a footrace though.",
          },
        },
      },
    ],
  },
  {
    id: 'downtown_rooftops_white_vantage',
    locationId: 'loc_downtown_rooftops',
    areaIds: ['downtown_rooftops'],
    npcId: 'white',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Amazing how quiet town gets once you climb thirty feet above everyone's nonsense.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Funny, considering you're usually the one starting half the nonsense.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "Bold claim from the guy who causes half our problems, White.",
          },
          blue: {
            mood: 'nervous',
            text: "It really is peaceful... though my knees aren't thrilled about how high up we are.",
          },
          black: {
            mood: 'smug',
            text: "Careful, White. Stand near the edge in the wind like that and people'll think you're brooding.",
          },
          orange: {
            mood: 'happy',
            text: "WHOA!! Do you think my voice echoes if I yell from up here?!",
          },
          red: {
            mood: 'smug',
            text: "What, hiding on the roofs now so nobody catches you monologuing?",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Believe what you like. At least nobody's trying to sell me a £54 waffle up here.",
      },
    ],
  },
  {
    id: 'downtown_rooftops_blue_skylight',
    locationId: 'loc_downtown_rooftops',
    areaIds: ['downtown_rooftops'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Okay, I'm not scared of heights — I just have a very healthy respect for gravity. And loose roof tiles.",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "Relax, Blue, the roof's solid. Mostly.",
        avatarOverrides: {
          green: {
            mood: 'happy',
            text: "Then why did you climb all the way up here with me, Blue?!",
          },
          black: {
            mood: 'smug',
            text: "Relax, it's solid. Probably. Mostly.",
          },
          orange: {
            mood: 'happy',
            text: "Don't look down!! Look at the clouds!! That one looks like Gold's bicep!!",
          },
          red: {
            mood: 'smug',
            text: "Haha, don't pass out up here, Guidelines — I'm not carrying you down!",
          },
          white: {
            mood: 'smug',
            text: "Your commitment to mild panic is almost admirable.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Wait — please tell me nobody's about to jump across the gap just to prove a point...",
        avatarOverrides: {
          black: {
            mood: 'nervous',
            text: "Why did you say 'mostly'?! Don't say 'mostly' on a roof, Black!!",
          },
          orange: {
            mood: 'happy',
            text: "Haha, okay, that cloud DOES look weirdly like Gold flexing...",
          },
        },
      },
    ],
  },

  // ===========================================================================
  // 19. POLICE STATION (loc_police_station)
  // ===========================================================================
  {
    id: 'police_station_green_ep6_career',
    locationId: 'loc_police_station',
    areaIds: ['downtown_police_station'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Look, I did my shift, I wore the uniform, I ate the doughnuts, and I chased a burglar across town with Silver. That counts as a full police career.",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Didn't you resign the very same day to bail Black out over £2 Wotsits?",
        avatarOverrides: {
          black: {
            mood: 'smug',
            text: "Hey, you didn't HAVE to bail me out — okay, actually, thanks, those cells had zero Wi-Fi.",
          },
          blue: {
            mood: 'happy',
            text: "Honestly, quitting on the spot to help a friend was pretty heroic, Green!",
          },
          orange: {
            mood: 'happy',
            text: "Wait — were the doughnuts actually free?! Why did you EVER quit?!",
          },
          red: {
            mood: 'smug',
            text: "Hahaha, one afternoon on the job and you folded over a bag of crisps!",
          },
          white: {
            mood: 'smug',
            text: "A glittering law-enforcement career cut tragically short by snack theft.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'intense',
        text: "He threw my paper form in the fireplace and STILL got himself a £300 fine! If anyone asks, I'm retired!",
        avatarOverrides: {
          black: {
            mood: 'annoyed',
            text: "You threw my application in the fireplace AND got a £300 fine, Black! You owe me at least twelve chores!",
          },
        },
      },
    ],
  },
  {
    id: 'police_station_black_ep6_wotsits',
    locationId: 'loc_police_station',
    areaIds: ['downtown_police_station'],
    npcId: 'black',
    beats: [
      {
        speaker: 'npc',
        mood: 'smug',
        text: "Still can't believe they pinned my £300 Wotsits fine right next to an actual burglar arrest. Where's the respect?",
      },
      {
        speaker: 'player',
        mood: 'chill',
        text: "To be fair, Bronze's advert did say they were only £2.",
        avatarOverrides: {
          green: {
            mood: 'annoyed',
            text: "You pinched £2 crisps right after Bronze's advert aired! What did you think was gonna happen?!",
          },
          blue: {
            mood: 'nervous',
            text: "Two pounds really would have been much cheaper than three hundred, Black...",
          },
          orange: {
            mood: 'happy',
            text: "Were they at least the extra-cheesy ones?!",
          },
          red: {
            mood: 'smug',
            text: "Getting nicked over crisps is honestly embarrassing, Black.",
          },
          white: {
            mood: 'smug',
            text: "A criminal mastermind for the ages.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'annoyed',
        text: "Womp womp. And for the record, Green's new glasses really did make him look like the Joker.",
      },
    ],
  },
  {
    id: 'police_station_blue_ep6_board',
    locationId: 'loc_police_station',
    areaIds: ['downtown_police_station'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'nervous',
        text: "Be completely honest — if a box of glazed doughnuts has been sitting untouched on a table for twenty minutes, is taking one stealing, or is it preventing food waste?",
      },
      {
        speaker: 'player',
        mood: 'smug',
        text: "Grab one before somebody fines you £300 for it.",
        avatarOverrides: {
          green: {
            mood: 'chill',
            text: "Blue, last time I sat at that table I had to listen to Silver explain why he's too young to be a lifeguard. Take two.",
          },
          black: {
            mood: 'smug',
            text: "Take one. Worst case, Green can get rehired to bail you out.",
          },
          orange: {
            mood: 'happy',
            text: "FOOD WASTE!! Definitely grab the pink frosted one!!",
          },
          red: {
            mood: 'smug',
            text: "You're sweating over a free doughnut inside a police station? Unbelievable.",
          },
          white: {
            mood: 'smug',
            text: "Truly, a moral crisis for the ages.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Okay, I'm leaving a sticky note with a pound coin next to the box. Just to be safe.",
      },
    ],
  },

  // ===========================================================================
  // 20. HOSPITAL GROUNDS & RECEPTION (loc_hospital_grounds)
  // ===========================================================================
  {
    id: 'hospital_grounds_blue_calm',
    locationId: 'loc_hospital_grounds',
    areaIds: ['downtown_hospital_grounds', 'downtown_hospital_reception'],
    npcId: 'blue',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Weird question — do you ever feel like our whole week is just one crisis after another, and then you sit still for two minutes and realise you forgot to even eat lunch?",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Every single Tuesday, Blue. Literally every Tuesday.",
        avatarOverrides: {
          green: {
            mood: 'chill',
            text: "Every single week, Blue. Usually because someone starts an argument before noon.",
          },
          black: {
            mood: 'smug',
            text: "Can't relate. I never forget lunch.",
          },
          orange: {
            mood: 'nervous',
            text: "WAIT — did we skip lunch?! My stomach literally just remembered!!",
          },
          red: {
            mood: 'smug',
            text: "Speak for yourself, I'm never too busy to eat.",
          },
          white: {
            mood: 'smug',
            text: "Poor planning tends to have that effect, yes.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'happy',
        text: "Haha, fair. Okay — five more minutes of peace, then I'm grabbing a sandwich.",
      },
    ],
  },
  {
    id: 'hospital_grounds_green_breather',
    locationId: 'loc_hospital_grounds',
    areaIds: ['downtown_hospital_grounds', 'downtown_hospital_reception'],
    npcId: 'green',
    beats: [
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Honestly, five minutes out here where nobody's shouting, nobody's setting anything on fire, and nobody's asking for bail money? Closest thing to a holiday I've had all month.",
      },
      {
        speaker: 'player',
        mood: 'happy',
        text: "Just hope Orange doesn't text you about the kitchen before we leave.",
        avatarOverrides: {
          blue: {
            mood: 'happy',
            text: "You've earned a breather, Green. Want me to mute the house group chat for an hour?",
          },
          black: {
            mood: 'smug',
            text: "Careful — saying that out loud practically guarantees someone breaks a lamp at home.",
          },
          orange: {
            mood: 'nervous',
            text: "Yeah, totally peaceful!! ...Unrelated question, do you know how to get jam off a ceiling?",
          },
          red: {
            mood: 'smug',
            text: "Relaxing on a park bench like a granddad. Riveting stuff, Green.",
          },
          white: {
            mood: 'chill',
            text: "Enjoy the silence while your luck holds.",
          },
        },
      },
      {
        speaker: 'npc',
        mood: 'chill',
        text: "Don't jinx it. My phone's on silent and it's staying that way.",
        avatarOverrides: {
          orange: {
            mood: 'intense',
            text: "ORANGE. HOW DO YOU EVEN GET JAM ON A CEILING?!",
          },
        },
      },
    ],
  },
];

/**
 * Returns all authored intentional E-to-interact exchanges belonging to a
 * given World Map location ID.
 */
export function getInteractiveDialoguesForLocation(
  locationId: WorldMapLocationId
): readonly LocationCharacterDialogueEntry[] {
  return LOCATION_CHARACTER_DIALOGUE_CATALOG.filter(
    (entry) => entry.locationId === locationId
  );
}

/**
 * Resolves a matching intentional face-to-face E-to-interact dialogue sequence
 * strictly between `npcId` (physically present character) and `activeAvatarId`
 * (currently controlled character) for `areaId`.
 * Returns `null` if no specialized location catalog entry applies so callers
 * cleanly fall back to character defaults.
 */
export function resolveLocationCharacterDialogue(
  npcId: ColouriteNpcId,
  activeAvatarId: FighterId,
  areaId: AreaId,
  npcMeta: { name: string; color: string },
  playerMeta: { name: string; color: string },
  variantIndex = 0
): DialogueLine[] | null {
  const locationId = getMapLocationIdForArea(areaId);

  const matching = LOCATION_CHARACTER_DIALOGUE_CATALOG.filter((entry) => {
    if (entry.npcId !== npcId) return false;
    if (entry.locationId !== locationId) return false;
    if (entry.areaIds && !entry.areaIds.includes(areaId)) return false;
    if (entry.activeAvatarIds && !entry.activeAvatarIds.includes(activeAvatarId)) {
      return false;
    }
    return true;
  });

  if (matching.length === 0) return null;

  // Prefer avatar-specific exchanges first, then general location exchanges for this NPC
  const specific = matching.filter(
    (e) => e.activeAvatarIds && e.activeAvatarIds.includes(activeAvatarId)
  );
  const pool = specific.length > 0 ? specific : matching;
  const chosen = pool[Math.abs(variantIndex) % pool.length];

  return chosen.beats.map((b) => {
    const override = b.avatarOverrides?.[activeAvatarId];
    const mood = override?.mood ?? b.mood;
    const text = override?.text ?? b.text;
    return b.speaker === 'npc'
      ? {
          speakerId: npcId,
          speakerName: npcMeta.name,
          speakerColor: npcMeta.color,
          mood,
          text,
        }
      : {
          speakerId: activeAvatarId,
          speakerName: playerMeta.name,
          speakerColor: playerMeta.color,
          mood,
          text,
        };
  });
}
