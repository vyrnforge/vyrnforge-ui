import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from '../../../../../../../../tooling/testing/accessibility.mjs';
const port = process.env.VF_COMPONENT_PORT || 'react';
const frameworkPorts = new Set(['react', 'angular', 'vue', 'elements']);
const showLabel = 'Visibilité du mot de passe : afficher';
const hideLabel = 'Visibilité du mot de passe : masquer';

test('password field uses authored state labels without changing credential value', async ({ page }) => {
  test.skip(
    !frameworkPorts.has(port),
    'Interactive PasswordField behavior is implemented by framework/Elements ports; Web owns CSS only.',
  );
  await page.goto(`/components/password-field/${port}.html`);

  const password = page.getByLabel('Mot de passe', { exact: true });
  const showToggle = page.getByRole('button', { name: showLabel, exact: true });
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('s3cret');
  await expect(showToggle).not.toHaveAttribute('aria-pressed', /.+/);
  await expect(showToggle).toHaveAttribute('type', 'button');
  await expect(password).toHaveAttribute('autocomplete', 'current-password');
  await password.evaluate((input) => input.setAttribute('data-identity-probe', 'original'));

  await showToggle.evaluate((button) => {
    button.addEventListener('click', (event) => event.preventDefault(), { once: true, capture: true });
  });
  await showToggle.click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(showToggle).toBeVisible();

  await showToggle.focus();
  await showToggle.press('Enter');
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('s3cret');
  const hideToggle = page.getByRole('button', { name: hideLabel, exact: true });
  await expect(hideToggle).not.toHaveAttribute('aria-pressed', /.+/);
  await expect(hideToggle).toBeFocused();
  await expect(password).toHaveAttribute('data-identity-probe', 'original');
  expect(await page.locator('#credential-form').evaluate((form) => new FormData(form).get('password'))).toBe('s3cret');

  await hideToggle.press('Space');
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('s3cret');
  await expect(page.getByRole('button', { name: showLabel, exact: true })).toBeFocused();
  await expect(password).toHaveAttribute('data-identity-probe', 'original');
  await expect(password).toHaveAttribute('autocomplete', 'current-password');

  await expectNoAxeViolations(page);
});

