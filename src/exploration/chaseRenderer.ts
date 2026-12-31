import { renderExplorationAvatar } from '../engine/renderer';
import { FighterId } from '../engine/types';
import { getColouriteById } from './colourites';
import { EXPLORATION_PHYSICS, getFloorYAt, queryAreaColliders } from './engine';
import { drawLinelessColouriteNpc } from './npcRenderer';
import {
  ActiveStoryChaseRuntime,
  ExplorationNpcRuntime,
  ExplorationState,
  SolidCollider,
} from './types';

const PLAYABLE_FIGHTER_IDS = new Set<string>([
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
]);

function roundRectFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
  ctx.fill();
}

const chaseShadowQueryScratch: SolidCollider[] = [];

function findChaseActorShadowY(state: ExplorationState, actorX: number, actorY: number): number {
  let best = getFloorYAt(state.area, actorX);
  const colliders = queryAreaColliders(
    state,
    actorX - 12,
    actorX + 12,
    Math.min(actorY - 6, best - 6),
    Math.max(actorY + 4, best + 4),
    chaseShadowQueryScratch
  );
  for (let i = 0; i < colliders.length; i += 1) {
    const col = colliders[i];
    if (actorX >= col.x - 10 && actorX <= col.x + col.width + 10) {
      if (col.y >= actorY - 4 && col.y < best) {
        best = col.y;
      }
    }
  }
  return best;
}

/**
 * Strictly lineless finish / escape gate marker rendered directly in world space.
 * Zero black or dark ink strokes — uses pure flat fills, soft translucent light beams,
 * and layered tonal chevrons matching COLOURS' lineless art style.
 */
