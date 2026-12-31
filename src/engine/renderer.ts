import {
  createFighter,
  createMatchState,
  getActiveHitbox,
  getHurtbox,
  getMovePhaseLabel,
  PARTICLE_POOL_SIZE,
  PROP_PICKUP_RANGE_X,
  PROP_PICKUP_RANGE_Y,
} from './combat';
import { FIGHTERS } from './fighters';
import { getMatchupIntro, IntroAnimKey } from './intros';
import { ASSIST_MOVES } from './tagTeam';
import {
  CutsceneActorRenderState,
  CutsceneEnvRenderState,
  CutsceneFxKind,
  CutscenePopupVisual,
  CutsceneRuntimeState,
} from './cutscene';
import { evaluateBlendedCutsceneRig } from './cutscenePoses';
import {
  drawArenaWeatherForeground,
  drawArenaWeatherWorldLayer,
  drawDynamicOutdoorSky,
  drawExtendedArenaBackdrop,
  drawExtendedArenaDeck,
  drawExtendedArenaWorldProps,
  drawIndoorAtmosphereOverlay,
  drawTimeAwareWindowPane,
} from './arenaWeatherRenderer';
import {
  ActiveAssistEntity,
  ArenaTheme,
  FighterId,
  FighterState,
  ImpactBurstEffect,
  MatchState,
  ProjectileEntity,
  SlashArcEffect,
  StagePropEntity,
  SurfaceDecal,
} from './types';

type ImpactFrameMode = 'none' | 'dark_invert' | 'light_invert' | 'heavy_snap';

function getImpactFrameMode(state: MatchState): ImpactFrameMode {
  if (state.impactFlashFrames <= 0) return 'none';
  if (state.impactFlashWeight === 'ko' || state.impactFlashWeight === 'ex') {
    if (state.impactFlashFrames >= 3) return 'dark_invert';
    if (state.impactFlashFrames === 2) return 'light_invert';
    return 'heavy_snap';
  }
  if (state.impactFlashWeight === 'heavy') {
    return state.impactFlashFrames >= 2 ? 'light_invert' : 'heavy_snap';
  }
  return 'none';
}

