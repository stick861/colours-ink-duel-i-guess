import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  MapPin,
  Moon,
  Navigation,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Users,
  Wind,
} from 'lucide-react';
import type { ExplorationWeatherSnapshot } from '../engine/arenaAtmosphere';
import { ArenaWeather, FighterId } from '../engine/types';
import {
  buildLivingTownSummary,
  filterLivingTownResidents,
  LivingTownResidentFilter,
} from '../exploration/livingTownSummary';
import {
  AreaId,
  DynamicEventHudSummary,
  ExplorationProgressHudSnapshot,
} from '../exploration/types';
import { TimeOfDayPeriod, WorldTimeSnapshot } from '../exploration/worldTime';

export interface LivingTownPanelProps {
  explorationProgress: ExplorationProgressHudSnapshot;
  worldTime: WorldTimeSnapshot;
  worldWeather?: ExplorationWeatherSnapshot;
  activeAreaId: AreaId;
  activeAvatarId: FighterId;
  characterLocations: Record<FighterId, { areaId: AreaId; locationLabel: string }>;
  discoveredAreaIds: ReadonlyArray<AreaId>;
  activeWorldEvents: ReadonlyArray<DynamicEventHudSummary>;
  activeWayfinderAreaId?: AreaId | null;
  onRouteToArea?: (areaId: AreaId) => void;
}

const RESIDENT_FILTERS: ReadonlyArray<{
  id: LivingTownResidentFilter;
  label: string;
}> = [
  { id: 'all', label: 'All Residents' },
  { id: 'familiar', label: 'Familiar Faces' },
  { id: 'playable', label: 'Playable Squad' },
];

function PeriodIcon({ period }: { period: TimeOfDayPeriod }) {
  switch (period) {
    case 'morning':
      return <Sunrise className="h-4 w-4 text-[#D97706]" />;
    case 'afternoon':
      return <Sun className="h-4 w-4 text-[#EA580C]" />;
    case 'evening':
      return <Sunset className="h-4 w-4 text-[#7C3AED]" />;
    case 'night':
      return <Moon className="h-4 w-4 text-[#334155]" />;
  }
}

function WeatherForecastIcon({ weather }: { weather: ArenaWeather }) {
  switch (weather) {
    case 'overcast':
      return <Cloud className="h-3.5 w-3.5 text-[#475569]" />;
    case 'rain':
      return <CloudRain className="h-3.5 w-3.5 text-[#1D4ED8]" />;
    case 'storm':
      return <CloudLightning className="h-3.5 w-3.5 text-[#4338CA]" />;
    case 'fog':
      return <CloudFog className="h-3.5 w-3.5 text-[#64748B]" />;
    case 'sandstorm':
      return <Wind className="h-3.5 w-3.5 text-[#C2410C]" />;
    default:
      return <Sun className="h-3.5 w-3.5 text-[#D97706]" />;
  }
}

