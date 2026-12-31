import {
  drawHighlightFrame,
  drawLeafyTree,
  drawSunnySuburbanSky,
} from './exteriorAndUtilityRenderer';
import {
  drawCitySkyline,
  drawParkBench,
  drawRoute16BusShelter,
  drawStreetLamp,
  drawWallClock,
} from './phase4Renderer';
import {
  drawExplorationSkyWeatherClouds,
  getExplorationOutdoorWeather,
} from './explorationWeatherRenderer';
import { getWindowLightingSpec } from './worldTime';
import { ExplorationState } from './types';

// ============================================================================
// PHASE 5 ENVIRONMENT RENDERERS (Lineless Flat-Vector COLOURS Style)
// 1. Town Centre High Street (`town_centre`)
// 2. Rainbow Mart Supermarket Interior (`rainbow_mart`)
// 3. The Arcade Interior (`the_arcade`)
// 4. Town Hall & Judge Teal's Courtroom (`town_hall`)
// 5. Sandy Desert & Turquoise's Lab Exterior (`sandy_desert`)
// 6. Turquoise's Secret Lab Interior (`turquoises_lab`)
// ============================================================================

const RAINBOW_STRIPES = [
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#3B82F6',
  '#8B5CF6',
];

function drawSignpost(
  ctx: CanvasRenderingContext2D,
  x: number,
  topText: string,
  bottomText: string,
  pointsLeft: boolean,
  topColor: string,
  bottomColor: string,
  bottomTextColor: string,
  highlighted: boolean,
  frameCount: number
): void {
  ctx.save();
  if (highlighted) {
    drawHighlightFrame(ctx, frameCount, x - 72, -218, 146, 220);
  }
  ctx.translate(x, 0);
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3.2;
  ctx.fillRect(-6, -206, 12, 206);

  const dir = pointsLeft ? -1 : 1;

  // Upper arrow board
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(-dir * 58, -196);
  ctx.lineTo(dir * 42, -196);
  ctx.lineTo(dir * 64, -181);
  ctx.lineTo(dir * 42, -166);
  ctx.lineTo(-dir * 58, -166);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FAF6EC';
  ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topText, -dir * 2, -181);

  // Lower arrow board
  ctx.fillStyle = bottomColor;
  ctx.beginPath();
  ctx.moveTo(-dir * 52, -158);
  ctx.lineTo(dir * 40, -158);
  ctx.lineTo(dir * 58, -144);
  ctx.lineTo(dir * 40, -130);
  ctx.lineTo(-dir * 52, -130);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = bottomTextColor;
  ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(bottomText, -dir * 4, -144);
  ctx.restore();
}

// ============================================================================
// 1. TOWN CENTRE HIGH STREET (`town_centre`)
// ============================================================================

