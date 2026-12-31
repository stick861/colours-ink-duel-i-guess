import { FighterId } from '../../engine/types';
import {
  ActiveStorySwitchSequenceRuntime,
  AreaId,
  StoryBeatChoice,
  StoryCutsceneBeat,
  StoryFlagCondition,
  StoryFlagValue,
  StoryMissionDefinition,
  StoryMissionFailureState,
  StoryMissionId,
  StoryMissionObjectiveRuntime,
  StoryMissionStep,
  StoryMissionTransitionPlan,
  StoryOptionalEncounterSpec,
  StoryOptionalObjectiveSpec,
  StorySceneDefinition,
  StorySwitchHazardSpec,
  StorySwitchSequenceNode,
  StorySwitchSequenceSpec,
} from '../types';

/**
 * Runtime-safe readable story flag state accepted by pure flag/beat/step helpers.
 * Supports canonical persistent flags, transient replay overrides, and mission-local runtime flags.
 */
export interface StoryFlagReadableState {
  storyFlags: Record<string, StoryFlagValue>;
  isReplayRun: boolean;
  transientReplayFlags: Record<string, StoryFlagValue>;
  missionRuntimeFlags?: Record<string, StoryFlagValue>;
}

/**
 * Runtime-safe story flag reader:
 * 1. During a replay run, any flag written into `transientReplayFlags` overrides persistent `storyFlags`.
 * 2. Mission-scoped temporary state in `missionRuntimeFlags` is readable within the active mission run
 *    and never overwrites canonical `storyFlags`.
 * 3. Otherwise returns persistent canonical `storyFlags[key]`.
 */
export function getEffectiveStoryFlag(
  story: StoryFlagReadableState,
  key: string
): StoryFlagValue | undefined {
  if (
    story.isReplayRun &&
    Object.prototype.hasOwnProperty.call(story.transientReplayFlags, key)
  ) {
    return story.transientReplayFlags[key];
  }
  if (
    story.missionRuntimeFlags &&
    Object.prototype.hasOwnProperty.call(story.missionRuntimeFlags, key)
  ) {
    return story.missionRuntimeFlags[key];
  }
  return story.storyFlags[key];
}

/**
 * Pure reusable evaluator for single-flag predicates and `allOf` / `anyOf` combinators.
 * Always reads via `getEffectiveStoryFlag` so replay runs and mission-local flags stay consistent.
 */
export function evaluateStoryFlagCondition(
  condition: StoryFlagCondition | undefined,
  story: StoryFlagReadableState
): boolean {
  if (!condition) return true;
  if ('allOf' in condition) {
    return condition.allOf.every((child) =>
      evaluateStoryFlagCondition(child, story)
    );
  }
  if ('anyOf' in condition) {
    return condition.anyOf.some((child) =>
      evaluateStoryFlagCondition(child, story)
    );
  }
  const actual = getEffectiveStoryFlag(story, condition.key);
  if (condition.exists !== undefined) {
    const isPresent = actual !== undefined;
    if (isPresent !== condition.exists) return false;
  }
  if (condition.equals !== undefined && actual !== condition.equals) {
    return false;
  }
  if (condition.notEquals !== undefined && actual === condition.notEquals) {
    return false;
  }
  if (
    condition.oneOf !== undefined &&
    (actual === undefined || !condition.oneOf.includes(actual))
  ) {
    return false;
  }
  return true;
}

/**
 * Determines whether a cutscene beat should play for the current story/replay/mission state.
 */
export function shouldIncludeStoryBeat(
  beat: StoryCutsceneBeat,
  story: StoryFlagReadableState
): boolean {
  if (
    beat.requiredStoryFlag &&
    !evaluateStoryFlagCondition(beat.requiredStoryFlag, story)
  ) {
    return false;
  }
  if (
    beat.skipIfStoryFlag &&
    evaluateStoryFlagCondition(beat.skipIfStoryFlag, story)
  ) {
    return false;
  }
  return true;
}

