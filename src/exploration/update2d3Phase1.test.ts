import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPLORATION_AREAS, getExplorationArea } from './areas';
import { getNpcDefinitionsForArea, PLAYABLE_EXPLORATION_FIGHTERS } from './colourites';
import { ALL_EXPLORATION_DISCOVERIES } from './discoveries';
import { RANDOM_ENCOUNTERS } from './encounters';
import {
  createExplorationState,
  getActiveAreaColliders,
  getSetPieceDefinition,
  getSetPieceRuntime,
  stepExploration,
  triggerActiveInteraction,
} from './engine';
import { ALL_EXPLORATION_ERRANDS, CORE_2D2_EXPLORATION_ERRANDS } from './errands';
import {
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  saveExplorationProgress,
} from './explorationSave';
import {
  ALL_EXPLORATION_AREA_IDS,
  ALL_FIELD_GUIDE_STAMPS,
  PERSISTENT_SHORTCUT_CATALOG,
} from './fieldGuide';
import { sampleAreaFloorY } from './minimapNavigation';
import {
  getCharacterExplorationPerk,
  isSetPieceResonatingForPlayer,
} from './perks';
import {
  PLAYABLE_ROAMING_HANGOUTS,
  relocateParkedPlayableCharacters,
} from './playableRoaming';
import {
  AreaDefinition,
  AreaId,
  ExplorationInputState,
  WorldSetPieceDefinition,
} from './types';
import { collectReachableAreaIds } from './worldMap';

const IDLE_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
};

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem(key: string): string | null {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    get length(): number {
      return store.size;
    },
  };

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: mockStorage,
  };

  return {
    store,
    restore() {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    },
  };
}

function isRestingOnFloorOrPlatform(
  area: AreaDefinition,
  x: number,
  y: number
): boolean {
  const floorY = sampleAreaFloorY(area, x);
  if (Math.abs(y - floorY) <= 4) return true;
  return area.solids.some(
    (s) =>
      s.type === 'platform' &&
      x >= s.x - 4 &&
      x <= s.x + s.width + 4 &&
      Math.abs(y - s.y) <= 4
  );
}

const PHASE1_NEW_SET_PIECES: ReadonlyArray<{
  areaId: AreaId;
  id: string;
  kind: WorldSetPieceDefinition['kind'];
  persistentShortcut?: 'relay' | 'barricade';
}> = [
  { areaId: 'school_grounds', id: 'school_brickyard_crates', kind: 'destructible_prop' },
  {
    areaId: 'school_grounds',
    id: 'school_courtyard_gate_relay',
    kind: 'toggle_relay',
    persistentShortcut: 'relay',
  },
  { areaId: 'school_hallway', id: 'hallway_janitor_vent', kind: 'reactive_hazard' },
  {
    areaId: 'downtown_shopping_centre',
    id: 'shopping_atrium_lift_relay',
    kind: 'toggle_relay',
    persistentShortcut: 'relay',
  },
  { areaId: 'downtown_civic_boulevard', id: 'civic_fountain_surge', kind: 'reactive_hazard' },
  {
    areaId: 'downtown_hospital_grounds',
    id: 'hospital_maintenance_barricade',
    kind: 'destructible_prop',
    persistentShortcut: 'barricade',
  },
  { areaId: 'forest_edge_trail', id: 'trail_bramble_barricade', kind: 'destructible_prop' },
  {
    areaId: 'forest_sunlit_glade',
    id: 'glade_canopy_winch',
    kind: 'toggle_relay',
    persistentShortcut: 'relay',
  },
];

const PHASE1_NEW_HANGOUT_IDS = [
  'hangout_back_garden',
  'hangout_upstairs_landing',
  'hangout_third_floor',
  'hangout_school_hallway',
  'hangout_school_courtyard',
  'hangout_forest_creek',
  'hangout_pine_ridge',
  'hangout_rainbow_mart',
  'hangout_town_hall',
] as const;

