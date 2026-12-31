import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Film,
  Flame,
  Lock,
  Play,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { formatActivityTimeMs, formatMedalLabel } from '../exploration/activities';
import {
  getCutsceneTheaterCatalog,
  getPostGameBossRematches,
  getPostGameUnlockSummary,
  POST_GAME_KEEPSAKES,
  POST_GAME_UNLOCK_MISSION_ID,
  PostGameBossId,
  PostGameKeepsakeId,
  PostGameSaveData,
  WAFFLE_CUP_SPRINT_COURSE,
} from '../exploration/postGame';
import { FighterId } from '../engine/types';
import { StoryActNumber, StoryDifficulty } from '../exploration/types';

export interface PostGameTheaterModalProps {
  postGameProgress: PostGameSaveData;
  activeAvatarId: FighterId;
  onClose: () => void;
  onLaunchBossRematch: (bossId: PostGameBossId, difficulty: StoryDifficulty) => void;
  onLaunchTheaterCutscene: (sceneId: string) => void;
  onStartWaffleCupSprint: () => void;
  onEquipPostGameBadge: (badgeId: PostGameKeepsakeId | null) => void;
}

type TheaterTab = 'bosses' | 'cutscenes' | 'waffle';
type CutsceneFilter = 'highlights' | StoryActNumber;

const FIGHTER_SWATCH: Record<FighterId, { bg: string; label: string }> = {
  green: { bg: '#22C55E', label: 'Green' },
  blue: { bg: '#3B82F6', label: 'Blue' },
  black: { bg: '#334155', label: 'Black' },
  orange: { bg: '#F97316', label: 'Orange' },
  red: { bg: '#EF4444', label: 'Red' },
  white: { bg: '#E2E8F0', label: 'White' },
};

const DIFFICULTY_OPTIONS: { id: StoryDifficulty; label: string; hint: string }[] = [
  { id: 'relaxed', label: 'Relaxed', hint: '0.8× HP · Forgiving pace' },
  { id: 'standard', label: 'Standard', hint: 'Canonical Boss Duel balance' },
  { id: 'hard', label: 'Hard', hint: '1.25× HP · Aggressive rival' },
];

