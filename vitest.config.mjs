import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { packageIds } from './tooling/policy.mjs';

const packageProjects = packageIds
  .filter((name) => {
    const project = JSON.parse(readFileSync(new URL(`./packages/${name}/project.json`, import.meta.url), 'utf8'));
    return Boolean(project.targets?.test);
  })
  .map((name) => ({
    test: {
      name,
      environment: 'node',
      setupFiles: name === 'angular' ? ['packages/angular/test/setup.mjs'] : [],
      include: [
        `packages/${name}/test/**/*.test.mjs`,
        ...(name === 'icons' ? ['product/catalogs/**/test/**/*.test.mjs'] : []),
      ],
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
          include: ['tooling/testing/**/*.test.mjs'],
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
            'product/foundations/**/test/**/*.test.mjs',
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
