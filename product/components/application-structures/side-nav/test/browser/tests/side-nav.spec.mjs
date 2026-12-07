import{test,expect}from'@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../tooling/testing/accessibility.mjs';const port=process.env.VF_COMPONENT_PORT||'react';test('side nav keeps native links, shared visual states, and current-page semantics',async({page})=>{await page.goto(`/components/side-nav/${port}.html`);if(port==='angular')await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated','true');const primary=page.getByRole('navigation',{name:'Primary'});const home=primary.getByRole('link',{name:'Home'});const projects=primary.getByRole('link',{name:'Projects'});await expect(home).toHaveAttribute('aria-current','page');await expect(page.getByRole('navigation',{name:'Primary'})).toHaveCount(1);const defaultStyles=await page.evaluate(()=>{const current=document.querySelector('[data-vf-side-nav-link][aria-current="page"]');const other=document.querySelector('[data-vf-side-nav-link]:not([aria-current])');const currentStyle=getComputedStyle(current);const otherStyle=getComputedStyle(other);return{currentBackground:currentStyle.backgroundColor,otherBackground:otherStyle.backgroundColor,currentWeight:currentStyle.fontWeight,otherWeight:otherStyle.fontWeight,currentInlineStart:currentStyle.borderInlineStartWidth,otherInlineStart:otherStyle.borderInlineStartWidth};});expect(defaultStyles.currentBackground).not.toBe(defaultStyles.otherBackground);expect(Number(defaultStyles.currentWeight)).toBeGreaterThan(Number(defaultStyles.otherWeight));expect(defaultStyles.currentInlineStart).toBe('3px');expect(defaultStyles.otherInlineStart).toBe(defaultStyles.currentInlineStart);await projects.hover();await expect.poll(()=>projects.evaluate((node)=>getComputedStyle(node).backgroundColor)).not.toBe(defaultStyles.otherBackground);await expect.poll(()=>projects.evaluate((node)=>getComputedStyle(node).borderColor)).not.toBe('rgba(0, 0, 0, 0)');await home.focus();await expect(home).toBeFocused();const outline=await home.evaluate((node)=>getComputedStyle(node).outlineStyle);expect(outline).not.toBe('none');await page.evaluate(()=>{document.documentElement.dir='rtl';});const rtlBorders=await home.evaluate((node)=>{const style=getComputedStyle(node);return{left:style.borderLeftWidth,right:style.borderRightWidth};});expect(rtlBorders.right).toBe('3px');expect(rtlBorders.left).toBe('1px');expect((await expectNoAxeViolations(page)).violations).toEqual([]);});


test('Angular SideNav preserves authored state through hydration and convenience transitions', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular public directive regression');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (/NG05\d+/.test(message.text())) errors.push(message.text()); });
  await page.goto('/components/side-nav/angular.html');
  await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const soft = expect.configure({ soft: true, timeout: 1000 });
  const state = async (id, expected) => {
    const link = page.locator('#' + id);
    if (expected === null) await soft.poll(() => link.getAttribute('aria-current')).toBeNull();
    else await soft(link).toHaveAttribute('aria-current', expected);
    await soft.poll(() => link.evaluate(node => getComputedStyle(node).borderInlineStartWidth)).toBe('3px');
    await soft.poll(() => link.evaluate(node => getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)')).toBe(expected === 'page');
    await soft(link).toHaveAttribute('href', '#destination');
  };
  const press = name => page.getByRole('button', { name, exact: true }).click();
  for (const [id, value] of [
    ['static-step', 'step'], ['static-page', 'page'], ['static-location', 'location'],
    ['static-false', 'false'], ['static-absent', null], ['static-toggle', 'step'], ['bound', 'step'],
  ]) await state(id, value);

  await press('Author location');
  await state('bound', 'location');
  await press('Toggle override');
  await state('bound', 'page');
  await state('static-toggle', 'page');
  await press('Author step');
  await state('bound', 'page');
  await press('Toggle override');
  await state('bound', 'step');
  await state('static-toggle', 'step');

  // A consumer write equal to the effective override must still become the fallback.
  await press('Toggle override');
  await press('Author page');
  await state('bound', 'page');
  await press('Toggle override');
  await state('bound', 'page');

  await press('Author false');
  await state('bound', 'false');
  await press('Toggle override');
  await press('Remove authored');
  await state('bound', 'page');
  await press('Toggle override');
  await state('bound', null);
  await press('Author location');
  await state('bound', 'location');
  await press('Remove authored');
  await state('bound', null);
  await press('Author page');
  await press('Unset authored');
  await state('bound', null);
  await state('native-bound', null);
  await press('Toggle override');
  await press('Set location and clear override');
  await state('bound', 'location');
  await state('native-bound', 'location');
  await state('static-toggle', 'step');
  await state('static-page', 'page');
  expect(errors).toEqual([]);
});

test('Angular SideNav remains an authored native link after hydration', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular public directive regression');
  await page.goto('/components/side-nav/angular.html');
  await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const link = page.locator('#bound');
  await expect(link).toHaveAttribute('href', '#destination');
  expect(await link.evaluate(node => node.tagName)).toBe('A');
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#destination$/);
});

test('Angular SideNav native modifier and middle clicks are not cancelled', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular public directive regression');
  await page.goto('/components/side-nav/angular.html');
  await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const link = page.locator('#bound');
  await page.evaluate(() => {
    window.sideNavLinkEvents = [];
    for (const name of ['click', 'auxclick']) {
      document.addEventListener(name, event => {
        if (event.target.closest?.('#bound')) {
          window.sideNavLinkEvents.push({
            name, button: event.button, ctrl: event.ctrlKey, meta: event.metaKey,
            cancelled: event.defaultPrevented,
          });
          // Prevent the test harness itself from opening uncontrolled tabs.
          event.preventDefault();
        }
      });
    }
  });
  await link.click({ modifiers: ['ControlOrMeta'] });
  await link.click({ button: 'middle' });
  const events = await page.evaluate(() => window.sideNavLinkEvents);
  expect(events.some(event => event.name === 'click' && (event.ctrl || event.meta) && !event.cancelled)).toBe(true);
  expect(events.some(event => event.name === 'auxclick' && event.button === 1 && !event.cancelled)).toBe(true);
});


