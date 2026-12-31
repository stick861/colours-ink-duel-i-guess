import assert from 'node:assert/strict';
import test from 'node:test';
import { FighterId } from '../engine/types';
import { EXPLORATION_AREAS } from './areas';
import { COLOURITE_CAST, PLAYABLE_EXPLORATION_FIGHTERS } from './colourites';
import {
  buildEncounterHudModal,
  checkEncounterPhysicalPresence,
  ENCOUNTER_ELIGIBLE_AREAS,
  getRandomEncounterById,
  getVisibleEncounterChoices,
  RANDOM_ENCOUNTERS,
} from './encounters';
import {
  buildExplorationHudSnapshot,
  createExplorationState,
  getFloorYAt,
  selectEncounterChoice,
  spawnSpecificEncounter,
  triggerActiveInteraction,
} from './engine';
import { EXPLORATION_PROGRESS_SAVE_KEY } from './explorationSave';
import { buildDialogueTypewriterKey } from './story';
import {
  AreaId,
  ColouriteNpcId,
  EncounterChoice,
  RandomEncounterId,
} from './types';

function installMockWindowStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: mockStorage,
  };

  return {
    storage: mockStorage,
    restore() {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    },
  };
}

function makeState(areaId: AreaId, avatarId: FighterId) {
  return createExplorationState(areaId, 1280, 720, avatarId);
}

function collectTerminalChoices(
  encounterId: RandomEncounterId
): EncounterChoice[] {
  const def = getRandomEncounterById(encounterId);
  const all: EncounterChoice[] = [];
  for (const c of def.choices) {
    if (!c.nextStageId) {
      all.push(c);
    }
  }
  if (def.stages) {
    for (const stage of Object.values(def.stages)) {
      for (const c of stage.choices) {
        if (!c.nextStageId) {
          all.push(c);
        }
      }
    }
  }
  return all;
}

const PHASE3_NEW_IDS: RandomEncounterId[] = [
  'shopping_centre_vip_queue',
  'civic_broadcast_interruption',
  'market_lane_lantern_mixup',
  'forest_trailhead_survey',
  'forest_creek_stray_parcel',
  'forest_glade_sparring_scout',
  'police_doughnut_break',
  'hospital_lost_and_found',
  'forest_signpost_scramble',
  'forest_echoing_clearing',
  'forest_windswept_survey_note',
];

const PHASE3_RESTORED_IDS = [
  'police_doughnut_break',
  'hospital_lost_and_found',
  'forest_signpost_scramble',
  'forest_echoing_clearing',
  'forest_windswept_survey_note',
] as const satisfies readonly RandomEncounterId[];

const ALL_PLAYABLE_IDS: FighterId[] = PLAYABLE_EXPLORATION_FIGHTERS.map(
  (f) => f.id
);

