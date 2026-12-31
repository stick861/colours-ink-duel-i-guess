import type { ArenaWeather } from '../engine/types';
import { getFloorYAt } from './engine';
import {
  drawExplorationSkyWeatherClouds,
  getExplorationOutdoorWeather,
} from './explorationWeatherRenderer';
import { DEFAULT_WORLD_MINUTES, getWindowLightingSpec } from './worldTime';
import { ExplorationState } from './types';

// ============================================================================
// COLOURS: INK DUEL — DOWNTOWN DISTRICT RENDERER (UPDATE 2B)
// Strictly lineless flat-vector & tonal-shaded urban architecture matching
// COLOURS cartoon art direction. Zero outlined primitives, zero per-frame
// gradient allocations, full horizontal frustum culling for locked 60fps.
// ============================================================================

function fillCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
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

function drawLinelessHighlightGlow(
  ctx: CanvasRenderingContext2D,
  frameCount: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const pulse = 0.22 + 0.14 * Math.sin(frameCount * 0.12);
  ctx.save();
  ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
  fillRoundedRect(ctx, x - 6, y - 6, w + 12, h + 12, 14);
  ctx.fillStyle = `rgba(254, 240, 138, ${(pulse * 0.65).toFixed(3)})`;
  fillRoundedRect(ctx, x - 2, y - 2, w + 4, h + 4, 10);
  ctx.restore();
}

function drawLinelessBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  seatTopY: number,
  groundY: number,
  woodTone: string,
  woodShade: string,
  frameColor: string
): void {
  const legH = Math.max(12, groundY - seatTopY);
  // Subtle contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  fillRoundedRect(ctx, x + 6, groundY - 4, width - 12, 8, 4);

  // Legs
  ctx.fillStyle = frameColor;
  ctx.fillRect(x + 16, seatTopY + 10, 10, legH - 10);
  ctx.fillRect(x + width - 26, seatTopY + 10, 10, legH - 10);
  ctx.fillRect(x + 22, seatTopY + Math.min(28, legH - 12), width - 44, 6);

  // Backrest supports & slats
  ctx.fillRect(x + 18, seatTopY - 24, 7, 26);
  ctx.fillRect(x + width - 25, seatTopY - 24, 7, 26);
  ctx.fillStyle = woodShade;
  fillRoundedRect(ctx, x + 6, seatTopY - 24, width - 12, 10, 4);
  ctx.fillStyle = woodTone;
  fillRoundedRect(ctx, x + 6, seatTopY - 12, width - 12, 8, 3);

  // Walkable seat slab aligned exactly to seatTopY
  ctx.fillStyle = woodShade;
  fillRoundedRect(ctx, x, seatTopY + 4, width, 10, 4);
  ctx.fillStyle = woodTone;
  fillRoundedRect(ctx, x, seatTopY, width, 7, 3);
}

function drawIndoorPlanter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale = 1
): void {
  const w = 66 * scale;
  const h = 38 * scale;
  // Soft shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  fillRoundedRect(ctx, cx - w * 0.56, baseY - 4, w * 1.12, 8, 4);

  // Foliage clusters (clean lineless rounds — separate paths so zero chord slivers)
  ctx.fillStyle = '#15803D';
  fillCircle(ctx, cx - 18 * scale, baseY - h - 18 * scale, 22 * scale);
  fillCircle(ctx, cx + 18 * scale, baseY - h - 16 * scale, 20 * scale);
  fillCircle(ctx, cx, baseY - h - 30 * scale, 24 * scale);

  ctx.fillStyle = '#22C55E';
  fillCircle(ctx, cx - 12 * scale, baseY - h - 22 * scale, 16 * scale);
  fillCircle(ctx, cx + 14 * scale, baseY - h - 20 * scale, 15 * scale);
  fillCircle(ctx, cx, baseY - h - 35 * scale, 17 * scale);

  ctx.fillStyle = '#4ADE80';
  fillCircle(ctx, cx - 4 * scale, baseY - h - 40 * scale, 10 * scale);

  // Stone planter box
  ctx.fillStyle = '#94A3B8';
  fillRoundedRect(ctx, cx - w * 0.5, baseY - h, w, h, 7);
  ctx.fillStyle = '#CBD5E1';
  fillRoundedRect(ctx, cx - w * 0.54, baseY - h - 4, w * 1.08, 12 * scale, 5);
}

function drawShoppingBagStack(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number
): void {
  const bags: Array<{ dx: number; w: number; h: number; body: string; fold: string; handle: string }> = [
    { dx: 0, w: 28, h: 34, body: '#EF4444', fold: '#DC2626', handle: '#991B1B' },
    { dx: 24, w: 30, h: 38, body: '#3B82F6', fold: '#2563EB', handle: '#1D4ED8' },
    { dx: 50, w: 26, h: 30, body: '#22C55E', fold: '#16A34A', handle: '#15803D' },
    { dx: 12, w: 24, h: 28, body: '#F59E0B', fold: '#D97706', handle: '#B45309' },
  ];
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  fillRoundedRect(ctx, x - 4, groundY - 4, 84, 8, 4);

  for (const bag of bags) {
    const bx = x + bag.dx;
    const by = groundY - bag.h;
    // Handle loop built with filled arch + inner cutout
    ctx.fillStyle = bag.handle;
    fillRoundedRect(ctx, bx + bag.w * 0.28, by - 9, bag.w * 0.44, 11, 5);
    ctx.fillStyle = '#D8CFC2';
    fillRoundedRect(ctx, bx + bag.w * 0.38, by - 5, bag.w * 0.24, 6, 3);
    // Bag body & gusset shade
    ctx.fillStyle = bag.body;
    fillRoundedRect(ctx, bx, by, bag.w, bag.h, 3);
    ctx.fillStyle = bag.fold;
    ctx.fillRect(bx + bag.w - 7, by + 2, 7, bag.h - 2);
  }
}

function drawShoppingTrolley(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  facing = 1
): void {
  ctx.save();
  ctx.translate(x, groundY);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }
  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  fillRoundedRect(ctx, -28, -4, 58, 7, 3);

  // Lower frame & wheels
  ctx.fillStyle = '#475569';
  fillRoundedRect(ctx, -22, -16, 46, 5, 2);
  ctx.fillRect(-18, -32, 5, 18);
  ctx.fillRect(14, -26, 5, 12);
  // Wheels
  ctx.fillStyle = '#1E293B';
  fillCircle(ctx, -16, -7, 6);
  fillCircle(ctx, 16, -7, 6);
  ctx.fillStyle = '#CBD5E1';
  fillCircle(ctx, -16, -7, 2.4);
  fillCircle(ctx, 16, -7, 2.4);

  // Basket shell (trapezoid silhouette + horizontal ribs)
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(-20, -54);
  ctx.lineTo(26, -50);
  ctx.lineTo(20, -24);
  ctx.lineTo(-16, -24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-14, -48, 34, 4);
  ctx.fillRect(-13, -39, 32, 4);
  ctx.fillRect(-12, -30, 29, 4);

  // Red push handle
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-25, -62, 5, 16);
  ctx.fillStyle = '#EF4444';
  fillRoundedRect(ctx, -31, -66, 13, 7, 3);

  ctx.restore();
}

function drawEscalatorStructure(
  ctx: CanvasRenderingContext2D,
  xBottom: number,
  yBottom: number,
  xTop: number,
  yTop: number
): void {
  const dir = xTop >= xBottom ? 1 : -1;
  // Architectural sloped housing
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(xBottom, yBottom);
  ctx.lineTo(xTop, yTop);
  ctx.lineTo(xTop, yTop + 34);
  ctx.lineTo(xBottom, yBottom + 24);
  ctx.closePath();
  ctx.fill();

  // Translucent glass balustrade
  ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
  ctx.beginPath();
  ctx.moveTo(xBottom, yBottom - 36);
  ctx.lineTo(xTop, yTop - 36);
  ctx.lineTo(xTop, yTop);
  ctx.lineTo(xBottom, yBottom);
  ctx.closePath();
  ctx.fill();

  // Dark rubber handrail band
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(xBottom - dir * 6, yBottom - 41);
  ctx.lineTo(xTop + dir * 6, yTop - 41);
  ctx.lineTo(xTop + dir * 6, yTop - 33);
  ctx.lineTo(xBottom - dir * 6, yBottom - 33);
  ctx.closePath();
  ctx.fill();

  // Escalator step treads
  const steps = 8;
  ctx.fillStyle = '#CBD5E1';
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const sx = xBottom + (xTop - xBottom) * t;
    const sy = yBottom + (yTop - yBottom) * t;
    ctx.fillRect(sx - 9, sy - 4, 18, 4);
  }
}

function drawGenericShopfrontBay(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  width: number,
  height: number,
  awningColor: string,
  awningAccent: string,
  kind: 'apparel' | 'homeware' | 'produce' | 'books' | 'gifts'
): void {
  const topY = floorY - height;
  // Recessed facade backing
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x, topY, width, height);

  // Header fascia board (strictly generic — no invented brand or shop names!)
  ctx.fillStyle = awningColor;
  ctx.fillRect(x, topY, width, 24);
  ctx.fillStyle = awningAccent;
  ctx.fillRect(x, topY + 24, width, 7);

  // Shopfront display glass
  const winX = x + 16;
  const winY = topY + 40;
  const winW = width - 32;
  const winH = height - 54;
  ctx.fillStyle = '#94A3B8';
  fillRoundedRect(ctx, winX - 4, winY - 4, winW + 8, winH + 8, 6);
  ctx.fillStyle = '#D6E8F7';
  ctx.fillRect(winX, winY, winW, winH);

  // Interior warm depth band
  ctx.fillStyle = '#EEF5FB';
  ctx.fillRect(winX, winY, winW, winH * 0.42);

  // Minimal generic interior silhouettes
  if (kind === 'apparel') {
    ctx.fillStyle = '#64748B';
    ctx.fillRect(winX + 20, winY + 24, winW - 40, 5);
    const cols = ['#EF4444', '#3B82F6', '#F59E0B', '#22C55E', '#A855F7'];
    for (let i = 0; i < cols.length; i += 1) {
      const gx = winX + 30 + i * ((winW - 76) / 4);
      ctx.fillStyle = cols[i];
      fillRoundedRect(ctx, gx, winY + 30, 22, 34, 4);
    }
  } else if (kind === 'homeware') {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(winX + 18, winY + 34, winW - 36, 7);
    ctx.fillRect(winX + 18, winY + 64, winW - 36, 7);
    const vaseCols = ['#0D9488', '#F59E0B', '#38BDF8', '#F43F5E'];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = vaseCols[i];
      fillRoundedRect(ctx, winX + 30 + i * ((winW - 76) / 3), winY + 14, 18, 20, 5);
      fillRoundedRect(ctx, winX + 34 + i * ((winW - 76) / 3), winY + 46, 22, 18, 4);
    }
  } else if (kind === 'produce') {
    ctx.fillStyle = '#B47B46';
    fillRoundedRect(ctx, winX + 16, winY + winH - 34, winW - 32, 26, 4);
    const crateCols = ['#EF4444', '#22C55E', '#FACC15', '#FB923C'];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = crateCols[i];
      fillRoundedRect(ctx, winX + 24 + i * ((winW - 60) / 4), winY + winH - 46, 26, 16, 4);
    }
  } else if (kind === 'books') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(winX + 14, winY + 26, winW - 28, 6);
    ctx.fillRect(winX + 14, winY + 56, winW - 28, 6);
    const bookCols = ['#2563EB', '#DC2626', '#16A34A', '#D97706', '#7C3AED', '#0891B2'];
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = bookCols[i];
      ctx.fillRect(winX + 24 + i * ((winW - 60) / 6), winY + 8, 12, 18);
      ctx.fillRect(winX + 28 + i * ((winW - 60) / 6), winY + 38, 12, 18);
    }
  } else {
    // Gift boxes
    const boxCols = ['#EC4899', '#38BDF8', '#FACC15'];
    for (let i = 0; i < 3; i += 1) {
      const bx = winX + 26 + i * ((winW - 80) / 2.5);
      ctx.fillStyle = boxCols[i];
      fillRoundedRect(ctx, bx, winY + winH - 36, 30, 28, 4);
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(bx + 12, winY + winH - 36, 6, 28);
    }
  }

  // Soft diagonal glass sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(winX + 12, winY + winH);
  ctx.lineTo(winX + 44, winY);
  ctx.lineTo(winX + 68, winY);
  ctx.lineTo(winX + 36, winY + winH);
  ctx.closePath();
  ctx.fill();
}

function drawMezzanineDeck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  accentColor: string
): void {
  // Subtle ceiling shadow cast underneath balcony
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(x + 8, y + 16, width - 16, 10);

  // Structural underside & floor slab (top aligns exactly with platform collider y!)
  ctx.fillStyle = '#475569';
  fillRoundedRect(ctx, x, y + 6, width, 16, 4);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x, y, width, 8);
  ctx.fillStyle = accentColor;
  ctx.fillRect(x + 8, y + 8, width - 16, 4);

  // Glass safety balustrade behind player walk lane
  ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
  ctx.fillRect(x + 6, y - 34, width - 12, 34);
  // Vertical balustrade posts
  ctx.fillStyle = '#64748B';
  for (let px = x + 12; px <= x + width - 12; px += 92) {
    ctx.fillRect(px, y - 36, 5, 36);
  }
  ctx.fillRect(x + width - 14, y - 36, 5, 36);
  // Crisp top handrail
  ctx.fillStyle = '#334155';
  fillRoundedRect(ctx, x + 4, y - 38, width - 8, 6, 3);
}

// ============================================================================
// 1. SHOPPING CENTRE INTERIOR (`downtown_shopping_centre`, 3800 x 820)
// ============================================================================

export function drawDowntownShoppingCentreEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Upper Atrium Backdrop & Glass Skylight Vault (y = -760 .. 0)
  // Soft mid-tone interior sandstone wall ensures crisp contrast for ALL 6 avatars (incl. White & Black)
  ctx.fillStyle = '#B8C5D6';
  ctx.fillRect(-200, -760, worldW + 400, 260);
  ctx.fillStyle = '#D7D0C5';
  ctx.fillRect(-200, -520, worldW + 400, 520);

  // Time- & weather-aware arched glass skylight bays overhead
  const mallWeather = getExplorationOutdoorWeather(state);
  const mallLight = getWindowLightingSpec(state.worldMinutes, mallWeather);
  const mallDayShafts =
    (mallLight.period === 'morning' || mallLight.period === 'afternoon') &&
    mallWeather === 'clear';
  for (let bx = 140; bx < worldW - 140; bx += 440) {
    if (bx + 420 < viewLeft || bx - 40 > viewRight) continue;
    const isCentral = bx >= 1000 && bx <= 2500;
    const archTop = isCentral ? -665 : -610;
    const archBase = -490;
    const bw = 380;

    // Sky glass bay (live time-of-day & outdoor weather sky)
    ctx.fillStyle = isCentral ? mallLight.skyMid : mallLight.skyTop;
    ctx.beginPath();
    ctx.moveTo(bx, archBase);
    ctx.lineTo(bx, archTop + 80);
    ctx.quadraticCurveTo(bx + bw * 0.5, archTop - 40, bx + bw, archTop + 80);
    ctx.lineTo(bx + bw, archBase);
    ctx.closePath();
    ctx.fill();

    // Inner bright glass horizon sheen
    ctx.fillStyle = mallLight.skyBottom;
    ctx.globalAlpha = mallLight.period === 'night' ? 0.32 : 0.42;
    ctx.beginPath();
    ctx.moveTo(bx + 24, archBase - 12);
    ctx.lineTo(bx + 24, archTop + 88);
    ctx.quadraticCurveTo(bx + bw * 0.5, archTop - 16, bx + bw - 24, archTop + 88);
    ctx.lineTo(bx + bw - 24, archBase - 12);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Subtle twinkling stars visible through glass dome at night
    if (mallLight.starAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(mallLight.starAlpha * 0.85).toFixed(3)})`;
      fillCircle(ctx, bx + bw * 0.3, archTop + 72, 2.0);
      fillCircle(ctx, bx + bw * 0.62, archTop + 56, 2.3);
      fillCircle(ctx, bx + bw * 0.78, archTop + 86, 1.7);
    }

    // Structural skylight ribs (pure fillRect — zero strokes)
    ctx.fillStyle = '#64748B';
    ctx.fillRect(bx + bw * 0.25, archTop + 26, 8, archBase - (archTop + 26));
    ctx.fillRect(bx + bw * 0.5 - 4, archTop + 10, 8, archBase - (archTop + 10));
    ctx.fillRect(bx + bw * 0.75, archTop + 26, 8, archBase - (archTop + 26));
    ctx.fillRect(bx, archBase - 10, bw, 12);

    // Warm diagonal daylight shafts on clear days, or soft dusk amber / night moonlight shafts
    if (isCentral) {
      if (mallDayShafts) {
        ctx.fillStyle = 'rgba(254, 249, 195, 0.16)';
      } else if (mallLight.period === 'evening') {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.10)';
      } else if (mallLight.period === 'night') {
        ctx.fillStyle = 'rgba(147, 197, 253, 0.06)';
      } else {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.07)';
      }
      ctx.beginPath();
      ctx.moveTo(bx + 40, archBase);
      ctx.lineTo(bx + bw - 40, archBase);
      ctx.lineTo(bx + bw + 50, 0);
      ctx.lineTo(bx - 30, 0);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Horizontal cornice band separating roof vault from gallery walls
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-100, -490, worldW + 200, 18);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-100, -472, worldW + 200, 10);

  // Subtle vertical gallery wall pilasters
  for (let px = 48; px < worldW; px += 380) {
    if (px + 40 < viewLeft || px - 20 > viewRight) continue;
    ctx.fillStyle = '#C7BEB0';
    ctx.fillRect(px, -462, 28, 462);
    ctx.fillStyle = '#E5DFD5';
    ctx.fillRect(px + 4, -462, 8, 462);
  }

  // 2. Ground-Level & Upper-Level Generic Retail Shopfronts (ZERO invented names)
  const groundShops: Array<{
    x: number;
    w: number;
    awning: string;
    accent: string;
    kind: 'apparel' | 'homeware' | 'produce' | 'books' | 'gifts';
  }> = [
    { x: 350, w: 230, awning: '#0D9488', accent: '#5EEAD4', kind: 'books' },
    { x: 760, w: 260, awning: '#EA580C', accent: '#FDBA74', kind: 'produce' },
    { x: 1310, w: 250, awning: '#2563EB', accent: '#93C5FD', kind: 'apparel' },
    { x: 1620, w: 250, awning: '#16A34A', accent: '#86EFAC', kind: 'homeware' },
    { x: 2220, w: 260, awning: '#7C3AED', accent: '#C4B5FD', kind: 'gifts' },
    { x: 2610, w: 260, awning: '#0284C7', accent: '#7DD3FC', kind: 'apparel' },
    { x: 2940, w: 220, awning: '#D97706', accent: '#FDE68A', kind: 'homeware' },
  ];

  for (const shop of groundShops) {
    if (shop.x + shop.w < viewLeft || shop.x > viewRight) continue;
    drawGenericShopfrontBay(ctx, shop.x, 0, shop.w, 108, shop.awning, shop.accent, shop.kind);
  }

  // Level 1 Mezzanine shopfronts (standing at y = -112)
  const midShops: Array<{
    x: number;
    w: number;
    awning: string;
    accent: string;
    kind: 'apparel' | 'homeware' | 'produce' | 'books' | 'gifts';
  }> = [
    { x: 780, w: 240, awning: '#0284C7', accent: '#7DD3FC', kind: 'apparel' },
    { x: 1060, w: 240, awning: '#D97706', accent: '#FDE68A', kind: 'books' },
    { x: 1680, w: 240, awning: '#0D9488', accent: '#5EEAD4', kind: 'homeware' },
    { x: 1960, w: 240, awning: '#DB2777', accent: '#F9A8D4', kind: 'gifts' },
    { x: 2450, w: 250, awning: '#2563EB', accent: '#93C5FD', kind: 'apparel' },
    { x: 2740, w: 240, awning: '#16A34A', accent: '#86EFAC', kind: 'homeware' },
  ];

  for (const shop of midShops) {
    if (shop.x + shop.w < viewLeft || shop.x > viewRight) continue;
    drawGenericShopfrontBay(ctx, shop.x, -112, shop.w, 106, shop.awning, shop.accent, shop.kind);
  }

  // Level 2 Upper Gallery showcase niches (standing at y = -224)
  const upperShops: Array<{
    x: number;
    w: number;
    awning: string;
    accent: string;
    kind: 'apparel' | 'homeware' | 'produce' | 'books' | 'gifts';
  }> = [
    { x: 1440, w: 220, awning: '#4F46E5', accent: '#A5B4FC', kind: 'books' },
    { x: 1690, w: 180, awning: '#0D9488', accent: '#99F6E4', kind: 'gifts' },
    { x: 2440, w: 220, awning: '#EA580C', accent: '#FDBA74', kind: 'homeware' },
    { x: 2690, w: 200, awning: '#2563EB', accent: '#93C5FD', kind: 'apparel' },
  ];

  for (const shop of upperShops) {
    if (shop.x + shop.w < viewLeft || shop.x > viewRight) continue;
    drawGenericShopfrontBay(ctx, shop.x, -224, shop.w, 104, shop.awning, shop.accent, shop.kind);
  }

  // Hanging Atrium Decorative Banners (generic colour pennants, zero invented names)
  const bannerSpecs: Array<{ x: number; color: string; accent: string }> = [
    { x: 960, color: '#0D9488', accent: '#FACC15' },
    { x: 1540, color: '#2563EB', accent: '#FAF6EC' },
    { x: 2150, color: '#EA580C', accent: '#FEF08A' },
    { x: 2760, color: '#16A34A', accent: '#FAF6EC' },
  ];
  for (const b of bannerSpecs) {
    if (b.x + 50 < viewLeft || b.x - 50 > viewRight) continue;
    ctx.fillStyle = '#475569';
    ctx.fillRect(b.x - 2, -472, 4, 34);
    ctx.fillRect(b.x - 28, -440, 56, 6);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(b.x - 24, -434);
    ctx.lineTo(b.x + 24, -434);
    ctx.lineTo(b.x + 24, -366);
    ctx.lineTo(b.x, -348);
    ctx.lineTo(b.x - 24, -366);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.arc(b.x, -396, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Architectural Escalators linking Ground <-> Level 1 <-> Level 2
  if (viewRight > 500 && viewLeft < 800) {
    drawEscalatorStructure(ctx, 540, 0, 725, -112);
    // Landing platform pad matching `shopping_west_escalator_step` (x: 560..700, y: -56)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 560, -56, 140, 14, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(566, -56, 128, 4);
  }
  if (viewRight > 1160 && viewLeft < 1440) {
    drawEscalatorStructure(ctx, 1185, -112, 1385, -224);
    // Landing pad matching `shopping_upper_step_west` (x: 1210..1350, y: -168)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 1210, -168, 140, 14, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1216, -168, 128, 4);
  }
  if (viewRight > 2900 && viewLeft < 3160) {
    drawEscalatorStructure(ctx, 3115, -112, 2935, -224);
    // Landing pad matching `shopping_upper_step_east` (x: 2960..3100, y: -168)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 2960, -168, 140, 14, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2966, -168, 128, 4);
  }
  if (viewRight > 3100 && viewLeft < 3360) {
    drawEscalatorStructure(ctx, 3310, 0, 3135, -112);
    // Landing pad matching `shopping_east_escalator_step` (x: 3150..3290, y: -56)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 3150, -56, 140, 14, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(3156, -56, 128, 4);
  }

  // 4. Mezzanine Decks & Skylight Skybridge (aligned 1:1 with AreaDefinition platforms!)
  if (viewRight > 700 && viewLeft < 1500) {
    drawMezzanineDeck(ctx, 720, -112, 760, '#0D9488');
  }
  if (viewRight > 1580 && viewLeft < 2280) {
    drawMezzanineDeck(ctx, 1600, -112, 660, '#2563EB');
  }
  if (viewRight > 2360 && viewLeft < 3160) {
    drawMezzanineDeck(ctx, 2380, -112, 760, '#EA580C');
  }
  if (viewRight > 1360 && viewLeft < 1920) {
    drawMezzanineDeck(ctx, 1380, -224, 520, '#0D9488');
  }
  if (viewRight > 1970 && viewLeft < 2330) {
    drawMezzanineDeck(ctx, 1990, -224, 320, '#F59E0B');
    if (state.nearbyInteractableId === 'shopping_skylight_overlook') {
      drawLinelessHighlightGlow(ctx, frameCount, 2090, -310, 120, 86);
    }
    // Overlook brass viewing plaque
    ctx.fillStyle = '#334155';
    ctx.fillRect(2146, -264, 8, 40);
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 2116, -280, 68, 20, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OVERLOOK', 2150, -270);
  }
  if (viewRight > 2380 && viewLeft < 2960) {
    drawMezzanineDeck(ctx, 2400, -224, 540, '#2563EB');

    // Roof Skylight Access Hatch (`shopping_roof_hatch`: x = 2660, anchorY = -224)
    if (state.nearbyInteractableId === 'shopping_roof_hatch') {
      drawLinelessHighlightGlow(ctx, frameCount, 2600, -338, 120, 114);
    }
    // Skylight service ladder frame rising into sunlit ceiling hatch
    ctx.fillStyle = '#334155';
    ctx.fillRect(2636, -328, 7, 104);
    ctx.fillRect(2677, -328, 7, 104);
    ctx.fillStyle = '#94A3B8';
    for (let ry = -244; ry >= -318; ry -= 18) {
      ctx.fillRect(2643, ry, 34, 5);
    }
    // Open sky skylight hatch frame at top of ladder
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 2612, -342, 96, 22, 6);
    ctx.fillStyle = '#7DD3FC';
    fillRoundedRect(ctx, 2620, -336, 80, 12, 4);
    // Clean header sign
    ctx.fillStyle = '#0F172A';
    fillRoundedRect(ctx, 2606, -366, 108, 22, 5);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ ROOFTOPS', 2660, -355);
  }

  // 5. West Entrance Return Archway (`shopping_return_town_centre`: x = 190)
  if (viewLeft < 340) {
    const highlighted = state.nearbyInteractableId === 'shopping_return_town_centre';
    if (highlighted) {
      drawLinelessHighlightGlow(ctx, frameCount, 108, -242, 164, 242);
    }
    // Archway stone frame
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, 114, -234, 152, 234, 14);
    // Sunlit outdoor sky glimpse through glass doors
    ctx.fillStyle = '#93C5FD';
    fillRoundedRect(ctx, 126, -214, 128, 214, 10);
    // Sliding glass door mullions
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(132, -206, 56, 206);
    ctx.fillRect(192, -206, 56, 206);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(132, -108, 56, 10);
    ctx.fillRect(192, -108, 56, 10);
    // Clean header sign
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 116, -268, 148, 30, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← TOWN CENTRE', 190, -253);
  }

  // 6. Ground-Level Benches, Planters, Trolleys & Canon Paprika Display
  if (viewRight > 300 && viewLeft < 540) {
    drawLinelessBench(ctx, 340, 152, -46, 0, '#D97706', '#B45309', '#334155');
    drawShoppingTrolley(ctx, 512, 0, 1);
  }

  // Potted indoor trees framing the concourse
  for (const px of [305, 860, 1495, 2335, 3045, 3425]) {
    if (px + 60 < viewLeft || px - 60 > viewRight) continue;
    drawIndoorPlanter(ctx, px, 0, 1);
  }

  // Paprika & Produce Island (`shopping_paprika_island`: x = 1080..1264, y = -64, interactable x = 1172)
  if (viewRight > 1030 && viewLeft < 1340) {
    if (state.nearbyInteractableId === 'shopping_paprika_stand') {
      drawLinelessHighlightGlow(ctx, frameCount, 1072, -142, 200, 142);
    }
    // Timber island cabinet
    ctx.fillStyle = '#92400E';
    fillRoundedRect(ctx, 1086, -54, 172, 54, 6);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(1096, -44, 152, 34);
    // Walkable top counter aligned with y = -64
    ctx.fillStyle = '#D97706';
    fillRoundedRect(ctx, 1080, -64, 184, 14, 5);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(1086, -64, 172, 4);

    // Pyramid of vivid red Paprika jars & spice crate display behind top ledge
    const jarRows = [
      { y: -86, count: 5, startX: 1106 },
      { y: -106, count: 4, startX: 1120 },
      { y: -124, count: 3, startX: 1134 },
    ];
    for (const row of jarRows) {
      for (let i = 0; i < row.count; i += 1) {
        const jx = row.startX + i * 26;
        ctx.fillStyle = '#DC2626';
        fillRoundedRect(ctx, jx, row.y, 20, 22, 4);
        ctx.fillStyle = '#FAF6EC';
        ctx.fillRect(jx + 3, row.y + 7, 14, 7);
        ctx.fillStyle = '#FACC15';
        fillRoundedRect(ctx, jx + 2, row.y - 4, 16, 5, 2);
      }
    }
    // Crisp small price card ("PAPRIKA")
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 1134, -40, 76, 22, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAPRIKA', 1172, -29);

    // Stacks of colourful shopping bags beside the display
    drawShoppingBagStack(ctx, 1274, 0);
  }

  // Central Atrium Planter Terrace (`shopping_centre_planter_step`: x = 1790..1954, y = -56)
  if (viewRight > 1760 && viewLeft < 1990) {
    ctx.fillStyle = '#64748B';
    fillRoundedRect(ctx, 1794, -46, 156, 46, 6);
    ctx.fillStyle = '#94A3B8';
    fillRoundedRect(ctx, 1790, -56, 164, 14, 5);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1796, -56, 152, 4);
    // Decorative low shrubs tucked behind terrace
    ctx.fillStyle = '#15803D';
    fillCircle(ctx, 1830, -68, 18);
    fillCircle(ctx, 1872, -74, 22);
    fillCircle(ctx, 1914, -68, 18);
    ctx.fillStyle = '#4ADE80';
    fillCircle(ctx, 1866, -78, 12);
  }

  // Central Floor Directory Kiosk (`shopping_atrium_directory`: x = 2050)
  if (viewRight > 1990 && viewLeft < 2130) {
    if (state.nearbyInteractableId === 'shopping_atrium_directory') {
      drawLinelessHighlightGlow(ctx, frameCount, 2004, -148, 92, 148);
    }
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 2036, -34, 28, 34, 4);
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 2008, -142, 84, 112, 8);
    ctx.fillStyle = '#E0F2FE';
    fillRoundedRect(ctx, 2016, -132, 68, 92, 5);
    // Schematic floor bars
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(2024, -120, 52, 10);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(2024, -100, 44, 10);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(2024, -80, 48, 10);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(2024, -60, 36, 8);
  }

  // East Galleria Bench, Bag Stack & Trolley
  if (viewRight > 3280 && viewLeft < 3540) {
    drawLinelessBench(ctx, 3340, 152, -46, 0, '#D97706', '#B45309', '#334155');
    drawShoppingBagStack(ctx, 2900, 0);
    drawShoppingTrolley(ctx, 3260, 0, -1);
  }

  // 7. Open Market Lane Service Gate (`shopping_rear_service_gate`: x = 3590)
  if (viewRight > 3460) {
    const highlighted = state.nearbyInteractableId === 'shopping_rear_service_gate';
    if (highlighted) {
      drawLinelessHighlightGlow(ctx, frameCount, 3504, -226, 172, 226);
    }
    // Concrete service frame
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, 3512, -218, 156, 218, 8);
    // Open sunlit Market Lane vista beyond the rolled-up shutter
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(3524, -182, 132, 182);
    // Warm alley brick glimpse & hanging amber lantern
    ctx.fillStyle = '#D97757';
    ctx.fillRect(3524, -138, 36, 138);
    ctx.fillRect(3620, -148, 36, 148);
    ctx.fillStyle = '#F59E0B';
    fillCircle(ctx, 3590, -148, 11);
    ctx.fillStyle = '#FEF08A';
    fillCircle(ctx, 3590, -148, 6);
    // Rolled-up corrugated metal shutter tucked cleanly under header
    ctx.fillStyle = '#64748B';
    ctx.fillRect(3524, -204, 132, 26);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(3526, -196, 128, 6);
    ctx.fillRect(3526, -184, 128, 5);
    // Header plaque tucked cleanly inside the shutter lintel well below the [E] prompt
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 3520, -218, 140, 24, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MARKET LANE →', 3590, -206);
  }

  // 8. Warm Terrazzo Floor (`y = 0..220`)
  ctx.fillStyle = '#E7E0D4';
  ctx.fillRect(-100, 0, worldW + 200, 220);
  ctx.fillStyle = '#C9BFAF';
  ctx.fillRect(-100, 0, worldW + 200, 7);

  // Subtle terrazzo tile grid panels (frustum culled)
  const startTile = Math.max(0, Math.floor(viewLeft / 120) * 120);
  const endTile = Math.min(worldW, Math.ceil(viewRight / 120) * 120);
  for (let tx = startTile; tx < endTile; tx += 120) {
    ctx.fillStyle = (Math.floor(tx / 120) % 2 === 0) ? '#DFD6C7' : '#EAE3D8';
    ctx.fillRect(tx, 7, 118, 42);
    ctx.fillStyle = '#D1C7B7';
    ctx.fillRect(tx, 51, 118, 160);
  }

  // Side interior boundary piers
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -700, 48, 740);
  ctx.fillRect(worldW - 48, -700, 48, 740);

  ctx.restore();
}

// ============================================================================
// 2. CIVIC BOULEVARD EXTERIOR (`downtown_civic_boulevard`, 4200 x 860)
// ============================================================================

function drawLinelessUrbanTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  fillRoundedRect(ctx, cx - 32 * scale, groundY - 4, 64 * scale, 8, 4);

  // Tree trunk
  ctx.fillStyle = '#78350F';
  fillRoundedRect(ctx, cx - 10 * scale, groundY - 96 * scale, 20 * scale, 96 * scale, 6);
  ctx.fillStyle = '#92400E';
  ctx.fillRect(cx - 4 * scale, groundY - 92 * scale, 7 * scale, 88 * scale);

  // Clean 3-lobe lineless foliage silhouette (separate circle fills — zero chord artifacts)
  ctx.fillStyle = '#15803D';
  fillCircle(ctx, cx - 32 * scale, groundY - 122 * scale, 36 * scale);
  fillCircle(ctx, cx + 32 * scale, groundY - 120 * scale, 34 * scale);
  fillCircle(ctx, cx, groundY - 154 * scale, 44 * scale);

  ctx.fillStyle = '#22C55E';
  fillCircle(ctx, cx - 22 * scale, groundY - 130 * scale, 28 * scale);
  fillCircle(ctx, cx + 22 * scale, groundY - 128 * scale, 26 * scale);
  fillCircle(ctx, cx, groundY - 160 * scale, 34 * scale);

  ctx.fillStyle = '#4ADE80';
  fillCircle(ctx, cx - 6 * scale, groundY - 170 * scale, 18 * scale);

  // Urban stone tree grate
  ctx.fillStyle = '#64748B';
  fillRoundedRect(ctx, cx - 26 * scale, groundY - 8, 52 * scale, 8, 3);
}

function drawLinelessStreetLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null
): void {
  const light = getWindowLightingSpec(worldMinutes, weather);
  // Warm lineless twin-lantern light cone & halos at evening/night (strictly behind actors)
  if (light.lampGlowAlpha > 0.05) {
    const a = light.lampGlowAlpha;
    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.15).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x - 26, groundY - 216);
    ctx.lineTo(x + 26, groundY - 216);
    ctx.lineTo(x + 106, groundY);
    ctx.lineTo(x - 106, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, groundY, 96, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.34).toFixed(3)})`;
    fillCircle(ctx, x - 20, groundY - 222, 30);
    fillCircle(ctx, x + 20, groundY - 222, 30);
  }

  ctx.fillStyle = '#334155';
  fillRoundedRect(ctx, x - 11, groundY - 14, 22, 14, 4);
  ctx.fillRect(x - 4, groundY - 216, 8, 204);
  // Twin civic lantern crossarm
  fillRoundedRect(ctx, x - 26, groundY - 212, 52, 7, 3);
  ctx.fillStyle = '#1E293B';
  fillRoundedRect(ctx, x - 28, groundY - 234, 16, 22, 5);
  fillRoundedRect(ctx, x + 12, groundY - 234, 16, 22, 5);
  // Warm glass globes
  ctx.fillStyle = light.lampGlowAlpha > 0.25 ? '#FEF9C3' : '#FEF08A';
  fillRoundedRect(ctx, x - 25, groundY - 228, 10, 12, 3);
  fillRoundedRect(ctx, x + 15, groundY - 228, 10, 12, 3);
}

