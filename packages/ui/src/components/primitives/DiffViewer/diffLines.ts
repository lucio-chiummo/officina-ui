/** One row of a side-by-side diff. A side without a line is `undefined`. */
export type DiffRow = { before?: string; after?: string; changed: boolean };

/** Above this many comparisons the middle of the texts is shown as replaced, to stay fast. */
const MAX_COMPARISONS = 4_000_000;

/** Pairs the lines that both texts share, and puts removed lines next to the added ones. */
export function diffLines(oldValue: string, newValue: string): DiffRow[] {
  const a = oldValue.split('\n');
  const b = newValue.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const same = (line: string): DiffRow => ({ before: line, after: line, changed: false });
  const rows = a.slice(0, start).map(same);
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i += 1) {
      const row: DiffRow = { changed: true };
      const before = removed[i];
      const after = added[i];
      if (before !== undefined) row.before = before;
      if (after !== undefined) row.after = after;
      rows.push(row);
    }
    removed = [];
    added = [];
  };

  const height = endA - start;
  const width = endB - start;
  if (height * width > MAX_COMPARISONS) {
    removed = a.slice(start, endA);
    added = b.slice(start, endB);
  } else {
    // common[i * (width + 1) + j]: length of the longest shared run of lines from i and j on.
    const common = new Uint32Array((height + 1) * (width + 1));
    const at = (i: number, j: number) => common[i * (width + 1) + j] ?? 0;
    for (let i = height - 1; i >= 0; i -= 1) {
      for (let j = width - 1; j >= 0; j -= 1) {
        common[i * (width + 1) + j] =
          a[start + i] === b[start + j]
            ? at(i + 1, j + 1) + 1
            : Math.max(at(i + 1, j), at(i, j + 1));
      }
    }
    let i = 0;
    let j = 0;
    while (i < height || j < width) {
      const before = a[start + i] ?? '';
      const after = b[start + j] ?? '';
      if (i < height && j < width && before === after) {
        flush();
        rows.push(same(before));
        i += 1;
        j += 1;
      } else if (j >= width || (i < height && at(i + 1, j) >= at(i, j + 1))) {
        removed.push(before);
        i += 1;
      } else {
        added.push(after);
        j += 1;
      }
    }
  }
  flush();
  return rows.concat(a.slice(endA).map(same));
}
