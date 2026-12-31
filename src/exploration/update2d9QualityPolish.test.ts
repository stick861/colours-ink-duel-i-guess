import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExplorationHudSnapshot,
  computeExplorationHudChangeKey,
  createExplorationState,
  setWorldMapDestination,
  stepExploration,
  triggerPlayfulNudge,
} from './engine';
import { computeMinimapNavigationState } from './minimapNavigation';
import { getPlayerNudgePose, PLAYER_NUDGE_REACH_PX } from './physicalReactions';
import { NPC_DAILY_ROUTINES } from './npcSchedules';
import { evaluateExplorationLocomotionRig } from '../engine/renderer';
import { FIGHTERS } from '../engine/fighters';
import { getAreaBackdropColor, getWindowLightingSpec, isOutdoorExplorationArea } from './worldTime';
import { drawHighlightFrame, drawSunnySuburbanSky } from './exteriorAndUtilityRenderer';
import { drawDaylightWindow } from './houseRenderer';
import { drawStreetLamp } from './phase4Renderer';
import { drawNpcInteractPrompt } from './npcRenderer';
import {
  drawSandyDesertEnvironment,
  drawTheArcadeEnvironment,
} from './phase5Renderer';
import { getMinimapThemePalette } from './minimapThemes';
import { renderExplorationMinimap } from './minimapRenderer';
import { renderExploration } from './renderer';
import { formatMinimapHeaderText } from '../components/ExplorationMinimap';
import type { AreaId, ExplorationInputState } from './types';
import type { FighterId } from '../engine/types';

function emptyInput(overrides: Partial<ExplorationInputState> = {}): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    sprint: false,
    jump: false,
    jumpPressed: false,
    interactPressed: false,
    nudgePressed: false,
    ...overrides,
  };
}

