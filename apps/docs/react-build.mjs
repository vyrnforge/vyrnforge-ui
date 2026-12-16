import { verifyReactDocumentationArtifacts } from './verify-artifacts.mjs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { compileFrameworkDocumentation, parseMarkdownDocument, projectGenericGuideRoutes, projectRenderedDocumentationCatalog } from '../../tooling/docs/framework-documentation.mjs';
import { discoverProductGraph } from '../../tooling/product/discover-product-graph.mjs';
import { projectComponentInsights } from './component-insights.mjs';
import { readDocumentationMeasurements } from './public-build-insights.mjs';
import { projectStudioApi } from '../../tooling/docs/studio-api-reference.mjs';
import { compileNativeDocumentation } from '../../tooling/docs/native-documentation.mjs';
import { documentationShellStyleSpecifiers, resolvePublicWebStyleAsset } from '../../tooling/docs/public-shell-styles.mjs';
import { registerReactSource } from './build-support/register-react-source.mjs';
import { reactConsumerSections, reactConsumerBlocks } from './react-content-policy.mjs';
import { visibleGuideSections } from './guide-presentation.mjs';
import { reviewUnits, compactWorkspaceUnits } from './src/react/features/developer-studio/review-admission.mjs';

const sourceHook = registerReactSource();
const { hasStudioRecipe } = await import('./src/react/features/developer-studio/recipe-registry.ts');
const { ReactReferencePage } = await import('./src/react/app/DocumentationPage.tsx');
// All static presentation imports are loaded. Keep the hook scoped to the build,
// including any future lazy server-side source imports.
process.once('exit', () => sourceHook.deregister());

const root = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
const outRoot = path.join(root, 'dist/docs');
const channel = process.env.VYRNFORGE_DOCS_CHANNEL || 'next';
const reactRoot = path.join(outRoot, channel, 'react');
const productGraph = discoverProductGraph(root);
const {measurements:publicMeasurements,origins:measurementOrigins} = await readDocumentationMeasurements(root,productGraph);
const reactModel = compileFrameworkDocumentation('react', root);
const webModel = compileFrameworkDocumentation('native-web', root);
const nativeModel = compileNativeDocumentation(root);
const overlayGuide = parseMarkdownDocument(await readFile(path.join(root, 'documentation/utilities/overlay.md'), 'utf8'));
const motionGuide = parseMarkdownDocument(await readFile(path.join(root, 'documentation/utilities/motion.md'), 'utf8'));
const motionTokenNames = ['--vf-control-motion-duration', '--vf-motion-duration-enter', '--vf-motion-easing-standard',
  '--vf-motion-duration-loading-spin', '--vf-motion-duration-loading-shimmer', '--vf-motion-easing-loading'];
const motionTokenCSS = await readFile(path.join(root, 'packages/web/src/styles/tokens.css'), 'utf8');
for (const name of motionTokenNames) {
  if (!motionTokenCSS.includes(name + ':')) throw new Error('Motion utility references missing public runtime token: ' + name);
}
const motionComponentIds = ['button', 'switch', 'disclosure', 'tabs', 'toast'];
for (const id of motionComponentIds) {
  if (!reactModel.componentCatalog.find((entry) => entry.id === id)?.apiAvailable) {
    throw new Error('Motion utility requires real public React component: ' + id);
  }
}
const motionStyles = motionComponentIds.filter((id) => id !== 'button').map((id) =>
  resolvePublicWebStyleAsset(webModel.packageManifest, '@vyrnforge/web/styles/' + id + '.css').assetPath);
const overlayComponentIds = ['popover', 'tooltip', 'preview-card', 'dialog', 'alert-dialog', 'drawer'];
for (const id of overlayComponentIds) {
  if (!reactModel.componentCatalog.find((entry) => entry.id === id)?.apiAvailable ||
      !webModel.packageManifest.exports?.['./styles/' + id + '.css']) {
    throw new Error('Overlay utility requires a real public React component and canonical Web CSS: ' + id);
  }
}
const overlayStyles = ['popover', 'tooltip', 'preview-card', 'dialog', 'drawer'].map((id) =>
  resolvePublicWebStyleAsset(webModel.packageManifest, '@vyrnforge/web/styles/' + id + '.css').assetPath);
const button = reactModel.componentCatalog.find((entry) => entry.id === 'button');
if (!button?.showcaseAvailable || !button.apiAvailable || !button.frameworkContent) {
  throw new Error('React documentation pilot requires real public Button API, shared and React-authored content');
}
const buttonExamples = button.examples.slice().sort((a, b) => a.id.localeCompare(b.id));
const basicExample = buttonExamples.find((entry) => entry.id === 'button/basic');
if (buttonExamples.length !== 8 ||
    !buttonExamples.every((entry) => entry.sourcePath.endsWith('/react.tsx') &&
      entry.source.includes("'@vyrnforge/react/button'"))) {
  throw new Error('React Button guide needs eight standalone product-owned runnable examples');
}
if (!basicExample?.sourcePath.endsWith('/react.tsx')) {
  throw new Error('React documentation requires the checked-in executable Button example');
}
const toggle = reactModel.componentCatalog.find((entry) => entry.id === 'toggle-button');
const toggleExamples = toggle?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!toggle?.showcaseAvailable || !toggle.apiAvailable || !toggle.sharedContent ||
    !toggle.frameworkContent || toggleExamples.length !== 7 ||
    !toggle.publicEntrypoints.includes('@vyrnforge/react/toggle-button') ||
    !webModel.packageManifest.exports?.['./styles/toggle-button.css'] ||
    toggleExamples[0]?.id !== 'toggle-button/basic' ||
    !toggleExamples.every((entry) => entry.sourcePath.endsWith('/react.tsx') &&
      entry.source.includes("'@vyrnforge/react/toggle-button'")))
  throw new Error('React ToggleButton needs public API, canonical CSS and runnable source');

const toggleGroup = reactModel.componentCatalog.find((entry) => entry.id === 'toggle-group');
if (!toggleGroup?.showcaseAvailable || !toggleGroup.apiAvailable || !toggleGroup.frameworkContent ||
    toggleGroup.examples.length !== 4 || !toggleGroup.publicEntrypoints.includes('@vyrnforge/react/toggle-group')) {
  throw new Error('React ToggleGroup requires its real public API and four product-owned examples');
}
const toggleGroupSourcePath = path.join(root, path.dirname(path.dirname(toggleGroup.frameworkSourcePath)), 'index.ts');
const toggleGroupSource = await readFile(toggleGroupSourcePath, 'utf8');
const groupRootStart = toggleGroupSource.indexOf('export interface ToggleGroupSingleProps');
const groupRootEnd = toggleGroupSource.indexOf('function normalize(', groupRootStart);
const groupItemStart = toggleGroupSource.indexOf('export interface ToggleGroupItemProps');
const groupItemEnd = toggleGroupSource.indexOf('export const ToggleGroupItem', groupItemStart);
if ([groupRootStart, groupRootEnd, groupItemStart, groupItemEnd].some((index) => index < 0)) {
  throw new Error('React ToggleGroup public props are missing');
}
const toggleGroupTypes = toggleGroupSource.slice(groupRootStart, groupRootEnd).trim() + '\n\n' +
  toggleGroupSource.slice(groupItemStart, groupItemEnd).trim();

const buttonGroup = reactModel.patternCatalog.find((entry) => entry.id === 'button-group');
if (!buttonGroup?.showcaseAvailable || !buttonGroup.guideOnly || buttonGroup.apiAvailable ||
    buttonGroup.examples.length !== 6) throw new Error('Button Group requires a guide-only pattern with six real examples');

const selectionIds = ['checkbox', 'radio', 'switch', 'slider', 'rating', 'checkbox-group', 'radio-group'];
const selection = Object.fromEntries(await Promise.all(selectionIds.map(async (id) => {
  const group = id.endsWith('-group');
  const owner = (group ? reactModel.patternCatalog : reactModel.componentCatalog).find(entry => entry.id === id);
  if (!owner?.showcaseAvailable || !owner.sharedContent || !owner.examples.length ||
      (group ? !owner.guideOnly || owner.apiAvailable : !owner.apiAvailable || !owner.frameworkContent))
    throw new Error('Missing native selection documentation contract for ' + id);
  const publicSource = group ? null : await readFile(path.join(root,
    path.dirname(path.dirname(owner.frameworkSourcePath)), 'index.ts'), 'utf8');
  const publicTypes = group ? null : id === 'rating' ? publicSource.match(/export interface RatingProps[\s\S]*?\n}/)?.[0].trim() : publicSource.match(/export (?:interface|type) (?:Checkbox|Radio|Switch|Slider)Props[\s\S]*?(?=\nexport const)/)?.[0].trim();
  if (!group && !publicTypes) throw new Error('Missing public selection props for ' + id);
  return [id, { ...owner, publicTypes }];
})));

const togglePublicSourcePath = path.join(root,
  path.dirname(path.dirname(toggle.frameworkSourcePath)), 'index.ts');
const togglePublicSource = await readFile(togglePublicSourcePath, 'utf8');
const toggleTypeStart = togglePublicSource.indexOf('export interface ToggleButtonProps');
const toggleTypeEnd = togglePublicSource.indexOf('export const ToggleButton', toggleTypeStart);
if (toggleTypeStart < 0 || toggleTypeEnd < 0 ||
    !togglePublicSource.includes('forwardRef<HTMLButtonElement, ToggleButtonProps>'))
  throw new Error('React ToggleButton public contract changed');
const publicToggleTypes = togglePublicSource.slice(toggleTypeStart, toggleTypeEnd).trim();

const layout = reactModel.componentCatalog.find((entry) => entry.id === 'layout');
// Extend the existing bounded React pilot from real Product Graph owners.
const typographyIds = ['text', 'code', 'kbd'];
const typography = Object.fromEntries(await Promise.all(typographyIds.map(async (id) => {
  const owner = reactModel.componentCatalog.find((entry) => entry.id === id);
  const examples = owner?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
  const basic = examples.find((example) => example.id === id + '/basic');
  if (!owner?.showcaseAvailable || !owner.apiAvailable || !owner.sharedContent ||
      !owner.frameworkContent || !basic?.sourcePath.endsWith('/react.tsx') ||
      !examples.every((example) => example.sourcePath.endsWith('/react.tsx') &&
        example.source.includes("'@vyrnforge/react/" + id + "'")) ||
      !owner.publicEntrypoints.includes('@vyrnforge/react/' + id) ||
      !webModel.packageManifest.exports?.['./styles/' + id + '.css']) {
    throw new Error('React Typography guide needs real ' + id + ' source, CSS and authored React example');
  }
  const publicSourcePath = path.join(
    path.dirname(path.dirname(owner.frameworkSourcePath)), 'index.ts');
  const publicSource = await readFile(path.join(root, publicSourcePath), 'utf8');
  if (!publicSource.includes('export ')) {
    throw new Error('React Typography ' + id + ' has no public TypeScript source');
  }
  return [id, {
    id, title: owner.title, sharedContent: owner.sharedContent,
    frameworkContent: owner.frameworkContent, standardReferences: owner.standardReferences,
    publicEntrypoints: owner.publicEntrypoints, showcaseRoute: owner.showcaseRoute,
    apiRoute: owner.apiRoute, sharedSourcePath: owner.sharedSourcePath,
    frameworkSourcePath: owner.frameworkSourcePath, publicSourcePath,
    publicSource, example: basic, examples,
  }];
})));
const layoutStylesheet = '@vyrnforge/web/styles/layout.css';
if (!layout?.apiAvailable || layout.guideOnly ||
    !layout.publicEntrypoints.includes('@vyrnforge/react/layout') ||
    !webModel.packageManifest.exports?.['./styles/layout.css'] ||
    !layout.sharedContent || !layout.frameworkContent || layout.examples.length !== 7) {
  throw new Error('React Layout guide requires real Flow/AutoGrid React exports, their shared stylesheet, and seven checked-in React examples');
}
const layoutPublicSource = await readFile(
  path.join(root, path.dirname(path.dirname(layout.frameworkSourcePath)), 'index.ts'), 'utf8');
