import {test,expect} from '@playwright/test';
// Source tests cover all three native choice recipes. Checkbox is the
// representative live inspector binding; native constraint behavior is product-owned.
test('Native choice inspector binds invalid and required independently of constraint validity',async({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/checkbox/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  const control=preview.getByRole('checkbox',{name:'Include a gift receipt',exact:true});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Invalid required choice');
  await expect(control).toHaveAttribute('aria-invalid','true');
  await expect(control).toHaveAttribute('required','');
  await expect(control).not.toBeChecked();
  await expect(source).toContainText('aria-invalid="true"');
  await expect.poll(()=>control.evaluate(node=>node.validity.valueMissing)).toBe(true);
  await control.press('Space');
  await expect(control).toBeChecked();
  await expect.poll(()=>control.evaluate(node=>node.validity.valueMissing)).toBe(false);
  // Application-authored invalid is distinct from native constraint validity.
  await expect(control).toHaveAttribute('aria-invalid','true');
  if (process.env.VF_DOCS_VISUAL_REVIEW === '1') await studio.screenshot({path:testInfo.outputPath('checkbox-invalid-native-choice.png'),animations:'disabled'});
  await studio.getByRole('button',{name:'Reset playground'}).click();
  await expect(control).not.toHaveAttribute('aria-invalid','true');
  await expect(source).not.toContainText('aria-invalid');
});
