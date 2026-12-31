import { EXPLORATION_AREAS } from './areas';
import type {
  AreaDefinition,
  AreaId,
  ExplorationState,
  MinimapDirectionCue,
  SolidCollider,
  WorldMapLocationId,
} from './types';
import {
  collectBlockedPassagesForArea,
  collectPhysicalAreaEdges,
  getAreaShortLabel,
  getMapLocationIdForArea,
  type PhysicalAreaTransitionEdge,
  type PhysicalRouteStep,
  type RouteAccessOptions,
  WORLD_MAP_LOCATION_BY_ID,
} from './worldMap';

// =============================================================================
// UPDATE 2D.4 — THE WAYFINDER ROUTING ENGINE
// Pure, reusable two-layer navigation graph derived directly from live
// EXPLORATION_AREAS geometry, colliders, terrain profiles, and dynamic
// shortcuts (toggle relays & destructible barricades).
//
// Layer A: In-area 2D surface-graph Dijkstra pathfinder (walk / jump / drop)
//          validated against baseline universal physics for all 6 Colourites
//          (no character perks required; never routes through solid geometry
//          or impossible vertical/horizontal leaps).
// Layer B: Cost-weighted cross-area & multi-district Dijkstra router factoring
//          real in-area travel cost, landing spawns, and unlocked shortcuts.
// =============================================================================

export type WayfinderManeuver =
  | 'start'
  | 'walk'
  | 'jump'
  | 'drop'
  | 'interact'
  | 'target';

export interface WayfinderPoint {
  x: number;
  y: number;
}

export interface WayfinderWaypoint {
  x: number;
  y: number;
  maneuver: WayfinderManeuver;
  surfaceId: string;
  surfaceLabel?: string;
  shortcutKey?: string;
}

export interface WayfinderInAreaResult {
  reachable: boolean;
  waypoints: WayfinderWaypoint[];
  totalCost: number;
  usedShortcutKeys: string[];
  nextWaypoint: WayfinderWaypoint | null;
  nextManeuver: WayfinderManeuver;
  nextDirection: MinimapDirectionCue;
  nextCueText: string;
  blockedReason: string | null;
}

export type WayfinderTarget =
  | {
      kind: 'location';
      locationId: WorldMapLocationId;
    }
  | {
      kind: 'area';
      locationId: WorldMapLocationId;
      areaId: AreaId;
    }
  | {
      kind: 'point';
      locationId: WorldMapLocationId;
      areaId: AreaId;
      x: number;
      y: number;
      label: string;
    };

export interface WayfinderWorldOptions extends RouteAccessOptions {
  /** Persisted active toggle-relay shortcut states (`${areaId}:${setPieceId}` -> true). */
  persistedRelayStates?: Readonly<Record<string, boolean>>;
  /** Live override colliders for the player's current area (e.g. non-persisted toggled relays). */
  currentAreaColliders?: readonly SolidCollider[];
  /** Live shortcut collider map for the player's current area (`collider.id -> shortcutKey`). */
  currentAreaShortcutColliderKeys?: ReadonlyMap<string, string>;
}

export interface WayfinderWorldRouteResult {
  reachable: boolean;
  arrived: boolean;
  target: WayfinderTarget;
  fromAreaId: AreaId;
  targetAreaId: AreaId;
  areaPath: AreaId[];
  steps: PhysicalRouteStep[];
  hopCount: number;
  totalCost: number;
  usedShortcutKeys: string[];
  inArea: WayfinderInAreaResult;
  targetPoint: WayfinderPoint | null;
  targetExitId: string | null;
  blockedReason: string | null;
}

// Baseline universal movement/jump physics for ALL 6 playable Colourites
// (EXPLORATION_PHYSICS: jumpVelocity=-13.6, doubleJumpVelocity=-12.6, gravity=0.68 -> ~245px double-jump apex)
export const WAYFINDER_PHYSICS = {
  playerHalfWidth: 22,
  playerBodyHeight: 140,
  /** Safe universal upward reach achievable by every Colourite with double-jump (zero perks required) */
  maxClimbPx: 215,
  /** Safe maximum horizontal jump distance on level ground */
  maxLevelJumpDx: 340,
  /** Base cost penalty for leaving an area through a door/exit (strongly prefers fewer area fade hops) */
  areaTransitionCost: 4000,
  /** Arrival tolerance for same-area point waypoints */
  pointArrivalRadiusPx: 76,
} as const;

interface WalkableSurface {
  id: string;
  label: string;
  kind: 'ground' | 'platform' | 'solid_top';
  x1: number;
  x2: number;
  /** Constant Y for platforms/solid tops; for ground, use sampleWayfinderFloorY(area, x) */
  fixedY: number | null;
  colliderId?: string;
  shortcutKey?: string;
}

interface NavNode {
  index: number;
  surfaceIndex: number;
  surfaceId: string;
  surfaceLabel: string;
  surfaceKind: WalkableSurface['kind'];
  x: number;
  y: number;
  shortcutKey?: string;
}

interface NavEdge {
  to: number;
  cost: number;
  maneuver: 'walk' | 'jump' | 'drop';
}

interface BrokenBarricadeSpan {
  key: string;
  x1: number;
  x2: number;
  y: number;
}

interface AreaColliderBundle {
  colliders: SolidCollider[];
  shortcutColliderKeys: Map<string, string>;
  brokenBarricades: BrokenBarricadeSpan[];
}

/**
 * Self-contained ground height sampler matching engine.getFloorYAt & minimapNavigation.sampleAreaFloorY.
 */
export function sampleWayfinderFloorY(area: AreaDefinition, x: number): number {
  const fallbackY = Number.isFinite(area.floorY) ? area.floorY : 0;
  const profile = area.groundProfile;
  if (!profile || profile.length === 0 || !Number.isFinite(x)) {
    return fallbackY;
  }

  let matchedY = fallbackY;
  let foundMatch = false;
  let nearestDist = Number.POSITIVE_INFINITY;
  let nearestY = fallbackY;

  for (let i = 0; i < profile.length; i += 1) {
    const seg = profile[i];
    if (!seg || seg.x2 <= seg.x1) continue;
    if (x >= seg.x1 && x <= seg.x2) {
      const t = (x - seg.x1) / (seg.x2 - seg.x1);
      matchedY = seg.y1 + (seg.y2 - seg.y1) * t;
      foundMatch = true;
      break;
    }
    const d1 = Math.abs(x - seg.x1);
    if (d1 < nearestDist) {
      nearestDist = d1;
      nearestY = seg.y1;
    }
    const d2 = Math.abs(x - seg.x2);
    if (d2 < nearestDist) {
      nearestDist = d2;
      nearestY = seg.y2;
    }
  }

  return foundMatch ? matchedY : nearestY;
}

/**
 * Resolves the world-space (x, y) point of a physical area transition edge inside `area`.
 */
export function resolveWayfinderTransitionPoint(
  area: AreaDefinition,
  edge: Pick<PhysicalAreaTransitionEdge, 'sourceId' | 'sourceKind'> & { x?: number }
): WayfinderPoint {
  if (edge.sourceKind === 'interactable') {
    const obj = area.interactables.find((o) => o.id === edge.sourceId);
    if (obj) {
      const baseY =
        typeof obj.anchorY === 'number'
          ? obj.anchorY
          : sampleWayfinderFloorY(area, obj.x);
      return { x: obj.x, y: baseY };
    }
  } else {
    const exit = area.exits.find((e) => e.id === edge.sourceId);
    if (exit) {
      const x = exit.x + exit.width * 0.5;
      const baseY =
        typeof exit.y === 'number' && exit.y < 0
          ? exit.y + (exit.height ?? 0)
          : sampleWayfinderFloorY(area, x);
      return { x, y: baseY };
    }
  }
  const fallbackX = typeof edge.x === 'number' ? edge.x : area.spawn.x;
  return { x: fallbackX, y: sampleWayfinderFloorY(area, fallbackX) };
}

