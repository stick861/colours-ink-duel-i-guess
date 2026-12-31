import type { ArenaWeather } from '../engine/types';
import {
  drawExplorationSkyWeatherClouds,
  getExplorationOutdoorWeather,
} from './explorationWeatherRenderer';
import { drawDaylightWindow } from './houseRenderer';
import { DEFAULT_WORLD_MINUTES, getWindowLightingSpec } from './worldTime';
import { ExplorationState } from './types';

// ============================================================================
// SHARED EXTERIOR SKY, CLOUDS, TREES & FENCE HELPERS
// (Frustum-culled & zero per-frame gradient allocations for locked 60fps)
// ============================================================================

export function drawSunnySuburbanSky(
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

  // Crisp cel-shaded 4-band time-of-day sky synced to worldMinutes.
  // Zenith band extends seamlessly to y = -2400 so high jumps and tall aspect ratios
  // never expose an upper edge while keeping horizon bands & scenery anchored in world space.
  ctx.fillStyle = light.skyTop;
  ctx.fillRect(x0, -2400, w, 1962);
  ctx.fillStyle = light.skyUpperMid;
  ctx.fillRect(x0, -440, w, 142);
  ctx.fillStyle = light.skyMid;
  ctx.fillRect(x0, -300, w, 142);
  ctx.fillStyle = light.skyBottom;
  ctx.fillRect(x0, -160, w, 240);

  // Twinkling flat-fill stars across dusk & night sky (including high zenith altitudes for tall viewports & jumps)
  if (light.starAlpha > 0.05) {
    ctx.save();
    const starSpanX = Math.max(1400, worldW + 480);
    for (let i = 0; i < 52; i += 1) {
      const sx = ((i * 211 + 83) % starSpanX) - 240;
      if (sx < x0 - 12 || sx > x1 + 12) continue;
      const sy = i < 36 ? -595 + ((i * 97) % 285) : -980 + (((i - 36) * 83) % 360);
      const twinkle = 0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.9);
      ctx.fillStyle = i % 5 === 0 ? '#FDE68A' : '#FEFCE8';
      ctx.globalAlpha = light.starAlpha * twinkle;
      const r = i % 4 === 0 ? 2.5 : 1.65;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun (morning/afternoon/sunset) OR lineless Crescent Moon (dusk/night)
  const celestialX = worldW * 0.78;
  const celestialY = light.showMoon ? -462 : light.period === 'evening' ? -338 : -442;
  if (celestialX + 120 > viewLeft && celestialX - 120 < viewRight) {
    if (light.showSun) {
      ctx.fillStyle = light.sunHaloColor;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.sunColor;
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.showMoon) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 30, 0, Math.PI * 2);
      ctx.fill();
      // Cutout crescent matching upper sky band
      ctx.fillStyle = light.skyTop;
      ctx.beginPath();
      ctx.arc(celestialX + 13, celestialY - 7, 25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft slowly drifting comic clouds (tinted for time of day)
  const drift = (frameCount * 0.08) % (worldW + 600);
  const clouds: [number, number, number][] = [
    [260, -455, 1.0],
    [880, -420, 0.85],
    [1540, -468, 1.15],
    [2240, -418, 0.9],
    [2760, -460, 1.0],
  ];
  ctx.save();
  ctx.fillStyle = light.cloudColor;
  ctx.globalAlpha = light.cloudAlpha;
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + drift) % (worldW + 400)) - 200;
    if (x + 90 * s < viewLeft || x - 90 * s > viewRight) continue;
    ctx.beginPath();
    ctx.ellipse(x, cy, 46 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 28 * s, cy + 6 * s, 28 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 30 * s, cy + 5 * s, 30 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (stateForWeather) {
    drawExplorationSkyWeatherClouds(ctx, stateForWeather, viewLeft, viewRight, -560, 0);
  }

  // Distant rolling hills behind fences/houses (harmonised with time of day)
  ctx.fillStyle = light.hillColor;
  ctx.beginPath();
  ctx.moveTo(x0, 0);
  const firstHill = Math.floor(x0 / 380) * 380;
  for (let hx = firstHill; hx <= x1 + 380; hx += 380) {
    ctx.quadraticCurveTo(hx + 190, -148, hx + 380, -44);
  }
  ctx.lineTo(x1, 40);
  ctx.lineTo(x0, 40);
  ctx.closePath();
  ctx.fill();
}

export function drawWoodenFenceBand(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  height: number,
  viewLeft: number,
  viewRight: number
): void {
  const visStart = Math.max(startX, Math.floor(viewLeft / 28) * 28);
  const visEnd = Math.min(endX, viewRight + 28);
  if (visEnd <= visStart) return;

  ctx.save();
  // Horizontal rails
  ctx.fillStyle = '#8C5227';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.6;
  ctx.fillRect(visStart, -height + 26, visEnd - visStart, 12);
  ctx.fillRect(visStart, -38, visEnd - visStart, 12);

  // Pickets (only visible ones)
  for (let fx = visStart; fx < visEnd; fx += 28) {
    const pw = Math.min(24, endX - fx);
    if (pw <= 2) break;
    ctx.fillStyle = fx % 56 === 0 ? '#B47B46' : '#A86D3A';
    ctx.beginPath();
    ctx.moveTo(fx, 0);
    ctx.lineTo(fx, -height + 12);
    ctx.lineTo(fx + pw * 0.5, -height);
    ctx.lineTo(fx + pw, -height + 12);
    ctx.lineTo(fx + pw, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawLeafyTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  scale: number,
  foliageA: string,
  foliageB: string,
  viewLeft: number,
  viewRight: number
): void {
  if (x + 150 * scale < viewLeft || x - 150 * scale > viewRight) return;
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.8;
  ctx.fillStyle = '#6E4121';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-13, -184);
  ctx.lineTo(13, -184);
  ctx.lineTo(22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = foliageB;
  ctx.beginPath();
  ctx.arc(-52, -210, 56, 0, Math.PI * 2);
  ctx.arc(54, -206, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = foliageA;
  ctx.beginPath();
  ctx.arc(0, -248, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDistantConiferForest(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  viewLeft: number,
  viewRight: number
): void {
  if (endX + 120 < viewLeft || startX - 120 > viewRight) return;
  ctx.save();
  for (let fx = startX; fx <= endX; fx += 68) {
    if (fx + 70 < viewLeft || fx - 70 > viewRight) continue;
    const h = 148 + ((Math.abs(fx * 17) % 5) * 18);
    const col = fx % 136 === 0 ? '#15803D' : '#166534';
    // Trunk
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(fx - 7, -44, 14, 44);
    // Layered lineless pine triangles matching the northwest Forest on the official COLOURS map
    ctx.fillStyle = col;
    for (let tier = 0; tier < 3; tier += 1) {
      const ty = -40 - tier * (h * 0.25);
      const halfW = 36 - tier * 7;
      ctx.beginPath();
      ctx.moveTo(fx, ty - h * 0.34);
      ctx.lineTo(fx + halfW, ty);
      ctx.lineTo(fx - halfW, ty);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawHighlightFrame(
  ctx: CanvasRenderingContext2D,
  frameCount: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  // Update 2D.9 (C1): Strictly lineless flat-fill golden highlight glow (zero strokeRect)
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
  const outerAlpha = (0.14 + pulse * 0.12).toFixed(3);
  const rimAlpha = (0.34 + pulse * 0.24).toFixed(3);
  const t = 5;
  ctx.save();
  ctx.fillStyle = `rgba(254, 240, 138, ${outerAlpha})`;
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 12);
  ctx.fill();
  ctx.fillStyle = `rgba(250, 204, 21, ${rimAlpha})`;
  ctx.fillRect(x, y, w, t);
  ctx.fillRect(x, y + h - t, w, t);
  ctx.fillRect(x, y + t, t, Math.max(0, h - t * 2));
  ctx.fillRect(x + w - t, y + t, t, Math.max(0, h - t * 2));
  ctx.restore();
}

export function drawGreensHatchbackCar(
  ctx: CanvasRenderingContext2D,
  originX: number,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawHighlightFrame(ctx, frameCount, originX - 10, -134, 344, 136);
  }
  ctx.translate(originX, 0);
  ctx.fillStyle = '#22C55E';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(4, -68, 316, 48, [16, 22, 8, 8]);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(52, -68);
  ctx.lineTo(84, -122);
  ctx.lineTo(228, -122);
  ctx.lineTo(266, -68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(68, -72);
  ctx.lineTo(92, -112);
  ctx.lineTo(154, -112);
  ctx.lineTo(154, -72);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(166, -72);
  ctx.lineTo(166, -112);
  ctx.lineTo(220, -112);
  ctx.lineTo(248, -72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(306, -54, 14, 16);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(4, -54, 12, 16);
  for (const wx of [70, 250]) {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(wx, -22, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(wx, -22, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// 1. FRONT PORCH, LAWN, DRIVEWAY & STREET CURB (`greens_front_yard`)
// ============================================================================

export function drawGreensFrontYardEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Time-of-Day & Weather Sky + Hills
  const outdoorWeather = getExplorationOutdoorWeather(state);
  drawSunnySuburbanSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    outdoorWeather,
    state
  );

  // Distant northwest Conifer Forest silhouette (from the official COLOURS map)
  drawDistantConiferForest(ctx, -220, 260, viewLeft, viewRight);

  // Background leafy neighbourhood trees
  drawLeafyTree(ctx, 1080, 1.05, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 2720, 0.95, '#4ADE80', '#16A34A', viewLeft, viewRight);

  // Wooden side fence across front garden gap & far curb
  drawWoodenFenceBand(ctx, 790, 1520, 118, viewLeft, viewRight);
  drawWoodenFenceBand(ctx, 2530, 2960, 118, viewLeft, viewRight);

  // 2. GREEN'S HOUSE FRONT EXTERIOR FACADE (x = 48..850)
  if (viewLeft < 880 && viewRight > 0) {
    ctx.save();
    ctx.fillStyle = '#EBD3B0';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(48, -460, 770, 460);

    // Horizontal clapboard siding lines
    ctx.strokeStyle = 'rgba(93, 51, 24, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sy = -440; sy < -20; sy += 24) {
      ctx.moveTo(52, sy);
      ctx.lineTo(814, sy);
    }
    ctx.stroke();

    // Brick foundation strip at ground level
    ctx.fillStyle = '#9A4834';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3;
    ctx.fillRect(48, -26, 770, 26);

    // Sloped terracotta gable roof
    ctx.fillStyle = '#7C3222';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(16, -450);
    ctx.lineTo(433, -594);
    ctx.lineTo(850, -450);
    ctx.closePath();
    ctx.fill();
    // Chimney stack
    ctx.fillStyle = '#8B3A2B';
    ctx.lineWidth = 3.5;
    ctx.fillRect(674, -578, 56, 86);
    ctx.fillRect(666, -586, 72, 12);

    // Upstairs bedroom windows on facade (warm lit glow at evening/night/bad weather)
    drawDaylightWindow(ctx, 134, -412, 132, 108, 'exterior', state.worldMinutes, outdoorWeather);
    drawDaylightWindow(ctx, 368, -412, 132, 108, 'exterior', state.worldMinutes, outdoorWeather);
    drawDaylightWindow(ctx, 602, -412, 132, 108, 'exterior', state.worldMinutes, outdoorWeather);

    // Living room front window (right of front door)
    drawDaylightWindow(ctx, 622, -214, 148, 114, 'exterior', state.worldMinutes, outdoorWeather);

    // Front Porch overhang roof & wooden posts
    ctx.fillStyle = '#6E2E1F';
    ctx.beginPath();
    ctx.moveTo(64, -258);
    ctx.lineTo(590, -258);
    ctx.lineTo(574, -290);
    ctx.lineTo(80, -290);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    for (const px of [92, 540]) {
      ctx.fillRect(px, -258, 18, 258);
    }
    // Porch lantern + warm evening/night/bad-weather light cone & halo
    const porchLight = getWindowLightingSpec(state.worldMinutes, outdoorWeather);
    if (porchLight.lampGlowAlpha > 0.05) {
      ctx.save();
      ctx.fillStyle = `rgba(254, 240, 138, ${(porchLight.lampGlowAlpha * 0.22).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(322, -178);
      ctx.lineTo(342, -178);
      ctx.lineTo(426, 0);
      ctx.lineTo(238, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(254, 240, 138, ${(porchLight.lampGlowAlpha * 0.34).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(332, -192, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = porchLight.lampGlowAlpha > 0.25 ? '#FEF08A' : '#FDE68A';
    ctx.fillRect(322, -206, 20, 28);

    // Front Door exterior (x=365..475, center=420)
    if (state.nearbyInteractableId === 'front_door_inside') {
      drawHighlightFrame(ctx, frameCount, 356, -236, 128, 238);
    }
    ctx.save();
    ctx.translate(365, 0);
    ctx.fillStyle = '#FAF6EC';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(-8, -234, 126, 234);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(0, -226, 110, 226);
    ctx.fillStyle = '#4B2810';
    ctx.fillRect(14, -206, 82, 82);
    ctx.fillRect(14, -108, 82, 90);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(90, -102, 7, 0, Math.PI * 2);
    ctx.fill();
    // House number plaque "NO. 16"
    ctx.fillStyle = '#14151C';
    ctx.fillRect(34, -250, 42, 18);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO. 16', 55, -241);
    // Iconic taped warning sign
    ctx.save();
    ctx.translate(55, -166);
    ctx.rotate(-0.04);
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-34, -24, 68, 48);
    ctx.fillStyle = '#15803D';
    ctx.font = '800 11px "Bricolage Grotesque", sans-serif';
    ctx.fillText('Green,', 0, -7);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.fillText('STAY OUT!', 0, 10);
    ctx.restore();
    ctx.restore();

    // Front Porch Bench (`porch_bench`: x=118, y=-48, w=136)
    ctx.save();
    ctx.translate(118, 0);
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.2;
    ctx.fillRect(10, -40, 12, 40);
    ctx.fillRect(114, -40, 12, 40);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(0, -48, 136, 14);
    ctx.fillRect(6, -86, 124, 24);
    ctx.restore();

    // Doorstep Cardboard Parcel (`porch_parcel_box`: x=560, y=-42, w=58)
    ctx.save();
    ctx.translate(560, 0);
    ctx.fillStyle = '#C99664';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3;
    ctx.fillRect(0, -42, 58, 42);
    ctx.fillStyle = '#E6CFAF';
    ctx.fillRect(22, -42, 14, 42);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(6, -32, 16, 12);
    ctx.restore();
    ctx.restore();
  }

  // 3. FRONT LAWN, HEDGE & MAILBOX (x = 940..1460)
  if (viewRight > 940 && viewLeft < 1460) {
    ctx.save();
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.roundRect(980, -56, 240, 56, [22, 22, 4, 4]);
    ctx.fill();
    for (const [bx, by, col] of [
      [1018, -36, '#FACC15'],
      [1072, -26, '#F472B6'],
      [1136, -40, '#FACC15'],
      [1184, -24, '#60A5FA'],
    ] as [number, number, string][]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    if (state.nearbyInteractableId === 'mailbox_inspect') {
      drawHighlightFrame(ctx, frameCount, 1330, -138, 80, 140);
    }
    ctx.translate(1370, 0);
    ctx.fillStyle = '#6E4121';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.2;
    ctx.fillRect(-8, -94, 16, 94);
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.roundRect(-30, -124, 60, 34, [16, 16, 4, 4]);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(18, -142, 6, 24);
    ctx.fillRect(24, -142, 12, 9);

    // Update 2D.3 Phase 1 — Persistent decorative touch for completed Olive's Rent Receipts errand
    if (state.explorationProgress?.worldFlags?.errand_olive_receipts_done) {
      // Crisp olive-green "PAID" ribbon bow tied around the mailbox post
      ctx.fillStyle = '#65A30D';
      ctx.fillRect(-11, -64, 22, 8);
      ctx.fillStyle = '#BEF264';
      ctx.fillRect(-4, -64, 8, 8);
      // Terracotta pot with cheerful marigolds + tidy wooden "RENT SETTLED" stake beside hedge
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(-98, 0);
      ctx.lineTo(-68, 0);
      ctx.lineTo(-64, -26);
      ctx.lineTo(-102, -26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9A3412';
      ctx.fillRect(-105, -31, 44, 7);
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(-83, -38, 16, Math.PI, Math.PI * 2);
      ctx.fill();
      for (const [fx, fy, fc] of [
        [-92, -44, '#FACC15'],
        [-83, -50, '#F59E0B'],
        [-74, -43, '#FDE047'],
      ] as [number, number, string][]) {
        ctx.fillStyle = fc;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Small wooden receipt-cleared garden plaque
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-52, -52, 6, 52);
      ctx.fillStyle = '#4D7C0F';
      ctx.beginPath();
      ctx.roundRect(-70, -76, 42, 26, 4);
      ctx.fill();
      ctx.fillStyle = '#ECFCCB';
      ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PAID ✓', -49, -63);
    }
    ctx.restore();
  }

  // 4. ATTACHED GARAGE EXTERIOR FACADE (x = 2120..2560)
  if (viewRight > 2110 && viewLeft < 2570) {
    ctx.save();
    ctx.fillStyle = '#EBD3B0';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(2150, -304, 386, 304);
    ctx.fillStyle = '#7C3222';
    ctx.beginPath();
    ctx.moveTo(2132, -300);
    ctx.lineTo(2343, -388);
    ctx.lineTo(2554, -300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(2168, -220, 18, 26);

    if (state.nearbyInteractableId === 'garage_exterior_door') {
      drawHighlightFrame(ctx, frameCount, 2200, -224, 276, 226);
    }
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(2208, -216, 260, 216);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let gy = -172; gy <= -44; gy += 44) {
      ctx.moveTo(2208, gy);
      ctx.lineTo(2468, gy);
    }
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.4;
    for (let wx = 2224; wx <= 2410; wx += 60) {
      ctx.fillRect(wx, -204, 44, 24);
    }
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(2288, -252, 100, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARAGE', 2338, -240);
    ctx.restore();
  }

  // 5. GREEN'S PARKED CAR IN DRIVEWAY (x = 1690..2060)
  if (viewRight > 1680 && viewLeft < 2080) {
    drawGreensHatchbackCar(
      ctx,
      1708,
      state.nearbyInteractableId === 'greens_car_inspect',
      frameCount
    );
  }

  // 6. STREET SIGNPOST FOR PHASE 4 NEIGHBOURHOOD (`neighbourhood_road_sign`: x=2890)
  if (viewRight > 2780) {
    ctx.save();
    if (state.nearbyInteractableId === 'neighbourhood_road_sign') {
      drawHighlightFrame(ctx, frameCount, 2820, -214, 146, 216);
    }
    ctx.translate(2890, 0);
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(-6, -206, 12, 206);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(-58, -196);
    ctx.lineTo(44, -196);
    ctx.lineTo(64, -181);
    ctx.lineTo(44, -166);
    ctx.lineTo(-58, -166);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOWN & SCHOOL →', -2, -181);

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-54, -158);
    ctx.lineTo(40, -158);
    ctx.lineTo(56, -144);
    ctx.lineTo(40, -130);
    ctx.lineTo(-54, -130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WAFFLE STAND →', -4, -144);
    ctx.restore();
  }

  // 7. GROUND SURFACES (Porch deck -> Lush Lawn -> Paved Driveway -> Street Curb)
  ctx.fillStyle = '#8C5227';
  ctx.fillRect(-320, 0, 1140, 320);
  ctx.fillStyle = '#6E4121';
  ctx.fillRect(-320, 34, 1140, 286);

  ctx.fillStyle = '#22C55E';
  ctx.fillRect(820, 0, 800, 320);
  ctx.fillStyle = '#16A34A';
  ctx.fillRect(820, 34, 800, 286);

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(1620, 0, 940, 320);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(1620, 36, 940, 284);

  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(2560, 0, worldW - 2560 + 360, 320);
  ctx.fillStyle = '#475569';
  ctx.fillRect(2560, 42, worldW - 2560 + 360, 278);


  // Left & Right low garden fence end-caps (solid world boundaries)
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 4;
  ctx.fillRect(-260, -172, 308, 492);
  ctx.fillRect(worldW - 48, -172, 308, 492);

  ctx.restore();
}

// ============================================================================
// 2. BACK GARDEN, PATIO & SHED (`greens_back_garden`)
// ============================================================================

export function drawGreensBackGardenEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Time-of-Day & Weather Sky + Backyard Perimeter Fence
  const gardenWeather = getExplorationOutdoorWeather(state);
  drawSunnySuburbanSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    gardenWeather,
    state
  );
  drawLeafyTree(ctx, 1390, 1.18, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 2380, 0.92, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawWoodenFenceBand(ctx, 430, 2500, 152, viewLeft, viewRight);

  // 1b. BACK GARDEN FOREST GATE (`garden_forest_gate`: center x = 1660) — strictly lineless
  if (viewRight > 1550 && viewLeft < 1775) {
    ctx.save();
    const gx = 1660;
    if (state.nearbyInteractableId === 'garden_forest_gate') {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.18 + pulse * 0.14).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(gx - 68, -192, 136, 194, 14);
      ctx.fill();
    }

    // Woodland clearing & pine silhouettes peeking beyond the back fence
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.roundRect(gx - 46, -156, 92, 156, 8);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.roundRect(gx - 42, -152, 84, 72, 6);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(gx - 14, -148);
    ctx.lineTo(gx - 38, -74);
    ctx.lineTo(gx + 10, -74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(gx + 18, -138);
    ctx.lineTo(gx - 4, -68);
    ctx.lineTo(gx + 40, -68);
    ctx.closePath();
    ctx.fill();
    // Dirt footpath receding into Whispering Trailhead
    ctx.fillStyle = '#C99E6B';
    ctx.beginPath();
    ctx.moveTo(gx - 28, 0);
    ctx.lineTo(gx + 28, 0);
    ctx.lineTo(gx + 14, -56);
    ctx.lineTo(gx - 14, -56);
    ctx.closePath();
    ctx.fill();

    // Cedar gate frame posts
    ctx.fillStyle = '#6B3E1D';
    ctx.beginPath();
    ctx.roundRect(gx - 58, -174, 16, 174, 4);
    ctx.roundRect(gx + 42, -174, 16, 174, 4);
    ctx.fill();
    ctx.fillStyle = '#9A5F31';
    ctx.fillRect(gx - 58, -174, 6, 174);
    ctx.fillRect(gx + 42, -174, 6, 174);

    // Timber top lintel & forest-path plaque
    ctx.fillStyle = '#7C4620';
    ctx.beginPath();
    ctx.roundRect(gx - 66, -186, 132, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#FEFCE8';
    ctx.beginPath();
    ctx.roundRect(gx - 44, -182, 88, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOREST TRAIL', gx, -175.5);

    // Slightly ajar wooden gate door on left hinge
    ctx.fillStyle = '#B87C44';
    ctx.beginPath();
    ctx.roundRect(gx - 42, -124, 30, 122, 4);
    ctx.fill();
    ctx.fillStyle = '#8F5A2B';
    ctx.fillRect(gx - 40, -104, 26, 7);
    ctx.fillRect(gx - 40, -38, 26, 7);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(gx - 18, -68, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Stepping stone at threshold
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(gx, 3, 46, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. HOUSE REAR ELEVATION (x = 48..460)
  if (viewLeft < 480) {
    ctx.save();
    ctx.fillStyle = '#EBD3B0';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(48, -456, 382, 456);
    ctx.fillStyle = '#7C3222';
    ctx.beginPath();
    ctx.moveTo(28, -450);
    ctx.lineTo(448, -450);
    ctx.lineTo(420, -552);
    ctx.lineTo(48, -552);
    ctx.closePath();
    ctx.fill();

    drawDaylightWindow(ctx, 180, -396, 134, 100, 'exterior', state.worldMinutes, gardenWeather);

    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(48, -266);
    ctx.lineTo(454, -266);
    ctx.lineTo(434, -296);
    ctx.lineTo(48, -296);
    ctx.closePath();
    ctx.fill();

    if (state.nearbyInteractableId === 'back_door_inside') {
      drawHighlightFrame(ctx, frameCount, 218, -236, 124, 238);
    }
    ctx.save();
    ctx.translate(227, 0);
    ctx.fillStyle = '#4B2810';
    ctx.fillRect(-8, -234, 122, 234);
    ctx.fillStyle = '#6A3B1C';
    ctx.fillRect(0, -226, 106, 226);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(14, -208, 78, 96);
    ctx.beginPath();
    ctx.moveTo(53, -208);
    ctx.lineTo(53, -112);
    ctx.moveTo(14, -160);
    ctx.lineTo(92, -160);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(84, -104, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // 3. PATIO PICNIC TABLE & GRILL (x = 520..940)
  if (viewRight > 520 && viewLeft < 950) {
    ctx.save();
    ctx.translate(560, 0);
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(66, -62);
    ctx.lineTo(82, -62);
    ctx.lineTo(46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(154, -62);
    ctx.lineTo(138, -62);
    ctx.lineTo(174, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(-18, -36, 46, 12);
    ctx.fillRect(192, -36, 46, 12);
    ctx.fillRect(0, -72, 220, 15);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(98, -100, 22, 28);
    ctx.restore();

    ctx.save();
    ctx.translate(842, 0);
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(18, -50);
    ctx.lineTo(12, 0);
    ctx.moveTo(60, -50);
    ctx.lineTo(66, 0);
    ctx.stroke();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(39, -76, 36, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(39, -78, 36, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 4. BACK LAWN — CLOTHESLINE, GARDEN BENCH & FOOTBALL (x = 980..1720)
  if (viewRight > 980 && viewLeft < 1720) {
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1000, 0);
    ctx.lineTo(1000, -196);
    ctx.moveTo(1250, 0);
    ctx.lineTo(1250, -196);
    ctx.stroke();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(1000, -184);
    ctx.quadraticCurveTo(1125, -162, 1250, -184);
    ctx.stroke();
    const shirts: [number, string][] = [
      [1044, '#32CD32'],
      [1096, '#2563EB'],
      [1148, '#F97316'],
      [1200, '#18181B'],
    ];
    for (let i = 0; i < shirts.length; i++) {
      const [sx, col] = shirts[i];
      const sway = Math.sin(frameCount * 0.05 + i * 0.9) * 0.06;
      ctx.save();
      ctx.translate(sx, -174);
      ctx.rotate(sway);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-14, 0, 28, 36, 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(1310, 0);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.fillRect(14, -44, 10, 44);
    ctx.fillRect(140, -44, 10, 44);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(0, -52, 164, 14);
    ctx.fillRect(8, -88, 148, 22);
    ctx.restore();

    ctx.save();
    ctx.translate(1640, -18);
    ctx.fillStyle = '#FAF6EC';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. PLANTER BOX & WOODEN GARDEN SHED (x = 1830..2340)
  if (viewRight > 1830 && viewLeft < 2340) {
    ctx.save();
    ctx.translate(1854, 0);
    ctx.fillStyle = '#8C5227';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.2;
    ctx.fillRect(0, -56, 112, 56);
    for (const [fx, col] of [
      [24, '#3B82F6'],
      [56, '#FACC15'],
      [88, '#F472B6'],
    ] as [number, string][]) {
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx, -56);
      ctx.lineTo(fx, -82);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, -84, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    if (state.nearbyInteractableId === 'garden_shed_inspect') {
      drawHighlightFrame(ctx, frameCount, 2012, -222, 280, 224);
    }
    ctx.translate(2022, 0);
    ctx.fillStyle = '#A46638';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.8;
    ctx.fillRect(0, -214, 260, 214);
    ctx.strokeStyle = 'rgba(42, 22, 9, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let bx = 26; bx < 260; bx += 26) {
      ctx.moveTo(bx, -214);
      ctx.lineTo(bx, 0);
    }
    ctx.stroke();
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.fillRect(80, -172, 100, 172);
    ctx.beginPath();
    ctx.moveTo(86, -166);
    ctx.lineTo(174, -6);
    ctx.moveTo(174, -166);
    ctx.lineTo(86, -6);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(-14, -224, 288, 22);
    ctx.restore();
  }

  // 6. ATTACHED GARAGE REAR WALL & SIDE DOOR (`garage_garden_door`: x=2630)
  if (viewRight > 2460) {
    ctx.save();
    ctx.fillStyle = '#EBD3B0';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(2500, -308, 312, 308);
    ctx.fillStyle = '#7C3222';
    ctx.fillRect(2486, -326, 340, 24);

    if (state.nearbyInteractableId === 'garage_garden_door') {
      drawHighlightFrame(ctx, frameCount, 2572, -230, 116, 232);
    }
    ctx.translate(2580, 0);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-6, -228, 112, 228);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, -222, 100, 222);
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(14, -182, 72, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARAGE →', 50, -170);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(16, -104, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. BACK GARDEN GROUND
  ctx.fillStyle = '#D6CFC4';
  ctx.fillRect(-320, 0, 1220, 320);
  ctx.fillStyle = '#B8AEA0';
  ctx.fillRect(-320, 36, 1220, 284);

  ctx.fillStyle = '#22C55E';
  ctx.fillRect(900, 0, 1580, 320);
  ctx.fillStyle = '#16A34A';
  ctx.fillRect(900, 36, 1580, 284);

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(2480, 0, worldW - 2480 + 360, 320);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(2480, 36, worldW - 2480 + 360, 284);


  ctx.fillStyle = '#5D3318';
  ctx.strokeStyle = '#2A1609';
  ctx.fillRect(-260, -640, 308, 960);
  ctx.fillRect(worldW - 48, -640, 308, 960);
  ctx.restore();
}

// ============================================================================
// 3. THE BASEMENT — LOCKDOWN SHELTER & HOME GYM (`greens_basement`)
// ============================================================================

export function drawGreensBasementEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Concrete Block Basement Walls & Exposed Timber Joists
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, -640, worldW, 640);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, -640, worldW, 180);

  // Single batched path for visible masonry block lines
  const bxStart = Math.max(wallW, Math.floor(viewLeft / 84) * 84);
  const bxEnd = Math.min(worldW - wallW, viewRight + 84);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let by = -450; by < 0; by += 36) {
    ctx.moveTo(bxStart, by);
    ctx.lineTo(bxEnd, by);
    const rowOff = (Math.abs(by) / 36) % 2 === 0 ? 0 : 42;
    for (let bx = bxStart + rowOff; bx < bxEnd; bx += 84) {
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + 36);
    }
  }
  ctx.stroke();

  // Exposed wooden ceiling beam + copper utility pipe
  ctx.fillStyle = '#5D3318';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.2;
  ctx.fillRect(0, -472, worldW, 24);
  ctx.fillStyle = '#C2410C';
  ctx.fillRect(wallW, -438, worldW - wallW * 2, 10);

  // Hanging caged industrial basement bulbs with warm flat cel-shaded light cones
  for (const lx of [380, 980, 1680, 2120]) {
    if (lx + 160 < viewLeft || lx - 160 > viewRight) continue;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.beginPath();
    ctx.moveTo(lx - 18, -384);
    ctx.lineTo(lx + 18, -384);
    ctx.lineTo(lx + 148, 0);
    ctx.lineTo(lx - 148, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(lx, -448);
    ctx.lineTo(lx, -396);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lx, -388, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. ASCENDING CELLAR STAIRS BACK TO DOWNSTAIRS (`basement_stairs_up`: x=236)
  if (viewLeft < 390) {
    ctx.save();
    if (state.nearbyInteractableId === 'basement_stairs_up') {
      drawHighlightFrame(ctx, frameCount, 124, -234, 224, 236);
    }
    ctx.fillStyle = '#2C1A0E';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 4;
    ctx.fillRect(134, -226, 204, 226);
    for (let i = 0; i < 8; i++) {
      const ty = -20 - i * 24;
      ctx.fillStyle = i % 2 === 0 ? '#9B5B2C' : '#7C4620';
      ctx.fillRect(142 + i * 6, ty, 188 - i * 12, 20);
    }
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.roundRect(166, -264, 140, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ MAIN FLOOR', 236, -250);
    ctx.restore();
  }

  // 3. LOCKDOWN STORAGE & BUNKER SUPPLIES (x = 580..1180)
  if (viewRight > 580 && viewLeft < 1180) {
    ctx.save();
    ctx.translate(616, 0);
    ctx.fillStyle = '#9A6334';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.fillRect(0, -74, 82, 74);
    ctx.fillRect(82, -74, 76, 74);
    ctx.strokeStyle = '#5D3318';
    ctx.beginPath();
    ctx.moveTo(8, -66);
    ctx.lineTo(74, -8);
    ctx.moveTo(88, -66);
    ctx.lineTo(150, -8);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    if (state.nearbyInteractableId === 'basement_lockdown_rack') {
      drawHighlightFrame(ctx, frameCount, 902, -212, 228, 214);
    }
    ctx.translate(910, 0);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(0, -204, 12, 204);
    ctx.fillRect(200, -204, 12, 204);
    for (const sy of [-196, -116, -42]) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(0, sy, 212, 12);
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#EA580C';
      ctx.fillRect(24 + i * 24, -142, 16, 26);
    }
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(136, -152, 48, 36);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(30, -228, 36, 32);
    ctx.restore();
  }

  // High Basement Vent Windows along upper wall
  for (const vx of [740, 1520, 2020]) {
    if (vx + 130 < viewLeft || vx - 20 > viewRight) continue;
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(vx, -366, 114, 42);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(vx + 8, -358, 98, 26);
  }

  // 4. CYAN & GOLD'S HOME GYM (x = 1360..2260)
  if (viewRight > 1350) {
    ctx.save();
    ctx.translate(1690, -242);
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#7C4620';
    ctx.lineWidth = 6;
    ctx.fillRect(-108, -56, 216, 112);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIT-UP RECORD', 0, -30);
    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CYAN : 142', 0, -2);
    ctx.fillStyle = '#FACC15';
    ctx.fillText('GOLD : 141', 0, 24);
    ctx.restore();

    ctx.fillStyle = '#1D4ED8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.6;
    ctx.fillRect(1380, -6, 840, 10);

    // Weight Bench (`gym_weight_bench`: x=1556, y=-54, w=184)
    ctx.save();
    ctx.translate(1556, 0);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(20, -44, 14, 44);
    ctx.fillRect(150, -44, 14, 44);
    ctx.fillRect(142, -118, 10, 74);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, -54, 184, 16);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(114, -112, 66, 7);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(116, -130, 12, 42);
    ctx.fillRect(166, -130, 12, 42);
    ctx.restore();

    // Dumbbell Rack (`gym_dumbbell_rack`: x=1838, y=-78, w=150)
    ctx.save();
    ctx.translate(1838, 0);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(0, -78, 150, 78);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(6, -78, 138, 12);
    ctx.fillRect(6, -38, 138, 12);
    for (let d = 0; d < 3; d++) {
      const dx = 18 + d * 44;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(dx, -92, 28, 6);
      ctx.fillRect(dx - 4, -98, 8, 18);
      ctx.fillRect(dx + 24, -98, 8, 18);
    }
    ctx.restore();

    // Hanging Red Punching Bag (`basement_gym_bag`: x=2116)
    ctx.save();
    if (state.nearbyInteractableId === 'basement_gym_bag') {
      drawHighlightFrame(ctx, frameCount, 2070, -242, 92, 200);
    }
    const bagSway = Math.sin(frameCount * 0.04) * 0.03;
    ctx.translate(2116, -448);
    ctx.rotate(bagSway);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 210);
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.roundRect(-28, 210, 56, 146, 22);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-28, 236, 56, 16);
    ctx.restore();
  }

  // 5. Concrete Basement Floor + Boundary Walls
  ctx.fillStyle = '#475569';
  ctx.fillRect(-320, 0, worldW + 640, 320);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-320, 42, worldW + 640, 278);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-260, -640, 260 + wallW, 960);
  ctx.fillRect(worldW - wallW, -640, 260 + wallW, 960);
  ctx.restore();
}

// ============================================================================
// 4. ATTACHED GARAGE & WORKSHOP (`greens_garage`)
// ============================================================================

export function drawGreensGarageEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Light Painted Cinderblock Garage Walls & Rafters
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, -640, worldW, 640);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, -640, worldW, 174);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, -148, worldW, 148);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -154, worldW, 8);

  // Fluorescent Overhead Shop Lights (flat translucent wash, zero gradient alloc)
  for (const lx of [560, 1260]) {
    if (lx + 150 < viewLeft || lx - 150 > viewRight) continue;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
    ctx.fillRect(lx - 130, -450, 260, 450);

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.fillRect(lx - 84, -464, 168, 16);
  }

  // 2. INTERIOR SECTIONAL GARAGE ROLLER DOOR (`garage_to_driveway`: x=248)
  if (viewLeft < 420) {
    ctx.save();
    if (state.nearbyInteractableId === 'garage_to_driveway') {
      drawHighlightFrame(ctx, frameCount, 112, -224, 272, 226);
    }
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.fillRect(120, -216, 256, 216);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let gy = -172; gy <= -44; gy += 44) {
      ctx.moveTo(120, gy);
      ctx.lineTo(376, gy);
    }
    ctx.stroke();
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(178, -254, 140, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← FRONT DRIVEWAY', 248, -241);
    ctx.restore();
  }

  // 3. CARDBOARD PARCEL STACK — TEMU TREADMILL GAG (`garage_parcel_stack`: x=564, y=-72, w=146)
  if (viewRight > 530 && viewLeft < 980) {
    ctx.save();
    if (state.nearbyInteractableId === 'garage_temu_box') {
      drawHighlightFrame(ctx, frameCount, 554, -124, 166, 126);
    }
    ctx.translate(564, 0);
    ctx.fillStyle = '#C99664';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.fillRect(0, -72, 146, 72);
    ctx.fillStyle = '#D9AA7A';
    ctx.fillRect(14, -112, 118, 40);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(28, -104, 90, 22);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TREADMILL (?)', 73, -93);
    ctx.restore();

    // Hanging Bicycle on wall hooks
    ctx.save();
    ctx.translate(856, -210);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-52, 20, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(52, 20, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-52, 20);
    ctx.lineTo(-4, -18);
    ctx.lineTo(44, -18);
    ctx.lineTo(52, 20);
    ctx.moveTo(-4, -18);
    ctx.lineTo(0, 20);
    ctx.lineTo(52, 20);
    ctx.stroke();
    ctx.restore();
  }

  // 4. WOODEN WORKBENCH, PEGBOARD & SPARE TIRES (x = 1000..1540)
  if (viewRight > 1000 && viewLeft < 1560) {
    ctx.save();
    ctx.translate(1036, 0);
    ctx.fillStyle = '#B47B46';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.6;
    ctx.fillRect(10, -250, 246, 128);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(44, -228, 10, 62);
    ctx.fillRect(34, -234, 30, 14);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(112, -224, 12, 54);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(166, -218, 66, 20);

    ctx.fillStyle = '#7C4620';
    ctx.fillRect(12, -74, 16, 74);
    ctx.fillRect(238, -74, 16, 74);
    ctx.fillStyle = '#A46130';
    ctx.fillRect(0, -86, 266, 16);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(28, -118, 64, 32);
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(198, -114, 24, 28);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(228, -110, 22, 24);
    ctx.restore();

    ctx.save();
    ctx.translate(1408, 0);
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 3;
    for (let ty = -22; ty >= -66; ty -= 22) {
      ctx.beginPath();
      ctx.roundRect(0, ty, 108, 22, 8);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. SIDE DOOR TO BACK GARDEN (`garage_to_garden`: x=1664)
  if (viewRight > 1580) {
    ctx.save();
    if (state.nearbyInteractableId === 'garage_to_garden') {
      drawHighlightFrame(ctx, frameCount, 1604, -230, 120, 232);
    }
    ctx.translate(1612, 0);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    ctx.fillRect(-6, -228, 116, 228);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(0, -222, 104, 222);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(10, -182, 84, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BACK GARDEN →', 52, -169);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(18, -104, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Concrete Garage Slab Floor + Boundary Walls
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-320, 0, worldW + 640, 320);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-320, 40, worldW + 640, 280);

  ctx.fillStyle = '#334155';
  ctx.fillRect(-260, -640, 260 + wallW, 960);
  ctx.fillRect(worldW - wallW, -640, 260 + wallW, 960);
  ctx.restore();
}
