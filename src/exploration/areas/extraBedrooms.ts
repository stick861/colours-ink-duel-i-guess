import { AreaDefinition, AreaId, InteractableObject, SolidCollider } from '../types';

/**
 * 3rd Floor Canon Bedrooms:
 * - Purple's Room (`bedroom_purple`) — confirmed named room
 * - Pink's Room (`bedroom_pink`) — confirmed named room
 * - Shared Bedroom (West) (`bedroom_shared_west`) — general unnamed shared room
 * - Shared Bedroom (East) (`bedroom_shared_east`) — general unnamed shared room
 *
 * Each bedroom returns cleanly to its exact originating doorway on the 3rd Floor.
 */

function createThirdFloorBedroom(config: {
  id: AreaId;
  name: string;
  subtitle: string;
  hallwayDoorX: number;
  furniture: SolidCollider[];
  extraInteractables?: InteractableObject[];
}): AreaDefinition {
  return {
    id: config.id,
    name: config.name,
    subtitle: config.subtitle,
    theme: config.id,
    worldWidth: 1260,
    worldHeight: 620,
    floorY: 0,
    ceilingY: -500,
    wallThickness: 48,
    spawn: {
      x: 205,
      y: 0,
      facing: 1,
    },
    solids: [
      {
        id: 'wall_left',
        label: 'Left Bedroom Wall',
        type: 'solid',
        x: 0,
        y: -520,
        width: 48,
        height: 560,
      },
      {
        id: 'wall_right',
        label: 'Right Bedroom Wall',
        type: 'solid',
        x: 1212,
        y: -520,
        width: 48,
        height: 560,
      },
      ...config.furniture,
    ],
    interactables: [
      {
        id: `exit_${config.id}_door`,
        label: 'Bedroom Exit Door',
        promptText: 'Return to 3rd Floor Hallway',
        x: 196,
        y: -242,
        anchorY: 0,
        range: 92,
        maxVerticalDelta: 72,
        actionKind: 'transition',
        noticeTitle: '3rd Floor Hallway',
        noticeBody: 'Stepping back into the 3rd floor hallway.',
        targetAreaId: 'greens_house_third_floor',
        targetSpawn: {
          x: config.hallwayDoorX,
          y: 0,
          facing: 1,
        },
        useReturnPoint: true,
      },
      ...(config.extraInteractables ?? []),
    ],
    exits: [
      {
        id: 'exit_to_third_floor',
        label: 'Return to 3rd Floor Hallway',
        x: 144,
        y: -222,
        width: 104,
        height: 222,
        targetAreaId: 'greens_house_third_floor',
        targetSpawnX: config.hallwayDoorX,
        targetSpawnY: 0,
        targetFacing: 1,
      },
    ],
  };
}

export const BEDROOM_PURPLE_AREA = createThirdFloorBedroom({
  id: 'bedroom_purple',
  name: "Purple's Room",
  subtitle: '3rd Floor · Bedroom',
  hallwayDoorX: 740,
  furniture: [
    {
      id: 'purple_desk',
      label: "Purple's Writing Desk",
      type: 'platform',
      x: 414,
      y: -78,
      width: 176,
      height: 16,
    },
    {
      id: 'purple_bed',
      label: "Purple's Bed",
      type: 'platform',
      x: 700,
      y: -62,
      width: 240,
      height: 16,
    },
    {
      id: 'purple_dresser',
      label: 'Lavender Dresser',
      type: 'solid',
      x: 1054,
      y: -92,
      width: 112,
      height: 92,
    },
  ],
  extraInteractables: [
    {
      id: 'moment_bedroom_purple_spot',
      label: 'Third-Floor Writing Desk',
      promptText: 'Take a Quiet Moment',
      x: 502,
      y: -148,
      anchorY: 0,
      range: 102,
      maxVerticalDelta: 90,
      actionKind: 'quiet_moment',
      quietMomentId: 'moment_bedroom_purple',
      noticeTitle: 'Third-Floor Writing Desk',
      noticeBody:
        "Soft dusk-violet light drifts across Purple's writing desk two storeys above Oak Lane.",
    },
  ],
});

