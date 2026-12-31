import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FighterId } from '../engine/types';
import {
  BUS_ROUTE_DESTINATIONS,
  CAR_FAST_TRAVEL_ZONES,
  FAST_TRAVEL_DESTINATIONS,
  buildExplorationHudSnapshot,
  createExplorationState,
  getDefaultCarFastTravelZoneForArea,
  getFloorYAt,
  isCurrentTransitStop,
  stepExploration,
  triggerActiveInteraction,
  triggerTransitByStopId,
} from './engine';
import { EXPLORATION_AREAS } from './areas';
import {
  DYNAMIC_EVENTS,
  DYNAMIC_EVENT_BY_ID,
  DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS,
  VALID_DYNAMIC_EVENT_IDS,
  buildDynamicEventDialogue,
  getActiveDynamicEventForArea,
  getDynamicEventDayKey,
  isDynamicEventActiveForClock,
  resolveActiveDynamicEvents,
} from './dynamicEvents';
import {
  createDefaultExplorationSave,
  recordDynamicEventParticipation,
  sanitizeExplorationSaveData,
} from './explorationSave';
import {
  AreaId,
  CarFastTravelZoneId,
  ExplorationInputState,
} from './types';

const ALL_PLAYABLE_AVATAR_IDS: readonly FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

function makeInput(overrides: Partial<ExplorationInputState> = {}): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    jump: false,
    jumpPressed: false,
    sprint: false,
    interactPressed: false,
    ...overrides,
  };
}

test("Update 2D.5 Phase 3 — Green's Car expansion covers all 5 districts cleanly with zero scroll clutter", () => {
  assert.equal(CAR_FAST_TRAVEL_ZONES.length, 5);
  assert.equal(FAST_TRAVEL_DESTINATIONS.length, 17);
  assert.equal(BUS_ROUTE_DESTINATIONS.length, 3);

  // All 8 original Green's Car stop IDs are preserved
  const originalStopIds = [
    'greens_driveway',
    'waffle_stand',
    'school_car_park',
    'town_centre_plaza',
    'rainbow_mart_stop',
    'the_arcade_stop',
    'town_hall_stop',
    'sandy_desert_outpost',
  ];
  for (const id of originalStopIds) {
    assert.ok(
      FAST_TRAVEL_DESTINATIONS.some((d) => d.id === id),
      `Original Green's Car stop ${id} must remain present`
    );
  }

  // Unique stop IDs, valid registered areas, assigned carZoneId, and grounded obstacle-free spawns
  const seenIds = new Set<string>();
  const zoneCounts = new Map<CarFastTravelZoneId, number>();

  for (const dest of FAST_TRAVEL_DESTINATIONS) {
    assert.ok(!seenIds.has(dest.id), `Duplicate fast-travel stop ID: ${dest.id}`);
    seenIds.add(dest.id);

    assert.ok(dest.carZoneId, `Stop ${dest.id} must have a carZoneId`);
    zoneCounts.set(dest.carZoneId, (zoneCounts.get(dest.carZoneId) ?? 0) + 1);

    const area = EXPLORATION_AREAS[dest.areaId];
    assert.ok(area, `Stop ${dest.id} points to missing area ${dest.areaId}`);
    assert.ok(
      dest.spawn.x >= 90 && dest.spawn.x <= area.worldWidth - 90,
      `Stop ${dest.id} spawn.x (${dest.spawn.x}) must be inside ${dest.areaId} bounds`
    );
    const floorY = getFloorYAt(area, dest.spawn.x);
    assert.ok(Number.isFinite(floorY), `Stop ${dest.id} must have a valid floor height`);
  }

  // Every district tab has 2..5 stops so zero vertical scrolling is ever required
  for (const zone of CAR_FAST_TRAVEL_ZONES) {
    const count = zoneCounts.get(zone.id) ?? 0;
    assert.ok(
      count >= 2 && count <= 5,
      `Car zone ${zone.id} should have between 2 and 5 stops, got ${count}`
    );
  }

  // Default zone helper maps every major district accurately
  assert.equal(getDefaultCarFastTravelZoneForArea('greens_front_yard'), 'oak_school');
  assert.equal(getDefaultCarFastTravelZoneForArea('school_grounds'), 'oak_school');
  assert.equal(getDefaultCarFastTravelZoneForArea('forest_edge_trail'), 'forest');
  assert.equal(getDefaultCarFastTravelZoneForArea('forest_pine_ridge'), 'forest');
  assert.equal(getDefaultCarFastTravelZoneForArea('town_centre'), 'town_centre');
  assert.equal(getDefaultCarFastTravelZoneForArea('the_arcade'), 'town_centre');
  assert.equal(getDefaultCarFastTravelZoneForArea('downtown_market_lane'), 'downtown');
  assert.equal(getDefaultCarFastTravelZoneForArea('downtown_hospital_grounds'), 'downtown');
  assert.equal(getDefaultCarFastTravelZoneForArea('sandy_desert'), 'desert');
  assert.equal(getDefaultCarFastTravelZoneForArea('turquoises_lab'), 'desert');
});

