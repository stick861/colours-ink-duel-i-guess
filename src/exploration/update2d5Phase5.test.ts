import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExplorationHudSnapshot,
  createExplorationState,
} from './engine';
import { ALL_FIELD_GUIDE_STAMPS } from './fieldGuide';
import {
  buildLivingTownSummary,
  filterLivingTownResidents,
} from './livingTownSummary';
import { buildMasterySummary } from './masterySummary';
import { createDefaultExplorationSave } from './explorationSave';
import { buildWorldTimeSnapshot } from './worldTime';
import { AreaId } from './types';

test('Update 2D.5 Phase 5: Living Town respects strict discovery masking on fresh saves', () => {
  const state = createExplorationState('greens_living_room');
  state.discoveredAreaIds = ['greens_living_room'];
  state.explorationProgress = createDefaultExplorationSave();
  state.explorationProgress.visitedExplorationAreaIds = ['greens_living_room'];

  const hud = buildExplorationHudSnapshot(state);
  const summary = buildLivingTownSummary({
    explorationProgress: hud.explorationProgress,
    worldTime: buildWorldTimeSnapshot(9 * 60 + 30, 1),
    activeAreaId: hud.areaId,
    activeAvatarId: hud.activeAvatarId,
    characterLocations: hud.characterLocations,
    discoveredAreaIds: ['greens_living_room'],
  });

  // Undiscovered morning events (like Oak Lane Waffle Rush) must NOT be leaked
  assert.equal(summary.activeHappenings.length, 0);
  assert.equal(summary.rememberedHappenings.length, 0);
  assert.equal(summary.familiarResidentCount, 0);

  // Active avatar and same-room squad member are visible cleanly
  const green = summary.residents.find((r) => r.npcId === 'green');
  const blue = summary.residents.find((r) => r.npcId === 'blue');
  assert.ok(green && blue);
  assert.equal(green.isActiveAvatar, true);
  assert.equal(green.canRouteTo, false);
  assert.equal(blue.isInCurrentArea, true);
  assert.equal(blue.canRouteTo, false);
  assert.equal(blue.familiarityLabel, null);

  // Residents in undiscovered areas are masked as "Around Town" and cannot be routed yet
  const silver = summary.residents.find((r) => r.npcId === 'silver');
  const coral = summary.residents.find((r) => r.npcId === 'coral');
  const turquoise = summary.residents.find((r) => r.npcId === 'turquoise');
  assert.ok(silver && coral && turquoise);
  for (const resident of [silver, coral, turquoise]) {
    assert.equal(resident.isLocationDiscovered, false);
    assert.equal(resident.locationLabel, 'Around Town');
    assert.equal(resident.canRouteTo, false);
  }

  // Familiar filter is cleanly empty on a brand-new save
  assert.equal(filterLivingTownResidents(summary.residents, 'familiar').length, 0);
  assert.equal(filterLivingTownResidents(summary.residents, 'playable').length, 6);
  assert.equal(summary.residents.length, 24);
});

