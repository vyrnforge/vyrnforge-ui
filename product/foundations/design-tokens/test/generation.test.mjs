import { test } from 'vitest';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRuntimeTokens, renderThemeAuthoringData } from '../render.mjs';

test('token CLI rejects drift without writes, writes deterministically, and rejects unsupported modes', async () => {
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'vyrnforge-token-cli-'));
  const fixtureTooling = join(fixtureRoot, 'product', 'foundations', 'design-tokens');
  const fixtureStyles = join(fixtureRoot, 'packages', 'web', 'src', 'styles');
  const outputPath = join(fixtureStyles, 'tokens.css');
  const fixtureTheme = join(fixtureRoot, 'packages', 'web', 'src', 'theme');
  const themeOutputPath = join(fixtureTheme, 'defaults.generated.ts');
  const localTooling = fileURLToPath(new URL('../', import.meta.url));

  try {
    await mkdir(fixtureTooling, { recursive: true });
    await mkdir(fixtureStyles, { recursive: true });
    await mkdir(fixtureTheme, { recursive: true });
    await Promise.all(
      ['render.mjs', 'source.mjs', 'model.mjs'].map((name) =>
        copyFile(join(localTooling, name), join(fixtureTooling, name)),
      ),
    );
    const cli = fileURLToPath(new URL('../../../../tooling/cli.mjs', import.meta.url));
    const checkedSpawn = (command, args, cwd) => {
      const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 15000 });
      assert.ifError(result.error);
      assert.ok(Number.isInteger(result.status), 'CLI must exit normally');
      return result;
    };
    const run = (...args) => checkedSpawn(process.execPath, [cli, 'tokens', '--root', fixtureRoot, ...args], fixtureRoot);
    const stale = '/* intentionally stale token fixture */\n';
    await writeFile(outputPath, stale);
    await writeFile(themeOutputPath, stale);

    const assertOutputs = async (css, theme, message) => {
      assert.equal(await readFile(outputPath, 'utf8'), css, message + ': CSS');
      assert.equal(await readFile(themeOutputPath, 'utf8'), theme, message + ': theme authoring');
    };
    const staleCheck = run('--check');
    assert.notEqual(staleCheck.status, 0);
    assert.match(staleCheck.stderr, /tokens\.css/);
    await assertOutputs(stale, stale, 'verification must not write');

    const expected = renderRuntimeTokens();
    const expectedTheme = renderThemeAuthoringData();
    const generated = run();
    assert.equal(generated.status, 0, generated.stderr);
    await assertOutputs(expected, expectedTheme, 'generation must write both artifacts');

    const verified = run('--check');
    assert.equal(verified.status, 0, verified.stderr);
    await assertOutputs(expected, expectedTheme, 'current verification must not write');

    // The second artifact must independently fail verification, even with
    // current CSS, and its diagnostic must identify the actual stale file.
    await writeFile(themeOutputPath, stale);
    const staleTheme = run('--check');
    assert.notEqual(staleTheme.status, 0);
    assert.match(staleTheme.stderr, /defaults\.generated\.ts/);
    await assertOutputs(expected, stale, 'theme-only verification must not write');
    await writeFile(themeOutputPath, expectedTheme);

    const repeatedWrite = run();
    assert.equal(repeatedWrite.status, 0, repeatedWrite.stderr);
    await assertOutputs(expected, expectedTheme, 'generation must be idempotent');

    const invalid = run('--unsupported');
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /Invalid argument/);
    await assertOutputs(expected, expectedTheme, 'invalid modes must not mutate either artifact');
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});
