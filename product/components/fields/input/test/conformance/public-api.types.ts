import type { ExactUnion } from '../../../../../_test-support/types/exact-union.js';
import type { InputType as WebInputType } from '@vyrnforge/web/input';
import type { InputType as ReactInputType } from '@vyrnforge/react/input';
import type { InputType as AngularInputType } from '@vyrnforge/angular/input';
import type { InputType as VueInputType } from '@vyrnforge/vue/input';

type ReactInput = typeof import('@vyrnforge/react/input').Input;
type AngularInput = typeof import('@vyrnforge/angular/input').VfInputDirective;
type VueInput = typeof import('@vyrnforge/vue/input').Input;

type NativeInputType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | 'date' | 'time' | 'datetime-local' | 'month' | 'week' | 'color';
const types: [ExactUnion<WebInputType, NativeInputType>, ExactUnion<ReactInputType, NativeInputType>, ExactUnion<AngularInputType, NativeInputType>, ExactUnion<VueInputType, NativeInputType>] = [true, true, true, true];
const reactInput: ReactInput | undefined = undefined;
const angularInput: AngularInput | undefined = undefined;
const vueInput: VueInput | undefined = undefined;
// @ts-expect-error specialized native controls require separate component review.
const invalidWeb: WebInputType = 'checkbox';
// @ts-expect-error file selection has its own L2 primitive.
const invalidReact: ReactInputType = 'file';
void [types, reactInput, angularInput, vueInput, invalidWeb, invalidReact];

const appearance: import('@vyrnforge/react/input').InputProps = { variant: 'filled', fieldSize: 'sm', size: 16, fullWidth: true, textAlign: 'end' };
void appearance;
