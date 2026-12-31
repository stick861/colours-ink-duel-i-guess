import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Gift,
  Home,
  KeyRound,
  Lock,
  Sparkles,
  Sun,
  Trophy,
  Wallet,
} from 'lucide-react';
import type { ExplorationWeatherSnapshot } from '../engine/arenaAtmosphere';
import { FighterId } from '../engine/types';
import {
  ALL_EXPLORATION_ACTIVITIES,
  countCore2D2CompletedActivities,
  formatActivityTimeMs,
  formatMedalLabel,
} from '../exploration/activities';
import {
  EXPLORATION_ERRANDS,
  OPTIONAL_2D3_EXPLORATION_ERRANDS,
} from '../exploration/errands';
import {
  ALL_FIELD_GUIDE_STAMPS,
  ALL_MONEY_MILESTONES,
  formatPounds,
  getNextMoneyMilestone,
  PERSISTENT_SHORTCUT_CATALOG,
} from '../exploration/fieldGuide';
import { buildMasterySummary } from '../exploration/masterySummary';
import { ALL_QUIET_MOMENTS } from '../exploration/quietMoments';
import { ALL_KEEPSAKES, ALL_PLUSHIES } from '../exploration/shops';
import {
  AreaId,
  DynamicEventHudSummary,
  ExplorationErrandId,
  ExplorationProgressHudSnapshot,
  FieldGuideStampCategory,
} from '../exploration/types';
import {
  buildWorldTimeSnapshot,
  DEFAULT_WORLD_DAY,
  DEFAULT_WORLD_MINUTES,
  WorldTimeSnapshot,
} from '../exploration/worldTime';
import { LivingTownPanel } from './LivingTownPanel';

interface FieldGuidePanelProps {
  explorationProgress: ExplorationProgressHudSnapshot;
  worldTime?: WorldTimeSnapshot;
  worldWeather?: ExplorationWeatherSnapshot;
  activeAreaId?: AreaId;
  activeAvatarId?: FighterId;
  characterLocations?: Record<FighterId, { areaId: AreaId; locationLabel: string }>;
  discoveredAreaIds?: ReadonlyArray<AreaId>;
  activeWorldEvents?: ReadonlyArray<DynamicEventHudSummary>;
  activeWayfinderAreaId?: AreaId | null;
  onRouteToArea?: (areaId: AreaId) => void;
}

type FilterCategory = 'all' | FieldGuideStampCategory;
type GuideViewTab = 'overview' | 'mastery' | 'living_town';

const FILTER_OPTIONS: ReadonlyArray<{ id: FilterCategory; label: string }> = [
  { id: 'all', label: 'All Stamps' },
  { id: 'districts', label: 'Districts' },
  { id: 'activities', label: 'Activities' },
  { id: 'discoveries', label: 'Discoveries' },
  { id: 'encounters', label: 'Street Stories' },
];

