import {test,expect} from '@playwright/test';
test('SplitPanel bounds synchronize inspector, separator and generated usage',async({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/split-panel/');
  const studio=page.locator('[data-vf-docs-family-studio]');
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Bounded primary');
  const size=properties.getByRole('spinbutton',{name:'Primary pane (%)',exact:true});
  const handle=preview.getByRole('separator',{name:'Primary pane',exact:true});
  await expect(size).toHaveAttribute('min','30');
  await expect(size).toHaveAttribute('max','70');
  await expect(handle).toHaveAttribute('aria-valuemin','30');
  await expect(handle).toHaveAttribute('aria-valuemax','70');
  await handle.press('Home');
  await expect(size).toHaveValue('30');
  await expect(handle).toHaveAttribute('aria-valuenow','30');
  await expect(source).toContainText('defaultSize={30}');
  await handle.press('End');
  await expect(size).toHaveValue('70');
  await expect(source).toContainText('defaultSize={70}');
  await properties.getByRole('spinbutton',{name:'Minimum primary pane (%)',exact:true}).fill('80');
  await expect(size).toHaveValue('80');
  await expect(size).toHaveAttribute('max','80');
  await expect(handle).toHaveAttribute('aria-valuenow','80');
  await studio.screenshot({path:testInfo.outputPath('split-panel-dependent-bounds.png'),animations:'disabled'});
});
test('Carousel inspector cannot retain an index beyond the authored slides',async({page})=>{
  await page.goto('/next/react/components/carousel/');
  const studio=page.locator('[data-vf-docs-family-studio], [data-vf-docs-component-playground="Carousel"]').first();
  const properties=studio.getByRole('region',{name:'Properties',exact:true});
  const source=studio.getByRole('region',{name:'Generated React usage'});
  await properties.getByRole('combobox',{name:'Scenario',exact:true}).selectOption('Two slides');
  const index=properties.getByRole('spinbutton',{name:'Active index',exact:true});
  await expect(index).toHaveAttribute('max','1');
  await index.fill('2');
  await expect(index).toHaveValue('1');
  await expect(source).toContainText('defaultIndex={1}');
});

test('Compact capability rail retains a visible destination after responsive RTL reflow', async ({page}) => {
  await page.setViewportSize({width:320,height:900});
  await page.goto('/next/react/components/toolbar/');
  const rail=page.locator('[data-vf-docs-family-studio] .vf-docs-capability-explorer');
  const toolbar=rail.locator('[data-vf-docs-capability="component:toolbar"]');
  await expect(toolbar).toBeEnabled();
  await expect(toolbar).toHaveAttribute('aria-pressed','true');
  await page.locator('html').evaluate(element => element.setAttribute('dir','rtl'));
  const visible=()=>rail.evaluate(node=>{
    const item=node.querySelector('[aria-pressed="true"]');
    if(!item)return false;
    const r=item.getBoundingClientRect(),g=node.getBoundingClientRect();
    const left=g.left+node.clientLeft,right=left+node.clientWidth;
    return r.left>=left-1&&r.right<=right+1;
  });
  // Enter the wide layout before returning to a narrow, overflowing rail.
  await page.setViewportSize({width:1440,height:1000});
  await expect(rail).toHaveCSS('flex-direction','column');
  await page.setViewportSize({width:320,height:900});
  await expect(rail).toHaveCSS('flex-direction','row');
  await expect.poll(visible).toBe(true);
  await page.setViewportSize({width:1440,height:1000});
  await page.setViewportSize({width:320,height:900});
  await expect.poll(visible).toBe(true);
  await expect(toolbar).toHaveAttribute('aria-pressed','true');
  expect(await page.locator('html').evaluate(node=>node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1);
});
