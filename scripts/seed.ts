import { getStore } from '../src/store.ts';

const store = getStore();
let cls = store.listClasses().find((c) => c.name === '예시 반');
if (!cls) {
  const id = store.createClass({ name: '예시 반', source: 'sample', syllabus: '' });
  store.addStudent(id, '예시 학생 A');
  store.addStudent(id, '예시 학생 B');
  cls = store.getClass(id)!;
}

const base = process.env.BASE_URL ?? 'http://localhost:5173';
console.log(`${cls.name} 학생 링크`);
for (const s of store.listStudents(cls.id)) console.log(`- ${s.name}: ${base}/s/${s.token}`);
if (process.env.ADMIN_KEY) console.log(`운영자: ${base}/admin?key=${process.env.ADMIN_KEY}`);