/**
 * Resolves the destination landing spawn point inside `edge.toAreaId` when taking `edge`.
 */
export function resolveTransitionDestinationSpawn(
  fromArea: AreaDefinition,
  edge: PhysicalAreaTransitionEdge,
  targetArea: AreaDefinition
): WayfinderPoint {
  if (edge.sourceKind === 'interactable') {
    const obj = fromArea.interactables.find((o) => o.id === edge.sourceId);
    if (obj?.targetSpawn) {
      const sx = obj.targetSpawn.x;
      const sy =
        obj.targetSpawn.y !== 0
          ? obj.targetSpawn.y
          : sampleWayfinderFloorY(targetArea, sx);
      return { x: sx, y: sy };
    }
  } else {
    const ex = fromArea.exits.find((e) => e.id === edge.sourceId);
    if (ex) {
      const sx = typeof ex.targetSpawnX === 'number' ? ex.targetSpawnX : targetArea.spawn.x;
      const sy =
        typeof ex.targetSpawnY === 'number' && ex.targetSpawnY !== 0
          ? ex.targetSpawnY
          : sampleWayfinderFloorY(targetArea, sx);
      return { x: sx, y: sy };
    }
  }
  const fallbackX = targetArea.spawn.x;
  return { x: fallbackX, y: sampleWayfinderFloorY(targetArea, fallbackX) };
}

/**
 * Builds the live collider + shortcut bundle for ANY area using persisted shortcut flags
 * (or live runtime setPieces when `liveState` matches `area.id`).
 */
export function collectAreaColliderBundle(
  area: AreaDefinition,
  options?: {
    persistedBrokenSetPieces?: Readonly<Record<string, boolean>>;
    persistedRelayStates?: Readonly<Record<string, boolean>>;
    liveState?: ExplorationState;
  }
): AreaColliderBundle {
  const colliders: SolidCollider[] = [...area.solids];
  const shortcutColliderKeys = new Map<string, string>();
  const brokenBarricades: BrokenBarricadeSpan[] = [];
  const defs = area.setPieces;
  if (!defs || defs.length === 0) {
    return { colliders, shortcutColliderKeys, brokenBarricades };
  }

  const useLiveRuntime =
    options?.liveState && options.liveState.areaId === area.id;

  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    const key = `${area.id}:${def.id}`;
    const rt = useLiveRuntime ? options!.liveState!.setPieces[i] : undefined;

    if (def.kind === 'destructible_prop' && def.blockingCollider) {
      const isBroken = Boolean(
        rt?.broken || options?.persistedBrokenSetPieces?.[key]
      );
      if (!isBroken) {
        colliders.push(def.blockingCollider);
      } else {
        brokenBarricades.push({
          key,
          x1: def.blockingCollider.x,
          x2: def.blockingCollider.x + def.blockingCollider.width,
          y: def.blockingCollider.y + def.blockingCollider.height,
        });
      }
    } else if (def.kind === 'toggle_relay' && def.linkedCollider) {
      const isActive = rt
        ? rt.relayStatus === 'active'
        : Boolean(options?.persistedRelayStates?.[key]);
      const activeWhen = def.linkedCollider.activeWhen ?? 'when_active';
      const shouldInclude = activeWhen === 'when_idle' ? !isActive : isActive;
      if (shouldInclude) {
        colliders.push(def.linkedCollider);
        if (isActive && def.linkedCollider.type === 'platform') {
          shortcutColliderKeys.set(def.linkedCollider.id, key);
        }
      }
    }
  }

  return { colliders, shortcutColliderKeys, brokenBarricades };
}

function getSurfaceY(area: AreaDefinition, surface: WalkableSurface, x: number): number {
  return surface.fixedY !== null ? surface.fixedY : sampleWayfinderFloorY(area, x);
}

function bodyIntersectsSolid(
  x: number,
  feetY: number,
  solid: SolidCollider,
  halfW = 18,
  bodyH = 128
): boolean {
  const left = x - halfW;
  const right = x + halfW;
  const top = feetY - bodyH;
  const bottom = feetY - 6;
  return (
    left < solid.x + solid.width &&
    right > solid.x &&
    top < solid.y + solid.height &&
    bottom > solid.y
  );
}

function hasHeadroomAbove(
  x: number,
  surfaceY: number,
  solids: readonly SolidCollider[],
  ignoreColliderId?: string
): boolean {
  for (const s of solids) {
    if (s.id === ignoreColliderId) continue;
    if (bodyIntersectsSolid(x, surfaceY, s, 16, 118)) {
      return false;
    }
  }
  return true;
}

function isHorizontalWalkClear(
  area: AreaDefinition,
  surface: WalkableSurface,
  x1: number,
  x2: number,
  solids: readonly SolidCollider[]
): boolean {
  const dist = Math.abs(x2 - x1);
  const steps = Math.max(2, Math.ceil(dist / 36));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const sx = x1 + (x2 - x1) * t;
    const sy = getSurfaceY(area, surface, sx);
    for (const s of solids) {
      if (s.id === surface.colliderId) continue;
      if (bodyIntersectsSolid(sx, sy, s, 18, 126)) {
        return false;
      }
    }
  }
  return true;
}

function testArcClear(
  points: ReadonlyArray<{ x: number; y: number; t: number }>,
  solids: readonly SolidCollider[],
  fromColliderId?: string,
  toColliderId?: string
): boolean {
  for (const pt of points) {
    for (const s of solids) {
      if (pt.t <= 0.25 && s.id === fromColliderId) continue;
      if (pt.t >= 0.7 && s.id === toColliderId && pt.y <= s.y + 10) continue;
      if (bodyIntersectsSolid(pt.x, pt.y, s, 16, 116)) {
        return false;
      }
    }
  }
  return true;
}

function isJumpArcClear(
  from: NavNode,
  to: NavNode,
  solids: readonly SolidCollider[],
  fromColliderId?: string,
  toColliderId?: string
): boolean {
  const climb = Math.max(0, from.y - to.y);
  if (climb > WAYFINDER_PHYSICS.maxClimbPx) return false;

  const maxApexY = from.y - WAYFINDER_PHYSICS.maxClimbPx;
  const lowApexY = Math.max(
    maxApexY,
    Math.min(from.y, to.y) - Math.min(64, 24 + climb * 0.24)
  );
  const vaultApexY = Math.max(
    maxApexY,
    Math.min(from.y, to.y) - 132
  );
  const samples = [0.2, 0.35, 0.5, 0.65, 0.82];

  // 1. Standard symmetric parabolic jump arc
  const lowPts = samples.map((t) => {
    const inv = 1 - t;
    return {
      t,
      x: from.x + (to.x - from.x) * t,
      y: inv * inv * from.y + 2 * inv * t * lowApexY + t * t * to.y,
    };
  });
  if (testArcClear(lowPts, solids, fromColliderId, toColliderId)) {
    return true;
  }

  // 2. Full-height vault arc (clearing low crates/barricades within universal jump apex)
  if (vaultApexY < lowApexY - 8) {
    const vaultPts = samples.map((t) => {
      const inv = 1 - t;
      return {
        t,
        x: from.x + (to.x - from.x) * t,
        y: inv * inv * from.y + 2 * inv * t * vaultApexY + t * t * to.y,
      };
    });
    if (testArcClear(vaultPts, solids, fromColliderId, toColliderId)) {
      return true;
    }
  }

  // 3. Rise-first platformer ledge climb (jump up vertically first, then shift onto elevated ledge)
  if (to.y < from.y - 12) {
    const climbApexY = Math.max(maxApexY, to.y - 36);
    const riseFirstPts = samples.map((t) => {
      const xEase = t * t;
      const yVal =
        t <= 0.55
          ? from.y + (climbApexY - from.y) * Math.sin((t / 0.55) * (Math.PI * 0.5))
          : climbApexY + (to.y - climbApexY) * ((t - 0.55) / 0.45);
      return {
        t,
        x: from.x + (to.x - from.x) * xEase,
        y: yVal,
      };
    });
    if (testArcClear(riseFirstPts, solids, fromColliderId, toColliderId)) {
      return true;
    }
  }

  return false;
}

