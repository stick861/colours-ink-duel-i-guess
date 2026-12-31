import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { FighterId } from '../engine/types';
import {
  DEFAULT_EXPLORATION_AREA_ID,
  EXPLORATION_AREAS,
  getExplorationArea,
} from './areas';
import {
  abortActiveStoryMission,
  advanceActiveDialogue,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  buildSpatialColliderIndex,
  BUS_ROUTE_DESTINATIONS,
  clampCameraX,
  clampCameraY,
  clearWorldMapDestination,
  closeActiveDialogue,
  closeActiveEncounterModal,
  closeArcadeHighScoreBoard,
  closeCharacterSwitcher,
  closeFastTravel,
  closePoliceCaseBoard,
  closeStoryJournal,
  closeWorldMap,
  computeViewportWorldWidth,
  consumeRequestedStorySpar,
  createExplorationState,
  DEFAULT_SPATIAL_CELL_SIZE,
  EMPTY_EXPLORATION_INPUT,
  EXPLORATION_PHYSICS,
  FAST_TRAVEL_DESTINATIONS,
  findActiveColliderById,
  findNearestInteractable,
  findNearestSetPiece,
  findNextExitTowardArea,
  getActiveAreaColliders,
  getCachedDynamicColliders,
  getFloorYAt,
  getPlayerBounds,
  getSetPieceRuntime,
  getStaticAreaColliderIndex,
  getTransitDestinations,
  handoffStoryStepLead,
  invalidateDynamicColliderCache,
  isCurrentTransitStop,
  isHazardSuppressed,
  openCharacterSwitcher,
  openNpcDialogue,
  openPoliceCaseBoard,
  openStoryJournal,
  openWorldMap,
  queryAreaColliders,
  querySpatialIndex,
  recordDiscoveredArea,
  replayActiveStoryScene,
  resetExplorationPlayer,
  resetExplorationStoryProgress,
  resolveExplorationCameraTargetY,
  resolveHazardCyclePhase,
  resolvePendingStorySpar,
  retryActiveChase,
  selectEncounterChoice,
  selectStoryBeatChoice,
  setExplorationStoryDifficulty,
  setStorySandboxUnlockAll,
  setWorldMapDestination,
  skipActiveStoryScene,
  spawnNpcsForArea,
  spawnSpecificEncounter,
  startStoryStepChase,
  stepExploration,
  switchExplorationAvatar,
  togglePoliceCaseBoard,
  toggleStorySceneAutoAdvance,
  toggleWorldMap,
  triggerActiveInteraction,
  triggerFastTravel,
  triggerTransitByStopId,
  trySpawnAreaEncounter,
  updateExplorationCamera,
} from './engine';
import {
  getInteractiveDialoguesForLocation,
  LOCATION_CHARACTER_DIALOGUE_CATALOG,
} from './characterDialogues';
import {
  buildInAreaWaypoints,
  collectMinimapAreaGeometry,
  computeMinimapNavigationState,
} from './minimapNavigation';
import {
  computeMinimapWindowBounds,
  formatMinimapExitShortLabel,
  MINIMAP_ZOOM_WINDOW_WIDTH,
} from './minimapRenderer';
import {
  PLAYABLE_ROAMING_FIGHTER_IDS,
  PLAYABLE_ROAMING_HANGOUTS,
  relocateParkedPlayableCharacters,
} from './playableRoaming';
import { POLICE_CASE_BOARD_ENTRIES } from './policeCaseBoard';
import {
  buildMaskedWorldMapView,
  buildWorldMapSnapshot,
  calculatePhysicalAreaRoute,
  calculatePhysicalLocationRoute,
  canSetWorldMapDestination,
  collectBlockedPassagesForArea,
  collectPhysicalAreaEdges,
  derivePhysicalMapConnections,
  deriveTransitMapConnections,
  getDistrictForArea,
  getMapLocationForArea,
  getMapLocationIdForArea,
  getTransitStopsForLocation,
  mergeDiscoveredAreaId,
  sanitizeActiveDestinationLocationId,
  sanitizeDiscoveredAreaIds,
  validateWorldMapIntegrity,
  WORLD_MAP_DISTRICTS,
  WORLD_MAP_LOCATIONS,
} from './worldMap';
import {
  renderActiveStoryChaseWorld,
  renderChaseOffscreenIndicator,
} from './chaseRenderer';
import {
  drawSetPieceInteractPrompt,
  renderAreaSetPieces,
  renderMultiRoutePlatforms,
} from './setPieceRenderer';
import {
  ALL_COLOURITE_IDS,
  COLOURITE_CAST,
  getNpcDefinitionsForArea,
  getSparArenaThemeForArea,
  PLAYABLE_EXPLORATION_FIGHTERS,
  resolveNpcDialogueLines,
} from './colourites';
import {
  ALL_RANDOM_ENCOUNTER_IDS,
  ENCOUNTER_CONSTANTS,
  RANDOM_ENCOUNTERS,
  resolveEncounterChoiceOutcome,
  resolveEncounterIntro,
} from './encounters';
import {
  drawLinelessColouriteNpc,
  renderExplorationNpcs,
  resolveNpcVisualProfile,
} from './npcRenderer';
import {
  renderExplorationAvatar,
  resolveBlackFacePreset,
} from '../engine/renderer';
import {
  ACT_1_MISSIONS,
  ACT_1_SIDE_MISSIONS,
  ACT_1_WORLD_STAGING,
  ACT_2_MISSIONS,
  ACT_2_SIDE_MISSIONS,
  ACT_2_WORLD_SHIFT_AREAS,
  ACT_3_MISSIONS,
  ALL_STORY_MISSIONS,
  ALL_STORY_SIDE_MISSIONS,
  advanceSecretArchiveLogoClicks,
  buildDialogueTypewriterKey,
  buildStoryTitleCardSummary,
  createDefaultStorySave,
  DEFAULT_STORY_DIFFICULTY,
  getEffectiveStepLeadFighterId,
  getMissionWorldPhase,
  getNextUncompletedAct3Mission,
  getStoryMissionById,
  getStoryMissionByNumber,
  isAct2WorldShiftArea,
  isAreaProtectedByStory,
  isStoryMissionUnlocked,
  sanitizeStorySaveData,
  isSecretArchiveShortcutEvent,
  loadStoryProgress,
  resetStoryProgress,
  resolveAreaStoryWorldStaging,
  resolveStorySparConfig,
  saveStoryProgress,
  SECRET_ARCHIVE_LOGO_CLICKS_REQUIRED,
  SPECTRUM_LEAK_SAVE_KEY,
  TOTAL_CAMPAIGN_MISSIONS,
  UPCOMING_STORY_ROADMAP,
} from './story';
import { ENSEMBLE_STORY_OVERVIEW, STORY_ROUTE_OVERVIEWS } from '../engine/campaign';
import {
  createMatchState,
  EMPTY_INPUT,
  getDefaultStageTypeForArena,
  spawnStageProp,
  stepSimulation,
} from '../engine/combat';
import { ArenaTheme } from '../engine/types';
import {
  AreaDefinition,
  AreaId,
  ExplorationInputState,
  SolidCollider,
} from './types';

function makeInput(
  overrides: Partial<ExplorationInputState> = {}
): ExplorationInputState {
  return { ...EMPTY_EXPLORATION_INPUT, ...overrides };
}

test('area registry and player initialization apply upgraded Green scale and room bounds', () => {
  const area = getExplorationArea(DEFAULT_EXPLORATION_AREA_ID);
  assert.equal(area.id, 'greens_living_room');
  assert.equal(EXPLORATION_AREAS.greens_living_room, area);
  assert.ok(area.worldWidth > 1400, 'room should be wide enough to require camera scrolling');
  assert.ok(area.solids.length >= 5, 'room should include solid walls, furniture, and staircase colliders');
  assert.ok(area.interactables.some((o) => o.id === 'front_door'));
  assert.ok(area.exits.some((e) => e.id === 'exit_front_door'));

  const state = createExplorationState('greens_living_room', 1280, 720);
  assert.equal(state.player.scale, EXPLORATION_PHYSICS.avatarScale);
  assert.ok(state.player.scale >= 1.3, 'Green should be scaled up to fit room doors and furniture');
  assert.equal(state.player.width, EXPLORATION_PHYSICS.playerWidth);
  assert.equal(state.player.height, EXPLORATION_PHYSICS.playerHeight);
  const bounds = getPlayerBounds(state.player);
  assert.equal(bounds.right - bounds.left, EXPLORATION_PHYSICS.playerWidth);
  assert.equal(bounds.bottom - bounds.top, EXPLORATION_PHYSICS.playerHeight);
});

test('player walks smoothly, sprints faster while holding Shift, and eases back when releasing Shift', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  const startX = state.player.x;

  // Normal walk right
  for (let i = 0; i < 24; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  const walkSpeed = Math.abs(state.player.vx);
  assert.ok(state.player.x > startX + 40, 'walking right should advance player X');
  assert.equal(state.player.facing, 1);
  assert.ok(walkSpeed <= EXPLORATION_PHYSICS.maxWalkSpeed + 0.01);
  assert.equal(state.player.sprinting, false);
  assert.ok(state.player.walkCycle > 0, 'walk cycle should advance smoothly while moving');

  // Engage Shift sprint -> higher top speed & sprint momentum blend
  for (let i = 0; i < 28; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  const sprintSpeed = Math.abs(state.player.vx);
  assert.ok(
    sprintSpeed > EXPLORATION_PHYSICS.maxWalkSpeed + 1.5,
    `sprinting should reach higher speed than walk (got ${sprintSpeed})`
  );
  assert.ok(sprintSpeed <= EXPLORATION_PHYSICS.maxSprintSpeed + 0.01);
  assert.equal(state.player.sprinting, true);
  assert.ok(state.player.sprintBlend > 0.75, 'sprint blend should ramp smoothly toward 1');

  // Release Shift while still moving left -> smoothly settles to walk speed & flips facing
  for (let i = 0; i < 35; i++) {
    stepExploration(state, makeInput({ left: true, sprint: false }), 1280, 720);
  }
  assert.equal(state.player.facing, -1);
  assert.equal(state.player.sprinting, false);
  assert.ok(Math.abs(state.player.vx) <= EXPLORATION_PHYSICS.maxWalkSpeed + 0.01);

  // Release directional input -> smoothly decelerates to full stop
  for (let i = 0; i < 30; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.vx, 0);
});

test('double jump works once mid-air, triggers visual cue, prevents triple jump, and resets on landing', () => {
  // Measure single jump apex first
  const singleState = createExplorationState('greens_living_room', 1280, 720);
  stepExploration(singleState, makeInput({ jump: true, jumpPressed: true }), 1280, 720);
  let singleMinY = singleState.player.y;
  for (let i = 0; i < 70; i++) {
    stepExploration(singleState, makeInput({ jump: i < 20 }), 1280, 720);
    singleMinY = Math.min(singleMinY, singleState.player.y);
  }
  assert.equal(singleState.player.grounded, true);

  // Now perform ground jump + mid-air double jump
  const state = createExplorationState('greens_living_room', 1280, 720);
  assert.equal(state.player.airJumpsRemaining, 1);

  stepExploration(state, makeInput({ jump: true, jumpPressed: true }), 1280, 720);
  for (let i = 0; i < 16; i++) {
    stepExploration(state, makeInput({ jump: true }), 1280, 720);
  }
  assert.equal(state.player.grounded, false);
  assert.equal(state.player.airJumpsRemaining, 1);

  // Trigger double jump mid-air
  stepExploration(state, makeInput({ jump: true, jumpPressed: true }), 1280, 720);
  assert.equal(state.player.airJumpsRemaining, 0, 'double jump should consume the mid-air jump');
  assert.ok(state.player.doubleJumpCueFrames > 0, 'double jump should trigger visual cue timer');
  assert.ok(state.player.vy < -10, 'double jump should impart strong upward velocity');

  let doubleMinY = state.player.y;
  // Attempting a third jump mid-air should NOT work
  for (let i = 0; i < 10; i++) {
    stepExploration(state, makeInput({ jump: true }), 1280, 720);
    doubleMinY = Math.min(doubleMinY, state.player.y);
  }
  const vyBeforeThirdPress = state.player.vy;
  stepExploration(state, makeInput({ jump: true, jumpPressed: true }), 1280, 720);
  assert.ok(
    state.player.vy > vyBeforeThirdPress,
    'pressing jump again after double jump must not allow a triple jump'
  );

  for (let i = 0; i < 90; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    doubleMinY = Math.min(doubleMinY, state.player.y);
  }
  assert.ok(
    doubleMinY < singleMinY - 45,
    `double jump apex (${doubleMinY}) should be significantly higher than single jump (${singleMinY})`
  );
  assert.equal(state.player.grounded, true);
  assert.equal(state.player.y, 0);
  assert.equal(state.player.airJumpsRemaining, 1, 'landing should reset double jump');
});

test('landing on elevated sofa platform resets double jump and Down+Jump drops cleanly through to the floor', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  const sofa = state.area.solids.find((s) => s.id === 'living_sofa_seat');
  assert.ok(sofa && sofa.type === 'platform');

  // Position above sofa descending after spending double jump
  state.player.x = sofa.x + sofa.width * 0.5;
  state.player.y = sofa.y - 24;
  state.player.vy = 2;
  state.player.grounded = false;
  state.player.airJumpsRemaining = 0;

  for (let i = 0; i < 20; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.grounded, true);
  assert.equal(state.player.standingOnId, sofa.id);
  assert.equal(state.player.y, sofa.y);
  assert.equal(state.player.airJumpsRemaining, 1, 'landing on sofa platform should reset double jump');

  // Drop through with Down + Jump
  stepExploration(
    state,
    makeInput({ down: true, jump: true, jumpPressed: true }),
    1280,
    720
  );
  assert.equal(state.player.grounded, false);
  assert.equal(state.player.airJumpsRemaining, 1, 'platform drop-through should preserve air jump');

  for (let i = 0; i < 35; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.grounded, true);
  assert.equal(state.player.y, 0, 'player should land cleanly back on living room floor');
});

test('solid environmental collision blocks walking through chess table, entryway cabinet, and walls', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  const chessTable = state.area.solids.find((s) => s.id === 'chess_table');
  const cabinet = state.area.solids.find((s) => s.id === 'entry_cabinet');
  assert.ok(chessTable && cabinet);

  // Walk continuously right from spawn into the solid wooden chess table
  for (let i = 0; i < 220; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  const rightBounds = getPlayerBounds(state.player);
  assert.ok(
    rightBounds.right <= chessTable.x + 0.01,
    `player should be stopped cleanly by solid chess table (right=${rightBounds.right}, tableLeft=${chessTable.x})`
  );

  // Jump onto/over the solid chess table
  stepExploration(
    state,
    makeInput({ right: true, jump: true, jumpPressed: true }),
    1280,
    720
  );
  for (let i = 0; i < 45; i++) {
    stepExploration(state, makeInput({ right: true, jump: i < 18 }), 1280, 720);
  }
  assert.ok(
    state.player.x > chessTable.x,
    'jumping should allow Green to get onto or over the chess table'
  );

  // Reset and walk far left into the solid entryway cabinet
  resetExplorationPlayer(state, 1280, 720);
  for (let i = 0; i < 220; i++) {
    stepExploration(state, makeInput({ left: true }), 1280, 720);
  }
  const leftBounds = getPlayerBounds(state.player);
  assert.ok(
    leftBounds.left >= cabinet.x + cabinet.width - 0.01,
    `player should stop at solid entryway cabinet (left=${leftBounds.left}, cabRight=${cabinet.x + cabinet.width})`
  );
});

test('interaction framework detects proximity, blocks out-of-range E presses, and triggers front door transition to Front Porch in range', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  const frontDoor = state.area.interactables.find((o) => o.id === 'front_door');
  assert.ok(frontDoor);

  // At spawn (x=470), Green is out of range of front door (x=245, range=108)
  assert.equal(findNearestInteractable(state), null);
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.interactionCount, 0, 'pressing E out of range must not trigger interaction');
  assert.equal(state.transition, null);

  // Walk left into range of the Front Door
  for (let i = 0; i < 100; i++) {
    if (Math.abs(state.player.x - frontDoor.x) <= 20) break;
    stepExploration(state, makeInput({ left: true }), 1280, 720);
  }
  assert.equal(state.nearbyInteractableId, 'front_door');

  // Press E while in range -> smoothly transitions outside onto Front Porch
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.interactionCount, 1);
  assert.equal(state.lastTriggeredInteractableId, 'front_door');
  assert.ok(state.transition !== null, 'Front Door should initiate transition to Front Porch');

  for (let i = 0; i < 30; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.areaId, 'greens_front_yard');
  const hud = buildExplorationHudSnapshot(state);
  assert.equal(hud.areaSubtitle, 'Front Porch');
});

test('camera smoothly follows player and clamps within area boundaries across viewport sizes', () => {
  const viewports: [number, number][] = [
    [1440, 900],
    [1280, 720],
    [800, 600],
    [1920, 1080],
  ];

  for (const [vw, vh] of viewports) {
    const state = createExplorationState('greens_living_room', vw, vh);
    const { visibleWorldWidth } = computeViewportWorldWidth(
      vw,
      vh,
      EXPLORATION_PHYSICS.baseZoom
    );
    const halfView = visibleWorldWidth * 0.5;

    // Move far left and confirm camera clamps cleanly to left boundary
    state.player.x = 180;
    for (let i = 0; i < 60; i++) {
      stepExploration(state, EMPTY_EXPLORATION_INPUT, vw, vh);
    }
    const expectedLeft = clampCameraX(state.player.x, state.area.worldWidth, visibleWorldWidth);
    assert.ok(
      Math.abs(state.camera.x - expectedLeft) < 4,
      `camera should clamp on left edge for ${vw}x${vh}`
    );
    if (visibleWorldWidth < state.area.worldWidth) {
      assert.ok(state.camera.x >= halfView - 0.5);
    }

    // Move far right (up on stair landing) and confirm camera clamps to right boundary
    state.player.x = 1790;
    state.player.y = -182;
    for (let i = 0; i < 80; i++) {
      stepExploration(state, EMPTY_EXPLORATION_INPUT, vw, vh);
    }
    if (visibleWorldWidth < state.area.worldWidth) {
      assert.ok(
        state.camera.x <= state.area.worldWidth - halfView + 0.5,
        `camera should not exceed right wall bound for ${vw}x${vh}`
      );
    }
  }
});

test('exploration locomotion rig preserves full arm proportions, contralateral opposition, controlled sprint elbows, and smooth stop transitions', async () => {
  const { evaluateExplorationLocomotionRig } = await import('../engine/renderer');
  const { FIGHTERS } = await import('../engine/fighters');
  const hs = FIGHTERS.green.heightScale;
  const headR = 22.7;
  const expectedArmLen = (14.8 + 14.2) * hs;

  const measureArmLen = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    hx: number,
    hy: number
  ) => Math.hypot(ex - sx, ey - sy) + Math.hypot(hx - ex, hy - ey);

  // 1. Idle pose: balanced standing Green with full-length separated arms hanging near hip level
  const idleRig = evaluateExplorationLocomotionRig(
    {
      id: 'green',
      scale: 1.35,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      actionState: 'idle',
      walkCycle: 0,
      moveSpeedRatio: 0,
      sprintBlend: 0,
      doubleJumpCueFrames: 0,
      squashX: 1,
      squashY: 1,
      frameCount: 0,
      shadowSurfaceY: 0,
    },
    hs,
    headR,
    false
  );
  const idleFrontLen = measureArmLen(
    idleRig.frontShoulderX,
    idleRig.frontShoulderY,
    idleRig.frontElbowX,
    idleRig.frontElbowY,
    idleRig.frontHandX,
    idleRig.frontHandY
  );
  const idleBackLen = measureArmLen(
    idleRig.backShoulderX,
    idleRig.backShoulderY,
    idleRig.backElbowX,
    idleRig.backElbowY,
    idleRig.backHandX,
    idleRig.backHandY
  );
  assert.ok(Math.abs(idleFrontLen - expectedArmLen) < 0.05, 'idle front arm should keep full length');
  assert.ok(Math.abs(idleBackLen - expectedArmLen) < 0.05, 'idle back arm should keep full length');
  assert.ok(
    Math.abs(idleRig.frontHandY - idleRig.hipY) < 5 * hs &&
      Math.abs(idleRig.backHandY - idleRig.hipY) < 5 * hs,
    'idle hands should rest naturally at hip level rather than floating up by chest'
  );
  assert.ok(
    idleRig.backElbowX < idleRig.hipX - 6 * hs && idleRig.frontElbowX > idleRig.hipX + 6 * hs,
    'idle elbows should have crisp silhouette separation on either side of the torso'
  );

  // 2. Walk cycle: constant full-length arms & true contralateral opposition across full cycle
  for (let i = 0; i < 12; i++) {
    const phase = (i / 12) * Math.PI * 2;
    const walkRig = evaluateExplorationLocomotionRig(
      {
        id: 'green',
        scale: 1.35,
        x: 0,
        y: 0,
        vx: EXPLORATION_PHYSICS.maxWalkSpeed,
        vy: 0,
        facing: 1,
        grounded: true,
        actionState: 'walk',
        walkCycle: phase,
        moveSpeedRatio: 1,
        sprintBlend: 0,
        doubleJumpCueFrames: 0,
        squashX: 1,
        squashY: 1,
        frameCount: i,
        shadowSurfaceY: 0,
      },
      hs,
      headR,
      false
    );
    const fLen = measureArmLen(
      walkRig.frontShoulderX,
      walkRig.frontShoulderY,
      walkRig.frontElbowX,
      walkRig.frontElbowY,
      walkRig.frontHandX,
      walkRig.frontHandY
    );
    const bLen = measureArmLen(
      walkRig.backShoulderX,
      walkRig.backShoulderY,
      walkRig.backElbowX,
      walkRig.backElbowY,
      walkRig.backHandX,
      walkRig.backHandY
    );
    assert.ok(Math.abs(fLen - expectedArmLen) < 0.05, 'walk front arm must preserve full length');
    assert.ok(Math.abs(bLen - expectedArmLen) < 0.05, 'walk back arm must preserve full length');
  }

  // At phase = PI/2: back leg (leftFoot) is forward, front leg (rightFoot) is back -> front arm must be forward!
  const walkPeak = evaluateExplorationLocomotionRig(
    {
      id: 'green',
      scale: 1.35,
      x: 0,
      y: 0,
      vx: EXPLORATION_PHYSICS.maxWalkSpeed,
      vy: 0,
      facing: 1,
      grounded: true,
      actionState: 'walk',
      walkCycle: Math.PI / 2,
      moveSpeedRatio: 1,
      sprintBlend: 0,
      doubleJumpCueFrames: 0,
      squashX: 1,
      squashY: 1,
      frameCount: 10,
      shadowSurfaceY: 0,
    },
    hs,
    headR,
    false
  );
  assert.ok(walkPeak.rightFootX < walkPeak.leftFootX, 'front leg should be behind at phase=PI/2');
  assert.ok(
    walkPeak.frontHandX > walkPeak.backHandX,
    'front arm should swing forward opposite to trailing front leg'
  );

  // 3. Sprint cycle: coherent readable cadence (~2 Hz, not frantic 4+ Hz) & controlled bent runner arms
  const walkCyclesPerSec =
    (EXPLORATION_PHYSICS.maxWalkSpeed * EXPLORATION_PHYSICS.walkStrideRate * 60) / (Math.PI * 2);
  const sprintCyclesPerSec =
    (EXPLORATION_PHYSICS.maxSprintSpeed * EXPLORATION_PHYSICS.sprintStrideRate * 60) / (Math.PI * 2);
  assert.ok(
    walkCyclesPerSec >= 1.1 && walkCyclesPerSec <= 1.6,
    `walk cadence should stay natural and readable (got ${walkCyclesPerSec.toFixed(2)} Hz)`
  );
  assert.ok(
    sprintCyclesPerSec >= 1.7 && sprintCyclesPerSec <= 2.3,
    `sprint cadence should stay energetic yet readable (got ${sprintCyclesPerSec.toFixed(2)} Hz)`
  );

  for (let i = 0; i < 12; i++) {
    const phase = (i / 12) * Math.PI * 2;
    const runRig = evaluateExplorationLocomotionRig(
      {
        id: 'green',
        scale: 1.35,
        x: 0,
        y: 0,
        vx: EXPLORATION_PHYSICS.maxSprintSpeed,
        vy: 0,
        facing: 1,
        grounded: true,
        actionState: 'walk',
        walkCycle: phase,
        moveSpeedRatio: 1,
        sprintBlend: 1,
        doubleJumpCueFrames: 0,
        squashX: 1,
        squashY: 1,
        frameCount: i,
        shadowSurfaceY: 0,
      },
      hs,
      headR,
      false
    );
    // Hands must stay below head/top-shoulder line (never flailing wildly overhead)
    assert.ok(
      runRig.frontHandY > runRig.shoulderY && runRig.backHandY > runRig.shoulderY,
      'running hands should stay controlled at chest-to-hip height without flailing overhead'
    );
    // Elbow must maintain a controlled bend (straight-line shoulder->hand shorter than full stretched arm)
    const frontDirect = Math.hypot(
      runRig.frontHandX - runRig.frontShoulderX,
      runRig.frontHandY - runRig.frontShoulderY
    );
    assert.ok(
      frontDirect < expectedArmLen * 0.88 && frontDirect > expectedArmLen * 0.52,
      'running elbow should remain coherently bent rather than flailing straight or collapsing'
    );
  }

  // 4. Smooth stop transition: moveBlend decays smoothly to 0 without single-frame snap
  const state = createExplorationState('greens_living_room', 1280, 720);
  for (let i = 0; i < 30; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  assert.ok(state.player.moveBlend > 0.9, 'walking should ramp moveBlend near 1');
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.ok(
    state.player.moveBlend > 0.7 && state.player.moveBlend < 1,
    'releasing movement should ease moveBlend smoothly instead of snapping straight to 0'
  );
  for (let i = 0; i < 45; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.moveBlend, 0, 'moveBlend should settle cleanly to 0 at rest');
});

test('Green exploration facial expression smoothly adapts across idle, walk, sprint, jump, and landing while obeying 602:96:48 proportions', async () => {
  const { evaluateExplorationGreenFacePose } = await import('../engine/renderer');

  const state = createExplorationState('greens_living_room', 1280, 720);

  // 1. Idle settles to canonical deadpan (all weights 0)
  for (let i = 0; i < 10; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.expression.focus, 0);
  assert.equal(state.player.expression.airborne, 0);
  assert.equal(state.player.expression.landImpact, 0);
  const idleFace = evaluateExplorationGreenFacePose(state.player.expression);

  // Exact 48:602 internal feature ratio in normalized headDiameter=48 space
  assert.ok(
    Math.abs(idleFace.strokeWidth - (48 * 48) / 602) < 0.001,
    'facial feature stroke must preserve the exact 48:602 proportion ratio'
  );
  // Signature asymmetrical deadpan brows (front brow perched higher than back flat brow)
  assert.ok(
    idleFace.frontBrow.cy < idleFace.backBrow.y2 - 4,
    'idle front brow should retain Green’s raised asymmetrical arch above the flat back brow'
  );

  // 2. Walking introduces subtle attentiveness without losing deadpan character
  for (let i = 0; i < 30; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  assert.ok(
    state.player.expression.focus > 0.2 && state.player.expression.focus < 0.36,
    `walk focus should be subtle (got ${state.player.expression.focus})`
  );
  const walkFace = evaluateExplorationGreenFacePose(state.player.expression);
  assert.ok(walkFace.faceOffsetX > idleFace.faceOffsetX, 'walking should shift gaze subtly forward');

  // 3. Sprinting ramps to focused determination (brows lower, eyes subtly tighter, mouth flatter)
  for (let i = 0; i < 35; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.ok(
    state.player.expression.focus > 0.85,
    `sprinting should build strong focus weight (got ${state.player.expression.focus})`
  );
  const sprintFace = evaluateExplorationGreenFacePose(state.player.expression);
  assert.ok(
    sprintFace.backBrow.y2 > idleFace.backBrow.y2 + 1.5 &&
      sprintFace.frontBrow.y1 > idleFace.frontBrow.y1 + 2.0,
    'sprint brows should lower into a more focused expression'
  );
  const idleEyeH = idleFace.frontEye.y2 - idleFace.frontEye.y1;
  const sprintEyeH = sprintFace.frontEye.y2 - sprintFace.frontEye.y1;
  assert.ok(sprintEyeH < idleEyeH, 'sprint eyes should tighten subtly with focus');

  // 4. Jumping triggers subtle upward exertion gaze & brow lift
  stepExploration(state, makeInput({ jump: true, jumpPressed: true }), 1280, 720);
  for (let i = 0; i < 6; i++) {
    stepExploration(state, makeInput({ jump: true }), 1280, 720);
  }
  assert.ok(state.player.expression.airborne > 0.7);
  assert.ok(state.player.expression.airDir > 0.4, 'ascending jump should yield positive airDir');
  const jumpFace = evaluateExplorationGreenFacePose(state.player.expression);
  assert.ok(jumpFace.faceOffsetY < idleFace.faceOffsetY, 'ascending jump should lift gaze subtly');

  // 5. Landing triggers brief impact reaction that decays cleanly back to neutral
  let sawLandingImpact = false;
  let peakLandImpact = 0;
  let landFace = idleFace;
  for (let i = 0; i < 60; i++) {
    const wasAir = !state.player.grounded;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    if (wasAir && state.player.grounded) {
      sawLandingImpact = state.player.expression.landImpact > 0.5;
      peakLandImpact = state.player.expression.landImpact;
      landFace = evaluateExplorationGreenFacePose(state.player.expression);
    }
  }
  assert.ok(sawLandingImpact, 'touchdown should trigger a brief landing impact facial reaction');
  assert.ok(peakLandImpact >= 0.55 && peakLandImpact <= 1);
  const landEyeH = landFace.frontEye.y2 - landFace.frontEye.y1;
  assert.ok(
    landEyeH < idleEyeH * 0.78 && landEyeH > idleEyeH * 0.4,
    'landing eye squint should be visible yet restrained'
  );
  // After settling on ground, landImpact decays back to 0
  for (let i = 0; i < 30; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.expression.landImpact, 0, 'landing reaction should return cleanly to neutral');

  // 6. All facial landmarks stay comfortably inside Green's head circle (r=24) across all 5 states
  for (const face of [idleFace, walkFace, sprintFace, jumpFace, landFace]) {
    const pts: [number, number][] = [
      [face.backBrow.x1, face.backBrow.y1],
      [face.backBrow.x2, face.backBrow.y2],
      [face.frontBrow.x1, face.frontBrow.y1],
      [face.frontBrow.cx, face.frontBrow.cy],
      [face.frontBrow.x2, face.frontBrow.y2],
      [face.backEye.x, face.backEye.y1],
      [face.backEye.x, face.backEye.y2],
      [face.frontEye.x, face.frontEye.y1],
      [face.frontEye.x, face.frontEye.y2],
      [face.mouth.x1, face.mouth.y1],
      [face.mouth.x2, face.mouth.y2],
    ];
    for (const [px, py] of pts) {
      const dist = Math.hypot(px + face.faceOffsetX, py + face.faceOffsetY);
      assert.ok(
        dist <= 21.5,
        `facial point (${(px + face.faceOffsetX).toFixed(1)}, ${(py + face.faceOffsetY).toFixed(1)}) should remain cleanly inside head radius 24`
      );
    }
  }
});

test('Phase 2: Downstairs is one continuous environment (Living Room -> Dining Area -> Kitchen -> Back Hall) with zero loading screens and intact staircase', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  assert.equal(state.area.worldWidth, 4040);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Living Room');

  // Verify existing staircase coordinates and size remain strictly intact
  const step1 = state.area.solids.find((s) => s.id === 'stair_step_1');
  const landing = state.area.solids.find((s) => s.id === 'stair_landing');
  assert.ok(step1 && landing);
  assert.equal(step1.x, 1410);
  assert.equal(step1.y, -26);
  assert.equal(landing.x, 1722);
  assert.equal(landing.y, -182);
  assert.equal(landing.width, 150);

  // Sprint continuously right from living room past the staircase & archway all the way to Back Hall
  state.player.x = 1260; // Start just right of chess table
  const seenSubtitles = new Set<string>([buildExplorationHudSnapshot(state).areaSubtitle]);

  for (let i = 0; i < 480; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
    assert.equal(state.transition, null, 'downstairs rooms must connect continuously with no transitions');
    seenSubtitles.add(buildExplorationHudSnapshot(state).areaSubtitle);
  }

  assert.ok(seenSubtitles.has('Living Room'));
  assert.ok(seenSubtitles.has('Dining Area'));
  assert.ok(seenSubtitles.has('Kitchen'));
  assert.ok(seenSubtitles.has('Back Hall & Utility'));
  assert.ok(state.player.x > 3800, `Green should reach the Back Hall area smoothly (x=${state.player.x})`);
  assert.equal(state.areaId, 'greens_living_room');

  // Verify Back Garden Door is now connected to greens_back_garden in Phase 3
  const backDoorExit = state.area.exits.find((e) => e.id === 'exit_back_garden_door');
  assert.ok(backDoorExit && backDoorExit.targetAreaId === 'greens_back_garden');
  assert.equal(state.nearbyInteractableId, 'back_garden_door');
});

test('Phase 2: Staircase connects Downstairs and Upstairs cleanly in both directions without triggering from the ground floor', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);

  // Standing directly under the stair landing on the floor (y=0) must NOT trigger Go Upstairs
  state.player.x = 1799;
  state.player.y = 0;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(
    state.nearbyInteractableId,
    null,
    'stairs_to_upstairs must not trigger from ground floor beneath the landing'
  );

  // Hop onto stair_step_1 and walk smoothly up to stair_landing
  state.player.x = 1430;
  state.player.y = -26;
  state.player.grounded = true;
  state.player.standingOnId = 'stair_step_1';
  for (let i = 0; i < 120; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  assert.equal(state.player.y, -182, 'climbing stairs should carry Green onto the upper landing');
  assert.equal(state.player.standingOnId, 'stair_landing');
  assert.ok(
    state.player.x <= 1872 - state.player.width * 0.5 + 0.1,
    'archway header should keep Green bounded on the upper stair landing'
  );
  assert.equal(state.nearbyInteractableId, 'stairs_to_upstairs');

  // Press E to go upstairs -> smooth fade transition -> arrive on Upstairs Staircase Landing
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.transition !== null, 'pressing E at top of stairs should start transition');

  for (let i = 0; i < 30; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.transition, null, 'transition should complete cleanly');
  assert.equal(state.areaId, 'greens_house_upstairs');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Staircase Landing');
  assert.equal(state.player.facing, 1, 'arriving upstairs should face right into the hallway');
  assert.equal(state.nearbyInteractableId, 'stairs_to_downstairs');

  // Press E to go back downstairs -> arrive cleanly on Living Room Upper Stair Landing facing left
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(state.player.y, -182, 'returning downstairs should place Green on the upper stair landing');
  assert.equal(state.player.standingOnId, 'stair_landing');
  assert.equal(state.player.facing, -1, 'returning downstairs should face left toward the staircase');
});

test('Phase 2: Upstairs shared floor connects Landing -> Bedroom Hallway -> Bathroom continuously, and all 4 bedrooms transition & return to exact doorways', () => {
  const state = createExplorationState('greens_house_upstairs', 1280, 720);
  const bedrooms: { doorId: string; doorX: number; areaId: string; expectedName: string }[] = [
    { doorId: 'door_bedroom_green', doorX: 740, areaId: 'bedroom_green', expectedName: "Green & Yellow's Room" },
    { doorId: 'door_bedroom_blue', doorX: 1240, areaId: 'bedroom_blue', expectedName: "Blue & Cyan's Room" },
    { doorId: 'door_bedroom_orange', doorX: 1740, areaId: 'bedroom_orange', expectedName: "Orange's Room" },
    { doorId: 'door_bedroom_black', doorX: 2240, areaId: 'bedroom_black', expectedName: "Rose & Black's Room" },
  ];

  // Enter and exit every individual bedroom, verifying exact originating doorway restoration
  for (const room of bedrooms) {
    state.player.x = room.doorX;
    state.player.y = 0;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, room.doorId);

    // Enter bedroom
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) {
      stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    }
    assert.equal(state.areaId, room.areaId);
    assert.equal(state.area.name, room.expectedName);
    assert.equal(state.player.y, 0);
    assert.equal(state.returnPoint?.areaId, 'greens_house_upstairs');
    assert.equal(state.returnPoint?.x, room.doorX);

    // Exit bedroom back to exact doorway in Upstairs Hallway
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) {
      stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    }
    assert.equal(state.areaId, 'greens_house_upstairs');
    assert.equal(
      state.player.x,
      room.doorX,
      `exiting ${room.expectedName} must return Green right in front of ${room.doorId}`
    );
    assert.equal(state.returnPoint, null, 'returnPoint should clear once consumed');
  }

  // Walk continuously from Black's door into the shared Upstairs Bathroom with zero transitions
  for (let i = 0; i < 200; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
    assert.equal(state.transition, null, 'upstairs bathroom must be part of the continuous upstairs floor');
  }
  assert.equal(state.areaId, 'greens_house_upstairs');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Upstairs Bathroom');
  assert.ok(state.player.x > 2900, 'Green should explore all the way into the upstairs bathroom');
});

test('Phase 3: Complete house exterior-utility loop (Living Room -> Front Porch & Driveway -> Garage -> Back Garden -> Back Hall) works seamlessly', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);

  // 1. Living Room Front Door -> Front Porch
  state.player.x = 245;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_front_yard');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Front Porch');

  // Interact with Green's Car on the driveway (opens Green's Car Fast Travel selector)
  state.player.x = 1870;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'greens_car_inspect');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).fastTravelOpen, true);
  closeFastTravel(state);
  assert.equal(buildExplorationHudSnapshot(state).fastTravelOpen, false);

  // 2. Front Driveway -> Garage
  state.player.x = 2338;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'garage_exterior_door');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_garage');

  // Inspect Temu Treadmill box inside Garage
  state.player.x = 638;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'garage_temu_box');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'Suspiciously Light Parcel');

  // 3. Garage Side Door -> Back Garden
  state.player.x = 1664;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'garage_to_garden');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_back_garden');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Garden Shed & Side Path');

  // 4. Back Garden Door -> Back Hall & Utility inside Downstairs
  state.player.x = 280;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'back_door_inside');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Back Hall & Utility');
});

test('Phase 3: Basement connects bidirectionally from Downstairs and includes Lockdown Storage & Home Gym zones', () => {
  const state = createExplorationState('greens_living_room', 1280, 720);
  state.player.x = 1978;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'door_basement');

  // Go Down to Basement
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_basement');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Cellar Stairs');

  // Walk across Lockdown Storage & Home Gym
  const zones = new Set<string>();
  for (let i = 0; i < 320; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
    zones.add(buildExplorationHudSnapshot(state).areaSubtitle);
  }
  assert.ok(zones.has('Lockdown Storage & Shelter'));
  assert.ok(zones.has("Cyan & Gold's Home Gym"));

  // Return back up cellar stairs to Downstairs
  state.player.x = 236;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'basement_stairs_up');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(state.player.x, 1978);
});

test('Phase 3: 3rd Floor Extra Bedrooms Wing connects from Upstairs and all 8 housemate bedrooms enter & return cleanly', () => {
  const state = createExplorationState('greens_house_upstairs', 1280, 720);
  state.player.x = 468;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'stairs_to_third_floor');

  // Ascend to 3rd Floor
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_house_third_floor');

  const extraRooms: { doorId: string; doorX: number; areaId: string }[] = [
    { doorId: 'door_bedroom_purple', doorX: 740, areaId: 'bedroom_purple' },
    { doorId: 'door_bedroom_pink', doorX: 1240, areaId: 'bedroom_pink' },
    { doorId: 'door_bedroom_shared_west', doorX: 1740, areaId: 'bedroom_shared_west' },
    { doorId: 'door_bedroom_shared_east', doorX: 2240, areaId: 'bedroom_shared_east' },
  ];

  for (const room of extraRooms) {
    state.player.x = room.doorX;
    state.player.y = 0;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, room.doorId);

    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, room.areaId);

    // Exit back to exact originating doorway on 3rd Floor
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, 'greens_house_third_floor');
    assert.equal(state.player.x, room.doorX);
  }

  // Return down to 2nd Floor
  state.player.x = 218;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'stairs_third_to_second');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_house_upstairs');
  assert.equal(state.player.x, 468);
});

test('Phase 4: Walkable Front Yard -> Neighbourhood Street -> School Grounds -> School Hallway -> all 3 Classrooms loop and return points work cleanly', () => {
  const state = createExplorationState('greens_front_yard', 1280, 720);

  // 1. Front Yard curb -> Neighbourhood Street
  state.player.x = 2890;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'neighbourhood_road_sign');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Oak Lane & Bus Stop');

  // Verify Silver's Waffle Stand sub-zone & menu inspectable
  state.player.x = 1612;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, "Silver's Waffle Stand");
  assert.equal(state.nearbyInteractableId, 'waffle_menu_board');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, "Silver's Waffle Menu");

  // 2. Neighbourhood Street school gates -> COLOURS High School Grounds
  state.player.x = 3630;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'High School Approach');
  assert.equal(state.nearbyInteractableId, 'school_front_gates');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'school_grounds');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Front Gates & Car Park');

  // Check Brick Yard sub-zone & inspectable
  state.player.x = 2820;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Brick Yard & Sports Quad');
  assert.equal(state.nearbyInteractableId, 'brick_yard_fence_inspect');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'The Brick Yard');

  // 3. School Main Entrance -> School Hallway
  state.player.x = 1740;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Main Building Courtyard');
  assert.equal(state.nearbyInteractableId, 'school_main_entrance');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'school_hallway');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Main Foyer & Noticeboards');

  // 4. Enter & inspect all 3 canon classrooms, verifying exact hallway doorway return points
  const classrooms = [
    {
      doorId: 'door_room_104',
      doorX: 1580,
      areaId: 'classroom_year10',
      boardId: 'year10_chalkboard',
      boardTitle: 'Room 104 Chalkboard',
    },
    {
      doorId: 'door_room_105',
      doorX: 2200,
      areaId: 'classroom_year13',
      boardId: 'year13_careers_board',
      boardTitle: 'Year 13 Careers Day Board',
    },
    {
      doorId: 'door_room_106',
      doorX: 2810,
      areaId: 'classroom_detention',
      boardId: 'spanish_vocab_board',
      boardTitle: 'Spanish Posters & Clock',
    },
  ] as const;

  for (const room of classrooms) {
    state.player.x = room.doorX;
    state.player.y = 0;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, room.doorId);

    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, room.areaId);

    // Inspect classroom front board
    state.player.x = 1075;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, room.boardId);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, room.boardTitle);

    // Exit classroom back to exact originating hallway doorway X
    state.player.x = 188;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, 'school_hallway');
    assert.equal(state.player.x, room.doorX);
    assert.equal(state.returnPoint, null);
  }
});

test("Phase 4: Green's Car Fast Travel pauses movement while open and drives cleanly between all 3 stops", () => {
  assert.ok(FAST_TRAVEL_DESTINATIONS.length >= 3);
  const state = createExplorationState('greens_front_yard', 1280, 720);

  // Open Fast Travel at Green's House Driveway
  state.player.x = 1870;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);

  // Movement must be paused while Fast Travel menu is open
  const startX = state.player.x;
  for (let i = 0; i < 20; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, startX);

  // Driving to current stop is rejected
  assert.equal(triggerFastTravel(state, 'greens_front_yard'), false);

  // Drive to Silver's Waffle Stand
  assert.equal(triggerFastTravel(state, 'neighbourhood_street'), true);
  assert.equal(state.fastTravelOpen, false);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(state.player.x, 2420);
  assert.equal(state.nearbyInteractableId, 'waffle_greens_car');

  // Drive from Waffle Stand to COLOURS High School Car Park
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);
  assert.equal(triggerFastTravel(state, 'school_grounds'), true);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'school_grounds');
  assert.equal(state.player.x, 640);
  assert.equal(state.nearbyInteractableId, 'school_greens_car');

  // Open at School Car Park, cancel cleanly, then drive home
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);
  closeFastTravel(state);
  assert.equal(state.fastTravelOpen, false);
  assert.equal(state.nearbyInteractableId, 'school_greens_car');

  assert.equal(triggerFastTravel(state, 'greens_front_yard'), true);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_front_yard');
  assert.equal(state.player.x, 1870);
});

test("Phase 5: Walkable Neighbourhood Street -> Town Centre -> Rainbow Mart, The Arcade, Town Hall -> Sandy Desert -> Turquoise's Lab loop works cleanly", () => {
  const state = createExplorationState('neighbourhood_street', 1280, 720);

  // Verify official map landmark: Brown's House along Oak Lane
  state.player.x = 567;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'browns_house_sign');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, "Brown's House — Oak Lane");

  // 1. Walk east to Town Centre signpost & transition into Town Centre High Street
  state.player.x = 3980;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'town_centre_signpost');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'town_centre');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'West Plaza & Bus Stop');

  // Inspect Dart-Throw Holiday Ticket Booth in West Plaza
  state.player.x = 1030;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'dart_ticket_stall');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'Dart-Throw Ticket Booth');

  // Inspect Civic Square Fountain ("No waterslides")
  state.player.x = 2910;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Civic Square & Desert Trail');
  assert.equal(state.nearbyInteractableId, 'civic_fountain_inspect');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'Town Centre Fountain');

  // 2. Enter, inspect canon props, and exit all 3 Town Centre interiors, verifying exact doorway return X
  const interiors = [
    {
      doorId: 'door_rainbow_mart',
      doorX: 1760,
      areaId: 'rainbow_mart',
      inspectX: 1020,
      inspectId: 'mart_wotsits_display',
      inspectTitle: 'Wotsits End-Cap — £2.00',
      exitX: 200,
    },
    {
      doorId: 'door_the_arcade',
      doorX: 2385,
      areaId: 'the_arcade',
      inspectX: 960,
      inspectId: 'arcade_high_scores',
      inspectTitle: 'Arcade High Score Board',
      exitX: 190,
    },
    {
      doorId: 'door_town_hall',
      doorX: 3300,
      areaId: 'town_hall',
      inspectX: 1375,
      inspectId: 'teal_judge_podium',
      inspectTitle: "Judge Teal's Courtroom Bench",
      exitX: 200,
    },
  ] as const;

  for (const place of interiors) {
    state.player.x = place.doorX;
    state.player.y = 0;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, place.doorId);

    // Enter interior
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, place.areaId);
    assert.equal(state.returnPoint?.areaId, 'town_centre');
    assert.equal(state.returnPoint?.x, place.doorX);

    // Inspect signature canon interactable
    state.player.x = place.inspectX;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, place.inspectId);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    if (place.inspectId === 'arcade_high_scores') {
      assert.equal(buildExplorationHudSnapshot(state).arcadeHighScoreBoardOpen, true);
      closeArcadeHighScoreBoard(state);
    } else {
      assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, place.inspectTitle);
    }

    // Exit back to exact Town Centre doorway X
    state.player.x = place.exitX;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, 'town_centre');
    assert.equal(state.player.x, place.doorX);
    assert.equal(state.returnPoint, null);
  }

  // 3. Walk east out of Town Centre into the Sandy Desert
  state.player.x = 4010;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'outer_wilds_signpost');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'sandy_desert');
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Golden Dunes & City Trail');

  // Inspect canon desert landmarks (Intercom Post, Red Desert Outpost, White's Base, Frontier Marker)
  const desertLandmarks = [
    { x: 1445, id: 'lab_intercom_post', title: "Turquoise's Lab Intercom" },
    { x: 2400, id: 'red_desert_outpost', title: 'Red Desert Outpost' },
    { x: 2850, id: 'whites_base_dome', title: "White's Base" },
    { x: 3190, id: 'desert_frontier_sign', title: 'For Further Exploration' },
  ] as const;
  for (const landmark of desertLandmarks) {
    state.player.x = landmark.x;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.nearbyInteractableId, landmark.id);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, landmark.title);
  }

  // 4. Enter Turquoise's Secret Lab from Sandy Desert, inspect Transdimensionalizer 2000 & Secret Back Room, and return to exact desert doorway X
  state.player.x = 1648;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'door_turquoises_lab');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'turquoises_lab');
  assert.equal(state.returnPoint?.areaId, 'sandy_desert');
  assert.equal(state.returnPoint?.x, 1648);

  state.player.x = 735;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'lab_potion_table');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'Wobbly Potion Table');

  state.player.x = 1115;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'lab_transdimensionalizer');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).activeNotice?.title, 'Transdimensionalizer 2000');

  state.player.x = 2060;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(buildExplorationHudSnapshot(state).areaSubtitle, 'Secret Back Room');
  assert.equal(state.nearbyInteractableId, 'lab_secret_room_inspect');

  // Exit lab back to Sandy Desert at Turquoise's Lab doors
  state.player.x = 190;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'turquoises_lab_exit');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'sandy_desert');
  assert.equal(state.player.x, 1648);
  assert.equal(state.returnPoint, null);

  // Return west from Sandy Desert -> Town Centre -> Neighbourhood Street
  state.player.x = 190;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'desert_return_town');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'town_centre');

  state.player.x = 190;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'town_return_street');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(state.player.x, 3920);
});

test('Phase 5: Route 16 Bus network pauses movement while open and travels cleanly between all 3 stops', () => {
  assert.equal(BUS_ROUTE_DESTINATIONS.length, 3);
  assert.equal(getTransitDestinations('bus').length, 3);
  assert.equal(getTransitDestinations('car').length, FAST_TRAVEL_DESTINATIONS.length);

  const state = createExplorationState('neighbourhood_street', 1280, 720);

  // 1. Open Route 16 Bus menu at Oak Lane Bus Stop (x = 900)
  state.player.x = 900;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyInteractableId, 'bus_stop_timetable');
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);
  assert.equal(state.transitMode, 'bus');
  assert.equal(buildExplorationHudSnapshot(state).transitMode, 'bus');

  // Movement must pause while bus selector is open
  const parkedX = state.player.x;
  for (let i = 0; i < 20; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, parkedX);

  // Boarding the current stop (Oak Lane) must be rejected while School Gates on the same street is allowed!
  const oakStop = BUS_ROUTE_DESTINATIONS[0];
  const schoolStop = BUS_ROUTE_DESTINATIONS[1];
  assert.equal(isCurrentTransitStop(state.areaId, state.player.x, oakStop), true);
  assert.equal(isCurrentTransitStop(state.areaId, state.player.x, schoolStop), false);
  assert.equal(triggerTransitByStopId(state, 'bus', 'bus_oak_lane'), false);

  // 2. Ride Route 16 Bus from Oak Lane -> COLOURS High School Gates (x = 3242 on same street)
  assert.equal(triggerTransitByStopId(state, 'bus', 'bus_school_gates'), true);
  assert.equal(state.fastTravelOpen, false);
  assert.equal(state.transitMode, null);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(state.player.x, 3242);
  assert.equal(state.nearbyInteractableId, 'bus_stop_school_gates');

  // 3. Ride Route 16 Bus from COLOURS High School Gates -> Town Centre Plaza (town_centre x = 640)
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);
  assert.equal(state.transitMode, 'bus');
  assert.equal(triggerTransitByStopId(state, 'bus', 'bus_town_centre'), true);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'town_centre');
  assert.equal(state.player.x, 640);
  assert.equal(state.nearbyInteractableId, 'bus_stop_town_centre');

  // 4. Open at Town Centre, cancel cleanly, then ride back to Oak Lane
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.fastTravelOpen, true);
  assert.equal(state.transitMode, 'bus');
  closeFastTravel(state);
  assert.equal(state.fastTravelOpen, false);
  assert.equal(state.transitMode, null);

  assert.equal(triggerTransitByStopId(state, 'bus', 'bus_oak_lane'), true);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(state.player.x, 900);
});

test('Phase 6: Colourite cast registry includes all 24 canon & bonus characters with valid areas, playable fighters, and spar arena mappings', () => {
  assert.equal(ALL_COLOURITE_IDS.length, 24);
  assert.equal(PLAYABLE_EXPLORATION_FIGHTERS.length, 6);

  for (const id of ALL_COLOURITE_IDS) {
    const def = COLOURITE_CAST[id];
    assert.ok(def, `Colourite ${id} must exist in COLOURITE_CAST`);
    assert.ok(EXPLORATION_AREAS[def.areaId], `${id} areaId (${def.areaId}) must exist in EXPLORATION_AREAS`);
    assert.ok(def.defaultLines.length >= 2, `${id} must have multi-line default canon dialogue`);
    assert.ok(def.color.startsWith('#'), `${id} must define a hex color`);
  }

  // Playable fighters must all map to their own playableFighterId
  for (const opt of PLAYABLE_EXPLORATION_FIGHTERS) {
    const def = COLOURITE_CAST[opt.id];
    assert.equal(def.playableFighterId, opt.id);
  }

  // Verify spar arena theme mapping covers diverse regions (including Phase 9 story-matched arenas)
  assert.equal(getSparArenaThemeForArea('greens_living_room'), 'warm_room');
  assert.equal(getSparArenaThemeForArea('school_grounds'), 'school_grounds');
  assert.equal(getSparArenaThemeForArea('school_hallway'), 'school_hallway');
  assert.equal(getSparArenaThemeForArea('sandy_desert'), 'sandy_desert');
  assert.equal(getSparArenaThemeForArea('turquoises_lab'), 'turquoises_lab');
  assert.equal(getSparArenaThemeForArea('the_arcade'), 'the_arcade');
  assert.equal(getSparArenaThemeForArea('town_centre'), 'town_centre');
});

test('Phase 6: GTA V-style location-aware character switching saves persistent positions, transitions across areas, and keeps zero clones', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(state.player.avatarId, 'green');
  assert.equal(state.areaId, 'greens_living_room');

  // Playing as Green in Living Room: Blue is present, Green NPC is NOT present
  assert.ok(state.npcs.some((n) => n.id === 'blue'));
  assert.equal(state.npcs.some((n) => n.id === 'green'), false);

  const greenHud = buildExplorationHudSnapshot(state);
  assert.equal(greenHud.activeAvatarId, 'green');
  assert.equal(greenHud.activeAvatarName, 'Green');
  assert.equal(greenHud.characterLocations.green.locationLabel, "Green's House");
  assert.equal(greenHud.characterLocations.orange.locationLabel, 'The Arcade');
  assert.equal(greenHud.characterLocations.red.locationLabel, 'Sandy Desert');

  // Walk Green slightly right so Green has a distinct saved coordinate
  for (let i = 0; i < 20; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  const greenLeftX = state.player.x;
  assert.ok(greenLeftX > 500, 'Green should advance right before switching away');

  // Open switcher -> movement pauses until swap or close
  openCharacterSwitcher(state);
  assert.equal(state.characterSwitcherOpen, true);
  for (let i = 0; i < 15; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, greenLeftX, 'player movement must pause while character switcher is open');

  // 1. Switch from Green -> Blue (both in Living Room): triggers crisp transition banner & swaps to Blue's exact spot
  const blueNpcBefore = state.npcs.find((n) => n.id === 'blue');
  assert.ok(blueNpcBefore);
  const blueSpotX = blueNpcBefore.x;

  assert.equal(switchExplorationAvatar(state, 'blue'), true);
  assert.equal(state.characterSwitcherOpen, false);
  assert.ok(state.transition !== null, 'GTA V switch should initiate a crisp fade transition');
  assert.equal(
    buildExplorationHudSnapshot(state).transitionBanner?.text,
    "Switching to Blue — Green's House..."
  );

  // Step through the snappy 20-frame fade transition
  for (let i = 0; i < 25; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.transition, null);
  assert.equal(state.player.avatarId, 'blue');
  assert.equal(state.areaId, 'greens_living_room');
  assert.ok(Math.abs(state.player.x - blueSpotX) < 1.5, 'Blue should take control right where Blue was standing');
  assert.equal(state.npcs.some((n) => n.id === 'blue'), false, 'Blue NPC must disappear when playing as Blue');
  const greenNpc = state.npcs.find((n) => n.id === 'green');
  assert.ok(greenNpc, 'Green should remain in Living Room as an autonomous NPC');
  assert.ok(
    Math.abs(greenNpc.x - greenLeftX) < 55,
    'Green NPC should remain near the exact spot where Green was left'
  );

  // 2. Switch from Blue in Green's House -> Orange in The Arcade (cross-area GTA V transition!)
  assert.equal(switchExplorationAvatar(state, 'orange'), true);
  assert.equal(
    buildExplorationHudSnapshot(state).transitionBanner?.text,
    'Switching to Orange — The Arcade...'
  );
  for (let i = 0; i < 25; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.transition, null);
  assert.equal(state.player.avatarId, 'orange');
  assert.equal(state.areaId, 'the_arcade', 'switching to Orange must transition directly to The Arcade');
  assert.equal(state.player.x, COLOURITE_CAST.orange.anchorX);
  assert.equal(state.npcs.some((n) => n.id === 'orange'), false, 'zero duplicate Orange NPC in The Arcade');

  // Move Orange inside The Arcade and verify persistent coordinates save
  for (let i = 0; i < 24; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  const orangeMovedX = state.player.x;
  assert.ok(orangeMovedX > COLOURITE_CAST.orange.anchorX + 35);

  // Switching to already-active avatar returns false cleanly
  assert.equal(switchExplorationAvatar(state, 'orange'), false);

  // Closing switcher directly works cleanly
  openCharacterSwitcher(state);
  closeCharacterSwitcher(state);
  assert.equal(state.characterSwitcherOpen, false);

  // 3. Switch from Orange in The Arcade -> Blue -> returns directly to Green's Living Room at Blue's saved X!
  assert.equal(switchExplorationAvatar(state, 'blue'), true);
  for (let i = 0; i < 25; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.avatarId, 'blue');
  assert.equal(state.areaId, 'greens_living_room');
  assert.ok(Math.abs(state.player.x - blueSpotX) < 1.5);
  assert.equal(state.npcs.some((n) => n.id === 'blue'), false);
  assert.ok(state.npcs.some((n) => n.id === 'green'));

  // 4. Switch back to Orange -> returns directly to Orange's NEW moved position inside The Arcade!
  assert.equal(switchExplorationAvatar(state, 'orange'), true);
  for (let i = 0; i < 25; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.player.avatarId, 'orange');
  assert.equal(state.areaId, 'the_arcade');
  assert.ok(
    Math.abs(state.player.x - orangeMovedX) < 1.5,
    'switching back to Orange must restore Orange at his saved moved coordinates'
  );
  assert.equal(getNpcDefinitionsForArea('greens_house_upstairs', 'black').some((n) => n.id === 'black'), false);
});

test('Phase 6: Colourite NPCs pace safely within their local radius and turn to face nearby players', () => {
  const state = createExplorationState('turquoises_lab', 1280, 720, 'green');
  const turq = state.npcs.find((n) => n.id === 'turquoise');
  assert.ok(turq, 'Turquoise should spawn inside her Secret Lab');
  const def = COLOURITE_CAST.turquoise;
  const minX = def.anchorX - def.paceRadius - 1;
  const maxX = def.anchorX + def.paceRadius + 1;

  // Stand far away and simulate 360 frames so Turquoise paces locally
  state.player.x = 240;
  let movedDistance = 0;
  let prevX = turq.x;
  for (let i = 0; i < 360; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.ok(
      turq.x >= minX && turq.x <= maxX,
      `Turquoise X (${turq.x}) must stay within [${minX}, ${maxX}]`
    );
    movedDistance += Math.abs(turq.x - prevX);
    prevX = turq.x;
  }
  assert.ok(movedDistance > 10, 'Turquoise should gently pace within her lab workspace');

  // Approach Turquoise from the left -> she should stop pacing and face left (-1) toward Green
  state.player.x = turq.x - 85;
  for (let i = 0; i < 6; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(turq.facing, -1, 'NPC should turn left toward player approaching from left');
  assert.equal(state.nearbyNpcId, 'turquoise');

  // Move to her right -> she should turn right (+1)
  state.player.x = turq.x + 85;
  for (let i = 0; i < 6; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(turq.facing, 1, 'NPC should turn right toward player approaching from right');
});

test('Phase 6: Speaker-aware canon dialogue opens via E, pauses movement, branches per active fighter, and advances to close', () => {
  // 1. Living Room: Green talks to Blue via E press
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blueNpc = state.npcs.find((n) => n.id === 'blue');
  assert.ok(blueNpc);
  state.player.x = blueNpc.x - 60;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyNpcId, 'blue');
  const promptHud = buildExplorationHudSnapshot(state);
  assert.equal(promptHud.nearbyInteractable?.isNpc, true);
  assert.equal(promptHud.nearbyInteractable?.promptText, 'Talk to Blue');

  // Press E to open Blue's dialogue
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.activeDialogue !== null);
  assert.equal(state.activeDialogue.npcId, 'blue');
  assert.equal(state.activeDialogue.canSwap, true);
  assert.equal(state.activeDialogue.canSpar, true);
  assert.equal(state.activeDialogue.lineIndex, 0);
  assert.deepEqual(
    state.activeDialogue.lines,
    resolveNpcDialogueLines('blue', 'green')
  );

  // Movement must stay paused while talking
  const talkingX = state.player.x;
  for (let i = 0; i < 15; i++) {
    stepExploration(state, makeInput({ left: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, talkingX);

  // Advance through every line until dialogue closes cleanly
  const totalLines = state.activeDialogue.lines.length;
  for (let i = 0; i < totalLines - 1; i++) {
    assert.equal(advanceActiveDialogue(state), true);
    assert.equal(state.activeDialogue?.lineIndex, i + 1);
  }
  assert.equal(advanceActiveDialogue(state), false);
  assert.equal(state.activeDialogue, null);

  // 2. Speaker-aware override: Black talking to Rose on 2nd Floor gets Black's canon lines
  const thirdFloorAsBlack = createExplorationState('greens_house_upstairs', 1280, 720, 'black');
  assert.equal(openNpcDialogue(thirdFloorAsBlack, 'rose'), true);
  assert.ok(thirdFloorAsBlack.activeDialogue);
  assert.equal(thirdFloorAsBlack.activeDialogue.canSwap, false);
  assert.equal(thirdFloorAsBlack.activeDialogue.canSpar, false);
  const blackRoseLines = thirdFloorAsBlack.activeDialogue.lines;
  const greenRoseLines = resolveNpcDialogueLines('rose', 'green');
  assert.notDeepEqual(
    blackRoseLines,
    greenRoseLines,
    'Rose should have distinct canon lines when speaking with Black versus Green'
  );
  closeActiveDialogue(thirdFloorAsBlack);
  assert.equal(thirdFloorAsBlack.activeDialogue, null);

  // 3. Speaker-aware override: Red talking to Brown on Neighbourhood Street gets Red's canon lines
  const redBrownLines = resolveNpcDialogueLines('brown', 'red');
  const blueBrownLines = resolveNpcDialogueLines('brown', 'blue');
  assert.notDeepEqual(
    redBrownLines,
    blueBrownLines,
    'Brown should react differently when Red visits Oak Lane'
  );
});

test('Phase 6 Polish: Every playable Colourite has a distinct personality-driven idle pose (only Green uses hands-on-hips)', async () => {
  const { evaluateExplorationLocomotionRig } = await import('../engine/renderer');
  const { FIGHTERS } = await import('../engine/fighters');

  const ids = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;
  const poses = Object.fromEntries(
    ids.map((id) => {
      const cfg = FIGHTERS[id];
      const rig = evaluateExplorationLocomotionRig(
        {
          id,
          scale: 1.35,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          facing: 1,
          grounded: true,
          actionState: 'idle',
          walkCycle: 0,
          moveSpeedRatio: 0,
          sprintBlend: 0,
          doubleJumpCueFrames: 0,
          squashX: 1,
          squashY: 1,
          frameCount: 14,
          shadowSurfaceY: 0,
        },
        cfg.heightScale,
        22.5,
        cfg.hollowHead
      );
      return [id, rig];
    })
  );

  // Green keeps his signature wide elbows + hands resting on hips
  assert.ok(
    poses.green.frontElbowX > poses.green.hipX + 8 &&
      poses.green.backElbowX < poses.green.hipX - 8,
    'Green should retain his signature hands-on-hips silhouette'
  );

  // Non-Green fighters must NOT reuse Green's wide hands-on-hips pose
  for (const other of ['blue', 'black', 'orange', 'red', 'white'] as const) {
    const diff =
      Math.abs(poses[other].frontHandX - poses.green.frontHandX) +
      Math.abs(poses[other].frontElbowX - poses.green.frontElbowX) +
      Math.abs(poses[other].frontHandY - poses.green.frontHandY);
    assert.ok(
      diff > 6,
      `${other} idle arm pose must differ distinctly from Green's hands-on-hips stance (diff=${diff.toFixed(2)})`
    );
  }

  // Distinct personality cues:
  // - Black slouches slightly backward vs Red leaning aggressively forward
  assert.ok(poses.black.shoulderX < poses.red.shoulderX, 'Black should slouch back compared to battle-ready Red');
  // - White holds both hands poised behind his back (negative hand X relative to shoulder)
  assert.ok(
    poses.white.frontHandX < poses.white.shoulderX && poses.white.backHandX < poses.white.shoulderX,
    'White should hold his hands calmly behind his back'
  );
  // - Orange bounces vertically while standing still across frames
  const orangeF0 = evaluateExplorationLocomotionRig(
    {
      id: 'orange',
      scale: 1.35,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      actionState: 'idle',
      walkCycle: 0,
      moveSpeedRatio: 0,
      sprintBlend: 0,
      doubleJumpCueFrames: 0,
      squashX: 1,
      squashY: 1,
      frameCount: 0,
      shadowSurfaceY: 0,
    },
    FIGHTERS.orange.heightScale,
    22.5,
    false
  );
  const orangeF15 = evaluateExplorationLocomotionRig(
    {
      id: 'orange',
      scale: 1.35,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      actionState: 'idle',
      walkCycle: 0,
      moveSpeedRatio: 0,
      sprintBlend: 0,
      doubleJumpCueFrames: 0,
      squashX: 1,
      squashY: 1,
      frameCount: 15,
      shadowSurfaceY: 0,
    },
    FIGHTERS.orange.heightScale,
    22.5,
    false
  );
  assert.ok(
    Math.abs(orangeF15.hipY - orangeF0.hipY) > 1.2,
    'Orange should have a lively rhythmic bounce while standing still'
  );
});

test("Phase 6 Polish: Red's exploration head renders as a true transparent hollow ring without white interior fill", async () => {
  const { renderExplorationAvatar } = await import('../engine/renderer');

  const fillColors: string[] = [];
  const strokeColors: string[] = [];
  let currentFill = '';
  let currentStroke = '';

  const mockCtx = {
    get fillStyle() {
      return currentFill;
    },
    set fillStyle(val: string) {
      currentFill = val;
    },
    get strokeStyle() {
      return currentStroke;
    },
    set strokeStyle(val: string) {
      currentStroke = val;
    },
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    shadowBlur: 0,
    shadowColor: 'transparent',
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    roundRect() {},
    rect() {},
    fillRect() {},
    strokeRect() {},
    fill() {
      fillColors.push(String(currentFill).toUpperCase());
    },
    stroke() {
      strokeColors.push(String(currentStroke).toUpperCase());
    },
  } as unknown as CanvasRenderingContext2D;

  renderExplorationAvatar(mockCtx, {
    id: 'red',
    scale: 1.35,
    x: 400,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    actionState: 'idle',
    walkCycle: 0,
    moveSpeedRatio: 0,
    sprintBlend: 0,
    doubleJumpCueFrames: 0,
    squashX: 1,
    squashY: 1,
    frameCount: 10,
    shadowSurfaceY: 0,
  });

  assert.equal(
    fillColors.includes('#FFFFFF'),
    false,
    `Red's exploration head must NEVER fill with #FFFFFF (fills recorded: ${fillColors.join(', ')})`
  );
  assert.ok(
    strokeColors.some((c) => c === '#FF0000' || c === '#EF4444'),
    'Red should stroke his hollow red ring head cleanly'
  );
});

test('Phase 7: Random encounter registry includes 8+ canon events with zero overlap against static interactables, exits, or NPC anchors', () => {
  assert.ok(
    ALL_RANDOM_ENCOUNTER_IDS.length >= 8,
    `Expected at least 8 canon random encounters, found ${ALL_RANDOM_ENCOUNTER_IDS.length}`
  );

  const playableIds = PLAYABLE_EXPLORATION_FIGHTERS.map((f) => f.id);

  for (const id of ALL_RANDOM_ENCOUNTER_IDS) {
    const enc = RANDOM_ENCOUNTERS[id];
    const area = EXPLORATION_AREAS[enc.areaId];
    assert.ok(area, `Encounter ${id} must reference a valid area (${enc.areaId})`);
    assert.ok(
      enc.x > area.wallThickness + 80 && enc.x < area.worldWidth - area.wallThickness - 80,
      `Encounter ${id} x=${enc.x} must be cleanly inside ${enc.areaId} walls`
    );
    assert.ok(enc.choices.length >= 2, `Encounter ${id} must offer at least 2 choices`);

    for (const fighterId of playableIds) {
      assert.ok(
        resolveEncounterIntro(enc, fighterId).length > 15,
        `Encounter ${id} must resolve a meaningful intro for ${fighterId}`
      );
    }

    // Ensure zero overlap with static interactables
    for (const obj of area.interactables) {
      const dist = Math.abs(enc.x - obj.x);
      assert.ok(
        dist >= 140,
        `Encounter ${id} (x=${enc.x}) is too close (${dist}px) to interactable ${obj.id} (x=${obj.x}) in ${enc.areaId}`
      );
    }

    // Ensure zero overlap with area exits/doorways
    for (const ex of area.exits) {
      const exCenter = ex.x + ex.width * 0.5;
      const dist = Math.abs(enc.x - exCenter);
      assert.ok(
        dist >= 140,
        `Encounter ${id} (x=${enc.x}) is too close (${dist}px) to exit ${ex.id} (center=${exCenter}) in ${enc.areaId}`
      );
    }

    // Ensure zero overlap with NPC patrol zones in the same area
    for (const npcId of ALL_COLOURITE_IDS) {
      const npc = COLOURITE_CAST[npcId];
      if (npc.areaId !== enc.areaId) continue;
      const patrolDist = Math.abs(enc.x - npc.anchorX) - npc.paceRadius;
      assert.ok(
        patrolDist >= 140,
        `Encounter ${id} (x=${enc.x}) overlaps NPC ${npcId} patrol zone (anchor=${npc.anchorX}, radius=${npc.paceRadius}) in ${enc.areaId}`
      );
    }
  }
});

test('Phase 7: Deterministic encounter spawning, cooldown enforcement, area isolation, and non-interruption during dialogue', () => {
  // 1. Ineligible residential room never spawns random encounters
  const home = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(trySpawnAreaEncounter(home, true), false);
  for (let i = 0; i < 120; i++) {
    stepExploration(home, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(home.activeEncounter, null);

  // 2. Deterministic seeded spawns in an eligible public area produce identical results
  const streetA = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  const streetB = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  streetA.encounterRngSeed = 424242;
  streetB.encounterRngSeed = 424242;
  assert.equal(trySpawnAreaEncounter(streetA, true), true);
  assert.equal(trySpawnAreaEncounter(streetB, true), true);
  assert.equal(streetA.activeEncounter?.id, streetB.activeEncounter?.id);
  assert.equal(streetA.activeEncounter?.areaId, 'neighbourhood_street');

  // 3. Cooldown prevents back-to-back encounter spam
  streetA.activeEncounter = null;
  streetA.encounterCooldownFrames = ENCOUNTER_CONSTANTS.postResolveCooldownFrames;
  assert.equal(
    trySpawnAreaEncounter(streetA, false),
    false,
    'Cooldown must block spontaneous encounter spawns'
  );

  // 4. Active NPC dialogue prevents encounters from interrupting conversations
  const streetC = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  assert.equal(openNpcDialogue(streetC, 'silver'), true);
  assert.equal(trySpawnAreaEncounter(streetC, true), false);
  closeActiveDialogue(streetC);
  assert.equal(trySpawnAreaEncounter(streetC, true), true);
});

test('Phase 7: Character-aware encounter dialogue and outcome branching react uniquely across playable fighters', () => {
  const sweep = RANDOM_ENCOUNTERS.hallway_contraband_sweep;
  const greenIntro = resolveEncounterIntro(sweep, 'green');
  const blueIntro = resolveEncounterIntro(sweep, 'blue');
  const blackIntro = resolveEncounterIntro(sweep, 'black');
  const orangeIntro = resolveEncounterIntro(sweep, 'orange');

  assert.notEqual(greenIntro, blueIntro);
  assert.notEqual(greenIntro, blackIntro);
  assert.notEqual(blueIntro, orangeIntro);
  assert.match(greenIntro, /Green/i, 'Judge Teal must immediately accuse Green of skipping');
  assert.match(blueIntro, /Green/i, 'Judge Teal must question Blue about Green');

  const greenOutcome = resolveEncounterChoiceOutcome(sweep, 'cooperate_sweep', 'green');
  const blackOutcome = resolveEncounterChoiceOutcome(sweep, 'cooperate_sweep', 'black');
  assert.ok(greenOutcome && blackOutcome);
  assert.notEqual(greenOutcome.text, blackOutcome.text);

  const busDelay = RANDOM_ENCOUNTERS.route16_bus_delay;
  const blueBusOutcome = resolveEncounterChoiceOutcome(busDelay, 'organize_queue', 'blue');
  const blackBusOutcome = resolveEncounterChoiceOutcome(busDelay, 'sarcastic_quip', 'black');
  assert.ok(blueBusOutcome && blackBusOutcome);
  assert.notEqual(blueBusOutcome.text, blackBusOutcome.text);
});

test('Phase 7: Engaging, resolving, ignoring/timeout despawn, area exit cleanup, and GTA V character switch cleanup', () => {
  const state = createExplorationState('sandy_desert', 1280, 720, 'blue');
  assert.equal(spawnSpecificEncounter(state, 'loose_potion_containment'), true);
  assert.ok(state.activeEncounter);
  const hudAlert = buildExplorationHudSnapshot(state).encounterAlert;
  assert.ok(hudAlert, 'Spawned encounter should surface a brief HUD alert banner');
  assert.equal(hudAlert.id, 'loose_potion_containment');

  // Walk player next to the loose potion and engage with E
  state.player.x = RANDOM_ENCOUNTERS.loose_potion_containment.x - 45;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.nearbyEncounterId, 'loose_potion_containment');
  assert.equal(buildExplorationHudSnapshot(state).nearbyInteractable?.isEncounter, true);

  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(state.activeEncounter?.engaged, true);
  assert.ok(buildExplorationHudSnapshot(state).activeEncounterModal);

  // Movement stays paused while encounter modal is open
  const lockedX = state.player.x;
  for (let i = 0; i < 12; i++) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, lockedX);

  // Pick a choice -> resolves with Blue's custom outcome text
  const choiceRes = selectEncounterChoice(state, 'stabilize_vial');
  assert.equal(choiceRes.kind, 'resolved');
  assert.equal(state.activeEncounter?.resolved, true);
  assert.match(state.activeEncounter?.resolvedOutcome?.text ?? '', /Blue/i);

  // Closing resolved modal clears the event and sets cooldown
  closeActiveEncounterModal(state);
  assert.equal(state.activeEncounter, null);
  assert.equal(state.encounterCooldownFrames, ENCOUNTER_CONSTANTS.postResolveCooldownFrames);
  assert.ok(state.completedEncounterIds.includes('loose_potion_containment'));

  // Ignored encounter despawns cleanly when timer runs out
  assert.equal(spawnSpecificEncounter(state, 'loose_potion_containment'), true);
  const respawnedEnc = state.activeEncounter as ReturnType<
    typeof createExplorationState
  >['activeEncounter'];
  assert.ok(respawnedEnc);
  respawnedEnc.remainingFrames = 2;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.activeEncounter, null);
  assert.equal(state.encounterCooldownFrames, ENCOUNTER_CONSTANTS.postTimeoutCooldownFrames);

  // GTA V-style character switch cleanly clears transient encounter in old area
  assert.equal(spawnSpecificEncounter(state, 'desert_duel_ambush'), true);
  assert.equal(switchExplorationAvatar(state, 'orange'), true);
  assert.equal(state.activeEncounter, null);
  for (let i = 0; i < 25; i++) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.areaId, 'the_arcade');
  assert.equal(state.activeEncounter, null);
});

test('Phase 7: Combat-capable encounters launch Quick Spar with non-mirror opponent and canon arena theme', () => {
  // 1. Brick Yard Challenge as Green -> spars Black in brick_yard
  const school = createExplorationState('school_grounds', 1280, 720, 'green');
  assert.equal(spawnSpecificEncounter(school, 'brick_yard_challenge'), true);
  school.player.x = RANDOM_ENCOUNTERS.brick_yard_challenge.x - 40;
  stepExploration(school, makeInput({ interactPressed: true }), 1280, 720);
  const brickSpar = selectEncounterChoice(school, 'accept_spar');
  assert.equal(brickSpar.kind, 'spar');
  assert.equal(brickSpar.opponentId, 'black');
  assert.equal(brickSpar.arenaTheme, 'brick_yard');
  assert.equal(school.activeEncounter, null);
  assert.equal(school.encounterCooldownFrames, ENCOUNTER_CONSTANTS.postResolveCooldownFrames);

  // 2. Desert Duel Ambush as Green -> spars Red in sandy_desert
  const desertAsGreen = createExplorationState('sandy_desert', 1280, 720, 'green');
  assert.equal(spawnSpecificEncounter(desertAsGreen, 'desert_duel_ambush'), true);
  desertAsGreen.player.x = RANDOM_ENCOUNTERS.desert_duel_ambush.x - 40;
  stepExploration(desertAsGreen, makeInput({ interactPressed: true }), 1280, 720);
  const redSpar = selectEncounterChoice(desertAsGreen, 'accept_desert_spar');
  assert.equal(redSpar.kind, 'spar');
  assert.equal(redSpar.opponentId, 'red');
  assert.equal(redSpar.arenaTheme, 'sandy_desert');

  // 3. Desert Duel Ambush as Red -> falls back to White so Red never fights a mirror clone
  const desertAsRed = createExplorationState('sandy_desert', 1280, 720, 'red');
  assert.equal(spawnSpecificEncounter(desertAsRed, 'desert_duel_ambush'), true);
  desertAsRed.player.x = RANDOM_ENCOUNTERS.desert_duel_ambush.x - 40;
  stepExploration(desertAsRed, makeInput({ interactPressed: true }), 1280, 720);
  const whiteSpar = selectEncounterChoice(desertAsRed, 'accept_desert_spar');
  assert.equal(whiteSpar.kind, 'spar');
  assert.equal(whiteSpar.opponentId, 'white');
  assert.equal(whiteSpar.arenaTheme, 'sandy_desert');

  // 4. Arcade High-Score Dispute as Orange -> falls back to Black in the_arcade
  const townAsOrange = createExplorationState('town_centre', 1280, 720, 'orange');
  assert.equal(spawnSpecificEncounter(townAsOrange, 'arcade_highscore_dispute'), true);
  townAsOrange.player.x = RANDOM_ENCOUNTERS.arcade_highscore_dispute.x - 40;
  stepExploration(townAsOrange, makeInput({ interactPressed: true }), 1280, 720);
  const arcadeSpar = selectEncounterChoice(townAsOrange, 'settle_with_spar');
  assert.equal(arcadeSpar.kind, 'spar');
  assert.equal(arcadeSpar.opponentId, 'black');
  assert.equal(arcadeSpar.arenaTheme, 'the_arcade');
});

test('Finalisation Audit: all 40 registered areas are physically reachable, returnable, and have safe non-overlapping spawns and NPC patrol clearance', () => {
  const areaIds = Object.keys(EXPLORATION_AREAS);
  assert.equal(areaIds.length, 40, 'Expected exactly 40 registered Free Roam areas');

  const halfW = EXPLORATION_PHYSICS.playerWidth * 0.5;
  const playerH = EXPLORATION_PHYSICS.playerHeight;

  // Build directed physical transition graph
  const adj = new Map<string, Set<string>>();
  for (const id of areaIds) adj.set(id, new Set());
  for (const area of Object.values(EXPLORATION_AREAS)) {
    for (const obj of area.interactables) {
      if (obj.actionKind === 'transition' && obj.targetAreaId) {
        adj.get(area.id)!.add(obj.targetAreaId);
      }
    }
  }

  // Forward reachability from greens_living_room
  const visited = new Set<string>(['greens_living_room']);
  const queue = ['greens_living_room'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  assert.equal(
    visited.size,
    areaIds.length,
    `Unreachable areas: ${areaIds.filter((id) => !visited.has(id)).join(', ')}`
  );

  // Reverse reachability back to greens_living_room
  for (const startId of areaIds) {
    const seen = new Set<string>([startId]);
    const q = [startId];
    let reachedHome = false;
    while (q.length > 0) {
      const cur = q.shift()!;
      if (cur === 'greens_living_room') {
        reachedHome = true;
        break;
      }
      for (const next of adj.get(cur) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          q.push(next);
        }
      }
    }
    assert.ok(reachedHome, `Area ${startId} has no physical return path to greens_living_room`);
  }

  const assertSafePoint = (label: string, areaId: keyof typeof EXPLORATION_AREAS, x: number, y: number) => {
    const area = EXPLORATION_AREAS[areaId];
    const minX = area.wallThickness + halfW;
    const maxX = area.worldWidth - area.wallThickness - halfW;
    assert.ok(x >= minX && x <= maxX, `${label} x=${x} outside [${minX}, ${maxX}] in ${areaId}`);
    for (const s of area.solids) {
      if (s.type !== 'solid') continue;
      const overlaps =
        x + halfW > s.x &&
        x - halfW < s.x + s.width &&
        y > s.y &&
        y - playerH < s.y + s.height;
      assert.equal(overlaps, false, `${label} overlaps solid collider ${s.id} in ${areaId}`);
    }
  };

  for (const area of Object.values(EXPLORATION_AREAS)) {
    assertSafePoint(`${area.id}.spawn`, area.id, area.spawn.x, area.spawn.y);
    for (const obj of area.interactables) {
      if (obj.actionKind === 'transition' && obj.targetAreaId) {
        const target = EXPLORATION_AREAS[obj.targetAreaId];
        assertSafePoint(
          `${area.id}.${obj.id}->${target.id}`,
          target.id,
          obj.targetSpawn?.x ?? target.spawn.x,
          obj.targetSpawn?.y ?? target.spawn.y
        );
      }
    }
  }

  for (const stop of [...FAST_TRAVEL_DESTINATIONS, ...BUS_ROUTE_DESTINATIONS]) {
    assertSafePoint(`transit.${stop.id}`, stop.areaId, stop.spawn.x, stop.spawn.y);
  }

  // Every NPC's patrol zone clears walls, solids, and nearby static interactables
  for (const c of Object.values(COLOURITE_CAST)) {
    const area = EXPLORATION_AREAS[c.areaId];
    const left = c.anchorX - c.paceRadius;
    const right = c.anchorX + c.paceRadius;
    assert.ok(
      left >= area.wallThickness + halfW && right <= area.worldWidth - area.wallThickness - halfW,
      `NPC ${c.id} patrol [${left}, ${right}] exceeds walls in ${area.id}`
    );
    for (const obj of area.interactables) {
      const oy = obj.anchorY ?? 0;
      if (Math.abs(oy - c.anchorY) < 80) {
        const minGap = Math.max(0, Math.abs(obj.x - c.anchorX) - c.paceRadius);
        assert.ok(
          minGap >= 80,
          `NPC ${c.id} patrol (${c.anchorX}±${c.paceRadius}) competes with ${area.id}.${obj.id}@${obj.x} (gap=${minGap})`
        );
      }
    }
  }
});

test('Finalisation Fix: airborne character switching snaps saved location to supporting surface and NPC pacing clamps against solid furniture', () => {
  // 1. Jumping mid-air and switching away must never leave a floating saved coordinate
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.player.x = 470;
  state.player.y = -118;
  state.player.grounded = false;
  assert.equal(switchExplorationAvatar(state, 'blue'), true);
  assert.equal(
    state.characterLocations.green.y,
    0,
    'Airborne Green should snap cleanly to floorY=0 when saved during character switch'
  );
  for (let i = 0; i < 25; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  const greenNpc = state.npcs.find((n) => n.id === 'green');
  assert.ok(greenNpc);
  assert.equal(greenNpc.y, 0, 'Spawned Green NPC must stand on the floor, not float in mid-air');

  // 2. Parking Green right beside solid chess_table (x=1030..1200) and switching away must clamp pacing
  const state2 = createExplorationState('greens_living_room', 1280, 720, 'green');
  const chessTable = state2.area.solids.find((s) => s.id === 'chess_table');
  assert.ok(chessTable);
  state2.player.x = chessTable.x - EXPLORATION_PHYSICS.playerWidth * 0.5 - 6;
  state2.player.y = 0;
  state2.player.grounded = true;
  assert.equal(switchExplorationAvatar(state2, 'blue'), true);
  for (let i = 0; i < 25; i++) stepExploration(state2, EMPTY_EXPLORATION_INPUT, 1280, 720);
  // Move Blue far away so Green NPC resumes autonomous pacing
  state2.player.x = 300;
  const parkedGreen = state2.npcs.find((n) => n.id === 'green');
  assert.ok(parkedGreen);
  parkedGreen.pauseFrames = 0;
  parkedGreen.paceDir = 1;
  for (let i = 0; i < 180; i++) {
    stepExploration(state2, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.ok(
      parkedGreen.x + EXPLORATION_PHYSICS.playerWidth * 0.5 <= chessTable.x + 0.5,
      `Green NPC (x=${parkedGreen.x}) must never pace into solid chess_table (x=${chessTable.x})`
    );
  }
});

test('Finalisation Fix: Desert Duel Ambush displays White as speaker and outcome speaker when playing as Red', () => {
  // Playing as Red -> White steps out and speaks
  const desertAsRed = createExplorationState('sandy_desert', 1280, 720, 'red');
  assert.equal(spawnSpecificEncounter(desertAsRed, 'desert_duel_ambush'), true);
  desertAsRed.player.x = RANDOM_ENCOUNTERS.desert_duel_ambush.x - 40;
  stepExploration(desertAsRed, makeInput({ interactPressed: true }), 1280, 720);

  const modalAsRed = buildExplorationHudSnapshot(desertAsRed).activeEncounterModal;
  assert.ok(modalAsRed);
  assert.equal(modalAsRed.speakerName, 'White');
  assert.equal(modalAsRed.speakerRole, 'Crafty Mastermind');
  assert.equal(modalAsRed.speakerColor, '#E2E8F0');

  const res = selectEncounterChoice(desertAsRed, 'brush_off_ambush');
  assert.equal(res.kind, 'resolved');
  assert.equal(desertAsRed.activeEncounter?.resolvedOutcome?.speakerName, 'White');

  // Playing as Green -> Red remains the speaker
  const desertAsGreen = createExplorationState('sandy_desert', 1280, 720, 'green');
  assert.equal(spawnSpecificEncounter(desertAsGreen, 'desert_duel_ambush'), true);
  desertAsGreen.player.x = RANDOM_ENCOUNTERS.desert_duel_ambush.x - 40;
  stepExploration(desertAsGreen, makeInput({ interactPressed: true }), 1280, 720);
  const modalAsGreen = buildExplorationHudSnapshot(desertAsGreen).activeEncounterModal;
  assert.equal(modalAsGreen?.speakerName, 'Red');
});

test('Finalisation Fix: canon notice consistency and British English spelling across Free Roam text', () => {
  // Orange is Year 7 at COLOURS High School (consistent with noticeboard & detention sweep)
  const blueOrangeLines = resolveNpcDialogueLines('orange', 'blue');
  assert.ok(
    blueOrangeLines.some((l) => l.text.includes('Year 7 revision')),
    'Blue should reference Year 7 revision for Orange'
  );

  // Brown's House notice must not claim Brown is out for the afternoon while Brown stands outside
  const brownsSign = EXPLORATION_AREAS.neighbourhood_street.interactables.find(
    (i) => i.id === 'browns_house_sign'
  );
  assert.ok(brownsSign?.noticeBody);
  assert.equal(brownsSign.noticeBody.includes('clearly out for the afternoon'), false);

  // No stray US spellings in user-facing notices, dialogue, or encounter copy
  const usRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|tires)\b/i;
  for (const area of Object.values(EXPLORATION_AREAS)) {
    for (const s of area.solids) {
      assert.equal(usRegex.test(s.label), false, `US spelling in collider label ${area.id}.${s.id}: ${s.label}`);
    }
    for (const o of area.interactables) {
      assert.equal(usRegex.test(o.noticeBody ?? ''), false, `US spelling in notice ${area.id}.${o.id}`);
    }
  }
  for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
    assert.equal(usRegex.test(enc.defaultIntro), false, `US spelling in ${enc.id} defaultIntro`);
    for (const [k, v] of Object.entries(enc.characterIntros)) {
      assert.equal(usRegex.test(v ?? ''), false, `US spelling in ${enc.id}.intro.${k}`);
    }
    for (const ch of enc.choices) {
      assert.equal(usRegex.test(ch.outcomeTitle), false, `US spelling in ${enc.id}.${ch.id}.outcomeTitle`);
      assert.equal(usRegex.test(ch.outcomeText), false, `US spelling in ${enc.id}.${ch.id}.outcomeText`);
      for (const [k, v] of Object.entries(ch.characterOutcomes ?? {})) {
        assert.equal(usRegex.test(v ?? ''), false, `US spelling in ${enc.id}.${ch.id}.${k}`);
      }
    }
  }
});

test('Phase 8: The Spectrum Leak Act I registry, 18-mission roadmap, side relays, and British English spelling are valid', () => {
  assert.equal(ACT_1_MISSIONS.length, 6);
  assert.equal(ACT_2_MISSIONS.length, 6);
  assert.equal(ACT_3_MISSIONS.length, 6);
  assert.equal(ALL_STORY_MISSIONS.length, 30);
  assert.equal(UPCOMING_STORY_ROADMAP.length, 0);
  assert.equal(ALL_STORY_MISSIONS.length + UPCOMING_STORY_ROADMAP.length, TOTAL_CAMPAIGN_MISSIONS);
  assert.equal(ACT_1_SIDE_MISSIONS.length, 3);
  assert.equal(ACT_2_SIDE_MISSIONS.length, 3);
  assert.equal(ALL_STORY_SIDE_MISSIONS.length, 6);

  const usRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|tires)\b/i;

  for (let i = 0; i < ACT_1_MISSIONS.length; i++) {
    const m = ACT_1_MISSIONS[i];
    assert.equal(m.missionNumber, i + 1);
    assert.equal(getStoryMissionByNumber(i + 1)?.id, m.id);
    assert.equal(getStoryMissionById(m.id)?.id, m.id);
    assert.ok(EXPLORATION_AREAS[m.startAreaId], `start area ${m.startAreaId} must exist`);
    assert.ok(m.openingScene.beats.length >= 3, `${m.id} opening scene must have >= 3 beats`);
    assert.ok(m.steps.length >= 1, `${m.id} must have >= 1 gameplay step`);
    const act1CombatIds = new Set([
      'm1_rent_day_static_shock',
      'm3_uncalibrated_test',
      'm5_not_my_problem',
      'm6_power_surge_dunes',
    ]);
    assert.equal(
      m.steps.some((st) => Boolean(st.triggersSpar)),
      act1CombatIds.has(m.id),
      `${m.id} combat status must match the Act I pacing pass`
    );

    const allScenes = [
      m.openingScene,
      ...m.steps.flatMap((st) => [st.scene, st.postSparScene].filter(Boolean)),
    ];
    for (const sc of allScenes) {
      if (!sc) continue;
      assert.ok(sc.actors.length >= 1, `${sc.id} must stage at least 1 actor`);
      for (const beat of sc.beats) {
        assert.equal(usRegex.test(beat.line), false, `US spelling in ${sc.id} beat line: ${beat.line}`);
        assert.equal(
          usRegex.test(beat.stageDirection),
          false,
          `US spelling in ${sc.id} stageDirection: ${beat.stageDirection}`
        );
      }
    }

    for (const st of m.steps) {
      const area = EXPLORATION_AREAS[st.areaId];
      assert.ok(area, `step ${st.id} area ${st.areaId} must exist`);
      assert.ok(
        st.x > area.wallThickness && st.x < area.worldWidth - area.wallThickness,
        `step ${st.id} x=${st.x} must sit inside ${st.areaId} bounds`
      );
    }
  }

  for (const relay of ACT_1_SIDE_MISSIONS) {
    const area = EXPLORATION_AREAS[relay.areaId];
    assert.ok(area, `relay ${relay.id} area ${relay.areaId} must exist`);
    assert.ok(relay.x > area.wallThickness && relay.x < area.worldWidth - area.wallThickness);
    for (const beat of relay.scene.beats) {
      assert.equal(usRegex.test(beat.line), false, `US spelling in relay ${relay.id}: ${beat.line}`);
    }
  }
});

test('Phase 8: All 6 Act I missions play end-to-end with stage acting, camera zoom, letterbox bars, Mission 5 boss spar, and Act I completion', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);

  // Mission Journal opens/closes cleanly and pauses movement
  assert.equal(openStoryJournal(state), true);
  assert.equal(state.story.journalOpen, true);
  const startX = state.player.x;
  for (let i = 0; i < 10; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  assert.equal(state.player.x, startX, 'movement must pause while Mission Journal is open');
  closeStoryJournal(state);
  assert.equal(state.story.journalOpen, false);

  for (let mIdx = 0; mIdx < ACT_1_MISSIONS.length; mIdx++) {
    const mission = ACT_1_MISSIONS[mIdx];
    assert.equal(
      beginStoryMission(state, mission.id, {
        immediate: true,
        viewportWidth: 1280,
        viewportHeight: 720,
      }),
      true
    );
    assert.equal(state.player.avatarId, mission.leadFighterId);
    assert.equal(state.areaId, mission.startAreaId);
    assert.ok(state.story.activeScene, `${mission.id} must start its opening Story Theater scene`);

    // Stepping during an active Story Theater scene smoothly zooms the camera and raises cinema letterbox bars
    for (let i = 0; i < 20; i++) {
      stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    }
    assert.ok(
      state.camera.zoom > 1.1,
      `${mission.id} Story Theater should zoom camera in (got ${state.camera.zoom})`
    );
    assert.ok(
      state.story.letterboxAlpha > 0.7,
      `${mission.id} Story Theater should raise cinema letterbox bars (got ${state.story.letterboxAlpha})`
    );

    // Toggle Auto-Advance works cleanly
    const prevAuto = state.story.activeScene.autoAdvance;
    assert.equal(toggleStorySceneAutoAdvance(state), !prevAuto);
    assert.equal(toggleStorySceneAutoAdvance(state), prevAuto);

    // Advance through the opening scene beat-by-beat
    let safety = 0;
    while (state.story.activeScene && safety < 25) {
      advanceStorySceneBeat(state);
      safety++;
    }
    assert.equal(state.story.activeScene, null, `${mission.id} opening scene must finish cleanly`);

    // Complete every step in the mission
    for (let sIdx = 0; sIdx < mission.steps.length; sIdx++) {
      const stepDef = mission.steps[sIdx];
      // Move player directly to the step's area & waypoint X
      if (state.areaId !== stepDef.areaId) {
        const targetArea = EXPLORATION_AREAS[stepDef.areaId];
        state.areaId = stepDef.areaId;
        state.area = targetArea;
        state.player.y = 0;
        state.player.vy = 0;
        state.player.grounded = true;
      }
      state.player.x = stepDef.x;
      stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);

      const hudNear = buildExplorationHudSnapshot(state);
      assert.equal(
        hudNear.nearbyInteractable?.isStory,
        true,
        `${mission.id} step ${stepDef.id} should surface as the active Story waypoint prompt`
      );

      // Press E to trigger the step's Story Theater scene
      stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
      assert.ok(state.story.activeScene, `${stepDef.id} must launch its Story Theater scene`);

      // Skip scene to reach either next step or Story Spar trigger
      skipActiveStoryScene(state);

      if (stepDef.triggersSpar) {
        const reqSpar = consumeRequestedStorySpar(state);
        assert.ok(reqSpar, `${mission.id} step ${stepDef.id} must queue a Story Mission Spar`);
        assert.equal(reqSpar.spec.opponentId, stepDef.triggersSpar.opponentId);
        if (mission.id === 'm5_not_my_problem') {
          assert.equal(reqSpar.spec.isBoss, true, 'Mission 5 must launch the Overcharged Red Boss Duel');
          assert.equal(reqSpar.spec.bossTitle, 'OVERCHARGED RED');
        }

        // First test losing/aborting a spar does NOT complete the mission (re-triggerable cleanly)
        resolvePendingStorySpar(state, false);
        assert.equal(
          state.story.completedMissionIds.includes(mission.id),
          false,
          `${mission.id} must not complete if the player loses/backs out of the Story Duel`
        );

        // Re-trigger and WIN the Story Duel -> launches post-spar scene -> completes mission!
        stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
        skipActiveStoryScene(state);
        const retrySpar = consumeRequestedStorySpar(state);
        assert.ok(retrySpar);
        resolvePendingStorySpar(state, true);
        assert.ok(state.story.activeScene, `${mission.id} must play its post-spar Story Theater scene on win`);
        skipActiveStoryScene(state);
      }
    }

    assert.equal(
      state.story.completedMissionIds.includes(mission.id),
      true,
      `${mission.id} must be marked completed after finishing all steps`
    );
  }

  assert.equal(state.story.completedMissionIds.length, 6);
  assert.equal(state.story.act1Completed, true, 'Completing Mission 6 must unlock Act I Complete');
  assert.equal(state.story.activeMissionId, null);

  const finalHud = buildExplorationHudSnapshot(state);
  assert.equal(finalHud.story.act1Completed, true);
  assert.equal(finalHud.story.completedMissionIds.length, 6);
});

test('Phase 8: All 3 Turquoise Stabiliser Relay side missions calibrate cleanly via E and persist completion', () => {
  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  resetExplorationStoryProgress(state);

  for (const relay of ACT_1_SIDE_MISSIONS) {
    state.areaId = relay.areaId;
    state.area = EXPLORATION_AREAS[relay.areaId];
    state.player.x = relay.x;
    state.player.y = 0;
    state.player.grounded = true;
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);

    const hud = buildExplorationHudSnapshot(state);
    assert.equal(hud.nearbyInteractable?.isStory, true);
    assert.ok(hud.nearbyInteractable?.label.includes('Stabiliser'));

    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.ok(state.story.activeScene, `Relay ${relay.id} must open its Story Theater calibration scene`);
    skipActiveStoryScene(state);

    assert.equal(
      state.story.completedSideMissionIds.includes(relay.id),
      true,
      `Relay ${relay.id} must be recorded as calibrated`
    );

    // Re-checking proximity at the same relay no longer offers calibration
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.notEqual(
      buildExplorationHudSnapshot(state).nearbyInteractable?.id,
      `story_relay_${relay.id}`
    );
  }

  assert.equal(state.story.completedSideMissionIds.length, 3);
});

test('Phase 8: Random Encounters are cleanly suppressed during Story Theater scenes and inside active story-objective areas', () => {
  const state = createExplorationState('neighbourhood_street', 1280, 720, 'orange');
  resetExplorationStoryProgress(state);
  state.story.completedMissionIds = ['m1_rent_day_static_shock'];

  // Mission 2 Step 0 targets town_centre -> isAreaProtectedByStory must be true
  beginStoryMission(state, 'm2_dont_touch_glowing_thing', {
    immediate: true,
    viewportWidth: 1280,
    viewportHeight: 720,
  });
  assert.equal(
    isAreaProtectedByStory(
      'neighbourhood_street',
      state.story.activeMissionId,
      state.story.activeStepIndex,
      true
    ),
    true,
    'Active Story Theater scene must always suppress Random Encounters'
  );
  assert.equal(
    trySpawnAreaEncounter(state, true),
    false,
    'trySpawnAreaEncounter must refuse to spawn during Story Theater'
  );

  // Close opening scene: Mission 2 Step 0 targets its step area, so that area remains protected
  skipActiveStoryScene(state);
  const m2Step0Area = ACT_1_MISSIONS[1].steps[0].areaId;
  state.areaId = m2Step0Area;
  state.area = EXPLORATION_AREAS[m2Step0Area];
  assert.equal(
    isAreaProtectedByStory(
      m2Step0Area,
      state.story.activeMissionId,
      state.story.activeStepIndex,
      false
    ),
    true
  );
  assert.equal(
    trySpawnAreaEncounter(state, true),
    false,
    'trySpawnAreaEncounter must suppress encounters in an area with an active story objective'
  );

  // An unrelated area (sandy_desert) is NOT protected while Mission 2 Step 0 is in neighbourhood_street
  assert.equal(
    isAreaProtectedByStory(
      'sandy_desert',
      state.story.activeMissionId,
      state.story.activeStepIndex,
      false
    ),
    false
  );
  const desert = createExplorationState('sandy_desert', 1280, 720, 'green');
  desert.story.activeMissionId = state.story.activeMissionId;
  desert.story.activeStepIndex = state.story.activeStepIndex;
  desert.encounterCooldownFrames = 0;
  assert.equal(
    trySpawnAreaEncounter(desert, true),
    true,
    'Random Encounters must still spawn normally in unprotected areas'
  );
});

test('Phase 8: Story progress saves/loads/resets via localStorage and Secret Classics Archive triggers preserve legacy routes', () => {
  // Mock window.localStorage in Node test runtime
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };

  try {
    resetStoryProgress();
    const initial = loadStoryProgress();
    assert.equal(initial.activeMissionId, 'm1_rent_day_static_shock');
    assert.equal(initial.completedMissionIds.length, 0);

    const saved = {
      ...createDefaultStorySave(),
      activeMissionId: 'm4_by_the_book' as const,
      activeStepIndex: 1,
      completedMissionIds: [
        'm1_rent_day_static_shock' as const,
        'm2_dont_touch_glowing_thing' as const,
        'm3_uncalibrated_test' as const,
      ],
      completedSideMissionIds: ['relay_neighbourhood' as const],
    };
    saveStoryProgress(saved);
    assert.ok(store.has(SPECTRUM_LEAK_SAVE_KEY));

    const reloaded = loadStoryProgress();
    assert.equal(reloaded.activeMissionId, 'm4_by_the_book');
    assert.equal(reloaded.activeStepIndex, 1);
    assert.deepEqual(reloaded.completedMissionIds, saved.completedMissionIds);
    assert.deepEqual(reloaded.completedSideMissionIds, saved.completedSideMissionIds);

    const summary = buildStoryTitleCardSummary(reloaded);
    assert.equal(summary.leadFighterId, 'blue');
    assert.equal(summary.ctaLabel, 'RESUME CAMPAIGN');
    assert.ok(summary.progressLabel.includes('3/30'));

    const cleared = resetStoryProgress();
    assert.equal(cleared.activeMissionId, 'm1_rent_day_static_shock');
    assert.equal(cleared.completedMissionIds.length, 0);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }

  // Secret Classics Archive 3-click logo ring trigger
  assert.equal(SECRET_ARCHIVE_LOGO_CLICKS_REQUIRED, 3);
  const c1 = advanceSecretArchiveLogoClicks(0);
  assert.deepEqual(c1, { nextCount: 1, shouldOpenArchive: false });
  const c2 = advanceSecretArchiveLogoClicks(c1.nextCount);
  assert.deepEqual(c2, { nextCount: 2, shouldOpenArchive: false });
  const c3 = advanceSecretArchiveLogoClicks(c2.nextCount);
  assert.deepEqual(c3, { nextCount: 0, shouldOpenArchive: true });

  // Shift+A secret shortcut helper
  assert.equal(isSecretArchiveShortcutEvent({ shiftKey: true, code: 'KeyA' }), true);
  assert.equal(isSecretArchiveShortcutEvent({ shiftKey: false, code: 'KeyA' }), false);
  assert.equal(
    isSecretArchiveShortcutEvent({ shiftKey: true, ctrlKey: true, code: 'KeyA' }),
    false
  );

  // All 6 legacy Solo Routes + Ensemble Classic remain 100% intact for the Secret Archive
  assert.equal(ENSEMBLE_STORY_OVERVIEW.routeTitle, 'One Chaotic Afternoon');
  assert.equal(Object.keys(STORY_ROUTE_OVERVIEWS).length, 6);
  assert.equal(STORY_ROUTE_OVERVIEWS.black.routeTitle, 'Zero Peace, Zero Patience');
  assert.equal(STORY_ROUTE_OVERVIEWS.red.routeTitle, '50 Steps Ahead (Allegedly)');
  assert.equal(STORY_ROUTE_OVERVIEWS.green.routeTitle, 'Oldest Brother, Zero Mercy');
  assert.equal(STORY_ROUTE_OVERVIEWS.blue.routeTitle, 'Guidelines Violated');
  assert.equal(STORY_ROUTE_OVERVIEWS.orange.routeTitle, 'I’m Only 11, Stop Blaming Me!');
  assert.equal(STORY_ROUTE_OVERVIEWS.white.routeTitle, 'Calculated Precision');
});

test('Phase 9: Four new story-matched arenas initialize cleanly, map to regions & Act I spars, and define balanced stage defaults', () => {
  const newArenas: ArenaTheme[] = [
    'sandy_desert',
    'turquoises_lab',
    'the_arcade',
    'town_centre',
  ];

  for (const theme of newArenas) {
    const defaultStage = getDefaultStageTypeForArena(theme);
    const match = createMatchState({
      p1: 'black',
      p2: 'white',
      mode: 'vs_ai',
      aiDifficulty: 'aggressive',
      stageType: defaultStage,
      arenaTheme: theme,
      impactFrameFrequency: 'rare',
      matchModifier: 'standard',
      showHitboxes: false,
    });
    assert.equal(match.arenaTheme, theme);
    assert.equal(match.stageType, defaultStage);
    spawnStageProp(match);
    spawnStageProp(match);
    assert.ok(match.stageProps.length >= 2, `${theme} should spawn dedicated arena props`);
  }

  assert.equal(getDefaultStageTypeForArena('sandy_desert'), 'flat');
  assert.equal(getDefaultStageTypeForArena('the_arcade'), 'flat');
  assert.equal(getDefaultStageTypeForArena('turquoises_lab'), 'platforms');
  assert.equal(getDefaultStageTypeForArena('town_centre'), 'platforms');

  // Verify Act I story spars map to their story-matched fighting arenas
  const m1 = getStoryMissionById('m1_rent_day_static_shock');
  const m2 = getStoryMissionById('m2_dont_touch_glowing_thing');
  const m3 = getStoryMissionById('m3_uncalibrated_test');
  const m4 = getStoryMissionById('m4_by_the_book');
  const m5 = getStoryMissionById('m5_not_my_problem');
  const m6 = getStoryMissionById('m6_power_surge_dunes');

  assert.equal(m1.steps[1].triggersSpar?.arenaTheme, 'neighbourhood_street');
  assert.equal(m2.title, "Don't Touch the Glowing Thing");
  assert.equal(m2.subtitle, 'Neighbourhood Street → Town Centre → The Arcade');
  assert.equal(m2.steps[1].triggersSpar, undefined);
  assert.equal(m3.steps[0].triggersSpar?.arenaTheme, 'turquoises_lab');
  assert.equal(m4.steps[1].triggersSpar, undefined);
  assert.equal(m5.steps[0].triggersSpar?.arenaTheme, 'town_centre');
  assert.equal(m6.steps[0].triggersSpar?.arenaTheme, 'sandy_desert');
});

test('Phase 9: Pre-Mission World Staging, Activation, Active Step Staging, Post-Mission Aftermath & Strict Anti-Duplication', () => {
  // 1. Pre-mission state stages M1 Black in greens_living_room without forcing a cutscene
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);

  assert.equal(state.story.activeScene, null, 'Pre-mission staging must NOT force a cutscene');
  assert.equal(getMissionWorldPhase('m1_rent_day_static_shock', state.story), 'pre_mission');

  const stagedBlack = state.npcs.find((n) => n.id === 'black');
  assert.ok(stagedBlack, 'M1 pre-mission should stage Black in Living Room');
  assert.equal(stagedBlack.storyStaging?.phase, 'pre_mission');
  assert.equal(stagedBlack.mood, 'focused');
  assert.equal(
    state.npcs.filter((n) => n.id === 'black').length,
    1,
    'Anti-duplication: Black must appear at most once'
  );
  assert.equal(
    state.npcs.some((n) => n.id === state.player.avatarId),
    false,
    'Anti-duplication: Active player avatar Green must never spawn as an NPC'
  );

  // 2. Priority check: Active Player Avatar > Staged Story Cast > Regular Free Roam NPCs
  const asBlackNpcs = spawnNpcsForArea(
    'greens_living_room',
    'black',
    undefined,
    state.characterLocations,
    state.story
  );
  assert.equal(
    asBlackNpcs.some((n) => n.id === 'black'),
    false,
    'When playing as Black in M1 pre-mission area, Black must NOT also spawn as a staged NPC'
  );

  // 3. Walking to M1 pre-mission clue trigger and pressing E smoothly activates M1
  const m1Clue = ACT_1_WORLD_STAGING.m1_rent_day_static_shock!.preMissionClue;
  state.player.x = m1Clue.x;
  stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  const preHud = buildExplorationHudSnapshot(state);
  assert.equal(preHud.story.activeWorldPhase, 'pre_mission');
  assert.equal(preHud.nearbyInteractable?.isStory, true);
  assert.equal(preHud.nearbyInteractable?.promptText, m1Clue.promptText);

  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.story.activeScene, 'Pressing E at pre-mission clue must launch opening Story Theater scene');
  assert.equal(getMissionWorldPhase('m1_rent_day_static_shock', state.story), 'active_mission');
  skipActiveStoryScene(state);

  // 4. Active mission step staging in greens_front_yard stages Blue & Black with zero duplicates
  const yardNpcs = spawnNpcsForArea(
    'greens_front_yard',
    'green',
    undefined,
    state.characterLocations,
    state.story
  );
  const yardIds = yardNpcs.map((n) => n.id);
  assert.equal(new Set(yardIds).size, yardIds.length, 'Zero duplicate NPCs in active step area');
  assert.ok(yardNpcs.some((n) => n.id === 'blue' && n.storyStaging?.phase === 'active_mission'));
  assert.ok(yardNpcs.some((n) => n.id === 'black' && n.storyStaging?.phase === 'active_mission'));

  // 5. Post-mission aftermath applies local aftermath moods cleanly and stops pre-mission staging
  const aftermathStory = {
    activeMissionId: 'm2_dont_touch_glowing_thing' as const,
    activeStepIndex: 0,
    startedMissionIds: ['m1_rent_day_static_shock' as const],
    completedMissionIds: ['m1_rent_day_static_shock' as const],
  };
  assert.equal(getMissionWorldPhase('m1_rent_day_static_shock', aftermathStory), 'post_mission');
  const postStreetStaging = resolveAreaStoryWorldStaging('neighbourhood_street', aftermathStory);
  assert.equal(postStreetStaging.aftermathMoodOverrides.silver, 'happy');
  const postStreetNpcs = spawnNpcsForArea(
    'neighbourhood_street',
    'green',
    undefined,
    state.characterLocations,
    aftermathStory
  );
  const silverAfter = postStreetNpcs.find((n) => n.id === 'silver');
  assert.equal(silverAfter?.mood, 'happy', 'Completed M1 should update local aftermath NPC mood');
  const streetIds = postStreetNpcs.map((n) => n.id);
  assert.equal(new Set(streetIds).size, streetIds.length, 'Zero duplicate NPCs on Neighbourhood Street');

  // 6. All staged pre-mission clues and staged actor coordinates stay clear of room walls and solid colliders
  const halfW = EXPLORATION_PHYSICS.playerWidth * 0.5;
  const playerH = EXPLORATION_PHYSICS.playerHeight;
  for (const staging of Object.values(ACT_1_WORLD_STAGING)) {
    const clueArea = EXPLORATION_AREAS[staging.preMissionClue.areaId];
    assert.ok(clueArea, `Clue area ${staging.preMissionClue.areaId} must exist`);
    assert.ok(
      staging.preMissionClue.x > clueArea.wallThickness + halfW &&
        staging.preMissionClue.x < clueArea.worldWidth - clueArea.wallThickness - halfW,
      `Clue ${staging.preMissionClue.id} must stay inside walkable bounds`
    );

    const allStaged = [
      ...staging.preMissionActors,
      ...Object.values(staging.activeStepActors).flat(),
    ];
    for (const actor of allStaged) {
      const area = EXPLORATION_AREAS[actor.areaId];
      assert.ok(area, `Staged actor area ${actor.areaId} must exist`);
      assert.ok(
        actor.x > area.wallThickness + halfW &&
          actor.x < area.worldWidth - area.wallThickness - halfW,
        `Staged actor ${actor.id} in ${actor.areaId} must stay inside walkable bounds`
      );
      for (const solid of area.solids) {
        if (solid.type !== 'solid') continue;
        const overlapsX = actor.x + halfW > solid.x && actor.x - halfW < solid.x + solid.width;
        const overlapsY = actor.y > solid.y && actor.y - playerH < solid.y + solid.height;
        assert.equal(
          overlapsX && overlapsY,
          false,
          `Staged actor ${actor.id} at x=${actor.x} in ${actor.areaId} must not overlap solid ${solid.id}`
        );
      }
    }
  }
});

test('Phase 9: Story Difficulty mapping, persistence, spar loss retry cue, and stable typewriter key helper', () => {
  // 1. Default Story Difficulty is relaxed, and resolveStorySparConfig scales AI & Boss stats cleanly
  assert.equal(DEFAULT_STORY_DIFFICULTY, 'relaxed');
  const m1Spec = getStoryMissionById('m1_rent_day_static_shock').steps[1].triggersSpar!;
  const m5BossSpec = getStoryMissionById('m5_not_my_problem').steps[0].triggersSpar!;

  const m1Relaxed = resolveStorySparConfig(m1Spec, 1, 'relaxed');
  assert.equal(m1Relaxed.aiDifficulty, 'easy');
  const m1Hard = resolveStorySparConfig(m1Spec, 1, 'hard');
  assert.equal(m1Hard.aiDifficulty, 'aggressive');

  const m5Relaxed = resolveStorySparConfig(m5BossSpec, 5, 'relaxed');
  assert.equal(m5Relaxed.aiDifficulty, 'easy');
  assert.equal(m5Relaxed.stageType, 'platforms');
  assert.ok(
    (m5Relaxed.bossHpMult ?? 99) < (m5BossSpec.bossHpMult ?? 0),
    'Relaxed difficulty must lower Boss HP multiplier'
  );
  assert.ok(
    (m5Relaxed.bossDamageMult ?? 99) < (m5BossSpec.bossDamageMult ?? 0),
    'Relaxed difficulty must lower Boss Damage multiplier'
  );

  const m5Standard = resolveStorySparConfig(m5BossSpec, 5, 'standard');
  assert.equal(m5Standard.aiDifficulty, 'aggressive');
  assert.equal(m5Standard.bossHpMult, m5BossSpec.bossHpMult);

  // 2. Story Difficulty persists cleanly in localStorage via setExplorationStoryDifficulty
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };

  try {
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(state.story.storyDifficulty, 'relaxed');
    setExplorationStoryDifficulty(state, 'hard');
    assert.equal(state.story.storyDifficulty, 'hard');
    assert.equal(loadStoryProgress().storyDifficulty, 'hard');

    // Backward-compatible load when older save lacks storyDifficulty or startedMissionIds
    store.set(
      SPECTRUM_LEAK_SAVE_KEY,
      JSON.stringify({
        version: 1,
        activeMissionId: 'm2_dont_touch_glowing_thing',
        activeStepIndex: 0,
        completedMissionIds: ['m1_rent_day_static_shock'],
        completedSideMissionIds: [],
        act1Completed: false,
      })
    );
    const migrated = loadStoryProgress();
    assert.equal(migrated.storyDifficulty, 'relaxed');
    assert.deepEqual(migrated.startedMissionIds, []);

    // 3. Story Spar loss sets clear retryCue + toast and clears on rematch win
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true });
    skipActiveStoryScene(state);
    state.story.activeStepIndex = 1;
    state.areaId = 'neighbourhood_street';
    state.area = EXPLORATION_AREAS.neighbourhood_street;
    state.player.x = 1580;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(state);
    const req = consumeRequestedStorySpar(state);
    assert.ok(req);

    resolvePendingStorySpar(state, false);
    const lossHud = buildExplorationHudSnapshot(state);
    assert.ok(lossHud.story.retryCue, 'Losing a Story Spar must surface retryCue in HUD');
    assert.equal(lossHud.story.retryCue.stepId, 'm1_step_street_spar');
    assert.ok(
      lossHud.story.storyToast?.title.includes('Rematch'),
      'Losing a Story Spar must surface a clear Rematch toast'
    );
    assert.ok(
      lossHud.nearbyInteractable?.promptText.startsWith('Retry:'),
      'Nearby mission waypoint should explicitly signal Retry after a loss'
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }

  // 4. Pure typewriter key helper remains identical across fresh object references
  const keyA = buildDialogueTypewriterKey({
    storySceneId: 'm1_opening',
    storyBeatIndex: 2,
  });
  const keyB = buildDialogueTypewriterKey({
    storySceneId: 'm1_opening',
    storyBeatIndex: 2,
  });
  const keyNextBeat = buildDialogueTypewriterKey({
    storySceneId: 'm1_opening',
    storyBeatIndex: 3,
  });
  assert.equal(keyA, keyB);
  assert.notEqual(keyA, keyNextBeat);
  assert.equal(
    buildDialogueTypewriterKey({ npcId: 'blue', npcLineIndex: 1 }),
    'npc:blue:1'
  );
  assert.equal(
    buildDialogueTypewriterKey({
      encounterId: 'waffle_stand_rush',
      encounterOutcomeChoiceId: 'help_serve',
    }),
    'enc:waffle_stand_rush:out:help_serve'
  );
});

test('Phase 9 Step 2: Post-Act-I state stays consistent across exit and reload with zero unintended mission restarts', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };

  try {
    const allAct1Ids = ACT_1_MISSIONS.map((m) => m.id);
    saveStoryProgress({
      ...createDefaultStorySave(),
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...allAct1Ids],
      completedMissionIds: [...allAct1Ids],
      completedSideMissionIds: ['relay_neighbourhood'],
      act1Completed: true,
      storyDifficulty: 'standard',
    });

    // 1. Reloading after Act I completion keeps act1Completed: true and activeMissionId: null
    const reloaded = loadStoryProgress();
    assert.equal(reloaded.act1Completed, true);
    assert.equal(reloaded.activeMissionId, null);
    assert.equal(reloaded.activeStepIndex, 0);
    assert.equal(reloaded.completedMissionIds.length, ACT_1_MISSIONS.length);
    assert.equal(reloaded.storyDifficulty, 'standard');

    const titleSummary = buildStoryTitleCardSummary(reloaded);
    assert.equal(titleSummary.act1Completed, true);
    assert.equal(titleSummary.ctaLabel, 'EXPLORE & REPLAY');

    // 2. Re-entering exploration in Green's Living Room does not re-stage M1 pre-mission prompts
    const fresh = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(fresh.story.act1Completed, true);
    assert.equal(fresh.story.activeMissionId, null);
    assert.equal(fresh.story.activeScene, null);

    const hud = buildExplorationHudSnapshot(fresh);
    assert.equal(hud.story.act1Completed, true);
    assert.equal(hud.story.activeMissionId, null);
    assert.equal(hud.story.preMissionClueLabel, null);
    assert.equal(hud.story.objectiveText, null);

    const livingStaging = resolveAreaStoryWorldStaging('greens_living_room', fresh.story);
    assert.equal(livingStaging.preMissionClue, null);
    assert.equal(livingStaging.stagedActors.length, 0);

    // 3. Explicitly launching a Replay from the Journal works in-session, yet exiting & reloading returns cleanly to Post-Act-I Complete
    assert.equal(
      beginStoryMission(fresh, 'm1_rent_day_static_shock', { immediate: true }),
      true
    );
    assert.equal(fresh.story.activeMissionId, 'm1_rent_day_static_shock');
    assert.equal(fresh.story.act1Completed, true);
    skipActiveStoryScene(fresh);

    const afterReplayExit = loadStoryProgress();
    assert.equal(afterReplayExit.act1Completed, true);
    assert.equal(afterReplayExit.activeMissionId, null);
    assert.equal(afterReplayExit.activeStepIndex, 0);

    const reloadedState = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(reloadedState.story.act1Completed, true);
    assert.equal(reloadedState.story.activeMissionId, null);

    // 4. Backwards compatibility: legacy/stale save with act1Completed: true and non-null activeMissionId normalizes cleanly
    store.set(
      SPECTRUM_LEAK_SAVE_KEY,
      JSON.stringify({
        version: 1,
        activeMissionId: 'm2_dont_touch_glowing_thing',
        activeStepIndex: 1,
        completedMissionIds: [...allAct1Ids],
        completedSideMissionIds: [],
        act1Completed: true,
      })
    );
    const normalized = loadStoryProgress();
    assert.equal(normalized.act1Completed, true);
    assert.equal(normalized.activeMissionId, null);
    assert.equal(normalized.activeStepIndex, 0);

    // 5. Explicit resetStoryProgress still cleanly restarts Act I while keeping chosen difficulty
    const reset = resetStoryProgress();
    assert.equal(reset.act1Completed, false);
    assert.equal(reset.activeMissionId, 'm1_rent_day_static_shock');
    assert.equal(reset.completedMissionIds.length, 0);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test("Phase 9 Step 2: Expanded Green's Car destinations preserve existing stops and drive into Town Centre, shops, Town Hall, and Sandy Desert", () => {
  const carStops = getTransitDestinations('car');
  assert.equal(carStops, FAST_TRAVEL_DESTINATIONS);
  assert.ok(carStops.length >= 7, 'Green should be able to drive beyond the original 3 stops');

  const ids = carStops.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'All car destination IDs must be unique');

  // Existing stops remain preserved intact
  for (const existingId of ['greens_driveway', 'waffle_stand', 'school_car_park']) {
    assert.ok(ids.includes(existingId), `Existing car stop ${existingId} must remain intact`);
  }

  // Expanded town & beyond stops are present and mapped to valid areas
  const newAreas = ['town_centre', 'rainbow_mart', 'the_arcade', 'town_hall', 'sandy_desert'] as const;
  for (const areaId of newAreas) {
    const dest = carStops.find((s) => s.areaId === areaId);
    assert.ok(dest, `Car destinations should include ${areaId}`);
    assert.ok(EXPLORATION_AREAS[dest.areaId], `Target area ${dest.areaId} must exist`);
  }

  // Drive cleanly through each expanded destination and confirm arrival & isCurrentTransitStop
  const state = createExplorationState('greens_front_yard', 1280, 720, 'green');
  for (const areaId of newAreas) {
    const dest = carStops.find((s) => s.areaId === areaId)!;
    assert.equal(
      triggerTransitByStopId(state, 'car', dest.id),
      true,
      `Should drive to ${dest.label}`
    );
    for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
    assert.equal(state.areaId, dest.areaId);
    assert.equal(state.player.x, dest.spawn.x);
    assert.equal(isCurrentTransitStop(state.areaId, state.player.x, dest), true);
    assert.equal(
      triggerTransitByStopId(state, 'car', dest.id),
      false,
      'Driving to current stop must be rejected'
    );
  }

  // Driving home via triggerFastTravel continues to work seamlessly
  assert.equal(triggerFastTravel(state, 'greens_front_yard'), true);
  for (let i = 0; i < 30; i++) stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(state.areaId, 'greens_front_yard');
  assert.equal(state.player.x, 1870);
});

test('Phase 10 & 11: Act II Missions 7-12 and Act II Relays have real script-matched lines, British English, valid staging coords, and Act II world shifts', () => {
  assert.equal(ACT_2_MISSIONS.length, 6);
  assert.equal(ACT_2_SIDE_MISSIONS.length, 3);
  assert.deepEqual(
    ACT_2_MISSIONS.map((m) => m.missionNumber),
    [7, 8, 9, 10, 11, 12]
  );
  assert.deepEqual(
    UPCOMING_STORY_ROADMAP.map((r) => r.missionNumber),
    []
  );

  const usRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|tires)\b/i;

  for (const m of ACT_2_MISSIONS) {
    assert.equal(m.act, 2);
    assert.equal(getStoryMissionByNumber(m.missionNumber)?.id, m.id);
    assert.equal(getStoryMissionById(m.id)?.id, m.id);
    assert.ok(EXPLORATION_AREAS[m.startAreaId], `Act II start area ${m.startAreaId} must exist`);
    assert.ok(m.openingScene.beats.length >= 3, `${m.id} opening scene must have >= 3 beats`);
    assert.ok(m.steps.length >= 2, `${m.id} must have >= 2 steps`);

    // Every Act II beat line and choice response line must contain real script-matched dialogue (zero [PLACEHOLDER] text)
    const allScenes = [
      m.openingScene,
      ...m.steps.flatMap((st) => [st.scene, st.postSparScene].filter(Boolean)),
    ];
    for (const sc of allScenes) {
      if (!sc) continue;
      for (const beat of sc.beats) {
        assert.equal(
          beat.line.includes('[PLACEHOLDER'),
          false,
          `Act II beat line in ${sc.id} must not contain [PLACEHOLDER], got: ${beat.line}`
        );
        assert.ok(beat.line.trim().length >= 8, `Act II beat line in ${sc.id} must be substantive dialogue`);
        assert.equal(usRegex.test(beat.line), false, `US spelling in ${sc.id}: ${beat.line}`);
        assert.equal(usRegex.test(beat.stageDirection), false, `US spelling in ${sc.id} stageDirection`);
        if (beat.choices) {
          assert.equal(beat.choices.length, 2, `${sc.id} choice beat must provide 2 options`);
          for (const ch of beat.choices) {
            assert.equal(
              ch.responseBeat.line.includes('[PLACEHOLDER'),
              false,
              `Act II choice response line in ${sc.id}.${ch.id} must not contain [PLACEHOLDER]`
            );
            assert.ok(ch.responseBeat.line.trim().length >= 8, `Act II choice response in ${sc.id}.${ch.id} must be substantive`);
            assert.equal(usRegex.test(ch.label), false, `US spelling in choice label ${ch.label}`);
            assert.equal(usRegex.test(ch.responseBeat.line), false, `US spelling in choice response`);
          }
        }
      }
    }

    // Verify all step markers and pre-mission staging coordinates stay clear of walls & solid colliders
    for (const st of m.steps) {
      const area = EXPLORATION_AREAS[st.areaId];
      assert.ok(area, `step ${st.id} area ${st.areaId} must exist`);
      assert.ok(
        st.x > area.wallThickness + 20 && st.x < area.worldWidth - area.wallThickness - 20,
        `step ${st.id} x=${st.x} must sit cleanly inside ${st.areaId}`
      );
    }

    const staging = ACT_1_WORLD_STAGING[m.id];
    assert.ok(staging, `Act II mission ${m.id} must define world staging`);
    const allStagedActors = [
      ...staging.preMissionActors,
      ...Object.values(staging.activeStepActors).flat(),
    ];
    for (const actor of allStagedActors) {
      const area = EXPLORATION_AREAS[actor.areaId];
      assert.ok(area, `staged actor ${actor.id} area ${actor.areaId} must exist`);
      assert.ok(
        actor.x > area.wallThickness + 20 && actor.x < area.worldWidth - area.wallThickness - 20,
        `staged actor ${actor.id} x=${actor.x} must stay inside ${actor.areaId}`
      );
      for (const s of area.solids) {
        if (s.type === 'solid') {
          const overlapsSolid = actor.x >= s.x - 16 && actor.x <= s.x + s.width + 16;
          assert.equal(
            overlapsSolid,
            false,
            `staged actor ${actor.id} in ${actor.areaId} at x=${actor.x} overlaps solid ${s.id}`
          );
        }
      }
    }
  }

  for (const relay of ACT_2_SIDE_MISSIONS) {
    assert.equal(relay.act, 2);
    const area = EXPLORATION_AREAS[relay.areaId];
    assert.ok(area, `Act II relay ${relay.id} area ${relay.areaId} must exist`);
    assert.ok(
      relay.x > area.wallThickness + 20 && relay.x < area.worldWidth - area.wallThickness - 20,
      `Act II relay ${relay.id} x=${relay.x} must sit inside ${relay.areaId}`
    );
    for (const beat of relay.scene.beats) {
      assert.equal(
        beat.line.includes('[PLACEHOLDER'),
        false,
        `Act II relay ${relay.id} beat line must not contain [PLACEHOLDER]`
      );
      assert.ok(beat.line.trim().length >= 8, `Act II relay ${relay.id} beat line must be substantive`);
      assert.equal(usRegex.test(beat.line), false, `US spelling in relay ${relay.id}`);
    }
  }

  // Act II World Shift helper activates only after Act I completion in designated areas
  for (const shiftArea of ACT_2_WORLD_SHIFT_AREAS) {
    assert.equal(isAct2WorldShiftArea(shiftArea, false), false);
    assert.equal(isAct2WorldShiftArea(shiftArea, true), true);
  }
  assert.equal(isAct2WorldShiftArea('greens_living_room', true), false);
});

test('Phase 10: Mid-mission GTA V lead handoff (M7 Green -> Blue), spar matchModifier propagation, and M9 Arcade Overcharge boss config', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  // Complete Act I flags to mirror Act II progression
  state.story.act1Completed = true;
  state.story.completedMissionIds = ACT_1_MISSIONS.map((m) => m.id);

  // Begin Mission 7 as Green
  assert.equal(
    beginStoryMission(state, 'm7_emergency_lab_briefing', { immediate: true }),
    true
  );
  assert.equal(state.player.avatarId, 'green');
  assert.equal(state.story.activeMissionId, 'm7_emergency_lab_briefing');
  assert.equal(state.story.activeStepIndex, 0);
  skipActiveStoryScene(state);

  // Complete Step 1 in Turquoise's Lab as Green
  const m7 = getStoryMissionById('m7_emergency_lab_briefing');
  const step1 = m7.steps[0];
  assert.equal(getEffectiveStepLeadFighterId(m7, 0), 'green');
  assert.equal(getEffectiveStepLeadFighterId(m7, 1), 'blue');

  // Move to Turquoise's Lab and trigger Step 1
  const labState = createExplorationState(step1.areaId, 1280, 720, 'green');
  labState.story = { ...state.story };
  labState.player.x = step1.x;
  stepExploration(labState, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(labState.story.activeScene, 'Step 1 scene should open in Turquoise Lab');
  skipActiveStoryScene(labState);

  // Step 2 requires mid-mission handoff to Blue!
  assert.equal(labState.story.activeStepIndex, 1);
  const preHandoffHud = buildExplorationHudSnapshot(labState);
  assert.equal(preHandoffHud.story.needsLeadSwitch, true);
  assert.equal(preHandoffHud.story.isStepLeadHandoff, true);
  assert.equal(preHandoffHud.story.activeLeadFighterId, 'blue');
  assert.equal(preHandoffHud.story.activeLeadFighterName, 'Blue');

  // Perform mid-mission handoff — preserves activeStepIndex === 1 and enforces anti-duplication
  assert.equal(handoffStoryStepLead(labState, { immediate: true }), true);
  assert.equal(labState.player.avatarId, 'blue');
  assert.equal(labState.story.activeMissionId, 'm7_emergency_lab_briefing');
  assert.equal(labState.story.activeStepIndex, 1, 'handoff must NOT reset activeStepIndex');
  assert.equal(
    labState.npcs.some((n) => n.id === 'blue'),
    false,
    'Active player Blue must never appear as a duplicate NPC after handoff'
  );

  // Trigger Step 2 non-combat shield calibration choice — completes Mission 7 cleanly without a filler spar
  labState.player.x = m7.steps[1].x;
  stepExploration(labState, makeInput({ interactPressed: true }), 1280, 720);
  let m7Guard = 0;
  while (
    labState.story.activeScene &&
    !buildExplorationHudSnapshot(labState).story.activeScene?.awaitingChoice &&
    m7Guard < 10
  ) {
    advanceStorySceneBeat(labState);
    m7Guard += 1;
  }
  assert.equal(selectStoryBeatChoice(labState, 'm7_snap_override'), true);
  skipActiveStoryScene(labState);
  assert.equal(consumeRequestedStorySpar(labState), null);
  assert.ok(labState.story.completedMissionIds.includes('m7_emergency_lab_briefing'));

  // Mission 9 Boss Spar: ARCADE OVERCHARGE uses prop_frenzy & Boss Phase 2
  const m9 = getStoryMissionById('m9_claw_machine_heist');
  const m9BossStep = m9.steps[1];
  assert.ok(m9BossStep.triggersSpar);
  assert.equal(m9BossStep.triggersSpar.isBoss, true);
  assert.equal(m9BossStep.triggersSpar.bossTitle, 'ARCADE OVERCHARGE');
  assert.equal(m9BossStep.triggersSpar.matchModifier, 'prop_frenzy');
  assert.equal(m9BossStep.triggersSpar.arenaTheme, 'the_arcade');
  const m9Cfg = resolveStorySparConfig(m9BossStep.triggersSpar, 9, 'standard');
  assert.equal(m9Cfg.matchModifier, 'prop_frenzy');
  const m9BossMatch = createMatchState({
    p1: 'orange',
    p2: m9BossStep.triggersSpar.opponentId,
    mode: 'vs_ai',
    aiDifficulty: m9Cfg.aiDifficulty,
    stageType: m9Cfg.stageType,
    arenaTheme: m9BossStep.triggersSpar.arenaTheme,
    matchModifier: m9Cfg.matchModifier,
    bossTitle: m9BossStep.triggersSpar.bossTitle,
    bossPhase2Enabled: Boolean(m9BossStep.triggersSpar.isBoss),
  });
  assert.equal(m9BossMatch.matchModifier, 'prop_frenzy');
  assert.equal(m9BossMatch.bossTitle, 'ARCADE OVERCHARGE');
  assert.equal(m9BossMatch.bossPhase2Enabled, true);
});

test('Phase 10: Branching story beat choices (M8), Act II checkpoint reload persistence, and all 3 Act II Side Relays', () => {
  // Mock localStorage for reload checkpoint verification
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const baseSave = createDefaultStorySave();
    baseSave.act1Completed = true;
    baseSave.completedMissionIds = [
      ...ACT_1_MISSIONS.map((m) => m.id),
      'm7_emergency_lab_briefing',
    ];
    baseSave.activeMissionId = null;
    baseSave.activeStepIndex = 0;
    saveStoryProgress(baseSave);

    // 1. Start Mission 8 as Blue
    const state = createExplorationState('school_hallway', 1280, 720, 'blue');
    assert.equal(
      beginStoryMission(state, 'm8_detention_lockdown', { immediate: true }),
      true
    );
    skipActiveStoryScene(state);

    // Trigger Step 1 (which contains the branching choice beat)
    const m8 = getStoryMissionById('m8_detention_lockdown');
    state.player.x = m8.steps[0].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.ok(state.story.activeScene, 'M8 Step 1 scene should open');

    // Advance until we reach the choice beat
    let safety = 0;
    while (state.story.activeScene && !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice && safety < 10) {
      advanceStorySceneBeat(state);
      safety += 1;
    }
    const choiceHud = buildExplorationHudSnapshot(state).story.activeScene;
    assert.ok(choiceHud, 'Should be on the choice beat');
    assert.equal(choiceHud.awaitingChoice, true);
    assert.equal(choiceHud.beat.choices?.length, 2);

    // Advancing without picking a choice must be blocked cleanly
    const beatBeforeBlockedAdvance = state.story.activeScene!.beatIndex;
    advanceStorySceneBeat(state);
    assert.equal(
      state.story.activeScene!.beatIndex,
      beatBeforeBlockedAdvance,
      'Must not advance past an unanswered branching choice beat'
    );

    // Pick Choice 2 (telekinetic_push) -> sets responseBeat & hyper_flow spar modifier
    assert.equal(selectStoryBeatChoice(state, 'telekinetic_push'), true);
    const respHud = buildExplorationHudSnapshot(state).story.activeScene;
    assert.ok(respHud);
    assert.equal(respHud.awaitingChoice, false);
    assert.equal(respHud.selectedChoiceId, 'telekinetic_push');
    assert.equal(respHud.beat.line.includes('[PLACEHOLDER'), false);
    assert.ok(respHud.beat.line.trim().length >= 8);

    // Verify typewriter key updates cleanly when choiceResponseBeat activates
    const keyBefore = buildDialogueTypewriterKey({
      storySceneId: respHud.sceneId,
      storyBeatIndex: respHud.beatIndex,
      storyChoiceId: null,
    });
    const keyAfter = buildDialogueTypewriterKey({
      storySceneId: respHud.sceneId,
      storyBeatIndex: respHud.beatIndex,
      storyChoiceId: respHud.selectedChoiceId,
    });
    assert.notEqual(keyBefore, keyAfter, 'Typewriter key must change for choice response beats');

    // Finish Step 1 scene -> advances to Step 2 and preserves pendingStepSparModifier ('hyper_flow')
    skipActiveStoryScene(state);
    assert.equal(state.story.activeStepIndex, 1);
    assert.equal(state.story.pendingStepSparModifier, 'hyper_flow');

    // 2. Act II Checkpoint Reload Persistence: reloading mid-M8 preserves activeMissionId + activeStepIndex: 1
    const reloadedCheckpoint = loadStoryProgress();
    assert.equal(reloadedCheckpoint.act1Completed, true);
    assert.equal(reloadedCheckpoint.activeMissionId, 'm8_detention_lockdown');
    assert.equal(reloadedCheckpoint.activeStepIndex, 1);

    // Trigger Step 2 spar inside Room 106 (classroom_detention) -> inherits hyper_flow from choice 2!
    assert.equal(handoffStoryStepLead(state, { immediate: true }), true);
    assert.equal(state.areaId, 'classroom_detention');
    state.player.x = m8.steps[1].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(state);
    const m8Spar = consumeRequestedStorySpar(state);
    assert.ok(m8Spar);
    assert.equal(
      m8Spar.spec.matchModifier,
      'hyper_flow',
      'Choice 2 (telekinetic_push) must propagate hyper_flow into M8 Step 2 spar'
    );

    // Complete M8 -> queues next uncompleted Act II mission (M9) at step 0
    assert.equal(resolvePendingStorySpar(state, true), true);
    skipActiveStoryScene(state);
    assert.ok(state.story.completedMissionIds.includes('m8_detention_lockdown'));
    const postM8Save = loadStoryProgress();
    assert.equal(postM8Save.activeMissionId, 'm9_claw_machine_heist');
    assert.equal(postM8Save.activeStepIndex, 0);

    // 3. All 3 Act II Side Relays trigger, resolve, and persist cleanly
    for (const relay of ACT_2_SIDE_MISSIONS) {
      const relayState = createExplorationState(relay.areaId, 1280, 720, 'green');
      relayState.player.x = relay.x;
      stepExploration(relayState, makeInput({ interactPressed: true }), 1280, 720);
      assert.ok(relayState.story.activeScene, `Act II relay ${relay.id} should open its scene`);
      skipActiveStoryScene(relayState);
      assert.ok(
        relayState.story.completedSideMissionIds.includes(relay.id),
        `Act II relay ${relay.id} should be recorded as completed`
      );
    }

    const finalSave = loadStoryProgress();
    for (const relay of ACT_2_SIDE_MISSIONS) {
      assert.ok(
        finalSave.completedSideMissionIds.includes(relay.id),
        `Act II relay ${relay.id} must persist across reload`
      );
    }

    // Verify Title Card summary reflects Act II progress cleanly
    const summary = buildStoryTitleCardSummary(finalSave);
    assert.equal(summary.act1Completed, true);
    assert.equal(summary.totalSideCount, 6);
    assert.ok(summary.completedCount >= 7);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Dialogue Polish: Green/White desert context stays anchored to dunes/lab/base and zero placeholders remain', () => {
  const houseLeakRegex = /\b(living room|front door|front door lock|upstairs|sofa)\b/i;

  // 1. Direct area-aware resolution in sandy_desert
  const greenVsWhiteDesert = resolveNpcDialogueLines('green', 'white', 'sandy_desert');
  const whiteVsGreenDesert = resolveNpcDialogueLines('white', 'green', 'sandy_desert');
  const greenVsRedDesert = resolveNpcDialogueLines('green', 'red', 'sandy_desert');
  const blackVsRedDesert = resolveNpcDialogueLines('black', 'red', 'sandy_desert');

  for (const convo of [greenVsWhiteDesert, whiteVsGreenDesert, greenVsRedDesert, blackVsRedDesert]) {
    assert.ok(convo.length >= 2);
    for (const l of convo) {
      assert.equal(
        houseLeakRegex.test(l.text),
        false,
        `Desert dialogue must not reference Green's house/living room/front door: "${l.text}"`
      );
    }
  }

  // 2. Live exploration: Green parked in sandy_desert talked to by White must use desert lines
  const desertState = createExplorationState('sandy_desert', 1280, 720, 'green');
  desertState.player.x = 1800;
  // Switch from Green -> White while in sandy_desert so Green becomes a parked NPC in sandy_desert
  assert.equal(switchExplorationAvatar(desertState, 'white'), true);
  for (let i = 0; i < 60 && desertState.transition !== null; i++) {
    stepExploration(desertState, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(desertState.areaId, 'sandy_desert');
  assert.equal(desertState.player.avatarId, 'white');
  assert.equal(openNpcDialogue(desertState, 'green'), true);
  assert.ok(desertState.activeDialogue);
  for (const l of desertState.activeDialogue.lines) {
    assert.equal(
      houseLeakRegex.test(l.text),
      false,
      `Parked Green in sandy_desert must stay anchored to desert/lab/base: "${l.text}"`
    );
  }

  // 3. No [PLACEHOLDER] or US spelling regressions across all missions, relays, and encounters
  const usSpellingRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|pressurized|labeled|tires)\b/i;
  for (const m of ALL_STORY_MISSIONS) {
    const scenes = [m.openingScene, ...m.steps.flatMap((st) => [st.scene, st.postSparScene].filter(Boolean))];
    for (const sc of scenes) {
      if (!sc) continue;
      for (const b of sc.beats) {
        assert.equal(b.line.includes('[PLACEHOLDER'), false);
        assert.equal(usSpellingRegex.test(b.line), false, `US spelling in ${sc.id}: ${b.line}`);
      }
    }
  }
  for (const r of ALL_STORY_SIDE_MISSIONS) {
    for (const b of r.scene.beats) {
      assert.equal(b.line.includes('[PLACEHOLDER'), false);
      assert.equal(usSpellingRegex.test(b.line), false, `US spelling in ${r.id}: ${b.line}`);
    }
  }
  for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
    assert.equal(usSpellingRegex.test(enc.defaultIntro), false, `US spelling in ${enc.id} defaultIntro`);
    for (const intro of Object.values(enc.characterIntros)) {
      if (intro) assert.equal(usSpellingRegex.test(intro), false, `US spelling in ${enc.id} intro`);
    }
  }
});

test('Phase 11: Mission 10 (branching choice + Black->Blue handoff), Mission 11 (desert grounding + Red->Green handoff), and strict anti-duplication', () => {
  const houseLeakRegex = /\b(living room|front door|front door lock|upstairs|sofa)\b/i;

  // 1. Mission 10: Jail Orb Interference (Black -> Blue handoff + branching beat choice)
  const m10 = getStoryMissionById('m10_jail_orb_interference');
  assert.equal(m10.missionNumber, 10);
  assert.equal(m10.act, 2);
  assert.equal(m10.leadFighterId, 'black');
  assert.equal(getEffectiveStepLeadFighterId(m10, 0), 'black');
  assert.equal(getEffectiveStepLeadFighterId(m10, 1), 'blue');

  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    'm7_emergency_lab_briefing',
    'm8_detention_lockdown',
    'm9_claw_machine_heist',
  ];

  // Pre-mission staging in greens_living_room enforces anti-duplication
  state.story.activeMissionId = 'm10_jail_orb_interference';
  const preM10Npcs = spawnNpcsForArea(
    'greens_living_room',
    'green',
    undefined,
    state.characterLocations,
    state.story
  );
  assert.equal(preM10Npcs.some((n) => n.id === 'green'), false, 'Active player Green must never duplicate');
  assert.equal(preM10Npcs.filter((n) => n.id === 'black').length, 1, 'Staged Black must appear exactly once');
  assert.equal(preM10Npcs.filter((n) => n.id === 'blue').length, 1, 'Staged Blue must appear exactly once');

  // Begin Mission 10 as Black
  assert.equal(beginStoryMission(state, 'm10_jail_orb_interference', { immediate: true }), true);
  assert.equal(state.player.avatarId, 'black');
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(state.npcs.some((n) => n.id === 'black'), false, 'Active player Black must never duplicate');
  skipActiveStoryScene(state);

  // Trigger Step 1 in neighbourhood_street & pick Choice 2 (overload_pulse -> prop_frenzy)
  const streetState = createExplorationState('neighbourhood_street', 1280, 720, 'black');
  streetState.story = { ...state.story };
  streetState.player.x = m10.steps[0].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(streetState.story.activeScene);
  let guard = 0;
  while (
    streetState.story.activeScene &&
    !buildExplorationHudSnapshot(streetState).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(streetState);
    guard += 1;
  }
  assert.equal(buildExplorationHudSnapshot(streetState).story.activeScene?.awaitingChoice, true);
  assert.equal(selectStoryBeatChoice(streetState, 'overload_pulse'), true);
  skipActiveStoryScene(streetState);
  assert.equal(streetState.story.activeStepIndex, 1);
  assert.equal(streetState.story.storyFlags.m10_orb_tactic, 'bounced');

  // Mid-mission handoff Black -> Blue preserves step 1 and resolves White's tuning fork standoff cleanly (non-combat)
  assert.equal(handoffStoryStepLead(streetState, { immediate: true }), true);
  assert.equal(streetState.player.avatarId, 'blue');
  assert.equal(streetState.story.activeStepIndex, 1);
  assert.equal(streetState.npcs.some((n) => n.id === 'blue'), false);
  streetState.player.x = m10.steps[1].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(streetState);
  assert.equal(consumeRequestedStorySpar(streetState), null);
  assert.ok(streetState.story.completedMissionIds.includes('m10_jail_orb_interference'));

  // 2. Mission 11: Feedback Burnout — strictly desert-grounded & clear of desert_duel_ambush (1915) / relay (1140)
  const m11 = getStoryMissionById('m11_feedback_burnout');
  assert.equal(m11.missionNumber, 11);
  assert.equal(m11.leadFighterId, 'red');
  assert.equal(m11.startAreaId, 'sandy_desert');
  assert.equal(getEffectiveStepLeadFighterId(m11, 1), 'green');
  assert.ok(Math.abs(m11.startSpawn.x - 1915) >= 180, 'M11 start must stay clear of desert_duel_ambush');
  for (const st of m11.steps) {
    assert.ok(Math.abs(st.x - 1915) >= 180, `M11 ${st.id} must stay clear of desert_duel_ambush`);
    assert.ok(Math.abs(st.x - 1140) >= 180, `M11 ${st.id} must stay clear of relay_desert_outpost`);
  }
  const m11Scenes = [
    m11.openingScene,
    ...m11.steps.flatMap((st) => [st.scene, st.postSparScene].filter(Boolean)),
  ];
  for (const sc of m11Scenes) {
    if (!sc) continue;
    for (const b of sc.beats) {
      assert.equal(houseLeakRegex.test(b.line), false, `M11 desert line leaked house text: ${b.line}`);
      assert.equal(houseLeakRegex.test(b.stageDirection), false, `M11 stage direction leaked house text`);
    }
  }
  assert.equal(beginStoryMission(streetState, 'm11_feedback_burnout', { immediate: true }), true);
  assert.equal(streetState.areaId, 'sandy_desert');
  assert.equal(streetState.player.avatarId, 'red');
  assert.equal(streetState.npcs.some((n) => n.id === 'red'), false);
  skipActiveStoryScene(streetState);
  streetState.player.x = m11.steps[0].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(streetState);
  assert.equal(streetState.story.activeStepIndex, 1);
  assert.equal(handoffStoryStepLead(streetState, { immediate: true }), true);
  assert.equal(streetState.player.avatarId, 'green');
  assert.equal(streetState.npcs.some((n) => n.id === 'green'), false);
  streetState.player.x = m11.steps[1].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);
  let m11Guard = 0;
  while (
    streetState.story.activeScene &&
    !buildExplorationHudSnapshot(streetState).story.activeScene?.awaitingChoice &&
    m11Guard < 10
  ) {
    advanceStorySceneBeat(streetState);
    m11Guard += 1;
  }
  assert.equal(selectStoryBeatChoice(streetState, 'm11_ground_sandbank'), true);
  skipActiveStoryScene(streetState);
  assert.equal(consumeRequestedStorySpar(streetState), null);
  assert.ok(streetState.story.completedMissionIds.includes('m11_feedback_burnout'));
});

test('Phase 11: Mission 12 Prism Fracture climax enables Boss Phase 2 Overdrive and persists Act II Completion across reload', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // Seed progress right up to Mission 12
    const preM12Save = createDefaultStorySave();
    preM12Save.act1Completed = true;
    preM12Save.act2Completed = false;
    preM12Save.completedMissionIds = [
      ...ACT_1_MISSIONS.map((m) => m.id),
      'm7_emergency_lab_briefing',
      'm8_detention_lockdown',
      'm9_claw_machine_heist',
      'm10_jail_orb_interference',
      'm11_feedback_burnout',
    ];
    preM12Save.activeMissionId = 'm12_prism_fracture';
    preM12Save.activeStepIndex = 0;
    saveStoryProgress(preM12Save);

    const m12 = getStoryMissionById('m12_prism_fracture');
    assert.equal(m12.missionNumber, 12);
    assert.equal(m12.leadFighterId, 'white');
    assert.equal(getEffectiveStepLeadFighterId(m12, 0), 'white');
    assert.equal(getEffectiveStepLeadFighterId(m12, 1), 'green');

    // Verify Town Hall step stays clear of relay_town_hall (x=820)
    assert.ok(Math.abs(m12.steps[0].x - 820) >= 200, 'M12 Step 1 must stay clear of relay_town_hall');

    // Launch Mission 12 as White in town_centre
    const state = createExplorationState('town_centre', 1280, 720, 'green');
    assert.equal(beginStoryMission(state, 'm12_prism_fracture', { immediate: true }), true);
    assert.equal(state.player.avatarId, 'white');
    assert.equal(state.areaId, 'town_centre');
    assert.equal(state.npcs.some((n) => n.id === 'white'), false, 'Active player White must not duplicate');
    skipActiveStoryScene(state);

    // Step 1 in town_hall as White
    const hallState = createExplorationState('town_hall', 1280, 720, 'white');
    hallState.story = { ...state.story };
    hallState.player.x = m12.steps[0].x;
    stepExploration(hallState, makeInput({ interactPressed: true }), 1280, 720);
    assert.ok(hallState.story.activeScene);
    skipActiveStoryScene(hallState);
    assert.equal(hallState.story.activeStepIndex, 1);

    // Step 2 handoff to Green in town_centre
    assert.equal(handoffStoryStepLead(hallState, { immediate: true }), true);
    assert.equal(hallState.areaId, 'town_centre');
    assert.equal(hallState.player.avatarId, 'green');
    assert.equal(hallState.story.activeStepIndex, 1);
    assert.equal(hallState.npcs.some((n) => n.id === 'green'), false);

    // Trigger climactic Boss Phase 2 spar
    hallState.player.x = m12.steps[1].x;
    stepExploration(hallState, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(hallState);
    const m12Spar = consumeRequestedStorySpar(hallState);
    assert.ok(m12Spar, 'M12 Step 2 must request the climactic Boss Spar');
    assert.equal(m12Spar.spec.opponentId, 'white');
    assert.equal(m12Spar.spec.arenaTheme, 'town_centre');
    assert.equal(m12Spar.spec.isBoss, true);
    assert.equal(m12Spar.spec.bossPhase2Enabled, true);
    assert.equal(m12Spar.spec.bossTitle, 'PRISM FRACTURE OVERDRIVE');

    const m12Cfg = resolveStorySparConfig(m12Spar.spec, 12, 'standard');
    assert.equal(m12Cfg.bossPhase2Enabled, true);

    // Verify combat engine actually fires Boss Phase 2 Overdrive when boss crosses <= 50% HP
    const bossMatch = createMatchState({
      p1: 'green',
      p2: m12Spar.spec.opponentId,
      mode: 'vs_ai',
      aiDifficulty: m12Cfg.aiDifficulty,
      stageType: m12Cfg.stageType,
      arenaTheme: m12Spar.spec.arenaTheme,
      matchModifier: m12Cfg.matchModifier,
      bossTitle: m12Spar.spec.bossTitle,
      bossHpMult: m12Cfg.bossHpMult,
      bossDamageMult: m12Cfg.bossDamageMult,
      bossPhase2Enabled: m12Cfg.bossPhase2Enabled,
    });
    assert.equal(bossMatch.bossPhase2Enabled, true);
    assert.equal(bossMatch.bossPhase2Triggered, false);
    bossMatch.roundPhase = 'fighting';
    bossMatch.introDialogueActive = false;
    bossMatch.fighters[0].x = -34;
    bossMatch.fighters[1].x = 34;
    bossMatch.fighters[1].hp = Math.floor(bossMatch.fighters[1].maxHp * 0.5) + 20;
    for (let f = 0; f < 16; f++) {
      stepSimulation(
        bossMatch,
        { ...EMPTY_INPUT, heavy: true, heavyPressed: f === 0 },
        EMPTY_INPUT
      );
    }
    assert.equal(
      bossMatch.bossPhase2Triggered,
      true,
      'Boss Phase 2 Overdrive must trigger cleanly once boss drops <= 50% HP'
    );

    // Resolve win -> post-spar climax scene -> Act II Complete!
    assert.equal(resolvePendingStorySpar(hallState, true), true);
    assert.ok(hallState.story.activeScene, 'Post-spar Act II climax scene should open');
    skipActiveStoryScene(hallState);

    assert.equal(hallState.story.act1Completed, true);
    assert.equal(hallState.story.act2Completed, true);
    assert.equal(hallState.story.activeMissionId, null);
    assert.ok(hallState.story.completedMissionIds.includes('m12_prism_fracture'));
    assert.ok(hallState.story.storyToast?.title.includes('ACT II COMPLETE'));

    const hudSnap = buildExplorationHudSnapshot(hallState);
    assert.equal(hudSnap.story.act2Completed, true);
    assert.equal(hudSnap.story.activeMissionId, null);

    // Reload persistence: Post-Act-II Free Roam & Replay stays cleanly at activeMissionId: null
    const reloaded = loadStoryProgress();
    assert.equal(reloaded.act1Completed, true);
    assert.equal(reloaded.act2Completed, true);
    assert.equal(reloaded.activeMissionId, null);
    assert.equal(reloaded.completedMissionIds.length, 12);

    const reloadedState = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(reloadedState.story.act2Completed, true);
    assert.equal(reloadedState.story.activeMissionId, null);

    const titleSummary = buildStoryTitleCardSummary(reloaded);
    assert.equal(titleSummary.act1Completed, true);
    assert.equal(titleSummary.act2Completed, true);
    assert.equal(titleSummary.actLabel, 'ACT II COMPLETE · ACT III READY');
    assert.equal(titleSummary.ctaLabel, 'EXPLORE & REPLAY');

    // Backwards compatibility: legacy save without act2Completed field derives true when all 6 Act II missions are present
    store.set(
      SPECTRUM_LEAK_SAVE_KEY,
      JSON.stringify({
        version: 1,
        activeMissionId: 'm12_prism_fracture',
        activeStepIndex: 1,
        startedMissionIds: ALL_STORY_MISSIONS.map((m) => m.id),
        completedMissionIds: ALL_STORY_MISSIONS.map((m) => m.id),
        completedSideMissionIds: [],
        act1Completed: true,
      })
    );
    const legacyLoaded = loadStoryProgress();
    assert.equal(legacyLoaded.act2Completed, true);
    assert.equal(legacyLoaded.activeMissionId, null);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

// ---------------------------------------------------------------------------
// Phase 12 (Step 1) — 60FPS Story Cutscene Choreography, Camera Motion & Pacing
// ---------------------------------------------------------------------------

test('Phase 12: story actors enter with real 60fps locomotion, dust puffs, and settle cleanly at targets', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);

  assert.equal(
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
    true
  );
  const scene = state.story.activeScene;
  assert.ok(scene, 'Mission 1 opening scene should be active');
  assert.equal(scene.beatIndex, 0);
  assert.ok(scene.actors.length >= 2, 'Opening scene should stage multiple Colourite actors');

  const greenActor = scene.actors.find((a) => a.id === 'green');
  const blackActor = scene.actors.find((a) => a.id === 'black');
  const blueActor = scene.actors.find((a) => a.id === 'blue');
  assert.ok(
    greenActor && blackActor && blueActor,
    'Green, Black, and Blue should be staged in Mission 1 beat 0'
  );

  const initialGreenX = greenActor.x;
  const initialBlackX = blackActor.x;
  const initialGreenGap = Math.abs(greenActor.targetX - initialGreenX);
  const initialBlackGap = Math.abs(blackActor.targetX - initialBlackX);
  assert.ok(
    initialGreenGap > 10 || initialBlackGap > 10,
    'Initial entrance should spawn at least one actor offset from targetX so they walk/run into frame'
  );

  // Step 15 frames at 60fps: verify real spatial movement, walkCycle, moveSpeedRatio, and dust puffs
  for (let i = 0; i < 15; i++) {
    stepExploration(state, makeInput());
  }

  const movedGreenGap = Math.abs(greenActor.targetX - greenActor.x);
  const movedBlackGap = Math.abs(blackActor.targetX - blackActor.x);
  assert.ok(
    movedGreenGap < initialGreenGap || movedBlackGap < initialBlackGap,
    'Actors should actively close the distance to targetX across frames'
  );
  assert.ok(
    greenActor.walkCycle > 0 || blackActor.walkCycle > 0 || blueActor.walkCycle > 0,
    'Moving actors should advance walkCycle during 60fps locomotion'
  );
  assert.ok(
    scene.dustPuffs.length > 0,
    'Entrance / locomotion should spawn stage dust puffs'
  );

  // Step 75 more frames so all actors finish moving and settle cleanly on their marks
  for (let i = 0; i < 75; i++) {
    stepExploration(state, makeInput());
  }

  for (const actor of scene.actors) {
    assert.ok(
      Math.abs(actor.x - actor.targetX) < 1.5,
      `Actor ${actor.id} should settle cleanly at targetX (${actor.x} vs ${actor.targetX})`
    );
    assert.equal(
      actor.facing,
      actor.targetFacing,
      `Actor ${actor.id} should face targetFacing after settling`
    );
    assert.equal(actor.grounded, true, `Actor ${actor.id} should be grounded after settling`);
  }
});

test('Phase 12: beat transitions drive expressive poses, listener reactions, hops, camera shake and zoom', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  assert.equal(
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
    true
  );

  const scene = state.story.activeScene!;
  assert.ok(scene);

  // Beat 0: Green accuses (point_accuse) while Black crosses arms
  const green0 = scene.actors.find((a) => a.id === 'green')!;
  const black0 = scene.actors.find((a) => a.id === 'black')!;
  assert.equal(green0.pose, 'point_accuse');
  assert.equal(black0.pose, 'cross_arms');

  // Settle beat 0 then advance to beat 1 (Black shrugs, Green facepalms)
  for (let i = 0; i < 40; i++) stepExploration(state, makeInput());
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(scene.beatIndex, 1);

  const green1 = scene.actors.find((a) => a.id === 'green')!;
  const black1 = scene.actors.find((a) => a.id === 'black')!;
  assert.equal(black1.pose, 'shrug');
  assert.equal(green1.pose, 'facepalm');

  // Advance to beat 2 (static shockwave jolt, airborne hop, camera micro-shake & zoom in)
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(scene.beatIndex, 2);

  const green2 = scene.actors.find((a) => a.id === 'green')!;
  const blue2 = scene.actors.find((a) => a.id === 'blue')!;
  const black2 = scene.actors.find((a) => a.id === 'black')!;
  assert.equal(blue2.pose, 'shock_jolt');
  assert.equal(green2.pose, 'shock_jolt');
  assert.equal(green2.reaction, 'double_take');
  assert.equal(black2.pose, 'battle_stance');
  assert.ok(
    blue2.vy < 0 || (scene.hitStopFrames > 0 && blue2.pendingLaunchVy < 0),
    'Shockwave beat should launch Blue (immediately or right after hit-stop)'
  );
  assert.ok(scene.cameraShakeFrames > 0, 'Shockwave beat should trigger decaying camera micro-shake');
  assert.ok(scene.targetCameraZoom >= 1.24, 'Shockwave beat should zoom camera in dynamically');

  let sawNonZeroShake = false;
  let sawAirborne = false;
  for (let i = 0; i < 35; i++) {
    stepExploration(state, makeInput());
    if (Math.abs(scene.cameraShakeX) > 0.01 || Math.abs(scene.cameraShakeY) > 0.01) {
      sawNonZeroShake = true;
    }
    if (!blue2.grounded || blue2.y < blue2.groundY - 1) {
      sawAirborne = true;
    }
  }
  assert.equal(sawNonZeroShake, true, 'Camera micro-shake offsets should oscillate while active');
  assert.equal(sawAirborne, true, 'Shockwave hop should visibly lift Blue off groundY');

  // Step more frames until shake finishes decaying to 0 and camera zoom tracks target
  for (let i = 0; i < 60; i++) {
    stepExploration(state, makeInput());
  }
  assert.equal(scene.cameraShakeFrames, 0);
  assert.equal(scene.cameraShakeX, 0);
  assert.equal(scene.cameraShakeY, 0);
  assert.ok(
    Math.abs(state.camera.zoom - scene.targetCameraZoom) < 0.08,
    `Camera zoom (${state.camera.zoom}) should smoothly track targetCameraZoom (${scene.targetCameraZoom})`
  );
});

test('Phase 12: replayActiveStoryScene restarts cleanly, skip and full completion clear activeScene', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  assert.equal(
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
    true
  );

  // Advance two beats and step frames
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(advanceStorySceneBeat(state), true);
  for (let i = 0; i < 20; i++) stepExploration(state, makeInput());
  assert.equal(state.story.activeScene?.beatIndex, 2);

  // Replay restarts cleanly from beat 0 with fresh entrance offsets
  assert.equal(replayActiveStoryScene(state), true);
  assert.ok(state.story.activeScene);
  assert.equal(state.story.activeScene.beatIndex, 0);
  assert.equal(state.story.activeScene.beatFrame, 0);
  assert.equal(state.story.activeScene.autoAdvance, false);
  const hasEntranceOffset = state.story.activeScene.actors.some(
    (a) => Math.abs(a.x - a.targetX) > 10
  );
  assert.equal(hasEntranceOffset, true, 'Replay should re-trigger fresh actor entrance movement');

  // Stepping through every beat completes and clears activeScene cleanly
  let guard = 0;
  while (state.story.activeScene && guard < 20) {
    advanceStorySceneBeat(state);
    guard++;
  }
  assert.equal(state.story.activeScene, null, 'Advancing past final beat should clear activeScene');
  assert.equal(replayActiveStoryScene(state), false, 'Replay returns false when no scene is active');

  // Re-open Mission 1 and verify skip clears cleanly
  resetExplorationStoryProgress(state);
  assert.equal(
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
    true
  );
  assert.ok(state.story.activeScene);
  skipActiveStoryScene(state);
  assert.equal(state.story.activeScene, null, 'Skip should cleanly close activeScene');
});

test('Phase 12: all Act I & Act II story cutscene dialogue lines stay punchy and cartoon-paced', () => {
  const MAX_BEAT_LINE_CHARS = 128;
  const allBeats: Array<{ label: string; line: string }> = [];

  for (const mission of ALL_STORY_MISSIONS) {
    mission.openingScene.beats.forEach((b, i) => {
      allBeats.push({ label: `${mission.id}.opening[${i}]`, line: b.line });
      b.choices?.forEach((c) => {
        allBeats.push({
          label: `${mission.id}.opening[${i}].choice(${c.id})`,
          line: c.responseBeat.line,
        });
        c.followUpBeats?.forEach((fb, fIdx) => {
          allBeats.push({
            label: `${mission.id}.opening[${i}].choice(${c.id}).followUp[${fIdx}]`,
            line: fb.line,
          });
        });
      });
    });
    mission.steps.forEach((step, sIdx) => {
      step.scene.beats.forEach((b, i) => {
        allBeats.push({ label: `${mission.id}.step[${sIdx}].scene[${i}]`, line: b.line });
        b.choices?.forEach((c) => {
          allBeats.push({
            label: `${mission.id}.step[${sIdx}].choice(${c.id})`,
            line: c.responseBeat.line,
          });
          c.followUpBeats?.forEach((fb, fIdx) => {
            allBeats.push({
              label: `${mission.id}.step[${sIdx}].choice(${c.id}).followUp[${fIdx}]`,
              line: fb.line,
            });
          });
        });
      });
      step.postSparScene?.beats.forEach((b, i) => {
        allBeats.push({ label: `${mission.id}.step[${sIdx}].postSpar[${i}]`, line: b.line });
      });
    });
  }

  for (const side of ALL_STORY_SIDE_MISSIONS) {
    side.scene.beats.forEach((b, i) => {
      allBeats.push({ label: `side:${side.id}[${i}]`, line: b.line });
    });
  }

  assert.ok(allBeats.length >= 120, 'Should audit all Act I & Act II story beats');
  const violations: string[] = [];
  for (const entry of allBeats) {
    assert.ok(entry.line.trim().length > 0, `${entry.label} must not be empty`);
    assert.equal(
      entry.line.includes('[PLACEHOLDER'),
      false,
      `${entry.label} must never contain placeholder strings`
    );
    if (entry.line.length > MAX_BEAT_LINE_CHARS) {
      violations.push(`${entry.label} (${entry.line.length} chars): "${entry.line}"`);
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Story beat lines should remain concise (<= ${MAX_BEAT_LINE_CHARS} chars) for crisp cartoon pacing`
  );
});

// ---------------------------------------------------------------------------
// Phase 12 (Step 2) — Peak Cartoon Cinematography, Entrances/Exits, Slams & Camera Pans
// ---------------------------------------------------------------------------

test('Phase 12 Step 2: hit-stop micro-freeze releases knockback slam arc, landing shockwave, and safe area bounds', () => {
  const state = createExplorationState('rainbow_mart', 1280, 720, 'black');
  resetExplorationStoryProgress(state);
  state.story.completedMissionIds = ACT_1_MISSIONS.slice(0, 4).map((m) => m.id);
  assert.equal(
    beginStoryMission(state, 'm5_not_my_problem', { immediate: true }),
    true
  );

  const scene = state.story.activeScene!;
  assert.ok(scene);
  // Advance to Beat 1 (violent violet arc slams Black back with WHAM! callout & hit-stop)
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(scene.beatIndex, 1);

  const black = scene.actors.find((a) => a.id === 'black')!;
  assert.ok(black);
  assert.equal(scene.hitStopFrames, 5, 'Heavy impact beat should arm 5-frame hit-stop');
  assert.equal(black.knockbackActive, true);
  assert.equal(black.slamPending, true);
  assert.ok(black.pendingLaunchVy < -5, 'Hit-stop should hold upward knockback velocity until release');
  assert.ok(
    scene.comicCallouts.some((c) => c.text === 'WHAM!'),
    'Heavy beat should spawn WHAM! ink-comic starburst callout'
  );

  const xDuringHitStop = black.x;
  // Step 2 frames: still inside hit-stop, actor position stays frozen on impact frame
  for (let i = 0; i < 2; i++) stepExploration(state, makeInput());
  assert.ok(scene.hitStopFrames > 0);
  assert.equal(black.x, xDuringHitStop, 'Actor position should freeze during hit-stop frames');

  // Step 4 more frames: hit-stop completes and releases the airborne knockback arc
  for (let i = 0; i < 4; i++) stepExploration(state, makeInput());
  assert.equal(scene.hitStopFrames, 0);
  assert.equal(black.grounded, false, 'Black should launch airborne once hit-stop ends');
  assert.ok(black.y < black.groundY - 1, 'Black should arc visibly above groundY');

  // Step 60 frames until landing slam + settle
  let sawSlamSquash = false;
  let sawImpactRing = false;
  for (let i = 0; i < 60; i++) {
    stepExploration(state, makeInput());
    if (black.landSquashFrames >= 12 && black.squashX > 1.15) {
      sawSlamSquash = true;
    }
    if (scene.impactRings.length > 0) {
      sawImpactRing = true;
    }
  }

  assert.equal(sawSlamSquash, true, 'Slam landing should trigger heavy cartoon landing squash');
  assert.equal(sawImpactRing, true, 'Slam/knockback should spawn localized shockwave impact rings');
  assert.equal(black.grounded, true, 'Actor must settle cleanly grounded after slam');
  assert.equal(black.slamPending, false);
  const minSafe = state.area.wallThickness + 68;
  const maxSafe = state.area.worldWidth - state.area.wallThickness - 68;
  assert.ok(
    black.x >= minSafe && black.x <= maxSafe,
    `Actor x (${black.x}) must remain safely clamped inside area bounds [${minSafe}, ${maxSafe}]`
  );
});

test('Phase 12 Step 2: multi-actor entrances (drop_in & startsOffstage side_dash) and clean off-frame exits work without duplicates', () => {
  // 1) Mission 1 Beat 4: Green dashes cleanly off-frame via exit: 'dash_left'
  const m1State = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(m1State);
  assert.equal(
    beginStoryMission(m1State, 'm1_rent_day_static_shock', { immediate: true }),
    true
  );
  const m1Scene = m1State.story.activeScene!;
  assert.ok(
    m1Scene.comicCallouts.some((c) => c.text === 'SKID!'),
    'Mission 1 Beat 0 entrance should pop SKID! callout'
  );
  // Advance to final Beat 3 (Green exits dash_left with WHOOSH!)
  for (let b = 0; b < 3; b++) {
    assert.equal(advanceStorySceneBeat(m1State), true);
  }
  const greenExit = m1Scene.actors.find((a) => a.id === 'green')!;
  assert.equal(greenExit.exiting, true, 'Green should enter exiting dash state on final opening beat');
  assert.equal(greenExit.visible, true);
  assert.ok(
    m1Scene.comicCallouts.some((c) => c.text === 'WHOOSH!'),
    'Exit dash should pop WHOOSH! comic callout'
  );
  for (let i = 0; i < 65; i++) stepExploration(m1State, makeInput());
  assert.equal(greenExit.exiting, false);
  assert.equal(greenExit.visible, false, 'Exited actor should hide cleanly once off-frame');

  // 2) Mission 12 Step 1 (Town Hall): Green starts offstage (visible=false) until Beat 2 side_dash entrance!
  const m12State = createExplorationState('town_hall', 1280, 720, 'white');
  resetExplorationStoryProgress(m12State);
  m12State.story.act1Completed = true;
  m12State.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.slice(0, 5).map((m) => m.id),
  ];
  assert.equal(
    beginStoryMission(m12State, 'm12_prism_fracture', { immediate: true }),
    true
  );
  skipActiveStoryScene(m12State);
  // Move White to Town Hall conduit and interact to launch Step 1 scene
  const m12 = getStoryMissionById('m12_prism_fracture');
  const step1 = m12.steps[0];
  m12State.player.x = step1.x;
  m12State.player.y = step1.y;
  stepExploration(m12State, makeInput({ interactPressed: true }));
  // If we were still in town_centre, switch directly to town_hall
  if (!m12State.story.activeScene) {
    const hallState = createExplorationState('town_hall', 1280, 720, 'white');
    hallState.story.act1Completed = true;
    hallState.story.completedMissionIds = [...m12State.story.completedMissionIds];
    hallState.story.activeMissionId = 'm12_prism_fracture';
    hallState.story.activeStepIndex = 0;
    hallState.story.startedMissionIds = ['m12_prism_fracture'];
    hallState.player.x = step1.x;
    hallState.player.y = step1.y;
    stepExploration(hallState, makeInput({ interactPressed: true }));
    const hallScene = hallState.story.activeScene!;
    assert.ok(hallScene, 'Mission 12 Step 1 scene should launch in Town Hall');
    const greenBeat0 = hallScene.actors.find((a) => a.id === 'green')!;
    assert.equal(greenBeat0.visible, false, 'Green should start hidden offstage on Beat 0');
    assert.equal(advanceStorySceneBeat(hallState), true); // Beat 1 (Teal gavel WHAM!)
    assert.equal(hallScene.actors.find((a) => a.id === 'green')!.visible, false);
    assert.equal(advanceStorySceneBeat(hallState), true); // Beat 2 (Green bursts in via side_dash!)
    const greenBeat2 = hallScene.actors.find((a) => a.id === 'green')!;
    assert.equal(greenBeat2.visible, true, 'Green should enter visibly via side_dash on Beat 2');
    assert.ok(Math.abs(greenBeat2.x - greenBeat2.targetX) > 40, 'side_dash entrance starts well off-mark');
    for (let i = 0; i < 60; i++) stepExploration(hallState, makeInput());
    assert.ok(Math.abs(greenBeat2.x - greenBeat2.targetX) < 2, 'Green settles cleanly at mark');
    assert.equal(greenBeat2.grounded, true);
  }
});

test('Phase 12 Step 2: beat camera X pan and zoom interpolate smoothly without jarring snaps and callouts expire cleanly', () => {
  const state = createExplorationState('sandy_desert', 1280, 720, 'white');
  resetExplorationStoryProgress(state);
  state.story.completedMissionIds = ACT_1_MISSIONS.slice(0, 2).map((m) => m.id);
  assert.equal(
    beginStoryMission(state, 'm3_uncalibrated_test', { immediate: true }),
    true
  );

  const scene = state.story.activeScene!;
  assert.ok(scene);
  // Settle Beat 0 (cameraPanOffsetX: -34)
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput());
  const camXBeat0 = state.camera.x;
  assert.equal(scene.cameraPanOffsetX, -34);

  // Advance to Beat 1 (White, cameraPanOffsetX: +28): camera X should glide smoothly rightward across frames
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(scene.cameraPanOffsetX, 28);
  const camAfter1Frame = (() => {
    stepExploration(state, makeInput());
    return state.camera.x;
  })();
  // Smooth interpolation: single frame moves only a fraction of total pan (no jarring snap)
  assert.ok(
    Math.abs(camAfter1Frame - camXBeat0) < 25,
    'Camera X should interpolate smoothly on beat transition instead of snapping'
  );

  for (let i = 0; i < 45; i++) stepExploration(state, makeInput());
  assert.ok(
    state.camera.x > camXBeat0 + 20,
    `Camera X (${state.camera.x}) should pan smoothly right from Beat 0 (${camXBeat0}) toward Beat 1 pan target`
  );

  // Comic callouts from Beat 0 (CRACK!) should have expired cleanly after ~90 frames
  assert.equal(
    scene.comicCallouts.length,
    0,
    'Comic starburst callouts should expire cleanly once their lifetime ends'
  );
});

// ---------------------------------------------------------------------------
// Phase 13A — Act III Part 1 ("Full-Spectrum Reckoning", Missions 13–15)
// ---------------------------------------------------------------------------

test('Phase 13A & 13B: Full Act III (Missions 13-18) registry, British English, zero placeholders, and Phase 12 Step 2 choreography specs', () => {
  assert.equal(ACT_3_MISSIONS.length, 6);
  assert.equal(ALL_STORY_MISSIONS.length, 30);
  assert.equal(UPCOMING_STORY_ROADMAP.length, 0);
  assert.deepEqual(
    ACT_3_MISSIONS.map((m) => m.missionNumber),
    [13, 14, 15, 16, 17, 18]
  );
  assert.deepEqual(
    UPCOMING_STORY_ROADMAP.map((r) => r.missionNumber),
    []
  );

  const usRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|tires|meters|honor|curb)\b/i;

  let sawHitStop = false;
  let sawKnockback = false;
  let sawCallout = false;
  let sawCameraPan = false;
  let sawEntrance = false;
  let sawExit = false;

  for (const m of ACT_3_MISSIONS) {
    assert.equal(m.act, 3);
    assert.equal(getStoryMissionByNumber(m.missionNumber)?.id, m.id);
    assert.equal(getStoryMissionById(m.id)?.id, m.id);
    assert.ok(EXPLORATION_AREAS[m.startAreaId], `Act III start area ${m.startAreaId} must exist`);
    assert.ok(m.openingScene.beats.length >= 3, `${m.id} opening scene must have >= 3 beats`);
    assert.ok(m.steps.length >= 1, `${m.id} must have >= 1 step`);
    const act3CombatIds = new Set([
      'm13_house_meeting_for_real',
      'm15_order_in_the_court',
      'm16_two_against_the_dunes',
      'm18_full_spectrum_finale',
    ]);
    assert.equal(
      m.steps.some((st) => Boolean(st.triggersSpar)),
      act3CombatIds.has(m.id),
      `${m.id} combat status must match the Act III pacing pass`
    );

    // Verify world staging definition exists and all coordinates are safely inside area bounds
    const staging = ACT_1_WORLD_STAGING[m.id];
    assert.ok(staging, `${m.id} must have a world staging definition`);
    const clueArea = EXPLORATION_AREAS[staging.preMissionClue.areaId];
    assert.ok(
      staging.preMissionClue.x > clueArea.wallThickness + 60 &&
        staging.preMissionClue.x < clueArea.worldWidth - clueArea.wallThickness - 60,
      `${m.id} pre-mission clue x must stay inside area bounds`
    );
    for (const actorSpec of [
      ...staging.preMissionActors,
      ...Object.values(staging.activeStepActors).flat(),
    ]) {
      const a = EXPLORATION_AREAS[actorSpec.areaId];
      assert.ok(
        actorSpec.x > a.wallThickness + 50 && actorSpec.x < a.worldWidth - a.wallThickness - 50,
        `${m.id} staged actor ${actorSpec.id} x=${actorSpec.x} must stay inside ${actorSpec.areaId} bounds`
      );
    }

    const allScenes = [
      m.openingScene,
      ...m.steps.flatMap((st) => [st.scene, st.postSparScene].filter(Boolean)),
    ];
    for (const sc of allScenes) {
      if (!sc) continue;
      for (const b of sc.beats) {
        assert.equal(b.line.includes('[PLACEHOLDER'), false, `${sc.id} must never contain placeholders`);
        assert.equal(usRegex.test(b.line), false, `US spelling in ${sc.id}: ${b.line}`);
        assert.equal(usRegex.test(b.stageDirection), false, `US spelling in ${sc.id} stageDirection`);
        if (b.hitStopFrames && b.hitStopFrames > 0) sawHitStop = true;
        if (b.impactCallout) sawCallout = true;
        if (typeof b.cameraPanOffsetX === 'number' && b.cameraPanOffsetX !== 0) sawCameraPan = true;
        for (const st of Object.values(b.actorStates ?? {})) {
          if (st?.knockbackX) sawKnockback = true;
          if (st?.callout) sawCallout = true;
          if (st?.enter) sawEntrance = true;
          if (st?.exit) sawExit = true;
        }
        for (const ch of b.choices ?? []) {
          assert.equal(usRegex.test(ch.label), false, `US spelling in choice ${ch.id}`);
          assert.equal(usRegex.test(ch.responseBeat.line), false, `US spelling in choice response ${ch.id}`);
          for (const fb of ch.followUpBeats ?? []) {
            assert.equal(fb.line.includes('[PLACEHOLDER'), false, `Follow-up ${ch.id} must not contain placeholders`);
            assert.equal(usRegex.test(fb.line), false, `US spelling in choice follow-up ${ch.id}: ${fb.line}`);
          }
        }
      }
    }
  }

  assert.equal(sawHitStop, true, 'Act III Part 1 must use hit-stop micro-freeze beats');
  assert.equal(sawKnockback, true, 'Act III Part 1 must use knockback choreography');
  assert.equal(sawCallout, true, 'Act III Part 1 must use comic starburst callouts');
  assert.equal(sawCameraPan, true, 'Act III Part 1 must use dynamic camera X-panning');
  assert.equal(sawEntrance, true, 'Act III Part 1 must use multi-actor mid-scene entrances');
  assert.equal(sawExit, true, 'Act III Part 1 must use clean off-frame exits');
});

test('Phase 13A: Mission 13 ("House Meeting (For Real)") 6-cast opening choreography, staging anti-duplication, choice & spar flow', () => {
  const m13 = getStoryMissionById('m13_house_meeting_for_real');
  assert.equal(m13.missionNumber, 13);
  assert.equal(m13.act, 3);
  assert.equal(m13.leadFighterId, 'green');
  assert.equal(m13.openingScene.actors.length, 6, 'Mission 13 opening should stage all 6 Colourites');

  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.act2Completed = true;
  state.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
  ];
  state.story.activeMissionId = 'm13_house_meeting_for_real';

  // Pre-mission staging in greens_living_room enforces strict anti-duplication
  const preNpcs = spawnNpcsForArea(
    'greens_living_room',
    'green',
    undefined,
    state.characterLocations,
    state.story
  );
  assert.equal(preNpcs.some((n) => n.id === 'green'), false, 'Active player Green must never duplicate');
  for (const id of ['blue', 'orange', 'black', 'red'] as const) {
    assert.equal(
      preNpcs.filter((n) => n.id === id).length,
      1,
      `Pre-mission staged ${id} must appear exactly once`
    );
  }

  // Launch Mission 13 and verify Red/White start offstage until their beat entrances
  assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
  assert.equal(state.player.avatarId, 'green');
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(state.npcs.some((n) => n.id === 'green'), false);
  const openingScene = state.story.activeScene!;
  assert.ok(openingScene);
  assert.equal(openingScene.actors.find((a) => a.id === 'red')?.visible, false);
  assert.equal(openingScene.actors.find((a) => a.id === 'white')?.visible, false);

  // Beat 1: Red bursts in via side_dash with BOOM! + hit-stop
  assert.equal(advanceStorySceneBeat(state), true);
  assert.equal(openingScene.actors.find((a) => a.id === 'red')?.visible, true);
  assert.ok(openingScene.comicCallouts.some((c) => c.text === 'BOOM!'));
  assert.ok(openingScene.hitStopFrames > 0);
  skipActiveStoryScene(state);

  // Step 1: Sofa briefing with branching StoryBeatChoice (strict_five_step -> standard)
  state.player.x = m13.steps[0].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.story.activeScene);
  let guard = 0;
  while (
    state.story.activeScene &&
    !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(state);
    guard += 1;
  }
  assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice, true);
  assert.equal(selectStoryBeatChoice(state, 'strict_five_step'), true);
  skipActiveStoryScene(state);
  assert.equal(state.story.activeStepIndex, 1);
  assert.equal(state.story.pendingStepSparModifier, 'standard');

  // Step 2: Living room showdown launches warm_room spar vs Black with chosen modifier
  state.player.x = m13.steps[1].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(state);
  const m13Spar = consumeRequestedStorySpar(state);
  assert.ok(m13Spar);
  assert.equal(m13Spar.spec.opponentId, 'black');
  assert.equal(m13Spar.spec.arenaTheme, 'warm_room');
  assert.equal(m13Spar.spec.matchModifier, 'standard');
  assert.equal(resolvePendingStorySpar(state, true), true);
  skipActiveStoryScene(state);

  assert.ok(state.story.completedMissionIds.includes('m13_house_meeting_for_real'));
  assert.equal(state.story.activeMissionId, 'm14_route_16_blitz');
  assert.equal(state.story.act1Completed, true);
  assert.equal(state.story.act2Completed, true);

  // Aftermath mood overrides apply cleanly in greens_living_room
  const aftermath = resolveAreaStoryWorldStaging('greens_living_room', state.story);
  assert.equal(aftermath.aftermathMoodOverrides.green, 'focused');
});

test('Phase 13A: Mission 14 ("Route 16 Blitz") relay handoff & Mission 15 ("Order in the Court") courtroom choice and progression', () => {
  // 1. Mission 14: Orange -> Black mid-mission relay handoff + hyper_flow spar vs Red
  const m14 = getStoryMissionById('m14_route_16_blitz');
  assert.equal(m14.missionNumber, 14);
  assert.equal(m14.leadFighterId, 'orange');
  assert.equal(getEffectiveStepLeadFighterId(m14, 0), 'orange');
  assert.equal(getEffectiveStepLeadFighterId(m14, 1), 'black');
  assert.ok(Math.abs(m14.steps[0].x - 1365) >= 200, 'M14 Step 1 stays clear of waffle_stand_rush');
  assert.ok(Math.abs(m14.steps[0].x - 2240) >= 200, 'M14 Step 1 stays clear of relay_neighbourhood');

  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.act2Completed = true;
  state.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
    'm13_house_meeting_for_real',
  ];

  assert.equal(beginStoryMission(state, 'm14_route_16_blitz', { immediate: true }), true);
  assert.equal(state.player.avatarId, 'orange');
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.equal(state.npcs.some((n) => n.id === 'orange'), false);
  skipActiveStoryScene(state);

  // Step 1 in neighbourhood_street
  state.player.x = m14.steps[0].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.story.activeScene);
  skipActiveStoryScene(state);
  assert.equal(state.story.activeStepIndex, 1);

  // Mid-mission handoff Orange -> Black in town_centre
  assert.equal(handoffStoryStepLead(state, { immediate: true }), true);
  assert.equal(state.player.avatarId, 'black');
  assert.equal(state.areaId, 'town_centre');
  assert.equal(state.npcs.some((n) => n.id === 'black'), false);

  state.player.x = m14.steps[1].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  let m14Guard = 0;
  while (
    state.story.activeScene &&
    !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
    m14Guard < 10
  ) {
    advanceStorySceneBeat(state);
    m14Guard += 1;
  }
  assert.equal(selectStoryBeatChoice(state, 'm14_orb_bank_shot'), true);
  skipActiveStoryScene(state);
  assert.equal(consumeRequestedStorySpar(state), null);
  assert.ok(state.story.completedMissionIds.includes('m14_route_16_blitz'));
  assert.equal(state.story.activeMissionId, 'm15_order_in_the_court');

  // 2. Mission 15: Blue in town_centre -> town_hall courtroom hearing + branching choice + spar vs White
  const m15 = getStoryMissionById('m15_order_in_the_court');
  assert.equal(m15.missionNumber, 15);
  assert.equal(m15.leadFighterId, 'blue');
  assert.ok(Math.abs(m15.steps[0].x - 820) >= 200, 'M15 Step 1 stays clear of relay_town_hall');
  assert.ok(Math.abs(m15.steps[1].x - 820) >= 200, 'M15 Step 2 stays clear of relay_town_hall');

  assert.equal(beginStoryMission(state, 'm15_order_in_the_court', { immediate: true }), true);
  assert.equal(state.player.avatarId, 'blue');
  assert.equal(state.areaId, 'town_centre');
  skipActiveStoryScene(state);

  const hallState = createExplorationState('town_hall', 1280, 720, 'blue');
  hallState.story = { ...state.story };
  hallState.player.x = m15.steps[0].x;
  stepExploration(hallState, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(hallState.story.activeScene);
  let guard = 0;
  while (
    hallState.story.activeScene &&
    !buildExplorationHudSnapshot(hallState).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(hallState);
    guard += 1;
  }
  assert.equal(buildExplorationHudSnapshot(hallState).story.activeScene?.awaitingChoice, true);
  assert.equal(selectStoryBeatChoice(hallState, 'contempt_gambit'), true);
  skipActiveStoryScene(hallState);
  assert.equal(hallState.story.activeStepIndex, 1);
  assert.equal(hallState.story.pendingStepSparModifier, 'hyper_flow');

  hallState.player.x = m15.steps[1].x;
  stepExploration(hallState, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(hallState);
  const m15Spar = consumeRequestedStorySpar(hallState);
  assert.ok(m15Spar);
  assert.equal(m15Spar.spec.opponentId, 'white');
  assert.equal(m15Spar.spec.arenaTheme, 'town_hall');
  assert.equal(m15Spar.spec.matchModifier, 'hyper_flow');
  assert.equal(resolvePendingStorySpar(hallState, true), true);
  skipActiveStoryScene(hallState);

  assert.ok(hallState.story.completedMissionIds.includes('m15_order_in_the_court'));
  assert.equal(hallState.story.activeMissionId, 'm16_two_against_the_dunes');
  assert.equal(hallState.story.act1Completed, true);
  assert.equal(hallState.story.act2Completed, true);
  assert.equal(hallState.story.act3Completed, false);
  assert.ok(hallState.story.storyToast?.title.includes('Two Against the Dunes'));
  assert.equal(buildExplorationHudSnapshot(hallState).story.act3Part1Completed, true);
  assert.equal(buildExplorationHudSnapshot(hallState).story.act3Completed, false);
});

test('Phase 13A: Act II to Act III persistence preserves act1Completed/act2Completed across reload without re-triggering completed missions', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // 1. Seed Act I + Act II completed (12/18) -> Act III ready cleanly with activeMissionId null
    const postAct2Save = createDefaultStorySave();
    postAct2Save.act1Completed = true;
    postAct2Save.act2Completed = true;
    postAct2Save.completedMissionIds = [
      ...ACT_1_MISSIONS.map((m) => m.id),
      ...ACT_2_MISSIONS.map((m) => m.id),
    ];
    postAct2Save.activeMissionId = null;
    saveStoryProgress(postAct2Save);

    assert.equal(
      getNextUncompletedAct3Mission(postAct2Save.completedMissionIds)?.id,
      'm13_house_meeting_for_real'
    );

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    const preHud = buildExplorationHudSnapshot(state);
    assert.equal(preHud.story.act1Completed, true);
    assert.equal(preHud.story.act2Completed, true);
    assert.equal(preHud.story.act3Part1Completed, false);
    assert.equal(preHud.story.activeMissionId, null);
    assert.equal(preHud.story.nextMissionId, 'm13_house_meeting_for_real');

    // 2. Player launches Mission 13 and exits/reloads -> Mission 13 checkpoint persists while act1/act2 stay true
    assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
    skipActiveStoryScene(state);

    const midAct3Loaded = loadStoryProgress();
    assert.equal(midAct3Loaded.act1Completed, true);
    assert.equal(midAct3Loaded.act2Completed, true);
    assert.equal(midAct3Loaded.activeMissionId, 'm13_house_meeting_for_real');
    const midSummary = buildStoryTitleCardSummary(midAct3Loaded);
    assert.equal(midSummary.actLabel, 'ACT III · MISSION 13/30');
    assert.equal(midSummary.ctaLabel, 'RESUME ACT III');

    // 3. Replaying completed Mission 12 does NOT overwrite persistence or re-trigger M12 on reload
    assert.equal(beginStoryMission(state, 'm12_prism_fracture', { immediate: true }), true);
    skipActiveStoryScene(state);
    const replayLoaded = loadStoryProgress();
    assert.equal(replayLoaded.act1Completed, true);
    assert.equal(replayLoaded.act2Completed, true);
    assert.equal(
      replayLoaded.activeMissionId,
      null,
      'Replaying a completed Act II mission must never re-arm it on reload'
    );

    // 4. First 15 missions cleared -> Act III Part 1 Cleared, Finale Ready
    const all15Save = createDefaultStorySave();
    all15Save.act1Completed = true;
    all15Save.act2Completed = true;
    all15Save.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 15).map((m) => m.id);
    all15Save.activeMissionId = null;
    saveStoryProgress(all15Save);
    const mid15Loaded = loadStoryProgress();
    assert.equal(mid15Loaded.completedMissionIds.length, 15);
    assert.equal(mid15Loaded.act3Completed, false);
    const mid15Summary = buildStoryTitleCardSummary(mid15Loaded);
    assert.equal(mid15Summary.actLabel, 'ACT III PART 1 COMPLETE · FINALE READY');
    assert.equal(mid15Summary.ctaLabel, 'EXPLORE & REPLAY');

    // 5. All 18 missions cleared -> clean Free Roam state and Campaign Complete title summary
    const all18Save = createDefaultStorySave();
    all18Save.act1Completed = true;
    all18Save.act2Completed = true;
    all18Save.act3Completed = true;
    all18Save.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 18).map((m) => m.id);
    all18Save.activeMissionId = null;
    saveStoryProgress(all18Save);
    const finalLoaded = loadStoryProgress();
    assert.equal(finalLoaded.completedMissionIds.length, 18);
    assert.equal(finalLoaded.act3Completed, true);
    assert.equal(finalLoaded.activeMissionId, null);
    const finalSummary = buildStoryTitleCardSummary(finalLoaded);
    assert.equal(finalSummary.actLabel, 'ACT III COMPLETE · ACT IV READY');
    assert.equal(finalSummary.ctaLabel, 'EXPLORE & REPLAY');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

// ---------------------------------------------------------------------------
// Phase 13B — Act III Finale (Missions 16–18) & Reactive Multi-Beat Choices
// ---------------------------------------------------------------------------

test('Phase 13B: Mission 16 ("Two Against the Dunes") 1-step desert recon with 2-beat branching choices & desert-grounded dialogue', () => {
  const m16 = getStoryMissionById('m16_two_against_the_dunes');
  assert.equal(m16.missionNumber, 16);
  assert.equal(m16.act, 3);
  assert.equal(m16.leadFighterId, 'black');
  assert.equal(m16.startAreaId, 'sandy_desert');
  assert.equal(m16.steps.length, 1, 'Mission 16 should use a tight 1-step desert recon/breach structure');

  // Verify Missions 16 & 17 stay strictly desert/lab-grounded (no house break-in mix-ups)
  const houseLeakRegex = /\b(broke into (the )?house|front door|oak lane|living room)\b/i;
  for (const id of ['m16_two_against_the_dunes', 'm17_core_meltdown'] as const) {
    const m = getStoryMissionById(id);
    const scenes = [
      m.openingScene,
      ...m.steps.flatMap((s) => [s.scene, s.postSparScene].filter(Boolean)),
    ];
    for (const sc of scenes) {
      if (!sc) continue;
      for (const b of sc.beats) {
        assert.equal(houseLeakRegex.test(b.line), false, `${sc.id} must not confuse desert/lab with house: "${b.line}"`);
        for (const ch of b.choices ?? []) {
          assert.equal(houseLeakRegex.test(ch.responseBeat.line), false, `${ch.id} must stay desert/lab grounded`);
          for (const fb of ch.followUpBeats ?? []) {
            assert.equal(houseLeakRegex.test(fb.line), false, `${ch.id} follow-up must stay desert/lab grounded`);
          }
        }
      }
    }
  }

  // Test Branch A ("stealth_breach" -> 2-beat branch + standard modifier)
  const stateA = createExplorationState('sandy_desert', 1280, 720, 'green');
  resetExplorationStoryProgress(stateA);
  stateA.story.act1Completed = true;
  stateA.story.act2Completed = true;
  stateA.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 15).map((m) => m.id);
  assert.equal(beginStoryMission(stateA, 'm16_two_against_the_dunes', { immediate: true }), true);
  assert.equal(stateA.player.avatarId, 'black');
  assert.equal(stateA.npcs.some((n) => n.id === 'black'), false);
  skipActiveStoryScene(stateA);

  stateA.player.x = m16.steps[0].x;
  stepExploration(stateA, makeInput({ interactPressed: true }), 1280, 720);
  let guard = 0;
  while (
    stateA.story.activeScene &&
    !buildExplorationHudSnapshot(stateA).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(stateA);
    guard += 1;
  }
  assert.equal(buildExplorationHudSnapshot(stateA).story.activeScene?.awaitingChoice, true);
  assert.equal(selectStoryBeatChoice(stateA, 'stealth_breach'), true);

  // Beat 0 of 2-beat choice branch: choiceBranchRemaining === 1, choiceResponseIndex === 0
  const hudBranch0 = buildExplorationHudSnapshot(stateA).story.activeScene!;
  assert.equal(hudBranch0.selectedChoiceId, 'stealth_breach');
  assert.equal(hudBranch0.choiceResponseIndex, 0);
  assert.equal(hudBranch0.choiceBranchRemaining, 1);
  const key0 = buildDialogueTypewriterKey({
    storySceneId: hudBranch0.sceneId,
    storyBeatIndex: hudBranch0.beatIndex,
    storyChoiceId: hudBranch0.selectedChoiceId,
    storyChoiceIndex: hudBranch0.choiceResponseIndex,
  });

  // Advance to follow-up beat (Beat 1 of 2-beat choice branch): choiceResponseIndex === 1, remaining === 0
  assert.equal(advanceStorySceneBeat(stateA), true);
  const hudBranch1 = buildExplorationHudSnapshot(stateA).story.activeScene!;
  assert.equal(hudBranch1.selectedChoiceId, 'stealth_breach');
  assert.equal(hudBranch1.choiceResponseIndex, 1);
  assert.equal(hudBranch1.choiceBranchRemaining, 0);
  assert.equal(hudBranch1.beat.speakerId, 'white');
  const key1 = buildDialogueTypewriterKey({
    storySceneId: hudBranch1.sceneId,
    storyBeatIndex: hudBranch1.beatIndex,
    storyChoiceId: hudBranch1.selectedChoiceId,
    storyChoiceIndex: hudBranch1.choiceResponseIndex,
  });
  assert.notEqual(key0, key1, 'Each follow-up beat in a multi-beat choice must yield a distinct typewriter key');

  // Advancing once more finalizes the scene and launches the sandy_desert spar vs White with 'standard'
  assert.equal(advanceStorySceneBeat(stateA), false);
  const sparA = consumeRequestedStorySpar(stateA);
  assert.ok(sparA);
  assert.equal(sparA.spec.opponentId, 'white');
  assert.equal(sparA.spec.arenaTheme, 'sandy_desert');
  assert.equal(sparA.spec.matchModifier, 'standard');

  // Test Branch B ("red_breach" -> 2-beat branch + prop_frenzy modifier + comic callout)
  const stateB = createExplorationState('sandy_desert', 1280, 720, 'black');
  resetExplorationStoryProgress(stateB);
  stateB.story.act1Completed = true;
  stateB.story.act2Completed = true;
  stateB.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 15).map((m) => m.id);
  assert.equal(beginStoryMission(stateB, 'm16_two_against_the_dunes', { immediate: true }), true);
  skipActiveStoryScene(stateB);
  stateB.player.x = m16.steps[0].x;
  stepExploration(stateB, makeInput({ interactPressed: true }), 1280, 720);
  guard = 0;
  while (
    stateB.story.activeScene &&
    !buildExplorationHudSnapshot(stateB).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(stateB);
    guard += 1;
  }
  assert.equal(selectStoryBeatChoice(stateB, 'red_breach'), true);
  assert.ok(stateB.story.activeScene!.comicCallouts.some((c) => c.text === 'KABOOM!'));
  assert.equal(advanceStorySceneBeat(stateB), true);
  assert.equal(buildExplorationHudSnapshot(stateB).story.activeScene?.choiceResponseIndex, 1);
  assert.equal(advanceStorySceneBeat(stateB), false);
  const sparB = consumeRequestedStorySpar(stateB);
  assert.ok(sparB);
  assert.equal(sparB.spec.matchModifier, 'prop_frenzy');
  assert.equal(resolvePendingStorySpar(stateB, true), true);
  skipActiveStoryScene(stateB);
  assert.ok(stateB.story.completedMissionIds.includes('m16_two_against_the_dunes'));
  assert.equal(stateB.story.activeMissionId, 'm17_core_meltdown');
});

test('Phase 13B: Mission 17 ("Core Meltdown") lab-to-dunes meltdown escalation, slam choreography & hyper_flow clash', () => {
  const m17 = getStoryMissionById('m17_core_meltdown');
  assert.equal(m17.missionNumber, 17);
  assert.equal(m17.act, 3);
  assert.equal(m17.leadFighterId, 'red');
  assert.equal(m17.startAreaId, 'turquoises_lab');
  assert.equal(m17.steps.length, 2);

  // Verify Mission 17 is pure high-tempo escalation (no choice cards slowing down the meltdown)
  for (const s of m17.steps) {
    assert.equal(
      s.scene.beats.some((b) => Boolean(b.choices && b.choices.length > 0)),
      false,
      'Mission 17 should skip choice prompts for pure meltdown escalation pacing'
    );
  }

  const state = createExplorationState('turquoises_lab', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.act2Completed = true;
  state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 16).map((m) => m.id);
  assert.equal(beginStoryMission(state, 'm17_core_meltdown', { immediate: true }), true);
  assert.equal(state.player.avatarId, 'red');
  assert.equal(state.areaId, 'turquoises_lab');
  assert.equal(state.npcs.some((n) => n.id === 'red'), false);
  skipActiveStoryScene(state);

  // Step 1: Meltdown jolt in turquoises_lab triggers hit-stop + KRAAK! + knockback on Beat 0
  state.player.x = m17.steps[0].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  const labScene = state.story.activeScene!;
  assert.ok(labScene);
  assert.ok(labScene.hitStopFrames >= 4, 'Meltdown overload beat should trigger hit-stop');
  assert.ok(labScene.comicCallouts.some((c) => c.text === 'KRAAK!'));
  skipActiveStoryScene(state);
  assert.equal(state.story.activeStepIndex, 1);

  // Step 2: Sandy Desert base gate pursuit chase -> blows feed & completes Mission 17 directly (no extra spar)
  const desertState = createExplorationState('sandy_desert', 1280, 720, 'red');
  desertState.story = { ...state.story };
  desertState.player.x = m17.steps[1].x;
  stepExploration(desertState, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(desertState, { launchChase: true });
  assert.equal(desertState.story.activeChase?.spec.id, 'm17_meltdown_gate_run');
  let caughtWhite = false;
  for (let i = 0; i < 420; i += 1) {
    stepExploration(desertState, makeInput({ right: true, sprint: true }), 1280, 720);
    if (!desertState.story.activeChase) {
      caughtWhite = true;
      break;
    }
  }
  assert.equal(caughtWhite, true);
  assert.equal(desertState.story.activeScene?.scene.id, 'm17_post_spar');
  skipActiveStoryScene(desertState);
  assert.equal(consumeRequestedStorySpar(desertState), null);

  assert.ok(desertState.story.completedMissionIds.includes('m17_core_meltdown'));
  assert.equal(desertState.story.activeMissionId, 'm18_full_spectrum_finale');
});

test('Phase 13B: Mission 18 ("Full-Spectrum Finale") 2-beat climax choice, Boss Phase 2 Overdrive, combat-free epilogue & 18/18 persistence', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const m18 = getStoryMissionById('m18_full_spectrum_finale');
    assert.equal(m18.missionNumber, 18);
    assert.equal(m18.act, 3);
    assert.equal(m18.leadFighterId, 'green');
    assert.equal(m18.steps.length, 2);
    assert.equal(Boolean(m18.steps[0].triggersSpar?.bossPhase2Enabled), true);
    assert.equal(m18.steps[1].triggersSpar, undefined, 'Mission 18 Step 2 must be a combat-free sitcom epilogue');
    assert.equal(m18.steps[1].areaId, 'greens_living_room');

    const state = createExplorationState('town_centre', 1280, 720, 'green');
    resetExplorationStoryProgress(state);
    state.story.act1Completed = true;
    state.story.act2Completed = true;
    state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 17).map((m) => m.id);
    assert.equal(beginStoryMission(state, 'm18_full_spectrum_finale', { immediate: true }), true);
    assert.equal(state.player.avatarId, 'green');
    assert.equal(state.areaId, 'town_centre');
    skipActiveStoryScene(state);

    // Step 1: Town Square Climax 2-beat choice ("overdrive_rush" -> hyper_flow) + Boss Phase 2 spar
    state.player.x = m18.steps[0].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    let guard = 0;
    while (
      state.story.activeScene &&
      !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
      guard < 10
    ) {
      advanceStorySceneBeat(state);
      guard += 1;
    }
    assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice, true);
    assert.equal(selectStoryBeatChoice(state, 'overdrive_rush'), true);
    assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.choiceBranchRemaining, 1);
    assert.equal(advanceStorySceneBeat(state), true);
    assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.choiceResponseIndex, 1);
    assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.choiceBranchRemaining, 0);
    assert.equal(advanceStorySceneBeat(state), false);

    const m18Spar = consumeRequestedStorySpar(state);
    assert.ok(m18Spar);
    assert.equal(m18Spar.spec.opponentId, 'white');
    assert.equal(m18Spar.spec.arenaTheme, 'town_centre');
    assert.equal(m18Spar.spec.matchModifier, 'hyper_flow');
    assert.equal(m18Spar.spec.isBoss, true);
    assert.equal(m18Spar.spec.bossPhase2Enabled, true);
    assert.equal(m18Spar.spec.bossTitle, 'FULL-SPECTRUM PRISM CORE');

    // Verify Boss Phase 2 Overdrive actually fires in the fighting engine when White drops below 50% HP
    const resolvedCfg = resolveStorySparConfig(m18Spar.spec, 18, 'standard');
    assert.equal(resolvedCfg.bossPhase2Enabled, true);
    const match = createMatchState({
      p1: 'green',
      p2: m18Spar.spec.opponentId,
      mode: 'vs_ai',
      aiDifficulty: resolvedCfg.aiDifficulty,
      stageType: resolvedCfg.stageType,
      arenaTheme: m18Spar.spec.arenaTheme,
      matchModifier: resolvedCfg.matchModifier,
      bossTitle: m18Spar.spec.bossTitle,
      bossHpMult: resolvedCfg.bossHpMult,
      bossDamageMult: resolvedCfg.bossDamageMult,
      bossPhase2Enabled: resolvedCfg.bossPhase2Enabled,
    });
    match.roundPhase = 'fighting';
    match.introDialogueActive = false;
    match.fighters[0].x = -34;
    match.fighters[1].x = 34;
    match.fighters[1].hp = Math.floor(match.fighters[1].maxHp * 0.5) + 20;
    for (let f = 0; f < 16; f++) {
      stepSimulation(
        match,
        { ...EMPTY_INPUT, heavy: true, heavyPressed: f === 0 },
        EMPTY_INPUT
      );
    }
    assert.equal(match.bossPhase2Triggered, true, 'Mission 18 Finale Boss must trigger Phase 2 Overdrive');

    // Resolve Boss victory -> plays postSparScene -> advances to combat-free Step 2 epilogue
    assert.equal(resolvePendingStorySpar(state, true), true);
    assert.ok(state.story.activeScene);
    skipActiveStoryScene(state);
    assert.equal(state.story.activeStepIndex, 1);

    // Step 2: Combat-free sitcom epilogue back in Green's Living Room completes the entire 18-mission campaign!
    const homeState = createExplorationState('greens_living_room', 1280, 720, 'green');
    homeState.story = { ...state.story };
    homeState.player.x = m18.steps[1].x;
    stepExploration(homeState, makeInput({ interactPressed: true }), 1280, 720);
    assert.ok(homeState.story.activeScene);
    assert.equal(buildExplorationHudSnapshot(homeState).story.activeScene?.willLaunchSpar, false);
    skipActiveStoryScene(homeState);

    assert.equal(homeState.story.completedMissionIds.length, 18);
    assert.equal(homeState.story.act1Completed, true);
    assert.equal(homeState.story.act2Completed, true);
    assert.equal(homeState.story.act3Completed, true);
    assert.equal(homeState.story.activeMissionId, null);
    assert.ok(homeState.story.storyToast?.title.includes('ACT III COMPLETE'));

    const completeHud = buildExplorationHudSnapshot(homeState);
    assert.equal(completeHud.story.act3Completed, true);
    assert.equal(completeHud.story.campaignCompleted, false);
    assert.equal(completeHud.story.nextMissionId, 'm19_quiet_hours');

    // Reloading from localStorage preserves 18/30 Acts I-III complete without re-triggering completed missions
    const reloaded = loadStoryProgress();
    assert.equal(reloaded.act1Completed, true);
    assert.equal(reloaded.act2Completed, true);
    assert.equal(reloaded.act3Completed, true);
    assert.equal(reloaded.act4Completed, false);
    assert.equal(reloaded.act5Completed, false);
    assert.equal(reloaded.activeMissionId, null);
    assert.equal(reloaded.completedMissionIds.length, 18);

    const freshReloadState = createExplorationState('greens_living_room', 1280, 720, 'green');
    const reloadHud = buildExplorationHudSnapshot(freshReloadState);
    assert.equal(reloadHud.story.act3Completed, true);
    assert.equal(reloadHud.story.campaignCompleted, false);
    assert.equal(reloadHud.story.activeMissionId, null);

    // Replaying Mission 18 after completion never re-arms activeMissionId in saved storage
    assert.equal(beginStoryMission(freshReloadState, 'm18_full_spectrum_finale', { immediate: true }), true);
    skipActiveStoryScene(freshReloadState);
    assert.equal(loadStoryProgress().activeMissionId, null);
    assert.equal(loadStoryProgress().act3Completed, true);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

function createMockCanvas2D(): { ctx: CanvasRenderingContext2D; calls: string[] } {
  const calls: string[] = [];
  const noop = (name: string) => () => {
    calls.push(name);
  };
  const mock = {
    save: noop('save'),
    restore: noop('restore'),
    translate: noop('translate'),
    scale: noop('scale'),
    rotate: noop('rotate'),
    beginPath: noop('beginPath'),
    closePath: noop('closePath'),
    moveTo: noop('moveTo'),
    lineTo: noop('lineTo'),
    quadraticCurveTo: noop('quadraticCurveTo'),
    bezierCurveTo: noop('bezierCurveTo'),
    arc: noop('arc'),
    ellipse: noop('ellipse'),
    rect: noop('rect'),
    roundRect: noop('roundRect'),
    fill: noop('fill'),
    stroke: noop('stroke'),
    fillRect: noop('fillRect'),
    strokeRect: noop('strokeRect'),
    fillText: noop('fillText'),
    measureText: (txt: string) => ({ width: txt.length * 7 }),
    strokeStyle: '#000',
    fillStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'middle',
  };
  return { ctx: mock as unknown as CanvasRenderingContext2D, calls };
}

test('NPC Visual Audit: all 18 non-playable NPCs share ibisPaint proportions, curved anatomy, distinct face archetypes, and render across all 8 moods', () => {
  const nonPlayableIds = ALL_COLOURITE_IDS.filter((id) => !COLOURITE_CAST[id].playableFighterId);
  assert.equal(nonPlayableIds.length, 18);

  const expectedBodyRatio = 96 / 602;
  const archetypes = new Set<string>();
  const allMoods = [
    'neutral',
    'happy',
    'annoyed',
    'nervous',
    'smug',
    'focused',
    'intense',
    'chill',
  ] as const;

  for (const id of nonPlayableIds) {
    const def = COLOURITE_CAST[id];
    const profile = resolveNpcVisualProfile(def);
    archetypes.add(profile.faceArchetype);

    // Exact ibisPaint 602:96 stroke-to-head ratio matching main playable fighters
    assert.ok(
      Math.abs(profile.bodyStroke / profile.headDiameter - expectedBodyRatio) < 0.0005,
      `${id} bodyStroke ratio must match main fighters (96/602)`
    );
    assert.ok(profile.headR >= 19 && profile.headR <= 26, `${id} headR must match main cast scale`);
    assert.ok(profile.footLen > 8, `${id} must define curved cartoon foot length`);
    assert.ok(
      profile.gazeOffsetRatio >= 0.18 && profile.gazeOffsetRatio <= 0.24,
      `${id} must use authentic 3/4 gaze offset`
    );

    // Render across all 8 moods + talking + story poses without error, verifying curved paths & organic head
    for (const mood of allMoods) {
      const { ctx, calls } = createMockCanvas2D();
      drawLinelessColouriteNpc(
        ctx,
        def,
        {
          id,
          x: 420,
          y: 0,
          vx: 0,
          facing: 1,
          walkCycle: 0.4,
          moveBlend: 0,
          paceDir: 1,
          pauseFrames: 30,
          blinkTimer: 120,
          isBlinking: false,
          mood,
        },
        42,
        mood === 'happy' || mood === 'smug',
        {
          pose: mood === 'intense' ? 'clash_lunge' : 'point_accuse',
          poseFrame: 12,
          reaction: mood === 'nervous' ? 'double_take' : 'lean_in',
          reactionFrame: 6,
          grounded: true,
          vy: 0,
          groundY: 0,
          squashX: 1,
          squashY: 1,
        }
      );
      assert.ok(calls.includes('bezierCurveTo'), `${id} (${mood}) must draw organic head contour`);
      assert.ok(calls.includes('quadraticCurveTo'), `${id} (${mood}) must draw curved spine, legs, feet, and arms`);
    }
  }

  // Every single one of the 11 NPCs has its own distinct signature facial archetype
  assert.equal(archetypes.size, 11);
});

test('Black Face Rework: sharp deadpan/sarcastic expression presets across all moods and live exploration/NPC rendering', () => {
  const moods = [
    'neutral',
    'chill',
    'smug',
    'annoyed',
    'intense',
    'focused',
    'happy',
    'nervous',
    'attack',
    'dash',
    'victory',
    'parry',
  ] as const;

  for (const mood of moods) {
    const quiet = resolveBlackFacePreset(mood, false, 10);
    assert.equal(quiet.usesConfusedOvalMouth, false, `Black (${mood}) must never use confused oval mouth`);
    assert.equal(quiet.usesDoubleBarUnderLids, false, `Black (${mood}) must never use cluttered double under-lids`);

    const talking = resolveBlackFacePreset(mood, true, 4); // sin(4 * 0.42) > 0.9
    assert.equal(talking.mouthStyle, 'dry_talk', `Black (${mood}) must animate dry talking mouth when speaking`);
    assert.equal(talking.usesConfusedOvalMouth, false);
  }

  assert.equal(resolveBlackFacePreset('neutral').moodKey, 'deadpan');
  assert.equal(resolveBlackFacePreset('neutral').mouthStyle, 'dry_flat');
  assert.equal(resolveBlackFacePreset('smug').browStyle, 'smug_cocked');
  assert.equal(resolveBlackFacePreset('smug').mouthStyle, 'smug_smirk');
  assert.equal(resolveBlackFacePreset('annoyed').browStyle, 'sharp_v');
  assert.equal(resolveBlackFacePreset('annoyed').mouthStyle, 'scowl');
  assert.equal(resolveBlackFacePreset('intense').mouthStyle, 'clenched_grit');
  assert.equal(resolveBlackFacePreset('nervous').eyeStyle, 'alert_open');

  // Verify live renderExplorationAvatar with Black + storyMood & storySpeaking succeeds cleanly
  const { ctx, calls } = createMockCanvas2D();
  renderExplorationAvatar(ctx, {
    id: 'black',
    scale: EXPLORATION_PHYSICS.avatarScale,
    x: 320,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    actionState: 'idle',
    walkCycle: 0,
    moveSpeedRatio: 0,
    sprintBlend: 0,
    doubleJumpCueFrames: 0,
    squashX: 1,
    squashY: 1,
    frameCount: 14,
    shadowSurfaceY: 0,
    storyMood: 'smug',
    storySpeaking: true,
  });
  assert.ok(calls.includes('bezierCurveTo'), 'Black exploration avatar must draw organic head');
  assert.ok(calls.includes('quadraticCurveTo'), 'Black exploration avatar must draw curved limbs and smirk');

  // Verify renderExplorationNpcs passes playable NPC mood cleanly (e.g. Black upstairs in Green's House)
  const upstairs = createExplorationState('greens_house_upstairs', 1280, 720, 'green');
  assert.ok(upstairs.npcs.some((n) => n.id === 'black'), 'Black must spawn in Green House Upstairs');
  const { ctx: npcCtx, calls: npcCalls } = createMockCanvas2D();
  renderExplorationNpcs(npcCtx, upstairs, -200, 3000);
  assert.ok(npcCalls.length > 20, 'renderExplorationNpcs must render Black and roommates cleanly');
});

test('Story Overhaul Phase 1: Toggle relays flip idle<->active, toggle dynamic bridges/barriers, suppress hazards, and auto-reset on cooldown', () => {
  // 1. Living Room breaker relay (when_active bridge + hazard suppression + cooldownFrames auto-reset)
  const living = createExplorationState('greens_living_room', 1280, 720, 'green');
  const relayRt = getSetPieceRuntime(living, 'living_breaker_relay');
  const ventRt = getSetPieceRuntime(living, 'kitchen_steam_vent');
  assert.ok(relayRt && ventRt);
  assert.equal(relayRt.relayStatus, 'idle');
  assert.equal(
    getActiveAreaColliders(living).some((c) => c.id === 'pantry_fold_bridge'),
    false,
    'Fold-down bridge must be stowed while breaker relay is idle'
  );
  assert.equal(isHazardSuppressed(living, 'kitchen_steam_vent'), false);

  // Move player to breaker box and confirm HUD prompt + trigger via triggerActiveInteraction
  living.player.x = 2410;
  living.player.y = 0;
  stepExploration(living, makeInput(), 1280, 720);
  assert.equal(living.nearbySetPieceId, 'living_breaker_relay');
  const hudIdle = buildExplorationHudSnapshot(living);
  assert.equal(hudIdle.nearbyInteractable?.isSetPiece, true);
  assert.equal(hudIdle.nearbyInteractable?.promptText, 'Flip Kitchen Breaker');

  assert.equal(triggerActiveInteraction(living), true);
  assert.equal(relayRt.relayStatus, 'active');
  assert.ok(relayRt.relayRemainingFrames > 0);
  assert.equal(
    getActiveAreaColliders(living).some((c) => c.id === 'pantry_fold_bridge'),
    true,
    'Flipping breaker must extend fold-down pantry bridge collider'
  );
  assert.equal(isHazardSuppressed(living, 'kitchen_steam_vent'), true);
  assert.equal(ventRt.hazardPhase, 'suppressed');

  // Verify player can stand on the newly extended bridge platform
  living.player.x = 2680;
  living.player.y = -182;
  living.player.vy = 2;
  living.player.grounded = false;
  for (let i = 0; i < 6; i += 1) {
    stepExploration(living, makeInput(), 1280, 720);
  }
  assert.equal(living.player.grounded, true);
  assert.equal(living.player.standingOnId, 'pantry_fold_bridge');

  // Advance past cooldownFrames (420) and verify relay auto-resets & hazard resumes
  for (let i = 0; i < 430; i += 1) {
    stepExploration(living, makeInput(), 1280, 720);
  }
  assert.equal(relayRt.relayStatus, 'idle');
  assert.equal(
    getActiveAreaColliders(living).some((c) => c.id === 'pantry_fold_bridge'),
    false
  );
  assert.equal(isHazardSuppressed(living, 'kitchen_steam_vent'), false);
  assert.notEqual(ventRt.hazardPhase, 'suppressed');

  // 2. Town Centre bollard relay (when_idle retractable solid barrier drops on activation)
  const town = createExplorationState('town_centre', 1280, 720, 'green');
  assert.equal(
    getActiveAreaColliders(town).some((c) => c.id === 'plaza_bollard_gate'),
    true,
    'Retractable bollard barrier must block while relay is idle'
  );
  town.player.x = 832;
  town.player.y = 0;
  stepExploration(town, makeInput(), 1280, 720);
  assert.equal(town.nearbySetPieceId, 'plaza_power_relay');
  assert.equal(triggerActiveInteraction(town), true);
  assert.equal(
    getActiveAreaColliders(town).some((c) => c.id === 'plaza_bollard_gate'),
    false,
    'Flipping Plaza Bollard Control must retract the bollard gate collider'
  );
  assert.equal(isHazardSuppressed(town, 'precinct_static_vent'), true);
});

test('Story Overhaul Phase 1: Destructible props crack/shatter via [E] interact AND via sprint-dash contact, disabling collision and emitting debris', () => {
  // Path A: Break via interactPressed (E)
  const stateA = createExplorationState('town_centre', 1280, 720, 'green');
  const cratesA = getSetPieceRuntime(stateA, 'plaza_delivery_crates')!;
  assert.equal(cratesA.hp, 2);
  assert.equal(cratesA.broken, false);
  assert.equal(
    getActiveAreaColliders(stateA).some((c) => c.id === 'plaza_delivery_crates_block'),
    true
  );

  // Stand next to crates & check HUD prompt includes sprint affordance
  stateA.player.x = 356;
  stateA.player.y = 0;
  stepExploration(stateA, makeInput(), 1280, 720);
  assert.equal(stateA.nearbySetPieceId, 'plaza_delivery_crates');
  const hudIntact = buildExplorationHudSnapshot(stateA);
  assert.equal(hudIntact.nearbyInteractable?.secondaryHint, 'or Sprint [Shift]');

  // First E cracks the prop (hp: 2 -> 1), collision still active, particles spawned
  stepExploration(stateA, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(cratesA.hp, 1);
  assert.equal(cratesA.broken, false);
  assert.ok(stateA.setPieceParticles.length > 0, 'Cracking prop must spawn comic debris');
  assert.equal(
    getActiveAreaColliders(stateA).some((c) => c.id === 'plaza_delivery_crates_block'),
    true
  );

  // Second E shatters the prop (hp: 1 -> 0), disabling blocking collision
  stepExploration(stateA, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(cratesA.hp, 0);
  assert.equal(cratesA.broken, true);
  assert.equal(
    getActiveAreaColliders(stateA).some((c) => c.id === 'plaza_delivery_crates_block'),
    false,
    'Shattered prop must remove its blocking collider'
  );
  assert.equal(findNearestSetPiece(stateA), null);

  // Path B: Break via sprint-dash contact without pressing E
  const stateB = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  const barricadeB = getSetPieceRuntime(stateB, 'oak_lane_barricade')!;
  assert.equal(barricadeB.broken, false);
  stateB.player.x = 200;
  stateB.player.y = 0;

  for (let i = 0; i < 60; i += 1) {
    stepExploration(stateB, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(barricadeB.broken, true, 'Full-speed sprint contact must shatter roadwork barricade');
  assert.ok(
    stateB.player.x > 430,
    `Sprint-dash smash should carry player cleanly past barricade (x=${stateB.player.x})`
  );
});

test('Story Overhaul Phase 1: Reactive hazards cycle deterministically (telegraph -> active -> cooldown) and apply non-lethal knockback recoil', () => {
  const street = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  const surgeDef = street.area.setPieces!.find((sp) => sp.id === 'school_curb_static_surge')!;
  const surgeRt = getSetPieceRuntime(street, 'school_curb_static_surge')!;

  // Verify deterministic phase progression helper
  const tPhase = resolveHazardCyclePhase(surgeDef, 10, false);
  const aPhase = resolveHazardCyclePhase(surgeDef, 60, false);
  const cPhase = resolveHazardCyclePhase(surgeDef, 115, false);
  const sPhase = resolveHazardCyclePhase(surgeDef, 60, true);
  assert.equal(tPhase.phase, 'telegraph');
  assert.equal(aPhase.phase, 'active');
  assert.equal(cPhase.phase, 'cooldown');
  assert.equal(sPhase.phase, 'suppressed');

  // Step until hazard transitions from telegraph -> active -> cooldown cleanly
  const seenPhases = new Set<string>();
  for (let i = 0; i < 180; i += 1) {
    stepExploration(street, makeInput(), 1280, 720);
    seenPhases.add(surgeRt.hazardPhase);
  }
  assert.ok(seenPhases.has('telegraph'));
  assert.ok(seenPhases.has('active'));
  assert.ok(seenPhases.has('cooldown'));

  // Place player inside hazard bounds during active phase -> non-lethal knockback recoil
  while (surgeRt.hazardPhase !== 'active') {
    stepExploration(street, makeInput(), 1280, 720);
  }
  street.player.x = 3448;
  street.player.y = 0;
  street.player.vx = 0;
  street.player.vy = 0;
  street.player.grounded = true;

  stepExploration(street, makeInput(), 1280, 720);
  assert.ok(Math.abs(street.player.vx) >= 4, 'Active hazard overlap must apply horizontal recoil');
  assert.ok(street.player.vy < 0, 'Active hazard overlap must apply upward recoil hop');
  assert.equal(street.player.grounded, false);
  assert.ok(surgeRt.hazardRecoilCooldownFrames > 0);
});

test('Story Overhaul Phase 1: Area reload and mission restart reset transient set-piece state without altering StorySaveData or completedEncounterIds', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.completedEncounterIds.push('waffle_stand_rush');
  const beforeStorySave = JSON.stringify({
    activeMissionId: state.story.activeMissionId,
    completedMissionIds: state.story.completedMissionIds,
    completedSideMissionIds: state.story.completedSideMissionIds,
    act1Completed: state.story.act1Completed,
    act2Completed: state.story.act2Completed,
    act3Completed: state.story.act3Completed,
  });

  // Flip relay & shatter moving boxes
  state.player.x = 2410;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  state.player.x = 2700;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(getSetPieceRuntime(state, 'living_breaker_relay')?.relayStatus, 'active');
  assert.equal(getSetPieceRuntime(state, 'kitchen_moving_boxes')?.broken, true);

  // 1. Area reload / player reset restores fresh transient state without touching completedEncounterIds or story save
  resetExplorationPlayer(state, 1280, 720);
  assert.equal(getSetPieceRuntime(state, 'living_breaker_relay')?.relayStatus, 'idle');
  assert.equal(getSetPieceRuntime(state, 'kitchen_moving_boxes')?.broken, false);
  assert.equal(state.setPieceParticles.length, 0);
  assert.deepEqual(state.completedEncounterIds, ['waffle_stand_rush']);
  assert.equal(
    JSON.stringify({
      activeMissionId: state.story.activeMissionId,
      completedMissionIds: state.story.completedMissionIds,
      completedSideMissionIds: state.story.completedSideMissionIds,
      act1Completed: state.story.act1Completed,
      act2Completed: state.story.act2Completed,
      act3Completed: state.story.act3Completed,
    }),
    beforeStorySave
  );

  // 2. Mission restart via beginStoryMission also resets transient set pieces cleanly
  state.player.x = 2410;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(getSetPieceRuntime(state, 'living_breaker_relay')?.relayStatus, 'active');
  beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true });
  assert.equal(getSetPieceRuntime(state, 'living_breaker_relay')?.relayStatus, 'idle');
  assert.equal(getSetPieceRuntime(state, 'kitchen_moving_boxes')?.broken, false);
  assert.deepEqual(state.completedEncounterIds, ['waffle_stand_rush']);
});

test('Story Overhaul Phase 1: All 5 upgraded areas preserve bounds/spawns, keep set pieces strictly non-overlapping, and render purely', () => {
  const expectedAreas: Array<{
    id: keyof typeof EXPLORATION_AREAS;
    worldWidth: number;
    floorY: number;
    spawnX: number;
  }> = [
    { id: 'greens_living_room', worldWidth: 4040, floorY: 0, spawnX: 470 },
    { id: 'neighbourhood_street', worldWidth: 4200, floorY: 0, spawnX: 210 },
    { id: 'town_centre', worldWidth: 4200, floorY: 0, spawnX: 210 },
    { id: 'town_hall', worldWidth: 1680, floorY: 0, spawnX: 240 },
    { id: 'sandy_desert', worldWidth: 3400, floorY: 0, spawnX: 220 },
  ];

  const allStorySteps = ALL_STORY_MISSIONS.flatMap((m) => m.steps);
  const allPreClues = Object.values(ACT_1_WORLD_STAGING).map(
    (s) => s.preMissionClue
  );

  for (const spec of expectedAreas) {
    const area = EXPLORATION_AREAS[spec.id];
    assert.equal(area.worldWidth, spec.worldWidth);
    assert.equal(area.floorY, spec.floorY);
    assert.equal(area.spawn.x, spec.spawnX);

    const setPieces = area.setPieces ?? [];
    assert.ok(
      setPieces.length >= 3,
      `${spec.id} must define at least 3 interactive set pieces`
    );
    assert.ok(setPieces.some((sp) => sp.kind === 'toggle_relay'));
    assert.ok(setPieces.some((sp) => sp.kind === 'destructible_prop'));
    assert.ok(setPieces.some((sp) => sp.kind === 'reactive_hazard'));

    const areaNpcs = Object.values(COLOURITE_CAST).filter(
      (n) => n.areaId === spec.id
    );
    const areaEncounters = Object.values(RANDOM_ENCOUNTERS).filter(
      (e) => e.areaId === spec.id
    );
    const areaRelays = ALL_STORY_SIDE_MISSIONS.filter((r) => r.areaId === spec.id);
    const areaSteps = allStorySteps.filter((s) => s.areaId === spec.id);
    const areaClues = allPreClues.filter((c) => c.areaId === spec.id);

    for (const sp of setPieces) {
      const spLeft = sp.x - sp.width * 0.5;
      const spRight = sp.x + sp.width * 0.5;
      const spTop = sp.y - sp.height;
      const spBottom = sp.y;

      assert.ok(
        spLeft > area.wallThickness && spRight < area.worldWidth - area.wallThickness,
        `Set piece ${sp.id} in ${spec.id} must stay within walkable walls`
      );

      // Must not overlap any static solid collider
      for (const solid of area.solids) {
        if (solid.type !== 'solid') continue;
        const ox = spLeft < solid.x + solid.width && spRight > solid.x;
        const oy = spTop < solid.y + solid.height && spBottom > solid.y;
        assert.equal(
          ox && oy,
          false,
          `Set piece ${sp.id} in ${spec.id} overlaps solid ${solid.id}`
        );
      }

      // Ground-level set pieces must stay clear of doorway exits, ground interactables, NPC anchors, encounters, relays & story waypoints
      if (Math.abs(sp.y - area.floorY) <= 10) {
        for (const exit of area.exits) {
          const ox = spLeft < exit.x + exit.width && spRight > exit.x;
          const oy = spTop < exit.y + exit.height && spBottom > exit.y;
          assert.equal(
            ox && oy,
            false,
            `Set piece ${sp.id} in ${spec.id} overlaps exit ${exit.id}`
          );
        }
        for (const obj of area.interactables) {
          if (Math.abs((obj.anchorY ?? area.floorY) - sp.y) > 40) continue;
          assert.ok(
            Math.abs(sp.x - obj.x) > obj.range,
            `Ground set piece ${sp.id} (x=${sp.x}) overlaps interactable ${obj.id} (x=${obj.x}±${obj.range}) in ${spec.id}`
          );
        }
        for (const npc of areaNpcs) {
          if (Math.abs(npc.anchorY - sp.y) > 40) continue;
          assert.ok(
            Math.abs(sp.x - npc.anchorX) > npc.paceRadius + sp.width * 0.5 + 16,
            `Ground set piece ${sp.id} overlaps NPC ${npc.id} in ${spec.id}`
          );
        }
        for (const enc of areaEncounters) {
          assert.ok(
            Math.abs(sp.x - enc.x) > enc.interactRange,
            `Ground set piece ${sp.id} overlaps encounter ${enc.id} in ${spec.id}`
          );
        }
        for (const relay of areaRelays) {
          assert.ok(
            Math.abs(sp.x - relay.x) > relay.range,
            `Ground set piece ${sp.id} overlaps side relay ${relay.id} in ${spec.id}`
          );
        }
        for (const step of areaSteps) {
          assert.ok(
            Math.abs(sp.x - step.x) > step.range,
            `Ground set piece ${sp.id} overlaps story step ${step.id} in ${spec.id}`
          );
        }
        for (const clue of areaClues) {
          assert.ok(
            Math.abs(sp.x - clue.x) > clue.range,
            `Ground set piece ${sp.id} overlaps pre-mission clue ${clue.id} in ${spec.id}`
          );
        }
      }
    }

    // Pure renderer check: draws platforms, set pieces, and prompts without mutating runtime state
    const state = createExplorationState(spec.id, 1280, 720, 'green');
    const firstRelay = setPieces.find((sp) => sp.kind === 'toggle_relay')!;
    state.player.x = firstRelay.x;
    state.player.y = firstRelay.y;
    stepExploration(state, makeInput(), 1280, 720);
    const snapshotBefore = JSON.stringify(state.setPieces);
    const { ctx, calls } = createMockCanvas2D();
    renderMultiRoutePlatforms(ctx, state, -200, area.worldWidth + 200);
    renderAreaSetPieces(ctx, state, -200, area.worldWidth + 200);
    drawSetPieceInteractPrompt(ctx, state);
    assert.ok(calls.length > 15, `${spec.id} set-piece renderers must emit drawing commands`);
    assert.equal(
      JSON.stringify(state.setPieces),
      snapshotBefore,
      `${spec.id} renderers must remain pure reads of ExplorationState`
    );
  }
});

test('Story Overhaul Phase 2: Pursuit chase win flows seamlessly into requestedSparLaunch with non-blocking live banter', () => {
  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  assert.equal(
    startStoryStepChase(state, 'm1_rent_day_static_shock', 'm1_step_street_spar'),
    true
  );
  assert.ok(state.story.activeChase, 'M1 Street Spar pursuit chase must start cleanly');
  assert.equal(state.story.activeChase.spec.mode, 'pursuit');
  assert.equal(state.story.activeChase.spec.actorId, 'red');
  assert.equal(state.story.activeChase.status, 'active');

  // Opening non-blocking banter triggers while player retains full 60fps movement control
  const startHud = buildExplorationHudSnapshot(state);
  assert.ok(startHud.story.activeChase?.banter, 'Opening chase banter must surface in HUD');
  const startX = state.player.x;
  for (let i = 0; i < 20; i += 1) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.ok(
    state.player.x > startX + 75,
    'Player movement must stay 100% live and non-blocked while chase banter is visible'
  );

  // Pure lineless chase renderer draws finish gate, speed trails, actor, and offscreen pointer cleanly
  const { ctx, calls } = createMockCanvas2D();
  renderActiveStoryChaseWorld(ctx, state, state.camera.x - 900, state.camera.x + 900);
  renderChaseOffscreenIndicator(ctx, state, 1280, 720, state.camera.x - 100, state.camera.x + 100);
  assert.ok(calls.length > 20, 'Chase renderer must draw actor, trails, and indicators');

  // Sprint cleanly to catch Red before Oak Lane finish line
  let caught = false;
  for (let i = 0; i < 420; i += 1) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
    if (!state.story.activeChase) {
      caught = true;
      break;
    }
  }
  assert.equal(caught, true, 'Clean sprinting must catch Red in Oak Lane Voltage Chase');
  const sparReq = consumeRequestedStorySpar(state);
  assert.ok(sparReq, 'Winning M1 pursuit chase must seamlessly launch Red spar without dead walkback');
  assert.equal(sparReq.spec.opponentId, 'red');
  assert.equal(sparReq.spec.arenaTheme, 'neighbourhood_street');
});

test('Story Overhaul Phase 2: Pursuit escape-fail + retryActiveChase cleanly resets actors and area set pieces without corrupting StorySaveData', () => {
  const state = createExplorationState('town_centre', 1280, 720, 'orange');
  resetExplorationStoryProgress(state);
  state.story.completedMissionIds = ['m1_rent_day_static_shock'];
  state.completedEncounterIds.push('waffle_stand_rush');
  const completedMissionsBefore = [...state.story.completedMissionIds];
  const completedEncountersBefore = [...state.completedEncounterIds];

  assert.equal(
    startStoryStepChase(state, 'm2_dont_touch_glowing_thing', 'm2_step_town_centre'),
    true
  );
  assert.equal(state.story.activeChase?.spec.mode, 'pursuit');
  assert.equal(state.story.activeChase?.spec.actorId, 'purple');

  // Smash delivery crates from the west approach (x=360, outside crate collider), wait for Purple to sprint past x=920, then flip plaza relay
  state.player.x = 360;
  state.player.y = 0;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(getSetPieceRuntime(state, 'plaza_delivery_crates')?.broken, true);

  for (let i = 0; i < 120; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
  }
  assert.ok((state.story.activeChase?.actor.x ?? 0) > 920);
  state.player.x = 832;
  state.player.y = 0;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(getSetPieceRuntime(state, 'plaza_power_relay')?.relayStatus, 'active');

  // Stand still so Purple reaches the escape line and triggers failure
  let failed = false;
  for (let i = 0; i < 900; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
    if (state.story.activeChase?.status === 'failed') {
      failed = true;
      break;
    }
  }
  assert.equal(failed, true, 'Letting Purple reach finishX must fail the pursuit chase');
  assert.equal(state.story.activeChase?.failReason, 'target_escaped');

  // Instant retry resets player, chase actor, and transient set pieces cleanly
  assert.equal(retryActiveChase(state, 1280, 720), true);
  assert.equal(state.story.activeChase?.status, 'active');
  assert.equal(state.story.activeChase?.retryCount, 1);
  assert.equal(state.player.x, state.story.activeChase?.spec.playerStartX);
  assert.equal(state.story.activeChase?.actor.x, state.story.activeChase?.spec.actorStartX);
  assert.equal(
    getSetPieceRuntime(state, 'plaza_delivery_crates')?.broken,
    false,
    'retryActiveChase must restore broken destructible props'
  );
  assert.equal(
    getSetPieceRuntime(state, 'plaza_power_relay')?.relayStatus,
    'idle',
    'retryActiveChase must reset toggled relays'
  );
  assert.deepEqual(state.story.completedMissionIds, completedMissionsBefore);
  assert.deepEqual(state.completedEncounterIds, completedEncountersBefore);
});

test('Story Overhaul Phase 2: Escape chase caught-fail retries cleanly and winning outruns pursuer into spar / next step', () => {
  // 1. Route 16 Escape (Mission 14 Step 1): Orange escapes Red east down Oak Lane toward Town Centre
  const oakLane = createExplorationState('neighbourhood_street', 1280, 720, 'orange');
  resetExplorationStoryProgress(oakLane);
  oakLane.story.act1Completed = true;
  oakLane.story.act2Completed = true;
  oakLane.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
    'm13_house_meeting_for_real',
  ];
  assert.equal(
    startStoryStepChase(oakLane, 'm14_route_16_blitz', 'm14_s1_oak_lane_sprint'),
    true
  );
  assert.equal(oakLane.story.activeChase?.spec.id, 'm14_route_16_escape');
  assert.equal(oakLane.story.activeChase?.spec.mode, 'escape');
  assert.equal(oakLane.story.activeChase?.spec.actorId, 'red');
  assert.equal(oakLane.player.avatarId, 'orange');

  // Stand still -> Red catches Orange cleanly
  let caught = false;
  for (let i = 0; i < 200; i += 1) {
    stepExploration(oakLane, makeInput(), 1280, 720);
    if (oakLane.story.activeChase?.status === 'failed') {
      caught = true;
      break;
    }
  }
  assert.equal(caught, true, 'Standing still in escape chase must let pursuer catch player');
  assert.equal(oakLane.story.activeChase?.failReason, 'caught_by_pursuer');

  // Retry via E/interactPressed directly inside stepExploration when failed
  stepExploration(oakLane, makeInput({ interactPressed: true }), 1280, 720);
  assert.equal(oakLane.story.activeChase?.status, 'active');
  assert.equal(oakLane.story.activeChase?.retryCount, 1);

  // Sprint cleanly east to Town Centre road edge ahead of Red -> advances directly to Step 2 (Black handoff)!
  let escaped = false;
  for (let i = 0; i < 650; i += 1) {
    stepExploration(oakLane, makeInput({ right: true, sprint: true }), 1280, 720);
    if (!oakLane.story.activeChase) {
      escaped = true;
      break;
    }
  }
  assert.equal(escaped, true, 'Clean sprinting must let Orange outrun Red to the Town Centre road');
  assert.equal(
    oakLane.story.activeStepIndex,
    1,
    'Winning M14 Route 16 escape must advance directly to Step 2 (Town Centre Black handoff)'
  );
  assert.equal(
    oakLane.characterContinuity.red?.destinationAreaId,
    'town_centre',
    'Red must continue charging toward Town Centre after M14 escape instead of disappearing'
  );

  // 2. Town Hall Courtroom Mezzanine Scramble (Mission 15 Step 1) launched via Story Theater Skip { launchChase: true }
  const hall = createExplorationState('town_centre', 1280, 720, 'blue');
  resetExplorationStoryProgress(hall);
  hall.story.act1Completed = true;
  hall.story.act2Completed = true;
  hall.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
    'm13_house_meeting_for_real',
    'm14_route_16_blitz',
  ];
  assert.equal(beginStoryMission(hall, 'm15_order_in_the_court', { immediate: true }), true);
  skipActiveStoryScene(hall); // skip opening outside Town Hall
  // Enter Town Hall via the Town Hall entrance door at x=3300
  hall.player.x = 3300;
  hall.player.y = 0;
  stepExploration(hall, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(hall), true);
  for (let i = 0; i < 30; i += 1) {
    stepExploration(hall, makeInput(), 1280, 720);
  }
  assert.equal(hall.areaId, 'town_hall');
  hall.player.x = 520;
  hall.player.y = 0;
  stepExploration(hall, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(hall), true); // opens m15_step1_hearing
  assert.ok(hall.story.activeScene);
  skipActiveStoryScene(hall, { launchChase: true }); // UI skip launches the chase!
  assert.equal(hall.story.activeChase?.spec.id, 'm15_courtroom_mezzanine_scramble');

  // Sprint cleanly to finishX -> seamlessly advances to step 2 (m15_s2_northern_dampener)
  for (let i = 0; i < 320; i += 1) {
    stepExploration(hall, makeInput({ right: true, sprint: true }), 1280, 720);
    if (!hall.story.activeChase) break;
  }
  assert.equal(hall.story.activeChase, null);
  assert.equal(
    hall.story.activeStepIndex,
    1,
    'Winning M15 Step 1 chase must advance directly to Step 2 without dead walkback'
  );
});

test('Story Overhaul Phase 2: Strict lineless art audit confirms zero stroke/setLineDash calls and decluttered multi-route platforms', () => {
  const files = [
    new URL('./setPieceRenderer.ts', import.meta.url),
    new URL('./chaseRenderer.ts', import.meta.url),
  ];

  for (const fileUrl of files) {
    const src = readFileSync(fileUrl, 'utf8');
    assert.equal(
      /\bstrokeRect\s*\(/.test(src),
      false,
      `${fileUrl.pathname} must not use strokeRect outlines`
    );
    assert.equal(
      /\.stroke\s*\(/.test(src),
      false,
      `${fileUrl.pathname} must not call ctx.stroke()`
    );
    assert.equal(
      /\bsetLineDash\s*\(/.test(src),
      false,
      `${fileUrl.pathname} must not call ctx.setLineDash()`
    );
  }

  // Confirm redundant/cluttering platforms are removed while clean route links remain
  const droppedByArea: Array<[keyof typeof EXPLORATION_AREAS, string[]]> = [
    ['greens_living_room', ['living_mantel_shelf']],
    ['neighbourhood_street', ['oak_lane_scaffold_west', 'oak_lane_scaffold_mid']],
    ['town_centre', ['civic_festoon_catwalk']],
    ['sandy_desert', ['desert_dune_ridge_far']],
  ];
  for (const [areaId, removedIds] of droppedByArea) {
    const solidIds = new Set(EXPLORATION_AREAS[areaId].solids.map((s) => s.id));
    for (const id of removedIds) {
      assert.equal(
        solidIds.has(id),
        false,
        `Redundant platform ${id} must be removed from ${areaId}`
      );
    }
  }
});

// ---------------------------------------------------------------------------
// Story Overhaul Phase 3 — Mission Pacing, Branching Stakes & Act III Finale
// ---------------------------------------------------------------------------

test('Story Overhaul Phase 3: Branching opponent/modifier overrides propagate to HUD/spar and clear cleanly on replay, abort, and win', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.act2Completed = true;
  state.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
  ];

  // Start Mission 13 and open Step 1 (m13_s1_five_step_plan)
  assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
  skipActiveStoryScene(state);
  const m13 = getStoryMissionById('m13_house_meeting_for_real');
  state.player.x = m13.steps[0].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.story.activeScene);

  // Advance to the branching choice beat
  let guard = 0;
  while (
    state.story.activeScene &&
    !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(state);
    guard += 1;
  }
  assert.equal(buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice, true);

  // Select embrace_chaos -> Red hijacks the living room brawl with Prop Frenzy!
  assert.equal(selectStoryBeatChoice(state, 'embrace_chaos'), true);
  assert.equal(state.story.pendingStepSparOpponentId, 'red');
  assert.equal(state.story.pendingStepSparModifier, 'prop_frenzy');
  assert.equal(state.story.pendingChoiceOutcomeTag, 'Red Hijacks Brawl');
  assert.ok(state.story.storyToast?.title.includes('Branch Locked'));

  const lockedHud = buildExplorationHudSnapshot(state);
  assert.equal(lockedHud.story.activeScene?.activeChoiceOutcomeTag, 'Red Hijacks Brawl');
  assert.equal(lockedHud.story.activeScene?.activeSparModifier, 'prop_frenzy');
  assert.deepEqual(lockedHud.story.pendingBranchCue, {
    tag: 'Red Hijacks Brawl',
    modifier: 'prop_frenzy',
    opponentName: 'Red',
  });

  // Replaying the scene must wipe pending branch overrides cleanly (zero stale leaks)
  assert.equal(replayActiveStoryScene(state), true);
  assert.equal(state.story.pendingStepSparOpponentId, null);
  assert.equal(state.story.pendingStepSparModifier, null);
  assert.equal(state.story.pendingChoiceOutcomeTag, null);
  assert.equal(buildExplorationHudSnapshot(state).story.pendingBranchCue, null);

  // Re-reach choice beat, pick embrace_chaos again, finish Step 1 -> Step 2 tracker shows branch cue
  guard = 0;
  while (
    state.story.activeScene &&
    !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(state);
    guard += 1;
  }
  assert.equal(selectStoryBeatChoice(state, 'embrace_chaos'), true);
  skipActiveStoryScene(state);
  assert.equal(state.story.activeStepIndex, 1);
  assert.equal(buildExplorationHudSnapshot(state).story.pendingBranchCue?.tag, 'Red Hijacks Brawl');

  // Trigger Step 2 spar -> inherits BOTH opponentId ('red') and matchModifier ('prop_frenzy')!
  state.player.x = m13.steps[1].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(state);
  const sparReq = consumeRequestedStorySpar(state);
  assert.ok(sparReq);
  assert.equal(sparReq.spec.opponentId, 'red', 'embrace_chaos must override M13 spar opponent to Red');
  assert.equal(sparReq.spec.matchModifier, 'prop_frenzy');

  // Winning spar clears pending branch overrides immediately
  assert.equal(resolvePendingStorySpar(state, true), true);
  assert.equal(state.story.pendingStepSparOpponentId, null);
  assert.equal(state.story.pendingStepSparModifier, null);
  assert.equal(state.story.pendingChoiceOutcomeTag, null);
  skipActiveStoryScene(state);
  assert.ok(state.story.completedMissionIds.includes('m13_house_meeting_for_real'));

  // Aborting an active mission mid-branch wipes transient mission/branch state without touching completedMissionIds
  const completedBeforeAbort = [...state.story.completedMissionIds];
  assert.equal(beginStoryMission(state, 'm14_route_16_blitz', { immediate: true }), true);
  state.story.pendingStepSparModifier = 'hyper_flow';
  state.story.pendingStepSparOpponentId = 'red';
  state.story.pendingChoiceOutcomeTag = 'Route 16 Detour';
  abortActiveStoryMission(state);
  assert.equal(state.story.activeMissionId, null);
  assert.equal(state.story.activeScene, null);
  assert.equal(state.story.activeChase, null);
  assert.equal(state.story.pendingStepSparModifier, null);
  assert.equal(state.story.pendingStepSparOpponentId, null);
  assert.equal(state.story.pendingChoiceOutcomeTag, null);
  assert.deepEqual(state.story.completedMissionIds, completedBeforeAbort);
});

test('Story Overhaul Phase 3: Mid-mission handoff preserves active branch cue, emits handoff toast, and clears on win', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.slice(0, 3).map((m) => m.id),
  ];

  assert.equal(beginStoryMission(state, 'm10_jail_orb_interference', { immediate: true }), true);
  skipActiveStoryScene(state);

  const m10 = getStoryMissionById('m10_jail_orb_interference');
  const streetState = createExplorationState('neighbourhood_street', 1280, 720, 'black');
  streetState.story = { ...state.story };
  streetState.player.x = m10.steps[0].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);

  let guard = 0;
  while (
    streetState.story.activeScene &&
    !buildExplorationHudSnapshot(streetState).story.activeScene?.awaitingChoice &&
    guard < 10
  ) {
    advanceStorySceneBeat(streetState);
    guard += 1;
  }
  assert.equal(selectStoryBeatChoice(streetState, 'dampen_orb'), true);
  skipActiveStoryScene(streetState);
  assert.equal(streetState.story.activeStepIndex, 1);

  // Handoff Black -> Blue carries forward the Orb Dampened branch cue & emits Handoff Complete toast
  assert.equal(handoffStoryStepLead(streetState, { immediate: true }), true);
  assert.equal(streetState.player.avatarId, 'blue');
  assert.ok(streetState.story.storyToast?.title.includes('Handoff Complete'));
  assert.equal(
    buildExplorationHudSnapshot(streetState).story.pendingBranchCue?.tag,
    'Orb Dampened'
  );

  streetState.player.x = m10.steps[1].x;
  stepExploration(streetState, makeInput({ interactPressed: true }), 1280, 720);
  skipActiveStoryScene(streetState);
  assert.equal(consumeRequestedStorySpar(streetState), null);
  assert.ok(streetState.story.completedMissionIds.includes('m10_jail_orb_interference'));
  assert.equal(buildExplorationHudSnapshot(streetState).story.pendingBranchCue, null);
});

test('Story Overhaul Phase 3: Rebuilt M17 desert meltdown chase -> spar, M18 finale -> act3Completed, and StorySaveData v1 clamping', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // 1. M17 desert meltdown pursuit chase -> seamlessly launches White hyper_flow spar
    const m17 = getStoryMissionById('m17_core_meltdown');
    assert.equal(m17.steps[1].chase?.id, 'm17_meltdown_gate_run');
    const houseLeakRegex = /\b(broke into (the )?house|front door|oak lane|living room|front door lock|upstairs|sofa)\b/i;
    const m17Texts = [
      ...m17.openingScene.beats.flatMap((b) => [b.line, b.stageDirection]),
      ...m17.steps.flatMap((st) => [
        ...st.scene.beats.flatMap((b) => [b.line, b.stageDirection]),
        ...(st.postSparScene?.beats.flatMap((b) => [b.line, b.stageDirection]) ?? []),
        ...(st.chase?.banterCues?.map((c) => c.line) ?? []),
      ]),
    ];
    for (const txt of m17Texts) {
      assert.equal(houseLeakRegex.test(txt), false, `M17 leaked house/Oak Lane copy: ${txt}`);
    }

    const desertState = createExplorationState('sandy_desert', 1280, 720, 'red');
    resetExplorationStoryProgress(desertState);
    desertState.story.act1Completed = true;
    desertState.story.act2Completed = true;
    desertState.story.completedMissionIds = ALL_STORY_MISSIONS
      .slice(0, 16)
      .map((m) => m.id);
    assert.equal(
      startStoryStepChase(desertState, 'm17_core_meltdown', 'm17_s2_base_gate_burnoff'),
      true
    );
    assert.equal(desertState.story.activeChase?.spec.mode, 'pursuit');
    assert.equal(desertState.story.activeChase?.spec.actorId, 'white');

    let caughtWhite = false;
    for (let i = 0; i < 420; i += 1) {
      stepExploration(desertState, makeInput({ right: true, sprint: true }), 1280, 720);
      if (!desertState.story.activeChase) {
        caughtWhite = true;
        break;
      }
    }
    assert.equal(caughtWhite, true, 'Red must catch White in Desert Meltdown Pursuit');
    assert.equal(
      desertState.story.activeScene?.scene.id,
      'm17_post_spar',
      'Winning M17 desert pursuit must flow directly into postChaseScene without an extra spar'
    );
    skipActiveStoryScene(desertState);
    assert.equal(consumeRequestedStorySpar(desertState), null);
    assert.ok(desertState.story.completedMissionIds.includes('m17_core_meltdown'));

    // 2. M18 rebuilt finale -> Full-Spectrum Blitz choice + Boss Phase 2 + epilogue -> act3Completed
    const finaleState = createExplorationState('town_centre', 1280, 720, 'green');
    resetExplorationStoryProgress(finaleState);
    finaleState.story.act1Completed = true;
    finaleState.story.act2Completed = true;
    finaleState.story.completedMissionIds = ALL_STORY_MISSIONS
      .filter((m) => m.id !== 'm18_full_spectrum_finale')
      .map((m) => m.id);

    assert.equal(beginStoryMission(finaleState, 'm18_full_spectrum_finale', { immediate: true }), true);
    skipActiveStoryScene(finaleState);

    const m18 = getStoryMissionById('m18_full_spectrum_finale');
    finaleState.player.x = m18.steps[0].x;
    stepExploration(finaleState, makeInput({ interactPressed: true }), 1280, 720);
    let guard = 0;
    while (
      finaleState.story.activeScene &&
      !buildExplorationHudSnapshot(finaleState).story.activeScene?.awaitingChoice &&
      guard < 10
    ) {
      advanceStorySceneBeat(finaleState);
      guard += 1;
    }
    assert.equal(selectStoryBeatChoice(finaleState, 'overdrive_rush'), true);
    assert.equal(
      buildExplorationHudSnapshot(finaleState).story.activeScene?.activeChoiceOutcomeTag,
      'Full-Spectrum Blitz'
    );
    skipActiveStoryScene(finaleState);
    const m18Spar = consumeRequestedStorySpar(finaleState);
    assert.ok(m18Spar);
    assert.equal(m18Spar.spec.isBoss, true);
    assert.equal(m18Spar.spec.bossPhase2Enabled, true);
    assert.equal(m18Spar.spec.matchModifier, 'hyper_flow');

    assert.equal(resolvePendingStorySpar(finaleState, true), true);
    skipActiveStoryScene(finaleState);
    assert.equal(finaleState.story.activeStepIndex, 1);

    const epilogueState = createExplorationState('greens_living_room', 1280, 720, 'green');
    epilogueState.story = { ...finaleState.story };
    epilogueState.player.x = m18.steps[1].x;
    stepExploration(epilogueState, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(epilogueState);
    assert.equal(epilogueState.story.act3Completed, true);
    assert.ok(epilogueState.story.completedMissionIds.includes('m18_full_spectrum_finale'));

    // 3a. StorySaveData v1 out-of-range activeStepIndex clamps safely on an earned mission
    store.set(
      SPECTRUM_LEAK_SAVE_KEY,
      JSON.stringify({
        version: 1,
        activeMissionId: 'm17_core_meltdown',
        activeStepIndex: 99,
        startedMissionIds: ['m17_core_meltdown'],
        completedMissionIds: ALL_STORY_MISSIONS.slice(0, 16).map((m) => m.id),
        completedSideMissionIds: [],
        act1Completed: true,
        act2Completed: true,
        act3Completed: false,
      })
    );
    const clampedSave = loadStoryProgress();
    assert.equal(clampedSave.activeMissionId, 'm17_core_meltdown');
    assert.equal(clampedSave.activeStepIndex, m17.steps.length - 1);
    assert.equal(clampedSave.completedMissionIds.length, 16);

    // 3b. StorySaveData v1 with an unearned activeMissionId safely sanitizes back to linear progression
    store.set(
      SPECTRUM_LEAK_SAVE_KEY,
      JSON.stringify({
        version: 1,
        activeMissionId: 'm17_core_meltdown',
        activeStepIndex: 1,
        startedMissionIds: ['m17_core_meltdown'],
        completedMissionIds: ACT_1_MISSIONS.map((m) => m.id),
        completedSideMissionIds: [],
        act1Completed: true,
        act2Completed: true,
        act3Completed: false,
      })
    );
    const sanitizedSave = loadStoryProgress();
    assert.equal(sanitizedSave.activeMissionId, 'm7_emergency_lab_briefing');
    assert.equal(sanitizedSave.activeStepIndex, 0);
    assert.equal(sanitizedSave.act1Completed, true);
    assert.equal(sanitizedSave.act2Completed, false);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Story Overhaul Phase 3: All playable campaign missions preserve IDs, concise beats (<=128 chars), British English, and tagged choices', () => {
  assert.equal(ALL_STORY_MISSIONS.length, 30);
  const usRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|pressurized|labeled|tires|meters|honor|curb)\b/i;

  for (const mission of ALL_STORY_MISSIONS) {
    const scenes = [
      mission.openingScene,
      ...mission.steps.flatMap((s) => [s.scene, s.postSparScene].filter(Boolean)),
    ];
    for (const sc of scenes) {
      if (!sc) continue;
      for (const b of sc.beats) {
        assert.ok(b.line.length <= 128, `${sc.id} line exceeds 128 chars: ${b.line}`);
        assert.equal(usRegex.test(b.line), false, `US spelling in ${sc.id}: ${b.line}`);
        if (b.choices) {
          for (const ch of b.choices) {
            assert.ok(
              ch.choiceOutcomeTag && ch.choiceOutcomeTag.trim().length > 0,
              `Choice ${sc.id}.${ch.id} must define a readable choiceOutcomeTag`
            );
            assert.ok(
              ch.responseBeat.line.length <= 128,
              `${sc.id}.${ch.id} responseBeat exceeds 128 chars: ${ch.responseBeat.line}`
            );
            assert.equal(
              usRegex.test(ch.responseBeat.line),
              false,
              `US spelling in ${sc.id}.${ch.id}: ${ch.responseBeat.line}`
            );
            for (const fb of ch.followUpBeats ?? []) {
              assert.ok(fb.line.length <= 128, `${sc.id}.${ch.id} followUp exceeds 128 chars: ${fb.line}`);
              assert.equal(usRegex.test(fb.line), false, `US spelling in ${sc.id}.${ch.id} followUp: ${fb.line}`);
            }
          }
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Campaign-Wide NPC Continuity, Chase Rework & Strict Linear Progression Tests
// ---------------------------------------------------------------------------

test('Campaign Continuity: M7 Blue remains after opening, follows Green across doors/fast-travel to Turquoise Lab, and stays coherent during Green -> Blue handoff', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(state);
  state.story.act1Completed = true;
  state.story.completedMissionIds = ACT_1_MISSIONS.map((m) => m.id);

  assert.equal(
    beginStoryMission(state, 'm7_emergency_lab_briefing', { immediate: true }),
    true
  );
  assert.equal(state.areaId, 'greens_living_room');
  assert.equal(state.player.avatarId, 'green');

  // Finish M7 opening scene -> Blue MUST remain in greens_living_room in 'following' mode (never vanish!)
  skipActiveStoryScene(state);
  const blueAfterOpening = state.npcs.find((n) => n.id === 'blue');
  assert.ok(blueAfterOpening, 'Blue must remain physically present in Living Room after M7 opening scene');
  assert.equal(state.characterContinuity.blue?.mode, 'following');
  const hudWithCompanion = buildExplorationHudSnapshot(state);
  assert.ok(
    hudWithCompanion.story.activeCompanions.some((c) => c.id === 'blue'),
    'HUD must display Blue as active companion'
  );

  // Walk Green right across the Living Room -> Blue physically follows Green!
  const blueStartX = blueAfterOpening.x;
  for (let i = 0; i < 90; i += 1) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  const blueMoved = state.npcs.find((n) => n.id === 'blue')!;
  assert.ok(blueMoved.x > blueStartX + 120, `Blue must physically walk/sprint after Green (start=${blueStartX}, now=${blueMoved.x})`);
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    1,
    'Blue must never be duplicated in Living Room'
  );

  // Walk to Front Door (x=245) even with companion Blue standing right beside Green ->
  // Door must ALWAYS take priority over "Talk to Blue", and Blue accompanies Green outside!
  state.player.x = 295;
  state.player.y = 0;
  const blueRightNextToDoor = state.npcs.find((n) => n.id === 'blue')!;
  blueRightNextToDoor.x = 290;
  stepExploration(state, makeInput(), 1280, 720);
  assert.ok(
    state.nearbyInteractableId !== null && state.nearbyNpcId === null,
    'Front Door must take priority over chatting with an active following companion'
  );
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 30; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
  }
  assert.equal(state.areaId, 'greens_front_yard');
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    1,
    'Blue must accompany Green into greens_front_yard with zero duplicates'
  );
  assert.equal(state.characterContinuity.blue?.mode, 'following');

  // Drive/Fast-Travel to Sandy Desert -> Blue arrives WITH Green in the desert!
  assert.equal(triggerFastTravel(state, 'sandy_desert'), true);
  for (let i = 0; i < 30; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
  }
  assert.equal(state.areaId, 'sandy_desert');
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    1,
    'Blue must fast-travel with Green into Sandy Desert'
  );

  // Enter Turquoise Lab through the real Lab Doors (x=1648) -> Blue accompanies Green inside!
  state.player.x = 1648;
  state.player.y = 0;
  stepExploration(state, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 30; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
  }
  assert.equal(state.areaId, 'turquoises_lab');
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    1,
    'Blue must travel with Green into Turquoise Lab'
  );
  assert.equal(
    state.npcs.filter((n) => n.id === 'green').length,
    0,
    'Active player Green must never be duplicated as an NPC'
  );

  // Complete M7 Step 1 in Turquoise Lab -> advances to Step 2 (Blue handoff)
  const m7 = getStoryMissionById('m7_emergency_lab_briefing');
  state.player.x = m7.steps[0].x;
  stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
  assert.ok(state.story.activeScene);
  skipActiveStoryScene(state);
  assert.equal(state.story.activeStepIndex, 1);
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    1,
    'Blue must remain visibly in Turquoise Lab right before Green -> Blue handoff'
  );

  // Execute Green -> Blue handoff -> Blue becomes player (zero duplicate Blue) AND Green remains present!
  const bluePosBeforeHandoff = state.npcs.find((n) => n.id === 'blue')!.x;
  assert.equal(handoffStoryStepLead(state, { immediate: true }), true);
  assert.equal(state.player.avatarId, 'blue');
  assert.ok(
    Math.abs(state.player.x - bluePosBeforeHandoff) <= 2,
    'Handoff should smoothly take over Blue at Blue live position'
  );
  assert.equal(
    state.npcs.filter((n) => n.id === 'blue').length,
    0,
    'Incoming lead Blue must NOT be duplicated as an NPC after handoff'
  );
  assert.equal(
    state.npcs.filter((n) => n.id === 'green').length,
    1,
    'Outgoing lead Green must remain physically present in Turquoise Lab after handoff'
  );
  assert.equal(
    state.npcs.filter((n) => n.id === 'turquoise').length,
    1,
    'Turquoise must remain physically present in her own lab with zero duplicates'
  );
});

test('Campaign Continuity: Autonomous exit travel (M13 White exits front door, M16 Red sprints east & no phantom Turquoise in desert)', () => {
  // 1. BFS real exit pathfinding across multi-hop areas
  const stepLivingToDesert = findNextExitTowardArea('greens_living_room', 'sandy_desert');
  assert.ok(stepLivingToDesert);
  assert.equal(stepLivingToDesert.targetAreaId, 'greens_front_yard');
  assert.equal(stepLivingToDesert.exitX, 245);

  const stepTownToHall = findNextExitTowardArea('town_centre', 'town_hall');
  assert.ok(stepTownToHall);
  assert.equal(stepTownToHall.targetAreaId, 'town_hall');
  assert.equal(stepTownToHall.exitX, 3300);

  // 2. M13 Opening: White leaves through the REAL front door (x=245), while Red/Black/Orange stay in the room!
  const m13State = createExplorationState('greens_living_room', 1280, 720, 'green');
  resetExplorationStoryProgress(m13State);
  m13State.story.act1Completed = true;
  m13State.story.act2Completed = true;
  m13State.story.completedMissionIds = [
    ...ACT_1_MISSIONS.map((m) => m.id),
    ...ACT_2_MISSIONS.map((m) => m.id),
  ];
  assert.equal(beginStoryMission(m13State, 'm13_house_meeting_for_real', { immediate: true }), true);
  skipActiveStoryScene(m13State);

  assert.equal(m13State.characterContinuity.white?.mode, 'leaving_area');
  assert.equal(m13State.characterContinuity.white?.targetX, 245);
  assert.ok(m13State.npcs.some((n) => n.id === 'white'), 'White must visibly walk to the front door instead of popping out');
  assert.ok(m13State.npcs.some((n) => n.id === 'red'), 'Red must remain present in Living Room');
  assert.ok(m13State.npcs.some((n) => n.id === 'black'), 'Black must remain present in Living Room');
  assert.ok(m13State.npcs.some((n) => n.id === 'orange'), 'Orange must remain present in Living Room');

  // Step frames so White walks all the way to the front door and cleanly transitions out
  for (let i = 0; i < 320; i += 1) {
    stepExploration(m13State, makeInput(), 1280, 720);
  }
  assert.equal(
    m13State.npcs.some((n) => n.id === 'white'),
    false,
    'White must smoothly exit Living Room once reaching the real front door'
  );
  const whiteAfterWalk = m13State.characterContinuity.white;
  assert.ok(
    whiteAfterWalk?.mode === 'in_transit' ||
      whiteAfterWalk?.areaId === 'greens_front_yard' ||
      whiteAfterWalk?.areaId === 'town_centre',
    'White must transition coherently out the front door'
  );

  // 3. M16 Opening: Red physically sprints east to x=2075; intercom-only Turquoise is NOT spawned physically in Sandy Desert
  const m16State = createExplorationState('sandy_desert', 1280, 720, 'green');
  resetExplorationStoryProgress(m16State);
  m16State.story.act1Completed = true;
  m16State.story.act2Completed = true;
  m16State.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 15).map((m) => m.id);
  assert.equal(beginStoryMission(m16State, 'm16_two_against_the_dunes', { immediate: true }), true);
  assert.equal(
    m16State.story.activeScene?.actors.some((a) => a.id === 'turquoise'),
    false,
    'Intercom-only Turquoise must not physically spawn on the desert floor during M16 opening'
  );
  skipActiveStoryScene(m16State);
  assert.equal(m16State.characterContinuity.red?.mode, 'traveling_to_point');
  assert.equal(m16State.characterContinuity.red?.targetX, 2075);
  assert.ok(m16State.npcs.some((n) => n.id === 'red'), 'Red must visibly sprint east toward the sand wall');
  for (let i = 0; i < 420; i += 1) {
    stepExploration(m16State, makeInput(), 1280, 720);
  }
  const redArrived = m16State.npcs.find((n) => n.id === 'red');
  assert.ok(redArrived && Math.abs(redArrived.x - 2075) <= 20, 'Red must settle at the sand wall waiting for Green');
});

test('Campaign Chase Audit: M6 has NO chase, all 5 retained chases are grounded to preceding waypoints (no cross-map teleports)', () => {
  const m6 = getStoryMissionById('m6_power_surge_dunes');
  for (const step of m6.steps) {
    assert.equal(step.chase, undefined, 'Mission 6 must NOT have any chase sequence');
  }
  assert.ok(
    m6.steps[0].postSparScene?.actors.some((a) => a.id === 'green'),
    'M6 post-spar finale must keep Green physically present beside Red'
  );

  // Verify exact set of 5 campaign chases (M1, M2, M14, M15, M17) and verify zero cross-map start teleports
  const chasesFound: Array<{ missionId: string; stepId: string; chaseId: string; mode: string }> = [];
  for (const mission of ALL_STORY_MISSIONS) {
    for (const step of mission.steps) {
      if (!step.chase) continue;
      chasesFound.push({
        missionId: mission.id,
        stepId: step.id,
        chaseId: step.chase.id,
        mode: step.chase.mode,
      });
      const deltaFromStep = Math.abs(step.chase.playerStartX - step.x);
      assert.ok(
        deltaFromStep <= 150,
        `Chase ${step.chase.id} starts at x=${step.chase.playerStartX}, too far (${deltaFromStep}px) from preceding step waypoint x=${step.x}`
      );
    }
  }

  assert.deepEqual(
    chasesFound.map((c) => c.chaseId),
    [
      'm1_oak_lane_voltage_chase',
      'm2_high_street_spark_sprint',
      'm14_route_16_escape',
      'm15_courtroom_mezzanine_scramble',
      'm17_meltdown_gate_run',
    ]
  );
});

test('Strict Linear Campaign Progression & Explicit Debug/Sandbox Mode (OFF by default, runtime-only, save-safe)', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    resetExplorationStoryProgress(state);

    // 1. Fresh save: ONLY Mission 1 is unlocked; Missions 2-18 are strictly locked; Sandbox is OFF by default
    const freshHud = buildExplorationHudSnapshot(state);
    assert.equal(freshHud.story.sandboxUnlockAllMissions, false);
    assert.equal(freshHud.story.missionUnlocks.m1_rent_day_static_shock.unlocked, true);
    for (const m of ALL_STORY_MISSIONS.slice(1)) {
      assert.equal(
        freshHud.story.missionUnlocks[m.id].unlocked,
        false,
        `Fresh save must lock ${m.id}`
      );
      assert.ok(
        freshHud.story.missionUnlocks[m.id].prerequisiteLabel?.includes('Complete Mission'),
        `${m.id} must expose a clear prerequisite label`
      );
      assert.equal(
        beginStoryMission(state, m.id, { immediate: true }),
        false,
        `Engine must refuse beginStoryMission for locked ${m.id}`
      );
    }
    assert.equal(
      startStoryStepChase(state, 'm14_route_16_blitz', 'm14_s1_oak_lane_sprint'),
      false,
      'Engine must refuse startStoryStepChase for locked Mission 14'
    );

    // 2. startedMissionIds NEVER grants unlock status
    assert.equal(
      isStoryMissionUnlocked('m2_dont_touch_glowing_thing', [], false),
      false
    );
    const badSave = sanitizeStorySaveData({
      version: 1,
      activeMissionId: 'm18_full_spectrum_finale',
      activeStepIndex: 1,
      startedMissionIds: ['m18_full_spectrum_finale'],
      completedMissionIds: [],
      completedSideMissionIds: [],
      act1Completed: false,
      act2Completed: false,
      act3Completed: false,
      storyDifficulty: 'standard',
    });
    assert.equal(badSave.activeMissionId, 'm1_rent_day_static_shock');
    assert.equal(badSave.activeStepIndex, 0);

    // 3. Completing M1 unlocks ONLY M2; replaying M1 does not roll back progress
    state.story.completedMissionIds = ['m1_rent_day_static_shock'];
    const afterM1 = buildExplorationHudSnapshot(state);
    assert.equal(afterM1.story.missionUnlocks.m1_rent_day_static_shock.unlocked, true);
    assert.equal(afterM1.story.missionUnlocks.m2_dont_touch_glowing_thing.unlocked, true);
    assert.equal(afterM1.story.missionUnlocks.m3_uncalibrated_test.unlocked, false);

    assert.equal(beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }), true);
    assert.ok(state.story.completedMissionIds.includes('m1_rent_day_static_shock'));
    assert.equal(
      buildExplorationHudSnapshot(state).story.missionUnlocks.m2_dont_touch_glowing_thing.unlocked,
      true
    );

    // 4. Explicit Debug / Sandbox Mode toggle unlocks all 18 in runtime without marking completed or corrupting save
    const rawSaveBeforeSandbox = store.get(SPECTRUM_LEAK_SAVE_KEY);
    assert.equal(setStorySandboxUnlockAll(state, true), true);
    const sandboxHud = buildExplorationHudSnapshot(state);
    assert.equal(sandboxHud.story.sandboxUnlockAllMissions, true);
    for (const m of ALL_STORY_MISSIONS) {
      assert.equal(sandboxHud.story.missionUnlocks[m.id].unlocked, true);
    }
    assert.deepEqual(
      state.story.completedMissionIds,
      ['m1_rent_day_static_shock'],
      'Enabling Sandbox Mode must NEVER mark missions completed'
    );

    // Launch & finish an unearned mission (M18) inside Sandbox Mode -> save & completedMissionIds remain untouched!
    assert.equal(beginStoryMission(state, 'm18_full_spectrum_finale', { immediate: true }), true);
    skipActiveStoryScene(state);
    const m18 = getStoryMissionById('m18_full_spectrum_finale');
    state.player.x = m18.steps[0].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(state);
    assert.ok(consumeRequestedStorySpar(state));
    assert.equal(resolvePendingStorySpar(state, true), true);
    skipActiveStoryScene(state);
    state.areaId = m18.steps[1].areaId;
    state.area = EXPLORATION_AREAS[m18.steps[1].areaId];
    state.player.x = m18.steps[1].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    skipActiveStoryScene(state);

    assert.equal(
      state.story.completedMissionIds.includes('m18_full_spectrum_finale'),
      false,
      'Finishing an unearned mission in Sandbox Mode must NOT corrupt completedMissionIds'
    );
    assert.equal(state.story.act3Completed, false);
    assert.equal(
      store.get(SPECTRUM_LEAK_SAVE_KEY),
      rawSaveBeforeSandbox,
      'Sandbox runs must NEVER overwrite real StorySaveData'
    );

    // Disabling Sandbox Mode cleanly restores strict linear progression
    assert.equal(setStorySandboxUnlockAll(state, false), false);
    assert.equal(
      buildExplorationHudSnapshot(state).story.missionUnlocks.m18_full_spectrum_finale.unlocked,
      false
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

// =============================================================================
// UPDATE 0A — EXPLORATION ENGINE FOUNDATIONS TESTS
// (Optional Terrain Profiles, Terrain-Aware Physics, Vertical Camera, World Graph)
// =============================================================================

function createSyntheticTerrainArea(
  overrides: Partial<import('./types').AreaDefinition> = {}
): import('./types').AreaDefinition {
  const base = getExplorationArea('greens_living_room');
  return {
    ...base,
    worldWidth: 2600,
    worldHeight: 900,
    floorY: 0,
    ceilingY: -760,
    wallThickness: 48,
    spawn: { x: 240, y: 0, facing: 1 },
    solids: [],
    interactables: [],
    exits: [],
    setPieces: [],
    ...overrides,
  };
}

test('Update 0A — getFloorYAt handles flat legacy areas, slopes, consecutive segments, steps, bounds, gaps, and malformed profiles', () => {
  // 1. Legacy flat area without groundProfile falls back to area.floorY
  const legacyArea = getExplorationArea('greens_living_room');
  assert.equal(legacyArea.groundProfile, undefined);
  assert.equal(getFloorYAt(legacyArea, -500), legacyArea.floorY);
  assert.equal(getFloorYAt(legacyArea, 0), legacyArea.floorY);
  assert.equal(getFloorYAt(legacyArea, 9999), legacyArea.floorY);
  assert.equal(getFloorYAt(legacyArea, Number.NaN), legacyArea.floorY);

  // 2. Single flat segment
  const flatProfileArea = createSyntheticTerrainArea({
    floorY: 0,
    groundProfile: [{ x1: 100, x2: 800, y1: -40, y2: -40 }],
  });
  assert.equal(getFloorYAt(flatProfileArea, 100), -40);
  assert.equal(getFloorYAt(flatProfileArea, 450), -40);
  assert.equal(getFloorYAt(flatProfileArea, 800), -40);
  // Outside bounds clamps cleanly to leftmost y1 / rightmost y2
  assert.equal(getFloorYAt(flatProfileArea, -200), -40);
  assert.equal(getFloorYAt(flatProfileArea, 2000), -40);

  // 3. Ascending slope (upward is negative Y)
  const ascendingArea = createSyntheticTerrainArea({
    groundProfile: [{ x1: 200, x2: 600, y1: 0, y2: -120 }],
  });
  assert.equal(getFloorYAt(ascendingArea, 200), 0);
  assert.equal(getFloorYAt(ascendingArea, 300), -30);
  assert.equal(getFloorYAt(ascendingArea, 400), -60);
  assert.equal(getFloorYAt(ascendingArea, 500), -90);
  assert.equal(getFloorYAt(ascendingArea, 600), -120);
  assert.equal(getFloorYAt(ascendingArea, 50), 0);
  assert.equal(getFloorYAt(ascendingArea, 950), -120);

  // 4. Descending slope (downward is positive Y)
  const descendingArea = createSyntheticTerrainArea({
    groundProfile: [{ x1: 200, x2: 600, y1: -100, y2: 60 }],
  });
  assert.equal(getFloorYAt(descendingArea, 200), -100);
  assert.equal(getFloorYAt(descendingArea, 400), -20);
  assert.equal(getFloorYAt(descendingArea, 600), 60);

  // 5. Multiple consecutive segments (flat -> ascending -> plateau -> descending -> valley)
  const multiSegArea = createSyntheticTerrainArea({
    groundProfile: [
      { x1: 0, x2: 400, y1: 0, y2: 0 },
      { x1: 400, x2: 800, y1: 0, y2: -120 },
      { x1: 800, x2: 1200, y1: -120, y2: -120 },
      { x1: 1200, x2: 1600, y1: -120, y2: 40 },
      { x1: 1600, x2: 2000, y1: 40, y2: 40 },
    ],
  });
  assert.equal(getFloorYAt(multiSegArea, 200), 0);
  assert.equal(getFloorYAt(multiSegArea, 600), -60);
  assert.equal(getFloorYAt(multiSegArea, 1000), -120);
  assert.equal(getFloorYAt(multiSegArea, 1400), -40);
  assert.equal(getFloorYAt(multiSegArea, 1800), 40);

  // 6. Deliberate vertical step at shared boundary (half-open [x1, x2) convention, order-independent)
  const steppedArea = createSyntheticTerrainArea({
    groundProfile: [
      { x1: 0, x2: 500, y1: 0, y2: 0 },
      { x1: 500, x2: 1000, y1: -80, y2: -80 },
    ],
  });
  assert.equal(getFloorYAt(steppedArea, 499.5), 0);
  assert.equal(getFloorYAt(steppedArea, 500), -80);
  assert.equal(getFloorYAt(steppedArea, 500.5), -80);
  assert.equal(getFloorYAt(steppedArea, 1000), -80);

  const reversedSteppedArea = createSyntheticTerrainArea({
    groundProfile: [
      { x1: 500, x2: 1000, y1: -80, y2: -80 },
      { x1: 0, x2: 500, y1: 0, y2: 0 },
    ],
  });
  assert.equal(getFloorYAt(reversedSteppedArea, 499.5), 0);
  assert.equal(getFloorYAt(reversedSteppedArea, 500), -80);

  // 7. Gap between disconnected segments resolves deterministically to nearest endpoint
  const gappedArea = createSyntheticTerrainArea({
    groundProfile: [
      { x1: 0, x2: 300, y1: 0, y2: -20 },
      { x1: 500, x2: 800, y1: -90, y2: -90 },
    ],
  });
  assert.equal(getFloorYAt(gappedArea, 340), -20);
  assert.equal(getFloorYAt(gappedArea, 460), -90);

  // 8. Empty profile and malformed segments fall back safely with zero NaN/undefined
  const emptyProfileArea = createSyntheticTerrainArea({
    floorY: 12,
    groundProfile: [],
  });
  assert.equal(getFloorYAt(emptyProfileArea, 300), 12);

  const mixedMalformedArea = createSyntheticTerrainArea({
    floorY: 15,
    groundProfile: [
      { x1: Number.NaN, x2: 200, y1: 0, y2: -50 },
      { x1: 400, x2: 100, y1: 0, y2: -50 }, // inverted x2 < x1
      { x1: 200, x2: 200, y1: -10, y2: -35 }, // zero-width vertical segment
      { x1: 300, x2: 700, y1: -50, y2: -90 },
      { x1: 800, x2: Number.POSITIVE_INFINITY, y1: 0, y2: 0 },
    ],
  });
  assert.equal(getFloorYAt(mixedMalformedArea, 200), -35);
  assert.equal(getFloorYAt(mixedMalformedArea, 500), -70);
  assert.ok(Number.isFinite(getFloorYAt(mixedMalformedArea, 100)));

  const allMalformedArea = createSyntheticTerrainArea({
    floorY: 22,
    groundProfile: [
      { x1: Number.NaN, x2: 200, y1: 0, y2: 0 },
      { x1: 500, x2: 100, y1: 0, y2: -20 },
    ],
  });
  assert.equal(getFloorYAt(allMalformedArea, 300), 22);
  assert.equal(getFloorYAt(allMalformedArea, Number.POSITIVE_INFINITY), 22);
});

test('Update 0A — Engine integration: player, NPCs, chase actors, jumping, and elevated platforms behave cleanly on sloped terrain', () => {
  const slopedArea = createSyntheticTerrainArea({
    groundProfile: [
      { x1: 0, x2: 400, y1: 0, y2: 0 },
      { x1: 400, x2: 900, y1: 0, y2: -150 }, // ascending 0.30 slope
      { x1: 900, x2: 1300, y1: -150, y2: -150 }, // upper plateau
      { x1: 1300, x2: 1800, y1: -150, y2: 0 }, // descending 0.30 slope
      { x1: 1800, x2: 2600, y1: 64, y2: 64 }, // sheer 64px step-down cliff
    ],
    solids: [
      {
        id: 'upper_catwalk',
        label: 'Upper Catwalk',
        x: 880,
        y: -270,
        width: 340,
        height: 18,
        type: 'platform',
      },
    ],
  });

  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.area = slopedArea;
  state.setPieces = [];
  state.npcs = [];
  state.player.x = 320;
  state.player.y = getFloorYAt(slopedArea, 320);
  state.player.grounded = true;
  state.player.standingOnId = 'floor';

  // 1. Walk uphill across flat -> slope -> plateau: stay continuously grounded on terrain
  let reachedPlateau = false;
  for (let i = 0; i < 240; i += 1) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
    const expectedY = getFloorYAt(slopedArea, state.player.x);
    assert.ok(Number.isFinite(state.player.y));
    assert.equal(state.player.grounded, true, `Player should stay grounded walking uphill at x=${state.player.x}`);
    assert.equal(state.player.standingOnId, 'floor');
    assert.ok(
      Math.abs(state.player.y - expectedY) < 0.01,
      `Expected player.y=${state.player.y} to match slope floorY=${expectedY} at x=${state.player.x}`
    );
    if (state.player.x >= 960) {
      reachedPlateau = true;
      break;
    }
  }
  assert.equal(reachedPlateau, true);
  assert.ok(Math.abs(state.player.y - -150) < 0.01);

  // 2. Jump while on slope and land cleanly back on sloped terrain
  state.player.x = 600;
  state.player.y = getFloorYAt(slopedArea, 600);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.grounded = true;
  state.player.standingOnId = 'floor';
  stepExploration(state, makeInput({ right: true, jump: true, jumpPressed: true }), 1280, 720);
  assert.equal(state.player.grounded, false);
  assert.ok(state.player.vy < 0);

  let landedOnSlope = false;
  for (let i = 0; i < 90; i += 1) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
    if (state.player.grounded) {
      const expectedY = getFloorYAt(slopedArea, state.player.x);
      assert.ok(Math.abs(state.player.y - expectedY) < 0.01);
      assert.equal(state.player.standingOnId, 'floor');
      landedOnSlope = true;
      break;
    }
  }
  assert.equal(landedOnSlope, true, 'Player should land cleanly onto sloped ground after jumping');

  // 3. Walk downhill across plateau -> descending slope (zero airborne stutter)
  state.player.x = 1260;
  state.player.y = getFloorYAt(slopedArea, 1260);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.grounded = true;
  state.player.standingOnId = 'floor';
  let reachedBottomOfSlope = false;
  for (let i = 0; i < 160; i += 1) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
    if (state.player.x >= 1760) {
      reachedBottomOfSlope = true;
      break;
    }
    const expectedY = getFloorYAt(slopedArea, state.player.x);
    assert.equal(
      state.player.grounded,
      true,
      `Player should stay smoothly grounded sprinting downhill at x=${state.player.x}`
    );
    assert.ok(Math.abs(state.player.y - expectedY) < 0.01);
  }
  assert.equal(reachedBottomOfSlope, true);

  // 4. Walk off the deliberate 64px cliff step at x=1800: detaches and lands cleanly at y=64
  let detachedAtCliff = false;
  let landedBelowCliff = false;
  for (let i = 0; i < 80; i += 1) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
    if (state.player.x >= 1800 && !state.player.grounded) {
      detachedAtCliff = true;
    }
    if (detachedAtCliff && state.player.grounded && Math.abs(state.player.y - 64) < 0.01) {
      landedBelowCliff = true;
      break;
    }
  }
  assert.equal(detachedAtCliff, true, 'Sheer step drop (>16px) should let gravity take over');
  assert.equal(landedBelowCliff, true, 'Player should land cleanly on lower terrain after step drop');

  // 5. Elevated platform keeps priority above terrain profile
  state.player.x = 1020;
  state.player.y = -320;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.grounded = false;
  state.player.standingOnId = null;
  for (let i = 0; i < 40; i += 1) {
    stepExploration(state, makeInput({}), 1280, 720);
    if (state.player.grounded) break;
  }
  assert.equal(state.player.grounded, true);
  assert.equal(state.player.standingOnId, 'upper_catwalk');
  assert.equal(state.player.y, -270, 'Elevated platform must take priority over lower terrain');

  // 6. NPC grounding & walking along sloped terrain (continuity travel + free-roam pacing)
  state.characterContinuity.blue = {
    id: 'blue',
    areaId: state.areaId,
    x: 450,
    y: getFloorYAt(slopedArea, 450),
    facing: 1,
    mode: 'traveling_to_point',
    mood: 'neutral',
    targetX: 850,
    travelSpeed: 4.0,
    onArrivalMode: 'waiting',
    storyPinned: true,
  };
  state.npcs = [
    {
      id: 'blue',
      x: 450,
      y: getFloorYAt(slopedArea, 450),
      vx: 0,
      vy: 0,
      grounded: true,
      running: true,
      facing: 1,
      walkCycle: 0,
      moveBlend: 0,
      paceDir: 1,
      pauseFrames: 0,
      blinkTimer: 60,
      isBlinking: false,
      mood: 'neutral',
      lifecycleMode: 'traveling_to_point',
      targetX: 850,
    },
    {
      id: 'orange',
      x: 520,
      y: getFloorYAt(slopedArea, 520),
      vx: 0,
      vy: 0,
      grounded: true,
      running: false,
      facing: 1,
      walkCycle: 0,
      moveBlend: 0,
      paceDir: 1,
      pauseFrames: 0,
      blinkTimer: 60,
      isBlinking: false,
      mood: 'happy',
      storyStaging: {
        missionId: 'm1_rent_day_static_shock',
        phase: 'active_mission',
        anchorX: 600,
        paceRadius: 180,
      },
    },
  ];
  for (let i = 0; i < 90; i += 1) {
    stepExploration(state, makeInput({}), 1280, 720);
    for (const npc of state.npcs) {
      const expectedNpcY = getFloorYAt(slopedArea, npc.x);
      assert.ok(Number.isFinite(npc.y));
      assert.equal(npc.grounded, true, `NPC ${npc.id} should stay grounded walking slope at x=${npc.x}`);
      assert.ok(
        Math.abs(npc.y - expectedNpcY) < 0.01,
        `NPC ${npc.id} y=${npc.y} should match slope floorY=${expectedNpcY} at x=${npc.x}`
      );
    }
  }
  assert.ok(state.npcs[0].x > 700, 'Traveling NPC should traverse uphill along slope toward targetX');
  assert.ok(state.npcs[1].x !== 520, 'Free-roam pacing NPC should move along slope');

  // 7. Chase actor grounding on sloped terrain (without mutating EXPLORATION_AREAS)
  const chaseState = createExplorationState('neighbourhood_street', 1280, 720, 'blue');
  setStorySandboxUnlockAll(chaseState, true);
  const started = startStoryStepChase(
    chaseState,
    'm1_rent_day_static_shock',
    'm1_step_street_spar'
  );
  assert.equal(started, true);
  const chaseAreaWithSlope: import('./types').AreaDefinition = {
    ...chaseState.area,
    groundProfile: [
      { x1: 0, x2: 900, y1: 0, y2: 0 },
      { x1: 900, x2: 1800, y1: 0, y2: -120 },
      { x1: 1800, x2: chaseState.area.worldWidth, y1: -120, y2: 0 },
    ],
  };
  chaseState.area = chaseAreaWithSlope;
  assert.ok(chaseState.story.activeChase);
  chaseState.story.activeChase.actor.x = 1100;
  chaseState.story.activeChase.actor.y = getFloorYAt(chaseAreaWithSlope, 1100);
  chaseState.story.activeChase.actor.grounded = true;
  for (let i = 0; i < 45; i += 1) {
    stepExploration(chaseState, makeInput({ right: true, sprint: true }), 1280, 720);
    const activeChase = chaseState.story.activeChase;
    if (!activeChase || activeChase.status !== 'active') break;
    assert.ok(Number.isFinite(activeChase.actor.y));
    const expectedFloor = getFloorYAt(chaseAreaWithSlope, activeChase.actor.x);
    assert.ok(
      activeChase.actor.y <= expectedFloor + 0.5,
      `Chase actor must never clip below sloped terrain (${activeChase.actor.y} > ${expectedFloor})`
    );
  }

  // 8. Legacy flat areas (all 31 pre-Forest areas) remain completely untouched (zero groundProfile/cameraBounds mutations)
  const slopedExpansionAreas = new Set<string>([
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_hollow_grotto',
    'forest_sunlit_glade',
    'forest_pine_ridge',
    'downtown_shopping_centre',
    'downtown_civic_boulevard',
    'downtown_police_station',
    'downtown_hospital_grounds',
    'downtown_hospital_reception',
    'downtown_market_lane',
    'downtown_rooftops',
  ]);
  for (const area of Object.values(EXPLORATION_AREAS)) {
    if (slopedExpansionAreas.has(area.id)) continue;
    assert.equal(area.groundProfile, undefined, `${area.id} should remain a legacy flat area`);
    assert.equal(area.cameraBounds, undefined, `${area.id} should remain legacy camera behaviour`);
    assert.equal(
      area.verticalFollowBias,
      undefined,
      `${area.id} should remain legacy camera bias`
    );
    assert.equal(getFloorYAt(area, area.spawn.x), area.floorY);
  }
});

test('Update 0A — Vertical camera foundation preserves legacy areas, clamps cameraBounds, applies verticalFollowBias, and lerps smoothly', () => {
  // 1. Legacy area preserves exact vertical camera formula & horizontal clamping
  const legacyArea = getExplorationArea('greens_living_room');
  assert.equal(resolveExplorationCameraTargetY(legacyArea, 0, 'explore'), 0);
  assert.equal(resolveExplorationCameraTargetY(legacyArea, -100, 'explore'), -34);
  assert.equal(resolveExplorationCameraTargetY(legacyArea, -600, 'explore'), -118);
  assert.equal(resolveExplorationCameraTargetY(legacyArea, 200, 'explore'), 0);
  assert.equal(resolveExplorationCameraTargetY(legacyArea, -500, 'chase'), -124);
  assert.equal(resolveExplorationCameraTargetY(legacyArea, 100, 'scene'), 28);

  // 2. clampCameraY handles valid, reversed, and malformed bounds safely
  assert.equal(clampCameraY(-500, { minY: -400, maxY: 120 }), -400);
  assert.equal(clampCameraY(250, { minY: -400, maxY: 120 }), 120);
  assert.equal(clampCameraY(-150, { minY: -400, maxY: 120 }), -150);
  assert.equal(clampCameraY(-500, { minY: 120, maxY: -400 }), -400); // reversed min/max
  assert.equal(clampCameraY(-150, { minY: Number.NaN, maxY: 120 }), -150);

  // 3. Area with cameraBounds clamps upper/lower limits & supports verticalFollowBias
  const tallArea = createSyntheticTerrainArea({
    worldWidth: 2800,
    cameraBounds: { minY: -420, maxY: 140 },
    verticalFollowBias: -24,
  });
  assert.equal(resolveExplorationCameraTargetY(tallArea, 0, 'explore'), -24);
  assert.equal(resolveExplorationCameraTargetY(tallArea, -200, 'explore'), -224);
  assert.equal(resolveExplorationCameraTargetY(tallArea, -700, 'explore'), -420);
  assert.equal(resolveExplorationCameraTargetY(tallArea, 350, 'explore'), 140);

  // 4. verticalFollowBias without cameraBounds shifts the legacy envelope predictably
  const biasedOnlyArea = createSyntheticTerrainArea({
    verticalFollowBias: -30,
  });
  assert.equal(resolveExplorationCameraTargetY(biasedOnlyArea, 0, 'explore'), -30);
  assert.equal(resolveExplorationCameraTargetY(biasedOnlyArea, -100, 'explore'), -64);

  // 5. Smooth vertical lerp (non-snapping) + horizontal clamping preserved
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.area = tallArea;
  state.player.x = 1400;
  state.player.y = 0;
  updateExplorationCamera(state, 1280, 720, true);
  assert.equal(state.camera.y, -24);
  const { visibleWorldWidth } = computeViewportWorldWidth(1280, 720, state.camera.zoom);
  assert.equal(
    state.camera.x,
    clampCameraX(1400, tallArea.worldWidth, visibleWorldWidth)
  );

  // Move player to high elevated tier (-340) -> target is -364, should lerp smoothly
  state.player.y = -340;
  const camYBefore = state.camera.y;
  updateExplorationCamera(state, 1280, 720, false);
  const camYAfter1 = state.camera.y;
  assert.ok(camYAfter1 < camYBefore, 'Camera should move upward smoothly toward elevated player');
  assert.ok(camYAfter1 > -364, 'Camera should not abruptly snap to target in a single frame');

  let prevY = camYAfter1;
  for (let i = 0; i < 60; i += 1) {
    updateExplorationCamera(state, 1280, 720, false);
    assert.ok(state.camera.y <= prevY + 0.001, 'Camera Y should move monotonically toward target');
    assert.ok(state.camera.y >= -420 && state.camera.y <= 140, 'Camera Y must stay within cameraBounds');
    prevY = state.camera.y;
  }
  assert.ok(Math.abs(state.camera.y - -364) < 1.5, 'Camera Y should converge cleanly to target');

  // Extreme horizontal edge still clamps cleanly with vertical bounds active
  state.player.x = 50;
  updateExplorationCamera(state, 1280, 720, true);
  assert.equal(
    state.camera.x,
    clampCameraX(50, tallArea.worldWidth, visibleWorldWidth),
    'Horizontal camera clamping must remain completely unchanged'
  );
});

test('Update 0A — World graph integrity: all 40 registered areas have valid references, safe spawns, core reachability, classified placeholders, and multi-loop routing', () => {
  const registeredIds = new Set(Object.keys(EXPLORATION_AREAS));
  assert.equal(registeredIds.size, 40, 'Expected 40 registered exploration areas');

  function assertSafeSpawn(
    label: string,
    destAreaId: import('./types').AreaId,
    spawnX: number,
    spawnY: number
  ): void {
    const destArea = EXPLORATION_AREAS[destAreaId];
    assert.ok(destArea, `${label}: target area "${destAreaId}" must exist in EXPLORATION_AREAS`);
    assert.ok(Number.isFinite(spawnX) && Number.isFinite(spawnY), `${label}: spawn must be finite`);
    assert.ok(
      spawnX >= destArea.wallThickness && spawnX <= destArea.worldWidth - destArea.wallThickness,
      `${label}: spawn x=${spawnX} out of horizontal bounds [${destArea.wallThickness}, ${destArea.worldWidth - destArea.wallThickness}] in ${destAreaId}`
    );
    const floorY = getFloorYAt(destArea, spawnX);
    assert.ok(
      spawnY <= floorY + 4 && spawnY - EXPLORATION_PHYSICS.playerHeight >= destArea.ceilingY - 4,
      `${label}: spawn y=${spawnY} out of vertical bounds [${destArea.ceilingY + EXPLORATION_PHYSICS.playerHeight}, ${floorY}] in ${destAreaId}`
    );

    const halfW = EXPLORATION_PHYSICS.playerWidth * 0.5;
    const pLeft = spawnX - halfW;
    const pRight = spawnX + halfW;
    const pTop = spawnY - EXPLORATION_PHYSICS.playerHeight;
    const pBottom = spawnY;
    for (const solid of destArea.solids) {
      if (solid.type !== 'solid') continue;
      // Standing cleanly on top of a solid surface (pBottom <= solid.y + 4) is permitted; embedding inside is not
      const overlapsHoriz = pRight > solid.x + 2 && pLeft < solid.x + solid.width - 2;
      const embeddedVert = pBottom > solid.y + 4 && pTop < solid.y + solid.height - 4;
      assert.equal(
        overlapsHoriz && embeddedVert,
        false,
        `${label}: spawn (${spawnX}, ${spawnY}) in ${destAreaId} is embedded inside solid collider "${solid.id}"`
      );
    }
  }

  // 1. Validate every registered area's spawn, interactables, exits, and placeholder classification
  const adjacency = new Map<string, Set<string>>();
  const placeholderIds: string[] = [];

  for (const area of Object.values(EXPLORATION_AREAS)) {
    assertSafeSpawn(`default spawn (${area.id})`, area.id, area.spawn.x, area.spawn.y);
    const neighbors = new Set<string>();

    for (const obj of area.interactables) {
      if (obj.actionKind === 'transition') {
        assert.ok(
          obj.targetAreaId && registeredIds.has(obj.targetAreaId),
          `Interactable "${obj.id}" in ${area.id} references invalid targetAreaId "${String(obj.targetAreaId)}"`
        );
        assert.ok(
          obj.targetSpawn,
          `Transition interactable "${obj.id}" in ${area.id} must define targetSpawn`
        );
        assertSafeSpawn(
          `interactable ${area.id}.${obj.id} -> ${obj.targetAreaId}`,
          obj.targetAreaId,
          obj.targetSpawn.x,
          obj.targetSpawn.y
        );
        neighbors.add(obj.targetAreaId);
      } else if (obj.actionKind === 'exit_placeholder') {
        placeholderIds.push(`${area.id}:${obj.id}`);
        assert.equal(
          obj.targetAreaId,
          undefined,
          `Placeholder "${obj.id}" in ${area.id} should not define a live targetAreaId`
        );
        assert.ok(
          obj.noticeBody.trim().length > 0,
          `Placeholder "${obj.id}" in ${area.id} should explain why it is locked/unavailable`
        );
      }
    }

    for (const ex of area.exits) {
      if (ex.targetAreaId !== null) {
        assert.ok(
          registeredIds.has(ex.targetAreaId),
          `Exit "${ex.id}" in ${area.id} references invalid targetAreaId "${ex.targetAreaId}"`
        );
        const destArea = EXPLORATION_AREAS[ex.targetAreaId];
        const spawnX = ex.targetSpawnX ?? destArea.spawn.x;
        const spawnY = getFloorYAt(destArea, spawnX);
        assertSafeSpawn(
          `exit ${area.id}.${ex.id} -> ${ex.targetAreaId}`,
          ex.targetAreaId,
          spawnX,
          spawnY
        );
        neighbors.add(ex.targetAreaId);
      }
    }

    adjacency.set(area.id, neighbors);
  }

  // Classify locked/placeholder exits explicitly
  assert.ok(placeholderIds.length >= 2, 'Expected locked/placeholder exits to be explicitly classified');
  assert.ok(placeholderIds.includes('school_hallway:east_stairwell_locked'));
  assert.ok(placeholderIds.includes('sandy_desert:desert_frontier_sign'));

  // 2. Validate all fast-travel & bus transit destinations
  for (const stop of [...FAST_TRAVEL_DESTINATIONS, ...BUS_ROUTE_DESTINATIONS]) {
    assert.ok(
      registeredIds.has(stop.areaId),
      `Transit stop "${stop.id}" references invalid area "${stop.areaId}"`
    );
    assertSafeSpawn(`transit stop ${stop.id}`, stop.areaId, stop.spawn.x, stop.spawn.y);
  }

  // 3. Core reachability via BFS over real transitions from greens_living_room
  const reachable = new Set<string>(['greens_living_room']);
  const queue: string[] = ['greens_living_room'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const nexts = adjacency.get(cur);
    if (!nexts) continue;
    for (const nextId of nexts) {
      if (!reachable.has(nextId)) {
        reachable.add(nextId);
        queue.push(nextId);
      }
    }
  }
  const unreachable = [...registeredIds].filter((id) => !reachable.has(id));
  assert.deepEqual(
    unreachable,
    [],
    `All 37 registered areas should be reachable from greens_living_room via real transitions (unreachable: ${unreachable.join(', ')})`
  );

  // 4. Non-linear & multi-loop routing readiness: hubs with >2 neighbours and bidirectional cycles resolve cleanly
  const multiBranchHubs = [...adjacency.entries()].filter(([, n]) => n.size > 2);
  assert.ok(
    multiBranchHubs.length >= 5,
    `Expected >=5 multi-branch hub areas with >2 neighbours (found ${multiBranchHubs.length})`
  );
  // Bidirectional cycle check & shortest-path resolution across deep branches
  const stepLivingToLab = findNextExitTowardArea('greens_living_room', 'turquoises_lab');
  assert.ok(stepLivingToLab && stepLivingToLab.hops >= 2);
  const stepLabToLiving = findNextExitTowardArea('turquoises_lab', 'greens_living_room');
  assert.ok(stepLabToLiving && stepLabToLiving.hops >= 2);
  const stepBedroomToDesert = findNextExitTowardArea('bedroom_pink', 'sandy_desert');
  assert.ok(stepBedroomToDesert && stepBedroomToDesert.hops >= 3);
  assert.equal(findNextExitTowardArea('town_centre', 'town_centre'), null);
});

// ============================================================================
// UPDATE 0B: COLLIDER CACHING & SPATIAL PERFORMANCE FOUNDATIONS
// ============================================================================

function referenceFullScanOverlap(
  colliders: readonly SolidCollider[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): SolidCollider[] {
  const qMinX = Math.min(minX, maxX);
  const qMaxX = Math.max(minX, maxX);
  const qMinY = Math.min(minY, maxY);
  const qMaxY = Math.max(minY, maxY);
  const hits: SolidCollider[] = [];
  for (const col of colliders) {
    const cMinX = Math.min(col.x, col.x + col.width);
    const cMaxX = Math.max(col.x, col.x + col.width);
    const cMinY = Math.min(col.y, col.y + col.height);
    const cMaxY = Math.max(col.y, col.y + col.height);
    if (cMaxX >= qMinX && cMinX <= qMaxX && cMaxY >= qMinY && cMinY <= qMaxY) {
      hits.push(col);
    }
  }
  return hits;
}

function buildSyntheticMultiTierArea(colliderCount = 240): AreaDefinition {
  const solids: SolidCollider[] = [
    { id: 'wall_left', x: 0, y: -1200, width: 48, height: 1240, type: 'solid', label: 'Left Wall' },
    { id: 'wall_right', x: 11952, y: -1200, width: 48, height: 1240, type: 'solid', label: 'Right Wall' },
  ];
  const tierYs = [-72, -216, -384, -576];
  let idx = 0;
  while (solids.length < colliderCount - 1) {
    const tier = idx % tierYs.length;
    const colX = 120 + Math.floor(idx / tierYs.length) * 195 + (tier % 2) * 32;
    const isSolidObstacle = tier === 0 && idx % 8 === 0;
    solids.push({
      id: `tier_${tier}_col_${idx}`,
      x: colX,
      y: isSolidObstacle ? -68 : tierYs[tier],
      width: isSolidObstacle ? 74 : 148,
      height: isSolidObstacle ? 68 : 16,
      type: isSolidObstacle ? 'solid' : 'platform',
      label: `Tier ${tier} Collider ${idx}`,
    });
    idx += 1;
  }
  // Include an intentionally huge overflow collider spanning > 128 grid cells
  solids.push({
    id: 'mega_sky_deck',
    x: 400,
    y: -920,
    width: 10800,
    height: 24,
    type: 'platform',
    label: 'Mega Sky Deck',
  });

  const base = EXPLORATION_AREAS.town_centre;
  return {
    ...base,
    worldWidth: 12000,
    ceilingY: -1200,
    solids,
    setPieces: [],
    interactables: [],
    exits: [],
  };
}

test('Update 0B — spatial index handles single-cell, multi-cell, exact boundaries, negative coords, stacked tiers, overflow, empty areas, and invalid fallback', () => {
  const cellSize = DEFAULT_SPATIAL_CELL_SIZE; // 192
  const syntheticColliders: SolidCollider[] = [
    // 0: single-cell collider inside cell (0, -1)
    { id: 'single_cell', x: 40, y: -80, width: 60, height: 40, type: 'solid', label: 'Single Cell' },
    // 1: second collider in the exact same cell (0, -1)
    { id: 'same_cell_second', x: 110, y: -60, width: 50, height: 40, type: 'platform', label: 'Same Cell Second' },
    // 2: multi-cell collider spanning cells (0..3, -1..0)
    { id: 'multi_cell', x: 150, y: -40, width: 500, height: 60, type: 'platform', label: 'Multi Cell' },
    // 3: exact boundary collider starting right on x = 192 and y = -192
    { id: 'exact_boundary_right', x: cellSize, y: -cellSize, width: 80, height: 16, type: 'platform', label: 'Boundary Right' },
    // 4: exact boundary collider ending right on x = 192
    { id: 'exact_boundary_left', x: 112, y: -cellSize, width: 80, height: 16, type: 'platform', label: 'Boundary Left' },
    // 5: negative X & negative Y collider
    { id: 'neg_coords', x: -420, y: -520, width: 140, height: 24, type: 'solid', label: 'Negative Coords' },
    // 6: vertically stacked lower tier at x = 900
    { id: 'stack_low', x: 900, y: -60, width: 120, height: 16, type: 'platform', label: 'Stack Low' },
    // 7: vertically stacked upper tier at x = 900
    { id: 'stack_high', x: 900, y: -420, width: 120, height: 16, type: 'platform', label: 'Stack High' },
    // 8: giant overflow collider (> 128 cells at cellSize 192 -> > 24576px wide)
    { id: 'giant_overflow', x: -1000, y: -800, width: 32000, height: 20, type: 'platform', label: 'Giant Overflow' },
  ];

  const index = buildSpatialColliderIndex(syntheticColliders, cellSize);
  assert.ok(index.overflowIndices.includes(8), 'giant collider should be routed to overflowIndices');

  // Single-cell + multiple colliders in same cell preserve original order and dedup
  const cell0 = querySpatialIndex(index, 50, 140, -90, -20);
  const cell0Ids = cell0.map((c) => c.id);
  assert.ok(cell0Ids.includes('single_cell'));
  assert.ok(cell0Ids.includes('same_cell_second'));
  assert.ok(cell0Ids.includes('multi_cell'));
  assert.ok(cell0Ids.includes('giant_overflow'), 'overflow collider is always checked safely');
  assert.equal(new Set(cell0Ids).size, cell0Ids.length, 'must never return duplicate colliders');
  assert.ok(
    cell0Ids.indexOf('single_cell') < cell0Ids.indexOf('same_cell_second') &&
      cell0Ids.indexOf('same_cell_second') < cell0Ids.indexOf('multi_cell'),
    'must preserve original collider array ordering'
  );

  // Multi-cell collider spanning 4 cells appears only ONCE even when querying all 4 cells
  const multiSpan = querySpatialIndex(index, 140, 660, -50, 25);
  assert.equal(
    multiSpan.filter((c) => c.id === 'multi_cell').length,
    1,
    'multi-cell collider must be deduplicated to a single entry'
  );

  // Exact cell boundary query at x = 192, y = -192 hits BOTH left and right boundary colliders
  const boundaryHits = querySpatialIndex(index, cellSize, cellSize, -cellSize, -cellSize);
  const boundaryIds = boundaryHits.map((c) => c.id);
  assert.ok(boundaryIds.includes('exact_boundary_left'), 'collider ending on x=192 must match');
  assert.ok(boundaryIds.includes('exact_boundary_right'), 'collider starting on x=192 must match');

  // Negative coordinate query
  const negHits = querySpatialIndex(index, -400, -300, -530, -490);
  assert.ok(negHits.some((c) => c.id === 'neg_coords'), 'negative X/Y collider must be found');

  // Vertically stacked tiers separate cleanly
  const lowTier = querySpatialIndex(index, 920, 980, -70, -40);
  assert.ok(lowTier.some((c) => c.id === 'stack_low'));
  assert.ok(!lowTier.some((c) => c.id === 'stack_high'), 'lower tier query should exclude distant upper tier');

  const highTier = querySpatialIndex(index, 920, 980, -430, -400);
  assert.ok(highTier.some((c) => c.id === 'stack_high'));
  assert.ok(!highTier.some((c) => c.id === 'stack_low'), 'upper tier query should exclude distant lower tier');

  // Empty area index returns [] cleanly
  const emptyIndex = buildSpatialColliderIndex([]);
  assert.deepEqual(querySpatialIndex(emptyIndex, -100, 100, -100, 100), []);

  // Null / invalid spatial index safely falls back to full scan without throwing
  const fallbackHits = querySpatialIndex(null, 0, 100, -100, 0, syntheticColliders);
  assert.equal(fallbackHits.length, syntheticColliders.length);
  const corrupted = { ...index, cellSize: -5 } as unknown as ReturnType<typeof buildSpatialColliderIndex>;
  const corruptedHits = querySpatialIndex(corrupted, 0, 100, -100, 0, syntheticColliders);
  assert.equal(corruptedHits.length, syntheticColliders.length);

  // Scratch output buffer reuse clears previous results cleanly
  const scratch: SolidCollider[] = [];
  querySpatialIndex(index, -410, -350, -520, -500, undefined, scratch);
  assert.ok(scratch.some((c) => c.id === 'neg_coords'));
  querySpatialIndex(index, 920, 980, -70, -40, undefined, scratch);
  assert.ok(!scratch.some((c) => c.id === 'neg_coords'), 'reused scratch buffer must not leak prior query results');
  assert.ok(scratch.some((c) => c.id === 'stack_low'));
});

test('Update 0B — broad-phase spatial queries match full-scan reference results (zero misses, zero duplicates, deterministic order)', () => {
  const realAreaIds: AreaId[] = [
    'greens_living_room',
    'town_centre',
    'neighbourhood_street',
    'school_grounds',
    'sandy_desert',
  ];

  for (const areaId of realAreaIds) {
    const state = createExplorationState(areaId, 1280, 720, 'green');
    const fullActive = getActiveAreaColliders(state);
    const orderMap = new Map<SolidCollider, number>();
    fullActive.forEach((col, i) => orderMap.set(col, i));

    // Also verify findActiveColliderById parity across every active collider
    for (const col of fullActive) {
      const found = findActiveColliderById(state, col.id);
      assert.equal(found?.id, col.id, `findActiveColliderById should locate ${col.id} in ${areaId}`);
    }
    assert.equal(findActiveColliderById(state, '__nonexistent_collider__'), null);

    // Sample player-sized and tall-jump-sized query windows across the entire area width & height
    for (let x = -40; x <= state.area.worldWidth + 40; x += 140) {
      for (const [minY, maxY] of [
        [-110, 12],
        [-280, -80],
        [-480, -220],
        [-520, 40],
      ]) {
        const minX = x - 36;
        const maxX = x + 36;
        const expected = referenceFullScanOverlap(fullActive, minX, maxX, minY, maxY);
        const actual = queryAreaColliders(state, minX, maxX, minY, maxY);

        // Zero duplicates
        assert.equal(
          new Set(actual).size,
          actual.length,
          `Duplicate collider returned in ${areaId} at x=${x}`
        );

        // Every overlapping collider from reference full scan must be returned
        for (const exp of expected) {
          assert.ok(
            actual.includes(exp),
            `Spatial query missed collider "${exp.id}" in ${areaId} for box [${minX},${maxX}]x[${minY},${maxY}]`
          );
        }

        // Strict deterministic ordering matching original fullActive index order
        let prevOrder = -1;
        for (const col of actual) {
          const ord = orderMap.get(col);
          assert.ok(ord !== undefined, `Unexpected collider "${col.id}" in ${areaId}`);
          assert.ok(
            ord > prevOrder,
            `Non-deterministic order in ${areaId}: ${col.id} (idx ${ord}) appeared after idx ${prevOrder}`
          );
          prevOrder = ord;
        }
      }
    }
  }

  // Also test equivalence on a large 240-collider synthetic multi-tier area
  const largeArea = buildSyntheticMultiTierArea(240);
  const largeIndex = getStaticAreaColliderIndex(largeArea);
  const largeOrder = new Map<SolidCollider, number>();
  largeArea.solids.forEach((col, i) => largeOrder.set(col, i));

  for (let x = 0; x <= largeArea.worldWidth; x += 275) {
    for (const [minY, maxY] of [
      [-110, 10],
      [-260, -140],
      [-440, -320],
      [-640, -520],
      [-940, -890],
    ]) {
      const minX = x - 44;
      const maxX = x + 44;
      const expected = referenceFullScanOverlap(largeArea.solids, minX, maxX, minY, maxY);
      const actual = querySpatialIndex(largeIndex, minX, maxX, minY, maxY, largeArea.solids);

      assert.equal(new Set(actual).size, actual.length, 'large synthetic query must have zero duplicates');
      for (const exp of expected) {
        assert.ok(actual.includes(exp), `Large area query missed collider "${exp.id}"`);
      }
      let prevOrder = -1;
      for (const col of actual) {
        const ord = largeOrder.get(col)!;
        assert.ok(ord > prevOrder, 'Large synthetic area must preserve deterministic collider order');
        prevOrder = ord;
      }
    }
  }
});

test('Update 0B — static collider cache is lazily reused without mutating AreaDefinition and isolates area transitions', () => {
  // Verify immutability using a deeply frozen AreaDefinition
  const frozenSolids = Object.freeze(
    EXPLORATION_AREAS.greens_living_room.solids.map((s) => Object.freeze({ ...s }))
  ) as unknown as SolidCollider[];
  const frozenArea = Object.freeze({
    ...EXPLORATION_AREAS.greens_living_room,
    solids: frozenSolids,
  }) as AreaDefinition;

  const idxA = getStaticAreaColliderIndex(frozenArea);
  const idxB = getStaticAreaColliderIndex(frozenArea);
  assert.equal(idxA, idxB, 'static spatial index should be lazily cached and reused by WeakMap');
  assert.equal(idxA.colliders.length, frozenSolids.length);

  // Verify reuse across real area visits and state restarts
  const livingIndex1 = getStaticAreaColliderIndex(EXPLORATION_AREAS.greens_living_room);
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  const livingQuery1 = queryAreaColliders(state, 500, 700, -120, 10);
  assert.ok(livingQuery1.some((c) => c.id === 'living_sofa_seat'));

  // Transition to town_centre and verify zero collider leakage from greens_living_room
  const townTrigger = triggerFastTravel(state, 'town_centre');
  assert.equal(townTrigger, true);
  for (let i = 0; i < 40; i += 1) {
    stepExploration(state, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(state.areaId, 'town_centre');
  const townAllIds = new Set(getActiveAreaColliders(state).map((c) => c.id));
  assert.ok(!townAllIds.has('living_sofa_seat'), 'previous area static colliders must never leak');
  assert.ok(!townAllIds.has('pantry_fold_bridge'), 'previous area dynamic colliders must never leak');

  // Revisit greens_living_room and verify cached static index identity is preserved
  const livingIndex2 = getStaticAreaColliderIndex(EXPLORATION_AREAS.greens_living_room);
  assert.equal(livingIndex1, livingIndex2, 'cached static spatial index must survive area switches and revisits');
});

test('Update 0B — dynamic collider cache updates immediately on relay/destructible changes, guards direct mutations, and avoids steady-state reallocation', () => {
  // 1. Steady-state zero-reallocation check in a set-piece area with active dynamic colliders
  const town = createExplorationState('town_centre', 1280, 720, 'green');
  const activeRef1 = getActiveAreaColliders(town);
  const dynRef1 = getCachedDynamicColliders(town);
  assert.ok(dynRef1.length > 0, 'town_centre should start with active dynamic set-piece colliders');
  stepExploration(town, EMPTY_EXPLORATION_INPUT, 1280, 720);
  const activeRef2 = getActiveAreaColliders(town);
  const dynRef2 = getCachedDynamicColliders(town);
  assert.equal(
    activeRef1,
    activeRef2,
    'getActiveAreaColliders must return the cached combined array reference in steady state (zero per-frame clones)'
  );
  assert.equal(
    dynRef1,
    dynRef2,
    'getCachedDynamicColliders must return the cached dynamic array reference in steady state'
  );

  // 2. Destructible prop blocks queries and player movement until broken, then disappears immediately
  const cratesDef = town.area.setPieces!.find((sp) => sp.id === 'plaza_delivery_crates')!;
  const cratesCol = cratesDef.blockingCollider!;
  const beforeBreak = queryAreaColliders(
    town,
    cratesCol.x - 10,
    cratesCol.x + cratesCol.width + 10,
    cratesCol.y - 10,
    cratesCol.y + cratesCol.height + 10
  );
  assert.ok(beforeBreak.some((c) => c.id === cratesCol.id), 'unbroken prop collider must appear in spatial queries');
  assert.equal(findActiveColliderById(town, cratesCol.id)?.id, cratesCol.id);

  // Move right up to crates and break via [E]
  town.player.x = cratesDef.x - 42;
  town.player.y = 0;
  town.player.grounded = true;
  stepExploration(town, EMPTY_EXPLORATION_INPUT, 1280, 720);
  for (let hit = 0; hit < 4; hit += 1) {
    triggerActiveInteraction(town);
    if (getSetPieceRuntime(town, 'plaza_delivery_crates')?.broken) break;
  }
  assert.equal(getSetPieceRuntime(town, 'plaza_delivery_crates')?.broken, true);

  const afterBreak = queryAreaColliders(
    town,
    cratesCol.x - 10,
    cratesCol.x + cratesCol.width + 10,
    cratesCol.y - 10,
    cratesCol.y + cratesCol.height + 10
  );
  assert.ok(!afterBreak.some((c) => c.id === cratesCol.id), 'broken prop collider must be immediately removed');
  assert.equal(findActiveColliderById(town, cratesCol.id), null);

  // Walk straight through where the prop used to stand
  const xBeforeWalk = town.player.x;
  for (let f = 0; f < 35; f += 1) {
    stepExploration(town, { ...EMPTY_EXPLORATION_INPUT, right: true }, 1280, 720);
  }
  assert.ok(
    town.player.x > cratesCol.x + cratesCol.width,
    `player should walk freely through broken prop (started ${xBeforeWalk}, ended ${town.player.x})`
  );

  // 3. Toggle relay adds & removes linkedCollider immediately (both via interaction and direct mutation fallback)
  const living = createExplorationState('greens_living_room', 1280, 720, 'green');
  const relayDef = living.area.setPieces!.find((sp) => sp.id === 'living_breaker_relay')!;
  const bridgeCol = relayDef.linkedCollider!;

  assert.ok(
    !queryAreaColliders(living, bridgeCol.x, bridgeCol.x + bridgeCol.width, bridgeCol.y - 10, bridgeCol.y + 20).some(
      (c) => c.id === bridgeCol.id
    ),
    'inactive relay bridge must not appear in spatial queries'
  );

  living.player.x = relayDef.x;
  living.player.y = relayDef.y;
  living.player.grounded = true;
  stepExploration(living, EMPTY_EXPLORATION_INPUT, 1280, 720);
  assert.equal(triggerActiveInteraction(living), true);
  assert.ok(
    queryAreaColliders(living, bridgeCol.x, bridgeCol.x + bridgeCol.width, bridgeCol.y - 10, bridgeCol.y + 20).some(
      (c) => c.id === bridgeCol.id
    ),
    'active relay bridge must appear immediately in spatial queries'
  );

  // Direct mutation guard: mutating rt.relayStatus directly without calling invalidateDynamicColliderCache still stays consistent
  const relayRt = getSetPieceRuntime(living, 'living_breaker_relay')!;
  relayRt.relayStatus = 'idle';
  assert.ok(
    !queryAreaColliders(living, bridgeCol.x, bridgeCol.x + bridgeCol.width, bridgeCol.y - 10, bridgeCol.y + 20).some(
      (c) => c.id === bridgeCol.id
    ),
    'dynamic collider cache must detect direct runtime mutations without returning stale colliders'
  );
  // Explicit invalidation also works cleanly
  relayRt.relayStatus = 'active';
  invalidateDynamicColliderCache(living);
  assert.equal(findActiveColliderById(living, bridgeCol.id)?.id, bridgeCol.id);
});

test('Update 0B — preserves gameplay physics (solid push-out, platform landing/drop-through, stairs, slopes, NPC pacing, and chase vaulting)', () => {
  // 1. Solid push-out & platform landing/drop-through in greens_living_room
  const living = createExplorationState('greens_living_room', 1280, 720, 'green');
  const chess = living.area.solids.find((s) => s.id === 'chess_table')!;
  living.player.x = chess.x - 50;
  living.player.y = 0;
  living.player.grounded = true;
  for (let f = 0; f < 30; f += 1) {
    stepExploration(living, { ...EMPTY_EXPLORATION_INPUT, right: true }, 1280, 720);
  }
  assert.ok(
    living.player.x <= chess.x - living.player.width * 0.5 + 0.5,
    'spatial horizontal query must still block player cleanly at solid obstacle'
  );

  // Jump onto sofa and drop through
  const sofa = living.area.solids.find((s) => s.id === 'living_sofa_seat')!;
  living.player.x = sofa.x + sofa.width * 0.5;
  living.player.y = sofa.y - 24;
  living.player.vy = 2;
  living.player.grounded = false;
  for (let f = 0; f < 25; f += 1) {
    stepExploration(living, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(living.player.standingOnId, 'living_sofa_seat');
  stepExploration(
    living,
    { ...EMPTY_EXPLORATION_INPUT, down: true, jump: true, jumpPressed: true },
    1280,
    720
  );
  for (let f = 0; f < 25; f += 1) {
    stepExploration(living, EMPTY_EXPLORATION_INPUT, 1280, 720);
  }
  assert.equal(living.player.standingOnId, 'floor', 'drop-through must still land cleanly on floor');

  // 2. Stair ascent assist
  const step1 = living.area.solids.find((s) => s.id === 'stair_step_1')!;
  living.player.x = step1.x + 12;
  living.player.y = step1.y;
  living.player.vy = 0;
  living.player.grounded = true;
  living.player.standingOnId = 'stair_step_1';
  for (let f = 0; f < 55; f += 1) {
    stepExploration(living, { ...EMPTY_EXPLORATION_INPUT, right: true }, 1280, 720);
  }
  assert.ok(
    living.player.y < step1.y - 30,
    `stair ascent assist should climb upward smoothly (step1.y=${step1.y}, player.y=${living.player.y})`
  );

  // 3. Update 0A sloped terrain + spatial collider coexistence
  const slopeState = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  slopeState.area = {
    ...slopeState.area,
    groundProfile: [
      { x1: 0, y1: 0, x2: 900, y2: 0 },
      { x1: 900, y1: 0, x2: 1500, y2: -96 },
      { x1: 1500, y1: -96, x2: 4200, y2: -96 },
    ],
  };
  slopeState.player.x = 880;
  slopeState.player.y = 0;
  slopeState.player.grounded = true;
  slopeState.player.standingOnId = 'floor';
  for (let f = 0; f < 90; f += 1) {
    stepExploration(slopeState, { ...EMPTY_EXPLORATION_INPUT, right: true }, 1280, 720);
  }
  const expectedSlopeY = getFloorYAt(slopeState.area, slopeState.player.x);
  assert.ok(
    Math.abs(slopeState.player.y - expectedSlopeY) <= 2,
    `player should track terrain slope smoothly under spatial queries (y=${slopeState.player.y}, expected=${expectedSlopeY})`
  );
  assert.equal(slopeState.player.grounded, true);

  // 4. Deterministic chase actor movement & obstacle vaulting under spatial queries
  const chaseState = createExplorationState('town_centre', 1280, 720, 'green');
  resetExplorationStoryProgress(chaseState);
  chaseState.story.completedMissionIds = ['m1_rent_day_static_shock'];
  const started = startStoryStepChase(chaseState, 'm2_dont_touch_glowing_thing', 'm2_step_town_centre');
  assert.equal(started, true, 'm2_step_town_centre chase should start cleanly');
  assert.ok(chaseState.story.activeChase, 'm2 town centre chase should be active');
  const startActorX = chaseState.story.activeChase!.actor.x;
  for (let f = 0; f < 90; f += 1) {
    stepExploration(
      chaseState,
      { ...EMPTY_EXPLORATION_INPUT, right: true, sprint: true },
      1280,
      720
    );
  }
  assert.ok(
    chaseState.story.activeChase &&
      Math.abs(chaseState.story.activeChase.actor.x - startActorX) > 180,
    'chase actor should run and vault smoothly using spatial collider queries'
  );
});

test('Update 0B — deterministic broad-phase candidate count benchmark (existing areas and large synthetic 240-collider area)', () => {
  const sampleQueryReduction = (
    fullCount: number,
    queryFn: (minX: number, maxX: number, minY: number, maxY: number) => readonly SolidCollider[],
    worldWidth: number,
    yLevels: number[]
  ) => {
    let totalCandidates = 0;
    let totalQueries = 0;
    for (let x = 80; x <= worldWidth - 80; x += 180) {
      for (const baseY of yLevels) {
        const hits = queryFn(x - 24, x + 24, baseY - 104, baseY + 4);
        totalCandidates += hits.length;
        totalQueries += 1;
      }
    }
    const avgCandidates = totalCandidates / totalQueries;
    const reductionPct = ((fullCount - avgCandidates) / fullCount) * 100;
    return { fullCount, avgCandidates, reductionPct, totalQueries };
  };

  // Existing representative areas
  const living = createExplorationState('greens_living_room', 1280, 720, 'green');
  const livingStats = sampleQueryReduction(
    getActiveAreaColliders(living).length,
    (minX, maxX, minY, maxY) => queryAreaColliders(living, minX, maxX, minY, maxY),
    living.area.worldWidth,
    [0, -140, -280]
  );
  assert.ok(
    livingStats.reductionPct >= 70,
    `greens_living_room should reduce average collider candidates by >=70% (got ${livingStats.reductionPct.toFixed(1)}%, avg ${livingStats.avgCandidates.toFixed(2)}/${livingStats.fullCount})`
  );

  const town = createExplorationState('town_centre', 1280, 720, 'green');
  const townStats = sampleQueryReduction(
    getActiveAreaColliders(town).length,
    (minX, maxX, minY, maxY) => queryAreaColliders(town, minX, maxX, minY, maxY),
    town.area.worldWidth,
    [0, -160, -300]
  );
  assert.ok(
    townStats.reductionPct >= 75,
    `town_centre should reduce average collider candidates by >=75% (got ${townStats.reductionPct.toFixed(1)}%, avg ${townStats.avgCandidates.toFixed(2)}/${townStats.fullCount})`
  );

  const street = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  const streetStats = sampleQueryReduction(
    getActiveAreaColliders(street).length,
    (minX, maxX, minY, maxY) => queryAreaColliders(street, minX, maxX, minY, maxY),
    street.area.worldWidth,
    [0, -160, -300]
  );
  assert.ok(
    streetStats.reductionPct >= 75,
    `neighbourhood_street should reduce average collider candidates by >=75% (got ${streetStats.reductionPct.toFixed(1)}%, avg ${streetStats.avgCandidates.toFixed(2)}/${streetStats.fullCount})`
  );

  // Large synthetic 240-collider multi-tier area (World Expansion 1.0 scalability proof)
  const largeArea = buildSyntheticMultiTierArea(240);
  const largeIndex = getStaticAreaColliderIndex(largeArea);
  const largeStats = sampleQueryReduction(
    largeArea.solids.length,
    (minX, maxX, minY, maxY) => querySpatialIndex(largeIndex, minX, maxX, minY, maxY, largeArea.solids),
    largeArea.worldWidth,
    [0, -180, -360, -560]
  );
  assert.ok(
    largeStats.reductionPct >= 95,
    `large 240-collider synthetic area should reduce average collider candidates by >=95% (got ${largeStats.reductionPct.toFixed(1)}%, avg ${largeStats.avgCandidates.toFixed(2)}/${largeStats.fullCount})`
  );
});

// ============================================================================
// UPDATE 0C: WORLD NAVIGATION & MAP FOUNDATIONS
// ============================================================================

test('Update 0C — World Map metadata integrity covers all 40 registered areas with zero orphans, duplicates, or pin collisions', () => {
  const registeredIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  assert.equal(registeredIds.length, 40, 'Expected 40 registered areas in Update 2D.1');

  const issues = validateWorldMapIntegrity(EXPLORATION_AREAS);
  assert.deepEqual(
    issues,
    [],
    `World map metadata integrity should report zero issues (found: ${issues.map((i) => `${i.code}: ${i.message}`).join('; ')})`
  );

  // Every registered area must resolve to a valid location and district
  const covered = new Set<AreaId>();
  for (const loc of WORLD_MAP_LOCATIONS) {
    assert.ok(loc.areaIds.length >= 1, `Location ${loc.id} must own at least one area`);
    assert.equal(
      loc.subAreas.length,
      loc.areaIds.length,
      `Location ${loc.id} subAreas metadata must match areaIds length`
    );
    for (const id of loc.areaIds) {
      covered.add(id);
    }
  }
  assert.equal(covered.size, registeredIds.length);
  for (const id of registeredIds) {
    assert.ok(covered.has(id), `Registered area ${id} missing from World Map metadata`);
  }
});

test('Update 0C — Area-to-location mapping and interior grouping resolve Green House, COLOURS High, Town venues, and Lab cleanly', () => {
  // Green's House groups all 15 canon interior/exterior spaces cleanly under loc_greens_house
  const houseRooms: AreaId[] = [
    'greens_living_room',
    'greens_front_yard',
    'greens_back_garden',
    'greens_garage',
    'greens_basement',
    'greens_house_upstairs',
    'greens_house_third_floor',
    'bedroom_green',
    'bedroom_black',
    'bedroom_purple',
    'bedroom_pink',
    'bedroom_shared_west',
    'bedroom_shared_east',
  ];
  for (const room of houseRooms) {
    assert.equal(getMapLocationIdForArea(room), 'loc_greens_house');
  }
  assert.equal(getMapLocationForArea('greens_living_room').areaIds.length, 15);

  // COLOURS High groups all 5 campus spaces cleanly under loc_colours_high
  const schoolSpaces: AreaId[] = [
    'school_grounds',
    'school_hallway',
    'classroom_year10',
    'classroom_year13',
    'classroom_detention',
  ];
  for (const space of schoolSpaces) {
    assert.equal(getMapLocationIdForArea(space), 'loc_colours_high');
  }
  assert.equal(getMapLocationForArea('school_grounds').areaIds.length, 5);

  // Distinct town venues and desert landmarks retain individual pins with accurate parent links
  assert.equal(getMapLocationIdForArea('neighbourhood_street'), 'loc_oak_lane');
  assert.equal(getMapLocationIdForArea('town_centre'), 'loc_town_centre');
  assert.equal(getMapLocationIdForArea('rainbow_mart'), 'loc_rainbow_mart');
  assert.equal(getMapLocationForArea('rainbow_mart').parentLocationId, 'loc_town_centre');
  assert.equal(getMapLocationIdForArea('the_arcade'), 'loc_the_arcade');
  assert.equal(getMapLocationIdForArea('town_hall'), 'loc_town_hall');
  assert.equal(getMapLocationIdForArea('sandy_desert'), 'loc_sandy_desert');
  assert.equal(getMapLocationIdForArea('turquoises_lab'), 'loc_turquoises_lab');
  assert.equal(getMapLocationForArea('turquoises_lab').parentLocationId, 'loc_sandy_desert');
});

test('Update 0C — District grouping organizes all 5 districts west-to-east with non-empty locations', () => {
  assert.equal(WORLD_MAP_DISTRICTS.length, 5);

  const byDistrict = new Map<string, number>();
  for (const loc of WORLD_MAP_LOCATIONS) {
    byDistrict.set(loc.districtId, (byDistrict.get(loc.districtId) ?? 0) + 1);
  }
  for (const dist of WORLD_MAP_DISTRICTS) {
    assert.ok(
      (byDistrict.get(dist.id) ?? 0) >= 1,
      `District ${dist.id} should contain at least one map location`
    );
  }

  assert.equal(getDistrictForArea('greens_living_room').id, 'home_oak_lane');
  assert.equal(getDistrictForArea('neighbourhood_street').id, 'home_oak_lane');
  assert.equal(getDistrictForArea('classroom_detention').id, 'school_campus');
  assert.equal(getDistrictForArea('town_centre').id, 'town_centre');
  assert.equal(getDistrictForArea('rainbow_mart').id, 'town_centre');
  assert.equal(getDistrictForArea('sandy_desert').id, 'sandy_outskirts');
  assert.equal(getDistrictForArea('turquoises_lab').id, 'sandy_outskirts');

  // Authentic west-to-east backbone progression: Green's House -> Oak Lane -> Town Centre -> Sandy Desert -> Lab
  const houseX = getMapLocationForArea('greens_front_yard').x;
  const oakX = getMapLocationForArea('neighbourhood_street').x;
  const townX = getMapLocationForArea('town_centre').x;
  const desertX = getMapLocationForArea('sandy_desert').x;
  const labX = getMapLocationForArea('turquoises_lab').x;
  assert.ok(houseX < oakX && oakX < townX && townX < desertX && desertX < labX);
});

test('Update 0C — Current-location tracking updates accurately across live area transitions', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    let snap = buildWorldMapSnapshot(
      state.area.id,
      state.discoveredAreaIds,
      BUS_ROUTE_DESTINATIONS,
      FAST_TRAVEL_DESTINATIONS
    );
    assert.equal(snap.currentAreaId, 'greens_living_room');
    assert.equal(snap.currentLocationId, 'loc_greens_house');
    assert.equal(snap.currentDistrictId, 'home_oak_lane');

    // Step through front door into front yard -> still loc_greens_house
    const frontDoor = state.area.interactables.find((o) => o.targetAreaId === 'greens_front_yard');
    assert.ok(frontDoor);
    state.player.x = frontDoor.x;
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'greens_front_yard');
    snap = buildWorldMapSnapshot(
      state.area.id,
      state.discoveredAreaIds,
      BUS_ROUTE_DESTINATIONS,
      FAST_TRAVEL_DESTINATIONS
    );
    assert.equal(snap.currentLocationId, 'loc_greens_house');

    // Travel to Town Centre via fast-travel and verify current pin switches cleanly
    assert.equal(triggerFastTravel(state, 'town_centre'), true);
    for (let i = 0; i < 60; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'town_centre');
    snap = buildWorldMapSnapshot(
      state.area.id,
      state.discoveredAreaIds,
      BUS_ROUTE_DESTINATIONS,
      FAST_TRAVEL_DESTINATIONS
    );
    assert.equal(snap.currentLocationId, 'loc_town_centre');
    assert.equal(snap.currentDistrictId, 'town_centre');
    assert.equal(
      snap.locations.filter((l) => l.isCurrent).map((l) => l.def.id).join(','),
      'loc_town_centre'
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 0C — Discovery tracking persists deduplicated AreaIds, isolates unrelated interiors/districts, and respects Sandbox isolation', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // 1. Starting in greens_living_room discovers ONLY greens_living_room (never sibling rooms or Oak Lane)
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.deepEqual(state.discoveredAreaIds, ['greens_living_room']);

    const snapInitial = buildWorldMapSnapshot(
      state.area.id,
      state.discoveredAreaIds,
      BUS_ROUTE_DESTINATIONS,
      FAST_TRAVEL_DESTINATIONS
    );
    const houseLoc = snapInitial.locations.find((l) => l.def.id === 'loc_greens_house')!;
    const oakLoc = snapInitial.locations.find((l) => l.def.id === 'loc_oak_lane')!;
    const schoolLoc = snapInitial.locations.find((l) => l.def.id === 'loc_colours_high')!;
    assert.equal(houseLoc.discovered, true);
    assert.equal(houseLoc.discoveredAreaCount, 1);
    assert.equal(houseLoc.totalAreaCount, 15);
    assert.equal(oakLoc.discovered, false);
    assert.equal(schoolLoc.discovered, false);

    // 2. Discovering an interior room in COLOURS High does NOT auto-discover school_grounds or hallway
    const schoolOnly = buildWorldMapSnapshot(
      'classroom_year10',
      ['classroom_year10'],
      BUS_ROUTE_DESTINATIONS,
      FAST_TRAVEL_DESTINATIONS
    );
    const highSnap = schoolOnly.locations.find((l) => l.def.id === 'loc_colours_high')!;
    assert.deepEqual(highSnap.discoveredAreaIds, ['classroom_year10']);
    assert.equal(highSnap.discoveredAreaCount, 1);
    assert.equal(
      schoolOnly.locations.find((l) => l.def.id === 'loc_oak_lane')!.discovered,
      false
    );

    // 3. Transitioning persists deduplicated discovery to StorySaveData v1
    const frontDoor = state.area.interactables.find((o) => o.targetAreaId === 'greens_front_yard');
    assert.ok(frontDoor);
    state.player.x = frontDoor.x;
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'greens_front_yard');
    assert.deepEqual(state.discoveredAreaIds, ['greens_living_room', 'greens_front_yard']);

    const savedAfterWalk = loadStoryProgress();
    assert.deepEqual(savedAfterWalk.discoveredAreaIds, [
      'greens_living_room',
      'greens_front_yard',
    ]);

    // Recording an already-discovered area is a no-op with zero duplicates
    assert.equal(recordDiscoveredArea(state, 'greens_living_room'), false);
    assert.equal(state.discoveredAreaIds.length, 2);

    // Pure merge helper deduplicates cleanly
    assert.equal(mergeDiscoveredAreaId(['greens_living_room'], 'greens_living_room').added, false);
    assert.deepEqual(
      mergeDiscoveredAreaId(['greens_living_room'], 'town_centre').list,
      ['greens_living_room', 'town_centre']
    );

    // 4. Debug/Sandbox Mode does NOT overwrite saved discoveries in SPECTRUM_LEAK_SAVE_KEY
    const rawBeforeSandbox = store.get(SPECTRUM_LEAK_SAVE_KEY);
    assert.ok(rawBeforeSandbox);
    setStorySandboxUnlockAll(state, true);
    assert.equal(triggerFastTravel(state, 'sandy_desert'), true);
    for (let i = 0; i < 60; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'sandy_desert');
    assert.ok(state.discoveredAreaIds.includes('sandy_desert'));
    assert.equal(
      store.get(SPECTRUM_LEAK_SAVE_KEY),
      rawBeforeSandbox,
      'Sandbox Mode area transitions must not mutate persisted SPECTRUM_LEAK_SAVE_KEY'
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 0C — StorySaveData v1 backward compatibility loads legacy saves missing discoveredAreaIds and sanitizes corrupted entries', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // Legacy v1 save completely missing `discoveredAreaIds`
    const legacyPayload = {
      version: 1,
      activeMissionId: 'm3_uncalibrated_test',
      activeStepIndex: 0,
      startedMissionIds: [
        'm1_rent_day_static_shock',
        'm2_dont_touch_glowing_thing',
        'm3_uncalibrated_test',
      ],
      completedMissionIds: ['m1_rent_day_static_shock', 'm2_dont_touch_glowing_thing'],
      completedSideMissionIds: [],
      act1Completed: false,
      act2Completed: false,
      act3Completed: false,
      storyDifficulty: 'standard',
    };
    store.set(SPECTRUM_LEAK_SAVE_KEY, JSON.stringify(legacyPayload));

    const loadedLegacy = loadStoryProgress();
    assert.equal(loadedLegacy.version, 2);
    assert.deepEqual(loadedLegacy.completedMissionIds, [
      'm1_rent_day_static_shock',
      'm2_dont_touch_glowing_thing',
    ]);
    assert.equal(loadedLegacy.activeMissionId, 'm3_uncalibrated_test');
    assert.equal(loadedLegacy.activeStepIndex, 0);
    assert.equal(loadedLegacy.storyDifficulty, 'standard');
    assert.deepEqual(loadedLegacy.discoveredAreaIds, []);

    // Corrupted / duplicate / unknown discoveredAreaIds entries are cleanly sanitized
    const sanitized = sanitizeStorySaveData({
      ...createDefaultStorySave(),
      discoveredAreaIds: [
        'greens_living_room',
        'not_a_real_area' as AreaId,
        'greens_living_room',
        'town_centre',
        42 as unknown as AreaId,
      ],
    });
    assert.deepEqual(sanitized.discoveredAreaIds, ['greens_living_room', 'town_centre']);
    assert.deepEqual(sanitizeDiscoveredAreaIds(null), []);

    // Hydrating ExplorationState merges persisted discoveries with starting area cleanly
    saveStoryProgress({
      ...loadedLegacy,
      discoveredAreaIds: ['town_centre', 'rainbow_mart'],
    });
    const hydrated = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.deepEqual(hydrated.discoveredAreaIds, [
      'town_centre',
      'rainbow_mart',
      'greens_living_room',
    ]);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 0C — Live graph-backed physical route calculation resolves multi-hop paths and navigates loops cleanly', () => {
  // 1. Multi-district physical walking route from bedroom_green -> turquoises_lab
  const bedroomToLab = calculatePhysicalAreaRoute('bedroom_green', 'turquoises_lab');
  assert.equal(bedroomToLab.reachable, true);
  assert.equal(bedroomToLab.areaPath[0], 'bedroom_green');
  assert.equal(bedroomToLab.areaPath[bedroomToLab.areaPath.length - 1], 'turquoises_lab');
  assert.equal(bedroomToLab.steps.length, bedroomToLab.hopCount);
  assert.ok(bedroomToLab.hopCount >= 6, `Expected >=6 hops from bedroom_green to turquoises_lab (got ${bedroomToLab.hopCount})`);

  // Every step in the computed route must be a genuine live transition in EXPLORATION_AREAS
  for (const step of bedroomToLab.steps) {
    const liveEdges = collectPhysicalAreaEdges(step.fromAreaId);
    assert.ok(
      liveEdges.some((e) => e.toAreaId === step.toAreaId && e.sourceId === step.sourceId),
      `Route step ${step.fromAreaId} -> ${step.toAreaId} (${step.sourceId}) must exist in live EXPLORATION_AREAS`
    );
  }

  // 2. Real loop inside Green's House: greens_front_yard <-> greens_living_room <-> greens_back_garden <-> greens_garage <-> greens_front_yard
  const directYardToLiving = calculatePhysicalAreaRoute('greens_front_yard', 'greens_living_room');
  assert.equal(directYardToLiving.reachable, true);
  assert.equal(directYardToLiving.hopCount, 1);

  // Locking all direct front-yard -> living-room entrances forces BFS to detour cleanly around the garage -> back garden loop!
  const directYardDoorIds = collectPhysicalAreaEdges('greens_front_yard')
    .filter((e) => e.toAreaId === 'greens_living_room')
    .map((e) => e.sourceId);
  assert.ok(directYardDoorIds.length >= 1);
  const detourYardToLiving = calculatePhysicalAreaRoute('greens_front_yard', 'greens_living_room', {
    lockedExitIds: new Set(directYardDoorIds),
  });
  assert.equal(detourYardToLiving.reachable, true, 'Loop should provide alternate walking route when front door is locked');
  assert.deepEqual(detourYardToLiving.areaPath, [
    'greens_front_yard',
    'greens_garage',
    'greens_back_garden',
    'greens_living_room',
  ]);
  assert.equal(detourYardToLiving.hopCount, 3);

  // 3. Location-level routing prefers shortest entry and returns same_area when already inside target location
  const houseToTown = calculatePhysicalLocationRoute('greens_living_room', 'loc_town_centre');
  assert.equal(houseToTown.route.reachable, true);
  assert.equal(houseToTown.targetAreaId, 'town_centre');
  assert.deepEqual(houseToTown.route.areaPath, [
    'greens_living_room',
    'greens_front_yard',
    'neighbourhood_street',
    'town_centre',
  ]);

  const insideHouse = calculatePhysicalLocationRoute('bedroom_black', 'loc_greens_house');
  assert.equal(insideHouse.route.reachable, true);
  assert.equal(insideHouse.route.hopCount, 0);
  assert.equal(insideHouse.route.blockedReason, 'same_area');
});

test('Update 0C — Locked exits, locked areas, and placeholder exits are excluded from routing and reported honestly', () => {
  // 1. Live placeholder exits must NEVER appear in collectPhysicalAreaEdges
  const hallwayEdges = collectPhysicalAreaEdges('school_hallway');
  assert.equal(
    hallwayEdges.some((e) => e.sourceId === 'east_stairwell_locked'),
    false,
    'east_stairwell_locked placeholder must never be treated as a walkable route edge'
  );
  const desertEdges = collectPhysicalAreaEdges('sandy_desert');
  assert.equal(
    desertEdges.some((e) => e.sourceId === 'desert_frontier_sign'),
    false,
    'desert_frontier_sign placeholder must never be treated as a walkable route edge'
  );

  // Live placeholders ARE surfaced in collectBlockedPassagesForArea
  const hallwayBlocked = collectBlockedPassagesForArea('school_hallway');
  assert.ok(hallwayBlocked.some((b) => b.sourceId === 'east_stairwell_locked'));
  const desertBlocked = collectBlockedPassagesForArea('sandy_desert');
  assert.ok(desertBlocked.some((b) => b.sourceId === 'desert_frontier_sign'));

  // 2. AreaExit with targetAreaId: null is strictly excluded from edges and reported as blocked placeholder
  const syntheticNullExitArea: AreaDefinition = {
    ...EXPLORATION_AREAS.sandy_desert,
    exits: [
      ...EXPLORATION_AREAS.sandy_desert.exits,
      {
        id: 'future_east_canyon_placeholder',
        label: 'East Canyon (Future)',
        x: 2450,
        y: 0,
        width: 80,
        height: 180,
        targetAreaId: null,
      },
    ],
  };
  const customAreas = { ...EXPLORATION_AREAS, sandy_desert: syntheticNullExitArea };
  const customDesertEdges = collectPhysicalAreaEdges('sandy_desert', { areas: customAreas });
  assert.equal(
    customDesertEdges.some((e) => e.sourceId === 'future_east_canyon_placeholder'),
    false
  );
  const customDesertBlocked = collectBlockedPassagesForArea('sandy_desert', { areas: customAreas });
  assert.ok(customDesertBlocked.some((b) => b.sourceId === 'future_east_canyon_placeholder'));

  // 3. Locking a bridge area (town_centre) cuts off walking access from Oak Lane to Sandy Desert
  const blockedDesertRoute = calculatePhysicalAreaRoute('neighbourhood_street', 'sandy_desert', {
    lockedAreaIds: new Set<AreaId>(['town_centre']),
  });
  assert.equal(blockedDesertRoute.reachable, false);
  assert.equal(blockedDesertRoute.blockedReason, 'no_physical_path');
  assert.deepEqual(blockedDesertRoute.steps, []);

  // 4. Locking the destination directly returns locked_destination
  const lockedLabRoute = calculatePhysicalAreaRoute('sandy_desert', 'turquoises_lab', {
    lockedAreaIds: new Set<AreaId>(['turquoises_lab']),
  });
  assert.equal(lockedLabRoute.reachable, false);
  assert.equal(lockedLabRoute.blockedReason, 'locked_destination');
});

test('Update 0C — Transport systems (Route 16 Bus & Green Car) are strictly separated from physical walking routes', () => {
  const physicalConns = derivePhysicalMapConnections();
  const busConns = deriveTransitMapConnections('bus', BUS_ROUTE_DESTINATIONS);
  const carConns = deriveTransitMapConnections('car', FAST_TRAVEL_DESTINATIONS);

  assert.ok(physicalConns.length >= 8);
  assert.ok(physicalConns.every((c) => c.kind === 'physical'));
  // Route 16 Bus spans 3 stops across 2 map pins (Oak Lane West & East -> Town Centre Plaza)
  assert.equal(busConns.length, 1);
  assert.ok(busConns.every((c) => c.kind === 'bus'));
  assert.equal(
    (busConns[0].fromLocationId === 'loc_oak_lane' && busConns[0].toLocationId === 'loc_town_centre') ||
      (busConns[0].fromLocationId === 'loc_town_centre' && busConns[0].toLocationId === 'loc_oak_lane'),
    true
  );
  assert.ok(carConns.length >= 4);
  assert.ok(carConns.every((c) => c.kind === 'car'));

  // Physical connections must NEVER include direct car/bus fast-travel shortcuts (e.g. Green's House <-> Sandy Desert or Oak Lane <-> Sandy Desert)
  const hasPhysicalPair = (a: string, b: string) =>
    physicalConns.some(
      (c) =>
        (c.fromLocationId === a && c.toLocationId === b) ||
        (c.fromLocationId === b && c.toLocationId === a)
    );
  assert.equal(hasPhysicalPair('loc_greens_house', 'loc_sandy_desert'), false);
  assert.equal(hasPhysicalPair('loc_oak_lane', 'loc_sandy_desert'), false);
  assert.equal(hasPhysicalPair('loc_greens_house', 'loc_colours_high'), false);

  // Genuine physical adjacency IS present
  assert.equal(hasPhysicalPair('loc_greens_house', 'loc_oak_lane'), true);
  assert.equal(hasPhysicalPair('loc_oak_lane', 'loc_colours_high'), true);
  assert.equal(hasPhysicalPair('loc_oak_lane', 'loc_town_centre'), true);
  assert.equal(hasPhysicalPair('loc_town_centre', 'loc_sandy_desert'), true);
  assert.equal(hasPhysicalPair('loc_sandy_desert', 'loc_turquoises_lab'), true);

  // Per-location transit stop lookup matches live Route 16 Bus and Green's Car stops accurately
  const houseStops = getTransitStopsForLocation(
    'loc_greens_house',
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.equal(houseStops.busStops.length, 0, 'Route 16 Bus stops on Oak Lane, not inside Green House');
  assert.equal(houseStops.carStops.length, 1, 'Green Car stops at Green House Front Yard');

  const oakStops = getTransitStopsForLocation(
    'loc_oak_lane',
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.equal(oakStops.busStops.length, 2, 'Oak Lane has West and East Route 16 Bus stops');

  const townStops = getTransitStopsForLocation(
    'loc_town_centre',
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.ok(townStops.busStops.length >= 1);
  assert.ok(townStops.carStops.length >= 1);
});

test('Update 0C — World Map open/close/toggle pauses movement, enforces modal exclusivity, and closes cleanly on area transitions', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(state.worldMapOpen, false);

  // Open via openWorldMap -> reflected in HUD snapshot
  assert.equal(openWorldMap(state), true);
  assert.equal(state.worldMapOpen, true);
  assert.equal(buildExplorationHudSnapshot(state).worldMapOpen, true);

  // Movement is completely paused while World Map is open
  const startX = state.player.x;
  const startY = state.player.y;
  for (let i = 0; i < 20; i++) {
    stepExploration(state, makeInput({ right: true, jumpPressed: i === 0 }), 1280, 720);
  }
  assert.equal(state.player.x, startX, 'Player X must remain frozen while World Map is open');
  assert.equal(state.player.y, startY, 'Player Y must remain frozen while World Map is open');
  assert.equal(findNearestInteractable(state), null, 'Nearby interactables suppressed while World Map is open');

  // Mutual exclusivity with Story Journal and Character Switcher
  assert.equal(openStoryJournal(state), true);
  assert.equal(state.story.journalOpen, true);
  assert.equal(state.worldMapOpen, false);

  assert.equal(toggleWorldMap(state), true);
  assert.equal(state.worldMapOpen, true);
  assert.equal(state.story.journalOpen, false);

  assert.equal(openCharacterSwitcher(state), true);
  assert.equal(state.characterSwitcherOpen, true);
  assert.equal(state.worldMapOpen, false);

  assert.equal(openWorldMap(state), true);
  assert.equal(state.worldMapOpen, true);
  assert.equal(state.characterSwitcherOpen, false);

  // Close restores normal movement
  closeWorldMap(state);
  assert.equal(state.worldMapOpen, false);
  for (let i = 0; i < 15; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  assert.ok(state.player.x > startX + 20, 'Player resumes moving normally after closing World Map');

  // Opening World Map is blocked during an active transition
  state.transition = {
    phase: 'fade_out',
    frame: 5,
    durationFrames: 16,
    targetAreaId: 'greens_front_yard',
    targetSpawn: { x: 500, y: 0, facing: 1 },
    pendingReturnPoint: null,
    clearReturnPoint: false,
    bannerText: 'Front Yard',
  };
  assert.equal(openWorldMap(state), false);
  state.transition = null;

  // World Map auto-closes if open when a transition starts
  assert.equal(openWorldMap(state), true);
  assert.equal(triggerFastTravel(state, 'town_centre'), true);
  assert.equal(state.worldMapOpen, false);
});

// ============================================================================
// UPDATE 1B: FOREST DISTRICT — TRAILHEAD & CREEK FOUNDATION
// ============================================================================

test('Update 1B–1D — Complete Forest District scope lock: all 6 Forest regions and School rear woodland gate registered with zero unapproved NPCs or transit stops', () => {
  const registeredIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  assert.equal(registeredIds.length, 40);
  const forestAreaIds = [
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_hollow_grotto',
    'forest_sunlit_glade',
    'forest_pine_ridge',
  ] as const;
  for (const areaId of forestAreaIds) {
    assert.ok(EXPLORATION_AREAS[areaId], `Expected Forest District area "${areaId}" to be registered`);
    const area = EXPLORATION_AREAS[areaId];
    assert.equal(
      area.exits.some((e) => e.targetAreaId === null),
      false,
      `${areaId} must not contain null/placeholder AreaExits`
    );
    // Only Sunlit Birch Glade connects directly to COLOURS High School grounds
    assert.equal(
      area.interactables.some((i) => i.targetAreaId === 'school_grounds'),
      areaId === 'forest_sunlit_glade',
      `${areaId} school_grounds connection expectation mismatch`
    );
    // No unrequested Forest NPCs or fast-travel stops added
    assert.equal(getNpcDefinitionsForArea(areaId, 'green').length, 0);
  }

  // School grounds connects solely to forest_sunlit_glade via the Rear Woodland Gate
  const schoolForestTransitions = EXPLORATION_AREAS.school_grounds.interactables.filter(
    (i) => i.actionKind === 'transition' && i.targetAreaId?.startsWith('forest_')
  );
  assert.equal(schoolForestTransitions.length, 1);
  assert.equal(schoolForestTransitions[0].id, 'school_rear_forest_gate');
  assert.equal(schoolForestTransitions[0].targetAreaId, 'forest_sunlit_glade');

  // Update 2D.5 Phase 3 user request: Green's Car reaches Forest District stops; Route 16 Bus remains unchanged
  assert.ok(
    FAST_TRAVEL_DESTINATIONS.filter((d) => d.areaId.startsWith('forest_')).length >= 3
  );
  assert.equal(
    BUS_ROUTE_DESTINATIONS.some((d) => d.areaId.startsWith('forest_')),
    false
  );
});

test('Update 1B — Bidirectional Forest District transitions work cleanly across Back Garden, Oak Lane, Whispering Trailhead, and Mossy Creek', () => {
  const state = createExplorationState('greens_back_garden', 1280, 720, 'green');

  // 1. greens_back_garden -> forest_edge_trail
  const gardenGate = state.area.interactables.find((i) => i.id === 'garden_forest_gate');
  assert.ok(gardenGate, 'Back Garden Forest Gate interactable must exist');
  state.player.x = gardenGate.x;
  state.player.y = getFloorYAt(state.area, gardenGate.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_edge_trail');
  assert.equal(state.player.x, 220);
  assert.equal(state.player.y, getFloorYAt(state.area, 220));
  assert.equal(state.player.grounded, true);

  // 2. forest_edge_trail -> greens_back_garden (return)
  const returnGarden = state.area.interactables.find((i) => i.id === 'trail_return_greens_garden');
  assert.ok(returnGarden);
  state.player.x = returnGarden.x;
  state.player.y = getFloorYAt(state.area, returnGarden.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'greens_back_garden');
  assert.equal(state.player.x, 1660);
  assert.equal(state.player.grounded, true);

  // 3. Re-enter forest_edge_trail -> exit south to neighbourhood_street (Oak Lane)
  state.player.x = gardenGate.x;
  state.player.y = 0;
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_edge_trail');

  const southExit = state.area.interactables.find((i) => i.id === 'trail_south_oak_lane_exit');
  assert.ok(southExit);
  state.player.x = southExit.x;
  state.player.y = getFloorYAt(state.area, southExit.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'neighbourhood_street');
  assert.equal(state.player.x, 3080);
  assert.equal(state.player.grounded, true);

  // 4. neighbourhood_street (Oak Lane Woodland Archway) -> forest_edge_trail
  const oakArch = state.area.interactables.find((i) => i.id === 'oak_lane_woodland_path');
  assert.ok(oakArch);
  state.player.x = oakArch.x;
  state.player.y = getFloorYAt(state.area, oakArch.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_edge_trail');
  assert.equal(state.player.x, 1480);
  assert.equal(state.player.grounded, true);

  // 5. forest_edge_trail -> forest_creek_crossing
  const eastCreekTrail = state.area.interactables.find((i) => i.id === 'trail_to_creek_path');
  assert.ok(eastCreekTrail);
  state.player.x = eastCreekTrail.x;
  state.player.y = getFloorYAt(state.area, eastCreekTrail.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_creek_crossing');
  assert.equal(state.player.x, 220);
  assert.equal(state.player.y, getFloorYAt(state.area, 220));
  assert.equal(state.player.grounded, true);

  // 6. forest_creek_crossing -> forest_edge_trail (return)
  const returnTrail = state.area.interactables.find((i) => i.id === 'creek_return_edge_trail');
  assert.ok(returnTrail);
  state.player.x = returnTrail.x;
  state.player.y = getFloorYAt(state.area, returnTrail.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_edge_trail');
  assert.equal(state.player.x, 3200);
  assert.equal(state.player.y, getFloorYAt(state.area, 3200));
  assert.equal(state.player.grounded, true);
});

test('Update 1B — Terrain profile contiguity, gentle slope cap (|dy/dx| <= 0.45), smooth player grounding across slopes, and vertical camera bounds', () => {
  for (const areaId of ['forest_edge_trail', 'forest_creek_crossing'] as const) {
    const area = EXPLORATION_AREAS[areaId];
    const profile = area.groundProfile ?? [];
    assert.ok(profile.length >= 5, `${areaId} must define a multi-segment groundProfile`);
    assert.equal(profile[0].x1, 0, `${areaId} groundProfile must start at x=0`);
    assert.equal(
      profile[profile.length - 1].x2,
      area.worldWidth,
      `${areaId} groundProfile must span full worldWidth`
    );

    for (let i = 0; i < profile.length; i += 1) {
      const seg = profile[i];
      assert.ok(seg.x2 > seg.x1, `${areaId} segment ${i} must have positive width`);
      const slope = Math.abs((seg.y2 - seg.y1) / (seg.x2 - seg.x1));
      assert.ok(
        slope <= 0.45,
        `${areaId} segment ${i} slope ${slope.toFixed(3)} exceeds 0.45 cap`
      );
      if (i > 0) {
        const prev = profile[i - 1];
        assert.equal(seg.x1, prev.x2, `${areaId} segment ${i} must be contiguous in X`);
        assert.equal(seg.y1, prev.y2, `${areaId} segment ${i} must be contiguous in Y`);
      }
    }

    assert.ok(area.cameraBounds, `${areaId} must configure cameraBounds`);
    assert.ok(area.cameraBounds.minY < 0 && area.cameraBounds.maxY >= 0);
    assert.ok(typeof area.verticalFollowBias === 'number' && area.verticalFollowBias < 0);
  }

  // Walk smoothly across Whispering Trailhead's undulating knoll and pine rise without losing grounding
  const trailState = createExplorationState('forest_edge_trail', 1280, 720, 'green');
  trailState.player.x = 420;
  trailState.player.y = getFloorYAt(trailState.area, 420);
  for (let i = 0; i < 160; i++) {
    stepExploration(trailState, makeInput({ right: true }), 1280, 720);
    const expectedFloor = getFloorYAt(trailState.area, trailState.player.x);
    assert.ok(
      Math.abs(trailState.player.y - expectedFloor) <= 6,
      `Player should remain smoothly grounded across Whispering Trailhead slope at x=${trailState.player.x.toFixed(1)}`
    );
  }
  assert.ok(trailState.player.x > 1000);

  // Walk down western creek bank onto the y=+92 creek bed and climb up the eastern bank cleanly
  const creekState = createExplorationState('forest_creek_crossing', 1280, 720, 'blue');
  creekState.player.x = 600;
  creekState.player.y = getFloorYAt(creekState.area, 600);
  for (let i = 0; i < 90; i++) {
    stepExploration(creekState, makeInput({ right: true }), 1280, 720);
  }
  assert.ok(creekState.player.x > 880, 'Player should descend west bank onto creek bed');
  assert.ok(Math.abs(creekState.player.y - 92) <= 2, 'Player should be grounded on y=+92 creek bed');

  // Camera tracks downward into creek bed and clamps cleanly to cameraBounds
  const camTargetLow = resolveExplorationCameraTargetY(creekState.area, 92);
  assert.ok(camTargetLow <= creekState.area.cameraBounds!.maxY && camTargetLow >= creekState.area.cameraBounds!.minY);
  const camTargetHigh = resolveExplorationCameraTargetY(creekState.area, -304);
  assert.ok(camTargetHigh >= creekState.area.cameraBounds!.minY);

  // Walk up eastern creek bank from y=+92 back to y=0
  creekState.player.x = 2620;
  creekState.player.y = 92;
  creekState.player.grounded = true;
  for (let i = 0; i < 100; i++) {
    stepExploration(creekState, makeInput({ right: true }), 1280, 720);
  }
  assert.ok(creekState.player.x > 2900, 'Player should climb eastern bank smoothly');
  assert.ok(Math.abs(creekState.player.y) <= 2, 'Player should arrive grounded on eastern shelf y=0');
});

test('Update 1B — Timber Winch deploys bridge plank, persists across area visits in-session without altering StorySaveData, and updates spatial collider cache', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const state = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
    const saveBeforeWinch = store.get(SPECTRUM_LEAK_SAVE_KEY);

    // 1. Initially idle: drawbridge plank collider is absent from active colliders and spatial query
    assert.equal(getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus, 'idle');
    assert.equal(findActiveColliderById(state, 'creek_winch_drawbridge_plank'), null);
    assert.equal(
      queryAreaColliders(state, 1580, 1780, -130, -80).some(
        (c) => c.id === 'creek_winch_drawbridge_plank'
      ),
      false
    );

    // 2. Stand beside Timber Winch on West Timber Footbridge and activate [E]
    state.player.x = 1520;
    state.player.y = -112;
    state.player.grounded = true;
    stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.nearbySetPieceId, 'creek_timber_winch');
    assert.equal(triggerActiveInteraction(state), true);

    assert.equal(getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus, 'active');
    const plank = findActiveColliderById(state, 'creek_winch_drawbridge_plank');
    assert.ok(plank, 'Counterweighted bridge plank collider should exist after cranking winch');
    assert.equal(plank.x, 1594);
    assert.equal(plank.y, -112);
    assert.equal(plank.width, 172);
    assert.equal(
      queryAreaColliders(state, 1580, 1780, -130, -80).some(
        (c) => c.id === 'creek_winch_drawbridge_plank'
      ),
      true,
      'Spatial collider query must immediately expose lowered bridge plank'
    );

    // 3. Walk straight across the formerly open 1600..1760 central gap on foot without jumping
    state.player.x = 1560;
    state.player.y = -112;
    state.player.grounded = true;
    for (let i = 0; i < 60; i++) {
      stepExploration(state, makeInput({ right: true }), 1280, 720);
    }
    assert.ok(state.player.x > 1780, `Player should walk cleanly across lowered plank (x=${state.player.x})`);
    assert.equal(state.player.y, -112, 'Player should remain level at bridge height y=-112');
    assert.equal(state.player.grounded, true);

    // 4. Leave forest_creek_crossing -> forest_edge_trail and return: plank stays lowered in-session!
    const westExit = state.area.interactables.find((i) => i.id === 'creek_return_edge_trail')!;
    state.player.x = westExit.x;
    state.player.y = 0;
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_edge_trail');

    const eastEntry = state.area.interactables.find((i) => i.id === 'trail_to_creek_path')!;
    state.player.x = eastEntry.x;
    state.player.y = getFloorYAt(state.area, eastEntry.x);
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_creek_crossing');
    assert.equal(
      getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus,
      'active',
      'Timber Winch must preserve active state across area transitions in the current session'
    );
    assert.ok(findActiveColliderById(state, 'creek_winch_drawbridge_plank'));

    // StorySaveData schema must remain completely untouched by winch state
    const parsedSave = loadStoryProgress();
    assert.equal(parsedSave.version, 2);
    assert.equal('persistedRelayStates' in (parsedSave as unknown as Record<string, unknown>), false);
    if (saveBeforeWinch) {
      assert.equal(JSON.parse(saveBeforeWinch).version, 2);
    }

    // 5. Toggling winch a second time retracts plank cleanly
    state.player.x = 1520;
    state.player.y = -112;
    state.player.grounded = true;
    stepExploration(state, makeInput(), 1280, 720);
    assert.equal(triggerActiveInteraction(state), true);
    assert.equal(getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus, 'idle');
    assert.equal(findActiveColliderById(state, 'creek_winch_drawbridge_plank'), null);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 1B — Leech-mud reactive hazards cycle deterministically and apply harmless comic recoil when active', () => {
  const state = createExplorationState('forest_creek_crossing', 1280, 720, 'blue');
  const westDef = state.area.setPieces!.find((sp) => sp.id === 'creek_leech_mud_west')!;
  const eastDef = state.area.setPieces!.find((sp) => sp.id === 'creek_leech_mud_east')!;
  assert.ok(westDef && eastDef);

  // Staggered phase verification across full cycle
  const p0 = resolveHazardCyclePhase(westDef, 0, false);
  const pActive = resolveHazardCyclePhase(westDef, westDef.telegraphFrames! + 5, false);
  const pCool = resolveHazardCyclePhase(
    westDef,
    westDef.telegraphFrames! + westDef.activeFrames! + 5,
    false
  );
  assert.equal(p0.phase, 'telegraph');
  assert.equal(pActive.phase, 'active');
  assert.equal(pCool.phase, 'cooldown');

  // Position player inside west leech-mud bounds during active splash phase and verify comic recoil hop
  const westRt = getSetPieceRuntime(state, 'creek_leech_mud_west')!;
  westRt.hazardCycleFrame = westDef.telegraphFrames! + 4;
  westRt.hazardPhase = 'active';
  state.player.x = westDef.x;
  state.player.y = 92;
  state.player.grounded = true;
  stepExploration(state, makeInput(), 1280, 720);

  assert.ok(state.player.vy < -4, 'Active leech-mud splash should bounce player upward comically');
  assert.ok(Math.abs(state.player.vx) > 2, 'Active leech-mud splash should push player sideways cleanly');
});

test('Update 1B — Spatial collider index parity holds across both Forest District areas (static + dynamic winch colliders)', () => {
  for (const areaId of ['forest_edge_trail', 'forest_creek_crossing'] as const) {
    const state = createExplorationState(areaId, 1280, 720, 'green');
    const staticIndex = getStaticAreaColliderIndex(state.area);
    assert.equal(staticIndex.colliders.length, state.area.solids.length);

    // Sample sliding AABB windows across entire area width and assert exact parity vs linear scan
    for (let x = 0; x < state.area.worldWidth; x += 280) {
      const minX = x;
      const maxX = x + 360;
      const minY = -360;
      const maxY = 140;
      const broadPhase = queryAreaColliders(state, minX, maxX, minY, maxY);
      const broadPhaseIds = broadPhase.map((c) => c.id);
      assert.equal(
        new Set(broadPhaseIds).size,
        broadPhaseIds.length,
        `Spatial query must not return duplicate colliders in ${areaId}`
      );
      const spatialExactIds = broadPhase
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      const linearIds = getActiveAreaColliders(state)
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      assert.deepEqual(
        spatialExactIds,
        linearIds,
        `Spatial query mismatch in ${areaId} for window [${minX}, ${maxX}]`
      );
    }
  }
});

test('Update 1B–1D — World Map Forest District integration: 5 districts, 20 locations, discovery tracking, and physical route calculation across full Forest District', () => {
  const issues = validateWorldMapIntegrity(EXPLORATION_AREAS);
  assert.deepEqual(issues, []);
  assert.equal(WORLD_MAP_DISTRICTS.length, 5);
  assert.equal(WORLD_MAP_LOCATIONS.length, 20);

  const forestPins = WORLD_MAP_LOCATIONS.filter((l) => l.districtId === 'forest_district');
  assert.deepEqual(
    forestPins.map((l) => l.id),
    [
      'loc_forest_edge',
      'loc_forest_creek',
      'loc_forest_deep_woods',
      'loc_forest_pine_ridge',
      'loc_forest_sunlit_glade',
    ]
  );
  assert.equal(getMapLocationIdForArea('forest_edge_trail'), 'loc_forest_edge');
  assert.equal(getMapLocationIdForArea('forest_creek_crossing'), 'loc_forest_creek');
  assert.equal(getMapLocationIdForArea('forest_hollow_grotto'), 'loc_forest_creek');
  assert.equal(getMapLocationIdForArea('forest_deep_woods'), 'loc_forest_deep_woods');
  assert.equal(getMapLocationIdForArea('forest_pine_ridge'), 'loc_forest_pine_ridge');
  assert.equal(getMapLocationIdForArea('forest_sunlit_glade'), 'loc_forest_sunlit_glade');
  assert.equal(getDistrictForArea('forest_edge_trail').id, 'forest_district');
  assert.equal(getDistrictForArea('forest_creek_crossing').id, 'forest_district');
  assert.equal(getDistrictForArea('forest_deep_woods').id, 'forest_district');
  assert.equal(getDistrictForArea('forest_hollow_grotto').id, 'forest_district');
  assert.equal(getDistrictForArea('forest_pine_ridge').id, 'forest_district');
  assert.equal(getDistrictForArea('forest_sunlit_glade').id, 'forest_district');

  // Verify physical route from Green's Living Room to Mossy Creek goes via Back Garden -> Trailhead -> Creek
  const routeHouseToCreek = calculatePhysicalAreaRoute('greens_living_room', 'forest_creek_crossing');
  assert.equal(routeHouseToCreek.reachable, true);
  assert.deepEqual(routeHouseToCreek.areaPath, [
    'greens_living_room',
    'greens_back_garden',
    'forest_edge_trail',
    'forest_creek_crossing',
  ]);

  // Verify physical route from Oak Lane directly into Forest District
  const routeOakToCreek = calculatePhysicalAreaRoute('neighbourhood_street', 'forest_creek_crossing');
  assert.equal(routeOakToCreek.reachable, true);
  assert.deepEqual(routeOakToCreek.areaPath, [
    'neighbourhood_street',
    'forest_edge_trail',
    'forest_creek_crossing',
  ]);

  // Verify discovery isolation: visiting trailhead discovers loc_forest_edge without revealing loc_forest_creek
  const snapTrailOnly = buildWorldMapSnapshot(
    'forest_edge_trail',
    ['greens_living_room', 'greens_back_garden', 'forest_edge_trail'],
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.equal(snapTrailOnly.currentLocationId, 'loc_forest_edge');
  assert.equal(snapTrailOnly.locations.find((l) => l.def.id === 'loc_forest_edge')?.discovered, true);
  assert.equal(snapTrailOnly.locations.find((l) => l.def.id === 'loc_forest_creek')?.discovered, false);

  // Verify physical map connections link Forest District to both Green's House and Oak Lane
  const physicalConns = derivePhysicalMapConnections();
  const hasEdge = (a: string, b: string) =>
    physicalConns.some(
      (c) =>
        (c.fromLocationId === a && c.toLocationId === b) ||
        (c.fromLocationId === b && c.toLocationId === a)
    );
  assert.equal(hasEdge('loc_greens_house', 'loc_forest_edge'), true);
  assert.equal(hasEdge('loc_oak_lane', 'loc_forest_edge'), true);
  assert.equal(hasEdge('loc_forest_edge', 'loc_forest_creek'), true);
});

test('Update 1B — Strictly lineless Forest renderer guarantee: zero ctx.stroke or setLineDash calls in forestRenderer.ts', () => {
  const raw = readFileSync(new URL('./forestRenderer.ts', import.meta.url), 'utf8');
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/\bctx\.stroke\s*\(/.test(codeOnly), false, 'forestRenderer.ts must not call ctx.stroke()');
  assert.equal(/\bctx\.strokeRect\s*\(/.test(codeOnly), false, 'forestRenderer.ts must not call ctx.strokeRect()');
  assert.equal(/\bctx\.strokeText\s*\(/.test(codeOnly), false, 'forestRenderer.ts must not call ctx.strokeText()');
  assert.equal(/\bsetLineDash\s*\(/.test(codeOnly), false, 'forestRenderer.ts must not call setLineDash()');
});

// ============================================================================
// UPDATE 1B.1: SIX-CHARACTER REAL-MOVEMENT FOREST TRAVERSAL VERIFICATION
// ============================================================================

test('Update 1B.1 — All six playable Free Roam characters traverse Whispering Trailhead and Mossy Creek via actual movement (no teleporting)', () => {
  const expectedRoster = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;
  assert.deepEqual(
    PLAYABLE_EXPLORATION_FIGHTERS.map((f) => f.id),
    [...expectedRoster],
    'Playable Free Roam roster must consist of the six core characters'
  );

  const stepUntil = (
    state: ReturnType<typeof createExplorationState>,
    maxFrames: number,
    buildInput: (frame: number) => ReturnType<typeof makeInput>,
    predicate: () => boolean,
    label: string
  ): number => {
    for (let f = 0; f < maxFrames; f++) {
      stepExploration(state, buildInput(f), 1280, 720);
      const floorY = getFloorYAt(state.area, state.player.x);
      assert.ok(
        state.player.y <= floorY + 6,
        `${label}: player fell below terrain at x=${state.player.x.toFixed(1)} (y=${state.player.y.toFixed(1)}, floor=${floorY.toFixed(1)})`
      );
      if (predicate()) return f + 1;
    }
    assert.fail(
      `${label}: condition not reached within ${maxFrames} frames (area=${state.area.id}, x=${state.player.x.toFixed(1)}, y=${state.player.y.toFixed(1)}, grounded=${state.player.grounded}, standingOn=${state.player.standingOnId})`
    );
  };

  for (const fighterId of expectedRoster) {
    // 1. Spawn in Whispering Trailhead and verify identity & initial grounding
    const state = createExplorationState('forest_edge_trail', 1280, 720, fighterId);
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.area.id, 'forest_edge_trail');
    assert.equal(state.player.grounded, true);
    assert.equal(state.player.y, getFloorYAt(state.area, state.player.x));

    // 2. Walk across western clearing and up the sloped mossy knoll (x=220 -> x>=645)
    stepUntil(
      state,
      160,
      () => makeInput({ right: true }),
      () => state.player.x >= 645 && state.player.grounded,
      `[${fighterId}] walk up trailhead knoll`
    );
    assert.ok(
      state.player.y < -18,
      `[${fighterId}] should have climbed onto elevated mossy knoll slope (y=${state.player.y.toFixed(1)})`
    );

    // 3. Single-jump onto elevated Mossy Trail Boulder (x: 680..820, y: -116)
    let sawAirborne = false;
    stepUntil(
      state,
      70,
      (f) => {
        if (!state.player.grounded) sawAirborne = true;
        return makeInput({
          right: state.player.x < 755,
          jump: f < 22,
          jumpPressed: f === 0,
        });
      },
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'trail_boulder_west' &&
        state.player.y === -116,
      `[${fighterId}] single-jump onto trail_boulder_west`
    );
    assert.equal(sawAirborne, true, `[${fighterId}] single-jump must lift character airborne`);

    // 4. Double-jump from Mossy Trail Boulder onto Low Oak Bough (x: 910..1080, y: -194)
    let consumedDoubleJump = false;
    stepUntil(
      state,
      100,
      (f) => {
        if (state.player.airJumpsRemaining === 0 && !state.player.grounded) {
          consumedDoubleJump = true;
        }
        return makeInput({
          right: state.player.x < 995,
          jump: f < 34,
          jumpPressed: f === 0 || f === 16,
        });
      },
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'trail_bough_west' &&
        state.player.y === -194,
      `[${fighterId}] double-jump onto trail_bough_west`
    );
    assert.equal(consumedDoubleJump, true, `[${fighterId}] mid-air double jump must trigger cleanly`);

    // 5. Drop cleanly back down from elevated oak bough onto the ground trail without softlock
    stepUntil(
      state,
      70,
      (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'floor',
      `[${fighterId}] drop-through recovery back to ground trail`
    );

    // 6. Sprint across remaining undulating Whispering Trailhead slopes to east Mossy Creek exit
    let reachedSprintSpeed = false;
    stepUntil(
      state,
      460,
      () => {
        if (Math.abs(state.player.vx) > EXPLORATION_PHYSICS.maxWalkSpeed + 1.5) {
          reachedSprintSpeed = true;
        }
        return makeInput({ right: true, sprint: true });
      },
      () => state.nearbyInteractableId === 'trail_to_creek_path' && state.player.grounded,
      `[${fighterId}] sprint across trailhead slopes to east archway`
    );
    assert.equal(reachedSprintSpeed, true, `[${fighterId}] sprint must exceed walk speed`);

    // 7. Transition into Mossy Creek & Timber Bridge via real interactable input
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.ok(state.transition !== null, `[${fighterId}] interacting with east trail must start transition`);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_creek_crossing',
      `[${fighterId}] transition into forest_creek_crossing`
    );
    assert.equal(state.player.avatarId, fighterId, `[${fighterId}] avatarId must persist across transition`);
    assert.equal(state.player.grounded, true);

    // 8. Climb onto West Bridge Timber Step (x: 560..690, y: -56) via real walk + jump
    stepUntil(
      state,
      120,
      () => makeInput({ right: true }),
      () => state.player.x >= 520 && state.player.grounded,
      `[${fighterId}] approach west bridge step`
    );
    stepUntil(
      state,
      65,
      (f) =>
        makeInput({
          right: state.player.x < 630,
          jump: f < 16,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'creek_bridge_west_step' &&
        state.player.y === -56,
      `[${fighterId}] jump onto creek_bridge_west_step`
    );

    // 9. Short-hop onto West Timber Footbridge (x: 720..1600, y: -112; 56 px rise)
    stepUntil(
      state,
      65,
      (f) =>
        makeInput({
          right: state.player.x < 785,
          jump: f < 8,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'creek_bridge_west_span' &&
        state.player.y === -112,
      `[${fighterId}] jump onto creek_bridge_west_span`
    );

    // 10. Walk/sprint across West Timber Span to the Timber Winch (x=1520) and activate it
    stepUntil(
      state,
      180,
      () => makeInput({ right: true, sprint: state.player.x < 1420 }),
      () => state.nearbySetPieceId === 'creek_timber_winch' && state.player.grounded,
      `[${fighterId}] reach Timber Winch on bridge`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(
      getSetPieceRuntime(state, 'creek_timber_winch')?.relayStatus,
      'active',
      `[${fighterId}] Timber Winch must activate cleanly`
    );

    // 11. Walk straight across the lowered bridge plank onto East Timber Span & descend to East Bank
    let crossedPlank = false;
    let reachedEastSpan = false;
    stepUntil(
      state,
      360,
      () => {
        if (state.player.standingOnId === 'creek_winch_drawbridge_plank') crossedPlank = true;
        if (state.player.standingOnId === 'creek_bridge_east_span') reachedEastSpan = true;
        return makeInput({ right: true, sprint: true });
      },
      () => state.player.x >= 2950 && state.player.grounded && state.player.y === 0,
      `[${fighterId}] cross lowered bridge plank to eastern bank`
    );
    assert.equal(crossedPlank, true, `[${fighterId}] must traverse lowered drawbridge plank`);
    assert.equal(reachedEastSpan, true, `[${fighterId}] must walk onto east bridge span`);

    // 12. Descend sloped eastern bank onto creek bed (y=+92), land on a stepping stone,
    //     and climb back up onto the bridge via the mid-creek piling step (zero softlock)
    stepUntil(
      state,
      140,
      () => makeInput({ left: true }),
      () => state.player.x <= 2500 && state.player.grounded && state.player.y === 92,
      `[${fighterId}] descend eastern bank onto creek bed`
    );

    // Jump onto East Bank Stepping Stone (x: 2290..2430, y: +46)
    stepUntil(
      state,
      65,
      (f) =>
        makeInput({
          left: state.player.x > 2360,
          jump: f < 16,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'creek_stone_6' &&
        state.player.y === 46,
      `[${fighterId}] land on stepping stone creek_stone_6`
    );

    // Traverse west across lower creek bed to mid-creek piling climb step (x: 1340..1468, y: -26)
    // and recover upward onto West Timber Footbridge (y: -112) via single jumps
    stepUntil(
      state,
      260,
      (f) => {
        // Jump cleanly whenever approaching a bubbling mud patch or creek stone
        const nearEastMud = state.player.x > 1860 && state.player.x < 2040;
        return makeInput({
          left: true,
          sprint: true,
          jump: nearEastMud,
          jumpPressed: nearEastMud && state.player.grounded && f % 12 === 0,
        });
      },
      () => state.player.x <= 1520 && state.player.x >= 1430 && state.player.grounded,
      `[${fighterId}] traverse creek bed west to mid-creek piling`
    );

    // Single-jump up from creek bed (y: +92) onto Piling Cross-Beam (x: 1340..1468, y: -26; 118 px rise)
    stepUntil(
      state,
      85,
      (f) =>
        makeInput({
          left: state.player.x > 1405,
          right: state.player.x < 1395,
          jump: f < 22,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'creek_piling_climb_step' &&
        state.player.y === -26,
      `[${fighterId}] climb onto creek_piling_climb_step from creek bed`
    );

    // Single-jump from piling cross-beam (y: -26) cleanly back onto West Timber Footbridge (y: -112)
    stepUntil(
      state,
      70,
      (f) =>
        makeInput({
          left: state.player.x > 1360,
          jump: f < 22,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'creek_bridge_west_span' &&
        state.player.y === -112,
      `[${fighterId}] recover from piling cross-beam onto timber footbridge`
    );
  }
});

test('Update 1B.1 — Live six-character switching inside Forest District preserves locations, grounding, and movement readiness', () => {
  const state = createExplorationState('forest_edge_trail', 1280, 720, 'green');

  // Walk Green onto the mossy knoll so Green has a distinct non-spawn Forest position
  for (let i = 0; i < 85; i++) {
    stepExploration(state, makeInput({ right: true }), 1280, 720);
  }
  const savedGreenX = state.player.x;
  const savedGreenY = state.player.y;
  assert.ok(savedGreenX > 520, 'Green should have walked onto the mossy knoll slope');
  assert.equal(state.player.grounded, true);

  // Switch sequentially through all other five playable Free Roam characters and verify each one
  const sequence = ['blue', 'black', 'orange', 'red', 'white', 'green'] as const;
  for (const nextId of sequence) {
    assert.equal(
      switchExplorationAvatar(state, nextId),
      true,
      `switchExplorationAvatar(${nextId}) must succeed`
    );
    for (let f = 0; f < 40 && state.transition !== null; f++) {
      stepExploration(state, makeInput(), 1280, 720);
    }
    assert.equal(state.transition, null, `Transition to ${nextId} must finish cleanly`);
    assert.equal(state.player.avatarId, nextId, `Active avatar must update to ${nextId}`);
    assert.equal(state.player.grounded, true, `${nextId} must be grounded after switching`);
    const floorY = getFloorYAt(state.area, state.player.x);
    assert.ok(
      state.player.y <= floorY + 2,
      `${nextId} must not spawn below terrain (y=${state.player.y}, floor=${floorY})`
    );

    // Verify immediate movement works cleanly after switch
    const beforeX = state.player.x;
    for (let i = 0; i < 12; i++) {
      stepExploration(state, makeInput({ right: true }), 1280, 720);
    }
    assert.ok(
      state.player.x > beforeX + 15,
      `${nextId} must walk immediately after switching`
    );
  }

  // Returning to Green should restore Green back in Whispering Trailhead near the saved knoll position
  assert.equal(state.area.id, 'forest_edge_trail');
  assert.ok(
    Math.abs(state.player.x - savedGreenX) < 80,
    `Green should return near saved Forest position (saved=${savedGreenX.toFixed(1)}, now=${state.player.x.toFixed(1)})`
  );
  assert.ok(
    Math.abs(state.player.y - savedGreenY) < 40,
    `Green should stay cleanly grounded near saved slope height`
  );
});

// ============================================================================
// UPDATE 1C: DEEP WOODS & MOSSY ROOT HOLLOW TESTS
// ============================================================================

test('Update 1C — Deep Woodland Clearing & Mossy Root Hollow terrain contiguity, gentle slope cap (|dy/dx| <= 0.45), vertical camera bounds, and spatial collider parity', () => {
  for (const areaId of ['forest_deep_woods', 'forest_hollow_grotto'] as const) {
    const area = EXPLORATION_AREAS[areaId];
    const profile = area.groundProfile ?? [];
    assert.ok(profile.length >= 6, `${areaId} must define a multi-segment groundProfile`);
    assert.equal(profile[0].x1, 0, `${areaId} groundProfile must start at x=0`);
    assert.equal(
      profile[profile.length - 1].x2,
      area.worldWidth,
      `${areaId} groundProfile must span full worldWidth`
    );

    for (let i = 0; i < profile.length; i += 1) {
      const seg = profile[i];
      assert.ok(seg.x2 > seg.x1, `${areaId} segment ${i} must have positive width`);
      const slope = Math.abs((seg.y2 - seg.y1) / (seg.x2 - seg.x1));
      assert.ok(
        slope <= 0.45,
        `${areaId} segment ${i} slope ${slope.toFixed(3)} exceeds 0.45 cap`
      );
      if (i > 0) {
        const prev = profile[i - 1];
        assert.equal(seg.x1, prev.x2, `${areaId} segment ${i} must be contiguous in X`);
        assert.equal(seg.y1, prev.y2, `${areaId} segment ${i} must be contiguous in Y`);
      }
    }

    assert.ok(area.cameraBounds, `${areaId} must configure cameraBounds`);
    assert.ok(area.cameraBounds.minY < 0 && area.cameraBounds.maxY >= 0);
    assert.ok(typeof area.verticalFollowBias === 'number' && area.verticalFollowBias < 0);

    // Spatial collider index parity across full width
    const state = createExplorationState(areaId, 1280, 720, 'green');
    const staticIndex = getStaticAreaColliderIndex(state.area);
    assert.equal(staticIndex.colliders.length, state.area.solids.length);
    for (let x = 0; x < state.area.worldWidth; x += 280) {
      const minX = x;
      const maxX = x + 360;
      const minY = -420;
      const maxY = 140;
      const broad = queryAreaColliders(state, minX, maxX, minY, maxY);
      const spatialIds = broad
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      const linearIds = getActiveAreaColliders(state)
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      assert.deepEqual(
        spatialIds,
        linearIds,
        `Spatial query parity failed in ${areaId} at [${minX}, ${maxX}]`
      );
    }
  }

  // Deep Woods dimensions and converted eastern transitions to Pine Ridge Overlook & Sunlit Birch Glade
  assert.equal(EXPLORATION_AREAS.forest_deep_woods.worldWidth, 4000);
  assert.equal(EXPLORATION_AREAS.forest_deep_woods.worldHeight, 900);
  assert.equal(EXPLORATION_AREAS.forest_hollow_grotto.worldWidth, 1900);
  assert.equal(EXPLORATION_AREAS.forest_hollow_grotto.worldHeight, 620);

  const pineTransition = EXPLORATION_AREAS.forest_deep_woods.interactables.find(
    (o) => o.id === 'deep_woods_to_pine_ridge'
  );
  const birchTransition = EXPLORATION_AREAS.forest_deep_woods.interactables.find(
    (o) => o.id === 'deep_woods_to_birch_glade'
  );
  assert.equal(pineTransition?.actionKind, 'transition');
  assert.equal(pineTransition?.targetAreaId, 'forest_pine_ridge');
  assert.equal(birchTransition?.actionKind, 'transition');
  assert.equal(birchTransition?.targetAreaId, 'forest_sunlit_glade');
  assert.equal(
    EXPLORATION_AREAS.forest_deep_woods.interactables.some(
      (o) => o.actionKind === 'exit_placeholder'
    ),
    false,
    'Deep Woods frontier placeholders must be fully replaced by real Update 1D transitions'
  );
});

test('Update 1C — Dry-Root Barricade locks Root Hollow until broken, persists across area visits without mutating StorySaveData, and unlocks one-way shortcut into Deep Woods', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    const state = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
    const saveBeforeBreak = store.get(SPECTRUM_LEAK_SAVE_KEY);

    // 1. Before breaking: barricade intact, hidden passage strictly locked
    state.player.x = 2540;
    state.player.y = 92;
    state.player.grounded = true;
    stepExploration(state, makeInput(), 1280, 720);

    const barricadeRt = getSetPieceRuntime(state, 'creek_dry_root_barricade');
    assert.ok(barricadeRt);
    assert.equal(barricadeRt.broken, false);
    assert.equal(barricadeRt.hp, 2);
    assert.equal(state.nearbySetPieceId, 'creek_dry_root_barricade');
    assert.equal(
      findNearestInteractable(state)?.id === 'creek_to_root_hollow',
      false,
      'creek_to_root_hollow must remain locked before barricade is broken'
    );

    // 2. First [E] hit cracks barricade (hp 2 -> 1), passage still locked
    assert.equal(triggerActiveInteraction(state), true);
    assert.equal(barricadeRt.hp, 1);
    assert.equal(barricadeRt.broken, false);
    assert.equal(state.transition, null);
    assert.equal(findNearestInteractable(state)?.id === 'creek_to_root_hollow', false);

    // 3. Second [E] hit breaks barricade cleanly and unlocks Root Hollow passage!
    assert.equal(triggerActiveInteraction(state), true);
    assert.equal(barricadeRt.hp, 0);
    assert.equal(barricadeRt.broken, true);
    assert.equal(
      state.persistedBrokenSetPieces['forest_creek_crossing:creek_dry_root_barricade'],
      true
    );
    assert.equal(state.nearbySetPieceId, null);
    assert.equal(state.nearbyInteractableId, 'creek_to_root_hollow');

    // 4. Enter Mossy Root Hollow via unlocked secret entrance
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_hollow_grotto');
    assert.equal(state.player.x, 200);
    assert.equal(state.player.y, getFloorYAt(state.area, 200));
    assert.equal(state.player.grounded, true);

    // 5. Return to Mossy Creek -> broken barricade MUST remain broken across area visits!
    const returnCreek = state.area.interactables.find((o) => o.id === 'hollow_return_creek')!;
    state.player.x = returnCreek.x;
    state.player.y = getFloorYAt(state.area, returnCreek.x);
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_creek_crossing');
    assert.equal(getSetPieceRuntime(state, 'creek_dry_root_barricade')?.broken, true);
    assert.equal(state.nearbyInteractableId, 'creek_to_root_hollow');

    // 6. Re-enter Root Hollow and take ONE-WAY secret climb-out into Deep Woodland Clearing
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_hollow_grotto');

    const shortcut = state.area.interactables.find(
      (o) => o.id === 'hollow_to_deep_woods_shortcut'
    )!;
    state.player.x = shortcut.x;
    state.player.y = getFloorYAt(state.area, shortcut.x);
    assert.equal(triggerActiveInteraction(state), true);
    for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.area.id, 'forest_deep_woods');
    assert.equal(state.player.x, 2160);
    assert.equal(state.player.y, getFloorYAt(state.area, 2160));
    assert.equal(state.player.grounded, true);

    // Confirm shortcut from Deep Woods back to Root Hollow is strictly ONE-WAY (no reverse transition)
    assert.equal(
      EXPLORATION_AREAS.forest_deep_woods.interactables.some(
        (o) => o.actionKind === 'transition' && o.targetAreaId === 'forest_hollow_grotto'
      ),
      false,
      'forest_hollow_grotto -> forest_deep_woods must be a one-way secret shortcut'
    );

    // 7. StorySaveData v1 schema untouched by session barricade persistence
    const parsedSave = loadStoryProgress();
    assert.equal(parsedSave.version, 2);
    assert.equal(
      'persistedBrokenSetPieces' in (parsedSave as unknown as Record<string, unknown>),
      false
    );
    if (saveBeforeBreak) {
      assert.equal(JSON.parse(saveBeforeBreak).version, 2);
    }
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 1C — Bidirectional Trailhead <-> Deep Woods & Creek <-> Deep Woods transitions plus locked vs unlocked World Map physical routing', () => {
  // 1. Live transition round-trips: forest_edge_trail <-> forest_deep_woods
  const state = createExplorationState('forest_edge_trail', 1280, 720, 'blue');
  const northTrail = state.area.interactables.find((o) => o.id === 'trail_to_deep_woods')!;
  state.player.x = northTrail.x;
  state.player.y = getFloorYAt(state.area, northTrail.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_deep_woods');
  assert.equal(state.player.x, 220);
  assert.equal(state.player.grounded, true);

  // Return to Whispering Trailhead
  const backTrail = state.area.interactables.find((o) => o.id === 'deep_woods_return_edge_trail')!;
  state.player.x = backTrail.x;
  state.player.y = getFloorYAt(state.area, backTrail.x);
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 45; i++) stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.area.id, 'forest_edge_trail');
  assert.equal(state.player.x, 2325);
  assert.equal(state.player.y, getFloorYAt(state.area, 2325));
  assert.equal(state.player.grounded, true);

  // 2. Live transition round-trips: forest_creek_crossing <-> forest_deep_woods
  const creekState = createExplorationState('forest_creek_crossing', 1280, 720, 'orange');
  const eastDeep = creekState.area.interactables.find((o) => o.id === 'creek_to_deep_woods')!;
  creekState.player.x = eastDeep.x;
  creekState.player.y = getFloorYAt(creekState.area, eastDeep.x);
  assert.equal(triggerActiveInteraction(creekState), true);
  for (let i = 0; i < 45; i++) stepExploration(creekState, makeInput(), 1280, 720);
  assert.equal(creekState.area.id, 'forest_deep_woods');
  assert.equal(creekState.player.x, 1040);
  assert.equal(creekState.player.grounded, true);

  const backCreek = creekState.area.interactables.find((o) => o.id === 'deep_woods_return_creek')!;
  creekState.player.x = backCreek.x;
  creekState.player.y = getFloorYAt(creekState.area, backCreek.x);
  assert.equal(triggerActiveInteraction(creekState), true);
  for (let i = 0; i < 45; i++) stepExploration(creekState, makeInput(), 1280, 720);
  assert.equal(creekState.area.id, 'forest_creek_crossing');
  assert.equal(creekState.player.x, 3380);
  assert.equal(creekState.player.grounded, true);

  // 3. World Map physical routing respects locked vs unlocked dry-root barricade
  const lockedHollowRoute = calculatePhysicalAreaRoute(
    'forest_creek_crossing',
    'forest_hollow_grotto'
  );
  assert.equal(lockedHollowRoute.reachable, false);
  assert.equal(lockedHollowRoute.blockedReason, 'no_physical_path');

  const creekBlockedBefore = collectBlockedPassagesForArea('forest_creek_crossing');
  assert.ok(
    creekBlockedBefore.some(
      (b) => b.sourceId === 'creek_to_root_hollow' && b.reason === 'Sealed by Barricade'
    )
  );

  const unlockedOpts = {
    persistedBrokenSetPieces: { 'forest_creek_crossing:creek_dry_root_barricade': true },
  };
  const unlockedHollowRoute = calculatePhysicalAreaRoute(
    'forest_creek_crossing',
    'forest_hollow_grotto',
    unlockedOpts
  );
  assert.equal(unlockedHollowRoute.reachable, true);
  assert.deepEqual(unlockedHollowRoute.areaPath, [
    'forest_creek_crossing',
    'forest_hollow_grotto',
  ]);

  const hollowShortcutToDeep = calculatePhysicalAreaRoute(
    'forest_hollow_grotto',
    'forest_deep_woods',
    unlockedOpts
  );
  assert.equal(hollowShortcutToDeep.reachable, true);
  assert.equal(hollowShortcutToDeep.hopCount, 1);

  // Eastern Deep Woods exits are now active physical edges into Pine Ridge Overlook & Sunlit Birch Glade
  const deepEdges = collectPhysicalAreaEdges('forest_deep_woods');
  assert.equal(
    deepEdges.some(
      (e) => e.sourceId === 'deep_woods_to_pine_ridge' && e.toAreaId === 'forest_pine_ridge'
    ),
    true
  );
  assert.equal(
    deepEdges.some(
      (e) => e.sourceId === 'deep_woods_to_birch_glade' && e.toAreaId === 'forest_sunlit_glade'
    ),
    true
  );
  const deepBlocked = collectBlockedPassagesForArea('forest_deep_woods');
  assert.equal(deepBlocked.length, 0, 'Deep Woods should have zero remaining blocked placeholder exits');

  // Discovery isolation: discovering Creek does NOT prematurely discover Root Hollow or Deep Woods
  const snapCreekOnly = buildWorldMapSnapshot(
    'forest_creek_crossing',
    ['greens_living_room', 'forest_edge_trail', 'forest_creek_crossing'],
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  const creekSnap = snapCreekOnly.locations.find((l) => l.def.id === 'loc_forest_creek')!;
  const deepSnap = snapCreekOnly.locations.find((l) => l.def.id === 'loc_forest_deep_woods')!;
  assert.equal(creekSnap.discovered, true);
  assert.equal(creekSnap.discoveredAreaCount, 1);
  assert.equal(creekSnap.totalAreaCount, 2);
  assert.equal(deepSnap.discovered, false);
});

test('Update 1C — All six playable Free Roam characters traverse Creek Barricade, Root Hollow, one-way shortcut, and Deep Woodland Clearing via actual movement (no teleporting)', () => {
  const roster = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;

  const stepUntil = (
    state: ReturnType<typeof createExplorationState>,
    maxFrames: number,
    buildInput: (frame: number) => ReturnType<typeof makeInput>,
    predicate: () => boolean,
    label: string
  ): number => {
    for (let f = 0; f < maxFrames; f++) {
      stepExploration(state, buildInput(f), 1280, 720);
      const floorY = getFloorYAt(state.area, state.player.x);
      assert.ok(
        state.player.y <= floorY + 6,
        `${label}: fell below terrain at x=${state.player.x.toFixed(1)} (y=${state.player.y.toFixed(1)}, floor=${floorY.toFixed(1)})`
      );
      if (predicate()) return f + 1;
    }
    assert.fail(
      `${label}: condition not reached within ${maxFrames} frames (area=${state.area.id}, x=${state.player.x.toFixed(1)}, y=${state.player.y.toFixed(1)}, grounded=${state.player.grounded}, standingOn=${state.player.standingOnId})`
    );
  };

  for (const fighterId of roster) {
    // 1. Start in Mossy Creek & sprint-traverse across the creek bed to the hidden Dry-Root Barricade (x=2540)
    const state = createExplorationState('forest_creek_crossing', 1280, 720, fighterId);
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.player.grounded, true);

    stepUntil(
      state,
      460,
      (f) => {
        // Hop cleanly over both creek leech-mud patches (x ~ 1126 and x ~ 1940) while traversing east
        const nearMud =
          (state.player.x > 1015 && state.player.x < 1215) ||
          (state.player.x > 1830 && state.player.x < 2030);
        return makeInput({
          right: true,
          sprint: state.player.x < 2360,
          jump: nearMud,
          jumpPressed: nearMud && state.player.grounded && f % 12 === 0,
        });
      },
      () => state.nearbySetPieceId === 'creek_dry_root_barricade' && state.player.grounded,
      `[${fighterId}] walk/sprint across creek bed to dry-root barricade`
    );

    // Confirm Root Hollow passage is locked prior to breaking barricade
    assert.equal(findNearestInteractable(state)?.id === 'creek_to_root_hollow', false);

    // 2. Break Dry-Root Barricade via real [E] strikes (two presses) and verify immediate unlock
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(getSetPieceRuntime(state, 'creek_dry_root_barricade')?.broken, false);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(getSetPieceRuntime(state, 'creek_dry_root_barricade')?.broken, true);
    assert.equal(state.nearbyInteractableId, 'creek_to_root_hollow');

    // 3. Enter Mossy Root Hollow via real [E] input
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_hollow_grotto',
      `[${fighterId}] transition into forest_hollow_grotto`
    );
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.player.grounded, true);

    // 4. Traverse Root Hollow slopes & climb elevated underground root ledges (west rock -> basin root -> upper alcove)
    stepUntil(
      state,
      90,
      () => makeInput({ right: true }),
      () => state.player.x >= 335 && state.player.grounded,
      `[${fighterId}] walk to west hollow rock ledge`
    );
    stepUntil(
      state,
      70,
      (f) =>
        makeInput({
          right: state.player.x < 445,
          jump: f < 16,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'hollow_rock_ledge_west' &&
        state.player.y === -76,
      `[${fighterId}] jump onto hollow_rock_ledge_west`
    );
    stepUntil(
      state,
      70,
      (f) =>
        makeInput({
          right: state.player.x < 685,
          jump: f < 14,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'hollow_root_bridge_low' &&
        state.player.y === -52,
      `[${fighterId}] hop onto hollow_root_bridge_low`
    );
    stepUntil(
      state,
      75,
      (f) =>
        makeInput({
          right: state.player.x < 785,
          jump: f < 22,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'hollow_alcove_shelf_high' &&
        state.player.y === -158,
      `[${fighterId}] jump up onto hollow_alcove_shelf_high`
    );

    // Drop cleanly back down to the uneven cavern floor & run to the Sunlit Root Chimney (x=1740)
    stepUntil(
      state,
      80,
      (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'floor',
      `[${fighterId}] drop cleanly from hollow upper alcove to cavern floor`
    );
    stepUntil(
      state,
      260,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'hollow_to_deep_woods_shortcut' && state.player.grounded,
      `[${fighterId}] sprint across Root Hollow slopes to sunlit root chimney`
    );

    // 5. Climb the ONE-WAY secret exit into Deep Woodland Clearing (arrives at x=2160, y=-28)
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_deep_woods',
      `[${fighterId}] transition via one-way shortcut into forest_deep_woods`
    );
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.player.x, 2160);
    assert.equal(state.player.y, -28);
    assert.equal(state.player.grounded, true);

    // 6. Climb Heartwood Clearing stump shelf (-116) -> double-jump up to Sunlit High Perch (-318) -> drop recovery
    stepUntil(
      state,
      80,
      () => makeInput({ right: true }),
      () => state.player.x >= 2255 && state.player.grounded,
      `[${fighterId}] approach Heartwood stump shelf`
    );
    stepUntil(
      state,
      70,
      (f) =>
        makeInput({
          right: state.player.x < 2360,
          jump: f < 18,
          jumpPressed: f === 0,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'dw_clearing_stump_shelf' &&
        state.player.y === -116,
      `[${fighterId}] jump onto dw_clearing_stump_shelf`
    );
    stepUntil(
      state,
      95,
      (f) =>
        makeInput({
          right: state.player.x < 2350,
          jump: f < 34,
          jumpPressed: f === 0 || f === 16,
        }),
      () =>
        state.player.grounded &&
        state.player.standingOnId === 'dw_clearing_high_perch' &&
        state.player.y === -318,
      `[${fighterId}] double-jump onto dw_clearing_high_perch`
    );
    stepUntil(
      state,
      70,
      (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
      () =>
        state.player.grounded &&
        (state.player.standingOnId === 'dw_clearing_stump_shelf' ||
          state.player.standingOnId === 'floor'),
      `[${fighterId}] drop-through from Sunlit High Perch onto stump shelf or floor`
    );
    if (state.player.standingOnId !== 'floor') {
      stepUntil(
        state,
        70,
        (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
        () => state.player.grounded && state.player.standingOnId === 'floor',
        `[${fighterId}] drop-through from stump shelf back onto Heartwood Clearing floor`
      );
    }

    // 7. Sprint east across Eastern Boulder Valley up to the Pine Ridge / Birch Glade eastern fork
    stepUntil(
      state,
      360,
      () => makeInput({ right: true, sprint: true }),
      () =>
        state.nearbyInteractableId === 'deep_woods_to_pine_ridge' &&
        state.player.grounded,
      `[${fighterId}] sprint east across Deep Woods slopes to Pine Ridge trailhead`
    );

    // 8. Sprint west back across the entire clearing & Fern Hollow to the West Trailhead exit (x=180) and return cleanly!
    stepUntil(
      state,
      700,
      () => makeInput({ left: true, sprint: true }),
      () =>
        state.nearbyInteractableId === 'deep_woods_return_edge_trail' &&
        state.player.grounded,
      `[${fighterId}] sprint west across Deep Woods to Whispering Trailhead return archway`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_edge_trail',
      `[${fighterId}] return cleanly to forest_edge_trail`
    );
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.player.grounded, true);
  }
});

// ============================================================================
// UPDATE 1D: SUNLIT BIRCH GLADE, PINE RIDGE OVERLOOK & SCHOOL-SIDE CONNECTION
// ============================================================================

test('Update 1D — Sunlit Birch Glade & Pine Ridge Overlook geometry, gentle slope cap (|dy/dx| <= 0.45), vertical camera bounds, spatial collider parity, and lineless rendering', () => {
  const glade = EXPLORATION_AREAS.forest_sunlit_glade;
  const ridge = EXPLORATION_AREAS.forest_pine_ridge;

  assert.equal(glade.worldWidth, 3400);
  assert.equal(glade.worldHeight, 860);
  assert.equal(glade.ceilingY, -680);
  assert.equal(ridge.worldWidth, 3800);
  assert.equal(ridge.worldHeight, 980);
  assert.equal(ridge.ceilingY, -780);

  for (const area of [glade, ridge]) {
    const profile = area.groundProfile ?? [];
    assert.ok(profile.length >= 10, `${area.id} needs rich undulating terrain`);
    assert.equal(profile[0].x1, 0, `${area.id} groundProfile must start at x=0`);
    assert.equal(
      profile[profile.length - 1].x2,
      area.worldWidth,
      `${area.id} groundProfile must span full worldWidth`
    );

    let maxAbsSlope = 0;
    for (let i = 0; i < profile.length; i += 1) {
      const seg = profile[i];
      assert.ok(seg.x2 > seg.x1, `${area.id} segment ${i} must have positive run`);
      const slope = Math.abs((seg.y2 - seg.y1) / (seg.x2 - seg.x1));
      if (slope > maxAbsSlope) maxAbsSlope = slope;
      if (i > 0) {
        const prev = profile[i - 1];
        assert.equal(prev.x2, seg.x1, `${area.id} segment ${i} must connect horizontally`);
        assert.equal(prev.y2, seg.y1, `${area.id} segment ${i} must connect vertically without shear cliffs`);
      }
    }
    assert.ok(
      maxAbsSlope <= 0.45,
      `${area.id} max terrain slope ${maxAbsSlope.toFixed(3)} exceeds 0.45 cap`
    );

    // Camera bounds & vertical follow safety
    assert.ok(area.cameraBounds, `${area.id} must define cameraBounds`);
    const highCamY = resolveExplorationCameraTargetY(area, -500, 'explore');
    const lowCamY = resolveExplorationCameraTargetY(area, 200, 'explore');
    assert.ok(highCamY >= area.cameraBounds.minY && highCamY <= area.cameraBounds.maxY);
    assert.ok(lowCamY >= area.cameraBounds.minY && lowCamY <= area.cameraBounds.maxY);

    // Spatial collider index parity across the entire width
    const state = createExplorationState(area.id, 1280, 720, 'green');
    const allColliders = getActiveAreaColliders(state);
    for (let x = 0; x < area.worldWidth; x += 260) {
      const minX = x;
      const maxX = Math.min(area.worldWidth, x + 320);
      const minY = -520;
      const maxY = 140;
      const spatialIds = queryAreaColliders(state, minX, maxX, minY, maxY)
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      const linearIds = allColliders
        .filter(
          (c) =>
            c.x + c.width >= minX &&
            c.x <= maxX &&
            c.y + c.height >= minY &&
            c.y <= maxY
        )
        .map((c) => c.id)
        .sort();
      assert.deepEqual(
        spatialIds,
        linearIds,
        `Spatial collider query parity failed in ${area.id} at [${minX}, ${maxX}]`
      );
    }
  }

  // Strictly lineless Forest renderer verification
  const raw = readFileSync(new URL('./forestRenderer.ts', import.meta.url), 'utf8');
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/\bctx\.stroke\s*\(/.test(codeOnly), false);
  assert.equal(/\bctx\.strokeRect\s*\(/.test(codeOnly), false);
  assert.equal(/\bctx\.strokeText\s*\(/.test(codeOnly), false);
  assert.equal(/\bsetLineDash\s*\(/.test(codeOnly), false);
  assert.equal(codeOnly.includes('drawBirchTree'), true);
  assert.equal(codeOnly.includes('drawRidgePineTree'), true);
  assert.equal(codeOnly.includes('drawForestSunlitGladeEnvironment'), true);
  assert.equal(codeOnly.includes('drawForestPineRidgeEnvironment'), true);
});

test('Update 1D — Bidirectional transitions across Deep Woods, Pine Ridge Overlook, Sunlit Birch Glade & COLOURS High Rear Gate preserve legacy School gates and Root Hollow', () => {
  function runTransition(
    fromArea: AreaId,
    interactableId: string,
    expectedTarget: AreaId,
    expectedSpawnX: number,
    expectedSpawnY: number,
    expectedFacing: 1 | -1
  ) {
    const state = createExplorationState(fromArea, 1280, 720, 'green');
    const obj = state.area.interactables.find((o) => o.id === interactableId);
    assert.ok(obj, `Expected interactable "${interactableId}" in ${fromArea}`);
    state.player.x = obj.x;
    state.player.y = obj.anchorY ?? getFloorYAt(state.area, obj.x);
    state.player.grounded = true;
    state.player.vx = 0;
    state.player.vy = 0;
    stepExploration(state, makeInput(), 1280, 720);
    assert.equal(
      state.nearbyInteractableId,
      interactableId,
      `Player positioned at ${interactableId} in ${fromArea} should target it`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    for (let i = 0; i < 60; i += 1) {
      stepExploration(state, makeInput(), 1280, 720);
      if (state.transition === null && state.area.id === expectedTarget) break;
    }
    assert.equal(state.area.id, expectedTarget);
    assert.equal(state.transition, null);
    assert.ok(Math.abs(state.player.x - expectedSpawnX) <= 1, `Expected spawn x=${expectedSpawnX}, got ${state.player.x}`);
    assert.ok(Math.abs(state.player.y - expectedSpawnY) <= 1, `Expected spawn y=${expectedSpawnY}, got ${state.player.y}`);
    assert.equal(state.player.facing, expectedFacing);
    assert.equal(state.player.grounded, true);
  }

  // 1. Deep Woods <-> Pine Ridge Overlook
  runTransition('forest_deep_woods', 'deep_woods_to_pine_ridge', 'forest_pine_ridge', 200, 0, 1);
  runTransition('forest_pine_ridge', 'pine_ridge_return_deep_woods', 'forest_deep_woods', 3660, -48, -1);

  // 2. Deep Woods <-> Sunlit Birch Glade
  runTransition('forest_deep_woods', 'deep_woods_to_birch_glade', 'forest_sunlit_glade', 200, 0, 1);
  runTransition('forest_sunlit_glade', 'glade_return_deep_woods', 'forest_deep_woods', 3840, -48, -1);

  // 3. Pine Ridge Overlook <-> Sunlit Birch Glade
  runTransition('forest_pine_ridge', 'pine_ridge_to_birch_glade', 'forest_sunlit_glade', 1820, -76, 1);
  runTransition('forest_sunlit_glade', 'glade_to_pine_ridge', 'forest_pine_ridge', 3600, -132, -1);

  // 4. Sunlit Birch Glade <-> COLOURS High School Grounds (Rear Woodland Gate)
  runTransition('forest_sunlit_glade', 'glade_to_school_grounds', 'school_grounds', 3280, 0, -1);
  runTransition('school_grounds', 'school_rear_forest_gate', 'forest_sunlit_glade', 3220, 0, -1);

  // 5. Legacy COLOURS High front gate & Brick Yard inspection remain completely untouched
  assert.ok(
    EXPLORATION_AREAS.school_grounds.interactables.some(
      (i) => i.id === 'school_gates_to_street' && i.targetAreaId === 'neighbourhood_street'
    )
  );
  assert.ok(
    EXPLORATION_AREAS.school_grounds.interactables.some(
      (i) => i.id === 'brick_yard_fence_inspect' && i.actionKind === 'notice'
    )
  );
  // Root Hollow -> Deep Woods remains strictly one-way (no reverse Deep Woods -> Root Hollow transition)
  assert.equal(
    EXPLORATION_AREAS.forest_deep_woods.interactables.some(
      (i) => i.targetAreaId === 'forest_hollow_grotto'
    ),
    false
  );
});

test('Update 1D — World Map expansion (5 districts, 20 locations, >= 64px pin separation), discovery isolation, and Forest <-> School physical loop routing', () => {
  const issues = validateWorldMapIntegrity(EXPLORATION_AREAS);
  assert.deepEqual(issues, []);
  assert.equal(WORLD_MAP_DISTRICTS.length, 5);
  assert.equal(WORLD_MAP_LOCATIONS.length, 20);

  // Minimum pairwise pin separation >= 64px across the entire World Map
  for (let i = 0; i < WORLD_MAP_LOCATIONS.length; i += 1) {
    for (let j = i + 1; j < WORLD_MAP_LOCATIONS.length; j += 1) {
      const a = WORLD_MAP_LOCATIONS[i];
      const b = WORLD_MAP_LOCATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(
        dist >= 64,
        `World Map pins "${a.id}" and "${b.id}" are too close (${dist.toFixed(1)}px < 64px)`
      );
    }
  }

  // Physical connections now link Forest District directly to COLOURS High via Sunlit Birch Glade
  const physicalConns = derivePhysicalMapConnections();
  const hasEdge = (a: string, b: string) =>
    physicalConns.some(
      (c) =>
        (c.fromLocationId === a && c.toLocationId === b) ||
        (c.fromLocationId === b && c.toLocationId === a)
    );
  assert.equal(hasEdge('loc_forest_deep_woods', 'loc_forest_pine_ridge'), true);
  assert.equal(hasEdge('loc_forest_deep_woods', 'loc_forest_sunlit_glade'), true);
  assert.equal(hasEdge('loc_forest_pine_ridge', 'loc_forest_sunlit_glade'), true);
  assert.equal(hasEdge('loc_forest_sunlit_glade', 'loc_colours_high'), true);

  // Physical walking routes work seamlessly from COLOURS High into Pine Ridge Overlook & Deep Woods
  const schoolToPineRidge = calculatePhysicalAreaRoute('school_grounds', 'forest_pine_ridge');
  assert.equal(schoolToPineRidge.reachable, true);
  assert.deepEqual(schoolToPineRidge.areaPath, [
    'school_grounds',
    'forest_sunlit_glade',
    'forest_pine_ridge',
  ]);

  const schoolToDeepWoods = calculatePhysicalAreaRoute('school_grounds', 'forest_deep_woods');
  assert.equal(schoolToDeepWoods.reachable, true);
  assert.deepEqual(schoolToDeepWoods.areaPath, [
    'school_grounds',
    'forest_sunlit_glade',
    'forest_deep_woods',
  ]);

  // Discovery isolation: visiting school_grounds alone must NOT reveal Birch Glade or Pine Ridge
  const snapSchoolOnly = buildWorldMapSnapshot(
    'school_grounds',
    ['greens_living_room', 'greens_front_yard', 'neighbourhood_street', 'school_grounds'],
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.equal(
    snapSchoolOnly.locations.reduce((acc, l) => acc + l.totalAreaCount, 0),
    40
  );
  assert.equal(
    snapSchoolOnly.locations.find((l) => l.def.id === 'loc_forest_sunlit_glade')?.discovered,
    false
  );
  assert.equal(
    snapSchoolOnly.locations.find((l) => l.def.id === 'loc_forest_pine_ridge')?.discovered,
    false
  );
});

test('Update 1D — All six playable Free Roam characters traverse Deep Woods Fork, Pine Ridge Overlook, Sunlit Birch Glade, School Rear Gate, multi-tier platforms, and mid-route switching via actual movement', () => {
  const roster = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;

  function stepUntil(
    state: ReturnType<typeof createExplorationState>,
    maxFrames: number,
    buildInput: (frame: number) => ReturnType<typeof makeInput>,
    predicate: () => boolean,
    label: string
  ) {
    for (let f = 0; f < maxFrames; f += 1) {
      stepExploration(state, buildInput(f), 1280, 720);
      assert.ok(Number.isFinite(state.player.x) && Number.isFinite(state.player.y), `${label}: finite pos`);
      const floorY = getFloorYAt(state.area, state.player.x);
      assert.ok(
        state.player.y <= floorY + 0.5,
        `${label}: player clipped below terrain (y=${state.player.y} > floor=${floorY} at x=${state.player.x})`
      );
      if (predicate()) return f + 1;
    }
    assert.fail(
      `${label}: condition not reached within ${maxFrames} frames (area=${state.area.id}, x=${state.player.x.toFixed(1)}, y=${state.player.y.toFixed(1)}, grounded=${state.player.grounded}, standingOn=${state.player.standingOnId}, nearby=${state.nearbyInteractableId})`
    );
  }

  for (const fighterId of roster) {
    // 1. Start at Deep Woodland Clearing, sprint all the way across slopes to the Eastern Fork -> Pine Ridge Overlook
    const state = createExplorationState('forest_deep_woods', 1280, 720, fighterId);
    assert.equal(state.player.avatarId, fighterId);

    stepUntil(
      state,
      780,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'deep_woods_to_pine_ridge' && state.player.grounded,
      `[${fighterId}] sprint east across Deep Woods to Pine Ridge trailhead`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_pine_ridge',
      `[${fighterId}] transition Deep Woods -> Pine Ridge Overlook`
    );
    assert.equal(state.player.grounded, true);

    // 2. Climb Pine Ridge Overlook's full granite switchbacks up to the Summit Overlook (y = -288, Survey Cairn at x = 2420)
    stepUntil(
      state,
      540,
      () => makeInput({ right: true, sprint: true }),
      () =>
        state.nearbyInteractableId === 'pine_ridge_summit_cairn' &&
        state.player.grounded &&
        Math.abs(state.player.y - -288) < 1,
      `[${fighterId}] climb Pine Ridge granite switchbacks up to Summit Overlook`
    );

    // 3. Climb onto the high Summit Approach Granite Ledge (y=-384) and highest Summit Canopy Vista Perch (y=-472) via real jumps, then drop-through safely
    stepUntil(
      state,
      140,
      () => makeInput({ left: true, sprint: true }),
      () => state.player.x <= 2165 && state.player.grounded,
      `[${fighterId}] position beside Summit Approach Granite Ledge`
    );
    stepUntil(
      state,
      120,
      (f) =>
        makeInput({
          left: state.player.x > 2060,
          jump: f < 16,
          jumpPressed: f === 0,
        }),
      () => state.player.grounded && state.player.standingOnId === 'ridge_summit_rock_step',
      `[${fighterId}] jump onto ridge_summit_rock_step (y=-384)`
    );
    stepUntil(
      state,
      120,
      () => makeInput({ right: true }),
      () => state.player.x >= 2110 && state.player.grounded && state.player.standingOnId === 'ridge_summit_rock_step',
      `[${fighterId}] walk to east edge of ridge_summit_rock_step`
    );
    stepUntil(
      state,
      120,
      (f) =>
        makeInput({
          right: state.player.x < 2310,
          jump: f < 18,
          jumpPressed: f === 0,
        }),
      () => state.player.grounded && state.player.standingOnId === 'ridge_summit_high_pine',
      `[${fighterId}] jump onto highest Summit Canopy Vista Perch (y=-472)`
    );
    stepUntil(
      state,
      120,
      (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'floor' && Math.abs(state.player.y - -288) < 1,
      `[${fighterId}] drop-through from Summit Canopy Vista Perch back to Summit Overlook floor`
    );

    // 4. Descend eastern scree slopes to Sunlit Birch Glade switchback (x=3620) and transition into Sunlit Birch Glade
    stepUntil(
      state,
      360,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'pine_ridge_to_birch_glade' && state.player.grounded,
      `[${fighterId}] descend Pine Ridge eastern scree to Birch Glade switchback`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_sunlit_glade',
      `[${fighterId}] transition Pine Ridge Overlook -> Sunlit Birch Glade`
    );

    // 5. Explore Sunlit Birch Glade: inspect Sunstone Knoll, jump onto Sunstone Rock Shelf (y=-176) & Golden Birch Crown Perch (y=-282), drop-through, then enter COLOURS High Rear Woodland Gate
    stepUntil(
      state,
      140,
      () => makeInput({ right: true }),
      () => state.nearbyInteractableId === 'glade_sunstone_cairn' && state.player.grounded,
      `[${fighterId}] walk to Sunstone Knoll Cairn in Birch Glade`
    );
    stepUntil(
      state,
      140,
      () => makeInput({ right: true }),
      () => state.player.x >= 2135 && state.player.grounded,
      `[${fighterId}] step beneath Sunstone Knoll Rock Shelf (x=2110..2286)`
    );
    stepUntil(
      state,
      120,
      (f) =>
        makeInput({
          jump: f < 18,
          jumpPressed: f === 0,
        }),
      () => state.player.grounded && state.player.standingOnId === 'glade_sunstone_ledge',
      `[${fighterId}] jump onto Sunstone Knoll Rock Shelf (y=-176)`
    );
    stepUntil(
      state,
      120,
      () => makeInput({ right: true }),
      () => state.player.x >= 2245 && state.player.grounded && state.player.standingOnId === 'glade_sunstone_ledge',
      `[${fighterId}] walk to east edge of glade_sunstone_ledge`
    );
    stepUntil(
      state,
      120,
      (f) =>
        makeInput({
          right: state.player.x < 2360,
          jump: f < 18,
          jumpPressed: f === 0,
        }),
      () => state.player.grounded && state.player.standingOnId === 'glade_canopy_high',
      `[${fighterId}] jump onto Golden Birch Crown Perch (y=-282)`
    );
    stepUntil(
      state,
      120,
      (f) => makeInput({ down: f < 6, jump: f < 4, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'floor',
      `[${fighterId}] drop-through from Golden Birch Crown Perch onto meadow floor`
    );
    stepUntil(
      state,
      360,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'glade_to_school_grounds' && state.player.grounded,
      `[${fighterId}] sprint east across Campus Birch Hedgerow to COLOURS High Rear Gate`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'school_grounds',
      `[${fighterId}] enter COLOURS High Brick Yard via Rear Woodland Gate`
    );

    // 6. Verify clean return from COLOURS High Brick Yard -> Sunlit Birch Glade -> Deep Woodland Clearing
    assert.equal(state.nearbyInteractableId, 'school_rear_forest_gate');
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_sunlit_glade',
      `[${fighterId}] return from School Grounds -> Sunlit Birch Glade`
    );
    stepUntil(
      state,
      780,
      () => makeInput({ left: true, sprint: true }),
      () => state.nearbyInteractableId === 'glade_return_deep_woods' && state.player.grounded,
      `[${fighterId}] sprint west across entire Sunlit Birch Glade to Deep Woods return archway`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'forest_deep_woods',
      `[${fighterId}] return cleanly to Deep Woodland Clearing`
    );
    assert.equal(state.player.avatarId, fighterId);
    assert.equal(state.player.grounded, true);
  }

  // 7. Mid-route live six-character switching across Sunlit Birch Glade & Pine Ridge Overlook
  for (const areaId of ['forest_sunlit_glade', 'forest_pine_ridge'] as const) {
    const switchState = createExplorationState(areaId, 1280, 720, 'green');
    // Walk onto sloped ground first
    for (let i = 0; i < 45; i += 1) {
      stepExploration(switchState, makeInput({ right: true, sprint: true }), 1280, 720);
    }
    const savedGreenX = switchState.player.x;
    const savedGreenY = switchState.player.y;
    const switchSeq = ['blue', 'black', 'orange', 'red', 'white', 'green'] as const;
    for (const nextFighter of switchSeq) {
      assert.equal(
        switchExplorationAvatar(switchState, nextFighter),
        true,
        `switchExplorationAvatar(${nextFighter}) must succeed from ${areaId}`
      );
      for (let f = 0; f < 45 && switchState.transition !== null; f += 1) {
        stepExploration(switchState, makeInput(), 1280, 720);
      }
      assert.equal(switchState.transition, null);
      assert.equal(switchState.player.avatarId, nextFighter);
      assert.equal(switchState.player.grounded, true);
      const beforeX = switchState.player.x;
      for (let i = 0; i < 12; i += 1) {
        stepExploration(switchState, makeInput({ right: true }), 1280, 720);
      }
      assert.ok(
        switchState.player.x > beforeX + 12,
        `${nextFighter} must move smoothly after switch`
      );
      assert.equal(switchState.player.grounded, true);
    }
    assert.equal(switchState.area.id, areaId);
    assert.ok(Math.abs(switchState.player.x - savedGreenX) < 80);
    assert.ok(Math.abs(switchState.player.y - savedGreenY) < 40);
  }
});

// ============================================================================
// UPDATE 2B: DOWNTOWN DISTRICT — SHOPPING CENTRE & CIVIC BOULEVARD
// ============================================================================

test('Update 2B — Downtown scope lock, zero unapproved transit stops, Town Centre fixture preservation & encounter clearance', () => {
  const registeredIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  assert.equal(registeredIds.length, 40, 'Update 2D.1 must register exactly 40 exploration areas');
  assert.ok(EXPLORATION_AREAS.downtown_shopping_centre);
  assert.ok(EXPLORATION_AREAS.downtown_civic_boulevard);
  assert.ok(EXPLORATION_AREAS.downtown_police_station);
  assert.ok(EXPLORATION_AREAS.downtown_hospital_grounds);
  assert.ok(EXPLORATION_AREAS.downtown_hospital_reception);
  assert.ok(EXPLORATION_AREAS.downtown_market_lane);
  assert.ok(EXPLORATION_AREAS.downtown_rooftops);

  // Authoritative 6-character roster lock (never Cyan or Rose)
  assert.deepEqual(
    PLAYABLE_EXPLORATION_FIGHTERS.map((f) => f.id),
    ['green', 'blue', 'black', 'orange', 'red', 'white']
  );

  // Approved non-evil Bonus Characters populate Downtown cleanly with town_centre spar mapping
  assert.deepEqual(
    getNpcDefinitionsForArea('downtown_shopping_centre', 'green').map((n) => n.id),
    ['charcoal']
  );
  assert.deepEqual(
    getNpcDefinitionsForArea('downtown_civic_boulevard', 'green').map((n) => n.id),
    ['bronze', 'maroon']
  );
  assert.equal(getSparArenaThemeForArea('downtown_shopping_centre'), 'shopping_centre');
  assert.equal(getSparArenaThemeForArea('downtown_civic_boulevard'), 'town_centre');

  // Zero new Route 16 bus stops; Green's Car was expanded into Downtown per Update 2D.5 Phase 3 user request
  assert.equal(
    BUS_ROUTE_DESTINATIONS.some(
      (d) => d.areaId === 'downtown_shopping_centre' || d.areaId === 'downtown_civic_boulevard'
    ),
    false
  );
  assert.ok(
    FAST_TRAVEL_DESTINATIONS.some(
      (d) => d.areaId === 'downtown_shopping_centre' || d.areaId === 'downtown_civic_boulevard'
    )
  );

  // Existing Town Centre layout, dimensions, encounters & fixtures strictly preserved
  const town = EXPLORATION_AREAS.town_centre;
  assert.equal(town.worldWidth, 4200);
  const archShop = town.interactables.find((i) => i.id === 'arch_town_to_shopping_centre');
  const archCivic = town.interactables.find((i) => i.id === 'arch_town_to_civic_boulevard');
  const doorArcade = town.interactables.find((i) => i.id === 'door_the_arcade');
  const fountain = town.interactables.find((i) => i.id === 'civic_fountain_inspect');
  const desertSign = town.interactables.find((i) => i.id === 'outer_wilds_signpost');
  assert.ok(archShop && archCivic && doorArcade && fountain && desertSign);
  assert.equal(archShop.x, 2635);
  assert.equal(archShop.range, 76);
  assert.equal(archCivic.x, 3852);
  assert.equal(archCivic.range, 48);

  // Archway interaction zones must not collide with The Arcade, Fountain, or fountain_waterslide_pitch [3567..3803]
  assert.ok(
    doorArcade.x + doorArcade.range < archShop.x - archShop.range,
    'Shopping Centre archway must stay clear of The Arcade door'
  );
  assert.ok(
    archShop.x + archShop.range < fountain.x - fountain.range,
    'Shopping Centre archway must stay clear of Town Centre Fountain'
  );
  const waterslide = RANDOM_ENCOUNTERS.fountain_waterslide_pitch;
  assert.ok(waterslide);
  const waterslideMaxX = waterslide.x + waterslide.interactRange;
  assert.ok(
    waterslideMaxX < archCivic.x - archCivic.range,
    `fountain_waterslide_pitch max X (${waterslideMaxX}) must be strictly left of arch_town_to_civic_boulevard min X (${archCivic.x - archCivic.range})`
  );
});

test('Update 2B — Downtown terrain contiguity, slope budgets (<= 0.15 Civic Blvd), vertical camera bounds, standing clearance, spatial parity & honest exit_placeholders', () => {
  const shopping = EXPLORATION_AREAS.downtown_shopping_centre;
  const civic = EXPLORATION_AREAS.downtown_civic_boulevard;

  // Dimensions & camera bounds
  assert.equal(shopping.worldWidth, 3800);
  assert.equal(shopping.worldHeight, 820);
  assert.deepEqual(shopping.cameraBounds, { minY: -340, maxY: 110 });
  assert.equal(civic.worldWidth, 4200);
  assert.equal(civic.worldHeight, 860);
  assert.deepEqual(civic.cameraBounds, { minY: -360, maxY: 110 });

  // Civic Boulevard contiguous terrain profile & strict <= 0.15 slope cap
  const profile = civic.groundProfile;
  assert.ok(profile && profile.length >= 5);
  if (!profile) {
    throw new Error('Expected civic.groundProfile to be defined');
  }
  assert.equal(profile[0].x1, 0);
  assert.equal(profile[profile.length - 1].x2, civic.worldWidth);
  for (let i = 0; i < profile.length; i += 1) {
    const seg: { x1: number; x2: number; y1: number; y2: number } = profile[i];
    assert.ok(seg.x2 > seg.x1, `Civic segment ${i} must have positive width`);
    const slope = Math.abs((seg.y2 - seg.y1) / (seg.x2 - seg.x1));
    assert.ok(slope <= 0.15 + 1e-6, `Civic segment ${i} slope ${slope.toFixed(4)} exceeds 0.15 cap`);
    if (i > 0) {
      const prev: { x1: number; x2: number; y1: number; y2: number } = profile[i - 1];
      assert.equal(seg.x1, prev.x2, `Civic segment ${i} x1 must connect contiguously`);
      assert.equal(seg.y1, prev.y2, `Civic segment ${i} y1 must connect contiguously`);
    }
  }
  assert.equal(getFloorYAt(civic, 210), 0);
  assert.equal(getFloorYAt(civic, 2320), -60);
  assert.equal(getFloorYAt(civic, 3990), 0);

  // Standing overhead clearance >= 190px above every platform & spatial index query parity
  for (const area of [shopping, civic]) {
    const index = buildSpatialColliderIndex(area.solids);
    for (const solid of area.solids) {
      if (solid.type === 'platform') {
        assert.ok(
          solid.y - area.ceilingY >= 190,
          `${area.id}/${solid.id} must have >= 190px ceiling clearance`
        );
      }
      const queried = querySpatialIndex(
        index,
        solid.x,
        solid.x + solid.width,
        solid.y,
        solid.y + solid.height
      );
      assert.ok(
        queried.some((q) => q.id === solid.id),
        `Spatial index must return ${area.id}/${solid.id}`
      );
    }
  }

  // Update 2D.1 opened Civic Boulevard civic exits: Police Station & Hospital Grounds are live transitions
  const expectedOpenTransitions: Array<{ area: typeof shopping; id: string; x: number; target: AreaId }> = [
    { area: civic, id: 'civic_police_station_doors', x: 2320, target: 'downtown_police_station' },
    { area: civic, id: 'civic_east_hospital_gate', x: 3990, target: 'downtown_hospital_grounds' },
  ];
  for (const spec of expectedOpenTransitions) {
    const obj = spec.area.interactables.find((i) => i.id === spec.id);
    assert.ok(obj, `Missing open civic transition ${spec.id} in ${spec.area.id}`);
    assert.equal(obj.actionKind, 'transition');
    assert.equal(obj.x, spec.x);
    assert.equal(obj.targetAreaId, spec.target);
    assert.equal(
      spec.area.exits.some((e) => e.targetAreaId === spec.target),
      true,
      `Open civic transition ${spec.id} must have a matching live AreaExit`
    );
  }
});

test('Update 2B — Strict lineless zero-stroke discipline in downtownRenderer.ts', () => {
  const raw = readFileSync(
    new URL('./downtownRenderer.ts', import.meta.url),
    'utf8'
  );
  // Strip single-line and block comments before static check
  const stripped = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.equal(
    /\bctx\.(stroke|strokeRect|strokeText)\s*\(/.test(stripped),
    false,
    'downtownRenderer.ts must contain ZERO ctx.stroke / strokeRect / strokeText calls'
  );
  assert.equal(
    /\bsetLineDash\s*\(/.test(stripped),
    false,
    'downtownRenderer.ts must contain ZERO setLineDash calls'
  );
});

test('Update 2B/2C/2D.1 — World Map Downtown expansion: 5 districts, 20 locations, 10 Downtown pins, district bounds, >= 64px spacing, physical routes & discovery isolation', () => {
  const issues = validateWorldMapIntegrity(EXPLORATION_AREAS);
  assert.deepEqual(issues, []);
  assert.equal(WORLD_MAP_DISTRICTS.length, 5);
  assert.equal(WORLD_MAP_LOCATIONS.length, 20);

  // District bounds & 10px gutter check
  const townDist = WORLD_MAP_DISTRICTS.find((d) => d.id === 'town_centre')!;
  const desertDist = WORLD_MAP_DISTRICTS.find((d) => d.id === 'sandy_outskirts')!;
  assert.deepEqual(townDist.region, { x: 392, y: 156, width: 394, height: 368, labelX: 408, labelY: 178 });
  assert.deepEqual(desertDist.region, { x: 796, y: 156, width: 184, height: 368, labelX: 810, labelY: 178 });
  assert.equal(desertDist.region.x - (townDist.region.x + townDist.region.width), 10);

  // Exactly 10 Downtown pins & exact area ownership
  const downtownPins = WORLD_MAP_LOCATIONS.filter((l) => l.districtId === 'town_centre');
  assert.equal(downtownPins.length, 10);
  assert.equal(getMapLocationIdForArea('downtown_shopping_centre'), 'loc_shopping_centre');
  assert.equal(getMapLocationIdForArea('downtown_civic_boulevard'), 'loc_civic_precinct');
  assert.equal(getMapLocationIdForArea('downtown_police_station'), 'loc_police_station');
  assert.equal(getMapLocationIdForArea('downtown_hospital_grounds'), 'loc_hospital_grounds');
  assert.equal(getMapLocationIdForArea('downtown_hospital_reception'), 'loc_hospital_grounds');
  assert.equal(getMapLocationIdForArea('downtown_market_lane'), 'loc_market_lane');
  assert.equal(getMapLocationIdForArea('downtown_rooftops'), 'loc_downtown_rooftops');
  assert.deepEqual(
    WORLD_MAP_LOCATIONS.find((l) => l.id === 'loc_shopping_centre')?.icon,
    'mall'
  );
  assert.deepEqual(
    WORLD_MAP_LOCATIONS.find((l) => l.id === 'loc_civic_precinct')?.icon,
    'precinct'
  );
  assert.deepEqual(
    WORLD_MAP_LOCATIONS.find((l) => l.id === 'loc_market_lane')?.icon,
    'market'
  );
  assert.deepEqual(
    WORLD_MAP_LOCATIONS.find((l) => l.id === 'loc_downtown_rooftops')?.icon,
    'rooftops'
  );

  // Horizontal geographical ordering invariant
  const locX = (id: string) => WORLD_MAP_LOCATIONS.find((l) => l.id === id)!.x;
  assert.ok(
    locX('loc_greens_house') < locX('loc_oak_lane') &&
      locX('loc_oak_lane') < locX('loc_town_centre') &&
      locX('loc_town_centre') < locX('loc_sandy_desert') &&
      locX('loc_sandy_desert') < locX('loc_turquoises_lab'),
    'West-to-east geographical ordering invariant must hold'
  );

  // Pairwise pin separation >= 64px across all 18 pins
  for (let i = 0; i < WORLD_MAP_LOCATIONS.length; i += 1) {
    for (let j = i + 1; j < WORLD_MAP_LOCATIONS.length; j += 1) {
      const a = WORLD_MAP_LOCATIONS[i];
      const b = WORLD_MAP_LOCATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(
        dist >= 64,
        `World Map pins "${a.id}" and "${b.id}" too close (${dist.toFixed(1)}px < 64px)`
      );
    }
  }

  // Physical connections form the full Downtown loop (Town Centre, Shopping Centre, Market Lane, Rooftops, Civic Blvd)
  const conns = derivePhysicalMapConnections();
  const hasEdge = (a: string, b: string) =>
    conns.some(
      (c) =>
        (c.fromLocationId === a && c.toLocationId === b) ||
        (c.fromLocationId === b && c.toLocationId === a)
    );
  assert.equal(hasEdge('loc_town_centre', 'loc_shopping_centre'), true);
  assert.equal(hasEdge('loc_town_centre', 'loc_civic_precinct'), true);
  assert.equal(hasEdge('loc_shopping_centre', 'loc_market_lane'), true);
  assert.equal(hasEdge('loc_shopping_centre', 'loc_downtown_rooftops'), true);
  assert.equal(hasEdge('loc_market_lane', 'loc_civic_precinct'), true);
  assert.equal(hasEdge('loc_market_lane', 'loc_downtown_rooftops'), true);

  // Physical route from Shopping Centre to Civic Boulevard resolves in 2 hops
  const route = calculatePhysicalAreaRoute('downtown_shopping_centre', 'downtown_civic_boulevard');
  assert.equal(route.reachable, true);
  assert.equal(route.hopCount, 2);

  // Discovery isolation: discovering town_centre alone does NOT reveal Shopping Centre or Civic Boulevard
  const snapTownOnly = buildWorldMapSnapshot(
    'town_centre',
    ['greens_living_room', 'greens_front_yard', 'neighbourhood_street', 'town_centre'],
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  assert.equal(
    snapTownOnly.locations.find((l) => l.def.id === 'loc_shopping_centre')?.discovered,
    false
  );
  assert.equal(
    snapTownOnly.locations.find((l) => l.def.id === 'loc_civic_precinct')?.discovered,
    false
  );
});

test('Update 2B — All six playable Free Roam characters traverse Shopping Centre mezzanines, Civic Boulevard slopes/terrace, bidirectional transitions, placeholders, and mid-route switching', () => {
  const roster = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;

  function stepUntil(
    state: ReturnType<typeof createExplorationState>,
    maxFrames: number,
    buildInput: (frame: number) => ReturnType<typeof makeInput>,
    predicate: () => boolean,
    label: string
  ) {
    for (let f = 0; f < maxFrames; f += 1) {
      stepExploration(state, buildInput(f), 1280, 720);
      assert.ok(Number.isFinite(state.player.x) && Number.isFinite(state.player.y), `${label}: finite pos`);
      const floorY = getFloorYAt(state.area, state.player.x);
      assert.ok(
        state.player.y <= floorY + 0.5,
        `${label}: clipped below terrain (y=${state.player.y} > floor=${floorY} at x=${state.player.x})`
      );
      if (predicate()) return f + 1;
    }
    assert.fail(
      `${label}: condition not reached within ${maxFrames} frames (area=${state.area.id}, x=${state.player.x.toFixed(1)}, y=${state.player.y.toFixed(1)}, grounded=${state.player.grounded}, standingOn=${state.player.standingOnId}, nearby=${state.nearbyInteractableId})`
    );
  }

  for (const fighterId of roster) {
    // 1. Start in Town Centre near Shopping Centre Archway -> enter Shopping Centre
    const state = createExplorationState('town_centre', 1280, 720, fighterId);
    state.player.x = 2635;
    state.player.y = 0;
    state.player.grounded = true;
    stepExploration(state, makeInput(), 1280, 720);
    assert.equal(state.nearbyInteractableId, 'arch_town_to_shopping_centre');
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_shopping_centre',
      `[${fighterId}] transition Town Centre -> Shopping Centre`
    );
    assert.equal(state.player.grounded, true);
    assert.equal(state.player.x, 210);

    // 2. Ascend Shopping Centre West Escalator Landing (y=-56) -> Level 1 Mezzanine (y=-112) -> Upper Step (y=-168) -> Level 2 Upper Mezzanine (y=-224) -> Skybridge
    stepUntil(
      state,
      140,
      () => makeInput({ right: true, sprint: true }),
      () => state.player.x >= 530 && state.player.grounded,
      `[${fighterId}] sprint to West Escalator Landing`
    );
    stepUntil(
      state,
      90,
      (f) => makeInput({ right: true, jump: f < 14, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'shopping_west_escalator_step',
      `[${fighterId}] single-jump onto shopping_west_escalator_step (y=-56)`
    );
    stepUntil(
      state,
      90,
      (f) => makeInput({ right: true, jump: f < 14, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'shopping_mezzanine_west',
      `[${fighterId}] single-jump onto shopping_mezzanine_west (y=-112)`
    );
    stepUntil(
      state,
      200,
      () => makeInput({ right: true, sprint: true }),
      () => state.player.x >= 1180 && state.player.grounded,
      `[${fighterId}] sprint along Level 1 Mezzanine to West Upper Escalator`
    );
    stepUntil(
      state,
      90,
      (f) => makeInput({ right: true, jump: f < 14, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'shopping_upper_step_west',
      `[${fighterId}] single-jump onto shopping_upper_step_west (y=-168)`
    );
    stepUntil(
      state,
      90,
      (f) => makeInput({ right: true, jump: f < 14, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'shopping_upper_mezzanine_west',
      `[${fighterId}] single-jump onto shopping_upper_mezzanine_west (y=-224)`
    );
    // Sprint to east edge of Level 2 West Gallery and hop 90px gap onto Central Skylight Skybridge
    stepUntil(
      state,
      180,
      () => makeInput({ right: true, sprint: true }),
      () => state.player.x >= 1860 && state.player.grounded,
      `[${fighterId}] sprint to edge of shopping_upper_mezzanine_west`
    );
    stepUntil(
      state,
      100,
      (f) => makeInput({ right: true, jump: f < 14, jumpPressed: f === 0 }),
      () => state.player.grounded && state.player.standingOnId === 'shopping_atrium_skybridge',
      `[${fighterId}] jump across 90px gap onto shopping_atrium_skybridge (y=-224)`
    );
    assert.equal(Math.round(state.player.y), -224);

    // 3. Continue east to Market Lane Service Gate (now live in Update 2C) and step into Market Lane & back
    stepUntil(
      state,
      540,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'shopping_rear_service_gate' && state.player.grounded,
      `[${fighterId}] traverse east to shopping_rear_service_gate`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_market_lane',
      `[${fighterId}] transition Shopping Centre -> Market Lane`
    );
    assert.equal(state.player.grounded, true);
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_shopping_centre',
      `[${fighterId}] return Market Lane -> Shopping Centre`
    );

    // 4. Return west across Shopping Centre to Town Centre
    stepUntil(
      state,
      780,
      () => makeInput({ left: true, sprint: true }),
      () => state.nearbyInteractableId === 'shopping_return_town_centre' && state.player.grounded,
      `[${fighterId}] sprint west to shopping_return_town_centre`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'town_centre',
      `[${fighterId}] transition Shopping Centre -> Town Centre`
    );
    assert.equal(state.player.x, 2635);
    assert.equal(state.player.grounded, true);

    // 5. Sprint east across Town Centre to Civic Boulevard Archway (x=3852) -> enter Civic Boulevard
    stepUntil(
      state,
      360,
      () => makeInput({ right: true, sprint: true }),
      () => state.nearbyInteractableId === 'arch_town_to_civic_boulevard' && state.player.grounded,
      `[${fighterId}] sprint east to arch_town_to_civic_boulevard`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_civic_boulevard',
      `[${fighterId}] transition Town Centre -> Civic Boulevard`
    );
    assert.equal(state.player.x, 210);
    assert.equal(state.player.grounded, true);

    // 6. Traverse full 4200px Civic Boulevard: climb 0.12 ramp onto Central Terrace (y=-60), enter Police Station & return, then enter Hospital Grounds & return
    stepUntil(
      state,
      540,
      () => makeInput({ right: true, sprint: true }),
      () =>
        state.nearbyInteractableId === 'civic_police_station_doors' &&
        state.player.grounded &&
        Math.abs(state.player.y - -60) < 0.5,
      `[${fighterId}] climb Civic Boulevard ramp onto Central Terrace (y=-60) to Police Station doors`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_police_station',
      `[${fighterId}] transition Civic Boulevard -> Police Station`
    );
    // Return right back out of Police Station onto Civic Boulevard terrace
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_civic_boulevard',
      `[${fighterId}] return Police Station -> Civic Boulevard`
    );

    stepUntil(
      state,
      480,
      () => makeInput({ right: true, sprint: true }),
      () =>
        state.nearbyInteractableId === 'civic_east_hospital_gate' &&
        state.player.grounded &&
        Math.abs(state.player.y) < 0.5,
      `[${fighterId}] descend Civic Boulevard east ramp to Hospital Grounds Gate (y=0)`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_hospital_grounds',
      `[${fighterId}] transition Civic Boulevard -> Hospital Grounds`
    );
    // Return right back out of Hospital Grounds to Civic Boulevard east gate
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'downtown_civic_boulevard',
      `[${fighterId}] return Hospital Grounds -> Civic Boulevard`
    );

    // 7. Return west across Civic Boulevard -> Town Centre (x=3852)
    stepUntil(
      state,
      860,
      () => makeInput({ left: true, sprint: true }),
      () => state.nearbyInteractableId === 'civic_return_town_centre' && state.player.grounded,
      `[${fighterId}] sprint west across Civic Boulevard to return archway`
    );
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    stepUntil(
      state,
      60,
      () => makeInput(),
      () => state.transition === null && state.area.id === 'town_centre',
      `[${fighterId}] transition Civic Boulevard -> Town Centre`
    );
    assert.equal(state.player.x, 3852);
    assert.equal(state.player.grounded, true);
    assert.equal(state.player.avatarId, fighterId);
  }

  // 8. Mid-route live six-character switching inside Shopping Centre & Civic Boulevard (sloped ramp/terrace)
  for (const cfg of [
    { areaId: 'downtown_shopping_centre' as const, startX: 1050, startY: -112 },
    { areaId: 'downtown_civic_boulevard' as const, startX: 1450, startY: -30 },
  ]) {
    const switchState = createExplorationState(cfg.areaId, 1280, 720, 'green');
    switchState.player.x = cfg.startX;
    switchState.player.y = cfg.startY;
    switchState.player.grounded = true;
    stepExploration(switchState, makeInput(), 1280, 720);

    const switchSeq = ['blue', 'black', 'orange', 'red', 'white', 'green'] as const;
    for (const nextFighter of switchSeq) {
      assert.equal(
        switchExplorationAvatar(switchState, nextFighter),
        true,
        `switchExplorationAvatar(${nextFighter}) must succeed in ${cfg.areaId}`
      );
      for (let f = 0; f < 45 && switchState.transition !== null; f += 1) {
        stepExploration(switchState, makeInput(), 1280, 720);
      }
      assert.equal(switchState.transition, null);
      assert.equal(switchState.player.avatarId, nextFighter);
      assert.equal(switchState.player.grounded, true);
      const beforeX = switchState.player.x;
      for (let i = 0; i < 12; i += 1) {
        stepExploration(switchState, makeInput({ right: true }), 1280, 720);
      }
      assert.ok(
        switchState.player.x > beforeX + 12,
        `${nextFighter} must move smoothly after mid-route switch in ${cfg.areaId}`
      );
      assert.equal(switchState.player.grounded, true);
    }
  }
});

// =============================================================================
// UPDATE 2B.1 — WORLD MAP DISCOVERY MASKING, DIALOGUE, MINIMAP & NAVIGATION
// =============================================================================

test('Update 2B.1 — World Map discovery masking hides undiscovered locations across 1, partial, and all-20 discovery states while preserving 20-location & 40-area totals', () => {
  // 1. Only starting location discovered (greens_living_room -> loc_greens_house)
  const snapOne = buildWorldMapSnapshot(
    'greens_living_room',
    ['greens_living_room'],
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  const maskedOne = buildMaskedWorldMapView(snapOne);
  assert.equal(maskedOne.totalLocations, 20);
  assert.equal(maskedOne.totalRegisteredAreas, 40);
  assert.equal(maskedOne.discoveredLocationCount, 1);
  assert.equal(maskedOne.undiscoveredLocationCount, 19);
  assert.deepEqual(
    maskedOne.visibleLocations.map((l) => l.def.id),
    ['loc_greens_house']
  );
  assert.equal(maskedOne.visibleLocationById['loc_shopping_centre'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_police_station'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_hospital_grounds'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_market_lane'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_downtown_rooftops'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_forest_deep_woods'], undefined);
  assert.equal(maskedOne.visibleLocationById['loc_turquoises_lab'], undefined);
  // Zero connections should leak when only 1 location is discovered
  assert.equal(maskedOne.visiblePhysicalConnections.length, 0);
  assert.equal(maskedOne.visibleBusConnections.length, 0);
  assert.equal(maskedOne.visibleCarConnections.length, 0);
  // Unvisited districts must mask their display label to "Uncharted Region"
  const unvisitedDistricts = maskedOne.districts.filter((d) => d.id !== 'home_oak_lane');
  assert.equal(unvisitedDistricts.length, 4);
  for (const dist of unvisitedDistricts) {
    assert.equal(dist.discovered, false);
    assert.equal(dist.displayLabel, 'Uncharted Region');
    assert.equal(dist.displayDescription, null);
  }
  const homeDist = maskedOne.districts.find((d) => d.id === 'home_oak_lane')!;
  assert.equal(homeDist.discovered, true);
  assert.equal(homeDist.displayLabel, "Oak Lane & Green's House");

  // Cannot mark an undiscovered location or current location as destination
  assert.equal(canSetWorldMapDestination(snapOne, 'loc_shopping_centre').allowed, false);
  assert.equal(canSetWorldMapDestination(snapOne, 'loc_greens_house').allowed, false);

  // 2. Partial discovery: Home, Oak Lane, Town Centre, Shopping Centre, Whispering Trailhead
  const partialAreas = [
    'greens_living_room',
    'neighbourhood_street',
    'town_centre',
    'downtown_shopping_centre',
    'forest_edge_trail',
  ] as const;
  const snapPartial = buildWorldMapSnapshot(
    'town_centre',
    partialAreas,
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  const maskedPartial = buildMaskedWorldMapView(snapPartial);
  assert.equal(maskedPartial.discoveredLocationCount, 5);
  assert.equal(maskedPartial.undiscoveredLocationCount, 15);
  assert.equal(maskedPartial.visibleLocations.length, 5);
  // Every visible physical connection must strictly connect two discovered locations
  const discoveredSet = new Set(maskedPartial.visibleLocations.map((l) => l.def.id));
  assert.ok(maskedPartial.visiblePhysicalConnections.length >= 3);
  for (const edge of maskedPartial.visiblePhysicalConnections) {
    assert.ok(discoveredSet.has(edge.fromLocationId));
    assert.ok(discoveredSet.has(edge.toLocationId));
  }
  // Unvisited districts (School Campus & Sandy Desert & Outskirts) remain masked
  assert.equal(
    maskedPartial.districts.find((d) => d.id === 'school_campus')!.displayLabel,
    'Uncharted Region'
  );
  assert.equal(
    maskedPartial.districts.find((d) => d.id === 'sandy_outskirts')!.displayLabel,
    'Uncharted Region'
  );
  // Discovered non-current location IS allowed as a destination
  assert.equal(canSetWorldMapDestination(snapPartial, 'loc_shopping_centre').allowed, true);
  assert.equal(canSetWorldMapDestination(snapPartial, 'loc_civic_precinct').allowed, false);

  // 3. All 40 areas / 20 locations discovered
  const allAreaIds = Object.keys(EXPLORATION_AREAS) as Array<keyof typeof EXPLORATION_AREAS>;
  const snapAll = buildWorldMapSnapshot(
    'downtown_civic_boulevard',
    allAreaIds,
    BUS_ROUTE_DESTINATIONS,
    FAST_TRAVEL_DESTINATIONS
  );
  const maskedAll = buildMaskedWorldMapView(snapAll);
  assert.equal(maskedAll.discoveredLocationCount, 20);
  assert.equal(maskedAll.undiscoveredLocationCount, 0);
  assert.equal(maskedAll.visibleLocations.length, 20);
  assert.equal(
    maskedAll.visiblePhysicalConnections.length,
    snapAll.physicalConnections.length
  );
  assert.ok(maskedAll.districts.every((d) => d.discovered && d.displayLabel !== 'Uncharted Region'));
});

test('Update 2B.1 — Destination persistence preserves StorySaveData v1 backward compatibility and sanitizes stale or undiscovered targets', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window?: unknown }).window = mockWindow;

  try {
    // Legacy save without activeDestinationLocationId loads cleanly with null destination
    saveStoryProgress({
      ...createDefaultStorySave(),
      discoveredAreaIds: ['greens_living_room', 'town_centre', 'downtown_shopping_centre'],
    });
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(state.activeDestinationLocationId, null);

    // Reject setting an undiscovered location
    assert.equal(setWorldMapDestination(state, 'loc_forest_pine_ridge'), false);
    assert.equal(state.activeDestinationLocationId, null);

    // Setting a discovered location succeeds and persists cleanly
    assert.equal(setWorldMapDestination(state, 'loc_shopping_centre'), true);
    assert.equal(state.activeDestinationLocationId, 'loc_shopping_centre');

    const loaded = loadStoryProgress();
    assert.equal(loaded.activeDestinationLocationId, 'loc_shopping_centre');

    // Re-hydrating ExplorationState restores persisted destination
    const reloaded = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(reloaded.activeDestinationLocationId, 'loc_shopping_centre');

    // Sanitizing stale/unknown/undiscovered destination returns null
    assert.equal(
      sanitizeActiveDestinationLocationId('loc_unknown_fake', ['town_centre']),
      null
    );
    assert.equal(
      sanitizeActiveDestinationLocationId('loc_civic_precinct', ['town_centre']),
      null
    );
    assert.equal(
      sanitizeActiveDestinationLocationId('loc_town_centre', ['town_centre'], 'town_centre'),
      null
    );

    // Replacing and clearing destination persists cleanly
    assert.equal(setWorldMapDestination(reloaded, 'loc_town_centre'), true);
    assert.equal(loadStoryProgress().activeDestinationLocationId, 'loc_town_centre');
    assert.equal(clearWorldMapDestination(reloaded), true);
    assert.equal(reloaded.activeDestinationLocationId, null);
    assert.equal(loadStoryProgress().activeDestinationLocationId, undefined);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Update 2B.1 — Intentional E-to-interact dialogue covers all 16 locations (>=2 each), zero automatic triggers, face-to-face speakers only, and Playable-vs-NPC visual metadata', () => {
  // 1. Authoritative 6 playable roster strictly preserved (no Cyan/Rose/other NPCs promoted)
  assert.deepEqual(
    PLAYABLE_EXPLORATION_FIGHTERS.map((f) => f.id),
    ['green', 'blue', 'black', 'orange', 'red', 'white']
  );

  // 2. Every one of the 16 World Map locations has at least 2 distinct canon E-interact exchanges
  for (const loc of WORLD_MAP_LOCATIONS) {
    const convs = getInteractiveDialoguesForLocation(loc.id);
    assert.ok(
      convs.length >= 2,
      `Expected >= 2 distinct E-interact conversations for ${loc.id} (${loc.name}), found ${convs.length}`
    );
  }

  // 3. Every character in LOCATION_CHARACTER_DIALOGUE_CATALOG is a registered canon Colourite
  //    and every beat uses strictly 'npc' or 'player' (no absent/radio speakers)
  const canonSpeakerSet = new Set(ALL_COLOURITE_IDS);
  const representedPlayable = new Set<string>();
  const representedNpcs = new Set<string>();
  for (const entry of LOCATION_CHARACTER_DIALOGUE_CATALOG) {
    assert.ok(canonSpeakerSet.has(entry.npcId), `NPC ${entry.npcId} must be a canon Colourite`);
    assert.ok(entry.beats.length >= 1, `Conversation ${entry.id} must have beats`);
    if (COLOURITE_CAST[entry.npcId].playableFighterId) {
      representedPlayable.add(entry.npcId);
    } else {
      representedNpcs.add(entry.npcId);
    }
    for (const beat of entry.beats) {
      assert.ok(beat.speaker === 'npc' || beat.speaker === 'player');
      assert.ok(beat.text.trim().length > 0);
    }
  }
  assert.equal(representedPlayable.size, 6, 'All 6 playable characters must have interactive location dialogue');
  assert.ok(representedNpcs.size >= 9, `Expected broad canon NPC representation, got ${representedNpcs.size}`);

  // 4. ZERO automatic dialogue on area entry, standing idle, approaching, or walking away!
  const houseState = createExplorationState('greens_living_room', 1280, 720, 'green');
  const blueNpc = houseState.npcs.find((n) => n.id === 'blue');
  assert.ok(blueNpc, 'Blue should be physically present in greens_living_room');

  // Run 120 frames after entering area -> NO dialogue opens automatically
  for (let i = 0; i < 120; i += 1) {
    stepExploration(houseState, makeInput(), 1280, 720);
  }
  assert.equal(houseState.activeDialogue, null, 'Entering an area with another character must NEVER start dialogue automatically');

  // Approach Blue -> interaction prompt appears, still NO automatic dialogue
  houseState.player.x = blueNpc.x - 36;
  houseState.player.y = blueNpc.y;
  for (let i = 0; i < 30; i += 1) {
    stepExploration(houseState, makeInput(), 1280, 720);
  }
  assert.equal(houseState.activeDialogue, null, 'Approaching a character must NOT start dialogue automatically');
  const blueHud = buildExplorationHudSnapshot(houseState);
  assert.equal(blueHud.nearbyInteractable?.isNpc, true);
  assert.equal(blueHud.nearbyInteractable?.isPlayableNpc, true);
  assert.equal(blueHud.nearbyInteractable?.secondaryHint, 'Playable · Switch / Spar');

  // Walk away without pressing E -> prompt disappears, NO conversation starts
  houseState.player.x = blueNpc.x - 340;
  for (let i = 0; i < 30; i += 1) {
    stepExploration(houseState, makeInput(), 1280, 720);
  }
  assert.equal(houseState.activeDialogue, null, 'Walking away without pressing E must NEVER start dialogue');
  assert.equal(buildExplorationHudSnapshot(houseState).nearbyInteractable?.isNpc ?? false, false);

  // Return to Blue and intentionally press E -> proper face-to-face dialogue opens!
  houseState.player.x = blueNpc.x - 36;
  stepExploration(houseState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(houseState), true, 'Pressing E near Blue must open dialogue');
  const blueDlg = buildExplorationHudSnapshot(houseState).activeDialogue;
  assert.ok(blueDlg, 'Active dialogue should open on E press');
  assert.equal(blueDlg.npcId, 'blue');
  assert.ok(
    blueDlg.lines.every(
      (l) => l.speakerId === 'blue' || l.speakerId === 'green'
    ),
    'All speakers in dialogue must be physically present (only Blue or Green)'
  );
  assert.ok(
    blueDlg.lines.some((l) => l.text.toLowerCase().includes('guidelines')),
    'Should deliver Update 2B.1 location-specific Green+Blue dialogue'
  );
  closeActiveDialogue(houseState);

  // 5. Same E-only & Playable-vs-NPC check for non-playable NPC Cyan in school_grounds
  const yardState = createExplorationState('school_grounds', 1280, 720, 'orange');
  // Complete Cyan's optional Update 2D.3 errand (and mark his Phase 4 errand memory heard) so his standard Update 2B.1 Brick Yard exchange is active
  yardState.explorationProgress = {
    ...yardState.explorationProgress,
    errandProgress: {
      ...yardState.explorationProgress.errandProgress,
      errand_cyan_gear: { stage: 2, completed: true, flags: [] },
    },
    npcMemories: {
      ...yardState.explorationProgress.npcMemories,
      cyan: {
        talkCount: 1,
        lastTalkDay: 1,
        metAreaIds: ['school_grounds'],
        mentionedMemoryIds: ['mem_errand_cyan_gear'],
      },
    },
  };
  const cyanNpc = yardState.npcs.find((n) => n.id === 'cyan');
  assert.ok(cyanNpc, 'Cyan must be physically present in school_grounds');
  for (let i = 0; i < 60; i += 1) stepExploration(yardState, makeInput(), 1280, 720);
  assert.equal(yardState.activeDialogue, null, 'Entering school_grounds must not trigger automatic dialogue');

  yardState.player.x = cyanNpc.x - 40;
  yardState.player.y = cyanNpc.y;
  stepExploration(yardState, makeInput(), 1280, 720);
  assert.equal(yardState.activeDialogue, null);
  const cyanHud = buildExplorationHudSnapshot(yardState);
  assert.equal(cyanHud.nearbyInteractable?.isNpc, true);
  assert.equal(cyanHud.nearbyInteractable?.isPlayableNpc, false, 'Cyan must remain marked as NPC, never playable');
  assert.equal(cyanHud.nearbyInteractable?.secondaryHint, 'NPC');

  // Press E -> Orange & Cyan face-to-face Brick Yard race exchange
  assert.equal(triggerActiveInteraction(yardState), true);
  const cyanDlg = buildExplorationHudSnapshot(yardState).activeDialogue;
  assert.ok(cyanDlg);
  assert.equal(cyanDlg.npcId, 'cyan');
  assert.equal(cyanDlg.canSwap, false);
  assert.equal(cyanDlg.canSpar, false);
  assert.ok(
    cyanDlg.lines.every(
      (l) => l.speakerId === 'cyan' || l.speakerId === 'orange'
    )
  );
  assert.ok(
    cyanDlg.lines.some((l) => l.text.toLowerCase().includes('wall-kicking'))
  );

  // 6. Verify Shopping Centre & Forest location-specific interactive exchanges via resolveNpcDialogueLines
  const mallBlackLines = resolveNpcDialogueLines('black', 'green', 'downtown_shopping_centre');
  assert.ok(mallBlackLines.some((l) => l.text.toLowerCase().includes('washing up')));
  assert.ok(mallBlackLines.some((l) => l.speakerId === 'green' && l.text.toLowerCase().includes('mugs')));
  const mallOrangeLines = resolveNpcDialogueLines('orange', 'green', 'downtown_shopping_centre');
  assert.ok(mallOrangeLines.some((l) => l.text.toLowerCase().includes('dragon')));
  const forestBlueLines = resolveNpcDialogueLines('blue', 'green', 'forest_deep_woods');
  assert.ok(forestBlueLines.some((l) => l.text.toLowerCase().includes('moss-covered stump')));
  // Verify openNpcDialogue rejects characters not physically present in the area
  assert.equal(openNpcDialogue(yardState, 'turquoise'), false);
});

test('Natural Location-Aware Dialogue — zero gameplay/UI/mechanics narration and distinct playable character voices', () => {
  const forbiddenMechanicsOrTourGuideRegex =
    /\b(minimap|world map|press e|tag me in|switch me in|double-jump|gantry winch|crane switch|bridge winch|dry-root barricade|remain sealed|sealed for the moment|sealed off for now|closed off for now|doors are closed|parkour route|inspect the case board|check the case board|have you inspected the precinct)\b/i;

  for (const entry of LOCATION_CHARACTER_DIALOGUE_CATALOG) {
    for (const beat of entry.beats) {
      assert.equal(
        forbiddenMechanicsOrTourGuideRegex.test(beat.text),
        false,
        `Dialogue ${entry.id} contains mechanics/tour-guide phrasing: "${beat.text}"`
      );
      if (beat.avatarOverrides) {
        for (const [avatarId, ov] of Object.entries(beat.avatarOverrides)) {
          if (!ov) continue;
          assert.equal(
            forbiddenMechanicsOrTourGuideRegex.test(ov.text),
            false,
            `Dialogue ${entry.id} (${avatarId} override) contains mechanics/tour-guide phrasing: "${ov.text}"`
          );
        }
      }
    }
  }

  // Verify fallback location-aware exchanges across Downtown & Forest also avoid tour-guide/UI phrasing
  const fallbackCheckAreas = [
    'downtown_shopping_centre',
    'downtown_civic_boulevard',
    'downtown_police_station',
    'downtown_hospital_grounds',
    'downtown_hospital_reception',
    'downtown_market_lane',
    'downtown_rooftops',
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_hollow_grotto',
    'forest_sunlit_glade',
    'forest_pine_ridge',
  ] as const;
  const playables = ['green', 'blue', 'black', 'orange', 'red', 'white'] as const;
  for (const areaId of fallbackCheckAreas) {
    for (const npcId of playables) {
      const activeAvatar = npcId === 'green' ? 'blue' : 'green';
      const lines = resolveNpcDialogueLines(npcId, activeAvatar, areaId);
      for (const l of lines) {
        assert.equal(
          forbiddenMechanicsOrTourGuideRegex.test(l.text),
          false,
          `Resolved line in ${areaId} (${npcId} + ${activeAvatar}) contains mechanics/tour-guide phrasing: "${l.text}"`
        );
      }
    }
  }

  // Verify avatar-distinct replies on Downtown Rooftops (Black + Green vs Orange vs Red)
  const roofGreen = resolveNpcDialogueLines('black', 'green', 'downtown_rooftops');
  const roofOrange = resolveNpcDialogueLines('black', 'orange', 'downtown_rooftops');
  const roofRed = resolveNpcDialogueLines('black', 'red', 'downtown_rooftops');
  assert.notEqual(roofGreen[1]?.text, roofOrange[1]?.text);
  assert.notEqual(roofGreen[1]?.text, roofRed[1]?.text);
  assert.notEqual(roofOrange[2]?.text, roofGreen[2]?.text);
  assert.ok(roofOrange[1]?.text.toLowerCase().includes('standing right here'));

  // Verify avatar-distinct replies at Police Station (Blue + Green vs Red vs Orange)
  const policeGreen = resolveNpcDialogueLines('blue', 'green', 'downtown_police_station');
  const policeRed = resolveNpcDialogueLines('blue', 'red', 'downtown_police_station');
  const policeOrange = resolveNpcDialogueLines('blue', 'orange', 'downtown_police_station');
  assert.notEqual(policeGreen[1]?.text, policeRed[1]?.text);
  assert.notEqual(policeRed[1]?.text, policeOrange[1]?.text);
});

test('Update 2B.1 — Live 2D minimap geometry & multi-area navigation respect live connections, exclude placeholders/barricades, update across transitions, and detect arrival', () => {
  const allAreaIds = Object.keys(EXPLORATION_AREAS) as Array<keyof typeof EXPLORATION_AREAS>;

  // 1. Civic Boulevard minimap geometry exposes all 4 open connections (Town Centre, Market Lane, Police Station, Hospital Grounds)
  const civicState = createExplorationState('downtown_civic_boulevard', 1280, 720, 'green');
  civicState.discoveredAreaIds = [...allAreaIds];
  const civicGeom = collectMinimapAreaGeometry(civicState);
  assert.ok(
    civicGeom.accessibleExits.some((e) => e.toAreaId === 'town_centre') &&
      civicGeom.accessibleExits.some((e) => e.toAreaId === 'downtown_market_lane') &&
      civicGeom.accessibleExits.some((e) => e.toAreaId === 'downtown_police_station') &&
      civicGeom.accessibleExits.some((e) => e.toAreaId === 'downtown_hospital_grounds'),
    'Civic Boulevard accessible exits must include Town Centre, Market Lane, Police Station, and Hospital Grounds'
  );
  assert.equal(civicGeom.blockedExits.length, 0);
  // Sealed placeholders in other areas (e.g. school_hallway east stairwell) stay in blockedExits only
  const hallState = createExplorationState('school_hallway', 1280, 720, 'green');
  const hallGeom = collectMinimapAreaGeometry(hallState);
  assert.equal(
    hallGeom.accessibleExits.some((e) => e.id === 'east_stairwell_locked'),
    false,
    'Sealed exit_placeholder doors must NEVER appear as accessible minimap exits'
  );
  assert.ok(hallGeom.blockedExits.some((e) => e.id === 'east_stairwell_locked'));

  // 2. Multi-area navigation: Oak Lane -> Town Centre -> Civic Boulevard
  const navState = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  navState.discoveredAreaIds = [...allAreaIds];
  assert.equal(setWorldMapDestination(navState, 'loc_civic_precinct', false), true);

  const navStart = computeMinimapNavigationState(navState);
  assert.equal(navStart.summary?.status, 'routing');
  assert.equal(navStart.summary?.nextAreaId, 'town_centre');
  assert.equal(navStart.summary?.hopCount, 2);
  assert.ok(navStart.waypoints.length >= 2);

  // Character switch preserves active destination cleanly even across areas
  assert.equal(switchExplorationAvatar(navState, 'blue'), true);
  for (let i = 0; i < 45 && navState.transition !== null; i += 1) {
    stepExploration(navState, makeInput(), 1280, 720);
  }
  assert.equal(navState.activeDestinationLocationId, 'loc_civic_precinct');
  // Switch back to Green on Oak Lane and continue the journey
  assert.equal(switchExplorationAvatar(navState, 'green'), true);
  for (let i = 0; i < 45 && navState.transition !== null; i += 1) {
    stepExploration(navState, makeInput(), 1280, 720);
  }
  assert.equal(navState.area.id, 'neighbourhood_street');
  assert.equal(navState.activeDestinationLocationId, 'loc_civic_precinct');

  // Transition into Town Centre -> route updates automatically to 1 remaining hop -> Civic Boulevard
  const toTown = navState.area.interactables.find((o) => o.targetAreaId === 'town_centre');
  assert.ok(toTown);
  navState.player.x = toTown.x;
  stepExploration(navState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(navState), true);
  for (let i = 0; i < 55; i += 1) stepExploration(navState, makeInput(), 1280, 720);
  assert.equal(navState.area.id, 'town_centre');

  const navMid = computeMinimapNavigationState(navState);
  assert.equal(navMid.summary?.status, 'routing');
  assert.equal(navMid.summary?.hopCount, 1);
  assert.equal(navMid.summary?.nextAreaId, 'downtown_civic_boulevard');

  // Transition into Civic Boulevard -> automatically recognizes arrival, clears destination, shows arrival notice
  const toCivic = navState.area.interactables.find(
    (o) => o.targetAreaId === 'downtown_civic_boulevard'
  );
  assert.ok(toCivic);
  navState.player.x = toCivic.x;
  stepExploration(navState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(navState), true);
  for (let i = 0; i < 55; i += 1) stepExploration(navState, makeInput(), 1280, 720);
  assert.equal(navState.area.id, 'downtown_civic_boulevard');
  assert.equal(navState.activeDestinationLocationId, null);
  assert.equal(navState.navigationArrivalNotice?.locationId, 'loc_civic_precinct');

  // 3. Locked barricade honesty: from forest_creek_crossing with unbroken dry_root_barricade,
  // route to loc_forest_deep_woods MUST NOT route through the locked dry_root_barricade!
  const creekState = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
  creekState.discoveredAreaIds = [...allAreaIds];
  assert.equal(setWorldMapDestination(creekState, 'loc_forest_deep_woods', false), true);
  const creekNavLocked = computeMinimapNavigationState(creekState);
  assert.notEqual(
    creekNavLocked.targetExitId,
    'creek_east_deep_woods',
    'Minimap navigation must NOT route through unbroken dry_root_barricade'
  );
  // Once barricade is broken, direct east exit immediately becomes the shortest route!
  creekState.persistedBrokenSetPieces['forest_creek_crossing:dry_root_barricade'] = true;
  const creekNavOpen = computeMinimapNavigationState(creekState);
  assert.equal(creekNavOpen.summary?.status, 'routing');
  assert.equal(creekNavOpen.summary?.hopCount, 1);
  assert.equal(creekNavOpen.summary?.nextAreaId, 'forest_deep_woods');

  // 4. Platform-aware in-area waypoints in Shopping Centre (climbing from ground to elevated target)
  const mallArea = getExplorationArea('downtown_shopping_centre');
  const elevatedWaypoints = buildInAreaWaypoints(mallArea, 620, 0, 1960, -224, mallArea.solids);
  assert.ok(
    elevatedWaypoints.length >= 3,
    `Expected platform-aware stepping waypoints when routing to Level 2 skybridge, got ${elevatedWaypoints.length}`
  );
  assert.ok(
    elevatedWaypoints.slice(1, -1).some((pt) => pt.y < -40 && pt.y > -224),
    'Intermediate waypoints must step via real mezzanine/escalator elevation levels'
  );
});

test('Update 2C — Market Lane & Downtown Rooftops terrain contiguity, slope budgets, vertical clearance, and Update 2D.1 civic links', () => {
  const marketArea = getExplorationArea('downtown_market_lane');
  const roofArea = getExplorationArea('downtown_rooftops');

  // 1. World Registry & Map Totals (40 areas, 20 map locations, 10 Downtown pins, 5 districts)
  assert.equal(Object.keys(EXPLORATION_AREAS).length, 40);
  assert.equal(WORLD_MAP_LOCATIONS.length, 20);
  assert.equal(WORLD_MAP_DISTRICTS.length, 5);
  const downtownPins = WORLD_MAP_LOCATIONS.filter((loc) => loc.districtId === 'town_centre');
  assert.equal(downtownPins.length, 10);
  assert.ok(downtownPins.some((loc) => loc.id === 'loc_market_lane' && loc.icon === 'market'));
  assert.ok(
    downtownPins.some((loc) => loc.id === 'loc_downtown_rooftops' && loc.icon === 'rooftops')
  );
  assert.ok(downtownPins.some((loc) => loc.id === 'loc_police_station' && loc.icon === 'police'));
  assert.ok(
    downtownPins.some((loc) => loc.id === 'loc_hospital_grounds' && loc.icon === 'hospital')
  );

  // Check pairwise World Map pin spacing across all 20 locations (>= 64px apart so zero overlaps)
  for (let i = 0; i < WORLD_MAP_LOCATIONS.length; i += 1) {
    for (let j = i + 1; j < WORLD_MAP_LOCATIONS.length; j += 1) {
      const a = WORLD_MAP_LOCATIONS[i];
      const b = WORLD_MAP_LOCATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(
        dist >= 64,
        `World Map pins ${a.id} and ${b.id} are too close (${dist.toFixed(1)}px)`
      );
    }
  }

  // 2. Contiguous groundProfile and strict slope budgets
  const checkTerrain = (area: typeof marketArea, maxSlope: number) => {
    const segs = area.groundProfile ?? [];
    assert.ok(segs.length >= 4, `${area.id} must define a multi-segment groundProfile`);
    assert.equal(segs[0].x1, 0, `${area.id} groundProfile must start at x=0`);
    assert.equal(
      segs[segs.length - 1].x2,
      area.worldWidth,
      `${area.id} groundProfile must end at worldWidth (${area.worldWidth})`
    );
    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      assert.ok(s.x2 > s.x1, `${area.id} segment ${i} must advance in x`);
      const slope = Math.abs(s.y2 - s.y1) / (s.x2 - s.x1);
      assert.ok(
        slope <= maxSlope + 1e-6,
        `${area.id} segment ${i} slope ${slope.toFixed(3)} exceeds ${maxSlope}`
      );
      if (i > 0) {
        assert.equal(s.x1, segs[i - 1].x2, `${area.id} segments ${i - 1}->${i} x must meet`);
        assert.equal(s.y1, segs[i - 1].y2, `${area.id} segments ${i - 1}->${i} y must meet`);
      }
    }
    // Verify standing headroom >= 190px above every platform up to ceilingY
    for (const solid of area.solids) {
      if (solid.type !== 'platform') continue;
      const clearance = solid.y - area.ceilingY;
      assert.ok(
        clearance >= 190,
        `${area.id} platform ${solid.id} clearance ${clearance}px < 190px`
      );
    }
    assert.ok(area.cameraBounds && area.cameraBounds.minY <= -400);
  };

  checkTerrain(marketArea, 0.15);
  checkTerrain(roofArea, 0.25);

  // 3. Update 2D.1 Civic links open Police Station & Hospital Grounds cleanly
  const civicArea = getExplorationArea('downtown_civic_boulevard');
  const policeDoor = civicArea.interactables.find((o) => o.id === 'civic_police_station_doors');
  const hospitalGate = civicArea.interactables.find((o) => o.id === 'civic_east_hospital_gate');
  assert.equal(policeDoor?.actionKind, 'transition');
  assert.equal(hospitalGate?.actionKind, 'transition');
  assert.equal(policeDoor?.targetAreaId, 'downtown_police_station');
  assert.equal(hospitalGate?.targetAreaId, 'downtown_hospital_grounds');
});

test('Update 2C — All 6 playable characters traverse Market Lane, Downtown Rooftops parkour, interactive relays, and full Downtown loop', () => {
  const roster: FighterId[] = ['green', 'blue', 'black', 'orange', 'red', 'white'];
  const marketArea = getExplorationArea('downtown_market_lane');
  const roofArea = getExplorationArea('downtown_rooftops');

  // Helper: verify single-jump reach between two platform heights / ground for every character
  const maxSingleJumpFor = (fighterId: FighterId): number => {
    const st = createExplorationState('downtown_market_lane', 1280, 720, fighterId);
    st.player.x = 240;
    st.player.y = 0;
    st.player.vy = 0;
    st.player.grounded = true;
    let peakRise = 0;
    for (let f = 0; f < 40; f += 1) {
      stepExploration(st, makeInput({ jumpPressed: f === 0, jump: f < 16 }), 1280, 720);
      peakRise = Math.max(peakRise, -st.player.y);
    }
    return peakRise;
  };

  const marketClimbSteps: Array<[string, number]> = [
    ['ground->west_crates', 68],
    ['west_crates->produce_awning', 80],
    ['produce_awning->noodle_awning', 20],
    ['noodle_awning->lantern_truss', 68],
    ['ground->east_crates', 64],
    ['east_crates->fire_escape_1', 80],
    ['fire_escape_1->fire_escape_2', 80],
    ['fire_escape_2->fire_escape_3', 68],
    ['fire_escape_3->rooftop_landing', 60],
  ];

  const roofClimbSteps: Array<[string, number]> = [
    ['ground->west_vent', 76],
    ['west_vent->skylight_catwalk_west', 80],
    ['skylight_catwalk_west->skylight_crown', 72],
    ['ground->west_hvac', 76],
    ['west_hvac->water_tower_1', 80],
    ['water_tower_1->water_tower_2', 80],
    ['water_tower_2->water_tower_deck', 84],
    ['penthouse_ledge->billboard_gantry', 88],
  ];

  for (const fighterId of roster) {
    const peakJump = maxSingleJumpFor(fighterId);
    for (const [label, stepHeight] of [...marketClimbSteps, ...roofClimbSteps]) {
      assert.ok(
        peakJump >= stepHeight + 8,
        `${fighterId} jump height (${peakJump.toFixed(1)}px) must clear ${label} (${stepHeight}px) with margin`
      );
    }

    // 1. Activate Market Lane Delivery Gantry Relay -> activates market_gantry_catwalk & persists
    const st = createExplorationState('downtown_market_lane', 1280, 720, fighterId);
    const gantryRelay = marketArea.setPieces?.find((sp) => sp.id === 'market_gantry_relay');
    assert.ok(gantryRelay);
    const gantryRuntimeBefore = st.setPieces.find((sp) => sp.id === 'market_gantry_relay');
    assert.equal(gantryRuntimeBefore?.relayStatus, 'idle');
    st.player.x = gantryRelay.x;
    st.player.y = gantryRelay.y;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(st.nearbySetPieceId, 'market_gantry_relay');
    assert.equal(triggerActiveInteraction(st), true, `${fighterId} must trigger market_gantry_relay`);
    assert.equal(st.persistedRelayStates['downtown_market_lane:market_gantry_relay'], true);
    assert.equal(
      st.setPieces.find((sp) => sp.id === 'market_gantry_relay')?.relayStatus,
      'active',
      'Overhead Delivery Gantry relay must activate cleanly'
    );

    // 2. Transition up East Fire Escape (y = -352) -> Downtown Rooftops (x = 3960, y = -12)
    st.player.x = 3480;
    st.player.y = -352;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(
      st.nearbyInteractableId,
      'market_to_rooftops_ladder',
      `${fighterId} must see market_to_rooftops_ladder on rooftop landing`
    );
    assert.equal(triggerActiveInteraction(st), true);
    for (let i = 0; i < 60 && st.transition !== null; i += 1) {
      stepExploration(st, makeInput(), 1280, 720);
    }
    assert.equal(st.area.id, 'downtown_rooftops');

    // 3. Activate Downtown Rooftops Express Crane Relay -> activates roof_crane_catwalk
    const craneRelay = roofArea.setPieces?.find((sp) => sp.id === 'rooftops_crane_relay');
    assert.ok(craneRelay);
    assert.equal(st.setPieces.find((sp) => sp.id === 'rooftops_crane_relay')?.relayStatus, 'idle');
    st.player.x = craneRelay.x;
    st.player.y = craneRelay.y;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(st.nearbySetPieceId, 'rooftops_crane_relay');
    assert.equal(triggerActiveInteraction(st), true, `${fighterId} must trigger rooftops_crane_relay`);
    assert.equal(st.persistedRelayStates['downtown_rooftops:rooftops_crane_relay'], true);
    assert.equal(st.setPieces.find((sp) => sp.id === 'rooftops_crane_relay')?.relayStatus, 'active');

    // 4. Drop through Mall Skylight Hatch -> Shopping Centre East Upper Gallery (y = -224)
    st.player.x = 230;
    st.player.y = 0;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(st.nearbyInteractableId, 'rooftops_to_shopping_hatch');
    assert.equal(triggerActiveInteraction(st), true);
    for (let i = 0; i < 60 && st.transition !== null; i += 1) {
      stepExploration(st, makeInput(), 1280, 720);
    }
    assert.equal(st.area.id, 'downtown_shopping_centre');
    assert.ok(
      Math.abs(st.player.y - -224) <= 6,
      `${fighterId} must land cleanly on Shopping Centre Level 2 mezzanine (y=-224), got y=${st.player.y}`
    );

    // 5. Return via Shopping Centre Rear Service Gate -> Market Lane -> Civic Boulevard
    st.player.x = 3590;
    st.player.y = 0;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(st.nearbyInteractableId, 'shopping_rear_service_gate');
    assert.equal(triggerActiveInteraction(st), true);
    for (let i = 0; i < 60 && st.transition !== null; i += 1) {
      stepExploration(st, makeInput(), 1280, 720);
    }
    assert.equal(st.area.id, 'downtown_market_lane');

    st.player.x = 2020;
    st.player.y = -48;
    st.player.vy = 0;
    st.player.grounded = true;
    stepExploration(st, makeInput(), 1280, 720);
    assert.equal(st.nearbyInteractableId, 'market_to_civic_arch');
    assert.equal(triggerActiveInteraction(st), true);
    for (let i = 0; i < 60 && st.transition !== null; i += 1) {
      stepExploration(st, makeInput(), 1280, 720);
    }
    assert.equal(st.area.id, 'downtown_civic_boulevard');
  }
});

test('Update 2C — Parked playable character cross-district roaming respects discovery, roster lock, story locks, and room sync', () => {
  // 1. Strictly 6 playable characters and all hangouts resolve to valid areas
  assert.deepEqual([...PLAYABLE_ROAMING_FIGHTER_IDS], [
    'green',
    'blue',
    'black',
    'orange',
    'red',
    'white',
  ]);
  assert.ok(PLAYABLE_ROAMING_HANGOUTS.length >= 16);
  for (const h of PLAYABLE_ROAMING_HANGOUTS) {
    const area = getExplorationArea(h.areaId);
    assert.ok(h.x > area.wallThickness && h.x < area.worldWidth - area.wallThickness);
  }

  // 2. Discovered-only constraint: when only 2 areas are discovered, roaming NEVER leaks into undiscovered areas
  const limitedState = createExplorationState('town_centre', 1280, 720, 'green');
  limitedState.discoveredAreaIds = ['town_centre', 'downtown_market_lane'];
  const beforeActive = { ...limitedState.characterLocations.green };
  // Lock Blue via continuity to verify protected characters never move
  limitedState.characterContinuity.blue = {
    id: 'blue',
    areaId: 'greens_living_room',
    x: 640,
    y: 0,
    facing: 1,
    mode: 'waiting',
    targetX: null,
    mood: 'neutral',
    storyPinned: true,
  };
  const beforeBlue = { ...limitedState.characterLocations.blue };

  const res = relocateParkedPlayableCharacters(limitedState, {
    maxRelocations: 2,
    rng: () => 0.25,
  });
  assert.ok(res.movedCharacterIds.length >= 1, 'Expected at least 1 parked character to relocate');
  assert.equal(res.movedCharacterIds.includes('green'), false, 'Active avatar must never move');
  assert.equal(
    res.movedCharacterIds.includes('blue'),
    false,
    'Character locked in characterContinuity must never move'
  );
  assert.deepEqual(limitedState.characterLocations.green, beforeActive);
  assert.deepEqual(limitedState.characterLocations.blue, beforeBlue);

  const allowedAreas = new Set<AreaId>(['town_centre', 'downtown_market_lane']);
  for (const movedId of res.movedCharacterIds) {
    assert.ok(
      allowedAreas.has(limitedState.characterLocations[movedId].areaId),
      `Moved character ${movedId} entered undiscovered area ${limitedState.characterLocations[movedId].areaId}`
    );
  }

  // 3. No stacking on the same (areaId, x) within 96px across multiple relocations
  const wideState = createExplorationState('downtown_market_lane', 1280, 720, 'green');
  wideState.discoveredAreaIds = [
    'greens_living_room',
    'neighbourhood_street',
    'forest_edge_trail',
    'school_grounds',
    'town_centre',
    'downtown_shopping_centre',
    'downtown_civic_boulevard',
    'downtown_market_lane',
    'downtown_rooftops',
  ];
  for (let step = 0; step < 6; step += 1) {
    relocateParkedPlayableCharacters(wideState, { maxRelocations: 2 });
  }
  const parkedIds = PLAYABLE_ROAMING_FIGHTER_IDS.filter((id) => id !== 'green');
  for (let i = 0; i < parkedIds.length; i += 1) {
    for (let j = i + 1; j < parkedIds.length; j += 1) {
      const locA = wideState.characterLocations[parkedIds[i]];
      const locB = wideState.characterLocations[parkedIds[j]];
      if (locA.areaId === locB.areaId) {
        assert.ok(
          Math.abs(locA.x - locB.x) >= 96,
          `Parked characters ${parkedIds[i]} and ${parkedIds[j]} stacked at x=${locA.x}/${locB.x} in ${locA.areaId}`
        );
      }
    }
  }

  // 4. Active story scene blocks roaming completely
  const sceneState = createExplorationState('downtown_market_lane', 1280, 720, 'green');
  sceneState.discoveredAreaIds = [...wideState.discoveredAreaIds];
  sceneState.story.activeScene = {
    missionId: 'ep01_m1_meet_the_squad',
    sceneId: 'mock_scene',
    stepIndex: 0,
    elapsedFrames: 0,
    steps: [],
  } as unknown as NonNullable<typeof sceneState.story.activeScene>;
  const sceneRes = relocateParkedPlayableCharacters(sceneState, { maxRelocations: 2 });
  assert.equal(sceneRes.movedCharacterIds.length, 0);

  // 5. Real Free Roam transition into Market Lane moves a parked character AND spawns them physically in state.npcs
  const liveState = createExplorationState('downtown_shopping_centre', 1280, 720, 'green');
  liveState.discoveredAreaIds = [
    'town_centre',
    'downtown_shopping_centre',
    'downtown_market_lane',
    'downtown_rooftops',
  ];
  // Park everyone away from Market Lane initially
  for (const id of parkedIds) {
    liveState.characterLocations[id] = {
      areaId: 'town_centre',
      x: 400 + parkedIds.indexOf(id) * 180,
      y: 0,
      facing: 1,
    };
  }
  liveState.player.x = 3590;
  liveState.player.y = 0;
  stepExploration(liveState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(liveState), true);
  for (let i = 0; i < 60 && liveState.transition !== null; i += 1) {
    stepExploration(liveState, makeInput(), 1280, 720);
  }
  assert.equal(liveState.area.id, 'downtown_market_lane');
  const parkedInMarket = parkedIds.filter(
    (id) => liveState.characterLocations[id].areaId === 'downtown_market_lane'
  );
  assert.ok(
    parkedInMarket.length >= 1,
    'Entering discovered Market Lane should bias a parked playable character to roam there'
  );
  for (const id of parkedInMarket) {
    assert.ok(
      liveState.npcs.some((npc) => npc.id === id),
      `Relocated playable character ${id} must be physically spawned in state.npcs`
    );
  }
});

test('Update 2C — Minimap zoom modes, exit short labels, and intentional E-only dialogues for Market Lane & Rooftops', () => {
  // 1. Minimap zoom window math (Close = 1340px, Wide = 2450px, clamped cleanly to worldWidth)
  assert.equal(MINIMAP_ZOOM_WINDOW_WIDTH.close, 1340);
  assert.equal(MINIMAP_ZOOM_WINDOW_WIDTH.wide, 2450);

  const closeWin = computeMinimapWindowBounds(3800, 1900, 'close');
  const wideWin = computeMinimapWindowBounds(3800, 1900, 'wide');
  assert.equal(closeWin.windowWidth, 1340);
  assert.equal(wideWin.windowWidth, 2450);
  assert.ok(wideWin.windowWidth > closeWin.windowWidth);

  // Small indoor room clamps cleanly to full room width in both zoom modes
  const smallClose = computeMinimapWindowBounds(920, 450, 'close');
  const smallWide = computeMinimapWindowBounds(920, 450, 'wide');
  assert.equal(smallClose.minWorldX, 0);
  assert.equal(smallClose.maxWorldX, 920);
  assert.equal(smallWide.minWorldX, 0);
  assert.equal(smallWide.maxWorldX, 920);

  // 2. Crisp short exit destination labels
  assert.equal(formatMinimapExitShortLabel('Enter Market Lane', 'downtown_market_lane'), 'Market');
  assert.equal(
    formatMinimapExitShortLabel('Climb to Downtown Rooftops', 'downtown_rooftops'),
    'Rooftops'
  );
  assert.equal(
    formatMinimapExitShortLabel('Enter Shopping Centre', 'downtown_shopping_centre'),
    'Shopping'
  );
  assert.equal(
    formatMinimapExitShortLabel('Walk to Civic Boulevard', 'downtown_civic_boulevard'),
    'Civic Blvd'
  );
  assert.equal(formatMinimapExitShortLabel('Return to Town Centre', 'town_centre'), 'Town Ctr');

  // 3. Minimap geometry exposes all accessible exits in Market Lane (3) and Rooftops (2)
  const marketState = createExplorationState('downtown_market_lane', 1280, 720, 'green');
  const marketGeom = collectMinimapAreaGeometry(marketState);
  assert.equal(marketGeom.accessibleExits.length, 3);
  assert.equal(marketGeom.blockedExits.length, 0);
  assert.equal(
    marketState.activeDialogue,
    null,
    'Entering Market Lane must NEVER auto-open dialogue'
  );

  const roofState = createExplorationState('downtown_rooftops', 1280, 720, 'green');
  const roofGeom = collectMinimapAreaGeometry(roofState);
  assert.equal(roofGeom.accessibleExits.length, 2);
  assert.equal(roofGeom.blockedExits.length, 0);
  assert.equal(
    roofState.activeDialogue,
    null,
    'Entering Downtown Rooftops must NEVER auto-open dialogue'
  );

  // 4. Intentional E-to-interact dialogue with a physically present character in Market Lane
  const marketNpcState = createExplorationState('downtown_shopping_centre', 1280, 720, 'green');
  marketNpcState.discoveredAreaIds = [
    'town_centre',
    'downtown_shopping_centre',
    'downtown_market_lane',
  ];
  marketNpcState.characterLocations.orange = {
    areaId: 'downtown_market_lane',
    x: 1380,
    y: -30,
    facing: -1,
  };
  marketNpcState.player.x = 3590;
  stepExploration(marketNpcState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(marketNpcState), true);
  for (let i = 0; i < 60 && marketNpcState.transition !== null; i += 1) {
    stepExploration(marketNpcState, makeInput(), 1280, 720);
  }
  assert.equal(marketNpcState.area.id, 'downtown_market_lane');
  assert.equal(marketNpcState.activeDialogue, null, 'Area transition must never auto-open dialogue');

  const presentNpc = marketNpcState.npcs.find((n) =>
    PLAYABLE_ROAMING_FIGHTER_IDS.includes(n.id as FighterId)
  );
  assert.ok(presentNpc, 'Expected at least one physically present playable character in Market Lane');
  marketNpcState.player.x = presentNpc.x - 42;
  marketNpcState.player.y = presentNpc.y;
  stepExploration(marketNpcState, makeInput(), 1280, 720);
  assert.equal(
    marketNpcState.activeDialogue,
    null,
    'Approaching a character must show prompt only, never auto-open dialogue'
  );
  assert.equal(triggerActiveInteraction(marketNpcState), true);
  const openedDialogue = marketNpcState.activeDialogue as { lines: unknown[] } | null;
  assert.ok(
    openedDialogue && openedDialogue.lines.length >= 2,
    'Pressing E on a physically present character must open multi-line face-to-face dialogue'
  );
});

// =============================================================================
// UPDATE 2D.1 — POLICE STATION, HOSPITAL, HOUSE CANON RESTRUCTURE & BONUS CAST
// =============================================================================

test('Update 2D.1 — Police Station, Hospital Grounds, and Hospital Reception link bidirectionally from Civic Boulevard with interactive Episode 6 Case Board', () => {
  // 1. World Map integrity across all 40 areas & 20 locations
  assert.deepEqual(validateWorldMapIntegrity(EXPLORATION_AREAS), []);
  assert.equal(Object.keys(EXPLORATION_AREAS).length, 40);
  assert.equal(WORLD_MAP_LOCATIONS.length, 20);

  // 2. Walk into Police Station -> open Precinct Case & Notice Board via E -> verify movement pauses -> close -> exit
  const state = createExplorationState('downtown_civic_boulevard', 1280, 720, 'green');
  state.discoveredAreaIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  state.player.x = 2320;
  state.player.y = -60;
  state.player.grounded = true;
  stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.nearbyInteractableId, 'civic_police_station_doors');
  assert.equal(triggerActiveInteraction(state), true);
  for (let i = 0; i < 60 && state.transition !== null; i += 1) {
    stepExploration(state, makeInput(), 1280, 720);
  }
  assert.equal(state.area.id, 'downtown_police_station');

  const boardObj = state.area.interactables.find((o) => o.actionKind === 'police_board');
  assert.ok(boardObj, 'Police Station must have a police_board interactable');
  state.player.x = boardObj.x;
  state.player.y = 0;
  stepExploration(state, makeInput(), 1280, 720);
  assert.equal(state.nearbyInteractableId, boardObj.id);
  assert.equal(triggerActiveInteraction(state), true);
  assert.equal(state.policeCaseBoardOpen, true);
  assert.equal(buildExplorationHudSnapshot(state).policeCaseBoardOpen, true);

  // Movement must pause while Case Board modal is open
  const frozenX = state.player.x;
  for (let i = 0; i < 20; i += 1) {
    stepExploration(state, makeInput({ right: true, sprint: true }), 1280, 720);
  }
  assert.equal(state.player.x, frozenX, 'Player must not move while Police Case Board is open');

  closePoliceCaseBoard(state);
  assert.equal(state.policeCaseBoardOpen, false);
  openPoliceCaseBoard(state);
  assert.equal(state.policeCaseBoardOpen, true);
  togglePoliceCaseBoard(state);
  assert.equal(state.policeCaseBoardOpen, false);

  // Verify all 7 Episode 6 ("Green Gets a Job") files exist with reactions for all 6 playable fighters
  assert.equal(POLICE_CASE_BOARD_ENTRIES.length, 7);
  const roster: FighterId[] = ['green', 'blue', 'black', 'orange', 'red', 'white'];
  const entryIds = POLICE_CASE_BOARD_ENTRIES.map((e) => e.id);
  for (const requiredId of [
    'ep6_greens_career',
    'ep6_fireplace_paperwork',
    'ep6_doughnut_break',
    'ep6_officer_silver',
    'ep6_blacks_wotsits',
    'ep6_burglar_chase_olo',
    'ep6_greens_glasses',
  ]) {
    assert.ok(entryIds.includes(requiredId as (typeof entryIds)[number]));
  }
  for (const entry of POLICE_CASE_BOARD_ENTRIES) {
    for (const fighterId of roster) {
      assert.ok(
        entry.characterReactions[fighterId].trim().length > 10,
        `${entry.id} must define Episode 6 commentary for ${fighterId}`
      );
    }
  }

  // 3. Enter Hospital Grounds -> Hospital Reception -> back to Hospital Grounds -> back to Civic Boulevard
  const hospState = createExplorationState('downtown_civic_boulevard', 1280, 720, 'blue');
  hospState.discoveredAreaIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  hospState.player.x = 3990;
  hospState.player.y = 0;
  stepExploration(hospState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(hospState), true);
  for (let i = 0; i < 60 && hospState.transition !== null; i += 1) {
    stepExploration(hospState, makeInput(), 1280, 720);
  }
  assert.equal(hospState.area.id, 'downtown_hospital_grounds');

  const toReception = hospState.area.interactables.find(
    (o) => o.targetAreaId === 'downtown_hospital_reception'
  );
  assert.ok(toReception);
  hospState.player.x = toReception.x;
  hospState.player.y = getFloorYAt(hospState.area, toReception.x);
  stepExploration(hospState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(hospState), true);
  for (let i = 0; i < 60 && hospState.transition !== null; i += 1) {
    stepExploration(hospState, makeInput(), 1280, 720);
  }
  assert.equal(hospState.area.id, 'downtown_hospital_reception');

  const backToGrounds = hospState.area.interactables.find(
    (o) => o.targetAreaId === 'downtown_hospital_grounds'
  );
  assert.ok(backToGrounds);
  hospState.player.x = backToGrounds.x;
  stepExploration(hospState, makeInput(), 1280, 720);
  assert.equal(triggerActiveInteraction(hospState), true);
  for (let i = 0; i < 60 && hospState.transition !== null; i += 1) {
    stepExploration(hospState, makeInput(), 1280, 720);
  }
  assert.equal(hospState.area.id, 'downtown_hospital_grounds');

  // 4. Multi-hop destination routing reaches both new civic pins cleanly
  const navState = createExplorationState('town_centre', 1280, 720, 'green');
  navState.discoveredAreaIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  assert.equal(setWorldMapDestination(navState, 'loc_police_station', false), true);
  const navPolice = computeMinimapNavigationState(navState);
  assert.equal(navPolice.summary?.status, 'routing');
  assert.equal(navPolice.summary?.hopCount, 2);
  assert.equal(navPolice.summary?.nextAreaId, 'downtown_civic_boulevard');

  assert.equal(setWorldMapDestination(navState, 'loc_hospital_grounds', false), true);
  const navHospital = computeMinimapNavigationState(navState);
  assert.equal(navHospital.summary?.status, 'routing');
  assert.equal(navHospital.summary?.hopCount, 2);
  assert.equal(navHospital.summary?.nextAreaId, 'downtown_civic_boulevard');
});

test("Update 2D.1 — Green's House canon restructure preserves Black's original bare room half and graceful legacy bedroom fallback", () => {
  // 1. 2nd floor houses the 4 canon bedrooms
  assert.equal(EXPLORATION_AREAS.bedroom_green.name, "Green & Yellow's Room");
  assert.equal(EXPLORATION_AREAS.bedroom_blue.name, "Blue & Cyan's Room");
  assert.equal(EXPLORATION_AREAS.bedroom_orange.name, "Orange's Room");
  assert.equal(EXPLORATION_AREAS.bedroom_black.name, "Rose & Black's Room");

  // 2. CRITICAL CANON LOCK: Rose & Black's Room keeps Black's half strictly original & bare (NO bed for Black, NO A Bed for Blue renovation)
  const blackRoom = EXPLORATION_AREAS.bedroom_black;
  assert.ok(blackRoom.solids.some((s) => s.id === 'rose_bed'));
  assert.equal(
    blackRoom.solids.some((s) => /black_bed|blue_bed|black_desk|black_trunk/i.test(s.id)),
    false,
    "Black's half of Rose & Black's Room must NOT contain a bed or Blue renovation furniture"
  );
  const floorPillow = blackRoom.interactables.find((i) => i.id === 'black_floor_pillow');
  assert.ok(floorPillow, "Black's original lone floor pillow inspectable must exist");
  assert.ok(floorPillow.noticeBody.toLowerCase().includes('bare floorboards'));
  assert.ok(floorPillow.noticeBody.toLowerCase().includes('pillow'));

  // 3. 3rd floor streamlined to Purple, Pink, and 2 unnamed shared bedrooms
  const thirdFloorDoors = EXPLORATION_AREAS.greens_house_third_floor.interactables
    .filter((i) => i.targetAreaId?.startsWith('bedroom_'))
    .map((i) => i.targetAreaId);
  assert.deepEqual(thirdFloorDoors, [
    'bedroom_purple',
    'bedroom_pink',
    'bedroom_shared_west',
    'bedroom_shared_east',
  ]);

  // 4. Legacy removed 3rd-floor bedroom IDs fall back gracefully in getExplorationArea
  const legacyRemoved = [
    'bedroom_cyan',
    'bedroom_rose',
    'bedroom_yellow',
    'bedroom_turquoise',
    'bedroom_gold',
    'bedroom_magenta',
  ] as unknown as AreaId[];
  for (const oldId of legacyRemoved) {
    assert.equal(Object.prototype.hasOwnProperty.call(EXPLORATION_AREAS, oldId), false);
    const resolved = getExplorationArea(oldId);
    assert.ok(resolved && EXPLORATION_AREAS[resolved.id], `Legacy ID ${oldId} must fall back cleanly`);
  }
});

test('Update 2D.1 — Bonus Characters cast includes 6 non-evil characters with E-to-interact dialogue and strictly ZERO Villain characters', () => {
  const expectedBonusIds = ['bronze', 'maroon', 'olive', 'aquamarine', 'charcoal', 'coral'] as const;
  for (const id of expectedBonusIds) {
    const def = COLOURITE_CAST[id];
    assert.ok(def, `Bonus character ${id} must be registered in COLOURITE_CAST`);
    assert.equal(def.playableFighterId, undefined, `Bonus character ${id} must remain an NPC`);
    const lines = resolveNpcDialogueLines(id, 'green', def.areaId);
    assert.ok(lines.length >= 2, `Bonus character ${id} must have multi-line E-to-interact dialogue`);
  }

  // STRICT EXCLUSION: zero Villain bonus characters anywhere in the cast
  const forbiddenVillains = ['olo', 'mystic', 'emerald', 'peach', 'beige'];
  for (const villainId of forbiddenVillains) {
    assert.equal(
      ALL_COLOURITE_IDS.includes(villainId as (typeof ALL_COLOURITE_IDS)[number]),
      false,
      `Villain character "${villainId}" must NOT exist in COLOURITE_CAST in Update 2D.1`
    );
  }
});










