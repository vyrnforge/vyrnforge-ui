export default {
  id: 'checkbox', exportName: 'Checkbox', angularName: 'VfCheckboxDirective',
  markup: '<label for="control">Choice</label><input id="control" name="control" type="checkbox" data-vf-checkbox data-vf-size="sm">',
  angular: '<label for="control">Choice</label><input id="control" name="control" vfCheckbox size="sm" [indeterminate]="true">',
  props: { name: 'control', size: 'sm', indeterminate: true }, hydrate: true, webInlineScript: 'document.querySelector("#control").indeterminate=true;', semantics: { tag: 'INPUT', type: 'checkbox' },
  scopedSize: {
    markup: '<label for="control">Choice</label><input id="control" name="control" type="checkbox" data-vf-checkbox>',
    angular: '<label for="control">Choice</label><input id="control" name="control" vfCheckbox [indeterminate]="true">',
    props: { name: 'control', indeterminate: true },
  },
  async assertBrowser({ control, expect, expectReducedMotion }) {
    await expectReducedMotion([
      { target: control, pseudo: '::before', label: 'checkbox painted boundary', atomic: true },
      { target: control, pseudo: '::after', label: 'checkbox state indicator' },
    ]);
    expect(await control.evaluate((element) => element.indeterminate)).toBe(true);
    await expect(control).not.toHaveAttribute('data-vf-indeterminate');
    const danger = await control.evaluate((element) => {
      const sample = document.createElement('span');
      sample.style.color = 'var(--vf-color-danger-border)';
      element.parentElement.append(sample);
      const color = getComputedStyle(sample).color;
      sample.remove();
      element.setAttribute('aria-invalid', 'true');
      return color;
    });
    await expect(control).toHaveAttribute('data-vf-size', 'sm');
    await expect.poll(() => control.evaluate(element => getComputedStyle(element, '::before').borderTopColor)).toBe(danger);
    await control.evaluate((element) => element.removeAttribute('aria-invalid'));
    const box = await control.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    await control.click();
    expect(await control.evaluate((element) => element.checked)).toBe(true);
    const indeterminateAfterActivation = await control.evaluate((element) => element.indeterminate);
    const port = process.env.VF_COMPONENT_PORT || 'web';
    if (port === 'web' || port === 'elements') expect(indeterminateAfterActivation).toBe(false);
    else expect(indeterminateAfterActivation).toBe(true);
  },
};
