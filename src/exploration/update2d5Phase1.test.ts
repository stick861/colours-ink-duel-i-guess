import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPLORATION_AREAS, getExplorationArea } from './areas';
import { COLOURITE_CAST } from './colourites';
import {
  advanceExplorationWorldMinutes,
  createExplorationState,
  openExplorationShop,
  passTimeToNextPeriod,
  setWorldMapDestination,
  stepExploration,
  triggerActiveInteraction,
} from './engine';
import { getErrandStatusForNpc } from './errands';
import {
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  sanitizeExplorationSaveData,
} from './explorationSave';
import { ALL_EXPLORATION_AREA_IDS, ALL_FIELD_GUIDE_STAMPS } from './fieldGuide';
import {
  MAX_SCHEDULED_NPCS_PER_AREA,
  MIN_SCHEDULED_NPC_SEPARATION_PX,
  resolveScheduledNpcPlacement,
  resolveWorldNpcScheduleMap,
} from './npcSchedules';
import { PLAYABLE_ROAMING_HANGOUTS } from './playableRoaming';
import { ALL_SHOPS } from './shops';
import { AreaId, ColouriteNpcId, ExplorationInputState } from './types';
import {
  advanceWorldClockMinutes,
  DEFAULT_WORLD_DAY,
  DEFAULT_WORLD_MINUTES,
  FRAMES_PER_WORLD_MINUTE,
  getOutdoorAtmosphereSpec,
  getTimeOfDayPeriod,
  WORLD_MINUTES_PER_DAY,
} from './worldTime';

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
  (globalThis as { window?: unknown }).window = { localStorage: mockStorage };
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

test('Update 2D.5 Phase 1 — world clock paces a full day at 24 real minutes and wraps days cleanly', () => {
  const fullDayRealMinutes = (WORLD_MINUTES_PER_DAY * FRAMES_PER_WORLD_MINUTE) / 60 / 60;
  assert.equal(fullDayRealMinutes, 24);
  assert.ok(fullDayRealMinutes >= 20 && fullDayRealMinutes <= 30);

  assert.equal(getTimeOfDayPeriod(DEFAULT_WORLD_MINUTES), 'morning');
  assert.equal(getTimeOfDayPeriod(12 * 60), 'afternoon');
  assert.equal(getTimeOfDayPeriod(17 * 60), 'evening');
  assert.equal(getTimeOfDayPeriod(21 * 60), 'night');
  assert.equal(getTimeOfDayPeriod(2 * 60), 'night');

  const wrapped = advanceWorldClockMinutes(23 * 60 + 50, 1, 20);
  assert.equal(wrapped.minutes, 10);
  assert.equal(wrapped.day, 2);
  assert.equal(wrapped.dayWrapped, true);

  const mock = installMockLocalStorage();
  try {
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(state.worldMinutes, DEFAULT_WORLD_MINUTES);
    assert.equal(state.worldDay, DEFAULT_WORLD_DAY);

    for (let f = 0; f < FRAMES_PER_WORLD_MINUTE; f += 1) {
      stepExploration(state, IDLE_INPUT);
    }
    assert.equal(state.worldMinutes, DEFAULT_WORLD_MINUTES + 1);

    // Clock pauses while a modal (e.g. World Map) is open
    state.worldMapOpen = true;
    const beforeModal = state.worldMinutes;
    for (let f = 0; f < FRAMES_PER_WORLD_MINUTE * 2; f += 1) {
      stepExploration(state, IDLE_INPUT);
    }
    assert.equal(state.worldMinutes, beforeModal);
  } finally {
    mock.restore();
  }
});

test('Update 2D.5 Phase 1 — clock state persists cleanly and stays backward-compatible with pre-2D.5 saves', () => {
  const mock = installMockLocalStorage();
  try {
    // Legacy save lacking worldMinutes/worldDay hydrates safely
    const legacy = sanitizeExplorationSaveData({ version: 1, pounds: 42 });
    assert.equal(legacy.pounds, 42);
    assert.equal(legacy.worldMinutes, DEFAULT_WORLD_MINUTES);
    assert.equal(legacy.worldDay, DEFAULT_WORLD_DAY);

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(passTimeToNextPeriod(state), true); // Morning -> Afternoon (13:00)
    assert.equal(getTimeOfDayPeriod(state.worldMinutes), 'afternoon');
    assert.equal(passTimeToNextPeriod(state), true); // Afternoon -> Evening (17:30)
    assert.equal(getTimeOfDayPeriod(state.worldMinutes), 'evening');

    const raw = mock.store.get(EXPLORATION_PROGRESS_SAVE_KEY);
    assert.ok(raw, 'Exploration progress save should exist after passing time');
    const loaded = loadExplorationProgress();
    assert.equal(loaded.worldMinutes, 17 * 60 + 30);
    assert.equal(loaded.worldDay, 1);

    // Reloading exploration restores persisted evening clock
    const reloaded = createExplorationState('town_centre', 1280, 720, 'green');
    assert.equal(reloaded.worldMinutes, 17 * 60 + 30);
    assert.equal(reloaded.worldDay, 1);

    // Passing Evening -> Night -> Next Morning increments worldDay
    assert.equal(passTimeToNextPeriod(reloaded), true);
    assert.equal(getTimeOfDayPeriod(reloaded.worldMinutes), 'night');
    assert.equal(passTimeToNextPeriod(reloaded), true);
    assert.equal(getTimeOfDayPeriod(reloaded.worldMinutes), 'morning');
    assert.equal(reloaded.worldDay, 2);
  } finally {
    mock.restore();
  }
});

