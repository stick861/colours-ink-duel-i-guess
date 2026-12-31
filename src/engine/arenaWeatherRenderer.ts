import {
  getArenaSkyPalette,
  resolveArenaAtmosphere,
} from './arenaAtmosphere';
import { MatchState } from './types';

function drawFlatCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  bodyColor: string,
  shadowColor: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle flat underside shade
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.arc(0, 5, 24, 0, Math.PI * 2);
  ctx.arc(26, -2, 30, 0, Math.PI * 2);
  ctx.arc(58, 3, 25, 0, Math.PI * 2);
  ctx.arc(78, 12, 18, 0, Math.PI * 2);
  ctx.arc(-18, 12, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, 8, 96, 20);

  // Crisp flat main cloud puff
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.arc(26, -8, 30, 0, Math.PI * 2);
  ctx.arc(58, -2, 25, 0, Math.PI * 2);
  ctx.arc(78, 8, 18, 0, Math.PI * 2);
  ctx.arc(-18, 8, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, 4, 96, 20);
  ctx.restore();
}

/**
 * Deterministic subtle distant sheet-lightning pulse during Storm weather.
 * Kept short and behind cloud bands (max alpha 0.18) so gameplay stays crisp.
 */
function getStormLightningAlpha(frameCount: number): number {
  const cycle = frameCount % 340;
  if (cycle >= 210 && cycle <= 214) return 0.17;
  if (cycle >= 218 && cycle <= 221) return 0.12;
  return 0;
}

/**
 * Renders a crisp 4-band cel-shaded comic-ink outdoor sky with sun/moon,
 * stars, drifting cloud banks, and storm sheet-lightning. Strictly lineless.
 */
