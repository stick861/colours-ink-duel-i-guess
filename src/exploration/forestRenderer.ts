import type { ArenaWeather } from '../engine/types';
import { getFloorYAt, getSetPieceRuntime } from './engine';
import {
  drawExplorationSkyWeatherClouds,
  getExplorationOutdoorWeather,
} from './explorationWeatherRenderer';
import { DEFAULT_WORLD_MINUTES, getWindowLightingSpec } from './worldTime';
import { AreaDefinition, ExplorationState, SolidCollider } from './types';

// ============================================================================
// COLOURS: INK DUEL — FOREST DISTRICT RENDERER (UPDATES 1B, 1B.1, 1C & 1D)
// Strictly lineless flat-color & tonal-shaded woodland art matching COLOURS
// cartoon style. ZERO ctx.stroke(), ZERO setLineDash(), ZERO per-frame
// gradient allocations, full horizontal frustum culling for locked 60fps.
// ============================================================================

interface WoodlandTreeSpec {
  x: number;
  scale: number;
  kind: 'pine' | 'oak';
  layer: 'far' | 'mid';
  tint: number;
}

interface FernSpec {
  x: number;
  scale: number;
  tint: string;
  shade: string;
}

interface WildflowerSpec {
  x: number;
  color: string;
  height: number;
}

interface CreekPebbleSpec {
  x: number;
  yOffset: number;
  rx: number;
  ry: number;
  color: string;
}

// Precomputed deterministic scenery arrays (zero runtime allocations)
const EDGE_TRAIL_TREES: readonly WoodlandTreeSpec[] = [
  { x: 110, scale: 1.05, kind: 'oak', layer: 'far', tint: 0 },
  { x: 350, scale: 1.18, kind: 'pine', layer: 'far', tint: 1 },
  { x: 540, scale: 1.12, kind: 'oak', layer: 'mid', tint: 0 },
  { x: 790, scale: 1.32, kind: 'pine', layer: 'far', tint: 2 },
  { x: 960, scale: 1.24, kind: 'oak', layer: 'mid', tint: 1 },
  { x: 1210, scale: 1.26, kind: 'oak', layer: 'mid', tint: 0 },
  { x: 1370, scale: 1.16, kind: 'pine', layer: 'far', tint: 1 },
  { x: 1620, scale: 1.28, kind: 'pine', layer: 'far', tint: 0 },
  { x: 1790, scale: 1.22, kind: 'oak', layer: 'mid', tint: 2 },
  { x: 2010, scale: 1.42, kind: 'pine', layer: 'mid', tint: 1 },
  { x: 2210, scale: 1.36, kind: 'pine', layer: 'far', tint: 0 },
  { x: 2430, scale: 1.48, kind: 'pine', layer: 'mid', tint: 2 },
  { x: 2680, scale: 1.34, kind: 'oak', layer: 'far', tint: 1 },
  { x: 2940, scale: 1.44, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 3120, scale: 1.28, kind: 'pine', layer: 'far', tint: 2 },
  { x: 3320, scale: 1.38, kind: 'pine', layer: 'mid', tint: 1 },
];

const EDGE_TRAIL_FERNS: readonly FernSpec[] = [
  { x: 96, scale: 0.9, tint: '#22C55E', shade: '#15803D' },
  { x: 310, scale: 1.05, tint: '#4ADE80', shade: '#16A34A' },
  { x: 590, scale: 1.15, tint: '#22C55E', shade: '#15803D' },
  { x: 870, scale: 0.95, tint: '#4ADE80', shade: '#16A34A' },
  { x: 1120, scale: 1.1, tint: '#22C55E', shade: '#15803D' },
  { x: 1365, scale: 0.95, tint: '#4ADE80', shade: '#16A34A' },
  { x: 1595, scale: 1.05, tint: '#22C55E', shade: '#15803D' },
  { x: 1775, scale: 1.2, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2050, scale: 1.1, tint: '#22C55E', shade: '#15803D' },
  { x: 2310, scale: 1.0, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2565, scale: 1.15, tint: '#22C55E', shade: '#15803D' },
  { x: 2820, scale: 1.0, tint: '#4ADE80', shade: '#16A34A' },
  { x: 3090, scale: 1.12, tint: '#22C55E', shade: '#15803D' },
  { x: 3315, scale: 1.0, tint: '#16A34A', shade: '#14532D' },
];

const EDGE_TRAIL_FLOWERS: readonly WildflowerSpec[] = [
  { x: 270, color: '#FACC15', height: 18 },
  { x: 430, color: '#F472B6', height: 15 },
  { x: 645, color: '#FEF08A', height: 17 },
  { x: 1085, color: '#38BDF8', height: 16 },
  { x: 1390, color: '#FACC15', height: 18 },
  { x: 1715, color: '#F472B6', height: 16 },
  { x: 2150, color: '#FEF08A', height: 15 },
  { x: 2495, color: '#38BDF8', height: 17 },
  { x: 2750, color: '#FACC15', height: 16 },
  { x: 3045, color: '#F472B6', height: 17 },
];

const CREEK_TREES: readonly WoodlandTreeSpec[] = [
  { x: 90, scale: 1.32, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 290, scale: 1.22, kind: 'oak', layer: 'far', tint: 1 },
  { x: 485, scale: 1.56, kind: 'pine', layer: 'mid', tint: 2 },
  { x: 670, scale: 1.62, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 960, scale: 1.72, kind: 'pine', layer: 'far', tint: 1 },
  { x: 1180, scale: 1.54, kind: 'oak', layer: 'far', tint: 0 },
  { x: 1390, scale: 1.82, kind: 'pine', layer: 'far', tint: 2 },
  { x: 1660, scale: 1.64, kind: 'pine', layer: 'far', tint: 1 },
  { x: 1850, scale: 1.84, kind: 'pine', layer: 'far', tint: 0 },
  { x: 2110, scale: 1.68, kind: 'pine', layer: 'far', tint: 2 },
  { x: 2340, scale: 1.52, kind: 'oak', layer: 'far', tint: 1 },
  { x: 2595, scale: 1.66, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 2860, scale: 1.48, kind: 'pine', layer: 'mid', tint: 2 },
  { x: 3060, scale: 1.38, kind: 'oak', layer: 'far', tint: 1 },
  { x: 3290, scale: 1.52, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 3485, scale: 1.64, kind: 'pine', layer: 'mid', tint: 2 },
];

const CREEK_FERNS: readonly FernSpec[] = [
  { x: 95, scale: 1.1, tint: '#22C55E', shade: '#15803D' },
  { x: 340, scale: 1.0, tint: '#4ADE80', shade: '#16A34A' },
  { x: 525, scale: 1.18, tint: '#22C55E', shade: '#15803D' },
  { x: 750, scale: 0.96, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2770, scale: 0.98, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2965, scale: 1.15, tint: '#22C55E', shade: '#15803D' },
  { x: 3175, scale: 1.05, tint: '#4ADE80', shade: '#16A34A' },
  { x: 3395, scale: 1.24, tint: '#16A34A', shade: '#14532D' },
  { x: 3500, scale: 1.12, tint: '#15803D', shade: '#14532D' },
];

const CREEK_PEBBLES: readonly CreekPebbleSpec[] = [
  { x: 910, yOffset: -3, rx: 14, ry: 6, color: '#94A3B8' },
  { x: 1055, yOffset: -2, rx: 11, ry: 5, color: '#64748B' },
  { x: 1295, yOffset: -3, rx: 16, ry: 6, color: '#CBD5E1' },
  { x: 1525, yOffset: -2, rx: 13, ry: 5, color: '#94A3B8' },
  { x: 1640, yOffset: -3, rx: 15, ry: 6, color: '#64748B' },
  { x: 1825, yOffset: -2, rx: 12, ry: 5, color: '#CBD5E1' },
  { x: 2145, yOffset: -3, rx: 15, ry: 6, color: '#94A3B8' },
  { x: 2440, yOffset: -2, rx: 14, ry: 5, color: '#64748B' },
  { x: 2585, yOffset: -3, rx: 11, ry: 5, color: '#CBD5E1' },
];

const BRIDGE_PILING_XS: readonly number[] = [770, 1020, 1270, 1545, 1815, 2080, 2340, 2570];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
    return;
  }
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
}

function drawLinelessHighlightGlow(
  ctx: CanvasRenderingContext2D,
  frameCount: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);
  ctx.save();
  ctx.fillStyle = `rgba(254, 240, 138, ${(0.14 + pulse * 0.12).toFixed(3)})`;
  drawRoundedRect(ctx, x - 8, y - 8, w + 16, h + 12, 16);
  ctx.fill();
  ctx.fillStyle = `rgba(250, 204, 21, ${(0.22 + pulse * 0.14).toFixed(3)})`;
  drawRoundedRect(ctx, x - 2, y - 2, w + 4, 8, 4);
  ctx.fill();
  ctx.restore();
}