describe('Update 2D.9 — Phase 1: Performance & Gameplay Correctness', () => {
  it('E1: computeMinimapNavigationState returns cached reference across unchanged frames and invalidates on movement/target change', () => {
    const state = createExplorationState('greens_living_room');
    if (!state.discoveredAreaIds.includes('town_centre')) {
      state.discoveredAreaIds.push('town_centre');
    }
    setWorldMapDestination(state, 'loc_town_centre');

    const nav1 = computeMinimapNavigationState(state);
    const nav2 = computeMinimapNavigationState(state);
    assert.strictEqual(nav1, nav2, 'Unchanged state should return identical cached nav object');

    // Moving player invalidates cache
    state.player.x += 12;
    const nav3 = computeMinimapNavigationState(state);
    assert.notStrictEqual(nav2, nav3, 'Moving player should invalidate cached nav state');
    assert.ok(nav3.summary !== null);
  });

  it('E1: computeExplorationHudChangeKey remains stable during idle frames and reacts immediately to HUD-visible changes', () => {
    const state = createExplorationState('greens_living_room');
    if (!state.discoveredAreaIds.includes('town_centre')) {
      state.discoveredAreaIds.push('town_centre');
    }
    const key1 = computeExplorationHudChangeKey(state);
    stepExploration(state, emptyInput());
    const key2 = computeExplorationHudChangeKey(state);
    assert.strictEqual(key1, key2, 'Idle frame without HUD-visible mutation should keep identical key');

    // Changing destination mutates key immediately
    setWorldMapDestination(state, 'loc_town_centre');
    const key3 = computeExplorationHudChangeKey(state);
    assert.notStrictEqual(key2, key3, 'Wayfinder destination change must change HUD key');

    // Opening Character Switcher mutates key immediately
    state.characterSwitcherOpen = true;
    const key4 = computeExplorationHudChangeKey(state);
    assert.notStrictEqual(key3, key4, 'Modal flag change must change HUD key');
  });

  it('A1: actionOverlayPose layers visibly on top of walking, sprinting, and airborne locomotion rigs', () => {
    const baseParams = {
      id: 'green' as const,
      scale: 1.35,
      x: 400,
      y: 500,
      vx: 7.5,
      vy: 0,
      facing: 1 as const,
      grounded: true,
      actionState: 'walk' as const,
      walkCycle: 1.2,
      moveSpeedRatio: 1,
      sprintBlend: 1,
      doubleJumpCueFrames: 0,
      squashX: 1,
      squashY: 1,
      frameCount: 100,
      shadowSurfaceY: 500,
    };

    const sprintingPlain = evaluateExplorationLocomotionRig(baseParams, 1, 14, false);
    const sprintingNudge = evaluateExplorationLocomotionRig(
      { ...baseParams, actionOverlayPose: 'clash_lunge', actionOverlayProgress: 0.35 },
      1,
      14,
      false
    );
    assert.ok(
      sprintingNudge.frontHandX > sprintingPlain.frontHandX + 4,
      `Expected sprint nudge frontHandX (${sprintingNudge.frontHandX}) to reach forward beyond plain sprint (${sprintingPlain.frontHandX})`
    );

    const airbornePlain = evaluateExplorationLocomotionRig(
      { ...baseParams, grounded: false, vy: -5 },
      1,
      14,
      false
    );
    const airborneNudge = evaluateExplorationLocomotionRig(
      {
        ...baseParams,
        grounded: false,
        vy: -5,
        actionOverlayPose: 'point_accuse',
        actionOverlayProgress: 0.35,
      },
      1,
      14,
      false
    );
    assert.ok(
      airborneNudge.frontHandX > airbornePlain.frontHandX + 4,
      `Expected airborne nudge frontHandX (${airborneNudge.frontHandX}) to reach forward beyond plain jump (${airbornePlain.frontHandX})`
    );
  });

  it('A3: playful nudge connects reliably up to 120px in front and 76px when close behind', () => {
    assert.strictEqual(PLAYER_NUDGE_REACH_PX, 120);

    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc, 'Expected at least one NPC in starting area');

    // Place player 112px in front facing NPC
    state.player.x = npc.x - 112;
    state.player.y = npc.y;
    state.player.facing = 1;
    state.player.nudgeAction = undefined;
    delete state.npcPhysicalEscalations[npc.id];
    const hitFront = triggerPlayfulNudge(state);
    assert.strictEqual(hitFront, true, 'Nudge at 112px in front should connect');

    // Reset cooldown & test 68px behind (player facing away, should auto-turn and connect)
    state.player.nudgeAction = undefined;
    delete state.npcPhysicalEscalations[npc.id];
    npc.physicalReaction = null;
    state.player.x = npc.x - 68;
    state.player.facing = -1;
    const hitBehind = triggerPlayfulNudge(state);
    assert.strictEqual(hitBehind, true, 'Nudge at 68px close behind should turn and connect');
    assert.strictEqual(state.player.facing, 1, 'Player should turn to face the close target');
  });

  it('A5: Character Switcher reports live story-staged room for playable NPCs present in current area', () => {
    const state = createExplorationState('greens_living_room');
    const blackNpc = state.npcs.find((n) => n.id === 'black');
    assert.ok(blackNpc, 'Expected Black to be staged in greens_living_room at start');

    const snap = buildExplorationHudSnapshot(state);
    assert.strictEqual(snap.characterLocations.black.areaId, 'greens_living_room');
    assert.ok(
      snap.characterLocations.black.locationLabel.includes('Living Room') ||
        snap.characterLocations.black.locationLabel.includes("Green's House"),
      `Expected Black's Switcher location to reflect current staged room, got "${snap.characterLocations.black.locationLabel}"`
    );
  });

  it('A8: NPC vertical gravity continues smoothly even when standing right next to the player', () => {
    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc, 'Expected an NPC in greens_living_room');

    state.player.x = npc.x + 20;
    const groundY = npc.y;
    npc.y = groundY - 90;
    npc.vy = 0;
    npc.grounded = false;

    for (let i = 0; i < 40; i += 1) {
      stepExploration(state, emptyInput());
    }

    assert.strictEqual(npc.grounded, true, 'NPC lifted near player must still fall and land');
    assert.ok(
      Math.abs(npc.y - groundY) <= 2,
      `Expected NPC to return to groundY (${groundY}), got ${npc.y}`
    );
  });

  it('A9: travelling NPC stops cleanly against a tall solid wall collider instead of clipping through', () => {
    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc, 'Expected an NPC in greens_living_room');

    const wallX = npc.x + 80;
    const originalSolids = state.area.solids;
    state.area = {
      ...state.area,
      solids: [
        ...originalSolids,
        {
          id: 'test_tall_solid_wall',
          label: 'Test Wall',
          x: wallX,
          y: npc.y - 260,
          width: 48,
          height: 260,
          type: 'solid',
        },
      ],
    };

    state.characterContinuity[npc.id] = {
      id: npc.id,
      areaId: state.areaId,
      x: npc.x,
      y: npc.y,
      facing: 1,
      mode: 'traveling_to_point',
      mood: 'neutral',
      targetX: wallX + 180,
      travelSpeed: 4.5,
      destinationAreaId: null,
      destinationX: null,
      destinationFacing: 1,
      onArrivalMode: 'waiting',
      storyPinned: true,
      transitFramesRemaining: 0,
    };

    state.player.x = Math.max(120, npc.x - 320);

    for (let i = 0; i < 45; i += 1) {
      stepExploration(state, emptyInput());
    }

    assert.ok(
      npc.x < wallX,
      `Expected travelling NPC to stop before tall wall at x=${wallX}, got x=${npc.x}`
    );
  });

  it('A10: Cyan schedule activity tags use canon student/athlete wording with no coach/instructor language', () => {
    const schedule = NPC_DAILY_ROUTINES.cyan;
    assert.ok(schedule, 'Expected Cyan to have a daily routine');
    for (const period of ['morning', 'afternoon', 'evening', 'night'] as const) {
      for (const slot of schedule.slots[period]) {
        const tag = slot.activityTag.toLowerCase();
        assert.ok(
          !tag.includes('coaching') &&
            !tag.includes('drill') &&
            !tag.includes('teacher') &&
            !tag.includes('instructor'),
          `Cyan ${period} activityTag should not describe him as a coach/teacher, got "${slot.activityTag}"`
        );
      }
    }
  });
});

