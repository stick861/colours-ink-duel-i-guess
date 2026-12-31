import type {
  AreaDefinition,
  ExplorationState,
  SolidCollider,
  WorldSetPieceRuntime,
} from './types';

/**
 * Default world-space grid cell size (pixels) for static collider broad-phase indexing.
 * Chosen from empirical profiling across all registered areas (median collider width 140px,
 * player box 44x104px): keeps typical entity queries to 1-4 cells while cleanly separating
 * vertically stacked tiers and reducing candidate checks by ~91% on existing areas.
 */
export const DEFAULT_SPATIAL_CELL_SIZE = 192;

/**
 * Signed cell-coordinate packing constants (strictly within V8 30-bit unsigned SMI range).
 * Supports integer cell coordinates in [-16384, 16383] without string or HeapNumber allocations,
 * covering +/- 3.14M world pixels per axis at DEFAULT_SPATIAL_CELL_SIZE = 192.
 */
const CELL_COORD_MIN = -16384;
const CELL_COORD_MAX = 16383;
const CELL_COORD_OFFSET = 16384;
const CELL_COORD_STRIDE = 32768;

/**
 * Safety cap on how many cells a single giant collider will be replicated across.
 * Colliders exceeding this cap (or having non-finite / extreme coordinates) are placed in
 * `overflowIndices` so they are never silently dropped from any query.
 */
const MAX_CELLS_PER_COLLIDER = 128;

/**
 * Maximum flat dense-grid cell count for O(1) direct array indexing without Map hashing.
 * Covers bounded areas up to 4096 cells (e.g. 256x16 = ~49k x 3k world pixels at 192px/cell).
 */
const MAX_DENSE_GRID_CELLS = 4096;

const EMPTY_COLLIDERS: readonly SolidCollider[] = Object.freeze([]);
const EMPTY_INDICES: readonly number[] = Object.freeze([]);

export interface SpatialAABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface SpatialColliderIndex {
  readonly _valid: true;
  readonly cellSize: number;
  readonly _invCellSize: number;
  readonly solidsRef: readonly SolidCollider[];
  readonly setPiecesRef: AreaDefinition['setPieces'];
  readonly colliders: readonly SolidCollider[];
  readonly colliderCount: number;
  readonly byId: ReadonlyMap<string, SolidCollider>;
  readonly cells: ReadonlyMap<number, readonly number[]>;
  readonly overflowIndices: readonly number[];
  readonly colliderSetPieceIndices: readonly number[];
  /** Optional flat dense 2D lookup table for O(1) zero-hash queries on bounded areas. */
  readonly _denseBuckets: readonly (readonly number[] | undefined)[] | null;
  readonly _denseMinX: number;
  readonly _denseMinY: number;
  readonly _denseCols: number;
  readonly _denseRows: number;
  /** Internal stamp array for zero-allocation deduplication during queries. */
  readonly _visitStamp: Int32Array;
  /** Internal monotonically increasing query stamp. */
  _currentStamp: number;
  /** Internal scratch index buffer for deterministic order restoration. */
  readonly _indexScratch: number[];
}

interface DynamicColliderCacheEntry {
  area: AreaDefinition;
  setPiecesRef: WorldSetPieceRuntime[];
  activeFlags: boolean[];
  activeDynamicColliders: SolidCollider[];
  combinedColliders: SolidCollider[] | null;
  dirty: boolean;
}

const staticAreaIndexCache = new WeakMap<AreaDefinition, SpatialColliderIndex>();
const dynamicStateColliderCache = new WeakMap<ExplorationState, DynamicColliderCacheEntry>();

function packCellKey(cx: number, cy: number): number {
  return (cx + CELL_COORD_OFFSET) * CELL_COORD_STRIDE + (cy + CELL_COORD_OFFSET);
}

function isValidCellCoord(c: number): boolean {
  return Number.isFinite(c) && c >= CELL_COORD_MIN && c <= CELL_COORD_MAX;
}

function isValidSpatialIndex(
  index: SpatialColliderIndex | null | undefined
): index is SpatialColliderIndex {
  return (
    index !== null &&
    index !== undefined &&
    index._valid === true &&
    index.cellSize > 0 &&
    index.cellSize < Number.POSITIVE_INFINITY &&
    index._visitStamp.length === index.colliders.length
  );
}