function drawDowntownTimeSky(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number,
  topY: number,
  midY: number,
  lowY: number,
  bottomH: number,
  worldMinutes: number,
  moonX: number,
  moonY: number,
  weather?: ArenaWeather | null,
  stateForWeather?: ExplorationState
): void {
  const light = getWindowLightingSpec(worldMinutes, weather);
  const x0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const x1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const w = Math.max(0, x1 - x0);
  if (w <= 0) return;

  const zenithTopY = Math.min(topY, -2400);
  const upperMidY = Math.round((topY + midY) * 0.5);
  ctx.fillStyle = light.skyTop;
  ctx.fillRect(x0, zenithTopY, w, upperMidY - zenithTopY + 2);
  ctx.fillStyle = light.skyUpperMid;
  ctx.fillRect(x0, upperMidY, w, midY - upperMidY + 2);
  ctx.fillStyle = light.skyMid;
  ctx.fillRect(x0, midY, w, lowY - midY + 2);
  ctx.fillStyle = light.skyBottom;
  ctx.fillRect(x0, lowY, w, bottomH);

  // Strictly lineless flat-fill stars at dusk/night (including upper zenith for tall viewports & rooftops)
  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 48; i += 1) {
      const sx = ((i * 229 + 73) % starSpanX) - 240;
      if (sx < x0 - 12 || sx > x1 + 12) continue;
      const sy =
        i < 34
          ? topY + 55 + ((i * 89) % Math.max(160, Math.round((lowY - topY) * 0.65)))
          : topY - 380 + (((i - 34) * 83) % 360);
      ctx.fillStyle = i % 5 === 0 ? '#FDE68A' : '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * (0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.8));
      fillCircle(ctx, sx, sy, i % 4 === 0 ? 2.6 : 1.7);
    }
    ctx.restore();
  }

  // Sun or Crescent Moon
  if (moonX + 140 > viewLeft && moonX - 140 < viewRight) {
    if (light.showSun) {
      ctx.fillStyle = light.sunHaloColor;
      fillCircle(ctx, moonX, moonY, 82);
      ctx.fillStyle = light.sunColor;
      fillCircle(ctx, moonX, moonY, 38);
    } else if (light.showMoon) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      fillCircle(ctx, moonX, moonY, 64);
      ctx.fillStyle = '#FEF9C3';
      fillCircle(ctx, moonX, moonY, 32);
      ctx.fillStyle = light.skyTop;
      fillCircle(ctx, moonX + 13, moonY - 7, 27);
    }
  }
  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, topY, lowY + 120);
  }
}

export function drawDowntownCivicBoulevardEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const civicWeather = getExplorationOutdoorWeather(state);
  const light = getWindowLightingSpec(state.worldMinutes, civicWeather);

  ctx.save();

  // 1. Layered Time-of-Day & Weather Sky Bands (zero per-frame gradient allocation!)
  drawDowntownTimeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -780,
    -520,
    -280,
    320,
    state.worldMinutes,
    worldW * 0.78,
    -555,
    civicWeather,
    state
  );

  // Soft drifting clouds (tinted for time of day)
  const cloudDrift = (frameCount * 0.16) % (worldW + 600);
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha;
  for (let i = 0; i < 8; i += 1) {
    const cx = ((i * 580 + cloudDrift) % (worldW + 600)) - 300;
    const cy = -440 - (i % 3) * 58;
    if (cx + 120 < viewLeft || cx - 120 > viewRight) continue;
    fillCircle(ctx, cx - 32, cy + 8, 24);
    fillCircle(ctx, cx, cy - 6, 32);
    fillCircle(ctx, cx + 34, cy + 6, 26);
    fillRoundedRect(ctx, cx - 44, cy + 8, 92, 22, 10);
  }
  ctx.restore();

  // 2. Layered Distant Urban Skyline Silhouettes (gives deep metropolitan perspective)
  const farBuildings: Array<{ x: number; w: number; h: number }> = [
    { x: 60, w: 140, h: 310 },
    { x: 220, w: 120, h: 250 },
    { x: 370, w: 180, h: 360 },
    { x: 610, w: 150, h: 290 },
    { x: 820, w: 200, h: 410 },
    { x: 1090, w: 140, h: 270 },
    { x: 1290, w: 190, h: 350 },
    { x: 1540, w: 160, h: 320 },
    { x: 1760, w: 220, h: 390 },
    { x: 2050, w: 170, h: 340 },
    { x: 2300, w: 210, h: 420 },
    { x: 2590, w: 160, h: 310 },
    { x: 2820, w: 190, h: 360 },
    { x: 3090, w: 150, h: 280 },
    { x: 3320, w: 210, h: 340 },
    { x: 3610, w: 160, h: 290 },
    { x: 3850, w: 180, h: 310 },
  ];
  ctx.fillStyle = '#89B2D9';
  for (const b of farBuildings) {
    if (b.x + b.w < viewLeft || b.x > viewRight) continue;
    ctx.fillRect(b.x, -b.h - 40, b.w, b.h + 100);
  }

  // Midground muted stone city blocks
  const midBlocks: Array<{ x: number; w: number; h: number; col: string }> = [
    { x: 260, w: 280, h: 230, col: '#B5C4D4' },
    { x: 1220, w: 320, h: 250, col: '#A8BACD' },
    { x: 2780, w: 340, h: 240, col: '#B5C4D4' },
    { x: 3240, w: 310, h: 220, col: '#A8BACD' },
  ];
  for (const mb of midBlocks) {
    if (mb.x + mb.w < viewLeft || mb.x > viewRight) continue;
    ctx.fillStyle = mb.col;
    ctx.fillRect(mb.x, -mb.h, mb.w, mb.h + 40);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let wy = -mb.h + 24; wy < -56; wy += 36) {
      for (let wx = mb.x + 22; wx < mb.x + mb.w - 30; wx += 44) {
        ctx.fillRect(wx, wy, 24, 18);
      }
    }
  }

  // 3. Boulevard Ornamental Trees & Streetlamps (grounded via getFloorYAt!)
  for (const tx of [330, 1295, 1495, 2860, 3140, 3330, 3885]) {
    if (tx + 90 < viewLeft || tx - 90 > viewRight) continue;
    drawLinelessUrbanTree(ctx, tx, getFloorYAt(area, tx), 1.0);
  }
  for (const lx of [565, 1185, 1690, 2735, 3555]) {
    if (lx + 40 < viewLeft || lx - 40 > viewRight) continue;
    drawLinelessStreetLamp(ctx, lx, getFloorYAt(area, lx), state.worldMinutes, civicWeather);
  }

  // 4. West Return Archway to Town Centre (`civic_return_town_centre`: x = 190, y = 0)
  if (viewLeft < 340) {
    const highlighted = state.nearbyInteractableId === 'civic_return_town_centre';
    if (highlighted) {
      drawLinelessHighlightGlow(ctx, frameCount, 108, -242, 164, 242);
    }
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 116, -234, 148, 234, 12);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(112, -242, 156, 16);
    // Warm recessed archway opening
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 136, -196, 108, 196, 48);
    ctx.fillStyle = '#7DD3FC';
    fillRoundedRect(ctx, 144, -186, 92, 186, 42);
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 118, -268, 144, 30, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← TOWN CENTRE', 190, -253);
  }

  // 5. West Civic Office Facade & Walkable Canopy (`civic_west_canopy`: x = 620..900, y = -136)
  if (viewRight > 590 && viewLeft < 940) {
    // Limestone municipal facade (medium warm tone for strong avatar contrast)
    ctx.fillStyle = '#D9CFC1';
    ctx.fillRect(626, -340, 268, 340);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(618, -352, 284, 16);
    // Upper architectural windows (warm lit glow at dusk/night/bad weather)
    const civicWinLit = light.exteriorWarmAlpha > 0.24;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const wx = 648 + col * 60;
        const wy = -316 + row * 68;
        if (civicWinLit) {
          ctx.fillStyle = `rgba(254, 240, 138, ${(light.exteriorWarmAlpha * 0.2).toFixed(3)})`;
          fillRoundedRect(ctx, wx - 8, wy - 8, 52, 58, 6);
        }
        ctx.fillStyle = '#475569';
        fillRoundedRect(ctx, wx - 3, wy - 3, 42, 48, 4);
        ctx.fillStyle = civicWinLit ? '#FDE047' : '#93C5FD';
        ctx.fillRect(wx, wy, 36, 42);
        ctx.fillStyle = civicWinLit ? '#FEF9C3' : '#DBEAFE';
        ctx.fillRect(wx, wy, 14, 42);
      }
    }
    // Ground-floor recessed lobby windows
    ctx.fillStyle = '#334155';
    ctx.fillRect(646, -112, 228, 112);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(654, -104, 68, 104);
    ctx.fillRect(732, -104, 64, 104);
    ctx.fillRect(806, -104, 60, 104);

    // Walkable steel-and-stone canopy (`y = -136`, x = 620..900)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 620, -136, 280, 18, 4);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(624, -136, 272, 6);
  }

  // West Bench (`civic_west_bench`: x = 420..572, y = -48)
  if (viewRight > 400 && viewLeft < 600) {
    drawLinelessBench(ctx, 420, 152, -48, 0, '#B47B46', '#92400E', '#334155');
  }

  // 6. Open North Market Alley Arch (`civic_north_alley_arch`: x = 1040, lintel x = 940..1140, y = -196)
  if (viewRight > 910 && viewLeft < 1180) {
    if (state.nearbyInteractableId === 'civic_north_alley_arch') {
      drawLinelessHighlightGlow(ctx, frameCount, 948, -214, 184, 214);
    }
    // Red-brick archway wall
    ctx.fillStyle = '#9A4A36';
    ctx.fillRect(946, -244, 188, 244);
    ctx.fillStyle = '#7C3626';
    ctx.fillRect(946, -244, 188, 26);

    // Open warm-lit Market Lane archway vista
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 976, -172, 128, 172, 56);
    ctx.fillStyle = '#93C5FD';
    fillRoundedRect(ctx, 988, -160, 104, 160, 46);
    // Distant terracotta stall glimpse & warm glowing market lantern
    ctx.fillStyle = '#F59E0B';
    fillRoundedRect(ctx, 1002, -92, 76, 92, 6);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(998, -104, 84, 16);
    ctx.fillStyle = '#FDE047';
    fillCircle(ctx, 1040, -132, 10);
    ctx.fillStyle = '#FEF9C3';
    fillCircle(ctx, 1040, -132, 5);

    // Walkable Stone Lintel matching `civic_alley_arch_ledge` (x = 940..1140, y = -196)
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 940, -196, 200, 16, 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(946, -196, 188, 5);

    // Subtle archway sign
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 978, -230, 124, 24, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MARKET LANE ↑', 1040, -218);
  }

  // 7. Central Terrace West Planter (`civic_terrace_planter_west`: x = 1560..1710, y = -116)
  if (viewRight > 1530 && viewLeft < 1740) {
    const gY = getFloorYAt(area, 1635);
    ctx.fillStyle = '#94A3B8';
    fillRoundedRect(ctx, 1564, -104, 142, Math.max(44, gY + 104), 6);
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 1560, -116, 150, 14, 4);
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(1566, -116, 138, 4);
    // Ornamental terrace boxwood hedge
    ctx.fillStyle = '#15803D';
    fillCircle(ctx, 1600, -126, 16);
    fillCircle(ctx, 1635, -132, 20);
    fillCircle(ctx, 1670, -126, 16);
    ctx.fillStyle = '#4ADE80';
    fillCircle(ctx, 1630, -135, 11);
  }

  // 8. Outdoor Broadcast Van & Unattended Camera Scenery (`civic_broadcast_zone`: x = 1915, terrace y = -60)
  // Roof matches `civic_broadcast_van_roof` (x = 1800..2030, y = -156) — ZERO NPCs!
  if (viewRight > 1740 && viewLeft < 2120) {
    if (state.nearbyInteractableId === 'civic_broadcast_zone') {
      drawLinelessHighlightGlow(ctx, frameCount, 1788, -198, 286, 142);
    }
    const baseY = -60;

    // Broadcast satellite dish folded atop van roof (decorative, behind walk lane)
    ctx.fillStyle = '#475569';
    ctx.fillRect(1842, -182, 10, 26);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(1847, -186, 18, Math.PI * 0.9, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();

    // Unmarked Broadcast Van body (x = 1796..2034, roof y = -156)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    fillRoundedRect(ctx, 1800, baseY - 6, 232, 10, 5);

    ctx.fillStyle = '#E2E8F0';
    fillRoundedRect(ctx, 1800, -156, 230, 84, 12);
    // Walkable roof rack bar aligned to y = -156
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 1800, -156, 230, 12, 4);
    // Civic broadcast navy & amber stripe (generic, zero character/brand names)
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(1800, -112, 230, 22);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(1800, -90, 230, 8);
    // Cab windscreen
    ctx.fillStyle = '#38BDF8';
    fillRoundedRect(ctx, 1966, -142, 54, 34, 6);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(1974, -138, 18, 26);
    // Wheels
    ctx.fillStyle = '#1E293B';
    fillCircle(ctx, 1844, baseY - 14, 16);
    fillCircle(ctx, 1986, baseY - 14, 16);
    ctx.fillStyle = '#94A3B8';
    fillCircle(ctx, 1844, baseY - 14, 7);
    fillCircle(ctx, 1986, baseY - 14, 7);

    // Unattended Tripod Broadcast Camera beside van (x = 2060, grounded on terrace y = -60)
    const camX = 2056;
    ctx.fillStyle = '#334155';
    // Tripod legs (filled quads — zero strokes)
    ctx.beginPath();
    ctx.moveTo(camX - 3, baseY - 62);
    ctx.lineTo(camX + 3, baseY - 62);
    ctx.lineTo(camX - 16, baseY);
    ctx.lineTo(camX - 22, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(camX - 3, baseY - 62);
    ctx.lineTo(camX + 3, baseY - 62);
    ctx.lineTo(camX + 22, baseY);
    ctx.lineTo(camX + 16, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(camX - 3, baseY - 66, 6, 66);
    // Camera body & matte box lens
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, camX - 20, baseY - 88, 38, 24, 5);
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, camX + 16, baseY - 84, 14, 16, 3);
    // Dim tally light (off — unattended!)
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.arc(camX - 8, baseY - 91, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9. Police Station Exterior Facade & Closed Doors Placeholder
  // (`civic_police_station_doors`: x = 2320, terrace y = -60, portico ledge x = 2140..2500, y = -236)
  if (viewRight > 2080 && viewLeft < 2560) {
    const baseY = -60;
    // Main civic limestone precinct structure (raised slightly so POLICE STATION sign sits cleanly above E-prompt)
    ctx.fillStyle = '#CFD8E3';
    ctx.fillRect(2120, -456, 400, 396);
    // Deep navy parapet & upper cornice
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(2108, -472, 424, 22);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(2114, -450, 412, 10);

    // Upper precinct windows (warm dusk/night/bad-weather glow)
    const precinctWinLit = light.exteriorWarmAlpha > 0.24;
    for (const wx of [2154, 2236, 2368, 2450]) {
      if (precinctWinLit) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(light.exteriorWarmAlpha * 0.22).toFixed(3)})`;
        fillRoundedRect(ctx, wx - 8, -434, 56, 66, 6);
      }
      ctx.fillStyle = '#334155';
      fillRoundedRect(ctx, wx - 3, -428, 46, 54, 4);
      ctx.fillStyle = precinctWinLit ? '#FDE047' : '#93C5FD';
      ctx.fillRect(wx, -424, 40, 46);
      ctx.fillStyle = precinctWinLit ? '#FEF9C3' : '#E0F2FE';
      ctx.fillRect(wx, -424, 14, 46);
    }

    // Engraved "POLICE STATION" Civic Lintel Band (high enough to stay 100% visible above [E] prompt!)
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 2190, -356, 260, 44, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 20px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE STATION', 2320, -334);

    // Four classical limestone pilasters framing the portico
    for (const cx of [2148, 2212, 2404, 2468]) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx, -220, 24, 160);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx - 4, -224, 32, 10);
    }

    // Walkable Portico Cornice Ledge (`civic_police_portico_ledge`: x = 2140..2500, y = -236)
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, 2140, -236, 360, 16, 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(2146, -236, 348, 6);

    // Twin iconic Blue Precinct Lamps flanking the entrance
    for (const bx of [2246, 2394]) {
      ctx.fillStyle = '#1E293B';
      fillRoundedRect(ctx, bx - 9, -184, 18, 26, 4);
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.arc(bx, -190, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#93C5FD';
      ctx.beginPath();
      ctx.arc(bx - 2, -193, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Open Police Station Double Doors centered at x = 2320
    if (state.nearbyInteractableId === 'civic_police_station_doors') {
      drawLinelessHighlightGlow(ctx, frameCount, 2254, -214, 132, 154);
    }
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 2260, -206, 120, 146, 6);
    // Warm sunlit precinct lobby glimpse inside the glass doors
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(2268, -196, 48, 136);
    ctx.fillRect(2324, -196, 48, 136);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(2274, -188, 36, 74);
    ctx.fillRect(2330, -188, 36, 74);
    // Navy lower kickplates & brass pulls
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(2268, -104, 48, 44);
    ctx.fillRect(2324, -104, 48, 44);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2308, -124, 6, 22);
    ctx.fillRect(2326, -124, 6, 22);
    // Crisp "OPEN" card on glass
    ctx.fillStyle = '#16A34A';
    fillRoundedRect(ctx, 2294, -158, 52, 18, 4);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9px "Bricolage Grotesque", sans-serif';
    ctx.fillText('OPEN', 2320, -149);

    // Entrance threshold slab on terrace
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(2238, baseY - 8, 164, 8);
  }

  // 10. East Terrace Information Kiosk (`civic_kiosk_canopy_east`: x = 2560..2730, y = -176) & Bench (`y = -108`)
  if (viewRight > 2530 && viewLeft < 2760) {
    const baseY = -60;
    // Kiosk rear structure
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(2582, -162, 126, 102);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(2594, -150, 102, 48);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(2604, -140, 82, 28);
    if (state.explorationProgress?.worldFlags?.errand_bronze_flyers_done) {
      // Bronze's golden showcase flyer mounted proudly inside the civic kiosk display
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(2608, -138, 74, 24);
      ctx.fillStyle = '#B45309';
      ctx.fillRect(2608, -138, 74, 6);
      ctx.fillStyle = '#78350F';
      ctx.font = '900 7px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEIGHBOURHOOD', 2645, -126);
      ctx.fillStyle = '#D97706';
      ctx.fillText('SHOWCASE ★', 2645, -118);
    }
    // Walkable kiosk awning (`y = -176`)
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 2560, -176, 170, 14, 4);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(2566, -176, 158, 5);
    // Terrace Bench (`x = 2570..2718, y = -108`)
    drawLinelessBench(ctx, 2570, 148, -108, baseY, '#B47B46', '#92400E', '#334155');
  }

  // 11. East Promenade Bench (`civic_east_bench`: x = 3420..3572, y = -48) & Stone Pergola (`3620..3850, y = -144`)
  if (viewRight > 3390 && viewLeft < 3880) {
    drawLinelessBench(ctx, 3420, 152, -48, 0, '#B47B46', '#92400E', '#334155');

    // Stone Promenade Pergola (`x = 3620..3850, y = -144`)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(3634, -132, 18, 132);
    ctx.fillRect(3818, -132, 18, 132);
    ctx.fillStyle = '#94A3B8';
    fillRoundedRect(ctx, 3620, -144, 230, 16, 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(3626, -144, 218, 5);
    // Trailing decorative ivy tuft atop pergola edge
    ctx.fillStyle = '#16A34A';
    fillCircle(ctx, 3670, -146, 12);
    fillCircle(ctx, 3692, -148, 10);
    fillCircle(ctx, 3795, -146, 11);

    // Update 2D.3 Phase 1 — Festive showcase pennants along pergola once Bronze's flyers are posted
    if (state.explorationProgress?.worldFlags?.errand_bronze_flyers_done) {
      const pennantColors = ['#F59E0B', '#0EA5E9', '#10B981', '#F43F5E', '#A855F7', '#FACC15'];
      for (let i = 0; i < 6; i += 1) {
        const px = 3656 + i * 28;
        ctx.fillStyle = pennantColors[i % pennantColors.length];
        ctx.beginPath();
        ctx.moveTo(px, -128);
        ctx.lineTo(px + 22, -128);
        ctx.lineTo(px + 11, -110);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 12. Open East Hospital Grounds Gateway (`civic_east_hospital_gate`: x = 3990, y = 0)
  if (viewRight > 3860) {
    const highlighted = state.nearbyInteractableId === 'civic_east_hospital_gate';
    if (highlighted) {
      drawLinelessHighlightGlow(ctx, frameCount, 3902, -234, 176, 234);
    }
    // Sunlit green hospital courtyard vista visible through the open gate
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(3940, -200, 100, 200);
    ctx.fillStyle = '#86EFAC';
    fillCircle(ctx, 3960, -78, 38);
    fillCircle(ctx, 4020, -86, 42);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(3962, -142, 56, 142);
    // Subtle red medical cross emblem on distant hospital wing
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(3986, -126, 8, 24);
    ctx.fillRect(3978, -118, 24, 8);

    // Tall pale-stone gateway pillars & arched lintel
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 3908, -226, 34, 226, 5);
    fillRoundedRect(ctx, 4038, -226, 34, 226, 5);
    ctx.fillStyle = '#E2E8F0';
    fillRoundedRect(ctx, 3902, -228, 176, 26, 6);

    // Open gate leaves swung neatly against the inner stone pillars
    ctx.fillStyle = '#334155';
    ctx.fillRect(3942, -184, 14, 178);
    ctx.fillRect(4024, -184, 14, 178);

    // Clean Hospital Grounds gateway sign tucked inside the lintel
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 3934, -224, 112, 18, 5);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSPITAL →', 3990, -215);
  }

  // 13. Contiguous Sloped Civic Boulevard Paving (exact match to groundProfile!)
  // Sample every 20px inside visible frustum for razor-sharp slope continuity
  const paveStart = Math.max(-60, Math.floor((viewLeft - 60) / 20) * 20);
  const paveEnd = Math.min(worldW + 60, Math.ceil((viewRight + 60) / 20) * 20);

  // Lower asphalt/sub-pavement base
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart) + 28);
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 28);
  }
  ctx.lineTo(paveEnd, 240);
  ctx.lineTo(paveStart, 240);
  ctx.closePath();
  ctx.fill();

  // Mid sidewalk stone deck
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart));
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = paveEnd; x >= paveStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 34);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp top curb stone edge
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart));
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = paveEnd; x >= paveStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 7);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle paving-stone joint accents along the boulevard
  const jointStart = Math.max(0, Math.floor(viewLeft / 96) * 96);
  const jointEnd = Math.min(worldW, Math.ceil(viewRight / 96) * 96);
  ctx.fillStyle = '#94A3B8';
  for (let jx = jointStart; jx <= jointEnd; jx += 96) {
    const jy = getFloorYAt(area, jx);
    ctx.fillRect(jx, jy + 7, 3, 27);
  }

  // Retaining wall trim under the raised Central Civic Terrace (x = 1200..3240)
  if (viewRight > 1200 && viewLeft < 3240) {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(1200, 34);
    ctx.lineTo(1700, -26);
    ctx.lineTo(2740, -26);
    ctx.lineTo(3240, 34);
    ctx.lineTo(3240, 52);
    ctx.lineTo(1200, 52);
    ctx.closePath();
    ctx.fill();
  }

  // Far-left / far-right boundary stone bollards
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -140, 48, 200);
  ctx.fillRect(worldW - 48, -140, 48, 200);

  ctx.restore();
}

// ============================================================================
// 3. MARKET LANE (`downtown_market_lane`, 3800 x 880)
// Warm bustling back-street lane with hanging lantern garlands, striped market
// stall awnings, interactive overhead delivery gantry, and an east iron fire
// escape climbing directly onto Downtown Rooftops. 100% lineless.
// ============================================================================

function drawMarketCrateStack(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  width: number,
  groundY: number
): void {
  const h = Math.max(24, groundY - topY);
  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  fillRoundedRect(ctx, x + 6, groundY - 4, width - 12, 8, 4);
  // Wooden shipping crate bodies
  ctx.fillStyle = '#92400E';
  fillRoundedRect(ctx, x + 4, topY + 6, width - 8, h - 6, 5);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(x + 12, topY + 14, width - 24, Math.max(10, h - 22));
  // Horizontal plank bands
  ctx.fillStyle = '#78350F';
  ctx.fillRect(x + 10, topY + Math.floor(h * 0.45), width - 20, 5);
  ctx.fillRect(x + Math.floor(width * 0.5) - 3, topY + 10, 6, Math.max(12, h - 16));
  // Crisp walkable top plank aligned to topY
  ctx.fillStyle = '#D97706';
  fillRoundedRect(ctx, x, topY, width, 12, 4);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(x + 6, topY, width - 12, 4);
}

function drawMarketStallAwning(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  width: number,
  groundY: number,
  stripeA: string,
  stripeB: string,
  counterTone: string,
  label: string
): void {
  const postH = Math.max(20, groundY - topY);
  // Support poles
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 14, topY + 14, 10, postH - 14);
  ctx.fillRect(x + width - 24, topY + 14, 10, postH - 14);

  // Back stall counter & colourful merchandise bins
  const counterTop = groundY - 56;
  ctx.fillStyle = counterTone;
  fillRoundedRect(ctx, x + 22, counterTop, width - 44, 56, 6);
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(x + 32, counterTop + 10, width - 64, 18);

  // Colourful produce/goods circles sitting neatly on the counter
  const goodsColors = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#EC4899'];
  for (let gx = x + 44, gi = 0; gx < x + width - 44; gx += 32, gi += 1) {
    ctx.fillStyle = goodsColors[gi % goodsColors.length];
    fillCircle(ctx, gx, counterTop - 7, 10);
    fillCircle(ctx, gx + 12, counterTop - 5, 8);
  }

  // Striped walkable awning canopy aligned cleanly with topY
  const stripeW = 28;
  const stripeCount = Math.max(4, Math.ceil(width / stripeW));
  const actualW = width / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    const sx = x + i * actualW;
    ctx.fillRect(sx, topY, actualW + 0.6, 20);
    // Scalloped bottom valance
    fillCircle(ctx, sx + actualW * 0.5, topY + 20, actualW * 0.48);
  }
  // Crisp highlight lip at exact topY collision surface
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(x + 6, topY, width - 12, 4);

  // Small hanging stall banner sign
  ctx.fillStyle = '#14151C';
  fillRoundedRect(ctx, x + width * 0.5 - 52, topY + 30, 104, 20, 5);
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + width * 0.5, topY + 40);
}

function drawFireEscapePlatform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  // Steel wall mounting brackets underneath
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(x + 14, y + height, 10, 22);
  ctx.fillRect(x + width - 24, y + height, 10, 22);
  // Decorative cast-iron railing posts & top rail behind platform
  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 4, y - 34, width - 8, 5);
  for (let rx = x + 12; rx <= x + width - 12; rx += 26) {
    ctx.fillRect(rx, y - 32, 4, 32);
  }
  // Solid iron deck aligned cleanly with y
  ctx.fillStyle = '#1E293B';
  fillRoundedRect(ctx, x, y, width, height, 3);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(x + 6, y, width - 12, 4);
}

export function drawDowntownMarketLaneEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const marketWeather = getExplorationOutdoorWeather(state);
  const light = getWindowLightingSpec(state.worldMinutes, marketWeather);

  ctx.save();

  // 1. Time-of-Day & Weather Market Lane Sky Bands
  drawDowntownTimeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -860,
    -540,
    -260,
    320,
    state.worldMinutes,
    worldW * 0.74,
    -640,
    marketWeather,
    state
  );

  // Drifting lineless sky clouds
  const cloudDrift = (frameCount * 0.14) % 960;
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha * 0.85;
  for (let cx = -300; cx < worldW + 400; cx += 620) {
    const wx = cx + cloudDrift * 0.45;
    if (wx + 180 < viewLeft || wx - 120 > viewRight) continue;
    fillCircle(ctx, wx, -600, 34);
    fillCircle(ctx, wx + 36, -612, 42);
    fillCircle(ctx, wx + 76, -600, 32);
    fillRoundedRect(ctx, wx - 22, -598, 120, 28, 14);
  }
  ctx.restore();

  // 2. Warm Brick & Plaster Market Facade Row (background architecture)
  const buildings = [
    { x: 48, w: 460, h: 460, wall: '#D97757', trim: '#9A3412', win: '#FEF08A' },
    { x: 520, w: 540, h: 490, wall: '#E8B87D', trim: '#B45309', win: '#E0F2FE' },
    { x: 1080, w: 560, h: 520, wall: '#C96A52', trim: '#7C2D12', win: '#FEF3C7' },
    { x: 1660, w: 620, h: 480, wall: '#E5CFA3', trim: '#92400E', win: '#DBEAFE' },
    { x: 2300, w: 560, h: 510, wall: '#5D8C89', trim: '#115E59', win: '#FEF08A' },
    { x: 2880, w: 872, h: 540, wall: '#B85D43', trim: '#7C2D12', win: '#FDE68A' },
  ];
  for (const b of buildings) {
    if (b.x + b.w < viewLeft - 80 || b.x > viewRight + 80) continue;
    const baseY = getFloorYAt(area, b.x + b.w * 0.5);
    ctx.fillStyle = b.wall;
    ctx.fillRect(b.x, baseY - b.h, b.w, b.h + 80);
    // Roof cornice
    ctx.fillStyle = b.trim;
    ctx.fillRect(b.x - 6, baseY - b.h - 14, b.w + 12, 22);
    // Upper apartment windows (warm glowing panes in evening/night/bad weather)
    const aptLit = light.exteriorWarmAlpha > 0.24;
    for (let wx = b.x + 42; wx < b.x + b.w - 64; wx += 96) {
      for (let wy = baseY - b.h + 44; wy < baseY - 240; wy += 94) {
        if (aptLit) {
          ctx.fillStyle = `rgba(254, 240, 138, ${(light.exteriorWarmAlpha * 0.22).toFixed(3)})`;
          fillRoundedRect(ctx, wx - 10, wy - 10, 64, 76, 8);
        }
        ctx.fillStyle = b.trim;
        fillRoundedRect(ctx, wx - 4, wy - 4, 52, 64, 6);
        ctx.fillStyle = aptLit ? '#FDE047' : b.win;
        fillRoundedRect(ctx, wx, wy, 44, 56, 4);
        ctx.fillStyle = aptLit ? 'rgba(255, 251, 235, 0.55)' : 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(wx + 6, wy + 6, 12, 44);
      }
    }
  }

  // 3. Overhead String Lanterns (strictly lineless dot-cord & glowing paper globes)
  const lanternSpans = [
    { x1: 420, x2: 1120, y: -346 },
    { x1: 1120, x2: 1920, y: -346 },
    { x1: 1920, x2: 2680, y: -346 },
  ];
  for (const anchorX of [420, 1120, 1920, 2680]) {
    if (anchorX < viewLeft - 24 || anchorX > viewRight + 24) continue;
    ctx.fillStyle = '#334155';
    fillCircle(ctx, anchorX, -346, 4.5);
  }
  const lanternColors = ['#EF4444', '#F59E0B', '#FACC15', '#FB7185', '#10B981'];
  for (const span of lanternSpans) {
    if (span.x2 < viewLeft - 60 || span.x1 > viewRight + 60) continue;
    const steps = 10;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const lx = span.x1 + (span.x2 - span.x1) * t;
      const sag = Math.sin(t * Math.PI) * 34;
      const ly = span.y + sag;
      // Thin dark cord link segment
      if (i < steps) {
        const nextT = (i + 1) / steps;
        const nx = span.x1 + (span.x2 - span.x1) * nextT;
        const ny = span.y + Math.sin(nextT * Math.PI) * 34;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(lx, ly - 1.5);
        ctx.lineTo(nx, ny - 1.5);
        ctx.lineTo(nx, ny + 1.5);
        ctx.lineTo(lx, ly + 1.5);
        ctx.closePath();
        ctx.fill();
      }
      if (i > 0 && i < steps) {
        const sway = Math.sin(frameCount * 0.05 + i * 0.9) * 2.2;
        const lanternHaloAlpha = 0.24 + light.lampGlowAlpha * 0.34;
        const lanternHaloRadius = 17 + light.lampGlowAlpha * 13;
        ctx.fillStyle = `rgba(254, 240, 138, ${lanternHaloAlpha.toFixed(3)})`;
        fillCircle(ctx, lx + sway, ly + 16, lanternHaloRadius);
        ctx.fillStyle = lanternColors[i % lanternColors.length];
        fillRoundedRect(ctx, lx - 10 + sway, ly + 4, 20, 24, 9);
        ctx.fillStyle = '#FEF9C3';
        fillCircle(ctx, lx + sway, ly + 16, 5 + light.lampGlowAlpha * 2);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(lx - 5 + sway, ly + 2, 10, 4);
        ctx.fillRect(lx - 4 + sway, ly + 26, 8, 4);
      }
    }
  }

  // 4. West Service Gate Back to Shopping Centre (`market_to_shopping_gate`: x = 185)
  if (viewLeft < 340) {
    if (state.nearbyInteractableId === 'market_to_shopping_gate') {
      drawLinelessHighlightGlow(ctx, frameCount, 104, -228, 162, 228);
    }
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 110, -222, 150, 222, 8);
    ctx.fillStyle = '#E0F2FE';
    fillRoundedRect(ctx, 124, -196, 122, 196, 6);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(132, -184, 106, 184);
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 108, -252, 154, 28, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← SHOPPING CTR', 185, -238);
  }

  // 5. Market Stalls, Crates & Overhead Awning Parkour Platforms
  if (viewRight > 490 && viewLeft < 720) {
    drawMarketCrateStack(ctx, 520, -68, 160, 0);
  }
  if (viewRight > 700 && viewLeft < 1040) {
    drawMarketStallAwning(ctx, 730, -148, 280, 0, '#16A34A', '#FAF6EC', '#B45309', 'FRESH PRODUCE');
  }
  // Market Noticeboard (`market_lantern_board`: x = 920)
  if (viewRight > 850 && viewLeft < 990) {
    if (state.nearbyInteractableId === 'market_lantern_board') {
      drawLinelessHighlightGlow(ctx, frameCount, 876, -138, 88, 138);
    }
    ctx.fillStyle = '#78350F';
    ctx.fillRect(894, -126, 8, 126);
    ctx.fillRect(938, -126, 8, 126);
    fillRoundedRect(ctx, 880, -134, 80, 74, 6);
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 888, -126, 64, 58, 4);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(896, -116, 48, 6);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(896, -102, 42, 4);
    ctx.fillRect(896, -92, 36, 4);
    ctx.fillRect(896, -82, 44, 4);
  }
  if (viewRight > 1070 && viewLeft < 1410) {
    const gY = getFloorYAt(area, 1240);
    drawMarketStallAwning(ctx, 1100, -168, 280, gY, '#EA580C', '#FEF3C7', '#78350F', 'NOODLE CART');
  }

  // Lantern Sign Truss (`market_lantern_truss`: x = 1470..1770, y = -236)
  if (viewRight > 1440 && viewLeft < 1800) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(1484, -220, 12, 172);
    ctx.fillRect(1744, -220, 12, 172);
    fillRoundedRect(ctx, 1470, -236, 300, 16, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(1476, -236, 288, 5);
  }

  // Steam & Spice Noodle Cart (`market_noodle_counter`: x = 1580, anchorY = -48)
  if (viewRight > 1500 && viewLeft < 1660) {
    if (state.nearbyInteractableId === 'market_noodle_counter') {
      drawLinelessHighlightGlow(ctx, frameCount, 1524, -142, 112, 94);
    }
    ctx.fillStyle = '#9A3412';
    fillRoundedRect(ctx, 1532, -104, 96, 56, 6);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(1540, -112, 80, 12);
    // Gentle rising lineless steam puffs
    const steamY = (frameCount * 0.5) % 28;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    fillCircle(ctx, 1564, -124 - steamY, 9);
    fillCircle(ctx, 1592, -134 - ((steamY + 14) % 28), 7);
  }

  // Coral's Market Stall (`corals_market_stall` beneath `market_tea_awning`: x = 1680..1900, y = -144)
  if (viewRight > 1650 && viewLeft < 1930) {
    if (state.nearbyInteractableId === 'corals_market_stall') {
      drawLinelessHighlightGlow(ctx, frameCount, 1690, -148, 200, 100);
    }
    drawMarketStallAwning(ctx, 1680, -144, 220, -48, '#E11D48', '#FFF1F2', '#881337', "CORAL'S STALL");
    // Warm timber stall counter & display goods (lantern, ceramic teapot, cinnamon buns)
    ctx.fillStyle = '#9A5B2C';
    fillRoundedRect(ctx, 1712, -88, 156, 40, 5);
    ctx.fillStyle = '#B8733F';
    ctx.fillRect(1712, -88, 156, 7);
    // Hanging warm paper lantern under awning
    ctx.fillStyle = '#FB7185';
    fillCircle(ctx, 1742, -110, 11);
    ctx.fillStyle = '#FDE68A';
    fillCircle(ctx, 1742, -110, 5);
    // Glazed teal ceramic teapot on counter
    ctx.fillStyle = '#0D9488';
    fillCircle(ctx, 1788, -97, 10);
    ctx.fillStyle = '#5EEAD4';
    ctx.fillRect(1783, -109, 10, 4);
    // Warm cinnamon buns on ceramic plate
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(1820, -92, 34, 4);
    ctx.fillStyle = '#D97706';
    fillCircle(ctx, 1830, -96, 6);
    fillCircle(ctx, 1844, -96, 6);
    ctx.fillStyle = '#FEF3C7';
    fillCircle(ctx, 1830, -98, 2.5);
    fillCircle(ctx, 1844, -98, 2.5);
  }

  // Central Lantern Canopy (`market_central_canopy`: x = 1860..2200, y = -236)
  if (viewRight > 1830 && viewLeft < 2230) {
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(1874, -220, 12, 172);
    ctx.fillRect(2174, -220, 12, 172);
    ctx.fillStyle = '#DC2626';
    fillRoundedRect(ctx, 1860, -236, 340, 18, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1866, -236, 328, 5);
  }

  // 6. South Civic Alley Arch (`market_to_civic_arch`: x = 2020, anchorY = -48)
  if (viewRight > 1910 && viewLeft < 2140) {
    if (state.nearbyInteractableId === 'market_to_civic_arch') {
      drawLinelessHighlightGlow(ctx, frameCount, 1942, -214, 156, 166);
    }
    ctx.fillStyle = '#7C3626';
    fillRoundedRect(ctx, 1950, -206, 140, 158, 12);
    ctx.fillStyle = '#93C5FD';
    fillRoundedRect(ctx, 1966, -190, 108, 142, 48);
    // Distant Civic Boulevard stone column glimpse
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1996, -124, 14, 76);
    ctx.fillRect(2030, -124, 14, 76);
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 1954, -226, 132, 24, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CIVIC BLVD ↓', 2020, -214);
  }

  // Corner Bakery Awning (`market_bakery_awning`: x = 2290..2550, y = -200)
  if (viewRight > 2260 && viewLeft < 2580) {
    const gY = getFloorYAt(area, 2420);
    drawMarketStallAwning(ctx, 2290, -200, 260, gY, '#DB2777', '#FCE7F3', '#831843', 'BAKERY');
  }

  // 7. Interactive Overhead Delivery Gantry Catwalk (`market_gantry_catwalk`: x = 2620..2930, y = -224)
  if (viewRight > 2590 && viewLeft < 2960) {
    const relayRt = state.setPieces.find((sp) => sp.id === 'market_gantry_relay');
    const gantryDown = relayRt?.relayStatus === 'active';
    // Overhead iron pulley mounts anchored high along the alley walls
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 2628, -364, 20, 18, 4);
    fillRoundedRect(ctx, 2902, -364, 20, 18, 4);
    if (gantryDown) {
      // Extended iron delivery bridge locked cleanly at y = -224 with taut winch cables
      ctx.fillStyle = '#475569';
      ctx.fillRect(2635, -346, 6, 124);
      ctx.fillRect(2909, -346, 6, 124);
      ctx.fillStyle = '#1E293B';
      fillRoundedRect(ctx, 2620, -224, 310, 16, 4);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(2626, -224, 298, 5);
    }
  }

  // 8. East Shipping Crates & Multi-Tier Iron Fire Escape up to Downtown Rooftops
  if (viewRight > 2940) {
    drawMarketCrateStack(ctx, 2980, -64, 160, 0);

    // Fire Escape wall backing & diagonal zig-zag iron stair beams (lineless quads!)
    ctx.fillStyle = '#334155';
    ctx.fillRect(3170, -380, 10, 380);
    ctx.fillRect(3614, -380, 10, 380);

    drawFireEscapePlatform(ctx, 3180, -144, 220, 14);
    drawFireEscapePlatform(ctx, 2970, -224, 230, 14);
    drawFireEscapePlatform(ctx, 3200, -292, 210, 14);
    drawFireEscapePlatform(ctx, 3310, -352, 320, 16);

    // Top Rooftop Fire Escape Ladder Portal (`market_to_rooftops_ladder`: x = 3480, anchorY = -352)
    if (state.nearbyInteractableId === 'market_to_rooftops_ladder') {
      drawLinelessHighlightGlow(ctx, frameCount, 3418, -468, 124, 116);
    }
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(3456, -456, 8, 104);
    ctx.fillRect(3496, -456, 8, 104);
    ctx.fillStyle = '#94A3B8';
    for (let ry = -370; ry >= -444; ry -= 18) {
      ctx.fillRect(3464, ry, 32, 5);
    }
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 3418, -482, 124, 26, 6);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ROOFTOPS ↑', 3480, -469);
  }

  // 9. Contiguous Cobbled Market Lane Paving (exact match to groundProfile!)
  const paveStart = Math.max(-60, Math.floor((viewLeft - 60) / 20) * 20);
  const paveEnd = Math.min(worldW + 60, Math.ceil((viewRight + 60) / 20) * 20);

  ctx.fillStyle = '#57534E';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart) + 26);
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 26);
  }
  ctx.lineTo(paveEnd, 240);
  ctx.lineTo(paveStart, 240);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#A8A29E';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart));
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = paveEnd; x >= paveStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 30);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E7E5E4';
  ctx.beginPath();
  ctx.moveTo(paveStart, getFloorYAt(area, paveStart));
  for (let x = paveStart; x <= paveEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = paveEnd; x >= paveStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 6);
  }
  ctx.closePath();
  ctx.fill();

  // Subtle cobblestone paving accents
  const cobbleStart = Math.max(0, Math.floor(viewLeft / 64) * 64);
  const cobbleEnd = Math.min(worldW, Math.ceil(viewRight / 64) * 64);
  ctx.fillStyle = '#78716C';
  for (let cx = cobbleStart; cx <= cobbleEnd; cx += 64) {
    const cy = getFloorYAt(area, cx);
    fillRoundedRect(ctx, cx + 6, cy + 10, 26, 10, 3);
    fillRoundedRect(ctx, cx + 36, cy + 16, 22, 10, 3);
  }

  // Far-left / far-right brick alley walls
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -260, 48, 320);
  ctx.fillRect(worldW - 48, -420, 48, 480);

  ctx.restore();
}

// ============================================================================
// 4. DOWNTOWN ROOFTOPS (`downtown_rooftops`, 4200 x 940)
// Breezy high-altitude parkour skyline spanning the Shopping Centre glass
// skylight, Central Water Tower lookout, interactive Express Crane Catwalk,
// Colourworks Neon Billboard, and Market Lane fire-escape drop. 100% lineless.
// ============================================================================

function drawRooftopHvacBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  width: number,
  groundY: number
): void {
  const h = Math.max(24, groundY - topY);
  ctx.fillStyle = '#64748B';
  fillRoundedRect(ctx, x + 4, topY + 6, width - 8, h - 6, 6);
  ctx.fillStyle = '#94A3B8';
  fillRoundedRect(ctx, x, topY, width, 14, 4);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x + 6, topY, width - 12, 4);
  // Louvred vent grille slats (lineless fillRect)
  ctx.fillStyle = '#334155';
  const slats = Math.min(4, Math.floor((h - 22) / 11));
  for (let i = 0; i < slats; i += 1) {
    ctx.fillRect(x + 18, topY + 22 + i * 11, width - 36, 5);
  }
}

function drawRooftopCatwalk(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: string
): void {
  // Subtle handrail silhouette behind deck
  ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.fillRect(x + 6, y - 26, width - 12, 4);
  for (let rx = x + 14; rx <= x + width - 14; rx += 42) {
    ctx.fillRect(rx, y - 26, 4, 26);
  }
  // Deck slab aligned cleanly to y
  ctx.fillStyle = '#1E293B';
  fillRoundedRect(ctx, x, y, width, height, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y, width - 12, 5);
}

export function drawDowntownRooftopsEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const rooftopWeather = getExplorationOutdoorWeather(state);
  const light = getWindowLightingSpec(state.worldMinutes, rooftopWeather);

  ctx.save();

  // 1. Expansive High-Altitude Time-of-Day & Weather Sky Bands
  drawDowntownTimeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -920,
    -580,
    -280,
    420,
    state.worldMinutes,
    3550,
    -610,
    rooftopWeather,
    state
  );

  // Drifting high-altitude clouds
  const cloudDrift = (frameCount * 0.22) % 1080;
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha * 0.88;
  for (let cx = -360; cx < worldW + 480; cx += 560) {
    const wx = cx + cloudDrift * 0.5;
    if (wx + 200 < viewLeft || wx - 140 > viewRight) continue;
    fillCircle(ctx, wx, -540, 38);
    fillCircle(ctx, wx + 44, -556, 48);
    fillCircle(ctx, wx + 92, -542, 34);
    fillRoundedRect(ctx, wx - 28, -536, 148, 30, 15);
  }
  ctx.restore();

  // 2. Distant Panoramic District Skyline (Forest pine ridge west, Downtown towers center, Desert mesas east)
  const skylineTowers = [
    { x: 180, w: 170, h: 250, c: '#94B8D7' },
    { x: 420, w: 210, h: 310, c: '#86ACC9' },
    { x: 760, w: 190, h: 260, c: '#94B8D7' },
    { x: 1120, w: 230, h: 340, c: '#7EA5C4' },
    { x: 1580, w: 190, h: 290, c: '#94B8D7' },
    { x: 2040, w: 240, h: 350, c: '#7EA5C4' },
    { x: 2660, w: 220, h: 300, c: '#86ACC9' },
    { x: 3140, w: 210, h: 330, c: '#7EA5C4' },
    { x: 3680, w: 240, h: 260, c: '#94B8D7' },
  ];
  for (const t of skylineTowers) {
    if (t.x + t.w < viewLeft - 80 || t.x > viewRight + 80) continue;
    ctx.fillStyle = t.c;
    ctx.fillRect(t.x, -t.h, t.w, t.h + 160);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let wy = -t.h + 24; wy < -40; wy += 36) {
      ctx.fillRect(t.x + 18, wy, t.w - 36, 12);
    }
  }

  // 3. West Mall Skylight Roof Hatch (`rooftops_to_shopping_hatch`: x = 230, anchorY = 0)
  if (viewLeft < 420) {
    if (state.nearbyInteractableId === 'rooftops_to_shopping_hatch') {
      drawLinelessHighlightGlow(ctx, frameCount, 152, -118, 156, 118);
    }
    // Raised glass & steel roof access housing
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 162, -92, 136, 92, 8);
    ctx.fillStyle = '#0F172A';
    fillRoundedRect(ctx, 178, -76, 104, 76, 6);
    // Warm golden glow rising from the Shopping Centre atrium below
    ctx.fillStyle = '#FDE68A';
    fillRoundedRect(ctx, 188, -64, 84, 64, 4);
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 154, -124, 152, 26, 6);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↓ SHOPPING CTR', 230, -111);
  }

  // 4. West Skylight Parkour Tier & Arched Mall Glass Skylight Dome
  if (viewRight > 470 && viewLeft < 680) {
    drawRooftopHvacBox(ctx, 500, -76, 150, 0);
  }
  // Arched Glass Skylight Dome rising over x = 1320..1860 (base y = -72)
  if (viewRight > 1280 && viewLeft < 1900) {
    if (state.nearbyInteractableId === 'rooftops_skylight_window') {
      drawLinelessHighlightGlow(ctx, frameCount, 1506, -158, 148, 86);
    }
    ctx.fillStyle = '#0284C7';
    fillRoundedRect(ctx, 1340, -116, 500, 44, 22);
    ctx.fillStyle = '#BAE6FD';
    fillRoundedRect(ctx, 1356, -110, 468, 34, 16);
    // Skylight mullion ribs (lineless fillRect)
    ctx.fillStyle = '#0369A1';
    for (let mx = 1410; mx < 1800; mx += 64) {
      ctx.fillRect(mx, -116, 6, 44);
    }
  }
  if (viewRight > 690 && viewLeft < 1010) {
    drawRooftopCatwalk(ctx, 720, -156, 260, 16, '#38BDF8');
  }
  if (viewRight > 1050 && viewLeft < 1470) {
    drawRooftopCatwalk(ctx, 1080, -228, 360, 16, '#38BDF8');
  }
  if (viewRight > 1510 && viewLeft < 1850) {
    // Solar panel canopy (`roof_solar_canopy`: x = 1540..1820, y = -168)
    ctx.fillStyle = '#334155';
    ctx.fillRect(1564, -152, 10, 80);
    ctx.fillRect(1786, -152, 10, 80);
    drawRooftopCatwalk(ctx, 1540, -168, 280, 16, '#0EA5E9');
  }

  // 5. Central Water Tower & Multi-Tier Scaffolding (`x = 2120..2870`, peaking at `y = -332`)
  if (viewRight > 2090 && viewLeft < 2900) {
    drawRooftopHvacBox(ctx, 2120, -88, 170, -12);
    drawRooftopHvacBox(ctx, 2690, -100, 180, -12);

    // Tall Steel Support Legs of the Iconic Downtown Water Tower
    ctx.fillStyle = '#334155';
    ctx.fillRect(2376, -320, 16, 308);
    ctx.fillRect(2498, -320, 14, 308);
    ctx.fillRect(2616, -320, 16, 308);

    // Timber Water Tank Drum sitting above the skyline deck (`y = -332`)
    ctx.fillStyle = '#92400E';
    fillRoundedRect(ctx, 2394, -498, 232, 166, 12);
    ctx.fillStyle = '#B45309';
    for (let sx = 2408; sx < 2610; sx += 22) {
      ctx.fillRect(sx, -492, 14, 154);
    }
    // Iron tension hoops around tank
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(2392, -468, 236, 7);
    ctx.fillRect(2392, -424, 236, 7);
    ctx.fillRect(2392, -378, 236, 7);
    // Conical pitched roof cap (lineless triangle fill!)
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(2380, -496);
    ctx.lineTo(2510, -562);
    ctx.lineTo(2640, -496);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(2435, -496);
    ctx.lineTo(2510, -562);
    ctx.lineTo(2575, -496);
    ctx.closePath();
    ctx.fill();

    // Multi-tier scaffold platforms aligned 1:1 with colliders
    drawRooftopCatwalk(ctx, 2340, -168, 280, 16, '#F59E0B');
    drawRooftopCatwalk(ctx, 2420, -248, 220, 16, '#F59E0B');
    drawRooftopCatwalk(ctx, 2350, -332, 320, 18, '#FACC15');

    // Skyline Lookout plaque (`rooftops_skyline_lookout`: x = 2510, anchorY = -332)
    if (state.nearbyInteractableId === 'rooftops_skyline_lookout') {
      drawLinelessHighlightGlow(ctx, frameCount, 2454, -412, 112, 80);
    }
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(2506, -372, 8, 40);
    fillRoundedRect(ctx, 2466, -390, 88, 22, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SKYLINE DECK', 2510, -379);
  }

  // 6. Interactive Express Crane Boom & Catwalk (`roof_crane_catwalk`: x = 2740..3160, y = -236)
  if (viewRight > 2700 && viewLeft < 3220) {
    const craneRt = state.setPieces.find((sp) => sp.id === 'rooftops_crane_relay');
    const craneActive = craneRt?.relayStatus === 'active';
    // Yellow crane mast behind deck
    ctx.fillStyle = '#D97706';
    ctx.fillRect(2934, -390, 22, 378);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2940, -390, 8, 378);

    // Crane swivel cap atop the yellow mast
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 2922, -404, 46, 16, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2928, -400, 34, 5);

    if (craneActive) {
      // Swung cleanly into place bridging Water Tower -> Billboard Catwalk
      drawRooftopCatwalk(ctx, 2740, -236, 420, 16, '#38BDF8');
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(2748, -220, 404, 5);
    }
  }

  // 7. East Penthouse Ledge, Colourworks Rooftop Billboard & East Chiller
  if (viewRight > 2990 && viewLeft < 3850) {
    drawRooftopHvacBox(ctx, 3020, -140, 220, -64);

    // Towering Colourworks Rooftop Billboard behind `roof_billboard_gantry` (x = 3240..3560, y = -228)
    ctx.fillStyle = '#334155';
    ctx.fillRect(3272, -372, 14, 308);
    ctx.fillRect(3514, -372, 14, 308);

    if (state.nearbyInteractableId === 'rooftops_billboard_sign') {
      drawLinelessHighlightGlow(ctx, frameCount, 3236, -390, 328, 164);
    }
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 3244, -382, 312, 146, 10);
    ctx.fillStyle = '#FAF6EC';
    fillRoundedRect(ctx, 3254, -372, 292, 126, 6);
    // Bold COLOURS multi-stripe colour bar
    const bandColors = ['#16A34A', '#2563EB', '#EA580C', '#DC2626', '#FACC15'];
    for (let bi = 0; bi < bandColors.length; bi += 1) {
      ctx.fillStyle = bandColors[bi];
      ctx.fillRect(3254 + bi * 58.4, -372, 58.6, 26);
    }
    ctx.fillStyle = '#14151C';
    ctx.font = '900 22px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOWNTOWN', 3400, -314);
    ctx.fillStyle = '#2563EB';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.fillText('MARKET LANE • SHOPPING CTR', 3400, -280);

    drawRooftopCatwalk(ctx, 3240, -228, 320, 16, '#F43F5E');
    drawRooftopHvacBox(ctx, 3630, -148, 180, -64);
  }

  // 8. East Market Lane Fire Escape Descent Hatch (`rooftops_to_market_ladder`: x = 3960, anchorY = -12)
  if (viewRight > 3820) {
    if (state.nearbyInteractableId === 'rooftops_to_market_ladder') {
      drawLinelessHighlightGlow(ctx, frameCount, 3892, -168, 136, 156);
    }
    // Iron safety rail cage at roof edge
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(3916, -124, 8, 112);
    ctx.fillRect(3996, -124, 8, 112);
    ctx.fillRect(3916, -124, 88, 7);
    ctx.fillStyle = '#94A3B8';
    for (let ry = -28; ry >= -106; ry -= 18) {
      ctx.fillRect(3934, ry, 52, 5);
    }
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 3890, -158, 140, 26, 6);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↓ MARKET LANE', 3960, -145);
  }

  // 9. Contiguous Pitched Rooftop Concrete & Gravel Deck (exact match to groundProfile!)
  const deckStart = Math.max(-60, Math.floor((viewLeft - 60) / 20) * 20);
  const deckEnd = Math.min(worldW + 60, Math.ceil((viewRight + 60) / 20) * 20);

  // Upper facade stories below the roof cornice
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(deckStart, getFloorYAt(area, deckStart) + 28);
  for (let x = deckStart; x <= deckEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 28);
  }
  ctx.lineTo(deckEnd, 260);
  ctx.lineTo(deckStart, 260);
  ctx.closePath();
  ctx.fill();

  // Concrete roof parapet band
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(deckStart, getFloorYAt(area, deckStart));
  for (let x = deckStart; x <= deckEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = deckEnd; x >= deckStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 30);
  }
  ctx.closePath();
  ctx.fill();

  // Sunlit top roof gravel / skylight trim lip
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(deckStart, getFloorYAt(area, deckStart));
  for (let x = deckStart; x <= deckEnd; x += 20) {
    ctx.lineTo(x, getFloorYAt(area, x));
  }
  for (let x = deckEnd; x >= deckStart; x -= 20) {
    ctx.lineTo(x, getFloorYAt(area, x) + 7);
  }
  ctx.closePath();
  ctx.fill();

  // Parapet edge posts
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, -180, 48, 240);
  ctx.fillRect(worldW - 48, -180, 48, 240);

  ctx.restore();
}

// ============================================================================
// 5. POLICE STATION INTERIOR (`downtown_police_station`, 1680 x 680)
// Single-floor civic precinct packed with Episode 6 ("Green Gets a Job")
// Easter eggs: Green's archived desk tray & framed licence, interactive
// Episode 6 Case & Notice Board, Doughnut Break Table, and Holding Cell.
// Strictly 100% lineless (zero strokes).
// ============================================================================

export function drawDowntownPoliceStationEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Interior Precinct Walls & Acoustic Ceiling
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-140, -560, worldW + 280, 120);
  // Warm slate-cream upper wall (strong contrast for ALL 6 avatars including White & Black)
  ctx.fillStyle = '#D5DCE6';
  ctx.fillRect(-140, -440, worldW + 280, 312);
  // Civic navy wainscot lower wall
  ctx.fillStyle = '#334155';
  ctx.fillRect(-140, -128, worldW + 280, 128);
  // Brass/gold precinct chair-rail strip
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-140, -132, worldW + 280, 6);

  // Recessed ceiling light panels
  for (let lx = 220; lx < worldW - 140; lx += 340) {
    if (lx + 160 < viewLeft || lx - 20 > viewRight) continue;
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, lx, -450, 150, 14, 4);
    ctx.fillStyle = '#FEF9C3';
    fillRoundedRect(ctx, lx + 8, -446, 134, 8, 3);
    // Soft downward daylight cone
    ctx.fillStyle = 'rgba(254, 249, 195, 0.10)';
    ctx.beginPath();
    ctx.moveTo(lx + 10, -438);
    ctx.lineTo(lx + 140, -438);
    ctx.lineTo(lx + 195, 0);
    ctx.lineTo(lx - 45, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Tall precinct windows along the upper wall (live time-of-day & outdoor weather sky)
  const policeWeather = getExplorationOutdoorWeather(state);
  const policeLight = getWindowLightingSpec(state.worldMinutes, policeWeather);
  for (const wx of [340, 660, 1080]) {
    if (wx + 120 < viewLeft || wx - 20 > viewRight) continue;
    ctx.fillStyle = '#475569';
    fillRoundedRect(ctx, wx - 6, -380, 112, 124, 6);
    ctx.fillStyle = policeLight.skyTop;
    ctx.fillRect(wx, -374, 100, 56);
    ctx.fillStyle = policeLight.skyBottom;
    ctx.fillRect(wx, -318, 100, 56);
    if (policeLight.starAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(policeLight.starAlpha * 0.88).toFixed(3)})`;
      fillCircle(ctx, wx + 22, -354, 1.6);
      fillCircle(ctx, wx + 76, -342, 1.9);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(wx + 6, -368, 32, 100);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(wx + 48, -374, 5, 112);
    ctx.fillRect(wx, -320, 100, 5);
  }

  // 2. West Exit Doors back to Civic Boulevard (`police_return_civic`: x = 185)
  if (viewLeft < 340) {
    if (state.nearbyInteractableId === 'police_return_civic') {
      drawLinelessHighlightGlow(ctx, frameCount, 108, -236, 154, 236);
    }
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 116, -228, 138, 228, 8);
    for (const dx of [126, 190]) {
      ctx.fillStyle = policeLight.skyTop;
      ctx.fillRect(dx, -214, 54, 106);
      ctx.fillStyle = policeLight.skyBottom;
      ctx.fillRect(dx, -108, 54, 108);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(dx + 6, -206, 20, 108);
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(172, -118, 6, 24);
    ctx.fillRect(192, -118, 6, 24);
    // Header plaque
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 110, -262, 150, 26, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← CIVIC BOULEVARD', 185, -249);
  }

  // 3. Front Reception Desk & Officer Green's Archived Uniform/Licence (`police_front_desk_licence`: x = 510)
  if (viewRight > 340 && viewLeft < 680) {
    if (state.nearbyInteractableId === 'police_front_desk_licence') {
      drawLinelessHighlightGlow(ctx, frameCount, 382, -196, 256, 196);
    }
    // Framed Police Licence + Civic Crest mounted on wall behind desk
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 434, -228, 152, 92, 8);
    ctx.fillStyle = '#FAF6EC';
    fillRoundedRect(ctx, 444, -218, 132, 72, 5);
    // Tiny green ID badge portrait & licence lines
    ctx.fillStyle = '#22C55E';
    fillRoundedRect(ctx, 454, -206, 30, 34, 4);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(492, -204, 72, 8);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(492, -190, 62, 5);
    ctx.fillRect(492, -180, 54, 5);
    ctx.fillStyle = '#DC2626';
    fillRoundedRect(ctx, 492, -168, 66, 14, 3);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 7.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESIGNED', 525, -161);

    // Reception desk cabinet (`police_desk_counter`: x = 390..630, y = -76)
    ctx.fillStyle = '#1E293B';
    fillRoundedRect(ctx, 394, -64, 232, 64, 5);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(408, -54, 204, 44);
    // Gold precinct star badge on front panel
    ctx.fillStyle = '#FACC15';
    fillCircle(ctx, 510, -32, 14);
    ctx.fillStyle = '#1E3A8A';
    fillCircle(ctx, 510, -32, 7);
    // Walkable counter slab aligned to y = -76
    ctx.fillStyle = '#94A3B8';
    fillRoundedRect(ctx, 390, -76, 240, 14, 4);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(396, -76, 228, 4);

    // Folded blue police uniform & online acceptance printout on counter
    ctx.fillStyle = '#1D4ED8';
    fillRoundedRect(ctx, 418, -94, 52, 18, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(454, -90, 10, 8);
    ctx.fillStyle = '#FAF6EC';
    fillRoundedRect(ctx, 544, -84, 44, 8, 2);
  }

  // 4. Waiting Bench (`police_lobby_bench`: x = 700..848, y = -46) & Interactive Episode 6 Case Board (`x = 860`)
  if (viewRight > 670 && viewLeft < 1030) {
    // Interactive Cork Case & Notice Board (`police_case_board`: x = 860)
    if (state.nearbyInteractableId === 'police_case_board') {
      drawLinelessHighlightGlow(ctx, frameCount, 744, -278, 232, 152);
    }
    // Dark timber board frame
    ctx.fillStyle = '#5D3A22';
    fillRoundedRect(ctx, 750, -272, 220, 140, 8);
    // Warm cork backing
    ctx.fillStyle = '#C89B63';
    fillRoundedRect(ctx, 760, -262, 200, 120, 4);
    // Board header banner
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 774, -256, 172, 22, 4);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRECINCT CASE BOARD', 860, -245);

    // Pinned Episode 6 index cards (Wotsits fine, Olo arrest, Silver duty card, Joker glasses note)
    const cards: Array<{ x: number; y: number; w: number; h: number; bg: string; pin: string }> = [
      { x: 770, y: -226, w: 50, h: 36, bg: '#FAF6EC', pin: '#16A34A' },
      { x: 830, y: -226, w: 56, h: 36, bg: '#FEE2E2', pin: '#DC2626' },
      { x: 896, y: -226, w: 54, h: 36, bg: '#DBEAFE', pin: '#2563EB' },
      { x: 778, y: -182, w: 58, h: 32, bg: '#FEF3C7', pin: '#D97706' },
      { x: 848, y: -182, w: 48, h: 32, bg: '#F1F5F9', pin: '#64748B' },
      { x: 906, y: -180, w: 40, h: 30, bg: '#EDE9FE', pin: '#7C3AED' },
    ];
    for (const c of cards) {
      ctx.fillStyle = c.bg;
      fillRoundedRect(ctx, c.x, c.y, c.w, c.h, 3);
      ctx.fillStyle = c.pin;
      fillCircle(ctx, c.x + c.w * 0.5, c.y + 5, 3.5);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
      ctx.fillRect(c.x + 6, c.y + 13, c.w - 12, 4);
      ctx.fillRect(c.x + 6, c.y + 21, c.w - 18, 4);
    }

    // Lobby bench below board (`x = 700..848, y = -46`)
    drawLinelessBench(ctx, 700, 148, -46, 0, '#92400E', '#78350F', '#1E293B');
  }

  // 5. Doughnut Break Table (`police_doughnut_table_top`: x = 1080..1280, y = -66)
  if (viewRight > 1030 && viewLeft < 1330) {
    if (state.nearbyInteractableId === 'police_doughnut_table') {
      drawLinelessHighlightGlow(ctx, frameCount, 1072, -124, 216, 124);
    }
    // Table legs & apron
    ctx.fillStyle = '#475569';
    ctx.fillRect(1096, -54, 12, 54);
    ctx.fillRect(1252, -54, 12, 54);
    // Walkable tabletop aligned to y = -66
    ctx.fillStyle = '#92400E';
    fillRoundedRect(ctx, 1080, -66, 200, 14, 4);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(1086, -66, 188, 5);

    // Open Pink Doughnut Box & Glazed Doughnuts!
    ctx.fillStyle = '#F472B6';
    fillRoundedRect(ctx, 1134, -84, 78, 18, 3);
    // Tilted open lid
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.moveTo(1134, -84);
    ctx.lineTo(1124, -108);
    ctx.lineTo(1196, -108);
    ctx.lineTo(1212, -84);
    ctx.closePath();
    ctx.fill();
    // Three iced rings peeking out of the box
    const ringColors = ['#EC4899', '#F59E0B', '#78350F'];
    for (let i = 0; i < 3; i += 1) {
      const rx = 1148 + i * 24;
      ctx.fillStyle = '#D97706';
      fillCircle(ctx, rx, -84, 9);
      ctx.fillStyle = ringColors[i];
      fillCircle(ctx, rx, -86, 7);
      ctx.fillStyle = '#F9A8D4';
      fillCircle(ctx, rx, -86, 2.5);
    }
    // Officer mug beside box
    ctx.fillStyle = '#1E3A8A';
    fillRoundedRect(ctx, 1230, -86, 18, 20, 3);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1234, -80, 10, 6);
  }

  // 6. Holding Cell Backdrop (`police_holding_cell`: x = 1475)
  if (viewRight > 1300) {
    if (state.nearbyInteractableId === 'police_holding_cell') {
      drawLinelessHighlightGlow(ctx, frameCount, 1344, -246, 262, 246);
    }
    // Recessed concrete cell interior
    ctx.fillStyle = '#64748B';
    fillRoundedRect(ctx, 1352, -238, 246, 238, 6);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(1364, -226, 222, 226);
    // Small barred high cell window
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(1490, -206, 68, 36);
    ctx.fillStyle = '#334155';
    ctx.fillRect(1510, -206, 5, 36);
    ctx.fillRect(1534, -206, 5, 36);
    // Simple bunk bench inside cell (currently empty)
    ctx.fillStyle = '#475569';
    ctx.fillRect(1450, -56, 122, 12);
    ctx.fillRect(1462, -44, 10, 44);
    ctx.fillRect(1550, -44, 10, 44);
    // Vertical steel cell bars (strictly fillRect — zero strokes)
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(1358, -230, 234, 12);
    ctx.fillRect(1358, -118, 234, 8);
    for (let bx = 1370; bx <= 1576; bx += 22) {
      ctx.fillRect(bx, -230, 7, 230);
    }
    // Laminated bail receipt plaque mounted outside cell frame
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 1418, -264, 114, 22, 5);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOLDING CELL', 1475, -253);
  }

  // 7. Polished Precinct Tile Floor (`y = 0..200`)
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-100, 0, worldW + 200, 200);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-100, 0, worldW + 200, 6);
  const tileStart = Math.max(0, Math.floor(viewLeft / 96) * 96);
  const tileEnd = Math.min(worldW, Math.ceil(viewRight / 96) * 96);
  for (let tx = tileStart; tx < tileEnd; tx += 96) {
    ctx.fillStyle = Math.floor(tx / 96) % 2 === 0 ? '#DCE3EC' : '#CBD5E1';
    ctx.fillRect(tx, 6, 94, 42);
    ctx.fillStyle = '#B8C4D4';
    ctx.fillRect(tx, 50, 94, 150);
  }

  // Interior boundary piers
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, -540, 48, 580);
  ctx.fillRect(worldW - 48, -540, 48, 580);

  ctx.restore();
}

