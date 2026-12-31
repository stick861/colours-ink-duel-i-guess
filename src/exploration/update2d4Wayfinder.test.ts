import assert from 'node:assert/strict';
import test from 'node:test';
import type { FighterId } from '../engine/types';
import { EXPLORATION_AREAS } from './areas';
import {
  buildExplorationHudSnapshot,
  clearWorldMapDestination,
  createExplorationState,
  setSameAreaPointDestination,
  setWorldMapAreaDestination,
  setWorldMapDestination,
  stepExploration,
} from './engine';
import {
  createDefaultExplorationSave,
  sanitizeExplorationSaveData,
  setPersistedWayfinderTarget,
} from './explorationSave';
import {
  buildInAreaWaypoints,
  computeMinimapNavigationState,
} from './minimapNavigation';
import type { AreaDefinition, AreaId, ExplorationInputState, SolidCollider } from './types';
import {
  calculateWayfinderRoute,
  clearWayfinderCaches,
  collectAreaColliderBundle,
  findInAreaWayfinderPath,
  sampleWayfinderFloorY,
  WAYFINDER_PHYSICS,
} from './wayfinder';

const EMPTY_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
};

const ALL_SIX_COLOURITES: FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

function discoverAreas(
  state: ReturnType<typeof createExplorationState>,
  areaIds: AreaId[]
): void {
  const set = new Set<AreaId>(state.discoveredAreaIds);
  for (const id of areaIds) set.add(id);
  state.discoveredAreaIds = Array.from(set);
}

function assertWaypointsClearOfSolids(
  waypoints: ReadonlyArray<{ x: number; y: number }>,
  solids: readonly SolidCollider[]
): void {
  const fullSolids = solids.filter((s) => s.type === 'solid');
  for (let i = 1; i < waypoints.length - 1; i += 1) {
    const wp = waypoints[i];
    for (const s of fullSolids) {
      // Allow standing cleanly on top of a solid (wp.y <= s.y + 4)
      const insideX = wp.x > s.x + 6 && wp.x < s.x + s.width - 6;
      const insideY = wp.y > s.y + 8 && wp.y - 60 < s.y + s.height - 8;
      assert.equal(
        insideX && insideY,
        false,
        `Waypoint (${wp.x}, ${wp.y}) penetrated solid collider "${s.id}"`
      );
    }
  }
}

test('Update 2D.4 Wayfinder: same-area routes follow terrain slopes, clear overhead headers, and trigger local point arrival', () => {
  clearWayfinderCaches();
  // 1. Overhead archway header in Green's Living Room must NOT block floor pathing
  const livingRoom = EXPLORATION_AREAS.greens_living_room;
  const floorPath = findInAreaWayfinderPath(
    livingRoom,
    400,
    sampleWayfinderFloorY(livingRoom, 400),
    2300,
    sampleWayfinderFloorY(livingRoom, 2300)
  );
  assert.equal(floorPath.reachable, true, 'Ground walk across living/dining room should be reachable');
  assert.ok(floorPath.waypoints.length >= 2);
  assertWaypointsClearOfSolids(floorPath.waypoints, livingRoom.solids);

  // 2. Sloped terrain in Forest Edge Trail follows real elevation contours
  const forestEdge = EXPLORATION_AREAS.forest_edge_trail;
  const slopePath = findInAreaWayfinderPath(
    forestEdge,
    240,
    sampleWayfinderFloorY(forestEdge, 240),
    2800,
    sampleWayfinderFloorY(forestEdge, 2800)
  );
  assert.equal(slopePath.reachable, true, 'Sloped forest path should be reachable');
  assert.ok(slopePath.waypoints.length >= 2);
  for (const wp of slopePath.waypoints) {
    if (wp.surfaceId.startsWith('ground_')) {
      const expectedY = sampleWayfinderFloorY(forestEdge, wp.x);
      assert.ok(
        Math.abs(wp.y - expectedY) <= 6,
        `Ground waypoint (${wp.x}, ${wp.y}) should hug terrain floor (${expectedY})`
      );
    }
  }

  // 3. Same-area point target in ExplorationState routes cleanly & triggers automatic arrival
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const targetX = 2350;
  const targetY = sampleWayfinderFloorY(state.area, targetX);
  assert.equal(
    setSameAreaPointDestination(state, targetX, targetY, 'Kitchen Counter', false),
    true
  );

  const nav = computeMinimapNavigationState(state);
  assert.equal(nav.summary?.status, 'routing');
  assert.equal(nav.summary?.targetKind, 'point');
  assert.equal(nav.summary?.hopCount, 0);
  assert.equal(nav.summary?.destinationShortName, 'Kitchen Counter');
  assert.ok(nav.waypoints.length >= 2);
  assert.ok((nav.summary?.distancePx ?? 0) > 400);

  // Move player to target point and step -> should recognize arrival and clear waypoint
  state.player.x = targetX - 18;
  state.player.y = targetY;
  stepExploration(state, EMPTY_INPUT, 1280, 720);
  assert.equal(state.activeWayfinderTarget, null);
  assert.equal(state.activeDestinationLocationId, null);
  assert.equal(state.navigationArrivalNotice?.locationName, 'Kitchen Counter');
});

