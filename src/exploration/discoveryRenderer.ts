import {
  getAreaExplorationDiscoveries,
  isDiscoveryFound,
  isDiscoveryResonatingForPlayer,
} from './discoveries';
import { ExplorationDiscoveryDefinition, ExplorationState } from './types';

/**
 * Update 2D.2 Phase 5 — Lineless / bold flat-vector Environmental Discovery Renderer.
 * Strictly zero black-ink strokes on world props; crisp dark-ink rounded badges
 * are reserved exclusively for world-space [E] prompts.
 */
function drawWorldDiscoveryKeycapPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  accentColor: string,
  frameCount: number,
  screenLeft: number,
  screenRight: number
): void {
  const bob = Math.sin(frameCount * 0.11) * 3.5;
  ctx.save();
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = Math.max(122, textW + 46);
  const pillH = 30;
  const px = Math.max(
    screenLeft + 14,
    Math.min(screenRight - pillW - 14, x - pillW * 0.5)
  );
  const py = y - 82 + bob;

  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(px + 3, py + 3, pillW, pillH, 9);
  ctx.fill();

  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(px - 2, py - 2, pillW + 4, pillH + 4, 10);
  ctx.fill();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, 8);
  ctx.fill();

  // Accent left bar
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(px + 3, py + 4, 4, pillH - 8, 2);
  ctx.fill();

  // [E] keycap
  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(px + 11, py + 5, 20, 20, 5);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.font = '900 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', px + 21, py + 15.5);

  ctx.fillStyle = '#14151C';
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, px + 38, py + 15.5);
  ctx.restore();
}

function drawDiscoverySparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  frameCount: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.11 + x * 0.03);
  const size = 5 + pulse * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(250, 204, 21, ${(0.22 + pulse * 0.25).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Four-point flat star glint
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.28, -size * 0.28);
  ctx.lineTo(size, 0);
  ctx.lineTo(size * 0.28, size * 0.28);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.28, size * 0.28);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.28, -size * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBlackResonanceHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frameCount: number
): void {
  const phase = (frameCount % 64) / 64;
  const r1 = 44 + phase * 48;
  const alpha1 = (1 - phase) * 0.34;
  const phase2 = ((frameCount + 32) % 64) / 64;
  const r2 = 34 + phase2 * 44;
  const alpha2 = (1 - phase2) * 0.28;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(124, 58, 237, ${alpha1.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, r1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(167, 139, 250, ${alpha2.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, r2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBlackResonanceForegroundPulse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frameCount: number
): void {
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
  const floatY = Math.sin(frameCount * 0.08) * 4;
  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.fillStyle = `rgba(139, 92, 246, ${(0.22 + pulse * 0.16).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 14 + pulse * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(221, 214, 254, ${(0.55 + pulse * 0.3).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5 + pulse * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiscoveryProp(
  ctx: CanvasRenderingContext2D,
  def: ExplorationDiscoveryDefinition,
  found: boolean,
  frameCount: number
): void {
  ctx.save();
  ctx.translate(def.x, def.y);

  switch (def.visual) {
    case 'hearth_charred_form': {
      // Cosy flat-vector brick hearth & grate resting on living room floor
      ctx.fillStyle = '#57534E';
      ctx.beginPath();
      ctx.roundRect(-56, -12, 112, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#9A3412';
      ctx.beginPath();
      ctx.roundRect(-48, -118, 96, 106, 6);
      ctx.fill();
      // Subtle brick bands
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(-44, -96, 26, 10);
      ctx.fillRect(14, -96, 26, 10);
      ctx.fillRect(-44, -74, 20, 10);
      ctx.fillRect(22, -74, 18, 10);
      // Timber mantelpiece
      ctx.fillStyle = '#6D3C1D';
      ctx.beginPath();
      ctx.roundRect(-58, -130, 116, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#854D27';
      ctx.fillRect(-58, -130, 116, 5);
      // Dark firebox recess & embers
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.roundRect(-28, -76, 56, 64, [16, 16, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#44403C';
      ctx.fillRect(-20, -22, 40, 8);
      const emberPulse = 0.65 + 0.35 * Math.sin(frameCount * 0.08);
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.45 * emberPulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(-6, -24, 6, 0, Math.PI * 2);
      ctx.arc(8, -22, 5, 0, Math.PI * 2);
      ctx.fill();
      // Singed police cadet paper resting on right hearthstone corner
      ctx.save();
      ctx.translate(22, -16);
      ctx.rotate(0.18);
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.roundRect(-14, -10, 28, 18, 2);
      ctx.fill();
      // Singed amber/soot corner
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.moveTo(4, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(14, -3);
      ctx.closePath();
      ctx.fill();
      // Tiny form ink lines
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-10, -5, 13, 2);
      ctx.fillRect(-10, -1, 16, 2);
      ctx.fillRect(-10, 3, 11, 2);
      ctx.restore();
      break;
    }

    case 'garage_blueprints': {
      // Soft floor shadow
      ctx.fillStyle = 'rgba(20, 21, 28, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Open red steel toolbox
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(-28, -32, 56, 32, 5);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(-28, -36, 56, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-8, -24, 16, 5);
      // Rolled cyan blueprint tube peeking behind the toolbox
      ctx.save();
      ctx.translate(10, -34);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.roundRect(-22, -16, 42, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-16, -12, 24, 2.5);
      ctx.fillRect(-16, -7, 18, 2.5);
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(19, -8, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Tiny green note peeking out if undiscovered
      if (!found) {
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.roundRect(-22, -41, 14, 8, 2);
        ctx.fill();
      }
      break;
    }

    case 'detention_wall_tally': {
      // Subtle plaster backing patch on back detention wall
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath();
      ctx.roundRect(-42, -124, 84, 54, 6);
      ctx.fill();
      // Colour-coded chalk tally marks (Red, Black, Orange, single Green)
      const groups: Array<{ x: number; y: number; color: string; count: number }> = [
        { x: -32, y: -114, color: '#EF4444', count: 5 },
        { x: -8, y: -114, color: '#EF4444', count: 5 },
        { x: 16, y: -114, color: '#EF4444', count: 5 },
        { x: -32, y: -92, color: '#18181B', count: 5 },
        { x: -8, y: -92, color: '#EA580C', count: 4 },
        { x: 18, y: -92, color: '#16A34A', count: 1 },
      ];
      for (const g of groups) {
        ctx.fillStyle = g.color;
        const bars = Math.min(4, g.count);
        for (let i = 0; i < bars; i += 1) {
          ctx.fillRect(g.x + i * 4, g.y, 2.2, 14);
        }
        if (g.count >= 5) {
          ctx.save();
          ctx.translate(g.x + 7, g.y + 7);
          ctx.rotate(-0.65);
          ctx.fillRect(-10, -1.2, 20, 2.4);
          ctx.restore();
        }
      }
      break;
    }

    case 'lab_equation_board': {
      // Compact hanging slate chalkboard mounted cleanly on upper catwalk wall
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(-44, -104, 88, 60, 6);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-39, -99, 78, 50, 4);
      ctx.fill();
      // Coloured frequency waveforms (no stroke, crisp dot/bar segments)
      const waveColors = ['#22C55E', '#38BDF8', '#FACC15'];
      for (let w = 0; w < 3; w += 1) {
        ctx.fillStyle = waveColors[w];
        for (let k = 0; k < 14; k += 1) {
          const wx = -32 + k * 4.8;
          const wy = -86 + w * 13 + Math.sin(k * 0.9 + w * 1.4) * 4;
          ctx.beginPath();
          ctx.arc(wx, wy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Small ceramic mug on catwalk rail beneath board
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.roundRect(20, -18, 14, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#92400E';
      ctx.fillRect(22, -16, 10, 4);
      break;
    }

    case 'grotto_stone_carving': {
      // Pale mossy limestone slab leaning on the east root shelf
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(-34, -74, 68, 74, [16, 18, 4, 4]);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(-28, -68, 56, 62, [12, 14, 3, 3]);
      ctx.fill();
      // Carved eight-point compass emblem inlaid into stone
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, -38, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.lineTo(4, -41);
      ctx.lineTo(14, -38);
      ctx.lineTo(4, -35);
      ctx.lineTo(0, -24);
      ctx.lineTo(-4, -35);
      ctx.lineTo(-14, -38);
      ctx.lineTo(-4, -41);
      ctx.closePath();
      ctx.fill();
      // Soft woodland fern moss drape along top
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(-18, -68, 12, 0, Math.PI * 2);
      ctx.arc(2, -72, 13, 0, Math.PI * 2);
      ctx.arc(20, -66, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ridge_lookout_viewfinder': {
      // Timber post + brass twin-lens lookout viewfinder
      ctx.fillStyle = 'rgba(20, 21, 28, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Steel baseplate & timber column
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-14, -8, 28, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-5, -62, 10, 56);
      // Brass twin-lens binoculars head angled toward horizon
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(-18, -78, 38, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(-14, -76, 30, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(19, -69, 6, 0, Math.PI * 2);
      ctx.fill();
      // Glinting dropped coins at base when undiscovered
      if (!found) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(-18, -3, 3.2, 0, Math.PI * 2);
        ctx.arc(17, -2.5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'vintage_wotsits_poster': {
      // Weathered hand-drawn vintage £2 Wotsits flyer above noodle awning
      ctx.save();
      ctx.translate(0, -64);
      ctx.rotate(-0.05);
      ctx.fillStyle = '#C2410C';
      ctx.beginPath();
      ctx.roundRect(-28, -34, 56, 68, 4);
      ctx.fill();
      ctx.fillStyle = '#FED7AA';
      ctx.beginPath();
      ctx.roundRect(-24, -30, 48, 60, 3);
      ctx.fill();
      // Starburst price badge
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(0, -6, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.font = '900 10px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('£2', 0, -6);
      ctx.fillStyle = '#9A3412';
      ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WOTSITS!', 0, 17);
      ctx.restore();
      break;
    }

    case 'rooftop_broadcast_aerial': {
      // Brushed-steel rooftop aerial mast & weatherproof red broadcast clipboard
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-18, -10, 36, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-4, -96, 8, 88);
      // Horizontal dish crossbars
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-26, -86, 52, 4);
      ctx.fillRect(-18, -72, 36, 4);
      // Blinking broadcast beacon tip
      const blink = Math.sin(frameCount * 0.14) > 0;
      ctx.fillStyle = blink ? '#F43F5E' : '#881337';
      ctx.beginPath();
      ctx.arc(0, -98, 5, 0, Math.PI * 2);
      ctx.fill();
      // Maroon's red news clipboard clipped to lower mast
      ctx.save();
      ctx.translate(16, -42);
      ctx.rotate(0.1);
      ctx.fillStyle = '#9F1239';
      ctx.beginPath();
      ctx.roundRect(-12, -16, 24, 30, 3);
      ctx.fill();
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(-9, -11, 18, 22);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-6, -6, 12, 2);
      ctx.fillRect(-6, -1, 10, 2);
      ctx.fillRect(-6, 4, 12, 2);
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}

export function renderAreaDiscoveriesBehindPlayer(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const discoveries = getAreaExplorationDiscoveries(state.areaId);
  if (discoveries.length === 0) return;

  for (const def of discoveries) {
    if (def.x < viewLeft - 140 || def.x > viewRight + 140) continue;
    const found = isDiscoveryFound(state.explorationProgress, def.id);

    const resonating = isDiscoveryResonatingForPlayer(
      state.player.avatarId,
      state.player.x,
      state.player.y,
      def,
      state.explorationProgress.discoveredSecretIds
    );

    // Black's Jail-Orb Resonance halo highlights undiscovered secrets within 460px
    if (resonating) {
      drawBlackResonanceHalo(ctx, def.x, def.y - 54, state.frameCount);
    }

    drawDiscoveryProp(ctx, def, found, state.frameCount);

    if (resonating && state.activeActivity?.status !== 'active') {
      drawBlackResonanceForegroundPulse(ctx, def.x - 16, def.y - 68, state.frameCount);
    }

    // Subtle sparkle on undiscovered secrets (hidden during active timed challenges)
    if (!found && state.activeActivity?.status !== 'active') {
      drawDiscoverySparkle(ctx, def.x + 18, def.y - 54, '#FEF08A', state.frameCount);
    }
  }
}

export function renderAreaDiscoveriesForeground(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number,
  screenLeft: number,
  screenRight: number
): void {
  if (
    state.transition ||
    state.activeDialogue ||
    state.activeDiscovery ||
    state.characterSwitcherOpen ||
    state.fastTravelOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.story.journalOpen ||
    state.activeActivity?.status === 'active'
  ) {
    return;
  }

  if (!state.nearbyDiscoveryId) return;
  const discoveries = getAreaExplorationDiscoveries(state.areaId);
  const def = discoveries.find((d) => d.id === state.nearbyDiscoveryId);
  if (!def) return;
  if (def.x < viewLeft - 120 || def.x > viewRight + 120) return;

  drawWorldDiscoveryKeycapPrompt(
    ctx,
    def.x,
    def.y - 26,
    def.promptText,
    def.accentColor,
    state.frameCount,
    screenLeft,
    screenRight
  );
}