test('SideNav sibling and native ports agree on effective current semantics', async ({ page }) => {
  test.skip(port === 'angular', 'Angular has its own full public directive matrix');
  await page.goto(`/components/side-nav/${port}.html`);
  const modes = port === 'react' || port === 'vue' ? ['omitted', 'false', 'true'] : ['omitted'];
  for (const value of ['step', 'page', 'location', 'false', 'date', 'time', 'true', null]) {
    for (const mode of modes) {
      const link = page.locator(`#peer-${value ?? 'absent'}-${mode}`);
      const expected = mode === 'true' ? 'page' : value;
      await expect(link).toHaveAttribute('href', '#peer-destination');
      expect(await link.evaluate(node => node.tagName)).toBe('A');
      if (expected === null) await expect.poll(() => link.getAttribute('aria-current')).toBeNull();
      else await expect(link).toHaveAttribute('aria-current', expected);
      await expect.poll(() => link.evaluate(node => getComputedStyle(node).borderInlineStartWidth)).toBe('3px');
      await expect.poll(() => link.evaluate(node => getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)')).toBe(expected === 'page');
    }
  }
});

test('Angular SideNav opens real browser tabs with native modifier and middle click', async ({ page, context, browserName }) => {
  test.skip(port !== 'angular' || browserName !== 'chromium', 'Chromium native tab behavior evidence');
  await page.goto('/components/side-nav/angular.html');
  await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const link = page.locator('#bound');
  for (const options of [{ modifiers: ['ControlOrMeta'] }, { button: 'middle' }]) {
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click(options)]);
    try {
      await expect(tab).toHaveURL(/#destination$/);
      await expect(tab.locator('#destination')).toHaveText('Destination');
    } finally {
      await tab.close();
    }
    await expect(page).not.toHaveURL(/#destination$/);
  }
});


test('current page changes paint without moving navigation artwork or text', async ({ page }) => {
  await page.goto(`/components/side-nav/${port}.html`);
  if (port === 'angular') await expect(page.locator('html')).toHaveAttribute('data-vf-angular-hydrated', 'true');
  const result = await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '#geometry';
    link.setAttribute('data-vf-side-nav-link', '');
    link.style.inlineSize = '200px';
    const artwork = document.createElement('span');
    artwork.style.cssText = 'display:block;width:18px;height:18px;flex:none';
    const label = document.createElement('span');
    label.textContent = 'Projects';
    link.append(artwork, label);
    document.body.append(link);
    const measure = () => ({ artwork: artwork.getBoundingClientRect().x, label: label.getBoundingClientRect().x });
    const ordinary = measure();
    link.setAttribute('aria-current', 'page');
    const current = measure();
    document.documentElement.dir = 'rtl';
    link.removeAttribute('aria-current');
    const rtlOrdinary = measure();
    link.setAttribute('aria-current', 'page');
    const rtlCurrent = measure();
    link.remove();
    return { ordinary, current, rtlOrdinary, rtlCurrent };
  });
  expect(result.current).toEqual(result.ordinary);
  // In RTL a heavier label may grow toward the inline end; artwork must stay fixed.
  expect(result.rtlCurrent.artwork).toBe(result.rtlOrdinary.artwork);
});