// ============================================================================
// 6. HOSPITAL GROUNDS (`downtown_hospital_grounds`, 2600 x 780)
// Bright landscaped civic courtyard with manicured trees, stone planters,
// ambulance bay canopy, and main medical portico. 100% lineless.
// ============================================================================

export function drawDowntownHospitalGroundsEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const hospGroundsWeather = getExplorationOutdoorWeather(state);
  const light = getWindowLightingSpec(state.worldMinutes, hospGroundsWeather);

  ctx.save();

  // 1. Time-of-Day & Weather Hospital Courtyard Sky Bands
  drawDowntownTimeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -700,
    -480,
    -260,
    300,
    state.worldMinutes,
    worldW * 0.78,
    -515,
    hospGroundsWeather,
    state
  );

  // Soft clouds
  const drift = (frameCount * 0.14) % (worldW + 480);
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha;
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 520 + drift) % (worldW + 480)) - 240;
    const cy = -410 - (i % 3) * 44;
    if (cx + 100 < viewLeft || cx - 100 > viewRight) continue;
    fillCircle(ctx, cx - 28, cy + 6, 22);
    fillCircle(ctx, cx, cy - 5, 28);
    fillCircle(ctx, cx + 30, cy + 6, 22);
    fillRoundedRect(ctx, cx - 38, cy + 8, 78, 18, 9);
  }
  ctx.restore();

  // Distant soft foliage & low hospital wing skyline
  ctx.fillStyle = light.period === 'night' ? '#334155' : '#9FBCD6';
  ctx.fillRect(140, -290, 340, 290);
  ctx.fillRect(1020, -340, 420, 340);
  ctx.fillStyle = light.period === 'night' ? '#475569' : '#B8D0E4';
  ctx.fillRect(580, -240, 380, 240);

  // Landscaped courtyard hedges along back fence
  ctx.fillStyle = '#86EFAC';
  ctx.fillRect(48, -68, worldW - 96, 68);
  ctx.fillStyle = '#4ADE80';
  for (let hx = 100; hx < worldW - 100; hx += 120) {
    if (hx + 80 < viewLeft || hx - 80 > viewRight) continue;
    fillCircle(ctx, hx, -68, 32);
  }

  // Ornamental courtyard trees & civic lamps
  for (const tx of [380, 1080, 1690]) {
    if (tx + 90 < viewLeft || tx - 90 > viewRight) continue;
    drawLinelessUrbanTree(ctx, tx, 0, 1.0);
  }
  for (const lx of [690, 1220, 1930]) {
    if (lx + 110 < viewLeft || lx - 110 > viewRight) continue;
    drawLinelessStreetLamp(ctx, lx, 0, state.worldMinutes, hospGroundsWeather);
  }

  // 2. West Return Gate to Civic Boulevard (`hospital_grounds_to_civic`: x = 190)
  if (viewLeft < 340) {
    if (state.nearbyInteractableId === 'hospital_grounds_to_civic') {
      drawLinelessHighlightGlow(ctx, frameCount, 102, -234, 176, 234);
    }
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 108, -226, 34, 226, 5);
    fillRoundedRect(ctx, 238, -226, 34, 226, 5);
    ctx.fillStyle = '#E2E8F0';
    fillRoundedRect(ctx, 102, -228, 176, 26, 6);
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 120, -224, 140, 18, 5);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← CIVIC BOULEVARD', 190, -215);
  }

  // 3. West Garden Bench (`hospital_garden_bench_west`: x = 520..672, y = -48) & Courtyard Planter (`780..990, y = -84`)
  if (viewRight > 490 && viewLeft < 1040) {
    drawLinelessBench(ctx, 520, 152, -48, 0, '#B47B46', '#92400E', '#0F766E');

    if (state.nearbyInteractableId === 'hospital_courtyard_plaque') {
      drawLinelessHighlightGlow(ctx, frameCount, 774, -172, 222, 172);
    }
    // Raised pale-stone planter terrace (`y = -84`)
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 784, -74, 202, 74, 6);
    ctx.fillStyle = '#E2E8F0';
    fillRoundedRect(ctx, 780, -84, 210, 14, 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(786, -84, 198, 4);
    // Trimmed ornamental boxwoods & teal directory plaque
    ctx.fillStyle = '#15803D';
    fillCircle(ctx, 822, -98, 18);
    fillCircle(ctx, 948, -98, 18);
    ctx.fillStyle = '#4ADE80';
    fillCircle(ctx, 822, -104, 10);
    fillCircle(ctx, 948, -104, 10);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(881, -138, 8, 54);
    fillRoundedRect(ctx, 842, -166, 86, 36, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSPITAL', 885, -152);
    ctx.fillStyle = '#99F6E4';
    ctx.fillText('GROUNDS', 885, -140);
  }

  // 4. Ambulance Bay Canopy (`hospital_ambulance_canopy`: x = 1290..1630, y = -148) & Parked Ambulance
  if (viewRight > 1240 && viewLeft < 1680) {
    if (state.nearbyInteractableId === 'hospital_ambulance_bay') {
      drawLinelessHighlightGlow(ctx, frameCount, 1284, -154, 352, 154);
    }
    // Steel canopy pillars
    ctx.fillStyle = '#475569';
    ctx.fillRect(1306, -138, 14, 138);
    ctx.fillRect(1600, -138, 14, 138);
    // Walkable steel canopy deck aligned to y = -148
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 1290, -148, 340, 16, 4);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(1296, -148, 328, 6);

    // Municipal Ambulance parked neatly beneath canopy
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    fillRoundedRect(ctx, 1344, -6, 234, 10, 5);
    ctx.fillStyle = '#F8FAFC';
    fillRoundedRect(ctx, 1348, -96, 224, 82, 12);
    // Teal & red emergency stripe
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(1348, -46, 224, 16);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(1348, -30, 224, 6);
    // Crisp red cross on ambulance side
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(1426, -84, 10, 30);
    ctx.fillRect(1416, -74, 30, 10);
    // Cab window & roof beacon
    ctx.fillStyle = '#38BDF8';
    fillRoundedRect(ctx, 1510, -84, 50, 32, 6);
    ctx.fillStyle = '#3B82F6';
    fillRoundedRect(ctx, 1502, -104, 24, 9, 4);
    // Wheels
    ctx.fillStyle = '#1E293B';
    fillCircle(ctx, 1392, -14, 16);
    fillCircle(ctx, 1526, -14, 16);
    ctx.fillStyle = '#CBD5E1';
    fillCircle(ctx, 1392, -14, 7);
    fillCircle(ctx, 1526, -14, 7);
  }

  // East seating bench (`hospital_east_bench`: x = 1750..1902, y = -48)
  if (viewRight > 1720 && viewLeft < 1940) {
    drawLinelessBench(ctx, 1750, 152, -48, 0, '#B47B46', '#92400E', '#0F766E');
  }

  // 5. Main Hospital Building Facade & Reception Portico (`hospital_main_entrance`: x = 2220)
  if (viewRight > 1960) {
    // Clean pale-limestone hospital wing facade
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(2010, -470, 500, 470);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(2000, -486, 520, 20);
    // Upper hospital ward windows
    for (let row = 0; row < 2; row += 1) {
      for (const wx of [2050, 2145, 2285, 2380]) {
        const wy = -438 + row * 70;
        ctx.fillStyle = '#64748B';
        fillRoundedRect(ctx, wx - 3, wy - 3, 56, 48, 4);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(wx, wy, 50, 42);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(wx, wy, 18, 42);
      }
    }
    // Red Medical Cross & "HOSPITAL" lintel plaque
    ctx.fillStyle = '#FAF6EC';
    fillRoundedRect(ctx, 2112, -290, 216, 46, 8);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(2132, -280, 9, 26);
    ctx.fillRect(2124, -271, 25, 9);
    ctx.fillStyle = '#0F766E';
    ctx.font = '900 20px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOSPITAL', 2242, -267);

    // Walkable Portico Canopy (`hospital_portico_ledge`: x = 2040..2400, y = -214)
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 2040, -214, 360, 16, 4);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(2046, -214, 348, 6);

    // Portico pillars & sliding glass reception entrance (`x = 2220`)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(2062, -198, 22, 198);
    ctx.fillRect(2356, -198, 22, 198);
    if (state.nearbyInteractableId === 'hospital_main_entrance') {
      drawLinelessHighlightGlow(ctx, frameCount, 2142, -198, 156, 198);
    }
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 2148, -192, 144, 192, 6);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(2158, -182, 58, 182);
    ctx.fillRect(2224, -182, 58, 182);
    ctx.fillStyle = '#99F6E4';
    ctx.fillRect(2158, -98, 58, 10);
    ctx.fillRect(2224, -98, 58, 10);
  }

  // 6. Pale Stone Courtyard Paving (`y = 0..220`)
  ctx.fillStyle = '#D6DCE5';
  ctx.fillRect(-100, 0, worldW + 200, 220);
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(-100, 0, worldW + 200, 8);
  const stoneStart = Math.max(0, Math.floor(viewLeft / 100) * 100);
  const stoneEnd = Math.min(worldW, Math.ceil(viewRight / 100) * 100);
  for (let sx = stoneStart; sx < stoneEnd; sx += 100) {
    ctx.fillStyle = Math.floor(sx / 100) % 2 === 0 ? '#E2E8F0' : '#D5DDE7';
    ctx.fillRect(sx, 8, 98, 42);
    ctx.fillStyle = '#B8C4D4';
    ctx.fillRect(sx, 52, 98, 168);
  }

  // Side boundary walls
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -180, 48, 220);
  ctx.fillRect(worldW - 48, -180, 48, 220);

  ctx.restore();
}

