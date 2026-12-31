import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FighterId } from '../engine/types';
import {
  buildExplorationHudSnapshot,
  closeActiveDialogue,
  createExplorationState,
  openNpcDialogue,
  recordExplorationQuickSparResult,
} from './engine';
import {
  NPC_MEMORY_MAX_MENTIONED_IDS,
  NPC_MEMORY_MAX_MET_AREAS,
  VALID_COLOURITE_NPC_IDS,
  buildMemoryCandidatesForNpc,
  computeNpcFamiliarityTier,
  listEarnedMemoriesForNpc,
  resolveNpcMemoryDialogue,
} from './npcMemories';
import {
  createDefaultExplorationSave,
  recordDynamicEventParticipation,
  recordNpcConversationMemory,
  recordNpcSparMemory,
  sanitizeExplorationSaveData,
} from './explorationSave';
import { AreaId, ColouriteNpcId, ExplorationSaveData } from './types';

const ALL_PLAYABLE_AVATARS: readonly FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

test('Update 2D.5 Phase 4 — Fresh save keeps standard NPC dialogue while tracking familiarity cleanly', () => {
  const freshSave = createDefaultExplorationSave();
  assert.deepEqual(freshSave.npcMemories, {});
  assert.equal(computeNpcFamiliarityTier('olive', freshSave), 'new');
  assert.equal(
    resolveNpcMemoryDialogue({
      npcId: 'olive',
      avatarId: 'green',
      areaId: 'greens_front_yard',
      save: freshSave,
      variantIndex: 0,
    }),
    null
  );

  // Opening dialogue on a fresh save records talkCount=1 and metAreaIds without injecting a memory callback
  const state = createExplorationState('greens_front_yard', 1280, 720, 'green');
  state.explorationProgress = createDefaultExplorationSave();
  state.worldDay = 1;
  // Make sure Olive is present (Olive anchors in greens_front_yard)
  assert.ok(state.npcs.some((n) => n.id === 'olive'));

  // Dismiss Olive's errand offer by marking it active/accepted? Actually test Brown in neighbourhood_street (no errand!)
  const street = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  street.explorationProgress = createDefaultExplorationSave();
  street.worldDay = 2;
  assert.ok(street.npcs.some((n) => n.id === 'brown'));

  assert.equal(openNpcDialogue(street, 'brown'), true);
  assert.equal(street.activeDialogue?.memoryContext, undefined);
  assert.equal(street.explorationProgress.npcMemories?.brown?.talkCount, 1);
  assert.equal(street.explorationProgress.npcMemories?.brown?.lastTalkDay, 2);
  assert.equal(street.explorationProgress.npcMemories?.brown?.lastAvatarId, 'green');
  assert.deepEqual(street.explorationProgress.npcMemories?.brown?.metAreaIds, [
    'neighbourhood_street',
  ]);
  assert.equal(computeNpcFamiliarityTier('brown', street.explorationProgress), 'acquainted');
});