const layoutTypesStart = layoutPublicSource.indexOf('export type LayoutElement');
const layoutTypesEnd = layoutPublicSource.indexOf('// Mirrors VyrnForge Text', layoutTypesStart);
if (layoutTypesStart < 0 || layoutTypesEnd < 0 ||
    !layoutPublicSource.includes('export const Flow = FlowImpl') ||
    !layoutPublicSource.includes('export const AutoGrid = AutoGridImpl')) {
  throw new Error('React Layout type contract changed; review the generated reference');
}
const floatTypesStart = layoutPublicSource.indexOf('export type FloatPlacement');
const floatTypesEnd = layoutPublicSource.indexOf('/** CSS-only placement', floatTypesStart);
if (floatTypesStart < 0 || floatTypesEnd < 0) throw new Error('React Float public types are missing');
const publicLayoutTypes = layoutPublicSource.slice(layoutTypesStart, layoutTypesEnd).trim() + '\n\n' +
  layoutPublicSource.slice(floatTypesStart, floatTypesEnd).trim();
const layoutExamples = layout.examples.sort((a, b) => a.id.localeCompare(b.id));
const layoutSlugs = layoutExamples.map((example) => example.id.split('/')[1]);
if (new Set(layoutSlugs).size !== 7 || !layoutSlugs.includes('basic')) {
  throw new Error('React Layout examples must have seven unique product-owned example ids');
}

// Verify reference types against the product-owned public React source, not a hand-maintained API table.
const reactButtonTypePath = path.join(root, path.dirname(path.dirname(button.frameworkSourcePath)), 'index.ts');
const reactButtonAuthoredSource = await readFile(reactButtonTypePath, 'utf8');
// The Button family owns these shared public type declarations. Follow the
// Product Graph's private source facet; retain the same public API specimen.
const buttonSharedRoot = productGraph.components.find(owner => owner.unitId === 'button').facets.shared;
const buttonTypeExport = "export type { ButtonVariant, ButtonSize } from './property-types.js';";
if (!buttonSharedRoot || !reactButtonAuthoredSource.includes(buttonTypeExport)) throw new Error('Missing Button shared type projection');
const buttonSharedTypes = await readFile(path.join(root, buttonSharedRoot, 'property-types.ts'), 'utf8');
const reactButtonSource = reactButtonAuthoredSource.replace(buttonTypeExport, buttonSharedTypes.trim());
const publicTypesStart = reactButtonSource.indexOf('export type ButtonVariant');
const publicTypesEnd = reactButtonSource.indexOf('export const Button =', publicTypesStart);
if (publicTypesStart < 0 || publicTypesEnd < 0 ||
  !reactButtonSource.slice(publicTypesStart, publicTypesEnd).includes('interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>') ||
  !reactButtonSource.includes('forwardRef<HTMLButtonElement, ButtonProps>')) {
  throw new Error('React Button type contract changed; review the public documentation reference');
}
const fabTypesStart = reactButtonSource.indexOf('export type FabShape');
const fabTypesEnd = reactButtonSource.indexOf('export const Fab =', fabTypesStart);
if (fabTypesStart < 0 || fabTypesEnd < 0) throw new Error('React FAB public contract changed');
const publicButtonTypes = reactButtonSource.slice(publicTypesStart, publicTypesEnd).trim() + '\n\n' + reactButtonSource.slice(fabTypesStart, fabTypesEnd).trim();
// Product Graph-derived Icon surface: no second catalog or parallel semantic contract.
const icon = reactModel.componentCatalog.find((entry) => entry.id === 'icon');
const iconExamples = icon?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!icon?.showcaseAvailable || !icon.apiAvailable ||
    !icon.sharedContent || !icon.frameworkContent ||
    !icon.publicEntrypoints.includes('@vyrnforge/react/icon') ||
    !webModel.packageManifest.exports?.['./styles/icon.css'] ||
    !iconExamples.some((example) => example.id === 'icon/basic') ||
    iconExamples.length !== 8 ||
    !iconExamples.every((example) => example.sourcePath.endsWith('/react.tsx') &&
      (example.id === 'icon/inline-svg'
        ? example.source.includes("'@vyrnforge/web/styles/icon.css'")
        : example.id === 'icon/svg-wrapper'
          ? example.source.includes("'@vyrnforge/react'") &&
            example.source.includes('createSvgIcon')
          : example.source.includes("'@vyrnforge/react/icon'")))) {
  throw new Error('React Icon documentation requires public renderer, shared CSS, adaptation and eight owned examples');
}
const iconPublicSourcePath = path.join(root,
  path.dirname(path.dirname(icon.frameworkSourcePath)), 'index.ts');
const iconPublicSource = await readFile(iconPublicSourcePath, 'utf8');
const iconTypeStart = iconPublicSource.indexOf('export type { IconDefinition');
const iconTypeEnd = iconPublicSource.indexOf('export const Icon =', iconTypeStart);
if (iconTypeStart < 0 || iconTypeEnd < 0 ||
    !iconPublicSource.includes('export interface IconProps extends') ||
    !iconPublicSource.includes('forwardRef<SVGSVGElement, IconProps>') ||
    !iconPublicSource.includes('export interface SvgIconProps extends') ||
    !iconPublicSource.includes('forwardRef<SVGSVGElement, SvgIconProps>') ||
    !iconPublicSource.includes('export function createSvgIcon(content: ReactNode): ForwardRefExoticComponent<')) {
  throw new Error('React Icon public type contract changed; review the Icon API reference');
}
const createSvgIconStart = iconPublicSource.indexOf('export function createSvgIcon(');
const createSvgIconSignatureEnd = iconPublicSource.indexOf('> {', createSvgIconStart);
if (createSvgIconSignatureEnd < 0) {
  throw new Error('React createSvgIcon signature changed; review the public Icon API');
}
const publicIconTypes = iconPublicSource.slice(iconTypeStart, iconTypeEnd).trim() +
  '\n\n' + iconPublicSource.slice(createSvgIconStart, createSvgIconSignatureEnd + 1).trim() + ';';
// List owns rich semantic rows; Listbox owns collection selection.
const list = reactModel.componentCatalog.find((entry) => entry.id === 'list');
const listExamples = list?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!list?.showcaseAvailable || !list.apiAvailable || !list.sharedContent ||
    !list.frameworkContent || listExamples.length !== 8 ||
    !list.publicEntrypoints.includes('@vyrnforge/react/list') ||
    !webModel.packageManifest.exports?.['./styles/list.css'] ||
    !['list/rich', 'list/markers', 'list/actions', 'list/gutters', 'list/density',
      'list/nested', 'list/grouped', 'list/interactive'].every((id) =>
      listExamples.some((example) => example.id === id)) ||
    !listExamples.every((example) =>
      example.sourcePath.endsWith('/react.tsx') &&
      example.source.includes("'@vyrnforge/react/list'") &&
      example.source.includes("'@vyrnforge/web/styles/list.css'"))) {
  throw new Error('React List needs public source, canonical Web CSS, and eight runnable examples');
}
const listPublicSourcePath = path.join(root,
  path.dirname(path.dirname(list.frameworkSourcePath)), 'index.ts');
const listPublicSource = await readFile(listPublicSourcePath, 'utf8');
const listTypeStart = listPublicSource.indexOf('export type ListElement');
const listTypeEnd = listPublicSource.indexOf('/** React List:', listTypeStart);
if (listTypeStart < 0 || listTypeEnd < 0 ||
    !listPublicSource.includes('forwardRef<HTMLLIElement, ListItemProps>')) {
  throw new Error('React List public contract changed: review the API');
}
const publicListTypes = listPublicSource.slice(listTypeStart, listTypeEnd).trim();

// Badge is an anchored indicator; Chip and TagGroup remain independent products.
const badge = reactModel.componentCatalog.find((entry) => entry.id === 'badge');
const badgeExamples = badge?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!badge?.showcaseAvailable || !badge.apiAvailable || !badge.sharedContent ||
    !badge.frameworkContent || badgeExamples.length !== 5 ||
    !badge.publicEntrypoints.includes('@vyrnforge/react/badge') ||
    !webModel.packageManifest.exports?.['./styles/badge.css'] ||
    !['badge/basic', 'badge/dot', 'badge/positioning', 'badge/variants', 'badge/visibility']
      .every((id) => badgeExamples.some((example) => example.id === id)) ||
    !badgeExamples.every((example) =>
      example.sourcePath.endsWith('/react.tsx') &&
      example.source.includes("'@vyrnforge/react/badge'") &&
      example.source.includes("'@vyrnforge/web/styles/badge.css'") &&
      example.source.includes("import { Button } from '@vyrnforge/react/button';") &&
      example.source.includes("import { Flow } from '@vyrnforge/react/layout';") &&
      example.source.includes("'@vyrnforge/web/styles/button.css'") &&
      example.source.includes("'@vyrnforge/web/styles/layout.css'") &&
      !/<(?:button|div|span)(?:\s|>)/u.test(example.source))) {
  throw new Error('React Badge requires five public-component compositions (Badge, Button, Flow), shared CSS and source-backed examples');
}
const badgePublicSourcePath = path.join(root,
  path.dirname(path.dirname(badge.frameworkSourcePath)), 'index.ts');
const badgePublicSource = await readFile(badgePublicSourcePath, 'utf8');
const badgeTypeStart = badgePublicSource.indexOf('export type BadgeTone');
const badgeTypeEnd = badgePublicSource.indexOf('/** Anchored count/dot indicator', badgeTypeStart);
if (badgeTypeStart < 0 || badgeTypeEnd < 0 ||
    !badgePublicSource.includes('forwardRef<HTMLSpanElement, BadgeProps>')) {
  throw new Error('React Badge public type contract changed; review the API');
}
const publicBadgeTypes = badgePublicSource.slice(badgeTypeStart, badgeTypeEnd).trim();

// Compatibility-only manifest groupings. These no longer admit routes or
// decide whether a product can have a Studio or focused documentation.
const feedbackIds = ['status-indicator', 'alert', 'dialog', 'alert-dialog', 'drawer', 'toast', 'tooltip', 'skeleton', 'progress'];
const fieldIds = ['input', 'textarea', 'text-field', 'number-field', 'native-select', 'select', 'combobox'];
const navigationIds = ['side-nav', 'pagination', 'app-shell', 'tabs', 'menu', 'menubar', 'context-menu'];
const feedbackPatternIds = ['banner', 'empty-state', 'inline-feedback', 'feedback-composition'];
const specializedGuideUnits = new Set([
  'component:button', 'pattern:button-group', 'component:toggle-button', 'component:toggle-group',
  'component:layout', 'component:icon', 'component:image', 'component:list',
  'component:badge', 'component:chip', 'component:avatar', 'component:divider',
  ...typographyIds.map(id => 'component:' + id),
  ...selectionIds.map(id => (id.endsWith('-group') ? 'pattern:' : 'component:') + id),
]);
function publicStylesheetFor(id) {
  return webModel.packageManifest.exports?.['./styles/' + id + '.css']
    ? '@vyrnforge/web/styles/' + id + '.css' : null;
}
async function loadGuideOwner(unit) {
  const key = unit.kind + ':' + unit.id;
  if (!unit.sharedContent || !unit.examples.length) throw new Error('Missing executable React guide: ' + key);
  const owner = productGraph.units.find(entry => entry.id === key);
  let publicTypes;
  if (unit.apiAvailable) {
    const source = owner?.surfaces.react?.authoringPaths?.[0];
    if (!source || !unit.publicEntrypoints.length) throw new Error('Missing React API source: ' + key);
    publicTypes = await readFile(path.join(root, source, 'index.ts'), 'utf8');
  }
  let examples = unit.examples;
  let recipeInput;
  // Specialized examples supply real checked-in recipe input rather than
  // duplicate rendered implementations or fabricated component previews.
  if (unit.id === 'app-shell') {
    examples = await Promise.all(examples.filter(example =>
      ['app-shell/basic', 'app-shell/adaptive-workspace'].includes(example.id)).map(async example =>
        example.id === 'app-shell/adaptive-workspace' ? { ...example,
          source: (await readFile(path.join(root, path.dirname(example.sourcePath), 'workspace.tsx'), 'utf8')) + "\n// In your browser entrypoint import '@vyrnforge/web/styles.css' and the companion example.css.\n",
          styleSource: await readFile(path.join(root, path.dirname(example.sourcePath), 'example.css'), 'utf8') } : example));
    if (examples.length !== 2) throw new Error('Missing basic or adaptive AppShell example');
    recipeInput = examples.find(example => example.id === 'app-shell/adaptive-workspace');
  }
  if (unit.id === 'pagination') {
    recipeInput = await readFile(path.join(root, path.dirname(examples[0].sourcePath), 'pagination-demo.tsx'), 'utf8');
    examples = examples.map(example => ({ ...example, source: recipeInput }));
  }
  return { ...unit, examples, recipeInput, publicStylesheet: publicStylesheetFor(unit.id), publicTypes };
}
const genericGuideUnits = await Promise.all(reactModel.showcasePages
  .filter(unit => !specializedGuideUnits.has(unit.kind + ':' + unit.id))
  .map(loadGuideOwner));
