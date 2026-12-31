import React from 'react';
import { Home, Sparkles, X } from 'lucide-react';
import {
  ALL_KEEPSAKES,
  ALL_PLUSHIES,
  KEEPSAKE_SHELF_TOTAL_SLOTS,
  SHOP_CATALOGUE,
} from '../exploration/shops';
import type {
  ExplorationProgressHudSnapshot,
  KeepsakeDefinition,
  PlushieDefinition,
} from '../exploration/types';

interface KeepsakeShelfModalProps {
  explorationProgress: ExplorationProgressHudSnapshot;
  onClose: () => void;
}

const PlushieEmblem: React.FC<{ plushie: PlushieDefinition; owned: boolean }> = ({
  plushie,
  owned,
}) => (
  <svg
    viewBox="0 0 48 48"
    className="h-11 w-11 shrink-0"
    aria-hidden="true"
  >
    {/* Mini stitched Colourite plushie silhouette */}
    <circle
      cx="24"
      cy="16"
      r="10"
      fill={owned ? plushie.color : '#CBD5E1'}
      stroke="#14151C"
      strokeWidth={owned ? '2' : '1.5'}
      strokeDasharray={owned ? undefined : '3 2'}
    />
    <rect
      x="15"
      y="25"
      width="18"
      height="15"
      rx="7"
      fill={owned ? plushie.color : '#CBD5E1'}
      stroke="#14151C"
      strokeWidth={owned ? '2' : '1.5'}
      strokeDasharray={owned ? undefined : '3 2'}
    />
    <circle
      cx="11"
      cy="31"
      r="4"
      fill={owned ? plushie.accentColor : '#CBD5E1'}
    />
    <circle
      cx="37"
      cy="31"
      r="4"
      fill={owned ? plushie.accentColor : '#CBD5E1'}
    />
    {owned && (
      <>
        <circle
          cx="20.5"
          cy="15"
          r="1.8"
          fill={plushie.fighterId === 'black' ? '#FAF6EC' : '#14151C'}
        />
        <circle
          cx="27.5"
          cy="15"
          r="1.8"
          fill={plushie.fighterId === 'black' ? '#FAF6EC' : '#14151C'}
        />
        <path
          d="M21 19.5 Q24 21.5 27 19.5"
          fill="none"
          stroke={plushie.fighterId === 'black' ? '#FAF6EC' : '#14151C'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>
    )}
  </svg>
);

const KeepsakeTile: React.FC<{
  item: KeepsakeDefinition;
  owned: boolean;
}> = ({ item, owned }) => {
  const shopName = SHOP_CATALOGUE[item.shopId].name;

  return (
    <div
      data-testid={`shelf-slot-${item.id}`}
      data-owned={owned ? 'true' : 'false'}
      className={`flex flex-col justify-between gap-2 rounded-xl border-2 p-3 ${
        owned
          ? 'border-[#14151C] bg-[#FFFFFF] shadow-[3px_3px_0px_#14151C]'
          : 'border-dashed border-[#14151C]/25 bg-[#F1ECE0]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 ${
            owned ? 'border-[#14151C]' : 'border-[#14151C]/20 bg-[#E2DDD0]'
          }`}
          style={owned ? { backgroundColor: item.accentColor } : undefined}
          aria-hidden="true"
        >
          <div
            className="h-3.5 w-3.5 rounded-sm"
            style={{
              backgroundColor: owned ? item.secondaryColor : '#CBD5E1',
            }}
          />
        </div>
        <div className="min-w-0">
          <div
            className={`font-display text-xs font-extrabold leading-tight ${
              owned ? 'text-[#14151C]' : 'text-[#64748B]'
            }`}
          >
            {owned ? item.name : 'Empty Keepsake Slot'}
          </div>
          <div className="mt-0.5 text-[10.5px] font-semibold text-[#64748B]">
            {owned ? shopName : `Sold at ${shopName}`}
          </div>
        </div>
      </div>

      <p className="text-[11px] font-medium leading-snug text-[#475569]">
        {owned ? item.shelfNote : item.description}
      </p>
    </div>
  );
};

export const KeepsakeShelfModal: React.FC<KeepsakeShelfModalProps> = ({
  explorationProgress,
  onClose,
}) => {
  const ownedKeepsakes = new Set(explorationProgress.ownedKeepsakeIds);
  const ownedPlushies = new Set(explorationProgress.ownedPlushieIds);
  const tier1Keepsakes = ALL_KEEPSAKES.filter((k) => k.shelfTier === 1);
  const tier2Keepsakes = ALL_KEEPSAKES.filter((k) => k.shelfTier === 2);

  const totalOwned = ownedKeepsakes.size + ownedPlushies.size;

  return (
    <div
      data-testid="keepsake-shelf-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Green's Living Room Keepsake Shelf"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#78350F]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#14151C] px-5 py-3.5 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FDE68A]/50 bg-[#92400E] text-[#FEF3C7]">
              <Home className="h-5 w-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#FDE68A]">
                Green&apos;s Living Room · 15-Slot Display Cabinet
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                Keepsake &amp; Plushie Shelf
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              data-testid="shelf-total-count"
              className="font-mono-num text-xs font-extrabold text-[#FEF3C7] whitespace-nowrap shrink-0"
            >
              {totalOwned}/{KEEPSAKE_SHELF_TOTAL_SLOTS} Displayed ·{' '}
              {ownedKeepsakes.size}/{ALL_KEEPSAKES.length} Keepsakes ·{' '}
              {ownedPlushies.size}/{ALL_PLUSHIES.length} Plushies
            </div>

            <button
              type="button"
              data-testid="shelf-close-btn"
              onClick={onClose}
              aria-label="Close Keepsake Shelf"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#FAF6EC]/35 bg-[#1E202B] px-3 text-xs font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
              <span className="rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 font-mono-num text-[10px]">
                ESC
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable 3-Tier Wooden Shelf */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {totalOwned === KEEPSAKE_SHELF_TOTAL_SLOTS && (
            <div
              data-testid="shelf-complete-banner"
              className="flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#FEF9C3] px-4 py-2.5 text-sm font-extrabold text-[#14151C]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#B45309]" />
              <span>
                All 15 shelf slots filled! Every neighbourhood keepsake and Colourite plushie is proudly on display.
              </span>
            </div>
          )}

          {/* Tier 1: Top Shelf (5 Keepsakes) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between border-b-2 border-[#92400E]/30 pb-1.5">
              <h3 className="font-display text-sm font-extrabold text-[#78350F]">
                Top Tier · Neighbourhood Keepsakes (5 Slots)
              </h3>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {tier1Keepsakes.filter((k) => ownedKeepsakes.has(k.id)).length}/5
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {tier1Keepsakes.map((item) => (
                <KeepsakeTile
                  key={item.id}
                  item={item}
                  owned={ownedKeepsakes.has(item.id)}
                />
              ))}
            </div>
          </section>

          {/* Tier 2: Middle Shelf (4 Keepsakes) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between border-b-2 border-[#92400E]/30 pb-1.5">
              <h3 className="font-display text-sm font-extrabold text-[#78350F]">
                Middle Tier · Market &amp; Arcade Keepsakes (4 Slots)
              </h3>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {tier2Keepsakes.filter((k) => ownedKeepsakes.has(k.id)).length}/4
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {tier2Keepsakes.map((item) => (
                <KeepsakeTile
                  key={item.id}
                  item={item}
                  owned={ownedKeepsakes.has(item.id)}
                />
              ))}
            </div>
          </section>

          {/* Tier 3: Lower Shelf (6 Collectible Colourite Plushies) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between border-b-2 border-[#92400E]/30 pb-1.5">
              <h3 className="font-display text-sm font-extrabold text-[#78350F]">
                Plushie Tier · Arcade Claw Machine Collection (6 Slots)
              </h3>
              <span className="font-mono-num text-xs font-bold text-[#64748B]">
                {ownedPlushies.size}/6
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {ALL_PLUSHIES.map((plushie) => {
                const owned = ownedPlushies.has(plushie.id);
                return (
                  <div
                    key={plushie.id}
                    data-testid={`shelf-slot-${plushie.id}`}
                    data-owned={owned ? 'true' : 'false'}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center ${
                      owned
                        ? 'border-[#14151C] bg-[#FFFFFF] shadow-[3px_3px_0px_#14151C]'
                        : 'border-dashed border-[#14151C]/25 bg-[#F1ECE0]'
                    }`}
                  >
                    <PlushieEmblem plushie={plushie} owned={owned} />
                    <div
                      className={`font-display text-xs font-extrabold ${
                        owned ? 'text-[#14151C]' : 'text-[#64748B]'
                      }`}
                    >
                      {owned ? plushie.name : 'Unclaimed Plushie'}
                    </div>
                    <p className="text-[10.5px] font-medium leading-snug text-[#475569]">
                      {owned
                        ? plushie.description
                        : 'Catch in The Arcade Claw Machine (£5 on catch)'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
