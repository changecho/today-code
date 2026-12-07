import type { ClassRow, Item, Note } from './types.ts';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function page(title: string, body: string, sub = ''): string {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root {
    --bg: #f6f7f9; --card: #fff; --text: #1f2328; --muted: #656d76; --line: #e3e6ea;
    --focus: #1f6feb; --focus-bg: #eef4ff; --skip: #8c959f; --skip-bg: #f3f4f6;
    --known: #1a7f37; --known-bg: #eefbf1; --error: #cf222e;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); line-height: 1.6;
    font-family: "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif; }
  header { background: var(--card); border-bottom: 1px solid var(--line); }
  header .wrap { display: flex; align-items: baseline; gap: .75rem; padding: .9rem 1rem; }
  header a { color: var(--text); text-decoration: none; font-weight: 700; font-size: 1.05rem; }
  header span { color: var(--muted); font-size: .9rem; }
  .wrap { max-width: 760px; margin: 0 auto; padding: 1.25rem 1rem; }
  h1 { font-size: 1.3rem; margin: .25rem 0 1rem; }
  h2 { font-size: 1rem; margin: 2rem 0 .75rem; display: flex; align-items: center; gap: .5rem; }
  .count { font-size: .8rem; color: var(--muted); font-weight: 400; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 1rem 1.1rem; }
  .item { background: var(--card); border: 1px solid var(--line); border-left: 4px solid var(--skip);
    border-radius: 8px; padding: .75rem .9rem; margin: .6rem 0; }
  .item.focus { border-left-color: var(--focus); }
  .item.known { border-left-color: var(--known); }
  .item .where { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .82rem; color: var(--muted); }
  .item .what { font-weight: 600; margin: .15rem 0; }
  .item .why { color: var(--muted); font-size: .92rem; }
  .tag { display: inline-block; font-size: .75rem; padding: .05rem .45rem; border-radius: 999px; margin-left: .35rem; }
  .tag.commit { background: var(--skip-bg); color: var(--text); font-family: ui-monospace, monospace; }
  .tag.syllabus { background: #fff8c5; color: #7d4e00; }
  .head-focus { color: var(--focus); } .head-skip { color: var(--skip); } .head-known { color: var(--known); }
  .memo { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: .75rem .9rem; margin: .6rem 0; }
  .memo q { color: var(--muted); display: block; margin-bottom: .2rem; }
  label { display: block; font-size: .9rem; font-weight: 600; margin: .75rem 0 .35rem; }
  input, select, textarea { width: 100%; font: inherit; padding: .55rem .65rem; border: 1px solid var(--line); border-radius: 8px; background: #fff; }
  select, .actions input { width: auto; min-width: 12rem; }
  .actions { display: flex; align-items: center; gap: .75rem; margin-top: 1rem; flex-wrap: wrap; }
  button { font: inherit; font-weight: 600; padding: .55rem 1.2rem; border: 0; border-radius: 8px;
    background: var(--focus); color: #fff; cursor: pointer; }
  button:disabled { background: var(--skip); cursor: wait; }
  .hint, .muted { color: var(--muted); font-size: .88rem; }
  .error { color: var(--error); background: #ffebe9; border-radius: 8px; padding: .6rem .8rem; }
  ul.notes { list-style: none; padding: 0; margin: 0; }
  ul.notes li { border-top: 1px solid var(--line); }
  ul.notes li:first-child { border-top: 0; }
  ul.notes a { display: flex; gap: .75rem; padding: .65rem .2rem; color: var(--text); text-decoration: none; }
  ul.notes a:hover { background: var(--bg); }
  ul.notes .date { font-family: ui-monospace, monospace; color: var(--focus); }
  a.back { color: var(--muted); font-size: .9rem; }
  code { font-family: ui-monospace, monospace; background: var(--skip-bg); padding: 0 .25rem; border-radius: 4px; }
</style>
</head>
<body>
<header><div class="wrap"><a href="/">오늘 볼 코드</a>${sub ? `<span>${esc(sub)}</span>` : ''}</div></header>
<main class="wrap">
${body}
</main>
</body>
</html>`;
}

export const DATES = ['2026-12-01', '2026-12-02'];

export function studentPage(input: { token: string; studentName: string; className: string; notes: Note[]; error?: string }): string {
  const options = DATES.map((d) => `<option value="${d}">${d}</option>`).join('');
  const past = input.notes.length
    ? `<ul class="notes">${input.notes
        .map((n) => `<li><a href="/s/${esc(input.token)}/notes/${esc(n.date)}"><span class="date">${esc(n.date)}</span><span>${esc(n.analysis.topic)}</span></a></li>`)
        .join('')}</ul>`
    : '<p class="muted">아직 노트가 없습니다.</p>';
  return page('오늘 볼 코드', `
<h1>수업 코드 정리</h1>
${input.error ? `<p class="error">${esc(input.error)}</p>` : ''}
<form class="card" method="post" action="/s/${esc(input.token)}/notes" onsubmit="const b=this.querySelector('button');b.disabled=true;b.textContent='정리하는 중';">
  <label for="date">수업 날짜</label>
  <select id="date" name="date">${options}</select>
  <label for="memo">수업 중에 모르겠다고 적은 것</label>
  <textarea id="memo" name="memo" rows="4" placeholder="prev 쓰는 이유?&#10;getReader가 뭔지 모르겠음"></textarea>
  <p class="hint">한 줄에 하나씩 적습니다. 비워 둬도 됩니다.</p>
  <div class="actions">
    <button type="submit">정리하기</button>
    <span class="hint">처음 정리하는 날짜는 1분쯤 걸립니다.</span>
  </div>
</form>
<h2>지난 노트</h2>
<div class="card">${past}</div>`, `${input.className} · ${input.studentName}`);
}

function itemBlock(item: Item, kind: string, extra = ''): string {
  const tag = item.evidence.type === 'commit'
    ? `<span class="tag commit">${esc(item.evidence.ref)}</span>`
    : `<span class="tag syllabus">목차</span>`;
  const syllabusLine = item.evidence.type === 'syllabus' ? ` 목차: ${esc(item.evidence.ref)}` : '';
  return `<div class="item ${kind}">
  <div class="where">${esc(item.file)} · ${esc(item.lines)}줄${tag}</div>
  <div class="what">${esc(item.summary)}</div>
  <div class="why">${esc(item.reason)}${syllabusLine}</div>${extra}
</div>`;
}

export function notePage(token: string, note: Note): string {
  const knownIds = new Set(note.personal.known.map((k) => k.item_id));
  const byId = new Map(note.analysis.items.map((i) => [i.id, i]));
  const focus = note.analysis.items.filter((i) => i.kind === 'focus' && !knownIds.has(i.id));
  const skip = note.analysis.items.filter((i) => i.kind === 'skip');
  const known = note.personal.known
    .map((k) => {
      const item = byId.get(k.item_id);
      return item ? itemBlock(item, 'known', `\n  <div class="why">${esc(k.from_date)} 노트에서 집중으로 봤습니다.</div>`) : '';
    })
    .join('');
  const memos = note.personal.memo_answers
    .map((m) => `<div class="memo"><q>${esc(m.memo)}</q>${esc(m.answer)}</div>`)
    .join('');
  const section = (cls: string, title: string, count: number, html: string, empty: string) =>
    `<h2 class="${cls}">${title} <span class="count">${count}개</span></h2>${html || `<p class="muted">${empty}</p>`}`;
  return page(`오늘 볼 코드 ${note.date}`, `
<a class="back" href="/s/${esc(token)}">돌아가기</a>
<h1>${esc(note.date)} · ${esc(note.analysis.topic)}</h1>
${memos ? `<h2>메모 답</h2>${memos}` : ''}
${section('head-focus', '집중해서 다시 쳐 볼 것', focus.length, focus.map((i) => itemBlock(i, 'focus')).join(''), '없음')}
${section('head-skip', '지금은 넘어가도 되는 것', skip.length, skip.map((i) => itemBlock(i, 'skip')).join(''), '없음')}
${section('head-known', '이미 아는 것', note.personal.known.length, known, '지난 노트와 겹치는 항목이 없습니다.')}`);
}

export function adminPage(key: string, classes: { cls: ClassRow; students: { name: string; token: string }[] }[]): string {
  const k = encodeURIComponent(key);
  const list = classes
    .map(({ cls, students }) => `
<h2>${esc(cls.name)} <span class="count">${esc(cls.source)} · 학생 ${students.length}명</span></h2>
<div class="card">
<ul class="notes">${students.map((s) => `<li><a href="/s/${esc(s.token)}"><span>${esc(s.name)}</span><span class="muted">/s/${esc(s.token)}</span></a></li>`).join('') || '<li class="muted">학생 없음</li>'}</ul>
<form class="actions" method="post" action="/admin/classes/${esc(cls.id)}/students?key=${k}">
  <input name="name" placeholder="학생 이름" required> <button type="submit">학생 추가</button>
</form>
</div>`)
    .join('');
  return page('운영자', `
<h1>반과 학생 링크</h1>
<form class="card" method="post" action="/admin/classes?key=${k}">
  <label for="cname">새 반</label>
  <div class="actions"><input id="cname" name="name" placeholder="반 이름" required>
  <select name="source"><option value="sample">예시 수업 데이터</option></select>
  <button type="submit">반 만들기</button></div>
</form>
${list}`);
}