function isDropArcClear(
  from: NavNode,
  to: NavNode,
  solids: readonly SolidCollider[],
  fromColliderId?: string,
  toColliderId?: string
): boolean {
  const samples = [0.25, 0.5, 0.75];
  // Step horizontally clear of the ledge edge first (ease-out X), then fall under gravity (t^2 Y)
  for (const t of samples) {
    const xEase = 1 - (1 - t) * (1 - t);
    const sx = from.x + (to.x - from.x) * xEase;
    const sy = from.y + (to.y - from.y) * (t * t);
    for (const s of solids) {
      if (s.id === fromColliderId) {
        // Stepping off a standable solid top cannot re-enter that same solid's top/side during descent
        const clearAbove = sy <= s.y + 12;
        const movingAwayRight = to.x > from.x && sx >= s.x + s.width - 6;
        const movingAwayLeft = to.x < from.x && sx <= s.x + 6;
        if (clearAbove || movingAwayRight || movingAwayLeft) continue;
      }
      if (t >= 0.7 && s.id === toColliderId && sy <= s.y + 10) continue;
      if (bodyIntersectsSolid(sx, sy, s, 16, 116)) {
        return false;
      }
    }
  }
  return true;
}

function maxHorizontalJumpReach(climbPx: number): number {
  if (climbPx > 0) {
    return Math.max(132, WAYFINDER_PHYSICS.maxLevelJumpDx - climbPx * 0.72);
  }
  return WAYFINDER_PHYSICS.maxLevelJumpDx + Math.min(120, Math.abs(climbPx) * 0.35);
}

/**
 * Extracts all walkable surfaces (ground segments split by floor solids,
 * one-way platforms, active relay bridges, and standable solid tops).
 */
function buildWalkableSurfaces(
  area: AreaDefinition,
  colliders: readonly SolidCollider[],
  shortcutColliderKeys?: ReadonlyMap<string, string>
): { surfaces: WalkableSurface[]; solids: SolidCollider[] } {
  const halfW = WAYFINDER_PHYSICS.playerHalfWidth;
  const leftBound = Math.max(halfW, area.wallThickness + halfW);
  const rightBound = Math.min(
    area.worldWidth - halfW,
    area.worldWidth - area.wallThickness - halfW
  );

  const solids = colliders.filter((c) => c.type === 'solid');
  const platforms = colliders.filter((c) => c.type === 'platform');
  const surfaces: WalkableSurface[] = [];

  // 1. Split playable floor by ground-level solid obstructions
  const groundBlocks: Array<{ x1: number; x2: number }> = [];
  for (const s of solids) {
    if (s.x + s.width <= leftBound || s.x >= rightBound) continue;
    const midX = Math.max(leftBound, Math.min(rightBound, s.x + s.width * 0.5));
    const fy = sampleWayfinderFloorY(area, midX);
    // Overhead headers (e.g. archway_living_dining_header y=-520..-230) sit above player head
    if (s.y + s.height <= fy - WAYFINDER_PHYSICS.playerBodyHeight) continue;
    if (s.y >= fy - 4) continue;
    groundBlocks.push({
      x1: Math.max(leftBound, s.x - halfW),
      x2: Math.min(rightBound, s.x + s.width + halfW),
    });
  }
  groundBlocks.sort((a, b) => a.x1 - b.x1);

  // Merge overlapping blocks
  const mergedBlocks: Array<{ x1: number; x2: number }> = [];
  for (const b of groundBlocks) {
    const prev = mergedBlocks[mergedBlocks.length - 1];
    if (prev && b.x1 <= prev.x2 + 2) {
      prev.x2 = Math.max(prev.x2, b.x2);
    } else {
      mergedBlocks.push({ ...b });
    }
  }

  let cursor = leftBound;
  let groundIdx = 0;
  for (const blk of mergedBlocks) {
    if (blk.x1 - cursor >= 16) {
      surfaces.push({
        id: `ground_${groundIdx++}`,
        label: 'Floor',
        kind: 'ground',
        x1: cursor,
        x2: blk.x1,
        fixedY: null,
      });
    }
    cursor = Math.max(cursor, blk.x2);
  }
  if (rightBound - cursor >= 16) {
    surfaces.push({
      id: `ground_${groundIdx++}`,
      label: 'Floor',
      kind: 'ground',
      x1: cursor,
      x2: rightBound,
      fixedY: null,
    });
  }

  // 2. One-way platforms & active relay bridges
  for (const p of platforms) {
    const x1 = Math.max(leftBound, p.x + 6);
    const x2 = Math.min(rightBound, p.x + p.width - 6);
    if (x2 < x1) continue;
    surfaces.push({
      id: `plat_${p.id}`,
      label: p.label || 'Platform',
      kind: 'platform',
      x1,
      x2,
      fixedY: p.y,
      colliderId: p.id,
      shortcutKey: shortcutColliderKeys?.get(p.id),
    });
  }

  // 3. Standable tops of non-wall solid obstacles (so jumpable crates/barricades can be vaulted,
  //    while tall walls > maxClimbPx remain impassable without stepping platforms)
  for (const s of solids) {
    if (s.x + s.width <= leftBound || s.x >= rightBound) continue;
    if (s.id.startsWith('wall_') || s.y <= -420) continue;
    const x1 = Math.max(leftBound, s.x + 4);
    const x2 = Math.min(rightBound, s.x + s.width - 4);
    if (x2 < x1) continue;
    const midX = (x1 + x2) * 0.5;
    if (!hasHeadroomAbove(midX, s.y, solids, s.id)) continue;
    surfaces.push({
      id: `solidtop_${s.id}`,
      label: s.label || 'Obstacle',
      kind: 'solid_top',
      x1,
      x2,
      fixedY: s.y,
      colliderId: s.id,
    });
  }

  return { surfaces, solids };
}

function findSupportingSurfaceIndex(
  area: AreaDefinition,
  surfaces: readonly WalkableSurface[],
  x: number,
  y: number
): { index: number; clampedX: number; surfaceY: number } | null {
  let bestIdx = -1;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestX = x;
  let bestY = y;

  for (let i = 0; i < surfaces.length; i += 1) {
    const s = surfaces[i];
    const clampedX = Math.max(s.x1, Math.min(s.x2, x));
    const dx = Math.abs(x - clampedX);
    if (dx > 64) continue;
    const sy = getSurfaceY(area, s, clampedX);
    const dy = sy - y; // positive means surface is below point

    // Strongly prefer surfaces near the exact elevation, else nearest supporting surface below
    let score: number;
    if (Math.abs(dy) <= 44) {
      score = dx * 1.4 + Math.abs(dy);
    } else if (dy > 0 && dy <= 240) {
      score = 90 + dx * 1.6 + dy * 0.7;
    } else if (dy < 0 && Math.abs(dy) <= 68) {
      score = 120 + dx * 1.6 + Math.abs(dy) * 1.5;
    } else {
      continue;
    }

    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
      bestX = clampedX;
      bestY = sy;
    }
  }

  if (bestIdx < 0) return null;
  return { index: bestIdx, clampedX: bestX, surfaceY: bestY };
}

