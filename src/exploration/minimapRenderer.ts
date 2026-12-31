import type { FighterId } from '../engine/types';
import { getColouriteById } from './colourites';
import {
  collectMinimapAreaGeometry,
  computeMinimapNavigationState,
  sampleAreaFloorY,
  type MinimapAreaGeometry,
} from './minimapNavigation';
import {
  classifyMinimapCollider,
  getMinimapThemePalette,
  isIndoorAreaId,
  type MinimapThemePalette,
} from './minimapThemes';
import {
  getCharacterExplorationPerk,
  getEffectiveMinimapWindowWidth,
} from './perks';
import { getWindowLightingSpec } from './worldTime';
import type { AreaDefinition, AreaId, ExplorationState, MinimapZoomMode, SolidCollider } from './types';

type MinimapNavigationState = ReturnType<typeof computeMinimapNavigationState>;

// =============================================================================
// UPDATE 2D.7 — OVERHAULED LIVE 2D EXPLORATION MINIMAP CANVAS RENDERER
// Renders an environment-aware miniature architectural/topographic cross-section
// derived strictly from real AreaDefinition geometry, sub-zones, colliders,
// exits, NPCs, and existing Wayfinder navigation state.
// =============================================================================

export {
  classifyMinimapCollider,
  getMinimapThemePalette,
  isIndoorAreaId,
  resolveMinimapEnvironmentKind,
} from './minimapThemes';

export const MINIMAP_CSS_WIDTH = 284;
export const MINIMAP_CSS_HEIGHT = 124;

export const MINIMAP_ZOOM_WINDOW_WIDTH: Record<MinimapZoomMode, number> = {
  close: 1340,
  wide: 2450,
};

const MINIMAP_EXIT_AREA_SHORT_LABELS: Partial<Record<AreaId, string>> = {
  town_centre: 'Town Ctr',
  downtown_shopping_centre: 'Shopping',
  downtown_civic_boulevard: 'Civic Blvd',
  downtown_police_station: 'Police',
  downtown_hospital_grounds: 'Hospital',
  downtown_hospital_reception: 'Reception',
  downtown_market_lane: 'Market',
  downtown_rooftops: 'Rooftops',
  rainbow_mart: 'Mart',
  the_arcade: 'Arcade',
  town_hall: 'Town Hall',
  neighbourhood_street: 'Oak Lane',
  greens_front_yard: 'Front Yard',
  greens_back_garden: 'Garden',
  greens_living_room: 'Living Rm',
  greens_garage: 'Garage',
  greens_basement: 'Basement',
  greens_house_upstairs: 'Upstairs',
  greens_house_third_floor: '3rd Floor',
  bedroom_green: 'Green & Yel',
  bedroom_blue: 'Blue & Cyan',
  bedroom_black: 'Rose & Blk',
  bedroom_shared_west: 'Shared W',
  bedroom_shared_east: 'Shared E',
  school_grounds: 'School',
  school_hallway: 'Hallway',
  classroom_year10: 'Rm 104',
  classroom_year13: 'Rm 105',
  classroom_detention: 'Rm 106',
  sandy_desert: 'Desert',
  turquoises_lab: 'Lab',
  forest_edge_trail: 'Trailhead',
  forest_creek_crossing: 'Creek',
  forest_deep_woods: 'Deep Woods',
  forest_hollow_grotto: 'Hollow',
  forest_sunlit_glade: 'Glade',
  forest_pine_ridge: 'Pine Ridge',
};

export function formatMinimapExitShortLabel(
  label: string,
  toAreaId: AreaId | null
): string {
  if (toAreaId) {
    const mapped = MINIMAP_EXIT_AREA_SHORT_LABELS[toAreaId];
    if (mapped) return mapped;
    if (toAreaId.startsWith('bedroom_')) {
      const owner = toAreaId.slice('bedroom_'.length);
      return `${owner.charAt(0).toUpperCase()}${owner.slice(1)}'s Rm`;
    }
  }
  const cleaned = label
    .replace(/^(Return to|Walk to|Enter|Step Out to|Climb to|Descend to|Go to)\s+/i, '')
    .trim();
  if (cleaned.length <= 11) return cleaned;
  return `${cleaned.slice(0, 10).trim()}…`;
}

export function computeMinimapWindowBounds(
  areaWidth: number,
  playerX: number,
  zoomMode: MinimapZoomMode = 'close',
  avatarId?: FighterId
): { windowWidth: number; minWorldX: number; maxWorldX: number } {
  const baseWidth = MINIMAP_ZOOM_WINDOW_WIDTH[zoomMode] ?? MINIMAP_ZOOM_WINDOW_WIDTH.close;
  const desiredWidth = avatarId
    ? getEffectiveMinimapWindowWidth(avatarId, baseWidth)
    : baseWidth;
  const windowWidth = Math.min(Math.max(1, areaWidth), desiredWidth);
  const halfWin = windowWidth * 0.5;
  const minWorldX = Math.max(0, Math.min(areaWidth - windowWidth, playerX - halfWin));
  return {
    windowWidth,
    minWorldX,
    maxWorldX: minWorldX + windowWidth,
  };
}

/**
 * Computes stable, well-proportioned vertical world bounds for the visible slice.
 * Excludes full-height edge boundary walls and suspended archway headers so flat indoor
 * rooms and streets don't get squished into the bottom 25% of the canvas.
 */
