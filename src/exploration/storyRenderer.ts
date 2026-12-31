import { renderExplorationAvatar } from '../engine/renderer';
import { getColouriteById } from './colourites';
import { EXPLORATION_PHYSICS } from './engine';
import { drawLinelessColouriteNpc } from './npcRenderer';
import {
  ALL_STORY_SIDE_MISSIONS,
  getEffectiveStepLeadFighterId,
  getRenderableOptionalWorldMarkers,
  getStoryMissionById,
  isAct2WorldShiftArea,
  resolveAreaStoryWorldStaging,
  resolveSwitchHazardPhase,
} from './story';
import {
  ActiveStorySceneRuntime,
  ExplorationNpcRuntime,
  ExplorationState,
  StoryActorGesture,
  StoryBeatFx,
  StoryComicPopup,
  StoryStageActorRuntime,
} from './types';

function drawFloatingStoryBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  accentColor: string,
  isNearby: boolean,
  frameCount: number
): void {
  const bob = Math.sin(frameCount * 0.09) * 4;
  const py = y + bob;

  ctx.save();
  ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(label).width;
  const keyW = isNearby ? 24 : 10;
  const badgeW = textW + keyW + 26;
  const badgeH = 32;
  const left = x - badgeW * 0.5;
  const top = py - badgeH;

  // Hard comic shadow
  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(left + 3, top + 3, badgeW, badgeH, 9);
  ctx.fill();

  // Cream tag body
  ctx.fillStyle = isNearby ? '#FEF9C3' : '#FAF6EC';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(left, top, badgeW, badgeH, 9);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle
  ctx.beginPath();
  ctx.moveTo(x - 6, top + badgeH - 1);
  ctx.lineTo(x + 6, top + badgeH - 1);
  ctx.lineTo(x, top + badgeH + 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isNearby) {
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(left + 7, top + 5, 22, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', left + 18, top + 16.5);

    ctx.fillStyle = '#14151C';
    ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, left + 35, top + 16.5);
  } else {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(left + 14, top + badgeH * 0.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14151C';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, left + 24, top + badgeH * 0.5 + 0.5);
  }

  ctx.restore();
}

/**
 * Renders subtle in-world pre-mission clues and trigger badges before the player activates the mission.
 */
export function renderPreMissionStagingClues(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  if (state.story.activeScene || !state.story.activeMissionId) return;
  const staging = resolveAreaStoryWorldStaging(state.areaId, state.story);
  if (staging.phase !== 'pre_mission' || !staging.preMissionClue) return;
  const clue = staging.preMissionClue;
  if (clue.x < viewLeft - 140 || clue.x > viewRight + 140) return;

  const mission = getStoryMissionById(state.story.activeMissionId);
  const isLeadHere = state.player.avatarId === mission.leadFighterId;
  const isNearby = state.story.nearbyStoryWaypointId === clue.id;
  const t = state.frameCount;
  const pulse = (t % 84) / 84;

  ctx.save();
  // Subtle pulsing ground ring so players spot the pre-mission clue cleanly
  ctx.strokeStyle = isLeadHere ? clue.accentColor : '#64748B';
  ctx.globalAlpha = (1 - pulse) * 0.55;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(clue.x, clue.y - 3, 18 + pulse * 30, 5.5 + pulse * 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle crackling violet static sparks at waist height
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = clue.accentColor;
  ctx.lineWidth = 2.2;
  const bobY = clue.y - 52 + Math.sin(t * 0.1) * 5;
  for (let i = 0; i < 3; i++) {
    const ang = t * 0.055 + i * ((Math.PI * 2) / 3);
    const sx = clue.x + Math.cos(ang) * 12;
    const sy = bobY + Math.sin(ang) * 12;
    const ex = clue.x + Math.cos(ang + 0.5) * 22;
    const ey = bobY + Math.sin(ang + 0.5) * 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo((sx + ex) * 0.5, (sy + ey) * 0.5 - 3);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Small diamond clue icon
  ctx.translate(clue.x, bobY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isLeadHere ? clue.accentColor : '#94A3B8';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-8.5, -8.5, 17, 17, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const label = isNearby
    ? isLeadHere
      ? clue.promptText
      : `Switch to ${getColouriteById(mission.leadFighterId).name} & Begin`
    : clue.label;

  drawFloatingStoryBadge(
    ctx,
    clue.x,
    clue.y - 146,
    label,
    isLeadHere ? clue.accentColor : '#64748B',
    isNearby,
    t
  );
}

function drawLinelessStoryTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  accentColor: string,
  isNearby: boolean,
  frameCount: number,
  compact = false
): void {
  const bob = Math.sin(frameCount * 0.085) * (compact ? 2.5 : 3.5);
  const py = y + bob;

  ctx.save();
  ctx.font = compact
    ? '700 10.5px "Plus Jakarta Sans", sans-serif'
    : '800 11.5px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(label).width;
  const keyW = isNearby ? (compact ? 20 : 22) : compact ? 8 : 10;
  const padX = compact ? 18 : 22;
  const badgeW = textW + keyW + padX;
  const badgeH = compact ? 24 : 28;
  const left = x - badgeW * 0.5;
  const top = py - badgeH;

  // Soft lineless tonal drop shadow (no dark outlines)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.roundRect(left + 2, top + 3, badgeW, badgeH, compact ? 7 : 8);
  ctx.fill();

  // Crisp flat badge surface
  ctx.fillStyle = isNearby ? '#FEF3C7' : 'rgba(248, 250, 252, 0.94)';
  ctx.beginPath();
  ctx.roundRect(left, top, badgeW, badgeH, compact ? 7 : 8);
  ctx.fill();

  // Accent top-left indicator strip (lineless)
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(left, top, 4, badgeH, [compact ? 7 : 8, 0, 0, compact ? 7 : 8]);
  ctx.fill();

  // Flat pointer triangle
  ctx.fillStyle = isNearby ? '#FEF3C7' : 'rgba(248, 250, 252, 0.94)';
  ctx.beginPath();
  ctx.moveTo(x - 5, top + badgeH - 1);
  ctx.lineTo(x + 5, top + badgeH - 1);
  ctx.lineTo(x, top + badgeH + 5);
  ctx.closePath();
  ctx.fill();

  if (isNearby) {
    const kSize = compact ? 17 : 19;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(left + 8, top + (badgeH - kSize) * 0.5, kSize, kSize, 4);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = compact
      ? '900 10.5px "Bricolage Grotesque", sans-serif'
      : '900 11.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', left + 8 + kSize * 0.5, top + badgeH * 0.5 + 0.5);

    ctx.fillStyle = '#0F172A';
    ctx.font = compact
      ? '700 10.5px "Plus Jakarta Sans", sans-serif'
      : '800 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, left + 12 + kSize, top + badgeH * 0.5 + 0.5);
  } else {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(left + 13, top + badgeH * 0.5, compact ? 3.2 : 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, left + 21, top + badgeH * 0.5 + 0.5);
  }

  ctx.restore();
}

/**
 * Renders compact, strictly lineless world-space markers for eligible optional objectives
 * and optional encounters on the active mission step. Visually secondary to the main
 * objective beacon and automatically omits completed, failed, or flag-gated items.
 */
function renderActiveStoryOptionalMarkers(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  if (state.story.activeScene || !state.story.activeMissionId) return;
  const mission = getStoryMissionById(state.story.activeMissionId);
  const step = mission.steps[state.story.activeStepIndex];
  if (!step) return;

  const markers = getRenderableOptionalWorldMarkers(step, state.areaId, state.story);
  if (markers.length === 0) return;

  const t = state.frameCount;
  for (let i = 0; i < markers.length; i += 1) {
    const marker = markers[i];
    if (marker.x < viewLeft - 120 || marker.x > viewRight + 120) continue;

    const isNearby = state.story.nearbyStoryWaypointId === marker.waypointKey;
    const pulse = 0.55 + Math.sin(t * 0.08 + i * 1.4) * 0.25;
    const pipY = marker.y - 58 + Math.sin(t * 0.085 + i) * 4.5;

    ctx.save();
    // Subtle lineless ground pad glow (much smaller than main waypoint)
    ctx.fillStyle = marker.accentColor;
    ctx.globalAlpha = isNearby ? 0.28 : 0.16 * pulse;
    ctx.beginPath();
    ctx.ellipse(marker.x, marker.y - 3, isNearby ? 22 : 16, isNearby ? 5.5 : 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft lineless halo around the compact optional pip
    ctx.globalAlpha = isNearby ? 0.26 : 0.16;
    ctx.beginPath();
    ctx.arc(marker.x, pipY, isNearby ? 15 : 12, 0, Math.PI * 2);
    ctx.fill();

    // Compact lineless diamond / twin-tile pip (strictly no dark strokes)
    ctx.globalAlpha = 0.94;
    ctx.translate(marker.x, pipY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = marker.accentColor;
    ctx.beginPath();
    ctx.roundRect(-7, -7, 14, 14, 3);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(-3, -3, 6, 6, 1.5);
    ctx.fill();
    ctx.restore();

    const tagLabel = isNearby
      ? marker.promptText
      : `${marker.kind === 'optional_encounter' ? 'Opt Fight' : 'Optional'} · ${marker.markerLabel}`;

    drawLinelessStoryTag(
      ctx,
      marker.x,
      marker.y - 98,
      tagLabel,
      marker.accentColor,
      isNearby,
      t + i * 19,
      true
    );
  }
}

/**
 * Renders mission-scoped physical breaker panels and periodic electrical surge hazards
 * in strictly lineless COLOURS visual style.
 */
export function renderActiveStorySwitchSequence(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  if (state.story.activeScene || !state.story.activeMissionId) return;
  const mission = getStoryMissionById(state.story.activeMissionId);
  const step = mission.steps[state.story.activeStepIndex];
  const spec = step?.switchSequence;
  if (!step || !spec || step.areaId !== state.areaId) return;

  const rt = state.story.activeSwitchSequence;
  const completedIds = rt && rt.sequenceId === spec.id ? rt.completedNodeIds : [];
  const completedCount = completedIds.length;
  const errorFlashFrames = rt && rt.sequenceId === spec.id ? rt.errorFlashFrames : 0;
  const errorBlinkOn = errorFlashFrames > 0 && Math.floor(errorFlashFrames / 5) % 2 === 0;
  const elapsedFrames = rt && rt.sequenceId === spec.id ? rt.elapsedFrames : state.frameCount;
  const t = state.frameCount;

  // 1. Render optional mission-scoped periodic electrical surge hazards (lineless amber telegraph + live surge)
  if (spec.hazards && spec.hazards.length > 0) {
    for (let i = 0; i < spec.hazards.length; i += 1) {
      const hz = spec.hazards[i];
      if (hz.x + hz.width < viewLeft - 80 || hz.x - hz.width > viewRight + 80) continue;
      const phaseInfo = resolveSwitchHazardPhase(hz, elapsedFrames);
      const left = hz.x - hz.width * 0.5;
      const top = hz.y - hz.height;

      ctx.save();
      // Base conduit junction pad (always visible, lineless flat slate)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(left - 4, hz.y - 8, hz.width + 8, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(left + 4, hz.y - 6, hz.width - 8, 3);

      if (phaseInfo.phase === 'telegraph') {
        const pulse = 0.45 + Math.sin(t * 0.35) * 0.3;
        const warnGrad = ctx.createLinearGradient(hz.x, top, hz.x, hz.y);
        warnGrad.addColorStop(0, 'rgba(245, 158, 11, 0.04)');
        warnGrad.addColorStop(1, `rgba(245, 158, 11, ${(0.34 * pulse).toFixed(3)})`);
        ctx.fillStyle = warnGrad;
        ctx.beginPath();
        ctx.roundRect(left, top, hz.width, hz.height, 6);
        ctx.fill();

        // Lineless amber warning bars
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.82 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(left + 6, hz.y - 16, hz.width - 12, 6, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(hz.x - 14, top + 8, 28, 6, 3);
        ctx.fill();
      } else if (phaseInfo.phase === 'active') {
        const flicker = 0.8 + Math.sin(t * 0.9 + i) * 0.2;
        const surgeGrad = ctx.createLinearGradient(hz.x, top, hz.x, hz.y);
        surgeGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.28 * flicker).toFixed(3)})`);
        surgeGrad.addColorStop(0.5, `rgba(253, 224, 71, ${(0.55 * flicker).toFixed(3)})`);
        surgeGrad.addColorStop(1, `rgba(245, 158, 11, ${(0.72 * flicker).toFixed(3)})`);
        ctx.fillStyle = surgeGrad;
        ctx.beginPath();
        ctx.roundRect(left - 2, top, hz.width + 4, hz.height, 8);
        ctx.fill();

        // Lineless inner bright core column + spark diamonds
        ctx.fillStyle = '#FEF9C3';
        ctx.globalAlpha = 0.85 * flicker;
        ctx.beginPath();
        ctx.roundRect(hz.x - hz.width * 0.16, top + 6, hz.width * 0.32, hz.height - 12, 4);
        ctx.fill();

        for (let s = 0; s < 3; s += 1) {
          const sx = hz.x + Math.sin(t * 0.45 + s * 2.1) * (hz.width * 0.34);
          const sy = top + ((t * 4 + s * 28) % Math.max(18, hz.height - 12));
          ctx.fillStyle = s % 2 === 0 ? '#FEF08A' : '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(sx, sy - 5);
          ctx.lineTo(sx + 4, sy);
          ctx.lineTo(sx, sy + 5);
          ctx.lineTo(sx - 4, sy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // 2. Render each physical breaker panel (number, label, lever state, 3 LEDs, nearby [E] prompt)
  const effectiveLeadId = getEffectiveStepLeadFighterId(
    mission,
    state.story.activeStepIndex
  );
  const isLeadHere = state.player.avatarId === effectiveLeadId;
  const prefix = spec.promptPrefix ?? 'Flip';
  const totalLeds = Math.max(3, spec.nodes.length);

  for (let i = 0; i < spec.nodes.length; i += 1) {
    const node = spec.nodes[i];
    if (node.x < viewLeft - 140 || node.x > viewRight + 140) continue;

    const isActivated = completedIds.includes(node.id);
    const isNearby = state.story.nearbyStoryWaypointId === `sw_node:${node.id}`;
    const panelW = 54;
    const panelH = 70;
    const px = node.x - panelW * 0.5;
    const py = node.y - panelH - 18;

    ctx.save();

    // Subtle ground contact shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(node.x, node.y - 2, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mounting post & base plate (strictly lineless flat fills)
    ctx.fillStyle = '#334155';
    ctx.fillRect(node.x - 6, node.y - 20, 12, 18);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(node.x - 16, node.y - 6, 32, 6, 3);
    ctx.fill();

    // Soft ambient status glow behind breaker housing
    if (errorBlinkOn) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
      ctx.beginPath();
      ctx.roundRect(px - 6, py - 6, panelW + 12, panelH + 12, 12);
      ctx.fill();
    } else if (isActivated) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
      ctx.beginPath();
      ctx.roundRect(px - 5, py - 5, panelW + 10, panelH + 10, 11);
      ctx.fill();
    } else if (isNearby) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.beginPath();
      ctx.roundRect(px - 5, py - 5, panelW + 10, panelH + 10, 11);
      ctx.fill();
    }

    // Breaker cabinet shadow plate & body
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, panelW, panelH, 8);
    ctx.fill();

    ctx.fillStyle = isActivated ? '#273A3B' : '#334155';
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 8);
    ctx.fill();

    // Subtle top bevel & recessed LED header bar
    ctx.fillStyle = isActivated ? '#365456' : '#475569';
    ctx.beginPath();
    ctx.roundRect(px + 3, py + 3, panelW - 6, 16, 5);
    ctx.fill();

    // Three LED progress indicators across header bar
    const ledSpacing = 12;
    const ledStartX = node.x - ((totalLeds - 1) * ledSpacing) * 0.5;
    const ledY = py + 11;
    for (let led = 0; led < totalLeds; led += 1) {
      const lx = ledStartX + led * ledSpacing;
      const isLitGreen = !errorBlinkOn && led < completedCount;
      if (errorBlinkOn) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.beginPath();
        ctx.arc(lx, ledY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
      } else if (isLitGreen) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
        ctx.beginPath();
        ctx.arc(lx, ledY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
      } else {
        ctx.fillStyle = '#1E293B';
      }
      ctx.beginPath();
      ctx.arc(lx, ledY, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Recessed face plate with bold breaker number (1, 2, 3)
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(px + 7, py + 24, 24, 28, 5);
    ctx.fill();

    ctx.fillStyle = errorBlinkOn
      ? '#FCA5A5'
      : isActivated
        ? '#86EFAC'
        : '#F8FAFC';
    ctx.font = '900 17px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(node.orderIndex), px + 19, py + 39);

    // Physical lever slot & handle (UP = idle/amber, DOWN = active/green)
    const slotX = px + 36;
    const slotY = py + 24;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(slotX, slotY, 10, 28, 4);
    ctx.fill();

    const leverKnobY = isActivated ? slotY + 21 : slotY + 7;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(slotX + 3, Math.min(slotY + 14, leverKnobY), 4, Math.abs(leverKnobY - (slotY + 14)) + 2);
    ctx.fillStyle = errorBlinkOn
      ? '#EF4444'
      : isActivated
        ? '#22C55E'
        : node.accentColor;
    ctx.beginPath();
    ctx.roundRect(slotX - 2, leverKnobY - 4, 14, 8, 3);
    ctx.fill();

    // Compact bottom nameplate inside housing
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(px + 6, py + 56, panelW - 12, 9, 3);
    ctx.fill();
    ctx.fillStyle = isActivated ? '#86EFAC' : '#CBD5E1';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isActivated ? 'ONLINE' : `SW-0${node.orderIndex}`, node.x, py + 60.5);

    ctx.restore();

    const promptLabel = isNearby
      ? isLeadHere
        ? isActivated
          ? `Breaker ${node.orderIndex} Active`
          : `${prefix} #${node.orderIndex}: ${node.label}`
        : `Switch to ${getColouriteById(effectiveLeadId).name}`
      : `#${node.orderIndex} ${node.label}`;

    drawLinelessStoryTag(
      ctx,
      node.x,
      py - 12,
      promptLabel,
      errorBlinkOn ? '#EF4444' : isActivated ? '#22C55E' : node.accentColor,
      isNearby,
      t + i * 13,
      false
    );
  }
}

/**
 * Renders the active main story mission objective beacon in world space
 * (subtle Spectrum Leak energy rings + diamond waypoint + interactive [E] badge),
 * plus compact lineless markers for eligible optional objectives & encounters.
 */
export function renderActiveStoryWaypoint(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  if (state.story.activeScene || !state.story.activeMissionId) return;
  const mission = getStoryMissionById(state.story.activeMissionId);
  const step = mission.steps[state.story.activeStepIndex];
  if (!step) return;

  // Always render eligible optional markers for the current area (secondary to primary objective)
  renderActiveStoryOptionalMarkers(ctx, state, viewLeft, viewRight);

  // When a physical switch sequence owns this step, its breaker panels replace the single waypoint orb
  if (step.switchSequence && step.switchSequence.nodes.length > 0) return;

  if (step.areaId !== state.areaId) return;
  if (step.x < viewLeft - 140 || step.x > viewRight + 140) return;

  const effectiveLeadId = getEffectiveStepLeadFighterId(
    mission,
    state.story.activeStepIndex
  );
  const isLeadHere = state.player.avatarId === effectiveLeadId;
  const t = state.frameCount;
  const pulse = (t % 70) / 70;
  const isNearby = state.story.nearbyStoryWaypointId === step.id;

  ctx.save();

  // Subtle vertical spectrum beam so the objective is unmistakable from across the street
  const beamGrad = ctx.createLinearGradient(step.x, step.y - 240, step.x, step.y);
  beamGrad.addColorStop(0, 'rgba(147, 51, 234, 0)');
  beamGrad.addColorStop(0.65, isLeadHere ? 'rgba(147, 51, 234, 0.14)' : 'rgba(148, 163, 184, 0.08)');
  beamGrad.addColorStop(1, isLeadHere ? 'rgba(147, 51, 234, 0.34)' : 'rgba(148, 163, 184, 0.18)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(step.x - 32, step.y - 240, 64, 240);

  // Expanding violet/accent ground pulse ring
  ctx.strokeStyle = isLeadHere ? step.accentColor : '#64748B';
  ctx.globalAlpha = (1 - pulse) * 0.75;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(step.x, step.y - 3, 22 + pulse * 42, 7 + pulse * 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Core glowing anomaly orb/diamond
  ctx.globalAlpha = 1;
  const orbY = step.y - 86 + Math.sin(t * 0.09) * 8;

  // Crackling static arcs around the Spectrum Leak anomaly
  if (isLeadHere) {
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const ang = t * 0.06 + i * ((Math.PI * 2) / 3);
      const sx = step.x + Math.cos(ang) * 20;
      const sy = orbY + Math.sin(ang) * 20;
      const ex = step.x + Math.cos(ang + 0.5) * 32;
      const ey = orbY + Math.sin(ang + 0.5) * 28;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo((sx + ex) * 0.5 + Math.sin(t + i) * 5, (sy + ey) * 0.5 - 4);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  }

  // Ink-framed diamond marker
  ctx.translate(step.x, orbY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isLeadHere ? step.accentColor : '#94A3B8';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-13, -13, 26, 26, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FAF6EC';
  ctx.beginPath();
  ctx.roundRect(-5, -5, 10, 10, 2);
  ctx.fill();
  ctx.restore();

  const isHandoff = Boolean(
    step.switchLeadToFighterId && step.switchLeadToFighterId !== mission.leadFighterId
  );
  const label = isNearby
    ? isLeadHere
      ? step.promptText
      : isHandoff
        ? `Switch to ${getColouriteById(effectiveLeadId).name} & Continue`
        : `Switch to ${getColouriteById(effectiveLeadId).name}`
    : isLeadHere
      ? `M${mission.missionNumber} · ${step.markerLabel}`
      : isHandoff
        ? `Handoff: ${getColouriteById(effectiveLeadId).name}`
        : `Switch to ${getColouriteById(effectiveLeadId).name}`;

  drawFloatingStoryBadge(
    ctx,
    step.x,
    step.y - 196,
    label,
    isLeadHere ? step.accentColor : '#64748B',
    isNearby,
    t
  );
}

/**
 * Renders subtle ambient Spectrum Leak world-shift cues in Act II areas
 * (Town Centre, School Hallway, Sandy Desert) after Act I is completed,
 * plus stabilised amber-teal diagnostic console pulses in Turquoise's Lab after M7.
 */
export function renderAct2WorldShiftOverlay(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const t = state.frameCount;

  // Post-M7 stabilised amber-teal diagnostic console readout glow in Turquoise's Lab
  if (
    state.areaId === 'turquoises_lab' &&
    state.story.completedMissionIds.includes('m7_emergency_lab_briefing')
  ) {
    const cx = 1415;
    if (cx >= viewLeft - 220 && cx <= viewRight + 220) {
      ctx.save();
      const pulse = 0.55 + Math.sin(t * 0.08) * 0.25;
      const grad = ctx.createRadialGradient(cx, -148, 8, cx, -148, 128);
      grad.addColorStop(0, `rgba(0, 240, 138, ${(0.24 * pulse).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(245, 158, 11, ${(0.12 * pulse).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, -148, 128, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rising waveform bars above the diagnostic bay
      ctx.strokeStyle = `rgba(0, 240, 138, ${(0.48 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -36; i <= 36; i += 6) {
        const wy = -182 + Math.sin(t * 0.14 + i * 0.18) * 7;
        if (i === -36) ctx.moveTo(cx + i, wy);
        else ctx.lineTo(cx + i, wy);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  if (!isAct2WorldShiftArea(state.areaId, state.story.act1Completed)) {
    return;
  }

  // Subtle ambient Spectrum Leak violet/cyan drift wisps spaced cleanly across the visible slice
  ctx.save();
  const startStep = Math.floor(Math.max(120, viewLeft) / 260) * 260;
  const endX = Math.min(state.area.worldWidth - 120, viewRight + 80);

  for (let wx = startStep; wx <= endX; wx += 260) {
    const phase = t * 0.035 + wx * 0.017;
    const x = wx + Math.sin(phase) * 22;
    const y = -235 - ((wx * 31) % 135) + Math.cos(phase * 1.2) * 14;
    const isCyan = (wx / 260) % 2 === 0;
    const alpha = 0.16 + Math.abs(Math.sin(phase * 0.9)) * 0.14;

    ctx.fillStyle = isCyan
      ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
      : `rgba(168, 85, 247, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 6.5, Math.sin(phase) * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Fine crackling Prism static filament
    ctx.strokeStyle = isCyan
      ? `rgba(125, 211, 252, ${(alpha * 1.35).toFixed(3)})`
      : `rgba(216, 180, 254, ${(alpha * 1.35).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x - 2, y - 5);
    ctx.lineTo(x + 5, y + 4);
    ctx.lineTo(x + 14, y - 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders Turquoise's Stabiliser Relay side-mission props in the current area.
 */
export function renderAreaSideRelays(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const relays = ALL_STORY_SIDE_MISSIONS.filter((r) => r.areaId === state.areaId);
  if (relays.length === 0) return;

  for (const relay of relays) {
    if (relay.x < viewLeft - 110 || relay.x > viewRight + 110) continue;
    const calibrated = state.story.completedSideMissionIds.includes(relay.id);
    const isNearby = state.story.nearbySideRelayId === relay.id && !state.story.activeScene;
    const t = state.frameCount;

    ctx.save();
    ctx.translate(relay.x, relay.y);

    // Contact shadow
    ctx.fillStyle = 'rgba(12, 12, 16, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base tripod pedestal
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 44, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Relay vertical mast
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-9, -78, 18, 64, 4);
    ctx.fill();
    ctx.stroke();

    // Copper coil rings
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-13, -64, 26, 7);
    ctx.strokeRect(-13, -64, 26, 7);
    ctx.fillRect(-13, -46, 26, 7);
    ctx.strokeRect(-13, -46, 26, 7);

    // Top emitter dome (sparking violet when uncalibrated, steady Turquoise teal when calibrated)
    const glowColor = calibrated ? '#00F08A' : '#A855F7';
    const pulseR = 14 + Math.sin(t * 0.14) * (calibrated ? 2 : 5);
    ctx.fillStyle = calibrated ? 'rgba(0, 240, 138, 0.25)' : 'rgba(168, 85, 247, 0.3)';
    ctx.beginPath();
    ctx.arc(0, -90, pulseR + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = glowColor;
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -90, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle status spark / check
    if (!calibrated) {
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 2;
      const a = t * 0.12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, -90 + Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a + 0.6) * 24, -90 + Math.sin(a + 0.6) * 22);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-4.5, -90);
      ctx.lineTo(-1, -86.5);
      ctx.lineTo(5, -93.5);
      ctx.stroke();
    }

    ctx.restore();

    if (!state.story.activeScene && !calibrated) {
      drawFloatingStoryBadge(
        ctx,
        relay.x,
        relay.y - 192,
        isNearby ? relay.promptText : 'Turquoise Relay',
        '#00F08A',
        isNearby,
        t
      );
    }
  }
}

function drawActorGestureOverlay(
  ctx: CanvasRenderingContext2D,
  actor: StoryStageActorRuntime,
  frameCount: number
): void {
  const gesture: StoryActorGesture = actor.gesture;
  if (gesture === 'none') return;

  const dir = actor.facing;
  const t = frameCount;

  ctx.save();
  ctx.translate(actor.x, actor.y);

  if (gesture === 'orb_twirl') {
    // Black's hovering dark Jail Orb orbiting near his outstretched hand with violet static
    const orbitX = dir * 40 + Math.cos(t * 0.14) * 10;
    const orbitY = -88 + Math.sin(t * 0.14) * 12;

    ctx.fillStyle = 'rgba(147, 51, 234, 0.28)';
    ctx.beginPath();
    ctx.arc(orbitX, orbitY, 21 + Math.sin(t * 0.2) * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(orbitX, orbitY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gloss highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(orbitX - 4, orbitY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (gesture === 'rulebook_point') {
    // Blue's iconic "Guidelines for a Kid-Friendly Cartoon" booklet
    const bx = dir * 32;
    const by = -94 + Math.sin(t * 0.12) * 3;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(dir * 0.14);
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-13, -17, 26, 34, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(-13, -17, 6, 34);
    ctx.fillStyle = '#14151C';
    ctx.fillRect(-3, -9, 12, 3);
    ctx.fillRect(-3, -3, 10, 2.5);
    ctx.fillRect(-3, 3, 11, 2.5);
    ctx.restore();
  } else if (gesture === 'crimson_flare') {
    // Red's blazing crimson + Prism violet energy aura
    const pulse = 0.65 + Math.sin(t * 0.22) * 0.35;
    ctx.strokeStyle = `rgba(239, 68, 68, ${(0.55 * pulse).toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -76, 38 + pulse * 10, 74 + pulse * 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(168, 85, 247, ${(0.6 * pulse).toFixed(2)})`;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const ang = t * 0.12 + i * (Math.PI * 0.5);
      const r1 = 36;
      const r2 = 54 + Math.sin(t * 0.25 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, -78 + Math.sin(ang) * 48);
      ctx.lineTo(Math.cos(ang + 0.15) * r2, -78 + Math.sin(ang + 0.15) * 62);
      ctx.stroke();
    }
  } else if (gesture === 'composed_back') {
    // Subtle analytical cyan telemetry glint beside White
    const gx = dir * 28;
    const gy = -82 + Math.sin(t * 0.08) * 2.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx - 12, gy - 9, 24, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(gx - 8, gy + 2);
    ctx.lineTo(gx - 3, gy - 4);
    ctx.lineTo(gx + 2, gy + 3);
    ctx.lineTo(gx + 8, gy - 3);
    ctx.stroke();
  } else if (gesture === 'nervous_bounce') {
    // Little cartoon motion lines at Orange's feet
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const hop = Math.abs(Math.sin(t * 0.24)) * 6;
    ctx.beginPath();
    ctx.moveTo(-26, -6 - hop);
    ctx.lineTo(-18, -12 - hop);
    ctx.moveTo(26, -6 - hop);
    ctx.lineTo(18, -12 - hop);
    ctx.stroke();
  } else if (gesture === 'intercom_wave') {
    // Expanding Turquoise teal radio waves
    const phase = (t % 40) / 40;
    ctx.strokeStyle = `rgba(0, 240, 138, ${(1 - phase).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -135, 16 + phase * 34, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }

  ctx.restore();
}

function drawComicPopup(
  ctx: CanvasRenderingContext2D,
  actor: StoryStageActorRuntime,
  frameCount: number
): void {
  const popup: StoryComicPopup = actor.popup;
  if (popup === 'none') return;

  const def = getColouriteById(actor.id);
  const topY = actor.y - Math.round(168 * def.heightScale) + Math.sin(frameCount * 0.16) * 3;
  const px = actor.x + actor.facing * 24;

  ctx.save();
  ctx.translate(px, topY);

  if (popup === 'alert' || popup === 'question') {
    ctx.fillStyle = popup === 'alert' ? '#FACC15' : '#38BDF8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-14, -18, 28, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14151C';
    ctx.font = '900 18px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(popup === 'alert' ? '!' : '?', 0, -3.5);
  } else if (popup === 'anger') {
    // Classic comic cross-vein anger mark
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    const s = 9;
    ctx.beginPath();
    ctx.moveTo(-s, -s);
    ctx.quadraticCurveTo(-2, -2, -s, s * 0.1);
    ctx.moveTo(s, -s);
    ctx.quadraticCurveTo(2, -2, s, s * 0.1);
    ctx.moveTo(-s * 0.8, s);
    ctx.quadraticCurveTo(0, 2, s * 0.8, s);
    ctx.stroke();
  } else if (popup === 'sparks') {
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = frameCount * 0.14 + i * (Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, -4 + Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 16, -4 + Math.sin(a) * 16);
      ctx.stroke();
    }
  } else if (popup === 'sweat') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(9, -2, 0, 6);
    ctx.quadraticCurveTo(-9, -2, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawActiveBeatFx(
  ctx: CanvasRenderingContext2D,
  sceneRt: ActiveStorySceneRuntime,
  frameCount: number
): void {
  const beat = sceneRt.choiceResponseBeat ?? sceneRt.scene.beats[sceneRt.beatIndex];
  if (!beat) return;
  const fx: StoryBeatFx = beat.fx ?? 'none';
  if (fx === 'none') return;

  const cx = sceneRt.anchorX;
  const cy = sceneRt.anchorY - 82;

  ctx.save();
  if (fx === 'shockwave') {
    const progress = Math.min(1, sceneRt.beatFrame / 42);
    const alpha = Math.max(0, (1 - progress) * 0.72);
    if (alpha > 0.01) {
      ctx.strokeStyle = `rgba(147, 51, 234, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 7 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(cx, cy, 35 + progress * 340, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(216, 180, 254, ${(alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 + progress * 250, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (fx === 'violet_sparks') {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.78)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const seed = i * 67 + Math.floor(frameCount / 6) * 19;
      const sx = cx - 180 + (seed % 360);
      const sy = cy - 90 + ((seed * 7) % 150);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 10, sy - 8);
      ctx.lineTo(sx + 4, sy - 16);
      ctx.lineTo(sx + 16, sy - 24);
      ctx.stroke();
    }
  } else if (fx === 'static_flicker') {
    const alpha = 0.09 + Math.abs(Math.sin(frameCount * 0.35)) * 0.1;
    ctx.fillStyle = `rgba(147, 51, 234, ${alpha.toFixed(3)})`;
    for (let i = 0; i < 5; i++) {
      const bandY = cy - 170 + ((frameCount * 9 + i * 74) % 260);
      ctx.fillRect(cx - 320, bandY, 640, 5);
    }
  } else if (fx === 'crimson_flare') {
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 220);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.24)');
    grad.addColorStop(0.55, 'rgba(147, 51, 234, 0.12)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStoryDustPuffs(
  ctx: CanvasRenderingContext2D,
  sceneRt: ActiveStorySceneRuntime
): void {
  if (sceneRt.dustPuffs.length === 0) return;
  ctx.save();
  for (const p of sceneRt.dustPuffs) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStoryImpactRings(
  ctx: CanvasRenderingContext2D,
  sceneRt: ActiveStorySceneRuntime
): void {
  if (sceneRt.impactRings.length === 0) return;
  ctx.save();
  for (const ring of sceneRt.impactRings) {
    const alpha = Math.max(0, Math.min(1, ring.life / ring.maxLife));
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 4.5 * alpha + 1.5;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.radius, ring.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.65;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.radius * 0.68, ring.radius * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStoryComicCallouts(
  ctx: CanvasRenderingContext2D,
  sceneRt: ActiveStorySceneRuntime
): void {
  if (sceneRt.comicCallouts.length === 0) return;
  ctx.save();
  for (const callout of sceneRt.comicCallouts) {
    const elapsed = callout.maxLife - callout.life;
    const popScale =
      elapsed < 6
        ? 0.45 + (elapsed / 6) * 0.72
        : elapsed < 11
          ? 1.17 - ((elapsed - 6) / 5) * 0.17
          : 1.0;
    const fadeAlpha = callout.life < 10 ? Math.max(0, callout.life / 10) : 1;
    const riseY = Math.min(14, elapsed * 0.45);
    const s = popScale * callout.scale;

    ctx.save();
    ctx.globalAlpha = fadeAlpha;
    ctx.translate(callout.x, callout.y - riseY);
    ctx.rotate(callout.rotation);
    ctx.scale(s, s);

    ctx.font = '900 22px "Bricolage Grotesque", sans-serif';
    const textW = ctx.measureText(callout.text).width;
    const rx = Math.max(44, textW * 0.66 + 18);
    const ry = 28;
    const spikes = 12;

    const traceStarburst = (ox: number, oy: number, scaleMult = 1): void => {
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i / (spikes * 2)) * Math.PI * 2 - Math.PI * 0.5;
        const isTip = i % 2 === 0;
        const tipVariance = isTip ? (i % 4 === 0 ? 1.14 : 0.96) : 0.64;
        const px = ox + Math.cos(ang) * rx * tipVariance * scaleMult;
        const py = oy + Math.sin(ang) * ry * tipVariance * scaleMult;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Hard ink comic drop-shadow
    ctx.fillStyle = '#14151C';
    traceStarburst(4, 4, 1.03);
    ctx.fill();

    // Outer vivid starburst fill + crisp comic outline
    ctx.fillStyle = callout.color;
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    traceStarburst(0, 0, 1);
    ctx.fill();
    ctx.stroke();

    // Inner accent starburst flash
    ctx.fillStyle = callout.accentColor;
    ctx.globalAlpha = fadeAlpha * 0.88;
    traceStarburst(0, 0, 0.72);
    ctx.fill();

    // Punchy outlined comic lettering
    ctx.globalAlpha = fadeAlpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#14151C';
    ctx.strokeText(callout.text, 0, 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(callout.text, 0, 1);

    ctx.restore();
  }
  ctx.restore();
}

function drawStoryMotionAccents(
  ctx: CanvasRenderingContext2D,
  actor: StoryStageActorRuntime,
  frameCount: number
): void {
  const isFastMove = Math.abs(actor.vx) > 3.6 || actor.knockbackActive;
  if (isFastMove || (actor.pose === 'clash_lunge' && actor.poseFrame < 24)) {
    const trailDir = Math.abs(actor.vx) > 0.5 ? -Math.sign(actor.vx) : -actor.facing;
    ctx.save();
    ctx.strokeStyle = actor.knockbackActive
      ? 'rgba(250, 204, 21, 0.85)'
      : 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = actor.knockbackActive ? 3.2 : 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ly = actor.y - 26 - i * 18;
      const lx = actor.x + trailDir * (20 + ((frameCount * 3 + i * 11) % 16));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + trailDir * (24 + i * 6), ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Vertical drop-in wind streaks when an actor plummets in from above
  if (!actor.grounded && actor.vy > 3.2 && actor.slamPending) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const sx = actor.x + i * 18;
      const sy = actor.y - 110 - Math.abs(i) * 14;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 34);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (actor.pose === 'shock_jolt' && actor.poseFrame < 26) {
    const t = actor.poseFrame / 26;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 241, 118, ${(1 - t) * 0.9})`;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    const cx = actor.x;
    const cy = actor.y - 98;
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
      const r1 = 22 + t * 8;
      const r2 = 34 + t * 14;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Renders 60fps animated in-world stage actors, spatial locomotion, entrances/exits,
 * knockbacks/slams, hit-stop vibration, expressive poses, listener reactions,
 * dust puffs, impact shockwaves, signature gestures, comic popups, and ink-comic starbursts.
 */
export function renderStoryStageActors(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const sceneRt = state.story.activeScene;
  if (!sceneRt) return;

  drawActiveBeatFx(ctx, sceneRt, state.frameCount);
  drawStoryImpactRings(ctx, sceneRt);
  drawStoryDustPuffs(ctx, sceneRt);

  const hitStopShiver =
    sceneRt.hitStopFrames > 0 ? (sceneRt.hitStopFrames % 2 === 0 ? 2.4 : -2.4) : 0;

  for (const actor of sceneRt.actors) {
    if (!actor.visible) continue;
    const def = getColouriteById(actor.id);
    const isMoving = actor.moveSpeedRatio > 0.08;
    const bounceOffset =
      actor.grounded && !isMoving && actor.gesture === 'nervous_bounce'
        ? Math.abs(Math.sin(state.frameCount * 0.22)) * 5.5
        : actor.grounded && !isMoving && actor.isSpeaking && actor.pose !== 'facepalm'
          ? Math.abs(Math.sin(state.frameCount * 0.22)) * 2.2
          : 0;

    const shiverX =
      hitStopShiver !== 0 &&
      (actor.knockbackActive || actor.pose === 'clash_lunge' || actor.pose === 'shock_jolt')
        ? hitStopShiver
        : 0;

    drawStoryMotionAccents(ctx, actor, state.frameCount);

    const effectivePose =
      actor.landSquashFrames > 4 && actor.pose === 'idle' ? 'land_crouch' : actor.pose;

    if (def.playableFighterId) {
      const focusWeight =
        actor.mood === 'intense' ||
        actor.mood === 'annoyed' ||
        effectivePose === 'rage_shake' ||
        effectivePose === 'clash_lunge'
          ? 0.92
          : actor.isSpeaking
            ? 0.45
            : 0.14;
      const actionState: 'idle' | 'walk' | 'jump' | 'fall' = !actor.grounded
        ? actor.vy < 0
          ? 'jump'
          : 'fall'
        : isMoving
          ? 'walk'
          : 'idle';

      renderExplorationAvatar(ctx, {
        id: def.playableFighterId,
        scale: EXPLORATION_PHYSICS.avatarScale,
        x: actor.x + shiverX,
        y: actor.y - bounceOffset,
        vx: actor.vx,
        vy: actor.vy,
        facing: actor.facing,
        grounded: actor.grounded,
        actionState,
        walkCycle: actor.walkCycle,
        moveSpeedRatio: actor.moveSpeedRatio,
        sprintBlend: actor.sprintBlend,
        doubleJumpCueFrames: 0,
        expression: {
          focus: focusWeight,
          airborne: actor.grounded ? 0 : 1,
          airDir: actor.vy < 0 ? -1 : 1,
          landImpact: actor.landSquashFrames / 12,
        },
        squashX: actor.squashX * (actor.isSpeaking && !isMoving ? 1.015 : 1),
        squashY: actor.squashY * (actor.isSpeaking && !isMoving ? 0.988 : 1),
        frameCount: state.frameCount,
        shadowSurfaceY: actor.groundY,
        storyPose: effectivePose,
        storyPoseFrame: actor.poseFrame,
        storyReaction: actor.reaction,
        storyReactionFrame: actor.reactionFrame,
        storySpeaking: actor.isSpeaking,
        storyMood: actor.mood,
      });
    } else {
      const tempNpc: ExplorationNpcRuntime = {
        id: actor.id,
        x: actor.x + shiverX,
        y: actor.y - bounceOffset,
        vx: actor.vx,
        facing: actor.facing,
        walkCycle: actor.walkCycle,
        moveBlend: actor.moveSpeedRatio,
        paceDir: actor.facing,
        pauseFrames: 60,
        blinkTimer: 90,
        isBlinking: (state.frameCount + actor.id.charCodeAt(0) * 13) % 150 < 6,
        mood: actor.mood,
      };
      drawLinelessColouriteNpc(ctx, def, tempNpc, state.frameCount, actor.isSpeaking, {
        pose: effectivePose,
        poseFrame: actor.poseFrame,
        reaction: actor.reaction,
        reactionFrame: actor.reactionFrame,
        grounded: actor.grounded,
        vy: actor.vy,
        groundY: actor.groundY,
        squashX: actor.squashX,
        squashY: actor.squashY,
      });
    }

    drawActorGestureOverlay(ctx, actor, state.frameCount);
    drawComicPopup(ctx, actor, state.frameCount);
  }

  // Render bold ink-comic starburst impact callouts on top of the cast so they pop cleanly
  drawStoryComicCallouts(ctx, sceneRt);
}

/**
 * Renders subtle top & bottom cinema letterbox bars during Story Theater scenes.
 */
export function renderStoryCinemaLetterbox(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  width: number,
  height: number
): void {
  const alpha = state.story.letterboxAlpha;
  if (alpha <= 0.01) return;

  const barH = Math.round(Math.min(38, height * 0.048) * alpha);
  ctx.save();
  ctx.fillStyle = `rgba(20, 21, 28, ${(0.9 * alpha).toFixed(3)})`;
  ctx.fillRect(0, 0, width, barH);
  ctx.fillRect(0, height - barH, width, barH);
  ctx.restore();
}
