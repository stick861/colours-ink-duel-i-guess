import { ALL_EXPLORATION_ACTIVITIES } from './activities';
import { OPTIONAL_2D3_EXPLORATION_ERRANDS } from './errands';
import { PERSISTENT_SHORTCUT_CATALOG } from './fieldGuide';
import { ALL_QUIET_MOMENTS } from './quietMoments';
import { ALL_KEEPSAKES, ALL_PLUSHIES, ALL_SNACKS } from './shops';
import { ExplorationSaveData } from './types';

export interface MasterySummarySnapshot {
  goldMedalsEarned: number;
  anyMedalsEarned: number;
  totalActivities: number;
  keepsakesOwned: number;
  totalKeepsakes: number;
  plushiesOwned: number;
  totalPlushies: number;
  shelfItemsOwned: number;
  totalShelfSlots: number;
  uniqueSnackGiftsShared: number;
  totalPossibleSnackGifts: number;
  snacksHeldCount: number;
  optionalErrandsCompleted: number;
  totalOptionalErrands: number;
  quietMomentsSeen: number;
  totalQuietMoments: number;
  shortcutsUnlocked: number;
  totalShortcuts: number;
  isMasteryComplete: boolean;
}

/**
 * Pure computation of Update 2D.3 Mastery progress across Phases 1–4.
 * Consumes either ExplorationSaveData or ExplorationProgressHudSnapshot cleanly.
 */
export function buildMasterySummary(
  progress: Pick<
    ExplorationSaveData,
    | 'activityMedals'
    | 'ownedKeepsakeIds'
    | 'ownedPlushieIds'
    | 'snackInventory'
    | 'giftedNpcSnacks'
    | 'errandProgress'
    | 'seenQuietMomentIds'
    | 'persistedRelayStates'
    | 'persistedBrokenSetPieces'
  >
): MasterySummarySnapshot {
  const totalActivities = ALL_EXPLORATION_ACTIVITIES.length;
  let goldMedalsEarned = 0;
  let anyMedalsEarned = 0;
  for (const act of ALL_EXPLORATION_ACTIVITIES) {
    const tier = progress.activityMedals[act.id];
    if (tier) anyMedalsEarned += 1;
    if (tier === 'gold') goldMedalsEarned += 1;
  }

  const keepsakesOwned = progress.ownedKeepsakeIds.length;
  const totalKeepsakes = ALL_KEEPSAKES.length;
  const plushiesOwned = progress.ownedPlushieIds.length;
  const totalPlushies = ALL_PLUSHIES.length;
  const shelfItemsOwned = keepsakesOwned + plushiesOwned;
  const totalShelfSlots = totalKeepsakes + totalPlushies;

  const totalPossibleSnackGifts = ALL_SNACKS.reduce(
    (sum, s) => sum + s.eligibleNpcIds.length,
    0
  );
  const uniqueSnackGiftsShared = Object.values(progress.giftedNpcSnacks).reduce(
    (sum, arr) => sum + (arr?.length ?? 0),
    0
  );
  const snacksHeldCount = Object.values(progress.snackInventory).reduce(
    (sum, qty) => sum + (qty ?? 0),
    0
  );

  const totalOptionalErrands = OPTIONAL_2D3_EXPLORATION_ERRANDS.length;
  const optionalErrandsCompleted = OPTIONAL_2D3_EXPLORATION_ERRANDS.filter(
    (errand) => Boolean(progress.errandProgress[errand.id]?.completed)
  ).length;

  const quietMomentsSeen = progress.seenQuietMomentIds.length;
  const totalQuietMoments = ALL_QUIET_MOMENTS.length;

  const totalShortcuts = PERSISTENT_SHORTCUT_CATALOG.length;
  const shortcutsUnlocked = PERSISTENT_SHORTCUT_CATALOG.filter((shortcut) =>
    shortcut.kind === 'relay'
      ? Boolean(progress.persistedRelayStates[shortcut.key])
      : Boolean(progress.persistedBrokenSetPieces[shortcut.key])
  ).length;

  const isMasteryComplete =
    goldMedalsEarned >= totalActivities &&
    shelfItemsOwned >= totalShelfSlots &&
    optionalErrandsCompleted >= totalOptionalErrands &&
    quietMomentsSeen >= totalQuietMoments &&
    shortcutsUnlocked >= totalShortcuts;

  return {
    goldMedalsEarned,
    anyMedalsEarned,
    totalActivities,
    keepsakesOwned,
    totalKeepsakes,
    plushiesOwned,
    totalPlushies,
    shelfItemsOwned,
    totalShelfSlots,
    uniqueSnackGiftsShared,
    totalPossibleSnackGifts,
    snacksHeldCount,
    optionalErrandsCompleted,
    totalOptionalErrands,
    quietMomentsSeen,
    totalQuietMoments,
    shortcutsUnlocked,
    totalShortcuts,
    isMasteryComplete,
  };
}
