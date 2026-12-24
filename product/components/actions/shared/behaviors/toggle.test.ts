import { describe, expect, it } from 'vitest';

import { togglePressed } from './toggle.js';

describe('action toggle', () => {
    it('presses an unpressed action', () => {
        expect(togglePressed(false)).toBe(true);
    });

    it('releases a pressed action', () => {
        expect(togglePressed(true)).toBe(false);
    });

    it.each([true, false])(
        'restores %s after two transitions',
        (pressed) => {
            expect(
                togglePressed(togglePressed(pressed)),
            ).toBe(pressed);
        },
    );
});