/**
 * Filters a beat's branching choices against `requiredStoryFlag` conditions via `getEffectiveStoryFlag`.
 */
export function getAvailableStoryBeatChoices(
  beat: StoryCutsceneBeat | undefined | null,
  story: StoryFlagReadableState
): StoryBeatChoice[] {
  if (!beat?.choices || beat.choices.length === 0) return [];
  return beat.choices.filter((choice) =>
    evaluateStoryFlagCondition(choice.requiredStoryFlag, story)
  );
}

/**
 * Resolves flag-reactive dialogue lines, stage directions, and filtered choices for a beat.
 */
export function resolveStoryBeatForState(
  beat: StoryCutsceneBeat,
  story: StoryFlagReadableState
): StoryCutsceneBeat {
  let resolvedLine = beat.line;
  if (beat.lineByFlag) {
    const val = getEffectiveStoryFlag(story, beat.lineByFlag.key);
    const key = val !== undefined ? String(val) : '';
    resolvedLine =
      (key && Object.prototype.hasOwnProperty.call(beat.lineByFlag.variants, key)
        ? beat.lineByFlag.variants[key]
        : undefined) ??
      beat.lineByFlag.fallback ??
      beat.line;
  }

  let resolvedStageDirection = beat.stageDirection;
  if (beat.stageDirectionByFlag) {
    const val = getEffectiveStoryFlag(story, beat.stageDirectionByFlag.key);
    const key = val !== undefined ? String(val) : '';
    resolvedStageDirection =
      (key &&
      Object.prototype.hasOwnProperty.call(
        beat.stageDirectionByFlag.variants,
        key
      )
        ? beat.stageDirectionByFlag.variants[key]
        : undefined) ??
      beat.stageDirectionByFlag.fallback ??
      beat.stageDirection;
  }

  let resolvedChoices = beat.choices;
  if (beat.choices && beat.choices.some((c) => Boolean(c.requiredStoryFlag))) {
    resolvedChoices = getAvailableStoryBeatChoices(beat, story);
  }

  if (
    resolvedLine === beat.line &&
    resolvedStageDirection === beat.stageDirection &&
    resolvedChoices === beat.choices
  ) {
    return beat;
  }

  return {
    ...beat,
    line: resolvedLine,
    stageDirection: resolvedStageDirection,
    choices: resolvedChoices,
  };
}

/**
 * Returns all beat indices in `scene` that are currently eligible to play.
 */
export function getIncludedBeatIndices(
  scene: StorySceneDefinition,
  story: StoryFlagReadableState
): number[] {
  const indices: number[] = [];
  for (let i = 0; i < scene.beats.length; i++) {
    if (shouldIncludeStoryBeat(scene.beats[i], story)) {
      indices.push(i);
    }
  }
  return indices;
}

/**
 * Finds the first eligible beat index in `scene`, or -1 if all beats are gated out.
 */
export function findFirstIncludedBeatIndex(
  scene: StorySceneDefinition,
  story: StoryFlagReadableState
): number {
  for (let i = 0; i < scene.beats.length; i++) {
    if (shouldIncludeStoryBeat(scene.beats[i], story)) {
      return i;
    }
  }
  return -1;
}

/**
 * Finds the next eligible beat index strictly after `afterIndex`, or -1 if none remain.
 */
export function findNextIncludedBeatIndex(
  scene: StorySceneDefinition,
  afterIndex: number,
  story: StoryFlagReadableState
): number {
  for (let i = afterIndex + 1; i < scene.beats.length; i++) {
    if (shouldIncludeStoryBeat(scene.beats[i], story)) {
      return i;
    }
  }
  return -1;
}

/**
 * Determines whether a mission step should be played or skipped cleanly based on its flag condition.
 */
export function shouldIncludeMissionStep(
  step: StoryMissionStep,
  story: StoryFlagReadableState
): boolean {
  return evaluateStoryFlagCondition(step.requiredStoryFlag, story);
}