test('Update 2D.5 Phase 5: Living Town surfaces time-of-day happenings and optional scrapbook for discovered areas', () => {
  const save = createDefaultExplorationSave();
  const discovered: AreaId[] = [
    'greens_living_room',
    'greens_front_yard',
    'neighbourhood_street',
    'downtown_market_lane',
    'forest_sunlit_glade',
  ];
  save.visitedExplorationAreaIds = [...discovered];
  save.seenDynamicEventIds = ['evt_waffle_rush'];
  save.participatedEventDayKeys = ['evt_waffle_rush@d1'];

  const charLocations = {
    green: { areaId: 'greens_living_room' as AreaId, locationLabel: "Green's Living Room" },
    blue: { areaId: 'greens_living_room' as AreaId, locationLabel: "Green's Living Room" },
    black: { areaId: 'greens_house_upstairs' as AreaId, locationLabel: 'Upstairs Hallway' },
    orange: { areaId: 'the_arcade' as AreaId, locationLabel: 'The Arcade' },
    red: { areaId: 'sandy_desert' as AreaId, locationLabel: 'Sandy Desert' },
    white: { areaId: 'sandy_desert' as AreaId, locationLabel: 'Sandy Desert' },
  };

  // Morning Day 1: Silver's Waffle Rush active on Oak Lane, Coral's Midday Market Hour inactive
  const morningSummary = buildLivingTownSummary({
    explorationProgress: save,
    worldTime: buildWorldTimeSnapshot(9 * 60 + 30, 1),
    activeAreaId: 'greens_living_room',
    activeAvatarId: 'green',
    characterLocations: charLocations,
    discoveredAreaIds: discovered,
  });

  const waffle = morningSummary.activeHappenings.find(
    (h) => h.id === 'evt_waffle_rush'
  );
  assert.ok(waffle, 'Expected morning Waffle Rush in discovered Oak Lane');
  assert.equal(waffle.canRouteTo, true);
  assert.equal(waffle.isInCurrentArea, false);
  assert.equal(waffle.participatedToday, true);
  assert.equal(
    morningSummary.activeHappenings.some((h) => h.id === 'evt_market_tasting'),
    false
  );

  // Scrapbook strictly lists experienced moments only (zero uncollected checklist slots)
  assert.equal(morningSummary.rememberedHappenings.length, 1);
  assert.equal(morningSummary.rememberedHappenings[0].id, 'evt_waffle_rush');
  assert.equal(morningSummary.rememberedHappenings[0].periodSummary, 'Morning');

  // Afternoon Day 1: Coral's Midday Market Hour active on Market Lane, Waffle Rush gone
  const afternoonSummary = buildLivingTownSummary({
    explorationProgress: save,
    worldTime: buildWorldTimeSnapshot(14 * 60, 1),
    activeAreaId: 'downtown_market_lane',
    activeAvatarId: 'green',
    characterLocations: charLocations,
    discoveredAreaIds: discovered,
  });

  const market = afternoonSummary.activeHappenings.find(
    (h) => h.id === 'evt_market_tasting'
  );
  assert.ok(market, 'Expected afternoon Market Hour in Market Lane');
  assert.equal(market.isInCurrentArea, true);
  assert.equal(market.canRouteTo, false);
  assert.equal(
    afternoonSummary.activeHappenings.some((h) => h.id === 'evt_waffle_rush'),
    false
  );
});

