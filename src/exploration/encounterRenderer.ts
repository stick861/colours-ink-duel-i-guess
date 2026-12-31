import { COLOURITE_CAST } from './colourites';
import { getRandomEncounterById } from './encounters';
import { drawLinelessColouriteNpc } from './npcRenderer';
import {
  ActiveWorldEncounter,
  EncounterPropVisual,
  ExplorationNpcRuntime,
  ExplorationState,
} from './types';

function drawRoundedRectPath(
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
}

function drawSafetyCone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bodyColor = '#F97316',
  stripeColor = '#F8FAFC'
): void {
  // Base plate (lineless flat vector)
  ctx.fillStyle = bodyColor;
  ctx.fillRect(x - 16, y - 6, 32, 6);
  // Cone body
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 6);
  ctx.lineTo(x + 12, y - 6);
  ctx.lineTo(x + 4, y - 40);
  ctx.lineTo(x - 4, y - 40);
  ctx.closePath();
  ctx.fill();
  // Reflective band
  ctx.fillStyle = stripeColor;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 18);
  ctx.lineTo(x + 9, y - 18);
  ctx.lineTo(x + 7, y - 27);
  ctx.lineTo(x - 7, y - 27);
  ctx.closePath();
  ctx.fill();
}

function drawEncounterPropVisual(
  ctx: CanvasRenderingContext2D,
  visual: EncounterPropVisual,
  frameCount: number
): void {
  const wobble = Math.sin(frameCount * 0.14);

  switch (visual) {
    case 'waffle_rush': {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 66, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tilted A-frame flash-sale chalkboard (left)
      ctx.save();
      ctx.translate(-34, 0);
      ctx.rotate(-0.04);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-24, -68, 48, 68);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-20, -63, 40, 48);
      ctx.fillStyle = '#FACC15';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('60% OFF', 0, -47);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('£54.99', 0, -32);
      ctx.restore();

      // Precarious leaning stack of waffle takeaway boxes (center-right)
      ctx.save();
      ctx.translate(18, 0);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-22, -20, 44, 20);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-22, -20, 44, 5);

      ctx.save();
      ctx.translate(wobble * 1.4, -20);
      ctx.rotate(wobble * 0.04);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-20, -19, 40, 19);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-20, -19, 40, 5);

      ctx.save();
      ctx.translate(wobble * 1.8, -19);
      ctx.rotate(-0.08 + wobble * 0.05);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-18, -17, 36, 17);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-18, -17, 36, 4);
      ctx.restore();
      ctx.restore();
      ctx.restore();

      // Tipped stanchion post (far right)
      ctx.fillStyle = '#64748B';
      ctx.fillRect(46, -10, 26, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(44, -6, 10, 6);
      break;
    }

    case 'bus_delay': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 70, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      drawSafetyCone(ctx, -44, 0);
      drawSafetyCone(ctx, 48, 0);

      // Red mechanic toolbox
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-22, -28, 44, 28);
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-24, -32, 48, 8);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-8, -38, 16, 6);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-5, -24, 10, 5);

      // Soft rising steam puffs from stalled curb
      for (let i = 0; i < 3; i++) {
        const p = ((frameCount * 0.018 + i * 0.33) % 1);
        const py = -38 - p * 44;
        const px = Math.sin(p * 5 + i) * 9;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * 0.55})`;
        ctx.beginPath();
        ctx.arc(px, py, 6 + p * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'contraband_sweep': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 66, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Folding inspection table (lineless)
      ctx.fillStyle = '#475569';
      ctx.fillRect(-36, -42, 6, 42);
      ctx.fillRect(30, -42, 6, 42);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-44, -48, 88, 9);

      // Teal contraband crate on table
      ctx.fillStyle = '#0D9488';
      ctx.fillRect(-24, -74, 48, 26);
      ctx.fillStyle = '#14B8A6';
      ctx.fillRect(-26, -77, 52, 6);
      // Sticking-out foam dart & comic folder
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-14, -88, 6, 14);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(4, -85, 16, 11);

      // Yellow floor sweep cone
      drawSafetyCone(ctx, 54, 0, '#EAB308', '#1E293B');
      break;
    }

    case 'brick_yard_duel': {
      // Chalked duel ellipse on tarmac
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(0, -4, 62, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dropped sporty gym bag (left)
      ctx.fillStyle = '#0284C7';
      drawRoundedRectPath(ctx, -56, -26, 42, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-44, -26, 18, 24);

      // Gently bouncing basketball (right)
      const bounce = Math.abs(Math.sin(frameCount * 0.1)) * 22;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.beginPath();
      ctx.ellipse(26, -2, Math.max(8, 15 - bounce * 0.25), 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(26, -15 - bounce, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(22, -19 - bounce, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wotsits_spill': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 74, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Scattered bright orange Wotsits snack packets
      const bags = [
        { x: -42, y: -12, rot: -0.35, col: '#F97316' },
        { x: -16, y: -10, rot: 0.22, col: '#FB923C' },
        { x: 10, y: -13, rot: -0.18, col: '#F97316' },
        { x: -24, y: -26, rot: 0.48, col: '#EA580C' },
        { x: 32, y: -10, rot: 0.34, col: '#FB923C' },
        { x: 0, y: -28, rot: -0.25, col: '#F97316' },
      ];
      for (const bag of bags) {
        ctx.save();
        ctx.translate(bag.x, bag.y);
        ctx.rotate(bag.rot);
        ctx.fillStyle = bag.col;
        drawRoundedRectPath(ctx, -11, -13, 22, 26, 4);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(-8, -5, 16, 8);
        ctx.restore();
      }

      // Tipped £2.00 yellow promo sign
      ctx.save();
      ctx.translate(52, -4);
      ctx.rotate(0.28);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-16, -34, 32, 34);
      ctx.fillStyle = '#1E293B';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('£2.00', 0, -14);
      ctx.restore();
      break;
    }

    case 'arcade_dispute': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 64, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Portable trophy pedestal
      ctx.fillStyle = '#4C1D95';
      ctx.fillRect(-20, -48, 40, 48);
      ctx.fillStyle = '#7C3AED';
      ctx.fillRect(-24, -54, 48, 8);
      // Golden trophy cup
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-10, -60, 20, 6);
      ctx.fillRect(-4, -70, 8, 12);
      ctx.beginPath();
      ctx.arc(0, -76, 12, 0, Math.PI);
      ctx.fill();

      // Glowing suspect neon-green "potion" bottle beside tokens
      const glow = 0.25 + Math.sin(frameCount * 0.14) * 0.12;
      ctx.fillStyle = `rgba(34, 197, 94, ${glow})`;
      ctx.beginPath();
      ctx.arc(36, -18, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      drawRoundedRectPath(ctx, 28, -28, 16, 26, 5);
      ctx.fill();
      ctx.fillStyle = '#BBF7D0';
      ctx.fillRect(32, -35, 8, 8);

      // Spilled gold arcade tokens
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.ellipse(-34, -4, 6, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(-44, -2, 6, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(18, -3, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'fountain_petition': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 58, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden display easel legs
      ctx.fillStyle = '#78350F';
      ctx.save();
      ctx.rotate(-0.14);
      ctx.fillRect(-12, -88, 6, 90);
      ctx.restore();
      ctx.save();
      ctx.rotate(0.14);
      ctx.fillRect(6, -88, 6, 90);
      ctx.restore();

      // Blue waterslide blueprint board
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(-34, -84, 68, 48);
      // White schematic slide curve
      ctx.strokeStyle = '#BFDBFE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -72);
      ctx.quadraticCurveTo(0, -76, 10, -54);
      ctx.quadraticCurveTo(18, -42, 26, -46);
      ctx.stroke();

      // Bold REJECTED stamp
      ctx.save();
      ctx.translate(0, -60);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-26, -9, 52, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('REJECTED', 0, 3);
      ctx.restore();
      break;
    }

    case 'desert_ambush': {
      // Scorched dark-ochre duel ring on the sand
      ctx.fillStyle = 'rgba(124, 45, 18, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -3, 68, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, -3, 48, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Slanted crimson challenge flagpole
      ctx.save();
      ctx.translate(14, 0);
      ctx.rotate(0.08);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-3, -98, 6, 98);
      // Fluttering crimson pennant
      const flutter = Math.sin(frameCount * 0.16) * 4;
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(3, -96);
      ctx.lineTo(52, -86 + flutter);
      ctx.lineTo(42, -74 + flutter * 0.6);
      ctx.lineTo(52, -62 + flutter);
      ctx.lineTo(3, -64);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(20, -79 + flutter * 0.3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Warm ember pebbles
      ctx.fillStyle = '#7C2D12';
      ctx.beginPath();
      ctx.ellipse(-28, -5, 11, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(-12, -3, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(-26, -7, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'loose_potion': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 64, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Overturned alloy lab crate (left)
      ctx.save();
      ctx.translate(-26, 0);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-26, -34, 52, 34);
      ctx.fillStyle = '#00F08A';
      ctx.fillRect(-26, -20, 52, 6);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-20, -30, 40, 6);
      ctx.restore();

      // Wobbling experimental glass flask (right)
      const tip = Math.sin(frameCount * 0.22) * 0.16;
      ctx.save();
      ctx.translate(22, 0);
      ctx.rotate(tip);
      // Soft teal glow halo
      ctx.fillStyle = 'rgba(0, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -22, 24, 0, Math.PI * 2);
      ctx.fill();
      // Flask bulb & neck
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, -16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-5, -42, 10, 16);
      // Bubbling mint-turquoise potion inside
      ctx.fillStyle = '#00F08A';
      ctx.beginPath();
      ctx.arc(0, -14, 12, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(-11, -18, 22, 6);
      // Cork stopper
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-6, -47, 12, 7);
      ctx.restore();

      // Rising flat-vector vapour bubbles
      for (let i = 0; i < 3; i++) {
        const p = (frameCount * 0.025 + i * 0.33) % 1;
        const bx = 22 + Math.sin(p * 7 + i) * 10;
        const by = -48 - p * 46;
        ctx.fillStyle = `rgba(0, 240, 138, ${(1 - p) * 0.72})`;
        ctx.beginPath();
        ctx.arc(bx, by, 4 + p * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'vip_velvet_rope': {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 74, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Luxury monochrome boutique shopping bags (left)
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-66, -34, 24, 34);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-59, -24, 10, 4);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-54, -34, 6, Math.PI, 0);
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-46, -26, 20, 26);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-41, -18, 10, 3);

      // Left & right brushed-gold stanchions
      for (const sx of [-30, 38]) {
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.ellipse(sx, -3, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(sx - 3, -58, 6, 55);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(sx, -61, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draped crimson velvet rope with gentle sway
      const ropeSag = -32 + Math.sin(frameCount * 0.08) * 2.5;
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-27, -52);
      ctx.quadraticCurveTo(4, ropeSag, 35, -52);
      ctx.stroke();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-27, -53);
      ctx.quadraticCurveTo(4, ropeSag - 1.5, 35, -53);
      ctx.stroke();

      // Gold VIP sign plate
      ctx.fillStyle = '#14151C';
      drawRoundedRectPath(ctx, -18, -86, 44, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIP QUEUE', 4, -74);
      break;
    }

    case 'broadcast_mic_rig': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 70, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Coiled dark studio cable
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-28, -4, 16, 5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Tripod microphone stand (center-right)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(14, -44);
      ctx.lineTo(-4, 0);
      ctx.moveTo(14, -44);
      ctx.lineTo(32, 0);
      ctx.moveTo(14, -84);
      ctx.lineTo(14, 0);
      ctx.stroke();

      // Angled boom arm + windscreen mic
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -92);
      ctx.lineTo(36, -74);
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(-18, -94, 10, 6, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-10, -96, 5, 7);

      // Yellow £2 cue card clipped to tripod
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(16, -62, 22, 16);
      ctx.fillStyle = '#14151C';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('£2!', 27, -51);

      // Glowing ON AIR broadcast monitor / clapperboard (left)
      ctx.fillStyle = '#1E293B';
      drawRoundedRectPath(ctx, -58, -46, 44, 34, 6);
      ctx.fill();
      const pulse = 0.65 + Math.sin(frameCount * 0.16) * 0.35;
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      drawRoundedRectPath(ctx, -52, -39, 32, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ON AIR', -36, -29);
      break;
    }

    case 'lantern_crate_cart': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 74, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden handcart frame & crates
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-46, -26, 92, 9);
      ctx.fillRect(-58, -32, 14, 6);
      ctx.fillRect(-40, -18, 6, 18);

      // Spoked right cart wheel
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(30, -14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(30, -14, 6, 0, Math.PI * 2);
      ctx.fill();

      // Stacked market crates on bed
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-38, -50, 36, 24);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-38, -40, 36, 4);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(2, -46, 34, 20);
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(8, -42, 22, 6);

      // Bamboo overhead lantern bar
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-40, -96, 5, 70);
      ctx.fillRect(35, -96, 5, 70);
      ctx.fillRect(-44, -98, 88, 6);

      // Two glowing swaying paper lanterns
      const sway = Math.sin(frameCount * 0.08) * 3;
      const lanterns = [
        { x: -16, col: '#EF4444', halo: 'rgba(239, 68, 68, 0.22)' },
        { x: 18, col: '#F59E0B', halo: 'rgba(245, 158, 11, 0.24)' },
      ];
      for (const l of lanterns) {
        ctx.fillStyle = l.halo;
        ctx.beginPath();
        ctx.arc(l.x + sway, -74, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(l.x + sway - 1, -92, 2, 8);
        ctx.fillStyle = l.col;
        ctx.beginPath();
        ctx.ellipse(l.x + sway, -74, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(l.x + sway - 5, -88, 10, 3);
        ctx.fillRect(l.x + sway - 5, -62, 10, 3);
      }
      break;
    }

    case 'woodland_sketch_kit': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 68, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Picnic cloth mat on mossy knoll
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.ellipse(0, -5, 58, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(0, -5, 44, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.ellipse(0, -5, 32, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Open cream sketchbook
      ctx.save();
      ctx.translate(-14, -10);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-20, -16, 40, 18);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-1, -16, 2, 18);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(-15, -10, 10, 6);
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(10, -8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wooden watercolour paint tin
      ctx.fillStyle = '#78350F';
      ctx.fillRect(14, -15, 28, 11);
      const pans = ['#EF4444', '#EAB308', '#22C55E', '#3B82F6'];
      pans.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(16 + i * 6, -13, 5, 7);
      });

      // Glass jam jar with bright yellow woodland wildflowers
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      drawRoundedRectPath(ctx, -46, -28, 14, 22, 4);
      ctx.fill();
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-39, -24);
      ctx.lineTo(-44, -44);
      ctx.moveTo(-39, -24);
      ctx.lineTo(-34, -42);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-44, -45, 5, 0, Math.PI * 2);
      ctx.arc(-34, -43, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'creek_parcel_crate': {
      // Shimmering turquoise water puddle ripple
      const ripple = (frameCount * 0.02) % 1;
      ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 70, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(56, 217, 197, ${(1 - ripple) * 0.65})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-6, -2, 34 + ripple * 28, 5 + ripple * 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Weathered timber parcel crate
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-30, -40, 52, 40);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-30, -34, 52, 6);
      ctx.fillRect(-30, -18, 52, 6);
      // Turquoise waterproof delivery ribbon & address tag
      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(-8, -40, 8, 40);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(4, -30, 14, 10);

      // Waterproof courier satchel leaning right
      ctx.fillStyle = '#0F766E';
      drawRoundedRectPath(ctx, 20, -28, 28, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#14B8A6';
      drawRoundedRectPath(ctx, 20, -28, 28, 12, 5);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(31, -19, 6, 5);
      break;
    }

    case 'glade_training_camp': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 72, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rolled cyan sports training mat (left)
      ctx.fillStyle = '#06B6D4';
      drawRoundedRectPath(ctx, -56, -16, 46, 16, 7);
      ctx.fill();
      ctx.fillStyle = '#67E8F9';
      ctx.beginPath();
      ctx.arc(-50, -8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0E7490';
      ctx.beginPath();
      ctx.arc(-50, -8, 3, 0, Math.PI * 2);
      ctx.fill();

      // Two agility cones (center & right)
      drawSafetyCone(ctx, 4, 0, '#0284C7', '#F8FAFC');
      drawSafetyCone(ctx, 44, 0, '#F59E0B', '#F8FAFC');

      // Insulated sports bottle beside mat
      ctx.fillStyle = '#0284C7';
      drawRoundedRectPath(ctx, -20, -34, 12, 26, 4);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-18, -39, 8, 6);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-20, -24, 12, 6);
      break;
    }

    case 'police_doughnut_box': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 68, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Compact station break stand
      ctx.fillStyle = '#475569';
      ctx.fillRect(-36, -34, 6, 34);
      ctx.fillRect(28, -34, 6, 34);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-44, -40, 86, 8);

      // Open pink bakery doughnut box (left-center)
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(-34, -56, 46, 16);
      ctx.fillStyle = '#FBCFE8';
      ctx.save();
      ctx.translate(-34, -56);
      ctx.rotate(-0.42);
      ctx.fillRect(0, -18, 44, 18);
      ctx.restore();

      // Three iced ring doughnuts visible inside box
      const rings = [
        { x: -23, icing: '#78350F' },
        { x: -11, icing: '#EC4899' },
        { x: 1, icing: '#FACC15' },
      ];
      for (const r of rings) {
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.ellipse(r.x, -56, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = r.icing;
        ctx.beginPath();
        ctx.ellipse(r.x, -57.5, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.ellipse(r.x, -57, 2.2, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Takeaway station coffee cup + rising steam
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(18, -58, 14, 18);
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(17, -61, 16, 4);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(18, -51, 14, 5);
      for (let i = 0; i < 2; i++) {
        const p = (frameCount * 0.02 + i * 0.5) % 1;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * 0.6})`;
        ctx.beginPath();
        ctx.arc(25 + Math.sin(p * 6 + i) * 4, -64 - p * 22, 3.5 + p * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'hospital_lost_found_box': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 66, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clean white/teal hospital lobby side-stand
      ctx.fillStyle = '#E2E8F0';
      drawRoundedRectPath(ctx, -40, -44, 80, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#0D9488';
      ctx.fillRect(-40, -44, 80, 8);

      // Teal lost-and-found tray with folded green scarf & yellow comic corner
      ctx.fillStyle = '#14B8A6';
      drawRoundedRectPath(ctx, -32, -62, 46, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      drawRoundedRectPath(ctx, -28, -70, 22, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.save();
      ctx.translate(2, -64);
      ctx.rotate(0.18);
      ctx.fillRect(-6, -10, 14, 14);
      ctx.restore();

      // Desk intercom unit with pulsing teal LED + brass reception bell
      ctx.fillStyle = '#334155';
      drawRoundedRectPath(ctx, 18, -58, 18, 14, 4);
      ctx.fill();
      const led = 0.55 + Math.sin(frameCount * 0.14) * 0.45;
      ctx.fillStyle = `rgba(45, 212, 191, ${led})`;
      ctx.beginPath();
      ctx.arc(27, -51, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Lost & Found plaque on stand front
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, -28, -28, 56, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#0F766E';
      ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LOST & FOUND', 0, -17);
      break;
    }

    case 'forest_scrambled_signpost': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 62, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mossy stone base with brass compass plaque
      ctx.fillStyle = '#64748B';
      drawRoundedRectPath(ctx, -24, -14, 48, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-20, -16, 18, 5);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(8, -7, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Slightly tilted timber junction post
      ctx.save();
      ctx.rotate(0.04);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-5, -104, 10, 92);

      // Four mismatched directional blades pointing askew
      const blades = [
        { y: -92, rot: -0.22, dir: 1, col: '#D97706' },
        { y: -76, rot: 0.28, dir: -1, col: '#B45309' },
        { y: -60, rot: -0.14, dir: 1, col: '#F59E0B' },
        { y: -44, rot: 0.2, dir: -1, col: '#92400E' },
      ];
      for (const b of blades) {
        ctx.save();
        ctx.translate(0, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.col;
        ctx.beginPath();
        if (b.dir === 1) {
          ctx.moveTo(-14, -7);
          ctx.lineTo(34, -7);
          ctx.lineTo(44, 0);
          ctx.lineTo(34, 7);
          ctx.lineTo(-14, 7);
        } else {
          ctx.moveTo(14, -7);
          ctx.lineTo(-34, -7);
          ctx.lineTo(-44, 0);
          ctx.lineTo(-34, 7);
          ctx.lineTo(14, 7);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(b.dir === 1 ? -4 : -26, -2, 26, 4);
        ctx.restore();
      }

      // Fluttering amber trail ribbon tied near top
      const rib = Math.sin(frameCount * 0.12) * 4;
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(5, -84);
      ctx.quadraticCurveTo(22, -78 + rib, 32, -68 + rib);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'forest_echo_stone_ring': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, -2, 74, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing acoustic echo wave rings expanding from centre post
      for (let i = 0; i < 3; i++) {
        const t = (frameCount * 0.018 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(14, 165, 233, ${(1 - t) * 0.65})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -34, 14 + t * 52, 8 + t * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Curved semicircle of mossy woodland acoustic standing stones
      const stones = [
        { x: -52, w: 20, h: 34, col: '#64748B' },
        { x: -28, w: 18, h: 46, col: '#475569' },
        { x: 28, w: 18, h: 44, col: '#475569' },
        { x: 52, w: 20, h: 32, col: '#64748B' },
      ];
      for (const s of stones) {
        ctx.fillStyle = s.col;
        drawRoundedRectPath(ctx, s.x - s.w * 0.5, -s.h, s.w, s.h, 8);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        drawRoundedRectPath(ctx, s.x - s.w * 0.42, -s.h, s.w * 0.84, 7, 4);
        ctx.fill();
      }

      // Carved centre timber resonance marker post with brass plaque
      ctx.fillStyle = '#78350F';
      drawRoundedRectPath(ctx, -9, -62, 18, 62, 5);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      drawRoundedRectPath(ctx, -7, -50, 14, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(0, -42, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'forest_survey_cairn_note': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -1, 66, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stacked flat ridge slate cairn stones (left-center)
      ctx.fillStyle = '#475569';
      drawRoundedRectPath(ctx, -46, -16, 54, 16, 6);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      drawRoundedRectPath(ctx, -38, -28, 40, 13, 5);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      drawRoundedRectPath(ctx, -30, -37, 26, 10, 4);
      ctx.fill();

      // Fluttering cream weather-beaten survey note pinned under top slate
      const flap = Math.sin(frameCount * 0.22) * 5;
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.moveTo(-8, -28);
      ctx.quadraticCurveTo(12, -34 + flap, 28, -26 + flap);
      ctx.lineTo(24, -12 + flap * 0.8);
      ctx.quadraticCurveTo(8, -18 + flap * 0.6, -8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -22);
      ctx.lineTo(18, -20 + flap * 0.7);
      ctx.stroke();

      // Spinning brass ridge wind-vane pole (right)
      ctx.fillStyle = '#334155';
      ctx.fillRect(36, -86, 5, 86);
      const vaneW = 18 * Math.cos(frameCount * 0.15);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(38.5 - Math.abs(vaneW), -84, Math.abs(vaneW) * 2, 5);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(38.5, -81.5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Bright red surveyor's ribbon whipping in the ridge breeze
      const whip = Math.sin(frameCount * 0.24) * 5;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(41, -72);
      ctx.quadraticCurveTo(56, -74 + whip, 68, -68 + whip);
      ctx.stroke();
      break;
    }
  }
}

function drawEncounterWorldMarker(
  ctx: CanvasRenderingContext2D,
  enc: ActiveWorldEncounter,
  accentColor: string,
  promptText: string,
  isNearby: boolean,
  frameCount: number
): void {
  const bob = Math.sin(frameCount * 0.09) * 5;
  const markerY = enc.y - 204 + bob;

  ctx.save();
  ctx.translate(enc.x, markerY);

  // Expanding pulse ring
  const pulseT = (frameCount % 64) / 64;
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = (1 - pulseT) * 0.65;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 16 + pulseT * 22, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp ink-comic "!" badge
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.arc(2.5, 3, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14151C';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bold exclamation mark
  const darkInk =
    accentColor === '#F59E0B' ||
    accentColor === '#00F08A' ||
    accentColor === '#F97316' ||
    accentColor === '#EAB308' ||
    accentColor === '#38D9C5' ||
    accentColor === '#FF7F6B' ||
    accentColor === '#06B6D4' ||
    accentColor === '#94A3B8' ||
    accentColor === '#FACC15';
  ctx.fillStyle = darkInk ? '#14151C' : '#FAF6EC';
  ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 1);

  // When player is in interaction range, show the crisp [E] action badge cleanly above the player's head
  if (isNearby) {
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(promptText).width;
    const badgeW = textW + 46;
    const badgeH = 30;
    const bx = -badgeW * 0.5;
    const by = 24;

    ctx.fillStyle = '#14151C';
    drawRoundedRectPath(ctx, bx + 3, by + 3, badgeW, badgeH, 8);
    ctx.fill();

    ctx.fillStyle = '#FEF9C3';
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 8);
    ctx.fill();
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#14151C';
    drawRoundedRectPath(ctx, bx + 6, by + 5, 22, 20, 5);
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('E', bx + 17, by + 15.5);

    ctx.fillStyle = '#14151C';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(promptText, bx + 35, by + 15.5);
  }

  ctx.restore();
}

export function renderActiveEncounterProps(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const enc = state.activeEncounter;
  if (!enc || enc.areaId !== state.areaId || enc.resolved) {
    return;
  }
  if (enc.x < viewLeft - 200 || enc.x > viewRight + 200) {
    return;
  }

  const def = getRandomEncounterById(enc.id);
  ctx.save();
  ctx.translate(enc.x, enc.y);
  drawEncounterPropVisual(ctx, def.propVisual, state.frameCount);
  ctx.restore();

  // Phase 3: render physically visiting encounter Colourite right beside the prop
  if (
    def.physicalPresence?.mode === 'visiting_actor' &&
    enc.resolvedActorNpcId &&
    enc.resolvedActorNpcId !== state.player.avatarId &&
    !state.npcs.some((npc) => npc.id === enc.resolvedActorNpcId)
  ) {
    const actorDef = COLOURITE_CAST[enc.resolvedActorNpcId];
    if (actorDef) {
      const actorX = enc.x + (def.physicalPresence.offsetX ?? 58);
      const actorFacing: 1 | -1 = state.player.x < actorX ? -1 : 1;
      const visitingNpc: ExplorationNpcRuntime = {
        id: actorDef.id,
        x: actorX,
        y: enc.y,
        vx: 0,
        facing: actorFacing,
        walkCycle: 0,
        moveBlend: 0,
        paceDir: actorFacing,
        pauseFrames: 0,
        blinkTimer: 120,
        isBlinking: false,
        mood: def.physicalPresence.mood ?? actorDef.defaultMood,
      };
      drawLinelessColouriteNpc(
        ctx,
        actorDef,
        visitingNpc,
        state.frameCount,
        enc.engaged
      );
    }
  }
}

export function renderActiveEncounterMarker(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const enc = state.activeEncounter;
  if (
    !enc ||
    enc.areaId !== state.areaId ||
    enc.resolved ||
    enc.engaged ||
    state.transition ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.fastTravelOpen
  ) {
    return;
  }
  if (enc.x < viewLeft - 140 || enc.x > viewRight + 140) {
    return;
  }

  const def = getRandomEncounterById(enc.id);
  drawEncounterWorldMarker(
    ctx,
    enc,
    def.accentColor,
    def.promptText,
    state.nearbyEncounterId === enc.id,
    state.frameCount
  );
}