test('Update 2D.4 Wayfinder: cross-area and same-landmark sub-area routing (e.g. Living Room -> Black Bedroom)', () => {
  clearWayfinderCaches();
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  discoverAreas(state, [
    'greens_living_room',
    'greens_house_upstairs',
    'bedroom_black',
    'greens_front_yard',
    'neighbourhood_street',
  ]);

  // Sub-area routing INSIDE Green's House (same parent WorldMapLocationId!)
  assert.equal(setWorldMapAreaDestination(state, 'bedroom_black', false), true);
  const nav = computeMinimapNavigationState(state);
  assert.equal(nav.summary?.status, 'routing');
  assert.equal(nav.summary?.targetKind, 'area');
  assert.equal(nav.summary?.targetAreaId, 'bedroom_black');
  assert.equal(nav.summary?.hopCount, 2, 'Living Room -> Upstairs -> Bedroom Black should be 2 area transitions');
  assert.equal(nav.summary?.nextAreaId, 'greens_house_upstairs');
  assert.ok(nav.waypoints.length >= 2);
  // First leg routes UP to stairs_to_upstairs (elevated y=-182), so route must include a jump climb
  assert.ok(
    nav.waypoints.some((w) => w.maneuver === 'jump'),
    'Route to elevated upstairs stairs should include jump-up platform maneuver'
  );
  assertWaypointsClearOfSolids(nav.waypoints, state.area.solids);
});

test('Update 2D.4 Wayfinder: multi-district routing across Residential -> Town -> Downtown -> Desert', () => {
  clearWayfinderCaches();
  const livingRoom = EXPLORATION_AREAS.greens_living_room;
  const route = calculateWayfinderRoute(
    'greens_living_room',
    livingRoom.spawn.x,
    sampleWayfinderFloorY(livingRoom, livingRoom.spawn.x),
    { kind: 'location', locationId: 'loc_turquoises_lab' }
  );

  assert.equal(route.reachable, true, 'Multi-district route to Turquoise Lab should be reachable');
  assert.equal(route.arrived, false);
  assert.ok(route.hopCount >= 4, `Expected multi-district chain (>=4 hops), got ${route.hopCount}`);
  assert.equal(route.areaPath[0], 'greens_living_room');
  assert.equal(route.areaPath[route.areaPath.length - 1], 'turquoises_lab');

  // Verify every step forms a valid contiguous physical chain
  for (let i = 0; i < route.steps.length; i += 1) {
    assert.equal(route.steps[i].fromAreaId, route.areaPath[i]);
    assert.equal(route.steps[i].toAreaId, route.areaPath[i + 1]);
  }
  assert.ok(route.inArea.waypoints.length >= 2);
});

