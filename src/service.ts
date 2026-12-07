import { extractLines, type CodeLine } from './code-lines.ts';
import { sourceFor } from './sources/source.ts';
import type { Store } from './store.ts';
import type { ClassAnalysis, Item, Note, Personal } from './types.ts';

export type Deps = {
  store: Store;
  analyze(classId: string, date: string): Promise<ClassAnalysis>;
  personalize(studentId: string, classId: string, date: string, memo: string): Promise<Personal>;
};

export type NoteResult = { ok: true; note: Note } | { ok: false; reason: 'not_found' | 'no_commits' };

const running = new Map<string, Promise<ClassAnalysis>>();

export async function ensureAnalysis(deps: Deps, classId: string, date: string): Promise<ClassAnalysis> {
  const saved = deps.store.getAnalysis(classId, date);
  if (saved) return saved;
  const key = `${classId}:${date}`;
  let job = running.get(key);
  if (!job) {
    job = deps.analyze(classId, date).then((analysis) => {
      deps.store.saveAnalysis(classId, date, analysis);
      return deps.store.getAnalysis(classId, date) ?? analysis;
    });
    running.set(key, job);
    job.finally(() => running.delete(key)).catch(() => {});
  }
  return job;
}

function verifyKnown(deps: Deps, studentId: string, date: string, analysis: ClassAnalysis, personal: Personal): Personal {
  const focusIds = new Set(analysis.items.filter((i) => i.kind === 'focus').map((i) => i.id));
  const known = personal.known.filter((k) => {
    if (k.from_date >= date) return false;
    if (!focusIds.has(k.item_id)) return false;
    const past = deps.store.getNote(studentId, k.from_date);
    return past?.analysis.items.some((i) => i.id === k.past_item_id && i.kind === 'focus') ?? false;
  });
  return { ...personal, known };
}

export async function makeNote(deps: Deps, token: string, date: string, memo: string): Promise<NoteResult> {
  const student = deps.store.findStudentByToken(token);
  if (!student) return { ok: false, reason: 'not_found' };
  const cls = deps.store.getClass(student.class_id);
  if (!cls) return { ok: false, reason: 'not_found' };

  const commits = await sourceFor(cls).listCommits(date);
  if (commits.length === 0) return { ok: false, reason: 'no_commits' };

  const analysis = await ensureAnalysis(deps, cls.id, date);
  const personal = await deps.personalize(student.id, cls.id, date, memo);

  const note: Note = {
    student_id: student.id,
    class_id: cls.id,
    date,
    memo,
    analysis,
    personal: verifyKnown(deps, student.id, date, analysis, personal),
    created_at: new Date().toISOString(),
  };
  deps.store.saveNote(note);
  return { ok: true, note };
}

export async function codeForItems(
  cls: { source: string; syllabus: string },
  date: string,
  items: Item[],
): Promise<Map<string, CodeLine[]>> {
  const source = sourceFor(cls);
  const commits = await source.listCommits(date);
  const diffs = new Map<string, string>();
  const diffOf = async (sha: string) => {
    if (!diffs.has(sha)) diffs.set(sha, await source.getDiff(sha));
    return diffs.get(sha)!;
  };
  const result = new Map<string, CodeLine[]>();
  for (const item of items) {
    const touching = commits.filter((c) => c.files.includes(item.file));
    const own = item.evidence.type === 'commit' ? touching.find((c) => c.sha === item.evidence.ref) : undefined;
    const candidates = own ? [own] : [...touching].reverse();
    for (const commit of candidates) {
      const lines = extractLines(await diffOf(commit.sha), item.file, item.lines);
      if (lines.length) {
        result.set(item.id, lines);
        break;
      }
    }
  }
  return result;
}
