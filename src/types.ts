export type Evidence = { type: 'commit' | 'syllabus'; ref: string };

export type Item = {
  id: string;
  file: string;
  lines: string;
  kind: 'focus' | 'skip';
  summary: string;
  reason: string;
  evidence: Evidence;
};

export type ClassAnalysis = { topic: string; items: Item[] };

export type Personal = {
  known: { item_id: string; from_date: string; past_item_id: string }[];
  memo_answers: { memo: string; kind: 'focus' | 'skip' | 'none'; item_id: string | null; answer: string }[];
};

export type Note = {
  student_id: string;
  class_id: string;
  date: string;
  memo: string;
  analysis: ClassAnalysis;
  personal: Personal;
  created_at: string;
};

export type ClassRow = { id: string; name: string; source: string; syllabus: string };
export type StudentRow = { id: string; class_id: string; name: string };
