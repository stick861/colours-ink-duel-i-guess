import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FighterId } from '../engine/types';
import { ALL_COLOURITE_IDS, COLOURITE_CAST } from './colourites';
import { ALL_FIELD_GUIDE_STAMPS } from './fieldGuide';
import {
  buildExplorationHudSnapshot,
  createExplorationState,
  openNpcDialogue,
  stepExploration,
  triggerPlayfulNudge,
} from './engine';
import {
  createDefaultExplorationSave,
  recordNpcConversationMemory,
  recordNpcPlayfulNudgeMemory,
  recordNpcSparMemory,
  sanitizeExplorationSaveData,
} from './explorationSave';
import {
  buildMemoryCandidatesForNpc,
  computeNpcFamiliarityTier,
} from './npcMemories';
import {
  NPC_ESCALATION_DECAY_FRAMES,
  NPC_REACTION_HIT_COOLDOWN_FRAMES,
  PHYSICAL_REACTION_PROFILES,
  PLAYER_NUDGE_COOLDOWN_FRAMES,
  SPRINT_BUMP_MIN_SPEED,
  SPRINT_BUMP_MIN_SPRINT_BLEND,
  getEffectiveEscalationCount,
  getPlayerNudgeImpactColor,
  getPlayerNudgePose,
  isNpcOnPhysicalReactionCooldown,
  resolvePhysicalReaction,
} from './physicalReactions';
import { ColouriteNpcId, ExplorationInputState, ExplorationState } from './types';

const ALL_PLAYABLE_AVATARS: readonly FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

function idleInput(
  overrides: Partial<ExplorationInputState> = {}
): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    jump: false,
    jumpPressed: false,
    interactPressed: false,
    sprint: false,
    nudgePressed: false,
    ...overrides,
  };
}

test('Update 2D.6 — All 24 Colourites have distinct, harmless 3-tier reaction profiles with zero damage/HP fields', () => {
  assert.equal(ALL_COLOURITE_IDS.length, 24);

  const distinctTier1Lines = new Set<string>();
  const distinctMoodPoseSignatures = new Set<string>();

  for (const npcId of ALL_COLOURITE_IDS) {
    const profile = PHYSICAL_REACTION_PROFILES[npcId];
    assert.ok(profile, `Missing physical reaction profile for ${npcId}`);
    assert.equal(profile.npcId, npcId);
    assert.ok(COLOURITE_CAST[npcId], `Missing COLOURITE_CAST entry for ${npcId}`);

    for (const tier of [1, 2, 3] as const) {
      const behavior = profile.tiers[tier];
      assert.ok(behavior, `Missing tier ${tier} behavior for ${npcId}`);
      assert.ok(behavior.durationFrames >= 100, `Duration too short for ${npcId} tier ${tier}`);
      assert.ok(behavior.recoilSpeed > 0, `Recoil speed must be positive for ${npcId} tier ${tier}`);
      assert.ok(
        profile.lines[tier].length >= 2,
        `Need at least 2 lines in tier ${tier} for ${npcId}`
      );
      for (const line of profile.lines[tier]) {
        assert.ok(line.trim().length > 0);
      }

      // Strictly harmless slapstick: no damage/health/injury properties
      const rawBehavior = behavior as unknown as Record<string, unknown>;
      assert.equal('damage' in rawBehavior, false);
      assert.equal('hp' in rawBehavior, false);
      assert.equal('healthLoss' in rawBehavior, false);
    }

    distinctTier1Lines.add(profile.lines[1][0]);
    distinctMoodPoseSignatures.add(
      `${profile.tiers[1].mood}:${profile.tiers[1].pose}|${profile.tiers[2].mood}:${profile.tiers[2].pose}|${profile.tiers[3].mood}:${profile.tiers[3].pose}`
    );
  }

  // Every single Colourite has a unique opening line and broad personality variety across poses/moods
  assert.equal(distinctTier1Lines.size, 24);
  assert.ok(
    distinctMoodPoseSignatures.size >= 12,
    `Expected rich pose/mood diversity across 24 Colourites, got ${distinctMoodPoseSignatures.size}`
  );
});