function resolveManeuverDirection(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  maneuver: WayfinderManeuver
): MinimapDirectionCue {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.hypot(dx, dy) < 28) return 'here';
  if (maneuver === 'jump' && dy < -32 && Math.abs(dx) < 130) return 'up';
  if (maneuver === 'drop' && dy > 32 && Math.abs(dx) < 130) return 'down';
  if (Math.abs(dy) > 78 && Math.abs(dx) < 110) {
    return dy < 0 ? 'up' : 'down';
  }
  return dx >= 0 ? 'right' : 'left';
}

function buildNextCueText(
  nextWp: WayfinderWaypoint,
  direction: MinimapDirectionCue,
  isFinalTarget: boolean
): string {
  const label = nextWp.surfaceLabel && nextWp.surfaceLabel !== 'Floor'
    ? nextWp.surfaceLabel
    : null;
  if (nextWp.maneuver === 'jump') {
    return label ? `Jump up to ${label}` : 'Jump up';
  }
  if (nextWp.maneuver === 'drop') {
    return label ? `Drop down to ${label}` : 'Drop down';
  }
  if (nextWp.shortcutKey && label) {
    return `Cross ${label}`;
  }
  if (isFinalTarget) {
    if (direction === 'up') return 'Climb up';
    if (direction === 'down') return 'Head down';
    if (direction === 'left') return 'Head left';
    if (direction === 'right') return 'Head right';
    return 'Here';
  }
  return direction === 'left'
    ? 'Walk left'
    : direction === 'right'
      ? 'Walk right'
      : direction === 'up'
        ? 'Climb up'
        : direction === 'down'
          ? 'Head down'
          : 'Continue';
}

/**
 * Layer A: Physics-validated 2D surface-graph Dijkstra pathfinder inside a single AreaDefinition.
 */