test("Update 2D.5 Phase 3 — Green's Car travels reliably to new Forest, Downtown, and Desert Lab stops", () => {
  const destinationsToTest: Array<{ stopId: string; expectedArea: AreaId }> = [
    { stopId: 'forest_trailhead_stop', expectedArea: 'forest_edge_trail' },
    { stopId: 'downtown_market_stop', expectedArea: 'downtown_market_lane' },
    { stopId: 'turquoises_lab_stop', expectedArea: 'turquoises_lab' },
  ];

  for (const target of destinationsToTest) {
    const state = createExplorationState('greens_front_yard', 1280, 720, 'green');
    state.fastTravelOpen = true;
    state.transitMode = 'car';

    const ok = triggerTransitByStopId(state, 'car', target.stopId);
    assert.equal(ok, true, `Driving to ${target.stopId} should succeed`);
    assert.equal(state.fastTravelOpen, false);
    assert.equal(state.transitMode, null);

    for (let i = 0; i < 45; i++) {
      stepExploration(state, makeInput(), 1280, 720);
    }

    assert.equal(state.area.id, target.expectedArea);
    assert.equal(state.player.grounded, true);
    const stop = FAST_TRAVEL_DESTINATIONS.find((d) => d.id === target.stopId)!;
    assert.equal(isCurrentTransitStop(state.area.id, state.player.x, stop), true);
  }
});

test('Update 2D.5 Phase 3 — Dynamic Events catalogue integrity, interactable clearance, and 6-character vignettes', () => {
  assert.equal(DYNAMIC_EVENTS.length, 10);
  assert.equal(VALID_DYNAMIC_EVENT_IDS.size, 10);

  for (const evt of DYNAMIC_EVENTS) {
    assert.equal(DYNAMIC_EVENT_BY_ID[evt.id], evt);

    const area = EXPLORATION_AREAS[evt.areaId];
    assert.ok(area, `Event ${evt.id} targets unregistered area ${evt.areaId}`);
    assert.ok(
      evt.x >= 120 && evt.x <= area.worldWidth - 120,
      `Event ${evt.id} x=${evt.x} must sit cleanly inside ${evt.areaId} (worldWidth=${area.worldWidth})`
    );
    assert.ok(evt.dailyRewardPounds >= 0 && evt.dailyRewardPounds <= 5);
    assert.ok(evt.periods.length >= 1);

    // Must not overlap existing static interactables in the same area
    for (const inter of area.interactables) {
      const dist = Math.abs(inter.x - evt.x);
      assert.ok(
        dist >= 95,
        `Event ${evt.id} (x=${evt.x}) is too close (${dist}px) to interactable ${inter.id} (x=${inter.x}) in ${evt.areaId}`
      );
    }

    // Distinct character-voiced vignette for every playable Colourite
    const avatarLines = new Set<string>();
    const hostReplies = new Set<string>();
    for (const avatarId of ALL_PLAYABLE_AVATAR_IDS) {
      const v = evt.vignettes[avatarId];
      assert.ok(v, `Event ${evt.id} missing vignette for ${avatarId}`);
      assert.ok(v.hostReply.trim().length >= 12);
      assert.ok(v.avatarLine.trim().length >= 12);
      avatarLines.add(v.avatarLine);
      hostReplies.add(v.hostReply);

      const dialogue = buildDynamicEventDialogue(evt, avatarId, 0);
      assert.ok(dialogue.lines.length >= 2);
      assert.equal(dialogue.lines[0].speakerName, evt.hostName);
      assert.equal(dialogue.lines[0].speakerId, evt.hostNpcId);
    }
    assert.equal(
      avatarLines.size,
      ALL_PLAYABLE_AVATAR_IDS.length,
      `Event ${evt.id} should give each of the 6 Colourites a unique reply`
    );
    assert.equal(
      hostReplies.size,
      ALL_PLAYABLE_AVATAR_IDS.length,
      `Event ${evt.id} should give each of the 6 Colourites a unique host line`
    );
  }
});