test('Update 2D.6 — All 6 playable Colourites work as initiators AND react when acting as NPCs', () => {
  // Check initiator poses, impact colors, and distinct cross-initiator dialogue
  for (const initiator of ALL_PLAYABLE_AVATARS) {
    assert.ok(getPlayerNudgePose(initiator).length > 0);
    assert.match(getPlayerNudgeImpactColor(initiator), /^#[0-9A-Fa-f]{6}$/);

    // Every other playable Colourite has tailored lines for this initiator
    for (const target of ALL_PLAYABLE_AVATARS) {
      if (target === initiator) continue;
      const res = resolvePhysicalReaction({
        npcId: target,
        initiatorId: initiator,
        kind: 'nudge',
        currentFrame: 100,
      });
      assert.equal(res.tier, 1);
      assert.ok(
        res.lineId.startsWith(`${target}_${initiator}_t1_`),
        `Expected initiator-specific Tier 1 line for ${initiator} -> ${target}, got ${res.lineId}`
      );
      assert.ok(res.bubbleText.length > 0);
    }
  }

  // Verify live playable-as-NPC reaction in greens_living_room (Green nudging Blue)
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blueNpc = state.npcs.find((n) => n.id === 'blue');
  assert.ok(blueNpc, 'Expected Blue NPC in greens_living_room when playing as Green');

  state.player.x = blueNpc.x - 56;
  state.player.y = blueNpc.y;
  state.player.facing = 1;

  const fired = triggerPlayfulNudge(state);
  assert.equal(fired, true);
  assert.ok(blueNpc.physicalReaction, 'Blue should have an active physical reaction');
  assert.equal(blueNpc.physicalReaction.initiatorId, 'green');
  assert.equal(blueNpc.physicalReaction.tier, 1);
  assert.match(blueNpc.physicalReaction.bubbleText, /Green/i);
  assert.ok(state.player.nudgeAction);
  assert.equal(state.player.nudgeAction.connectedNpcId, 'blue');
  assert.ok(state.player.nudgeAction.impactPuffFrames > 0);

  // Verify swapping to Blue allows Blue to nudge Green when Green is an NPC
  const blueState = createExplorationState('greens_living_room', 1280, 720, 'blue');
  const greenNpc = blueState.npcs.find((n) => n.id === 'green');
  assert.ok(greenNpc, 'Expected Green NPC in greens_living_room when playing as Blue');
  blueState.player.x = greenNpc.x - 52;
  blueState.player.y = greenNpc.y;
  blueState.player.facing = 1;

  const firedOnGreen = triggerPlayfulNudge(blueState);
  assert.equal(firedOnGreen, true);
  assert.ok(greenNpc.physicalReaction);
  assert.equal(greenNpc.physicalReaction.initiatorId, 'blue');
  assert.match(greenNpc.physicalReaction.bubbleText, /Blue/i);
});

test('Update 2D.6 — Ordinary walking past NPCs NEVER triggers bumps; KeyF nudge and full-sprint shoulder-bump DO', () => {
  const state = createExplorationState('greens_front_yard', 1280, 720, 'green');
  const olive = state.npcs.find((n) => n.id === 'olive');
  assert.ok(olive, 'Expected Olive in greens_front_yard');

  // 1. Walk right past Olive without sprinting (ordinary traversal)
  state.player.x = olive.x - 90;
  state.player.y = olive.y;
  state.player.facing = 1;
  for (let i = 0; i < 65; i += 1) {
    stepExploration(state, idleInput({ right: true, sprint: false }));
    assert.equal(
      olive.physicalReaction ?? null,
      null,
      `Ordinary walking must never trigger a physical reaction (triggered at frame ${i})`
    );
  }

  // 2. Deliberate full-sprint shoulder-bump triggers reaction cleanly
  const sprintState = createExplorationState('greens_front_yard', 1280, 720, 'green');
  const sprintOlive = sprintState.npcs.find((n) => n.id === 'olive');
  assert.ok(sprintOlive);
  sprintState.player.x = sprintOlive.x - 32;
  sprintState.player.y = sprintOlive.y;
  sprintState.player.facing = 1;
  sprintState.player.grounded = true;
  sprintState.player.sprinting = true;
  sprintState.player.sprintBlend = Math.max(0.95, SPRINT_BUMP_MIN_SPRINT_BLEND);
  sprintState.player.vx = Math.max(6.2, SPRINT_BUMP_MIN_SPEED + 1.0);

  stepExploration(sprintState, idleInput({ right: true, sprint: true }));
  assert.ok(
    sprintOlive.physicalReaction,
    'Sustained full-sprint shoulder-bump should trigger reaction'
  );
  assert.equal(sprintOlive.physicalReaction.kind, 'sprint_bump');
  assert.equal(sprintOlive.physicalReaction.tier, 1);

  // 3. Deliberate KeyF nudgePressed via stepExploration triggers reaction
  const keyFState = createExplorationState('greens_front_yard', 1280, 720, 'green');
  const keyFOlive = keyFState.npcs.find((n) => n.id === 'olive');
  assert.ok(keyFOlive);
  keyFState.player.x = keyFOlive.x - 62;
  keyFState.player.y = keyFOlive.y;
  keyFState.player.facing = 1;

  stepExploration(keyFState, idleInput({ nudgePressed: true }));
  assert.ok(keyFOlive.physicalReaction, 'KeyF nudgePressed should trigger reaction');
  assert.equal(keyFOlive.physicalReaction.kind, 'nudge');
  assert.equal(keyFOlive.physicalReaction.tier, 1);
});

test('Update 2D.6 — 3-tier escalation, cooldown spam prevention, anti-repetition rotation, and calm decay to Tier 0', () => {
  const npcId: ColouriteNpcId = 'blue';
  const r1 = resolvePhysicalReaction({
    npcId,
    initiatorId: 'green',
    kind: 'nudge',
    currentFrame: 100,
  });
  assert.equal(r1.tier, 1);
  assert.equal(r1.escalatedToTier3, false);

  // Immediately after hit, cooldown is active
  assert.equal(
    isNpcOnPhysicalReactionCooldown(
      r1.nextTracker,
      100 + NPC_REACTION_HIT_COOLDOWN_FRAMES - 1
    ),
    true
  );
  assert.equal(
    isNpcOnPhysicalReactionCooldown(
      r1.nextTracker,
      100 + NPC_REACTION_HIT_COOLDOWN_FRAMES
    ),
    false
  );

  // Second nudge escalates to Tier 2
  const r2 = resolvePhysicalReaction({
    npcId,
    initiatorId: 'green',
    kind: 'nudge',
    currentFrame: 100 + NPC_REACTION_HIT_COOLDOWN_FRAMES + 5,
    tracker: r1.nextTracker,
  });
  assert.equal(r2.tier, 2);
  assert.equal(r2.escalatedToTier3, false);
  assert.notEqual(r2.bubbleText, r1.bubbleText);

  // Third nudge escalates to Tier 3 (with step-away behavior for Blue)
  const r3 = resolvePhysicalReaction({
    npcId,
    initiatorId: 'green',
    kind: 'nudge',
    currentFrame: 220,
    tracker: r2.nextTracker,
  });
  assert.equal(r3.tier, 3);
  assert.equal(r3.escalatedToTier3, true);
  assert.ok(r3.stepAwayDistancePx > 0, 'Blue should have a short step-away on Tier 3');

  // Fourth nudge stays capped at Tier 3, rotates away from the exact prior Tier 3 line, and does not re-trigger escalatedToTier3
  const r4 = resolvePhysicalReaction({
    npcId,
    initiatorId: 'green',
    kind: 'nudge',
    currentFrame: 300,
    tracker: r3.nextTracker,
  });
  assert.equal(r4.tier, 3);
  assert.equal(r4.escalatedToTier3, false);
  assert.notEqual(
    r4.lineId,
    r3.lineId,
    'Anti-repetition should pick a different Tier 3 line on consecutive Tier 3 triggers'
  );

  // After NPC_ESCALATION_DECAY_FRAMES, escalation settles cleanly back to 0 (no permanent hostility)
  const decayedFrame = 300 + NPC_ESCALATION_DECAY_FRAMES;
  assert.equal(getEffectiveEscalationCount(r4.nextTracker, decayedFrame), 0);
  const rAfterCalm = resolvePhysicalReaction({
    npcId,
    initiatorId: 'green',
    kind: 'nudge',
    currentFrame: decayedFrame,
    tracker: r4.nextTracker,
  });
  assert.equal(rAfterCalm.tier, 1);

  // Verify live engine blocks spam during cooldown
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blue = state.npcs.find((n) => n.id === 'blue')!;
  state.player.x = blue.x - 54;
  state.player.y = blue.y;
  state.player.facing = 1;

  assert.equal(triggerPlayfulNudge(state), true);
  assert.equal(blue.physicalReaction?.tier, 1);
  // Immediately trying again fails due to player nudge cooldown
  assert.equal(triggerPlayfulNudge(state), false);
  // Advance past player cooldown but BEFORE NPC hit cooldown -> still blocked by NPC cooldown
  for (let i = 0; i < PLAYER_NUDGE_COOLDOWN_FRAMES + 1; i += 1) {
    stepExploration(state, idleInput());
  }
  state.player.x = blue.x - 54;
  assert.equal(triggerPlayfulNudge(state), false);
  assert.equal(blue.physicalReaction?.tier, 1);
});

test('Update 2D.6 — Recoil and Tier 3 step-away respect wall boundaries, solid obstacles, and restore normal routine', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blue = state.npcs.find((n) => n.id === 'blue')!;
  const originalMood = blue.mood;
  const minX = state.area.wallThickness + 44;
  const maxX = state.area.worldWidth - state.area.wallThickness - 44;

  // Push Blue right next to the right wall to verify clamping
  blue.x = maxX - 6;
  state.player.x = blue.x - 48;
  state.player.y = blue.y;
  state.player.facing = 1;

  // Escalate to Tier 3
  for (let hit = 0; hit < 3; hit += 1) {
    state.player.x = Math.max(minX, blue.x - 52);
    state.player.y = blue.y;
    state.player.facing = 1;
    assert.equal(triggerPlayfulNudge(state), true);
    for (let f = 0; f < NPC_REACTION_HIT_COOLDOWN_FRAMES + 4; f += 1) {
      stepExploration(state, idleInput());
      assert.ok(blue.x >= minX && blue.x <= maxX, `Blue x=${blue.x} escaped bounds [${minX}, ${maxX}]`);
      assert.ok(Number.isFinite(blue.y));
    }
  }

  assert.equal(blue.physicalReaction?.tier, 3);
  const startTier3X = blue.x;

  // Step through full Tier 3 reaction duration until completion
  const remaining = (blue.physicalReaction?.durationFrames ?? 180) + 12;
  for (let f = 0; f < remaining; f += 1) {
    stepExploration(state, idleInput());
    assert.ok(blue.x >= minX && blue.x <= maxX);
  }

  // Should have stepped away inside bounds (away from right wall if clamped) and cleanly restored normal mood
  assert.notEqual(
    Math.round(blue.x),
    Math.round(startTier3X),
    'Blue should step away during Tier 3 exasperation'
  );
  assert.equal(blue.physicalReaction, null);
  assert.equal(blue.mood, originalMood);
});