test('Update 2D.3 Phase 1 — all 8 new set pieces exist, rest on valid surfaces, and preserve 2D.2 counts', () => {
  for (const spec of PHASE1_NEW_SET_PIECES) {
    const area = getExplorationArea(spec.areaId);
    const def = getSetPieceDefinition(area, spec.id);
    assert.ok(def, `Missing set piece ${spec.areaId}:${spec.id}`);
    assert.equal(def.kind, spec.kind);
    assert.ok(
      def.x > area.wallThickness + 32 && def.x < area.worldWidth - area.wallThickness - 32,
      `Set piece ${spec.id} x=${def.x} must sit cleanly inside area walls`
    );
    assert.equal(
      isRestingOnFloorOrPlatform(area, def.x, def.y),
      true,
      `Set piece ${spec.areaId}:${spec.id} at (${def.x}, ${def.y}) must sit flush on floor or platform`
    );
    if (spec.persistentShortcut === 'relay') {
      assert.equal(def.persistRelayAcrossVisits, true);
      assert.ok(def.linkedCollider, `Persistent relay ${spec.id} must have a linkedCollider`);
    }
    if (spec.persistentShortcut === 'barricade') {
      assert.equal(def.persistBrokenAcrossVisits, true);
      assert.ok(def.blockingCollider, `Persistent barricade ${spec.id} must have a blockingCollider`);
    }
  }

  // Verify existing Update 2D.2 catalogues are completely preserved
  assert.equal(ALL_EXPLORATION_AREA_IDS.length, 40);
  assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
  assert.equal(ALL_EXPLORATION_DISCOVERIES.length, 8);
  assert.equal(CORE_2D2_EXPLORATION_ERRANDS.length, 3);
  assert.equal(Object.values(RANDOM_ENCOUNTERS).length, 20);
  assert.equal(PERSISTENT_SHORTCUT_CATALOG.length, 8);
});