export function findInAreaWayfinderPath(
  area: AreaDefinition,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  options?: {
    colliders?: readonly SolidCollider[];
    shortcutColliderKeys?: ReadonlyMap<string, string>;
    brokenBarricades?: readonly BrokenBarricadeSpan[];
  }
): WayfinderInAreaResult {
  const colliders = options?.colliders ?? area.solids;
  const { surfaces, solids } = buildWalkableSurfaces(
    area,
    colliders,
    options?.shortcutColliderKeys
  );

  // Reject target inside an impassable solid wall
  const clampedTargetX = Math.max(
    area.wallThickness + 16,
    Math.min(area.worldWidth - area.wallThickness - 16, targetX)
  );
  if (
    solids.some((s) =>
      bodyIntersectsSolid(clampedTargetX, targetY, s, 14, 96)
    )
  ) {
    return {
      reachable: false,
      waypoints: [],
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      nextWaypoint: null,
      nextManeuver: 'start',
      nextDirection: 'here',
      nextCueText: 'Blocked by solid obstacle',
      blockedReason: 'Destination is blocked by a solid barrier',
    };
  }

  const startSupport = findSupportingSurfaceIndex(area, surfaces, startX, startY);
  const targetSupport = findSupportingSurfaceIndex(area, surfaces, clampedTargetX, targetY);

  if (!startSupport || !targetSupport) {
    return {
      reachable: false,
      waypoints: [],
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      nextWaypoint: null,
      nextManeuver: 'start',
      nextDirection: 'here',
      nextCueText: 'No reachable surface',
      blockedReason: 'Destination is not on a reachable surface',
    };
  }

  // Quick check: already right at the target on the same surface
  if (
    startSupport.index === targetSupport.index &&
    Math.hypot(targetSupport.clampedX - startSupport.clampedX, targetSupport.surfaceY - startSupport.surfaceY) < 20
  ) {
    const startWp: WayfinderWaypoint = {
      x: startX,
      y: startY,
      maneuver: 'start',
      surfaceId: surfaces[startSupport.index].id,
      surfaceLabel: surfaces[startSupport.index].label,
    };
    const endWp: WayfinderWaypoint = {
      x: targetSupport.clampedX,
      y: targetSupport.surfaceY,
      maneuver: 'target',
      surfaceId: surfaces[targetSupport.index].id,
      surfaceLabel: surfaces[targetSupport.index].label,
    };
    return {
      reachable: true,
      waypoints: [startWp, endWp],
      totalCost: 0,
      usedShortcutKeys: [],
      nextWaypoint: endWp,
      nextManeuver: 'target',
      nextDirection: 'here',
      nextCueText: 'Here',
      blockedReason: null,
    };
  }

  // Collect projected anchor X values per surface
  const surfaceXs: number[][] = surfaces.map(() => []);
  const addX = (sIdx: number, x: number) => {
    const s = surfaces[sIdx];
    if (x < s.x1 - 1 || x > s.x2 + 1) return;
    const cx = Math.max(s.x1, Math.min(s.x2, x));
    const list = surfaceXs[sIdx];
    for (let i = 0; i < list.length; i += 1) {
      if (Math.abs(list[i] - cx) < 16) return;
    }
    list.push(cx);
  };

  for (let i = 0; i < surfaces.length; i += 1) {
    const s = surfaces[i];
    addX(i, s.x1);
    addX(i, s.x2);
    addX(i, (s.x1 + s.x2) * 0.5);
    const span = s.x2 - s.x1;
    if (span > 220) {
      const segs = Math.min(18, Math.ceil(span / 210));
      for (let k = 1; k < segs; k += 1) {
        addX(i, s.x1 + (span * k) / segs);
      }
    }
  }

  // Cross-project platform/solid-top edges onto nearby surfaces for clean climb/drop alignment
  for (let i = 0; i < surfaces.length; i += 1) {
    const a = surfaces[i];
    const anchors =
      a.kind === 'ground' ? [a.x1, a.x2] : [a.x1, (a.x1 + a.x2) * 0.5, a.x2];
    for (let j = 0; j < surfaces.length; j += 1) {
      if (i === j) continue;
      const b = surfaces[j];
      for (const ax of anchors) {
        if (ax >= b.x1 - 4 && ax <= b.x2 + 4) {
          const ay = getSurfaceY(area, a, ax);
          const by = getSurfaceY(area, b, Math.max(b.x1, Math.min(b.x2, ax)));
          if (Math.abs(ay - by) <= WAYFINDER_PHYSICS.maxClimbPx + 60) {
            addX(j, ax);
          }
        }
      }
    }
  }

  // Create nodes + record exact start & target node indices
  const nodes: NavNode[] = [];
  const surfaceNodeIndices: number[][] = surfaces.map(() => []);

  const ensureNode = (sIdx: number, x: number): number => {
    const s = surfaces[sIdx];
    const cx = Math.max(s.x1, Math.min(s.x2, x));
    const existing = surfaceNodeIndices[sIdx];
    for (const ni of existing) {
      if (Math.abs(nodes[ni].x - cx) < 10) return ni;
    }
    const idx = nodes.length;
    nodes.push({
      index: idx,
      surfaceIndex: sIdx,
      surfaceId: s.id,
      surfaceLabel: s.label,
      surfaceKind: s.kind,
      x: cx,
      y: getSurfaceY(area, s, cx),
      shortcutKey: s.shortcutKey,
    });
    existing.push(idx);
    return idx;
  };

  for (let sIdx = 0; sIdx < surfaces.length; sIdx += 1) {
    const xs = surfaceXs[sIdx];
    xs.sort((a, b) => a - b);
    for (const x of xs) {
      ensureNode(sIdx, x);
    }
  }

  const startNodeIdx = ensureNode(startSupport.index, startSupport.clampedX);
  const targetNodeIdx = ensureNode(targetSupport.index, targetSupport.clampedX);

  // Re-sort nodes per surface by X so walk edges link consecutive neighbors
  for (let sIdx = 0; sIdx < surfaces.length; sIdx += 1) {
    surfaceNodeIndices[sIdx].sort((a, b) => nodes[a].x - nodes[b].x);
  }

  const adj: NavEdge[][] = Array.from({ length: nodes.length }, () => []);

  // 1. Walk edges along each surface
  for (let sIdx = 0; sIdx < surfaces.length; sIdx += 1) {
    const s = surfaces[sIdx];
    const list = surfaceNodeIndices[sIdx];
    const speedBonus = s.shortcutKey ? 0.82 : 1.0;
    for (let k = 0; k < list.length - 1; k += 1) {
      const aIdx = list[k];
      const bIdx = list[k + 1];
      const a = nodes[aIdx];
      const b = nodes[bIdx];
      if (!isHorizontalWalkClear(area, s, a.x, b.x, solids)) continue;
      const cost = Math.hypot(b.x - a.x, b.y - a.y) * speedBonus;
      adj[aIdx].push({ to: bIdx, cost, maneuver: 'walk' });
      adj[bIdx].push({ to: aIdx, cost, maneuver: 'walk' });
    }
  }

  // 2. Jump & Drop edges between different surfaces
  for (let i = 0; i < nodes.length; i += 1) {
    const u = nodes[i];
    const su = surfaces[u.surfaceIndex];
    for (let j = 0; j < nodes.length; j += 1) {
      if (i === j) continue;
      const v = nodes[j];
      if (u.surfaceIndex === v.surfaceIndex) continue;
      const sv = surfaces[v.surfaceIndex];

      const dx = Math.abs(v.x - u.x);
      if (dx > 440) continue;

      const climb = u.y - v.y; // > 0 means jumping UP
      if (climb >= -22 && climb <= WAYFINDER_PHYSICS.maxClimbPx) {
        const maxDx = maxHorizontalJumpReach(climb);
        if (dx <= maxDx) {
          if (isJumpArcClear(u, v, solids, su.colliderId, sv.colliderId)) {
            const cost =
              Math.hypot(dx, climb) * 1.18 +
              36 +
              Math.max(0, climb) * 0.22;
            adj[i].push({ to: j, cost, maneuver: 'jump' });
          }
        }
      } else if (climb < -22) {
        // Dropping down from u to lower surface v (drop > 22)
        const drop = -climb;
        const canDropThrough = su.kind === 'platform' && dx <= 150;
        const nearEdge =
          Math.abs(u.x - su.x1) <= 34 || Math.abs(u.x - su.x2) <= 34;
        const maxDropDx = Math.min(340, 120 + drop * 0.72);
        if (canDropThrough || (nearEdge && dx <= maxDropDx)) {
          if (isDropArcClear(u, v, solids, su.colliderId, sv.colliderId)) {
            const cost = Math.hypot(dx, drop) * 1.04 + 14;
            adj[i].push({ to: j, cost, maneuver: 'drop' });
          }
        }
      }
    }
  }

  // 3. Dijkstra shortest path from startNodeIdx to targetNodeIdx
  const dist = new Float64Array(nodes.length).fill(Number.POSITIVE_INFINITY);
  const prevNode = new Int32Array(nodes.length).fill(-1);
  const prevManeuver: Array<'walk' | 'jump' | 'drop' | null> = new Array(
    nodes.length
  ).fill(null);
  const visited = new Uint8Array(nodes.length);

  dist[startNodeIdx] = 0;

  for (let iter = 0; iter < nodes.length; iter += 1) {
    let best = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < nodes.length; i += 1) {
      if (!visited[i] && dist[i] < bestDist) {
        bestDist = dist[i];
        best = i;
      }
    }
    if (best === -1 || best === targetNodeIdx) break;
    visited[best] = 1;

    const edges = adj[best];
    for (let e = 0; e < edges.length; e += 1) {
      const edge = edges[e];
      if (visited[edge.to]) continue;
      const nd = bestDist + edge.cost;
      if (nd < dist[edge.to]) {
        dist[edge.to] = nd;
        prevNode[edge.to] = best;
        prevManeuver[edge.to] = edge.maneuver;
      }
    }
  }

  if (!Number.isFinite(dist[targetNodeIdx])) {
    return {
      reachable: false,
      waypoints: [],
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      nextWaypoint: null,
      nextManeuver: 'start',
      nextDirection: 'here',
      nextCueText: 'No valid path',
      blockedReason: 'Path blocked by obstacle or unreachable elevation',
    };
  }

  // Reconstruct raw path
  const rawIndices: number[] = [];
  let cur = targetNodeIdx;
  while (cur !== -1) {
    rawIndices.push(cur);
    cur = prevNode[cur];
  }
  rawIndices.reverse();

  const rawWaypoints: WayfinderWaypoint[] = rawIndices.map((idx, pos) => {
    const n = nodes[idx];
    const maneuver: WayfinderManeuver =
      pos === 0
        ? 'start'
        : prevManeuver[idx] ?? 'walk';
    return {
      x: pos === 0 ? startX : n.x,
      y: pos === 0 ? startY : n.y,
      maneuver,
      surfaceId: n.surfaceId,
      surfaceLabel: n.surfaceLabel,
      shortcutKey: n.shortcutKey,
    };
  });

  // Simplify redundant collinear flat walk nodes while preserving slope points & every jump/drop node
  const waypoints: WayfinderWaypoint[] = [];
  for (let i = 0; i < rawWaypoints.length; i += 1) {
    const wp = rawWaypoints[i];
    if (
      i === 0 ||
      i === rawWaypoints.length - 1 ||
      wp.maneuver !== 'walk' ||
      rawWaypoints[i + 1].maneuver !== 'walk' ||
      wp.surfaceId !== rawWaypoints[i - 1].surfaceId
    ) {
      waypoints.push(wp);
      continue;
    }
    const prev = waypoints[waypoints.length - 1];
    const next = rawWaypoints[i + 1];
    // Keep terrain contour waypoint if vertical slope deviation exceeds 5px
    const spanX = next.x - prev.x;
    const t = Math.abs(spanX) > 1 ? (wp.x - prev.x) / spanX : 0.5;
    const linearY = prev.y + (next.y - prev.y) * t;
    if (Math.abs(wp.y - linearY) > 5) {
      waypoints.push(wp);
    }
  }

  // Mark final waypoint cleanly while preserving its arrival maneuver if it was a jump/drop
  const lastWp = waypoints[waypoints.length - 1];
  if (lastWp && lastWp.maneuver === 'walk') {
    lastWp.maneuver = 'target';
  }

  // Collect shortcuts actually used by this route
  const shortcutSet = new Set<string>();
  for (const wp of waypoints) {
    if (wp.shortcutKey) shortcutSet.add(wp.shortcutKey);
  }
  if (options?.brokenBarricades && options.brokenBarricades.length > 0) {
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      if (b.maneuver !== 'walk' && b.maneuver !== 'target') continue;
      const segMinX = Math.min(a.x, b.x);
      const segMaxX = Math.max(a.x, b.x);
      const segY = (a.y + b.y) * 0.5;
      for (const blk of options.brokenBarricades) {
        if (
          segMinX < blk.x2 &&
          segMaxX > blk.x1 &&
          Math.abs(segY - blk.y) <= 44
        ) {
          shortcutSet.add(blk.key);
        }
      }
    }
  }

  // Determine immediate next meaningful waypoint ahead of player
  let nextWp = waypoints[waypoints.length - 1];
  for (let i = 1; i < waypoints.length; i += 1) {
    const candidate = waypoints[i];
    if (Math.hypot(candidate.x - startX, candidate.y - startY) >= 26) {
      nextWp = candidate;
      break;
    }
  }
  const isFinalTarget = nextWp === waypoints[waypoints.length - 1];
  const nextDirection = resolveManeuverDirection(
    startX,
    startY,
    nextWp.x,
    nextWp.y,
    nextWp.maneuver
  );
  const nextCueText = buildNextCueText(nextWp, nextDirection, isFinalTarget);

  return {
    reachable: true,
    waypoints,
    totalCost: dist[targetNodeIdx],
    usedShortcutKeys: Array.from(shortcutSet),
    nextWaypoint: nextWp,
    nextManeuver: nextWp.maneuver,
    nextDirection,
    nextCueText,
    blockedReason: null,
  };
}