export function drawTownCentreEnvironment(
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

  // 1. Time-of-Day & Weather Sky, Official COLOURS City Skyline & Rolling Horizon
  const townWeather = getExplorationOutdoorWeather(state);
  drawSunnySuburbanSky(
    ctx,
    worldW,
    frameCount,
    viewLeft,
    viewRight,
    state.worldMinutes,
    townWeather,
    state
  );
  drawCitySkyline(ctx, 80, 3920, viewLeft, viewRight, 0.92);

  // Urban plaza trees framing the shopping precinct & civic square
  drawLeafyTree(ctx, 360, 0.94, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 1265, 0.9, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawLeafyTree(ctx, 2110, 0.88, '#22C55E', '#15803D', viewLeft, viewRight);
  drawLeafyTree(ctx, 2680, 0.95, '#4ADE80', '#16A34A', viewLeft, viewRight);
  drawLeafyTree(ctx, 3915, 0.96, '#22C55E', '#15803D', viewLeft, viewRight);

  // Ornamental Town Centre street lamps (glow in dusk/night AND overcast/fog/rain/storm)
  for (const lx of [460, 1220, 2075, 2730, 3555]) {
    drawStreetLamp(ctx, lx, viewLeft, viewRight, state.worldMinutes, townWeather);
  }

  // 2. WEST RETURN SIGNPOST TO NEIGHBOURHOOD STREET (`town_return_street`: x=190)
  if (viewLeft < 320) {
    drawSignpost(
      ctx,
      190,
      '← SCHOOL & OAK LN',
      "← GREEN'S HOUSE",
      true,
      '#15803D',
      '#FAF6EC',
      '#14151C',
      state.nearbyInteractableId === 'town_return_street',
      frameCount
    );
  }

  // 3. TOWN CENTRE ROUTE 16 BUS STOP SHELTER (`bus_stop_town_centre`: x=640, roof x=530)
  if (viewRight > 500 && viewLeft < 840) {
    drawRoute16BusShelter(
      ctx,
      530,
      'TOWN PLAZA',
      state.nearbyInteractableId === 'bus_stop_town_centre',
      frameCount
    );
  }

  // 4. DART-THROW HOLIDAY TICKET BOOTH (`dart_ticket_stall`: x=1030, canopy 902..1158, counter 920..1140)
  if (viewRight > 880 && viewLeft < 1190) {
    ctx.save();
    if (state.nearbyInteractableId === 'dart_ticket_stall') {
      drawHighlightFrame(ctx, frameCount, 892, -256, 276, 258);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;

    // Timber booth shell
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(920, -196, 220, 196);

    // Back booth interior board
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(936, -172, 188, 98);

    // Circular Bullseye Dartboard with 3 dead-centre darts!
    const dbx = 1030;
    const dby = -124;
    for (const [rad, col] of [
      [34, '#FAF6EC'],
      [26, '#DC2626'],
      [18, '#FAF6EC'],
      [10, '#DC2626'],
      [4.5, '#FACC15'],
    ] as [number, string][]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dbx, dby, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
    }
    // 3 stuck darts (Green & Black's winning throws)
    for (const [dx, dy, flightCol] of [
      [-4, -2, '#22C55E'],
      [3, -4, '#14151C'],
      [1, 3, '#22C55E'],
    ] as [number, number, string][]) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dbx + dx, dby + dy);
      ctx.lineTo(dbx + dx + 14, dby + dy - 10);
      ctx.stroke();
      ctx.fillStyle = flightCol;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(dbx + dx + 12, dby + dy - 9);
      ctx.lineTo(dbx + dx + 22, dby + dy - 16);
      ctx.lineTo(dbx + dx + 20, dby + dy - 6);
      ctx.closePath();
      ctx.fill();
    }

    // Holiday ticket prizes hanging left & right of board
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2;
    ctx.fillRect(948, -158, 34, 20);
    ctx.fillRect(1078, -158, 34, 20);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 7px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TICKET', 965, -148);
    ctx.fillText('TICKET', 1095, -148);

    // Front wooden counter (`y = -74`, width = 220)
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(920, -74, 220, 74);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(934, -54, 192, 34);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.fillText('WIN HOLIDAY TICKETS!', 1030, -37);
    ctx.fillStyle = '#B47B46';
    ctx.fillRect(916, -74, 228, 14);

    // Striped Red & Cream Canopy (`y = -196`, x = 902..1158)
    const stripeCount = 8;
    const stripeW = 256 / stripeCount;
    for (let i = 0; i < stripeCount; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#FAF6EC';
      ctx.fillRect(902 + i * stripeW, -196, stripeW, 24);
    }

    // Header Sign
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(928, -242, 204, 38, 7);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 14px "Bricolage Grotesque", sans-serif';
    ctx.fillText('DART THROW BOOTH', 1030, -223);
    ctx.restore();
  }

  // 5. HIGH STREET BENCH (`precinct_bench_west`: x=1320, y=-48, w=144)
  if (viewRight > 1300 && viewLeft < 1490) {
    drawParkBench(ctx, 1320, 144, -48, '#0284C7');
  }

  // 6. RAINBOW MART SUPERMARKET FACADE (`door_rainbow_mart`: x=1760, awning x=1500..2020, y=-232)
  if (viewRight > 1470 && viewLeft < 2050) {
    ctx.save();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;

    // Clean bright supermarket building
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(1514, -350, 492, 350);

    // Roof parapet trim
    ctx.fillStyle = '#334155';
    ctx.fillRect(1506, -360, 508, 16);

    // Rainbow accent ribbon beneath parapet
    const ribbonW = 492 / RAINBOW_STRIPES.length;
    for (let i = 0; i < RAINBOW_STRIPES.length; i += 1) {
      ctx.fillStyle = RAINBOW_STRIPES[i];
      ctx.fillRect(1514 + i * ribbonW, -344, ribbonW, 12);
    }

    // Bold "RAINBOW MART" facade header sign
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(1588, -318, 344, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 28px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAINBOW MART', 1760, -293);
    ctx.fillStyle = '#4ADE80';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SUPERMARKET · FRESH SNACKS & BARGAINS', 1760, -270);

    // Left & Right Shopfront Windows with visible displays
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    for (const wx of [1534, 1852]) {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(wx, -196, 134, 140);
      // Lower brick kicker wall
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(wx, -56, 134, 56);
    }
    // Left window: Orange Wotsits pyramid + £2 sticker!
    ctx.fillStyle = '#F97316';
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3 - row; col += 1) {
        ctx.fillRect(1552 + col * 28 + row * 14, -84 - row * 24, 22, 22);
      }
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(1636, -158, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.fillText('£2.00', 1636, -162);
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WOTSITS', 1636, -150);

    // Right window: stacked bright cereal boxes
    const cerealCols = ['#38BDF8', '#FACC15', '#4ADE80', '#F87171'];
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = cerealCols[i];
      ctx.fillRect(1866 + i * 27, -118, 22, 60);
    }
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(1874, -180, 92, 26);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.fillText('OPEN DAILY', 1920, -167);

    // Automatic Sliding Glass Doors centered at x = 1760
    if (state.nearbyInteractableId === 'door_rainbow_mart') {
      drawHighlightFrame(ctx, frameCount, 1672, -214, 176, 216);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(1682, -206, 156, 206);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(1690, -196, 68, 196);
    ctx.fillRect(1762, -196, 68, 196);
    // Sliding door safety stripe
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(1692, -104, 64, 12);
    ctx.fillRect(1764, -104, 64, 12);
    // Diagonal glass glare
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1702, -142);
    ctx.lineTo(1736, -186);
    ctx.moveTo(1774, -142);
    ctx.lineTo(1808, -186);
    ctx.stroke();

    // 6-Colour Striped Rainbow Awning (`y = -232`, x = 1500..2020 — matches platform collider!)
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    const awningStripes = 12;
    const sw = 520 / awningStripes;
    for (let i = 0; i < awningStripes; i += 1) {
      ctx.fillStyle = RAINBOW_STRIPES[i % RAINBOW_STRIPES.length];
      ctx.fillRect(1500 + i * sw, -232, sw, 26);
    }
    ctx.restore();
  }

  // 7. THE ARCADE FACADE (`door_the_arcade`: x=2385, marquee x=2180..2590, y=-226)
  if (viewRight > 2150 && viewLeft < 2620) {
    ctx.save();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;

    // Deep indigo brick arcade building
    ctx.fillStyle = '#312E81';
    ctx.fillRect(2194, -344, 382, 344);

    // Decorative gold & violet horizontal frieze
    ctx.fillStyle = '#4338CA';
    ctx.fillRect(2194, -344, 382, 24);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2194, -320, 382, 8);

    // Bold Retro Marquee Header Sign
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.roundRect(2234, -304, 302, 66, 10);
    ctx.fill();
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 3.6;
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 28px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('THE ARCADE', 2385, -279);
    ctx.fillStyle = '#FDA4AF';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CABINETS · CLAW PRIZES · OPEN LATE', 2385, -254);

    // Framed Game Posters left & right of entrance
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    // Left poster: INK DUEL
    ctx.fillStyle = '#14151C';
    ctx.fillRect(2216, -182, 76, 114);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(2224, -172, 60, 44);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(2224, -124, 60, 46);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.fillText('INK', 2254, -150);
    ctx.fillText('DUEL', 2254, -101);

    // Right poster: STICKMAN LAND
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(2478, -182, 76, 114);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(2486, -172, 60, 94);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.fillText('STICKMAN', 2516, -138);
    ctx.fillText('PLUSHIES!', 2516, -120);

    // Double Glass Arcade Doors centered at x = 2385
    if (state.nearbyInteractableId === 'door_the_arcade') {
      drawHighlightFrame(ctx, frameCount, 2302, -208, 166, 210);
    }
    ctx.fillStyle = '#1E1B4B';
    ctx.fillRect(2312, -200, 146, 200);
    ctx.fillStyle = '#6366F1';
    ctx.fillRect(2320, -190, 62, 190);
    ctx.fillRect(2388, -190, 62, 190);
    // Warm golden door handles
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2368, -104, 8, 28);
    ctx.fillRect(2394, -104, 8, 28);

    // Retro Marquee Canopy (`y = -226`, x = 2180..2590 — matches platform collider!)
    ctx.fillStyle = '#1E1B4B';
    ctx.fillRect(2180, -226, 410, 24);
    // Chasing marquee bulbs along canopy edge
    for (let bx = 2196; bx <= 2574; bx += 22) {
      const lit = (Math.floor(frameCount / 14) + Math.floor(bx / 22)) % 2 === 0;
      ctx.fillStyle = lit ? '#FACC15' : '#F43F5E';
      ctx.beginPath();
      ctx.arc(bx, -214, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7b. SHOPPING CENTRE GLASS ATRIUM ARCHWAY (`arch_town_to_shopping_centre`: x=2635)
  if (viewRight > 2560 && viewLeft < 2720) {
    ctx.save();
    if (state.nearbyInteractableId === 'arch_town_to_shopping_centre') {
      drawHighlightFrame(ctx, frameCount, 2574, -244, 122, 246);
    }
    // Warm cream colonnade arch surround
    ctx.fillStyle = '#E5DFD5';
    ctx.beginPath();
    ctx.roundRect(2580, -228, 110, 228, [16, 16, 0, 0]);
    ctx.fill();
    // Arched teal canopy cap
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.roundRect(2574, -238, 122, 18, 6);
    ctx.fill();
    // Recessed glass atrium entrance & warm lit interior glimpse
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(2594, -196, 82, 196, [36, 36, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.roundRect(2601, -186, 68, 186, [30, 30, 0, 0]);
    ctx.fill();
    // Subtle sunlit indoor atrium floor band & door mullion
    ctx.fillStyle = '#E7E0D4';
    ctx.fillRect(2601, -48, 68, 48);
    ctx.fillStyle = '#475569';
    ctx.fillRect(2633, -186, 4, 186);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(2601, -96, 68, 8);
    // Clean header plaque tucked neatly into the teal arch cap so [E] prompt sits cleanly above it
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(2574, -238, 122, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHOPPING CTR', 2635, -226);
    ctx.restore();
  }

  // 8. CIVIC SQUARE STONE FOUNTAIN (`civic_fountain_rim`: x=2810..3010, y=-52, interactable x=2910)
  if (viewRight > 2780 && viewLeft < 3040) {
    ctx.save();
    if (state.nearbyInteractableId === 'civic_fountain_inspect') {
      drawHighlightFrame(ctx, frameCount, 2800, -152, 220, 154);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;

    // Animated sparkling water jets behind upper tier
    const splash = Math.sin(frameCount * 0.14) * 4;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(2910, -112);
    ctx.quadraticCurveTo(2868, -150 - splash, 2848, -54);
    ctx.moveTo(2910, -112);
    ctx.quadraticCurveTo(2952, -150 - splash, 2972, -54);
    ctx.stroke();

    // Central carved pedestal & upper bowl
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(2896, -112, 28, 64);
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(2868, -116, 84, 16, 6);
    ctx.fill();

    // Shimmering basin water surface
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(2820, -56, 180, 12);

    // Main Stone Fountain Basin (`y = -52`, x = 2810..3010 — matches platform collider!)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(2816, -42, 188, 42);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(2810, -52, 200, 14);

    // Brass "NO WATERSLIDES" plaque bolted to basin front
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2862, -32, 96, 22);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO WATERSLIDES', 2910, -21);
    ctx.restore();
  }

  // 9. GRAND LIMESTONE TOWN HALL FACADE (`door_town_hall`: x=3300, steps 3140..3460 y=-30)
  if (viewRight > 3060 && viewLeft < 3540) {
    ctx.save();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.8;

    // Warm cream limestone main body
    ctx.fillStyle = '#F5EFE6';
    ctx.fillRect(3090, -356, 420, 356);

    // Classical cornice & triangular pediment
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(3076, -372, 448, 18);
    ctx.fillStyle = '#EFE6D5';
    ctx.beginPath();
    ctx.moveTo(3078, -372);
    ctx.lineTo(3300, -458);
    ctx.lineTo(3522, -372);
    ctx.closePath();
    ctx.fill();

    // Civic Clock inside pediment
    drawWallClock(
      ctx,
      3300,
      -404,
      22,
      (2.2 / 12) * Math.PI * 2 - Math.PI / 2,
      (10 / 60) * Math.PI * 2 - Math.PI / 2
    );

    // Engraved "TOWN HALL" lintel
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.roundRect(3184, -342, 232, 42, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 22px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOWN HALL', 3300, -321);

    // Four fluted limestone columns
    for (const cx of [3114, 3194, 3380, 3460]) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx, -290, 26, 260);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(cx - 4, -298, 34, 10);
    }

    // Two Teal civic banners flanking entrance
    for (const bx of [3150, 3418]) {
      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.moveTo(bx, -264);
      ctx.lineTo(bx + 34, -264);
      ctx.lineTo(bx + 34, -148);
      ctx.lineTo(bx + 17, -132);
      ctx.lineTo(bx, -148);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(bx + 17, -206, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Double Oak Civic Doors centered at x = 3300
    if (state.nearbyInteractableId === 'door_town_hall') {
      drawHighlightFrame(ctx, frameCount, 3220, -252, 160, 224);
    }
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(3232, -240, 136, 210);
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(3240, -232, 58, 202);
    ctx.fillRect(3302, -232, 58, 202);
    // Brass handles
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(3286, -132, 8, 22);
    ctx.fillRect(3306, -132, 8, 22);

    // Wide Stone Steps (`town_hall_steps_ledge`: x=3140..3460, y=-30)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(3140, -30, 320, 16);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(3124, -14, 352, 14);
    ctx.restore();
  }

  // 10. EAST PROMENADE BENCH & GOLDEN DESERT VERGE TRANSITION (x = 3580..4150)
  if (viewRight > 3560) {
    // Distant golden sand dune crest peeking east past the city edge
    ctx.save();
    ctx.fillStyle = '#DCA544';
    ctx.beginPath();
    ctx.moveTo(3720, 0);
    ctx.quadraticCurveTo(3980, -110, worldW + 260, -76);
    ctx.lineTo(worldW + 260, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F9C864';
    ctx.beginPath();
    ctx.moveTo(3820, 0);
    ctx.quadraticCurveTo(4040, -56, worldW + 260, -28);
    ctx.lineTo(worldW + 260, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawParkBench(ctx, 3630, 148, -48, '#0D9488');
  }

  // 10b. CIVIC BOULEVARD LIMESTONE PROMENADE ARCHWAY (`arch_town_to_civic_boulevard`: x=3852)
  if (viewRight > 3780 && viewLeft < 3930) {
    ctx.save();
    if (state.nearbyInteractableId === 'arch_town_to_civic_boulevard') {
      drawHighlightFrame(ctx, frameCount, 3796, -244, 112, 246);
    }
    // Limestone promenade arch piers & cornice
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(3802, -224, 100, 224, [12, 12, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.roundRect(3796, -234, 112, 16, 5);
    ctx.fill();
    // Arched boulevard vista opening
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(3816, -190, 72, 190, [34, 34, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.roundRect(3822, -182, 60, 182, [28, 28, 0, 0]);
    ctx.fill();
    // Distant civic skyline silhouette inside the archway vista
    ctx.fillStyle = '#64748B';
    ctx.fillRect(3826, -108, 18, 108);
    ctx.fillRect(3848, -126, 22, 126);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(3822, -24, 60, 24);
    // Clean header plaque tucked neatly into the navy arch cornice so [E] prompt sits cleanly above it
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.roundRect(3796, -234, 112, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CIVIC BLVD →', 3852, -222);
    ctx.restore();
  }

  // 11. FAR-EAST DESERT TRAILHEAD SIGNPOST (`outer_wilds_signpost`: x=4010)
  if (viewRight > 3920) {
    drawSignpost(
      ctx,
      4010,
      'SANDY DESERT →',
      "TURQUOISE'S LAB →",
      false,
      '#0D9488',
      '#FACC15',
      '#14151C',
      state.nearbyInteractableId === 'outer_wilds_signpost',
      frameCount
    );
  }

  // 12. GROUND LAYER: HIGH STREET PAVING + CIVIC STONE + ASPHALT ROAD
  const gx0 = Math.max(-320, viewLeft - 40);
  const gx1 = Math.min(worldW + 320, viewRight + 40);
  const gw = Math.max(0, gx1 - gx0);
  if (gw > 0) {
    // Paved shopping footpath
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(gx0, 0, gw, 38);
    // Warm civic stone inlay across Civic Square (2740..3620)
    const cx0 = Math.max(gx0, 2740);
    const cx1 = Math.min(gx1, 3620);
    if (cx1 > cx0) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx0, 0, cx1 - cx0, 38);
    }
    // Paving joint lines
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
    ctx.lineWidth = 2;
    const firstJoint = Math.floor(gx0 / 90) * 90;
    for (let jx = firstJoint; jx <= gx1; jx += 90) {
      ctx.beginPath();
      ctx.moveTo(jx, 0);
      ctx.lineTo(jx, 38);
      ctx.stroke();
    }
    // Curb
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(gx0, 38, gw, 12);
    // High street asphalt road
    ctx.fillStyle = '#334155';
    ctx.fillRect(gx0, 50, gw, 270);
    // Dashed centre line
    ctx.fillStyle = '#FAF6EC';
    const firstDash = Math.floor(gx0 / 120) * 120;
    for (let dx = firstDash; dx <= gx1; dx += 120) {
      ctx.fillRect(dx, 110, 62, 7);
    }
    // Floor horizon line
  }

  ctx.restore();
}

// ============================================================================
// 2. RAINBOW MART SUPERMARKET INTERIOR (`rainbow_mart`)
// ============================================================================

export function drawRainbowMartEnvironment(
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

  // 1. Bright Supermarket Walls, Rainbow Frieze & Fluorescent Ceiling
  if (ww > 0) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(wx0, -640, ww, 640);
    // Ceiling band
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(wx0, -640, ww, 168);
    ctx.fillStyle = '#475569';
    ctx.fillRect(wx0, -472, ww, 8);
    // Lower clean teal-grey dado wall
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(wx0, -138, ww, 138);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(wx0, -144, ww, 8);
    // 6-stripe rainbow wall frieze across upper supermarket wall
    for (let i = 0; i < RAINBOW_STRIPES.length; i += 1) {
      ctx.fillStyle = RAINBOW_STRIPES[i];
      ctx.fillRect(wx0, -396 + i * 5, ww, 5);
    }
    // Ceiling fluorescent strips
    const firstLight = Math.floor(wx0 / 320) * 320;
    for (let lx = firstLight; lx <= wx1; lx += 320) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.4;
      ctx.fillRect(lx + 70, -470, 120, 12);
    }
  }

  // Hanging Aisle Signs
  for (const [ax, badge, title, col] of [
    [535, 'LANE 1', 'CHECKOUT', '#16A34A'],
    [1140, 'AISLE 1', 'WOTSITS & CEREAL', '#EA580C'],
    [1860, 'AISLE 2', 'BARGAINS & HOME', '#2563EB'],
  ] as [number, string, string, string][]) {
    if (ax + 120 < viewLeft || ax - 120 > viewRight) continue;
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax - 54, -464);
    ctx.lineTo(ax - 54, -342);
    ctx.moveTo(ax + 54, -464);
    ctx.lineTo(ax + 54, -342);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ax - 88, -344, 176, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, ax, -330);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12.5px "Bricolage Grotesque", sans-serif';
    ctx.fillText(title, ax, -312);
    ctx.restore();
  }

  // 2. SLIDING EXIT DOORS (`rainbow_mart_exit`: x=200)
  if (viewLeft < 340) {
    ctx.save();
    if (state.nearbyInteractableId === 'rainbow_mart_exit') {
      drawHighlightFrame(ctx, frameCount, 118, -238, 164, 240);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;
    ctx.fillStyle = '#334155';
    ctx.fillRect(126, -228, 148, 228);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(134, -218, 64, 218);
    ctx.fillRect(202, -218, 64, 218);
    // Green EXIT header
    ctx.fillStyle = '#15803D';
    ctx.fillRect(160, -264, 80, 26);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← EXIT', 200, -251);
    ctx.restore();
  }

  // 3. CHECKOUT 1 CONVEYOR & STAFF MEMO (`checkout_belt`: x=430..640, y=-64, interactable x=535)
  if (viewRight > 400 && viewLeft < 700) {
    ctx.save();
    if (state.nearbyInteractableId === 'mart_checkout_memo') {
      drawHighlightFrame(ctx, frameCount, 420, -148, 230, 150);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    // Counter base
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(430, -64, 210, 64);
    // Dark rubber conveyor belt flush at y = -64
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(430, -64, 210, 14);
    // Cash Register & Scanner Screen
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(558, -112, 54, 48);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(566, -104, 38, 22);
    ctx.fillStyle = '#4ADE80';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('£2.00', 585, -93);
    // Pinned yellow Staff Memo notice on checkout shield
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(462, -112, 56, 46);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.fillText('STAFF', 490, -96);
    ctx.fillStyle = '#14151C';
    ctx.fillText('MEMO', 490, -83);
    ctx.restore();
  }

  // Update 2D.3 Phase 1 — Persistent community showcase poster once Bronze's flyers errand is complete
  if (
    state.explorationProgress?.worldFlags?.errand_bronze_flyers_done &&
    viewRight > 680 &&
    viewLeft < 840
  ) {
    ctx.save();
    // Cork community board mounted cleanly on the upper wall between Checkout and Aisle 1
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(704, -296, 104, 110, 6);
    ctx.fill();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(710, -290, 92, 98);
    // Bronze's golden flyer pinned at centre
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(720, -280, 72, 78);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(720, -280, 72, 16);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOWN SHOWCASE', 756, -272);
    ctx.fillStyle = '#78350F';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.fillText('BRONZE', 756, -246);
    ctx.fillStyle = '#D97706';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ALL WELCOME!', 756, -231);
    // Decorative corner pins
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(726, -274, 3, 0, Math.PI * 2);
    ctx.arc(786, -274, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. £2 WOTSITS PROMO ISLAND (`wotsits_island`: x=920..1120, y=-74, interactable x=1020)
  if (viewRight > 890 && viewLeft < 1160) {
    ctx.save();
    if (state.nearbyInteractableId === 'mart_wotsits_display') {
      drawHighlightFrame(ctx, frameCount, 908, -184, 224, 186);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    // Promo plinth base (`y = -74`)
    ctx.fillStyle = '#F97316';
    ctx.fillRect(920, -74, 200, 74);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(920, -74, 200, 14);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 18px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WOTSITS £2', 1020, -34);

    // Pyramid of glossy orange Wotsits bags sitting behind the top platform
    for (let row = 0; row < 3; row += 1) {
      const cols = 5 - row;
      const startX = 936 + row * 17;
      for (let c = 0; c < cols; c += 1) {
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.roundRect(startX + c * 34, -104 - row * 24, 28, 28, 5);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(startX + c * 34 + 5, -96 - row * 24, 18, 8);
      }
    }
    // Price topper pole
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(962, -214, 116, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.fillText('ONLY £2.00!', 1020, -196);
    ctx.restore();
  }

  // 5. BREAKFAST CEREAL SHELVING (`cereal_shelf_top`: x=1220..1460, y=-158, interactable x=1340)
  if (viewRight > 1200 && viewLeft < 1490) {
    ctx.save();
    if (state.nearbyInteractableId === 'mart_cereal_aisle') {
      drawHighlightFrame(ctx, frameCount, 1210, -170, 260, 172);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    // Steel retail gondola frame
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(1220, -158, 240, 158);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1228, -148, 224, 140);
    // 3 shelves packed with vibrant cereal boxes
    const boxPalette = ['#38BDF8', '#FACC15', '#22C55E', '#EF4444', '#A855F7', '#F97316'];
    for (let s = 0; s < 3; s += 1) {
      const shelfY = -104 + s * 46;
      ctx.fillStyle = '#475569';
      ctx.fillRect(1224, shelfY, 232, 8);
      for (let b = 0; b < 7; b += 1) {
        ctx.fillStyle = boxPalette[(b + s * 2) % boxPalette.length];
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 2.2;
        ctx.fillRect(1234 + b * 31, shelfY - 36, 25, 36);
      }
    }
    // Top cap flush at y = -158
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillStyle = '#334155';
    ctx.fillRect(1220, -158, 240, 14);
    ctx.restore();
  }

  // 6. RAINBOW BARGAIN BIN (`bargain_bin_ledge`: x=1680..1870, y=-66, interactable x=1775)
  if (viewRight > 1660 && viewLeft < 1900) {
    ctx.save();
    if (state.nearbyInteractableId === 'mart_bargain_bin') {
      drawHighlightFrame(ctx, frameCount, 1670, -138, 210, 140);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    // Peeking bargain items above bin rim: party hat + cardboard treadmill box!
    ctx.save();
    ctx.translate(1796, -86);
    ctx.rotate(0.14);
    ctx.fillStyle = '#D99B52';
    ctx.fillRect(-38, -32, 76, 48);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 7.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CARDBOARD', 0, -16);
    ctx.fillText('TREADMILL', 0, -5);
    ctx.restore();
    // Cone party hat
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(1712, -66);
    ctx.lineTo(1730, -108);
    ctx.lineTo(1748, -66);
    ctx.closePath();
    ctx.fill();

    // Bin container (`y = -66`, x = 1680..1870)
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(1680, -66, 190, 66);
    const binW = 190 / RAINBOW_STRIPES.length;
    for (let i = 0; i < RAINBOW_STRIPES.length; i += 1) {
      ctx.fillStyle = RAINBOW_STRIPES[i];
      ctx.fillRect(1680 + i * binW, -66, binW, 14);
    }
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BARGAIN BIN', 1775, -28);
    ctx.restore();
  }

  // 7. HOUSEHOLD BACK SHELF (`back_shelf_top`: x=1940..2150, y=-158)
  if (viewRight > 1920) {
    ctx.save();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(1940, -158, 210, 158);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(1948, -148, 194, 140);
    for (let s = 0; s < 3; s += 1) {
      const shelfY = -104 + s * 46;
      ctx.fillStyle = '#475569';
      ctx.fillRect(1944, shelfY, 202, 8);
      for (let b = 0; b < 5; b += 1) {
        ctx.fillStyle = b % 2 === 0 ? '#14B8A6' : '#FACC15';
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 2;
        ctx.fillRect(1958 + b * 36, shelfY - 32, 26, 32);
      }
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillStyle = '#334155';
    ctx.fillRect(1940, -158, 210, 14);
    ctx.restore();
  }

  // 8. Checkered Clean Supermarket Floor + Side Walls
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-260, 0, worldW + 520, 320);
  const firstTile = Math.floor(Math.max(-260, viewLeft - 60) / 80) * 80;
  for (let tx = firstTile; tx <= Math.min(worldW + 260, viewRight + 80); tx += 80) {
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(tx, 0, 40, 40);
    ctx.fillRect(tx + 40, 40, 40, 40);
  }

  // Solid end walls
  ctx.fillStyle = '#64748B';
  ctx.fillRect(0, -520, 48, 520);
  ctx.fillRect(worldW - 48, -520, 48, 520);

  ctx.restore();
}

// ============================================================================
// 3. THE ARCADE INTERIOR (`the_arcade`)
// ============================================================================

export function drawTheArcadeEnvironment(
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

  // 1. Deep Indigo Arcade Walls & Crisp Geometric Stripe Trim
  if (ww > 0) {
    ctx.fillStyle = '#1E1B4B';
    ctx.fillRect(wx0, -640, ww, 640);
    // Ceiling deck
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(wx0, -640, ww, 168);
    // Crisp retro horizontal stripes (rose + gold + cyan)
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(wx0, -372, ww, 10);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(wx0, -356, ww, 8);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(wx0, -342, ww, 6);
    // Lower dark indigo acoustic wall paneling
    ctx.fillStyle = '#312E81';
    ctx.fillRect(wx0, -132, ww, 132);
    ctx.fillStyle = '#4338CA';
    ctx.fillRect(wx0, -138, ww, 8);

    // Hanging overhead arcade pendant lamps
    const firstLamp = Math.floor(wx0 / 360) * 360;
    for (let lx = firstLamp; lx <= wx1; lx += 360) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx + 140, -472);
      ctx.lineTo(lx + 140, -404);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(lx + 114, -390);
      ctx.lineTo(lx + 166, -390);
      ctx.lineTo(lx + 154, -408);
      ctx.lineTo(lx + 126, -408);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 2. ARCADE EXIT DOORS (`arcade_exit`: x=190) — glass panes reflect live time-of-day sky
  if (viewLeft < 340) {
    const arcadeLight = getWindowLightingSpec(state.worldMinutes, getExplorationOutdoorWeather(state));
    ctx.save();
    if (state.nearbyInteractableId === 'arcade_exit') {
      drawHighlightFrame(ctx, frameCount, 120, -236, 140, 238);
    }
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(130, -226, 120, 226);

    // Time-of-day sky panes through glass exit doors (day blue → sunset amber → starry night)
    for (const paneX of [138, 192]) {
      ctx.fillStyle = arcadeLight.skyTop;
      ctx.fillRect(paneX, -214, 50, 72);
      ctx.fillStyle = arcadeLight.skyMid;
      ctx.fillRect(paneX, -142, 50, 74);
      ctx.fillStyle = arcadeLight.skyBottom;
      ctx.fillRect(paneX, -68, 50, 68);

      // Street silhouettes & twinkling stars visible through the glass at dusk/night
      if (arcadeLight.starAlpha > 0.05) {
        ctx.fillStyle = `rgba(254, 249, 195, ${(arcadeLight.starAlpha * 0.9).toFixed(3)})`;
        for (const [sx, sy, sr] of [
          [paneX + 14, -190, 1.5],
          [paneX + 36, -172, 1.8],
          [paneX + 24, -146, 1.3],
        ] as const) {
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (arcadeLight.lampGlowAlpha > 0.05) {
        // Warm Town Centre streetlamp haze along bottom of glass doors at night
        ctx.fillStyle = `rgba(251, 191, 36, ${(arcadeLight.lampGlowAlpha * 0.16).toFixed(3)})`;
        ctx.fillRect(paneX, -76, 50, 76);
      }

      // Subtle diagonal glass reflection highlight (lineless)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(paneX + 6, -214);
      ctx.lineTo(paneX + 22, -214);
      ctx.lineTo(paneX + 6, -152);
      ctx.closePath();
      ctx.fill();
    }

    // Push-bar handles
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(142, -104, 42, 6);
    ctx.fillRect(196, -104, 42, 6);

    // "EXIT · OPEN LATE" sign above doors (consistent with late-night free roam access)
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.roundRect(122, -270, 136, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← EXIT · OPEN LATE', 190, -255);
    ctx.restore();
  }

  // 3. ARCADE LOUNGE BENCH (`arcade_bench_1`: x=440, y=-48, w=152)
  if (viewRight > 410 && viewLeft < 620) {
    drawParkBench(ctx, 440, 152, -48, '#F43F5E');
  }

  // 4. ROW OF 3 UPRIGHT ARCADE CABINETS (`cabinet_row_top`: x=680..1020, y=-172) + HIGH SCORE BOARD
  if (viewRight > 650 && viewLeft < 1070) {
    ctx.save();
    // Framed High Score Board above cabinets (`arcade_high_scores`: x=960)
    if (state.nearbyInteractableId === 'arcade_high_scores') {
      drawHighlightFrame(ctx, frameCount, 858, -328, 204, 126);
    }
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(866, -320, 188, 112, 8);
    ctx.fill();
    // Strictly lineless nested gold inner trim (zero strokes)
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(872, -314, 176, 100, 5);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(875, -311, 170, 94, 4);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HIGH SCORES', 960, -296);
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText('1. ROSE      99,400', 886, -274);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillText('2. BLACK     88,120', 886, -254);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('3. GOLD      41,200*', 886, -234);

    // 3 Upright Arcade Cabinets (`y = -172` top flush with `cabinet_row_top`)
    const cabs: { x: number; body: string; marquee: string; title: string; isInkDuel: boolean }[] = [
      { x: 686, body: '#15803D', marquee: '#EF4444', title: 'INK DUEL', isInkDuel: true },
      { x: 798, body: '#D97706', marquee: '#FACC15', title: 'WAFFLES', isInkDuel: false },
      { x: 910, body: '#BE123C', marquee: '#38BDF8', title: 'STICKMAN', isInkDuel: false },
    ];

    if (state.nearbyInteractableId === 'arcade_ink_duel_cab') {
      drawHighlightFrame(ctx, frameCount, 676, -182, 122, 184);
    }

    for (const cab of cabs) {
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 3.2;
      // Cabinet shell
      ctx.fillStyle = cab.body;
      ctx.fillRect(cab.x, -172, 102, 172);
      // Top marquee banner
      ctx.fillStyle = cab.marquee;
      ctx.fillRect(cab.x + 6, -166, 90, 22);
      ctx.fillStyle = '#FAF6EC';
      ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cab.title, cab.x + 51, -155);
      // CRT screen
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cab.x + 12, -138, 78, 56);
      // Animated mini attract-mode figures on screen
      const hop = Math.sin(frameCount * 0.16 + cab.x) * 3;
      if (cab.isInkDuel) {
        // Black vs Red mini stick fighters
        ctx.fillStyle = '#14151C';
        ctx.strokeStyle = '#FAF6EC';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cab.x + 34, -112 + hop, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(cab.x + 68, -112 - hop, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = cab.marquee;
        ctx.fillRect(cab.x + 28, -118 + hop, 16, 16);
        ctx.fillStyle = '#FAF6EC';
        ctx.fillRect(cab.x + 58, -114 - hop, 14, 14);
      }
      // Control deck with joystick & buttons
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cab.x + 4, -80, 94, 14);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cab.x + 26, -86, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cab.x + 54, -84, 8, 5);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(cab.x + 68, -84, 8, 5);
      // Coin slot
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cab.x + 38, -46, 26, 22);
    }
    ctx.restore();
  }

  // 5. STICKMAN LAND PLUSHIE CLAW MACHINE (`claw_machine_top`: x=1180..1312, y=-178, interactable x=1246)
  if (viewRight > 1150 && viewLeft < 1345) {
    ctx.save();
    if (state.nearbyInteractableId === 'arcade_claw_machine') {
      drawHighlightFrame(ctx, frameCount, 1170, -188, 152, 190);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    // Lower red metal base
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(1180, -76, 132, 76);
    // Prize chute hatch
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(1196, -54, 44, 42);
    // Glass display cube
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(1184, -156, 124, 80);
    // Pile of cute colourful Stickman Land plushies inside glass
    const plushCols = ['#0D9488', '#22C55E', '#F97316', '#F43F5E', '#3B82F6'];
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = plushCols[i];
      ctx.beginPath();
      ctx.arc(1204 + i * 21, -92 - (i % 2) * 8, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Slowly gliding steel claw gantry
    const clawX = 1246 + Math.sin(frameCount * 0.03) * 26;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(clawX, -156);
    ctx.lineTo(clawX, -124);
    ctx.moveTo(clawX, -124);
    ctx.lineTo(clawX - 10, -112);
    ctx.moveTo(clawX, -124);
    ctx.lineTo(clawX + 10, -112);
    ctx.stroke();

    // Top Header Roof (`y = -178`, width = 132 — matches platform collider!)
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(1180, -178, 132, 24);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STICKMAN CLAW', 1246, -166);
    ctx.restore();
  }

  // 6. PRIZE REDEMPTION COUNTER (`prize_counter_top`: x=1420..1710, y=-74, interactable x=1565)
  if (viewRight > 1390) {
    ctx.save();
    if (state.nearbyInteractableId === 'arcade_prize_counter') {
      drawHighlightFrame(ctx, frameCount, 1410, -206, 310, 208);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    // Back prize pegboard shelf
    ctx.fillStyle = '#312E81';
    ctx.fillRect(1440, -198, 250, 118);
    // Framed dart-booth bullseye photo on back wall
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(1456, -182, 76, 56);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(1494, -158, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(1494, -158, 6, 0, Math.PI * 2);
    ctx.fill();
    // Trophy & pixel shades on shelf
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1560, -168, 24, 30);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(1612, -156, 48, 18);

    // Glass-fronted Prize Counter (`y = -74`, x = 1420..1710)
    ctx.fillStyle = '#1E1B4B';
    ctx.fillRect(1420, -74, 290, 74);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(1434, -58, 262, 34);
    // Ticket bundles inside counter
    for (let tx = 1456; tx <= 1656; tx += 46) {
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(tx, -48, 28, 16);
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1420, -74, 290, 14);
    ctx.restore();
  }

  // 7. Patterned Arcade Carpet Floor + Solid End Walls
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(-260, 0, worldW + 520, 320);
  const firstPat = Math.floor(Math.max(-260, viewLeft - 60) / 96) * 96;
  for (let px = firstPat; px <= Math.min(worldW + 260, viewRight + 96); px += 96) {
    ctx.fillStyle = '#312E81';
    ctx.beginPath();
    ctx.moveTo(px + 48, 8);
    ctx.lineTo(px + 72, 26);
    ctx.lineTo(px + 48, 44);
    ctx.lineTo(px + 24, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(px + 44, 22, 8, 8);
  }

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, -520, 48, 520);
  ctx.fillRect(worldW - 48, -520, 48, 520);

  ctx.restore();
}

// ============================================================================
// 4. TOWN HALL & JUDGE TEAL'S COURTROOM (`town_hall`)
// ============================================================================

export function drawTownHallEnvironment(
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

  // 1. Warm Limestone Civic Walls & Rich Oak Wainscoting
  if (ww > 0) {
    ctx.fillStyle = '#F5EFE6';
    ctx.fillRect(wx0, -640, ww, 640);
    // Coffered ceiling trim
    ctx.fillStyle = '#E6DCD0';
    ctx.fillRect(wx0, -640, ww, 168);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(wx0, -472, ww, 10);
    // Oak wainscoting
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(wx0, -148, ww, 148);
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(wx0, -156, ww, 10);
    // Recessed wall panels
    ctx.strokeStyle = 'rgba(42, 22, 9, 0.25)';
    ctx.lineWidth = 2.6;
    const firstP = Math.floor(wx0 / 160) * 160;
    for (let px = firstP; px <= wx1; px += 160) {
      ctx.fillStyle = "rgba(20, 21, 28, 0.14)";
      ctx.fillRect(px + 20, -132, 120, 108);
    }
  }

  // Hanging Teal Civic Banners along upper wall
  for (const bx of [370, 740, 1040, 1550]) {
    if (bx + 60 < viewLeft || bx - 60 > viewRight) continue;
    ctx.save();
    ctx.fillStyle = '#0D9488';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 24, -400);
    ctx.lineTo(bx + 24, -400);
    ctx.lineTo(bx + 24, -274);
    ctx.lineTo(bx, -252);
    ctx.lineTo(bx - 24, -274);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(bx, -334, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. CIVIC EXIT DOORS (`town_hall_exit`: x=200)
  if (viewLeft < 340) {
    ctx.save();
    if (state.nearbyInteractableId === 'town_hall_exit') {
      drawHighlightFrame(ctx, frameCount, 120, -242, 160, 244);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(130, -232, 140, 232);
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(138, -222, 60, 222);
    ctx.fillRect(202, -222, 60, 222);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(150, -268, 100, 26);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← CIVIC EXIT', 200, -255);
    ctx.restore();
  }

  // 3. CIVIC RECORDS COUNTER & TOWN ORIGIN REGISTRY (`records_desk_top`: x=470..690, y=-68, interactable x=580)
  if (viewRight > 440 && viewLeft < 730) {
    ctx.save();
    if (state.nearbyInteractableId === 'town_records_cabinet') {
      drawHighlightFrame(ctx, frameCount, 460, -206, 240, 208);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;

    // Steel filing cabinets behind counter
    for (const fx of [488, 586]) {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(fx, -192, 86, 126);
      for (const dy of [-182, -142, -102]) {
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(fx + 8, dy, 70, 32);
        ctx.fillStyle = '#FAF6EC';
        ctx.fillRect(fx + 26, dy + 8, 34, 12);
      }
    }
    // Manila file labeled "BLACK (?)" peeking from top drawer!
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(604, -208, 48, 18);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLACK (?)', 628, -199);

    // Polished Oak Records Counter (`y = -68`, width = 220)
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(470, -68, 220, 68);
    ctx.fillStyle = '#A86D3A';
    ctx.fillRect(466, -68, 228, 14);
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.fillText('TOWN ORIGIN REGISTRY', 580, -28);
    ctx.restore();
  }

  // 4. OAK COURTROOM CHAMBER DIVIDER PILASTER (x = 810)
  if (viewRight > 770 && viewLeft < 850) {
    ctx.save();
    ctx.fillStyle = '#5D3318';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.4;
    ctx.fillRect(796, -464, 28, 464);
    ctx.restore();
  }

  // 5. COURTROOM GALLERY BENCH (`gallery_bench`: x=860, y=-48, w=168)
  if (viewRight > 840 && viewLeft < 1060) {
    drawParkBench(ctx, 860, 168, -48, '#7C4620');
  }

  // 6. EXHIBIT A — STICKMAN LAND PLUSHIE GLASS DISPLAY CASE (`teal_plushie_case`: x=1090)
  if (viewRight > 1030 && viewLeft < 1150) {
    ctx.save();
    if (state.nearbyInteractableId === 'teal_plushie_case') {
      drawHighlightFrame(ctx, frameCount, 1046, -162, 88, 164);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.2;
    // Oak pedestal
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(1058, -76, 64, 76);
    // Reinforced glass cube
    ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.fillRect(1056, -148, 68, 72);
    // Precious Stickman Land Plushie inside!
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(1090, -118, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.fillRect(1084, -122, 3.5, 4);
    ctx.fillRect(1092, -122, 3.5, 4);
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1090, -104);
    ctx.lineTo(1090, -84);
    ctx.moveTo(1078, -96);
    ctx.lineTo(1102, -96);
    ctx.stroke();
    // Brass EXHIBIT A plate
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(1062, -46, 56, 22);
    ctx.fillStyle = '#14151C';
    ctx.font = '900 8px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXHIBIT A', 1090, -35);
    ctx.restore();
  }

  // 7. JUDGE TEAL'S COURTROOM BENCH (`judges_bench_top`: x=1230..1520, y=-96, interactable x=1375)
  if (viewRight > 1200) {
    ctx.save();
    if (state.nearbyInteractableId === 'teal_judge_podium') {
      drawHighlightFrame(ctx, frameCount, 1220, -238, 310, 240);
    }
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3.6;

    // Back courtroom crest & "COURT IN SESSION" plaque
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.roundRect(1285, -310, 180, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("JUDGE TEAL'S COURT", 1375, -288);

    // Tall leather Judge Chair behind bench
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(1335, -186, 80, 96, 12);
    ctx.fill();

    // Raised Oak Judge Bench (`y = -96`, x = 1230..1520)
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(1230, -96, 290, 96);
    ctx.fillStyle = '#844A22';
    ctx.fillRect(1224, -96, 302, 16);

    // Teal & gold civic crest medallion on front of bench
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(1375, -42, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.fillText('ORDER!', 1375, -42);

    // Wooden Gavel & Sounding Block on top of bench
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(1296, -108, 34, 12);
    ctx.fillStyle = '#A86D3A';
    ctx.fillRect(1306, -124, 16, 10);
    ctx.fillRect(1320, -121, 30, 5);
    ctx.restore();
  }

  // 8. Checkered Cream & Slate Civic Marble Floor + Side Walls
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-260, 0, worldW + 520, 320);
  const firstMarble = Math.floor(Math.max(-260, viewLeft - 60) / 88) * 88;
  for (let mx = firstMarble; mx <= Math.min(worldW + 260, viewRight + 88); mx += 88) {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(mx, 0, 44, 44);
    ctx.fillRect(mx + 44, 44, 44, 44);
  }

  ctx.fillStyle = '#5D3318';
  ctx.fillRect(0, -520, 48, 520);
  ctx.fillRect(worldW - 48, -520, 48, 520);

  ctx.restore();
}

// ============================================================================
// 5. SANDY DESERT & CANON TURQUOISE'S LAB EXTERIOR (`sandy_desert`)
// Matches official COLOURS map & Turquoise's Lab exterior reference screenshot
// ============================================================================

export function drawSandyDesertEnvironment(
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

  const sx0 = Number.isFinite(viewLeft) ? Math.min(-480, viewLeft - 240) : -480;
  const sx1 = Number.isFinite(viewRight)
    ? Math.max(worldW + 480, viewRight + 240)
    : worldW + 480;
  const sw = Math.max(0, sx1 - sx0);
  const desertWeather = getExplorationOutdoorWeather(state);
  const light = getWindowLightingSpec(state.worldMinutes, desertWeather);
  const isClearDay =
    (light.period === 'morning' || light.period === 'afternoon') && desertWeather === 'clear';

  // 1. Time-of-Day & Weather Desert Sky (crisp cornflower blue day -> terracotta sunset -> starlit indigo night -> ochre sandstorm)
  // Zenith band extends seamlessly to y = -2400 for all viewport aspect ratios & jump elevations.
  if (sw > 0) {
    ctx.fillStyle = isClearDay ? '#8AB7FA' : light.skyTop;
    ctx.fillRect(sx0, -2400, sw, 1952);
    ctx.fillStyle = isClearDay ? '#95BDFC' : light.skyUpperMid;
    ctx.fillRect(sx0, -450, sw, 132);
    ctx.fillStyle = isClearDay ? '#A8CAFF' : light.skyMid;
    ctx.fillRect(sx0, -320, sw, 132);
    ctx.fillStyle = isClearDay ? '#C7DEFF' : light.skyBottom;
    ctx.fillRect(sx0, -190, sw, 250);
    drawExplorationSkyWeatherClouds(ctx, state, viewLeft, viewRight, -560, 0);

    // Desert twinkling flat-fill stars at dusk/night (including upper zenith for tall viewports & jumps)
    if (light.starAlpha > 0.05) {
      ctx.save();
      const starSpanX = Math.max(1400, worldW + 480);
      for (let i = 0; i < 52; i += 1) {
        const stX = ((i * 211 + 61) % starSpanX) - 240;
        if (stX < sx0 - 12 || stX > sx1 + 12) continue;
        const stY = i < 36 ? -590 + ((i * 89) % 290) : -980 + (((i - 36) * 83) % 360);
        const twinkle = 0.55 + 0.45 * Math.sin(frameCount * 0.045 + i * 1.9);
        ctx.fillStyle = i % 5 === 0 ? '#FDE68A' : '#FEFCE8';
        ctx.globalAlpha = light.starAlpha * twinkle;
        ctx.beginPath();
        ctx.arc(stX, stY, i % 4 === 0 ? 2.5 : 1.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Desert Sun OR Crescent Moon
    const celX = worldW * 0.72;
    const celY = light.period === 'evening' ? -330 : -455;
    if (celX + 120 > viewLeft && celX - 120 < viewRight) {
      if (light.showSun) {
        ctx.fillStyle = light.sunHaloColor;
        ctx.beginPath();
        ctx.arc(celX, celY, 74, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = light.sunColor;
        ctx.beginPath();
        ctx.arc(celX, celY, 36, 0, Math.PI * 2);
        ctx.fill();
      } else if (light.showMoon) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.beginPath();
        ctx.arc(celX, celY, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(celX, celY, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = light.skyTop;
        ctx.beginPath();
        ctx.arc(celX + 13, celY - 7, 25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Faint distant City Skyline visible on the far-west horizon behind the dunes
  drawCitySkyline(ctx, -280, 560, viewLeft, viewRight, 0.42);

  // 1b. Update 2D.9 (C4): Distant Flat-Topped Red-Ochre Desert Mesas & Buttes (strictly lineless)
  const mesas: readonly [number, number, number, number][] = [
    [640, 290, 236, 1],
    [1220, 340, 268, 0],
    [2060, 320, 252, 1],
    [2640, 270, 224, 0],
    [3180, 360, 274, 1],
  ];
  for (const [mx, mw, mh, shade] of mesas) {
    if (mx + mw < viewLeft - 40 || mx > viewRight + 40) continue;
    const baseFill =
      light.period === 'night'
        ? shade === 0
          ? '#4A3446'
          : '#3B283A'
        : light.period === 'evening'
          ? shade === 0
            ? '#B4693E'
            : '#9A5432'
          : shade === 0
            ? '#C9894B'
            : '#B8783E';
    const capFill =
      light.period === 'night'
        ? '#5B4154'
        : light.period === 'evening'
          ? '#D4844C'
          : '#DF9D5C';
    ctx.fillStyle = baseFill;
    ctx.beginPath();
    ctx.moveTo(mx, -80);
    ctx.lineTo(mx + mw * 0.16, -mh);
    ctx.lineTo(mx + mw * 0.84, -mh);
    ctx.lineTo(mx + mw, -80);
    ctx.closePath();
    ctx.fill();
    // Sunlit mesa plateau rim strip
    ctx.fillStyle = capFill;
    ctx.beginPath();
    ctx.moveTo(mx + mw * 0.16, -mh);
    ctx.lineTo(mx + mw * 0.84, -mh);
    ctx.lineTo(mx + mw * 0.87, -mh + 18);
    ctx.lineTo(mx + mw * 0.13, -mh + 18);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Smooth Sweeping Golden Mid-Ground Sand Dunes (#DCA544 from official reference)
  if (sw > 0) {
    ctx.fillStyle =
      light.period === 'night' ? '#8C6C3B' : light.period === 'evening' ? '#CE8D3B' : '#DCA544';
    ctx.beginPath();
    ctx.moveTo(sx0, 0);
    ctx.lineTo(sx0, -142);
    const firstDune = Math.floor(sx0 / 680) * 680;
    for (let dx = firstDune; dx <= sx1 + 680; dx += 680) {
      ctx.quadraticCurveTo(dx + 170, -184, dx + 340, -140);
      ctx.quadraticCurveTo(dx + 510, -104, dx + 680, -148);
    }
    ctx.lineTo(sx1, 40);
    ctx.lineTo(sx0, 40);
    ctx.closePath();
    ctx.fill();

    // Soft foreground golden sand rise behind playable ground plane (#F9C864)
    ctx.fillStyle =
      light.period === 'night' ? '#A88649' : light.period === 'evening' ? '#EAB04C' : '#F9C864';
    ctx.beginPath();
    ctx.moveTo(sx0, 0);
    ctx.lineTo(sx0, -48);
    for (let dx = firstDune; dx <= sx1 + 680; dx += 680) {
      ctx.quadraticCurveTo(dx + 220, -112, dx + 420, -58);
      ctx.quadraticCurveTo(dx + 560, -24, dx + 680, -56);
    }
    ctx.lineTo(sx1, 40);
    ctx.lineTo(sx0, 40);
    ctx.closePath();
    ctx.fill();
  }

  // 2b. Update 2D.9 (C4): Lineless Desert Saguaro Cacti, Sandstone Boulders, Scrub & Frontier Posts
  const cacti: readonly [number, number, number][] = [
    [470, 0.92, 1],
    [880, 1.08, -1],
    [1980, 0.96, 1],
    [2640, 0.85, -1],
    [3035, 1.02, 1],
  ];
  for (const [cx, sc, flip] of cacti) {
    if (cx + 70 < viewLeft || cx - 70 > viewRight) continue;
    ctx.save();
    ctx.translate(cx, -8);
    ctx.scale(sc * flip, sc);
    // Soft sand shadow
    ctx.fillStyle = 'rgba(146, 100, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Main column
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(-11, -118, 22, 122, [11, 11, 4, 4]);
    ctx.fill();
    // Left & right arms
    ctx.beginPath();
    ctx.roundRect(-34, -82, 26, 14, 7);
    ctx.roundRect(-34, -104, 14, 34, 7);
    ctx.roundRect(8, -68, 24, 14, 7);
    ctx.roundRect(18, -94, 14, 38, 7);
    ctx.fill();
    // Warm sunlit ridge highlight
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.roundRect(-6, -112, 6, 108, 3);
    ctx.roundRect(-30, -100, 4, 24, 2);
    ctx.roundRect(22, -90, 4, 28, 2);
    ctx.fill();
    ctx.restore();
  }

  // Layered sandstone boulders & desert scrub tufts
  const boulders: readonly [number, number][] = [
    [360, 1.0],
    [760, 0.82],
    [1920, 0.9],
    [2175, 1.15],
    [2600, 0.86],
    [3095, 0.94],
  ];
  for (const [bx, bsc] of boulders) {
    if (bx + 80 < viewLeft || bx - 80 > viewRight) continue;
    ctx.save();
    ctx.translate(bx, 0);
    ctx.scale(bsc, bsc);
    ctx.fillStyle = '#C97F3D';
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(-28, -28);
    ctx.lineTo(-4, -38);
    ctx.lineTo(26, -24);
    ctx.lineTo(38, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DF9B52';
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(-4, -36);
    ctx.lineTo(14, -24);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    // Dry desert scrub blades tucked beside boulder
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(18, -16);
    ctx.lineTo(28, -4);
    ctx.lineTo(34, -20);
    ctx.lineTo(36, -4);
    ctx.lineTo(44, -14);
    ctx.lineTo(39, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Weathered wooden frontier fence posts near east & west approaches
  for (const fx of [570, 628, 686, 2970, 3022]) {
    if (fx + 30 < viewLeft || fx - 30 > viewRight) continue;
    ctx.fillStyle = '#8C5A2B';
    ctx.beginPath();
    ctx.roundRect(fx - 5, -48, 10, 48, [3, 3, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#A8703D';
    ctx.fillRect(fx - 5, -46, 4, 46);
  }
  if (viewRight > 560 && viewLeft < 700) {
    ctx.fillStyle = '#9A6433';
    ctx.fillRect(570, -34, 118, 6);
    ctx.fillRect(570, -18, 118, 6);
  }

  // 3. WEST RETURN SIGNPOST TO TOWN CENTRE (`desert_return_town`: x=190)
  if (viewLeft < 340) {
    drawSignpost(
      ctx,
      190,
      '← TOWN CENTRE',
      '← CITY & SHOPS',
      true,
      '#0D9488',
      '#FAF6EC',
      '#14151C',
      state.nearbyInteractableId === 'desert_return_town',
      frameCount
    );
  }

  // 4. CANON TURQUOISE'S LAB EXTERIOR (`x = 1090..1806`)
  // Flat-shaded 3D concrete cube, butter-yellow double doors with white trim, black windows,
  // red push bars & standalone dark purple-charcoal intercom speaker post!
  if (viewRight > 1020 && viewLeft < 1880) {
    ctx.save();

    // Subtle soft sand shadow beneath concrete block
    ctx.fillStyle = 'rgba(180, 128, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(1455, 6, 370, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flat angled top roof plane (#D8DADF) — aligned with `lab_roof_ledge` y = -236
    ctx.fillStyle = '#D8DADF';
    ctx.beginPath();
    ctx.moveTo(1090, -234);
    ctx.lineTo(1310, -284);
    ctx.lineTo(1808, -244);
    ctx.lineTo(1524, -214);
    ctx.closePath();
    ctx.fill();

    // Left shaded concrete wall plane (#B6B9BE)
    ctx.fillStyle = '#B6B9BE';
    ctx.beginPath();
    ctx.moveTo(1090, -234);
    ctx.lineTo(1524, -214);
    ctx.lineTo(1524, 2);
    ctx.lineTo(1090, -14);
    ctx.closePath();
    ctx.fill();

    // Right / Front bright concrete wall plane (#C9CCD1)
    ctx.fillStyle = '#C9CCD1';
    ctx.beginPath();
    ctx.moveTo(1524, -214);
    ctx.lineTo(1808, -244);
    ctx.lineTo(1796, -12);
    ctx.lineTo(1524, 2);
    ctx.closePath();
    ctx.fill();

    // Pale Butter-Yellow Double Doors (`door_turquoises_lab`: center x = 1648, strictly lineless highlight)
    if (state.nearbyInteractableId === 'door_turquoises_lab') {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${(0.28 + pulse * 0.22).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(1574, -146);
      ctx.lineTo(1722, -165);
      ctx.lineTo(1722, 1);
      ctx.lineTo(1574, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    // Crisp white door frame trim (#FFFFFF) angled slightly with perspective
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(1584, -138);
    ctx.lineTo(1712, -156);
    ctx.lineTo(1712, -6);
    ctx.lineTo(1584, 2);
    ctx.closePath();
    ctx.fill();

    // Left yellow door leaf (#FBE8A6)
    ctx.fillStyle = '#FBE8A6';
    ctx.beginPath();
    ctx.moveTo(1588, -134);
    ctx.lineTo(1646, -142);
    ctx.lineTo(1646, -3);
    ctx.lineTo(1588, 0);
    ctx.closePath();
    ctx.fill();

    // Right yellow door leaf (#FBE8A6)
    ctx.beginPath();
    ctx.moveTo(1650, -143);
    ctx.lineTo(1708, -151);
    ctx.lineTo(1708, -7);
    ctx.lineTo(1650, -3);
    ctx.closePath();
    ctx.fill();

    // Near-black rectangular upper door windows (#111111)
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.moveTo(1599, -118);
    ctx.lineTo(1635, -123);
    ctx.lineTo(1635, -75);
    ctx.lineTo(1599, -71);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1661, -127);
    ctx.lineTo(1697, -132);
    ctx.lineTo(1697, -84);
    ctx.lineTo(1661, -80);
    ctx.closePath();
    ctx.fill();

    // Bold bright-red horizontal push bars (#EF4444)
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(1605, -62);
    ctx.lineTo(1632, -65);
    ctx.lineTo(1632, -55);
    ctx.lineTo(1605, -52);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1667, -71);
    ctx.lineTo(1694, -74);
    ctx.lineTo(1694, -64);
    ctx.lineTo(1667, -61);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Standalone Dark Purple-Charcoal Intercom Speaker Post (`lab_intercom_post`: x = 1445)
    ctx.save();
    if (state.nearbyInteractableId === 'lab_intercom_post') {
      drawHighlightFrame(ctx, frameCount, 1412, -124, 66, 134);
    }
    ctx.translate(1445, 4);
    // Tapered dark post (#423B4B)
    ctx.fillStyle = '#423B4B';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-4.5, -72);
    ctx.lineTo(4.5, -72);
    ctx.lineTo(7, 0);
    ctx.closePath();
    ctx.fill();
    // Trapezoidal speaker head housing
    ctx.fillStyle = '#383142';
    ctx.beginPath();
    ctx.moveTo(-20, -114);
    ctx.lineTo(18, -112);
    ctx.lineTo(22, -74);
    ctx.lineTo(-22, -78);
    ctx.closePath();
    ctx.fill();
    // Side bevel highlight
    ctx.fillStyle = '#534A5E';
    ctx.beginPath();
    ctx.moveTo(-20, -114);
    ctx.lineTo(-14, -114);
    ctx.lineTo(-16, -78);
    ctx.lineTo(-22, -78);
    ctx.closePath();
    ctx.fill();
    // Circular dark mesh speaker grille
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.arc(0, -94, 15, 0, Math.PI * 2);
    ctx.fill();
    // Subtle crosshatch mesh lines inside circular grille
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -94, 14, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(113, 113, 122, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let g = -20; g <= 20; g += 5) {
      ctx.moveTo(g - 14, -108);
      ctx.lineTo(g + 14, -80);
      ctx.moveTo(g + 14, -108);
      ctx.lineTo(g - 14, -80);
    }
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    ctx.restore();
  }

  // 5. RED DESERT BLOCK OUTPOST (`red_desert_outpost`: x = 2290..2510, from official COLOURS map)
  if (viewRight > 2240 && viewLeft < 2600) {
    ctx.save();
    if (state.nearbyInteractableId === 'red_desert_outpost') {
      drawHighlightFrame(ctx, frameCount, 2278, -140, 272, 144);
    }
    // Soft sand shadow
    ctx.fillStyle = 'rgba(146, 100, 32, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2415, 5, 138, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Flat-shaded 3D red desert block (#EF4444 top, #B91C1C front, #F97316 right side)
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(2290, -102);
    ctx.lineTo(2344, -126);
    ctx.lineTo(2544, -126);
    ctx.lineTo(2490, -102);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(2290, -102, 200, 102);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(2490, -102);
    ctx.lineTo(2544, -126);
    ctx.lineTo(2544, -22);
    ctx.lineTo(2490, 0);
    ctx.closePath();
    ctx.fill();
    // Roof exhaust vents & amber/charcoal hazard stripe band (C4)
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(2352, -138, 42, 16);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(2358, -134, 30, 8);
    // Roof beacon light (pulses softly, glows warmly at evening/night)
    const beaconPulse = 0.6 + 0.4 * Math.sin(frameCount * 0.08);
    if (light.lampGlowAlpha > 0.08) {
      ctx.fillStyle = `rgba(254, 202, 202, ${(light.lampGlowAlpha * 0.32 * beaconPulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(2472, -138, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(2468, -134, 8, 14);
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.arc(2472, -138, 5, 0, Math.PI * 2);
    ctx.fill();
    // Hazard stripe band across upper front face
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(2290, -90, 200, 12);
    ctx.fillStyle = '#FACC15';
    for (let hx = 2296; hx < 2480; hx += 24) {
      ctx.beginPath();
      ctx.moveTo(hx, -90);
      ctx.lineTo(hx + 12, -90);
      ctx.lineTo(hx + 6, -78);
      ctx.lineTo(hx - 6, -78);
      ctx.closePath();
      ctx.fill();
    }
    // Recessed riveted blast hatch on front
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(2358, -66, 64, 66);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(2366, -58, 48, 58);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(2372, -52, 16, 46);
    ctx.fillRect(2392, -52, 16, 46);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2387, -34, 6, 12);
    ctx.restore();
  }

  // 6. WHITE'S BASE DOME (`whites_base_dome`: x = 2850, from official COLOURS map)
  if (viewRight > 2740 && viewLeft < 2980) {
    ctx.save();
    if (state.nearbyInteractableId === 'whites_base_dome') {
      drawHighlightFrame(ctx, frameCount, 2774, -124, 152, 128);
    }
    ctx.translate(2850, 0);
    // Soft sand shadow
    ctx.fillStyle = 'rgba(146, 100, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 78, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Telemetry spire behind cupola (C4)
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(24, -118, 4, 48);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(26, -120, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Smooth white hemisphere dome
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, 68, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Soft shaded right crescent on dome
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(0, 0, 68, -Math.PI * 0.32, 0);
    ctx.lineTo(18, 0);
    ctx.quadraticCurveTo(28, -44, 0, -68);
    ctx.closePath();
    ctx.fill();
    // Subtle geodesic horizontal band & recessed airlock seam (lineless)
    ctx.fillStyle = '#DBEAFE';
    ctx.fillRect(-62, -38, 124, 4);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-14, -42, 28, 34, [10, 10, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(-10, -38, 20, 28, [8, 8, 0, 0]);
    ctx.fill();
    // Top cupola hatch cap
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-22, -82, 44, 18, [10, 10, 3, 3]);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-14, -78, 28, 6);
    // Clean sealed base rim & subtle label
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-72, -10, 144, 10);
    ctx.fillStyle = '#475569';
    ctx.font = '800 9.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("WHITE'S BASE", 0, -24);
    ctx.restore();
  }

  // 7. FAR-EAST FRONTIER MARKER (`desert_frontier_sign`: x = 3190, "FOR FURTHER EXPLORATION")
  if (viewRight > 3090) {
    drawSignpost(
      ctx,
      3190,
      'FOR FURTHER',
      'EXPLORATION →',
      false,
      '#475569',
      '#E2E8F0',
      '#14151C',
      state.nearbyInteractableId === 'desert_frontier_sign',
      frameCount
    );
  }

  // 8. FOREGROUND GOLDEN SAND FLOOR (#F9C864, zero black line!)
  if (sw > 0) {
    ctx.fillStyle = '#F9C864';
    ctx.fillRect(sx0, 0, sw, 340);
    // Soft warm sand ripples below ground plane
    ctx.fillStyle = '#EAB34B';
    const firstRipple = Math.floor(sx0 / 260) * 260;
    for (let rx = firstRipple; rx <= sx1 + 260; rx += 260) {
      ctx.beginPath();
      ctx.ellipse(rx + 90, 44 + ((Math.abs(rx) / 260) % 2) * 26, 62, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// ============================================================================
// 6. CANON TURQUOISE'S SECRET LAB INTERIOR (`turquoises_lab`)
// Matches official COLOURS Lab Interior & Transdimensionalizer 2000 references
// ============================================================================

export function drawTurquoisesLabEnvironment(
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

  // 1. Flat Pale Lavender-White Lab Walls (#EFEFFD from official Images 3 & 4)
  if (ww > 0) {
    const mainW = Math.max(0, Math.min(wx1, 1680) - wx0);
    if (mainW > 0) {
      ctx.fillStyle = '#EFEFFD';
      ctx.fillRect(wx0, -640, mainW, 640);
    }
    const secStart = Math.max(wx0, 1680);
    const secW = Math.max(0, wx1 - secStart);
    if (secW > 0) {
      ctx.fillStyle = '#E3E4F5';
      ctx.fillRect(secStart, -640, secW, 640);
    }

    // Subtle upper pale lavender ceiling fascia
    ctx.fillStyle = '#DFDFF2';
    ctx.fillRect(wx0, -640, ww, 168);
  }

  // 2. Signature Soft Purple-Grey Rounded Arched Background Domes (#9B9BA8 from Images 3 & 4!)
  const domes: { x: number; w: number; h: number; r: number }[] = [
    { x: 290, w: 260, h: 268, r: 96 },
    { x: 730, w: 220, h: 174, r: 78 },
    { x: 980, w: 270, h: 256, r: 96 },
    { x: 1380, w: 220, h: 196, r: 82 },
    { x: 1840, w: 240, h: 228, r: 88 },
  ];
  ctx.fillStyle = '#9B9BA8';
  for (const d of domes) {
    if (d.x + d.w < viewLeft || d.x > viewRight) continue;
    ctx.beginPath();
    ctx.roundRect(d.x, -d.h, d.w, d.h, [d.r, d.r, 0, 0]);
    ctx.fill();
  }

  // 3. CANON BUTTER-YELLOW DOUBLE LAB EXIT DOORS (`turquoises_lab_exit`: x=190)
  if (viewLeft < 340) {
    ctx.save();
    if (state.nearbyInteractableId === 'turquoises_lab_exit') {
      drawHighlightFrame(ctx, frameCount, 114, -236, 152, 238);
    }
    // Crisp white door trim matching exterior
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(122, -226, 136, 226);
    // Double pale butter-yellow leaves (#FBE8A6)
    ctx.fillStyle = '#FBE8A6';
    ctx.fillRect(128, -220, 59, 220);
    ctx.fillRect(193, -220, 59, 220);
    // Dark upper windows
    ctx.fillStyle = '#111111';
    ctx.fillRect(138, -196, 39, 64);
    ctx.fillRect(203, -196, 39, 64);
    // Bright red horizontal push bars
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(138, -112, 39, 11);
    ctx.fillRect(203, -112, 39, 11);
    // Clean EXIT header
    ctx.fillStyle = '#525260';
    ctx.beginPath();
    ctx.roundRect(132, -264, 116, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← SANDY DESERT', 190, -250);
    ctx.restore();
  }

  // 4. THERAPY CORNER (`therapy_chair_ledge`: x=370..498, y=-52, interactable x=434)
  if (viewRight > 330 && viewLeft < 580) {
    ctx.save();
    if (state.nearbyInteractableId === 'lab_therapy_corner') {
      drawHighlightFrame(ctx, frameCount, 358, -172, 186, 174);
    }
    // Clean lineless poster on lavender wall
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(382, -242, 106, 72);
    ctx.fillStyle = '#0D9488';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('THERAPY', 435, -218);
    ctx.fillStyle = '#475569';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('RETHINK CHOICES', 435, -196);

    // Cosy Teal Armchair (`y = -52`, x = 370..498)
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(378, -112, 112, 68, 12);
    ctx.fill();
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.roundRect(370, -52, 128, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#115E59';
    ctx.fillRect(378, -18, 16, 18);
    ctx.fillRect(474, -18, 16, 18);

    // Side table + clipboard & tissue box
    ctx.fillStyle = '#B4B4D6';
    ctx.fillRect(508, -56, 40, 56);
    ctx.fillStyle = '#9898BD';
    ctx.fillRect(508, -46, 40, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(515, -70, 26, 14);
    ctx.restore();
  }

  // 5. WOBBLY POTION TABLE (`wobbly_potion_table`: x=610..860, y=-74, interactable x=735)
  if (viewRight > 590 && viewLeft < 900) {
    ctx.save();
    if (state.nearbyInteractableId === 'lab_potion_table') {
      drawHighlightFrame(ctx, frameCount, 600, -144, 270, 146);
    }
    // Lavender-grey lab legs (right leg shimmed with a red book!)
    ctx.fillStyle = '#8F90AB';
    ctx.fillRect(624, -62, 14, 62);
    ctx.fillRect(832, -62, 14, 50);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(824, -12, 30, 12);
    // Clean periwinkle tabletop (`y = -74`, width = 250)
    ctx.fillStyle = '#B4B4D6';
    ctx.fillRect(610, -74, 250, 15);
    ctx.fillStyle = '#C7C7E4';
    ctx.fillRect(610, -74, 250, 5);

    // Shimmering Invisibility Potion wobbling near left edge!
    const wobble = Math.sin(frameCount * 0.14) * 0.09;
    ctx.save();
    ctx.translate(656, -74);
    ctx.rotate(wobble);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.beginPath();
    ctx.arc(0, -16, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(-5, -40, 10, 12);
    ctx.restore();

    // Bubbling Turquoise Flask in centre
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.moveTo(722, -74);
    ctx.lineTo(734, -112);
    ctx.lineTo(744, -112);
    ctx.lineTo(756, -74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5EEAD4';
    ctx.beginPath();
    ctx.arc(739, -92, 4, 0, Math.PI * 2);
    ctx.fill();

    // Empty "SUPER STRENGTH" pedestal + yellow sticky note blaming Gold!
    ctx.fillStyle = '#7E7F9A';
    ctx.fillRect(784, -86, 56, 12);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(790, -124, 46, 34);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 7.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MISSING!', 813, -112);
    ctx.fillStyle = '#14151C';
    ctx.fillText('- GOLD?', 813, -100);
    ctx.restore();
  }

  // 6. CANON INVENTION WORKBENCH: TRANSDIMENSIONALIZER 2000 & RGB DOME BUTTONS
  // (`lab_invention_table`: x=960..1270, y=-74, interactable `lab_transdimensionalizer`: x=1115)
  // Direct recreation of official Image 4 (`Nexus-Verse_vs_Colours__12__081d7a86.png`)!
  if (viewRight > 930 && viewLeft < 1310) {
    ctx.save();
    if (state.nearbyInteractableId === 'lab_transdimensionalizer') {
      drawHighlightFrame(ctx, frameCount, 950, -120, 330, 122);
    }

    // Pale Periwinkle-Lavender Workbench (#B4B4D6 tabletop, #9898BD supports)
    ctx.fillStyle = '#9898BD';
    ctx.fillRect(976, -62, 16, 62);
    ctx.fillRect(1238, -62, 16, 62);
    ctx.fillRect(992, -58, 246, 14);
    ctx.fillStyle = '#B4B4D6';
    ctx.fillRect(960, -74, 310, 18);
    ctx.fillStyle = '#C7C7E6';
    ctx.fillRect(960, -74, 310, 5);

    // TRANSDIMENSIONALIZER 2000 (sleek flat-shaded dark grey L-shaped device from Image 4)
    ctx.save();
    ctx.translate(1042, -74);
    // Angled grip / handle side plane
    ctx.fillStyle = '#4A4A4E';
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.lineTo(-28, -32);
    ctx.lineTo(-4, -32);
    ctx.lineTo(-20, 0);
    ctx.closePath();
    ctx.fill();
    // Main front-facing handle face
    ctx.fillStyle = '#626266';
    ctx.fillRect(-48, -14, 28, 14);
    // Main horizontal barrel top face
    ctx.fillStyle = '#6E6E73';
    ctx.beginPath();
    ctx.moveTo(-28, -32);
    ctx.lineTo(74, -32);
    ctx.lineTo(66, -20);
    ctx.lineTo(-34, -20);
    ctx.closePath();
    ctx.fill();
    // Barrel front side face
    ctx.fillStyle = '#58585C';
    ctx.fillRect(-10, -20, 76, 16);
    // Dark recessed trigger housing + crisp white rectangular trigger (#F4F4F5)
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-16, -20, 12, 14);
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(-10, -18, 6, 14);
    // Barrel end cap & black circular muzzle (#09090B)
    ctx.fillStyle = '#48484C';
    ctx.beginPath();
    ctx.moveTo(66, -20);
    ctx.lineTo(74, -32);
    ctx.lineTo(74, -14);
    ctx.lineTo(66, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.ellipse(70, -17, 3.6, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Crisp white serif label "Transdimensionalizer 2000"
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 6.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Transdimensionalizer 2000', 22, -26);
    ctx.restore();

    // Glossy Primary-Coloured Semi-Spherical Dome Buttons (Red/Green/Blue cluster from Image 4!)
    const buttons: [number, number, string, string][] = [
      // Back row
      [1160, -80, '#2563EB', '#60A5FA'],
      [1190, -80, '#22C55E', '#86EFAC'],
      [1220, -80, '#EF4444', '#FCA5A5'],
      // Middle row
      [1174, -75, '#EF4444', '#FCA5A5'],
      [1204, -75, '#22C55E', '#86EFAC'],
      [1234, -75, '#2563EB', '#60A5FA'],
      // Front row
      [1188, -71, '#22C55E', '#86EFAC'],
      [1218, -71, '#2563EB', '#60A5FA'],
      [1246, -71, '#EF4444', '#FCA5A5'],
    ];
    for (const [bx, by, baseCol, glossCol] of buttons) {
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.arc(bx, by, 13, Math.PI, 0);
      ctx.ellipse(bx, by, 13, 3.2, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      // Glossy top dome highlight
      ctx.fillStyle = glossCol;
      ctx.beginPath();
      ctx.ellipse(bx - 3, by - 7.5, 5, 2.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. CLEAN LINELESS UPPER LAB CATWALKS (`lab_catwalk_left`: 610..960 & `lab_catwalk_right`: 1090..1410, y=-194)
  for (const [cx, cw] of [
    [610, 350],
    [1090, 320],
  ] as [number, number][]) {
    if (cx + cw < viewLeft || cx > viewRight) continue;
    ctx.save();
    // Light silver suspension rods & railing
    ctx.fillStyle = '#B0B1BE';
    ctx.fillRect(cx + 16, -472, 4, 278);
    ctx.fillRect(cx + cw - 20, -472, 4, 278);
    ctx.fillRect(cx + 8, -242, cw - 16, 4);
    for (let px = cx + 10; px <= cx + cw - 10; px += 58) {
      ctx.fillRect(px, -242, 4, 48);
    }
    // Catwalk deck (`y = -194`)
    ctx.fillStyle = '#7E7F92';
    ctx.fillRect(cx, -194, cw, 16);
    ctx.fillStyle = '#B4B4D6';
    ctx.fillRect(cx, -194, cw, 5);
    ctx.restore();
  }

  // 8. LAB SECURITY CONSOLE DESK (`lab_console_desk`: x=1380..1600, y=-68, interactable x=1490)
  if (viewRight > 1360 && viewLeft < 1630) {
    ctx.save();
    if (state.nearbyInteractableId === 'lab_main_console') {
      drawHighlightFrame(ctx, frameCount, 1370, -162, 240, 164);
    }
    // Dual flat-panel monitors
    for (const mx of [1402, 1496]) {
      ctx.fillStyle = '#525260';
      ctx.fillRect(mx, -142, 78, 62);
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(mx + 8, -134, 62, 42);
      ctx.fillStyle = '#5EEAD4';
      ctx.fillRect(mx + 14, -124, 42, 5);
      ctx.fillRect(mx + 14, -112, 50, 5);
      ctx.fillRect(mx + 14, -100, 30, 5);
      ctx.fillStyle = '#7E7F92';
      ctx.fillRect(mx + 33, -80, 12, 12);
    }
    // Console desk (`y = -68`, width = 220)
    ctx.fillStyle = '#9898BD';
    ctx.fillRect(1380, -68, 220, 68);
    ctx.fillStyle = '#B4B4D6';
    ctx.fillRect(1376, -68, 228, 14);
    ctx.restore();
  }

  // 9. SECRET BACK ROOM PARTITION (x=1680) & ALCOVE PROPS (`secret_room_crates`: 1910..2056, y=-66)
  if (viewRight > 1640) {
    ctx.save();
    // Clean flat partition header separating Main Lab & Secret Back Room
    ctx.fillStyle = '#9B9BA8';
    ctx.fillRect(1668, -472, 34, 222);
    ctx.fillStyle = '#7E7F92';
    ctx.fillRect(1668, -250, 34, 14);

    // Hide & Seek alcove board
    if (state.nearbyInteractableId === 'lab_secret_room_inspect') {
      drawHighlightFrame(ctx, frameCount, 1900, -172, 240, 174);
    }
    ctx.fillStyle = '#525260';
    ctx.fillRect(2004, -220, 156, 86);
    ctx.fillStyle = '#5EEAD4';
    ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SECRET BACK ROOM', 2082, -194);
    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('YELLOW & CYAN WERE HERE', 2082, -166);

    // Stacked Lab Crates (`secret_room_crates`: x=1910..2056, y=-66)
    ctx.fillStyle = '#9B9BA8';
    ctx.fillRect(1910, -66, 72, 66);
    ctx.fillRect(1984, -66, 72, 66);
    ctx.fillStyle = '#14B8A6';
    ctx.fillRect(1910, -42, 72, 12);
    ctx.fillRect(1984, -42, 72, 12);
    ctx.restore();
  }

  // 10. CANON PERSPECTIVE SILVER-GREY TILED LAB FLOOR (#C5C6D0 tiles + #9A9BA5 grout from Image 3!)
  ctx.fillStyle = '#C5C6D0';
  ctx.fillRect(-260, 0, worldW + 520, 320);

  // Horizontal perspective tile grout bands
  ctx.fillStyle = '#9A9BA5';
  ctx.fillRect(-260, 40, worldW + 520, 10);
  ctx.fillRect(-260, 96, worldW + 520, 14);
  ctx.fillRect(-260, 172, worldW + 520, 18);

  // Angled perspective vertical grout lines matching Image 3 (strictly clipped below floorY=0)
  const firstTileX = Math.floor(Math.max(-260, viewLeft - 140) / 136) * 136;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-260, 0, worldW + 520, 320);
  ctx.clip();
  ctx.strokeStyle = '#9A9BA5';
  ctx.lineWidth = 10;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (let tx = firstTileX; tx <= Math.min(worldW + 260, viewRight + 140); tx += 136) {
    const lean = ((tx - state.camera.x) / 760) * 64;
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx + lean, 320);
  }
  ctx.stroke();
  ctx.restore();

  // Clean flat lavender-grey end walls
  ctx.fillStyle = '#B6B7C6';
  ctx.fillRect(0, -520, 48, 520);
  ctx.fillRect(worldW - 48, -520, 48, 520);

  ctx.restore();
}
