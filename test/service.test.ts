import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.ts';
import { makeNote, type Deps } from '../src/service.ts';
import type { ClassAnalysis, Personal } from '../src/types.ts';

const analysis: ClassAnalysis = {
  topic: '스트리밍',
  items: [
    { id: 'Chat.jsx#loop', file: 'frontend/src/Chat.jsx', lines: '15-24', kind: 'focus', summary: '조각 반복', reason: '오늘 주제', evidence: { type: 'commit', ref: 'c41e9a5' } },
    { id: 'Chat.jsx#reader', file: 'frontend/src/Chat.jsx', lines: '13-14', kind: 'skip', summary: 'getReader', reason: '예제 그대로', evidence: { type: 'commit', ref: 'c41e9a5' } },
  ],
};

function setup(personalize?: Deps['personalize']) {
  const store = createStore(':memory:');
  const classId = store.createClass({ name: '예시 반', source: 'sample', syllabus: '' });
  const a = store.addStudent(classId, '학생 A');
  const b = store.addStudent(classId, '학생 B');
  const calls = { analyze: 0, personalizeIds: [] as string[] };
  const deps: Deps = {
    store,
    async analyze() {
      calls.analyze++;
      await new Promise((r) => setTimeout(r, 20));
      return analysis;
    },
    personalize: personalize ?? (async (studentId, _c, _d, memo) => {
      calls.personalizeIds.push(studentId);
      return { known: [], memo_answers: memo ? [{ memo, kind: 'none', item_id: null, answer: memo }] : [] };
    }),
  };
  return { store, classId, a, b, deps, calls };
}

test('analysis runs once per class and date', async () => {
  const { a, b, deps, calls } = setup();
  const [ra, rb] = await Promise.all([
    makeNote(deps, a.token, '2026-12-01', ''),
    makeNote(deps, b.token, '2026-12-01', ''),
  ]);
  assert.equal(calls.analyze, 1);
  assert.ok(ra.ok && rb.ok);
  if (ra.ok && rb.ok) assert.deepEqual(ra.note.analysis, rb.note.analysis);
  await makeNote(deps, a.token, '2026-12-01', '다시');
  assert.equal(calls.analyze, 1);
});

test('token isolates students', async () => {
  const { a, b, deps, store } = setup();
  await makeNote(deps, b.token, '2026-12-01', 'B 비밀 메모');
  const ra = await makeNote(deps, a.token, '2026-12-01', 'A 메모');
  assert.ok(ra.ok);
  if (ra.ok) assert.ok(!JSON.stringify(ra.note).includes('B 비밀 메모'));
  assert.ok(!JSON.stringify(store.listNotes(a.id)).includes('B 비밀 메모'));
  assert.deepEqual(await makeNote(deps, 'nope', '2026-12-01', ''), { ok: false, reason: 'not_found' });
});

test('no commits skips analysis', async () => {
  const { a, deps, calls } = setup();
  assert.deepEqual(await makeNote(deps, a.token, '2026-12-03', ''), { ok: false, reason: 'no_commits' });
  assert.equal(calls.analyze, 0);
});

test('drops unverifiable known', async () => {
  let personal: Personal = { known: [], memo_answers: [] };
  const { a, deps, store, classId } = setup(async () => personal);
  store.saveNote({
    student_id: a.id, class_id: classId, date: '2026-11-30', memo: '',
    analysis: { topic: 'x', items: [{ ...analysis.items[0], id: 'old#loop' }] },
    personal: { known: [], memo_answers: [] }, created_at: '2026-11-30T09:00:00Z',
  });
  personal = {
    known: [
      { item_id: 'Chat.jsx#loop', from_date: '2026-11-30', past_item_id: 'old#loop' },
      { item_id: 'Chat.jsx#loop', from_date: '2026-11-30', past_item_id: 'made-up' },
      { item_id: 'Chat.jsx#reader', from_date: '2026-11-30', past_item_id: 'old#loop' },
    ],
    memo_answers: [],
  };
  const r = await makeNote(deps, a.token, '2026-12-01', '');
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(r.note.personal.known, [personal.known[0]]);
});

test('personalize gets only own id', async () => {
  const { a, deps, calls } = setup();
  await makeNote(deps, a.token, '2026-12-01', '');
  assert.deepEqual(calls.personalizeIds, [a.id]);
});

test('drops known from same or later date', async () => {
  let personal: Personal = { known: [], memo_answers: [] };
  const { a, deps, store, classId } = setup(async () => personal);
  for (const date of ['2026-12-01', '2026-12-02']) {
    store.saveNote({
      student_id: a.id, class_id: classId, date, memo: '',
      analysis: { topic: 'x', items: [{ ...analysis.items[0], id: `d${date}#loop` }] },
      personal: { known: [], memo_answers: [] }, created_at: `${date}T09:00:00Z`,
    });
  }
  personal = {
    known: [
      { item_id: 'Chat.jsx#loop', from_date: '2026-12-01', past_item_id: 'd2026-12-01#loop' },
      { item_id: 'Chat.jsx#loop', from_date: '2026-12-02', past_item_id: 'd2026-12-02#loop' },
    ],
    memo_answers: [],
  };
  const r = await makeNote(deps, a.token, '2026-12-01', '');
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(r.note.personal.known, []);
});