test('Update 2D.3 Phase 1 — all 4 new persistent shortcuts persist across area transitions and save/reload', () => {
  const mock = installMockLocalStorage();
  try {
    const leaveAndReturn = (
      state: ReturnType<typeof createExplorationState>,
      originAreaId: AreaId
    ) => {
      const originDoor = state.area.interactables.find(
        (i) => i.actionKind === 'transition' && i.targetAreaId && i.targetSpawn && i.targetAreaId !== originAreaId
      );
      assert.ok(originDoor, `Area ${originAreaId} should have a transition interactable`);
      const targetAreaId = originDoor.targetAreaId!;
      state.player.x = originDoor.x;
      state.player.y = originDoor.anchorY ?? sampleAreaFloorY(state.area, originDoor.x);
      stepExploration(state, IDLE_INPUT);
      triggerActiveInteraction(state);
      for (let f = 0; f < 40 && state.areaId === originAreaId; f += 1) {
        stepExploration(state, IDLE_INPUT);
      }
      assert.equal(
        state.areaId,
        targetAreaId,
        `Should transition out of ${originAreaId} into ${targetAreaId}`
      );
      for (let f = 0; f < 25 && state.transition !== null; f += 1) {
        stepExploration(state, IDLE_INPUT);
      }

      const returnDoor = state.area.interactables.find(
        (i) => i.actionKind === 'transition' && (i.targetAreaId === originAreaId || i.useReturnPoint)
      );
      assert.ok(returnDoor, `Expected return transition from ${targetAreaId} back to ${originAreaId}`);
      state.player.x = returnDoor.x;
      state.player.y = returnDoor.anchorY ?? sampleAreaFloorY(state.area, returnDoor.x);
      stepExploration(state, IDLE_INPUT);
      triggerActiveInteraction(state);
      for (let f = 0; f < 40 && state.areaId !== originAreaId; f += 1) {
        stepExploration(state, IDLE_INPUT);
      }
      for (let f = 0; f < 25 && state.transition !== null; f += 1) {
        stepExploration(state, IDLE_INPUT);
      }
      assert.equal(state.areaId, originAreaId, `Should return back to ${originAreaId}`);
    };

    // 1. Trigger school_courtyard_gate_relay (Shortcut #5) + leave & return
    const schoolState = createExplorationState('school_grounds', 1280, 720, 'green');
    schoolState.player.x = 2375;
    schoolState.player.y = 0;
    stepExploration(schoolState, IDLE_INPUT);
    triggerActiveInteraction(schoolState);
    assert.equal(
      schoolState.persistedRelayStates['school_grounds:school_courtyard_gate_relay'],
      true
    );
    assert.ok(
      getActiveAreaColliders(schoolState).some((s) => s.id === 'school_courtyard_awning_bridge'),
      'Courtyard awning bridge should be deployed after activating relay'
    );
    leaveAndReturn(schoolState, 'school_grounds');
    assert.equal(
      getSetPieceRuntime(schoolState, 'school_courtyard_gate_relay')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(schoolState).some((s) => s.id === 'school_courtyard_awning_bridge')
    );

    // 2. Trigger shopping_atrium_lift_relay (Shortcut #6) + leave & return
    const mallState = createExplorationState('downtown_shopping_centre', 1280, 720, 'green');
    mallState.player.x = 1440;
    mallState.player.y = -112;
    stepExploration(mallState, IDLE_INPUT);
    triggerActiveInteraction(mallState);
    assert.equal(
      mallState.persistedRelayStates['downtown_shopping_centre:shopping_atrium_lift_relay'],
      true
    );
    assert.ok(
      getActiveAreaColliders(mallState).some((s) => s.id === 'shopping_mezzanine_west_centre_bridge'),
      'Atrium skybridge should be deployed after activating relay'
    );
    leaveAndReturn(mallState, 'downtown_shopping_centre');
    assert.equal(
      getSetPieceRuntime(mallState, 'shopping_atrium_lift_relay')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(mallState).some((s) => s.id === 'shopping_mezzanine_west_centre_bridge')
    );

    // 3. Smash hospital_maintenance_barricade (Shortcut #7) + leave & return
    const hospState = createExplorationState('downtown_hospital_grounds', 1280, 720, 'green');
    hospState.player.x = 620;
    hospState.player.y = 0;
    const sprintRight: ExplorationInputState = { ...IDLE_INPUT, right: true, sprint: true };
    for (let f = 0; f < 30; f += 1) {
      stepExploration(hospState, sprintRight);
      if (hospState.persistedBrokenSetPieces['downtown_hospital_grounds:hospital_maintenance_barricade']) {
        break;
      }
    }
    assert.equal(
      hospState.persistedBrokenSetPieces['downtown_hospital_grounds:hospital_maintenance_barricade'],
      true
    );
    assert.equal(
      getActiveAreaColliders(hospState).some((s) => s.id === 'hospital_maintenance_barricade_block'),
      false,
      'Hospital barricade collider should disappear once broken'
    );
    leaveAndReturn(hospState, 'downtown_hospital_grounds');
    assert.equal(
      getSetPieceRuntime(hospState, 'hospital_maintenance_barricade')?.broken,
      true
    );
    assert.equal(
      getActiveAreaColliders(hospState).some((s) => s.id === 'hospital_maintenance_barricade_block'),
      false
    );

    // 4. Trigger glade_canopy_winch (Shortcut #8) + leave & return
    const gladeState = createExplorationState('forest_sunlit_glade', 1280, 720, 'green');
    gladeState.player.x = 2198;
    gladeState.player.y = -176;
    stepExploration(gladeState, IDLE_INPUT);
    triggerActiveInteraction(gladeState);
    assert.equal(
      gladeState.persistedRelayStates['forest_sunlit_glade:glade_canopy_winch'],
      true
    );
    assert.ok(
      getActiveAreaColliders(gladeState).some((s) => s.id === 'glade_canopy_winch_bridge'),
      'Birch canopy bridge should be deployed after cranking winch'
    );
    leaveAndReturn(gladeState, 'forest_sunlit_glade');
    assert.equal(
      getSetPieceRuntime(gladeState, 'glade_canopy_winch')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(gladeState).some((s) => s.id === 'glade_canopy_winch_bridge')
    );

    // Verify all 4 persisted automatically into localStorage and survive full reload
    saveExplorationProgress(gladeState.explorationProgress);
    const rawSaved = mock.store.get(EXPLORATION_PROGRESS_SAVE_KEY);
    assert.ok(rawSaved, 'Exploration progress should be written to localStorage');
    const reloadedProgress = loadExplorationProgress();
    assert.equal(
      reloadedProgress.persistedRelayStates['school_grounds:school_courtyard_gate_relay'],
      true
    );
    assert.equal(
      reloadedProgress.persistedRelayStates['downtown_shopping_centre:shopping_atrium_lift_relay'],
      true
    );
    assert.equal(
      reloadedProgress.persistedBrokenSetPieces['downtown_hospital_grounds:hospital_maintenance_barricade'],
      true
    );
    assert.equal(
      reloadedProgress.persistedRelayStates['forest_sunlit_glade:glade_canopy_winch'],
      true
    );

    const reloadedSchool = createExplorationState('school_grounds', 1280, 720, 'blue');
    assert.equal(
      getSetPieceRuntime(reloadedSchool, 'school_courtyard_gate_relay')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(reloadedSchool).some((s) => s.id === 'school_courtyard_awning_bridge')
    );

    const reloadedMall = createExplorationState('downtown_shopping_centre', 1280, 720, 'blue');
    assert.equal(
      getSetPieceRuntime(reloadedMall, 'shopping_atrium_lift_relay')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(reloadedMall).some((s) => s.id === 'shopping_mezzanine_west_centre_bridge')
    );

    const reloadedHosp = createExplorationState('downtown_hospital_grounds', 1280, 720, 'blue');
    assert.equal(
      getSetPieceRuntime(reloadedHosp, 'hospital_maintenance_barricade')?.broken,
      true
    );
    assert.equal(
      getActiveAreaColliders(reloadedHosp).some((s) => s.id === 'hospital_maintenance_barricade_block'),
      false
    );

    const reloadedGlade = createExplorationState('forest_sunlit_glade', 1280, 720, 'blue');
    assert.equal(
      getSetPieceRuntime(reloadedGlade, 'glade_canopy_winch')?.relayStatus,
      'active'
    );
    assert.ok(
      getActiveAreaColliders(reloadedGlade).some((s) => s.id === 'glade_canopy_winch_bridge')
    );
  } finally {
    mock.restore();
  }
});

