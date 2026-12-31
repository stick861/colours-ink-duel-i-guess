import { getSetPieceDefinition, getSetPieceRuntime } from './engine';
import {
  getCharacterExplorationPerk,
  isSetPieceResonatingForPlayer,
} from './perks';
import {
  ExplorationState,
  SolidCollider,
  WorldSetPieceDefinition,
  WorldSetPieceRuntime,
} from './types';

const UI_DARK = '#14151C';

const MULTI_ROUTE_PLATFORM_IDS = new Set<string>([
  // greens_living_room (bridge-connected dining -> kitchen upper link)
  'dining_upper_shelf',
  'kitchen_upper_rack',
  // neighbourhood_street (open gap overpass between parked car roof & bus stop roof)
  'school_approach_gantry',
  // town_centre (bollard bypass canopy + Rainbow Mart -> Arcade rooftop link)
  'plaza_canopy_link_west',
  'precinct_sky_banner',
  // town_hall (symmetrical courtroom press balconies carrying archive stack & beam)
  'hall_mezzanine_west',
  'hall_mezzanine_east',
  // sandy_desert (mesa step-ups flanking Turquoise's Lab roof)
  'desert_mesa_west',
  'desert_mesa_east',
]);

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

/**
 * Strictly lineless renderer for multi-route chase-lane platform links.
 * Uses only filled flat-color shapes and tonal shading (zero stroke/setLineDash calls).
 */
export function renderMultiRoutePlatforms(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const { area } = state;
  for (const solid of area.solids) {
    if (!MULTI_ROUTE_PLATFORM_IDS.has(solid.id)) continue;
    if (solid.x + solid.width < viewLeft - 40 || solid.x > viewRight + 40) continue;

    ctx.save();
    if (area.theme === 'greens_living_room') {
      drawHouseShelfPlatform(ctx, solid);
    } else if (area.theme === 'neighbourhood_street') {
      drawStreetScaffoldPlatform(ctx, solid);
    } else if (area.theme === 'town_centre') {
      drawTownCanopyPlatform(ctx, solid);
    } else if (area.theme === 'town_hall') {
      drawHallMezzaninePlatform(ctx, solid);
    } else if (area.theme === 'sandy_desert') {
      drawDesertMesaPlatform(ctx, solid);
    }
    ctx.restore();
  }
}

function drawHouseShelfPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const isPotRack = solid.id === 'kitchen_upper_rack';
  const { x, y, width, height } = solid;

  // Soft cast shadow on wall beneath shelf
  ctx.fillStyle = 'rgba(59, 32, 14, 0.14)';
  drawRoundedRect(ctx, x + 4, y + height, width - 8, 6, 3);
  ctx.fill();

  if (isPotRack) {
    // Clean slender ceiling suspension rods (zero cluttered dangling pots)
    ctx.fillStyle = '#64748B';
    ctx.fillRect(x + 26, y - 140, 4, 140);
    ctx.fillRect(x + width - 30, y - 140, 4, 140);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x + 26, y - 140, 1.5, 140);
    ctx.fillRect(x + width - 30, y - 140, 1.5, 140);
  } else {
    // Minimal walnut corbel brackets
    for (const bx of [x + 20, x + width - 34]) {
      ctx.fillStyle = '#6B3410';
      ctx.beginPath();
      ctx.moveTo(bx, y + height);
      ctx.lineTo(bx + 12, y + height);
      ctx.lineTo(bx + 12, y + height + 18);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Main plank body (shaded underside + clean top surface + light bevel)
  ctx.fillStyle = isPotRack ? '#334155' : '#8A4315';
  drawRoundedRect(ctx, x, y, width, height, 4);
  ctx.fill();

  ctx.fillStyle = isPotRack ? '#475569' : '#B45309';
  drawRoundedRect(ctx, x, y, width, height - 4, 4);
  ctx.fill();

  ctx.fillStyle = isPotRack ? '#CBD5E1' : '#FDE68A';
  drawRoundedRect(ctx, x + 3, y + 1.5, width - 6, 3.5, 2);
  ctx.fill();
}

function drawStreetScaffoldPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const { x, y, width, height } = solid;

  // Slender lineless steel vertical supports with sunlit edge
  for (const px of [x + 18, x + width - 24]) {
    ctx.fillStyle = '#64748B';
    ctx.fillRect(px, y + height, 6, -y - height);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(px, y + height, 2, -y - height);
  }

  // Clean horizontal support rail beneath deck (no bulky sawtooth truss teeth)
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, x + 16, y + height, width - 32, 5, 2);
  ctx.fill();

  // Overpass deck with flat-shaded bottom lip and yellow walkable top strip
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, x, y, width, height, 4);
  ctx.fill();
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, x, y, width, height - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  drawRoundedRect(ctx, x + 4, y + 1.5, width - 8, 4, 2);
  ctx.fill();
}

function drawTownCanopyPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const { x, y, width, height } = solid;
  const isBanner = solid.id === 'precinct_sky_banner';

  // Soft underside shadow + flat-shaded architectural canopy beam + crisp cream top bevel
  const shadowColor = isBanner ? '#0369A1' : '#9F1239';
  const mainColor = isBanner ? '#0EA5E9' : '#E11D48';

  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  drawRoundedRect(ctx, x + 6, y + height, width - 12, 5, 2.5);
  ctx.fill();

  ctx.fillStyle = shadowColor;
  drawRoundedRect(ctx, x, y, width, height, 5);
  ctx.fill();

  ctx.fillStyle = mainColor;
  drawRoundedRect(ctx, x, y, width, height - 4, 5);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, x + 5, y + 2, width - 10, 3.5, 2);
  ctx.fill();
}

function drawHallMezzaninePlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const { x, y, width, height } = solid;

  // Refined lineless brass handrail & slim balusters behind balcony
  ctx.fillStyle = '#B45309';
  ctx.fillRect(x + 8, y - 20, width - 16, 3.5);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(x + 8, y - 20, width - 16, 1.5);
  for (let px = x + 18; px < x + width - 14; px += 34) {
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(px - 1.25, y - 17, 2.5, 17);
  }

  // Soft shadow below walnut beam
  ctx.fillStyle = 'rgba(20, 12, 6, 0.2)';
  drawRoundedRect(ctx, x + 4, y + height + 2, width - 8, 6, 3);
  ctx.fill();

  // Carved walnut balcony fascia (two-tone flat shading)
  ctx.fillStyle = '#5B290B';
  drawRoundedRect(ctx, x, y, width, height + 3, 4);
  ctx.fill();

  ctx.fillStyle = '#7C3A12';
  drawRoundedRect(ctx, x, y, width, height - 1, 4);
  ctx.fill();

  // Brass top trim highlight
  ctx.fillStyle = '#FDE047';
  drawRoundedRect(ctx, x + 5, y + 2, width - 10, 3, 1.5);
  ctx.fill();
}