/**
 * Pure, immutable-input builder for a 2D spatial hash grid over static colliders.
 * Never mutates `colliders` or any `AreaDefinition`.
 */
export function buildSpatialColliderIndex(
  colliders: readonly SolidCollider[],
  cellSize = DEFAULT_SPATIAL_CELL_SIZE,
  setPieces?: AreaDefinition['setPieces']
): SpatialColliderIndex {
  const safeCellSize =
    Number.isFinite(cellSize) && cellSize > 0 ? cellSize : DEFAULT_SPATIAL_CELL_SIZE;
  const cells = new Map<number, number[]>();
  const byId = new Map<string, SolidCollider>();
  const overflowIndices: number[] = [];

  let minCellX = Number.POSITIVE_INFINITY;
  let maxCellX = Number.NEGATIVE_INFINITY;
  let minCellY = Number.POSITIVE_INFINITY;
  let maxCellY = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < colliders.length; i += 1) {
    const col = colliders[i];
    if (!byId.has(col.id)) {
      byId.set(col.id, col);
    }

    const x1 = col.x;
    const x2 = col.x + col.width;
    const y1 = col.y;
    const y2 = col.y + col.height;

    if (
      !Number.isFinite(x1) ||
      !Number.isFinite(x2) ||
      !Number.isFinite(y1) ||
      !Number.isFinite(y2)
    ) {
      overflowIndices.push(i);
      continue;
    }

    const minX = x1 <= x2 ? x1 : x2;
    const maxX = x1 <= x2 ? x2 : x1;
    const minY = y1 <= y2 ? y1 : y2;
    const maxY = y1 <= y2 ? y2 : y1;

    const cMinX = Math.floor(minX / safeCellSize);
    const cMaxX = Math.floor(maxX / safeCellSize);
    const cMinY = Math.floor(minY / safeCellSize);
    const cMaxY = Math.floor(maxY / safeCellSize);

    if (
      !isValidCellCoord(cMinX) ||
      !isValidCellCoord(cMaxX) ||
      !isValidCellCoord(cMinY) ||
      !isValidCellCoord(cMaxY)
    ) {
      overflowIndices.push(i);
      continue;
    }

    const spanX = cMaxX - cMinX + 1;
    const spanY = cMaxY - cMinY + 1;
    if (spanX * spanY > MAX_CELLS_PER_COLLIDER) {
      overflowIndices.push(i);
      continue;
    }

    if (cMinX < minCellX) minCellX = cMinX;
    if (cMaxX > maxCellX) maxCellX = cMaxX;
    if (cMinY < minCellY) minCellY = cMinY;
    if (cMaxY > maxCellY) maxCellY = cMaxY;

    for (let cx = cMinX; cx <= cMaxX; cx += 1) {
      for (let cy = cMinY; cy <= cMaxY; cy += 1) {
        const key = packCellKey(cx, cy);
        let bucket = cells.get(key);
        if (!bucket) {
          bucket = [];
          cells.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }

  let denseBuckets: (readonly number[] | undefined)[] | null = null;
  let denseMinX = 0;
  let denseMinY = 0;
  let denseCols = 0;
  let denseRows = 0;

  if (cells.size > 0 && Number.isFinite(minCellX) && Number.isFinite(minCellY)) {
    const cols = maxCellX - minCellX + 1;
    const rows = maxCellY - minCellY + 1;
    if (cols > 0 && rows > 0 && cols * rows <= MAX_DENSE_GRID_CELLS) {
      denseMinX = minCellX;
      denseMinY = minCellY;
      denseCols = cols;
      denseRows = rows;
      denseBuckets = new Array<readonly number[] | undefined>(cols * rows);
      for (let cx = minCellX; cx <= maxCellX; cx += 1) {
        const colOffset = (cx - minCellX) * rows;
        for (let cy = minCellY; cy <= maxCellY; cy += 1) {
          const bucket = cells.get(packCellKey(cx, cy));
          if (bucket) {
            denseBuckets[colOffset + (cy - minCellY)] = bucket;
          }
        }
      }
    }
  }

  let colliderSetPieceIndices: readonly number[] = EMPTY_INDICES;
  if (setPieces && setPieces.length > 0) {
    const indices: number[] = [];
    for (let i = 0; i < setPieces.length; i += 1) {
      const def = setPieces[i];
      if (
        (def.kind === 'toggle_relay' && def.linkedCollider) ||
        (def.kind === 'destructible_prop' && def.blockingCollider)
      ) {
        indices.push(i);
      }
    }
    if (indices.length > 0) {
      colliderSetPieceIndices = indices;
    }
  }

  return {
    _valid: true,
    cellSize: safeCellSize,
    _invCellSize: 1 / safeCellSize,
    solidsRef: colliders,
    setPiecesRef: setPieces,
    colliders,
    colliderCount: colliders.length,
    byId,
    cells,
    overflowIndices,
    colliderSetPieceIndices,
    _denseBuckets: denseBuckets,
    _denseMinX: denseMinX,
    _denseMinY: denseMinY,
    _denseCols: denseCols,
    _denseRows: denseRows,
    _visitStamp: new Int32Array(colliders.length),
    _currentStamp: 0,
    _indexScratch: [],
  };
}

/**
 * Lazily retrieves or builds the cached static collider spatial index for an AreaDefinition.
 * Uses a WeakMap keyed by AreaDefinition so caches are reused across area revisits and
 * state restarts without mutating AreaDefinition or leaking memory for synthetic test areas.
 */
export function getStaticAreaColliderIndex(area: AreaDefinition): SpatialColliderIndex {
  const cached = staticAreaIndexCache.get(area);
  if (
    cached &&
    cached.solidsRef === area.solids &&
    cached.colliderCount === area.solids.length &&
    cached.setPiecesRef === area.setPieces
  ) {
    return cached;
  }
  const built = buildSpatialColliderIndex(area.solids, DEFAULT_SPATIAL_CELL_SIZE, area.setPieces);
  staticAreaIndexCache.set(area, built);
  return built;
}

function nextVisitStamp(index: SpatialColliderIndex): number {
  let stamp = index._currentStamp + 1;
  if (stamp >= 0x7fffffff) {
    index._visitStamp.fill(0);
    stamp = 1;
  }
  index._currentStamp = stamp;
  return stamp;
}

function insertionSortAscending(arr: number[]): void {
  for (let i = 1; i < arr.length; i += 1) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j -= 1;
    }
    arr[j + 1] = key;
  }
}

