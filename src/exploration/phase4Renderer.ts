import type { ArenaWeather } from '../engine/types';
import { getExplorationOutdoorWeather } from './explorationWeatherRenderer';
import {
  drawDistantConiferForest,
  drawGreensHatchbackCar,
  drawHighlightFrame,
  drawLeafyTree,
  drawSunnySuburbanSky,
  drawWoodenFenceBand,
} from './exteriorAndUtilityRenderer';
import { DEFAULT_WORLD_MINUTES, getWindowLightingSpec } from './worldTime';
import { AreaId, ExplorationState } from './types';

// ============================================================================
// PHASE 4 ENVIRONMENT RENDERERS
// Neighbourhood Street & Silver's Waffle Stand, School Grounds & Brick Yard,
// School Hallway, and Canon Classrooms (Rooms 104, 105, 106)
// ============================================================================

export function isClassroomArea(areaId: AreaId): boolean {
  return (
    areaId === 'classroom_year10' ||
    areaId === 'classroom_year13' ||
    areaId === 'classroom_detention'
  );
}

export function drawUnionJackFlagpole(
  ctx: CanvasRenderingContext2D,
  x: number,
  frameCount: number,
  viewLeft = -Infinity,
  viewRight = Infinity
): void {
  if (x + 120 < viewLeft || x - 40 > viewRight) return;
  ctx.save();
  ctx.translate(x, 0);

  // Stone base plinth
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-14, -14, 28, 14);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-10, -22, 20, 8);

  // Sleek silver flagpole & brass finial
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-3.5, -310, 7, 290);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0.5, -310, 3, 290);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, -316, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Gently waving lineless UK Union Jack flag (matching official COLOURS map)
  const fw = 76;
  const fh = 44;
  const wave = Math.sin(frameCount * 0.07) * 2.5;
  ctx.save();
  ctx.translate(3, -304);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(fw * 0.5, -wave, fw, wave * 0.7);
  ctx.lineTo(fw, fh + wave * 0.7);
  ctx.quadraticCurveTo(fw * 0.5, fh - wave, 0, fh);
  ctx.closePath();
  ctx.clip();

  // Royal Navy field
  ctx.fillStyle = '#012169';
  ctx.fillRect(0, -6, fw, fh + 12);

  // White St Andrew's & St Patrick's diagonal saltire
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(fw + 4, fh + 2);
  ctx.moveTo(fw + 4, -2);
  ctx.lineTo(-4, fh + 2);
  ctx.stroke();

  // Red diagonal saltire
  ctx.strokeStyle = '#C8102E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(fw + 4, fh + 2);
  ctx.moveTo(fw + 4, -2);
  ctx.lineTo(-4, fh + 2);
  ctx.stroke();

  // White St George's fimbriation cross
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, fh * 0.5 - 7, fw, 14);
  ctx.fillRect(fw * 0.5 - 7, -4, 14, fh + 8);

  // Red St George's cross
  ctx.fillStyle = '#C8102E';
  ctx.fillRect(0, fh * 0.5 - 4.2, fw, 8.4);
  ctx.fillRect(fw * 0.5 - 4.2, -4, 8.4, fh + 8);
  ctx.restore();

  ctx.restore();
}

export function drawCitySkyline(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  viewLeft: number,
  viewRight: number,
  alpha = 1
): void {
  if (endX + 200 < viewLeft || startX - 200 > viewRight) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Clean lineless flat-shaded angled white/grey skyscrapers matching the "CITY" cluster on the official COLOURS map
  const towers: {
    offset: number;
    w: number;
    h: number;
    sideW: number;
    taper?: number;
    spire?: boolean;
  }[] = [
    { offset: 40, w: 66, h: 250, sideW: 22 },
    { offset: 145, w: 54, h: 310, sideW: 18, taper: 12 },
    { offset: 250, w: 94, h: 375, sideW: 30 },
    { offset: 390, w: 72, h: 435, sideW: 26, spire: true },
    { offset: 530, w: 84, h: 410, sideW: 24, taper: 26 },
    { offset: 685, w: 62, h: 280, sideW: 20 },
    { offset: 795, w: 58, h: 350, sideW: 20, taper: 16 },
    { offset: 910, w: 74, h: 330, sideW: 24, spire: true },
  ];

  const span = 1040;
  const firstCluster = Math.floor((Math.max(startX, viewLeft - 240) - startX) / span) * span + startX;

  for (let base = firstCluster; base < endX; base += span) {
    for (const t of towers) {
      const tx = base + t.offset;
      if (tx < startX - 80 || tx > endX + 80) continue;
      if (tx + t.w + t.sideW < viewLeft || tx - 20 > viewRight) continue;
      const topY = -t.h;
      const taper = t.taper ?? 0;

      // Front bright plane
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx + taper, topY);
      ctx.lineTo(tx + t.w - taper, topY);
      ctx.lineTo(tx + t.w, 0);
      ctx.closePath();
      ctx.fill();

      // Shaded right 3D plane
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(tx + t.w, 0);
      ctx.lineTo(tx + t.w - taper, topY);
      ctx.lineTo(tx + t.w - taper + t.sideW, topY + 14);
      ctx.lineTo(tx + t.w + t.sideW, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle clean roof bevel
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(tx + taper, topY);
      ctx.lineTo(tx + taper + t.sideW * 0.7, topY - 10);
      ctx.lineTo(tx + t.w - taper + t.sideW, topY + 14);
      ctx.lineTo(tx + t.w - taper, topY);
      ctx.closePath();
      ctx.fill();

      // Optional skyscraper spire
      if (t.spire) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(tx + t.w * 0.5 - 2, topY - 48, 4, 48);
      }

      // Clean muted window bands (very subtle, zero heavy borders)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      for (let wy = topY + 26; wy < -60; wy += 24) {
        const inset = taper + 10;
        const ww = Math.max(12, t.w - inset * 2);
        ctx.fillRect(tx + inset, wy, ww, 9);
      }
    }
  }
  ctx.restore();
}

