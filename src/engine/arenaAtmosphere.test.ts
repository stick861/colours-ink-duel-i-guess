import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ALL_ARENA_THEMES,
  ARENA_ENVIRONMENT_META,
  ARENA_TIME_OPTIONS,
  ARENA_WEATHER_OPTIONS,
  STORY_FIGHT_EXPECTED_ARENAS,
  arenaHasWindows,
  deriveOpenWorldWeather,
  getArenaSkyPalette,
  getCanonicalAreaIdForArenaTheme,
  isIndoorArena,
  isValidArenaWeather,
  mapWorldMinutesToArenaTime,
  resolveArenaAtmosphere,
  resolveExplorationCombatAtmosphere,
  resolveExplorationWeather,
  resolveMatchAtmosphereFromPreferences,
} from './arenaAtmosphere';
import {
  buildHudSnapshot,
  createMatchState,
  getDefaultStageTypeForArena,
} from './combat';
import { ArenaTimeOfDay, ArenaWeather } from './types';
import { EXPLORATION_AREAS } from '../exploration/areas';
import { isIndoorAreaId } from '../exploration/minimapThemes';
import { sanitizeExplorationSaveData } from '../exploration/explorationSave';
import { getWindowLightingSpec } from '../exploration/worldTime';
import { ALL_STORY_MISSIONS } from '../exploration/story/save';
import { getPostGameBossRematches } from '../exploration/postGame';
import {
  getSparArenaThemeForArea,
  resolveNpcDialogueLines,
  resolveWeatherNpcDialogue,
} from '../exploration/colourites';
import {
  DYNAMIC_EVENT_BY_ID,
  buildDynamicEventDialogue,
} from '../exploration/dynamicEvents';
import { selectAmbientConversationScript } from '../exploration/ambientInteractions';
import {
  WEATHER_CROSSFADE_FRAMES,
  applyAreaSwap,
  createExplorationState,
  setExplorationWorldWeatherOverride,
  stepExplorationWeatherTransition,
} from '../exploration/engine';
import { getExplorationWeatherBlend } from '../exploration/explorationWeatherRenderer';
import { drawDaylightWindow } from '../exploration/houseRenderer';
import { CombatAudioEngine } from './audio';

const ALL_TIMES: readonly ArenaTimeOfDay[] = ['morning', 'day', 'dusk', 'night'];
const ALL_WEATHERS: readonly ArenaWeather[] = [
  'clear',
  'overcast',
  'rain',
  'storm',
  'fog',
  'sandstorm',
];

