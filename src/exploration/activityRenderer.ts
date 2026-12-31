import {
  formatActivityTimeMs,
  getActiveOrderedTarget,
  getAreaExplorationActivities,
  getExplorationActivityById,
} from './activities';
import {
  getAreaErrandTargetDecorations,
  getErrandStatusForNpc,
} from './errands';
import { getEffectiveSetPieceInteractRange } from './perks';
import { WAFFLE_CUP_SPRINT_COURSE } from './postGame';
import {
  ActivityMedalTier,
  ErrandTargetSpec,
  ExplorationActivityDefinition,
  ExplorationState,
} from './types';

function drawFloatingKeyBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  promptText: string,
  accentColor: string,
  screenLeft: number,
  screenRight: number
): void {
  ctx.save();
  ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(promptText).width;
  const pillW = textW + 46;
  const pillH = 30;
  const px = Math.max(
    screenLeft + 14,
    Math.min(screenRight - pillW - 14, x - pillW * 0.5)
  );
  const py = y - pillH * 0.5;

  // Hard offset ink shadow
  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(px + 3, py + 3, pillW, pillH, 9);
  ctx.fill();

  // Warm paper pill
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, 9);
  ctx.fill();

  // Accent left edge dot / keycap
  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.roundRect(px + 6, py + 5, 20, 20, 5);
  ctx.fill();

  ctx.fillStyle = accentColor === '#14151C' ? '#FACC15' : '#FAF6EC';
  ctx.font = '900 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', px + 16, py + 15.5);

  ctx.fillStyle = '#14151C';
  ctx.font = '800 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(promptText, px + 32, py + 15.5);
  ctx.restore();
}