test('Update 2D.4 Wayfinder: shortcuts dynamically affect route availability and traversal cost', () => {
  clearWayfinderCaches();
  // 1. Destructible barricade shortcut: Dry Root Barricade gates Forest Hollow Grotto
  const creek = EXPLORATION_AREAS.forest_creek_crossing;
  const startY = sampleWayfinderFloorY(creek, 420);

  const blockedRoute = calculateWayfinderRoute(
    'forest_creek_crossing',
    420,
    startY,
    { kind: 'area', locationId: 'loc_forest_creek', areaId: 'forest_hollow_grotto' },
    { persistedBrokenSetPieces: {} }
  );
  assert.equal(blockedRoute.reachable, false, 'Hollow Grotto must be unreachable while Dry Root Barricade is intact');
  assert.ok(
    (blockedRoute.blockedReason ?? '').toLowerCase().includes('barricade'),
    `Expected barricade reason, got "${blockedRoute.blockedReason}"`
  );

  clearWayfinderCaches();
  const unlockedRoute = calculateWayfinderRoute(
    'forest_creek_crossing',
    420,
    startY,
    { kind: 'area', locationId: 'loc_forest_creek', areaId: 'forest_hollow_grotto' },
    { persistedBrokenSetPieces: { 'forest_creek_crossing:creek_dry_root_barricade': true } }
  );
  assert.equal(unlockedRoute.reachable, true, 'Hollow Grotto must become reachable once Dry Root Barricade is broken');
  assert.ok(
    unlockedRoute.usedShortcutKeys.includes('forest_creek_crossing:creek_dry_root_barricade'),
    'Route should report using the broken barricade shortcut'
  );

  // 2. Toggle-relay bridge shortcut: Market Gantry Relay spans the upper gantry gap toward Downtown Rooftops
  const withoutRelay = calculateWayfinderRoute(
    'downtown_market_lane',
    2480,
    -224,
    { kind: 'location', locationId: 'loc_downtown_rooftops' },
    { persistedRelayStates: {} }
  );
  const withRelay = calculateWayfinderRoute(
    'downtown_market_lane',
    2480,
    -224,
    { kind: 'location', locationId: 'loc_downtown_rooftops' },
    { persistedRelayStates: { 'downtown_market_lane:market_gantry_relay': true } }
  );

  assert.equal(withoutRelay.reachable, true);
  assert.equal(withRelay.reachable, true);
  assert.ok(
    withRelay.usedShortcutKeys.includes('downtown_market_lane:market_gantry_relay'),
    'Active market gantry relay bridge should be utilized by Wayfinder when shorter'
  );
  assert.ok(
    withRelay.totalCost < withoutRelay.totalCost,
    `Active relay bridge cost (${withRelay.totalCost}) should improve over baseline (${withoutRelay.totalCost})`
  );
});

test('Update 2D.4 Wayfinder: elevation and multi-tier platform navigation (climb up & drop down) obeys universal jump physics', () => {
  clearWayfinderCaches();

  const elevationCases: Array<{
    name: string;
    areaId: AreaId;
    startX: number;
    startY?: number;
    targetX: number;
    targetY: number;
    expectManeuver: 'jump' | 'drop';
  }> = [
    {
      name: 'Shopping Centre ground -> Roof Hatch (y=-224)',
      areaId: 'downtown_shopping_centre',
      startX: 300,
      targetX: 2660,
      targetY: -224,
      expectManeuver: 'jump',
    },
    {
      name: 'Market Lane ground -> Rooftop Ladder (y=-352)',
      areaId: 'downtown_market_lane',
      startX: 400,
      targetX: 3480,
      targetY: -352,
      expectManeuver: 'jump',
    },
    {
      name: 'Market Lane high platform (y=-352) -> ground exit (y=0)',
      areaId: 'downtown_market_lane',
      startX: 3440,
      startY: -352,
      targetX: 260,
      targetY: 0,
      expectManeuver: 'drop',
    },
  ];

  for (const c of elevationCases) {
    const area = EXPLORATION_AREAS[c.areaId];
    const sy = c.startY ?? sampleWayfinderFloorY(area, c.startX);
    const bundle = collectAreaColliderBundle(area);
    const res = findInAreaWayfinderPath(area, c.startX, sy, c.targetX, c.targetY, {
      colliders: bundle.colliders,
    });
    assert.equal(res.reachable, true, `${c.name} should be reachable`);
    assert.ok(
      res.waypoints.some((w) => w.maneuver === c.expectManeuver),
      `${c.name} should contain a "${c.expectManeuver}" maneuver`
    );
    assertWaypointsClearOfSolids(res.waypoints, bundle.colliders);

    // Every individual jump must obey universal baseline climb physics (no perks required)
    for (let i = 1; i < res.waypoints.length; i += 1) {
      const a = res.waypoints[i - 1];
      const b = res.waypoints[i];
      if (b.maneuver === 'jump') {
        const climb = a.y - b.y;
        assert.ok(
          climb <= WAYFINDER_PHYSICS.maxClimbPx + 1,
          `${c.name}: jump climb ${climb}px exceeded universal baseline ${WAYFINDER_PHYSICS.maxClimbPx}px`
        );
      }
    }
  }
});