export function computeMinimapVerticalBounds(
  area: AreaDefinition,
  geom: Pick<MinimapAreaGeometry, 'activeColliders' | 'accessibleExits'>,
  nav: Pick<MinimapNavigationState, 'targetPoint' | 'waypoints'>,
  playerY: number,
  minWorldX: number,
  maxWorldX: number,
  terrainSamples: Array<{ x: number; y: number }>
): { minWorldY: number; maxWorldY: number; worldSpanY: number } {
  const indoors = isIndoorAreaId(area.id);
  let minWorldY = Math.min(indoors ? -185 : -195, playerY - 110);
  let maxWorldY = Math.max(36, playerY + 34);

  for (const pt of terrainSamples) {
    if (pt.y - 84 < minWorldY) minWorldY = pt.y - 84;
    if (pt.y + 38 > maxWorldY) maxWorldY = pt.y + 38;
  }

  for (const col of geom.activeColliders) {
    if (col.x + col.width < minWorldX - 60 || col.x > maxWorldX + 60) continue;
    const kind = classifyMinimapCollider(col, area);
    if (kind === 'boundary_wall' || kind === 'arch_header') continue;
    const headroom = kind === 'structure_roof' ? 38 : 34;
    if (col.y - headroom < minWorldY) minWorldY = col.y - headroom;
    if (col.y + col.height + 16 > maxWorldY) maxWorldY = col.y + col.height + 16;
  }

  for (const ex of geom.accessibleExits) {
    if (ex.x < minWorldX - 40 || ex.x > maxWorldX + 40) continue;
    if (ex.y - 60 < minWorldY) minWorldY = ex.y - 60;
    if (ex.y + 24 > maxWorldY) maxWorldY = ex.y + 24;
  }

  if (nav.targetPoint) {
    if (nav.targetPoint.y - 46 < minWorldY) minWorldY = nav.targetPoint.y - 46;
    if (nav.targetPoint.y + 28 > maxWorldY) maxWorldY = nav.targetPoint.y + 28;
  }

  for (const wp of nav.waypoints) {
    if (wp.x < minWorldX - 40 || wp.x > maxWorldX + 40) continue;
    if (wp.y - 42 < minWorldY) minWorldY = wp.y - 42;
    if (wp.y + 26 > maxWorldY) maxWorldY = wp.y + 26;
  }

  const worldSpanY = Math.max(210, maxWorldY - minWorldY);
  return { minWorldY, maxWorldY, worldSpanY };
}

function shortenSubZoneName(name: string): string {
  const firstSegment = name.split(/[—–&]/)[0]?.trim() || name.trim();
  if (firstSegment.length <= 15) return firstSegment;
  return `${firstSegment.slice(0, 14).trim()}…`;
}

/**
 * Draws environment-tailored visual context behind the playable geometry.
 * Purely atmospheric/architectural framing that respects real subZones & exits.
 */