test('Update 2D.6 — Interruptions, suppression during modals/chases/cutscenes, [E] priority, and ambient chat wrap-up', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blue = state.npcs.find((n) => n.id === 'blue')!;
  state.player.x = blue.x - 52;
  state.player.y = blue.y;
  state.player.facing = 1;

  // Suppressed while World Map is open
  state.worldMapOpen = true;
  assert.equal(triggerPlayfulNudge(state), false);
  assert.equal(blue.physicalReaction ?? null, null);
  state.worldMapOpen = false;

  // Suppressed while a shop is open
  state.activeShopId = 'rainbow_mart';
  assert.equal(triggerPlayfulNudge(state), false);
  state.activeShopId = null;

  // Suppressed during a Story Theater scene
  state.story.activeScene = {
    missionId: 'story_m1',
    phase: 'intro',
    beatIndex: 0,
    beatFrame: 0,
    typedChars: 0,
    actors: [],
    props: [],
    stageAnchorX: state.player.x,
    stageFloorY: state.player.y,
    cameraX: state.camera.x,
    cameraZoom: 1,
    cameraShake: 0,
    fadeAlpha: 0,
    effects: [],
  } as unknown as ExplorationState['story']['activeScene'];
  assert.equal(triggerPlayfulNudge(state), false);
  state.story.activeScene = null;

  // Suppressed during an active 2D chase
  state.story.activeChase = {
    missionId: 'story_m1',
    actorId: 'red',
    x: 400,
    y: state.player.y,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    walkCycle: 0,
    catchRadius: 60,
    caught: false,
    elapsedFrames: 0,
    tauntText: null,
    tauntTimer: 0,
  } as unknown as ExplorationState['story']['activeChase'];
  assert.equal(triggerPlayfulNudge(state), false);
  state.story.activeChase = null;

  // Ambient chat wrap-up: if NPC is mid-ambient interaction, nudging cancels the ambient chat cleanly
  state.activeAmbientInteractions.push({
    id: 'amb_test_blue',
    pairKey: 'blue__olive',
    scriptId: 'amb_test_script',
    areaId: 'greens_living_room',
    npcAId: 'blue',
    npcBId: 'olive',
    phase: 'conversing',
    phaseFrame: 12,
    beatIndex: 0,
    beats: [{ speaker: 'blue', text: 'Checking notes.', mood: 'neutral' }],
    meetingX: blue.x,
    targetAX: blue.x - 36,
    targetBX: blue.x + 36,
    actorAPrevMood: 'neutral',
    actorBPrevMood: 'neutral',
  } as unknown as ExplorationState['activeAmbientInteractions'][number]);
  blue.ambientInteractionId = 'amb_test_blue';

  assert.equal(triggerPlayfulNudge(state), true);
  assert.equal(blue.ambientInteractionId ?? null, null);
  assert.equal(state.activeAmbientInteractions.length, 0);
  assert.ok(blue.physicalReaction);

  // Pressing [E] / openNpcDialogue immediately clears active reaction and opens normal dialogue
  const originalMood = blue.physicalReaction.previousMood;
  const opened = openNpcDialogue(state, 'blue');
  assert.equal(opened, true);
  assert.equal(blue.physicalReaction, null);
  assert.equal(blue.mood, originalMood);
  assert.ok(state.activeDialogue);
  assert.equal(state.activeDialogue.npcId, 'blue');
});

