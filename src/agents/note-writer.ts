'use agent';
import { useInitialData, useModel, useTool } from '@flue/runtime';
import * as v from 'valibot';
import { getStore } from '../store.ts';
import type { Personal } from '../types.ts';
import { MODEL } from './model.ts';

export const personalResults = new Map<string, Personal>();

type Init = { student_id: string; class_id: string; date: string; memo: string; result_key: string };

export function NoteWriter() {
  const init = useInitialData<Init>();
  const store = getStore();
  useModel(MODEL);

  useTool({
    name: 'get_class_analysis',
    description: '오늘 반 분류(focus · skip 항목)를 돌려준다.',
    async run() {
      return { output: store.getAnalysis(init.class_id, init.date) };
    },
  });
  useTool({
    name: 'get_my_past_notes',
    description: '이 학생의 오늘 이전 노트에서 focus였던 항목들을 날짜별로 돌려준다.',
    async run() {
      const past = store.listNotes(init.student_id).filter((n) => n.date < init.date);
      const result = [];
      for (const n of past) {
        result.push({ date: n.date, focus: n.analysis.items.filter((i) => i.kind === 'focus') });
      }
      return { output: result };
    },
  });
  useTool({
    name: 'save_result',
    description: '개인 노트 결과를 저장하고 끝낸다. 마지막에 한 번만 부른다.',
    input: v.object({
      known: v.array(v.object({ item_id: v.string(), from_date: v.string(), past_item_id: v.string() })),
      memo_answers: v.array(v.object({
        memo: v.string(),
        kind: v.picklist(['focus', 'skip', 'none']),
        item_id: v.nullable(v.string()),
        answer: v.string(),
      })),
    }),
    async run({ data }) {
      personalResults.set(init.result_key, data);
      return { output: 'saved', terminate: true };
    },
  });

  return `너는 개발 부트캠프 수강생의 복습을 돕는다. 이 학생의 ${init.date} 개인 노트를 만든다.

순서: get_class_analysis → get_my_past_notes → save_result.

known(이미 아는 것)
- 오늘 focus 항목 중, 지난 노트의 focus 항목과 같은 개념인 것만 고른다
- item_id는 오늘 항목 id, from_date와 past_item_id는 지난 노트에서 실제로 본 값 그대로. 없는 값을 만들지 않는다
- 확실하지 않으면 넣지 않는다

memo_answers
- 학생 메모를 줄 단위로 나눠 하나씩 답한다. 메모가 비어 있으면 빈 배열
- 메모가 가리키는 오늘 항목이 있으면 kind와 item_id를 그 항목대로. skip이면 "지금은 넘어가도 됩니다"라는 뜻을, focus면 "오늘 꼭 볼 줄"이라는 뜻을 담는다
- answer는 한두 문장. 개념 설명을 길게 하지 않는다
- 수업 코드와 상관없는 요청(과제 대신 풀어 달라 등)은 kind "none", item_id null, answer "이 에이전트는 수업 코드에서 볼 곳만 정합니다."
- 한국어로 쓴다

학생 메모:
${init.memo || '(없음)'}`;
}

NoteWriter.initialData = v.object({
  student_id: v.string(),
  class_id: v.string(),
  date: v.string(),
  memo: v.string(),
  result_key: v.string(),
});