test('Update 2D.4 Wayfinder: unreachable destinations fail honestly with zero misleading waypoints', () => {
  clearWayfinderCaches();
  const baseArea = EXPLORATION_AREAS.greens_front_yard;

  // 1. Synthetic area split by an impassable 420px tall wall with no platforms
  const walledArea: AreaDefinition = {
    ...baseArea,
    solids: [
      ...baseArea.solids,
      {
        id: 'wall_impassable_test',
        label: 'Impassable Wall',
        type: 'solid',
        x: 900,
        y: -420,
        width: 80,
        height: 420,
      },
    ],
  };

  const blockedRes = findInAreaWayfinderPath(walledArea, 320, 0, 1450, 0, {
    colliders: walledArea.solids,
  });
  assert.equal(blockedRes.reachable, false, 'Wall taller than maxClimbPx with no platforms must be unreachable');
  assert.equal(blockedRes.waypoints.length, 0, 'Unreachable route must never emit fake waypoints');
  assert.ok(blockedRes.blockedReason && blockedRes.blockedReason.length > 0);
  assert.equal(
    buildInAreaWaypoints(walledArea, 320, 0, 1450, 0, walledArea.solids).length,
    0,
    'buildInAreaWaypoints must also return [] when unreachable'
  );

  // 2. High floating ledge beyond universal climb reach (y=-520)
  const highLedgeArea: AreaDefinition = {
    ...baseArea,
    solids: [
      ...baseArea.solids,
      {
        id: 'sky_ledge_test',
        label: 'Unreachable Sky Ledge',
        type: 'platform',
        x: 700,
        y: -520,
        width: 240,
        height: 16,
      },
    ],
  };
  const skyRes = findInAreaWayfinderPath(highLedgeArea, 320, 0, 820, -520, {
    colliders: highLedgeArea.solids,
  });
  assert.equal(skyRes.reachable, false, 'Unreachable floating ledge must fail cleanly');
  assert.equal(skyRes.waypoints.length, 0);

  // 3. Undiscovered or invalid destination rejected cleanly
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(setWorldMapDestination(state, 'loc_turquoises_lab', false), false);
  assert.equal(setWorldMapAreaDestination(state, 'turquoises_lab', false), false);
  assert.equal(computeMinimapNavigationState(state).summary, null);
});

test('Update 2D.4 Wayfinder: waypoint replacement, clearing, and isolated ExplorationSaveData persistence', () => {
  clearWayfinderCaches();
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  discoverAreas(state, [
    'greens_living_room',
    'greens_front_yard',
    'greens_house_upstairs',
    'bedroom_blue',
    'neighbourhood_street',
    'town_centre',
    'the_arcade',
  ]);

  // Set Location A -> Replace with Location B -> Replace with Sub-Area -> Replace with Point -> Clear
  assert.equal(setWorldMapDestination(state, 'loc_town_centre', false), true);
  assert.equal(computeMinimapNavigationState(state).summary?.destinationLocationId, 'loc_town_centre');

  assert.equal(setWorldMapDestination(state, 'loc_the_arcade', false), true);
  assert.equal(computeMinimapNavigationState(state).summary?.destinationLocationId, 'loc_the_arcade');

  assert.equal(setWorldMapAreaDestination(state, 'bedroom_blue', false), true);
  assert.equal(computeMinimapNavigationState(state).summary?.targetKind, 'area');
  assert.equal(computeMinimapNavigationState(state).summary?.targetAreaId, 'bedroom_blue');

  assert.equal(setSameAreaPointDestination(state, 2400, 0, 'Back Doorway', false), true);
  assert.equal(computeMinimapNavigationState(state).summary?.targetKind, 'point');

  assert.equal(clearWorldMapDestination(state, false), true);
  assert.equal(clearWorldMapDestination(state, false), false);
  assert.equal(state.activeWayfinderTarget, null);
  assert.equal(state.activeDestinationLocationId, null);
  assert.equal(computeMinimapNavigationState(state).summary, null);

  // Persistence round-trip through ExplorationSaveData (without touching StorySaveData)
  const baseSave = createDefaultExplorationSave();
  const saved = setPersistedWayfinderTarget(baseSave, {
    kind: 'area',
    locationId: 'loc_greens_house',
    areaId: 'bedroom_blue',
  });
  assert.equal(saved.changed, true);
  const reloaded = sanitizeExplorationSaveData(JSON.parse(JSON.stringify(saved.save)));
  assert.deepEqual(reloaded.activeWayfinderTarget, {
    kind: 'area',
    locationId: 'loc_greens_house',
    areaId: 'bedroom_blue',
  });

  // Invalid target payloads sanitize safely to null
  const invalid = sanitizeExplorationSaveData({
    ...baseSave,
    activeWayfinderTarget: {
      kind: 'area',
      locationId: 'loc_greens_house',
      areaId: 'not_a_real_area' as AreaId,
    },
  });
  assert.equal(invalid.activeWayfinderTarget, null);
});