// =============================================================================
// LAYER B — WEIGHTED MULTI-AREA & MULTI-DISTRICT DIJKSTRA ROUTER
// =============================================================================

interface EdgeTraversalCacheEntry {
  reachable: boolean;
  totalCost: number;
  usedShortcutKeys: string[];
}

const areaEdgeCostCache = new Map<string, EdgeTraversalCacheEntry>();

function buildShortcutStateSignature(
  broken?: Readonly<Record<string, boolean>>,
  relays?: Readonly<Record<string, boolean>>
): string {
  const bKeys: string[] = [];
  if (broken) {
    for (const k in broken) {
      if (broken[k]) bKeys.push(k);
    }
    bKeys.sort();
  }
  const rKeys: string[] = [];
  if (relays) {
    for (const k in relays) {
      if (relays[k]) rKeys.push(k);
    }
    rKeys.sort();
  }
  return `B:${bKeys.join(',')}|R:${rKeys.join(',')}`;
}

export function clearWayfinderCaches(): void {
  areaEdgeCostCache.clear();
}

function getCachedAreaTraversalCost(
  area: AreaDefinition,
  entryX: number,
  entryY: number,
  exitX: number,
  exitY: number,
  bundle: AreaColliderBundle,
  shortcutSig: string
): EdgeTraversalCacheEntry {
  const key = `${area.id}:${Math.round(entryX / 8)},${Math.round(entryY / 8)}->${Math.round(exitX / 8)},${Math.round(exitY / 8)}|${shortcutSig}`;
  const hit = areaEdgeCostCache.get(key);
  if (hit) return hit;

  const res = findInAreaWayfinderPath(area, entryX, entryY, exitX, exitY, {
    colliders: bundle.colliders,
    shortcutColliderKeys: bundle.shortcutColliderKeys,
    brokenBarricades: bundle.brokenBarricades,
  });
  const entry: EdgeTraversalCacheEntry = {
    reachable: res.reachable,
    totalCost: res.totalCost,
    usedShortcutKeys: res.usedShortcutKeys,
  };
  if (areaEdgeCostCache.size > 512) areaEdgeCostCache.clear();
  areaEdgeCostCache.set(key, entry);
  return entry;
}

function resolveTargetAreaIds(
  target: WayfinderTarget,
  registry: Partial<Record<AreaId, AreaDefinition>>
): AreaId[] {
  if (target.kind === 'point' || target.kind === 'area') {
    return registry[target.areaId] ? [target.areaId] : [];
  }
  const locDef = WORLD_MAP_LOCATION_BY_ID[target.locationId];
  if (!locDef) return [];
  return [
    locDef.primaryAreaId,
    ...locDef.areaIds.filter((id) => id !== locDef.primaryAreaId),
  ].filter((id) => Boolean(registry[id]));
}

function getBrokenGateShortcutKey(
  area: AreaDefinition,
  edge: PhysicalAreaTransitionEdge
): string | null {
  if (edge.sourceKind === 'interactable') {
    const obj = area.interactables.find((o) => o.id === edge.sourceId);
    if (obj?.requiresBrokenSetPieceId) {
      return `${area.id}:${obj.requiresBrokenSetPieceId}`;
    }
  } else {
    const ex = area.exits.find((e) => e.id === edge.sourceId);
    if (ex?.requiresBrokenSetPieceId) {
      return `${area.id}:${ex.requiresBrokenSetPieceId}`;
    }
  }
  return null;
}

function buildBlockedRouteReason(
  fromAreaId: AreaId,
  targetAreaIds: readonly AreaId[],
  options?: WayfinderWorldOptions
): string {
  const blockedHere = collectBlockedPassagesForArea(fromAreaId, options);
  const barricadeHere = blockedHere.find((b) =>
    b.reason.toLowerCase().includes('barricade')
  );
  if (barricadeHere) {
    return `${barricadeHere.reason} (${barricadeHere.label} in ${getAreaShortLabel(fromAreaId)})`;
  }

  // Check if target area is gated by a barricade in an adjacent area (e.g. Dry Root Barricade for Hollow Grotto)
  if (targetAreaIds.includes('forest_hollow_grotto')) {
    const creekBlocked = collectBlockedPassagesForArea('forest_creek_crossing', options);
    const rootBarricade = creekBlocked.find((b) =>
      b.reason.toLowerCase().includes('barricade')
    );
    if (rootBarricade) {
      return 'Sealed by Dry Root Barricade in Mossy Creek';
    }
  }

  return 'No currently open walking route from here';
}

/**
 * Layer B: Computes a full, cost-weighted, geometry-verified route from
 * `(fromAreaId, playerX, playerY)` to any `WayfinderTarget` (same-area point,
 * specific sub-area, or World Map location across districts).
 */
