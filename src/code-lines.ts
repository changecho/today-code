export type CodeLine = { no: number; text: string; added: boolean };

export function parseRanges(lines: string): [number, number][] {
  const ranges: [number, number][] = [];
  for (const part of lines.split(',')) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (m) ranges.push([Number(m[1]), Number(m[2] ?? m[1])]);
  }
  return ranges;
}

export function extractLines(diff: string, file: string, lines: string): CodeLine[] {
  const ranges = parseRanges(lines);
  const inRange = (n: number) => ranges.some(([a, b]) => n >= a && n <= b);
  const result: CodeLine[] = [];
  let current = '';
  let next = 0;
  for (const raw of diff.split('\n')) {
    if (raw.startsWith('+++ ')) {
      current = raw.slice(4).replace(/^b\//, '');
      continue;
    }
    if (raw.startsWith('--- ') || raw.startsWith('diff --git')) continue;
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      next = Number(hunk[1]);
      continue;
    }
    if (current !== file || next === 0) continue;
    if (raw.startsWith('-')) continue;
    if (raw.startsWith('+') || raw.startsWith(' ')) {
      if (inRange(next)) result.push({ no: next, text: raw.slice(1), added: raw.startsWith('+') });
      next++;
    }
  }
  return result;
}
