import { StoryMissionDefinition } from "../../types";
import { beat, TOTAL_CAMPAIGN_MISSIONS } from "../beat";

export const ACT_2_MISSIONS: StoryMissionDefinition[] = [
  // ── MISSION 7 — "EMERGENCY LAB BRIEFING" (GREEN → BLUE HANDOFF) ────────────
  {
    id: 'm7_emergency_lab_briefing',
    missionNumber: 7,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Emergency Lab Briefing',
    subtitle: "Green's Living Room → Turquoise's Lab (Green → Blue Handoff)",
    leadFighterId: 'green',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 780, y: 0, facing: 1 },
    openingScene: {
      id: 'm7_opening',
      episodeLabel: 'ACT II · MISSION 7/30',
      sceneTitle: 'Emergency Lab Briefing',
      cameraZoom: 1.22,
      actors: [
        { id: 'green', offsetX: -115, facing: 1, mood: 'annoyed', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: 80, facing: -1, mood: 'nervous', gesture: 'rulebook_point' },
      ],
      beats: [
        beat(
          'turquoise',
          'nervous',
          'focused',
          "Turquoise's lab intercom crackles across the living room.",
          "Green! Blue! White's static just hit three districts! Get to my lab NOW — I mapped the whole network!",
          {
            delivery: 'intercom',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            fx: 'static_flicker',
            cameraShake: 4.5,
            actorStates: {
              green: { mood: 'intense', popup: 'alert', pose: 'shock_jolt', hop: true },
              blue: { mood: 'nervous', popup: 'sweat', pose: 'recoil', reaction: 'double_take' },
            },
          }
        ),
        beat(
          'green',
          'angry',
          'annoyed',
          'Green glares at the crackling intercom, hands on hips.',
          "Why do I always have to put up with this?! Come on, Blue — we're heading to Turquoise's lab!",
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            actorStates: {
              green: { offsetX: -85, moveStyle: 'run', pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue snaps his notebook shut and hops to attention.',
          "Already packed! My school logs match Civic Square's conduit — let's see what Turquoise found!",
          {
            gesture: 'rulebook_point',
            actorStates: {
              blue: { offsetX: 55, moveStyle: 'hop', pose: 'shock_jolt', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm7_step_lab_briefing',
        objectiveText: "Travel to Turquoise's Lab and inspect the main diagnostic console.",
        areaId: 'turquoises_lab',
        x: 1315,
        y: 0,
        range: 110,
        promptText: 'Inspect Diagnostic Console',
        markerLabel: 'Diagnostic Console',
        accentColor: '#00F08A',
        optionalObjectives: [
          {
            id: 'm7_opt_check_network_map',
            label: "Inspect Turquoise's relay network schematic",
            areaId: 'turquoises_lab',
            x: 920,
            y: 0,
            range: 110,
            promptText: 'Inspect Network Schematic',
            markerLabel: 'Optional · Relay Map',
            accentColor: '#38BDF8',
            setsMissionFlags: { m7_checked_map: 'yes' },
            completionToast: 'Network map logged: Civic Square feeds Downtown Rooftops and a separate Forest backup relay.',
            scene: {
              id: 'm7_opt_map_scene',
              episodeLabel: 'ACT II · OPTIONAL CLUE',
              sceneTitle: 'Relay Topology',
              cameraZoom: 1.24,
              actors: [
                { id: 'green', offsetX: -75, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
                { id: 'blue', offsetX: 75, facing: -1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue traces the glowing schematic lines across Turquoise’s wall monitor.',
                  "Look — Civic Square feeds Downtown Rooftops for town relays, PLUS a separate backup line straight to the Forest!",
                  { gesture: 'rulebook_point', popup: 'alert' }
                ),
                beat(
                  'green',
                  'angry',
                  'focused',
                  'Green frowns at the desert-to-plaza power line sketched underneath.',
                  "And the Sandy Desert generator feeds Civic Square underground, with an internal reserve battery as backup.",
                  { gesture: 'hands_on_hips' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm7_step_briefing_scene',
          episodeLabel: 'ACT II · MISSION 7/30',
          sceneTitle: 'The Prism Network',
          cameraZoom: 1.24,
          actors: [
            { id: 'green', offsetX: -140, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -35, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'turquoise', offsetX: 115, facing: -1, mood: 'intense', gesture: 'intercom_wave' },
          ],
          beats: [
            beat(
              'turquoise',
              'nervous',
              'intense',
              'Turquoise taps rapidly across the flashing console as violet sparks snap.',
              "Here's White's Prism Core plan: Stage One scanned powers, Stage Two jams them — Stage Three shuts them off!",
              {
                gesture: 'intercom_wave',
                popup: 'alert',
                fx: 'violet_sparks',
                cameraShake: 4.0,
                actorStates: {
                  turquoise: { offsetX: 90, moveStyle: 'walk', pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'turquoise',
              'neutral',
              'intense',
              'Turquoise highlights the Civic Square central hub, its reserve battery, and two relay outputs.',
              "Desert generator feeds Civic Square underground — plus a reserve battery, Rooftops relays, and a Forest backup!",
              {
                gesture: 'intercom_wave',
                lineByFlag: {
                  key: 'm7_checked_map',
                  variants: {
                    yes: "Just like the wall map shows: desert line plus reserve battery at Civic Square, feeding Rooftops and the Forest!",
                  },
                },
              }
            ),
            beat(
              'blue',
              'excited',
              'focused',
              'Blue steps briskly up to the glowing lab shield console ahead of Green.',
              "Tag me in, Green! My telekinesis can lock Turquoise's lab shield against that static — stand clear!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                actorStates: {
                  blue: { offsetX: 10, moveStyle: 'dash', pose: 'point_accuse' },
                  turquoise: { mood: 'focused', popup: 'sparks', reaction: 'lean_in' },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm7_step_blue_regulator_spar',
        objectiveText: "Switch to Blue and calibrate Turquoise's lab shield console.",
        areaId: 'turquoises_lab',
        x: 1680,
        y: 0,
        range: 115,
        promptText: 'Calibrate Lab Shield',
        markerLabel: 'Lab Shield Console',
        accentColor: '#38BDF8',
        switchLeadToFighterId: 'blue',
        scene: {
          id: 'm7_step_spar_scene',
          episodeLabel: 'ACT II · MISSION 7/30',
          sceneTitle: 'Shield Locked In',
          cameraZoom: 1.25,
          actors: [
            { id: 'blue', offsetX: -115, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'green', offsetX: 70, facing: -1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'turquoise', offsetX: 175, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
          ],
          beats: [
            beat(
              'turquoise',
              'excited',
              'focused',
              'Turquoise throws the breaker — violet static arcs around the workbench gauges!',
              "Feeding live street static into the shield now, Blue — fry my kettle and I'm invoicing Green!",
              {
                gesture: 'intercom_wave',
                fx: 'shockwave',
                popup: 'question',
                actorStates: {
                  turquoise: { pose: 'point_accuse' },
                  green: { pose: 'recoil' },
                },
                choices: [
                  {
                    id: 'm7_steady_tune',
                    label: 'Balance the shield dial smoothly with telekinesis',
                    sublabel: 'Careful precision · Steady teal glow',
                    tone: 'calm',
                    choiceOutcomeTag: 'Steady Tune',
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'focused',
                      'Blue floats the brass dial gently into place; the lab screens settle to a calm teal line.',
                      "Easy does it... notch by notch, zero sparks, and — LOCKED! Textbook lab safety!",
                      {
                        impactCallout: { text: 'LOCKED!', color: '#0EA5E9', accentColor: '#38BDF8', scale: 1.02 },
                        actorStates: {
                          blue: { offsetX: -75, moveStyle: 'walk', pose: 'point_accuse', mood: 'happy' },
                          turquoise: { mood: 'happy', hop: true },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm7_snap_override',
                    label: "Snap the shield straight onto White's frequency",
                    sublabel: 'Bold override · Instant full-power lock',
                    tone: 'bold',
                    choiceOutcomeTag: 'Fast Lock',
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'intense',
                      'Blue slams the shield dial home in one telekinetic burst — a bright teal ring sweeps the lab!',
                      "No time to wait — SNAP! Shield's locked solid, and not a single beaker cracked!",
                      {
                        fx: 'shockwave',
                        cameraShake: 4.0,
                        impactCallout: { text: 'SNAP!', color: '#2563EB', accentColor: '#FACC15', scale: 1.06 },
                        actorStates: {
                          blue: { offsetX: -60, moveStyle: 'dash', pose: 'battle_stance', mood: 'happy' },
                          green: { pose: 'shock_jolt', reaction: 'double_take' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
            beat(
              'turquoise',
              'excited',
              'happy',
              'The lab monitors glow steady — then a red alert flashes over COLOURS High!',
              "Lab shield's holding! Bad news though — Downtown Rooftops just fired a huge static spike into COLOURS High!",
              {
                gesture: 'intercom_wave',
                popup: 'alert',
                actorStates: {
                  turquoise: { pose: 'point_accuse' },
                  green: { pose: 'cross_arms', mood: 'neutral' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue catches his breath and taps the school alert on his checklist.',
              "COLOURS High?! Judge Teal's on hall duty — he'll put the entire postcode in detention if I don't hurry!",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { hop: true, pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 8 — "DETENTION LOCKDOWN" (BLUE, BRANCHING CHOICE) ──────────────
  {
    id: 'm8_detention_lockdown',
    missionNumber: 8,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Detention Lockdown',
    subtitle: 'School Hallway → Detention Wing → Room 106',
    leadFighterId: 'blue',
    startAreaId: 'school_hallway',
    startSpawn: { x: 480, y: 0, facing: 1 },
    openingScene: {
      id: 'm8_opening',
      episodeLabel: 'ACT II · MISSION 8/30',
      sceneTitle: 'Detention Lockdown',
      cameraZoom: 1.22,
      actors: [
        { id: 'blue', offsetX: -135, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'cyan', offsetX: -20, facing: 1, mood: 'nervous', gesture: 'none' },
        { id: 'gold', offsetX: 65, facing: -1, mood: 'focused', gesture: 'none' },
        { id: 'teal', offsetX: 165, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
      ],
      beats: [
        beat(
          'teal',
          'angry',
          'annoyed',
          'Corridor lights strobe as Judge Teal marches forward blocking the east wing.',
          "Shut up!! East wing's in Detention Lockdown! Nobody leaves until this violet interference stops!",
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            fx: 'static_flicker',
            cameraShake: 4.5,
            hitStopFrames: 3,
            impactCallout: { text: 'LOCKDOWN!', color: '#0F766E', accentColor: '#FACC15', scale: 1.06 },
            actorStates: {
              teal: { offsetX: 120, moveStyle: 'dash', pose: 'point_accuse' },
              cyan: { reaction: 'double_take', pose: 'recoil' },
              gold: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'cyan',
          'nervous',
          'nervous',
          'Cyan recoils from Room 106 while Gold shakes his glitching phone.',
          "Blue! Room 106 jammed shut when that static hit — Gold's phone died AND our powers keep stuttering!",
          {
            gesture: 'nervous_bounce',
            popup: 'sweat',
            actorStates: {
              cyan: { offsetX: -45, moveStyle: 'slide', pose: 'recoil', hop: true },
              gold: { offsetX: 40, moveStyle: 'slide', pose: 'rage_shake' },
              blue: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue steps past Cyan, flipping open his Guidelines toward the east wing.',
          "Downtown Rooftops is feeding static straight into the school grid! Stay back — I'll clear that lock jam!",
          {
            gesture: 'rulebook_point',
            popup: 'alert',
            cameraPanOffsetX: -12,
            actorStates: {
              blue: { offsetX: -95, moveStyle: 'walk', pose: 'point_accuse' },
              teal: { pose: 'cross_arms' },
              cyan: { pose: 'idle' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm8_step_hallway_jam',
        objectiveText: 'Reach the East Wing & Detention Corner in School Hallway and clear the static jam.',
        areaId: 'school_hallway',
        x: 2560,
        y: 0,
        range: 110,
        promptText: 'Clear Hallway Static Jam',
        markerLabel: 'Hallway Static Jam',
        accentColor: '#2563EB',
        optionalObjectives: [
          {
            id: 'm8_opt_check_rooftop_feed',
            label: 'Check the corridor breaker for rooftop relay interference',
            areaId: 'school_hallway',
            x: 1650,
            y: 0,
            range: 110,
            promptText: 'Inspect Corridor Breaker',
            markerLabel: 'Optional · Rooftop Feed',
            accentColor: '#38BDF8',
            setsMissionFlags: { m8_traced_rooftops: 'yes' },
            completionToast: 'School surge confirmed: boosted straight from the Downtown Rooftops node.',
            scene: {
              id: 'm8_opt_feed_scene',
              episodeLabel: 'ACT II · OPTIONAL CLUE',
              sceneTitle: 'Rooftop Relay Link',
              cameraZoom: 1.24,
              actors: [
                { id: 'blue', offsetX: 0, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue logs the pulsing signal code blinking across the corridor fuse board.',
                  "Confirmed — the school lock jam is riding a signal straight down from the Downtown Rooftops junction!",
                  { gesture: 'rulebook_point', popup: 'alert', fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm8_step_jam_scene',
          episodeLabel: 'ACT II · MISSION 8/30',
          sceneTitle: 'Lockdown Static Jam',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -110, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'cyan', offsetX: 25, facing: -1, mood: 'nervous', gesture: 'none' },
            { id: 'teal', offsetX: 145, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'teal',
              'neutral',
              'annoyed',
              'Judge Teal taps his clipboard beside the crackling detention-wing junction box.',
              "Fix that box without scratching ONE locker, Blue — or it's a £300 fine, three minutes in prison, and no biscuit!",
              { gesture: 'hands_on_hips', fx: 'static_flicker' }
            ),
            beat(
              'blue',
              'nervous',
              'focused',
              'Violet arcs snap across the Room 106 latch — Blue weighs textbook protocol against forcing the seal.',
              "The latch is sparking like mad. Do I follow the Guidelines step-by-step, or blast it open with telekinesis?",
              {
                gesture: 'rulebook_point',
                popup: 'question',
                choices: [
                  {
                    id: 'guidelines_protocol',
                    label: 'Follow Guidelines Protocol',
                    sublabel: 'Careful step-by-step cutoff · Standard duel pace',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Guidelines Lock',
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'focused',
                      'Blue methodically grounds the junction box by the book; the Room 106 lock clicks open cleanly.',
                      "Easy... ground the static line first, follow Section Four, and — click! Clean, safe, and totally kid-friendly!",
                      {
                        gesture: 'rulebook_point',
                        popup: 'alert',
                        actorStates: {
                          teal: { mood: 'neutral' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'telekinetic_push',
                    label: 'Brute-Force Telekinetic Push',
                    sublabel: 'Blast the jam open fast · Triggers Hyper-Flow duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Telekinetic Surge',
                    responseBeat: beat(
                      'blue',
                      'angry',
                      'intense',
                      'Blue unleashes a sudden kinetic surge that shatters the static jam and floods the corridor with sparks!',
                      "Forget waiting — I'm NOT paying £300 today! TELEKINETIC PUSH!!",
                      {
                        gesture: 'rulebook_point',
                        popup: 'sparks',
                        fx: 'shockwave',
                        actorStates: {
                          teal: { mood: 'annoyed', popup: 'anger' },
                          cyan: { mood: 'nervous', popup: 'alert' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
          ],
        },
      },
      {
        id: 'm8_step_detention_spar',
        objectiveText: 'Enter Room 106 (Languages & Detention) and stop Red from exploiting the lockdown.',
        areaId: 'classroom_detention',
        x: 780,
        y: 0,
        range: 110,
        promptText: 'Confront Red in Room 106',
        markerLabel: 'Detention Room',
        accentColor: '#EF4444',
        scene: {
          id: 'm8_step_detention_scene',
          episodeLabel: 'ACT II · MISSION 8/30',
          sceneTitle: 'Detention Showdown',
          cameraZoom: 1.25,
          actors: [
            { id: 'blue', offsetX: -120, facing: 1, mood: 'intense', gesture: 'rulebook_point' },
            { id: 'red', offsetX: 65, facing: -1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'teal', offsetX: 175, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'red',
              'smug',
              'intense',
              'Crimson sparks flare around Red between the desks as White’s school relay hums overhead.',
              "MWAHAHAHAHA! White's static rattled the whole school, so I dropped in to snag a fresh stolen power — yours!",
              { gesture: 'crimson_flare', popup: 'sparks', fx: 'crimson_flare', cameraShake: 6 }
            ),
            beat(
              'blue',
              'angry',
              'intense',
              'Blue steps between the desks, braced to defend his powers and clear Room 106.',
              "You hijacked Room 106 during third period?! ARE YOU KIDDING ME?! Shut up and get out of my school, Red!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                lineByFlag: {
                  key: 'm8_traced_rooftops',
                  variants: {
                    yes: "You rode White's Downtown Rooftops surge straight into Room 106?! Out of my school right now, Red!",
                  },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'red',
          arenaTheme: 'detention_classroom',
          isBoss: false,
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm8_post_spar_scene',
          episodeLabel: 'ACT II · MISSION 8/30',
          sceneTitle: 'Lockdown Lifted',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -110, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'red', offsetX: 45, facing: -1, mood: 'annoyed', gesture: 'none' },
            { id: 'teal', offsetX: 165, facing: -1, mood: 'neutral', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'teal',
              'neutral',
              'neutral',
              'The overhead lamps steady; Judge Teal ticks off his clipboard.',
              "Hmph. Lockdown lifted. Though my meter says White's booster pulse just shifted into Town Centre!",
              { gesture: 'hands_on_hips' }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue straightens his tie as a faint violet blip pings toward the Town Centre arcade.',
              "Town Centre? Wait — Orange is at The Arcade right now! Somebody needs to check on him fast!",
              { gesture: 'rulebook_point', popup: 'alert' }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 9 — "CLAW MACHINE HEIST" (ORANGE, PROP FRENZY BOSS CLASH) ──────
  {
    id: 'm9_claw_machine_heist',
    missionNumber: 9,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Claw Machine Heist',
    subtitle: 'Town Centre Shopping Precinct → The Arcade',
    leadFighterId: 'orange',
    startAreaId: 'town_centre',
    startSpawn: { x: 2140, y: 0, facing: 1 },
    openingScene: {
      id: 'm9_opening',
      episodeLabel: 'ACT II · MISSION 9/30',
      sceneTitle: 'Claw Machine Heist',
      cameraZoom: 1.22,
      actors: [
        { id: 'orange', offsetX: -120, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
        { id: 'purple', offsetX: 55, facing: -1, mood: 'annoyed', gesture: 'none' },
        { id: 'pink', offsetX: 165, facing: -1, mood: 'smug', gesture: 'none' },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange dashes up beside the marquee as violet sparks jump off the relay box.',
          "WHOA!! Purple! Pink! White's High Street relay box just popped loose and rolled inside The Arcade!",
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            fx: 'violet_sparks',
            cameraShake: 2,
            actorStates: {
              orange: { offsetX: -85, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
              purple: { reaction: 'double_take' },
              pink: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'purple',
          'angry',
          'annoyed',
          'Purple steps forward pointing at the buzzing doors, pinching the bridge of his nose.',
          "Turquoise needs that relay box to crack White's static — just do NOT smash the arcade machines!",
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            actorStates: {
              purple: { offsetX: 25, moveStyle: 'walk', pose: 'point_accuse' },
              orange: { pose: 'shrug', offsetX: -105, moveStyle: 'slide' },
              pink: { pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'pink',
          'smug',
          'smug',
          'Pink glides toward the glass, cackling toward the glowing prize corner inside.',
          "Too late — the glowing Prism module slid straight into the Stickman Land claw machine, and everyone else is glitching!",
          {
            gesture: 'hands_on_hips',
            popup: 'question',
            actorStates: {
              pink: { offsetX: 120, moveStyle: 'slide', pose: 'laugh_cackle' },
              orange: { offsetX: -55, moveStyle: 'dash', hop: true },
              purple: { pose: 'facepalm' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm9_step_track_capacitor',
        objectiveText: 'Trace the loose Prism relay splitter in the Town Centre Shopping Precinct.',
        areaId: 'town_centre',
        x: 2150,
        y: 0,
        range: 110,
        promptText: 'Trace Relay Module',
        markerLabel: 'Relay Splitter Trail',
        accentColor: '#F97316',
        optionalObjectives: [
          {
            id: 'm9_opt_check_arcade_tap',
            label: 'Inspect the High Street booster splice outside The Arcade',
            areaId: 'town_centre',
            x: 1750,
            y: 0,
            range: 110,
            promptText: 'Inspect Booster Splice',
            markerLabel: 'Optional · Booster Splice',
            accentColor: '#38BDF8',
            setsMissionFlags: { m9_logged_splice: 'yes' },
            completionToast: 'Splice inspected: relay module boosted High Street static straight from Civic Square.',
            scene: {
              id: 'm9_opt_splice_scene',
              episodeLabel: 'ACT II · OPTIONAL CLUE',
              sceneTitle: 'High Street Booster',
              cameraZoom: 1.24,
              actors: [
                { id: 'orange', offsetX: -70, facing: 1, mood: 'focused', gesture: 'nervous_bounce' },
                { id: 'purple', offsetX: 70, facing: -1, mood: 'focused', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'purple',
                  'neutral',
                  'focused',
                  'Purple examines the empty mounting bracket clipped to the precinct conduit.',
                  "White wired this module to amplify Civic Square's interference down High Street. Turquoise needs it intact!",
                  { gesture: 'hands_on_hips', popup: 'alert' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm9_step_trace_scene',
          episodeLabel: 'ACT II · MISSION 9/30',
          sceneTitle: 'Arcade Signal Lock',
          cameraZoom: 1.23,
          actors: [
            { id: 'orange', offsetX: -95, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'purple', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'A bright violet pulse hums through the Arcade doorway; Orange feels zero power flicker.',
              "Zero powers means my head feels great — I'll grab the module! And maybe win a plushie with my spare 50p!",
              { gesture: 'nervous_bounce', fx: 'violet_sparks', popup: 'sparks' }
            ),
            beat(
              'purple',
              'neutral',
              'focused',
              'Purple sighs and points urgently at the live sparking cabinets inside.',
              "Fine — your blank scan lets you get close, just dodge flying stools and real sparks! Move!",
              { popup: 'alert' }
            ),
          ],
        },
      },
      {
        id: 'm9_step_arcade_claw_spar',
        objectiveText: 'Enter The Arcade and retrieve White’s Prism module from the overloaded claw machine.',
        areaId: 'the_arcade',
        x: 1246,
        y: 0,
        range: 115,
        promptText: 'Inspect Overloaded Claw Machine',
        markerLabel: 'Overloaded Claw Machine',
        accentColor: '#A855F7',
        scene: {
          id: 'm9_step_claw_scene',
          episodeLabel: 'ACT II · MISSION 9/30',
          sceneTitle: 'Claw Machine Overcharge',
          cameraZoom: 1.25,
          actors: [
            { id: 'orange', offsetX: -155, facing: 1, mood: 'intense', gesture: 'nervous_bounce' },
            { id: 'purple', offsetX: -55, facing: 1, mood: 'annoyed', gesture: 'none' },
            { id: 'pink', offsetX: 55, facing: -1, mood: 'smug', gesture: 'none' },
            { id: 'black', offsetX: 165, facing: -1, mood: 'intense', gesture: 'orb_twirl' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'intense',
              'The claw machine rattles violently as White’s Prism module flashes inside the chute!',
              "Aha!! Found White's relay module behind the plushies! Wait — WHOA, WHY ARE THE CHAIRS FLOATING?!",
              {
                gesture: 'nervous_bounce',
                fx: 'shockwave',
                popup: 'alert',
                cameraShake: 4,
                hitStopFrames: 3,
                actorStates: {
                  orange: { offsetX: -110, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
                  purple: { reaction: 'double_take', pose: 'recoil' },
                  pink: { reaction: 'double_take' },
                  black: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'intense',
              'Black surges in front of the prize counter, wrestling his crackling Jail Orb.',
              "Back off, Orange! That module's pulling my recorded Jail Orb signature haywire — keep clear of the glass!",
              {
                gesture: 'orb_twirl',
                popup: 'sparks',
                fx: 'violet_sparks',
                cameraShake: 4,
                impactCallout: { text: 'OVERCHARGE!', color: '#7C3AED', accentColor: '#FACC15', scale: 1.08 },
                actorStates: {
                  black: { offsetX: 95, moveStyle: 'dash', pose: 'clash_lunge' },
                  orange: { offsetX: -145, moveStyle: 'slide', pose: 'recoil' },
                  purple: { offsetX: -85, moveStyle: 'slide', pose: 'facepalm' },
                },
                lineByFlag: {
                  key: 'm9_logged_splice',
                  variants: {
                    yes: "White's High Street booster is dragging my Jail Orb haywire — back up before the whole arcade blows!",
                  },
                },
              }
            ),
            beat(
              'pink',
              'excited',
              'smug',
              'Pink slides behind a pinball row cackling as cabinets buzz into Prop Frenzy.',
              "Ooh, flying arcade stools AND Black losing his cool? Nobody move, I'm watching every second of this!",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                actorStates: {
                  pink: { offsetX: 15, moveStyle: 'slide', hop: true, pose: 'laugh_cackle' },
                  purple: { offsetX: -95, moveStyle: 'slide', pose: 'recoil' },
                  orange: { offsetX: -120, moveStyle: 'walk', pose: 'battle_stance' },
                  black: { pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'black',
          arenaTheme: 'the_arcade',
          isBoss: true,
          bossTitle: 'ARCADE OVERCHARGE',
          bossHpMult: 1.22,
          bossDamageMult: 1.1,
          matchModifier: 'prop_frenzy',
        },
        postSparScene: {
          id: 'm9_post_spar_scene',
          episodeLabel: 'ACT II · MISSION 9/30',
          sceneTitle: 'Relay Module Secured',
          cameraZoom: 1.22,
          actors: [
            { id: 'orange', offsetX: -140, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'purple', offsetX: -35, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'pink', offsetX: 70, facing: -1, mood: 'neutral', gesture: 'none' },
            { id: 'black', offsetX: 165, facing: -1, mood: 'neutral', gesture: 'orb_twirl' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange leaps to catch the glowing Prism module popping straight from the prize hatch.',
              "YES!! Got White's relay module for Turquoise AND didn't scratch a single plushie! Womp womp, Black!",
              {
                gesture: 'nervous_bounce',
                popup: 'alert',
                impactCallout: { text: 'SECURED!', color: '#F97316', accentColor: '#FACC15', scale: 1.05 },
                actorStates: {
                  orange: { offsetX: -95, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
                  purple: { hop: true, pose: 'idle' },
                  pink: { pose: 'shrug' },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black steps forward eyeing his Jail Orb as a faint pulse still echoes across the floor.',
              "Wait — the module's powered down, so why is my Jail Orb STILL echoing Civic Square's signal? Not good.",
              {
                gesture: 'orb_twirl',
                popup: 'sparks',
                fx: 'static_flicker',
                cameraPanOffsetX: 20,
                actorStates: {
                  black: { offsetX: 120, moveStyle: 'walk', pose: 'battle_stance' },
                  orange: { reaction: 'lean_in', pose: 'idle' },
                  purple: { reaction: 'lean_in' },
                },
              }
            ),
          ],
        },
      },
    ],
  },
  // ── MISSION 10: JAIL ORB INTERFERENCE ──────────────────────────────────────
  {
    id: 'm10_jail_orb_interference',
    missionNumber: 10,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Jail Orb Interference',
    subtitle: "Black's orb starts echoing White's hidden frequency across the house.",
    leadFighterId: 'black',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 520, y: 0, facing: 1 },
    openingScene: {
      id: 'm10_opening_scene',
      episodeLabel: 'ACT II · MISSION 10/30',
      sceneTitle: 'Resonance in the Living Room',
      cameraZoom: 1.24,
      actors: [
        { id: 'black', offsetX: -120, facing: 1, mood: 'annoyed', gesture: 'orb_twirl' },
        { id: 'blue', offsetX: 30, facing: -1, mood: 'nervous', gesture: 'hands_on_hips' },
        { id: 'green', offsetX: 165, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
      ],
      beats: [
        beat(
          'black',
          'angry',
          'annoyed',
          "Black's Jail Orb snaps out a violet pulse that rattles the living room lamps.",
          "Oi — pack it in! White's static turned my Jail Orb into a humming microwave!",
          { gesture: 'orb_twirl', popup: 'sparks', fx: 'violet_sparks', actorStates: { black: { pose: 'point_accuse' } } }
        ),
        beat(
          'blue',
          'nervous',
          'nervous',
          'Blue holds up his notebook as static crackles off the sofa; Black deadpans.',
          "If the Prism Core is tuning straight to your power, shutting our powers off completely can't be far behind!",
          { gesture: 'rulebook_point', actorStates: { blue: { pose: 'point_accuse' }, black: { pose: 'facepalm' } } }
        ),
        beat(
          'black',
          'smug',
          'focused',
          'Black cuts straight across him and jerks a thumb toward Oak Lane.',
          "Skip the panic. The signal's right down Oak Lane, and I'm shutting it off myself.",
          { gesture: 'orb_twirl', popup: 'alert', actorStates: { black: { pose: 'cross_arms' } } }
        ),
      ],
    },
    steps: [
      {
        id: 'm10_step1_orb_echo',
        areaId: 'neighbourhood_street',
        x: 1240,
        y: 0,
        range: 135,
        markerLabel: 'Oak Lane Signal Echo',
        promptText: 'Trace the Jail Orb Echo',
        objectiveText:
          'Head out to Neighbourhood Street as Black and trace the Jail Orb signal echo past the bus stop.',
        accentColor: '#9333EA',
        scene: {
          id: 'm10_step1_scene',
          episodeLabel: 'ACT II · MISSION 10/30',
          sceneTitle: 'Pinging the Frequency',
          cameraZoom: 1.24,
          actors: [
            { id: 'black', offsetX: -115, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'blue', offsetX: 35, facing: -1, mood: 'focused', gesture: 'none' },
            { id: 'green', offsetX: 165, facing: -1, mood: 'nervous', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'black',
              'neutral',
              'focused',
              'Black lifts his Jail Orb; purple rings ripple down Oak Lane.',
              "There it is. White's bouncing a relay signal straight off the streetlamps twenty metres down the road.",
              { gesture: 'orb_twirl', popup: 'sparks', fx: 'violet_sparks' }
            ),
            beat(
              'blue',
              'nervous',
              'focused',
              'Blue squints east down Oak Lane through the buzzing air.',
              "Quiet the orb first or White's signal jams us. Your call, Black — calm it down or bounce it back?",
              {
                gesture: 'rulebook_point',
                choices: [
                  {
                    id: 'dampen_orb',
                    label: 'Steady the Orb calmly',
                    sublabel: 'Ground the echo cleanly before confronting White',
                    tone: 'calm',
                    choiceOutcomeTag: 'Orb Dampened',
                    setsStoryFlags: { m10_orb_tactic: 'dampened' },
                    responseBeat: beat(
                      'black',
                      'smug',
                      'focused',
                      'Black snaps his wrist and trims the orb down to a razor-clean hum.',
                      "Clean cutoff. Echo's steady — Blue, take point and cut White off up the lane.",
                      { gesture: 'orb_twirl', popup: 'sparks', fx: 'violet_sparks', actorStates: { black: { pose: 'point_accuse' } } }
                    ),
                  },
                  {
                    id: 'overload_pulse',
                    label: 'Bounce the signal straight back at White',
                    sublabel: 'Shake loose his tuning fork down the street',
                    tone: 'bold',
                    choiceOutcomeTag: 'Signal Ricochet',
                    setsStoryFlags: { m10_orb_tactic: 'bounced' },
                    responseBeat: beat(
                      'black',
                      'smug',
                      'smug',
                      'Black flicks the orb outward, rattling every bin and bench down Oak Lane.',
                      "Womp womp for White's neat little signal. Let him dodge his own echo — Blue, you're up!",
                      { gesture: 'orb_twirl', popup: 'alert', fx: 'static_flicker', actorStates: { black: { pose: 'shrug' } } }
                    ),
                  },
                ],
              }
            ),
          ],
        },
      },
      {
        id: 'm10_step2_street_ambush',
        areaId: 'neighbourhood_street',
        x: 2790,
        y: 0,
        range: 135,
        switchLeadToFighterId: 'blue',
        markerLabel: 'Cut Off White on Oak Lane',
        promptText: 'Stop White on Oak Lane',
        objectiveText:
          'Switch to Blue (Handoff!) and cut off White further east down Neighbourhood Street.',
        accentColor: '#2563EB',
        scene: {
          id: 'm10_step2_scene',
          episodeLabel: 'ACT II · MISSION 10/30',
          sceneTitle: 'Frequency Severed',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -120, facing: 1, mood: 'intense', gesture: 'rulebook_point' },
            { id: 'black', offsetX: -15, facing: 1, mood: 'annoyed', gesture: 'orb_twirl' },
            { id: 'white', offsetX: 145, facing: -1, mood: 'smug', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'smug',
              'White holds up a humming tuning fork as violet static flickers across the streetlamp overhead.',
              "Once my scanner logged Black's Jail Orb, nudging it into static from down the street was effortless.",
              { gesture: 'composed_back', fx: 'static_flicker' }
            ),
            beat(
              'blue',
              'angry',
              'intense',
              'Blue dashes forward and snaps White’s tuning fork right out of his hand with a crisp telekinetic yank!',
              "Weaponising our powers in broad daylight is NOT kid-friendly — SNAP! Give me that tuning fork!",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                fx: 'shockwave',
                hitStopFrames: 4,
                cameraShake: 5.0,
                impactCallout: { text: 'CRACK!', color: '#2563EB', accentColor: '#FACC15', scale: 1.08 },
                lineByFlag: {
                  key: 'm10_orb_tactic',
                  variants: {
                    bounced: "Black's rebound rattled your grip already — SNAP! That tuning fork is finished, White!",
                  },
                },
                actorStates: {
                  blue: { offsetX: -65, moveStyle: 'dash', pose: 'point_accuse' },
                  white: { pose: 'shock_jolt', reaction: 'recoil_step', knockbackX: 38 },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'smug',
              'White drops the cracked fork, dusts his sleeve calmly, and glides east down Oak Lane.',
              "My precision tuning fork! ...Fine, keep your orb, Black. Go check on Red before the desert cooks him.",
              {
                gesture: 'composed_back',
                actorStates: { white: { offsetX: 185, moveStyle: 'slide', pose: 'cross_arms' } },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black catches his now-quiet Jail Orb and gives Blue a rare approving nod.',
              "Finally stopped humming. Clean snag, Blue... though if White's ditching Red in the desert, trouble's coming.",
              {
                gesture: 'orb_twirl',
                popup: 'alert',
                actorStates: { black: { pose: 'shrug' }, blue: { mood: 'happy', pose: 'idle' } },
              }
            ),
          ],
        },
      },
    ],
  },
  // ── MISSION 11: FEEDBACK BURNOUT ───────────────────────────────────────────
  {
    id: 'm11_feedback_burnout',
    missionNumber: 11,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Feedback Burnout',
    subtitle: 'The missing limiter catches up to Red as the desert storm intensifies.',
    leadFighterId: 'red',
    startAreaId: 'sandy_desert',
    startSpawn: { x: 2210, y: 0, facing: 1 },
    openingScene: {
      id: 'm11_opening_scene',
      episodeLabel: 'ACT II · MISSION 11/30',
      sceneTitle: 'Overcharge in the Dunes',
      cameraZoom: 1.24,
      actors: [
        { id: 'red', offsetX: -115, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
        { id: 'brown', offsetX: 95, facing: -1, mood: 'nervous', gesture: 'none' },
      ],
      beats: [
        beat(
          'red',
          'angry',
          'intense',
          'Crackling red sparks whip off Red into the desert wind beside the humming generator trunk.',
          "OI! White cranked the desert generator too high — my stolen charge is surging back through my arms!",
          {
            gesture: 'crimson_flare',
            popup: 'sparks',
            fx: 'violet_sparks',
            cameraShake: 5,
            actorStates: {
              red: { offsetX: -85, moveStyle: 'dash', pose: 'rage_shake' },
              brown: { pose: 'shock_jolt', reaction: 'double_take', hop: true },
            },
          }
        ),
        beat(
          'brown',
          'nervous',
          'nervous',
          'Brown takes two cautious steps back, clutching his biscuit tin.',
          "Mate, you tried power-swapping mid-surge! Even Grey walked away — he didn't even warn us!",
          {
            popup: 'alert',
            actorStates: {
              brown: { offsetX: 125, moveStyle: 'slide', pose: 'recoil' },
            },
          }
        ),
        beat(
          'red',
          'smug',
          'intense',
          'Red points east across the dunes toward White’s generator dome.',
          "White stripped the surge limiter out of my rig! Nobody cooks ME in my own desert — I'm marching straight over!",
          {
            gesture: 'crimson_flare',
            fx: 'static_flicker',
            actorStates: {
              red: { offsetX: -55, moveStyle: 'run', pose: 'laugh_cackle' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm11_step1_outpost_surge',
        areaId: 'sandy_desert',
        x: 2625,
        y: 0,
        range: 135,
        markerLabel: 'Dunes Between Outpost & Base',
        promptText: "Confront White's Desert Surge",
        objectiveText:
          "Storm east across the Sandy Desert as Red between Red's Outpost and White's Base.",
        accentColor: '#E11D48',
        scene: {
          id: 'm11_step1_scene',
          episodeLabel: 'ACT II · MISSION 11/30',
          sceneTitle: 'Feedback Overload',
          cameraZoom: 1.24,
          actors: [
            { id: 'red', offsetX: -120, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'white', offsetX: 35, facing: -1, mood: 'smug', gesture: 'composed_back' },
            { id: 'brown', offsetX: 165, facing: -1, mood: 'nervous', gesture: 'none' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red skids to a halt in the sand, spraying erratic sparks straight at White.',
              "Oi, White! You pushed the desert generator past redline and left me to eat the feedback surge!",
              {
                gesture: 'crimson_flare',
                popup: 'sparks',
                fx: 'violet_sparks',
                cameraShake: 4.5,
                cameraPanOffsetX: -32,
                actorStates: {
                  red: {
                    enter: 'side_dash',
                    offsetX: -88,
                    pose: 'point_accuse',
                    callout: { text: 'SKID!', color: '#F97316', offsetY: -124, scale: 0.9 },
                  },
                  white: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'intense',
              'White smirks coldly as a violent feedback jolt rocks Red and sends Brown flying!',
              "Shut up and — ARGH! My stolen power won't release! Someone ground this before I level the dune!",
              {
                gesture: 'crimson_flare',
                popup: 'alert',
                fx: 'shockwave',
                hitStopFrames: 5,
                cameraShake: 9,
                cameraZoom: 1.29,
                impactCallout: {
                  text: 'ZAP!',
                  color: '#C084FC',
                  accentColor: '#FDE047',
                  scale: 1.15,
                },
                actorStates: {
                  red: { pose: 'rage_shake', hop: true },
                  brown: {
                    pose: 'shock_jolt',
                    reaction: 'double_take',
                    knockbackX: 72,
                    launchVy: -7.4,
                    slam: true,
                  },
                },
              }
            ),
            beat(
              'brown',
              'nervous',
              'nervous',
              'White slips east without helping while Brown waves frantically toward Green on the dunes.',
              "Green! Take lead! White just ditched Red to burn out — knock that surge loose before he flattens the desert!",
              {
                gesture: 'nervous_bounce',
                cameraPanOffsetX: 40,
                actorStates: {
                  white: { exit: 'dash_right' },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm11_step2_desert_burnout',
        areaId: 'sandy_desert',
        x: 3010,
        y: 0,
        range: 135,
        switchLeadToFighterId: 'green',
        markerLabel: 'Vent Red’s Overcharge',
        promptText: 'Ground Red at the Frontier',
        objectiveText:
          'Switch to Green (Handoff!) and help Red safely vent his overcharge into the dunes.',
        accentColor: '#16A34A',
        scene: {
          id: 'm11_step2_scene',
          episodeLabel: 'ACT II · MISSION 11/30',
          sceneTitle: 'Surge Discharged',
          cameraZoom: 1.24,
          actors: [
            { id: 'green', offsetX: -120, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'red', offsetX: 35, facing: -1, mood: 'intense', gesture: 'crimson_flare' },
          ],
          beats: [
            beat(
              'turquoise',
              'nervous',
              'focused',
              'Turquoise’s intercom crackles over the howling desert wind.',
              "Green! White's surge locked Red's stolen charge in place — ground it out before he levels the dune!",
              {
                delivery: 'intercom',
                isIntercom: true,
                gesture: 'intercom_wave',
                fx: 'violet_sparks',
                actorStates: {
                  red: { pose: 'rage_shake', hop: true },
                  green: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'focused',
              'Green rolls up his sleeves as crimson sparks whip off Red’s palms.',
              "Why is cleaning up White's mess always my Tuesday?! Hold still, Red — how am I venting this surge?",
              {
                gesture: 'hands_on_hips',
                popup: 'question',
                choices: [
                  {
                    id: 'm11_ground_sandbank',
                    label: 'Tackle Red into the dry sandbank to ground the surge',
                    sublabel: 'Fast knockdown · Dumps the static into the sand',
                    tone: 'bold',
                    choiceOutcomeTag: 'Sandbank Ground',
                    responseBeat: beat(
                      'green',
                      'excited',
                      'intense',
                      'Green shoulders Red cleanly into the tall dune — a burst of violet sparks vanishes into the sand!',
                      "Brace yourself, buddy — WHAM! Straight into the sandbank, and the surge is gone!",
                      {
                        fx: 'shockwave',
                        cameraShake: 6.5,
                        hitStopFrames: 4,
                        impactCallout: { text: 'WHAM!', color: '#16A34A', accentColor: '#FACC15', scale: 1.08 },
                        actorStates: {
                          green: { offsetX: -40, moveStyle: 'dash', pose: 'clash_lunge' },
                          red: { knockbackX: 54, launchVy: -4.6, pose: 'recoil', mood: 'annoyed' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm11_aim_open_sky',
                    label: 'Brace Red’s arms and fire the excess charge skyward',
                    sublabel: 'Controlled release · Blasts straight into open air',
                    tone: 'calm',
                    choiceOutcomeTag: 'Skyward Vent',
                    responseBeat: beat(
                      'green',
                      'excited',
                      'focused',
                      'Green locks hands with Red and heaves his palms skyward — a crimson flare erupts harmlessly overhead!',
                      "Don't fight it — aim UP! Three, two, ONE — let it rip into the sky!",
                      {
                        fx: 'crimson_flare',
                        cameraShake: 5.5,
                        hitStopFrames: 4,
                        impactCallout: { text: 'WHOOSH!', color: '#EF4444', accentColor: '#FACC15', scale: 1.08 },
                        actorStates: {
                          green: { offsetX: -30, moveStyle: 'run', pose: 'point_accuse' },
                          red: { hop: true, pose: 'shock_jolt', mood: 'neutral' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
            beat(
              'red',
              'neutral',
              'annoyed',
              'The last sparks fizzle harmlessly into the sand as Red shakes his hands out.',
              "Ugh... finally cleared it. Tell anyone I said cheers, Green, and I'll deny it under oath. White's paying for this.",
              { popup: 'sparks', actorStates: { red: { pose: 'shrug' }, green: { pose: 'cross_arms', mood: 'neutral' } } }
            ),
            beat(
              'turquoise',
              'nervous',
              'intense',
              'A bright violet beam shoots up far west over Town Hall and Civic Square.',
              "Bad news! White and Grey just bolted a booster onto Town Hall — get back to Civic Square, fast!",
              {
                delivery: 'intercom',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                fx: 'violet_sparks',
                cameraShake: 5,
                actorStates: { green: { pose: 'point_accuse', facing: -1 } },
              }
            ),
          ],
        },
      },
    ],
  },
  // ── MISSION 12: PRISM FRACTURE (ACT II CLIMAX) ─────────────────────────────
  {
    id: 'm12_prism_fracture',
    missionNumber: 12,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 2,
    title: 'Prism Fracture',
    subtitle: 'Act II climax: White & Grey bolt a Town Hall booster over Civic Square.',
    leadFighterId: 'white',
    startAreaId: 'town_centre',
    startSpawn: { x: 3560, y: 0, facing: -1 },
    openingScene: {
      id: 'm12_opening_scene',
      episodeLabel: 'ACT II FINALE · MISSION 12/30',
      sceneTitle: 'Overdrive Over Town Hall',
      cameraZoom: 1.22,
      actors: [
        { id: 'white', offsetX: -125, facing: 1, mood: 'smug', gesture: 'composed_back' },
        { id: 'grey', offsetX: -10, facing: 1, mood: 'focused', gesture: 'none' },
        { id: 'teal', offsetX: 135, facing: -1, mood: 'intense', gesture: 'hands_on_hips' },
      ],
      beats: [
        beat(
          'grey',
          'neutral',
          'focused',
          'Standing clear of the active relay strip, Grey checks his timing slate calmly beside White.',
          "Desert feed is steady into the Civic Square central hub, and the Forest backup relay is synced. Booster's armed.",
          {
            gesture: 'none',
            fx: 'static_flicker',
          }
        ),
        beat(
          'white',
          'smug',
          'smug',
          'White admires the spinning booster mounted above Town Hall’s steps.',
          "Excellent timing, Grey. One surge through Town Hall's booster, and the static hits the whole square.",
          {
            gesture: 'composed_back',
            popup: 'sparks',
            fx: 'violet_sparks',
            actorStates: {
              white: { offsetX: -95, moveStyle: 'walk', pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'teal',
          'angry',
          'intense',
          'Judge Teal storms onto the steps waving his gavel furiously.',
          "Shut up! Who bolted an unlicensed glowing booster onto my court?! £300 fine and three minutes in prison!",
          {
            gesture: 'hands_on_hips',
            popup: 'alert',
            cameraShake: 5.5,
            actorStates: {
              teal: { offsetX: 85, moveStyle: 'run', pose: 'rage_shake', hop: true },
              white: { pose: 'shrug', reaction: 'head_turn' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'focused',
          'White steps smoothly past the magistrate while Grey stays outside active relay range.',
          "Hold the perimeter, Grey. Save the gavel, Judge — step inside and watch the booster fire.",
          {
            gesture: 'composed_back',
            fx: 'static_flicker',
            actorStates: {
              white: { offsetX: -45, moveStyle: 'walk', pose: 'laugh_cackle' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm12_step1_prism_array',
        areaId: 'town_hall',
        x: 1235,
        y: 0,
        range: 135,
        markerLabel: 'Town Hall Overdrive Conduit',
        promptText: 'Activate the Overdrive Conduit',
        objectiveText:
          'Step inside Town Hall as White and lock in the local overdrive relay link before Green arrives.',
        accentColor: '#9333EA',
        scene: {
          id: 'm12_step1_scene',
          episodeLabel: 'ACT II FINALE · MISSION 12/30',
          sceneTitle: 'Order in the Fracture',
          cameraZoom: 1.24,
          actors: [
            { id: 'white', offsetX: -120, facing: 1, mood: 'smug', gesture: 'composed_back' },
            { id: 'teal', offsetX: 25, facing: -1, mood: 'intense', gesture: 'hands_on_hips' },
            {
              id: 'green',
              offsetX: 155,
              facing: -1,
              mood: 'intense',
              gesture: 'hands_on_hips',
              startsOffstage: true,
            },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'intense',
              'White slams the final relay dial into Town Hall’s overdrive conduit; violet light fractures the hall!',
              "Local overdrive link online! Every recorded signature in Civic Square answers to me — watch it fracture!",
              {
                gesture: 'composed_back',
                popup: 'sparks',
                fx: 'shockwave',
                hitStopFrames: 4,
                cameraShake: 8,
                cameraPanOffsetX: -28,
                impactCallout: { text: 'CRACK!', color: '#A855F7', accentColor: '#FDE047', scale: 1.14 },
              }
            ),
            beat(
              'teal',
              'angry',
              'intense',
              'Judge Teal slams his gavel down, rattling the witness stand.',
              "THAT'S IT! Straight to Crown Court! Take that disco show outside before it melts my courtroom plushies!",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                cameraShake: 5.5,
                impactCallout: { text: 'WHAM!', color: '#FACC15', offsetY: -135, scale: 0.95 },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green bursts through the doors and locks eyes straight onto White.',
              "Enough, White! You've wrecked the house, school, arcade, and desert — step into Civic Square right now!",
              {
                gesture: 'hands_on_hips',
                fx: 'static_flicker',
                cameraPanOffsetX: 44,
                actorStates: {
                  green: {
                    enter: 'side_dash',
                    offsetX: 95,
                    moveStyle: 'dash',
                    pose: 'point_accuse',
                    callout: { text: 'WHOOSH!', color: '#22C55E', offsetY: -128, scale: 0.9 },
                  },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm12_step2_civic_climax',
        areaId: 'town_centre',
        x: 2660,
        y: 0,
        range: 145,
        switchLeadToFighterId: 'green',
        markerLabel: 'Civic Square Climax',
        promptText: 'Face White in Prism Fracture',
        objectiveText:
          'Switch to Green (Handoff!) and confront White in Civic Square (Town Centre) for the Act II climax!',
        accentColor: '#A855F7',
        optionalObjectives: [
          {
            id: 'm12_opt_check_central_hub',
            label: 'Inspect the armoured Civic Square central hub housing',
            areaId: 'town_centre',
            x: 3180,
            y: 0,
            range: 120,
            promptText: 'Inspect Central Hub Casing',
            markerLabel: 'Optional · Central Hub',
            accentColor: '#38BDF8',
            setsMissionFlags: { m12_inspected_hub: 'yes' },
            completionToast: 'Central hub inspected: heavy reinforced casing with internal reserve battery — distinct from rooftop rig.',
            scene: {
              id: 'm12_opt_hub_scene',
              episodeLabel: 'ACT II · OPTIONAL CLUE',
              sceneTitle: 'Armoured Central Hub',
              cameraZoom: 1.24,
              actors: [
                { id: 'green', offsetX: -75, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
                { id: 'blue', offsetX: 75, facing: -1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue taps the bolted steel vault beneath Civic Square’s fountain steps.',
                  "This armoured hub is built like a bunker with its own reserve battery — we can only smash the overdrive rig!",
                  { gesture: 'rulebook_point', popup: 'alert' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm12_step2_scene',
          episodeLabel: 'ACT II FINALE · MISSION 12/30',
          sceneTitle: 'Prism Fracture Overdrive',
          cameraZoom: 1.25,
          actors: [
            { id: 'green', offsetX: -135, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'black', offsetX: -40, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'blue', offsetX: 45, facing: -1, mood: 'intense', gesture: 'none' },
            {
              id: 'white',
              offsetX: 155,
              facing: -1,
              mood: 'smug',
              gesture: 'composed_back',
              initialEntranceMode: 'drop_in',
            },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'intense',
              'The local overdrive installation flares into a blazing ring above Civic Square!',
              "Look up, Green. You act like being the oldest puts you in charge — let's test you against Prism Fracture!",
              {
                gesture: 'composed_back',
                popup: 'sparks',
                fx: 'shockwave',
                hitStopFrames: 6,
                cameraShake: 10,
                cameraZoom: 1.3,
                cameraPanOffsetX: 30,
                impactCallout: {
                  text: 'BOOM!',
                  color: '#A855F7',
                  accentColor: '#FDE047',
                  scale: 1.2,
                },
                actorStates: {
                  white: { offsetX: 110, moveStyle: 'dash', pose: 'clash_lunge' },
                  blue: {
                    pose: 'shock_jolt',
                    reaction: 'double_take',
                    knockbackX: -54,
                    launchVy: -7.2,
                    slam: true,
                  },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black twirls his orb while Blue braces beside the fountain.',
              "Careful, Green — that overdrive link kicks him into a nasty second gear once you knock him to half.",
              { gesture: 'orb_twirl' }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green surges forward, flames blazing through the violet static.',
              "It DOES when nobody else pays the electric bill — and I'm ripping that overdrive rig straight off the line!",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                fx: 'static_flicker',
                cameraShake: 5.5,
                lineByFlag: {
                  key: 'm12_inspected_hub',
                  variants: {
                    yes: "Even if the central hub's armoured, I'm smashing your local overdrive rig right now!",
                  },
                },
                actorStates: {
                  green: { offsetX: -70, moveStyle: 'dash', pose: 'clash_lunge' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'white',
          arenaTheme: 'town_centre',
          isBoss: true,
          bossPhase2Enabled: true,
          bossTitle: 'PRISM FRACTURE OVERDRIVE',
          bossHpMult: 1.32,
          bossDamageMult: 1.12,
          matchModifier: 'hyper_flow',
        },
        postSparScene: {
          id: 'm12_post_spar_scene',
          episodeLabel: 'ACT II FINALE · MISSION 12/30',
          sceneTitle: 'Overdrive Severed — Hub Intact',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -165, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -75, facing: 1, mood: 'focused', gesture: 'none' },
            { id: 'black', offsetX: 5, facing: -1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'white', offsetX: 105, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
            { id: 'grey', offsetX: 195, facing: -1, mood: 'focused', gesture: 'none' },
          ],
          beats: [
            beat(
              'grey',
              'neutral',
              'focused',
              'Green’s fire shatters the Town Hall booster; Grey checks his meter from the far edge.',
              "Town Hall booster destroyed and active link severed — but the Civic Square central hub is untouched.",
              {
                gesture: 'none',
                popup: 'alert',
                fx: 'violet_sparks',
                cameraShake: 4,
                hitStopFrames: 3,
                actorStates: {
                  green: { offsetX: -130, moveStyle: 'dash', pose: 'battle_stance' },
                  blue: { reaction: 'lean_in' },
                  white: { pose: 'recoil' },
                  grey: { pose: 'cross_arms', offsetX: 180, moveStyle: 'walk' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'smug',
              'White dusts his sleeve, nodding to Grey as the central hub hums low beneath the square.',
              "Hear that, Green? You broke a single booster. The central hub, desert feed, and Prism Core still stand.",
              {
                gesture: 'composed_back',
                popup: 'sparks',
                cameraPanOffsetX: 22,
                actorStates: {
                  white: { offsetX: 135, moveStyle: 'slide', pose: 'cross_arms' },
                  grey: { reaction: 'lean_in' },
                  green: { pose: 'rage_shake' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black steps forward as White and Grey withdraw east toward the dunes.',
              "Grey's running more of this grid than we thought. Better call a real house meeting before they shut us down.",
              {
                gesture: 'orb_twirl',
                actorStates: {
                  white: { exit: 'dash_right' },
                  grey: { exit: 'dash_right' },
                  black: { offsetX: -15, moveStyle: 'walk', pose: 'point_accuse', facing: 1 },
                  blue: { facing: 1, reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'focused',
              'Green steps centre-stage, fists clenched against the hum under Civic Square.',
              "Next time we don't stop at a booster — we shut the Prism Core down for good. Back to Oak Lane!",
              {
                gesture: 'hands_on_hips',
                cameraPanOffsetX: -14,
                impactCallout: { text: 'ACT II CLEAR!', color: '#16A34A', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  green: { offsetX: -95, moveStyle: 'walk', pose: 'battle_stance', hop: true },
                  blue: { pose: 'point_accuse' },
                  black: { pose: 'cross_arms', facing: -1 },
                },
              }
            ),
          ],
        },
      },
    ],
  },
];
