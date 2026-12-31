import { renderExplorationAvatar } from '../engine/renderer';
import {
  computeViewportWorldWidth,
  EXPLORATION_PHYSICS,
  getFloorYAt,
  getTransitionFadeAlpha,
  queryAreaColliders,
} from './engine';
import {
  drawGreensBackGardenEnvironment,
  drawGreensBasementEnvironment,
  drawGreensFrontYardEnvironment,
  drawGreensGarageEnvironment,
} from './exteriorAndUtilityRenderer';
import {
  drawNpcInteractPrompt,
  renderAmbientNpcSpeechBubbles,
  renderExplorationNpcs,
} from './npcRenderer';
import {
  drawSetPieceInteractPrompt,
  renderAreaSetPieces,
  renderMultiRoutePlatforms,
} from './setPieceRenderer';
import {
  renderActiveStoryChaseWorld,
  renderChaseOffscreenIndicator,
} from './chaseRenderer';
import {
  renderAreaActivitiesAndErrandsBehindPlayer,
  renderAreaActivitiesAndErrandsForeground,
} from './activityRenderer';
import {
  renderAreaDiscoveriesBehindPlayer,
  renderAreaDiscoveriesForeground,
} from './discoveryRenderer';
import {
  renderActiveEncounterMarker,
  renderActiveEncounterProps,
} from './encounterRenderer';
import { renderActiveDynamicEvent } from './eventRenderer';
import {
  renderAct2WorldShiftOverlay,
  renderActiveStorySwitchSequence,
  renderActiveStoryWaypoint,
  renderAreaSideRelays,
  renderPreMissionStagingClues,
  renderStoryCinemaLetterbox,
  renderStoryStageActors,
} from './storyRenderer';
import { getPlayableColouriteOption } from './colourites';
import { ALL_KEEPSAKES, ALL_PLUSHIES } from './shops';
import {
  getAreaBackdropColor,
  getOutdoorAtmosphereSpec,
  getWindowLightingSpec,
  isOutdoorExplorationArea,
} from './worldTime';
import {
  drawBedroomEnvironment,
  drawDaylightWindow,
  drawDownstairsExpansion,
  drawGreensHouseUpstairsEnvironment,
} from './houseRenderer';
import {
  drawExtraBedroomEnvironment,
  drawGreensHouseThirdFloorEnvironment,
  isExtraBedroomArea,
} from './thirdFloorRenderer';
import {
  drawClassroomEnvironment,
  drawNeighbourhoodStreetEnvironment,
  drawSchoolGroundsEnvironment,
  drawSchoolHallwayEnvironment,
  isClassroomArea,
} from './phase4Renderer';
import {
  drawRainbowMartEnvironment,
  drawSandyDesertEnvironment,
  drawTheArcadeEnvironment,
  drawTownCentreEnvironment,
  drawTownHallEnvironment,
  drawTurquoisesLabEnvironment,
} from './phase5Renderer';
import {
  drawDowntownCivicBoulevardEnvironment,
  drawDowntownHospitalGroundsEnvironment,
  drawDowntownHospitalReceptionEnvironment,
  drawDowntownMarketLaneEnvironment,
  drawDowntownPoliceStationEnvironment,
  drawDowntownRooftopsEnvironment,
  drawDowntownShoppingCentreEnvironment,
} from './downtownRenderer';
import {
  drawForestCreekCrossingEnvironment,
  drawForestDeepWoodsEnvironment,
  drawForestEdgeTrailEnvironment,
  drawForestForegroundOverlay,
  drawForestHollowGrottoEnvironment,
  drawForestPineRidgeEnvironment,
  drawForestSunlitGladeEnvironment,
} from './forestRenderer';
import { computeMinimapNavigationState } from './minimapNavigation';
import {
  drawExplorationGroundWeather,
  drawExplorationWeatherForeground,
  getExplorationOutdoorWeather,
  isOutdoorWetWeather,
} from './explorationWeatherRenderer';
import { ExplorationState, SolidCollider } from './types';

const LIVING_ROOM_WIDTH = 1872;

