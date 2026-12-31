import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTER_LIST } from '../engine/fighters';
import {
  ALL_CAMPAIGN_MISSION_REGISTRY,
  buildStoryTitleCardSummary,
  createDefaultStorySave,
} from '../exploration/story';
import {
  formatTitleStoryBadge,
  getFighterCompactMoves,
  getTitleFighterCallout,
  getTitleFighterTheme,
  TITLE_FIGHTER_THEMES,
} from './titleScreenHelpers';

test('every playable Colourite has a distinct comic-ink title theme and Grey is never playable', () => {
  const ids = FIGHTER_LIST.map((f) => f.id);
  assert.equal(ids.length, 6);
  assert.equal(ids.includes('grey' as never), false);

  for (const id of ids) {
    const theme = getTitleFighterTheme(id);
    assert.equal(theme.id, id);
    assert.match(theme.accentHex, /^#[0-9A-F]{6}$/i);
    assert.match(theme.stageDeckHex, /^#[0-9A-F]{6}$/i);
    assert.ok(theme.tagline.length > 0 && theme.tagline.length <= 48);
  }

  assert.equal(Object.keys(TITLE_FIGHTER_THEMES).length, 6);
});

test('every fighter has 3 concise non-truncating move callouts upholding British English and Orange canon', () => {
  for (const f of FIGHTER_LIST) {
    const moves = getFighterCompactMoves(f.id);
    assert.equal(moves.length, 3);
    for (const m of moves) {
      assert.ok(m.name.length > 0 && m.name.length <= 18, `Move name too long: ${m.name}`);
      assert.ok(m.summary.length > 0 && m.summary.length <= 32, `Move summary too long: ${m.summary}`);
      assert.ok(!m.summary.includes('...'));
    }
  }
  const orangeText = getFighterCompactMoves('orange')
    .map((m) => `${m.name} ${m.summary}`)
    .join(' ');
  assert.match(orangeText, /physical/i);
  assert.doesNotMatch(orangeText, /shockproof|electric|lightning|superpower/i);
});

test('Orange title callout preserves non-superpowered canon', () => {
  const callout = getTitleFighterCallout('orange');
  assert.match(callout, /^Orange — /);
  assert.match(callout, /Physical Brawler/i);
  assert.doesNotMatch(callout, /shockproof|electric|lightning|superpower/i);
});

test('formatTitleStoryBadge yields short non-truncating status labels across fresh, mid-run, and 30/30 cleared saves', () => {
  const freshSave = createDefaultStorySave();
  const freshBadge = formatTitleStoryBadge(buildStoryTitleCardSummary(freshSave));
  assert.equal(freshBadge.statusLabel, 'ACT I · 0/30');
  assert.equal(freshBadge.actionLabel, 'PLAY');
  assert.ok(freshBadge.subLabel.length <= 42);

  const midSave = {
    ...createDefaultStorySave(),
    completedMissionIds: ALL_CAMPAIGN_MISSION_REGISTRY.slice(0, 12).map((m) => m.id),
    activeMissionId: ALL_CAMPAIGN_MISSION_REGISTRY[12].id,
    completedActNumbers: [1, 2] as (1 | 2 | 3 | 4 | 5)[],
    act1Completed: true,
    act2Completed: true,
  };
  const midBadge = formatTitleStoryBadge(buildStoryTitleCardSummary(midSave));
  assert.equal(midBadge.statusLabel, 'MISSION 13/30');
  assert.equal(midBadge.actionLabel, 'RESUME');
  assert.ok(midBadge.statusLabel.length <= 20);

  const clearedSave = {
    ...createDefaultStorySave(),
    completedMissionIds: ALL_CAMPAIGN_MISSION_REGISTRY.map((m) => m.id),
    activeMissionId: null,
    completedActNumbers: [1, 2, 3, 4, 5] as (1 | 2 | 3 | 4 | 5)[],
    act1Completed: true,
    act2Completed: true,
    act3Completed: true,
    act4Completed: true,
    act5Completed: true,
  };
  const clearedBadge = formatTitleStoryBadge(buildStoryTitleCardSummary(clearedSave));
  assert.equal(clearedBadge.statusLabel, '30/30 CLEARED');
  assert.equal(clearedBadge.actionLabel, 'REPLAY');
  assert.ok(!clearedBadge.statusLabel.includes('...'));
  assert.ok(!clearedBadge.subLabel.includes('...'));
});
