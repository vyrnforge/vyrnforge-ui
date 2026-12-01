import { test, expect } from '@playwright/test';

test('Native AppShell Studio updates its real workspace without resetting a draft', async ({ page }, testInfo) => {
  await page.setViewportSize({width:1440,height:900});
  await page.addInitScript(() => localStorage.setItem('vyrnforge.docs.theme-studio.v1',JSON.stringify({schemaVersion:1,name:'native-test',preset:'teal',shades:{light:'600',dark:'300'},paletteOverrides:{},radius:16,overrides:{light:{'navigation-item-height':'52px'},dark:{'navigation-item-radius':'12px'}}}))); 
  await page.goto('/next/native-web/components/app-shell/');
  const studio = page.locator('[data-native-navigation-studio="app-shell"]');
  const preview = studio.frameLocator('iframe');
  const root = preview.locator('[data-adaptive-shell]');
  const source = studio.getByRole('region',{name:'Generated Native Web usage'});
  await expect(root).toHaveAttribute('data-vf-docs-studio-ready','');
  await expect(studio.getByRole('button',{name:'Reset playground'})).toBeEnabled();
  const note = preview.getByRole('textbox',{name:'Draft note'});
  await note.fill('Keep this draft');
  await studio.getByRole('combobox',{name:'Preview width'}).selectOption('320');
  await expect(root).toHaveAttribute('data-adaptive-mode','mobile');
  await expect(note).toHaveValue('Keep this draft');
  await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
  await expect(preview.locator('html')).toHaveAttribute('data-vf-theme','dark');
  await expect(preview.locator('html')).toHaveAttribute('dir','rtl');
  await studio.getByRole('button',{name:'Load Studio theme'}).click();
  await expect(preview.locator('html')).toHaveAttribute('data-vf-theme','native-test-light');
  await expect(preview.locator('html')).toHaveCSS('--vf-navigation-item-height','52px');
  await studio.getByRole('combobox',{name:'Playground theme'}).selectOption('dark');
  await expect(preview.locator('html')).toHaveAttribute('data-vf-theme','native-test-dark');
  await expect(preview.locator('html')).toHaveCSS('--vf-navigation-item-radius','12px');
  await studio.getByRole('combobox',{name:'Playground theme'}).selectOption('default');
  await expect(preview.locator('html')).toHaveAttribute('data-vf-theme','dark');
  await studio.getByRole('combobox',{name:'Configuration categories'}).selectOption('all');
  await studio.getByRole('combobox',{name:'Navigation preference'}).selectOption('drawer');
  await expect(root).toHaveAttribute('data-adaptive-mode','drawer');
  await expect(note).toHaveValue('Keep this draft');
  await expect(source).toContainText('"navigation": "drawer"');
  await preview.getByRole('button',{name:'All destinations'}).click();
  await expect(preview.getByRole('dialog')).toBeVisible();
  // A modal is fixed to the iframe viewport, not the outer documentation page.
  await studio.locator('iframe').scrollIntoViewIfNeeded();
  const close = preview.getByRole('button',{name:'Close navigation'});
  await expect(close).toBeInViewport();
  await close.click();
  await expect(preview.getByRole('button',{name:'All destinations'})).toBeFocused();
  await studio.getByRole('checkbox',{name:'Show header'}).uncheck();
  await expect(preview.locator('[data-adaptive-header]')).toBeHidden();
  await expect(preview.getByRole('button',{name:'All destinations'})).toBeVisible();
  await studio.screenshot({path:testInfo.outputPath('native-app-shell-studio.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(root).toHaveAttribute('data-adaptive-mode','mobile');
  await expect(note).toHaveValue('');
});

test('Native SideNav Studio reuses normalized configuration and native destination semantics', async ({ page }, testInfo) => {
  await page.goto('/next/native-web/components/side-nav/');
  const studio = page.locator('[data-native-navigation-studio="side-nav"]');
  const preview = studio.frameLocator('iframe');
  const nav = preview.getByRole('navigation',{name:'Workspace'});
  const source = studio.getByRole('region',{name:'Generated Native Web usage'});
  await expect(nav.getByRole('link',{name:'Overview'})).toHaveAttribute('aria-current','page');
  await expect(studio.getByRole('button',{name:'Bottom navigation',exact:true})).toBeEnabled();
  await studio.getByRole('button',{name:'Bottom navigation',exact:true}).click();
  await expect(nav).toHaveAttribute('data-vf-layout','bottom');
  await nav.getByRole('link',{name:'Settings'}).click();
  await expect(nav.getByRole('link',{name:'Settings'})).toHaveAttribute('aria-current','page');
  await expect(source).toContainText('href="/settings" aria-current="page"');
  await expect(studio.getByRole('combobox',{name:'Current destination'})).toHaveValue('settings');
  await studio.getByRole('combobox',{name:'Preview width'}).selectOption('320');
  await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
  await expect(nav.getByRole('link',{name:'Settings'})).toHaveAttribute('aria-current','page');
  await studio.getByRole('button',{name:'Collapsed rail',exact:true}).click();
  await expect(nav).toHaveAttribute('data-vf-collapsed','true');
  await nav.getByRole('link',{name:'Overview'}).focus();
  await expect(preview.getByRole('status')).toHaveText('Navigation: Overview');
  await studio.screenshot({path:testInfo.outputPath('native-side-nav-studio.png'),animations:'disabled'});
});

test('Native Studio keeps a readable default preview and source without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({javaScriptEnabled:false});
  try {
    const page = await context.newPage();
    await page.goto('/next/native-web/components/app-shell/');
    const studio = page.locator('[data-native-navigation-studio="app-shell"]');
    await expect(studio.frameLocator('iframe').getByRole('link',{name:'Projects',exact:true})).toBeVisible();
    await expect(studio.getByRole('region',{name:'Generated Native Web usage'})).toContainText('data-vf-app-shell');
    await expect(studio.getByRole('button',{name:'Reset playground'})).toBeDisabled();
  } finally { await context.close(); }
});
