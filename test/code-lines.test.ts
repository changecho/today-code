import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractLines, parseRanges } from '../src/code-lines.ts';
import { sourceFor } from '../src/sources/source.ts';

const diff = `diff --git a/a.js b/a.js
--- a/a.js
+++ b/a.js
@@ -1,3 +1,4 @@
 one
-two
+TWO
+three
 four
diff --git a/b.js b/b.js
--- a/b.js
+++ b/b.js
@@ -10,2 +10,3 @@
 ten
+eleven
 twelve
`;

test('parses line ranges written by the model', () => {
  assert.deepEqual(parseRanges('15-24'), [[15, 24]]);
  assert.deepEqual(parseRanges('3-3, 8-12'), [[3, 3], [8, 12]]);
  assert.deepEqual(parseRanges('1, 7-11'), [[1, 1], [7, 11]]);
  assert.deepEqual(parseRanges('없음'), []);
});

test('extracts new-file lines of one file from a diff', () => {
  assert.deepEqual(extractLines(diff, 'a.js', '2-3'), [
    { no: 2, text: 'TWO', added: true },
    { no: 3, text: 'three', added: true },
  ]);
  assert.deepEqual(extractLines(diff, 'b.js', '10-12'), [
    { no: 10, text: 'ten', added: false },
    { no: 11, text: 'eleven', added: true },
    { no: 12, text: 'twelve', added: false },
  ]);
  assert.deepEqual(extractLines(diff, 'c.js', '1-5'), []);
});

test('sample source lists class dates newest first', async () => {
  const dates = await sourceFor({ source: 'sample', syllabus: '' }).listDates();
  assert.deepEqual(dates, ['2026-12-02', '2026-12-01']);
});

test('finds code for a note item from its commit or the day', async () => {
  const { codeForItems } = await import('../src/service.ts');
  const base = { kind: 'focus' as const, summary: '', reason: '' };
  const map = await codeForItems({ source: 'sample', syllabus: '' }, '2026-12-01', [
    { ...base, id: 'a', file: 'frontend/src/Chat.jsx', lines: '13-14', evidence: { type: 'commit', ref: 'c41e9a5' } },
    { ...base, id: 'b', file: 'backend/main.py', lines: '28-30', evidence: { type: 'syllabus', ref: '3주차' } },
  ]);
  assert.ok(map.get('a')!.some((l) => l.text.includes('getReader')));
  assert.ok(map.get('b')!.some((l) => l.text.includes('StreamingResponse')));
});
