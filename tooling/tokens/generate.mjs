import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { assertGeneratedOutputCurrent } from './generation.mjs';
import { renderRuntimeTokens, renderThemeAuthoringData } from './render.mjs';

const generated = [
  { path: 'packages/web/src/styles/tokens.css', expected: renderRuntimeTokens() },
  { path: 'packages/web/src/theme/defaults.generated.ts', expected: renderThemeAuthoringData() },
].map((output) => ({ ...output, target: fileURLToPath(new URL('../../' + output.path, import.meta.url)) }));
const mode = process.argv[2] ?? '--check';

if (mode === '--write') {
  for (const output of generated) await writeFile(output.target, output.expected);
  process.stdout.write('runtime tokens generated; theme authoring defaults generated\n');
} else if (mode === '--check') {
  for (const output of generated) {
    const actual = await readFile(output.target, 'utf8');
    assertGeneratedOutputCurrent(actual, output.expected, output.path);
  }
  process.stdout.write('runtime tokens: generated output is current; theme authoring defaults are current\n');
} else {
  throw new Error(`Unknown token generation mode: ${mode}`);
}