test('Update 2D.4 Wayfinder: route recalculates live across area transitions and off-route movement', () => {
  clearWayfinderCaches();
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  discoverAreas(state, [
    'greens_living_room',
    'greens_front_yard',
    'neighbourhood_street',
    'town_centre',
  ]);

  assert.equal(setWorldMapDestination(state, 'loc_town_centre', false), true);
  const leg1 = computeMinimapNavigationState(state);
  assert.equal(leg1.summary?.status, 'routing');
  const initialHops = leg1.summary?.hopCount ?? 0;
  assert.ok(initialHops >= 2);
  const firstNextArea = leg1.summary?.nextAreaId;
  assert.ok(firstNextArea);

  // Walk away from the target exit inside the area -> distance & waypoints update immediately
  const distBefore = leg1.summary?.distancePx ?? 0;
  state.player.x = Math.max(180, state.player.x - 240);
  const offRoute = computeMinimapNavigationState(state);
  assert.equal(offRoute.summary?.status, 'routing');
  assert.notEqual(offRoute.summary?.distancePx, distBefore);

  // Transition into the next area along the route (e.g. greens_front_yard -> neighbourhood_street)
  state.areaId = firstNextArea;
  state.area = EXPLORATION_AREAS[firstNextArea];
  state.player.x = state.area.spawn.x;
  state.player.y = sampleWayfinderFloorY(state.area, state.area.spawn.x);

  const leg2 = computeMinimapNavigationState(state);
  assert.equal(leg2.summary?.status, 'routing');
  assert.equal(
    leg2.summary?.hopCount,
    initialHops - 1,
    'Hop count must decrement after crossing into the next routed area'
  );
  assert.ok(leg2.waypoints.length >= 2);
  const hudSnap = buildExplorationHudSnapshot(state);
  assert.equal(hudSnap.navigationSummary?.hopCount, initialHops - 1);
});

test('Update 2D.4 Wayfinder: all 6 playable Colourites receive valid routes with zero mandatory perks', () => {
  clearWayfinderCaches();
  const hopCounts: number[] = [];

  for (const fighterId of ALL_SIX_COLOURITES) {
    const state = createExplorationState('downtown_shopping_centre', 1280, 720, fighterId);
    discoverAreas(state, [
      'downtown_shopping_centre',
      'downtown_rooftops',
      'downtown_market_lane',
      'town_centre',
    ]);
    assert.equal(
      setWorldMapDestination(state, 'loc_downtown_rooftops', false),
      true,
      `${fighterId} should be able to set World Map destination`
    );
    const nav = computeMinimapNavigationState(state);
    assert.equal(
      nav.summary?.status,
      'routing',
      `${fighterId} must compute a valid elevated route to Downtown Rooftops without perks`
    );
    assert.ok(nav.waypoints.length >= 2);
    assert.ok(nav.waypoints.some((w) => w.maneuver === 'jump'));
    hopCounts.push(nav.summary.hopCount);
  }

  // All 6 characters get identical route hop count on the same geometry
  for (const hops of hopCounts) {
    assert.equal(hops, hopCounts[0]);
  }
});