test('Update 2D.5 Phase 4 — Completed errands, gifted snacks, events, medals, keepsakes, and plushies produce tailored memories with anti-repetition', () => {
  const richSave: ExplorationSaveData = {
    ...createDefaultExplorationSave(),
    errandProgress: {
      errand_olive_receipts: { stage: 2, completed: true },
      errand_bronze_flyers: { stage: 2, completed: true },
      errand_silver_coffee: { stage: 2, completed: true },
      errand_turquoise_samples: { stage: 2, completed: true },
      errand_cyan_gear: { stage: 2, completed: true },
    },
    giftedNpcSnacks: {
      brown: ['snack_warm_waffle'],
      coral: ['snack_cinnamon_bun'],
    },
    seenDynamicEventIds: [
      'evt_waffle_rush',
      'evt_porch_lanterns',
      'evt_market_tasting',
      'evt_desert_stargaze',
    ],
    activityMedals: {
      activity_campus_sprint: 'gold',
      activity_sunlit_glade_run: 'gold',
      activity_relay_circuit: 'silver',
    },
    ownedPlushieIds: ['plushie_green', 'plushie_blue'],
    ownedKeepsakeIds: ['keepsake_paper_lantern', 'keepsake_waffle_mug'],
  };

  // Every errand giver remembers their completed errand for all 6 playable avatars
  const errandChecks: Array<{ npcId: ColouriteNpcId; expectedId: string; areaId: AreaId }> = [
    { npcId: 'olive', expectedId: 'mem_errand_olive_receipts', areaId: 'greens_front_yard' },
    { npcId: 'bronze', expectedId: 'mem_errand_bronze_flyers', areaId: 'downtown_civic_boulevard' },
    { npcId: 'silver', expectedId: 'mem_errand_silver_coffee', areaId: 'neighbourhood_street' },
    { npcId: 'turquoise', expectedId: 'mem_errand_turquoise_samples', areaId: 'turquoises_lab' },
    { npcId: 'cyan', expectedId: 'mem_errand_cyan_gear', areaId: 'school_grounds' },
  ];

  for (const check of errandChecks) {
    for (const avatarId of ALL_PLAYABLE_AVATARS) {
      const resolved = resolveNpcMemoryDialogue({
        npcId: check.npcId,
        avatarId,
        areaId: check.areaId,
        save: richSave,
        variantIndex: 0,
      });
      assert.ok(resolved, `Expected memory dialogue for ${check.npcId} as ${avatarId}`);
      assert.equal(resolved.memoryId, check.expectedId);
      assert.ok(resolved.lines.length >= 2);
      assert.equal(resolved.lines[0].speakerId, check.npcId);
      assert.equal(resolved.lines[1].speakerId, avatarId);
    }
  }

  // Snack gift memory, activity medal memory, plushie & keepsake memories all resolve cleanly
  const brownSnack = resolveNpcMemoryDialogue({
    npcId: 'brown',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    save: richSave,
    variantIndex: 0,
  });
  assert.equal(brownSnack?.memoryId, 'mem_snack_brown_snack_warm_waffle');

  const yellowMedal = resolveNpcMemoryDialogue({
    npcId: 'yellow',
    avatarId: 'orange',
    areaId: 'school_grounds',
    save: richSave,
    variantIndex: 0,
  });
  assert.equal(yellowMedal?.memoryId, 'mem_medal_yellow_gold');

  const tealPlushie = resolveNpcMemoryDialogue({
    npcId: 'teal',
    avatarId: 'blue',
    areaId: 'town_hall',
    save: richSave,
    variantIndex: 0,
  });
  assert.equal(tealPlushie?.memoryId, 'mem_plushies_teal_some');

  // Anti-repetition: once Silver mentions coffee delivery, next chat moves cleanly to Waffle Rush, then Stand Keepsake, then null!
  const s1 = resolveNpcMemoryDialogue({
    npcId: 'silver',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    save: richSave,
    variantIndex: 0,
  });
  assert.equal(s1?.memoryId, 'mem_errand_silver_coffee');

  const after1 = recordNpcConversationMemory(richSave, {
    npcId: 'silver',
    areaId: 'neighbourhood_street',
    avatarId: 'green',
    worldDay: 1,
    mentionedMemoryId: s1?.memoryId,
  }).save;

  const s2 = resolveNpcMemoryDialogue({
    npcId: 'silver',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    save: after1,
    variantIndex: 1,
  });
  assert.equal(s2?.memoryId, 'mem_evt_evt_waffle_rush');

  const after2 = recordNpcConversationMemory(after1, {
    npcId: 'silver',
    areaId: 'neighbourhood_street',
    avatarId: 'green',
    worldDay: 1,
    mentionedMemoryId: s2?.memoryId,
  }).save;

  const s3 = resolveNpcMemoryDialogue({
    npcId: 'silver',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    save: after2,
    variantIndex: 2,
  });
  assert.equal(s3?.memoryId, 'mem_keepsake_silver');

  const after3 = recordNpcConversationMemory(after2, {
    npcId: 'silver',
    areaId: 'neighbourhood_street',
    avatarId: 'green',
    worldDay: 1,
    mentionedMemoryId: s3?.memoryId,
  }).save;

  // All milestones mentioned; variantIndex=3 (odd) returns null -> standard canon dialogue plays without nagging!
  const s4 = resolveNpcMemoryDialogue({
    npcId: 'silver',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    save: after3,
    variantIndex: 3,
  });
  assert.equal(s4, null);

  const earnedList = listEarnedMemoriesForNpc('silver', after3, 'neighbourhood_street');
  assert.ok(earnedList.length >= 3);
  assert.equal(
    earnedList.filter((m) => m.mentioned).length,
    3,
    'All 3 spoken Silver memories should be flagged mentioned'
  );
});

