/**
 * Unwraps the default export of a CommonJS dependency.
 *
 * Bundlers that follow Node's interop rules (Vite 8 among them) hand over the
 * whole `module.exports` object as the default import; others hand over
 * `module.exports.default`. Using the import directly works in one group and
 * crashes in the other.
 */
export function interopDefault<T>(imported: T): T {
  return (imported as { default?: T } | null)?.default ?? imported;
}
