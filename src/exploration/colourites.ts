import { ArenaTheme, ArenaWeather, FighterId } from '../engine/types';
import {
  AreaId,
  ColouriteMood,
  ColouriteNpcDefinition,
  ColouriteNpcId,
  DialogueLine,
} from './types';
import { resolveLocationCharacterDialogue } from './characterDialogues';

export interface PlayableColouriteOption {
  id: FighterId;
  name: string;
  color: string;
  role: string;
  homeLabel: string;
}

export const PLAYABLE_EXPLORATION_FIGHTERS: PlayableColouriteOption[] = [
  {
    id: 'green',
    name: 'Green',
    color: '#22C55E',
    role: 'Eldest Housemate',
    homeLabel: "Green's Living Room",
  },
  {
    id: 'blue',
    name: 'Blue',
    color: '#2563EB',
    role: 'Voice of Reason',
    homeLabel: "Green's Living Room",
  },
  {
    id: 'black',
    name: 'Black',
    color: '#18181B',
    role: 'Sarcastic Orb-Bonder',
    homeLabel: 'Upstairs Hallway',
  },
  {
    id: 'orange',
    name: 'Orange',
    color: '#F97316',
    role: 'Youngest Housemate',
    homeLabel: 'The Arcade',
  },
  {
    id: 'red',
    name: 'Red',
    color: '#EF4444',
    role: 'Power-Stealing Menace',
    homeLabel: 'Sandy Desert Outpost',
  },
  {
    id: 'white',
    name: 'White',
    color: '#F8FAFC',
    role: 'Crafty Mastermind',
    homeLabel: "White's Base",
  },
];

function line(
  speakerId: ColouriteNpcId,
  speakerName: string,
  speakerColor: string,
  mood: ColouriteMood,
  text: string
): DialogueLine {
  return { speakerId, speakerName, speakerColor, mood, text };
}

