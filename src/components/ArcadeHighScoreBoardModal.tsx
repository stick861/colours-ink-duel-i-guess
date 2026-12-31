import React from 'react';
import { Award, Clock, Crown, Trophy, X } from 'lucide-react';
import type { FighterId } from '../engine/types';
import {
  ALL_EXPLORATION_ACTIVITIES,
  evaluateActivityMedal,
  formatActivityTimeMs,
  formatMedalLabel,
} from '../exploration/activities';
import { getExplorationArea } from '../exploration/areas';
import { PLAYABLE_EXPLORATION_FIGHTERS } from '../exploration/colourites';
import type {
  ActivityMedalTier,
  ExplorationProgressHudSnapshot,
} from '../exploration/types';

interface ArcadeHighScoreBoardModalProps {
  activeAvatarId: FighterId;
  activeAvatarName: string;
  activeAvatarColor: string;
  explorationProgress: ExplorationProgressHudSnapshot;
  onClose: () => void;
}

const CLASSIC_ARCADE_CABINET_TOP_THREE: ReadonlyArray<{
  rank: number;
  name: string;
  score: string;
  color: string;
  note: string;
}> = [
  {
    rank: 1,
    name: 'ROSE',
    score: '99,400',
    color: '#F43F5E',
    note: 'Rhythm Rush All-Time Champ',
  },
  {
    rank: 2,
    name: 'BLACK',
    score: '88,120',
    color: '#475569',
    note: 'Pixel Brawler 1-Credit Clear',
  },
  {
    rank: 3,
    name: 'GOLD',
    score: '41,200',
    color: '#D97706',
    note: 'Neon Racer Time Attack',
  },
];

function getMedalBadgeClasses(tier: ActivityMedalTier | null | undefined): string {
  switch (tier) {
    case 'gold':
      return 'border-[#92400E] bg-[#FACC15] text-[#14151C]';
    case 'silver':
      return 'border-[#475569] bg-[#E2E8F0] text-[#14151C]';
    case 'bronze':
      return 'border-[#7C2D12] bg-[#FDBA74] text-[#14151C]';
    default:
      return 'border-[#14151C]/20 bg-[#F1F5F9] text-[#64748B]';
  }
}

