import { StoryMissionDefinition } from "../../types";
import { beat, TOTAL_CAMPAIGN_MISSIONS } from "../beat";

export const ACT_1_MISSIONS: StoryMissionDefinition[] = [
  // =========================================================================
  // MISSION 1 — Rent Day & Static Shock (Green)
  // =========================================================================
  {
    id: 'm1_rent_day_static_shock',
    missionNumber: 1,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'Rent Day & Static Shock',
    subtitle: "Green's House → Neighbourhood Street",
    leadFighterId: 'green',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 780, y: 0, facing: 1 },
    openingScene: {
      id: 'm1_opening',
      episodeLabel: 'ACT I · MISSION 1/30',
      sceneTitle: 'Rent Day & Static Shock',
      cameraZoom: 1.2,
      actors: [
        { id: 'green', offsetX: -155, facing: 1, mood: 'annoyed', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: -35, facing: -1, mood: 'nervous', gesture: 'rulebook_point' },
        { id: 'black', offsetX: 90, facing: -1, mood: 'neutral', gesture: 'none' },
        { id: 'yellow', offsetX: 195, facing: -1, mood: 'nervous', gesture: 'none' },
      ],
      beats: [
        beat(
          'green',
          'angry',
          'annoyed',
          "Green skids into the room waving Olive's scorched rent bill while the lamp flickers violet.",
          "Olive's rent bill doubled, Yellow's hair is standing on end, and the kettle just spat violet sparks at me!",
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            fx: 'static_flicker',
            impactCallout: { text: 'SKID!', color: '#FEF08A', accentColor: '#16A34A' },
            actorStates: {
              green: { pose: 'point_accuse', mood: 'annoyed' },
              black: { pose: 'cross_arms', mood: 'neutral' },
              yellow: { mood: 'nervous', reaction: 'double_take' },
            },
          }
        ),
        beat(
          'black',
          'smug',
          'neutral',
          'Black shrugs lazily as Green groans and rubs his temples.',
          "Relax. Either the house is haunted or the street mains are surging — and ghosts don't pay rent either.",
          {
            gesture: 'none',
            actorStates: {
              black: { pose: 'shrug', mood: 'neutral' },
              green: { pose: 'facepalm', mood: 'annoyed' },
              yellow: { mood: 'nervous' },
            },
          }
        ),
        beat(
          'blue',
          'nervous',
          'nervous',
          'A sharp violet static pulse jolts through the living room, launching Blue straight off the rug!',
          "WHOA! That pulse came IN from Oak Lane's cable — and my telekinesis just twitched on its own!",
          {
            gesture: 'rulebook_point',
            popup: 'alert',
            fx: 'violet_sparks',
            cameraShake: 5.5,
            cameraZoom: 1.26,
            actorStates: {
              blue: { pose: 'shock_jolt', mood: 'nervous', hop: true, launchVy: -7.5 },
              green: { pose: 'shock_jolt', mood: 'intense', reaction: 'double_take' },
              black: { pose: 'battle_stance', mood: 'focused' },
              yellow: { pose: 'recoil', mood: 'nervous' },
            },
          }
        ),
        beat(
          'green',
          'angry',
          'intense',
          'Yellow steadies the rattling lamp while Green bolts toward the front porch in a fiery blur.',
          "Yellow, keep everyone clear of the sockets! Blue, Black — front yard, now! Nobody fries us on rent day!",
          {
            gesture: 'hands_on_hips',
            popup: 'alert',
            impactCallout: { text: 'WHOOSH!', color: '#FFFFFF', accentColor: '#22C55E' },
            actorStates: {
              yellow: { mood: 'focused', pose: 'idle' },
              blue: { mood: 'focused', pose: 'battle_stance' },
              black: { mood: 'focused', pose: 'battle_stance' },
              green: { exit: 'dash_left', mood: 'intense', pose: 'battle_stance' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm1_step_front_yard',
        objectiveText:
          "Step out to Green's Front Yard with Blue & Black to trace the violet mains surge.",
        areaId: 'greens_front_yard',
        x: 1120,
        y: 0,
        range: 130,
        promptText: 'Inspect Street Power Line',
        markerLabel: 'Front Yard Surge',
        accentColor: '#32CD32',
        scene: {
          id: 'm1_front_yard_scene',
          episodeLabel: 'ACT I · MISSION 1/30',
          sceneTitle: 'Static on the Kerb',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -120, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: 0, facing: 1, mood: 'nervous', gesture: 'rulebook_point' },
            { id: 'black', offsetX: 120, facing: -1, mood: 'focused', gesture: 'none' },
          ],
          beats: [
            beat(
              'blue',
              'nervous',
              'nervous',
              'A resonant violet crackle arcs across the streetlamp insulator; Blue braces his hands.',
              "Violet sparks are marching down Oak Lane from Town Centre — my telekinesis twitched again when it hummed!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                fx: 'violet_sparks',
                cameraShake: 4.0,
                lineByFlag: {
                  key: 'm1_meter_checked',
                  variants: {
                    yes: "Just like the porch meter showed — that four-second pulse from Town Centre made my powers twitch again!",
                  },
                },
                actorStates: {
                  blue: { mood: 'nervous', pose: 'shock_jolt', hop: true },
                  green: { mood: 'intense', pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black points east down Oak Lane where a trail of dust cuts past the kerb.',
              "Not just the poles. Someone in a crimson hoodie is poking council wiring like a toddler. That's Red.",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  black: { facing: 1, pose: 'point_accuse' },
                  green: { mood: 'annoyed' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green drops into a sprint stance facing Neighbourhood Street.',
              "Watch the door in case Olive turns up! I'll grab Red before he blows the street fuses AND my deposit!",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                actorStates: {
                  green: { offsetX: -85, moveStyle: 'run', pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm1_step_street_spar',
        objectiveText:
          'Chase down and confront Red on Neighbourhood Street before he tampers with the kerbside junction.',
        areaId: 'neighbourhood_street',
        x: 1580,
        y: 0,
        range: 135,
        promptText: 'Confront Red on Oak Lane',
        markerLabel: 'Red at Junction Box',
        accentColor: '#EF4444',
        optionalObjectives: [
          {
            id: 'm1_opt_check_meter',
            label: 'Inspect the humming kerbside meter box',
            areaId: 'neighbourhood_street',
            x: 920,
            y: 0,
            range: 110,
            promptText: 'Inspect Kerbside Meter Box',
            markerLabel: 'Optional · Meter Box',
            accentColor: '#38BDF8',
            setsMissionFlags: { m1_meter_checked: 'yes' },
            completionToast: 'Meter checked: four-second pulse traced east toward Town Centre.',
            scene: {
              id: 'm1_opt_meter_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Spinning Dial',
              cameraZoom: 1.24,
              actors: [
                { id: 'green', offsetX: -65, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'green',
                  'neutral',
                  'focused',
                  'Green crouches beside the humming kerbside meter as violet static ticks every four seconds.',
                  "Every four seconds a sharp pulse washes west from Town Centre — too regular for a loose wire!",
                  {
                    gesture: 'rulebook_point',
                    popup: 'alert',
                    fx: 'static_flicker',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm1_street_confront',
          episodeLabel: 'ACT I · MISSION 1/30',
          sceneTitle: 'Oak Lane Voltage Chase',
          cameraZoom: 1.24,
          actors: [
            { id: 'green', offsetX: -120, facing: 1, mood: 'annoyed', gesture: 'hands_on_hips' },
            { id: 'red', offsetX: 110, facing: -1, mood: 'smug', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'red',
              'smug',
              'smug',
              'Red taps the humming junction box with a grin as violet static snaps off the casing.',
              "Relax, landlord! I didn't fry your kettle — I'm chasing this juicy signal pulse back toward Town Centre!",
              {
                gesture: 'composed_back',
                popup: 'alert',
                fx: 'violet_sparks',
                actorStates: {
                  red: { hop: true, pose: 'recoil' },
                  green: { mood: 'annoyed', popup: 'anger' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green flares fire along his fists as Red grins and backs into a sprinter crouch.',
              "I'm NOT the landlord — I'm the mug who pays her! And your pulse made Blue's powers glitch through a wall!",
              {
                gesture: 'hands_on_hips',
                popup: 'anger',
                cameraShake: 3.5,
                lineByFlag: {
                  key: 'm1_meter_checked',
                  variants: {
                    yes: "That four-second pulse from Town Centre made Blue's powers glitch through a brick wall! Step back!",
                  },
                },
                actorStates: {
                  green: { offsetX: -90, moveStyle: 'run', pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'Red laughs and bolts east down Oak Lane along the sparking power poles!',
              "Made powers glitch, eh? Catch me down Oak Lane first, Green, then we'll test your flames!",
              {
                gesture: 'composed_back',
                popup: 'alert',
                actorStates: {
                  red: { offsetX: 145, facing: 1, moveStyle: 'dash', pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
        chase: {
          id: 'm1_oak_lane_voltage_chase',
          mode: 'pursuit',
          title: 'OAK LANE VOLTAGE CHASE',
          objectiveLabel: 'Catch Red before he reaches the Town Centre arch!',
          accentColor: '#EF4444',
          actorId: 'red',
          actorName: 'Red',
          actorColor: '#FF2A3B',
          direction: 1,
          playerStartX: 1580,
          playerStartY: 0,
          actorStartX: 1860,
          actorStartY: 0,
          finishX: 3440,
          catchRadius: 72,
          timeLimitFrames: 780,
          baseSpeed: 4.55,
          minSpeed: 3.9,
          maxSpeed: 5.55,
          banterCues: [
            {
              id: 'm1_chase_open',
              triggerProgress: 0,
              speakerId: 'red',
              speakerName: 'Red',
              speakerColor: '#FF2A3B',
              line: "Too slow, Green! Follow the violet sparks if you can keep up!",
            },
            {
              id: 'm1_chase_mid',
              triggerProgress: 0.45,
              speakerId: 'green',
              speakerName: 'Green',
              speakerColor: '#00F08A',
              line: "Hold it, Red! That street cable isn't a toy!",
            },
          ],
        },
        triggersSpar: {
          opponentId: 'red',
          arenaTheme: 'neighbourhood_street',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm1_resolution',
          episodeLabel: 'ACT I · MISSION 1/30',
          sceneTitle: 'More Than a Power Cut',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -105, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'red', offsetX: 105, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'annoyed',
              'Red shakes out his knuckles, glancing back at the junction box with genuine curiosity.',
              "Alright, your flames still scorch fine! Weird thing is, my hands didn't feel that violet hum at all.",
              {
                gesture: 'none',
                actorStates: {
                  green: { mood: 'focused', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'green',
              'neutral',
              'focused',
              'Green frowns east toward Town Centre as a faint violet arc fades up the line.',
              "You didn't feel it? Blue felt it indoors, and my fire stuttered on the first pulse. Something's scanning us.",
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
              }
            ),
            beat(
              'red',
              'smug',
              'smug',
              'Red grins and jogs off toward Town Centre while the streetlamp hums.',
              "Sounds like homework for Blue's clipboard. Me? I'm off east to meet whoever built this shiny disaster!",
              {
                gesture: 'composed_back',
                actorStates: {
                  red: { offsetX: 145, facing: 1, moveStyle: 'run', hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 2 — Don't Touch the Glowing Thing (Orange)
  // =========================================================================
  {
    id: 'm2_dont_touch_glowing_thing',
    missionNumber: 2,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: "Don't Touch the Glowing Thing",
    subtitle: 'Neighbourhood Street → Town Centre → The Arcade',
    leadFighterId: 'orange',
    startAreaId: 'neighbourhood_street',
    startSpawn: { x: 1120, y: 0, facing: 1 },
    openingScene: {
      id: 'm2_opening',
      episodeLabel: 'ACT I · MISSION 2/30',
      sceneTitle: "Don't Touch the Glowing Thing",
      cameraZoom: 1.2,
      actors: [
        { id: 'orange', offsetX: -95, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
        { id: 'silver', offsetX: 105, facing: -1, mood: 'chill', gesture: 'none' },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange crouches near a buzzing kerbside strip, yanking his fingers back as a hot spark snaps.',
          "Whoa, Silver! Look at that violet pulse zipping along the kerb! It's humming like an arcade cabinet!",
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            fx: 'violet_sparks',
            actorStates: {
              orange: { hop: true, pose: 'shock_jolt' },
            },
          }
        ),
        beat(
          'silver',
          'neutral',
          'chill',
          'Silver flips a waffle off his griddle and nods down Oak Lane toward Town Centre.',
          "Hands off live wiring, mate — enthusiasm isn't rubber insulation. That pulse shot straight into Town Centre.",
          {
            gesture: 'rulebook_point',
            actorStates: {
              silver: { mood: 'chill' },
              orange: { mood: 'focused' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange zips into a sprint pose toward Town Centre, trainers squeaking on the tarmac.',
          "No touching, promise! I'll just follow it — if it fries The Arcade's cabinets, Purple's gonna lose it!",
          {
            gesture: 'hands_on_hips',
            actorStates: {
              orange: { offsetX: -55, moveStyle: 'run', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm2_step_town_centre',
        objectiveText:
          'Follow the violet pulse into Town Centre, meet Purple, and race her toward The Arcade.',
        areaId: 'town_centre',
        x: 265,
        y: 0,
        range: 135,
        promptText: 'Meet Purple by Street Relay',
        markerLabel: 'Town Centre Relay',
        accentColor: '#F97316',
        optionalObjectives: [
          {
            id: 'm2_opt_check_relay_tag',
            label: 'Inspect the serial plate on the street relay',
            areaId: 'town_centre',
            x: 165,
            y: 0,
            range: 95,
            promptText: 'Check Relay Serial Plate',
            markerLabel: 'Optional · Relay Plate',
            accentColor: '#38BDF8',
            setsMissionFlags: { m2_saw_white_mark: 'yes' },
            completionToast: 'Relay plate logged: crisp white stencil reads "PRISM NODE 04".',
            scene: {
              id: 'm2_opt_plate_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Crisp White Stencil',
              cameraZoom: 1.24,
              actors: [
                { id: 'orange', offsetX: -75, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
                { id: 'purple', offsetX: 80, facing: -1, mood: 'focused', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'orange',
                  'excited',
                  'focused',
                  'Orange leans near the cool outer casing without touching the live wires.',
                  "Hey, Purple! There's a metal badge bolted to the lamppost box — it says 'PRISM NODE 04' in white paint!",
                  {
                    gesture: 'rulebook_point',
                    popup: 'alert',
                  }
                ),
                beat(
                  'purple',
                  'neutral',
                  'focused',
                  'Purple jots the label down, eyeing the eastern skyline.',
                  "Prism Node 04? That is definitely NOT council gear. Green's going to want that label.",
                  {
                    gesture: 'hands_on_hips',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm2_town_centre_chase',
          episodeLabel: 'ACT I · MISSION 2/30',
          sceneTitle: 'Blank Reading',
          cameraZoom: 1.24,
          actors: [
            { id: 'orange', offsetX: -95, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'purple', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'rulebook_point' },
          ],
          beats: [
            beat(
              'purple',
              'neutral',
              'focused',
              'Purple holds up Turquoise’s handheld power-signature scanner as a thin violet scan-ring sweeps past.',
              "Hold still, Orange! Turquoise lent me this power-signature scanner — let me check what that pulse tracks!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                fx: 'static_flicker',
              }
            ),
            beat(
              'purple',
              'nervous',
              'nervous',
              'Purple taps the screen twice. The display flashes a flat blank bar: [NO SIGNATURE DETECTED].',
              "Wait... it logged my powers and Green's fire trace right away. Now I scan you and... it's completely BLANK?!",
              {
                gesture: 'nervous_bounce',
                popup: 'question',
                actorStates: {
                  purple: { pose: 'shock_jolt', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange beams proudly — then yelps and leaps back a metre as a real live spark snaps off the relay box!',
              "Blank?! Wait — does that mean I'm invincible to lasers and— OW! NOPE! VERY NOT INVINCIBLE!",
              {
                gesture: 'nervous_bounce',
                fx: 'violet_sparks',
                cameraShake: 4.5,
                impactCallout: { text: 'ZAP!', color: '#FACC15', accentColor: '#EF4444' },
                actorStates: {
                  orange: { offsetX: -145, moveStyle: 'hop', pose: 'shock_jolt', hop: true, mood: 'nervous' },
                  purple: { mood: 'annoyed', popup: 'sweat' },
                },
              }
            ),
            beat(
              'purple',
              'angry',
              'annoyed',
              'Purple ducks another shower of live sparks and sprints east toward The Arcade!',
              "NO! It means you have NO powers to scan — real sparks STILL fry you! Race me to The Arcade, now!",
              {
                gesture: 'rulebook_point',
                popup: 'anger',
                actorStates: {
                  purple: { offsetX: 130, facing: 1, moveStyle: 'run', pose: 'point_accuse' },
                  orange: { offsetX: -110, moveStyle: 'run', mood: 'focused', hop: true },
                },
              }
            ),
          ],
        },
        chase: {
          id: 'm2_high_street_spark_sprint',
          mode: 'pursuit',
          title: 'HIGH STREET SPARK SPRINT',
          objectiveLabel: 'Keep up with Purple to The Arcade before she vanishes inside!',
          accentColor: '#F97316',
          actorId: 'purple',
          actorName: 'Purple',
          actorColor: '#A855F7',
          direction: 1,
          playerStartX: 250,
          playerStartY: 0,
          actorStartX: 520,
          actorStartY: 0,
          finishX: 2060,
          catchRadius: 72,
          timeLimitFrames: 960,
          baseSpeed: 5.2,
          minSpeed: 4.6,
          maxSpeed: 6.2,
          routeHops: [
            { triggerX: 460, jumpVy: -12.5 },
            { triggerX: 1020, jumpVy: -11.5 },
          ],
          banterCues: [
            {
              id: 'm2_chase_open',
              triggerProgress: 0,
              speakerId: 'purple',
              speakerName: 'Purple',
              speakerColor: '#A855F7',
              line: "Dodge the live sparks, Orange — blank scan or not, electricity still bites!",
            },
            {
              id: 'm2_chase_mid',
              triggerProgress: 0.45,
              speakerId: 'orange',
              speakerName: 'Orange',
              speakerColor: '#F97316',
              line: "Coming through! Watch the delivery crates!",
            },
          ],
        },
      },
      {
        id: 'm2_step_arcade_spar',
        objectiveText:
          'Head inside The Arcade to help Green, Purple, and Pink kill the sparking wall relay.',
        areaId: 'the_arcade',
        x: 840,
        y: 0,
        range: 135,
        promptText: 'Kill the Arcade Relay',
        markerLabel: 'Arcade Wall Relay',
        accentColor: '#A855F7',
        scene: {
          id: 'm2_arcade_confront',
          episodeLabel: 'ACT I · MISSION 2/30',
          sceneTitle: 'Blank Reading, Fast Hands',
          cameraZoom: 1.22,
          actors: [
            { id: 'orange', offsetX: -165, facing: 1, mood: 'nervous', gesture: 'none' },
            { id: 'purple', offsetX: -55, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'pink', offsetX: 60, facing: -1, mood: 'smug', gesture: 'rulebook_point' },
            { id: 'green', offsetX: 165, facing: -1, mood: 'intense', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'pink',
              'smug',
              'smug',
              'Pink steps neatly clear of a humming wall panel as arcade screens ripple with violet static.',
              "Careful — that wall relay behind the claw machine just pulsed. My shimmer flickered, and Green nearly singed the desk!",
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
                actorStates: {
                  pink: { pose: 'cross_arms' },
                  green: { pose: 'recoil', mood: 'annoyed' },
                },
              }
            ),
            beat(
              'green',
              'nervous',
              'intense',
              'Green lowers his smoking knuckles, staring incredulously between Orange and Purple.',
              "Orange? You walked straight through the scan wave without a blink?! Purple, what did Turquoise's scanner say?",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                lineByFlag: {
                  key: 'm2_saw_white_mark',
                  variants: {
                    yes: "'PRISM NODE 04' on the street box AND you ignored the scan wave?! Purple, what did Turquoise's scanner say?",
                  },
                },
                actorStates: {
                  green: { pose: 'point_accuse', hop: true },
                  orange: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'purple',
              'neutral',
              'focused',
              'Purple tilts the flat blank readout toward Green while sparks crackle beside the relay switch.',
              "Total blank — it scans powers, and Orange has none. The sparks are real though! How do you cut that wall switch?",
              {
                gesture: 'rulebook_point',
                fx: 'violet_sparks',
                popup: 'question',
                actorStates: {
                  purple: { pose: 'point_accuse' },
                  orange: { mood: 'focused', pose: 'battle_stance' },
                },
                choices: [
                  {
                    id: 'm2_use_broom',
                    label: 'Flip the relay switch with a wooden broom handle',
                    sublabel: 'Keep clear of live sparks · Safe mechanical cutoff',
                    tone: 'calm',
                    choiceOutcomeTag: 'Broom Cutoff',
                    responseBeat: beat(
                      'orange',
                      'excited',
                      'happy',
                      'Orange vaults a stool, grabs the broom behind the desk, and flips the breaker down with a crisp clack!',
                      "CLACK! Wooden handle, zero shocks, and not a single cabinet scratched! Pure footwork, baby!",
                      {
                        fx: 'shockwave',
                        cameraShake: 3.5,
                        impactCallout: { text: 'CLACK!', color: '#F97316', accentColor: '#FEF08A', scale: 1.04 },
                        actorStates: {
                          orange: { offsetX: -95, moveStyle: 'hop', hop: true, pose: 'point_accuse', mood: 'happy' },
                          green: { mood: 'happy', pose: 'cross_arms' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm2_yank_fuse_mat',
                    label: 'Slide a rubber floor mat under the plug and pull it clean',
                    sublabel: 'Quick hands · Pull the relay lead cleanly',
                    tone: 'bold',
                    choiceOutcomeTag: 'Insulated Yank',
                    responseBeat: beat(
                      'orange',
                      'excited',
                      'happy',
                      'Orange slides across the tiles on a rubber arcade mat and snaps the sparking lead cleanly out of the wall!',
                      "BOOM! Rubber mat, clean pull, zero fried trainers! Nobody messes with High Score night!",
                      {
                        fx: 'shockwave',
                        cameraShake: 4.0,
                        impactCallout: { text: 'YOINK!', color: '#F97316', accentColor: '#A855F7', scale: 1.04 },
                        actorStates: {
                          orange: { offsetX: -85, moveStyle: 'dash', hop: true, pose: 'laugh_cackle', mood: 'happy' },
                          pink: { mood: 'happy', hop: true },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
            beat(
              'purple',
              'neutral',
              'focused',
              'The arcade screens glow steady again; Purple stows Turquoise’s scanner and glances east.',
              "Whoever wired Town Centre isn't stealing power — they're scanning Colourite powers. Tell Turquoise right away!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                actorStates: {
                  purple: { pose: 'point_accuse' },
                  green: { mood: 'focused', pose: 'idle' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 3 — Uncalibrated Test (White)
  // =========================================================================
  {
    id: 'm3_uncalibrated_test',
    missionNumber: 3,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'Uncalibrated Test',
    subtitle: "Sandy Desert → Turquoise's Lab Exterior",
    leadFighterId: 'white',
    startAreaId: 'sandy_desert',
    startSpawn: { x: 2480, y: 0, facing: -1 },
    openingScene: {
      id: 'm3_opening',
      episodeLabel: 'ACT I · MISSION 3/30',
      sceneTitle: 'Uncalibrated Test',
      cameraZoom: 1.2,
      actors: [
        { id: 'red', offsetX: -115, facing: 1, mood: 'intense', gesture: 'none' },
        { id: 'white', offsetX: 110, facing: -1, mood: 'smug', gesture: 'rulebook_point' },
      ],
      beats: [
        beat(
          'red',
          'angry',
          'intense',
          'Red jabs a thumb at his chest as a sharp soundwave cracks across the desert pylon.',
          "Hold up, White! Green's fire twitched on Oak Lane, yet I felt nothing. Did your scanner miss me?!",
          {
            gesture: 'rulebook_point',
            popup: 'question',
            fx: 'violet_sparks',
            cameraPanOffsetX: -34,
            impactCallout: { text: 'CRACK!', color: '#FDE047', accentColor: '#7C3AED' },
            actorStates: {
              red: { hop: true, pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'smug',
          'White taps a locked note marked [T.E.A. INNER CIRCLE: RED / GREY] on his slate.',
          "Hardly. I excluded T.E.A.'s inner circle — you and Grey stay off the Prism Core's Stage One power scan.",
          {
            gesture: 'rulebook_point',
            popup: 'alert',
            cameraPanOffsetX: 28,
            fx: 'static_flicker',
            actorStates: {
              white: { pose: 'cross_arms' },
              red: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'red',
          'excited',
          'smug',
          'Red leans eagerly over the desert console before White smoothly folds the screen.',
          "VIP list, nice! So if your machine logs everyone's powers, can I nick the whole town's set at once?",
          {
            gesture: 'composed_back',
            actorStates: {
              red: { offsetX: -85, moveStyle: 'hop', hop: true },
              white: { mood: 'annoyed', pose: 'facepalm' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'focused',
          "White snaps the slate shut and turns west toward Turquoise's Lab dome across the dunes.",
          "It tracks targets, Red — you still steal one power at a time. Come on; let's go irritate Turquoise.",
          {
            gesture: 'rulebook_point',
            actorStates: {
              white: { facing: -1, pose: 'battle_stance' },
              red: { facing: -1, mood: 'intense', pose: 'battle_stance' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm3_step_lab_siphon',
        objectiveText:
          "Walk west across Sandy Desert to Turquoise's Lab exterior for a live power scan.",
        areaId: 'sandy_desert',
        x: 1510,
        y: 0,
        range: 140,
        promptText: 'Run Live Power Scan',
        markerLabel: "Turquoise's Lab Perimeter",
        accentColor: '#38BDF8',
        optionalObjectives: [
          {
            id: 'm3_opt_inspect_filter_log',
            label: 'Check the T.E.A. off-list note on the relay',
            areaId: 'sandy_desert',
            x: 1980,
            y: 0,
            range: 115,
            promptText: 'Inspect Off-List Note',
            markerLabel: 'Optional · T.E.A. Note',
            accentColor: '#38BDF8',
            setsMissionFlags: { m3_checked_filter: 'yes' },
            completionToast: 'Note checked: Red & Grey left off the list; Grey stays clear of active relays.',
            scene: {
              id: 'm3_opt_filter_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Inner-Circle Off-List',
              cameraZoom: 1.24,
              actors: [
                { id: 'red', offsetX: -85, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
                { id: 'white', offsetX: 85, facing: -1, mood: 'neutral', gesture: 'none' },
              ],
              beats: [
                beat(
                  'red',
                  'neutral',
                  'focused',
                  'Red squints at the [RED / GREY] line glowing on the desert relay box.',
                  "If Grey's kept off the power scan too, why isn't he out here testing relays with us?",
                  {
                    gesture: 'rulebook_point',
                    popup: 'question',
                  }
                ),
                beat(
                  'white',
                  'neutral',
                  'smug',
                  'White snaps the relay latch shut with an indifferent flick.',
                  "Old lab trauma — Grey won't stand near active relays. He watches from outside range, which suits me fine.",
                  {
                    gesture: 'none',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm3_lab_confront',
          episodeLabel: 'ACT I · MISSION 3/30',
          sceneTitle: 'Lab Perimeter Probe',
          cameraZoom: 1.24,
          actors: [
            { id: 'turquoise', offsetX: -140, facing: 1, mood: 'intense', gesture: 'intercom_wave' },
            { id: 'white', offsetX: 40, facing: -1, mood: 'smug', gesture: 'rulebook_point' },
            { id: 'red', offsetX: 155, facing: -1, mood: 'smug', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'turquoise',
              'angry',
              'intense',
              'Turquoise bursts from the lab entrance holding a whining handheld scanner.',
              "White?! I knew that soundwave spike wasn't random! Are you scanning powers right outside my lab?!",
              {
                gesture: 'intercom_wave',
                popup: 'anger',
                fx: 'violet_sparks',
                cameraShake: 4.0,
                actorStates: {
                  turquoise: { pose: 'point_accuse', hop: true },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'smug',
              'White hums a crystalline soundwave chord that ripples across the desert sand.',
              "Sharp as ever, Turquoise. One crisp scan pulse, and your power joins my list.",
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
                lineByFlag: {
                  key: 'm3_checked_filter',
                  variants: {
                    yes: "Unlike T.E.A.'s inner circle, you aren't left off the list — one clean pulse and we log your power.",
                  },
                },
                actorStates: {
                  white: { offsetX: 20, moveStyle: 'walk', pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'turquoise',
              'angry',
              'intense',
              'Turquoise triggers her perimeter alarm as Green rushes up the western dune track!',
              "Not on my watch! Green already warned me after the Arcade surge — try scanning through him first!",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                actorStates: {
                  turquoise: { pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'green',
          arenaTheme: 'turquoises_lab',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm3_resolution',
          episodeLabel: 'ACT I · MISSION 3/30',
          sceneTitle: 'Signal Logged',
          cameraZoom: 1.2,
          actors: [
            { id: 'red', offsetX: -95, facing: 1, mood: 'smug', gesture: 'composed_back' },
            { id: 'white', offsetX: 95, facing: -1, mood: 'smug', gesture: 'rulebook_point' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'smug',
              'White folds his slate cleanly as the violet hum fades into the desert wind.',
              "Magnificent. Civic Square's hub logged Green's power — next we turn up the static across town.",
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
                actorStates: {
                  white: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'Red cracks his knuckles eagerly while White gives a cool nod.',
              "Less PowerPoint, more punching! Put me on Civic Square door duty when you crank that signal up!",
              {
                gesture: 'hands_on_hips',
                actorStates: {
                  red: { hop: true, pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 4 — By the Book (Blue)
  // =========================================================================
  {
    id: 'm4_by_the_book',
    missionNumber: 4,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'By the Book',
    subtitle: 'School Grounds → School Hallway → Classroom 104',
    leadFighterId: 'blue',
    startAreaId: 'school_grounds',
    startSpawn: { x: 1560, y: 0, facing: 1 },
    openingScene: {
      id: 'm4_opening',
      episodeLabel: 'ACT I · MISSION 4/30',
      sceneTitle: 'By the Book',
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -125, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'gold', offsetX: 5, facing: -1, mood: 'nervous', gesture: 'none' },
        { id: 'cyan', offsetX: 120, facing: -1, mood: 'intense', gesture: 'nervous_bounce' },
      ],
      beats: [
        beat(
          'cyan',
          'nervous',
          'intense',
          'Cyan waves both arms outside the school gates while the courtyard bell rings erratically.',
          "Blue! The intercom just let out a violet screech, and my mist control stuttered right in the middle of P.E.!",
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            fx: 'static_flicker',
            actorStates: {
              cyan: { hop: true, pose: 'shock_jolt' },
            },
          }
        ),
        beat(
          'gold',
          'nervous',
          'nervous',
          'Gold clutches his books tightly as violet static pops across the courtyard speakers.',
          "My shimmer dropped out too, and Room 104's latch jammed! Orange is trapped inside with a sparking projector!",
          {
            gesture: 'none',
            popup: 'sweat',
            actorStates: {
              gold: { pose: 'recoil' },
              blue: { mood: 'focused', popup: 'alert' },
            },
          }
        ),
        beat(
          'blue',
          'angry',
          'focused',
          'Blue clicks his pen sharply, logging the timestamp before heading inside.',
          "Same relay wave that hit Oak Lane and The Arcade! Stay here — I'll get Judge Teal to unlock Room 104!",
          {
            gesture: 'rulebook_point',
            actorStates: {
              blue: { offsetX: -90, moveStyle: 'walk', pose: 'battle_stance', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm4_step_hallway',
        objectiveText:
          'Enter School Hallway and coordinate with Judge Teal to release jammed Room 104.',
        areaId: 'school_hallway',
        x: 1380,
        y: 0,
        range: 135,
        promptText: 'Speak with Judge Teal',
        markerLabel: 'Judge Teal in Hallway',
        accentColor: '#2563EB',
        optionalObjectives: [
          {
            id: 'm4_opt_check_pa_box',
            label: 'Inspect the buzzing hallway PA relay',
            areaId: 'school_hallway',
            x: 820,
            y: 0,
            range: 115,
            promptText: 'Inspect Hallway PA Box',
            markerLabel: 'Optional · PA Conduit',
            accentColor: '#38BDF8',
            setsMissionFlags: { m4_logged_pa_route: 'yes' },
            completionToast: 'School PA conduit traced back to Civic Square town distribution.',
            scene: {
              id: 'm4_opt_pa_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Town Feed Trace',
              cameraZoom: 1.24,
              actors: [
                { id: 'blue', offsetX: 0, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue sketches a conduit arrow on his clipboard beside the humming PA relay.',
                  "Aha — it isn't school wiring at all. That interference is riding the mains straight in from Civic Square!",
                  {
                    gesture: 'rulebook_point',
                    popup: 'alert',
                    fx: 'static_flicker',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm4_hallway_scene',
          episodeLabel: 'ACT I · MISSION 4/30',
          sceneTitle: 'Procedure Under Static',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -100, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'teal', offsetX: 100, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'teal',
              'angry',
              'annoyed',
              'Judge Teal taps a regulation clipboard beside the buzzing Room 104 door.',
              "Blue! The bells are tapping morse code, lockers are popping open, and Orange is losing an argument with a projector!",
              {
                gesture: 'hands_on_hips',
                popup: 'anger',
                cameraShake: 3.0,
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue presents his neat timeline chart while a loud clatter echoes from Room 104.',
              "It's an external power-signature interference wave! Cyan and Gold's powers flickered and the latch jammed!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                lineByFlag: {
                  key: 'm4_logged_pa_route',
                  variants: {
                    yes: "It's external interference from the Civic Square line! Cyan and Gold flickered and Room 104 jammed shut!",
                  },
                },
              }
            ),
            beat(
              'teal',
              'angry',
              'annoyed',
              'Judge Teal flips the corridor manual latch override with a sharp metallic clack.',
              "Manual release is open! Get inside and stop Orange before he throws a school chair at that projector!",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { mood: 'focused', pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm4_step_classroom_spar',
        objectiveText:
          'Enter Classroom 104 and unplug the sparking projector before Orange gets zapped.',
        areaId: 'classroom_year10',
        x: 700,
        y: 0,
        range: 135,
        promptText: 'Rescue Orange in Room 104',
        markerLabel: 'Classroom 104 Rescue',
        accentColor: '#F97316',
        scene: {
          id: 'm4_classroom_confront',
          episodeLabel: 'ACT I · MISSION 4/30',
          sceneTitle: 'Alarm Bell Rescue',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -105, facing: 1, mood: 'nervous', gesture: 'rulebook_point' },
            { id: 'orange', offsetX: 100, facing: -1, mood: 'intense', gesture: 'nervous_bounce' },
          ],
          beats: [
            beat(
              'orange',
              'nervous',
              'intense',
              'Orange vaults a desk clutching a ruler as an overhead speaker spits real electrical sparks.',
              "THE BELL WON'T STOP, THE PROJECTOR IS SHOOTING REAL SPARKS, AND I PANIC-DRANK TWO FIZZY ORANGE SODAS!",
              {
                gesture: 'nervous_bounce',
                fx: 'violet_sparks',
                cameraShake: 4.5,
                impactCallout: { text: 'BZZZT!', color: '#FACC15', accentColor: '#F97316' },
                actorStates: {
                  orange: { hop: true, pose: 'shock_jolt' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue ducks a live spark and eyeballs the wall socket while Orange bounces off the chalkboard ledge.',
              "Zero power-flicker on you at all — just pure fizzy sugar panic! How do I kill that sparking projector?",
              {
                gesture: 'rulebook_point',
                popup: 'question',
                actorStates: {
                  blue: { pose: 'point_accuse' },
                  orange: { offsetX: 75, moveStyle: 'hop', hop: true },
                },
                choices: [
                  {
                    id: 'm4_telekinesis_plug',
                    label: 'Yank the projector plug out with telekinesis',
                    sublabel: 'Fast rescue · Pull the lead from across the room',
                    tone: 'bold',
                    choiceOutcomeTag: 'Telekinetic Unplug',
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'focused',
                      'Blue snaps two fingers — a blue kinetic pull rips the projector lead clean out of the socket!',
                      "Hold still, Orange — POP! Lead's out, bell's quiet, and nobody broke a single school desk!",
                      {
                        fx: 'shockwave',
                        cameraShake: 3.5,
                        impactCallout: { text: 'POP!', color: '#2563EB', accentColor: '#FACC15', scale: 1.04 },
                        actorStates: {
                          blue: { offsetX: -65, moveStyle: 'dash', pose: 'point_accuse' },
                          orange: { pose: 'land_crouch', mood: 'happy' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm4_talk_orange_down',
                    label: 'Talk Orange clear and flip the wall fuse by hand',
                    sublabel: 'By the Guidelines · Zero indoor power use',
                    tone: 'calm',
                    choiceOutcomeTag: 'Guidelines Cutoff',
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'focused',
                      'Blue waves Orange behind the teacher’s desk and clicks the safety wall switch off cleanly.',
                      "Step back behind the desk, Orange — Section Three, wall breaker OFF! Clean and completely kid-friendly!",
                      {
                        impactCallout: { text: 'CLICK!', color: '#2563EB', accentColor: '#38BDF8', scale: 1.0 },
                        actorStates: {
                          blue: { offsetX: -55, moveStyle: 'walk', pose: 'point_accuse' },
                          orange: { offsetX: 115, moveStyle: 'slide', mood: 'happy', pose: 'idle' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange slumps onto a desk catching his breath while the classroom lights steady.',
              "Whew... bell stopped, sparks dead, heart rate dropping. Cheers for saving my trainers, Blue!",
              {
                gesture: 'none',
                actorStates: {
                  orange: { pose: 'shrug', mood: 'happy' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              "Blue circles 'CIVIC SQUARE HUB' twice on his clipboard.",
              "Three sites hit — powered Colourites flicker while you only dodge real sparks. Every trail leads to Civic Square.",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                actorStates: {
                  blue: { pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 5 — Not My Problem (Black)
  // =========================================================================
  {
    id: 'm5_not_my_problem',
    missionNumber: 5,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'Not My Problem',
    subtitle: 'Rainbow Mart → Town Centre (Civic Square)',
    leadFighterId: 'black',
    startAreaId: 'rainbow_mart',
    startSpawn: { x: 1120, y: 0, facing: 1 },
    openingScene: {
      id: 'm5_opening',
      episodeLabel: 'ACT I · MISSION 5/30',
      sceneTitle: 'Not My Problem',
      cameraZoom: 1.2,
      actors: [
        { id: 'black', offsetX: -100, facing: 1, mood: 'neutral', gesture: 'none' },
        { id: 'magenta', offsetX: 100, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
      ],
      beats: [
        beat(
          'magenta',
          'angry',
          'annoyed',
          'Magenta marches up pointing at the humming drinks fridge inside Rainbow Mart.',
          "Every hour, Black! Violet static surges through the wall from Civic Square and kills my chilled drinks fridge!",
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            fx: 'static_flicker',
            actorStates: {
              magenta: { offsetX: 65, moveStyle: 'walk', pose: 'point_accuse' },
              black: { pose: 'shrug' },
            },
          }
        ),
        beat(
          'black',
          'nervous',
          'annoyed',
          'A violent violet arc pops out of the drinks cabinet, slamming Black backward across the aisle!',
          "Ugh! Did that static surge just blow my last cold iced coffee AND knock me into the crisp rack?!",
          {
            gesture: 'none',
            fx: 'violet_sparks',
            hitStopFrames: 5,
            cameraShake: 6.5,
            impactCallout: { text: 'WHAM!', color: '#FEF08A', accentColor: '#9333EA' },
            actorStates: {
              black: {
                mood: 'annoyed',
                pose: 'shock_jolt',
                knockbackX: -115,
                launchVy: -8.5,
                slam: true,
                hitStopFrames: 5,
              },
            },
          }
        ),
        beat(
          'magenta',
          'neutral',
          'focused',
          'Magenta points firmly toward the shop doorway leading out to Town Centre.',
          "Red's pacing Civic Square outside like a bouncer next to a white junction hub. Go tell him to pack it in!",
          {
            gesture: 'rulebook_point',
            popup: 'alert',
            actorStates: {
              black: { mood: 'focused', pose: 'battle_stance' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm5_step_civic_boss',
        objectiveText:
          'Exit Rainbow Mart and confront Red beside the humming Civic Square hub in Town Centre.',
        areaId: 'town_centre',
        x: 2960,
        y: 0,
        range: 145,
        promptText: 'Confront Red at Civic Square',
        markerLabel: 'Civic Square Hub',
        accentColor: '#9333EA',
        optionalObjectives: [
          {
            id: 'm5_opt_check_hub_conduit',
            label: 'Trace the armoured conduits leaving Civic Square',
            areaId: 'town_centre',
            x: 2340,
            y: 0,
            range: 120,
            promptText: 'Inspect Civic Square Conduits',
            markerLabel: 'Optional · Hub Conduits',
            accentColor: '#38BDF8',
            setsMissionFlags: { m5_traced_conduit: 'yes' },
            completionToast: 'Hub cables mapped: lines split to Downtown Rooftops, Forest, and eastern desert.',
            scene: {
              id: 'm5_opt_conduit_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Three-Way Junction',
              cameraZoom: 1.24,
              actors: [
                { id: 'black', offsetX: 0, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'black',
                  'neutral',
                  'focused',
                  'Black studies the junction markings beneath the Civic Square paving grate.',
                  "Underground feed from the desert, one branch up to Downtown Rooftops, another south to the Forest. Planned.",
                  {
                    gesture: 'rulebook_point',
                    popup: 'alert',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm5_civic_confront',
          episodeLabel: 'ACT I · MISSION 5/30',
          sceneTitle: 'Civic Square Stand-Off',
          cameraZoom: 1.24,
          actors: [
            { id: 'black', offsetX: -115, facing: 1, mood: 'annoyed', gesture: 'none' },
            { id: 'red', offsetX: 110, facing: -1, mood: 'smug', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'red',
              'smug',
              'smug',
              'Red flexes a crackling stolen-power aura in front of the humming central hub.',
              "Back off, Black! White put me on Civic Square guard — one fresh stolen charge at a time is plenty for you!",
              {
                gesture: 'composed_back',
                popup: 'alert',
                fx: 'violet_sparks',
                actorStates: {
                  red: { hop: true, pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black summons a steady dark Jail Orb shimmer along his sleeve, deadpan and calm.',
              "White wired Civic Square like a science fair AND warmed up Magenta's chilled coffee. Unforgivable.",
              {
                gesture: 'rulebook_point',
                lineByFlag: {
                  key: 'm5_traced_conduit',
                  variants: {
                    yes: "Desert feed into Civic Square, split to Rooftops and the Forest — and you ruined my cold coffee. Classy.",
                  },
                },
                actorStates: {
                  black: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'Red lunges forward in a burst of crimson sparks as Civic Square clears out.',
              "Talk all you like! You want near White's central hub, you go through me first!",
              {
                gesture: 'hands_on_hips',
                cameraShake: 4.0,
                actorStates: {
                  red: { offsetX: 85, moveStyle: 'dash', pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'red',
          arenaTheme: 'town_centre',
          isBoss: true,
          bossTitle: 'OVERCHARGED RED',
          bossHpMult: 1.25,
          bossDamageMult: 1.1,
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm5_resolution',
          episodeLabel: 'ACT I · MISSION 5/30',
          sceneTitle: 'Desert Trail',
          cameraZoom: 1.2,
          actors: [
            { id: 'black', offsetX: -100, facing: 1, mood: 'focused', gesture: 'none' },
            { id: 'red', offsetX: 110, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'annoyed',
              'Red skids backward, wiping his cheek and grinning defiantly before bolting east.',
              "Tch — stolen charge is spent! Don't get smug, Black — the real power comes straight from Sandy Desert anyway!",
              {
                gesture: 'composed_back',
                actorStates: {
                  red: { offsetX: 145, facing: 1, moveStyle: 'run', hop: true },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black watches Red sprint down the eastern road while the Civic Square hub pulses low.',
              "Sandy Desert... straight into Civic Square. Fine. I'm calling Green. Mostly about the iced coffee.",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 6 — Power Surge in the Dunes (Red)
  // =========================================================================
  {
    id: 'm6_power_surge_dunes',
    missionNumber: 6,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'Power Surge in the Dunes',
    subtitle: 'Sandy Desert Outpost → Eastern Generator Ridge',
    leadFighterId: 'red',
    startAreaId: 'sandy_desert',
    startSpawn: { x: 1120, y: 0, facing: 1 },
    openingScene: {
      id: 'm6_opening',
      episodeLabel: 'ACT I · MISSION 6/30',
      sceneTitle: 'Power Surge in the Dunes',
      cameraZoom: 1.2,
      actors: [
        { id: 'red', offsetX: -140, facing: 1, mood: 'intense', gesture: 'none' },
        { id: 'brown', offsetX: -15, facing: -1, mood: 'nervous', gesture: 'nervous_bounce' },
        { id: 'grey', offsetX: 155, facing: -1, mood: 'focused', gesture: 'none' },
      ],
      beats: [
        beat(
          'brown',
          'nervous',
          'nervous',
          'Brown shields his eyes from blown sand as a low turbine thrum vibrates beneath the dunes.',
          "Red! White cranked up the desert generator to pump extra power underground straight to Civic Square!",
          {
            gesture: 'nervous_bounce',
            popup: 'sweat',
            fx: 'static_flicker',
            cameraShake: 3.5,
            actorStates: {
              brown: { pose: 'recoil' },
            },
          }
        ),
        beat(
          'red',
          'angry',
          'annoyed',
          'Red scoffs, pointing at the wide gap Grey deliberately keeps from every active relay pylon.',
          "Still allergic to plug sockets, Grey? White took you off the list and you're still thirty paces back!",
          {
            gesture: 'composed_back',
            actorStates: {
              red: { hop: true, pose: 'point_accuse' },
              grey: { pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'grey',
          'neutral',
          'focused',
          "Grey's expression stays cool and guarded as he lowers his compact meter.",
          "Staying off a list isn't the same as hugging humming bombs. Green's on the ridge — go say hello.",
          {
            gesture: 'none',
            popup: 'alert',
            actorStates: {
              grey: { pose: 'idle' },
              red: { mood: 'intense', reaction: 'head_turn' },
            },
          }
        ),
        beat(
          'red',
          'excited',
          'intense',
          'Red grins and sprints east across the dunes toward the generator ridge.',
          "Suits me! Green wants to poke around our desert generator? I'll meet him on the ridge and finish Oak Lane!",
          {
            gesture: 'hands_on_hips',
            actorStates: {
              red: { offsetX: -100, moveStyle: 'run', pose: 'battle_stance', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm6_step_ridge_finale',
        objectiveText:
          "Sprint east across Sandy Desert to intercept Green before he reaches White's generator.",
        areaId: 'sandy_desert',
        x: 2800,
        y: 0,
        range: 145,
        promptText: 'Intercept Green at Generator Ridge',
        markerLabel: 'Generator Ridge',
        accentColor: '#EF4444',
        optionalObjectives: [
          {
            id: 'm6_opt_check_underground_line',
            label: 'Check the buried Civic Square power conduit',
            areaId: 'sandy_desert',
            x: 2050,
            y: 0,
            range: 120,
            promptText: 'Inspect Buried Trunk Line',
            markerLabel: 'Optional · Desert Conduit',
            accentColor: '#38BDF8',
            setsMissionFlags: { m6_checked_cable: 'yes' },
            completionToast: 'Buried desert trunk line confirmed: feeds Civic Square hub independently.',
            scene: {
              id: 'm6_opt_cable_scene',
              episodeLabel: 'ACT I · OPTIONAL CLUE',
              sceneTitle: 'Buried Trunk Line',
              cameraZoom: 1.24,
              actors: [
                { id: 'red', offsetX: 0, facing: 1, mood: 'smug', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'red',
                  'smug',
                  'smug',
                  'Red taps his heel against the thick steel conduit hatch half-buried in the desert sand.',
                  "Thick trunk cable straight under the sand to Civic Square. Even if Town Hall cut mains, White's hub runs!",
                  {
                    gesture: 'rulebook_point',
                    popup: 'alert',
                  }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm6_ridge_confront',
          episodeLabel: 'ACT I · FINALE 6/30',
          sceneTitle: 'Generator Ridge Clash',
          cameraZoom: 1.24,
          actors: [
            { id: 'red', offsetX: -110, facing: 1, mood: 'smug', gesture: 'composed_back' },
            { id: 'green', offsetX: 110, facing: -1, mood: 'intense', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'green',
              'angry',
              'intense',
              'Green skids to a halt on the dune crest, flames flaring against the humming sky.',
              "Black traced Civic Square's conduit out here, Red! That desert generator is flooding the whole town — stop it!",
              {
                gesture: 'hands_on_hips',
                popup: 'anger',
                fx: 'violet_sparks',
                actorStates: {
                  green: { pose: 'point_accuse', hop: true },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'Red crouches low, kicking up a crest of hot sand as both rivals ignite.',
              "Not a chance, Green! White's finally shaking this town up, and you aren't pulling the plug on the main show!",
              {
                gesture: 'composed_back',
                popup: 'alert',
                cameraShake: 4.0,
                lineByFlag: {
                  key: 'm6_checked_cable',
                  variants: {
                    yes: "Not a chance! That buried line feeds Civic Square nonstop, and you aren't unplugging the main show!",
                  },
                },
                actorStates: {
                  red: { offsetX: -85, moveStyle: 'dash', pose: 'battle_stance', hop: true },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'green',
          arenaTheme: 'sandy_desert',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm6_act1_finale',
          episodeLabel: 'ACT I · FINALE 6/30',
          sceneTitle: 'Stage Two Begins',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -170, facing: 1, mood: 'annoyed', gesture: 'none' },
            { id: 'red', offsetX: -55, facing: 1, mood: 'smug', gesture: 'composed_back' },
            { id: 'white', offsetX: 65, facing: -1, mood: 'smug', gesture: 'rulebook_point' },
            { id: 'grey', offsetX: 175, facing: -1, mood: 'focused', gesture: 'none' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'smug',
              'White steps onto the upper ridge while a bright violet pulse surges down the buried cable.',
              "Nicely stalled, Red. The desert generator is locked into Civic Square, and our power scan is complete.",
              {
                gesture: 'rulebook_point',
                fx: 'violet_sparks',
                cameraShake: 4.5,
                actorStates: {
                  white: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green pushes upright, spotting Grey keeping well clear of the buzzing pylons behind White.',
              "Of COURSE it's White — AND Grey?! You buried a power grid under the dunes! What are you doing to us?!",
              {
                gesture: 'hands_on_hips',
                popup: 'anger',
                actorStates: {
                  green: { pose: 'point_accuse', hop: true },
                },
              }
            ),
            beat(
              'grey',
              'neutral',
              'focused',
              'Grey lowers his meter calmly, never once stepping inside the active relay range.',
              "Civic Square hub is locked in. Interference is now live across Downtown Rooftops and town relays.",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                actorStates: {
                  grey: { pose: 'idle' },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'smug',
              'A violet arc cracks across the desert horizon as White, Red, and Grey withdraw beyond the ridge.',
              "Run home and warn Turquoise, Green. By morning, every Colourite in town will feel Harmonic Drift.",
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
                actorStates: {
                  white: { exit: 'dash_right' },
                },
              }
            ),
          ],
        },
      },
    ],
  },
];