test('Update 2D.5 Phase 3 — Discovery masking, time-of-day rotation, and odd/even day cadence', () => {
  const allAreas = Object.keys(EXPLORATION_AREAS) as AreaId[];

  // Morning Day 1 (odd): Waffle Rush (daily) + Rainbow Mart Restock (odd) active; Town Hall (even) inactive
  const morningDay1 = resolveActiveDynamicEvents({
    worldDay: 1,
    worldMinutes: 9 * 60,
    discoveredAreaIds: allAreas,
    participatedEventDayKeys: [],
  });
  const morningDay1Ids = morningDay1.map((e) => e.id);
  assert.ok(morningDay1Ids.includes('evt_waffle_rush'));
  assert.ok(morningDay1Ids.includes('evt_mart_restock'));
  assert.ok(!morningDay1Ids.includes('evt_town_hall_notice'));

  // Morning Day 2 (even): Waffle Rush (daily) + Town Hall (even) active; Mart Restock (odd) inactive
  const morningDay2 = resolveActiveDynamicEvents({
    worldDay: 2,
    worldMinutes: 9 * 60,
    discoveredAreaIds: allAreas,
    participatedEventDayKeys: [],
  });
  const morningDay2Ids = morningDay2.map((e) => e.id);
  assert.ok(morningDay2Ids.includes('evt_waffle_rush'));
  assert.ok(morningDay2Ids.includes('evt_town_hall_notice'));
  assert.ok(!morningDay2Ids.includes('evt_mart_restock'));

  // Afternoon Day 1 (odd) vs Day 2 (even)
  assert.equal(isDynamicEventActiveForClock(DYNAMIC_EVENT_BY_ID.evt_arcade_showdown, 1, 14 * 60), true);
  assert.equal(isDynamicEventActiveForClock(DYNAMIC_EVENT_BY_ID.evt_arcade_showdown, 2, 14 * 60), false);
  assert.equal(isDynamicEventActiveForClock(DYNAMIC_EVENT_BY_ID.evt_courtyard_kickabout, 2, 14 * 60), true);

  // Evening & Night
  const eveningIds = resolveActiveDynamicEvents({
    worldDay: 1,
    worldMinutes: 18 * 60,
    discoveredAreaIds: allAreas,
    participatedEventDayKeys: [],
  }).map((e) => e.id);
  assert.ok(eveningIds.includes('evt_fountain_busking'));
  assert.ok(eveningIds.includes('evt_porch_lanterns'));
  assert.ok(eveningIds.includes('evt_glade_fireflies'));
  assert.ok(!eveningIds.includes('evt_desert_stargaze'));

  const nightIds = resolveActiveDynamicEvents({
    worldDay: 1,
    worldMinutes: 22 * 60,
    discoveredAreaIds: allAreas,
    participatedEventDayKeys: [],
  }).map((e) => e.id);
  assert.ok(nightIds.includes('evt_desert_stargaze'));
  assert.ok(nightIds.includes('evt_glade_fireflies'));
  assert.ok(!nightIds.includes('evt_porch_lanterns'));

  // Strict discovery masking: undiscovered areas must NEVER leak into world event list
  const maskedEvening = resolveActiveDynamicEvents({
    worldDay: 1,
    worldMinutes: 18 * 60,
    discoveredAreaIds: ['greens_front_yard'],
    participatedEventDayKeys: [],
  });
  assert.deepEqual(
    maskedEvening.map((e) => e.id),
    ['evt_porch_lanterns']
  );

  // Area lookup matches active event cleanly
  assert.equal(
    getActiveDynamicEventForArea({
      areaId: 'greens_front_yard',
      worldDay: 1,
      worldMinutes: 18 * 60,
      discoveredAreaIds: allAreas,
    })?.id,
    'evt_porch_lanterns'
  );
  assert.equal(
    getActiveDynamicEventForArea({
      areaId: 'greens_front_yard',
      worldDay: 1,
      worldMinutes: 9 * 60,
      discoveredAreaIds: allAreas,
    }),
    null
  );
});