function drawWoodlandSky(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number,
  topY: number,
  bottomY: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null,
  stateForWeather?: ExplorationState
): void {
  const x0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const x1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const w = Math.max(0, x1 - x0);
  if (w <= 0) return;

  const light = getWindowLightingSpec(worldMinutes, weather);

  // Strictly lineless 4-band time-of-day & weather woodland sky with seamless high-altitude zenith extension
  const totalH = bottomY - topY;
  const bandH = totalH / 4;
  const zenithTopY = Math.min(topY, -2400);
  ctx.fillStyle = light.skyTop;
  ctx.fillRect(x0, zenithTopY, w, topY + bandH - zenithTopY + 2);
  ctx.fillStyle = light.skyUpperMid;
  ctx.fillRect(x0, topY + bandH, w, bandH + 2);
  ctx.fillStyle = light.skyMid;
  ctx.fillRect(x0, topY + bandH * 2, w, bandH + 2);
  ctx.fillStyle = light.skyBottom;
  ctx.fillRect(x0, topY + bandH * 3, w, bandH + 40);
  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, topY, bottomY);
  }

  // Twinkling lineless stars at dusk/night (including upper zenith for tall viewports & jumps)
  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 48; i += 1) {
      const sx = ((i * 223 + 91) % starSpanX) - 240;
      if (sx < x0 - 12 || sx > x1 + 12) continue;
      const sy =
        i < 34
          ? topY + 45 + ((i * 89) % Math.max(120, Math.round(totalH * 0.45)))
          : topY - 380 + (((i - 34) * 79) % 360);
      const twinkle = 0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.7);
      ctx.fillStyle = i % 5 === 0 ? '#FDE68A' : '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun or lineless Crescent Moon
  const celestialX = worldW * 0.72;
  const celestialY = topY + (light.period === 'evening' ? 210 : 145);
  if (celestialX + 140 > viewLeft && celestialX - 140 < viewRight) {
    if (light.showSun) {
      ctx.fillStyle = light.sunHaloColor;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.sunColor;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.showMoon) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.skyTop;
      ctx.beginPath();
      ctx.arc(celestialX + 13, celestialY - 7, 25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Gently drifting flat clouds (tinted for time of day)
  const drift = (frameCount * 0.06) % (worldW + 640);
  const clouds: readonly [number, number, number][] = [
    [220, topY + 140, 1.0],
    [820, topY + 190, 0.88],
    [1460, topY + 130, 1.18],
    [2140, topY + 178, 0.94],
    [2820, topY + 145, 1.08],
    [3360, topY + 192, 0.86],
  ];
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha;
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + drift) % (worldW + 440)) - 220;
    if (x + 95 * s < viewLeft || x - 95 * s > viewRight) continue;
    ctx.beginPath();
    ctx.ellipse(x, cy, 48 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 28 * s, cy + 6 * s, 28 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 30 * s, cy + 5 * s, 30 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Distant atmospheric woodland ridge (harmonised with time of day)
  ctx.fillStyle = light.period === 'night' ? '#1E3A4C' : light.period === 'evening' ? '#5E7C6B' : '#99D5B6';
  ctx.beginPath();
  ctx.moveTo(x0, 120);
  const hillStep = 360;
  const firstHill = Math.floor(x0 / hillStep) * hillStep;
  for (let hx = firstHill; hx <= x1 + hillStep; hx += hillStep) {
    ctx.quadraticCurveTo(hx + hillStep * 0.5, -210, hx + hillStep, -110);
  }
  ctx.lineTo(x1, 140);
  ctx.lineTo(x0, 140);
  ctx.closePath();
  ctx.fill();

  // Mid-distant evergreen silhouette band (soft woodland depth)
  const firstConifer = Math.floor(x0 / 92) * 92;
  for (let cx = firstConifer; cx <= x1 + 92; cx += 92) {
    const h = 155 + ((Math.abs(cx * 37) % 5) * 26);
    const baseY = 60;
    ctx.fillStyle = cx % 184 === 0 ? '#5FA882' : '#4E9771';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - h);
    ctx.lineTo(cx - 52, baseY - h * 0.34);
    ctx.lineTo(cx + 52, baseY - h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, baseY - h * 0.72);
    ctx.lineTo(cx - 64, baseY);
    ctx.lineTo(cx + 64, baseY);
    ctx.closePath();
    ctx.fill();
  }

  // Soft sunlit dappled rays descending diagonally into the woods
  ctx.save();
  ctx.fillStyle = 'rgba(254, 249, 195, 0.08)';
  const firstRay = Math.floor(x0 / 520) * 520;
  for (let rx = firstRay; rx <= x1 + 520; rx += 520) {
    ctx.beginPath();
    ctx.moveTo(rx + 120, topY);
    ctx.lineTo(rx + 215, topY);
    ctx.lineTo(rx + 60, bottomY);
    ctx.lineTo(rx - 35, bottomY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  tint: number,
  isFar: boolean,
  viewLeft: number,
  viewRight: number
): void {
  const halfSpan = 105 * scale;
  if (x + halfSpan < viewLeft || x - halfSpan > viewRight) return;

  const trunkH = 195 * scale;
  const trunkW = 26 * scale;
  const trunkMain = isFar ? '#6E4B32' : '#7C4A24';
  const trunkShade = isFar ? '#593C27' : '#633A1C';

  // Restrained 2-tone foliage palette (base evergreen + gentle sunlit left tone)
  const palettes: readonly [string, string][] = isFar
    ? [
        ['#2F7E55', '#3B9164'],
        ['#2B734D', '#35865C'],
        ['#34875C', '#419A6C'],
      ]
    : [
        ['#167A3B', '#21994D'],
        ['#156D35', '#1E8A46'],
        ['#1C8242', '#28A356'],
      ];
  const [folMain, folLit] = palettes[tint % palettes.length];

  ctx.save();
  ctx.translate(x, baseY);

  // Clean tapered trunk overlapping well into the lower foliage tier
  ctx.fillStyle = trunkMain;
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.42, -trunkH * 0.92);
  ctx.lineTo(trunkW * 0.42, -trunkH * 0.92);
  ctx.lineTo(trunkW * 0.62, 22);
  ctx.lineTo(-trunkW * 0.62, 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = trunkShade;
  ctx.beginPath();
  ctx.moveTo(1 * scale, -trunkH * 0.92);
  ctx.lineTo(trunkW * 0.42, -trunkH * 0.92);
  ctx.lineTo(trunkW * 0.62, 22);
  ctx.lineTo(2 * scale, 22);
  ctx.closePath();
  ctx.fill();

  // Three clean, softly rounded evergreen tiers with generous vertical overlap (zero gaps)
  const tiers: readonly [number, number, number][] = [
    [-trunkH * 0.44, 84 * scale, 118 * scale],
    [-trunkH * 0.86, 68 * scale, 112 * scale],
    [-trunkH * 1.24, 50 * scale, 96 * scale],
  ];

  const tracePineTier = (ty: number, w: number, h: number): void => {
    const tipY = ty - h;
    ctx.beginPath();
    ctx.moveTo(0, tipY);
    ctx.quadraticCurveTo(w * 0.46, tipY + h * 0.46, w, ty);
    ctx.quadraticCurveTo(0, ty + 15 * scale, -w, ty);
    ctx.quadraticCurveTo(-w * 0.46, tipY + h * 0.46, 0, tipY);
    ctx.closePath();
  };

  for (const [ty, w, h] of tiers) {
    // Cohesive flat evergreen tier silhouette
    tracePineTier(ty, w, h);
    ctx.fillStyle = folMain;
    ctx.fill();

    // Soft sunlit left-side tint clipped cleanly inside the tier silhouette
    ctx.save();
    tracePineTier(ty, w, h);
    ctx.clip();
    ctx.fillStyle = folLit;
    ctx.beginPath();
    ctx.moveTo(0, ty - h - 2 * scale);
    ctx.quadraticCurveTo(-w * 0.08, ty - h * 0.35, -w * 0.14, ty + 18 * scale);
    ctx.lineTo(-w - 6 * scale, ty + 18 * scale);
    ctx.lineTo(-w - 6 * scale, ty - h - 2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function traceOakCrownPath(
  ctx: CanvasRenderingContext2D,
  cy: number,
  scale: number
): void {
  // One unified, smooth, friendly cartoon dome canopy — zero separate ball bulges, zero internal gaps
  const w = 104 * scale;
  const topY = cy - 92 * scale;
  const botY = cy + 56 * scale;

  ctx.beginPath();
  ctx.moveTo(0, topY);
  // Smooth upper-right dome curving down into a gentle rounded crown side
  ctx.bezierCurveTo(
    w * 0.56,
    topY,
    w * 0.96,
    cy - 44 * scale,
    w * 0.96,
    cy + 4 * scale
  );
  // Rounded lower-right base tucking smoothly under toward the trunk
  ctx.bezierCurveTo(
    w * 0.96,
    botY + 4 * scale,
    w * 0.44,
    botY + 8 * scale,
    0,
    botY
  );
  // Rounded lower-left base sweeping back up
  ctx.bezierCurveTo(
    -w * 0.44,
    botY + 8 * scale,
    -w * 0.96,
    botY + 4 * scale,
    -w * 0.96,
    cy + 4 * scale
  );
  // Smooth upper-left dome closing back cleanly at apex
  ctx.bezierCurveTo(
    -w * 0.96,
    cy - 44 * scale,
    -w * 0.56,
    topY,
    0,
    topY
  );
  ctx.closePath();
}

function drawOakTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  tint: number,
  isFar: boolean,
  viewLeft: number,
  viewRight: number
): void {
  const halfSpan = 128 * scale;
  if (x + halfSpan < viewLeft || x - halfSpan > viewRight) return;

  const trunkH = 175 * scale;
  const trunkW = 28 * scale;
  // Restrained 3-tone COLOURS broadleaf palette (cohesive base + soft lower shade + gentle top-left sun)
  const palettes: readonly [string, string, string][] = isFar
    ? [
        ['#3D9B63', '#318453', '#52B177'],
        ['#44A268', '#368A56', '#5BB97E'],
        ['#378F5B', '#2C784B', '#4CA570'],
      ]
    : [
        ['#22B957', '#199A47', '#45D478'],
        ['#1CA84E', '#158C3F', '#3AC66C'],
        ['#28C25F', '#1DA14C', '#5CE08B'],
      ];
  const [leafMain, leafShade, leafHi] = palettes[tint % palettes.length];

  ctx.save();
  ctx.translate(x, baseY);

  // Clean tapered trunk extending well behind the crown so no gap can ever appear
  ctx.fillStyle = isFar ? '#724E32' : '#854D27';
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.44, -trunkH - 18 * scale);
  ctx.lineTo(trunkW * 0.44, -trunkH - 18 * scale);
  ctx.lineTo(trunkW * 0.68, 22);
  ctx.lineTo(-trunkW * 0.68, 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isFar ? '#5E3F27' : '#6A3B1E';
  ctx.beginPath();
  ctx.moveTo(2 * scale, -trunkH - 18 * scale);
  ctx.lineTo(trunkW * 0.44, -trunkH - 18 * scale);
  ctx.lineTo(trunkW * 0.68, 22);
  ctx.lineTo(4 * scale, 22);
  ctx.closePath();
  ctx.fill();

  // Single cohesive broadleaf crown silhouette
  const cy = -trunkH - 28 * scale;
  traceOakCrownPath(ctx, cy, scale);
  ctx.fillStyle = leafMain;
  ctx.fill();

  // Subtle flat cartoon shading clipped cleanly inside the exact unified silhouette
  ctx.save();
  traceOakCrownPath(ctx, cy, scale);
  ctx.clip();

  // Gentle lower-right shadow crescent
  ctx.fillStyle = leafShade;
  ctx.beginPath();
  ctx.moveTo(-112 * scale, cy + 34 * scale);
  ctx.quadraticCurveTo(8 * scale, cy + 44 * scale, 54 * scale, cy - 12 * scale);
  ctx.quadraticCurveTo(80 * scale, cy - 58 * scale, 112 * scale, cy - 98 * scale);
  ctx.lineTo(116 * scale, cy + 72 * scale);
  ctx.lineTo(-116 * scale, cy + 72 * scale);
  ctx.closePath();
  ctx.fill();

  // Minimal smooth upper-left sunlit cap
  ctx.fillStyle = leafHi;
  ctx.beginPath();
  ctx.ellipse(-28 * scale, cy - 50 * scale, 64 * scale, 34 * scale, -0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawFernClump(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  tint: string,
  shade: string,
  viewLeft: number,
  viewRight: number
): void {
  if (x + 48 * scale < viewLeft || x - 48 * scale > viewRight) return;
  ctx.save();
  ctx.translate(x, baseY + 2);

  // Back dark fronds
  ctx.fillStyle = shade;
  for (const [ang, len] of [
    [-0.95, 34],
    [-0.35, 38],
    [0.35, 38],
    [0.95, 34],
  ]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.5 * scale, 7 * scale, len * 0.55 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Front bright fronds
  ctx.fillStyle = tint;
  for (const [ang, len] of [
    [-0.68, 30],
    [0, 34],
    [0.68, 30],
  ]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -len * 0.5 * scale, 6 * scale, len * 0.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawWildflower(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  color: string,
  height: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number
): void {
  if (x + 20 < viewLeft || x - 20 > viewRight) return;
  const sway = Math.sin(frameCount * 0.04 + x * 0.03) * 2;
  ctx.save();
  ctx.fillStyle = '#16A34A';
  ctx.fillRect(x - 1.5, baseY - height, 3, height + 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + sway, baseY - height, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEFCE8';
  ctx.beginPath();
  ctx.arc(x + sway, baseY - height, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTerrainGroundBand(
  ctx: CanvasRenderingContext2D,
  area: AreaDefinition,
  viewLeft: number,
  viewRight: number,
  opts: {
    turfTop: string;
    turfMid: string;
    trailDirt: string;
    trailDirtShade: string;
    subsoil: string;
    deepEarth: string;
    creekRange?: [number, number];
  }
): void {
  const xStart = Math.max(-140, Math.floor((viewLeft - 48) / 24) * 24);
  const xEnd = Math.min(area.worldWidth + 140, Math.ceil((viewRight + 48) / 24) * 24);
  if (xEnd <= xStart) return;

  // Collect exact sample X coordinates including all groundProfile vertices in range
  const xs: number[] = [];
  for (let x = xStart; x <= xEnd; x += 24) {
    xs.push(x);
  }
  if (area.groundProfile) {
    for (const seg of area.groundProfile) {
      if (seg.x1 > xStart && seg.x1 < xEnd) xs.push(seg.x1);
      if (seg.x2 > xStart && seg.x2 < xEnd) xs.push(seg.x2);
    }
  }
  if (opts.creekRange) {
    const [creekL, creekR] = opts.creekRange;
    if (creekL > xStart && creekL < xEnd) xs.push(creekL);
    if (creekR > xStart && creekR < xEnd) xs.push(creekR);
  }
  xs.sort((a, b) => a - b);

  // Deduplicate close points
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < xs.length; i += 1) {
    if (i > 0 && xs[i] - xs[i - 1] < 0.5) continue;
    const x = xs[i];
    const clamped = Math.max(0, Math.min(area.worldWidth, x));
    pts.push({ x, y: getFloorYAt(area, clamped) });
  }
  if (pts.length < 2) return;

  const bottomY = 380;

  // 1. Deep woodland earth base
  ctx.fillStyle = opts.deepEarth;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y + 18);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 18);
  }
  ctx.lineTo(pts[pts.length - 1].x, bottomY);
  ctx.lineTo(pts[0].x, bottomY);
  ctx.closePath();
  ctx.fill();

  // 2. Warm subsoil layer
  ctx.fillStyle = opts.subsoil;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y + 12);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 12);
  }
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 52);
  }
  ctx.closePath();
  ctx.fill();

  // 3. Packed woodland trail / bank ribbon right below turf edge
  ctx.fillStyle = opts.trailDirtShade;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y + 4);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 4);
  }
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 22);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = opts.trailDirt;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    ctx.lineTo(pts[i].x, pts[i].y + 11);
  }
  ctx.closePath();
  ctx.fill();

  // 4. Mossy turf verge lip (skip submerged center creek floor if creekRange specified)
  const drawTurfSpan = (slice: { x: number; y: number }[]) => {
    if (slice.length < 2) return;
    ctx.fillStyle = opts.turfMid;
    ctx.beginPath();
    ctx.moveTo(slice[0].x, slice[0].y - 3);
    for (let i = 1; i < slice.length; i += 1) {
      ctx.lineTo(slice[i].x, slice[i].y - 3);
    }
    for (let i = slice.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(slice[i].x, slice[i].y + 7);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = opts.turfTop;
    ctx.beginPath();
    ctx.moveTo(slice[0].x, slice[0].y - 4);
    for (let i = 1; i < slice.length; i += 1) {
      ctx.lineTo(slice[i].x, slice[i].y - 4);
    }
    for (let i = slice.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(slice[i].x, slice[i].y + 1.5);
    }
    ctx.closePath();
    ctx.fill();
  };

  if (!opts.creekRange) {
    drawTurfSpan(pts);
  } else {
    const [creekL, creekR] = opts.creekRange;
    drawTurfSpan(pts.filter((p) => p.x <= creekL));
    drawTurfSpan(pts.filter((p) => p.x >= creekR));
  }
}

function drawGardenFenceBorder(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  baseY: number,
  viewLeft: number,
  viewRight: number
): void {
  const x0 = Math.max(startX, Math.floor(viewLeft / 28) * 28);
  const x1 = Math.min(endX, viewRight + 28);
  if (x1 <= x0) return;

  ctx.save();
  // Horizontal fence rails behind slats
  ctx.fillStyle = '#8A562C';
  ctx.fillRect(x0, baseY - 122, x1 - x0, 11);
  ctx.fillRect(x0, baseY - 46, x1 - x0, 11);

  for (let px = x0; px < x1; px += 28) {
    // Leave clean opening around back-garden gate at x = 190
    if (px >= 134 && px <= 228) continue;
    ctx.fillStyle = (Math.floor(px / 28) % 2 === 0) ? '#C8925C' : '#BE8650';
    ctx.beginPath();
    ctx.moveTo(px + 2, baseY - 134);
    ctx.lineTo(px + 13, baseY - 148);
    ctx.lineTo(px + 24, baseY - 134);
    ctx.lineTo(px + 24, baseY);
    ctx.lineTo(px + 2, baseY);
    ctx.closePath();
    ctx.fill();

    // Soft bevel highlight on left edge of slat
    ctx.fillStyle = '#D9A773';
    ctx.fillRect(px + 3, baseY - 132, 4, 132);
  }
  ctx.restore();
}

function drawGardenGatePortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawLinelessHighlightGlow(ctx, frameCount, x - 64, baseY - 188, 128, 188);
  }

  // Flagstone path underfoot
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.ellipse(x, baseY + 3, 58, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm suburban garden backdrop glimpsed through open gate
  ctx.fillStyle = '#86EFAC';
  drawRoundedRect(ctx, x - 48, baseY - 150, 96, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  drawRoundedRect(ctx, x - 44, baseY - 146, 88, 66, 8);
  ctx.fill();
  // Distant peek of Green's warm beige wall & roof
  ctx.fillStyle = '#EBD3B0';
  ctx.fillRect(x - 32, baseY - 110, 44, 64);
  ctx.fillStyle = '#7C3222';
  ctx.beginPath();
  ctx.moveTo(x - 38, baseY - 110);
  ctx.lineTo(x + 18, baseY - 110);
  ctx.lineTo(x - 10, baseY - 134);
  ctx.closePath();
  ctx.fill();

  // Sturdy cedar gate posts
  ctx.fillStyle = '#6B3E1D';
  drawRoundedRect(ctx, x - 62, baseY - 178, 18, 178, 4);
  ctx.fill();
  drawRoundedRect(ctx, x + 44, baseY - 178, 18, 178, 4);
  ctx.fill();
  ctx.fillStyle = '#9A5F31';
  drawRoundedRect(ctx, x - 62, baseY - 178, 8, 178, 3);
  ctx.fill();
  drawRoundedRect(ctx, x + 44, baseY - 178, 8, 178, 3);
  ctx.fill();

  // Arched wooden lintel beam
  ctx.fillStyle = '#7C4620';
  drawRoundedRect(ctx, x - 70, baseY - 190, 140, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#A86734';
  drawRoundedRect(ctx, x - 66, baseY - 188, 132, 7, 3);
  ctx.fill();

  // Half-open timber garden gate leaf
  ctx.fillStyle = '#B87C44';
  drawRoundedRect(ctx, x - 44, baseY - 122, 34, 120, 4);
  ctx.fill();
  ctx.fillStyle = '#8F5A2B';
  ctx.fillRect(x - 42, baseY - 104, 30, 8);
  ctx.fillRect(x - 42, baseY - 40, 30, 8);
  // Brass latch dot
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(x - 16, baseY - 68, 4, 0, Math.PI * 2);
  ctx.fill();

  // Crisp sign plaque
  ctx.fillStyle = '#FEF3C7';
  drawRoundedRect(ctx, x - 46, baseY - 185, 92, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#5C3215';
  ctx.font = '900 9px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("GREEN'S GARDEN", x, baseY - 178.5);

  ctx.restore();
}

function drawTrailArchway(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  title: string,
  subtitle: string,
  accentColor: string,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawLinelessHighlightGlow(ctx, frameCount, x - 76, baseY - 210, 152, 210);
  }

  // Packed pebble threshold
  ctx.fillStyle = '#B08962';
  ctx.beginPath();
  ctx.ellipse(x, baseY + 4, 72, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm shaded path opening receding into trees
  ctx.fillStyle = '#1E4D36';
  drawRoundedRect(ctx, x - 54, baseY - 166, 108, 166, 14);
  ctx.fill();
  ctx.fillStyle = '#2A6A4A';
  drawRoundedRect(ctx, x - 44, baseY - 152, 88, 152, 10);
  ctx.fill();
  ctx.fillStyle = '#C49A6C';
  ctx.beginPath();
  ctx.moveTo(x - 36, baseY);
  ctx.lineTo(x + 36, baseY);
  ctx.lineTo(x + 18, baseY - 58);
  ctx.lineTo(x - 18, baseY - 58);
  ctx.closePath();
  ctx.fill();

  // Cedar archway posts
  ctx.fillStyle = '#5C3418';
  drawRoundedRect(ctx, x - 72, baseY - 196, 20, 196, 5);
  ctx.fill();
  drawRoundedRect(ctx, x + 52, baseY - 196, 20, 196, 5);
  ctx.fill();
  ctx.fillStyle = '#8C5328';
  drawRoundedRect(ctx, x - 72, baseY - 196, 9, 196, 4);
  ctx.fill();
  drawRoundedRect(ctx, x + 52, baseY - 196, 9, 196, 4);
  ctx.fill();

  // Timber header beam + rustic eaves
  ctx.fillStyle = '#4A2811';
  drawRoundedRect(ctx, x - 84, baseY - 214, 168, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#7C4620';
  drawRoundedRect(ctx, x - 80, baseY - 210, 160, 26, 6);
  ctx.fill();

  // Leafy vine clusters draped across top corners (separate beginPath per leaf circle)
  ctx.fillStyle = '#16A34A';
  for (const [vx, vy, vr] of [
    [x - 72, baseY - 208, 16],
    [x - 56, baseY - 214, 13],
    [x + 70, baseY - 206, 15],
    [x + 56, baseY - 214, 12],
  ]) {
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4ADE80';
  for (const [vx, vy, vr] of [
    [x - 66, baseY - 212, 9],
    [x + 64, baseY - 211, 8],
  ]) {
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved wooden header plaque
  ctx.fillStyle = '#FEFCE8';
  drawRoundedRect(ctx, x - 58, baseY - 206, 116, 20, 4);
  ctx.fill();
  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, x - 56, baseY - 204, 8, 16, 2);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 3, baseY - 196);

  // Small sub-plaque below beam
  ctx.fillStyle = '#9A5F31';
  drawRoundedRect(ctx, x - 44, baseY - 180, 88, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '800 8.5px "Bricolage Grotesque", sans-serif';
  ctx.fillText(subtitle, x, baseY - 173);

  ctx.restore();
}

function drawWoodlandSignpost(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  topLabel: string,
  bottomLabel: string,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawLinelessHighlightGlow(ctx, frameCount, x - 44, baseY - 126, 88, 126);
  }

  // Soft earth mound at base
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.ellipse(x, baseY + 1, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Timber post
  ctx.fillStyle = '#6B3E1D';
  drawRoundedRect(ctx, x - 7, baseY - 120, 14, 120, 4);
  ctx.fill();
  ctx.fillStyle = '#9A5F31';
  drawRoundedRect(ctx, x - 7, baseY - 120, 5, 120, 3);
  ctx.fill();

  // Top arrow plank pointing east
  ctx.fillStyle = '#B87C44';
  ctx.beginPath();
  ctx.moveTo(x - 32, baseY - 110);
  ctx.lineTo(x + 28, baseY - 110);
  ctx.lineTo(x + 42, baseY - 99);
  ctx.lineTo(x + 28, baseY - 88);
  ctx.lineTo(x - 32, baseY - 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEFCE8';
  ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, x + 1, baseY - 99);

  // Lower arrow plank pointing west
  ctx.fillStyle = '#A06635';
  ctx.beginPath();
  ctx.moveTo(x + 32, baseY - 80);
  ctx.lineTo(x - 28, baseY - 80);
  ctx.lineTo(x - 42, baseY - 69);
  ctx.lineTo(x - 28, baseY - 58);
  ctx.lineTo(x + 32, baseY - 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEFCE8';
  ctx.fillText(bottomLabel, x - 1, baseY - 69);

  ctx.restore();
}

function drawMossyBoulderPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  groundY: number
): void {
  const { x, y, width, height } = solid;
  const rockH = Math.max(height + 24, groundY - y + 10);

  ctx.save();
  // Grounded stone body descending cleanly into the terrain
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 6);
  ctx.lineTo(x + width - 12, y + 6);
  ctx.lineTo(x + width + 6, y + rockH);
  ctx.lineTo(x - 6, y + rockH);
  ctx.closePath();
  ctx.fill();

  // Sunlit left stone face
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 6);
  ctx.lineTo(x + width * 0.62, y + 6);
  ctx.lineTo(x + width * 0.56, y + rockH);
  ctx.lineTo(x - 6, y + rockH);
  ctx.closePath();
  ctx.fill();

  // Bright bevel edge
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, x + 8, y + 8, width * 0.44, 10, 4);
  ctx.fill();

  // Lush mossy cap flush with solid.y (matches player feet pixel-for-pixel)
  ctx.fillStyle = '#16A34A';
  drawRoundedRect(ctx, x, y, width, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  drawRoundedRect(ctx, x + 4, y, width - 8, 8, 4);
  ctx.fill();

  ctx.restore();
}

function drawFallenBirchPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  leftGroundY: number,
  rightGroundY: number
): void {
  const { x, y, width, height } = solid;
  ctx.save();

  // Grounded mossy earth & cedar stump cradles supporting both ends down to sloped terrain
  const leftDrop = Math.max(24, leftGroundY - (y + height) + 12);
  const rightDrop = Math.max(24, rightGroundY - (y + height) + 12);

  // Left mossy boulder / root cradle
  ctx.fillStyle = '#5C3418';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + height);
  ctx.lineTo(x + 42, y + height);
  ctx.lineTo(x + 50, y + height + leftDrop);
  ctx.lineTo(x + 6, y + height + leftDrop);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7C4A24';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + height);
  ctx.lineTo(x + 28, y + height);
  ctx.lineTo(x + 26, y + height + leftDrop);
  ctx.lineTo(x + 6, y + height + leftDrop);
  ctx.closePath();
  ctx.fill();

  // Right mossy stone / root cradle
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(x + width - 48, y + height);
  ctx.lineTo(x + width - 14, y + height);
  ctx.lineTo(x + width - 4, y + height + rightDrop);
  ctx.lineTo(x + width - 58, y + height + rightDrop);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(x + width - 48, y + height);
  ctx.lineTo(x + width - 30, y + height);
  ctx.lineTo(x + width - 34, y + height + rightDrop);
  ctx.lineTo(x + width - 58, y + height + rightDrop);
  ctx.closePath();
  ctx.fill();

  // Ground moss tufts hiding base seam
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.ellipse(x + 28, leftGroundY + 2, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + width - 30, rightGroundY + 2, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shadow underside
  ctx.fillStyle = 'rgba(20, 45, 30, 0.2)';
  drawRoundedRect(ctx, x + 6, y + height + 6, width - 12, 8, 4);
  ctx.fill();

  // Birch log body
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, x, y + 3, width, height + 10, 11);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, x + 2, y + 1, width - 4, height, 9);
  ctx.fill();

  // Characteristic flat dark-slate birch bark dashes
  ctx.fillStyle = '#475569';
  for (let bx = x + 18; bx < x + width - 22; bx += 28) {
    drawRoundedRect(ctx, bx, y + 8, 12, 3.5, 1.5);
    ctx.fill();
    drawRoundedRect(ctx, bx + 8, y + 15, 9, 3, 1.5);
    ctx.fill();
  }

  // Cut log end ring on left side
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 13, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 13, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft moss saddle along top walkable ledge
  ctx.fillStyle = '#22C55E';
  drawRoundedRect(ctx, x + 20, y, width - 40, 6, 3);
  ctx.fill();

  ctx.restore();
}

function drawPineBoughPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const { x, y, width, height } = solid;
  ctx.save();

  // Soft underside canopy shadow
  ctx.fillStyle = '#14532D';
  drawRoundedRect(ctx, x + 6, y + 8, width - 12, height + 4, 9);
  ctx.fill();

  // Sturdy horizontal timber branch core
  ctx.fillStyle = '#6B3E1D';
  drawRoundedRect(ctx, x + 4, y + 6, width - 8, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#9A5F31';
  drawRoundedRect(ctx, x + 8, y + 7, width - 16, 5, 2.5);
  ctx.fill();

  // Lush evergreen needle cushions flush with solid.y
  ctx.fillStyle = '#15803D';
  drawRoundedRect(ctx, x, y, width, 11, 5.5);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  drawRoundedRect(ctx, x + 4, y, width - 8, 6.5, 3);
  ctx.fill();

  // Bright needle tuft accents
  ctx.fillStyle = '#4ADE80';
  for (let tx = x + 16; tx < x + width - 22; tx += 36) {
    drawRoundedRect(ctx, tx, y, 18, 4, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSteppingStonePlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  waterSurfaceY: number
): void {
  const { x, y, width } = solid;
  const subH = Math.max(26, waterSurfaceY - y + 26);

  ctx.save();
  // Waterline ripple foam ring
  ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x + width * 0.5, waterSurfaceY + 2, width * 0.56, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Submerged & wet slate base
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, x + 2, y + 6, width - 4, subH, 10);
  ctx.fill();

  // Lighter dry slate upper slab
  ctx.fillStyle = '#94A3B8';
  drawRoundedRect(ctx, x, y + 2, width, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, x + 6, y + 3, width * 0.52, 8, 4);
  ctx.fill();

  // Fresh moss strip flush at solid.y
  ctx.fillStyle = '#22C55E';
  drawRoundedRect(ctx, x + 8, y, width - 16, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  drawRoundedRect(ctx, x + 14, y, width * 0.45, 3.5, 2);
  ctx.fill();

  ctx.restore();
}

function drawTimberBridgeDeck(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  includeRailing: boolean,
  supportGroundY?: { left: number; right: number }
): void {
  const { x, y, width, height } = solid;
  ctx.save();

  // Optional grounded timber support posts for approach steps & piling cross-beams
  if (supportGroundY) {
    const leftPostX = x + 16;
    const rightPostX = x + width - 32;
    const leftH = Math.max(24, supportGroundY.left - (y + height - 4) + 14);
    const rightH = Math.max(24, supportGroundY.right - (y + height - 4) + 14);

    for (const [px, ph] of [
      [leftPostX, leftH],
      [rightPostX, rightH],
    ]) {
      ctx.fillStyle = '#5C3418';
      drawRoundedRect(ctx, px, y + height - 4, 16, ph, 3);
      ctx.fill();
      ctx.fillStyle = '#8C5328';
      drawRoundedRect(ctx, px, y + height - 4, 6, ph, 2);
      ctx.fill();
    }

    // Horizontal cross-tie brace between step posts
    const braceY = y + height + 14;
    if (braceY < Math.min(supportGroundY.left, supportGroundY.right) - 4) {
      ctx.fillStyle = '#6B3E1D';
      drawRoundedRect(ctx, leftPostX + 6, braceY, rightPostX - leftPostX + 4, 9, 3);
      ctx.fill();
    }
  }

  // Back handrail posts & rails (drawn behind deck so player clearly walks in front)
  if (includeRailing) {
    ctx.fillStyle = '#6B3E1D';
    for (let px = x + 18; px <= x + width - 18; px += 86) {
      drawRoundedRect(ctx, px - 5, y - 56, 10, 60, 3);
      ctx.fill();
      ctx.fillStyle = '#8C5328';
      drawRoundedRect(ctx, px - 5, y - 56, 4, 60, 2);
      ctx.fill();
      ctx.fillStyle = '#6B3E1D';
    }
    // Top & mid timber handrails
    ctx.fillStyle = '#7C4620';
    drawRoundedRect(ctx, x + 8, y - 54, width - 16, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#A86734';
    drawRoundedRect(ctx, x + 10, y - 53, width - 20, 4, 2);
    ctx.fill();

    ctx.fillStyle = '#6B3E1D';
    drawRoundedRect(ctx, x + 12, y - 28, width - 24, 7, 3);
    ctx.fill();
  }

  // Deep underside support beam
  ctx.fillStyle = '#4A2811';
  drawRoundedRect(ctx, x + 4, y + 10, width - 8, height, 5);
  ctx.fill();

  // Main oak deck planks flush with solid.y
  ctx.fillStyle = '#8C5328';
  drawRoundedRect(ctx, x, y, width, height - 2, 5);
  ctx.fill();

  ctx.fillStyle = '#B87C44';
  drawRoundedRect(ctx, x + 2, y, width - 4, 9, 4);
  ctx.fill();

  // Individual plank bevels along deck
  ctx.fillStyle = '#7C4620';
  for (let px = x + 28; px < x + width - 14; px += 30) {
    ctx.fillRect(px, y + 1, 3, height - 4);
  }
  ctx.fillStyle = '#D9A773';
  for (let px = x + 10; px < x + width - 20; px += 30) {
    ctx.fillRect(px, y + 1.5, 12, 3);
  }

  ctx.restore();
}

// ============================================================================
// 1. WHISPERING TRAILHEAD (`forest_edge_trail`)
// ============================================================================

export function drawForestEdgeTrailEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Sky, Sun/Moon, Stars, Clouds & Distant Woodland Ridge
  drawWoodlandSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -640,
    120,
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state
  );

  // 2. Far-layer woodland trees
  for (const tree of EDGE_TRAIL_TREES) {
    if (tree.layer !== 'far') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY, tree.scale, tree.tint, true, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY, tree.scale, tree.tint, true, viewLeft, viewRight);
    }
  }

  // 3. Backyard fence border transitioning into wild woodland (west edge x = 48..455)
  if (viewLeft < 500) {
    drawGardenFenceBorder(ctx, 48, 455, 0, viewLeft, viewRight);
  }

  // 4. Mid-layer woodland trees framing trail & supporting canopy boughs
  for (const tree of EDGE_TRAIL_TREES) {
    if (tree.layer !== 'mid') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    }
  }

  // 5. Terrain-synced woodland ground polygon (1:1 with getFloorYAt)
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#4ADE80',
    turfMid: '#22C55E',
    trailDirt: '#C99E6B',
    trailDirtShade: '#9F7448',
    subsoil: '#7C5230',
    deepEarth: '#5A391E',
  });

  // 6. Portals & Landmarks
  // 6a. West Garden Gate back to Green's Back Garden (x = 190)
  if (viewRight > 80 && viewLeft < 310) {
    drawGardenGatePortal(
      ctx,
      190,
      getFloorYAt(area, 190),
      state.nearbyInteractableId === 'trail_return_greens_garden',
      frameCount
    );
  }

  // 6b. South Oak Lane Trailhead Archway (x = 1480)
  if (viewRight > 1360 && viewLeft < 1610) {
    drawTrailArchway(
      ctx,
      1480,
      getFloorYAt(area, 1480),
      'OAK LANE',
      'SOUTH FOOTPATH',
      '#2563EB',
      state.nearbyInteractableId === 'trail_south_oak_lane_exit',
      frameCount
    );
  }

  // 6c. Carved Woodland Signpost (x = 1660)
  if (viewRight > 1580 && viewLeft < 1740) {
    drawWoodlandSignpost(
      ctx,
      1660,
      getFloorYAt(area, 1660),
      'MOSSY CREEK',
      "GREEN'S YARD",
      state.nearbyInteractableId === 'trailhead_signpost',
      frameCount
    );
  }

  // 6c2. North Ridge Trail Archway to Deep Woodland Clearing (x = 2325)
  if (viewRight > 2195 && viewLeft < 2460) {
    drawTrailArchway(
      ctx,
      2325,
      getFloorYAt(area, 2325),
      'DEEP WOODS',
      'NORTH RIDGE',
      '#15803D',
      state.nearbyInteractableId === 'trail_to_deep_woods',
      frameCount
    );
  }

  // 6d. East Trail Archway to Mossy Creek & Timber Bridge (x = 3220)
  if (viewRight > 3090 && viewLeft < 3360) {
    drawTrailArchway(
      ctx,
      3220,
      getFloorYAt(area, 3220),
      'MOSSY CREEK',
      'TIMBER BRIDGE',
      '#0EA5E9',
      state.nearbyInteractableId === 'trail_to_creek_path',
      frameCount
    );
  }

  // 7. Platforms (boulders, fallen birch log, overhead oak/pine boughs)
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.includes('boulder')) {
      const groundY = getFloorYAt(area, solid.x + solid.width * 0.5);
      drawMossyBoulderPlatform(ctx, solid, groundY);
    } else if (solid.id.includes('fallen_log')) {
      const leftGroundY = getFloorYAt(area, solid.x + 24);
      const rightGroundY = getFloorYAt(area, solid.x + solid.width - 24);
      drawFallenBirchPlatform(ctx, solid, leftGroundY, rightGroundY);
    } else {
      drawPineBoughPlatform(ctx, solid);
    }
  }

  // 8. Ferns & Wildflowers rooted directly onto sampled terrain contour
  for (const fern of EDGE_TRAIL_FERNS) {
    drawFernClump(
      ctx,
      fern.x,
      getFloorYAt(area, fern.x),
      fern.scale,
      fern.tint,
      fern.shade,
      viewLeft,
      viewRight
    );
  }
  for (const flower of EDGE_TRAIL_FLOWERS) {
    drawWildflower(
      ctx,
      flower.x,
      getFloorYAt(area, flower.x),
      flower.color,
      flower.height,
      frameCount,
      viewLeft,
      viewRight
    );
  }

  ctx.restore();
}

// ============================================================================
// 2. MOSSY CREEK & TIMBER BRIDGE (`forest_creek_crossing`)
// ============================================================================