test('Phase 3 registry: 20 total encounters (9 legacy + 11 Downtown/Forest), zero Villains, exact ground & >=140px clearance', () => {
  const all = Object.values(RANDOM_ENCOUNTERS);
  assert.equal(all.length, 20, 'Expected exactly 20 total random encounters');
  assert.equal(
    ENCOUNTER_ELIGIBLE_AREAS.size,
    16,
    'Expected 16 encounter-eligible areas across town, school, desert, downtown, and forest'
  );

  for (const id of PHASE3_NEW_IDS) {
    assert.ok(RANDOM_ENCOUNTERS[id], `Missing Phase 3 encounter ${id}`);
  }

  const forbiddenVillainPattern = /\b(olo|mystic|emerald|peach|beige)\b/i;

  for (const enc of all) {
    const area = EXPLORATION_AREAS[enc.areaId];
    assert.ok(area, `Area ${enc.areaId} must exist for encounter ${enc.id}`);
    assert.ok(
      ENCOUNTER_ELIGIBLE_AREAS.has(enc.areaId),
      `Area ${enc.areaId} must be marked eligible`
    );

    // Ground alignment
    const expectedFloorY = getFloorYAt(area, enc.x);
    assert.equal(
      enc.y,
      expectedFloorY,
      `Encounter ${enc.id} at x=${enc.x} has y=${enc.y}, expected floor y=${expectedFloorY}`
    );

    // >= 140px clearance from interactables, exits, and static NPC patrol zones
    for (const inter of area.interactables) {
      const dist = Math.abs(enc.x - inter.x);
      assert.ok(
        dist >= 140,
        `Encounter ${enc.id} (${enc.x}) is too close to interactable ${inter.id} (${inter.x}): ${dist}px`
      );
    }
    for (const exit of area.exits) {
      const exitCenter = exit.x + exit.width * 0.5;
      const dist = Math.abs(enc.x - exitCenter);
      assert.ok(
        dist >= 140,
        `Encounter ${enc.id} (${enc.x}) is too close to exit ${exit.id} (${exitCenter}): ${dist}px`
      );
    }
    for (const npc of Object.values(COLOURITE_CAST)) {
      if (npc.areaId !== enc.areaId) continue;
      const clearance = Math.abs(enc.x - npc.anchorX) - npc.paceRadius;
      assert.ok(
        clearance >= 140,
        `Encounter ${enc.id} (${enc.x}) is too close to NPC ${npc.id} patrol (${npc.anchorX}±${npc.paceRadius}): ${clearance}px`
      );
    }

    // Zero Villains in Phase 3 encounters
    if (PHASE3_NEW_IDS.includes(enc.id)) {
      const serialized = JSON.stringify(enc);
      assert.equal(
        forbiddenVillainPattern.test(serialized),
        false,
        `Encounter ${enc.id} must never reference any Villain character`
      );
    }

    // Every terminal choice awards £5–£15
    const terminals = collectTerminalChoices(enc.id);
    assert.ok(
      terminals.length >= 2,
      `Encounter ${enc.id} must have at least 2 terminal choices`
    );
    for (const c of terminals) {
      const pounds = c.rewardPounds ?? 0;
      assert.ok(
        pounds >= 5 && pounds <= 15,
        `Encounter ${enc.id} choice ${c.id} reward £${pounds} must be in £5–£15 range`
      );
    }
  }

  // Forest static NPC scope lock: zero static NPCs anchored in forest_* areas
  const forestStaticNpcs = Object.values(COLOURITE_CAST).filter(
    (npc) => typeof npc.areaId === 'string' && npc.areaId.startsWith('forest_')
  );
  assert.equal(
    forestStaticNpcs.length,
    0,
    'Forest areas must not contain static COLOURITE_CAST NPCs; use visiting_actor encounters'
  );
});