const genericGuideRoutes = projectGenericGuideRoutes(reactModel, genericGuideUnits.map(unit => unit.kind + ':' + unit.id));
const genericGuideById = new Map(genericGuideUnits.map(unit => [unit.kind + ':' + unit.id, unit]));
const compatibilityUnits = (kind, ids) => ids.map(id => {
  const owner = genericGuideById.get(kind + ':' + id);
  if (!owner) throw new Error('Missing legacy manifest topic: ' + kind + ':' + id);
  return owner;
});
const fieldUnits = compatibilityUnits('component', fieldIds);
const feedbackUnits = compatibilityUnits('component', feedbackIds);
const navigationUnits = compatibilityUnits('component', navigationIds);
const feedbackPatterns = compatibilityUnits('pattern', feedbackPatternIds);
const backdrop = genericGuideById.get('component:backdrop');
const loading = genericGuideById.get('pattern:loading');
if (!backdrop?.apiAvailable || !loading?.apiAvailable ||
    backdrop.examples.length !== 1 || !['loading/basic', 'loading/collection'].every(id => loading.examples.some(example => example.id === id)) ||
    !loading.publicEntrypoints.includes('@vyrnforge/react/loading') || !loading.publicStylesheet) {
  throw new Error('Backdrop and Loading require their real public examples and APIs');
}
const compatibilityOwners = new Set([...fieldUnits, ...feedbackUnits, ...navigationUnits, ...feedbackPatterns, backdrop, loading]);
const additionalUnits = genericGuideUnits.filter(unit => !compatibilityOwners.has(unit));

const chip = reactModel.componentCatalog.find((entry) => entry.id === 'chip');
const chipExamples = chip?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!chip?.showcaseAvailable || !chip.apiAvailable || !chip.sharedContent ||
    !chip.frameworkContent || chipExamples.length !== 14 ||
    !chip.publicEntrypoints.includes('@vyrnforge/react/chip') ||
    !webModel.packageManifest.exports?.['./styles/chip.css']) {
  throw new Error('React Chip requires its public product graph, canonical styling and fourteen focused examples');
}
const chipPublicSourcePath = path.join(root,
  path.dirname(path.dirname(chip.frameworkSourcePath)), 'index.ts');
const chipPublicSource = await readFile(chipPublicSourcePath, 'utf8');
const chipTypeStart = chipPublicSource.indexOf('export type ChipTone');
const chipTypeEnd = chipPublicSource.indexOf('/** Chip composes', chipTypeStart);
if (chipTypeStart < 0 || chipTypeEnd < 0) throw new Error('Review Chip public types');
const publicChipTypes = chipPublicSource.slice(chipTypeStart, chipTypeEnd).trim();

// Avatar is a composition capability distinct from Image and AvatarFallback candidates.
const avatar = reactModel.componentCatalog.find((entry) => entry.id === 'avatar');
const avatarExamples = avatar?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!avatar?.showcaseAvailable || !avatar.apiAvailable ||
    !avatar.sharedContent || !avatar.frameworkContent ||
    !avatar.publicEntrypoints.includes('@vyrnforge/react/avatar') ||
    !webModel.packageManifest.exports?.['./styles/avatar.css'] ||
    avatarExamples.length !== 10 ||
    !['avatar/initials', 'avatar/image', 'avatar/fallback', 'avatar/decorative',
      'avatar/icon', 'avatar/shapes', 'avatar/sizing', 'avatar/group', 'avatar/total', 'avatar/spacing']
      .every((id) => avatarExamples.some((example) => example.id === id)) ||
    !avatarExamples.every((example) => example.sourcePath.endsWith('/react.tsx') &&
      example.source.includes("'@vyrnforge/react/avatar'") &&
      example.source.includes("'@vyrnforge/web/styles/avatar.css'"))) {
  throw new Error('React Avatar requires a public native-backed component, shared CSS and ten runnable examples');
}
const avatarPublicSourcePath = path.join(root,
  path.dirname(path.dirname(avatar.frameworkSourcePath)), 'index.ts');
const avatarPublicSource = await readFile(avatarPublicSourcePath, 'utf8');
const avatarTypeStart = avatarPublicSource.indexOf('export type AvatarSize');
const avatarTypeEnd = avatarPublicSource.indexOf('/** Deterministic convenience,', avatarTypeStart);
if (avatarTypeStart < 0 || avatarTypeEnd < 0 ||
    !avatarPublicSource.includes('forwardRef<HTMLSpanElement, AvatarProps>') ||
    !avatarPublicSource.includes('forwardRef<HTMLUListElement, AvatarGroupProps>') ||
    !avatarPublicSource.includes('useState<string | undefined>')) {
  throw new Error('React Avatar source changed: review public API types and error fallback contract');
}
const publicAvatarTypes = avatarPublicSource.slice(avatarTypeStart, avatarTypeEnd).trim();

// Preserve Image's native HTML semantics and canonical Web CSS.
const image = reactModel.componentCatalog.find((entry) => entry.id === 'image');
const imageExamples = image?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!image?.showcaseAvailable || !image.apiAvailable ||
    !image.sharedContent || !image.frameworkContent ||
    !image.publicEntrypoints.includes('@vyrnforge/react/image') ||
    !webModel.packageManifest.exports?.['./styles/image.css'] ||
    imageExamples.length !== 4 ||
    !imageExamples.some((example) => example.id === 'image/basic') ||
    !imageExamples.every((example) => example.sourcePath.endsWith('/react.tsx') &&
      example.source.includes("'@vyrnforge/react/image'") &&
      example.source.includes("'@vyrnforge/web/styles/image.css'"))) {
  throw new Error('React Image requires a public component, canonical Web CSS and four owned examples');
}
const imagePublicSourcePath = path.join(root,
  path.dirname(path.dirname(image.frameworkSourcePath)), 'index.ts');
const imagePublicSource = await readFile(imagePublicSourcePath, 'utf8');
const imageTypeStart = imagePublicSource.indexOf('export type ImageProps');
const imageTypeEnd = imagePublicSource.indexOf('export const Image =', imageTypeStart);
if (imageTypeStart < 0 || imageTypeEnd < 0 ||
    !imagePublicSource.includes('forwardRef<HTMLImageElement, ImageProps>')) {
  throw new Error('React Image public type contract changed; review its API reference');
}
const publicImageTypes = imagePublicSource.slice(imageTypeStart, imageTypeEnd).trim();
// A distinct, nonsemantic visual Divider; the retired Separator API stays absent.
const divider = reactModel.componentCatalog.find((entry) => entry.id === 'divider');
const dividerExamples = divider?.examples.slice().sort((a, b) => a.id.localeCompare(b.id)) ?? [];
if (!divider?.showcaseAvailable || !divider.apiAvailable ||
    !divider.sharedContent || !divider.frameworkContent ||
    !divider.publicEntrypoints.includes('@vyrnforge/react/divider') ||
    !webModel.packageManifest.exports?.['./styles/divider.css'] ||
    dividerExamples.length !== 5 ||
    !dividerExamples.some((example) => example.id === 'divider/basic') ||
    !dividerExamples.some((example) => example.id === 'divider/vertical') ||
    !dividerExamples.some((example) => example.id === 'divider/labeled-horizontal') ||
    !dividerExamples.some((example) => example.id === 'divider/labeled-vertical') ||
    !dividerExamples.some((example) => example.id === 'divider/text-direction') ||
    !dividerExamples.every((example) => example.sourcePath.endsWith('/react.tsx') &&
      example.source.includes("'@vyrnforge/react/divider'") &&
      example.source.includes("'@vyrnforge/web/styles/divider.css'"))) {
  throw new Error('React Divider requires plain, labeled and text-direction examples with shared CSS');
}
const dividerPublicSourcePath = path.join(root,
  path.dirname(path.dirname(divider.frameworkSourcePath)), 'index.ts');
const dividerPublicSource = await readFile(dividerPublicSourcePath, 'utf8');
const dividerTypeStart = dividerPublicSource.indexOf('export type DividerOrientation');
const dividerTypeEnd = dividerPublicSource.indexOf('export const Divider =', dividerTypeStart);
if (dividerTypeStart < 0 || dividerTypeEnd < 0 ||
    !dividerPublicSource.includes('forwardRef<HTMLSpanElement, DividerProps>')) {
  throw new Error('React Divider source does not match the expected native span public contract');
}
const publicDividerTypes = dividerPublicSource.slice(dividerTypeStart, dividerTypeEnd).trim();

const shellStyles = documentationShellStyleSpecifiers.map((specifier) =>
  resolvePublicWebStyleAsset(webModel.packageManifest, specifier).assetPath);
// Playground CSS belongs to React guide pages only. Bundle relative public CSS imports
// so an iframe or Native Web inline theme clone never resolves them against a document URL.
const playgroundRoutes = new Set(reactModel.studioPages.filter(page =>
  hasStudioRecipe(page.current.unit) || page.family?.members.some(member => hasStudioRecipe(member.unit)))
  .map(page => page.route));
const playgroundStyles = [...new Set([...additionalUnits.filter(unit => unit.publicStylesheet).map(unit => unit.id),'image','toggle-group','checkbox', 'radio', 'switch', 'slider', 'rating', 'tooltip', 'avatar', 'badge', 'chip', 'toggle-button', 'icon', 'divider', 'list', 'loading', 'backdrop', 'segmented-control', 'disclosure', 'tabs', 'menu', 'menubar', 'context-menu', 'pagination', 'popover', ...fieldIds, ...feedbackIds,
  ...reactModel.studioPages.filter(page => hasStudioRecipe(page.current.unit)).map(page => page.current.unit.split(':')[1])
    .filter(id => publicStylesheetFor(id) && !documentationShellStyleSpecifiers.includes(publicStylesheetFor(id)))])];
const playgroundStyleAsset = '/assets/react-playground.css';
// The Color studio alone needs these public controls; other docs pages do not
// pay for unrelated component styles or invent docs-specific component skins.
const themeStudioStyles = [
  '@vyrnforge/web/styles/file-input.css',
  '@vyrnforge/web/styles/color-picker.css',
  '@vyrnforge/web/styles/textarea.css',
  '@vyrnforge/web/styles/text-field.css',
  '@vyrnforge/web/styles/number-field.css',
  '@vyrnforge/web/styles/select.css',
  '@vyrnforge/web/styles/combobox.css',
  '@vyrnforge/web/styles/native-select.css',
  '@vyrnforge/web/styles/skeleton.css',
  '@vyrnforge/web/styles/loading.css',
  '@vyrnforge/web/styles/radio.css',
  '@vyrnforge/web/styles/alert.css',
  '@vyrnforge/web/styles/progress.css',
  '@vyrnforge/web/styles/tooltip.css',
  '@vyrnforge/web/styles/segmented-control.css',
  '@vyrnforge/web/styles/checkbox.css',
  '@vyrnforge/web/styles/switch.css',
  '@vyrnforge/web/styles/slider.css',
  '@vyrnforge/web/styles/rating.css',
  '@vyrnforge/web/styles/toggle-button.css',
].map((specifier) =>
  resolvePublicWebStyleAsset(webModel.packageManifest, specifier).assetPath);