export function drawForestCreekCrossingEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const creekWaterSurfaceY = 66;

  ctx.save();

  // 1. Tall Ravine Sky, Sun/Moon, Stars, Clouds & Distant Conifer Ridge
  drawWoodlandSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    -740,
    220,
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state
  );

  // 2. Far-layer ravine conifers & oaks behind the creek
  for (const tree of CREEK_TREES) {
    if (tree.layer !== 'far') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY + 12, tree.scale, tree.tint, true, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY + 12, tree.scale, tree.tint, true, viewLeft, viewRight);
    }
  }

  // 3. Mid-layer bank conifers anchoring the canopy boughs
  for (const tree of CREEK_TREES) {
    if (tree.layer !== 'mid') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    }
  }

  // 4. Shallow Animated Creek Water Basin (x = 760..2780, surface at y = 66)
  if (viewRight > 720 && viewLeft < 2820) {
    const wx0 = Math.max(750, viewLeft - 40);
    const wx1 = Math.min(2790, viewRight + 40);
    const ww = Math.max(0, wx1 - wx0);
    if (ww > 0) {
      // Main clear creek blue-teal band
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(wx0, creekWaterSurfaceY, ww, 42);
      // Bright sunlit surface sheen
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(wx0, creekWaterSurfaceY, ww, 14);
      // Deeper teal water near bed
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(wx0, creekWaterSurfaceY + 20, ww, 16);

      // Gently drifting horizontal water shimmer streaks
      const streamShift = (frameCount * 0.75) % 140;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.56)';
      const firstRipple = Math.floor((wx0 - 140) / 140) * 140 + streamShift;
      for (let rx = firstRipple; rx < wx1; rx += 140) {
        if (rx < 780 || rx > 2740) continue;
        drawRoundedRect(ctx, rx, creekWaterSurfaceY + 4, 44, 4, 2);
        ctx.fill();
        drawRoundedRect(ctx, rx + 58, creekWaterSurfaceY + 12, 28, 3, 1.5);
        ctx.fill();
      }
    }
  }

  // 5. Timber Footbridge Support Pilings descending into the creek bed
  for (const px of BRIDGE_PILING_XS) {
    if (px + 40 < viewLeft || px - 40 > viewRight) continue;
    const bedY = getFloorYAt(area, px);
    ctx.save();
    // Cedar vertical piling column
    ctx.fillStyle = '#5C3418';
    drawRoundedRect(ctx, px - 13, -104, 26, bedY + 114, 4);
    ctx.fill();
    ctx.fillStyle = '#8C5328';
    drawRoundedRect(ctx, px - 13, -104, 10, bedY + 114, 3);
    ctx.fill();

    // Diagonal timber brace near bridge deck
    ctx.fillStyle = '#6B3E1D';
    ctx.beginPath();
    ctx.moveTo(px - 10, -70);
    ctx.lineTo(px - 40, -100);
    ctx.lineTo(px - 28, -100);
    ctx.lineTo(px - 10, -82);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px + 10, -70);
    ctx.lineTo(px + 40, -100);
    ctx.lineTo(px + 28, -100);
    ctx.lineTo(px + 10, -82);
    ctx.closePath();
    ctx.fill();

    // Waterline foam ring around submerged piling
    if (bedY > creekWaterSurfaceY) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, creekWaterSurfaceY + 2, 22, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Terrain-synced sloped ravine banks & walkable creek bed (1:1 with getFloorYAt)
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#4ADE80',
    turfMid: '#22C55E',
    trailDirt: '#B89164',
    trailDirtShade: '#8C6843',
    subsoil: '#6E4B2B',
    deepEarth: '#4F341D',
    creekRange: [812, 2728],
  });

  // 7. River Pebbles resting along the walkable creek floor (y = 92)
  for (const peb of CREEK_PEBBLES) {
    if (peb.x + 24 < viewLeft || peb.x - 24 > viewRight) continue;
    ctx.fillStyle = peb.color;
    ctx.beginPath();
    ctx.ellipse(peb.x, 92 + peb.yOffset, peb.rx, peb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Portals & Overlook Landmark
  // 8a. West return archway to Whispering Trailhead (x = 190)
  if (viewRight > 80 && viewLeft < 320) {
    drawTrailArchway(
      ctx,
      190,
      getFloorYAt(area, 190),
      'TRAILHEAD',
      'WEST WOODS',
      '#16A34A',
      state.nearbyInteractableId === 'creek_return_edge_trail',
      frameCount
    );
  }

  // 8b. Hidden Mossy Root Hollow Cavern Mouth tucked into the eastern creek bank (x = 2540, y = 92)
  if (viewRight > 2400 && viewLeft < 2690) {
    const barricadeRt = getSetPieceRuntime(state, 'creek_dry_root_barricade');
    const hollowUnlocked = Boolean(barricadeRt?.broken);
    drawCreekRootHollowMouth(
      ctx,
      2540,
      92,
      hollowUnlocked,
      state.nearbyInteractableId === 'creek_to_root_hollow',
      frameCount
    );
  }

  // 8c. Eastern Woodland Overlook Post (x = 3160)
  if (viewRight > 3060 && viewLeft < 3260) {
    drawWoodlandSignpost(
      ctx,
      3160,
      getFloorYAt(area, 3160),
      'DEEP WOODS',
      'TIMBER BRIDGE',
      state.nearbyInteractableId === 'creek_east_trail_marker',
      frameCount
    );
  }

  // 8d. East Trail Archway to Deep Woodland Clearing (x = 3420)
  if (viewRight > 3290 && viewLeft < 3560) {
    drawTrailArchway(
      ctx,
      3420,
      getFloorYAt(area, 3420),
      'DEEP WOODS',
      'EAST CLEARING',
      '#15803D',
      state.nearbyInteractableId === 'creek_to_deep_woods',
      frameCount
    );
  }

  // 9. Three-Tier Playable Platforms
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.startsWith('creek_stone_')) {
      drawSteppingStonePlatform(ctx, solid, creekWaterSurfaceY);
    } else if (solid.id.startsWith('creek_bridge_') || solid.id === 'creek_piling_climb_step') {
      const hasRailing =
        solid.id === 'creek_bridge_west_span' || solid.id === 'creek_bridge_east_span';
      const supportGroundY = hasRailing
        ? undefined
        : {
            left: getFloorYAt(area, solid.x + 22),
            right: getFloorYAt(area, solid.x + solid.width - 22),
          };
      drawTimberBridgeDeck(ctx, solid, hasRailing, supportGroundY);
    } else {
      drawPineBoughPlatform(ctx, solid);
    }
  }

  // 10. Bank Ferns & Eastern Woodland Undergrowth
  for (const fern of CREEK_FERNS) {
    drawFernClump(
      ctx,
      fern.x,
      getFloorYAt(area, fern.x),
      fern.scale,
      fern.tint,
      fern.shade,
      viewLeft,
      viewRight
    );
  }

  ctx.restore();
}

// ============================================================================
// UPDATE 1C: STATIC LAYOUT TABLES & SHARED HELPERS FOR DEEP WOODS & ROOT HOLLOW
// ============================================================================

const DEEP_WOODS_TREES: readonly WoodlandTreeSpec[] = [
  // Dense western approach & ridge pines/oaks
  { x: 95, scale: 1.32, kind: 'pine', layer: 'far', tint: 2 },
  { x: 265, scale: 1.24, kind: 'oak', layer: 'far', tint: 1 },
  { x: 430, scale: 1.4, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 615, scale: 1.36, kind: 'oak', layer: 'far', tint: 2 },
  { x: 775, scale: 1.46, kind: 'pine', layer: 'mid', tint: 1 },
  { x: 950, scale: 1.32, kind: 'oak', layer: 'far', tint: 0 },
  // Creek junction & fern-hollow canopy giants
  { x: 1145, scale: 1.5, kind: 'pine', layer: 'mid', tint: 2 },
  { x: 1320, scale: 1.42, kind: 'oak', layer: 'far', tint: 1 },
  { x: 1495, scale: 1.54, kind: 'oak', layer: 'mid', tint: 0 },
  { x: 1690, scale: 1.48, kind: 'pine', layer: 'far', tint: 2 },
  { x: 1875, scale: 1.44, kind: 'oak', layer: 'mid', tint: 1 },
  // Flanking trees framing the grand open Sunlit Heartwood Clearing (x = 2020..2680)
  { x: 2010, scale: 1.56, kind: 'pine', layer: 'far', tint: 0 },
  { x: 2225, scale: 1.18, kind: 'oak', layer: 'far', tint: 1 },
  { x: 2475, scale: 1.22, kind: 'pine', layer: 'far', tint: 0 },
  { x: 2690, scale: 1.54, kind: 'oak', layer: 'mid', tint: 2 },
  // Eastern boulder valley & high ridge fork
  { x: 2880, scale: 1.46, kind: 'pine', layer: 'far', tint: 1 },
  { x: 3060, scale: 1.52, kind: 'oak', layer: 'mid', tint: 0 },
  { x: 3250, scale: 1.48, kind: 'pine', layer: 'far', tint: 2 },
  { x: 3425, scale: 1.5, kind: 'pine', layer: 'mid', tint: 0 },
  { x: 3610, scale: 1.38, kind: 'pine', layer: 'far', tint: 1 },
  { x: 3775, scale: 1.34, kind: 'oak', layer: 'far', tint: 0 },
  { x: 3930, scale: 1.46, kind: 'pine', layer: 'mid', tint: 2 },
];

const DEEP_WOODS_FERNS: readonly FernSpec[] = [
  { x: 120, scale: 1.05, tint: '#22C55E', shade: '#14532D' },
  { x: 320, scale: 0.92, tint: '#4ADE80', shade: '#166534' },
  { x: 525, scale: 1.12, tint: '#16A34A', shade: '#14532D' },
  { x: 745, scale: 0.96, tint: '#22C55E', shade: '#15803D' },
  { x: 925, scale: 1.08, tint: '#4ADE80', shade: '#166534' },
  { x: 1150, scale: 0.9, tint: '#22C55E', shade: '#14532D' },
  { x: 1345, scale: 1.18, tint: '#16A34A', shade: '#14532D' },
  { x: 1520, scale: 1.24, tint: '#22C55E', shade: '#14532D' },
  { x: 1685, scale: 1.16, tint: '#4ADE80', shade: '#166534' },
  { x: 1865, scale: 1.04, tint: '#16A34A', shade: '#14532D' },
  { x: 2045, scale: 0.94, tint: '#4ADE80', shade: '#15803D' },
  { x: 2445, scale: 0.98, tint: '#22C55E', shade: '#166534' },
  { x: 2665, scale: 1.1, tint: '#16A34A', shade: '#14532D' },
  { x: 2860, scale: 1.16, tint: '#22C55E', shade: '#14532D' },
  { x: 3090, scale: 1.2, tint: '#4ADE80', shade: '#166534' },
  { x: 3295, scale: 1.06, tint: '#16A34A', shade: '#14532D' },
  { x: 3530, scale: 1.14, tint: '#22C55E', shade: '#14532D' },
  { x: 3755, scale: 1.02, tint: '#4ADE80', shade: '#15803D' },
];

const DEEP_WOODS_FLOWERS: readonly WildflowerSpec[] = [
  { x: 465, color: '#FDE047', height: 22 },
  { x: 890, color: '#F9A8D4', height: 20 },
  { x: 1290, color: '#BAE6FD', height: 24 },
  { x: 1615, color: '#FDE047', height: 21 },
  { x: 2085, color: '#FEF08A', height: 26 },
  { x: 2265, color: '#F9A8D4', height: 23 },
  { x: 2415, color: '#FEF08A', height: 25 },
  { x: 2610, color: '#BAE6FD', height: 22 },
  { x: 2985, color: '#FDE047', height: 20 },
  { x: 3485, color: '#F9A8D4', height: 22 },
];

const DEEP_WOODS_FOREGROUND_FRONDS: readonly { x: number; scale: number; side: 1 | -1 }[] = [
  { x: 65, scale: 1.25, side: 1 },
  { x: 890, scale: 1.08, side: -1 },
  { x: 1470, scale: 1.2, side: 1 },
  { x: 1960, scale: 1.12, side: -1 },
  { x: 2745, scale: 1.22, side: 1 },
  { x: 3340, scale: 1.1, side: -1 },
  { x: 3920, scale: 1.28, side: -1 },
];

const HOLLOW_CEILING_ROOTS: readonly {
  x: number;
  width: number;
  drop: number;
  curve: number;
  tone: string;
  highlight: string;
}[] = [
  { x: 160, width: 32, drop: 170, curve: 26, tone: '#4A2B15', highlight: '#6E4121' },
  { x: 340, width: 42, drop: 245, curve: -34, tone: '#3D2311', highlight: '#5E3619' },
  { x: 540, width: 36, drop: 195, curve: 28, tone: '#4A2B15', highlight: '#6E4121' },
  { x: 860, width: 48, drop: 260, curve: -24, tone: '#3D2311', highlight: '#5E3619' },
  { x: 1090, width: 44, drop: 230, curve: 32, tone: '#4A2B15', highlight: '#6E4121' },
  { x: 1320, width: 52, drop: 275, curve: -30, tone: '#3D2311', highlight: '#5E3619' },
  { x: 1520, width: 38, drop: 210, curve: 22, tone: '#4A2B15', highlight: '#6E4121' },
];

const HOLLOW_LIGHT_SHAFTS: readonly { x: number; topW: number; bottomW: number; alpha: number }[] = [
  { x: 745, topW: 54, bottomW: 190, alpha: 0.14 },
  { x: 1230, topW: 44, bottomW: 156, alpha: 0.11 },
  { x: 1740, topW: 88, bottomW: 230, alpha: 0.22 },
];

const HOLLOW_MOSS_CLUSTERS: readonly { x: number; rx: number; ry: number; bright: string; base: string }[] = [
  { x: 260, rx: 32, ry: 10, bright: '#4ADE80', base: '#15803D' },
  { x: 465, rx: 38, ry: 12, bright: '#22C55E', base: '#14532D' },
  { x: 645, rx: 46, ry: 13, bright: '#4ADE80', base: '#166534' },
  { x: 815, rx: 36, ry: 11, bright: '#86EFAC', base: '#15803D' },
  { x: 1030, rx: 40, ry: 12, bright: '#22C55E', base: '#14532D' },
  { x: 1245, rx: 44, ry: 13, bright: '#4ADE80', base: '#15803D' },
  { x: 1475, rx: 34, ry: 11, bright: '#22C55E', base: '#166534' },
  { x: 1640, rx: 36, ry: 11, bright: '#86EFAC', base: '#15803D' },
];

const HOLLOW_BG_BOULDERS: readonly { x: number; w: number; h: number; moss: boolean }[] = [
  { x: 290, w: 120, h: 88, moss: true },
  { x: 560, w: 150, h: 112, moss: true },
  { x: 960, w: 165, h: 126, moss: true },
  { x: 1370, w: 148, h: 108, moss: true },
  { x: 1605, w: 116, h: 92, moss: false },
];

function drawCreekRootHollowMouth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  unlocked: boolean,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  ctx.translate(cx, baseY);

  // Mossy earthen bank mound framing the recessed cavern entrance
  ctx.fillStyle = '#4B321C';
  ctx.beginPath();
  ctx.moveTo(-76, 6);
  ctx.lineTo(-70, -96);
  ctx.quadraticCurveTo(0, -158, 70, -96);
  ctx.lineTo(76, 6);
  ctx.closePath();
  ctx.fill();

  // Overhanging thick dark-brown bank roots forming the arch
  ctx.fillStyle = '#362111';
  ctx.beginPath();
  ctx.moveTo(-64, 4);
  ctx.lineTo(-58, -90);
  ctx.quadraticCurveTo(0, -144, 58, -90);
  ctx.lineTo(64, 4);
  ctx.closePath();
  ctx.fill();

  // Deep underground hollow opening behind barricade (or fully open once smashed!)
  ctx.fillStyle = unlocked ? '#0D1915' : '#16241F';
  ctx.beginPath();
  ctx.moveTo(-46, 2);
  ctx.lineTo(-42, -82);
  ctx.quadraticCurveTo(0, -126, 42, -82);
  ctx.lineTo(46, 2);
  ctx.closePath();
  ctx.fill();

  if (unlocked) {
    // Subtle cool emerald underground glow & beckoning mossy steps inside opened hollow
    const pulse = 0.22 + Math.sin(frameCount * 0.08) * 0.08;
    ctx.fillStyle = highlighted
      ? `rgba(134, 239, 172, ${(pulse + 0.16).toFixed(3)})`
      : `rgba(74, 222, 128, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -48, 30, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner stepping roots descending into Mossy Root Hollow
    ctx.fillStyle = '#253D32';
    drawRoundedRect(ctx, -28, -22, 56, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#1C2E26';
    drawRoundedRect(ctx, -22, -38, 44, 10, 4);
    ctx.fill();
  }

  // Lush moss cap draped over top of the root arch (signals hidden landmark visually)
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.ellipse(-28, -112, 26, 13, -0.22, 0, Math.PI * 2);
  ctx.ellipse(0, -126, 30, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(28, -112, 26, 13, 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.ellipse(-20, -117, 16, 7, -0.18, 0, Math.PI * 2);
  ctx.ellipse(6, -128, 19, 8, 0.08, 0, Math.PI * 2);
  ctx.ellipse(24, -116, 14, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Warm interactive halo when unlocked & player stands nearby
  if (unlocked && highlighted) {
    const glow = 0.36 + Math.sin(frameCount * 0.12) * 0.14;
    ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(3)})`;
    drawRoundedRect(ctx, -56, -138, 112, 12, 6);
    ctx.fill();
  }

  ctx.restore();
}