function drawDesertMesaPlatform(
  ctx: CanvasRenderingContext2D,
  solid: SolidCollider
): void {
  const { x, y, width, height } = solid;

  // Ground contact shadow ellipse in the sand
  ctx.fillStyle = 'rgba(146, 64, 14, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x + width * 0.5, 2, width * 0.52, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lineless tapered sandstone spire with sunlit left face and warm shaded right plane
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + height - 2);
  ctx.lineTo(x + width - 12, y + height - 2);
  ctx.lineTo(x + width - 4, 0);
  ctx.lineTo(x + 4, 0);
  ctx.closePath();
  ctx.fill();

  // Shaded right rock facet for crisp depth without any outline
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(x + width * 0.72, y + height - 2);
  ctx.lineTo(x + width - 12, y + height - 2);
  ctx.lineTo(x + width - 4, 0);
  ctx.lineTo(x + width * 0.76, 0);
  ctx.closePath();
  ctx.fill();

  // Horizontal sedimentary strata stripes
  ctx.fillStyle = '#C2630A';
  ctx.fillRect(x + 16, y + height + 18, width - 32, 10);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(x + 18, y + height + 42, width - 36, 8);

  // Sun-bleached cap rock matching exact walkable surface
  ctx.fillStyle = '#D97706';
  drawRoundedRect(ctx, x, y + 4, width, height - 2, 6);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  drawRoundedRect(ctx, x, y, width, height - 3, 6);
  ctx.fill();

  ctx.fillStyle = '#FEF3C7';
  drawRoundedRect(ctx, x + 8, y + 2, width - 16, 4, 2);
  ctx.fill();
}

/**
 * Strictly lineless renderer for all interactive world set pieces (relays, linked
 * bridges/barriers, breakable props, reactive hazards, and shatter particles).
 * Mutes non-essential visual noise (stowed guides, conduit dots, mini badges, SAFE pills)
 * while `state.story.activeChase` is running so chase lanes stay uncluttered.
 */
