import React from 'react';
import { Check, Cookie, Package, ShoppingBag, Wallet, X } from 'lucide-react';
import { getColouriteById } from '../exploration/colourites';
import { formatPounds } from '../exploration/fieldGuide';
import {
  KEEPSAKE_CATALOGUE,
  SHOP_CATALOGUE,
  SNACK_CATALOGUE,
} from '../exploration/shops';
import type {
  ExplorationProgressHudSnapshot,
  KeepsakeId,
  ShopId,
  SnackId,
} from '../exploration/types';

interface ExplorationShopModalProps {
  shopId: ShopId;
  explorationProgress: ExplorationProgressHudSnapshot;
  onBuyKeepsake: (keepsakeId: KeepsakeId) => void;
  onBuySnack: (snackId: SnackId) => void;
  onClose: () => void;
}

export const ExplorationShopModal: React.FC<ExplorationShopModalProps> = ({
  shopId,
  explorationProgress,
  onBuyKeepsake,
  onBuySnack,
  onClose,
}) => {
  const shop = SHOP_CATALOGUE[shopId];
  const keepsakes = shop.keepsakeIds.map((id) => KEEPSAKE_CATALOGUE[id]);
  const snacks = shop.snackIds.map((id) => SNACK_CATALOGUE[id]);
  const ownedSet = new Set(explorationProgress.ownedKeepsakeIds);
  const ownedFromShop = keepsakes.filter((k) => ownedSet.has(k.id)).length;

  return (
    <div
      data-testid="exploration-shop-modal"
      data-shop-id={shop.id}
      role="dialog"
      aria-modal="true"
      aria-label={shop.name}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#14151C]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#14151C] px-5 py-3.5 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FAF6EC]/40 text-white"
              style={{ backgroundColor: shop.accentColor }}
            >
              <ShoppingBag className="h-5 w-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#CBD5E1]">
                {shop.keeperName} · {shop.keeperRole}
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                {shop.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              data-testid="shop-wallet-balance"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 font-mono-num text-xs font-black text-[#86EFAC] whitespace-nowrap shrink-0"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{formatPounds(explorationProgress.pounds)}</span>
            </div>

            <button
              type="button"
              data-testid="shop-close-btn"
              onClick={onClose}
              aria-label={`Close ${shop.name}`}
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

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#14151C]/15 pb-3">
            <p className="text-sm font-semibold leading-snug text-[#334155]">
              &ldquo;{shop.greeting}&rdquo;
            </p>
            <span className="font-mono-num text-xs font-extrabold text-[#475569] whitespace-nowrap shrink-0">
              Keepsakes Owned: {ownedFromShop}/{keepsakes.length}
            </span>
          </div>

          {/* Permanent Keepsakes */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#14151C]" />
                <h3 className="font-display text-base font-extrabold tracking-tight text-[#14151C]">
                  Permanent Shelf Keepsakes
                </h3>
              </div>
              <span className="text-xs font-semibold text-[#64748B]">
                Displayed in Green&apos;s Living Room · Bought once
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {keepsakes.map((item) => {
                const isOwned = ownedSet.has(item.id);
                const canAfford = explorationProgress.pounds >= item.pricePounds;

                return (
                  <article
                    key={item.id}
                    data-testid={`shop-keepsake-${item.id}`}
                    data-owned={isOwned ? 'true' : 'false'}
                    className={`flex flex-col justify-between gap-3 rounded-xl border-2 border-[#14151C] p-3.5 shadow-[4px_4px_0px_#14151C] ${
                      isOwned ? 'bg-[#F0FDF4]' : 'bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C]"
                            style={{ backgroundColor: item.accentColor }}
                            aria-hidden="true"
                          >
                            <div
                              className="h-3.5 w-3.5 rounded-sm border border-[#14151C]/50"
                              style={{ backgroundColor: item.secondaryColor }}
                            />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-display text-sm font-extrabold leading-tight text-[#14151C]">
                              {item.name}
                            </h4>
                            <div className="text-[11px] font-semibold text-[#64748B]">
                              Tier {item.shelfTier} · Living Room Shelf
                            </div>
                          </div>
                        </div>

                        <span className="font-mono-num text-sm font-black text-[#14151C] whitespace-nowrap shrink-0">
                          {formatPounds(item.pricePounds)}
                        </span>
                      </div>

                      <p className="text-xs font-medium leading-relaxed text-[#475569]">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-semibold text-[#64748B]">
                        {isOwned
                          ? 'On Green’s Shelf'
                          : canAfford
                            ? 'Available now'
                            : `Need ${formatPounds(item.pricePounds - explorationProgress.pounds)} more`}
                      </span>

                      {isOwned ? (
                        <button
                          type="button"
                          disabled
                          data-testid={`shop-buy-${item.id}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-[#166534] bg-[#DCFCE7] px-3 py-1.5 text-xs font-extrabold text-[#166534] whitespace-nowrap shrink-0"
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                          <span>Owned</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          data-testid={`shop-buy-${item.id}`}
                          onClick={() => onBuyKeepsake(item.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 border-[#14151C] px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 transition-transform duration-150 ${
                            canAfford
                              ? 'bg-[#14151C] text-[#FAF6EC] shadow-[2px_2px_0px_#F59E0B] hover:-translate-y-0.5 cursor-pointer'
                              : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          <span>Buy {formatPounds(item.pricePounds)}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Optional Giftable Snacks */}
          {snacks.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cookie className="h-4 w-4 text-[#EA580C]" />
                  <h3 className="font-display text-base font-extrabold tracking-tight text-[#14151C]">
                    Optional Neighbourhood Snacks
                  </h3>
                </div>
                <span className="text-xs font-semibold text-[#64748B]">
                  Hold up to 3 · Gift once per eligible friend
                </span>
              </div>

              <div className="space-y-2.5">
                {snacks.map((snack) => {
                  const held = Math.max(
                    0,
                    Math.floor(explorationProgress.snackInventory[snack.id] ?? 0)
                  );
                  const atLimit = held >= snack.maxHeld;
                  const canAfford = explorationProgress.pounds >= snack.pricePounds;
                  const canBuy = !atLimit && canAfford;
                  const recipientNames = snack.eligibleNpcIds
                    .map((id) => getColouriteById(id).name)
                    .join(', ');

                  return (
                    <article
                      key={snack.id}
                      data-testid={`shop-snack-${snack.id}`}
                      data-held={held}
                      className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0px_#14151C] sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-display text-sm font-extrabold text-[#14151C]">
                            {snack.name}
                          </h4>
                          <span className="font-mono-num text-xs font-black text-[#14151C]">
                            {formatPounds(snack.pricePounds)}
                          </span>
                          <span
                            data-testid={`shop-snack-held-${snack.id}`}
                            className="font-mono-num text-xs font-bold text-[#475569]"
                          >
                            · Held {held}/{snack.maxHeld}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#475569]">
                          {snack.description}
                        </p>
                        <div className="text-[11px] font-semibold text-[#64748B]">
                          Favourites of: {recipientNames}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canBuy}
                        data-testid={`shop-buy-${snack.id}`}
                        onClick={() => onBuySnack(snack.id)}
                        className={`inline-flex min-h-[40px] items-center justify-center rounded-lg border-2 border-[#14151C] px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 transition-transform duration-150 ${
                          canBuy
                            ? 'bg-[#EA580C] text-white shadow-[2px_2px_0px_#14151C] hover:-translate-y-0.5 cursor-pointer'
                            : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {atLimit
                          ? `Bag Full (${held}/${snack.maxHeld})`
                          : canAfford
                            ? `Buy Snack (${formatPounds(snack.pricePounds)})`
                            : `Need ${formatPounds(snack.pricePounds)}`}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