function drawDeepWoodsSky(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null,
  stateForWeather?: ExplorationState
): void {
  const sx0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const sx1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const sw = Math.max(0, sx1 - sx0);
  if (sw <= 0) return;

  const light = getWindowLightingSpec(worldMinutes, weather);

  // Richer deep-canopy woodland sky bands synced to worldMinutes + weather (seamless to y = -2400)
  const isClearDay =
    (light.period === 'morning' || light.period === 'afternoon') && (!weather || weather === 'clear');
  ctx.fillStyle = isClearDay ? '#5BA8B8' : light.skyTop;
  ctx.fillRect(sx0, -2400, sw, 1802);
  ctx.fillStyle = isClearDay ? '#7DC3C9' : light.skyUpperMid;
  ctx.fillRect(sx0, -600, sw, 222);
  ctx.fillStyle = isClearDay ? '#A8DDD6' : light.skyMid;
  ctx.fillRect(sx0, -380, sw, 212);
  ctx.fillStyle = isClearDay ? '#CCF0E4' : light.skyBottom;
  ctx.fillRect(sx0, -170, sw, 360);
  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, -660, 0);
  }

  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 42; i += 1) {
      const sx = ((i * 227 + 67) % starSpanX) - 240;
      if (sx < sx0 - 10 || sx > sx1 + 10) continue;
      const sy = i < 28 ? -770 + ((i * 93) % 280) : -1120 + (((i - 28) * 83) % 340);
      ctx.fillStyle = '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * (0.55 + 0.45 * Math.sin(frameCount * 0.04 + i * 1.8));
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft golden sunbeams (daytime) or cool moonbeams (night) into Heartwood Clearing
  if (viewRight > 1920 && viewLeft < 2760) {
    const shimmer = (light.showMoon ? 0.09 : 0.14) + Math.sin(frameCount * 0.025) * 0.025;
    ctx.fillStyle = light.showMoon
      ? `rgba(186, 230, 253, ${shimmer.toFixed(3)})`
      : `rgba(254, 249, 195, ${shimmer.toFixed(3)})`;
    const rays = [
      { topX: 2080, topW: 85, botX: 2010, botW: 160 },
      { topX: 2290, topW: 115, botX: 2210, botW: 215 },
      { topX: 2510, topW: 90, botX: 2445, botW: 170 },
    ];
    for (const r of rays) {
      ctx.beginPath();
      ctx.moveTo(r.topX, -760);
      ctx.lineTo(r.topX + r.topW, -760);
      ctx.lineTo(r.botX + r.botW, 20);
      ctx.lineTo(r.botX, 20);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Far misty deep-woodland hills (layered silhouettes)
  ctx.fillStyle = light.period === 'night' ? '#1E3A4C' : '#6FA79A';
  for (let hx = 140; hx <= worldW + 200; hx += 460) {
    if (hx + 320 < viewLeft || hx - 320 > viewRight) continue;
    ctx.beginPath();
    ctx.ellipse(hx, -20, 310, 175, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Deeper pine-ridge mid-background band
  ctx.fillStyle = '#4B8273';
  for (let px = 40; px <= worldW + 140; px += 220) {
    if (px + 180 < viewLeft || px - 180 > viewRight) continue;
    const h = 155 + ((px * 37) % 68);
    ctx.beginPath();
    ctx.moveTo(px - 115, 25);
    ctx.lineTo(px, -h);
    ctx.lineTo(px + 115, 25);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFallenCedarTrunkPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  leftGroundY: number,
  rightGroundY: number
): void {
  ctx.save();

  // Root-end earthy supports anchoring trunk naturally to the sloping terrain
  ctx.fillStyle = '#4A2B15';
  const leftDrop = Math.max(24, leftGroundY - solid.y + 12);
  const rightDrop = Math.max(24, rightGroundY - solid.y + 12);
  drawRoundedRect(ctx, solid.x + 12, solid.y + 8, 36, leftDrop, 8);
  ctx.fill();
  drawRoundedRect(ctx, solid.x + solid.width - 48, solid.y + 8, 36, rightDrop, 8);
  ctx.fill();

  // Main sturdy fallen trunk cylinder (lineless layered bark tones)
  ctx.fillStyle = '#5C3418';
  drawRoundedRect(ctx, solid.x - 6, solid.y + 4, solid.width + 12, 34, 14);
  ctx.fill();
  ctx.fillStyle = '#7C4823';
  drawRoundedRect(ctx, solid.x - 4, solid.y, solid.width + 8, 25, 11);
  ctx.fill();

  // Warm top sunlit bark strip flush with playable surface
  ctx.fillStyle = '#9A6035';
  drawRoundedRect(ctx, solid.x + 4, solid.y + 1, solid.width - 8, 9, 4);
  ctx.fill();

  // Cut/broken heartwood end-grain disc on left side
  ctx.fillStyle = '#D6A46E';
  ctx.beginPath();
  ctx.ellipse(solid.x + 6, solid.y + 19, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A97343';
  ctx.beginPath();
  ctx.ellipse(solid.x + 6, solid.y + 19, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cushioned moss patches along the top of the fallen trunk
  ctx.fillStyle = '#22C55E';
  const mossCount = Math.max(2, Math.floor(solid.width / 82));
  for (let i = 0; i < mossCount; i += 1) {
    const mx = solid.x + 38 + i * ((solid.width - 76) / Math.max(1, mossCount - 1));
    ctx.beginPath();
    ctx.ellipse(mx, solid.y + 2, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(mx - 4, solid.y + 1, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
  }

  ctx.restore();
}

function drawDeepWoodsHeartwoodClearingLandmarks(
  ctx: CanvasRenderingContext2D,
  area: AreaDefinition,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const { frameCount } = state;

  // 1. Hollowed Root Chute — one-way emergence landmark from Mossy Root Hollow (x = 2160)
  if (viewRight > 2030 && viewLeft < 2290) {
    const gy = getFloorYAt(area, 2160);
    const highlighted = state.nearbyInteractableId === 'deep_woods_root_sinkhole_landmark';
    ctx.save();
    ctx.translate(2160, gy);

    // Wide ancient mossy root-stump mound
    ctx.fillStyle = '#4A2B15';
    ctx.beginPath();
    ctx.moveTo(-88, 6);
    ctx.lineTo(-68, -64);
    ctx.quadraticCurveTo(0, -96, 68, -64);
    ctx.lineTo(88, 6);
    ctx.closePath();
    ctx.fill();

    // Dark recessed one-way chute opening rising from underground hollow
    ctx.fillStyle = '#111F19';
    ctx.beginPath();
    ctx.ellipse(0, -34, 42, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rising emerald-gold mist inside the chute
    const glow = 0.24 + Math.sin(frameCount * 0.08) * 0.08;
    ctx.fillStyle = highlighted
      ? `rgba(250, 204, 21, ${(glow + 0.16).toFixed(3)})`
      : `rgba(74, 222, 128, ${glow.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -36, 28, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Overhanging moss & buttress roots
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(-42, -60, 26, 12, -0.25, 0, Math.PI * 2);
    ctx.ellipse(0, -76, 36, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(42, -60, 26, 12, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(-10, -78, 22, 7, -0.08, 0, Math.PI * 2);
    ctx.ellipse(26, -65, 16, 6, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 2. Ancient Heartwood Stump Pillar (background visual anchoring `dw_clearing_stump_shelf` at x = 2290..2460)
  if (viewRight > 2210 && viewLeft < 2540) {
    const gy = getFloorYAt(area, 2375);
    ctx.save();
    ctx.translate(2375, gy);

    // Broad flaring root base
    ctx.fillStyle = '#533017';
    ctx.beginPath();
    ctx.moveTo(-112, 6);
    ctx.quadraticCurveTo(-78, -42, -74, -118);
    ctx.lineTo(74, -118);
    ctx.quadraticCurveTo(78, -42, 112, 6);
    ctx.closePath();
    ctx.fill();

    // Sunlit left bark plane
    ctx.fillStyle = '#734421';
    ctx.beginPath();
    ctx.moveTo(-98, 6);
    ctx.quadraticCurveTo(-68, -42, -66, -116);
    ctx.lineTo(8, -116);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();

    // Moss cushions climbing the stump
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(-52, -32, 24, 14, -0.2, 0, Math.PI * 2);
    ctx.ellipse(48, -56, 22, 13, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(-56, -36, 14, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(44, -60, 13, 7, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 3. Carved Heartwood Clearing Waystone (x = 2540)
  if (viewRight > 2460 && viewLeft < 2630) {
    const gy = getFloorYAt(area, 2540);
    const highlighted = state.nearbyInteractableId === 'deep_woods_heartwood_monolith';
    ctx.save();
    ctx.translate(2540, gy);

    if (highlighted) {
      const pulse = 0.35 + Math.sin(frameCount * 0.12) * 0.14;
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, -64, 42, 68, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tapered mossy standing stone
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.lineTo(-24, -108);
    ctx.quadraticCurveTo(0, -134, 24, -108);
    ctx.lineTo(30, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(-21, -104);
    ctx.quadraticCurveTo(-4, -126, 6, -116);
    ctx.lineTo(6, 4);
    ctx.closePath();
    ctx.fill();

    // Carved emerald compass emblem (lineless filled shapes)
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.arc(0, -76, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(0, -76, 6, 0, Math.PI * 2);
    ctx.fill();

    // Moss cap on top of stone
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(-4, -116, 18, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ============================================================================
// 3. DEEP WOODLAND CLEARING (`forest_deep_woods`)
// ============================================================================

export function drawForestDeepWoodsEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Deeper Woodland Canopy Sky, Sunlit/Moonlit Clearing Beams & Distant Ridges
  drawDeepWoodsSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state
  );

  // 2. Far-layer simplified oak & pine trees (Update 1B.1 lineless silhouettes)
  for (const tree of DEEP_WOODS_TREES) {
    if (tree.layer !== 'far') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY + 10, tree.scale, tree.tint, true, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY + 10, tree.scale, tree.tint, true, viewLeft, viewRight);
    }
  }

  // 3. Mid-layer tall woodland trunks & simplified crowns
  for (const tree of DEEP_WOODS_TREES) {
    if (tree.layer !== 'mid') continue;
    const baseY = getFloorYAt(area, tree.x);
    if (tree.kind === 'pine') {
      drawPineTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    } else {
      drawOakTree(ctx, tree.x, baseY, tree.scale, tree.tint, false, viewLeft, viewRight);
    }
  }

  // 4. Terrain-synced undulating forest ground (1:1 with getFloorYAt)
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#34D399',
    turfMid: '#16A34A',
    trailDirt: '#A88257',
    trailDirtShade: '#7F5D3A',
    subsoil: '#5E3F24',
    deepEarth: '#3F2917',
  });

  // 5. Heartwood Clearing Landmarks (Root Chute, Ancient Stump & Waystone)
  drawDeepWoodsHeartwoodClearingLandmarks(ctx, area, state, viewLeft, viewRight);

  // 6. Portals & Unbuilt Future Trail Placeholders
  // 6a. West return archway to Whispering Trailhead (x = 180)
  if (viewRight > 60 && viewLeft < 310) {
    drawTrailArchway(
      ctx,
      180,
      getFloorYAt(area, 180),
      'TRAILHEAD',
      'WEST RIDGE',
      '#16A34A',
      state.nearbyInteractableId === 'deep_woods_return_edge_trail',
      frameCount
    );
  }

  // 6b. Creek-Side return archway to Mossy Creek & Timber Bridge (x = 1040)
  if (viewRight > 910 && viewLeft < 1180) {
    drawTrailArchway(
      ctx,
      1040,
      getFloorYAt(area, 1040),
      'MOSSY CREEK',
      'TIMBER BRIDGE',
      '#0EA5E9',
      state.nearbyInteractableId === 'deep_woods_return_creek',
      frameCount
    );
  }

  // 6c. Open Switchback Archway to Pine Ridge Overlook (x = 3660)
  if (viewRight > 3530 && viewLeft < 3790) {
    drawTrailArchway(
      ctx,
      3660,
      getFloorYAt(area, 3660),
      'PINE RIDGE',
      'OVERLOOK ↑',
      '#0F766E',
      state.nearbyInteractableId === 'deep_woods_to_pine_ridge',
      frameCount
    );
  }

  // 6d. Open Birch Trail Archway to Sunlit Birch Glade (x = 3860)
  if (viewRight > 3730 && viewLeft < 3990) {
    drawTrailArchway(
      ctx,
      3860,
      getFloorYAt(area, 3860),
      'BIRCH GLADE',
      'SUNLIT TRAIL →',
      '#CA8A04',
      state.nearbyInteractableId === 'deep_woods_to_birch_glade',
      frameCount
    );
  }

  // 7. Playable Multi-Tier Platforms (boulders, fallen trunks, stump shelf, high canopy boughs)
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.includes('boulder')) {
      const groundY = getFloorYAt(area, solid.x + solid.width * 0.5);
      drawMossyBoulderPlatform(ctx, solid, groundY);
    } else if (solid.id.includes('fallen_trunk')) {
      const leftGroundY = getFloorYAt(area, solid.x + 24);
      const rightGroundY = getFloorYAt(area, solid.x + solid.width - 24);
      drawFallenCedarTrunkPlatform(ctx, solid, leftGroundY, rightGroundY);
    } else if (solid.id.includes('stump_shelf')) {
      // Mossy shelf anchored directly onto the Ancient Heartwood Stump
      ctx.save();
      ctx.fillStyle = '#5C3418';
      drawRoundedRect(ctx, solid.x, solid.y + 4, solid.width, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      drawRoundedRect(ctx, solid.x - 4, solid.y, solid.width + 8, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      drawRoundedRect(ctx, solid.x + 8, solid.y + 1, solid.width - 24, 5, 3);
      ctx.fill();
      ctx.restore();
    } else {
      drawPineBoughPlatform(ctx, solid);
    }
  }

  // 8. Ferns & Wildflowers rooted directly onto terrain profile
  for (const fern of DEEP_WOODS_FERNS) {
    drawFernClump(
      ctx,
      fern.x,
      getFloorYAt(area, fern.x),
      fern.scale,
      fern.tint,
      fern.shade,
      viewLeft,
      viewRight
    );
  }
  for (const flower of DEEP_WOODS_FLOWERS) {
    drawWildflower(
      ctx,
      flower.x,
      getFloorYAt(area, flower.x),
      flower.color,
      flower.height,
      frameCount,
      viewLeft,
      viewRight
    );
  }

  ctx.restore();
}

// ============================================================================
// 4. MOSSY ROOT HOLLOW (`forest_hollow_grotto`)
// Hidden underground woodland root chamber with vaulted earthen ceiling,
// exposed gnarled tree roots, mossy rock ledges, dappled fissure light shafts,
// and sunlit eastern root chimney leading one-way up into Deep Woods.
// ============================================================================

function drawHollowRootPlatform(ctx: CanvasRenderingContext2D, solid: SolidCollider): void {
  ctx.save();
  // Gnarled thick underground root shelf (lineless bark + moss cushion)
  ctx.fillStyle = '#3B2210';
  drawRoundedRect(ctx, solid.x - 6, solid.y + 5, solid.width + 12, 22, 9);
  ctx.fill();
  ctx.fillStyle = '#6B3E1D';
  drawRoundedRect(ctx, solid.x - 3, solid.y + 1, solid.width + 6, 16, 7);
  ctx.fill();
  // Lush damp emerald moss lining the top edge
  ctx.fillStyle = '#15803D';
  drawRoundedRect(ctx, solid.x + 4, solid.y - 1, solid.width - 8, 9, 4);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  drawRoundedRect(ctx, solid.x + 16, solid.y, solid.width * 0.48, 4, 2);
  ctx.fill();

  // Small dangling root tendrils beneath the platform
  ctx.fillStyle = '#4A2B15';
  const tendrilCount = Math.max(2, Math.floor(solid.width / 68));
  for (let i = 0; i < tendrilCount; i += 1) {
    const tx = solid.x + 28 + i * ((solid.width - 56) / Math.max(1, tendrilCount - 1));
    ctx.beginPath();
    ctx.moveTo(tx - 4, solid.y + 22);
    ctx.lineTo(tx + 4, solid.y + 22);
    ctx.lineTo(tx + 1, solid.y + 40 + (i % 2) * 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHollowRockLedgePlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  groundY: number
): void {
  ctx.save();
  const baseH = Math.max(36, groundY - solid.y + 14);
  // Damp subterranean slate rock pillar
  ctx.fillStyle = '#2A3B36';
  drawRoundedRect(ctx, solid.x + 4, solid.y + 6, solid.width - 8, baseH, 14);
  ctx.fill();
  ctx.fillStyle = '#3B524B';
  drawRoundedRect(ctx, solid.x, solid.y + 2, solid.width - 10, Math.min(baseH, 42), 11);
  ctx.fill();
  // Moss cushion flush with playable landing surface
  ctx.fillStyle = '#16A34A';
  drawRoundedRect(ctx, solid.x + 6, solid.y, solid.width - 12, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  drawRoundedRect(ctx, solid.x + 14, solid.y + 1, solid.width * 0.45, 4, 2);
  ctx.fill();
  ctx.restore();
}

export function drawForestHollowGrottoEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Deep Underground Cavern Earth & Slate Backdrop
  const bx0 = Math.max(-240, viewLeft - 120);
  const bx1 = Math.min(worldW + 240, viewRight + 120);
  const bw = Math.max(0, bx1 - bx0);
  if (bw > 0) {
    ctx.fillStyle = '#111C18';
    ctx.fillRect(bx0, -960, bw, 520);
    ctx.fillStyle = '#182922';
    ctx.fillRect(bx0, -440, bw, 220);
    ctx.fillStyle = '#20362D';
    ctx.fillRect(bx0, -220, bw, 360);
  }

  // 2. Layered Underground Cavern Wall Arches & Rock Formations
  for (const bld of HOLLOW_BG_BOULDERS) {
    if (bld.x + bld.w < viewLeft - 40 || bld.x - bld.w > viewRight + 40) continue;
    const gy = getFloorYAt(area, bld.x);
    ctx.fillStyle = '#253D34';
    ctx.beginPath();
    ctx.ellipse(bld.x, gy + 12, bld.w * 0.6, bld.h, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    if (bld.moss) {
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(bld.x - bld.w * 0.1, gy - bld.h + 18, bld.w * 0.34, 14, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Vaulted Earthen Cavern Ceiling with Exposed Root Arches
  if (bw > 0) {
    ctx.fillStyle = '#291A0F';
    ctx.beginPath();
    ctx.moveTo(bx0, -960);
    ctx.lineTo(bx1, -960);
    ctx.lineTo(bx1, -430);
    for (let cx = Math.min(worldW + 120, Math.ceil(bx1 / 190) * 190); cx >= Math.max(-120, Math.floor(bx0 / 190) * 190); cx -= 190) {
      const archDip = -392 - ((Math.abs(cx) * 17) % 52);
      ctx.quadraticCurveTo(cx - 95, archDip - 36, cx - 190, archDip);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 4. Giant Exposed Ancient Tree Roots descending from the forest floor overhead
  for (const root of HOLLOW_CEILING_ROOTS) {
    if (root.x + 120 < viewLeft || root.x - 120 > viewRight) continue;
    ctx.save();
    // Main curved root trunk
    ctx.fillStyle = root.tone;
    ctx.beginPath();
    ctx.moveTo(root.x - root.width * 0.65, -490);
    ctx.quadraticCurveTo(root.x + root.curve, -490 + root.drop * 0.55, root.x + root.curve * 0.55 - 8, -490 + root.drop);
    ctx.lineTo(root.x + root.curve * 0.55 + 10, -490 + root.drop);
    ctx.quadraticCurveTo(root.x + root.curve + root.width * 0.45, -490 + root.drop * 0.52, root.x + root.width * 0.65, -490);
    ctx.closePath();
    ctx.fill();

    // Warm tonal bark rim along root edge
    ctx.fillStyle = root.highlight;
    ctx.beginPath();
    ctx.moveTo(root.x - root.width * 0.42, -490);
    ctx.quadraticCurveTo(root.x + root.curve - 4, -490 + root.drop * 0.52, root.x + root.curve * 0.55 - 4, -490 + root.drop);
    ctx.lineTo(root.x + root.curve * 0.55 + 2, -490 + root.drop);
    ctx.quadraticCurveTo(root.x + root.curve + 6, -490 + root.drop * 0.5, root.x - root.width * 0.14, -490);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 5. Dappled Forest Daylight Shafts piercing root fissures overhead
  for (const shaft of HOLLOW_LIGHT_SHAFTS) {
    if (shaft.x + shaft.bottomW < viewLeft || shaft.x - shaft.bottomW > viewRight) continue;
    const pulse = shaft.alpha + Math.sin(frameCount * 0.03 + shaft.x * 0.01) * 0.025;
    // Soft bright fissure opening nestled inside the vaulted earth ceiling
    ctx.fillStyle = `rgba(236, 252, 203, ${(pulse * 2.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(shaft.x, -444, shaft.topW * 0.56, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(217, 249, 157, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(shaft.x - shaft.topW * 0.5, -444);
    ctx.lineTo(shaft.x + shaft.topW * 0.5, -444);
    ctx.lineTo(shaft.x + shaft.bottomW * 0.5, 65);
    ctx.lineTo(shaft.x - shaft.bottomW * 0.5, 65);
    ctx.closePath();
    ctx.fill();

    // Gently drifting sunlit woodland spore motes inside the beam
    ctx.fillStyle = 'rgba(254, 249, 195, 0.55)';
    for (let m = 0; m < 4; m += 1) {
      const mx = shaft.x + Math.sin(frameCount * 0.018 + m * 2.1 + shaft.x) * (shaft.topW * 0.72);
      const my = -340 + ((frameCount * 0.45 + m * 95 + shaft.x * 0.3) % 360);
      ctx.beginPath();
      ctx.arc(mx, my, 2.5 + (m % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Uneven Damp Cavern Floor synced 1:1 with getFloorYAt
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#22C55E',
    turfMid: '#15803D',
    trailDirt: '#5E4632',
    trailDirtShade: '#423022',
    subsoil: '#2F2218',
    deepEarth: '#1B130E',
  });

  // 7. Moss Cushions along the cavern floor
  for (const mc of HOLLOW_MOSS_CLUSTERS) {
    if (mc.x + mc.rx < viewLeft || mc.x - mc.rx > viewRight) continue;
    const gy = getFloorYAt(area, mc.x);
    ctx.fillStyle = mc.base;
    ctx.beginPath();
    ctx.ellipse(mc.x, gy + 2, mc.rx, mc.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mc.bright;
    ctx.beginPath();
    ctx.ellipse(mc.x - mc.rx * 0.18, gy, mc.rx * 0.52, mc.ry * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Cavern Portals & Optional Upper Shrine
  // 8a. West exit back to Mossy Creek Ravine (x = 180)
  if (viewRight > 70 && viewLeft < 310) {
    const gy = getFloorYAt(area, 180);
    const highlighted = state.nearbyInteractableId === 'hollow_return_creek';
    ctx.save();
    ctx.translate(180, gy);

    // Bright daylight archway leading back out to Mossy Creek
    ctx.fillStyle = '#4A2B15';
    ctx.beginPath();
    ctx.moveTo(-64, 4);
    ctx.lineTo(-56, -118);
    ctx.quadraticCurveTo(0, -172, 56, -118);
    ctx.lineTo(64, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(-44, 2);
    ctx.lineTo(-38, -104);
    ctx.quadraticCurveTo(0, -148, 38, -104);
    ctx.lineTo(44, 2);
    ctx.closePath();
    ctx.fill();

    // Soft creek-green bounce tint at bottom of daylight arch
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.ellipse(0, -18, 36, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    if (highlighted) {
      const glow = 0.4 + Math.sin(frameCount * 0.12) * 0.15;
      ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(3)})`;
      drawRoundedRect(ctx, -56, -168, 112, 12, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8b. Upper Alcove Carved Moss Stone (x = 785, y = -158)
  if (viewRight > 710 && viewLeft < 860) {
    const highlighted = state.nearbyInteractableId === 'hollow_ancient_root_shrine';
    ctx.save();
    ctx.translate(785, -158);
    if (highlighted) {
      const glow = 0.36 + Math.sin(frameCount * 0.12) * 0.14;
      ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, -40, 32, 46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, -20, -76, 40, 76, 12);
    ctx.fill();
    ctx.fillStyle = '#64748B';
    drawRoundedRect(ctx, -16, -72, 20, 70, 9);
    ctx.fill();
    ctx.fillStyle = '#BEF264';
    ctx.beginPath();
    ctx.arc(0, -48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(0, -48, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8c. East Sunlit Root Chimney — ONE-WAY Secret Climb-Out Shortcut into Deep Woods (x = 1740)
  if (viewRight > 1610 && viewLeft < 1875) {
    const gy = getFloorYAt(area, 1740);
    const highlighted = state.nearbyInteractableId === 'hollow_to_deep_woods_shortcut';
    ctx.save();
    ctx.translate(1740, gy);

    // Sunlit vertical root-chimney shaft rising toward the forest floor above
    ctx.fillStyle = '#1E3A2F';
    drawRoundedRect(ctx, -58, -426, 116, 430, 18);
    ctx.fill();
    ctx.fillStyle = '#BEF264';
    ctx.globalAlpha = 0.24;
    drawRoundedRect(ctx, -44, -426, 88, 418, 14);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Bright canopy sky mouth at top of the chimney
    ctx.fillStyle = '#D9F99D';
    ctx.beginPath();
    ctx.ellipse(0, -412, 48, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural climbing root rungs framing the chimney
    ctx.fillStyle = '#6B3E1D';
    for (let ry = -44; ry >= -340; ry -= 54) {
      drawRoundedRect(ctx, -42, ry, 84, 12, 5);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      drawRoundedRect(ctx, -28, ry - 2, 34, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#6B3E1D';
    }

    // Thick framing vertical side roots
    ctx.fillStyle = '#4A2B15';
    drawRoundedRect(ctx, -64, -426, 22, 432, 8);
    ctx.fill();
    drawRoundedRect(ctx, 42, -426, 22, 432, 8);
    ctx.fill();

    if (highlighted) {
      const glow = 0.42 + Math.sin(frameCount * 0.12) * 0.14;
      ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(3)})`;
      drawRoundedRect(ctx, -62, -162, 124, 12, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Playable Underground Root Spans & Mossy Rock Ledges
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.includes('rock') || solid.id.includes('boulder')) {
      const groundY = getFloorYAt(area, solid.x + solid.width * 0.5);
      drawHollowRockLedgePlatform(ctx, solid, groundY);
    } else {
      drawHollowRootPlatform(ctx, solid);
    }
  }

  ctx.restore();
}

// ============================================================================
// 5. SUNLIT BIRCH GLADE (`forest_sunlit_glade`) — UPDATE 1D
// Open, sunlit silver-birch woodland with pale lenticel trunks, feathery
// golden-lime crowns, Sunstone Knoll cairn, and COLOURS High rear woodland gate.
// ============================================================================

interface BirchTreeSpec {
  x: number;
  scale: number;
  layer: 'far' | 'mid';
  tint: number;
  lean: number;
}

const GLADE_BIRCH_TREES: readonly BirchTreeSpec[] = [
  { x: 96, scale: 1.06, layer: 'far', tint: 0, lean: -0.03 },
  { x: 270, scale: 1.18, layer: 'mid', tint: 1, lean: 0.02 },
  { x: 460, scale: 1.08, layer: 'far', tint: 2, lean: -0.02 },
  { x: 560, scale: 1.24, layer: 'mid', tint: 0, lean: 0.03 },
  { x: 780, scale: 1.14, layer: 'far', tint: 1, lean: -0.02 },
  { x: 920, scale: 1.32, layer: 'mid', tint: 2, lean: -0.03 },
  { x: 1120, scale: 1.12, layer: 'far', tint: 0, lean: 0.02 },
  { x: 1340, scale: 1.22, layer: 'far', tint: 1, lean: -0.01 },
  { x: 1510, scale: 1.34, layer: 'mid', tint: 2, lean: 0.03 },
  { x: 1690, scale: 1.16, layer: 'far', tint: 0, lean: -0.02 },
  { x: 1940, scale: 1.24, layer: 'far', tint: 1, lean: 0.02 },
  { x: 2260, scale: 1.38, layer: 'mid', tint: 0, lean: -0.03 },
  { x: 2450, scale: 1.16, layer: 'far', tint: 2, lean: 0.02 },
  { x: 2630, scale: 1.28, layer: 'mid', tint: 1, lean: -0.02 },
  { x: 2890, scale: 1.18, layer: 'far', tint: 0, lean: 0.02 },
  { x: 3060, scale: 1.24, layer: 'mid', tint: 2, lean: -0.02 },
  { x: 3310, scale: 1.12, layer: 'far', tint: 1, lean: 0.01 },
];

const GLADE_FERNS: readonly FernSpec[] = [
  { x: 112, scale: 0.96, tint: '#4ADE80', shade: '#16A34A' },
  { x: 350, scale: 1.08, tint: '#86EFAC', shade: '#22C55E' },
  { x: 615, scale: 1.12, tint: '#4ADE80', shade: '#16A34A' },
  { x: 890, scale: 0.94, tint: '#86EFAC', shade: '#22C55E' },
  { x: 1180, scale: 1.16, tint: '#4ADE80', shade: '#16A34A' },
  { x: 1475, scale: 1.04, tint: '#86EFAC', shade: '#22C55E' },
  { x: 1745, scale: 0.98, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2150, scale: 1.1, tint: '#86EFAC', shade: '#22C55E' },
  { x: 2440, scale: 1.02, tint: '#4ADE80', shade: '#16A34A' },
  { x: 2710, scale: 1.14, tint: '#86EFAC', shade: '#22C55E' },
  { x: 2990, scale: 1.06, tint: '#4ADE80', shade: '#16A34A' },
  { x: 3320, scale: 0.96, tint: '#22C55E', shade: '#15803D' },
];

const GLADE_FLOWERS: readonly WildflowerSpec[] = [
  { x: 265, color: '#FDE047', height: 18 },
  { x: 515, color: '#FEF08A', height: 16 },
  { x: 745, color: '#F9A8D4', height: 17 },
  { x: 1055, color: '#FDE047', height: 19 },
  { x: 1295, color: '#38BDF8', height: 16 },
  { x: 1415, color: '#FEF08A', height: 18 },
  { x: 1650, color: '#FDE047', height: 17 },
  { x: 1965, color: '#F9A8D4', height: 15 },
  { x: 2295, color: '#FEF08A', height: 18 },
  { x: 2560, color: '#FDE047', height: 17 },
  { x: 2860, color: '#38BDF8', height: 16 },
  { x: 3095, color: '#FEF08A', height: 17 },
];

const GLADE_SUNBEAMS: readonly { x: number; topW: number; bottomW: number; alpha: number }[] = [
  { x: 580, topW: 110, bottomW: 260, alpha: 0.14 },
  { x: 1380, topW: 130, bottomW: 310, alpha: 0.16 },
  { x: 2040, topW: 165, bottomW: 380, alpha: 0.18 },
  { x: 2790, topW: 115, bottomW: 260, alpha: 0.13 },
];

const GLADE_FOREGROUND_FRONDS: readonly { x: number; scale: number; side: number }[] = [
  { x: 410, scale: 0.95, side: 1 },
  { x: 1160, scale: 1.05, side: -1 },
  { x: 1980, scale: 0.9, side: 1 },
  { x: 2760, scale: 1.02, side: -1 },
];

function traceBirchCrownPath(
  ctx: CanvasRenderingContext2D,
  cy: number,
  scale: number
): void {
  // Tall, airy, softly tapered oval-teardrop birch canopy — unmistakably distinct from wide oak domes & triangular pines
  const w = 78 * scale;
  const topY = cy - 116 * scale;
  const botY = cy + 54 * scale;

  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.bezierCurveTo(w * 0.52, topY + 6 * scale, w * 0.96, cy - 52 * scale, w * 0.88, cy + 8 * scale);
  ctx.bezierCurveTo(w * 0.82, botY - 2 * scale, w * 0.4, botY + 10 * scale, 0, botY + 4 * scale);
  ctx.bezierCurveTo(-w * 0.4, botY + 10 * scale, -w * 0.82, botY - 2 * scale, -w * 0.88, cy + 8 * scale);
  ctx.bezierCurveTo(-w * 0.96, cy - 52 * scale, -w * 0.52, topY + 6 * scale, 0, topY);
  ctx.closePath();
}

function drawBirchTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  tint: number,
  lean: number,
  isFar: boolean,
  viewLeft: number,
  viewRight: number
): void {
  const halfSpan = 104 * scale;
  if (x + halfSpan < viewLeft || x - halfSpan > viewRight) return;

  const trunkH = 216 * scale;
  const trunkW = 19 * scale;
  // Bright golden-lime & spring-chartreuse birch palette (strictly 3-tone lineless)
  const palettes: readonly [string, string, string][] = isFar
    ? [
        ['#86C96E', '#6FB05A', '#A8E08E'],
        ['#99D16B', '#7FB855', '#B9E68B'],
        ['#7BC16B', '#64A857', '#9CD98A'],
      ]
    : [
        ['#84CC16', '#65A30D', '#BEF264'],
        ['#A3E635', '#7CB518', '#D9F99D'],
        ['#65C43E', '#4DA02E', '#A7F37A'],
      ];
  const [leafMain, leafShade, leafHi] = palettes[tint % palettes.length];
  const barkMain = isFar ? '#E2E8F0' : '#F8FAFC';
  const barkShade = isFar ? '#CBD5E1' : '#E2E8F0';
  const lenticel = isFar ? '#64748B' : '#334155';

  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(lean);

  // Slender pale silver-white birch trunk extending cleanly into crown
  ctx.fillStyle = barkMain;
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.42, -trunkH - 22 * scale);
  ctx.lineTo(trunkW * 0.42, -trunkH - 22 * scale);
  ctx.lineTo(trunkW * 0.64, 22);
  ctx.lineTo(-trunkW * 0.64, 22);
  ctx.closePath();
  ctx.fill();

  // Soft shaded right side of pale trunk
  ctx.fillStyle = barkShade;
  ctx.beginPath();
  ctx.moveTo(1.5 * scale, -trunkH - 22 * scale);
  ctx.lineTo(trunkW * 0.42, -trunkH - 22 * scale);
  ctx.lineTo(trunkW * 0.64, 22);
  ctx.lineTo(3 * scale, 22);
  ctx.closePath();
  ctx.fill();

  // Recognisable slender forked upper birch branches (filled polygons, zero strokes)
  ctx.fillStyle = barkMain;
  ctx.beginPath();
  ctx.moveTo(-3 * scale, -trunkH + 46 * scale);
  ctx.lineTo(-42 * scale, -trunkH - 24 * scale);
  ctx.lineTo(-34 * scale, -trunkH - 28 * scale);
  ctx.lineTo(2 * scale, -trunkH + 34 * scale);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = barkShade;
  ctx.beginPath();
  ctx.moveTo(2 * scale, -trunkH + 62 * scale);
  ctx.lineTo(38 * scale, -trunkH - 12 * scale);
  ctx.lineTo(31 * scale, -trunkH - 16 * scale);
  ctx.lineTo(-2 * scale, -trunkH + 50 * scale);
  ctx.closePath();
  ctx.fill();

  // Characteristic horizontal dark-slate birch bark lenticel dashes (pure fills)
  ctx.fillStyle = lenticel;
  const dashSpecs: readonly [number, number, number][] = [
    [-0.46, -24, 0.56],
    [0.06, -54, 0.42],
    [-0.42, -88, 0.52],
    [-0.08, -124, 0.48],
    [-0.38, -162, 0.44],
    [0.04, -196, 0.36],
  ];
  for (const [ox, dy, wf] of dashSpecs) {
    drawRoundedRect(ctx, ox * trunkW, dy * scale, trunkW * wf, 3.2 * scale, 1.5 * scale);
    ctx.fill();
  }

  // Graceful unified birch crown with airy clipped tonal shading
  const cy = -trunkH - 34 * scale;
  traceBirchCrownPath(ctx, cy, scale);
  ctx.fillStyle = leafMain;
  ctx.fill();

  ctx.save();
  traceBirchCrownPath(ctx, cy, scale);
  ctx.clip();

  // Soft lower-right shade crescent
  ctx.fillStyle = leafShade;
  ctx.beginPath();
  ctx.moveTo(-88 * scale, cy + 30 * scale);
  ctx.quadraticCurveTo(6 * scale, cy + 36 * scale, 40 * scale, cy - 26 * scale);
  ctx.quadraticCurveTo(64 * scale, cy - 78 * scale, 84 * scale, cy - 120 * scale);
  ctx.lineTo(94 * scale, cy + 72 * scale);
  ctx.lineTo(-94 * scale, cy + 72 * scale);
  ctx.closePath();
  ctx.fill();

  // Luminous upper-left sunlit birch highlight
  ctx.fillStyle = leafHi;
  ctx.beginPath();
  ctx.ellipse(-22 * scale, cy - 58 * scale, 48 * scale, 34 * scale, -0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawSunlitGladeSky(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null,
  stateForWeather?: ExplorationState
): void {
  const x0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const x1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const w = Math.max(0, x1 - x0);
  if (w <= 0) return;

  const light = getWindowLightingSpec(worldMinutes, weather);
  const isClearDay =
    (light.period === 'morning' || light.period === 'afternoon') && (!weather || weather === 'clear');

  // Sky bands synced to worldMinutes + weather (seamless to y = -2400)
  ctx.fillStyle = isClearDay ? '#7DD3FC' : light.skyTop;
  ctx.fillRect(x0, -2400, w, 1832);
  ctx.fillStyle = isClearDay ? '#BAE6FD' : light.skyUpperMid;
  ctx.fillRect(x0, -570, w, 222);
  ctx.fillStyle = isClearDay ? '#E0F2FE' : light.skyMid;
  ctx.fillRect(x0, -350, w, 192);
  ctx.fillStyle = isClearDay ? '#FEFCE8' : light.skyBottom;
  ctx.fillRect(x0, -160, w, 300);
  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, -640, 0);
  }

  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 44; i += 1) {
      const sx = ((i * 217 + 71) % starSpanX) - 240;
      if (sx < x0 - 10 || sx > x1 + 10) continue;
      const sy = i < 30 ? -760 + ((i * 89) % 290) : -1120 + (((i - 30) * 79) % 340);
      ctx.fillStyle = '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * (0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.6));
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.5 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun or Crescent Moon above Sunstone Knoll
  if (viewRight > 1580 && viewLeft < 2480) {
    if (light.showSun) {
      ctx.fillStyle = light.sunHaloColor;
      ctx.beginPath();
      ctx.arc(2040, -540, 118, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.period === 'afternoon' ? '#FEF9C3' : light.sunColor;
      ctx.beginPath();
      ctx.arc(2040, -540, 56, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.showMoon) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.beginPath();
      ctx.arc(2040, -540, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(2040, -540, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.skyTop;
      ctx.beginPath();
      ctx.arc(2056, -549, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rolling airy birch-meadow distant hills
  ctx.fillStyle = light.period === 'night' ? '#1E3A4C' : light.period === 'evening' ? '#6D8A74' : '#BBF7D0';
  ctx.beginPath();
  ctx.moveTo(x0, 60);
  for (let hx = Math.floor(x0 / 320) * 320; hx <= x1 + 320; hx += 320) {
    ctx.quadraticCurveTo(hx + 160, -250 - ((Math.abs(hx) * 7) % 58), hx + 320, -160);
  }
  ctx.lineTo(x1 + 320, 60);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = light.period === 'night' ? '#17303F' : light.period === 'evening' ? '#516E5D' : '#86EFAC';
  ctx.beginPath();
  ctx.moveTo(x0, 60);
  for (let hx = Math.floor(x0 / 260) * 260; hx <= x1 + 260; hx += 260) {
    ctx.quadraticCurveTo(hx + 130, -172 - ((Math.abs(hx) * 11) % 44), hx + 260, -104);
  }
  ctx.lineTo(x1 + 260, 60);
  ctx.closePath();
  ctx.fill();

  // Warm diagonal sunlit shafts (or soft cool moonlight beams at night)
  for (const beam of GLADE_SUNBEAMS) {
    if (beam.x + beam.bottomW < viewLeft || beam.x - beam.bottomW > viewRight) continue;
    const baseA = light.showMoon ? beam.alpha * 0.45 : beam.alpha;
    const pulse = baseA + Math.sin(frameCount * 0.025 + beam.x * 0.008) * 0.02;
    ctx.fillStyle = light.showMoon
      ? `rgba(186, 230, 253, ${pulse.toFixed(3)})`
      : `rgba(254, 249, 195, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(beam.x - beam.topW * 0.5 - 40, -760);
    ctx.lineTo(beam.x + beam.topW * 0.5 - 40, -760);
    ctx.lineTo(beam.x + beam.bottomW * 0.5 + 50, 40);
    ctx.lineTo(beam.x - beam.bottomW * 0.5 + 50, 40);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFallenBirchLogPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  leftGroundY: number,
  rightGroundY: number
): void {
  ctx.save();
  // Organic mossy meadow boulders cradling both ends of the fallen silver-birch trunk
  const leftBaseY = Math.max(solid.y + 24, leftGroundY + 8);
  const rightBaseY = Math.max(solid.y + 24, rightGroundY + 8);
  const drawCradleStone = (cx: number, groundY: number) => {
    const h = Math.max(18, groundY - (solid.y + 10));
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(cx - 26, groundY);
    ctx.quadraticCurveTo(cx - 24, solid.y + 10, cx - 10, solid.y + 10);
    ctx.lineTo(cx + 12, solid.y + 10);
    ctx.quadraticCurveTo(cx + 26, solid.y + 10, cx + 28, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(cx - 20, groundY);
    ctx.quadraticCurveTo(cx - 18, solid.y + 12, cx - 6, solid.y + 12);
    ctx.lineTo(cx + 4, solid.y + 12);
    ctx.lineTo(cx + 2, groundY);
    ctx.closePath();
    ctx.fill();
    if (h > 22) {
      ctx.fillStyle = '#65A30D';
      ctx.beginPath();
      ctx.ellipse(cx - 4, solid.y + 14, 15, 5, -0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawCradleStone(solid.x + 28, leftBaseY);
  drawCradleStone(solid.x + solid.width - 28, rightBaseY);

  // Pale fallen silver-birch log body
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, solid.x, solid.y + 4, solid.width, 22, 9);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, solid.x + 2, solid.y, solid.width - 4, 15, 7);
  ctx.fill();

  // Dark horizontal birch lenticels along log side (pure fills)
  ctx.fillStyle = '#475569';
  for (let bx = solid.x + 26; bx < solid.x + solid.width - 30; bx += 38) {
    drawRoundedRect(ctx, bx, solid.y + 7, 16, 3.5, 1.5);
    ctx.fill();
    drawRoundedRect(ctx, bx + 14, solid.y + 15, 12, 3, 1.5);
    ctx.fill();
  }

  // Cut end-grain ring
  ctx.fillStyle = '#E7C8A0';
  ctx.beginPath();
  ctx.ellipse(solid.x + 7, solid.y + 13, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C49A6C';
  ctx.beginPath();
  ctx.ellipse(solid.x + 7, solid.y + 13, 2.8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft spring-moss patches flush with walkable top
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.ellipse(solid.x + solid.width * 0.3, solid.y + 2, 28, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(solid.x + solid.width * 0.72, solid.y + 2, 24, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSunstoneCairnLandmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  ctx.translate(cx, baseY);

  if (highlighted) {
    const pulse = 0.34 + Math.sin(frameCount * 0.12) * 0.12;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -68, 58, 76, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun-warmed standing meadow stone ring base
  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, -46, -24, 92, 26, 12);
  ctx.fill();
  ctx.fillStyle = '#F1F5F9';
  drawRoundedRect(ctx, -40, -24, 72, 16, 8);
  ctx.fill();

  // Stacked pale limestone cairn tiers
  ctx.fillStyle = '#94A3B8';
  drawRoundedRect(ctx, -30, -68, 60, 48, 13);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  drawRoundedRect(ctx, -28, -68, 46, 44, 12);
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  drawRoundedRect(ctx, -20, -106, 40, 42, 11);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, -18, -106, 30, 38, 10);
  ctx.fill();

  // Warm golden sun-disc cap inlaid into the summit stone
  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.arc(0, -86, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(-2, -88, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Bright meadow moss cushions on lower stones
  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.ellipse(-26, -22, 16, 6, -0.1, 0, Math.PI * 2);
  ctx.ellipse(22, -66, 14, 5, 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSchoolBorderWoodlandGate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  ctx.translate(cx, baseY);

  if (highlighted) {
    const pulse = 0.34 + Math.sin(frameCount * 0.12) * 0.12;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    drawRoundedRect(ctx, -82, -214, 164, 216, 18);
    ctx.fill();
  }

  // Subtle distant red-brick school gable silhouette beyond the open gate
  ctx.fillStyle = '#C97B6E';
  drawRoundedRect(ctx, -44, -158, 88, 158, 4);
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(-48, -156);
  ctx.lineTo(0, -188);
  ctx.lineTo(48, -156);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E0F2FE';
  drawRoundedRect(ctx, -28, -134, 18, 28, 3);
  ctx.fill();
  drawRoundedRect(ctx, 10, -134, 18, 28, 3);
  ctx.fill();

  // Open paved path glow through the gate
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -40, -14, 80, 18, 4);
  ctx.fill();

  // Flanking COLOURS High red-brick gate pillars (strictly lineless)
  ctx.fillStyle = '#9A3F32';
  drawRoundedRect(ctx, -74, -172, 34, 174, 5);
  ctx.fill();
  drawRoundedRect(ctx, 40, -172, 34, 174, 5);
  ctx.fill();
  ctx.fillStyle = '#B45348';
  drawRoundedRect(ctx, -74, -172, 22, 174, 4);
  ctx.fill();
  drawRoundedRect(ctx, 40, -172, 22, 174, 4);
  ctx.fill();

  // Cream stone pillar caps
  ctx.fillStyle = '#E2E8F0';
  drawRoundedRect(ctx, -78, -184, 42, 14, 4);
  ctx.fill();
  drawRoundedRect(ctx, 36, -184, 42, 14, 4);
  ctx.fill();

  // Overhead campus-to-woodland sign lintel
  ctx.fillStyle = '#1E293B';
  drawRoundedRect(ctx, -72, -214, 144, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#2563EB';
  drawRoundedRect(ctx, -68, -210, 136, 9, 4);
  ctx.fill();

  ctx.fillStyle = '#FAF6EC';
  ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('COLOURS HIGH', 0, -195);
  ctx.fillStyle = '#BFDBFE';
  ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('REAR BRICK YARD →', 0, -185);

  ctx.restore();
}

export function drawForestSunlitGladeEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. Time-of-Day Glade Sky, Distant Meadow Hills & Beams
  drawSunlitGladeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state
  );

  // 2. Far-layer slender silver-birch groves
  for (const tree of GLADE_BIRCH_TREES) {
    if (tree.layer !== 'far') continue;
    const baseY = getFloorYAt(area, tree.x);
    drawBirchTree(ctx, tree.x, baseY + 10, tree.scale, tree.tint, tree.lean, true, viewLeft, viewRight);
  }

  // 3. Mid-layer tall silver-birch trees
  for (const tree of GLADE_BIRCH_TREES) {
    if (tree.layer !== 'mid') continue;
    const baseY = getFloorYAt(area, tree.x);
    drawBirchTree(ctx, tree.x, baseY + 10, tree.scale, tree.tint, tree.lean, false, viewLeft, viewRight);
  }

  // 4. Open Golden-Green Meadow Ground Band synced 1:1 with getFloorYAt
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#84CC16',
    turfMid: '#4D7C0F',
    trailDirt: '#C28B54',
    trailDirtShade: '#9A6738',
    subsoil: '#78502C',
    deepEarth: '#4A311B',
  });

  // 5. Landmarks & Transitions
  // 5a. West Return Archway to Deep Woodland Clearing (x = 180)
  if (viewRight > 50 && viewLeft < 310) {
    drawTrailArchway(
      ctx,
      180,
      getFloorYAt(area, 180),
      'DEEP WOODS',
      '← HEARTWOOD',
      '#15803D',
      state.nearbyInteractableId === 'glade_return_deep_woods',
      frameCount
    );
  }

  // 5b. North Ridge Switchback Archway to Pine Ridge Overlook (x = 1820)
  if (viewRight > 1690 && viewLeft < 1950) {
    drawTrailArchway(
      ctx,
      1820,
      getFloorYAt(area, 1820),
      'PINE RIDGE',
      'SWITCHBACK ↑',
      '#0F766E',
      state.nearbyInteractableId === 'glade_to_pine_ridge',
      frameCount
    );
  }

  // 5c. Sunstone Meadow Cairn Landmark (x = 2010 — clear of Sunstone Knoll boulder shelf)
  if (viewRight > 1900 && viewLeft < 2120) {
    drawSunstoneCairnLandmark(
      ctx,
      2010,
      getFloorYAt(area, 2010),
      state.nearbyInteractableId === 'glade_sunstone_cairn',
      frameCount
    );
  }

  // 5d. East COLOURS High Rear Woodland Gate (x = 3220)
  if (viewRight > 3080 && viewLeft < 3360) {
    drawSchoolBorderWoodlandGate(
      ctx,
      3220,
      getFloorYAt(area, 3220),
      state.nearbyInteractableId === 'glade_to_school_grounds',
      frameCount
    );
  }

  // 6. Playable Multi-Tier Meadow Platforms (boulders, fallen silver-birch logs, birch canopy boughs)
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.includes('birch_log')) {
      const leftGroundY = getFloorYAt(area, solid.x + 24);
      const rightGroundY = getFloorYAt(area, solid.x + solid.width - 24);
      drawFallenBirchLogPlatform(ctx, solid, leftGroundY, rightGroundY);
    } else if (solid.id.includes('boulder') || solid.id.includes('sunstone')) {
      const groundY = getFloorYAt(area, solid.x + solid.width * 0.5);
      drawMossyBoulderPlatform(ctx, solid, groundY);
    } else {
      // Bright sunlit birch canopy bough (pale timber underside + bright lime foliage cap)
      ctx.save();
      ctx.fillStyle = '#CBD5E1';
      drawRoundedRect(ctx, solid.x + 4, solid.y + 8, solid.width - 8, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#65A30D';
      drawRoundedRect(ctx, solid.x, solid.y + 2, solid.width, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#A3E635';
      drawRoundedRect(ctx, solid.x + 8, solid.y, solid.width - 16, 6, 3);
      ctx.fill();
      ctx.restore();
    }
  }

  // 7. Ground Ferns & Sunlit Wildflowers
  for (const fern of GLADE_FERNS) {
    drawFernClump(ctx, fern.x, getFloorYAt(area, fern.x), fern.scale, fern.tint, fern.shade, viewLeft, viewRight);
  }
  for (const fl of GLADE_FLOWERS) {
    drawWildflower(ctx, fl.x, getFloorYAt(area, fl.x), fl.color, fl.height, frameCount, viewLeft, viewRight);
  }

  ctx.restore();
}

// ============================================================================
// 6. PINE RIDGE OVERLOOK (`forest_pine_ridge`) — UPDATE 1D
// Elevated, rugged highland granite ridge with cool alpine-spruce silhouettes,
// panoramic distant valley vista, stepped stone crags, and Summit Survey Cairn.
// ============================================================================

interface RidgePineSpec {
  x: number;
  scale: number;
  layer: 'far' | 'mid';
  tint: number;
}

const RIDGE_PINES: readonly RidgePineSpec[] = [
  { x: 110, scale: 1.24, layer: 'far', tint: 0 },
  { x: 310, scale: 1.38, layer: 'mid', tint: 1 },
  { x: 540, scale: 1.28, layer: 'far', tint: 2 },
  { x: 790, scale: 1.46, layer: 'mid', tint: 0 },
  { x: 1060, scale: 1.32, layer: 'far', tint: 1 },
  { x: 1240, scale: 1.48, layer: 'mid', tint: 2 },
  { x: 1510, scale: 1.26, layer: 'far', tint: 0 },
  { x: 1740, scale: 1.42, layer: 'mid', tint: 1 },
  { x: 2040, scale: 1.34, layer: 'far', tint: 2 },
  { x: 2660, scale: 1.44, layer: 'mid', tint: 0 },
  { x: 2920, scale: 1.32, layer: 'far', tint: 1 },
  { x: 3160, scale: 1.48, layer: 'mid', tint: 2 },
  { x: 3420, scale: 1.28, layer: 'far', tint: 0 },
  { x: 3690, scale: 1.38, layer: 'mid', tint: 1 },
];

const RIDGE_FERNS: readonly FernSpec[] = [
  { x: 135, scale: 0.94, tint: '#16A34A', shade: '#14532D' },
  { x: 410, scale: 1.0, tint: '#22C55E', shade: '#15803D' },
  { x: 750, scale: 0.92, tint: '#16A34A', shade: '#14532D' },
  { x: 1160, scale: 1.02, tint: '#22C55E', shade: '#15803D' },
  { x: 1470, scale: 0.96, tint: '#16A34A', shade: '#14532D' },
  { x: 1840, scale: 0.92, tint: '#22C55E', shade: '#15803D' },
  { x: 2210, scale: 0.88, tint: '#16A34A', shade: '#14532D' },
  { x: 2640, scale: 0.94, tint: '#22C55E', shade: '#15803D' },
  { x: 3060, scale: 1.0, tint: '#16A34A', shade: '#14532D' },
  { x: 3490, scale: 0.95, tint: '#22C55E', shade: '#15803D' },
];

const RIDGE_FOREGROUND_ROCKS: readonly { x: number; scale: number; side: number }[] = [
  { x: 460, scale: 1.0, side: 1 },
  { x: 1380, scale: 1.08, side: -1 },
  { x: 2320, scale: 0.92, side: 1 },
  { x: 3240, scale: 1.04, side: -1 },
];

function drawRidgePineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  tint: number,
  isFar: boolean,
  viewLeft: number,
  viewRight: number
): void {
  const halfSpan = 88 * scale;
  if (x + halfSpan < viewLeft || x - halfSpan > viewRight) return;

  // Cool alpine blue-spruce 3-tone palette (distinctly cooler & taller/narrower than valley pines)
  const palettes: readonly [string, string, string][] = isFar
    ? [
        ['#2D6B68', '#225351', '#3E8480'],
        ['#34746B', '#275B54', '#468E84'],
        ['#276063', '#1E4A4D', '#37777A'],
      ]
    : [
        ['#0F766E', '#115E59', '#14B8A6'],
        ['#166534', '#14532D', '#22C55E'],
        ['#155E75', '#164E63', '#0EA5E9'],
      ];
  const [folMain, folShade, folLit] = palettes[tint % palettes.length];
  const trunkW = 18 * scale;
  const trunkH = 148 * scale;

  ctx.save();
  ctx.translate(x, baseY);

  // Sturdy mountain-spruce trunk extending cleanly behind the lower canopy tier
  ctx.fillStyle = isFar ? '#475569' : '#574336';
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.42, -trunkH - 28 * scale);
  ctx.lineTo(trunkW * 0.42, -trunkH - 28 * scale);
  ctx.lineTo(trunkW * 0.65, 24);
  ctx.lineTo(-trunkW * 0.65, 24);
  ctx.closePath();
  ctx.fill();

  // Three overlapping narrower alpine pine tiers (zero internal gaps, zero strokes)
  const tiers: readonly [number, number, number][] = [
    [-112 * scale, 78 * scale, 118 * scale],
    [-196 * scale, 64 * scale, 110 * scale],
    [-274 * scale, 48 * scale, 102 * scale],
  ];
  for (const [ty, w, h] of tiers) {
    ctx.fillStyle = folMain;
    ctx.beginPath();
    ctx.moveTo(0, ty - h);
    ctx.lineTo(w, ty);
    ctx.quadraticCurveTo(0, ty + 14 * scale, -w, ty);
    ctx.closePath();
    ctx.fill();

    // Soft left sunlit facet & right shaded facet
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, ty - h);
    ctx.lineTo(w, ty);
    ctx.quadraticCurveTo(0, ty + 14 * scale, -w, ty);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = folShade;
    ctx.fillRect(2 * scale, ty - h - 4, w + 8, h + 24 * scale);

    ctx.fillStyle = folLit;
    ctx.beginPath();
    ctx.moveTo(0, ty - h - 2);
    ctx.lineTo(-w * 0.16, ty + 16 * scale);
    ctx.lineTo(-w - 6, ty + 16 * scale);
    ctx.lineTo(-w - 6, ty - h - 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPineRidgeSky(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  frameCount: number,
  viewLeft: number,
  viewRight: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null,
  stateForWeather?: ExplorationState
): void {
  const x0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const x1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const w = Math.max(0, x1 - x0);
  if (w <= 0) return;

  const light = getWindowLightingSpec(worldMinutes, weather);
  const isClearDay =
    (light.period === 'morning' || light.period === 'afternoon') && (!weather || weather === 'clear');

  // High-altitude alpine sky bands synced to worldMinutes + weather (seamless to y = -2400)
  ctx.fillStyle = isClearDay ? '#38BDF8' : light.skyTop;
  ctx.fillRect(x0, -2400, w, 1662);
  ctx.fillStyle = isClearDay ? '#7DD3FC' : light.skyUpperMid;
  ctx.fillRect(x0, -740, w, 252);
  ctx.fillStyle = isClearDay ? '#BAE6FD' : light.skyMid;
  ctx.fillRect(x0, -490, w, 232);
  ctx.fillStyle = isClearDay ? '#E2E8F0' : light.skyBottom;
  ctx.fillRect(x0, -260, w, 460);
  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, -760, 0);
  }

  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 48; i += 1) {
      const sx = ((i * 213 + 77) % starSpanX) - 240;
      if (sx < x0 - 10 || sx > x1 + 10) continue;
      const sy = i < 34 ? -960 + ((i * 97) % 340) : -1340 + (((i - 34) * 89) % 360);
      ctx.fillStyle = '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * (0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.9));
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.6 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Slow high-altitude drifting mountain clouds
  const drift = (frameCount * 0.16) % 900;
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha * 0.8;
  for (let cx = -300; cx < worldW + 400; cx += 540) {
    const px = cx + drift * 0.35;
    if (px + 180 < viewLeft || px - 180 > viewRight) continue;
    const py = -640 - ((Math.abs(cx) * 5) % 90);
    ctx.beginPath();
    ctx.ellipse(px, py, 92, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(px - 44, py + 8, 56, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(px + 48, py + 6, 60, 19, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Panoramic distant mountain range far across the valley
  ctx.fillStyle = light.period === 'night' ? '#334155' : '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(x0, 140);
  for (let px = Math.floor(x0 / 420) * 420; px <= x1 + 420; px += 420) {
    const peakY = -430 - ((Math.abs(px) * 13) % 110);
    ctx.lineTo(px + 210, peakY);
    ctx.lineTo(px + 420, -280);
  }
  ctx.lineTo(x1 + 420, 140);
  ctx.closePath();
  ctx.fill();

  // Sweeping misty woodland valley canopy far below the ridge overlook
  ctx.fillStyle = '#64958A';
  ctx.beginPath();
  ctx.moveTo(x0, 140);
  for (let hx = Math.floor(x0 / 320) * 320; hx <= x1 + 320; hx += 320) {
    ctx.quadraticCurveTo(hx + 160, -260 - ((Math.abs(hx) * 7) % 62), hx + 320, -188);
  }
  ctx.lineTo(x1 + 320, 140);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3B6E61';
  ctx.beginPath();
  ctx.moveTo(x0, 140);
  for (let hx = Math.floor(x0 / 260) * 260; hx <= x1 + 260; hx += 260) {
    ctx.quadraticCurveTo(hx + 130, -182 - ((Math.abs(hx) * 11) % 48), hx + 260, -120);
  }
  ctx.lineTo(x1 + 260, 140);
  ctx.closePath();
  ctx.fill();
}

function drawGraniteOutcropPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider,
  groundY: number
): void {
  ctx.save();
  const baseH = Math.max(28, groundY - solid.y + 16);
  // Angular faceted alpine granite pillar connecting into ridge slope
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, solid.x + 6, solid.y + 6, solid.width - 12, baseH, 10);
  ctx.fill();
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, solid.x + 2, solid.y + 4, solid.width - 16, Math.min(baseH, 46), 9);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  drawRoundedRect(ctx, solid.x + 4, solid.y + 4, solid.width * 0.56, 18, 6);
  ctx.fill();
  // Crisp mossy alpine cap flush with landing surface
  ctx.fillStyle = '#15803D';
  drawRoundedRect(ctx, solid.x, solid.y, solid.width, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  drawRoundedRect(ctx, solid.x + 10, solid.y + 1, solid.width * 0.52, 4.5, 2);
  ctx.fill();
  ctx.restore();
}

function drawSummitOverlookLandmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  ctx.translate(cx, baseY);

  // Wide scenic timber lookout railing framing the panoramic valley view (x = cx-210..cx+210)
  ctx.fillStyle = '#5C3418';
  for (const px of [-200, -120, -40, 40, 120, 200]) {
    drawRoundedRect(ctx, px - 6, -68, 12, 72, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#7C4823';
  drawRoundedRect(ctx, -210, -68, 420, 12, 4);
  ctx.fill();
  drawRoundedRect(ctx, -206, -38, 412, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#A16207';
  drawRoundedRect(ctx, -208, -68, 416, 4.5, 2);
  ctx.fill();

  if (highlighted) {
    const pulse = 0.34 + Math.sin(frameCount * 0.12) * 0.12;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -76, 62, 82, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stacked granite Survey Cairn at summit center
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, -44, -30, 88, 32, 12);
  ctx.fill();
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -40, -30, 68, 24, 10);
  ctx.fill();

  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -30, -76, 60, 50, 12);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  drawRoundedRect(ctx, -28, -76, 46, 44, 10);
  ctx.fill();

  ctx.fillStyle = '#64748B';
  drawRoundedRect(ctx, -18, -114, 36, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  drawRoundedRect(ctx, -16, -114, 26, 36, 9);
  ctx.fill();

  // Warm brass ridge-compass survey plaque mounted on top stone
  ctx.fillStyle = '#D97706';
  drawRoundedRect(ctx, -14, -122, 28, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, -96, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F766E';
  ctx.beginPath();
  ctx.arc(0, -96, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawForestPineRidgeEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();

  // 1. High-Altitude Time-of-Day Sky, Drifting Clouds & Panoramic Distant Forest Valley
  drawPineRidgeSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state
  );

  // 2. Far-layer alpine blue-spruce trees
  for (const pine of RIDGE_PINES) {
    if (pine.layer !== 'far') continue;
    const baseY = getFloorYAt(area, pine.x);
    drawRidgePineTree(ctx, pine.x, baseY + 14, pine.scale, pine.tint, true, viewLeft, viewRight);
  }

  // 3. Mid-layer rugged ridge pines
  for (const pine of RIDGE_PINES) {
    if (pine.layer !== 'mid') continue;
    const baseY = getFloorYAt(area, pine.x);
    drawRidgePineTree(ctx, pine.x, baseY + 14, pine.scale, pine.tint, false, viewLeft, viewRight);
  }

  // 4. Rugged Granite & Pine-Turf Ground Band synced 1:1 with getFloorYAt
  drawTerrainGroundBand(ctx, area, viewLeft, viewRight, {
    turfTop: '#22C55E',
    turfMid: '#15803D',
    trailDirt: '#64748B',
    trailDirtShade: '#475569',
    subsoil: '#334155',
    deepEarth: '#1E293B',
  });

  // 5. Landmarks & Transitions
  // 5a. West Descent Archway back to Deep Woodland Clearing (x = 180)
  if (viewRight > 50 && viewLeft < 310) {
    drawTrailArchway(
      ctx,
      180,
      getFloorYAt(area, 180),
      'DEEP WOODS',
      '← DESCENT',
      '#15803D',
      state.nearbyInteractableId === 'pine_ridge_return_deep_woods',
      frameCount
    );
  }

  // 5b. Pine Ridge Summit Overlook Deck & Survey Cairn (x = 2420, y = -288)
  if (viewRight > 2140 && viewLeft < 2700) {
    drawSummitOverlookLandmark(
      ctx,
      2420,
      getFloorYAt(area, 2420),
      state.nearbyInteractableId === 'pine_ridge_summit_cairn',
      frameCount
    );
  }

  // 5c. East Descent Archway down to Sunlit Birch Glade (x = 3620, y = -132)
  if (viewRight > 3490 && viewLeft < 3750) {
    drawTrailArchway(
      ctx,
      3620,
      getFloorYAt(area, 3620),
      'BIRCH GLADE',
      'DESCENT →',
      '#CA8A04',
      state.nearbyInteractableId === 'pine_ridge_to_birch_glade',
      frameCount
    );
  }

  // 6. Playable Multi-Tier Climbing Routes (granite outcrops, fallen alpine log, highland pine shelves)
  for (const solid of area.solids) {
    if (solid.type !== 'platform') continue;
    if (solid.x + solid.width < viewLeft - 60 || solid.x > viewRight + 60) continue;

    if (solid.id.includes('log_bridge')) {
      const leftGroundY = getFloorYAt(area, solid.x + 24);
      const rightGroundY = getFloorYAt(area, solid.x + solid.width - 24);
      drawFallenCedarTrunkPlatform(ctx, solid, leftGroundY, rightGroundY);
    } else if (solid.id.includes('rock') || solid.id.includes('crag') || solid.id.includes('outcrop') || solid.id.includes('cliff')) {
      const groundY = getFloorYAt(area, solid.x + solid.width * 0.5);
      drawGraniteOutcropPlatform(ctx, solid, groundY);
    } else {
      // Highland spruce canopy shelf (cool pine greens + rugged timber base)
      ctx.save();
      ctx.fillStyle = '#47362A';
      drawRoundedRect(ctx, solid.x + 4, solid.y + 8, solid.width - 8, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#115E59';
      drawRoundedRect(ctx, solid.x, solid.y + 2, solid.width, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#14B8A6';
      drawRoundedRect(ctx, solid.x + 10, solid.y, solid.width - 20, 5, 2.5);
      ctx.fill();
      ctx.restore();
    }
  }

  // 7. Hardy Mountain Ferns
  for (const fern of RIDGE_FERNS) {
    drawFernClump(ctx, fern.x, getFloorYAt(area, fern.x), fern.scale, fern.tint, fern.shade, viewLeft, viewRight);
  }

  ctx.restore();
}

// ============================================================================
// 7. SUBTLE FOREGROUND WOODLAND FRAMING (DEEP WOODS, HOLLOW, GLADE & RIDGE)
// Drawn after characters strictly along low-ground edge / top cavern rim so it
// never obscures gameplay readability while adding genuine foreground depth.
// ============================================================================

export function drawForestForegroundOverlay(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area } = state;
  ctx.save();

  if (area.theme === 'forest_deep_woods') {
    // Low translucent foreground fern silhouettes along the lower earth edge only
    ctx.globalAlpha = 0.42;
    for (const fg of DEEP_WOODS_FOREGROUND_FRONDS) {
      if (fg.x + 120 < viewLeft || fg.x - 120 > viewRight) continue;
      const gy = getFloorYAt(area, fg.x) + 46;
      ctx.fillStyle = '#0D3B26';
      ctx.beginPath();
      ctx.ellipse(fg.x, gy, 56 * fg.scale, 22 * fg.scale, fg.side * -0.18, 0, Math.PI * 2);
      ctx.ellipse(fg.x + fg.side * 34 * fg.scale, gy + 6, 44 * fg.scale, 18 * fg.scale, fg.side * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (area.theme === 'forest_hollow_grotto') {
    // Soft shadowed foreground root-rim silhouettes strictly along the very top cavern edge
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = '#0E1713';
    for (let rx = 140; rx < area.worldWidth; rx += 360) {
      if (rx + 180 < viewLeft || rx - 180 > viewRight) continue;
      ctx.beginPath();
      ctx.moveTo(rx - 95, -490);
      ctx.quadraticCurveTo(rx, -418, rx + 95, -490);
      ctx.closePath();
      ctx.fill();
    }
  } else if (area.theme === 'forest_sunlit_glade') {
    // Warm sunlit grass/meadow silhouette tufts strictly below walkable ground
    ctx.globalAlpha = 0.34;
    for (const fg of GLADE_FOREGROUND_FRONDS) {
      if (fg.x + 120 < viewLeft || fg.x - 120 > viewRight) continue;
      const gy = getFloorYAt(area, fg.x) + 48;
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.ellipse(fg.x, gy, 52 * fg.scale, 20 * fg.scale, fg.side * -0.14, 0, Math.PI * 2);
      ctx.ellipse(fg.x + fg.side * 32 * fg.scale, gy + 5, 40 * fg.scale, 16 * fg.scale, fg.side * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (area.theme === 'forest_pine_ridge') {
    // Rugged dark granite foreground silhouette wedges strictly below walkable slope
    ctx.globalAlpha = 0.44;
    for (const fg of RIDGE_FOREGROUND_ROCKS) {
      if (fg.x + 140 < viewLeft || fg.x - 140 > viewRight) continue;
      const gy = getFloorYAt(area, fg.x) + 52;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(fg.x - 62 * fg.scale, gy + 36);
      ctx.lineTo(fg.x - 16 * fg.scale, gy - 12 * fg.scale);
      ctx.lineTo(fg.x + 38 * fg.scale, gy - 4 * fg.scale);
      ctx.lineTo(fg.x + 70 * fg.scale, gy + 36);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

