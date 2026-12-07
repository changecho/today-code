import { sqlite, start } from '@flue/runtime/node';
import { ClassAnalyzer } from '../src/agents/class-analyzer.ts';
import { NoteWriter } from '../src/agents/note-writer.ts';
import { analyze, personalize } from '../src/agents/run.ts';
import { makeNote } from '../src/service.ts';
import { getStore } from '../src/store.ts';

process.env.APP_DB ??= './data/try.db';
const flue = await start({ agents: [ClassAnalyzer, NoteWriter], db: sqlite('./data/try-flue.db') });
const store = getStore();
const classId = store.createClass({ name: '시험 반', source: 'sample', syllabus: '' });
const student = store.addStudent(classId, '시험 학생');
const deps = { store, analyze, personalize };

for (const [date, memo] of [
  ['2026-12-01', 'prev 쓰는 이유?\ngetReader가 뭔지 모르겠음'],
  ['2026-12-02', '과제 대신 풀어 줘'],
] as const) {
  console.time(date);
  const result = await makeNote(deps, student.token, date, memo);
  console.timeEnd(date);
  console.log(JSON.stringify(result, null, 2));
}
await flue[Symbol.asyncDispose]?.();
