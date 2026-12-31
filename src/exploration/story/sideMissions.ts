import { StorySideMissionDefinition, StorySideMissionId } from "../types";
import { beat } from "./beat";

// ── 3 ACT I SIDE MISSIONS: TURQUOISE'S STABILISER RELAY CHECKS ───────────────
export const ACT_1_SIDE_MISSIONS: StorySideMissionDefinition[] = [
  {
    id: 'relay_neighbourhood',
    title: 'Stabiliser Relay #1 · Oak Lane',
    subtitle: "Near Silver's Waffle Stand (Neighbourhood Street)",
    areaId: 'neighbourhood_street',
    areaLabel: 'Neighbourhood Street',
    x: 2240,
    y: 0,
    range: 120,
    promptText: 'Calibrate Oak Lane Relay',
    scene: {
      id: 'side_relay_neighbourhood_scene',
      episodeLabel: 'SIDE MISSION · TURQUOISE RELAY 1/3',
      sceneTitle: 'Oak Lane Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'silver', offsetX: 110, facing: -1, mood: 'happy', gesture: 'none' },
      ],
      beats: [
        beat(
          'turquoise',
          'neutral',
          'focused',
          "Turquoise's pocket intercom chirps as the brass relay coil flips from violet static to steady teal.",
          "Oak Lane relay calibrated. Readings dropped forty percent — tell Silver his waffle iron should stop levitating now.",
          { delivery: 'intercom', isIntercom: true, gesture: 'intercom_wave', fx: 'violet_sparks' }
        ),
        beat(
          'silver',
          'excited',
          'happy',
          'Silver beams brightly, flipping a freshly grounded waffle onto a plate.',
          "Legend!! Zero floating batter! Sixty percent off waffles — only £54.99! Come back when you're feeling waffley!",
          { popup: 'alert' }
        ),
      ],
    },
  },
  {
    id: 'relay_school',
    title: 'Stabiliser Relay #2 · COLOURS High',
    subtitle: 'Main Foyer & Noticeboards (School Hallway)',
    areaId: 'school_hallway',
    areaLabel: 'School Hallway',
    x: 740,
    y: 0,
    range: 120,
    promptText: 'Calibrate School Relay',
    scene: {
      id: 'side_relay_school_scene',
      episodeLabel: 'SIDE MISSION · TURQUOISE RELAY 2/3',
      sceneTitle: 'COLOURS High Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'teal', offsetX: 115, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
      ],
      beats: [
        beat(
          'turquoise',
          'smug',
          'focused',
          'The school foyer relay locks in with a crisp teal pulse; the corridor lights stop strobing.',
          "School hallway dampener online. That should stop the bell from ringing in dubstep every twelve minutes.",
          { delivery: 'intercom', isIntercom: true, gesture: 'intercom_wave', fx: 'static_flicker' }
        ),
        beat(
          'teal',
          'neutral',
          'annoyed',
          'Judge Teal clicks his pen and checks a single box on his clipboard.',
          "Hmph. Acceptable work. No £300 fine today — just don't blow up my hallway.",
          { gesture: 'hands_on_hips' }
        ),
      ],
    },
  },
  {
    id: 'relay_mart',
    title: 'Stabiliser Relay #3 · Rainbow Mart',
    subtitle: 'Aisle 2 — Household & Bargains (Rainbow Mart)',
    areaId: 'rainbow_mart',
    areaLabel: 'Rainbow Mart',
    x: 1760,
    y: 0,
    range: 120,
    promptText: 'Calibrate Mart Relay',
    scene: {
      id: 'side_relay_mart_scene',
      episodeLabel: 'SIDE MISSION · TURQUOISE RELAY 3/3',
      sceneTitle: 'Rainbow Mart Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'magenta', offsetX: 110, facing: -1, mood: 'focused', gesture: 'none' },
      ],
      beats: [
        beat(
          'turquoise',
          'excited',
          'focused',
          'The Rainbow Mart relay hums cleanly in steady teal; the checkout beep returns to normal pitch.',
          "Town Centre relay locked! Brilliant — the local grid is finally shielded from White's worst spillover.",
          { delivery: 'intercom', isIntercom: true, gesture: 'intercom_wave', fx: 'violet_sparks' }
        ),
        beat(
          'magenta',
          'smug',
          'happy',
          'Magenta taps the barcode scanner, nodding with quiet satisfaction.',
          "Thank goodness. Ten minutes ago a £2.00 bag of Wotsits scanned for ninety-nine grand.",
          { popup: 'alert' }
        ),
      ],
    },
  },
];