export function drawDynamicOutdoorSky(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: MatchState,
  parX: number
): void {
  const atmo = resolveArenaAtmosphere({
    arenaTheme: state.arenaTheme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  const pal = getArenaSkyPalette(atmo.timeOfDay, atmo.effectiveWeather, state.arenaTheme);

  // 4-band layered comic sky (high contrast at every time of day)
  const h1 = Math.ceil(height * 0.24);
  const h2 = Math.ceil(height * 0.48);
  const h3 = Math.ceil(height * 0.68);
  ctx.fillStyle = pal.bandTop;
  ctx.fillRect(0, 0, width, h1 + 2);
  ctx.fillStyle = pal.bandUpper;
  ctx.fillRect(0, h1, width, h2 - h1 + 2);
  ctx.fillStyle = pal.bandMid;
  ctx.fillRect(0, h2, width, h3 - h2 + 2);
  ctx.fillStyle = pal.bandHorizon;
  ctx.fillRect(0, h3, width, height - h3);

  // Subtle distant storm sheet-lightning behind cloud layers
  if (atmo.effectiveWeather === 'storm') {
    const boltAlpha = getStormLightningAlpha(state.frameCount);
    if (boltAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(224, 242, 254, ${boltAlpha})`;
      ctx.fillRect(0, 0, width, height * 0.68);
      // Distant flat forked bolt silhouette on the upper horizon
      const bx = width * 0.72 + parX * 0.12;
      ctx.fillStyle = `rgba(240, 249, 255, ${boltAlpha * 2.4})`;
      ctx.beginPath();
      ctx.moveTo(bx, height * 0.04);
      ctx.lineTo(bx - 16, height * 0.22);
      ctx.lineTo(bx + 2, height * 0.22);
      ctx.lineTo(bx - 22, height * 0.42);
      ctx.lineTo(bx - 8, height * 0.26);
      ctx.lineTo(bx - 24, height * 0.26);
      ctx.lineTo(bx - 6, height * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Crisp flat twinkling stars at night / dusk
  if (pal.starAlpha > 0.01) {
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197 + 53 + parX * 0.06) % (width + 40) + (width + 40)) % (width + 40) - 20;
      const sy = ((i * 89 + 29) % Math.max(80, Math.floor(height * 0.44))) + 14;
      const twinkle = 0.65 + 0.35 * Math.sin(state.frameCount * 0.04 + i * 1.9);
      const size = i % 5 === 0 ? 4 : 2.5;
      ctx.globalAlpha = pal.starAlpha * twinkle;
      ctx.fillStyle = i % 4 === 0 ? '#FEF08A' : '#F8FAFC';
      ctx.fillRect(sx - size * 0.5, sy - size * 0.5, size, size);
    }
    ctx.restore();
  }

  // Sun (Morning / Day / Dusk)
  if (pal.sunVisible) {
    const sunX =
      atmo.timeOfDay === 'morning'
        ? width * 0.22 + parX * 0.1
        : atmo.timeOfDay === 'dusk'
        ? width * 0.78 + parX * 0.1
        : width * 0.82 + parX * 0.12;
    const sunY =
      atmo.timeOfDay === 'dusk'
        ? height * 0.34
        : atmo.timeOfDay === 'morning'
        ? height * 0.24
        : height * 0.17;
    ctx.fillStyle = pal.sunHaloColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crescent Moon (Night)
  if (pal.moonVisible) {
    const moonX = width * 0.8 + parX * 0.08;
    const moonY = height * 0.18;
    ctx.fillStyle = 'rgba(254, 246, 200, 0.16)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();
    // Flat crescent cutout matching upper sky band
    ctx.fillStyle = pal.bandTop;
    ctx.beginPath();
    ctx.arc(moonX + 10, moonY - 5, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting layered comic cloud banks
  const speed =
    atmo.effectiveWeather === 'storm'
      ? 0.34
      : atmo.effectiveWeather === 'rain' || atmo.effectiveWeather === 'sandstorm'
      ? 0.24
      : 0.09;
  const span = width + 420;
  for (let i = 0; i < pal.cloudCount; i++) {
    const baseOffset = (i * 260 + 90) % span;
    const drift = (state.frameCount * speed * (0.75 + (i % 3) * 0.18) + parX * 0.42 + baseOffset) % span;
    const cx = ((drift + span) % span) - 160;
    const cy = height * (0.11 + (i % 3) * 0.065);
    const s = 0.84 + (i % 3) * 0.16;
    drawFlatCloud(ctx, cx, cy, s, pal.cloudColor, pal.cloudShadowColor, pal.cloudAlpha);
  }

  // Distant atmospheric fog/sand horizon veil behind midground silhouettes
  if (pal.fogAlpha > 0) {
    ctx.save();
    ctx.fillStyle = pal.fogColor;
    ctx.globalAlpha = pal.fogAlpha;
    ctx.fillRect(0, height * 0.36, width, height * 0.64);
    ctx.restore();
  }
  if (pal.sandAlpha > 0) {
    ctx.save();
    ctx.fillStyle = pal.sandColor;
    ctx.globalAlpha = pal.sandAlpha * 0.65;
    ctx.fillRect(0, height * 0.4, width, height * 0.6);
    ctx.restore();
  }
}

/**
 * Helper to draw a paned window showing the active time-of-day sky outside.
 * Used by both existing indoor rooms and new windowed indoor arenas.
 */
export function drawTimeAwareWindowPane(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: MatchState,
  opts?: { arched?: boolean; frameColor?: string }
): void {
  const atmo = resolveArenaAtmosphere({
    arenaTheme: state.arenaTheme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  const pal = getArenaSkyPalette(atmo.timeOfDay, state.arenaWeather, state.arenaTheme);
  const frameColor = opts?.frameColor ?? '#475569';

  ctx.save();
  if (opts?.arched) {
    const r = w * 0.5;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(x + r, y + r, r + 6, Math.PI, 0);
    ctx.lineTo(x + w + 6, y + h + 6);
    ctx.lineTo(x - 6, y + h + 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + r, y + r, r, Math.PI, 0);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.clip();
  } else {
    ctx.fillStyle = frameColor;
    ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }

  // Two-band flat sky through the glass
  ctx.fillStyle = pal.windowSkyTop;
  ctx.fillRect(x, y, w, h * 0.56);
  ctx.fillStyle = pal.windowSkyBottom;
  ctx.fillRect(x, y + h * 0.56, w, h * 0.44);

  if (pal.moonVisible) {
    ctx.fillStyle = pal.moonColor;
    ctx.beginPath();
    ctx.arc(x + w * 0.72, y + h * 0.28, Math.min(w, h) * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.windowSkyTop;
    ctx.beginPath();
    ctx.arc(x + w * 0.76, y + h * 0.25, Math.min(w, h) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (pal.sunVisible) {
    ctx.fillStyle = pal.sunColor;
    ctx.beginPath();
    ctx.arc(x + w * 0.72, y + h * 0.28, Math.min(w, h) * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle lineless rain streaks across exterior pane when wet outside
  if (state.arenaWeather === 'rain' || state.arenaWeather === 'storm') {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
    const streakCount = Math.max(4, Math.floor(w / 28));
    for (let i = 0; i < streakCount; i++) {
      const sx = x + ((i + 0.4) * w) / streakCount;
      const sy = y + ((i * 29 + state.frameCount * 2.2) % Math.max(24, h));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 2, sy);
      ctx.lineTo(sx - 3, sy + 14);
      ctx.lineTo(sx - 5, sy + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle diagonal comic glass glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y);
  ctx.lineTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.08, y + h);
  ctx.lineTo(x - w * 0.1, y + h);
  ctx.closePath();
  ctx.fill();

  // Mullion crossbars (strictly lineless fillRect)
  ctx.fillStyle = frameColor;
  ctx.fillRect(x + w * 0.5 - 3, y, 6, h);
  ctx.fillRect(x, y + h * 0.5 - 3, w, 6);
  ctx.restore();
}

/**
 * Subtle warm dusk/night ambience tint for indoor arenas with windows.
 * Never adds precipitation and stays well under 0.08 alpha so fighters stay crisp.
 */
export function drawIndoorAtmosphereOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: MatchState
): void {
  const atmo = resolveArenaAtmosphere({
    arenaTheme: state.arenaTheme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  if (!atmo.isIndoor || !atmo.hasWindows) return;
  const pal = getArenaSkyPalette(atmo.timeOfDay, 'clear', state.arenaTheme);
  if (pal.interiorAmbienceAlpha <= 0.005) return;
  ctx.save();
  ctx.fillStyle = pal.interiorAmbienceColor;
  ctx.globalAlpha = pal.interiorAmbienceAlpha;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

/* ============================================================================
 * 7 BRAND-NEW MISSION & DISTRICT ARENA BACKDROPS (Strictly Lineless Comic Art)
 * ============================================================================ */

export function drawExtendedArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number,
  parX: number
): boolean {
  const theme = state.arenaTheme;
  const atmo = resolveArenaAtmosphere({
    arenaTheme: theme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  const pal = getArenaSkyPalette(atmo.timeOfDay, atmo.effectiveWeather, theme);
  const isNightOrDusk = atmo.timeOfDay === 'night' || atmo.timeOfDay === 'dusk';

  if (theme === 'neighbourhood_street') {
    // OAK LANE: Suburban Colourite street with dynamic sky, distant pitched roofs & garden trees
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    const horizonY = height * 0.74;
    const shift = parX * 0.25;
    // Far suburban treetop silhouettes
    ctx.fillStyle = isNightOrDusk ? '#29485C' : '#58B970';
    for (let i = -1; i <= 7; i++) {
      const tx = i * 210 + shift;
      ctx.beginPath();
      ctx.arc(tx, horizonY - 46, 56, 0, Math.PI * 2);
      ctx.arc(tx + 54, horizonY - 38, 44, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far terraced roof silhouettes
    ctx.fillStyle = isNightOrDusk ? '#3A4A66' : '#94A8BE';
    for (let i = 0; i < 6; i++) {
      const hx = i * 250 + shift * 1.1 - 30;
      ctx.fillRect(hx, horizonY - 94, 155, 108);
      ctx.beginPath();
      ctx.moveTo(hx - 12, horizonY - 94);
      ctx.lineTo(hx + 77, horizonY - 138);
      ctx.lineTo(hx + 167, horizonY - 94);
      ctx.closePath();
      ctx.fill();
    }
    return true;
  }

  if (theme === 'detention_classroom') {
    // ROOM 106 (LANGUAGES & DETENTION): Warm cream upper wall, sage wainscot, ceiling trim
    ctx.fillStyle = '#E6DFC8';
    ctx.fillRect(0, 0, width, height);

    // Ceiling band & recessed fluorescent fixtures
    ctx.fillStyle = '#CFC7B0';
    ctx.fillRect(0, 0, width, height * 0.085);
    ctx.fillStyle = '#5C6F63';
    ctx.fillRect(0, height * 0.085, width, 6);

    const flicker = state.lightFlickerFrames > 0 && state.lightFlickerFrames % 4 < 2;
    for (let i = 0; i < 4; i++) {
      const lx = width * (0.12 + i * 0.24) + parX * 0.35;
      ctx.fillStyle = flicker ? '#CBD5E1' : '#FFFDF0';
      ctx.fillRect(lx, height * 0.025, 118, 12);
    }

    // Lower sage green wainscot
    const dadoY = height * 0.56;
    ctx.fillStyle = '#A7BBA8';
    ctx.fillRect(0, dadoY, width, height - dadoY);
    ctx.fillStyle = '#526B5C';
    ctx.fillRect(0, dadoY - 4, width, 8);

    // Wall noticeboard pin-strip along upper rail
    ctx.fillStyle = '#C79F6D';
    ctx.fillRect(0, height * 0.14, width, 10);

    drawIndoorAtmosphereOverlay(ctx, width, height, state);
    return true;
  }

  if (theme === 'town_hall') {
    // TOWN HALL COURTROOM: Cream civic plaster upper walls, fluted pilasters, rich mahogany wainscot
    ctx.fillStyle = '#DFD8C8';
    ctx.fillRect(0, 0, width, height);

    // Grand civic cornice
    ctx.fillStyle = '#6E4726';
    ctx.fillRect(0, 0, width, height * 0.08);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(0, height * 0.08, width, 7);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, height * 0.08 + 7, width, 3);

    // Fluted architectural pilasters (parallax)
    const step = 220;
    const off = ((parX * 0.55) % step + step) % step;
    for (let x = off - step; x < width + step; x += step) {
      ctx.fillStyle = '#C9C0AC';
      ctx.fillRect(x, height * 0.09, 30, height * 0.5);
      ctx.fillStyle = '#EAE4D7';
      ctx.fillRect(x + 7, height * 0.09, 6, height * 0.5);
      ctx.fillRect(x + 17, height * 0.09, 6, height * 0.5);
    }

    // Mahogany lower courtroom panelling
    const panelY = height * 0.55;
    ctx.fillStyle = '#7A4C2A';
    ctx.fillRect(0, panelY, width, height - panelY);
    ctx.fillStyle = '#573318';
    ctx.fillRect(0, panelY - 5, width, 10);

    drawIndoorAtmosphereOverlay(ctx, width, height, state);
    return true;
  }

  if (theme === 'shopping_centre') {
    // DOWNTOWN SHOPPING CENTRE ATRIUM: Glass skylight roof showing live time-of-day sky + bright modern mall tiers
    ctx.fillStyle = '#D6DEE8';
    ctx.fillRect(0, 0, width, height);

    // Dramatic barrel glass skylight band across upper 26%
    const skyH = height * 0.25;
    ctx.fillStyle = pal.windowSkyTop;
    ctx.fillRect(0, 0, width, skyH * 0.55);
    ctx.fillStyle = pal.windowSkyBottom;
    ctx.fillRect(0, skyH * 0.55, width, skyH * 0.45);
    if (pal.moonVisible) {
      ctx.fillStyle = pal.moonColor;
      ctx.beginPath();
      ctx.arc(width * 0.78, skyH * 0.45, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.sunVisible) {
      ctx.fillStyle = pal.sunColor;
      ctx.beginPath();
      ctx.arc(width * 0.78, skyH * 0.42, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // Skylight steel ribs
    const ribStep = 140;
    const ribOff = ((parX * 0.45) % ribStep + ribStep) % ribStep;
    ctx.fillStyle = '#334155';
    for (let x = ribOff - ribStep; x < width + ribStep; x += ribStep) {
      ctx.fillRect(x, 0, 8, skyH);
    }
    ctx.fillRect(0, skyH - 6, width, 10);

    // Upper mezzanine balcony tier
    const mezY = height * 0.44;
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(0, skyH + 4, width, mezY - skyH);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, mezY, width, 12);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.fillRect(0, mezY - 26, width, 26);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, mezY - 28, width, 4);

    // Hanging triangular comic promo banners
    const bannerColors = ['#EF4444', '#F59E0B', '#0EA5E9', '#10B981', '#8B5CF6'];
    for (let i = 0; i < 8; i++) {
      const bx = i * 185 + ((parX * 0.6) % 185);
      ctx.fillStyle = bannerColors[i % bannerColors.length];
      ctx.beginPath();
      ctx.moveTo(bx, skyH + 4);
      ctx.lineTo(bx + 44, skyH + 4);
      ctx.lineTo(bx + 22, skyH + 54);
      ctx.closePath();
      ctx.fill();
    }

    drawIndoorAtmosphereOverlay(ctx, width, height, state);
    return true;
  }

  if (theme === 'school_grounds') {
    // SCHOOL GROUNDS (COLOURS HIGH EAST GATE): Dynamic sky + distant school roof gable & trees
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    const horizonY = height * 0.74;
    const shift = parX * 0.25;
    // Distant schoolyard hedge & oak crowns
    ctx.fillStyle = isNightOrDusk ? '#254454' : '#43A85A';
    for (let i = -1; i <= 7; i++) {
      const tx = i * 220 + shift;
      ctx.beginPath();
      ctx.arc(tx, horizonY - 40, 52, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant playing-field fence silhouette
    ctx.fillStyle = isNightOrDusk ? '#334155' : '#64748B';
    ctx.fillRect(0, horizonY - 18, width, 18);
    return true;
  }

  if (theme === 'forest_glade') {
    // MOSSY FOREST GLADE: Dynamic sky + 3 depth bands of layered pine silhouettes + light shafts
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    const horizonY = height * 0.76;
    const layers = [
      { color: isNightOrDusk ? '#31566E' : '#4B8F72', speed: 0.2, h: 155, step: 110 },
      { color: isNightOrDusk ? '#27485E' : '#357A5C', speed: 0.36, h: 120, step: 92 },
      { color: isNightOrDusk ? '#213D50' : '#266347', speed: 0.54, h: 86, step: 78 },
    ];
    for (const layer of layers) {
      ctx.fillStyle = layer.color;
      ctx.fillRect(0, horizonY - layer.h * 0.35, width, height - (horizonY - layer.h * 0.35));
      const off = ((parX * layer.speed) % layer.step + layer.step) % layer.step;
      for (let x = off - layer.step * 2; x < width + layer.step * 2; x += layer.step) {
        const peakY = horizonY - layer.h - (Math.abs(Math.sin(x * 0.03)) * 26);
        ctx.beginPath();
        ctx.moveTo(x, horizonY);
        ctx.lineTo(x + layer.step * 0.5, peakY);
        ctx.lineTo(x + layer.step, horizonY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crisp sunbeams / moonbeams filtering into the clearing when not stormy
    if (atmo.effectiveWeather === 'clear' || atmo.effectiveWeather === 'fog') {
      ctx.save();
      ctx.fillStyle =
        atmo.timeOfDay === 'night'
          ? 'rgba(186, 230, 253, 0.08)'
          : atmo.timeOfDay === 'dusk'
          ? 'rgba(253, 186, 116, 0.11)'
          : 'rgba(254, 249, 195, 0.14)';
      for (let i = 0; i < 3; i++) {
        const bx = width * (0.2 + i * 0.28) + parX * 0.15;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 72, 0);
        ctx.lineTo(bx - 48, height * 0.8);
        ctx.lineTo(bx - 120, height * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    return true;
  }

  if (theme === 'downtown_rooftops') {
    // DOWNTOWN ROOFTOPS: Dynamic sky + multi-tier comic skyline with glowing windows at dusk/night
    drawDynamicOutdoorSky(ctx, width, height, state, parX);

    const baseY = height * 0.78;
    const farOff = parX * 0.22;
    const nearOff = parX * 0.4;

    // Far skyline blocks
    const farTowers = [
      { x: 30, w: 120, h: 210 },
      { x: 185, w: 105, h: 265 },
      { x: 320, w: 140, h: 195 },
      { x: 500, w: 115, h: 290 },
      { x: 655, w: 150, h: 225 },
      { x: 840, w: 125, h: 270 },
      { x: 1005, w: 145, h: 205 },
      { x: 1175, w: 130, h: 245 },
    ];
    ctx.fillStyle = isNightOrDusk ? '#263858' : '#7E95B0';
    for (const t of farTowers) {
      ctx.fillRect(t.x + farOff, baseY - t.h, t.w, t.h + 40);
    }

    // Near skyline blocks with crisp window grids
    const nearTowers = [
      { x: 80, w: 140, h: 160, color: isNightOrDusk ? '#1E2D47' : '#5F7794' },
      { x: 275, w: 155, h: 195, color: isNightOrDusk ? '#213250' : '#6B83A1' },
      { x: 485, w: 135, h: 175, color: isNightOrDusk ? '#1E2D47' : '#59708C' },
      { x: 685, w: 165, h: 205, color: isNightOrDusk ? '#213250' : '#667E9C' },
      { x: 910, w: 145, h: 170, color: isNightOrDusk ? '#1E2D47' : '#5D7491' },
      { x: 1105, w: 150, h: 185, color: isNightOrDusk ? '#213250' : '#647C99' },
    ];
    for (const t of nearTowers) {
      const tx = t.x + nearOff;
      const ty = baseY - t.h;
      ctx.fillStyle = t.color;
      ctx.fillRect(tx, ty, t.w, t.h + 40);
      // Lit windows at dusk/night, crisp cool glass by day
      for (let wy = ty + 18; wy < baseY - 24; wy += 24) {
        for (let wx = tx + 16; wx < tx + t.w - 22; wx += 26) {
          const lit = ((wx * 7 + wy * 13) % 5) !== 0;
          ctx.fillStyle =
            pal.lampGlowAlpha > 0.35
              ? lit
                ? '#FDE047'
                : '#172338'
              : '#B8D4EA';
          ctx.fillRect(wx, wy, 14, 13);
        }
      }
    }
    return true;
  }

  return false;
}

/* ============================================================================
 * 7 BRAND-NEW MISSION & DISTRICT WORLD-SPACE LANDMARKS (Strictly Lineless)
 * ============================================================================ */

export function drawExtendedArenaWorldProps(
  ctx: CanvasRenderingContext2D,
  state: MatchState
): boolean {
  const theme = state.arenaTheme;
  const atmo = resolveArenaAtmosphere({
    arenaTheme: theme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  const pal = getArenaSkyPalette(atmo.timeOfDay, atmo.effectiveWeather, theme);
  const rattleY =
    state.stageRattleFrames > 0
      ? Math.sin(state.stageRattleFrames * 1.9) * Math.min(4.5, state.stageRattlePower * 0.45)
      : 0;

  if (theme === 'neighbourhood_street') {
    // OAK LANE: Terraced houses (including Green's house on the left), picket fence, streetlamps & M1 kerbside power junction box!
    const houses = [
      { x: -560, w: 260, h: 245, wall: '#F3DFC1', roof: '#9A4B35', door: '#16A34A' },
      { x: -245, w: 240, h: 230, wall: '#DCE9F5', roof: '#475569', door: '#2563EB' },
      { x: 55, w: 245, h: 235, wall: '#F5E1D8', roof: '#7C4A3A', door: '#EA580C' },
      { x: 350, w: 250, h: 240, wall: '#E3ECD9', roof: '#4D6B53', door: '#0D9488' },
    ];
    for (const h of houses) {
      // Main house body
      ctx.fillStyle = h.wall;
      ctx.fillRect(h.x, -h.h, h.w, h.h);
      // Flat pitched roof overhang
      ctx.fillStyle = h.roof;
      ctx.beginPath();
      ctx.moveTo(h.x - 16, -h.h + 4);
      ctx.lineTo(h.x + h.w * 0.5, -h.h - 68);
      ctx.lineTo(h.x + h.w + 16, -h.h + 4);
      ctx.closePath();
      ctx.fill();
      // Door
      ctx.fillStyle = h.door;
      ctx.fillRect(h.x + h.w * 0.5 - 24, -108, 48, 108);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(h.x + h.w * 0.5 + 14, -52, 4, 0, Math.PI * 2);
      ctx.fill();
      // Windows (glow warm at dusk/night)
      const winFill = pal.lampGlowAlpha > 0.35 ? '#FDE68A' : '#8CC8F4';
      for (const wx of [h.x + 28, h.x + h.w - 78]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx - 4, -h.h + 44, 58, 54);
        ctx.fillStyle = winFill;
        ctx.fillRect(wx, -h.h + 48, 50, 46);
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx + 23, -h.h + 48, 4, 46);
        ctx.fillRect(wx, -h.h + 69, 50, 4);
      }
    }

    // Crisp white picket garden fence across front gardens
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(-660, -56, 1320, 8);
    ctx.fillRect(-660, -28, 1320, 8);
    for (let fx = -640; fx <= 640; fx += 24) {
      ctx.fillRect(fx, -68, 10, 68);
    }

    // M1 Kerbside Electrical Junction Box (centre-right landmark!)
    ctx.fillStyle = '#64748B';
    ctx.fillRect(286, -86 + rattleY * 0.3, 52, 86);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(292, -80 + rattleY * 0.3, 40, 70);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(304, -58 + rattleY * 0.3, 16, 16);
    ctx.fillStyle = '#14151C';
    ctx.fillRect(310, -54 + rattleY * 0.3, 4, 8);

    // Cast-iron Oak Lane streetlamps with glowing dusk/night halos
    for (const lx of [-340, 20, 410]) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(lx - 5, -248, 10, 248);
      ctx.fillRect(lx - 14, -248, 28, 8);
      ctx.fillStyle = pal.lampGlowAlpha > 0.25 ? '#FEF08A' : '#E2E8F0';
      ctx.fillRect(lx - 10, -240, 20, 20);
      if (pal.lampGlowAlpha > 0.25) {
        ctx.save();
        ctx.fillStyle = `rgba(253, 224, 71, ${pal.lampGlowAlpha * 0.22})`;
        ctx.beginPath();
        ctx.moveTo(lx - 12, -220);
        ctx.lineTo(lx + 12, -220);
        ctx.lineTo(lx + 72, 0);
        ctx.lineTo(lx - 72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    return true;
  }

  if (theme === 'detention_classroom') {
    // ROOM 106 (LANGUAGES & DETENTION): Tall school windows (time-aware!), wide slate chalkboard, wall clock, desks
    drawTimeAwareWindowPane(ctx, -490, -275, 118, 152, state, { frameColor: '#4A5D52' });
    drawTimeAwareWindowPane(ctx, 372, -275, 118, 152, state, { frameColor: '#4A5D52' });

    // Big central slate-green chalkboard with wooden chalk rail
    ctx.fillStyle = '#7C5332';
    ctx.fillRect(-265, -278 + rattleY * 0.3, 530, 158);
    ctx.fillStyle = '#254C3E';
    ctx.fillRect(-253, -266 + rattleY * 0.3, 506, 134);
    ctx.fillStyle = '#9C6B42';
    ctx.fillRect(-265, -124 + rattleY * 0.3, 530, 12);
    // Chalkboard header text (crisp comic lettering)
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROOM 106 — DETENTION', 0, -226 + rattleY * 0.3);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.48)';
    ctx.fillRect(-190, -206 + rattleY * 0.3, 150, 5);
    ctx.fillRect(-190, -190 + rattleY * 0.3, 210, 5);
    ctx.fillRect(-190, -174 + rattleY * 0.3, 130, 5);
    ctx.fillRect(65, -204 + rattleY * 0.3, 140, 5);
    ctx.fillRect(65, -186 + rattleY * 0.3, 115, 5);
    // Tiny chalk stick & felt eraser on rail
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-90, -130 + rattleY * 0.3, 24, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(45, -134 + rattleY * 0.3, 38, 10);
    ctx.restore();

    // Round school wall clock above right window
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(312, -252, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAF9F5';
    ctx.beginPath();
    ctx.arc(312, -252, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(310, -264, 4, 13);
    ctx.fillRect(310, -254, 11, 4);

    // Row of classroom wooden desks along background
    for (const dx of [-370, -190, 110, 290]) {
      ctx.fillStyle = '#B88450';
      ctx.fillRect(dx, -72, 108, 14);
      ctx.fillStyle = '#52606D';
      ctx.fillRect(dx + 12, -58, 10, 58);
      ctx.fillRect(dx + 86, -58, 10, 58);
      ctx.fillStyle = '#8F6238';
      ctx.fillRect(dx + 18, -58, 72, 24);
    }
    return true;
  }

  if (theme === 'town_hall') {
    // TOWN HALL COURTROOM: Tall arched civic windows (time-aware!), teal & gold banners, Judge Teal's raised mahogany bench
    drawTimeAwareWindowPane(ctx, -470, -310, 112, 185, state, { arched: true, frameColor: '#573318' });
    drawTimeAwareWindowPane(ctx, 358, -310, 112, 185, state, { arched: true, frameColor: '#573318' });

    // Vertical teal-and-gold civic banners flanking the bench
    for (const bx of [-278, 222]) {
      ctx.fillStyle = '#D97706';
      ctx.fillRect(bx - 6, -290, 68, 8);
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.moveTo(bx, -282);
      ctx.lineTo(bx + 56, -282);
      ctx.lineTo(bx + 56, -152);
      ctx.lineTo(bx + 28, -126);
      ctx.lineTo(bx, -152);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(bx + 28, -216, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Judge Teal's raised central mahogany bench
    ctx.fillStyle = '#5B3419';
    ctx.fillRect(-176, -138, 352, 138);
    ctx.fillStyle = '#7C4A25';
    ctx.fillRect(-186, -152, 372, 18);
    ctx.fillStyle = '#8F5930';
    ctx.fillRect(-150, -118, 92, 92);
    ctx.fillRect(-46, -118, 92, 92);
    ctx.fillRect(58, -118, 92, 92);
    // Brass civic crest & gavel on the bench
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-62, -96, 124, 34);
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(-56, -90, 112, 22);
    ctx.fillStyle = '#FEF9C3';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CIVIC COURT', 0, -75);

    // Witness rail posts left & right
    ctx.fillStyle = '#6E4121';
    ctx.fillRect(-540, -68, 320, 10);
    ctx.fillRect(220, -68, 320, 10);
    for (let rx = -520; rx <= -240; rx += 56) {
      ctx.fillRect(rx, -68, 12, 68);
    }
    for (let rx = 240; rx <= 520; rx += 56) {
      ctx.fillRect(rx, -68, 12, 68);
    }
    return true;
  }

  if (theme === 'shopping_centre') {
    // DOWNTOWN SHOPPING CENTRE ATRIUM: Boutique shopfronts, diagonal escalator, directory kiosk & potted palms
    const shops = [
      { x: -560, w: 230, fascia: '#0EA5E9', name: 'PRISM AUDIO', interior: '#BAE6FD' },
      { x: -120, w: 240, fascia: '#F59E0B', name: 'WAFFLE BAR', interior: '#FEF3C7' },
      { x: 330, w: 230, fascia: '#8B5CF6', name: 'INK WEAR', interior: '#EDE9FE' },
    ];
    for (const s of shops) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(s.x, -214, s.w, 214);
      ctx.fillStyle = s.fascia;
      ctx.fillRect(s.x + 6, -208, s.w - 12, 40);
      ctx.fillStyle = s.interior;
      ctx.fillRect(s.x + 12, -160, s.w - 24, 160);
      // Shop counter & window reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.moveTo(s.x + 28, -160);
      ctx.lineTo(s.x + 68, -160);
      ctx.lineTo(s.x + 24, 0);
      ctx.lineTo(s.x + 12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, s.x + s.w * 0.5, -182);
    }

    // Sleek diagonal mall escalator between shops
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-310, 0);
    ctx.lineTo(-140, -200);
    ctx.lineTo(-140, -164);
    ctx.lineTo(-278, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-316, -26);
    ctx.lineTo(-146, -226);
    ctx.lineTo(-140, -218);
    ctx.lineTo(-310, -18);
    ctx.closePath();
    ctx.fill();

    // Potted atrium planters
    for (const px of [158, 252]) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(px - 22, -46, 44, 46);
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(px, -68, 24, 0, Math.PI * 2);
      ctx.arc(px - 16, -56, 16, 0, Math.PI * 2);
      ctx.arc(px + 16, -56, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (theme === 'school_grounds') {
    // SCHOOL GROUNDS (COLOURS HIGH EAST GATE): Red-brick school building, central clock gable, east iron gates, flagpole
    // Main red-brick school facade
    ctx.fillStyle = '#A84838';
    ctx.fillRect(-460, -252, 680, 252);
    ctx.fillStyle = '#E5DCC8';
    ctx.fillRect(-468, -258, 696, 12);
    ctx.fillRect(-460, -126, 680, 8);

    // Central clock gable & bell turret
    ctx.fillStyle = '#8F3B2D';
    ctx.beginPath();
    ctx.moveTo(-210, -252);
    ctx.lineTo(-120, -334);
    ctx.lineTo(-30, -252);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF9F5';
    ctx.beginPath();
    ctx.arc(-120, -282, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14151C';
    ctx.fillRect(-122, -296, 4, 15);
    ctx.fillRect(-122, -284, 12, 4);

    // School double entrance doors
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(-162, -108, 84, 108);
    ctx.fillStyle = '#E5DCC8';
    ctx.fillRect(-172, -118, 104, 12);

    // Rows of school windows (warm glow at dusk/night)
    const winFill = pal.lampGlowAlpha > 0.35 ? '#FDE68A' : '#93C5FD';
    for (const wx of [-420, -330, -240, -10, 80, 145]) {
      for (const wy of [-228, -96]) {
        if (wy === -96 && wx > -200 && wx < -50) continue;
        ctx.fillStyle = '#E5DCC8';
        ctx.fillRect(wx - 4, wy - 4, 52, 60);
        ctx.fillStyle = winFill;
        ctx.fillRect(wx, wy, 44, 52);
      }
    }

    // Wrought-iron East Gate & brick pillars on right side
    ctx.fillStyle = '#9A4334';
    ctx.fillRect(268, -168, 36, 168);
    ctx.fillRect(508, -168, 36, 168);
    ctx.fillStyle = '#E5DCC8';
    ctx.fillRect(262, -176, 48, 10);
    ctx.fillRect(502, -176, 48, 10);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(304, -142, 204, 8);
    ctx.fillRect(304, -36, 204, 8);
    for (let gx = 320; gx <= 492; gx += 22) {
      ctx.fillRect(gx, -148, 6, 148);
    }

    // Courtyard flagpole with fluttering COLOURS High pennant
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-526, -296, 8, 296);
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.moveTo(-518, -290);
    ctx.lineTo(-452, -274 + Math.sin(state.frameCount * 0.08) * 4);
    ctx.lineTo(-518, -256);
    ctx.closePath();
    ctx.fill();
    return true;
  }

  if (theme === 'forest_glade') {
    // MOSSY FOREST GLADE: Towering pine trunks, mossy fallen log, wooden trail signpost, sunlit wildflowers
    const trunks = [-520, -340, 290, 490];
    for (const tx of trunks) {
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(tx - 18, -320, 36, 320);
      ctx.fillStyle = '#472E1D';
      ctx.fillRect(tx + 2, -320, 16, 320);
      // Pine boughs framing top
      ctx.fillStyle = pal.lampGlowAlpha > 0.45 ? '#1B4332' : '#2D6A4F';
      ctx.beginPath();
      ctx.arc(tx, -295, 76, 0, Math.PI * 2);
      ctx.arc(tx - 46, -258, 52, 0, Math.PI * 2);
      ctx.arc(tx + 48, -262, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mossy fallen oak log (centre-left clearing landmark)
    ctx.fillStyle = '#6B442A';
    ctx.fillRect(-235, -42, 210, 42);
    ctx.fillStyle = '#8A5B3A';
    ctx.beginPath();
    ctx.arc(-235, -21, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#52B788';
    ctx.fillRect(-215, -46, 158, 12);
    ctx.fillRect(-165, -52, 74, 10);

    // Woodland trail signpost on right
    ctx.fillStyle = '#6B442A';
    ctx.fillRect(168, -148, 14, 148);
    ctx.fillStyle = '#C89B65';
    ctx.fillRect(132, -138, 92, 22);
    ctx.fillRect(146, -108, 86, 22);
    ctx.fillStyle = '#2B1B10';
    ctx.fillRect(144, -129, 54, 5);
    ctx.fillRect(158, -99, 48, 5);

    // Forest bushes along edges
    ctx.fillStyle = pal.lampGlowAlpha > 0.45 ? '#265340' : '#40916C';
    for (const bx of [-440, -70, 390]) {
      ctx.beginPath();
      ctx.arc(bx, -18, 34, 0, Math.PI * 2);
      ctx.arc(bx + 28, -12, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  if (theme === 'downtown_rooftops') {
    // DOWNTOWN ROOFTOPS: Concrete parapet ledge, wooden water tower, HVAC units, red/white broadcast aerial
    // Low concrete roof parapet wall across background
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-660, -68, 1320, 68);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-660, -76, 1320, 12);

    // Classic wooden rooftop water tower (left landmark)
    ctx.fillStyle = '#334155';
    ctx.fillRect(-452, -152, 12, 152);
    ctx.fillRect(-356, -152, 12, 152);
    ctx.fillRect(-404, -152, 12, 152);
    ctx.fillStyle = '#9A633C';
    ctx.fillRect(-466, -268, 136, 118);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-468, -238, 140, 6);
    ctx.fillRect(-468, -192, 140, 6);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-476, -266);
    ctx.lineTo(-398, -326);
    ctx.lineTo(-320, -266);
    ctx.closePath();
    ctx.fill();

    // Brushed-steel HVAC unit (centre)
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-85, -104, 152, 104);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-70, -88, 62, 56);
    ctx.fillStyle = '#CBD5E1';
    for (let gy = -82; gy <= -42; gy += 10) {
      ctx.fillRect(-64, gy, 50, 4);
    }
    ctx.fillStyle = '#64748B';
    ctx.fillRect(6, -88, 48, 72);

    // Broadcast aerial mast with blinking red beacon (right landmark)
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(388, -330, 12, 330);
    ctx.fillStyle = '#F8FAFC';
    for (let ay = -300; ay < -30; ay += 60) {
      ctx.fillRect(388, ay, 12, 30);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(354, -242, 80, 6);
    ctx.fillRect(366, -192, 56, 6);
    const beaconOn = Math.floor(state.frameCount / 32) % 2 === 0;
    ctx.fillStyle = beaconOn ? '#EF4444' : '#7F1D1D';
    ctx.beginPath();
    ctx.arc(394, -336, 9, 0, Math.PI * 2);
    ctx.fill();
    if (beaconOn) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.arc(394, -336, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    return true;
  }

  return false;
}

/* ============================================================================
 * 7 BRAND-NEW ARENA FLOOR DECKS (Strictly Lineless & High Fighter Contrast)
 * ============================================================================ */

export function drawExtendedArenaDeck(
  ctx: CanvasRenderingContext2D,
  state: MatchState
): boolean {
  const hw = state.arenaHalfWidth;
  const theme = state.arenaTheme;

  if (theme === 'neighbourhood_street') {
    // Pavement kerb top strip + matte asphalt road + dashed cream centre stripe
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 14);
    ctx.fillStyle = '#525B6B';
    ctx.fillRect(-hw - 260, 14, (hw + 260) * 2, 326);
    ctx.fillStyle = '#414957';
    ctx.fillRect(-hw - 260, 56, (hw + 260) * 2, 284);
    ctx.fillStyle = '#F8FAFC';
    for (let x = -hw - 200; x <= hw + 200; x += 110) {
      ctx.fillRect(x, 34, 54, 6);
    }
    return true;
  }

  if (theme === 'detention_classroom') {
    // Warm schoolroom lino tiles (mid-light tone so both Black & White stay super crisp)
    ctx.fillStyle = '#CFC3AC';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    const tileW = 72;
    for (let x = -hw - 288; x <= hw + 288; x += tileW) {
      const idx = Math.round(x / tileW);
      ctx.fillStyle = idx % 2 === 0 ? '#C2B49B' : '#D5C9B4';
      ctx.fillRect(x, 0, tileW, 42);
      ctx.fillStyle = idx % 2 === 0 ? '#B5A68C' : '#C7BA9F';
      ctx.fillRect(x, 42, tileW, 298);
    }
    return true;
  }

  if (theme === 'town_hall') {
    // Polished warm courtroom parquet hardwood
    ctx.fillStyle = '#9C6B3E';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#82562E';
    ctx.fillRect(-hw - 260, 40, (hw + 260) * 2, 300);
    ctx.fillStyle = 'rgba(255, 245, 220, 0.12)';
    for (let x = -hw - 240; x <= hw + 240; x += 120) {
      ctx.fillRect(x, 0, 60, 40);
    }
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(-hw - 260, 40, (hw + 260) * 2, 4);
    return true;
  }

  if (theme === 'shopping_centre') {
    // Gleaming cool terrazzo mall floor tiles
    ctx.fillStyle = '#D5DDE6';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    const tileW = 84;
    for (let x = -hw - 280; x <= hw + 280; x += tileW) {
      const idx = Math.round(x / tileW);
      ctx.fillStyle = idx % 2 === 0 ? '#C4CFD9' : '#DCE3EC';
      ctx.fillRect(x, 0, tileW, 44);
      ctx.fillStyle = idx % 2 === 0 ? '#B5C2CE' : '#CBD5E1';
      ctx.fillRect(x, 44, tileW, 296);
    }
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(-hw - 260, 42, (hw + 260) * 2, 4);
    return true;
  }

  if (theme === 'school_grounds') {
    // School courtyard tarmac with painted yellow court edge stripe
    ctx.fillStyle = '#67707E';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 340);
    ctx.fillStyle = '#535B67';
    ctx.fillRect(-hw - 260, 40, (hw + 260) * 2, 300);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-hw - 260, 14, (hw + 260) * 2, 4);
    return true;
  }

  if (theme === 'forest_glade') {
    // Mossy forest clearing grass & packed woodland earth
    ctx.fillStyle = '#40916C';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 24);
    ctx.fillStyle = '#7F5A3A';
    ctx.fillRect(-hw - 260, 24, (hw + 260) * 2, 316);
    ctx.fillStyle = '#52B788';
    for (let x = -hw - 240; x <= hw + 240; x += 96) {
      ctx.fillRect(x, 0, 44, 10);
    }
    return true;
  }

  if (theme === 'downtown_rooftops') {
    // Matte gravel-and-tar rooftop deck with pale concrete flashing trim
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-hw - 260, 0, (hw + 260) * 2, 12);
    ctx.fillStyle = '#5B6574';
    ctx.fillRect(-hw - 260, 12, (hw + 260) * 2, 328);
    ctx.fillStyle = '#47505E';
    ctx.fillRect(-hw - 260, 46, (hw + 260) * 2, 294);
    return true;
  }

  return false;
}

/* ============================================================================
 * WORLD-SPACE & FOREGROUND WEATHER EFFECTS (Strictly Outdoor-Only, Lineless)
 * ============================================================================ */

/**
 * Draws outdoor world-space ground weather accents (puddle ripples on rain/storm,
 * subtle low ground mist on fog). Strictly no-op on indoor arenas.
 */
export function drawArenaWeatherWorldLayer(
  ctx: CanvasRenderingContext2D,
  state: MatchState
): void {
  const atmo = resolveArenaAtmosphere({
    arenaTheme: state.arenaTheme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  if (atmo.isIndoor || atmo.effectiveWeather === 'clear') return;

  const pal = getArenaSkyPalette(atmo.timeOfDay, atmo.effectiveWeather, state.arenaTheme);
  const hw = state.arenaHalfWidth;

  // Expanding flat puddle ripples on the ground deck during rain & storm
  if (atmo.effectiveWeather === 'rain' || atmo.effectiveWeather === 'storm') {
    const count = atmo.effectiveWeather === 'storm' ? 16 : 10;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const life = ((state.frameCount * 2 + i * 23) % 48) / 48;
      const rx = -hw + ((i * 157 + 73) % Math.max(100, hw * 2));
      const ry = 8 + (i % 4) * 7;
      const radX = 6 + life * 22;
      const radY = 2 + life * 4.5;
      ctx.globalAlpha = (1 - life) * 0.55;
      ctx.fillStyle = pal.puddleRippleColor;
      ctx.beginPath();
      ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle low ground mist ribbon on Fog
  if (atmo.effectiveWeather === 'fog') {
    ctx.save();
    const drift = Math.sin(state.frameCount * 0.012) * 80;
    ctx.fillStyle = pal.fogColor;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(-hw - 280 + drift, -42, (hw + 280) * 2, 42);
    ctx.restore();
  }
}

/**
 * Draws screen-space outdoor weather particles (slanted ink rain streaks,
 * drifting ochre sandstorm streaks/motes, subtle fog veil).
 * Strictly no-op on indoor arenas or clear/overcast skies, and kept light so
 * fighters remain 100% readable at all times.
 */
export function drawArenaWeatherForeground(
  ctx: CanvasRenderingContext2D,
  state: MatchState,
  width: number,
  height: number
): void {
  const atmo = resolveArenaAtmosphere({
    arenaTheme: state.arenaTheme,
    timeOfDay: state.arenaTimeOfDay,
    weather: state.arenaWeather,
  });
  if (atmo.isIndoor || atmo.effectiveWeather === 'clear' || atmo.effectiveWeather === 'overcast') {
    return;
  }

  const pal = getArenaSkyPalette(atmo.timeOfDay, atmo.effectiveWeather, state.arenaTheme);
  ctx.save();

  if (atmo.effectiveWeather === 'rain' || atmo.effectiveWeather === 'storm') {
    const isStorm = atmo.effectiveWeather === 'storm';
    const dropCount = isStorm ? 88 : 54;
    const vx = isStorm ? -6.5 : -3.4;
    const vy = isStorm ? 19.5 : 14.5;
    const len = isStorm ? 26 : 20;
    const thick = isStorm ? 2.4 : 2.0;

    ctx.fillStyle = pal.rainStreakColor;
    for (let i = 0; i < dropCount; i++) {
      const seedX = (i * 193 + 41) % (width + 180);
      const seedY = (i * 127 + 19) % (height + 120);
      const x = ((seedX + state.frameCount * vx * (0.85 + (i % 3) * 0.14)) % (width + 180) + (width + 180)) % (width + 180) - 90;
      const y = ((seedY + state.frameCount * vy * (0.85 + (i % 4) * 0.1)) % (height + 120)) - 60;
      const dx = (vx / vy) * len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + thick, y);
      ctx.lineTo(x + dx + thick, y + len);
      ctx.lineTo(x + dx, y + len);
      ctx.closePath();
      ctx.fill();
    }
  } else if (atmo.effectiveWeather === 'sandstorm') {
    // Drifting ochre wind ribbons & flat sand motes
    ctx.fillStyle = pal.sandColor;
    for (let i = 0; i < 46; i++) {
      const speed = 10 + (i % 5) * 3.2;
      const sx = ((i * 179 + state.frameCount * -speed) % (width + 200) + (width + 200)) % (width + 200) - 100;
      const sy = ((i * 97 + Math.sin(state.frameCount * 0.04 + i) * 14) % height + height) % height;
      const w = i % 3 === 0 ? 34 : 5;
      const h = i % 3 === 0 ? 2.5 : 4;
      ctx.globalAlpha = i % 3 === 0 ? 0.34 : 0.48;
      ctx.fillRect(sx, sy, w, h);
    }
  } else if (atmo.effectiveWeather === 'fog') {
    // Gentle translucent mist bands drifting softly near top & bottom edges (clear in fighter zone)
    ctx.fillStyle = pal.fogColor;
    ctx.globalAlpha = 0.13;
    const shift = Math.sin(state.frameCount * 0.01) * 40;
    ctx.fillRect(shift - 40, height * 0.72, width + 80, height * 0.28);
    ctx.globalAlpha = 0.08;
    ctx.fillRect(-shift - 40, 0, width + 80, height * 0.2);
  }

  ctx.restore();
}