test('Phase 3 multi-stage flow: Stage 1 advances to Stage 2, resets typewriter key, then resolves with £ reward', () => {
  const harness = installMockWindowStorage();

  try {
    const state = makeState('downtown_shopping_centre', 'green');
    assert.equal(
      spawnSpecificEncounter(state, 'shopping_centre_vip_queue'),
      true
    );

    const enc = state.activeEncounter!;
    assert.equal(enc.stageIndex, 0);
    assert.equal(enc.currentStageId, null);
    assert.equal(enc.resolvedActorNpcId, 'charcoal');

    // Walk right up to encounter & press interact
    state.player.x = enc.x;
    state.nearbyEncounterId = enc.id;
    assert.equal(triggerActiveInteraction(state), true);
    assert.equal(state.activeEncounter?.engaged, true);

    const stage1Modal = buildEncounterHudModal(state.activeEncounter!, 'green');
    assert.equal(stage1Modal.stageNumber, 1);
    assert.equal(stage1Modal.totalStages, 2);
    assert.equal(stage1Modal.resolvedOutcome, null);
    assert.equal(
      stage1Modal.choices.length,
      2,
      'Green should see 2 baseline Stage 1 choices'
    );

    const keyStage1 = buildDialogueTypewriterKey({
      encounterId: stage1Modal.id,
      encounterStageIndex: stage1Modal.stageNumber - 1,
      encounterOutcomeChoiceId: null,
    });
    assert.equal(keyStage1, 'enc:shopping_centre_vip_queue:intro');

    // Select Stage 1 choice -> advances to Stage 2 without resolving yet
    const advanceRes = selectEncounterChoice(state, 'challenge_vip');
    assert.equal(advanceRes.kind, 'advanced');
    assert.equal(state.activeEncounter?.resolved, false);
    assert.equal(state.activeEncounter?.engaged, true);
    assert.equal(state.activeEncounter?.currentStageId, 'charcoal_dad_text');
    assert.equal(state.activeEncounter?.stageIndex, 1);
    assert.equal(
      state.explorationProgress.pounds,
      0,
      'Advancing to Stage 2 must not award money yet'
    );

    const stage2Modal = buildEncounterHudModal(state.activeEncounter!, 'green');
    assert.equal(stage2Modal.stageNumber, 2);
    assert.equal(stage2Modal.totalStages, 2);
    assert.notEqual(stage2Modal.introText, stage1Modal.introText);
    assert.deepEqual(
      stage2Modal.choices.map((c) => c.id),
      ['call_it_allowance', 'accept_hush_voucher']
    );

    const keyStage2 = buildDialogueTypewriterKey({
      encounterId: stage2Modal.id,
      encounterStageIndex: stage2Modal.stageNumber - 1,
      encounterOutcomeChoiceId: null,
    });
    assert.equal(keyStage2, 'enc:shopping_centre_vip_queue:stage:1');
    assert.notEqual(keyStage2, keyStage1);

    // Select terminal Stage 2 choice -> resolves & awards £10 + world flag + first stamp
    const resolveRes = selectEncounterChoice(state, 'call_it_allowance');
    assert.equal(resolveRes.kind, 'resolved');
    assert.equal(state.activeEncounter?.resolved, true);
    assert.equal(state.activeEncounter?.resolvedOutcome?.poundsAwarded, 10);
    assert.equal(state.activeEncounter?.resolvedOutcome?.alreadyRewarded, false);
    assert.equal(state.explorationProgress.pounds, 10);
    assert.ok(
      state.explorationProgress.completedEncounterIds.includes(
        'shopping_centre_vip_queue'
      )
    );
    assert.equal(
      state.explorationProgress.worldFlags['enc_charcoal_vip_settled'],
      true
    );
    assert.ok(
      state.explorationProgress.fieldGuideStamps.includes('encounter_first')
    );

    // Verify persistence across fresh reload
    assert.ok(harness.storage.getItem(EXPLORATION_PROGRESS_SAVE_KEY));
    const reloaded = makeState('downtown_shopping_centre', 'green');
    assert.equal(reloaded.explorationProgress.pounds, 10);
    assert.ok(
      reloaded.explorationProgress.completedEncounterIds.includes(
        'shopping_centre_vip_queue'
      )
    );
    assert.equal(
      reloaded.explorationProgress.worldFlags['enc_charcoal_vip_settled'],
      true
    );

    // Re-completing same encounter gives £0 & alreadyRewarded: true (anti-farming)
    assert.equal(
      spawnSpecificEncounter(reloaded, 'shopping_centre_vip_queue'),
      true
    );
    reloaded.activeEncounter!.engaged = true;
    assert.equal(
      selectEncounterChoice(reloaded, 'challenge_vip').kind,
      'advanced'
    );
    const repeatRes = selectEncounterChoice(reloaded, 'call_it_allowance');
    assert.equal(repeatRes.kind, 'resolved');
    assert.equal(reloaded.activeEncounter?.resolvedOutcome?.poundsAwarded, 0);
    assert.equal(
      reloaded.activeEncounter?.resolvedOutcome?.alreadyRewarded,
      true
    );
    assert.equal(
      reloaded.explorationProgress.pounds,
      10,
      'Repeat completion must never farm extra pounds'
    );
  } finally {
    harness.restore();
  }
});

