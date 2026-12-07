import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.ts';
import type { Note } from '../src/types.ts';

function setup() {
  const store = createStore(':memory:');
  const classId = store.createClass({ name: '예시 반', source: 'sample', syllabus: '1주차 스트리밍' });
  const a = store.addStudent(classId, '학생 A');
  const b = store.addStudent(classId, '학생 B');
  return { store, classId, a, b };
}

function note(studentId: string, classId: string, memo: string): Note {
  return {
    student_id: studentId,
    class_id: classId,
    date: '2026-12-01',
    memo,
    analysis: { topic: 't', items: [] },
    personal: { known: [], memo_answers: [] },
    created_at: '2026-12-01T09:00:00Z',
  };
}

test('token finds only its own student', () => {
  const { store, a } = setup();
  assert.equal(store.findStudentByToken(a.token)?.id, a.id);
  assert.equal(store.findStudentByToken('nope'), null);
  assert.equal(store.findStudentByToken(''), null);
});

test('notes are listed per student', () => {
  const { store, classId, a, b } = setup();
  store.saveNote(note(a.id, classId, 'A 메모'));
  store.saveNote(note(b.id, classId, 'B 메모'));
  const notes = store.listNotes(a.id);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].memo, 'A 메모');
});

test('first saved analysis wins', () => {
  const { store, classId } = setup();
  store.saveAnalysis(classId, '2026-12-01', { topic: 'first', items: [] });
  store.saveAnalysis(classId, '2026-12-01', { topic: 'second', items: [] });
  assert.equal(store.getAnalysis(classId, '2026-12-01')?.topic, 'first');
});