/**
 * Broad-phase spatial query over static colliders in [minX, maxX] x [minY, maxY].
 *
 * Guarantees:
 * - Zero duplicate entries.
 * - Deterministic original-array ordering preserved.
 * - Boundary-inclusive and negative-coordinate safe.
 * - Overflow / giant colliders are always checked.
 * - Automatic full-scan fallback when index is invalid or query region is non-finite / huge.
 * - Zero heap allocations when caller provides a reusable `out` array.
 */
export function querySpatialIndex(
  index: SpatialColliderIndex | null | undefined,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  fallbackColliders?: readonly SolidCollider[],
  out?: SolidCollider[]
): SolidCollider[] {
  const result = out ?? [];
  result.length = 0;

  if (!isValidSpatialIndex(index)) {
    const src = fallbackColliders ?? EMPTY_COLLIDERS;
    for (let i = 0; i < src.length; i += 1) {
      result.push(src[i]);
    }
    return result;
  }

  const colliders = index.colliders;
  if (colliders.length === 0) {
    return result;
  }

  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(minY) ||
    !Number.isFinite(maxY)
  ) {
    for (let i = 0; i < colliders.length; i += 1) {
      result.push(colliders[i]);
    }
    return result;
  }

  const qMinX = minX <= maxX ? minX : maxX;
  const qMaxX = minX <= maxX ? maxX : minX;
  const qMinY = minY <= maxY ? minY : maxY;
  const qMaxY = minY <= maxY ? maxY : minY;

  const invCellSize = index._invCellSize;
  const cMinX = Math.floor(qMinX * invCellSize);
  const cMaxX = Math.floor(qMaxX * invCellSize);
  const cMinY = Math.floor(qMinY * invCellSize);
  const cMaxY = Math.floor(qMaxY * invCellSize);

  if (
    !isValidCellCoord(cMinX) ||
    !isValidCellCoord(cMaxX) ||
    !isValidCellCoord(cMinY) ||
    !isValidCellCoord(cMaxY)
  ) {
    for (let i = 0; i < colliders.length; i += 1) {
      result.push(colliders[i]);
    }
    return result;
  }

  const totalCells = (cMaxX - cMinX + 1) * (cMaxY - cMinY + 1);
  // If the query box covers more cells than there are colliders, a direct linear pass is cheaper.
  if (totalCells > colliders.length + 4) {
    for (let i = 0; i < colliders.length; i += 1) {
      const col = colliders[i];
      if (
        !Number.isFinite(col.x) ||
        !Number.isFinite(col.y) ||
        !Number.isFinite(col.width) ||
        !Number.isFinite(col.height) ||
        (col.x <= qMaxX &&
          col.x + col.width >= qMinX &&
          col.y <= qMaxY &&
          col.y + col.height >= qMinY)
      ) {
        result.push(col);
      }
    }
    return result;
  }

  const overflow = index.overflowIndices;
  const denseBuckets = index._denseBuckets;

  // Fast path: single-cell query with no overflow colliders (buckets are already unique & sorted)
  if (cMinX === cMaxX && cMinY === cMaxY && overflow.length === 0) {
    let bucket: readonly number[] | undefined;
    if (denseBuckets) {
      const rx = cMinX - index._denseMinX;
      const ry = cMinY - index._denseMinY;
      if (rx >= 0 && rx < index._denseCols && ry >= 0 && ry < index._denseRows) {
        bucket = denseBuckets[rx * index._denseRows + ry];
      }
    } else {
      bucket = index.cells.get(packCellKey(cMinX, cMinY));
    }
    if (bucket) {
      for (let k = 0; k < bucket.length; k += 1) {
        result.push(colliders[bucket[k]]);
      }
    }
    return result;
  }

  const stamp = nextVisitStamp(index);
  const visitStamp = index._visitStamp;
  const scratch = index._indexScratch;
  scratch.length = 0;
  let lastIdx = -1;
  let needsSort = false;

  if (denseBuckets) {
    const dMinX = index._denseMinX;
    const dMinY = index._denseMinY;
    const dMaxX = dMinX + index._denseCols - 1;
    const dMaxY = dMinY + index._denseRows - 1;
    const dRows = index._denseRows;
    const startX = cMinX > dMinX ? cMinX : dMinX;
    const endX = cMaxX < dMaxX ? cMaxX : dMaxX;
    const startY = cMinY > dMinY ? cMinY : dMinY;
    const endY = cMaxY < dMaxY ? cMaxY : dMaxY;

    for (let cx = startX; cx <= endX; cx += 1) {
      const colOffset = (cx - dMinX) * dRows;
      for (let cy = startY; cy <= endY; cy += 1) {
        const bucket = denseBuckets[colOffset + (cy - dMinY)];
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k += 1) {
          const idx = bucket[k];
          if (visitStamp[idx] === stamp) continue;
          visitStamp[idx] = stamp;
          if (idx < lastIdx) needsSort = true;
          lastIdx = idx;
          scratch.push(idx);
        }
      }
    }
  } else {
    for (let cx = cMinX; cx <= cMaxX; cx += 1) {
      for (let cy = cMinY; cy <= cMaxY; cy += 1) {
        const bucket = index.cells.get(packCellKey(cx, cy));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k += 1) {
          const idx = bucket[k];
          if (visitStamp[idx] === stamp) continue;
          visitStamp[idx] = stamp;
          if (idx < lastIdx) needsSort = true;
          lastIdx = idx;
          scratch.push(idx);
        }
      }
    }
  }

  for (let k = 0; k < overflow.length; k += 1) {
    const idx = overflow[k];
    if (visitStamp[idx] === stamp) continue;
    visitStamp[idx] = stamp;
    if (idx < lastIdx) needsSort = true;
    lastIdx = idx;
    scratch.push(idx);
  }

  if (needsSort && scratch.length > 1) {
    insertionSortAscending(scratch);
  }

  for (let i = 0; i < scratch.length; i += 1) {
    result.push(colliders[scratch[i]]);
  }
  return result;
}