export const COLOURITE_CAST: Record<ColouriteNpcId, ColouriteNpcDefinition> = {
  // ── 6 CORE PLAYABLE COLOURITES ─────────────────────────────────────────────
  green: {
    id: 'green',
    name: 'Green',
    role: 'Eldest Housemate',
    color: '#22C55E',
    accentColor: '#15803D',
    heightScale: 1.07,
    hasLashes: false,
    defaultMood: 'annoyed',
    playableFighterId: 'green',
    areaId: 'greens_living_room',
    anchorX: 1115,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 24,
    paceSpeed: 0.9,
    interactRange: 102,
    defaultLines: [
      line('green', 'Green', '#22C55E', 'annoyed', "Don't touch the chess board. I finally got the pieces back where they belong."),
      line('green', 'Green', '#22C55E', 'smug', "Somebody has to run this house, and since I'm the oldest, that's me."),
    ],
    speakerOverrides: {
      blue: [
        line('green', 'Green', '#22C55E', 'annoyed', "Oh great, Blue. Let me guess — another lecture about your Guidelines book?"),
        line('blue', 'Blue', '#2563EB', 'nervous', "It's Guidelines for a Kid-Friendly Cartoon, Green, and rule one is literally no crashing out—"),
        line('green', 'Green', '#22C55E', 'smug', "Oh, shut up. Doesn't count when I'm right."),
      ],
      black: [
        line('green', 'Green', '#22C55E', 'annoyed', "You're downstairs? Must mean the Wi-Fi died or you want food."),
        line('black', 'Black', '#18181B', 'smug', "Womp womp. Just checking you haven't punched another hole in the sofa."),
      ],
      orange: [
        line('green', 'Green', '#22C55E', 'intense', "Orange. Whatever you're about to snitch on, keep walking."),
        line('orange', 'Orange', '#F97316', 'happy', "I wasn't even gonna say anything! ...Wait, did you leave the fridge open again?"),
      ],
      red: [
        line('green', 'Green', '#22C55E', 'intense', "Red! Who let you in here?!"),
        line('red', 'Red', '#EF4444', 'smug', "Relax, buddy boy. Door was wide open—nice sofa, shame if it caught fire."),
        line('green', 'Green', '#22C55E', 'intense', "Out. Now. Before I throw you back to the dunes myself."),
      ],
      white: [
        line('green', 'Green', '#22C55E', 'intense', "White?! What are you doing in here?!"),
        line('white', 'White', '#E2E8F0', 'smug', "Relax, Green. Your front door was wide open—honestly, what an idiot."),
        line('green', 'Green', '#22C55E', 'intense', "Get out before I kick you out!"),
      ],
    },
  },

  blue: {
    id: 'blue',
    name: 'Blue',
    role: 'Voice of Reason',
    color: '#2563EB',
    accentColor: '#1D4ED8',
    heightScale: 1.0,
    hasLashes: false,
    defaultMood: 'nervous',
    playableFighterId: 'blue',
    areaId: 'greens_living_room',
    anchorX: 645,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 42,
    paceSpeed: 0.95,
    interactRange: 102,
    defaultLines: [
      line('blue', 'Blue', '#2563EB', 'nervous', "Okay, quick check — nobody's fighting, nobody's stolen a power, and the walls are still standing."),
      line('blue', 'Blue', '#2563EB', 'neutral', "If you head into Town Centre or the desert, please don't let Red wind you up. That's not very kid-friendly."),
    ],
    speakerOverrides: {
      green: [
        line('blue', 'Blue', '#2563EB', 'nervous', "Hey Green—uh, please tell me you're in a normal mood today."),
        line('green', 'Green', '#22C55E', 'neutral', "I'm fine, Blue. Stop staring at me like I'm about to blow up."),
        line('blue', 'Blue', '#2563EB', 'happy', "Fair enough! Just... maybe don't crash out before lunch."),
      ],
      black: [
        line('blue', 'Blue', '#2563EB', 'neutral', "Black, did you take your mug back to the kitchen or is it still floating in your room?"),
        line('black', 'Black', '#18181B', 'smug', "Cry me a river, Blue. It's called style."),
      ],
      red: [
        line('blue', 'Blue', '#2563EB', 'intense', "Back off, Red! I know how to use telekinesis now, remember?!"),
        line('red', 'Red', '#EF4444', 'smug', "Ooh, terrifying! What're you gonna do, throw a cushion at me, buddy boy?"),
      ],
      white: [
        line('blue', 'Blue', '#2563EB', 'nervous', "White... whatever you're scheming, keep it away from us."),
        line('white', 'White', '#E2E8F0', 'smug', "Calm down, Blue. You're far less annoying when you aren't panicking."),
      ],
    },
  },

  black: {
    id: 'black',
    name: 'Black',
    role: 'Sarcastic Orb-Bonder',
    color: '#18181B',
    accentColor: '#EF4444',
    heightScale: 1.0,
    hasLashes: false,
    defaultMood: 'smug',
    playableFighterId: 'black',
    areaId: 'greens_house_upstairs',
    anchorX: 2045,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 40,
    paceSpeed: 0.85,
    interactRange: 102,
    defaultLines: [
      line('black', 'Black', '#18181B', 'smug', "Oh brilliant, foot traffic right outside my door. Just what I wanted."),
      line('black', 'Black', '#18181B', 'neutral', "If Purple starts moaning about the stairs again, tell her I'm busy. Boring."),
    ],
    speakerOverrides: {
      green: [
        line('black', 'Black', '#18181B', 'smug', "Look who actually made it upstairs without breaking a step."),
        line('green', 'Green', '#22C55E', 'annoyed', "Keep talking, Black. See how fast you get no games for a week."),
        line('black', 'Black', '#18181B', 'chill', "Womp womp. Come on, you know I'm the only calm one up here."),
      ],
      blue: [
        line('black', 'Black', '#18181B', 'smug', "Let me guess, Blue — you heard a floorboard creak and thought Red was on the roof."),
        line('blue', 'Blue', '#2563EB', 'nervous', "That happened ONCE, Black! But—"),
        line('black', 'Black', '#18181B', 'chill', "Come on, let's go."),
      ],
      orange: [
        line('black', 'Black', '#18181B', 'annoyed', "Orange. Don't touch my orb, don't go in my room, and don't snitch."),
        line('orange', 'Orange', '#F97316', 'happy', "Wait, really?! You're hiding something cool in there, aren't you?!"),
      ],
      red: [
        line('black', 'Black', '#18181B', 'intense', "Seriously, Red? Upstairs? You really wanna get chucked down the landing."),
        line('red', 'Red', '#EF4444', 'smug', "Try it, buddy boy. One touch and that shiny orb is mine!"),
      ],
    },
  },

  orange: {
    id: 'orange',
    name: 'Orange',
    role: 'Youngest Housemate',
    color: '#F97316',
    accentColor: '#EA580C',
    heightScale: 0.9,
    hasLashes: false,
    defaultMood: 'happy',
    playableFighterId: 'orange',
    areaId: 'the_arcade',
    anchorX: 520,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 48,
    paceSpeed: 1.35,
    interactRange: 102,
    defaultLines: [
      line('orange', 'Orange', '#F97316', 'happy', "YO!! I almost beat the Ink Duel cabinet AND I only lost three tokens to the claw machine!"),
      line('orange', 'Orange', '#F97316', 'smug', "Wait—don't tell Green I spent his spare change on Stickman Land plushies, okay?!"),
    ],
    speakerOverrides: {
      green: [
        line('orange', 'Orange', '#F97316', 'nervous', "UH—Green!! Hi!! I was literally just walking past the arcade!"),
        line('green', 'Green', '#22C55E', 'annoyed', "Orange, you've got six tokens sticking out of your pocket. Were those from my jar?"),
        line('orange', 'Orange', '#F97316', 'happy', "Nope! Found 'em! Probably! Anyway wanna spar instead?!"),
      ],
      blue: [
        line('orange', 'Orange', '#F97316', 'happy', "Blue!! Watch me beat this high score! Wait, if I win do I skip homework?"),
        line('blue', 'Blue', '#2563EB', 'neutral', "No, Orange. Arcade games are not Year 7 revision."),
      ],
      black: [
        line('orange', 'Orange', '#F97316', 'smug', "Hey Black! Rose was asking where you went earlier, by the way!"),
        line('black', 'Black', '#18181B', 'annoyed', "Shut up, Orange. Why do you broadcast everything at max volume?"),
        line('orange', 'Orange', '#F97316', 'happy', "Womp womp!"),
      ],
      red: [
        line('orange', 'Orange', '#F97316', 'intense', "HEY! Red's in the arcade!! I'm telling Green!!"),
        line('red', 'Red', '#EF4444', 'annoyed', "Shut up, you little snitch! I'm just looking at the claw machine!"),
      ],
    },
  },

  red: {
    id: 'red',
    name: 'Red',
    role: 'Main Villain · Power Stealer',
    color: '#EF4444',
    accentColor: '#B91C1C',
    heightScale: 0.88,
    hasLashes: false,
    defaultMood: 'intense',
    playableFighterId: 'red',
    areaId: 'sandy_desert',
    anchorX: 2180,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 52,
    paceSpeed: 1.25,
    interactRange: 105,
    defaultLines: [
      line('red', 'Red', '#EF4444', 'intense', "Ha! Walked all the way out to the dunes just to bother me at my own outpost?"),
      line('red', 'Red', '#EF4444', 'smug', "Stick around if you want, buddy boy — I'm always happy to steal a power and send you flying!"),
    ],
    speakerOverrides: {
      green: [
        line('red', 'Red', '#EF4444', 'smug', "Well, well, well! Tall, loud, and zero chill himself!"),
        line('green', 'Green', '#22C55E', 'intense', "Cut it out, Red. What are you doing camped out next to Turquoise's lab?"),
        line('red', 'Red', '#EF4444', 'intense', "None of your business! Shut up and fight me right here on the sand!"),
      ],
      white: [
        line('red', 'Red', '#EF4444', 'annoyed', "Stop bossing me around, White. My outpost was here first."),
        line('white', 'White', '#E2E8F0', 'smug', "Of course, Red. You keep yelling while I do the actual thinking."),
      ],
      blue: [
        line('red', 'Red', '#EF4444', 'smug', "Look who wandered into the desert without his babysitter!"),
        line('blue', 'Blue', '#2563EB', 'intense', "I'm not scared of you anymore, Red! Keep your hands off everyone's powers!"),
      ],
    },
  },

  white: {
    id: 'white',
    name: 'White',
    role: 'Crafty Mastermind',
    color: '#F8FAFC',
    accentColor: '#38BDF8',
    heightScale: 1.0,
    hasLashes: false,
    hollowHead: true,
    defaultMood: 'smug',
    playableFighterId: 'white',
    areaId: 'sandy_desert',
    anchorX: 2655,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 30,
    paceSpeed: 0.72,
    interactRange: 105,
    defaultLines: [
      line('white', 'White', '#E2E8F0', 'smug', "Most Colourites never make it past Turquoise's lab. Yet here you are, right outside my base."),
      line('white', 'White', '#E2E8F0', 'neutral', "Watch where you step out here. Sound carries far across the dunes."),
    ],
    speakerOverrides: {
      green: [
        line('white', 'White', '#E2E8F0', 'smug', "Green. Still yelling at your problems out in the dunes, I see."),
        line('green', 'Green', '#22C55E', 'intense', "Worked pretty well every time we've crossed paths, White!"),
        line('white', 'White', '#E2E8F0', 'intense', "Then by all means — allow me to test that."),
      ],
      red: [
        line('white', 'White', '#E2E8F0', 'smug', "Done shouting at the sand dunes, Red, or do we have an actual plan?"),
        line('red', 'Red', '#EF4444', 'annoyed', "My plan is smashing whoever walks over here! Work smarter, not harder!"),
        line('white', 'White', '#E2E8F0', 'smug', "What an idiot."),
      ],
      black: [
        line('white', 'White', '#E2E8F0', 'smug', "Black. Finally someone with a brain — shame you waste it on sarcasm."),
        line('black', 'Black', '#18181B', 'smug', "Big talk from the guy who lives inside a giant ping-pong ball with a fridge."),
      ],
    },
  },

  // ── 11 HOUSEMATES & CANON LOCALS ───────────────────────────────────────────
  turquoise: {
    id: 'turquoise',
    name: 'Turquoise',
    role: 'Lab Scientist',
    color: '#00F08A',
    accentColor: '#0D9488',
    heightScale: 0.97,
    hasLashes: true,
    accessory: 'lab_clipboard',
    defaultMood: 'focused',
    areaId: 'turquoises_lab',
    anchorX: 930,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 22,
    paceSpeed: 0.65,
    interactRange: 106,
    defaultLines: [
      line('turquoise', 'Turquoise', '#00F08A', 'focused', "Boy, am I tired... but I'm really close to finishing the Transdimensionalizer 2000."),
      line('turquoise', 'Turquoise', '#00F08A', 'neutral', "Please don't press the red, green, or blue buttons on the table. And if you see Gold, tell him I know he took my Super Strength potion."),
      line('turquoise', 'Turquoise', '#00F08A', 'chill', "Oh, and just a friendly reminder—never start a fight with me on a Tuesday."),
    ],
    speakerOverrides: {
      green: [
        line('turquoise', 'Turquoise', '#00F08A', 'neutral', "Oh, hey Green. Did you walk all the way out through the dunes just to check on the lab?"),
        line('green', 'Green', '#22C55E', 'chill', "Figured I'd make sure Red wasn't messing with your doors again. What's that grey thing on the bench?"),
        line('turquoise', 'Turquoise', '#00F08A', 'happy', "The Transdimensionalizer 2000! Just... don't bump the wobbly potion table on your way past."),
      ],
      red: [
        line('turquoise', 'Turquoise', '#00F08A', 'intense', "Red. Check the calendar before you take one more step toward my workbench."),
        line('red', 'Red', '#EF4444', 'nervous', "Wait—it's NOT Tuesday today, is it?! ...Right?!"),
        line('turquoise', 'Turquoise', '#00F08A', 'smug', "Do you really want to gamble on that?"),
      ],
      white: [
        line('turquoise', 'Turquoise', '#00F08A', 'intense', "Hands off the Transdimensionalizer 2000, White. I upgraded the intercom lock for a reason."),
        line('white', 'White', '#E2E8F0', 'smug', "Fascinating craftsmanship, Turquoise. I'm merely observing."),
      ],
      blue: [
        line('turquoise', 'Turquoise', '#00F08A', 'happy', "Hey Blue! Thanks for not breaking anything the moment you walked in."),
        line('blue', 'Blue', '#2563EB', 'happy', "Honestly, this lab is way calmer than Green's living room right now."),
      ],
    },
  },

  rose: {
    id: 'rose',
    name: 'Rose',
    role: 'Quiet Housemate',
    color: '#F43F5E',
    accentColor: '#BE123C',
    heightScale: 0.94,
    hasLashes: true,
    defaultMood: 'chill',
    areaId: 'greens_house_upstairs',
    anchorX: 2450,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 28,
    paceSpeed: 0.72,
    interactRange: 102,
    defaultLines: [
      line('rose', 'Rose', '#F43F5E', 'chill', "Oh! Hey—sorry, I was half-blended into the wallpaper right outside my and Black's room."),
      line('rose', 'Rose', '#F43F5E', 'happy', "I keep offering to help Black pick out an actual bed for his half of the room, but he swears the floor pillow is fine."),
    ],
    speakerOverrides: {
      black: [
        line('rose', 'Rose', '#F43F5E', 'happy', "Hey Black! Don't worry, nobody touched your corner of the room—your floor pillow is right where you left it."),
        line('black', 'Black', '#18181B', 'chill', "Good. Minimalist living, Rose. No need to clutter the floorboards."),
        line('rose', 'Rose', '#F43F5E', 'happy', "Haha, alright. Just don't complain to me if your back gets stiff later!"),
      ],
      green: [
        line('rose', 'Rose', '#F43F5E', 'happy', "Hey Green! The second floor's actually been peaceful today—well, unless Orange raids the snacks again."),
        line('green', 'Green', '#22C55E', 'chill', "Give it five minutes, Rose. Peace in this house never lasts long."),
      ],
      red: [
        line('rose', 'Rose', '#F43F5E', 'nervous', "Red?! Um, I'm just gonna camouflage right now before Black or Green finds you upstairs..."),
      ],
    },
  },

  purple: {
    id: 'purple',
    name: 'Purple',
    role: '3rd Floor Housemate',
    color: '#9333EA',
    accentColor: '#6B21A8',
    heightScale: 0.98,
    hasLashes: true,
    defaultMood: 'annoyed',
    areaId: 'greens_house_third_floor',
    anchorX: 980,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 34,
    paceSpeed: 0.78,
    interactRange: 102,
    defaultLines: [
      line('purple', 'Purple', '#9333EA', 'annoyed', "Honestly, why did we get stuck on the third floor when I can literally fly and STILL have to open three doors?"),
      line('purple', 'Purple', '#9333EA', 'neutral', "At least with the spare shared rooms down the hall it's quieter up here now. Still think the carpet is ugly though."),
    ],
    speakerOverrides: {
      green: [
        line('purple', 'Purple', '#9333EA', 'annoyed', "Green, the radiator up here is rattling again and Yellow left mud on the stairs."),
        line('green', 'Green', '#22C55E', 'annoyed', "I literally just got up here, Purple. Give me ten seconds."),
      ],
    },
  },

  pink: {
    id: 'pink',
    name: 'Pink',
    role: 'Teleporter Housemate',
    color: '#EC4899',
    accentColor: '#BE185D',
    heightScale: 0.96,
    hasLashes: true,
    defaultMood: 'smug',
    areaId: 'greens_house_third_floor',
    anchorX: 1480,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 34,
    paceSpeed: 0.8,
    interactRange: 102,
    defaultLines: [
      line('pink', 'Pink', '#EC4899', 'smug', "Excuse me, did I invite a tour group past my room? No? Didn't think so."),
      line('pink', 'Pink', '#EC4899', 'chill', "...Alright, whatever. If you're heading to Rainbow Mart, grab me something decent and maybe I won't teleport your shoes onto the roof."),
    ],
    speakerOverrides: {
      orange: [
        line('pink', 'Pink', '#EC4899', 'annoyed', "One more step near my doorway, Orange, and I'm teleporting you straight into detention."),
        line('orange', 'Orange', '#F97316', 'nervous', "Okay okay! Chill! I was just passing through!"),
      ],
    },
  },

  gold: {
    id: 'gold',
    name: 'Gold',
    role: 'TikTok Creator',
    color: '#EAB308',
    accentColor: '#A16207',
    heightScale: 0.93,
    hasLashes: false,
    accessory: 'phone_tiktok',
    defaultMood: 'happy',
    areaId: 'greens_basement',
    anchorX: 1595,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 46,
    paceSpeed: 0.92,
    interactRange: 104,
    defaultLines: [
      line('gold', 'Gold', '#EAB308', 'happy', "Yo, hold up—you almost walked right into my lighting! This home gym TikTok is about to hit ten thousand views."),
      line('gold', 'Gold', '#EAB308', 'smug', "Also if Turquoise asks about a missing Super Strength potion, tell her these gains are 100% natural, bro."),
    ],
    speakerOverrides: {
      green: [
        line('gold', 'Gold', '#EAB308', 'happy', "Ayy Green! Wanna do a quick cameo for the channel? Just flex and don't yell at the camera!"),
        line('green', 'Green', '#22C55E', 'annoyed', "Put the phone down, Gold, and return whatever you swiped from Turquoise's lab."),
      ],
    },
  },

  yellow: {
    id: 'yellow',
    name: 'Yellow',
    role: 'Nature Enthusiast',
    color: '#FACC15',
    accentColor: '#CA8A04',
    heightScale: 0.94,
    hasLashes: true,
    defaultMood: 'happy',
    areaId: 'greens_back_garden',
    anchorX: 1185,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 72,
    paceSpeed: 1.45,
    interactRange: 104,
    defaultLines: [
      line('yellow', 'Yellow', '#FACC15', 'happy', "HI!! Look at the grass!! I grew three new daisies AND bounced so high on the trampoline I saw the school roof!"),
      line('yellow', 'Yellow', '#FACC15', 'happy', "Me and Cyan found the BEST hiding spot in Turquoise's secret back room too—wait, don't tell Turquoise!"),
    ],
  },

  cyan: {
    id: 'cyan',
    name: 'Cyan',
    role: 'Sporty Athlete',
    color: '#06B6D4',
    accentColor: '#0E7490',
    heightScale: 1.01,
    hasLashes: false,
    accessory: 'headband',
    defaultMood: 'happy',
    areaId: 'school_grounds',
    anchorX: 2610,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 84,
    paceSpeed: 1.4,
    interactRange: 104,
    defaultLines: [
      line('cyan', 'Cyan', '#06B6D4', 'happy', "Getting a quick twenty laps in around the Brick Yard! Gotta stay sharp in case someone starts a chase."),
      line('cyan', 'Cyan', '#06B6D4', 'chill', "Gold ditched cardio to film TikToks in the basement gym, so I'm holding down the Sports Quad solo today."),
    ],
  },

  magenta: {
    id: 'magenta',
    name: 'Magenta',
    role: 'Speedster Housemate',
    color: '#D946EF',
    accentColor: '#A21CAF',
    heightScale: 1.02,
    hasLashes: true,
    defaultMood: 'chill',
    areaId: 'rainbow_mart',
    anchorX: 1555,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 36,
    paceSpeed: 1.05,
    interactRange: 104,
    defaultLines: [
      line('magenta', 'Magenta', '#D946EF', 'happy', "Hi! I zipped down to Rainbow Mart before everyone cleaned out the £2.00 Wotsits again."),
      line('magenta', 'Magenta', '#D946EF', 'neutral', "Be nice if you grab the last bag, okay? You know I only ever give people one chance."),
    ],
  },

  brown: {
    id: 'brown',
    name: 'Brown',
    role: 'Oak Lane Neighbour',
    color: '#8B5A2B',
    accentColor: '#5C3A1B',
    heightScale: 1.0,
    hasLashes: false,
    defaultMood: 'chill',
    areaId: 'neighbourhood_street',
    anchorX: 735,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 34,
    paceSpeed: 0.72,
    interactRange: 104,
    defaultLines: [
      line('brown', 'Brown', '#8B5A2B', 'chill', "Hey there. Just taking it easy out front of my place on Oak Lane."),
      line('brown', 'Brown', '#8B5A2B', 'neutral', "Red keeps texting me to help with his next big scheme, but honestly... I'm starting to think he's just causing trouble for nothing."),
    ],
    speakerOverrides: {
      red: [
        line('brown', 'Brown', '#8B5A2B', 'neutral', "Oh, hey Red. Look, I know I usually back you up, man, but what you're doing out in the desert feels way too far."),
        line('red', 'Red', '#EF4444', 'annoyed', "Since when do you grow a conscience, Brown?! Whatever, I don't need you anyway!"),
      ],
      green: [
        line('brown', 'Brown', '#8B5A2B', 'chill', "Yo Green. No beef today—just grabbing fresh air before Silver tries to sell me six waffles."),
        line('green', 'Green', '#22C55E', 'chill', "Good to hear, Brown. Keep Red off Oak Lane and we're square."),
      ],
    },
  },

  silver: {
    id: 'silver',
    name: 'Silver',
    role: 'Waffle Stand Owner · Off-Duty Officer',
    color: '#94A3B8',
    accentColor: '#475569',
    heightScale: 1.0,
    hasLashes: false,
    accessory: 'waffle_apron',
    defaultMood: 'happy',
    areaId: 'neighbourhood_street',
    anchorX: 2035,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 0,
    paceSpeed: 0,
    interactRange: 112,
    defaultLines: [
      line('silver', 'Silver', '#94A3B8', 'happy', "Welcome to Silver's Waffle Stand!! 60% off today — only £54.99 for fresh waffles!"),
      line('silver', 'Silver', '#94A3B8', 'chill', "I cover police shifts at the station too—they said I was too young to be a lifeguard, so obviously police officer was the next best thing!"),
    ],
    speakerOverrides: {
      green: [
        line('silver', 'Silver', '#94A3B8', 'happy', "GREEN!! Former partner!! Still miss our doughnut breaks at the Police Station!"),
        line('green', 'Green', '#22C55E', 'annoyed', "Silver, you still haven't explained how you're too young to be a lifeguard yet somehow allowed to be a police officer."),
        line('silver', 'Silver', '#94A3B8', 'happy', "Strict pool rules, Green! Want a waffle? Only £54.99 — 60% off!"),
      ],
      black: [
        line('silver', 'Silver', '#94A3B8', 'happy', "Hey Black! Staying out of the Rainbow Mart Wotsits aisle today?"),
        line('black', 'Black', '#18181B', 'annoyed', "One £2 bag of Wotsits and everyone acts like I robbed a vault. Never living that down."),
      ],
    },
  },

  teal: {
    id: 'teal',
    name: 'Judge Teal',
    role: 'Town Hall Magistrate',
    color: '#0D9488',
    accentColor: '#115E59',
    heightScale: 1.03,
    hasLashes: false,
    accessory: 'judge_collar',
    defaultMood: 'focused',
    areaId: 'town_hall',
    anchorX: 1195,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 0,
    paceSpeed: 0,
    interactRange: 110,
    defaultLines: [
      line('teal', 'Judge Teal', '#0D9488', 'focused', "Shut up! Order in Town Hall! Don't touch Exhibit A — that Stickman Land plushie is still under review."),
      line('teal', 'Judge Teal', '#0D9488', 'neutral', "And before you ask: no waterslide in the Civic Square fountain. Touch the keys and it's £300 and three minutes in prison."),
    ],
    speakerOverrides: {
      red: [
        line('teal', 'Judge Teal', '#0D9488', 'intense', "Red! Seventeen unpaid £300 fines and a lifetime ban from the fountain!"),
        line('red', 'Red', '#EF4444', 'smug', "Make it eighteen, Judge!"),
        line('teal', 'Judge Teal', '#0D9488', 'intense', "Shut up! Straight to Crown Court!"),
      ],
    },
  },

  // ── 6 NON-EVIL BONUS CHARACTERS (UPDATE 2D.1) ──────────────────────────────
  bronze: {
    id: 'bronze',
    name: 'Bronze',
    role: 'Local News & Advert Host',
    color: '#B45309',
    accentColor: '#92400E',
    heightScale: 1.0,
    hasLashes: false,
    accessory: 'press_mic',
    defaultMood: 'neutral',
    areaId: 'downtown_civic_boulevard',
    anchorX: 2120,
    anchorY: -60,
    defaultFacing: -1,
    paceRadius: 18,
    paceSpeed: 0.65,
    interactRange: 108,
    defaultLines: [
      line('bronze', 'Bronze', '#B45309', 'neutral', "Hold on, don't move — the light's actually decent right here. Relax, I'm not filming you, just checking the lens."),
      line('bronze', 'Bronze', '#B45309', 'chill', "Ever since that burglar chase aired, everyone thinks I'm live twenty-four seven. Honestly, I'm mostly here for the £2 Wotsits sponsor money."),
    ],
    speakerOverrides: {
      green: [
        line('bronze', 'Bronze', '#B45309', 'neutral', "Oh—Green. The one-day police officer himself. Still got that chase footage archived in the van."),
        line('green', 'Green', '#22C55E', 'annoyed', "You filmed me chasing a burglar and then aired a Wotsits advert right after. Still not over that."),
        line('bronze', 'Bronze', '#B45309', 'chill', "Sponsors pay the bills, Green. £2 Wotsits at Rainbow Mart — only £2."),
      ],
      black: [
        line('bronze', 'Bronze', '#B45309', 'neutral', "Ah, Black. Fun fact: sales of £2 Wotsits actually went up after your incident at Rainbow Mart."),
        line('black', 'Black', '#18181B', 'annoyed', "Your advert started the whole £300 mess, Bronze. Keep the microphone out of my face."),
      ],
    },
  },

  maroon: {
    id: 'maroon',
    name: 'Maroon',
    role: 'Civic Street Correspondent',
    color: '#881337',
    accentColor: '#4C0519',
    heightScale: 1.01,
    hasLashes: false,
    defaultMood: 'annoyed',
    areaId: 'downtown_civic_boulevard',
    anchorX: 2515,
    anchorY: -60,
    defaultFacing: -1,
    paceRadius: 20,
    paceSpeed: 0.95,
    interactRange: 106,
    defaultLines: [
      line('maroon', 'Maroon', '#881337', 'annoyed', "Ugh. Great. Somebody decided to stop and talk to me. Fantastic."),
      line('maroon', 'Maroon', '#881337', 'annoyed', "Before you ask, I only covered that police chase because Bronze wouldn't shut up about it. Now keep moving."),
    ],
    speakerOverrides: {
      green: [
        line('maroon', 'Maroon', '#881337', 'annoyed', "Oh brilliant, it's Green. The guy who quit the police force after one afternoon."),
        line('green', 'Green', '#22C55E', 'annoyed', "I quit to bail Black out! And why are you always in such a rotten mood, Maroon?!"),
        line('maroon', 'Maroon', '#881337', 'annoyed', "Because I hate everyone. Obviously. Now move."),
      ],
      orange: [
        line('maroon', 'Maroon', '#881337', 'annoyed', "Too loud. Too orange. Keep walking, kid."),
        line('orange', 'Orange', '#F97316', 'happy', "Whoa, tough crowd! Bet you're super fast though!"),
      ],
    },
  },

  olive: {
    id: 'olive',
    name: 'Olive',
    role: "Landlord of Green's House",
    color: '#6B7F2A',
    accentColor: '#3F4D16',
    heightScale: 1.04,
    hasLashes: false,
    accessory: 'tax_folder',
    defaultMood: 'focused',
    areaId: 'greens_front_yard',
    anchorX: 920,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 28,
    paceSpeed: 0.6,
    interactRange: 108,
    defaultLines: [
      line('olive', 'Olive', '#6B7F2A', 'focused', "Mm-hmm. Scratched porch paint, loose guttering, and I'm fairly sure someone just dropped a dumbbell downstairs..."),
      line('olive', 'Olive', '#6B7F2A', 'neutral', "I'm Olive — the landlord. Just came round to check the property tax figures, not discover new holes in the drywall."),
    ],
    speakerOverrides: {
      green: [
        line('olive', 'Olive', '#6B7F2A', 'focused', "Ah, Green! Perfect timing. Rent is up to date, though the property tax ledger is getting heavier every month."),
        line('green', 'Green', '#22C55E', 'nervous', "Hey Olive! Uh—everything's completely fine inside! Definitely no scorch marks from Red or holes in the sofa!"),
        line('olive', 'Olive', '#6B7F2A', 'smug', "Right. I'll be checking the basement gym surcharge next Tuesday."),
      ],
      black: [
        line('olive', 'Olive', '#6B7F2A', 'neutral', "Black. I heard your half of the second-floor room still doesn't have a bed. Does that save me wear-and-tear tax?"),
        line('black', 'Black', '#18181B', 'smug', "Zero furniture means zero damage, Olive. You should be paying me."),
      ],
    },
  },

  aquamarine: {
    id: 'aquamarine',
    name: 'Aquamarine',
    role: "Turquoise's Childhood Friend",
    color: '#38D9C5',
    accentColor: '#0F766E',
    heightScale: 0.96,
    hasLashes: true,
    defaultMood: 'happy',
    areaId: 'town_centre',
    anchorX: 1390,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 34,
    paceSpeed: 0.85,
    interactRange: 106,
    defaultLines: [
      line('aquamarine', 'Aquamarine', '#38D9C5', 'happy', "Oh hi!! I was looking for Turquoise—she said she was building a Trans-dimen-something-izer in the desert, which sounds super smart!"),
      line('aquamarine', 'Aquamarine', '#38D9C5', 'chill', "I tried making a tiny water fountain in the plaza earlier to help cool everyone down! Hope Judge Teal didn't mind!"),
    ],
    speakerOverrides: {
      blue: [
        line('aquamarine', 'Aquamarine', '#38D9C5', 'happy', "Hey Blue! Wait—are we basically colour cousins? My water power and your vibe totally match!"),
        line('blue', 'Blue', '#2563EB', 'happy', "Haha, I think so, Aquamarine! Just maybe don't splash Judge Teal's shoes near Town Hall."),
      ],
      green: [
        line('aquamarine', 'Aquamarine', '#38D9C5', 'happy', "Hi Green! Turquoise told me you're the loud responsible one! Wait—or was it the tall one? Both?"),
        line('green', 'Green', '#22C55E', 'chill', "Let's stick with responsible, Aquamarine. Good to see you around Town Centre."),
      ],
    },
  },

  charcoal: {
    id: 'charcoal',
    name: 'Charcoal',
    role: 'Wealthy Mall Regular',
    color: '#3F3F46',
    accentColor: '#18181B',
    heightScale: 0.98,
    hasLashes: false,
    defaultMood: 'smug',
    areaId: 'downtown_shopping_centre',
    anchorX: 1910,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 24,
    paceSpeed: 0.78,
    interactRange: 106,
    defaultLines: [
      line('charcoal', 'Charcoal', '#3F3F46', 'smug', "Honestly, these shops are cute, though my parents could probably buy the whole building if they felt like it."),
      line('charcoal', 'Charcoal', '#3F3F46', 'chill', "I could summon a stack of cash right now to prove it... well, once I text my dad for permission first."),
    ],
    speakerOverrides: {
      orange: [
        line('charcoal', 'Charcoal', '#3F3F46', 'smug', "Let me guess—saving up pocket change for the arcade? Couldn't be me."),
        line('orange', 'Orange', '#F97316', 'happy', "WHOA you can summon money?! Wait—if you have to ask your parents first doesn't that just make it an allowance?!"),
        line('charcoal', 'Charcoal', '#3F3F46', 'annoyed', "It is a high-tier financial superpower, thank you very much!"),
      ],
      black: [
        line('charcoal', 'Charcoal', '#3F3F46', 'smug', "Nice monochrome look, Black. Not quite as exclusive as mine, obviously."),
        line('black', 'Black', '#18181B', 'smug', "Womp womp. Call me when your parents approve your snack budget."),
      ],
    },
  },

  coral: {
    id: 'coral',
    name: 'Coral',
    role: 'Market Lane Regular',
    color: '#FF7F6B',
    accentColor: '#EA580C',
    heightScale: 1.0,
    hasLashes: false,
    defaultMood: 'chill',
    areaId: 'downtown_market_lane',
    anchorX: 580,
    anchorY: 0,
    defaultFacing: 1,
    paceRadius: 34,
    paceSpeed: 0.72,
    interactRange: 106,
    defaultLines: [
      line('coral', 'Coral', '#FF7F6B', 'chill', "Oh, hey. I'm Coral. Just standing here, existing, enjoying my drink."),
      line('coral', 'Coral', '#FF7F6B', 'neutral', "No wild superpower or dramatic backstory — honestly, watching everyone else sprint around town is entertainment enough."),
    ],
    speakerOverrides: {
      green: [
        line('coral', 'Coral', '#FF7F6B', 'chill', "Hey Green. Nice seeing someone just walking through Market Lane instead of chasing a villain."),
        line('green', 'Green', '#22C55E', 'happy', "Honestly, Coral, you might be the most normal guy I've met all week."),
      ],
      red: [
        line('coral', 'Coral', '#FF7F6B', 'chill', "Whoa, easy Red. If you try stealing my power you're literally just gonna inherit the ability to exist."),
        line('red', 'Red', '#EF4444', 'annoyed', "Tch—boring! Don't waste my time, rando!"),
      ],
    },
  },

  grey: {
    id: 'grey',
    name: 'Grey',
    role: 'Evil Alliance · Shapeshifter',
    color: '#94A3B8',
    accentColor: '#475569',
    heightScale: 0.91,
    hasLashes: false,
    defaultMood: 'annoyed',
    areaId: 'sandy_desert',
    anchorX: 3020,
    anchorY: 0,
    defaultFacing: -1,
    paceRadius: 24,
    paceSpeed: 0.56,
    interactRange: 108,
    defaultLines: [
      line('grey', 'Grey', '#94A3B8', 'annoyed', "No news is great news. If you're looking for White, he's right over there."),
      line('grey', 'Grey', '#94A3B8', 'neutral', "I'm a no-nonsense kind of guy. Don't make me shapeshift just to get some peace and quiet."),
    ],
    speakerOverrides: {
      red: [
        line('grey', 'Grey', '#94A3B8', 'annoyed', "Didn't I tell you not to shout outside the base, Red?"),
        line('red', 'Red', '#EF4444', 'smug', "Chill out, Grey! You're twelve, stop acting like you're forty!"),
        line('grey', 'Grey', '#94A3B8', 'annoyed', "I'm 12, and I'm still the only sensible one in this alliance."),
      ],
      white: [
        line('grey', 'Grey', '#94A3B8', 'neutral', "Perimeter's clear, White. No news is great news."),
        line('white', 'White', '#E2E8F0', 'smug', "Good. Keep watch — Red tends to draw unwanted visitors."),
      ],
      green: [
        line('grey', 'Grey', '#94A3B8', 'annoyed', "You're loud, Green. I already deal with Red all day."),
        line('green', 'Green', '#22C55E', 'intense', "Wait — you're with Red and White?! Who are you supposed to be?"),
        line('grey', 'Grey', '#94A3B8', 'neutral', "Grey. I'm 12. And I really don't care to argue in the heat."),
      ],
      blue: [
        line('grey', 'Grey', '#94A3B8', 'annoyed', "Look, Blue, I'm a no-nonsense kind of guy. Walk back toward the lab if you don't want trouble."),
        line('blue', 'Blue', '#2563EB', 'nervous', "Great... White's got a shapeshifter guarding the base too?"),
      ],
      orange: [
        line('orange', 'Orange', '#F97316', 'happy', "WAIT A SECOND — you're my age and you hang out with WHITE and RED?!"),
        line('grey', 'Grey', '#94A3B8', 'annoyed', "I'm 12. You're loud. Leave me alone."),
      ],
      black: [
        line('grey', 'Grey', '#94A3B8', 'neutral', "You're the one with the sword. Didn't I tell Red you'd show up eventually."),
        line('black', 'Black', '#18181B', 'focused', "Smart kid. Step aside if you don't want a Jail-Orb."),
      ],
    },
  },
};