function drawActivityStartBeacon(
  ctx: CanvasRenderingContext2D,
  def: ExplorationActivityDefinition,
  frameCount: number,
  cleared: boolean,
  bestTimeMs: number | undefined,
  medal: ActivityMedalTier | undefined,
  isNearby: boolean
): void {
  const x = def.startX;
  const y = def.startY;
  const pulse = 0.65 + Math.sin(frameCount * 0.1) * 0.35;
  const bob = Math.sin(frameCount * 0.085) * 4;

  ctx.save();
  ctx.translate(x, y);

  // Soft floor contact shadow (lineless)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (def.id === 'activity_rooftop_sprint') {
    // Rooftop timing gate post + twin crimson sprint flags
    ctx.fillStyle = '#334155';
    ctx.fillRect(-20, -8, 40, 8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-5, -88, 10, 82);
    // Crimson sprint pennant
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.moveTo(5, -86);
    ctx.lineTo(44, -76 + Math.sin(frameCount * 0.16) * 2.5);
    ctx.lineTo(5, -62);
    ctx.closePath();
    ctx.fill();
    // White stopwatch dial
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.arc(0, -96, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.arc(0, -96, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-1.5, -104, 3, 9);
    ctx.fillRect(0, -97.5, 7, 3);
  } else if (def.id === 'activity_pine_ridge_climb') {
    // Timber trail timing post + green summit flag
    ctx.fillStyle = '#6B4226';
    ctx.fillRect(-18, -7, 36, 7);
    ctx.fillStyle = '#7C4D2B';
    ctx.fillRect(-6, -86, 12, 80);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.moveTo(6, -84);
    ctx.lineTo(46, -74 + Math.sin(frameCount * 0.14) * 2);
    ctx.lineTo(6, -58);
    ctx.closePath();
    ctx.fill();
    // White summit chevron on flag
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.moveTo(16, -68);
    ctx.lineTo(23, -76);
    ctx.lineTo(30, -68);
    ctx.lineTo(26, -68);
    ctx.lineTo(23, -72);
    ctx.lineTo(20, -68);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'activity_crate_clear') {
    // Rainbow Mart Delivery Dispatch Stand
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-26, -42, 52, 42);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(-22, -38, 44, 34);
    // Diagonal crate slat
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.moveTo(-20, -36);
    ctx.lineTo(-14, -36);
    ctx.lineTo(20, -6);
    ctx.lineTo(14, -6);
    ctx.closePath();
    ctx.fill();
    // Clipboard sign post
    ctx.fillStyle = '#475569';
    ctx.fillRect(-4, -84, 8, 44);
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(-24, -104, 48, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-21, -101, 42, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.font = '900 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWEEP', 0, -90);
  } else if (def.id === 'activity_campus_sprint') {
    // COLOURS High PE Track & Field timing gate post + cobalt varsity pennant
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-20, -8, 40, 8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5, -88, 10, 82);
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(5, -86);
    ctx.lineTo(46, -75 + Math.sin(frameCount * 0.16) * 2.5);
    ctx.lineTo(5, -60);
    ctx.closePath();
    ctx.fill();
    // Crisp white varsity stripe on pennant
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(10, -76, 16, 4);
    // School PE stopwatch dial
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.arc(0, -96, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.arc(0, -96, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(-1.5, -104, 3, 9);
    ctx.fillRect(0, -97.5, 7, 3);
  } else if (def.id === 'activity_sunlit_glade_run') {
    // Silver birch woodland trail post + teal sunlit ribbon banner
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-18, -7, 36, 7);
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(-6, -86, 12, 80);
    // Subtle dark birch bark horizontal dashes (lineless fills)
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-4, -72, 6, 2.5);
    ctx.fillRect(-2, -52, 6, 2.5);
    ctx.fillRect(-5, -30, 7, 2.5);
    // Teal meadow pennant with warm sunlit leaf chevron
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.moveTo(6, -84);
    ctx.lineTo(48, -73 + Math.sin(frameCount * 0.15) * 2.5);
    ctx.lineTo(6, -58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(19, -71, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Turquoise Lab Calibration Console
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-24, -66, 48, 66, 6);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-18, -58, 36, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.globalAlpha = 0.65 + pulse * 0.35;
    ctx.fillRect(-13, -52, 26, 4);
    ctx.fillRect(-13, -44, 18, 4);
    ctx.fillRect(-13, -36, 22, 4);
    ctx.globalAlpha = 1;
    // Antenna beacon
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-2.5, -88, 5, 22);
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.arc(0, -92, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Elevated marker orb above beacon (tinted by earned medal tier when cleared!)
  const orbY = -134 + bob;
  const orbFill =
    medal === 'gold'
      ? '#EAB308'
      : medal === 'silver'
        ? '#94A3B8'
        : medal === 'bronze'
          ? '#D97706'
          : cleared
            ? '#16A34A'
            : def.accentColor;

  ctx.fillStyle = isNearby
    ? `rgba(250, 204, 21, ${(0.32 * pulse).toFixed(3)})`
    : `rgba(148, 163, 184, ${(0.22 * pulse).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, orbY, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14151C';
  ctx.beginPath();
  ctx.arc(0, orbY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = orbFill;
  ctx.beginPath();
  ctx.arc(0, orbY, 11.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = medal === 'gold' ? '#14151C' : '#FAF6EC';
  ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleared ? '★' : '⏱', 0, orbY + 0.5);

  if (bestTimeMs !== undefined) {
    const medalTag = medal ? `${medal[0].toUpperCase()} ` : '';
    const pillText = `${medalTag}${formatActivityTimeMs(bestTimeMs)}`;
    const pillW = medal ? 66 : 52;
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.roundRect(-pillW * 0.5, orbY - 30, pillW, 15, 5);
    ctx.fill();
    ctx.fillStyle =
      medal === 'gold'
        ? '#FACC15'
        : medal === 'silver'
          ? '#E2E8F0'
          : medal === 'bronze'
            ? '#FDBA74'
            : '#FDE68A';
    ctx.font = '800 9.5px "JetBrains Mono", monospace';
    ctx.fillText(pillText, 0, orbY - 22);
  }

  ctx.restore();
}

function drawErrandProp(
  ctx: CanvasRenderingContext2D,
  target: ErrandTargetSpec,
  accentColor: string,
  propState: 'interactable' | 'done',
  frameCount: number
): void {
  const x = target.x;
  const y = target.y;
  const bob = Math.sin(frameCount * 0.11 + x * 0.01) * 3.5;

  ctx.save();
  ctx.translate(x, y);

  if (target.visual === 'olive_receipt') {
    // Fluttering cream rent receipt with green paperclip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -18 + bob);
    ctx.rotate(Math.sin(frameCount * 0.08) * 0.12);
    ctx.fillStyle = '#FEFCE8';
    ctx.beginPath();
    ctx.roundRect(-15, -20, 30, 36, 4);
    ctx.fill();
    // Green receipt header & lines
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(-10, -14, 20, 5);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-10, -5, 16, 3);
    ctx.fillRect(-10, 1, 20, 3);
    ctx.fillRect(-10, 7, 13, 3);
    ctx.restore();
  } else if (target.visual === 'bronze_flyer_board') {
    // Community noticeboard post (empty before posting, £2 WOTSITS poster once posted!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 32, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6B4226';
    ctx.fillRect(-24, -84, 8, 84);
    ctx.fillRect(16, -84, 8, 84);
    ctx.fillStyle = '#7C4D2B';
    ctx.beginPath();
    ctx.roundRect(-34, -104, 68, 50, 6);
    ctx.fill();
    ctx.fillStyle = '#D6B88C';
    ctx.beginPath();
    ctx.roundRect(-28, -98, 56, 38, 4);
    ctx.fill();
    if (propState === 'done') {
      // Bright orange £2 WOTSITS promo flyer pinned neatly on board!
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.roundRect(-21, -94, 42, 30, 3);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.roundRect(-17, -90, 34, 14, 2);
      ctx.fill();
      ctx.fillStyle = '#14151C';
      ctx.font = '900 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('£2', 0, -83);
      ctx.fillStyle = '#FAF6EC';
      ctx.font = '900 7px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WOTSITS', 0, -70);
    } else {
      // Blank pinned note silhouette waiting for flyer
      ctx.fillStyle = 'rgba(124, 77, 43, 0.32)';
      ctx.fillRect(-18, -90, 36, 22);
    }
  } else if (target.visual === 'silver_pastry_pickup') {
    // Market bakery stool + pink glazed pastry box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7C4D2B';
    ctx.fillRect(-20, -28, 6, 28);
    ctx.fillRect(14, -28, 6, 28);
    ctx.fillStyle = '#9A633A';
    ctx.beginPath();
    ctx.roundRect(-26, -34, 52, 8, 3);
    ctx.fill();
    // Pink bakery box + twine ribbon
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.roundRect(-22, -56, 44, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(-24, -60, 48, 7);
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-3, -60, 6, 26);
  } else if (target.visual === 'turquoise_specimen') {
    // Woodland botanical specimen jar + teal marker ribbon (strictly lineless)
    ctx.fillStyle = 'rgba(13, 148, 136, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden field marker stake
    ctx.fillStyle = '#78350F';
    ctx.fillRect(14, -54, 5, 54);
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.moveTo(19, -54);
    ctx.lineTo(36, -47);
    ctx.lineTo(19, -40);
    ctx.closePath();
    ctx.fill();
    // Glass specimen jar
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.roundRect(-14, -36 + bob * 0.35, 24, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.ellipse(-2, -18 + bob * 0.35, 7, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(2, -23 + bob * 0.35, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Cork stopper
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(-10, -42 + bob * 0.35, 16, 7, 2);
    ctx.fill();
  } else if (target.visual === 'cyan_sports_gear') {
    // Dropped cyan sports kit pickup (duffel / bib / whistle ribbon — strictly lineless)
    ctx.fillStyle = 'rgba(6, 182, 212, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cyan kit duffel / folded bib body
    ctx.fillStyle = '#0891B2';
    ctx.beginPath();
    ctx.roundRect(-22, -30 + bob * 0.4, 44, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(-18, -26 + bob * 0.4, 36, 14, 5);
    ctx.fill();
    // Crisp white athletic stripe
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-16, -20 + bob * 0.4, 32, 4);
    // Warm whistle lanyard accent
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(14, -28 + bob * 0.4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Police Station Break Table Delivery Mat (or delivered insulated coffee carafe + box!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(-22, -32, 6, 32);
    ctx.fillRect(16, -32, 6, 32);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-28, -38, 56, 8, 3);
    ctx.fill();
    if (propState === 'done') {
      // Delivered insulated coffee tray + pastry box!
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-22, -62, 18, 24, 4);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-19, -66, 12, 5);
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.roundRect(0, -56, 24, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(10, -56, 4, 18);
    } else {
      // Glowing delivery tray mat waiting for dropoff
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(-22, -43, 44, 5, 2);
      ctx.fill();
    }
  }

  if (propState === 'interactable') {
    const markerY = -126 + bob;
    const pulse = 0.65 + Math.sin(frameCount * 0.12) * 0.35;
    ctx.fillStyle = `rgba(250, 204, 21, ${(0.3 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, markerY, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.arc(0, markerY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, markerY, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, markerY + 0.5);
  }

  ctx.restore();
}

/**
 * Renders Phase 4 world beacons, active challenge targets (rings, crates, calibration nodes),
 * and errand world props behind the active player avatar.
 */
export function renderAreaActivitiesAndErrandsBehindPlayer(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  if (state.story.activeChase || state.story.activeScene) return;

  // 1. Errand world props (collectible receipts, noticeboards, pastry tray, delivery mat, specimens, sports kit)
  const errandProps = getAreaErrandTargetDecorations(
    state.explorationProgress,
    state.areaId
  );
  for (const item of errandProps) {
    if (item.target.x < viewLeft - 90 || item.target.x > viewRight + 90) continue;
    drawErrandProp(
      ctx,
      item.target,
      item.errand.accentColor,
      item.state,
      state.frameCount
    );
  }

  // 1b. Update 2D.3 Phase 4 persistent completed-errand world touches (strictly lineless)
  if (
    state.areaId === 'turquoises_lab' &&
    state.explorationProgress.worldFlags.errand_turquoise_samples_done &&
    855 >= viewLeft - 80 &&
    855 <= viewRight + 80
  ) {
    ctx.save();
    ctx.translate(855, 0);
    // Compact lab display stool with 3 illuminated woodland specimen jars
    ctx.fillStyle = '#334155';
    ctx.fillRect(-28, -32, 6, 32);
    ctx.fillRect(22, -32, 6, 32);
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.roundRect(-34, -38, 68, 8, 3);
    ctx.fill();
    const jarColors = ['#10B981', '#14B8A6', '#FACC15'];
    jarColors.forEach((col, idx) => {
      const jx = -20 + idx * 20;
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.roundRect(jx - 7, -60, 14, 22, 4);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(jx - 5, -54, 10, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#B45309';
      ctx.fillRect(jx - 5, -63, 10, 4);
    });
    ctx.restore();
  }

  if (
    state.areaId === 'school_grounds' &&
    state.explorationProgress.worldFlags.errand_cyan_gear_done &&
    2720 >= viewLeft - 80 &&
    2720 <= viewRight + 80
  ) {
    ctx.save();
    ctx.translate(2720, 0);
    // Cyan's neatly packed sports kit bag + two bright orange training cones
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 38, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0891B2';
    ctx.beginPath();
    ctx.roundRect(-22, -26, 44, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(-18, -22, 36, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-16, -17, 32, 3.5);
    // Training cone on right
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(35, -24);
    ctx.lineTo(42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(32, -11, 6, 3.5);
    ctx.restore();
  }

  // 1c. Gentle warm ambient shimmer for bedroom Quiet Moments (zero furniture added)
  for (const obj of state.area.interactables) {
    if (obj.actionKind !== 'quiet_moment' || !obj.quietMomentId) continue;
    if (obj.x < viewLeft - 90 || obj.x > viewRight + 90) continue;
    const seen = state.explorationProgress.seenQuietMomentIds.includes(
      obj.quietMomentId
    );
    const pulse = 0.55 + Math.sin(state.frameCount * 0.08 + obj.x * 0.01) * 0.35;
    const floatY = obj.y + 38 + Math.sin(state.frameCount * 0.06) * 4;
    ctx.save();
    ctx.fillStyle = seen
      ? `rgba(148, 163, 184, ${(0.22 * pulse).toFixed(3)})`
      : `rgba(250, 204, 21, ${(0.34 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(obj.x, floatY, seen ? 12 : 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = seen ? '#CBD5E1' : '#FEF08A';
    ctx.beginPath();
    ctx.arc(obj.x, floatY, seen ? 3.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Timed Exploration Challenge Start Beacons (shown when not actively mid-run)
  if (state.activeActivity?.status !== 'active') {
    const areaActivities = getAreaExplorationActivities(state.areaId);
    for (const def of areaActivities) {
      if (def.startX < viewLeft - 100 || def.startX > viewRight + 100) continue;
      const cleared = state.explorationProgress.completedActivityIds.includes(def.id);
      const best = state.explorationProgress.activityBestTimesMs[def.id];
      const medal = state.explorationProgress.activityMedals[def.id];
      drawActivityStartBeacon(
        ctx,
        def,
        state.frameCount,
        cleared,
        best,
        medal,
        state.nearbyActivityStartId === def.id
      );
    }
  }

  // 2b. Post-Game Living Town: Silver's Waffle Cup Sprint checkpoints (strictly lineless!)
  if (
    state.waffleSprint?.status === 'active' &&
    state.areaId === WAFFLE_CUP_SPRINT_COURSE.areaId
  ) {
    const sprint = state.waffleSprint;
    const pulseSprint = 0.65 + Math.sin(state.frameCount * 0.16) * 0.35;
    for (let i = 0; i < WAFFLE_CUP_SPRINT_COURSE.checkpoints.length; i += 1) {
      const cp = WAFFLE_CUP_SPRINT_COURSE.checkpoints[i];
      if (sprint.completedCheckpointIds.includes(cp.id)) continue;
      if (cp.x < viewLeft - 140 || cp.x > viewRight + 140) continue;
      const isNext = i === sprint.currentCheckpointIndex;
      const cy = cp.y + Math.sin(state.frameCount * 0.11 + i) * 4;
      ctx.save();
      ctx.translate(cp.x, cy);
      if (isNext) {
        ctx.fillStyle = `rgba(245, 158, 11, ${(0.28 * pulseSprint).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#14151C';
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EA580C';
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14151C';
        ctx.font = '900 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), 0, 1);

        // Crisp lineless label pill beneath active checkpoint
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        const labelText = i === WAFFLE_CUP_SPRINT_COURSE.checkpoints.length - 1 ? 'FINISH' : cp.label;
        const tw = ctx.measureText(labelText).width;
        const pillW = tw + 14;
        ctx.fillStyle = '#14151C';
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5, 36, pillW, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillText(labelText, 0, 45.5);
      } else {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#14151C';
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 3. Active Timed Challenge world targets (rings, smashable crates, calibration nodes)
  const act = state.activeActivity;
  if (!act || act.status !== 'active' || act.areaId !== state.areaId) return;
  const def = getExplorationActivityById(act.id);
  const completedSet = new Set(
    act.targets.filter((t) => t.completed).map((t) => t.id)
  );
  const nextOrdered = def.ordered
    ? getActiveOrderedTarget(def, completedSet)
    : null;
  const pulse = 0.6 + Math.sin(state.frameCount * 0.14) * 0.4;

  for (let i = 0; i < def.targets.length; i += 1) {
    const spec = def.targets[i];
    const rt = act.targets[i];
    if (!rt || rt.completed) continue;
    if (spec.x < viewLeft - 140 || spec.x > viewRight + 140) continue;

    if (def.kind === 'checkpoint_race') {
      const isNext = nextOrdered?.id === spec.id;
      const cy = spec.y - 38 + Math.sin(state.frameCount * 0.1 + i) * 4;
      ctx.save();
      ctx.translate(spec.x, cy);
      if (isNext) {
        // Outer glowing halo + crisp ring
        ctx.fillStyle = `rgba(250, 204, 21, ${(0.22 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#14151C';
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FAF6EC';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14151C';
        ctx.font = '900 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), 0, 1);
      } else {
        // Subtle translucent preview of upcoming checkpoints
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = def.accentColor;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FAF6EC';
        ctx.font = '800 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), 0, 0.5);
      }
      ctx.restore();
    } else if (def.kind === 'crate_clear') {
      ctx.save();
      ctx.translate(spec.x, spec.y);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const flash = rt.hitFlashFrames > 0;
      const cracked = rt.hp < rt.maxHp;
      ctx.fillStyle = flash ? '#FEF08A' : '#92400E';
      ctx.beginPath();
      ctx.roundRect(-26, -54, 52, 54, 5);
      ctx.fill();
      ctx.fillStyle = flash ? '#FDE047' : '#D97706';
      ctx.beginPath();
      ctx.roundRect(-21, -49, 42, 44, 3);
      ctx.fill();
      // Timber cross slats
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-21, -30, 42, 6);
      ctx.fillRect(-3, -49, 6, 44);
      // Rainbow Mart sticker
      ctx.fillStyle = '#FAF6EC';
      ctx.fillRect(-15, -44, 16, 10);
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(-13, -42, 12, 3);
      if (cracked) {
        // Bold dark crack polygon (lineless)
        ctx.fillStyle = '#14151C';
        ctx.beginPath();
        ctx.moveTo(-14, -46);
        ctx.lineTo(-4, -30);
        ctx.lineTo(-10, -18);
        ctx.lineTo(4, -6);
        ctx.lineTo(0, -18);
        ctx.lineTo(8, -32);
        ctx.lineTo(-8, -46);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (def.kind === 'relay_circuit') {
      const isNext = nextOrdered?.id === spec.id;
      ctx.save();
      ctx.translate(spec.x, spec.y);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Calibration pylon base + glowing core
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-16, -62, 32, 62, 6);
      ctx.fill();
      ctx.fillStyle = isNext ? '#0284C7' : '#475569';
      ctx.beginPath();
      ctx.roundRect(-10, -54, 20, 22, 4);
      ctx.fill();

      if (isNext) {
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.28 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(0, -43, 30, 0, Math.PI * 2);
        ctx.fill();

        // Subtle Blue Telekinetic Reach indicator when playing as Blue
        const effRange = getEffectiveSetPieceInteractRange(
          state.player.avatarId,
          { kind: 'toggle_relay', interactRange: spec.radius },
          spec.radius
        );
        if (effRange > spec.radius + 10) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
          ctx.beginPath();
          ctx.arc(0, -34, 48, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#FAF6EC';
        ctx.font = '900 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), 0, -43);
      }
      ctx.restore();
    }
  }
}

/**
 * Renders floating NPC errand status badges (? offer / ✓ turn-in) and in-world [E] prompt badges
 * cleanly in front of characters.
 */
export function renderAreaActivitiesAndErrandsForeground(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number,
  screenLeft: number,
  screenRight: number
): void {
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeDialogue ||
    state.activeEncounter?.engaged
  ) {
    return;
  }

  // 1. Floating errand quest-giver icons above Olive / Bronze / Silver
  if (state.activeActivity?.status !== 'active') {
    for (const npc of state.npcs) {
      if (npc.x < viewLeft - 60 || npc.x > viewRight + 60) continue;
      const status = getErrandStatusForNpc(
        state.explorationProgress,
        npc.id,
        state.areaId
      );
      if (!status || status.kind === 'reminder') continue;
      const bob = Math.sin(state.frameCount * 0.1 + npc.x * 0.01) * 4;
      const badgeY = npc.y - 168 + bob;

      ctx.save();
      ctx.fillStyle =
        status.kind === 'turn_in'
          ? 'rgba(34, 197, 94, 0.28)'
          : 'rgba(250, 204, 21, 0.30)';
      ctx.beginPath();
      ctx.arc(npc.x, badgeY, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#14151C';
      ctx.beginPath();
      ctx.arc(npc.x, badgeY, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = status.kind === 'turn_in' ? '#16A34A' : '#FACC15';
      ctx.beginPath();
      ctx.arc(npc.x, badgeY, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = status.kind === 'turn_in' ? '#FAF6EC' : '#14151C';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(status.kind === 'turn_in' ? '✓' : '?', npc.x, badgeY + 0.5);
      ctx.restore();
    }
  }

  // 2. World-space [E] prompt badge for nearby activity start, active challenge target, or errand prop
  const modalOpen =
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.postGameTheaterOpen ||
    state.story.journalOpen;
  if (modalOpen) return;

  if (state.nearbyActivityTargetId && state.activeActivity?.status === 'active') {
    const def = getExplorationActivityById(state.activeActivity.id);
    const spec = def.targets.find((t) => t.id === state.nearbyActivityTargetId);
    if (spec) {
      drawFloatingKeyBadge(
        ctx,
        spec.x,
        spec.y - 86,
        def.kind === 'relay_circuit' ? 'Calibrate Node' : 'Smash Crate',
        def.accentColor,
        screenLeft,
        screenRight
      );
    }
  } else if (state.nearbyErrandTargetId) {
    const item = getAreaErrandTargetDecorations(
      state.explorationProgress,
      state.areaId
    ).find((d) => d.target.id === state.nearbyErrandTargetId);
    if (item) {
      drawFloatingKeyBadge(
        ctx,
        item.target.x,
        item.target.y - 92,
        item.target.promptText,
        item.errand.accentColor,
        screenLeft,
        screenRight
      );
    }
  } else if (state.nearbyActivityStartId) {
    const def = getExplorationActivityById(state.nearbyActivityStartId);
    const cleared = state.explorationProgress.completedActivityIds.includes(def.id);
    drawFloatingKeyBadge(
      ctx,
      def.startX,
      def.startY - 102,
      cleared ? `Replay ${def.shortLabel}` : def.promptText,
      def.accentColor,
      screenLeft,
      screenRight
    );
  }
}