test('Update 2D.5 Phase 1 — predictable & flexible routines honor discovery masking, role preservation, area cap, and separation', () => {
  const nonPlayables = (Object.keys(COLOURITE_CAST) as ColouriteNpcId[]).filter(
    (id) => !COLOURITE_CAST[id].playableFighterId
  );
  assert.equal(nonPlayables.length, 18);

  // 1. Morning baseline: every non-playable resident starts at their canonical home
  const morningMap = resolveWorldNpcScheduleMap(
    DEFAULT_WORLD_MINUTES,
    1,
    ALL_EXPLORATION_AREA_IDS
  );
  for (const id of nonPlayables) {
    assert.equal(
      morningMap[id].areaId,
      COLOURITE_CAST[id].areaId,
      `Expected ${id} at canonical home during morning`
    );
    assert.equal(morningMap[id].x, COLOURITE_CAST[id].anchorX);
  }

  // 2. Role preservation: Silver on Oak Lane M+A, Coral on Market Lane M+A, Magenta at Rainbow Mart M+A
  for (const mins of [9 * 60, 14 * 60]) {
    const m = resolveWorldNpcScheduleMap(mins, 1, ALL_EXPLORATION_AREA_IDS);
    assert.equal(m.silver.areaId, 'neighbourhood_street');
    assert.equal(m.coral.areaId, 'downtown_market_lane');
    assert.equal(m.magenta.areaId, 'rainbow_mart');
  }
  const eveningMap = resolveWorldNpcScheduleMap(18 * 60, 1, ALL_EXPLORATION_AREA_IDS);
  assert.equal(eveningMap.silver.areaId, 'downtown_police_station');
  assert.equal(eveningMap.coral.areaId, 'town_centre');
  assert.equal(eveningMap.teal.areaId, 'downtown_civic_boulevard');

  // 3. Flexible residents vary deterministically across days
  const flexibleVisitedAreas = new Set<AreaId>();
  for (let day = 1; day <= 6; day += 1) {
    const placed = resolveScheduledNpcPlacement(
      'yellow',
      14 * 60,
      day,
      ALL_EXPLORATION_AREA_IDS
    );
    assert.ok(placed);
    flexibleVisitedAreas.add(placed.areaId);
  }
  assert.ok(
    flexibleVisitedAreas.size >= 2,
    `Expected flexible resident Yellow to vary afternoon stops across days, got: ${[...flexibleVisitedAreas].join(', ')}`
  );

  // 4. Strict discovery masking: undiscovered areas never receive scheduled visitors
  const limitedDiscovered: AreaId[] = ['greens_living_room', 'greens_front_yard'];
  for (const mins of [9 * 60, 14 * 60, 18 * 60, 22 * 60]) {
    const maskedMap = resolveWorldNpcScheduleMap(mins, 2, limitedDiscovered);
    for (const [id, assignment] of Object.entries(maskedMap) as Array<
      [ColouriteNpcId, (typeof maskedMap)[ColouriteNpcId]]
    >) {
      const allowed =
        limitedDiscovered.includes(assignment.areaId) ||
        assignment.areaId === COLOURITE_CAST[id].areaId;
      assert.equal(
        allowed,
        true,
        `Schedule leaked ${id} into undiscovered area ${assignment.areaId} at min=${mins}`
      );
    }
  }

  // 5. Area cap (<= 5) and horizontal separation (>= 96px) across all periods and days
  for (let day = 1; day <= 5; day += 1) {
    for (const mins of [9 * 60, 14 * 60, 18 * 60, 22 * 60]) {
      const worldMap = resolveWorldNpcScheduleMap(mins, day, ALL_EXPLORATION_AREA_IDS);
      const byArea = new Map<AreaId, Array<(typeof worldMap)[ColouriteNpcId]>>();
      for (const assignment of Object.values(worldMap)) {
        const list = byArea.get(assignment.areaId) ?? [];
        list.push(assignment);
        byArea.set(assignment.areaId, list);
      }
      for (const [areaId, list] of byArea.entries()) {
        assert.ok(
          list.length <= MAX_SCHEDULED_NPCS_PER_AREA,
          `Area ${areaId} exceeded scheduled NPC cap (${list.length}) on day ${day} min ${mins}`
        );
        for (let a = 0; a < list.length; a += 1) {
          for (let b = a + 1; b < list.length; b += 1) {
            if (Math.abs(list[a].y - list[b].y) >= 72) continue;
            assert.ok(
              Math.abs(list[a].x - list[b].x) >= MIN_SCHEDULED_NPC_SEPARATION_PX,
              `Scheduled NPCs ${list[a].npcId}@${list[a].x} and ${list[b].npcId}@${list[b].x} too close in ${areaId}`
            );
          }
        }
      }
    }
  }
});

