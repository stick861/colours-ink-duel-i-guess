import type { ArenaWeather } from '../engine/types';
import { getExplorationOutdoorWeather } from './explorationWeatherRenderer';
import { ExplorationState } from './types';
import { DEFAULT_WORLD_MINUTES, getWindowLightingSpec } from './worldTime';

// ============================================================================
// SHARED ARCHITECTURAL HELPERS (Unified Green's House Vector Style)
// ============================================================================

export function drawDaylightWindow(
  ctx: CanvasRenderingContext2D,
  winX: number,
  winY: number,
  winW: number,
  winH: number,
  variant: 'day' | 'frosted' | 'garden' | 'exterior' = 'day',
  worldMinutes: number = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null,
  frameCount = 0
): void {
  const light = getWindowLightingSpec(worldMinutes, weather);

  ctx.save();
  // Warm outer light spill around lit exterior windows at evening/night (lineless!)
  if (variant === 'exterior' && light.exteriorWarmAlpha > 0.08) {
    ctx.fillStyle = `rgba(254, 240, 138, ${(light.exteriorWarmAlpha * 0.24).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(winX - 20, winY - 18, winW + 40, winH + 40, 12);
    ctx.fill();
  }

  // Clean flat wooden outer casing behind window glass
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(winX - 7, winY - 7, winW + 14, winH + 14);
  ctx.save();
  ctx.beginPath();
  ctx.rect(winX, winY, winW, winH);
  ctx.clip();

  if (variant === 'exterior') {
    if (light.exteriorWarmAlpha > 0.12) {
      // Cozy warmly lit interior room viewed from outside at evening/night
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(winX, winY, winW, winH);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(winX, winY, winW, winH * 0.56);
      // Soft interior curtain drapes & warm lamp silhouette
      ctx.fillStyle = 'rgba(180, 83, 9, 0.24)';
      ctx.fillRect(winX, winY, winW * 0.17, winH);
      ctx.fillRect(winX + winW * 0.83, winY, winW * 0.17, winH);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.55)';
      ctx.beginPath();
      ctx.arc(winX + winW * 0.5, winY + winH * 0.34, Math.min(winW, winH) * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crisp daytime exterior window glass with diagonal sky reflection
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(winX, winY, winW, winH);
      ctx.fillStyle = '#93C5FD';
      ctx.fillRect(winX, winY, winW, winH * 0.45);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(winX + 16, winY);
      ctx.lineTo(winX + 46, winY);
      ctx.lineTo(winX + 8, winY + winH);
      ctx.lineTo(winX - 18, winY + winH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 'frosted') {
    ctx.fillStyle =
      light.period === 'night'
        ? '#334155'
        : light.period === 'evening'
          ? '#FBCFE8'
          : '#D9F0FA';
    ctx.fillRect(winX, winY, winW, winH);
    // Soft diagonal frosted glass sheen
    ctx.fillStyle =
      light.period === 'night'
        ? 'rgba(148, 163, 184, 0.25)'
        : 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(winX + 18, winY);
    ctx.lineTo(winX + 64, winY);
    ctx.lineTo(winX + 18, winY + winH);
    ctx.lineTo(winX - 24, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(winX + 94, winY);
    ctx.lineTo(winX + 122, winY);
    ctx.lineTo(winX + 76, winY + winH);
    ctx.lineTo(winX + 48, winY + winH);
    ctx.closePath();
    ctx.fill();
  } else {
    // 3-band time-of-day sky outside the window
    ctx.fillStyle = light.skyTop;
    ctx.fillRect(winX, winY, winW, winH * 0.42);
    ctx.fillStyle = light.skyMid;
    ctx.fillRect(winX, winY + winH * 0.42 - 1, winW, winH * 0.34);
    ctx.fillStyle = light.skyBottom;
    ctx.fillRect(winX, winY + winH * 0.74 - 1, winW, winH * 0.3);

    // Twinkling flat-fill stars at dusk/night
    if (light.starAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(light.starAlpha * 0.92).toFixed(3)})`;
      const stars: [number, number, number][] = [
        [0.16, 0.2, 2.2],
        [0.34, 0.14, 1.7],
        [0.52, 0.28, 2.0],
        [0.68, 0.18, 1.6],
        [0.24, 0.42, 1.5],
        [0.86, 0.38, 1.8],
      ];
      for (const [sx, sy, sr] of stars) {
        ctx.beginPath();
        ctx.arc(winX + winW * sx, winY + winH * sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun (day/sunset) OR Crescent Moon (dusk/night)
    if (light.showSun) {
      ctx.fillStyle = light.sunHaloColor;
      ctx.beginPath();
      ctx.arc(winX + winW - 38, winY + 34, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.sunColor;
      ctx.beginPath();
      ctx.arc(winX + winW - 38, winY + 34, 17, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.showMoon) {
      const mx = winX + winW - 38;
      const my = winY + 32;
      ctx.fillStyle = 'rgba(254, 249, 195, 0.22)';
      ctx.beginPath();
      ctx.arc(mx, my, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light.moonColor;
      ctx.beginPath();
      ctx.arc(mx, my, 13, 0, Math.PI * 2);
      ctx.fill();
      // Cut crescent cleanly using top sky colour (lineless!)
      ctx.fillStyle = light.skyTop;
      ctx.beginPath();
      ctx.arc(mx + 6, my - 3, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Time-tinted soft clouds
    if (light.cloudAlpha > 0.1) {
      ctx.save();
      ctx.globalAlpha = light.cloudAlpha;
      ctx.fillStyle = light.cloudColor;
      ctx.beginPath();
      ctx.ellipse(winX + winW * 0.3, winY + 38, 26, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(winX + winW * 0.42, winY + 34, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant hills tinted to match outdoor period
    ctx.fillStyle = variant === 'garden' ? light.hillColorAlt : light.hillColor;
    ctx.beginPath();
    ctx.ellipse(winX + winW * 0.32, winY + winH + 14, winW * 0.48, 40, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(winX + winW * 0.78, winY + winH + 16, winW * 0.44, 36, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    if (variant === 'garden') {
      ctx.fillStyle = light.period === 'night' ? '#473222' : '#9A6B42';
      for (let fx = winX + 8; fx < winX + winW; fx += 20) {
        ctx.fillRect(fx, winY + winH - 22, 13, 24);
      }
    }
  }

  // Tier 3: Subtle animated raindrop streaks sliding down indoor window glass
  // when raining or storming outside (strictly lineless, zero particles inside room!)
  if (variant !== 'exterior' && (weather === 'rain' || weather === 'storm')) {
    const isStorm = weather === 'storm';
    const isFrosted = variant === 'frosted';
    const dropCount = Math.max(5, Math.min(14, Math.floor(winW / (isStorm ? 17 : 22))));
    const trailColor = isFrosted
      ? 'rgba(255, 255, 255, 0.24)'
      : light.period === 'night'
        ? 'rgba(186, 230, 253, 0.26)'
        : 'rgba(224, 242, 254, 0.34)';
    const beadColor = isFrosted
      ? 'rgba(255, 255, 255, 0.44)'
      : light.period === 'night'
        ? 'rgba(224, 242, 254, 0.56)'
        : 'rgba(240, 249, 255, 0.68)';

    for (let i = 0; i < dropCount; i += 1) {
      const seedA = Math.sin((i + 1) * 71.3 + winX * 0.13) * 43758.5453;
      const u1 = seedA - Math.floor(seedA);
      const seedB = Math.sin((i + 1) * 39.7 + winY * 0.17) * 28461.1234;
      const u2 = seedB - Math.floor(seedB);

      const speed = (isStorm ? 1.55 : 0.95) * (0.72 + u2 * 0.65);
      const slant = isStorm ? -0.32 : -0.14;
      const trailLen = (isStorm ? 22 : 16) + u1 * 12;
      const cycleH = winH + trailLen + 14;
      const progressY = ((u2 * cycleH + frameCount * speed) % cycleH + cycleH) % cycleH;
      const headY = winY - 6 + progressY;
      const headX = winX + 10 + u1 * Math.max(12, winW - 20) + progressY * slant * 0.28;
      const tailX = headX - trailLen * slant * 0.28;
      const tailY = headY - trailLen;
      const beadR = isFrosted ? 2.4 : isStorm ? 2.1 : 1.8;

      // Tapered sliding water streak behind bead
      ctx.fillStyle = trailColor;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(headX + beadR * 0.65, headY);
      ctx.lineTo(headX - beadR * 0.65, headY);
      ctx.closePath();
      ctx.fill();

      // Little teardrop bead at the leading tip
      ctx.fillStyle = beadColor;
      ctx.beginPath();
      ctx.ellipse(headX, headY + 0.6, beadR * 0.88, beadR * 1.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Flat wooden muntin bars
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(winX + winW * 0.5 - 2.5, winY, 5, winH);
  ctx.fillRect(winX, winY + winH * 0.54 - 2.5, winW, 5);

  // Sill
  ctx.fillStyle = '#7C4620';
  ctx.fillRect(winX - 11, winY + winH + 4, winW + 22, 13);
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(winX - 11, winY + winH + 4, winW + 22, 4);
  ctx.restore();
}

export function drawWallShellSection(
  ctx: CanvasRenderingContext2D,
  startX: number,
  width: number,
  opts: {
    wallColor: string;
    crownColor?: string;
    wainscotColor: string;
    railColor: string;
    panelStroke?: string;
    wainscotTop?: number;
  }
): void {
  const wainscotTop = opts.wainscotTop ?? -175;

  // Main upper wall
  ctx.fillStyle = opts.wallColor;
  ctx.fillRect(startX, -640, width, 640);

  // Crown ceiling band & moulding
  ctx.fillStyle = opts.crownColor ?? '#E6CFAF';
  ctx.fillRect(startX, -640, width, 148);
  ctx.fillStyle = '#6E4121';
  ctx.fillRect(startX, -492, width, 8);

  // Lower wainscoting & chair rail
  ctx.fillStyle = opts.wainscotColor;
  ctx.fillRect(startX, wainscotTop, width, -wainscotTop);
  ctx.fillStyle = opts.railColor;
  ctx.fillRect(startX, wainscotTop - 6, width, 10);

  // Recessed panels (lineless flat tonal fill)
  if (opts.panelStroke !== 'none') {
    ctx.fillStyle = 'rgba(72, 39, 16, 0.13)';
    for (let px = startX + 26; px < startX + width - 150; px += 176) {
      ctx.fillRect(px, wainscotTop + 18, 140, Math.max(40, -wainscotTop - 44));
    }
  }

  // Baseboard trim
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(startX, -16, width, 16);
  ctx.fillStyle = '#744522';
  ctx.fillRect(startX, -16, width, 3);
}

export function drawHardwoodFloorSegment(
  ctx: CanvasRenderingContext2D,
  startX: number,
  width: number
): void {
  ctx.fillStyle = '#6D4221';
  ctx.fillRect(startX, 0, width, 320);
  ctx.fillStyle = '#573318';
  ctx.fillRect(startX, 42, width, 280);
  ctx.strokeStyle = 'rgba(30, 16, 8, 0.28)';
  ctx.lineWidth = 2.5;
  const firstTick = Math.ceil(startX / 72) * 72;
  for (let x = firstTick; x <= startX + width; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, x % 144 === 0 ? 42 : 24);
    ctx.stroke();
  }
}

function drawTiledFloorSegment(
  ctx: CanvasRenderingContext2D,
  startX: number,
  width: number,
  colorA: string,
  colorB: string,
  tileW = 54
): void {
  ctx.fillStyle = '#3B200E';
  ctx.fillRect(startX, 0, width, 320);

  // Two visible perspective rows on floor surface
  for (let row = 0; row < 2; row++) {
    const ry = row === 0 ? 0 : 22;
    const rh = row === 0 ? 22 : 24;
    let idx = 0;
    for (let x = startX; x < startX + width; x += tileW) {
      const w = Math.min(tileW, startX + width - x);
      ctx.fillStyle = (idx + row) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x, ry, w, rh);
      ctx.strokeStyle = 'rgba(42, 22, 9, 0.25)';
      ctx.lineWidth = 1.6;
      idx += 1;
    }
  }
  ctx.fillStyle = '#4B2A14';
  ctx.fillRect(startX, 46, width, 274);
}

function drawOpenWoodArchway(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  openingHeight: number,
  wallColor = '#B37E4C'
): void {
  ctx.save();
  // Solid structural divider header wall above archway lintel
  ctx.fillStyle = wallColor;
  ctx.fillRect(x, -492, width, 492 - openingHeight);
  // Subtle recessed architectural panel on upper divider column
  ctx.fillStyle = 'rgba(75, 40, 16, 0.14)';
  ctx.fillRect(x + 7, -474, width - 14, Math.max(16, 492 - openingHeight - 44));
  // Crown moulding cap continuing cleanly at ceiling
  ctx.fillStyle = '#E6CFAF';
  ctx.fillRect(x, -640, width, 148);
  ctx.fillStyle = '#6E4121';
  ctx.fillRect(x - 4, -492, width + 8, 12);
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.6;

  // Warm interior doorway shadow depth inside the open passage
  ctx.fillStyle = 'rgba(42, 22, 9, 0.18)';
  ctx.fillRect(x + 6, -openingHeight, width - 12, openingHeight);

  // Wooden archway side casing & lintel header trim
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(x, -openingHeight - 14, 10, openingHeight + 14);
  ctx.fillRect(x + width - 10, -openingHeight - 14, 10, openingHeight + 14);
  // Top lintel crossbeam
  ctx.fillStyle = '#744522';
  ctx.fillRect(x - 6, -openingHeight - 20, width + 12, 22);
  ctx.restore();
}

export function drawBoundaryWalls(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  wallW: number
): void {
  // Crisp floor horizon line

  // Solid left & right structural walls
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 4;
  ctx.fillRect(-260, -640, 260 + wallW, 960);
  ctx.fillRect(worldW - wallW, -640, 260 + wallW, 960);
}

export interface CharacterDoorOptions {
  centerX: number;
  label?: string;
  accentColor: string;
  accentTextColor?: string;
  highlighted: boolean;
  frameCount: number;
  detail?: 'green_note' | 'blue_placard' | 'orange_stickers' | 'black_hanger' | 'exit';
}

export function drawCharacterDoor(
  ctx: CanvasRenderingContext2D,
  opts: CharacterDoorOptions
): void {
  const doorW = 104;
  const doorH = 222;
  const left = opts.centerX - doorW * 0.5;

  ctx.save();
  ctx.translate(left, 0);

  if (opts.highlighted) {
    const pulse = 0.42 + Math.sin(opts.frameCount * 0.12) * 0.18;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(-14, -doorH - 15, doorW + 28, doorH + 17, 10);
    ctx.fill();
  }

  // Casing
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.8;
  ctx.fillRect(-7, -doorH - 8, doorW + 14, doorH + 8);

  // Door leaf
  ctx.fillStyle = opts.detail === 'black_hanger' ? '#4C3020' : '#6A3B1C';
  ctx.fillRect(0, -doorH, doorW, doorH);

  // Recessed wood panels (lineless tonal inset)
  ctx.fillStyle = opts.detail === 'black_hanger' ? '#3B2518' : '#582F15';
  ctx.fillRect(14, -202, 76, 78);
  ctx.fillRect(14, -106, 76, 86);

  // Brass doorknob
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(84, -100, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Character nameplate plaque
  if (opts.label) {
    ctx.fillStyle = opts.accentColor;
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(18, -184, 68, 28, 5);
    ctx.fill();

    ctx.fillStyle = opts.accentTextColor ?? '#FFFFFF';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, 52, -169);
  }

  // Personality details
  if (opts.detail === 'green_note') {
    ctx.save();
    ctx.translate(52, -140);
    ctx.rotate(0.05);
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.fillRect(-26, -12, 52, 24);
    ctx.fillStyle = '#15803D';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KNOCK 1ST', 0, 1);
    ctx.restore();
  } else if (opts.detail === 'blue_placard') {
    ctx.fillStyle = '#EFF6FF';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.fillRect(24, -146, 56, 18);
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STUDY ZONE', 52, -137);
  } else if (opts.detail === 'orange_stickers') {
    // Crooked bright star & bolt sticker
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(32, -138, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(64, -148);
    ctx.lineTo(74, -148);
    ctx.lineTo(68, -137);
    ctx.lineTo(76, -137);
    ctx.lineTo(61, -122);
    ctx.lineTo(65, -134);
    ctx.lineTo(58, -134);
    ctx.closePath();
    ctx.fill();
  } else if (opts.detail === 'black_hanger') {
    // Door knob "DND" tag
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(74, -92, 20, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Zzz', 84, -74);
  }

  ctx.restore();
}

export function drawWallSconce(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void {
  ctx.save();
  ctx.translate(x, y);
  // Subtle warm light halo
  const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 62);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -10, 62, 0, Math.PI * 2);
  ctx.fill();

  // Brass wall mount
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-7, 2, 14, 18);
  // Warm cream shade
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-9, -18);
  ctx.lineTo(9, -18);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 1. DOWNSTAIRS EXPANSION (Dining Area -> Kitchen -> Back Hall / Utility)
//    Connects seamlessly right of the unchanged Living Room (x = 1872..4040)
// ============================================================================

export function drawDownstairsExpansion(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;
  const showDining = viewRight > 1860 && viewLeft < 2680;
  const showKitchen = viewRight > 2620 && viewLeft < 3460;
  const showBackHall = viewRight > 3400;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- WALL BACKGROUNDS FOR NEW DOWNSTAIRS ZONES ---
  if (showDining) {
    drawWallShellSection(ctx, 1872, 768, {
      wallColor: '#D2A16E',
      wainscotColor: '#AD7342',
      railColor: '#744522',
    });
  }

  if (showKitchen) {
    drawWallShellSection(ctx, 2640, 780, {
      wallColor: '#E1C59C',
      wainscotColor: '#EFE4D2',
      railColor: '#7C4620',
      panelStroke: 'none',
      wainscotTop: -168,
    });
    // Kitchen ceramic tile backsplash lines
    ctx.save();
    ctx.strokeStyle = 'rgba(124, 70, 32, 0.22)';
    ctx.lineWidth = 1.6;
    for (let ty = -164; ty < -16; ty += 24) {
      ctx.beginPath();
      ctx.moveTo(2640, ty);
      ctx.lineTo(3420, ty);
      ctx.stroke();
    }
    for (let tx = 2668; tx < 3420; tx += 38) {
      ctx.beginPath();
      ctx.moveTo(tx, -164);
      ctx.lineTo(tx, -16);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (showBackHall) {
    drawWallShellSection(ctx, 3420, worldW - 3420, {
      wallColor: '#C5905D',
      wainscotColor: '#9E6638',
      railColor: '#6E4121',
    });
  }

  // Subtle vertical timber trim transitions between Dining -> Kitchen & Kitchen -> Back Hall
  for (const bx of [2634, 3414]) {
    ctx.fillStyle = '#6E4121';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3;
    ctx.fillRect(bx, -492, 12, 492);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(bx - 6, -492, 24, 24);
  }

  // --- DINING AREA (x = 1916..2640) ---
  // Basement Cellar Door tucked right behind the main staircase wall (x = 1930..2026, center 1978)
  ctx.save();
  ctx.translate(1930, 0);
  if (state.nearbyInteractableId === 'door_basement') {
    const pulse = 0.42 + Math.sin(state.frameCount * 0.12) * 0.18;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(-13, -229, 122, 231, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.6;
  ctx.fillRect(-6, -222, 108, 222);
  // Plank cellar door leaf
  ctx.fillStyle = '#523420';
  ctx.fillRect(0, -216, 96, 216);
  // Vertical plank grooves
  ctx.strokeStyle = '#331D10';
  ctx.lineWidth = 2.2;
  for (const px of [24, 48, 72]) {
    ctx.beginPath();
    ctx.moveTo(px, -216);
    ctx.lineTo(px, 0);
    ctx.stroke();
  }
  // Iron strap hinges & round handle
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2;
  ctx.fillRect(4, -182, 26, 7);
  ctx.fillRect(4, -48, 26, 7);
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(78, -104, 6, 0, Math.PI * 2);
  ctx.fill();
  // Crisp "↓ BASEMENT" sign plaque
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(10, -166, 76, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↓ BASEMENT', 48, -153.5);
  ctx.restore();

  // Framed landscape art above dining table
  ctx.save();
  ctx.translate(2232, -304);
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 4;
  ctx.fillRect(-68, -46, 136, 92);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(-58, -36, 116, 72);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(32, -16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.moveTo(-58, 36);
  ctx.quadraticCurveTo(-18, -6, 20, 20);
  ctx.quadraticCurveTo(42, 4, 58, 22);
  ctx.lineTo(58, 36);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Update 2D.3 Phase 1 — Field Guide Stamp Milestone Wall Plaque (12+ Explorer / 24+ Gold Master)
  const stampCount = state.explorationProgress?.fieldGuideStamps?.length ?? 0;
  if (stampCount >= 12) {
    const isMaster = stampCount >= 24;
    ctx.save();
    ctx.translate(2472, -304);
    // Outer wood or gleaming gold master frame
    ctx.fillStyle = isMaster ? '#CA8A04' : '#4B2810';
    ctx.beginPath();
    ctx.roundRect(-72, -48, 144, 96, 6);
    ctx.fill();
    if (isMaster) {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-68, -44, 136, 88);
    }
    // Warm parchment explorer map mat
    ctx.fillStyle = isMaster ? '#FFFBEB' : '#FAF6EC';
    ctx.fillRect(-62, -38, 124, 76);
    // Header ribbon
    ctx.fillStyle = isMaster ? '#B45309' : '#15803D';
    ctx.fillRect(-62, -38, 124, 18);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isMaster ? '★ MASTER GUIDE ★' : 'FIELD GUIDE MAP', 0, -29);
    // Stylized district map trails & colourful stamp pins
    ctx.fillStyle = '#DCFCE7';
    ctx.fillRect(-54, -14, 108, 34);
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(-16, -14, 24, 34);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(28, -14, 26, 34);
    const pinColors = ['#16A34A', '#2563EB', '#EA580C', '#DC2626', '#7C3AED', '#CA8A04'];
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = pinColors[i];
      ctx.beginPath();
      ctx.arc(-40 + i * 16, i % 2 === 0 ? -2 : 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stamp tally caption
    ctx.fillStyle = isMaster ? '#92400E' : '#2A1609';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isMaster ? '24 / 24 STAMPS COMPLETE' : `${stampCount} / 24 STAMPS`, 0, 29);
    ctx.restore();
  }

  // Warm hanging pendant lamp from ceiling over dining table
  ctx.save();
  ctx.translate(2232, -492);
  // Warm glow cone
  const lampGlow = ctx.createLinearGradient(0, 108, 0, 380);
  lampGlow.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
  lampGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.moveTo(-26, 112);
  ctx.lineTo(26, 112);
  ctx.lineTo(132, 390);
  ctx.lineTo(-132, 390);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 92);
  ctx.stroke();
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(-36, 114);
  ctx.quadraticCurveTo(0, 74, 36, 114);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(0, 114, 9, 0, Math.PI);
  ctx.fill();
  ctx.restore();

  // Dining Chairs (left & right of dining table)
  for (const [cx, dir] of [
    [2064, 1],
    [2400, -1],
  ] as [number, number][]) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(dir, 1);
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.2;
    // Backrest & legs
    ctx.fillRect(-20, -108, 12, 108);
    ctx.fillRect(14, -46, 10, 46);
    // Seat
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(-22, -52, 48, 11);
    ctx.restore();
  }

  // Dining Table (`dining_table`: x=2110, y=-76, w=244)
  ctx.save();
  ctx.translate(2110, 0);
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.6;
  ctx.fillRect(18, -62, 16, 62);
  ctx.fillRect(210, -62, 16, 62);
  // Table apron
  ctx.fillStyle = '#6D3B18';
  ctx.fillRect(26, -64, 192, 14);
  // Tabletop flush with y = -76
  ctx.fillStyle = '#A46130';
  ctx.fillRect(0, -76, 244, 16);
  // Center fruit bowl & two mugs
  ctx.fillStyle = '#FAF6EC';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(122, -90, 22, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(114, -90, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#32CD32';
  ctx.beginPath();
  ctx.arc(128, -91, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFA500';
  ctx.beginPath();
  ctx.arc(121, -96, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Blue mug
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(46, -92, 14, 16);
  ctx.restore();

  // Dining Sideboard (`dining_sideboard`: x=2462, y=-90, w=132)
  ctx.save();
  ctx.translate(2462, 0);
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.5;
  ctx.fillRect(0, -90, 132, 90);
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(-4, -94, 140, 11);
  // Cabinet doors
  ctx.strokeStyle = '#4B2810';
  ctx.lineWidth = 2.6;
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(10, -76, 52, 64);
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(70, -76, 52, 64);
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(54, -46, 3.8, 0, Math.PI * 2);
  ctx.arc(78, -46, 3.8, 0, Math.PI * 2);
  ctx.fill();
  // Stacked ceramic plates & pitcher on top
  ctx.fillStyle = '#FAF6EC';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(18, -100 - i * 6, 34, 5);
  }
  ctx.fillStyle = '#60A5FA';
  ctx.beginPath();
  ctx.roundRect(84, -124, 24, 30, 5);
  ctx.fill();
  ctx.restore();

  // --- KITCHEN (x = 2640..3420) ---
  // Kitchen garden window centered above sink with clear spacing from stove hood
  drawDaylightWindow(
    ctx,
    2948,
    -320,
    152,
    118,
    'garden',
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state.frameCount
  );

  // Upper wooden wall cabinets flanking window (cleanly separated from range hood)
  for (const [cx, cw] of [
    [2850, 80],
    [3114, 78],
  ] as [number, number][]) {
    ctx.save();
    ctx.fillStyle = '#8C5227';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.fillRect(cx, -334, cw, 118);
    ctx.strokeStyle = '#5D3318';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
    ctx.fillRect(cx + 8, -324, cw - 16, 98);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + cw * 0.5, -242, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tall Retro Cream Refrigerator (x=2680..2828, y=-228..0)
  ctx.save();
  ctx.translate(2680, 0);
  ctx.fillStyle = '#F4EFE4';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(0, -228, 148, 228, [14, 14, 0, 0]);
  ctx.fill();
  // Freezer divider seam
  ctx.beginPath();
  ctx.moveTo(0, -148);
  ctx.lineTo(148, -148);
  ctx.stroke();
  // Chrome handles
  ctx.fillStyle = '#CBD5E1';
  ctx.lineWidth = 2.6;
  ctx.fillRect(122, -206, 10, 42);
  ctx.fillRect(122, -130, 10, 62);
  // Brother magnets & grocery list pinned to fridge
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(24, -124, 52, 60);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  for (let ly = -110; ly <= -78; ly += 10) {
    ctx.beginPath();
    ctx.moveTo(32, ly);
    ctx.lineTo(66, ly);
    ctx.stroke();
  }
  const magnets: [number, number, string][] = [
    [50, -124, '#32CD32'],
    [32, -192, '#0000FF'],
    [58, -196, '#FFA500'],
    [84, -190, '#18181B'],
  ];
  for (const [mx, my, col] of magnets) {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Lower Kitchen Counter & Sink (`kitchen_counter`: x=2920..3176, top y=-84)
  ctx.save();
  ctx.translate(2920, 0);
  ctx.fillStyle = '#8C5227';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.5;
  ctx.fillRect(0, -84, 256, 84);
  // Countertop slab flush at y = -84
  ctx.fillStyle = '#E2DDD4';
  ctx.fillRect(-4, -84, 264, 13);
  // Three lower cabinet doors
  ctx.strokeStyle = '#5D3318';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
    ctx.fillRect(10 + i * 82, -64, 72, 54);
  }
  // Stainless sink basin & faucet under window
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.6;
  ctx.fillRect(92, -84, 72, 8);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, -84);
  ctx.lineTo(128, -112);
  ctx.arc(120, -112, 8, 0, Math.PI, true);
  ctx.stroke();
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, -84);
  ctx.lineTo(128, -112);
  ctx.stroke();
  // Dish soap bottle & drying mug
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(174, -106, 13, 22);
  ctx.restore();

  // Retro Stove & Oven (`kitchen_stove`: x=3210..3336, top y=-84)
  ctx.save();
  ctx.translate(3210, 0);
  // Brushed-steel chimney flue & range hood anchored cleanly to ceiling
  ctx.fillStyle = '#B8C4D0';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.2;
  ctx.fillRect(36, -492, 54, 174);
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(28, -322);
  ctx.lineTo(98, -322);
  ctx.lineTo(126, -242);
  ctx.lineTo(0, -242);
  ctx.closePath();
  ctx.fill();
  // Vent lip trim
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, -246, 126, 8);

  // Stove body
  ctx.fillStyle = '#F1ECE2';
  ctx.lineWidth = 3.6;
  ctx.fillRect(0, -84, 126, 84);
  // Control dial strip
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, -82, 118, 16);
  for (let d = 18; d <= 108; d += 22) {
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.arc(d, -74, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Oven window & handle
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(18, -56, 90, 42);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(24, -62, 78, 5);
  // Red kettle on burner
  ctx.fillStyle = '#DC2626';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(44, -95, 13, Math.PI, 0);
  ctx.lineTo(57, -84);
  ctx.lineTo(31, -84);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- BACK HALL / UTILITY AREA (x = 3420..3992) ---
  // Wall memo board / chore chart above coat rack
  ctx.save();
  ctx.translate(3565, -284);
  ctx.fillStyle = '#FAF6EC';
  ctx.strokeStyle = '#4B2810';
  ctx.lineWidth = 4;
  ctx.fillRect(-52, -34, 104, 68);
  ctx.fillStyle = '#15803D';
  ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHORES', 0, -15);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  for (let cy = -2; cy <= 20; cy += 11) {
    ctx.beginPath();
    ctx.moveTo(-36, cy);
    ctx.lineTo(36, cy);
    ctx.stroke();
  }
  ctx.restore();

  // Wall coat rack with jackets & cap
  ctx.save();
  ctx.fillStyle = '#6E4121';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3;
  ctx.fillRect(3492, -196, 146, 16);
  // Hanging green hoodie & blue scarf
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.roundRect(3508, -180, 32, 68, 8);
  ctx.fill();
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.roundRect(3566, -180, 22, 62, 6);
  ctx.fill();
  // Orange cap on right peg
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(3614, -188, 12, Math.PI, 0);
  ctx.lineTo(3632, -188);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Mudroom Bench (`utility_bench`: x=3504, y=-52, w=120)
  ctx.save();
  ctx.translate(3504, 0);
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.4;
  ctx.fillRect(8, -42, 14, 42);
  ctx.fillRect(98, -42, 14, 42);
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(0, -52, 120, 14);
  // Pair of sneakers tucked under bench
  ctx.fillStyle = '#F97316';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(34, -14, 24, 14, 5);
  ctx.roundRect(66, -14, 24, 14, 5);
  ctx.fill();
  ctx.restore();

  // Woven Solid Laundry Basket (`laundry_hamper`: x=3670, y=-60, w=66, h=60)
  ctx.save();
  ctx.translate(3670, 0);
  // Folded laundry peeking over rim
  ctx.fillStyle = '#DBEAFE';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(24, -62, 16, 10, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BBF7D0';
  ctx.beginPath();
  ctx.ellipse(44, -60, 15, 9, 0.15, 0, Math.PI * 2);
  ctx.fill();
  // Basket body
  ctx.fillStyle = '#B47B46';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(0, -60);
  ctx.lineTo(66, -60);
  ctx.lineTo(58, 0);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  // Weave lines
  ctx.strokeStyle = '#6E4121';
  ctx.lineWidth = 2;
  for (let wy = -46; wy <= -14; wy += 14) {
    ctx.beginPath();
    ctx.moveTo(4, wy);
    ctx.lineTo(62, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Broom leaning near back door
  ctx.save();
  ctx.strokeStyle = '#8C5227';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(3772, -142);
  ctx.lineTo(3760, -24);
  ctx.stroke();
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(3748, -28);
  ctx.lineTo(3772, -28);
  ctx.lineTo(3778, 0);
  ctx.lineTo(3742, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Back Garden Door (x = 3826..3932, y = -226..0 — Connected to Back Garden!)
  ctx.save();
  ctx.translate(3826, 0);
  if (state.nearbyInteractableId === 'back_garden_door') {
    const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(-8, -234, 122, 234);
  }
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 4;
  ctx.fillRect(-8, -234, 122, 234);
  ctx.fillStyle = '#6A3B1C';
  ctx.fillRect(0, -226, 106, 226);
  // Half-glass upper pane showing bright garden outdoors
  ctx.save();
  ctx.beginPath();
  ctx.rect(14, -208, 78, 96);
  ctx.clip();
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(14, -208, 78, 96);
  ctx.fillStyle = '#4ADE80';
  ctx.fillRect(14, -144, 78, 36);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(72, -188, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3;
  // lineless glass pane
  ctx.beginPath();
  ctx.moveTo(53, -208);
  ctx.lineTo(53, -112);
  ctx.moveTo(14, -160);
  ctx.lineTo(92, -160);
  ctx.stroke();
  // Lower door panel + handle
  ctx.strokeStyle = '#8F562C';
  ctx.lineWidth = 2.8;
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(14, -96, 78, 78);
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(20, -104, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- FLOORS FOR DOWNSTAIRS EXPANSION ---
  drawHardwoodFloorSegment(ctx, 1872, 2640 - 1872);
  // Dining rug resting on floor
  ctx.fillStyle = '#991B1B';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillRect(2044, -4, 380, 10);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(2058, -2, 352, 4);

  // Kitchen checkered tile floor
  drawTiledFloorSegment(ctx, 2640, 3420 - 2640, '#EFE4D0', '#C98A5B', 52);

  // Back Hall hardwood floor + doormat
  drawHardwoodFloorSegment(ctx, 3420, worldW - 3420 + 320);
  ctx.fillStyle = '#9A5B2C';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillRect(3836, -4, 86, 9);

  // Open Wood Archway connecting Living Room -> Dining Area (x=1872..1916, opening 230px high)
  drawOpenWoodArchway(ctx, 1872, 44, 230, '#B37E4C');

  // Outer right boundary wall & continuous floor horizon line
  drawBoundaryWalls(ctx, worldW, wallW);

  ctx.restore();
}

// ============================================================================
// 2. UPSTAIRS CONTINUOUS FLOOR (Staircase Landing -> Hallway -> Bathroom)
// ============================================================================

export function drawGreensHouseUpstairsEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  const { area } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;
  const showBathroom = viewRight > 2500;
  void viewLeft;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- WALLS ---
  // Landing + Upper Bedroom Hallway (x = 0..2540)
  drawWallShellSection(ctx, 0, 2540, {
    wallColor: '#CCA070',
    wainscotColor: '#AD7342',
    railColor: '#744522',
  });

  // Upstairs Bathroom (x = 2540..3260)
  if (showBathroom) {
    drawWallShellSection(ctx, 2540, worldW - 2540, {
      wallColor: '#DCE8ED',
      crownColor: '#EEF5F7',
      wainscotColor: '#B8D4E0',
      railColor: '#648396',
      panelStroke: 'none',
      wainscotTop: -172,
    });
    // Bathroom subway tile grid on lower wall
    ctx.save();
    ctx.strokeStyle = 'rgba(71, 105, 125, 0.24)';
    ctx.lineWidth = 1.6;
    for (let ty = -168; ty < -16; ty += 24) {
      ctx.beginPath();
      ctx.moveTo(2540, ty);
      ctx.lineTo(worldW - wallW, ty);
      ctx.stroke();
    }
    for (let tx = 2566; tx < worldW - wallW; tx += 44) {
      ctx.beginPath();
      ctx.moveTo(tx, -168);
      ctx.lineTo(tx, -16);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- STAIRCASE LANDING (x = 48..500) ---
  drawDaylightWindow(
    ctx,
    134,
    -396,
    176,
    132,
    'day',
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state.frameCount
  );

  // Descending Stairwell Opening & Wooden Balustrade (x = 104..324)
  const stairsHighlighted = state.nearbyInteractableId === 'stairs_to_downstairs';
  ctx.save();
  if (stairsHighlighted) {
    const pulse = 0.4 + Math.sin(state.frameCount * 0.12) * 0.16;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(92, -118, 244, 124, 9);
    ctx.fill();
  }
  // Darkened stairwell descent backdrop behind balusters
  ctx.fillStyle = '#3B200E';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.5;
  ctx.fillRect(108, -76, 212, 76);
  // Visual descending steps peeking down to living room
  ctx.fillStyle = '#B5743E';
  ctx.fillRect(114, -18, 132, 16);
  ctx.fillStyle = '#8F562C';
  ctx.fillRect(114, -38, 86, 18);
  ctx.fillStyle = '#6D3B18';
  ctx.fillRect(114, -58, 44, 18);

  // Wooden railing & balusters
  ctx.strokeStyle = '#4B2810';
  ctx.lineWidth = 5;
  for (let bx = 132; bx <= 304; bx += 28) {
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx, -92);
    ctx.stroke();
  }
  ctx.fillStyle = '#6E4121';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.2;
  // Top rail
  ctx.fillRect(100, -100, 228, 14);
  // Left & right newel posts
  ctx.fillRect(100, -112, 18, 112);
  ctx.fillRect(310, -112, 18, 112);

  // Small wooden "DOWNSTAIRS" sign plaque on landing wall
  ctx.fillStyle = '#FAF6EC';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(160, -158, 112, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#5D3318';
  ctx.font = '800 11px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↓ LIVING ROOM', 216, -144);
  ctx.restore();

  // Ascending 3rd Floor Staircase Doorway (x = 420..516, center 468)
  ctx.save();
  ctx.translate(420, 0);
  if (state.nearbyInteractableId === 'stairs_to_third_floor') {
    const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.lineWidth = 9;
    ctx.strokeRect(-7, -229, 110, 230);
  }
  ctx.fillStyle = '#4B2810';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.8;
  ctx.fillRect(-6, -228, 108, 228);
  // Warm open stair recess showing ascending wooden steps up to 3rd Floor
  ctx.fillStyle = '#2C1A0E';
  ctx.fillRect(0, -222, 96, 222);
  for (let st = 0; st < 6; st++) {
    const sy = -18 - st * 22;
    ctx.fillStyle = st % 2 === 0 ? '#A86834' : '#8F562C';
    ctx.fillRect(4, sy, 88, 18);
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2;
  }
  // Upper warm glow from 3rd floor hallway
  const upGlow = ctx.createLinearGradient(0, -222, 0, -130);
  upGlow.addColorStop(0, 'rgba(254, 243, 199, 0.35)');
  upGlow.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = upGlow;
  ctx.fillRect(2, -220, 92, 90);
  // Crisp "↑ 3RD FLOOR" plaque above archway
  ctx.fillStyle = '#FAF6EC';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-4, -264, 104, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#15803D';
  ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↑ 3RD FLOOR', 48, -250);
  ctx.restore();

  // --- UPPER BEDROOM HALLWAY (x = 500..2528) ---
  // Warm hallway sconces
  for (const sx of [560, 1000, 1490, 1995, 2436]) {
    drawWallSconce(ctx, sx, -286);
  }

  // Framed brother color emblems along hallway
  const frames: [number, string][] = [
    [1490, '#32CD32'],
    [1546, '#0000FF'],
  ];
  for (const [fx, col] of frames) {
    ctx.save();
    ctx.fillStyle = '#FAF6EC';
    ctx.strokeStyle = '#3B200E';
    ctx.lineWidth = 3.6;
    ctx.fillRect(fx - 22, -238, 44, 52);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fx, -214, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // All 4 Canon 2nd-Floor Bedroom Doors
  drawCharacterDoor(ctx, {
    centerX: 740,
    label: 'GRN & YEL',
    accentColor: '#32CD32',
    accentTextColor: '#14151C',
    highlighted: state.nearbyInteractableId === 'door_bedroom_green',
    frameCount: state.frameCount,
    detail: 'green_note',
  });

  drawCharacterDoor(ctx, {
    centerX: 1240,
    label: 'BLU & CYN',
    accentColor: '#1D4ED8',
    accentTextColor: '#FFFFFF',
    highlighted: state.nearbyInteractableId === 'door_bedroom_blue',
    frameCount: state.frameCount,
    detail: 'blue_placard',
  });

  drawCharacterDoor(ctx, {
    centerX: 1740,
    label: 'ORANGE',
    accentColor: '#F97316',
    accentTextColor: '#14151C',
    highlighted: state.nearbyInteractableId === 'door_bedroom_orange',
    frameCount: state.frameCount,
    detail: 'orange_stickers',
  });

  drawCharacterDoor(ctx, {
    centerX: 2240,
    label: 'ROS & BLK',
    accentColor: '#18181B',
    accentTextColor: '#FAF6EC',
    highlighted: state.nearbyInteractableId === 'door_bedroom_black',
    frameCount: state.frameCount,
    detail: 'black_hanger',
  });

  // Hallway Book Table (`hall_book_table`: x=944, y=-66, w=112)
  ctx.save();
  ctx.translate(944, 0);
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.2;
  ctx.fillRect(10, -56, 12, 56);
  ctx.fillRect(90, -56, 12, 56);
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(0, -66, 112, 13);
  // Blue's neatly stacked textbooks
  ctx.lineWidth = 2.2;
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(16, -77, 44, 11);
  ctx.fillStyle = '#16A34A';
  ctx.fillRect(20, -87, 38, 10);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(24, -96, 32, 9);
  ctx.restore();

  // Hallway Linen Cabinet (`hall_linen_cabinet`: x=1948, y=-96, w=108)
  ctx.save();
  ctx.translate(1948, 0);
  ctx.fillStyle = '#7C4620';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.4;
  ctx.fillRect(0, -96, 108, 96);
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(-4, -100, 116, 10);
  ctx.strokeStyle = '#4B2810';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(10, -82, 88, 34);
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(10, -42, 88, 34);
  // Folded towels on top
  ctx.strokeStyle = '#2A1609';
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(16, -110, 44, 10);
  ctx.fillStyle = '#93C5FD';
  ctx.fillRect(20, -119, 36, 9);
  ctx.restore();

  // --- UPSTAIRS BATHROOM (x = 2566..3212) ---
  drawDaylightWindow(
    ctx,
    2972,
    -386,
    148,
    122,
    'frosted',
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state.frameCount
  );

  // Bathroom Vanity, Mirror & 4-Brother Toothbrush Cup (`bathroom_vanity`: x=2666, y=-82, w=144)
  ctx.save();
  ctx.translate(2666, 0);
  // Oval mirror
  ctx.fillStyle = '#E0F2FE';
  ctx.strokeStyle = '#5D3318';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(72, -172, 42, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(52, -196);
  ctx.lineTo(74, -170);
  ctx.moveTo(66, -206);
  ctx.lineTo(88, -180);
  ctx.stroke();

  // Vanity cabinet
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.4;
  ctx.fillRect(0, -82, 144, 82);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-4, -84, 152, 12);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(12, -64, 54, 54);
  ctx.fillStyle = "rgba(42, 22, 9, 0.16)";
  ctx.fillRect(78, -64, 54, 54);

  // Sink faucet
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(72, -84);
  ctx.lineTo(72, -104);
  ctx.arc(66, -104, 6, 0, Math.PI, true);
  ctx.stroke();

  // Toothbrush cup holding 4 toothbrushes (Green, Blue, Orange, Black!)
  const brushes: [number, string][] = [
    [104, '#32CD32'],
    [110, '#0000FF'],
    [116, '#FFA500'],
    [122, '#18181B'],
  ];
  for (const [bx, col] of brushes) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(bx, -98);
    ctx.lineTo(bx + (bx - 113) * 0.25, -114);
    ctx.stroke();
  }
  ctx.fillStyle = '#FEF9C3';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.2;
  ctx.fillRect(100, -102, 26, 18);
  ctx.restore();

  // Wall towel bar between vanity & bathtub
  ctx.save();
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillRect(2838, -148, 56, 7);
  ctx.fillStyle = '#60A5FA';
  ctx.beginPath();
  ctx.roundRect(2848, -144, 36, 48, 4);
  ctx.fill();
  ctx.restore();

  // Bathtub & Shower Curtain (`bathroom_tub_rim`: x=2926, y=-62, w=236)
  ctx.save();
  ctx.translate(2926, 0);
  // Shower curtain rod & drawn curtain
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.6;
  ctx.fillRect(-6, -242, 248, 7);
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.roundRect(174, -236, 62, 178, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.28)';
  ctx.lineWidth = 3;
  for (let sy = 186; sy <= 224; sy += 16) {
    ctx.beginPath();
    ctx.moveTo(sy, -234);
    ctx.lineTo(sy, -60);
    ctx.stroke();
  }
  // Chrome faucet & little yellow rubber duck
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(16, -62);
  ctx.lineTo(16, -90);
  ctx.lineTo(30, -90);
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(98, -70, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(105, -77, 5, 0, Math.PI * 2);
  ctx.fill();

  // Porcelain tub body
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(0, -62, 236, 62, [8, 8, 16, 16]);
  ctx.fill();
  // Tub lip flush at y = -62
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-6, -64, 248, 12);
  ctx.restore();

  // --- FLOORS ---
  drawHardwoodFloorSegment(ctx, -320, 2540 + 320);
  // Warm hallway runner rug
  ctx.fillStyle = '#991B1B';
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 2.4;
  ctx.fillRect(360, -4, 2110, 10);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(380, -2, 2070, 4);

  // Bathroom tiled floor
  drawTiledFloorSegment(ctx, 2540, worldW - 2540 + 320, '#EBF5F8', '#BEDAE4', 46);

  // Archway between Upper Hallway & Bathroom (`x = 2528..2566, openingHeight = 232`)
  drawOpenWoodArchway(ctx, 2528, 38, 232, '#B6885A');

  drawBoundaryWalls(ctx, worldW, wallW);
  ctx.restore();
}

// ============================================================================
// 3. INDIVIDUAL BEDROOMS (Green, Blue, Orange, Black — Separate Areas)
// ============================================================================

export function drawBed(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  topY: number,
  quiltColor: string,
  pillowColor: string,
  rumpled = false
): void {
  ctx.save();
  ctx.translate(x, 0);
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3.6;

  // Headboard (right side) & footboard (left side)
  ctx.fillStyle = '#6E4121';
  ctx.beginPath();
  ctx.roundRect(width - 18, topY - 56, 18, 56 - topY, [6, 6, 0, 0]);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(0, topY - 18, 16, 18 - topY, [5, 5, 0, 0]);
  ctx.fill();

  // Bed frame
  ctx.fillStyle = '#7C4620';
  ctx.fillRect(10, topY + 26, width - 20, -topY - 26);

  // Mattress
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(14, topY, width - 28, 28);

  // Quilt blanket flush with topY
  ctx.fillStyle = quiltColor;
  ctx.beginPath();
  ctx.roundRect(12, topY, width - 74, 34, 6);
  ctx.fill();
  if (rumpled) {
    // Extra rumpled fold wave for Orange's energetic room
    ctx.beginPath();
    ctx.moveTo(42, topY + 12);
    ctx.quadraticCurveTo(78, topY + 2, 118, topY + 16);
    ctx.stroke();
  }

  // Pillow
  ctx.fillStyle = pillowColor;
  ctx.beginPath();
  ctx.ellipse(width - 44, topY - 4, 26, 13, rumpled ? -0.18 : -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBedroomEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { area } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;
  const theme = area.theme;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- ROOM PALETTE & SHELL ---
  if (theme === 'bedroom_green') {
    drawWallShellSection(ctx, 0, worldW, {
      wallColor: '#C2BD8E',
      wainscotColor: '#9A7448',
      railColor: '#5D3D1E',
    });
  } else if (theme === 'bedroom_blue') {
    drawWallShellSection(ctx, 0, worldW, {
      wallColor: '#B8C9DC',
      crownColor: '#E9F0F7',
      wainscotColor: '#7C93B0',
      railColor: '#475D7A',
    });
  } else if (theme === 'bedroom_orange') {
    drawWallShellSection(ctx, 0, worldW, {
      wallColor: '#E0B584',
      wainscotColor: '#B57946',
      railColor: '#7A451E',
    });
  } else {
    // bedroom_black: Rose & Black's Shared Room (left half warm rose, right half Black's bare original side)
    drawWallShellSection(ctx, 0, 660, {
      wallColor: '#E8C5CE',
      crownColor: '#F8ECEF',
      wainscotColor: '#BC7D8D',
      railColor: '#7C3147',
    });
    drawWallShellSection(ctx, 660, worldW - 660, {
      wallColor: '#B1ABA3',
      crownColor: '#E5E1DB',
      wainscotColor: '#6B645D',
      railColor: '#3B3632',
    });
  }

  // Shared Daylight Window (centered over bed area)
  drawDaylightWindow(
    ctx,
    712,
    -384,
    212,
    136,
    'day',
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state.frameCount
  );

  // Shared Exit Door on Left (x = 196)
  const exitAccent =
    theme === 'bedroom_green'
      ? '#32CD32'
      : theme === 'bedroom_blue'
        ? '#1D4ED8'
        : theme === 'bedroom_orange'
          ? '#F97316'
          : '#18181B';
  drawCharacterDoor(ctx, {
    centerX: 196,
    label: 'HALLWAY',
    accentColor: exitAccent,
    accentTextColor:
      theme === 'bedroom_green' || theme === 'bedroom_orange'
        ? '#14151C'
        : '#FAF6EC',
    highlighted: state.nearbyInteractableId === area.interactables[0]?.id,
    frameCount: state.frameCount,
    detail: 'exit',
  });

  // --- ROOM-SPECIFIC FURNITURE & CHARACTER DETAILS ---
  if (theme === 'bedroom_green') {
    // Framed "HOUSE RULES — DRAFT #4" Corkboard above desk + Yellow's hanging plant accent
    ctx.save();
    ctx.translate(504, -252);
    ctx.fillStyle = '#B47B46';
    ctx.strokeStyle = '#3B200E';
    ctx.lineWidth = 4.5;
    ctx.fillRect(-74, -52, 148, 104);
    ctx.fillStyle = '#FAF6EC';
    ctx.lineWidth = 2;
    ctx.fillRect(-58, -38, 66, 74);
    ctx.fillStyle = '#15803D';
    ctx.font = '900 9px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RULES v4', -25, -22);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(18, -30, 40, 36);
    ctx.fillStyle = '#BBF7D0';
    ctx.fillRect(22, 14, 34, 26);
    ctx.restore();

    // Shared Desk with Yellow's Gaming Setup (`green_desk`: x=416, y=-78, w=176)
    ctx.save();
    if (state.nearbyInteractableId === 'yellow_console_inspect') {
      const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(410, -142, 188, 144);
    }
    ctx.translate(416, 0);
    ctx.fillStyle = '#6E4121';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.5;
    ctx.fillRect(8, -68, 14, 68);
    ctx.fillRect(120, -68, 50, 68);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(0, -78, 176, 14);
    // Yellow's gaming monitor & console
    ctx.fillStyle = '#18181B';
    ctx.fillRect(54, -132, 72, 44);
    ctx.fillRect(84, -88, 12, 10);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(60, -126, 60, 32);
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(68, -116, 20, 14);
    ctx.fillStyle = '#27272A';
    ctx.fillRect(16, -90, 30, 12);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(20, -86, 8, 4);
    // Green's mug on the right corner
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(142, -94, 14, 16);
    ctx.restore();

    // Green & Yellow's Bed (`green_bed`: x=694, y=-62, w=244) with yellow throw cushion
    drawBed(ctx, 694, 244, -62, '#22C55E', '#FEF08A', false);

    // Tall Wooden Dresser (`green_dresser`: x=1054, y=-96, w=112, h=96) + Yellow's potted plant
    ctx.save();
    ctx.translate(1054, 0);
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.6;
    ctx.fillRect(0, -96, 112, 96);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(-4, -100, 120, 10);
    ctx.strokeStyle = '#4B2810';
    ctx.lineWidth = 2.4;
    for (let dy = -82; dy <= -26; dy += 28) {
      ctx.fillStyle = 'rgba(42, 22, 9, 0.16)';
      ctx.fillRect(10, dy, 92, 22);
    }
    // Potted plant (Yellow) + dumbbell (Green) on top of dresser
    ctx.fillStyle = '#B45309';
    ctx.fillRect(14, -118, 22, 18);
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.arc(25, -128, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(58, -110, 38, 6);
    ctx.fillRect(52, -116, 10, 18);
    ctx.fillRect(92, -116, 10, 18);
    ctx.restore();
  } else if (theme === 'bedroom_blue') {
    // Tall Background Bookshelf behind desk area
    ctx.save();
    ctx.translate(292, 0);
    ctx.fillStyle = '#5D3A22';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.4;
    ctx.fillRect(0, -242, 86, 242);
    const bookColors = ['#2563EB', '#1D4ED8', '#60A5FA', '#06B6D4', '#0EA5E9', '#1E40AF'];
    for (let row = 0; row < 4; row++) {
      const sy = -200 + row * 48;
      ctx.fillStyle = '#7C4D2B';
      ctx.fillRect(6, sy, 74, 8);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = bookColors[(row + b) % bookColors.length];
        ctx.fillRect(10 + b * 13, sy - 32, 11, 32);
      }
    }
    ctx.restore();

    // Neatly framed weekly study schedule on wall
    ctx.save();
    ctx.translate(500, -248);
    ctx.fillStyle = '#EFF6FF';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 4;
    ctx.fillRect(-56, -42, 112, 84);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(-50, -36, 100, 16);
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 2;
    for (let gy = -10; gy <= 28; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(-48, gy);
      ctx.lineTo(48, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Blue's Study Desk (`blue_study_desk`: x=404, y=-78, w=192)
    ctx.save();
    ctx.translate(404, 0);
    ctx.fillStyle = '#5D3A22';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.5;
    ctx.fillRect(10, -68, 14, 68);
    ctx.fillRect(136, -68, 48, 68);
    ctx.fillStyle = '#8C5B38';
    ctx.fillRect(0, -78, 192, 14);
    // Desk globe + tidy open book
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(42, -104, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(38, -106, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(34, -84, 16, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(96, -86, 46, 8);
    ctx.restore();

    // Neat Bed (`blue_bed`: x=702, y=-62, w=236) with Cyan pillow accent
    drawBed(ctx, 702, 236, -62, '#2563EB', '#CFFAFE', false);

    // Study & Sports Locker (`blue_low_bookshelf`: x=1036, y=-86, w=132, h=86) + Cyan's indoor football & gym bag
    ctx.save();
    if (state.nearbyInteractableId === 'cyan_corner_inspect') {
      const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(1028, -132, 148, 134);
    }
    ctx.translate(1036, 0);
    ctx.fillStyle = '#5D3A22';
    ctx.fillRect(0, -86, 132, 86);
    for (let row = 0; row < 2; row++) {
      const ry = -46 + row * 36;
      ctx.fillStyle = '#8C5B38';
      ctx.fillRect(6, ry, 120, 6);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#3B82F6' : '#06B6D4';
        ctx.fillRect(10 + i * 16, ry - 26, 13, 26);
      }
    }
    // Cyan's football & bright cyan gym bag resting on top
    ctx.fillStyle = '#06B6D4';
    ctx.beginPath();
    ctx.roundRect(12, -114, 58, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#0E7490';
    ctx.fillRect(28, -120, 26, 6);
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.arc(98, -102, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(98, -102, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme === 'bedroom_orange') {
    // Crooked Action Posters on wall (packed with Orange's personality)
    ctx.save();
    ctx.translate(492, -264);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-46, -54, 92, 108);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(18, -2);
    ctx.lineTo(4, -2);
    ctx.lineTo(14, 34);
    ctx.lineTo(-18, 2);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Second bright arcade poster above Orange's crate
    ctx.save();
    ctx.translate(1096, -248);
    ctx.rotate(0.05);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-40, -48, 80, 96);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -6, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-26, 24, 52, 10);
    ctx.restore();

    // Retro TV & Game Console Shelf (`orange_tv_stand`: x=412, y=-66, w=164)
    ctx.save();
    ctx.translate(412, 0);
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(0, -66, 164, 66);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(14, -44, 136, 28);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(26, -34, 8, 5);
    // Retro CRT TV resting on top
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(34, -148, 96, 82, 10);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(44, -138, 66, 56, 6);
    ctx.fill();
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(72, -148);
    ctx.lineTo(54, -176);
    ctx.moveTo(92, -148);
    ctx.lineTo(114, -174);
    ctx.stroke();
    ctx.restore();

    // Bouncy Orange Beanbag beside TV
    ctx.save();
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.ellipse(626, -24, 38, 26, 0, Math.PI, 0);
    ctx.lineTo(664, 0);
    ctx.lineTo(588, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Rumpled Bed (`orange_bed`: x=690, y=-62, w=244)
    drawBed(ctx, 690, 244, -62, '#F97316', '#FEF08A', true);

    // Packed Gear Crate + Leaned Skateboard + Comic Stack (`orange_toy_crate`: x=1054, y=-64, w=104, h=64)
    ctx.save();
    if (state.nearbyInteractableId === 'orange_gear_inspect') {
      const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(1026, -104, 140, 106);
    }
    ctx.translate(1054, 0);
    // Skateboard leaning against crate
    ctx.save();
    ctx.translate(-14, -44);
    ctx.rotate(-0.24);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-9, -46, 18, 92, 9);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#9A5B2C';
    ctx.fillRect(0, -64, 104, 64);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(0, -34, 104, 4);
    // Comic stack & trophy on top
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(8, -74, 30, 10);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(10, -83, 26, 9);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(56, -92);
    ctx.lineTo(80, -92);
    ctx.lineTo(74, -72);
    ctx.lineTo(62, -72);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(58, -72, 20, 8);
    ctx.restore();
  } else {
    // bedroom_black — Rose & Black's Room (Canon Original State)
    // Left Half: Rose's framed T-shirt design pinboard + Rose's bed (`rose_bed`: x=394, w=236, topY=-62)
    ctx.save();
    ctx.translate(512, -252);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-58, -42, 116, 84);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-44, -22, 24, 32);
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(-12, -22, 24, 32);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(20, -22, 24, 32);
    ctx.restore();

    drawBed(ctx, 394, 236, -62, '#F43F5E', '#FFE4E6', false);

    // Subtle tonal dividing line on the wall between Rose's half (left) and Black's bare half (right)
    ctx.fillStyle = 'rgba(24, 24, 27, 0.14)';
    ctx.fillRect(658, -492, 4, 492);

    // Right Half: Black's canon original side — STRICTLY BARE FLOOR + LONE FLAT FLOOR PILLOW (NO BED, NO FURNITURE!)
    ctx.save();
    if (state.nearbyInteractableId === 'black_floor_pillow') {
      const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(884, -30, 88, 32);
    }
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.ellipse(928, -9, 34, 10, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3F3F46';
    ctx.beginPath();
    ctx.ellipse(926, -12, 24, 5, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- FLOOR & BEDROOM RUG ---
  drawHardwoodFloorSegment(ctx, -320, worldW + 640);
  if (theme === 'bedroom_black') {
    // Only Rose's half has a small rug — Black's floor remains completely bare
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(374, -4, 268, 9);
  } else {
    ctx.fillStyle = exitAccent;
    ctx.fillRect(640, -4, 340, 9);
  }

  drawBoundaryWalls(ctx, worldW, wallW);
  ctx.restore();
}
