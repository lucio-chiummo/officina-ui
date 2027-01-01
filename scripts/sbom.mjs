/**
 * Writes a CycloneDX software bill of materials for each package, as users
 * install it: packs the package, installs the tarball with npm in a new folder,
 * and runs `npm sbom` there. Peer dependencies are left out, since the app
 * chooses their versions.
 *
 * Run: pnpm build:ui && node scripts/sbom.mjs [--out sbom] [--only @officina/ui]
 *      node scripts/sbom.mjs --release '<changesets publishedPackages JSON>'
 *      (also uploads each file to the package's GitHub release, with gh)
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'sbom' },
    only: { type: 'string' },
    release: { type: 'string' },
  },
});

const packages = readdirSync(join(root, 'packages'))
  .filter((dir) => existsSync(join(root, 'packages', dir, 'package.json')))
  .map((dir) => ({
    dir: join(root, 'packages', dir),
    ...JSON.parse(readFileSync(join(root, 'packages', dir, 'package.json'), 'utf8')),
  }))
  .filter((pkg) => !pkg.private);

const published = values.release ? JSON.parse(values.release) : undefined;
const selected = packages.filter((pkg) =>
  published
    ? published.some((p) => p.name === pkg.name)
    : !values.only || values.only.split(',').includes(pkg.name),
);

const outDir = resolve(root, values.out);
mkdirSync(outDir, { recursive: true });

for (const pkg of selected) {
  const work = mkdtempSync(join(tmpdir(), 'officina-sbom-'));
  try {
    // With the core packed too, the packages that need it get this build, not the registry's.
    const core = packages.find((p) => p.name === '@officina/ui');
    const needsCore = pkg !== core && Boolean(pkg.dependencies?.['@officina/ui']);
    for (const dir of needsCore ? [pkg.dir, core.dir] : [pkg.dir]) {
      execFileSync('pnpm', ['pack', '--pack-destination', work], { cwd: dir, stdio: 'ignore' });
    }
    const tarballs = readdirSync(work).filter((file) => file.endsWith('.tgz'));
    writeFileSync(
      join(work, 'package.json'),
      JSON.stringify({ name: 'sbom', version: '0.0.0', private: true }),
    );
    execFileSync(
      'npm',
      ['install', '--no-fund', '--no-audit', '--ignore-scripts', ...tarballs.map((t) => `./${t}`)],
      { cwd: work, stdio: 'ignore' },
    );
    const sbom = JSON.parse(
      execFileSync(
        'npm',
        ['sbom', '--sbom-format', 'cyclonedx', '--omit', 'dev', '--omit', 'peer'],
        {
          cwd: work,
          encoding: 'utf8',
          maxBuffer: 256 * 1024 * 1024,
        },
      ),
    );
    // Describe the package, not the throwaway folder it was installed in.
    const self =
      sbom.components.find(
        (c) => c.name === pkg.name.split('/').pop() && c.group === '@officina',
      ) ?? sbom.components.find((c) => `${c.group ? `${c.group}/` : ''}${c.name}` === pkg.name);
    if (self) {
      sbom.metadata.component = self;
      sbom.components = sbom.components.filter((c) => c !== self);
      const selfRef = self['bom-ref'];
      const rootRef = sbom.dependencies?.find(
        (d) => d.dependsOn?.includes(selfRef) && d.ref !== selfRef,
      )?.ref;
      sbom.dependencies = (sbom.dependencies ?? []).filter((d) => d.ref !== rootRef);
    }
    const file = join(
      outDir,
      `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.cdx.json`,
    );
    writeFileSync(file, `${JSON.stringify(sbom, null, 2)}\n`);
    console.log(`${pkg.name}@${pkg.version}: ${sbom.components.length} components → ${file}`);
    if (published) {
      execFileSync('gh', ['release', 'upload', `${pkg.name}@${pkg.version}`, file, '--clobber'], {
        cwd: root,
        stdio: 'inherit',
      });
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
