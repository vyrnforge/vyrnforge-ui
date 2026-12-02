import { test } from 'vitest';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertGeneratedOutputCurrent } from './generation.mjs';
import { renderRuntimeTokens, renderThemeAuthoringData } from './render.mjs';

test('accepts current deterministic generated output', () => {
  assert.doesNotThrow(() => assertGeneratedOutputCurrent('same', 'same', 'fixture.css'));
});

test('rejects stale generated output with the canonical remediation', () => {
  assert.throws(
    () => assertGeneratedOutputCurrent('stale', 'expected', 'packages/web/src/styles/tokens.css'),
    /packages\/web\/src\/styles\/tokens\.css is stale; run pnpm generate:tokens$/,
  );
});

test('root commands explicitly separate token generation from read-only verification', async () => {
  const rootPackage = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(rootPackage.scripts['generate:tokens'], 'node tooling/tokens/generate.mjs --write');
  assert.equal(rootPackage.scripts['verify:tokens'], 'node tooling/tokens/generate.mjs --check');
});

test('token CLI rejects drift without writes, writes deterministically, and rejects unsupported modes', async () => {
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'vyrnforge-token-cli-'));
  const fixtureTooling = join(fixtureRoot, 'tooling', 'tokens');
  const fixtureStyles = join(fixtureRoot, 'packages', 'web', 'src', 'styles');
  const outputPath = join(fixtureStyles, 'tokens.css');
  const fixtureTheme = join(fixtureRoot, 'packages', 'web', 'src', 'theme');
  const themeOutputPath = join(fixtureTheme, 'defaults.generated.ts');
  const localTooling = fileURLToPath(new URL('.', import.meta.url));

  try {
    await mkdir(fixtureTooling, { recursive: true });
    await mkdir(fixtureStyles, { recursive: true });
    await mkdir(fixtureTheme, { recursive: true });
    await Promise.all(
      ['generate.mjs', 'generation.mjs', 'render.mjs', 'source.mjs', 'model.mjs'].map((name) =>
        copyFile(join(localTooling, name), join(fixtureTooling, name)),
      ),
    );
    // Exercise the actual pnpm scripts in an isolated copy of the root package.
    // This leaves tracked CSS in the repository untouched.
    await copyFile(new URL('../../package.json', import.meta.url), join(fixtureRoot, 'package.json'));
    const cli = join(fixtureTooling, 'generate.mjs');
    const checkedSpawn = (command, args, cwd) => {
      const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 15000 });
      assert.ifError(result.error);
      assert.ok(Number.isInteger(result.status), 'CLI must exit normally');
      return result;
    };
    const run = (...args) => checkedSpawn(process.execPath, [cli, ...args], fixtureRoot);
    const runRootCommand = (command) => checkedSpawn('pnpm', ['run', command], fixtureRoot);
    const stale = '/* intentionally stale token fixture */\n';
    await writeFile(outputPath, stale);
    await writeFile(themeOutputPath, stale);

    const assertOutputs = async (css, theme, message) => {
      assert.equal(await readFile(outputPath, 'utf8'), css, message + ': CSS');
      assert.equal(await readFile(themeOutputPath, 'utf8'), theme, message + ': theme authoring');
    };
    const defaultCheck = run();
    assert.notEqual(defaultCheck.status, 0, 'direct invocation defaults to read-only check');
    assert.match(defaultCheck.stderr, /tokens\.css is stale; run pnpm generate:tokens/);
    await assertOutputs(stale, stale, 'default verification must not write');

    const stalePnpmCheck = runRootCommand('verify:tokens');
    assert.notEqual(stalePnpmCheck.status, 0, 'actual pnpm verification must reject stale CSS');
    assert.match(stalePnpmCheck.stderr, /tokens\.css is stale; run pnpm generate:tokens/);
    await assertOutputs(stale, stale, 'pnpm verification must not write');

    const expected = renderRuntimeTokens();
    const expectedTheme = renderThemeAuthoringData();
    const generated = runRootCommand('generate:tokens');
    assert.equal(generated.status, 0, generated.stderr);
    assert.match(generated.stdout, /runtime tokens generated/);
    await assertOutputs(expected, expectedTheme, 'generation must write both artifacts');

    const verified = runRootCommand('verify:tokens');
    assert.equal(verified.status, 0, verified.stderr);
    assert.match(verified.stdout, /generated output is current/);
    await assertOutputs(expected, expectedTheme, 'current verification must not write');

    // The second artifact must independently fail verification, even with
    // current CSS, and its diagnostic must identify the actual stale file.
    await writeFile(themeOutputPath, stale);
    const staleTheme = run('--check');
    assert.notEqual(staleTheme.status, 0);
    assert.match(staleTheme.stderr, /packages\/web\/src\/theme\/defaults\.generated\.ts is stale; run pnpm generate:tokens/);
    await assertOutputs(expected, stale, 'theme-only verification must not write');
    await writeFile(themeOutputPath, expectedTheme);

    const repeatedWrite = run('--write');
    assert.equal(repeatedWrite.status, 0, repeatedWrite.stderr);
    await assertOutputs(expected, expectedTheme, 'generation must be idempotent');

    const invalid = run('--unsupported');
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /Unknown token generation mode/);
    await assertOutputs(expected, expectedTheme, 'invalid modes must not mutate either artifact');
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});
