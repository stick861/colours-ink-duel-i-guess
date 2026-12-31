import { EXPLORATION_AREAS } from './areas';
import type {
  AreaDefinition,
  AreaId,
  ExplorationState,
  MinimapNavigationSummary,
  SolidCollider,
} from './types';
import {
  collectAreaColliderBundle,
  computeLiveWayfinderRoute,
  findInAreaWayfinderPath,
  resolveActiveWayfinderTarget,
  resolveWayfinderTransitionPoint,
  sampleWayfinderFloorY,
  type WayfinderWaypoint,
} from './wayfinder';
import {
  collectBlockedPassagesForArea,
  collectPhysicalAreaEdges,
  getAreaShortLabel,
  isWorldMapLocationDiscovered,
  type PhysicalAreaTransitionEdge,
  WORLD_MAP_LOCATION_BY_ID,
} from './worldMap';

// =============================================================================
// UPDATE 2B.1 & 2D.4 — MINIMAP NAVIGATION & WAYFINDER INTEGRATION
// Delegates route calculation and in-area surface pathing to the two-layer
// Wayfinder routing engine (`src/exploration/wayfinder.ts`) while preserving
// full backward compatibility for existing minimap rendering & test exports.
// =============================================================================

export interface MinimapPoint {
  x: number;
  y: number;
}

export interface MinimapExitMarker {
  id: string;
  label: string;
  toAreaId: AreaId | null;
  x: number;
  y: number;
  accessible: boolean;
  isRouteTarget: boolean;
}