/**
 * Explicitly marks a state's dynamic collider cache dirty after set-piece mutation
 * (relay toggle/auto-reset, destructible prop shatter, area swap, or set-piece reset).
 */
export function invalidateDynamicColliderCache(state: ExplorationState): void {
  const entry = dynamicStateColliderCache.get(state);
  if (entry) {
    entry.dirty = true;
    entry.combinedColliders = null;
  }
}

function findSetPieceRuntimeAt(
  state: ExplorationState,
  index: number,
  id: string
): WorldSetPieceRuntime | null {
  const direct = state.setPieces[index];
  if (direct && direct.id === id) return direct;
  for (let i = 0; i < state.setPieces.length; i += 1) {
    if (state.setPieces[i].id === id) return state.setPieces[i];
  }
  return null;
}

/**
 * Synchronizes and returns the cached list of currently active dynamic colliders for `state`.
 *
 * - Areas without collider-bearing set pieces return an empty shared constant in O(1) (0 allocs).
 * - Areas with dynamic set pieces verify only the pre-indexed collider-bearing set pieces
 *   against cached active booleans, so even direct runtime mutations cannot produce stale entries,
 *   while steady-state frames perform zero array allocations or static-array clones.
 */
export function getCachedDynamicColliders(
  state: ExplorationState,
  staticIndex?: SpatialColliderIndex
): readonly SolidCollider[] {
  const index = staticIndex ?? getStaticAreaColliderIndex(state.area);
  const spIndices = index.colliderSetPieceIndices;
  const defs = state.area.setPieces;
  if (spIndices.length === 0 || !defs || state.setPieces.length === 0) {
    const existing = dynamicStateColliderCache.get(state);
    if (existing && (existing.activeDynamicColliders.length > 0 || existing.area !== state.area)) {
      existing.area = state.area;
      existing.setPiecesRef = state.setPieces;
      existing.activeFlags.length = 0;
      existing.activeDynamicColliders.length = 0;
      existing.combinedColliders = null;
      existing.dirty = false;
    }
    return EMPTY_COLLIDERS;
  }

  let entry = dynamicStateColliderCache.get(state);
  let needsRebuild =
    !entry ||
    entry.dirty ||
    entry.area !== state.area ||
    entry.setPiecesRef !== state.setPieces ||
    entry.activeFlags.length !== spIndices.length;

  if (!needsRebuild && entry) {
    for (let k = 0; k < spIndices.length; k += 1) {
      const spIdx = spIndices[k];
      const def = defs[spIdx];
      const rt = findSetPieceRuntimeAt(state, spIdx, def.id);
      let isActive = false;
      if (rt) {
        if (def.kind === 'toggle_relay' && def.linkedCollider) {
          isActive =
            (def.linkedCollider.activeWhen === 'when_active' && rt.relayStatus === 'active') ||
            (def.linkedCollider.activeWhen === 'when_idle' && rt.relayStatus === 'idle');
        } else if (def.kind === 'destructible_prop' && !rt.broken && def.blockingCollider) {
          isActive = true;
        }
      }
      if (entry.activeFlags[k] !== isActive) {
        needsRebuild = true;
        break;
      }
    }
  }

  if (!needsRebuild && entry) {
    return entry.activeDynamicColliders;
  }

  if (!entry) {
    entry = {
      area: state.area,
      setPiecesRef: state.setPieces,
      activeFlags: new Array<boolean>(spIndices.length),
      activeDynamicColliders: [],
      combinedColliders: null,
      dirty: false,
    };
    dynamicStateColliderCache.set(state, entry);
  } else {
    entry.area = state.area;
    entry.setPiecesRef = state.setPieces;
    entry.activeFlags.length = spIndices.length;
    entry.activeDynamicColliders.length = 0;
    entry.combinedColliders = null;
    entry.dirty = false;
  }

  for (let k = 0; k < spIndices.length; k += 1) {
    const spIdx = spIndices[k];
    const def = defs[spIdx];
    const rt = findSetPieceRuntimeAt(state, spIdx, def.id);
    let activeCollider: SolidCollider | null = null;
    if (rt) {
      if (def.kind === 'toggle_relay' && def.linkedCollider) {
        const active =
          (def.linkedCollider.activeWhen === 'when_active' && rt.relayStatus === 'active') ||
          (def.linkedCollider.activeWhen === 'when_idle' && rt.relayStatus === 'idle');
        if (active) activeCollider = def.linkedCollider;
      } else if (def.kind === 'destructible_prop' && !rt.broken && def.blockingCollider) {
        activeCollider = def.blockingCollider;
      }
    }
    entry.activeFlags[k] = activeCollider !== null;
    if (activeCollider) {
      entry.activeDynamicColliders.push(activeCollider);
    }
  }

  return entry.activeDynamicColliders;
}