/**
 * Finds the next eligible step index strictly after `afterStepIndex`, or -1 if the mission is complete.
 */
export function findNextIncludedStepIndex(
  mission: StoryMissionDefinition,
  afterStepIndex: number,
  story: StoryFlagReadableState
): number {
  for (let i = afterStepIndex + 1; i < mission.steps.length; i++) {
    if (shouldIncludeMissionStep(mission.steps[i], story)) {
      return i;
    }
  }
  return -1;
}

/**
 * Pure mission step transition planner: determines whether advancing past `currentStepIndex`
 * moves to another eligible step (recording any skipped conditional steps and area/lead handoffs)
 * or completes the mission cleanly.
 */
export function resolveMissionTransitionPlan(
  mission: StoryMissionDefinition,
  currentStepIndex: number,
  currentAreaId: AreaId,
  currentAvatarId: FighterId,
  story: StoryFlagReadableState
): StoryMissionTransitionPlan {
  const skippedStepIds: string[] = [];
  for (let i = currentStepIndex + 1; i < mission.steps.length; i++) {
    const candidate = mission.steps[i];
    if (shouldIncludeMissionStep(candidate, story)) {
      const targetLeadId = candidate.switchLeadToFighterId ?? mission.leadFighterId;
      return {
        kind: 'next_step',
        nextStepIndex: i,
        nextStepId: candidate.id,
        requiresAreaChange: candidate.areaId !== currentAreaId,
        requiresLeadSwitch: targetLeadId !== currentAvatarId,
        targetAreaId: candidate.areaId,
        targetLeadId,
        skippedStepIds,
      };
    }
    skippedStepIds.push(candidate.id);
  }
  return {
    kind: 'complete_mission',
    nextStepIndex: null,
    nextStepId: null,
    requiresAreaChange: false,
    requiresLeadSwitch: false,
    targetAreaId: null,
    targetLeadId: null,
    skippedStepIds,
  };
}

/**
 * Returns optional objectives eligible during `step` under the current effective story flags.
 */
export function getEligibleOptionalObjectives(
  step: StoryMissionStep | undefined | null,
  story: StoryFlagReadableState
): StoryOptionalObjectiveSpec[] {
  if (!step?.optionalObjectives || step.optionalObjectives.length === 0) {
    return [];
  }
  return step.optionalObjectives.filter((opt) =>
    evaluateStoryFlagCondition(opt.requiredStoryFlag, story)
  );
}

/**
 * Returns optional encounters eligible during `step` under the current effective story flags.
 */
export function getEligibleOptionalEncounters(
  step: StoryMissionStep | undefined | null,
  story: StoryFlagReadableState
): StoryOptionalEncounterSpec[] {
  if (!step?.optionalEncounters || step.optionalEncounters.length === 0) {
    return [];
  }
  return step.optionalEncounters.filter((enc) =>
    evaluateStoryFlagCondition(enc.requiredStoryFlag, story)
  );
}

export interface MissionObjectiveTrackerInput extends StoryFlagReadableState {
  completedOptionalObjectiveIds: readonly string[];
  completedOptionalEncounterIds: readonly string[];
  failedOptionalEncounterIds: readonly string[];
  missionFailure: StoryMissionFailureState | null;
}

/**
 * Creates structured objective tracking records for the active mission step
 * (main required objective + any eligible optional objectives and optional encounters).
 */
