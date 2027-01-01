// Real answers stay far below these. Above them, the parser needs seconds for a few kilobytes, or
// runs out of stack.
const MAX_MARKERS = 20;
const MAX_INDENT = 100;
const MAX_NESTING = 50;
const MAX_UNMATCHED = 1000;
const MAX_COLUMNS = 300;
const MAX_ROWS = 2000;

/** Thousands of tiny parts would take longer than one. */
const MIN_PART = 500;

const isBlank = (line: string) => /^[ \t]*$/.test(line);
const FENCE = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/;

/** Goes through the lines, and says which are code between ``` fences. */
function eachLine(text: string, visit: (line: string, isCode: boolean, at: number) => boolean) {
  let fence = '';
  let hasHtml = false;
  let at = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    const found = FENCE.exec(line)?.[1] ?? '';
    let isCode = fence !== '';
    if (isCode) {
      const closes = found[0] === fence[0] && found.length >= fence.length;
      if (closes && line.trim() === found) fence = '';
    } else {
      // In HTML, ``` is text. An agent could use that to make the rest look like code.
      hasHtml ||= /^ {0,3}</.test(line);
      if (found && !hasHtml) {
        fence = found;
        isCode = true;
      }
    }
    if (!visit(line, isCode, at)) return;
    at += line.length + (text.startsWith('\r\n', at + line.length) ? 2 : 1);
  }
}

/** Counts how deep emphasis and links in a paragraph are nested, the way the parser pairs them. */
function nesting() {
  let open: { sign: string; weight: number; inner: number }[] = [];
  let unmatched = 0;
  const close = (sign: string, weight: number): boolean => {
    let at = open.length - 1;
    const lowest = Math.max(0, at - 2 * MAX_NESTING);
    while (at >= lowest && open[at]?.sign !== sign) at -= 1;
    const opener = open[at];
    if (at < lowest || !opener) {
      unmatched += 1;
      return true;
    }
    const inner = Math.max(...open.slice(at).map((one) => one.inner));
    const level = inner + Math.min(weight, opener.weight);
    unmatched += open.length - at - 1;
    open.length = at;
    const around = open[at - 1];
    if (around) around.inner = Math.max(around.inner, level);
    return level <= MAX_NESTING;
  };
  return {
    /** Returns false when it is too much. */
    add(line: string): boolean {
      for (const match of line.matchAll(/\*+|_+|~+|[[\]]/g)) {
        const sign = match[0].charAt(0);
        const weight = match[0].length;
        const before = line.charAt(match.index - 1);
        const after = line.charAt(match.index + weight);
        const canClose = sign === ']' || (sign !== '[' && /\S/.test(before));
        const canOpen = sign === '[' || (sign !== ']' && /\S/.test(after));
        const opener = sign === ']' ? '[' : sign;
        if (canClose && (!canOpen || open.some((one) => one.sign === opener))) {
          if (!close(opener, weight)) return false;
        } else if (canOpen) {
          open.push({ sign, weight, inner: 0 });
        }
        if (unmatched + open.length > MAX_UNMATCHED) return false;
      }
      return true;
    },
    reset() {
      open = [];
      unmatched = 0;
    },
  };
}

/** Whether Markdown is nested so deep that reading it would freeze or crash the page. */
export function isTooComplex(text: string): boolean {
  const inline = nesting();
  let rows = 0;
  let isFine = true;
  eachLine(text, (line, isCode) => {
    if (isCode || isBlank(line)) {
      inline.reset();
      rows = 0;
      return true;
    }
    const start = /^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t])))*[ \t]*/.exec(line)?.[0] ?? '';
    const markers = start.match(/[>\-*+.)]/g)?.length ?? 0;
    const columns = line.split('|').length;
    if (columns > 1) rows += 1;
    isFine =
      (markers <= MAX_MARKERS || /^[\s*-]*$/.test(line)) &&
      (markers === 0 || start.replace(/\t/g, '    ').length <= MAX_INDENT) &&
      columns <= MAX_COLUMNS &&
      rows <= MAX_ROWS &&
      inline.add(line);
    return isFine;
  });
  return !isFine;
}

/**
 * Splits Markdown into parts that read the same alone as together, so that only the last one has to
 * be read again while an answer grows.
 */
export function splitMarkdown(text: string, minPart = MIN_PART): string[] {
  // Definitions of links and footnotes count everywhere, and HTML can span empty lines.
  if (/\]:/.test(text)) return [text];
  const starts = [0];
  let isAfterBlank = false;
  let hasHtml = false;
  eachLine(text, (line, isCode, at) => {
    hasHtml ||= !isCode && /^ {0,3}</.test(line);
    // Text at the margin after an empty line ends every list and quote before it.
    const isLong = at - (starts.at(-1) ?? 0) >= minPart;
    if (isLong && isAfterBlank && /^[^\s>*+\-\d]/.test(line)) starts.push(at);
    isAfterBlank = !isCode && isBlank(line);
    return !hasHtml;
  });
  if (hasHtml) return [text];
  return starts
    .map((start, index) => text.slice(start, starts[index + 1]))
    .filter((part) => part.trim() !== '');
}