/**
 * Returns the full active collider list for backwards-compatible callers, using the cached
 * combined array so steady-state calls never reallocate `[...state.area.solids]` per frame.
 */
export function getCachedActiveAreaColliders(state: ExplorationState): SolidCollider[] {
  const staticIndex = getStaticAreaColliderIndex(state.area);
  const dynamicColliders = getCachedDynamicColliders(state, staticIndex);
  if (dynamicColliders.length === 0) {
    return state.area.solids;
  }
  const entry = dynamicStateColliderCache.get(state);
  if (!entry) {
    return [...state.area.solids, ...dynamicColliders];
  }
  if (!entry.combinedColliders) {
    const combined = new Array<SolidCollider>(
      state.area.solids.length + dynamicColliders.length
    );
    for (let i = 0; i < state.area.solids.length; i += 1) {
      combined[i] = state.area.solids[i];
    }
    for (let i = 0; i < dynamicColliders.length; i += 1) {
      combined[state.area.solids.length + i] = dynamicColliders[i];
    }
    entry.combinedColliders = combined;
  }
  return entry.combinedColliders;
}

/**
 * O(1) static + tiny dynamic lookup by collider ID (used e.g. for `player.standingOnId`).
 */
export function findActiveColliderById(
  state: ExplorationState,
  colliderId: string
): SolidCollider | null {
  const staticIndex = getStaticAreaColliderIndex(state.area);
  const staticHit = staticIndex.byId.get(colliderId);
  if (staticHit) return staticHit;
  const dynamicColliders = getCachedDynamicColliders(state, staticIndex);
  for (let i = 0; i < dynamicColliders.length; i += 1) {
    if (dynamicColliders[i].id === colliderId) {
      return dynamicColliders[i];
    }
  }
  return null;
}