test('Phase 3 physical NPC presence: resident presence, Red->White desert fallback, and visiting actor continuity guard', () => {
  // 1. Area resident required: Charcoal present vs missing in Shopping Centre
  const mall = makeState('downtown_shopping_centre', 'blue');
  assert.ok(
    mall.npcs.some((n) => n.id === 'charcoal'),
    'Charcoal should be physically present in Shopping Centre'
  );
  assert.equal(
    spawnSpecificEncounter(mall, 'shopping_centre_vip_queue'),
    true
  );

  const mallWithoutCharcoal = makeState('downtown_shopping_centre', 'blue');
  mallWithoutCharcoal.npcs = mallWithoutCharcoal.npcs.filter(
    (n) => n.id !== 'charcoal'
  );
  assert.equal(
    spawnSpecificEncounter(mallWithoutCharcoal, 'shopping_centre_vip_queue'),
    false,
    'Resident encounter must NOT spawn when its required NPC is missing'
  );

  // 2. Desert ambush player-identity fallback (Red -> White)
  const desertAsRed = makeState('sandy_desert', 'red');
  assert.ok(
    desertAsRed.npcs.some((n) => n.id === 'white'),
    'White should be present in sandy_desert when playing as Red'
  );
  assert.equal(spawnSpecificEncounter(desertAsRed, 'desert_duel_ambush'), true);
  assert.equal(
    desertAsRed.activeEncounter?.resolvedActorNpcId,
    'white',
    'desert_duel_ambush must fall back to White when playing as Red'
  );

  const desertEmpty = makeState('sandy_desert', 'red');
  desertEmpty.npcs = [];
  assert.equal(
    spawnSpecificEncounter(desertEmpty, 'desert_duel_ambush'),
    false,
    'desert_duel_ambush must not spawn if neither Red nor White is physically present'
  );

  // 3. Forest visiting_actor encounters (Yellow, Aquamarine, Cyan)
  const trail = makeState('forest_edge_trail', 'green');
  assert.equal(spawnSpecificEncounter(trail, 'forest_trailhead_survey'), true);
  assert.equal(trail.activeEncounter?.resolvedActorNpcId, 'yellow');

  // If Yellow is departed or story-pinned in another area, refuse spawn
  const presenceWhenDeparted = checkEncounterPhysicalPresence(
    getRandomEncounterById('forest_trailhead_survey'),
    {
      activeAvatarId: 'green',
      presentNpcIds: new Set<ColouriteNpcId>(),
      characterContinuity: {
        yellow: {
          id: 'yellow',
          areaId: 'greens_living_room',
          x: 600,
          y: 0,
          facing: 1,
          mode: 'departed',
          mood: 'happy',
          storyPinned: false,
        },
      },
    }
  );
  assert.equal(presenceWhenDeparted.eligible, false);

  const presenceWhenStoryPinnedElsewhere = checkEncounterPhysicalPresence(
    getRandomEncounterById('forest_trailhead_survey'),
    {
      activeAvatarId: 'green',
      presentNpcIds: new Set<ColouriteNpcId>(),
      characterContinuity: {
        yellow: {
          id: 'yellow',
          areaId: 'school_grounds',
          x: 900,
          y: 0,
          facing: 1,
          mode: 'stationary',
          mood: 'happy',
          storyPinned: true,
        },
      },
    }
  );
  assert.equal(presenceWhenStoryPinnedElsewhere.eligible, false);

  // If Aquamarine is already duplicated in presentNpcIds, refuse visiting_actor spawn
  const presenceWhenAlreadyPresent = checkEncounterPhysicalPresence(
    getRandomEncounterById('forest_creek_stray_parcel'),
    {
      activeAvatarId: 'orange',
      presentNpcIds: new Set<ColouriteNpcId>(['aquamarine']),
    }
  );
  assert.equal(presenceWhenAlreadyPresent.eligible, false);

  const creek = makeState('forest_creek_crossing', 'orange');
  assert.equal(spawnSpecificEncounter(creek, 'forest_creek_stray_parcel'), true);
  assert.equal(creek.activeEncounter?.resolvedActorNpcId, 'aquamarine');

  const glade = makeState('forest_sunlit_glade', 'white');
  assert.equal(
    spawnSpecificEncounter(glade, 'forest_glade_sparring_scout'),
    true
  );
  assert.equal(glade.activeEncounter?.resolvedActorNpcId, 'cyan');
});

