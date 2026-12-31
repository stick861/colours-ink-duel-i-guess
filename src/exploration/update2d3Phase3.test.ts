import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_KEEPSAKES,
  ALL_PLUSHIES,
  ALL_SHOPS,
  ALL_SNACKS,
  CLAW_MACHINE_PRIZE_COST_POUNDS,
  getAvailableGiftOptionsForNpc,
  getSnackGiftDialogueLines,
  getTotalOwnedShelfItems,
  isNpcEligibleForSnack,
  KEEPSAKE_SHELF_TOTAL_SLOTS,
  MAX_SNACK_HOLD_PER_TYPE,
  SHOP_CATALOGUE,
} from './shops';
import {
  canStartClawDrop,
  CLAW_MACHINE_SLOTS,
  evaluateClawCatch,
  getClawSlotForPlushie,
  getSelectableClawPlushies,
} from './clawMachine';
import {
  awardExplorationPounds,
  createDefaultExplorationSave,
  giveSnackGiftToNpc,
  purchaseKeepsake,
  purchaseSnack,
  resolveClawMachineAttempt,
  sanitizeExplorationSaveData,
} from './explorationSave';
import { EXPLORATION_AREAS, getExplorationArea } from './areas';
import { ALL_EXPLORATION_DISCOVERIES } from './discoveries';
import { ALL_EXPLORATION_ERRANDS } from './errands';
import { COLOURITE_CAST } from './colourites';
import {
  buildExplorationHudSnapshot,
  buyExplorationKeepsake,
  buyExplorationSnack,
  closeClawMachine,
  closeExplorationShop,
  closeKeepsakeShelf,
  createExplorationState,
  giftSnackToActiveDialogueNpc,
  openNpcDialogue,
  resetExplorationStoryProgress,
  resolveExplorationClawAttempt,
  stepExploration,
  triggerActiveInteraction,
} from './engine';
import type {
  AreaId,
  ExplorationInputState,
  KeepsakeId,
  PlushieId,
  ShopId,
  SnackId,
} from './types';

function emptyInput(
  overrides: Partial<ExplorationInputState> = {}
): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    jump: false,
    jumpPressed: false,
    sprint: false,
    interactPressed: false,
    ...overrides,
  };
}

test('Phase 3 catalogue has 4 shops, 9 keepsakes, 6 plushies, 3 snacks and 15 shelf slots', () => {
  assert.equal(ALL_SHOPS.length, 4);
  assert.equal(ALL_KEEPSAKES.length, 9);
  assert.equal(ALL_PLUSHIES.length, 6);
  assert.equal(ALL_SNACKS.length, 3);
  assert.equal(KEEPSAKE_SHELF_TOTAL_SLOTS, 15);
  assert.equal(MAX_SNACK_HOLD_PER_TYPE, 3);
  assert.equal(CLAW_MACHINE_PRIZE_COST_POUNDS, 5);

  const expectedShopIds: ShopId[] = [
    'rainbow_mart',
    'silvers_waffle_stand',
    'corals_market_stall',
    'arcade_prize_counter',
  ];
  for (const id of expectedShopIds) {
    assert.ok(SHOP_CATALOGUE[id], `missing shop ${id}`);
  }

  // Every keepsake appears in exactly one shop and occupies a unique slot 0..8
  const shopKeepsakeIds = ALL_SHOPS.flatMap((s) => s.keepsakeIds);
  assert.equal(shopKeepsakeIds.length, 9);
  assert.equal(new Set(shopKeepsakeIds).size, 9);

  const shelfSlots = new Set<number>();
  for (const k of ALL_KEEPSAKES) {
    assert.ok(k.pricePounds > 0 && Number.isInteger(k.pricePounds));
    assert.ok(k.shelfSlotIndex >= 0 && k.shelfSlotIndex <= 8);
    assert.equal(shelfSlots.has(k.shelfSlotIndex), false);
    shelfSlots.add(k.shelfSlotIndex);
  }
  for (const p of ALL_PLUSHIES) {
    assert.ok(p.shelfSlotIndex >= 9 && p.shelfSlotIndex <= 14);
    assert.equal(shelfSlots.has(p.shelfSlotIndex), false);
    shelfSlots.add(p.shelfSlotIndex);
  }
  assert.equal(shelfSlots.size, 15);

  // Every snack has bespoke gift dialogue for every eligible NPC
  for (const snack of ALL_SNACKS) {
    assert.ok(snack.pricePounds > 0 && Number.isInteger(snack.pricePounds));
    assert.ok(snack.eligibleNpcIds.length >= 5);
    for (const npcId of snack.eligibleNpcIds) {
      assert.equal(isNpcEligibleForSnack(npcId, snack.id), true);
      const lines = getSnackGiftDialogueLines(npcId, snack.id);
      assert.ok(lines.length >= 2, `missing gift dialogue for ${npcId}/${snack.id}`);
    }
  }
});