test('Update 2D.5 Phase 3 — Engine interaction, daily reward cap, persistence, priority, and suppression', () => {
  const allAreas = Object.keys(EXPLORATION_AREAS) as AreaId[];

  // 1. Morning Day 1 on Oak Lane (Silver's Morning Waffle Rush @ x=2095, +£4 once/day)
  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  state.discoveredAreaIds = allAreas;
  state.worldDay = 1;
  state.worldMinutes = 9 * 60 + 15;
  state.explorationProgress = {
    ...createDefaultExplorationSave(),
    pounds: 10,
    lifetimePoundsEarned: 10,
    worldDay: 1,
    worldMinutes: 9 * 60 + 15,
  };

  // Move Green right onto the event hotspot (x=1440)
  state.player.x = 1440;
  state.player.y = getFloorYAt(state.area, 1440);
  stepExploration(state, makeInput(), 1280, 720);

  const hudBefore = buildExplorationHudSnapshot(state);
  assert.equal(hudBefore.activeAreaEvent?.id, 'evt_waffle_rush');
  assert.equal(hudBefore.activeAreaEvent?.participatedToday, false);
  assert.equal(state.nearbyDynamicEventId, 'evt_waffle_rush');
  assert.equal(hudBefore.nearbyInteractable?.isDynamicEvent, true);

  // Interact [E] -> opens event vignette dialogue & awards +£4 once for Day 1
  assert.equal(triggerActiveInteraction(state), true);
  assert.ok(state.activeDialogue, 'Interacting with active dynamic event must open dialogue');
  assert.equal(state.activeDialogue.npcId, 'silver');
  assert.equal(state.activeDialogue.lines[0].speakerName, 'Silver');
  assert.equal(state.explorationProgress.pounds, 14);
  assert.ok(state.explorationProgress.participatedEventDayKeys?.includes('evt_waffle_rush@d1'));
  assert.ok(state.explorationProgress.seenDynamicEventIds?.includes('evt_waffle_rush'));

  // Dismiss dialogue and interact a second time on the SAME day -> dialogue replays cleanly, ZERO double payout!
  state.activeDialogue = null;
  stepExploration(state, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(state), true);
  assert.ok(state.activeDialogue);
  assert.equal(
    state.explorationProgress.pounds,
    14,
    'Repeat same-day event participation must never double-pay'
  );

  // Day 2 fresh eligibility -> awards +£4 once on Day 2
  const day2Result = recordDynamicEventParticipation(state.explorationProgress, 'evt_waffle_rush', 2);
  assert.equal(day2Result.alreadyParticipatedToday, false);
  assert.equal(day2Result.poundsAwarded, 4);
  assert.equal(day2Result.save.pounds, 18);
  assert.ok(day2Result.save.participatedEventDayKeys?.includes('evt_waffle_rush@d2'));

  // Repeat Day 2 call -> no double award
  const day2Repeat = recordDynamicEventParticipation(day2Result.save, 'evt_waffle_rush', 2);
  assert.equal(day2Repeat.alreadyParticipatedToday, true);
  assert.equal(day2Repeat.poundsAwarded, 0);
  assert.equal(day2Repeat.save.pounds, 18);

  // 2. Sanitization & persistence cap check
  const bloatedKeys = Array.from({ length: 65 }, (_, i) => `evt_waffle_rush@d${i + 1}`);
  const sanitized = sanitizeExplorationSaveData({
    ...day2Result.save,
    participatedEventDayKeys: [...bloatedKeys, 'invalid_event@d1', 'evt_waffle_rush@d0'],
    seenDynamicEventIds: ['evt_waffle_rush', 'not_a_real_event' as never, 'evt_porch_lanterns'],
  });
  assert.equal(sanitized.participatedEventDayKeys?.length, DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS);
  assert.equal(
    sanitized.participatedEventDayKeys?.[sanitized.participatedEventDayKeys.length - 1],
    'evt_waffle_rush@d65'
  );
  assert.deepEqual(sanitized.seenDynamicEventIds, ['evt_waffle_rush', 'evt_porch_lanterns']);

  // 3. Lower interact priority than doors / NPCs / set pieces
  const frontYard = createExplorationState('greens_front_yard', 1280, 720, 'green');
  frontYard.discoveredAreaIds = allAreas;
  frontYard.worldDay = 1;
  frontYard.worldMinutes = 18 * 60;
  // Stand next to front door (x=420): door takes precedence and dynamic event is not targeted
  frontYard.player.x = 420;
  frontYard.player.y = getFloorYAt(frontYard.area, 420);
  stepExploration(frontYard, makeInput(), 1280, 720);
  assert.equal(frontYard.nearbyInteractableId, 'front_door_inside');
  assert.equal(frontYard.nearbyDynamicEventId, null);

  // Walk to evt_porch_lanterns (x=720): becomes active prompt cleanly
  frontYard.player.x = 720;
  frontYard.player.y = getFloorYAt(frontYard.area, 720);
  stepExploration(frontYard, makeInput(), 1280, 720);
  assert.equal(frontYard.nearbyDynamicEventId, 'evt_porch_lanterns');

  // Verify ALL 10 dynamic events activate unobstructed in-engine at their scheduled time
  for (const evt of DYNAMIC_EVENTS) {
    const s = createExplorationState(evt.areaId, 1280, 720, 'green');
    s.discoveredAreaIds = allAreas;
    s.worldDay = evt.dayCadence === 'even' ? 2 : 1;
    s.worldMinutes =
      evt.periods[0] === 'morning'
        ? 555
        : evt.periods[0] === 'afternoon'
          ? 840
          : evt.periods[0] === 'evening'
            ? 1080
            : 1320;
    s.player.x = evt.x;
    s.player.y = getFloorYAt(s.area, evt.x);
    stepExploration(s, makeInput(), 1280, 720);
    assert.equal(
      s.nearbyDynamicEventId,
      evt.id,
      `Event ${evt.id} at ${evt.areaId}@${evt.x} must be unobstructed and interactive`
    );
  }

  // 4. Story-scene suppression: active story scene suppresses free-roam dynamic events
  assert.equal(
    getActiveDynamicEventForArea({
      areaId: 'greens_front_yard',
      worldDay: 1,
      worldMinutes: 18 * 60,
      discoveredAreaIds: allAreas,
      storyBlocking: true,
    }),
    null
  );
  frontYard.story.activeScene = {
    scene: { id: 'test_scene', episodeLabel: 'Ep 1', sceneTitle: 'Test Scene', beats: [{ speakerName: 'Green', speakerColor: '#22C55E', text: 'Test' }] },
    beatIndex: 0,
    choiceResponseQueue: [],
    choiceResponseIndex: 0,
    selectedChoiceId: null,
    autoAdvance: false,
    pendingSpar: null,
  } as never;
  assert.equal(buildExplorationHudSnapshot(frontYard).activeAreaEvent, null);
  assert.equal(getDynamicEventDayKey('evt_porch_lanterns', 1), 'evt_porch_lanterns@d1');
});

test('Update 2D.5 Phase 3 — eventRenderer adheres strictly to lineless vector art rules', () => {
  const rendererPath = path.resolve(process.cwd(), 'src/exploration/eventRenderer.ts');
  const source = fs.readFileSync(rendererPath, 'utf8');
  assert.equal(/\bctx\.stroke\s*\(/.test(source), false, 'eventRenderer must never call ctx.stroke()');
  assert.equal(/\bctx\.strokeRect\s*\(/.test(source), false, 'eventRenderer must never call ctx.strokeRect()');
  assert.equal(/\bctx\.setLineDash\s*\(/.test(source), false, 'eventRenderer must never call ctx.setLineDash()');
});