export const BEDROOM_PINK_AREA = createThirdFloorBedroom({
  id: 'bedroom_pink',
  name: "Pink's Room",
  subtitle: '3rd Floor · Bedroom',
  hallwayDoorX: 1240,
  furniture: [
    {
      id: 'pink_vanity',
      label: "Pink's Vanity Table",
      type: 'platform',
      x: 410,
      y: -78,
      width: 176,
      height: 16,
    },
    {
      id: 'pink_bed',
      label: "Pink's Bed",
      type: 'platform',
      x: 696,
      y: -62,
      width: 244,
      height: 16,
    },
    {
      id: 'pink_trunk',
      label: 'Stylish Storage Chest',
      type: 'solid',
      x: 1048,
      y: -76,
      width: 118,
      height: 76,
    },
  ],
  extraInteractables: [
    {
      id: 'moment_bedroom_pink_spot',
      label: 'Third-Floor Vanity & Keepsake Chest',
      promptText: 'Take a Quiet Moment',
      x: 498,
      y: -148,
      anchorY: 0,
      range: 102,
      maxVerticalDelta: 90,
      actionKind: 'quiet_moment',
      quietMomentId: 'moment_bedroom_pink',
      noticeTitle: 'Third-Floor Vanity & Keepsake Chest',
      noticeBody:
        "Warm daylight glances off Pink's vanity mirror and pastel storage chest.",
    },
  ],
});

export const BEDROOM_SHARED_WEST_AREA = createThirdFloorBedroom({
  id: 'bedroom_shared_west',
  name: 'Shared Bedroom (West)',
  subtitle: '3rd Floor · Shared Room',
  hallwayDoorX: 1740,
  furniture: [
    {
      id: 'shared_west_bed_left',
      label: 'West Twin Bed',
      type: 'platform',
      x: 396,
      y: -62,
      width: 214,
      height: 16,
    },
    {
      id: 'shared_west_bed_right',
      label: 'East Twin Bed',
      type: 'platform',
      x: 716,
      y: -62,
      width: 214,
      height: 16,
    },
    {
      id: 'shared_west_dresser',
      label: 'Shared Chest of Drawers',
      type: 'solid',
      x: 1048,
      y: -86,
      width: 116,
      height: 86,
    },
  ],
  extraInteractables: [
    {
      id: 'shared_west_note',
      label: 'House Rota Note',
      promptText: 'Read House Note',
      x: 660,
      y: -148,
      anchorY: 0,
      range: 102,
      maxVerticalDelta: 84,
      actionKind: 'notice',
      noticeTitle: '3rd Floor Shared Room',
      noticeBody:
        "Two neat twin beds and a pair of spare suitcases — one of the general shared bedrooms up on Green's third floor.",
    },
  ],
});

export const BEDROOM_SHARED_EAST_AREA = createThirdFloorBedroom({
  id: 'bedroom_shared_east',
  name: 'Shared Bedroom (East)',
  subtitle: '3rd Floor · Shared Room',
  hallwayDoorX: 2240,
  furniture: [
    {
      id: 'shared_east_desk',
      label: 'Shared Study Desk',
      type: 'platform',
      x: 406,
      y: -76,
      width: 176,
      height: 16,
    },
    {
      id: 'shared_east_bunk_bottom',
      label: 'Twin Bunk Bed',
      type: 'platform',
      x: 696,
      y: -62,
      width: 236,
      height: 16,
    },
    {
      id: 'shared_east_bunk_top',
      label: 'Upper Bunk',
      type: 'platform',
      x: 696,
      y: -162,
      width: 236,
      height: 16,
    },
    {
      id: 'shared_east_wardrobe',
      label: 'Shared Wardrobe',
      type: 'solid',
      x: 1050,
      y: -94,
      width: 114,
      height: 94,
    },
  ],
  extraInteractables: [
    {
      id: 'shared_east_note',
      label: 'Shared Room Notice',
      promptText: 'Inspect Study Desk',
      x: 494,
      y: -148,
      anchorY: 0,
      range: 102,
      maxVerticalDelta: 84,
      actionKind: 'notice',
      noticeTitle: '3rd Floor Shared Room',
      noticeBody:
        "A general shared bunk room with spare notebooks, chargers, and stacked boxes left over from moving into Green's house.",
    },
  ],
});