export function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  viewLeft: number,
  viewRight: number,
  worldMinutes = DEFAULT_WORLD_MINUTES,
  weather?: ArenaWeather | null
): void {
  if (x + 150 < viewLeft || x - 150 > viewRight) return;
  const light = getWindowLightingSpec(worldMinutes, weather);
  ctx.save();
  ctx.translate(x, 0);

  // Warm lineless streetlamp glow cone & pavement pool at evening/night (drawn cleanly behind actors)
  if (light.lampGlowAlpha > 0.05) {
    const a = light.lampGlowAlpha;
    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(30, -259);
    ctx.lineTo(54, -259);
    ctx.lineTo(148, 0);
    ctx.lineTo(-56, 0);
    ctx.closePath();
    ctx.fill();

    // Soft golden pool on the pavement
    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(44, 0, 96, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft outer halo around lantern head
    ctx.fillStyle = `rgba(254, 240, 138, ${(a * 0.34).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(42, -266, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Strictly lineless pole, base, arched arm, and lamp head
  ctx.fillStyle = '#475569';
  ctx.fillRect(-5, -268, 10, 268);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-12, -22, 24, 22);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(-5, -268, 3, 246);

  // Flat-fill curved arm (zero dark outline)
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-3, -268);
  ctx.quadraticCurveTo(22, -290, 46, -272);
  ctx.lineTo(42, -266);
  ctx.quadraticCurveTo(22, -280, 3, -264);
  ctx.closePath();
  ctx.fill();

  // Lamp housing cap + lit bulb lens
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(26, -276, 32, 9, [5, 5, 2, 2]);
  ctx.fill();
  ctx.fillStyle = light.lampGlowAlpha > 0.25 ? '#FEF9C3' : '#FEF08A';
  ctx.beginPath();
  ctx.roundRect(29, -269, 26, 11, [2, 2, 5, 5]);
  ctx.fill();
  ctx.restore();
}

function drawWoodenPicnicTable(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number
): void {
  ctx.save();
  ctx.translate(x, 0);
  ctx.strokeStyle = '#2A1609';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#7C4620';
  // A-frame legs
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(36, -54);
  ctx.lineTo(48, -54);
  ctx.lineTo(28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width - 16, 0);
  ctx.lineTo(width - 36, -54);
  ctx.lineTo(width - 48, -54);
  ctx.lineTo(width - 28, 0);
  ctx.closePath();
  ctx.fill();
  // Seat planks
  ctx.fillStyle = '#A86D3A';
  ctx.fillRect(2, -28, width - 4, 10);
  // Top plank (`y = -54` matches platform collider!)
  ctx.fillStyle = '#B47B46';
  ctx.fillRect(0, -54, width, 14);
  // Tiny maple syrup bottle & napkin holder
  ctx.fillStyle = '#D97706';
  ctx.fillRect(width * 0.5 - 12, -74, 12, 20);
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(width * 0.5 + 8, -68, 16, 14);
  ctx.restore();
}

export function drawParkBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  width: number,
  topY: number,
  slatColor = '#A86D3A'
): void {
  ctx.save();
  ctx.translate(x, 0);
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3;
  // Iron legs
  ctx.fillStyle = '#334155';
  ctx.fillRect(12, topY + 6, 10, -topY - 6);
  ctx.fillRect(width - 22, topY + 6, 10, -topY - 6);
  // Backrest slats
  ctx.fillStyle = slatColor;
  ctx.fillRect(6, topY - 34, width - 12, 12);
  ctx.fillRect(6, topY - 18, width - 12, 12);
  // Seat plank (matches platform topY)
  ctx.fillRect(0, topY, width, 14);
  ctx.restore();
}

export function drawWallClock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  hourAngle: number,
  minuteAngle: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#FAF6EC';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // 12/3/6/9 ticks
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - 6), Math.sin(a) * (radius - 6));
    ctx.lineTo(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2));
    ctx.stroke();
  }

  // Hour hand
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hourAngle) * (radius * 0.52), Math.sin(hourAngle) * (radius * 0.52));
  ctx.stroke();

  // Minute hand
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(minuteAngle) * (radius * 0.74), Math.sin(minuteAngle) * (radius * 0.74));
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRoute16BusShelter(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  stopLabel: string,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawHighlightFrame(ctx, frameCount, leftX - 8, -210, 242, 212);
  }
  ctx.translate(leftX, 0);
  // Tinted glass back panels
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.4;
  ctx.fillRect(10, -184, 204, 184);
  // Steel posts
  ctx.fillStyle = '#334155';
  for (const px of [6, 110, 208]) {
    ctx.fillRect(px, -196, 10, 196);
  }
  // Roof canopy (`y = -196`, width = 224)
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(0, -196, 224, 16, 4);
  ctx.fill();
  // Timetable lightbox (positioned cleanly above bench backrest)
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(130, -174, 66, 76);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(130, -174, 66, 17);
  ctx.fillStyle = '#FAF6EC';
  ctx.font = '900 9px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROUTE 16', 163, -165);
  ctx.fillStyle = '#14151C';
  ctx.font = '800 7px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(stopLabel, 163, -148);
  ctx.fillStyle = '#475569';
  for (let ly = -136; ly <= -110; ly += 10) {
    ctx.fillRect(138, ly, 50, 4);
  }
  // Bus bench (`y = -46`, x = leftX + 34, width = 152)
  drawParkBench(ctx, 34, 152, -46, '#2563EB');

  // Bus Stop Flag Pole
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.2;
  ctx.fillRect(238, -228, 8, 228);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(218, -236, 48, 32);
  ctx.fillStyle = '#FAF6EC';
  ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BUS 16', 242, -220);
  ctx.restore();
}

function drawBurgundyClassroomDoor(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  roomCode: string,
  roomLabel: string,
  highlighted: boolean,
  frameCount: number
): void {
  const left = centerX - 55;
  ctx.save();
  if (highlighted) {
    drawHighlightFrame(ctx, frameCount, left - 12, -242, 134, 244);
  }
  ctx.translate(left, 0);

  // Outer cream timber frame
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.6;
  ctx.fillRect(-8, -234, 126, 234);

  // Deep burgundy school door leaf
  ctx.fillStyle = '#6B1D2A';
  ctx.fillRect(0, -226, 110, 226);

  // Frosted glass corridor window
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(18, -206, 74, 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -148);
  ctx.lineTo(54, -196);
  ctx.moveTo(46, -148);
  ctx.lineTo(72, -196);
  ctx.stroke();

  // Lower door panel trim
  ctx.strokeStyle = '#4A121C';
  ctx.lineWidth = 2.8;
  ctx.fillStyle = "rgba(20, 21, 28, 0.14)";
  ctx.fillRect(18, -112, 74, 90);

  // Brass handle
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2.4;
  ctx.fillRect(86, -106, 14, 7);

  // Crisp white room plaque above door
  ctx.fillStyle = '#FAF6EC';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(4, -264, 102, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#14151C';
  ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roomCode, 55, -255);
  ctx.fillStyle = '#991B1B';
  ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(roomLabel, 55, -244);
  ctx.restore();
}

// ============================================================================
// 1. NEIGHBOURHOOD STREET & SILVER'S WAFFLE STAND (`neighbourhood_street`)
// ============================================================================

export function drawNeighbourhoodStreetEnvironment(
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

  // 1. Time-of-Day & Weather Sky, Distant Forest (West), Distant City Skyline (East) & Rolling Hills
  const streetWeather = getExplorationOutdoorWeather(state);
  drawSunnySuburbanSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    streetWeather,
    state
  );
  drawDistantConiferForest(ctx, -200, 320, viewLeft, viewRight);
  drawCitySkyline(ctx, 3260, worldW + 260, viewLeft, viewRight, 0.65);

  // Leafy trees along Oak Lane & School Approach
  drawLeafyTree(ctx, 460, 0.92, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 1210, 1.05, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawLeafyTree(ctx, 2740, 1.0, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 3360, 0.94, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawLeafyTree(ctx, 4080, 0.88, '#22C55E', '#15803D', viewLeft, viewRight);

  // Wooden garden fences between cottages & waffle plaza
  drawWoodenFenceBand(ctx, 48, 280, 104, viewLeft, viewRight);
  drawWoodenFenceBand(ctx, 1040, 1380, 104, viewLeft, viewRight);
  drawWoodenFenceBand(ctx, 2600, 2900, 104, viewLeft, viewRight);

  // Street lamps along the avenue (glow in dusk/night AND overcast/fog/rain/storm)
  for (const lx of [580, 1310, 2190, 2870, 3840]) {
    drawStreetLamp(ctx, lx, viewLeft, viewRight, state.worldMinutes, streetWeather);
  }

  // 2. RETURN SIGNPOST TO GREEN'S HOUSE (`street_return_greens_yard`: x=190)
  if (viewLeft < 320) {
    ctx.save();
    if (state.nearbyInteractableId === 'street_return_greens_yard') {
      drawHighlightFrame(ctx, frameCount, 122, -216, 140, 218);
    }
    ctx.translate(190, 0);
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(-6, -206, 12, 206);

    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(58, -196);
    ctx.lineTo(-42, -196);
    ctx.lineTo(-62, -181);
    ctx.lineTo(-42, -166);
    ctx.lineTo(58, -166);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("← GREEN'S HOUSE", 2, -181);

    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-42, -154, 84, 20);
    ctx.fillStyle = '#14151C';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OAK LANE · NO. 16', 0, -144);
    ctx.restore();
  }

  // 3. SUBURBAN COTTAGE, BROWN'S HOUSE (Official Map) & ROYAL MAIL POSTBOX (x = 280..750)
  if (viewRight > 270 && viewLeft < 760) {
    ctx.save();
    // Cottage 1 (Warm Cream)
    ctx.fillStyle = '#F5E6CC';
    ctx.fillRect(290, -252, 184, 252);
    // Cottage 2 — Brown's House (matches "Brown ->" near Oak Lane on official COLOURS map)
    if (state.nearbyInteractableId === 'browns_house_sign') {
      drawHighlightFrame(ctx, frameCount, 466, -272, 202, 274);
    }
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(474, -264, 186, 264);
    ctx.fillStyle = '#734821';
    ctx.fillRect(474, -24, 186, 24);
    // Pitched roofs
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(276, -248);
    ctx.lineTo(382, -334);
    ctx.lineTo(486, -248);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4E3119';
    ctx.beginPath();
    ctx.moveTo(462, -260);
    ctx.lineTo(567, -346);
    ctx.lineTo(672, -260);
    ctx.closePath();
    ctx.fill();
    // Cottage windows & front doors (clean lineless frames; warm amber glow at evening/night/bad weather)
    const cottageLight = getWindowLightingSpec(state.worldMinutes, streetWeather);
    const cottageGlass = cottageLight.exteriorWarmAlpha > 0.35 ? '#FDE047' : '#BAE6FD';
    for (const [wx, wy] of [
      [314, -220],
      [402, -220],
      [314, -134],
      [498, -230],
      [584, -230],
      [584, -138],
    ] as [number, number][]) {
      if (cottageLight.exteriorWarmAlpha > 0.35) {
        ctx.fillStyle = `rgba(254, 240, 138, ${(cottageLight.exteriorWarmAlpha * 0.22).toFixed(3)})`;
        ctx.fillRect(wx - 10, wy - 10, 70, 76);
      }
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(wx - 4, wy - 4, 58, 64);
      ctx.fillStyle = cottageGlass;
      ctx.fillRect(wx, wy, 50, 56);
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(wx + 23, wy, 4, 56);
      ctx.fillRect(wx, wy + 26, 50, 4);
    }
    // Cottage front doors
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(404, -112, 48, 112);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(504, -112, 48, 112);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(542, -56, 4, 0, Math.PI * 2);
    ctx.fill();
    // Brown's House Wooden Nameplate Sign above door
    ctx.fillStyle = '#4E3119';
    ctx.beginPath();
    ctx.roundRect(496, -150, 68, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BROWN', 530, -138);

    // Classic Red Postbox (x = 706)
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(688, -112, 38, 112, [18, 18, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.fillRect(695, -86, 24, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(697, -70, 20, 24);
    ctx.restore();
  }

  // 4. OAK LANE BUS STOP SHELTER (`bus_stop_timetable`: x=900, roof y=-196, bench y=-46)
  if (viewRight > 760 && viewLeft < 1070) {
    drawRoute16BusShelter(
      ctx,
      786,
      'OAK LANE',
      state.nearbyInteractableId === 'bus_stop_timetable',
      frameCount
    );
  }

  // 5. SILVER'S WAFFLE STAND PLAZA (x = 1400..2240)
  if (viewRight > 1380 && viewLeft < 2260) {
    ctx.save();
    // Left & Right wooden picnic benches
    drawWoodenPicnicTable(ctx, 1410, 144);
    drawWoodenPicnicTable(ctx, 2070, 144);

    // Chalkboard A-Frame Menu (`waffle_menu_board`: x=1612)
    ctx.save();
    if (state.nearbyInteractableId === 'waffle_menu_board') {
      drawHighlightFrame(ctx, frameCount, 1564, -144, 98, 146);
    }
    ctx.translate(1612, 0);
    ctx.fillStyle = '#6E4121';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.fillRect(-40, -132, 80, 118);
    // Legs
    ctx.fillRect(-38, -14, 10, 14);
    ctx.fillRect(28, -14, 10, 14);
    // Dark slate chalkboard surface
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-34, -124, 68, 102);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.fillText('WAFFLES', 0, -108);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.fillText('60% OFF!', 0, -90);
    ctx.fillStyle = '#4ADE80';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.fillText('£54.99', 0, -72);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('(WITH DISCOUNT)', 0, -56);
    // Crumpled red Rose protest flyer taped to bottom corner!
    ctx.save();
    ctx.translate(16, -34);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#FECDD3';
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 2;
    ctx.fillRect(-32, -13, 64, 26);
    ctx.fillStyle = '#9F1239';
    ctx.font = '900 7.5px "Bricolage Grotesque", sans-serif';
    ctx.fillText('NO MORE', 0, -4);
    ctx.fillText('WAFFLES! -R', 0, 6);
    ctx.restore();
    ctx.restore();

    // SILVER'S WAFFLE STAND KIOSK (`waffle_stand_counter_inspect`: x=1840)
    ctx.save();
    if (state.nearbyInteractableId === 'waffle_stand_counter_inspect') {
      drawHighlightFrame(ctx, frameCount, 1640, -278, 400, 280);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    // Main kiosk shell
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1674, -258, 332, 258);
    // Warm cream interior behind open serving hatch
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(1692, -192, 296, 116);
    // Decorative waffle grid wall tile inside kiosk
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gx = 1712; gx < 1988; gx += 24) {
      ctx.moveTo(gx, -192);
      ctx.lineTo(gx, -76);
    }
    for (let gy = -172; gy < -76; gy += 24) {
      ctx.moveTo(1692, gy);
      ctx.lineTo(1988, gy);
    }
    ctx.stroke();

    // Two gleaming chrome waffle irons + golden waffle stack + steam wisps
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.8;
    for (const ix of [1736, 1814]) {
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(ix, -104, 56, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(ix + 6, -112, 44, 10);
      // Animated subtle steam wisps
      const steamOffset = ((frameCount * 0.6 + ix) % 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ix + 22, -116 - steamOffset * 0.4);
      ctx.quadraticCurveTo(ix + 16, -126 - steamOffset * 0.4, ix + 24, -134 - steamOffset * 0.4);
      ctx.stroke();
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2.8;
    }

    // Golden waffle stack & "FEELING WAFFLEY!" counter card
    ctx.fillStyle = '#F59E0B';
    for (let wy = -84; wy >= -104; wy -= 10) {
      ctx.beginPath();
      ctx.roundRect(1892, wy, 40, 10, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(1942, -116, 38, 40);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 6.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FEELING', 1961, -101);
    ctx.fillText('WAFFLEY!', 1961, -90);

    // Metallic silver front counter (`y = -76` matches platform collider!)
    ctx.fillStyle = '#CBD5E1';
    ctx.lineWidth = 3.6;
    ctx.fillRect(1680, -76, 320, 76);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(1674, -76, 332, 14);
    // Silver emblem medallion on front panel
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(1780, -52, 120, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.fillText('ONLY £54.99!', 1840, -35);

    // Striped Yellow & Silver Awning (`y = -206` matches platform collider!)
    const awningLeft = 1648;
    const awningW = 384;
    const stripeCount = 12;
    const stripeW = awningW / stripeCount;
    for (let i = 0; i < stripeCount; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#FACC15' : '#E2E8F0';
      ctx.fillRect(awningLeft + i * stripeW, -206, stripeW, 30);
    }
    // Marquee Header Sign above awning
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(1692, -268, 296, 48, 8);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 20px "Bricolage Grotesque", sans-serif';
    ctx.fillText("SILVER'S WAFFLE STAND", 1840, -244);

    // Update 2D.3 Phase 1 — Persistent espresso carafe & festive bunting once Silver's Coffee Run is complete
    if (state.explorationProgress?.worldFlags?.errand_silver_coffee_done) {
      // Gleaming brass espresso carafe & steaming mug on the left serving counter
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(1700, -104, 24, 28, 4);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(1703, -108, 18, 6);
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.roundRect(1728, -94, 14, 18, 3);
      ctx.fill();
      // Gentle espresso steam curl
      const coffeeSteam = (frameCount * 0.5) % 18;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1735, -98 - coffeeSteam * 0.35);
      ctx.quadraticCurveTo(1731, -106 - coffeeSteam * 0.35, 1737, -113 - coffeeSteam * 0.35);
      ctx.stroke();

      // Cheerful café pennant bunting hung neatly beneath the awning eaves
      const cafeFlags = ['#EA580C', '#FACC15', '#10B981', '#38BDF8', '#F43F5E', '#A855F7'];
      for (let i = 0; i < 9; i += 1) {
        const fx = 1664 + i * 38;
        ctx.fillStyle = cafeFlags[i % cafeFlags.length];
        ctx.beginPath();
        ctx.moveTo(fx, -176);
        ctx.lineTo(fx + 26, -176);
        ctx.lineTo(fx + 13, -160);
        ctx.closePath();
        ctx.fill();
      }
      // Small "+ FRESH COFFEE!" corner badge on the marquee
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.roundRect(1916, -280, 90, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#ECFCCB';
      ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
      ctx.fillText('+ FRESH ROAST!', 1961, -270);
    }
    ctx.restore();
    ctx.restore();
  }

  // 6. GREEN'S CAR PULL-IN BAY (`waffle_greens_car`: center x=2420)
  if (viewRight > 2240 && viewLeft < 2620) {
    drawGreensHatchbackCar(
      ctx,
      2258,
      state.nearbyInteractableId === 'waffle_greens_car',
      frameCount
    );
  }

  // 7. HIGH SCHOOL APPROACH — ZEBRA CROSSING, BRICK WALL, SCHOOL GATES & TOWN SIGNPOST
  if (viewRight > 2890) {
    // Belisha Beacon at zebra crossing (x = 2948)
    ctx.save();
    ctx.fillStyle = '#14151C';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.8;
    for (let by = -148; by < 0; by += 24) {
      ctx.fillStyle = Math.abs(by / 24) % 2 === 0 ? '#FAF6EC' : '#14151C';
      ctx.fillRect(2942, by, 12, 24);
    }
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(2948, -162, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Oak Lane Woodland Trailhead Archway (`oak_lane_woodland_path`: x = 3080) — strictly lineless
    if (viewRight > 2990 && viewLeft < 3165) {
      ctx.save();
      const tx = 3080;
      if (state.nearbyInteractableId === 'oak_lane_woodland_path') {
        const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.2 + pulse * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(tx - 54, -196, 108, 198, 14);
        ctx.fill();
      }
      // Woodland pines peeking behind the north footpath opening
      ctx.fillStyle = '#1E4D36';
      ctx.beginPath();
      ctx.roundRect(tx - 36, -158, 72, 158, 10);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.moveTo(tx - 8, -150);
      ctx.lineTo(tx - 30, -74);
      ctx.lineTo(tx + 14, -74);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.moveTo(tx + 14, -138);
      ctx.lineTo(tx - 6, -68);
      ctx.lineTo(tx + 34, -68);
      ctx.closePath();
      ctx.fill();
      // Gravel footpath leading north into the woods
      ctx.fillStyle = '#C99E6B';
      ctx.beginPath();
      ctx.moveTo(tx - 24, 0);
      ctx.lineTo(tx + 24, 0);
      ctx.lineTo(tx + 12, -56);
      ctx.lineTo(tx - 12, -56);
      ctx.closePath();
      ctx.fill();
      // Cedar archway posts & lintel
      ctx.fillStyle = '#5C3418';
      ctx.beginPath();
      ctx.roundRect(tx - 46, -178, 14, 178, 4);
      ctx.roundRect(tx + 32, -178, 14, 178, 4);
      ctx.fill();
      ctx.fillStyle = '#8C5328';
      ctx.fillRect(tx - 46, -178, 5, 178);
      ctx.fillRect(tx + 32, -178, 5, 178);
      ctx.fillStyle = '#7C4620';
      ctx.beginPath();
      ctx.roundRect(tx - 52, -190, 104, 22, 6);
      ctx.fill();
      // Leaf accents & sign plaque
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.arc(tx - 44, -188, 10, 0, Math.PI * 2);
      ctx.arc(tx + 44, -188, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEFCE8';
      ctx.beginPath();
      ctx.roundRect(tx - 38, -186, 76, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FOREST PATH', tx, -179);
      ctx.restore();
    }

    // COLOURS High School Route 16 Bus Stop Shelter (`bus_stop_school_gates`: x=3242, roof y=-196, bench y=-46)
    drawRoute16BusShelter(
      ctx,
      3130,
      'HIGH SCHOOL',
      state.nearbyInteractableId === 'bus_stop_school_gates',
      frameCount
    );

    // UK Union Jack Flagpole standing outside COLOURS High School (official COLOURS map detail)
    drawUnionJackFlagpole(ctx, 3425, frameCount, viewLeft, viewRight);

    // COLOURS High School Main Gate Pillars & Archway (`school_front_gates`: x=3630)
    ctx.save();
    if (state.nearbyInteractableId === 'school_front_gates') {
      drawHighlightFrame(ctx, frameCount, 3496, -286, 268, 288);
    }
    // Open iron gates inside archway
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let gx = 3558; gx <= 3702; gx += 18) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, -190);
    }
    ctx.moveTo(3548, -184);
    ctx.lineTo(3712, -184);
    ctx.moveTo(3548, -56);
    ctx.lineTo(3712, -56);
    ctx.stroke();
    // Brick pillars
    ctx.fillStyle = '#A64B3A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    for (const px of [3506, 3710]) {
      ctx.fillRect(px, -214, 44, 214);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px - 6, -226, 56, 14);
      ctx.fillStyle = '#A64B3A';
    }
    // Overhead Crimson & Gold Crest Banner
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.roundRect(3512, -274, 236, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 15px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLOURS HIGH SCHOOL', 3630, -252);
    ctx.restore();

    // Far-East Phase 5 Town Centre Signpost (`town_centre_signpost`: x=3980)
    ctx.save();
    if (state.nearbyInteractableId === 'town_centre_signpost') {
      drawHighlightFrame(ctx, frameCount, 3910, -216, 146, 218);
    }
    ctx.translate(3980, 0);
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(-6, -206, 12, 206);

    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(-56, -196);
    ctx.lineTo(44, -196);
    ctx.lineTo(64, -181);
    ctx.lineTo(44, -166);
    ctx.lineTo(-56, -166);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAINBOW MART →', -2, -181);

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-52, -158);
    ctx.lineTo(40, -158);
    ctx.lineTo(58, -144);
    ctx.lineTo(40, -130);
    ctx.lineTo(-52, -130);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TOWN CENTRE →', -4, -144);
    ctx.restore();
  }

  // 8. GROUND LAYER: PAVED FOOTPATH + CURB + ASPHALT ROAD + ZEBRA STRIPES
  const gx0 = Math.max(-320, viewLeft - 40);
  const gx1 = Math.min(worldW + 320, viewRight + 40);
  const gw = Math.max(0, gx1 - gx0);
  if (gw > 0) {
    // Footpath paving slabs
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(gx0, 0, gw, 36);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(gx0, 36, gw, 12);
    // Asphalt road
    ctx.fillStyle = '#334155';
    ctx.fillRect(gx0, 48, gw, 272);
    // Road dashed centre line
    ctx.fillStyle = '#FAF6EC';
    const firstDash = Math.floor(gx0 / 120) * 120;
    for (let dx = firstDash; dx <= gx1; dx += 120) {
      ctx.fillRect(dx, 108, 62, 7);
    }
    // Painted white zebra crossing stripes at x = 2940..3090
    if (viewRight > 2920 && viewLeft < 3120) {
      ctx.fillStyle = '#FAF6EC';
      for (let sy = 56; sy <= 148; sy += 22) {
        ctx.fillRect(2950, sy, 130, 12);
      }
    }
    // Crisp floor-line edge
  }

  ctx.restore();
}

// ============================================================================
// 2. COLOURS HIGH SCHOOL GROUNDS & BRICK YARD (`school_grounds`)
// ============================================================================

export function drawSchoolGroundsEnvironment(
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

  // 1. Time-of-Day & Weather Sky + Campus Trees + Courtyard Lamps
  const schoolWeather = getExplorationOutdoorWeather(state);
  const schoolLight = getWindowLightingSpec(state.worldMinutes, schoolWeather);
  drawSunnySuburbanSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    schoolWeather,
    state
  );
  drawLeafyTree(ctx, 380, 0.96, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 1080, 1.04, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawLeafyTree(ctx, 2320, 0.95, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 3270, 0.9, '#4ADE80', '#16A34A', viewLeft, viewRight);
  for (const lx of [520, 1180, 2280, 3040]) {
    drawStreetLamp(ctx, lx, viewLeft, viewRight, state.worldMinutes, schoolWeather);
  }

  // 2. FRONT EXIT GATES & CAR PARK (x = 0..1180)
  if (viewLeft < 1200) {
    // Iron perimeter fence behind car park
    ctx.save();
    ctx.fillStyle = '#A64B3A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillRect(290, -56, 870, 56);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let rx = 310; rx <= 1140; rx += 24) {
      ctx.moveTo(rx, -56);
      ctx.lineTo(rx, -132);
    }
    ctx.moveTo(294, -120);
    ctx.lineTo(1156, -120);
    ctx.stroke();
    ctx.restore();

    // West Exit Gates back to Neighbourhood Street (`school_gates_to_street`: x=200)
    ctx.save();
    if (state.nearbyInteractableId === 'school_gates_to_street') {
      drawHighlightFrame(ctx, frameCount, 106, -242, 190, 244);
    }
    ctx.fillStyle = '#A64B3A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;
    ctx.fillRect(114, -206, 38, 206);
    ctx.fillRect(250, -206, 38, 206);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(126, -238, 150, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← OAK LANE EXIT', 201, -223);
    ctx.restore();

    // Green's Car in Car Park Bay (`school_greens_car`: center x=640)
    drawGreensHatchbackCar(
      ctx,
      478,
      state.nearbyInteractableId === 'school_greens_car',
      frameCount
    );

    // Student Bike Racks (`bike_rack_ledge`: x=910..1096, y=-52)
    ctx.save();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(910, -52, 186, 12);
    for (const bx of [936, 986, 1036, 1076]) {
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx, -48);
      ctx.stroke();
    }
    // Parked colourful student bikes
    for (const [cx, frameCol] of [
      [964, '#2563EB'],
      [1048, '#F97316'],
    ] as [number, string][]) {
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(cx - 18, -18, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 18, -18, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx - 18, -18);
      ctx.lineTo(cx, -38);
      ctx.lineTo(cx + 18, -18);
      ctx.moveTo(cx - 4, -44);
      ctx.lineTo(cx + 8, -44);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. GRAND RED-BRICK COLOURS HIGH SCHOOL MAIN FACADE (x = 1180..2360)
  if (viewRight > 1160 && viewLeft < 2380) {
    ctx.save();
    // Main red-brick school building
    ctx.fillStyle = '#B45348';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 4;
    ctx.fillRect(1260, -376, 960, 376);

    // Cream limestone stringcourse & cornice bands
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(1254, -382, 972, 18);
    ctx.fillRect(1260, -214, 960, 14);

    // Pitched slate roof + central clock tower gable
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(1236, -382);
    ctx.lineTo(1310, -452);
    ctx.lineTo(2170, -452);
    ctx.lineTo(2244, -382);
    ctx.closePath();
    ctx.fill();

    // Central clock pediment
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(1588, -374);
    ctx.lineTo(1740, -478);
    ctx.lineTo(1892, -374);
    ctx.closePath();
    ctx.fill();
    // School Clock (3:45)
    drawWallClock(ctx, 1740, -412, 26, (3.75 / 12) * Math.PI * 2 - Math.PI / 2, (45 / 60) * Math.PI * 2 - Math.PI / 2);

    // Crimson & gold school header banner
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.roundRect(1600, -310, 280, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 18px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLOURS HIGH SCHOOL', 1740, -288);

    // Two storeys of symmetrical tall multi-pane classroom windows (lineless + warm evening/night glow)
    const schoolWindowsLit = schoolLight.exteriorWarmAlpha > 0.24;
    for (const wx of [1302, 1408, 1514, 1902, 2008, 2114]) {
      for (const wy of [-342, -172]) {
        const w = 64;
        if (schoolWindowsLit) {
          ctx.fillStyle = `rgba(254, 240, 138, ${(schoolLight.exteriorWarmAlpha * 0.22).toFixed(3)})`;
          ctx.fillRect(wx - 10, wy - 10, w + 20, 112);
        }
        // Flat outer sill & surround
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 4, wy - 4, w + 8, 100);
        // Glass pane (warm glowing amber/yellow at evening/night/bad weather; crisp sky blue by day)
        ctx.fillStyle = schoolWindowsLit ? '#FDE047' : '#BAE6FD';
        ctx.fillRect(wx, wy, w, 92);
        ctx.fillStyle = schoolWindowsLit ? '#FEF9C3' : '#E0F2FE';
        ctx.fillRect(wx, wy, w, 34);
        // Strictly lineless flat fillRect mullions
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(wx + w * 0.5 - 2, wy, 4, 92);
        ctx.fillRect(wx, wy + 44, w, 4);
      }
    }

    // Main Entrance Stone Portico & Double Doors (`school_main_entrance`: x=1740)
    if (state.nearbyInteractableId === 'school_main_entrance') {
      drawHighlightFrame(ctx, frameCount, 1630, -252, 220, 254);
    }
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1640, -242, 200, 242);
    // Double Burgundy Oak Doors
    ctx.fillStyle = '#6B1D2A';
    ctx.fillRect(1660, -212, 78, 212);
    ctx.fillRect(1742, -212, 78, 212);
    // Frosted door glass (warm foyer glow at dusk/night)
    ctx.fillStyle = schoolWindowsLit ? '#FDE68A' : '#BAE6FD';
    ctx.fillRect(1674, -192, 50, 74);
    ctx.fillRect(1756, -192, 50, 74);
    // Brass push bars
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1672, -102, 54, 8);
    ctx.fillRect(1754, -102, 54, 8);

    // Campus Noticeboard (`school_noticeboard`: x=1210)
    if (state.nearbyInteractableId === 'school_noticeboard') {
      drawHighlightFrame(ctx, frameCount, 1152, -172, 116, 174);
    }
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(1170, -82, 10, 82);
    ctx.fillRect(1240, -82, 10, 82);
    ctx.fillRect(1160, -162, 100, 84);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(1168, -154, 84, 68);
    for (const [nx, ny, col] of [
      [1174, -148, '#FEF9C3'],
      [1204, -148, '#DBEAFE'],
      [1228, -146, '#FCE7F3'],
      [1182, -116, '#DCFCE7'],
      [1216, -114, '#FAF6EC'],
    ] as [number, number, string][]) {
      ctx.fillStyle = col;
      ctx.fillRect(nx, ny, 22, 24);
    }

    // UK Union Jack Flagpole on the main school courtyard lawn (matches official COLOURS map)
    drawUnionJackFlagpole(ctx, 1545, frameCount, viewLeft, viewRight);

    // Courtyard Benches (`y = -48`)
    drawParkBench(ctx, 1320, 148, -48);
    drawParkBench(ctx, 2040, 148, -48);

    // Foundation Stone Plaque (`courtyard_plaque`: x=2260, clear of east facade windows)
    if (state.nearbyInteractableId === 'courtyard_plaque') {
      drawHighlightFrame(ctx, frameCount, 2220, -142, 82, 144);
    }
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(2252, -88, 16, 88);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(2230, -132, 60, 44);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.fillText('COLOURS', 2260, -117);
    ctx.fillText('HIGH', 2260, -104);
    // Subtle blast scorch mark below plaque
    ctx.fillStyle = 'rgba(20, 21, 28, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2260, -72, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. BRICK YARD & SPORTS QUAD (x = 2360..3400 — Homage to `brick_yard` fighting stage!)
  if (viewRight > 2340) {
    ctx.save();
    // Weathered Red-Brick Back Wall
    ctx.fillStyle = '#A64B3A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    ctx.fillRect(2420, -214, 924, 214);
    // Subtle brick courses
    ctx.strokeStyle = 'rgba(42, 22, 9, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let by = -184; by < 0; by += 30) {
      ctx.moveTo(2420, by);
      ctx.lineTo(3344, by);
    }
    ctx.stroke();

    // Galvanized Chain-Link Fence above brick wall
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let fx = 2420; fx <= 3340; fx += 24) {
      ctx.moveTo(fx, -214);
      ctx.lineTo(Math.min(3344, fx + 86), -300);
      ctx.moveTo(fx, -300);
      ctx.lineTo(Math.min(3344, fx + 86), -214);
    }
    ctx.stroke();
    // Fence steel posts & top rail
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2420, -300);
    ctx.lineTo(3344, -300);
    for (let px = 2420; px <= 3344; px += 184) {
      ctx.moveTo(px, -214);
      ctx.lineTo(px, -306);
    }
    ctx.stroke();

    // Brick Yard Inspection Highlight (`brick_yard_fence_inspect`: x=2820)
    if (state.nearbyInteractableId === 'brick_yard_fence_inspect') {
      drawHighlightFrame(ctx, frameCount, 2736, -220, 168, 222);
    }
    // Weathered "BRICK YARD" spray-stenciled metal sign
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.8;
    ctx.fillRect(2756, -184, 128, 34);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BRICK YARD QUAD', 2820, -167);

    // PE Benches (`y = -50`)
    drawParkBench(ctx, 2560, 164, -50, '#B47B46');
    drawParkBench(ctx, 2940, 164, -50, '#B47B46');

    // Basketball Stanchion, Backboard (`y = -186`), Rim & Net
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(3218, -248, 16, 248);
    ctx.fillRect(3176, -224, 46, 12);
    // Backboard
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(3110, -252, 118, 76);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3;
    ctx.strokeRect(3146, -226, 46, 36);
    // Orange Hoop Rim (`y = -186` matches platform collider!)
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.6;
    ctx.fillRect(3136, -186, 62, 8);
    // White Net
    ctx.strokeStyle = '#FAF6EC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let nx = 3142; nx <= 3190; nx += 12) {
      ctx.moveTo(nx, -178);
      ctx.lineTo(nx + 6, -144);
      ctx.moveTo(nx + 10, -178);
      ctx.lineTo(nx + 4, -144);
    }
    ctx.stroke();

    // School Rear Woodland Gate to Sunlit Birch Glade (`school_rear_forest_gate`: x=3290)
    if (state.nearbyInteractableId === 'school_rear_forest_gate') {
      drawHighlightFrame(ctx, frameCount, 3238, -220, 108, 222);
    }
    // Open woodland portal cut into the far-east Brick Yard wall showing bright birch glade beyond
    ctx.fillStyle = '#DCFCE7';
    ctx.fillRect(3250, -176, 82, 176);
    // Pale birch trunks & bright chartreuse foliage peeking behind the open gate
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.ellipse(3272, -138, 20, 32, 0, 0, Math.PI * 2);
    ctx.ellipse(3310, -126, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(3268, -118, 8, 118);
    ctx.fillRect(3306, -108, 8, 108);
    ctx.fillStyle = '#334155';
    ctx.fillRect(3268, -82, 5, 2.5);
    ctx.fillRect(3308, -64, 5, 2.5);
    // Warm sunlit dirt footpath emerging through the rear gate
    ctx.fillStyle = '#C28B54';
    ctx.fillRect(3250, -10, 82, 10);
    // Steel gate posts & overhead green Forest District sign
    ctx.fillStyle = '#334155';
    ctx.fillRect(3244, -184, 10, 184);
    ctx.fillRect(3328, -184, 10, 184);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(3238, -214, 106, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIRCH GLADE →', 3291, -199);
    ctx.restore();
  }

  // 5. GROUND SURFACES: CAR PARK -> COURTYARD PAVING -> SPORTS TARMAC
  ctx.fillStyle = '#475569';
  ctx.fillRect(-260, 0, 1440, 320);
  // Car park white bay lines
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(450, 12, 8, 92);
  ctx.fillRect(820, 12, 8, 92);

  // Courtyard paving stones
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(1180, 0, 1180, 320);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(1180, 38, 1180, 282);

  // Brick Yard sports tarmac + painted court lines
  ctx.fillStyle = '#334155';
  ctx.fillRect(2360, 0, 1360, 320);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(2440, 42);
  ctx.lineTo(3280, 42);
  ctx.stroke();

  // Floor horizon line

  ctx.restore();
}

// ============================================================================
// 3. COLOURS HIGH SCHOOL HALLWAY (`school_hallway`)
// ============================================================================

export function drawSchoolHallwayEnvironment(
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

  const wx0 = Math.max(0, viewLeft - 60);
  const wx1 = Math.min(worldW, viewRight + 60);
  const ww = Math.max(0, wx1 - wx0);

  // 1. Cool Slate-Blue Hallway Walls & Crimson Dado Trim (matches fighting stage!)
  if (ww > 0) {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(wx0, -640, ww, 640);
    // Ceiling band
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(wx0, -640, ww, 168);
    ctx.fillStyle = '#475569';
    ctx.fillRect(wx0, -472, ww, 8);
    // Lower wall wainscoting + deep crimson trim rail
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(wx0, -144, ww, 144);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(wx0, -156, ww, 14);
    ctx.fillStyle = '#6B1D2A';
    ctx.fillRect(wx0, -18, ww, 18);

    // Subtle angled sunlight shafts across corridor walls
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    const firstShaft = Math.floor(wx0 / 480) * 480;
    for (let sx = firstShaft; sx <= wx1; sx += 480) {
      ctx.beginPath();
      ctx.moveTo(sx + 80, -464);
      ctx.lineTo(sx + 210, -464);
      ctx.lineTo(sx + 100, 0);
      ctx.lineTo(sx - 30, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Ceiling fluorescent light bars
    const firstLight = Math.floor(wx0 / 340) * 340;
    for (let lx = firstLight; lx <= wx1; lx += 340) {
      ctx.fillStyle = '#FAF6EC';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      ctx.fillRect(lx + 80, -472, 110, 12);
    }
  }

  // 2. ZONE 1 — MAIN FOYER, EXIT DOORS, CORK NOTICEBOARD & TROPHY CABINET (x = 0..1120)
  if (viewLeft < 1140) {
    // Double Exit Doors to School Grounds (`hallway_exit_grounds`: x=310)
    ctx.save();
    if (state.nearbyInteractableId === 'hallway_exit_grounds') {
      drawHighlightFrame(ctx, frameCount, 208, -250, 204, 252);
    }
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    ctx.fillRect(216, -240, 188, 240);
    ctx.fillStyle = '#6B1D2A';
    ctx.fillRect(224, -230, 84, 230);
    ctx.fillRect(312, -230, 84, 230);
    // Courtyard windows inside exit doors (live time-of-day & weather sky)
    const hallWeather = getExplorationOutdoorWeather(state);
    const hallLight = getWindowLightingSpec(state.worldMinutes, hallWeather);
    for (const px of [238, 326]) {
      ctx.fillStyle = hallLight.skyTop;
      ctx.fillRect(px, -210, 56, 44);
      ctx.fillStyle = hallLight.skyBottom;
      ctx.fillRect(px, -166, 56, 42);
      if (hallLight.starAlpha > 0.08) {
        ctx.fillStyle = `rgba(254, 249, 195, ${(hallLight.starAlpha * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px + 18, -194, 1.5, 0, Math.PI * 2);
        ctx.arc(px + 38, -182, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Green EXIT sign above doors
    ctx.fillStyle = '#15803D';
    ctx.fillRect(272, -278, 76, 26);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT →', 310, -265);
    ctx.restore();

    // Hallway Cork Bulletin Board (`hallway_cork_board`: x=610)
    ctx.save();
    if (state.nearbyInteractableId === 'hallway_cork_board') {
      drawHighlightFrame(ctx, frameCount, 514, -284, 192, 126);
    }
    ctx.fillStyle = '#7C4620';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(524, -274, 172, 108);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(534, -264, 152, 88);
    // Pastel pinned notices
    for (const [nx, ny, w, h, col] of [
      [542, -256, 36, 40, '#FEF9C3'],
      [586, -254, 46, 32, '#DBEAFE'],
      [640, -256, 38, 42, '#FCE7F3'],
      [554, -210, 44, 28, '#DCFCE7'],
      [608, -214, 52, 30, '#FAF6EC'],
    ] as [number, number, number, number, string][]) {
      ctx.fillStyle = col;
      ctx.fillRect(nx, ny, w, h);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(nx + w * 0.5, ny + 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Foyer Bench (`foyer_bench`: x=690, y=-48)
    drawParkBench(ctx, 690, 156, -48, '#9B5B2C');

    // Glass Trophy Cabinet (`trophy_case_top`: x=920, y=-138)
    ctx.save();
    ctx.fillStyle = '#6E4121';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(920, -138, 146, 138);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(932, -126, 122, 86);
    // Golden trophies on shelf
    ctx.fillStyle = '#FACC15';
    for (const tx of [958, 993, 1028]) {
      ctx.fillRect(tx - 8, -74, 16, 22);
      ctx.fillRect(tx - 10, -52, 20, 8);
    }
    ctx.restore();
  }

  // 3. ZONE 2 & 3 — STEEL LOCKER BANKS & BURGUNDY CLASSROOM DOORS (104, 105, 106)
  const lockerBanks = [
    { x: 1160, hasDent: false },
    { x: 1770, hasDent: true },
    { x: 2380, hasDent: false },
  ];

  for (const bank of lockerBanks) {
    if (bank.x + 280 < viewLeft || bank.x - 20 > viewRight) continue;
    ctx.save();
    if (bank.hasDent && state.nearbyInteractableId === 'dented_lockers_inspect') {
      drawHighlightFrame(ctx, frameCount, bank.x - 10, -196, 280, 198);
    }
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(bank.x, -188, 260, 188);

    // 5 individual steel lockers per bank
    const lockerW = 52;
    for (let i = 0; i < 5; i += 1) {
      const lx = bank.x + i * lockerW;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 3.4;
      ctx.fillStyle = i % 2 === 0 ? '#94A3B8' : '#7E90A8';
      ctx.fillRect(lx + 3, -184, lockerW - 6, 180);
      // Top air vents
      ctx.fillStyle = '#334155';
      for (let vy = -170; vy <= -154; vy += 7) {
        ctx.fillRect(lx + 12, vy, lockerW - 24, 3);
      }
      // Handle latch
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(lx + lockerW - 14, -104, 6, 18);

      // Canon details on centre locker bank!
      if (bank.hasDent && i === 1) {
        // Comic impact dent
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(lx + 26, -112, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lx + 18, -118);
        ctx.lineTo(lx + 34, -106);
        ctx.stroke();
      } else if (bank.hasDent && i === 2) {
        // Blue's neat revision folder sticky note
        ctx.fillStyle = '#DBEAFE';
        ctx.strokeStyle = '#1D4ED8';
        ctx.lineWidth = 1.8;
        ctx.fillRect(lx + 10, -138, 32, 22);
      }
    }
    ctx.restore();
  }

  // Corridor wall clocks above locker banks
  for (const cx of [1290, 2510]) {
    if (cx + 40 > viewLeft && cx - 40 < viewRight) {
      drawWallClock(ctx, cx, -264, 24, (3.2 / 12) * Math.PI * 2 - Math.PI / 2, (15 / 60) * Math.PI * 2 - Math.PI / 2);
    }
  }

  // Classroom Doors 104, 105, 106
  if (viewRight > 1490 && viewLeft < 1670) {
    drawBurgundyClassroomDoor(
      ctx,
      1580,
      'ROOM 104',
      'YEAR 10',
      state.nearbyInteractableId === 'door_room_104',
      frameCount
    );
  }
  if (viewRight > 2110 && viewLeft < 2290) {
    drawBurgundyClassroomDoor(
      ctx,
      2200,
      'ROOM 105',
      'YEAR 13',
      state.nearbyInteractableId === 'door_room_105',
      frameCount
    );
  }
  if (viewRight > 2720 && viewLeft < 2900) {
    drawBurgundyClassroomDoor(
      ctx,
      2810,
      'ROOM 106',
      'DETENTION',
      state.nearbyInteractableId === 'door_room_106',
      frameCount
    );
  }

  // East Detention Waiting Bench (`east_bench`: x=2990, y=-48) & Locked Stairwell (`x=3360`)
  if (viewRight > 2960) {
    drawParkBench(ctx, 2990, 152, -48, '#6B1D2A');

    ctx.save();
    if (state.nearbyInteractableId === 'east_stairwell_locked') {
      drawHighlightFrame(ctx, frameCount, 3284, -242, 152, 244);
    }
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;
    ctx.fillRect(3294, -234, 132, 234);
    // Steel security bars
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let gx = 3312; gx <= 3408; gx += 19) {
      ctx.moveTo(gx, -228);
      ctx.lineTo(gx, 0);
    }
    ctx.stroke();
    // Locked Plaque
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.6;
    ctx.fillRect(3304, -158, 112, 36);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UPPER FLOORS', 3360, -146);
    ctx.fillStyle = '#DC2626';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('LOCKED', 3360, -133);
    ctx.restore();
  }

  // 4. TILED CORRIDOR FLOOR
  if (ww > 0) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(wx0, 0, ww, 320);
    const firstTile = Math.floor(wx0 / 88) * 88;
    for (let tx = firstTile; tx <= wx1; tx += 88) {
      ctx.fillStyle = Math.abs(Math.round(tx / 88)) % 2 === 0 ? '#CBD5E1' : '#E2E8F0';
      ctx.fillRect(tx, 0, 88, 42);
      ctx.fillStyle = Math.abs(Math.round(tx / 88)) % 2 === 0 ? '#94A3B8' : '#CBD5E1';
      ctx.fillRect(tx, 42, 88, 278);
    }
  }

  // Side corridor walls
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 4;
  ctx.fillRect(0, -640, area.wallThickness, 960);
  ctx.fillRect(worldW - area.wallThickness, -640, area.wallThickness, 960);

  ctx.restore();
}

// ============================================================================
// 4. CANON CLASSROOMS: ROOM 104, ROOM 105 & ROOM 106
// ============================================================================

export function drawClassroomEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;
  const theme = area.theme;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Clean Classroom Back Wall, Ceiling Band & Crimson Dado Rail
  ctx.fillStyle = theme === 'classroom_detention' ? '#DCE3EC' : '#E8EEF5';
  ctx.fillRect(0, -640, worldW, 640);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, -640, worldW, 168);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -472, worldW, 8);
  // Lower wainscoting & crimson trim
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, -142, worldW, 142);
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(0, -152, worldW, 12);

  // 2. TIME- & WEATHER-AWARE CLASSROOM WINDOWS (x = 380..850, strictly lineless!)
  const classWeather = getExplorationOutdoorWeather(state);
  const classLight = getWindowLightingSpec(state.worldMinutes, classWeather);
  for (const wx of [380, 628]) {
    ctx.save();
    // Clean flat window casing
    ctx.fillStyle = '#475569';
    ctx.fillRect(wx - 6, -348, 198, 168);

    // Clip outdoor sky, celestial body, and foliage cleanly inside glass bounds
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, -342, 186, 156);
    ctx.clip();

    // 3-band time+weather sky
    ctx.fillStyle = classLight.skyTop;
    ctx.fillRect(wx, -342, 186, 56);
    ctx.fillStyle = classLight.skyMid;
    ctx.fillRect(wx, -286, 186, 52);
    ctx.fillStyle = classLight.skyBottom;
    ctx.fillRect(wx, -234, 186, 48);

    // Stars at dusk/night
    if (classLight.starAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 249, 195, ${(classLight.starAlpha * 0.9).toFixed(3)})`;
      for (const [sx, sy, sr] of [
        [28, -322, 1.8],
        [72, -310, 1.5],
        [136, -326, 2.0],
        [156, -296, 1.6],
      ] as const) {
        ctx.beginPath();
        ctx.arc(wx + sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun or Crescent Moon
    if (classLight.showSun) {
      ctx.fillStyle = classLight.sunHaloColor;
      ctx.beginPath();
      ctx.arc(wx + 142, -304, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = classLight.sunColor;
      ctx.beginPath();
      ctx.arc(wx + 142, -304, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (classLight.showMoon) {
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(wx + 142, -308, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = classLight.skyTop;
      ctx.beginPath();
      ctx.arc(wx + 148, -311, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Time-harmonised outdoor campus trees
    ctx.fillStyle = classLight.hillColor;
    ctx.beginPath();
    ctx.arc(wx + 44, -206, 36, 0, Math.PI * 2);
    ctx.arc(wx + 122, -202, 42, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rain sheen streaks on glass during outdoor rain/storm
    if (classWeather === 'rain' || classWeather === 'storm') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
      for (let r = 0; r < 5; r += 1) {
        const rx = wx + 22 + r * 36;
        ctx.beginPath();
        ctx.moveTo(rx, -338);
        ctx.lineTo(rx + 4, -338);
        ctx.lineTo(rx - 14, -264);
        ctx.lineTo(rx - 18, -264);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Strictly lineless flat fillRect mullions (zero .stroke())
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(wx + 90, -342, 6, 156);
    ctx.fillRect(wx, -267, 186, 6);
    // Sill
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(wx - 8, -186, 202, 12);
    ctx.restore();
  }

  // 3. LEFT HALLWAY EXIT DOOR (x = 188)
  const exitId =
    theme === 'classroom_year10'
      ? 'classroom_104_exit'
      : theme === 'classroom_year13'
        ? 'classroom_105_exit'
        : 'classroom_106_exit';
  const roomNum =
    theme === 'classroom_year10'
      ? 'ROOM 104'
      : theme === 'classroom_year13'
        ? 'ROOM 105'
        : 'ROOM 106';
  drawBurgundyClassroomDoor(
    ctx,
    188,
    roomNum,
    'TO HALLWAY',
    state.nearbyInteractableId === exitId,
    frameCount
  );

  // 4. FRONT WALL BOARD & ROOM-SPECIFIC CANON ART (x = 920..1230)
  const boardInteractId =
    theme === 'classroom_year10'
      ? 'year10_chalkboard'
      : theme === 'classroom_year13'
        ? 'year13_careers_board'
        : 'spanish_vocab_board';

  ctx.save();
  if (state.nearbyInteractableId === boardInteractId) {
    drawHighlightFrame(ctx, frameCount, 916, -322, 316, 198);
  }
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.8;

  if (theme === 'classroom_year10') {
    // Classic Forest-Green Chalkboard
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(926, -304, 296, 166);
    ctx.fillStyle = '#14532D';
    ctx.fillRect(938, -292, 272, 142);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 18px "Bricolage Grotesque", sans-serif';
    ctx.fillText('YEAR 10 FORM', 1074, -264);
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 15px "Bricolage Grotesque", sans-serif';
    ctx.fillText('NO POWERS IN CLASS!', 1074, -232);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Black · Blue · Purple · Cyan · Pink', 1074, -200);
    // Chalk tray
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(922, -138, 304, 12);
  } else if (theme === 'classroom_year13') {
    // Glossy White Careers Day Whiteboard
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(926, -304, 296, 166);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(936, -294, 276, 146);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1E293B';
    ctx.font = '900 16px "Bricolage Grotesque", sans-serif';
    ctx.fillText('YEAR 13 CAREERS DAY', 1074, -268);
    ctx.fillStyle = '#475569';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WHAT JOB DO YOU WANT?', 1074, -244);
    ctx.fillStyle = '#15803D';
    ctx.font = '900 15px "Bricolage Grotesque", sans-serif';
    ctx.fillText('Green: Policeman', 1074, -210);
    // Double green underline
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(1002, -198);
    ctx.lineTo(1146, -198);
    ctx.moveTo(1008, -192);
    ctx.lineTo(1140, -192);
    ctx.stroke();
    // Marker tray
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.fillRect(926, -138, 296, 10);
  } else {
    // Room 106 — Spanish Vocabulary Board + Clock Stuck at 3:45 PM
    drawWallClock(ctx, 1074, -366, 28, (3.75 / 12) * Math.PI * 2 - Math.PI / 2, (45 / 60) * Math.PI * 2 - Math.PI / 2);

    // Spanish Flag Accent Posters
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(926, -304, 296, 166);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(934, -278, 280, 114);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.fillText('ESPAÑOL · ROOM 106', 1074, -291);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.fillText('¡CÁLLATE Y VETE', 1074, -244);
    ctx.fillText('A TU CLASE, CHICO!', 1074, -224);
    ctx.fillStyle = '#991B1B';
    ctx.font = '900 15px "Bricolage Grotesque", sans-serif';
    ctx.fillText('SOY HOMBRE!', 1074, -188);
  }
  ctx.restore();

  // 5. STUDENT DESKS (`x = 410, 595, 780`, `y = -56`) + CANON PROPS
  const deskW = theme === 'classroom_detention' ? 112 : 128;
  const deskXs = [410, 595, 780];
  deskXs.forEach((dx, idx) => {
    ctx.save();
    const isHighlightDesk =
      (theme === 'classroom_year10' && idx === 0 && state.nearbyInteractableId === 'year10_back_desk') ||
      (theme === 'classroom_year13' && idx === 2 && state.nearbyInteractableId === 'year13_detention_ledger') ||
      (theme === 'classroom_detention' && idx === 1 && state.nearbyInteractableId === 'detention_signin_sheet');
    if (isHighlightDesk) {
      drawHighlightFrame(ctx, frameCount, dx - 10, -90, deskW + 20, 92);
    }
    ctx.translate(dx, 0);
    // Steel desk legs
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, -48, 8, 48);
    ctx.fillRect(deskW - 18, -48, 8, 48);
    // Tucked student chair
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(28, -32, 44, 10);
    ctx.fillRect(24, -70, 12, 40);
    // Wooden desk top (`y = -56`)
    ctx.fillStyle = '#D4A373';
    ctx.fillRect(0, -56, deskW, 14);

    // Room-specific desk props
    if (theme === 'classroom_year10' && idx === 0) {
      // Wotsit crumbs + Blue's blue notebook
      ctx.fillStyle = '#F97316';
      for (const [cx, cy] of [
        [24, -59],
        [32, -58],
        [41, -60],
      ] as [number, number][]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(70, -64, 34, 8);
    } else if (theme === 'classroom_year13' && idx === 2) {
      // Open red Detention Ledger
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(34, -64, 58, 8);
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(40, -67, 46, 5);
    } else if (theme === 'classroom_detention' && idx === 1) {
      // Sign-In Sheet + Blue Biro
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(32, -62, 46, 6);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(82, -60, 18, 4);
    }
    ctx.restore();
  });

  // 6. TEACHER'S DESK (x = 990..1160, y = -64)
  ctx.save();
  ctx.translate(990, 0);
  ctx.fillStyle = '#8C5227';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.4;
  ctx.fillRect(6, -54, 158, 54);
  ctx.fillStyle = '#B47B46';
  ctx.fillRect(0, -64, 170, 14);
  // Stack of exercise books + ceramic mug
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(22, -78, 36, 14);
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(118, -82, 16, 18);
  ctx.restore();

  // 7. HONEY-OAK PARQUET FLOOR & OUTER WALLS
  ctx.fillStyle = '#C99664';
  ctx.fillRect(0, 0, worldW, 320);
  ctx.fillStyle = '#B47B46';
  ctx.fillRect(0, 34, worldW, 286);
  ctx.strokeStyle = 'rgba(42, 22, 9, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let fx = 64; fx < worldW; fx += 84) {
    ctx.moveTo(fx, 0);
    ctx.lineTo(fx, 320);
  }
  ctx.stroke();


  ctx.fillStyle = '#475569';
  ctx.fillRect(0, -640, wallW, 960);
  ctx.fillRect(worldW - wallW, -640, wallW, 960);

  ctx.restore();
}