test('native navigation supports keyboard disclosure, variants and theme geometry', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native-first visual and interaction evidence');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Workspace example' });
  const branch = nav.locator('summary');
  const all = nav.getByRole('link', { name: 'All projects' });
  await expect(all).toBeHidden();
  await branch.focus();
  await page.keyboard.press('Space');
  await expect(all).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(all).toBeFocused();
  await branch.focus();
  await page.keyboard.press('Enter');
  await expect(all).toBeHidden();
  await expect(branch).toBeFocused();
  const current = nav.getByRole('link', { name: 'Overview' });
  await expect(current).toHaveAttribute('aria-current', 'page');
  await nav.evaluate(node => {
    node.style.setProperty('--vf-navigation-item-height', '52px');
    node.style.setProperty('--vf-navigation-icon-size', '24px');
  });
  await expect.poll(() => current.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(52);
  await expect.poll(() => current.locator('[data-vf-side-nav-leading]').evaluate(node => node.getBoundingClientRect().width)).toBe(24);
  for (const theme of ['light', 'dark']) {
    await page.evaluate(mode => document.documentElement.setAttribute('data-vf-theme', mode), theme);
    for (const variant of ['subtle', 'outlined', 'minimal', 'filled']) {
      await nav.evaluate((node, value) => node.setAttribute('data-vf-variant', value), variant);
      await expect(current).toHaveAttribute('aria-current', 'page');
      const path = testInfo.outputPath('native-' + theme + '-' + variant + '.png');
      await nav.screenshot({ path, animations: 'disabled' });
      await testInfo.attach('native-' + theme + '-' + variant, { path, contentType: 'image/png' });
    }
  }
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await current.focus();
  await expect(current).toBeFocused();
  const path = testInfo.outputPath('native-rtl-forced-colors.png');
  await nav.screenshot({ path });
  await testInfo.attach('native-rtl-forced-colors', { path, contentType: 'image/png' });
});

test('native icon rail retains accessible labels, destinations and focus when expanded', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native-first collapsed rail evidence');
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Workspace example' });
  const current = nav.getByRole('link', { name: 'Overview' });
  const inbox = nav.getByRole('link', { name: 'Inbox, 4 unread' });
  const label = current.locator('[data-vf-side-nav-label]');
  await current.focus();
  await nav.evaluate(node => node.setAttribute('data-vf-collapsed', 'true'));
  await expect(current).toBeFocused();
  await expect(current).toHaveAccessibleName('Overview');
  await expect(label).toHaveCSS('clip-path', 'inset(50%)');
  await expect(inbox.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'none');
  await expect(nav.locator('summary')).toHaveAccessibleName('Projects');
  await nav.locator('summary').focus();
  await page.keyboard.press('Space');
  await expect(nav.getByRole('link', { name: 'All projects' })).toBeVisible();
  await current.focus();
  await nav.evaluate(node => node.removeAttribute('data-vf-collapsed'));
  await expect(current).toBeFocused();
  await expect(label).toHaveCSS('clip-path', 'none');
  await expect(current).toHaveAttribute('aria-current', 'page');
  await expectNoAxeViolations(page);
  const path = testInfo.outputPath('native-expanded-destinations.png');
  await nav.screenshot({ path });
  await testInfo.attach('native-expanded-destinations', { path, contentType: 'image/png' });
});

