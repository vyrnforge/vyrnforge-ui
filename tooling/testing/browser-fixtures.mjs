import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { frameworkPortNames } from '../package-model.mjs';

function moduleSpecifier(root, fixturePath) {
  const relative = path.relative(root, fixturePath).replaceAll(path.sep, '/');
  return `./${relative}`;
}

function page({ title, heading, stylesheet, body, script = '' }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="./${stylesheet}"><title>${title}</title></head><body><main><h1>${heading}</h1>${body}</main>${script}</body></html>`;
}

export async function bundleClient({ root, outDir, component, port, contents }) {
  // A shared fixture module may declare stories for every port. esbuild resolves
  // import expressions before tree shaking unused story exports; scoped CI only
  // builds the selected public port. Defer sibling resolution until we can
  // distinguish dead story code from an actual forbidden cross-port dependency.
  const siblings = frameworkPortNames.filter((name) => name !== port).map((name) => '@vyrnforge/' + name);
  const result = await build({
    stdin: {
      resolveDir: root,
      sourcefile: `${port}-${component}-fixture-client.mjs`,
      contents,
    },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    external: siblings,
    metafile: true,
    write: false,
    outfile: path.join(outDir, `${port}.js`),
  });
  for (const output of Object.values(result.metafile.outputs)) {
    for (const dependency of output.imports) {
      if (dependency.external && siblings.some((name) => dependency.path === name || dependency.path.startsWith(name + '/'))) {
        throw new Error(`The ${port} browser fixture for ${component} retains an unsupported sibling import: ${dependency.path}`);
      }
    }
  }
  for (const output of result.outputFiles) await writeFile(output.path, output.contents);
}

function storyExport(module, exportName, fixturePath, port) {
  const story = module[exportName];
  if (typeof story !== 'function') {
    throw new Error(`${fixturePath} must export function ${exportName}() for the ${port} browser fixture.`);
  }
  return story;
}

export async function prepareStyles({
  root, outDir, component,
  styles = ['styles/tokens.css', 'components/' + component + '/' + component + '.css'],
}) {
  const stylesheet = `${component}.css`;
  // Resolve imports relative to the projected Web package, including private family styles.
  // Concatenating CSS would put component @imports after rules, making them invalid.
  await build({
    stdin: {
      resolveDir: path.join(root, 'packages/web/dist'),
      sourcefile: `${component}-fixture.css`,
      loader: 'css',
      contents: styles.map((file) => '@import "./' + file + '";').join('\n'),
    },
    bundle: true,
    outfile: path.join(outDir, stylesheet),
  });
  return stylesheet;
}

async function prepareWeb({ outDir, definition, stylesheet, config }) {
  await writeFile(
    path.join(outDir, 'web.html'),
    page({
      title: definition.title,
      heading: definition.heading,
      stylesheet,
      body: config.body,
      script: config.script ? `<script>${config.script}</script>` : '',
    }),
  );
}

async function prepareReact({ root, outDir, definition, stylesheet, config, fixtureModule, fixturePath }) {
  const createStory = storyExport(fixtureModule, config.story, fixturePath, 'react');
  const { renderToString } = await import('react-dom/server');
  const markup = renderToString(await createStory({ client: false }));
  const rootId = config.rootId ?? 'react-root';
  await writeFile(
    path.join(outDir, 'react.html'),
    page({
      title: definition.title,
      heading: definition.heading,
      stylesheet,
      body: `<div id="${rootId}">${markup}</div>`,
      script: '<script type="module" src="./react.js"></script>',
    }),
  );
  const specifier = moduleSpecifier(root, fixturePath);
  await bundleClient({
    root,
    outDir,
    component: definition.component,
    port: 'react',
    contents: `import {hydrateRoot} from 'react-dom/client';import {${config.story} as createStory} from ${JSON.stringify(specifier)};(async()=>{hydrateRoot(document.querySelector(${JSON.stringify(`#${rootId}`)}),await createStory({client:true}));})();`,
  });
}

async function prepareVue({ root, outDir, definition, stylesheet, config, fixtureModule, fixturePath }) {
  const createStory = storyExport(fixtureModule, config.story, fixturePath, 'vue');
  const { renderToString } = await import('@vue/server-renderer');
  const markup = await renderToString(await createStory({ client: false }));
  const rootId = config.rootId ?? 'vue-root';
  await writeFile(
    path.join(outDir, 'vue.html'),
    page({
      title: definition.title,
      heading: definition.heading,
      stylesheet,
      body: `<div id="${rootId}">${markup}</div>`,
      script: '<script type="module" src="./vue.js"></script>',
    }),
  );
  const specifier = moduleSpecifier(root, fixturePath);
  await bundleClient({
    root,
    outDir,
    component: definition.component,
    port: 'vue',
    contents: `import {${config.story} as createStory} from ${JSON.stringify(specifier)};(async()=>{const app=await createStory({client:true});app.mount(${JSON.stringify(`#${rootId}`)});})();`,
  });
}

function angularDocument({ selector, stylesheet, title }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="./${stylesheet}"><title>${title}</title></head><body><${selector}></${selector}></body></html>`;
}