test('Update 2D.6 — Lightweight memory integration, backward-compatible save sanitization, and zero Field Guide regressions', () => {
  // 1. Pre-2D.6 legacy save sanitizes cleanly without breaking existing fields
  const legacyRaw = {
    ...createDefaultExplorationSave(),
    npcMemories: {
      blue: {
        talkCount: 4,
        lastTalkDay: 2,
        metAreaIds: ['greens_living_room' as const],
        sparCount: 1,
        lastSparOutcome: 'win' as const,
        mentionedMemoryIds: [] as string[],
      },
    },
  };
  const sanitized = sanitizeExplorationSaveData(legacyRaw);
  assert.equal(sanitized.npcMemories?.blue?.talkCount, 4);
  assert.equal(sanitized.npcMemories?.blue?.playfulNudgeCount, undefined);

  // 2. Minor Tier 1 & Tier 2 nudges NEVER record playfulNudgeCount
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.explorationProgress = createDefaultExplorationSave();
  state.worldDay = 3;
  const blue = state.npcs.find((n) => n.id === 'blue')!;

  // Tier 1
  state.player.x = blue.x - 50;
  state.player.y = blue.y;
  state.player.facing = 1;
  assert.equal(triggerPlayfulNudge(state), true);
  assert.equal(state.explorationProgress.npcMemories?.blue?.playfulNudgeCount, undefined);

  // Advance past cooldown -> Tier 2
  for (let f = 0; f < NPC_REACTION_HIT_COOLDOWN_FRAMES + 4; f += 1) {
    stepExploration(state, idleInput());
  }
  state.player.x = blue.x - 50;
  assert.equal(triggerPlayfulNudge(state), true);
  assert.equal(blue.physicalReaction?.tier, 2);
  assert.equal(state.explorationProgress.npcMemories?.blue?.playfulNudgeCount, undefined);

  // Advance past cooldown -> Tier 3 DOES record lightweight count (capped at 1 per day)
  for (let f = 0; f < NPC_REACTION_HIT_COOLDOWN_FRAMES + 4; f += 1) {
    stepExploration(state, idleInput());
  }
  state.player.x = blue.x - 50;
  assert.equal(triggerPlayfulNudge(state), true);
  assert.equal(blue.physicalReaction?.tier, 3);
  assert.equal(state.explorationProgress.npcMemories?.blue?.playfulNudgeCount, 1);
  assert.equal(state.explorationProgress.npcMemories?.blue?.lastPlayfulNudgeDay, 3);

  // Same-day repeat is capped at 1 per NPC per day
  const sameDayRepeat = recordNpcPlayfulNudgeMemory(state.explorationProgress, {
    npcId: 'blue',
    worldDay: 3,
  });
  assert.equal(sameDayRepeat.changed, false);
  assert.equal(sameDayRepeat.save.npcMemories?.blue?.playfulNudgeCount, 1);

  // Familiarity tier is NEVER lowered, and Elbow Room memory is strictly non-milestone
  let prog = recordNpcConversationMemory(state.explorationProgress, {
    npcId: 'blue',
    areaId: 'greens_living_room',
    avatarId: 'green',
    worldDay: 3,
  }).save;
  prog = recordNpcSparMemory(prog, {
    opponentId: 'blue',
    outcome: 'win',
    worldDay: 3,
  }).save;
  const famBefore = computeNpcFamiliarityTier('blue', prog);
  const nextDayNudge = recordNpcPlayfulNudgeMemory(prog, {
    npcId: 'blue',
    worldDay: 4,
  });
  assert.equal(nextDayNudge.changed, true);
  assert.equal(nextDayNudge.save.npcMemories?.blue?.playfulNudgeCount, 2);
  const famAfter = computeNpcFamiliarityTier('blue', nextDayNudge.save);
  assert.equal(famAfter, famBefore);

  const candidates = buildMemoryCandidatesForNpc(
    'blue',
    nextDayNudge.save,
    'greens_living_room'
  );
  const elbowRoom = candidates.find((c) => c.id === 'mem_playful_nudge_blue');
  assert.ok(elbowRoom, 'Expected optional wry Elbow Room memory candidate');
  assert.equal(elbowRoom.isMilestone, false);

  // HUD snapshot clones playfulNudgeCount cleanly and 24 core Field Guide stamps remain unchanged
  state.explorationProgress = nextDayNudge.save;
  const hud = buildExplorationHudSnapshot(state);
  assert.equal(hud.explorationProgress.npcMemories.blue?.playfulNudgeCount, 2);
  assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
});

