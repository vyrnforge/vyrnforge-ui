export function ranges(page, id = 'root') {
  const root = page.locator(`#${id}`);
  return {
    root,
    start: root.locator('[data-vf-range-slider-start]'),
    end: root.locator('[data-vf-range-slider-end]'),
  };
}
