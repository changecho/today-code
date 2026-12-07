import type { ClassRow, Item, Note } from './types.ts';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #222; }
  h1 { font-size: 1.4rem; } h2 { font-size: 1.1rem; margin-top: 2rem; border-bottom: 1px solid #ddd; }
  .item { margin: .8rem 0; padding: .6rem .8rem; border-left: 4px solid #999; background: #fafafa; }
  .focus { border-color: #2b6cb0; } .skip { border-color: #a0aec0; } .known { border-color: #38a169; }
  .meta { color: #666; font-size: .9rem; } .error { color: #c53030; }
  textarea { width: 100%; } code { background: #eee; padding: 0 .2rem; }
  button { padding: .4rem 1rem; }
</style>
</head>
<body>
${body}
</body>
</html>`;
}

export const DATES = ['2026-12-01', '2026-12-02'];

export function studentPage(input: { token: string; studentName: string; className: string; notes: Note[]; error?: string }): string {
  const options = DATES.map((d) => `<option value="${d}">${d}</option>`).join('');
  const past = input.notes.length
    ? input.notes.map((n) => `<li><a href="/s/${esc(input.token)}/notes/${esc(n.date)}">${esc(n.date)}</a> · ${esc(n.analysis.topic)}</li>`).join('')
    : '<li>아직 노트가 없습니다.</li>';
  return page('오늘 볼 코드', `
<h1>오늘 볼 코드</h1>
<p class="meta">${esc(input.className)} · ${esc(input.studentName)}</p>
${input.error ? `<p class="error">${esc(input.error)}</p>` : ''}
<form method="post" action="/s/${esc(input.token)}/notes">
  <p><label>수업 날짜 <select name="date">${options}</select></label></p>
  <p><label>수업 중에 모르겠다고 적은 것(한 줄에 하나, 비워도 됩니다)<br>
  <textarea name="memo" rows="4" placeholder="prev 쓰는 이유?"></textarea></label></p>
  <p><button type="submit">오늘 정리</button> <span class="meta">처음 정리하는 날짜는 1분 정도 걸립니다.</span></p>
</form>
<h2>지난 노트</h2>
<ul>${past}</ul>`);
}

function itemBlock(item: Item, kind: string): string {
  const evidence = item.evidence.type === 'commit' ? `커밋 <code>${esc(item.evidence.ref)}</code>` : `목차: ${esc(item.evidence.ref)}`;
  return `<div class="item ${kind}">
  <div><code>${esc(item.file)}</code> ${esc(item.lines)}줄 · ${esc(item.summary)}</div>
  <div class="meta">이유: ${esc(item.reason)} (${evidence})</div>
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
      return item ? itemBlock(item, 'known').replace('</div>\n</div>', `</div>\n  <div class="meta">${esc(k.from_date)} 노트에서 집중으로 봤습니다.</div>\n</div>`) : '';
    })
    .join('');
  const memos = note.personal.memo_answers
    .map((m) => `<div class="item"><div>“${esc(m.memo)}”</div><div>${esc(m.answer)}</div></div>`)
    .join('');
  return page(`오늘 볼 코드 ${note.date}`, `
<p><a href="/s/${esc(token)}">돌아가기</a></p>
<h1>${esc(note.date)} · ${esc(note.analysis.topic)}</h1>
<h2>집중 (다시 쳐 볼 것)</h2>
${focus.map((i) => itemBlock(i, 'focus')).join('') || '<p>없음</p>'}
<h2>지금은 넘어가기</h2>
${skip.map((i) => itemBlock(i, 'skip')).join('') || '<p>없음</p>'}
<h2>이미 아는 것</h2>
${known || '<p>없음</p>'}
<h2>메모 답</h2>
${memos || '<p>메모가 없습니다.</p>'}`);
}

export function adminPage(key: string, classes: { cls: ClassRow; students: { name: string; token: string }[] }[]): string {
  const k = encodeURIComponent(key);
  const list = classes
    .map(({ cls, students }) => `
<h2>${esc(cls.name)} <span class="meta">(${esc(cls.source)})</span></h2>
<ul>${students.map((s) => `<li>${esc(s.name)}: <a href="/s/${esc(s.token)}">/s/${esc(s.token)}</a></li>`).join('') || '<li>학생 없음</li>'}</ul>
<form method="post" action="/admin/classes/${esc(cls.id)}/students?key=${k}">
  <input name="name" placeholder="학생 이름" required> <button type="submit">학생 추가</button>
</form>`)
    .join('');
  return page('운영자', `
<h1>운영자</h1>
<form method="post" action="/admin/classes?key=${k}">
  <p><input name="name" placeholder="반 이름" required>
  <select name="source"><option value="sample">예시 수업 데이터</option></select>
  <button type="submit">반 만들기</button></p>
</form>
${list}`);
}