export const ALL_COLOURITE_IDS = Object.keys(COLOURITE_CAST) as ColouriteNpcId[];

export function getColouriteById(id: ColouriteNpcId): ColouriteNpcDefinition {
  return COLOURITE_CAST[id];
}

export function getPlayableColouriteOption(id: FighterId): PlayableColouriteOption {
  return (
    PLAYABLE_EXPLORATION_FIGHTERS.find((opt) => opt.id === id) ??
    PLAYABLE_EXPLORATION_FIGHTERS[0]
  );
}

/**
 * Returns every NPC that should currently appear in `areaId` for the active player avatar.
 * Automatically omits the currently controlled Colourite so no duplicate clone ever spawns,
 * and allows Green to appear in Green's Living Room whenever another Colourite is controlled.
 */
export function getNpcDefinitionsForArea(
  areaId: AreaId,
  activeAvatarId: FighterId
): ColouriteNpcDefinition[] {
  return ALL_COLOURITE_IDS.map((id) => COLOURITE_CAST[id]).filter((def) => {
    if (def.areaId !== areaId) return false;
    if (def.playableFighterId && def.playableFighterId === activeAvatarId) {
      return false;
    }
    return true;
  });
}

const GREENS_HOUSE_AREAS: ReadonlySet<AreaId> = new Set<AreaId>([
  'greens_living_room',
  'greens_house_upstairs',
  'greens_house_third_floor',
  'greens_front_yard',
  'greens_back_garden',
  'greens_basement',
  'greens_garage',
  'bedroom_green',
  'bedroom_blue',
  'bedroom_orange',
  'bedroom_black',
  'bedroom_purple',
  'bedroom_pink',
  'bedroom_shared_west',
  'bedroom_shared_east',
]);

