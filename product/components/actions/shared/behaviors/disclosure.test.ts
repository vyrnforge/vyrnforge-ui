import { describe, expect, it } from 'vitest';

import {
    resolveDisclosure,
} from './disclosure.js';

describe('action disclosure', () => {
    it('opens a collapsed disclosure', () => {
        expect(resolveDisclosure(false, 'open'))
            .toBe(true);
    });

    it('preserves an open disclosure', () => {
        expect(resolveDisclosure(true, 'open'))
            .toBe(true);
    });

    it('closes an expanded disclosure', () => {
        expect(resolveDisclosure(true, 'close'))
            .toBe(false);
    });

    it('preserves a collapsed disclosure', () => {
        expect(resolveDisclosure(false, 'close'))
            .toBe(false);
    });

    it('toggles a collapsed disclosure', () => {
        expect(resolveDisclosure(false, 'toggle'))
            .toBe(true);
    });

    it('toggles an expanded disclosure', () => {
        expect(resolveDisclosure(true, 'toggle'))
            .toBe(false);
    });
});