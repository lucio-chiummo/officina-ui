/**
 * Checks the contrast of the token pairs components put together, in the light
 * and the dark theme, against WCAG 2.2 AA: 4.5:1 for text (1.4.3) and 3:1 for
 * control borders and other non-text parts (1.4.11).
 *
 * Run: node scripts/check-contrast.mjs   (--all also lists the pairs that pass)
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../packages/ui/src/tokens.css', import.meta.url), 'utf8');

/** Token values per theme. Dark inherits what it does not override. */
function readThemes() {
  const light = {};
  const dark = {};
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const target = selector.includes('dark') ? dark : light;
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
      target[name] = value.trim();
  }
  return { light, dark: { ...light, ...dark } };
}

/** [r, g, b, alpha] from #rgb, #rrggbb or rgb(r g b / a). */
function parse(value) {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16)).concat(1);
  }
  const rgb = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[/,]\s*([\d.]+%?))?\s*\)$/);
  if (rgb) {
    const alpha =
      rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : Number(rgb[4]);
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alpha];
  }
  throw new Error(`Cannot read colour "${value}"`);
}

/** A colour composited over an opaque one. */
const over = ([r, g, b, a], [br, bg, bb]) => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
  1,
];

const luminance = ([r, g, b]) => {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const TEXT = 4.5;
const NON_TEXT = 3;
const SURFACES = ['--color-bg-base', '--color-bg-subtle', '--color-bg-muted'];
const SEMANTIC = ['accent', 'success', 'warning', 'danger', 'info'];

/** [foreground, background, minimum, what it is]. Backgrounds may be translucent: they sit on --color-bg-base. */
const PAIRS = [
  ...['--color-fg-base', '--color-fg-muted', '--color-fg-subtle'].flatMap((fg) =>
    SURFACES.map((bg) => [fg, bg, TEXT, 'text']),
  ),
  ['--color-tooltip-fg', '--color-tooltip-bg', TEXT, 'tooltip text'],
  ...SEMANTIC.flatMap((name) => [
    [`--color-${name}-contrast`, `--color-${name}`, TEXT, `text on a solid ${name} fill`],
    [`--color-${name}-contrast`, `--color-${name}-hover`, TEXT, `text on a hovered ${name} fill`],
    [`--color-${name}-fg`, `--color-${name}-subtle`, TEXT, `${name} text on its tint`],
    [`--color-${name}-fg`, '--color-bg-base', TEXT, `${name} text on the page`],
  ]),
  ['--color-border-input', '--color-bg-base', NON_TEXT, 'form control border'],
  [
    '--color-border-input',
    '--color-bg-subtle',
    NON_TEXT,
    'form control border on a subtle surface',
  ],
  ['--color-accent', '--color-bg-base', NON_TEXT, 'focus border and checked controls'],
  ['--color-danger', '--color-bg-base', NON_TEXT, 'invalid input border'],
];

const themes = readThemes();
const failures = [];
for (const [theme, tokens] of Object.entries(themes)) {
  const page = parse(tokens['--color-bg-base']);
  for (const [fg, bg, minimum, what] of PAIRS) {
    if (!tokens[fg] || !tokens[bg]) {
      failures.push(`${theme}: ${fg} or ${bg} is not defined`);
      continue;
    }
    const background = over(parse(tokens[bg]), page);
    const foreground = over(parse(tokens[fg]), background);
    const value = ratio(foreground, background);
    const line = `${theme.padEnd(5)} ${value.toFixed(2).padStart(5)} (min ${minimum})  ${fg} on ${bg}: ${what}`;
    if (value < minimum) failures.push(line);
    else if (process.argv.includes('--all')) console.log(`ok    ${line}`);
  }
}

if (failures.length > 0) {
  console.error(
    `${failures.length} token pairs fail WCAG 2.2 AA contrast:\n${failures.map((f) => `  ${f}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`All ${PAIRS.length * 2} token pairs meet WCAG 2.2 AA contrast.`);