test('Update 2D.3 Phase 1 — character perks interact cleanly with the new set pieces without gating baseline characters', () => {
  const mock = installMockLocalStorage();
  try {
    // 1. Baseline character (Orange) breaks school_brickyard_crates in 2 hits; Red smashes bramble in 1 hit
    const orangeState = createExplorationState('school_grounds', 1280, 720, 'orange');
    orangeState.player.x = 1480;
    orangeState.player.y = 0;
    stepExploration(orangeState, IDLE_INPUT);
    triggerActiveInteraction(orangeState);
    assert.equal(getSetPieceRuntime(orangeState, 'school_brickyard_crates')?.broken, false);
    triggerActiveInteraction(orangeState);
    assert.equal(getSetPieceRuntime(orangeState, 'school_brickyard_crates')?.broken, true);

    const redState = createExplorationState('forest_edge_trail', 1280, 720, 'red');
    redState.player.x = 1935;
    redState.player.y = sampleAreaFloorY(redState.area, 1935);
    const redSprintRight: ExplorationInputState = { ...IDLE_INPUT, right: true, sprint: true };
    for (let f = 0; f < 30; f += 1) {
      stepExploration(redState, redSprintRight);
      if (getSetPieceRuntime(redState, 'trail_bramble_barricade')?.broken) break;
    }
    assert.equal(
      getSetPieceRuntime(redState, 'trail_bramble_barricade')?.broken,
      true,
      'Red should sprint-smash trail_bramble_barricade in a single charge'
    );

    // 2. Blue extended telekinetic reach activates shopping_atrium_lift_relay beyond baseline range
    const relayDef = getSetPieceDefinition(
      getExplorationArea('downtown_shopping_centre'),
      'shopping_atrium_lift_relay'
    )!;
    const extendedDist = (relayDef.interactRange ?? 86) + 42; // Beyond baseline, inside Blue's +95px bonus
    const baselineDistState = createExplorationState('downtown_shopping_centre', 1280, 720, 'green');
    baselineDistState.player.x = relayDef.x - extendedDist;
    baselineDistState.player.y = -112;
    stepExploration(baselineDistState, IDLE_INPUT);
    assert.notEqual(baselineDistState.nearbySetPieceId, 'shopping_atrium_lift_relay');

    const blueDistState = createExplorationState('downtown_shopping_centre', 1280, 720, 'blue');
    blueDistState.player.x = relayDef.x - extendedDist;
    blueDistState.player.y = -112;
    stepExploration(blueDistState, IDLE_INPUT);
    assert.equal(blueDistState.nearbySetPieceId, 'shopping_atrium_lift_relay');
    triggerActiveInteraction(blueDistState);
    assert.equal(
      getSetPieceRuntime(blueDistState, 'shopping_atrium_lift_relay')?.relayStatus,
      'active'
    );

    // 3. Black resonance senses unactivated new relays and destructibles
    mock.store.clear();
    const blackState = createExplorationState('downtown_shopping_centre', 1280, 720, 'black');
    const skybridgeDef = getSetPieceDefinition(blackState.area, 'shopping_atrium_lift_relay')!;
    const skybridgeRt = getSetPieceRuntime(blackState, 'shopping_atrium_lift_relay')!;
    assert.equal(
      isSetPieceResonatingForPlayer('black', 1360, -112, skybridgeDef, skybridgeRt),
      true,
      'Black should resonate with shopping_atrium_lift_relay'
    );

    // 4. White hazard perks active on new reactive hazards (hallway_janitor_vent & civic_fountain_surge)
    const whitePerk = getCharacterExplorationPerk('white');
    assert.equal(whitePerk.showsHazardTimingOverlay, true);
    assert.equal(whitePerk.showsMinimapTacticalMarkers, true);
    const hallState = createExplorationState('school_hallway', 1280, 720, 'white');
    const seenPhases = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      stepExploration(hallState, IDLE_INPUT);
      const phase = getSetPieceRuntime(hallState, 'hallway_janitor_vent')?.hazardPhase;
      if (phase) seenPhases.add(phase);
    }
    assert.ok(seenPhases.has('telegraph'));
    assert.ok(seenPhases.has('active'));
    assert.ok(seenPhases.has('cooldown'));
  } finally {
    mock.restore();
  }
});

