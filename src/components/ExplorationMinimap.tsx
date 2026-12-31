import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Compass,
  Flag,
  Map as MapIcon,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MINIMAP_CSS_HEIGHT,
  MINIMAP_CSS_WIDTH,
} from '../exploration/minimapRenderer';
import type {
  MinimapDirectionCue,
  MinimapNavigationSummary,
  MinimapZoomMode,
  NavigationArrivalNotice,
} from '../exploration/types';

interface ExplorationMinimapProps {
  areaName: string;
  areaSubtitle?: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  zoomMode: MinimapZoomMode;
  onToggleZoom: () => void;
  navigationSummary: MinimapNavigationSummary | null;
  navigationArrivalNotice: NavigationArrivalNotice | null;
  onOpenWorldMap: () => void;
  onClearDestination: () => void;
}

function renderDirectionIcon(dir: MinimapDirectionCue) {
  switch (dir) {
    case 'left':
      return <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />;
    case 'right':
      return <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />;
    case 'up':
      return <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />;
    case 'down':
      return <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#FB923C]" />;
    case 'here':
      return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />;
  }
}

export function formatMinimapHeaderText(
  areaName: string,
  areaSubtitle?: string | null
): { title: string; subtitle: string | null } {
  const trimmedName = areaName.trim();
  const rawSubtitle =
    areaSubtitle &&
    areaSubtitle.trim().length > 0 &&
    areaSubtitle.trim().toLowerCase() !== trimmedName.toLowerCase()
      ? areaSubtitle.trim()
      : null;

  // Avoid ugly mid-word ellipses (e.g. "Green's House — Downs...") when an area name
  // includes a floor/wing suffix after " — ".
  const dashIndex = trimmedName.indexOf(' — ');
  if (dashIndex > 0 && trimmedName.length > 18) {
    const baseName = trimmedName.slice(0, dashIndex).trim();
    const wingLabel = trimmedName.slice(dashIndex + 3).trim();
    if (rawSubtitle) {
      return {
        title: baseName,
        subtitle:
          rawSubtitle.toLowerCase() === baseName.toLowerCase()
            ? wingLabel
            : rawSubtitle,
      };
    }
    return {
      title: baseName,
      subtitle: wingLabel.length > 0 ? wingLabel : null,
    };
  }

  return {
    title: trimmedName,
    subtitle: rawSubtitle,
  };
}