test('Phase 3 world interactables exist at confirmed coordinates with clean spatial clearances', () => {
  const mart = getExplorationArea('rainbow_mart');
  const martShop = mart.interactables.find((i) => i.id === 'mart_checkout_memo');
  assert.ok(martShop);
  assert.equal(martShop.actionKind, 'shop');
  assert.equal(martShop.shopId, 'rainbow_mart');
  assert.equal(martShop.x, 535);

  const street = getExplorationArea('neighbourhood_street');
  const waffleShop = street.interactables.find(
    (i) => i.id === 'waffle_stand_counter_inspect'
  );
  assert.ok(waffleShop);
  assert.equal(waffleShop.actionKind, 'shop');
  assert.equal(waffleShop.shopId, 'silvers_waffle_stand');
  assert.equal(waffleShop.x, 1840);

  const market = getExplorationArea('downtown_market_lane');
  const coralShop = market.interactables.find((i) => i.id === 'corals_market_stall');
  assert.ok(coralShop);
  assert.equal(coralShop.actionKind, 'shop');
  assert.equal(coralShop.shopId, 'corals_market_stall');
  assert.equal(coralShop.x, 1790);
  assert.equal(coralShop.anchorY, -48);
  // Geometry-aware clearance against neighbouring Market Lane interactables on y=-48
  for (const other of market.interactables) {
    if (other.id === coralShop.id) continue;
    const sameElevation = Math.abs((other.anchorY ?? 0) - (coralShop.anchorY ?? 0)) <= 64;
    if (sameElevation) {
      assert.ok(
        Math.abs(other.x - coralShop.x) >= 160,
        `corals_market_stall too close to ${other.id} (dx=${Math.abs(other.x - coralShop.x)})`
      );
    }
  }

  const arcade = getExplorationArea('the_arcade');
  const claw = arcade.interactables.find((i) => i.id === 'arcade_claw_machine');
  const prize = arcade.interactables.find((i) => i.id === 'arcade_prize_counter');
  assert.ok(claw);
  assert.equal(claw.actionKind, 'claw_machine');
  assert.equal(claw.x, 1246);
  assert.ok(prize);
  assert.equal(prize.actionKind, 'shop');
  assert.equal(prize.shopId, 'arcade_prize_counter');
  assert.equal(prize.x, 1565);

  // Confirm Orange stays at the existing entrance position in The Arcade (x=520)
  assert.equal(COLOURITE_CAST.orange.areaId, 'the_arcade');
  assert.equal(COLOURITE_CAST.orange.anchorX, 520);

  // Green's Living Room Keepsake Shelf at confirmed x=922
  const living = getExplorationArea('greens_living_room');
  const shelf = living.interactables.find((i) => i.id === 'greens_keepsake_shelf');
  assert.ok(shelf);
  assert.equal(shelf.actionKind, 'keepsake_shelf');
  assert.equal(shelf.x, 922);
  assert.equal(shelf.anchorY, 0);

  // Clearance from sofa (618..842), chess table (1030..1200), discoveries, errands, and other interactables
  const sofa = living.solids.find((s) => s.id === 'living_sofa_seat')!;
  const chess = living.solids.find((s) => s.id === 'chess_table')!;
  assert.ok(shelf.x > sofa.x + sofa.width + 60, 'shelf must clear sofa');
  assert.ok(shelf.x < chess.x - 80, 'shelf must clear chess table');

  for (const other of living.interactables) {
    if (other.id === shelf.id) continue;
    const sameElevation = Math.abs((other.anchorY ?? 0) - (shelf.anchorY ?? 0)) <= 64;
    if (sameElevation) {
      assert.ok(
        Math.abs(other.x - shelf.x) >= 140,
        `greens_keepsake_shelf too close to ${other.id}`
      );
    }
  }
  for (const disc of ALL_EXPLORATION_DISCOVERIES) {
    if (disc.areaId === 'greens_living_room') {
      assert.ok(
        Math.abs(disc.x - shelf.x) >= 140,
        `greens_keepsake_shelf too close to discovery ${disc.id}`
      );
    }
  }
  for (const errand of ALL_EXPLORATION_ERRANDS) {
    for (const target of errand.targets) {
      if (target.areaId === 'greens_living_room') {
        assert.ok(
          Math.abs(target.x - shelf.x) >= 140,
          `greens_keepsake_shelf too close to errand target ${target.id}`
        );
      }
    }
  }
});

