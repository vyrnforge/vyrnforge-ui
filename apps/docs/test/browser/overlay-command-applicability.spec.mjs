import {test,expect} from '@playwright/test';
test('Menu illustrates shortcut labels without changing command activation',async({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/menu/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Rich commands');
  await expect(source).toContainText('Ctrl+D');
  const trigger=preview.getByRole('button',{name:'Actions',exact:true});
  await trigger.press('ArrowDown');
  const menu=preview.getByRole('menu',{name:'Actions',exact:true});
  const duplicate=menu.getByRole('menuitem',{name:'Duplicate',exact:true});
  await expect(duplicate.locator('[data-vf-menu-trailing]')).toHaveText('Ctrl+D');
  await expect(duplicate.locator('[data-vf-menu-trailing]')).toHaveAttribute('aria-hidden','true');
  await expect(duplicate).not.toHaveAttribute('aria-keyshortcuts',/.+/);
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await page.screenshot({path:testInfo.outputPath('menu-shared-shortcut-labels.png'),animations:'disabled'});
  await duplicate.press('Enter');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(preview.getByRole('status')).toHaveText('Selected action: duplicate');
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(source).not.toContainText('data-vf-menu-trailing');
});
// Source tests exercise each modal recipe's section applicability.
// Dialog represents the shared live inspector and authored composition.
test('Modal inspector only shows section dividers when composition supports them',async({page})=>{
  await page.goto('/next/react/components/dialog/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  const scenario=properties.getByRole('combobox',{name:'Scenario',exact:true});
  await scenario.selectOption('Minimal composition');
  await expect(properties.getByRole('checkbox',{name:'Section dividers',exact:true})).toHaveCount(0);
  await expect(source).not.toContainText(/\bdivider\b/);
  await scenario.selectOption('Scrollable details');
  await expect(properties.getByRole('checkbox',{name:'Section dividers',exact:true})).toBeChecked();
  await expect(source).toContainText(/\bdivider\b/);
  await studio.getByRole('button',{name:'Open dialog',exact:true}).click();
  const modal=studio.locator('[data-vf-dialog-root]');
  await expect(modal).toBeVisible();
  await expect(modal.locator('[data-vf-dialog-divider]')).toHaveCount(2);
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  await expect(modal).toBeHidden();
});