test('Phase 3 Red Brazen Bluff (Option R1): visible & selectable ONLY for Red; baseline >=2 choices for all other fighters', () => {
  const harness = installMockWindowStorage();

  try {
    const bluffTests: Array<{
      areaId: AreaId;
      encounterId: RandomEncounterId;
      bluffChoiceId: string;
      followUpChoiceId?: string;
    }> = [
      {
        areaId: 'downtown_shopping_centre',
        encounterId: 'shopping_centre_vip_queue',
        bluffChoiceId: 'brazen_mall_fine',
        followUpChoiceId: 'collect_inspector_fee',
      },
      {
        areaId: 'neighbourhood_street',
        encounterId: 'waffle_stand_rush',
        bluffChoiceId: 'brazen_waffle_inspector',
      },
      {
        areaId: 'school_hallway',
        encounterId: 'hallway_contraband_sweep',
        bluffChoiceId: 'brazen_confiscate_gavel',
      },
    ];

    for (const tc of bluffTests) {
      const def = getRandomEncounterById(tc.encounterId);
      for (const fighterId of ALL_PLAYABLE_IDS) {
        const visible = getVisibleEncounterChoices(def, null, fighterId);
        const hasBluff = visible.some((c) => c.id === tc.bluffChoiceId);
        if (fighterId === 'red') {
          assert.equal(
            hasBluff,
            true,
            `Red must see Brazen Bluff choice ${tc.bluffChoiceId} on ${tc.encounterId}`
          );
        } else {
          assert.equal(
            hasBluff,
            false,
            `${fighterId} must NOT see Brazen Bluff choice ${tc.bluffChoiceId}`
          );
          assert.ok(
            visible.length >= 2,
            `${fighterId} must still have >= 2 baseline choices on ${tc.encounterId}`
          );
        }
      }

      // Non-Red direct invocation must be rejected by engine
      const nonRed = makeState(tc.areaId, 'blue');
      assert.equal(spawnSpecificEncounter(nonRed, tc.encounterId), true);
      nonRed.activeEncounter!.engaged = true;
      const rejected = selectEncounterChoice(nonRed, tc.bluffChoiceId);
      assert.equal(
        rejected.kind,
        'none',
        `Engine must reject Brazen Bluff choice ${tc.bluffChoiceId} for Blue`
      );

      // Red can execute the Brazen Bluff branch and earn its £ reward
      const asRed = makeState(tc.areaId, 'red');
      assert.equal(spawnSpecificEncounter(asRed, tc.encounterId), true);
      asRed.activeEncounter!.engaged = true;
      const hud = buildExplorationHudSnapshot(asRed);
      const bluffBtn = hud.activeEncounterModal?.choices.find(
        (c) => c.id === tc.bluffChoiceId
      );
      assert.equal(bluffBtn?.isBrazenBluff, true);

      const step1 = selectEncounterChoice(asRed, tc.bluffChoiceId);
      if (tc.followUpChoiceId) {
        assert.equal(step1.kind, 'advanced');
        const step2 = selectEncounterChoice(asRed, tc.followUpChoiceId);
        assert.equal(step2.kind, 'resolved');
      } else {
        assert.equal(step1.kind, 'resolved');
      }
      assert.ok(
        (asRed.activeEncounter?.resolvedOutcome?.poundsAwarded ?? 0) >= 5,
        `Red Brazen Bluff on ${tc.encounterId} must award £5–£15`
      );
      assert.equal(
        asRed.activeEncounter?.resolvedOutcome?.usedBrazenBluff,
        true
      );
    }
  } finally {
    harness.restore();
  }
});