test('Permanent keepsakes deduct exact pounds, prevent duplicate charges, and never reduce lifetime earnings or milestones', () => {
  let save = createDefaultExplorationSave();
  // Seed £100 via real awardExplorationPounds so lifetimePoundsEarned & milestones unlock
  const funded = awardExplorationPounds(save, 100);
  save = funded.save;
  assert.equal(save.pounds, 100);
  assert.equal(save.lifetimePoundsEarned, 100);
  const initialMilestones = [...save.unlockedMoneyMilestones];
  assert.ok(initialMilestones.length >= 2);

  // Buy £15 Wotsits Tin
  const buy1 = purchaseKeepsake(save, 'keepsake_wotsits_tin');
  assert.equal(buy1.changed, true);
  assert.equal(buy1.poundsSpent, 15);
  assert.equal(buy1.save.pounds, 85);
  assert.equal(buy1.save.lifetimePoundsEarned, 100);
  assert.deepEqual(buy1.save.unlockedMoneyMilestones, initialMilestones);
  assert.deepEqual(buy1.save.ownedKeepsakeIds, ['keepsake_wotsits_tin']);

  // Duplicate buy attempt MUST fail and charge £0
  const dup = purchaseKeepsake(buy1.save, 'keepsake_wotsits_tin');
  assert.equal(dup.changed, false);
  assert.equal(dup.reason, 'already_owned');
  assert.equal(dup.poundsSpent, 0);
  assert.equal(dup.save.pounds, 85);
  assert.equal(dup.save.ownedKeepsakeIds.length, 1);

  // Insufficient funds rejected cleanly
  const poor = { ...buy1.save, pounds: 10 };
  const tooExpensive = purchaseKeepsake(poor, 'keepsake_mini_cabinet');
  assert.equal(tooExpensive.changed, false);
  assert.equal(tooExpensive.reason, 'insufficient_funds');
  assert.equal(tooExpensive.poundsSpent, 0);
  assert.equal(tooExpensive.save.pounds, 10);
  assert.equal(tooExpensive.save.ownedKeepsakeIds.includes('keepsake_mini_cabinet'), false);
});

