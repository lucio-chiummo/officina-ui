/**
 * Fails when a package of this repository does not exist on npm yet.
 *
 * Trusted publishing only works for packages that exist. Without this check, a
 * release would publish some packages and fail for the new ones, and users would
 * get an @officina/ui whose companion packages cannot be installed. Runs before
 * `changeset publish`. What to do about it: docs/releasing.md.
 *
 * Run: node scripts/check-npm-packages.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packagesDir = fileURLToPath(new URL('../packages', import.meta.url));
const names = readdirSync(packagesDir)
  .map((dir) => join(packagesDir, dir, 'package.json'))
  .filter(existsSync)
  .map((path) => JSON.parse(readFileSync(path, 'utf8')))
  .filter((pkg) => !pkg.private)
  .map((pkg) => pkg.name);

/** Whether npm knows the package. Anything but a clear yes or no is an error. */
async function exists(name) {
  const url = `https://registry.npmjs.org/${name.replace('/', '%2f')}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const { status } = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) });
      if (status === 200) return true;
      if (status === 404) return false;
      throw new Error(`npm answered ${status} for ${name}`);
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

const found = await Promise.all(names.map(exists));
const missing = names.filter((_, i) => !found[i]);
if (missing.length > 0) {
  console.error(
    `Nothing was published. These packages do not exist on npm yet: ${missing.join(', ')}.\n` +
      'Publish a placeholder for each and connect it to this repository: see docs/releasing.md.',
  );
  process.exit(1);
}
console.log(`All ${names.length} packages exist on npm.`);