// ── 3 ACT II SIDE MISSIONS: DEEPER STABILISER RELAYS ─────────────────────────
export const ACT_2_SIDE_MISSIONS: StorySideMissionDefinition[] = [
  {
    id: 'relay_town_hall',
    act: 2,
    title: 'Stabiliser Relay #4 · Town Hall',
    subtitle: 'Civic Lobby & Courtroom (Town Hall)',
    areaId: 'town_hall',
    areaLabel: 'Town Hall',
    x: 820,
    y: 0,
    range: 120,
    promptText: 'Calibrate Town Hall Relay',
    scene: {
      id: 'side_relay_town_hall_scene',
      episodeLabel: 'SIDE MISSION · ACT II RELAY 4/6',
      sceneTitle: 'Town Hall Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'teal', offsetX: 115, facing: -1, mood: 'annoyed', gesture: 'hands_on_hips' },
      ],
      beats: [
        beat(
          'turquoise',
          'neutral',
          'focused',
          'The courtroom relay coil locks into steady teal right beside the gallery bench.',
          "Town Hall relay's calibrated! Civic grid is steady — tell Teal his microphones won't shock anyone now.",
          { delivery: 'intercom', isIntercom: true, gesture: 'intercom_wave', fx: 'violet_sparks' }
        ),
        beat(
          'teal',
          'neutral',
          'neutral',
          'Judge Teal nods once from the gallery and returns his gavel to the desk.',
          "Acceptable. Static fines dismissed — just stay well away from Exhibit A!",
          { gesture: 'hands_on_hips' }
        ),
      ],
    },
  },
  {
    id: 'relay_desert_outpost',
    act: 2,
    title: 'Stabiliser Relay #5 · Sandy Desert Outpost',
    subtitle: 'Outer Dunes & Compound (Sandy Desert)',
    areaId: 'sandy_desert',
    areaLabel: 'Sandy Desert',
    x: 1140,
    y: 0,
    range: 120,
    promptText: 'Calibrate Desert Outpost Relay',
    scene: {
      id: 'side_relay_desert_outpost_scene',
      episodeLabel: 'SIDE MISSION · ACT II RELAY 5/6',
      sceneTitle: 'Sandy Desert Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'brown', offsetX: 110, facing: -1, mood: 'chill', gesture: 'none' },
      ],
      beats: [
        beat(
          'turquoise',
          'excited',
          'focused',
          'The desert relay mast chimes cleanly over the golden sand, dampening the outer dune static.',
          "Outer dunes relay locked in! That cuts White's spill across the desert trail right in half.",
          { delivery: 'intercom', isIntercom: true, gesture: 'intercom_wave', fx: 'static_flicker' }
        ),
        beat(
          'brown',
          'neutral',
          'happy',
          'Brown shades his eyes against the bright dunes and gives a laid-back thumbs-up.',
          "Nice one, mate. That buzzing was giving me a proper headache — fancy a custard cream?",
          { popup: 'alert' }
        ),
      ],
    },
  },
  {
    id: 'relay_lab_catwalk',
    act: 2,
    title: "Stabiliser Relay #6 · Turquoise's Lab",
    subtitle: "Invention Workbench & Catwalk (Turquoise's Lab)",
    areaId: 'turquoises_lab',
    areaLabel: "Turquoise's Secret Lab",
    x: 1765,
    y: 0,
    range: 105,
    promptText: 'Calibrate Lab Catwalk Relay',
    scene: {
      id: 'side_relay_lab_catwalk_scene',
      episodeLabel: 'SIDE MISSION · ACT II RELAY 6/6',
      sceneTitle: 'Lab Catwalk Stabiliser Check',
      cameraZoom: 1.2,
      actors: [
        { id: 'turquoise', offsetX: 110, facing: -1, mood: 'happy', gesture: 'intercom_wave' },
      ],
      beats: [
        beat(
          'turquoise',
          'excited',
          'happy',
          'The lab catwalk relay pulses emerald-teal, syncing the workbench instruments across the room.',
          "Boom!! Final Act Two relay calibrated! Every instrument in my lab is back in the green — now nobody touch ANYTHING!",
          { gesture: 'intercom_wave', fx: 'violet_sparks', popup: 'alert' }
        ),
      ],
    },
  },
];

export const ALL_STORY_SIDE_MISSIONS: StorySideMissionDefinition[] = [
  ...ACT_1_SIDE_MISSIONS,
  ...ACT_2_SIDE_MISSIONS,
];

export function getSideMissionById(
  id: StorySideMissionId
): StorySideMissionDefinition {
  const found = ALL_STORY_SIDE_MISSIONS.find((m) => m.id === id);
  return found ?? ACT_1_SIDE_MISSIONS[0];
}