test('React branch convenience delegates open state and rejected intent to Disclosure', async ({ page }) => {
  test.skip(port !== 'react', 'React-specific public convenience surface');
  await page.goto('/components/side-nav/react.html');
  const nav = page.getByRole('navigation', { name: 'Disclosure navigation' });
  const trigger = nav.getByRole('button', { name: 'Expand workspaces' });
  const controlled = nav.getByRole('button', { name: 'Controlled closed branch' });
  const destination = nav.getByRole('link', { name: 'Workspace destination' });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(destination).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('Space');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(destination).toBeFocused();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(destination).toBeHidden();
  await expect(trigger).toBeFocused();
  await controlled.click();
  await expect(controlled).toHaveAttribute('aria-expanded', 'false');
  await expect(nav.getByRole('link', { name: 'Rejected destination' })).toBeHidden();
  await expect(controlled).toBeFocused();
  await expectNoAxeViolations(page);
});

test('native horizontal navigation wraps and exposes explicitly grouped overflow by keyboard', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native Web horizontal and overflow composition');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Website navigation' });
  const more = nav.locator('summary');
  const resources = nav.getByRole('link', { name: 'Resources' });
  await expect(nav.locator(':scope > ul')).toHaveCSS('flex-wrap', 'wrap');
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(resources).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(resources).toBeFocused();
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await resources.press('Enter');
  await expect(page).toHaveURL(/#website-resources$/);
  const path = testInfo.outputPath('native-horizontal-overflow.png');
  await nav.screenshot({ path });
  await testInfo.attach('native-horizontal-overflow', { path, contentType: 'image/png' });
});

test('Native bottom navigation preserves visible names, reflow, logical current and keyboard destinations', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native-first bottom navigation evidence');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Mobile destinations' });
  const links = nav.getByRole('link');
  const home = nav.getByRole('link', { name: 'Home' });
  const search = nav.getByRole('link', { name: 'Search' });
  await expect(links).toHaveCount(4);
  await expect(home).toHaveAttribute('aria-current', 'page');
  await expect(home).toHaveCSS('flex-direction', 'column');
  await expect(home).toHaveCSS('border-block-start-width', '3px');
  await expect(search).toHaveCSS('border-block-start-width', '3px');
  await expect(home).toHaveCSS('border-inline-start-width', '1px');
  await expect(home.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'none');
  expect(await home.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await home.focus();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#bottom-search$/);
  await expect(home).toHaveAttribute('aria-current', 'page');
  await expect(search).not.toHaveAttribute('aria-current');
  // The fixture contains unpainted native surfaces; give the test document the matching theme canvas.
  await page.evaluate(() => {
    document.body.style.background = 'var(--vf-color-surface)';
    document.body.style.color = 'var(--vf-color-text)';
  });
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.evaluate(value => document.documentElement.setAttribute('data-vf-theme', value), theme);
    const path = testInfo.outputPath('native-bottom-' + theme + '.png');
    await nav.screenshot({ path, animations: 'disabled' });
    await testInfo.attach('native-bottom-' + theme, { path, contentType: 'image/png' });
    await expectNoAxeViolations(page);
  }
  // Accessibility scans and screenshot capture may interact with the page.
  // Establish the actual focus precondition immediately before the mutations.
  await search.focus();
  await expect(search).toBeFocused();
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  await nav.evaluate(node => node.setAttribute('data-vf-collapsed', 'true'));
  await expect(home.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'none');
  await expect(search).toBeFocused();
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  expect(await links.count()).toBe(4);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(search).toHaveCSS('outline-style', 'solid');
  const path = testInfo.outputPath('native-bottom-rtl-zoom-forced-colors.png');
  await nav.screenshot({ path });
  await testInfo.attach('native-bottom-rtl-zoom-forced-colors', { path, contentType: 'image/png' });
  // Forced-colors mode is checked through the actual focus and rendering above;
  // axe contrast evaluation is run in ordinary light and dark modes.
});

