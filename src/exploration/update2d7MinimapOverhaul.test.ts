import test from 'node:test';
import assert from 'node:assert/strict';
import { EXPLORATION_AREAS } from './areas';
import { createExplorationState } from './engine';
import {
  collectMinimapAreaGeometry,
  computeMinimapNavigationState,
  sampleAreaFloorY,
} from './minimapNavigation';
import {
  classifyMinimapCollider,
  computeMinimapVerticalBounds,
  computeMinimapWindowBounds,
  formatMinimapExitShortLabel,
  getMinimapThemePalette,
  isIndoorAreaId,
  MINIMAP_CSS_HEIGHT,
  MINIMAP_CSS_WIDTH,
  MINIMAP_ZOOM_WINDOW_WIDTH,
  renderExplorationMinimap,
  resolveMinimapEnvironmentKind,
} from './minimapRenderer';
import type { AreaId } from './types';

function createMockCanvasContext() {
  const calls: string[] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    lineDashOffset: 0,
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    clearRect: () => calls.push('clearRect'),
    createLinearGradient: () => gradient,
    fillRect: () => calls.push('fillRect'),
    strokeRect: () => calls.push('strokeRect'),
    beginPath: () => calls.push('beginPath'),
    closePath: () => calls.push('closePath'),
    moveTo: () => calls.push('moveTo'),
    lineTo: () => calls.push('lineTo'),
    quadraticCurveTo: () => calls.push('quadraticCurveTo'),
    arc: () => calls.push('arc'),
    ellipse: () => calls.push('ellipse'),
    roundRect: () => calls.push('roundRect'),
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    translate: () => calls.push('translate'),
    rotate: () => calls.push('rotate'),
    setLineDash: () => calls.push('setLineDash'),
    measureText: (text: string) => ({ width: text.length * 5 }),
    fillText: (text: string) => calls.push(`fillText:${text}`),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

test('Update 2D.7: accurate indoor/outdoor classification across all 40 areas', () => {
  const expectedIndoor: AreaId[] = [
    'greens_living_room',
    'greens_house_upstairs',
    'greens_house_third_floor',
    'greens_basement',
    'greens_garage',
    'bedroom_green',
    'bedroom_blue',
    'school_hallway',
    'classroom_year10',
    'rainbow_mart',
    'the_arcade',
    'town_hall',
    'turquoises_lab',
    'downtown_shopping_centre',
    'downtown_police_station',
    'downtown_hospital_reception',
    'forest_hollow_grotto',
  ];
  for (const id of expectedIndoor) {
    assert.equal(isIndoorAreaId(id), true, `Expected ${id} to be classified indoors`);
  }

  const expectedOutdoor: AreaId[] = [
    'greens_front_yard',
    'greens_back_garden',
    'neighbourhood_street',
    'school_grounds',
    'town_centre',
    'sandy_desert',
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_sunlit_glade',
    'forest_pine_ridge',
    'downtown_civic_boulevard',
    'downtown_hospital_grounds',
    'downtown_market_lane',
    'downtown_rooftops',
  ];
  for (const id of expectedOutdoor) {
    assert.equal(isIndoorAreaId(id), false, `Expected ${id} to be classified outdoors`);
  }
});

test('Update 2D.7: all 7 requested environments resolve to tailored distinct palettes', () => {
  assert.equal(resolveMinimapEnvironmentKind('greens_living_room'), 'greens_house');
  assert.equal(resolveMinimapEnvironmentKind('bedroom_blue'), 'greens_house');
  assert.equal(resolveMinimapEnvironmentKind('town_centre'), 'town_centre');
  assert.equal(resolveMinimapEnvironmentKind('school_grounds'), 'school');
  assert.equal(resolveMinimapEnvironmentKind('downtown_hospital_grounds'), 'hospital');
  assert.equal(resolveMinimapEnvironmentKind('forest_creek_crossing'), 'forest');
  assert.equal(resolveMinimapEnvironmentKind('downtown_civic_boulevard'), 'downtown');
  assert.equal(resolveMinimapEnvironmentKind('sandy_desert'), 'desert_lab');
  assert.equal(resolveMinimapEnvironmentKind('turquoises_lab'), 'desert_lab');

  // Indoor vs outdoor visual differentiation within shared biome families
  const desertOut = getMinimapThemePalette('sandy_desert');
  const labIn = getMinimapThemePalette('turquoises_lab');
  assert.equal(desertOut.indoors, false);
  assert.equal(labIn.indoors, true);
  assert.notEqual(desertOut.bgTop, labIn.bgTop);

  const creekOut = getMinimapThemePalette('forest_creek_crossing');
  const grottoIn = getMinimapThemePalette('forest_hollow_grotto');
  assert.equal(creekOut.indoors, false);
  assert.equal(grottoIn.indoors, true);
  assert.notEqual(creekOut.bgTop, grottoIn.bgTop);

  // Every registered area produces a complete valid palette
  for (const areaId of Object.keys(EXPLORATION_AREAS) as AreaId[]) {
    const pal = getMinimapThemePalette(areaId);
    assert.ok(pal.bgTop && pal.groundFill && pal.groundStroke && pal.wallFill);
  }
});

test('Update 2D.7: real collider classification distinguishes walls, arches, stairs, canopies, rocks, and furniture', () => {
  const livingRoom = EXPLORATION_AREAS.greens_living_room;
  const byLabel = (sub: string) => {
    const found = livingRoom.solids.find((s) => s.label?.includes(sub));
    assert.ok(found, `Missing solid matching ${sub}`);
    return classifyMinimapCollider(found, livingRoom);
  };

  assert.equal(byLabel('Left Living Room Wall'), 'boundary_wall');
  assert.equal(byLabel('Archway Header'), 'arch_header');
  assert.equal(byLabel('Stair Step 1'), 'stair');
  assert.equal(byLabel('Living Room Sofa Seat'), 'furniture_prop');
  assert.equal(byLabel('Wooden Chess Table'), 'furniture_prop');

  const forestTrail = EXPLORATION_AREAS.forest_edge_trail;
  const bough = forestTrail.solids.find((s) => s.label?.includes('Bough'));
  assert.ok(bough);
  assert.equal(classifyMinimapCollider(bough, forestTrail), 'natural_rock_bough');

  const townCentre = EXPLORATION_AREAS.town_centre;
  const awning = townCentre.solids.find((s) => s.label?.includes('Awning'));
  assert.ok(awning);
  assert.equal(classifyMinimapCollider(awning, townCentre), 'structure_roof');
});

test('Update 2D.7: vertical framing excludes tall edge boundary walls so indoor rooms stay well-proportioned', () => {
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  // Stand near left wall (Left Living Room Wall starts at y = -520)
  state.player.x = 120;
  const nav = computeMinimapNavigationState(state);
  const geom = collectMinimapAreaGeometry(state, nav.targetExitId);
  const { windowWidth, minWorldX, maxWorldX } = computeMinimapWindowBounds(
    state.area.worldWidth,
    state.player.x,
    'close',
    state.player.avatarId
  );

  const terrainSamples = Array.from({ length: 12 }, (_, i) => {
    const wx = minWorldX + (windowWidth * i) / 11;
    return { x: wx, y: sampleAreaFloorY(state.area, wx) };
  });

  const bounds = computeMinimapVerticalBounds(
    state.area,
    geom,
    nav,
    state.player.y,
    minWorldX,
    maxWorldX,
    terrainSamples
  );

  // Previously minWorldY collapsed to -556 (worldSpanY ~ 600); now stays tightly framed!
  assert.ok(
    bounds.minWorldY > -300,
    `Expected compact indoor vertical framing (got minWorldY=${bounds.minWorldY})`
  );
  assert.ok(
    bounds.worldSpanY <= 340,
    `Expected well-proportioned indoor span (got worldSpanY=${bounds.worldSpanY})`
  );
});

test('Update 2D.7: renderExplorationMinimap renders cleanly across all 7 environments, zoom modes, and active Wayfinder routes', () => {
  const representativeAreas: AreaId[] = [
    'greens_living_room',
    'bedroom_green',
    'town_centre',
    'school_grounds',
    'school_hallway',
    'downtown_hospital_grounds',
    'downtown_hospital_reception',
    'forest_creek_crossing',
    'forest_hollow_grotto',
    'downtown_shopping_centre',
    'downtown_civic_boulevard',
    'downtown_rooftops',
    'sandy_desert',
    'turquoises_lab',
  ];

  for (const areaId of representativeAreas) {
    const state = createExplorationState(areaId, 1280, 720, 'green');
    state.discoveredAreaIds = Array.from(
      new Set([...state.discoveredAreaIds, 'greens_living_room', 'town_centre'])
    );
    // Activate a real Wayfinder destination
    state.activeDestinationLocationId =
      areaId === 'town_centre' ? 'loc_greens_house' : 'loc_town_centre';

    for (const zoom of ['close', 'wide'] as const) {
      const { ctx, calls } = createMockCanvasContext();
      assert.doesNotThrow(() => {
        renderExplorationMinimap(ctx, state, MINIMAP_CSS_WIDTH, MINIMAP_CSS_HEIGHT, zoom);
      });
      assert.ok(
        calls.length > 40,
        `Expected rich canvas draw calls in ${areaId} (${zoom}), got ${calls.length}`
      );
      assert.ok(calls.includes('clearRect'));
      assert.ok(calls.includes('arc'));
    }
  }

  // White Tactical Eye perk compatibility check
  const whiteState = createExplorationState('forest_creek_crossing', 1280, 720, 'white');
  const { ctx, calls } = createMockCanvasContext();
  assert.doesNotThrow(() => {
    renderExplorationMinimap(ctx, whiteState, MINIMAP_CSS_WIDTH, MINIMAP_CSS_HEIGHT, 'wide');
  });
  assert.ok(calls.length > 40);
});

test('Update 2D.7: existing Wayfinder, zoom window, and exit short-label contracts are preserved', () => {
  assert.equal(MINIMAP_ZOOM_WINDOW_WIDTH.close, 1340);
  assert.equal(MINIMAP_ZOOM_WINDOW_WIDTH.wide, 2450);
  assert.equal(formatMinimapExitShortLabel('Return to Town Centre', 'town_centre'), 'Town Ctr');
  assert.equal(
    formatMinimapExitShortLabel('Enter Shopping Centre', 'downtown_shopping_centre'),
    'Shopping'
  );

  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  state.discoveredAreaIds = Array.from(
    new Set([...state.discoveredAreaIds, 'greens_living_room', 'town_centre'])
  );
  state.activeDestinationLocationId = 'loc_town_centre';
  const nav = computeMinimapNavigationState(state);
  assert.equal(nav.summary?.status, 'routing');
  assert.ok(nav.waypoints.length >= 2);
});