function drawGreensLivingRoomEnvironment(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { area } = state;
  const wallW = area.wallThickness;
  const worldW = LIVING_ROOM_WIDTH;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Interior Warm Caramel-Tan Back Wall (matches `warm_room` palette)
  ctx.fillStyle = '#C99664';
  ctx.fillRect(0, -640, worldW, 640);

  // Warm ceiling crown band + molding strip
  ctx.fillStyle = '#E6CFAF';
  ctx.fillRect(0, -640, worldW, 148);
  ctx.fillStyle = '#6E4121';
  ctx.fillRect(0, -492, worldW, 8);

  // Lower wainscoting band + chair rail
  const wainscotTop = -175;
  ctx.fillStyle = '#AD7342';
  ctx.fillRect(0, wainscotTop, worldW, -wainscotTop);
  ctx.fillStyle = '#744522';
  ctx.fillRect(0, wainscotTop - 6, worldW, 10);

  // Recessed vertical wall molding panels along the wainscoting (lineless tonal inset)
  ctx.fillStyle = 'rgba(72, 39, 16, 0.14)';
  for (let px = wallW + 24; px < worldW - wallW - 140; px += 176) {
    ctx.fillRect(px, wainscotTop + 18, 140, 128);
  }

  // Baseboard molding trim along floor line
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(wallW, -16, worldW - wallW, 16);
  ctx.fillStyle = '#744522';
  ctx.fillRect(wallW, -16, worldW - wallW, 3);

  // 2. Time-of-Day Living Room Window on Back Wall (center-right above chess area)
  drawDaylightWindow(
    ctx,
    995,
    -396,
    240,
    152,
    'day',
    state.worldMinutes,
    getExplorationOutdoorWeather(state),
    state.frameCount
  );

  // 3. Entryway Side Cabinet (solid collider `entry_cabinet`: x=52, y=-118, w=82, h=118)
  ctx.save();
  ctx.fillStyle = '#7C4620';
  ctx.fillRect(52, -118, 82, 118);
  // Cabinet top overhang
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(48, -124, 90, 12);
  // Two flat tonal drawers with brass pulls
  ctx.fillStyle = '#663818';
  ctx.fillRect(62, -100, 62, 38);
  ctx.fillRect(62, -52, 62, 38);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(93, -81, 4.5, 0, Math.PI * 2);
  ctx.arc(93, -33, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Small potted plant on top of cabinet
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(78, -124);
  ctx.lineTo(108, -124);
  ctx.lineTo(104, -148);
  ctx.lineTo(82, -148);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9A3412';
  ctx.fillRect(80, -150, 26, 5);
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.ellipse(104, -152, 11, 8, 0.35, 0, Math.PI * 2);
  ctx.ellipse(82, -152, 11, 8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(93, -159, 15, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Front Door with "Green, STAY OUT!" Sign (x=190..300, y=-226..0)
  const doorHighlighted = state.nearbyInteractableId === 'front_door';
  ctx.save();
  ctx.translate(190, 0);
  if (doorHighlighted) {
    // Strictly lineless warm interactive highlight frame when player is in range
    const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.fillRect(-10, -236, 130, 8);
    ctx.fillRect(-10, -236, 8, 240);
    ctx.fillRect(112, -236, 8, 240);
    ctx.fillRect(-10, -4, 130, 8);
  }
  // Door casing
  ctx.fillStyle = '#4B2810';
  ctx.fillRect(-8, -234, 126, 234);
  // Mahogany door leaf
  ctx.fillStyle = '#6D3C1D';
  ctx.fillRect(0, -226, 110, 226);
  ctx.fillStyle = '#582F15';
  ctx.fillRect(14, -206, 82, 82);
  ctx.fillRect(14, -108, 82, 90);
  // Brass doorknob
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(90, -102, 7, 0, Math.PI * 2);
  ctx.fill();

  // Iconic taped warning sign: "Green, STAY OUT!"
  ctx.save();
  ctx.translate(55, -166);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(-38, -28, 76, 54);
  // Masking tape strip
  ctx.fillStyle = 'rgba(229, 220, 195, 0.92)';
  ctx.fillRect(-14, -33, 28, 9);
  // Hand-lettered warning text
  ctx.fillStyle = '#15803D';
  ctx.font = '800 12px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Green,', 0, -9);
  ctx.fillStyle = '#DC2626';
  ctx.font = '900 13px "Bricolage Grotesque", sans-serif';
  ctx.fillText('STAY OUT!', 0, 12);
  ctx.restore();
  ctx.restore();

  // Small entryway welcome mat right in front of the door
  ctx.save();
  ctx.fillStyle = '#9A5B2C';
  ctx.fillRect(198, -4, 94, 10);
  ctx.fillStyle = '#7C4620';
  ctx.fillRect(204, -2, 82, 6);
  ctx.restore();

  // 5. Framed "HOUSE RULES" Wall Sign (above living-room sofa)
  ctx.save();
  ctx.translate(730, -284);
  ctx.fillStyle = '#4B2810';
  ctx.fillRect(-82, -62, 164, 124);
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(-74, -54, 148, 108);
  ctx.fillStyle = '#EFE6D5';
  ctx.fillRect(-68, -48, 136, 96);
  ctx.fillStyle = '#FAF6EC';
  ctx.fillRect(-64, -44, 128, 88);
  ctx.fillStyle = '#B91C1C';
  ctx.font = '900 14.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOUSE RULES', 0, -29);
  ctx.fillStyle = '#C99664';
  ctx.fillRect(-54, -22, 108, 2);
  ctx.fillStyle = '#2A1609';
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('1. NO CRASHOUTS', -54, -4);
  ctx.fillText('2. NO POWER STEAL', -54, 14);
  ctx.fillText('3. KEEP IT CLEAN', -54, 32);
  ctx.restore();

  // 6. Cozy Living-Room Couch (aligned with `living_sofa_seat`: x=618..842, top=-58)
  ctx.save();
  ctx.translate(604, 0);
  // Wooden feet
  ctx.fillStyle = '#3B200E';
  ctx.fillRect(14, -14, 16, 14);
  ctx.fillRect(222, -14, 16, 14);
  // Backrest cushions
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.roundRect(14, -110, 224, 66, 12);
  ctx.fill();
  // Soft tonal cushion dividers
  ctx.fillStyle = '#7C2D12';
  ctx.fillRect(88, -108, 4, 54);
  ctx.fillRect(162, -108, 4, 54);
  // Seat cushion (top sits cleanly at y = -58)
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.roundRect(14, -58, 224, 28, 8);
  ctx.fill();
  // Lower sofa base
  ctx.fillStyle = '#7C2D12';
  ctx.fillRect(14, -32, 224, 20);
  // Rolled armrests
  ctx.fillStyle = '#9A3412';
  ctx.beginPath();
  ctx.roundRect(0, -82, 24, 70, 9);
  ctx.roundRect(228, -82, 24, 70, 9);
  ctx.fill();
  ctx.fillStyle = '#C2410C';
  ctx.beginPath();
  ctx.roundRect(4, -80, 16, 10, 5);
  ctx.roundRect(232, -80, 16, 10, 5);
  ctx.fill();
  ctx.restore();

  // 6b. Update 2D.3 Phase 3 — Three-Tier Keepsake & Plushie Shelf (centred at x = 922)
  ctx.save();
  ctx.translate(922, 0);
  if (state.nearbyInteractableId === 'greens_keepsake_shelf') {
    const pulse = 0.24 + Math.sin(state.frameCount * 0.12) * 0.12;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(-68, -196, 136, 146, 12);
    ctx.fill();
  }
  // Soft wall shadow behind oak shelf frame
  ctx.fillStyle = 'rgba(42, 22, 9, 0.16)';
  ctx.beginPath();
  ctx.roundRect(-58, -184, 122, 132, 8);
  ctx.fill();
  // Warm oak outer backing & recessed walnut interior
  ctx.fillStyle = '#7C431C';
  ctx.beginPath();
  ctx.roundRect(-62, -188, 124, 132, 8);
  ctx.fill();
  ctx.fillStyle = '#5B3014';
  ctx.beginPath();
  ctx.roundRect(-55, -172, 110, 110, 5);
  ctx.fill();
  // Brass top header strip
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(-34, -184, 68, 9, 3);
  ctx.fill();
  // Three oak shelf tiers (y = -139, -102, -65)
  const shelfYs = [-139, -102, -65];
  for (const sy of shelfYs) {
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(-58, sy, 116, 7);
    ctx.fillStyle = '#C07D48';
    ctx.fillRect(-58, sy, 116, 2.5);
  }
  const ownedKeepsakes = new Set(state.explorationProgress.ownedKeepsakeIds);
  const ownedPlushies = new Set(state.explorationProgress.ownedPlushieIds);
  // Tier 1: first 5 keepsakes (x = -42 .. +42)
  const tier1 = ALL_KEEPSAKES.slice(0, 5);
  tier1.forEach((item, idx) => {
    const ix = -42 + idx * 21;
    if (!ownedKeepsakes.has(item.id)) {
      ctx.fillStyle = 'rgba(255, 248, 231, 0.14)';
      ctx.beginPath();
      ctx.arc(ix, -145, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = item.accentColor;
    ctx.beginPath();
    ctx.roundRect(ix - 7, -157, 14, 18, 3);
    ctx.fill();
    ctx.fillStyle = item.secondaryColor;
    ctx.fillRect(ix - 5, -153, 10, 5);
  });
  // Tier 2: remaining 4 keepsakes (x = -36 .. +36)
  const tier2 = ALL_KEEPSAKES.slice(5, 9);
  tier2.forEach((item, idx) => {
    const ix = -36 + idx * 24;
    if (!ownedKeepsakes.has(item.id)) {
      ctx.fillStyle = 'rgba(255, 248, 231, 0.14)';
      ctx.beginPath();
      ctx.arc(ix, -108, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = item.accentColor;
    ctx.beginPath();
    ctx.roundRect(ix - 8, -121, 16, 19, 4);
    ctx.fill();
    ctx.fillStyle = item.secondaryColor;
    ctx.beginPath();
    ctx.arc(ix, -113, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  // Tier 3: 6 Colourite plushies (x = -45 .. +45)
  ALL_PLUSHIES.forEach((plush, idx) => {
    const ix = -45 + idx * 18;
    if (!ownedPlushies.has(plush.id)) {
      ctx.fillStyle = 'rgba(255, 248, 231, 0.14)';
      ctx.beginPath();
      ctx.arc(ix, -71, 2.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Cute lineless plushie body + round head
    ctx.fillStyle = plush.color;
    ctx.beginPath();
    ctx.roundRect(ix - 5.5, -77, 11, 12, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ix, -81.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Subtle dark eyes (or gold eyes on Black plushie)
    ctx.fillStyle = plush.fighterId === 'black' ? '#FACC15' : '#14151C';
    ctx.beginPath();
    ctx.arc(ix - 2, -82, 1.1, 0, Math.PI * 2);
    ctx.arc(ix + 2, -82, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 7. Solid Wooden Chess Table (`chess_table`: x=1030, y=-78, w=170, h=78)
  ctx.save();
  ctx.translate(1030, 0);
  ctx.fillStyle = '#74401C';
  // Sturdy table legs
  ctx.fillRect(12, -64, 16, 64);
  ctx.fillRect(142, -64, 16, 64);
  // Cross brace
  ctx.fillStyle = '#5E3214';
  ctx.fillRect(28, -28, 114, 10);
  // Tabletop flush with y = -78
  ctx.fillStyle = '#9B5B2C';
  ctx.fillRect(0, -78, 170, 18);
  ctx.fillStyle = '#B4703E';
  ctx.fillRect(0, -78, 170, 5);

  // Checkered Chessboard resting on tabletop
  ctx.save();
  ctx.translate(29, -78);
  ctx.fillStyle = '#3B200E';
  ctx.fillRect(-4, -10, 112, 10);
  const sqW = 13;
  for (let c = 0; c < 8; c++) {
    ctx.fillStyle = c % 2 === 0 ? '#FAF6EC' : '#18181B';
    ctx.fillRect(c * sqW, -8, sqW, 6);
  }
  // Crisp flat cartoon chess pieces
  const pieces: [number, boolean, number][] = [
    [14, true, 16],
    [34, true, 12],
    [62, false, 18],
    [88, false, 13],
  ];
  for (const [px, isLight, ph] of pieces) {
    ctx.save();
    ctx.translate(px, -10);
    ctx.fillStyle = isLight ? '#FAF6EC' : '#27272A';
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.lineTo(-2.5, -ph + 4);
    ctx.lineTo(2.5, -ph + 4);
    ctx.lineTo(4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -ph + 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();

  // 8. Solid Wooden Staircase & Upper Landing (x=1410..1872, 6 steps + landing)
  ctx.save();
  const sx = 1410;
  const stepCount = 6;
  const stepW = 52;
  const stepH = 26;
  const landingX = sx + stepCount * stepW; // 1722
  const landingY = -(stepCount + 1) * stepH; // -182
  const landingW = 150; // Exact Phase 1 upper landing width (1722..1872)

  // Upstairs hallway doorway silhouette on upper landing wall
  if (state.nearbyInteractableId === 'stairs_to_upstairs') {
    const pulse = 0.55 + Math.sin(state.frameCount * 0.12) * 0.22;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.fillRect(landingX + 25, landingY - 187, 104, 7);
    ctx.fillRect(landingX + 25, landingY - 187, 7, 190);
    ctx.fillRect(landingX + 122, landingY - 187, 7, 190);
    ctx.fillRect(landingX + 25, landingY - 4, 104, 7);
  }
  ctx.fillStyle = '#4B2810';
  ctx.fillRect(landingX + 34, landingY - 178, 86, 178);
  ctx.fillStyle = '#1E1410';
  ctx.fillRect(landingX + 44, landingY - 168, 66, 168);

  // Staircase solid body + landing base
  ctx.fillStyle = '#7C4620';
  ctx.beginPath();
  ctx.moveTo(sx, 0);
  for (let i = 0; i < stepCount; i++) {
    ctx.lineTo(sx + i * stepW, -(i + 1) * stepH);
    ctx.lineTo(sx + (i + 1) * stepW, -(i + 1) * stepH);
  }
  ctx.lineTo(landingX, landingY);
  ctx.lineTo(landingX + landingW, landingY);
  ctx.lineTo(landingX + landingW, 0);
  ctx.closePath();
  ctx.fill();

  // Under-stair closet recessed panel detailing
  ctx.fillStyle = '#663818';
  ctx.fillRect(sx + 166, -78, 120, 68);
  ctx.fillStyle = '#74401C';
  ctx.fillRect(sx + 174, -70, 104, 52);

  // Lighter wooden step treads + landing top
  ctx.fillStyle = '#B5743E';
  for (let i = 0; i < stepCount; i++) {
    ctx.fillRect(sx + i * stepW - 2, -(i + 1) * stepH, stepW + 4, 9);
  }
  ctx.fillRect(landingX - 2, landingY, landingW + 2, 10);

  // Wooden balusters + angled handrail (behind player so Green stays crisp on stairs)
  ctx.fillStyle = '#4B2810';
  for (let i = 0; i < stepCount; i++) {
    const bx = sx + i * stepW + 22;
    const by = -(i + 1) * stepH;
    ctx.fillRect(bx, by - 72, 5, 72);
  }
  ctx.strokeStyle = '#5D3318';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(sx + 8, -stepH - 68);
  ctx.lineTo(landingX + 6, landingY - 66);
  ctx.stroke();

  // Newel post at bottom of stairs
  ctx.fillStyle = '#5D3318';
  ctx.fillRect(sx + 2, -104, 16, 104);
  ctx.fillStyle = '#7C4620';
  ctx.fillRect(sx, -110, 20, 8);
  ctx.restore();

  // 9. Rich Brown Hardwood Floor for Living Room segment (x = -320..1872)
  ctx.fillStyle = '#6D4221';
  ctx.fillRect(-320, 0, worldW + 320, 320);
  ctx.fillStyle = '#573318';
  ctx.fillRect(-320, 42, worldW + 320, 280);
  // Subtle wood plank spacing ticks
  ctx.fillStyle = 'rgba(30, 16, 8, 0.16)';
  for (let x = 0; x <= worldW; x += 72) {
    ctx.fillRect(x, 0, 2, x % 144 === 0 ? 42 : 24);
  }

  ctx.restore();
}

const shadowQueryScratch: SolidCollider[] = [];

function findShadowSurfaceY(state: ExplorationState): number {
  const { player, area } = state;
  let surfaceY = getFloorYAt(area, player.x);
  const halfW = player.width * 0.5;
  const pLeft = player.x - halfW + 2;
  const pRight = player.x + halfW - 2;

  const candidates = queryAreaColliders(
    state,
    pLeft,
    pRight,
    Math.min(player.y - 6, surfaceY - 6),
    Math.max(player.y + 4, surfaceY + 4),
    shadowQueryScratch
  );
  for (let i = 0; i < candidates.length; i += 1) {
    const solid = candidates[i];
    if (pRight > solid.x && pLeft < solid.x + solid.width) {
      if (player.y <= solid.y + 4 && solid.y < surfaceY) {
        surfaceY = solid.y;
      }
    }
  }
  return surfaceY;
}

function drawExplorationMovementCues(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { player, frameCount } = state;

  // Subtle mid-air double jump lineless puff discs (Update 2D.9 C1: zero strokes)
  if (player.doubleJumpCueFrames > 0) {
    const progress =
      1 - player.doubleJumpCueFrames / EXPLORATION_PHYSICS.doubleJumpCueFrames;
    const alpha = Math.max(0, (1 - progress) * 0.56);
    const rx = 18 + progress * 34;
    const ry = 5 + progress * 8;
    const accentCol = getPlayableColouriteOption(player.avatarId).color;

    ctx.save();
    ctx.fillStyle = `rgba(250, 246, 236, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(player.doubleJumpCueX, player.doubleJumpCueY - 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = accentCol === '#F8FAFC' ? '#38BDF8' : accentCol;
    ctx.beginPath();
    ctx.ellipse(
      player.doubleJumpCueX,
      player.doubleJumpCueY - 3,
      rx * 0.72,
      ry * 0.66,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Subtle grounded sprint foot puffs behind trailing heel (cyan water splashes in outdoor rain/storm!)
  if (player.grounded && player.sprintBlend > 0.35 && Math.abs(player.vx) > 4.6) {
    const wet = isOutdoorWetWeather(state);
    const puffPhase = (frameCount % 12) / 12;
    const alpha = (1 - puffPhase) * (wet ? 0.62 : 0.42) * player.sprintBlend;
    const px = player.x - player.facing * (18 + puffPhase * 22);
    const py = player.y - 5 - puffPhase * (wet ? 13 : 8);
    ctx.save();
    if (wet) {
      ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, py, 3.6, 5.4 * (1 - puffPhase * 0.35), -player.facing * 0.35, 0, Math.PI * 2);
      ctx.ellipse(px - player.facing * 7, py + 4, 2.8, 3.8, -player.facing * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(56, 189, 248, ${(alpha * 0.7).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px + player.facing * 4, py + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const rad = 5 + puffPhase * 5;
      ctx.fillStyle = `rgba(250, 246, 236, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp cyan landing splash burst when touching down in outdoor rain/storm
  if (player.grounded && player.landingSquashFrames > 1 && isOutdoorWetWeather(state)) {
    const t = 1 - player.landingSquashFrames / 7;
    const alpha = Math.max(0, (1 - t) * 0.68);
    ctx.save();
    ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
    for (const dir of [-1, 1] as const) {
      const sx = player.x + dir * (12 + t * 24);
      const sy = player.y - 4 - Math.sin(t * Math.PI) * 14;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4.2 * (1 - t * 0.3), 2.6, dir * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(56, 189, 248, ${(alpha * 0.65).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 1, 18 + t * 18, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawExplorationAvatar(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState
): void {
  const { player } = state;
  const isMoving = player.grounded && player.moveBlend > 0.04;
  const actionState: 'idle' | 'walk' | 'jump' | 'fall' = !player.grounded
    ? player.vy < 0
      ? 'jump'
      : 'fall'
    : isMoving
      ? 'walk'
      : 'idle';

  let squashX = 1;
  let squashY = 1;
  if (player.landingSquashFrames > 0) {
    const t = player.landingSquashFrames / 7;
    squashX = 1 + t * 0.055;
    squashY = 1 - t * 0.045;
  } else if (player.doubleJumpCueFrames > 9) {
    // Crisp pop stretch right on mid-air double jump impulse
    const t = (player.doubleJumpCueFrames - 9) / 7;
    squashX = 1 - t * 0.1;
    squashY = 1 + t * 0.11;
  } else if (!player.grounded && player.vy < -5) {
    const stretch = Math.min(1, (-player.vy - 5) / 7);
    squashX = 1 - stretch * 0.045;
    squashY = 1 + stretch * 0.045;
  }

  drawExplorationMovementCues(ctx, state);

  // Update 2D.9 (B1): Subtle lineless turnaround skid puff (cyan splash when outdoors in rain/storm!)
  if (player.grounded && (player.turnaroundFrames ?? 0) > 2) {
    const wet = isOutdoorWetWeather(state);
    const tf = (player.turnaroundFrames ?? 0) / 8;
    const skidDir = player.turnaroundDir ?? player.facing;
    ctx.save();
    ctx.globalAlpha = tf * (wet ? 0.54 : 0.34);
    ctx.fillStyle = wet ? '#7DD3FC' : '#E5DEC9';
    ctx.beginPath();
    ctx.ellipse(
      player.x - skidDir * (14 + (1 - tf) * 14),
      player.y - 5 - (1 - tf) * (wet ? 8 : 4),
      9 + (1 - tf) * 8,
      4.5 + (1 - tf) * 2.5,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Brief crisp lineless swap aura cue when switching playable Colourite (Update 2D.9 C1)
  if (player.swapCueFrames > 0) {
    const t = 1 - player.swapCueFrames / 18;
    const swapCol = getPlayableColouriteOption(player.avatarId).color;
    ctx.save();
    ctx.fillStyle = swapCol === '#F8FAFC' ? '#38BDF8' : swapCol;
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.24);
    ctx.beginPath();
    ctx.ellipse(
      player.x,
      player.y - 72,
      28 + t * 40,
      64 + t * 24,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.22);
    ctx.beginPath();
    ctx.ellipse(
      player.x,
      player.y - 72,
      16 + t * 24,
      44 + t * 14,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  const nudge = player.nudgeAction;
  const nudgeActive = Boolean(nudge && nudge.activeFrames > 0);
  if (nudgeActive && nudge) {
    const progress = 1 - nudge.activeFrames / Math.max(1, nudge.totalFrames);
    if (progress < 0.35) {
      const t = progress / 0.35;
      squashX = 1 + t * 0.09;
      squashY = 1 - t * 0.06;
    } else {
      const t = (progress - 0.35) / 0.65;
      squashX = 1 + (1 - t) * 0.05;
      squashY = 1 - (1 - t) * 0.035;
    }
  }

  const turnaroundLean =
    player.grounded && (player.turnaroundFrames ?? 0) > 0
      ? ((player.turnaroundFrames ?? 0) / 8) * (player.turnaroundDir === player.facing ? -1 : 1)
      : 0;

  renderExplorationAvatar(ctx, {
    id: player.avatarId,
    scale: player.scale,
    x: player.x,
    y: player.y,
    vx: player.vx,
    vy: player.vy,
    facing: player.facing,
    grounded: player.grounded,
    actionState,
    walkCycle: player.walkCycle,
    moveSpeedRatio: player.moveBlend,
    sprintBlend: player.sprintBlend,
    doubleJumpCueFrames: player.doubleJumpCueFrames,
    expression: player.expression,
    turnaroundLean,
    squashX,
    squashY,
    frameCount: state.frameCount,
    shadowSurfaceY: findShadowSurfaceY(state),
    actionOverlayPose: nudgeActive && nudge ? nudge.pose : undefined,
    actionOverlayProgress:
      nudgeActive && nudge
        ? 1 - nudge.activeFrames / Math.max(1, nudge.totalFrames)
        : undefined,
  });

  // Update 2D.6: Strictly lineless flat-fill comic slapstick pop puff (zero outlines, zero strokes)
  // Update 2D.9 (D3): Also renders a strictly lineless tapered air-whoosh swoosh on whiffed nudges.
  if (nudge && nudge.impactPuffFrames > 0) {
    if (nudge.connectedNpcId !== null) {
      const t = 1 - nudge.impactPuffFrames / 14;
      const alpha = Math.max(0, (1 - t) * 0.92);
      const outerR = 12 + t * 18;
      const innerR = outerR * 0.48;
      const cx = nudge.impactPuffX;
      const cy = nudge.impactPuffY - t * 8;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 6-point flat star pop
      ctx.fillStyle = nudge.impactPuffColor;
      ctx.beginPath();
      for (let i = 0; i < 12; i += 1) {
        const angle = (i * Math.PI) / 6 + t * 0.35;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Inner warm cream centre puff
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(3, innerR * (1 - t * 0.35)), 0, Math.PI * 2);
      ctx.fill();

      // Three tiny outward comic dust dots
      ctx.fillStyle = '#FAF6EC';
      for (let d = 0; d < 3; d += 1) {
        const ang = -0.6 + d * 2.1 + t * 0.25;
        const dist = 10 + t * 22;
        const rad = Math.max(1.5, 4.2 * (1 - t));
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    } else {
      // Whiff air-whoosh: crisp tapered crescent speed-wisps + 2 trailing puffs
      const t = 1 - nudge.impactPuffFrames / 10;
      const alpha = Math.max(0, (1 - t) * 0.68);
      const dir = player.facing;
      const cx = nudge.impactPuffX + dir * (t * 14);
      const cy = nudge.impactPuffY - t * 4;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir, 1);
      ctx.globalAlpha = alpha;

      // Primary curved air-crescent (lineless filled arc)
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.moveTo(-10, -14);
      ctx.quadraticCurveTo(10 + t * 6, -2, -8, 13);
      ctx.quadraticCurveTo(3 + t * 4, -1, -10, -14);
      ctx.closePath();
      ctx.fill();

      // Secondary outer tint wisp
      ctx.fillStyle = nudge.impactPuffColor;
      ctx.globalAlpha = alpha * 0.45;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.quadraticCurveTo(16 + t * 8, -2, -2, 16);
      ctx.quadraticCurveTo(11 + t * 5, -1, -4, -18);
      ctx.closePath();
      ctx.fill();

      // Two tiny trailing air puffs
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = '#FAF6EC';
      ctx.beginPath();
      ctx.arc(-14 - t * 6, -6, Math.max(1.2, 3.2 * (1 - t)), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-12 - t * 8, 7, Math.max(1, 2.4 * (1 - t)), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}

export function renderExploration(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  width: number,
  height: number
): void {
  ctx.save();

  const outdoorWeather = getExplorationOutdoorWeather(state);
  // Fill viewport outer background using time+weather-aware sky zenith for outdoors (prevents legacy
  // daytime sky strips at high elevations or tall/wide aspect ratios) and authored room color indoors.
  ctx.fillStyle = getAreaBackdropColor(
    state.areaId,
    state.area.backdropColor,
    state.worldMinutes,
    outdoorWeather
  );
  ctx.fillRect(0, 0, width, height);

  const { scale, visibleWorldWidth } = computeViewportWorldWidth(
    width,
    height,
    state.camera.zoom
  );
  const floorScreenY = height * 0.8;
  const screenLeft = state.camera.x - visibleWorldWidth * 0.5;
  const screenRight = state.camera.x + visibleWorldWidth * 0.5;
  const viewLeft = screenLeft - 120;
  const viewRight = screenRight + 120;
  const viewTop = state.camera.y - floorScreenY / scale - 180;
  const viewBottom = state.camera.y + (height - floorScreenY) / scale + 180;

  const shakeX = state.story.activeScene?.cameraShakeX ?? 0;
  const shakeY = state.story.activeScene?.cameraShakeY ?? 0;
  ctx.translate(width * 0.5, floorScreenY);
  ctx.scale(scale, scale);
  ctx.translate(-state.camera.x + shakeX, -state.camera.y + shakeY);

  // 1. Render current area environment (with horizontal frustum culling for 60fps smoothness)
  if (state.area.theme === 'greens_living_room') {
    if (viewLeft < LIVING_ROOM_WIDTH + 60) {
      drawGreensLivingRoomEnvironment(ctx, state);
    }
    if (viewRight > LIVING_ROOM_WIDTH - 60) {
      drawDownstairsExpansion(ctx, state, viewLeft, viewRight);
    }
  } else if (state.area.theme === 'greens_house_upstairs') {
    drawGreensHouseUpstairsEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'greens_house_third_floor') {
    drawGreensHouseThirdFloorEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'greens_front_yard') {
    drawGreensFrontYardEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'greens_back_garden') {
    drawGreensBackGardenEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'greens_basement') {
    drawGreensBasementEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'greens_garage') {
    drawGreensGarageEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'neighbourhood_street') {
    drawNeighbourhoodStreetEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'school_grounds') {
    drawSchoolGroundsEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'school_hallway') {
    drawSchoolHallwayEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'town_centre') {
    drawTownCentreEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'rainbow_mart') {
    drawRainbowMartEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'the_arcade') {
    drawTheArcadeEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'town_hall') {
    drawTownHallEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'sandy_desert') {
    drawSandyDesertEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'turquoises_lab') {
    drawTurquoisesLabEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_edge_trail') {
    drawForestEdgeTrailEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_creek_crossing') {
    drawForestCreekCrossingEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_deep_woods') {
    drawForestDeepWoodsEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_hollow_grotto') {
    drawForestHollowGrottoEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_sunlit_glade') {
    drawForestSunlitGladeEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'forest_pine_ridge') {
    drawForestPineRidgeEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_shopping_centre') {
    drawDowntownShoppingCentreEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_civic_boulevard') {
    drawDowntownCivicBoulevardEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_police_station') {
    drawDowntownPoliceStationEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_hospital_grounds') {
    drawDowntownHospitalGroundsEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_hospital_reception') {
    drawDowntownHospitalReceptionEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_market_lane') {
    drawDowntownMarketLaneEnvironment(ctx, state, viewLeft, viewRight);
  } else if (state.area.theme === 'downtown_rooftops') {
    drawDowntownRooftopsEnvironment(ctx, state, viewLeft, viewRight);
  } else if (isClassroomArea(state.area.theme)) {
    drawClassroomEnvironment(ctx, state);
  } else if (isExtraBedroomArea(state.area.theme)) {
    drawExtraBedroomEnvironment(ctx, state);
  } else {
    drawBedroomEnvironment(ctx, state);
  }

  // 1a-ii. Render lineless world props for optional Update 2D.5 Phase 1 rest spots
  for (const inter of state.area.interactables) {
    if (inter.actionKind !== 'rest_spot') continue;
    if (inter.x < viewLeft - 140 || inter.x > viewRight + 140) continue;
    const baseY = inter.anchorY ?? getFloorYAt(state.area, inter.x);
    if (
      inter.id === 'rest_town_plaza_bench' ||
      inter.id === 'rest_school_bench' ||
      inter.id === 'rest_greens_dining' ||
      inter.id === 'rest_hospital_bench'
    ) {
      ctx.save();
      ctx.translate(inter.x, baseY);
      // Soft ground contact shadow
      ctx.fillStyle = 'rgba(20, 21, 28, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 64, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cast-iron legs (lineless flat fills)
      ctx.fillStyle = '#334155';
      ctx.fillRect(-46, -42, 8, 42);
      ctx.fillRect(38, -42, 8, 42);
      // Warm timber backrest & seat slats
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.roundRect(-54, -56, 108, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(-56, -34, 112, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-52, -33, 104, 3);
      ctx.restore();
    } else if (inter.id === 'rest_glade_log') {
      ctx.save();
      ctx.translate(inter.x, baseY);
      // Ground shadow
      ctx.fillStyle = 'rgba(20, 21, 28, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 66, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fallen silver-birch log (lineless flat tonal bands)
      ctx.fillStyle = '#D6D3D1';
      ctx.beginPath();
      ctx.roundRect(-58, -32, 116, 30, 14);
      ctx.fill();
      ctx.fillStyle = '#F5F5F4';
      ctx.beginPath();
      ctx.roundRect(-52, -30, 104, 12, 8);
      ctx.fill();
      // Birch bark dashes & mossy patch
      ctx.fillStyle = '#57534E';
      ctx.fillRect(-34, -22, 16, 4);
      ctx.fillRect(6, -16, 20, 4);
      ctx.fillRect(-10, -25, 12, 3);
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(-26, -30, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(22, -29, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 1b. Render Phase 1 multi-route chase-lane platforms & interactive world set pieces
  renderMultiRoutePlatforms(ctx, state, viewLeft, viewRight);
  renderAreaSetPieces(ctx, state, viewLeft, viewRight);

  // 1c. Update 2D.5 Phase 3 — Strictly lineless Dynamic Neighbourhood Event props (behind actors)
  renderActiveDynamicEvent(ctx, state, 0, false);

  // 1d. Live Free Roam outdoor ground weather (rain puddles + ripples, low fog mist, sand drift) — strictly no-op indoors
  drawExplorationGroundWeather(ctx, state, viewLeft, viewRight);

  // 2. Render living area Colourite NPCs behind the active player avatar
  renderExplorationNpcs(ctx, state, viewLeft, viewRight);

  // 2b. Render Act II ambient world shifts, Turquoise's Stabiliser Relays, Phase 4 Activities/Errands & active random encounter props
  renderAct2WorldShiftOverlay(ctx, state, viewLeft, viewRight);
  if (!state.story.activeChase) {
    renderAreaSideRelays(ctx, state, viewLeft, viewRight);
    renderAreaActivitiesAndErrandsBehindPlayer(ctx, state, viewLeft, viewRight);
    renderAreaDiscoveriesBehindPlayer(ctx, state, viewLeft, viewRight);
    renderActiveEncounterProps(ctx, state, viewLeft, viewRight);

    // 2c. Render pre-mission staging clues, active switch sequence panels & Story Mission waypoint beacon (behind player)
    renderPreMissionStagingClues(ctx, state, viewLeft, viewRight);
    renderActiveStorySwitchSequence(ctx, state, viewLeft, viewRight);
    renderActiveStoryWaypoint(ctx, state, viewLeft, viewRight);
  }

  // 3. Render exploration avatar (or staged Story Theater cast when a story scene is playing!)
  const playerStagedInStory = Boolean(
    state.story.activeScene?.actors.some((a) => a.id === state.player.avatarId) ||
      state.story.activeScene?.scene.hidePlayerAvatar
  );
  if (state.story.activeChase) {
    renderActiveStoryChaseWorld(ctx, state, viewLeft, viewRight);
  }
  if (!playerStagedInStory) {
    drawExplorationAvatar(ctx, state);
  }
  if (state.story.activeScene) {
    renderStoryStageActors(ctx, state);
  }

  // 3b. Render subtle lineless foreground woodland framing (Deep Woods, Root Hollow, Birch Glade & Pine Ridge)
  if (
    state.area.theme === 'forest_deep_woods' ||
    state.area.theme === 'forest_hollow_grotto' ||
    state.area.theme === 'forest_sunlit_glade' ||
    state.area.theme === 'forest_pine_ridge'
  ) {
    drawForestForegroundOverlay(ctx, state, viewLeft, viewRight);
  }

  // 3b-ii. Update 2D.9 (C2) — Crisp Time-of-Day Grounding Veil + Live Outdoor Weather Foreground
  // Because skies, stars, crescent moon, lit windows, and streetlamps now render directly in the
  // environment pass behind actors, keep the foreground tint over characters super light so
  // Colourite flat colours stay bold, vibrant, and readable even at midnight.
  if (isOutdoorExplorationArea(state.areaId)) {
    const atmo = getOutdoorAtmosphereSpec(state.worldMinutes);
    const veilAlpha = Math.min(0.11, atmo.ambientTintAlpha * 0.45);
    if (veilAlpha > 0.005) {
      const veilTopY = Math.min(state.area.ceilingY - 120, viewTop);
      const veilH = Math.max(state.area.worldHeight + 420, viewBottom - veilTopY);
      ctx.save();
      ctx.globalAlpha = veilAlpha;
      ctx.fillStyle = atmo.ambientTintColor;
      ctx.fillRect(viewLeft - 160, veilTopY, viewRight - viewLeft + 320, veilH);
      ctx.restore();
    }

    // Slanted rain streaks, drifting fog bands, or sandstorm wind streaks (strictly outdoor only)
    drawExplorationWeatherForeground(ctx, state, viewLeft, viewRight, viewTop, viewBottom);
  } else {
    // Keep fluorescent/cool-lit & subterranean interiors cool-lit at night instead of amber-tinted
    const isCoolLitInterior =
      state.areaId === 'turquoises_lab' ||
      state.areaId === 'forest_hollow_grotto' ||
      state.areaId === 'rainbow_mart' ||
      state.areaId === 'the_arcade' ||
      state.areaId === 'downtown_police_station' ||
      state.areaId === 'downtown_hospital_reception';
    const indoorLight = getWindowLightingSpec(state.worldMinutes, outdoorWeather);
    if (indoorLight.interiorWarmTintAlpha > 0.005) {
      const veilTopY = Math.min(state.area.ceilingY - 120, viewTop);
      const veilH = Math.max(state.area.worldHeight + 420, viewBottom - veilTopY);
      ctx.save();
      ctx.globalAlpha = isCoolLitInterior
        ? Math.min(0.045, indoorLight.interiorWarmTintAlpha * 0.48)
        : indoorLight.interiorWarmTintAlpha;
      ctx.fillStyle = isCoolLitInterior ? '#38BDF8' : '#F59E0B';
      ctx.fillRect(viewLeft - 160, veilTopY, viewRight - viewLeft + 320, veilH);
      ctx.restore();
    }
  }

  // 3c. Render world-space "!" encounter pulse marker, NPC errand markers & Phase 4 [E] badges cleanly in front of characters
  renderActiveEncounterMarker(ctx, state, viewLeft, viewRight);
  renderAreaActivitiesAndErrandsForeground(
    ctx,
    state,
    viewLeft,
    viewRight,
    screenLeft,
    screenRight
  );
  renderAreaDiscoveriesForeground(
    ctx,
    state,
    viewLeft,
    viewRight,
    screenLeft,
    screenRight
  );

  // 3c-ii. Update 2D.5 Phase 2 — Strictly lineless ambient NPC conversation bubbles
  renderAmbientNpcSpeechBubbles(ctx, state, viewLeft, viewRight);

  // 3d. Update 2D.4 — In-world Wayfinder Breadcrumb Trail, Jump/Drop Cues & Target Beacon (strictly lineless)
  const navComputed =
    (state.activeWayfinderTarget || state.activeDestinationLocationId) &&
    !state.story.activeScene &&
    !state.story.activeChase
      ? computeMinimapNavigationState(state)
      : null;

  if (
    navComputed &&
    navComputed.summary?.status === 'routing' &&
    navComputed.targetPoint
  ) {
    // 3d-i. Animated lineless floor/platform breadcrumbs & jump/drop arcs along calculated waypoints
    if (navComputed.waypoints.length >= 2) {
      ctx.save();
      const phase = (state.frameCount * 0.08) % (Math.PI * 2);
      let cumulativeDist = 0;

      for (let i = 1; i < navComputed.waypoints.length; i += 1) {
        const a = navComputed.waypoints[i - 1];
        const b = navComputed.waypoints[i];
        const segMinX = Math.min(a.x, b.x);
        const segMaxX = Math.max(a.x, b.x);
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);

        if (segMaxX < viewLeft - 90 || segMinX > viewRight + 90) {
          cumulativeDist += segLen;
          continue;
        }

        if (b.maneuver === 'jump') {
          // Lineless parabolic jump dots + upward climb chevron at takeoff
          const dotCount = 5;
          const climb = Math.max(0, a.y - b.y);
          const apexY = Math.min(a.y, b.y) - Math.min(72, 28 + climb * 0.28);
          for (let d = 1; d <= dotCount; d += 1) {
            const t = d / (dotCount + 1);
            const inv = 1 - t;
            const dx = a.x + (b.x - a.x) * t;
            const dy = inv * inv * a.y + 2 * inv * t * apexY + t * t * b.y - 16;
            const pulse = 0.55 + 0.45 * Math.sin(phase * 1.4 - d * 0.75);
            ctx.fillStyle = `rgba(20, 21, 28, ${(0.35 * pulse).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(dx + 1.5, dy + 2, 5.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(56, 189, 248, ${(0.88 * pulse).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(dx, dy, 4.4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Upward jump-up chevron above takeoff spot
          const liftBob = Math.sin(state.frameCount * 0.14) * 3.5;
          const jx = a.x;
          const jy = a.y - 28 + liftBob;
          if (Math.hypot(jx - state.player.x, a.y - state.player.y) > 36) {
            ctx.fillStyle = 'rgba(20, 21, 28, 0.55)';
            ctx.beginPath();
            ctx.moveTo(jx, jy - 10);
            ctx.lineTo(jx + 11, jy + 3);
            ctx.lineTo(jx + 5, jy + 3);
            ctx.lineTo(jx, jy - 3);
            ctx.lineTo(jx - 5, jy + 3);
            ctx.lineTo(jx - 11, jy + 3);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.moveTo(jx, jy - 12);
            ctx.lineTo(jx + 10, jy + 1);
            ctx.lineTo(jx + 4.5, jy + 1);
            ctx.lineTo(jx, jy - 5);
            ctx.lineTo(jx - 4.5, jy + 1);
            ctx.lineTo(jx - 10, jy + 1);
            ctx.closePath();
            ctx.fill();
          }
        } else if (b.maneuver === 'drop') {
          // Soft amber drop-down chevron & guiding dots
          const dropBob = Math.sin(state.frameCount * 0.14) * 3.5;
          const dx = a.x + (b.x - a.x) * 0.28;
          const dy = a.y - 16 + dropBob;
          ctx.fillStyle = 'rgba(20, 21, 28, 0.5)';
          ctx.beginPath();
          ctx.moveTo(dx, dy + 12);
          ctx.lineTo(dx + 10, dy - 1);
          ctx.lineTo(dx - 10, dy - 1);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FB923C';
          ctx.beginPath();
          ctx.moveTo(dx, dy + 10);
          ctx.lineTo(dx + 9, dy - 2);
          ctx.lineTo(dx - 9, dy - 2);
          ctx.closePath();
          ctx.fill();
        } else if (segLen >= 28) {
          // Walk/surface breadcrumb chevrons spaced cleanly every ~96px along the floor/platform
          const spacing = 96;
          const dirX = b.x >= a.x ? 1 : -1;
          const angle = Math.atan2(b.y - a.y, b.x - a.x);
          const steps = Math.max(1, Math.floor(segLen / spacing));
          for (let s = 1; s <= steps; s += 1) {
            const t = s / (steps + 1);
            const cx = a.x + (b.x - a.x) * t;
            const cy = a.y + (b.y - a.y) * t - 10;
            // Keep immediate player feet area uncluttered
            if (Math.hypot(cx - state.player.x, cy - state.player.y) < 58) continue;
            if (cx < viewLeft - 40 || cx > viewRight + 40) continue;

            const wave =
              0.46 +
              0.44 * Math.sin(phase * 1.3 - (cumulativeDist + segLen * t) * 0.018);

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            // Soft ink shadow silhouette (lineless fill)
            ctx.fillStyle = `rgba(20, 21, 28, ${(0.42 * wave).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(10, 2);
            ctx.lineTo(-4, -8);
            ctx.lineTo(-9, -8);
            ctx.lineTo(4, 2);
            ctx.lineTo(-9, 12);
            ctx.lineTo(-4, 12);
            ctx.closePath();
            ctx.fill();

            // Bright golden directional chevron
            ctx.fillStyle = `rgba(250, 204, 21, ${(0.9 * wave).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(-5, -9);
            ctx.lineTo(-9, -9);
            ctx.lineTo(3, 0);
            ctx.lineTo(-9, 9);
            ctx.lineTo(-5, 9);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            void dirX;
          }
        }
        cumulativeDist += segLen;
      }
      ctx.restore();
    }

    // 3d-ii. Pulsing Target Beacon when destination exit / local point is on-screen
    // (strictly mutually exclusive with section 4c's off-screen directional edge guide)
    const tx = navComputed.targetPoint.x;
    const ty = navComputed.targetPoint.y;
    if (tx >= screenLeft + 36 && tx <= screenRight - 36) {
      const bob = Math.sin(state.frameCount * 0.1) * 5;
      const pulse = 0.65 + Math.sin(state.frameCount * 0.12) * 0.25;
      const beaconY = ty - 186 + bob;
      const tagText =
        navComputed.summary.hopCount <= 1
          ? navComputed.summary.destinationShortName
          : `${navComputed.summary.nextAreaName ?? navComputed.summary.nextExitLabel ?? 'Next Exit'} (${navComputed.summary.hopCount} areas)`;

      ctx.save();
      // Subtle translucent vertical light column anchoring the target doorway/point
      ctx.fillStyle = `rgba(250, 204, 21, ${(0.12 * pulse).toFixed(3)})`;
      ctx.fillRect(tx - 16, ty - 168, 32, 168);

      // Pulsing amber diamond beacon (lineless)
      ctx.fillStyle = `rgba(245, 158, 11, ${(0.28 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tx, beaconY, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#14151C';
      ctx.beginPath();
      ctx.moveTo(tx, beaconY - 15);
      ctx.lineTo(tx + 14, beaconY);
      ctx.lineTo(tx, beaconY + 15);
      ctx.lineTo(tx - 14, beaconY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(tx, beaconY - 11);
      ctx.lineTo(tx + 10, beaconY);
      ctx.lineTo(tx, beaconY + 11);
      ctx.lineTo(tx - 10, beaconY);
      ctx.closePath();
      ctx.fill();

      // Downward chevron cue beneath diamond
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(tx - 7, beaconY + 20);
      ctx.lineTo(tx + 7, beaconY + 20);
      ctx.lineTo(tx, beaconY + 29);
      ctx.closePath();
      ctx.fill();

      // Compact destination pill above the diamond
      ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(tagText).width;
      const pillW = tw + 22;
      const pillH = 24;
      const pillX = Math.max(
        screenLeft + 16,
        Math.min(screenRight - pillW - 16, tx - pillW * 0.5)
      );
      const pillY = beaconY - 46;
      ctx.fillStyle = '#14151C';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 7);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
      ctx.restore();
    }
  }

  // 4. Render world-space interaction prompt above nearby NPC, set piece, or interactable (muted during active chases)
  if (
    !state.transition &&
    !state.activeDialogue &&
    !state.characterSwitcherOpen &&
    !state.fastTravelOpen &&
    !state.worldMapOpen &&
    !state.policeCaseBoardOpen &&
    !state.arcadeHighScoreBoardOpen &&
    state.activeShopId === null &&
    !state.clawMachineOpen &&
    !state.keepsakeShelfOpen &&
    !state.activeEncounter?.engaged &&
    !state.story.activeScene &&
    !state.story.activeChase &&
    !state.story.journalOpen
  ) {
    if (state.story.nearbyStoryWaypointId || state.story.nearbySideRelayId) {
      // Story waypoint and Stabiliser Relay render their own crisp [E] badge cleanly in-world
    } else if (state.nearbyEncounterId) {
      // Encounter marker already displays the [E] action badge cleanly above the event
    } else if (state.nearbyNpcId) {
      const nearbyNpc = state.npcs.find((n) => n.id === state.nearbyNpcId);
      if (nearbyNpc) {
        drawNpcInteractPrompt(ctx, nearbyNpc, state.frameCount, state.player);
      }
    } else if (state.nearbySetPieceId) {
      drawSetPieceInteractPrompt(ctx, state);
    }
    // Note (Update 2D.9 C5): World interactables highlight in-world via drawHighlightFrame
    // while the clickable DOM [data-testid="exploration-interact-prompt"] renders the single
    // [E] label cleanly at bottom-center without duplicating the prompt over doorways/props.
  }

  ctx.restore();

  // 4b. Subtle Story Theater cinema letterbox bars & chase offscreen pointer (screen space)
  renderStoryCinemaLetterbox(ctx, state, width, height);
  renderChaseOffscreenIndicator(ctx, state, width, height, screenLeft, screenRight);

  // 4c. Update 2D.4 — Screen-edge Wayfinder directional guide when target exit/point is off-screen
  if (
    navComputed &&
    navComputed.summary?.status === 'routing' &&
    navComputed.targetPoint &&
    !state.worldMapOpen &&
    !state.policeCaseBoardOpen &&
    !state.arcadeHighScoreBoardOpen &&
    state.activeShopId === null &&
    !state.clawMachineOpen &&
    !state.keepsakeShelfOpen &&
    !state.characterSwitcherOpen &&
    !state.fastTravelOpen &&
    !state.story.journalOpen &&
    !state.activeDialogue &&
    !state.activeEncounter?.engaged
  ) {
    const tx = navComputed.targetPoint.x;
    const isTargetOffLeft = tx < screenLeft + 36;
    const isTargetOffRight = tx > screenRight - 36;
    if (isTargetOffLeft || isTargetOffRight) {
      // Point toward the immediate next calculated waypoint direction (so backtracking to stairs/mezzanines points accurately!)
      const guideX = navComputed.nextWaypoint ? navComputed.nextWaypoint.x : tx;
      const pointLeft =
        Math.abs(guideX - state.player.x) > 30
          ? guideX < state.player.x
          : isTargetOffLeft;
      const pathPx = navComputed.summary.distancePx ?? Math.abs(tx - state.player.x);
      const distMeters = Math.max(1, Math.round(pathPx / 28));
      const maneuverPrefix =
        navComputed.summary.nextManeuver === 'jump'
          ? '▲ '
          : navComputed.summary.nextManeuver === 'drop'
            ? '▼ '
            : '';
      const targetLabel =
        navComputed.summary.nextAreaName ??
        navComputed.summary.nextExitLabel ??
        navComputed.summary.destinationShortName;
      const nextText = `${maneuverPrefix}${targetLabel} · ${distMeters}m`;
      const cy = Math.round(height * 0.52);

      ctx.save();
      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      const labelW = ctx.measureText(nextText).width;
      const boxW = labelW + 38;
      const boxH = 34;
      const boxX = pointLeft ? 16 : width - boxW - 16;
      const boxY = cy - boxH * 0.5;

      // Hard ink shadow + crisp amber-accented dark route card (lineless fill)
      ctx.fillStyle = '#14151C';
      ctx.beginPath();
      ctx.roundRect(boxX + 3, boxY + 3, boxW, boxH, 9);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 9);
      ctx.fill();

      ctx.fillStyle =
        navComputed.summary.nextManeuver === 'jump'
          ? '#38BDF8'
          : navComputed.summary.nextManeuver === 'drop'
            ? '#FB923C'
            : '#FACC15';
      ctx.beginPath();
      if (pointLeft) {
        ctx.moveTo(boxX + 10, cy);
        ctx.lineTo(boxX + 20, cy - 6);
        ctx.lineTo(boxX + 20, cy + 6);
      } else {
        ctx.moveTo(boxX + boxW - 10, cy);
        ctx.lineTo(boxX + boxW - 20, cy - 6);
        ctx.lineTo(boxX + boxW - 20, cy + 6);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.textAlign = pointLeft ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        nextText,
        pointLeft ? boxX + 28 : boxX + boxW - 28,
        cy + 0.5
      );
      ctx.restore();
    }
  }

  // 5. Smooth area transition fade overlay (screen space)
  const fadeAlpha = getTransitionFadeAlpha(state);
  if (fadeAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(20, 21, 28, ${fadeAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
