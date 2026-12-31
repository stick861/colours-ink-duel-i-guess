import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  awardExplorationReward,
  buildExplorationHudSnapshot,
  createExplorationState,
  damageDestructibleProp,
  getSetPieceDefinition,
  getSetPieceRuntime,
  recordDiscoveredArea,
  recordExplorationWorldChange,
  resetExplorationStoryProgress,
  setStorySandboxUnlockAll,
  triggerSetPieceInteraction,
} from './engine';
import {
  awardExplorationPounds,
  createDefaultExplorationSave,
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  recordCompletedExplorationEncounter,
  sanitizeExplorationSaveData,
  saveExplorationProgress,
} from './explorationSave';
import {
  ALL_EXPLORATION_AREA_IDS,
  ALL_FIELD_GUIDE_STAMPS,
  ALL_MONEY_MILESTONES,
  DISTRICT_STAMP_REQUIREMENTS,
  formatPounds,
} from './fieldGuide';
import { SPECTRUM_LEAK_SAVE_KEY } from './story';
import { RandomEncounterId } from './types';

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

describe('Update 2D.2 Phase 1 — Exploration Persistence, Wallet & Field Guide', () => {
  let storageHarness: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageHarness = installMockLocalStorage();
  });

  afterEach(() => {
    storageHarness.restore();
  });

  it('defines exactly 24 Field Guide stamps, 4 Money Milestones, and 40 Exploration Areas', () => {
    assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
    assert.equal(ALL_MONEY_MILESTONES.length, 4);
    assert.equal(ALL_EXPLORATION_AREA_IDS.length, 40);
    assert.equal(new Set(ALL_FIELD_GUIDE_STAMPS.map((s) => s.id)).size, 24);
    assert.equal(new Set(ALL_EXPLORATION_AREA_IDS).size, 40);
    assert.equal(formatPounds(0), '£0');
    assert.equal(formatPounds(300), '£300');
    assert.equal(formatPounds(-42), '£0');
  });

  it('sanitizes corrupted, negative, duplicate, and unknown fields safely', () => {
    const clean = sanitizeExplorationSaveData({
      pounds: -25,
      lifetimePoundsEarned: 80.9,
      unlockedMoneyMilestones: [
        'milestone_25',
        'milestone_25',
        'made_up_milestone' as never,
      ],
      fieldGuideStamps: [
        'discovery_fireplace_form',
        'discovery_fireplace_form',
        'bogus_stamp' as never,
      ],
      visitedExplorationAreaIds: [
        'school_grounds',
        'school_hallway',
        'classroom_year10',
        'classroom_year13',
        'classroom_detention',
        'not_a_real_area' as never,
      ],
      discoveredSecretIds: ['sec_1', 'sec_1', '  '],
      activityBestTimesMs: {
        rooftop_sprint: 14250.4,
        invalid_neg: -50,
        invalid_zero: 0,
      },
      persistedRelayStates: {
        'forest_creek_crossing:creek_timber_winch': true,
      },
      persistedBrokenSetPieces: {
        'forest_creek_crossing:creek_dry_root_barricade': true,
      },
      worldFlags: {
        wotsits_flyers_posted: true,
      },
    });

    assert.equal(clean.version, 1);
    assert.equal(clean.pounds, 0);
    assert.equal(clean.lifetimePoundsEarned, 80);
    // Derived milestones for £80 lifetime include £25 and £75
    assert.deepEqual(clean.unlockedMoneyMilestones, ['milestone_25', 'milestone_75']);
    // Derived district stamp for all 5 School areas is auto-awarded
    assert.ok(clean.fieldGuideStamps.includes('discovery_fireplace_form'));
    assert.ok(clean.fieldGuideStamps.includes('district_school'));
    assert.equal(
      clean.fieldGuideStamps.filter((s) => s === 'discovery_fireplace_form').length,
      1
    );
    assert.ok(clean.visitedExplorationAreaIds.includes('greens_living_room'));
    assert.ok(!clean.visitedExplorationAreaIds.includes('not_a_real_area' as never));
    assert.deepEqual(clean.discoveredSecretIds, ['sec_1']);
    assert.deepEqual(clean.activityBestTimesMs, { rooftop_sprint: 14250 });
  });

  it('tracks wallet awards and unlocks all four Money Milestones (£25, £75, £150, £300)', () => {
    let save = createDefaultExplorationSave();

    const r1 = awardExplorationPounds(save, 25);
    save = r1.save;
    assert.equal(save.pounds, 25);
    assert.deepEqual(r1.newlyEarnedMilestones, ['milestone_25']);

    const r2 = awardExplorationPounds(save, 50);
    save = r2.save;
    assert.equal(save.pounds, 75);
    assert.deepEqual(r2.newlyEarnedMilestones, ['milestone_75']);

    const r3 = awardExplorationPounds(save, 75);
    save = r3.save;
    assert.equal(save.pounds, 150);
    assert.deepEqual(r3.newlyEarnedMilestones, ['milestone_150']);

    const r4 = awardExplorationPounds(save, 150);
    save = r4.save;
    assert.equal(save.pounds, 300);
    assert.deepEqual(r4.newlyEarnedMilestones, ['milestone_300']);
    assert.deepEqual(save.unlockedMoneyMilestones, [
      'milestone_25',
      'milestone_75',
      'milestone_150',
      'milestone_300',
    ]);
  });

  it('persists relays and broken barricades across fresh createExplorationState reloads without polluting StorySaveData', () => {
    const state = createExplorationState('forest_creek_crossing', 1280, 720, 'green');

    // 1. Activate persistent relay (creek_timber_winch)
    const winchDef = getSetPieceDefinition(state.area, 'creek_timber_winch');
    assert.ok(winchDef, 'creek_timber_winch should exist in forest_creek_crossing');
    state.player.x = winchDef.x;
    state.player.y = winchDef.y;
    const triggered = triggerSetPieceInteraction(state);
    assert.equal(triggered, true);

    // 2. Break persistent barricade (creek_dry_root_barricade)
    const barricadeDef = getSetPieceDefinition(
      state.area,
      'creek_dry_root_barricade'
    );
    const barricadeRt = getSetPieceRuntime(state, 'creek_dry_root_barricade');
    assert.ok(barricadeDef && barricadeRt);
    damageDestructibleProp(state, barricadeDef, barricadeRt, 99, 1);
    assert.equal(barricadeRt.broken, true);

    // Verify stored under colours_exploration_progress_v1, NOT StorySaveData
    const rawExploration = storageHarness.store.get(EXPLORATION_PROGRESS_SAVE_KEY);
    assert.ok(rawExploration, 'Exploration progress key should be persisted');
    const parsedExploration = JSON.parse(rawExploration);
    assert.equal(
      parsedExploration.persistedRelayStates[
        'forest_creek_crossing:creek_timber_winch'
      ],
      true
    );
    assert.equal(
      parsedExploration.persistedBrokenSetPieces[
        'forest_creek_crossing:creek_dry_root_barricade'
      ],
      true
    );

    const rawStory = storageHarness.store.get(SPECTRUM_LEAK_SAVE_KEY);
    if (rawStory) {
      const parsedStory = JSON.parse(rawStory);
      assert.equal(parsedStory.version, 2);
      assert.equal('persistedRelayStates' in parsedStory, false);
      assert.equal('persistedBrokenSetPieces' in parsedStory, false);
    }

    // Reload fresh ExplorationState in forest_creek_crossing -> both shortcuts start open!
    const reloaded = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
    assert.equal(
      getSetPieceRuntime(reloaded, 'creek_timber_winch')?.relayStatus,
      'active'
    );
    assert.equal(
      getSetPieceRuntime(reloaded, 'creek_dry_root_barricade')?.broken,
      true
    );
  });

  it('auto-awards District Discovery Stamps and Street Story stamps cleanly', () => {
    const state = createExplorationState('school_grounds', 1280, 720, 'blue');

    for (const areaId of DISTRICT_STAMP_REQUIREMENTS.district_school) {
      recordDiscoveredArea(state, areaId, true);
    }

    assert.ok(
      state.explorationProgress.fieldGuideStamps.includes('district_school'),
      'Visiting all 5 School District areas should award Hall Pass stamp'
    );

    // Encounter stamps via explorationSave pure updater
    let save = loadExplorationProgress();
    const encIds: RandomEncounterId[] = [
      'waffle_stand_rush',
      'route16_bus_delay',
      'hallway_contraband_sweep',
      'brick_yard_challenge',
      'rainbow_mart_wotsits_spill',
    ];
    for (const id of encIds) {
      save = recordCompletedExplorationEncounter(save, id).save;
    }
    assert.ok(save.fieldGuideStamps.includes('encounter_first'));
    assert.ok(save.fieldGuideStamps.includes('encounter_five'));
    assert.ok(!save.fieldGuideStamps.includes('encounter_ten'));
  });

  it('preserves ALL Field Guide stamps, wallet £, milestones, discoveries, shortcuts, and world flags on Reset Story Progress', () => {
    const state = createExplorationState('forest_creek_crossing', 1280, 720, 'green');

    // Earn money + milestone + discovery + activity + world flag + shortcuts
    awardExplorationReward(state, {
      pounds: 85,
      secretId: 'fireplace_form',
      stampId: 'discovery_fireplace_form',
    });
    awardExplorationReward(state, {
      activityId: 'rooftop_sprint',
      bestTimeMs: 18400,
      stampId: 'activity_rooftop_sprint',
    });
    recordExplorationWorldChange(state, 'olive_receipts_sorted', true);

    const winchDef = getSetPieceDefinition(state.area, 'creek_timber_winch')!;
    state.player.x = winchDef.x;
    state.player.y = winchDef.y;
    triggerSetPieceInteraction(state);

    const barricadeDef = getSetPieceDefinition(
      state.area,
      'creek_dry_root_barricade'
    )!;
    const barricadeRt = getSetPieceRuntime(state, 'creek_dry_root_barricade')!;
    damageDestructibleProp(state, barricadeDef, barricadeRt, 99, 1);

    // Reset Story Progress!
    resetExplorationStoryProgress(state);

    // Campaign reset to Mission 1
    assert.equal(state.story.activeMissionId, 'm1_rent_day_static_shock');
    assert.deepEqual(state.story.completedMissionIds, []);

    // Exploration progress 100% preserved in live state AND persisted storage
    assert.equal(state.explorationProgress.pounds, 85);
    assert.deepEqual(state.explorationProgress.unlockedMoneyMilestones, [
      'milestone_25',
      'milestone_75',
    ]);
    assert.ok(
      state.explorationProgress.fieldGuideStamps.includes(
        'discovery_fireplace_form'
      )
    );
    assert.ok(
      state.explorationProgress.fieldGuideStamps.includes(
        'activity_rooftop_sprint'
      )
    );
    assert.ok(
      state.explorationProgress.discoveredSecretIds.includes('fireplace_form')
    );
    assert.ok(
      state.explorationProgress.completedActivityIds.includes('rooftop_sprint')
    );
    assert.equal(
      state.explorationProgress.worldFlags.olive_receipts_sorted,
      true
    );
    assert.equal(
      state.persistedRelayStates['forest_creek_crossing:creek_timber_winch'],
      true
    );
    assert.equal(
      state.persistedBrokenSetPieces[
        'forest_creek_crossing:creek_dry_root_barricade'
      ],
      true
    );
    assert.equal(
      getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus,
      'active'
    );
    assert.equal(
      getSetPieceRuntime(state, 'creek_dry_root_barricade')?.broken,
      true
    );

    // HUD snapshot reflects preserved balance & stamps
    const hud = buildExplorationHudSnapshot(state);
    assert.equal(hud.explorationProgress.pounds, 85);
    assert.equal(hud.explorationProgress.totalStamps, 24);
    assert.equal(hud.explorationProgress.totalExplorationAreas, 40);
  });

  it('never writes to colours_exploration_progress_v1 while Debug / Sandbox Mode is active', () => {
    const baseline = createDefaultExplorationSave();
    saveExplorationProgress(baseline);

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    setStorySandboxUnlockAll(state, true);

    awardExplorationReward(state, {
      pounds: 120,
      secretId: 'sandbox_secret',
      stampId: 'discovery_garage_sketches',
    });
    recordExplorationWorldChange(state, 'sandbox_flag', true);

    const persisted = loadExplorationProgress();
    assert.equal(persisted.pounds, 0);
    assert.deepEqual(persisted.discoveredSecretIds, []);
    assert.deepEqual(persisted.worldFlags, {});
  });
});