test('React bottom layout delegates to native CSS and preserves native link semantics', async ({ page }, testInfo) => {
  test.skip(port !== 'react', 'React public layout prop evidence');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/components/side-nav/react.html');
  const nav = page.getByRole('navigation', { name: 'React bottom destinations' });
  const overview = nav.getByRole('link', { name: 'Overview' });
  const inbox = nav.getByRole('link', { name: 'Inbox' });
  await expect(nav).toHaveAttribute('data-vf-layout', 'bottom');
  await expect(overview).toHaveAttribute('aria-current', 'page');
  await expect(overview).toHaveCSS('flex-direction', 'column');
  await expect(overview.locator('[data-vf-side-nav-label]')).toHaveCSS('clip-path', 'none');
  await expect(page.getByRole('navigation', { name: 'React standard layout' })).not.toHaveAttribute('data-vf-layout');
  await overview.focus();
  await page.keyboard.press('Tab');
  await expect(inbox).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#peer-destination$/);
  await expect(overview).toHaveAttribute('aria-current', 'page');
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  const path = testInfo.outputPath('react-bottom-navigation.png');
  await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('react-bottom-navigation', { path, contentType: 'image/png' });
  await expectNoAxeViolations(page);
});

test('Native and React bottom rows stretch naturally and align artwork with customized wrapping labels', async ({ page }, testInfo) => {
  test.skip(port !== 'web' && port !== 'react', 'Native geometry and React consumer evidence');
  await page.setViewportSize({ width: 480, height: 800 });
  await page.goto(`/components/side-nav/${port}.html`);
  const nav = page.getByRole('navigation', { name: port === 'web' ? 'Mobile destinations' : 'React bottom destinations' });
  await nav.evaluate(node => {
    node.style.setProperty('--vf-navigation-font-size', '1.25rem');
    node.style.setProperty('--vf-navigation-current-font-weight', '800');
    node.style.setProperty('--vf-navigation-icon-size', '1.5rem');
    const labels = node.querySelectorAll('[data-vf-side-nav-label]');
    labels[1].textContent = 'Project management';
  });
  for (const width of [384, 320, 180]) {
    await nav.evaluate((node, width) => { node.style.inlineSize = width + 'px'; }, width);
    for (const dir of ['ltr', 'rtl']) {
      await nav.evaluate((node, dir) => { node.dir = dir; }, dir);
      for (const current of [0, 1, 2]) {
        const boxes = await nav.getByRole('link').evaluateAll((links, current) => {
          links.forEach((link, index) => {
            link.removeAttribute('data-vf-current');
            if (index === current) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
          });
          return links.map(link => {
            const item = link.parentElement.getBoundingClientRect();
            const box = link.getBoundingClientRect();
            const icon = link.querySelector('[data-vf-side-nav-leading]').getBoundingClientRect();
            const label = link.querySelector('[data-vf-side-nav-label]').getBoundingClientRect();
            return { row: item.y, y: box.y, w: box.width, h: box.height, iconY: icon.y, iconW: icon.width, iconH: icon.height, labelH: label.height };
          });
        }, current);
        expect(Math.max(...boxes.map(box => box.labelH))).toBeGreaterThan(Math.min(...boxes.map(box => box.labelH)));
        for (const box of boxes) {
          expect(box.h).toBeGreaterThanOrEqual(44);
          expect(box.iconW).toBeCloseTo(24, 0);
          expect(box.iconH).toBeCloseTo(24, 0);
          for (const peer of boxes.filter(peer => Math.abs(peer.row - box.row) < 1)) {
            for (const key of ['y', 'w', 'h', 'iconY']) expect(Math.abs(peer[key] - box[key])).toBeLessThanOrEqual(1);
          }
        }
        if (width === 180) expect(new Set(boxes.map(box => box.row)).size).toBeGreaterThan(1);
      }
    }
  }
  await nav.evaluate(node => { node.style.inlineSize = '320px'; });
  const path = testInfo.outputPath(port + '-bottom-wrapped-alignment.png');
  await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('bottom-wrapped-alignment', { path, contentType: 'image/png' });
});

