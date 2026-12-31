import { getExplorationOutdoorWeather } from './explorationWeatherRenderer';
import {
  drawBed,
  drawBoundaryWalls,
  drawCharacterDoor,
  drawDaylightWindow,
  drawHardwoodFloorSegment,
  drawWallSconce,
  drawWallShellSection,
} from './houseRenderer';
import { AreaId, ExplorationState } from './types';

// ============================================================================
// 1. 3RD FLOOR BEDROOM HALLWAY (`greens_house_third_floor`)
// ============================================================================

const THIRD_FLOOR_DOORS: {
  interactId: string;
  centerX: number;
  label: string;
  accent: string;
  textColor: string;
  tag: string;
}[] = [
  { interactId: 'door_bedroom_purple', centerX: 740, label: 'PURPLE', accent: '#9333EA', textColor: '#FFFFFF', tag: 'NO NOISE' },
  { interactId: 'door_bedroom_pink', centerX: 1240, label: 'PINK', accent: '#EC4899', textColor: '#FFFFFF', tag: 'VIP ONLY' },
  { interactId: 'door_bedroom_shared_west', centerX: 1740, label: 'SHARED W', accent: '#0F766E', textColor: '#FFFFFF', tag: 'SHARED' },
  { interactId: 'door_bedroom_shared_east', centerX: 2240, label: 'SHARED E', accent: '#475569', textColor: '#FFFFFF', tag: 'SHARED' },
];