test('Phase 3 Field Guide encounter stamps unlock cleanly across 1, 5, 10, and 15 completions', () => {
  const harness = installMockWindowStorage();

  try {
    const allEncounters = Object.values(RANDOM_ENCOUNTERS);
    let count = 0;

    for (const def of allEncounters) {
      const state = makeState(def.areaId, 'green');
      assert.equal(
        spawnSpecificEncounter(state, def.id),
        true,
        `Encounter ${def.id} must spawn cleanly in ${def.areaId} for Green`
      );
      state.activeEncounter!.engaged = true;

      // Resolve through Stage 1 (and Stage 2 if multi-stage) using first non-spar baseline choice
      const firstChoices = getVisibleEncounterChoices(def, null, 'green');
      const pick1 =
        firstChoices.find((c) => !c.triggersSpar) ?? firstChoices[0];
      const res1 = selectEncounterChoice(state, pick1.id);
      if (res1.kind === 'advanced') {
        const stageChoices = getVisibleEncounterChoices(
          def,
          state.activeEncounter!.currentStageId,
          'green'
        );
        const pick2 =
          stageChoices.find((c) => !c.triggersSpar) ?? stageChoices[0];
        const res2 = selectEncounterChoice(state, pick2.id);
        assert.equal(res2.kind, 'resolved');
      } else {
        assert.equal(res1.kind, 'resolved');
      }

      count += 1;
      if (count === 1) {
        assert.ok(
          state.explorationProgress.fieldGuideStamps.includes('encounter_first')
        );
      }
      if (count === 5) {
        assert.ok(
          state.explorationProgress.fieldGuideStamps.includes('encounter_five')
        );
      }
      if (count === 10) {
        assert.ok(
          state.explorationProgress.fieldGuideStamps.includes('encounter_ten')
        );
      }
      if (count === 15) {
        assert.ok(
          state.explorationProgress.fieldGuideStamps.includes(
            'encounter_fifteen'
          ),
          'encounter_fifteen must unlock as soon as 15 distinct encounters are completed (before all 20)'
        );
      }
    }

    const finalState = makeState('town_centre', 'green');
    assert.equal(finalState.explorationProgress.completedEncounterIds.length, 20);
    assert.ok(
      finalState.explorationProgress.fieldGuideStamps.includes('encounter_fifteen')
    );
    assert.ok(
      finalState.explorationProgress.pounds >= 100 &&
        finalState.explorationProgress.pounds <= 300,
      `20 unique encounters should total between £100 and £300, got £${finalState.explorationProgress.pounds}`
    );
  } finally {
    harness.restore();
  }
});