test('Native measured overflow preserves authored destinations, order, current state and focus', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native-first measured navigation composition');
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Adaptive website destinations' });
  const primary = nav.locator('[data-overflow-primary]');
  const overflow = nav.locator('[data-overflow-destinations]');
  const more = nav.getByRole('button', { name: 'More' });
  const order = ['Home', 'Products', 'Solutions', 'Resources', 'Support', 'Account'];
  await expect(nav).toHaveAttribute('data-overflow-ready', '');
  await expect(primary.getByRole('link')).toHaveCount(6);
  await expect(more).toBeHidden();
  const account = nav.getByRole('link', { name: 'Account', exact: true });
  await account.focus();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(more).toBeVisible();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(account).toBeFocused();
  expect(await overflow.getByRole('link').allTextContents()).toContain('Account');
  await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  const readOrder = () => nav.locator('[data-overflow-primary] a, [data-overflow-destinations] a').allTextContents();
  expect(await readOrder()).toEqual(order);
  const path = testInfo.outputPath('native-measured-overflow.png');
  await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-measured-overflow', { path, contentType: 'image/png' });
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(overflow).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(overflow).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(overflow.getByRole('link').first()).toBeFocused();
  await account.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#adaptive-account$/);
  await more.focus();
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(primary.getByRole('link')).toHaveCount(6);
  await expect(more).toBeHidden();
  await expect(account).toBeFocused();
  expect(await readOrder()).toEqual(order);
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.style.fontSize = '200%';
  });
  await nav.locator('[data-overflow-primary] a').first().evaluate(node => { node.textContent = 'Overview and workspace'; });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(more).toBeVisible();
  if (await more.getAttribute('aria-expanded') !== 'true') await more.click();
  await expect(overflow).toBeVisible();
  expect(await readOrder()).toEqual(['Overview and workspace', ...order.slice(1)]);
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await expect(nav.getByRole('link')).toHaveCount(6);
  await expectNoAxeViolations(page);
});