test('Update 2D.5 Phase 4 — Free Roam sparring memories, multi-location sightings, and engine priority', () => {
  // 1. Sparring memory works for all 6 playable Colourites (win and loss variants)
  for (const opponentId of ALL_PLAYABLE_AVATARS) {
    const speakerAvatar: FighterId = opponentId === 'green' ? 'blue' : 'green';
    const wonSave = recordNpcSparMemory(createDefaultExplorationSave(), {
      opponentId,
      outcome: 'win',
      worldDay: 2,
    }).save;
    const winRes = resolveNpcMemoryDialogue({
      npcId: opponentId,
      avatarId: speakerAvatar,
      areaId: 'greens_living_room',
      save: wonSave,
      variantIndex: 0,
    });
    assert.ok(winRes, `Expected win spar memory for ${opponentId}`);
    assert.match(winRes.memoryId, /^mem_spar_.*_win_c1$/);

    const lossSave = recordNpcSparMemory(createDefaultExplorationSave(), {
      opponentId,
      outcome: 'loss',
      worldDay: 3,
    }).save;
    const lossRes = resolveNpcMemoryDialogue({
      npcId: opponentId,
      avatarId: speakerAvatar,
      areaId: 'greens_living_room',
      save: lossSave,
      variantIndex: 0,
    });
    assert.ok(lossRes, `Expected loss spar memory for ${opponentId}`);
    assert.match(lossRes.memoryId, /^mem_spar_.*_loss_c1$/);
    assert.notEqual(winRes.lines[0].text, lossRes.lines[0].text);
  }

  // 2. Engine integration: recordExplorationQuickSparResult + openNpcDialogue
  const living = createExplorationState('greens_living_room', 1280, 720, 'green');
  living.explorationProgress = createDefaultExplorationSave();
  living.worldDay = 2;
  assert.ok(living.npcs.some((n) => n.id === 'blue'));

  assert.equal(recordExplorationQuickSparResult(living, 'blue', 'win'), true);
  assert.equal(living.explorationProgress.npcMemories?.blue?.sparCount, 1);
  assert.equal(living.explorationProgress.npcMemories?.blue?.lastSparOutcome, 'win');

  assert.equal(openNpcDialogue(living, 'blue'), true);
  assert.equal(living.activeDialogue?.memoryContext?.memoryId, 'mem_spar_blue_win_c1');
  assert.equal(living.activeDialogue?.memoryContext?.label, 'Clean Spar');
  assert.equal(
    buildExplorationHudSnapshot(living).activeDialogue?.memoryContext?.label,
    'Clean Spar'
  );

  // Immediately chatting again falls back to standard canon dialogue (no spam!)
  closeActiveDialogue(living);
  assert.equal(openNpcDialogue(living, 'blue'), true);
  assert.equal(living.activeDialogue?.memoryContext, undefined);

  // 3. Multi-location sighting callback when bumping into an NPC in a second area
  let roamSave = createDefaultExplorationSave();
  roamSave = recordNpcConversationMemory(roamSave, {
    npcId: 'brown',
    areaId: 'neighbourhood_street',
    avatarId: 'green',
    worldDay: 1,
  }).save;
  roamSave = recordNpcConversationMemory(roamSave, {
    npcId: 'brown',
    areaId: 'neighbourhood_street',
    avatarId: 'green',
    worldDay: 2,
  }).save;
  const roamMem = resolveNpcMemoryDialogue({
    npcId: 'brown',
    avatarId: 'green',
    areaId: 'town_centre',
    save: roamSave,
    variantIndex: 2,
  });
  assert.ok(roamMem);
  assert.equal(roamMem.memoryId, 'mem_roam_brown_town_centre');
  assert.equal(roamMem.label, 'Seen at Oak Lane');

  // 4. Errand offer takes strict priority over Phase 4 memories so errands are never blocked!
  const frontYard = createExplorationState('greens_front_yard', 1280, 720, 'green');
  frontYard.explorationProgress = recordDynamicEventParticipation(
    createDefaultExplorationSave(),
    'evt_glade_fireflies',
    1
  ).save;
  assert.ok(frontYard.npcs.some((n) => n.id === 'olive'));
  assert.equal(openNpcDialogue(frontYard, 'olive'), true);
  assert.equal(
    frontYard.activeDialogue?.errandAction?.errandId,
    'errand_olive_receipts',
    'Olive must still offer her errand first even if she has an earned dynamic-event memory'
  );
  assert.equal(frontYard.activeDialogue?.memoryContext, undefined);
});