export function renderAreaSetPieces(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const isChaseActive = Boolean(state.story.activeChase);
  const defs = state.area.setPieces;
  if (defs && defs.length > 0 && state.setPieces.length > 0) {
    // Pass 1: Linked dynamic bridges / retractable barriers & subtle lineless conduit dots
    for (let i = 0; i < defs.length; i += 1) {
      const def = defs[i];
      if (def.kind !== 'toggle_relay') continue;
      const rt = state.setPieces[i]?.id === def.id
        ? state.setPieces[i]
        : getSetPieceRuntime(state, def.id);
      if (!rt) continue;
      drawRelayLinkVisuals(ctx, state, def, rt, viewLeft, viewRight, isChaseActive);
    }

    // Pass 2: Set-piece props themselves (relays, destructibles, hazards)
    for (let i = 0; i < defs.length; i += 1) {
      const def = defs[i];
      const rt = state.setPieces[i]?.id === def.id
        ? state.setPieces[i]
        : getSetPieceRuntime(state, def.id);
      if (!rt) continue;
      if (def.x + def.width < viewLeft - 90 || def.x - def.width > viewRight + 90) {
        continue;
      }

      if (def.kind === 'toggle_relay') {
        drawToggleRelay(ctx, def, rt, state.frameCount, isChaseActive);
      } else if (def.kind === 'destructible_prop') {
        drawDestructibleProp(ctx, def, rt, state.frameCount);
      } else if (def.kind === 'reactive_hazard') {
        drawReactiveHazard(ctx, def, rt, state.frameCount, isChaseActive);
        if (getCharacterExplorationPerk(state.player.avatarId).showsHazardTimingOverlay) {
          drawWhiteTacticalHazardGauge(ctx, def, rt, state.frameCount);
        }
      }

      // Black Jail-Orb Resonance: subtle strictly-lineless violet halo & glint on nearby relays/barricades
      if (
        !isChaseActive &&
        isSetPieceResonatingForPlayer(
          state.player.avatarId,
          state.player.x,
          state.player.y,
          def,
          rt
        )
      ) {
        drawBlackResonanceGlint(ctx, def, state.frameCount);
      }
    }

    // Blue Telekinetic Reach: lineless cobalt energy beads linking Blue to a focused relay
    if (
      !isChaseActive &&
      state.nearbySetPieceId &&
      getCharacterExplorationPerk(state.player.avatarId).relayInteractRangeBonusPx > 0
    ) {
      const focusedDef = getSetPieceDefinition(state.area, state.nearbySetPieceId);
      if (focusedDef && focusedDef.kind === 'toggle_relay') {
        drawBlueTelekineticArc(
          ctx,
          state.player.x,
          state.player.y - state.player.height * 0.56,
          focusedDef.x,
          focusedDef.y - focusedDef.height * 0.55,
          state.frameCount
        );
      }
    }
  }

  // Pass 3: Strictly lineless debris chips, sparks & puffs
  if (state.setPieceParticles.length > 0) {
    ctx.save();
    for (const p of state.setPieceParticles) {
      if (p.x < viewLeft - 60 || p.x > viewRight + 60) continue;
      const alpha = Math.max(0, 1 - p.life / Math.max(1, p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.shape === 'puff') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (0.65 + (1 - alpha) * 0.55), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.55, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        drawRoundedRect(
          ctx,
          -p.size * 0.6,
          -p.size * 0.45,
          p.size * 1.2,
          p.size * 0.9,
          2
        );
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawRelayLinkVisuals(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  viewLeft: number,
  viewRight: number,
  isChaseActive: boolean
): void {
  const isActive = rt.relayStatus === 'active';
  const pulse = 0.5 + 0.5 * Math.sin(state.frameCount * 0.14);

  if (def.linkedCollider) {
    const col = def.linkedCollider;
    if (col.x + col.width >= viewLeft - 80 && col.x <= viewRight + 80) {
      const colliderPresent =
        (col.activeWhen === 'when_active' && isActive) ||
        (col.activeWhen === 'when_idle' && !isActive);

      ctx.save();
      if (col.type === 'platform') {
        if (def.visual === 'timber_winch') {
          if (colliderPresent) {
            // Lowered counterweighted wooden timber plank bridging the creek gap
            ctx.fillStyle = 'rgba(20, 45, 30, 0.22)';
            drawRoundedRect(ctx, col.x + 6, col.y + col.height, col.width - 12, 6, 3);
            ctx.fill();

            ctx.fillStyle = '#5C3418';
            drawRoundedRect(ctx, col.x, col.y + 5, col.width, col.height - 3, 5);
            ctx.fill();

            ctx.fillStyle = '#B45309';
            drawRoundedRect(ctx, col.x, col.y, col.width, col.height - 4, 5);
            ctx.fill();

            ctx.fillStyle = '#D97706';
            drawRoundedRect(ctx, col.x + 3, col.y, col.width - 6, 7, 3.5);
            ctx.fill();

            // Timber plank cross-cleats & rope lashings
            ctx.fillStyle = '#78350F';
            for (let sx = col.x + 22; sx < col.x + col.width - 18; sx += 28) {
              ctx.fillRect(sx, col.y + 1, 3.5, col.height - 5);
            }
            ctx.fillStyle = '#FDE68A';
            drawRoundedRect(ctx, col.x + 6, col.y + 2, 10, col.height - 6, 2);
            ctx.fill();
            drawRoundedRect(ctx, col.x + col.width - 16, col.y + 2, 10, col.height - 6, 2);
            ctx.fill();
          } else {
            // Raised timber plank held upright at the left bridge lip until winch is cranked
            ctx.save();
            ctx.translate(col.x + 8, col.y + 6);
            ctx.rotate(-1.28);
            ctx.fillStyle = '#5C3418';
            drawRoundedRect(ctx, 0, -8, Math.min(118, col.width * 0.72), 16, 4);
            ctx.fill();
            ctx.fillStyle = '#B45309';
            drawRoundedRect(ctx, 2, -7, Math.min(114, col.width * 0.72 - 4), 10, 3);
            ctx.fill();
            ctx.fillStyle = '#FDE68A';
            ctx.fillRect(10, -7, 6, 14);
            ctx.fillRect(Math.min(92, col.width * 0.56), -7, 6, 14);
            ctx.restore();

            // Subtle warm wooden guide dots across the open gap
            if (!isChaseActive || state.nearbySetPieceId === def.id) {
              ctx.fillStyle = '#D97706';
              ctx.globalAlpha = 0.22 + pulse * 0.14;
              for (let sx = col.x + 26; sx < col.x + col.width - 16; sx += 24) {
                drawRoundedRect(ctx, sx, col.y + col.height * 0.5 - 2, 12, 4, 2);
                ctx.fill();
              }
            }
          }
        } else if (colliderPresent) {
          // Soft drop shadow beneath deployed bridge
          ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
          drawRoundedRect(ctx, col.x + 4, col.y + col.height, col.width - 8, 6, 3);
          ctx.fill();

          // Lineless deployed bridge deck (darker underside + bright accent deck)
          ctx.fillStyle = '#0F172A';
          drawRoundedRect(ctx, col.x, col.y + 3, col.width, col.height - 2, 5);
          ctx.fill();

          ctx.fillStyle = def.accentColor;
          drawRoundedRect(ctx, col.x, col.y, col.width, col.height - 3, 5);
          ctx.fill();

          // Crisp flat highlight dashes along walkable surface
          ctx.fillStyle = 'rgba(255,255,255,0.58)';
          for (let sx = col.x + 12; sx < col.x + col.width - 18; sx += 26) {
            drawRoundedRect(ctx, sx, col.y + 2.5, 13, 3.5, 1.5);
            ctx.fill();
          }

          // Clean hinge mounts at ends
          ctx.fillStyle = '#334155';
          drawRoundedRect(ctx, col.x + 2, col.y + col.height - 3, 12, 8, 2);
          ctx.fill();
          drawRoundedRect(ctx, col.x + col.width - 14, col.y + col.height - 3, 12, 8, 2);
          ctx.fill();
        } else if (!isChaseActive || state.nearbySetPieceId === def.id) {
          // Strictly lineless stowed blueprint guide (muted during chases unless right at the relay)
          ctx.fillStyle = def.accentColor;
          ctx.globalAlpha = 0.12 + pulse * 0.06;
          drawRoundedRect(ctx, col.x, col.y, col.width, col.height, 4);
          ctx.fill();

          ctx.globalAlpha = 0.34 + pulse * 0.14;
          for (let sx = col.x + 10; sx < col.x + col.width - 14; sx += 24) {
            drawRoundedRect(ctx, sx, col.y + col.height * 0.5 - 2, 12, 4, 2);
            ctx.fill();
          }
        }
      } else {
        // Lineless retractable bollard / barrier
        if (colliderPresent) {
          // Subtle base shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
          ctx.beginPath();
          ctx.ellipse(
            col.x + col.width * 0.5,
            col.y + col.height + 1,
            col.width * 0.65,
            5,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          // Shaded cylindrical bollard body + lighter front face
          ctx.fillStyle = '#B91C1C';
          drawRoundedRect(ctx, col.x, col.y, col.width, col.height, 8);
          ctx.fill();

          ctx.fillStyle = '#EF4444';
          drawRoundedRect(ctx, col.x, col.y, col.width * 0.72, col.height, 7);
          ctx.fill();

          // High-contrast flat yellow warning bands
          ctx.fillStyle = '#FEF08A';
          for (let by = col.y + 18; by < col.y + col.height - 16; by += 26) {
            ctx.fillRect(col.x + 2, by, col.width - 4, 10);
          }

          // Top warning beacon dome (flat fill only)
          ctx.fillStyle = pulse > 0.5 ? '#FECACA' : '#DC2626';
          ctx.beginPath();
          ctx.arc(col.x + col.width * 0.5, col.y + 9, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Retracted floor plate with emerald clearance strip
          ctx.fillStyle = '#475569';
          drawRoundedRect(ctx, col.x - 4, col.y + col.height - 8, col.width + 8, 8, 3);
          ctx.fill();

          ctx.fillStyle = '#22C55E';
          drawRoundedRect(ctx, col.x + 3, col.y + col.height - 6, col.width - 6, 4, 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Strictly lineless floating conduit dots (only while active in free roam; muted during chases)
  if (!isChaseActive && def.linkedCollider && isActive) {
    const col = def.linkedCollider;
    const x0 = def.x;
    const y0 = def.y - def.height * 0.5;
    const x1 = col.x + col.width * 0.5;
    const y1 = col.y + col.height * 0.5;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(4, Math.min(18, Math.floor(dist / 28)));
    const phase = (state.frameCount * 0.04) % 1;

    ctx.save();
    ctx.fillStyle = isActive ? def.accentColor : '#FACC15';
    ctx.globalAlpha = isActive ? 0.55 : 0.45;
    for (let i = 0; i < steps; i += 1) {
      const t = (i + phase) / steps;
      if (t <= 0.04 || t >= 0.96) continue;
      ctx.beginPath();
      ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawToggleRelay(
  ctx: CanvasRenderingContext2D,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  frameCount: number,
  isChaseActive: boolean
): void {
  const isActive = rt.relayStatus === 'active';
  const left = def.x - def.width * 0.5;
  const top = def.y - def.height;
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.14);

  ctx.save();

  // Dedicated strictly lineless rustic Timber Winch mechanism for Forest District
  if (def.visual === 'timber_winch') {
    // Ground shadow
    ctx.fillStyle = 'rgba(20, 45, 30, 0.22)';
    ctx.beginPath();
    ctx.ellipse(def.x, def.y + 1, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cedar A-frame winch stand
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#5C3418';
    drawRoundedRect(ctx, def.x - 22, def.y - 8, 44, 8, 3);
    ctx.fill();
    drawRoundedRect(ctx, def.x - 16, top + 12, 10, def.height - 16, 4);
    ctx.fill();
    drawRoundedRect(ctx, def.x + 6, top + 12, 10, def.height - 16, 4);
    ctx.fill();
    ctx.fillStyle = '#8C5328';
    drawRoundedRect(ctx, def.x - 16, top + 12, 4, def.height - 16, 2);
    ctx.fill();
    drawRoundedRect(ctx, def.x + 6, top + 12, 4, def.height - 16, 2);
    ctx.fill();

    // Horizontal rope drum spool
    const spoolY = top + 28;
    ctx.fillStyle = '#D97706';
    drawRoundedRect(ctx, def.x - 12, spoolY - 9, 24, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    for (let rx = def.x - 8; rx <= def.x + 6; rx += 5) {
      ctx.fillRect(rx, spoolY - 8, 3, 16);
    }

    // Iron crank wheel & wooden handle (flips angle cleanly when lowered vs raised)
    const crankAngle = isActive ? -0.95 : 0.72;
    ctx.save();
    ctx.translate(def.x + 17, spoolY);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(crankAngle);
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, -2, -3, 18, 6, 3);
    ctx.fill();
    ctx.fillStyle = isActive ? '#22C55E' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(16, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Small lantern / flag status badge at top of winch post
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, def.x - 15, top + 2, 30, 14, 4);
    ctx.fill();
    ctx.fillStyle = isActive ? '#22C55E' : '#F59E0B';
    ctx.beginPath();
    ctx.arc(def.x - 7, top + 9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEFCE8';
    ctx.font = '900 8.5px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isActive ? 'DOWN' : 'UP', def.x + 5, top + 9.5);

    ctx.restore();
    return;
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(def.x, def.y + 1, def.width * 0.52, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lineless pedestal post + base foot
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, def.x - 12, def.y - 6, 24, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(def.x - 6, def.y - 26, 12, 22);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(def.x - 6, def.y - 26, 4, 22);

  // Lever arm behind right side of housing (flips cleanly up/down)
  const leverAngle = isActive ? -0.68 : 0.68;
  ctx.save();
  ctx.translate(def.x + def.width * 0.36, top + def.height * 0.42);
  ctx.rotate(leverAngle);
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -2, -2.5, 17, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = isActive ? '#22C55E' : '#EF4444';
  ctx.beginPath();
  ctx.arc(16, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(14.5, -1.8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Two-tone flat-shaded housing box by area theme
  const [bodyShade, bodyMain, bodyBevel] =
    def.visual === 'breaker_box'
      ? ['#475569', '#64748B', '#94A3B8']
      : def.visual === 'court_lever'
        ? ['#5B290B', '#7C3A12', '#B45309']
        : def.visual === 'desert_pylon'
          ? ['#0E7490', '#0891B2', '#22D3EE']
          : ['#1E293B', '#334155', '#64748B'];

  ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : bodyShade;
  drawRoundedRect(ctx, left, top + 6, def.width, def.height - 24, 7);
  ctx.fill();

  ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : bodyMain;
  drawRoundedRect(ctx, left, top + 6, def.width - 5, def.height - 26, 6);
  ctx.fill();

  // Top bevel strip
  ctx.fillStyle = bodyBevel;
  drawRoundedRect(ctx, left + 4, top + 8, def.width - 10, 4, 2);
  ctx.fill();

  // Recessed dark display plate on front
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  drawRoundedRect(ctx, left + 6, top + 14, def.width - 12, def.height - 40, 4);
  ctx.fill();

  // Status lamp on front face
  const lampY = top + 23;
  if (isActive) {
    ctx.fillStyle = def.accentColor;
    ctx.globalAlpha = 0.25 + pulse * 0.22;
    ctx.beginPath();
    ctx.arc(def.x, lampY, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = isActive ? def.accentColor : '#EF4444';
  ctx.beginPath();
  ctx.arc(def.x, lampY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(def.x - 1.8, lampY - 1.8, 2, 0, Math.PI * 2);
  ctx.fill();

  // Strictly lineless flat countdown bar above housing when active (muted during chases)
  if (
    !isChaseActive &&
    isActive &&
    def.cooldownFrames &&
    def.cooldownFrames > 0 &&
    rt.relayRemainingFrames > 0
  ) {
    const frac = Math.max(0, Math.min(1, rt.relayRemainingFrames / def.cooldownFrames));
    const barW = def.width - 4;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    drawRoundedRect(ctx, def.x - barW * 0.5, top - 6, barW, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    drawRoundedRect(ctx, def.x - barW * 0.5, top - 6, Math.max(4, barW * frac), 5, 2.5);
    ctx.fill();
  }

  // Crisp ON/OFF readout
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 10.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isActive ? 'ON' : 'OFF', def.x, top + 40);

  ctx.restore();
}

function drawDestructibleProp(
  ctx: CanvasRenderingContext2D,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  frameCount: number
): void {
  const left = def.x - def.width * 0.5;
  const top = def.y - def.height;

  ctx.save();
  if (rt.broken) {
    if (def.visual === 'dry_root_barricade') {
      // Splintered dry roots pushed cleanly to both sides of the opened hollow arch
      const sidePieces = [
        { ox: -44, oy: -6, w: 22, h: 9, rot: -0.32, tone: '#6B3E1D' },
        { ox: -34, oy: -14, w: 18, h: 7, rot: 0.24, tone: '#92400E' },
        { ox: 36, oy: -12, w: 20, h: 8, rot: -0.22, tone: '#78350F' },
        { ox: 46, oy: -5, w: 22, h: 8, rot: 0.28, tone: '#B45309' },
        { ox: -18, oy: -3, w: 14, h: 5, rot: -0.1, tone: '#A16207' },
        { ox: 18, oy: -3, w: 15, h: 5, rot: 0.12, tone: '#854D0E' },
      ];
      for (const pc of sidePieces) {
        ctx.save();
        ctx.translate(def.x + pc.ox, def.y + pc.oy);
        ctx.rotate(pc.rot);
        ctx.fillStyle = pc.tone;
        drawRoundedRect(ctx, -pc.w * 0.5, -pc.h * 0.5, pc.w, pc.h, 3);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // Low flat lineless rubble pieces along base so clearance is unmistakable
    const pieces = [
      { ox: -22, w: 18, h: 7, rot: -0.18, tone: '#92400E' },
      { ox: -3, w: 21, h: 8, rot: 0.14, tone: def.accentColor },
      { ox: 18, w: 16, h: 6, rot: -0.1, tone: '#B45309' },
    ];
    for (const pc of pieces) {
      ctx.save();
      ctx.translate(def.x + pc.ox, def.y - pc.h * 0.5);
      ctx.rotate(pc.rot);
      ctx.fillStyle = pc.tone;
      drawRoundedRect(ctx, -pc.w * 0.5, -pc.h * 0.5, pc.w, pc.h, 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  const isCracked = rt.hp < rt.maxHp;
  const jiggleX =
    rt.hitFlashFrames > 0 ? Math.sin(frameCount * 1.9) * 3.5 : 0;
  ctx.translate(jiggleX, 0);

  // Soft contact drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(def.x, def.y + 1, def.width * 0.52, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (def.visual === 'cardboard_stack') {
    const lowerH = def.height * 0.54;
    const upperH = def.height - lowerH;

    // Lower box (shaded right plane + warm ochre front)
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#B45309';
    drawRoundedRect(ctx, left, def.y - lowerH, def.width, lowerH, 4);
    ctx.fill();
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : '#D97706';
    drawRoundedRect(ctx, left, def.y - lowerH, def.width - 10, lowerH, 4);
    ctx.fill();

    // Subtle cast shadow under upper box
    ctx.fillStyle = 'rgba(120, 53, 15, 0.28)';
    ctx.fillRect(left + 6, def.y - lowerH, def.width - 12, 4);

    // Upper box
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#D97706';
    drawRoundedRect(ctx, left + 6, top, def.width - 12, upperH + 1, 4);
    ctx.fill();
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : '#F59E0B';
    drawRoundedRect(ctx, left + 6, top, def.width - 20, upperH + 1, 4);
    ctx.fill();

    // Cream packing tape strips
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(def.x - 6, def.y - lowerH + 2, 11, lowerH - 4);
    ctx.fillRect(def.x - 5, top + 2, 9, upperH - 2);
  } else if (def.visual === 'wooden_barricade') {
    // Timber legs
    ctx.fillStyle = '#78350F';
    drawRoundedRect(ctx, left + 6, top + 12, 10, def.height - 12, 2);
    ctx.fill();
    drawRoundedRect(ctx, left + def.width - 16, top + 12, 10, def.height - 12, 2);
    ctx.fill();

    // Two flat-shaded hazard boards (amber + charcoal stripes, no outer border)
    for (const boardY of [top + 8, top + 40]) {
      ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : '#F59E0B';
      drawRoundedRect(ctx, left, boardY + 2, def.width, 20, 4);
      ctx.fill();

      ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : '#FACC15';
      drawRoundedRect(ctx, left, boardY, def.width, 18, 4);
      ctx.fill();

      ctx.fillStyle = '#334155';
      for (let sx = left + 8; sx < left + def.width - 14; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(sx, boardY + 1);
        ctx.lineTo(sx + 8, boardY + 1);
        ctx.lineTo(sx + 2, boardY + 19);
        ctx.lineTo(sx - 4, boardY + 19);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (def.visual === 'sandstone_cairn') {
    // Stacked desert boulders with warm tonal facets
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#B45309';
    drawRoundedRect(ctx, left + 2, def.y - 44, def.width - 4, 44, 15);
    ctx.fill();
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF3C7' : '#D97706';
    drawRoundedRect(ctx, left + 2, def.y - 44, def.width - 14, 41, 14);
    ctx.fill();

    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#D97706';
    drawRoundedRect(ctx, left + 10, top + 4, def.width - 20, 40, 13);
    ctx.fill();
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF3C7' : '#F59E0B';
    drawRoundedRect(ctx, left + 10, top + 4, def.width - 28, 36, 12);
    ctx.fill();

    // Sunlit ridge highlight
    ctx.fillStyle = '#FDE68A';
    drawRoundedRect(ctx, left + 16, top + 8, def.width - 38, 6, 3);
    ctx.fill();
  } else if (def.visual === 'dry_root_barricade') {
    // Strictly lineless tangled dry woodland roots sealing the recessed Mossy Root Hollow mouth
    const flash = rt.hitFlashFrames > 0;
    const baseDark = flash ? '#FDE68A' : '#5C3418';
    const baseMid = flash ? '#FEF08A' : '#854D0E';
    const baseLight = flash ? '#FEF9C3' : '#B45309';
    const dryTwig = flash ? '#FEF9C3' : '#D97706';

    // Dark recessed shadow mesh behind roots so the hidden cavern gap peeks subtly through
    ctx.fillStyle = '#13201B';
    ctx.beginPath();
    ctx.moveTo(left + 10, def.y);
    ctx.lineTo(left + 12, top + 40);
    ctx.quadraticCurveTo(def.x, top + 2, left + def.width - 12, top + 40);
    ctx.lineTo(left + def.width - 10, def.y);
    ctx.closePath();
    ctx.fill();

    // Back crisscrossing dry root beams (filled polygons, zero strokes)
    const rootBars = [
      { ox: -22, oy: -62, w: 16, h: 118, rot: 0.24, col: baseDark },
      { ox: 20, oy: -60, w: 15, h: 116, rot: -0.26, col: baseDark },
      { ox: 0, oy: -58, w: 14, h: 112, rot: 0.08, col: baseMid },
      { ox: -4, oy: -72, w: 82, h: 14, rot: -0.18, col: baseMid },
      { ox: 4, oy: -38, w: 86, h: 15, rot: 0.16, col: baseLight },
      { ox: -10, oy: -94, w: 66, h: 12, rot: 0.14, col: baseLight },
    ];
    for (const bar of rootBars) {
      ctx.save();
      ctx.translate(def.x + bar.ox, def.y + bar.oy);
      ctx.rotate(bar.rot);
      ctx.fillStyle = bar.col;
      drawRoundedRect(ctx, -bar.w * 0.5, -bar.h * 0.5, bar.w, bar.h, 5);
      ctx.fill();
      // Subtle sun-bleached highlight strip on dry root bark
      ctx.fillStyle = dryTwig;
      drawRoundedRect(ctx, -bar.w * 0.44, -bar.h * 0.42, bar.w * 0.88, Math.min(4, bar.h * 0.28), 2);
      ctx.fill();
      ctx.restore();
    }

    // Dry amber leaf & lichen tufts signaling breakable dried roots
    ctx.fillStyle = flash ? '#FFFFFF' : '#CA8A04';
    ctx.beginPath();
    ctx.ellipse(def.x - 24, def.y - 82, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(def.x + 22, def.y - 54, 11, 5.5, 0.35, 0, Math.PI * 2);
    ctx.ellipse(def.x - 6, def.y - 24, 9, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Market wooden crate stack (recessed panel + slats, strictly lineless)
    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF08A' : '#C2410C';
    drawRoundedRect(ctx, left, top, def.width, def.height, 5);
    ctx.fill();

    ctx.fillStyle = rt.hitFlashFrames > 0 ? '#FEF9C3' : '#EA580C';
    drawRoundedRect(ctx, left, top, def.width - 7, def.height - 3, 5);
    ctx.fill();

    // Recessed inner crate cavity
    ctx.fillStyle = '#9A3412';
    drawRoundedRect(ctx, left + 8, top + 8, def.width - 16, def.height - 16, 3);
    ctx.fill();

    // Diagonal wooden cross planks (filled polygons, zero strokes)
    ctx.fillStyle = '#F97316';
    ctx.save();
    ctx.translate(def.x, top + def.height * 0.5);
    ctx.rotate(0.74);
    drawRoundedRect(ctx, -32, -4.5, 64, 9, 2);
    ctx.fill();
    ctx.rotate(-1.48);
    drawRoundedRect(ctx, -32, -4.5, 64, 9, 2);
    ctx.fill();
    ctx.restore();

    // Top rim highlight
    ctx.fillStyle = '#FDBA74';
    drawRoundedRect(ctx, left + 4, top + 2, def.width - 12, 3.5, 2);
    ctx.fill();
  }

  // Strictly lineless filled fracture wedges when cracked (hp < maxHp)
  if (isCracked) {
    ctx.fillStyle = 'rgba(67, 20, 7, 0.72)';
    ctx.beginPath();
    ctx.moveTo(def.x - 16, top + 14);
    ctx.lineTo(def.x - 2, top + 31);
    ctx.lineTo(def.x + 17, top + 26);
    ctx.lineTo(def.x + 1, top + 36);
    ctx.lineTo(def.x - 8, top + 52);
    ctx.lineTo(def.x + 8, def.y - 12);
    ctx.lineTo(def.x + 3, def.y - 11);
    ctx.lineTo(def.x - 13, top + 53);
    ctx.lineTo(def.x - 5, top + 35);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawReactiveHazard(
  ctx: CanvasRenderingContext2D,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  frameCount: number,
  isChaseActive: boolean
): void {
  const hb = def.hazardBounds ?? {
    x: def.x - def.width * 0.5,
    y: def.y - def.height,
    width: def.width,
    height: def.height,
  };
  const cx = hb.x + hb.width * 0.5;
  const baseY = hb.y + hb.height;

  ctx.save();

  // 1. Base surface: organic woodland mud puddle for leech_mud, or metal grate for industrial hazards
  if (def.visual === 'leech_mud') {
    const mudPulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12 + def.x * 0.02);
    // Outer mossy mud bank rim
    ctx.fillStyle = '#4D5B2B';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, hb.width * 0.54, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dark bubbling woodland mud pool
    ctx.fillStyle = '#3F3A26';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 3, hb.width * 0.48, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Olive sheen highlight
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(cx - 12, baseY - 5, hb.width * 0.22, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gentle mud bubbles on surface
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.arc(cx - 22, baseY - 6 - mudPulse * 2, 3.5 + mudPulse * 1.5, 0, Math.PI * 2);
    ctx.arc(cx + 18, baseY - 5 - (1 - mudPulse) * 2, 3 + (1 - mudPulse) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Lineless emitter grate / nozzle sitting flush on surface
    ctx.fillStyle = rt.hazardPhase === 'suppressed' ? '#475569' : '#334155';
    drawRoundedRect(ctx, hb.x + 4, baseY - 12, hb.width - 8, 12, 4);
    ctx.fill();

    ctx.fillStyle = rt.hazardPhase === 'suppressed' ? '#64748B' : '#475569';
    drawRoundedRect(ctx, hb.x + 6, baseY - 11, hb.width - 12, 5, 2);
    ctx.fill();

    // Emitter status LED
    ctx.fillStyle =
      rt.hazardPhase === 'suppressed'
        ? '#22C55E'
        : rt.hazardPhase === 'active'
          ? '#EF4444'
          : rt.hazardPhase === 'telegraph'
            ? '#FACC15'
            : '#94A3B8';
    ctx.beginPath();
    ctx.arc(cx, baseY - 6, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (rt.hazardPhase === 'suppressed') {
    // Clean lineless "SAFE" indicator pill (muted during active chases)
    if (!isChaseActive) {
      ctx.fillStyle = '#DCFCE7';
      drawRoundedRect(ctx, cx - 22, baseY - 30, 44, 15, 5);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.font = '900 9.5px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAFE', cx, baseY - 22.5);
    }
    ctx.restore();
    return;
  }

  if (rt.hazardPhase === 'telegraph') {
    const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.45);
    // Warm amber translucent warning zone (pure flat fill, zero dashed stroke)
    ctx.fillStyle = `rgba(250, 204, 21, ${(isChaseActive ? 0.12 + pulse * 0.1 : 0.16 + pulse * 0.14).toFixed(3)})`;
    drawRoundedRect(ctx, hb.x, hb.y, hb.width, hb.height - 10, 6);
    ctx.fill();

    // Subtle flat corner warning pips (replaces dashed outline cleanly)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.72)';
    drawRoundedRect(ctx, hb.x + 2, hb.y + 2, 10, 3, 1.5);
    ctx.fill();
    drawRoundedRect(ctx, hb.x + hb.width - 12, hb.y + 2, 10, 3, 1.5);
    ctx.fill();

    // Rising telegraph charge bar
    const barW = hb.width - 14;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.52)';
    drawRoundedRect(ctx, hb.x + 7, baseY - 19, barW, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    drawRoundedRect(
      ctx,
      hb.x + 7,
      baseY - 19,
      Math.max(4, barW * rt.hazardPhaseProgress),
      5,
      2.5
    );
    ctx.fill();

    // Lineless warning diamond "!" icon
    const warnY = hb.y + hb.height * 0.42 - pulse * 2.5;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(cx, warnY - 12);
    ctx.lineTo(cx + 11, warnY);
    ctx.lineTo(cx, warnY + 12);
    ctx.lineTo(cx - 11, warnY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(cx, warnY - 9);
    ctx.lineTo(cx + 8, warnY);
    ctx.lineTo(cx, warnY + 9);
    ctx.lineTo(cx - 8, warnY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#92400E';
    ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, warnY + 0.5);
  } else if (rt.hazardPhase === 'active') {
    const flicker = Math.sin(frameCount * 0.85);
    if (def.visual === 'steam_vent') {
      // Soft billowing lineless steam plumes
      for (let k = 0; k < 4; k += 1) {
        const py = baseY - 18 - k * ((hb.height - 20) / 3.4);
        const rad = 14 + (k % 2) * 5 + flicker * 2;
        const px = cx + (k % 2 === 0 ? -9 : 9) + flicker * 2.5;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
        ctx.beginPath();
        ctx.arc(px + 2, py + 2, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
        ctx.beginPath();
        ctx.arc(px, py, rad * 0.86, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (def.visual === 'security_beam') {
      // Glowing crimson alarm laser columns (pure flat fills)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.26)';
      drawRoundedRect(ctx, hb.x, hb.y, hb.width, hb.height - 10, 4);
      ctx.fill();
      for (const lx of [hb.x + 14, cx, hb.x + hb.width - 14]) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(lx - 3, hb.y + 4, 6, baseY - 16 - hb.y);
        ctx.fillStyle = '#FEF2F2';
        ctx.fillRect(lx - 1.2, hb.y + 4, 2.4, baseY - 16 - hb.y);
      }
    } else if (def.visual === 'sand_geyser') {
      // Roaring lineless desert thermal plume
      ctx.fillStyle = 'rgba(234, 88, 12, 0.88)';
      ctx.beginPath();
      ctx.moveTo(hb.x + 10, baseY - 10);
      ctx.lineTo(hb.x + 4, hb.y + 12);
      ctx.lineTo(cx + flicker * 4, hb.y + 2);
      ctx.lineTo(hb.x + hb.width - 4, hb.y + 12);
      ctx.lineTo(hb.x + hb.width - 10, baseY - 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.moveTo(hb.x + 16, baseY - 10);
      ctx.lineTo(cx + flicker * 2.5, hb.y + 10);
      ctx.lineTo(hb.x + hb.width - 16, baseY - 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(cx - 10, baseY - 10);
      ctx.lineTo(cx, hb.y + 18);
      ctx.lineTo(cx + 10, baseY - 10);
      ctx.closePath();
      ctx.fill();
    } else if (def.visual === 'leech_mud') {
      // Comical strictly lineless bubbling leech-mud splash & wriggling leech silhouettes
      ctx.fillStyle = 'rgba(101, 163, 13, 0.28)';
      drawRoundedRect(ctx, hb.x, hb.y, hb.width, hb.height - 4, 8);
      ctx.fill();

      // Bursting mud splash arcs
      for (let k = -1; k <= 1; k += 1) {
        const sx = cx + k * 28 + flicker * 3;
        const sy = baseY - 18 - (k === 0 ? 12 : 6) + Math.abs(flicker) * 4;
        ctx.fillStyle = '#3F3A26';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 11, 14, k * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.arc(sx - 2, sy - 5, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Two cartoon wriggling leeches hopping out of the mud
      for (const side of [-1, 1]) {
        const lx = cx + side * 20;
        const ly = hb.y + 12 + side * flicker * 3;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (0.35 + flicker * 0.2));
        ctx.fillStyle = '#1E293B';
        drawRoundedRect(ctx, -11, -4, 22, 8, 4);
        ctx.fill();
        ctx.fillStyle = '#A3E635';
        ctx.beginPath();
        ctx.arc(side * 6, -1, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Crackling strictly lineless filled lightning bolt polygon (zero stroke)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
      drawRoundedRect(ctx, hb.x, hb.y, hb.width, hb.height - 10, 6);
      ctx.fill();

      const shift = flicker * 3.5;
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(hb.x + 12, baseY - 10);
      ctx.lineTo(cx - 11 + shift, hb.y + hb.height * 0.56);
      ctx.lineTo(cx + 4 - shift, hb.y + hb.height * 0.44);
      ctx.lineTo(hb.x + hb.width - 14, hb.y + 6);
      ctx.lineTo(hb.x + hb.width - 6, hb.y + 10);
      ctx.lineTo(cx + 12 - shift, hb.y + hb.height * 0.48);
      ctx.lineTo(cx - 3 + shift, hb.y + hb.height * 0.6);
      ctx.lineTo(hb.x + 20, baseY - 10);
      ctx.closePath();
      ctx.fill();

      // Inner bright electric core polygon
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.moveTo(hb.x + 15, baseY - 11);
      ctx.lineTo(cx - 7 + shift, hb.y + hb.height * 0.56);
      ctx.lineTo(cx + 6 - shift, hb.y + hb.height * 0.45);
      ctx.lineTo(hb.x + hb.width - 11, hb.y + 9);
      ctx.lineTo(cx + 9 - shift, hb.y + hb.height * 0.48);
      ctx.lineTo(cx - 4 + shift, hb.y + hb.height * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  } else if (!isChaseActive) {
    // Cooldown phase: calm subtle recharge dot (muted during chases)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, baseY - 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the strictly lineless world-space [E] prompt pill above the currently focused
 * interactive set piece (suppressed while an active 2D chase is running).
 */
export function drawSetPieceInteractPrompt(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  if (state.story.activeChase) return;
  if (!state.nearbySetPieceId) return;
  const def = getSetPieceDefinition(state.area, state.nearbySetPieceId);
  const rt = getSetPieceRuntime(state, state.nearbySetPieceId);
  if (!def || !rt) return;
  if (def.kind === 'destructible_prop' && rt.broken) return;

  const bob = Math.sin(state.frameCount * 0.1) * 3;
  const size = 26;
  const left = def.x - size * 0.5;
  const top = def.y - Math.max(def.height + 40, 182) + bob;

  const isBlueTelekineticRelay =
    def.kind === 'toggle_relay' &&
    getCharacterExplorationPerk(state.player.avatarId).relayInteractRangeBonusPx > 0;

  ctx.save();
  if (isBlueTelekineticRelay) {
    // Subtle cobalt telekinetic halo behind [E] marker (strictly lineless)
    const haloPulse = 0.5 + 0.5 * Math.sin(state.frameCount * 0.16);
    ctx.fillStyle = `rgba(59, 130, 246, ${(0.28 + haloPulse * 0.16).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(def.x, top + size * 0.5, size * 0.78 + haloPulse * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Compact lineless [E] world marker (full action label lives in the bottom HUD)
  ctx.fillStyle = 'rgba(20, 21, 28, 0.2)';
  drawRoundedRect(ctx, left + 2, top + 3, size, size, 7);
  ctx.fill();

  ctx.fillStyle = isBlueTelekineticRelay ? '#DBEAFE' : '#FEFCE8';
  drawRoundedRect(ctx, left, top, size, size, 7);
  ctx.fill();

  ctx.fillStyle = UI_DARK;
  drawRoundedRect(ctx, left + 3, top + 3, size - 6, size - 6, 5);
  ctx.fill();

  ctx.fillStyle = isBlueTelekineticRelay ? '#60A5FA' : '#FACC15';
  ctx.font = '900 12px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', def.x, top + size * 0.5 + 0.5);

  ctx.restore();
}

/**
 * Strictly lineless Jail-Orb Resonance glint drawn for Black on nearby relays & barricades.
 */
function drawBlackResonanceGlint(
  ctx: CanvasRenderingContext2D,
  def: WorldSetPieceDefinition,
  frameCount: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12 + def.x * 0.02);
  const cx = def.x;
  const cy = def.y - def.height * 0.58;
  const glintY = def.y - def.height - 16 - pulse * 5;

  ctx.save();
  // Soft pulsing violet resonance aura
  ctx.fillStyle = `rgba(124, 58, 237, ${(0.14 + pulse * 0.12).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(def.width, def.height) * 0.45 + pulse * 7, 0, Math.PI * 2);
  ctx.fill();

  // Floating Jail-Orb resonance diamond above target
  ctx.fillStyle = '#4C1D95';
  ctx.beginPath();
  ctx.moveTo(cx, glintY - 8);
  ctx.lineTo(cx + 7, glintY);
  ctx.lineTo(cx, glintY + 8);
  ctx.lineTo(cx - 7, glintY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C4B5FD';
  ctx.beginPath();
  ctx.moveTo(cx, glintY - 4.5);
  ctx.lineTo(cx + 4, glintY);
  ctx.lineTo(cx, glintY + 4.5);
  ctx.lineTo(cx - 4, glintY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Strictly lineless Telekinetic Reach energy beads arching between Blue and a focused relay.
 */
function drawBlueTelekineticArc(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  frameCount: number
): void {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  if (dist < 28) return;

  ctx.save();
  const beadCount = Math.min(8, Math.max(4, Math.floor(dist / 28)));
  const phase = (frameCount * 0.045) % 1;
  for (let i = 0; i < beadCount; i += 1) {
    const t = ((i + phase) / beadCount) % 1;
    const arcLift = Math.sin(t * Math.PI) * Math.min(34, dist * 0.18);
    const bx = fromX + (toX - fromX) * t;
    const by = fromY + (toY - fromY) * t - arcLift;
    const radius = 2.6 + Math.sin(t * Math.PI) * 2.2;

    ctx.fillStyle = 'rgba(37, 99, 235, 0.32)';
    ctx.beginPath();
    ctx.arc(bx, by, radius + 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#60A5FA';
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Strictly lineless Tactical Eye hazard timing gauge drawn for White above reactive hazards.
 */
function drawWhiteTacticalHazardGauge(
  ctx: CanvasRenderingContext2D,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  frameCount: number
): void {
  const gaugeW = 60;
  const gaugeH = 16;
  const gx = def.x - gaugeW * 0.5;
  const gy = def.y - def.height - 28;
  const phaseColor =
    rt.hazardPhase === 'active'
      ? '#EF4444'
      : rt.hazardPhase === 'telegraph'
        ? '#F59E0B'
        : '#10B981';
  const label =
    rt.hazardPhase === 'active'
      ? 'HAZARD'
      : rt.hazardPhase === 'telegraph'
        ? 'WARN'
        : 'CLEAR';
  const remainingRatio = Math.max(0.08, Math.min(1, 1 - rt.hazardPhaseProgress));

  ctx.save();
  // Dark slate tactical backing plate
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  drawRoundedRect(ctx, gx, gy, gaugeW, gaugeH, 5);
  ctx.fill();

  // Phase status bar along bottom edge of badge
  const barW = gaugeW - 8;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  drawRoundedRect(ctx, gx + 4, gy + gaugeH - 4.5, barW, 2.8, 1.4);
  ctx.fill();

  ctx.fillStyle = phaseColor;
  drawRoundedRect(ctx, gx + 4, gy + gaugeH - 4.5, barW * remainingRatio, 2.8, 1.4);
  ctx.fill();

  // Crisp phase indicator dot + micro label
  const pulse = rt.hazardPhase === 'telegraph' ? 0.5 + 0.5 * Math.sin(frameCount * 0.35) : 1;
  ctx.globalAlpha = 0.7 + pulse * 0.3;
  ctx.fillStyle = phaseColor;
  ctx.beginPath();
  ctx.arc(gx + 8.5, gy + 6.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, gx + 14, gy + 6.8);
  ctx.restore();
}