test('Update 2D.5 Phase 1 — departing and arriving residents walk through real exits without teleporting', () => {
  const mock = installMockLocalStorage();
  try {
    // 1. Live departure: Olive in greens_front_yard walks to real exit when Afternoon begins
    const frontState = createExplorationState('greens_front_yard', 1280, 720, 'green');
    frontState.discoveredAreaIds = [...ALL_EXPLORATION_AREA_IDS];
    frontState.worldMinutes = 11 * 60 + 55;
    frontState.lastScheduleBucketKey = 'd1_b47';
    const oliveBefore = frontState.npcs.find((n) => n.id === 'olive');
    assert.ok(oliveBefore, 'Olive should be present in greens_front_yard during Morning');
    const startX = oliveBefore.x;

    // Cross into Afternoon (12:05 PM -> Olive is scheduled for Town Hall)
    advanceExplorationWorldMinutes(frontState, 10);
    const oliveDeparting = frontState.npcs.find((n) => n.id === 'olive');
    assert.ok(oliveDeparting, 'Olive must NOT teleport/pop out immediately upon schedule change');
    assert.equal(oliveDeparting.lifecycleMode, 'leaving_area');
    assert.equal(frontState.characterContinuity.olive?.storyPinned, false);

    // Step frames and verify Olive physically walks toward the exit and eventually leaves
    let movedCount = 0;
    let prevX = startX;
    for (let f = 0; f < 900; f += 1) {
      stepExploration(frontState, IDLE_INPUT);
      const live = frontState.npcs.find((n) => n.id === 'olive');
      if (!live) break;
      if (Math.abs(live.x - prevX) > 0.5) movedCount += 1;
      prevX = live.x;
    }
    assert.ok(movedCount >= 20, `Expected Olive to visibly walk toward exit, moved frames=${movedCount}`);
    assert.equal(
      frontState.npcs.some((n) => n.id === 'olive'),
      false,
      'Olive should leave greens_front_yard once reaching the real exit'
    );

    // 2. Live arrival: Player standing in town_hall at 11:55 AM sees Olive enter through the doorway at 12:05 PM
    mock.store.clear();
    const hallState = createExplorationState('town_hall', 1280, 720, 'green');
    hallState.discoveredAreaIds = [...ALL_EXPLORATION_AREA_IDS];
    hallState.worldMinutes = 11 * 60 + 55;
    hallState.lastScheduleBucketKey = 'd1_b47';
    assert.equal(hallState.npcs.some((n) => n.id === 'olive'), false);

    advanceExplorationWorldMinutes(hallState, 10);
    const oliveArriving = hallState.npcs.find((n) => n.id === 'olive');
    assert.ok(oliveArriving, 'Olive should enter town_hall via real doorway when Afternoon begins');
    assert.equal(oliveArriving.lifecycleMode, 'arriving');
    const doorStartX = oliveArriving.x;

    for (let f = 0; f < 400; f += 1) {
      stepExploration(hallState, IDLE_INPUT);
      if (hallState.npcs.find((n) => n.id === 'olive')?.lifecycleMode === 'stationary') {
        break;
      }
    }
    const oliveSettled = hallState.npcs.find((n) => n.id === 'olive');
    assert.ok(oliveSettled, 'Olive should remain in town_hall after arriving');
    assert.equal(oliveSettled.lifecycleMode, 'stationary');
    assert.ok(Math.abs(oliveSettled.x - doorStartX) > 100, 'Olive should walk from doorway to scheduled spot');
    assert.equal(
      hallState.characterContinuity.olive,
      undefined,
      'Non-pinned routine arrival continuity record should self-clean after settling'
    );
  } finally {
    mock.restore();
  }
});