describe('Update 2D.9 — Phase 2: Character Animation Overhaul', () => {
  const baseAvatarParams = (id: FighterId, overrides: Record<string, unknown> = {}) => ({
    id,
    scale: 1.35,
    x: 400,
    y: 500,
    vx: 0,
    vy: 0,
    facing: 1 as const,
    grounded: true,
    actionState: 'idle' as const,
    walkCycle: 0,
    moveSpeedRatio: 0,
    sprintBlend: 0,
    doubleJumpCueFrames: 0,
    expression: { focus: 0, airborne: 0, airDir: 0, landImpact: 0, isBlinking: false },
    squashX: 1,
    squashY: 1,
    frameCount: 10,
    shadowSurfaceY: 500,
    ...overrides,
  });

  it('A2: White idle arms fold naturally behind back with positive elbow flexion (no backward hyperextension)', () => {
    const hs = FIGHTERS.white.heightScale;
    const rig = evaluateExplorationLocomotionRig(baseAvatarParams('white'), hs, 14, false);
    assert.ok(
      rig.frontHandX > rig.frontElbowX,
      `Expected White front hand (${rig.frontHandX}) to fold forward from elbow (${rig.frontElbowX})`
    );
    assert.ok(
      rig.backHandX > rig.backElbowX,
      `Expected White back hand (${rig.backHandX}) to fold forward from elbow (${rig.backElbowX})`
    );
  });

  it('B1: Jump apex transition, backFootDir, IK landing crouch, and turnaround lean are continuous and responsive', () => {
    const hs = FIGHTERS.green.heightScale;
    // Continuous jump apex: vy = -0.5 vs vy = +0.5 should not snap wildly
    const preApex = evaluateExplorationLocomotionRig(
      baseAvatarParams('green', {
        grounded: false,
        vy: -0.5,
        expression: { focus: 0, airborne: 1, airDir: 0.1, landImpact: 0 },
      }),
      hs,
      14,
      false
    );
    const postApex = evaluateExplorationLocomotionRig(
      baseAvatarParams('green', {
        grounded: false,
        vy: 0.5,
        expression: { focus: 0, airborne: 1, airDir: -0.1, landImpact: 0 },
      }),
      hs,
      14,
      false
    );
    assert.ok(
      Math.abs(preApex.rightFootY - postApex.rightFootY) < 1.5,
      `Expected smooth apex foot transition, got delta=${Math.abs(preApex.rightFootY - postApex.rightFootY)}`
    );

    // Continuous backFootDir between -1 (idle) and +1 (walking)
    const midStart = evaluateExplorationLocomotionRig(
      baseAvatarParams('green', { moveSpeedRatio: 0.25 }),
      hs,
      14,
      false
    );
    assert.ok(
      midStart.backFootDir > -1 && midStart.backFootDir < 1,
      `Expected smooth intermediate backFootDir, got ${midStart.backFootDir}`
    );

    // IK landing crouch lowers hipY relative to neutral idle
    const neutralIdle = evaluateExplorationLocomotionRig(baseAvatarParams('green'), hs, 14, false);
    const landCrouch = evaluateExplorationLocomotionRig(
      baseAvatarParams('green', {
        expression: { focus: 0, airborne: 0, airDir: 0, landImpact: 0.9 },
      }),
      hs,
      14,
      false
    );
    assert.ok(
      landCrouch.hipY > neutralIdle.hipY + 3,
      `Expected IK landing crouch to lower hipY (${landCrouch.hipY} vs ${neutralIdle.hipY})`
    );

    // Turnaround triggers turnaroundFrames on rapid momentum reversal
    const state = createExplorationState('greens_living_room');
    state.player.x = 600;
    for (let i = 0; i < 18; i += 1) {
      stepExploration(state, emptyInput({ right: true, sprint: true }));
    }
    stepExploration(state, emptyInput({ left: true }));
    assert.ok(
      (state.player.turnaroundFrames ?? 0) > 0,
      `Expected turnaroundFrames > 0 on sprint reversal, got ${state.player.turnaroundFrames}`
    );
  });

  it('B2: Height-scaled stride phase matches ground horizontal displacement for all six playable characters', () => {
    const allPlayables: FighterId[] = ['green', 'blue', 'black', 'orange', 'red', 'white'];
    for (const id of allPlayables) {
      const state = createExplorationState('greens_living_room');
      state.player.avatarId = id;
      state.player.x = 300;
      for (let i = 0; i < 12; i += 1) {
        stepExploration(state, emptyInput({ right: true }));
      }
      const xBefore = state.player.x;
      const cycleBefore = state.player.walkCycle;
      stepExploration(state, emptyInput({ right: true }));
      const dx = state.player.x - xBefore;
      const dCycle = state.player.walkCycle - cycleBefore;
      const hs = FIGHTERS[id].heightScale;
      const halfStride = 16.5 + (22.5 - 16.5) * state.player.sprintBlend;
      const footTravelPx = dCycle * halfStride * hs * state.player.scale;
      assert.ok(
        Math.abs(footTravelPx - dx) / Math.max(0.1, dx) < 0.02,
        `[${id}] Foot travel (${footTravelPx.toFixed(3)}) should match dx (${dx.toFixed(3)}) within 2%`
      );
    }
  });

  it('B3: Periodic player blinking activates and clears cleanly during idle exploration', () => {
    const state = createExplorationState('greens_living_room');
    let sawBlinkOn = false;
    let sawBlinkOffAfter = false;
    for (let i = 0; i < 360; i += 1) {
      stepExploration(state, emptyInput());
      if (state.player.expression.isBlinking) {
        sawBlinkOn = true;
      } else if (sawBlinkOn) {
        sawBlinkOffAfter = true;
        break;
      }
    }
    assert.ok(sawBlinkOn, 'Expected player to blink periodically while idle');
    assert.ok(sawBlinkOffAfter, 'Expected player blink to finish cleanly after a few frames');
  });

  it('B4: All six playable characters exhibit distinct sprinting silhouettes', () => {
    const allPlayables: FighterId[] = ['green', 'blue', 'black', 'orange', 'red', 'white'];
    const signatures = new Set<string>();
    for (const id of allPlayables) {
      const hs = FIGHTERS[id].heightScale;
      const rig = evaluateExplorationLocomotionRig(
        baseAvatarParams(id, {
          moveSpeedRatio: 1,
          sprintBlend: 1,
          walkCycle: 0.9,
          vx: 8,
        }),
        hs,
        14,
        FIGHTERS[id].hollowHead
      );
      signatures.add(
        `${Math.round(rig.shoulderX * 2)}:${Math.round(rig.frontHandX * 2)}:${Math.round(rig.frontHandY * 2)}`
      );
    }
    assert.strictEqual(
      signatures.size,
      allPlayables.length,
      `Expected all 6 playable characters to have distinct sprint rigs, got ${signatures.size}`
    );
  });

  it('B5 & B6: Black uses casual_poke nudge pose and extends front arm forward cleanly; NPC physical reaction recoils smoothly without instant 14px snap', () => {
    assert.strictEqual(getPlayerNudgePose('black'), 'casual_poke');

    const hs = FIGHTERS.black.heightScale;
    const idleBlack = evaluateExplorationLocomotionRig(baseAvatarParams('black'), hs, 14, false);
    const pokeBlack = evaluateExplorationLocomotionRig(
      baseAvatarParams('black', {
        actionOverlayPose: 'casual_poke',
        actionOverlayProgress: 0.35,
      }),
      hs,
      14,
      false
    );
    assert.ok(
      pokeBlack.frontHandX > idleBlack.frontHandX + 10,
      `Expected Black casual_poke frontHandX (${pokeBlack.frontHandX}) to reach clearly forward from idle (${idleBlack.frontHandX})`
    );

    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc);
    state.player.x = npc.x - 24;
    state.player.y = npc.y;
    state.player.facing = 1;
    const xBefore = npc.x;
    const hit = triggerPlayfulNudge(state);
    assert.strictEqual(hit, true);
    assert.strictEqual(
      npc.x,
      xBefore,
      'NPC should not instantly teleport on nudge impact frame; separation happens smoothly via recoilVx'
    );
    assert.ok(
      Math.abs(npc.physicalReaction?.recoilVx ?? 0) > 2,
      'NPC should receive smooth recoil velocity impulse'
    );
  });
});

