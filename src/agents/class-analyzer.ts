'use agent';
import { useInitialData, useModel, useTool } from '@flue/runtime';
import * as v from 'valibot';
import { checkEvidence } from '../evidence.ts';
import { sourceFor } from '../sources/source.ts';
import { getStore } from '../store.ts';
import { MODEL } from './model.ts';

const Evidence = v.object({ type: v.picklist(['commit', 'syllabus']), ref: v.string() });
const Item = v.object({
  id: v.string(),
  file: v.string(),
  lines: v.string(),
  kind: v.picklist(['focus', 'skip']),
  summary: v.string(),
  reason: v.string(),
  evidence: Evidence,
});

export function ClassAnalyzer() {
  const { class_id, date } = useInitialData<{ class_id: string; date: string }>();
  const store = getStore();
  const cls = store.getClass(class_id);
  if (!cls) throw new Error(`없는 반: ${class_id}`);
  const source = sourceFor(cls);
  useModel(MODEL);

  useTool({
    name: 'list_commits',
    description: '오늘 수업 커밋 목록(sha · 메시지 · 바뀐 파일)을 돌려준다.',
    async run() {
      return { output: await source.listCommits(date) };
    },
  });
  useTool({
    name: 'get_diff',
    description: '커밋 하나의 diff를 돌려준다. sha는 list_commits에 나온 값만 쓴다.',
    input: v.object({ sha: v.string() }),
    async run({ data }) {
      const commits = await source.listCommits(date);
      if (!commits.some((c) => c.sha === data.sha)) throw new Error(`오늘 커밋이 아님: ${data.sha}`);
      return { output: await source.getDiff(data.sha) };
    },
  });
  useTool({
    name: 'get_syllabus',
    description: '과정 목차(주차별 주제)를 돌려준다.',
    async run() {
      return { output: await source.getSyllabus() };
    },
  });
  useTool({
    name: 'save_result',
    description: '분류 결과를 저장하고 끝낸다. 마지막에 한 번만 부른다.',
    input: v.object({ topic: v.string(), items: v.array(Item) }),
    async run({ data }) {
      const bad = checkEvidence(data.items, await source.listCommits(date), await source.getSyllabus());
      if (bad.length) {
        throw new Error(`근거를 확인할 수 없는 항목: ${bad.join(', ')}. commit은 오늘 sha, syllabus는 목차 줄을 그대로 쓴다.`);
      }
      store.saveAnalysis(class_id, date, data);
      return { output: 'saved', terminate: true };
    },
  });

  return `너는 개발 부트캠프 수강생의 복습을 돕는다. ${date} 수업 코드를 학생이 볼 덩어리로 나누고 각각을 분류한다.

순서: list_commits → 커밋마다 get_diff → get_syllabus → save_result.

분류
- focus: 오늘 주제를 직접 구현한 줄, 오늘 고친 에러가 있던 줄. 학생이 다시 쳐 볼 곳
- skip: 라이브러리 사용법을 예제 그대로 쓴 줄, 설정값, 목차상 나중 주차에 자세히 다루는 것. 지금은 "무엇을 하는 줄인지"만 알면 되는 곳
- 확신이 없으면 focus로 둔다. 넘어가면 안 되는 것을 넘기는 실수가 더 크다

항목 규칙
- 덩어리는 함수 · 블록 단위. 오늘 바뀐 줄만 다룬다
- 라이브러리 객체를 만드는 줄과 그 객체를 쓰는 반복 · 로직은 다른 덩어리로 나눈다(만드는 줄은 보통 skip)
- 지난 수업에서 한 코드를 옮기거나 다시 쓴 덩어리도 오늘 바뀐 줄이면 항목으로 둔다
- id는 "{파일 이름}#{짧은 영어 이름}" (예: Chat.jsx#stream-loop). 같은 개념이면 다른 날에도 같은 이름을 쓴다
- lines는 diff에 보이는 새 파일 기준 줄 범위(예: "15-24")
- summary는 한 줄, reason은 한두 문장. 길게 설명하지 않는다
- evidence는 commit(sha) 또는 syllabus(목차의 해당 줄 그대로)만. 수업에서 안 한 내용 · 공식 문서 주소를 지어내지 않는다
- 한국어로 쓴다`;
}

ClassAnalyzer.initialData = v.object({ class_id: v.string(), date: v.string() });
