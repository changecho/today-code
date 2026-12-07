import type { CodeLine } from './code-lines.ts';
import type { ClassRow, Item, Note } from './types.ts';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23111827'/%3E%3Cpath d='M9 11h14M9 16h9M9 21h5' stroke='%23fff' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E";

const CSS = `
  :root {
    --bg: #fafaf9; --surface: #fff; --text: #18181b; --muted: #71717a; --faint: #a1a1aa;
    --line: #e4e4e7; --line-strong: #d4d4d8; --accent: #2563eb; --accent-soft: #eff6ff;
    --green: #15803d; --code-bg: #f4f4f5; --error: #b91c1c; --error-soft: #fef2f2;
    --mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body { margin: 0; background: var(--bg); color: var(--text); font-size: 15px; line-height: 1.6;
    font-family: Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif; }
  a { color: inherit; }
  .bar { background: var(--surface); border-bottom: 1px solid var(--line); }
  .bar .in { max-width: 960px; margin: 0 auto; padding: 12px 24px; display: flex; align-items: center; gap: 12px; }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 600; text-decoration: none; }
  .brand img { width: 20px; height: 20px; }
  .who { margin-left: auto; color: var(--muted); font-size: 14px; }
  main { max-width: 960px; margin: 0 auto; padding: 32px 24px 64px; overflow-wrap: break-word; }
  h1 { font-size: 24px; line-height: 1.35; margin: 0 0 8px; letter-spacing: -0.01em; }
  h2 { font-size: 16px; margin: 0 0 12px; }
  p { margin: 0 0 12px; }
  .lead { color: var(--muted); margin-bottom: 24px; }
  .muted { color: var(--muted); }
  .small { font-size: 13px; }
  .grid { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 24px; align-items: start; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } main { padding: 24px 16px 48px; } }
  .panel { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 20px; }
  main > .panel + .panel { margin-top: 16px; }
  label, legend { display: block; font-weight: 600; font-size: 14px; margin: 0 0 8px; padding: 0; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  .field + .field { margin-top: 20px; }
  .dates { display: flex; flex-wrap: wrap; gap: 8px; }
  .dates input { position: absolute; opacity: 0; pointer-events: none; }
  .dates label { margin: 0; font-weight: 500; border: 1px solid var(--line-strong); border-radius: 8px; padding: 8px 12px;
    cursor: pointer; background: var(--surface); display: flex; flex-direction: column; gap: 2px; min-width: 128px; }
  .dates label span { color: var(--muted); font-size: 12px; font-weight: 400; }
  .dates input:checked + label { border-color: var(--accent); background: var(--accent-soft); }
  .dates input:focus-visible + label { outline: 2px solid var(--accent); outline-offset: 2px; }
  textarea, input[type=text] { width: 100%; font: inherit; padding: 10px 12px; border: 1px solid var(--line-strong);
    border-radius: 8px; background: var(--surface); color: var(--text); }
  textarea { resize: vertical; min-height: 104px; }
  textarea:focus, input[type=text]:focus { outline: 2px solid var(--accent); outline-offset: -1px; border-color: transparent; }
  .help { color: var(--muted); font-size: 13px; margin: 8px 0 0; }
  .row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 20px; }
  button, .button { display: inline-block; font: inherit; font-weight: 600; padding: 10px 20px; border: 0; border-radius: 8px;
    background: var(--text); color: #fff; cursor: pointer; text-decoration: none; transition: background-color 150ms ease-out; }
  button:hover, .button:hover { background: #3f3f46; }
  button:disabled { background: var(--faint); cursor: progress; }
  button.ghost { background: transparent; color: var(--text); border: 1px solid var(--line-strong); padding: 6px 12px; font-weight: 500; font-size: 13px; }
  button.ghost:hover { background: var(--code-bg); }
  .error { background: var(--error-soft); color: var(--error); border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; }
  .list { list-style: none; margin: 0; padding: 0; }
  .list li + li { border-top: 1px solid var(--line); }
  .list a { display: block; padding: 12px 0; text-decoration: none; }
  .list a:hover .t { text-decoration: underline; }
  .list .d { font-family: var(--mono); font-size: 13px; color: var(--muted); }
  .list .t { display: block; }
  .back { display: inline-block; color: var(--muted); font-size: 14px; text-decoration: none; margin-bottom: 16px; }
  .back:hover { color: var(--text); }
  .section { margin-top: 40px; }
  .section.first { margin-top: 24px; }
  .section > p { color: var(--muted); font-size: 14px; margin-top: -4px; }
  .item { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
  .item + .item { margin-top: 12px; }
  .item .body { padding: 16px 20px; }
  .item .file { font-family: var(--mono); font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }
  .item h3 { font-size: 15px; margin: 4px 0; }
  .item .why { color: var(--muted); font-size: 14px; margin: 0; }
  .item .ev { color: var(--faint); font-size: 12px; margin: 4px 0 0; overflow-wrap: anywhere; }
  .item .from { color: var(--green); font-size: 13px; margin: 8px 0 0; }
  pre { margin: 0; background: var(--code-bg); border-top: 1px solid var(--line); padding: 12px 0; overflow-x: auto;
    font-family: var(--mono); font-size: 13px; line-height: 1.6; }
  pre .ln { display: block; padding-right: 20px; white-space: pre; }
  pre .no { display: inline-block; width: 48px; padding-right: 12px; text-align: right; color: var(--faint); user-select: none; }
  pre .add { background: #e8f5e9; }
  .skiplist .item .body { padding: 12px 20px; }
  .skiplist .item h3 { font-weight: 500; }
  .answers { display: grid; gap: 12px; }
  .answer { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 20px; }
  .answer .q { color: var(--muted); font-size: 14px; margin-bottom: 4px; }
  .answer .q::before { content: '“'; }
  .answer .q::after { content: '”'; }
  .answer p { margin: 0 0 4px; }
  .answer a { color: var(--accent); font-size: 13px; }
  .empty { color: var(--muted); font-size: 14px; margin: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; table-layout: fixed; }
  col.name { width: 160px; } col.act { width: 104px; }
  th { text-align: left; font-weight: 600; color: var(--muted); font-size: 13px; padding: 8px 12px 8px 0; border-bottom: 1px solid var(--line); }
  td { padding: 12px 12px 12px 0; border-bottom: 1px solid var(--line); vertical-align: middle; }
  td.link { font-family: var(--mono); font-size: 12px; color: var(--muted); word-break: break-all; }
  .add-form { margin-top: 20px; }
  .inline { display: flex; gap: 8px; }
  .inline input { flex: 1; }
  .busy { display: none; position: fixed; inset: 0; background: rgb(250 250 249 / 0.85); align-items: center; justify-content: center; }
  .busy.on { display: flex; }
  .busy .box { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 24px 32px; text-align: center; }
  .busy .box p { margin: 0; }
  .spin { width: 24px; height: 24px; border: 3px solid var(--line); border-top-color: var(--text); border-radius: 50%;
    margin: 0 auto 12px; animation: spin 800ms linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
`;

