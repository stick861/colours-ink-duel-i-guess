import { resolveExplorationWeather } from '../engine/arenaAtmosphere';
import type { ArenaWeather } from '../engine/types';
import { getFloorYAt } from './engine';
import { ExplorationState } from './types';
import { getTimeOfDayPeriod, isOutdoorExplorationArea } from './worldTime';

/**
 * Strictly lineless (filled shapes only, zero outlines) Free Roam weather renderer.
 * Reuses `resolveExplorationWeather()` from `arenaAtmosphere.ts` so Free Roam
 * visuals stay 100% synced with combat arenas and HUD indicators, supports smooth
 * 2.5-second crossfades when crossing weather blocks or stepping outdoors, and
 * strictly suppresses all outdoor weather effects on all 25 indoor areas.
 */

export interface ExplorationWeatherBlendLayer {
  weather: ArenaWeather;
  alpha: number;
}

export interface ExplorationWeatherBlend {
  isOutdoor: boolean;
  layers: ExplorationWeatherBlendLayer[];
}

export function getExplorationOutdoorWeather(state: ExplorationState): ArenaWeather {
  return resolveExplorationWeather({
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    areaId: state.areaId,
    explicitWorldWeather: state.worldWeather,
  }).outdoorWeather;
}

/**
 * Returns the active smoothstep-blended visual weather layers for outdoor areas.
 * Strictly returns `{ isOutdoor: false, layers: [] }` on all 25 indoor areas.
 */
export function getExplorationWeatherBlend(state: ExplorationState): ExplorationWeatherBlend {
  if (!isOutdoorExplorationArea(state.areaId)) {
    return { isOutdoor: false, layers: [] };
  }

  const snap = resolveExplorationWeather({
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    areaId: state.areaId,
    explicitWorldWeather: state.worldWeather,
  });

  const vis = state.weatherVisual;
  if (!vis || vis.progress >= 0.999 || vis.fromWeather === vis.toWeather) {
    const active = vis?.toWeather ?? snap.effectiveWeather;
    return {
      isOutdoor: true,
      layers: active === 'clear' ? [] : [{ weather: active, alpha: 1 }],
    };
  }

  const layers: ExplorationWeatherBlendLayer[] = [];
  const fromAlpha = Math.max(0, Math.min(1, 1 - vis.progress));
  const toAlpha = Math.max(0, Math.min(1, vis.progress));
  if (vis.fromWeather !== 'clear' && fromAlpha > 0.01) {
    layers.push({ weather: vis.fromWeather, alpha: fromAlpha });
  }
  if (vis.toWeather !== 'clear' && toAlpha > 0.01) {
    layers.push({ weather: vis.toWeather, alpha: toAlpha });
  }
  return { isOutdoor: true, layers };
}

export function isOutdoorWetWeather(state: ExplorationState): boolean {
  const blend = getExplorationWeatherBlend(state);
  if (!blend.isOutdoor) return false;
  let wetness = 0;
  for (const layer of blend.layers) {
    if (layer.weather === 'rain' || layer.weather === 'storm') {
      wetness += layer.alpha;
    }
  }
  return wetness >= 0.25;
}

function hashWeatherUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function drawSkyWeatherLayer(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  weather: ArenaWeather,
  alphaScale: number,
  viewLeft: number,
  viewRight: number,
  skyTopY: number,
  skyHorizonY: number
): void {
  if (weather === 'clear' || alphaScale <= 0.01) return;

  const period = getTimeOfDayPeriod(state.worldMinutes);
  const isNight = period === 'night';
  const isEvening = period === 'evening';
  const span = viewRight - viewLeft;
  const skyHeight = Math.max(220, skyHorizonY - skyTopY);

  ctx.save();

  if (weather === 'overcast' || weather === 'rain' || weather === 'storm') {
    const isStorm = weather === 'storm';
    const isRain = weather === 'rain';

    // Distant storm sheet-lightning flash + crisp flat forked bolt behind buildings
    if (isStorm && alphaScale > 0.35) {
      const boltCycle = state.frameCount % 260;
      if (boltCycle >= 204 && boltCycle <= 212) {
        const flashAlpha =
          (boltCycle === 206 || boltCycle === 209 ? 0.16 : boltCycle === 207 ? 0.08 : 0.05) *
          alphaScale;
        ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(viewLeft - 60, skyTopY - 40, span + 120, skyHeight + 80);

        if (boltCycle >= 205 && boltCycle <= 210) {
          const strikeIdx = Math.floor(state.frameCount / 260);
          const boltX =
            viewLeft + span * (0.24 + hashWeatherUnit(strikeIdx * 19 + 7) * 0.52);
          const boltTop = skyTopY + skyHeight * 0.06;
          const boltBot = skyHorizonY - skyHeight * 0.16;
          const boltAlpha = (boltCycle === 206 || boltCycle === 209 ? 0.92 : 0.52) * alphaScale;

          // Lineless filled zigzag lightning polygon (filled polygons only)
          ctx.fillStyle = `rgba(240, 249, 255, ${boltAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(boltX, boltTop);
          ctx.lineTo(boltX - 18, boltTop + (boltBot - boltTop) * 0.34);
          ctx.lineTo(boltX + 4, boltTop + (boltBot - boltTop) * 0.36);
          ctx.lineTo(boltX - 24, boltTop + (boltBot - boltTop) * 0.72);
          ctx.lineTo(boltX - 6, boltTop + (boltBot - boltTop) * 0.74);
          ctx.lineTo(boltX - 18, boltBot);
          ctx.lineTo(boltX + 6, boltTop + (boltBot - boltTop) * 0.68);
          ctx.lineTo(boltX - 8, boltTop + (boltBot - boltTop) * 0.66);
          ctx.lineTo(boltX + 18, boltTop + (boltBot - boltTop) * 0.3);
          ctx.lineTo(boltX + 2, boltTop + (boltBot - boltTop) * 0.28);
          ctx.lineTo(boltX + 12, boltTop);
          ctx.closePath();
          ctx.fill();

          // Secondary tiny side fork
          ctx.beginPath();
          ctx.moveTo(boltX - 4, boltTop + (boltBot - boltTop) * 0.38);
          ctx.lineTo(boltX + 22, boltTop + (boltBot - boltTop) * 0.58);
          ctx.lineTo(boltX + 16, boltTop + (boltBot - boltTop) * 0.59);
          ctx.lineTo(boltX - 8, boltTop + (boltBot - boltTop) * 0.43);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Layered heavy flat comic cloud banks across the upper sky
    const bankSpacing = isStorm ? 230 : 270;
    const driftSpeed = isStorm ? 0.55 : isRain ? 0.38 : 0.22;
    const drift = state.frameCount * driftSpeed;
    const startIdx = Math.floor((viewLeft - 320 - drift) / bankSpacing);
    const endIdx = Math.ceil((viewRight + 320 - drift) / bankSpacing);

    const upperFill = isStorm
      ? isNight
        ? '#2A3954'
        : '#64768E'
      : isRain
        ? isNight
          ? '#344663'
          : '#8B9EB4'
        : isNight
          ? '#3D4F6D'
          : isEvening
            ? '#9A8494'
            : '#B6C5D6';
    const bellyFill = isStorm
      ? isNight
        ? '#1C273D'
        : '#4B5C74'
      : isRain
        ? isNight
          ? '#26354D'
          : '#71859D'
        : isNight
          ? '#2E3D57'
          : isEvening
            ? '#79677A'
            : '#94A6BA';

    for (let idx = startIdx; idx <= endIdx; idx += 1) {
      const h1 = hashWeatherUnit(idx * 3.1 + 11);
      const h2 = hashWeatherUnit(idx * 5.7 + 29);
      const cx = idx * bankSpacing + drift + (h1 - 0.5) * 60;
      const cy = skyTopY + skyHeight * (0.14 + h2 * 0.22);
      const w = 135 + h1 * 80;
      const h = 34 + h2 * 20;

      // Soft lower cloud shadow belly
      ctx.fillStyle = bellyFill;
      ctx.globalAlpha = (isStorm ? 0.88 : 0.78) * alphaScale;
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.52, cy + h * 0.16, w * 1.04, h * 0.72, h * 0.36);
      ctx.fill();

      // Main cloud puffs
      ctx.fillStyle = upperFill;
      ctx.globalAlpha = (isStorm ? 0.92 : 0.84) * alphaScale;
      ctx.beginPath();
      ctx.ellipse(cx - w * 0.24, cy + h * 0.08, w * 0.32, h * 0.54, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.04, cy - h * 0.12, w * 0.36, h * 0.64, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.3, cy + h * 0.1, w * 0.28, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'fog') {
    // Soft upper horizon haze curtain behind distant landmarks
    ctx.fillStyle = isNight ? '#5C7291' : isEvening ? '#A996AC' : '#C1D1E0';
    ctx.globalAlpha = 0.22 * alphaScale;
    ctx.fillRect(viewLeft - 60, skyHorizonY - skyHeight * 0.46, span + 120, skyHeight * 0.52);
  } else if (weather === 'sandstorm') {
    // Warm ochre upper haze veil behind desert dunes / town skyline
    ctx.fillStyle = isNight ? '#6E5B6B' : isEvening ? '#C78254' : '#DFAF6C';
    ctx.globalAlpha = 0.24 * alphaScale;
    ctx.fillRect(viewLeft - 60, skyHorizonY - skyHeight * 0.55, span + 120, skyHeight * 0.62);
  }

  ctx.restore();
}

/**
 * Draws flat comic-ink overcast/storm cloud banks and occasional distant forked
 * lightning silhouettes directly inside outdoor sky renderers (behind buildings,
 * hills, and trees), with smooth 2.5s crossfading. Strictly no-op indoors.
 */
export function drawExplorationSkyWeatherClouds(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number,
  skyTopY: number,
  skyHorizonY: number
): void {
  const blend = getExplorationWeatherBlend(state);
  if (!blend.isOutdoor || blend.layers.length === 0) return;

  for (const layer of blend.layers) {
    drawSkyWeatherLayer(
      ctx,
      state,
      layer.weather,
      layer.alpha,
      viewLeft,
      viewRight,
      skyTopY,
      skyHorizonY
    );
  }
}

function drawGroundWeatherLayer(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  weather: ArenaWeather,
  alphaScale: number,
  viewLeft: number,
  viewRight: number
): void {
  if (weather === 'clear' || weather === 'overcast' || alphaScale <= 0.01) return;

  const period = getTimeOfDayPeriod(state.worldMinutes);
  const isNight = period === 'night';
  const isEvening = period === 'evening';

  ctx.save();

  if (weather === 'rain' || weather === 'storm') {
    const isStorm = weather === 'storm';
    const puddleSpacing = isStorm ? 210 : 255;
    const minPuddleX = Math.max(80, Math.floor(viewLeft / puddleSpacing) * puddleSpacing);
    const maxPuddleX = Math.min(
      state.area.worldWidth - 80,
      Math.ceil(viewRight / puddleSpacing) * puddleSpacing
    );

    const puddleFill = isNight
      ? 'rgba(56, 108, 168, 0.44)'
      : isEvening
        ? 'rgba(130, 124, 178, 0.42)'
        : 'rgba(125, 179, 224, 0.46)';
    const puddleHighlight = isNight
      ? 'rgba(186, 230, 253, 0.48)'
      : isEvening
        ? 'rgba(253, 212, 164, 0.5)'
        : 'rgba(240, 249, 255, 0.62)';

    for (let baseX = minPuddleX; baseX <= maxPuddleX; baseX += puddleSpacing) {
      const idx = Math.round(baseX / puddleSpacing);
      const h1 = hashWeatherUnit(idx * 17 + 3);
      const h2 = hashWeatherUnit(idx * 31 + 9);
      const px = baseX + (h1 - 0.5) * 90;
      if (px < viewLeft - 90 || px > viewRight + 90) continue;
      if (px < 60 || px > state.area.worldWidth - 60) continue;

      const py = getFloorYAt(state.area, px) + 2;
      const rx = 30 + h2 * 24;
      const ry = 4.6 + h1 * 2.2;

      // Flat lineless puddle sheen
      ctx.fillStyle = puddleFill;
      ctx.globalAlpha = alphaScale;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright specular reflection crescent
      ctx.fillStyle = puddleHighlight;
      ctx.globalAlpha = 0.45 * alphaScale;
      ctx.beginPath();
      ctx.ellipse(px - rx * 0.16, py - ry * 0.18, rx * 0.46, ry * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated flat droplet ripple ring (two concentric filled ellipses via evenodd)
      const ripplePeriod = isStorm ? 26 : 34;
      const ripplePhase = ((state.frameCount + Math.floor(h1 * 80)) % ripplePeriod) / ripplePeriod;
      const ripX = px + (h2 - 0.5) * rx * 0.85;
      const ripY = py + (h1 - 0.5) * ry * 0.35;
      const outerRx = 3 + ripplePhase * Math.min(18, rx * 0.48);
      const outerRy = 1.1 + ripplePhase * 3.1;
      const innerRx = Math.max(0.5, outerRx - 1.6);
      const innerRy = Math.max(0.3, outerRy - 0.7);
      const ripAlpha = Math.max(0, (1 - ripplePhase) * (isStorm ? 0.68 : 0.54)) * alphaScale;

      ctx.fillStyle = puddleHighlight;
      ctx.globalAlpha = ripAlpha;
      ctx.beginPath();
      ctx.ellipse(ripX, ripY, outerRx, outerRy, 0, 0, Math.PI * 2);
      ctx.ellipse(ripX, ripY, innerRx, innerRy, 0, 0, Math.PI * 2);
      ctx.fill('evenodd');

      // Tiny vertical splash crown right when drop hits (early phase)
      if (ripplePhase < 0.22) {
        const popT = ripplePhase / 0.22;
        const dropH = 4 + popT * 6;
        ctx.beginPath();
        ctx.ellipse(ripX - 2.5 - popT * 3, ripY - dropH, 1.5, 2.2, -0.35, 0, Math.PI * 2);
        ctx.ellipse(ripX + 2.5 + popT * 3, ripY - dropH * 0.9, 1.5, 2.2, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  } else if (weather === 'fog') {
    const mistSpacing = 260;
    const drift = (state.frameCount * 0.32) % mistSpacing;
    const startX = Math.floor((viewLeft - 240) / mistSpacing) * mistSpacing + drift;
    ctx.fillStyle = isNight ? '#7B90AC' : isEvening ? '#A894AB' : '#C7D6E5';
    for (let mx = startX; mx <= viewRight + 240; mx += mistSpacing) {
      const clampedX = Math.max(40, Math.min(state.area.worldWidth - 40, mx));
      const fy = getFloorYAt(state.area, clampedX);
      ctx.globalAlpha = (isNight ? 0.16 : 0.14) * alphaScale;
      ctx.beginPath();
      ctx.ellipse(mx, fy - 14, 150, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'sandstorm') {
    const ribSpacing = 220;
    const drift = (state.frameCount * 3.8) % ribSpacing;
    const startX = Math.floor((viewLeft - 240) / ribSpacing) * ribSpacing - drift;
    ctx.fillStyle = isNight ? '#9C7E66' : '#E2B26B';
    for (let sx = startX; sx <= viewRight + 240; sx += ribSpacing) {
      const clampedX = Math.max(40, Math.min(state.area.worldWidth - 40, sx));
      const fy = getFloorYAt(state.area, clampedX);
      ctx.globalAlpha = 0.2 * alphaScale;
      ctx.beginPath();
      ctx.ellipse(sx, fy - 8, 108, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws outdoor ground-plane weather details behind NPCs & the player:
 * - Rain/Storm: flat comic puddles with animated concentric ripple rings
 * - Fog: low drifting mist pillows hugging the street/trail
 * - Sandstorm: low skimming sand-drift ribbons
 * Strictly no-op on all 25 indoor areas.
 */
export function drawExplorationGroundWeather(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const blend = getExplorationWeatherBlend(state);
  if (!blend.isOutdoor || blend.layers.length === 0) return;

  for (const layer of blend.layers) {
    drawGroundWeatherLayer(ctx, state, layer.weather, layer.alpha, viewLeft, viewRight);
  }
}

function drawForegroundWeatherLayer(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  weather: ArenaWeather,
  alphaScale: number,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number
): void {
  if (weather === 'clear' || weather === 'overcast' || alphaScale <= 0.01) return;

  const period = getTimeOfDayPeriod(state.worldMinutes);
  const isNight = period === 'night';
  const isEvening = period === 'evening';
  const spanW = Math.max(960, viewRight - viewLeft);
  const spanH = Math.max(640, viewBottom - viewTop);

  ctx.save();

  if (weather === 'rain' || weather === 'storm') {
    const isStorm = weather === 'storm';
    const streakCount = isStorm ? 78 : 52;
    const speedY = isStorm ? 18.5 : 13.5;
    const slantX = isStorm ? -6.8 : -3.8;
    const dropLen = isStorm ? 30 : 22;
    const dropW = isStorm ? 2.4 : 1.9;

    const farColor = isNight
      ? 'rgba(186, 230, 253, 0.34)'
      : isEvening
        ? 'rgba(226, 232, 240, 0.34)'
        : 'rgba(71, 109, 148, 0.32)';
    const nearColor = isNight
      ? 'rgba(224, 242, 254, 0.58)'
      : isEvening
        ? 'rgba(241, 245, 249, 0.54)'
        : 'rgba(51, 85, 122, 0.5)';

    ctx.globalAlpha = alphaScale;
    for (let i = 0; i < streakCount; i += 1) {
      const h1 = hashWeatherUnit(i * 13.3 + 5);
      const h2 = hashWeatherUnit(i * 29.7 + 17);
      const isNear = i % 3 === 0;
      const depthMult = isNear ? 1.18 : 0.82;
      const sx =
        viewLeft +
        ((((h1 * spanW + state.frameCount * slantX * depthMult) % spanW) + spanW) % spanW);
      const sy =
        viewTop +
        ((((h2 * spanH + state.frameCount * speedY * depthMult) % spanH) + spanH) % spanH);

      const dx = slantX * (dropLen / speedY);
      const dy = dropLen * depthMult;
      const hw = dropW * (isNear ? 0.62 : 0.45);

      ctx.fillStyle = isNear ? nearColor : farColor;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy);
      ctx.lineTo(sx + hw, sy);
      ctx.lineTo(sx + dx + hw * 0.7, sy + dy);
      ctx.lineTo(sx + dx - hw * 0.7, sy + dy);
      ctx.closePath();
      ctx.fill();
    }

    // Brief subtle foreground sheet flash during peak storm bolt
    if (isStorm && alphaScale > 0.35) {
      const boltCycle = state.frameCount % 260;
      if (boltCycle === 206 || boltCycle === 209) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.085)';
        ctx.fillRect(viewLeft - 40, viewTop - 40, spanW + 80, spanH + 80);
      }
    }
  } else if (weather === 'fog') {
    const bandColor = isNight ? '#7B90AC' : isEvening ? '#9C8AA5' : '#94A8BE';
    const bandCount = 3;
    for (let b = 0; b < bandCount; b += 1) {
      const speed = (b + 1) * 0.34;
      const w = spanW * (0.48 + b * 0.14);
      const h = 72 + b * 24;
      const cycleW = spanW + w;
      const bx =
        viewLeft -
        w * 0.5 +
        ((((b * 410 + state.frameCount * speed) % cycleW) + cycleW) % cycleW);
      const by = viewBottom - 160 - b * 115;

      ctx.fillStyle = bandColor;
      ctx.globalAlpha = (isNight ? 0.14 : 0.13) * alphaScale;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, h * 0.5);
      ctx.fill();
    }
  } else if (weather === 'sandstorm') {
    const streakColor = isNight
      ? 'rgba(181, 139, 88, 0.42)'
      : isEvening
        ? 'rgba(224, 146, 82, 0.44)'
        : 'rgba(217, 155, 67, 0.46)';
    const moteColor = isNight ? '#C8A377' : '#F2C97D';

    ctx.globalAlpha = alphaScale;
    // Horizontal wind streaks (filled tapered comic ribbons)
    for (let i = 0; i < 34; i += 1) {
      const h1 = hashWeatherUnit(i * 19.1 + 7);
      const h2 = hashWeatherUnit(i * 41.3 + 13);
      const speedX = -11.5 - h1 * 8.5;
      const sx =
        viewLeft +
        ((((h1 * spanW + state.frameCount * speedX) % spanW) + spanW) % spanW);
      const sy = viewTop + 80 + h2 * (spanH - 130);
      const len = 36 + h1 * 56;
      const thick = 2.0 + h2 * 1.8;

      ctx.fillStyle = streakColor;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy - thick * 0.7);
      ctx.lineTo(sx + len * 0.86, sy + thick * 0.7);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp drifting sand motes
    ctx.fillStyle = moteColor;
    for (let m = 0; m < 26; m += 1) {
      const h1 = hashWeatherUnit(m * 23.7 + 41);
      const h2 = hashWeatherUnit(m * 53.9 + 19);
      const speedX = -8.2 - h1 * 5.4;
      const mx =
        viewLeft +
        ((((h1 * spanW + state.frameCount * speedX) % spanW) + spanW) % spanW);
      const my =
        viewTop +
        90 +
        h2 * (spanH - 140) +
        Math.sin(state.frameCount * 0.08 + m) * 7;
      const r = 1.8 + h1 * 2.2;
      ctx.globalAlpha = 0.54 * alphaScale;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws outdoor foreground weather particles (slanted rain streaks, drifting fog
 * bands, horizontal sandstorm streaks & motes) over the world while preserving
 * crisp readability for both #FFFFFF White and #000000 Black, with smooth 2.5s
 * crossfading between weather states. Strictly no-op on all 25 indoor areas!
 */
export function drawExplorationWeatherForeground(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number,
  viewTop: number,
  viewBottom: number
): void {
  const blend = getExplorationWeatherBlend(state);
  if (!blend.isOutdoor || blend.layers.length === 0) return;

  for (const layer of blend.layers) {
    drawForegroundWeatherLayer(
      ctx,
      state,
      layer.weather,
      layer.alpha,
      viewLeft,
      viewRight,
      viewTop,
      viewBottom
    );
  }
}