export function createMissionObjectiveTrackers(
  mission: StoryMissionDefinition | null,
  activeStepIndex: number,
  runtime: MissionObjectiveTrackerInput
): StoryMissionObjectiveRuntime[] {
  if (!mission) return [];
  const step = mission.steps[activeStepIndex];
  if (!step) return [];

  const mainFailed = Boolean(
    runtime.missionFailure &&
      runtime.missionFailure.missionId === mission.id &&
      runtime.missionFailure.stepId === step.id
  );

  const trackers: StoryMissionObjectiveRuntime[] = [
    {
      id: step.id,
      label: step.objectiveText,
      areaId: step.areaId,
      optional: false,
      kind: 'main',
      status: mainFailed ? 'failed' : 'active',
      progress: 0,
      targetCount: 1,
    },
  ];

  for (const opt of getEligibleOptionalObjectives(step, runtime)) {
    const done = runtime.completedOptionalObjectiveIds.includes(opt.id);
    trackers.push({
      id: opt.id,
      label: opt.label,
      areaId: opt.areaId,
      optional: true,
      kind: 'optional_objective',
      status: done ? 'completed' : 'active',
      progress: done ? 1 : 0,
      targetCount: 1,
    });
  }

  for (const enc of getEligibleOptionalEncounters(step, runtime)) {
    const done = runtime.completedOptionalEncounterIds.includes(enc.id);
    const failed = runtime.failedOptionalEncounterIds.includes(enc.id);
    trackers.push({
      id: enc.id,
      label: enc.label,
      areaId: enc.areaId,
      optional: true,
      kind: 'optional_encounter',
      status: done ? 'completed' : failed ? 'failed' : 'active',
      progress: done ? 1 : 0,
      targetCount: 1,
    });
  }

  return trackers;
}

export interface RenderableOptionalWorldMarker {
  kind: 'optional_objective' | 'optional_encounter';
  id: string;
  waypointKey: string;
  areaId: AreaId;
  x: number;
  y: number;
  range: number;
  label: string;
  markerLabel: string;
  promptText: string;
  accentColor: string;
}

export interface OptionalWorldMarkerEligibilityInput extends StoryFlagReadableState {
  completedOptionalObjectiveIds: readonly string[];
  completedOptionalEncounterIds: readonly string[];
  failedOptionalEncounterIds: readonly string[];
}

/**
 * Pure eligibility resolver for world-space optional markers.
 * Excludes completed, failed/unavailable, out-of-area, and flag-gated optional items
 * so only genuinely actionable optional objectives/encounters appear in world space.
 */
export function getRenderableOptionalWorldMarkers(
  step: StoryMissionStep | undefined | null,
  areaId: AreaId,
  runtime: OptionalWorldMarkerEligibilityInput
): RenderableOptionalWorldMarker[] {
  if (!step) return [];
  const markers: RenderableOptionalWorldMarker[] = [];

  for (const opt of getEligibleOptionalObjectives(step, runtime)) {
    if (opt.areaId !== areaId) continue;
    if (runtime.completedOptionalObjectiveIds.includes(opt.id)) continue;
    markers.push({
      kind: 'optional_objective',
      id: opt.id,
      waypointKey: `opt_obj:${opt.id}`,
      areaId: opt.areaId,
      x: opt.x,
      y: opt.y,
      range: opt.range,
      label: opt.label,
      markerLabel: opt.markerLabel,
      promptText: opt.promptText,
      accentColor: opt.accentColor ?? '#38BDF8',
    });
  }

  for (const enc of getEligibleOptionalEncounters(step, runtime)) {
    if (enc.areaId !== areaId) continue;
    if (runtime.completedOptionalEncounterIds.includes(enc.id)) continue;
    if (runtime.failedOptionalEncounterIds.includes(enc.id)) continue;
    markers.push({
      kind: 'optional_encounter',
      id: enc.id,
      waypointKey: `opt_enc:${enc.id}`,
      areaId: enc.areaId,
      x: enc.x,
      y: enc.y,
      range: enc.range,
      label: enc.label,
      markerLabel: enc.markerLabel,
      promptText: enc.promptText,
      accentColor: enc.accentColor ?? '#F59E0B',
    });
  }

  return markers;
}

export type SwitchSequenceAttemptStatus =
  | 'activated'
  | 'completed'
  | 'already_active'
  | 'wrong_order'
  | 'unknown_node';