export function renderMatch(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number
): void {
  ctx.save();

  const impactMode = getImpactFrameMode(state);
  const superFlashActive = state.superFlashFrames > 0 && impactMode === 'none';

  // 1. Arena Backdrop (4 Distinct COLOURS Show Stages — or stark Impact Frame contrast sheet!)
  if (impactMode === 'dark_invert') {
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, width, height);
  } else if (impactMode === 'light_invert') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else {
    drawArenaBackdrop(ctx, state, width, height);
    // Subtle dramatic stage flash pulse on KOs & EX finishers (stays behind fighters for max readability!)
    if (state.stageFlashFrames > 0) {
      const pulseAlpha = Math.min(0.26, (state.stageFlashFrames / 16) * 0.24);
      ctx.save();
      ctx.fillStyle =
        state.roundPhase === 'ko_freeze'
          ? `rgba(220, 38, 38, ${pulseAlpha})`
          : `rgba(255, 250, 220, ${pulseAlpha * 0.85})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // Compute dynamic fighting camera transform (Hit-Zoom Punch-In + Dutch Angle Tilt + Knockback Lead)
  const baseScale = Math.min(width / 1220, height / 690);
  const scale = baseScale * state.camera.zoom;
  const groundScreenY = height * 0.78;
  const camPivotX = width * 0.5 + state.camera.shakeX;
  const camPivotY = groundScreenY + state.camera.shakeY;

  const worldToScreen = (wx: number, wy: number) => {
    const dx = (wx - state.camera.x) * scale;
    const dy = (wy - state.camera.y - 95) * scale;
    const cos = Math.cos(state.camera.tilt);
    const sin = Math.sin(state.camera.tilt);
    return {
      x: camPivotX + dx * cos - dy * sin,
      y: camPivotY + dx * sin + dy * cos,
    };
  };

  ctx.save();
  ctx.translate(camPivotX, camPivotY);
  if (Math.abs(state.camera.tilt) > 0.0005) {
    ctx.rotate(state.camera.tilt);
  }
  ctx.scale(scale, scale);
  ctx.translate(-state.camera.x, -state.camera.y - 95);

  // 2. World-space Midground Stage Props (doors, windows, tables, lockers, brick wall, fence)
  if (impactMode === 'none') {
    drawArenaWorldProps(ctx, state);
  }

  // 3. Clear, Readable Fighting Floor & Boundary Markers (themed per COLOURS stage!)
  drawArenaDeck(ctx, state, impactMode);

  // 3b. Outdoor world-space weather accents (puddle ripples on rain/storm, low ground mist on fog)
  if (impactMode === 'none') {
    drawArenaWeatherWorldLayer(ctx, state);
  }

  // 4. Persistent fading ground & wall crack decals from heavy slams & wall bounces!
  drawDecals(ctx, state.decals, impactMode);

  // 5. Platforms (if Platformed Arena)
  drawPlatforms(ctx, state, impactMode);

  // 6. EX / Angry Green Dark-Flash Cut-In backdrop behind fighters!
  if (superFlashActive) {
    drawSuperFlashWorldBackdrop(ctx, state);
  }

  // 7. High-contrast radial impact rays behind fighters during Impact Frame!
  if (impactMode !== 'none') {
    drawImpactFrameRays(ctx, state, impactMode);
  }

  // 8. Ghost afterimages (Hollow Knight dash / Red teleport)
  if (impactMode === 'none') {
    for (const img of state.afterimages) {
      const alpha = Math.max(0, (1 - img.age / img.maxAge) * 0.44);
      drawAfterimage(ctx, img.x, img.y, img.facing, img.color, img.hollowHead, img.heightScale, alpha);
    }
  }

  // 9. Contact shadows on floor / platform
  if (impactMode === 'none') {
    for (const f of state.fighters) {
      drawShadow(ctx, f, state);
    }
  }

  // 9b. Grounded interactive COLOURS stage props (with pickup highlight when near!)
  if (impactMode === 'none') {
    drawStageProps(ctx, state, 'grounded');
  }

  // 10. Fighters (Authentic COLOURS proportions, asymmetric expressive faces, smear frames, tumble, victory!)
  const drawOrder: [0 | 1, 0 | 1] = superFlashActive && state.superFlashSlot === 0 ? [1, 0] : [0, 1];
  for (const slot of drawOrder) {
    drawFighter(ctx, state.fighters[slot], state, impactMode, superFlashActive);
  }

  // 10b. Active 2v2 Tag-Team Assist Partners dashing in for their signature move
  if (state.activeAssists.length > 0) {
    for (const assist of state.activeAssists) {
      drawAssistPartner(ctx, assist, state, impactMode, superFlashActive);
    }
  }

  // 11. Sweeping hand-drawn slash arcs
  for (const slash of state.slashes) {
    drawSlashArc(ctx, slash, impactMode);
  }

  // 12. Projectiles (Jail-Orb, Telekinetic Wave, Shockwave, Red's Power Steal)
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, state.frameCount);
  }

  // 12b. Thrown interactive COLOURS stage props (spinning with parry-rally trails!)
  drawStageProps(ctx, state, 'thrown');

  // 13. Jagged Hand-Drawn Comic/Anime Impact Bursts & Directional Contact Needles!
  for (const burst of state.impactBursts) {
    drawImpactBurst(ctx, burst, impactMode);
  }

  // 14. Pooled particles (sparks, dust puffs, rings, soul motes, rage embers)
  drawParticles(ctx, state);

  // 15. Hitbox / Hurtbox Debug Visualizer ('H' key)
  if (state.showHitboxes) {
    drawHitboxOverlay(ctx, state);
  }

  // 16. Floating Combat Callouts (PARRY!, POGO!, SNARED!, COUNTER!, ANGRY GREEN!, EX!)
  for (const c of state.callouts) {
    const progress = c.age / c.maxAge;
    const alpha = progress < 0.7 ? 1 : Math.max(0, (1 - progress) / 0.3);
    const popScale = progress < 0.16 ? 0.65 + (progress / 0.16) * 0.48 : 1.05;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale * popScale, c.scale * popScale);
    ctx.font = '800 19px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  }

  ctx.restore();

  // 16b. Screen-space outdoor weather foreground (rain streaks, sandstorm wind/motes, subtle fog veil)
  if (impactMode === 'none') {
    drawArenaWeatherForeground(ctx, state, width, height);
  }

  // 17. Subtle high-contrast impact flash vignette on final frame of heavy/ex snap
  if (impactMode === 'heavy_snap') {
    ctx.save();
    ctx.fillStyle =
      state.impactFlashWeight === 'ko'
        ? 'rgba(239, 68, 68, 0.22)'
        : state.impactFlashWeight === 'ex'
        ? 'rgba(245, 158, 11, 0.18)'
        : 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 17b. Colour-Rush Slow-Mo Reflex vignette & flowing time-dilation rim!
  if (state.reflexSlowMoSlot !== -1 && impactMode === 'none') {
    drawReflexSlowMoOverlay(ctx, state, width, height);
  }

  // 17c. Round 1 Pre-Fight Intro paired dialogue bubbles & skip prompt!
  if (state.roundPhase === 'intro' && state.introDialogueActive && impactMode === 'none') {
    drawMatchupIntroOverlay(ctx, state, width, height, worldToScreen);
  }

  // 18. Dramatic KO Finish manga speed lines focused on impact point + bold comic K.O.! stamp
  if (state.roundPhase === 'ko_freeze') {
    const focusScreen = worldToScreen(state.camera.finishFocusX, state.camera.finishFocusY);
    drawFinishOverlay(ctx, state, width, height, focusScreen.x, focusScreen.y);
  }

  // 19. Frame-Data Technical Inspector Bar when Hitbox Mode ('H') is enabled
  if (state.showHitboxes) {
    drawFrameDataStrip(ctx, state, width, height);
  }

  ctx.restore();
}

/* ============================================================================
 * 4 DISTINCT COLOURS-STYLE ARENAS (Bold Color Blocks, Clean Props, Crisp Floor)
 * ============================================================================ */

function drawArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number
): void {
  const theme: ArenaTheme = state.arenaTheme;
  const parX = -state.camera.x * 0.14;
  const isNight = state.arenaTimeOfDay === 'night';
  const isDusk = state.arenaTimeOfDay === 'dusk';

  ctx.save();

  if (drawExtendedArenaBackdrop(ctx, state, width, height, parX)) {
    ctx.restore();
    return;
  }

  if (theme === 'warm_room') {
    // WARM BROWN ROOM: Bold warm caramel-tan wall blocks, ceiling trim, wainscot band
    ctx.fillStyle = '#C99664';
    ctx.fillRect(0, 0, width, height);

    // Subtle warm ceiling crown band
    ctx.fillStyle = '#E6CFAF';
    ctx.fillRect(0, 0, width, height * 0.08);
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(0, height * 0.08, width, 6);

    // Warm lower wainscoting band
    const wainscotY = height * 0.56;
    ctx.fillStyle = '#AD7342';
    ctx.fillRect(0, wainscotY, width, height - wainscotY);
    ctx.fillStyle = '#744522';
    ctx.fillRect(0, wainscotY - 5, width, 9);

    // Clean vertical wall molding panel lines (subtle parallax)
    ctx.strokeStyle = 'rgba(72, 39, 16, 0.18)';
    ctx.lineWidth = 3;
    const panelStep = 180;
    const offsetX = ((parX % panelStep) + panelStep) % panelStep;
    for (let x = offsetX - panelStep; x < width + panelStep; x += panelStep) {
      ctx.strokeRect(x + 18, wainscotY + 16, panelStep - 36, height * 0.19);
    }
    drawIndoorAtmosphereOverlay(ctx, width, height, state);
  } else if (theme === 'school_hallway') {
    // SCHOOL HALLWAY & CLASSROOM: Cool slate/blue-grey walls, flickering fluorescent ceiling lights, maroon trim
    ctx.fillStyle = '#C5D0DB';
    ctx.fillRect(0, 0, width, height);

    // Compute electrical light flicker factor when big hits/EX/KOs rattle the hallway!
    const flickerActive = state.lightFlickerFrames > 0;
    const flickerPhase = state.lightFlickerFrames;
    const lightDim =
      flickerActive &&
      (flickerPhase % 5 === 1 || flickerPhase % 7 === 2 || flickerPhase === 15);
    const lightSurge = flickerActive && flickerPhase % 4 === 0;

    // Cool classroom ceiling strip + overhead fluorescent light fixtures
    ctx.fillStyle = '#E6ECF2';
    ctx.fillRect(0, 0, width, height * 0.08);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, height * 0.08, width, 5);
    for (let i = -1; i <= 4; i++) {
      const lx = i * 310 + (((parX * 0.8) % 310) + 310) % 310;
      const fixtureOff = lightDim && (i + flickerPhase) % 2 === 0;

      // Soft downward fluorescent cone (subtle so fighters always pop!)
      if (!fixtureOff) {
        const coneGrad = ctx.createLinearGradient(lx + 64, height * 0.055, lx + 64, height * 0.52);
        coneGrad.addColorStop(0, lightSurge ? 'rgba(255, 253, 224, 0.34)' : 'rgba(255, 255, 245, 0.16)');
        coneGrad.addColorStop(1, 'rgba(255, 255, 245, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lx + 10, height * 0.055);
        ctx.lineTo(lx + 118, height * 0.055);
        ctx.lineTo(lx + 178, height * 0.52);
        ctx.lineTo(lx - 50, height * 0.52);
        ctx.closePath();
        ctx.fill();
      }

      // Fixture housing & glowing tube
      ctx.fillStyle = fixtureOff ? '#94A3B8' : lightSurge ? '#FFFBEB' : '#FFFFFF';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.fillRect(lx, height * 0.028, 128, 17);
      // Center ballast line
      ctx.strokeStyle = fixtureOff ? '#64748B' : '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx + 8, height * 0.028 + 8.5);
      ctx.lineTo(lx + 120, height * 0.028 + 8.5);
      ctx.stroke();

      // Tiny electrical spark glint during heavy flicker!
      if (flickerActive && !fixtureOff && (i + flickerPhase) % 3 === 0) {
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx + 96, height * 0.028 + 18);
        ctx.lineTo(lx + 104, height * 0.028 + 26);
        ctx.moveTo(lx + 106, height * 0.028 + 18);
        ctx.lineTo(lx + 94, height * 0.028 + 25);
        ctx.stroke();
      }
    }

    // Lower hallway dado band (cool muted blue-slate + iconic maroon school stripe)
    const dadoY = height * 0.54;
    ctx.fillStyle = '#99A8B8';
    ctx.fillRect(0, dadoY, width, height - dadoY);
    ctx.fillStyle = '#7B2435';
    ctx.fillRect(0, dadoY - 4, width, 10);

    // Subtle flicker dim overlay across hallway walls (never obscures fighters!)
    if (lightDim) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(0, 0, width, height);
    }
  } else if (theme === 'brick_yard') {
    // BRICK YARD & FENCE: Dynamic time-of-day & weather comic sky
    drawDynamicOutdoorSky(ctx, width, height, state, parX);
  } else if (theme === 'sandy_desert') {
    // SANDY DESERT: Dynamic sky, terracotta mesas & rolling golden/moonlit dunes
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    // Distant warm-terracotta flat-top mesas
    const horizonY = height * 0.73;
    ctx.fillStyle = isNight ? '#4A5173' : isDusk ? '#B8624D' : '#D98E5C';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const mShift = parX * 0.22;
    ctx.lineTo(width * 0.08 + mShift, horizonY - 96);
    ctx.lineTo(width * 0.24 + mShift, horizonY - 96);
    ctx.lineTo(width * 0.3 + mShift, horizonY - 46);
    ctx.lineTo(width * 0.52 + mShift, horizonY - 52);
    ctx.lineTo(width * 0.59 + mShift, horizonY - 118);
    ctx.lineTo(width * 0.78 + mShift, horizonY - 118);
    ctx.lineTo(width * 0.86 + mShift, horizonY - 44);
    ctx.lineTo(width + 80, horizonY - 40);
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Mid-distance golden dunes
    ctx.fillStyle = isNight ? '#696A85' : isDusk ? '#D48758' : '#E8B668';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= width + 80; x += 64) {
      const dune = Math.sin((x - parX * 0.42) * 0.0036 + 0.6) * 28;
      ctx.lineTo(x, horizonY - 38 + dune);
    }
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Foreground warm dune ridge
    ctx.fillStyle = isNight ? '#575B75' : isDusk ? '#BE7348' : '#DAA14E';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    for (let x = 0; x <= width + 80; x += 64) {
      const dune = Math.cos((x - parX * 0.62) * 0.0044) * 18;
      ctx.lineTo(x, horizonY - 12 + dune);
    }
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'turquoises_lab') {
    // TURQUOISE'S LAB: Clean cool steel-teal laboratory interior with reactive overhead energy strips
    ctx.fillStyle = '#9BB5BC';
    ctx.fillRect(0, 0, width, height);

    const labSurge = state.lightFlickerFrames > 0;
    const surgePulse = labSurge && state.lightFlickerFrames % 4 < 2;

    // Upper ceiling soffit & overhead turquoise light tubes
    ctx.fillStyle = '#C7D9DE';
    ctx.fillRect(0, 0, width, height * 0.09);
    ctx.fillStyle = '#476570';
    ctx.fillRect(0, height * 0.09, width, 6);

    for (let i = -1; i <= 4; i++) {
      const lx = i * 300 + (((parX * 0.7) % 300) + 300) % 300;
      ctx.fillStyle = surgePulse ? '#A855F7' : '#00F08A';
      ctx.fillRect(lx, height * 0.032, 134, 12);
      const cone = ctx.createLinearGradient(lx + 67, height * 0.045, lx + 67, height * 0.5);
      cone.addColorStop(
        0,
        surgePulse ? 'rgba(168, 85, 247, 0.24)' : 'rgba(0, 240, 138, 0.14)'
      );
      cone.addColorStop(1, 'rgba(0, 240, 138, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx + 8, height * 0.045);
      ctx.lineTo(lx + 126, height * 0.045);
      ctx.lineTo(lx + 180, height * 0.5);
      ctx.lineTo(lx - 46, height * 0.5);
      ctx.closePath();
      ctx.fill();
    }

    // Recessed architectural lab wall panels (mid-tone so both Black & White pop cleanly)
    const dadoY = height * 0.54;
    ctx.fillStyle = '#7E9CA5';
    ctx.fillRect(0, dadoY, width, height - dadoY);
    ctx.fillStyle = surgePulse ? '#9333EA' : '#0D9488';
    ctx.fillRect(0, dadoY - 4, width, 8);

    ctx.strokeStyle = 'rgba(20, 44, 52, 0.18)';
    ctx.lineWidth = 3;
    const panelW = 190;
    const offsetX = ((parX % panelW) + panelW) % panelW;
    for (let x = offsetX - panelW; x < width + panelW; x += panelW) {
      ctx.strokeRect(x + 18, height * 0.15, panelW - 36, height * 0.32);
    }
    drawIndoorAtmosphereOverlay(ctx, width, height, state);
  } else if (theme === 'the_arcade') {
    // THE ARCADE: Balanced lavender-indigo hall (mid-light value preserves both Black & White readability!)
    ctx.fillStyle = '#6A719C';
    ctx.fillRect(0, 0, width, height);

    const neonPulse = state.lightFlickerFrames > 0;
    const neonHot = neonPulse && state.lightFlickerFrames % 4 < 2;

    // Ceiling cornice & reactive neon accent ribbon
    ctx.fillStyle = '#4B517A';
    ctx.fillRect(0, 0, width, height * 0.1);
    ctx.fillStyle = neonHot ? '#FACC15' : '#38BDF8';
    ctx.fillRect(0, height * 0.1, width, 6);
    ctx.fillStyle = neonHot ? '#EC4899' : '#C084FC';
    ctx.fillRect(0, height * 0.1 + 8, width, 4);

    // Subtle geometric retro wall diamonds (low-contrast flat vector)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    const step = 140;
    const shiftX = ((parX * 0.6) % step + step) % step;
    for (let x = shiftX - step; x < width + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 70, height * 0.22);
      ctx.lineTo(x + 98, height * 0.31);
      ctx.lineTo(x + 70, height * 0.4);
      ctx.lineTo(x + 42, height * 0.31);
      ctx.closePath();
      ctx.fill();
    }

    // Lower arcade wainscot strip
    const lowerY = height * 0.56;
    ctx.fillStyle = '#585F89';
    ctx.fillRect(0, lowerY, width, height - lowerY);
    ctx.fillStyle = neonHot ? '#38BDF8' : '#A855F7';
    ctx.fillRect(0, lowerY - 4, width, 7);
    drawIndoorAtmosphereOverlay(ctx, width, height, state);
  } else if (theme === 'town_centre') {
    // TOWN CENTRE: Dynamic time-of-day & weather civic plaza sky + pastel/dusk/night skyline silhouettes
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    // Distant flat-vector civic skyline rooftops
    const baseY = height * 0.74;
    const sOff = parX * 0.3;
    ctx.fillStyle = isNight ? '#2B3E5E' : isDusk ? '#6F6388' : '#A7BED3';
    ctx.fillRect(width * 0.04 + sOff, baseY - 120, 150, 140);
    ctx.fillRect(width * 0.22 + sOff, baseY - 92, 130, 112);
    ctx.fillRect(width * 0.42 + sOff, baseY - 148, 92, 168); // distant clock tower
    ctx.fillRect(width * 0.62 + sOff, baseY - 104, 165, 124);
    ctx.fillRect(width * 0.84 + sOff, baseY - 126, 145, 146);
    // Clock face silhouette (warm glow at dusk/night)
    ctx.fillStyle = isNight || isDusk ? '#FEF08A' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(width * 0.42 + sOff + 46, baseY - 114, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // BRIGHT SKY & GRASS: Dynamic time-of-day & weather sky + distant layered hills!
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    // Distant layered hills (3 clean depth bands extending cleanly past viewport edges)
    const hillY = height * 0.74;
    // Far blue-green hills
    ctx.fillStyle = isNight ? '#2B4C66' : isDusk ? '#5E8A6E' : '#8FE096';
    ctx.beginPath();
    ctx.moveTo(0, hillY);
    for (let x = 0; x <= width + 80; x += 60) {
      const w = Math.sin((x - parX * 0.25) * 0.0032) * 42 + Math.cos((x - parX * 0.15) * 0.006) * 16;
      ctx.lineTo(x, hillY - 94 + w);
    }
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Mid meadow hills
    ctx.fillStyle = isNight ? '#224457' : isDusk ? '#487A5B' : '#6BD46E';
    ctx.beginPath();
    ctx.moveTo(0, hillY);
    for (let x = 0; x <= width + 80; x += 60) {
      const w = Math.sin((x - parX * 0.45) * 0.0041 + 1.2) * 30 + Math.cos((x - parX * 0.25) * 0.008) * 12;
      ctx.lineTo(x, hillY - 56 + w);
    }
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Foreground rolling foliage ridge
    ctx.fillStyle = isNight ? '#1D3C4B' : isDusk ? '#3A6B4C' : '#4CC252';
    ctx.beginPath();
    ctx.moveTo(0, hillY + 8);
    for (let x = 0; x <= width + 80; x += 60) {
      const w = Math.cos((x - parX * 0.68) * 0.0048) * 20;
      ctx.lineTo(x, hillY - 22 + w);
    }
    ctx.lineTo(width + 80, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawCartoonCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.arc(26, -8, 30, 0, Math.PI * 2);
  ctx.arc(58, -2, 25, 0, Math.PI * 2);
  ctx.arc(78, 8, 18, 0, Math.PI * 2);
  ctx.arc(-18, 8, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, 4, 96, 21);
  ctx.restore();
}

function drawArenaWorldProps(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  cutsceneEnv?: CutsceneEnvRenderState
): void {
  const theme = state.arenaTheme;
  const hw = state.arenaHalfWidth;

  // Stage impact rattle & hop response driven by heavy slams, wall-bounces, EX, and KOs!
  const rattle = state.stageRattleFrames > 0 ? state.stageRattlePower : 0;
  const rattleWave = rattle > 0 ? Math.sin(state.frameCount * 1.9) * rattle : 0;
  const hopY = rattle > 0 ? -Math.abs(Math.sin(state.frameCount * 1.35)) * rattle * 7.5 : 0;
  const rattleRot = rattle > 0 ? Math.sin(state.frameCount * 1.6) * rattle * 0.045 : 0;

  // Cutscene-only interactive environment channels (zero effect on live combat!)
  const csDoorL = cutsceneEnv?.doorSlamLeft ?? 0;
  const csDoorR = cutsceneEnv?.doorSlamRight ?? 0;
  const csRulesTilt = cutsceneEnv?.houseRulesTilt ?? 0;
  const csCouchBounce = cutsceneEnv?.couchBounce ?? 0;
  const csChessRattle = cutsceneEnv?.chessRattle ?? 0;
  const csLockerRattle = cutsceneEnv?.lockerRattle ?? 0;
  const csDeskHop = cutsceneEnv?.deskHop ?? 0;
  const csTkBooks = cutsceneEnv?.tkTextbooks ?? 0;
  const csFenceRattle = cutsceneEnv?.fenceRattle ?? 0;
  const csWindGust = cutsceneEnv?.windGust ?? 0;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (drawExtendedArenaWorldProps(ctx, state)) {
    ctx.restore();
    return;
  }

  if (theme === 'warm_room') {
    // 1. Left Mahogany "Green, STAY OUT!" Door (swings open on cutscene slam & rattles on impacts!)
    ctx.save();
    ctx.translate(-468 + rattleWave * 2.2 + (csDoorL > 0 ? Math.sin(state.frameCount * 2.4) * csDoorL * 3.5 : 0), 0);
    // Dark interior hallway revealed when door slams open in cutscenes
    if (csDoorL > 0.02) {
      ctx.fillStyle = '#1E1410';
      ctx.fillRect(0, -226, 110, 226);
      ctx.strokeStyle = '#2A1609';
      ctx.lineWidth = 4;
      ctx.scale(Math.max(0.42, 1 - csDoorL * 0.52), 1);
    }
    ctx.fillStyle = '#5D3318';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 4;
    ctx.fillRect(0, -226, 110, 226);
    ctx.strokeStyle = '#874D24';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, -206, 82, 82);
    ctx.strokeRect(14, -108, 82, 90);
    // Brass doorknob
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(90, -102, 7, 0, Math.PI * 2);
    ctx.fill();

    // Iconic taped paper warning sign: "Green, STAY OUT!"
    ctx.save();
    ctx.translate(55, -166);
    ctx.rotate(-0.04 + rattleRot * 1.3 + csDoorL * 0.14);
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.6;
    ctx.fillRect(-38, -28, 76, 54);
    // Masking tape strips
    ctx.fillStyle = 'rgba(229, 220, 195, 0.9)';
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

    // 2. Framed "HOUSE RULES" Wall Sign (tilts/swings when room shakes or pointed at in cutscenes!)
    ctx.save();
    ctx.translate(-225, -242);
    ctx.rotate(rattleRot * 1.6 + csRulesTilt);
    ctx.fillStyle = '#FAF6EC';
    ctx.strokeStyle = '#3B200E';
    ctx.lineWidth = 5;
    ctx.fillRect(-74, -56, 148, 112);
    // Inner gold border trim
    ctx.strokeStyle = '#C99664';
    ctx.lineWidth = 2;
    ctx.strokeRect(-66, -48, 132, 96);
    // Header & rules
    ctx.fillStyle = '#B91C1C';
    ctx.font = '900 14px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOUSE RULES', 0, -28);
    ctx.strokeStyle = '#3B200E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-54, -20);
    ctx.lineTo(54, -20);
    ctx.stroke();
    ctx.fillStyle = '#2A1609';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('1. NO CRASHOUTS', -52, -4);
    ctx.fillText('2. NO POWER STEAL', -52, 13);
    ctx.fillText('3. KEEP IT CLEAN', -52, 30);
    ctx.restore();

    // 2b. Living Room Back-Wall Window (strictly lineless, positioned cleanly above the center platform)
    drawTimeAwareWindowPane(ctx, 18, -358, 180, 110, state, {
      frameColor: '#5D3318',
    });

    // 3. Cozy Living-Room Couch (center-left — hops on heavy floor slams & cutscene cushion bounces!)
    ctx.save();
    ctx.translate(-322 + rattleWave * 1.4, hopY * 0.72 - csCouchBounce * 7.5);
    // Wooden feet
    ctx.fillStyle = '#3B200E';
    ctx.fillRect(10, -14, 14, 14);
    ctx.fillRect(156, -14, 14, 14);
    // Backrest cushions
    ctx.fillStyle = '#9A3412';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(12, -104, 156, 62, 12);
    ctx.fill();
    // Cushion divider line
    ctx.beginPath();
    ctx.moveTo(90, -104);
    ctx.lineTo(90, -48);
    ctx.stroke();
    // Seat base & plump cushions
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.roundRect(14, -56, 152, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(12, -32, 156, 20);
    // Rolled armrests
    ctx.fillStyle = '#9A3412';
    ctx.beginPath();
    ctx.roundRect(0, -76, 22, 64, 9);
    ctx.roundRect(158, -76, 22, 64, 9);
    ctx.fill();
    ctx.restore();

    // 4. Center-Right Wooden Table with Checkered Chessboard & Hopping Chess Pieces!
    const chessHopExtra = csChessRattle > 0 ? -Math.abs(Math.sin(state.frameCount * 1.5)) * csChessRattle * 10 : 0;
    const chessWaveExtra = csChessRattle > 0 ? Math.sin(state.frameCount * 2.1) * csChessRattle * 3.5 : 0;
    ctx.save();
    ctx.translate(14 + rattleWave * 1.6 + chessWaveExtra, hopY * 0.85 + chessHopExtra * 0.45);
    // Table legs & tabletop
    ctx.fillStyle = '#844A22';
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.8;
    ctx.fillRect(8, -74, 14, 74);
    ctx.fillRect(128, -74, 14, 74);
    ctx.fillStyle = '#9B5B2C';
    ctx.fillRect(-6, -90, 162, 18);

    // Checkered Chessboard resting on the table (hops slightly extra!)
    ctx.save();
    ctx.translate(22, -90 + hopY * 0.45);
    ctx.fillStyle = '#3B200E';
    ctx.fillRect(-4, -10, 112, 10);
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.2;
    const sqW = 13;
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#FAF6EC' : '#18181B';
      ctx.fillRect(c * sqW, -8, sqW, 6);
    }
    // Tiny cartoon chess pieces hopping on impacts!
    const pieces: [number, boolean, number][] = [
      [14, true, 16],
      [34, true, 12],
      [62, false, 18],
      [88, false, 13],
    ];
    for (let i = 0; i < pieces.length; i++) {
      const [px, isLight, ph] = pieces[i];
      const pieceHop =
        (rattle > 0 ? hopY * (1.2 + (i % 2) * 0.6) : 0) +
        (csChessRattle > 0 ? chessHopExtra * (1.35 + (i % 2) * 0.55) : 0);
      ctx.save();
      ctx.translate(px, -10 + pieceHop);
      ctx.rotate((rattleRot + csChessRattle * 0.14) * (i % 2 === 0 ? 2.2 : -2.2));
      ctx.fillStyle = isLight ? '#FAF6EC' : '#141417';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 2;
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

    // 5. Right Background Wooden Staircase & Railing!
    ctx.save();
    const sx = 248;
    const stepCount = 7;
    const stepW = 44;
    const stepH = 26;
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 3.5;
    // Staircase wall stringer backing
    ctx.fillStyle = '#7C4620';
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    for (let i = 0; i < stepCount; i++) {
      ctx.lineTo(sx + i * stepW, -(i + 1) * stepH);
      ctx.lineTo(sx + (i + 1) * stepW, -(i + 1) * stepH);
    }
    ctx.lineTo(sx + stepCount * stepW, 0);
    ctx.closePath();
    ctx.fill();
    // Lighter wooden step treads
    ctx.fillStyle = '#B5743E';
    for (let i = 0; i < stepCount; i++) {
      ctx.fillRect(sx + i * stepW - 2, -(i + 1) * stepH, stepW + 4, 8);
    }
    // Vertical wooden balusters + angled handrail!
    ctx.strokeStyle = '#4B2810';
    ctx.lineWidth = 4.5;
    for (let i = 0; i < stepCount; i++) {
      const bx = sx + i * stepW + 20;
      const by = -(i + 1) * stepH;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - 72);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5D3318';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(sx + 8, -stepH - 68);
    ctx.lineTo(sx + stepCount * stepW, -stepCount * stepH - 74);
    ctx.stroke();
    ctx.strokeStyle = '#2A1609';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx + 8, -stepH - 73);
    ctx.lineTo(sx + stepCount * stepW, -stepCount * stepH - 79);
    ctx.stroke();
    // Newel post at bottom of stairs
    ctx.fillStyle = '#5D3318';
    ctx.fillRect(sx + 2, -104, 16, 104);
    ctx.restore();
  } else if (theme === 'school_hallway') {
    // Two Iconic Maroon Classroom Doors (left & right — rattle & swing in cutscenes!)
    for (const [dx, roomNum, slam] of [
      [-455, '104', csDoorL],
      [335, '105', csDoorR],
    ] as [number, string, number][]) {
      ctx.save();
      ctx.translate(dx + rattleWave * 2.1 + (slam > 0 ? Math.sin(state.frameCount * 2.3) * slam * 3 : 0), 0);
      if (slam > 0.02) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, -226, 112, 226);
        ctx.strokeStyle = '#271217';
        ctx.lineWidth = 4;
        ctx.scale(Math.max(0.48, 1 - slam * 0.45), 1);
      }
      ctx.fillStyle = '#7E2133';
      ctx.strokeStyle = '#271217';
      ctx.lineWidth = 4;
      ctx.fillRect(0, -226, 112, 226);
      // Door window pane
      ctx.fillStyle = '#D9EEF8';
      ctx.fillRect(22, -204, 68, 72);
      // Room number plaque
      ctx.fillStyle = '#FAF8F2';
      ctx.fillRect(32, -252, 48, 20);
      ctx.fillStyle = '#141417';
      ctx.font = '800 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(roomNum, 56, -238);
      // Handle
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(88, -110, 14, 7);
      ctx.restore();
    }

    // Center-left Cork Bulletin Board with Colorful Pinned Notices (rattles slightly!)
    ctx.save();
    ctx.translate(-156, -210);
    ctx.rotate(rattleRot * 1.2 + csLockerRattle * Math.sin(state.frameCount * 2.2) * 0.03);
    ctx.fillStyle = '#C48F59';
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 5;
    ctx.fillRect(-99, -54, 198, 108);
    const notes: [number, number, number, number, string][] = [
      [-83, -38, 42, 46, '#FEF08A'],
      [-29, -32, 48, 56, '#FFFFFF'],
      [33, -40, 46, 42, '#BFDBFE'],
      [-73, 14, 36, 30, '#FECACA'],
      [37, 12, 40, 32, '#BBF7D0'],
    ];
    for (const [nx, ny, nw, nh, col] of notes) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.fillRect(nx, ny, nw, nh);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(nx + nw * 0.5, ny + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Center-right School Lockers Bank (rattles on slams & cutscene locker_rattle!)
    const lockerShakeX = csLockerRattle > 0 ? Math.sin(state.frameCount * 2.7) * csLockerRattle * 5.2 : 0;
    const lockerHopY = csLockerRattle > 0 ? -Math.abs(Math.sin(state.frameCount * 1.8)) * csLockerRattle * 4.5 : 0;
    ctx.save();
    ctx.translate(24 + rattleWave * 1.8 + lockerShakeX, hopY * 0.4 + lockerHopY);
    for (let i = 0; i < 4; i++) {
      const x = i * 56;
      ctx.fillStyle = i % 2 === 0 ? '#64748B' : '#708299';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3.2;
      ctx.fillRect(x, -214, 54, 214);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      for (let v = 0; v < 3; v++) {
        ctx.beginPath();
        ctx.moveTo(x + 12, -194 + v * 9);
        ctx.lineTo(x + 42, -194 + v * 9);
        ctx.stroke();
      }
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(x + 40, -118, 7, 16);
    }
    ctx.restore();

    // Two clean classroom desks below bulletin board (hop on slams & cutscene desk_hop!)
    for (const deskX of [-242, -130]) {
      ctx.save();
      ctx.translate(deskX + rattleWave * 1.2, hopY * 0.75 - csDeskHop * 12);
      ctx.fillStyle = '#B8834E';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      ctx.fillRect(0, -76, 84, 14);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(10, -62);
      ctx.lineTo(10, 0);
      ctx.moveTo(74, -62);
      ctx.lineTo(74, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Cutscene-only Floating Telekinetic Textbooks orbiting dynamically around Blue & responding to his emotion!
    if (csTkBooks > 0.02 && cutsceneEnv) {
      const focusX = cutsceneEnv.tkBooksFocusX ?? 0;
      const energy = cutsceneEnv.tkBooksEnergy ?? 0.9;
      const bookSpecs: [number, number, string, number, number][] = [
        [-138, -144, '#2563EB', 0, 1.0],
        [-58, -182, '#DC2626', 1.55, 0.85],
        [62, -176, '#16A34A', 3.1, 0.95],
        [142, -140, '#D97706', 4.65, 1.05],
      ];
      for (const [relX, baseY, col, phaseOff, radMult] of bookSpecs) {
        const orbit = cutsceneEnv.tkBooksPhase + phaseOff;
        const orbitSpread = (0.72 + energy * 0.34) * radMult;
        const floatX =
          focusX +
          relX * orbitSpread +
          Math.cos(orbit * 1.15) * (20 + energy * 18) * csTkBooks;
        const floatY =
          baseY -
          (22 + energy * 16) * csTkBooks +
          Math.sin(orbit * 1.55) * (12 + energy * 9) * csTkBooks;
        const tilt =
          Math.sin(orbit * 1.35) * (0.22 + energy * 0.14) +
          (energy > 1.15 ? Math.sin(state.frameCount * 1.9 + phaseOff) * 0.09 : 0);
        ctx.save();
        ctx.translate(floatX, floatY);
        ctx.rotate(tilt);
        // Cyan TK levitation aura ring + intensity glow around each textbook
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.95, 0.72 * csTkBooks * Math.max(0.7, energy))})`;
        ctx.lineWidth = 2.4 + energy * 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 12, 23 + energy * 4, 7 + energy * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Hand-drawn textbook cover, pages & bookmark ribbon
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.fillRect(-14, -18, 28, 34);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(10, -16, 4, 30);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(-9, -11, 16, 6);
        ctx.restore();
      }
    }

    // Round school hallway wall clock above lockers
    ctx.save();
    ctx.translate(136, -264);
    ctx.rotate(rattleRot * 2.0 + csLockerRattle * Math.sin(state.frameCount * 2.5) * 0.08);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16);
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 4);
    ctx.stroke();
    ctx.restore();
  } else if (theme === 'brick_yard') {
    // Main Warm Terracotta Brick Wall Block spanning center-left to center-right!
    const bx = -440;
    const bw = 720;
    const bh = 278;
    ctx.fillStyle = '#9E5A3B';
    ctx.strokeStyle = '#2B180E';
    ctx.lineWidth = 4.5;
    ctx.fillRect(bx, -bh - 22, bw, bh);

    // Concrete coping roof ledge
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(bx - 12, -bh - 38, bw + 24, 18);

    // Clean offset brick rows with tonal variation blocks
    const brickH = 26;
    const brickW = 58;
    for (let row = 0; row < 10; row++) {
      const ry = -bh - 20 + row * brickH;
      const shift = (row % 2) * (brickW * 0.5);
      for (let col = 0; col < 12; col++) {
        const mod = (row * 5 + col * 3) % 7;
        if (mod === 0 || mod === 3) {
          const rx = bx + shift + col * brickW;
          if (rx + brickW <= bx + bw) {
            ctx.fillStyle = mod === 0 ? '#894B2F' : '#AE6543';
            ctx.fillRect(rx + 2, ry + 2, brickW - 4, brickH - 4);
          }
        }
      }
    }
    ctx.strokeStyle = 'rgba(43, 24, 14, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let row = 1; row < 11; row++) {
      const ry = -bh - 22 + row * brickH;
      ctx.moveTo(bx, ry);
      ctx.lineTo(bx + bw, ry);
      const shift = (row % 2) * (brickW * 0.5);
      for (let x = bx + shift; x < bx + bw; x += brickW) {
        ctx.moveTo(x, ry - brickH);
        ctx.lineTo(x, ry);
      }
    }
    ctx.stroke();

    // Two Angled Grey Window Panes (crisp architectural grey glazing + angled diagonal reflections & mullions!)
    for (const wx of [-338, -14]) {
      ctx.save();
      ctx.translate(wx + rattleWave * 0.8, 0);
      // Angled trapezoid / parallelogram frame sill + slate-grey glass pane
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(14, -252);
      ctx.lineTo(156, -252);
      ctx.lineTo(142, -130);
      ctx.lineTo(0, -130);
      ctx.closePath();
      ctx.fill();

      // Lighter cool-grey diagonal glass sheen
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(30, -249);
      ctx.lineTo(66, -249);
      ctx.lineTo(44, -133);
      ctx.lineTo(12, -133);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.moveTo(80, -249);
      ctx.lineTo(98, -249);
      ctx.lineTo(78, -133);
      ctx.lineTo(62, -133);
      ctx.closePath();
      ctx.fill();

      // Angled window crossbars + concrete sill
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(85, -252);
      ctx.lineTo(71, -130);
      ctx.moveTo(7, -191);
      ctx.lineTo(149, -191);
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-10, -130, 162, 14);
      ctx.restore();
    }

    // Chain-Link Fencing on both flanks (steel posts, top rail, diamond wire mesh — rattles on impacts & cutscene fence_rattle!)
    const fenceShakeX = csFenceRattle > 0 ? Math.sin(state.frameCount * 2.8) * csFenceRattle * 6.0 : 0;
    for (const [fxStart, fxW] of [
      [-hw - 200, 300],
      [290, 440],
    ] as [number, number][]) {
      ctx.save();
      ctx.translate(fxStart + rattleWave * 1.4 + fenceShakeX, 0);
      const fenceTop = -172;
      const fenceBottom = -24;

      // Clipped diamond chain-link wire mesh
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, fenceTop, fxW, fenceBottom - fenceTop);
      ctx.clip();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.44)';
      ctx.lineWidth = 1.9;
      const step = 18;
      ctx.beginPath();
      for (let x = -180; x < fxW + 180; x += step) {
        ctx.moveTo(x, fenceTop);
        ctx.lineTo(x + 150, fenceBottom);
        ctx.moveTo(x + 150, fenceTop);
        ctx.lineTo(x, fenceBottom);
      }
      ctx.stroke();
      ctx.restore();

      // Steel horizontal top & mid rails
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.8;
      ctx.fillRect(0, fenceTop - 4, fxW, 9);
      ctx.fillRect(0, -96, fxW, 6);

      // Vertical galvanized metal posts
      for (let px = 0; px <= fxW; px += 110) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(px - 5, fenceTop - 8, 10, fenceBottom - fenceTop + 10);
      }
      ctx.restore();
    }

    // Vibrant Green Grass Strip & Tufts along the yard curb!
    ctx.fillStyle = '#38B84B';
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 3;
    ctx.fillRect(-hw - 260, -26, (hw + 260) * 2, 26);
    ctx.beginPath();
    ctx.moveTo(-hw - 260, -26);
    ctx.lineTo(hw + 260, -26);
    ctx.stroke();
    // Stylized swaying grass tufts along the curb
    const sway = Math.sin(state.frameCount * 0.05) * 2.5 + rattleWave * 3;
    ctx.fillStyle = '#2CA33E';
    for (let gx = -hw - 140; gx <= hw + 140; gx += 42) {
      ctx.beginPath();
      ctx.moveTo(gx, -24);
      ctx.lineTo(gx + 5 + sway * 0.4, -40);
      ctx.lineTo(gx + 11, -24);
      ctx.lineTo(gx + 16 + sway * 0.5, -35);
      ctx.lineTo(gx + 22, -24);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'sandy_desert') {
    // SANDY DESERT WORLD PROPS: Turquoise's distant bunker dome, White's dome ridge, cacti, desert rocks & reactive sand gusts
    const gustBoost = rattle > 0 ? rattle * 1.8 : 0;

    // Far-left Turquoise Bunker Silhouette
    ctx.fillStyle = '#8AA4AE';
    ctx.beginPath();
    ctx.arc(-445, 0, 108, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(-520, -14, 150, 14);
    ctx.fillStyle = '#00F08A';
    ctx.fillRect(-466, -68, 42, 16);

    // Far-right White's Outpost Dome Silhouette
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(465, 0, 96, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(425, -52, 80, 12);

    // Stylized flat-vector saguaro cacti
    for (const [cx, ch] of [
      [-265, 118],
      [285, 104],
      [-555, 86],
    ] as [number, number][]) {
      ctx.fillStyle = '#2E8B57';
      ctx.beginPath();
      ctx.roundRect(cx - 10, -ch, 20, ch, 10);
      ctx.roundRect(cx - 32, -ch + 28, 22, 14, 7);
      ctx.roundRect(cx - 32, -ch + 6, 14, 34, 7);
      ctx.roundRect(cx + 10, -ch + 44, 22, 14, 7);
      ctx.roundRect(cx + 18, -ch + 20, 14, 36, 7);
      ctx.fill();
    }

    // Desert sandstone boulders (subtle rattle on slams!)
    ctx.fillStyle = '#C27D44';
    ctx.beginPath();
    ctx.moveTo(-165 + rattleWave, 0);
    ctx.lineTo(-142 + rattleWave, -34);
    ctx.lineTo(-96 + rattleWave, -28);
    ctx.lineTo(-82 + rattleWave, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#B56E38';
    ctx.beginPath();
    ctx.moveTo(118 + rattleWave, 0);
    ctx.lineTo(136 + rattleWave, -26);
    ctx.lineTo(182 + rattleWave, -20);
    ctx.lineTo(196 + rattleWave, 0);
    ctx.closePath();
    ctx.fill();

    // Kicking desert sand/dust wind wisps across ground (intensifies on impacts!)
    const windSpeed = 3.2 + gustBoost * 4.5;
    ctx.strokeStyle =
      gustBoost > 0.2
        ? 'rgba(254, 240, 138, 0.72)'
        : 'rgba(255, 244, 214, 0.42)';
    ctx.lineWidth = gustBoost > 0.2 ? 3.5 : 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const wx = (((state.frameCount * windSpeed + i * 210) % 1280) - 640);
      const wy = -18 - (i % 3) * 26;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 34, wy - 7, wx + 68, wy + 2);
      ctx.stroke();
    }
  } else if (theme === 'turquoises_lab') {
    // TURQUOISE'S LAB PROPS: Glass containment tubes, workbench consoles, bubbling potion racks with reactive hit/EX flashes!
    const flashOn = state.lightFlickerFrames > 0 || rattle > 0.35;
    const pulseColor =
      flashOn && state.frameCount % 6 < 3 ? '#A855F7' : '#00F08A';

    // Flanking Glass Containment Columns
    for (const cx of [-425, 425]) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 46, -24, 92, 24);
      ctx.fillRect(cx - 46, -252, 92, 22);
      ctx.fillStyle = flashOn ? 'rgba(168, 85, 247, 0.28)' : 'rgba(0, 240, 138, 0.24)';
      ctx.fillRect(cx - 38, -230, 76, 206);
      // Rising energy bubbles
      ctx.fillStyle = pulseColor;
      for (let b = 0; b < 4; b++) {
        const by = -34 - ((state.frameCount * 1.4 + b * 48) % 184);
        const bx = cx - 18 + ((b * 17) % 36);
        ctx.beginPath();
        ctx.arc(bx, by, 5 + (b % 2) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle glass sheen strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(cx - 28, -224, 10, 194);
    }

    // Center-left & Center-right Lab Consoles + Waveform Screens
    for (const mx of [-205, 195]) {
      ctx.save();
      ctx.translate(mx + rattleWave * 0.9, hopY * 0.35);
      // Desk body
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-74, -84, 148, 84);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-80, -92, 160, 12);
      // Monitor bezel & reactive screen
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-52, -162, 104, 66);
      ctx.fillStyle = flashOn ? '#3B0764' : '#0F2933';
      ctx.fillRect(-45, -155, 90, 52);
      // Oscillating spectrum waveform
      ctx.strokeStyle = pulseColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let sx = -40; sx <= 40; sx += 10) {
        const amp = flashOn ? 16 : 8;
        const sy = -129 + Math.sin(state.frameCount * 0.16 + sx * 0.12) * amp;
        if (sx === -40) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Central Potion Vial Rack (hops on heavy hits!)
    ctx.save();
    ctx.translate(0 + rattleWave * 0.7, hopY * 0.6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-54, -76, 108, 76);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-60, -84, 120, 10);
    const vialCols = ['#00F08A', '#38BDF8', '#A855F7', '#FACC15'];
    for (let v = 0; v < 4; v++) {
      const vx = -36 + v * 24;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(vx - 6, -118, 12, 34);
      ctx.fillStyle = flashOn && v % 2 === 0 ? '#F472B6' : vialCols[v];
      ctx.fillRect(vx - 4, -106, 8, 20);
    }
    ctx.restore();
  } else if (theme === 'the_arcade') {
    // THE ARCADE PROPS: Flat-vector arcade cabinets, Ink Duel marquee, claw machine, & reactive neon lights on hits/EX!
    const neonActive = state.lightFlickerFrames > 0 || rattle > 0.35;
    const flashToggle = neonActive && state.frameCount % 6 < 3;

    // Upper Clerestory Transom Windows flanking the marquee (strictly lineless, show dusk/night & weather outside)
    drawTimeAwareWindowPane(ctx, -376, -304, 136, 66, state, {
      frameColor: '#312E81',
    });
    drawTimeAwareWindowPane(ctx, 240, -304, 136, 66, state, {
      frameColor: '#312E81',
    });

    // Overhead glowing "THE ARCADE" sign
    ctx.save();
    ctx.translate(0, -252 + hopY * 0.3);
    ctx.fillStyle = '#1E2036';
    ctx.beginPath();
    ctx.roundRect(-140, -34, 280, 56, 12);
    ctx.fill();
    ctx.strokeStyle = flashToggle ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = flashToggle ? '#FDE047' : '#F8FAFC';
    ctx.font = '900 22px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('INK DUEL ARCADE', 0, -5);
    ctx.restore();

    // Row of 4 Colorful Flat-Vector Arcade Cabinets
    const cabinets: Array<{ x: number; body: string; marquee: string; screen: string }> = [
      { x: -390, body: '#2563EB', marquee: '#FACC15', screen: '#38BDF8' },
      { x: -165, body: '#EF4444', marquee: '#38BDF8', screen: '#FDE047' },
      { x: 165, body: '#16A34A', marquee: '#F472B6', screen: '#4ADE80' },
      { x: 390, body: '#9333EA', marquee: '#FACC15', screen: '#C084FC' },
    ];
    for (const cab of cabinets) {
      ctx.save();
      ctx.translate(cab.x + rattleWave * 0.9, hopY * 0.4);
      // Side cabinet silhouette
      ctx.fillStyle = cab.body;
      ctx.beginPath();
      ctx.roundRect(-52, -196, 104, 196, 8);
      ctx.fill();
      // Backlit top marquee
      ctx.fillStyle = flashToggle ? '#FFFFFF' : cab.marquee;
      ctx.fillRect(-44, -186, 88, 24);
      // Glowing CRT screen
      ctx.fillStyle = '#14151C';
      ctx.fillRect(-42, -154, 84, 62);
      ctx.fillStyle = neonActive ? '#FACC15' : cab.screen;
      ctx.globalAlpha = neonActive ? 0.95 : 0.72;
      ctx.fillRect(-36, -148, 72, 50);
      ctx.globalAlpha = 1;
      // Control deck lip & joystick dots
      ctx.fillStyle = '#1E2036';
      ctx.fillRect(-56, -92, 112, 16);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-22, -84, 5, 0, Math.PI * 2);
      ctx.arc(16, -84, 4, 0, Math.PI * 2);
      ctx.arc(28, -84, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center Claw Machine silhouette (clean midground gap)
    ctx.save();
    ctx.translate(0 + rattleWave * 0.6, hopY * 0.35);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-48, -176, 96, 176);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(-40, -158, 80, 78);
    // Little plushie dots inside glass
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-20, -90, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#22C55E';
    ctx.arc(4, -90, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(22, -90, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (theme === 'town_centre') {
    // TOWN CENTRE PROPS: Rainbow Mart & Town Hall facades + Central Civic Square Fountain with reactive splash/ripple!
    const splashBoost =
      (state.lightFlickerFrames > 0 ? 1 : 0) + (rattle > 0.2 ? rattle : 0);

    // Left Shopfront: Rainbow Mart awning
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-515, -210, 210, 210);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-495, -134, 170, 84);
    const stripes = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#2563EB'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = stripes[i];
      ctx.fillRect(-520 + i * 44, -162, 44, 24);
    }

    // Right Civic Facade: Town Hall pillars & pediment
    ctx.fillStyle = '#ECE7DC';
    ctx.fillRect(305, -218, 225, 218);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(292, -218);
    ctx.lineTo(417, -276);
    ctx.lineTo(542, -218);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF8F2';
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(326 + c * 52, -206, 22, 186);
    }

    // Central Tiered Civic Square Fountain
    ctx.save();
    ctx.translate(0 + rattleWave * 0.5, 0);
    // Lower stone basin
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-135, -36, 270, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-124, -34, 248, 12);
    // Pedestal & upper bowl
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-20, -112, 40, 78);
    ctx.beginPath();
    ctx.roundRect(-64, -124, 128, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(-54, -122, 108, 7);

    // Animated fountain water arcs (surge taller + emit splash rings on heavy hits & KOs!)
    const arcHeight = 44 + Math.sin(state.frameCount * 0.14) * 6 + splashBoost * 28;
    ctx.strokeStyle = splashBoost > 0.3 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = splashBoost > 0.3 ? 5.5 : 4;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -122);
      ctx.quadraticCurveTo(dir * 42, -122 - arcHeight, dir * 88, -32);
      ctx.stroke();
    }
    if (splashBoost > 0.25) {
      const rippleP = (state.frameCount % 22) / 22;
      ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - rippleP).toFixed(2)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -30, 68 + rippleP * 92, 9 + rippleP * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // BRIGHT SKY & GRASS: Green's 2-story house, layered cartoon foliage clusters, trees, & clean park fence!
    const sway =
      Math.sin(state.frameCount * 0.045) * 2.5 +
      rattleWave * 3.5 +
      csWindGust * (9 + Math.sin(state.frameCount * 0.25) * 5);

    // Green's Multi-Story Stickman Land House (left background)
    const hx = -475;
    ctx.fillStyle = '#EFE9D8';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.fillRect(hx, -172, 178, 172);
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.moveTo(hx - 18, -172);
    ctx.lineTo(hx + 89, -238);
    ctx.lineTo(hx + 196, -172);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        if (row === 1 && col === 1) continue;
        ctx.fillRect(hx + 22 + col * 52, -150 + row * 68, 30, 34);
      }
    }
    ctx.fillStyle = '#854D0E';
    ctx.fillRect(hx + 72, -76, 34, 76);

    // Layered lush foliage bushes behind fence (rustle on big slams & cutscene wind gusts!)
    for (const [bx, r1, r2, col] of [
      [-235, 36, 26, '#22C55E'],
      [165, 42, 30, '#16A34A'],
      [295, 34, 24, '#22C55E'],
    ] as [number, number, number, string][]) {
      const puffs: [number, number, number][] = [
        [bx - r1 * 0.85 + sway * 0.4, -14, r2 * 0.9],
        [bx + sway * 0.4, -20, r1],
        [bx + r1 * 0.85 + sway * 0.4, -14, r2],
      ];
      ctx.fillStyle = '#14532D';
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr + 3.2, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = col;
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Stylized flat-cartoon lollipop trees with breeze/impact sway
    for (const [tx, th, rad, leafCol] of [
      [390, 142, 58, '#22C55E'],
      [498, 112, 46, '#16A34A'],
      [-555, 124, 50, '#22C55E'],
    ] as [number, number, number, string][]) {
      ctx.fillStyle = '#784421';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 4;
      ctx.fillRect(tx - 11, -th, 22, th);
      ctx.fillStyle = leafCol;
      ctx.beginPath();
      ctx.arc(tx + sway * 0.6, -th - rad * 0.55, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Low white cartoon park fence along center horizon (clean sightlines!)
    ctx.fillStyle = '#FAF8F2';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.8;
    ctx.fillRect(-260, -48, 590, 9);
    for (let px = -250; px <= 320; px += 34) {
      ctx.fillRect(px, -64, 14, 64);
    }

    // Cutscene-only bright-sky breeze streaks & drifting cartoon leaves!
    if (csWindGust > 0.2 && cutsceneEnv) {
      const wp = cutsceneEnv.windPhase;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 * Math.min(1, csWindGust)})`;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const lx = (((wp * 110 + i * 240) % 920) - 460);
        const ly = -210 + i * 44 + Math.sin(wp + i) * 10;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + 46, ly - 8, lx + 92, ly + 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const lx = (((wp * 95 + i * 195) % 940) - 470);
        const ly = -170 + i * 28 + Math.sin(wp * 2.2 + i * 1.4) * 18;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(wp * 1.8 + i);
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawArenaDeck(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  impactMode: ImpactFrameMode
): void {
  const hw = state.arenaHalfWidth;

  if (impactMode === 'dark_invert') {
    ctx.fillStyle = '#09090D';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-hw - 260, 0);
    ctx.lineTo(hw + 260, 0);
    ctx.stroke();
    return;
  }

  if (impactMode === 'light_invert') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.strokeStyle = '#0A0A0D';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-hw - 260, 0);
    ctx.lineTo(hw + 260, 0);
    ctx.stroke();
    return;
  }

  const theme = state.arenaTheme;

  if (drawExtendedArenaDeck(ctx, state)) {
    // Ground line and boundary pillars continue below
  } else if (theme === 'warm_room') {
    // Rich darker hardwood floor band
    ctx.fillStyle = '#6D4221';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#573318';
    ctx.fillRect(-hw - 260, 42, (hw + 260) * 2, 300);
    // Warm wood plank spacing ticks
    ctx.strokeStyle = 'rgba(30, 16, 8, 0.28)';
    ctx.lineWidth = 2.5;
    for (let x = -hw; x <= hw; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, x === 0 ? 42 : 24);
      ctx.stroke();
    }
  } else if (theme === 'school_hallway') {
    // Crisp striped / tiled school hallway floor!
    ctx.fillStyle = '#D9D6CD';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    const tileW = 70;
    for (let x = -hw - 280; x <= hw + 280; x += tileW) {
      const idx = Math.round(x / tileW);
      if (idx % 2 === 0) {
        ctx.fillStyle = '#C4C1B6';
        ctx.fillRect(x, 0, tileW, 44);
      }
      ctx.fillStyle = idx % 2 === 0 ? '#B7B4A8' : '#CCC9BE';
      ctx.fillRect(x, 44, tileW, 300);
    }
    ctx.strokeStyle = 'rgba(20, 20, 23, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw - 260, 44);
    ctx.lineTo(hw + 260, 44);
    ctx.stroke();
  } else if (theme === 'brick_yard') {
    // Clean matte dark concrete yard floor!
    ctx.fillStyle = '#5D6470';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#474D57';
    ctx.fillRect(-hw - 260, 38, (hw + 260) * 2, 302);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2.5;
    for (let x = -hw; x <= hw; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, x === 0 ? 38 : 20);
      ctx.stroke();
    }
  } else if (theme === 'sandy_desert') {
    // Sun-baked golden sand floor
    ctx.fillStyle = '#E2B466';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#C99648';
    ctx.fillRect(-hw - 260, 36, (hw + 260) * 2, 304);
    ctx.fillStyle = 'rgba(255, 248, 220, 0.16)';
    for (let x = -hw - 220; x <= hw + 220; x += 130) {
      ctx.fillRect(x, 12, 68, 6);
    }
  } else if (theme === 'turquoises_lab') {
    // Clean brushed steel laboratory floor with teal safety trim
    ctx.fillStyle = '#9DB3BC';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#7E96A0';
    ctx.fillRect(-hw - 260, 40, (hw + 260) * 2, 300);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(-hw - 260, 6, (hw + 260) * 2, 5);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 2;
    for (let x = -hw; x <= hw; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 40);
      ctx.stroke();
    }
  } else if (theme === 'the_arcade') {
    // Crisp high-contrast checkered arcade floor (readable for both Black & White!)
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    const tileW = 72;
    for (let x = -hw - 288; x <= hw + 288; x += tileW) {
      const idx = Math.round(x / tileW);
      if (idx % 2 === 0) {
        ctx.fillStyle = '#B0BAC9';
        ctx.fillRect(x, 0, tileW, 44);
      }
      ctx.fillStyle = idx % 2 === 0 ? '#94A3B8' : '#B8C2D1';
      ctx.fillRect(x, 44, tileW, 300);
    }
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(-hw - 260, 42, (hw + 260) * 2, 4);
  } else if (theme === 'town_centre') {
    // Sunlit stone plaza pavers
    ctx.fillStyle = '#D6D3C9';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#BAB6AA';
    ctx.fillRect(-hw - 260, 40, (hw + 260) * 2, 300);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
    ctx.lineWidth = 2.2;
    for (let x = -hw; x <= hw; x += 76) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, x === 0 ? 40 : 24);
      ctx.stroke();
    }
  } else {
    // Bright outdoor green grass turf fighting floor!
    ctx.fillStyle = '#38C24E';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#2A9A3C';
    ctx.fillRect(-hw - 260, 30, (hw + 260) * 2, 310);
    // Clean mowing stripes for readable spacing!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let x = -hw - 280; x <= hw + 280; x += 140) {
      ctx.fillRect(x, 0, 70, 340);
    }
  }

  // Center stage subtle fighting mark
  ctx.strokeStyle = theme === 'brick_yard' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(20, 20, 23, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 14);
  ctx.stroke();

  // Bold cartoon-ink ground line (universally crisp & readable across every arena!)
  ctx.strokeStyle = '#141417';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-hw - 260, 0);
  ctx.lineTo(hw + 260, 0);
  ctx.stroke();

  // Corner boundary ink pillars
  for (const side of [-1, 1]) {
    const bx = side * hw;
    ctx.strokeStyle = 'rgba(20, 20, 23, 0.34)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx, -380);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#141417';
    ctx.fillRect(bx - 5, -24, 10, 24);
  }
}

function drawDecals(
  ctx: CanvasRenderingContext2D,
  decals: SurfaceDecal[],
  impactMode: ImpactFrameMode
): void {
  if (decals.length === 0) return;

  for (const d of decals) {
    const progress = d.age / d.maxAge;
    const alpha = progress < 0.68 ? 0.92 : Math.max(0, (1 - progress) / 0.32) * 0.92;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(d.x, d.y);
    ctx.scale(d.scale, d.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const inkCol = impactMode === 'dark_invert' ? '#FFFFFF' : '#141417';
    const hiCol = impactMode === 'dark_invert' ? '#EF4444' : 'rgba(255, 255, 255, 0.55)';

    if (d.kind === 'ground_crack') {
      ctx.strokeStyle = hiCol;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-48, 4);
      ctx.lineTo(-22, 13);
      ctx.lineTo(-6, 7);
      ctx.lineTo(8, 22);
      ctx.lineTo(24, 10);
      ctx.lineTo(50, 4);
      ctx.stroke();

      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-52, 2);
      ctx.lineTo(-22, 12);
      ctx.lineTo(-6, 6);
      ctx.lineTo(8, 21);
      ctx.lineTo(24, 9);
      ctx.lineTo(52, 2);
      ctx.moveTo(-22, 12);
      ctx.lineTo(-30, 26);
      ctx.moveTo(-6, 6);
      ctx.lineTo(-10, 18);
      ctx.moveTo(8, 21);
      ctx.lineTo(14, 34);
      ctx.moveTo(24, 9);
      ctx.lineTo(36, 21);
      ctx.stroke();
    } else {
      const inward = d.side === -1 ? 1 : -1;
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(inward * 6, -20);
      ctx.lineTo(0, 0);
      ctx.lineTo(inward * 8, 22);
      ctx.lineTo(0, 48);
      ctx.moveTo(0, 0);
      ctx.lineTo(inward * 28, -32);
      ctx.moveTo(0, 0);
      ctx.lineTo(inward * 36, -6);
      ctx.moveTo(0, 0);
      ctx.lineTo(inward * 30, 24);
      ctx.moveTo(inward * 18, -20);
      ctx.lineTo(inward * 34, -22);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawSuperFlashWorldBackdrop(ctx: CanvasRenderingContext2D, state: MatchState): void {
  const caster = state.fighters[state.superFlashSlot];
  const cfg = FIGHTERS[caster.id];
  const cx = caster.x;
  const cy = caster.y - cfg.hurtboxHeight * 0.56;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 10, 16, 0.84)';
  ctx.fillRect(state.camera.x - 1600, state.camera.y - 1200, 3200, 2400);

  const radGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
  radGrad.addColorStop(0, state.superFlashColor);
  radGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.28)');
  radGrad.addColorStop(1, 'rgba(10, 10, 16, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + state.frameCount * 0.14;
    const innerR = 54 + (i % 3) * 18;
    const outerR = 780;
    ctx.strokeStyle = i % 3 === 0 ? state.superFlashColor : 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = i % 4 === 0 ? 5.5 : 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
    ctx.stroke();
  }

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 62 + (5 - state.superFlashFrames) * 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawImpactFrameRays(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  impactMode: ImpactFrameMode
): void {
  if (impactMode === 'heavy_snap') return;
  const cx = state.impactFlashX;
  const cy = state.impactFlashY;
  const isDark = impactMode === 'dark_invert';

  ctx.save();
  const rayCount = state.impactFlashWeight === 'ko' ? 28 : 20;
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2 + state.impactFlashFrames * 0.17;
    const innerR = 26 + (i % 3) * 16;
    const outerR = 620 + (i % 2) * 180;
    const spread = i % 3 === 0 ? 0.036 : 0.018;
    ctx.fillStyle = isDark
      ? i % 4 === 0
        ? '#EF4444'
        : '#FFFFFF'
      : i % 4 === 0
      ? '#DC2626'
      : '#0A0A0D';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a - spread) * outerR, cy + Math.sin(a - spread) * outerR);
    ctx.lineTo(cx + Math.cos(a + spread) * outerR, cy + Math.sin(a + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPlatforms(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  impactMode: ImpactFrameMode
): void {
  const deckFill =
    state.arenaTheme === 'warm_room'
      ? '#D9A773'
      : state.arenaTheme === 'school_hallway'
      ? '#E2E8F0'
      : state.arenaTheme === 'brick_yard'
      ? '#B46C49'
      : state.arenaTheme === 'sandy_desert'
      ? '#EAB865'
      : state.arenaTheme === 'turquoises_lab'
      ? '#5EEAD4'
      : state.arenaTheme === 'the_arcade'
      ? '#C084FC'
      : state.arenaTheme === 'town_centre'
      ? '#93C5FD'
      : '#8CE27B';

  for (const plat of state.platforms) {
    const x = plat.x - plat.w / 2;
    const y = plat.y;

    if (impactMode === 'dark_invert' || impactMode === 'light_invert') {
      ctx.fillStyle = impactMode === 'dark_invert' ? '#FFFFFF' : '#0A0A0D';
      ctx.fillRect(x, y, plat.w, 6);
      continue;
    }

    ctx.fillStyle = 'rgba(20, 20, 23, 0.18)';
    ctx.fillRect(x + 4, y + 6, plat.w, 12);

    ctx.fillStyle = deckFill;
    ctx.fillRect(x, y, plat.w, 12);

    ctx.fillStyle = '#141417';
    ctx.fillRect(x, y, plat.w, 4.8);

    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x, y, plat.w, 12);

    ctx.fillStyle = 'rgba(20, 20, 23, 0.38)';
    for (let tx = x + 22; tx < x + plat.w - 18; tx += 36) {
      ctx.fillRect(tx, y + 7, 14, 2);
    }
  }
}

function drawShadow(ctx: CanvasRenderingContext2D, f: FighterState, state: MatchState): void {
  let shadowY = 0;
  for (const plat of state.platforms) {
    if (f.y <= plat.y + 2 && Math.abs(f.x - plat.x) <= plat.w / 2 + 8) {
      if (plat.y < shadowY || shadowY === 0) shadowY = plat.y;
    }
  }
  const heightAbove = Math.max(0, shadowY - f.y);
  const scale = Math.max(0.35, 1 - heightAbove / 340);
  ctx.save();
  ctx.fillStyle = `rgba(12, 12, 16, ${0.24 * scale})`;
  ctx.beginPath();
  ctx.ellipse(f.x, shadowY + 2, 29 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Creator's exact ibisPaint brush ratios:
// Head = 602px, Body = 96px, Main Eyes/Mouth/Brows = 48px, Smaller Facial Features = 24px
const IBIS_BODY_RATIO = 96 / 602;
const IBIS_MAIN_FACE_RATIO = 48 / 602;
const IBIS_SMALL_FACE_RATIO = 24 / 602;

function getFighterHeadDiameter(id: FighterId, hs: number): number {
  // All characters share the creator's ~602px brush head while body/leg length scales by heightScale
  if (id === 'red') return 42.0;
  if (id === 'orange') return 43.2;
  if (id === 'black') return 44.2;
  if (id === 'white') return 44.6;
  if (id === 'blue') return 44.8;
  return 45.4 + (hs - 1.12) * 4;
}

function drawOrganicHeadPath(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  r: number,
  id: FighterId = 'black'
): void {
  // Subtle per-character hand-drawn ibisPaint contour variation (never sterile geometric circles)
  const wobbleMap: Record<FighterId, { rx: number; ry: number; topShift: number; cheek: number; chin: number }> = {
    black: { rx: 1.03, ry: 0.99, topShift: -0.02, cheek: 0.03, chin: -0.02 },
    blue: { rx: 0.98, ry: 1.03, topShift: 0.01, cheek: -0.02, chin: 0.03 },
    green: { rx: 0.99, ry: 1.04, topShift: -0.01, cheek: 0.02, chin: 0.02 },
    red: { rx: 1.04, ry: 0.98, topShift: 0.02, cheek: 0.03, chin: -0.02 },
    orange: { rx: 1.04, ry: 0.97, topShift: -0.02, cheek: 0.04, chin: 0.01 },
    white: { rx: 1.01, ry: 1.01, topShift: 0.02, cheek: 0.02, chin: -0.01 },
  };
  const w = wobbleMap[id];
  const rx = r * w.rx;
  const ry = r * w.ry;
  const k = 0.558;

  ctx.beginPath();
  ctx.moveTo(hx + rx * w.topShift, hy - ry);
  ctx.bezierCurveTo(
    hx + rx * (k + 0.03),
    hy - ry * 0.99,
    hx + rx * (1 + w.cheek),
    hy - ry * (k - 0.02),
    hx + rx,
    hy + ry * 0.04
  );
  ctx.bezierCurveTo(
    hx + rx * 0.98,
    hy + ry * (k + 0.04),
    hx + rx * (k - 0.02),
    hy + ry * (1 + w.chin * 0.5),
    hx - rx * 0.02,
    hy + ry
  );
  ctx.bezierCurveTo(
    hx - rx * (k + 0.02),
    hy + ry * 0.99,
    hx - rx * 1.01,
    hy + ry * (k + 0.01),
    hx - rx,
    hy - ry * 0.02
  );
  ctx.bezierCurveTo(
    hx - rx * 0.99,
    hy - ry * (k + 0.02),
    hx - rx * (k - 0.01),
    hy - ry * 1.01,
    hx + rx * w.topShift,
    hy - ry
  );
  ctx.closePath();
}

function drawAfterimage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  color: string,
  hollowHead: boolean,
  heightScale: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  const headDiameter = hollowHead ? 42.0 : 44.2;
  const headR = headDiameter * 0.5;
  const bodyStroke = headDiameter * IBIS_BODY_RATIO;
  const hipY = -36 * heightScale;
  const shoulderY = -66 * heightScale;
  const headY = shoulderY - headR * (hollowHead ? 0.88 : 0.78);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = bodyStroke;

  ctx.beginPath();
  ctx.moveTo(-14 * heightScale, 0);
  ctx.lineTo(-4 * heightScale, hipY);
  ctx.lineTo(15 * heightScale, -10 * heightScale);
  ctx.moveTo(-4 * heightScale, hipY);
  ctx.lineTo(10 * heightScale, shoulderY);
  ctx.stroke();

  if (hollowHead) {
    ctx.lineWidth = bodyStroke;
    drawOrganicHeadPath(ctx, 13 * heightScale, headY, headR * 0.92, 'red');
    ctx.stroke();
  } else {
    drawOrganicHeadPath(ctx, 13 * heightScale, headY, headR, 'black');
    ctx.fill();
  }
  ctx.restore();
}

function drawAssistPartner(
  ctx: CanvasRenderingContext2D,
  assist: ActiveAssistEntity,
  state: MatchState,
  impactMode: ImpactFrameMode,
  superFlashActive: boolean
): void {
  const spec = ASSIST_MOVES[assist.fighterId];
  const cfg = FIGHTERS[assist.fighterId];
  const synth = createFighter(assist.slot, assist.fighterId, 0);
  synth.x = assist.x;
  synth.y = assist.y;
  synth.vx = assist.vx;
  synth.facing = assist.facing;
  synth.grounded = true;
  synth.stateFrame = assist.frame;

  if (assist.phase === 'active') {
    synth.state = 'attack';
    synth.activeMove = {
      move: {
        id: 'special_side',
        name: spec.name,
        category: 'special',
        startup: 1,
        active: spec.activeFrames,
        recovery: 2,
        damage: spec.damage,
        chipDamage: spec.chipDamage,
        hitstun: spec.hitstun,
        blockstun: spec.blockstun,
        knockbackX: spec.knockbackX,
        knockbackY: spec.knockbackY,
        hitstop: spec.hitstop,
        hitHeight: spec.hitHeight,
        soulGain: spec.soulGain,
        soulCost: 0,
        cancelInto: [],
        slashStyle: spec.slashStyle,
        slashColor: spec.slashColor,
      },
      frame: Math.max(1, assist.frame),
      hasHit: assist.hasHit,
      hitCount: assist.hasHit ? 1 : 0,
      lastHitFrame: 0,
      wasBlocked: false,
      hasSpawnedProjectile: assist.hasTriggeredEffect,
      hasTeleported: false,
      armorBroken: false,
    };
  } else {
    synth.state = 'dash';
    synth.dashDirX = assist.phase === 'entering' ? assist.facing : -assist.facing;
  }

  const exitAlpha =
    assist.phase === 'exiting'
      ? Math.max(0.18, 1 - assist.frame / Math.max(1, spec.exitFrames))
      : 0.96;

  ctx.save();
  ctx.globalAlpha = exitAlpha;
  if (impactMode === 'none') {
    drawShadow(ctx, synth, state);
  }
  drawFighter(ctx, synth, state, impactMode, superFlashActive, true);

  if (impactMode === 'none' && !superFlashActive) {
    const markerY = -Math.max(cfg.hurtboxHeight, 66 * cfg.heightScale + 44) - 14;
    ctx.save();
    ctx.translate(assist.x, assist.y);
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText('ASSIST', 0, markerY);
    ctx.fillStyle = cfg.id === 'white' ? '#0284C7' : cfg.bodyColor;
    ctx.fillText('ASSIST', 0, markerY);
    ctx.restore();
  }
  ctx.restore();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  state: MatchState,
  impactMode: ImpactFrameMode,
  superFlashActive: boolean,
  hideBadges = false,
  cutsceneActor?: CutsceneActorRenderState,
  explorationRig?: ExplorationPoseOverride
): void {
  const cfg = FIGHTERS[f.id];
  const hs = cfg.heightScale;
  const isAngry =
    (f.id === 'green' && f.angryInstallFrames > 0) ||
    Boolean(cutsceneActor && f.id === 'green' && cutsceneActor.rageIntensity > 0.35);
  const isVictory =
    (state.roundPhase === 'round_over' || state.roundPhase === 'match_over') && f.state !== 'ko';

  const isImpactInvert = impactMode === 'dark_invert' || impactMode === 'light_invert';
  const isFlashing = !isImpactInvert && f.hitFlashFrames > 0 && f.hitFlashFrames % 2 === 1;
  const bodyColor =
    impactMode === 'dark_invert'
      ? '#FFFFFF'
      : impactMode === 'light_invert'
      ? '#000000'
      : isFlashing
      ? '#FFFFFF'
      : cfg.bodyColor;

  // Creator's exact ibisPaint brush proportions scaled cleanly from head diameter H
  const headDiameter = getFighterHeadDiameter(f.id, hs);
  const headR = headDiameter * 0.5;
  const bodyStroke = headDiameter * IBIS_BODY_RATIO;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Crisp player indicator badge above head
  if (!hideBadges && state.roundPhase !== 'ko_freeze' && !isImpactInvert && !superFlashActive) {
    const markerY = -Math.max(cfg.hurtboxHeight, 66 * hs + headDiameter) - 18;
    ctx.save();
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const label = f.slot === 0 ? 'P1' : state.mode === 'local_2p' ? 'P2' : 'CPU';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(label, 0, markerY - 6);
    ctx.fillStyle = f.slot === 0 ? '#000000' : '#FF0000';
    ctx.fillText(label, 0, markerY - 6);
    ctx.beginPath();
    ctx.moveTo(-4.5, markerY - 2);
    ctx.lineTo(4.5, markerY - 2);
    ctx.lineTo(0, markerY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Angry Green VN-inspired double-layer jagged rage aura + pulsing inner dashed shield!
  if (isAngry && !isImpactInvert) {
    ctx.save();
    const pulse = 1 + Math.sin(state.frameCount * 0.45) * 0.08;
    const cy = -cfg.hurtboxHeight * 0.52;
    ctx.fillStyle = 'rgba(50, 205, 50, 0.24)';
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + state.frameCount * 0.08;
      const rad = (i % 2 === 0 ? 60 : 44) * pulse;
      const px = Math.cos(a) * rad * 0.86;
      const py = cy + Math.sin(a) * rad * 1.24;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner dashed rage frame straight from the VN Angry Green crashout look!
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.82)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - state.frameCount * 0.05;
      const rad = (i % 2 === 0 ? 48 : 36) * pulse;
      const px = Math.cos(a) * rad * 0.82;
      const py = cy + Math.sin(a) * rad * 1.15;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Victory Blue floating telekinetic rings!
  if (isVictory && f.id === 'blue' && !isImpactInvert) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.0;
    const hoverY = -56 * hs + Math.sin(state.frameCount * 0.14) * 5;
    ctx.beginPath();
    ctx.ellipse(0, hoverY, 44 * hs, 13 * hs, 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, hoverY, 40 * hs, 11 * hs, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const introSpec =
    state.roundPhase === 'intro' && state.introDialogueActive
      ? getMatchupIntro(state.fighters[0].id, state.fighters[1].id)
      : null;
  const activeIntroAnim: IntroAnimKey | null =
    introSpec && f.state !== 'walk'
      ? f.slot === 0
        ? introSpec.p1Anim
        : introSpec.p2Anim
      : null;

  // Intro-specific hovering/aura effects (Blue's TK hover/sparks, Red's crimson copy sparks, Green's rage sparks)
  if (activeIntroAnim && !isImpactInvert) {
    const t = state.introElapsedFrames;
    if (activeIntroAnim === 'nervous_tk' || activeIntroAnim === 'rulebook_hover') {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      const hoverY = -58 * hs + Math.sin(t * 0.16) * 4;
      ctx.beginPath();
      ctx.ellipse(0, hoverY, 36 * hs, 11 * hs, 0.14 + Math.sin(t * 0.08) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
      if (activeIntroAnim === 'rulebook_hover') {
        ctx.beginPath();
        ctx.ellipse(0, hoverY + 8, 30 * hs, 9 * hs, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (activeIntroAnim === 'villain_laugh' || activeIntroAnim === 'chaotic_grin') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.72)';
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) {
        const a = t * 0.16 + k * 2.09;
        const sx = Math.cos(a) * 34 * hs;
        const sy = -58 * hs + Math.sin(a * 1.4) * 20 * hs;
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy);
        ctx.lineTo(sx + 5, sy);
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx, sy + 5);
        ctx.stroke();
      }
      ctx.restore();
    } else if (activeIntroAnim === 'rage_flare') {
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
      ctx.lineWidth = 2.8;
      const pulse = 1 + Math.sin(t * 0.42) * 0.08;
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + t * 0.06;
        const rad = (k % 2 === 0 ? 48 : 34) * pulse;
        const px = Math.cos(a) * rad * 0.85;
        const py = -56 * hs + Math.sin(a) * rad * 1.15;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Cutscene-only signature auras (Blue TK rings, Red Power Steal sparks)
  if (cutsceneActor && !isImpactInvert) {
    if (cutsceneActor.tkIntensity > 0.15) {
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * Math.min(1, cutsceneActor.tkIntensity)})`;
      ctx.lineWidth = 2.8;
      const hoverY = -58 * hs + Math.sin(state.frameCount * 0.18) * 4;
      ctx.beginPath();
      ctx.ellipse(0, hoverY, 42 * hs, 12 * hs, 0.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, hoverY + 8, 34 * hs, 9 * hs, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (cutsceneActor.powerStealIntensity > 0.15) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 0, 0, ${0.82 * Math.min(1, cutsceneActor.powerStealIntensity)})`;
      ctx.lineWidth = 2.6;
      for (let k = 0; k < 4; k++) {
        const a = state.frameCount * 0.18 + k * 1.57;
        const sx = Math.cos(a) * 34 * hs;
        const sy = -58 * hs + Math.sin(a * 1.4) * 22 * hs;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy);
        ctx.lineTo(sx + 6, sy);
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx, sy + 6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Dynamic mid-air spin/tumble rotation during airborne knockback or KO launch!
  // (Cutscene actors use explicit slumped pose geometry instead of flat board rotation.)
  let airSpinAngle = 0;
  if (!cutsceneActor) {
    if (f.state === 'ko') {
      if (!f.grounded) {
        airSpinAngle = -f.facing * (0.45 + f.stateFrame * 0.14);
      } else {
        airSpinAngle = -f.facing * 1.48;
      }
    } else if (f.state === 'hitstun' && !f.grounded) {
      const speed = Math.hypot(f.vx, f.vy);
      if (speed > 6.5) {
        airSpinAngle = -Math.sign(f.vx || f.facing) * Math.min(1.6, 0.35 + f.stateFrame * 0.11);
      } else {
        airSpinAngle = -f.facing * 0.35;
      }
    }
  }

  if (Math.abs(airSpinAngle) > 0.001) {
    const pivotY = f.grounded && f.state === 'ko' ? -14 * hs : -48 * hs;
    ctx.translate(0, pivotY);
    ctx.rotate(airSpinAngle);
    ctx.translate(0, -pivotY);
  }

  const introHover =
    activeIntroAnim === 'rulebook_hover'
      ? -13 + Math.sin(state.introElapsedFrames * 0.16) * 4.5
      : 0;
  const victoryHover = isVictory && f.id === 'blue' ? -12 + Math.sin(state.frameCount * 0.14) * 5 : 0;
  ctx.translate(0, victoryHover + introHover);
  ctx.scale(f.facing * f.squashX, f.squashY);

  // Authentic COLOURS lineup anatomy: long lanky legs/torso on Green/Blue/White, compact on Black/Orange/Red, ZERO neck gap!
  const crouchDrop = f.state === 'crouch' ? 20 * hs : 0;
  const breathe = f.state === 'idle' && !isVictory ? Math.sin(state.frameCount * 0.11 + f.slot * 2) * 1.6 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle) : 0;

  let bodyLean = 0;
  let spineCurve = 0;
  let hipX = 0;
  let hipY = -36 * hs + crouchDrop * 0.65;
  let shoulderX = 0;
  let shoulderY = -66 * hs + crouchDrop + breathe;

  let leftFootX = -11 * hs;
  let leftFootY = 0;
  let rightFootX = 11 * hs;
  let rightFootY = 0;
  let kneeBendX = 4 * hs;

  let backHandX = -14 * hs;
  let backHandY = shoulderY + 20 * hs;
  let backElbowOffsetX = -4 * hs;
  let backElbowOffsetY = 5 * hs;

  let frontHandX = 18 * hs;
  let frontHandY = shoulderY + 16 * hs;
  let frontElbowOffsetX = 4 * hs;
  let frontElbowOffsetY = 6 * hs;

  let smearFromX = 0;
  let smearFromY = 0;
  let drawSmear = false;

  if (activeIntroAnim) {
    // Pair-specific Pre-Fight Intro Choreography (all 19 signature COLOURS intro animations!)
    const t = state.introElapsedFrames;
    const wave = Math.sin(t * 0.24);
    const fastWave = Math.sin(t * 0.45);
    if (activeIntroAnim === 'katana_glance') {
      bodyLean = -4 * hs;
      spineCurve = -4 * hs;
      leftFootX = -10 * hs;
      rightFootX = 12 * hs;
      frontHandX = 14 * hs;
      frontHandY = shoulderY - 8 * hs + wave * 2 * hs;
      backHandX = -9 * hs;
      backHandY = hipY - 2 * hs;
    } else if (activeIntroAnim === 'katana_point') {
      bodyLean = 5 * hs;
      leftFootX = -12 * hs;
      rightFootX = 14 * hs;
      frontHandX = 28 * hs;
      frontHandY = shoulderY - 4 * hs;
      backHandX = -11 * hs;
      backHandY = hipY - 2 * hs;
    } else if (activeIntroAnim === 'sarcastic_shrug') {
      const lift = Math.abs(Math.sin(t * 0.14)) * 3 * hs;
      bodyLean = -2 * hs;
      shoulderY -= lift;
      frontHandX = 25 * hs;
      frontHandY = shoulderY - 2 * hs - lift;
      frontElbowOffsetX = 6 * hs;
      frontElbowOffsetY = 12 * hs;
      backHandX = -23 * hs;
      backHandY = shoulderY - 2 * hs - lift;
      backElbowOffsetX = -6 * hs;
      backElbowOffsetY = 12 * hs;
    } else if (activeIntroAnim === 'sigh_hilt') {
      const sigh = Math.sin(t * 0.12);
      bodyLean = -3 * hs + Math.sin(t * 0.28) * 1.6 * hs;
      shoulderY += (sigh > 0 ? sigh * 3.5 : 0) * hs;
      frontHandX = 12 * hs;
      frontHandY = hipY - 4 * hs;
      backHandX = -7 * hs;
      backHandY = shoulderY + 14 * hs;
    } else if (activeIntroAnim === 'villain_laugh') {
      const laughHop = Math.abs(fastWave) * 5.5 * hs;
      shoulderY -= laughHop;
      hipY -= laughHop * 0.55;
      leftFootX = -14 * hs;
      rightFootX = 14 * hs;
      frontHandX = 33 * hs;
      frontHandY = shoulderY - 17 * hs + fastWave * 4 * hs;
      backHandX = -33 * hs;
      backHandY = shoulderY - 17 * hs - fastWave * 4 * hs;
    } else if (activeIntroAnim === 'mock_point') {
      bodyLean = 8 * hs;
      shoulderY += Math.abs(fastWave) * 2.5 * hs;
      frontHandX = 34 * hs;
      frontHandY = shoulderY - 3 * hs + fastWave * 3 * hs;
      backHandX = -12 * hs;
      backHandY = hipY - 3 * hs;
      leftFootX = -12 * hs;
      rightFootX = 15 * hs;
    } else if (activeIntroAnim === 'chaotic_grin') {
      const crouch = 7 * hs + Math.abs(wave) * 3.5 * hs;
      shoulderY += crouch;
      hipY += crouch * 0.65;
      bodyLean = 6 * hs;
      frontHandX = 24 * hs;
      frontHandY = shoulderY + 4 * hs;
      backHandX = -24 * hs;
      backHandY = shoulderY + 4 * hs;
      leftFootX = -15 * hs;
      rightFootX = 15 * hs;
    } else if (activeIntroAnim === 'crossed_glare') {
      // Impatient arms crossed + rhythmic foot tap!
      bodyLean = -2 * hs;
      leftFootX = -8 * hs;
      rightFootX = 10 * hs;
      rightFootY = fastWave > 0.3 ? -4.5 * hs : 0;
      frontHandX = 9 * hs;
      frontHandY = shoulderY + 5 * hs;
      frontElbowOffsetX = 14 * hs;
      frontElbowOffsetY = 12 * hs;
      backHandX = 14 * hs;
      backHandY = shoulderY + 9 * hs;
      backElbowOffsetX = 6 * hs;
      backElbowOffsetY = 16 * hs;
    } else if (activeIntroAnim === 'rage_flare') {
      const tremble = Math.sin(t * 1.1) * 1.8 * hs;
      bodyLean = 7 * hs + tremble;
      shoulderY += 3 * hs;
      leftFootX = -14 * hs;
      rightFootX = 14 * hs;
      frontHandX = 22 * hs + tremble;
      frontHandY = shoulderY + 7 * hs;
      backHandX = -20 * hs - tremble;
      backHandY = shoulderY + 8 * hs;
    } else if (activeIntroAnim === 'glare_down') {
      bodyLean = 6 * hs;
      leftFootX = -10 * hs;
      rightFootX = 11 * hs;
      frontHandX = 10 * hs;
      frontHandY = hipY - 2 * hs;
      frontElbowOffsetX = 14 * hs;
      frontElbowOffsetY = 2 * hs;
      backHandX = -10 * hs;
      backHandY = hipY - 2 * hs;
      backElbowOffsetX = -14 * hs;
      backElbowOffsetY = 2 * hs;
    } else if (activeIntroAnim === 'nervous_tk') {
      bodyLean = -3 * hs + wave * 2 * hs;
      leftFootX = -5 * hs;
      rightFootX = 6 * hs;
      frontHandX = 16 * hs;
      frontHandY = shoulderY + 6 * hs + wave * 3 * hs;
      backHandX = -10 * hs;
      backHandY = shoulderY + 12 * hs - wave * 2 * hs;
    } else if (activeIntroAnim === 'reason_wave') {
      bodyLean = 2 * hs;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 4 * hs + fastWave * 4 * hs;
      backHandX = 14 * hs;
      backHandY = shoulderY + 4 * hs - fastWave * 3 * hs;
    } else if (activeIntroAnim === 'rulebook_hover') {
      leftFootX = -7 * hs;
      leftFootY = -6 * hs;
      rightFootX = 8 * hs;
      rightFootY = -10 * hs;
      frontHandX = 23 * hs;
      frontHandY = shoulderY - 5 * hs;
      backHandX = -18 * hs;
      backHandY = shoulderY + 2 * hs;
    } else if (activeIntroAnim === 'hyper_bounce') {
      const hop = Math.abs(Math.sin(t * 0.34)) * 12 * hs;
      shoulderY -= hop;
      hipY -= hop * 0.72;
      leftFootY = -hop * 0.45;
      rightFootY = -hop * 0.35;
      bodyLean = 6 * hs;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 20 * hs + fastWave * 7 * hs;
      backHandX = -19 * hs;
      backHandY = shoulderY + 6 * hs;
    } else if (activeIntroAnim === 'stretch_hop') {
      const hop = Math.abs(Math.sin(t * 0.3)) * 8 * hs;
      shoulderY -= hop;
      hipY -= hop * 0.6;
      bodyLean = 7 * hs;
      frontHandX = 24 * hs + fastWave * 6 * hs;
      frontHandY = shoulderY + 2 * hs;
      backHandX = -16 * hs - fastWave * 5 * hs;
      backHandY = shoulderY + 8 * hs;
    } else if (activeIntroAnim === 'sword_standoff') {
      const drawProgress = Math.min(1, Math.max(0, (t - 10) / 18));
      bodyLean = (1 + drawProgress * 4) * hs;
      leftFootX = -13 * hs;
      rightFootX = 14 * hs;
      frontHandX = (12 + drawProgress * 15) * hs;
      frontHandY = shoulderY + (12 - drawProgress * 22) * hs;
      backHandX = (4 + drawProgress * 8) * hs;
      backHandY = shoulderY + (14 - drawProgress * 8) * hs;
    } else if (activeIntroAnim === 'cold_focus') {
      bodyLean = 3 * hs;
      leftFootX = -12 * hs;
      rightFootX = 14 * hs;
      frontHandX = 18 * hs;
      frontHandY = shoulderY + 12 * hs;
      backHandX = -11 * hs;
      backHandY = shoulderY + 14 * hs;
    } else if (activeIntroAnim === 'blade_flourish') {
      const spin = t < 38 ? Math.sin(t * 0.45) : 0;
      bodyLean = 2 * hs;
      leftFootX = -12 * hs;
      rightFootX = 13 * hs;
      frontHandX = (20 + spin * 6) * hs;
      frontHandY = shoulderY - (14 - Math.abs(spin) * 10) * hs;
      backHandX = -14 * hs;
      backHandY = shoulderY + 12 * hs;
    } else if (activeIntroAnim === 'mirror_doubletake') {
      // 3-beat cartoon double-take: blink -> recoil -> point at twin!
      if (t < 26) {
        bodyLean = 2 * hs;
        frontHandX = 15 * hs;
        frontHandY = shoulderY + 12 * hs;
      } else if (t < 44) {
        bodyLean = -10 * hs;
        shoulderY -= 3 * hs;
        frontHandX = 18 * hs;
        frontHandY = shoulderY - 12 * hs;
        backHandX = -20 * hs;
        backHandY = shoulderY - 8 * hs;
      } else {
        bodyLean = 7 * hs;
        frontHandX = 33 * hs;
        frontHandY = shoulderY - 2 * hs + fastWave * 2 * hs;
        backHandX = -12 * hs;
        backHandY = hipY - 2 * hs;
      }
    }
  } else if (isVictory) {
    const bounce = Math.abs(Math.sin(state.frameCount * 0.12)) * 4;
    if (f.id === 'black') {
      bodyLean = 4 * hs;
      spineCurve = -3;
      frontHandX = 16 * hs;
      frontHandY = shoulderY - 26 * hs;
      backHandX = -12 * hs;
      backHandY = shoulderY + 16 * hs;
      leftFootX = -12 * hs;
      rightFootX = 14 * hs;
    } else if (f.id === 'green') {
      shoulderY -= bounce * 0.5;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 20 * hs;
      backHandX = -24 * hs;
      backHandY = shoulderY - 20 * hs;
      leftFootX = -15 * hs;
      rightFootX = 15 * hs;
    } else if (f.id === 'blue') {
      frontHandX = 22 * hs;
      frontHandY = shoulderY - 4 * hs;
      backHandX = -20 * hs;
      backHandY = shoulderY - 4 * hs;
      leftFootX = -7 * hs;
      leftFootY = -6 * hs;
      rightFootX = 8 * hs;
      rightFootY = -10 * hs;
    } else if (f.id === 'white') {
      bodyLean = 3 * hs;
      frontHandX = 22 * hs;
      frontHandY = shoulderY - 24 * hs;
      backHandX = -14 * hs;
      backHandY = shoulderY + 14 * hs;
      leftFootX = -13 * hs;
      rightFootX = 13 * hs;
    } else if (f.id === 'orange') {
      shoulderY -= bounce * 1.4;
      hipY -= bounce * 0.7;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 24 * hs;
      backHandX = -22 * hs;
      backHandY = shoulderY - 18 * hs;
      leftFootX = -13 * hs;
      rightFootX = 13 * hs;
    } else {
      shoulderY -= bounce;
      frontHandX = 32 * hs;
      frontHandY = shoulderY - 22 * hs;
      backHandX = -32 * hs;
      backHandY = shoulderY - 22 * hs;
      leftFootX = -15 * hs;
      rightFootX = 15 * hs;
    }
  } else if (f.state === 'walk') {
    bodyLean = 6 * hs;
    leftFootX = walkSwing * 18 * hs;
    rightFootX = -walkSwing * 18 * hs;
    leftFootY = Math.min(0, Math.cos(f.walkCycle) * 8);
    rightFootY = Math.min(0, -Math.cos(f.walkCycle) * 8);
    frontHandX = 16 * hs - walkSwing * 14 * hs;
    backHandX = -13 * hs + walkSwing * 14 * hs;
  } else if (f.state === 'jump' || f.state === 'fall') {
    const ascending = f.vy < 0;
    leftFootX = -12 * hs;
    leftFootY = ascending ? -10 * hs : -14 * hs;
    rightFootX = 14 * hs;
    rightFootY = ascending ? -18 * hs : -8 * hs;
    frontHandX = 20 * hs;
    frontHandY = shoulderY + (ascending ? -12 : -4) * hs;
    backHandX = -20 * hs;
    backHandY = shoulderY + (ascending ? 6 : -10) * hs;
  } else if (f.state === 'dash') {
    bodyLean = 19 * hs;
    shoulderY += 4 * hs;
    leftFootX = -26 * hs;
    leftFootY = -8 * hs;
    rightFootX = -7 * hs;
    rightFootY = -3 * hs;
    frontHandX = 26 * hs;
    frontHandY = shoulderY + 5 * hs;
    backHandX = -28 * hs;
    backHandY = shoulderY + 10 * hs;
  } else if (f.state === 'block' || f.state === 'blockstun' || f.state === 'parry_success') {
    bodyLean = -5 * hs;
    frontHandX = 22 * hs;
    frontHandY = shoulderY - 6 * hs;
    backHandX = 14 * hs;
    backHandY = shoulderY + 7 * hs;
  } else if (f.state === 'taunt') {
    const wave = Math.sin(f.stateFrame * 0.42);
    if (f.id === 'black') {
      // Cool deadpan lean-back + katana shoulder tap!
      bodyLean = -6 * hs;
      spineCurve = -4 * hs;
      frontHandX = 16 * hs;
      frontHandY = shoulderY - 14 * hs + wave * 3 * hs;
      backHandX = -10 * hs;
      backHandY = hipY - 2 * hs;
    } else if (f.id === 'red') {
      // Chaotic mocking bounce waving arms wide!
      shoulderY -= Math.abs(wave) * 5 * hs;
      hipY -= Math.abs(wave) * 2.5 * hs;
      frontHandX = 32 * hs;
      frontHandY = shoulderY - 18 * hs + wave * 6 * hs;
      backHandX = -32 * hs;
      backHandY = shoulderY - 18 * hs - wave * 6 * hs;
    } else if (f.id === 'green') {
      // Impatient knuckle-crack / chest puff
      bodyLean = 5 * hs;
      frontHandX = 16 * hs;
      frontHandY = shoulderY + 4 * hs + wave * 2 * hs;
      backHandX = 8 * hs;
      backHandY = shoulderY + 8 * hs - wave * 2 * hs;
    } else if (f.id === 'blue') {
      // Stern rulebook wagging finger
      bodyLean = 2 * hs;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 12 * hs + wave * 4 * hs;
      backHandX = -8 * hs;
      backHandY = hipY;
    } else if (f.id === 'orange') {
      // Hyper double-hop fist pump!
      const hop = Math.abs(wave) * 8 * hs;
      shoulderY -= hop;
      hipY -= hop * 0.65;
      frontHandX = 24 * hs;
      frontHandY = shoulderY - 22 * hs;
      backHandX = -22 * hs;
      backHandY = shoulderY - 18 * hs;
    } else {
      // White: disciplined duelist blade salute
      bodyLean = -2 * hs;
      frontHandX = 20 * hs;
      frontHandY = shoulderY - 20 * hs;
      backHandX = -14 * hs;
      backHandY = shoulderY + 12 * hs;
    }
  } else if (f.state === 'focus') {
    bodyLean = 3 * hs;
    shoulderY += 3 * hs;
    frontHandX = 12 * hs;
    frontHandY = shoulderY + 10 * hs;
    backHandX = -12 * hs;
    backHandY = shoulderY + 10 * hs;
  } else if (f.state === 'hitstun' || f.state === 'snared') {
    bodyLean = -15 * hs;
    frontHandX = 17 * hs;
    frontHandY = shoulderY - 14 * hs;
    backHandX = -20 * hs;
    backHandY = shoulderY - 7 * hs;
    leftFootX = -13 * hs;
    rightFootX = 15 * hs;
  } else if (f.state === 'ko') {
    bodyLean = -14 * hs;
    frontHandX = 21 * hs;
    frontHandY = shoulderY - 16 * hs;
    backHandX = -22 * hs;
    backHandY = shoulderY - 11 * hs;
    leftFootX = -15 * hs;
    rightFootX = 17 * hs;
  } else if (f.state === 'attack' && f.activeMove) {
    const active = f.activeMove;
    const m = active.move;
    const isStartup = active.frame <= m.startup;
    const isActive = active.frame > m.startup && active.frame <= m.startup + m.active;
    const isEarlySmear = active.frame > m.startup && active.frame <= m.startup + 3;
    const thrust = isStartup ? -0.78 : isActive ? 1.32 : 0.42;

    if (isStartup) {
      shoulderY += 4 * hs;
      hipY += 3 * hs;
    }

    bodyLean = thrust * 13 * hs;
    if (m.slashStyle === 'upward' || m.slashStyle === 'uppercut') {
      frontHandX = (14 + thrust * 17) * hs;
      frontHandY = shoulderY - (9 + thrust * 38) * hs;
      backHandX = -15 * hs;
      backHandY = shoulderY + 14 * hs;
      smearFromX = 4 * hs;
      smearFromY = shoulderY + 20 * hs;
      drawSmear = isEarlySmear;
    } else if (m.slashStyle === 'downward') {
      frontHandX = (10 + thrust * 12) * hs;
      frontHandY = shoulderY + (19 + thrust * 34) * hs;
      backHandX = -17 * hs;
      backHandY = shoulderY - 14 * hs;
      smearFromX = 22 * hs;
      smearFromY = shoulderY - 14 * hs;
      drawSmear = isEarlySmear;
    } else if (m.slashStyle === 'overhead' || m.slashStyle === 'slam') {
      frontHandX = isStartup ? -6 * hs : (17 + thrust * 23) * hs;
      frontHandY = isStartup ? shoulderY - 40 * hs : shoulderY + (15 + thrust * 17) * hs;
      backHandX = isStartup ? -13 * hs : 11 * hs;
      backHandY = isStartup ? shoulderY - 35 * hs : shoulderY + 13 * hs;
      smearFromX = -6 * hs;
      smearFromY = shoulderY - 38 * hs;
      drawSmear = isEarlySmear;
    } else if (m.hitHeight === 'low') {
      shoulderY += 18 * hs;
      hipY += 13 * hs;
      rightFootX = (21 + thrust * 30) * hs;
      rightFootY = -2;
      frontHandX = (17 + thrust * 26) * hs;
      frontHandY = hipY + 9 * hs;
      smearFromX = -11 * hs;
      smearFromY = hipY + 15 * hs;
      drawSmear = isEarlySmear;
    } else {
      frontHandX = isStartup ? -13 * hs : (20 + thrust * 29) * hs;
      frontHandY = shoulderY + (isStartup ? 8 : 2) * hs;
      backHandX = (-15 - thrust * 8) * hs;
      backHandY = shoulderY + 12 * hs;
      smearFromX = -15 * hs;
      smearFromY = shoulderY - 12 * hs;
      drawSmear = isEarlySmear;
    }
  } else {
    // Character-specific loose VN personality stances with FIXED COLOURS ibisPaint proportions!
    const idleSway = Math.sin(state.frameCount * 0.09 + f.slot * 1.7);
    if (f.id === 'black') {
      // Cool S-slouched posture with relaxed weight shift & fluid katana grip
      bodyLean = (4.2 + idleSway * 1.1) * hs;
      spineCurve = -6.2 * hs;
      hipX = -2.2 * hs;
      leftFootX = -10.5 * hs;
      rightFootX = 11.5 * hs;
      kneeBendX = 6.2 * hs;
      backHandX = -5 * hs;
      backHandY = hipY - 2 * hs;
      backElbowOffsetX = -11 * hs;
      backElbowOffsetY = 6 * hs;
      frontHandX = (18 + idleSway * 1.2) * hs;
      frontHandY = shoulderY + (13 - idleSway * 1.5) * hs;
      frontElbowOffsetX = 4 * hs;
      frontElbowOffsetY = 7 * hs;
    } else if (f.id === 'red') {
      // Short chaotic villain: lively bouncy wide A-stance + waving mischievous arms (\o/)
      const swayY = Math.abs(idleSway) * 2.8 * hs;
      shoulderY -= swayY * 0.7;
      hipY -= swayY * 0.4;
      bodyLean = idleSway * 2.2 * hs;
      spineCurve = -idleSway * 2.4 * hs;
      leftFootX = -14 * hs;
      rightFootX = 14 * hs;
      kneeBendX = 3.5 * hs;
      frontHandX = (31 + idleSway * 2) * hs;
      frontHandY = shoulderY - (13 + idleSway * 3.5) * hs;
      frontElbowOffsetX = 3 * hs;
      frontElbowOffsetY = 6 * hs;
      backHandX = (-31 + idleSway * 2) * hs;
      backHandY = shoulderY - (13 - idleSway * 3.5) * hs;
      backElbowOffsetX = -3 * hs;
      backElbowOffsetY = 6 * hs;
    } else if (f.id === 'green') {
      // Tallest, lanky older-sibling fighter: impatient hunched posture (explodes into wide rage stance during Angry Green!)
      bodyLean = isAngry ? (7.5 + idleSway * 1.5) * hs : -2.2 * hs;
      spineCurve = isAngry ? 4.8 * hs : -4.2 * hs;
      leftFootX = isAngry ? -15 * hs : -8.5 * hs;
      rightFootX = isAngry ? 15 * hs : 9.5 * hs;
      kneeBendX = isAngry ? 7.5 * hs : 3.2 * hs;
      if (isAngry) {
        frontHandX = 27 * hs;
        frontHandY = shoulderY - (8 - Math.abs(idleSway) * 3) * hs;
        frontElbowOffsetX = 8 * hs;
        frontElbowOffsetY = 8 * hs;
        backHandX = -25 * hs;
        backHandY = shoulderY - (8 + Math.abs(idleSway) * 3) * hs;
        backElbowOffsetX = -8 * hs;
        backElbowOffsetY = 8 * hs;
      } else {
        frontHandX = 11 * hs;
        frontHandY = shoulderY + 4 * hs;
        frontElbowOffsetX = 14 * hs;
        frontElbowOffsetY = 12 * hs;
        backHandX = 15 * hs;
        backHandY = shoulderY + 9 * hs;
        backElbowOffsetX = 6 * hs;
        backElbowOffsetY = 16 * hs;
      }
    } else if (f.id === 'blue') {
      // Tall, upright, anxious/telekinetic stance with gentle nervous hand lift & knee tension
      bodyLean = (-1.5 + idleSway * 0.8) * hs;
      spineCurve = -2.2 * hs;
      leftFootX = -7.5 * hs;
      rightFootX = 8.5 * hs;
      kneeBendX = 2.6 * hs;
      frontHandX = (17 + idleSway * 1.4) * hs;
      frontHandY = shoulderY + (5 + idleSway * 2.2) * hs;
      frontElbowOffsetX = 6 * hs;
      frontElbowOffsetY = 10 * hs;
      backHandX = -9 * hs;
      backHandY = shoulderY + 19 * hs;
      backElbowOffsetX = -8 * hs;
      backElbowOffsetY = 6 * hs;
    } else if (f.id === 'orange') {
      // Short, hyper, bouncy little-brother brawler: springy bent knees + animated eager idle hop!
      const hop = Math.abs(Math.sin(state.frameCount * 0.17 + f.slot)) * 4.4;
      shoulderY -= hop;
      hipY -= hop * 0.65;
      bodyLean = 5.5 * hs;
      spineCurve = 3.5 * hs;
      leftFootX = -11 * hs;
      rightFootX = 12 * hs;
      kneeBendX = 10.2 * hs;
      frontHandX = (19 + idleSway * 2) * hs;
      frontHandY = shoulderY + (6 - hop * 0.5) * hs;
      frontElbowOffsetX = 9 * hs;
      frontElbowOffsetY = 8 * hs;
      backHandX = (-18 - idleSway * 2) * hs;
      backHandY = shoulderY + (8 - hop * 0.4) * hs;
      backElbowOffsetX = -8 * hs;
      backElbowOffsetY = 6 * hs;
    } else {
      // White: disciplined, crisp anime-duelist balanced two-hand guard posture!
      bodyLean = 4.2 * hs;
      spineCurve = 2.4 * hs;
      leftFootX = -13.5 * hs;
      rightFootX = 14.5 * hs;
      kneeBendX = 5.8 * hs;
      frontHandX = 21 * hs;
      frontHandY = shoulderY + (8 + idleSway * 1.0) * hs;
      frontElbowOffsetX = 5 * hs;
      frontElbowOffsetY = 8 * hs;
      backHandX = 12 * hs;
      backHandY = shoulderY + 13 * hs;
      backElbowOffsetX = -7 * hs;
      backElbowOffsetY = 11 * hs;
    }
  }

  shoulderX += bodyLean * 0.72;
  // STRICT NO-NECK-GAP RULE: head sits directly onto/overlaps the top of the torso stroke!
  let headX = shoulderX + bodyLean * 0.28;
  let headY = shoulderY - headR * (cfg.hollowHead ? 0.88 : 0.78);

  // Hand-drawn cartoon limb smear fan on early active attack frames!
  if (drawSmear && !isImpactInvert) {
    ctx.save();
    ctx.globalAlpha = 0.40;
    ctx.fillStyle = bodyColor === '#FFFFFF' ? '#0284C7' : bodyColor;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(smearFromX, smearFromY);
    ctx.quadraticCurveTo(
      (smearFromX + frontHandX) * 0.5 + 16 * hs,
      (smearFromY + frontHandY) * 0.5 - 10 * hs,
      frontHandX,
      frontHandY
    );
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, bodyStroke * 0.42);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(smearFromX * 0.82 + shoulderX * 0.18, smearFromY * 0.82 + shoulderY * 0.18);
    ctx.quadraticCurveTo(
      (smearFromX + frontHandX) * 0.5 + 11 * hs,
      (smearFromY + frontHandY) * 0.5 - 6 * hs,
      frontHandX,
      frontHandY
    );
    ctx.stroke();
    ctx.restore();
  }

  // Cutscene Theater 2.0: apply blended expressive acting pose rig (zero effect on live combat!)
  if (cutsceneActor) {
    const csRig = evaluateBlendedCutsceneRig(cutsceneActor, hs, headR, f.walkCycle);
    hipX = csRig.hipX;
    hipY = csRig.hipY;
    shoulderX = csRig.shoulderX;
    shoulderY = csRig.shoulderY;
    spineCurve = csRig.spineCurve;
    headX = csRig.headX;
    headY = csRig.headY;
    leftFootX = csRig.leftFootX;
    leftFootY = csRig.leftFootY;
    rightFootX = csRig.rightFootX;
    rightFootY = csRig.rightFootY;
    kneeBendX = csRig.kneeBendX;
    backHandX = csRig.backHandX;
    backHandY = csRig.backHandY;
    backElbowOffsetX = csRig.backElbowOffsetX;
    backElbowOffsetY = csRig.backElbowOffsetY;
    frontHandX = csRig.frontHandX;
    frontHandY = csRig.frontHandY;
    frontElbowOffsetX = csRig.frontElbowOffsetX;
    frontElbowOffsetY = csRig.frontElbowOffsetY;
  } else if (explorationRig) {
    // Exploration-only smooth walk/sprint/double-jump rig override (zero effect on combat/cutscenes!)
    hipX = explorationRig.hipX;
    hipY = explorationRig.hipY;
    shoulderX = explorationRig.shoulderX;
    shoulderY = explorationRig.shoulderY;
    spineCurve = explorationRig.spineCurve;
    headX = explorationRig.headX;
    headY = explorationRig.headY;
    leftFootX = explorationRig.leftFootX;
    leftFootY = explorationRig.leftFootY;
    rightFootX = explorationRig.rightFootX;
    rightFootY = explorationRig.rightFootY;
    kneeBendX = explorationRig.kneeBendX;
    backHandX = explorationRig.backHandX;
    backHandY = explorationRig.backHandY;
    backElbowOffsetX = explorationRig.backElbowOffsetX;
    backElbowOffsetY = explorationRig.backElbowOffsetY;
    frontHandX = explorationRig.frontHandX;
    frontHandY = explorationRig.frontHandY;
    frontElbowOffsetX = explorationRig.frontElbowOffsetX;
    frontElbowOffsetY = explorationRig.frontElbowOffsetY;
  }

  // Exact ibisPaint body stroke (96/602 * H) — ZERO outer black outline on ALL fighters including White!
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokeLimb = (width: number, drawPath: () => void) => {
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = width;
    drawPath();
    ctx.stroke();
  };

  // Smooth organically-rounded two-bone segment helper (used ONLY by explorationRig to preserve exact bone lengths)
  const traceRoundedTwoBone = (
    ax: number,
    ay: number,
    jx: number,
    jy: number,
    bx: number,
    by: number,
    roundFrac = 0.24
  ) => {
    const p1x = jx + (ax - jx) * roundFrac;
    const p1y = jy + (ay - jy) * roundFrac;
    const p2x = jx + (bx - jx) * roundFrac;
    const p2y = jy + (by - jy) * roundFrac;
    ctx.moveTo(ax, ay);
    ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(jx, jy, p2x, p2y);
    ctx.lineTo(bx, by);
  };

  // Back Arm
  strokeLimb(bodyStroke * 0.94, () => {
    ctx.beginPath();
    if (
      explorationRig &&
      explorationRig.backElbowX !== undefined &&
      explorationRig.backElbowY !== undefined
    ) {
      traceRoundedTwoBone(
        explorationRig.backShoulderX ?? shoulderX,
        explorationRig.backShoulderY ?? shoulderY + 2,
        explorationRig.backElbowX,
        explorationRig.backElbowY,
        backHandX,
        backHandY,
        0.24
      );
    } else {
      ctx.moveTo(shoulderX, shoulderY + 2);
      ctx.quadraticCurveTo(
        (shoulderX + backHandX) * 0.5 + backElbowOffsetX,
        (shoulderY + backHandY) * 0.5 + backElbowOffsetY,
        backHandX,
        backHandY
      );
    }
  });

  // Legs + expressive VN rounded cartoon feet curving naturally outward/forward!
  const footLen = Math.max(5.5, bodyStroke * 0.92);
  const backFootDir =
    explorationRig?.backFootDir !== undefined
      ? explorationRig.backFootDir
      : cutsceneActor?.pose === 'sit_couch' || f.state === 'walk' || f.state === 'dash'
        ? 1
        : -1;
  const frontFootDrop = f.grounded ? 0 : 2.2 * hs;
  strokeLimb(bodyStroke, () => {
    ctx.beginPath();
    if (
      explorationRig &&
      explorationRig.leftKneeX !== undefined &&
      explorationRig.leftKneeY !== undefined
    ) {
      traceRoundedTwoBone(
        hipX,
        hipY,
        explorationRig.leftKneeX,
        explorationRig.leftKneeY,
        leftFootX,
        leftFootY - 1.5,
        0.22
      );
    } else {
      ctx.moveTo(hipX, hipY);
      ctx.quadraticCurveTo(
        (hipX + leftFootX) * 0.5 + kneeBendX * 0.72,
        (hipY + leftFootY) * 0.5,
        leftFootX,
        leftFootY - 1.5
      );
    }
    ctx.quadraticCurveTo(
      leftFootX + backFootDir * footLen * 0.45,
      leftFootY + 0.8 + frontFootDrop * 0.5,
      leftFootX + backFootDir * footLen,
      leftFootY - 0.6 + frontFootDrop
    );

    if (
      explorationRig &&
      explorationRig.rightKneeX !== undefined &&
      explorationRig.rightKneeY !== undefined
    ) {
      traceRoundedTwoBone(
        hipX,
        hipY,
        explorationRig.rightKneeX,
        explorationRig.rightKneeY,
        rightFootX,
        rightFootY - 1.5,
        0.22
      );
    } else {
      ctx.moveTo(hipX, hipY);
      ctx.quadraticCurveTo(
        (hipX + rightFootX) * 0.5 + kneeBendX,
        (hipY + rightFootY) * 0.5,
        rightFootX,
        rightFootY - 1.5
      );
    }
    ctx.quadraticCurveTo(
      rightFootX + footLen * 0.48,
      rightFootY + 0.8 + frontFootDrop * 0.5,
      rightFootX + footLen,
      rightFootY - 0.6 + frontFootDrop
    );
  });

  // Torso Spine (reaches seamlessly into bottom of head — zero neck gap!)
  strokeLimb(bodyStroke * 1.06, () => {
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.quadraticCurveTo(
      (hipX + shoulderX) * 0.5 + spineCurve,
      (hipY + shoulderY) * 0.5,
      shoulderX,
      shoulderY
    );
  });

  // Character Props (Black's Katana/Jail-Orb, White's Duelist Blade, Blue's Rulebook/TK, Red's Claws, Orange's Energy)
  // Kept sheathed during peaceful Free Roam exploration; drawn in Combat & Cutscenes.
  if (!explorationRig) {
    drawFighterWeaponProp(
      ctx,
      f,
      frontHandX,
      frontHandY,
      hs,
      state.frameCount,
      isVictory,
      impactMode,
      activeIntroAnim,
      state.introElapsedFrames,
      cutsceneActor
    );
  }

  // Front Arm
  strokeLimb(bodyStroke * 0.96, () => {
    ctx.beginPath();
    if (
      explorationRig &&
      explorationRig.frontElbowX !== undefined &&
      explorationRig.frontElbowY !== undefined
    ) {
      traceRoundedTwoBone(
        explorationRig.frontShoulderX ?? shoulderX,
        explorationRig.frontShoulderY ?? shoulderY + 2,
        explorationRig.frontElbowX,
        explorationRig.frontElbowY,
        frontHandX,
        frontHandY,
        0.24
      );
    } else {
      ctx.moveTo(shoulderX, shoulderY + 2);
      ctx.quadraticCurveTo(
        (shoulderX + frontHandX) * 0.5 + frontElbowOffsetX,
        (shoulderY + frontHandY) * 0.5 + frontElbowOffsetY,
        frontHandX,
        frontHandY
      );
    }
  });

  // Expressive fist weight pop on Green/Blue/Orange active strikes
  if (
    f.state === 'attack' &&
    f.activeMove &&
    f.activeMove.frame > f.activeMove.move.startup &&
    f.activeMove.frame <= f.activeMove.move.startup + f.activeMove.move.active &&
    (f.id === 'green' || f.id === 'blue' || f.id === 'orange')
  ) {
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(frontHandX, frontHandY, bodyStroke * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic Hand-Drawn Head (sits snugly onto top of torso with zero neck gap!)
  if (cfg.hollowHead) {
    // True transparent hollow ring across Fighting Arenas, Cutscenes, and Exploration so live backdrops show cleanly through!
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = bodyStroke;
    drawOrganicHeadPath(ctx, headX, headY, headR * 0.92, f.id);
    ctx.stroke();
  } else {
    // Pure solid matte head — ZERO outer black outline on ALL solid-head fighters including White!
    ctx.fillStyle = bodyColor;
    drawOrganicHeadPath(ctx, headX, headY, headR, f.id);
    ctx.fill();
  }

  // Expressive Hand-Drawn 3/4 COLOURS Face (exact ibisPaint 48px / 24px brush proportions & reactive state expressions!)
  if (!isFlashing) {
    if (explorationRig && f.id === 'green' && !isAngry) {
      drawExplorationGreenFace(
        ctx,
        headX,
        headY,
        headR,
        explorationRig.expression ?? DEFAULT_EXPLORATION_EXPRESSION,
        explorationRig.storyMood,
        explorationRig.storySpeaking,
        f.stateFrame
      );
    } else {
      drawFighterFace(
        ctx,
        f,
        headX,
        headY,
        headR,
        isAngry,
        isVictory,
        impactMode,
        activeIntroAnim,
        state.introElapsedFrames,
        cutsceneActor,
        explorationRig
      );
    }
  }

  // Mind Control swirling psychic halo above controlled victim's head
  if (!isImpactInvert && f.mindControlFrames > 0) {
    ctx.save();
    const mcPhase = state.frameCount * 0.22;
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(headX, headY - headR - 11, headR * 0.95, 5.2, Math.sin(mcPhase) * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(headX, headY - headR - 18, headR * 0.65, 3.6, -Math.sin(mcPhase) * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // VN Cartoon Emotion Micro-Marks (Active in BOTH Pre-Fight Intros AND Live Combat!)
  if (!isImpactInvert) {
    const t = activeIntroAnim ? state.introElapsedFrames : state.frameCount;
    const showAngerVein =
      isAngry ||
      ((activeIntroAnim === 'crossed_glare' || activeIntroAnim === 'rage_flare') && t % 24 < 16);
    const showSweatDrop =
      activeIntroAnim === 'reason_wave' ||
      activeIntroAnim === 'nervous_tk' ||
      (f.id === 'blue' && (f.state === 'hitstun' || f.state === 'blockstun' || f.hp < f.maxHp * 0.35));
    const showOrangeExclaim =
      f.id === 'orange' &&
      (activeIntroAnim === 'hyper_bounce' ||
        activeIntroAnim === 'stretch_hop' ||
        f.state === 'taunt' ||
        isVictory ||
        (f.state === 'attack' && f.activeMove && f.activeMove.frame <= 14));

    if (showAngerVein) {
      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.7;
      const vx = headX + headR * 0.62;
      const vy = headY - headR * 0.62;
      ctx.beginPath();
      ctx.moveTo(vx - 5, vy - 5);
      ctx.quadraticCurveTo(vx - 1, vy - 1, vx - 6, vy + 2);
      ctx.moveTo(vx + 5, vy - 5);
      ctx.quadraticCurveTo(vx + 1, vy - 1, vx + 6, vy + 2);
      ctx.moveTo(vx - 5, vy + 6);
      ctx.quadraticCurveTo(vx - 1, vy + 2, vx - 6, vy - 1);
      ctx.moveTo(vx + 5, vy + 6);
      ctx.quadraticCurveTo(vx + 1, vy + 2, vx + 6, vy - 1);
      ctx.stroke();
      ctx.restore();
    } else if (showSweatDrop) {
      ctx.save();
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.6;
      const sx = headX - headR * 0.68;
      const sy = headY - headR * 0.35 + (t % 26) * 0.3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6.5);
      ctx.quadraticCurveTo(sx + 5.2, sy + 2, sx, sy + 5.5);
      ctx.quadraticCurveTo(sx - 5.2, sy + 2, sx, sy - 6.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (showOrangeExclaim) {
      ctx.save();
      ctx.strokeStyle = '#EF4444';
      ctx.fillStyle = '#EF4444';
      ctx.lineWidth = 2.8;
      const ex = headX + headR * 0.72;
      const ey = headY - headR * 0.55 - Math.abs(Math.sin(t * 0.22)) * 3;
      ctx.beginPath();
      ctx.moveTo(ex, ey - 8);
      ctx.lineTo(ex - 0.5, ey + 1);
      ctx.moveTo(ex + 6, ey - 7);
      ctx.lineTo(ex + 5, ey + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex - 0.5, ey + 5.2, 1.7, 0, Math.PI * 2);
      ctx.arc(ex + 5, ey + 6.0, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (activeIntroAnim === 'mirror_doubletake' && t >= 26 && t <= 72) {
      ctx.save();
      ctx.scale(f.facing, 1); // Unflip text so '?' reads upright for both P1 and P2!
      ctx.font = '800 22px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      const qx = headX * f.facing;
      const qy = headY - headR - 12;
      const sym = t < 44 ? '?!' : '!';
      ctx.strokeText(sym, qx, qy);
      ctx.fillStyle = '#EC1414';
      ctx.fillText(sym, qx, qy);
      ctx.restore();
    }
  }

  // Block / Telekinetic / Duelist Parry Shield!
  if ((f.state === 'block' || f.state === 'blockstun' || f.state === 'parry_success') && !isImpactInvert) {
    const isBlue = f.id === 'blue';
    const isWhite = f.id === 'white';
    const isParry = f.parryWindowFrames > 0 || f.state === 'parry_success';
    ctx.save();
    ctx.strokeStyle = isParry ? '#F59E0B' : isWhite ? '#0284C7' : isBlue ? '#38BDF8' : '#000000';
    ctx.fillStyle = isParry
      ? 'rgba(245, 158, 11, 0.28)'
      : isWhite
      ? 'rgba(2, 132, 199, 0.24)'
      : isBlue
      ? 'rgba(56, 189, 248, 0.24)'
      : 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = isParry ? 4.4 : 3.2;
    ctx.beginPath();
    ctx.arc(18 * hs, -cfg.hurtboxHeight * 0.5, 42 * hs, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    if (isBlue || isWhite || isParry) {
      ctx.beginPath();
      ctx.arc(14 * hs, -cfg.hurtboxHeight * 0.5, 38 * hs, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.fill();
    }
    ctx.restore();
  }

  // Black's EX Jail-Orb Snare Cage overlay!
  if (f.state === 'snared') {
    ctx.save();
    ctx.strokeStyle = impactMode === 'dark_invert' ? '#FFFFFF' : '#000000';
    ctx.lineWidth = 3.6;
    const cageH = cfg.hurtboxHeight + 16;
    ctx.strokeRect(-30, -cageH + 8, 60, cageH);
    for (let bx = -15; bx <= 15; bx += 15) {
      ctx.beginPath();
      ctx.moveTo(bx, -cageH + 8);
      ctx.lineTo(bx, 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawFighterWeaponProp(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  handX: number,
  handY: number,
  hs: number,
  frameCount: number,
  isVictory: boolean,
  impactMode: ImpactFrameMode,
  activeIntroAnim: IntroAnimKey | null = null,
  introElapsedFrames = 0,
  cutsceneActor?: CutsceneActorRenderState
): void {
  const isAttacking = f.state === 'attack' && f.activeMove !== null;
  const isDarkInvert = impactMode === 'dark_invert';
  const isLightInvert = impactMode === 'light_invert';

  if (f.id === 'black') {
    if (cutsceneActor?.propAction === 'jail_orb') {
      // Spinning dark Jail-Orb levitating above Black's front hand!
      const bob = Math.sin(frameCount * 0.24) * 5;
      ctx.save();
      ctx.translate(handX + 4, handY - 18 + bob);
      ctx.fillStyle = '#09090D';
      ctx.strokeStyle = '#7C3AED';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11 * hs, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16 * hs, 5.5 * hs, frameCount * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (cutsceneActor && cutsceneActor.propAction === 'sword_sheathed') {
      return;
    }
    ctx.save();
    ctx.translate(handX, handY);
    let angle = -0.34;
    if (cutsceneActor?.pose === 'sword_draw') {
      angle = -1.3 + cutsceneActor.bladeDrawProgress * 1.15;
    } else if (cutsceneActor?.pose === 'blade_salute') {
      angle = -1.25;
    } else if (activeIntroAnim === 'katana_point') {
      angle = -0.04;
    } else if (activeIntroAnim === 'katana_glance') {
      angle = -0.78;
    } else if (activeIntroAnim === 'sword_standoff') {
      angle = -0.58 + Math.min(1, introElapsedFrames / 28) * 0.42;
    } else if (activeIntroAnim === 'sigh_hilt') {
      angle = 0.58;
    } else if (isVictory) {
      angle = -Math.PI * 0.46;
    } else if (isAttacking && f.activeMove) {
      const m = f.activeMove.move;
      if (m.slashStyle === 'downward') angle = Math.PI * 0.48;
      else if (m.slashStyle === 'upward' || m.slashStyle === 'uppercut') angle = -Math.PI * 0.42;
      else if (m.slashStyle === 'thrust') angle = 0.02;
      else angle = f.activeMove.frame <= m.startup ? -1.65 : 0.22;
    }
    ctx.rotate(angle);
    // VN-inspired cel-shaded two-tone cartoon sword with crisp fuller ridge & pommel!
    ctx.fillStyle = isDarkInvert ? '#FFFFFF' : '#18181B';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8, -2.8, 11, 5.6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#E11D48';
    ctx.beginPath();
    ctx.roundRect(1.8, -8, 4.4, 16, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#F4F4F5';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6.2, -3.7);
    ctx.lineTo(48 * hs, -2.2);
    ctx.lineTo(56 * hs, 0);
    ctx.lineTo(48 * hs, 2.7);
    ctx.lineTo(6.2, 3.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isDarkInvert && !isLightInvert) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(9, 0.4);
      ctx.lineTo(46 * hs, 0.2);
      ctx.stroke();
    }

    // Sword glint star during sword standoff / katana glance!
    if ((activeIntroAnim === 'sword_standoff' || activeIntroAnim === 'katana_glance') && introElapsedFrames >= 18 && introElapsedFrames <= 44) {
      const gx = 14 + ((introElapsedFrames - 18) / 26) * (36 * hs);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx - 8, 0);
      ctx.lineTo(gx + 8, 0);
      ctx.moveTo(gx, -8);
      ctx.lineTo(gx, 8);
      ctx.stroke();
    }
    ctx.restore();
  } else if (f.id === 'blue') {
    if (
      (isAttacking && f.activeMove?.move.id === 'heavy_neutral') ||
      activeIntroAnim === 'rulebook_hover'
    ) {
      ctx.save();
      ctx.translate(handX + 8, handY);
      const startup = isAttacking && f.activeMove ? f.activeMove.frame <= f.activeMove.move.startup : false;
      ctx.rotate(activeIntroAnim === 'rulebook_hover' ? -0.18 : startup ? -1.05 : 0.45);
      ctx.fillStyle = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#0000FF';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.6;
      ctx.fillRect(-12, -16, 28, 34);
      ctx.strokeRect(-12, -16, 28, 34);
      if (!isDarkInvert && !isLightInvert) {
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(-6, -9, 16, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(11, -14, 5, 30);
      }
      ctx.restore();
    } else if (
      (isAttacking && f.activeMove?.move.category !== 'light') ||
      activeIntroAnim === 'nervous_tk' ||
      (cutsceneActor && (cutsceneActor.propAction === 'tk_glow' || cutsceneActor.tkIntensity > 0.15))
    ) {
      ctx.save();
      ctx.strokeStyle = isDarkInvert ? '#FFFFFF' : '#38BDF8';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(handX + 7, handY, 12 + Math.sin(frameCount * 0.5) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(handX + 7, handY, 19 + Math.cos(frameCount * 0.4) * 2.5, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }
  } else if (f.id === 'white') {
    if (cutsceneActor && cutsceneActor.propAction === 'sword_sheathed') {
      return;
    }
    // White's canon Sonokinesis: crisp acoustic wave rings & directional sound-wave arcs (NO sword!)
    const showSonic =
      isAttacking ||
      isVictory ||
      activeIntroAnim === 'sword_standoff' ||
      activeIntroAnim === 'cold_focus' ||
      activeIntroAnim === 'blade_flourish' ||
      Boolean(
        cutsceneActor &&
          (cutsceneActor.pose === 'blade_salute' ||
            cutsceneActor.pose === 'sword_draw' ||
            cutsceneActor.pose === 'sword_swing' ||
            cutsceneActor.propAction === 'sword_ready')
      );
    if (!showSonic) return;

    ctx.save();
    ctx.translate(handX + 6, handY);
    let angle = 0;
    if (isAttacking && f.activeMove) {
      const m = f.activeMove.move;
      if (m.slashStyle === 'downward') angle = Math.PI * 0.48;
      else if (m.slashStyle === 'upward' || m.slashStyle === 'uppercut') angle = -Math.PI * 0.44;
      else angle = 0;
    } else if (isVictory || cutsceneActor?.pose === 'blade_salute') {
      angle = -0.55;
    }
    ctx.rotate(angle);

    const pulse = Math.sin(frameCount * 0.45) * 2.5;
    const primaryCol = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#0284C7';
    const secondaryCol = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#38BDF8';
    for (let ring = 0; ring < 3; ring++) {
      ctx.strokeStyle = ring === 0 ? primaryCol : secondaryCol;
      ctx.lineWidth = Math.max(1.8, 3.4 - ring * 0.8);
      ctx.beginPath();
      ctx.arc(ring * 8 * hs, 0, (11 + ring * 7 + pulse) * hs, -0.82, 0.82);
      ctx.stroke();
    }
    ctx.fillStyle = primaryCol;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8 * hs, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (f.id === 'orange' && isAttacking) {
    // Non-supernatural comic motion streaks on Orange's fast physical brawling strikes (NO superpowers!)
    ctx.save();
    ctx.translate(handX + 6, handY);
    ctx.strokeStyle = isDarkInvert ? '#FFFFFF' : '#141417';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(-4, s * 6);
      ctx.lineTo(10 + (s === 0 ? 5 : 0), s * 8);
      ctx.stroke();
    }
    ctx.restore();
  } else if (
    f.id === 'red' &&
    (isAttacking || (cutsceneActor && (cutsceneActor.propAction === 'power_steal' || cutsceneActor.powerStealIntensity > 0.15)))
  ) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.strokeStyle = isDarkInvert ? '#FFFFFF' : cutsceneActor ? '#FF0000' : '#000000';
    ctx.lineWidth = 2.8;
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(0, c * 4.5);
      ctx.lineTo(22 * hs, c * 8);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export type ExplorationStoryMood =
  | 'neutral'
  | 'happy'
  | 'annoyed'
  | 'nervous'
  | 'smug'
  | 'focused'
  | 'intense'
  | 'chill';

export interface BlackFacePreset {
  moodKey: 'deadpan' | 'smug' | 'annoyed' | 'intense' | 'focused' | 'happy' | 'nervous';
  browStyle: 'level_heavy' | 'smug_cocked' | 'sharp_v' | 'focused_low' | 'relaxed_dry' | 'tense_raised';
  eyeStyle: 'half_lidded' | 'narrowed_sharp' | 'relaxed_lids' | 'alert_open';
  mouthStyle: 'dry_flat' | 'smug_smirk' | 'scowl' | 'clenched_grit' | 'dry_smile' | 'tense_line' | 'dry_talk';
  usesConfusedOvalMouth: false;
  usesDoubleBarUnderLids: false;
  /** Lid tilt in local 24-unit face coords (positive tilts inward toward nose bridge) */
  leftLidOuterY: number;
  leftLidInnerY: number;
  rightLidInnerY: number;
  rightLidOuterY: number;
  eyeTickBottomY: number;
  browOffsetY: number;
  smirkLift: number;
  talkOpen: number;
}

/**
 * Pure facial expression solver for Black across combat, exploration, and Story Theater.
 * Replaces the legacy cluttered T-bar + bewildered oval O-mouth with a sharp, deadpan,
 * unbothered, sarcastic visual grammar ("Womp womp" energy).
 */
export function resolveBlackFacePreset(
  mood: ExplorationStoryMood | 'attack' | 'dash' | 'victory' | 'parry' = 'neutral',
  speaking = false,
  frameCount = 0
): BlackFacePreset {
  const talkPulse = speaking ? Math.max(0, Math.sin(frameCount * 0.42)) : 0;
  const isTalkingOpen = speaking && talkPulse > 0.28;

  if (mood === 'smug' || mood === 'parry' || mood === 'victory' || mood === 'dash') {
    return {
      moodKey: 'smug',
      browStyle: 'smug_cocked',
      eyeStyle: 'half_lidded',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'smug_smirk',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -5.4,
      leftLidInnerY: -5.1,
      rightLidInnerY: -5.8,
      rightLidOuterY: -6.9,
      eyeTickBottomY: 0.4,
      browOffsetY: -3.2,
      smirkLift: 3.1,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  if (mood === 'annoyed') {
    return {
      moodKey: 'annoyed',
      browStyle: 'sharp_v',
      eyeStyle: 'narrowed_sharp',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'scowl',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -6.6,
      leftLidInnerY: -4.2,
      rightLidInnerY: -4.2,
      rightLidOuterY: -6.6,
      eyeTickBottomY: 0.2,
      browOffsetY: -2.4,
      smirkLift: -1.6,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  if (mood === 'intense' || mood === 'attack') {
    return {
      moodKey: 'intense',
      browStyle: 'sharp_v',
      eyeStyle: 'narrowed_sharp',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'clenched_grit',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -7.4,
      leftLidInnerY: -3.8,
      rightLidInnerY: -3.8,
      rightLidOuterY: -7.4,
      eyeTickBottomY: 0.9,
      browOffsetY: -2.6,
      smirkLift: 1.4,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  if (mood === 'focused') {
    return {
      moodKey: 'focused',
      browStyle: 'focused_low',
      eyeStyle: 'narrowed_sharp',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'dry_flat',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -5.8,
      leftLidInnerY: -4.7,
      rightLidInnerY: -4.7,
      rightLidOuterY: -5.8,
      eyeTickBottomY: 0.2,
      browOffsetY: -2.3,
      smirkLift: 0.4,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  if (mood === 'happy') {
    return {
      moodKey: 'happy',
      browStyle: 'relaxed_dry',
      eyeStyle: 'relaxed_lids',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'dry_smile',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -5.8,
      leftLidInnerY: -6.2,
      rightLidInnerY: -6.2,
      rightLidOuterY: -5.8,
      eyeTickBottomY: 0.5,
      browOffsetY: -3.5,
      smirkLift: 2.6,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  if (mood === 'nervous') {
    return {
      moodKey: 'nervous',
      browStyle: 'tense_raised',
      eyeStyle: 'alert_open',
      mouthStyle: isTalkingOpen ? 'dry_talk' : 'tense_line',
      usesConfusedOvalMouth: false,
      usesDoubleBarUnderLids: false,
      leftLidOuterY: -7.4,
      leftLidInnerY: -8.2,
      rightLidInnerY: -8.2,
      rightLidOuterY: -7.4,
      eyeTickBottomY: 1.4,
      browOffsetY: -3.2,
      smirkLift: -0.6,
      talkOpen: isTalkingOpen ? talkPulse : 0,
    };
  }

  // Default ('neutral' / 'chill'): unmistakable cool, deadpan, unbothered half-lidded look!
  return {
    moodKey: 'deadpan',
    browStyle: 'level_heavy',
    eyeStyle: 'half_lidded',
    mouthStyle: isTalkingOpen ? 'dry_talk' : 'dry_flat',
    usesConfusedOvalMouth: false,
    usesDoubleBarUnderLids: false,
    leftLidOuterY: -5.5,
    leftLidInnerY: -5.2,
    rightLidInnerY: -5.2,
    rightLidOuterY: -5.6,
    eyeTickBottomY: 0.3,
    browOffsetY: -2.9,
    smirkLift: mood === 'chill' ? 1.5 : 1.0,
    talkOpen: isTalkingOpen ? talkPulse : 0,
  };
}

function drawReworkedBlackFace(
  ctx: CanvasRenderingContext2D,
  eyeCol: string,
  mainBrush: number,
  smallBrush: number,
  preset: BlackFacePreset,
  lookY = 0,
  isBlinking = false
): void {
  ctx.strokeStyle = eyeCol;
  ctx.fillStyle = eyeCol;

  // 1. Sleek single-stroke brow/half-lid grammar (ZERO double-stacked parallel forehead bars!)
  if (isBlinking) {
    // Cool, unhurried closed-lid blink in Free Roam
    ctx.lineWidth = mainBrush * 0.98;
    ctx.beginPath();
    ctx.moveTo(-11.0, -1.8 + lookY);
    ctx.lineTo(-1.8, -1.5 + lookY);
    ctx.moveTo(2.0, -1.5 + lookY);
    ctx.lineTo(11.4, -1.9 + lookY);
    ctx.stroke();
  } else if (preset.eyeStyle === 'alert_open') {
    // Rare nervous/alert state: single crisp raised brows over open vertical eyes
    ctx.lineWidth = smallBrush * 1.25;
    ctx.beginPath();
    ctx.moveTo(-10.8, -9.8 + lookY);
    ctx.quadraticCurveTo(-6.2, -12.4 + lookY, -2.0, -10.4 + lookY);
    ctx.moveTo(2.0, -10.4 + lookY);
    ctx.quadraticCurveTo(6.4, -12.4 + lookY, 11.2, -9.8 + lookY);
    ctx.stroke();

    ctx.lineWidth = mainBrush * 0.96;
    ctx.beginPath();
    ctx.moveTo(-5.8, -6.0 + lookY);
    ctx.lineTo(-5.8, preset.eyeTickBottomY + 0.8 + lookY);
    ctx.moveTo(6.4, -6.0 + lookY);
    ctx.lineTo(6.4, preset.eyeTickBottomY + 0.8 + lookY);
    ctx.stroke();
  } else {
    // Bold single heavy half-lid brows (sleek, unbothered, instantly legible at any scale!)
    ctx.lineWidth = mainBrush * 0.98;
    ctx.beginPath();
    if (preset.browStyle === 'smug_cocked') {
      // Deadpan flat left half-lid + subtly cocked sarcastic arched right brow-lid ("Womp womp")
      ctx.moveTo(-11.2, preset.leftLidOuterY + lookY);
      ctx.lineTo(-1.8, preset.leftLidInnerY + lookY);
      ctx.moveTo(2.0, preset.rightLidInnerY - 0.6 + lookY);
      ctx.quadraticCurveTo(7.4, preset.rightLidOuterY - 3.0 + lookY, 12.2, preset.rightLidOuterY + 0.4 + lookY);
    } else if (preset.browStyle === 'sharp_v') {
      // Fierce single V-slash lids for annoyed / intense / attack
      ctx.moveTo(-11.6, preset.leftLidOuterY - 1.2 + lookY);
      ctx.lineTo(-1.4, preset.leftLidInnerY + 0.6 + lookY);
      ctx.moveTo(1.8, preset.rightLidInnerY + 0.6 + lookY);
      ctx.lineTo(12.2, preset.rightLidOuterY - 1.2 + lookY);
    } else if (preset.browStyle === 'relaxed_dry') {
      // Slightly relaxed cool half-lids for rare dry amusement
      ctx.moveTo(-10.8, preset.leftLidOuterY + 0.3 + lookY);
      ctx.quadraticCurveTo(-6.2, preset.leftLidInnerY - 1.2 + lookY, -1.8, preset.leftLidInnerY + 0.2 + lookY);
      ctx.moveTo(2.0, preset.rightLidInnerY + 0.2 + lookY);
      ctx.quadraticCurveTo(6.8, preset.rightLidOuterY - 1.2 + lookY, 11.6, preset.rightLidOuterY + 0.3 + lookY);
    } else {
      // Classic deadpan / chill / focused sleek horizontal half-lids
      ctx.moveTo(-11.2, preset.leftLidOuterY + lookY);
      ctx.lineTo(-1.8, preset.leftLidInnerY + lookY);
      ctx.moveTo(2.0, preset.rightLidInnerY + lookY);
      ctx.lineTo(11.8, preset.rightLidOuterY + lookY);
    }
    ctx.stroke();

    // Crisp vertical pupil ticks tucked cleanly underneath the heavy half-lids
    const leftEyeTopY = (preset.leftLidOuterY + preset.leftLidInnerY) * 0.5 + 0.5 + lookY;
    const rightEyeTopY = (preset.rightLidInnerY + preset.rightLidOuterY) * 0.5 + 0.5 + lookY;
    ctx.lineWidth = mainBrush * 0.92;
    ctx.beginPath();
    ctx.moveTo(-6.0, leftEyeTopY);
    ctx.lineTo(-6.0, preset.eyeTickBottomY + 1.2 + lookY);
    ctx.moveTo(6.8, rightEyeTopY);
    ctx.lineTo(6.8, preset.eyeTickBottomY + 1.2 + lookY);
    ctx.stroke();
  }

  // 3. Sharp, sarcastic / unbothered mouth (ZERO confused oval O-mouth!)
  ctx.lineWidth = mainBrush * 0.86;
  if (preset.mouthStyle === 'dry_talk') {
    // Crisp slanted talking mouth bar/capsule so Black stays cool even mid-sentence
    const openH = 1.8 + preset.talkOpen * 2.4;
    ctx.beginPath();
    ctx.moveTo(-4.8, 9.0);
    ctx.quadraticCurveTo(1.2, 9.2 + openH, 7.6, 8.2 - preset.smirkLift * 0.35);
    ctx.quadraticCurveTo(1.2, 8.6 - openH * 0.25, -4.8, 9.0);
    ctx.closePath();
    ctx.fill();
  } else if (preset.mouthStyle === 'smug_smirk') {
    // Iconic cocky lopsided "Womp womp" smirk
    ctx.beginPath();
    ctx.moveTo(-4.6, 9.6);
    ctx.quadraticCurveTo(2.4, 10.6, 8.8, 6.2);
    ctx.stroke();
  } else if (preset.mouthStyle === 'dry_smile') {
    // Rare dry amused half-smile
    ctx.beginPath();
    ctx.moveTo(-4.8, 9.0);
    ctx.quadraticCurveTo(1.6, 12.2, 8.0, 7.6);
    ctx.stroke();
  } else if (preset.mouthStyle === 'scowl') {
    // Tight unimpressed downward scowl
    ctx.beginPath();
    ctx.moveTo(-5.2, 10.2);
    ctx.quadraticCurveTo(0.8, 7.8, 7.0, 10.6);
    ctx.stroke();
  } else if (preset.mouthStyle === 'clenched_grit') {
    // Fierce confident combat smirk-grit bar
    ctx.beginPath();
    ctx.moveTo(-5.6, 9.4);
    ctx.lineTo(6.8, 7.8);
    ctx.lineTo(5.6, 10.8);
    ctx.lineTo(-4.8, 11.4);
    ctx.closePath();
    ctx.fill();
  } else if (preset.mouthStyle === 'tense_line') {
    ctx.beginPath();
    ctx.moveTo(-5.0, 9.8);
    ctx.quadraticCurveTo(0.8, 8.8, 6.6, 9.8);
    ctx.stroke();
  } else {
    // Default cool deadpan dry line with micro-upturn
    ctx.beginPath();
    ctx.moveTo(-4.8, 9.4);
    ctx.quadraticCurveTo(1.2, 9.7, 7.2, 8.4 - preset.smirkLift * 0.25);
    ctx.stroke();
  }
}

function drawFighterFace(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  hx: number,
  hy: number,
  r: number,
  isAngry: boolean,
  isVictory: boolean,
  impactMode: ImpactFrameMode,
  activeIntroAnim: IntroAnimKey | null = null,
  introElapsedFrames = 0,
  cutsceneActor?: CutsceneActorRenderState,
  explorationRig?: ExplorationPoseOverride
): void {
  const isKo = f.state === 'ko';
  const isHurt = f.state === 'hitstun' || f.state === 'snared';
  const isParryWin =
    f.state === 'parry_success' ||
    f.state === 'taunt' ||
    activeIntroAnim === 'katana_glance' ||
    activeIntroAnim === 'sarcastic_shrug';
  const isBlock = f.state === 'block' || f.state === 'blockstun';
  const isDash = f.state === 'dash';
  const isJump = f.state === 'jump' || f.state === 'fall';
  const isWalk = f.state === 'walk';
  const isFocus = f.state === 'focus' || (activeIntroAnim === 'sigh_hilt' && introElapsedFrames % 48 > 20);
  const isAttacking =
    f.state === 'attack' ||
    activeIntroAnim === 'rage_flare' ||
    activeIntroAnim === 'sword_standoff' ||
    activeIntroAnim === 'cold_focus';
  const isStartup = isAttacking && f.activeMove !== null && f.activeMove.frame <= f.activeMove.move.startup;

  const isDarkInvert = impactMode === 'dark_invert';
  const isLightInvert = impactMode === 'light_invert';

  // Exact ibisPaint face brush weights in normalized 24-unit face coordinate space (H = 48 in local space):
  // Main Eyes/Mouth/Eyebrows = 48/602 * 48 = 3.83 | Smaller Facial Features = 24/602 * 48 = 1.91
  const mainBrush = 48 * IBIS_MAIN_FACE_RATIO;
  const smallBrush = 48 * IBIS_SMALL_FACE_RATIO;
  const scale = r / 24;

  ctx.save();
  // Authentic COLOURS 3/4 directional face offset toward facing side (or glancing back over shoulder in cutscenes!)
  const baseFaceOffsetX =
    f.id === 'red'
      ? r * 0.06
      : f.id === 'green'
      ? r * 0.28
      : f.id === 'blue'
      ? r * 0.24
      : f.id === 'orange'
      ? r * 0.22
      : f.id === 'white'
      ? r * 0.18
      : r * 0.20;
  const faceOffsetX = cutsceneActor?.lookBack ? -baseFaceOffsetX * 0.75 : baseFaceOffsetX;
  const listenGazeX =
    cutsceneActor && cutsceneActor.listenPulse > 0.05
      ? cutsceneActor.listenReaction === 'glance'
        ? 1.9 * cutsceneActor.listenPulse
        : cutsceneActor.listenReaction === 'scoff' || cutsceneActor.listenReaction === 'eye_roll'
          ? -1.4 * cutsceneActor.listenPulse
          : 0
      : 0;
  const listenGazeY =
    cutsceneActor && cutsceneActor.listenPulse > 0.05 && cutsceneActor.listenReaction === 'eye_roll'
      ? -2.2 * cutsceneActor.listenPulse
      : cutsceneActor
        ? cutsceneActor.headNod * 1.1
        : 0;

  ctx.translate(hx + faceOffsetX + listenGazeX, hy + listenGazeY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Cutscene Theater 2.0: Expressive 10-emotion stage facial acting + live speech mouth animation!
  if (cutsceneActor && !isDarkInvert && !isLightInvert) {
    const faceCol = f.id === 'black' ? '#FFFFFF' : f.id === 'red' ? '#FF0000' : '#000000';
    const emo = cutsceneActor.emotion;
    const talkOpen = cutsceneActor.speaking ? cutsceneActor.speakPulse : 0;
    ctx.strokeStyle = faceCol;
    ctx.fillStyle = faceCol;

    // Red keeps his iconic unhinged wide grin & dot eyes, modulated by emotion & speech
    if (f.id === 'red') {
      ctx.lineWidth = smallBrush * 1.1;
      if (emo === 'defeated') {
        // X-X eyes
        ctx.beginPath();
        ctx.moveTo(-7.5, -6);
        ctx.lineTo(-2.5, -1);
        ctx.moveTo(-2.5, -6);
        ctx.lineTo(-7.5, -1);
        ctx.moveTo(2.5, -6);
        ctx.lineTo(7.5, -1);
        ctx.moveTo(7.5, -6);
        ctx.lineTo(2.5, -1);
        ctx.stroke();
      } else {
        const eyeR = emo === 'shocked' ? 3.2 : 2.3;
        ctx.beginPath();
        ctx.arc(-4.8, -4.2, eyeR, 0, Math.PI * 2);
        ctx.arc(5.2, -4.2, eyeR, 0, Math.PI * 2);
        ctx.fill();
        if (emo === 'angry' || emo === 'frustrated') {
          ctx.lineWidth = mainBrush * 0.72;
          ctx.beginPath();
          ctx.moveTo(-9, -9.5);
          ctx.lineTo(-2, -6.5);
          ctx.moveTo(9, -9.5);
          ctx.lineTo(2, -6.5);
          ctx.stroke();
        }
      }
      ctx.lineWidth = mainBrush * 0.85;
      if (emo === 'shocked' || emo === 'defeated' || emo === 'disappointed') {
        ctx.beginPath();
        ctx.ellipse(0.5, 7.5, 4.6, 3.8 + talkOpen * 2.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (talkOpen > 0.25) {
        ctx.beginPath();
        ctx.moveTo(-10.5, 4.5);
        ctx.quadraticCurveTo(0.5, 13.5 + talkOpen * 5.5, 10.5, 4.5);
        ctx.quadraticCurveTo(0.5, 6.2, -10.5, 4.5);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-10.5, 4.5);
        ctx.quadraticCurveTo(0.5, 13.5, 10.5, 4.5);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Black keeps his signature sharp, deadpan, sarcastic half-lidded face across all Cutscene Theater emotions!
    if (f.id === 'black') {
      if (emo === 'defeated') {
        ctx.lineWidth = mainBrush * 0.92;
        ctx.beginPath();
        ctx.moveTo(-8.5, -6.5);
        ctx.lineTo(-2.5, -0.5);
        ctx.moveTo(-2.5, -6.5);
        ctx.lineTo(-8.5, -0.5);
        ctx.moveTo(2.5, -6.5);
        ctx.lineTo(8.5, -0.5);
        ctx.moveTo(8.5, -6.5);
        ctx.lineTo(2.5, -0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5.0, 9.6);
        ctx.quadraticCurveTo(0.8, 7.8, 6.6, 10.2);
        ctx.stroke();
      } else {
        const mappedMood: ExplorationStoryMood =
          emo === 'smug'
            ? 'smug'
            : emo === 'angry'
              ? 'intense'
              : emo === 'frustrated' || emo === 'disappointed'
                ? 'annoyed'
                : emo === 'shocked' || emo === 'nervous'
                  ? 'nervous'
                  : emo === 'excited'
                    ? 'happy'
                    : emo === 'unimpressed'
                      ? 'chill'
                      : 'neutral';
        const preset = resolveBlackFacePreset(mappedMood, talkOpen > 0.22, f.stateFrame);
        if (talkOpen > 0.22) {
          preset.mouthStyle = 'dry_talk';
          preset.talkOpen = talkOpen;
        }
        drawReworkedBlackFace(ctx, faceCol, mainBrush, smallBrush, preset, 0);
      }
      ctx.restore();
      return;
    }

    // All solid-head COLOURS fighters (Blue, Green, Orange, White)
    if (emo === 'defeated') {
      // Dizzy X-X eyes + slack mouth
      ctx.lineWidth = mainBrush * 0.92;
      ctx.beginPath();
      ctx.moveTo(-8.5, -6.5);
      ctx.lineTo(-2.5, -0.5);
      ctx.moveTo(-2.5, -6.5);
      ctx.lineTo(-8.5, -0.5);
      ctx.moveTo(2.5, -6.5);
      ctx.lineTo(8.5, -0.5);
      ctx.moveTo(8.5, -6.5);
      ctx.lineTo(2.5, -0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0.5, 9.5, 4.2, 3.8 + talkOpen * 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (emo === 'unimpressed' || emo === 'disappointed') {
      // Half-lidded deadpan horizontal brows + flat/slanted eyes + flat mouth!
      ctx.lineWidth = mainBrush * 0.95;
      ctx.beginPath();
      ctx.moveTo(-9.5, -5.5);
      ctx.lineTo(-1.5, -5.5);
      ctx.moveTo(1.5, -5.5);
      ctx.lineTo(9.5, -5.5);
      ctx.stroke();
      ctx.lineWidth = mainBrush * 0.85;
      ctx.beginPath();
      ctx.moveTo(-5.2, -5.2);
      ctx.lineTo(-5.2, 0.2);
      ctx.moveTo(5.2, -5.2);
      ctx.lineTo(5.2, 0.2);
      ctx.stroke();
      if (talkOpen > 0.25) {
        ctx.beginPath();
        ctx.ellipse(0.5, 9.2, 4.8, 2.2 + talkOpen * 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-5.5, 9.2);
        ctx.lineTo(6.2, emo === 'disappointed' ? 10.6 : 8.5);
        ctx.stroke();
      }
    } else if (emo === 'angry' || emo === 'frustrated') {
      // Sharp V-angled angry eyebrows + intense eyes + shouting/scowling mouth!
      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      ctx.moveTo(-10.5, -9.8);
      ctx.lineTo(-1.5, -5.2);
      ctx.moveTo(10.5, -9.8);
      ctx.lineTo(1.5, -5.2);
      ctx.stroke();
      ctx.lineWidth = mainBrush * 0.92;
      ctx.beginPath();
      ctx.moveTo(-5.2, -4.5);
      ctx.lineTo(-5.2, 1.8);
      ctx.moveTo(5.2, -4.5);
      ctx.lineTo(5.2, 1.8);
      ctx.stroke();
      if (talkOpen > 0.18 || emo === 'angry') {
        ctx.beginPath();
        ctx.ellipse(0.5, 9.5, 6.2, 3.6 + talkOpen * 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-6, 11);
        ctx.quadraticCurveTo(0.5, 6.5, 7, 11);
        ctx.stroke();
      }
    } else if (emo === 'shocked' || emo === 'nervous') {
      // Raised worried brows + wide eyes + tense O / wavy mouth!
      ctx.lineWidth = mainBrush * 0.85;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(-5.5, -12, -1.5, -9.5);
      ctx.moveTo(1.5, -9.5);
      ctx.quadraticCurveTo(5.5, -12, 10, -8);
      ctx.stroke();
      if (emo === 'shocked') {
        ctx.beginPath();
        ctx.arc(-5, -2.5, 3.8, 0, Math.PI * 2);
        ctx.arc(5.5, -2.5, 3.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-5, -2.5, 1.5, 0, Math.PI * 2);
        ctx.arc(5.5, -2.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineWidth = mainBrush * 0.9;
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.lineTo(-5, 1.5);
        ctx.moveTo(5.2, -5);
        ctx.lineTo(5.2, 1.5);
        ctx.stroke();
      }
      if (emo === 'shocked' || talkOpen > 0.25) {
        ctx.beginPath();
        ctx.ellipse(0.5, 9.5, 4.5, 4.2 + talkOpen * 3.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-6, 10);
        ctx.quadraticCurveTo(-2, 7.2, 1, 10);
        ctx.quadraticCurveTo(4, 12.2, 7, 9.2);
        ctx.stroke();
      }
    } else if (emo === 'smug') {
      // One raised eyebrow + half-lidded confident gaze + cocky side smirk!
      ctx.lineWidth = mainBrush * 0.9;
      ctx.beginPath();
      ctx.moveTo(-9.5, -6.5);
      ctx.lineTo(-1.8, -5.2);
      ctx.moveTo(1.8, -8.8);
      ctx.quadraticCurveTo(6, -11.5, 10, -7.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5.2, -4.5);
      ctx.lineTo(-5.2, 1.2);
      ctx.moveTo(5.2, -4.8);
      ctx.lineTo(5.2, 1.2);
      ctx.stroke();
      if (talkOpen > 0.25) {
        ctx.beginPath();
        ctx.moveTo(-6, 7.5);
        ctx.quadraticCurveTo(1.5, 13.5 + talkOpen * 3.5, 8.5, 5.8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-5.5, 9.2);
        ctx.quadraticCurveTo(2, 11.2, 8.5, 5.8);
        ctx.stroke();
      }
    } else if (emo === 'excited') {
      // Bright wide vertical eyes + energetic open grin!
      ctx.lineWidth = mainBrush * 0.95;
      ctx.beginPath();
      ctx.moveTo(-5.2, -6.5);
      ctx.lineTo(-5.2, 1.6);
      ctx.moveTo(5.2, -6.5);
      ctx.lineTo(5.2, 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7.5, 6.2);
      ctx.quadraticCurveTo(0.5, 14.5 + talkOpen * 4.5, 8.5, 6.2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Crisp neutral COLOURS eyes + relaxed talking mouth
      ctx.lineWidth = mainBrush * 0.95;
      ctx.beginPath();
      ctx.moveTo(-5.2, -5.8);
      ctx.lineTo(-5.2, 1.2);
      ctx.moveTo(5.2, -5.8);
      ctx.lineTo(5.2, 1.2);
      ctx.stroke();
      if (talkOpen > 0.25) {
        ctx.beginPath();
        ctx.ellipse(0.5, 9.2, 4.6, 2.5 + talkOpen * 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-4.8, 8.8);
        ctx.quadraticCurveTo(0.5, 10.6, 5.6, 8.2);
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  // Helper: shared reactive expressions (KO X-X, Hitstun Shock/Wince, Parry Smug Grin, Block Brace, Focus)
  const drawSharedReaction = (col: string, allowFloatingBrow?: () => void): boolean => {
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    if (allowFloatingBrow) allowFloatingBrow();

    if (isKo) {
      // Classic dizzy X X eyes + slack open mouth
      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      ctx.moveTo(-9, -6.5);
      ctx.lineTo(-2.2, 0.5);
      ctx.moveTo(-2.2, -6.5);
      ctx.lineTo(-9, 0.5);
      ctx.moveTo(2.2, -6.5);
      ctx.lineTo(9, 0.5);
      ctx.moveTo(9, -6.5);
      ctx.lineTo(2.2, 0.5);
      ctx.stroke();

      ctx.lineWidth = mainBrush * 0.9;
      ctx.beginPath();
      ctx.ellipse(0.5, 10, 4.6, 5.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      return true;
    }

    if (isHurt) {
      // Wide-eyed shock / tight impact wince!
      if (f.id === 'blue' || f.id === 'orange') {
        ctx.lineWidth = mainBrush * 0.85;
        ctx.beginPath();
        ctx.arc(-5, -2.5, 4.0, 0, Math.PI * 2);
        ctx.arc(5.5, -2.5, 4.0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-5, -2.5, smallBrush * 0.75, 0, Math.PI * 2);
        ctx.arc(5.5, -2.5, smallBrush * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0.5, 10.2, 5.0, 6.0, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineWidth = mainBrush;
        ctx.beginPath();
        ctx.moveTo(-9.5, -6.5);
        ctx.lineTo(-2.5, -1);
        ctx.lineTo(-9.5, 4.2);
        ctx.moveTo(9.5, -6.5);
        ctx.lineTo(2.5, -1);
        ctx.lineTo(9.5, 4.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0.5, 10.2, 4.2, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    if (isParryWin) {
      // Cocky smug parry grin + raised eyebrow!
      ctx.lineWidth = mainBrush * 0.92;
      ctx.beginPath();
      ctx.moveTo(-10, -9.5);
      ctx.quadraticCurveTo(-5.5, -12.5, -1, -8.5);
      ctx.moveTo(3, -10.5);
      ctx.quadraticCurveTo(8, -14, 12.5, -9);
      ctx.stroke();

      // Half-lidded confident eyes
      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      ctx.moveTo(-8, -3.5);
      ctx.lineTo(-2, -3.5);
      ctx.moveTo(3, -4.0);
      ctx.lineTo(9.5, -4.0);
      ctx.stroke();
      ctx.lineWidth = smallBrush * 1.1;
      ctx.beginPath();
      ctx.moveTo(-5, -3.5);
      ctx.lineTo(-5, 1.5);
      ctx.moveTo(6.5, -4.0);
      ctx.lineTo(6.5, 1.2);
      ctx.stroke();

      // Smug asymmetrical smirk!
      ctx.lineWidth = mainBrush * 0.95;
      ctx.beginPath();
      ctx.moveTo(-4, 9.5);
      ctx.quadraticCurveTo(3.5, 14.5, 10.5, 6.2);
      ctx.stroke();
      return true;
    }

    if (isBlock) {
      // Braced defensive wince + gritted mouth
      ctx.lineWidth = mainBrush * 0.95;
      ctx.beginPath();
      ctx.moveTo(-9.5, -8.5);
      ctx.lineTo(-2, -5.2);
      ctx.moveTo(10.5, -8.5);
      ctx.lineTo(3, -5.2);
      ctx.stroke();

      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      ctx.moveTo(-5, -2.5);
      ctx.lineTo(-5, 2.5);
      ctx.moveTo(6, -2.5);
      ctx.lineTo(6, 2.5);
      ctx.stroke();

      ctx.lineWidth = mainBrush * 0.85;
      ctx.beginPath();
      ctx.moveTo(-4.5, 9.5);
      ctx.lineTo(6.5, 9.0);
      ctx.stroke();
      return true;
    }

    if (isFocus) {
      // Calm meditative closed eyes
      ctx.lineWidth = mainBrush * 0.9;
      ctx.beginPath();
      ctx.moveTo(-9, -2);
      ctx.quadraticCurveTo(-5.5, 1, -2, -2);
      ctx.moveTo(2, -2);
      ctx.quadraticCurveTo(5.5, 1, 9, -2);
      ctx.stroke();
      return true;
    }

    return false;
  };

  // Update 2D.9 (B3): Exploration-only facial modulation (strictly gated on explorationRig so combat faces remain 100% untouched)
  const isExploration = Boolean(explorationRig);
  const exp = explorationRig?.expression;
  const expBlink = Boolean(isExploration && exp?.isBlinking && !explorationRig?.storySpeaking);
  const expFocus = isExploration ? (exp?.focus ?? 0) : 0;
  const expAirDir = isExploration ? (exp?.airDir ?? 0) : 0;
  const expLand = isExploration ? (exp?.landImpact ?? 0) : 0;
  const expLookY = isExploration ? -expAirDir * 1.45 + expLand * 1.15 : 0;

  // ==================== 1. RED (#FF0000 inside transparent hollow head) ====================
  if (f.id === 'red') {
    const col = isDarkInvert ? '#FFFFFF' : isLightInvert ? '#000000' : '#FF0000';
    if (drawSharedReaction(col)) {
      ctx.restore();
      return;
    }

    ctx.fillStyle = col;
    ctx.strokeStyle = col;

    // Wide-set crisp crimson dot eyes (ibisPaint 24px smaller-feature size!)
    const dotR = smallBrush * 1.18;
    const eyeY = (isJump ? -5.0 : -3.8) + (isExploration ? expLookY * 0.72 : 0);
    if (expBlink || (isExploration && expLand > 0.42)) {
      ctx.lineWidth = smallBrush * 1.35;
      ctx.beginPath();
      ctx.moveTo(-8.2, eyeY + 0.4);
      ctx.quadraticCurveTo(-5.6, eyeY - 1.2, -3.0, eyeY + 0.4);
      ctx.moveTo(3.0, eyeY + 0.4);
      ctx.quadraticCurveTo(5.6, eyeY - 1.2, 8.2, eyeY + 0.4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-5.6, eyeY, dotR, 0, Math.PI * 2);
      ctx.arc(5.6, eyeY, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cocky mischievous brows on attack / dash / victory / story mood / exploration sprint
    const rMood = explorationRig?.storyMood;
    const rTalk = Boolean(explorationRig?.storySpeaking) && Math.sin(f.stateFrame * 0.42) > 0.25;
    if (
      isAttacking ||
      isDash ||
      isVictory ||
      rMood === 'annoyed' ||
      rMood === 'intense' ||
      rMood === 'smug' ||
      (isExploration && (expFocus > 0.42 || expLand > 0.35))
    ) {
      ctx.lineWidth = smallBrush * 1.3;
      ctx.beginPath();
      ctx.moveTo(-10.5, -10.5 + expLookY * 0.5);
      ctx.lineTo(-2.5, -7.2 + expLookY * 0.5);
      ctx.moveTo(10.5, -10.5 + expLookY * 0.5);
      ctx.lineTo(2.5, -7.2 + expLookY * 0.5);
      ctx.stroke();
    }

    // Iconic wide mischievous sweeping grin (opens slightly when speaking in Story Theater!)
    ctx.lineWidth = mainBrush * 0.95;
    if (rTalk) {
      ctx.beginPath();
      ctx.moveTo(-10.2, 4.2);
      ctx.quadraticCurveTo(0, 15.2, 10.2, 4.2);
      ctx.quadraticCurveTo(0, 6.2, -10.2, 4.2);
      ctx.fill();
    } else {
      ctx.beginPath();
      const grinR =
        isAttacking || isVictory || rMood === 'smug' || expFocus > 0.5
          ? 12.0
          : isDash
            ? 11.6
            : 11.0;
      ctx.arc(0, 1.0 + expLookY * 0.35, grinR, 0.14, Math.PI - 0.14);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // ==================== 2. BLACK (#FFFFFF features on pure #000000) ====================
  if (f.id === 'black') {
    const eyeCol = isDarkInvert ? '#000000' : '#FFFFFF';

    if (drawSharedReaction(eyeCol)) {
      ctx.restore();
      return;
    }

    const lookY = (isJump ? -1.4 : 0) + (isExploration ? expLookY * 0.72 : 0);
    const storyMood = explorationRig?.storyMood;
    const storySpeaking = Boolean(explorationRig?.storySpeaking);
    const resolvedMood: ExplorationStoryMood | 'attack' | 'dash' | 'victory' | 'parry' = storyMood
      ? storyMood
      : isParryWin
        ? 'parry'
        : isVictory
          ? 'victory'
          : isAttacking
            ? 'attack'
            : isDash
              ? 'dash'
              : isExploration && expFocus > 0.45
                ? 'focused'
                : isWalk
                  ? 'focused'
                  : 'neutral';
    const preset = resolveBlackFacePreset(resolvedMood, storySpeaking, f.stateFrame);
    drawReworkedBlackFace(
      ctx,
      eyeCol,
      mainBrush,
      smallBrush,
      preset,
      lookY,
      expBlink || (isExploration && expLand > 0.45)
    );

    ctx.restore();
    return;
  }

  // ==================== 3. GREEN (#000000 features on #32CD32) ====================
  if (f.id === 'green') {
    const eyeCol = isDarkInvert
      ? '#000000'
      : isLightInvert
      ? '#FFFFFF'
      : isAngry
      ? '#FF0000'
      : '#000000';

    if (drawSharedReaction(eyeCol)) {
      ctx.restore();
      return;
    }

    ctx.strokeStyle = eyeCol;
    ctx.fillStyle = eyeCol;

    if (isAngry) {
      // Furious jagged-brow scowl + roaring mouth during Angry Green!
      ctx.lineWidth = mainBrush * 1.1;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(-4, -9.5);
      ctx.lineTo(2, -4.5);
      ctx.moveTo(15, -13);
      ctx.lineTo(9, -10);
      ctx.lineTo(5, -4.8);
      ctx.stroke();

      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      ctx.moveTo(-3.5, -3);
      ctx.lineTo(-2.8, 4.2);
      ctx.moveTo(7.8, -3.5);
      ctx.lineTo(8.4, 3.6);
      ctx.stroke();

      // Roaring mouth with jagged teeth!
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(-7.5, 6.5, 17, 9.0, 3);
      ctx.fill();
      if (!isDarkInvert) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-6, 7.5);
        ctx.lineTo(-3, 10.5);
        ctx.lineTo(0, 7.5);
        ctx.lineTo(3, 10.5);
        ctx.lineTo(6, 7.5);
        ctx.lineTo(8, 7.5);
        ctx.lineTo(8, 7.2);
        ctx.lineTo(-6, 7.2);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Story/Exploration mood modulation for Green when acting as an NPC or Story Theater actor
      const gMood = explorationRig?.storyMood;
      const gTalk = Boolean(explorationRig?.storySpeaking) && Math.sin(f.stateFrame * 0.42) > 0.25;
      const drop =
        isAttacking || isDash || gMood === 'annoyed' || gMood === 'intense'
          ? 2.4
          : gMood === 'focused'
            ? 1.4
            : 0;
      ctx.lineWidth = mainBrush;
      ctx.beginPath();
      if (gMood === 'happy') {
        ctx.moveTo(-7.5, -10.5);
        ctx.quadraticCurveTo(-2.5, -13.5, 1.5, -10.2);
        ctx.moveTo(4.5, -11.5);
        ctx.quadraticCurveTo(9.5, -14.2, 13.8, -10.5);
      } else if (gMood === 'nervous') {
        ctx.moveTo(-9.5, -8.5);
        ctx.quadraticCurveTo(-5.0, -13.2, -0.8, -11.0);
        ctx.moveTo(4.5, -11.5);
        ctx.quadraticCurveTo(9.0, -13.2, 13.2, -8.5);
      } else {
        // Tired/annoyed older-sibling furrowed brows (canonical asymmetrical look!)
        ctx.moveTo(-4.5, -18.5 + drop * 0.4);
        ctx.quadraticCurveTo(-8.5, -12.5, -6.2, -6.5 + drop);
        ctx.moveTo(5.5, -10.5 + drop);
        ctx.lineTo(15.5, gMood === 'smug' ? -13.2 : -10.5 + drop * 0.5);
      }
      ctx.stroke();

      // Short angled tick eyes
      ctx.lineWidth = mainBrush * 0.96;
      ctx.beginPath();
      ctx.moveTo(-3.2, -4.5);
      ctx.lineTo(-1.2, 3.5);
      ctx.moveTo(7.2, -5.5);
      ctx.lineTo(9.2, 2.5);
      ctx.stroke();

      // Flat/frowning side-mouth in idle; shouting open mouth on active attack; reactive story mouth!
      if ((isAttacking && !isStartup) || gMood === 'intense') {
        ctx.beginPath();
        ctx.roundRect(-5.5, 7.4, 14, 6.8, 2.5);
        ctx.fill();
      } else if (gTalk) {
        ctx.beginPath();
        ctx.ellipse(2.2, 10.2, 5.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (isVictory || gMood === 'happy') {
        ctx.lineWidth = mainBrush * 0.9;
        ctx.beginPath();
        ctx.moveTo(-5, 9.2);
        ctx.quadraticCurveTo(2.5, 14.5, 9.5, 8.2);
        ctx.stroke();
      } else if (gMood === 'smug') {
        ctx.lineWidth = mainBrush * 0.88;
        ctx.beginPath();
        ctx.moveTo(-4.2, 10.4);
        ctx.quadraticCurveTo(3.2, 11.4, 9.5, 7.4);
        ctx.stroke();
      } else if (gMood === 'nervous') {
        ctx.lineWidth = mainBrush * 0.86;
        ctx.beginPath();
        ctx.moveTo(-4.5, 10.5);
        ctx.quadraticCurveTo(-0.8, 8.2, 2.5, 10.5);
        ctx.quadraticCurveTo(5.6, 12.2, 8.8, 9.5);
        ctx.stroke();
      } else {
        ctx.lineWidth = mainBrush * 0.88;
        ctx.beginPath();
        ctx.moveTo(-4.5, 10.2);
        ctx.quadraticCurveTo(2.0, gMood === 'annoyed' ? 7.4 : 8.4, 8.8, 10.6);
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  // ==================== 4. ORANGE (#000000 features on #FFA500) ====================
  if (f.id === 'orange') {
    const col = isDarkInvert ? '#000000' : isLightInvert ? '#FFFFFF' : '#000000';

    const drawOrangeOuterBrows = () => {
      // Iconic detached curved floating brows hugging upper-left & upper-right edges of head!
      const browDip = isExploration ? expFocus * 1.4 + expLand * 1.2 : 0;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = mainBrush * 0.86;
      ctx.beginPath();
      ctx.moveTo(-15.0, -11.5 + browDip * 0.5);
      ctx.quadraticCurveTo(-14.2, -18.2 + browDip, -8.8, -18.8 + browDip);
      ctx.moveTo(11.0, -18.4 + browDip);
      ctx.quadraticCurveTo(15.8, -16.8 + browDip, 16.8, -11.5 + browDip * 0.5);
      ctx.stroke();
      ctx.restore();
    };

    if (drawSharedReaction(col, drawOrangeOuterBrows)) {
      ctx.restore();
      return;
    }

    drawOrangeOuterBrows();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;

    // Wide-eyed excited tall vertical eyes (or joyful VN ^^ happy eyes on victory/taunt/combos!)
    const orangeJoy = isVictory || f.state === 'taunt' || f.comboCount >= 3;
    if (orangeJoy) {
      ctx.lineWidth = mainBrush * 0.94;
      ctx.beginPath();
      ctx.moveTo(-6.2, 0.5);
      ctx.quadraticCurveTo(-2.0, -5.8, 2.0, 0.5);
      ctx.moveTo(4.0, 0.2);
      ctx.quadraticCurveTo(8.0, -6.0, 12.0, 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2.8, 7.2, 6.8, 0.08, Math.PI - 0.08);
      ctx.fill();
    } else {
      const eyeStretch = isJump ? 1.2 : isDash ? -1.4 : isExploration ? -expFocus * 0.9 : 0;
      const oEyeY = isExploration ? expLookY * 0.72 : 0;
      if (expBlink || (isExploration && expLand > 0.4)) {
        // Cheerful crisp curved blink / landing squint
        ctx.lineWidth = mainBrush * 0.92;
        ctx.beginPath();
        ctx.moveTo(-5.2, -0.4 + oEyeY);
        ctx.quadraticCurveTo(-2.0, -3.2 + oEyeY, 1.2, -0.4 + oEyeY);
        ctx.moveTo(4.2, -0.8 + oEyeY);
        ctx.quadraticCurveTo(7.4, -3.6 + oEyeY, 10.6, -0.8 + oEyeY);
        ctx.stroke();
      } else {
        ctx.lineWidth = mainBrush;
        ctx.beginPath();
        ctx.moveTo(-2.0, -6.2 - eyeStretch + oEyeY);
        ctx.lineTo(-2.0, 3.4 + oEyeY);
        ctx.moveTo(7.4, -6.6 - eyeStretch + oEyeY);
        ctx.lineTo(7.4, 3.0 + oEyeY);
        ctx.stroke();
      }

      const oMood = explorationRig?.storyMood;
      const oTalk = Boolean(explorationRig?.storySpeaking) && Math.sin(f.stateFrame * 0.42) > 0.25;
      if (isDash || oMood === 'happy' || oMood === 'chill') {
        ctx.lineWidth = mainBrush * 0.92;
        ctx.beginPath();
        ctx.arc(2.6, 6.2 + oEyeY * 0.4, 7.2, 0.12, Math.PI - 0.12);
        ctx.stroke();
      } else if (oMood === 'annoyed' || oMood === 'focused') {
        ctx.lineWidth = mainBrush * 0.88;
        ctx.beginPath();
        ctx.moveTo(-2.6, 10.6 + oEyeY * 0.4);
        ctx.quadraticCurveTo(2.6, 8.6 + oEyeY * 0.4, 7.8, 10.4 + oEyeY * 0.4);
        ctx.stroke();
      } else if ((isAttacking && !isStartup) || oTalk) {
        ctx.beginPath();
        ctx.ellipse(2.6, 10.6 + oEyeY * 0.4, 6.0, oTalk ? 4.4 : 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (isExploration) {
        // Update 2D.9 (B3): Cheerful closed exploration smile (distinct from combat open mouth!)
        ctx.lineWidth = mainBrush * 0.9;
        ctx.beginPath();
        const smileDepth = expFocus > 0.5 ? 12.2 : 13.6;
        ctx.moveTo(-3.0, 8.8 + oEyeY * 0.4);
        ctx.quadraticCurveTo(2.6, smileDepth + oEyeY * 0.4, 8.2, 8.4 + oEyeY * 0.4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(2.6, 10.6, 5.0, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return;
  }

  // ==================== 5. WHITE (#000000 features on #FFFFFF) ====================
  if (f.id === 'white') {
    const col = isDarkInvert ? '#000000' : isLightInvert ? '#FFFFFF' : '#000000';

    if (drawSharedReaction(col)) {
      ctx.restore();
      return;
    }

    ctx.strokeStyle = col;
    ctx.fillStyle = col;

    // Sharp V-angled intense anime-duelist eyebrows + outer tick
    const wMood = explorationRig?.storyMood;
    const wTalk = Boolean(explorationRig?.storySpeaking) && Math.sin(f.stateFrame * 0.42) > 0.25;
    const wLookY = isExploration ? expLookY * 0.65 : 0;
    const furrow =
      isAttacking || isDash || wMood === 'intense' || wMood === 'annoyed'
        ? 1.8
        : wMood === 'happy' || wMood === 'chill'
          ? -1.2
          : isExploration
            ? expFocus * 1.15 + expLand * 1.0
            : 0;
    ctx.lineWidth = mainBrush;
    ctx.beginPath();
    ctx.moveTo(-12.5, -11.5 + furrow * 0.3 + wLookY * 0.5);
    ctx.lineTo(-1.5, -5.2 + furrow + wLookY * 0.5);
    ctx.moveTo(13.5, -12.0 + furrow * 0.3 + wLookY * 0.5);
    ctx.lineTo(3.2, -5.6 + furrow + wLookY * 0.5);
    ctx.stroke();

    // Small outer brow accent tick (ibisPaint 24px detail brush!)
    ctx.lineWidth = smallBrush * 1.15;
    ctx.beginPath();
    ctx.moveTo(14.5, -5.5 + wLookY * 0.5);
    ctx.lineTo(16.2, -2.5 + wLookY * 0.5);
    ctx.stroke();

    // Intense sharp eyes directly under the V-brows (or crisp composed blink in exploration)
    if (expBlink || (isExploration && expLand > 0.42)) {
      ctx.lineWidth = mainBrush * 0.9;
      ctx.beginPath();
      ctx.moveTo(-7.2, 0.2 + wLookY);
      ctx.lineTo(-1.2, 0.4 + wLookY);
      ctx.moveTo(3.6, 0.0 + wLookY);
      ctx.lineTo(9.6, -0.2 + wLookY);
      ctx.stroke();
    } else {
      ctx.lineWidth = mainBrush * 0.96;
      ctx.beginPath();
      ctx.moveTo(-4.2, -3.5 + wLookY);
      ctx.lineTo(-4.2, 3.6 + wLookY);
      ctx.moveTo(6.6, -4.0 + wLookY);
      ctx.lineTo(6.6, 3.2 + wLookY);
      ctx.stroke();
    }

    // Shouting / gritting open side-mouth in combat, calm composed closed line in exploration
    if ((isAttacking && !isStartup) || wMood === 'intense') {
      ctx.beginPath();
      ctx.roundRect(-6.5, 7.2, 13.5, 6.5, 2.5);
      ctx.fill();
    } else if (wTalk) {
      ctx.beginPath();
      ctx.ellipse(-1.2, 10.0, 5.2, 3.2, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (isVictory || wMood === 'happy') {
      ctx.lineWidth = mainBrush * 0.88;
      ctx.beginPath();
      ctx.moveTo(-5.0, 9.5);
      ctx.quadraticCurveTo(2.0, 13.8, 8.8, 8.0);
      ctx.stroke();
    } else if (wMood === 'smug') {
      ctx.lineWidth = mainBrush * 0.88;
      ctx.beginPath();
      ctx.moveTo(-4.8, 10.0);
      ctx.quadraticCurveTo(2.0, 11.4, 8.2, 7.4);
      ctx.stroke();
    } else if (wMood && wMood !== 'neutral') {
      ctx.lineWidth = mainBrush * 0.86;
      ctx.beginPath();
      ctx.moveTo(-5.0, 10.2);
      ctx.quadraticCurveTo(1.2, wMood === 'annoyed' ? 8.2 : 9.8, 7.2, 9.8);
      ctx.stroke();
    } else if (isExploration) {
      // Update 2D.9 (B3): Cool, composed closed duelist line for Free Roam neutral idle/walk/sprint
      ctx.lineWidth = mainBrush * 0.86;
      ctx.beginPath();
      ctx.moveTo(-4.8, 10.2 + wLookY * 0.35);
      ctx.quadraticCurveTo(1.2, 9.5 + wLookY * 0.35, 7.0, 9.9 + wLookY * 0.35);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(-2.5, 10.0, 5.2, 3.6, -0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // ==================== 6. BLUE (#000000 features on #0000FF) ====================
  const blueFaceCol = isDarkInvert ? '#000000' : isLightInvert ? '#FFFFFF' : '#000000';
  const drawBlueWorriedRimBrow = () => {
    // Signature worried detached curved brow floating near the upper-back rim of Blue's head!
    ctx.save();
    ctx.strokeStyle = blueFaceCol;
    ctx.lineWidth = mainBrush * 0.88;
    ctx.beginPath();
    ctx.moveTo(-18.5, -11.5);
    ctx.quadraticCurveTo(-15.5, -17.5, -10.0, -17.5);
    ctx.stroke();
    ctx.restore();
  };

  if (drawSharedReaction(blueFaceCol, drawBlueWorriedRimBrow)) {
    ctx.restore();
    return;
  }

  ctx.strokeStyle = blueFaceCol;
  ctx.fillStyle = blueFaceCol;

  // Worried curved rim brow in idle/walk/jump; snaps sharply focused when attacking/dashing/intense/annoyed!
  const bMood = explorationRig?.storyMood;
  const bTalk = Boolean(explorationRig?.storySpeaking) && Math.sin(f.stateFrame * 0.42) > 0.25;
  const bLookY = isExploration ? expLookY * 0.7 : 0;
  if (
    isAttacking ||
    isDash ||
    bMood === 'intense' ||
    bMood === 'annoyed' ||
    bMood === 'focused' ||
    (isExploration && expFocus > 0.58)
  ) {
    ctx.lineWidth = mainBrush * 0.94;
    ctx.beginPath();
    ctx.moveTo(-10.5, -10.5 + bLookY * 0.45);
    ctx.lineTo(-1.0, -6.2 + bLookY * 0.45);
    ctx.moveTo(11.5, -11.0 + bLookY * 0.45);
    ctx.lineTo(3.0, -6.5 + bLookY * 0.45);
    ctx.stroke();
  } else {
    drawBlueWorriedRimBrow();
    ctx.lineWidth = smallBrush * 1.25;
    ctx.beginPath();
    ctx.moveTo(5.5, (bMood === 'happy' ? -14.2 : -13.5) + bLookY * 0.4);
    ctx.quadraticCurveTo(9.5, -15.5 + bLookY * 0.4, 12.8, -11.5 + bLookY * 0.4);
    ctx.stroke();
  }

  // Tall vertical oval/stroke eyes shifted 3/4 toward facing side (with clean exploration blink)
  if (expBlink || (isExploration && expLand > 0.42)) {
    ctx.lineWidth = mainBrush * 0.9;
    ctx.beginPath();
    ctx.moveTo(-4.4, -0.8 + bLookY);
    ctx.quadraticCurveTo(-1.1, 0.8 + bLookY, 2.0, -0.8 + bLookY);
    ctx.moveTo(4.8, -1.4 + bLookY);
    ctx.quadraticCurveTo(8.1, 0.2 + bLookY, 11.2, -1.4 + bLookY);
    ctx.stroke();
  } else {
    ctx.lineWidth = mainBrush;
    ctx.beginPath();
    ctx.moveTo(-0.8, -5.5 + bLookY);
    ctx.lineTo(-1.4, 3.6 + bLookY);
    ctx.moveTo(8.4, -6.2 + bLookY);
    ctx.lineTo(7.8, 2.8 + bLookY);
    ctx.stroke();
  }

  // Expressive mouth reacting to combat & exploration story mood/speech
  if ((isAttacking && !isStartup) || bTalk) {
    ctx.beginPath();
    ctx.ellipse(2.2, 9.6, 5.0, bTalk ? 3.4 : 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isVictory || bMood === 'happy' || bMood === 'chill') {
    ctx.lineWidth = mainBrush * 0.88;
    ctx.beginPath();
    ctx.arc(2.0, 6.2, 6.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (bMood === 'smug') {
    ctx.lineWidth = mainBrush * 0.86;
    ctx.beginPath();
    ctx.moveTo(-2.2, 10.0);
    ctx.quadraticCurveTo(3.4, 11.8, 8.6, 7.6);
    ctx.stroke();
  } else if (bMood === 'annoyed' || bMood === 'focused' || bMood === 'intense') {
    ctx.lineWidth = mainBrush * 0.86;
    ctx.beginPath();
    ctx.moveTo(-2.6, 10.6);
    ctx.quadraticCurveTo(2.8, 8.2, 8.2, 10.4);
    ctx.stroke();
  } else if (isExploration) {
    // Update 2D.9 (B3): Gentle closed thoughtful/slightly reserved exploration mouth
    ctx.lineWidth = mainBrush * 0.86;
    ctx.beginPath();
    ctx.moveTo(-2.4, 10.1 + bLookY * 0.35);
    ctx.quadraticCurveTo(2.6, (expFocus > 0.5 ? 9.4 : 11.2) + bLookY * 0.35, 7.6, 9.8 + bLookY * 0.35);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-3.2, 8.8);
    ctx.quadraticCurveTo(2.4, 14.8, 8.2, 9.2);
    ctx.quadraticCurveTo(2.8, 6.8, -3.2, 8.8);
    ctx.fill();
  }

  ctx.restore();
}

function drawImpactBurst(
  ctx: CanvasRenderingContext2D,
  b: ImpactBurstEffect,
  impactMode: ImpactFrameMode
): void {
  const t = b.age / b.maxAge;
  const alpha = Math.max(0, 1 - t * t);
  const pop = t < 0.2 ? 0.72 + (t / 0.2) * 0.48 : 1.2 - t * 0.22;

  const weightScale =
    b.weight === 'ko' ? 2.15 : b.weight === 'ex' ? 1.65 : b.weight === 'heavy' ? 1.28 : 0.72;
  const spikes = b.weight === 'ko' ? 14 : b.weight === 'ex' ? 12 : b.weight === 'heavy' ? 10 : 6;
  const baseOuterR = 36 * weightScale * pop;
  const baseInnerR = 14 * weightScale * pop;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(b.x, b.y);

  const needleCount = b.weight === 'ko' ? 14 : b.weight === 'ex' ? 11 : b.weight === 'heavy' ? 8 : 4;
  for (let i = 0; i < needleCount; i++) {
    const frac = i / needleCount;
    const baseAngle = frac * Math.PI * 2 + b.seed * 0.13;
    const alignBoost = Math.max(0, Math.cos(baseAngle) * b.dirX) * 0.65 + 1;
    const inner = baseInnerR * (0.75 + (i % 2) * 0.35);
    const outer =
      (baseOuterR * 1.75 + t * 44 * weightScale) * alignBoost * (0.8 + ((i * 7 + b.seed) % 5) * 0.12);
    const thickness = (b.weight === 'light' ? 2.2 : 3.8) * (1 - t * 0.6);

    ctx.fillStyle =
      impactMode === 'dark_invert'
        ? i % 2 === 0
          ? '#FFFFFF'
          : '#FF0000'
        : i % 3 === 0
        ? '#000000'
        : i % 3 === 1
        ? b.color
        : '#FFFFFF';

    const perpX = -Math.sin(baseAngle) * thickness;
    const perpY = Math.cos(baseAngle) * thickness;
    ctx.beginPath();
    ctx.moveTo(Math.cos(baseAngle) * inner + perpX, Math.sin(baseAngle) * inner + perpY);
    ctx.lineTo(Math.cos(baseAngle) * outer, Math.sin(baseAngle) * outer);
    ctx.lineTo(Math.cos(baseAngle) * inner - perpX, Math.sin(baseAngle) * inner - perpY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + b.seed * 0.09;
    const jitter = 0.78 + (((i * 17 + b.seed) % 7) / 7) * 0.44;
    const r = (i % 2 === 0 ? baseOuterR : baseInnerR) * jitter;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  ctx.fillStyle = impactMode === 'dark_invert' ? '#FF0000' : b.color;
  ctx.fill();
  ctx.lineWidth = b.weight === 'light' ? 2.4 : 4;
  ctx.strokeStyle = impactMode === 'dark_invert' ? '#FFFFFF' : '#000000';
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + b.seed * 0.09 + 0.14;
    const r = i % 2 === 0 ? baseOuterR * 0.56 : baseInnerR * 0.42;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (b.weight !== 'light' && t < 0.55) {
    const len = baseOuterR * (2.2 + t * 1.4);
    const wid = 6.5 * weightScale * (1 - t);
    ctx.rotate(b.dirX > 0 ? -0.32 : 0.32);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, -wid);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, wid);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawTaperedInkCrescent(
  ctx: CanvasRenderingContext2D,
  radius: number,
  maxThickness: number,
  startA: number,
  endA: number
): void {
  const steps = 14;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = startA + (endA - startA) * u;
    const taper = Math.sin(u * Math.PI);
    const rOut = radius + maxThickness * 0.42 * taper;
    const px = Math.cos(a) * rOut;
    const py = Math.sin(a) * rOut;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const a = startA + (endA - startA) * u;
    const taper = Math.pow(Math.sin(u * Math.PI), 0.75);
    const rIn = radius - maxThickness * 0.58 * taper;
    ctx.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
  }
  ctx.closePath();
}

function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  s: SlashArcEffect,
  impactMode: ImpactFrameMode
): void {
  const t = s.age / s.maxAge;
  const alpha = Math.max(0, 1 - t * t);
  const slashColor =
    impactMode === 'dark_invert' ? '#FFFFFF' : impactMode === 'light_invert' ? '#000000' : s.color;
  const coreColor = impactMode === 'light_invert' ? '#FF0000' : s.coreColor;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);
  ctx.scale(s.facing * s.scale, s.scale);

  if (s.style === 'wave' || s.style === 'slam') {
    const r = 24 + t * 48;
    ctx.fillStyle = slashColor;
    if (s.style === 'slam') {
      ctx.translate(0, 14);
      drawTaperedInkCrescent(ctx, r, Math.max(4, (1 - t) * 18), Math.PI * 1.04, Math.PI * 1.96);
    } else {
      ctx.translate(-10, 0);
      drawTaperedInkCrescent(ctx, r, Math.max(4, (1 - t) * 17), -Math.PI * 0.42, Math.PI * 0.42);
    }
    ctx.fill();

    ctx.fillStyle = coreColor;
    if (s.style === 'slam') {
      drawTaperedInkCrescent(ctx, r + 1.5, Math.max(2, (1 - t) * 6.5), Math.PI * 1.12, Math.PI * 1.88);
    } else {
      drawTaperedInkCrescent(ctx, r + 1.5, Math.max(2, (1 - t) * 6.0), -Math.PI * 0.34, Math.PI * 0.34);
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (s.style === 'claw') {
    for (let i = -1; i <= 1; i++) {
      const tipX = 48 + t * 14;
      const midX = 8;
      const w = Math.max(2, (1 - t) * 6.5);
      ctx.fillStyle = slashColor;
      ctx.beginPath();
      ctx.moveTo(-28, i * 13 - 8);
      ctx.quadraticCurveTo(midX, i * 11 - 14 - w, tipX, i * 14 + 4);
      ctx.quadraticCurveTo(midX, i * 11 - 14 + w * 0.55, -28, i * 13 - 8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = coreColor;
      ctx.lineWidth = Math.max(1.2, (1 - t) * 2.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, i * 13 - 8);
      ctx.quadraticCurveTo(midX, i * 11 - 14, tipX - 6, i * 14 + 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  let rot = 0;
  let startA = -1.2;
  let endA = 1.2;
  if (s.style === 'upward' || s.style === 'uppercut') {
    rot = -Math.PI * 0.5;
  } else if (s.style === 'downward') {
    rot = Math.PI * 0.5;
  } else if (s.style === 'overhead') {
    rot = 0.25;
    startA = -1.55;
    endA = 0.95;
  } else if (s.style === 'spin') {
    rot = t * Math.PI * 2.2;
    startA = -1.9;
    endA = 1.9;
  } else if (s.style === 'thrust') {
    ctx.fillStyle = slashColor;
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.quadraticCurveTo(10, -18 * (1 - t * 0.5), 72 + t * 18, 0);
    ctx.quadraticCurveTo(10, 18 * (1 - t * 0.5), -38, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(12, -7 * (1 - t * 0.5), 60 + t * 14, 0);
    ctx.quadraticCurveTo(12, 7 * (1 - t * 0.5), -20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.rotate(rot);
  const radius = 44 + t * 14;
  const thickness = Math.max(5, (1 - t * 0.55) * 24);

  // Main tapered hand-inked crescent slash ribbon
  ctx.fillStyle = slashColor;
  drawTaperedInkCrescent(ctx, radius, thickness, startA, endA);
  ctx.fill();

  // Sharp inner white speed highlight core
  ctx.fillStyle = coreColor;
  drawTaperedInkCrescent(ctx, radius + thickness * 0.16, thickness * 0.34, startA + 0.14, endA - 0.12);
  ctx.fill();

  // Secondary wispy ink smear ribbon trailing behind the blade
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = slashColor;
  ctx.lineWidth = Math.max(1.5, (1 - t) * 3.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-6, 0, radius - thickness * 0.55, startA + 0.18, endA - 0.35);
  ctx.stroke();

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity, frameCount: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);

  if (p.kind === 'jail_orb') {
    const pulse = 1 + Math.sin(frameCount * 0.35) * 0.08;
    ctx.scale(pulse, pulse);

    ctx.fillStyle = p.stolenFrom ? '#B91C1C' : '#0A0A0D';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.snareFrames > 0 ? '#E11D48' : '#FFFFFF';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    for (let bx = -p.radius * 0.4; bx <= p.radius * 0.4; bx += p.radius * 0.4) {
      ctx.beginPath();
      ctx.moveTo(bx, -p.radius * 0.65);
      ctx.lineTo(bx, p.radius * 0.65);
      ctx.stroke();
    }
  } else if (p.kind === 'tk_wave') {
    const dir = Math.sign(p.vx) || 1;
    ctx.scale(dir, 1);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? p.color : p.accentColor;
      ctx.lineWidth = 5.4 - i * 1.2;
      ctx.beginPath();
      ctx.arc(-i * 9, 0, p.radius + i * 4, -0.95, 0.95);
      ctx.stroke();
    }
  } else if (p.kind === 'shockwave') {
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-p.radius, 18);
    ctx.lineTo(-p.radius * 0.35, -p.radius * 1.25);
    ctx.lineTo(0, -p.radius * 0.6);
    ctx.lineTo(p.radius * 0.45, -p.radius * 1.5);
    ctx.lineTo(p.radius, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'sonic_wave' || p.kind === 'blade_wave') {
    // White's canon Sonokinesis directional acoustic shockwave rings!
    const dir = Math.sign(p.vx) || 1;
    ctx.scale(dir, 1);
    const outerCol = p.stolenFrom ? '#DC2626' : p.color;
    const innerCol = p.stolenFrom ? '#18181B' : '#38BDF8';
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? outerCol : i === 1 ? innerCol : '#FFFFFF';
      ctx.lineWidth = Math.max(2.2, 5.0 - i * 1.1);
      ctx.beginPath();
      ctx.arc(-i * 9, 0, p.radius * (0.95 + i * 0.16), -1.05, 1.05);
      ctx.stroke();
    }
  } else if (p.kind === 'mind_pulse') {
    // Angry Green's canon Mind Control psychic rings (or Red's stolen crimson copy!)
    const pulse = 1 + Math.sin(frameCount * 0.42) * 0.12;
    ctx.scale(pulse, pulse);
    const ringA = p.stolenFrom ? '#DC2626' : '#16A34A';
    const ringB = p.stolenFrom ? '#18181B' : '#EF4444';
    ctx.fillStyle = p.stolenFrom ? 'rgba(220,38,38,0.22)' : 'rgba(22,163,74,0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.08, 0, Math.PI * 2);
    ctx.fill();
    for (let r = 0; r < 3; r++) {
      ctx.strokeStyle = r % 2 === 0 ? ringA : ringB;
      ctx.lineWidth = 3.2 - r * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * (1.05 - r * 0.28), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (p.kind === 'spark_burst') {
    // Legacy fallback shape
    ctx.rotate(frameCount * 0.34);
    ctx.fillStyle = p.stolenFrom ? '#DC2626' : p.color;
    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.rotate(frameCount * 0.25);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? p.radius : p.radius * 0.55;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, state: MatchState): void {
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, 1 - p.age / p.maxAge);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, 4.4 * alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillRect(-p.size * 1.55, -p.size * 0.45, p.size * 3.1, p.size * 0.9);
    } else if (p.kind === 'debris') {
      // Stage-themed tumbling wood splinters, tile chips, brick fragments, or grass blades!
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 0.28 + p.vx * 0.2);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-p.size * 0.75, -p.size * 0.42, p.size * 1.5, p.size * 0.84);
      ctx.strokeRect(-p.size * 0.75, -p.size * 0.42, p.size * 1.5, p.size * 0.84);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHitboxOverlay(ctx: CanvasRenderingContext2D, state: MatchState): void {
  ctx.save();
  for (const f of state.fighters) {
    const hb = getHurtbox(f);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(f.x - 3, f.y - 3, 6, 6);

    const atkBox = getActiveHitbox(f);
    if (atkBox) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2.5;
      ctx.fillRect(atkBox.x, atkBox.y, atkBox.w, atkBox.h);
      ctx.strokeRect(atkBox.x, atkBox.y, atkBox.w, atkBox.h);
    }
  }

  for (const p of state.projectiles) {
    ctx.fillStyle = 'rgba(37, 99, 235, 0.32)';
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2;
    ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
    ctx.strokeRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
  }

  for (const prop of state.stageProps) {
    ctx.fillStyle = prop.state === 'thrown' ? 'rgba(245, 158, 11, 0.34)' : 'rgba(14, 165, 233, 0.24)';
    ctx.strokeStyle = prop.state === 'thrown' ? '#D97706' : '#0284C7';
    ctx.lineWidth = 2;
    ctx.fillRect(prop.x - prop.radius, prop.y - prop.radius, prop.radius * 2, prop.radius * 2);
    ctx.strokeRect(prop.x - prop.radius, prop.y - prop.radius, prop.radius * 2, prop.radius * 2);
  }
  ctx.restore();
}

function drawStageProps(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  phase: 'grounded' | 'thrown'
): void {
  for (const prop of state.stageProps) {
    if (prop.state !== phase) continue;
    drawSingleStageProp(ctx, state, prop);
  }
}

function drawSingleStageProp(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  prop: StagePropEntity
): void {
  const isThrown = prop.state === 'thrown';
  const pulse = 0.5 + 0.5 * Math.sin(state.frameCount * 0.16 + prop.id);

  // Check if either fighter is within pickup range of a grounded prop
  let nearPickup = false;
  if (!isThrown) {
    for (const f of state.fighters) {
      const fCenterY = f.y - FIGHTERS[f.id].hurtboxHeight * 0.45;
      if (
        Math.abs(prop.x - f.x) <= PROP_PICKUP_RANGE_X &&
        Math.abs(prop.y - fCenterY) <= PROP_PICKUP_RANGE_Y
      ) {
        nearPickup = true;
        break;
      }
    }
  }

  // Contact shadow when grounded
  if (!isThrown) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 20, 23, 0.22)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y + prop.radius - 1, prop.radius * 0.95, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Thrown motion streak / parry-rally flame trail!
  if (isThrown) {
    ctx.save();
    const dir = Math.sign(prop.vx) || 1;
    const trailLen = 36 + prop.parryCount * 18;
    const trailColor =
      prop.parryCount >= 2
        ? 'rgba(239, 68, 68, 0.65)'
        : prop.parryCount === 1
        ? 'rgba(245, 158, 11, 0.65)'
        : 'rgba(255, 255, 255, 0.55)';
    ctx.strokeStyle = trailColor;
    ctx.lineCap = 'round';
    ctx.lineWidth = prop.parryCount > 0 ? 7 : 4.5;
    ctx.beginPath();
    ctx.moveTo(prop.x, prop.y);
    ctx.lineTo(prop.x - dir * trailLen, prop.y - prop.vy * 1.4);
    ctx.stroke();

    if (prop.parryCount > 0) {
      ctx.strokeStyle = prop.parryCount >= 2 ? '#EF4444' : '#F59E0B';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, prop.radius + 7 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle pulsing pickup ring when grounded & nearby
  if (nearPickup) {
    ctx.save();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(prop.x, prop.y, prop.radius + 7 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Compact "J" pickup badge above prop
    ctx.fillStyle = '#141417';
    ctx.strokeStyle = '#FAF8F2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(prop.x - 16, prop.y - prop.radius - 26, 32, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('J', prop.x, prop.y - prop.radius - 17);
    ctx.restore();
  }

  // Hand-drawn COLOURS prop artwork!
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(prop.rotation);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (prop.kind) {
    case 'wooden_chair': {
      ctx.fillStyle = '#A86736';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 3.2;
      // Backrest
      ctx.fillRect(-16, -22, 8, 28);
      // Seat
      ctx.fillStyle = '#C48149';
      ctx.fillRect(-16, 1, 32, 8);
      // Legs
      ctx.fillStyle = '#7C4620';
      ctx.fillRect(-14, 9, 6, 14);
      ctx.fillRect(8, 9, 6, 14);
      break;
    }
    case 'chess_piece': {
      // Chunky Wooden Chess King
      ctx.fillStyle = '#E5C69A';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 18);
      ctx.lineTo(14, 18);
      ctx.lineTo(9, -6);
      ctx.lineTo(-9, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -10, 9, 0, Math.PI * 2);
      ctx.fill();
      // Crown cross
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, -15);
      ctx.moveTo(-5, -20);
      ctx.lineTo(5, -20);
      ctx.stroke();
      break;
    }
    case 'textbook': {
      // Heavy COLOURS School Textbook
      ctx.fillStyle = '#1D4ED8';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 3);
      ctx.fill();
      // White page edge
      ctx.fillStyle = '#FAF8F2';
      ctx.fillRect(10, -11, 5, 22);
      // Gold title stripe
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-13, -7, 19, 6);
      ctx.fillStyle = '#93C5FD';
      ctx.fillRect(-13, 3, 14, 4);
      break;
    }
    case 'loose_brick': {
      ctx.fillStyle = '#B45334';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(-20, -12, 40, 24, 3);
      ctx.fill();
      // Brick highlight & crack detail
      ctx.fillStyle = '#D97757';
      ctx.fillRect(-16, -8, 32, 5);
      ctx.strokeStyle = '#5C2617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(2, 4);
      ctx.lineTo(7, 2);
      ctx.stroke();
      break;
    }
    case 'apple': {
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 2, 15, 0, Math.PI * 2);
      ctx.fill();
      // Shine dot
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.ellipse(-5, -3, 3.2, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Stem & green leaf
      ctx.strokeStyle = '#713F12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(2, -20);
      ctx.stroke();
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(8, -16, 7, 4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'branch': {
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-20, 6);
      ctx.quadraticCurveTo(0, -4, 20, -6);
      ctx.stroke();
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-20, 6);
      ctx.quadraticCurveTo(0, -4, 20, -6);
      ctx.stroke();
      // Cartoon green leaves
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#141417';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(12, -13, 8, 5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-6, -9, 7, 4.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawReflexSlowMoOverlay(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number
): void {
  const caster = state.fighters[state.reflexSlowMoSlot === 1 ? 1 : 0];
  const pulse = 0.85 + 0.15 * Math.sin(state.frameCount * 0.2);

  ctx.save();
  // Subtle chromatic edge vignette so fighters stay crystal clear while time feels dilated!
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.52,
    Math.min(width, height) * 0.28,
    width * 0.5,
    height * 0.52,
    Math.max(width, height) * 0.72
  );
  grad.addColorStop(0, 'rgba(14, 165, 233, 0)');
  grad.addColorStop(0.75, `rgba(14, 165, 233, ${0.1 * pulse})`);
  grad.addColorStop(1, `rgba(49, 46, 129, ${0.28 * pulse})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Thin glowing Colour-Rush border frame
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.58 * pulse})`;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  // Subtle floating badge at top-center below timer when Slow-Mo is held
  ctx.font = '900 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20, 20, 23, 0.82)';
  ctx.beginPath();
  ctx.roundRect(width * 0.5 - 86, 118, 172, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillText(`COLOUR RUSH · ${Math.round(caster.reflex)}%`, width * 0.5, 133);
  ctx.restore();
}

function drawFinishOverlay(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number,
  focusX: number,
  focusY: number
): void {
  ctx.save();
  const cx = Math.max(width * 0.2, Math.min(width * 0.8, focusX));
  const cy = Math.max(height * 0.25, Math.min(height * 0.78, focusY));

  const lineCount = 44;
  for (let i = 0; i < lineCount; i++) {
    const angle = (i / lineCount) * Math.PI * 2 + state.frameCount * 0.012;
    const innerR = Math.min(width, height) * (0.24 + (i % 3) * 0.055);
    const outerR = Math.max(width, height) * 0.95;
    const spread = i % 4 === 0 ? 0.022 : 0.01;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(220, 38, 38, 0.32)' : 'rgba(20, 20, 23, 0.30)';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle - spread) * outerR, cy + Math.sin(angle - spread) * outerR);
    ctx.lineTo(cx + Math.cos(angle + spread) * outerR, cy + Math.sin(angle + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }

  const totalKoFrames =
    state.roundsWon[0] >= state.roundsToWin || state.roundsWon[1] >= state.roundsToWin ? 96 : 86;
  const elapsed = Math.max(0, totalKoFrames - state.phaseFrames);
  const slamScale = elapsed < 6 ? 1.85 - (elapsed / 6) * 0.85 : 1.0 + Math.sin(elapsed * 0.25) * 0.02;
  const stampX = width * 0.5;
  const stampY = Math.max(132, height * 0.29);

  ctx.save();
  ctx.translate(stampX, stampY);
  ctx.rotate(-0.1);
  ctx.scale(slamScale, slamScale);

  ctx.beginPath();
  const pts = 18;
  for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2;
    const rx = i % 2 === 0 ? 112 : 76;
    const ry = i % 2 === 0 ? 52 : 36;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#EC1414';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#141417';
  ctx.stroke();

  ctx.font = '900 italic 54px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#141417';
  ctx.strokeText('K.O.!', 0, 2);
  ctx.fillStyle = '#FEF08A';
  ctx.fillText('K.O.!', 0, 2);
  ctx.restore();

  ctx.restore();
}

function drawFrameDataStrip(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number
): void {
  const barW = Math.min(760, width - 32);
  const barH = 74;
  const x = (width - barW) * 0.5;
  const y = height - barH - 14;

  ctx.save();
  ctx.fillStyle = 'rgba(20, 20, 23, 0.90)';
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, barW, barH, 8);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 2; i++) {
    const f = state.fighters[i];
    const info = getMovePhaseLabel(f);
    const colX = x + 16 + i * (barW * 0.5);
    const colW = barW * 0.5 - 28;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    const advStr = f.lastFrameAdvantage >= 0 ? `+${f.lastFrameAdvantage}f` : `${f.lastFrameAdvantage}f`;
    ctx.fillText(
      `P${i + 1} ${FIGHTERS[f.id].name.toUpperCase()} · ${info.name} (${info.phase})`,
      colX,
      y + 21
    );

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(
      `FR ${info.frame}/${info.total || '-'} · ADV ${advStr} · POS (${Math.round(f.x)}, ${Math.round(f.y)})`,
      colX,
      y + 39
    );

    const meterY = y + 49;
    const meterH = 12;
    ctx.fillStyle = '#27272A';
    ctx.fillRect(colX, meterY, colW, meterH);

    if (f.activeMove) {
      const m = f.activeMove.move;
      const total = m.startup + m.active + m.recovery;
      const unitW = colW / Math.max(1, total);

      ctx.fillStyle = '#10B981';
      ctx.fillRect(colX, meterY, m.startup * unitW, meterH);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(colX + m.startup * unitW, meterY, m.active * unitW, meterH);
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(colX + (m.startup + m.active) * unitW, meterY, m.recovery * unitW, meterH);

      const playX = colX + Math.min(total, f.activeMove.frame) * unitW;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(playX - 1.5, meterY - 2, 3, meterH + 4);
    }
  }
  ctx.restore();
}

function drawMatchupIntroOverlay(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number,
  worldToScreen: (wx: number, wy: number) => { x: number; y: number }
): void {
  const intro = getMatchupIntro(state.fighters[0].id, state.fighters[1].id);
  const t = state.introElapsedFrames;

  const wrapLines = (text: string, maxW: number): string[] => {
    const words = text.split(' ');
    const lines: string[] = [];
    let curr = '';
    for (const word of words) {
      const candidate = curr ? `${curr} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW || !curr) {
        curr = candidate;
      } else {
        lines.push(curr);
        curr = word;
      }
    }
    if (curr) lines.push(curr);
    return lines;
  };

  const drawComicBubble = (
    slot: 0 | 1,
    speakerName: string,
    accentColor: string,
    line: string,
    startFrame: number,
    endFrame: number
  ) => {
    if (t < startFrame || t > endFrame) return;
    const f = state.fighters[slot];
    const cfg = FIGHTERS[f.id];
    const anchor = worldToScreen(f.x, f.y - cfg.hurtboxHeight - 28);
    const localT = t - startFrame;
    const outT = endFrame - t;
    const pop = localT < 7 ? 0.72 + (localT / 7) * 0.28 : 1;
    const alpha = outT < 8 ? Math.max(0, outT / 8) : Math.min(1, localT / 5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    const maxTextW = Math.min(270, width * 0.36);
    const wrapped = wrapLines(line, maxTextW);
    const measuredW = wrapped.reduce((acc, l) => Math.max(acc, ctx.measureText(l).width), 0);
    const boxW = Math.max(150, Math.min(maxTextW + 30, measuredW + 30));
    const lineH = 19;
    const boxH = 26 + wrapped.length * lineH + 10;

    // Position comfortably above fighter while staying clear of the top HUD bars!
    const safeMinY = 152;
    const desiredX =
      slot === 0
        ? Math.max(18, Math.min(width * 0.46 - boxW, anchor.x - boxW * 0.45))
        : Math.max(width * 0.54, Math.min(width - boxW - 18, anchor.x - boxW * 0.55));
    const desiredY = Math.max(safeMinY, Math.min(height * 0.56 - boxH, anchor.y - boxH - 18));

    const cx = desiredX + boxW * 0.5;
    const cy = desiredY + boxH * 0.5;
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -cy);

    // Crisp comic offset drop shadow
    ctx.fillStyle = '#141417';
    ctx.beginPath();
    ctx.roundRect(desiredX + 4, desiredY + 4, boxW, boxH, 12);
    ctx.fill();

    // Comic bubble body
    ctx.fillStyle = '#FAF8F2';
    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(desiredX, desiredY, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    // Speech tail pointing down toward the speaking fighter
    const tailBaseX = Math.max(desiredX + 24, Math.min(desiredX + boxW - 24, anchor.x));
    const tailTipX = Math.max(desiredX + 16, Math.min(desiredX + boxW - 16, anchor.x));
    ctx.beginPath();
    ctx.moveTo(tailBaseX - 9, desiredY + boxH - 1);
    ctx.lineTo(tailTipX, desiredY + boxH + 14);
    ctx.lineTo(tailBaseX + 9, desiredY + boxH - 1);
    ctx.closePath();
    ctx.fillStyle = '#FAF8F2';
    ctx.fill();
    ctx.strokeStyle = '#141417';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Clean interior seam cover where tail meets bubble
    ctx.fillStyle = '#FAF8F2';
    ctx.fillRect(tailBaseX - 8, desiredY + boxH - 4, 16, 5);

    // Speaker header badge
    const badgeColor = accentColor === '#FFFFFF' ? '#0284C7' : accentColor;
    ctx.fillStyle = badgeColor;
    ctx.beginPath();
    ctx.roundRect(desiredX + 12, desiredY + 8, Math.max(54, speakerName.length * 8.5 + 14), 17, 5);
    ctx.fill();

    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(speakerName.toUpperCase(), desiredX + 19, desiredY + 16.5);

    // Dialogue lines
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#141417';
    ctx.textBaseline = 'top';
    wrapped.forEach((txt, idx) => {
      ctx.fillText(txt, desiredX + 14, desiredY + 30 + idx * lineH);
    });

    ctx.restore();
  };

  const c1 = FIGHTERS[state.fighters[0].id];
  const c2 = FIGHTERS[state.fighters[1].id];

  // Center dramatic glint flare for sword standoffs or mirror matches!
  if ((intro.fx === 'clash_glint' || intro.fx === 'mirror_spark') && t >= 20 && t <= 42) {
    const mid = worldToScreen(0, -76);
    const pulse = 1 - Math.abs(t - 30) / 14;
    if (pulse > 0) {
      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.globalAlpha = pulse * 0.9;
      ctx.strokeStyle = intro.fx === 'clash_glint' ? '#FFFFFF' : '#F59E0B';
      ctx.lineWidth = 4;
      const len = 34 * pulse;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.moveTo(0, -len);
      ctx.lineTo(0, len);
      ctx.moveTo(-len * 0.55, -len * 0.55);
      ctx.lineTo(len * 0.55, len * 0.55);
      ctx.moveTo(len * 0.55, -len * 0.55);
      ctx.lineTo(-len * 0.55, len * 0.55);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Staggered 2-line back-and-forth speech bubbles (uses bespoke Story/Boss Route banter when active!)
  const p1Line = state.storyP1Line || intro.p1Line;
  const p2Line = state.storyP2Line || intro.p2Line;

  // Dynamic Comic Episode / Boss Clash Banner across upper-center arena during Story & Boss Rush!
  if (state.storyTitle && t >= 2 && t <= 128) {
    const enterP = Math.min(1, t / 10);
    const exitP = t > 116 ? Math.max(0, (128 - t) / 12) : 1;
    const bannerAlpha = enterP * exitP;
    const slideY = (1 - enterP) * -18;
    const isBossRush = state.mode === 'boss_rush';
    const kicker = state.storyEpisodeLabel
      ? state.storyEpisodeLabel.toUpperCase()
      : isBossRush
      ? 'BOSS RUSH'
      : 'STORY ROUTE';
    const headline = state.storyTitle.toUpperCase();

    ctx.save();
    ctx.globalAlpha = bannerAlpha;
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    const kickerW = ctx.measureText(kicker).width;
    ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
    const headW = ctx.measureText(headline).width;
    const panelW = Math.min(width - 48, Math.max(240, Math.max(kickerW, headW) + 52));
    const panelH = 54;
    const px = width * 0.5 - panelW * 0.5;
    const py = 132 + slideY;

    // Comic ink offset shadow
    ctx.fillStyle = isBossRush ? '#FF0000' : '#14151C';
    ctx.beginPath();
    ctx.roundRect(px + 4, py + 4, panelW, panelH, 10);
    ctx.fill();

    // High-contrast ink header plaque
    ctx.fillStyle = '#14151C';
    ctx.strokeStyle = isBossRush ? '#FF0000' : '#F8FAFC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = isBossRush ? '#FF4D4D' : '#FACC15';
    ctx.fillText(kicker, width * 0.5, py + 16);

    ctx.font = '800 17px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(headline, width * 0.5, py + 37);
    ctx.restore();
  }

  drawComicBubble(0, c1.name, c1.bodyColor, p1Line, 8, 86);
  drawComicBubble(1, c2.name, c2.bodyColor, p2Line, 54, 130);

  // Subtle bottom-center skip hint (appears after 12f grace window)
  if (t >= 12) {
    ctx.save();
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = state.storyTitle
      ? `${state.storyEpisodeLabel ? `${state.storyEpisodeLabel.toUpperCase()} · ` : ''}PRESS SPACE OR ATTACK TO SKIP`
      : intro.isMirror
      ? 'MIRROR MATCH · PRESS SPACE OR ATTACK TO SKIP'
      : 'PRESS SPACE OR ATTACK TO SKIP INTRO';
    const tw = ctx.measureText(label).width;
    const bx = width * 0.5 - tw * 0.5 - 14;
    const by = height - 34;
    ctx.fillStyle = 'rgba(20, 21, 28, 0.86)';
    ctx.beginPath();
    ctx.roundRect(bx, by - 12, tw + 28, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(label, width * 0.5, by);
    ctx.restore();
  }
}

/* ============================================================================
 * MULTI-BEAT ANIMATED CUTSCENE THEATER RENDERER
 * Reuses exact COLOURS arenas & hand-drawn fighters with camera framing + FX!
 * ============================================================================ */

function drawCutscenePopup(ctx: CanvasRenderingContext2D, popup: CutscenePopupVisual): void {
  const p = Math.max(0, Math.min(1, popup.progress));
  const bounce = p < 0.6 ? 0.4 + (p / 0.6) * 0.82 : 1.22 - ((p - 0.6) / 0.4) * 0.22;
  const bob = Math.sin(p * Math.PI * 3) * 3;

  ctx.save();
  ctx.translate(popup.x, popup.y + bob);
  ctx.scale(bounce, bounce);

  if (popup.kind === 'anger') {
    // Classic 4-corner comic anger vein mark (💢)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    const drawVein = () => {
      const r = 6;
      const len = 12;
      const dirs: [number, number][] = [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ];
      for (const [dx, dy] of dirs) {
        ctx.beginPath();
        ctx.moveTo(dx * (r + len), dy * r);
        ctx.quadraticCurveTo(dx * r, dy * r, dx * r, dy * (r + len));
        ctx.stroke();
      }
    };
    drawVein();
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 4.2;
    drawVein();
  } else if (popup.kind === 'sweat') {
    // Hand-drawn comic sweat drop
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.bezierCurveTo(10, -2, 12, 12, 0, 14);
    ctx.bezierCurveTo(-12, 12, -10, -2, 0, -16);
    ctx.closePath();
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-3, 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (popup.kind === 'spark' || popup.kind === 'star') {
    // Four-point comic energy gleam
    ctx.beginPath();
    const outer = 18;
    const inner = 5.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? outer : inner;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = popup.kind === 'star' ? '#FACC15' : '#38BDF8';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.8;
    ctx.fill();
    ctx.stroke();
  } else {
    // Bold comic "!" or "?" burst badge
    const glyph = popup.kind === 'question' ? '?' : '!';
    const color = popup.kind === 'question' ? '#0000FF' : '#FF0000';
    ctx.font = '900 32px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(glyph, 0, 0);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#14151C';
    ctx.strokeText(glyph, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(glyph, 0, 0);
  }

  ctx.restore();
}

function drawCutsceneWorldFx(
  ctx: CanvasRenderingContext2D,
  runtime: CutsceneRuntimeState,
  fx: CutsceneFxKind
): void {
  if (fx === 'none') return;
  const st = runtime.previewMatch;
  const f1 = st.fighters[0];
  const f2 = st.fighters[1];
  const t = runtime.beatFrame;

  ctx.save();
  if (fx === 'tk_rings') {
    const target = f1.id === 'blue' ? f1 : f2.id === 'blue' ? f2 : f1;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 3; i++) {
      const r = 34 + i * 18 + Math.sin(t * 0.22 + i) * 5;
      ctx.globalAlpha = 0.82 - i * 0.2;
      ctx.beginPath();
      ctx.ellipse(target.x, target.y - 58, r, r * 0.3, Math.sin(t * 0.08 + i) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (fx === 'crimson_sparks') {
    const target = f1.id === 'red' ? f1 : f2.id === 'red' ? f2 : f1;
    ctx.strokeStyle = '#FF0000';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = t * 0.14 + (i * Math.PI) / 3;
      const dist = 36 + (i % 2) * 18 + Math.sin(t * 0.3 + i) * 6;
      const sx = target.x + Math.cos(a) * dist;
      const sy = target.y - 62 + Math.sin(a * 1.3) * 34;
      ctx.beginPath();
      ctx.moveTo(sx - 7, sy);
      ctx.lineTo(sx + 7, sy);
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx, sy + 7);
      ctx.stroke();
    }
  } else if (fx === 'rage_burst') {
    const target = f1.id === 'green' ? f1 : f2.id === 'green' ? f2 : f1;
    const wave = Math.min(1, t / 24);
    ctx.strokeStyle = 'rgba(50, 205, 50, 0.85)';
    ctx.lineWidth = 5 * (1 - wave * 0.6);
    ctx.beginPath();
    ctx.arc(target.x, target.y - 64, 32 + wave * 95, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx === 'dust_stomp') {
    const burstT = Math.min(1, t / 22);
    ctx.fillStyle = `rgba(241, 245, 249, ${0.85 * (1 - burstT)})`;
    ctx.strokeStyle = `rgba(20, 21, 28, ${0.55 * (1 - burstT)})`;
    ctx.lineWidth = 2;
    const anchor = runtime.script.beats[runtime.beatIndex]?.speaker === 'p2' ? f2 : f1;
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const px = anchor.x + i * (18 + burstT * 28);
      const py = -8 - Math.abs(i) * 4 - burstT * 14;
      const rad = (11 - Math.abs(i) * 2) * (1 - burstT * 0.4);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, rad), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fx === 'blade_clash') {
    const midX = (f1.x + f2.x) * 0.5;
    const gleam = Math.max(0, 1 - t / 26);
    ctx.strokeStyle = `rgba(255, 255, 255, ${gleam})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(midX - 75, -110);
    ctx.lineTo(midX + 75, -24);
    ctx.moveTo(midX - 60, -28);
    ctx.lineTo(midX + 60, -104);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderCutscene(
  ctx: CanvasRenderingContext2D,
  runtime: CutsceneRuntimeState,
  width: number,
  height: number
): void {
  const st = runtime.previewMatch;
  const impactMode = getImpactFrameMode(st);

  ctx.save();

  // 1. Arena Backdrop (or stark Impact Frame sheet on comic clash beats!)
  if (impactMode === 'dark_invert') {
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, width, height);
  } else if (impactMode === 'light_invert') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else {
    drawArenaBackdrop(ctx, st, width, height);
  }

  // 2. Dynamic Cinematic Camera Transform (anchors the stage floor right above the bottom cinema dialogue dock)
  const baseScale = Math.min(width / 1120, height / 620);
  const scale = baseScale * st.camera.zoom;
  const groundScreenY = height * 0.77;
  const camPivotX = width * 0.5 + st.camera.shakeX;
  const camPivotY = groundScreenY + st.camera.shakeY;

  ctx.save();
  ctx.translate(camPivotX, camPivotY);
  if (Math.abs(st.camera.tilt) > 0.0005) {
    ctx.rotate(st.camera.tilt);
  }
  ctx.scale(scale, scale);
  ctx.translate(-st.camera.x, -st.camera.y - 26);

  if (impactMode === 'none') {
    drawArenaWorldProps(ctx, st, runtime.env);
  }
  drawArenaDeck(ctx, st, impactMode);

  if (impactMode !== 'none') {
    drawImpactFrameRays(ctx, st, impactMode);
  }

  // 3. Afterimages, shadows, world FX, actors, dust puffs, slash arcs, bursts, comic popups
  if (impactMode === 'none') {
    for (const img of st.afterimages) {
      const alpha = Math.max(0, (1 - img.age / img.maxAge) * 0.48);
      drawAfterimage(ctx, img.x, img.y, img.facing, img.color, img.hollowHead, img.heightScale, alpha);
    }
    for (const f of st.fighters) {
      drawShadow(ctx, f, st);
    }
    drawCutsceneWorldFx(ctx, runtime, runtime.activeFx);
    // Cutscene ground dust puffs (door slams, skids, stomps, drops!)
    for (const puff of runtime.env.dustPuffs) {
      const p = Math.min(1, puff.age / puff.maxAge);
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - p);
      ctx.fillStyle = puff.color;
      ctx.strokeStyle = '#14151C';
      ctx.lineWidth = 2;
      for (const dir of [-1, 1]) {
        const px = puff.x + dir * (10 + p * 26) * puff.scale;
        const py = puff.y - 6 - p * 14 * puff.scale;
        const rad = Math.max(2, (11 - p * 5) * puff.scale);
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  for (const f of st.fighters) {
    drawFighter(ctx, f, st, impactMode, false, true, runtime.actors[f.slot]);
  }

  for (const slash of st.slashes) {
    drawSlashArc(ctx, slash, impactMode);
  }

  for (const burst of st.impactBursts) {
    drawImpactBurst(ctx, burst, impactMode);
  }

  if (impactMode === 'none') {
    for (const popup of runtime.popups) {
      drawCutscenePopup(ctx, popup);
    }
  }

  ctx.restore();

  // 4. Dramatic Comic Speedlines on Clash / Freeze Punchline Beats!
  if ((runtime.activeFx === 'speed_lines' || runtime.freezePunchlineActive) && impactMode === 'none') {
    ctx.save();
    const cx = width * 0.5;
    const cy = height * 0.44;
    const maxR = Math.hypot(width, height) * 0.66;
    const lineCount = 34;
    ctx.strokeStyle = 'rgba(20, 21, 28, 0.24)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < lineCount; i++) {
      const a = (i / lineCount) * Math.PI * 2 + (runtime.totalFrame % 6) * 0.015;
      const innerR = Math.min(width, height) * (0.28 + ((i * 7) % 10) * 0.014);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export interface ExplorationFaceExpressionInput {
  focus: number;
  airborne: number;
  airDir: number;
  landImpact: number;
  isBlinking?: boolean;
}

export interface ExplorationGreenFacePose {
  /** Normalized face horizontal offset within head radius r=24 */
  faceOffsetX: number;
  /** Normalized face vertical offset within head radius r=24 */
  faceOffsetY: number;
  /** Exact 48:602 stroke width in normalized headDiameter=48 coordinate space */
  strokeWidth: number;
  backBrow: { x1: number; y1: number; x2: number; y2: number };
  frontBrow: { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number };
  backEye: { x: number; y1: number; y2: number };
  frontEye: { x: number; y1: number; y2: number };
  mouth: { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number };
}

export interface ExplorationPoseOverride {
  hipX: number;
  hipY: number;
  shoulderX: number;
  shoulderY: number;
  spineCurve: number;
  headX: number;
  headY: number;
  leftFootX: number;
  leftFootY: number;
  rightFootX: number;
  rightFootY: number;
  leftKneeX: number;
  leftKneeY: number;
  rightKneeX: number;
  rightKneeY: number;
  kneeBendX: number;
  backShoulderX: number;
  backShoulderY: number;
  backElbowX: number;
  backElbowY: number;
  backHandX: number;
  backHandY: number;
  backElbowOffsetX: number;
  backElbowOffsetY: number;
  frontShoulderX: number;
  frontShoulderY: number;
  frontElbowX: number;
  frontElbowY: number;
  frontHandX: number;
  frontHandY: number;
  frontElbowOffsetX: number;
  frontElbowOffsetY: number;
  /** Update 2D.9 (B1): Continuous foot facing (-1 outward idle .. +1 forward locomotion) */
  backFootDir: number;
  expression?: ExplorationFaceExpressionInput;
  storyMood?: ExplorationStoryMood;
  storySpeaking?: boolean;
}

export interface ExplorationAvatarRenderParams {
  id: FighterId;
  scale: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  actionState: 'idle' | 'walk' | 'jump' | 'fall';
  walkCycle: number;
  /** Smooth 0..1 locomotion blend between standing idle and moving */
  moveSpeedRatio: number;
  /** Smooth 0..1 walk-to-sprint momentum blend */
  sprintBlend: number;
  /** Brief countdown (> 0) right after executing a mid-air double jump */
  doubleJumpCueFrames: number;
  /** Smoothly interpolated contextual facial expression weights */
  expression?: ExplorationFaceExpressionInput;
  squashX: number;
  squashY: number;
  frameCount: number;
  shadowSurfaceY: number;
  /** Optional Story Theater choreography pose & listener reaction state */
  storyPose?: string;
  storyPoseFrame?: number;
  storyReaction?: string;
  storyReactionFrame?: number;
  storySpeaking?: boolean;
  /** Optional semantic story/NPC mood so playable Colourites match dialogue tone */
  storyMood?: ExplorationStoryMood;
  /** Update 2D.9 (A1): Upper-body action overlay (nudge / sprint-bump) layered AFTER locomotion & airborne poses */
  actionOverlayPose?: string;
  actionOverlayProgress?: number;
  /** Update 2D.9 (B1): Signed -1..+1 turnaround momentum lean during quick grounded reversals */
  turnaroundLean?: number;
}

// Isolated rendering-only adapter so exploration reuses the exact procedural
// stick-figure, feet, proportions, and facial expression pipeline from drawFighter()
// without ever touching live combat MatchState.
let explorationRenderAdapter: MatchState | null = null;

function getExplorationRenderAdapter(): MatchState {
  if (!explorationRenderAdapter) {
    explorationRenderAdapter = createMatchState({
      p1: 'green',
      p2: 'black',
      mode: 'training',
      aiDifficulty: 'dummy',
      stageType: 'flat',
      arenaTheme: 'warm_room',
      impactFrameFrequency: 'off',
      matchModifier: 'standard',
      showHitboxes: false,
    });
    explorationRenderAdapter.roundPhase = 'fighting';
    explorationRenderAdapter.introDialogueActive = false;
    explorationRenderAdapter.bannerText = '';
    explorationRenderAdapter.bannerSubtext = '';
  }
  return explorationRenderAdapter;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Exact 2-bone forward kinematics for an arm:
 * - upperAngle: radians from straight down (+y); positive = forward (+x), negative = backward (-x)
 * - elbowBend: radians of forward flexion (>= 0 so elbows never hyperextend backwards)
 */
function solveExplorationArmFK(
  sx: number,
  sy: number,
  upperArmLen: number,
  forearmLen: number,
  upperAngle: number,
  elbowBend: number
): { elbowX: number; elbowY: number; handX: number; handY: number } {
  const elbowX = sx + Math.sin(upperAngle) * upperArmLen;
  const elbowY = sy + Math.cos(upperAngle) * upperArmLen;
  const forearmAngle = upperAngle + elbowBend;
  const handX = elbowX + Math.sin(forearmAngle) * forearmLen;
  const handY = elbowY + Math.cos(forearmAngle) * forearmLen;
  return { elbowX, elbowY, handX, handY };
}

/**
 * Exact 2-bone inverse kinematics for a leg from hip to ankle with anterior (+x) knee bend.
 * Clamps foot gently if target exceeds thigh + shin length so legs never stretch or detach.
 */
function solveExplorationLegIK(
  hx: number,
  hy: number,
  targetFootX: number,
  targetFootY: number,
  thighLen: number,
  shinLen: number
): { kneeX: number; kneeY: number; footX: number; footY: number } {
  const dx = targetFootX - hx;
  const dy = targetFootY - hy;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = thighLen + shinLen - 0.35;
  const minReach = Math.abs(thighLen - shinLen) + 0.5;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const scale = rawDist > maxReach && rawDist > 0.0001 ? maxReach / rawDist : 1;
  const footX = hx + dx * scale;
  const footY = hy + dy * scale;

  const baseAngle = Math.atan2(footY - hy, footX - hx);
  const cosA = Math.max(
    -1,
    Math.min(1, (thighLen * thighLen + dist * dist - shinLen * shinLen) / (2 * thighLen * dist))
  );
  const hipOffset = Math.acos(cosA);
  // In canvas coords (+x right, +y down), subtracting hipOffset bends the knee forward (+x)
  const thighAngle = baseAngle - hipOffset;

  return {
    kneeX: hx + Math.cos(thighAngle) * thighLen,
    kneeY: hy + Math.sin(thighAngle) * thighLen,
    footX,
    footY,
  };
}

/** Evaluates a point along the quadratic torso spine from hip (t=0) to top shoulder (t=1). */
function pointOnTorsoSpine(
  hipX: number,
  hipY: number,
  shoulderX: number,
  shoulderY: number,
  spineCurve: number,
  t: number
): { x: number; y: number } {
  const u = 1 - t;
  const cx = (hipX + shoulderX) * 0.5 + spineCurve;
  const cy = (hipY + shoulderY) * 0.5;
  return {
    x: u * u * hipX + 2 * u * t * cx + t * t * shoulderX,
    y: u * u * hipY + 2 * u * t * cy + t * t * shoulderY,
  };
}

/**
 * Update 2D.9 (A1): Layers deliberate physical interaction upper-body poses (nudge,
 * casual poke, sprint shoulder-bump) cleanly on top of grounded idle, walk, sprint,
 * or airborne rigs so locomotion never overrides them.
 */
function applyExplorationActionOverlay(
  rig: ExplorationPoseOverride,
  params: ExplorationAvatarRenderParams,
  hs: number,
  headR: number,
  hollowHead: boolean,
  upperArmLen: number,
  forearmLen: number
): ExplorationPoseOverride {
  const pose = params.actionOverlayPose;
  if (!pose) return rig;
  const rawProgress = Math.max(0, Math.min(1, params.actionOverlayProgress ?? 0.4));
  // Punchy snap-in (0..0.22), clear hold (0.22..0.62), smooth release (0.62..1.0)
  const w =
    rawProgress < 0.22
      ? smoothstep01(rawProgress / 0.22)
      : rawProgress < 0.62
        ? 1
        : 1 - smoothstep01((rawProgress - 0.62) / 0.38);
  if (w <= 0.001) return rig;

  let leanAdd = 0;
  let spineCurveAdd = 0;
  let shoulderYAdd = 0;
  let targetFrontUpper = 1.48;
  let targetFrontElbow = 0.14;
  let targetBackUpper = -0.78;
  let targetBackElbow = 1.15;

  switch (pose) {
    case 'clash_lunge':
      // Energetic shoulder-bump / shove lunge (heavier for Red, bouncier for Orange)
      leanAdd = (params.id === 'red' ? 7.4 : params.id === 'orange' ? 6.6 : 6.0) * hs;
      spineCurveAdd = (params.id === 'red' ? 2.2 : 1.7) * hs;
      shoulderYAdd = (params.id === 'orange' ? -0.6 : 1.8) * hs;
      targetFrontUpper = params.id === 'red' ? 1.62 : 1.54;
      targetFrontElbow = params.id === 'red' ? 0.18 : 0.12;
      targetBackUpper = -1.06;
      targetBackElbow = 1.18;
      break;
    case 'point_accuse':
      // Sharp jab / playful poke (composed for White, cautious for Blue, snappy for Green)
      leanAdd = (params.id === 'white' ? 3.2 : params.id === 'blue' ? 3.6 : 4.8) * hs;
      spineCurveAdd = (params.id === 'white' ? 0.5 : 1.2) * hs;
      targetFrontUpper = params.id === 'white' ? 1.52 : params.id === 'blue' ? 1.38 : 1.48;
      targetFrontElbow = params.id === 'white' ? 0.06 : params.id === 'blue' ? 0.22 : 0.08;
      targetBackUpper = params.id === 'white' ? -0.44 : -0.74;
      targetBackElbow = params.id === 'white' ? 0.58 : 1.24;
      break;
    case 'casual_poke':
      // Update 2D.9 (B6): Black's relaxed, cool one-handed forward flick/tap (keeps back arm loose)
      leanAdd = 2.4 * hs;
      spineCurveAdd = 0.45 * hs;
      targetFrontUpper = 1.38;
      targetFrontElbow = 0.18;
      targetBackUpper = -0.34;
      targetBackElbow = 0.28;
      break;
    case 'shrug':
      leanAdd = 2.4 * hs;
      shoulderYAdd = -1.4 * hs;
      targetFrontUpper = 1.18;
      targetFrontElbow = 0.62;
      targetBackUpper = -0.92;
      targetBackElbow = -0.72;
      break;
    default:
      leanAdd = 4.0 * hs;
      targetFrontUpper = 1.42;
      targetFrontElbow = 0.18;
      break;
  }

  const shoulderX = rig.shoulderX + leanAdd * w;
  const shoulderY = rig.shoulderY + shoulderYAdd * w;
  const spineCurve = rig.spineCurve + spineCurveAdd * w;
  const headX = rig.headX + leanAdd * 0.85 * w;
  const headY = shoulderY - headR * (hollowHead ? 0.88 : 0.78);

  const shoulderAttach = pointOnTorsoSpine(
    rig.hipX,
    rig.hipY,
    shoulderX,
    shoulderY,
    spineCurve,
    0.76
  );
  const frontShoulderX = shoulderAttach.x + 0.6 * hs;
  const frontShoulderY = shoulderAttach.y;
  const backShoulderX = shoulderAttach.x - 0.8 * hs;
  const backShoulderY = shoulderAttach.y;

  // Compute current upper-arm angles from rig elbows so we interpolate smoothly by FK
  const curFrontUpper = Math.atan2(
    rig.frontElbowX - rig.frontShoulderX,
    rig.frontElbowY - rig.frontShoulderY
  );
  const curFrontForearm = Math.atan2(
    rig.frontHandX - rig.frontElbowX,
    rig.frontHandY - rig.frontElbowY
  );
  const curFrontElbow = curFrontForearm - curFrontUpper;

  const curBackUpper = Math.atan2(
    rig.backElbowX - rig.backShoulderX,
    rig.backElbowY - rig.backShoulderY
  );
  const curBackForearm = Math.atan2(
    rig.backHandX - rig.backElbowX,
    rig.backHandY - rig.backElbowY
  );
  const curBackElbow = curBackForearm - curBackUpper;

  const frontArm = solveExplorationArmFK(
    frontShoulderX,
    frontShoulderY,
    upperArmLen,
    forearmLen,
    lerpNum(curFrontUpper, targetFrontUpper, w),
    lerpNum(curFrontElbow, targetFrontElbow, w)
  );
  const backArm = solveExplorationArmFK(
    backShoulderX,
    backShoulderY,
    upperArmLen,
    forearmLen,
    lerpNum(curBackUpper, targetBackUpper, w),
    lerpNum(curBackElbow, targetBackElbow, w)
  );

  return {
    ...rig,
    shoulderX,
    shoulderY,
    spineCurve,
    headX,
    headY,
    frontShoulderX,
    frontShoulderY,
    frontElbowX: frontArm.elbowX,
    frontElbowY: frontArm.elbowY,
    frontHandX: frontArm.handX,
    frontHandY: frontArm.handY,
    backShoulderX,
    backShoulderY,
    backElbowX: backArm.elbowX,
    backElbowY: backArm.elbowY,
    backHandX: backArm.handX,
    backHandY: backArm.handY,
  };
}

export function evaluateExplorationLocomotionRig(
  params: ExplorationAvatarRenderParams,
  hs: number,
  headR: number,
  hollowHead: boolean
): ExplorationPoseOverride {
  // Proportioned stick-figure bone lengths matched to Green's combat torso (30*hs) & legs (36*hs)
  const upperArmLen = 14.8 * hs;
  const forearmLen = 14.2 * hs;
  const thighLen = 19.2 * hs;
  const shinLen = 18.8 * hs;

  const loco = smoothstep01(params.moveSpeedRatio);
  const run = smoothstep01(params.sprintBlend);
  const phase = params.walkCycle;
  const land = Math.max(0, Math.min(1, params.expression?.landImpact ?? 0));
  const turnLean = Math.max(-1, Math.min(1, params.turnaroundLean ?? 0));

  // Update 2D.9 (B1): Continuous airborne blend (smooth takeoff & touchdown, zero 1-frame snap!)
  const airBlend = params.grounded
    ? smoothstep01((params.expression?.airborne ?? 0) * 0.55)
    : smoothstep01(0.45 + (params.expression?.airborne ?? 1) * 0.55);

  // 1. CHARACTER-SPECIFIC IDLE + LOCOMOTION IDENTITY (A2 + B4)
  const idleBreathe = Math.sin(params.frameCount * 0.045) * 0.55 * hs;
  const idleArmBreath = Math.sin(params.frameCount * 0.045 - 0.4) * 0.014;

  // Deterministic subtle idle micro-fidgets (~36 frames every 340–420 frames when standing still)
  const fidgetActive = loco < 0.08 && !params.storyPose;
  const computeFidget = (period: number, phaseShift: number): number => {
    if (!fidgetActive) return 0;
    const t = (params.frameCount + phaseShift) % period;
    if (t >= 38) return 0;
    return Math.sin((t / 38) * Math.PI);
  };

  let idleHipX = 0;
  let idleHipY = -36 * hs;
  let idleLean = 0.8 * hs;
  let idleSpineCurve = -1.1 * hs;
  let idleShoulderYOffset = -idleBreathe;
  let idleLeftFootX = -9.2 * hs;
  let idleRightFootX = 10.2 * hs;
  let idleFrontUpperAngle = 0.72 + idleArmBreath;
  let idleFrontElbowBend = -1.26 - idleArmBreath * 1.4;
  let idleBackUpperAngle = -0.82 - idleArmBreath;
  let idleBackElbowBend = 1.44 + idleArmBreath * 1.4;
  let walkSwingScale = 1.0;
  let walkBobScale = 1.0;
  let walkLeanBase = 3.4;
  let sprintLeanBase = 9.2;
  let sprintBobScale = 1.0;
  let sprintArmUpperBias = -0.14;
  let sprintArmSwing = 0.68;
  let sprintArmElbow = 1.4;
  let jumpStyleLean = 0;
  let jumpArmSpread = 0;

  if (params.id === 'green') {
    const f = computeFidget(380, 90);
    idleLean += f * 0.9 * hs;
    idleFrontUpperAngle += f * 0.05;
  } else if (params.id === 'black') {
    // Black: relaxed, slouched cool posture; sleek low aerodynamic sprint with swept-back arms
    const f = computeFidget(410, 140);
    idleLean = (-1.6 - f * 0.7) * hs;
    idleSpineCurve = -2.1 * hs;
    idleLeftFootX = -10.4 * hs;
    idleRightFootX = 11.2 * hs;
    idleFrontUpperAngle = 0.16 + idleArmBreath * 0.8 + f * 0.06;
    idleFrontElbowBend = 0.42;
    idleBackUpperAngle = -0.34 - idleArmBreath * 0.8;
    idleBackElbowBend = 0.24;
    walkSwingScale = 0.76;
    walkBobScale = 0.78;
    walkLeanBase = 2.4;
    sprintLeanBase = 12.2;
    sprintBobScale = 0.76;
    sprintArmUpperBias = -0.78;
    sprintArmSwing = 0.28;
    sprintArmElbow = 0.48;
    jumpStyleLean = 2.2;
    jumpArmSpread = -0.28;
  } else if (params.id === 'blue') {
    // Blue: upright, conscientious posture; tidy brisk jog/sprint with high bent elbows
    const f = computeFidget(350, 45);
    idleLean = (0.3 + f * 0.6) * hs;
    idleSpineCurve = 0.35 * hs;
    idleLeftFootX = -8.0 * hs;
    idleRightFootX = 8.6 * hs;
    idleFrontUpperAngle = 0.22 + idleArmBreath * 0.6 + f * 0.14;
    idleFrontElbowBend = 0.46 + f * 0.18;
    idleBackUpperAngle = -0.24 - idleArmBreath * 0.6;
    idleBackElbowBend = 0.3;
    walkSwingScale = 0.92;
    walkBobScale = 0.88;
    walkLeanBase = 2.8;
    sprintLeanBase = 7.2;
    sprintBobScale = 0.94;
    sprintArmUpperBias = 0.08;
    sprintArmSwing = 0.62;
    sprintArmElbow = 1.56;
    jumpStyleLean = -0.8;
    jumpArmSpread = 0.12;
  } else if (params.id === 'orange') {
    // Orange: bouncy restless kid-brother idle; high-energy wide-pump springy sprint & joyful jump
    const kidBounce = Math.abs(Math.sin(params.frameCount * 0.105)) * 2.3 * hs;
    const f = computeFidget(310, 20);
    idleHipY = -36 * hs - kidBounce - f * 1.0 * hs;
    idleShoulderYOffset = -kidBounce * 1.05 - f * 1.1 * hs;
    idleLean = 2.0 * hs;
    idleSpineCurve = 0.95 * hs;
    idleLeftFootX = -9.8 * hs;
    idleRightFootX = 10.8 * hs;
    idleFrontUpperAngle = 0.32 + Math.sin(params.frameCount * 0.105) * 0.07 + f * 0.14;
    idleFrontElbowBend = 0.88;
    idleBackUpperAngle = -0.46 - Math.sin(params.frameCount * 0.105) * 0.07;
    idleBackElbowBend = 0.74;
    walkSwingScale = 1.2;
    walkBobScale = 1.24;
    walkLeanBase = 4.2;
    sprintLeanBase = 10.6;
    sprintBobScale = 1.32;
    sprintArmUpperBias = 0.02;
    sprintArmSwing = 0.86;
    sprintArmElbow = 1.22;
    jumpStyleLean = 1.0;
    jumpArmSpread = 0.44;
  } else if (params.id === 'red') {
    // Red: intense wide-planted battle-ready stance; heavy forward-charging sprint & fierce tucked jump
    const readyPulse = Math.sin(params.frameCount * 0.075) * 0.8 * hs;
    const f = computeFidget(360, 175);
    idleHipY = -35.2 * hs + readyPulse * 0.4;
    idleShoulderYOffset = readyPulse * 0.6 - f * 0.8 * hs;
    idleLean = (2.6 + f * 0.8) * hs;
    idleSpineCurve = 1.25 * hs;
    idleLeftFootX = -11.4 * hs;
    idleRightFootX = 12.2 * hs;
    idleFrontUpperAngle = 0.46 + idleArmBreath * 1.2 + f * 0.12;
    idleFrontElbowBend = 0.96;
    idleBackUpperAngle = -0.56 - idleArmBreath * 1.2;
    idleBackElbowBend = 0.84;
    walkSwingScale = 1.1;
    walkBobScale = 1.06;
    walkLeanBase = 4.6;
    sprintLeanBase = 11.8;
    sprintBobScale = 1.12;
    sprintArmUpperBias = 0.14;
    sprintArmSwing = 0.76;
    sprintArmElbow = 1.54;
    jumpStyleLean = 2.8;
    jumpArmSpread = -0.14;
  } else if (params.id === 'white') {
    // Update 2D.9 (A2): White's calm, poised analytical stance — positive elbowBend folds forearms cleanly behind back (ZERO hyperextension!)
    const f = computeFidget(430, 210);
    idleLean = (-0.4 + f * 0.4) * hs;
    idleSpineCurve = -0.35 * hs;
    idleLeftFootX = -8.2 * hs;
    idleRightFootX = 8.8 * hs;
    idleFrontUpperAngle = -0.50 + idleArmBreath * 0.4;
    idleFrontElbowBend = 0.62 + f * 0.06;
    idleBackUpperAngle = -0.60 - idleArmBreath * 0.4;
    idleBackElbowBend = 0.68;
    walkSwingScale = 0.74;
    walkBobScale = 0.72;
    walkLeanBase = 2.2;
    sprintLeanBase = 7.6;
    sprintBobScale = 0.74;
    sprintArmUpperBias = -0.24;
    sprintArmSwing = 0.54;
    sprintArmElbow = 1.28;
    jumpStyleLean = -0.5;
    jumpArmSpread = -0.08;
  }

  // 1b. STORY THEATER CHOREOGRAPHY POSE & LISTENER REACTION OVERRIDES (blends seamlessly out of walk/run!)
  const storyPose = params.storyPose;
  const poseFrame = params.storyPoseFrame ?? params.frameCount;
  const reaction = params.storyReaction;
  const reactFrame = params.storyReactionFrame ?? params.frameCount;

  if (storyPose && storyPose !== 'idle' && storyPose !== 'walk' && storyPose !== 'run' && storyPose !== 'jump') {
    const pulse = Math.sin(poseFrame * 0.24);
    const fastShake = Math.sin(poseFrame * 1.45);
    const earlyDecay = Math.max(0, 1 - poseFrame / 18);

    switch (storyPose) {
      case 'land_crouch':
        idleHipY = -31.5 * hs;
        idleLean = 4.6 * hs;
        idleSpineCurve = 2.0 * hs;
        idleLeftFootX = -12.2 * hs;
        idleRightFootX = 12.8 * hs;
        idleFrontUpperAngle = 0.65;
        idleFrontElbowBend = 0.9;
        idleBackUpperAngle = -0.75;
        idleBackElbowBend = 0.65;
        break;
      case 'point_accuse':
        idleLean = (4.8 + Math.max(0, pulse) * 1.2) * hs;
        idleSpineCurve = 1.6 * hs;
        idleLeftFootX = -10.5 * hs;
        idleRightFootX = 12.6 * hs;
        idleFrontUpperAngle = 1.44 + pulse * 0.1;
        idleFrontElbowBend = 0.1;
        idleBackUpperAngle = -0.78;
        idleBackElbowBend = 1.32;
        break;
      case 'casual_poke':
        idleLean = 2.4 * hs;
        idleSpineCurve = 0.45 * hs;
        idleFrontUpperAngle = 1.38;
        idleFrontElbowBend = 0.18;
        idleBackUpperAngle = -0.34;
        idleBackElbowBend = 0.28;
        break;
      case 'cross_arms':
        idleLean = -1.8 * hs;
        idleSpineCurve = -1.6 * hs;
        idleLeftFootX = -9.6 * hs;
        idleRightFootX = 10.4 * hs;
        idleFrontUpperAngle = 0.36;
        idleFrontElbowBend = -1.72;
        idleBackUpperAngle = -0.32;
        idleBackElbowBend = 1.68;
        break;
      case 'shrug':
        idleShoulderYOffset -= 2.8 * hs;
        idleLean = -0.6 * hs;
        idleFrontUpperAngle = 1.08 + pulse * 0.08;
        idleFrontElbowBend = 1.12;
        idleBackUpperAngle = -1.08 - pulse * 0.08;
        idleBackElbowBend = -1.12;
        break;
      case 'facepalm':
        idleLean = 2.8 * hs;
        idleSpineCurve = 2.4 * hs;
        idleShoulderYOffset += 1.4 * hs;
        idleFrontUpperAngle = 1.68 + Math.sin(poseFrame * 0.14) * 0.04;
        idleFrontElbowBend = 1.78;
        idleBackUpperAngle = -0.26;
        idleBackElbowBend = 0.25;
        break;
      case 'shock_jolt':
        idleHipX = -earlyDecay * 3.5 * hs;
        idleHipY = (-37.2 - earlyDecay * 2.5) * hs;
        idleLean = (-4.5 + fastShake * earlyDecay * 2.2) * hs;
        idleSpineCurve = -2.4 * hs;
        idleLeftFootX = -12.0 * hs;
        idleRightFootX = 11.4 * hs;
        idleFrontUpperAngle = 1.98 + earlyDecay * 0.25;
        idleFrontElbowBend = 0.52;
        idleBackUpperAngle = -1.92 - earlyDecay * 0.25;
        idleBackElbowBend = -0.48;
        break;
      case 'rage_shake':
        idleHipX = fastShake * 1.9 * hs;
        idleHipY = -34.2 * hs;
        idleLean = (5.4 + fastShake * 1.2) * hs;
        idleSpineCurve = 2.4 * hs;
        idleLeftFootX = -13.2 * hs;
        idleRightFootX = 13.8 * hs;
        idleFrontUpperAngle = 0.64 + fastShake * 0.12;
        idleFrontElbowBend = 1.44;
        idleBackUpperAngle = -0.68 - fastShake * 0.12;
        idleBackElbowBend = -1.36;
        break;
      case 'recoil':
        idleHipX = -2.6 * hs;
        idleLean = -5.4 * hs;
        idleSpineCurve = -2.5 * hs;
        idleLeftFootX = -13.0 * hs;
        idleRightFootX = 10.6 * hs;
        idleFrontUpperAngle = 0.92;
        idleFrontElbowBend = 1.12;
        idleBackUpperAngle = -0.88;
        idleBackElbowBend = 0.42;
        break;
      case 'laugh_cackle': {
        const cackle = Math.abs(Math.sin(poseFrame * 0.36));
        idleHipY = (-35.5 - cackle * 2.4) * hs;
        idleLean = (-2.6 - cackle * 1.8) * hs;
        idleSpineCurve = -1.8 * hs;
        idleFrontUpperAngle = 0.95 + cackle * 0.22;
        idleFrontElbowBend = 0.65;
        idleBackUpperAngle = -0.55;
        idleBackElbowBend = 1.35;
        break;
      }
      case 'battle_stance':
        idleHipY = -33.6 * hs + pulse * 0.9 * hs;
        idleLean = 4.2 * hs;
        idleSpineCurve = 1.6 * hs;
        idleLeftFootX = -13.6 * hs;
        idleRightFootX = 14.4 * hs;
        idleFrontUpperAngle = 0.72 + pulse * 0.08;
        idleFrontElbowBend = 1.34;
        idleBackUpperAngle = -0.45 - pulse * 0.08;
        idleBackElbowBend = 1.48;
        break;
      case 'clash_lunge':
        idleHipX = 3.2 * hs;
        idleHipY = -32.2 * hs;
        idleLean = 10.2 * hs;
        idleSpineCurve = 3.0 * hs;
        idleLeftFootX = -15.6 * hs;
        idleRightFootX = 17.0 * hs;
        idleFrontUpperAngle = 1.62;
        idleFrontElbowBend = 0.08;
        idleBackUpperAngle = -1.12;
        idleBackElbowBend = 1.22;
        break;
    }
  } else if (reaction && reaction !== 'none') {
    const earlyReact = Math.max(0, 1 - reactFrame / 16);
    if (reaction === 'double_take') {
      idleLean += (-3.4 * earlyReact + Math.sin(reactFrame * 0.3) * 0.8) * hs;
      idleFrontUpperAngle += 0.35 * earlyReact;
    } else if (reaction === 'nervous_fidget') {
      const fidget = Math.sin(reactFrame * 0.55) * 1.3 * hs;
      idleHipX += fidget * 0.5;
      idleShoulderYOffset -= Math.abs(fidget) * 0.7;
      idleFrontUpperAngle = 0.35 + Math.sin(reactFrame * 0.45) * 0.08;
      idleFrontElbowBend = 1.25;
      idleBackUpperAngle = -0.35;
      idleBackElbowBend = -1.1;
    } else if (reaction === 'lean_in') {
      idleLean += 3.2 * hs;
      idleSpineCurve += 1.0 * hs;
    } else if (reaction === 'recoil_step') {
      idleLean -= 3.2 * hs;
      idleHipX -= 1.6 * hs;
    } else if (reaction === 'head_turn') {
      idleLean += Math.sin(reactFrame * 0.08) * 0.9 * hs;
    }
  }

  const idleShoulderX = idleHipX + idleLean;
  const idleShoulderY = -66 * hs + idleShoulderYOffset;

  const idleLeftFootY = 0;
  const idleRightFootY = 0;

  // 2. LOCOMOTION POSE (Continuous blend between character-distinct Walk and Sprint)
  const locoLean = lerpNum(walkLeanBase, sprintLeanBase, run) * hs;
  const locoSpineCurve = lerpNum(1.0, 2.6 + (sprintLeanBase - 9.2) * 0.15, run) * hs;

  const walkBob = (1.6 - Math.abs(Math.cos(phase)) * 3.2) * hs * walkBobScale;
  const runBob = (-Math.abs(Math.sin(phase - 0.3)) * 4.8 + 2.0) * hs * sprintBobScale;
  const locoBob = lerpNum(walkBob, runBob, run);

  const locoHipX = lerpNum(0.4, 1.8, run) * hs;
  const locoHipY = -36 * hs + locoBob;
  const locoShoulderX = locoHipX + locoLean * 0.82;
  const locoShoulderY = -66 * hs + locoBob * 0.92 + run * (1.8 + (sprintLeanBase - 9.2) * 0.2) * hs;

  // Foot trajectory helper for walk vs sprint (exact half-stride 16.5..22.5 matches engine B2!)
  const computeLocomotionFoot = (legPhase: number): [number, number] => {
    const s = Math.sin(legPhase);
    const c = Math.cos(legPhase);

    const walkFx = s * 16.5 * hs;
    const walkFy = c > 0 ? -Math.pow(c, 0.85) * 6.2 * hs : 0;

    const runFx = s * 22.5 * hs - 2.4 * hs;
    const runForwardLift = c > 0 ? Math.pow(c, 0.88) * 11.2 * hs : 0;
    const runBackKick =
      s < -0.2 ? Math.pow(Math.min(1, (-s - 0.2) / 0.8), 1.1) * 14.5 * hs : 0;
    const runFy = -Math.max(runForwardLift, runBackKick);

    return [lerpNum(walkFx, runFx, run), lerpNum(walkFy, runFy, run)];
  };

  const [locoLeftFootX, locoLeftFootY] = computeLocomotionFoot(phase);
  const [locoRightFootX, locoRightFootY] = computeLocomotionFoot(phase + Math.PI);

  // TRUE CONTRALATERAL ARM OPPOSITION with character-specific sprint cadence
  const armPhase = phase - 0.16;
  const frontSwing = Math.sin(armPhase);
  const backSwing = -frontSwing;

  const computeLocomotionArmAngles = (swing: number): { upperAngle: number; elbowBend: number } => {
    const walkUpper = swing * 0.54 * walkSwingScale - 0.04;
    const walkElbow = 0.24 + Math.max(0, swing) * 0.28 * walkSwingScale - Math.max(0, -swing) * 0.06;

    const runUpper = sprintArmUpperBias + swing * sprintArmSwing;
    const runElbow = sprintArmElbow + swing * 0.2;

    return {
      upperAngle: lerpNum(walkUpper, runUpper, run),
      elbowBend: lerpNum(walkElbow, runElbow, run),
    };
  };

  const locoFrontArm = computeLocomotionArmAngles(frontSwing);
  const locoBackArm = computeLocomotionArmAngles(backSwing);

  // 3. GROUNDED BLEND + IK LANDING CROUCH + TURNAROUND MOMENTUM (B1)
  const landCrouchHip = land * 4.8 * hs;
  const landCrouchLean = land * 2.4 * hs;
  const turnShift = turnLean * 5.0 * hs;

  const gHipX = lerpNum(idleHipX, locoHipX, loco) - turnLean * 1.4 * hs;
  const gHipY = lerpNum(idleHipY, locoHipY, loco) + landCrouchHip;
  const gShoulderX = lerpNum(idleShoulderX, locoShoulderX, loco) + landCrouchLean + turnShift;
  const gShoulderY = lerpNum(idleShoulderY, locoShoulderY, loco) + landCrouchHip * 0.92;
  const gSpineCurve = lerpNum(idleSpineCurve, locoSpineCurve, loco) + land * 1.3 * hs + turnLean * 1.6 * hs;
  const gLeanForHead = lerpNum(idleLean, locoLean, loco) + landCrouchLean + turnShift;

  const gFrontUpper = lerpNum(idleFrontUpperAngle, locoFrontArm.upperAngle, loco) + land * 0.22;
  const gFrontElbow = lerpNum(idleFrontElbowBend, locoFrontArm.elbowBend, loco) + land * 0.24;
  const gBackUpper = lerpNum(idleBackUpperAngle, locoBackArm.upperAngle, loco) - land * 0.22;
  const gBackElbow = lerpNum(idleBackElbowBend, locoBackArm.elbowBend, loco) + land * 0.18;

  const gLeftFootTargetX = lerpNum(idleLeftFootX, locoLeftFootX, loco) - land * 2.2 * hs - Math.abs(turnLean) * 1.8 * hs;
  const gLeftFootTargetY = lerpNum(idleLeftFootY, locoLeftFootY, loco) * (1 - land * 0.65);
  const gRightFootTargetX = lerpNum(idleRightFootX, locoRightFootX, loco) + land * 2.2 * hs + Math.abs(turnLean) * 2.0 * hs;
  const gRightFootTargetY = lerpNum(idleRightFootY, locoRightFootY, loco) * (1 - land * 0.65);

  const gBackFootDir = lerpNum(-1, 1, smoothstep01((loco - 0.08) / 0.32));

  // 4. CONTINUOUS AIRBORNE POSE (smooth vy apex transition instead of binary vy < 0 snap!)
  const djTuck =
    params.doubleJumpCueFrames > 4
      ? Math.min(1, (params.doubleJumpCueFrames - 4) / 10)
      : 0;
  // airRise = 1.0 when rising briskly, 0.5 at apex (vy=0), 0.0 when falling briskly
  const airRise = smoothstep01((-params.vy + 6) / 12);
  const airBodyLean = (3.8 + run * 4.2 + djTuck * 2.5 + jumpStyleLean) * hs;
  const airSpineCurve = (1.6 + djTuck * 1.8 + jumpStyleLean * 0.3) * hs;
  const aHipX = 0;
  const aHipY = (-37 - djTuck * 3 - airRise * 1.2) * hs;
  const aShoulderX = aHipX + airBodyLean * 0.78;
  const aShoulderY = (-67 - djTuck * 2 - airRise * 0.8) * hs;

  const aLeftFootTargetX = (-11.5 - djTuck * 3.5 + jumpStyleLean * 0.4) * hs;
  const aLeftFootTargetY = lerpNum(-12.5, -9.5, airRise) * hs - djTuck * 6 * hs;
  const aRightFootTargetX = (13.0 + djTuck * 2.5 + jumpArmSpread * 4.0) * hs;
  const aRightFootTargetY = lerpNum(-8.0, -16.0, airRise) * hs - djTuck * 6 * hs;

  const aFrontUpper = lerpNum(0.32, 0.58 + djTuck * 0.25, airRise) + jumpArmSpread;
  const aFrontElbow = lerpNum(0.65, 1.15 + djTuck * 0.25, airRise) - jumpArmSpread * 0.3;
  const aBackUpper = lerpNum(-0.58, -0.72 - djTuck * 0.18, airRise) - jumpArmSpread * 0.7;
  const aBackElbow = lerpNum(0.55, 0.95 + djTuck * 0.2, airRise);

  // 5. UNIFIED GROUNDED <-> AIRBORNE BLEND + RIGID 2-BONE FK/IK SOLVE
  const hipX = lerpNum(gHipX, aHipX, airBlend);
  const hipY = lerpNum(gHipY, aHipY, airBlend);
  const shoulderX = lerpNum(gShoulderX, aShoulderX, airBlend);
  const shoulderY = lerpNum(gShoulderY, aShoulderY, airBlend);
  const spineCurve = lerpNum(gSpineCurve, airSpineCurve, airBlend);
  const leanForHead = lerpNum(gLeanForHead, airBodyLean, airBlend);
  const headX = shoulderX + leanForHead * 0.22;
  const headY = shoulderY - headR * (hollowHead ? 0.88 : 0.78);

  const shoulderAttach = pointOnTorsoSpine(hipX, hipY, shoulderX, shoulderY, spineCurve, 0.76);
  const frontShoulderX = shoulderAttach.x + 0.6 * hs;
  const frontShoulderY = shoulderAttach.y;
  const backShoulderX = shoulderAttach.x - 0.8 * hs;
  const backShoulderY = shoulderAttach.y;

  const frontArm = solveExplorationArmFK(
    frontShoulderX,
    frontShoulderY,
    upperArmLen,
    forearmLen,
    lerpNum(gFrontUpper, aFrontUpper, airBlend),
    lerpNum(gFrontElbow, aFrontElbow, airBlend)
  );
  const backArm = solveExplorationArmFK(
    backShoulderX,
    backShoulderY,
    upperArmLen,
    forearmLen,
    lerpNum(gBackUpper, aBackUpper, airBlend),
    lerpNum(gBackElbow, aBackElbow, airBlend)
  );

  const leftLeg = solveExplorationLegIK(
    hipX,
    hipY,
    lerpNum(gLeftFootTargetX, aLeftFootTargetX, airBlend),
    lerpNum(gLeftFootTargetY, aLeftFootTargetY, airBlend),
    thighLen,
    shinLen
  );
  const rightLeg = solveExplorationLegIK(
    hipX,
    hipY,
    lerpNum(gRightFootTargetX, aRightFootTargetX, airBlend),
    lerpNum(gRightFootTargetY, aRightFootTargetY, airBlend),
    thighLen,
    shinLen
  );

  const backFootDir = lerpNum(gBackFootDir, 1, airBlend);

  return applyExplorationActionOverlay(
    {
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      spineCurve,
      headX,
      headY,
      leftFootX: leftLeg.footX,
      leftFootY: leftLeg.footY,
      rightFootX: rightLeg.footX,
      rightFootY: rightLeg.footY,
      leftKneeX: leftLeg.kneeX,
      leftKneeY: leftLeg.kneeY,
      rightKneeX: rightLeg.kneeX,
      rightKneeY: rightLeg.kneeY,
      kneeBendX: lerpNum(lerpNum(3.2, 8.5, loco * (0.4 + run * 0.6)), 7.0, airBlend) * hs,
      backShoulderX,
      backShoulderY,
      backElbowX: backArm.elbowX,
      backElbowY: backArm.elbowY,
      backHandX: backArm.handX,
      backHandY: backArm.handY,
      backElbowOffsetX: 0,
      backElbowOffsetY: 0,
      frontShoulderX,
      frontShoulderY,
      frontElbowX: frontArm.elbowX,
      frontElbowY: frontArm.elbowY,
      frontHandX: frontArm.handX,
      frontHandY: frontArm.handY,
      frontElbowOffsetX: 0,
      frontElbowOffsetY: 0,
      backFootDir,
      expression: params.expression,
      storyMood: params.storyMood,
      storySpeaking: params.storySpeaking,
    },
    params,
    hs,
    headR,
    hollowHead,
    upperArmLen,
    forearmLen
  );
}

const DEFAULT_EXPLORATION_EXPRESSION: ExplorationFaceExpressionInput = {
  focus: 0,
  airborne: 0,
  airDir: 0,
  landImpact: 0,
};

/**
 * Pure facial feature solver for Green in exploration mode.
 * Preserves Green's canonical asymmetrical deadpan identity (long flat back brow,
 * raised arched front brow, vertical capsule eyes, slanted deadpan mouth) at the
 * exact 602:96:48 internal proportion ratio (stroke = 48/602 of head diameter),
 * while introducing restrained, smoothly blended contextual animation for:
 * - Idle: canonical deadpan expression
 * - Walk: subtle forward attentiveness
 * - Sprint: noticeably more focused furrowed brow + firmer set mouth
 * - Jump / Fall: subtle vertical gaze & anticipatory/exertion lift or descent brace
 * - Landing: brief restrained impact squint/brace returning cleanly to neutral
 */
export function evaluateExplorationGreenFacePose(
  expression: ExplorationFaceExpressionInput = DEFAULT_EXPLORATION_EXPRESSION
): ExplorationGreenFacePose {
  const focus = Math.max(0, Math.min(1, expression.focus));
  const airborne = Math.max(0, Math.min(1, expression.airborne));
  const airDir = Math.max(-1, Math.min(1, expression.airDir));
  const land = Math.max(0, Math.min(1, expression.landImpact));

  const ascend = Math.max(0, airDir) * airborne;
  const descend = Math.max(0, -airDir) * airborne;

  // Exact 48:602 feature stroke width in normalized headDiameter = 48 (r = 24) space
  const strokeWidth = 48 * IBIS_MAIN_FACE_RATIO;

  // Comfortable 3/4 face placement well inside Green's head contour (zero brow clipping)
  const faceOffsetX = 3.1 + focus * 1.45 + airborne * 0.45 - land * 0.25;
  const faceOffsetY = -ascend * 1.45 + descend * 1.25 + land * 1.35 + focus * 0.25;

  // 1. Back/left brow: iconic long flat deadpan bar right above the back eye
  //    In sprint & landing, lowers and tilts slightly inward for focused determination.
  const backBrowOuterY = -4.8 + focus * 1.2 - ascend * 0.55 + descend * 0.7 + land * 1.8;
  const backBrowInnerY = -6.2 + focus * 2.5 - ascend * 0.4 + descend * 1.05 + land * 2.7;

  // 2. Front/right brow: iconic raised sceptical arch cleanly framed inside the upper-right contour
  //    Lowers/flattens gently toward focused determination during sprint & landing while keeping asymmetry.
  const frontBrowInnerY = -10.6 + focus * 3.1 - ascend * 1.15 + descend * 1.35 + land * 3.2;
  const frontBrowPeakY = -13.2 + focus * 3.4 - ascend * 1.35 + descend * 1.2 + land * 3.5;
  const frontBrowOuterY = -10.4 + focus * 1.9 - ascend * 0.85 + descend * 0.85 + land * 2.1;

  // 3. Eyes: crisp vertical rounded capsules (48:602 weight)
  //    Subtle top-lid tightening in sprint, brief restrained compression on landing, gentle lift on jump.
  const eyeTopTrim = focus * 0.65 + land * 1.55 - ascend * 0.45;
  const eyeBottomTrim = land * 0.7 + focus * 0.15 - ascend * 0.25;

  // 4. Mouth: compact slanted deadpan frown; firms flat in sprint, tightens subtly in jump & landing.
  const mouthLeftX = -6.0 + focus * 0.35 + ascend * 0.45 - land * 0.35;
  const mouthRightX = 1.9 + focus * 0.75 - ascend * 0.45 + land * 0.55;
  const mouthLeftY = 8.4 + focus * 0.35 + land * 0.55 - ascend * 0.35;
  const mouthCtrlY = 7.7 + focus * 0.75 + land * 0.75 - ascend * 0.45;
  const mouthRightY = 9.7 - focus * 0.95 - land * 0.55 - ascend * 0.55;

  return {
    faceOffsetX,
    faceOffsetY,
    strokeWidth,
    backBrow: {
      x1: -10.8 + focus * 0.4,
      y1: backBrowOuterY,
      x2: 2.4 + focus * 0.5,
      y2: backBrowInnerY,
    },
    frontBrow: {
      x1: 6.1 - focus * 0.45,
      y1: frontBrowInnerY,
      cx: 9.4 - focus * 0.2,
      cy: frontBrowPeakY,
      x2: 12.6 - focus * 0.15,
      y2: frontBrowOuterY,
    },
    backEye: {
      x: -2.0,
      y1: -1.7 + eyeTopTrim,
      y2: 2.7 - eyeBottomTrim,
    },
    frontEye: {
      x: 8.1,
      y1: -4.4 + eyeTopTrim,
      y2: 0.4 - eyeBottomTrim,
    },
    mouth: {
      x1: mouthLeftX,
      y1: mouthLeftY,
      cx: (mouthLeftX + mouthRightX) * 0.5,
      cy: mouthCtrlY,
      x2: mouthRightX,
      y2: mouthRightY,
    },
  };
}

function drawExplorationGreenFace(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  r: number,
  expression: ExplorationFaceExpressionInput,
  storyMood?: ExplorationStoryMood,
  storySpeaking?: boolean,
  frameCount = 0
): void {
  const pose = evaluateExplorationGreenFacePose(expression);
  const scale = r / 24;
  const isTalkingOpen = Boolean(storySpeaking) && Math.sin(frameCount * 0.42) > 0.25;
  const isBlinking = Boolean(expression.isBlinking && !storySpeaking);
  const mood = storyMood && storyMood !== 'neutral' ? storyMood : undefined;

  ctx.save();
  ctx.translate(hx + pose.faceOffsetX * scale, hy + pose.faceOffsetY * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = pose.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Iconic asymmetrical brows modulated smoothly for story/ambient mood (same unified coords!)
  ctx.beginPath();
  if (mood === 'happy' || mood === 'chill') {
    ctx.moveTo(pose.backBrow.x1, pose.backBrow.y1 - 1.2);
    ctx.quadraticCurveTo(-4.0, pose.backBrow.y2 - 2.8, pose.backBrow.x2, pose.backBrow.y2 - 1.0);
    ctx.moveTo(pose.frontBrow.x1, pose.frontBrow.y1 - 0.8);
    ctx.quadraticCurveTo(pose.frontBrow.cx, pose.frontBrow.cy - 1.4, pose.frontBrow.x2, pose.frontBrow.y2 - 0.6);
  } else if (mood === 'annoyed' || mood === 'intense') {
    ctx.moveTo(pose.backBrow.x1, pose.backBrow.y1 - 0.4);
    ctx.lineTo(pose.backBrow.x2, pose.backBrow.y2 + 2.8);
    ctx.moveTo(pose.frontBrow.x1, pose.frontBrow.y1 + 3.2);
    ctx.quadraticCurveTo(pose.frontBrow.cx, pose.frontBrow.cy + 2.4, pose.frontBrow.x2, pose.frontBrow.y2 + 0.6);
  } else if (mood === 'nervous') {
    ctx.moveTo(pose.backBrow.x1, pose.backBrow.y1 + 1.4);
    ctx.quadraticCurveTo(-4.5, pose.backBrow.y2 - 2.2, pose.backBrow.x2, pose.backBrow.y2 - 1.4);
    ctx.moveTo(pose.frontBrow.x1, pose.frontBrow.y1 - 0.8);
    ctx.quadraticCurveTo(pose.frontBrow.cx, pose.frontBrow.cy - 0.4, pose.frontBrow.x2, pose.frontBrow.y2 + 1.8);
  } else {
    ctx.moveTo(pose.backBrow.x1, pose.backBrow.y1);
    ctx.lineTo(pose.backBrow.x2, pose.backBrow.y2);
    ctx.moveTo(pose.frontBrow.x1, pose.frontBrow.y1);
    ctx.quadraticCurveTo(
      pose.frontBrow.cx,
      pose.frontBrow.cy,
      pose.frontBrow.x2,
      pose.frontBrow.y2
    );
  }
  ctx.stroke();

  // 2. Crisp vertical capsule eyes (or clean horizontal blink lids!)
  ctx.beginPath();
  if (isBlinking) {
    const by = (pose.backEye.y1 + pose.backEye.y2) * 0.5;
    const fy = (pose.frontEye.y1 + pose.frontEye.y2) * 0.5;
    ctx.moveTo(pose.backEye.x - 2.4, by);
    ctx.lineTo(pose.backEye.x + 2.4, by);
    ctx.moveTo(pose.frontEye.x - 2.4, fy);
    ctx.lineTo(pose.frontEye.x + 2.4, fy);
  } else {
    ctx.moveTo(pose.backEye.x, pose.backEye.y1);
    ctx.lineTo(pose.backEye.x, pose.backEye.y2);
    ctx.moveTo(pose.frontEye.x, pose.frontEye.y1);
    ctx.lineTo(pose.frontEye.x, pose.frontEye.y2);
  }
  ctx.stroke();

  // 3. Restrained slanted deadpan mouth (with unified speaking & mood variants)
  if (mood === 'intense') {
    ctx.beginPath();
    ctx.roundRect(-6.2, 6.2, 11.4, 5.6, 2.2);
    ctx.fill();
  } else if (isTalkingOpen) {
    ctx.beginPath();
    ctx.ellipse(-1.4, 9.2, 4.4, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'happy') {
    ctx.beginPath();
    ctx.moveTo(-6.2, 8.2);
    ctx.quadraticCurveTo(-1.2, 13.0, 3.8, 7.6);
    ctx.stroke();
  } else if (mood === 'smug') {
    ctx.beginPath();
    ctx.moveTo(-5.8, 9.4);
    ctx.quadraticCurveTo(-0.5, 10.6, 4.0, 6.8);
    ctx.stroke();
  } else if (mood === 'nervous') {
    ctx.beginPath();
    ctx.moveTo(-6.0, 9.4);
    ctx.quadraticCurveTo(-3.4, 7.6, -1.0, 9.4);
    ctx.quadraticCurveTo(1.2, 10.8, 3.4, 8.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(pose.mouth.x1, pose.mouth.y1);
    ctx.quadraticCurveTo(pose.mouth.cx, pose.mouth.cy, pose.mouth.x2, pose.mouth.y2);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderExplorationAvatar(
  ctx: CanvasRenderingContext2D,
  params: ExplorationAvatarRenderParams
): void {
  const st = getExplorationRenderAdapter();
  const f = st.fighters[0];
  const cfg = FIGHTERS[params.id];
  const hs = cfg.heightScale;
  const headDiameter = getFighterHeadDiameter(params.id, hs);
  const headR = headDiameter * 0.5;
  const renderScale = Math.max(0.5, params.scale);

  st.frameCount = params.frameCount;
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  st.superFlashFrames = 0;
  st.impactFlashFrames = 0;
  st.platforms = [];

  f.id = params.id;
  f.x = 0;
  f.y = 0;
  f.vx = params.vx;
  f.vy = params.vy;
  f.facing = params.facing;
  f.grounded = params.grounded;
  f.state = params.actionState;
  f.stateFrame = params.frameCount;
  f.walkCycle = params.walkCycle;
  f.squashX = params.squashX;
  f.squashY = params.squashY;
  f.hp = cfg.maxHp;
  f.maxHp = cfg.maxHp;
  f.hitFlashFrames = 0;
  f.angryInstallFrames = 0;
  f.activeMove = null;
  f.parryWindowFrames = 0;
  f.comboCount = 0;

  // Grounded contact shadow anchored directly onto the surface beneath Green, scaled cleanly with avatar scale
  const heightAbove = Math.max(0, params.shadowSurfaceY - params.y);
  const shadowScale = Math.max(0.32, 1 - heightAbove / 380);
  ctx.save();
  ctx.fillStyle = `rgba(12, 12, 16, ${0.24 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(
    params.x,
    params.shadowSurfaceY + 2,
    29 * renderScale * shadowScale,
    7 * renderScale * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  const explorationRig = evaluateExplorationLocomotionRig(
    params,
    hs,
    headR,
    cfg.hollowHead
  );

  // Scale cleanly from Green's feet at (params.x, params.y) using the exact combat drawFighter pipeline
  ctx.save();
  ctx.translate(params.x, params.y);
  ctx.scale(renderScale, renderScale);
  drawFighter(ctx, f, st, 'none', false, true, undefined, explorationRig);
  ctx.restore();
}




