/**
 * Code 128, the symbology of shipping labels and stock. Each symbol is six widths, bar first, and
 * the last one, the stop, has seven.
 */
const WIDTHS = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 ' +
  '221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
  '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
  '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
  '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
  '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
  '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
  '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
  '114131 311141 411131 211412 211214 211232 2331112'
).split(' ');

const CODE_C = 99;
const CODE_B = 100;
const START_B = 104;
const START_C = 105;
const STOP = 106;

/** The light margin a scanner needs on both sides, in widths of the thinnest bar. */
export const QUIET_ZONE = 10;

/**
 * The symbols of a text, with start, checksum and stop, or `null` when Code 128 B cannot hold it:
 * it has the printable ASCII characters only.
 */
function toSymbols(value: string): number[] | null {
  if (!/^[ -~]+$/.test(value)) return null;
  const symbols: number[] = [];
  let set: 'B' | 'C' | null = null;
  let i = 0;
  while (i < value.length) {
    // Set C holds two digits in one symbol. Changing to it costs one, so short runs stay in B.
    const digits = /^\d*/.exec(value.slice(i))![0].length;
    const isAtEdge = i === 0 || i + digits === value.length;
    const pays = digits >= (isAtEdge ? 4 : 6) || (digits === 2 && value.length === 2);
    if (set !== 'C' && pays && digits % 2 === 0) {
      symbols.push(set === null ? START_C : CODE_C);
      set = 'C';
    } else if (set !== 'B' && !(set === 'C' && digits >= 2)) {
      symbols.push(set === null ? START_B : CODE_B);
      set = 'B';
    }
    if (set === 'C') {
      symbols.push(Number(value.slice(i, i + 2)));
      i += 2;
    } else {
      symbols.push(value.charCodeAt(i) - 32);
      i += 1;
    }
  }
  const checksum = symbols.reduce((sum, symbol, index) => sum + symbol * Math.max(index, 1), 0);
  return [...symbols, checksum % 103, STOP];
}

export type Code128 = {
  /** The dark bars, in widths of the thinnest one, from the start of the quiet zone. */
  bars: { x: number; width: number }[];
  /** The whole width, with both quiet zones. */
  width: number;
};

/** Encodes printable ASCII text. Gives `null` for an empty text or other characters. */
export function encodeCode128(value: string): Code128 | null {
  const symbols = toSymbols(value);
  if (!symbols) return null;
  const bars: Code128['bars'] = [];
  let x = QUIET_ZONE;
  for (const symbol of symbols) {
    [...WIDTHS[symbol]!].forEach((digit, index) => {
      const width = Number(digit);
      if (index % 2 === 0) bars.push({ x, width });
      x += width;
    });
  }
  return { bars, width: x + QUIET_ZONE };
}