export function drawGreensHouseThirdFloorEnvironment(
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

  // 1. Bright Attic-Level Warm Plaster Corridor Shell
  drawWallShellSection(ctx, 0, worldW, {
    wallColor: '#D9B68C',
    crownColor: '#EFE0C9',
    wainscotColor: '#B57F4D',
    railColor: '#744522',
  });

  // Exposed wooden attic rafters along upper ceiling band
  ctx.fillStyle = '#6E4121';
  for (let rx = 240; rx < worldW - 120; rx += 460) {
    if (rx + 60 < viewLeft || rx - 60 > viewRight) continue;
    ctx.fillRect(rx - 14, -640, 28, 160);
  }

  // Bright attic dormer skylights along the corridor
  const atticWeather = getExplorationOutdoorWeather(state);
  for (const wx of [990, 1990]) {
    if (wx + 160 < viewLeft || wx - 40 > viewRight) continue;
    drawDaylightWindow(
      ctx,
      wx - 64,
      -406,
      128,
      96,
      'day',
      state.worldMinutes,
      atticWeather,
      state.frameCount
    );
  }

  // 2. DESCENDING STAIRWELL BACK TO 2ND FLOOR (x = 104..324)
  if (viewLeft < 560) {
    ctx.save();
    if (state.nearbyInteractableId === 'stairs_third_to_second') {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.22 + pulse * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(94, -118, 240, 124, 12);
      ctx.fill();
    }
    ctx.fillStyle = '#3B200E';
    ctx.fillRect(108, -76, 212, 76);
    ctx.fillStyle = '#B5743E';
    ctx.fillRect(114, -18, 132, 16);
    ctx.fillStyle = '#8F562C';
    ctx.fillRect(114, -38, 86, 18);
    ctx.fillStyle = '#6D3B18';
    ctx.fillRect(114, -58, 44, 18);

    // Balusters & top rail
    ctx.strokeStyle = '#4B2810';
    ctx.lineWidth = 5;
    for (let bx = 132; bx <= 304; bx += 28) {
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx, -92);
      ctx.stroke();
    }
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(100, -100, 228, 14);
    ctx.fillRect(100, -112, 18, 112);
    ctx.fillRect(310, -112, 18, 112);

    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.roundRect(154, -158, 124, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#5D3318';
    ctx.font = '800 11px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↓ 2ND FLOOR', 216, -144);

    // Framed 3rd-floor landing plaque
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(388, -320, 152, 64);
    ctx.fillStyle = '#15803D';
    ctx.font = '900 11px "Bricolage Grotesque", sans-serif';
    ctx.fillText('3RD FLOOR', 464, -298);
    ctx.fillStyle = '#5D3318';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('UPPER BEDROOMS', 464, -276);
    ctx.restore();
  }

  // 3. WALL SCONCES & 4 CANON 3RD-FLOOR DOORS
  for (const sx of [464, 990, 1490, 1990, 2460]) {
    if (sx + 80 < viewLeft || sx - 80 > viewRight) continue;
    drawWallSconce(ctx, sx, -276);
  }

  for (const d of THIRD_FLOOR_DOORS) {
    if (d.centerX + 120 < viewLeft || d.centerX - 120 > viewRight) continue;
    drawCharacterDoor(ctx, {
      centerX: d.centerX,
      label: d.label,
      accentColor: d.accent,
      accentTextColor: d.textColor,
      highlighted: state.nearbyInteractableId === d.interactId,
      frameCount,
    });
    // Small door sub-tag underneath nameplate
    ctx.save();
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(d.centerX - 28, -146, 56, 18);
    ctx.fillStyle = '#14151C';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.tag, d.centerX, -137);
    ctx.restore();
  }

  // 4. HALLWAY FURNITURE (`third_hall_bench`, `third_hall_console`)
  // Bench (`third_hall_bench`: x=944, y=-54, w=124)
  if (viewRight > 900 && viewLeft < 1120) {
    ctx.save();
    ctx.translate(944, 0);
    ctx.fillStyle = '#7C4620';
    ctx.fillRect(10, -44, 12, 44);
    ctx.fillRect(102, -44, 12, 44);
    ctx.fillStyle = '#A46130';
    ctx.fillRect(0, -54, 124, 14);
    ctx.restore();
  }

  // Console Table (`third_hall_console`: x=1948, y=-74, w=140)
  if (viewRight > 1900 && viewLeft < 2140) {
    ctx.save();
    ctx.translate(1948, 0);
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(12, -62, 12, 62);
    ctx.fillRect(116, -62, 12, 62);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(0, -74, 140, 14);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(56, -98, 28, 24);
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(70, -108, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. FLOOR, RUNNER RUG & BOUNDARY WALLS
  drawHardwoodFloorSegment(ctx, -320, worldW + 640);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(360, -4, 2110, 10);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(380, -2, 2070, 4);

  drawBoundaryWalls(ctx, worldW, wallW);
  ctx.restore();
}

// ============================================================================
// 2. 3RD FLOOR BEDROOMS (`bedroom_purple`, `bedroom_pink`, `bedroom_shared_*`)
// ============================================================================

interface ThirdFloorBedroomSpec {
  wallColor: string;
  crownColor: string;
  wainscotColor: string;
  railColor: string;
  accent: string;
  accentText: string;
  quilt: string;
  pillow: string;
}

const THIRD_FLOOR_BEDROOM_SPECS: Record<string, ThirdFloorBedroomSpec> = {
  bedroom_purple: {
    wallColor: '#D6C4EA',
    crownColor: '#F2EAF9',
    wainscotColor: '#9876BD',
    railColor: '#581C87',
    accent: '#9333EA',
    accentText: '#FFFFFF',
    quilt: '#9333EA',
    pillow: '#F3E8FF',
  },
  bedroom_pink: {
    wallColor: '#F6C6E2',
    crownColor: '#FDF0F8',
    wainscotColor: '#D17BB0',
    railColor: '#831843',
    accent: '#EC4899',
    accentText: '#FFFFFF',
    quilt: '#EC4899',
    pillow: '#FCE7F3',
  },
  bedroom_shared_west: {
    wallColor: '#C9DDD6',
    crownColor: '#ECF6F3',
    wainscotColor: '#7AA396',
    railColor: '#115E59',
    accent: '#0F766E',
    accentText: '#FFFFFF',
    quilt: '#0D9488',
    pillow: '#CCFBF1',
  },
  bedroom_shared_east: {
    wallColor: '#D2D9E3',
    crownColor: '#EEF2F7',
    wainscotColor: '#8795AA',
    railColor: '#334155',
    accent: '#475569',
    accentText: '#FFFFFF',
    quilt: '#64748B',
    pillow: '#E2E8F0',
  },
};

export function isExtraBedroomArea(id: AreaId): boolean {
  return id in THIRD_FLOOR_BEDROOM_SPECS;
}

export function drawExtraBedroomEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { area, frameCount } = state;
  const worldW = area.worldWidth;
  const wallW = area.wallThickness;
  const theme = area.theme;
  const spec = THIRD_FLOOR_BEDROOM_SPECS[theme] ?? THIRD_FLOOR_BEDROOM_SPECS.bedroom_purple;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawWallShellSection(ctx, 0, worldW, {
    wallColor: spec.wallColor,
    crownColor: spec.crownColor,
    wainscotColor: spec.wainscotColor,
    railColor: spec.railColor,
  });

  // Daylight Window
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

  // Exit Door back to 3rd Floor Hallway (x = 196)
  drawCharacterDoor(ctx, {
    centerX: 196,
    label: '3RD FLR',
    accentColor: spec.accent,
    accentTextColor: spec.accentText,
    highlighted: state.nearbyInteractableId === area.interactables[0]?.id,
    frameCount,
    detail: 'exit',
  });

  if (theme === 'bedroom_shared_west') {
    // Two neutral twin beds + bedside nightstand with house note + shared chest of drawers
    drawBed(ctx, 396, 214, -62, '#0D9488', '#CCFBF1', false);
    drawBed(ctx, 716, 214, -62, '#0284C7', '#E0F2FE', false);

    // Nightstand between twin beds (`shared_west_note` at x=660)
    ctx.save();
    if (state.nearbyInteractableId === 'shared_west_note') {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.24 + pulse * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(626, -86, 70, 90, 10);
      ctx.fill();
    }
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(634, -58, 54, 58);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(630, -64, 62, 10);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(648, -74, 24, 10);
    ctx.restore();

    // Shared Chest of Drawers (`shared_west_dresser`: x=1048, y=-86, w=116)
    ctx.save();
    ctx.translate(1048, 0);
    ctx.fillStyle = '#5D3A22';
    ctx.fillRect(0, -86, 116, 86);
    ctx.fillStyle = '#8C5B38';
    ctx.fillRect(-4, -90, 124, 10);
    ctx.fillStyle = '#472B17';
    ctx.fillRect(12, -72, 92, 26);
    ctx.fillRect(12, -38, 92, 26);
    ctx.restore();
  } else if (theme === 'bedroom_shared_east') {
    // Shared Study Desk (`shared_east_desk`: x=406, y=-76, w=176)
    ctx.save();
    if (state.nearbyInteractableId === 'shared_east_note') {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.24 + pulse * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(396, -110, 196, 114, 10);
      ctx.fill();
    }
    ctx.translate(406, 0);
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, -66, 14, 66);
    ctx.fillRect(152, -66, 14, 66);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, -76, 176, 14);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(28, -86, 44, 10);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(106, -98, 42, 22);
    ctx.restore();

    // Twin Bunk Bed (`shared_east_bunk_bottom` y=-62, `shared_east_bunk_top` y=-162, x=696, w=236)
    drawBed(ctx, 696, 236, -62, '#475569', '#E2E8F0', false);
    // Upper bunk frame, posts, mattress & side ladder
    ctx.save();
    ctx.fillStyle = '#5D3A22';
    ctx.fillRect(696, -214, 16, 214);
    ctx.fillRect(916, -214, 16, 214);
    ctx.fillRect(706, -152, 216, 16);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(712, -168, 204, 22);
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(710, -168, 152, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(890, -172, 22, 10, -0.06, 0, Math.PI * 2);
    ctx.fill();
    // Wooden ladder rungs on left side of bunk
    ctx.fillStyle = '#8C5B38';
    ctx.fillRect(718, -162, 6, 162);
    ctx.fillRect(752, -162, 6, 162);
    for (let ly = -140; ly <= -26; ly += 28) {
      ctx.fillRect(718, ly, 40, 6);
    }
    ctx.restore();

    // Shared Wardrobe (`shared_east_wardrobe`: x=1050, y=-94, w=114)
    ctx.save();
    ctx.translate(1050, 0);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, -94, 114, 94);
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, -82, 44, 72);
    ctx.fillRect(60, -82, 44, 72);
    ctx.restore();
  } else {
    // Purple's Room or Pink's Room
    drawBed(ctx, 698, 240, -62, spec.quilt, spec.pillow, false);

    const posterSymbol = theme === 'bedroom_purple' ? 'CLOUD' : 'PORTAL';
    ctx.save();
    ctx.translate(502, -252);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-62, -46, 124, 92);
    ctx.fillStyle = spec.accent;
    if (posterSymbol === 'PORTAL') {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-14, 4, 18, 0, Math.PI * 2);
      ctx.arc(12, 4, 18, 0, Math.PI * 2);
      ctx.arc(0, -10, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Desk
    ctx.save();
    ctx.translate(412, 0);
    ctx.fillStyle = spec.railColor;
    ctx.fillRect(10, -68, 14, 68);
    ctx.fillRect(152, -68, 14, 68);
    ctx.fillStyle = spec.wainscotColor;
    ctx.fillRect(0, -78, 176, 14);
    ctx.restore();

    // Right Dresser / Cabinet
    ctx.save();
    ctx.translate(1050, 0);
    ctx.fillStyle = spec.railColor;
    ctx.fillRect(0, -88, 114, 88);
    ctx.fillStyle = spec.accent;
    ctx.fillRect(14, -74, 86, 26);
    ctx.fillRect(14, -38, 86, 26);
    ctx.restore();
  }

  // Floor, Rug & Boundary Walls
  drawHardwoodFloorSegment(ctx, -320, worldW + 640);
  ctx.fillStyle = spec.accent;
  ctx.fillRect(640, -4, 340, 9);

  drawBoundaryWalls(ctx, worldW, wallW);
  ctx.restore();
}
