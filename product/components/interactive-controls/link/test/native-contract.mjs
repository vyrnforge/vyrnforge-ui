export default {
  id: 'link', exportName: 'Link', angularName: 'VfLinkDirective', hook: 'data-vf-link',
  markup: '<a id="control" data-vf-link href="#target">Example link</a><div id="target">Target</div>',
  angular: '<a id="control" vfLink href="#target">Example link</a><div id="target">Target</div>',
  props: { href: '#target' }, content: 'Example link', label: false, semantics: { tag: 'A' },
  async assertBrowser({ page, control, expect }) {
    await expect(control).toHaveAccessibleName('Example link');
    await expect(control).toHaveAttribute('href', '#target');
    // Framework fixtures render the actual public anchor alone. Supply only the
    // consumer-owned destination when it is not already in the authored fixture.
    await page.evaluate(() => {
      if (!document.getElementById('target')) {
        const target = document.createElement('div');
        target.id = 'target';
        target.textContent = 'Target';
        document.querySelector('main').append(target);
      }
    });
    const original = page.url();
    await control.evaluate((anchor) => {
      anchor.addEventListener('click', (event) => event.preventDefault(), { once: true });
    });
    await control.press('Enter');
    await expect(page).toHaveURL(original);
    await expect(page.locator('#target:target')).toHaveCount(0);
    await control.press('Enter');
    await expect(page).toHaveURL(original + '#target');
    await expect(page.locator('#target:target')).toHaveCount(1);
  },
};
