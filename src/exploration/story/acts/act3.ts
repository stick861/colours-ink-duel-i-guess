import { StoryMissionDefinition } from "../../types";
import { beat, TOTAL_CAMPAIGN_MISSIONS } from "../beat";

export const ACT_3_MISSIONS: StoryMissionDefinition[] = [
  // ── MISSION 13 — "HOUSE MEETING (FOR REAL)" (GREEN) ─────────────────────────
  {
    id: 'm13_house_meeting_for_real',
    missionNumber: 13,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'House Meeting (For Real)',
    subtitle: "Green's Living Room · All-Cast Plan",
    leadFighterId: 'green',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 470, y: 0, facing: 1 },
    openingScene: {
      id: 'm13_opening',
      episodeLabel: 'ACT III · MISSION 13/30',
      sceneTitle: 'House Meeting (For Real)',
      cameraZoom: 1.18,
      actors: [
        { id: 'green', offsetX: -185, facing: 1, mood: 'annoyed', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: -95, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        {
          id: 'orange',
          offsetX: 5,
          facing: -1,
          mood: 'happy',
          gesture: 'nervous_bounce',
          initialEntranceMode: 'hop_in',
        },
        { id: 'black', offsetX: 95, facing: -1, mood: 'smug', gesture: 'orb_twirl' },
        { id: 'red', offsetX: 185, facing: -1, mood: 'intense', startsOffstage: true },
        { id: 'white', offsetX: 245, facing: -1, mood: 'smug', startsOffstage: true },
      ],
      beats: [
        beat(
          'green',
          'angry',
          'annoyed',
          'Green taps a marker against a five-step plan scribbled on a whiteboard.',
          'Emergency house meeting! Five steps, zero distractions, and nobody talks over me—',
          {
            gesture: 'hands_on_hips',
            popup: 'alert',
            cameraPanOffsetX: -36,
            actorStates: {
              green: { pose: 'point_accuse' },
              blue: { pose: 'idle', reaction: 'lean_in' },
              orange: { hop: true, reaction: 'nervous_fidget' },
              black: { pose: 'cross_arms', reaction: 'head_turn' },
            },
          }
        ),
        beat(
          'red',
          'angry',
          'intense',
          'Red kicks the lounge door open and skids straight into the meeting.',
          'TOO LATE! Step one is I punch the Prism Core until it stops humming!',
          {
            gesture: 'crimson_flare',
            popup: 'anger',
            fx: 'crimson_flare',
            cameraShake: 6,
            cameraPanOffsetX: 34,
            hitStopFrames: 4,
            impactCallout: { text: 'BOOM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.1 },
            actorStates: {
              red: {
                enter: 'side_dash',
                offsetX: 170,
                facing: -1,
                moveStyle: 'dash',
                pose: 'battle_stance',
              },
              green: { pose: 'shock_jolt', reaction: 'double_take' },
              orange: { hop: true, pose: 'shock_jolt' },
            },
          }
        ),
        beat(
          'black',
          'smug',
          'smug',
          'Black checks an imaginary wristwatch completely deadpan.',
          "Four seconds into your five-step plan, Green. New record — and White's at the door.",
          {
            gesture: 'orb_twirl',
            cameraPanOffsetX: 8,
            actorStates: {
              black: { pose: 'shrug' },
              green: { pose: 'facepalm', mood: 'annoyed' },
              red: { pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'smug',
          'White strolls past the doorframe with crackling violet sparks and vanishes back outside.',
          'Charming committee. Enjoy debating Step One while my Town Hall booster drains the grid.',
          {
            gesture: 'composed_back',
            fx: 'violet_sparks',
            cameraPanOffsetX: 46,
            cameraZoom: 1.24,
            actorStates: {
              white: {
                enter: 'side_run',
                offsetX: 235,
                facing: -1,
                moveStyle: 'run',
                pose: 'laugh_cackle',
                callout: { text: 'SNAP!', color: '#C084FC', offsetY: -136, scale: 0.94 },
              },
              green: { pose: 'rage_shake', facing: 1 },
              blue: { pose: 'shock_jolt', reaction: 'double_take' },
              black: { pose: 'battle_stance', facing: 1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm13_s1_five_step_plan',
        objectiveText: 'Gather the Colourites by the living room sofa and lock down the five-step plan',
        areaId: 'greens_living_room',
        x: 780,
        y: 0,
        range: 130,
        promptText: 'Run the Five-Step Plan',
        markerLabel: 'Sofa Briefing',
        accentColor: '#32CD32',
        optionalObjectives: [
          {
            id: 'm13_opt_check_relay_map',
            label: 'Check the living room relay map',
            areaId: 'greens_living_room',
            x: 560,
            y: 0,
            range: 110,
            promptText: 'Inspect Relay Map',
            markerLabel: 'Relay Whiteboard',
            accentColor: '#38BDF8',
            completionToast: 'Mapped White’s Town Hall and desert power feeds.',
            setsMissionFlags: { m13_checked_board: true },
            scene: {
              id: 'm13_opt_board_scene',
              episodeLabel: 'ACT III · OPTIONAL CLUE',
              sceneTitle: 'Whiteboard Network Map',
              cameraZoom: 1.2,
              actors: [
                { id: 'green', offsetX: -55, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
                { id: 'blue', offsetX: 55, facing: -1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue taps the three lines linking Town Hall, the dunes, and Civic Square.',
                  'Every street relay leads back to Civic Square—and Town Hall mains keep it humming.',
                  { gesture: 'rulebook_point' }
                ),
                beat(
                  'green',
                  'neutral',
                  'focused',
                  'Green underlines the desert generator cable twice in thick ink.',
                  'Good. Cut Route 16, shut Town Hall mains, then choke the desert line.',
                  { gesture: 'hands_on_hips' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm13_step1_plan',
          episodeLabel: 'ACT III · MISSION 13/30',
          sceneTitle: 'Ten-Second Strategy',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -145, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -55, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'orange', offsetX: 35, facing: -1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'black', offsetX: 115, facing: -1, mood: 'smug', gesture: 'orb_twirl' },
            { id: 'red', offsetX: 195, facing: -1, mood: 'intense', gesture: 'crimson_flare' },
          ],
          beats: [
            beat(
              'green',
              'neutral',
              'focused',
              'Green draws frantic arrows across the whiteboard while Blue flips his Guidelines.',
              'Step one: Orange blitzes Route 16. Step two: Blue shuts Town Hall mains. Stay synced!',
              {
                gesture: 'hands_on_hips',
                cameraPanOffsetX: -24,
                lineByFlag: {
                  key: 'm13_checked_board',
                  variants: {
                    true: 'Map is set! Orange jams Route 16, Blue cuts Town Hall mains, then we hit the dunes!',
                  },
                },
                actorStates: {
                  green: { pose: 'point_accuse' },
                  orange: { hop: true, mood: 'happy' },
                  blue: { reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'intense',
              'Red stomps hard enough to rattle the living room mugs.',
              "BORING! Put me on the front line or I'm flipping this coffee table right now!",
              {
                gesture: 'crimson_flare',
                popup: 'anger',
                fx: 'crimson_flare',
                cameraShake: 6,
                cameraPanOffsetX: 32,
                hitStopFrames: 4,
                impactCallout: { text: 'SLAM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.04 },
                actorStates: {
                  red: { offsetX: 155, moveStyle: 'dash', pose: 'rage_shake', hop: true },
                  orange: { reaction: 'recoil_step', pose: 'shock_jolt' },
                  blue: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'annoyed',
              'Green pinches the bridge of his nose as the ten-second plan collapses.',
              'Ten seconds. Literally ten seconds. Who gets the rug check first?',
              {
                gesture: 'hands_on_hips',
                popup: 'sweat',
                cameraPanOffsetX: -16,
                actorStates: {
                  green: { pose: 'facepalm' },
                  black: { pose: 'cross_arms', mood: 'smug' },
                },
                choices: [
                  {
                    id: 'strict_five_step',
                    label: 'Pull the house together on one shared plan',
                    sublabel: 'United house stance · Standard duel vs Black',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Whiteboard Duel',
                    setsStoryFlags: { m13_house_stance: 'house_united' },
                    responseBeat: beat(
                      'green',
                      'excited',
                      'focused',
                      'Green steadies the room and points squarely at Black beside the whiteboard.',
                      'We only beat White as one household! Black, back the plan—or test me on the rug!',
                      {
                        gesture: 'hands_on_hips',
                        cameraShake: 4,
                        actorStates: {
                          green: { pose: 'point_accuse' },
                          blue: { mood: 'happy', pose: 'idle' },
                          red: { pose: 'recoil', reaction: 'recoil_step' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'embrace_chaos',
                    label: 'Let everyone split off and hijack the brawl',
                    sublabel: 'Strained house stance · Prop Frenzy duel vs Red',
                    tone: 'bold',
                    sparModifierOverride: 'prop_frenzy',
                    sparOpponentOverride: 'red',
                    choiceOutcomeTag: 'Red Hijacks Brawl',
                    setsStoryFlags: { m13_house_stance: 'house_strained' },
                    responseBeat: beat(
                      'red',
                      'excited',
                      'intense',
                      'Red vaults over the armchair as tempers flare and cushions scatter across the room!',
                      'FINE! Every colour for themselves—step aside, Black, Green owes me a rematch!',
                      {
                        gesture: 'crimson_flare',
                        fx: 'shockwave',
                        cameraShake: 5,
                        impactCallout: { text: 'CRACK!', color: '#EF4444', accentColor: '#FACC15', scale: 0.98 },
                        actorStates: {
                          green: { pose: 'battle_stance' },
                          red: { offsetX: 85, moveStyle: 'dash', pose: 'laugh_cackle', mood: 'happy' },
                          black: { pose: 'shrug', offsetX: 165, moveStyle: 'slide' },
                          orange: { hop: true },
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
        id: 'm13_s2_living_room_clash',
        objectiveText: 'Settle the living room uproar beside the chess table so the team moves out',
        areaId: 'greens_living_room',
        x: 1305,
        y: 0,
        range: 135,
        promptText: 'Settle the House Meeting',
        markerLabel: 'Living Room Showdown',
        accentColor: '#32CD32',
        scene: {
          id: 'm13_step2_clash',
          episodeLabel: 'ACT III · MISSION 13/30',
          sceneTitle: 'Who Runs This House?',
          cameraZoom: 1.24,
          actors: [
            { id: 'green', offsetX: -115, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'black', offsetX: 85, facing: -1, mood: 'smug', gesture: 'orb_twirl' },
            { id: 'orange', offsetX: -195, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'red', offsetX: 185, facing: -1, mood: 'happy', gesture: 'crimson_flare' },
          ],
          beats: [
            beat(
              'black',
              'smug',
              'smug',
              'Black tosses his dark orb deadpan while Orange waves the relay coil like a bell.',
              "Loser pays Landlord Olive's electric bill. Let's make this quick so I can jog.",
              {
                gesture: 'orb_twirl',
                cameraPanOffsetX: 20,
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Alright, captain—show us the house is actually locked in. Quick round on the rug.",
                    house_strained: "House is already snapping at each other. Hope you can survive Red's warm-up.",
                  },
                },
                actorStates: {
                  black: { pose: 'shrug' },
                  green: { pose: 'battle_stance' },
                  orange: { hop: true, pose: 'laugh_cackle' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green surges forward and clips his rival into a sharp skid across the floorboards.',
              "Deal! Keep the sparks off the wallpaper — let's settle this!",
              {
                fx: 'shockwave',
                cameraShake: 7,
                cameraZoom: 1.3,
                hitStopFrames: 4,
                impactCallout: { text: 'CLANG!', color: '#32CD32', accentColor: '#FACC15', scale: 1.08 },
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "One clean clash, then we hit White's relays together—keep the sparks off the wall!",
                    house_strained: "If we have to clear the air the loud way, fine—let's settle it right here!",
                  },
                },
                actorStates: {
                  green: { offsetX: -48, moveStyle: 'dash', pose: 'clash_lunge' },
                  black: {
                    knockbackX: 44,
                    launchVy: -4.2,
                    pose: 'recoil',
                    reaction: 'recoil_step',
                  },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'black',
          arenaTheme: 'warm_room',
          matchModifier: 'prop_frenzy',
        },
        postSparScene: {
          id: 'm13_post_spar',
          episodeLabel: 'ACT III · MISSION 13/30',
          sceneTitle: 'Plan Actually Moving',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -90, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
            { id: 'black', offsetX: 85, facing: -1, mood: 'annoyed', gesture: 'none' },
            { id: 'orange', offsetX: -10, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
          ],
          beats: [
            beat(
              'black',
              'neutral',
              'annoyed',
              'Black rubs his shoulder and drops back into a slouch.',
              'Alright, alright, message received. Ow. Note to self: never bet against Green on rent week.',
              {
                popup: 'sweat',
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Fair enough, Green. United house it is—I'll hold the Town Centre handoff.",
                    house_strained: "House is still running hot, Green. Better hope everyone cools off before the dunes.",
                  },
                },
                actorStates: {
                  black: { pose: 'recoil' },
                  green: { pose: 'cross_arms', mood: 'happy' },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'focused',
              'Green tosses Turquoise’s calibrated jammer coil straight into Orange’s hands.',
              "Orange, you're up on Route 16. Jam White's town relay feed before the peak hits!",
              {
                gesture: 'hands_on_hips',
                actorStates: {
                  green: { pose: 'point_accuse' },
                  orange: { hop: true, pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange rockets out the front door in a streak of amber dust.',
              'ALREADY GONE! WATCH MY DUST, SLOWPOKES!',
              {
                fx: 'shockwave',
                cameraShake: 4,
                cameraPanOffsetX: 40,
                actorStates: {
                  orange: {
                    exit: 'dash_right',
                    callout: { text: 'ZAP!', color: '#FF9800', accentColor: '#FACC15', offsetY: -134, scale: 1.05 },
                  },
                  green: { reaction: 'double_take' },
                  black: { pose: 'shrug' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 14 — "ROUTE 16 BLITZ" (ORANGE → BLACK) ──────────────────────────
  {
    id: 'm14_route_16_blitz',
    missionNumber: 14,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'Route 16 Blitz',
    subtitle: 'Oak Lane → Town Centre Relay',
    leadFighterId: 'orange',
    startAreaId: 'neighbourhood_street',
    startSpawn: { x: 560, y: 0, facing: 1 },
    openingScene: {
      id: 'm14_opening',
      episodeLabel: 'ACT III · MISSION 14/30',
      sceneTitle: 'Route 16 Blitz',
      cameraZoom: 1.2,
      actors: [
        {
          id: 'orange',
          offsetX: -120,
          facing: 1,
          mood: 'happy',
          gesture: 'nervous_bounce',
          initialEntranceMode: 'side_dash',
        },
        { id: 'red', offsetX: 55, facing: -1, mood: 'intense', gesture: 'crimson_flare' },
        { id: 'turquoise', offsetX: 175, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange skids onto Oak Lane clutching Turquoise’s street-relay jammer coil.',
          "Jammer coil locked! Cut White's street relay feed to Town Centre—watch me fly!",
          {
            gesture: 'nervous_bounce',
            popup: 'sparks',
            cameraPanOffsetX: -36,
            actorStates: {
              orange: {
                pose: 'battle_stance',
                callout: { text: 'SKID!', color: '#FF9800', offsetY: -130, scale: 0.94 },
              },
              red: { pose: 'cross_arms', reaction: 'head_turn' },
            },
          }
        ),
        beat(
          'red',
          'angry',
          'intense',
          'Turquoise flags the surging power lines as Red drops into a blazing sprinter crouch.',
          'No way you beat me to Town Centre! Outrun the Route 16 surge or eat crimson smoke!',
          {
            gesture: 'crimson_flare',
            fx: 'crimson_flare',
            cameraShake: 5,
            cameraPanOffsetX: 34,
            impactCallout: { text: 'ROAR!', color: '#EF4444', accentColor: '#FACC15', scale: 1.02 },
            actorStates: {
              red: { offsetX: 15, moveStyle: 'dash', pose: 'clash_lunge' },
              orange: { pose: 'shock_jolt', reaction: 'recoil_step' },
              turquoise: { pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange springs up and tears off down the bus lane.',
          "Bet! Catch me past Silver's Waffle Stand if your legs still work!",
          {
            cameraZoom: 1.24,
            cameraPanOffsetX: 42,
            actorStates: {
              orange: {
                offsetX: -45,
                moveStyle: 'dash',
                hop: true,
                pose: 'run',
                callout: { text: 'WHOOSH!', color: '#FF9800', offsetY: -134, scale: 0.95 },
              },
              red: { pose: 'rage_shake', facing: 1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm14_s1_oak_lane_sprint',
        objectiveText: 'Sprint past the Oak Lane bus stop ahead of the Route 16 Spectrum surge',
        areaId: 'neighbourhood_street',
        x: 1120,
        y: 0,
        range: 135,
        promptText: 'Outrun the Route 16 Surge',
        markerLabel: 'Route 16 Checkpoint',
        accentColor: '#FF9800',
        optionalObjectives: [
          {
            id: 'm14_opt_inspect_street_relay',
            label: 'Check the buzzing Oak Lane relay pole',
            areaId: 'neighbourhood_street',
            x: 840,
            y: 0,
            range: 110,
            promptText: 'Inspect Street Relay',
            markerLabel: 'Street Relay Pole',
            accentColor: '#38BDF8',
            completionToast: 'Confirmed White’s town relay feeds straight into Civic Square.',
            setsMissionFlags: { m14_checked_street_relay: true },
            scene: {
              id: 'm14_opt_relay_scene',
              episodeLabel: 'ACT III · OPTIONAL CLUE',
              sceneTitle: 'Street Relay Booster',
              cameraZoom: 1.2,
              actors: [
                { id: 'orange', offsetX: -55, facing: 1, mood: 'focused', gesture: 'nervous_bounce' },
                { id: 'turquoise', offsetX: 60, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
              ],
              beats: [
                beat(
                  'turquoise',
                  'neutral',
                  'focused',
                  'Turquoise points at the violet conduit clamped beneath the bus-lane lamppost.',
                  "White's street relay pulls straight from Civic Square's distribution output.",
                  { gesture: 'intercom_wave' }
                ),
                beat(
                  'orange',
                  'excited',
                  'happy',
                  'Orange bounces on his heels eyeing the road east toward Town Centre.',
                  "One jammer coil at the junction and his whole town link goes fizz-pop!",
                  { gesture: 'nervous_bounce' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm14_step1_sprint',
          episodeLabel: 'ACT III · MISSION 14/30',
          sceneTitle: 'Bus Lane Turbo',
          cameraZoom: 1.22,
          actors: [
            {
              id: 'orange',
              offsetX: -135,
              facing: 1,
              mood: 'happy',
              gesture: 'nervous_bounce',
              initialEntranceMode: 'side_dash',
            },
            {
              id: 'red',
              offsetX: -245,
              facing: 1,
              mood: 'intense',
              gesture: 'crimson_flare',
              startsOffstage: true,
            },
            { id: 'turquoise', offsetX: 155, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red blasts past Orange in a shower of gravel as a violet surge cracks the kerb.',
              'Surge blast on your tail! Jump the puddle — NOT INTO THE BUS SHELTER!',
              {
                fx: 'shockwave',
                cameraShake: 6,
                cameraPanOffsetX: 44,
                hitStopFrames: 4,
                impactCallout: { text: 'BOOM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  red: {
                    enter: 'side_dash',
                    offsetX: -115,
                    facing: 1,
                    moveStyle: 'dash',
                    pose: 'clash_lunge',
                  },
                  orange: { hop: true, pose: 'shock_jolt' },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange kicks off the kerb ahead of Red, tearing east down Route 16 toward Town Centre.',
              "Too slow, Red! I'm sprinting this coil straight to Town Centre — catch me if you can!",
              {
                cameraPanOffsetX: 52,
                actorStates: {
                  orange: {
                    offsetX: -10,
                    moveStyle: 'dash',
                    pose: 'run',
                    callout: { text: 'WHOOSH!', color: '#FF9800', offsetY: -132, scale: 0.94 },
                  },
                  red: { pose: 'rage_shake', facing: 1 },
                  turquoise: { pose: 'facepalm' },
                },
              }
            ),
          ],
        },
        chase: {
          id: 'm14_route_16_escape',
          mode: 'escape',
          title: 'Route 16 Blitz Escape',
          objectiveLabel: 'Outrun Red to the Town Centre Road Edge',
          actorId: 'red',
          actorName: 'Red',
          actorColor: '#E53935',
          accentColor: '#FF7B00',
          direction: 1,
          playerStartX: 1120,
          playerStartY: 0,
          actorStartX: 840,
          actorStartY: 0,
          finishX: 3940,
          catchRadius: 76,
          timeLimitFrames: 1560,
          baseSpeed: 5.85,
          minSpeed: 4.7,
          maxSpeed: 6.6,
          routeHops: [
            { triggerX: 1650, jumpVy: -11.4, minY: -10 },
            { triggerX: 2225, jumpVy: -11.8, minY: -10 },
            { triggerX: 2320, jumpVy: -11.2, maxY: -40 },
            { triggerX: 2595, jumpVy: -13.6 },
            { triggerX: 3060, jumpVy: -10.8, maxY: -120 },
          ],
          banterCues: [
            {
              id: 'm14_chase_start',
              triggerProgress: 0,
              speakerId: 'red',
              speakerName: 'Red',
              speakerColor: '#E53935',
              line: 'Hand over that relay coil, Orange! Nobody outruns me on Oak Lane!',
              durationFrames: 185,
            },
            {
              id: 'm14_chase_waffles',
              triggerProgress: 0.42,
              speakerId: 'orange',
              speakerName: 'Orange',
              speakerColor: '#FF7B00',
              line: "Wave to Silver's waffles as you eat my dust — Route 16 express!!",
              durationFrames: 185,
            },
            {
              id: 'm14_chase_finish',
              triggerProgress: 0.78,
              speakerId: 'red',
              speakerName: 'Red',
              speakerColor: '#E53935',
              line: 'Town Centre sign is right ahead — get back here with that coil!!',
              durationFrames: 185,
            },
          ],
        },
      },
      {
        id: 'm14_s2_town_centre_blitz',
        objectiveText: 'Take the relay handoff as Black in Town Centre and lock the jammer coil into the street box',
        areaId: 'town_centre',
        x: 1460,
        y: 0,
        range: 140,
        promptText: 'Lock the Jammer Coil',
        markerLabel: 'Town Centre Relay Box',
        accentColor: '#9333EA',
        switchLeadToFighterId: 'black',
        scene: {
          id: 'm14_step2_handoff',
          episodeLabel: 'ACT III · MISSION 14/30',
          sceneTitle: 'Civic Square Baton Pass',
          cameraZoom: 1.24,
          actors: [
            { id: 'black', offsetX: 40, facing: -1, mood: 'annoyed', gesture: 'orb_twirl' },
            {
              id: 'orange',
              offsetX: -180,
              facing: 1,
              mood: 'happy',
              initialEntranceMode: 'side_dash',
            },
            { id: 'red', offsetX: 165, facing: -1, mood: 'intense', startsOffstage: true },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange rockets into Civic Square and slams the jammer coil straight into Black’s chest.',
              "TAG! YOUR TURN! LOCK THE COIL IN — MY CALVES HAVE OFFICIALLY RESIGNED!",
              {
                fx: 'shockwave',
                cameraShake: 6,
                hitStopFrames: 4,
                cameraPanOffsetX: -20,
                impactCallout: { text: 'SMACK!', color: '#FF9800', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  orange: { offsetX: -28, moveStyle: 'dash', pose: 'clash_lunge' },
                  black: {
                    knockbackX: 38,
                    launchVy: -3.8,
                    pose: 'recoil',
                    reaction: 'recoil_step',
                  },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'intense',
              'Red vaults off a lamp post and lands dead centre with a rattling thud.',
              'Too slow, sleepyhead! Hand over that coil before I blitz Town Hall myself!',
              {
                gesture: 'crimson_flare',
                fx: 'crimson_flare',
                cameraShake: 7,
                cameraPanOffsetX: 36,
                hitStopFrames: 5,
                impactCallout: { text: 'WHAM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.12 },
                actorStates: {
                  red: {
                    enter: 'drop_in',
                    offsetX: 155,
                    facing: -1,
                    slam: true,
                    pose: 'battle_stance',
                  },
                  black: { facing: 1, reaction: 'double_take' },
                  orange: { pose: 'land_crouch', offsetX: -115, moveStyle: 'slide' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black catches the humming coil one-handed and eyes the open Civic Square street box.',
              "Not fighting you over a Tuesday errand, Red. How do I beat him to the street relay box?",
              {
                gesture: 'orb_twirl',
                popup: 'question',
                cameraZoom: 1.26,
                choices: [
                  {
                    id: 'm14_orb_bank_shot',
                    label: "Bounce the coil off Black's Jail Orb straight into the box",
                    sublabel: 'Slick trick shot · Leaves Red grasping air',
                    tone: 'calm',
                    choiceOutcomeTag: 'Orb Bank Shot',
                    responseBeat: beat(
                      'black',
                      'smug',
                      'smug',
                      'Black ricochets the jammer coil off his Jail Orb straight into the box — CLANK! The violet hum dies!',
                      "Bank shot. Relay jammed, zero sweat. Womp womp, Red.",
                      {
                        fx: 'shockwave',
                        cameraShake: 4,
                        impactCallout: { text: 'CLANK!', color: '#9333EA', accentColor: '#FACC15', scale: 1.06 },
                        actorStates: {
                          black: { pose: 'cross_arms', mood: 'smug' },
                          red: { pose: 'shock_jolt', reaction: 'double_take', mood: 'annoyed' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm14_sidestep_red',
                    label: "Sidestep Red's lunge and slam the relay door shut",
                    sublabel: 'Clean juke · Sends Red skidding past',
                    tone: 'bold',
                    choiceOutcomeTag: 'Clean Sidestep',
                    responseBeat: beat(
                      'black',
                      'smug',
                      'smug',
                      'Black steps neatly aside as Red skids straight past, slamming the jammer box shut behind him!',
                      "Watch the kerb, hothead. Coil's locked and Route 16's relay is dead.",
                      {
                        fx: 'static_flicker',
                        cameraShake: 4.5,
                        impactCallout: { text: 'WHIFF!', color: '#9333EA', accentColor: '#38BDF8', scale: 1.06 },
                        actorStates: {
                          black: { offsetX: 15, moveStyle: 'slide', pose: 'shrug', mood: 'smug' },
                          red: { knockbackX: 52, pose: 'recoil', mood: 'annoyed' },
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
              'Orange leaps back to his feet pointing east toward the Town Hall steps while Red grumbles.',
              "White's Route 16 relay is jammed! Blue's already at Town Hall to cut mains power — go, Blue!",
              {
                gesture: 'nervous_bounce',
                actorStates: {
                  orange: { hop: true, pose: 'point_accuse' },
                  red: { pose: 'facepalm', mood: 'annoyed' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 15 — "ORDER IN THE COURT" (BLUE) ────────────────────────────────
  {
    id: 'm15_order_in_the_court',
    missionNumber: 15,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'Order in the Court',
    subtitle: 'Town Centre → Town Hall Courtroom',
    leadFighterId: 'blue',
    startAreaId: 'town_centre',
    startSpawn: { x: 3060, y: 0, facing: 1 },
    openingScene: {
      id: 'm15_opening',
      episodeLabel: 'ACT III · MISSION 15/30',
      sceneTitle: 'Order in the Court',
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -115, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'green', offsetX: 10, facing: -1, mood: 'focused', gesture: 'hands_on_hips' },
        {
          id: 'teal',
          offsetX: 155,
          facing: -1,
          mood: 'annoyed',
          initialEntranceMode: 'side_run',
        },
      ],
      beats: [
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue straightens his Guidelines folder on the Town Hall steps.',
          "Route 16 is jammed! Now we get Town Hall's order to shut White's mains grid feed.",
          {
            gesture: 'rulebook_point',
            cameraPanOffsetX: -24,
            actorStates: {
              blue: { pose: 'point_accuse' },
              green: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'teal',
          'angry',
          'annoyed',
          'Judge Teal storms through the oak doors brandishing his gavel.',
          'SHUT UP! Five minutes to state your case before I fine the whole street!',
          {
            popup: 'anger',
            cameraShake: 5,
            cameraPanOffsetX: 30,
            hitStopFrames: 4,
            impactCallout: { text: 'SNAP!', color: '#14B8A6', accentColor: '#FACC15', scale: 1.02 },
            actorStates: {
              teal: { offsetX: 115, moveStyle: 'run', pose: 'point_accuse' },
              blue: { pose: 'shock_jolt', reaction: 'double_take' },
              green: { reaction: 'recoil_step' },
            },
          }
        ),
        beat(
          'blue',
          'excited',
          'focused',
          'Green nudges him forward as Blue snaps his folder shut.',
          'Strictly by the book! Inside the courtroom — time to put White on trial.',
          {
            gesture: 'rulebook_point',
            cameraZoom: 1.24,
            actorStates: {
              blue: { offsetX: -65, moveStyle: 'walk', pose: 'battle_stance' },
              green: { pose: 'shrug' },
              teal: { pose: 'cross_arms' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm15_s1_courtroom_hearing',
        objectiveText: 'Present the Spectrum Leak injunction before Judge Teal in Town Hall',
        areaId: 'town_hall',
        x: 540,
        y: 0,
        range: 130,
        promptText: 'Present the Case to Judge Teal',
        markerLabel: 'Courtroom Hearing',
        accentColor: '#2563EB',
        optionalObjectives: [
          {
            id: 'm15_opt_inspect_grid_ledger',
            label: 'Check the Town Hall power grid meter',
            areaId: 'town_hall',
            x: 340,
            y: 0,
            range: 110,
            promptText: 'Inspect Mains Meter',
            markerLabel: 'Town Hall Mains Meter',
            accentColor: '#38BDF8',
            completionToast: 'Logged Town Hall mains surge routing into Civic Square.',
            setsMissionFlags: { m15_checked_ledger: true },
            scene: {
              id: 'm15_opt_ledger_scene',
              episodeLabel: 'ACT III · OPTIONAL CLUE',
              sceneTitle: 'Town Hall Mains Meter',
              cameraZoom: 1.2,
              actors: [
                { id: 'blue', offsetX: -50, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
                { id: 'green', offsetX: 55, facing: -1, mood: 'focused', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue jots down the spinning kilowatt dial beside the courthouse foyer.',
                  'Half of Town Hall mains is siphoning straight to the Civic Square hub!',
                  { gesture: 'rulebook_point' }
                ),
                beat(
                  'green',
                  'neutral',
                  'focused',
                  'Green folds his arms, eyeing the courtroom doors ahead.',
                  'Cut this grid feed and White is forced onto his Sandy Desert line.',
                  { gesture: 'hands_on_hips' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm15_step1_hearing',
          episodeLabel: 'ACT III · MISSION 15/30',
          sceneTitle: 'Exhibit A: Unlicensed Prism',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -125, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'green', offsetX: -205, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'teal', offsetX: 70, facing: -1, mood: 'annoyed' },
            { id: 'white', offsetX: 185, facing: -1, mood: 'smug', startsOffstage: true },
          ],
          beats: [
            beat(
              'teal',
              'angry',
              'intense',
              'Blue flashes Turquoise’s voltage chart; Judge Teal slams his gavel down.',
              "ORDER! Unlicensed Prism wiring in my hall? Three-hundred-pound fine and three minutes in jail!",
              {
                popup: 'anger',
                fx: 'shockwave',
                cameraShake: 8,
                hitStopFrames: 5,
                impactCallout: { text: 'WHAM!', color: '#14B8A6', accentColor: '#FACC15', scale: 1.14 },
                actorStates: {
                  teal: { pose: 'rage_shake', hop: true },
                  blue: { pose: 'point_accuse' },
                  green: { reaction: 'recoil_step' },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'smug',
              'White glides in beside the jury rail with a crisp bow and violet sparks.',
              "Objection, Your Honour. Form 9B clearly lists it under 'ambient mood lighting'.",
              {
                gesture: 'composed_back',
                fx: 'violet_sparks',
                cameraPanOffsetX: 38,
                actorStates: {
                  white: {
                    enter: 'side_dash',
                    offsetX: 170,
                    facing: -1,
                    moveStyle: 'dash',
                    pose: 'laugh_cackle',
                    callout: { text: 'ZAP!', color: '#C084FC', offsetY: -136, scale: 0.96 },
                  },
                  blue: { pose: 'shock_jolt' },
                  teal: { facing: 1, pose: 'shock_jolt', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'blue',
              'angry',
              'intense',
              'Blue spots the northern conduit humming crimson behind the judge’s bench.',
              "White's stalling to let the dampener overload! How do I press the case?",
              {
                gesture: 'rulebook_point',
                popup: 'alert',
                cameraPanOffsetX: -12,
                actorStates: {
                  blue: { pose: 'battle_stance' },
                  white: { pose: 'cross_arms' },
                },
                choices: [
                  {
                    id: 'cite_guidelines',
                    label: 'Cite Guidelines Section 12 verbatim',
                    sublabel: "Disciplined standard duel · Override White's loophole",
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Order in Court',
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'focused',
                      'Blue slaps Section 12 onto the courtroom rail and points straight at the glass case.',
                      'Section 12 bans unshielded Prism coils within fifty metres of a Stickman Land plushie!',
                      {
                        gesture: 'rulebook_point',
                        cameraShake: 5,
                        impactCallout: { text: 'SUSTAINED!', color: '#2563EB', accentColor: '#FACC15', scale: 0.98 },
                        actorStates: {
                          blue: { pose: 'point_accuse' },
                          teal: { pose: 'shock_jolt', mood: 'intense' },
                          white: { pose: 'recoil', reaction: 'double_take' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'contempt_gambit',
                    label: 'Demand an immediate courtroom recess clash',
                    sublabel: 'Hyper Flow spar · Force White off the breaker',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Recess Surge',
                    responseBeat: beat(
                      'blue',
                      'angry',
                      'intense',
                      'Blue snaps the Guidelines shut and steps straight past the barrier.',
                      'Forget loopholes! Your Honour, motion to unplug him before the roof blows!',
                      {
                        fx: 'shockwave',
                        cameraShake: 6,
                        impactCallout: { text: 'OVERRULED!', color: '#2563EB', accentColor: '#FACC15', scale: 1.0 },
                        actorStates: {
                          blue: { offsetX: -60, moveStyle: 'dash', pose: 'clash_lunge' },
                          white: { pose: 'battle_stance' },
                          teal: { pose: 'point_accuse' },
                        },
                      }
                    ),
                  },
                ],
              }
            ),
          ],
        },
        chase: {
          id: 'm15_courtroom_mezzanine_scramble',
          mode: 'escape',
          title: 'Courtroom Mezzanine Scramble',
          objectiveLabel: 'Beat White to the Northern Dampener',
          actorId: 'white',
          actorName: 'White',
          actorColor: '#E2E8F0',
          accentColor: '#2563EB',
          direction: 1,
          playerStartX: 540,
          playerStartY: 0,
          actorStartX: 300,
          actorStartY: 0,
          finishX: 1460,
          catchRadius: 76,
          timeLimitFrames: 1080,
          baseSpeed: 5.85,
          minSpeed: 4.75,
          maxSpeed: 6.65,
          routeHops: [
            { triggerX: 440, jumpVy: -13.6, minY: -10 },
            { triggerX: 745, jumpVy: -11.4, maxY: -120 },
            { triggerX: 1210, jumpVy: -11.6, minY: -10 },
          ],
          banterCues: [
            {
              id: 'm15_chase_start',
              triggerProgress: 0,
              speakerId: 'white',
              speakerName: 'White',
              speakerColor: '#94A3B8',
              line: "Objection overruled, Blue — you won't reach that dampener!",
              durationFrames: 180,
            },
            {
              id: 'm15_chase_gallery',
              triggerProgress: 0.48,
              speakerId: 'blue',
              speakerName: 'Blue',
              speakerColor: '#2563EB',
              line: 'Pull the gallery lever, clear the archive stack — by the Guidelines!',
              durationFrames: 180,
            },
            {
              id: 'm15_chase_teal',
              triggerProgress: 0.78,
              speakerId: 'teal',
              speakerName: 'Judge Teal',
              speakerColor: '#14B8A6',
              line: "NO SPRINTING ON MY BALCONY! THAT'S CONTEMPT OF COURT!",
              durationFrames: 180,
            },
          ],
        },
      },
      {
        id: 'm15_s2_northern_dampener',
        objectiveText: "Confront White at the northern Prism dampener behind Judge Teal's bench",
        areaId: 'town_hall',
        x: 1460,
        y: 0,
        range: 135,
        promptText: 'Shut Down Northern Dampener',
        markerLabel: 'Northern Prism Dampener',
        accentColor: '#2563EB',
        scene: {
          id: 'm15_step2_dampener',
          episodeLabel: 'ACT III · MISSION 15/30',
          sceneTitle: 'Grid Feed Shutoff',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -115, facing: 1, mood: 'intense', gesture: 'rulebook_point' },
            { id: 'white', offsetX: 95, facing: -1, mood: 'smug', gesture: 'composed_back' },
            { id: 'teal', offsetX: -20, facing: 1, mood: 'intense' },
            { id: 'green', offsetX: -200, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'smug',
              'White rests one gloved hand on the crackling Town Hall mains breaker switch.',
              'Too slow, rulebook. One flip locks Town Hall mains onto my Civic Square hub for good.',
              {
                fx: 'violet_sparks',
                cameraZoom: 1.24,
                cameraPanOffsetX: 28,
                actorStates: {
                  white: { pose: 'laugh_cackle' },
                  blue: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'teal',
              'angry',
              'intense',
              'Judge Teal points his gavel squarely at White’s breaker.',
              "NOT ON MY ELECTRIC BILL! Bailiff—or whoever's wearing blue—unplug him!",
              {
                popup: 'anger',
                cameraShake: 6,
                hitStopFrames: 4,
                impactCallout: { text: 'GUILTY!', color: '#14B8A6', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  teal: { pose: 'point_accuse', hop: true },
                  green: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'blue',
              'angry',
              'intense',
              'Blue lunges in and knocks White’s hand clear of the Town Hall grid conduit.',
              'Court is in session, White! Step away from the mains breaker!',
              {
                fx: 'shockwave',
                cameraShake: 7,
                cameraZoom: 1.3,
                hitStopFrames: 4,
                impactCallout: { text: 'CLANG!', color: '#2563EB', accentColor: '#FACC15', scale: 1.08 },
                actorStates: {
                  blue: { offsetX: -35, moveStyle: 'dash', pose: 'clash_lunge' },
                  white: {
                    knockbackX: 46,
                    launchVy: -4.4,
                    pose: 'recoil',
                    reaction: 'recoil_step',
                  },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'white',
          arenaTheme: 'town_hall',
          matchModifier: 'hyper_flow',
        },
        postSparScene: {
          id: 'm15_post_spar',
          episodeLabel: 'ACT III · MISSION 15/30',
          sceneTitle: 'Forced onto the Desert Line',
          cameraZoom: 1.2,
          actors: [
            { id: 'blue', offsetX: -85, facing: 1, mood: 'happy', gesture: 'rulebook_point' },
            { id: 'white', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
            { id: 'green', offsetX: -175, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'annoyed',
              'White flicks a violet flare as the Town Hall breaker drops and darts out the side door.',
              'Keep your mains. My Sandy Desert line feeds Civic Square—and my reserve battery backs it up.',
              {
                fx: 'violet_sparks',
                cameraPanOffsetX: 42,
                actorStates: {
                  white: {
                    exit: 'dash_right',
                    callout: { text: 'WHOOSH!', color: '#E2E8F0', offsetY: -132, scale: 0.92 },
                  },
                  blue: { pose: 'cross_arms', mood: 'happy' },
                },
              }
            ),
            beat(
              'blue',
              'excited',
              'happy',
              'Blue locks the Town Hall grid shutoff and notes the sudden load shift on his clipboard.',
              'Town Hall grid feed cut! The Civic Square hub just switched to the Sandy Desert line!',
              {
                gesture: 'rulebook_point',
                cameraPanOffsetX: -18,
                actorStates: {
                  blue: { pose: 'point_accuse', hop: true },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'happy',
              'Green nods grimly, catching White’s mention of the reserve battery.',
              'If Black and Red sever that desert line, White only has his reserve battery left.',
              {
                gesture: 'hands_on_hips',
                actorStates: {
                  green: { pose: 'idle', mood: 'happy' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 16 — "TWO AGAINST THE DUNES" (BLACK) ────────────────────────────
  {
    id: 'm16_two_against_the_dunes',
    missionNumber: 16,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'Two Against the Dunes',
    subtitle: "Sandy Desert · Black & Red's Perimeter Truce",
    leadFighterId: 'black',
    startAreaId: 'sandy_desert',
    startSpawn: { x: 520, y: 0, facing: 1 },
    openingScene: {
      id: 'm16_opening',
      episodeLabel: 'ACT III · MISSION 16/30',
      sceneTitle: 'Two Against the Dunes',
      cameraZoom: 1.2,
      actors: [
        { id: 'black', offsetX: -115, facing: 1, mood: 'annoyed', gesture: 'orb_twirl' },
        {
          id: 'red',
          offsetX: 65,
          facing: -1,
          mood: 'intense',
          gesture: 'crimson_flare',
          initialEntranceMode: 'side_dash',
        },
      ],
      beats: [
        beat(
          'black',
          'neutral',
          'annoyed',
          'Black shakes sand out of his trainers while Red skids up beside him.',
          'Temporary truce only, Red. You draw fire, I cut the desert generator feed.',
          {
            gesture: 'orb_twirl',
            cameraPanOffsetX: -32,
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "Green actually got everyone pulling the same rope. Stay sharp and cover my flank.",
                house_strained: "Everyone's still snapping after that messy meeting. Just keep your sparks off me.",
              },
            },
            actorStates: {
              black: { pose: 'cross_arms' },
              red: {
                pose: 'battle_stance',
                callout: { text: 'SKID!', color: '#EF4444', offsetY: -130, scale: 0.92 },
              },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise crackles over the desert ridge scanner with violet interference.',
          'Town Hall mains are off—White’s underground desert cable is running red-hot to Civic Square!',
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            fx: 'violet_sparks',
            popup: 'alert',
            actorStates: {
              black: { reaction: 'head_turn' },
              red: { hop: true, pose: 'laugh_cackle' },
            },
          }
        ),
        beat(
          'red',
          'angry',
          'intense',
          'Red rockets east across the sand, crimson heat shimmering off his fists.',
          "No babysitter needed! Last one to White's outer pylons eats desert dust!",
          {
            gesture: 'crimson_flare',
            fx: 'crimson_flare',
            cameraShake: 5,
            cameraPanOffsetX: 38,
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "Fine—one coordinated desert breach! Try to keep up to White's outer pylons!",
                house_strained: "Nobody's giving me orders out here! I'm smashing those pylons my way!",
              },
            },
            actorStates: {
              black: { offsetX: -55, moveStyle: 'walk', pose: 'facepalm' },
              red: { exit: 'dash_right', callout: { text: 'WHOOSH!', color: '#EF4444', offsetY: -132, scale: 0.94 } },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm16_s1_perimeter_breach',
        objectiveText: "Breach White's desert generator perimeter with Red out in the outer dunes",
        areaId: 'sandy_desert',
        x: 2140,
        y: 0,
        range: 135,
        promptText: 'Breach Desert Perimeter',
        markerLabel: 'Perimeter Ridge',
        accentColor: '#1E293B',
        optionalObjectives: [
          {
            id: 'm16_opt_inspect_desert_conduit',
            label: 'Check the buried underground power line',
            areaId: 'sandy_desert',
            x: 1380,
            y: 0,
            range: 115,
            promptText: 'Inspect Desert Cable',
            markerLabel: 'Desert Power Cable',
            accentColor: '#38BDF8',
            completionToast: 'Tracked the buried desert line running straight toward Civic Square.',
            setsMissionFlags: { m16_checked_conduit: true },
            scene: {
              id: 'm16_opt_conduit_scene',
              episodeLabel: 'ACT III · OPTIONAL CLUE',
              sceneTitle: 'Underground Desert Feed',
              cameraZoom: 1.2,
              actors: [
                { id: 'black', offsetX: -45, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
              ],
              beats: [
                beat(
                  'black',
                  'smug',
                  'focused',
                  'Black nudges a humming copper conduit half-buried beneath the dune ridge.',
                  'Straight from the desert generator to Civic Square. Cut this and White runs on fumes.',
                  { gesture: 'orb_twirl' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm16_step1_breach',
          episodeLabel: 'ACT III · MISSION 16/30',
          sceneTitle: 'Desert Perimeter Gamble',
          cameraZoom: 1.22,
          actors: [
            { id: 'black', offsetX: -120, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'red', offsetX: -10, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'white', offsetX: 185, facing: -1, mood: 'smug', startsOffstage: true },
          ],
          beats: [
            beat(
              'red',
              'excited',
              'intense',
              'Red crouches behind a jagged dune eyeing White’s humming violet pylons.',
              "There's the generator shield! Say the word and I'll blast that barricade into orbit!",
              {
                gesture: 'crimson_flare',
                fx: 'violet_sparks',
                cameraPanOffsetX: -24,
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Shield's right there, Black. Give the call—quiet cut or full blast?",
                    house_strained: "Don't tell me to wait again, Black! I can flatten that shield right now!",
                  },
                },
                actorStates: {
                  red: { pose: 'battle_stance', hop: true },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black eyes the buried power conduit snaking beneath the sandbank.',
              'Two ways past these pylons, Red. Quiet flank or loud fireworks—your call?',
              {
                gesture: 'orb_twirl',
                popup: 'question',
                cameraPanOffsetX: 10,
                actorStates: {
                  black: { pose: 'shrug' },
                  red: { reaction: 'lean_in' },
                },
                choices: [
                  {
                    id: 'stealth_breach',
                    label: 'Cut the buried desert conduit quietly',
                    sublabel: '2-beat flank choreography · Standard tactical duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Flank Breach',
                    responseBeat: beat(
                      'black',
                      'smug',
                      'focused',
                      'Black darts ahead and slices the buried violet cable with a crisp orb pulse.',
                      'Watch a professional. Zero noise, zero scorching, shield grid offline in two seconds.',
                      {
                        fx: 'static_flicker',
                        cameraPanOffsetX: 24,
                        actorStates: {
                          black: {
                            offsetX: 30,
                            moveStyle: 'dash',
                            pose: 'clash_lunge',
                            callout: { text: 'SNIP!', color: '#38BDF8', offsetY: -134, scale: 0.96 },
                          },
                          red: { pose: 'facepalm', mood: 'annoyed', offsetX: -95, moveStyle: 'walk' },
                        },
                      }
                    ),
                    followUpBeats: [
                      beat(
                        'white',
                        'smug',
                        'smug',
                        'White bursts from the dune shadow with a dry clap and crackling prism arcs.',
                        "Clever flank, Black. Pity my sensors still picked up Red's loud mouthbreathing.",
                        {
                          gesture: 'composed_back',
                          fx: 'violet_sparks',
                          cameraShake: 5,
                          cameraPanOffsetX: 46,
                          cameraZoom: 1.28,
                          hitStopFrames: 4,
                          impactCallout: { text: 'SNAP!', color: '#C084FC', accentColor: '#FACC15', scale: 1.04 },
                          actorStates: {
                            white: {
                              enter: 'side_dash',
                              offsetX: 165,
                              facing: -1,
                              moveStyle: 'dash',
                              pose: 'laugh_cackle',
                            },
                            black: { pose: 'battle_stance', reaction: 'double_take' },
                            red: { pose: 'rage_shake' },
                          },
                        }
                      ),
                    ],
                  },
                  {
                    id: 'red_breach',
                    label: 'Unleash Red straight through the barricade',
                    sublabel: '2-beat explosive breach · Prop Frenzy desert chaos',
                    tone: 'bold',
                    sparModifierOverride: 'prop_frenzy',
                    choiceOutcomeTag: 'Explosive Breach',
                    responseBeat: beat(
                      'red',
                      'excited',
                      'intense',
                      'Red rockets forward and obliterates the desert barricade in a crimson shockwave.',
                      'FINALLY SOMEONE SPEAKS MY LANGUAGE! CLEAR THE DUNES!',
                      {
                        gesture: 'crimson_flare',
                        fx: 'crimson_flare',
                        cameraShake: 8,
                        cameraPanOffsetX: 38,
                        hitStopFrames: 5,
                        impactCallout: { text: 'KABOOM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.14 },
                        actorStates: {
                          red: {
                            offsetX: 80,
                            moveStyle: 'dash',
                            pose: 'clash_lunge',
                            hop: true,
                          },
                          black: { pose: 'recoil', reaction: 'recoil_step', offsetX: -165, moveStyle: 'slide' },
                        },
                      }
                    ),
                    followUpBeats: [
                      beat(
                        'white',
                        'angry',
                        'intense',
                        'White drops from the ridge tower slamming into the sand amid flying debris.',
                        'Do you have any idea how long those desert pylons took to calibrate?!',
                        {
                          fx: 'shockwave',
                          cameraShake: 7,
                          cameraPanOffsetX: 42,
                          cameraZoom: 1.3,
                          hitStopFrames: 5,
                          impactCallout: { text: 'WHAM!', color: '#C084FC', accentColor: '#FACC15', scale: 1.1 },
                          actorStates: {
                            white: {
                              enter: 'drop_in',
                              offsetX: 170,
                              facing: -1,
                              slam: true,
                              pose: 'battle_stance',
                            },
                            black: { pose: 'battle_stance', offsetX: -45, moveStyle: 'run' },
                            red: { pose: 'laugh_cackle', offsetX: -125, moveStyle: 'slide' },
                          },
                        }
                      ),
                    ],
                  },
                ],
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'white',
          arenaTheme: 'sandy_desert',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm16_post_spar',
          episodeLabel: 'ACT III · MISSION 16/30',
          sceneTitle: 'Perimeter Cracked',
          cameraZoom: 1.2,
          actors: [
            { id: 'black', offsetX: -80, facing: 1, mood: 'smug', gesture: 'orb_twirl' },
            { id: 'red', offsetX: -175, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'white', offsetX: 120, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'annoyed',
              'White brushes sand from his sleeve and vanishes east across the ridge.',
              'Enjoy your little truce. The desert generator is still roaring toward Civic Square.',
              {
                fx: 'violet_sparks',
                cameraPanOffsetX: 44,
                actorStates: {
                  white: {
                    exit: 'dash_right',
                    callout: { text: 'WHOOSH!', color: '#E2E8F0', offsetY: -132, scale: 0.92 },
                  },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'red',
              'nervous',
              'intense',
              'Red clutches his chest as crimson sparks erupt uncontrollably from his shoulders.',
              "Gah! That pylon blast supercharged my feedback! I'm way too hot — back to the lab!",
              {
                fx: 'crimson_flare',
                popup: 'sparks',
                cameraShake: 5,
                impactCallout: { text: 'ZAP!', color: '#EF4444', accentColor: '#FACC15', scale: 0.98 },
                actorStates: {
                  red: { pose: 'shock_jolt', hop: true },
                  black: { pose: 'shrug', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'annoyed',
              'Black watches Red smoke like a kettle in the desert sun.',
              'Womp womp. Turquoise is going to love explaining why her lab smells like burnt toast.',
              {
                gesture: 'orb_twirl',
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Not bad, partner. Go vent at Turquoise's lab before you cook the dunes.",
                    house_strained: "Classic Red. Go cool off at Turquoise's lab before you wreck the whole ridge.",
                  },
                },
                actorStates: {
                  black: { pose: 'facepalm' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 17 — "CORE MELTDOWN" (RED) ──────────────────────────────────────
  {
    id: 'm17_core_meltdown',
    missionNumber: 17,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'Core Meltdown',
    subtitle: "Turquoise's Lab → White's Base Gates",
    leadFighterId: 'red',
    startAreaId: 'turquoises_lab',
    startSpawn: { x: 910, y: 0, facing: 1 },
    openingScene: {
      id: 'm17_opening',
      episodeLabel: 'ACT III · MISSION 17/30',
      sceneTitle: 'Core Meltdown',
      cameraZoom: 1.22,
      actors: [
        { id: 'red', offsetX: -95, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
        { id: 'turquoise', offsetX: 85, facing: -1, mood: 'nervous', gesture: 'intercom_wave' },
        { id: 'black', offsetX: -205, facing: 1, mood: 'smug', gesture: 'orb_twirl' },
      ],
      beats: [
        beat(
          'turquoise',
          'nervous',
          'nervous',
          'Turquoise leaps back as her workbench gauges peg straight into crimson.',
          "Red! Between that Dunes surge and the Arcade relay, you're at two hundred percent!",
          {
            fx: 'violet_sparks',
            popup: 'alert',
            cameraShake: 6,
            cameraPanOffsetX: 26,
            hitStopFrames: 4,
            impactCallout: { text: 'OVERLOAD!', color: '#EF4444', accentColor: '#FACC15', scale: 1.06 },
            actorStates: {
              turquoise: { pose: 'shock_jolt', reaction: 'recoil_step', offsetX: 130, moveStyle: 'slide' },
              red: { pose: 'rage_shake', hop: true },
            },
          }
        ),
        beat(
          'black',
          'smug',
          'smug',
          'Black leans deadpan against the lab doorframe well outside blast radius.',
          "Even my Jail Orb echo wasn't this loud. Maybe stop headbutting glowing desert pylons.",
          {
            gesture: 'orb_twirl',
            cameraPanOffsetX: -32,
            actorStates: {
              black: { pose: 'shrug' },
              red: { facing: -1, pose: 'point_accuse' },
            },
          }
        ),
        beat(
          'red',
          'angry',
          'intense',
          'Red flares brighter as sparks crackle across the lab terminal.',
          "Shut it! Open the vent, Turquoise—if I don't bleed this charge, I'm melting the wall!",
          {
            gesture: 'crimson_flare',
            fx: 'crimson_flare',
            cameraShake: 5,
            cameraZoom: 1.26,
            actorStates: {
              red: { facing: 1, offsetX: -25, moveStyle: 'dash', pose: 'battle_stance' },
              turquoise: { pose: 'point_accuse' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm17_s1_vent_containment',
        objectiveText: "Discharge the initial meltdown spike at Turquoise's Lab security terminal",
        areaId: 'turquoises_lab',
        x: 1490,
        y: 0,
        range: 135,
        promptText: 'Vent Meltdown Spike',
        markerLabel: 'Security Vent',
        accentColor: '#EF4444',
        optionalObjectives: [
          {
            id: 'm17_opt_check_lab_feed',
            label: 'Check the desert generator power screen',
            areaId: 'turquoises_lab',
            x: 1180,
            y: 0,
            range: 110,
            promptText: 'Inspect Generator Screen',
            markerLabel: 'Generator Screen',
            accentColor: '#38BDF8',
            completionToast: 'Confirmed overloading the desert generator isolates Civic Square.',
            setsMissionFlags: { m17_checked_feed: true },
            scene: {
              id: 'm17_opt_feed_scene',
              episodeLabel: 'ACT III · OPTIONAL CLUE',
              sceneTitle: 'Generator Overload Chart',
              cameraZoom: 1.2,
              actors: [
                { id: 'red', offsetX: -50, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
                { id: 'turquoise', offsetX: 55, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
              ],
              beats: [
                beat(
                  'turquoise',
                  'nervous',
                  'focused',
                  'Turquoise points at the red spike linking the desert generator to Civic Square.',
                  "Blow White's desert generator feed and Civic Square drops straight to reserve battery!",
                  { gesture: 'intercom_wave' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm17_step1_vent',
          episodeLabel: 'ACT III · MISSION 17/30',
          sceneTitle: 'Too Hot for the Lab',
          cameraZoom: 1.24,
          actors: [
            { id: 'red', offsetX: -40, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'turquoise', offsetX: 115, facing: -1, mood: 'nervous', gesture: 'intercom_wave' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red slams both palms onto the lab discharge terminal as white-hot arcs erupt.',
              'Dumping the whole spike now — HOLD ON, THE LAB VENT JUST JAMMED!',
              {
                fx: 'shockwave',
                cameraShake: 8,
                cameraZoom: 1.3,
                hitStopFrames: 5,
                impactCallout: { text: 'KRAAK!', color: '#EF4444', accentColor: '#FACC15', scale: 1.14 },
                actorStates: {
                  red: {
                    knockbackX: -52,
                    launchVy: -4.8,
                    slam: true,
                    pose: 'recoil',
                  },
                  turquoise: { pose: 'shock_jolt', reaction: 'recoil_step', offsetX: 165, moveStyle: 'slide' },
                },
              }
            ),
            beat(
              'turquoise',
              'nervous',
              'focused',
              'Turquoise points straight toward the desert exit doors through the smoke.',
              "Every relay from Town Hall to this bench is maxed! Run it into White's desert gates before it blows!",
              {
                popup: 'alert',
                cameraPanOffsetX: -24,
                actorStates: {
                  turquoise: { pose: 'point_accuse' },
                  red: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'Red grins through the sparks and bolts out toward the sandy dunes.',
              "Now THAT'S a proper payback run! Outta my way — heading straight for White's gates!",
              {
                fx: 'crimson_flare',
                cameraPanOffsetX: -48,
                actorStates: {
                  red: {
                    exit: 'dash_left',
                    callout: { text: 'BLAZE!', color: '#EF4444', accentColor: '#FACC15', offsetY: -134, scale: 1.04 },
                  },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm17_s2_base_gate_burnoff',
        objectiveText: "Intercept White outside Turquoise's Lab and chase him to White's Base gates",
        areaId: 'sandy_desert',
        x: 1760,
        y: 0,
        range: 145,
        promptText: 'Intercept White in the Dunes',
        markerLabel: 'Dunes Pursuit Start',
        accentColor: '#EF4444',
        scene: {
          id: 'm17_step2_gates',
          episodeLabel: 'ACT III · MISSION 17/30',
          sceneTitle: 'Meltdown at the Gates',
          cameraZoom: 1.24,
          actors: [
            {
              id: 'red',
              offsetX: -135,
              facing: 1,
              mood: 'intense',
              gesture: 'crimson_flare',
              initialEntranceMode: 'side_dash',
            },
            { id: 'white', offsetX: 105, facing: -1, mood: 'smug', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'red',
              'angry',
              'intense',
              'Red skids straight up to White’s dome hatch glowing like a desert flare.',
              "SPECIAL DELIVERY, WHITE! Brought back every spare Prism volt from the dunes — and they're furious!",
              {
                gesture: 'crimson_flare',
                fx: 'crimson_flare',
                cameraShake: 7,
                cameraPanOffsetX: -20,
                hitStopFrames: 4,
                impactCallout: { text: 'BOOM!', color: '#EF4444', accentColor: '#FACC15', scale: 1.12 },
                actorStates: {
                  red: { offsetX: -55, moveStyle: 'dash', pose: 'clash_lunge' },
                  white: { reaction: 'double_take', pose: 'shock_jolt' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'intense',
              'White throws up a shimmering prism wall as crimson feedback rattles the dome.',
              'You reckless lunatic! Discharge that on my gates and the emergency tether snaps back to town!',
              {
                fx: 'violet_sparks',
                cameraShake: 6,
                cameraPanOffsetX: 32,
                actorStates: {
                  white: { pose: 'battle_stance', offsetX: 75, moveStyle: 'slide' },
                  red: { pose: 'laugh_cackle' },
                },
              }
            ),
            beat(
              'red',
              'excited',
              'intense',
              'White vaults across the mesa toward his base gates as Red rockets straight after him.',
              "Run all you want, nerd — I survived the Dunes Ridge brawl and I'm burning this meltdown off NOW!",
              {
                fx: 'shockwave',
                cameraShake: 8,
                cameraZoom: 1.32,
                hitStopFrames: 5,
                impactCallout: { text: 'CLASH!', color: '#EF4444', accentColor: '#FACC15', scale: 1.14 },
                actorStates: {
                  red: { offsetX: -15, moveStyle: 'dash', pose: 'clash_lunge' },
                  white: {
                    knockbackX: 46,
                    launchVy: -4.2,
                    pose: 'recoil',
                    reaction: 'recoil_step',
                  },
                },
              }
            ),
          ],
        },
        chase: {
          id: 'm17_meltdown_gate_run',
          mode: 'pursuit',
          title: 'Desert Meltdown Pursuit',
          objectiveLabel: "Catch White before he seals the Base Gates",
          actorId: 'white',
          actorName: 'White',
          actorColor: '#E2E8F0',
          accentColor: '#EF4444',
          direction: 1,
          playerStartX: 1680,
          playerStartY: 0,
          actorStartX: 1960,
          actorStartY: 0,
          finishX: 3060,
          catchRadius: 88,
          timeLimitFrames: 1200,
          baseSpeed: 5.75,
          minSpeed: 4.55,
          maxSpeed: 6.45,
          routeHops: [
            { triggerX: 1835, jumpVy: -12.8 },
            { triggerX: 2265, jumpVy: -11.8, minY: -10 },
          ],
          banterCues: [
            {
              id: 'm17_chase_start',
              triggerProgress: 0,
              speakerId: 'red',
              speakerName: 'Red',
              speakerColor: '#E53935',
              line: 'Get back here, White! You skipped my limiter — eat the heat!',
              durationFrames: 180,
            },
            {
              id: 'm17_chase_mid',
              triggerProgress: 0.45,
              speakerId: 'white',
              speakerName: 'White',
              speakerColor: '#94A3B8',
              line: 'Stay off my desert mesas — my dome relays are not your heatsink!',
              durationFrames: 180,
            },
            {
              id: 'm17_chase_end',
              triggerProgress: 0.78,
              speakerId: 'red',
              speakerName: 'Red',
              speakerColor: '#E53935',
              line: 'Too hot to stop! Catching you right at the Base Gates!',
              durationFrames: 180,
            },
          ],
        },
        postChaseScene: {
          id: 'm17_post_spar',
          episodeLabel: 'ACT III · MISSION 17/30',
          sceneTitle: 'Desert Feed Severed',
          cameraZoom: 1.2,
          actors: [
            { id: 'red', offsetX: -85, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'white', offsetX: 95, facing: -1, mood: 'intense', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'red',
              'excited',
              'happy',
              'Red exhales desert steam as White’s generator feed blows out in a violet surge.',
              "Hoo! Desert line's toast! Wait—why is Civic Square glowing like a giant lava lamp?!",
              {
                fx: 'shockwave',
                cameraShake: 6,
                actorStates: {
                  red: { pose: 'shrug' },
                  white: { pose: 'laugh_cackle' },
                },
              }
            ),
            beat(
              'white',
              'smug',
              'smug',
              'White watches the Civic Square spire ignite on reserve power across the horizon.',
              'You severed the desert line, Red—so I am firing the Prism Core on full reserve battery!',
              {
                fx: 'violet_sparks',
                cameraPanOffsetX: -36,
                impactCallout: { text: 'ZAP!', color: '#C084FC', accentColor: '#FACC15', scale: 1.04 },
                actorStates: {
                  white: { exit: 'dash_left', callout: { text: 'WARP!', color: '#C084FC', offsetY: -136, scale: 0.98 } },
                  red: { pose: 'shock_jolt', reaction: 'double_take' },
                },
              }
            ),
            beat(
              'red',
              'nervous',
              'nervous',
              'Red gulps as the western horizon blazes bright violet above Civic Square.',
              "Uh-oh... White's cornered at Civic Square with everything left in the tank! Green's up!",
              {
                popup: 'sweat',
                actorStates: {
                  red: { pose: 'facepalm', hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // ── MISSION 18 — "FULL-SPECTRUM FINALE" (GREEN · CAMPAIGN CLIMAX) ───────────
  {
    id: 'm18_full_spectrum_finale',
    missionNumber: 18,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 3,
    title: 'Full-Spectrum Finale',
    subtitle: "Town Centre Prism Core → Green's House Roof",
    leadFighterId: 'green',
    startAreaId: 'town_centre',
    startSpawn: { x: 2660, y: 0, facing: 1 },
    openingScene: {
      id: 'm18_opening',
      episodeLabel: 'ACT III · FINALE 18/30',
      sceneTitle: 'Full-Spectrum Finale',
      cameraZoom: 1.18,
      actors: [
        { id: 'green', offsetX: -215, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: -110, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'orange', offsetX: -5, facing: 1, mood: 'nervous', gesture: 'nervous_bounce' },
        { id: 'black', offsetX: 100, facing: -1, mood: 'focused', gesture: 'orb_twirl' },
        { id: 'red', offsetX: 205, facing: -1, mood: 'intense', initialEntranceMode: 'side_dash' },
      ],
      beats: [
        beat(
          'green',
          'angry',
          'intense',
          'Green glares up at the blazing Prism Core drawing its final reserve charge over Civic Square.',
          'Town Hall mains are off, desert line is fried—White is running the Core on pure reserve!',
          {
            gesture: 'hands_on_hips',
            fx: 'violet_sparks',
            popup: 'anger',
            cameraPanOffsetX: -30,
            actorStates: {
              green: { pose: 'point_accuse' },
              red: {
                pose: 'shrug',
                callout: { text: 'SKID!', color: '#EF4444', offsetY: -130, scale: 0.9 },
              },
            },
          }
        ),
        beat(
          'orange',
          'nervous',
          'nervous',
          'Orange points frantically west down the high street past the arcade.',
          "WORSE! Landlord Olive just marched past Silver's Waffle Stand carrying an enormous ladder!",
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            cameraShake: 5,
            actorStates: {
              orange: { hop: true, pose: 'shock_jolt' },
              green: { pose: 'shock_jolt', reaction: 'double_take' },
              blue: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'black',
          'smug',
          'focused',
          'Black spins his quiet Jail Orb deadpan while Blue snaps his Guidelines open.',
          "We cut his mains, his relays, and his desert feed—we are NOT losing to a landlord's ladder.",
          {
            gesture: 'orb_twirl',
            cameraPanOffsetX: 18,
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "United house, zero distractions—everyone hit their mark. Let's end this cleanly.",
                house_strained: "We argued half the week, sure, but nobody wrecks our town except us. Move in.",
              },
            },
            actorStates: {
              blue: { pose: 'point_accuse' },
              black: { pose: 'battle_stance' },
            },
          }
        ),
        beat(
          'green',
          'excited',
          'intense',
          'Green steps ahead of all five Colourites with fierce eldest-housemate resolve.',
          "This ends in Civic Square! Let's smash White's Prism Core before Olive climbs our roof!",
          {
            fx: 'shockwave',
            cameraZoom: 1.24,
            lineByFlag: {
              key: 'm13_house_stance',
              variants: {
                house_united: "Together on three! Let's shatter White's Prism Core and get home before Olive!",
                house_strained: "Settle the arguments later—right now we shatter that Prism Core together!",
              },
            },
            actorStates: {
              green: { offsetX: -115, moveStyle: 'run', pose: 'battle_stance' },
              red: { pose: 'battle_stance' },
              orange: { hop: true },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm18_s1_prism_core_climax',
        objectiveText: "Confront White's Full-Spectrum Prism Core in eastern Town Centre before Olive checks the roof",
        areaId: 'town_centre',
        x: 3480,
        y: 0,
        range: 145,
        promptText: 'Shut Down the Prism Core',
        markerLabel: 'Prism Core Array',
        accentColor: '#9333EA',
        scene: {
          id: 'm18_step1_boss',
          episodeLabel: 'ACT III · FINALE 18/30',
          sceneTitle: 'Full-Spectrum Prism Core',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -140, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -215, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'black', offsetX: -65, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'red', offsetX: 10, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
            { id: 'orange', offsetX: -275, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'white', offsetX: 165, facing: -1, mood: 'smug', startsOffstage: true },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'intense',
              'White descends from the violet Prism Core beam, slamming down with full-spectrum lightning.',
              'Welcome to the grand finale, Green! Every recorded signature and reserve volt—mine!',
              {
                gesture: 'composed_back',
                fx: 'shockwave',
                cameraShake: 9,
                cameraPanOffsetX: 38,
                hitStopFrames: 5,
                impactCallout: { text: 'OVERDRIVE!', color: '#C084FC', accentColor: '#FACC15', scale: 1.18 },
                actorStates: {
                  white: {
                    enter: 'drop_in',
                    offsetX: 155,
                    facing: -1,
                    slam: true,
                    pose: 'laugh_cackle',
                  },
                  green: { pose: 'battle_stance' },
                  black: { reaction: 'recoil_step' },
                  red: { pose: 'rage_shake' },
                },
              }
            ),
            beat(
              'green',
              'angry',
              'intense',
              'Green squares up as the Prism Core arcs dangerously over Civic Square.',
              'This ends right now, White! Team — how are we cracking that Full-Spectrum Core?',
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                cameraPanOffsetX: -18,
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Just like we practised, everyone! How are we cracking White's Prism Core?",
                    house_strained: "No more second-guessing—pick our opening and smash that Prism Core!",
                  },
                },
                actorStates: {
                  green: { pose: 'point_accuse' },
                  blue: { reaction: 'lean_in' },
                },
                choices: [
                  {
                    id: 'team_formation',
                    label: "Lock Turquoise's relays & Blue's shield!",
                    sublabel: '2-beat all-cast shield · Standard Phase 2 Boss Duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'All-Cast Shield',
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'focused',
                      'Blue and Black ground the plaza relays into a crisp shield while Green steps front.',
                      "Relays grounded, Guidelines locked! Black's orb holds the beam—Green, finish him!",
                      {
                        gesture: 'rulebook_point',
                        fx: 'shockwave',
                        cameraShake: 5,
                        cameraPanOffsetX: -24,
                        impactCallout: { text: 'SHIELD!', color: '#2563EB', accentColor: '#FACC15', scale: 1.04 },
                        actorStates: {
                          blue: { offsetX: -125, moveStyle: 'dash', pose: 'battle_stance' },
                          black: { offsetX: -45, moveStyle: 'walk', pose: 'battle_stance' },
                          green: { offsetX: 15, moveStyle: 'run', pose: 'clash_lunge' },
                        },
                      }
                    ),
                    followUpBeats: [
                      beat(
                        'white',
                        'angry',
                        'intense',
                        'White snarls and cranks the Prism Core straight into screaming Phase 2 resonance.',
                        'Adorable teamwork! Let us see your Guidelines survive Full-Spectrum Overdrive!',
                        {
                          fx: 'violet_sparks',
                          cameraShake: 7,
                          cameraZoom: 1.32,
                          cameraPanOffsetX: 34,
                          hitStopFrames: 4,
                          impactCallout: { text: 'ZAP!', color: '#C084FC', accentColor: '#FACC15', scale: 1.1 },
                          actorStates: {
                            white: { pose: 'battle_stance' },
                            green: { pose: 'battle_stance' },
                          },
                        }
                      ),
                    ],
                  },
                  {
                    id: 'overdrive_rush',
                    label: "Route 16 + Dunes blitz — overload White's Core!",
                    sublabel: '2-beat blitz charge · Hyper Flow Phase 2 Boss Duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Full-Spectrum Blitz',
                    responseBeat: beat(
                      'red',
                      'excited',
                      'intense',
                      'Red and Orange rocket past Green in a blazing double blitz that cracks White’s aura.',
                      "ROUTE 16 SPEED MEETS DESERT MELTDOWN! ORANGE, HIGH ROAD — I'VE GOT THE LOW ROAD!",
                      {
                        gesture: 'crimson_flare',
                        fx: 'crimson_flare',
                        cameraShake: 7,
                        cameraPanOffsetX: 30,
                        hitStopFrames: 4,
                        impactCallout: { text: 'BLITZ!', color: '#EF4444', accentColor: '#FACC15', scale: 1.12 },
                        actorStates: {
                          red: { offsetX: 65, moveStyle: 'dash', pose: 'clash_lunge' },
                          orange: { offsetX: -20, moveStyle: 'dash', hop: true, pose: 'run' },
                          white: { knockbackX: 28, pose: 'recoil', reaction: 'double_take' },
                        },
                      }
                    ),
                    followUpBeats: [
                      beat(
                        'green',
                        'excited',
                        'intense',
                        'Green vaults straight through the breach into a dead-centre clash with White.',
                        "Shield's cracked wide open! Full-Spectrum Finale — time to unplug the Spectrum Leak!",
                        {
                          fx: 'shockwave',
                          cameraShake: 8,
                          cameraZoom: 1.32,
                          hitStopFrames: 5,
                          impactCallout: { text: 'CLASH!', color: '#32CD32', accentColor: '#FACC15', scale: 1.14 },
                          actorStates: {
                            green: { offsetX: 45, moveStyle: 'dash', pose: 'clash_lunge' },
                            white: { pose: 'battle_stance' },
                          },
                        }
                      ),
                    ],
                  },
                ],
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'white',
          arenaTheme: 'town_centre',
          isBoss: true,
          bossPhase2Enabled: true,
          bossTitle: 'FULL-SPECTRUM PRISM CORE',
          bossHpMult: 1.45,
          bossDamageMult: 1.25,
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm18_post_spar',
          episodeLabel: 'ACT III · FINALE 18/30',
          sceneTitle: 'Green Shatters the Prism Core',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -85, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'white', offsetX: 110, facing: -1, mood: 'annoyed', gesture: 'none' },
            { id: 'blue', offsetX: -175, facing: 1, mood: 'happy', gesture: 'rulebook_point' },
            { id: 'black', offsetX: -245, facing: 1, mood: 'smug', gesture: 'orb_twirl' },
          ],
          beats: [
            beat(
              'green',
              'excited',
              'intense',
              'Green drives a decisive emerald blow straight through the Prism Core, shattering it to glass!',
              'No more stolen signatures, White—your Prism Core is DONE!',
              {
                fx: 'shockwave',
                cameraShake: 9,
                hitStopFrames: 5,
                impactCallout: { text: 'SHATTER!', color: '#00F08A', accentColor: '#FACC15', scale: 1.18 },
                actorStates: {
                  green: { offsetX: -20, moveStyle: 'dash', pose: 'clash_lunge', mood: 'happy' },
                  white: { knockbackX: 52, launchVy: -3.8, pose: 'recoil' },
                },
              }
            ),
            beat(
              'white',
              'nervous',
              'annoyed',
              'White slips back into the drifting smoke and vanishes past the plaza edge without a trace.',
              'Shattered the Core... impressive, Green. Do not assume this settles our ledger.',
              {
                fx: 'violet_sparks',
                cameraPanOffsetX: 46,
                actorStates: {
                  white: {
                    exit: 'dash_right',
                    callout: { text: 'VANISH!', color: '#E2E8F0', offsetY: -134, scale: 0.94 },
                  },
                  blue: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'blue',
              'excited',
              'happy',
              'Blue checks Turquoise’s scanner as the Civic Square hub powers down to a quiet hum.',
              'White vanished into the smoke—nobody knows where he went. Still, every relay reads zero!',
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { hop: true, pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'green',
              'nervous',
              'nervous',
              'Green glances down Oak Lane as Red peels off toward the dunes on his own.',
              "WAIT—Landlord Olive's on our lawn! Red's already bolted—everyone back to the house NOW!",
              {
                popup: 'alert',
                cameraShake: 5,
                cameraPanOffsetX: -40,
                actorStates: {
                  green: {
                    exit: 'dash_left',
                    callout: { text: 'SPRINT!', color: '#32CD32', accentColor: '#FACC15', offsetY: -134, scale: 1.04 },
                  },
                  blue: { exit: 'dash_left' },
                  black: { pose: 'shrug' },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm18_s2_roof_inspection_epilogue',
        objectiveText: "Dash back to Green's Living Room to celebrate with the whole household",
        areaId: 'greens_living_room',
        x: 680,
        y: 0,
        range: 145,
        promptText: 'Join the Household Celebration',
        markerLabel: 'Household Celebration',
        accentColor: '#00F08A',
        scene: {
          id: 'm18_step2_epilogue',
          episodeLabel: 'ACT III · EPILOGUE 18/30',
          sceneTitle: 'All Eleven Under One Roof',
          cameraZoom: 1.06,
          actors: [
            { id: 'rose', offsetX: -335, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'purple', offsetX: -275, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'pink', offsetX: -215, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'yellow', offsetX: -155, facing: 1, mood: 'happy', gesture: 'none' },
            { id: 'green', offsetX: -90, facing: 1, mood: 'nervous', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -25, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'orange', offsetX: 45, facing: -1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'black', offsetX: 110, facing: -1, mood: 'smug', gesture: 'orb_twirl' },
            { id: 'cyan', offsetX: 175, facing: -1, mood: 'happy', gesture: 'none' },
            { id: 'gold', offsetX: 235, facing: -1, mood: 'happy', gesture: 'none' },
            { id: 'magenta', offsetX: 295, facing: -1, mood: 'happy', gesture: 'none' },
          ],
          beats: [
            beat(
              'green',
              'nervous',
              'nervous',
              'All eleven housemates freeze innocently on the rug as a loose shingle drops onto the sofa.',
              'Act natural! Olive just left the front path—nobody look at the ceiling!',
              {
                gesture: 'hands_on_hips',
                popup: 'sweat',
                cameraShake: 4,
                cameraPanOffsetX: -20,
                impactCallout: { text: 'PLOP!', color: '#F59E0B', accentColor: '#14151C', scale: 0.96 },
                actorStates: {
                  green: { pose: 'shock_jolt' },
                  orange: { hop: true, pose: 'land_crouch' },
                },
              }
            ),
            beat(
              'yellow',
              'excited',
              'happy',
              'Yellow peeks out the blinds beside Rose, Purple, and Pink, grinning from ear to ear.',
              'All clear! Olive blamed giant seagulls, packed her ladder, and knocked ten quid off rent!',
              {
                cameraPanOffsetX: -18,
                actorStates: {
                  yellow: { hop: true, pose: 'point_accuse' },
                  rose: { hop: true, mood: 'happy' },
                  purple: { pose: 'shrug', mood: 'happy' },
                  pink: { hop: true, mood: 'happy' },
                  magenta: { pose: 'idle', mood: 'happy' },
                  green: { mood: 'happy', pose: 'idle' },
                },
              }
            ),
            beat(
              'blue',
              'excited',
              'happy',
              'Cyan high-fives Gold while Blue stamps his Guidelines shut across the packed living room.',
              'School and Arcade are back to normal, Prism Core shattered! Subsection Nine grants us a quiet week!',
              {
                gesture: 'rulebook_point',
                cameraPanOffsetX: 16,
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Sticking together paid off! Every Colourite under this roof earned a quiet weekend!",
                    house_strained: "Even after our rough meeting, we pulled through. Let's actually keep the peace now.",
                  },
                },
                actorStates: {
                  blue: { pose: 'point_accuse' },
                  cyan: { hop: true },
                  gold: { hop: true, mood: 'happy' },
                  green: { mood: 'happy', pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'smug',
              'Black tosses his dark orb once as Pink, Purple, and Magenta laugh beside the sofa.',
              'No glowing fuses, no courtroom chases, and rent is paid. Not a bad week for eleven of us.',
              {
                gesture: 'orb_twirl',
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: "Solid leadership, Green. Eleven Colourites, zero broken walls—I'm calling that a win.",
                    house_strained: "We survived White and each other. Give the whiteboard a rest until next Tuesday, Green.",
                  },
                },
                actorStates: {
                  black: { pose: 'shrug' },
                  green: { pose: 'facepalm', mood: 'happy' },
                  pink: { hop: true },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange leaps high into the air as all eleven housemates erupt in cheers!',
              "WE DID IT!! WAFFLES AT SILVER'S ON GREEN — AND ZERO MATHS TOMORROW!!",
              {
                fx: 'shockwave',
                cameraZoom: 1.14,
                impactCallout: { text: 'VICTORY!', color: '#00F08A', accentColor: '#FACC15', scale: 1.16 },
                actorStates: {
                  orange: { hop: true, pose: 'laugh_cackle' },
                  green: { pose: 'laugh_cackle', mood: 'happy' },
                  blue: { hop: true },
                  yellow: { hop: true },
                  pink: { hop: true },
                  cyan: { hop: true },
                  gold: { hop: true },
                  purple: { hop: true },
                  rose: { hop: true },
                  magenta: { hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
    postCreditsAreaId: 'forest_deep_woods',
    postCreditsAnchorX: 1050,
    postCreditsAnchorY: 0,
    postCreditsScene: {
      id: 'm18_post_credits_forest_relay',
      episodeLabel: 'ACT III · POST-CREDITS',
      sceneTitle: 'Minutes Earlier · Forest Backup Relay',
      cameraZoom: 1.24,
      hidePlayerAvatar: true,
      actors: [
        { id: 'grey', offsetX: 0, facing: 1, mood: 'focused', gesture: 'none' },
      ],
      beats: [
        beat(
          'grey',
          'neutral',
          'focused',
          'Minutes before the Prism Core shatters, Grey kneels alone beside the hidden Forest backup relay.',
          'Civic Square is already overloading... White never did respect a proper backup.',
          {
            fx: 'static_flicker',
            cameraPanOffsetX: 12,
            actorStates: {
              grey: { pose: 'idle', mood: 'focused' },
            },
          }
        ),
        beat(
          'grey',
          'smug',
          'focused',
          'Grey plugs a slate drive into the Forest backup relay as recorded signatures stream past.',
          'Every Colourite power signature White recorded—plus every hub access code—copied clean.',
          {
            fx: 'violet_sparks',
            cameraZoom: 1.28,
            impactCallout: { text: 'COPIED!', color: '#94A3B8', accentColor: '#0F172A', scale: 0.96 },
            actorStates: {
              grey: { pose: 'point_accuse', mood: 'smug' },
            },
          }
        ),
        beat(
          'grey',
          'neutral',
          'focused',
          'A distant boom echoes from Civic Square; the Forest relay dims as Grey slips into the pines.',
          'Let them celebrate. Next time the lights go out, nobody will be testing on anyone else.',
          {
            cameraPanOffsetX: 38,
            actorStates: {
              grey: {
                exit: 'flee_right',
                mood: 'focused',
              },
            },
          }
        ),
      ],
    },
  },
];