export function calculateWayfinderRoute(
  fromAreaId: AreaId,
  playerX: number,
  playerY: number,
  target: WayfinderTarget,
  options?: WayfinderWorldOptions
): WayfinderWorldRouteResult {
  const registry = options?.areas ?? EXPLORATION_AREAS;
  const startArea = registry[fromAreaId];
  const emptyInArea: WayfinderInAreaResult = {
    reachable: false,
    waypoints: [],
    totalCost: Number.POSITIVE_INFINITY,
    usedShortcutKeys: [],
    nextWaypoint: null,
    nextManeuver: 'start',
    nextDirection: 'here',
    nextCueText: '',
    blockedReason: null,
  };

  if (!startArea || options?.lockedAreaIds?.has(fromAreaId)) {
    return {
      reachable: false,
      arrived: false,
      target,
      fromAreaId,
      targetAreaId: fromAreaId,
      areaPath: [],
      steps: [],
      hopCount: 0,
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      inArea: emptyInArea,
      targetPoint: null,
      targetExitId: null,
      blockedReason: 'Current area is unavailable for routing',
    };
  }

  const targetAreaIds = resolveTargetAreaIds(target, registry).filter(
    (id) => !options?.lockedAreaIds?.has(id)
  );
  if (targetAreaIds.length === 0) {
    return {
      reachable: false,
      arrived: false,
      target,
      fromAreaId,
      targetAreaId: fromAreaId,
      areaPath: [],
      steps: [],
      hopCount: 0,
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      inArea: emptyInArea,
      targetPoint: null,
      targetExitId: null,
      blockedReason: 'Destination is currently inaccessible',
    };
  }

  const shortcutSig = buildShortcutStateSignature(
    options?.persistedBrokenSetPieces,
    options?.persistedRelayStates
  );

  // Build bundle for the player's current area (honoring live overrides if provided)
  const startBundle: AreaColliderBundle = options?.currentAreaColliders
    ? {
        colliders: [...options.currentAreaColliders],
        shortcutColliderKeys: new Map(options.currentAreaShortcutColliderKeys ?? []),
        brokenBarricades: collectAreaColliderBundle(startArea, {
          persistedBrokenSetPieces: options.persistedBrokenSetPieces,
          persistedRelayStates: options.persistedRelayStates,
        }).brokenBarricades,
      }
    : collectAreaColliderBundle(startArea, {
        persistedBrokenSetPieces: options?.persistedBrokenSetPieces,
        persistedRelayStates: options?.persistedRelayStates,
      });

  // Case 1: Same-area point target
  if (target.kind === 'point' && target.areaId === fromAreaId) {
    const distToPt = Math.hypot(target.x - playerX, target.y - playerY);
    if (distToPt <= WAYFINDER_PHYSICS.pointArrivalRadiusPx) {
      return {
        reachable: true,
        arrived: true,
        target,
        fromAreaId,
        targetAreaId: fromAreaId,
        areaPath: [fromAreaId],
        steps: [],
        hopCount: 0,
        totalCost: 0,
        usedShortcutKeys: [],
        inArea: {
          ...emptyInArea,
          reachable: true,
          totalCost: 0,
          nextManeuver: 'target',
          nextDirection: 'here',
          nextCueText: 'Arrived',
        },
        targetPoint: { x: target.x, y: target.y },
        targetExitId: null,
        blockedReason: null,
      };
    }

    const inArea = findInAreaWayfinderPath(
      startArea,
      playerX,
      playerY,
      target.x,
      target.y,
      {
        colliders: startBundle.colliders,
        shortcutColliderKeys: startBundle.shortcutColliderKeys,
        brokenBarricades: startBundle.brokenBarricades,
      }
    );

    if (!inArea.reachable) {
      return {
        reachable: false,
        arrived: false,
        target,
        fromAreaId,
        targetAreaId: fromAreaId,
        areaPath: [],
        steps: [],
        hopCount: 0,
        totalCost: Number.POSITIVE_INFINITY,
        usedShortcutKeys: [],
        inArea,
        targetPoint: null,
        targetExitId: null,
        blockedReason: inArea.blockedReason ?? 'No reachable path to destination point',
      };
    }

    return {
      reachable: true,
      arrived: false,
      target,
      fromAreaId,
      targetAreaId: fromAreaId,
      areaPath: [fromAreaId],
      steps: [],
      hopCount: 0,
      totalCost: inArea.totalCost,
      usedShortcutKeys: inArea.usedShortcutKeys,
      inArea,
      targetPoint: { x: target.x, y: target.y },
      targetExitId: null,
      blockedReason: null,
    };
  }

  // Case 2: Already inside target location / target area
  if (
    (target.kind === 'location' && targetAreaIds.includes(fromAreaId)) ||
    (target.kind === 'area' && target.areaId === fromAreaId)
  ) {
    return {
      reachable: true,
      arrived: true,
      target,
      fromAreaId,
      targetAreaId: fromAreaId,
      areaPath: [fromAreaId],
      steps: [],
      hopCount: 0,
      totalCost: 0,
      usedShortcutKeys: [],
      inArea: {
        ...emptyInArea,
        reachable: true,
        totalCost: 0,
        nextManeuver: 'target',
        nextDirection: 'here',
        nextCueText: 'Arrived',
      },
      targetPoint: null,
      targetExitId: null,
      blockedReason: null,
    };
  }

  // Case 3: Cross-area / multi-district Dijkstra search over live physical transitions
  const targetAreaSet = new Set<AreaId>(targetAreaIds);
  const bundles = new Map<AreaId, AreaColliderBundle>();
  bundles.set(fromAreaId, startBundle);
  const getBundle = (areaId: AreaId): AreaColliderBundle => {
    const existing = bundles.get(areaId);
    if (existing) return existing;
    const cacheKey = `${areaId}|${shortcutSig}`;
    let b = wayfinderStaticBundleCache.get(cacheKey);
    if (!b) {
      b = collectAreaColliderBundle(registry[areaId]!, {
        persistedBrokenSetPieces: options?.persistedBrokenSetPieces,
        persistedRelayStates: options?.persistedRelayStates,
      });
      if (wayfinderStaticBundleCache.size > 128) wayfinderStaticBundleCache.clear();
      wayfinderStaticBundleCache.set(cacheKey, b);
    }
    bundles.set(areaId, b);
    return b;
  };
  const getEdges = (areaId: AreaId): PhysicalAreaTransitionEdge[] => {
    const cacheKey = `${areaId}|${shortcutSig}`;
    let cachedEdges = wayfinderStaticEdgesCache.get(cacheKey);
    if (!cachedEdges) {
      cachedEdges = collectPhysicalAreaEdges(areaId, options);
      if (wayfinderStaticEdgesCache.size > 128) wayfinderStaticEdgesCache.clear();
      wayfinderStaticEdgesCache.set(cacheKey, cachedEdges);
    }
    return cachedEdges;
  };

  interface SearchState {
    areaId: AreaId;
    entryX: number;
    entryY: number;
    cost: number;
    steps: PhysicalRouteStep[];
    areaPath: AreaId[];
    shortcuts: string[];
    firstEdge: PhysicalAreaTransitionEdge | null;
    firstInArea: WayfinderInAreaResult | null;
  }

  const bestCostByArea = new Map<AreaId, number>();
  bestCostByArea.set(fromAreaId, 0);

  const open: SearchState[] = [
    {
      areaId: fromAreaId,
      entryX: playerX,
      entryY: playerY,
      cost: 0,
      steps: [],
      areaPath: [fromAreaId],
      shortcuts: [],
      firstEdge: null,
      firstInArea: null,
    },
  ];

  let bestSolution: SearchState | null = null;

  while (open.length > 0) {
    // Pop lowest-cost search state
    let bestIdx = 0;
    for (let i = 1; i < open.length; i += 1) {
      if (open[i].cost < open[bestIdx].cost) {
        bestIdx = i;
      }
    }
    const cur = open.splice(bestIdx, 1)[0];

    if (bestSolution && cur.cost >= bestSolution.cost) {
      break;
    }

    const knownBest = bestCostByArea.get(cur.areaId);
    if (knownBest !== undefined && cur.cost > knownBest + 0.01) {
      continue;
    }

    // Reached a target area?
    if (targetAreaSet.has(cur.areaId) && cur.steps.length > 0) {
      // If targeting a specific point inside the destination area, validate & add final leg cost!
      let finalExtraCost = 0;
      let finalShortcuts: string[] = [];
      let finalReachable = true;
      if (target.kind === 'point' && target.areaId === cur.areaId) {
        const destDef = registry[cur.areaId]!;
        const destBundle = getBundle(cur.areaId);
        const leg = getCachedAreaTraversalCost(
          destDef,
          cur.entryX,
          cur.entryY,
          target.x,
          target.y,
          destBundle,
          shortcutSig
        );
        finalReachable = leg.reachable;
        finalExtraCost = leg.totalCost;
        finalShortcuts = leg.usedShortcutKeys;
      }

      if (finalReachable) {
        const totalWithFinal = cur.cost + finalExtraCost;
        if (!bestSolution || totalWithFinal < bestSolution.cost) {
          bestSolution = {
            ...cur,
            cost: totalWithFinal,
            shortcuts: Array.from(new Set([...cur.shortcuts, ...finalShortcuts])),
          };
        }
      }
      continue;
    }

    const curAreaDef = registry[cur.areaId]!;
    const curBundle = getBundle(cur.areaId);
    const edges = getEdges(cur.areaId);

    // Deduplicate co-located AreaExit + transition Interactable pointing to same toAreaId
    // (keep whichever has lower distance / cleaner prompt, preferring interactable or exit cleanly)
    const seenEdges = new Set<string>();
    for (const edge of edges) {
      const destAreaDef = registry[edge.toAreaId];
      if (!destAreaDef) continue;
      if (cur.areaPath.includes(edge.toAreaId)) continue;

      const exitPt = resolveWayfinderTransitionPoint(curAreaDef, edge);
      const dedupeKey = `${edge.toAreaId}:${Math.round(exitPt.x / 40)}:${Math.round(exitPt.y / 40)}`;
      if (seenEdges.has(dedupeKey)) continue;
      seenEdges.add(dedupeKey);

      let legCost: number;
      let legShortcuts: string[];
      let firstInAreaRes: WayfinderInAreaResult | null = cur.firstInArea;

      if (cur.steps.length === 0) {
        const res = findInAreaWayfinderPath(
          curAreaDef,
          cur.entryX,
          cur.entryY,
          exitPt.x,
          exitPt.y,
          {
            colliders: curBundle.colliders,
            shortcutColliderKeys: curBundle.shortcutColliderKeys,
            brokenBarricades: curBundle.brokenBarricades,
          }
        );
        if (!res.reachable) continue;
        legCost = res.totalCost;
        legShortcuts = res.usedShortcutKeys;
        firstInAreaRes = res;
      } else {
        const cached = getCachedAreaTraversalCost(
          curAreaDef,
          cur.entryX,
          cur.entryY,
          exitPt.x,
          exitPt.y,
          curBundle,
          shortcutSig
        );
        if (!cached.reachable) continue;
        legCost = cached.totalCost;
        legShortcuts = cached.usedShortcutKeys;
      }

      const gateShortcut = getBrokenGateShortcutKey(curAreaDef, edge);
      const nextCost = cur.cost + legCost + WAYFINDER_PHYSICS.areaTransitionCost;

      const prevBestToNext = bestCostByArea.get(edge.toAreaId);
      if (prevBestToNext !== undefined && nextCost >= prevBestToNext) {
        continue;
      }
      bestCostByArea.set(edge.toAreaId, nextCost);

      const landing = resolveTransitionDestinationSpawn(
        curAreaDef,
        edge,
        destAreaDef
      );
      const nextStep: PhysicalRouteStep = {
        fromAreaId: edge.fromAreaId,
        toAreaId: edge.toAreaId,
        sourceId: edge.sourceId,
        sourceKind: edge.sourceKind,
        label: edge.label,
        fromLocationId: getMapLocationIdForArea(edge.fromAreaId),
        toLocationId: getMapLocationIdForArea(edge.toAreaId),
      };

      const nextShortcuts = new Set<string>([...cur.shortcuts, ...legShortcuts]);
      if (gateShortcut) nextShortcuts.add(gateShortcut);

      open.push({
        areaId: edge.toAreaId,
        entryX: landing.x,
        entryY: landing.y,
        cost: nextCost,
        steps: [...cur.steps, nextStep],
        areaPath: [...cur.areaPath, edge.toAreaId],
        shortcuts: Array.from(nextShortcuts),
        firstEdge: cur.firstEdge ?? edge,
        firstInArea: firstInAreaRes,
      });
    }
  }

  if (!bestSolution || !bestSolution.firstEdge || !bestSolution.firstInArea) {
    return {
      reachable: false,
      arrived: false,
      target,
      fromAreaId,
      targetAreaId: targetAreaIds[0],
      areaPath: [],
      steps: [],
      hopCount: 0,
      totalCost: Number.POSITIVE_INFINITY,
      usedShortcutKeys: [],
      inArea: emptyInArea,
      targetPoint: null,
      targetExitId: null,
      blockedReason: buildBlockedRouteReason(fromAreaId, targetAreaIds, options),
    };
  }

  const firstTargetPt = resolveWayfinderTransitionPoint(
    startArea,
    bestSolution.firstEdge
  );

  return {
    reachable: true,
    arrived: false,
    target,
    fromAreaId,
    targetAreaId: bestSolution.areaId,
    areaPath: bestSolution.areaPath,
    steps: bestSolution.steps,
    hopCount: bestSolution.steps.length,
    totalCost: bestSolution.cost,
    usedShortcutKeys: bestSolution.shortcuts,
    inArea: bestSolution.firstInArea,
    targetPoint: firstTargetPt,
    targetExitId: bestSolution.firstEdge.sourceId,
    blockedReason: null,
  };
}

