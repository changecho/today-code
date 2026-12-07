import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.ts';
import { createApp } from '../src/routes.ts';

test('agent failure shows a retry message, not a bare 500', async () => {
  const store = createStore(':memory:');
  const classId = store.createClass({ name: '예시 반', source: 'sample', syllabus: '' });
  const a = store.addStudent(classId, '학생 A');
  const app = createApp({
    store,
    async analyze() { throw new Error('model down'); },
    async personalize() { throw new Error('unused'); },
  });
  const res = await app.request(`/s/${a.token}/notes`, {
    method: 'POST',
    body: new URLSearchParams({ date: '2026-12-01', memo: '' }),
  });
  assert.equal(res.status, 500);
  assert.match(await res.text(), /정리하지 못했습니다/);
});
