import {
  AreaId,
  ColouriteMood,
  ColouriteNpcId,
  StoryCharacterDirective,
  StoryMissionId,
  StoryMissionStep,
  StoryPreMissionClueSpec,
  StorySceneDefinition,
  StoryWorldActorStageSpec,
  StoryWorldPhase,
  StoryWorldStagingDefinition,
} from "../types";
import { ALL_STORY_MISSIONS, findStoryMissionById } from "./save";

export const ACT_2_WORLD_SHIFT_AREAS: AreaId[] = [
  "town_centre",
  "school_hallway",
  "sandy_desert",
];

export function isAct2WorldShiftArea(areaId: AreaId, act1Completed: boolean): boolean {
  return act1Completed && ACT_2_WORLD_SHIFT_AREAS.includes(areaId);
}

// ── PHASE 9: PRE-MISSION WORLD STAGING, ACTIVE STEP CAST & AFTERMATH ─────────
// Coordinates are verified clear of doors, exits, and static interactables in every area.
export const ACT_1_WORLD_STAGING: Partial<Record<StoryMissionId, StoryWorldStagingDefinition>> = {
  m1_rent_day_static_shock: {
    missionId: 'm1_rent_day_static_shock',
    preMissionClue: {
      id: 'pre_m1_bills',
      areaId: 'greens_living_room',
      x: 2230,
      y: 0,
      range: 85,
      label: 'M1 · Rent Bills',
      promptText: 'Check Overdue Bills',
      accentColor: '#9333EA',
    },
    preMissionActors: [
      {
        id: 'black',
        areaId: 'greens_living_room',
        x: 960,
        y: 0,
        facing: -1,
        mood: 'focused',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m1_step_front_yard: [
        {
          id: 'blue',
          areaId: 'greens_front_yard',
          x: 1205,
          y: 0,
          facing: -1,
          mood: 'nervous',
          paceRadius: 0,
        },
        {
          id: 'black',
          areaId: 'greens_front_yard',
          x: 1275,
          y: 0,
          facing: -1,
          mood: 'focused',
          paceRadius: 0,
        },
      ],
      m1_step_street_spar: [
        {
          id: 'red',
          areaId: 'neighbourhood_street',
          x: 1495,
          y: 0,
          facing: 1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: { blue: 'neutral' },
      neighbourhood_street: { brown: 'chill', silver: 'happy' },
    },
  },
  m2_dont_touch_glowing_thing: {
    missionId: 'm2_dont_touch_glowing_thing',
    preMissionClue: {
      id: 'pre_m2_spark',
      areaId: 'neighbourhood_street',
      x: 1120,
      y: 0,
      range: 95,
      label: 'M2 · Violet Spark',
      promptText: 'Inspect Floating Spark',
      accentColor: '#F97316',
    },
    preMissionActors: [
      {
        id: 'orange',
        areaId: 'neighbourhood_street',
        x: 1195,
        y: 0,
        facing: 1,
        mood: 'happy',
        paceRadius: 16,
      },
    ],
    activeStepActors: {
      m2_step_town_centre: [
        {
          id: 'purple',
          areaId: 'town_centre',
          x: 345,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
      m2_step_arcade_spar: [
        {
          id: 'purple',
          areaId: 'the_arcade',
          x: 945,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
        {
          id: 'pink',
          areaId: 'the_arcade',
          x: 1015,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
        {
          id: 'green',
          areaId: 'the_arcade',
          x: 1085,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      the_arcade: { orange: 'happy', purple: 'neutral' },
    },
  },
  m3_uncalibrated_test: {
    missionId: 'm3_uncalibrated_test',
    preMissionClue: {
      id: 'pre_m3_prism',
      areaId: 'sandy_desert',
      x: 2480,
      y: 0,
      range: 105,
      label: 'M3 · Prism Pulse',
      promptText: 'Inspect Prism Readings',
      accentColor: '#38BDF8',
    },
    preMissionActors: [
      {
        id: 'red',
        areaId: 'sandy_desert',
        x: 2365,
        y: 0,
        facing: 1,
        mood: 'intense',
        paceRadius: 0,
      },
      {
        id: 'white',
        areaId: 'sandy_desert',
        x: 2565,
        y: 0,
        facing: -1,
        mood: 'smug',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m3_step_lab_siphon: [
        {
          id: 'red',
          areaId: 'sandy_desert',
          x: 1590,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      sandy_desert: { white: 'smug' },
      turquoises_lab: { turquoise: 'focused' },
    },
  },
  m4_by_the_book: {
    missionId: 'm4_by_the_book',
    preMissionClue: {
      id: 'pre_m4_school_static',
      areaId: 'school_grounds',
      x: 1620,
      y: 0,
      range: 105,
      label: 'M4 · School Static',
      promptText: 'Check School Notice',
      accentColor: '#2563EB',
    },
    preMissionActors: [
      {
        id: 'gold',
        areaId: 'school_grounds',
        x: 1480,
        y: 0,
        facing: 1,
        mood: 'nervous',
        paceRadius: 0,
      },
      {
        id: 'cyan',
        areaId: 'school_grounds',
        x: 1555,
        y: 0,
        facing: 1,
        mood: 'intense',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m4_step_hallway: [
        {
          id: 'teal',
          areaId: 'school_hallway',
          x: 1465,
          y: 0,
          facing: 1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
      m4_step_classroom_spar: [
        {
          id: 'orange',
          areaId: 'classroom_year10',
          x: 785,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      school_grounds: { cyan: 'happy', gold: 'neutral' },
    },
  },
  m5_not_my_problem: {
    missionId: 'm5_not_my_problem',
    preMissionClue: {
      id: 'pre_m5_mart_static',
      areaId: 'rainbow_mart',
      x: 1120,
      y: 0,
      range: 100,
      label: 'M5 · Snack Aisle Static',
      promptText: 'Check Crisps Aisle',
      accentColor: '#9333EA',
    },
    preMissionActors: [
      {
        id: 'magenta',
        areaId: 'rainbow_mart',
        x: 1230,
        y: 0,
        facing: -1,
        mood: 'annoyed',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m5_step_civic_boss: [
        {
          id: 'red',
          areaId: 'town_centre',
          x: 3055,
          y: 0,
          facing: 1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      rainbow_mart: { magenta: 'happy' },
      town_centre: { teal: 'neutral' },
    },
  },
  m6_power_surge_dunes: {
    missionId: 'm6_power_surge_dunes',
    preMissionClue: {
      id: 'pre_m6_dune_surge',
      areaId: 'sandy_desert',
      x: 1120,
      y: 0,
      range: 105,
      label: 'M6 · Dune Surge',
      promptText: 'Check Ridge Readings',
      accentColor: '#EF4444',
    },
    preMissionActors: [
      {
        id: 'brown',
        areaId: 'sandy_desert',
        x: 1215,
        y: 0,
        facing: -1,
        mood: 'nervous',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m6_step_ridge_finale: [
        {
          id: 'green',
          areaId: 'sandy_desert',
          x: 2890,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'grey',
          areaId: 'sandy_desert',
          x: 2675,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      sandy_desert: { red: 'smug', white: 'smug' },
    },
  },
  m7_emergency_lab_briefing: {
    missionId: 'm7_emergency_lab_briefing',
    preMissionClue: {
      id: 'pre_m7_lab_alert',
      areaId: 'turquoises_lab',
      x: 1315,
      y: 0,
      range: 95,
      label: 'M7 · Lab Diagnostic Alert',
      promptText: 'Check Lab Diagnostic Alert',
      accentColor: '#00F08A',
    },
    preMissionActors: [
      {
        id: 'green',
        areaId: 'turquoises_lab',
        x: 1245,
        y: 0,
        facing: 1,
        mood: 'intense',
        paceRadius: 0,
      },
      {
        id: 'turquoise',
        areaId: 'turquoises_lab',
        x: 1385,
        y: 0,
        facing: -1,
        mood: 'focused',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m7_step_lab_briefing: [
        {
          id: 'blue',
          areaId: 'turquoises_lab',
          x: 1240,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
        {
          id: 'turquoise',
          areaId: 'turquoises_lab',
          x: 1410,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
      m7_step_blue_regulator_spar: [
        {
          id: 'green',
          areaId: 'turquoises_lab',
          x: 1620,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'turquoise',
          areaId: 'turquoises_lab',
          x: 1740,
          y: 0,
          facing: -1,
          mood: 'focused',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      turquoises_lab: { turquoise: 'happy' },
      greens_living_room: { blue: 'focused' },
    },
  },
  m8_detention_lockdown: {
    missionId: 'm8_detention_lockdown',
    preMissionClue: {
      id: 'pre_m8_hallway_lockdown',
      areaId: 'school_hallway',
      x: 2560,
      y: 0,
      range: 100,
      label: 'M8 · Detention Lockdown Static',
      promptText: 'Inspect Lockdown Static',
      accentColor: '#2563EB',
    },
    preMissionActors: [
      {
        id: 'gold',
        areaId: 'school_hallway',
        x: 2410,
        y: 0,
        facing: 1,
        mood: 'focused',
        paceRadius: 0,
      },
      {
        id: 'cyan',
        areaId: 'school_hallway',
        x: 2470,
        y: 0,
        facing: 1,
        mood: 'nervous',
        paceRadius: 0,
      },
      {
        id: 'teal',
        areaId: 'school_hallway',
        x: 2635,
        y: 0,
        facing: -1,
        mood: 'annoyed',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m8_step_hallway_jam: [
        {
          id: 'cyan',
          areaId: 'school_hallway',
          x: 2465,
          y: 0,
          facing: 1,
          mood: 'nervous',
          paceRadius: 0,
        },
        {
          id: 'teal',
          areaId: 'school_hallway',
          x: 2650,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
      m8_step_detention_spar: [
        {
          id: 'red',
          areaId: 'classroom_detention',
          x: 860,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'teal',
          areaId: 'classroom_detention',
          x: 960,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      school_hallway: { teal: 'neutral' },
      school_grounds: { cyan: 'happy', gold: 'happy' },
    },
  },
  m9_claw_machine_heist: {
    missionId: 'm9_claw_machine_heist',
    preMissionClue: {
      id: 'pre_m9_capacitor_signal',
      areaId: 'town_centre',
      x: 2150,
      y: 0,
      range: 100,
      label: 'M9 · Stray Prism Relay',
      promptText: 'Track Prism Relay',
      accentColor: '#F97316',
    },
    preMissionActors: [
      {
        id: 'orange',
        areaId: 'town_centre',
        x: 2075,
        y: 0,
        facing: 1,
        mood: 'happy',
        paceRadius: 0,
      },
      {
        id: 'purple',
        areaId: 'the_arcade',
        x: 1120,
        y: 0,
        facing: 1,
        mood: 'annoyed',
        paceRadius: 0,
      },
      {
        id: 'pink',
        areaId: 'the_arcade',
        x: 1365,
        y: 0,
        facing: -1,
        mood: 'smug',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m9_step_track_capacitor: [
        {
          id: 'purple',
          areaId: 'town_centre',
          x: 2225,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
      m9_step_arcade_claw_spar: [
        {
          id: 'purple',
          areaId: 'the_arcade',
          x: 1115,
          y: 0,
          facing: 1,
          mood: 'annoyed',
          paceRadius: 0,
        },
        {
          id: 'pink',
          areaId: 'the_arcade',
          x: 1365,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
        {
          id: 'black',
          areaId: 'the_arcade',
          x: 1445,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      the_arcade: { purple: 'happy', pink: 'neutral', orange: 'happy' },
    },
  },
  m10_jail_orb_interference: {
    missionId: 'm10_jail_orb_interference',
    preMissionClue: {
      id: 'clue_m10_jail_orb',
      areaId: 'greens_living_room',
      x: 520,
      y: 0,
      range: 135,
      label: "Black's Jail Orb Resonance",
      promptText: "Inspect Black's Jail Orb",
      accentColor: '#9333EA',
    },
    preMissionActors: [
      {
        id: 'black',
        areaId: 'greens_living_room',
        x: 475,
        y: 0,
        facing: 1,
        mood: 'annoyed',
        paceRadius: 0,
      },
      {
        id: 'blue',
        areaId: 'greens_living_room',
        x: 585,
        y: 0,
        facing: -1,
        mood: 'nervous',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m10_step1_orb_echo: [
        {
          id: 'black',
          areaId: 'neighbourhood_street',
          x: 1170,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
        {
          id: 'blue',
          areaId: 'neighbourhood_street',
          x: 1305,
          y: 0,
          facing: -1,
          mood: 'nervous',
          paceRadius: 0,
        },
        {
          id: 'green',
          areaId: 'neighbourhood_street',
          x: 1385,
          y: 0,
          facing: -1,
          mood: 'annoyed',
          paceRadius: 0,
        },
      ],
      m10_step2_street_ambush: [
        {
          id: 'blue',
          areaId: 'neighbourhood_street',
          x: 2710,
          y: 0,
          facing: 1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'black',
          areaId: 'neighbourhood_street',
          x: 2855,
          y: 0,
          facing: -1,
          mood: 'focused',
          paceRadius: 0,
        },
        {
          id: 'white',
          areaId: 'neighbourhood_street',
          x: 2945,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: { black: 'neutral', blue: 'happy' },
      neighbourhood_street: { black: 'smug', blue: 'happy' },
    },
  },
  m11_feedback_burnout: {
    missionId: 'm11_feedback_burnout',
    preMissionClue: {
      id: 'clue_m11_desert_sparks',
      areaId: 'sandy_desert',
      x: 2210,
      y: 0,
      range: 135,
      label: 'Scorched Limiter Sparks',
      promptText: 'Check Red’s Desert Outpost Sparks',
      accentColor: '#E11D48',
    },
    preMissionActors: [
      {
        id: 'red',
        areaId: 'sandy_desert',
        x: 2155,
        y: 0,
        facing: 1,
        mood: 'intense',
        paceRadius: 0,
      },
      {
        id: 'brown',
        areaId: 'sandy_desert',
        x: 2275,
        y: 0,
        facing: -1,
        mood: 'nervous',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m11_step1_outpost_surge: [
        {
          id: 'red',
          areaId: 'sandy_desert',
          x: 2560,
          y: 0,
          facing: 1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'white',
          areaId: 'sandy_desert',
          x: 2690,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
        {
          id: 'brown',
          areaId: 'sandy_desert',
          x: 2760,
          y: 0,
          facing: -1,
          mood: 'nervous',
          paceRadius: 0,
        },
      ],
      m11_step2_desert_burnout: [
        {
          id: 'green',
          areaId: 'sandy_desert',
          x: 2955,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
        {
          id: 'red',
          areaId: 'sandy_desert',
          x: 3065,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      sandy_desert: { red: 'neutral', brown: 'chill', green: 'focused' },
    },
  },
  m12_prism_fracture: {
    missionId: 'm12_prism_fracture',
    preMissionClue: {
      id: 'clue_m12_prism_array',
      areaId: 'town_centre',
      x: 3560,
      y: 0,
      range: 135,
      label: 'Prism Array Spire Signal',
      promptText: 'Inspect Town Hall Prism Signal',
      accentColor: '#A855F7',
    },
    preMissionActors: [
      {
        id: 'white',
        areaId: 'town_centre',
        x: 3495,
        y: 0,
        facing: 1,
        mood: 'smug',
        paceRadius: 0,
      },
      {
        id: 'teal',
        areaId: 'town_centre',
        x: 3625,
        y: 0,
        facing: -1,
        mood: 'intense',
        paceRadius: 0,
      },
    ],
    activeStepActors: {
      m12_step1_prism_array: [
        {
          id: 'white',
          areaId: 'town_hall',
          x: 1175,
          y: 0,
          facing: 1,
          mood: 'smug',
          paceRadius: 0,
        },
        {
          id: 'teal',
          areaId: 'town_hall',
          x: 1295,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'green',
          areaId: 'town_hall',
          x: 1345,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
      ],
      m12_step2_civic_climax: [
        {
          id: 'green',
          areaId: 'town_centre',
          x: 2585,
          y: 0,
          facing: 1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'black',
          areaId: 'town_centre',
          x: 2510,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
        {
          id: 'white',
          areaId: 'town_centre',
          x: 2735,
          y: 0,
          facing: -1,
          mood: 'smug',
          paceRadius: 0,
        },
        {
          id: 'blue',
          areaId: 'town_centre',
          x: 2805,
          y: 0,
          facing: -1,
          mood: 'intense',
          paceRadius: 0,
        },
        {
          id: 'grey',
          areaId: 'town_centre',
          x: 2425,
          y: 0,
          facing: 1,
          mood: 'focused',
          paceRadius: 0,
        },
      ],
    },
    aftermathMoodOverrides: {
      town_hall: { teal: 'neutral' },
      town_centre: { green: 'happy', blue: 'happy', black: 'smug' },
    },
  },

  m13_house_meeting_for_real: {
    missionId: 'm13_house_meeting_for_real',
    preMissionClue: {
      id: 'clue_m13_whiteboard',
      areaId: 'greens_living_room',
      x: 780,
      y: 0,
      range: 130,
      label: 'Five-Step Whiteboard',
      promptText: 'Call the House Meeting',
      accentColor: '#32CD32',
    },
    preMissionActors: [
      { id: 'green', areaId: 'greens_living_room', x: 470, y: 0, facing: 1, mood: 'annoyed', paceRadius: 0 },
      { id: 'blue', areaId: 'greens_living_room', x: 640, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
      { id: 'orange', areaId: 'greens_living_room', x: 720, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      { id: 'black', areaId: 'greens_living_room', x: 840, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      { id: 'red', areaId: 'greens_living_room', x: 920, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
    ],
    activeStepActors: {
      m13_s1_five_step_plan: [
        { id: 'blue', areaId: 'greens_living_room', x: 640, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'orange', areaId: 'greens_living_room', x: 720, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'black', areaId: 'greens_living_room', x: 845, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
        { id: 'red', areaId: 'greens_living_room', x: 925, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
      m13_s2_living_room_clash: [
        { id: 'orange', areaId: 'greens_living_room', x: 1245, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'black', areaId: 'greens_living_room', x: 1365, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
        { id: 'red', areaId: 'greens_living_room', x: 1425, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: { green: 'focused', black: 'annoyed', red: 'intense', orange: 'happy', blue: 'focused' },
    },
  },

  m14_route_16_blitz: {
    missionId: 'm14_route_16_blitz',
    preMissionClue: {
      id: 'clue_m14_relay_coil',
      areaId: 'neighbourhood_street',
      x: 560,
      y: 0,
      range: 130,
      label: 'Route 16 Relay Coil',
      promptText: 'Start Route 16 Blitz',
      accentColor: '#FF9800',
    },
    preMissionActors: [
      { id: 'orange', areaId: 'neighbourhood_street', x: 520, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
      { id: 'red', areaId: 'neighbourhood_street', x: 640, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      { id: 'turquoise', areaId: 'neighbourhood_street', x: 710, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
    ],
    activeStepActors: {
      m14_s1_oak_lane_sprint: [
        { id: 'turquoise', areaId: 'neighbourhood_street', x: 1055, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'red', areaId: 'neighbourhood_street', x: 1185, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
      m14_s2_town_centre_blitz: [
        { id: 'black', areaId: 'town_centre', x: 1330, y: 0, facing: 1, mood: 'annoyed', paceRadius: 0 },
        { id: 'orange', areaId: 'town_centre', x: 1395, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'red', areaId: 'town_centre', x: 1535, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      neighbourhood_street: { orange: 'happy', turquoise: 'happy' },
      town_centre: { black: 'smug', red: 'annoyed' },
    },
  },

  m15_order_in_the_court: {
    missionId: 'm15_order_in_the_court',
    preMissionClue: {
      id: 'clue_m15_court_warrant',
      areaId: 'town_centre',
      x: 3060,
      y: 0,
      range: 130,
      label: 'Town Hall Steps',
      promptText: 'Open Courtroom Hearing',
      accentColor: '#2563EB',
    },
    preMissionActors: [
      { id: 'blue', areaId: 'town_centre', x: 3020, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
      { id: 'green', areaId: 'town_centre', x: 3120, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
      { id: 'teal', areaId: 'town_centre', x: 3180, y: 0, facing: -1, mood: 'annoyed', paceRadius: 0 },
    ],
    activeStepActors: {
      m15_s1_courtroom_hearing: [
        { id: 'green', areaId: 'town_hall', x: 435, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'teal', areaId: 'town_hall', x: 605, y: 0, facing: -1, mood: 'annoyed', paceRadius: 0 },
        { id: 'white', areaId: 'town_hall', x: 690, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      ],
      m15_s2_northern_dampener: [
        { id: 'green', areaId: 'town_hall', x: 1320, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'teal', areaId: 'town_hall', x: 1390, y: 0, facing: 1, mood: 'intense', paceRadius: 0 },
        { id: 'white', areaId: 'town_hall', x: 1515, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      town_hall: { teal: 'happy', blue: 'happy' },
      town_centre: { green: 'focused', blue: 'happy' },
    },
  },

  m16_two_against_the_dunes: {
    missionId: 'm16_two_against_the_dunes',
    preMissionClue: {
      id: 'clue_m16_desert_truce',
      areaId: 'sandy_desert',
      x: 520,
      y: 0,
      range: 130,
      label: 'Western Dunes Rendezvous',
      promptText: 'Start Desert Truce',
      accentColor: '#1E293B',
    },
    preMissionActors: [
      { id: 'black', areaId: 'sandy_desert', x: 470, y: 0, facing: 1, mood: 'annoyed', paceRadius: 0 },
      { id: 'red', areaId: 'sandy_desert', x: 585, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
    ],
    activeStepActors: {
      m16_s1_perimeter_breach: [
        { id: 'red', areaId: 'sandy_desert', x: 2075, y: 0, facing: 1, mood: 'intense', paceRadius: 0 },
        { id: 'white', areaId: 'sandy_desert', x: 2235, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      sandy_desert: { black: 'smug', red: 'intense' },
    },
  },

  m17_core_meltdown: {
    missionId: 'm17_core_meltdown',
    preMissionClue: {
      id: 'clue_m17_lab_surge',
      areaId: 'turquoises_lab',
      x: 910,
      y: 0,
      range: 130,
      label: 'Overcharge Surge Monitor',
      promptText: 'Contain Core Meltdown',
      accentColor: '#EF4444',
    },
    preMissionActors: [
      { id: 'red', areaId: 'turquoises_lab', x: 865, y: 0, facing: 1, mood: 'intense', paceRadius: 0 },
      { id: 'turquoise', areaId: 'turquoises_lab', x: 985, y: 0, facing: -1, mood: 'nervous', paceRadius: 0 },
    ],
    activeStepActors: {
      m17_s1_vent_containment: [
        { id: 'turquoise', areaId: 'turquoises_lab', x: 1565, y: 0, facing: -1, mood: 'nervous', paceRadius: 0 },
      ],
      m17_s2_base_gate_burnoff: [
        { id: 'white', areaId: 'sandy_desert', x: 1865, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      turquoises_lab: { turquoise: 'focused' },
      sandy_desert: { red: 'happy', white: 'annoyed' },
    },
  },

  m18_full_spectrum_finale: {
    missionId: 'm18_full_spectrum_finale',
    preMissionClue: {
      id: 'clue_m18_prism_beacon',
      areaId: 'town_centre',
      x: 2660,
      y: 0,
      range: 135,
      label: 'Prism Core Convergence',
      promptText: 'Begin Full-Spectrum Finale',
      accentColor: '#9333EA',
    },
    preMissionActors: [
      { id: 'green', areaId: 'town_centre', x: 2595, y: 0, facing: 1, mood: 'intense', paceRadius: 0 },
      { id: 'blue', areaId: 'town_centre', x: 2665, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
      { id: 'orange', areaId: 'town_centre', x: 2735, y: 0, facing: -1, mood: 'nervous', paceRadius: 0 },
      { id: 'black', areaId: 'town_centre', x: 2805, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
    ],
    activeStepActors: {
      m18_s1_prism_core_climax: [
        { id: 'blue', areaId: 'town_centre', x: 3395, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'black', areaId: 'town_centre', x: 3445, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
        { id: 'white', areaId: 'town_centre', x: 3565, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
      ],
      m18_s2_roof_inspection_epilogue: [
        { id: 'rose', areaId: 'greens_living_room', x: 345, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'purple', areaId: 'greens_living_room', x: 405, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'pink', areaId: 'greens_living_room', x: 465, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'yellow', areaId: 'greens_living_room', x: 525, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'blue', areaId: 'greens_living_room', x: 600, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'orange', areaId: 'greens_living_room', x: 745, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'black', areaId: 'greens_living_room', x: 810, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
        { id: 'cyan', areaId: 'greens_living_room', x: 870, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'gold', areaId: 'greens_living_room', x: 925, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'magenta', areaId: 'greens_living_room', x: 975, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: {
        green: 'happy',
        blue: 'happy',
        orange: 'happy',
        black: 'smug',
        yellow: 'happy',
        pink: 'happy',
        cyan: 'happy',
        gold: 'happy',
        purple: 'happy',
        rose: 'happy',
        magenta: 'happy',
      },
      town_centre: { green: 'happy', blue: 'happy' },
    },
  },

  m19_quiet_hours: {
    missionId: 'm19_quiet_hours',
    preMissionClue: {
      id: 'clue_m19_quiet_hum',
      areaId: 'downtown_hospital_grounds',
      x: 420,
      y: 0,
      range: 110,
      label: 'M19 · Quiet-Band Hum',
      promptText: 'Investigate Quiet Hum',
      accentColor: '#475569',
    },
    preMissionActors: [
      { id: 'blue', areaId: 'downtown_hospital_grounds', x: 365, y: 0, facing: 1, mood: 'focused', paceRadius: 0 },
    ],
    activeStepActors: {
      m19_s1_hospital_reception_scan: [],
      m19_s2_civic_dead_air_clash: [
        { id: 'red', areaId: 'downtown_civic_boulevard', x: 3425, y: 0, facing: -1, mood: 'annoyed', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      downtown_hospital_grounds: { blue: 'focused' },
    },
  },

  m20_badge_and_interference: {
    missionId: 'm20_badge_and_interference',
    preMissionClue: {
      id: 'clue_m20_outage_log',
      areaId: 'downtown_police_station',
      x: 340,
      y: 0,
      range: 105,
      label: 'M20 · Precinct Outage Log',
      promptText: 'Review Outage Logs',
      accentColor: '#22C55E',
    },
    preMissionActors: [
      { id: 'silver', areaId: 'downtown_police_station', x: 410, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
    ],
    activeStepActors: {
      m20_s1_civic_witness_sweep: [
        { id: 'silver', areaId: 'downtown_civic_boulevard', x: 2685, y: -60, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
      m20_s2_shopping_concourse_intercept: [
        { id: 'black', areaId: 'downtown_shopping_centre', x: 1715, y: 0, facing: -1, mood: 'annoyed', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      downtown_police_station: { silver: 'focused' },
      downtown_shopping_centre: { black: 'focused' },
    },
  },

  m21_blind_spot: {
    missionId: 'm21_blind_spot',
    preMissionClue: {
      id: 'clue_m21_rooftop_junction',
      areaId: 'downtown_rooftops',
      x: 460,
      y: 0,
      range: 110,
      label: 'M21 · Rooftop Junction',
      promptText: 'Inspect Rooftop Junction',
      accentColor: '#F59E0B',
    },
    preMissionActors: [
      { id: 'orange', areaId: 'downtown_rooftops', x: 405, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
    ],
    activeStepActors: {
      m21_s1_rooftop_breaker_sequence: [],
      m21_s2_billboard_terrace_stand: [
        { id: 'red', areaId: 'downtown_rooftops', x: 3605, y: -64, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      downtown_rooftops: { orange: 'happy' },
    },
  },

  m22_double_exposure: {
    missionId: 'm22_double_exposure',
    preMissionClue: {
      id: 'clue_m22_bronze_camera_case',
      areaId: 'downtown_market_lane',
      x: 420,
      y: 0,
      range: 110,
      label: 'M22 · Market Camera Case',
      promptText: 'Inspect Camera Case',
      accentColor: '#334155',
    },
    preMissionActors: [
      { id: 'orange', areaId: 'downtown_market_lane', x: 490, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
    ],
    activeStepActors: {
      m22_s1_market_stall_coverup: [
        { id: 'bronze', areaId: 'downtown_market_lane', x: 2075, y: -48, facing: -1, mood: 'nervous', paceRadius: 0 },
        { id: 'charcoal', areaId: 'downtown_market_lane', x: 2145, y: -48, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
      m22_s2_oak_lane_ambush: [
        { id: 'red', areaId: 'neighbourhood_street', x: 2330, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      downtown_market_lane: { bronze: 'focused', charcoal: 'focused' },
    },
  },

  m23_moss_and_static: {
    missionId: 'm23_moss_and_static',
    preMissionClue: {
      id: 'clue_m23_trailhead_cable',
      areaId: 'forest_edge_trail',
      x: 260,
      y: 0,
      range: 110,
      label: 'M23 · Buried Fibre Seam',
      promptText: 'Check Buried Seam',
      accentColor: '#2563EB',
    },
    preMissionActors: [],
    activeStepActors: {
      m23_s1_creek_cable_trace: [
        { id: 'cyan', areaId: 'forest_creek_crossing', x: 3260, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
      m23_s2_root_hollow_relay: [
        { id: 'white', areaId: 'forest_hollow_grotto', x: 1320, y: -16, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      forest_creek_crossing: { cyan: 'focused' },
    },
  },

  m24_hollow_signal: {
    missionId: 'm24_hollow_signal',
    preMissionClue: {
      id: 'clue_m24_desert_relay_log',
      areaId: 'sandy_desert',
      x: 2560,
      y: 0,
      range: 115,
      label: 'M24 · Signature Audit Slate',
      promptText: 'Inspect Audit Slate',
      accentColor: '#94A3B8',
    },
    preMissionActors: [],
    activeStepActors: {
      m24_s1_desert_archive_audit: [],
      m24_s2_civic_square_dead_air: [
        { id: 'grey', areaId: 'town_centre', x: 3530, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
        { id: 'green', areaId: 'town_centre', x: 3340, y: 0, facing: 1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      town_centre: { green: 'nervous' },
    },
  },

  m25_when_colours_fade: {
    missionId: 'm25_when_colours_fade',
    preMissionClue: {
      id: 'clue_m25_dead_air_window',
      areaId: 'greens_living_room',
      x: 600,
      y: 0,
      range: 110,
      label: 'M25 · Dead Air Static',
      promptText: 'Check Static Window',
      accentColor: '#16A34A',
    },
    preMissionActors: [],
    activeStepActors: {
      m25_s1_house_basement_shield: [
        { id: 'orange', areaId: 'greens_basement', x: 745, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
      m25_s2_front_yard_drill: [
        { id: 'white', areaId: 'greens_front_yard', x: 1185, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: { blue: 'focused', orange: 'happy' },
    },
  },

  m26_quiet_exit: {
    missionId: 'm26_quiet_exit',
    preMissionClue: {
      id: 'clue_m26_school_pa_hum',
      areaId: 'school_grounds',
      x: 380,
      y: 0,
      range: 110,
      label: 'M26 · Buzzing School PA',
      promptText: 'Inspect Courtyard PA',
      accentColor: '#2563EB',
    },
    preMissionActors: [],
    activeStepActors: {
      m26_s1_hallway_relay_jam: [
        { id: 'teal', areaId: 'school_hallway', x: 1695, y: 0, facing: -1, mood: 'annoyed', paceRadius: 0 },
      ],
      m26_s2_school_gate_stand: [
        { id: 'red', areaId: 'school_grounds', x: 2495, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      school_grounds: { cyan: 'happy', gold: 'happy' },
    },
  },

  m27_blackout_sprint: {
    missionId: 'm27_blackout_sprint',
    preMissionClue: {
      id: 'clue_m27_woodland_conduit',
      areaId: 'forest_deep_woods',
      x: 320,
      y: 0,
      range: 110,
      label: 'M27 · Woodland Breaker Line',
      promptText: 'Inspect Mossy Conduit',
      accentColor: '#F59E0B',
    },
    preMissionActors: [],
    activeStepActors: {
      m27_s1_forest_manifold_sequence: [
        { id: 'yellow', areaId: 'forest_deep_woods', x: 2660, y: -28, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
      m27_s2_grotto_gate_clash: [
        { id: 'black', areaId: 'forest_hollow_grotto', x: 1320, y: -16, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      forest_deep_woods: { yellow: 'happy' },
    },
  },

  m28_unbonded: {
    missionId: 'm28_unbonded',
    preMissionClue: {
      id: 'clue_m28_manual_uplink',
      areaId: 'downtown_civic_boulevard',
      x: 520,
      y: 0,
      range: 110,
      label: 'M28 · Manual Uplink Trace',
      promptText: 'Check Scrambler Feed',
      accentColor: '#334155',
    },
    preMissionActors: [],
    activeStepActors: {
      m28_s1_boulevard_scrambler: [
        { id: 'bronze', areaId: 'downtown_civic_boulevard', x: 2710, y: -60, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
      m28_s2_town_hall_intercept: [
        { id: 'white', areaId: 'town_hall', x: 1265, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      downtown_civic_boulevard: { silver: 'focused', bronze: 'happy' },
    },
  },

  m29_masterminds_echo: {
    missionId: 'm29_masterminds_echo',
    preMissionClue: {
      id: 'clue_m29_cipher_console',
      areaId: 'turquoises_lab',
      x: 520,
      y: 0,
      range: 110,
      label: 'M29 · Reset Key Console',
      promptText: 'Inspect Reset Console',
      accentColor: '#0EA5E9',
    },
    preMissionActors: [],
    activeStepActors: {
      m29_s1_lab_counter_harmonic: [
        { id: 'turquoise', areaId: 'turquoises_lab', x: 1695, y: 0, facing: -1, mood: 'focused', paceRadius: 0 },
      ],
      m29_s2_square_vanguard: [
        { id: 'green', areaId: 'town_centre', x: 2510, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      turquoises_lab: { turquoise: 'happy' },
    },
  },

  m30_full_spectrum: {
    missionId: 'm30_full_spectrum',
    preMissionClue: {
      id: 'clue_m30_full_spectrum_banner',
      areaId: 'town_centre',
      x: 1860,
      y: 0,
      range: 115,
      label: 'M30 · Full Spectrum Staging',
      promptText: 'Inspect Spectrum Key',
      accentColor: '#D97706',
    },
    preMissionActors: [],
    activeStepActors: {
      m30_s1_civic_hub_finale: [
        { id: 'white', areaId: 'town_centre', x: 3480, y: 0, facing: -1, mood: 'intense', paceRadius: 0 },
        { id: 'grey', areaId: 'town_centre', x: 3565, y: 0, facing: -1, mood: 'neutral', paceRadius: 0 },
      ],
      m30_s2_true_colours_epilogue: [
        { id: 'blue', areaId: 'greens_living_room', x: 560, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'orange', areaId: 'greens_living_room', x: 635, y: 0, facing: 1, mood: 'happy', paceRadius: 0 },
        { id: 'black', areaId: 'greens_living_room', x: 730, y: 0, facing: -1, mood: 'smug', paceRadius: 0 },
        { id: 'red', areaId: 'greens_living_room', x: 805, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'turquoise', areaId: 'greens_living_room', x: 875, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
        { id: 'silver', areaId: 'greens_living_room', x: 945, y: 0, facing: -1, mood: 'happy', paceRadius: 0 },
      ],
    },
    aftermathMoodOverrides: {
      greens_living_room: {
        blue: 'happy',
        orange: 'happy',
        black: 'smug',
        red: 'happy',
        turquoise: 'happy',
        silver: 'happy',
      },
      town_centre: { silver: 'happy' },
    },
  },
};

export const ALL_STORY_WORLD_STAGING = ACT_1_WORLD_STAGING;

/**
 * Campaign-wide post-scene character continuity & autonomous travel directives.
 * Any visible non-exiting actor not listed here automatically stays grounded in the area
 * at their settled scene position instead of vanishing.
 */
export const STORY_SCENE_CONTINUITY_DIRECTIVES: Partial<
  Record<string, StoryCharacterDirective[]>
> = {
  // Mission 1: Blue & Black follow Green from Living Room out to Front Yard, then stay on watch
  m1_opening: [
    { id: 'blue', mode: 'follow_player', mood: 'nervous' },
    { id: 'black', mode: 'follow_player', mood: 'focused' },
  ],
  m1_front_yard_scene: [
    { id: 'blue', mode: 'stay', mood: 'nervous' },
    { id: 'black', mode: 'stay', mood: 'focused' },
  ],
  m1_resolution: [{ id: 'red', mode: 'stay', mood: 'annoyed' }],

  // Mission 2: Silver stays by his Waffle Stand; Purple enters Arcade after chase; group stays inside Arcade
  m2_opening: [{ id: 'silver', mode: 'stay', mood: 'chill' }],
  m2_arcade_confront: [
    { id: 'purple', mode: 'stay', mood: 'neutral' },
    { id: 'pink', mode: 'stay', mood: 'smug' },
    { id: 'green', mode: 'stay', mood: 'focused' },
  ],

  // Mission 3: Red accompanies White west across Sandy Desert to Turquoise's Lab Exterior
  m3_opening: [{ id: 'red', mode: 'follow_player', mood: 'intense' }],
  m3_resolution: [{ id: 'red', mode: 'stay', mood: 'intense' }],

  // Mission 4: Gold & Cyan remain in school grounds; Judge Teal remains in hallway; Orange stays in Room 104
  m4_opening: [
    { id: 'gold', mode: 'stay', mood: 'focused' },
    { id: 'cyan', mode: 'stay', mood: 'happy' },
  ],
  m4_hallway_scene: [{ id: 'teal', mode: 'stay', mood: 'annoyed' }],
  m4_classroom_confront: [{ id: 'orange', mode: 'stay', mood: 'happy' }],

  // Mission 5: Magenta stays at Rainbow Mart; Red visibly bolts east toward Sandy Desert after Civic Square spar
  m5_opening: [{ id: 'magenta', mode: 'stay', mood: 'annoyed' }],
  m5_resolution: [
    {
      id: 'red',
      mode: 'leave_to_area',
      destinationAreaId: 'sandy_desert',
      destinationX: 1120,
      destinationFacing: 1,
      speed: 6.0,
      mood: 'smug',
    },
  ],

  // Mission 6: Brown remains by Red's Outpost; Green & White stay grounded on Eastern Ridge after Act I finale
  m6_opening: [{ id: 'brown', mode: 'stay', mood: 'nervous' }],
  m6_act1_finale: [
    { id: 'green', mode: 'stay', mood: 'annoyed' },
    { id: 'white', mode: 'stay', mood: 'smug' },
  ],

  // Mission 7: Blue stays and accompanies Green out of the house all the way into Turquoise's Lab!
  m7_opening: [{ id: 'blue', mode: 'follow_player', mood: 'focused' }],
  m7_step_briefing_scene: [
    { id: 'blue', mode: 'travel_to_point', targetX: 1620, speed: 4.4, mood: 'focused' },
    { id: 'turquoise', mode: 'travel_to_point', targetX: 1740, speed: 3.8, mood: 'focused' },
  ],
  m7_step_spar_scene: [
    { id: 'green', mode: 'stay', mood: 'neutral' },
    { id: 'turquoise', mode: 'stay', mood: 'happy' },
  ],

  // Mission 8: Judge Teal & Cyan move east down School Hallway; Teal enters Room 106 after clearing the jam
  m8_opening: [
    { id: 'gold', mode: 'stay', mood: 'annoyed' },
    { id: 'cyan', mode: 'travel_to_point', targetX: 2465, speed: 4.2, mood: 'nervous' },
    { id: 'teal', mode: 'travel_to_point', targetX: 2650, speed: 4.6, mood: 'annoyed' },
  ],
  m8_step_jam_scene: [
    { id: 'cyan', mode: 'stay', mood: 'nervous' },
    {
      id: 'teal',
      mode: 'leave_to_area',
      destinationAreaId: 'classroom_detention',
      destinationX: 960,
      destinationFacing: -1,
      speed: 4.4,
      mood: 'annoyed',
    },
  ],
  m8_post_spar_scene: [
    { id: 'teal', mode: 'stay', mood: 'neutral' },
    { id: 'red', mode: 'stay', mood: 'annoyed' },
  ],

  // Mission 9: Pink heads into The Arcade; Purple stays outside then steps inside The Arcade
  m9_opening: [
    { id: 'purple', mode: 'stay', mood: 'annoyed' },
    {
      id: 'pink',
      mode: 'leave_to_area',
      destinationAreaId: 'the_arcade',
      destinationX: 1365,
      destinationFacing: -1,
      speed: 4.0,
      mood: 'smug',
    },
  ],
  m9_step_trace_scene: [
    {
      id: 'purple',
      mode: 'leave_to_area',
      destinationAreaId: 'the_arcade',
      destinationX: 1115,
      destinationFacing: 1,
      speed: 4.5,
      mood: 'annoyed',
    },
  ],
  m9_post_spar_scene: [
    { id: 'purple', mode: 'stay', mood: 'happy' },
    { id: 'pink', mode: 'stay', mood: 'neutral' },
    { id: 'black', mode: 'stay', mood: 'focused' },
  ],

  // Mission 10: Blue & Green accompany Black out to Oak Lane; Blue stays with Black eastbound; White exits east
  m10_opening_scene: [
    { id: 'blue', mode: 'follow_player', mood: 'nervous' },
    { id: 'green', mode: 'follow_player', mood: 'annoyed' },
  ],
  m10_step1_scene: [
    { id: 'blue', mode: 'follow_player', mood: 'intense' },
    { id: 'green', mode: 'stay', mood: 'focused' },
  ],
  m10_step2_scene: [
    { id: 'black', mode: 'stay', mood: 'smug' },
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'town_centre',
      destinationX: 3560,
      destinationFacing: 1,
      speed: 4.8,
      mood: 'smug',
    },
  ],

  // Mission 11: Brown accompanies Red east across the dunes; White retreats east toward his dome
  m11_opening_scene: [{ id: 'brown', mode: 'follow_player', mood: 'nervous' }],
  m11_step1_scene: [
    { id: 'brown', mode: 'stay', mood: 'nervous' },
    { id: 'white', mode: 'travel_to_point', targetX: 3200, speed: 5.2, mood: 'smug' },
  ],
  m11_step2_scene: [
    { id: 'red', mode: 'stay', mood: 'neutral' },
  ],

  // Mission 12: Judge Teal marches inside Town Hall; Green steps out to Civic Square; White heads east after climax
  m12_opening_scene: [
    {
      id: 'teal',
      mode: 'leave_to_area',
      destinationAreaId: 'town_hall',
      destinationX: 1295,
      destinationFacing: -1,
      speed: 4.6,
      mood: 'intense',
    },
  ],
  m12_step1_scene: [
    { id: 'teal', mode: 'stay', mood: 'intense' },
    {
      id: 'green',
      mode: 'leave_to_area',
      destinationAreaId: 'town_centre',
      destinationX: 2585,
      destinationFacing: 1,
      speed: 4.8,
      mood: 'intense',
    },
  ],
  m12_post_spar_scene: [
    { id: 'blue', mode: 'stay', mood: 'happy' },
    { id: 'black', mode: 'stay', mood: 'smug' },
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'sandy_desert',
      destinationX: 2790,
      destinationFacing: -1,
      speed: 4.6,
      mood: 'annoyed',
    },
  ],

  // Mission 13: White walks out the front door; housemates stay in Living Room; Orange sprints out front door after spar
  m13_opening: [
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'greens_front_yard',
      destinationX: 1800,
      destinationFacing: 1,
      speed: 4.6,
      mood: 'smug',
    },
    { id: 'blue', mode: 'travel_to_point', targetX: 640, speed: 3.4, mood: 'focused' },
    { id: 'orange', mode: 'travel_to_point', targetX: 720, speed: 3.6, mood: 'happy' },
    { id: 'black', mode: 'travel_to_point', targetX: 845, speed: 3.2, mood: 'smug' },
    { id: 'red', mode: 'travel_to_point', targetX: 925, speed: 3.6, mood: 'intense' },
  ],
  m13_step1_plan: [
    { id: 'blue', mode: 'stay', mood: 'focused' },
    { id: 'orange', mode: 'travel_to_point', targetX: 1245, speed: 3.8, mood: 'happy' },
    { id: 'black', mode: 'travel_to_point', targetX: 1365, speed: 3.4, mood: 'smug' },
    { id: 'red', mode: 'travel_to_point', targetX: 1425, speed: 3.8, mood: 'happy' },
  ],
  m13_post_spar: [
    { id: 'black', mode: 'stay', mood: 'annoyed' },
    {
      id: 'orange',
      mode: 'leave_to_area',
      destinationAreaId: 'neighbourhood_street',
      destinationX: 560,
      destinationFacing: 1,
      speed: 6.4,
      mood: 'happy',
    },
  ],

  // Mission 14: Turquoise & Red move ahead to Oak Lane bus stop checkpoint; after Town Centre spar cast stays present
  m14_opening: [
    { id: 'turquoise', mode: 'travel_to_point', targetX: 1055, speed: 3.9, mood: 'focused' },
    { id: 'red', mode: 'travel_to_point', targetX: 1185, speed: 5.2, mood: 'intense' },
  ],
  m14_step1_sprint: [{ id: 'turquoise', mode: 'stay', mood: 'focused' }],
  m14_step2_handoff: [
    { id: 'red', mode: 'stay', mood: 'annoyed' },
    { id: 'orange', mode: 'stay', mood: 'happy' },
  ],

  // Mission 15: Green accompanies Blue into Town Hall; Judge Teal marches inside ahead; White retreats to Town Centre after spar
  m15_opening: [
    { id: 'green', mode: 'follow_player', mood: 'focused' },
    {
      id: 'teal',
      mode: 'leave_to_area',
      destinationAreaId: 'town_hall',
      destinationX: 605,
      destinationFacing: -1,
      speed: 4.8,
      mood: 'annoyed',
    },
  ],
  m15_step1_hearing: [
    { id: 'green', mode: 'travel_to_point', targetX: 1320, speed: 4.6, mood: 'focused' },
    { id: 'teal', mode: 'travel_to_point', targetX: 1390, speed: 4.4, mood: 'intense' },
  ],
  m15_post_spar: [
    { id: 'green', mode: 'stay', mood: 'happy' },
    { id: 'teal', mode: 'stay', mood: 'happy' },
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'town_centre',
      destinationX: 3920,
      destinationFacing: 1,
      speed: 4.8,
      mood: 'annoyed',
    },
  ],

  // Mission 16: Red sprints autonomously east across the dunes to White's outer pylons; White retreats east after spar
  m16_opening: [
    { id: 'red', mode: 'travel_to_point', targetX: 2075, speed: 6.2, mood: 'intense' },
  ],
  m16_post_spar: [
    { id: 'red', mode: 'stay', mood: 'intense' },
    { id: 'white', mode: 'travel_to_point', targetX: 3220, speed: 5.0, mood: 'annoyed' },
  ],

  // Mission 17: Black stays lounging near lab doorway; Turquoise moves to security terminal; White stays by gates after spar
  m17_opening: [
    { id: 'black', mode: 'stay', mood: 'smug' },
    { id: 'turquoise', mode: 'travel_to_point', targetX: 1565, speed: 4.2, mood: 'nervous' },
  ],
  m17_step1_vent: [{ id: 'turquoise', mode: 'stay', mood: 'focused' }],
  m17_post_spar: [{ id: 'white', mode: 'stay', mood: 'annoyed' }],

  // Mission 18: Full team accompanies Green to the Prism Core, then rushes back with Green to the Living Room epilogue
  m18_opening: [
    { id: 'blue', mode: 'follow_player', mood: 'focused' },
    { id: 'black', mode: 'follow_player', mood: 'focused' },
    { id: 'orange', mode: 'follow_player', mood: 'happy' },
    { id: 'red', mode: 'follow_player', mood: 'intense' },
  ],
  m18_post_spar: [
    { id: 'blue', mode: 'follow_player', mood: 'happy' },
    { id: 'black', mode: 'follow_player', mood: 'smug' },
    { id: 'white', mode: 'travel_to_point', targetX: 3940, speed: 4.2, mood: 'annoyed' },
  ],
  m18_step2_epilogue: [
    { id: 'blue', mode: 'stay', mood: 'happy' },
    { id: 'orange', mode: 'stay', mood: 'happy' },
    { id: 'black', mode: 'stay', mood: 'smug' },
    { id: 'yellow', mode: 'stay', mood: 'happy' },
    { id: 'pink', mode: 'stay', mood: 'happy' },
    { id: 'cyan', mode: 'stay', mood: 'happy' },
    { id: 'gold', mode: 'stay', mood: 'happy' },
    { id: 'purple', mode: 'stay', mood: 'happy' },
    { id: 'rose', mode: 'stay', mood: 'happy' },
    { id: 'magenta', mode: 'stay', mood: 'happy' },
  ],

  // Mission 19: Red exits east after Civic Boulevard confrontation
  m19_step2_civic_ambush: [
    {
      id: 'red',
      mode: 'leave_to_area',
      destinationAreaId: 'sandy_desert',
      destinationX: 2180,
      destinationFacing: -1,
      speed: 5.4,
      mood: 'annoyed',
    },
  ],

  // Mission 20: Silver accompanies Green out onto Civic Boulevard; Black stays in atrium; Orange bolts for rooftops
  m20_opening: [{ id: 'silver', mode: 'follow_player', mood: 'focused' }],
  m20_step1_boulevard_check: [
    { id: 'silver', mode: 'stay', mood: 'focused' },
    { id: 'bronze', mode: 'stay', mood: 'neutral' },
    { id: 'maroon', mode: 'stay', mood: 'annoyed' },
  ],
  m20_post_spar: [
    { id: 'black', mode: 'stay', mood: 'focused' },
    {
      id: 'orange',
      mode: 'leave_to_area',
      destinationAreaId: 'downtown_rooftops',
      destinationX: 460,
      destinationFacing: 1,
      speed: 6.2,
      mood: 'happy',
    },
  ],

  // Mission 21: Grey withdraws after breakers drop; Red leaps off toward Market Lane after Orange jukes him
  m21_step2_rooftop_stand: [
    {
      id: 'red',
      mode: 'leave_to_area',
      destinationAreaId: 'downtown_market_lane',
      destinationX: 3400,
      destinationFacing: -1,
      speed: 5.8,
      mood: 'annoyed',
    },
  ],

  // Mission 22: Orange holds watch in Market Lane; Bronze & Charcoal secure footage; Red storms off east
  m22_opening: [{ id: 'orange', mode: 'stay', mood: 'focused' }],
  m22_step1_market_exposal: [
    { id: 'bronze', mode: 'stay', mood: 'focused' },
    { id: 'charcoal', mode: 'stay', mood: 'focused' },
  ],
  m22_post_spar: [
    {
      id: 'red',
      mode: 'leave_to_area',
      destinationAreaId: 'sandy_desert',
      destinationX: 1960,
      destinationFacing: 1,
      speed: 5.8,
      mood: 'annoyed',
    },
  ],

  // Mission 23: Cyan stays along Creek Crossing; White storms off toward his desert base after Grey's broadcast
  m23_step1_creek_trace: [{ id: 'cyan', mode: 'stay', mood: 'focused' }],
  m23_step2_hollow_white_encounter: [
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'sandy_desert',
      destinationX: 2560,
      destinationFacing: -1,
      speed: 5.4,
      mood: 'intense',
    },
  ],

  // Mission 24: After Grey triggers Stage Three Dead Air and exits, Green regroups at the House
  m24_post_spar: [
    {
      id: 'green',
      mode: 'leave_to_area',
      destinationAreaId: 'greens_living_room',
      destinationX: 620,
      destinationFacing: 1,
      speed: 4.8,
      mood: 'nervous',
    },
  ],

  // Mission 25: Blue heads out for COLOURS High; White holds watch outside the house
  m25_opening: [
    { id: 'blue', mode: 'stay', mood: 'focused' },
    { id: 'orange', mode: 'stay', mood: 'happy' },
    { id: 'black', mode: 'stay', mood: 'focused' },
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'greens_front_yard',
      destinationX: 1185,
      destinationFacing: -1,
      speed: 4.4,
      mood: 'intense',
    },
  ],
  m25_step1_basement_plan: [{ id: 'orange', mode: 'stay', mood: 'happy' }],
  m25_step2_white_drill: [
    { id: 'white', mode: 'stay', mood: 'focused' },
    {
      id: 'blue',
      mode: 'leave_to_area',
      destinationAreaId: 'school_grounds',
      destinationX: 420,
      destinationFacing: 1,
      speed: 5.0,
      mood: 'focused',
    },
  ],

  // Mission 26: Cyan & Gold remain safe in courtyard; Teal holds hallway; Red agrees to hold off until Orange cuts Forest relay
  m26_opening: [
    { id: 'cyan', mode: 'stay', mood: 'focused' },
    { id: 'gold', mode: 'stay', mood: 'focused' },
  ],
  m26_step1_hallway_splitter: [{ id: 'teal', mode: 'stay', mood: 'annoyed' }],
  m26_post_spar: [{ id: 'red', mode: 'stay', mood: 'focused' }],

  // Mission 27: Yellow celebrates in clearing; Black heads downtown to sever Grey's manual scrambler
  m27_step1_backup_cut: [{ id: 'yellow', mode: 'stay', mood: 'happy' }],
  m27_step2_black_calibration: [
    {
      id: 'black',
      mode: 'leave_to_area',
      destinationAreaId: 'downtown_civic_boulevard',
      destinationX: 480,
      destinationFacing: 1,
      speed: 5.2,
      mood: 'smug',
    },
  ],

  // Mission 28: Silver & Bronze coordinate Downtown; White heads to Civic Square for the final showdown
  m28_opening: [{ id: 'silver', mode: 'stay', mood: 'focused' }],
  m28_step1_boulevard_trace: [{ id: 'bronze', mode: 'stay', mood: 'focused' }],
  m28_post_spar: [
    {
      id: 'white',
      mode: 'leave_to_area',
      destinationAreaId: 'town_centre',
      destinationX: 3480,
      destinationFacing: -1,
      speed: 5.0,
      mood: 'focused',
    },
  ],

  // Mission 29: Turquoise remains at her lab console; Green leads the push into Civic Square
  m29_opening: [
    { id: 'orange', mode: 'stay', mood: 'happy' },
    { id: 'turquoise', mode: 'travel_to_point', targetX: 1695, speed: 4.0, mood: 'focused' },
  ],
  m29_step1_grey_echo: [{ id: 'turquoise', mode: 'stay', mood: 'happy' }],
  m29_step2_green_vanguard: [{ id: 'green', mode: 'stay', mood: 'happy' }],

  // Mission 30: Blue & Orange flank Green into Civic Square; Silver escorts Grey away; everyone gathers home
  m30_opening: [
    { id: 'blue', mode: 'follow_player', mood: 'focused' },
    { id: 'orange', mode: 'follow_player', mood: 'happy' },
    { id: 'black', mode: 'stay', mood: 'smug' },
    { id: 'red', mode: 'stay', mood: 'intense' },
    { id: 'white', mode: 'travel_to_point', targetX: 3480, speed: 5.0, mood: 'intense' },
  ],
  m30_post_spar: [
    { id: 'blue', mode: 'follow_player', mood: 'happy' },
    { id: 'orange', mode: 'follow_player', mood: 'happy' },
    { id: 'silver', mode: 'stay', mood: 'happy' },
    {
      id: 'grey',
      mode: 'leave_to_area',
      destinationAreaId: 'town_hall',
      destinationX: 1220,
      destinationFacing: -1,
      speed: 3.6,
      mood: 'neutral',
    },
  ],
  m30_epilogue_scene: [
    { id: 'blue', mode: 'stay', mood: 'happy' },
    { id: 'orange', mode: 'stay', mood: 'happy' },
    { id: 'black', mode: 'stay', mood: 'smug' },
    { id: 'red', mode: 'stay', mood: 'happy' },
    { id: 'turquoise', mode: 'stay', mood: 'happy' },
    { id: 'silver', mode: 'stay', mood: 'happy' },
  ],
};

/**
 * Step-level companion definitions ensuring traveling allies keep accompanying the player
 * across steps, doors, and fast-travel without vanishing or duplicating.
 */
export const STORY_STEP_COMPANIONS: Partial<Record<string, ColouriteNpcId[]>> = {
  m1_step_front_yard: ['blue', 'black'],
  m3_step_lab_siphon: ['red'],
  m7_step_lab_briefing: ['blue'],
  m10_step1_orb_echo: ['blue', 'green'],
  m10_step2_street_ambush: ['blue'],
  m11_step1_outpost_surge: ['brown'],
  m15_s1_courtroom_hearing: ['green'],
  m18_s1_prism_core_climax: ['blue', 'black', 'orange', 'red'],
  m18_s2_roof_inspection_epilogue: ['blue', 'black', 'orange'],
  m20_s1_civic_witness_sweep: ['silver'],
  m30_s1_civic_hub_finale: ['blue', 'orange'],
  m30_s2_true_colours_epilogue: ['blue', 'orange'],
};

export function getPostSceneDirectives(
  scene: StorySceneDefinition
): StoryCharacterDirective[] {
  const inline = scene.postSceneDirectives ?? [];
  const mapped = STORY_SCENE_CONTINUITY_DIRECTIVES[scene.id] ?? [];
  if (inline.length === 0) return mapped;
  if (mapped.length === 0) return inline;
  const byId = new Map<ColouriteNpcId, StoryCharacterDirective>();
  for (const d of mapped) byId.set(d.id, d);
  for (const d of inline) byId.set(d.id, d);
  return Array.from(byId.values());
}

export function getStepCompanions(step: StoryMissionStep | null | undefined): ColouriteNpcId[] {
  if (!step) return [];
  const merged = new Set<ColouriteNpcId>([
    ...(STORY_STEP_COMPANIONS[step.id] ?? []),
    ...(step.companions ?? []),
  ]);
  return Array.from(merged);
}

export interface StoryWorldStateSnapshot {
  activeMissionId: StoryMissionId | null;
  activeStepIndex: number;
  startedMissionIds: StoryMissionId[];
  completedMissionIds: StoryMissionId[];
}

export function getMissionWorldPhase(
  missionId: StoryMissionId,
  story: StoryWorldStateSnapshot
): StoryWorldPhase {
  if (story.completedMissionIds.includes(missionId)) {
    return "post_mission";
  }
  if (
    story.activeMissionId === missionId &&
    (story.startedMissionIds.includes(missionId) || story.activeStepIndex > 0)
  ) {
    return "active_mission";
  }
  return "pre_mission";
}

export interface ResolvedAreaStoryWorldStaging {
  phase: StoryWorldPhase | null;
  missionId: StoryMissionId | null;
  stagedActors: StoryWorldActorStageSpec[];
  preMissionClue: StoryPreMissionClueSpec | null;
  aftermathMoodOverrides: Partial<Record<ColouriteNpcId, ColouriteMood>>;
}

export function resolveAreaStoryWorldStaging(
  areaId: AreaId,
  story: StoryWorldStateSnapshot | null | undefined
): ResolvedAreaStoryWorldStaging {
  const aftermathMoodOverrides: Partial<Record<ColouriteNpcId, ColouriteMood>> = {};
  if (!story) {
    return {
      phase: null,
      missionId: null,
      stagedActors: [],
      preMissionClue: null,
      aftermathMoodOverrides,
    };
  }

  // Apply post-mission aftermath moods in chronological mission order
  for (const mission of ALL_STORY_MISSIONS) {
    if (!story.completedMissionIds.includes(mission.id)) continue;
    const overrides = ACT_1_WORLD_STAGING[mission.id]?.aftermathMoodOverrides[areaId];
    if (overrides) {
      Object.assign(aftermathMoodOverrides, overrides);
    }
  }

  if (!story.activeMissionId) {
    return {
      phase: Object.keys(aftermathMoodOverrides).length > 0 ? "post_mission" : null,
      missionId: null,
      stagedActors: [],
      preMissionClue: null,
      aftermathMoodOverrides,
    };
  }

  const activeMission = findStoryMissionById(story.activeMissionId);
  const stagingDef = activeMission ? ACT_1_WORLD_STAGING[activeMission.id] : undefined;
  if (!activeMission || !stagingDef) {
    return {
      phase: Object.keys(aftermathMoodOverrides).length > 0 ? "post_mission" : null,
      missionId: null,
      stagedActors: [],
      preMissionClue: null,
      aftermathMoodOverrides,
    };
  }

  const worldPhase = getMissionWorldPhase(activeMission.id, story);

  if (worldPhase === "pre_mission") {
    const clue =
      stagingDef.preMissionClue.areaId === areaId ? stagingDef.preMissionClue : null;
    const actors = stagingDef.preMissionActors.filter((a) => a.areaId === areaId);
    return {
      phase: clue || actors.length > 0 ? "pre_mission" : null,
      missionId: activeMission.id,
      stagedActors: actors,
      preMissionClue: clue,
      aftermathMoodOverrides,
    };
  }

  if (worldPhase === "active_mission") {
    const step = activeMission.steps[story.activeStepIndex];
    const actors =
      step && step.areaId === areaId
        ? (stagingDef.activeStepActors[step.id] ?? []).filter((a) => a.areaId === areaId)
        : [];
    return {
      phase: step && step.areaId === areaId ? "active_mission" : null,
      missionId: activeMission.id,
      stagedActors: actors,
      preMissionClue: null,
      aftermathMoodOverrides,
    };
  }

  return {
    phase: Object.keys(aftermathMoodOverrides).length > 0 ? "post_mission" : null,
    missionId: null,
    stagedActors: [],
    preMissionClue: null,
    aftermathMoodOverrides,
  };
}
