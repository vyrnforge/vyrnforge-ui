import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import ts from 'typescript';
import { compileFrameworkDocumentation } from '../../build-support/framework-documentation.mjs';
import { reactConsumerBlocks, reactConsumerSections } from '../../react-content-policy.mjs';

function reactExampleFiles() {
  const root = fileURLToPath(new URL('../../../../product/', import.meta.url));
  const files = readdirSync(root, { recursive: true }).filter(name => /(?:^|[\\/])examples[\\/].*[\\/]react\.tsx$/.test(name));
  expect(files.length).toBeGreaterThan(0);
  return { root, files };
}

describe('React framework-locked consumer guidance', () => {
  it('keeps shared semantics and styling while excluding Native Web HTML examples', () => {
    const blocks = [
      { type: 'paragraph', text: 'Behavior remains shared.' },
      { type: 'code', language: 'html', text: '<div data-vf-motion="fade">Native</div>' },
      { type: 'code', language: 'tsx', text: '<Motion effect="fade">React</Motion>' },
      { type: 'code', language: 'css', text: '.custom { --vf-motion-duration-enter: 420ms; }' },
    ];
    expect(reactConsumerBlocks(blocks)).toEqual([blocks[0], blocks[2], blocks[3]]);
  });

  it('keeps shared sections but removes explicitly Native Web usage sections', () => {
    const guide = { sections: [
      { heading: 'Reusable entrance effects', blocks: [] },
      { heading: 'Native Web usage', blocks: [] },
      { heading: 'Native Web customization', blocks: [] },
      { heading: 'Accessibility', blocks: [] },
    ] };
    expect(reactConsumerSections(guide).map(({ heading }) => heading))
      .toEqual(['Reusable entrance effects', 'Accessibility']);
  });
});

it('authored React examples use typed public tokens instead of literal Web variable names', () => {
  const { root, files } = reactExampleFiles();
  const violations = files.filter(name => /--vf-[a-z0-9-]+/.test(readFileSync(path.join(root, name), 'utf8')));
  expect(violations).toEqual([]);
});

it('React-specific component and pattern guides use named tokens instead of literal Web variable names', () => {
  const root = fileURLToPath(new URL('../../../../product/', import.meta.url));
  const files = readdirSync(root, { recursive: true }).filter(name => /(?:^|[\\/])react[\\/]docs[\\/].*\.md$/.test(name));
  expect(files.length).toBeGreaterThan(0);
  const violations = files.filter(name => /--vf-[a-z0-9-]+/.test(readFileSync(path.join(root, name), 'utf8')));
  expect(violations).toEqual([]);
});