function createSpyCanvas2D(): {
  ctx: CanvasRenderingContext2D;
  strokeCalls: number;
  strokeRectCalls: number;
  roundRectYs: number[];
  fillRectCount: number;
} {
  const spy = {
    strokeCalls: 0,
    strokeRectCalls: 0,
    roundRectYs: [] as number[],
    fillRectCount: 0,
  };
  const noop = () => undefined;
  const ctx = {
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    fillText: noop,
    measureText: (txt: string) => ({ width: txt.length * 7 }),
    fillRect: () => {
      spy.fillRectCount += 1;
    },
    roundRect: (_x: number, y: number) => {
      spy.roundRectYs.push(y);
    },
    stroke: () => {
      spy.strokeCalls += 1;
    },
    strokeRect: () => {
      spy.strokeRectCalls += 1;
    },
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    lineJoin: 'round',
    lineCap: 'round',
  } as unknown as CanvasRenderingContext2D;
  return { ctx, ...spy, get strokeCalls() { return spy.strokeCalls; }, get strokeRectCalls() { return spy.strokeRectCalls; }, get roundRectYs() { return spy.roundRectYs; }, get fillRectCount() { return spy.fillRectCount; } };
}

describe('Update 2D.9 — Phase 3: Lighting & Environmental Presentation', () => {
  it('A4: getWindowLightingSpec transitions cleanly across morning, afternoon, evening, and night', () => {
    const morning = getWindowLightingSpec(9 * 60);
    const afternoon = getWindowLightingSpec(14 * 60);
    const evening = getWindowLightingSpec(18 * 60 + 45);
    const night = getWindowLightingSpec(22 * 60 + 30);

    assert.strictEqual(morning.period, 'morning');
    assert.strictEqual(morning.showSun, true);
    assert.strictEqual(morning.showMoon, false);
    assert.strictEqual(morning.starAlpha, 0);

    assert.strictEqual(afternoon.period, 'afternoon');
    assert.strictEqual(afternoon.showSun, true);

    assert.strictEqual(evening.period, 'evening');
    assert.ok(evening.lampGlowAlpha > 0.25, 'Evening should turn on warm lamps');
    assert.ok(evening.exteriorWarmAlpha > 0.4, 'Evening should light exterior house windows');

    assert.strictEqual(night.period, 'night');
    assert.strictEqual(night.showMoon, true);
    assert.strictEqual(night.showSun, false);
    assert.ok(night.starAlpha > 0.65, `Expected visible stars at night, got ${night.starAlpha}`);
    assert.ok(night.lampGlowAlpha > 0.75, `Expected warm streetlamps at night, got ${night.lampGlowAlpha}`);
    assert.ok(night.exteriorWarmAlpha > 0.85, 'Exterior house windows should glow warmly at night');
  });

  it('C1: Highlight frames, windows, streetlamps, and NPC nameplates render strictly lineless (zero stroke/strokeRect)', () => {
    const spy = createSpyCanvas2D();
    drawHighlightFrame(spy.ctx, 12, 100, -120, 80, 120);
    drawDaylightWindow(spy.ctx, 200, -300, 140, 110, 'day', 22 * 60 + 30);
    drawDaylightWindow(spy.ctx, 200, -300, 140, 110, 'exterior', 22 * 60 + 30);
    drawStreetLamp(spy.ctx, 500, 0, 1200, 22 * 60 + 30);

    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc);
    drawNpcInteractPrompt(spy.ctx, npc, 15, state.player);

    assert.strictEqual(spy.strokeCalls, 0, `Expected 0 stroke() calls, got ${spy.strokeCalls}`);
    assert.strictEqual(spy.strokeRectCalls, 0, `Expected 0 strokeRect() calls, got ${spy.strokeRectCalls}`);
  });

  it('C3: NPC nameplate lifts above player head when the player stands close enough to overlap it', () => {
    const state = createExplorationState('greens_living_room');
    const npc = state.npcs[0];
    assert.ok(npc);

    // Case 1: Player far away
    const spyFar = createSpyCanvas2D();
    drawNpcInteractPrompt(spyFar.ctx, npc, 0, {
      x: npc.x + 400,
      y: npc.y,
      width: 44,
      height: 150,
    });

    // Case 2: Taller player standing right beside/behind NPC so nameplate would cross player head
    const spyOverlap = createSpyCanvas2D();
    drawNpcInteractPrompt(spyOverlap.ctx, npc, 0, {
      x: npc.x,
      y: npc.y,
      width: 50,
      height: 210,
    });

    const farCardY = Math.min(...spyFar.roundRectYs);
    const overlapCardY = Math.min(...spyOverlap.roundRectYs);
    assert.ok(
      overlapCardY < farCardY - 10,
      `Expected nameplate to lift above overlapping player head (${overlapCardY} < ${farCardY})`
    );
  });

  it('C4: Sandy Desert renders richer mesas, cacti, boulders, and night sky cleanly at day and night', () => {
    const state = createExplorationState('sandy_desert');
    state.worldMinutes = 10 * 60 + 30;
    const spyDay = createSpyCanvas2D();
    drawSandyDesertEnvironment(spyDay.ctx, state, 0, 3400);

    state.worldMinutes = 22 * 60 + 30;
    const spyNight = createSpyCanvas2D();
    drawSandyDesertEnvironment(spyNight.ctx, state, 0, 3400);

    assert.ok(spyDay.fillRectCount > 15, 'Expected rich desert scene geometry in daytime');
    assert.ok(spyNight.fillRectCount > 15, 'Expected rich desert scene geometry at night');
  });
});