test('Snacks enforce holding cap of 3 and strict one-time-per-NPC gifting', () => {
  let save = awardExplorationPounds(createDefaultExplorationSave(), 50).save;

  // Buy 3 bags of £2 Wotsits -> £6 total spent
  for (let i = 1; i <= 3; i += 1) {
    const res = purchaseSnack(save, 'snack_wotsits_bag');
    assert.equal(res.changed, true);
    assert.equal(res.poundsSpent, 2);
    assert.equal(res.save.snackInventory.snack_wotsits_bag, i);
    save = res.save;
  }
  assert.equal(save.pounds, 44);
  assert.equal(save.snackInventory.snack_wotsits_bag, 3);

  // 4th purchase blocked at cap
  const overCap = purchaseSnack(save, 'snack_wotsits_bag');
  assert.equal(overCap.changed, false);
  assert.equal(overCap.reason, 'max_held');
  assert.equal(overCap.poundsSpent, 0);
  assert.equal(overCap.save.pounds, 44);
  assert.equal(overCap.save.snackInventory.snack_wotsits_bag, 3);

  // Eligible NPC (magenta) sees the gift option
  const optsBefore = getAvailableGiftOptionsForNpc(
    'magenta',
    save.snackInventory,
    save.giftedNpcSnacks
  );
  assert.equal(optsBefore.length, 1);
  assert.equal(optsBefore[0].snackId, 'snack_wotsits_bag');
  assert.equal(optsBefore[0].heldCount, 3);

  // First gift to magenta succeeds
  const gift1 = giveSnackGiftToNpc(save, 'magenta', 'snack_wotsits_bag');
  assert.equal(gift1.changed, true);
  assert.equal(gift1.save.snackInventory.snack_wotsits_bag, 2);
  assert.deepEqual(gift1.save.giftedNpcSnacks.magenta, ['snack_wotsits_bag']);
  save = gift1.save;

  // Magenta can NO LONGER receive the same snack again — even while holding 2 more
  const optsAfter = getAvailableGiftOptionsForNpc(
    'magenta',
    save.snackInventory,
    save.giftedNpcSnacks
  );
  assert.equal(optsAfter.length, 0);

  const dupGift = giveSnackGiftToNpc(save, 'magenta', 'snack_wotsits_bag');
  assert.equal(dupGift.changed, false);
  assert.equal(dupGift.reason, 'already_gifted');
  assert.equal(dupGift.save.snackInventory.snack_wotsits_bag, 2);

  // Rebuying back up to 3 is allowed, and duplicate gift to magenta stays blocked
  const rebuy = purchaseSnack(save, 'snack_wotsits_bag');
  assert.equal(rebuy.changed, true);
  assert.equal(rebuy.save.snackInventory.snack_wotsits_bag, 3);
  save = rebuy.save;

  const dupAfterRebuy = giveSnackGiftToNpc(save, 'magenta', 'snack_wotsits_bag');
  assert.equal(dupAfterRebuy.changed, false);
  assert.equal(dupAfterRebuy.reason, 'already_gifted');
  assert.equal(dupAfterRebuy.save.snackInventory.snack_wotsits_bag, 3);

  // Different eligible NPC (black) CAN receive Wotsits
  const giftBlack = giveSnackGiftToNpc(save, 'black', 'snack_wotsits_bag');
  assert.equal(giftBlack.changed, true);
  assert.equal(giftBlack.save.snackInventory.snack_wotsits_bag, 2);

  // Ineligible NPC (coral) cannot receive Wotsits
  const badNpc = giveSnackGiftToNpc(giftBlack.save, 'coral', 'snack_wotsits_bag');
  assert.equal(badNpc.changed, false);
  assert.equal(badNpc.reason, 'not_eligible');
  assert.equal(badNpc.save.snackInventory.snack_wotsits_bag, 2);
});

