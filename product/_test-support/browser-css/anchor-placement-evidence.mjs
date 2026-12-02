import { test, expect } from '@playwright/test';

const placements = [
  { placement: 'top', ltr: 'top', rtl: 'top' },
  { placement: 'bottom', ltr: 'bottom', rtl: 'bottom' },
  { placement: 'left', ltr: 'left', rtl: 'left' },
  { placement: 'right', ltr: 'right', rtl: 'right' },
  { placement: 'top-start', ltr: 'top span-right', rtl: 'top span-left' },
  { placement: 'top-end', ltr: 'top span-left', rtl: 'top span-right' },
  { placement: 'bottom-start', ltr: 'bottom span-right', rtl: 'bottom span-left' },
  { placement: 'bottom-end', ltr: 'bottom span-left', rtl: 'bottom span-right' },
  { placement: 'left-start', ltr: 'left span-bottom', rtl: 'left span-bottom' },
  { placement: 'left-end', ltr: 'left span-top', rtl: 'left span-top' },
  { placement: 'right-start', ltr: 'right span-bottom', rtl: 'right span-bottom' },
  { placement: 'right-end', ltr: 'right span-top', rtl: 'right span-top' },
];
const normalize = (value) => value.trim().split(/\s+/).sort().join(' ');

export function registerAnchorPlacementEvidence({ owner, attribute, defaultLtr, defaultRtl }) {
  test(owner + ' native anchor placement preserves all public placements, RTL mappings and consumer overrides', async ({ page }) => {
    await page.goto('/components/' + owner + '/web.html');
    const actual = await page.evaluate(({ attribute, cases }) => {
      const surface = document.createElement('div');
      surface.setAttribute(attribute, '');
      surface.setAttribute('popover', 'manual');
      document.body.append(surface);
      const read = () => getComputedStyle(surface).getPropertyValue('position-area').trim();
      surface.dir = 'ltr';
      const defaultLtr = read();
      surface.dir = 'rtl';
      const defaultRtl = read();
      const placements = cases.map(({ placement }) => {
        surface.setAttribute('data-vf-placement', placement);
        surface.dir = 'ltr';
        const ltr = read();
        surface.dir = 'rtl';
        return { ltr, rtl: read() };
      });
      surface.dir = 'ltr';
      surface.setAttribute('data-vf-placement', 'top');
      const before = read();
      const consumerStyle = document.createElement('style');
      consumerStyle.textContent = '@layer vyrnforge.components { :where([' + attribute + "][popover][data-vf-placement='top']) { position-area: bottom; } }";
      document.head.append(consumerStyle);
      const after = read();
      consumerStyle.remove();
      surface.remove();
      return { defaultLtr, defaultRtl, placements, before, after };
    }, { attribute, cases: placements });
    expect(normalize(actual.defaultLtr)).toBe(normalize(defaultLtr));
    expect(normalize(actual.defaultRtl)).toBe(normalize(defaultRtl));
    for (const [index, scenario] of placements.entries()) {
      expect(normalize(actual.placements[index].ltr), scenario.placement + ' LTR').toBe(normalize(scenario.ltr));
      expect(normalize(actual.placements[index].rtl), scenario.placement + ' RTL').toBe(normalize(scenario.rtl));
    }
    expect(normalize(actual.before)).toBe('top');
    expect(normalize(actual.after)).toBe('bottom');
  });
}

// QA only: exercise isolated helper-only selection.
