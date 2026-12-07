import { sampleSource } from './sample.ts';

export type Commit = { sha: string; message: string; date: string; files: string[] };

export interface CodeSource {
  listDates(): Promise<string[]>;
  listCommits(date: string): Promise<Commit[]>;
  getDiff(sha: string): Promise<string>;
  getSyllabus(): Promise<string>;
}

export function sourceFor(cls: { source: string; syllabus: string }): CodeSource {
  if (cls.source === 'sample') return sampleSource;
  throw new Error(`지원하지 않는 출처: ${cls.source}`);
}
