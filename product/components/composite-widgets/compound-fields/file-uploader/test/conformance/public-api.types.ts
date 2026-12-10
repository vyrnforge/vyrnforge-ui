import type { ExactUnion } from '../../../../../../_test-support/types/exact-union.js';
import type { FileUploaderRootProps } from '@vyrnforge/react/file-uploader';
import type { VfFileUploaderRootDirective } from '@vyrnforge/angular/file-uploader';
import type { FileUploaderRoot } from '@vyrnforge/vue/file-uploader';

// Elements uses authored HTML and DOM events; browser conformance owns those contracts.
type ElementsModule = typeof import('@vyrnforge/elements/file-uploader');
declare const elements: ElementsModule;
void elements;

type Value = File[];
type VueProps = InstanceType<typeof FileUploaderRoot>['$props'];
type VuePayload = Parameters<NonNullable<VueProps['onFiles-change']>>[0];
const payloads: [
  ExactUnion<Parameters<NonNullable<FileUploaderRootProps['onFilesChange']>>[0], Value>,
  ExactUnion<Parameters<VfFileUploaderRootDirective['filesChange']['emit']>[0], Value>,
  ExactUnion<VuePayload, Value>,
] = [true, true, true];
const valid: VuePayload = [];
// @ts-expect-error the payload must match the documented semantic value
const invalid: VuePayload = ['file.txt'];
void [payloads, valid, invalid];