describe('Update 2D.9 — Phase 4: HUD & Gameplay Polish', () => {
  it('C5: formatMinimapHeaderText splits long em-dash titles cleanly without truncating floor names', () => {
    const livingRoom = formatMinimapHeaderText("Green's House — Downstairs", 'Living Room');
    assert.strictEqual(livingRoom.title, "Green's House");
    assert.strictEqual(livingRoom.subtitle, 'Living Room');

    const upstairs = formatMinimapHeaderText("Green's House — Upstairs", null);
    assert.strictEqual(upstairs.title, "Green's House");
    assert.strictEqual(upstairs.subtitle, 'Upstairs');

    const shortArea = formatMinimapHeaderText('The Arcade', 'Main Floor');
    assert.strictEqual(shortArea.title, 'The Arcade');
    assert.strictEqual(shortArea.subtitle, 'Main Floor');
  });

  it('D3: Missed playful nudge sets whiff air-whoosh feedback frames while keeping connectedNpcId null', () => {
    const state = createExplorationState('greens_living_room');
    // Move player far away from any NPC so the nudge intentionally whiffs
    state.player.x = 120;
    for (const npc of state.npcs) {
      npc.x = 1400;
    }

    const reacted = triggerPlayfulNudge(state);
    assert.strictEqual(reacted, false, 'Out-of-range nudge must return false');
    assert.ok(state.player.nudgeAction, 'Whiff nudge must still create a nudgeAction');
    assert.strictEqual(state.player.nudgeAction.connectedNpcId, null);
    assert.ok(
      state.player.nudgeAction.impactPuffFrames > 0,
      `Expected whiff air-whoosh frames > 0, got ${state.player.nudgeAction.impactPuffFrames}`
    );
  });

  it('D4: The Arcade exit glass doors reflect live time-of-day sky and render OPEN LATE cleanly at night', () => {
    const state = createExplorationState('the_arcade');
    state.worldMinutes = 12 * 60;
    const fillStylesDay: string[] = [];
    const textsNight: string[] = [];

    const makeRecorder = (fillCapture: string[], textCapture: string[]) => {
      let currentFill = '';
      const ctx = {
        save() {},
        restore() {},
        beginPath() {},
        closePath() {},
        moveTo() {},
        lineTo() {},
        quadraticCurveTo() {},
        arc() {},
        ellipse() {},
        rect() {},
        roundRect() {},
        fill() {
          fillCapture.push(currentFill);
        },
        stroke() {},
        fillRect() {
          fillCapture.push(currentFill);
        },
        strokeRect() {},
        fillText(t: string) {
          textCapture.push(t);
        },
        measureText: (t: string) => ({ width: t.length * 7 }),
        translate() {},
        scale() {},
        rotate() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        set fillStyle(v: string) {
          currentFill = v;
        },
        get fillStyle() {
          return currentFill;
        },
        strokeStyle: '',
        lineWidth: 1,
        globalAlpha: 1,
        font: '',
        textAlign: 'left',
        textBaseline: 'alphabetic',
      } as unknown as CanvasRenderingContext2D;
      return ctx;
    };

    const dayTexts: string[] = [];
    drawTheArcadeEnvironment(makeRecorder(fillStylesDay, dayTexts), state, 0, 1200);

    state.worldMinutes = 22 * 60 + 30;
    const fillStylesNight: string[] = [];
    drawTheArcadeEnvironment(makeRecorder(fillStylesNight, textsNight), state, 0, 1200);

    const nightLight = getWindowLightingSpec(state.worldMinutes);
    assert.ok(
      fillStylesNight.includes(nightLight.skyTop),
      'Arcade exit doors should use night skyTop fill at 22:30'
    );
    assert.ok(
      textsNight.some((t) => t.includes('OPEN LATE')),
      'Arcade exit door sign should display OPEN LATE instead of UNTIL 22:00'
    );
    assert.ok(
      !textsNight.some((t) => t.includes('UNTIL 22:00')),
      'Arcade exit door sign must no longer say UNTIL 22:00'
    );
  });
});

