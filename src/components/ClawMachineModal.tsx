import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  canStartClawDrop,
  clampClawX,
  CLAW_MACHINE_SLOTS,
  CLAW_MOVE_SPEED_PER_SEC,
  evaluateClawCatch,
  getClawSlotForPlushie,
  getSelectableClawPlushies,
} from '../exploration/clawMachine';
import { formatPounds } from '../exploration/fieldGuide';
import {
  ALL_PLUSHIES,
  CLAW_MACHINE_PRIZE_COST_POUNDS,
  PLUSHIE_CATALOGUE,
} from '../exploration/shops';
import type {
  ClawMachineMode,
  ExplorationProgressHudSnapshot,
  PlushieId,
} from '../exploration/types';

interface ClawMachineModalProps {
  explorationProgress: ExplorationProgressHudSnapshot;
  onResolveAttempt: (attempt: {
    mode: ClawMachineMode;
    plushieId: PlushieId;
    caught: boolean;
  }) => {
    chargedPounds: number;
    newlyOwned: boolean;
    reason?: string;
  };
  onClose: () => void;
}

type ClawPhase = 'idle' | 'descending' | 'grabbing' | 'ascending';

interface ClawResultBanner {
  tone: 'success' | 'practice' | 'miss';
  headline: string;
  detail: string;
}