async function prepareAngular({ root, outDir, definition, stylesheet, config, fixtureModule, fixturePath }) {
  await import('@angular/compiler');
  const { provideZonelessChangeDetection } = await import('@angular/core');
  const {
    bootstrapApplication,
    provideClientHydration,
    withNoIncrementalHydration,
  } = await import('@angular/platform-browser');
  const { provideServerRendering, renderApplication } = await import('@angular/platform-server');
  const createStory = storyExport(fixtureModule, config.story, fixturePath, 'angular');
  const RootComponent = await createStory({ client: false });
  const providers = [
    provideServerRendering(),
    provideZonelessChangeDetection(),
    provideClientHydration(withNoIncrementalHydration()),
  ];
  const html = await renderApplication(
    (context) => bootstrapApplication(RootComponent, { providers }, context),
    { document: angularDocument({ selector: config.selector, stylesheet, title: definition.title }) },
  );
  if (!/\sngh=/.test(html)) {
    throw new Error(`Angular SSR fixture ${definition.component} did not emit hydration annotations.`);
  }
  await writeFile(
    path.join(outDir, 'angular.html'),
    html.replace('</body>', '<script type="module" src="./angular.js"></script></body>'),
  );
  const specifier = moduleSpecifier(root, fixturePath);
  await bundleClient({
    root,
    outDir,
    component: definition.component,
    port: 'angular',
    contents: `import '@angular/compiler';import{provideZonelessChangeDetection}from'@angular/core';import{bootstrapApplication,provideClientHydration,withNoIncrementalHydration}from'@angular/platform-browser';import{${config.story} as createStory}from${JSON.stringify(specifier)};(async()=>{const host=document.querySelector(${JSON.stringify(config.selector)});const serverNode=host?.firstElementChild;const serverControl=host?.querySelector('input,button,textarea,select,a[href]');if(!serverNode)throw new Error('Angular SSR fixture has no rendered root child');const RootComponent=await createStory({client:true});await bootstrapApplication(RootComponent,{providers:[provideZonelessChangeDetection(),provideClientHydration(withNoIncrementalHydration())]});if(host.firstElementChild!==serverNode||(serverControl&&!host.contains(serverControl)))throw new Error('Angular hydration replaced server-rendered nodes');document.documentElement.dataset.vfAngularHydrated='true';})();`,
  });
}

async function prepareElements({ root, outDir, definition, stylesheet, config, fixtureModule, fixturePath }) {
  const createStory = storyExport(fixtureModule, config.story, fixturePath, 'elements');
  const story = await createStory({ client: false });
  await writeFile(
    path.join(outDir, 'elements.html'),
    page({
      title: definition.title,
      heading: definition.heading,
      stylesheet,
      body: story.body,
      script: '<script type="module" src="./elements.js"></script>',
    }),
  );
  const specifier = moduleSpecifier(root, fixturePath);
  await bundleClient({
    root,
    outDir,
    component: definition.component,
    port: 'elements',
    contents: `import{${config.story} as createStory}from${JSON.stringify(specifier)};(async()=>{const story=await createStory({client:true});await story.activate?.();})();`,
  });
}

const preparers = {
  web: prepareWeb,
  react: prepareReact,
  vue: prepareVue,
  angular: prepareAngular,
  elements: prepareElements,
};

export function validateBrowserFixtureModule({ fixturePath, fixtureModule, component }) {
  const definition = fixtureModule.browserFixture;
  if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
    throw new Error(`${fixturePath} must export a browserFixture definition.`);
  }
  if (!definition.component || (component && definition.component !== component)) {
    throw new Error(`${fixturePath} must declare browserFixture.component as ${component ?? 'its product owner'}.`);
  }

  if (definition.dependencies !== undefined) {
    const dependencies = definition.dependencies;
    if (!dependencies || typeof dependencies !== 'object' || Array.isArray(dependencies)) {
      throw new Error(`${fixturePath} browserFixture.dependencies must be a port-to-owner-list object.`);
    }
    for (const [port, owners] of Object.entries(dependencies)) {
      if (!preparers[port] || !Array.isArray(owners) ||
          owners.some((id) => typeof id !== 'string' || !id.trim() || id === definition.component) ||
          new Set(owners).size !== owners.length) {
        throw new Error(`${fixturePath} has invalid browserFixture.dependencies for ${port}.`);
      }
    }
  }

  if (definition.includeFoundation !== undefined && typeof definition.includeFoundation !== 'boolean') {
    throw new Error(`${fixturePath} browserFixture.includeFoundation must be a boolean.`);
  }

  if (definition.prepare !== undefined) {
    if (typeof definition.prepare !== 'function') {
      throw new Error(`${fixturePath} browserFixture.prepare must be a function when provided.`);
    }
    return definition;
  }

  if (!definition.title || !definition.heading || !definition.ports || typeof definition.ports !== 'object' || Array.isArray(definition.ports)) {
    throw new Error(`${fixturePath} has an incomplete browserFixture definition.`);
  }
  for (const [port, config] of Object.entries(definition.ports)) {
    if (!preparers[port]) throw new Error(`${fixturePath} declares unsupported browser fixture port: ${port}.`);
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error(`${fixturePath} browserFixture.ports.${port} must be an object.`);
    }
  }
  return definition;
}

export async function prepareBrowserFixture({ root, fixturePath, fixtureModule, port, component }) {
  const definition = validateBrowserFixtureModule({ fixturePath, fixtureModule, component });
  if (definition.prepare) {
    const prepared = await definition.prepare({ root, fixturePath, port });
    return prepared !== false;
  }

  const config = definition.ports[port];
  if (!config) return false;
  const prepare = preparers[port];
  if (!prepare) throw new Error(`Unsupported browser fixture port: ${port}`);

  const outDir = path.join(root, 'dist/browser-fixtures/components', definition.component);
  await mkdir(outDir, { recursive: true });
  const stylesheet = await prepareStyles({
    root, outDir, component: definition.component,
    ...(definition.includeFoundation ? { styles: ['styles/foundation.css', 'components/' + definition.component + '/' + definition.component + '.css'] } : {}),
  });
  await prepare({ root, outDir, definition, stylesheet, config, fixtureModule, fixturePath });
  return true;
}

export async function loadBrowserFixtureModule(fixturePath) {
  return import(pathToFileURL(fixturePath).href);
}