describe('Update 2D.9 Hotfix — Minimap Time-of-Day & Full-Viewport Responsive Sky', () => {
  const ALL_OUTDOOR_AREAS: AreaId[] = [
    'greens_front_yard',
    'greens_back_garden',
    'neighbourhood_street',
    'school_grounds',
    'town_centre',
    'sandy_desert',
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_sunlit_glade',
    'forest_pine_ridge',
    'downtown_civic_boulevard',
    'downtown_market_lane',
    'downtown_rooftops',
    'downtown_hospital_grounds',
  ];

  function createDetailedCanvasRecorder() {
    let currentFill: unknown = '';
    const fillRects: Array<{ fill: string; x: number; y: number; w: number; h: number }> = [];
    const gradientStops: Array<{ offset: number; color: string }> = [];
    const noop = () => undefined;

    const ctx = {
      save: noop,
      restore: noop,
      clearRect: noop,
      translate: noop,
      scale: noop,
      rotate: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      arc: noop,
      ellipse: noop,
      rect: noop,
      roundRect: noop,
      clip: noop,
      fill: noop,
      stroke: noop,
      strokeRect: noop,
      fillText: noop,
      strokeText: noop,
      setLineDash: noop,
      measureText: (txt: string) => ({ width: txt.length * 7 }),
      fillRect(x: number, y: number, w: number, h: number) {
        fillRects.push({
          fill: typeof currentFill === 'string' ? currentFill : '[gradient]',
          x,
          y,
          w,
          h,
        });
      },
      createLinearGradient: () => ({
        addColorStop(offset: number, color: string) {
          gradientStops.push({ offset, color });
        },
      }),
      createRadialGradient: () => ({
        addColorStop(offset: number, color: string) {
          gradientStops.push({ offset, color });
        },
      }),
      set fillStyle(v: unknown) {
        currentFill = v;
      },
      get fillStyle() {
        return currentFill;
      },
      strokeStyle: '#000',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      lineJoin: 'round',
      lineCap: 'round',
    } as unknown as CanvasRenderingContext2D;

    return { ctx, fillRects, gradientStops };
  }

  it('Bug 1: Outdoor minimap palettes shift across Morning, Afternoon, Evening, Dusk, and Night while indoors stays constant', () => {
    const morning = getMinimapThemePalette('greens_back_garden', 10 * 60);
    const afternoon = getMinimapThemePalette('greens_back_garden', 14 * 60 + 30);
    const evening = getMinimapThemePalette('greens_back_garden', 18 * 60 + 15);
    const dusk = getMinimapThemePalette('greens_back_garden', 20 * 60);
    const night = getMinimapThemePalette('greens_back_garden', 23 * 60 + 44);
    const nightSpec = getWindowLightingSpec(23 * 60 + 44);

    assert.strictEqual(night.bgTop, nightSpec.skyTop, 'Night minimap sky zenith must match world night skyTop');
    assert.notStrictEqual(night.bgTop, morning.bgTop, 'Night minimap sky must differ from morning sky');
    assert.notStrictEqual(evening.bgTop, morning.bgTop, 'Evening golden-hour minimap sky must differ from morning');
    assert.notStrictEqual(dusk.bgTop, afternoon.bgTop, 'Dusk minimap sky must differ from afternoon');
    assert.strictEqual(night.zoneTagText, '#E2E8F0', 'Night minimap zone tags must stay high-contrast light ink');

    // Indoors must not change sky with worldMinutes
    const indoorMorning = getMinimapThemePalette('greens_living_room', 10 * 60);
    const indoorNight = getMinimapThemePalette('greens_living_room', 23 * 60 + 44);
    assert.deepStrictEqual(indoorMorning, indoorNight, 'Indoor minimap palette must stay constant across day/night');
  });

  it('Bug 1: renderExplorationMinimap reflects live worldMinutes mutations dynamically without state reload', () => {
    const state = createExplorationState('greens_back_garden');
    state.worldMinutes = 10 * 60; // Morning
    const recMorning = createDetailedCanvasRecorder();
    renderExplorationMinimap(recMorning.ctx, state);

    // Mutate worldMinutes in place (simulating live clock tick into Night)
    state.worldMinutes = 23 * 60 + 44; // 11:44 PM Night
    const recNight = createDetailedCanvasRecorder();
    renderExplorationMinimap(recNight.ctx, state);

    const morningTopStop = recMorning.gradientStops.find((s) => s.offset === 0)?.color;
    const nightTopStop = recNight.gradientStops.find((s) => s.offset === 0)?.color;
    assert.ok(morningTopStop, 'Expected morning minimap sky gradient stop');
    assert.strictEqual(
      nightTopStop,
      getWindowLightingSpec(23 * 60 + 44).skyTop,
      'Night minimap must dynamically paint the dark night zenith sky stop'
    );
    assert.notStrictEqual(
      nightTopStop,
      morningTopStop,
      'Minimap top sky color must update dynamically as worldMinutes advances'
    );
  });

  it('Bug 2: getAreaBackdropColor returns night sky zenith for all 15 outdoor areas and preserves indoor backdrops', () => {
    const nightSkyTop = getWindowLightingSpec(23 * 60 + 44).skyTop;
    for (const areaId of ALL_OUTDOOR_AREAS) {
      assert.strictEqual(isOutdoorExplorationArea(areaId), true, `${areaId} must be recognized as outdoor`);
      const nightBackdrop = getAreaBackdropColor(areaId, '#93C5FD', 23 * 60 + 44);
      assert.strictEqual(
        nightBackdrop,
        nightSkyTop,
        `Outdoor area ${areaId} must use night skyTop (${nightSkyTop}) at 11:44 PM instead of legacy blue`
      );
      const dayBackdrop = getAreaBackdropColor(areaId, '#93C5FD', 10 * 60);
      assert.notStrictEqual(
        dayBackdrop,
        nightSkyTop,
        `Outdoor area ${areaId} must not be hardcoded to night sky during morning`
      );
    }

    // Indoor backdrop preserved at night
    assert.strictEqual(
      getAreaBackdropColor('greens_living_room', '#3B200E', 23 * 60 + 44),
      '#3B200E',
      'Indoor area must preserve its authored room backdropColor at night'
    );
  });

  it('Bug 2 & Responsive Sky: Back Garden & Desert skies extend seamlessly to y=-2400 with zero legacy blue at night across viewports and high jumps', () => {
    const LEGACY_DAY_BLUES = new Set(['#93C5FD', '#7DD3FC', '#38BDF8', '#9EC2FF', '#8BC5FA', '#BAE6FD']);
    const nightMinutes = 23 * 60 + 44;

    // 1. Direct suburban sky check
    const subRec = createDetailedCanvasRecorder();
    drawSunnySuburbanSky(subRec.ctx, 2200, 120, -320, 2500, nightMinutes);
    const topZenithRect = subRec.fillRects.find((r) => r.y <= -2000 && r.h >= 1800);
    assert.ok(topZenithRect, 'Suburban sky zenith band must extend to y <= -2000 for tall viewports & jumps');
    assert.strictEqual(topZenithRect.fill, getWindowLightingSpec(nightMinutes).skyTop);
    for (const r of subRec.fillRects) {
      assert.ok(
        !LEGACY_DAY_BLUES.has(r.fill.toUpperCase()),
        `Suburban night sky must never paint legacy daytime blue (${r.fill})`
      );
    }

    // 2. Full renderExploration check at both 1245x880 (standing) and 1664x936 (high jump camera.y = -320)
    const testCases: Array<{ areaId: AreaId; w: number; h: number; camY: number }> = [
      { areaId: 'greens_back_garden', w: 1245, h: 880, camY: 0 },
      { areaId: 'greens_back_garden', w: 1664, h: 936, camY: -320 },
      { areaId: 'sandy_desert', w: 1245, h: 880, camY: -280 },
      { areaId: 'forest_pine_ridge', w: 1245, h: 880, camY: -260 },
      { areaId: 'downtown_rooftops', w: 1245, h: 880, camY: -320 },
    ];

    for (const tc of testCases) {
      const state = createExplorationState(tc.areaId);
      state.worldMinutes = nightMinutes;
      state.camera.y = tc.camY;
      const rec = createDetailedCanvasRecorder();
      renderExploration(rec.ctx, state, tc.w, tc.h);

      assert.ok(rec.fillRects.length > 0, `${tc.areaId} should render background rectangles`);
      assert.strictEqual(
        rec.fillRects[0].fill,
        getWindowLightingSpec(nightMinutes).skyTop,
        `${tc.areaId} full-viewport backdrop at ${tc.w}x${tc.h} (camY=${tc.camY}) must use night skyTop`
      );
      assert.strictEqual(rec.fillRects[0].w, tc.w);
      assert.strictEqual(rec.fillRects[0].h, tc.h);
    }
  });
});