const DESERT_AREAS: ReadonlySet<AreaId> = new Set<AreaId>([
  'sandy_desert',
  'turquoises_lab',
]);

/**
 * Tier 3 weather-aware direct NPC barks when chatting outdoors in active
 * non-clear weather (rain, storm, fog, sandstorm, overcast).
 * Strict British English and strict canon (Orange non-superpowered, Blue he/him).
 */
export function resolveWeatherNpcDialogue(
  npcId: ColouriteNpcId,
  activeAvatarId: FighterId,
  weather: ArenaWeather
): DialogueLine[] | null {
  if (weather === 'clear') return null;
  const playerDef = COLOURITE_CAST[activeAvatarId];

  if (weather === 'rain' || weather === 'storm') {
    if (npcId === 'green') {
      return [
        line(
          'green',
          'Green',
          '#22C55E',
          'annoyed',
          weather === 'storm'
            ? "Brilliant — pouring rain, soggy grass, and mud halfway up my trainers. Don't anyone dare walk into the hall without wiping their feet!"
            : "Wet grass and mud everywhere. Five minutes out here and my hallway's already doomed."
        ),
        line(
          activeAvatarId,
          playerDef.name,
          playerDef.color,
          'chill',
          activeAvatarId === 'orange'
            ? "Hehe, oops! Found a huge puddle by the kerb though!!"
            : activeAvatarId === 'black'
              ? "Womp womp. Buy a doormat, Green."
              : "Fair enough — I'll kick my shoes off at the porch."
        ),
      ];
    }
    if (npcId === 'blue') {
      return [
        line(
          'blue',
          'Blue',
          '#2563EB',
          'nervous',
          weather === 'storm'
            ? "Hold on! Section 9 of the Guidelines explicitly covers thunder safety — we shouldn't stand near tall lampposts!"
            : "I'm checking the Guidelines for damp-pavement footing. Nobody needs another sprained ankle before dinner!"
        ),
      ];
    }
    if (npcId === 'orange') {
      return [
        line(
          'orange',
          'Orange',
          '#F97316',
          'happy',
          "SPLASH!! Bet I can jump across the biggest puddle on the whole street without getting soaked!! ...Okay, mostly soaked!!"
        ),
      ];
    }
    if (npcId === 'black') {
      return [
        line(
          'black',
          'Black',
          '#18181B',
          'smug',
          weather === 'storm'
            ? "Womp womp. Whole sky's throwing a tantrum and I still forgot my hood."
            : "Womp womp. Classic British drizzle."
        ),
      ];
    }
    if (npcId === 'silver') {
      return [
        line(
          'silver',
          'Silver',
          '#94A3B8',
          'happy',
          "Chilly out in this rain, innit?! Warm right up with a fresh £54.99 golden waffle — rain-proofed with double syrup!"
        ),
        line(
          activeAvatarId,
          playerDef.name,
          playerDef.color,
          'annoyed',
          "Fifty-four ninety-nine in a downpour is still highway robbery, Silver."
        ),
      ];
    }
    if (npcId === 'red') {
      return [
        line(
          'red',
          'Red',
          '#EF4444',
          'annoyed',
          "Ugh, rain's the worst — slick ground ruins my footing when I'm trying to spar!"
        ),
      ];
    }
    if (npcId === 'white') {
      return [
        line(
          'white',
          'White',
          '#E2E8F0',
          'smug',
          "A downpour suits the neighbourhood. Washes half the chaos off the kerbs."
        ),
      ];
    }
  }

  if (weather === 'sandstorm') {
    if (npcId === 'red') {
      return [
        line(
          'red',
          'Red',
          '#EF4444',
          'annoyed',
          "Gah, I HATE sandstorms!! Sand in my eyes, grit in my boots — who signed off on this wind?!"
        ),
      ];
    }
    if (npcId === 'black') {
      return [
        line(
          'black',
          'Black',
          '#18181B',
          'smug',
          "Womp womp. Free exfoliation, courtesy of the desert wind."
        ),
      ];
    }
    if (npcId === 'green') {
      return [
        line(
          'green',
          'Green',
          '#22C55E',
          'annoyed',
          "How is there desert sand blowing all the way into my collar?! Let's get indoors!"
        ),
      ];
    }
    if (npcId === 'blue') {
      return [
        line(
          'blue',
          'Blue',
          '#2563EB',
          'nervous',
          "Keep your eyes squinted! The Guidelines strongly advise goggles in a sandstorm!"
        ),
      ];
    }
    if (npcId === 'orange') {
      return [
        line(
          'orange',
          'Orange',
          '#F97316',
          'happy',
          "WHOA!! If you lean into this wind it practically holds you up!! Just don't open your mouth — blegh, sandy!!"
        ),
      ];
    }
    if (npcId === 'silver') {
      return [
        line(
          'silver',
          'Silver',
          '#94A3B8',
          'happy',
          "Windy enough to blow your hat off! Anchor yourself with a sturdy £54.99 waffle — extra crunchy today!"
        ),
      ];
    }
  }

  if (weather === 'fog') {
    if (npcId === 'blue') {
      return [
        line(
          'blue',
          'Blue',
          '#2563EB',
          'nervous',
          "Stay close — the Guidelines say to stick to marked paths when fog drops visibility below ten metres!"
        ),
      ];
    }
    if (npcId === 'black') {
      return [
        line(
          'black',
          'Black',
          '#18181B',
          'chill',
          "Womp womp. Peak hide-from-chores weather."
        ),
      ];
    }
    if (npcId === 'green') {
      return [
        line(
          'green',
          'Green',
          '#22C55E',
          'annoyed',
          "Pea-soup mist out here. Watch you don't walk face-first into a lamppost."
        ),
      ];
    }
    if (npcId === 'orange') {
      return [
        line(
          'orange',
          'Orange',
          '#F97316',
          'happy',
          "WHOA!! It looks like a spooky mystery movie out here!! Watch out for fog ghosts!!"
        ),
      ];
    }
  }

  if (weather === 'overcast') {
    if (npcId === 'silver') {
      return [
        line(
          'silver',
          'Silver',
          '#94A3B8',
          'happy',
          "Grey skies overhead! Brighten your afternoon with a golden £54.99 waffle!"
        ),
      ];
    }
    if (npcId === 'green') {
      return [
        line(
          'green',
          'Green',
          '#22C55E',
          'annoyed',
          "Heavy grey clouds rolling in — guarantee it starts pouring the second I hang the washing out."
        ),
      ];
    }
  }

  return null;
}