test('Update 2D.6 — Strict lineless art compliance in new impact puff and reaction bubble render paths', () => {
  const rendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/exploration/renderer.ts'),
    'utf8'
  );
  const npcRendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/exploration/npcRenderer.ts'),
    'utf8'
  );

  // Extract the Update 2D.6 impact puff block in renderer.ts
  const puffStart = rendererSrc.indexOf('Update 2D.6: Strictly lineless');
  assert.ok(puffStart !== -1, 'Expected Update 2D.6 impact puff comment in renderer.ts');
  const puffSlice = rendererSrc.slice(puffStart, puffStart + 2200);
  assert.equal(
    /ctx\.stroke\b|ctx\.strokeRect\b|ctx\.strokeText\b/.test(puffSlice),
    false,
    'Update 2D.6 impact puff must use strictly lineless flat fills (zero ctx.stroke calls)'
  );

  // Extract the reaction bubble section in npcRenderer.ts
  const bubbleStart = npcRendererSrc.indexOf('renderAmbientNpcSpeechBubbles');
  assert.ok(bubbleStart !== -1);
  const bubbleSlice = npcRendererSrc.slice(bubbleStart);
  assert.equal(
    /ctx\.stroke\b|ctx\.strokeRect\b|ctx\.strokeText\b/.test(bubbleSlice),
    false,
    'Reaction & ambient speech bubbles must use strictly lineless flat fills (zero ctx.stroke calls)'
  );
});