export interface SwitchSequenceAttemptResult {
  status: SwitchSequenceAttemptStatus;
  nextRuntime: ActiveStorySwitchSequenceRuntime;
  node: StorySwitchSequenceNode | null;
  expectedNextNode: StorySwitchSequenceNode | null;
  completedCount: number;
  totalCount: number;
}

export const SWITCH_SEQUENCE_ERROR_FLASH_FRAMES = 48;

function getOrderedSwitchNodes(spec: StorySwitchSequenceSpec): StorySwitchSequenceNode[] {
  return [...spec.nodes].sort((a, b) => a.orderIndex - b.orderIndex);
}

/**
 * Creates a fresh, mission-scoped runtime tracker for an ordered physical switch sequence.
 * Strictly runtime-only and never serialized into persistent saves.
 */
export function createActiveSwitchSequence(
  missionId: StoryMissionId,
  stepId: string,
  spec: StorySwitchSequenceSpec
): ActiveStorySwitchSequenceRuntime {
  return {
    missionId,
    stepId,
    sequenceId: spec.id,
    completedNodeIds: [],
    totalNodes: spec.nodes.length,
    errorFlashFrames: 0,
    errorNodeId: null,
    hazardStunFrames: 0,
    hazardCooldownFrames: {},
    elapsedFrames: 0,
  };
}

/**
 * Returns true iff every node in the switch sequence has been activated in order.
 */
export function isSwitchSequenceComplete(
  runtime: ActiveStorySwitchSequenceRuntime | null | undefined,
  spec: StorySwitchSequenceSpec | null | undefined
): boolean {
  if (!runtime || !spec || spec.nodes.length === 0) return false;
  if (runtime.sequenceId !== spec.id) return false;
  if (runtime.completedNodeIds.length < spec.nodes.length) return false;
  const completedSet = new Set(runtime.completedNodeIds);
  return spec.nodes.every((n) => completedSet.has(n.id));
}

/**
 * Purely resets progress of an active switch sequence back to 0 without losing
 * elapsed hazard timing or mutating persistent save data.
 */
export function resetSwitchSequenceProgress(
  runtime: ActiveStorySwitchSequenceRuntime,
  opts?: {
    errorFlashFrames?: number;
    errorNodeId?: string | null;
    hazardStunFrames?: number;
  }
): ActiveStorySwitchSequenceRuntime {
  return {
    ...runtime,
    completedNodeIds: [],
    errorFlashFrames: opts?.errorFlashFrames ?? 0,
    errorNodeId: opts?.errorNodeId ?? null,
    hazardStunFrames: opts?.hazardStunFrames ?? runtime.hazardStunFrames,
    hazardCooldownFrames: { ...runtime.hazardCooldownFrames },
  };
}

/**
 * Pure ordered activation evaluator for a mission-scoped switch sequence:
 * - Repeated interaction with an already-active switch never duplicates progress.
 * - Activating the expected next switch advances progress and reports completion on the final node.
 * - Activating an out-of-order switch resets progress to 0 (when `resetOnWrongOrder !== false`)
 *   and arms red error-flash feedback.
 */
