import {test,expect} from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT === 'react' ? 'react' : 'web';
test('status-indicator preserves visible meaning and shared semantic paint', async ({page}) => {
  await page.goto('/components/status-indicator/'+port+'.html');
  const items = [['#informational','info'],['#success','success'],['#warning','warning'],['#error','danger'],['#critical','danger']];
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.locator('#critical [data-vf-status-indicator-dot]')).toHaveAttribute('aria-hidden','true');
  for (const theme of ['light','dark']) {
    await page.emulateMedia({colorScheme:theme});
    await page.locator('html').evaluate((el, theme) => {el.dataset.vfTheme=theme; el.dir='rtl';},theme);
    for (const [selector,tone] of items) {
      const el=page.locator(selector);
      await expect(el).toBeVisible();
      const expected=await el.evaluate((node,tone)=>{
        const probe=document.createElement('span');
        probe.style.color='var(--vf-color-'+tone+'-foreground)';
        node.append(probe);
        const color=getComputedStyle(probe).color;
        probe.remove();
        return color;
      },tone);
      await expect(el).toHaveCSS('color',expected);
    }
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({width:320,height:640});
  await page.emulateMedia({forcedColors:'active',colorScheme:'dark'});
  await expect(page.locator(items[0][0])).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