test('Claw Machine charges £5 only on Prize Mode catch, £0 on miss, £0 in Practice Mode, and retires owned plushies', () => {
  // Verify geometry determinism across all 6 plushie slots
  assert.equal(CLAW_MACHINE_SLOTS.length, 6);
  for (const slot of CLAW_MACHINE_SLOTS) {
    assert.equal(getClawSlotForPlushie(slot.plushieId).xPercent, slot.xPercent);
    assert.equal(evaluateClawCatch(slot.xPercent, slot.plushieId).caught, true);
    const farX = slot.xPercent > 50 ? 5 : 95;
    assert.equal(evaluateClawCatch(farX, slot.plushieId).caught, false);
  }

  // Practice Mode works even with £0 and never charges or awards ownership
  let save = createDefaultExplorationSave();
  assert.equal(save.pounds, 0);
  assert.equal(
    canStartClawDrop({
      mode: 'practice',
      selectedPlushieId: 'plushie_green',
      ownedPlushieIds: [],
      pounds: 0,
      isDropping: false,
    }).allowed,
    true
  );
  const practiceCatch = resolveClawMachineAttempt(save, {
    mode: 'practice',
    plushieId: 'plushie_green',
    caught: true,
  });
  assert.equal(practiceCatch.changed, false);
  assert.equal(practiceCatch.poundsSpent, 0);
  assert.equal(practiceCatch.reason, 'practice_mode');
  assert.equal(practiceCatch.save.pounds, 0);
  assert.equal(practiceCatch.save.ownedPlushieIds.length, 0);

  // Prize Mode blocked when wallet < £5
  const cantAfford = canStartClawDrop({
    mode: 'prize',
    selectedPlushieId: 'plushie_green',
    ownedPlushieIds: [],
    pounds: 4,
    isDropping: false,
  });
  assert.equal(cantAfford.allowed, false);

  // Fund £12
  save = awardExplorationPounds(save, 12).save;

  // Prize Mode MISS costs £0!
  const prizeMiss = resolveClawMachineAttempt(save, {
    mode: 'prize',
    plushieId: 'plushie_green',
    caught: false,
  });
  assert.equal(prizeMiss.changed, false);
  assert.equal(prizeMiss.poundsSpent, 0);
  assert.equal(prizeMiss.reason, 'missed_drop');
  assert.equal(prizeMiss.save.pounds, 12);
  assert.equal(prizeMiss.save.ownedPlushieIds.length, 0);

  // Prize Mode CATCH charges exactly £5 and awards ownership
  const prizeCatch = resolveClawMachineAttempt(save, {
    mode: 'prize',
    plushieId: 'plushie_green',
    caught: true,
  });
  assert.equal(prizeCatch.changed, true);
  assert.equal(prizeCatch.poundsSpent, 5);
  assert.equal(prizeCatch.save.pounds, 7);
  assert.deepEqual(prizeCatch.save.ownedPlushieIds, ['plushie_green']);
  save = prizeCatch.save;

  // Owned plushie is retired from Prize Mode selectable list, still selectable in Practice Mode
  const prizeSelectable = getSelectableClawPlushies('prize', save.ownedPlushieIds);
  assert.equal(prizeSelectable.includes('plushie_green'), false);
  assert.equal(prizeSelectable.length, 5);
  assert.equal(
    getSelectableClawPlushies('practice', save.ownedPlushieIds).includes('plushie_green'),
    true
  );
  assert.equal(
    canStartClawDrop({
      mode: 'prize',
      selectedPlushieId: 'plushie_green',
      ownedPlushieIds: save.ownedPlushieIds,
      pounds: save.pounds,
      isDropping: false,
    }).allowed,
    false
  );

  // Double-claim attempt in Prize Mode is blocked and costs £0
  const doubleClaim = resolveClawMachineAttempt(save, {
    mode: 'prize',
    plushieId: 'plushie_green',
    caught: true,
  });
  assert.equal(doubleClaim.changed, false);
  assert.equal(doubleClaim.poundsSpent, 0);
  assert.equal(doubleClaim.reason, 'already_owned');
  assert.equal(doubleClaim.save.pounds, 7);
});