export const ClawMachineModal: React.FC<ClawMachineModalProps> = ({
  explorationProgress,
  onResolveAttempt,
  onClose,
}) => {
  const ownedSet = useMemo(
    () => new Set(explorationProgress.ownedPlushieIds),
    [explorationProgress.ownedPlushieIds]
  );

  const selectablePrizeIds = useMemo(
    () => getSelectableClawPlushies('prize', explorationProgress.ownedPlushieIds),
    [explorationProgress.ownedPlushieIds]
  );

  const [mode, setMode] = useState<ClawMachineMode>(() =>
    selectablePrizeIds.length > 0 &&
    explorationProgress.pounds >= CLAW_MACHINE_PRIZE_COST_POUNDS
      ? 'prize'
      : 'practice'
  );
  const [selectedPlushieId, setSelectedPlushieId] = useState<PlushieId | null>(
    () => selectablePrizeIds[0] ?? ALL_PLUSHIES[0].id
  );
  const [clawX, setClawX] = useState<number>(50);
  const [clawDepth, setClawDepth] = useState<number>(0); // 0 = top rail, 100 = prize floor
  const [phase, setPhase] = useState<ClawPhase>('idle');
  const [grabbedPlushieId, setGrabbedPlushieId] = useState<PlushieId | null>(null);
  const [lastResult, setLastResult] = useState<ClawResultBanner | null>(null);

  const moveDirRef = useRef<-1 | 0 | 1>(0);
  const clawXRef = useRef<number>(50);
  const phaseRef = useRef<ClawPhase>('idle');
  const dropTimersRef = useRef<number[]>([]);

  clawXRef.current = clawX;
  phaseRef.current = phase;

  // Keep selectedPlushieId valid whenever mode or ownedPlushieIds change
  useEffect(() => {
    if (mode === 'prize') {
      if (!selectedPlushieId || ownedSet.has(selectedPlushieId)) {
        setSelectedPlushieId(selectablePrizeIds[0] ?? null);
      }
    } else if (!selectedPlushieId) {
      setSelectedPlushieId(ALL_PLUSHIES[0].id);
    }
  }, [mode, ownedSet, selectablePrizeIds, selectedPlushieId]);

  // Clear pending animation timeouts on unmount
  useEffect(() => {
    return () => {
      for (const timerId of dropTimersRef.current) {
        window.clearTimeout(timerId);
      }
      dropTimersRef.current = [];
    };
  }, []);

  // Smooth horizontal gantry movement loop while idle
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (phaseRef.current === 'idle' && moveDirRef.current !== 0) {
        setClawX((prev) =>
          clampClawX(prev + moveDirRef.current * CLAW_MOVE_SPEED_PER_SEC * dt)
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const dropCheck = canStartClawDrop({
    mode,
    selectedPlushieId,
    ownedPlushieIds: explorationProgress.ownedPlushieIds,
    pounds: explorationProgress.pounds,
    isDropping: phase !== 'idle',
  });

  const handleDropClaw = useCallback(() => {
    if (phaseRef.current !== 'idle' || !selectedPlushieId) return;
    const check = canStartClawDrop({
      mode,
      selectedPlushieId,
      ownedPlushieIds: explorationProgress.ownedPlushieIds,
      pounds: explorationProgress.pounds,
      isDropping: false,
    });
    if (!check.allowed) return;

    moveDirRef.current = 0;
    const dropX = clawXRef.current;
    const targetId = selectedPlushieId;
    const dropMode = mode;
    const evalRes = evaluateClawCatch(dropX, targetId);

    setLastResult(null);
    setGrabbedPlushieId(null);
    setPhase('descending');
    setClawDepth(100);

    const t1 = window.setTimeout(() => {
      setPhase('grabbing');
      if (evalRes.caught) {
        setGrabbedPlushieId(targetId);
      }
    }, 340);

    const t2 = window.setTimeout(() => {
      setPhase('ascending');
      setClawDepth(0);
    }, 560);

    const t3 = window.setTimeout(() => {
      const outcome = onResolveAttempt({
        mode: dropMode,
        plushieId: targetId,
        caught: evalRes.caught,
      });

      const plushie = PLUSHIE_CATALOGUE[targetId];
      if (dropMode === 'practice') {
        setLastResult(
          evalRes.caught
            ? {
                tone: 'practice',
                headline: `Practice Catch — ${plushie.name}! (£0)`,
                detail:
                  'Spot-on alignment! Switch to Prize Mode (£5 on catch only) to win it for Green’s Keepsake Shelf.',
              }
            : {
                tone: 'miss',
                headline: 'Practice Miss (£0)',
                detail:
                  'Line up the gantry directly over your target plushie and try again for free.',
              }
        );
      } else if (evalRes.caught && outcome.newlyOwned) {
        setLastResult({
          tone: 'success',
          headline: `Caught ${plushie.name}! (-${formatPounds(outcome.chargedPounds)})`,
          detail: `${plushie.catchLine} Sent straight to Green's Living Room Keepsake Shelf!`,
        });
      } else {
        setLastResult({
          tone: 'miss',
          headline: 'Claw Missed — £0 Charged',
          detail:
            'No money was deducted. Missed drops are always free — line up again and give it another go!',
        });
      }

      setGrabbedPlushieId(null);
      setPhase('idle');
    }, 920);

    dropTimersRef.current.push(t1, t2, t3);
  }, [
    explorationProgress.ownedPlushieIds,
    explorationProgress.pounds,
    mode,
    onResolveAttempt,
    selectedPlushieId,
  ]);

  // Keyboard controls inside modal (A/D or ArrowLeft/ArrowRight to steer, Space/Enter to drop)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveDirRef.current = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveDirRef.current = 1;
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (
          document.activeElement &&
          document.activeElement.tagName === 'BUTTON' &&
          e.key === 'Enter'
        ) {
          return;
        }
        e.preventDefault();
        handleDropClaw();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (
        (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') &&
        moveDirRef.current === -1
      ) {
        moveDirRef.current = 0;
      } else if (
        (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') &&
        moveDirRef.current === 1
      ) {
        moveDirRef.current = 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      moveDirRef.current = 0;
    };
  }, [handleDropClaw]);

  const selectedSlot = selectedPlushieId
    ? getClawSlotForPlushie(selectedPlushieId)
    : null;
  const isAligned =
    selectedSlot !== null &&
    Math.abs(clawX - selectedSlot.xPercent) <= selectedSlot.catchTolerancePercent;

  return (
    <div
      data-testid="claw-machine-modal"
      data-mode={mode}
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label="The Arcade Claw Machine"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#F43F5E]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#14151C] px-5 py-3 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FDA4AF] bg-[#F43F5E] text-white">
              <Sparkles className="h-5 w-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#FDA4AF]">
                The Arcade · Colourite Plushie Claw Machine
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                Stickman Land Claw Machine
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              data-testid="claw-wallet-balance"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 font-mono-num text-xs font-black text-[#86EFAC] whitespace-nowrap shrink-0"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{formatPounds(explorationProgress.pounds)}</span>
            </div>

            <button
              type="button"
              data-testid="claw-close-btn"
              onClick={onClose}
              aria-label="Close Claw Machine"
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
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5">
          {/* Mode Selector + Rules Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border-2 border-[#14151C] bg-[#EFE9DA] p-1">
              <button
                type="button"
                disabled={phase !== 'idle'}
                data-testid="claw-mode-practice-btn"
                onClick={() => {
                  setMode('practice');
                  setLastResult(null);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'practice'
                    ? 'bg-[#14151C] text-[#FAF6EC]'
                    : 'text-[#475569] hover:text-[#14151C]'
                }`}
              >
                Practice Mode (Free · £0)
              </button>
              <button
                type="button"
                disabled={phase !== 'idle'}
                data-testid="claw-mode-prize-btn"
                onClick={() => {
                  setMode('prize');
                  setLastResult(null);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'prize'
                    ? 'bg-[#F43F5E] text-white'
                    : 'text-[#475569] hover:text-[#14151C]'
                }`}
              >
                Prize Mode (£{CLAW_MACHINE_PRIZE_COST_POUNDS} on Catch Only)
              </button>
            </div>

            <div className="font-mono-num text-xs font-extrabold text-[#475569]">
              Plushies Collected: {ownedSet.size}/{ALL_PLUSHIES.length} · Misses always £0
            </div>
          </div>

          {/* Interactive Claw Bay Visual */}
          <div className="relative overflow-hidden rounded-xl border-2 border-[#14151C] bg-[#1E1B4B] p-3 text-white shadow-[4px_4px_0px_#14151C]">
            {/* Top Status Row inside Bay */}
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#CBD5E1]">
              <span>
                Target:{' '}
                <strong className="text-white">
                  {selectedPlushieId
                    ? PLUSHIE_CATALOGUE[selectedPlushieId].name
                    : 'All 6 Plushies Collected'}
                </strong>
              </span>
              <span
                data-testid="claw-alignment-status"
                className={`font-mono-num font-black ${
                  isAligned ? 'text-[#86EFAC]' : 'text-[#FDE047]'
                }`}
              >
                {selectedPlushieId
                  ? isAligned
                    ? 'ALIGNED — DROP NOW'
                    : `Position ${Math.round(clawX)}%`
                  : 'Complete'}
              </span>
            </div>

            {/* SVG Cabinet Bay */}
            <svg
              viewBox="0 0 600 220"
              className="h-40 w-full rounded-lg border-2 border-white/15 bg-[#0F172A]"
              role="img"
              aria-label="Claw machine prize bay"
            >
              {/* Top Gantry Rail */}
              <rect x="20" y="18" width="560" height="8" rx="4" fill="#475569" />

              {/* Subtle target guide lane */}
              {selectedSlot && (
                <rect
                  x={(selectedSlot.xPercent / 100) * 600 - 30}
                  y="26"
                  width="60"
                  height="168"
                  fill={isAligned ? 'rgba(34, 197, 94, 0.16)' : 'rgba(250, 204, 21, 0.08)'}
                />
              )}

              {/* Prize Floor Shelf */}
              <rect x="16" y="192" width="568" height="18" rx="6" fill="#334155" />

              {/* 6 Plushies along Prize Floor */}
              {CLAW_MACHINE_SLOTS.map((slot) => {
                const plushie = PLUSHIE_CATALOGUE[slot.plushieId];
                const isOwned = ownedSet.has(slot.plushieId);
                const isSelected = selectedPlushieId === slot.plushieId;
                const isGrabbed = grabbedPlushieId === slot.plushieId;
                const cx = (slot.xPercent / 100) * 600;
                const baseY = isGrabbed ? 52 + (clawDepth / 100) * 114 : 166;
                const hiddenInPrizeMode = mode === 'prize' && isOwned;

                return (
                  <g
                    key={slot.plushieId}
                    opacity={hiddenInPrizeMode ? 0.22 : 1}
                    style={{ transition: 'transform 280ms ease' }}
                  >
                    {isSelected && !hiddenInPrizeMode && (
                      <circle
                        cx={cx}
                        cy={baseY + 4}
                        r="26"
                        fill="none"
                        stroke={isAligned ? '#4ADE80' : '#FACC15'}
                        strokeWidth="2.5"
                        strokeDasharray="5 3"
                      />
                    )}
                    {/* Plushie Head & Body */}
                    <circle
                      cx={cx}
                      cy={baseY - 12}
                      r="12"
                      fill={plushie.color}
                      stroke="#FAF6EC"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={cx - 11}
                      y={baseY}
                      width="22"
                      height="20"
                      rx="8"
                      fill={plushie.color}
                      stroke="#FAF6EC"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={cx - 4}
                      cy={baseY - 13}
                      r="2"
                      fill={plushie.fighterId === 'black' ? '#FAF6EC' : '#14151C'}
                    />
                    <circle
                      cx={cx + 4}
                      cy={baseY - 13}
                      r="2"
                      fill={plushie.fighterId === 'black' ? '#FAF6EC' : '#14151C'}
                    />
                    <text
                      x={cx}
                      y="205"
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="10"
                      fontWeight="700"
                    >
                      {hiddenInPrizeMode ? 'OWNED' : plushie.fighterId.toUpperCase()}
                    </text>
                  </g>
                );
              })}

              {/* Moving Claw Gantry & Cable */}
              {(() => {
                const gx = (clawX / 100) * 600;
                const headY = 44 + (clawDepth / 100) * 114;
                return (
                  <g>
                    {/* Trolley Box */}
                    <rect
                      x={gx - 18}
                      y="10"
                      width="36"
                      height="20"
                      rx="5"
                      fill="#F59E0B"
                      stroke="#14151C"
                      strokeWidth="2"
                    />
                    {/* Cable */}
                    <line
                      x1={gx}
                      y1="30"
                      x2={gx}
                      y2={headY}
                      stroke="#E2E8F0"
                      strokeWidth="3"
                    />
                    {/* Claw Prongs */}
                    <circle cx={gx} cy={headY} r="6" fill="#CBD5E1" />
                    <path
                      d={`M${gx - 4} ${headY + 3} L${gx - 15} ${headY + 18} L${gx - 9} ${headY + 26}`}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={`M${gx + 4} ${headY + 3} L${gx + 15} ${headY + 18} L${gx + 9} ${headY + 26}`}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })()}
            </svg>

            {/* Controls Bar */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={phase !== 'idle'}
                  data-testid="claw-move-left-btn"
                  onMouseDown={() => {
                    moveDirRef.current = -1;
                  }}
                  onMouseUp={() => {
                    moveDirRef.current = 0;
                  }}
                  onMouseLeave={() => {
                    if (moveDirRef.current === -1) moveDirRef.current = 0;
                  }}
                  onClick={() => {
                    if (phase === 'idle') setClawX((prev) => clampClawX(prev - 6));
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border-2 border-white/30 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Left [A]</span>
                </button>
                <button
                  type="button"
                  disabled={phase !== 'idle'}
                  data-testid="claw-move-right-btn"
                  onMouseDown={() => {
                    moveDirRef.current = 1;
                  }}
                  onMouseUp={() => {
                    moveDirRef.current = 0;
                  }}
                  onMouseLeave={() => {
                    if (moveDirRef.current === 1) moveDirRef.current = 0;
                  }}
                  onClick={() => {
                    if (phase === 'idle') setClawX((prev) => clampClawX(prev + 6));
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border-2 border-white/30 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Right [D]</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!dropCheck.allowed}
                data-testid="claw-drop-btn"
                onClick={handleDropClaw}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border-2 border-[#14151C] px-5 py-2 text-xs font-black whitespace-nowrap shrink-0 transition-transform duration-150 ${
                  dropCheck.allowed
                    ? 'bg-[#FACC15] text-[#14151C] shadow-[3px_3px_0px_#14151C] hover:-translate-y-0.5 cursor-pointer'
                    : 'bg-[#475569] text-[#CBD5E1] cursor-not-allowed'
                }`}
              >
                <ArrowDown className="h-4 w-4 stroke-[2.6]" />
                <span>
                  {phase !== 'idle'
                    ? 'Dropping Claw...'
                    : mode === 'practice'
                      ? 'Drop Claw (Free · Space)'
                      : `Drop Claw (£${CLAW_MACHINE_PRIZE_COST_POUNDS} if Caught · Space)`}
                </span>
              </button>
            </div>
          </div>

          {/* Result or Eligibility Notice */}
          {lastResult ? (
            <div
              data-testid="claw-result-banner"
              data-tone={lastResult.tone}
              role="status"
              className={`rounded-xl border-2 border-[#14151C] px-3.5 py-2 ${
                lastResult.tone === 'success'
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : lastResult.tone === 'practice'
                    ? 'bg-[#FEF9C3] text-[#713F12]'
                    : 'bg-[#F1F5F9] text-[#334155]'
              }`}
            >
              <div className="font-display text-sm font-extrabold">
                {lastResult.headline}
              </div>
              <div className="text-xs font-semibold">{lastResult.detail}</div>
            </div>
          ) : (
            !dropCheck.allowed &&
            phase === 'idle' &&
            dropCheck.reason && (
              <div
                data-testid="claw-blocked-notice"
                className="rounded-xl border-2 border-[#14151C]/25 bg-[#FEF3C7] px-4 py-2.5 text-xs font-bold text-[#92400E]"
              >
                {dropCheck.reason}
              </div>
            )
          )}

          {/* Plushie Target Picker (Owned Plushies Locked in Prize Mode) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-[#14151C]">
                Select Target Plushie
              </h3>
              <span className="text-xs font-semibold text-[#64748B]">
                {mode === 'prize'
                  ? 'Owned plushies are retired from Prize Mode'
                  : 'All 6 plushies open for free practice'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {ALL_PLUSHIES.map((plushie) => {
                const isOwned = ownedSet.has(plushie.id);
                const disabledInPrize = mode === 'prize' && isOwned;
                const isSelected = selectedPlushieId === plushie.id;

                return (
                  <button
                    key={plushie.id}
                    type="button"
                    disabled={disabledInPrize || phase !== 'idle'}
                    data-testid={`claw-target-${plushie.id}`}
                    data-owned={isOwned ? 'true' : 'false'}
                    onClick={() => {
                      setSelectedPlushieId(plushie.id);
                      setLastResult(null);
                    }}
                    className={`flex flex-col items-center gap-0.5 rounded-xl border-2 px-2 py-2 text-center transition-all ${
                      disabledInPrize
                        ? 'border-[#166534]/40 bg-[#F0FDF4] text-[#166534] opacity-75 cursor-not-allowed'
                        : isSelected
                          ? 'border-[#14151C] bg-[#FEF9C3] shadow-[3px_3px_0px_#14151C] cursor-pointer'
                          : 'border-[#14151C]/20 bg-[#FFFFFF] hover:border-[#14151C] cursor-pointer'
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full border-2 border-[#14151C]"
                      style={{ backgroundColor: plushie.color }}
                      aria-hidden="true"
                    />
                    <span className="font-display text-xs font-extrabold text-[#14151C]">
                      {plushie.fighterId.charAt(0).toUpperCase() +
                        plushie.fighterId.slice(1)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#475569]">
                      {isOwned ? (
                        <>
                          <Check className="h-3 w-3 text-[#16A34A]" />
                          <span>Owned</span>
                        </>
                      ) : (
                        <span>Available</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