export function page(title: string, body: string, who = ''): string {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="${ICON}">
<style>${CSS}</style>
</head>
<body>
<div class="bar"><div class="in">
  <a class="brand" href="/"><img src="${ICON}" alt="">오늘 볼 코드</a>
  ${who ? `<span class="who">${esc(who)}</span>` : ''}
</div></div>
<main>
${body}
</main>
</body>
</html>`;
}

export function homePage(demoLink: string | null): string {
  return page('오늘 볼 코드', `
<h1>그날 수업 코드에서 다시 볼 줄을 골라 줍니다</h1>
<p class="lead">수업 커밋과 과정 목차를 읽고, 바뀐 코드를 집중해서 볼 것과 지금은 넘어가도 되는 것으로 나눕니다. 지난 노트에서 이미 본 코드는 따로 모읍니다.</p>
<div class="panel">
  <h2>들어오는 방법</h2>
  <p class="muted">운영자가 학생마다 링크를 하나씩 줍니다. 받은 링크로 들어오면 그 학생의 노트만 보입니다.</p>
  ${demoLink ? `<div class="row"><a class="button" href="${esc(demoLink)}">예시 학생으로 열기</a></div>` : ''}
</div>`);
}

export type DateOption = { date: string; commits: number; hasNote: boolean };

export function studentPage(input: {
  token: string;
  studentName: string;
  className: string;
  dates: DateOption[];
  notes: Note[];
  error?: string;
}): string {
  const firstOpen = input.dates.find((d) => !d.hasNote) ?? input.dates[0];
  const dates = input.dates
    .map((d) => {
      const id = `d-${d.date}`;
      const checked = d.date === firstOpen?.date ? ' checked' : '';
      const state = d.hasNote ? '노트 있음' : `커밋 ${d.commits}개`;
      return `<input type="radio" name="date" id="${id}" value="${esc(d.date)}"${checked}><label for="${id}">${esc(d.date)}<span>${state}</span></label>`;
    })
    .join('');
  const past = input.notes.length
    ? `<ul class="list">${input.notes
        .map((n) => `<li><a href="/s/${esc(input.token)}/notes/${esc(n.date)}"><span class="d">${esc(n.date)}</span><span class="t">${esc(n.analysis.topic)}</span></a></li>`)
        .join('')}</ul>`
    : '<p class="empty">정리한 날짜가 여기에 쌓입니다.</p>';
  return page('수업 코드 정리 · 오늘 볼 코드', `
<h1>수업 코드 정리</h1>
<p class="lead">날짜를 고르고 수업 중에 막혔던 것을 적으면, 그날 다시 볼 줄을 골라 줍니다.</p>
${input.error ? `<p class="error" role="alert">${esc(input.error)}</p>` : ''}
<div class="grid">
  <form class="panel" method="post" action="/s/${esc(input.token)}/notes" onsubmit="this.querySelector('button').disabled=true;document.getElementById('busy').classList.add('on');">
    <fieldset class="field">
      <legend>수업 날짜</legend>
      <div class="dates">${dates || '<p class="empty">아직 수업 커밋이 없습니다.</p>'}</div>
    </fieldset>
    <div class="field">
      <label for="memo">막혔던 것</label>
      <textarea id="memo" name="memo" placeholder="prev 쓰는 이유?&#10;getReader가 뭔지 모르겠음"></textarea>
      <p class="help">한 줄에 하나씩 적으면 줄마다 답합니다. 비워 둬도 됩니다.</p>
    </div>
    <div class="row"><button type="submit">정리하기</button></div>
  </form>
  <aside class="panel">
    <h2>지난 노트</h2>
    ${past}
  </aside>
</div>
<div class="busy" id="busy" role="status"><div class="box"><div class="spin"></div><p>정리하는 중입니다</p><p class="muted small">처음 정리하는 날짜는 30초쯤 걸립니다.</p></div></div>`,
    `${input.className} · ${input.studentName}`);
}

function code(lines: CodeLine[] | undefined): string {
  if (!lines?.length) return '';
  return `<pre>${lines
    .map((l) => `<span class="ln${l.added ? ' add' : ''}"><span class="no">${l.no}</span>${esc(l.text)}</span>`)
    .join('')}</pre>`;
}

function evidence(item: Item): string {
  return item.evidence.type === 'commit' ? `커밋 ${esc(item.evidence.ref)}` : `목차 "${esc(item.evidence.ref)}"`;
}

function itemCard(item: Item, lines: CodeLine[] | undefined, extra = ''): string {
  return `<article class="item" id="${esc(item.id)}">
  <div class="body">
    <div class="file">${esc(item.file)} ${esc(item.lines)}줄</div>
    <h3>${esc(item.summary)}</h3>
    <p class="why">${esc(item.reason)}</p>
    <p class="ev">근거: ${evidence(item)}</p>${extra}
  </div>
  ${code(lines)}
</article>`;
}

export function notePage(input: { token: string; note: Note; code: Map<string, CodeLine[]>; who: string }): string {
  const { token, note } = input;
  const knownIds = new Set(note.personal.known.map((k) => k.item_id));
  const byId = new Map(note.analysis.items.map((i) => [i.id, i]));
  const focus = note.analysis.items.filter((i) => i.kind === 'focus' && !knownIds.has(i.id));
  const skip = note.analysis.items.filter((i) => i.kind === 'skip');
  const known = note.personal.known.flatMap((k) => {
    const item = byId.get(k.item_id);
    return item ? [itemCard(item, input.code.get(item.id), `\n    <p class="from">${esc(k.from_date)} 노트에서 집중으로 본 코드입니다.</p>`)] : [];
  });
  const answers = note.personal.memo_answers
    .map((m) => {
      const target = m.item_id ? byId.get(m.item_id) : undefined;
      const link = target ? `<a href="#${esc(target.id)}">${esc(target.file)} ${esc(target.lines)}줄</a>` : '';
      return `<div class="answer"><div class="q">${esc(m.memo)}</div><p>${esc(m.answer)}</p>${link}</div>`;
    })
    .join('');
  return page(`${note.date} · 오늘 볼 코드`, `
<a class="back" href="/s/${esc(token)}">날짜 고르기</a>
<h1>${esc(note.analysis.topic)}</h1>
<p class="muted">${esc(note.date)} 수업</p>
${answers ? `<section class="section first"><h2>막혔던 것</h2><div class="answers">${answers}</div></section>` : ''}
<section class="section">
  <h2>집중해서 다시 쳐 볼 것</h2>
  <p>오늘 주제를 직접 만든 줄입니다. 보지 않고 다시 쳐 봅니다.</p>
  ${focus.map((i) => itemCard(i, input.code.get(i.id))).join('') || '<p class="empty">없습니다.</p>'}
</section>
${known.length ? `<section class="section"><h2>이미 아는 것</h2><p>지난 수업에서 본 코드를 다시 쓴 곳입니다.</p>${known.join('')}</section>` : ''}
<section class="section skiplist">
  <h2>지금은 넘어가도 되는 것</h2>
  <p>무엇을 하는 줄인지만 알면 됩니다.</p>
  ${skip.map((i) => itemCard(i, undefined)).join('') || '<p class="empty">없습니다.</p>'}
</section>`, input.who);
}

export function adminPage(key: string, origin: string, classes: { cls: ClassRow; students: { name: string; token: string }[] }[]): string {
  const k = encodeURIComponent(key);
  const blocks = classes
    .map(({ cls, students }) => `
<div class="panel">
  <h2>${esc(cls.name)}</h2>
  ${students.length ? `<table>
    <colgroup><col class="name"><col><col class="act"></colgroup>
    <thead><tr><th>학생</th><th>링크</th><th></th></tr></thead>
    <tbody>${students
      .map((s) => {
        const url = `${origin}/s/${s.token}`;
        return `<tr><td>${esc(s.name)}</td><td class="link">${esc(url)}</td><td><button type="button" class="ghost" data-url="${esc(url)}" onclick="navigator.clipboard.writeText(this.dataset.url).then(()=>{this.textContent='복사됨'})">링크 복사</button></td></tr>`;
      })
      .join('')}</tbody>
  </table>` : '<p class="empty">학생을 추가하면 링크가 생깁니다.</p>'}
  <form class="add-form" method="post" action="/admin/classes/${esc(cls.id)}/students?key=${k}">
    <label for="s-${esc(cls.id)}">학생 이름</label>
    <div class="inline"><input type="text" id="s-${esc(cls.id)}" name="name" required><button type="submit">학생 추가</button></div>
  </form>
</div>`)
    .join('');
  return page('반과 학생 · 오늘 볼 코드', `
<h1>반과 학생</h1>
<p class="lead">학생마다 링크가 하나씩 있습니다. 링크를 가진 사람은 그 학생의 노트를 볼 수 있으니 한 사람에게만 보냅니다.</p>
${blocks}
<div class="panel">
  <form method="post" action="/admin/classes?key=${k}">
    <label for="cname">새 반 이름</label>
    <div class="inline"><input type="text" id="cname" name="name" required><button type="submit">반 만들기</button></div>
  </form>
  <p class="help">수업 코드 출처는 지금 예시 수업 데이터만 고를 수 있습니다.</p>
</div>`, '운영자');
}
