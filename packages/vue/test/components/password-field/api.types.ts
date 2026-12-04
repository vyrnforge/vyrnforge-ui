import { PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle } from '@vyrnforge/vue/password-field';

const valid1: InstanceType<typeof PasswordFieldRoot>['$props'] = { visible: true, defaultVisible: false, disabled: false };
// @ts-expect-error visibility is boolean.
const invalid1: InstanceType<typeof PasswordFieldRoot>['$props'] = { visible: 'yes' };
void [valid1, invalid1];

const valid2: InstanceType<typeof PasswordFieldToggle>['$props'] = { showLabel: 'Show password', hideLabel: 'Hide password' };
// @ts-expect-error both authored labels are required.
const invalid2: InstanceType<typeof PasswordFieldToggle>['$props'] = { showLabel: 'Show password' };
void [valid2, invalid2];

void [PasswordFieldRoot, PasswordFieldInput, PasswordFieldToggle];
