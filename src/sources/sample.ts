import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CodeSource, Commit } from './source.ts';

const dir = join(process.cwd(), 'data', 'sample-class');

async function allCommits(): Promise<Commit[]> {
  return JSON.parse(await readFile(join(dir, 'commits.json'), 'utf8'));
}

export const sampleSource: CodeSource = {
  async listDates() {
    const dates = new Set((await allCommits()).map((c) => c.date));
    return [...dates].sort().reverse();
  },
  async listCommits(date) {
    const commits = await allCommits();
    return commits.filter((c) => c.date === date);
  },
  async getDiff(sha) {
    if (!/^[0-9a-f]{7}$/.test(sha)) throw new Error(`없는 커밋: ${sha}`);
    return readFile(join(dir, 'diffs', `${sha}.diff`), 'utf8');
  },
  async getSyllabus() {
    return readFile(join(dir, 'syllabus.md'), 'utf8');
  },
};