test('Engine wires all 4 shops, Claw Machine, Keepsake Shelf, dialogue gifting, persistence, and Story reset isolation', () => {
  // 1. Rainbow Mart Checkout opens shop modal, blocks movement, buys keepsake & snack
  const martState = createExplorationState('rainbow_mart', 1280, 720, 'green');
  martState.explorationProgress = awardExplorationPounds(
    martState.explorationProgress,
    80
  ).save;
  martState.player.x = 535;
  martState.player.y = 0;
  stepExploration(martState, emptyInput(), 1280, 720);
  assert.equal(martState.nearbyInteractableId, 'mart_checkout_memo');
  assert.equal(triggerActiveInteraction(martState), true);
  assert.equal(martState.activeShopId, 'rainbow_mart');
  assert.equal(buildExplorationHudSnapshot(martState).activeShopId, 'rainbow_mart');

  // Movement is paused while shop modal is open
  const beforeX = martState.player.x;
  stepExploration(martState, emptyInput({ right: true }), 1280, 720);
  assert.equal(martState.player.x, beforeX);

  const kBuy = buyExplorationKeepsake(martState, 'keepsake_wotsits_tin');
  assert.equal(kBuy.ok, true);
  assert.equal(kBuy.spentPounds, 15);
  const sBuy = buyExplorationSnack(martState, 'snack_wotsits_bag');
  assert.equal(sBuy.ok, true);
  assert.equal(sBuy.newQuantity, 1);

  closeExplorationShop(martState);
  assert.equal(martState.activeShopId, null);

  // 2. Talk to Magenta in Rainbow Mart and give her Wotsits -> unique reaction dialogue & one-time lock
  const magentaNpc = martState.npcs.find((n) => n.id === 'magenta');
  assert.ok(magentaNpc, 'magenta should be present in rainbow_mart');
  martState.player.x = magentaNpc.x;
  assert.equal(openNpcDialogue(martState, 'magenta'), true);
  assert.equal(martState.activeDialogue?.giftOptions?.length, 1);
  assert.equal(giftSnackToActiveDialogueNpc(martState, 'snack_wotsits_bag'), true);
  assert.equal(martState.explorationProgress.snackInventory.snack_wotsits_bag ?? 0, 0);
  assert.deepEqual(martState.explorationProgress.giftedNpcSnacks.magenta, [
    'snack_wotsits_bag',
  ]);
  assert.ok(martState.activeDialogue?.lines[0].text.toLowerCase().includes('wotsit'));
  assert.equal(martState.activeDialogue?.giftOptions, undefined);

  // 3. The Arcade Claw Machine + Prize Counter
  const arcadeState = createExplorationState('the_arcade', 1280, 720, 'green');
  arcadeState.explorationProgress = awardExplorationPounds(
    arcadeState.explorationProgress,
    60
  ).save;
  arcadeState.player.x = 1246;
  stepExploration(arcadeState, emptyInput(), 1280, 720);
  assert.equal(arcadeState.nearbyInteractableId, 'arcade_claw_machine');
  assert.equal(triggerActiveInteraction(arcadeState), true);
  assert.equal(arcadeState.clawMachineOpen, true);
  const clawRes = resolveExplorationClawAttempt(arcadeState, {
    mode: 'prize',
    plushieId: 'plushie_orange',
    caught: true,
  });
  assert.equal(clawRes.newlyOwned, true);
  assert.equal(clawRes.chargedPounds, 5);
  assert.equal(arcadeState.explorationProgress.pounds, 55);
  closeClawMachine(arcadeState);
  assert.equal(arcadeState.clawMachineOpen, false);

  arcadeState.player.x = 1565;
  stepExploration(arcadeState, emptyInput(), 1280, 720);
  assert.equal(arcadeState.nearbyInteractableId, 'arcade_prize_counter');
  assert.equal(triggerActiveInteraction(arcadeState), true);
  assert.equal(arcadeState.activeShopId, 'arcade_prize_counter');
  closeExplorationShop(arcadeState);

  // 4. Silver's Waffle Stand & Coral's Market Stall
  const streetState = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  streetState.player.x = 1840;
  stepExploration(streetState, emptyInput(), 1280, 720);
  assert.equal(streetState.nearbyInteractableId, 'waffle_stand_counter_inspect');
  assert.equal(triggerActiveInteraction(streetState), true);
  assert.equal(streetState.activeShopId, 'silvers_waffle_stand');
  closeExplorationShop(streetState);

  const marketState = createExplorationState('downtown_market_lane', 1280, 720, 'green');
  marketState.player.x = 1790;
  marketState.player.y = -48;
  stepExploration(marketState, emptyInput(), 1280, 720);
  assert.equal(marketState.nearbyInteractableId, 'corals_market_stall');
  assert.equal(triggerActiveInteraction(marketState), true);
  assert.equal(marketState.activeShopId, 'corals_market_stall');
  closeExplorationShop(marketState);

  // 5. Green's Living Room Keepsake Shelf at x=922 + Story Reset isolation
  const livingState = createExplorationState('greens_living_room', 1280, 720, 'green');
  livingState.explorationProgress = {
    ...arcadeState.explorationProgress,
    ownedKeepsakeIds: ['keepsake_wotsits_tin', 'keepsake_pixel_shades'],
    ownedPlushieIds: ['plushie_orange'],
    snackInventory: { snack_warm_waffle: 2 },
    giftedNpcSnacks: { magenta: ['snack_wotsits_bag'] },
  };
  livingState.player.x = 922;
  stepExploration(livingState, emptyInput(), 1280, 720);
  assert.equal(livingState.nearbyInteractableId, 'greens_keepsake_shelf');
  assert.equal(triggerActiveInteraction(livingState), true);
  assert.equal(livingState.keepsakeShelfOpen, true);
  const shelfHud = buildExplorationHudSnapshot(livingState);
  assert.equal(shelfHud.keepsakeShelfOpen, true);
  assert.equal(
    getTotalOwnedShelfItems(
      shelfHud.explorationProgress.ownedKeepsakeIds,
      shelfHud.explorationProgress.ownedPlushieIds
    ),
    3
  );
  closeKeepsakeShelf(livingState);
  assert.equal(livingState.keepsakeShelfOpen, false);

  // Resetting Story Campaign MUST NOT erase Phase 3 keepsakes, plushies, snacks, gifts or wallet!
  resetExplorationStoryProgress(livingState);
  assert.deepEqual(livingState.explorationProgress.ownedKeepsakeIds, [
    'keepsake_wotsits_tin',
    'keepsake_pixel_shades',
  ]);
  assert.deepEqual(livingState.explorationProgress.ownedPlushieIds, ['plushie_orange']);
  assert.deepEqual(livingState.explorationProgress.snackInventory, {
    snack_warm_waffle: 2,
  });
  assert.deepEqual(livingState.explorationProgress.giftedNpcSnacks, {
    magenta: ['snack_wotsits_bag'],
  });
  assert.equal(livingState.explorationProgress.pounds, 55);
});