test('Update 2D.3 Phase 1 — all 40 areas remain reachable for all 6 characters without requiring perks or shortcuts', () => {
  const mock = installMockLocalStorage();
  try {
    // Reachable graph: 39 open areas immediately + all 40 with only the existing Update 1C
    // creek grotto root barricade broken (zero new Phase 1 shortcuts or perks required!)
    const reachableWithoutNewShortcuts = collectReachableAreaIds('greens_living_room', {
      persistedBrokenSetPieces: {
        'forest_creek_crossing:creek_dry_root_barricade': true,
      },
    });
    assert.equal(
      reachableWithoutNewShortcuts.size,
      40,
      'All 40 areas must remain reachable without breaking any Phase 1 shortcuts'
    );
    for (const areaId of ALL_EXPLORATION_AREA_IDS) {
      assert.equal(
        reachableWithoutNewShortcuts.has(areaId),
        true,
        `Area ${areaId} must be reachable`
      );
    }

    // Every new blocking destructible prop must be safely jumpable over (height <= 84px < 100px single-jump budget)
    for (const spec of PHASE1_NEW_SET_PIECES.filter((s) => s.kind === 'destructible_prop')) {
      const def = getSetPieceDefinition(getExplorationArea(spec.areaId), spec.id)!;
      assert.ok(def.blockingCollider, `Destructible ${spec.id} should define blockingCollider`);
      assert.ok(
        def.blockingCollider.height <= 84,
        `Blocking prop ${spec.id} height (${def.blockingCollider.height}px) must stay within single-jump bypass budget`
      );
    }

    // All 6 playable fighters can spawn and step safely in every newly modified area
    const touchedAreas: AreaId[] = [
      'school_grounds',
      'school_hallway',
      'downtown_shopping_centre',
      'downtown_civic_boulevard',
      'downtown_hospital_grounds',
      'forest_edge_trail',
      'forest_sunlit_glade',
    ];
    for (const fighter of PLAYABLE_EXPLORATION_FIGHTERS) {
      for (const areaId of touchedAreas) {
        const st = createExplorationState(areaId, 1280, 720, fighter.id);
        stepExploration(st, IDLE_INPUT);
        assert.equal(st.areaId, areaId);
      }
    }
  } finally {
    mock.restore();
  }
});

