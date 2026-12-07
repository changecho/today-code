import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEvidence } from '../src/evidence.ts';

const base = { id: 'a#b', file: 'a', lines: '1', kind: 'focus' as const, summary: 's', reason: 'r' };
const commits = [{ sha: 'a1c3e01' }];
const syllabus = '- 3주차: 스트리밍\n- 4주차: 대화 저장';

test('accepts real commit and syllabus line', () => {
  assert.deepEqual(checkEvidence([
    { ...base, evidence: { type: 'commit', ref: 'a1c3e01' } },
    { ...base, evidence: { type: 'syllabus', ref: '3주차: 스트리밍' } },
  ], commits, syllabus), []);
});

test('rejects made-up commit and syllabus', () => {
  const bad = checkEvidence([
    { ...base, id: 'x', evidence: { type: 'commit', ref: 'deadbee' } },
    { ...base, id: 'y', evidence: { type: 'syllabus', ref: '9주차: 없는 주제' } },
  ], commits, syllabus);
  assert.deepEqual(bad, ['x', 'y']);
});