it('React documentation uses public text, link, code and pressed controls in audited renderers', () => {
  const files = ['src/react/features/reference/ReferenceContent.tsx','src/react/features/reference/UsageGuides.tsx','src/react/features/reference/GuideLayout.tsx','src/react/features/reference/ApiGuides.tsx', 'src/react/features/theme-studio/ThemeBuilder.tsx',
    'src/react/features/theme-studio/ThemeStudioPreview.tsx', 'src/react/features/theme-studio/ThemeStudioSamples.tsx', 'src/react/features/theme-studio/ThemeStudioControls.tsx',
    'src/react/features/developer-studio/recipes/index.ts'];
  const recipes = 'src/react/features/developer-studio/recipes';
  files.push(...readdirSync('apps/docs/' + recipes).filter(name => name.endsWith('.mjs')).map(name => recipes + '/' + name));
  for (const file of files) {
    const source = readFileSync('apps/docs/' + file, 'utf8');
    // Native structure and raw SVG/decorative swatches remain intentional.
    // Verify authored React calls, not the resulting native HTML.
    expect(source, file).not.toMatch(/\bh\(\s*['"](?:p|h[1-6]|a|button|code|pre|input|textarea|select|img)['"]\s*,/);
  }
  for (const file of [
    'product/components/interactive-controls/input/examples/profile-edit/react.tsx',
    'product/components/composite-widgets/compound-fields/text-field/examples/form/react.tsx',
  ]) {
    expect(readFileSync(file, 'utf8'), file).not.toMatch(/<(?:p|h[1-6]|a|button|input|textarea|select|div)\b/);
  }
});



it('authored React examples use public controls and links', () => {
  const { root, files } = reactExampleFiles();
  const disallowed = new Set(['a', 'button', 'input', 'textarea', 'select', 'img']);
  const violations = [];
  for (const name of files) {
    const file = path.join(root, name);
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = node => {
      if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          ts.isIdentifier(node.tagName) && disallowed.has(node.tagName.text)) {
        const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
        violations.push({ file: name, line, tag: node.tagName.text });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(violations, 'Use public VyrnForge controls and links in consumer examples').toEqual([]);
});

it('typed Studio UI uses public components instead of raw interactive markup', () => {
  const root = 'apps/docs/src/react/features/developer-studio';
  const files = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.tsx'));
  expect(files.length).toBeGreaterThan(8);
  for (const file of files) {
    const source = readFileSync(path.join(root, file), 'utf8');
    expect(source, file).not.toMatch(/<(?:p|h[1-6]|a|button|code|pre|input|textarea|select|img)\b/);
    expect(source, file).not.toMatch(/\bcreateElement\s*\(/);
  }
});

it('audited guide examples use public components for text, layout and controls', () => {
  const model = compileFrameworkDocumentation('react');
  // Preserve the existing guide-policy scope. The compiler supplies source
  // directly, so this does not require a built site or a browser.
  const componentIds = ['button', 'toggle-button', 'toggle-group', 'split-button', 'layout',
    'divider', 'icon', 'image', 'avatar', 'text', 'code', 'kbd'];
  const owners = componentIds.map(id => model.componentCatalog.find(unit => unit.id === id));
  owners.push(model.patternCatalog.find(unit => unit.id === 'button-group'));
  expect(owners.every(Boolean)).toBe(true);
  for (const owner of owners) {
    if (['button', 'toggle-button', 'toggle-group', 'button-group', 'split-button'].includes(owner.id)) {
      expect(owner.examples).toEqual([]);
      expect(owner.studio.configuration.presets).toEqual([]);
      continue;
    }
    expect(owner.examples.length, owner.id).toBeGreaterThan(0);
    for (const example of owner.examples) {
      // Native semantic structure and SVG artwork are still intentional.
      expect(example.source, example.sourcePath)
        .not.toMatch(/<(?:p|div|span|button|input|h[1-6]|strong)\b/);
    }
  }
});

it('migrated React features are authored in typed JSX with no retired presentation modules', () => {
  const docs = 'apps/docs/';
  const root = docs + 'src/react';
  const retired = ['react-reference.mjs','react-theme-builder.mjs','react-theme-authoring.mjs','theme-studio-model.mjs','react-theme-studio.mjs','react-playground-adapters.mjs','react-studio-recipes.mjs','react-customization.mjs','react-utility-content.mjs','react-icon-explorer.mjs','react-overlay-utility.mjs','react-hydrate.mjs','react-motion-utility.mjs'];
  expect(readdirSync(docs).filter(name => retired.includes(name))).toEqual([]);
  for (const dir of ['app','features/customization','features/utilities/components','features/utilities/overlay','features/utilities/motion','features/icons','features/theme-studio','features/reference']) {
    const files = readdirSync(root + '/' + dir).filter(name => name.endsWith('.tsx'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(root + '/' + dir + '/' + file, 'utf8');
      expect(source,file).not.toMatch(/\bcreateElement\s*\(|@ts-nocheck/);
      expect(source,file).not.toMatch(/<(?:a|button|input|textarea|select|img)\b/);
    }
  }
});

it('Switch, Slider, Tabs and SideNav recipes retire legacy executable modules', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  const files = readdirSync(root);
  expect(files).not.toContain('switch.mjs');
  expect(files).not.toContain('slider.mjs');
  expect(files).not.toContain('tabs.mjs');
  expect(files).not.toContain('side-nav.mjs');
  expect(files).toContain('SwitchPlayground.tsx');
  expect(files).toContain('SliderPlayground.tsx');
  expect(files).toContain('TabsPlayground.tsx');
  expect(files).toContain('SideNavPlayground.tsx');
  const barrel = readFileSync(root + 'index.ts', 'utf8');
  expect(barrel).toContain("'./SwitchPlayground.tsx'");
  expect(barrel).toContain("'./SliderPlayground.tsx'");
  expect(barrel).toContain("'./TabsPlayground.tsx'");
  expect(barrel).toContain("'./SideNavPlayground.tsx'");
});

it('feedback, numeric and choice recipes use typed executable modules', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  const files = readdirSync(root);
  const barrel = readFileSync(root + 'index.ts', 'utf8');
  for (const [legacy, current] of [['feedback.mjs','FeedbackPlaygrounds.tsx'], ['numeric.mjs','NumericPlaygrounds.tsx'], ['choices.mjs','ChoicePlaygrounds.tsx']]) {
    expect(files).not.toContain(legacy);
    expect(files).toContain(current);
    expect(barrel).toContain("'./" + current + "'");
  }
});

it('button and field recipes use typed executable modules', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  const files = readdirSync(root);
  const barrel = readFileSync(root + 'index.ts', 'utf8');
  for (const retired of ['button.mjs', 'ButtonPlaygrounds.tsx', 'TogglePlayground.tsx']) {
    expect(files).not.toContain(retired);
    expect(barrel).not.toContain(retired);
  }
  expect(files).not.toContain('fields.mjs');
  expect(files).toContain('FieldPlaygrounds.tsx');
  expect(barrel).toContain("'./FieldPlaygrounds.tsx'");
});

it('identity recipes retire their legacy executable module', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  expect(readdirSync(root)).not.toContain('identity.mjs');
  expect(readdirSync(root)).toContain('IdentityPlaygrounds.tsx');
  expect(readFileSync(root + 'index.ts', 'utf8')).toContain("'./IdentityPlaygrounds.tsx'");
});

it('modal and toast recipes retire their legacy executable module', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  expect(readdirSync(root)).not.toContain('dialogs.mjs');
  expect(readdirSync(root)).toContain('DialogPlaygrounds.tsx');
  expect(readFileSync(root + 'index.ts', 'utf8')).toContain("'./DialogPlaygrounds.tsx'");
});

it('primitive and toggle-group recipes retire their legacy executable module', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  expect(readdirSync(root)).not.toContain('primitives.mjs');
  expect(readdirSync(root)).toContain('PrimitivePlaygrounds.tsx');
  expect(readFileSync(root + 'index.ts', 'utf8')).toContain("'./PrimitivePlaygrounds.tsx'");
});

it('collection selection recipes retire their legacy executable module', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  expect(readdirSync(root)).not.toContain('selection.mjs');
  expect(readdirSync(root)).toContain('SelectionPlaygrounds.tsx');
  expect(readFileSync(root + 'index.ts', 'utf8')).toContain("'./SelectionPlaygrounds.tsx'");
});

it('all live Studio recipes are typed modules', () => {
  const root = 'apps/docs/src/react/features/developer-studio/recipes/';
  const files = readdirSync(root);
  expect(files.filter(file => file.endsWith('.mjs'))).toEqual([]);
  expect(files).toContain('helpers.tsx');
  expect(files).toContain('AdditionalChoicePlaygrounds.tsx');
  expect(files).toContain('AdditionalFieldSurfacePlaygrounds.tsx');
});