test('framework visibility requests preserve committed state and default visibility', async ({ page }) => {
  test.skip(!['react', 'angular', 'vue'].includes(port), 'Framework roots own controlled/default visibility.');
  await page.goto(`/components/password-field/${port}.html`);
  const controlled = page.getByLabel('Controlled password', { exact: true });
  const show = page.getByRole('button', { name: 'Show controlled password', exact: true });
  await expect(controlled).toHaveAttribute('type', 'password');
  await show.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-requested', 'true');
  await expect(controlled).toHaveAttribute('type', 'password');
  await expect(show).toBeFocused();
  const initial = page.getByLabel('Default password', { exact: true });
  await expect(initial).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide default password', exact: true }).press('Space');
  await expect(initial).toHaveAttribute('type', 'password');
  await expect(page.getByLabel('Disabled password', { exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Show disabled password', exact: true })).toBeDisabled();
});

test('password field respects native disabled fieldsets', async ({ page }) => {
  test.skip(!frameworkPorts.has(port), 'Interactive behavior is implemented by the runtime ports.');
  await page.goto(`/components/password-field/${port}.html`);
  const password = page.getByLabel('Mot de passe', { exact: true });
  const toggle = page.getByRole('button', { name: showLabel, exact: true });
  await password.evaluate((input) => {
    const root = input.closest('[data-vf-password-field-root]');
    if (!root || !root.parentNode) throw new Error('Missing PasswordField root');
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    root.parentNode.insertBefore(fieldset, root);
    fieldset.append(root);
  });
  await expect(password).toBeDisabled();
  await expect(toggle).toBeDisabled();
  await toggle.evaluate((button) => button.click());
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('s3cret');
});

test('public PasswordField CSS resolves the canonical control radius in light and dark themes', async ({ page }) => {
  test.skip(port !== 'react', 'Representative public CSS resolution evidence uses the React public entrypoint.');
  await page.goto('/components/password-field/react.html');

  const input = page.getByLabel('Mot de passe', { exact: true });
  const toggle = page.getByRole('button', { name: showLabel, exact: true });
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-vf-theme', value), theme);
    await expect(toggle).toHaveCSS('border-top-right-radius', '8px');
    await expect(toggle).toHaveCSS('border-bottom-right-radius', '8px');
    await expect(toggle).toHaveCSS('border-top-color', theme === 'light' ? 'rgb(86, 103, 123)' : 'rgb(164, 180, 201)');
    await page.keyboard.press('Tab');
    await toggle.focus();
    await expect(toggle).toHaveCSS('outline-width', '2px');
    await expect(toggle).toHaveCSS('outline-style', 'solid');
  }
  await page.locator('html').evaluate((node) => {
    node.dir = 'rtl';
    node.style.setProperty('--vf-control-radius', '11px');
  });
  await expect(input).toHaveCSS('border-top-left-radius', '0px');
  await expect(input).toHaveCSS('border-bottom-left-radius', '0px');
  await expect(toggle).toHaveCSS('border-top-left-radius', '11px');
  await expect(toggle).toHaveCSS('border-bottom-left-radius', '11px');
  await expect(toggle).toHaveCSS('border-inline-start-width', '0px');
});

test('STD-15 representative session recovery preserves task context', async ({ page }) => {
  test.skip(port !== 'react', 'The complete STD-15 workflow is a declared React representative example.');
  await page.goto('/components/password-field/session-recovery-react.html');

  const note = page.getByRole('textbox', { name: 'Profile note', exact: true });
  await note.fill('Unsaved identity workflow draft');
  await page.getByRole('button', { name: 'Simulate session expiry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in again to continue editing', exact: true })).toBeFocused();
  await expect(page.getByTestId('draft-value')).toHaveText('Unsaved identity workflow draft');

  await page.getByRole('button', { name: 'Continue with passkey', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('passkey sign-in did not complete');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Use password instead', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Continue with organization SSO', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Organization sign-in did not complete');
  await expect(page.getByRole('alert')).toBeFocused();

  await page.getByRole('button', { name: 'Use password instead', exact: true }).click();
  await expect(page.getByLabel('Email address', { exact: true })).toHaveAttribute('autocomplete', 'username');
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('autocomplete', 'current-password');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'We could not sign you in with those credentials. Check them or use another allowed method.',
  );

  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Enter your verification code', exact: true })).toBeFocused();
  const otp = page.getByRole('textbox', { name: 'Verification code', exact: true });
  await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(otp).toHaveAttribute('maxlength', '4');
  await otp.fill('1234');
  await expect(otp).toHaveValue('1234');
  await page.getByRole('button', { name: 'Verify and return to edit', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('incorrect or expired');
  await expect(otp).toHaveValue('1234');
  await expect(page.getByTestId('draft-value')).toHaveText('Unsaved identity workflow draft');

  await page.getByRole('button', { name: 'Verify and return to edit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Edit profile note', exact: true })).toBeFocused();
  await expect(note).toHaveValue('Unsaved identity workflow draft');
  await expect(page.getByText('Profile note saved by the example service.', { exact: true })).toHaveCount(0);

  await expectNoAxeViolations(page);
});

test('Angular password field initializes uncontrolled default once', async ({ page }) => {
  test.skip(port !== 'angular', 'Angular default-input ownership regression.');
  await page.goto('/components/password-field/angular.html');
  const change = page.locator('#change-default-probe');
  const input = page.getByLabel('Default password', { exact: true });
  await expect(input).toHaveAttribute('type', 'text');
  await expect(input).toHaveValue('s3cret');
  await expect(change).toHaveAttribute('data-requests', '0');
  await expect
    .poll(async () => {
      await change.evaluate((node) => node.click());
      return change.getAttribute('data-default');
    })
    .toBe('false');
  await expect(input).toHaveAttribute('type', 'text');
  await expect(change).toHaveAttribute('data-requests', '0');
  await page.getByRole('button', { name: 'Hide default password' }).press('Enter');
  await expect(input).toHaveAttribute('type', 'password');
  await expect(input).toHaveValue('s3cret');
  await expect(change).toHaveAttribute('data-requests', '1');
});
