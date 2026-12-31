import { StoryMissionDefinition, StoryMissionRegistryEntry } from '../../types';
import { beat, TOTAL_CAMPAIGN_MISSIONS } from '../beat';

/**
 * Act IV — Dead Air (Missions 19–24)
 * Stage 4.2 implemented the first half (M19–M21); Stage 4.3 completes Act IV:
 *   - M19 — Quiet Hours (Blue)
 *   - M20 — Badge & Interference (Green)
 *   - M21 — Blind Spot (Orange)
 *   - M22 — Double Exposure (Black)
 *   - M23 — Moss & Static (Blue)
 *   - M24 — Hollow Signal (White · Act IV Climax)
 * Act V (Missions 25–30) remains locked and unimplemented.
 */
export const ACT_4_MISSIONS: StoryMissionDefinition[] = [
  // ── MISSION 19 — "QUIET HOURS" (BLUE) ──────────────────────────────────────
  {
    id: 'm19_quiet_hours',
    missionNumber: 19,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Quiet Hours',
    subtitle: 'Hospital Grounds → Hospital Reception → Civic Boulevard',
    leadFighterId: 'blue',
    startAreaId: 'downtown_hospital_grounds',
    startSpawn: { x: 420, y: 0, facing: 1 },
    openingScene: {
      id: 'm19_opening',
      episodeLabel: 'ACT IV · MISSION 19/30',
      sceneTitle: 'Quiet Hours',
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -90, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
      ],
      beats: [
        beat(
          'blue',
          'nervous',
          'focused',
          'Blue aims Turquoise’s handheld scanner at the courtyard hedge as its needle drops flat.',
          "Since Green broke the Prism Core, town's been calm—until this grey hum started.",
          {
            gesture: 'rulebook_point',
            fx: 'static_flicker',
            cameraPanOffsetX: -18,
            actorStates: {
              blue: { pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise taps her clipboard over the radio as a flat grey line crosses Blue’s meter.',
          "It's not White's old surge, Blue. This signal is draining powers down to dead air.",
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            actorStates: {
              blue: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue lifts a pebble with telekinesis; it shudders in grey static and clatters to the path.',
          "My telekinesis just dropped my clipboard on my foot! Heading into Hospital Reception to trace this hum.",
          {
            fx: 'static_flicker',
            cameraShake: 3,
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "My telekinesis just clipped—good thing the house is united. Checking Hospital Reception now.",
                house_strained: "My telekinesis just clipped—I'll log proof inside Hospital Reception before anyone argues.",
              },
            },
            actorStates: {
              blue: { pose: 'shock_jolt', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm19_s1_hospital_reception_scan',
        objectiveText: 'Measure the quiet-band power drop inside Hospital Reception',
        areaId: 'downtown_hospital_reception',
        x: 885,
        y: 0,
        range: 105,
        promptText: 'Scan Suppression Pulse',
        markerLabel: 'Dead-Air Reading',
        accentColor: '#475569',
        optionalObjectives: [
          {
            id: 'm19_opt_hospital_telemetry',
            label: 'Check the Hospital courtyard junction box',
            areaId: 'downtown_hospital_grounds',
            x: 1180,
            y: 0,
            range: 100,
            promptText: 'Inspect Courtyard Box',
            markerLabel: 'Courtyard Junction',
            accentColor: '#38BDF8',
            completionToast: 'Logged a timed 90-second dead-air dip on the courtyard feed.',
            setsMissionFlags: { m19_checked_courtyard_box: true },
            scene: {
              id: 'm19_opt_courtyard_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: 'Timed Suppression Dip',
              cameraZoom: 1.2,
              actors: [
                { id: 'blue', offsetX: -40, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue kneels beside the humming courtyard service box, noting neat pencil timestamps.',
                  'Ninety seconds on, ninety off. Whoever is testing Stage Three is far more methodical than White.',
                  { gesture: 'rulebook_point', fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm19_step1_reception_scan',
          episodeLabel: 'ACT IV · MISSION 19/30',
          sceneTitle: 'Dead Air in Reception',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -75, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
          ],
          beats: [
            beat(
              'blue',
              'nervous',
              'focused',
              'Blue steadies himself as a silent grey pulse dims the lobby lamp and stalls his telekinetic grip.',
              'Whoa—zero sparks, zero warning, and my telekinesis dropped straight to choppy static!',
              {
                fx: 'static_flicker',
                popup: 'sparks',
                cameraShake: 4,
                actorStates: {
                  blue: { pose: 'recoil', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'turquoise',
              'angry',
              'intense',
              'Turquoise’s voice snaps sharp through the handheld scanner as stored power profiles match.',
              "Blue, that signal uses the exact power list from White's Prism Core—someone copied it!",
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                hitStopFrames: 4,
                impactCallout: { text: 'MATCH!', color: '#475569', accentColor: '#38BDF8', scale: 1.02 },
                actorStates: {
                  blue: { pose: 'shock_jolt', hop: true },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue breathes out, steadies his Guidelines notebook, and tracks the outgoing signal west.',
              'Copied before Green broke the Core... It is bouncing onto Civic Boulevard. How should I track it?',
              {
                gesture: 'rulebook_point',
                popup: 'question',
                choices: [
                  {
                    id: 'm19_trace_calm',
                    label: 'Log the pulse timing with Turquoise first',
                    sublabel: 'Calm trace · Sends clean readings to Green & Silver',
                    tone: 'calm',
                    choiceOutcomeTag: 'Harmonic Log',
                    setsStoryFlags: { m19_suppression_lead: 'harmonic_log' },
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'focused',
                      'Blue calibrates his handheld meter cleanly before jogging toward the courtyard doors.',
                      'Got the 90-second pulse logged. Keeping a cool head—heading out to Civic Boulevard now.',
                      {
                        gesture: 'rulebook_point',
                        actorStates: {
                          blue: { pose: 'point_accuse', offsetX: -20, moveStyle: 'walk' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm19_trace_direct',
                    label: 'Follow the power drop straight onto Civic Boulevard',
                    sublabel: 'Fast intercept · Races to catch the relay live',
                    tone: 'bold',
                    choiceOutcomeTag: 'Direct Sweep',
                    setsStoryFlags: { m19_suppression_lead: 'direct_sweep' },
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'intense',
                      'Blue tucks the scanner into his pocket and bolts straight for the courtyard gate.',
                      "If someone's still at the Civic junction, I'll catch them before the next cycle drops!",
                      {
                        fx: 'static_flicker',
                        actorStates: {
                          blue: { pose: 'battle_stance', offsetX: 15, moveStyle: 'dash' },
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
        id: 'm19_s2_civic_dead_air_clash',
        objectiveText: 'Trace the suppression bleed to the East Promenade relay on Civic Boulevard',
        areaId: 'downtown_civic_boulevard',
        x: 3340,
        y: 0,
        range: 115,
        promptText: 'Inspect Boulevard Relay',
        markerLabel: 'Civic Relay Bleed',
        accentColor: '#475569',
        scene: {
          id: 'm19_step2_civic_ambush',
          episodeLabel: 'ACT IV · MISSION 19/30',
          sceneTitle: 'Static on the Promenade',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -120, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            {
              id: 'red',
              offsetX: 115,
              facing: -1,
              mood: 'annoyed',
              gesture: 'crimson_flare',
              initialEntranceMode: 'side_dash',
            },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'annoyed',
              'Red kicks a humming civic junction box as his stolen crimson spark fizzles out in grey static.',
              'Oi! Useless buzzing tin can! Why are you draining sparks instead of spitting them out?!',
              {
                fx: 'static_flicker',
                popup: 'anger',
                cameraShake: 5,
                actorStates: {
                  red: { pose: 'rage_shake', hop: true },
                  blue: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'blue',
              'nervous',
              'focused',
              'Blue steps into the open promenade, raising his scanner between himself and Red.',
              "Red?! Wait—if your spark fizzled too, then you aren't the one running this suppression test!",
              {
                gesture: 'rulebook_point',
                cameraPanOffsetX: -20,
                actorStates: {
                  blue: { pose: 'point_accuse', offsetX: -75, moveStyle: 'walk' },
                  red: { facing: -1, reaction: 'head_turn' },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'annoyed',
              'Red scowls at the civic junction box as his stolen spark fizzles again, then backs east.',
              "Way too polite and boring for me! Keep your grey mystery—I'm going to grab chips!",
              {
                cameraPanOffsetX: 30,
                actorStates: {
                  red: {
                    exit: 'dash_right',
                    callout: { text: 'WHOOSH!', color: '#EF4444', offsetY: -130, scale: 0.94 },
                  },
                  blue: { pose: 'idle' },
                },
              }
            ),
            beat(
              'blue',
              'nervous',
              'focused',
              'Blue checks his scanner as another Downtown block flashes grey across the precinct map.',
              'Neat, quiet, and using the T.E.A. access codes... Green needs to meet Silver at the Police Station.',
              {
                gesture: 'rulebook_point',
                fx: 'static_flicker',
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

  // ── MISSION 20 — "BADGE & INTERFERENCE" (GREEN) ────────────────────────────
  {
    id: 'm20_badge_and_interference',
    missionNumber: 20,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Badge & Interference',
    subtitle: 'Police Station → Civic Boulevard → Shopping Centre',
    leadFighterId: 'green',
    startAreaId: 'downtown_police_station',
    startSpawn: { x: 340, y: 0, facing: 1 },
    openingScene: {
      id: 'm20_opening',
      episodeLabel: 'ACT IV · MISSION 20/30',
      sceneTitle: 'Badge & Interference',
      cameraZoom: 1.2,
      actors: [
        { id: 'green', offsetX: -95, facing: 1, mood: 'annoyed', gesture: 'hands_on_hips' },
        { id: 'silver', offsetX: 95, facing: -1, mood: 'happy', gesture: 'none' },
      ],
      beats: [
        beat(
          'silver',
          'excited',
          'happy',
          'Silver beams beside the precinct desk, waving a fresh clipboard of outage slips.',
          'GREEN! Former partner! Grab a doughnut—three Downtown blocks just lost powers on the dot!',
          {
            popup: 'alert',
            actorStates: {
              silver: { hop: true, pose: 'point_accuse' },
              green: { pose: 'facepalm' },
            },
          }
        ),
        beat(
          'green',
          'angry',
          'annoyed',
          'Green sighs, glaring at the archived one-day uniform tray beside the reception counter.',
          'I covered ONE afternoon shift for Black’s £300 Wotsits bail, Silver. Stop calling me partner.',
          {
            gesture: 'hands_on_hips',
            lineByFlag: {
              key: 'm19_suppression_lead',
              variants: {
                harmonic_log: "Blue sent his timing notes over—show me where these 90-second power drops hit first.",
                direct_sweep: "Blue traced the drop onto Civic Boulevard already—show me which blocks went dead.",
              },
            },
            actorStates: {
              green: { pose: 'cross_arms' },
              silver: { pose: 'idle' },
            },
          }
        ),
        beat(
          'silver',
          'neutral',
          'focused',
          'Silver taps three pins linking Civic Square to Downtown Rooftops and the Shopping Centre.',
          'Every blackout starts at Civic Square’s central hub and runs straight through Downtown Rooftops.',
          {
            cameraPanOffsetX: 22,
            actorStates: {
              silver: { pose: 'point_accuse' },
              green: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'green',
          'angry',
          'intense',
          'Green cracks his knuckles, eyeing the precinct doors out onto Civic Boulevard.',
          "Then Civic Square's power line is still live! Come on, Silver—let's check Bronze's van first.",
          {
            gesture: 'hands_on_hips',
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "House is on alert already. Come on, Silver—let's check Bronze's terrace van first.",
                house_strained: "One crisis after another... Come on, Silver—let's check Bronze's terrace van.",
              },
            },
            actorStates: {
              green: { pose: 'battle_stance' },
              silver: { hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm20_s1_civic_witness_sweep',
        objectiveText: 'Check the dead-air interference report with Silver and Bronze on Civic Boulevard',
        areaId: 'downtown_civic_boulevard',
        x: 2630,
        y: -60,
        range: 110,
        promptText: 'Check Terrace Interference',
        markerLabel: 'Terrace Interference',
        accentColor: '#22C55E',
        companions: ['silver'],
        optionalObjectives: [
          {
            id: 'm20_opt_west_boulevard_relay',
            label: 'Inspect the West Boulevard relay cabinet',
            areaId: 'downtown_civic_boulevard',
            x: 660,
            y: 0,
            range: 105,
            promptText: 'Check Relay Cabinet',
            markerLabel: 'Relay Cabinet',
            accentColor: '#38BDF8',
            completionToast: 'Confirmed Downtown street relays draw straight from the Rooftops junction.',
            setsMissionFlags: { m20_checked_west_cabinet: true },
            scene: {
              id: 'm20_opt_cabinet_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: 'Distribution Feed Trace',
              cameraZoom: 1.2,
              actors: [
                { id: 'green', offsetX: -50, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
                { id: 'silver', offsetX: 60, facing: -1, mood: 'focused', gesture: 'none' },
              ],
              beats: [
                beat(
                  'silver',
                  'neutral',
                  'focused',
                  'Silver shines his precinct torch inside the street cabinet’s blinking distribution fuse.',
                  'Label says Civic Square Distribution Out—routed straight through Downtown Rooftops!',
                  { fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm20_step1_boulevard_check',
          episodeLabel: 'ACT IV · MISSION 20/30',
          sceneTitle: 'Dead Signal on the Terrace',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -145, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'silver', offsetX: -55, facing: 1, mood: 'focused', gesture: 'none' },
            { id: 'bronze', offsetX: 65, facing: -1, mood: 'nervous', gesture: 'none' },
            { id: 'maroon', offsetX: 160, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'bronze',
              'nervous',
              'neutral',
              'Bronze thumps the side of his broadcast van as the camera tally flickers dull grey.',
              "Lost the whole lens feed again, Green! Even my £2 Wotsits sponsor tape turned to grey static!",
              {
                fx: 'static_flicker',
                popup: 'sparks',
                actorStates: {
                  bronze: { pose: 'shock_jolt' },
                  maroon: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'maroon',
              'angry',
              'annoyed',
              'Maroon jerks a thumb west toward the Shopping Centre glass atrium.',
              'Every ninety seconds the Shopping Centre skylight buzzes and everyone nearby feels drained. Move.',
              {
                cameraPanOffsetX: 26,
                actorStates: {
                  maroon: { pose: 'point_accuse' },
                  silver: { reaction: 'head_turn' },
                },
              }
            ),
            beat(
              'silver',
              'excited',
              'focused',
              'Silver snaps his notebook shut and grins up at Green.',
              'The Rooftops junction runs straight over the Shopping Centre skylight! How are we going in, partner?',
              {
                popup: 'question',
                choices: [
                  {
                    id: 'm20_choice_by_badge',
                    label: "Run Silver's precinct cordon cleanly",
                    sublabel: 'Calm sweep · Standard concourse clash',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Precinct Cordon',
                    setsStoryFlags: { m20_precinct_style: 'by_the_badge' },
                    responseBeat: beat(
                      'green',
                      'neutral',
                      'focused',
                      'Green nods briskly, keeping his voice level as he heads west toward the mall.',
                      "By the book, Silver. Keep shoppers clear while I check the Shopping Centre atrium.",
                      {
                        gesture: 'hands_on_hips',
                        actorStates: {
                          green: { pose: 'point_accuse' },
                          silver: { hop: true },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm20_choice_charge_in',
                    label: 'Storm straight into the Shopping Centre concourse',
                    sublabel: 'Direct push · Prop Frenzy concourse clash',
                    tone: 'bold',
                    sparModifierOverride: 'prop_frenzy',
                    choiceOutcomeTag: 'Concourse Rush',
                    setsStoryFlags: { m20_precinct_style: 'concourse_rush' },
                    responseBeat: beat(
                      'green',
                      'angry',
                      'intense',
                      'Green storms off the terrace steps with eldest-housemate impatience.',
                      "No waiting around for another pulse! I'm marching straight into the Shopping Centre!",
                      {
                        fx: 'shockwave',
                        cameraShake: 4,
                        actorStates: {
                          green: { pose: 'battle_stance', offsetX: -180, moveStyle: 'dash' },
                          silver: { reaction: 'double_take' },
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
        id: 'm20_s2_shopping_concourse_intercept',
        objectiveText: 'Investigate the rooftop suppression pulse inside the Shopping Centre atrium',
        areaId: 'downtown_shopping_centre',
        x: 1620,
        y: 0,
        range: 120,
        promptText: 'Inspect Atrium Pulse',
        markerLabel: 'Skylight Concourse',
        accentColor: '#22C55E',
        scene: {
          id: 'm20_step2_mall_interference',
          episodeLabel: 'ACT IV · MISSION 20/30',
          sceneTitle: 'Dead Weight Under Glass',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -115, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'black', offsetX: 110, facing: -1, mood: 'annoyed', gesture: 'orb_twirl' },
          ],
          beats: [
            beat(
              'black',
              'angry',
              'annoyed',
              'Black catches his Jail Orb as a silent grey wave rolls down from the glass roof, killing its glow.',
              'Brilliant. My orb just turned into a paperweight under this skylight—and here come loud boots.',
              {
                fx: 'static_flicker',
                popup: 'anger',
                cameraShake: 4,
                actorStates: {
                  black: { pose: 'shock_jolt' },
                  green: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green flexes his palms as his own power hum dips and recovers in a jagged stutter.',
              'Black?! Same dead-air wave hit Blue at the Hospital—powers are flickering right underneath the roof!',
              {
                gesture: 'hands_on_hips',
                cameraPanOffsetX: -18,
                actorStates: {
                  green: { pose: 'point_accuse', offsetX: -70, moveStyle: 'walk' },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'intense',
              'Black spins his recovering orb and steps into stance across the terrazzo floor.',
              'Good—let us test how much charge survives between pulses before either of us climbs up there.',
              {
                gesture: 'orb_twirl',
                cameraZoom: 1.28,
                hitStopFrames: 4,
                impactCallout: { text: 'TEST!', color: '#18181B', accentColor: '#38BDF8', scale: 1.06 },
                actorStates: {
                  black: { offsetX: 55, moveStyle: 'dash', pose: 'battle_stance' },
                  green: { pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'black',
          arenaTheme: 'shopping_centre',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm20_post_spar',
          episodeLabel: 'ACT IV · MISSION 20/30',
          sceneTitle: 'The Blank Reading',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -110, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'black', offsetX: 15, facing: 1, mood: 'neutral', gesture: 'orb_twirl' },
            {
              id: 'orange',
              offsetX: 145,
              facing: -1,
              mood: 'happy',
              gesture: 'nervous_bounce',
              initialEntranceMode: 'side_dash',
            },
          ],
          beats: [
            beat(
              'black',
              'neutral',
              'focused',
              'Black lowers his flickering orb as another silent pulse washes down through the glass skylight.',
              'Confirmed. Any Colourite with a recorded power signature gets throttled on that roof.',
              {
                fx: 'static_flicker',
                actorStates: {
                  black: { pose: 'shrug' },
                  green: { pose: 'facepalm' },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange skids up from the escalators pointing at Turquoise’s pocket scanner reading flat zero.',
              'YO! Turquoise’s scanner still reads BLANK on me—zero powers means dead air has nothing to drain!',
              {
                gesture: 'nervous_bounce',
                popup: 'alert',
                actorStates: {
                  orange: { hop: true, pose: 'point_accuse' },
                  green: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green grabs Orange’s shoulder sternly, pointing up at the skylight roof hatch.',
              "Listen closely, Orange: zero powers doesn't make you shockproof. Live wires don't read scanners!",
              {
                gesture: 'hands_on_hips',
                cameraPanOffsetX: 20,
                actorStates: {
                  green: { pose: 'point_accuse', offsetX: -55, moveStyle: 'walk' },
                  orange: { pose: 'idle' },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange grins, bounces on his trainers, and bolts toward the upper gallery roof hatch.',
              "Got it—don't touch the sparks, flip the three breakers in order! I'm on Downtown Rooftops!",
              {
                actorStates: {
                  orange: {
                    exit: 'dash_right',
                    callout: { text: 'GO!', color: '#F97316', accentColor: '#FACC15', offsetY: -130, scale: 1.0 },
                  },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 21 — "BLIND SPOT" (ORANGE) ─────────────────────────────────────
  {
    id: 'm21_blind_spot',
    missionNumber: 21,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Blind Spot',
    subtitle: 'Downtown Rooftops · Live Breaker Run',
    leadFighterId: 'orange',
    startAreaId: 'downtown_rooftops',
    startSpawn: { x: 460, y: 0, facing: 1 },
    openingScene: {
      id: 'm21_opening',
      episodeLabel: 'ACT IV · MISSION 21/30',
      sceneTitle: 'Blind Spot',
      cameraZoom: 1.2,
      actors: [
        { id: 'orange', offsetX: -85, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange climbs onto the breezy mall skylight roof, shaking out his hands as grey static washes past.',
          'Whoa—I can hear the dead-air buzz up here, and my legs still feel totally normal!',
          {
            gesture: 'nervous_bounce',
            fx: 'static_flicker',
            actorStates: {
              orange: { hop: true, pose: 'idle' },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise crackles over the radio as live conduits hum between the rooftop decks.',
          'Dead Air cannot scan you, Orange—no powers. Trip Breakers 1, 2, 3 in order and dodge the live arcs!',
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            cameraPanOffsetX: 28,
            actorStates: {
              orange: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange crouches into a sprinter start eyeing the amber-lit conduit ahead.',
          'Watch the amber glow, time the jump, hit 1-2-3 by hand! No powers needed—just footwork!',
          {
            cameraZoom: 1.24,
            actorStates: {
              orange: { pose: 'battle_stance', hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm21_s1_rooftop_breaker_sequence',
        objectiveText: 'Flip all three rooftop distribution breakers in order (1 → 2 → 3) while avoiding live electrical surges',
        areaId: 'downtown_rooftops',
        x: 3460,
        y: -64,
        range: 110,
        promptText: 'Cut Rooftop Junction',
        markerLabel: 'Rooftop Breakers',
        accentColor: '#F59E0B',
        switchSequence: {
          id: 'm21_rooftop_breakers',
          label: 'Rooftop Breakers',
          promptPrefix: 'Flip',
          resetOnWrongOrder: true,
          nodes: [
            {
              id: 'm21_sw_1',
              orderIndex: 1,
              label: 'Skylight Feed',
              x: 1410,
              y: -72,
              range: 95,
              accentColor: '#F59E0B',
            },
            {
              id: 'm21_sw_2',
              orderIndex: 2,
              label: 'Water Tower Shunt',
              x: 2480,
              y: -12,
              range: 95,
              accentColor: '#F59E0B',
            },
            {
              id: 'm21_sw_3',
              orderIndex: 3,
              label: 'Billboard Cut-Out',
              x: 3460,
              y: -64,
              range: 95,
              accentColor: '#F59E0B',
            },
          ],
          hazards: [
            {
              id: 'm21_hz_conduit_west',
              label: 'Skylight Live Conduit',
              x: 1790,
              y: -72,
              width: 84,
              height: 124,
              periodFrames: 180,
              telegraphFrames: 50,
              activeFrames: 42,
              phaseOffsetFrames: 0,
              recoilVx: 7.4,
              recoilVy: -5.4,
              stunFrames: 18,
              accentColor: '#FACC15',
            },
            {
              id: 'm21_hz_conduit_east',
              label: 'Penthouse Live Conduit',
              x: 2680,
              y: -12,
              width: 84,
              height: 124,
              periodFrames: 180,
              telegraphFrames: 50,
              activeFrames: 42,
              phaseOffsetFrames: 90,
              recoilVx: 7.4,
              recoilVy: -5.4,
              stunFrames: 18,
              accentColor: '#FACC15',
            },
          ],
        },
        optionalObjectives: [
          {
            id: 'm21_opt_inspect_scanner_tag',
            label: 'Check the rooftop scanner readout',
            areaId: 'downtown_rooftops',
            x: 780,
            y: 0,
            range: 95,
            promptText: 'Check Scanner Readout',
            markerLabel: 'Scanner Relay',
            accentColor: '#38BDF8',
            completionToast: 'Rooftop scanner logged [BLANK] for Orange — zero supernatural signature.',
            setsMissionFlags: { m21_checked_scanner_tag: true },
            scene: {
              id: 'm21_opt_scanner_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: 'Target Signature: Blank',
              cameraZoom: 1.2,
              actors: [
                { id: 'orange', offsetX: -45, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
              ],
              beats: [
                beat(
                  'orange',
                  'excited',
                  'happy',
                  'Orange squints at the rooftop sensor screen flashing [BLANK] while a spark pops beside his shoe.',
                  "Haha, '[BLANK]'! Still vaulting clear of those sparks though—zap definitely still means ow!",
                  { fx: 'static_flicker', actorStates: { orange: { hop: true } } }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm21_step1_breakers_cut',
          episodeLabel: 'ACT IV · MISSION 21/30',
          sceneTitle: 'Distribution Line Down',
          cameraZoom: 1.22,
          actors: [
            { id: 'orange', offsetX: -95, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            {
              id: 'grey',
              offsetX: 135,
              facing: -1,
              mood: 'annoyed',
              gesture: 'none',
              initialEntranceMode: 'drop_in',
            },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange yanks Breaker 3 down; all three rooftop conduits go dark across the Downtown skyline.',
              'BOOM! One, two, three—all three breakers down! Wait... who’s up on the billboard rail?!',
              {
                fx: 'shockwave',
                cameraShake: 5,
                hitStopFrames: 4,
                impactCallout: { text: 'CLANK!', color: '#F59E0B', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  orange: { hop: true, pose: 'point_accuse' },
                  grey: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'grey',
              'neutral',
              'annoyed',
              'Grey drops lightly onto the east terrace, glancing at his dead handheld monitor.',
              "You're the blind spot. Blank scanner reading—and you still timed every live conduit by hand.",
              {
                cameraPanOffsetX: 28,
                actorStates: {
                  grey: { pose: 'idle' },
                  orange: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'orange',
              'nervous',
              'intense',
              'Orange plants his trainers squarely on the terrace facing Grey.',
              "Wait—YOU'RE Grey from the desert! You're the one testing the dead-air signal on town?!",
              {
                popup: 'alert',
                actorStates: {
                  orange: { pose: 'point_accuse' },
                  grey: { pose: 'shrug' },
                },
              }
            ),
            beat(
              'grey',
              'smug',
              'annoyed',
              'Grey slips cleanly back behind the billboard frame as crimson boots thud onto the terrace.',
              "No news is great news, Orange. Keep Red busy—Civic Square's local output doesn't need this roof.",
              {
                fx: 'static_flicker',
                cameraPanOffsetX: 40,
                actorStates: {
                  grey: {
                    exit: 'dash_right',
                    callout: { text: 'SLIP!', color: '#94A3B8', offsetY: -130, scale: 0.92 },
                  },
                  orange: { reaction: 'head_turn' },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm21_s2_billboard_terrace_stand',
        objectiveText: 'Outsmart Red on the East Billboard Terrace after cutting the rooftop breakers',
        areaId: 'downtown_rooftops',
        x: 3560,
        y: -64,
        range: 120,
        promptText: 'Face Red on Terrace',
        markerLabel: 'Billboard Terrace',
        accentColor: '#EF4444',
        scene: {
          id: 'm21_step2_rooftop_stand',
          episodeLabel: 'ACT IV · MISSION 21/30',
          sceneTitle: 'No Powers, No Problem',
          cameraZoom: 1.24,
          actors: [
            { id: 'orange', offsetX: -105, facing: 1, mood: 'intense', gesture: 'none' },
            {
              id: 'red',
              offsetX: 115,
              facing: -1,
              mood: 'intense',
              gesture: 'crimson_flare',
              initialEntranceMode: 'drop_in',
            },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red drops onto the billboard terrace flaring crimson sparks across the gravel.',
              'You little menace! Grey promised me this whole roof and you pulled the plug—WITHOUT POWERS?!',
              {
                gesture: 'crimson_flare',
                fx: 'crimson_flare',
                cameraShake: 6,
                popup: 'anger',
                actorStates: {
                  red: { pose: 'rage_shake', slam: true },
                  orange: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'orange',
              'smug',
              'happy',
              'Orange grins despite Red’s glare, testing the gravel footing along the terrace edge.',
              'Nothing to steal from me, Red! No powers, just timing—how do I slip past him?',
              {
                popup: 'question',
                choices: [
                  {
                    id: 'm21_choice_steady_footwork',
                    label: "Keep steady footing and sidestep Red's lunge",
                    sublabel: 'Clean juke · Sends Red skidding past the rail',
                    tone: 'calm',
                    choiceOutcomeTag: 'Steady Footwork',
                    setsStoryFlags: { m21_rooftop_approach: 'steady_footwork' },
                    responseBeat: beat(
                      'orange',
                      'excited',
                      'focused',
                      'Orange pivots neatly on one heel as Red lunges straight past him into the gravel.',
                      'Just like dodging those live conduits—read the swing, step clean, leave him catching air!',
                      {
                        fx: 'shockwave',
                        impactCallout: { text: 'JUKE!', color: '#F97316', accentColor: '#FACC15', scale: 1.04 },
                        actorStates: {
                          orange: { pose: 'battle_stance', offsetX: -35, moveStyle: 'dash', hop: true },
                          red: { pose: 'recoil', offsetX: 145, moveStyle: 'dash' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm21_choice_taunt_red',
                    label: 'Bait Red into swinging wild across the terrace',
                    sublabel: 'Cheeky feint · Rattles Red off the roof',
                    tone: 'bold',
                    choiceOutcomeTag: 'Wild Bait',
                    setsStoryFlags: { m21_rooftop_approach: 'wild_bait' },
                    responseBeat: beat(
                      'orange',
                      'smug',
                      'happy',
                      'Orange waves cheekily while darting sideways as Red whiffs wildly at the billboard rail.',
                      "Bet you can't even tag the youngest housemate without a power to steal, Red!",
                      {
                        fx: 'shockwave',
                        cameraShake: 4,
                        hitStopFrames: 3,
                        impactCallout: { text: 'WHIFF!', color: '#F97316', accentColor: '#FACC15', scale: 1.04 },
                        actorStates: {
                          orange: { hop: true, pose: 'laugh_cackle', offsetX: -45, moveStyle: 'dash' },
                          red: { pose: 'rage_shake', offsetX: 140, moveStyle: 'dash' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
            beat(
              'red',
              'angry',
              'annoyed',
              'Red skids back to the east fire escape rail, scowling as he leaps off toward Market Lane.',
              "Tch—lucky footwork! Tell Black I'm not done with Oak Lane yet, kid!",
              {
                cameraPanOffsetX: 36,
                actorStates: {
                  red: {
                    exit: 'dash_right',
                    callout: { text: 'LEAP!', color: '#EF4444', offsetY: -130, scale: 0.94 },
                  },
                  orange: { pose: 'idle' },
                },
              }
            ),
            beat(
              'turquoise',
              'excited',
              'happy',
              'Turquoise’s radio bursts through crystal-clear now that the rooftop junction is cold.',
              'Brilliant work, Orange! Downtown street relays are clear—though Civic Square still hums locally.',
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                actorStates: {
                  orange: { hop: true },
                },
              }
            ),
            beat(
              'orange',
              'nervous',
              'focused',
              'Orange looks west toward Oak Lane as Grey’s quiet warning sinks in.',
              "Wait—Grey's behind Dead Air, AND Red's heading for Oak Lane?! Better warn Black right now!",
              {
                popup: 'alert',
                actorStates: {
                  orange: { pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 22 — "DOUBLE EXPOSURE" (BLACK) ─────────────────────────────────
  {
    id: 'm22_double_exposure',
    missionNumber: 22,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Double Exposure',
    subtitle: 'Market Lane → Oak Lane · Grey’s Cover-Up',
    leadFighterId: 'black',
    startAreaId: 'downtown_market_lane',
    startSpawn: { x: 420, y: 0, facing: 1 },
    openingScene: {
      id: 'm22_opening',
      episodeLabel: 'ACT IV · MISSION 22/30',
      sceneTitle: 'Double Exposure',
      cameraZoom: 1.2,
      actors: [
        { id: 'black', offsetX: -95, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
        {
          id: 'orange',
          offsetX: 95,
          facing: -1,
          mood: 'happy',
          gesture: 'nervous_bounce',
          initialEntranceMode: 'side_dash',
        },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange skids into the Market Lane yard waving his scratched trainers.',
          'Black! I killed all three roof breakers by hand—and GREY was running the grid! Red jumped into Market Lane too!',
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            lineByFlag: {
              key: 'm21_rooftop_approach',
              variants: {
                steady_footwork:
                  'Black! I shut the roof breakers down, out-stepped Red, and spotted GREY! Red just bolted into Market Lane!',
                wild_bait:
                  'Black! I shut the roof breakers down and baited Red off the roof—GREY runs the grid, and Red is down here!',
              },
            },
            actorStates: {
              orange: { hop: true, pose: 'point_accuse' },
              black: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'black',
          'neutral',
          'focused',
          'Black lifts his Jail Orb; a faint slate-grey ripple still ticks inside the glass.',
          "Good footwork, kid—no powers didn't make those conduits safe. Still, my orb is still humming faintly.",
          {
            gesture: 'orb_twirl',
            fx: 'static_flicker',
            actorStates: {
              black: { pose: 'cross_arms' },
              orange: { pose: 'idle' },
            },
          }
        ),
        beat(
          'black',
          'smug',
          'intense',
          'Black spins his orb sharply toward Bronze’s camera stalls along the Lantern Arcade.',
          'Head back to Green and Turquoise, Orange. I will see what Bronze caught on tape—and deal with Red.',
          {
            gesture: 'orb_twirl',
            cameraPanOffsetX: 24,
            actorStates: {
              orange: {
                exit: 'dash_left',
                callout: { text: 'ON IT!', color: '#F97316', offsetY: -130, scale: 0.94 },
              },
              black: { pose: 'battle_stance' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm22_s1_market_stall_coverup',
        objectiveText: "Question Bronze and Charcoal about Grey's double-dealing in Market Lane",
        areaId: 'downtown_market_lane',
        x: 2020,
        y: -48,
        range: 115,
        promptText: 'Check Camera Footage',
        markerLabel: 'Lantern Stall Tape',
        accentColor: '#18181B',
        optionalObjectives: [
          {
            id: 'm22_opt_bronze_raw_tape',
            label: "Inspect Bronze's dropped camera reel in West Service Yard",
            areaId: 'downtown_market_lane',
            x: 820,
            y: 0,
            range: 100,
            promptText: 'Inspect Dropped Reel',
            markerLabel: 'Raw Camera Reel',
            accentColor: '#38BDF8',
            completionToast: 'Spot-checked spliced frames showing Grey planting White’s old logo.',
            setsMissionFlags: { m22_inspected_raw_reel: true },
            scene: {
              id: 'm22_opt_reel_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: 'Spliced Broadcast Reel',
              cameraZoom: 1.2,
              actors: [
                { id: 'black', offsetX: -45, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
              ],
              beats: [
                beat(
                  'black',
                  'smug',
                  'focused',
                  'Black holds a clipped strip of digital tape up against the afternoon light.',
                  'Clever. Grey spliced old Prism Core clips into the news feed so town blames White instead of him.',
                  { gesture: 'orb_twirl', fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm22_step1_market_exposal',
          episodeLabel: 'ACT IV · MISSION 22/30',
          sceneTitle: 'Caught in Two Frames',
          cameraZoom: 1.22,
          actors: [
            { id: 'black', offsetX: -120, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'bronze', offsetX: 35, facing: -1, mood: 'nervous', gesture: 'none' },
            { id: 'charcoal', offsetX: 145, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'bronze',
              'nervous',
              'neutral',
              'Bronze clutches his cracked monitor beneath the glowing lanterns, glancing up at Black.',
              'Black! Good timing—Red nearly smashed my lens! Look what my backup camera caught behind Civic Square!',
              {
                popup: 'alert',
                actorStates: {
                  bronze: { hop: true, pose: 'point_accuse' },
                  charcoal: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'charcoal',
              'neutral',
              'annoyed',
              'Charcoal taps the frozen frame showing Grey carrying a sealed data case toward the trees.',
              "First frame: Grey lifts White's signature archive before Green broke the Core. Second: he runs fibre north.",
              {
                fx: 'static_flicker',
                cameraPanOffsetX: 20,
                actorStates: {
                  charcoal: { pose: 'point_accuse' },
                  black: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'intense',
              'Black narrows his eyes as his Jail Orb hums in sync with the northern fibre trace.',
              "So Grey's been playing White AND Red for fools—and Civic Square feeds a hidden north line too. My move?",
              {
                gesture: 'orb_twirl',
                popup: 'question',
                choices: [
                  {
                    id: 'm22_choice_protect_tape',
                    label: "Secure Bronze's clean footage for Blue and Turquoise",
                    sublabel: 'Keep the proof intact · Standard Oak Lane duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Footage Secured',
                    setsStoryFlags: { m22_exposure_move: 'secured_footage' },
                    responseBeat: beat(
                      'black',
                      'neutral',
                      'focused',
                      'Black pockets the clean drive calmly and nods once to Bronze.',
                      "Copy sent to Turquoise's lab. Now I'll head back to Oak Lane and show Red who really burned him.",
                      {
                        gesture: 'orb_twirl',
                        actorStates: {
                          black: { pose: 'point_accuse', offsetX: -65, moveStyle: 'walk' },
                          bronze: { pose: 'idle' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm22_choice_bait_red',
                    label: 'Take the freeze-frame straight to Oak Lane to rattle Red',
                    sublabel: 'Sharp provocation · Hyper Flow Oak Lane duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Red Rattled',
                    setsStoryFlags: { m22_exposure_move: 'rattled_red' },
                    responseBeat: beat(
                      'black',
                      'smug',
                      'intense',
                      'Black flashes a cool grin, tucking the printed freeze-frame into his sleeve.',
                      "Wait till Red sees Grey's quiet little double-cross on glossy paper. Oak Lane's about to get loud.",
                      {
                        fx: 'shockwave',
                        cameraShake: 3,
                        actorStates: {
                          black: { pose: 'battle_stance', offsetX: -40, moveStyle: 'dash' },
                          charcoal: { reaction: 'double_take' },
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
        id: 'm22_s2_oak_lane_ambush',
        objectiveText: 'Confront Red on Oak Lane before he tears up the neighbourhood over the footage',
        areaId: 'neighbourhood_street',
        x: 2240,
        y: 0,
        range: 120,
        promptText: 'Confront Red',
        markerLabel: 'Oak Lane Ambush',
        accentColor: '#EF4444',
        scene: {
          id: 'm22_step2_red_confrontation',
          episodeLabel: 'ACT IV · MISSION 22/30',
          sceneTitle: 'Played for a Distraction',
          cameraZoom: 1.24,
          actors: [
            { id: 'black', offsetX: -115, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            {
              id: 'red',
              offsetX: 110,
              facing: -1,
              mood: 'intense',
              gesture: 'crimson_flare',
              initialEntranceMode: 'side_dash',
            },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red skids across Oak Lane kicking up gravel, glaring straight at Black.',
              'Hand over that cameraman’s drive, Black! Grey said keep the roof quiet—nobody films my business!',
              {
                gesture: 'crimson_flare',
                fx: 'crimson_flare',
                cameraShake: 5,
                popup: 'anger',
                actorStates: {
                  red: { pose: 'rage_shake', hop: true },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black flicks Bronze’s freeze-frame through the air with his Jail Orb.',
              "Wake up, Red. Dead Air drains YOUR sparks too—Grey basically paid you in exposure.",
              {
                gesture: 'orb_twirl',
                cameraPanOffsetX: -16,
                actorStates: {
                  black: { pose: 'point_accuse', offsetX: -65, moveStyle: 'walk' },
                  red: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'intense',
              'Red’s fist sparks crimson as embarrassment turns straight into stubborn fury.',
              "Shut it! Nobody makes a mug out of me—not Grey, not White, and definitely not you, Black!",
              {
                gesture: 'crimson_flare',
                fx: 'crimson_flare',
                cameraZoom: 1.28,
                hitStopFrames: 4,
                impactCallout: { text: 'SNAP!', color: '#EF4444', accentColor: '#FACC15', scale: 1.08 },
                actorStates: {
                  red: { offsetX: 50, moveStyle: 'dash', pose: 'battle_stance' },
                  black: { pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'red',
          arenaTheme: 'neighbourhood_street',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm22_post_spar',
          episodeLabel: 'ACT IV · MISSION 22/30',
          sceneTitle: 'Static Under the Pines',
          cameraZoom: 1.2,
          actors: [
            { id: 'black', offsetX: -85, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'red', offsetX: 110, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'annoyed',
              'Red catches his breath, kicking a loose pebble before turning away from Oak Lane.',
              "Nobody pays ME in exposure! Grey's dead to me—burn his forest cables yourselves!",
              {
                cameraPanOffsetX: 30,
                actorStates: {
                  red: {
                    exit: 'dash_right',
                    callout: { text: 'DONE!', color: '#EF4444', offsetY: -130, scale: 0.94 },
                  },
                  black: { pose: 'idle' },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'focused',
              'Black watches his Jail Orb pull gently toward the Oak Lane woodland arch to the north.',
              'The Rooftops line is dead, yet my orb still pulls toward Whispering Trailhead. Blue needs to check the woods.',
              {
                gesture: 'orb_twirl',
                fx: 'static_flicker',
                actorStates: {
                  black: { pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 23 — "MOSS & STATIC" (BLUE) ────────────────────────────────────
  {
    id: 'm23_moss_and_static',
    missionNumber: 23,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Moss & Static',
    subtitle: 'Whispering Trailhead → Mossy Creek → Mossy Root Hollow',
    leadFighterId: 'blue',
    startAreaId: 'forest_edge_trail',
    startSpawn: { x: 260, y: 0, facing: 1 },
    openingScene: {
      id: 'm23_opening',
      episodeLabel: 'ACT IV · MISSION 23/30',
      sceneTitle: 'Moss & Static',
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -90, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
      ],
      beats: [
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue steps onto Whispering Trailhead holding Turquoise’s scanner toward the damp pine roots.',
          "Black was right—there's a steady dead-air pulse beneath the moss even with Downtown Rooftops dark.",
          {
            gesture: 'rulebook_point',
            fx: 'static_flicker',
            lineByFlag: {
              key: 'm22_exposure_move',
              variants: {
                secured_footage:
                  "Bronze's clean footage checked out—Civic Square really is feeding a second buried cable into the woods.",
                rattled_red:
                  "Red's out of Grey's corner now, and Black's orb led straight here—a hidden cable under the moss.",
              },
            },
            actorStates: {
              blue: { pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise traces a map over the radio showing Civic Square branching two separate ways.',
          'Civic Square’s central hub feeds Downtown Rooftops and a Forest backup relay separately—plus its local ring!',
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            actorStates: {
              blue: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'blue',
          'nervous',
          'focused',
          'Blue checks his Guidelines notebook and looks east toward the Mossy Creek footbridge.',
          "So shutting the roof only cleared Downtown. I'll follow the buried cable across Mossy Creek and find that backup.",
          {
            gesture: 'rulebook_point',
            cameraPanOffsetX: 20,
            actorStates: {
              blue: { pose: 'point_accuse', facing: 1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm23_s1_creek_cable_trace',
        objectiveText: 'Trace the moss-hidden fibre line across Mossy Creek to meet Cyan on the Eastern Overlook',
        areaId: 'forest_creek_crossing',
        x: 3180,
        y: 0,
        range: 115,
        promptText: 'Check Creek Signal',
        markerLabel: 'Eastern Pine Overlook',
        accentColor: '#0EA5E9',
        optionalObjectives: [
          {
            id: 'm23_opt_trail_bark_splice',
            label: 'Inspect the moss-wrapped cable splice by the Oak Lane trailhead',
            areaId: 'forest_edge_trail',
            x: 1560,
            y: 0,
            range: 100,
            promptText: 'Inspect Bark Splice',
            markerLabel: 'Moss-Wrapped Splice',
            accentColor: '#38BDF8',
            completionToast: 'Confirmed T.E.A. waterproof cable painted woodland green by Grey.',
            setsMissionFlags: { m23_checked_bark_splice: true },
            scene: {
              id: 'm23_opt_splice_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: 'Camouflaged T.E.A. Conduit',
              cameraZoom: 1.2,
              actors: [
                { id: 'blue', offsetX: -45, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue brushes wet moss off a green-painted conduit stamped with T.E.A. serial numbers.',
                  "Painted moss-green and tucked beside Oak Lane's roots. Grey planned this backup weeks ago.",
                  { gesture: 'rulebook_point', fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm23_step1_creek_trace',
          episodeLabel: 'ACT IV · MISSION 23/30',
          sceneTitle: 'Under the Timber Bridge',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -95, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'cyan', offsetX: 95, facing: -1, mood: 'focused', gesture: 'none' },
          ],
          beats: [
            beat(
              'cyan',
              'excited',
              'focused',
              'Cyan jogs down from the pine track wiping sweat from her brow and points back into the ravine.',
              'Blue! Even the squirrels packed up and left Mossy Root Hollow—my trail run stopped dead!',
              {
                popup: 'alert',
                actorStates: {
                  cyan: { hop: true, pose: 'point_accuse' },
                  blue: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'cyan',
              'nervous',
              'focused',
              'Cyan points down toward the shaded creek-bank cave mouth beneath the east span.',
              'Grey insulated cables dive under the roots—and someone in a dramatic white coat crawled inside!',
              {
                fx: 'static_flicker',
                cameraPanOffsetX: -22,
                actorStates: {
                  cyan: { pose: 'point_accuse' },
                  blue: { pose: 'shock_jolt' },
                },
              }
            ),
            beat(
              'blue',
              'nervous',
              'intense',
              'Blue steadies his breathing, checking his handheld scanner toward the underground root cavern.',
              'A pale coat... White?! He vanished after Civic Square! How should I approach Mossy Root Hollow?',
              {
                gesture: 'rulebook_point',
                popup: 'question',
                choices: [
                  {
                    id: 'm23_choice_dampen_relay',
                    label: "Log the Forest relay's signal pattern for Turquoise first",
                    sublabel: 'Careful recon · Maps the hidden woodland line',
                    tone: 'calm',
                    choiceOutcomeTag: 'Relay Mapped',
                    setsStoryFlags: { m23_forest_tactic: 'relay_mapped' },
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'focused',
                      'Blue sends the clean signal reading to Turquoise before thanking Cyan.',
                      'Thanks, Cyan—keep clear of the ravine! I have the backup signal logged; heading inside now.',
                      {
                        gesture: 'rulebook_point',
                        actorStates: {
                          blue: { pose: 'point_accuse', offsetX: -55, moveStyle: 'walk' },
                          cyan: { pose: 'idle' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm23_choice_trace_signal',
                    label: 'Push straight into Mossy Root Hollow before the next cycle',
                    sublabel: 'Swift entry · Catches White at the relay box',
                    tone: 'bold',
                    choiceOutcomeTag: 'Grotto Push',
                    setsStoryFlags: { m23_forest_tactic: 'grotto_push' },
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'intense',
                      'Blue snaps his notebook shut and vaults down toward the shaded ravine mouth.',
                      'Stay safe on the ridge, Cyan! If White is wiring up that backup relay, I am stopping him right now!',
                      {
                        fx: 'static_flicker',
                        actorStates: {
                          blue: { pose: 'battle_stance', offsetX: -30, moveStyle: 'dash' },
                          cyan: { reaction: 'double_take' },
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
        id: 'm23_s2_root_hollow_relay',
        objectiveText: 'Locate the camouflaged Forest backup relay inside Mossy Root Hollow',
        areaId: 'forest_hollow_grotto',
        x: 1240,
        y: -16,
        range: 120,
        promptText: 'Inspect Forest Relay',
        markerLabel: 'Forest Backup Relay',
        accentColor: '#94A3B8',
        scene: {
          id: 'm23_step2_hollow_white_encounter',
          episodeLabel: 'ACT IV · MISSION 23/30',
          sceneTitle: 'Locked Out of His Own Network',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -115, facing: 1, mood: 'intense', gesture: 'rulebook_point' },
            {
              id: 'white',
              offsetX: 115,
              facing: -1,
              mood: 'annoyed',
              gesture: 'none',
            },
          ],
          beats: [
            beat(
              'white',
              'angry',
              'annoyed',
              'White kneels beside a moss-draped T.E.A. relay humming slate-grey, rising sharply as Blue arrives.',
              'Do NOT touch that casing, Blue. Grey stole my power list before Green broke the Core—and locked ME out!',
              {
                fx: 'static_flicker',
                cameraPanOffsetX: 18,
                actorStates: {
                  white: { pose: 'cross_arms' },
                  blue: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'grey',
              'smug',
              'neutral',
              'Grey’s calm voice chimes from the moss-draped relay speaker as its steel shutter snaps shut.',
              'Thank you both for checking the Forest backup relay. Sync with Civic Square is now at one hundred percent.',
              {
                delivery: 'intercom',
                isIntercom: true,
                fx: 'static_flicker',
                popup: 'alert',
                hitStopFrames: 4,
                impactCallout: { text: 'LOCKED!', color: '#475569', accentColor: '#CBD5E1', scale: 1.06 },
                actorStates: {
                  blue: { pose: 'shock_jolt' },
                  white: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'intense',
              'White strikes the sealed steel casing, his voice icy with fury as Blue steps in.',
              "GREY! You pinched my power list, hijacked Stage Three, and changed the admin password?!",
              {
                cameraShake: 4,
                actorStates: {
                  white: { pose: 'rage_shake', hop: true },
                  blue: { pose: 'point_accuse', offsetX: -65, moveStyle: 'walk' },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'intense',
              'White sweeps past Blue toward the sunlit root chimney, eyes blazing.',
              'He must have stripped my desert base for the master keys! Stay back, Blue—I am settling this myself!',
              {
                cameraPanOffsetX: 34,
                actorStates: {
                  white: {
                    exit: 'dash_right',
                    callout: { text: 'ENOUGH!', color: '#E2E8F0', accentColor: '#38BDF8', offsetY: -130, scale: 0.96 },
                  },
                  blue: { pose: 'idle' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 24 — "HOLLOW SIGNAL" (WHITE · ACT IV CLIMAX) ───────────────────
  {
    id: 'm24_hollow_signal',
    missionNumber: 24,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 4,
    title: 'Hollow Signal',
    subtitle: 'Sandy Desert → Civic Square · Act IV Climax',
    leadFighterId: 'white',
    startAreaId: 'sandy_desert',
    startSpawn: { x: 2560, y: 0, facing: 1 },
    openingScene: {
      id: 'm24_opening',
      episodeLabel: 'ACT IV · MISSION 24/30',
      sceneTitle: 'Hollow Signal',
      cameraZoom: 1.2,
      actors: [
        { id: 'white', offsetX: -70, facing: 1, mood: 'annoyed', gesture: 'none' },
      ],
      beats: [
        beat(
          'white',
          'angry',
          'annoyed',
          'White storms out of his stripped desert base shaking an empty silver drive tray.',
          'Empty! Grey cleared out every backup ledger while I was licking my wounds after Civic Square!',
          {
            gesture: 'composed_back',
            popup: 'anger',
            fx: 'static_flicker',
            cameraShake: 3,
            lineByFlag: {
              key: 'm23_forest_tactic',
              variants: {
                relay_mapped:
                  "At least Blue logged that Forest relay's signal—because Grey stripped my whole desert base clean!",
                grotto_push:
                  "Blue was fast in that cavern, I'll give him that—still not fast enough to stop Grey stripping my base!",
              },
            },
            actorStates: {
              white: { offsetX: -45, moveStyle: 'walk', pose: 'rage_shake' },
            },
          }
        ),
        beat(
          'white',
          'neutral',
          'focused',
          'White paces across the sand reading the flickering off-list note on his wrist console.',
          'T.E.A.’s inner circle excluded from the Prism list—and Grey stayed clear of active relays before.',
          {
            gesture: 'composed_back',
            popup: 'question',
            cameraPanOffsetX: -18,
            actorStates: {
              white: { offsetX: 15, moveStyle: 'walk', pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'white',
          'angry',
          'intense',
          'White pivots sharply west toward Turquoise’s lab dome gleaming across the dunes.',
          'Only one other person can unlock a Prism file this fast. Ugh—fine. Turquoise’s lab first, then Civic Square.',
          {
            gesture: 'composed_back',
            popup: 'alert',
            cameraShake: 2,
            actorStates: {
              white: { offsetX: -85, moveStyle: 'dash', pose: 'point_accuse', facing: -1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm24_s1_desert_archive_audit',
        objectiveText: "Hand Grey's copied Prism override key to Turquoise at her desert lab speaker post",
        areaId: 'sandy_desert',
        x: 1540,
        y: 0,
        range: 120,
        promptText: 'Contact Turquoise Lab',
        markerLabel: "Turquoise's Lab Post",
        accentColor: '#14B8A6',
        optionalObjectives: [
          {
            id: 'm24_opt_tea_ledger',
            label: "Inspect Grey's discarded T.E.A. routing slate near White's Base",
            areaId: 'sandy_desert',
            x: 2940,
            y: 0,
            range: 105,
            promptText: 'Read Routing Slate',
            markerLabel: 'T.E.A. Routing Slate',
            accentColor: '#38BDF8',
            completionToast: "Read Grey's note: Local Civic ring + Rooftops feed + Forest backup.",
            setsMissionFlags: { m24_checked_tea_slate: true },
            scene: {
              id: 'm24_opt_slate_scene',
              episodeLabel: 'ACT IV · OPTIONAL CLUE',
              sceneTitle: "Grey's Network Plan",
              cameraZoom: 1.2,
              actors: [
                { id: 'white', offsetX: -40, facing: 1, mood: 'annoyed', gesture: 'none' },
              ],
              beats: [
                beat(
                  'white',
                  'angry',
                  'annoyed',
                  'White squints at Grey’s neat handwritten diagram on the discarded glass slate.',
                  'Civic Square local ring, Rooftops power line, Forest backup... Neat little scheme. Disgusting.',
                  { fx: 'static_flicker', actorStates: { white: { pose: 'cross_arms' } } }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm24_step1_lab_warning',
          episodeLabel: 'ACT IV · MISSION 24/30',
          sceneTitle: 'Unlikely Truce',
          cameraZoom: 1.22,
          actors: [
            { id: 'white', offsetX: -95, facing: 1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'turquoise',
              'nervous',
              'intense',
              'Turquoise’s voice crackles startled through the desert lab intercom post.',
              'WHITE?! Hands off my dome—wait, did you just email me your own Prism master key?!',
              {
                delivery: 'intercom',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                actorStates: {
                  white: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'annoyed',
              'White folds his arms with stiff dignity beside the desert speaker post.',
              "Don't get sentimental, Turquoise. Grey hijacked MY work—and nobody steals my curtain call.",
              {
                actorStates: {
                  white: { pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'turquoise',
              'angry',
              'intense',
              'Alarms chirp behind Turquoise’s voice as Civic Square’s central hub surges onto her screen.',
              'Civic Square’s central hub is spooling up to full power! Green is already running there—what are you doing?!',
              {
                delivery: 'intercom',
                isIntercom: true,
                gesture: 'intercom_wave',
                fx: 'static_flicker',
                popup: 'question',
                choices: [
                  {
                    id: 'm24_choice_warn_green',
                    label: 'Tell Turquoise to warn Green before I reach Civic Square',
                    sublabel: 'Grudging truce · Standard Civic Square boss duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Reluctant Warning',
                    setsStoryFlags: { m24_climax_stance: 'reluctant_warning' },
                    responseBeat: beat(
                      'white',
                      'neutral',
                      'focused',
                      'White turns west toward Town Centre with a clipped sigh.',
                      'Tell that green brute not to swing first for once—Grey is the one holding the master switch.',
                      {
                        actorStates: {
                          white: { pose: 'idle', facing: -1 },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm24_choice_seize_hub',
                    label: "March straight to Civic Square and cut Grey's hub myself",
                    sublabel: 'Proud solo push · Hyper Flow Civic Square boss duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Solo Seizure',
                    setsStoryFlags: { m24_climax_stance: 'solo_seizure' },
                    responseBeat: beat(
                      'white',
                      'angry',
                      'intense',
                      'White snaps his cuffs straight and strides west across the golden dunes.',
                      'Green can stand back and watch a real mastermind pull the plug on his own rogue assistant!',
                      {
                        fx: 'shockwave',
                        cameraShake: 3,
                        actorStates: {
                          white: { pose: 'battle_stance', facing: -1 },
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
        id: 'm24_s2_civic_square_dead_air',
        objectiveText: 'Confront Grey at Civic Square before Stage Three Dead Air locks down Town Centre',
        areaId: 'town_centre',
        x: 3420,
        y: 0,
        range: 130,
        promptText: 'Confront Grey at Hub',
        markerLabel: 'Civic Square Central Hub',
        accentColor: '#475569',
        scene: {
          id: 'm24_step2_civic_confrontation',
          episodeLabel: 'ACT IV · MISSION 24/30',
          sceneTitle: 'Dead Air Ascending',
          cameraZoom: 1.24,
          actors: [
            { id: 'white', offsetX: -120, facing: 1, mood: 'intense', gesture: 'none' },
            { id: 'grey', offsetX: 145, facing: -1, mood: 'smug', gesture: 'none' },
            {
              id: 'green',
              offsetX: -20,
              facing: -1,
              mood: 'intense',
              gesture: 'hands_on_hips',
              initialEntranceMode: 'side_dash',
            },
          ],
          beats: [
            beat(
              'grey',
              'smug',
              'neutral',
              'Grey rests one calm hand on Civic Square’s central console as slate-grey rings pulse overhead.',
              'Welcome back, White. You built a loud spotlight; I built quiet certainty—local ring, roof line, and forest backup.',
              {
                fx: 'static_flicker',
                cameraPanOffsetX: 28,
                actorStates: {
                  grey: { pose: 'cross_arms' },
                  white: { pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green skids between them as the air turns heavy, glaring straight at White beside the hub.',
              'WHITE?! You vanish after I shatter the Core, stroll back in, and Civic Square goes grey?! Great timing!',
              {
                gesture: 'hands_on_hips',
                cameraShake: 5,
                popup: 'anger',
                actorStates: {
                  green: { pose: 'point_accuse', facing: -1 },
                  white: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'grey',
              'smug',
              'neutral',
              'Grey steps smoothly up behind the central hub barrier as the Stage Three charge hits ninety percent.',
              'Do keep each other busy. One clean flip and every recorded power signature in town falls silent.',
              {
                fx: 'static_flicker',
                actorStates: {
                  grey: { pose: 'shrug' },
                  white: { pose: 'rage_shake' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'intense',
              'White raises his prism guard as Green charges in, refusing to yield an inch of the square.',
              'Move aside, Green—GREY is the threat! If you insist on swinging first, I will go right through you!',
              {
                fx: 'shockwave',
                cameraZoom: 1.3,
                hitStopFrames: 5,
                impactCallout: { text: 'CLIMAX!', color: '#22C55E', accentColor: '#E2E8F0', scale: 1.12 },
                actorStates: {
                  white: { offsetX: -75, moveStyle: 'dash', pose: 'battle_stance' },
                  green: { offsetX: 35, moveStyle: 'dash', pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'green',
          arenaTheme: 'town_centre',
          isBoss: true,
          bossPhase2Enabled: true,
          bossTitle: 'GREEN · GUARDIAN OF CIVIC SQUARE',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm24_post_spar',
          episodeLabel: 'ACT IV · MISSION 24/30',
          sceneTitle: 'Dead Air',
          cameraZoom: 1.22,
          actors: [
            { id: 'white', offsetX: -125, facing: 1, mood: 'nervous', gesture: 'none' },
            { id: 'green', offsetX: -20, facing: 1, mood: 'nervous', gesture: 'none' },
            { id: 'grey', offsetX: 140, facing: -1, mood: 'smug', gesture: 'none' },
          ],
          beats: [
            beat(
              'grey',
              'smug',
              'intense',
              'Grey steps to Civic Square’s switch; a slate-grey pulse washes across the plaza.',
              'Stage Three: Dead Air is live. Enjoy the quiet—every recorded power in Town Centre just went cold.',
              {
                fx: 'static_flicker',
                cameraShake: 7,
                hitStopFrames: 6,
                impactCallout: { text: 'DEAD AIR', color: '#475569', accentColor: '#CBD5E1', scale: 1.14 },
                actorStates: {
                  grey: { offsetX: 115, moveStyle: 'walk', pose: 'point_accuse' },
                  green: { pose: 'shock_jolt', knockbackX: -18 },
                  white: { pose: 'shock_jolt', knockbackX: -22 },
                },
              }
            ),
            beat(
              'green',
              'nervous',
              'intense',
              'Green staggers back flexing his hands as his super-strength sputters out.',
              'What—my arms feel like lead! White... you really weren’t running this thing?!',
              {
                popup: 'alert',
                cameraPanOffsetX: -24,
                actorStates: {
                  green: { offsetX: -55, moveStyle: 'slide', pose: 'recoil' },
                  white: { offsetX: -155, moveStyle: 'slide', pose: 'recoil' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'nervous',
              'White lurches forward pointing at Grey as his prism gauntlets flicker dead.',
              "I TOLD you—it's Grey! And the Forest backup relay is keeping his grid locked even without the roof!",
              {
                gesture: 'composed_back',
                fx: 'static_flicker',
                actorStates: {
                  white: { offsetX: -115, moveStyle: 'walk', pose: 'point_accuse' },
                  green: { reaction: 'double_take' },
                  grey: {
                    exit: 'dash_right',
                    callout: { text: 'SILENCE', color: '#64748B', offsetY: -130, scale: 0.96 },
                  },
                },
              }
            ),
            beat(
              'turquoise',
              'nervous',
              'intense',
              'Turquoise’s voice barely cuts through grey static on Green’s pocket radio.',
              "Green—every power signature in town just faded! Only Orange's blank reading didn't drop! Regroup at the House!",
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                actorStates: {
                  green: { offsetX: -35, moveStyle: 'walk', pose: 'point_accuse', facing: 1 },
                  white: { offsetX: -110, moveStyle: 'walk', pose: 'cross_arms', facing: 1 },
                },
              }
            ),
          ],
        },
      },
    ],
  },
];

export const ACT_4_MISSION_REGISTRY_ENTRIES: StoryMissionRegistryEntry[] = [
  {
    id: 'm19_quiet_hours',
    missionNumber: 19,
    act: 4,
    title: 'Quiet Hours',
    leadFighterId: 'blue',
    definition: null,
  },
  {
    id: 'm20_badge_and_interference',
    missionNumber: 20,
    act: 4,
    title: 'Badge & Interference',
    leadFighterId: 'green',
    definition: null,
  },
  {
    id: 'm21_blind_spot',
    missionNumber: 21,
    act: 4,
    title: 'Blind Spot',
    leadFighterId: 'orange',
    definition: null,
  },
  {
    id: 'm22_double_exposure',
    missionNumber: 22,
    act: 4,
    title: 'Double Exposure',
    leadFighterId: 'black',
    definition: null,
  },
  {
    id: 'm23_moss_and_static',
    missionNumber: 23,
    act: 4,
    title: 'Moss & Static',
    leadFighterId: 'blue',
    definition: null,
  },
  {
    id: 'm24_hollow_signal',
    missionNumber: 24,
    act: 4,
    title: 'Hollow Signal',
    leadFighterId: 'white',
    definition: null,
  },
];