/**
 * Helper that builds the active WayfinderTarget from an ExplorationState
 * (preferring explicit sub-area/point targets, falling back to location target).
 */
export function resolveActiveWayfinderTarget(
  state: Pick<ExplorationState, 'activeDestinationLocationId' | 'activeWayfinderTarget'>
): WayfinderTarget | null {
  if (state.activeWayfinderTarget) {
    return state.activeWayfinderTarget;
  }
  if (state.activeDestinationLocationId) {
    return {
      kind: 'location',
      locationId: state.activeDestinationLocationId,
    };
  }
  return null;
}

const wayfinderStaticBundleCache = new Map<string, AreaColliderBundle>();
const wayfinderStaticEdgesCache = new Map<string, PhysicalAreaTransitionEdge[]>();

interface LiveWayfinderCacheEntry {
  key: string;
  result: WayfinderWorldRouteResult | null;
}

const liveWayfinderRouteCache = new WeakMap<ExplorationState, LiveWayfinderCacheEntry>();

function buildLiveRouteCacheKey(
  state: ExplorationState,
  target: WayfinderTarget
): string {
  const targetSig =
    target.kind === 'point'
      ? `pt:${target.locationId}:${target.areaId}:${Math.round(target.x)},${Math.round(target.y)}`
      : target.kind === 'area'
        ? `area:${target.locationId}:${target.areaId}`
        : `loc:${target.locationId}`;
  // Use finer 8px cell resolution when very close to a same-area point target; 24px otherwise
  const nearPoint =
    target.kind === 'point' &&
    target.areaId === state.areaId &&
    Math.abs(state.player.x - target.x) < 120;
  const cell = nearPoint ? 8 : 48;
  const qx = Math.round(state.player.x / cell);
  const qy = Math.round(state.player.y / cell);
  const shortcutSig = buildShortcutStateSignature(
    state.persistedBrokenSetPieces,
    state.persistedRelayStates
  );
  let liveSpSig = '';
  const pieces = state.setPieces;
  if (pieces && pieces.length > 0) {
    for (let i = 0; i < pieces.length; i += 1) {
      const sp = pieces[i];
      if (sp.broken || sp.relayStatus === 'active') {
        liveSpSig += `${i}:${sp.broken ? 1 : 0}${sp.relayStatus === 'active' ? 1 : 0};`;
      }
    }
  }
  return `${state.areaId}|${qx},${qy}|${targetSig}|${shortcutSig}|${liveSpSig}`;
}

/**
 * Computes the complete live Wayfinder route for `state`, using the live runtime
 * colliders for the player's current area and persisted shortcuts across all other areas.
 * Update 2D.9 (E1): Uses a quantized WeakMap cache so walking inside an area never
 * re-runs 40-area Dijkstra on every pixel.
 */
export function computeLiveWayfinderRoute(
  state: ExplorationState
): WayfinderWorldRouteResult | null {
  const target = resolveActiveWayfinderTarget(state);
  if (!target) return null;

  const cacheKey = buildLiveRouteCacheKey(state, target);
  const cached = liveWayfinderRouteCache.get(state);
  if (cached && cached.key === cacheKey) {
    return cached.result;
  }

  const currentBundle = collectAreaColliderBundle(state.area, {
    persistedBrokenSetPieces: state.persistedBrokenSetPieces,
    persistedRelayStates: state.persistedRelayStates,
    liveState: state,
  });

  const result = calculateWayfinderRoute(
    state.areaId,
    state.player.x,
    state.player.y,
    target,
    {
      persistedBrokenSetPieces: state.persistedBrokenSetPieces,
      persistedRelayStates: state.persistedRelayStates,
      currentAreaColliders: currentBundle.colliders,
      currentAreaShortcutColliderKeys: currentBundle.shortcutColliderKeys,
    }
  );
  liveWayfinderRouteCache.set(state, { key: cacheKey, result });
  return result;
}