export interface MinimapLandmarkMarker {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface MinimapNavigationComputed {
  summary: MinimapNavigationSummary | null;
  targetPoint: MinimapPoint | null;
  targetExitId: string | null;
  waypoints: WayfinderWaypoint[];
  nextWaypoint: WayfinderWaypoint | null;
  usedShortcutKeys: string[];
}

export interface MinimapAreaGeometry {
  accessibleExits: MinimapExitMarker[];
  blockedExits: MinimapExitMarker[];
  landmarks: MinimapLandmarkMarker[];
  activeColliders: SolidCollider[];
}

/**
 * Self-contained terrain ground height sampler matching engine.getFloorYAt
 * without creating circular module dependencies.
 */
export function sampleAreaFloorY(area: AreaDefinition, x: number): number {
  return sampleWayfinderFloorY(area, x);
}

/**
 * Resolves the world-space (x, y) point of a physical area transition step
 * inside `area` (handling both ground exits and elevated platform doors).
 */
export function resolveTransitionPoint(
  area: AreaDefinition,
  edge: Pick<PhysicalAreaTransitionEdge, 'sourceId' | 'sourceKind'> & { x?: number }
): MinimapPoint {
  return resolveWayfinderTransitionPoint(area, edge);
}

/**
 * Computes a physics-validated, terrain- and platform-aware sequence of world-space
 * waypoints from the player's current position to `target` inside `area`.
 * Returns an empty array when the destination is unreachable (never fakes a straight
 * line through solid walls or impossible jumps).
 */
export function buildInAreaWaypoints(
  area: AreaDefinition,
  playerX: number,
  playerY: number,
  targetX: number,
  targetY: number,
  colliders: readonly SolidCollider[] = area.solids
): WayfinderWaypoint[] {
  const res = findInAreaWayfinderPath(area, playerX, playerY, targetX, targetY, {
    colliders,
  });
  return res.reachable ? res.waypoints : [];
}

function getBrokenSetPiecesCacheKey(
  broken?: Readonly<Record<string, boolean>>
): string {
  if (!broken) return '';
  let key = '';
  for (const k in broken) {
    if (broken[k]) {
      key += key ? `|${k}` : k;
    }
  }
  return key;
}

const areaEdgesCache = new Map<
  string,
  {
    edges: ReturnType<typeof collectPhysicalAreaEdges>;
    blocked: ReturnType<typeof collectBlockedPassagesForArea>;
  }
>();

function getCachedAreaPassageMetadata(
  areaId: AreaId,
  persistedBrokenSetPieces: Readonly<Record<string, boolean>>
) {
  const brokenKey = getBrokenSetPiecesCacheKey(persistedBrokenSetPieces);
  const cacheKey = `${areaId}::${brokenKey}`;
  const hit = areaEdgesCache.get(cacheKey);
  if (hit) return hit;
  const opts = { persistedBrokenSetPieces };
  const entry = {
    edges: collectPhysicalAreaEdges(areaId, opts),
    blocked: collectBlockedPassagesForArea(areaId, opts),
  };
  if (areaEdgesCache.size > 64) areaEdgesCache.clear();
  areaEdgesCache.set(cacheKey, entry);
  return entry;
}

interface MinimapNavCacheEntry {
  key: string;
  result: MinimapNavigationComputed;
}

const minimapNavStateCache = new WeakMap<ExplorationState, MinimapNavCacheEntry>();

function buildLiveSetPieceStateSignature(state: ExplorationState): string {
  const pieces = state.setPieces;
  if (!pieces || pieces.length === 0) return '';
  let sig = '';
  for (let i = 0; i < pieces.length; i += 1) {
    const sp = pieces[i];
    const isActive = sp.relayStatus === 'active';
    if (sp.broken || isActive) {
      sig += `${i}:${sp.broken ? 1 : 0}${isActive ? 1 : 0};`;
    }
  }
  return sig;
}

function buildWayfinderTargetSignature(state: ExplorationState): string {
  const t = state.activeWayfinderTarget;
  if (t) {
    if (t.kind === 'point') {
      return `pt:${t.locationId}:${t.areaId}:${Math.round(t.x)},${Math.round(t.y)}:${t.label}`;
    }
    if (t.kind === 'area') {
      return `area:${t.locationId}:${t.areaId}`;
    }
    return `loc:${t.locationId}`;
  }
  return state.activeDestinationLocationId
    ? `dest:${state.activeDestinationLocationId}`
    : '';
}

function buildMinimapNavCacheKey(state: ExplorationState): string {
  const targetKey = buildWayfinderTargetSignature(state);
  if (!targetKey) return 'none';
  const brokenKey = getBrokenSetPiecesCacheKey(state.persistedBrokenSetPieces);
  const relayKey = getBrokenSetPiecesCacheKey(state.persistedRelayStates);
  const liveKey = buildLiveSetPieceStateSignature(state);
  const discLen = state.discoveredAreaIds.length;
  const discLast = discLen > 0 ? state.discoveredAreaIds[discLen - 1] : '';
  return `${state.areaId}|${Math.round(state.player.x)},${Math.round(state.player.y)}|${targetKey}|${discLen}:${discLast}|${brokenKey}|${relayKey}|${liveKey}`;
}

const EMPTY_MINIMAP_NAV_RESULT: MinimapNavigationComputed = Object.freeze({
  summary: null,
  targetPoint: null,
  targetExitId: null,
  waypoints: [],
  nextWaypoint: null,
  usedShortcutKeys: [],
}) as MinimapNavigationComputed;

/**
 * Computes full live minimap & in-world Wayfinder navigation state for the
 * active destination (location, specific sub-area, or same-area point),
 * strictly honoring live open physical connections, platform geometry,
 * destructible barricades, and toggled relay bridges.
 */
export function computeMinimapNavigationState(
  state: ExplorationState
): MinimapNavigationComputed {
  const cacheKey = buildMinimapNavCacheKey(state);
  if (cacheKey === 'none') {
    return EMPTY_MINIMAP_NAV_RESULT;
  }
  const cached = minimapNavStateCache.get(state);
  if (cached && cached.key === cacheKey) {
    return cached.result;
  }

  const computed = computeMinimapNavigationStateUncached(state);
  minimapNavStateCache.set(state, { key: cacheKey, result: computed });
  return computed;
}

function computeMinimapNavigationStateUncached(
  state: ExplorationState
): MinimapNavigationComputed {
  const target = resolveActiveWayfinderTarget(state);
  if (!target) {
    return EMPTY_MINIMAP_NAV_RESULT;
  }

  const destDef = WORLD_MAP_LOCATION_BY_ID[target.locationId];
  if (!destDef) {
    return EMPTY_MINIMAP_NAV_RESULT;
  }

  // Never route to an undiscovered location or undiscovered sub-area
  const locationDiscovered = isWorldMapLocationDiscovered(
    target.locationId,
    state.discoveredAreaIds,
    state.areaId
  );
  const targetAreaDiscovered =
    target.kind === 'location'
      ? locationDiscovered
      : state.areaId === target.areaId ||
        state.discoveredAreaIds.includes(target.areaId);

  if (!locationDiscovered || !targetAreaDiscovered) {
    return {
      summary: null,
      targetPoint: null,
      targetExitId: null,
      waypoints: [],
      nextWaypoint: null,
      usedShortcutKeys: [],
    };
  }

  const destinationName =
    target.kind === 'point'
      ? target.label
      : target.kind === 'area'
        ? EXPLORATION_AREAS[target.areaId]?.name ?? destDef.name
        : destDef.name;
  const destinationShortName =
    target.kind === 'point'
      ? target.label
      : target.kind === 'area'
        ? getAreaShortLabel(target.areaId)
        : destDef.shortName;

  const route = computeLiveWayfinderRoute(state);
  if (!route) {
    return {
      summary: null,
      targetPoint: null,
      targetExitId: null,
      waypoints: [],
      nextWaypoint: null,
      usedShortcutKeys: [],
    };
  }

  if (route.arrived) {
    return {
      summary: {
        destinationLocationId: target.locationId,
        destinationName,
        destinationShortName,
        status: 'arrived',
        hopCount: 0,
        nextAreaId: null,
        nextAreaName: null,
        nextExitLabel: null,
        direction: 'here',
        distancePx: 0,
        blockedReason: null,
        targetKind: target.kind,
        targetAreaId: route.targetAreaId,
        nextCueText: 'Arrived',
        nextManeuver: 'target',
        usedShortcutCount: 0,
        totalDistancePx: 0,
        routeAreaCount: 1,
      },
      targetPoint: route.targetPoint,
      targetExitId: null,
      waypoints: [],
      nextWaypoint: null,
      usedShortcutKeys: [],
    };
  }

  if (!route.reachable || !route.inArea.reachable || !route.targetPoint) {
    return {
      summary: {
        destinationLocationId: target.locationId,
        destinationName,
        destinationShortName,
        status: 'unreachable',
        hopCount: 0,
        nextAreaId: null,
        nextAreaName: null,
        nextExitLabel: null,
        direction: 'here',
        distancePx: null,
        blockedReason:
          route.blockedReason ??
          route.inArea.blockedReason ??
          'No currently open walking route from here',
        targetKind: target.kind,
        targetAreaId: route.targetAreaId,
        nextCueText: 'No valid route',
        nextManeuver: 'start',
        usedShortcutCount: 0,
        totalDistancePx: null,
        routeAreaCount: 0,
      },
      targetPoint: null,
      targetExitId: null,
      waypoints: [],
      nextWaypoint: null,
      usedShortcutKeys: [],
    };
  }

  const firstStep = route.steps[0] ?? null;
  // Compute real path length along current area's calculated waypoints
  let legPathLength = 0;
  for (let i = 1; i < route.inArea.waypoints.length; i += 1) {
    const a = route.inArea.waypoints[i - 1];
    const b = route.inArea.waypoints[i];
    legPathLength += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const distancePx = Math.round(
    legPathLength > 0
      ? legPathLength
      : Math.hypot(
          route.targetPoint.x - state.player.x,
          route.targetPoint.y - state.player.y
        )
  );

  return {
    summary: {
      destinationLocationId: target.locationId,
      destinationName,
      destinationShortName,
      status: 'routing',
      hopCount: route.hopCount,
      nextAreaId: firstStep ? firstStep.toAreaId : null,
      nextAreaName: firstStep ? getAreaShortLabel(firstStep.toAreaId) : null,
      nextExitLabel: firstStep ? firstStep.label : target.kind === 'point' ? target.label : null,
      direction: route.inArea.nextDirection,
      distancePx,
      blockedReason: null,
      targetKind: target.kind,
      targetAreaId: route.targetAreaId,
      nextCueText: route.inArea.nextCueText,
      nextManeuver: route.inArea.nextManeuver,
      usedShortcutCount: route.usedShortcutKeys.length,
      totalDistancePx: Number.isFinite(route.totalCost)
        ? Math.round(route.totalCost)
        : distancePx,
      routeAreaCount: route.areaPath.length,
    },
    targetPoint: route.targetPoint,
    targetExitId: route.targetExitId,
    waypoints: route.inArea.waypoints,
    nextWaypoint: route.inArea.nextWaypoint,
    usedShortcutKeys: route.usedShortcutKeys,
  };
}

/**
 * Collects live 2D minimap features for the player's current area:
 * - Accessible exits (strictly from live physical route graph, excluding placeholders)
 * - Blocked / placeholder markers (never shown as accessible routes)
 * - Local landmarks (sub-zones + key set pieces / notable world landmarks)
 * - Active colliders (terrain solids + platforms + toggled bridges + unbroken barricades)
 */
export function collectMinimapAreaGeometry(
  state: ExplorationState,
  routeTargetExitId: string | null = null
): MinimapAreaGeometry {
  const { area } = state;
  const { edges: physicalEdges, blocked } = getCachedAreaPassageMetadata(
    state.areaId,
    state.persistedBrokenSetPieces
  );

  const seenAccessible = new Set<string>();
  const accessibleExits: MinimapExitMarker[] = [];
  for (const edge of physicalEdges) {
    if (seenAccessible.has(edge.sourceId)) continue;
    seenAccessible.add(edge.sourceId);
    const pt = resolveTransitionPoint(area, edge);
    const isRouteTarget = routeTargetExitId === edge.sourceId;
    const duplicate = accessibleExits.find(
      (existing) =>
        existing.toAreaId === edge.toAreaId &&
        Math.abs(existing.x - pt.x) <= 96 &&
        Math.abs(existing.y - pt.y) <= 96
    );
    if (duplicate) {
      if (isRouteTarget) {
        duplicate.isRouteTarget = true;
      }
      continue;
    }
    accessibleExits.push({
      id: edge.sourceId,
      label: edge.label,
      toAreaId: edge.toAreaId,
      x: pt.x,
      y: pt.y,
      accessible: true,
      isRouteTarget,
    });
  }

  const blockedExits: MinimapExitMarker[] = blocked.map((bp) => {
    const obj = area.interactables.find((o) => o.id === bp.sourceId);
    const exit = area.exits.find((e) => e.id === bp.sourceId);
    const x = obj ? obj.x : exit ? exit.x + exit.width * 0.5 : area.spawn.x;
    const y =
      obj && typeof obj.anchorY === 'number'
        ? obj.anchorY
        : sampleAreaFloorY(area, x);
    return {
      id: bp.sourceId,
      label: bp.label,
      toAreaId: null,
      x,
      y,
      accessible: false,
      isRouteTarget: false,
    };
  });

  const landmarks: MinimapLandmarkMarker[] = [];
  if (area.subZones && area.subZones.length > 0) {
    for (const sz of area.subZones) {
      const midX = (sz.startX + sz.endX) * 0.5;
      landmarks.push({
        id: `subzone_${sz.id}`,
        label: sz.name,
        x: midX,
        y: sampleAreaFloorY(area, midX),
      });
    }
  } else {
    for (const obj of area.interactables) {
      if (
        obj.actionKind === 'notice' ||
        obj.actionKind === 'bus_travel' ||
        obj.actionKind === 'fast_travel'
      ) {
        landmarks.push({
          id: obj.id,
          label: obj.label,
          x: obj.x,
          y:
            typeof obj.anchorY === 'number'
              ? obj.anchorY
              : sampleAreaFloorY(area, obj.x),
        });
      }
    }
  }

  const activeColliders = collectAreaColliderBundle(area, {
    persistedBrokenSetPieces: state.persistedBrokenSetPieces,
    persistedRelayStates: state.persistedRelayStates,
    liveState: state,
  }).colliders;

  void EXPLORATION_AREAS;

  return {
    accessibleExits,
    blockedExits,
    landmarks,
    activeColliders,
  };
}