export function attemptSwitchSequenceNode(
  runtime: ActiveStorySwitchSequenceRuntime,
  spec: StorySwitchSequenceSpec,
  nodeId: string
): SwitchSequenceAttemptResult {
  const ordered = getOrderedSwitchNodes(spec);
  const totalCount = ordered.length;
  const node = ordered.find((n) => n.id === nodeId) ?? null;

  if (!node || totalCount === 0) {
    return {
      status: 'unknown_node',
      nextRuntime: runtime,
      node: null,
      expectedNextNode: ordered[runtime.completedNodeIds.length] ?? null,
      completedCount: runtime.completedNodeIds.length,
      totalCount,
    };
  }

  // Already activated in this attempt: ignore cleanly without duplicating progress
  if (runtime.completedNodeIds.includes(node.id)) {
    return {
      status: 'already_active',
      nextRuntime: {
        ...runtime,
        completedNodeIds: [...runtime.completedNodeIds],
        hazardCooldownFrames: { ...runtime.hazardCooldownFrames },
      },
      node,
      expectedNextNode: ordered[runtime.completedNodeIds.length] ?? null,
      completedCount: runtime.completedNodeIds.length,
      totalCount,
    };
  }

  const expectedNode = ordered[runtime.completedNodeIds.length] ?? null;
  if (expectedNode && expectedNode.id === node.id) {
    const nextCompleted = [...runtime.completedNodeIds, node.id];
    const nextRuntime: ActiveStorySwitchSequenceRuntime = {
      ...runtime,
      completedNodeIds: nextCompleted,
      totalNodes: totalCount,
      errorFlashFrames: 0,
      errorNodeId: null,
      hazardCooldownFrames: { ...runtime.hazardCooldownFrames },
    };
    const completed = nextCompleted.length >= totalCount;
    return {
      status: completed ? 'completed' : 'activated',
      nextRuntime,
      node,
      expectedNextNode: completed ? null : ordered[nextCompleted.length] ?? null,
      completedCount: nextCompleted.length,
      totalCount,
    };
  }

  // Incorrect order: flash red and reset progress cleanly
  const shouldReset = spec.resetOnWrongOrder !== false;
  const nextRuntime: ActiveStorySwitchSequenceRuntime = shouldReset
    ? resetSwitchSequenceProgress(runtime, {
        errorFlashFrames: SWITCH_SEQUENCE_ERROR_FLASH_FRAMES,
        errorNodeId: node.id,
      })
    : {
        ...runtime,
        completedNodeIds: [...runtime.completedNodeIds],
        errorFlashFrames: SWITCH_SEQUENCE_ERROR_FLASH_FRAMES,
        errorNodeId: node.id,
        hazardCooldownFrames: { ...runtime.hazardCooldownFrames },
      };

  return {
    status: 'wrong_order',
    nextRuntime,
    node,
    expectedNextNode: ordered[nextRuntime.completedNodeIds.length] ?? null,
    completedCount: nextRuntime.completedNodeIds.length,
    totalCount,
  };
}

export interface SwitchHazardPhaseSnapshot {
  phase: 'idle' | 'telegraph' | 'active';
  progress: number;
}

/**
 * Pure periodic cycle resolver for mission-scoped electrical surge hazards.
 * Cycle structure within `periodFrames`:
 *   [0 .. idleFrames) -> 'idle'
 *   [idleFrames .. idleFrames + telegraphFrames) -> 'telegraph' (amber warning)
 *   [idleFrames + telegraphFrames .. periodFrames) -> 'active' (live surge)
 */
export function resolveSwitchHazardPhase(
  hazard: StorySwitchHazardSpec,
  elapsedFrames: number
): SwitchHazardPhaseSnapshot {
  const period = Math.max(1, Math.floor(hazard.periodFrames));
  const active = Math.max(1, Math.min(period, Math.floor(hazard.activeFrames)));
  const telegraph = Math.max(0, Math.min(period - active, Math.floor(hazard.telegraphFrames)));
  const idle = Math.max(0, period - active - telegraph);
  const offset = Math.floor(hazard.phaseOffsetFrames ?? 0);
  const frameInCycle = (((Math.floor(elapsedFrames) + offset) % period) + period) % period;

  if (frameInCycle < idle) {
    return {
      phase: 'idle',
      progress: idle > 0 ? frameInCycle / idle : 0,
    };
  }
  if (frameInCycle < idle + telegraph) {
    return {
      phase: 'telegraph',
      progress: telegraph > 0 ? (frameInCycle - idle) / telegraph : 1,
    };
  }
  return {
    phase: 'active',
    progress: (frameInCycle - idle - telegraph) / active,
  };
}