test('Update 2D.3 Phase 1 — all 9 quiet-district roaming hangouts rest on valid surfaces and respect discovery masking', () => {
  const mock = installMockLocalStorage();
  try {
    for (const hangoutId of PHASE1_NEW_HANGOUT_IDS) {
      const hangout = PLAYABLE_ROAMING_HANGOUTS.find((h) => h.id === hangoutId);
      assert.ok(hangout, `Missing quiet-district hangout ${hangoutId}`);
      const area = getExplorationArea(hangout.areaId);
      const y = hangout.y ?? sampleAreaFloorY(area, hangout.x);
      assert.ok(
        hangout.x > area.wallThickness + 48 &&
          hangout.x < area.worldWidth - area.wallThickness - 48,
        `Hangout ${hangoutId} x=${hangout.x} must sit cleanly inside walls`
      );
      assert.equal(
        isRestingOnFloorOrPlatform(area, hangout.x, y),
        true,
        `Hangout ${hangoutId} at (${hangout.x}, ${y}) must rest on floor or solid platform`
      );
    }

    // Discovery masking: if only greens_living_room and greens_back_garden are discovered,
    // parked characters must NEVER relocate to undiscovered quiet districts
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    state.discoveredAreaIds = ['greens_living_room', 'greens_back_garden'];
    const allowed = new Set<AreaId>([
      ...state.discoveredAreaIds,
      ...Object.values(state.characterLocations).map((l) => l.areaId),
    ]);
    for (let i = 0; i < 12; i += 1) {
      relocateParkedPlayableCharacters(state, { maxRelocations: 2 });
      for (const [charId, loc] of Object.entries(state.characterLocations)) {
        if (charId === 'green') continue;
        assert.equal(
          allowed.has(loc.areaId),
          true,
          `Roaming leaked ${charId} into undiscovered area ${loc.areaId}`
        );
      }
    }

    // Full discovery: roaming should use the newly added quiet districts and keep >= 96px slot separation
    const fullState = createExplorationState('greens_living_room', 1280, 720, 'green');
    fullState.discoveredAreaIds = [...ALL_EXPLORATION_AREA_IDS];
    const visitedQuietAreas = new Set<AreaId>();
    const quietAreaSet = new Set<AreaId>(
      PHASE1_NEW_HANGOUT_IDS.map(
        (id) => PLAYABLE_ROAMING_HANGOUTS.find((h) => h.id === id)!.areaId
      )
    );
    for (let i = 0; i < 40; i += 1) {
      relocateParkedPlayableCharacters(fullState, { maxRelocations: 2 });
      const parked = Object.entries(fullState.characterLocations).filter(([id]) => id !== 'green');
      for (let a = 0; a < parked.length; a += 1) {
        const [, locA] = parked[a];
        if (quietAreaSet.has(locA.areaId)) visitedQuietAreas.add(locA.areaId);
        for (let b = a + 1; b < parked.length; b += 1) {
          const [, locB] = parked[b];
          if (locA.areaId === locB.areaId) {
            assert.ok(
              Math.abs(locA.x - locB.x) >= 96,
              `Parked characters in ${locA.areaId} too close: ${locA.x} vs ${locB.x}`
            );
          }
        }
      }
    }
    assert.ok(
      visitedQuietAreas.size >= 4,
      `Expected roaming to visit multiple quiet-district hangouts, visited: ${[...visitedQuietAreas].join(', ')}`
    );
  } finally {
    mock.restore();
  }
});