export const ExplorationMinimap: React.FC<ExplorationMinimapProps> = ({
  areaName,
  areaSubtitle,
  canvasRef,
  zoomMode,
  onToggleZoom,
  navigationSummary,
  navigationArrivalNotice,
  onOpenWorldMap,
  onClearDestination,
}) => {
  const { title: displayAreaName, subtitle: cleanSubtitle } =
    formatMinimapHeaderText(areaName, areaSubtitle);

  return (
    <div
      data-testid="exploration-minimap"
      data-zoom={zoomMode}
      className="pointer-events-auto flex w-[252px] sm:w-[298px] flex-col overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#FAF6EC]/96 text-[#14151C] shadow-[4px_4px_0px_#14151C] transition-opacity duration-150"
    >
      {/* Minimap Header */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#14151C] bg-[#14151C] px-2.5 py-1.5 text-[#FAF6EC]">
        <div className="flex min-w-0 items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
          <div className="min-w-0 leading-tight">
            <div
              data-testid="minimap-area-name"
              title={areaName}
              className="font-display truncate text-[11px] font-extrabold tracking-tight text-[#FAF6EC]"
            >
              {displayAreaName}
            </div>
            {cleanSubtitle && (
              <div
                data-testid="minimap-subzone-name"
                className="truncate text-[9px] font-bold tracking-tight text-[#94A3B8]"
              >
                {cleanSubtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid="minimap-zoom-toggle-btn"
            data-zoom={zoomMode}
            onClick={onToggleZoom}
            aria-label={
              zoomMode === 'close'
                ? 'Switch minimap to Wide view'
                : 'Switch minimap to Close view'
            }
            title="Toggle minimap zoom [Z]"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#FAF6EC]/20 bg-[#FAF6EC]/12 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#E0F2FE] transition-colors duration-150 hover:bg-[#FAF6EC]/24 whitespace-nowrap cursor-pointer"
          >
            {zoomMode === 'close' ? (
              <ZoomOut className="h-2.5 w-2.5 shrink-0" />
            ) : (
              <ZoomIn className="h-2.5 w-2.5 shrink-0" />
            )}
            <span>{zoomMode === 'close' ? 'Close' : 'Wide'}</span>
          </button>
          <button
            type="button"
            data-testid="minimap-open-world-map-btn"
            onClick={onOpenWorldMap}
            aria-label="Open World Map"
            title="Open World Map [M]"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#FACC15]/35 bg-[#FACC15]/14 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FDE68A] transition-colors duration-150 hover:bg-[#FACC15]/26 whitespace-nowrap cursor-pointer"
          >
            <MapIcon className="h-2.5 w-2.5 shrink-0" />
            <span>Map</span>
          </button>
        </div>
      </div>

      {/* Live 2D Minimap Canvas Plate (driven by rAF loop, zero 60Hz React renders) */}
      <div className="relative bg-[#ECE4D2] p-1.5">
        <div className="overflow-hidden rounded-lg border border-[#14151C]/35 bg-[#14151C]/10 shadow-[inset_0_1px_2px_rgba(20,21,28,0.12)]">
          <canvas
            ref={canvasRef}
            data-testid="exploration-minimap-canvas"
            width={MINIMAP_CSS_WIDTH}
            height={MINIMAP_CSS_HEIGHT}
            style={{
              aspectRatio: `${MINIMAP_CSS_WIDTH} / ${MINIMAP_CSS_HEIGHT}`,
            }}
            className="block w-full h-auto"
          />
        </div>
      </div>

      {/* Compact Non-Colour-Only Marker Key matching exact canvas glyphs */}
      <div className="flex items-center justify-between gap-1 border-t border-[#14151C]/15 bg-[#F3ECDC] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#334155]">
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="h-2.5 w-2.5 shrink-0"
          >
            <circle cx="6" cy="6" r="5.2" fill="#FAF6EC" stroke="#14151C" strokeWidth="1.2" />
            <path d="M9.4 6L4.2 3.2L5.5 6L4.2 8.8Z" fill="#16A34A" stroke="#14151C" strokeWidth="0.8" />
          </svg>
          <span>You</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="h-2.5 w-2.5 shrink-0"
          >
            <rect
              x="3"
              y="3"
              width="6"
              height="6"
              transform="rotate(45 6 6)"
              fill="#2563EB"
              stroke="#14151C"
              strokeWidth="1.2"
            />
            <rect x="5.2" y="5.2" width="1.6" height="1.6" fill="#FFFFFF" />
          </svg>
          <span>Playable</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="h-2.5 w-2.5 shrink-0"
          >
            <circle cx="6" cy="6" r="3.6" fill="#94A3B8" stroke="#14151C" strokeWidth="1.3" />
          </svg>
          <span>NPC</span>
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="h-2.5 w-2.5 shrink-0"
          >
            <path
              d="M2.5 11V4.5A3.5 3.5 0 0 1 9.5 4.5V11Z"
              fill="#10B981"
              stroke="#14151C"
              strokeWidth="1.2"
            />
            <path d="M4.5 11V5.2A1.5 1.5 0 0 1 7.5 5.2V11Z" fill="#065F46" />
          </svg>
          <span>Exit</span>
        </span>
      </div>

      {/* Active Wayfinder Navigation Guidance Readout */}
      {navigationSummary && (
        <div
          data-testid="minimap-navigation-banner"
          data-status={navigationSummary.status}
          className={`flex items-start justify-between gap-2 border-t-2 border-[#14151C] px-2.5 py-2 text-[11px] ${
            navigationSummary.status === 'unreachable'
              ? 'bg-[#FEF2F2] text-[#991B1B]'
              : 'bg-[#14151C] text-[#FAF6EC]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {navigationSummary.status === 'unreachable' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
              ) : (
                <Flag className="h-3 w-3 shrink-0 text-[#FACC15]" />
              )}
              <span
                data-testid="minimap-nav-destination"
                className="font-display truncate text-[11px] font-extrabold"
              >
                {navigationSummary.destinationShortName}
              </span>
              {navigationSummary.status === 'routing' && (
                <span
                  data-testid="minimap-nav-hops"
                  className="shrink-0 rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 font-mono-num text-[9px] font-black text-[#FDE68A] whitespace-nowrap"
                >
                  {navigationSummary.hopCount === 0
                    ? `${Math.max(1, Math.round((navigationSummary.distancePx ?? 0) / 28))}m`
                    : `${navigationSummary.hopCount} ${
                        navigationSummary.hopCount === 1 ? 'hop' : 'hops'
                      }`}
                </span>
              )}
              {navigationSummary.status === 'routing' &&
                (navigationSummary.usedShortcutCount ?? 0) > 0 && (
                  <span className="shrink-0 rounded bg-[#166534] px-1 py-0.5 font-mono-num text-[8px] font-black uppercase text-[#DCFCE7] whitespace-nowrap">
                    Shortcut
                  </span>
                )}
            </div>

            {navigationSummary.status === 'routing' ? (
              <div
                data-testid="minimap-nav-instruction"
                className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#E2E8F0]"
              >
                {renderDirectionIcon(navigationSummary.direction)}
                <span className="truncate">
                  {navigationSummary.nextManeuver === 'jump' ||
                  navigationSummary.nextManeuver === 'drop'
                    ? `${navigationSummary.nextCueText}${
                        navigationSummary.nextAreaName
                          ? ` · ${navigationSummary.nextAreaName}`
                          : ''
                      }`
                    : navigationSummary.nextAreaName
                      ? `${navigationSummary.nextExitLabel} → ${navigationSummary.nextAreaName}`
                      : `${navigationSummary.nextCueText ?? 'Follow path'} · ${
                          navigationSummary.destinationShortName
                        }`}
                </span>
              </div>
            ) : navigationSummary.status === 'unreachable' ? (
              <div
                data-testid="minimap-nav-blocked"
                className="mt-0.5 text-[10px] font-bold leading-snug text-[#991B1B]"
              >
                {navigationSummary.blockedReason ?? 'No open walking path from here'}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            data-testid="minimap-clear-destination-btn"
            onClick={onClearDestination}
            aria-label="Clear destination"
            title="Clear destination"
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors duration-150 cursor-pointer ${
              navigationSummary.status === 'unreachable'
                ? 'border-[#DC2626]/40 bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA]'
                : 'border-[#FAF6EC]/25 bg-[#FAF6EC]/12 text-[#FAF6EC] hover:bg-[#FAF6EC]/24'
            }`}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Arrival Recognition Toast */}
      {!navigationSummary && navigationArrivalNotice && (
        <div
          data-testid="minimap-arrival-banner"
          className="flex items-center gap-1.5 border-t-2 border-[#14151C] bg-[#DCFCE7] px-2.5 py-1.5 text-[11px] font-extrabold text-[#166534]"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
          <span className="truncate">
            Arrived at {navigationArrivalNotice.locationName}!
          </span>
        </div>
      )}
    </div>
  );
};
