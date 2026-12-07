import { randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ClassAnalysis, ClassRow, Note, StudentRow } from './types.ts';

export type Store = ReturnType<typeof createStore>;

export function createStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, source TEXT NOT NULL, syllabus TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY, class_id TEXT NOT NULL, name TEXT NOT NULL, token TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS class_analyses (
      class_id TEXT NOT NULL, date TEXT NOT NULL, result TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (class_id, date)
    );
    CREATE TABLE IF NOT EXISTS notes (
      student_id TEXT NOT NULL, class_id TEXT NOT NULL, date TEXT NOT NULL, memo TEXT NOT NULL,
      analysis TEXT NOT NULL, personal TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY (student_id, date)
    );
  `);

  function toNote(row: any): Note {
    return {
      student_id: row.student_id,
      class_id: row.class_id,
      date: row.date,
      memo: row.memo,
      analysis: JSON.parse(row.analysis),
      personal: JSON.parse(row.personal),
      created_at: row.created_at,
    };
  }

  return {
    createClass(input: { name: string; source: string; syllabus: string }): string {
      const id = randomUUID();
      db.prepare('INSERT INTO classes (id, name, source, syllabus) VALUES (?, ?, ?, ?)')
        .run(id, input.name, input.source, input.syllabus);
      return id;
    },
    getClass(id: string): ClassRow | null {
      return (db.prepare('SELECT * FROM classes WHERE id = ?').get(id) as ClassRow) ?? null;
    },
    listClasses(): ClassRow[] {
      return db.prepare('SELECT * FROM classes ORDER BY name').all() as ClassRow[];
    },
    addStudent(classId: string, name: string): { id: string; token: string } {
      const id = randomUUID();
      const token = randomBytes(16).toString('base64url');
      db.prepare('INSERT INTO students (id, class_id, name, token) VALUES (?, ?, ?, ?)')
        .run(id, classId, name, token);
      return { id, token };
    },
    listStudents(classId: string): (StudentRow & { token: string })[] {
      return db.prepare('SELECT * FROM students WHERE class_id = ? ORDER BY name').all(classId) as any;
    },
    findStudentByToken(token: string): StudentRow | null {
      if (!token) return null;
      const row = db.prepare('SELECT id, class_id, name FROM students WHERE token = ?').get(token);
      return (row as StudentRow) ?? null;
    },
    getAnalysis(classId: string, date: string): ClassAnalysis | null {
      const row = db.prepare('SELECT result FROM class_analyses WHERE class_id = ? AND date = ?').get(classId, date) as any;
      return row ? JSON.parse(row.result) : null;
    },
    saveAnalysis(classId: string, date: string, analysis: ClassAnalysis): void {
      db.prepare('INSERT OR IGNORE INTO class_analyses (class_id, date, result, created_at) VALUES (?, ?, ?, ?)')
        .run(classId, date, JSON.stringify(analysis), new Date().toISOString());
    },
    saveNote(note: Note): void {
      db.prepare(`INSERT OR REPLACE INTO notes (student_id, class_id, date, memo, analysis, personal, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(note.student_id, note.class_id, note.date, note.memo,
          JSON.stringify(note.analysis), JSON.stringify(note.personal), note.created_at);
    },
    getNote(studentId: string, date: string): Note | null {
      const row = db.prepare('SELECT * FROM notes WHERE student_id = ? AND date = ?').get(studentId, date);
      return row ? toNote(row) : null;
    },
    listNotes(studentId: string): Note[] {
      return db.prepare('SELECT * FROM notes WHERE student_id = ? ORDER BY date DESC').all(studentId).map(toNote);
    },
  };
}

let shared: Store | null = null;

export function getStore(): Store {
  shared ??= createStore(process.env.APP_DB ?? './data/app.db');
  return shared;
}
