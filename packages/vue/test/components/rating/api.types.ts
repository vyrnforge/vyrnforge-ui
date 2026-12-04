import { Rating, RatingRoot, RatingItem } from '@vyrnforge/vue/rating';

const valid1: InstanceType<typeof Rating>['$props'] = { value: 3.5, precision: 0.5, size: 'lg', getItemLabel: value => String(value) };
// @ts-expect-error precision is restricted to supported steps.
const invalid1: InstanceType<typeof Rating>['$props'] = { precision: 0.25 };
void [valid1, invalid1];

const valid2: InstanceType<typeof RatingItem>['$props'] = { value: 3, label: 'Three' };
// @ts-expect-error rating item requires a value.
const invalid2: InstanceType<typeof RatingItem>['$props'] = { label: 'Three' };
void [valid2, invalid2];

void [Rating, RatingRoot, RatingItem];
