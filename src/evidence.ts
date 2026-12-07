import type { Item } from './types.ts';

export function checkEvidence(items: Item[], commits: { sha: string }[], syllabus: string): string[] {
  const shas = new Set(commits.map((c) => c.sha));
  const bad: string[] = [];
  for (const item of items) {
    const { type, ref } = item.evidence;
    const ok = type === 'commit' ? shas.has(ref) : ref.trim().length > 0 && syllabus.includes(ref.trim());
    if (!ok) bad.push(item.id);
  }
  return bad;
}