/**
 * Resolves context-accurate NPC dialogue for the active player avatar and current area.
 * Prevents parked playable Colourites (e.g. Green or Black switched away in Sandy Desert)
 * from referencing Green's living room, stairs, or front door while outdoors in the dunes.
 */
export function resolveNpcDialogueLines(
  npcId: ColouriteNpcId,
  activeAvatarId: FighterId,
  areaId?: AreaId,
  variantIndex = 0,
  activeWeather?: ArenaWeather
): DialogueLine[] {
  const def = COLOURITE_CAST[npcId];
  const resolvedArea = areaId ?? def.areaId;

  // Tier 3: Deliver crisp weather-reactive banter outdoors when non-clear weather is active
  // (alternating cleanly on even dialogue presses so location banter remains accessible!)
  if (activeWeather && activeWeather !== 'clear' && variantIndex % 2 === 0) {
    const weatherLines = resolveWeatherNpcDialogue(npcId, activeAvatarId, activeWeather);
    if (weatherLines && weatherLines.length > 0) {
      return weatherLines;
    }
  }

  // Update 2B.1 — Intentional E-to-interact location- and character-specific exchanges
  // Strictly face-to-face between the physically present character (`npcId`) and
  // the currently controlled playable character (`activeAvatarId`).
  const playerDef = COLOURITE_CAST[activeAvatarId];
  const catalogLines = resolveLocationCharacterDialogue(
    npcId,
    activeAvatarId,
    resolvedArea,
    { name: def.name, color: def.color },
    { name: playerDef.name, color: playerDef.color },
    variantIndex
  );
  if (catalogLines && catalogLines.length > 0) {
    return catalogLines;
  }

  // Fallback location-aware playable exchanges when no catalog entry matches
  if (resolvedArea === 'downtown_shopping_centre') {
    if (npcId === 'orange') {
      return [
        line('orange', 'Orange', '#F97316', 'happy', "Wait — if I ask Green for a dragon backpack for school, think he'll say yes?!"),
        line(activeAvatarId, playerDef.name, playerDef.color, 'chill', "Honestly, Orange? Zero chance."),
      ];
    }
    if (npcId === 'black') {
      return [
        line('black', 'Black', '#18181B', 'chill', "Free air conditioning and nobody asking me to wash a mug. Easily worth the walk."),
      ];
    }
    if (npcId === 'blue') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "Green wrote 'something nice for the kitchen' on the shopping list and now I've been staring at sponges for ten minutes."),
      ];
    }
    if (npcId === 'green') {
      return [
        line('green', 'Green', '#22C55E', 'annoyed', "Six pounds for paprika. I'm going back to Rainbow Mart next time, I swear."),
      ];
    }
    if (npcId === 'red') {
      return [
        line('red', 'Red', '#EF4444', 'annoyed', "Stop staring — I'm not window-shopping, I'm just walking past!"),
      ];
    }
    if (npcId === 'white') {
      return [
        line('white', 'White', '#E2E8F0', 'smug', "Watching people wander in circles just to buy overpriced socks is strangely fascinating."),
      ];
    }
  }

  if (resolvedArea === 'downtown_civic_boulevard') {
    if (npcId === 'blue') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "Every time Bronze's news van parks out here, someone we know ends up on the evening broadcast."),
      ];
    }
    if (npcId === 'red') {
      return [
        line('red', 'Red', '#EF4444', 'nervous', "Keep walking — last thing I need is a news microphone shoved in my face!"),
      ];
    }
    if (npcId === 'white') {
      return [
        line('white', 'White', '#E2E8F0', 'smug', "A courthouse, a police station, and a news crew — and somehow this town still runs on pure improvisation."),
      ];
    }
    if (npcId === 'green') {
      return [
        line('green', 'Green', '#22C55E', 'annoyed', "Every time I walk past these steps somebody calls me Officer. I worked ONE shift!"),
      ];
    }
  }

  if (resolvedArea === 'downtown_police_station') {
    if (npcId === 'green') {
      return [
        line('green', 'Green', '#22C55E', 'annoyed', "Yes, I worked here for one afternoon, and yes, I quit to bail Black out. Can we drop it already?"),
      ];
    }
    if (npcId === 'black') {
      return [
        line('black', 'Black', '#18181B', 'smug', "Still say £300 for a £2 bag of Wotsits was daylight robbery."),
      ];
    }
    if (npcId === 'blue') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "Do you think anyone minds if I take one of those glazed doughnuts? I'll leave a pound coin!"),
      ];
    }
    if (npcId === 'orange') {
      return [
        line('orange', 'Orange', '#F97316', 'happy', "WHOA!! Those glazed doughnuts look way better than school lunch!!"),
      ];
    }
    if (npcId === 'red') {
      return [
        line('red', 'Red', '#EF4444', 'nervous', "Why did I even walk in here?! Don't make eye contact with anyone, just keep moving!"),
      ];
    }
    if (npcId === 'white') {
      return [
        line('white', 'White', '#E2E8F0', 'smug', "An entire precinct distracted by doughnuts and a £2 crisp dispute. Remarkable."),
      ];
    }
  }

  if (resolvedArea === 'downtown_hospital_grounds' || resolvedArea === 'downtown_hospital_reception') {
    if (npcId === 'blue') {
      return [
        line('blue', 'Blue', '#2563EB', 'chill', "Honestly, five minutes of quiet is nice — I just realised I completely forgot to eat lunch today."),
      ];
    }
    if (npcId === 'green') {
      return [
        line('green', 'Green', '#22C55E', 'chill', "Nobody shouting, nobody asking for bail money... closest thing to a holiday I've had all month."),
      ];
    }
    if (npcId === 'black') {
      return [
        line('black', 'Black', '#18181B', 'chill', "Quiet benches and nobody trying to sell me a £54 waffle. I'll take it."),
      ];
    }
    if (npcId === 'orange') {
      return [
        line('orange', 'Orange', '#F97316', 'happy', "I'm using my indoor voice!! ...Wait, is that still too loud?"),
      ];
    }
    if (npcId === 'red') {
      return [
        line('red', 'Red', '#EF4444', 'annoyed', "Way too quiet and polite around here. Gives me the creeps."),
      ];
    }
    if (npcId === 'white') {
      return [
        line('white', 'White', '#E2E8F0', 'neutral', "Refreshing to find one corner of town where nobody is shouting."),
      ];
    }
  }

  if (resolvedArea.startsWith('forest_')) {
    if (npcId === 'green') {
      return [
        line('green', 'Green', '#22C55E', 'happy', "Five minutes out of earshot of the house and my headache's already gone."),
      ];
    }
    if (npcId === 'blue') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "Okay, I'm not lost — I just definitely recognise that moss-covered stump from earlier."),
      ];
    }
    if (npcId === 'orange') {
      return [
        line('orange', 'Orange', '#F97316', 'happy', "Bet I could beat a squirrel in a race if it didn't cheat by climbing straight up the bark!!"),
      ];
    }
    if (npcId === 'black') {
      return [
        line('black', 'Black', '#18181B', 'chill', "Nobody asking where the remote went. Might stay out here until Tuesday."),
      ];
    }
    if (npcId === 'red') {
      return [
        line('red', 'Red', '#EF4444', 'annoyed', "Got a twig in my boot and there isn't even anyone decent to fight out here!"),
      ];
    }
    if (npcId === 'white') {
      return [
        line('white', 'White', '#E2E8F0', 'smug', "At least nobody from Oak Lane is shouting out here. Small mercies."),
      ];
    }
  }

  // Area-aware overrides when playable Colourites meet outside their home rooms
  if (npcId === 'green' && !GREENS_HOUSE_AREAS.has(resolvedArea)) {
    if (DESERT_AREAS.has(resolvedArea)) {
      if (activeAvatarId === 'white') {
        return [
          line('green', 'Green', '#22C55E', 'intense', "White. Don't tell me you're messing with Turquoise's lab again."),
          line('white', 'White', '#E2E8F0', 'smug', "Relax, Green. You're the one standing outside my base."),
          line('green', 'Green', '#22C55E', 'annoyed', "They're not YOUR dunes! Why do I always have to put up with this?!"),
        ];
      }
      if (activeAvatarId === 'red') {
        return [
          line('green', 'Green', '#22C55E', 'intense', "Red! Stay away from Turquoise's lab or we're settling this right here!"),
          line('red', 'Red', '#EF4444', 'smug', "Ooh, big talk out on the sand, buddy boy! Shut up and fight me!"),
        ];
      }
      if (activeAvatarId === 'black') {
        return [
          line('green', 'Green', '#22C55E', 'annoyed', "You actually left your room and walked all the way into the desert?"),
          line('black', 'Black', '#18181B', 'smug', "Womp womp. Beat you out here anyway."),
        ];
      }
      if (activeAvatarId === 'blue') {
        return [
          line('green', 'Green', '#22C55E', 'annoyed', "Blue, please tell me you didn't bring that Guidelines book into the desert."),
          line('blue', 'Blue', '#2563EB', 'nervous', "Rules still apply in the dunes, Green! Especially near White's Base!"),
        ];
      }
      if (activeAvatarId === 'orange') {
        return [
          line('green', 'Green', '#22C55E', 'intense', "Orange! Do NOT wander over to White's Base!"),
          line('orange', 'Orange', '#F97316', 'happy', "I wasn't gonna!! ...Wait, is there anything cool in there?"),
        ];
      }
      return [
        line('green', 'Green', '#22C55E', 'annoyed', "Sand in my shoes, zero shade, and White's base is right over there."),
        line('green', 'Green', '#22C55E', 'smug', "Why am I always the one dragging everyone back from the desert?"),
      ];
    }

    // Other non-house districts (Town Centre, School, Oak Lane, etc.)
    if (activeAvatarId === 'white') {
      return [
        line('green', 'Green', '#22C55E', 'intense', "White. Whatever you're plotting out here, knock it off."),
        line('white', 'White', '#E2E8F0', 'smug', "Calm down, Green. I'm allowed to walk around town without you crashing out."),
      ];
    }
    if (activeAvatarId === 'red') {
      return [
        line('green', 'Green', '#22C55E', 'intense', "Red! Don't even think about starting trouble out here!"),
        line('red', 'Red', '#EF4444', 'smug', "Too late, buddy boy! What're you gonna do about it?"),
      ];
    }
    if (activeAvatarId === 'black') {
      return [
        line('green', 'Green', '#22C55E', 'annoyed', "Wait — you actually came out of the house for once, Black?"),
        line('black', 'Black', '#18181B', 'smug', "Cry me a river. Somebody had to make sure you didn't start a scene."),
      ];
    }
    return [
      line('green', 'Green', '#22C55E', 'annoyed', "Five minutes out of the house and someone's already causing a scene."),
      line('green', 'Green', '#22C55E', 'smug', "Stick close — I'm not bailing anybody out today."),
    ];
  }

  if (npcId === 'black' && resolvedArea !== 'greens_house_upstairs') {
    if (activeAvatarId === 'red') {
      return [
        line('black', 'Black', '#18181B', 'intense', "Great, Red's here. Try stealing my orb and see what happens."),
        line('red', 'Red', '#EF4444', 'smug', "Shut up and fight me, buddy boy!"),
      ];
    }
    if (activeAvatarId === 'green') {
      return [
        line('black', 'Black', '#18181B', 'smug', "Relax, Green. You look two seconds away from crashing out again."),
        line('green', 'Green', '#22C55E', 'annoyed', "Oh, shut up..."),
      ];
    }
    if (activeAvatarId === 'blue') {
      return [
        line('black', 'Black', '#18181B', 'smug', "Don't start reading the Guidelines out here, Blue."),
        line('blue', 'Blue', '#2563EB', 'nervous', "But—"),
        line('black', 'Black', '#18181B', 'chill', "Come on, let's go."),
      ];
    }
    if (DESERT_AREAS.has(resolvedArea)) {
      return [
        line('black', 'Black', '#18181B', 'smug', "Sand everywhere and zero Wi-Fi. Fantastic day out."),
        line('black', 'Black', '#18181B', 'neutral', "Let's wrap this up before Red starts monologuing."),
      ];
    }
  }

  if (npcId === 'white' && !DESERT_AREAS.has(resolvedArea)) {
    if (activeAvatarId === 'green') {
      return [
        line('white', 'White', '#E2E8F0', 'smug', "Green. Always loud, never subtle."),
        line('green', 'Green', '#22C55E', 'intense', "Watch it, White!"),
      ];
    }
    return [
      line('white', 'White', '#E2E8F0', 'smug', "A little noisy out here compared to the dunes, isn't it?"),
      line('white', 'White', '#E2E8F0', 'neutral', "Carry on. I'm merely observing."),
    ];
  }

  if (npcId === 'red' && !DESERT_AREAS.has(resolvedArea)) {
    if (activeAvatarId === 'green') {
      return [
        line('red', 'Red', '#EF4444', 'smug', "Look who showed up — tall, loud, and zero chill!"),
        line('green', 'Green', '#22C55E', 'intense', "Get back to the dunes before I throw you there, Red!"),
      ];
    }
    return [
      line('red', 'Red', '#EF4444', 'intense', "Ha! Thought I stayed out in the desert all day, buddy boy?"),
      line('red', 'Red', '#EF4444', 'smug', "Stick around if you want a fight!"),
    ];
  }

  if (npcId === 'orange' && resolvedArea !== 'the_arcade') {
    if (activeAvatarId === 'red') {
      return [
        line('orange', 'Orange', '#F97316', 'intense', "WHOA!! Red's right here!! I'm telling Green!!"),
        line('red', 'Red', '#EF4444', 'annoyed', "Shut up, you little snitch!"),
      ];
    }
    if (activeAvatarId === 'green') {
      return [
        line('orange', 'Orange', '#F97316', 'nervous', "UH—Green!! Hi!! I didn't touch anything, I swear!"),
        line('green', 'Green', '#22C55E', 'annoyed', "Why does that make me MORE suspicious, Orange?"),
      ];
    }
    if (DESERT_AREAS.has(resolvedArea)) {
      return [
        line('orange', 'Orange', '#F97316', 'happy', "WHOA!! There's SO much sand out here!! Are we near Turquoise's lab?!"),
        line('orange', 'Orange', '#F97316', 'smug', "Don't tell Turquoise I wanna press the red button!"),
      ];
    }
  }

  if (npcId === 'blue' && !GREENS_HOUSE_AREAS.has(resolvedArea)) {
    if (activeAvatarId === 'white') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "White... whatever you're planning out here, it definitely breaks the Guidelines!"),
        line('white', 'White', '#E2E8F0', 'smug', "Relax, Blue. Try not to panic."),
      ];
    }
    if (activeAvatarId === 'green') {
      return [
        line('blue', 'Blue', '#2563EB', 'nervous', "Hey Green — please try not to crash out in public today."),
        line('green', 'Green', '#22C55E', 'annoyed', "I'm NOT crashing out, Blue!"),
      ];
    }
  }

  const override = def.speakerOverrides?.[activeAvatarId];
  if (override && override.length > 0) {
    return override;
  }
  return def.defaultLines;
}

