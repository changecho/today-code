import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceFor } from '../src/sources/source.ts';

const source = sourceFor({ source: 'sample', syllabus: '' });

test('lists commits of a class day', async () => {
  const commits = await source.listCommits('2026-12-01');
  assert.ok(commits.length >= 3);
  assert.equal(commits[0].date, '2026-12-01');
});

test('no commits on a day without class', async () => {
  assert.deepEqual(await source.listCommits('2026-12-03'), []);
});

test('diff and syllabus are readable', async () => {
  const [first] = await source.listCommits('2026-12-01');
  const diffs = await Promise.all((await source.listCommits('2026-12-01')).map((c) => source.getDiff(c.sha)));
  assert.ok(diffs.some((d) => d.includes('getReader')));
  assert.ok((await source.getDiff(first.sha)).length > 0);
  assert.ok((await source.getSyllabus()).length > 0);
});

test('unknown source is rejected', () => {
  assert.throws(() => sourceFor({ source: 'github:x/y', syllabus: '' }), /지원하지 않는 출처/);
});
