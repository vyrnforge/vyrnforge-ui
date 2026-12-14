import {test,expect} from '@playwright/test';
for(const [id,role,name,preset] of [
  ['checkbox','checkbox','Include a gift receipt','Invalid required choice'],
  ['switch','switch','Notifications','Invalid required setting']
]){
  test(id+' shares native choice validation state and preserves interaction',async({page},testInfo)=>{
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/next/react/components/'+id+'/');
    const studio=page.locator('[data-vf-docs-family-studio]');
    const properties=studio.getByRole('region',{name:'Properties',exact:true});
    const preview=studio.getByRole('region',{name:/ preview$/});
    const source=studio.getByRole('region',{name:'Generated React usage'});
    const control=preview.getByRole(role,{name,exact:true});
    await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption(preset);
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
    await studio.screenshot({path:testInfo.outputPath(id+'-invalid-native-choice.png'),animations:'disabled'});
    await studio.getByRole('button',{name:'Reset playground'}).click();
    await expect(control).not.toHaveAttribute('aria-invalid','true');
    await expect(source).not.toContainText('aria-invalid');
  });
}