function drawLinelessFinishGate(
  ctx: CanvasRenderingContext2D,
  chase: ActiveStoryChaseRuntime,
  frameCount: number,
  viewLeft: number,
  viewRight: number
): void {
  const { spec } = chase;
  const gx = spec.finishX;
  if (gx < viewLeft - 140 || gx > viewRight + 140) return;

  const isEscape = spec.mode === 'escape';
  const beamColor = isEscape ? '#10B981' : '#EF4444';
  const brightColor = isEscape ? '#6EE7B7' : '#FCA5A5';
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);

  ctx.save();

  // Soft vertical light column (lineless)
  const grad = ctx.createLinearGradient(gx, -300, gx, 0);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.55, isEscape ? 'rgba(16, 185, 129, 0.18)' : 'rgba(239, 68, 68, 0.16)');
  grad.addColorStop(1, isEscape ? 'rgba(16, 185, 129, 0.42)' : 'rgba(239, 68, 68, 0.36)');
  ctx.fillStyle = grad;
  ctx.fillRect(gx - 28, -300, 56, 300);

  // Inner bright core ribbon
  ctx.fillStyle = brightColor;
  ctx.globalAlpha = 0.28 + pulse * 0.16;
  ctx.fillRect(gx - 5, -240, 10, 240);

  // Floor threshold pad (layered flat ovals)
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = beamColor;
  ctx.beginPath();
  ctx.ellipse(gx, 0, 34 + pulse * 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.ellipse(gx, 0, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating lineless banner sign above finish gate
  ctx.globalAlpha = 1;
  const bob = Math.sin(frameCount * 0.11) * 4;
  const label = isEscape ? 'FINISH LINE' : 'ESCAPE LINE';
  ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
  const tw = ctx.measureText(label).width;
  const pw = tw + 24;
  const ph = 24;
  const bx = gx - pw * 0.5;
  const by = -226 + bob;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  roundRectFill(ctx, bx + 2, by + 3, pw, ph, 8);
  ctx.fillStyle = beamColor;
  roundRectFill(ctx, bx, by, pw, ph, 8);
  ctx.fillStyle = brightColor;
  ctx.globalAlpha = 0.35;
  roundRectFill(ctx, bx + 4, by + 2, pw - 8, 5, 3);

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, gx, by + ph * 0.5 + 0.5);

  // Animated directional chevron strip under banner
  const dir = spec.direction;
  for (let i = 0; i < 3; i += 1) {
    const cAlpha = 0.32 + 0.6 * (((frameCount * 0.08 + i * 0.33) % 1));
    const cx = gx - dir * 14 + dir * i * 14;
    const cy = by + ph + 14;
    ctx.fillStyle = brightColor;
    ctx.globalAlpha = cAlpha;
    ctx.beginPath();
    ctx.moveTo(cx + dir * 6, cy);
    ctx.lineTo(cx - dir * 4, cy - 6);
    ctx.lineTo(cx - dir * 4, cy + 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Strictly lineless dust puffs & speed ribbons spawned deterministically during chases.
 */
function drawLinelessChaseTrails(
  ctx: CanvasRenderingContext2D,
  chase: ActiveStoryChaseRuntime,
  viewLeft: number,
  viewRight: number
): void {
  if (chase.trailParticles.length === 0) return;
  ctx.save();
  for (const p of chase.trailParticles) {
    if (p.x < viewLeft - 80 || p.x > viewRight + 80) continue;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.fillStyle = p.color;
    if (p.kind === 'dust') {
      ctx.globalAlpha = alpha * 0.62;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = alpha * 0.52;
      roundRectFill(ctx, p.x - p.width * 0.5, p.y - p.radius * 0.5, p.width, p.radius, p.radius * 0.5);
    }
  }
  ctx.restore();
}

/**
 * Renders the chase runner or pursuer using the game's existing playable avatar rig
 * or lineless Colourite NPC rig, plus a clean lineless overhead role chevron.
 */
function drawChaseActor(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  chase: ActiveStoryChaseRuntime,
  viewLeft: number,
  viewRight: number
): void {
  const { spec, actor } = chase;
  if (actor.x < viewLeft - 140 || actor.x > viewRight + 140) return;

  const shadowY = findChaseActorShadowY(state, actor.x, actor.y);
  let squashX = 1;
  let squashY = 1;
  if (actor.landingSquashFrames > 0) {
    const t = actor.landingSquashFrames / 7;
    squashX = 1 + t * 0.11;
    squashY = 1 - t * 0.09;
  } else if (!actor.grounded && actor.vy < -4) {
    squashX = 0.94;
    squashY = 1.06;
  }

  if (PLAYABLE_FIGHTER_IDS.has(actor.id)) {
    const actionState: 'idle' | 'walk' | 'jump' | 'fall' = !actor.grounded
      ? actor.vy < 0
        ? 'jump'
        : 'fall'
      : actor.moveBlend > 0.05
        ? 'walk'
        : 'idle';

    renderExplorationAvatar(ctx, {
      id: actor.id as FighterId,
      scale: EXPLORATION_PHYSICS.avatarScale,
      x: actor.x,
      y: actor.y,
      vx: actor.vx,
      vy: actor.vy,
      facing: actor.facing,
      grounded: actor.grounded,
      actionState,
      walkCycle: actor.walkCycle,
      moveSpeedRatio: actor.moveBlend,
      sprintBlend: actor.sprintBlend,
      doubleJumpCueFrames: 0,
      expression: {
        focus: 1,
        airborne: actor.grounded ? 0 : 1,
        airDir: actor.grounded ? 0 : actor.vy < 0 ? 1 : -1,
        landImpact: actor.landingSquashFrames / 7,
      },
      squashX,
      squashY,
      frameCount: state.frameCount,
      shadowSurfaceY: shadowY,
    });
  } else {
    const def = getColouriteById(actor.id);
    const pseudoNpc: ExplorationNpcRuntime = {
      id: actor.id,
      x: actor.x,
      y: actor.y,
      vx: actor.vx,
      facing: actor.facing,
      mood: spec.mode === 'pursuit' ? 'nervous' : 'intense',
      walkCycle: actor.walkCycle,
      moveBlend: actor.moveBlend,
      paceDir: actor.facing,
      pauseFrames: 0,
      blinkTimer: 120,
      isBlinking: false,
    };
    drawLinelessColouriteNpc(ctx, def, pseudoNpc, state.frameCount, false, {
      grounded: actor.grounded,
      groundY: shadowY,
      vy: actor.vy,
      pose: actor.grounded ? 'run' : 'jump',
      poseFrame: chase.elapsedFrames,
      reaction: 'none',
      reactionFrame: 0,
      squashX,
      squashY,
    });
  }

  // Strictly lineless overhead chase chevron & role badge
  const bob = Math.sin(state.frameCount * 0.16) * 3.5;
  const tagY = actor.y - 148 + bob;
  const badgeColor = spec.mode === 'pursuit' ? '#EF4444' : '#F59E0B';
  const tagText = spec.mode === 'pursuit' ? `CATCH ${spec.actorName.toUpperCase()}` : `${spec.actorName.toUpperCase()} CHASING`;

  ctx.save();
  ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
  const tw = ctx.measureText(tagText).width;
  const pw = tw + 18;
  const ph = 20;

  // Soft drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  roundRectFill(ctx, actor.x - pw * 0.5 + 1.5, tagY - ph + 2.5, pw, ph, 7);
  // Flat badge body
  ctx.fillStyle = badgeColor;
  roundRectFill(ctx, actor.x - pw * 0.5, tagY - ph, pw, ph, 7);
  // Downward pointer triangle (lineless)
  ctx.beginPath();
  ctx.moveTo(actor.x - 5, tagY);
  ctx.lineTo(actor.x + 5, tagY);
  ctx.lineTo(actor.x, tagY + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, actor.x, tagY - ph * 0.5 + 0.5);
  ctx.restore();
}

/**
 * Renders world-space lineless chase visuals: finish gate, speed trails, and chase actor.
 */
export function renderActiveStoryChaseWorld(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const chase = state.story.activeChase;
  if (!chase) return;

  drawLinelessFinishGate(ctx, chase, state.frameCount, viewLeft, viewRight);
  drawLinelessChaseTrails(ctx, chase, viewLeft, viewRight);
  drawChaseActor(ctx, state, chase, viewLeft, viewRight);
}

/**
 * Strictly lineless screen-space directional edge pointer when the chase target/pursuer
 * leaves the visible camera frustum.
 */
export function renderChaseOffscreenIndicator(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  width: number,
  height: number,
  viewLeft: number,
  viewRight: number
): void {
  const chase = state.story.activeChase;
  if (!chase || chase.status !== 'active') return;

  const { spec, actor } = chase;
  const isRightOffscreen = actor.x > viewRight - 18;
  const isLeftOffscreen = actor.x < viewLeft + 18;
  if (!isRightOffscreen && !isLeftOffscreen) return;

  const dir = isRightOffscreen ? 1 : -1;
  const edgeX = isRightOffscreen ? width - 22 : 22;
  const centerY = Math.max(120, Math.min(height - 140, height * 0.52));
  const distMeters = Math.max(1, Math.round(Math.abs(actor.x - state.player.x) / 28));
  const pulse = 0.5 + 0.5 * Math.sin(state.frameCount * 0.2);

  const badgeBg = spec.mode === 'pursuit' ? '#EF4444' : '#F59E0B';
  const label = `${spec.actorName} · ${distMeters}m`;

  ctx.save();
  ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
  const tw = ctx.measureText(label).width;
  const pillW = tw + 30;
  const pillH = 30;
  const px = isRightOffscreen ? edgeX - pillW - 10 : edgeX + 10;
  const py = centerY - pillH * 0.5;

  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  roundRectFill(ctx, px + 2, py + 3, pillW, pillH, 10);

  // Flat pill body (lineless)
  ctx.fillStyle = badgeBg;
  roundRectFill(ctx, px, py, pillW, pillH, 10);

  // Actor color swatch dot inside pill
  const dotX = isRightOffscreen ? px + 14 : px + pillW - 14;
  ctx.fillStyle = spec.actorColor;
  ctx.beginPath();
  ctx.arc(dotX, centerY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp directional arrow triangle at edge
  const arrowTipX = edgeX + dir * (2 + pulse * 3);
  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.moveTo(arrowTipX, centerY);
  ctx.lineTo(arrowTipX - dir * 10, centerY - 9);
  ctx.lineTo(arrowTipX - dir * 10, centerY + 9);
  ctx.closePath();
  ctx.fill();

  // Text
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textX = isRightOffscreen ? px + pillW * 0.5 + 6 : px + pillW * 0.5 - 6;
  ctx.fillText(label, textX, centerY + 0.5);
  ctx.restore();
}
