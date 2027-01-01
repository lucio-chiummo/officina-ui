/** React keys for items without an id: their names, told apart where a name is there twice. */
export function uniqueKeys(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    // Starts with the number, so that no name can look like the key of another.
    return `${count}-${name}`;
  });
}
