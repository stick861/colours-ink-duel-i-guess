import React, { useMemo, useState } from 'react';
import {
  Bus,
  Car,
  CheckCircle2,
  Compass,
  Flag,
  Footprints,
  Lock,
  Map as MapIcon,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { EXPLORATION_AREAS } from '../exploration/areas';
import {
  BUS_ROUTE_DESTINATIONS,
  FAST_TRAVEL_DESTINATIONS,
} from '../exploration/engine';
import type {
  AreaId,
  DynamicEventHudSummary,
  PersistedWayfinderTarget,
} from '../exploration/types';
import {
  calculateWayfinderRoute,
  sampleWayfinderFloorY,
  WAYFINDER_PHYSICS,
} from '../exploration/wayfinder';
import {
  buildMaskedWorldMapView,
  buildWorldMapSnapshot,
  canSetWorldMapDestination,
  getAreaShortLabel,
  WORLD_MAP_DISTRICT_BY_ID,
  WORLD_MAP_LOCATION_BY_ID,
  WORLD_MAP_VIEWBOX,
  type WorldMapIconKind,
  type WorldMapLocationId,
  type WorldMapLocationSnapshot,
} from '../exploration/worldMap';

interface WorldMapModalProps {
  currentAreaId: AreaId;
  discoveredAreaIds: AreaId[];
  persistedBrokenSetPieces?: Record<string, boolean>;
  persistedRelayStates?: Record<string, boolean>;
  activeAvatarName: string;
  activeAvatarColor: string;
  playerX?: number;
  playerY?: number;
  activeDestinationLocationId?: WorldMapLocationId | null;
  activeWayfinderTarget?: PersistedWayfinderTarget | null;
  activeWorldEvents?: DynamicEventHudSummary[];
  onSetDestination?: (locationId: WorldMapLocationId) => void;
  onSetAreaDestination?: (areaId: AreaId) => void;
  onSetPointDestination?: (x: number, y: number, label: string) => void;
  onClearDestination?: () => void;
  onClose: () => void;
}

function getTierLabel(tier: WorldMapLocationSnapshot['def']['tier']): string {
  switch (tier) {
    case 'landmark':
      return 'Major Landmark';
    case 'minor':
      return 'District Connector';
    case 'interior':
      return 'Venue Interior';
  }
}

function renderNodeGlyph(icon: WorldMapIconKind, color: string) {
  switch (icon) {
    case 'house':
      return (
        <g fill="none" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 1 L0 -7 L8 1" />
          <path d="M-6 0 V7 H6 V0" />
          <path d="M-2 7 V3 H2 V7" />
        </g>
      );
    case 'road':
      return (
        <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
          <path d="M-7 5 L-3 -5 M7 5 L3 -5" />
          <path d="M0 -4 V-1 M0 2 V5" />
        </g>
      );
    case 'school':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-9 6 H9 M-7 6 V-2 L0 -7 L7 -2 V6" />
          <path d="M-2 6 V2 H2 V6" />
          <circle cx={0} cy={-2} r={1.3} fill={color} stroke="none" />
        </g>
      );
    case 'plaza':
      return (
        <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx={0} cy={0} r={6.5} />
          <circle cx={0} cy={0} r={2.2} fill={color} stroke="none" />
        </g>
      );
    case 'shop':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 -2 H8 L6 -7 H-6 Z" />
          <path d="M-6 -2 V6 H6 V-2" />
          <path d="M-2 6 V2 H2 V6" />
        </g>
      );
    case 'arcade':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <rect x={-7} y={-5} width={14} height={10} rx={2.5} />
          <path d="M-4 0 H-1 M-2.5 -1.5 V1.5" />
          <circle cx={3} cy={-1} r={1.1} fill={color} stroke="none" />
          <circle cx={4.5} cy={1.5} r={1.1} fill={color} stroke="none" />
        </g>
      );
    case 'hall':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 -2 L0 -7 L8 -2 Z" />
          <path d="M-6 -2 V5 M0 -2 V5 M6 -2 V5 M-8 6 H8" />
        </g>
      );
    case 'desert':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 5 Q-3 -1 1 3 Q5 -2 8 5" />
          <circle cx={4} cy={-4.5} r={2.2} />
        </g>
      );
    case 'lab':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-3 -6 H3 M-2 -6 V-2 L-7 6 H7 L2 -2 V-6" />
          <path d="M-4 3 H4" />
        </g>
      );
    case 'forest':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -7 L-6 1 H6 Z" />
          <path d="M0 -2 L-7 5 H7 Z" />
          <path d="M0 5 V8" />
        </g>
      );
    case 'bridge':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 1 Q0 -5 8 1" />
          <path d="M-6 1 V5 M6 1 V5 M-8 -1 H8" />
          <path d="M-7 6.5 Q-3.5 5 0 6.5 Q3.5 8 7 6.5" />
        </g>
      );
    case 'ridge':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-9 6 L-2 -6 L3 2 L6 -2 L9 6 Z" />
          <path d="M-4.5 -1.5 L-2 -0.5 L0.5 -1.5" />
        </g>
      );
    case 'mall':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 6 V-1 Q0 -8 8 -1 V6 Z" />
          <path d="M-8 0 H8" />
          <path d="M-3 6 V2 H3 V6" />
        </g>
      );
    case 'precinct':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -7 L6.5 -4.5 V0.5 C6.5 4.2 3.6 6.4 0 7.5 C-3.6 6.4 -6.5 4.2 -6.5 0.5 V-4.5 Z" />
          <circle cx={0} cy={-0.5} r={1.8} fill={color} stroke="none" />
        </g>
      );
    case 'market':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 -1 L-6 -6 H6 L8 -1 Z" />
          <path d="M-6 -1 V6 H6 V-1" />
          <path d="M-2 -6 V-1 M2 -6 V-1" />
          <path d="M-3 3 H3" />
        </g>
      );
    case 'rooftops':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8 6 V-1 H-3 V6" />
          <path d="M-2 6 V-6 H4 V6" />
          <path d="M4 6 V1 H8 V6" />
          <path d="M1 -6 V-8" />
        </g>
      );
    case 'police':
      return (
        <g fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -7.5 L6.5 -4.5 V0.5 C6.5 4.4 3.5 6.6 0 7.6 C-3.5 6.6 -6.5 4.4 -6.5 0.5 V-4.5 Z" />
          <path d="M0 -3.2 L0.9 -0.8 L3.4 -0.8 L1.4 0.7 L2.1 3.1 L0 1.6 L-2.1 3.1 L-1.4 0.7 L-3.4 -0.8 L-0.9 -0.8 Z" fill={color} stroke="none" />
        </g>
      );
    case 'hospital':
      return (
        <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <rect x={-7} y={-7} width={14} height={14} rx={3} />
          <path d="M0 -3.8 V3.8 M-3.8 0 H3.8" />
        </g>
      );
  }
}

function buildCurvedPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curveOffset: number
): string {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cx = mx + nx * curveOffset;
  const cy = my + ny * curveOffset;
  return `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  currentAreaId,
  discoveredAreaIds,
  persistedBrokenSetPieces,
  persistedRelayStates,
  activeAvatarName,
  activeAvatarColor,
  playerX,
  playerY,
  activeDestinationLocationId = null,
  activeWayfinderTarget = null,
  activeWorldEvents = [],
  onSetDestination,
  onSetAreaDestination,
  onSetPointDestination,
  onClearDestination,
  onClose,
}) => {
  const activeEventsByLocationId = useMemo(() => {
    const map = new Map<WorldMapLocationId, DynamicEventHudSummary[]>();
    for (const evt of activeWorldEvents) {
      const matchLoc = Object.values(WORLD_MAP_LOCATION_BY_ID).find((loc) =>
        loc.areaIds.includes(evt.areaId)
      );
      if (!matchLoc) continue;
      const list = map.get(matchLoc.id) ?? [];
      list.push(evt);
      map.set(matchLoc.id, list);
    }
    return map;
  }, [activeWorldEvents]);
  const routeAccessOptions = useMemo(
    () =>
      persistedBrokenSetPieces || persistedRelayStates
        ? {
            persistedBrokenSetPieces,
            persistedRelayStates,
          }
        : undefined,
    [persistedBrokenSetPieces, persistedRelayStates]
  );

  const currentAreaDef = EXPLORATION_AREAS[currentAreaId];
  const originX =
    typeof playerX === 'number' && Number.isFinite(playerX)
      ? playerX
      : currentAreaDef?.spawn.x ?? 200;
  const originY =
    typeof playerY === 'number' && Number.isFinite(playerY)
      ? playerY
      : currentAreaDef
        ? sampleWayfinderFloorY(currentAreaDef, originX)
        : 0;

  const snapshot = useMemo(
    () =>
      buildWorldMapSnapshot(
        currentAreaId,
        discoveredAreaIds,
        BUS_ROUTE_DESTINATIONS,
        FAST_TRAVEL_DESTINATIONS,
        routeAccessOptions
      ),
    [currentAreaId, discoveredAreaIds, routeAccessOptions]
  );

  const maskedView = useMemo(() => buildMaskedWorldMapView(snapshot), [snapshot]);

  const effectiveTarget: PersistedWayfinderTarget | null = useMemo(() => {
    if (activeWayfinderTarget) return activeWayfinderTarget;
    if (activeDestinationLocationId) {
      return { kind: 'location', locationId: activeDestinationLocationId };
    }
    return null;
  }, [activeWayfinderTarget, activeDestinationLocationId]);

  const effectiveDestLocId = effectiveTarget?.locationId ?? null;

  const [selectedLocationId, setSelectedLocationId] = useState<WorldMapLocationId>(
    effectiveDestLocId && maskedView.visibleLocationById[effectiveDestLocId]
      ? effectiveDestLocId
      : snapshot.currentLocationId
  );
  const [showBusOverlay, setShowBusOverlay] = useState(false);
  const [showCarOverlay, setShowCarOverlay] = useState(false);

  // Strictly enforce that only discovered locations can ever be selected or inspected
  const selectedLocation = useMemo(
    () =>
      maskedView.visibleLocationById[selectedLocationId] ??
      maskedView.visibleLocationById[snapshot.currentLocationId] ??
      maskedView.visibleLocations[0],
    [maskedView, selectedLocationId, snapshot.currentLocationId]
  );

  const activeDestinationLocation = useMemo(
    () =>
      effectiveDestLocId
        ? maskedView.visibleLocationById[effectiveDestLocId] ?? null
        : null,
    [effectiveDestLocId, maskedView]
  );

  const activeTargetDisplayLabel = useMemo(() => {
    if (!effectiveTarget) return null;
    if (effectiveTarget.kind === 'point') return effectiveTarget.label;
    if (effectiveTarget.kind === 'area') return getAreaShortLabel(effectiveTarget.areaId);
    return activeDestinationLocation?.def.shortName ?? null;
  }, [effectiveTarget, activeDestinationLocation]);

  const selectedDistrict = WORLD_MAP_DISTRICT_BY_ID[selectedLocation.def.districtId];
  const currentDistrict = WORLD_MAP_DISTRICT_BY_ID[snapshot.currentDistrictId];
  const currentLocationDef = WORLD_MAP_LOCATION_BY_ID[snapshot.currentLocationId];

  // Live Wayfinder route calculation for the selected location (or exact active sub-area/point when inspecting it)
  const previewTarget = useMemo<PersistedWayfinderTarget>(() => {
    if (
      effectiveTarget &&
      effectiveTarget.locationId === selectedLocation.def.id &&
      effectiveTarget.kind !== 'location'
    ) {
      return effectiveTarget;
    }
    return { kind: 'location', locationId: selectedLocation.def.id };
  }, [effectiveTarget, selectedLocation.def.id]);

  const routeResult = useMemo(
    () =>
      calculateWayfinderRoute(
        currentAreaId,
        originX,
        originY,
        previewTarget,
        routeAccessOptions
      ),
    [currentAreaId, originX, originY, previewTarget, routeAccessOptions]
  );

  const activeDestRouteResult = useMemo(
    () =>
      effectiveTarget
        ? calculateWayfinderRoute(
            currentAreaId,
            originX,
            originY,
            effectiveTarget,
            routeAccessOptions
          )
        : null,
    [effectiveTarget, currentAreaId, originX, originY, routeAccessOptions]
  );

  // Set of undirected physical location-pair keys traversed by the ACTIVE marked route
  // (never lights up solid gold for an unmarked preview so players always know when a route is live)
  const activeRouteLocationPairs = useMemo(() => {
    const pairs = new Set<string>();
    const activeRoute = activeDestRouteResult?.reachable
      ? activeDestRouteResult
      : null;
    if (!activeRoute) return pairs;
    for (const step of activeRoute.steps) {
      if (step.fromLocationId === step.toLocationId) continue;
      if (
        !maskedView.visibleLocationById[step.fromLocationId] ||
        !maskedView.visibleLocationById[step.toLocationId]
      ) {
        continue;
      }
      const sorted = [step.fromLocationId, step.toLocationId].sort();
      pairs.add(`${sorted[0]}<->${sorted[1]}`);
    }
    return pairs;
  }, [activeDestRouteResult, maskedView]);

  // Same-area local landmarks for local Wayfinder routing inside the current area
  const localLandmarks = useMemo(() => {
    if (!currentAreaDef) return [];
    const items: Array<{ id: string; label: string; x: number; y: number; distM: number }> = [];
    const seenLabels = new Set<string>();
    const pushItem = (id: string, label: string, x: number, y: number) => {
      const clean = label.trim();
      if (!clean || seenLabels.has(clean.toLowerCase())) return;
      const dist = Math.hypot(x - originX, y - originY);
      if (dist < WAYFINDER_PHYSICS.pointArrivalRadiusPx + 20) return;
      seenLabels.add(clean.toLowerCase());
      items.push({ id, label: clean, x: Math.round(x), y: Math.round(y), distM: Math.max(1, Math.round(dist / 28)) });
    };

    if (currentAreaDef.subZones && currentAreaDef.subZones.length > 0) {
      for (const sz of currentAreaDef.subZones) {
        const mx = (sz.startX + sz.endX) * 0.5;
        pushItem(`sz_${sz.id}`, sz.name, mx, sampleWayfinderFloorY(currentAreaDef, mx));
      }
    }
    for (const obj of currentAreaDef.interactables) {
      if (
        obj.actionKind === 'shop' ||
        obj.actionKind === 'claw_machine' ||
        obj.actionKind === 'keepsake_shelf' ||
        obj.actionKind === 'bus_travel' ||
        obj.actionKind === 'fast_travel' ||
        obj.actionKind === 'police_board' ||
        obj.actionKind === 'arcade_high_scores' ||
        obj.actionKind === 'notice'
      ) {
        const y =
          typeof obj.anchorY === 'number'
            ? obj.anchorY
            : sampleWayfinderFloorY(currentAreaDef, obj.x);
        pushItem(`obj_${obj.id}`, obj.label, obj.x, y);
      }
    }
    return items.slice(0, 6);
  }, [currentAreaDef, originX, originY]);

  const discoveredAreaSet = useMemo(
    () => new Set<AreaId>(snapshot.discoveredAreaIds),
    [snapshot.discoveredAreaIds]
  );

  const undiscoveredSubAreaCount = Math.max(
    0,
    selectedLocation.totalAreaCount - selectedLocation.discoveredAreaCount
  );

  const destinationCheck = useMemo(
    () => canSetWorldMapDestination(snapshot, selectedLocation.def.id),
    [snapshot, selectedLocation.def.id]
  );
  const isSelectedActiveDestination =
    effectiveTarget?.locationId === selectedLocation.def.id;

  return (
    <div
      data-testid="world-map-modal"
      role="dialog"
      aria-modal="true"
      aria-label="COLOURS World Map"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#14151C]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#14151C] px-5 py-3.5 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#FAF6EC]/25 bg-[#FACC15] text-[#14151C]">
              <MapIcon className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A]">
                <span>World Atlas</span>
                <span className="text-[#64748B]">·</span>
                <span data-testid="world-map-discovery-summary">
                  {snapshot.discoveredLocationCount}/{snapshot.totalLocations} Landmarks ·{' '}
                  {snapshot.discoveredAreaIds.length}/{snapshot.totalRegisteredAreas} Areas
                </span>
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                COLOURS World Map
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              data-testid="world-map-current-badge"
              className="hidden items-center gap-2 rounded-lg border border-[#FAF6EC]/20 bg-[#1E202B] px-3 py-1.5 text-xs font-bold text-[#E2E8F0] sm:inline-flex"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#FAF6EC]"
                style={{ backgroundColor: activeAvatarColor }}
              />
              <span className="truncate max-w-[260px]">
                {activeAvatarName} at{' '}
                <strong className="text-[#FAF6EC]">{getAreaShortLabel(currentAreaId)}</strong>
                <span className="text-[#94A3B8]"> ({currentDistrict.shortName})</span>
              </span>
            </div>

            <button
              type="button"
              data-testid="world-map-close-btn"
              onClick={onClose}
              aria-label="Close world map"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#FAF6EC]/30 bg-[#1E202B] px-3 text-xs font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
              <span className="rounded bg-[#FAF6EC]/15 px-1 py-0.5 font-mono-num text-[10px]">
                M
              </span>
            </button>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1.55fr)_minmax(310px,1fr)] lg:overflow-hidden">
          {/* Left: Interactive Geographical Map */}
          <div className="flex flex-col border-b-2 border-[#14151C] bg-[#F5EFE0] lg:border-r-2 lg:border-b-0">
            {/* Map Controls & Layer Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#14151C]/15 bg-[#EFE7D4] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-extrabold text-[#14151C]">
                  <span className="h-1 w-4 rounded-full bg-[#334155]" />
                  <span>Walking Roads</span>
                </span>

                <button
                  type="button"
                  data-testid="world-map-toggle-bus"
                  aria-pressed={showBusOverlay}
                  onClick={() => setShowBusOverlay((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                    showBusOverlay
                      ? 'border-[#991B1B] bg-[#FEE2E2] text-[#991B1B] shadow-[2px_2px_0px_#991B1B]'
                      : 'border-[#14151C]/35 bg-[#FAF6EC] text-[#475569] hover:border-[#14151C] hover:text-[#14151C]'
                  }`}
                >
                  <Bus className="h-3.5 w-3.5" />
                  <span>Route 16 Bus</span>
                </button>

                <button
                  type="button"
                  data-testid="world-map-toggle-car"
                  aria-pressed={showCarOverlay}
                  onClick={() => setShowCarOverlay((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                    showCarOverlay
                      ? 'border-[#166534] bg-[#DCFCE7] text-[#166534] shadow-[2px_2px_0px_#166534]'
                      : 'border-[#14151C]/35 bg-[#FAF6EC] text-[#475569] hover:border-[#14151C] hover:text-[#14151C]'
                  }`}
                >
                  <Car className="h-3.5 w-3.5" />
                  <span>Green&apos;s Car</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTargetDisplayLabel && (
                  <div
                    data-testid="world-map-active-destination-banner"
                    className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#B45309] bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-extrabold text-[#78350F]"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>Target: {activeTargetDisplayLabel}</span>
                    {onClearDestination && (
                      <button
                        type="button"
                        data-testid="world-map-header-clear-destination"
                        onClick={onClearDestination}
                        aria-label="Clear marked destination"
                        className="ml-0.5 rounded bg-[#78350F]/15 p-0.5 hover:bg-[#78350F]/25 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  data-testid="world-map-focus-current"
                  onClick={() => setSelectedLocationId(snapshot.currentLocationId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#FEF9C3] px-2.5 py-1 text-[11px] font-extrabold text-[#14151C] hover:bg-[#FDE047] cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>You: {currentLocationDef.shortName}</span>
                </button>
              </div>
            </div>

            {/* SVG Canvas */}
            <div className="relative flex flex-1 items-center justify-center p-3 sm:p-4">
              <svg
                data-testid="world-map-svg"
                viewBox={`0 0 ${WORLD_MAP_VIEWBOX.width} ${WORLD_MAP_VIEWBOX.height}`}
                className="h-auto max-h-[520px] w-full rounded-xl border-2 border-[#14151C]/25 bg-[#FBF7EC] shadow-inner"
                role="img"
                aria-label="Interactive geographical map of COLOURS districts and landmarks"
              >
                {/* Subtle parchment cartographic grid */}
                <defs>
                  <pattern
                    id="colours-map-grid"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#14151C"
                      strokeOpacity="0.05"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect
                  x={0}
                  y={0}
                  width={WORLD_MAP_VIEWBOX.width}
                  height={WORLD_MAP_VIEWBOX.height}
                  fill="url(#colours-map-grid)"
                />

                {/* Compass Rose in open top-right quadrant (clear of Forest District pins) */}
                <g transform="translate(918, 60)" opacity={0.85}>
                  <circle
                    cx={0}
                    cy={0}
                    r={34}
                    fill="#FAF6EC"
                    stroke="#14151C"
                    strokeOpacity={0.22}
                    strokeWidth={1.5}
                  />
                  <polygon points="0,-24 5,-5 0,-9 -5,-5" fill="#14151C" />
                  <polygon points="0,24 5,5 0,9 -5,5" fill="#94A3B8" />
                  <polygon points="24,0 5,-5 9,0 5,5" fill="#94A3B8" />
                  <polygon points="-24,0 -5,-5 -9,0 -5,5" fill="#94A3B8" />
                  <text
                    x={0}
                    y={-39}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={800}
                    fill="#14151C"
                  >
                    N
                  </text>
                  <text
                    x={42}
                    y={4}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={800}
                    fill="#64748B"
                  >
                    E
                  </text>
                  <text
                    x={-42}
                    y={4}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={800}
                    fill="#64748B"
                  >
                    W
                  </text>
                  <text
                    x={0}
                    y={48}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={800}
                    fill="#64748B"
                  >
                    S
                  </text>
                </g>

                {/* District Regions (Unvisited regions are masked as Uncharted Region fog) */}
                {maskedView.districts.map((district) => {
                  const isCurrentDist = district.id === snapshot.currentDistrictId;
                  return (
                    <g
                      key={district.id}
                      data-testid={`world-map-district-${district.id}`}
                      data-discovered={district.discovered ? 'true' : 'false'}
                    >
                      <rect
                        x={district.region.x}
                        y={district.region.y}
                        width={district.region.width}
                        height={district.region.height}
                        rx={18}
                        fill={district.discovered ? district.surfaceTint : '#E2E8F0'}
                        fillOpacity={
                          !district.discovered ? 0.42 : isCurrentDist ? 0.72 : 0.48
                        }
                        stroke={district.borderTint}
                        strokeWidth={isCurrentDist ? 2.5 : 1.6}
                        strokeDasharray={isCurrentDist ? undefined : '7 5'}
                      />
                      {!district.discovered && (
                        <text
                          x={district.region.x + district.region.width * 0.5}
                          y={district.region.y + district.region.height * 0.54}
                          textAnchor="middle"
                          fontSize={district.region.width < 220 ? 10.5 : 12}
                          fontWeight={800}
                          letterSpacing="0.08em"
                          fill="#64748B"
                          fillOpacity={0.78}
                        >
                          {district.region.width < 220 ? 'UNCHARTED' : 'UNCHARTED TERRITORY'}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Physical Walking Connections (strictly between discovered locations) */}
                <g data-testid="world-map-physical-edges">
                  {maskedView.visiblePhysicalConnections.map((conn) => {
                    const a = WORLD_MAP_LOCATION_BY_ID[conn.fromLocationId];
                    const b = WORLD_MAP_LOCATION_BY_ID[conn.toLocationId];
                    const sorted = [conn.fromLocationId, conn.toLocationId].sort();
                    const pairKey = `${sorted[0]}<->${sorted[1]}`;
                    const onActiveRoute = activeRouteLocationPairs.has(pairKey);

                    return (
                      <g key={conn.id}>
                        {/* Base road stroke */}
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke={onActiveRoute ? '#14151C' : '#64748B'}
                          strokeWidth={onActiveRoute ? 11 : 6.5}
                          strokeLinecap="round"
                          strokeOpacity={conn.accessible ? 0.92 : 0.35}
                        />
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke={onActiveRoute ? '#FACC15' : '#FAF6EC'}
                          strokeWidth={onActiveRoute ? 6.5 : 2.2}
                          strokeLinecap="round"
                          strokeDasharray={onActiveRoute ? undefined : '6 6'}
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Optional Route 16 Bus Overlay (strictly between discovered stops) */}
                {showBusOverlay && (
                  <g data-testid="world-map-bus-overlay">
                    {maskedView.visibleBusConnections.map((conn) => {
                      const a = WORLD_MAP_LOCATION_BY_ID[conn.fromLocationId];
                      const b = WORLD_MAP_LOCATION_BY_ID[conn.toLocationId];
                      return (
                        <path
                          key={conn.id}
                          d={buildCurvedPath(a.x, a.y, b.x, b.y, -28)}
                          fill="none"
                          stroke="#DC2626"
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeDasharray="10 7"
                        />
                      );
                    })}
                  </g>
                )}

                {/* Optional Green's Car Overlay (strictly between discovered stops) */}
                {showCarOverlay && (
                  <g data-testid="world-map-car-overlay">
                    {maskedView.visibleCarConnections.map((conn) => {
                      const a = WORLD_MAP_LOCATION_BY_ID[conn.fromLocationId];
                      const b = WORLD_MAP_LOCATION_BY_ID[conn.toLocationId];
                      return (
                        <path
                          key={conn.id}
                          d={buildCurvedPath(a.x, a.y, b.x, b.y, 32)}
                          fill="none"
                          stroke="#16A34A"
                          strokeWidth={4}
                          strokeLinecap="round"
                          strokeDasharray="3 8"
                        />
                      );
                    })}
                  </g>
                )}

                {/* District Labels rendered cleanly above road lines with fitted badge pills */}
                <g data-testid="world-map-district-labels" pointerEvents="none">
                  {maskedView.districts.map((district) => {
                    const isNarrow = district.region.width < 200;
                    const labelText = district.displayLabel.toUpperCase();
                    const fontSize =
                      isNarrow && labelText.length > 14 ? 9.4 : isNarrow ? 10.5 : 11.5;
                    const approxCharW = fontSize * 0.67;
                    const maxPillW = district.region.width - 16;
                    const pillW = Math.min(
                      maxPillW,
                      Math.max(76, Math.round(labelText.length * approxCharW + 14))
                    );
                    const pillH = 20;
                    // Oak Lane's top edge is crossed by the woodland road; anchor its badge
                    // cleanly in the open bottom-left corner of the district box.
                    const labelX =
                      district.id === 'home_oak_lane'
                        ? district.region.x + 12
                        : isNarrow
                          ? district.region.x + (district.region.width - pillW) * 0.5
                          : district.region.x + 12;
                    const labelY =
                      district.id === 'home_oak_lane'
                        ? district.region.y + district.region.height - pillH - 10
                        : district.region.y + 8;

                    return (
                      <g key={`label-${district.id}`}>
                        <rect
                          x={labelX}
                          y={labelY}
                          width={pillW}
                          height={pillH}
                          rx={6}
                          fill={district.discovered ? '#FAF6EC' : '#F1F5F9'}
                          fillOpacity={0.92}
                        />
                        <text
                          x={labelX + pillW * 0.5}
                          y={labelY + pillH * 0.5 + 3.5}
                          textAnchor="middle"
                          fontSize={fontSize}
                          fontWeight={900}
                          letterSpacing={isNarrow ? '0.02em' : '0.05em'}
                          fill={district.accentColor}
                        >
                          {labelText}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Discovered Location Nodes ONLY (undiscovered locations are strictly withheld) */}
                {maskedView.visibleLocations.map((loc) => {
                  const district = WORLD_MAP_DISTRICT_BY_ID[loc.def.districtId];
                  const isSelected = loc.def.id === selectedLocation.def.id;
                  const isMarkedDestination =
                    activeDestinationLocation?.def.id === loc.def.id;
                  const radius = loc.def.tier === 'landmark' ? 23 : 19;
                  const fillColor = district.accentColor;
                  const iconColor = '#FAF6EC';
                  const labelY = loc.def.id === 'loc_town_hall' ? radius + 18 : radius + 17;

                  return (
                    <g
                      key={loc.def.id}
                      data-testid={`world-map-node-${loc.def.id}`}
                      data-discovered="true"
                      data-current={loc.isCurrent ? 'true' : 'false'}
                      data-destination={isMarkedDestination ? 'true' : 'false'}
                      transform={`translate(${loc.def.x}, ${loc.def.y})`}
                      onClick={() => {
                        setSelectedLocationId(loc.def.id);
                        if (
                          !loc.isCurrent &&
                          onSetDestination &&
                          canSetWorldMapDestination(snapshot, loc.def.id).allowed
                        ) {
                          onSetDestination(loc.def.id);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLocationId(loc.def.id);
                          if (
                            !loc.isCurrent &&
                            onSetDestination &&
                            canSetWorldMapDestination(snapshot, loc.def.id).allowed
                          ) {
                            onSetDestination(loc.def.id);
                          }
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${loc.def.name} — ${
                        loc.isCurrent
                          ? 'Current location'
                          : isMarkedDestination
                            ? 'Marked destination'
                            : 'Visited'
                      }`}
                      className="cursor-pointer outline-none"
                    >
                      {/* Current location halo */}
                      {loc.isCurrent && (
                        <circle
                          cx={0}
                          cy={0}
                          r={radius + 10}
                          fill={activeAvatarColor}
                          fillOpacity={0.22}
                          stroke={activeAvatarColor}
                          strokeWidth={2.5}
                        />
                      )}

                      {/* Active destination target halo */}
                      {isMarkedDestination && !loc.isCurrent && (
                        <circle
                          cx={0}
                          cy={0}
                          r={radius + 10}
                          fill="#FACC15"
                          fillOpacity={0.26}
                          stroke="#D97706"
                          strokeWidth={2.8}
                          strokeDasharray="6 3"
                        />
                      )}

                      {/* Selected highlight ring */}
                      {isSelected && (
                        <circle
                          cx={0}
                          cy={0}
                          r={radius + 5}
                          fill="none"
                          stroke="#14151C"
                          strokeWidth={3}
                        />
                      )}

                      {/* Main Node Circle */}
                      <circle
                        cx={0}
                        cy={0}
                        r={radius}
                        fill={fillColor}
                        stroke="#14151C"
                        strokeWidth={2.8}
                      />

                      {/* Glyph */}
                      {renderNodeGlyph(loc.def.icon, iconColor)}

                      {/* Phase 3: Subtle live Dynamic Event diamond marker on discovered nodes */}
                      {loc.discovered && activeEventsByLocationId.has(loc.def.id) && (
                        <g
                          data-testid={`world-map-event-dot-${loc.def.id}`}
                          transform={`translate(${radius * 0.72}, ${-radius * 0.72})`}
                        >
                          <path
                            d="M 0 -7 L 6 0 L 0 7 L -6 0 Z"
                            fill="#F59E0B"
                            stroke="#14151C"
                            strokeWidth={1.6}
                          />
                          <path
                            d="M 0 -2.6 L 2.2 0 L 0 2.6 L -2.2 0 Z"
                            fill="#FAF6EC"
                          />
                        </g>
                      )}

                      {/* Current "HERE" beacon badge */}
                      {loc.isCurrent && (
                        <g transform={`translate(0, ${-radius - 13})`}>
                          <rect
                            x={-22}
                            y={-9}
                            width={44}
                            height={17}
                            rx={6}
                            fill="#14151C"
                            stroke="#FACC15"
                            strokeWidth={1.6}
                          />
                          <text
                            x={0}
                            y={3}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontWeight={900}
                            fill="#FACC15"
                          >
                            HERE
                          </text>
                        </g>
                      )}

                      {/* Marked Destination "DEST" beacon badge */}
                      {isMarkedDestination && !loc.isCurrent && (
                        <g transform={`translate(0, ${-radius - 13})`}>
                          <rect
                            x={-24}
                            y={-9}
                            width={48}
                            height={17}
                            rx={6}
                            fill="#D97706"
                            stroke="#14151C"
                            strokeWidth={1.6}
                          />
                          <text
                            x={0}
                            y={3}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontWeight={900}
                            fill="#FAF6EC"
                          >
                            DEST
                          </text>
                        </g>
                      )}

                      {/* Grouped interior progress badge */}
                      {loc.totalAreaCount > 1 && (
                        <g transform={`translate(${radius - 2}, ${-radius + 3})`}>
                          <rect
                            x={-16}
                            y={-9}
                            width={34}
                            height={17}
                            rx={6}
                            fill="#FAF6EC"
                            stroke="#14151C"
                            strokeWidth={1.6}
                          />
                          <text
                            x={1}
                            y={3}
                            textAnchor="middle"
                            fontSize={9}
                            fontWeight={900}
                            fill="#14151C"
                          >
                            {loc.discoveredAreaCount}/{loc.totalAreaCount}
                          </text>
                        </g>
                      )}

                      {/* Blocked/Frontier passage indicator pip */}
                      {loc.blockedPassages.length > 0 && (
                        <g transform={`translate(${-radius + 2}, ${-radius + 3})`}>
                          <circle
                            cx={0}
                            cy={0}
                            r={8}
                            fill="#FEF3C7"
                            stroke="#B45309"
                            strokeWidth={1.6}
                          />
                          <text
                            x={0}
                            y={3.2}
                            textAnchor="middle"
                            fontSize={9}
                            fontWeight={900}
                            fill="#B45309"
                          >
                            !
                          </text>
                        </g>
                      )}

                      {/* Transit stop pips when overlays enabled */}
                      {showBusOverlay && loc.busStops.length > 0 && (
                        <g transform={`translate(${radius + 6}, ${radius - 6})`}>
                          <circle cx={0} cy={0} r={7.5} fill="#DC2626" stroke="#FAF6EC" strokeWidth={1.5} />
                          <text x={0} y={3} textAnchor="middle" fontSize={8} fontWeight={900} fill="#FAF6EC">
                            16
                          </text>
                        </g>
                      )}
                      {showCarOverlay && loc.carStops.length > 0 && (
                        <g
                          transform={`translate(${-radius - 6}, ${radius - 6})`}
                        >
                          <circle cx={0} cy={0} r={7.5} fill="#16A34A" stroke="#FAF6EC" strokeWidth={1.5} />
                          <text x={0} y={3} textAnchor="middle" fontSize={8} fontWeight={900} fill="#FAF6EC">
                            C
                          </text>
                        </g>
                      )}

                      {/* Crisp Label Plate */}
                      <g transform={`translate(0, ${labelY})`}>
                        <rect
                          x={-58}
                          y={-10}
                          width={116}
                          height={20}
                          rx={6}
                          fill={isSelected ? '#14151C' : '#FAF6EC'}
                          fillOpacity={isSelected ? 0.96 : 0.92}
                          stroke={
                            isMarkedDestination
                              ? '#D97706'
                              : isSelected
                                ? '#FACC15'
                                : '#14151C'
                          }
                          strokeOpacity={isSelected || isMarkedDestination ? 1 : 0.28}
                          strokeWidth={isSelected || isMarkedDestination ? 1.8 : 1.2}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={800}
                          fill={isSelected ? '#FAF6EC' : '#14151C'}
                        >
                          {loc.def.shortName}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Bottom Legend Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#14151C]/15 bg-[#EFE7D4] px-4 py-2 text-[11px] font-bold text-[#475569]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#14151C] bg-[#16A34A]" />
                  <span>Charted</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded border border-dashed border-[#64748B] bg-[#CBD5E1]" />
                  <span>Uncharted Region</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full border border-[#14151C] bg-[#FACC15]" />
                  <span>Destination</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-4 rounded-full bg-[#FACC15] ring-1 ring-[#14151C]" />
                  <span>Walking Route</span>
                </span>
              </div>
              <span
                data-testid="world-map-uncharted-hint"
                className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E4121]"
              >
                {maskedView.undiscoveredLocationCount > 0
                  ? `${maskedView.undiscoveredLocationCount} uncharted ${
                      maskedView.undiscoveredLocationCount === 1 ? 'landmark' : 'landmarks'
                    } — explore on foot to reveal`
                  : `All ${snapshot.totalLocations} landmarks charted — click any pin to set destination`}
              </span>
            </div>
          </div>

          {/* Right: Location & Live Route Inspector */}
          <aside
            data-testid="world-map-inspector"
            className="flex flex-col gap-3.5 overflow-y-auto bg-[#FAF6EC] p-4 sm:p-5"
          >
            {/* Selected Location Header Card */}
            <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0px_#14151C]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#14151C]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: selectedDistrict.surfaceTint,
                    color: selectedDistrict.accentColor,
                  }}
                >
                  {selectedDistrict.name}
                </span>

                <span
                  data-testid="world-map-inspector-status"
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    selectedLocation.isCurrent
                      ? 'bg-[#14151C] text-[#FACC15]'
                      : selectedLocation.discovered
                        ? 'bg-[#DCFCE7] text-[#166534]'
                        : 'bg-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {selectedLocation.isCurrent ? (
                    <>
                      <MapPin className="h-3 w-3" />
                      Current Location
                    </>
                  ) : selectedLocation.discovered ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      Discovered
                    </>
                  ) : (
                    'Undiscovered'
                  )}
                </span>
              </div>

              <h3
                data-testid="world-map-inspector-title"
                className="font-display mt-2 text-lg font-extrabold tracking-tight text-[#14151C]"
              >
                {selectedLocation.def.name}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                {selectedLocation.def.subtitle}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#64748B]">
                <span>{getTierLabel(selectedLocation.def.tier)}</span>
                <span>·</span>
                <span>
                  {selectedLocation.discoveredAreaCount}/{selectedLocation.totalAreaCount}{' '}
                  {selectedLocation.totalAreaCount === 1 ? 'Area' : 'Spaces'} Explored
                </span>
              </div>

              {/* Phase 3: Live Dynamic Event note for discovered locations */}
              {selectedLocation.discovered &&
                (activeEventsByLocationId.get(selectedLocation.def.id)?.length ?? 0) > 0 && (
                  <div
                    data-testid="world-map-inspector-event"
                    className="mt-3 border-t border-[#14151C]/12 pt-2.5"
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#B45309]">
                      Happening Now
                    </div>
                    {activeEventsByLocationId
                      .get(selectedLocation.def.id)!
                      .map((evt) => (
                        <div key={evt.id} className="mt-0.5">
                          <div className="font-display text-xs font-extrabold text-[#14151C]">
                            {evt.title}
                          </div>
                          <div className="text-[11px] font-semibold text-[#475569]">
                            {evt.subtitle}
                            {evt.participatedToday ? ' · Visited today' : ''}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

              {/* Destination Marking Controls */}
              {!selectedLocation.isCurrent && (onSetDestination || onClearDestination) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#14151C]/12 pt-3">
                  {isSelectedActiveDestination ? (
                    <div
                      key="active-dest-actions"
                      className="flex w-full items-center gap-2"
                    >
                      <button
                        type="button"
                        key="follow-route-btn"
                        data-testid="world-map-follow-route-btn"
                        onClick={onClose}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#22C55E] px-3 py-2 text-xs font-extrabold text-[#052E16] shadow-[2px_2px_0px_#14151C] hover:bg-[#4ADE80] cursor-pointer"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Follow Route</span>
                      </button>
                      <button
                        type="button"
                        key="clear-dest-btn"
                        data-testid="world-map-clear-destination-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onClearDestination?.();
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border-2 border-[#14151C] bg-[#FEE2E2] px-3 py-2 text-xs font-extrabold text-[#991B1B] shadow-[2px_2px_0px_#14151C] hover:bg-[#FECACA] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Clear</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      key="set-dest-btn"
                      data-testid="world-map-set-destination-btn"
                      disabled={!destinationCheck.allowed}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        if (destinationCheck.allowed) {
                          onSetDestination?.(selectedLocation.def.id);
                        }
                      }}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2 text-xs font-extrabold transition-colors ${
                        destinationCheck.allowed
                          ? 'border-[#14151C] bg-[#FACC15] text-[#14151C] shadow-[2px_2px_0px_#14151C] hover:bg-[#FDE047] cursor-pointer'
                          : 'border-[#94A3B8] bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span>
                        {activeDestinationLocation ? 'Replace Destination' : 'Set Destination'}
                      </span>
                    </button>
                  )}
                </div>
              )}
              {selectedLocation.isCurrent &&
                effectiveTarget &&
                effectiveTarget.locationId === selectedLocation.def.id && (
                  <div className="mt-3 flex items-center gap-2 border-t border-[#14151C]/12 pt-3">
                    <button
                      type="button"
                      key="follow-local-route-btn"
                      data-testid="world-map-follow-route-btn"
                      onClick={onClose}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-[#14151C] bg-[#22C55E] px-3 py-2 text-xs font-extrabold text-[#052E16] shadow-[2px_2px_0px_#14151C] hover:bg-[#4ADE80] cursor-pointer"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Follow Route to {activeTargetDisplayLabel}</span>
                    </button>
                    {onClearDestination && (
                      <button
                        type="button"
                        key="clear-local-dest-btn"
                        data-testid="world-map-clear-destination-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onClearDestination();
                        }}
                        className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border-2 border-[#14151C] bg-[#FEE2E2] px-3 py-2 text-xs font-extrabold text-[#991B1B] shadow-[2px_2px_0px_#14151C] hover:bg-[#FECACA] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                )}
            </div>

            {/* Live Physical Walking Route Card */}
            <section
              data-testid="world-map-walking-route"
              className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#14151C]">
                  <Footprints className="h-4 w-4 text-[#D97706]" />
                  <span>Wayfinder Route</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {routeResult.reachable && routeResult.usedShortcutKeys.length > 0 && (
                    <span
                      data-testid="world-map-route-shortcut-badge"
                      className="rounded-md border border-[#166534]/30 bg-[#DCFCE7] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-[#166534]"
                    >
                      Shortcut
                    </span>
                  )}
                  {routeResult.reachable && routeResult.hopCount > 0 && (
                    <span
                      data-testid="world-map-route-hops"
                      className="rounded-md border border-[#14151C]/20 bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-[#92400E]"
                    >
                      {routeResult.hopCount}{' '}
                      {routeResult.hopCount === 1 ? 'Area' : 'Areas'}
                    </span>
                  )}
                </div>
              </div>

              {routeResult.arrived ? (
                <p className="mt-2 text-xs font-semibold text-[#166534]">
                  You are currently here in{' '}
                  <strong className="font-extrabold text-[#14151C]">
                    {getAreaShortLabel(currentAreaId)}
                  </strong>
                  . Pick a room or local landmark below to route inside this location.
                </p>
              ) : routeResult.reachable && routeResult.steps.length === 0 && previewTarget.kind === 'point' ? (
                <div className="mt-2 rounded-lg border border-[#14151C]/12 bg-[#FAF6EC] px-2.5 py-2 text-xs font-semibold text-[#14151C]">
                  Same-area route to <strong>{previewTarget.label}</strong> ({Math.max(1, Math.round(routeResult.totalCost / 28))}m · {routeResult.inArea.nextCueText})
                </div>
              ) : routeResult.reachable ? (
                <ol className="mt-2.5 space-y-1.5">
                  {routeResult.steps.map((step, idx) => {
                    const stepDiscovered = discoveredAreaSet.has(step.toAreaId);
                    return (
                      <li
                        key={`${step.fromAreaId}-${step.toAreaId}-${step.sourceId}`}
                        className="flex items-start gap-2 rounded-lg border border-[#14151C]/12 bg-[#FAF6EC] px-2.5 py-1.5 text-xs"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#14151C] font-mono-num text-[10px] font-black text-[#FACC15]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 leading-snug">
                          <div className="font-extrabold text-[#14151C]">
                            {stepDiscovered ? getAreaShortLabel(step.toAreaId) : 'Uncharted Area'}
                          </div>
                          <div className="text-[11px] font-semibold text-[#64748B]">
                            via {stepDiscovered ? step.label : 'Uncharted Path'}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="mt-2 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-2.5 py-2 text-xs font-semibold text-[#991B1B]">
                  {routeResult.blockedReason ??
                    'No currently open walking route from your location. Check for locked doors or barricades along the way.'}
                </div>
              )}
            </section>

            {/* Grouped Spaces / Interiors with direct sub-area routing */}
            {selectedLocation.totalAreaCount > 1 && (
              <section
                data-testid="world-map-subareas"
                className="rounded-xl border-2 border-[#14151C]/25 bg-[#FFFFFF] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#14151C]">
                    <Navigation className="h-3.5 w-3.5 text-[#2563EB]" />
                    <span>Grouped Spaces</span>
                  </div>
                  <span className="font-mono-num text-[10px] font-extrabold text-[#475569]">
                    {selectedLocation.discoveredAreaCount}/{selectedLocation.totalAreaCount}
                  </span>
                </div>

                {selectedLocation.discoveredAreaCount > 0 ? (
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1">
                    {selectedLocation.def.subAreas
                      .filter((sub) => discoveredAreaSet.has(sub.areaId))
                      .map((sub) => {
                        const isExactCurrent = sub.areaId === currentAreaId;
                        const isSubActiveTarget =
                          effectiveTarget?.kind === 'area' &&
                          effectiveTarget.areaId === sub.areaId;
                        return (
                          <li
                            key={sub.areaId}
                            className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              isExactCurrent
                                ? 'border border-[#14151C] bg-[#FEF9C3] text-[#14151C]'
                                : isSubActiveTarget
                                  ? 'border border-[#D97706] bg-[#FEF3C7] text-[#78350F]'
                                  : 'bg-[#F8FAFC] text-[#334155]'
                            }`}
                          >
                            <div className="min-w-0 truncate">
                              <span className="truncate">{sub.label}</span>
                              {!isExactCurrent && sub.group && (
                                <span className="ml-1.5 text-[10px] font-semibold text-[#64748B]">
                                  · {sub.group}
                                </span>
                              )}
                            </div>
                            {isExactCurrent ? (
                              <span className="shrink-0 rounded bg-[#14151C] px-1.5 py-0.5 font-mono-num text-[9px] font-black text-[#FACC15]">
                                HERE
                              </span>
                            ) : isSubActiveTarget && onClearDestination ? (
                              <button
                                type="button"
                                key={`clear-sub-${sub.areaId}`}
                                data-testid={`world-map-clear-subarea-${sub.areaId}`}
                                onClick={(e) => {
                                  e.currentTarget.blur();
                                  onClearDestination();
                                }}
                                className="shrink-0 rounded border border-[#991B1B]/40 bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#991B1B] hover:bg-[#FECACA] cursor-pointer"
                              >
                                Clear
                              </button>
                            ) : onSetAreaDestination ? (
                              <button
                                type="button"
                                key={`route-sub-${sub.areaId}`}
                                data-testid={`world-map-route-subarea-${sub.areaId}`}
                                onClick={(e) => {
                                  e.currentTarget.blur();
                                  onSetAreaDestination(sub.areaId);
                                }}
                                className="shrink-0 rounded border border-[#14151C] bg-[#FACC15] px-2 py-0.5 text-[10px] font-extrabold text-[#14151C] hover:bg-[#FDE047] cursor-pointer"
                              >
                                Route
                              </button>
                            ) : null}
                          </li>
                        );
                      })}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-[#64748B]">
                    No interior spaces discovered yet. Visit this landmark on foot to chart its
                    rooms.
                  </p>
                )}

                {undiscoveredSubAreaCount > 0 && (
                  <div className="mt-2 border-t border-[#14151C]/10 pt-2 text-[11px] font-semibold text-[#64748B]">
                    +{undiscoveredSubAreaCount} unexplored{' '}
                    {undiscoveredSubAreaCount === 1 ? 'space' : 'spaces'} remaining inside
                  </div>
                )}
              </section>
            )}

            {/* Local Landmarks for same-area Wayfinder routing */}
            {selectedLocation.isCurrent && localLandmarks.length > 0 && onSetPointDestination && (
              <section
                data-testid="world-map-local-landmarks"
                className="rounded-xl border-2 border-[#14151C]/25 bg-[#FFFFFF] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#14151C]">
                    <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>Local Landmarks</span>
                  </div>
                  <span className="font-mono-num text-[10px] font-extrabold text-[#64748B]">
                    {getAreaShortLabel(currentAreaId)}
                  </span>
                </div>
                <ul className="mt-2 space-y-1">
                  {localLandmarks.map((lm) => {
                    const isActivePt =
                      effectiveTarget?.kind === 'point' &&
                      effectiveTarget.areaId === currentAreaId &&
                      effectiveTarget.label === lm.label;
                    return (
                      <li
                        key={lm.id}
                        className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1 text-xs font-bold ${
                          isActivePt
                            ? 'border border-[#D97706] bg-[#FEF3C7] text-[#78350F]'
                            : 'bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        <div className="min-w-0 truncate">
                          <span className="truncate">{lm.label}</span>
                          <span className="ml-1.5 font-mono-num text-[10px] font-semibold text-[#64748B]">
                            {lm.distM}m
                          </span>
                        </div>
                        {isActivePt && onClearDestination ? (
                          <button
                            type="button"
                            key={`clear-pt-${lm.id}`}
                            data-testid={`world-map-clear-point-${lm.id}`}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              onClearDestination();
                            }}
                            className="shrink-0 rounded border border-[#991B1B]/40 bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#991B1B] hover:bg-[#FECACA] cursor-pointer"
                          >
                            Clear
                          </button>
                        ) : (
                          <button
                            type="button"
                            key={`route-pt-${lm.id}`}
                            data-testid={`world-map-route-point-${lm.id}`}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              onSetPointDestination(lm.x, lm.y, lm.label);
                            }}
                            className="shrink-0 rounded border border-[#14151C] bg-[#FACC15] px-2 py-0.5 text-[10px] font-extrabold text-[#14151C] hover:bg-[#FDE047] cursor-pointer"
                          >
                            Route
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Locked & Frontier Passages */}
            {selectedLocation.blockedPassages.length > 0 && (
              <section
                data-testid="world-map-blocked-passages"
                className="rounded-xl border-2 border-[#B45309]/45 bg-[#FFFBEB] p-3.5"
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#92400E]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Locked / Frontier Passages</span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {selectedLocation.blockedPassages.map((passage) => (
                    <li
                      key={`${passage.areaId}-${passage.sourceId}`}
                      className="rounded-lg border border-[#F59E0B]/35 bg-[#FFFFFF]/80 px-2.5 py-1.5 text-xs"
                    >
                      <div className="font-extrabold text-[#78350F]">{passage.label}</div>
                      <div className="text-[11px] font-semibold text-[#92400E]">
                        {passage.reason} ({getAreaShortLabel(passage.areaId)})
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Separate Transit Services Card */}
            <section
              data-testid="world-map-transit-panel"
              className="rounded-xl border-2 border-[#14151C]/25 bg-[#FFFFFF] p-3.5"
            >
              <div className="font-display text-xs font-extrabold uppercase tracking-wider text-[#14151C]">
                Transit Services
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                Separate from walking routes — board in-world at stops or Green&apos;s Car.
              </p>

              <div className="mt-2.5 space-y-2">
                <div className="flex items-start gap-2 rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2]/70 px-2.5 py-1.5 text-xs">
                  <Bus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#991B1B]">Route 16 Bus</div>
                    {selectedLocation.busStops.length > 0 ? (
                      <div className="text-[11px] font-semibold text-[#7F1D1D]">
                        {selectedLocation.busStops.map((s) => s.label).join(' · ')}
                      </div>
                    ) : (
                      <div className="text-[11px] font-semibold text-[#64748B]">
                        No direct bus stop at this location
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-[#16A34A]/25 bg-[#F0FDF4]/80 px-2.5 py-1.5 text-xs">
                  <Car className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#166534]">Green&apos;s Car</div>
                    {selectedLocation.carStops.length > 0 ? (
                      <div className="text-[11px] font-semibold text-[#14532D]">
                        {selectedLocation.carStops.map((s) => s.label).join(' · ')}
                      </div>
                    ) : (
                      <div className="text-[11px] font-semibold text-[#64748B]">
                        No car drop-off directly here
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};