/** Maps the current exploration district to the most fitting Ink Duel arena theme for Quick Spar. */
export function getSparArenaThemeForArea(areaId: AreaId): ArenaTheme {
  if (areaId === 'sandy_desert') {
    return 'sandy_desert';
  }
  if (areaId === 'turquoises_lab') {
    return 'turquoises_lab';
  }
  if (areaId === 'the_arcade') {
    return 'the_arcade';
  }
  if (areaId === 'town_hall' || areaId === 'downtown_police_station') {
    return 'town_hall';
  }
  if (
    areaId === 'downtown_shopping_centre' ||
    areaId === 'rainbow_mart' ||
    areaId === 'downtown_hospital_reception'
  ) {
    return 'shopping_centre';
  }
  if (areaId === 'downtown_rooftops') {
    return 'downtown_rooftops';
  }
  // Subterranean root grotto is strictly indoor — keep spars dry inside warm_room
  if (areaId === 'forest_hollow_grotto') {
    return 'warm_room';
  }
  if (areaId.startsWith('forest_')) {
    return 'forest_glade';
  }
  if (
    areaId === 'town_centre' ||
    areaId === 'downtown_civic_boulevard' ||
    areaId === 'downtown_hospital_grounds' ||
    areaId === 'downtown_market_lane'
  ) {
    return 'town_centre';
  }
  if (areaId === 'greens_front_yard' || areaId === 'greens_back_garden') {
    return 'bright_sky';
  }
  if (areaId === 'classroom_detention') {
    return 'detention_classroom';
  }
  if (areaId === 'school_hallway' || areaId.startsWith('classroom_')) {
    return 'school_hallway';
  }
  if (areaId === 'school_grounds') {
    return 'school_grounds';
  }
  if (areaId === 'neighbourhood_street') {
    return 'neighbourhood_street';
  }
  return 'warm_room';
}
