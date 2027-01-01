# Releasing

1. Changes land on `main` with a changeset.
2. The release workflow keeps a pull request called **Version Packages** up to
   date. It sets the versions and writes the changelogs.
3. Merging that pull request publishes every package to npm, tags it, and creates
   a GitHub release with a bill of materials. npm versions cannot be replaced, so
   read the changelog in the pull request first. GitHub does not start the checks of
   this pull request by itself: choose **Approve and run** on it, and wait for them.

`@officina/ui`, `a2ui`, `ai`, `charts`, `data-grid`, `editor`, `media` and `scheduler` always have
the same version. `@officina/mcp` has its own.

## Before the first release of a new package

The workflow publishes without a token, through npm's [trusted
publishing](https://docs.npmjs.com/trusted-publishers), which only works for
packages that already exist. `pnpm release` therefore stops, before publishing
anything, while a package is missing on npm.

For 0.4, that is eight packages: `@officina/mcp`, `@officina/a2ui`, `@officina/ai`, and
`charts`, `data-grid`, `editor`, `media` and `scheduler`, split from `@officina/ui`.

### 1. Publish a placeholder for each

On your own computer, sign in:

```bash
npm login
```

Then publish an empty package for each new name. npm may ask you to confirm each
one with two-factor authentication.

```bash
cd "$(mktemp -d)" && for p in mcp a2ui ai charts data-grid editor media scheduler; do
  mkdir -p "$p"
  cat > "$p/package.json" <<EOF
{
  "name": "@officina/$p",
  "version": "0.0.1",
  "description": "Placeholder: the first real release follows.",
  "license": "Apache-2.0",
  "repository": {
    "type": "git",
    "url": "git+https://github.com/lucio-chiummo/officina-ui.git"
  }
}
EOF
  npm publish "./$p" --access public
done
```

### 2. Connect each one to this repository

On npmjs.com, open the settings of each package, find **Trusted Publisher**, choose
**GitHub Actions**, and enter:

| Field                | Value           |
| -------------------- | --------------- |
| Organization or user | `lucio-chiummo` |
| Repository           | `officina-ui`   |
| Workflow filename    | `release.yml`   |
| Environment          | leave it empty  |

If npm asks which actions to allow, include publishing. `@officina/ui` already has
these settings, to compare with.

### 3. Release

Check that npm knows every package:

```bash
node scripts/check-npm-packages.mjs
```

This only checks that the packages exist, not step 2. If one is not connected, the
others are still published, so look at the settings of all eight again.

Then merge **Version Packages** soon after: npm may drop a connection that is not
used within a few days.

## If a release fails

`changeset publish` skips versions that are already on npm, so fixing the cause and
running the workflow again is safe. It adds no bill of materials for the packages that
the failed run did publish: make those with `node scripts/sbom.mjs --only <packages>`
and attach them to their GitHub releases.

A new version can take a few minutes to appear
on npm after the workflow reports success.