function drawEnvironmentBackdrop(
  ctx: CanvasRenderingContext2D,
  area: AreaDefinition,
  palette: MinimapThemePalette,
  geom: MinimapAreaGeometry,
  cssWidth: number,
  cssHeight: number,
  minWorldX: number,
  maxWorldX: number,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number,
  terrainSamples: Array<{ x: number; y: number }>,
  worldMinutes: number,
  frameCount: number
): void {
  const avgFloorY =
    terrainSamples.length > 0
      ? toScreenY(
          terrainSamples.reduce((sum, pt) => sum + pt.y, 0) / terrainSamples.length
        )
      : cssHeight * 0.78;

  // 0. Outdoor time-of-day celestial cues (strictly lineless, behind sub-zones/terrain/markers)
  if (!palette.indoors) {
    const light = getWindowLightingSpec(worldMinutes);
    ctx.save();
    if (light.starAlpha > 0.05) {
      const starMaxY = Math.max(24, avgFloorY - 22);
      for (let i = 0; i < 12; i += 1) {
        const sx = 12 + ((i * 53 + 17) % Math.max(40, Math.round(cssWidth - 24)));
        const sy = 7 + ((i * 29 + 5) % Math.max(16, Math.round(starMaxY - 8)));
        const twinkle = 0.55 + 0.45 * Math.sin(frameCount * 0.05 + i * 1.7);
        ctx.fillStyle = i % 4 === 0 ? '#FDE68A' : '#FEFCE8';
        ctx.globalAlpha = light.starAlpha * twinkle * 0.85;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 3 === 0 ? 1.15 : 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (light.showMoon) {
      const mx = cssWidth - 22;
      const my = 16;
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(mx, my, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = light.skyTop;
      ctx.beginPath();
      ctx.arc(mx + 2.0, my - 1.0, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (light.showSun) {
      const sx = cssWidth - 22;
      const sy = light.period === 'evening' ? 24 : 16;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = light.sunColor;
      ctx.beginPath();
      ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = light.sunColor;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 1. Sub-zone architectural bays / district bands (strictly from real area.subZones)
  if (area.subZones && area.subZones.length > 0) {
    for (let i = 0; i < area.subZones.length; i += 1) {
      const sz = area.subZones[i];
      if (sz.endX < minWorldX || sz.startX > maxWorldX) continue;
      const sx1 = Math.max(0, toScreenX(sz.startX));
      const sx2 = Math.min(cssWidth, toScreenX(sz.endX));
      if (sx2 - sx1 < 2) continue;

      ctx.fillStyle = i % 2 === 0 ? palette.bayTintA : palette.bayTintB;
      ctx.fillRect(sx1, 0, sx2 - sx1, cssHeight);

      // Subtle divider tick between adjacent real sub-zones
      if (i > 0 && sz.startX > minWorldX + 12 && sz.startX < maxWorldX - 12) {
        const divX = toScreenX(sz.startX);
        ctx.save();
        ctx.strokeStyle = palette.bayDivider;
        ctx.lineWidth = 1;
        if (!palette.indoors) {
          ctx.setLineDash([2.5, 3]);
        }
        ctx.beginPath();
        ctx.moveTo(divX, palette.indoors ? 7 : 12);
        ctx.lineTo(divX, Math.min(cssHeight - 8, avgFloorY));
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 2. Indoor architectural ceiling, wainscoting, lab blueprint grid, or cavern vault
  if (palette.indoors) {
    if (area.id === 'forest_hollow_grotto') {
      // Natural jagged mossy cavern vault ceiling
      ctx.fillStyle = palette.ceilingFill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cssWidth, 0);
      for (let x = cssWidth; x >= 0; x -= 18) {
        const worldAtX = minWorldX + (x / cssWidth) * (maxWorldX - minWorldX);
        const ridge = 9 + Math.sin(worldAtX * 0.011) * 3.5 + Math.cos(worldAtX * 0.027) * 2;
        ctx.lineTo(x, ridge);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.ceilingLine;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      // Crisp ceiling beam & soffit
      ctx.fillStyle = palette.ceilingFill;
      ctx.fillRect(0, 0, cssWidth, 6);
      ctx.fillStyle = palette.ceilingLine;
      ctx.fillRect(0, 6, cssWidth, 1.5);
    }

    // Subtle wainscoting or architectural dado band inside home / town / school / hospital
    if (
      palette.kind === 'greens_house' ||
      palette.kind === 'town_centre' ||
      palette.kind === 'school' ||
      palette.kind === 'hospital'
    ) {
      const dadoY = Math.max(24, avgFloorY - 22);
      ctx.fillStyle = palette.horizonFill;
      ctx.fillRect(0, dadoY, cssWidth, Math.max(4, avgFloorY - dadoY));
      ctx.strokeStyle = palette.horizonAccent;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, dadoY);
      ctx.lineTo(cssWidth, dadoY);
      ctx.stroke();
    }

    // Turquoise's Lab: crisp subtle sci-fi blueprint coordinate grid
    if (area.id === 'turquoises_lab') {
      ctx.save();
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 0.8;
      const stepWorld = 180;
      const firstGridX = Math.ceil(minWorldX / stepWorld) * stepWorld;
      for (let wx = firstGridX; wx < maxWorldX; wx += stepWorld) {
        const sx = toScreenX(wx);
        ctx.beginPath();
        ctx.moveTo(sx, 8);
        ctx.lineTo(sx, avgFloorY);
        ctx.stroke();
      }
      for (let y = 26; y < avgFloorY - 8; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cssWidth, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shopping Centre skylight atrium arches
    if (area.id === 'downtown_shopping_centre') {
      ctx.save();
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.lineWidth = 1.2;
      const span = 260;
      const firstBay = Math.floor(minWorldX / span) * span;
      for (let wx = firstBay; wx < maxWorldX + span; wx += span) {
        const x1 = toScreenX(wx);
        const x2 = toScreenX(wx + span);
        const mx = (x1 + x2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(x1, 18);
        ctx.quadraticCurveTo(mx, 7, x2, 18);
        ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }

  // 3. Outdoor environment silhouettes (purely distant horizon atmosphere)
  ctx.save();
  if (palette.kind === 'forest') {
    // Distant layered hills + soft conifer/oak canopy silhouettes
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(0, cssHeight);
    for (let x = 0; x <= cssWidth; x += 12) {
      const wx = minWorldX + (x / cssWidth) * (maxWorldX - minWorldX);
      const hillY = avgFloorY - 26 - Math.sin(wx * 0.0024) * 10 - Math.cos(wx * 0.0055) * 5;
      ctx.lineTo(x, Math.max(18, hillY));
    }
    ctx.lineTo(cssWidth, cssHeight);
    ctx.closePath();
    ctx.fill();

    // Subtle tree canopy crowns anchored along distant treeline
    ctx.fillStyle = palette.horizonAccent;
    ctx.globalAlpha = 0.28;
    const treeSpacing = 175;
    const firstTree = Math.floor(minWorldX / treeSpacing) * treeSpacing;
    for (let wx = firstTree; wx <= maxWorldX + treeSpacing; wx += treeSpacing) {
      const tx = toScreenX(wx);
      const groundAtTx = toScreenY(sampleAreaFloorY(area, wx));
      const h = 24 + ((Math.abs(Math.round(wx)) * 13) % 16);
      const isPine = area.id === 'forest_pine_ridge' || Math.round(wx / treeSpacing) % 2 === 0;
      if (isPine) {
        ctx.beginPath();
        ctx.moveTo(tx, groundAtTx - h - 10);
        ctx.lineTo(tx - 9, groundAtTx - 6);
        ctx.lineTo(tx + 9, groundAtTx - 6);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(tx, groundAtTx - h + 2, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (palette.kind === 'desert_lab') {
    // Sweeping distant desert dunes
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, cssHeight);
    for (let x = 0; x <= cssWidth; x += 10) {
      const wx = minWorldX + (x / cssWidth) * (maxWorldX - minWorldX);
      const duneY = avgFloorY - 22 - Math.sin(wx * 0.0021) * 11 - Math.sin(wx * 0.0048 + 1.2) * 5;
      ctx.lineTo(x, Math.max(20, duneY));
    }
    ctx.lineTo(cssWidth, cssHeight);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.horizonAccent;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (palette.kind === 'downtown') {
    // Crisp layered urban skyline silhouettes
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.34;
    const bldgW = 190;
    const firstBldg = Math.floor(minWorldX / bldgW) * bldgW;
    for (let wx = firstBldg; wx <= maxWorldX + bldgW; wx += bldgW) {
      const bx1 = toScreenX(wx);
      const bw = Math.max(12, toScreenX(wx + bldgW * 0.82) - bx1);
      const seed = Math.abs(Math.round(wx / bldgW) * 37 + 11);
      const bh = 28 + (seed % 34);
      const by = Math.max(14, avgFloorY - bh);
      ctx.fillRect(bx1, by, bw, avgFloorY - by + 4);
    }
  } else if (palette.kind === 'hospital') {
    // Clean hospital building facade silhouette with subtle cross emblem above real reception entrance
    const facadeY = Math.max(20, avgFloorY - 40);
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(10, facadeY, cssWidth - 20, avgFloorY - facadeY);
    ctx.fillStyle = palette.horizonAccent;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(10, facadeY, cssWidth - 20, 3);

    const hospExit = geom.accessibleExits.find(
      (ex) => ex.toAreaId === 'downtown_hospital_reception'
    );
    if (hospExit && hospExit.x >= minWorldX && hospExit.x <= maxWorldX) {
      const cx = toScreenX(hospExit.x);
      const cy = Math.max(28, facadeY + 12);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(cx - 1.4, cy - 4.5, 2.8, 9);
      ctx.fillRect(cx - 4.5, cy - 1.4, 9, 2.8);
    }
  } else if (palette.kind === 'school') {
    // Brick school campus backdrop band
    const campusY = Math.max(24, avgFloorY - 36);
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(0, campusY, cssWidth, avgFloorY - campusY);
    ctx.fillStyle = palette.horizonAccent;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(0, campusY, cssWidth, 2.5);
  } else {
    // Town Centre & Neighbourhood Street: subtle neighbourhood roofline band
    ctx.fillStyle = palette.horizonFill;
    ctx.globalAlpha = 0.36;
    const lotW = 240;
    const firstLot = Math.floor(minWorldX / lotW) * lotW;
    for (let wx = firstLot; wx <= maxWorldX + lotW; wx += lotW) {
      const bx = toScreenX(wx);
      const bw = Math.max(16, toScreenX(wx + lotW * 0.78) - bx);
      const seed = Math.abs(Math.round(wx / lotW) * 29 + 7);
      const bh = 22 + (seed % 22);
      const by = Math.max(20, avgFloorY - bh);
      ctx.fillRect(bx, by, bw, avgFloorY - by + 2);
      if (area.id !== 'town_centre') {
        // Gentle pitched roof silhouette for residential streets/yards
        ctx.beginPath();
        ctx.moveTo(bx - 1, by);
        ctx.lineTo(bx + bw * 0.5, by - 7);
        ctx.lineTo(bx + bw + 1, by);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/**
 * Draws real area colliders with clear visual differentiation (walls, stairs, roofs/canopies,
 * natural boulders/boughs, furniture/props) strictly from `geom.activeColliders`.
 */
function drawMinimapCollider(
  ctx: CanvasRenderingContext2D,
  col: SolidCollider,
  area: AreaDefinition,
  palette: MinimapThemePalette,
  minWorldX: number,
  maxWorldX: number,
  padX: number,
  cssWidth: number,
  drawH: number,
  worldSpanY: number,
  toScreenX: (wx: number) => number,
  toScreenY: (wy: number) => number
): void {
  if (col.x + col.width < minWorldX || col.x > maxWorldX) return;

  const kind = classifyMinimapCollider(col, area);
  const x1 = Math.max(padX - 4, toScreenX(col.x));
  const x2 = Math.min(cssWidth - padX + 4, toScreenX(col.x + col.width));
  const w = Math.max(3, x2 - x1);
  const y1 = toScreenY(col.y);
  const rawH = (col.height / worldSpanY) * drawH;
  const floorScreenY = toScreenY(sampleAreaFloorY(area, col.x + col.width * 0.5));

  ctx.save();

  switch (kind) {
    case 'boundary_wall': {
      // Sleek architectural perimeter wall cap on left/right edge
      const wallW = Math.max(4, Math.min(8, w));
      const wallX = col.x <= 16 ? Math.max(0, x1) : Math.min(cssWidth - wallW, x2 - wallW);
      const topY = palette.indoors ? 6 : Math.max(10, floorScreenY - 56);
      const wallH = Math.max(14, floorScreenY - topY + 2);
      ctx.fillStyle = palette.wallFill;
      ctx.fillRect(wallX, topY, wallW, wallH);
      ctx.strokeStyle = palette.wallStroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(wallX + 0.5, topY + 0.5, wallW - 1, wallH - 1);
      break;
    }

    case 'arch_header': {
      // Suspended interior doorway / archway lintel dropping from ceiling
      const archBottomY = Math.min(floorScreenY - 14, toScreenY(col.y + col.height));
      const archTopY = palette.indoors ? 6 : 0;
      const archH = Math.max(6, archBottomY - archTopY);
      ctx.fillStyle = palette.wallFill;
      ctx.fillRect(x1, archTopY, Math.max(4, w), archH);
      ctx.fillStyle = palette.ceilingLine;
      ctx.fillRect(x1, archTopY + archH - 1.5, Math.max(4, w), 1.5);
      break;
    }

    case 'stair': {
      // Crisp stepped stair / escalator block
      const h = Math.max(4, Math.min(7, rawH));
      ctx.fillStyle = palette.stairFill;
      ctx.fillRect(x1, y1, w, h);
      // Subtle vertical riser shadow down toward floor for stairs
      const dropH = Math.min(10, Math.max(0, floorScreenY - (y1 + h)));
      if (dropH > 1) {
        ctx.fillStyle = palette.stairFill;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x1 + 1, y1 + h, Math.max(1, w - 2), dropH);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = palette.stairTread;
      ctx.fillRect(x1, y1, w, 1.8);
      break;
    }

    case 'structure_roof': {
      // Overhead canopy, awning, marquee, catwalk, bridge, or mezzanine deck
      const h = Math.max(3.5, Math.min(6, rawH));
      const lbl = (col.label ?? '').toLowerCase();
      const drawsSupportLegs =
        !palette.indoors ||
        lbl.includes('canopy') ||
        lbl.includes('awning') ||
        lbl.includes('portico') ||
        lbl.includes('shelter') ||
        lbl.includes('gantry') ||
        lbl.includes('bridge') ||
        lbl.includes('span') ||
        lbl.includes('balcony') ||
        lbl.includes('mezzanine') ||
        lbl.includes('catwalk');
      // Ultra-subtle support struts visually anchoring canopies/bridges (never high aerial boughs/wall shelves)
      const legBottom = Math.min(floorScreenY, y1 + 44);
      if (drawsSupportLegs && col.y >= -250 && legBottom > y1 + h + 4 && w >= 12) {
        ctx.strokeStyle = palette.roofFill;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1 + 2.5, y1 + h);
        ctx.lineTo(x1 + 2.5, legBottom);
        ctx.moveTo(x2 - 2.5, y1 + h);
        ctx.lineTo(x2 - 2.5, legBottom);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = palette.roofFill;
      ctx.beginPath();
      ctx.roundRect(x1, y1, w, h, 1.5);
      ctx.fill();
      ctx.fillStyle = palette.roofTrim;
      ctx.fillRect(x1 + 0.5, y1, Math.max(1, w - 1), 1.7);
      break;
    }

    case 'natural_rock_bough': {
      // Organic rounded boulders, stepping stones, sandstone mesas, hedges, tree boughs
      const lbl = (col.label ?? '').toLowerCase();
      const isGroundFeature =
        (lbl.includes('hedge') || lbl.includes('planter') || lbl.includes('boulder')) &&
        col.y >= -115 &&
        floorScreenY > y1 + 3;
      const h = isGroundFeature
        ? Math.max(5, floorScreenY - y1)
        : Math.max(4, Math.min(9, rawH));
      ctx.fillStyle = palette.naturalFill;
      ctx.beginPath();
      ctx.roundRect(x1, y1, w, h, isGroundFeature ? [3, 3, 0, 0] : 3);
      ctx.fill();
      ctx.fillStyle = palette.naturalTop;
      ctx.beginPath();
      ctx.roundRect(x1 + 0.5, y1, Math.max(1.5, w - 1), 2.2, [2.5, 2.5, 0, 0]);
      ctx.fill();
      break;
    }

    case 'furniture_prop': {
      // Grounded miniature furniture / vehicle / counter / bench cross-section
      const restsOnFloor = col.y >= -145 && floorScreenY > y1 + 2;
      const rawPropH = restsOnFloor
        ? floorScreenY - y1
        : Math.max(5, Math.min(18, rawH));
      const h = Math.max(4, rawPropH);
      ctx.fillStyle = palette.furnitureFill;
      ctx.globalAlpha = col.type === 'platform' ? 0.70 : 0.88;
      ctx.beginPath();
      ctx.roundRect(x1, y1, w, h, restsOnFloor ? [2, 2, 0, 0] : 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Crisp walkable top surface highlight
      ctx.fillStyle = palette.furnitureTop;
      ctx.fillRect(x1 + 0.5, y1, Math.max(1.5, w - 1), 2);
      ctx.strokeStyle = palette.furnitureStroke;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x1 + 0.4, y1 + 0.4, Math.max(1, w - 0.8), Math.max(1, h - 0.8));
      break;
    }

    case 'platform_ledge': {
      const h = Math.max(3.5, Math.min(5.5, rawH));
      ctx.fillStyle = palette.platformFill;
      ctx.beginPath();
      ctx.roundRect(x1, y1, w, h, 1.5);
      ctx.fill();
      ctx.fillStyle = palette.platformTop;
      ctx.fillRect(x1 + 0.5, y1, Math.max(1, w - 1), 1.6);
      break;
    }

    case 'solid_block':
    default: {
      const h = Math.max(5, rawH);
      ctx.fillStyle = palette.wallFill;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(x1, y1, w, h, 1.5);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.wallStroke;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders the live 2D minimap directly onto `ctx` without triggering React state updates.
 */
export function renderExplorationMinimap(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  cssWidth = MINIMAP_CSS_WIDTH,
  cssHeight = MINIMAP_CSS_HEIGHT,
  zoomMode: MinimapZoomMode = 'close'
): void {
  const { area, player } = state;
  const palette = getMinimapThemePalette(area.id, state.worldMinutes);

  ctx.save();
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  // 1. Environment sky / interior wall gradient wash
  const bgGrad = ctx.createLinearGradient(0, 0, 0, cssHeight);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(0.58, palette.bgMid);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  // 2. Sliding world X window centered on player (respecting Close/Wide + White Tactical Eye)
  const { windowWidth, minWorldX, maxWorldX } = computeMinimapWindowBounds(
    area.worldWidth,
    player.x,
    zoomMode,
    player.avatarId
  );

  // 3. Collect existing live navigation + real area geometry (Wayfinder untouched)
  const nav = computeMinimapNavigationState(state);
  const geom = collectMinimapAreaGeometry(state, nav.targetExitId);

  // 4. Sample real terrain profile across visible window
  const sampleCount = 44;
  const terrainSamples: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    const wx = minWorldX + (windowWidth * i) / sampleCount;
    const wy = sampleAreaFloorY(area, wx);
    terrainSamples.push({ x: wx, y: wy });
  }

  // 5. Compute rock-steady vertical framing (ignoring tall boundary walls)
  const { minWorldY, worldSpanY } = computeMinimapVerticalBounds(
    area,
    geom,
    nav,
    player.y,
    minWorldX,
    maxWorldX,
    terrainSamples
  );

  const padX = 8;
  const padTop = palette.indoors ? 11 : 9;
  const padBottom = area.worldWidth > windowWidth + 40 ? 11 : 7;
  const drawW = cssWidth - padX * 2;
  const drawH = cssHeight - padTop - padBottom;

  const toScreenX = (wx: number) =>
    padX + ((wx - minWorldX) / Math.max(1, windowWidth)) * drawW;
  const toScreenY = (wy: number) =>
    padTop + ((wy - minWorldY) / worldSpanY) * drawH;

  // 6. Environment-tailored architectural/biome backdrop & real sub-zone bays
  drawEnvironmentBackdrop(
    ctx,
    area,
    palette,
    geom,
    cssWidth,
    cssHeight,
    minWorldX,
    maxWorldX,
    toScreenX,
    toScreenY,
    terrainSamples,
    state.worldMinutes,
    state.frameCount
  );

  // 7. Creek water surface inside real depressed woodland creek basins (e.g. forest_creek_crossing)
  if (palette.kind === 'forest' && !palette.indoors) {
    const hasCreekDip = terrainSamples.some((pt) => pt.y > 24);
    if (hasCreekDip) {
      const waterLevelY = toScreenY(22);
      ctx.save();
      ctx.beginPath();
      let inWater = false;
      let startScreenX = 0;
      for (let i = 0; i < terrainSamples.length; i += 1) {
        const pt = terrainSamples[i];
        const sx = toScreenX(pt.x);
        if (pt.y > 22 && !inWater) {
          inWater = true;
          startScreenX = sx;
          ctx.moveTo(sx, waterLevelY);
        } else if (pt.y <= 22 && inWater) {
          inWater = false;
          ctx.lineTo(sx, waterLevelY);
          ctx.lineTo(sx, cssHeight);
          ctx.lineTo(startScreenX, cssHeight);
          ctx.closePath();
        }
      }
      if (inWater) {
        ctx.lineTo(cssWidth, waterLevelY);
        ctx.lineTo(cssWidth, cssHeight);
        ctx.lineTo(startScreenX, cssHeight);
        ctx.closePath();
      }
      ctx.fillStyle = palette.waterFill;
      ctx.globalAlpha = 0.45;
      ctx.fill();
      ctx.strokeStyle = palette.waterHighlight;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 1; i < terrainSamples.length; i += 1) {
        if (terrainSamples[i - 1].y > 22 && terrainSamples[i].y > 22) {
          ctx.moveTo(toScreenX(terrainSamples[i - 1].x), waterLevelY);
          ctx.lineTo(toScreenX(terrainSamples[i].x), waterLevelY);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 8. Real ground terrain cross-section with top cap + earth/floor depth gradient
  if (terrainSamples.length >= 2) {
    const firstScreenX = toScreenX(terrainSamples[0].x);
    const lastScreenX = toScreenX(terrainSamples[terrainSamples.length - 1].x);
    const topMostTerrainY = Math.min(...terrainSamples.map((pt) => toScreenY(pt.y)));

    ctx.beginPath();
    ctx.moveTo(firstScreenX, cssHeight);
    for (const pt of terrainSamples) {
      ctx.lineTo(toScreenX(pt.x), toScreenY(pt.y));
    }
    ctx.lineTo(lastScreenX, cssHeight);
    ctx.closePath();

    const groundGrad = ctx.createLinearGradient(0, topMostTerrainY, 0, cssHeight);
    groundGrad.addColorStop(0, palette.groundFill);
    groundGrad.addColorStop(1, palette.groundDeep);
    ctx.fillStyle = groundGrad;
    ctx.fill();

    // Top surface cap stripe (grass verge, floorboards, sand crust, curb)
    ctx.beginPath();
    ctx.moveTo(toScreenX(terrainSamples[0].x), toScreenY(terrainSamples[0].y) + 1.5);
    for (let i = 1; i < terrainSamples.length; i += 1) {
      ctx.lineTo(toScreenX(terrainSamples[i].x), toScreenY(terrainSamples[i].y) + 1.5);
    }
    ctx.strokeStyle = palette.groundCap;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Crisp ink ground silhouette line
    ctx.beginPath();
    ctx.moveTo(toScreenX(terrainSamples[0].x), toScreenY(terrainSamples[0].y));
    for (let i = 1; i < terrainSamples.length; i += 1) {
      ctx.lineTo(toScreenX(terrainSamples[i].x), toScreenY(terrainSamples[i].y));
    }
    ctx.strokeStyle = palette.groundStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // 9. Real colliders — walls, arches, stairs, canopies/bridges, boulders/boughs, furniture
  for (const col of geom.activeColliders) {
    drawMinimapCollider(
      ctx,
      col,
      area,
      palette,
      minWorldX,
      maxWorldX,
      padX,
      cssWidth,
      drawH,
      worldSpanY,
      toScreenX,
      toScreenY
    );
  }

  // 10. Quiet sub-zone micro-tags tucked cleanly along the upper edge (anti-clutter)
  const reservedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const px = toScreenX(player.x);
  const py = toScreenY(player.y) - 9;
  // Reserve player badge footprint so labels never sit on top of the player
  reservedBoxes.push({ x1: px - 13, y1: py - 13, x2: px + 13, y2: py + 12 });

  // 11. Blocked / locked passage markers (distinct muted locked doorway)
  for (const blk of geom.blockedExits) {
    if (blk.x < minWorldX || blk.x > maxWorldX) continue;
    const bx = toScreenX(blk.x);
    const by = toScreenY(blk.y);
    ctx.save();
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx - 4, by - 10, 8, 10, [2.5, 2.5, 0, 0]);
    ctx.fill();
    ctx.stroke();
    // Tiny lock bar
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(bx - 2.2, by - 5);
    ctx.lineTo(bx + 2.2, by - 5);
    ctx.stroke();
    ctx.restore();
  }

  // 12. Accessible exits (crisp arched doorways + anti-overlap destination tags)
  let hasOffLeftExit = false;
  let hasOffRightExit = false;
  const visibleExitLabels: Array<{
    exX: number;
    exY: number;
    text: string;
    isTarget: boolean;
  }> = [];

  for (const ex of geom.accessibleExits) {
    if (ex.x < minWorldX - 24) {
      hasOffLeftExit = true;
      continue;
    }
    if (ex.x > maxWorldX + 24) {
      hasOffRightExit = true;
      continue;
    }
    const exX = Math.max(padX + 2, Math.min(cssWidth - padX - 2, toScreenX(ex.x)));
    const exY = toScreenY(ex.y);
    const isTarget = ex.isRouteTarget;

    ctx.save();
    if (isTarget) {
      // Subtle golden highlight glow around target exit doorway
      ctx.beginPath();
      ctx.arc(exX, exY - 6, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.30)';
      ctx.fill();
    }

    // Outer doorway arch frame
    ctx.fillStyle = isTarget ? '#FACC15' : '#10B981';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(exX - 4.5, exY - 12.5, 9, 12.5, [4, 4, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Inner recessed portal opening for unmistakable doorway silhouette
    ctx.fillStyle = isTarget ? '#92400E' : '#065F46';
    ctx.beginPath();
    ctx.roundRect(exX - 2.1, exY - 9.2, 4.2, 8.8, [2, 2, 0, 0]);
    ctx.fill();
    ctx.restore();

    visibleExitLabels.push({
      exX,
      exY,
      text: formatMinimapExitShortLabel(ex.label, ex.toAreaId),
      isTarget,
    });
  }

  // Place exit destination micro-labels cleanly with anti-overlap & stem tick
  if (visibleExitLabels.length > 0) {
    visibleExitLabels.sort((a, b) => Number(b.isTarget) - Number(a.isTarget));
    ctx.save();
    ctx.font = '800 8px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const item of visibleExitLabels) {
      const measuredW = Math.ceil(ctx.measureText(item.text).width);
      const pillW = Math.min(76, measuredW + 8);
      const pillH = 12.5;
      const clampedCenterX = Math.max(
        4 + pillW * 0.5,
        Math.min(cssWidth - 4 - pillW * 0.5, item.exX)
      );
      const topLimit = palette.indoors ? 10 : 4;
      // When an exit sits high near the top edge (e.g. Shopping Centre Rooftops),
      // place its tag cleanly below the doorway so it never overlaps the beacon.
      const isHighExit = item.exY - 28 < topLimit + 4;
      const candidateYs = isHighExit
        ? [
            Math.min(cssHeight - padBottom - pillH - 2, item.exY + 4),
            Math.min(cssHeight - padBottom - pillH - 2, item.exY + 18),
            topLimit,
          ]
        : [
            Math.max(topLimit, item.exY - 28),
            Math.max(topLimit, item.exY - 42),
            Math.max(topLimit, topLimit + 2),
            Math.min(cssHeight - padBottom - pillH - 2, item.exY + 4),
          ];

      let chosenY: number | null = null;
      for (const cy of candidateYs) {
        if (cy < topLimit || cy + pillH > cssHeight - 4) continue;
        const collides = reservedBoxes.some(
          (b) =>
            clampedCenterX - pillW * 0.5 < b.x2 + 2 &&
            clampedCenterX + pillW * 0.5 > b.x1 - 2 &&
            cy < b.y2 + 2 &&
            cy + pillH > b.y1 - 2
        );
        if (!collides) {
          chosenY = cy;
          break;
        }
      }
      if (chosenY === null) continue;

      const x1 = clampedCenterX - pillW * 0.5;
      reservedBoxes.push({ x1, y1: chosenY, x2: x1 + pillW, y2: chosenY + pillH });

      // Tiny vertical connector tick from tag down to doorway arch
      if (chosenY + pillH < item.exY - 12 && Math.abs(clampedCenterX - item.exX) <= pillW * 0.45) {
        ctx.strokeStyle = item.isTarget ? '#D97706' : 'rgba(20, 21, 28, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(item.exX, chosenY + pillH);
        ctx.lineTo(item.exX, item.exY - 12.5);
        ctx.stroke();
      }

      ctx.fillStyle = item.isTarget ? '#FACC15' : 'rgba(20, 21, 28, 0.88)';
      ctx.beginPath();
      ctx.roundRect(x1, chosenY, pillW, pillH, 3);
      ctx.fill();

      if (item.isTarget) {
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.fillStyle = item.isTarget ? '#14151C' : '#FAF6EC';
      ctx.fillText(item.text, clampedCenterX, chosenY + pillH * 0.5 + 0.5);
    }
    ctx.restore();
  }

  // Place subtle sub-zone header micro-labels ONLY in free open spans along top bar
  if (area.subZones && area.subZones.length > 1) {
    ctx.save();
    ctx.font = '700 7.5px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const topY = palette.indoors ? 10 : 5;
    for (const sz of area.subZones) {
      const visStart = Math.max(minWorldX, sz.startX);
      const visEnd = Math.min(maxWorldX, sz.endX);
      if (visEnd - visStart < windowWidth * 0.22) continue;
      const sx1 = toScreenX(visStart);
      const sx2 = toScreenX(visEnd);
      const midX = (sx1 + sx2) * 0.5;
      const label = shortenSubZoneName(sz.name);
      const textW = Math.ceil(ctx.measureText(label).width);
      const boxW = textW + 7;
      const boxH = 10.5;
      if (boxW > sx2 - sx1 - 8) continue;
      const x1 = midX - boxW * 0.5;
      const collides = reservedBoxes.some(
        (b) => x1 < b.x2 + 3 && x1 + boxW > b.x1 - 3 && topY < b.y2 + 2 && topY + boxH > b.y1 - 2
      );
      if (collides) continue;
      reservedBoxes.push({ x1, y1: topY, x2: x1 + boxW, y2: topY + boxH });
      ctx.fillStyle = palette.zoneTagBg;
      ctx.beginPath();
      ctx.roundRect(x1, topY, boxW, boxH, 2.5);
      ctx.fill();
      ctx.fillStyle = palette.zoneTagText;
      ctx.fillText(label, midX, topY + boxH * 0.5 + 0.3);
    }
    ctx.restore();
  }

  // Off-window exit directional edge cues (emerald)
  if (hasOffLeftExit) {
    ctx.save();
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2.5, cssHeight * 0.52);
    ctx.lineTo(8, cssHeight * 0.52 - 4);
    ctx.lineTo(8, cssHeight * 0.52 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (hasOffRightExit) {
    ctx.save();
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cssWidth - 2.5, cssHeight * 0.52);
    ctx.lineTo(cssWidth - 8, cssHeight * 0.52 - 4);
    ctx.lineTo(cssWidth - 8, cssHeight * 0.52 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 13. Active Wayfinder Route (100% existing computeMinimapNavigationState data)
  if (nav.summary?.status === 'routing' && nav.waypoints.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawSegmentPath = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      maneuver: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      if (maneuver === 'jump') {
        const mx = (x1 + x2) * 0.5;
        const apexY = Math.min(y1, y2) - Math.min(18, 8 + Math.abs(y1 - y2) * 0.25);
        ctx.quadraticCurveTo(mx, apexY, x2, y2);
      } else if (maneuver === 'drop') {
        const mx = x1 + (x2 - x1) * 0.65;
        const ctrlY = Math.min(y1, y2) + 2;
        ctx.quadraticCurveTo(mx, ctrlY, x2, y2);
      } else {
        ctx.lineTo(x2, y2);
      }
    };

    // Pass A: Crisp dark ink casing underneath route
    for (let i = 1; i < nav.waypoints.length; i += 1) {
      const a = nav.waypoints[i - 1];
      const b = nav.waypoints[i];
      drawSegmentPath(
        toScreenX(a.x),
        toScreenY(a.y) - 6.5,
        toScreenX(b.x),
        toScreenY(b.y) - 6.5,
        b.maneuver
      );
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 4.6;
      ctx.stroke();
    }

    // Pass B: Animated high-contrast inner route line (Gold walk / Sky jump / Coral drop)
    for (let i = 1; i < nav.waypoints.length; i += 1) {
      const a = nav.waypoints[i - 1];
      const b = nav.waypoints[i];
      const ax = toScreenX(a.x);
      const ay = toScreenY(a.y) - 6.5;
      const bx = toScreenX(b.x);
      const by = toScreenY(b.y) - 6.5;
      drawSegmentPath(ax, ay, bx, by, b.maneuver);
      const segColor =
        b.maneuver === 'jump'
          ? '#38BDF8'
          : b.maneuver === 'drop'
            ? '#FB923C'
            : '#FACC15';
      ctx.strokeStyle = segColor;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(b.maneuver === 'jump' || b.maneuver === 'drop' ? [3.5, 3] : [5.5, 4]);
      ctx.lineDashOffset = -(state.frameCount * 0.35);
      ctx.stroke();
      ctx.setLineDash([]);

      // Maneuver chevron cue at jump/drop transitions
      if (b.maneuver === 'jump' || b.maneuver === 'drop') {
        const mx = (ax + bx) * 0.5;
        const my = b.maneuver === 'jump' ? Math.min(ay, by) - 7 : (ay + by) * 0.5;
        if (mx >= padX + 4 && mx <= cssWidth - padX - 4) {
          ctx.fillStyle = segColor;
          ctx.strokeStyle = '#14151C';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (b.maneuver === 'jump') {
            ctx.moveTo(mx, my - 3.8);
            ctx.lineTo(mx + 3.8, my + 2.6);
            ctx.lineTo(mx - 3.8, my + 2.6);
          } else {
            ctx.moveTo(mx, my + 3.8);
            ctx.lineTo(mx + 3.8, my - 2.6);
            ctx.lineTo(mx - 3.8, my - 2.6);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Destination beacon or off-window golden directional chevron
    if (nav.targetPoint) {
      const rawTx = toScreenX(nav.targetPoint.x);
      const ty = Math.max(18, Math.min(cssHeight - 16, toScreenY(nav.targetPoint.y) - 9));
      const pulse = 0.65 + 0.35 * Math.sin(state.frameCount * 0.12);

      if (rawTx < padX + 4 || rawTx > cssWidth - padX - 4) {
        const isRight = rawTx > cssWidth - padX - 4;
        const edgeX = isRight ? cssWidth - 11 : 11;
        ctx.save();
        ctx.translate(edgeX, ty);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (isRight) {
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-4.5, -5.5);
          ctx.lineTo(-4.5, 5.5);
        } else {
          ctx.moveTo(-5.5, 0);
          ctx.lineTo(4.5, -5.5);
          ctx.lineTo(4.5, 5.5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.arc(rawTx, ty, 7.5 + pulse * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(250, 204, 21, ${(0.28 * pulse).toFixed(2)})`;
        ctx.fill();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.translate(rawTx, ty);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
        ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
        ctx.fillStyle = '#FAF6EC';
        ctx.fillRect(-1.4, -1.4, 2.8, 2.8);
        ctx.restore();
      }
    }
  }

  // 14. White Tactical Eye: relays & unbroken barricades (100% preserved)
  if (
    getCharacterExplorationPerk(player.avatarId).showsMinimapTacticalMarkers &&
    area.setPieces &&
    area.setPieces.length > 0
  ) {
    for (let i = 0; i < area.setPieces.length; i += 1) {
      const def = area.setPieces[i];
      if (def.kind === 'reactive_hazard') continue;
      if (def.x < minWorldX - 20 || def.x > maxWorldX + 20) continue;
      const rt =
        state.setPieces[i]?.id === def.id
          ? state.setPieces[i]
          : state.setPieces.find((item) => item.id === def.id);
      if (!rt) continue;
      if (def.kind === 'destructible_prop' && rt.broken) continue;

      const sx = toScreenX(def.x);
      const sy = toScreenY(def.y) - 6;
      ctx.save();
      ctx.translate(sx, sy);
      if (def.kind === 'toggle_relay') {
        ctx.fillStyle = rt.relayStatus === 'active' ? '#10B981' : '#0284C7';
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
        ctx.strokeRect(-3.2, -3.2, 6.4, 6.4);
      } else {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#14151C';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-3, -3, 6, 6);
        ctx.strokeRect(-3, -3, 6, 6);
      }
      ctx.restore();
    }
  }

  // 15. NPCs & other Playable Colourites physically present in this area
  // Distinct non-colour-only silhouettes with anti-stacking stagger & high-contrast cream rims
  const placedNpcPositions: Array<{ x: number; y: number }> = [];
  let closestNpcCallout: {
    name: string;
    sx: number;
    sy: number;
    dist: number;
  } | null = null;

  for (const npc of state.npcs) {
    if (npc.x < minWorldX - 20 || npc.x > maxWorldX + 20) continue;
    const nx = toScreenX(npc.x);
    let ny = toScreenY(npc.y) - 7.5;

    // Gentle vertical anti-stacking when two NPCs stand very close horizontally
    const nearbyOverlapCount = placedNpcPositions.filter(
      (p) => Math.abs(p.x - nx) < 9 && Math.abs(p.y - ny) < 8
    ).length;
    if (nearbyOverlapCount > 0) {
      ny -= nearbyOverlapCount * 4.5;
    }
    placedNpcPositions.push({ x: nx, y: ny });

    const npcDef = getColouriteById(npc.id);
    const isPlayable = Boolean(npcDef.playableFighterId);

    ctx.save();
    ctx.translate(nx, ny);

    if (isPlayable) {
      // Playable Colourite: high-contrast cream outer diamond + ink outline + color fill + center spark
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(-5.2, -5.2, 10.4, 10.4);

      ctx.fillStyle = npcDef.color;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-4.1, -4.1, 8.2, 8.2);
      ctx.strokeRect(-4.1, -4.1, 8.2, 8.2);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    } else {
      // Resident NPC: compact circular pin with cream contrast rim + dark ink stroke
      ctx.beginPath();
      ctx.arc(0, 0, 4.9, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF6EC';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = npcDef.color;
      ctx.fill();
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    // Track single closest nearby NPC for optional clean micro-label
    const dist = Math.hypot(npc.x - player.x, npc.y - player.y);
    if (dist <= 230 && (!closestNpcCallout || dist < closestNpcCallout.dist)) {
      closestNpcCallout = {
        name: npcDef.name,
        sx: nx,
        sy: ny,
        dist,
      };
    }
  }

  // Optional clean micro-callout for the single nearest NPC (only if it won't overlap anything!)
  if (closestNpcCallout) {
    ctx.save();
    ctx.font = '800 7.5px "Bricolage Grotesque", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = Math.ceil(ctx.measureText(closestNpcCallout.name).width);
    const boxW = textW + 7;
    const boxH = 11;
    const cx = Math.max(4 + boxW * 0.5, Math.min(cssWidth - 4 - boxW * 0.5, closestNpcCallout.sx));
    const cy = Math.max(palette.indoors ? 10 : 4, closestNpcCallout.sy - 17);
    const x1 = cx - boxW * 0.5;
    const collides = reservedBoxes.some(
      (b) => x1 < b.x2 + 2 && x1 + boxW > b.x1 - 2 && cy < b.y2 + 2 && cy + boxH > b.y1 - 2
    );
    if (!collides) {
      ctx.fillStyle = 'rgba(250, 246, 236, 0.94)';
      ctx.strokeStyle = 'rgba(20, 21, 28, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(x1, cy, boxW, boxH, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14151C';
      ctx.fillText(closestNpcCallout.name, cx, cy + boxH * 0.5 + 0.4);
    }
    ctx.restore();
  }

  // 16. Active Player Marker — unmistakable COLOURS directional hero badge
  const activeDef = getColouriteById(player.avatarId);
  const dir = player.facing >= 0 ? 1 : -1;
  const playerPulse = 0.5 + 0.5 * Math.sin(state.frameCount * 0.09);

  ctx.save();
  ctx.translate(px, py);

  // Subtle grounded shadow directly beneath badge
  ctx.beginPath();
  ctx.ellipse(0, 8.5, 6.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 21, 28, 0.25)';
  ctx.fill();

  // Gentle breathing visibility ring
  ctx.beginPath();
  ctx.arc(0, 0, 9.8 + playerPulse * 1.6, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(250, 246, 236, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // High-contrast cream plate + crisp ink ring (readable against EVERY biome)
  ctx.beginPath();
  ctx.arc(0, 0, 8.4, 0, Math.PI * 2);
  ctx.fillStyle = '#FAF6EC';
  ctx.fill();
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Active Colourite directional chevron
  ctx.beginPath();
  ctx.moveTo(dir * 6.4, 0);
  ctx.lineTo(-dir * 4.4, -4.9);
  ctx.lineTo(-dir * 2.1, 0);
  ctx.lineTo(-dir * 4.4, 4.9);
  ctx.closePath();
  ctx.fillStyle = activeDef.color;
  ctx.fill();
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();

  // 17. Wide-area overview span rail along bottom edge (with player position pip)
  if (area.worldWidth > windowWidth + 40) {
    const barW = cssWidth - 18;
    const barX = 9;
    const barY = cssHeight - 5.5;
    const viewStartRatio = minWorldX / area.worldWidth;
    const viewWidthRatio = windowWidth / area.worldWidth;
    const playerRatio = Math.max(0, Math.min(1, player.x / area.worldWidth));

    ctx.save();
    ctx.fillStyle = 'rgba(20, 21, 28, 0.24)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 3.2, 1.6);
    ctx.fill();

    ctx.fillStyle = 'rgba(250, 246, 236, 0.88)';
    ctx.beginPath();
    ctx.roundRect(
      barX + barW * viewStartRatio,
      barY + 0.3,
      Math.max(14, barW * viewWidthRatio),
      2.6,
      1.3
    );
    ctx.fill();

    // Player tick inside full-area rail
    ctx.fillStyle = activeDef.color;
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(barX + barW * playerRatio, barY + 1.6, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