export const PostGameTheaterModal: React.FC<PostGameTheaterModalProps> = ({
  postGameProgress,
  activeAvatarId,
  onClose,
  onLaunchBossRematch,
  onLaunchTheaterCutscene,
  onStartWaffleCupSprint,
  onEquipPostGameBadge,
}) => {
  const [activeTab, setActiveTab] = useState<TheaterTab>('bosses');
  const [difficulty, setDifficulty] = useState<StoryDifficulty>('standard');
  const [cutsceneFilter, setCutsceneFilter] = useState<CutsceneFilter>('highlights');

  const bosses = useMemo(() => getPostGameBossRematches(), []);
  const allCutscenes = useMemo(() => getCutsceneTheaterCatalog(), []);
  const summary = useMemo(
    () =>
      getPostGameUnlockSummary(
        { act5Completed: true, completedMissionIds: [POST_GAME_UNLOCK_MISSION_ID] },
        postGameProgress
      ),
    [postGameProgress]
  );

  const visibleCutscenes = useMemo(() => {
    if (cutsceneFilter === 'highlights') {
      return allCutscenes.filter((c) => c.isHighlight);
    }
    return allCutscenes.filter((c) => c.act === cutsceneFilter);
  }, [allCutscenes, cutsceneFilter]);

  const unlockedSet = useMemo(
    () => new Set<PostGameKeepsakeId>(postGameProgress.unlockedKeepsakeIds),
    [postGameProgress.unlockedKeepsakeIds]
  );

  const replayedSet = useMemo(
    () => new Set<string>(postGameProgress.replayedSceneIds),
    [postGameProgress.replayedSceneIds]
  );

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Living Town Rematch and Cutscene Theater"
      data-testid="postgame-theater-modal"
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-700/80 bg-slate-950/90 px-5 py-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Post-Game · Living Town</span>
            </div>
            <h2 className="mt-0.5 text-xl font-black tracking-tight text-white">
              Rematch &amp; Cutscene Theater
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              All 6 Boss Duels, Acts I–V cutscenes, Silver&apos;s Waffle Cup Sprint, and keepsake badges — campaign progress stays untouched.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-right sm:block">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Post-Game Progress
              </div>
              <div className="text-xs font-extrabold text-amber-300">
                {summary.bossesClearedCount}/{summary.totalBosses} Bosses · {summary.keepsakesUnlockedCount}/{summary.totalKeepsakes} Badges
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Rematch Theater"
              data-testid="close-postgame-theater-btn"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition hover:border-amber-400 hover:bg-slate-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900/95 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('bosses')}
            data-testid="postgame-tab-bosses"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'bosses'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Boss Rematches (6)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cutscenes')}
            data-testid="postgame-tab-cutscenes"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'cutscenes'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>Cutscene Theater ({allCutscenes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('waffle')}
            data-testid="postgame-tab-waffle"
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-black uppercase tracking-wider transition ${
              activeTab === 'waffle'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Waffle Cup &amp; Badges</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeTab === 'bosses' && (
            <div className="space-y-4">
              {/* Difficulty Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-950/60 px-4 py-3">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-slate-200">
                    Rematch Difficulty · Fighting as {FIGHTER_SWATCH[activeAvatarId].label}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Switch your active fighter in town before challenging, or test any housemate against all 6 Boss Duels.
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDifficulty(opt.id)}
                      title={opt.hint}
                      data-testid={`boss-difficulty-${opt.id}`}
                      className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                        difficulty === opt.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6 Boss Cards */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {bosses.map((boss) => {
                  const wins = postGameProgress.bossRematchWins[boss.id] ?? 0;
                  const bestDiff = postGameProgress.bossRematchBestDifficulty[boss.id];
                  const swatch = FIGHTER_SWATCH[boss.opponentId];
                  return (
                    <div
                      key={boss.id}
                      data-testid={`boss-card-${boss.id}`}
                      className="flex flex-col justify-between rounded-xl border border-slate-700/90 bg-slate-800/70 p-3.5 transition hover:border-amber-400/70"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-3.5 w-3.5 rounded-full border border-white/40"
                              style={{ backgroundColor: swatch.bg }}
                            />
                            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                              Act {boss.actRoman} · M{boss.missionNumber}
                            </span>
                          </div>
                          {wins > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-300">
                              <Check className="h-3 w-3" />
                              {wins} {wins === 1 ? 'Win' : 'Wins'}
                              {bestDiff ? ` · ${bestDiff}` : ''}
                            </span>
                          ) : (
                            <span className="rounded bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">
                              Unbeaten in Rematch
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-sm font-black text-white">
                          {boss.bossTitle}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-300">
                          {boss.missionTitle} · vs {boss.opponentName}
                        </div>
                        <p className="mt-1.5 text-xs leading-snug text-slate-400">
                          {boss.tagline}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-700/60 pt-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Arena: {boss.arenaTheme.replace(/_/g, ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onLaunchBossRematch(boss.id, difficulty)}
                          data-testid={`boss-rematch-btn-${boss.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-300"
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>Rematch</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'cutscenes' && (
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCutsceneFilter('highlights')}
                  data-testid="cutscene-filter-highlights"
                  className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                    cutsceneFilter === 'highlights'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Highlights
                </button>
                {([1, 2, 3, 4, 5] as StoryActNumber[]).map((actNum) => (
                  <button
                    key={actNum}
                    type="button"
                    onClick={() => setCutsceneFilter(actNum)}
                    data-testid={`cutscene-filter-act-${actNum}`}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                      cutsceneFilter === actNum
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Act {['I', 'II', 'III', 'IV', 'V'][actNum - 1]}
                  </button>
                ))}
              </div>

              {/* Scene List */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {visibleCutscenes.map((entry) => {
                  const watched = replayedSet.has(entry.sceneId);
                  return (
                    <div
                      key={entry.id}
                      data-testid={`theater-scene-${entry.sceneId}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-800/65 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                          <span className="text-amber-300">
                            Act {entry.actRoman} · M{entry.missionNumber}
                          </span>
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[9px] text-slate-300">
                            {entry.category}
                          </span>
                          {watched && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-300">
                              <Check className="h-3 w-3" />
                              Replayed
                            </span>
                          )}
                        </div>
                        <div className="truncate text-sm font-bold text-white">
                          {entry.sceneTitle}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {entry.missionTitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchTheaterCutscene(entry.sceneId)}
                        data-testid={`theater-watch-${entry.sceneId}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-sky-300"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Watch</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'waffle' && (
            <div className="space-y-4">
              {/* Silver's Waffle Cup Sprint Card */}
              <div className="rounded-xl border border-orange-400/60 bg-gradient-to-r from-orange-950/60 via-slate-900 to-slate-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-xl">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.18em] text-orange-300">
                      <Timer className="h-3.5 w-3.5" />
                      <span>Oak Lane Post-Game Time Trial</span>
                    </div>
                    <h3 className="mt-0.5 text-lg font-black text-white">
                      {WAFFLE_CUP_SPRINT_COURSE.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Silver set up a 6-ring traversal circuit along Oak Lane (no Prism tech, just footwork and a very serious waffle iron). Hit every ring before the 36s buzzer to claim your medal and local best time.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="rounded bg-amber-400/20 px-2 py-0.5 text-amber-200">
                        Gold ≤ {formatActivityTimeMs(WAFFLE_CUP_SPRINT_COURSE.medalThresholds.goldMs)}
                      </span>
                      <span className="rounded bg-slate-300/20 px-2 py-0.5 text-slate-200">
                        Silver ≤ {formatActivityTimeMs(WAFFLE_CUP_SPRINT_COURSE.medalThresholds.silverMs)}
                      </span>
                      <span className="rounded bg-orange-400/20 px-2 py-0.5 text-orange-200">
                        Bronze ≤ {formatActivityTimeMs(WAFFLE_CUP_SPRINT_COURSE.medalThresholds.bronzeMs)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2 text-right">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Personal Best
                      </div>
                      <div className="text-base font-black text-orange-300">
                        {postGameProgress.waffleSprintBestMs !== null
                          ? formatActivityTimeMs(postGameProgress.waffleSprintBestMs)
                          : 'No Time Yet'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {postGameProgress.waffleSprintMedal
                          ? `${formatMedalLabel(postGameProgress.waffleSprintMedal)} · `
                          : ''}
                        {postGameProgress.waffleSprintCompletions}{' '}
                        {postGameProgress.waffleSprintCompletions === 1 ? 'clear' : 'clears'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onStartWaffleCupSprint}
                      data-testid="start-waffle-sprint-btn"
                      className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-950 shadow transition hover:bg-orange-400"
                    >
                      <Timer className="h-4 w-4" />
                      <span>Start Waffle Cup Sprint</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Post-Game Keepsake Badges */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-200">
                    <Award className="h-4 w-4 text-amber-300" />
                    <span>Post-Game Keepsake Badges</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Equip one badge to display it cleanly in your Free Roam HUD.
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {POST_GAME_KEEPSAKES.map((ks) => {
                    const isUnlocked = unlockedSet.has(ks.id);
                    const isEquipped = postGameProgress.equippedBadgeId === ks.id;
                    return (
                      <div
                        key={ks.id}
                        data-testid={`postgame-keepsake-${ks.id}`}
                        className={`flex flex-col justify-between rounded-xl border p-3 ${
                          isUnlocked
                            ? 'border-slate-600 bg-slate-800/80'
                            : 'border-slate-800 bg-slate-900/60 opacity-75'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                              style={{
                                backgroundColor: isUnlocked ? ks.badgeBg : '#1E293B',
                                color: isUnlocked ? ks.badgeText : '#94A3B8',
                              }}
                            >
                              {isUnlocked ? (
                                <Award className="h-3 w-3" />
                              ) : (
                                <Lock className="h-3 w-3" />
                              )}
                              {ks.shortLabel}
                            </span>
                            {isEquipped && (
                              <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">
                                Equipped
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 text-sm font-black text-white">
                            {ks.name}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-300">
                            {ks.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-700/60 pt-2">
                          <span className="text-[10px] font-semibold text-slate-400">
                            {ks.unlockRequirement}
                          </span>
                          {isUnlocked ? (
                            <button
                              type="button"
                              onClick={() =>
                                onEquipPostGameBadge(isEquipped ? null : ks.id)
                              }
                              data-testid={`equip-postgame-badge-${ks.id}`}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase tracking-wider transition ${
                                isEquipped
                                  ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              }`}
                            >
                              {isEquipped ? 'Unequip' : 'Equip Badge'}
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              Locked
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