test('all 15 fight arenas have complete environment metadata, stage defaults, and valid sky palettes', () => {
  assert.equal(ALL_ARENA_THEMES.length, 15);
  const indoorCount = ALL_ARENA_THEMES.filter((t) => isIndoorArena(t)).length;
  const outdoorCount = ALL_ARENA_THEMES.filter((t) => !isIndoorArena(t)).length;
  assert.equal(indoorCount, 7, 'expected 7 indoor arenas');
  assert.equal(outdoorCount, 8, 'expected 8 outdoor arenas');

  for (const theme of ALL_ARENA_THEMES) {
    const meta = ARENA_ENVIRONMENT_META[theme];
    assert.ok(meta, `missing metadata for ${theme}`);
    assert.ok(meta.label.length > 0);
    assert.ok(meta.shortLabel.length > 0);
    assert.match(meta.swatchTop, /^#[0-9A-Fa-f]{6}$/);
    assert.match(meta.swatchBottom, /^#[0-9A-Fa-f]{6}$/);

    const defaultStage = getDefaultStageTypeForArena(theme);
    assert.ok(defaultStage === 'flat' || defaultStage === 'platforms');

    // Verify match creation works cleanly for every arena
    const match = createMatchState({
      p1: 'black',
      p2: 'white',
      mode: 'vs_ai',
      aiDifficulty: 'aggressive',
      stageType: defaultStage,
      arenaTheme: theme,
      arenaTimeOfDay: 'night',
      arenaWeather: 'storm',
      impactFrameFrequency: 'crazy',
      matchModifier: 'standard',
      showHitboxes: false,
    });
    assert.equal(match.arenaTheme, theme);
    assert.equal(match.arenaTimeOfDay, 'night');
    assert.equal(
      match.arenaWeather,
      meta.isIndoor ? 'clear' : 'storm',
      `indoor arena ${theme} must suppress storm weather`
    );
    const hud = buildHudSnapshot(match);
    assert.equal(hud.arenaTimeOfDay, match.arenaTimeOfDay);
    assert.equal(hud.arenaWeather, match.arenaWeather);
  }

  for (const time of ALL_TIMES) {
    for (const weather of ALL_WEATHERS) {
      const sky = getArenaSkyPalette(time, weather, 'neighbourhood_street');
      assert.match(sky.bandTop, /^#[0-9A-Fa-f]{6}$/);
      assert.match(sky.bandUpper, /^#[0-9A-Fa-f]{6}$/);
      assert.match(sky.bandMid, /^#[0-9A-Fa-f]{6}$/);
      assert.match(sky.bandHorizon, /^#[0-9A-Fa-f]{6}$/);
      assert.match(sky.cloudColor, /^#[0-9A-Fa-f]{6}$/);
      assert.ok(sky.cloudCount >= 2);
    }
  }
});

test('indoor arenas strictly suppress outdoor weather and audio beds while preserving time of day', () => {
  const indoorArenas = ALL_ARENA_THEMES.filter((t) => isIndoorArena(t));
  assert.deepEqual(
    [...indoorArenas].sort(),
    [
      'detention_classroom',
      'school_hallway',
      'shopping_centre',
      'the_arcade',
      'town_hall',
      'turquoises_lab',
      'warm_room',
    ]
  );

  for (const arena of indoorArenas) {
    for (const time of ALL_TIMES) {
      for (const weather of ALL_WEATHERS) {
        const resolved = resolveArenaAtmosphere({
          arenaTheme: arena,
          timeOfDay: time,
          weather,
        });
        assert.equal(resolved.isIndoor, true);
        assert.equal(resolved.timeOfDay, time);
        assert.equal(resolved.requestedWeather, weather);
        assert.equal(
          resolved.effectiveWeather,
          'clear',
          `indoor ${arena} must stay dry even when ${weather} is requested`
        );
        assert.equal(
          resolved.weatherAudioBed,
          'none',
          `indoor ${arena} must never play outdoor weather audio`
        );
      }
    }
  }

  // Windowed vs windowless indoor distinctions
  assert.equal(arenaHasWindows('town_hall'), true);
  assert.equal(arenaHasWindows('detention_classroom'), true);
  assert.equal(arenaHasWindows('shopping_centre'), true);
  assert.equal(arenaHasWindows('warm_room'), true);
  assert.equal(arenaHasWindows('school_hallway'), false);
});

test('outdoor arenas preserve weather and map rain/storm/sandstorm to subtle weather audio beds', () => {
  const outdoorArenas = ALL_ARENA_THEMES.filter((t) => !isIndoorArena(t));
  for (const arena of outdoorArenas) {
    assert.equal(
      resolveArenaAtmosphere({ arenaTheme: arena, timeOfDay: 'dusk', weather: 'rain' })
        .weatherAudioBed,
      'rain'
    );
    assert.equal(
      resolveArenaAtmosphere({ arenaTheme: arena, timeOfDay: 'night', weather: 'storm' })
        .weatherAudioBed,
      'storm'
    );
    assert.equal(
      resolveArenaAtmosphere({ arenaTheme: arena, timeOfDay: 'day', weather: 'sandstorm' })
        .weatherAudioBed,
      'wind'
    );
    assert.equal(
      resolveArenaAtmosphere({ arenaTheme: arena, timeOfDay: 'morning', weather: 'clear' })
        .weatherAudioBed,
      'none'
    );
    assert.equal(
      resolveArenaAtmosphere({ arenaTheme: arena, timeOfDay: 'morning', weather: 'fog' })
        .weatherAudioBed,
      'none'
    );
  }
});

test('open-world clock & weather sync directly into Story fights and Boss Rematches', () => {
  // Time-of-day mapping from worldMinutes
  assert.equal(mapWorldMinutesToArenaTime(7 * 60), 'morning');
  assert.equal(mapWorldMinutesToArenaTime(14 * 60), 'day');
  assert.equal(mapWorldMinutesToArenaTime(18 * 60 + 30), 'dusk');
  assert.equal(mapWorldMinutesToArenaTime(22 * 60 + 15), 'night');

  // Fresh campaign Day 1 morning defaults to crisp clear
  assert.equal(deriveOpenWorldWeather(1, 9 * 60, 'neighbourhood_street'), 'clear');

  // Explicit world weather passes straight through for outdoor Story arenas
  const outdoorSync = resolveExplorationCombatAtmosphere({
    worldMinutes: 18 * 60 + 45, // Dusk
    worldDay: 2,
    areaId: 'neighbourhood_street',
    arenaTheme: 'neighbourhood_street',
    explicitWorldWeather: 'rain',
  });
  assert.equal(outdoorSync.timeOfDay, 'dusk');
  assert.equal(outdoorSync.effectiveWeather, 'rain');
  assert.equal(outdoorSync.weatherAudioBed, 'rain');

  // Indoor Story arena still syncs Dusk time-of-day for window glow, but suppresses Rain
  const indoorSync = resolveExplorationCombatAtmosphere({
    worldMinutes: 21 * 60 + 30, // Night
    worldDay: 2,
    areaId: 'town_hall',
    arenaTheme: 'town_hall',
    explicitWorldWeather: 'storm',
  });
  assert.equal(indoorSync.timeOfDay, 'night');
  assert.equal(indoorSync.requestedWeather, 'storm');
  assert.equal(indoorSync.effectiveWeather, 'clear');
  assert.equal(indoorSync.weatherAudioBed, 'none');

  // All 6 Post-Game Boss Rematches use registered arenas and sync cleanly
  const rematches = getPostGameBossRematches();
  assert.equal(rematches.length, 6);
  for (const boss of rematches) {
    assert.ok(
      (ALL_ARENA_THEMES as readonly string[]).includes(boss.arenaTheme),
      `boss rematch ${boss.id} arena ${boss.arenaTheme} must be registered`
    );
    const bossAtmo = resolveExplorationCombatAtmosphere({
      worldMinutes: 22 * 60,
      worldDay: 3,
      areaId: 'town_centre',
      arenaTheme: boss.arenaTheme,
      explicitWorldWeather: 'rain',
    });
    assert.equal(bossAtmo.timeOfDay, 'night');
    assert.equal(bossAtmo.effectiveWeather, isIndoorArena(boss.arenaTheme) ? 'clear' : 'rain');
  }
});

test('all 17 Story campaign fights map to their exact location-specific arenas with zero mismatches', () => {
  const fightEntries: Array<{ missionId: string; arenaTheme: string }> = [];

  for (const mission of ALL_STORY_MISSIONS) {
    for (const step of mission.steps) {
      if (step.triggersSpar) {
        fightEntries.push({
          missionId: mission.id,
          arenaTheme: step.triggersSpar.arenaTheme,
        });
      }
    }
  }

  assert.equal(
    fightEntries.length,
    17,
    `expected strictly 17 campaign fights across M1-M30, found ${fightEntries.length}`
  );
  assert.equal(Object.keys(STORY_FIGHT_EXPECTED_ARENAS).length, 17);

  for (const entry of fightEntries) {
    const expected = STORY_FIGHT_EXPECTED_ARENAS[entry.missionId];
    assert.ok(expected, `unexpected fight mission id ${entry.missionId}`);
    assert.equal(
      entry.arenaTheme,
      expected,
      `Story mission ${entry.missionId} should fight in '${expected}', got '${entry.arenaTheme}'`
    );
  }
});

test('open-world exploration areas map to their dedicated combat arenas for quick spars', () => {
  assert.equal(getSparArenaThemeForArea('neighbourhood_street'), 'neighbourhood_street');
  assert.equal(getSparArenaThemeForArea('classroom_detention'), 'detention_classroom');
  assert.equal(getSparArenaThemeForArea('school_grounds'), 'school_grounds');
  assert.equal(getSparArenaThemeForArea('town_hall'), 'town_hall');
  assert.equal(getSparArenaThemeForArea('downtown_shopping_centre'), 'shopping_centre');
  assert.equal(getSparArenaThemeForArea('downtown_rooftops'), 'downtown_rooftops');
  assert.equal(getSparArenaThemeForArea('forest_edge_trail'), 'forest_glade');
  assert.equal(getSparArenaThemeForArea('forest_creek_crossing'), 'forest_glade');
  assert.equal(getSparArenaThemeForArea('forest_deep_woods'), 'forest_glade');
  assert.equal(getSparArenaThemeForArea('forest_hollow_grotto'), 'warm_room');
  assert.equal(getSparArenaThemeForArea('forest_sunlit_glade'), 'forest_glade');
  assert.equal(getSparArenaThemeForArea('forest_pine_ridge'), 'forest_glade');
  assert.equal(getSparArenaThemeForArea('rainbow_mart'), 'shopping_centre');
  assert.equal(getSparArenaThemeForArea('downtown_police_station'), 'town_hall');
  assert.equal(getSparArenaThemeForArea('downtown_hospital_reception'), 'shopping_centre');
  assert.equal(getSparArenaThemeForArea('greens_living_room'), 'warm_room');
  assert.equal(getSparArenaThemeForArea('greens_front_yard'), 'bright_sky');
  assert.equal(getSparArenaThemeForArea('town_centre'), 'town_centre');
  assert.equal(getSparArenaThemeForArea('sandy_desert'), 'sandy_desert');
  assert.equal(getSparArenaThemeForArea('turquoises_lab'), 'turquoises_lab');
  assert.equal(getSparArenaThemeForArea('the_arcade'), 'the_arcade');

  // Exhaustive check: ALL 25 indoor exploration areas must stay indoors in Quick Spars!
  const allAreaIds = Object.keys(EXPLORATION_AREAS) as Array<keyof typeof EXPLORATION_AREAS>;
  const indoorAreaIds = allAreaIds.filter((id) => isIndoorAreaId(id));
  assert.equal(indoorAreaIds.length, 25, 'expected 25 indoor exploration areas');
  for (const indoorId of indoorAreaIds) {
    const sparArena = getSparArenaThemeForArea(indoorId);
    assert.equal(
      isIndoorArena(sparArena),
      true,
      `indoor area '${indoorId}' leaked into outdoor spar arena '${sparArena}'`
    );
  }
});

test('Versus/Lab preference resolver, UI option lists, and CombatAudioEngine weather bed behave safely', () => {
  assert.equal(ARENA_TIME_OPTIONS[0].id, 'auto');
  assert.equal(ARENA_WEATHER_OPTIONS[0].id, 'auto');

  const autoRes = resolveMatchAtmosphereFromPreferences({
    arenaTheme: 'forest_glade',
    timePreference: 'auto',
    weatherPreference: 'auto',
  });
  assert.equal(autoRes.arenaTimeOfDay, 'day');
  assert.equal(autoRes.arenaWeather, 'clear');

  const customRes = resolveMatchAtmosphereFromPreferences({
    arenaTheme: 'downtown_rooftops',
    timePreference: 'night',
    weatherPreference: 'storm',
  });
  assert.equal(customRes.arenaTimeOfDay, 'night');
  assert.equal(customRes.arenaWeather, 'storm');

  // Headless audio engine safety (zero crashes when AudioContext is absent)
  const audio = new CombatAudioEngine();
  audio.setWeatherAmbience('rain');
  assert.equal(audio.getWeatherAmbience(), 'none');
  audio.setMuted(true);
  audio.setWeatherAmbience('storm');
  assert.equal(audio.getWeatherAmbience(), 'none');
  audio.stopSoundscape();
});

test('arenaWeatherRenderer and explorationWeatherRenderer strictly obey lineless rendering', () => {
  for (const rel of [
    'src/engine/arenaWeatherRenderer.ts',
    'src/exploration/explorationWeatherRenderer.ts',
  ]) {
    const src = readFileSync(resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      /\.stroke(?:Rect)?\s*\(/.test(src),
      false,
      `${rel} must remain strictly lineless (zero .stroke() or .strokeRect())`
    );
  }
});

test('Free Roam weather resolution, dawn/golden-hour alignment, save sanitization, Boss Rematch canonical areas, and window weather lighting work cleanly', () => {
  // Aligned Dawn (05:30-07:29) and Golden Hour (16:15-18:59) transitions
  assert.equal(mapWorldMinutesToArenaTime(5 * 60 + 29), 'night');
  assert.equal(mapWorldMinutesToArenaTime(5 * 60 + 30), 'morning');
  assert.equal(mapWorldMinutesToArenaTime(11 * 60 + 59), 'morning');
  assert.equal(mapWorldMinutesToArenaTime(12 * 60), 'day');
  assert.equal(mapWorldMinutesToArenaTime(16 * 60 + 14), 'day');
  assert.equal(mapWorldMinutesToArenaTime(16 * 60 + 15), 'dusk');
  assert.equal(mapWorldMinutesToArenaTime(20 * 60 + 59), 'dusk');
  assert.equal(mapWorldMinutesToArenaTime(21 * 60), 'night');

  // Indoor Free Roam areas suppress precipitation & outdoor audio even during manual storm
  const allAreaIds = Object.keys(EXPLORATION_AREAS) as Array<keyof typeof EXPLORATION_AREAS>;
  for (const areaId of allAreaIds) {
    const snap = resolveExplorationWeather({
      worldDay: 2,
      worldMinutes: 19 * 60,
      areaId,
      explicitWorldWeather: 'storm',
    });
    if (isIndoorAreaId(areaId)) {
      assert.equal(snap.isOutdoor, false);
      assert.equal(snap.effectiveWeather, 'clear');
      assert.equal(snap.outdoorWeather, 'storm');
      assert.equal(snap.weatherAudioBed, 'none');
    } else {
      assert.equal(snap.isOutdoor, true);
      assert.equal(snap.effectiveWeather, 'storm');
      assert.equal(snap.weatherAudioBed, 'storm');
    }
    assert.ok(snap.nextWeatherClockLabel.includes(':'));
  }

  // Boss Rematch canonical area prevents desert sandstorm from leaking into rooftop/town boss fights
  for (const boss of getPostGameBossRematches()) {
    const canonicalArea = getCanonicalAreaIdForArenaTheme(boss.arenaTheme);
    assert.ok(
      Object.prototype.hasOwnProperty.call(EXPLORATION_AREAS, canonicalArea),
      `canonical area '${canonicalArea}' for boss '${boss.id}' must exist`
    );
    if (boss.arenaTheme !== 'sandy_desert') {
      assert.notEqual(canonicalArea, 'sandy_desert');
    }
  }

  // Save sanitization preserves valid worldWeather and ignores invalid/missing values
  assert.equal(isValidArenaWeather('storm'), true);
  assert.equal(isValidArenaWeather('tornado'), false);
  const v1Migrated = sanitizeExplorationSaveData({ pounds: 120 });
  assert.equal(v1Migrated.worldWeather, null);
  const savedStorm = sanitizeExplorationSaveData({ worldWeather: 'storm' });
  assert.equal(savedStorm.worldWeather, 'storm');
  const savedInvalid = sanitizeExplorationSaveData({
    worldWeather: 'blizzard' as unknown as ArenaWeather,
  });
  assert.equal(savedInvalid.worldWeather, null);

  // Window lighting responds to weather (hides sun & boosts lamps during daytime storm)
  const clearNoon = getWindowLightingSpec(13 * 60, 'clear');
  const stormNoon = getWindowLightingSpec(13 * 60, 'storm');
  assert.equal(clearNoon.showSun, true);
  assert.equal(stormNoon.showSun, false);
  assert.ok(
    stormNoon.lampGlowAlpha > clearNoon.lampGlowAlpha,
    'stormy afternoon should turn on streetlamp glow'
  );
  assert.ok(
    stormNoon.exteriorWarmAlpha > clearNoon.exteriorWarmAlpha,
    'stormy afternoon should warm exterior building windows'
  );
});

test('Tier 3: Desert Stargazing stays clear by default at night and triggers cloud-cover quips on manual override', () => {
  const stargazeNightHours = [20 * 60, 21 * 60 + 30, 23 * 60 + 45, 0, 2 * 60 + 15, 5 * 60 + 29];
  for (let day = 1; day <= 14; day += 1) {
    for (const mins of stargazeNightHours) {
      assert.equal(
        deriveOpenWorldWeather(day, mins, 'sandy_desert'),
        'clear',
        `sandy_desert must default to clear during night Stargazing (day ${day}, min ${mins})`
      );
    }
  }

  // Manual weather override still overrides Stargazing cleanly
  const overridden = resolveExplorationWeather({
    worldDay: 3,
    worldMinutes: 22 * 60,
    areaId: 'sandy_desert',
    explicitWorldWeather: 'storm',
  });
  assert.equal(overridden.effectiveWeather, 'storm');
  assert.equal(overridden.isOverridden, true);

  const stargazeEvent = DYNAMIC_EVENT_BY_ID.evt_desert_stargaze;
  assert.ok(stargazeEvent, 'evt_desert_stargaze must exist');

  const clearDialogue = buildDynamicEventDialogue(stargazeEvent, 'green', 0, 'clear');
  assert.equal(clearDialogue.npcRole, stargazeEvent.subtitle);

  const stormDialogue = buildDynamicEventDialogue(stargazeEvent, 'red', 0, 'sandstorm');
  assert.equal(stormDialogue.npcRole, 'Sandy Desert · Cloud-Cover Check');
  assert.match(stormDialogue.lines[0].text.toLowerCase(), /sand/);
  assert.match(stormDialogue.lines[1].text.toLowerCase(), /sandstorm/);

  const blackStorm = buildDynamicEventDialogue(stargazeEvent, 'black', 0, 'storm');
  assert.match(blackStorm.lines[1].text.toLowerCase(), /womp womp/);
});

test('Tier 3: Weather-aware ambient banter and direct NPC barks stay in character and respect weather gates', () => {
  // Weather-specific ambient scripts are selected in matching weather
  const greenBlueRain = selectAmbientConversationScript(
    'green',
    'blue',
    'neighbourhood_street',
    'afternoon',
    [],
    0,
    'rain'
  );
  assert.equal(greenBlueRain?.id, 'amb_green_blue_rain_mud');

  const orangeBlackRain = selectAmbientConversationScript(
    'orange',
    'black',
    'neighbourhood_street',
    'afternoon',
    [],
    0,
    'rain'
  );
  assert.equal(orangeBlackRain?.id, 'amb_orange_black_puddles');

  const blueBlackStorm = selectAmbientConversationScript(
    'blue',
    'black',
    'neighbourhood_street',
    'evening',
    [],
    0,
    'storm'
  );
  assert.equal(blueBlackStorm?.id, 'amb_blue_black_thunder');

  const silverGreenRain = selectAmbientConversationScript(
    'silver',
    'green',
    'town_centre',
    'afternoon',
    [],
    0,
    'rain'
  );
  assert.equal(silverGreenRain?.id, 'amb_silver_green_rain_waffles');

  const redWhiteSand = selectAmbientConversationScript(
    'red',
    'white',
    'sandy_desert',
    'afternoon',
    [],
    0,
    'sandstorm'
  );
  assert.equal(redWhiteSand?.id, 'amb_red_white_sandstorm');

  // Clear weather strictly excludes weather-gated scripts
  for (let seed = 0; seed < 8; seed += 1) {
    const clearScript = selectAmbientConversationScript(
      'green',
      'blue',
      'neighbourhood_street',
      'afternoon',
      [],
      seed,
      'clear'
    );
    assert.ok(
      !clearScript?.weathers || clearScript.weathers.length === 0,
      'weather-gated scripts must never trigger during clear weather'
    );
  }

  // Direct E-to-talk weather barks
  assert.match(
    resolveWeatherNpcDialogue('green', 'blue', 'rain')?.[0].text.toLowerCase() ?? '',
    /mud|wet/
  );
  assert.match(
    resolveWeatherNpcDialogue('blue', 'green', 'storm')?.[0].text.toLowerCase() ?? '',
    /guidelines|thunder/
  );
  assert.match(
    resolveWeatherNpcDialogue('orange', 'green', 'rain')?.[0].text.toLowerCase() ?? '',
    /puddle|splash/
  );
  assert.match(
    resolveWeatherNpcDialogue('black', 'green', 'rain')?.[0].text.toLowerCase() ?? '',
    /womp womp/
  );
  assert.match(
    resolveWeatherNpcDialogue('silver', 'green', 'rain')?.[0].text ?? '',
    /£54\.99/
  );
  assert.match(
    resolveWeatherNpcDialogue('red', 'green', 'sandstorm')?.[0].text.toLowerCase() ?? '',
    /sandstorm/
  );

  // resolveNpcDialogueLines delivers weather bark on even press and preserves normal dialogue on odd press
  const rainTalk0 = resolveNpcDialogueLines('silver', 'green', 'town_centre', 0, 'rain');
  const rainTalk1 = resolveNpcDialogueLines('silver', 'green', 'town_centre', 1, 'rain');
  assert.match(rainTalk0[0].text, /£54\.99/);
  assert.notEqual(rainTalk0[0].text, rainTalk1[0].text);
});

test('Tier 3: Weather crossfade transitions smoothly over 2.5s outdoors and snaps clean indoors', () => {
  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  state.frameCount = 10; // simulate live play past initial frame
  setExplorationWorldWeatherOverride(state, 'clear');
  // Settle initial clear state (clear emits zero redundant weather layers)
  for (let i = 0; i < WEATHER_CROSSFADE_FRAMES + 5; i += 1) {
    stepExplorationWeatherTransition(state);
  }
  const settledClear = getExplorationWeatherBlend(state);
  assert.equal(settledClear.isOutdoor, true);
  assert.deepEqual(settledClear.layers, []);

  // Trigger smooth fade-in: clear -> storm
  setExplorationWorldWeatherOverride(state, 'storm');
  stepExplorationWeatherTransition(state);
  assert.equal(state.weatherVisual?.fromWeather, 'clear');
  assert.equal(state.weatherVisual?.toWeather, 'storm');
  assert.ok((state.weatherVisual?.progress ?? 1) < 0.05);

  // Mid fade-in should have partial storm alpha between 0.35 and 0.65
  for (let i = 0; i < Math.floor(WEATHER_CROSSFADE_FRAMES / 2); i += 1) {
    stepExplorationWeatherTransition(state);
  }
  const midFadeIn = getExplorationWeatherBlend(state);
  assert.equal(midFadeIn.isOutdoor, true);
  assert.equal(midFadeIn.layers.length, 1);
  assert.equal(midFadeIn.layers[0].weather, 'storm');
  assert.ok(midFadeIn.layers[0].alpha > 0.35 && midFadeIn.layers[0].alpha < 0.65);

  // Completing crossfade settles cleanly to storm at alpha 1
  for (let i = 0; i < WEATHER_CROSSFADE_FRAMES; i += 1) {
    stepExplorationWeatherTransition(state);
  }
  const settledStorm = getExplorationWeatherBlend(state);
  assert.deepEqual(settledStorm.layers, [{ weather: 'storm', alpha: 1 }]);

  // Trigger 2-layer crossfade: storm -> fog
  setExplorationWorldWeatherOverride(state, 'fog');
  for (let i = 0; i < Math.floor(WEATHER_CROSSFADE_FRAMES / 2); i += 1) {
    stepExplorationWeatherTransition(state);
  }
  const midCrossfade = getExplorationWeatherBlend(state);
  assert.equal(midCrossfade.layers.length, 2, 'storm -> fog mid-fade should blend both active layers');
  const alphaSum = midCrossfade.layers.reduce((sum, l) => sum + l.alpha, 0);
  assert.ok(Math.abs(alphaSum - 1) < 0.02, 'blended layer alphas should sum cleanly to ~1');

  // Settle back to storm for doorway check
  setExplorationWorldWeatherOverride(state, 'storm');
  for (let i = 0; i < WEATHER_CROSSFADE_FRAMES + 5; i += 1) {
    stepExplorationWeatherTransition(state);
  }

  // Stepping indoors immediately suppresses all outdoor layers (zero leaks!)
  applyAreaSwap(state, 'greens_living_room', { x: 400, y: 0, facing: 1 }, 1280, 720);
  const indoorBlend = getExplorationWeatherBlend(state);
  assert.equal(indoorBlend.isOutdoor, false);
  assert.equal(indoorBlend.layers.length, 0);

  // Stepping back outdoors from indoors starts a smooth fade-in from clear -> storm
  applyAreaSwap(state, 'neighbourhood_street', { x: 400, y: 0, facing: 1 }, 1280, 720);
  assert.equal(state.weatherVisual?.fromWeather, 'clear');
  assert.equal(state.weatherVisual?.toWeather, 'storm');
  assert.equal(state.weatherVisual?.progress, 0);
});

test('Tier 3: Indoor drawDaylightWindow renders strictly lineless animated raindrop streaks during rain/storm', () => {
  const createMockCtx = () => {
    const calls: Array<{ op: string; args: number[] }> = [];
    const ctx = {
      fillStyle: '',
      globalAlpha: 1,
      save() {},
      restore() {},
      beginPath() {},
      closePath() {},
      clip() {},
      rect() {},
      roundRect() {},
      fill() {
        calls.push({ op: 'fill', args: [] });
      },
      fillRect(x: number, y: number, w: number, h: number) {
        calls.push({ op: 'fillRect', args: [x, y, w, h] });
      },
      moveTo(x: number, y: number) {
        calls.push({ op: 'moveTo', args: [x, y] });
      },
      lineTo(x: number, y: number) {
        calls.push({ op: 'lineTo', args: [x, y] });
      },
      arc(x: number, y: number, r: number) {
        calls.push({ op: 'arc', args: [x, y, r] });
      },
      ellipse(x: number, y: number, rx: number, ry: number) {
        calls.push({ op: 'ellipse', args: [x, y, rx, ry] });
      },
      stroke() {
        calls.push({ op: 'stroke', args: [] });
      },
      strokeRect() {
        calls.push({ op: 'strokeRect', args: [] });
      },
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
  };

  const clearRec = createMockCtx();
  drawDaylightWindow(clearRec.ctx, 200, 120, 180, 110, 'day', 18 * 60, 'clear', 0);

  const stormFrame0 = createMockCtx();
  drawDaylightWindow(stormFrame0.ctx, 200, 120, 180, 110, 'day', 18 * 60, 'storm', 0);

  const stormFrame24 = createMockCtx();
  drawDaylightWindow(stormFrame24.ctx, 200, 120, 180, 110, 'day', 18 * 60, 'storm', 24);

  // Zero strokes in any weather state
  for (const rec of [clearRec, stormFrame0, stormFrame24]) {
    assert.equal(
      rec.calls.filter((c) => c.op === 'stroke' || c.op === 'strokeRect').length,
      0,
      'drawDaylightWindow must remain strictly lineless'
    );
  }

  // Storm adds raindrop streaks (moveTo/lineTo/ellipse calls) compared to clear
  const clearMoves = clearRec.calls.filter((c) => c.op === 'moveTo').length;
  const stormMoves0 = stormFrame0.calls.filter((c) => c.op === 'moveTo');
  const stormMoves24 = stormFrame24.calls.filter((c) => c.op === 'moveTo');
  assert.equal(clearMoves, 0, 'clear weather should not draw raindrop streaks on indoor glass');
  assert.ok(stormMoves0.length >= 5, 'storm should draw animated raindrop streaks on indoor glass');
  assert.notDeepEqual(
    stormMoves0.map((c) => c.args),
    stormMoves24.map((c) => c.args),
    'raindrop positions must animate downward as frameCount advances'
  );
});