test('Update 2D.5 Phase 5: Living Town integrates Phase 4 persistent memories and resident filters', () => {
  const save = createDefaultExplorationSave();
  const discovered: AreaId[] = [
    'greens_living_room',
    'greens_front_yard',
    'neighbourhood_street',
  ];
  save.visitedExplorationAreaIds = [...discovered];
  save.errandProgress = {
    errand_olive_receipts: { stage: 2, completed: true },
  };
  save.giftedNpcSnacks = {
    silver: ['snack_warm_waffle'],
  };
  save.seenDynamicEventIds = ['evt_waffle_rush'];
  save.npcMemories = {
    olive: {
      talkCount: 2,
      lastTalkDay: 2,
      lastAvatarId: 'green',
      metAreaIds: ['greens_front_yard'],
      mentionedMemoryIds: ['mem_errand_olive_receipts'],
    },
    blue: {
      talkCount: 4,
      lastTalkDay: 2,
      lastAvatarId: 'green',
      metAreaIds: ['greens_living_room'],
      mentionedMemoryIds: ['mem_spar_blue_win_c1'],
      sparCount: 1,
      lastSparOutcome: 'win',
      lastSparDay: 1,
    },
    silver: {
      talkCount: 1,
      lastTalkDay: 2,
      lastAvatarId: 'green',
      metAreaIds: ['neighbourhood_street'],
      mentionedMemoryIds: [],
    },
  };

  const summary = buildLivingTownSummary({
    explorationProgress: save,
    worldTime: buildWorldTimeSnapshot(10 * 60, 2),
    activeAreaId: 'greens_living_room',
    activeAvatarId: 'green',
    characterLocations: {
      green: { areaId: 'greens_living_room', locationLabel: "Green's Living Room" },
      blue: { areaId: 'greens_living_room', locationLabel: "Green's Living Room" },
      black: { areaId: 'greens_house_upstairs', locationLabel: 'Upstairs Hallway' },
      orange: { areaId: 'the_arcade', locationLabel: 'The Arcade' },
      red: { areaId: 'sandy_desert', locationLabel: 'Sandy Desert' },
      white: { areaId: 'sandy_desert', locationLabel: 'Sandy Desert' },
    },
    discoveredAreaIds: discovered,
  });

  const olive = summary.residents.find((r) => r.npcId === 'olive');
  const blue = summary.residents.find((r) => r.npcId === 'blue');
  const silver = summary.residents.find((r) => r.npcId === 'silver');
  assert.ok(olive && blue && silver);

  assert.equal(olive.hasSharedHistory, true);
  assert.equal(olive.talkCount, 2);
  assert.equal(olive.canRouteTo, true);
  assert.ok(olive.memoryLabels.includes('Rent Receipts'));
  assert.ok(olive.familiarityLabel !== null);

  assert.equal(blue.hasSharedHistory, true);
  assert.equal(blue.sparCount, 1);
  assert.equal(blue.lastSparOutcome, 'win');
  assert.ok(blue.memoryLabels.includes('Clean Spar'));

  assert.equal(silver.giftedSnackCount, 1);
  assert.ok(silver.memoryLabels.includes('Warm Waffle'));
  assert.ok(silver.memoryLabels.includes('Waffle Rush'));

  const familiarOnly = filterLivingTownResidents(summary.residents, 'familiar');
  assert.ok(familiarOnly.some((r) => r.npcId === 'olive'));
  assert.ok(familiarOnly.some((r) => r.npcId === 'blue'));
  assert.ok(familiarOnly.some((r) => r.npcId === 'silver'));
  assert.ok(familiarOnly.every((r) => r.hasSharedHistory));
});

test('Update 2D.5 Phase 5: HUD snapshot clones Living Town data safely and leaves stamps/Mastery untouched', () => {
  const state = createExplorationState('greens_living_room');
  state.explorationProgress.seenDynamicEventIds = ['evt_waffle_rush'];
  state.explorationProgress.participatedEventDayKeys = ['evt_waffle_rush@d1'];
  state.explorationProgress.npcMemories = {
    olive: {
      talkCount: 3,
      lastTalkDay: 2,
      lastAvatarId: 'green',
      metAreaIds: ['greens_front_yard'],
      mentionedMemoryIds: ['mem_errand_olive_receipts'],
    },
  };

  const hud = buildExplorationHudSnapshot(state);
  assert.deepEqual(hud.explorationProgress.seenDynamicEventIds, ['evt_waffle_rush']);
  assert.deepEqual(hud.explorationProgress.participatedEventDayKeys, [
    'evt_waffle_rush@d1',
  ]);
  assert.equal(hud.explorationProgress.npcMemories.olive?.talkCount, 3);

  // Mutating the HUD snapshot must never mutate engine runtime state
  hud.explorationProgress.seenDynamicEventIds.push('evt_porch_lanterns');
  if (hud.explorationProgress.npcMemories.olive) {
    hud.explorationProgress.npcMemories.olive.talkCount = 999;
  }
  assert.deepEqual(state.explorationProgress.seenDynamicEventIds, ['evt_waffle_rush']);
  assert.equal(state.explorationProgress.npcMemories?.olive?.talkCount, 3);

  // Core 24 Field Guide stamps and Update 2D.3 Mastery requirements stay completely unaltered
  assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
  const mastery = buildMasterySummary(state.explorationProgress);
  assert.equal(mastery.totalActivities, 6);
  assert.equal(mastery.totalShelfSlots, 15);
  assert.equal(mastery.totalOptionalErrands, 2);
  assert.equal(mastery.totalQuietMoments, 6);
  assert.equal(mastery.isMasteryComplete, false);
});