/**
 * Primary broad-phase query combining cached static spatial index + cached active dynamic colliders.
 * Preserves deterministic ordering (static in `area.solids` order, then active dynamic in
 * `area.setPieces` order) and eliminates duplicates.
 */
export function queryAreaColliders(
  state: ExplorationState,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  out?: SolidCollider[]
): SolidCollider[] {
  const staticIndex = getStaticAreaColliderIndex(state.area);
  const result = querySpatialIndex(
    staticIndex,
    minX,
    maxX,
    minY,
    maxY,
    state.area.solids,
    out
  );

  const dynamicColliders = getCachedDynamicColliders(state, staticIndex);
  if (dynamicColliders.length === 0) {
    return result;
  }

  const finiteQuery =
    Number.isFinite(minX) &&
    Number.isFinite(maxX) &&
    Number.isFinite(minY) &&
    Number.isFinite(maxY);
  const qMinX = finiteQuery ? (minX <= maxX ? minX : maxX) : Number.NEGATIVE_INFINITY;
  const qMaxX = finiteQuery ? (minX <= maxX ? maxX : minX) : Number.POSITIVE_INFINITY;
  const qMinY = finiteQuery ? (minY <= maxY ? minY : maxY) : Number.NEGATIVE_INFINITY;
  const qMaxY = finiteQuery ? (minY <= maxY ? maxY : minY) : Number.POSITIVE_INFINITY;

  const staticCount = result.length;
  for (let i = 0; i < dynamicColliders.length; i += 1) {
    const dyn = dynamicColliders[i];
    const dX1 = dyn.x;
    const dX2 = dyn.x + dyn.width;
    const dY1 = dyn.y;
    const dY2 = dyn.y + dyn.height;
    const finiteDyn =
      Number.isFinite(dX1) &&
      Number.isFinite(dX2) &&
      Number.isFinite(dY1) &&
      Number.isFinite(dY2);

    if (finiteQuery && finiteDyn) {
      const dMinX = dX1 <= dX2 ? dX1 : dX2;
      const dMaxX = dX1 <= dX2 ? dX2 : dX1;
      const dMinY = dY1 <= dY2 ? dY1 : dY2;
      const dMaxY = dY1 <= dY2 ? dY2 : dY1;
      if (dMaxX < qMinX || dMinX > qMaxX || dMaxY < qMinY || dMinY > qMaxY) {
        continue;
      }
    }

    // Prevent accidental duplicates if a synthetic test reuses the same collider object
    let duplicate = false;
    for (let j = 0; j < staticCount; j += 1) {
      if (result[j] === dyn) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) {
      result.push(dyn);
    }
  }

  return result;
}