// ============================================================================
// 7. HOSPITAL RECEPTION INTERIOR (`downtown_hospital_reception`, 1600 x 680)
// Bright, serene check-in lobby with pale-teal trim, indoor greenery,
// reception counter, waiting lounge seating, and inpatient ward doors.
// Strictly 100% lineless (zero strokes).
// ============================================================================

export function drawDowntownHospitalReceptionEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Bright Calm Interior Wall & Teal Wainscot
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-140, -560, worldW + 280, 120);
  // Soft warm mist wall (maintains strong readability for White & Black avatars)
  ctx.fillStyle = '#DCE4EC';
  ctx.fillRect(-140, -440, worldW + 280, 326);
  ctx.fillStyle = '#99D5CE';
  ctx.fillRect(-140, -114, worldW + 280, 114);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(-140, -120, worldW + 280, 6);

  // Soft skylight strip lights
  for (let lx = 210; lx < worldW - 140; lx += 340) {
    if (lx + 160 < viewLeft || lx - 20 > viewRight) continue;
    ctx.fillStyle = '#64748B';
    fillRoundedRect(ctx, lx, -450, 152, 12, 4);
    ctx.fillStyle = '#F0FDF4';
    fillRoundedRect(ctx, lx + 8, -446, 136, 7, 3);
  }

  // Tall lobby windows overlooking the Hospital Grounds (live time+weather sky & foliage)
  const hospWeather = getExplorationOutdoorWeather(state);
  const hospLight = getWindowLightingSpec(state.worldMinutes, hospWeather);
  for (const wx of [340, 880]) {
    if (wx + 140 < viewLeft || wx - 20 > viewRight) continue;
    ctx.fillStyle = '#64748B';
    fillRoundedRect(ctx, wx - 6, -384, 132, 140, 6);
    ctx.fillStyle = hospLight.skyTop;
    ctx.fillRect(wx, -378, 120, 50);
    ctx.fillStyle = hospLight.skyBottom;
    ctx.fillRect(wx, -328, 120, 44);
    if (hospLight.starAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(hospLight.starAlpha * 0.86).toFixed(3)})`;
      fillCircle(ctx, wx + 26, -358, 1.7);
      fillCircle(ctx, wx + 88, -346, 2.0);
    }
    ctx.fillStyle = hospLight.hillColor;
    ctx.fillRect(wx, -284, 120, 34);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(wx + 8, -370, 36, 86);
  }

  // Indoor planters
  for (const px of [335, 920, 1270]) {
    if (px + 60 < viewLeft || px - 60 > viewRight) continue;
    drawIndoorPlanter(ctx, px, 0, 0.92);
  }

  // 2. West Exit Sliding Doors back to Hospital Grounds (`hospital_reception_to_grounds`: x = 185)
  if (viewLeft < 340) {
    if (state.nearbyInteractableId === 'hospital_reception_to_grounds') {
      drawLinelessHighlightGlow(ctx, frameCount, 108, -236, 154, 236);
    }
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 116, -228, 138, 228, 8);
    for (const dx of [126, 190]) {
      ctx.fillStyle = hospLight.skyTop;
      ctx.fillRect(dx, -214, 54, 68);
      ctx.fillStyle = hospLight.skyBottom;
      ctx.fillRect(dx, -146, 54, 68);
      ctx.fillStyle = hospLight.hillColor;
      ctx.fillRect(dx, -78, 54, 78);
    }
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 108, -262, 154, 26, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← HOSPITAL GROUNDS', 185, -249);
  }

  // 3. Reception Check-In Desk (`hospital_reception_counter`: x = 540..800, y = -74)
  if (viewRight > 500 && viewLeft < 860) {
    if (state.nearbyInteractableId === 'hospital_reception_desk') {
      drawLinelessHighlightGlow(ctx, frameCount, 532, -186, 276, 186);
    }
    // Wall header emblem behind counter
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 582, -232, 176, 40, 7);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(602, -223, 7, 22);
    ctx.fillRect(595, -215, 21, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RECEPTION', 686, -212);

    // Desk front body
    ctx.fillStyle = '#F8FAFC';
    fillRoundedRect(ctx, 544, -62, 252, 62, 6);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(558, -50, 224, 38);
    // Walkable counter slab aligned to y = -74
    ctx.fillStyle = '#CBD5E1';
    fillRoundedRect(ctx, 540, -74, 260, 14, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(546, -74, 248, 4);
    // Monitor & visitor clipboard on counter
    ctx.fillStyle = '#334155';
    fillRoundedRect(ctx, 582, -112, 48, 32, 4);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(587, -107, 38, 22);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(602, -80, 8, 6);
    ctx.fillStyle = '#B45309';
    fillRoundedRect(ctx, 712, -82, 34, 8, 2);
  }

  // 4. Waiting Lounge Seating (`hospital_waiting_seats`: x = 980..1200, y = -46) & Clinic Board (`x = 1090`)
  if (viewRight > 940 && viewLeft < 1260) {
    if (state.nearbyInteractableId === 'hospital_visitor_board') {
      drawLinelessHighlightGlow(ctx, frameCount, 1006, -256, 168, 122);
    }
    // Clinic Noticeboard mounted above seats
    ctx.fillStyle = '#0F766E';
    fillRoundedRect(ctx, 1012, -250, 156, 110, 7);
    ctx.fillStyle = '#FAF6EC';
    fillRoundedRect(ctx, 1020, -242, 140, 94, 4);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(1030, -234, 120, 16);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VISITOR INFO', 1090, -226);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(1030, -210, 56, 52);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(1094, -210, 56, 52);

    // Waiting seats aligned to y = -46
    drawLinelessBench(ctx, 980, 220, -46, 0, '#0D9488', '#0F766E', '#475569');
  }

  // 5. Inpatient Ward Double Doors (`hospital_ward_doors`: x = 1410)
  if (viewRight > 1280) {
    if (state.nearbyInteractableId === 'hospital_ward_doors') {
      drawLinelessHighlightGlow(ctx, frameCount, 1332, -232, 156, 232);
    }
    ctx.fillStyle = '#64748B';
    fillRoundedRect(ctx, 1340, -224, 140, 224, 6);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1348, -214, 58, 214);
    ctx.fillRect(1414, -214, 58, 214);
    // Frosted upper porthole panes
    ctx.fillStyle = '#BAE6FD';
    fillRoundedRect(ctx, 1362, -186, 30, 56, 6);
    fillRoundedRect(ctx, 1428, -186, 30, 56, 6);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(1348, -96, 58, 10);
    ctx.fillRect(1414, -96, 58, 10);
    ctx.fillStyle = '#14151C';
    fillRoundedRect(ctx, 1346, -254, 128, 22, 5);
    ctx.fillStyle = '#99F6E4';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WARD CORRIDOR', 1410, -243);
  }

  // 6. Clean Clinical Terrazzo Floor (`y = 0..200`)
  ctx.fillStyle = '#D5DEE6';
  ctx.fillRect(-100, 0, worldW + 200, 200);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-100, 0, worldW + 200, 6);
  const tStart = Math.max(0, Math.floor(viewLeft / 96) * 96);
  const tEnd = Math.min(worldW, Math.ceil(viewRight / 96) * 96);
  for (let tx = tStart; tx < tEnd; tx += 96) {
    ctx.fillStyle = Math.floor(tx / 96) % 2 === 0 ? '#E5ECF2' : '#D5DEE6';
    ctx.fillRect(tx, 6, 94, 42);
    ctx.fillStyle = '#C2CEDB';
    ctx.fillRect(tx, 50, 94, 150);
  }

  // Side interior boundary piers
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -540, 48, 580);
  ctx.fillRect(worldW - 48, -540, 48, 580);

  ctx.restore();
}
