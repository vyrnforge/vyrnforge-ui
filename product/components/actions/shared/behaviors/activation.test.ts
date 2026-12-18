import { describe, expect, it } from 'vitest';

import { canActivate } from './activation.js';

describe('action activation', () => {
    it('allows activation by default', () => {
        expect(canActivate({})).toBe(true);
    });

    it('allows explicitly enabled actions', () => {
        expect(canActivate({
            disabled: false,
            ariaDisabled: false,
            defaultPrevented: false,
        })).toBe(true);
    });

    it('blocks disabled actions', () => {
        expect(canActivate({
            disabled: true,
        })).toBe(false);
    });

    it('blocks aria-disabled actions', () => {
        expect(canActivate({
            ariaDisabled: true,
        })).toBe(false);
    });

    it('blocks prevented events', () => {
        expect(canActivate({
            defaultPrevented: true,
        })).toBe(false);
    });

    it('blocks combined restrictions', () => {
        expect(canActivate({
            disabled: true,
            ariaDisabled: true,
            defaultPrevented: true,
        })).toBe(false);
    });
});