test('Update 2D.3 Phase 1 — geometry- and elevation-aware spatial-clearance check has zero unintentional overlaps', () => {
  /**
   * Geometry-aware interval overlap helper:
   * - Uses real horizontal bounding extents [left, right] (collider/exit widths & NPC patrol envelopes).
   * - Accounts for vertical tier separation (|y1 - y2| >= 96px indicates separate floor/mezzanine tiers).
   * - Avoids false positives on vertically stacked mezzanines (e.g. shopping_atrium_lift_relay@y=-112
   *   above ground-floor encounters/hangouts@y=0).
   */
  interface SpatialFootprint {
    id: string;
    category: 'set_piece' | 'hangout' | 'exit' | 'interactable' | 'npc' | 'encounter' | 'discovery' | 'errand';
    left: number;
    right: number;
    y: number;
  }

  const VERTICAL_TIER_SEPARATION_PX = 96;
  const horizontalGap = (a: SpatialFootprint, b: SpatialFootprint): number => {
    if (a.right < b.left) return b.left - a.right;
    if (b.right < a.left) return a.left - b.right;
    return 0;
  };

  const buildAreaFootprints = (areaId: AreaId): SpatialFootprint[] => {
    const area = EXPLORATION_AREAS[areaId];
    const items: SpatialFootprint[] = [];

    for (const ex of area.exits) {
      items.push({
        id: ex.id,
        category: 'exit',
        left: ex.x,
        right: ex.x + ex.width,
        y: ex.y + ex.height,
      });
    }
    for (const inter of area.interactables) {
      items.push({
        id: inter.id,
        category: 'interactable',
        left: inter.x - 24,
        right: inter.x + 24,
        y: inter.anchorY ?? sampleAreaFloorY(area, inter.x),
      });
    }
    for (const npc of getNpcDefinitionsForArea(areaId, 'green')) {
      const r = npc.paceRadius ?? 0;
      items.push({
        id: `npc:${npc.id}`,
        category: 'npc',
        left: npc.anchorX - r - 20,
        right: npc.anchorX + r + 20,
        y: npc.anchorY ?? sampleAreaFloorY(area, npc.anchorX),
      });
    }
    for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
      if (enc.areaId !== areaId) continue;
      items.push({
        id: `enc:${enc.id}`,
        category: 'encounter',
        left: enc.x - 28,
        right: enc.x + 28,
        y: enc.y ?? sampleAreaFloorY(area, enc.x),
      });
    }
    for (const disc of ALL_EXPLORATION_DISCOVERIES) {
      if (disc.areaId !== areaId) continue;
      items.push({
        id: `disc:${disc.id}`,
        category: 'discovery',
        left: disc.x - 24,
        right: disc.x + 24,
        y: disc.y,
      });
    }
    for (const err of ALL_EXPLORATION_ERRANDS) {
      for (const obj of err.targets) {
        if (obj.areaId !== areaId) continue;
        items.push({
          id: `err:${obj.id}`,
          category: 'errand',
          left: obj.x - 24,
          right: obj.x + 24,
          y: obj.y,
        });
      }
    }
    for (const sp of area.setPieces ?? []) {
      const halfW = (sp.blockingCollider?.width ?? sp.width) * 0.5;
      items.push({
        id: `sp:${sp.id}`,
        category: 'set_piece',
        left: sp.x - halfW,
        right: sp.x + halfW,
        y: sp.y,
      });
    }
    for (const h of PLAYABLE_ROAMING_HANGOUTS) {
      if (h.areaId !== areaId) continue;
      items.push({
        id: `hangout:${h.id}`,
        category: 'hangout',
        left: h.x - 22,
        right: h.x + 22,
        y: h.y ?? sampleAreaFloorY(area, h.x),
      });
    }
    return items;
  };

  const newPhase1Ids = new Set<string>([
    ...PHASE1_NEW_SET_PIECES.map((s) => `sp:${s.id}`),
    ...PHASE1_NEW_HANGOUT_IDS.map((id) => `hangout:${id}`),
  ]);

  const affectedAreas = new Set<AreaId>([
    ...PHASE1_NEW_SET_PIECES.map((s) => s.areaId),
    ...PHASE1_NEW_HANGOUT_IDS.map(
      (id) => PLAYABLE_ROAMING_HANGOUTS.find((h) => h.id === id)!.areaId
    ),
  ]);

  for (const areaId of affectedAreas) {
    const footprints = buildAreaFootprints(areaId);
    const newItems = footprints.filter((f) => newPhase1Ids.has(f.id));
    for (const item of newItems) {
      for (const other of footprints) {
        if (item.id === other.id) continue;
        // Skip pairs cleanly separated onto distinct vertical levels (mezzanine vs ground)
        if (Math.abs(item.y - other.y) >= VERTICAL_TIER_SEPARATION_PX) continue;
        const gap = horizontalGap(item, other);
        // Require at least 48px edge-to-edge clearance on the same elevation tier
        assert.ok(
          gap >= 48,
          `Spatial overlap in ${areaId}: ${item.id} [${item.left}..${item.right}, y=${item.y}] is only ${gap}px from ${other.id} [${other.left}..${other.right}, y=${other.y}]`
        );
      }
    }
  }
});