export const LivingTownPanel: React.FC<LivingTownPanelProps> = ({
  explorationProgress,
  worldTime,
  worldWeather,
  activeAreaId,
  activeAvatarId,
  characterLocations,
  discoveredAreaIds,
  activeWorldEvents,
  activeWayfinderAreaId = null,
  onRouteToArea,
}) => {
  const [residentFilter, setResidentFilter] =
    useState<LivingTownResidentFilter>('all');

  const summary = useMemo(
    () =>
      buildLivingTownSummary({
        explorationProgress,
        worldTime,
        activeAreaId,
        activeAvatarId,
        characterLocations,
        discoveredAreaIds,
        activeWorldEvents,
      }),
    [
      explorationProgress,
      worldTime,
      activeAreaId,
      activeAvatarId,
      characterLocations,
      discoveredAreaIds,
      activeWorldEvents,
    ]
  );

  const visibleResidents = useMemo(
    () => filterLivingTownResidents(summary.residents, residentFilter),
    [summary.residents, residentFilter]
  );

  return (
    <div data-testid="field-guide-living-town-view" className="space-y-5">
      {/* Neighbourhood Clock & Optional Rhythm Card */}
      <section
        data-testid="living-town-clock-card"
        className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F766E]">
              <Clock className="h-3.5 w-3.5" />
              <span>Neighbourhood Rhythm</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <PeriodIcon period={summary.worldTime.period} />
              <span
                data-testid="living-town-clock-readout"
                className="font-display text-lg font-black tracking-tight text-[#14151C]"
              >
                {summary.worldTime.clockLabel}
              </span>
              <span className="text-xs font-extrabold text-[#475569]">
                · {summary.worldTime.periodLabel} · Day {summary.worldTime.day}
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-bold text-[#64748B]">Next Shift</div>
            <div className="font-mono-num text-xs font-extrabold text-[#14151C]">
              {summary.worldTime.nextPeriodLabel} ·{' '}
              {summary.worldTime.nextPeriodClockLabel}
            </div>
          </div>
        </div>

        {worldWeather && (
          <div
            data-testid="living-town-weather-forecast"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#14151C]/15 bg-[#FAF6EC] px-3 py-2 text-xs"
          >
            <div className="flex items-center gap-1.5 font-extrabold text-[#14151C]">
              <WeatherForecastIcon weather={worldWeather.outdoorWeather} />
              <span>
                Outside: {worldWeather.outdoorLabel}
                {!worldWeather.isOutdoor ? ' (Indoors now)' : ''}
              </span>
            </div>
            <div className="font-mono-num text-[11px] font-bold text-[#475569]">
              {worldWeather.isOverridden ? (
                <span className="text-[#0F766E]">
                  Manual Weather · {worldWeather.outdoorLabel}
                </span>
              ) : (
                <span>
                  Next Weather: {worldWeather.nextWeatherLabel} ·{' '}
                  {worldWeather.nextWeatherClockLabel}
                </span>
              )}
            </div>
          </div>
        )}

        <p className="mt-2.5 text-xs font-semibold leading-relaxed text-[#475569]">
          An optional almanac of daily routines, local happenings, and shared memories—nothing here is a checklist or completion requirement. Rest on Green&apos;s sofa or an outdoor bench anytime to pass the hours.
        </p>

        {summary.inCurrentAreaResidents.length > 0 && (
          <div
            data-testid="living-town-nearby-strip"
            className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#14151C]/12 pt-2.5 text-xs font-semibold text-[#334155]"
          >
            <span className="font-extrabold text-[#0F766E]">Nearby right now:</span>
            <span>
              {summary.inCurrentAreaResidents.map((r) => r.name).join(', ')}
            </span>
          </div>
        )}
      </section>

      {/* Happening Right Now (Active Dynamic Events in Discovered Areas Only) */}
      <section
        data-testid="living-town-happenings-section"
        className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D97706]" />
            <h3 className="font-display text-sm font-extrabold text-[#14151C]">
              Happening Right Now
            </h3>
          </div>
          <span className="text-xs font-bold text-[#64748B]">
            {summary.activeHappenings.length > 0
              ? `${summary.activeHappenings.length} active in visited areas`
              : `${summary.worldTime.periodLabel} hours`}
          </span>
        </div>

        {summary.activeHappenings.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {summary.activeHappenings.map((evt) => {
              const isRouted = activeWayfinderAreaId === evt.areaId;
              return (
                <article
                  key={evt.id}
                  data-testid={`living-town-happening-${evt.id}`}
                  className="flex items-start justify-between gap-3 rounded-xl border-2 border-[#14151C]/20 bg-[#FAF6EC] px-3.5 py-3"
                  style={{ borderLeftWidth: 5, borderLeftColor: evt.accentColor }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-extrabold text-[#14151C]">
                      {evt.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs font-semibold text-[#475569]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0 text-[#64748B]" />
                        {evt.areaName}
                      </span>
                      <span>·</span>
                      <span>Hosted by {evt.hostName}</span>
                    </div>
                    {evt.participatedToday && (
                      <div className="mt-1 text-[11px] font-extrabold text-[#0F766E]">
                        Dropped by earlier today
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 self-center">
                    {evt.isInCurrentArea ? (
                      <span className="text-[11px] font-extrabold text-[#0F766E]">
                        Here Now
                      </span>
                    ) : evt.canRouteTo && onRouteToArea ? (
                      <button
                        type="button"
                        data-testid={`living-town-route-event-${evt.id}`}
                        onClick={() => onRouteToArea(evt.areaId)}
                        className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#14151C] px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                          isRouted
                            ? 'bg-[#0F766E] text-[#FAF6EC]'
                            : 'bg-[#FFFFFF] text-[#14151C] hover:bg-[#FEF3C7]'
                        }`}
                      >
                        <Navigation className="h-3 w-3" />
                        <span>{isRouted ? 'Routed' : 'Route'}</span>
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p
            data-testid="living-town-no-happenings"
            className="mt-2.5 rounded-lg border border-[#14151C]/15 bg-[#FAF6EC] px-3.5 py-2.5 text-xs font-semibold text-[#475569]"
          >
            {summary.quietRhythmHint}
          </p>
        )}
      </section>

      {/* Neighbourhood Residents Directory */}
      <section
        data-testid="living-town-residents-section"
        className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0F766E]" />
            <h3 className="font-display text-sm font-extrabold text-[#14151C]">
              Neighbourhood Residents
            </h3>
            {summary.familiarResidentCount > 0 && (
              <span className="text-xs font-bold text-[#64748B]">
                · {summary.familiarResidentCount} familiar
              </span>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter neighbourhood residents"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border-2 border-[#14151C] bg-[#F1F5F9] p-1"
          >
            {RESIDENT_FILTERS.map((opt) => {
              const selected = residentFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`living-town-filter-${opt.id}`}
                  onClick={() => setResidentFilter(opt.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'border border-[#14151C] bg-[#14151C] text-[#FAF6EC]'
                      : 'border border-transparent text-[#475569] hover:text-[#14151C]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleResidents.length === 0 ? (
          <p
            data-testid="living-town-residents-empty"
            className="mt-3 rounded-lg border border-[#14151C]/15 bg-[#FAF6EC] px-3.5 py-3 text-xs font-semibold text-[#475569]"
          >
            Say hello around Oak Lane or Town Centre—residents you chat with, help out, or spar against will appear here.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {visibleResidents.map((resident) => {
              const isRouted =
                resident.canRouteTo &&
                activeWayfinderAreaId === resident.currentAreaId;
              const statsParts: string[] = [];
              if (resident.talkCount > 0) {
                statsParts.push(
                  resident.talkCount === 1
                    ? 'Chatted once'
                    : `Chatted ${resident.talkCount}×`
                );
              }
              if (resident.sparCount > 0) {
                statsParts.push(
                  resident.sparCount === 1
                    ? '1 spar'
                    : `${resident.sparCount} spars`
                );
              }
              if (resident.giftedSnackCount > 0) {
                statsParts.push(
                  resident.giftedSnackCount === 1
                    ? '1 snack shared'
                    : `${resident.giftedSnackCount} snacks shared`
                );
              }

              return (
                <article
                  key={resident.npcId}
                  data-testid={`living-town-resident-${resident.npcId}`}
                  data-familiarity={resident.familiarityTier}
                  className="flex flex-col justify-between gap-2 rounded-xl border-2 border-[#14151C]/20 bg-[#FAF6EC] px-3.5 py-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border-2 border-[#14151C]"
                          style={{ backgroundColor: resident.color }}
                          aria-hidden="true"
                        />
                        <h4 className="font-display text-sm font-extrabold text-[#14151C]">
                          {resident.name}
                        </h4>
                        {resident.familiarityLabel && (
                          <span
                            data-testid={`living-town-familiarity-${resident.npcId}`}
                            className="text-[11px] font-extrabold text-[#0F766E]"
                          >
                            · {resident.familiarityLabel}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                        {resident.role}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs font-bold text-[#334155]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-[#64748B]" />
                          {resident.locationLabel}
                        </span>
                        {resident.routineStyle !== 'playable' && (
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            ·{' '}
                            {resident.routineStyle === 'predictable'
                              ? 'Steady routine'
                              : 'Spontaneous'}
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#475569]">
                        {resident.activityNote}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {resident.isActiveAvatar ? (
                        <span className="text-[11px] font-extrabold text-[#15803D]">
                          Playing
                        </span>
                      ) : resident.isInCurrentArea ? (
                        <span className="text-[11px] font-extrabold text-[#0F766E]">
                          In Area
                        </span>
                      ) : resident.canRouteTo && onRouteToArea ? (
                        <button
                          type="button"
                          data-testid={`living-town-route-resident-${resident.npcId}`}
                          onClick={() => onRouteToArea(resident.currentAreaId)}
                          className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#14151C] px-2 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                            isRouted
                              ? 'bg-[#0F766E] text-[#FAF6EC]'
                              : 'bg-[#FFFFFF] text-[#14151C] hover:bg-[#E0F2FE]'
                          }`}
                        >
                          <Navigation className="h-3 w-3" />
                          <span>{isRouted ? 'Routed' : 'Route'}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {resident.hasSharedHistory && (
                    <div
                      data-testid={`living-town-memories-${resident.npcId}`}
                      className="border-t border-[#14151C]/12 pt-2 text-[11px] leading-snug"
                    >
                      {resident.memoryLabels.length > 0 && (
                        <div className="font-extrabold text-[#B45309]">
                          Remembers: {resident.memoryLabels.join(' · ')}
                        </div>
                      )}
                      {statsParts.length > 0 && (
                        <div className="mt-0.5 font-semibold text-[#64748B]">
                          {statsParts.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Community Scrapbook (Strictly Remembered Moments Only — Zero Checklist) */}
      <section
        data-testid="living-town-scrapbook-section"
        className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#7E22CE]" />
            <h3 className="font-display text-sm font-extrabold text-[#14151C]">
              Neighbourhood Scrapbook
            </h3>
          </div>
          {summary.rememberedHappenings.length > 0 && (
            <span className="text-xs font-bold text-[#64748B]">
              {summary.rememberedHappenings.length}{' '}
              {summary.rememberedHappenings.length === 1 ? 'moment' : 'moments'}{' '}
              remembered
            </span>
          )}
        </div>

        {summary.rememberedHappenings.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {summary.rememberedHappenings.map((entry) => (
              <div
                key={entry.id}
                data-testid={`living-town-scrapbook-${entry.id}`}
                className="flex items-center gap-2.5 rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#14151C]"
                  style={{ backgroundColor: entry.accentColor }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-display truncate text-xs font-extrabold text-[#14151C]">
                    {entry.title}
                  </div>
                  <div className="truncate text-[11px] font-semibold text-[#64748B]">
                    {entry.areaName} · {entry.periodSummary}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p
            data-testid="living-town-scrapbook-empty"
            className="mt-2.5 text-xs font-semibold text-[#64748B]"
          >
            Neighbourhood moments you drop by—like morning waffles, midday market stalls, or twilight fireflies—will be remembered here.
          </p>
        )}
      </section>
    </div>
  );
};