const iconExplorerStyles = ['@vyrnforge/web/styles/icon.css'].map((specifier) =>
  resolvePublicWebStyleAsset(webModel.packageManifest, specifier).assetPath);

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function directory(route) {
  return (channel + '/react/' + route).replace(/\/$/, '');
}
function relative(from, to, isDirectory = false) {
  const target = to.replace(/^\/+|\/+$/g, '');
  const result = path.posix.relative(from, target) || '.';
  return isDirectory ? (result === '.' ? './' : result + '/') : result;
}
function linksFor(route, guideRoute = route) {
  const dir = directory(route);
  const react = channel + '/react/';
  const native = channel + '/native-web/';
  const family = reactModel.componentFamilies.find(entry => entry.members.some(member => member.route === guideRoute));
  const focusedStudio = learningPages.some(page => page.route === route) ? null : reactModel.studioPages.find(entry => entry.route === guideRoute);
  // Compact families share the compiler-owned canonical specimen projection
  // on every admitted focused guide; retain the route's own current specimen.
  const compactFamily = focusedStudio && family && compactWorkspaceUnits.has(focusedStudio.current.unit) &&
    family.members.filter(member => member.pageKind === 'showcase').every(member => compactWorkspaceUnits.has(member.unit));
  const canonicalStudio = compactFamily
    ? reactModel.studioPages.find(entry => entry.current.unit === family.canonical) : null;
  const studio = focusedStudio && canonicalStudio?.family
    ? { ...focusedStudio, family: canonicalStudio.family } : focusedStudio;
  const insightsFor = candidate => {
    if (candidate?.kind !== 'component') return null;
    const data = projectComponentInsights(productGraph,publicMeasurements,'component:'+candidate.id,'react',candidate.examples.length,measurementOrigins);
    return data ? {...data,libraryHref:relative(dir,channel+'/insights/',true)} : null;
  };
  const bindSpecimen = model => {
    const owner = genericGuideById.get(model.unit);
    const compact = compactWorkspaceUnits.has(studio.current.unit) && compactWorkspaceUnits.has(model.unit);
    const catalogOwner = compact ? reactModel.publicCatalog.find(unit => unit.kind + ':' + unit.id === model.unit) : null;
    // Reuse the same catalog/API-source projection for the capability and its direct references.
    const referenceFor = candidate => {
      const key = candidate.kind + ':' + candidate.id;
      const publicTypes = key === 'component:button' ? publicButtonTypes :
        key === 'component:toggle-button' ? publicToggleTypes :
        key === 'component:toggle-group' ? toggleGroupTypes :
        key === 'component:layout' ? publicLayoutTypes :
        key === 'component:icon' ? publicIconTypes :
        key === 'component:image' ? publicImageTypes :
        key === 'component:avatar' ? publicAvatarTypes :
        key === 'component:badge' ? publicBadgeTypes :
        key === 'component:chip' ? publicChipTypes :
        typography[candidate.id]?.publicSource ?? selection[candidate.id]?.publicTypes ?? genericGuideById.get(key)?.publicTypes;
      const publicSource = key === 'component:button' ? reactButtonSource :
        key === 'component:toggle-button' ? togglePublicSource :
        key === 'component:toggle-group' ? toggleGroupSource :
        key === 'component:layout' ? layoutPublicSource :
        key === 'component:icon' ? iconPublicSource :
        key === 'component:image' ? imagePublicSource :
        key === 'component:avatar' ? avatarPublicSource :
        key === 'component:badge' ? badgePublicSource :
        key === 'component:chip' ? chipPublicSource : publicTypes;
      return {
        entrypoints: candidate.publicEntrypoints,
        publicTypes: candidate.apiAvailable ? publicTypes : undefined,
        apiRows: candidate.apiAvailable && publicSource ? projectStudioApi(publicSource) : [],
        apiHref: candidate.apiRoute && renderedRoutes.has(candidate.apiRoute) ? relative(dir, react + candidate.apiRoute, true) : null,
        stylesheet: publicStylesheetFor(candidate.id),
        learningHref: learningByUnit.has(key) ? relative(dir, react + learningByUnit.get(key).route, true) : null,
        standards: candidate.standardReferences,
      };
    };
    let reference;
    if (catalogOwner) {
      reference = referenceFor(catalogOwner);
      reference.insights = insightsFor(catalogOwner);
      // The compact component's authored references stay discoverable without rendering a second article.
      if (catalogOwner.kind === 'component' && (catalogOwner.gallery || genericGuideById.has(model.unit) || selection[catalogOwner.id] || ['button','toggle-button','toggle-group','split-button','slider','dialog','combobox','chip','tag-group','image','avatar'].includes(catalogOwner.id))) {
        const sections = [catalogOwner.sharedContent, catalogOwner.frameworkContent].filter(Boolean)
          .flatMap(guide => reactConsumerSections(guide).map(section => ({ ...section, blocks: reactConsumerBlocks(section.blocks) })))
          .filter(section => section.blocks.length && !/^(Playground|Interactive studio|Framework boundary|Native Web)$/i.test(section.heading));
        // Generic guides used to render the framework introduction in Get started.
        // Retain it in the same setup reference when the article is retired.
        const frameworkIntro = catalogOwner.frameworkContent?.intro;
        if ((['button','text','toggle-button','toggle-group','split-button','slider','dialog','combobox'].includes(catalogOwner.id) || genericGuideById.has(model.unit) || selection[catalogOwner.id]) && frameworkIntro?.length) {
          const blocks = reactConsumerBlocks(frameworkIntro);
          if (blocks.length) sections.unshift({ heading: 'React setup', blocks });
        }
        const unique = new Map();
        for (const section of sections) {
          const existing = unique.get(section.heading);
          unique.set(section.heading, existing ? {...existing, blocks:[...existing.blocks,...section.blocks]} : section);
        }
        reference.guidance = [...unique.values()];
        reference.examples = catalogOwner.examples.map(example => {
          const route = exampleRouteFor(catalogOwner, example);
          if (['button','text','toggle-button','toggle-group','split-button','slider','dialog','combobox'].includes(catalogOwner.id) && !writtenExampleRoutes.has(route)) {
            throw new Error(catalogOwner.id + ' Studio references an unpublished example: ' + route);
          }
          return {id:example.id,title:example.title,href:relative(dir, react + route, true)};
        });
      }
      const composition = catalogOwner.kind === 'pattern' && !catalogOwner.apiAvailable && catalogOwner.sharedContent;
      // Checked-in examples are actual direct consumers, not a manually maintained
      // dependency registry. Component references use existing Product Graph edges.
      const imports = new Set(composition ? catalogOwner.examples.flatMap(example =>
        [...example.source.matchAll(/(?:from\s+|import\s*)['"](@vyrnforge\/react\/[^'"]+)['"]/g)].map(match => match[1])) : []);
      const targets = new Set((catalogOwner.componentRelations ?? []).map(relation => relation.target));
      const related = reactModel.publicCatalog.filter(candidate => candidate !== catalogOwner && candidate.apiAvailable &&
        (targets.has(candidate.id) || candidate.publicEntrypoints.some(entry => imports.has(entry))))
        .map(candidate => ({ unit: candidate.kind + ':' + candidate.id, title: candidate.title, reference: referenceFor(candidate) }));
      if (related.length) reference.related = related;
      if (composition) {
        if (selection[catalogOwner.id] || catalogOwner.id === 'button-group') reference.examples = catalogOwner.examples.map(example => {
          const route=exampleRouteFor(catalogOwner,example);
          if (catalogOwner.id==='button-group' && !writtenExampleRoutes.has(route)) throw new Error('Button Group references an unpublished example: '+route);
          return {id:example.id,title:example.title,href:relative(dir,react+route,true)};
        });
        const text = JSON.stringify(composition);
        reference.composition = { intro: composition.intro, sections: composition.sections,
          hooks: [...new Set(text.match(/data-vf-[a-z0-9-]+/g) ?? [])] };
      }
    }
    return { ...model, href: relative(dir, react + model.route, true),
      recipeInput: owner?.recipeInput, reference,
      examples: model.examples.map(example => ({ ...example, href: relative(dir, react + 'examples/' + example.id + '/', true) })) };
  };
  const topicLink = topic => ({ ...topic, href: relative(dir, react + topic.route, true) });
  return {
    channel,
    reactPackage: {
      name: reactModel.packageManifest.name, version: reactModel.packageManifest.version,
      private: reactModel.packageManifest.private === true,
      reactPeer: reactModel.packageManifest.peerDependencies?.react ?? 'Not declared',
      reactDomPeer: reactModel.packageManifest.peerDependencies?.['react-dom'] ?? 'Not declared',
    },
    catalogIndex: { components: relative(dir, react + 'components/', true), patterns: relative(dir, react + 'patterns/', true),
      componentApi: relative(dir, react + 'api/components/', true), patternApi: relative(dir, react + 'api/patterns/', true) },
    catalog: {
      groups: renderedCatalog.groups.map(group => ({ ...group, items: group.items.map(topicLink) })),
      api: renderedCatalog.api.map(topicLink),
    },
    familyDiscovery: reactModel.componentFamilies.flatMap(family => {
      const members = family.members.filter(member => renderedRoutes.has(member.route)).map(member => ({ ...member, href: relative(dir, react + member.route, true) }));
      const canonical = members.find(member => member.unit === family.canonical);
      return canonical ? [{ canonical, children: members.filter(member => member.unit !== family.canonical) }] : [];
    }),
    componentFamilyId: family?.id ?? null,
    componentFamilyLabel: family?.label ?? null,
    componentFamily: family?.members
      .filter(member => renderedRoutes.has(member.route))
      .map(member => ({ ...member, href: relative(dir, react + member.route, true), current: member.route === guideRoute })) ?? [],
    studioPage: studio ? { ...studio, current: bindSpecimen(studio.current),
      family: studio.family ? { ...studio.family, members: studio.family.members.filter(member => renderedRoutes.has(member.route)).map(bindSpecimen) } : null } : null,
    learningHref: learningByGuideRoute.has(guideRoute) && route === guideRoute ? relative(dir, react + learningByGuideRoute.get(guideRoute).route, true) : null,
    studioReview: studioReviewPages.map(page => ({ unit: page.unit, title: page.componentTitle,
      href: relative(dir, react + page.route, true), guideHref: relative(dir, react + page.guideRoute, true),
      apiHref: page.apiRoute && renderedRoutes.has(page.apiRoute) ? relative(dir, react + page.apiRoute, true) : null })),
    componentInsights: insightsFor(reactModel.publicCatalog.find(unit => unit.showcaseRoute === route)),
    measurements: reactModel.publicCatalog.find(unit => unit.showcaseRoute === guideRoute)?.measurements ?? null,
    componentRelations: reactModel.publicCatalog.find(unit => unit.showcaseRoute === guideRoute)?.componentRelations ?? null,
    componentRelationLinks: Object.fromEntries(reactModel.publicCatalog.flatMap(unit => {
      const target = unit.showcaseAvailable && renderedRoutes.has(unit.showcaseRoute) ? unit.showcaseRoute :
        unit.apiAvailable && renderedRoutes.has(unit.apiRoute) ? unit.apiRoute : null;
      if (target) return [[unit.kind+':'+unit.id, relative(dir, react+target, true)]];
      const owner = productGraph.units.find(candidate => candidate.id === unit.kind+':'+unit.id);
      const source = owner?.surfaces?.react?.authoringPaths?.[0] ?? owner?.facets?.root;
      return source ? [[unit.kind+':'+unit.id, 'https://github.com/vyrnforge/vyrnforge-ui/tree/main/'+source]] : [];
    })),
    home: relative(dir, react, true),
    insights: relative(dir, channel + '/insights/', true),
    tokens: relative(dir, react + 'foundations/tokens/', true),
    themes: relative(dir, react + 'foundations/themes/', true),
    color: relative(dir, react + 'foundations/color/', true),
    builder: relative(dir, react + 'foundations/theme-builder/', true),
    ...(route === 'foundations/theme-builder/' ? { themePropertyContracts: Object.fromEntries(reactModel.componentCatalog
      .filter(owner => owner.apiAvailable && owner.studio.themeProperties.roles.length)
      .map(owner => [owner.id, owner.studio.themeProperties])) } : {}),
    darkMode: relative(dir, react + 'foundations/dark-mode/', true),
    rtl: relative(dir, react + 'foundations/right-to-left/', true),
    styling: relative(dir, react + 'foundations/styling/', true),
    overlay: relative(dir, react + 'utilities/overlay/', true),
    motion: relative(dir, react + 'utilities/motion/', true),
    motionButton: relative(dir, react + 'components/button/', true),
    overlayComponentSource: Object.fromEntries(overlayComponentIds.map((id) => {
      const documented = reactModel.componentCatalog.find((entry) => entry.id === id);
      const owner = productGraph.components.find((entry) => entry.unitId === id);
      const authoringRoot = owner?.surfaces?.react?.authoringPaths?.[0];
      if (!documented?.apiAvailable || !authoringRoot) {
        throw new Error('Missing public React overlay implementation for ' + id);
      }
      return [id, 'https://github.com/vyrnforge/vyrnforge-ui/blob/main/' +
        path.posix.join(authoringRoot, 'index.ts')];
    })),
    self: relative(dir, react + route, true),
    guide: relative(dir, react + 'components/button/', true),
    toggle: {
      guide: relative(dir, react + toggle.showcaseRoute, true),
      api: relative(dir, react + toggle.apiRoute, true),
      example: relative(dir, react + 'examples/toggle-button/basic/', true),
      examples: Object.fromEntries(toggleExamples.map((entry) => [entry.id, relative(dir, react + 'examples/' + entry.id + '/', true)])),
    },
    toggleGroup: {
      guide: relative(dir, react + toggleGroup.showcaseRoute, true),
      api: relative(dir, react + toggleGroup.apiRoute, true),
      examples: Object.fromEntries(toggleGroup.examples.map((entry) => [entry.id, relative(dir, react + 'examples/' + entry.id + '/', true)])),
    },
    selection: Object.fromEntries(selectionIds.map(id => [id, {
      guide: relative(dir, react + selection[id].showcaseRoute, true),
      api: selection[id].apiRoute ? relative(dir, react + selection[id].apiRoute, true) : null,
      examples: Object.fromEntries(selection[id].examples.map(entry => [entry.id, relative(dir, react + 'examples/' + entry.id + '/', true)])),
    }])),
    buttonGroup: {
      guide: relative(dir, react + buttonGroup.showcaseRoute, true),
      examples: Object.fromEntries(buttonGroup.examples.map((entry) => [entry.id, relative(dir, react + 'examples/' + entry.id + '/', true)])),
    },
    api: relative(dir, react + 'api/components/button/', true),
    example: relative(dir, react + 'examples/button-basic/', true),
    buttonExamples: Object.fromEntries(buttonExamples.map((entry) => {
      const slug = entry.id.slice('button/'.length);
      return [slug, relative(dir, react + (slug === 'basic'
        ? 'examples/button-basic/' : 'examples/button/' + slug + '/'), true)];
    })),
    layout: relative(dir, react + layout.showcaseRoute, true),
    layoutApi: relative(dir, react + layout.apiRoute, true),
    layoutExampleBase: relative(dir, react + 'examples/layout/', true),
    icon: {
      library: relative(dir, react + 'icons/', true),
      guide: relative(dir, react + icon.showcaseRoute, true),
      api: relative(dir, react + icon.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/icon/', true),
    },
    image: {
      guide: relative(dir, react + image.showcaseRoute, true),
      api: relative(dir, react + image.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/image/', true),
    },
    list: {
      guide: relative(dir, react + list.showcaseRoute, true),
      api: relative(dir, react + list.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/list/', true),
    },
    ...Object.fromEntries(genericGuideUnits.map(unit => [unit.id, {
      guide: relative(dir, react + unit.showcaseRoute, true),
      api: unit.apiRoute ? relative(dir, react + unit.apiRoute, true) : null,
      exampleBase: relative(dir, react + 'examples/' + unit.id + '/', true),
    }])),
    chip: {
      guide: relative(dir, react + chip.showcaseRoute, true),
      api: relative(dir, react + chip.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/chip/', true),
    },
    badge: {
      guide: relative(dir, react + badge.showcaseRoute, true),
      api: relative(dir, react + badge.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/badge/', true),
    },
    avatar: {
      guide: relative(dir, react + avatar.showcaseRoute, true),
      api: relative(dir, react + avatar.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/avatar/', true),
    },
    divider: {
      guide: relative(dir, react + divider.showcaseRoute, true),
      api: relative(dir, react + divider.apiRoute, true),
      exampleBase: relative(dir, react + 'examples/divider/', true),
    },
    typography: Object.fromEntries(typographyIds.map((id) => [id, {
      guide: relative(dir, react + typography[id].showcaseRoute, true),
      api: relative(dir, react + typography[id].apiRoute, true),
      example: relative(dir, react + 'examples/typography/' + id + '/', true),
      examples: Object.fromEntries(typography[id].examples.map((example) => {
        const slug = example.id.slice(id.length + 1);
        return [slug, relative(dir, react + 'examples/typography/' + id +
          (slug === 'basic' ? '/' : '/' + slug + '/'), true)];
      })),
    }])),
    // The standalone React gallery has no Native Web gallery view. Route to
    // the Native Web gateway instead of constructing a nonexistent page.
    native: relative(dir, native + (nativeRoutes.has(guideRoute) ? guideRoute : nativeRoutes.has('api/' + guideRoute) ? 'api/' + guideRoute : ''), true),
  };
}
async function verifyStyles(dir, extra = [], { docsChrome = true } = {}) {
  for (const name of [...shellStyles, ...extra, ...(docsChrome ? ['/assets/docs.css'] : [])]) {
    const target = path.resolve(outRoot, dir, relative(dir, name));
    const info = await stat(target).catch(() => null);
    if (!info?.isFile()) throw new Error('React documentation stylesheet missing: ' + name);
  }
}
const writtenExampleRoutes = new Set();
async function writePage(route, page) {
  const dir = directory(route);
  const docsChrome = !route.startsWith('examples/');
  if (!docsChrome && page.includes('docs.css')) {
    throw new Error('Standalone React component examples must not depend on documentation CSS');
  }
  await verifyStyles(dir, docsChrome && route === 'icons/' ? iconExplorerStyles :
    docsChrome && route === 'foundations/theme-builder/' ? themeStudioStyles : [], { docsChrome });
  const pageRoot = path.join(outRoot, dir);
  await mkdir(pageRoot, { recursive: true });
  // Standalone examples keep their own document and native loading. A tiny
  // non-sensitive handshake lets a sandboxed parent recognize a load completed
  // before hydration; it is not a component-health or success signal.
  const readiness = '<script>if(window.parent!==window){window.addEventListener("message",event=>{if(event.source!==window.parent||event.data?.type!=="vf-docs-example-ready-query")return;const reply=()=>window.parent.postMessage({type:"vf-docs-example-ready"},"*");if(document.readyState==="complete")reply();else window.addEventListener("load",reply,{once:true})})}</script>';
  const html = docsChrome ? page : page.replace('</head>', readiness + '</head>');
  await writeFile(path.join(pageRoot, 'index.html'), html);
  if (!docsChrome) writtenExampleRoutes.add(route);
}
await mkdir(reactRoot, { recursive: true });
await mkdir(path.join(outRoot, 'assets'), { recursive: true });
await writeFile(path.join(outRoot, 'assets/react-reference-discovery.css'), await readFile(path.join(root, 'apps/docs/src/react/features/reference/reference-discovery.css')));
await writeFile(path.join(outRoot, 'assets/react-documentation-chrome.css'), await readFile(path.join(root, 'apps/docs/src/react/app/documentation-chrome.css')));

await build({
  stdin: { contents: playgroundStyles.map(id => '@import "@vyrnforge/web/styles/' + id + '.css";').join('\n'),
    resolveDir: root, loader: 'css', sourcefile: 'react-playground.css' },
  bundle: true, outfile: path.join(outRoot, 'assets/react-playground.css'), logLevel: 'silent',
});
await writeFile(path.join(outRoot, 'assets/react-app-shell-workspace.css'), genericGuideById.get('component:app-shell').recipeInput.styleSource);
await build({
  entryPoints: [path.join(root, 'apps/docs/src/react/app/hydrate.tsx')],
  bundle: true, platform: 'browser', format: 'esm', target: 'es2022', jsx: 'automatic',
  outfile: path.join(outRoot, 'assets/react-reference.js'), logLevel: 'silent',
});
const docsBuild = createHash('sha256').update(await readFile(path.join(outRoot, 'assets/react-reference.js'))).digest('hex');
await build({
  entryPoints: [path.join(root, basicExample.sourcePath)],
  bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
  jsx: 'automatic',
  outfile: path.join(outRoot, 'assets/react-button-basic.js'), logLevel: 'silent',
});
await build({
  entryPoints: [path.join(root, 'apps/docs/react-layout-examples.tsx')],
  bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
  jsx: 'automatic',
  outfile: path.join(outRoot, 'assets/react-layout-examples.js'), logLevel: 'silent',
});

// Each runnable example is discovered from its product-owned manifest and
// bundled directly from the checked-in React TSX. This presentation pattern
// serves later components without adding a second example registry.
for (const id of typographyIds) {
  const unit = typography[id];
  for (const example of unit.examples) {
    const slug = example.id.slice(id.length + 1);
    const asset = 'react-typography-' + id + (slug === 'basic' ? '' : '-' + slug);
    await build({
      entryPoints: [path.join(root, example.sourcePath)],
      bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
      jsx: 'automatic', logLevel: 'silent',
      outfile: path.join(outRoot, 'assets', asset + '.js'),
    });
    const cssFile = path.join(outRoot, 'assets', asset + '.css');
    if (!(await stat(cssFile).catch(() => null))?.isFile()) {
      throw new Error('React ' + example.id + ' must extract canonical browser CSS');
    }
    const route = 'examples/typography/' + id + (slug === 'basic' ? '/' : '/' + slug + '/');
    const dir = directory(route);
    const styles = shellStyles.map((file) =>
      '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
    const extracted = relative(dir, 'assets/' + asset + '.css');
    await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
      '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>React ' + escapeHtml(example.title) + ' example · VyrnForge</title>' +
      styles + '<link rel="stylesheet" href="' + escapeHtml(extracted) + '">' +
      '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
      '#root{min-width:0}</style>' +
      '</head><body><div id="root"></div><script src="' +
      escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
  }
}

// Compile the checked-in React icon TSX with its canonical extracted CSS.
for (const example of iconExamples) {
  const slug = example.id.slice('icon/'.length);
  const asset = 'react-icon-' + slug;
  await build({
    entryPoints: [path.join(root, example.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/icon/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

// Product Graph-owned Image TSX examples extract the shared Web stylesheet.
for (const example of imageExamples) {
  const slug = example.id.slice('image/'.length);
  const asset = 'react-image-' + slug;
  await build({
    entryPoints: [path.join(root, example.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/image/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

for (const example of listExamples) {
  const slug = example.id.slice('list/'.length);
  const asset = 'react-list-' + slug;
  await build({
    entryPoints: [path.join(root, example.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/list/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}


for (const example of [...genericGuideUnits.flatMap(unit => unit.examples), ...badgeExamples, ...chipExamples]) {
  const [component, slug] = example.id.split('/');
  const asset = 'react-' + component + '-' + slug;
  const additionalOwner = additionalUnits.find(unit => unit.id === component);
  await build({
    ...(['input', 'textarea'].includes(component) || (additionalOwner&&!example.source.includes('createRoot(')) ? { stdin: {
      contents: (additionalOwner?.publicStylesheet?'import '+JSON.stringify(additionalOwner.publicStylesheet)+'; ':'')+"import { createRoot } from 'react-dom/client'; import { createElement } from 'react'; import " +(additionalOwner&&/export\s+default\b/.test(example.source)?'Example':'{ Example }')+" from " +
        JSON.stringify('./' + path.relative(root, path.join(root, example.sourcePath))) + "; createRoot(document.querySelector('#root')).render(createElement(Example));",
      resolveDir: root, sourcefile: 'field-example.tsx', loader: 'tsx',
    } } : { entryPoints: [path.join(root, example.sourcePath)] }),
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  const hasExtractedCSS = Boolean((await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile());
  if (!hasExtractedCSS && (!additionalOwner || additionalOwner.publicStylesheet)) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/' + component + '/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + (hasExtractedCSS ? '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' : '') +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}' + (component === 'chip' && slug !== 'playground' ? 'body{box-sizing:border-box;min-height:100vh;display:grid;align-items:center}#root{width:100%}' : '') +
    (component === 'app-shell' && slug === 'adaptive-workspace' ? '@media(max-width:24rem){body{padding:0}}' : '') + '</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

// Preserve the previous standalone playground URL without shipping a second implementation.
const legacyChipPlayground = 'examples/chip/playground/';
const chipPlaygroundDestination = relative(directory(legacyChipPlayground), channel + '/react/' + chip.showcaseRoute, true) + '#react-chip-playground';
await writePage(legacyChipPlayground, '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<title>Chip playground · VyrnForge</title><meta http-equiv="refresh" content="0;url=' +
  escapeHtml(chipPlaygroundDestination) + '"></head><body><a href="' + escapeHtml(chipPlaygroundDestination) +
  '">Open the Chip playground</a></body></html>');

for (const example of avatarExamples) {
  const slug = example.id.slice('avatar/'.length);
  const asset = 'react-avatar-' + slug;
  await build({
    entryPoints: [path.join(root, example.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/avatar/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

for (const example of dividerExamples) {
  const slug = example.id.slice('divider/'.length);
  const asset = 'react-divider-' + slug;
  await build({
    entryPoints: [path.join(root, example.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + example.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/divider/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(example.title) + ' · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}</style></head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

const exampleDir = directory('examples/button-basic/');
const exampleStyles = shellStyles.map((asset) =>
  '  <link rel="stylesheet" href="' + escapeHtml(relative(exampleDir, asset)) + '">').join('\n');
await writePage('examples/button-basic/', '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>React Button example · VyrnForge</title>\n' + exampleStyles +
  '\n<style>body{margin:0;padding:1rem;min-width:0}</style>' +
  '</head><body><div id="root"></div><script src="' +
  escapeHtml(relative(exampleDir, 'assets/react-button-basic.js')) + '"></script></body></html>');

// Keep the original Button basic route, then bundle remaining checked-in
// examples through the same public React entrypoint and extracted Web CSS.
for (const entry of buttonExamples.filter((example) => example.id !== 'button/basic')) {
  const slug = entry.id.slice('button/'.length);
  const asset = 'react-button-' + slug;
  await build({
    entryPoints: [path.join(root, entry.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile()) {
    throw new Error('React ' + entry.id + ' must extract canonical browser CSS');
  }
  const route = 'examples/button/' + slug + '/';
  const dir = directory(route);
  const styles = shellStyles.map((file) =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('\n');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(entry.title) + ' example · VyrnForge</title>' +
    styles + '<link rel="stylesheet" href="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}' +
    '#root{min-width:0}input{max-width:100%;box-sizing:border-box}</style>' +
    '</head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

// One checked-in React example component per iframe; the application adapter
// composes the product-owned examples without adding public React layout wrappers.
for (const slug of layoutSlugs) {
  const exampleRoute = 'examples/layout/' + slug + '/';
  const demoDir = directory(exampleRoute);
  const demoStyles = shellStyles.map((asset) =>
    '  <link rel="stylesheet" href="' + escapeHtml(relative(demoDir, asset)) + '">').join('\n');
  await writePage(exampleRoute, '<!doctype html><html lang="en"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React Layout example · VyrnForge</title>\n' + demoStyles +
    '\n<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}#root{min-width:0}input{max-width:100%;box-sizing:border-box}body[data-vf-layout-example="flow-wrap"] #root{max-inline-size:16rem}</style>' +
    '</head><body data-vf-layout-example="' + escapeHtml(slug) + '"><div id="root"></div><script src="' +
    escapeHtml(relative(demoDir, 'assets/react-layout-examples.js')) + '"></script></body></html>');
}

// Render the checked-in ToggleButton React example with its canonical Web CSS.
for (const entry of [...toggleExamples, ...toggleGroup.examples, ...buttonGroup.examples, ...selectionIds.flatMap(id => selection[id].examples)]) {
  const asset = 'react-' + entry.id.replace('/', '-');
  await build({
    entryPoints: [path.join(root, entry.sourcePath)],
    bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', logLevel: 'silent',
    outfile: path.join(outRoot, 'assets', asset + '.js'),
  });
  if (!(await stat(path.join(outRoot, 'assets', asset + '.css')).catch(() => null))?.isFile())
    throw new Error('React ' + entry.id + ' must extract canonical Web CSS');
  const route = 'examples/' + entry.id + '/';
  const dir = directory(route);
  const styles = shellStyles.map(file =>
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, file)) + '">').join('');
  await writePage(route, '<!doctype html><html lang="en" data-vf-theme="light"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>React ' + escapeHtml(entry.title) + ' example · VyrnForge</title>' + styles +
    '<link rel="stylesheet" href="' + escapeHtml(relative(dir, 'assets/' + asset + '.css')) + '">' +
    '<style>body{margin:0;padding:1rem;min-width:0;overflow-wrap:anywhere}#root{min-width:0}</style>' +
    (selectionIds.includes(entry.id.split('/')[0])
      ? '<script>window.addEventListener("message",event=>{if(event.source===window.parent&&event.data?.type==="vf-selection-preview-theme"&&["light","dark"].includes(event.data.theme))document.documentElement.dataset.vfTheme=event.data.theme})</script>'
      : '') +
    '</head><body><div id="root"></div><script src="' +
    escapeHtml(relative(dir, 'assets/' + asset + '.js')) + '"></script></body></html>');
}

const pageViews = [
  { route: '', view: 'home', title: 'React overview', description: 'Get started with VyrnForge React, shared foundations, components and patterns' },
  { route: 'components/', view: 'catalog-components', title: 'React components', description: 'Browse available React component guides and API reference' },
  { route: 'patterns/', view: 'catalog-patterns', title: 'React patterns', description: 'Browse React patterns and runnable compositions' },
  { route: 'api/components/', view: 'catalog-component-api', title: 'React component API reference', description: 'Source-backed public React component APIs' },
  { route: 'api/patterns/', view: 'catalog-pattern-api', title: 'React pattern API reference', description: 'Source-backed public React pattern APIs' },
  { route: 'foundations/tokens/', view: 'tokens', title: 'React design tokens',
    description: 'Shared semantic tokens, color roles and foundation scales in React' },
  { route: 'foundations/themes/', view: 'themes', title: 'React theming',
    description: 'Scoped themes and custom branded semantic tokens in React' },
  { route: 'foundations/color/', view: 'color', title: 'Theme Studio migration',
    description: 'Find the consolidated Theme Studio workspace' },
  { route: 'foundations/theme-builder/', view: 'builder', title: 'React Theme Studio',
    description: 'Customize, preview, import and export light/dark themes with typed React authoring' },
  { route: 'foundations/dark-mode/', view: 'dark-mode', title: 'React dark mode',
    description: 'Light, dark and system theme scopes with a live preview' },
  { route: 'foundations/right-to-left/', view: 'rtl', title: 'React right-to-left',
    description: 'Native direction, mixed content and bidirectional component preview' },
  { route: 'utilities/overlay/', view: 'overlay', title: 'Overlay utility',
    description: 'Shared overlay usage, customization and public React playground' },
  { route: 'utilities/motion/', view: 'motion', title: 'Motion utility',
    description: 'Shared motion, timing, easing, loading cadence and reduced-motion guidance' },
  { route: 'foundations/styling/', view: 'styling', title: 'React styling and CSS',
    description: 'Shared stylesheet loading, overrides and CSS customization in React' },
  { route: button.showcaseRoute, view: 'guide', title: 'React Button', description: 'Shared Button semantics and React usage' },
  { route: button.apiRoute, view: 'api', title: 'React Button API', description: 'Verified public React Button API' },
  { route: buttonGroup.showcaseRoute, view: 'button-group', title: 'React Button Group', description: 'Compose independent related Button actions' },
  { route: toggle.showcaseRoute, view: 'toggle', title: 'React ToggleButton',
    description: 'Native pressed-state button and independently controlled state' },
  { route: toggle.apiRoute, view: 'toggle-api', title: 'React ToggleButton API',
    description: 'Source-backed ToggleButton types and pressed state' },
  { route: toggleGroup.showcaseRoute, view: 'toggle-group', title: 'React ToggleGroup', description: 'Exclusive and multiple pressed choices' },
  { route: toggleGroup.apiRoute, view: 'toggle-group-api', title: 'React ToggleGroup API', description: 'Source-backed ToggleGroup props' },
  ...selectionIds.flatMap(id => [
    { route: selection[id].showcaseRoute, view: 'selection-' + id, selectionTopic: id,
      title: 'React ' + selection[id].title, description: 'Native selection and practical React composition' },
    ...(selection[id].apiAvailable ? [{ route: selection[id].apiRoute, view: 'selection-' + id + '-api',
      selectionTopic: id, title: 'React ' + selection[id].title + ' API', description: 'Source-backed native control API' }] : []),
  ]),
  { route: layout.showcaseRoute, view: 'layout', title: 'React Layout', description: 'Flow and AutoGrid usage in React with shared Web CSS' },
  { route: layout.apiRoute, view: 'layout-api', title: 'React Layout API', description: 'Public React Flow and AutoGrid props and stylesheet' },
  { route: divider.showcaseRoute, view: 'divider', title: 'React Divider', description: 'Horizontal and vertical visual-only lines in React' },
  { route: divider.apiRoute, view: 'divider-api', title: 'React Divider API', description: 'Source-backed React Divider props and orientation' },
  ...typographyIds.flatMap((id) => [
    { route: typography[id].showcaseRoute, view: 'typography', topic: id,
      title: 'React ' + typography[id].title,
      description: 'Live checked-in React ' + typography[id].title + ' example and shared typography semantics' },
    { route: typography[id].apiRoute, view: 'typography-api', topic: id,
      title: 'React ' + typography[id].title + ' API',
      description: 'Source-backed React ' + typography[id].title + ' API reference' },
  ]),
  { route: 'icons/', view: 'icon-library', title: 'VyrnForge Icons',
    description: 'Explore all implemented VyrnForge SVG icons, artwork variants, sizes and colors' },
  { route: icon.showcaseRoute, view: 'icon', title: 'React Icon',
    description: 'React SVG icon examples and shared artwork semantics' },
  { route: icon.apiRoute, view: 'icon-api', title: 'React Icon API',
    description: 'Source-backed React Icon props and public entrypoints' },
  { route: image.showcaseRoute, view: 'image', title: 'React Image',
    description: 'Native image semantics and source-backed React examples' },
  { route: image.apiRoute, view: 'image-api', title: 'React Image API',
    description: 'Source-backed React Image props and public entrypoints' },
  { route: list.showcaseRoute, view: 'list', title: 'React List',
    description: 'Rich semantic lists, native markers and composed actions' },
  { route: list.apiRoute, view: 'list-api', title: 'React List API',
    description: 'Source-backed React List and ListItem public props' },
  ...genericGuideRoutes,
  { route: chip.showcaseRoute, view: 'chip', title: 'React Chip', description: 'Compact labels, actions, filters and removal' },
  { route: chip.apiRoute, view: 'chip-api', title: 'React Chip API', description: 'Source-backed React Chip props' },
  { route: badge.showcaseRoute, view: 'badge', title: 'React Badge',
    description: 'Noninteractive text, count and dot Badge examples' },
  { route: badge.apiRoute, view: 'badge-api', title: 'React Badge API',
    description: 'Source-backed React Badge props and appearance' },
  { route: avatar.showcaseRoute, view: 'avatar', title: 'React Avatar',
    description: 'Image and initials fallback in one native-backed React Avatar' },
  { route: avatar.apiRoute, view: 'avatar-api', title: 'React Avatar API',
    description: 'Source-backed React Avatar props and sizing' },];
// Every real React public API is discoverable even before a showcase has a
// rendered Studio. Existing focused API pages retain their routes and content.
const renderedRoutes = new Set(pageViews.map((page) => page.route));
const apiOnlyUnits = await Promise.all(reactModel.apiPages.filter(page => !renderedRoutes.has(page.route)).map(async unit => {
  const owner = productGraph.units.find(entry => entry.id === unit.kind + ':' + unit.id);
  const source = owner?.surfaces.react?.authoringPaths?.[0];
  if (!source) throw new Error('Missing React API source owner: ' + unit.id);
  const publicTypes = await readFile(path.join(root, source, 'index.ts'), 'utf8');
  return { ...unit, publicTypes, publicStylesheet: publicStylesheetFor(unit.id),
    apiView: 'api-only-' + unit.kind + '-' + unit.id + '-api', apiOnly: true };
}));
for (const unit of apiOnlyUnits) {
  const guideUnit = unit.kind + ':' + unit.id;
  genericGuideById.set(guideUnit, unit);
  pageViews.push({ route: unit.apiRoute, view: unit.apiView, guideUnit,
    title: 'React ' + unit.title + ' API', description: 'Source-backed public React API; interactive guide not yet rendered' });
  renderedRoutes.add(unit.apiRoute);
}
// The pilot uses the same admitted recipe and compiled page model as the guide.
const studioReviewPages = reactModel.studioPages
  .filter(page => reviewUnits.has(page.current.unit) && hasStudioRecipe(page.current.unit) && renderedRoutes.has(page.route))
  .map(page => {
    const component = reactModel.publicCatalog.find(unit => unit.kind + ':' + unit.id === page.current.unit);
    return { route: 'studio/' + page.current.unit.split(':')[1] + '/', view: 'developer-studio',
      guideRoute: page.route, unit: page.current.unit, componentTitle: page.current.title,
      apiRoute: component?.apiRoute ?? null, title: page.current.title + ' Developer Studio',
      description: 'Interactive React component workspace' };
  });
for (const page of studioReviewPages) {
  pageViews.push(page);
  renderedRoutes.add(page.route);
  playgroundRoutes.add(page.route);
}
const renderedCatalog = projectRenderedDocumentationCatalog(reactModel, renderedRoutes);

// Temporary migration gate: retire reading routes only after their content
// and capabilities have been projected into the integrated workspace.
const retiredLearningUnits = new Set(['component:button','component:text','component:toggle-button','component:toggle-group','pattern:button-group','component:split-button','component:slider','component:dialog','component:combobox']);
for (const owner of reactModel.showcasePages.filter(owner => retiredLearningUnits.has(owner.kind + ':' + owner.id) && renderedRoutes.has(owner.route))) {
  const oldRoute = owner.route + 'learn/';
  const destination = relative(directory(oldRoute), channel + '/react/' + owner.route, true) + '#studio-api';
  await writePage(oldRoute, '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<title>' + escapeHtml(owner.title) + ' Playground · VyrnForge</title><meta http-equiv="refresh" content="0;url=' +
    escapeHtml(destination) + '"></head><body><a href="' + escapeHtml(destination) +
    '">Open the ' + escapeHtml(owner.title) + ' Playground and API</a></body></html>');
}
// Other reviewed reading routes remain until their own replacement is audited.
const learningPages = reactModel.showcasePages.filter(owner =>
  !retiredLearningUnits.has(owner.kind + ':' + owner.id) &&
  renderedRoutes.has(owner.route) && reviewUnits.has(owner.kind + ':' + owner.id) &&
  compactWorkspaceUnits.has(owner.kind + ':' + owner.id) && owner.sharedContent
).map(owner => ({ route: owner.route + 'learn/', view: 'learning-guide', guideRoute: owner.route, owner,
  title: owner.title + ' usage guide', description: 'Learn ' + owner.title + ' usage, behavior and practical React examples' }));
const learningByUnit = new Map(learningPages.map(page => [page.owner.kind + ':' + page.owner.id, page]));
const learningByGuideRoute = new Map(learningPages.map(page => [page.guideRoute, page]));
for (const page of learningPages) {
  if (renderedRoutes.has(page.route)) throw new Error('Duplicate React learning route: ' + page.route);
  pageViews.push(page);
  renderedRoutes.add(page.route);
}
function exampleRouteFor(owner, example) {
  if (example.id === 'button/basic') return 'examples/button-basic/';
  if (owner.gallery?.legacyGroup === 'typography') {
    const slug = example.id.slice(owner.id.length + 1);
    return 'examples/typography/' + owner.id + (slug === 'basic' ? '/' : '/' + slug + '/');
  }
  return 'examples/' + example.id + '/';
}
async function learningGuideFor(page) {
  const owner = page.owner, dir = directory(page.route), react = channel + '/react/';
  const merged = new Map();
  const omit = /^(Playground|Interactive studio|Native Web|Framework availability|Framework boundary|React setup)$/i;
  for (const content of [owner.sharedContent, owner.frameworkContent].filter(Boolean)) {
    for (const section of visibleGuideSections(reactConsumerSections(content))) {
      const blocks = reactConsumerBlocks(section.blocks);
      if (!blocks.length || omit.test(section.heading)) continue;
      const prior = merged.get(section.heading);
      merged.set(section.heading, prior ? {...prior, blocks:[...prior.blocks,...blocks]} : {...section,blocks});
    }
  }
  const setup = reactConsumerBlocks([
    ...(owner.frameworkContent?.intro ?? []),
    ...(owner.frameworkContent?.sections.find(section => section.heading === 'React setup')?.blocks ?? []),
  ]);
  const projectedOwner = genericGuideById.get(owner.kind + ':' + owner.id) ?? owner;
  const projectedExamples = new Map(projectedOwner.examples.map(example => [example.id, example]));
  const examples = [], unpublishedExamples = [];
  for (const authored of owner.examples) {
    const example = projectedExamples.get(authored.id);
    const route = exampleRouteFor(owner, authored);
    if (!example || !writtenExampleRoutes.has(route)) {
      unpublishedExamples.push({id:authored.id,title:authored.title});
      continue;
    }
    if (!(await stat(path.join(reactRoot, route, 'index.html')).catch(() => null))?.isFile()) {
      throw new Error('Learning guide references a missing published example: ' + route);
    }
    examples.push({id:example.id,title:example.title,description:example.description,source:example.source,styleSource:example.styleSource,href:relative(dir,react+route,true)});
  }
  return {title:owner.title,intro:owner.sharedContent.intro,sections:[...merged.values()],setup,examples,unpublishedExamples,
    standards:owner.standardReferences,playgroundHref:relative(dir,react+page.guideRoute,true),
    apiHref:owner.apiRoute && renderedRoutes.has(owner.apiRoute) ? relative(dir,react+owner.apiRoute,true) : null};
}

// All Native destinations have a React-context response, even when a React guide
// has not been implemented. Never disguise an unavailable view as another port.
const nativeRoutes = new Set([
  'components/', 'patterns/', 'api/components/', 'api/patterns/',
  ...nativeModel.foundationPages.map((page) => page.route),
  ...nativeModel.showcasePages.map((page) => page.route),
  ...nativeModel.apiPages.map((page) => page.route),
]);
const namedNativePages = [...nativeModel.foundationPages, ...nativeModel.showcasePages, ...nativeModel.apiPages];
for (const route of nativeRoutes) {
  if (renderedRoutes.has(route)) continue;
  const nativePage = namedNativePages.find((page) => page.route === route);
  pageViews.push({
    route, view: 'unavailable', requestedTopic: nativePage?.title ?? route.replace(/\/$/, ''),
    title: 'React documentation unavailable', description: 'React documentation is not available for this topic',
  });
}
const pageData = {
  id: button.id,
  componentRelations: button.componentRelations,
  title: button.title,
  publicEntrypoints: button.publicEntrypoints,
  sharedContent: button.sharedContent,
  frameworkContent: button.frameworkContent,
  standardReferences: button.standardReferences,
  publicButtonTypes,
  examples: buttonExamples,
};
const toggleData = {
  id: toggle.id, title: toggle.title,
  sharedContent: toggle.sharedContent, frameworkContent: toggle.frameworkContent,
  standardReferences: toggle.standardReferences,
  publicEntrypoints: toggle.publicEntrypoints,
  publicToggleTypes, examples: toggleExamples,
};
const layoutData = {
  id: layout.id,
  sharedContent: layout.sharedContent,
  frameworkContent: layout.frameworkContent,
  frameworkSourcePath: layout.frameworkSourcePath,
  standardReferences: layout.standardReferences,
  publicEntrypoints: layout.publicEntrypoints,
  publicLayoutTypes,
  cssRecipeStyle: layoutStylesheet,
  examples: layoutExamples,
};
const iconData = {
  id: icon.id, title: icon.title,
  sharedContent: icon.sharedContent, frameworkContent: icon.frameworkContent,
  standardReferences: icon.standardReferences,
  publicEntrypoints: icon.publicEntrypoints,
  publicIconTypes, examples: iconExamples,
};
const dividerData = {
  id: divider.id, title: divider.title,
  sharedContent: divider.sharedContent, frameworkContent: divider.frameworkContent,
  standardReferences: divider.standardReferences,
  publicEntrypoints: divider.publicEntrypoints,
  publicDividerTypes, examples: dividerExamples,
};
const listData = {
  id: list.id, title: list.title,
  sharedContent: list.sharedContent, frameworkContent: list.frameworkContent,
  standardReferences: list.standardReferences,
  publicEntrypoints: list.publicEntrypoints,
  publicListTypes, examples: listExamples,
};
const chipData = {
  id: chip.id, title: chip.title,
  sharedContent: chip.sharedContent, frameworkContent: chip.frameworkContent,
  standardReferences: chip.standardReferences, publicEntrypoints: chip.publicEntrypoints,
  publicChipTypes, examples: chipExamples,
};
const badgeData = {
  id: badge.id, title: badge.title,
  sharedContent: badge.sharedContent, frameworkContent: badge.frameworkContent,
  standardReferences: badge.standardReferences,
  publicEntrypoints: badge.publicEntrypoints,
  publicBadgeTypes, examples: badgeExamples,
};
const avatarData = {
  id: avatar.id, kind: avatar.kind, title: avatar.title, apiAvailable: avatar.apiAvailable,
  sharedContent: avatar.sharedContent, frameworkContent: avatar.frameworkContent,
  standardReferences: avatar.standardReferences,
  publicEntrypoints: avatar.publicEntrypoints,
  publicAvatarTypes, examples: avatarExamples,
};
const imageData = {
  id: image.id, kind: image.kind, title: image.title, apiAvailable: image.apiAvailable,
  sharedContent: image.sharedContent, frameworkContent: image.frameworkContent,
  standardReferences: image.standardReferences,
  publicEntrypoints: image.publicEntrypoints,
  publicImageTypes, examples: imageExamples,
};
for (const page of pageViews) {
  const dir = directory(page.route);
  const owner = reactModel.showcasePages.find(unit => unit.route === page.route && unit.gallery);
  const gallery = owner ? {
    id: owner.id, kind: owner.kind, title: owner.title, gallery: owner.gallery,
    sharedContent: owner.sharedContent, frameworkContent: owner.frameworkContent,
    standardReferences: owner.standardReferences, apiAvailable: owner.apiAvailable,
    exampleFrame: owner.studio.exampleFrame,
    examples: owner.examples.slice().sort((a,b) => a.id.localeCompare(b.id)).map(example => {
      const slug = example.id.slice(owner.id.length + 1);
      const route = owner.gallery.legacyGroup === 'typography'
        ? 'examples/typography/' + owner.id + (slug === 'basic' ? '/' : '/' + slug + '/')
        : 'examples/' + example.id + '/';
      return { ...example, href: relative(dir, channel + '/react/' + route, true) };
    }),
  } : null;
  const props = { view: page.view, links: linksFor(page.route, page.guideRoute), button: pageData, gallery,
    ...(page.view === 'learning-guide' ? { learningGuide: await learningGuideFor(page) } : {}),
    toggle: page.view === 'toggle' || page.view === 'toggle-api' ? toggleData : null,
    buttonGroup: page.view === 'button-group' ? buttonGroup : null,
    selection: page.selectionTopic ? selection[page.selectionTopic] : null,
    toggleGroup: ['toggle-group', 'toggle-group-api'].includes(page.view) ? { ...toggleGroup, publicTypes: toggleGroupTypes } : null,
    layout: (page.view === 'layout' || page.view === 'layout-api') ? layoutData : null,
    typography: page.topic ? typography[page.topic] : null,
    icon: page.view === 'icon' || page.view === 'icon-api' ? iconData : null,
    image: page.view === 'image' || page.view === 'image-api' ? imageData : null,
    avatar: page.view === 'avatar' || page.view === 'avatar-api' ? avatarData : null,
    list: page.view === 'list' || page.view === 'list-api' ? listData : null,
    productGuide: genericGuideById.get(page.guideUnit) ?? null,
    chip: page.view === 'chip' || page.view === 'chip-api' ? chipData : null,
    badge: page.view === 'badge' || page.view === 'badge-api' ? badgeData : null,
    divider: page.view === 'divider' || page.view === 'divider-api' ? dividerData : null,
    overlayGuide: page.view === 'overlay' ? overlayGuide : null,
    motionGuide: page.view === 'motion' ? motionGuide : null,
    requestedTopic: page.requestedTopic ?? null };
  const initialHtml = renderToString(createElement(ReactReferencePage, props));
  const serialized = JSON.stringify(props).replaceAll('<', '\\u003c');
  const pageStyles = [...shellStyles, '/assets/react-documentation-chrome.css',
    ...(page.view === 'home' || page.view === 'catalog-components' ? ['switch', 'avatar', 'chip', 'status-indicator'].map(id => resolvePublicWebStyleAsset(webModel.packageManifest, '@vyrnforge/web/styles/' + id + '.css').assetPath) : []),
    ...(page.view === 'home' || page.view.startsWith('catalog-') ? ['/assets/react-reference-discovery.css'] : []),
    ...['loading', 'progress', 'skeleton'].map(id => resolvePublicWebStyleAsset(webModel.packageManifest, '@vyrnforge/web/styles/' + id + '.css').assetPath),
    ...(playgroundRoutes.has(page.route) ? [playgroundStyleAsset] : []),
    ...(['color', 'builder'].includes(page.view) ? themeStudioStyles : []),
    ...(page.view === 'icon-library' ? iconExplorerStyles : []),
    ...(page.view === 'overlay' ? overlayStyles : []),
    ...(page.view === 'motion' ? motionStyles : []),
    ...(page.view === 'app-shell' || page.unit === 'component:app-shell' ? ['/assets/react-app-shell-workspace.css'] : [])];
  const styleHrefs = [...new Set([...pageStyles, '/assets/docs.css'])].map(asset => relative(dir, asset));
  const styles = styleHrefs.slice(0,-1).map(href => '  <link rel="stylesheet" href="' + escapeHtml(href) + '">').join('\n');
  const pageHtml = '<!doctype html><html lang="en" data-vf-theme="light" data-vf-density="comfortable"><head>' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="description" content="' + escapeHtml(page.description) + '">' +
    '<meta name="color-scheme" content="light dark">' +
    '<title>' + escapeHtml(page.title) + ' · VyrnForge</title>' +
    '<script>try{const v=localStorage.getItem("vf-docs-theme");if(v==="light"||v==="dark")document.documentElement.dataset.vfTheme=v}catch{}</script>\n' +
    styles + '\n<link rel="stylesheet" href="' + escapeHtml(relative(dir, 'assets/docs.css')) + '">' +
    '<style>.vf-docs-react-example-frame{box-sizing:border-box;display:block;inline-size:100%;min-block-size:10rem;border:1px solid var(--vf-color-border);border-radius:var(--vf-control-radius)}' +
    '.vf-docs-react-example-frame[data-vf-docs-example-id="text/basic"]{min-block-size:20rem}' +
    '.vf-docs-react-example-frame[data-vf-docs-example-id="text/type-scale"]{min-block-size:86rem}' +
    '.vf-docs-react-example-frame[data-vf-docs-example-id="text/semantic-composition"]{min-block-size:24rem}</style>' +
    '</head><body><div id="vf-react-root">' + initialHtml + '</div>' +
    '<script type="application/json" id="vf-react-page-data" data-build="' + docsBuild + '">' + serialized + '</script>' +
    '<script type="module" src="' + escapeHtml(relative(dir, 'assets/react-reference.js')) + '"></script>' +
    '</body></html>';
  await writePage(page.route, pageHtml);
  await writeFile(path.join(reactRoot, page.route, 'page-data.json'), JSON.stringify({ build: docsBuild, page: props, title: page.title + ' · VyrnForge', description: page.description, styles: styleHrefs }));
}
// Publish the same portable model that the React guide consumes. The pilot
// is channel/package-version scoped; a repository-wide revisioned bundle is separate.
const relationshipUnits = reactModel.publicCatalog.filter(unit=>unit.showcaseAvailable && pageViews.some(page=>page.route===unit.showcaseRoute));
for (const unit of relationshipUnits) {
  await writeFile(path.join(reactRoot, unit.showcaseRoute, 'relationships.json'), JSON.stringify({
    schemaVersion: 1, channel, framework: 'react',
    packageName: reactModel.packageName, packageVersion: reactModel.packageManifest.version,
    unit: unit.kind+':'+unit.id,
    componentRelations: unit.componentRelations,
  }, null, 2) + '\n');
}
await writeFile(path.join(reactRoot, 'site-manifest.json'), JSON.stringify({
  channel, framework: 'react', status: 'button-layout-typography-icon-image-divider-avatar-badge-list-chip-loading-backdrop-status-alert-feedback-pilot',
  source: 'Product Graph public React surface',
  routes: pageViews.map(({ route, view }) => ({ route, view })),
  apiOnlyGuides: apiOnlyUnits.map(unit => ({
    id: unit.id, kind: unit.kind, apiRoute: unit.apiRoute, publicEntrypoints: unit.publicEntrypoints,
  })),
  relationships: relationshipUnits.map(unit=>({id:unit.id,route:unit.showcaseRoute+'relationships.json'})),
  utilities: [
    { id: 'overlay', route: 'utilities/overlay/',
      source: 'documentation/utilities/overlay.md', publicComponents: overlayComponentIds },
    { id: 'motion', route: 'utilities/motion/',
      source: 'documentation/utilities/motion.md', publicComponents: motionComponentIds,
      tokens: motionTokenNames },
  ],
  layout: {
    guideOnly: layout.guideOnly,
    api: layout.apiAvailable,
    publicEntrypoints: layout.publicEntrypoints,
    cssRecipeStyle: layoutStylesheet,
    frameworkSourcePath: layout.frameworkSourcePath,
    sharedSourcePath: layout.sharedSourcePath,
    examples: layoutExamples.map((example) => ({ id: example.id, sourcePath: example.sourcePath })),
  },
  icon: {
    libraryRoute: 'icons/', guideRoute: icon.showcaseRoute, apiRoute: icon.apiRoute,
    publicEntrypoints: icon.publicEntrypoints,
    sharedSourcePath: icon.sharedSourcePath,
    frameworkSourcePath: icon.frameworkSourcePath,
    publicSourcePath: path.relative(root, iconPublicSourcePath).replaceAll('\\', '/'),
    examples: iconExamples.map((example) => ({ id: example.id,
      sourcePath: example.sourcePath, title: example.title })),
  },
  divider: {
    guideRoute: divider.showcaseRoute, apiRoute: divider.apiRoute,
    publicEntrypoints: divider.publicEntrypoints,
    sharedSourcePath: divider.sharedSourcePath,
    frameworkSourcePath: divider.frameworkSourcePath,
    publicSourcePath: path.relative(root, dividerPublicSourcePath).replaceAll('\\', '/'),
    examples: dividerExamples.map((example) => ({ id: example.id,
      sourcePath: example.sourcePath, title: example.title })),
  },
  list: {
    guideRoute: list.showcaseRoute, apiRoute: list.apiRoute,
    publicEntrypoints: list.publicEntrypoints,
    sharedSourcePath: list.sharedSourcePath,
    frameworkSourcePath: list.frameworkSourcePath,
    publicSourcePath: path.relative(root, listPublicSourcePath).replaceAll('\\', '/'),
    examples: listExamples.map((example) => ({
      id: example.id, sourcePath: example.sourcePath, title: example.title,
    })),
  },
  additionalGuides: additionalUnits.map(unit=>({id:unit.id,guideRoute:unit.showcaseRoute,apiRoute:unit.apiRoute,publicEntrypoints:unit.publicEntrypoints,frameworkSourcePath:unit.frameworkSourcePath,sharedSourcePath:unit.sharedSourcePath,examples:unit.examples.map(({id,sourcePath})=>({id,sourcePath}))})),
  fields: fieldUnits.map(unit => ({
    id: unit.id, guideRoute: unit.showcaseRoute, apiRoute: unit.apiRoute,
    publicEntrypoints: unit.publicEntrypoints, frameworkSourcePath: unit.frameworkSourcePath,
    examples: unit.examples.map(example => ({ id: example.id, sourcePath: example.sourcePath })),
  })),
  navigation: navigationUnits.map(unit => ({
    id: unit.id, guideRoute: unit.showcaseRoute, apiRoute: unit.apiRoute,
    publicEntrypoints: unit.publicEntrypoints, sharedSourcePath: unit.sharedSourcePath,
    frameworkSourcePath: unit.frameworkSourcePath,
    examples: unit.examples.map(({id, sourcePath}) => ({id, sourcePath})),
  })),
  feedback: [...feedbackUnits, ...feedbackPatterns].map(unit => ({
    id: unit.id, guideRoute: unit.showcaseRoute, apiRoute: unit.apiRoute,
    publicEntrypoints: unit.publicEntrypoints, sharedSourcePath: unit.sharedSourcePath,
    frameworkSourcePath: unit.frameworkSourcePath,
    examples: unit.examples.map(({id, sourcePath}) => ({id, sourcePath})),
  })),
  backdrop: {
    guideRoute: backdrop.showcaseRoute, apiRoute: backdrop.apiRoute,
    publicEntrypoints: backdrop.publicEntrypoints, sharedSourcePath: backdrop.sharedSourcePath,
    frameworkSourcePath: backdrop.frameworkSourcePath,
    examples: backdrop.examples.map(({id, sourcePath}) => ({id, sourcePath})),
  },
  loading: {
    guideRoute: loading.showcaseRoute, apiRoute: loading.apiRoute,
    publicEntrypoints: loading.publicEntrypoints, sharedSourcePath: loading.sharedSourcePath,
    frameworkSourcePath: loading.frameworkSourcePath,
    examples: loading.examples.map(({id, sourcePath}) => ({id, sourcePath})),
  },
  chip: {
    guideRoute: chip.showcaseRoute, apiRoute: chip.apiRoute,
    publicEntrypoints: chip.publicEntrypoints,
    sharedSourcePath: chip.sharedSourcePath, frameworkSourcePath: chip.frameworkSourcePath,
    publicSourcePath: path.relative(root, chipPublicSourcePath).replaceAll('\\', '/'),
    examples: chipExamples.map((example) => ({ id: example.id, sourcePath: example.sourcePath, title: example.title })),
  },
  badge: {
    guideRoute: badge.showcaseRoute, apiRoute: badge.apiRoute,
    publicEntrypoints: badge.publicEntrypoints,
    sharedSourcePath: badge.sharedSourcePath,
    frameworkSourcePath: badge.frameworkSourcePath,
    publicSourcePath: path.relative(root, badgePublicSourcePath).replaceAll('\\', '/'),
    examples: badgeExamples.map((example) => ({ id: example.id,
      sourcePath: example.sourcePath, title: example.title })),
  },
  avatar: {
    guideRoute: avatar.showcaseRoute, apiRoute: avatar.apiRoute,
    publicEntrypoints: avatar.publicEntrypoints,
    sharedSourcePath: avatar.sharedSourcePath,
    frameworkSourcePath: avatar.frameworkSourcePath,
    publicSourcePath: path.relative(root, avatarPublicSourcePath).replaceAll('\\', '/'),
    examples: avatarExamples.map((example) => ({ id: example.id,
      sourcePath: example.sourcePath, title: example.title })),
  },
  image: {
    guideRoute: image.showcaseRoute, apiRoute: image.apiRoute,
    publicEntrypoints: image.publicEntrypoints,
    sharedSourcePath: image.sharedSourcePath,
    frameworkSourcePath: image.frameworkSourcePath,
    publicSourcePath: path.relative(root, imagePublicSourcePath).replaceAll('\\', '/'),
    examples: imageExamples.map((example) => ({ id: example.id,
      sourcePath: example.sourcePath, title: example.title })),
  },
  typography: Object.fromEntries(typographyIds.map((id) => [id, {
    guideRoute: typography[id].showcaseRoute,
    apiRoute: typography[id].apiRoute,
    publicEntrypoints: typography[id].publicEntrypoints,
    sharedSourcePath: typography[id].sharedSourcePath,
    frameworkSourcePath: typography[id].frameworkSourcePath,
    publicSourcePath: typography[id].publicSourcePath,
    exampleSourcePath: typography[id].example.sourcePath,
    examples: typography[id].examples.map((example) => ({
      id: example.id, title: example.title, description: example.description,
      documentationSection: example.documentationSection, sourcePath: example.sourcePath,
    })),
  }])),
  selection: Object.fromEntries(selectionIds.map(id => [id, {
    guideRoute: selection[id].showcaseRoute, apiRoute: selection[id].apiRoute, guideOnly: selection[id].guideOnly,
    publicEntrypoints: selection[id].publicEntrypoints, sharedSourcePath: selection[id].sharedSourcePath,
    examples: selection[id].examples.map(({ id, sourcePath, documentationSection }) => ({ id, sourcePath, documentationSection })),
  }])),
  buttonGroup: {
    guideRoute: buttonGroup.showcaseRoute, apiRoute: null, guideOnly: true,
    publicEntrypoints: buttonGroup.publicEntrypoints, sharedSourcePath: buttonGroup.sharedSourcePath,
    examples: buttonGroup.examples.map(({ id, sourcePath }) => ({ id, sourcePath })),
  },
  toggleGroup: {
    guideRoute: toggleGroup.showcaseRoute, apiRoute: toggleGroup.apiRoute,
    publicEntrypoints: toggleGroup.publicEntrypoints, sharedSourcePath: toggleGroup.sharedSourcePath,
    examples: toggleGroup.examples.map(({ id, sourcePath }) => ({ id, sourcePath })),
  },
  toggle: {
    guideRoute: toggle.showcaseRoute, apiRoute: toggle.apiRoute,
    publicEntrypoints: toggle.publicEntrypoints,
    sharedSourcePath: toggle.sharedSourcePath,
    frameworkSourcePath: toggle.frameworkSourcePath,
    publicSourcePath: path.relative(root, togglePublicSourcePath).replaceAll('\\', '/'),
    examples: toggleExamples.map(example => ({ id: example.id, sourcePath: example.sourcePath })),
  },
  button: {
    publicEntrypoints: button.publicEntrypoints,
    sharedSourcePath: button.sharedSourcePath,
    frameworkSourcePath: button.frameworkSourcePath,
    executableExampleSource: basicExample.sourcePath,
    relationshipsRoute: button.showcaseRoute + 'relationships.json',
    examples: buttonExamples.map((example) => ({ id: example.id, sourcePath: example.sourcePath })),
  },
}, null, 2) + '\n');
verifyReactDocumentationArtifacts(outRoot, channel, reactModel, nativeModel);
process.stdout.write('React Button, Layout, Typography, Icon, Image and Divider documentation pilot -> ' + path.relative(root, reactRoot) + '\n');
