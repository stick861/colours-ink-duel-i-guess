import {
  DynamicEventDefinition,
  getActiveDynamicEventForArea,
  getDynamicEventDayKey,
} from './dynamicEvents';
import { getFloorYAt } from './engine';
import { ExplorationState } from './types';

/**
 * Update 2D.5 Phase 3 — Strictly Lineless Dynamic Neighbourhood Event World Renderer.
 *
 * Art discipline:
 * - Zero `stroke`, `strokeRect`, `strokeText`, or `setLineDash` calls anywhere.
 * - Pure flat-fill silhouettes, warm tonal shading, and gentle ambient motion
 *   matching COLOURS's hand-crafted 2D exploration aesthetic.
 * - Drawn cleanly in world space behind characters so actors and interactable
 *   prompts always read with crisp foreground clarity.
 */

function drawSoftCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 1
): void {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoundedFlatRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.fill();
}

function drawEventFocusBeacon(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number,
  accentColor: string,
  participatedToday: boolean
): void {
  // Subtle ground shadow & gently breathing star-diamond marker when unvisited today
  drawSoftCircle(ctx, x, groundY - 3, 28, '#14151C', 0.1);
  if (participatedToday) return;

  const bob = Math.sin(t * 2.8) * 4;
  const markerY = groundY - 122 + bob;
  drawSoftCircle(ctx, x, markerY, 16, accentColor, 0.22);
  ctx.save();
  ctx.translate(x, markerY);
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FAF6EC';
  ctx.beginPath();
  ctx.moveTo(0, -4.5);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(0, 4.5);
  ctx.lineTo(-3.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWaffleSteamProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Side napkin & syrup trolley beside Silver's Waffle Stand
  drawRoundedFlatRect(ctx, x - 34, groundY - 48, 68, 44, 6, '#B45309');
  drawRoundedFlatRect(ctx, x - 38, groundY - 56, 76, 12, 5, '#FEF3C7');
  drawRoundedFlatRect(ctx, x - 26, groundY - 40, 22, 24, 4, '#F59E0B');
  // Stack of cream napkins + syrup bottle
  drawRoundedFlatRect(ctx, x - 22, groundY - 72, 22, 16, 3, '#FAF6EC');
  drawRoundedFlatRect(ctx, x + 8, groundY - 76, 14, 20, 4, '#D97706');
  drawRoundedFlatRect(ctx, x + 11, groundY - 82, 8, 6, 2, '#92400E');
  // Wheels
  drawSoftCircle(ctx, x - 20, groundY - 5, 6, '#334155', 1);
  drawSoftCircle(ctx, x + 20, groundY - 5, 6, '#334155', 1);

  // Rising warm waffle steam puffs
  for (let i = 0; i < 4; i += 1) {
    const phase = (t * 0.65 + i * 0.25) % 1;
    const puffX = x - 8 + Math.sin(t * 2 + i * 1.7) * 10 + i * 6;
    const puffY = groundY - 78 - phase * 62;
    const radius = 6 + phase * 9;
    const alpha = Math.sin(phase * Math.PI) * 0.45;
    drawSoftCircle(ctx, puffX, puffY, radius, '#FFFBEB', alpha);
  }
}

function drawMarketBuntingProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Two wooden market poles with colourful triangular pennants swaying overhead
  drawRoundedFlatRect(ctx, x - 78, groundY - 148, 8, 148, 3, '#92400E');
  drawRoundedFlatRect(ctx, x + 70, groundY - 148, 8, 148, 3, '#92400E');

  const flagColors = ['#FB7185', '#FBBF24', '#34D399', '#38BDF8', '#C084FC', '#F97316'];
  for (let i = 0; i < flagColors.length; i += 1) {
    const frac = (i + 0.5) / flagColors.length;
    const fx = x - 70 + frac * 140;
    const sag = Math.sin(frac * Math.PI) * 20;
    const sway = Math.sin(t * 2.4 + i * 0.9) * 2.5;
    const topY = groundY - 142 + sag;
    ctx.fillStyle = flagColors[i];
    ctx.beginPath();
    ctx.moveTo(fx - 10, topY);
    ctx.lineTo(fx + 10, topY);
    ctx.lineTo(fx + sway, topY + 22);
    ctx.closePath();
    ctx.fill();
  }

  // Produce tasting basket crate on the lane
  drawRoundedFlatRect(ctx, x - 32, groundY - 34, 64, 34, 6, '#D97706');
  drawRoundedFlatRect(ctx, x - 28, groundY - 28, 56, 8, 3, '#B45309');
  drawSoftCircle(ctx, x - 14, groundY - 38, 8, '#FB923C', 1);
  drawSoftCircle(ctx, x, groundY - 41, 9, '#F43F5E', 1);
  drawSoftCircle(ctx, x + 15, groundY - 38, 8, '#84CC16', 1);
}

function drawArcadeCrowdProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Glowing showcase pedestal & floating pixel-spark celebration markers
  drawRoundedFlatRect(ctx, x - 34, groundY - 56, 68, 56, 8, '#312E81');
  drawRoundedFlatRect(ctx, x - 26, groundY - 48, 52, 26, 5, '#4F46E5');
  const pulse = 0.55 + Math.sin(t * 4.5) * 0.25;
  drawRoundedFlatRect(ctx, x - 18, groundY - 42, 36, 14, 3, '#A78BFA');
  drawSoftCircle(ctx, x, groundY - 35, 34, '#8B5CF6', pulse * 0.22);

  // Floating pixel stars above the rally point
  const colors = ['#FACC15', '#38BDF8', '#F472B6'];
  for (let i = 0; i < 3; i += 1) {
    const px = x - 24 + i * 24;
    const py = groundY - 72 - ((t * 22 + i * 16) % 30);
    const alpha = 0.8 - (((t * 22 + i * 16) % 30) / 30) * 0.6;
    drawRoundedFlatRect(ctx, px - 4, py - 4, 8, 8, 2, colors[i]);
    drawSoftCircle(ctx, px, py, 9, colors[i], alpha * 0.28);
  }
}

function drawMartCratesProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Neatly stacked colourful Wotsits delivery cartons on a flat hand-truck base
  drawRoundedFlatRect(ctx, x - 44, groundY - 12, 88, 10, 4, '#475569');
  drawRoundedFlatRect(ctx, x - 36, groundY - 46, 34, 34, 5, '#F97316');
  drawRoundedFlatRect(ctx, x + 2, groundY - 46, 34, 34, 5, '#FB923C');
  drawRoundedFlatRect(ctx, x - 18, groundY - 78, 36, 32, 5, '#F59E0B');
  // Label stripes on boxes
  drawRoundedFlatRect(ctx, x - 30, groundY - 36, 22, 8, 2, '#FEF3C7');
  drawRoundedFlatRect(ctx, x + 8, groundY - 36, 22, 8, 2, '#FEF3C7');
  drawRoundedFlatRect(ctx, x - 12, groundY - 68, 24, 8, 2, '#EC4899');
  // Subtle sparkle near top crate
  const glow = 0.25 + Math.sin(t * 3.2) * 0.15;
  drawSoftCircle(ctx, x, groundY - 84, 14, '#FDE047', glow);
}

function drawFountainLanternsProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Decorative plaza lantern stand & gently drifting musical/evening light motes
  drawRoundedFlatRect(ctx, x - 5, groundY - 134, 10, 134, 4, '#334155');
  drawRoundedFlatRect(ctx, x - 26, groundY - 130, 52, 8, 4, '#334155');

  const sway = Math.sin(t * 2.1) * 3;
  for (const offset of [-22, 22]) {
    const lx = x + offset + sway * 0.6;
    const ly = groundY - 108;
    drawSoftCircle(ctx, lx, ly, 26, '#FDE68A', 0.24);
    drawRoundedFlatRect(ctx, lx - 9, ly - 13, 18, 24, 7, '#F59E0B');
    drawRoundedFlatRect(ctx, lx - 5, ly - 8, 10, 14, 4, '#FEF9C3');
  }

  // Subtle golden dust motes floating upwards
  for (let i = 0; i < 4; i += 1) {
    const phase = (t * 0.45 + i * 0.25) % 1;
    const mx = x - 36 + i * 24 + Math.sin(t * 2 + i) * 6;
    const my = groundY - 40 - phase * 76;
    drawSoftCircle(ctx, mx, my, 3.5, '#FDE68A', Math.sin(phase * Math.PI) * 0.75);
  }
}

function drawCourtyardBallProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Pair of bright training cones & a gently bobbing striped football
  for (const cx of [x - 42, x + 42]) {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(cx - 12, groundY - 2);
    ctx.lineTo(cx + 12, groundY - 2);
    ctx.lineTo(cx + 4, groundY - 28);
    ctx.lineTo(cx - 4, groundY - 28);
    ctx.closePath();
    ctx.fill();
    drawRoundedFlatRect(ctx, cx - 7, groundY - 16, 14, 5, 2, '#FAF6EC');
  }

  const bounce = Math.abs(Math.sin(t * 3.4)) * 22;
  const bx = x + Math.sin(t * 1.4) * 14;
  const by = groundY - 13 - bounce;
  drawSoftCircle(ctx, bx, groundY - 2, Math.max(5, 11 - bounce * 0.22), '#14151C', 0.16);
  drawSoftCircle(ctx, bx, by, 12, '#FAF6EC', 1);
  drawSoftCircle(ctx, bx - 3, by - 2, 4.5, '#0F172A', 1);
  drawSoftCircle(ctx, bx + 5, by + 3, 4, '#06B6D4', 1);
}

function drawCivicBulletinProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Neat wooden civic easel holding fresh colour-coded community bulletins
  drawRoundedFlatRect(ctx, x - 28, groundY - 104, 8, 104, 3, '#78350F');
  drawRoundedFlatRect(ctx, x + 20, groundY - 104, 8, 104, 3, '#78350F');
  drawRoundedFlatRect(ctx, x - 38, groundY - 118, 76, 56, 8, '#0F766E');
  drawRoundedFlatRect(ctx, x - 32, groundY - 112, 64, 44, 5, '#FEF3C7');
  // Pinned notices
  drawRoundedFlatRect(ctx, x - 26, groundY - 106, 22, 16, 2, '#FFFFFF');
  drawRoundedFlatRect(ctx, x + 2, groundY - 106, 24, 24, 2, '#E0F2FE');
  drawRoundedFlatRect(ctx, x - 26, groundY - 86, 22, 14, 2, '#DCFCE7');
  drawSoftCircle(ctx, x - 15, groundY - 104, 2.5, '#DC2626', 1);
  drawSoftCircle(ctx, x + 14, groundY - 104, 2.5, '#0D9488', 1);
  drawSoftCircle(ctx, x, groundY - 90, 26, '#5EEAD4', 0.12 + Math.sin(t * 2.5) * 0.06);
}

function drawGladeFirefliesProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Mossy log perch & gentle constellation of drifting twilight fireflies
  drawRoundedFlatRect(ctx, x - 36, groundY - 22, 72, 22, 10, '#6B4423');
  drawRoundedFlatRect(ctx, x - 26, groundY - 26, 36, 8, 4, '#65A30D');

  for (let i = 0; i < 8; i += 1) {
    const fx = x + Math.sin(t * (0.7 + i * 0.11) + i * 1.9) * 84;
    const fy = groundY - 46 - ((i * 19) % 86) + Math.cos(t * 1.3 + i * 1.3) * 14;
    const pulse = 0.35 + Math.sin(t * 3.1 + i * 1.6) * 0.35;
    drawSoftCircle(ctx, fx, fy, 11, '#D9F99D', pulse * 0.35);
    drawSoftCircle(ctx, fx, fy, 3.2, '#FEF08A', Math.min(1, pulse + 0.3));
  }
}

function drawDesertStargazeProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Turquoise's sleek stargazing tripod & soft blinking amber telemetry beacon
  ctx.fillStyle = '#334155';
  // Left, right, and center tripod legs
  ctx.beginPath();
  ctx.moveTo(x - 24, groundY);
  ctx.lineTo(x - 18, groundY);
  ctx.lineTo(x + 2, groundY - 72);
  ctx.lineTo(x - 4, groundY - 72);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + 24, groundY);
  ctx.lineTo(x + 18, groundY);
  ctx.lineTo(x - 2, groundY - 72);
  ctx.lineTo(x + 4, groundY - 72);
  ctx.closePath();
  ctx.fill();

  // Tilted telescope tube
  ctx.save();
  ctx.translate(x, groundY - 76);
  ctx.rotate(-0.42);
  drawRoundedFlatRect(ctx, -28, -9, 58, 18, 7, '#0D9488');
  drawRoundedFlatRect(ctx, 20, -11, 14, 22, 4, '#E0F2FE');
  drawRoundedFlatRect(ctx, -32, -6, 10, 12, 3, '#1E293B');
  ctx.restore();

  // Soft pulsing signal ring near eyepiece
  const blink = 0.3 + Math.max(0, Math.sin(t * 3.8)) * 0.55;
  drawSoftCircle(ctx, x + 28, groundY - 94, 14, '#38BDF8', blink * 0.3);
  drawSoftCircle(ctx, x + 28, groundY - 94, 4, '#BAE6FD', blink);
}

function drawPorchLanternsProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number
): void {
  // Cosy garden tea stool with two steaming mugs & a warm lawn lantern
  drawRoundedFlatRect(ctx, x - 26, groundY - 38, 52, 10, 4, '#92400E');
  drawRoundedFlatRect(ctx, x - 20, groundY - 28, 8, 28, 3, '#78350F');
  drawRoundedFlatRect(ctx, x + 12, groundY - 28, 8, 28, 3, '#78350F');

  // Two warm mugs
  drawRoundedFlatRect(ctx, x - 16, groundY - 52, 12, 14, 3, '#FAF6EC');
  drawRoundedFlatRect(ctx, x + 4, groundY - 52, 12, 14, 3, '#84CC16');

  // Warm lawn lantern beside stool
  const lx = x + 36;
  const ly = groundY - 22;
  const glow = 0.28 + Math.sin(t * 2.5) * 0.08;
  drawSoftCircle(ctx, lx, ly, 30, '#FDE68A', glow);
  drawRoundedFlatRect(ctx, lx - 9, groundY - 34, 18, 26, 5, '#D97706');
  drawRoundedFlatRect(ctx, lx - 5, groundY - 29, 10, 16, 3, '#FEF9C3');

  // Gentle mug steam wisps
  for (let i = 0; i < 3; i += 1) {
    const phase = (t * 0.55 + i * 0.33) % 1;
    const sy = groundY - 56 - phase * 30;
    const sx = x - 8 + i * 10 + Math.sin(t * 2.2 + i) * 3;
    drawSoftCircle(ctx, sx, sy, 3.5 + phase * 3, '#FFFBEB', Math.sin(phase * Math.PI) * 0.45);
  }
}

export function renderActiveDynamicEvent(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  groundBaseY: number,
  storyBlocking: boolean
): void {
  if (
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeActivity ||
    state.activeEncounter?.engaged
  ) {
    return;
  }

  const evt: DynamicEventDefinition | null = getActiveDynamicEventForArea({
    areaId: state.areaId,
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    discoveredAreaIds: state.discoveredAreaIds,
    storyBlocking,
  });
  if (!evt) return;

  const t = state.frameCount / 60;
  const floorOffset = getFloorYAt(state.area, evt.x);
  const groundY = groundBaseY + floorOffset;
  const dayKey = getDynamicEventDayKey(evt.id, state.worldDay);
  const participatedToday = (state.explorationProgress.participatedEventDayKeys ?? []).includes(
    dayKey
  );

  ctx.save();
  switch (evt.visualKind) {
    case 'waffle_steam':
      drawWaffleSteamProp(ctx, evt.x, groundY, t);
      break;
    case 'market_bunting':
      drawMarketBuntingProp(ctx, evt.x, groundY, t);
      break;
    case 'arcade_crowd':
      drawArcadeCrowdProp(ctx, evt.x, groundY, t);
      break;
    case 'mart_crates':
      drawMartCratesProp(ctx, evt.x, groundY, t);
      break;
    case 'fountain_lanterns':
      drawFountainLanternsProp(ctx, evt.x, groundY, t);
      break;
    case 'courtyard_ball':
      drawCourtyardBallProp(ctx, evt.x, groundY, t);
      break;
    case 'civic_bulletin':
      drawCivicBulletinProp(ctx, evt.x, groundY, t);
      break;
    case 'glade_fireflies':
      drawGladeFirefliesProp(ctx, evt.x, groundY, t);
      break;
    case 'desert_stargaze':
      drawDesertStargazeProp(ctx, evt.x, groundY, t);
      break;
    case 'porch_lanterns':
      drawPorchLanternsProp(ctx, evt.x, groundY, t);
      break;
  }

  drawEventFocusBeacon(ctx, evt.x, groundY, t, evt.accentColor, participatedToday);
  ctx.restore();
}