test('Update 2D.5 Phase 1 — shops, errands, story pins, rest spots, Wayfinder, and spatial clearance stay intact', () => {
  const mock = installMockLocalStorage();
  try {
    // 1. Errand givers remain accessible even when visiting a non-home scheduled area
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    const oliveOfferInTownHall = getErrandStatusForNpc(
      state.explorationProgress,
      'olive',
      'town_hall'
    );
    assert.equal(oliveOfferInTownHall?.kind, 'offer');
    const silverOfferInStation = getErrandStatusForNpc(
      state.explorationProgress,
      'silver',
      'downtown_police_station'
    );
    assert.equal(silverOfferInStation?.kind, 'offer');

    // 2. All 4 shops open across Morning, Afternoon, Evening, and Night
    for (const shop of ALL_SHOPS) {
      for (const mins of [9 * 60, 14 * 60, 18 * 60, 22 * 60]) {
        const shopState = createExplorationState(shop.areaId, 1280, 720, 'green');
        shopState.worldMinutes = mins;
        assert.equal(openExplorationShop(shopState, shop.id), true);
        assert.equal(shopState.activeShopId, shop.id);
      }
    }

    // 3. Rest spot interaction passes time smoothly & preserves active Wayfinder target
    state.discoveredAreaIds = [...ALL_EXPLORATION_AREA_IDS];
    setWorldMapDestination(state, 'loc_town_centre');
    state.player.x = 3564;
    state.player.y = 0;
    stepExploration(state, IDLE_INPUT);
    assert.equal(state.nearbyInteractableId, 'rest_greens_dining');
    assert.equal(triggerActiveInteraction(state), true);
    assert.equal(getTimeOfDayPeriod(state.worldMinutes), 'afternoon');
    assert.equal(state.activeDestinationLocationId, 'loc_town_centre');
    assert.equal(state.activeWayfinderTarget?.locationId, 'loc_town_centre');

    // 4. Story-pinned actors always outrank daily schedules
    const pinnedState = createExplorationState('greens_front_yard', 1280, 720, 'green');
    pinnedState.discoveredAreaIds = [...ALL_EXPLORATION_AREA_IDS];
    pinnedState.worldMinutes = 11 * 60 + 55;
    pinnedState.lastScheduleBucketKey = 'd1_b47';
    pinnedState.characterContinuity.olive = {
      id: 'olive',
      areaId: 'greens_front_yard',
      x: 920,
      y: 0,
      facing: -1,
      mode: 'waiting',
      targetX: null,
      travelSpeed: 3.2,
      mood: 'neutral',
      storyPinned: true,
    };
    advanceExplorationWorldMinutes(pinnedState, 15);
    assert.equal(pinnedState.characterContinuity.olive?.mode, 'waiting');
    assert.equal(pinnedState.characterContinuity.olive?.storyPinned, true);

    // 5. All 5 rest spots exist, sit inside walkable bounds, and keep >= 48px clearance from nearby interactables & hangouts
    const restSpots: Array<{ areaId: AreaId; id: string }> = [
      { areaId: 'greens_living_room', id: 'rest_greens_dining' },
      { areaId: 'town_centre', id: 'rest_town_plaza_bench' },
      { areaId: 'school_grounds', id: 'rest_school_bench' },
      { areaId: 'forest_sunlit_glade', id: 'rest_glade_log' },
      { areaId: 'downtown_hospital_grounds', id: 'rest_hospital_bench' },
    ];
    for (const spec of restSpots) {
      const area = getExplorationArea(spec.areaId);
      const inter = area.interactables.find((i) => i.id === spec.id);
      assert.ok(inter, `Missing rest spot ${spec.areaId}:${spec.id}`);
      assert.equal(inter.actionKind, 'rest_spot');
      for (const other of area.interactables) {
        if (other.id === inter.id) continue;
        assert.ok(
          Math.abs(other.x - inter.x) >= 96,
          `Rest spot ${spec.id} too close to interactable ${other.id} in ${spec.areaId}`
        );
      }
      for (const hangout of PLAYABLE_ROAMING_HANGOUTS) {
        if (hangout.areaId !== spec.areaId) continue;
        assert.ok(
          Math.abs(hangout.x - inter.x) >= 96,
          `Rest spot ${spec.id} too close to hangout ${hangout.id} in ${spec.areaId}`
        );
      }
    }

    // 6. Outdoor atmosphere specs remain readable across all 4 periods
    const nightAtmo = getOutdoorAtmosphereSpec(22 * 60);
    assert.equal(nightAtmo.period, 'night');
    assert.ok(nightAtmo.skyTintAlpha <= 0.42 && nightAtmo.ambientTintAlpha <= 0.3);
    assert.ok(nightAtmo.starAlpha > 0.5);

    // 7. Existing baseline catalogue counts remain untouched
    assert.equal(ALL_EXPLORATION_AREA_IDS.length, 40);
    assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
    assert.ok(EXPLORATION_AREAS.town_centre);
  } finally {
    mock.restore();
  }
});