export const FieldGuidePanel: React.FC<FieldGuidePanelProps> = ({
  explorationProgress,
  worldTime,
  worldWeather,
  activeAreaId = 'greens_living_room',
  activeAvatarId = 'green',
  characterLocations,
  discoveredAreaIds,
  activeWorldEvents,
  activeWayfinderAreaId = null,
  onRouteToArea,
}) => {
  const [activeTab, setActiveTab] = useState<GuideViewTab>('overview');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');

  const resolvedWorldTime = useMemo(
    () =>
      worldTime ??
      buildWorldTimeSnapshot(DEFAULT_WORLD_MINUTES, DEFAULT_WORLD_DAY),
    [worldTime]
  );

  const resolvedCharacterLocations = useMemo<
    Record<FighterId, { areaId: AreaId; locationLabel: string }>
  >(
    () =>
      characterLocations ?? {
        green: { areaId: 'greens_living_room', locationLabel: "Green's Living Room" },
        blue: { areaId: 'greens_living_room', locationLabel: "Green's Living Room" },
        black: { areaId: 'greens_house_upstairs', locationLabel: 'Upstairs Hallway' },
        orange: { areaId: 'the_arcade', locationLabel: 'The Arcade' },
        red: { areaId: 'sandy_desert', locationLabel: 'Sandy Desert' },
        white: { areaId: 'sandy_desert', locationLabel: 'Sandy Desert' },
      },
    [characterLocations]
  );

  const earnedStampSet = useMemo(
    () => new Set(explorationProgress.fieldGuideStamps),
    [explorationProgress.fieldGuideStamps]
  );

  const unlockedMilestoneSet = useMemo(
    () => new Set(explorationProgress.unlockedMoneyMilestones),
    [explorationProgress.unlockedMoneyMilestones]
  );

  const ownedKeepsakeSet = useMemo(
    () => new Set(explorationProgress.ownedKeepsakeIds),
    [explorationProgress.ownedKeepsakeIds]
  );

  const ownedPlushieSet = useMemo(
    () => new Set(explorationProgress.ownedPlushieIds),
    [explorationProgress.ownedPlushieIds]
  );

  const seenQuietMomentSet = useMemo(
    () => new Set(explorationProgress.seenQuietMomentIds),
    [explorationProgress.seenQuietMomentIds]
  );

  const mastery = useMemo(
    () => buildMasterySummary(explorationProgress),
    [explorationProgress]
  );

  const nextMilestone = useMemo(
    () =>
      getNextMoneyMilestone(
        explorationProgress.lifetimePoundsEarned,
        explorationProgress.unlockedMoneyMilestones
      ),
    [
      explorationProgress.lifetimePoundsEarned,
      explorationProgress.unlockedMoneyMilestones,
    ]
  );

  const milestoneProgressPct = useMemo(() => {
    if (!nextMilestone) return 100;
    const prevThreshold =
      ALL_MONEY_MILESTONES.filter(
        (m) => m.thresholdPounds < nextMilestone.thresholdPounds
      ).reduce((max, m) => Math.max(max, m.thresholdPounds), 0);
    const span = Math.max(1, nextMilestone.thresholdPounds - prevThreshold);
    const earned = Math.max(
      0,
      explorationProgress.lifetimePoundsEarned - prevThreshold
    );
    return Math.min(100, Math.round((earned / span) * 100));
  }, [explorationProgress.lifetimePoundsEarned, nextMilestone]);

  const filteredStamps = useMemo(() => {
    if (activeCategory === 'all') return ALL_FIELD_GUIDE_STAMPS;
    return ALL_FIELD_GUIDE_STAMPS.filter(
      (stamp) => stamp.category === activeCategory
    );
  }, [activeCategory]);

  const shortcutStatuses = useMemo(
    () =>
      PERSISTENT_SHORTCUT_CATALOG.map((item) => ({
        ...item,
        unlocked:
          item.kind === 'relay'
            ? Boolean(explorationProgress.persistedRelayStates[item.key])
            : Boolean(explorationProgress.persistedBrokenSetPieces[item.key]),
      })),
    [
      explorationProgress.persistedBrokenSetPieces,
      explorationProgress.persistedRelayStates,
    ]
  );

  const unlockedShortcutCount = shortcutStatuses.filter((s) => s.unlocked).length;
  const activeWorldFlagCount = Object.values(
    explorationProgress.worldFlags
  ).filter(Boolean).length;
  const allStampsEarned =
    explorationProgress.totalStamps > 0 &&
    explorationProgress.fieldGuideStamps.length >= explorationProgress.totalStamps;

  return (
    <div data-testid="field-guide-panel" className="space-y-5">
      {/* Top Sub-Tab Switcher: Core 2D.2 Field Guide vs Update 2D.3 Mastery */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Field Guide sections"
          className="inline-flex rounded-xl border-2 border-[#14151C] bg-[#EFE9DA] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            data-testid="field-guide-tab-overview"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-[#14151C] text-[#FAF6EC]'
                : 'text-[#475569] hover:text-[#14151C]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Field Guide ({explorationProgress.fieldGuideStamps.length}/24)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mastery'}
            data-testid="field-guide-tab-mastery"
            onClick={() => setActiveTab('mastery')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'mastery'
                ? 'bg-[#7E22CE] text-[#FAF6EC]'
                : 'text-[#475569] hover:text-[#14151C]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Mastery</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'living_town'}
            data-testid="field-guide-tab-living-town"
            onClick={() => setActiveTab('living_town')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'living_town'
                ? 'bg-[#0F766E] text-[#FAF6EC]'
                : 'text-[#475569] hover:text-[#14151C]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Living Town</span>
          </button>
        </div>

        <span className="font-mono-num text-xs font-bold text-[#64748B]">
          Wallet: {formatPounds(explorationProgress.pounds)} · Shelf:{' '}
          {mastery.shelfItemsOwned}/{mastery.totalShelfSlots}
        </span>
      </div>

      {activeTab === 'living_town' ? (
        <LivingTownPanel
          explorationProgress={explorationProgress}
          worldTime={resolvedWorldTime}
          worldWeather={worldWeather}
          activeAreaId={activeAreaId}
          activeAvatarId={activeAvatarId}
          characterLocations={resolvedCharacterLocations}
          discoveredAreaIds={
            discoveredAreaIds ?? explorationProgress.visitedExplorationAreaIds
          }
          activeWorldEvents={activeWorldEvents ?? []}
          activeWayfinderAreaId={activeWayfinderAreaId}
          onRouteToArea={onRouteToArea}
        />
      ) : activeTab === 'mastery' ? (
        <div data-testid="field-guide-mastery-view" className="space-y-5">
          {mastery.isMasteryComplete && (
            <div
              data-testid="mastery-complete-banner"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#14151C] bg-[#F3E8FF] px-4 py-3 text-[#14151C] shadow-[4px_4px_0px_#14151C]"
            >
              <div className="flex items-center gap-2.5">
                <Trophy className="h-5 w-5 shrink-0 text-[#7E22CE]" />
                <div>
                  <div className="font-display text-sm font-black">
                    Neighbourhood Mastery Complete!
                  </div>
                  <p className="text-xs font-semibold text-[#581C87]">
                    All 6 Gold medals, all 15 Keepsake Shelf collectibles, both bonus errands, all 6 bedroom quiet moments, and all 8 persistent shortcuts are complete.
                  </p>
                </div>
              </div>
              <span className="rounded-lg border-2 border-[#14151C] bg-[#14151C] px-2.5 py-1 font-mono-num text-xs font-black text-[#FACC15]">
                100% MASTERY
              </span>
            </div>
          )}

          {/* Top 4 Mastery Pillar Cards */}
          <section
            data-testid="mastery-summary-grid"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#14151C]">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                <Trophy className="h-3.5 w-3.5" />
                <span>Gold Medals</span>
              </div>
              <div
                data-testid="mastery-gold-count"
                className="font-mono-num mt-1 text-2xl font-black text-[#14151C]"
              >
                {mastery.goldMedalsEarned}/{mastery.totalActivities}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                {mastery.anyMedalsEarned}/{mastery.totalActivities} courses medalled
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#14151C]">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#E11D48]">
                <Gift className="h-3.5 w-3.5" />
                <span>Keepsake Shelf</span>
              </div>
              <div
                data-testid="mastery-shelf-count"
                className="font-mono-num mt-1 text-2xl font-black text-[#14151C]"
              >
                {mastery.shelfItemsOwned}/{mastery.totalShelfSlots}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                {mastery.keepsakesOwned}/{mastery.totalKeepsakes} keepsakes ·{' '}
                {mastery.plushiesOwned}/{mastery.totalPlushies} plushies
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#14151C]">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0D9488]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Bonus Errands</span>
              </div>
              <div
                data-testid="mastery-errands-count"
                className="font-mono-num mt-1 text-2xl font-black text-[#14151C]"
              >
                {mastery.optionalErrandsCompleted}/{mastery.totalOptionalErrands}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                Turquoise &amp; Cyan favours
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#14151C]">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7E22CE]">
                <Home className="h-3.5 w-3.5" />
                <span>Quiet Moments</span>
              </div>
              <div
                data-testid="mastery-moments-count"
                className="font-mono-num mt-1 text-2xl font-black text-[#14151C]"
              >
                {mastery.quietMomentsSeen}/{mastery.totalQuietMoments}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                Green&apos;s House bedrooms
              </div>
            </div>
          </section>

          {/* Activity Mastery across all 6 Timed Courses */}
          <section
            data-testid="mastery-activities-section"
            className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#B45309]" />
                <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                  Timed Activity Medals &amp; Personal Bests
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {mastery.goldMedalsEarned}/{mastery.totalActivities} Gold
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ALL_EXPLORATION_ACTIVITIES.map((act) => {
                const medal = explorationProgress.activityMedals[act.id];
                const bestMs = explorationProgress.activityBestTimesMs[act.id];
                const charMap =
                  explorationProgress.activityBestTimesByCharMs[act.id] ?? {};
                const charCount = Object.keys(charMap).length;
                const medalBadgeClass =
                  medal === 'gold'
                    ? 'border-[#14151C] bg-[#FEF08A] text-[#854D0E]'
                    : medal === 'silver'
                      ? 'border-[#14151C] bg-[#E2E8F0] text-[#334155]'
                      : medal === 'bronze'
                        ? 'border-[#14151C] bg-[#FED7AA] text-[#9A3412]'
                        : 'border-[#14151C]/20 bg-[#F8FAFC] text-[#94A3B8]';

                return (
                  <div
                    key={act.id}
                    data-testid={`mastery-activity-${act.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border-2 border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-display truncate text-xs font-extrabold text-[#14151C]">
                        {act.title}
                      </div>
                      <div className="text-[11px] font-semibold text-[#64748B]">
                        {act.locationTag} · {charCount}/6 Colourites
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-black uppercase ${medalBadgeClass}`}
                      >
                        {medal ? formatMedalLabel(medal) : 'No Medal'}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-[#334155]">
                        {bestMs !== undefined ? formatActivityTimeMs(bestMs) : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bonus 2D.3 Neighbourhood Errands */}
          <section
            data-testid="mastery-errands-section"
            className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0D9488]" />
                <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                  Bonus Neighbourhood Errands
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {mastery.optionalErrandsCompleted}/{mastery.totalOptionalErrands}{' '}
                complete
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {OPTIONAL_2D3_EXPLORATION_ERRANDS.map((errand) => {
                const rec = explorationProgress.errandProgress[errand.id];
                const completed = Boolean(rec?.completed);
                const foundCount = (rec?.flags ?? []).length;
                const statusLabel = completed
                  ? 'Complete'
                  : rec && rec.stage >= 2
                    ? 'Ready to Turn In'
                    : rec && rec.stage === 1
                      ? `In Progress · ${foundCount}/${errand.targets.length}`
                      : `Visit ${errand.giverAreaLabel}`;

                return (
                  <div
                    key={errand.id}
                    data-testid={`mastery-errand-${errand.id}`}
                    data-completed={completed ? 'true' : 'false'}
                    className={`rounded-xl border-2 p-3 ${
                      completed
                        ? 'border-[#14151C] bg-[#F0FDF4]'
                        : 'border-dashed border-[#14151C]/25 bg-[#FAF6EC]/70'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-display text-sm font-extrabold text-[#14151C]">
                        {errand.title}
                      </div>
                      <span className="font-mono-num text-xs font-black text-[#15803D]">
                        {formatPounds(errand.rewardPounds)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#475569]">
                      {errand.summaryHint}
                    </p>
                    <div className="mt-2 font-mono-num text-[11px] font-extrabold text-[#0F766E]">
                      {statusLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Keepsakes, Plushies & Snack Gifts */}
          <section
            data-testid="mastery-collection-section"
            className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-[#E11D48]" />
                <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                  Keepsakes, Plushies &amp; Snack Gifts
                </h3>
              </div>
              <span
                data-testid="mastery-gifts-count"
                className="font-mono-num text-xs font-bold text-[#64748B]"
              >
                Gifts Shared: {mastery.uniqueSnackGiftsShared}/
                {mastery.totalPossibleSnackGifts} · Bag: {mastery.snacksHeldCount}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] p-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#14151C]">
                  <span>Shop Keepsakes</span>
                  <span className="font-mono-num">
                    {mastery.keepsakesOwned}/{mastery.totalKeepsakes}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALL_KEEPSAKES.map((k) => {
                    const owned = ownedKeepsakeSet.has(k.id);
                    return (
                      <span
                        key={k.id}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                          owned
                            ? 'border-[#14151C] bg-[#FFFFFF] text-[#14151C]'
                            : 'border-[#14151C]/15 bg-[#F1F5F9] text-[#94A3B8]'
                        }`}
                      >
                        {owned ? '✓ ' : ''}
                        {k.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] p-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#14151C]">
                  <span>Arcade Claw Plushies</span>
                  <span className="font-mono-num">
                    {mastery.plushiesOwned}/{mastery.totalPlushies}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALL_PLUSHIES.map((p) => {
                    const owned = ownedPlushieSet.has(p.id);
                    return (
                      <span
                        key={p.id}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                          owned
                            ? 'border-[#14151C] bg-[#FFFFFF] text-[#14151C]'
                            : 'border-[#14151C]/15 bg-[#F1F5F9] text-[#94A3B8]'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[#14151C]/40"
                          style={{ backgroundColor: owned ? p.color : '#CBD5E1' }}
                        />
                        {p.name.replace(' Plushie', '')}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* House Bedroom Quiet Moments */}
          <section
            data-testid="mastery-moments-section"
            className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Home className="h-4 w-4 text-[#7E22CE]" />
                <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                  House Bedroom Quiet Moments
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {mastery.quietMomentsSeen}/{mastery.totalQuietMoments} experienced
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_QUIET_MOMENTS.map((moment) => {
                const seen = seenQuietMomentSet.has(moment.id);
                return (
                  <div
                    key={moment.id}
                    data-testid={`mastery-moment-${moment.id}`}
                    data-seen={seen ? 'true' : 'false'}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      seen
                        ? 'border-[#14151C] bg-[#F5F3FF] font-extrabold text-[#14151C]'
                        : 'border-[#14151C]/20 bg-[#F8FAFC] font-semibold text-[#64748B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{moment.roomLabel}</div>
                      <div className="truncate text-[10px] font-bold text-[#64748B]">
                        {moment.title}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono-num text-[10px] font-black uppercase ${
                        seen ? 'text-[#7E22CE]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {seen ? 'Logged' : 'Unvisited'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <>
          {allStampsEarned && (
            <div
              data-testid="field-guide-complete-banner"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#14151C] bg-[#FEF9C3] px-4 py-3 text-[#14151C] shadow-[4px_4px_0px_#14151C]"
            >
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 shrink-0 text-[#B45309]" />
                <div>
                  <div className="font-display text-sm font-black">
                    Master Explorer — Complete 24/24 COLOURS Field Guide!
                  </div>
                  <p className="text-xs font-semibold text-[#78350F]">
                    Every district, timed challenge, NPC errand, hidden discovery, and Street Story milestone is stamped and logged.
                  </p>
                </div>
              </div>
              <span className="rounded-lg border-2 border-[#14151C] bg-[#14151C] px-2.5 py-1 font-mono-num text-xs font-black text-[#FACC15]">
                24 / 24
              </span>
            </div>
          )}
          {/* Top Row: Wallet & Milestones (Option S3) + Exploration Ledger */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Wallet & Money Milestones Card */}
            <section
              data-testid="field-guide-wallet-section"
              className="flex flex-col justify-between rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C] lg:col-span-7"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#15803D]">
                      <Wallet className="h-3.5 w-3.5" />
                      <span>Exploration Wallet</span>
                    </div>
                    <div
                      data-testid="field-guide-wallet-balance"
                      className="font-mono-num mt-1 text-3xl font-black tracking-tight text-[#14151C]"
                    >
                      {formatPounds(explorationProgress.pounds)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-[#64748B]">
                      Milestones Reached
                    </div>
                    <div className="font-mono-num text-sm font-black text-[#14151C]">
                      {explorationProgress.unlockedMoneyMilestones.length}/
                      {ALL_MONEY_MILESTONES.length}
                    </div>
                  </div>
                </div>

                {/* Next Milestone Bar */}
                <div className="mt-3 rounded-lg border border-[#14151C]/15 bg-[#FAF6EC] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#14151C]">
                    <span>
                      {nextMilestone
                        ? `Next: ${nextMilestone.title} (${formatPounds(nextMilestone.thresholdPounds)})`
                        : 'All Money Milestones Reached!'}
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-[#475569]">
                      {nextMilestone
                        ? `${formatPounds(explorationProgress.lifetimePoundsEarned)} / ${formatPounds(nextMilestone.thresholdPounds)}`
                        : formatPounds(explorationProgress.lifetimePoundsEarned)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#14151C]/30 bg-[#E2E8F0]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${milestoneProgressPct}%`,
                        backgroundColor: nextMilestone?.accentColor ?? '#7C3AED',
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-[#475569]">
                    {nextMilestone
                      ? nextMilestone.description
                      : "You've got Black's infamous £300 fine covered with change to spare."}
                  </p>
                </div>
              </div>

              {/* 4 Money Milestones */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ALL_MONEY_MILESTONES.map((milestone) => {
                  const reached = unlockedMilestoneSet.has(milestone.id);
                  return (
                    <div
                      key={milestone.id}
                      data-testid={`money-milestone-${milestone.id}`}
                      data-unlocked={reached ? 'true' : 'false'}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
                        reached
                          ? 'border-[#14151C] bg-[#F0FDF4] text-[#14151C]'
                          : 'border-[#14151C]/20 bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {reached ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          style={{ color: milestone.accentColor }}
                        />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold leading-tight">
                          <span className="font-mono-num">
                            {formatPounds(milestone.thresholdPounds)}
                          </span>
                          <span className="truncate">{milestone.title}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Exploration Summary Ledger */}
            <section
              data-testid="field-guide-summary-section"
              className="flex flex-col justify-between rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4 shadow-[4px_4px_0px_#14151C] lg:col-span-5"
            >
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#7E22CE]">
                  <Compass className="h-3.5 w-3.5" />
                  <span>Field Guide Ledger</span>
                </div>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-[#475569]">
                  Your stamps, pounds, discoveries, and world shortcuts are saved separately and stay intact even if you reset the Story Campaign.
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2">
                    <div className="text-[11px] font-bold text-[#64748B]">Stamps</div>
                    <div
                      data-testid="field-guide-stamp-count"
                      className="font-mono-num text-lg font-black text-[#14151C]"
                    >
                      {explorationProgress.fieldGuideStamps.length}/
                      {explorationProgress.totalStamps}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2">
                    <div className="text-[11px] font-bold text-[#64748B]">
                      Areas Visited
                    </div>
                    <div
                      data-testid="field-guide-areas-count"
                      className="font-mono-num text-lg font-black text-[#14151C]"
                    >
                      {explorationProgress.visitedExplorationAreaIds.length}/
                      {explorationProgress.totalExplorationAreas}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2">
                    <div className="text-[11px] font-bold text-[#64748B]">
                      Discoveries
                    </div>
                    <div
                      data-testid="field-guide-discoveries-count"
                      className="font-mono-num text-lg font-black text-[#14151C]"
                    >
                      {explorationProgress.discoveredSecretIds.length}/8
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-3 py-2">
                    <div className="text-[11px] font-bold text-[#64748B]">
                      Activities
                    </div>
                    <div
                      data-testid="field-guide-activities-count"
                      className="font-mono-num text-lg font-black text-[#14151C]"
                    >
                      {countCore2D2CompletedActivities(
                        explorationProgress.completedActivityIds
                      )}
                      /7
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#14151C]/15 pt-2.5 text-xs font-bold text-[#475569]">
                <span>
                  Street Stories Resolved:{' '}
                  <strong className="font-mono-num text-[#14151C]">
                    {explorationProgress.completedEncounterIds.length}
                  </strong>
                </span>
                <span>
                  Shortcuts:{' '}
                  <strong className="font-mono-num text-[#14151C]">
                    {unlockedShortcutCount}/{shortcutStatuses.length}
                  </strong>
                </span>
              </div>
            </section>
          </div>

          {/* 24-Stamp Book */}
          <section data-testid="field-guide-stamps-section" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#7E22CE]" />
                <h3 className="font-display text-base font-extrabold tracking-tight text-[#14151C]">
                  COLOURS Stamp Book
                </h3>
                <span className="font-mono-num text-xs font-bold text-[#64748B]">
                  · {explorationProgress.fieldGuideStamps.length} of{' '}
                  {explorationProgress.totalStamps} earned
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Filter Field Guide stamps"
                className="flex flex-wrap items-center gap-1 rounded-xl border-2 border-[#14151C] bg-[#F1F5F9] p-1"
              >
                {FILTER_OPTIONS.map((opt) => {
                  const selected = activeCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      data-testid={`field-guide-filter-${opt.id}`}
                      onClick={() => setActiveCategory(opt.id)}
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

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredStamps.map((stamp) => {
                const earned = earnedStampSet.has(stamp.id);
                const bestTimeMs = explorationProgress.activityBestTimesMs[stamp.id];
                const earnedMedal = explorationProgress.activityMedals[stamp.id];
                const errandRec = explorationProgress.errandProgress[stamp.id];
                const errandDef =
                  stamp.id in EXPLORATION_ERRANDS
                    ? EXPLORATION_ERRANDS[stamp.id as ExplorationErrandId]
                    : null;
                const errandProgressText =
                  !earned && errandDef && errandRec && errandRec.stage > 0
                    ? errandRec.stage >= 2
                      ? `Ready to turn in (${errandDef.giverAreaLabel})`
                      : `In Progress · ${(errandRec.flags ?? []).length}/${errandDef.targets.length}`
                    : null;
                return (
                  <article
                    key={stamp.id}
                    data-testid={`field-guide-stamp-${stamp.id}`}
                    data-earned={earned ? 'true' : 'false'}
                    className={`flex items-start gap-3 rounded-xl border-2 p-3 transition-colors ${
                      earned
                        ? 'border-[#14151C] bg-[#FFFFFF] shadow-[3px_3px_0px_#14151C]'
                        : 'border-dashed border-[#14151C]/25 bg-[#F5F0E4]/75'
                    }`}
                  >
                    {/* Ink Rubber Stamp Seal */}
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 font-mono-num text-xs font-black tracking-tight ${
                        earned ? '-rotate-6 text-white' : 'border-dashed text-[#94A3B8]'
                      }`}
                      style={
                        earned
                          ? {
                              backgroundColor: stamp.accentColor,
                              borderColor: '#14151C',
                            }
                          : {
                              backgroundColor: '#FAF6EC',
                              borderColor: 'rgba(20, 21, 28, 0.25)',
                            }
                      }
                      aria-hidden="true"
                    >
                      {earned ? stamp.sealCode : '??'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4
                          className={`font-display truncate text-sm font-extrabold ${
                            earned ? 'text-[#14151C]' : 'text-[#475569]'
                          }`}
                        >
                          {stamp.title}
                        </h4>
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
                          {stamp.districtTag}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-xs leading-snug ${
                          earned
                            ? 'font-semibold text-[#334155]'
                            : 'font-medium text-[#64748B]'
                        }`}
                      >
                        {earned ? stamp.earnedNote : stamp.hint}
                      </p>
                      {bestTimeMs !== undefined && (
                        <div
                          data-testid={`field-guide-pb-${stamp.id}`}
                          className="mt-1 font-mono-num text-[11px] font-extrabold text-[#15803D]"
                        >
                          {earnedMedal ? `${formatMedalLabel(earnedMedal)} Medal · ` : ''}
                          Personal Best · {formatActivityTimeMs(bestTimeMs)}
                        </div>
                      )}
                      {errandProgressText && (
                        <div
                          data-testid={`field-guide-errand-${stamp.id}`}
                          className="mt-1 font-mono-num text-[11px] font-extrabold text-[#B45309]"
                        >
                          {errandProgressText}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Unlocked Shortcuts & Persistent World State */}
          <section
            data-testid="field-guide-shortcuts-section"
            className="rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#B45309]" />
                <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                  Persistent World Shortcuts
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {unlockedShortcutCount}/{shortcutStatuses.length} active
                {activeWorldFlagCount > 0 ? ` · ${activeWorldFlagCount} world notes` : ''}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {shortcutStatuses.map((shortcut) => (
                <div
                  key={shortcut.key}
                  data-testid={`shortcut-status-${shortcut.key}`}
                  data-unlocked={shortcut.unlocked ? 'true' : 'false'}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                    shortcut.unlocked
                      ? 'border-[#14151C] bg-[#F0FDF4] font-extrabold text-[#14151C]'
                      : 'border-[#14151C]/20 bg-[#F8FAFC] font-semibold text-[#64748B]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate">{shortcut.label}</div>
                    <div className="text-[10px] font-bold text-[#64748B]">
                      {shortcut.district}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-mono-num text-[11px] font-extrabold ${
                      shortcut.unlocked ? 'text-[#15803D]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {shortcut.unlocked ? 'Open' : 'Locked'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
