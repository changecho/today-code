import { Hono } from 'hono';
import { codeForItems, makeNote, type Deps } from './service.ts';
import { sourceFor } from './sources/source.ts';
import type { ClassRow, StudentRow } from './types.ts';
import { adminPage, homePage, notePage, page, studentPage, type DateOption } from './views.ts';

export function createApp(deps: Deps) {
  const app = new Hono();
  const notFound = () =>
    page('찾을 수 없음 · 오늘 볼 코드', '<h1>링크를 찾을 수 없습니다</h1><p class="muted">받은 링크를 다시 확인해 주세요.</p>');

  function studentOf(token: string) {
    const student = deps.store.findStudentByToken(token);
    const cls = student && deps.store.getClass(student.class_id);
    return student && cls ? { student, cls } : null;
  }

  async function renderStudent(token: string, found: { student: StudentRow; cls: ClassRow }, error?: string) {
    const source = sourceFor(found.cls);
    const notes = deps.store.listNotes(found.student.id);
    const noted = new Set(notes.map((n) => n.date));
    const dates: DateOption[] = [];
    for (const date of await source.listDates()) {
      dates.push({ date, commits: (await source.listCommits(date)).length, hasNote: noted.has(date) });
    }
    return studentPage({
      token,
      studentName: found.student.name,
      className: found.cls.name,
      dates,
      notes,
      error,
    });
  }

  app.get('/', (c) => {
    const demo = process.env.DEMO_STUDENT_TOKEN;
    return c.html(homePage(demo && deps.store.findStudentByToken(demo) ? `/s/${demo}` : null));
  });

  app.get('/s/:token', async (c) => {
    const token = c.req.param('token');
    const found = studentOf(token);
    if (!found) return c.html(notFound(), 404);
    return c.html(await renderStudent(token, found));
  });

  app.post('/s/:token/notes', async (c) => {
    const token = c.req.param('token');
    const found = studentOf(token);
    if (!found) return c.html(notFound(), 404);
    const form = await c.req.parseBody();
    const date = String(form.date ?? '');
    const memo = String(form.memo ?? '').trim();
    let result;
    try {
      result = await makeNote(deps, token, date, memo);
    } catch (error) {
      console.error('노트 만들기 실패', error);
      return c.html(await renderStudent(token, found, '정리하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'), 500);
    }
    if (!result.ok) {
      if (result.reason === 'not_found') return c.html(notFound(), 404);
      return c.html(await renderStudent(token, found, '이 날짜엔 수업 커밋이 없습니다. 다른 날짜를 골라 주세요.'));
    }
    return c.redirect(`/s/${token}/notes/${date}`);
  });

  app.get('/s/:token/notes/:date', async (c) => {
    const token = c.req.param('token');
    const found = studentOf(token);
    if (!found) return c.html(notFound(), 404);
    const note = deps.store.getNote(found.student.id, c.req.param('date'));
    if (!note) return c.html(notFound(), 404);
    const code = await codeForItems(found.cls, note.date, note.analysis.items);
    return c.html(notePage({ token, note, code, who: `${found.cls.name} · ${found.student.name}` }));
  });

  function adminKeyOk(key: string | undefined): boolean {
    return Boolean(process.env.ADMIN_KEY) && key === process.env.ADMIN_KEY;
  }

  app.get('/admin', (c) => {
    const key = c.req.query('key');
    if (!adminKeyOk(key)) return c.html(notFound(), 404);
    const classes = deps.store.listClasses().map((cls) => ({ cls, students: deps.store.listStudents(cls.id) }));
    return c.html(adminPage(key!, new URL(c.req.url).origin, classes));
  });

  app.post('/admin/classes', async (c) => {
    const key = c.req.query('key');
    if (!adminKeyOk(key)) return c.html(notFound(), 404);
    const form = await c.req.parseBody();
    deps.store.createClass({ name: String(form.name ?? '').trim() || '새 반', source: 'sample', syllabus: '' });
    return c.redirect(`/admin?key=${encodeURIComponent(key!)}`);
  });

  app.post('/admin/classes/:id/students', async (c) => {
    const key = c.req.query('key');
    if (!adminKeyOk(key)) return c.html(notFound(), 404);
    if (!deps.store.getClass(c.req.param('id'))) return c.html(notFound(), 404);
    const form = await c.req.parseBody();
    deps.store.addStudent(c.req.param('id'), String(form.name ?? '').trim() || '이름 없음');
    return c.redirect(`/admin?key=${encodeURIComponent(key!)}`);
  });

  return app;
}