test('Phase 3 restored 5 encounters: exact reward bands, 2-stage flow, Silver visiting presence, Brazen Bluff, and anti-farming', () => {
  const harness = installMockWindowStorage();

  try {
    const expectedBands: Record<
      (typeof PHASE3_RESTORED_IDS)[number],
      { areaId: AreaId; min: number; max: number; flag: string }
    > = {
      police_doughnut_break: {
        areaId: 'downtown_police_station',
        min: 8,
        max: 13,
        flag: 'enc_police_doughnut_break',
      },
      hospital_lost_and_found: {
        areaId: 'downtown_hospital_reception',
        min: 7,
        max: 12,
        flag: 'enc_hospital_lost_and_found',
      },
      forest_signpost_scramble: {
        areaId: 'forest_deep_woods',
        min: 7,
        max: 12,
        flag: 'enc_forest_signpost_scrambled',
      },
      forest_echoing_clearing: {
        areaId: 'forest_deep_woods',
        min: 10,
        max: 15,
        flag: 'enc_forest_echoing_clearing',
      },
      forest_windswept_survey_note: {
        areaId: 'forest_pine_ridge',
        min: 8,
        max: 13,
        flag: 'enc_forest_windswept_survey',
      },
    };

    for (const id of PHASE3_RESTORED_IDS) {
      const def = getRandomEncounterById(id);
      const spec = expectedBands[id];
      assert.equal(def.areaId, spec.areaId);
      assert.ok(
        def.stages && Object.keys(def.stages).length >= 2,
        `Restored encounter ${id} must have 2 conversational stages`
      );
      const terminals = collectTerminalChoices(id);
      for (const c of terminals) {
        const p = c.rewardPounds ?? 0;
        assert.ok(
          p >= spec.min && p <= spec.max,
          `${id} choice ${c.id} reward £${p} must be within £${spec.min}–£${spec.max}`
        );
      }

      // First completion as Green -> Stage 1 -> Stage 2 -> Resolved + persistent world flag
      const state = makeState(spec.areaId, 'green');
      assert.equal(spawnSpecificEncounter(state, id), true);
      if (id === 'police_doughnut_break') {
        assert.equal(state.activeEncounter?.resolvedActorNpcId, 'silver');
      }
      state.activeEncounter!.engaged = true;
      const stage1Choices = getVisibleEncounterChoices(def, null, 'green');
      assert.ok(stage1Choices.length >= 2);
      const step1 = selectEncounterChoice(state, stage1Choices[0].id);
      assert.equal(step1.kind, 'advanced', `${id} must advance from Stage 1 to Stage 2`);

      const stage2Choices = getVisibleEncounterChoices(
        def,
        state.activeEncounter!.currentStageId,
        'green'
      );
      assert.ok(stage2Choices.length >= 2);
      const poundsBefore = state.explorationProgress.pounds;
      const step2 = selectEncounterChoice(state, stage2Choices[0].id);
      assert.equal(step2.kind, 'resolved');
      const awarded = state.activeEncounter?.resolvedOutcome?.poundsAwarded ?? 0;
      assert.ok(awarded >= spec.min && awarded <= spec.max);
      assert.equal(state.explorationProgress.pounds, poundsBefore + awarded);
      assert.equal(state.explorationProgress.worldFlags[spec.flag], true);

      // Repeat completion must award £0 (anti-farming)
      const repeatState = makeState(spec.areaId, 'green');
      assert.equal(spawnSpecificEncounter(repeatState, id), true);
      repeatState.activeEncounter!.engaged = true;
      assert.equal(
        selectEncounterChoice(repeatState, stage1Choices[0].id).kind,
        'advanced'
      );
      assert.equal(
        selectEncounterChoice(repeatState, stage2Choices[0].id).kind,
        'resolved'
      );
      assert.equal(
        repeatState.activeEncounter?.resolvedOutcome?.poundsAwarded,
        0
      );
      assert.equal(
        repeatState.activeEncounter?.resolvedOutcome?.alreadyRewarded,
        true
      );
    }

    // Silver visiting presence continuity guard on police_doughnut_break
    const blockedWhenSilverDeparted = checkEncounterPhysicalPresence(
      getRandomEncounterById('police_doughnut_break'),
      {
        activeAvatarId: 'green',
        presentNpcIds: new Set<ColouriteNpcId>(),
        characterContinuity: {
          silver: {
            id: 'silver',
            areaId: 'neighbourhood_street',
            x: 1200,
            y: 0,
            facing: 1,
            mode: 'departed',
            mood: 'happy',
            storyPinned: false,
          },
        },
      }
    );
    assert.equal(blockedWhenSilverDeparted.eligible, false);

    // Red Brazen Bluff on restored police_doughnut_break & forest_echoing_clearing
    const redPolice = makeState('downtown_police_station', 'red');
    assert.equal(spawnSpecificEncounter(redPolice, 'police_doughnut_break'), true);
    redPolice.activeEncounter!.engaged = true;
    assert.equal(
      selectEncounterChoice(redPolice, 'brazen_evidence_doughnuts').kind,
      'advanced'
    );
    assert.equal(
      selectEncounterChoice(redPolice, 'collect_doughnut_tax').kind,
      'resolved'
    );
    assert.equal(redPolice.activeEncounter?.resolvedOutcome?.usedBrazenBluff, true);

    const blueEcho = makeState('forest_deep_woods', 'blue');
    assert.equal(spawnSpecificEncounter(blueEcho, 'forest_echoing_clearing'), true);
    blueEcho.activeEncounter!.engaged = true;
    assert.equal(
      selectEncounterChoice(blueEcho, 'brazen_echo_champ').kind,
      'none',
      'Non-Red fighter must be rejected from Brazen Bluff on forest_echoing_clearing'
    );
  } finally {
    harness.restore();
  }
});

test('Phase 3 remote-interaction framing: every encounter without physicalPresence is explicitly framed as remote/notice/intercom/PA/marker', () => {
  const remoteFramingPattern = /\b(intercom|pa|notice|board|marker)\b/i;
  const unrenderedPhysicalPattern = /\b(commuter|referee|clerk|passenger)\b/i;

  const remoteEncounters = Object.values(RANDOM_ENCOUNTERS).filter(
    (enc) => !enc.physicalPresence
  );
  assert.equal(
    remoteEncounters.length,
    8,
    'Expected 8 remote/notice encounters (4 legacy + 4 restored)'
  );

  for (const enc of remoteEncounters) {
    assert.ok(
      remoteFramingPattern.test(`${enc.speakerName} ${enc.speakerRole}`),
      `Remote encounter ${enc.id} speaker "${enc.speakerName}" (${enc.speakerRole}) must clearly identify as intercom/PA/notice/board/marker`
    );
    assert.equal(
      unrenderedPhysicalPattern.test(enc.speakerName),
      false,
      `Remote encounter ${enc.id} speaker "${enc.speakerName}" must not imply an unrendered physical NPC`
    );
  }
});
