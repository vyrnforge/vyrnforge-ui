import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { publicPackageNames, publicPackageModel } from './tooling/package-model.mjs';

const packageProjects = publicPackageNames
  .filter((name) => {
    const project = JSON.parse(readFileSync(new URL(`./packages/${name}/project.json`, import.meta.url), 'utf8'));
    return Boolean(project.targets?.test);
  })
  .map((name) => ({
    test: {
      name,
      environment: 'node',
      setupFiles: publicPackageModel[name].vitestSetup ? [publicPackageModel[name].vitestSetup] : [],
      include: [`packages/${name}/test/**/*.test.mjs`],
      testTimeout: 30_000,
    },
  }));

export default defineConfig({
  test: {
    projects: [
      ...packageProjects,
      {
        test: {
          name: 'repository-tooling',
          environment: 'node',
          include: ['tooling/**/*.test.mjs'],
          exclude: ['**/node_modules/**', '**/dist/**'],
          testTimeout: 30_000,
        },
      },
      {
        test: {
          name: 'docs',
          environment: 'node',
          include: ['apps/docs/**/*.test.mjs'],
          exclude: ['**/node_modules/**', '**/dist/**'],
          testTimeout: 30_000,
        },
      },
      {
        test: {
          name: 'product',
          environment: 'node',
          include: [
            'product/_test-support/**/*.test.mjs',
            'product/capabilities/**/test/**/*.test.mjs',
            'product/components/**/test/unit/**/*.test.mjs',
          ],
          exclude: ['product/*/test/browser/**'],
          testTimeout: 30_000,
        },
      },
    ],
    coverage: { reportsDirectory: 'coverage' },
  },
});
