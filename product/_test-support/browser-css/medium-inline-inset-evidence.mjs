import { expect } from '@playwright/test';

// A consumer token override must survive forced colors on both inline edges.
export async function assertMediumInlineInset(page, target, overrideRoot = target) {
  await expect(target).toHaveCSS('padding-left', '16px');
  await expect(target).toHaveCSS('padding-right', '16px');
  await overrideRoot.evaluate((element) => element.style.setProperty('--vf-space-md', '20px'));
  await expect(target).toHaveCSS('padding-left', '20px');
  await expect(target).toHaveCSS('padding-right', '20px');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(target).toHaveCSS('padding-left', '20px');
  await expect(target).toHaveCSS('padding-right', '20px');
}
