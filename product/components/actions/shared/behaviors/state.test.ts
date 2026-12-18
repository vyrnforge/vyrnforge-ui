import { describe, expect, it } from 'vitest';

import {
    isControlled,
    resolveInitialState,
    resolveState,
} from './state.js';

describe('action state', () => {
    it('treats undefined as uncontrolled', () => {
        expect(isControlled(undefined)).toBe(false);
    });

    it.each([false, null, 0, '', []])(
        'recognizes %j as a controlled value',
        (value) => {
            expect(isControlled(value)).toBe(true);
        },
    );

    it('resolves the default value', () => {
        expect(resolveInitialState(false, true))
            .toBe(false);
    });

    it('uses fallback when default is omitted', () => {
        expect(resolveInitialState(undefined, false))
            .toBe(false);
    });

    it('resolves uncontrolled state', () => {
        expect(resolveState(undefined, true)).toEqual({
            value: true,
            controlled: false,
        });
    });

    it('prioritizes controlled state', () => {
        expect(resolveState(false, true)).toEqual({
            value: false,
            controlled: true,
        });
    });

    it('preserves controlled empty selection', () => {
        expect(resolveState(null, 'item-1')).toEqual({
            value: null,
            controlled: true,
        });
    });

    it('preserves array identity', () => {
        const value = ['item-1'];

        expect(resolveState(value, []).value)
            .toBe(value);
    });
});