test('Update 2D.5 Phase 4 — Save sanitization, bounds enforcement, and legacy backward compatibility', () => {
  // Legacy save without npcMemories loads cleanly
  const legacyRaw = {
    version: 1 as const,
    pounds: 45,
    visitedExplorationAreaIds: ['greens_living_room'] as AreaId[],
  };
  const sanitizedLegacy = sanitizeExplorationSaveData(legacyRaw);
  assert.deepEqual(sanitizedLegacy.npcMemories, {});
  assert.equal(sanitizedLegacy.pounds, 45);

  // Bloated/invalid npcMemories are strictly bounded and cleaned
  const bloatedAreas: AreaId[] = [
    'greens_living_room',
    'greens_front_yard',
    'greens_back_garden',
    'neighbourhood_street',
    'school_grounds',
    'town_centre',
    'rainbow_mart',
    'the_arcade',
    'town_hall',
    'sandy_desert',
  ];
  const bloatedMentions = Array.from({ length: 18 }, (_, i) => `mem_item_${i + 1}`);
  const dirty = sanitizeExplorationSaveData({
    version: 1,
    npcMemories: {
      silver: {
        talkCount: 15000,
        lastTalkDay: 0,
        lastAvatarId: 'not_a_fighter',
        metAreaIds: [...bloatedAreas, 'invalid_area'],
        mentionedMemoryIds: [...bloatedMentions, 'BAD SPACE!', 'x'],
        sparCount: -4,
        lastSparOutcome: 'draw',
      },
      not_a_real_npc: {
        talkCount: 5,
        lastTalkDay: 2,
        metAreaIds: ['town_centre'],
        mentionedMemoryIds: [],
      },
      blue: {
        talkCount: 4,
        lastTalkDay: 3,
        lastAvatarId: 'orange',
        metAreaIds: ['greens_living_room', 'town_centre'],
        mentionedMemoryIds: ['mem_spar_blue_win_c1'],
        sparCount: 2,
        lastSparOutcome: 'win',
        lastSparDay: 3,
      },
    },
  } as unknown as Partial<ExplorationSaveData>);

  assert.equal(dirty.npcMemories?.['not_a_real_npc' as ColouriteNpcId], undefined);
  assert.equal(dirty.npcMemories?.silver?.talkCount, 9999);
  assert.equal(dirty.npcMemories?.silver?.lastTalkDay, 1);
  assert.equal(dirty.npcMemories?.silver?.lastAvatarId, undefined);
  assert.equal(dirty.npcMemories?.silver?.metAreaIds.length, NPC_MEMORY_MAX_MET_AREAS);
  assert.equal(
    dirty.npcMemories?.silver?.metAreaIds[NPC_MEMORY_MAX_MET_AREAS - 1],
    'sandy_desert'
  );
  assert.equal(
    dirty.npcMemories?.silver?.mentionedMemoryIds.length,
    NPC_MEMORY_MAX_MENTIONED_IDS
  );
  assert.equal(
    dirty.npcMemories?.silver?.mentionedMemoryIds[NPC_MEMORY_MAX_MENTIONED_IDS - 1],
    'mem_item_18'
  );
  assert.equal(dirty.npcMemories?.silver?.sparCount, undefined);
  assert.equal(dirty.npcMemories?.silver?.lastSparOutcome, undefined);

  assert.equal(dirty.npcMemories?.blue?.talkCount, 4);
  assert.equal(dirty.npcMemories?.blue?.lastAvatarId, 'orange');
  assert.equal(dirty.npcMemories?.blue?.sparCount, 2);
  assert.equal(dirty.npcMemories?.blue?.lastSparOutcome, 'win');

  // Every cast member ID is recognized cleanly
  assert.equal(VALID_COLOURITE_NPC_IDS.size, 23);
  for (const id of VALID_COLOURITE_NPC_IDS) {
    const candidates = buildMemoryCandidatesForNpc(id, createDefaultExplorationSave(), 'town_centre');
    assert.deepEqual(candidates, []);
  }
});
