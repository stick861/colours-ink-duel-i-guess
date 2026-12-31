import { StoryMissionDefinition, StoryMissionRegistryEntry } from '../../types';
import { beat, TOTAL_CAMPAIGN_MISSIONS } from '../beat';

/**
 * Act V — True Colours (Missions 25–30)
 * Final act of COLOURS: Ink Duel — The Spectrum Leak.
 */
export const ACT_5_MISSIONS: StoryMissionDefinition[] = [
  // =========================================================================
  // MISSION 25 — WHEN THE COLOURS FADE (Lead: Green)
  // =========================================================================
  {
    id: 'm25_when_colours_fade',
    missionNumber: 25,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: 'When the Colours Fade',
    subtitle: "Green's Living Room → Basement → Front Yard · Dead Air Aftermath",
    leadFighterId: 'green',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 640, y: 0, facing: 1 },
    openingScene: {
      id: 'm25_opening',
      episodeLabel: 'ACT V · MISSION 25/30',
      sceneTitle: 'When the Colours Fade',
      cameraZoom: 1.18,
      actors: [
        { id: 'green', offsetX: -145, facing: 1, mood: 'nervous', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: -55, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'orange', offsetX: 35, facing: -1, mood: 'happy', gesture: 'nervous_bounce' },
        { id: 'black', offsetX: 115, facing: -1, mood: 'annoyed', gesture: 'none' },
        { id: 'white', offsetX: 205, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
      ],
      beats: [
        beat(
          'green',
          'angry',
          'nervous',
          'Green paces beside the sofa flexing dampened fists as grey static coats the window.',
          'My super-strength feels like wet cardboard, the kettle is cold, and WHITE is standing on my carpet!',
          {
            gesture: 'hands_on_hips',
            popup: 'anger',
            fx: 'static_flicker',
            cameraShake: 3,
            actorStates: {
              green: { offsetX: -115, moveStyle: 'walk', pose: 'rage_shake' },
              blue: { reaction: 'lean_in' },
              white: { pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'annoyed',
          'White glides onto the rug with folded arms and bruised pride.',
          "Your carpet is atrocious, Green, and Grey locked my powers out too—truce or we both lose.",
          {
            gesture: 'composed_back',
            lineByFlag: {
              key: 'm24_climax_stance',
              variants: {
                reluctant_warning:
                  "I told Turquoise to warn you before Civic Square fell, Green. Now let's dismantle Grey's little empire.",
                solo_seizure:
                  "Fine—trying to seize Civic Square alone backfired. Grey outplayed us both, so listen to my schematic.",
              },
            },
            actorStates: {
              white: { offsetX: 160, moveStyle: 'slide', pose: 'point_accuse' },
              black: { offsetX: 95, moveStyle: 'slide', reaction: 'double_take' },
              green: { pose: 'battle_stance' },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise crackles through the kitchen-counter radio over heavy grey static.',
          "I'm shielded inside my lab! Every recorded Colourite power is throttled—only Orange's blank signal stayed bright!",
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            actorStates: {
              orange: { offsetX: 10, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
              blue: { offsetX: -75, moveStyle: 'walk', reaction: 'lean_in' },
              white: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange zips toward the basement door, grinning with zero static around him.',
          'No powers means Dead Air has nothing to lock onto! Give me the basement coils—I can still carry them!',
          {
            gesture: 'nervous_bounce',
            actorStates: {
              orange: { offsetX: -20, moveStyle: 'dash', hop: true, facing: -1 },
              green: { offsetX: -135, moveStyle: 'walk', pose: 'battle_stance', facing: 1 },
              blue: { pose: 'point_accuse', facing: 1 },
              black: { pose: 'cross_arms', facing: -1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm25_s1_house_basement_shield',
        objectiveText: "Collect Turquoise's insulated shielding coils from Green's Basement",
        areaId: 'greens_basement',
        x: 680,
        y: 0,
        range: 115,
        promptText: 'Collect Shield Coils',
        markerLabel: 'Basement Fuse Bench',
        accentColor: '#16A34A',
        optionalObjectives: [
          {
            id: 'm25_opt_living_room_radio',
            label: 'Check the living room emergency band radio',
            areaId: 'greens_living_room',
            x: 960,
            y: 0,
            range: 105,
            promptText: 'Tune Living Room Radio',
            markerLabel: 'Static Band Radio',
            accentColor: '#38BDF8',
            completionToast: 'Logged Grey’s dead-air relay cycling across Town Centre and School.',
            setsMissionFlags: { m25_checked_house_radio: true },
            scene: {
              id: 'm25_opt_radio_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Dead Air Coverage Map',
              cameraZoom: 1.2,
              actors: [
                { id: 'green', offsetX: -45, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'green',
                  'neutral',
                  'focused',
                  'Green tunes the tabletop receiver past a monotone slate hum coming from Civic Square.',
                  'Same dead-flat tone on every band—Civic Square’s main ring and the Forest backup are holding hands.',
                  { fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm25_step1_basement_plan',
          episodeLabel: 'ACT V · MISSION 25/30',
          sceneTitle: 'Shields Without Shortcuts',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -90, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'orange', offsetX: 85, facing: -1, mood: 'happy', gesture: 'nervous_bounce' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange hefts two copper shielding spools off the basement workbench without breaking stride.',
              'Got both spools! Still heavy—zero magic muscles here—just stubborn elbows and good trainers!',
              {
                actorStates: {
                  orange: { hop: true },
                  green: { pose: 'idle' },
                },
              }
            ),
            beat(
              'turquoise',
              'nervous',
              'intense',
              'Turquoise breaks cleanly through the newly shielded handheld receiver on the bench.',
              'Green! Grey just hooked COLOURS High’s PA speakers into Dead Air—students are stuck inside the foyer!',
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                fx: 'static_flicker',
                actorStates: {
                  green: { reaction: 'double_take' },
                },
              }
            ),
            beat(
              'green',
              'neutral',
              'focused',
              'Green steadies his breathing, rolling his shoulders even without his usual emerald surge.',
              'Powers or not, we are not leaving anyone stranded. How should we set the tone before stepping outside?',
              {
                gesture: 'hands_on_hips',
                popup: 'question',
                choices: [
                  {
                    id: 'm25_choice_rally_house',
                    label: 'Rally the whole house around pure teamwork and grit',
                    sublabel: 'Steady morale · Unites everyone behind the plan',
                    tone: 'calm',
                    choiceOutcomeTag: 'House Rallied',
                    setsStoryFlags: { m25_morale_call: 'house_rallied' },
                    responseBeat: beat(
                      'green',
                      'excited',
                      'happy',
                      'Green claps Orange on the shoulder with a determined grin.',
                      "Powers never made us who we are—backing each other up did. Let's settle terms with White outside!",
                      {
                        actorStates: {
                          green: { pose: 'point_accuse' },
                          orange: { hop: true },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm25_choice_trust_white',
                    label: "Use White's exact relay blueprints to strike fast",
                    sublabel: 'Ruthless precision · Targets Grey’s relays first',
                    tone: 'bold',
                    choiceOutcomeTag: 'White Blueprint',
                    setsStoryFlags: { m25_morale_call: 'white_blueprint' },
                    responseBeat: beat(
                      'green',
                      'angry',
                      'intense',
                      'Green grabs the copper pack and marches straight for the cellar stairs.',
                      "I don't have to like White to use his blueprints. One quick truce check outside, then we move!",
                      {
                        fx: 'shockwave',
                        cameraShake: 3,
                        actorStates: {
                          green: { pose: 'battle_stance', offsetX: -55, moveStyle: 'dash' },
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
        id: 'm25_s2_front_yard_drill',
        objectiveText: 'Set terms for the truce with White in Green’s Front Yard',
        areaId: 'greens_front_yard',
        x: 1120,
        y: 0,
        range: 120,
        promptText: 'Meet White Outside',
        markerLabel: 'Front Yard Truce',
        accentColor: '#94A3B8',
        scene: {
          id: 'm25_step2_white_drill',
          episodeLabel: 'ACT V · MISSION 25/30',
          sceneTitle: 'First Move: COLOURS High',
          cameraZoom: 1.22,
          actors: [
            { id: 'green', offsetX: -115, facing: 1, mood: 'focused', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -25, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'white', offsetX: 115, facing: -1, mood: 'intense', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'white',
              'smug',
              'intense',
              'White steps onto the front path, arms folded, studying Green without a spark of prism light.',
              "Before you charge into Grey's silence, prove you won't crumble the second your powers are gone.",
              {
                actorStates: {
                  white: { pose: 'cross_arms' },
                  green: { reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'intense',
              'Green steps squarely onto the gravel, locking eyes with White without flinching.',
              'I already smashed your Prism Core once, White. Hold the road, or wipe your shoes and leave!',
              {
                fx: 'shockwave',
                cameraZoom: 1.26,
                hitStopFrames: 4,
                impactCallout: { text: 'TRUCE!', color: '#16A34A', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  green: { offsetX: -75, moveStyle: 'walk', pose: 'point_accuse' },
                  white: { reaction: 'double_take', pose: 'idle' },
                },
              }
            ),
            beat(
              'white',
              'neutral',
              'focused',
              'White exhales, dusting his sleeve with rare, grudging respect.',
              'Fair enough, Green. I will guard the outer road while your lot shuts down the school PA box.',
              {
                actorStates: {
                  white: { pose: 'cross_arms' },
                  green: { pose: 'idle' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue adjusts his strap and points east toward the COLOURS High rooftops.',
              "I'll take COLOURS High. I know every corridor and exit door—I'll get the students out safely first.",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { offsetX: 25, moveStyle: 'walk', pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 26 — THE QUIET EXIT (Lead: Blue)
  // =========================================================================
  {
    id: 'm26_quiet_exit',
    missionNumber: 26,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: 'The Quiet Exit',
    subtitle: 'School Grounds → School Hallway · Evacuating COLOURS High',
    leadFighterId: 'blue',
    startAreaId: 'school_grounds',
    startSpawn: { x: 420, y: 0, facing: 1 },
    openingScene: {
      id: 'm26_opening',
      episodeLabel: 'ACT V · MISSION 26/30',
      sceneTitle: 'The Quiet Exit',
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -110, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'cyan', offsetX: 40, facing: -1, mood: 'nervous', gesture: 'none' },
        { id: 'gold', offsetX: 140, facing: -1, mood: 'nervous', gesture: 'none' },
      ],
      beats: [
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue checks the courtyard noticeboard as a dull slate hum echoes out of the school PA horns.',
          'Cyan, Gold—stay low behind the brick wall. Grey is pushing Dead Air straight through the school intercoms.',
          {
            gesture: 'rulebook_point',
            fx: 'static_flicker',
            lineByFlag: {
              key: 'm25_morale_call',
              variants: {
                house_rallied:
                  'Green rallied the whole house behind us—stay calm, Cyan and Gold, and we will clear the hallway cleanly.',
                white_blueprint:
                  "White's map pinpoints the exact PA jammer inside the foyer—stick close while I unplug it.",
              },
            },
            actorStates: {
              blue: { pose: 'point_accuse' },
              cyan: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'cyan',
          'nervous',
          'focused',
          'Cyan shakes out his running arms, frustrated as his mist fizzles to faint vapour.',
          "Half our track team got dizzy when the courtyard speakers buzzed! My mist won't form properly, Blue!",
          {
            actorStates: {
              cyan: { hop: true },
              gold: { pose: 'recoil' },
            },
          }
        ),
        beat(
          'turquoise',
          'neutral',
          'focused',
          'Turquoise’s shielded voice comes through Blue’s clipped pocket radio.',
          'Blue, the PA jammer sits beside the main hallway lockers. Unplug it and the side exits unlock automatically.',
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            actorStates: {
              blue: { pose: 'idle', facing: 1 },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm26_s1_hallway_relay_jam',
        objectiveText: 'Disable Grey’s PA jammer box inside the School Hallway',
        areaId: 'school_hallway',
        x: 1620,
        y: 0,
        range: 115,
        promptText: 'Inspect PA Jammer',
        markerLabel: 'Hallway PA Box',
        accentColor: '#2563EB',
        optionalObjectives: [
          {
            id: 'm26_opt_courtyard_speaker',
            label: 'Check the buzzing courtyard PA horn',
            areaId: 'school_grounds',
            x: 1180,
            y: 0,
            range: 105,
            promptText: 'Inspect PA Horn',
            markerLabel: 'Courtyard PA',
            accentColor: '#38BDF8',
            completionToast: 'Noted a wireless sync link tying COLOURS High to the Forest backup relay.',
            setsMissionFlags: { m26_checked_school_speaker: true },
            scene: {
              id: 'm26_opt_speaker_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Woodland Sync Link',
              cameraZoom: 1.2,
              actors: [
                { id: 'blue', offsetX: -40, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue jots the sync signal into his Guidelines notebook beneath the humming pole.',
                  'That sync pulse is bouncing straight from the Forest backup relay—Orange is going to need this note.',
                  { gesture: 'rulebook_point', fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm26_step1_hallway_splitter',
          episodeLabel: 'ACT V · MISSION 26/30',
          sceneTitle: 'Corridor Silence',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -95, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'teal', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'teal',
              'angry',
              'annoyed',
              'Judge Teal taps his clipboard sternly against the humming grey junction casing.',
              'Unauthorised wiring in MY hallway! Whoever Grey is, that is a £400 fine and zero biscuits!',
              {
                gesture: 'hands_on_hips',
                actorStates: {
                  teal: { pose: 'point_accuse' },
                  blue: { reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue unclips the brass housing carefully while the hallway lamps flicker steadier.',
              'Got the lead wire exposed, Judge Teal. Should I escort the students out first or short the PA box?',
              {
                gesture: 'rulebook_point',
                popup: 'question',
                choices: [
                  {
                    id: 'm26_choice_guide_students',
                    label: 'Unplug cleanly and guide every student out the quiet exit',
                    sublabel: 'Orderly evacuation · Standard School Gate duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Students Escorted',
                    setsStoryFlags: { m26_school_call: 'students_first' },
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'happy',
                      'Blue pulls the plug smoothly and waves Cyan and Gold cleanly toward the courtyard gate.',
                      'Corridor clear and nobody hurt. Now let’s check the front gate before someone picks a fight out there.',
                      {
                        actorStates: {
                          blue: { pose: 'idle' },
                          teal: { pose: 'cross_arms' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm26_choice_jam_pa',
                    label: 'Short the jammer with a surge to blind Grey’s monitor',
                    sublabel: 'Disrupts Grey’s feed · Prop Frenzy School Gate duel',
                    tone: 'bold',
                    sparModifierOverride: 'prop_frenzy',
                    choiceOutcomeTag: 'PA Overloaded',
                    setsStoryFlags: { m26_school_call: 'pa_overloaded' },
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'intense',
                      'Blue snaps the jumper pin shut, sending a clean static pop back up Grey’s line.',
                      'That cuts Grey’s school feed blind! Sorry about the locker rattle, Judge Teal—heading to the gate!',
                      {
                        fx: 'static_flicker',
                        cameraShake: 3,
                        actorStates: {
                          blue: { pose: 'point_accuse' },
                          teal: { reaction: 'double_take' },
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
        id: 'm26_s2_school_gate_stand',
        objectiveText: 'Calm Red down at the School Grounds east gate before he charges Civic Square alone',
        areaId: 'school_grounds',
        x: 2420,
        y: 0,
        range: 120,
        promptText: 'Stop Red at the Gate',
        markerLabel: 'School East Gate',
        accentColor: '#EF4444',
        scene: {
          id: 'm26_step2_red_gate',
          episodeLabel: 'ACT V · MISSION 26/30',
          sceneTitle: 'Spark Without Flame',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -110, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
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
              'Red skids across the courtyard gravel waving his dimmed fists in exasperation.',
              "Out of my way, Blue! Grey snuffed my flames too—I'm marching straight into Civic Square to smash his console!",
              {
                cameraShake: 4,
                popup: 'anger',
                actorStates: {
                  red: { pose: 'rage_shake', hop: true },
                  blue: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'blue',
              'neutral',
              'focused',
              'Blue steps squarely into Red’s path with steady eyes and an open guard.',
              "Charge Civic Square while the Forest backup relay is still live and you'll walk straight into a trap. Hear me out!",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { offsetX: -60, moveStyle: 'walk', pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'red',
              'angry',
              'intense',
              'Red drops into a low brawler stance, stubborn grin cracking through his frustration.',
              'Talk is cheap, rulebook! Hold me back right here without your telekinesis—then I’ll listen to your plan!',
              {
                fx: 'shockwave',
                cameraZoom: 1.28,
                hitStopFrames: 4,
                impactCallout: { text: 'HOLD!', color: '#2563EB', accentColor: '#FACC15', scale: 1.06 },
                actorStates: {
                  red: { offsetX: 45, moveStyle: 'dash', pose: 'battle_stance' },
                  blue: { pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'red',
          arenaTheme: 'school_grounds',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm26_post_spar',
          episodeLabel: 'ACT V · MISSION 26/30',
          sceneTitle: 'Only One Runner Fits',
          cameraZoom: 1.2,
          actors: [
            { id: 'blue', offsetX: -95, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'red', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'none' },
          ],
          beats: [
            beat(
              'red',
              'neutral',
              'annoyed',
              'Red catches his breath, rubbing his jaw with a reluctant grunt.',
              "Alright, alright—you've got guts even without floating rocks, clipboard. Spill the plan.",
              {
                actorStates: {
                  red: { pose: 'idle' },
                  blue: { pose: 'idle' },
                },
              }
            ),
            beat(
              'turquoise',
              'excited',
              'focused',
              'Turquoise’s shielded radio chimes cleanly with a live map of Deep Woodland Clearing.',
              'Blue! The Forest backup relay is choking the woods—only Orange has a blank signature that Dead Air cannot touch!',
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'alert',
                actorStates: {
                  blue: { pose: 'point_accuse' },
                  red: { reaction: 'double_take' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 27 — BLACKOUT SPRINT (Lead: Orange)
  // =========================================================================
  {
    id: 'm27_blackout_sprint',
    missionNumber: 27,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: 'Blackout Sprint',
    subtitle: 'Deep Woodland Clearing → Mossy Root Hollow · Physical Relay Run',
    leadFighterId: 'orange',
    startAreaId: 'forest_deep_woods',
    startSpawn: { x: 280, y: 0, facing: 1 },
    openingScene: {
      id: 'm27_opening',
      episodeLabel: 'ACT V · MISSION 27/30',
      sceneTitle: 'Blackout Sprint',
      cameraZoom: 1.2,
      actors: [
        { id: 'orange', offsetX: -85, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
      ],
      beats: [
        beat(
          'orange',
          'excited',
          'happy',
          'Orange stretches his ankles at the edge of Deep Woodland Clearing as grey static rolls over the ferns.',
          'Whoa—even thick Dead Air out here feels like plain breeze to me! Good thing zero powers comes in handy!',
          {
            gesture: 'nervous_bounce',
            fx: 'static_flicker',
            actorStates: {
              orange: { hop: true },
            },
          }
        ),
        beat(
          'turquoise',
          'nervous',
          'focused',
          'Turquoise calls in on Orange’s shielded collar radio while monitoring the woodland cables.',
          "Dead Air ignores you, Orange, NOT live copper coils—you are still zero-percent shockproof!",
          {
            delivery: 'radio',
            isIntercom: true,
            gesture: 'intercom_wave',
            popup: 'alert',
            lineByFlag: {
              key: 'm26_school_call',
              variants: {
                students_first:
                  'Blue cleared COLOURS High cleanly! Now cut Woodland Breakers 1, 2, 3 in order—and dodge the live coils!',
                pa_overloaded:
                  "Blue's PA surge blinded Grey's sensors for a minute! Hit Breakers 1, 2, 3 in order and dodge the live arcs!",
              },
            },
            actorStates: {
              orange: { reaction: 'double_take' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange grins, tapping the toe of his trainer against the mossy earth.',
          'Got it—amber glow means live juice, jump clean, pull 1-2-3 by hand! Time for a proper woodland sprint!',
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
        id: 'm27_s1_forest_manifold_sequence',
        objectiveText: 'Flip Woodland Backup Breakers 1 → 2 → 3 in order while dodging live conduit surges',
        areaId: 'forest_deep_woods',
        x: 2580,
        y: -28,
        range: 120,
        promptText: 'Trip Final Breaker',
        markerLabel: 'Forest Backup Breakers',
        accentColor: '#F59E0B',
        switchSequence: {
          id: 'm27_forest_backup_breakers',
          label: 'Forest Backup Breakers',
          promptPrefix: 'Pull',
          resetOnWrongOrder: true,
          nodes: [
            {
              id: 'm27_sw_1',
              orderIndex: 1,
              label: 'Woodland Breaker 1',
              x: 1120,
              y: 0,
              range: 105,
              accentColor: '#F59E0B',
            },
            {
              id: 'm27_sw_2',
              orderIndex: 2,
              label: 'Heartwood Breaker 2',
              x: 2140,
              y: -28,
              range: 105,
              accentColor: '#F59E0B',
            },
            {
              id: 'm27_sw_3',
              orderIndex: 3,
              label: 'Root-Line Breaker 3',
              x: 2580,
              y: -28,
              range: 105,
              accentColor: '#F59E0B',
            },
          ],
          hazards: [
            {
              id: 'm27_hz_1',
              label: 'Creek-Side Live Coil',
              x: 1620,
              y: 40,
              width: 96,
              height: 120,
              periodFrames: 180,
              telegraphFrames: 50,
              activeFrames: 42,
              phaseOffsetFrames: 0,
              recoilVx: 7.6,
              recoilVy: -5.6,
              stunFrames: 20,
              accentColor: '#FACC15',
            },
            {
              id: 'm27_hz_2',
              label: 'Heartwood Live Coil',
              x: 2360,
              y: -28,
              width: 96,
              height: 120,
              periodFrames: 180,
              telegraphFrames: 50,
              activeFrames: 42,
              phaseOffsetFrames: 90,
              recoilVx: 7.6,
              recoilVy: -5.6,
              stunFrames: 20,
              accentColor: '#FACC15',
            },
          ],
        },
        optionalObjectives: [
          {
            id: 'm27_opt_moss_tag',
            label: 'Inspect the cable tag by Creek-Side Junction',
            areaId: 'forest_deep_woods',
            x: 940,
            y: 0,
            range: 100,
            promptText: 'Read Cable Tag',
            markerLabel: 'Buried Cable Tag',
            accentColor: '#38BDF8',
            completionToast: 'Stamped "CIVIC HUB — FOREST BACKUP FEED" — confirms separate line from Rooftops.',
            setsMissionFlags: { m27_checked_moss_tag: true },
            scene: {
              id: 'm27_opt_tag_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Separate Woodland Line',
              cameraZoom: 1.2,
              actors: [
                { id: 'orange', offsetX: -40, facing: 1, mood: 'focused', gesture: 'none' },
              ],
              beats: [
                beat(
                  'orange',
                  'neutral',
                  'focused',
                  'Orange brushes damp moss off a metal sleeve stencilled with Grey’s neat lettering.',
                  '"Civic Hub — Forest Backup Feed". Yep, Turquoise nailed it—once I pull all three switches, this line is toast!',
                  { fx: 'static_flicker' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm27_step1_backup_cut',
          episodeLabel: 'ACT V · MISSION 27/30',
          sceneTitle: 'Forest Backup Dark',
          cameraZoom: 1.22,
          actors: [
            { id: 'orange', offsetX: -85, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'yellow', offsetX: 105, facing: -1, mood: 'happy', gesture: 'none' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange yanks the third steel breaker handle down; the woodland hum drops dead with a crisp click.',
              'BOOM! Three for three, not a single zap—and the whole clearing just went quiet!',
              {
                fx: 'shockwave',
                cameraShake: 4,
                impactCallout: { text: 'CUT!', color: '#F59E0B', accentColor: '#FEF08A', scale: 1.06 },
                actorStates: {
                  orange: { hop: true, pose: 'point_accuse' },
                  yellow: { hop: true },
                },
              }
            ),
            beat(
              'yellow',
              'excited',
              'happy',
              'Yellow pops out from behind an oak clutching his sketchbook, beaming wide.',
              'Orange! My static headache vanished the second you threw that switch! Are the birds gossiping again?!',
              {
                actorStates: {
                  yellow: { pose: 'idle' },
                },
              }
            ),
            beat(
              'turquoise',
              'excited',
              'happy',
              'Turquoise cheers over Orange’s radio as the woodland readings drop to zero.',
              'Forest backup relay is OFFLINE! How do you want to lock the breaker box before checking Mossy Root Hollow?',
              {
                delivery: 'radio',
                isIntercom: true,
                gesture: 'intercom_wave',
                popup: 'question',
                choices: [
                  {
                    id: 'm27_choice_seal_manifold',
                    label: 'Pull the brass fuse pin cleanly so Grey cannot reboot it',
                    sublabel: 'Permanent cutoff · Locks the forest relay dead',
                    tone: 'calm',
                    choiceOutcomeTag: 'Clean Cutoff',
                    setsStoryFlags: { m27_forest_cut: 'clean_cutoff' },
                    responseBeat: beat(
                      'orange',
                      'excited',
                      'happy',
                      'Orange pockets the brass fuse pin and gives Yellow a cheerful thumbs-up.',
                      "Pin's in my pocket! Heading into Mossy Root Hollow to check on Black—stay safe, Yellow!",
                      {
                        actorStates: {
                          orange: { hop: true },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm27_choice_reroute_surge',
                    label: 'Send a bright signal ping back toward Civic Boulevard',
                    sublabel: 'Marks Grey’s downtown box for Black',
                    tone: 'bold',
                    choiceOutcomeTag: 'Feedback Ping',
                    setsStoryFlags: { m27_forest_cut: 'feedback_ping' },
                    responseBeat: beat(
                      'orange',
                      'smug',
                      'happy',
                      'Orange taps the test button once before popping the fuse clear.',
                      "Sent Black a bright ping on Grey's downtown box! Now let's sprint over to Mossy Root Hollow!",
                      {
                        fx: 'static_flicker',
                        actorStates: {
                          orange: { pose: 'point_accuse' },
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
        id: 'm27_s2_grotto_gate_clash',
        objectiveText: 'Meet Black inside Mossy Root Hollow to verify powers are returning',
        areaId: 'forest_hollow_grotto',
        x: 1240,
        y: -16,
        range: 120,
        promptText: 'Meet Black in Hollow',
        markerLabel: 'Root Hollow Check',
        accentColor: '#334155',
        scene: {
          id: 'm27_step2_black_calibration',
          episodeLabel: 'ACT V · MISSION 27/30',
          sceneTitle: 'Waking the Spectrum',
          cameraZoom: 1.24,
          actors: [
            { id: 'orange', offsetX: -105, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'black', offsetX: 105, facing: -1, mood: 'focused', gesture: 'orb_twirl' },
          ],
          beats: [
            beat(
              'black',
              'smug',
              'focused',
              'Black spins his Jail Orb beside the dead steel shutter; deep indigo light flares clean and steady.',
              "Nice work, kid. The second you pulled those breakers, my Jail Orb snapped right out of Grey's static.",
              {
                gesture: 'orb_twirl',
                fx: 'shockwave',
                hitStopFrames: 4,
                impactCallout: { text: 'SNAP!', color: '#334155', accentColor: '#38BDF8', scale: 1.06 },
                actorStates: {
                  black: { pose: 'point_accuse' },
                  orange: { hop: true },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange bounces eagerly, pumping both fists beside the quiet cave gate.',
              'Awesome!! Zero powers, three breakers, zero zaps—and your orb is glowing brighter than ever!',
              {
                actorStates: {
                  orange: { hop: true, pose: 'laugh_cackle' },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'focused',
              'Black catches his orb smoothly, eyeing the glowing cavern exit.',
              "Not bad, kid. Three switches, zero powers, zero hospital trips. My turn to crash Grey's downtown box.",
              {
                gesture: 'orb_twirl',
                cameraPanOffsetX: 28,
                actorStates: {
                  black: { pose: 'cross_arms' },
                  orange: { hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 28 — UNBONDED (Lead: Black)
  // =========================================================================
  {
    id: 'm28_unbonded',
    missionNumber: 28,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: 'Unbonded',
    subtitle: 'Civic Boulevard → Town Hall · Cutting Grey’s Manual Uplink',
    leadFighterId: 'black',
    startAreaId: 'downtown_civic_boulevard',
    startSpawn: { x: 480, y: 0, facing: 1 },
    openingScene: {
      id: 'm28_opening',
      episodeLabel: 'ACT V · MISSION 28/30',
      sceneTitle: 'Unbonded',
      cameraZoom: 1.2,
      actors: [
        { id: 'black', offsetX: -100, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
        { id: 'silver', offsetX: 95, facing: -1, mood: 'focused', gesture: 'none' },
      ],
      beats: [
        beat(
          'black',
          'neutral',
          'focused',
          'Black twirls his Jail Orb along Civic Boulevard; crisp indigo sparks snap freely again.',
          "Orange killed the Forest backup, so Grey's forced to route his Civic scrambler manually through Downtown.",
          {
            gesture: 'orb_twirl',
            lineByFlag: {
              key: 'm27_forest_cut',
              variants: {
                clean_cutoff:
                  'Orange pocketed the Forest fuse pin for good—now Grey has to hold Civic Boulevard by hand.',
                feedback_ping:
                  "Orange's signal ping lit Grey's Civic Boulevard jammer up like a neon sign—easy track.",
              },
            },
            actorStates: {
              black: { pose: 'point_accuse' },
              silver: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'silver',
          'neutral',
          'focused',
          'Silver adjusts his constable cap, gesturing east toward Bronze’s parked news van.',
          "Bronze spotted Grey's last box by the terrace, mate—and White just marched into Town Hall like an angry swan!",
          {
            actorStates: {
              silver: { pose: 'point_accuse' },
              black: { reaction: 'double_take' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm28_s1_boulevard_scrambler',
        objectiveText: 'Trace Grey’s manual Civic Boulevard scrambler with Bronze on the central terrace',
        areaId: 'downtown_civic_boulevard',
        x: 2630,
        y: -60,
        range: 120,
        promptText: 'Trace Scrambler Signal',
        markerLabel: 'Boulevard Scrambler',
        accentColor: '#334155',
        optionalObjectives: [
          {
            id: 'm28_opt_van_tape',
            label: 'Check the spare signal log beside the broadcast van',
            areaId: 'downtown_civic_boulevard',
            x: 1420,
            y: 0,
            range: 105,
            promptText: 'Inspect Van Log',
            markerLabel: 'Broadcast Van Log',
            accentColor: '#38BDF8',
            completionToast: 'Confirmed Grey routed the manual Town Hall override straight to Civic Square.',
            setsMissionFlags: { m28_checked_boulevard_tape: true },
            scene: {
              id: 'm28_opt_van_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Last Relay Log',
              cameraZoom: 1.2,
              actors: [
                { id: 'black', offsetX: -40, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
              ],
              beats: [
                beat(
                  'black',
                  'smug',
                  'focused',
                  'Black flips a printed frequency slip in one hand beside the news van bumper.',
                  'One manual bridge left inside Town Hall, then Civic Square stands completely bare. Time to close the net.',
                  { gesture: 'orb_twirl' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm28_step1_boulevard_trace',
          episodeLabel: 'ACT V · MISSION 28/30',
          sceneTitle: 'Cutting the Last Wire',
          cameraZoom: 1.22,
          actors: [
            { id: 'black', offsetX: -95, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'bronze', offsetX: 95, facing: -1, mood: 'focused', gesture: 'none' },
          ],
          beats: [
            beat(
              'bronze',
              'excited',
              'focused',
              'Bronze points at his portable monitor showing a single thick grey line into Town Hall.',
              "Locked it, Black! Grey's holding Civic Square's manual bridge from Town Hall's main chamber—and White's already inside!",
              {
                actorStates: {
                  bronze: { pose: 'point_accuse' },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'neutral',
              'intense',
              'Black flicks the boulevard relay switch down, watching the terrace static vanish.',
              "If White smashes that chamber rig blindly, he'll blow half the block. How do I play this?",
              {
                gesture: 'orb_twirl',
                popup: 'question',
                choices: [
                  {
                    id: 'm28_choice_sync_team',
                    label: 'Ping Blue and Turquoise first so everyone hits Town Hall in sync',
                    sublabel: 'Coordinated strike · Standard Town Hall duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'Team Synced',
                    setsStoryFlags: { m28_black_move: 'team_synced' },
                    responseBeat: beat(
                      'black',
                      'neutral',
                      'focused',
                      'Black taps a crisp coded ping onto his radio and heads west.',
                      "Frequency sent to Turquoise's lab. Now I'll go stop White from doing something foolish inside Town Hall.",
                      {
                        actorStates: {
                          black: { pose: 'idle' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm28_choice_cut_solo',
                    label: 'Move straight into Town Hall alone and shut White down fast',
                    sublabel: 'Sudden intercept · Hyper Flow Town Hall duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Shadow Cut',
                    setsStoryFlags: { m28_black_move: 'shadow_cut' },
                    responseBeat: beat(
                      'black',
                      'smug',
                      'intense',
                      'Black’s Jail Orb hums dark indigo as he vanishes down the terrace steps.',
                      "Too slow waiting on a committee. I'll pull White off that panel myself and grab the override key.",
                      {
                        fx: 'shockwave',
                        cameraShake: 3,
                        actorStates: {
                          black: { pose: 'battle_stance', offsetX: -50, moveStyle: 'dash' },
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
        id: 'm28_s2_town_hall_intercept',
        objectiveText: 'Intercept White inside Town Hall before he triggers a reckless chamber overload',
        areaId: 'town_hall',
        x: 1180,
        y: 0,
        range: 120,
        promptText: 'Intercept White',
        markerLabel: 'Town Hall Uplink',
        accentColor: '#94A3B8',
        scene: {
          id: 'm28_step2_white_intercept',
          episodeLabel: 'ACT V · MISSION 28/30',
          sceneTitle: 'Unbonded Rival',
          cameraZoom: 1.24,
          actors: [
            { id: 'black', offsetX: -110, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'white', offsetX: 110, facing: -1, mood: 'intense', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'white',
              'angry',
              'intense',
              'White stands beside the courtroom uplink box, his gauntlets flaring pale white again.',
              "Stand back, Black! Now that the Forest relay is down, I'm tearing Grey's uplink out root and branch!",
              {
                fx: 'shockwave',
                cameraShake: 4,
                actorStates: {
                  white: { pose: 'point_accuse' },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'black',
              'smug',
              'intense',
              'Black steps cleanly between White and the relay console, orb spinning low.',
              "Smash that box without Turquoise's Reset Key and you fry half Town Centre. Put the drama away.",
              {
                gesture: 'orb_twirl',
                cameraZoom: 1.28,
                hitStopFrames: 4,
                impactCallout: { text: 'CLASH!', color: '#334155', accentColor: '#FACC15', scale: 1.08 },
                actorStates: {
                  black: { offsetX: -50, moveStyle: 'dash', pose: 'battle_stance' },
                  white: { pose: 'battle_stance' },
                },
              }
            ),
          ],
        },
        triggersSpar: {
          opponentId: 'white',
          arenaTheme: 'town_hall',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm28_post_spar',
          episodeLabel: 'ACT V · MISSION 28/30',
          sceneTitle: 'Invitation to Civic Square',
          cameraZoom: 1.2,
          actors: [
            { id: 'black', offsetX: -95, facing: 1, mood: 'focused', gesture: 'orb_twirl' },
            { id: 'white', offsetX: 95, facing: -1, mood: 'annoyed', gesture: 'composed_back' },
          ],
          beats: [
            beat(
              'grey',
              'smug',
              'neutral',
              'Grey’s unhurried voice echoes from the courtroom wall intercom as the uplink light blinks green.',
              'Still quarrelling among yourselves? Bring Turquoise’s little Reset Key to Civic Square—let us settle this.',
              {
                delivery: 'intercom',
                isIntercom: true,
                fx: 'static_flicker',
                popup: 'alert',
                actorStates: {
                  black: { reaction: 'double_take' },
                  white: { pose: 'rage_shake' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'focused',
              'White lowers his gauntlets and tosses a silver override key squarely into Black’s palm.',
              "Fine—give Turquoise the last key. I'll meet you at Civic Square, and no, I am not holding hands.",
              {
                actorStates: {
                  white: { pose: 'idle' },
                  black: { pose: 'point_accuse' },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 29 — THE MASTERMIND'S ECHO (Lead: Blue)
  // =========================================================================
  {
    id: 'm29_masterminds_echo',
    missionNumber: 29,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: "The Mastermind's Echo",
    subtitle: "Turquoise's Lab → Town Centre · Building the Full-Spectrum Reset Key",
    leadFighterId: 'blue',
    startAreaId: 'turquoises_lab',
    startSpawn: { x: 460, y: 0, facing: 1 },
    openingScene: {
      id: 'm29_opening',
      episodeLabel: 'ACT V · MISSION 29/30',
      sceneTitle: "The Mastermind's Echo",
      cameraZoom: 1.2,
      actors: [
        { id: 'blue', offsetX: -120, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'orange', offsetX: -15, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
        { id: 'turquoise', offsetX: 115, facing: -1, mood: 'focused', gesture: 'intercom_wave' },
      ],
      beats: [
        beat(
          'turquoise',
          'excited',
          'focused',
          'Turquoise slots Black’s silver override key straight into her humming lab console.',
          "We've got every piece! Once this Reset Key finishes building, it erases Grey's stolen power list for good!",
          {
            gesture: 'intercom_wave',
            lineByFlag: {
              key: 'm28_black_move',
              variants: {
                team_synced:
                  "Black's sync ping gave me a clean head start! Just one final check at the main console!",
                shadow_cut:
                  'Black barely beat the Town Hall surge, and he got us the last key! Come finish the Reset Key, Blue!',
              },
            },
            actorStates: {
              turquoise: { pose: 'point_accuse' },
              blue: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'blue',
          'neutral',
          'focused',
          'Blue studies the glowing power table scrolling across Turquoise’s monitor.',
          "Look at that off-list note—T.E.A.'s inner circle stayed off White's list, and Grey dodged early relays too.",
          {
            gesture: 'rulebook_point',
            actorStates: {
              blue: { pose: 'point_accuse' },
              orange: { hop: true },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange points cheerfully at the single empty slot blinking beside his name.',
          'Still totally blank! Zero superpowers—just decent trainers and an alarming talent for breaker boxes!',
          {
            actorStates: {
              turquoise: { pose: 'idle' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm29_s1_lab_counter_harmonic',
        objectiveText: "Compile the Full-Spectrum Reset Key at Turquoise's main lab workbench",
        areaId: 'turquoises_lab',
        x: 1620,
        y: 0,
        range: 120,
        promptText: 'Compile Reset Key',
        markerLabel: 'Reset Key Console',
        accentColor: '#0EA5E9',
        optionalObjectives: [
          {
            id: 'm29_opt_prism_log',
            label: 'Review Turquoise’s complete Prism Core incident ledger',
            areaId: 'turquoises_lab',
            x: 1020,
            y: 0,
            range: 105,
            promptText: 'Read Incident Ledger',
            markerLabel: 'Prism Core Ledger',
            accentColor: '#38BDF8',
            completionToast: 'Logged full timeline: M18 Prism Core shattered by Green; M24 Dead Air launched by Grey.',
            setsMissionFlags: { m29_checked_lab_ledger: true },
            scene: {
              id: 'm29_opt_ledger_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Complete Case File',
              cameraZoom: 1.2,
              actors: [
                { id: 'blue', offsetX: -40, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
              ],
              beats: [
                beat(
                  'blue',
                  'neutral',
                  'focused',
                  'Blue turns the last page of Turquoise’s neatly clipped binder with quiet resolve.',
                  'Stage 1 scan, Stage 2 overload, Green shattering the Core, and Grey’s Stage 3 Dead Air—every thread ends today.',
                  { gesture: 'rulebook_point' }
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm29_step1_grey_echo',
          episodeLabel: 'ACT V · MISSION 29/30',
          sceneTitle: 'Grey’s Philosophy',
          cameraZoom: 1.22,
          actors: [
            { id: 'blue', offsetX: -95, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'turquoise', offsetX: 95, facing: -1, mood: 'intense', gesture: 'intercom_wave' },
          ],
          beats: [
            beat(
              'grey',
              'neutral',
              'neutral',
              'Grey hijacks the lab overhead speaker; calm, clipped static hums across the glass.',
              'Tell me, Blue—after White nearly tore Town Centre apart with powers, why fight so hard to switch chaos back on?',
              {
                delivery: 'intercom',
                isIntercom: true,
                fx: 'static_flicker',
                popup: 'alert',
                actorStates: {
                  blue: { reaction: 'double_take' },
                  turquoise: { pose: 'shock_jolt' },
                },
              }
            ),
            beat(
              'blue',
              'angry',
              'focused',
              'Blue steps squarely toward the console speaker, holding up his Guidelines notebook.',
              "Erasing who people are isn't peace, Grey—you're just hitting mute so nobody can disagree with you!",
              {
                gesture: 'rulebook_point',
                actorStates: {
                  blue: { pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'turquoise',
              'excited',
              'focused',
              'Turquoise pulls the glowing Full-Spectrum Reset Key free from the drive bay.',
              'Reset Key is compiled, Blue! How should we deploy it once we reach Town Centre?',
              {
                gesture: 'intercom_wave',
                popup: 'question',
                choices: [
                  {
                    id: 'm29_choice_broadcast_truth',
                    label: 'Broadcast the full civic log alongside the Reset Key',
                    sublabel: 'Clear public record · Tunes the whole town in',
                    tone: 'calm',
                    choiceOutcomeTag: 'Open Broadcast',
                    setsStoryFlags: { m29_echo_choice: 'open_broadcast' },
                    responseBeat: beat(
                      'blue',
                      'neutral',
                      'happy',
                      'Blue tucks the glowing Reset Key securely into his satchel.',
                      "Everyone in Town Centre deserves to hear the whole truth. Let's meet Green on the boulevard!",
                      {
                        actorStates: {
                          blue: { pose: 'idle' },
                          turquoise: { hop: true },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm29_choice_overload_cipher',
                    label: 'Prime the Reset Key for an instant high-output wipe',
                    sublabel: 'Fastest clear · Cuts Grey no room to stall',
                    tone: 'bold',
                    choiceOutcomeTag: 'Rapid Purge',
                    setsStoryFlags: { m29_echo_choice: 'rapid_purge' },
                    responseBeat: beat(
                      'blue',
                      'excited',
                      'intense',
                      'Blue locks the high-output cap onto the Reset Key as teal light flares.',
                      "No time for Grey to stall—we'll break Civic Square's dead-air dome in one clean pulse!",
                      {
                        fx: 'shockwave',
                        cameraShake: 3,
                        actorStates: {
                          blue: { pose: 'point_accuse' },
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
        id: 'm29_s2_square_vanguard',
        objectiveText: 'Field-test the Reset Key radius with Green on Town Centre’s boulevard',
        areaId: 'town_centre',
        x: 2420,
        y: 0,
        range: 120,
        promptText: 'Test Reset Radius',
        markerLabel: 'Town Centre Vanguard',
        accentColor: '#16A34A',
        scene: {
          id: 'm29_step2_green_vanguard',
          episodeLabel: 'ACT V · MISSION 29/30',
          sceneTitle: 'Colours Returning',
          cameraZoom: 1.24,
          actors: [
            { id: 'blue', offsetX: -110, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'green', offsetX: 110, facing: -1, mood: 'happy', gesture: 'hands_on_hips' },
          ],
          beats: [
            beat(
              'blue',
              'excited',
              'focused',
              'Blue taps the Reset Key; a vivid cyan-emerald shimmer pushes Civic Square’s grey static back.',
              'Green—feel that?! Inside this shield ring, Dead Air cannot hold our powers down!',
              {
                fx: 'shockwave',
                actorStates: {
                  blue: { pose: 'point_accuse' },
                  green: { hop: true },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'intense',
              'Green clenches both fists as brilliant emerald strength roars back across his arms.',
              'WHOA—goodbye soggy cardboard! My arms work again—let us go crash Grey’s quiet hour!',
              {
                fx: 'shockwave',
                cameraZoom: 1.28,
                hitStopFrames: 4,
                impactCallout: { text: 'SURGE!', color: '#16A34A', accentColor: '#38BDF8', scale: 1.08 },
                actorStates: {
                  green: { offsetX: 50, moveStyle: 'dash', pose: 'battle_stance' },
                  blue: { hop: true, pose: 'idle' },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'happy',
              'Green grins wide, eyeing the glowing Civic Square hub tower ahead.',
              "Reset Key works like magic! Everyone's waiting up ahead—let's finish The Spectrum Leak once and for all!",
              {
                actorStates: {
                  green: { pose: 'point_accuse' },
                  blue: { hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MISSION 30 — FULL SPECTRUM (Lead: Green · CAMPAIGN FINALE)
  // =========================================================================
  {
    id: 'm30_full_spectrum',
    missionNumber: 30,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 5,
    title: 'Full Spectrum',
    subtitle: "Town Centre → Civic Square Hub → Green's Living Room · Campaign Finale",
    leadFighterId: 'green',
    startAreaId: 'town_centre',
    startSpawn: { x: 1840, y: 0, facing: 1 },
    openingScene: {
      id: 'm30_opening',
      episodeLabel: 'ACT V · MISSION 30/30',
      sceneTitle: 'Full Spectrum',
      cameraZoom: 1.14,
      actors: [
        { id: 'green', offsetX: -195, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
        { id: 'blue', offsetX: -115, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
        { id: 'orange', offsetX: -35, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
        { id: 'black', offsetX: 45, facing: 1, mood: 'smug', gesture: 'orb_twirl' },
        { id: 'red', offsetX: 125, facing: 1, mood: 'intense', gesture: 'crimson_flare' },
        { id: 'white', offsetX: 205, facing: -1, mood: 'focused', gesture: 'composed_back' },
      ],
      beats: [
        beat(
          'green',
          'excited',
          'happy',
          'Green steps forward rallying all six Colourites beneath the boulevard banners.',
          "Look at us—all six of us standing on the same boulevard! Time to end Grey's Dead Air for good!",
          {
            gesture: 'hands_on_hips',
            popup: 'alert',
            cameraPanOffsetX: -16,
            lineByFlag: {
              key: 'm29_echo_choice',
              variants: {
                open_broadcast:
                  "Turquoise's Reset Key is live and the whole town is tuned in—let's shut Dead Air down in broad daylight!",
                rapid_purge:
                  "Blue's rapid-purge key is charged and ready—one clean push into Civic Square ends Dead Air tonight!",
              },
            },
            actorStates: {
              green: { offsetX: -165, moveStyle: 'walk', pose: 'point_accuse' },
              blue: { reaction: 'lean_in' },
              orange: { hop: true },
              black: { reaction: 'lean_in' },
            },
          }
        ),
        beat(
          'orange',
          'excited',
          'happy',
          'Orange bounds ahead pumping both fists beside Blue and Red.',
          "Master breaker's mine—zero powers, fast shoes, and zero intention of getting zapped today!",
          {
            gesture: 'nervous_bounce',
            popup: 'alert',
            actorStates: {
              orange: { offsetX: -10, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
              red: { offsetX: 105, moveStyle: 'slide', pose: 'battle_stance' },
              black: { pose: 'cross_arms' },
            },
          }
        ),
        beat(
          'white',
          'smug',
          'intense',
          'White glides forward glancing east toward Civic Square’s central console.',
          'Grey is waiting by the central console—and before we erase my Prism archive forever, Green, expect a true reckoning.',
          {
            gesture: 'composed_back',
            popup: 'sparks',
            cameraPanOffsetX: 24,
            actorStates: {
              white: { offsetX: 170, moveStyle: 'slide', pose: 'cross_arms' },
              green: { offsetX: -145, moveStyle: 'walk', pose: 'battle_stance', reaction: 'lean_in' },
            },
          }
        ),
      ],
    },
    steps: [
      {
        id: 'm30_s1_civic_hub_finale',
        objectiveText: 'Confront Grey and White at Civic Square’s central hub to shut down Dead Air forever',
        areaId: 'town_centre',
        x: 3420,
        y: 0,
        range: 130,
        promptText: 'Enter Civic Square Hub',
        markerLabel: 'Civic Square Finale',
        accentColor: '#D97706',
        optionalObjectives: [
          {
            id: 'm30_opt_civic_plaque',
            label: 'Read the Civic Square Community Charter plaque',
            areaId: 'town_centre',
            x: 2360,
            y: 0,
            range: 105,
            promptText: 'Read Charter Plaque',
            markerLabel: 'Civic Charter Plaque',
            accentColor: '#F59E0B',
            completionToast: 'Civic Square Charter: "Built for every Colourite, powered or unpowered, under one sky."',
            setsMissionFlags: { m30_checked_civic_plaque: true },
            scene: {
              id: 'm30_opt_plaque_scene',
              episodeLabel: 'ACT V · OPTIONAL CLUE',
              sceneTitle: 'Under One Sky',
              cameraZoom: 1.2,
              actors: [
                { id: 'green', offsetX: -40, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
              ],
              beats: [
                beat(
                  'green',
                  'neutral',
                  'happy',
                  'Green pauses a second beside the gleaming brass town plaque, nodding quietly.',
                  '"Every Colourite, powered or unpowered, under one sky." Yeah... that is worth fighting for.',
                  {}
                ),
              ],
            },
          },
        ],
        scene: {
          id: 'm30_step1_final_confrontation',
          episodeLabel: 'ACT V · MISSION 30/30',
          sceneTitle: 'The Spectrum Reckoning',
          cameraZoom: 1.2,
          actors: [
            { id: 'green', offsetX: -145, facing: 1, mood: 'intense', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -225, facing: 1, mood: 'focused', gesture: 'rulebook_point' },
            { id: 'orange', offsetX: -65, facing: 1, mood: 'focused', gesture: 'nervous_bounce' },
            { id: 'white', offsetX: 85, facing: -1, mood: 'intense', gesture: 'composed_back' },
            { id: 'grey', offsetX: 185, facing: -1, mood: 'neutral', gesture: 'none' },
          ],
          beats: [
            beat(
              'grey',
              'neutral',
              'neutral',
              'Grey glides beside Civic Square’s master kill-switch, completely unruffled.',
              'Admirable persistence. One unpowered sprinter broke my Forest relay, and now you bring Turquoise’s key here.',
              {
                fx: 'static_flicker',
                popup: 'sparks',
                cameraPanOffsetX: 20,
                actorStates: {
                  grey: { offsetX: 165, moveStyle: 'walk', pose: 'cross_arms' },
                  orange: { offsetX: -45, moveStyle: 'walk', pose: 'point_accuse' },
                  blue: { reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'white',
              'angry',
              'intense',
              'White dashes in front of the console as full-spectrum light roars off his gauntlets.',
              'Step aside, Grey! If my signature archive ends today, Green earns the right to shut it down at full power!',
              {
                gesture: 'composed_back',
                popup: 'alert',
                fx: 'shockwave',
                cameraShake: 5,
                hitStopFrames: 4,
                impactCallout: { text: 'RECKONING!', color: '#E2E8F0', accentColor: '#38BDF8', scale: 1.12 },
                actorStates: {
                  white: { pose: 'clash_lunge', offsetX: 45, moveStyle: 'dash' },
                  grey: { offsetX: 205, moveStyle: 'slide', reaction: 'double_take' },
                  green: { pose: 'battle_stance' },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'intense',
              'Green surges up with emerald fire as Blue and Orange flank the breaker.',
              'Orange—on my mark, pull that master breaker! Blue—slot the Reset Key! And White—let’s finish this properly!',
              {
                gesture: 'hands_on_hips',
                popup: 'question',
                actorStates: {
                  green: { offsetX: -115, moveStyle: 'walk', pose: 'battle_stance' },
                  orange: { offsetX: -40, moveStyle: 'dash', hop: true },
                  blue: { offsetX: -195, moveStyle: 'walk', pose: 'point_accuse' },
                },
                choices: [
                  {
                    id: 'm30_choice_stand_together',
                    label: 'Fight for every Colourite in town—together as one',
                    sublabel: 'True Colours climax · Standard Final Boss Duel',
                    tone: 'calm',
                    sparModifierOverride: 'standard',
                    choiceOutcomeTag: 'All Colours Together',
                    setsStoryFlags: { m30_finale_vow: 'together' },
                    responseBeat: beat(
                      'green',
                      'excited',
                      'intense',
                      'Green plants his stance wide as every ally cheers behind him.',
                      'We kept this town together through five acts of chaos—now show me your absolute best, White!',
                      {
                        fx: 'shockwave',
                        cameraZoom: 1.28,
                        hitStopFrames: 5,
                        impactCallout: { text: 'FINALE!', color: '#16A34A', accentColor: '#FACC15', scale: 1.16 },
                        actorStates: {
                          green: { offsetX: -75, moveStyle: 'dash', pose: 'clash_lunge' },
                          white: { pose: 'battle_stance' },
                        },
                      }
                    ),
                  },
                  {
                    id: 'm30_choice_full_power',
                    label: 'Go full throttle—pure ink-duel showdown for the ages',
                    sublabel: 'Maximum intensity · Hyper Flow Final Boss Duel',
                    tone: 'bold',
                    sparModifierOverride: 'hyper_flow',
                    choiceOutcomeTag: 'Full Throttle',
                    setsStoryFlags: { m30_finale_vow: 'full_throttle' },
                    responseBeat: beat(
                      'green',
                      'excited',
                      'intense',
                      'Emerald energy flares bright across Civic Square as Green lunges forward.',
                      'Full spectrum, full speed, no holding back—let’s shake the whole skyline, White!',
                      {
                        fx: 'shockwave',
                        cameraShake: 6,
                        cameraZoom: 1.3,
                        hitStopFrames: 5,
                        impactCallout: { text: 'FULL SPECTRUM!', color: '#D97706', accentColor: '#38BDF8', scale: 1.18 },
                        actorStates: {
                          green: { offsetX: -65, moveStyle: 'dash', pose: 'clash_lunge' },
                          white: { pose: 'battle_stance' },
                        },
                      }
                    ),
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
          bossTitle: 'WHITE · FULL-SPECTRUM RECKONING',
          matchModifier: 'standard',
        },
        postSparScene: {
          id: 'm30_post_spar',
          episodeLabel: 'ACT V · MISSION 30/30',
          sceneTitle: 'True Colours Restored',
          cameraZoom: 1.16,
          actors: [
            { id: 'green', offsetX: -145, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
            { id: 'orange', offsetX: -55, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'blue', offsetX: 25, facing: 1, mood: 'happy', gesture: 'rulebook_point' },
            { id: 'white', offsetX: 110, facing: -1, mood: 'neutral', gesture: 'composed_back' },
            { id: 'grey', offsetX: 195, facing: -1, mood: 'neutral', gesture: 'none' },
            { id: 'silver', offsetX: 265, facing: -1, mood: 'focused', gesture: 'none', initialEntranceMode: 'side_run' },
          ],
          beats: [
            beat(
              'orange',
              'excited',
              'happy',
              'Orange dashes to slam the master breaker as Blue locks Turquoise’s Reset Key home.',
              'BREAKER DOWN! Reset Key’s glowing—Dead Air just shattered across the whole skyline!',
              {
                gesture: 'nervous_bounce',
                popup: 'alert',
                fx: 'shockwave',
                cameraShake: 5,
                hitStopFrames: 5,
                impactCallout: { text: 'CLEARED!', color: '#0EA5E9', accentColor: '#FACC15', scale: 1.14 },
                actorStates: {
                  orange: { offsetX: -20, moveStyle: 'dash', hop: true, pose: 'point_accuse' },
                  blue: { offsetX: 45, moveStyle: 'dash', hop: true },
                  green: { pose: 'point_accuse' },
                  white: { pose: 'recoil' },
                  grey: { pose: 'recoil' },
                },
              }
            ),
            beat(
              'grey',
              'neutral',
              'neutral',
              'Grey folds his hands quietly as Silver steps in beside him.',
              'Beaten by an unpowered sprinter and a house that refuses to use indoor voices. Lead on, Constable.',
              {
                popup: 'question',
                cameraPanOffsetX: 28,
                actorStates: {
                  grey: { offsetX: 175, moveStyle: 'walk', pose: 'cross_arms' },
                  silver: { offsetX: 235, moveStyle: 'walk', pose: 'point_accuse' },
                },
              }
            ),
            beat(
              'white',
              'neutral',
              'neutral',
              'White eyes the dead console, offers Green a crisp nod, and vanishes east.',
              'The Prism database is gone, Green. Next time we duel, no machines—and iron your shirt.',
              {
                gesture: 'composed_back',
                actorStates: {
                  white: { exit: 'dash_right' },
                  green: { offsetX: -120, moveStyle: 'walk', pose: 'shrug', reaction: 'lean_in' },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'happy',
              'Green grins wide clapping Blue and Orange on the back as Silver double-takes.',
              "Every colour in town is bright again! Back to my living room—waffles are on Silver! (Sorry, Silver!)",
              {
                gesture: 'hands_on_hips',
                popup: 'alert',
                impactCallout: { text: 'TRUE COLOURS!', color: '#16A34A', accentColor: '#FACC15', scale: 1.14 },
                actorStates: {
                  green: { offsetX: -95, moveStyle: 'walk', hop: true },
                  orange: { offsetX: -15, moveStyle: 'walk', hop: true },
                  blue: { offsetX: 55, moveStyle: 'walk', hop: true },
                  silver: { reaction: 'double_take', pose: 'facepalm' },
                },
              }
            ),
          ],
        },
      },
      {
        id: 'm30_s2_true_colours_epilogue',
        objectiveText: "Return home to Green's Living Room to celebrate the end of The Spectrum Leak",
        areaId: 'greens_living_room',
        x: 680,
        y: 0,
        range: 140,
        promptText: 'Celebrate With Everyone',
        markerLabel: 'True Colours Epilogue',
        accentColor: '#D97706',
        scene: {
          id: 'm30_epilogue_scene',
          episodeLabel: 'ACT V · MISSION 30/30 · FINALE',
          sceneTitle: 'Home in Full Colour',
          cameraZoom: 1.12,
          actors: [
            { id: 'green', offsetX: -195, facing: 1, mood: 'happy', gesture: 'hands_on_hips' },
            { id: 'blue', offsetX: -115, facing: 1, mood: 'happy', gesture: 'rulebook_point' },
            { id: 'orange', offsetX: -40, facing: 1, mood: 'happy', gesture: 'nervous_bounce' },
            { id: 'black', offsetX: 35, facing: -1, mood: 'smug', gesture: 'orb_twirl' },
            { id: 'red', offsetX: 110, facing: -1, mood: 'happy', gesture: 'none' },
            { id: 'turquoise', offsetX: 185, facing: -1, mood: 'happy', gesture: 'intercom_wave' },
            { id: 'silver', offsetX: 255, facing: -1, mood: 'happy', gesture: 'none' },
          ],
          beats: [
            beat(
              'turquoise',
              'excited',
              'happy',
              'Turquoise holds up her tablet showing every district across the map glowing calm and clear.',
              'Zero stray static from Sandy Desert to Pine Ridge! The Spectrum Leak is officially closed for good!',
              {
                gesture: 'intercom_wave',
                actorStates: {
                  turquoise: { hop: true },
                  blue: { hop: true },
                },
              }
            ),
            beat(
              'orange',
              'excited',
              'happy',
              'Orange dives onto the sofa cushion holding a giant stack of Silver’s celebratory waffles.',
              'Wait—does that mean I get official credit as the non-powered breaker hero of the whole campaign?!',
              {
                actorStates: {
                  orange: { hop: true },
                  black: { pose: 'cross_arms' },
                },
              }
            ),
            beat(
              'red',
              'smug',
              'happy',
              'Red leans against the doorway with a cheeky grin, tossing a waffle straight to Orange.',
              "Fine, kid—you earned it! Just don't expect me to wash the dishes in this madhouse!",
              {
                actorStates: {
                  red: { pose: 'point_accuse' },
                  silver: { hop: true },
                },
              }
            ),
            beat(
              'green',
              'excited',
              'happy',
              'Green puts his hands on his hips with a warm laugh as the whole living room cheers.',
              'Why do I always have to put up with this?! ...Actually, you lot aren’t so bad. Welcome home, Colourites!',
              {
                impactCallout: { text: 'TRUE COLOURS!', color: '#16A34A', accentColor: '#FACC15', scale: 1.16 },
                actorStates: {
                  green: { hop: true, pose: 'point_accuse' },
                  blue: { hop: true },
                  orange: { hop: true },
                  black: { pose: 'idle' },
                  turquoise: { hop: true },
                },
              }
            ),
          ],
        },
      },
    ],
  },
];

export const ACT_5_MISSION_REGISTRY_ENTRIES: StoryMissionRegistryEntry[] = [
  {
    id: 'm25_when_colours_fade',
    missionNumber: 25,
    act: 5,
    title: 'When the Colours Fade',
    leadFighterId: 'green',
    definition: null,
  },
  {
    id: 'm26_quiet_exit',
    missionNumber: 26,
    act: 5,
    title: 'The Quiet Exit',
    leadFighterId: 'blue',
    definition: null,
  },
  {
    id: 'm27_blackout_sprint',
    missionNumber: 27,
    act: 5,
    title: 'Blackout Sprint',
    leadFighterId: 'orange',
    definition: null,
  },
  {
    id: 'm28_unbonded',
    missionNumber: 28,
    act: 5,
    title: 'Unbonded',
    leadFighterId: 'black',
    definition: null,
  },
  {
    id: 'm29_masterminds_echo',
    missionNumber: 29,
    act: 5,
    title: "The Mastermind's Echo",
    leadFighterId: 'blue',
    definition: null,
  },
  {
    id: 'm30_full_spectrum',
    missionNumber: 30,
    act: 5,
    title: 'Full Spectrum',
    leadFighterId: 'green',
    definition: null,
  },
];