export const ArcadeHighScoreBoardModal: React.FC<ArcadeHighScoreBoardModalProps> = ({
  activeAvatarId,
  activeAvatarName,
  activeAvatarColor,
  explorationProgress,
  onClose,
}) => {
  const totalCourses = ALL_EXPLORATION_ACTIVITIES.length;
  const goldCount = ALL_EXPLORATION_ACTIVITIES.filter(
    (act) => explorationProgress.activityMedals[act.id] === 'gold'
  ).length;
  const medalledCount = ALL_EXPLORATION_ACTIVITIES.filter((act) =>
    Boolean(explorationProgress.activityMedals[act.id])
  ).length;
  const totalCharacterRecords = ALL_EXPLORATION_ACTIVITIES.reduce((sum, act) => {
    const byChar = explorationProgress.activityBestTimesByCharMs[act.id];
    if (!byChar) return sum;
    return (
      sum +
      PLAYABLE_EXPLORATION_FIGHTERS.filter(
        (fighter) => typeof byChar[fighter.id] === 'number'
      ).length
    );
  }, 0);
  const maxCharacterRecords = totalCourses * PLAYABLE_EXPLORATION_FIGHTERS.length;

  return (
    <div
      data-testid="arcade-high-score-board-modal"
      role="dialog"
      aria-modal="true"
      aria-label="The Arcade High Score Board"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#14151C]/75 p-3 sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-3 border-[#14151C] bg-[#FAF6EC] text-[#14151C] shadow-[8px_8px_0px_#F59E0B]">
        {/* Arcade Marquee Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14151C] bg-[#14151C] px-5 py-3.5 text-[#FAF6EC]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FACC15] bg-[#F59E0B] text-[#14151C]">
              <Trophy className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                The Arcade · Town-Wide Time-Trial &amp; Medal Ledger
              </div>
              <h2 className="font-display truncate text-lg font-extrabold tracking-tight sm:text-xl">
                Official High Score Board
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-[#FAF6EC] sm:inline-flex">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/50"
                style={{ backgroundColor: activeAvatarColor }}
                aria-hidden="true"
              />
              <span>Viewing as {activeAvatarName}</span>
            </div>

            <button
              type="button"
              data-testid="arcade-board-close-btn"
              onClick={onClose}
              aria-label="Close High Score Board"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-[#FAF6EC]/35 bg-[#1E202B] px-3 text-xs font-extrabold text-[#FAF6EC] hover:border-[#FAF6EC] cursor-pointer"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
              <span className="rounded bg-[#FAF6EC]/15 px-1.5 py-0.5 font-mono-num text-[10px]">
                ESC
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Board Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Top Strip: Classic Arcade Cabinet Top 3 + Course Mastery Summary */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <section
              data-testid="arcade-cabinet-leaderboard"
              className="rounded-xl border-2 border-[#14151C] bg-[#14151C] p-3.5 text-[#FAF6EC] shadow-[4px_4px_0px_#14151C] lg:col-span-7"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono-num text-[10.5px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                  <Crown className="h-3.5 w-3.5" />
                  <span>Arcade Floor Cabinets — All-Time Top 3</span>
                </div>
                <span className="font-mono-num text-[10px] font-bold text-[#94A3B8]">
                  Downtown High Street
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {CLASSIC_ARCADE_CABINET_TOP_THREE.map((entry) => (
                  <div
                    key={entry.rank}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono-num text-[10px] font-black text-[#FACC15]">
                        #{entry.rank} {entry.name}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-0.5 font-mono-num text-base font-black tracking-tight text-white">
                      {entry.score}
                    </div>
                    <div className="truncate text-[10px] font-semibold text-[#94A3B8]">
                      {entry.note}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section
              data-testid="arcade-mastery-summary"
              className="flex flex-col justify-between rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0px_#14151C] lg:col-span-5"
            >
              <div className="flex items-center gap-1.5 font-mono-num text-[10.5px] font-extrabold uppercase tracking-wider text-[#B45309]">
                <Award className="h-3.5 w-3.5" />
                <span>Time-Trial Mastery</span>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-[#14151C]/20 bg-[#FEF9C3] px-2.5 py-2 text-center">
                  <div className="text-[10px] font-bold text-[#854D0E]">Gold</div>
                  <div
                    data-testid="arcade-board-gold-count"
                    className="font-mono-num text-lg font-black text-[#14151C]"
                  >
                    {goldCount}/{totalCourses}
                  </div>
                </div>
                <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-2.5 py-2 text-center">
                  <div className="text-[10px] font-bold text-[#64748B]">Medals</div>
                  <div
                    data-testid="arcade-board-medalled-count"
                    className="font-mono-num text-lg font-black text-[#14151C]"
                  >
                    {medalledCount}/{totalCourses}
                  </div>
                </div>
                <div className="rounded-lg border border-[#14151C]/20 bg-[#FAF6EC] px-2.5 py-2 text-center">
                  <div className="text-[10px] font-bold text-[#64748B]">Records</div>
                  <div
                    data-testid="arcade-board-char-records-count"
                    className="font-mono-num text-lg font-black text-[#14151C]"
                  >
                    {totalCharacterRecords}/{maxCharacterRecords}
                  </div>
                </div>
              </div>

              <p className="mt-2 text-[11px] font-semibold leading-snug text-[#475569]">
                Every playable Colourite records their own personal best on all {totalCourses} timed courses.
              </p>
            </section>
          </div>

          {/* 6 Timed Activities & Per-Character Personal Bests */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#B45309]" />
                <h3 className="font-display text-base font-extrabold tracking-tight text-[#14151C]">
                  COLOURS Timed Course Records ({totalCourses} Courses)
                </h3>
              </div>
              <span className="text-xs font-bold text-[#64748B]">
                All six Colourites can earn Gold without perks or shortcuts
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {ALL_EXPLORATION_ACTIVITIES.map((act) => {
                const bestOverall = explorationProgress.activityBestTimesMs[act.id];
                const bestMedal =
                  explorationProgress.activityMedals[act.id] ??
                  (bestOverall !== undefined
                    ? evaluateActivityMedal(bestOverall, act.medalThresholds)
                    : null);
                const byChar =
                  explorationProgress.activityBestTimesByCharMs[act.id] ?? {};

                return (
                  <article
                    key={act.id}
                    data-testid={`arcade-board-course-${act.id}`}
                    data-medal={bestMedal ?? 'none'}
                    className="flex flex-col gap-3 rounded-xl border-2 border-[#14151C] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0px_#14151C]"
                  >
                    {/* Course Title & Overall Best */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-[#14151C]"
                            style={{ backgroundColor: act.accentColor }}
                            aria-hidden="true"
                          />
                          <h4 className="font-display truncate text-sm font-extrabold text-[#14151C]">
                            {act.title}
                          </h4>
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold text-[#64748B]">
                          {getExplorationArea(act.areaId).name}
                          {act.isOptionalExpansion ? ' · Bonus Course' : ' · Field Guide Course'}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          data-testid={`arcade-board-medal-${act.id}`}
                          className={`rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-black uppercase tracking-wider ${getMedalBadgeClasses(bestMedal)}`}
                        >
                          {bestMedal ? `${formatMedalLabel(bestMedal)} Medal` : 'No Medal Yet'}
                        </span>
                        <span
                          data-testid={`arcade-board-best-${act.id}`}
                          className="font-mono-num text-xs font-extrabold text-[#14151C]"
                        >
                          {bestOverall !== undefined
                            ? `Best ${formatActivityTimeMs(bestOverall)}`
                            : 'Not Cleared'}
                        </span>
                      </div>
                    </div>

                    {/* Medal Targets Strip */}
                    <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#14151C]/15 bg-[#FAF6EC] px-2.5 py-1.5 font-mono-num text-[10.5px] font-extrabold">
                      <div className="text-[#92400E]">
                        Gold ≤ {formatActivityTimeMs(act.medalThresholds.goldMs)}
                      </div>
                      <div className="text-center text-[#475569]">
                        Silver ≤ {formatActivityTimeMs(act.medalThresholds.silverMs)}
                      </div>
                      <div className="text-right text-[#9A3412]">
                        Bronze ≤ {formatActivityTimeMs(act.medalThresholds.bronzeMs)}
                      </div>
                    </div>

                    {/* Individual Personal Bests for All 6 Colourites */}
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                      {PLAYABLE_EXPLORATION_FIGHTERS.map((fighter) => {
                        const charMs = byChar[fighter.id];
                        const charMedal =
                          typeof charMs === 'number'
                            ? evaluateActivityMedal(charMs, act.medalThresholds)
                            : null;
                        const isActive = fighter.id === activeAvatarId;

                        return (
                          <div
                            key={fighter.id}
                            data-testid={`arcade-board-pb-${act.id}-${fighter.id}`}
                            data-has-record={typeof charMs === 'number' ? 'true' : 'false'}
                            className={`flex flex-col items-center rounded-lg border px-1.5 py-1.5 text-center ${
                              isActive
                                ? 'border-[#14151C] bg-[#FEF9C3] shadow-[2px_2px_0px_#14151C]'
                                : 'border-[#14151C]/15 bg-[#F8FAFC]'
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full border border-[#14151C]/60"
                                style={{ backgroundColor: fighter.color }}
                                aria-hidden="true"
                              />
                              <span className="text-[10px] font-extrabold text-[#14151C]">
                                {fighter.name}
                              </span>
                            </div>
                            <span
                              className={`mt-0.5 font-mono-num text-[11px] font-black ${
                                typeof charMs === 'number'
                                  ? 'text-[#14151C]'
                                  : 'text-[#94A3B8]'
                              }`}
                            >
                              {typeof charMs === 'number'
                                ? formatActivityTimeMs(charMs)
                                : '—'}
                            </span>
                            <span className="mt-0.5 font-mono-num text-[9px] font-extrabold uppercase tracking-wider text-[#64748B]">
                              {charMedal ? formatMedalLabel(charMedal) : '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
