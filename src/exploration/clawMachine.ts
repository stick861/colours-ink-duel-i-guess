import {
  ALL_PLUSHIES,
  CLAW_MACHINE_PRIZE_COST_POUNDS,
  PLUSHIE_CATALOGUE,
} from './shops';
import { ClawMachineMode, PlushieId } from './types';

export interface ClawMachineSlot {
  plushieId: PlushieId;
  /** Normalised horizontal centre position across the machine bay (0..100) */
  xPercent: number;
  /** Catch window half-width in percentage points */
  catchTolerancePercent: number;
}

/**
 * Evenly spaced 6-plushie layout inside The Arcade Claw Machine bay (0..100%).
 * Generous 8.5% tolerance ensures skill-based, fair catches in both Practice & Prize Mode.
 */
export const CLAW_MACHINE_SLOTS: readonly ClawMachineSlot[] = ALL_PLUSHIES.map(
  (plushie, idx) => ({
    plushieId: plushie.id,
    xPercent: 12 + idx * 15.2,
    catchTolerancePercent: 8.5,
  })
);

export const CLAW_MIN_X_PERCENT = 8;
export const CLAW_MAX_X_PERCENT = 92;
export const CLAW_MOVE_SPEED_PER_SEC = 58;

export function getClawSlotForPlushie(plushieId: PlushieId): ClawMachineSlot {
  const found = CLAW_MACHINE_SLOTS.find((s) => s.plushieId === plushieId);
  if (!found) {
    throw new Error(`Unknown plushie slot: ${plushieId}`);
  }
  return found;
}

/**
 * Returns plushies selectable for the requested mode.
 * In Prize Mode, already-owned plushies are strictly excluded so they cannot be re-caught or double-charged.
 * In Practice Mode, all 6 plushies remain selectable for unlimited free practice.
 */
export function getSelectableClawPlushies(
  mode: ClawMachineMode,
  ownedPlushieIds: readonly PlushieId[]
): PlushieId[] {
  const ownedSet = new Set<PlushieId>(ownedPlushieIds);
  if (mode === 'practice') {
    return ALL_PLUSHIES.map((p) => p.id);
  }
  return ALL_PLUSHIES.map((p) => p.id).filter((id) => !ownedSet.has(id));
}

export function canStartClawDrop(params: {
  mode: ClawMachineMode;
  selectedPlushieId: PlushieId | null;
  ownedPlushieIds: readonly PlushieId[];
  pounds: number;
  isDropping: boolean;
}): { allowed: boolean; reason?: string } {
  if (params.isDropping) {
    return { allowed: false, reason: 'Claw drop already in progress.' };
  }
  if (!params.selectedPlushieId || !(params.selectedPlushieId in PLUSHIE_CATALOGUE)) {
    return { allowed: false, reason: 'Select a plushie target first.' };
  }
  if (params.mode === 'practice') {
    return { allowed: true };
  }
  if (params.ownedPlushieIds.includes(params.selectedPlushieId)) {
    return {
      allowed: false,
      reason: 'Already owned — choose an unowned plushie or switch to Practice Mode.',
    };
  }
  if (params.pounds < CLAW_MACHINE_PRIZE_COST_POUNDS) {
    return {
      allowed: false,
      reason: `Need £${CLAW_MACHINE_PRIZE_COST_POUNDS} available for Prize Mode (charged only on a catch).`,
    };
  }
  return { allowed: true };
}

/**
 * Pure deterministic catch evaluation: checks whether the dropped claw
 * aligns within the selected plushie's catch tolerance.
 */
export function evaluateClawCatch(
  clawXPercent: number,
  selectedPlushieId: PlushieId
): { caught: boolean; distancePercent: number; targetXPercent: number } {
  const slot = getClawSlotForPlushie(selectedPlushieId);
  const distancePercent = Math.abs(clawXPercent - slot.xPercent);
  return {
    caught: distancePercent <= slot.catchTolerancePercent,
    distancePercent,
    targetXPercent: slot.xPercent,
  };
}

export function clampClawX(xPercent: number): number {
  return Math.max(CLAW_MIN_X_PERCENT, Math.min(CLAW_MAX_X_PERCENT, xPercent));
}