test('Update 2D.6 — Canon voice fidelity matches official COLOURS Character Sheet & Episode Scripts', () => {
  const allLinesOf = (id: ColouriteNpcId): string => {
    const p = PHYSICAL_REACTION_PROFILES[id];
    const parts: string[] = [
      ...p.lines[1],
      ...p.lines[2],
      ...p.lines[3],
      ...(p.sprintBumpLines ?? []),
    ];
    if (p.initiatorLines) {
      for (const tiers of Object.values(p.initiatorLines)) {
        if (!tiers) continue;
        for (const arr of Object.values(tiers)) {
          if (arr) parts.push(...arr);
        }
      }
    }
    return parts.join(' ');
  };

  // Cyan is a 16yo Year 10 sporty classmate/housemate — NEVER a teacher or coach
  const cyanText = allLinesOf('cyan');
  assert.equal(/coach|whistle|courtyard laps|detention/i.test(cyanText), false);
  assert.match(cyanText, /press-up|football|£5|eyes are on you/i);

  // Pink is mean + teleporter — NEVER a TikTok/camera influencer
  const pinkText = allLinesOf('pink');
  assert.equal(/recording a clip|lighting|cropped out/i.test(pinkText), false);
  assert.match(pinkText, /moron|teleport|eyelashes|weenie/i);

  // Gold has the TikTok account (4,000 followers), autographs & guitar lessons
  const goldText = allLinesOf('gold');
  assert.match(goldText, /TikTok|autograph|guitar/i);

  // Magenta is the speedster who "only gives 1 chance" — NEVER a shop clerk
  const magentaText = allLinesOf('magenta');
  assert.equal(/clerk|aisles/i.test(magentaText), false);
  assert.match(magentaText, /ONE chance|destroy you|dum-dum/i);

  // Brown is chill Evil Alliance henchman (custard creams, pay, Womp womp) — NEVER a lawn-mowing neighbour
  const brownText = allLinesOf('brown');
  assert.equal(/kettle|mowing the lawn/i.test(brownText), false);
  assert.match(brownText, /custard creams|Womp womp|pay/i);

  // Petty Judge Teal ("Shut up!"), grumpy Maroon ("LEAVE ME ALONE!"), Birthday Boys Charcoal
  assert.match(allLinesOf('teal'), /Shut up|£300|Crown Court/i);
  assert.match(allLinesOf('maroon'), /LEAVE ME ALONE/i);
  assert.match(allLinesOf('charcoal'), /birthday party|50 clowns|Spider-Man/i);
});

