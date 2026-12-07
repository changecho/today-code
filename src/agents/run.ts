import { init } from '@flue/runtime';
import { getStore } from '../store.ts';
import type { ClassAnalysis, Personal } from '../types.ts';
import { ClassAnalyzer } from './class-analyzer.ts';
import { NoteWriter, personalResults } from './note-writer.ts';

export async function analyze(classId: string, date: string): Promise<ClassAnalysis> {
  const agent = init(ClassAnalyzer, { id: `class:${classId}:${date}:${Date.now()}` });
  const receipt = await agent.dispatch({
    message: '오늘 수업 코드를 분류해 줘.',
    initialData: { class_id: classId, date },
  });
  await agent.read(receipt);
  const saved = getStore().getAnalysis(classId, date);
  if (!saved) throw new Error('반 분류 결과가 저장되지 않았습니다');
  return saved;
}

export async function personalize(studentId: string, classId: string, date: string, memo: string): Promise<Personal> {
  const resultKey = `note:${studentId}:${date}:${Date.now()}`;
  const agent = init(NoteWriter, { id: resultKey });
  const receipt = await agent.dispatch({
    message: '오늘 개인 노트를 만들어 줘.',
    initialData: { student_id: studentId, class_id: classId, date, memo, result_key: resultKey },
  });
  await agent.read(receipt);
  const result = personalResults.get(resultKey);
  personalResults.delete(resultKey);
  if (!result) throw new Error('개인 노트 결과가 저장되지 않았습니다');
  return result;
}