test('Save sanitization preserves valid Phase 3 fields, strips invalid data, and migrates legacy Phase 2 saves', () => {
  // Legacy Phase 2 save (lacking Phase 3 keys) migrates cleanly
  const legacySanitized = sanitizeExplorationSaveData({
    version: 1,
    pounds: 42,
    lifetimePoundsEarned: 42,
    unlockedMoneyMilestones: ['milestone_25'],
    fieldGuideStamps: ['district_school'],
    visitedExplorationAreaIds: ['greens_living_room'],
  });
  assert.equal(legacySanitized.pounds, 42);
  assert.deepEqual(legacySanitized.ownedKeepsakeIds, []);
  assert.deepEqual(legacySanitized.ownedPlushieIds, []);
  assert.deepEqual(legacySanitized.snackInventory, {});
  assert.deepEqual(legacySanitized.giftedNpcSnacks, {});

  // Corrupted / duplicate / over-cap Phase 3 fields are cleanly sanitized
  const rawCorrupted = {
    version: 1,
    pounds: 30,
    lifetimePoundsEarned: 90,
    ownedKeepsakeIds: [
      'keepsake_wotsits_tin',
      'keepsake_wotsits_tin',
      'fake_keepsake' as KeepsakeId,
    ],
    ownedPlushieIds: [
      'plushie_green',
      'plushie_green',
      'fake_plushie' as PlushieId,
    ],
    snackInventory: {
      snack_wotsits_bag: 99,
      snack_warm_waffle: -4,
      snack_cinnamon_bun: 2,
      fake_snack: 2,
    },
    giftedNpcSnacks: {
      magenta: ['snack_wotsits_bag', 'snack_wotsits_bag', 'fake_snack' as SnackId],
      unknown_npc: ['snack_wotsits_bag'],
    },
  };
  const cleaned = sanitizeExplorationSaveData(rawCorrupted as never);
  assert.deepEqual(cleaned.ownedKeepsakeIds, ['keepsake_wotsits_tin']);
  assert.deepEqual(cleaned.ownedPlushieIds, ['plushie_green']);
  assert.deepEqual(cleaned.snackInventory, {
    snack_wotsits_bag: MAX_SNACK_HOLD_PER_TYPE,
    snack_cinnamon_bun: 2,
  });
  assert.deepEqual(cleaned.giftedNpcSnacks, {
    magenta: ['snack_wotsits_bag'],
  });
});

test('All 40 exploration areas remain reachable from greens_living_room without perks or Phase 3 purchases', () => {
  const allAreaIds = Object.keys(EXPLORATION_AREAS) as AreaId[];
  assert.equal(allAreaIds.length, 40);

  const visited = new Set<AreaId>(['greens_living_room']);
  const queue: AreaId[] = ['greens_living_room'];

  while (queue.length > 0) {
    const id = queue.shift()!;
    const area = getExplorationArea(id);
    for (const obj of area.interactables) {
      if (obj.actionKind === 'transition' && obj.targetAreaId && !visited.has(obj.targetAreaId)) {
        visited.add(obj.targetAreaId);
        queue.push(obj.targetAreaId);
      }
    }
    for (const ex of area.exits) {
      if (ex.targetAreaId && !visited.has(ex.targetAreaId)) {
        visited.add(ex.targetAreaId);
        queue.push(ex.targetAreaId);
      }
    }
  }

  assert.equal(visited.size, 40, `Only ${visited.size}/40 areas reachable`);
});