test('Native measured overflow has an all-destinations fallback without JavaScript', async ({ browser }, testInfo) => {
  test.skip(port !== 'web', 'Native progressive enhancement');
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  try {
    const page = await context.newPage();
    const origin = testInfo.project.use.baseURL;
    await page.goto(new URL('/components/side-nav/web.html', origin).href);
    const nav = page.getByRole('navigation', { name: 'Adaptive website destinations' });
    await expect(nav.getByRole('link')).toHaveCount(6);
    await expect(nav.getByRole('button', { name: 'More' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Add reports' })).toBeHidden();
    await nav.getByRole('link', { name: 'Account' }).click();
    await expect(page).toHaveURL(/#adaptive-account$/);
  } finally {
    await context.close();
  }
});

test('Native overflow responds to authored additions, removal and label changes', async ({ page }, testInfo) => {
  test.skip(port !== 'web', 'Native dynamic destination composition');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/components/side-nav/web.html');
  const nav = page.getByRole('navigation', { name: 'Adaptive website destinations' });
  const more = nav.getByRole('button', { name: 'More' });
  const order = () => nav.locator('[data-overflow-primary] a, [data-overflow-destinations] a').evaluateAll(links => links.map(link => link.textContent.trim()));
  await expect(more).toBeVisible();
  await page.getByRole('button', { name: 'Add reports' }).click();
  await expect.poll(order).toEqual(['Home','Products','Solutions','Resources','Support','Account','ReportsNew']);
  await more.click();
  await expect(nav.getByRole('link', { name: 'Reports New' })).toBeVisible();
  await page.getByRole('button', { name: 'Rename products' }).click();
  await expect.poll(order).toContain('Product management');
  await nav.getByRole('link', { name: 'Reports New' }).evaluate(link => {
    link.closest('nav').querySelector('[aria-current="page"]').removeAttribute('aria-current');
    link.setAttribute('aria-current', 'page');
  });
  await expect(nav.getByRole('link', { name: 'Reports New' })).toHaveAttribute('aria-current','page');
  const path = testInfo.outputPath('native-overflow-dynamic.png');
  await nav.screenshot({ path, animations: 'disabled' });
  await testInfo.attach('native-overflow-dynamic', { path, contentType: 'image/png' });
  await page.getByRole('button', { name: 'Remove reports' }).click();
  await expect.poll(order).toEqual(['Home','Product management','Solutions','Resources','Support','Account']);
  await expect(page.getByRole('button', { name: 'Add reports' })).toBeFocused();
  await expect(nav.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current','page');
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(more).toBeHidden();
  await expect(nav.getByRole('link')).toHaveCount(6);
});

test('Vue SideNav typed presentation and slots retain native destination semantics', async ({ page }) => {
  test.skip(port !== 'vue', 'Vue authoring contract');
  await page.goto('/components/side-nav/vue.html');
  const nav = page.getByRole('navigation', { name: 'Vue authoring' });
  const link = nav.getByRole('link', { name: 'Overview' });
  const label = link.locator('[data-vf-side-nav-label]');
  await expect(nav).toHaveAttribute('data-vf-variant', 'outlined');
  await expect(nav).toHaveAttribute('data-vf-size', 'lg');
  await expect(nav).toHaveAttribute('data-vf-orientation', 'vertical');
  await expect(nav).not.toHaveAttribute('data-vf-collapsed');
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect(link.locator('[data-vf-side-nav-leading]')).toHaveAttribute('aria-hidden', 'true');
  await expect(label).toHaveCSS('clip-path', 'none');
  await page.getByRole('button', { name: 'Toggle compact navigation' }).click();
  await expect(nav).toHaveAttribute('data-vf-collapsed', 'true');
  await expect(label).toHaveCSS('clip-path', 'inset(50%)');
  await expect(link).toHaveAccessibleName('Overview');
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#peer-destination$/);
  await page.getByRole('button', { name: 'Toggle compact navigation' }).click();
  await expect(nav).not.toHaveAttribute('data-vf-collapsed');
  await expect(label).toHaveCSS('clip-path', 'none');
  const raw = page.getByRole('navigation', { name: 'Vue raw hooks' });
  await expect(raw).toHaveAttribute('data-vf-variant', 'minimal');
  await expect(raw).toHaveAttribute('data-vf-orientation', 'horizontal');
  const inbox = raw.getByRole('link', { name: 'Inbox 4 unread' });
  await expect(inbox.locator('[data-vf-side-nav-trailing]')).toHaveText('4 unread');
  await expectNoAxeViolations(page);
});


test('explicit navigation size is independent from inherited density', async ({ page }, testInfo) => {
  await page.goto(`/components/side-nav/${port}.html`);
  const nav = page.getByRole('navigation', { name: 'Primary' });
  const home = nav.getByRole('link', { name: 'Home' });
  // The same public Web styling hooks are used by all existing ports.
  for (const density of ['comfortable', 'compact']) {
    await nav.evaluate((node, value) => node.setAttribute('data-vf-density', value), density);
    await nav.evaluate(node => node.removeAttribute('data-vf-size'));
    await expect(home).toHaveCSS('min-block-size', density === 'comfortable' ? '44px' : '36px');
    for (const [size, height] of [['sm', '36px'], ['md', '44px'], ['lg', '52px']]) {
      await nav.evaluate((node, value) => node.setAttribute('data-vf-size', value), size);
      await expect(home).toHaveCSS('min-block-size', height);
      expect(await home.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(parseFloat(height));
      await expect(home).toHaveAttribute('aria-current', 'page');
    }
  }
  await nav.evaluate(node => node.style.setProperty('--vf-navigation-item-height', '60px'));
  await expect(home).toHaveCSS('min-block-size', '60px');
  await nav.evaluate(node => node.removeAttribute('style'));
  if (port === 'web' && testInfo.project.name === 'chromium') {
    const path = testInfo.outputPath('native-navigation-explicit-large-compact.png');
    await nav.screenshot({ path, animations: 'disabled' });
    await testInfo.attach('native-navigation-explicit-large-compact', { path, contentType: 'image/png' });
  }
});
