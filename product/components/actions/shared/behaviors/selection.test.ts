import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    isSingleSelected,
    isMultipleSelected,
    toggleSingleSelection,
    toggleMultipleSelection,
    normalizeMultipleSelection,
} from './selection.js';

describe('single selection', () => {
    it('selects an unselected key', () => {
        expect(
            toggleSingleSelection(null, 'a'),
        ).toBe('a');
    });

    it('replaces the selected key', () => {
        expect(
            toggleSingleSelection('a', 'b'),
        ).toBe('b');
    });

    it('clears optional selection', () => {
        expect(
            toggleSingleSelection('a', 'a'),
        ).toBeNull();
    });

    it('preserves required selection', () => {
        expect(
            toggleSingleSelection('a', 'a', true),
        ).toBe('a');
    });

    it('supports zero and empty string keys', () => {
        expect(isSingleSelected(0, 0)).toBe(true);
        expect(isSingleSelected('', '')).toBe(true);
    });

    it('distinguishes numeric and string keys', () => {
        expect(
            isSingleSelected<string | number>(1, '1'),
        ).toBe(false);
    });

    it('uses consistent numeric equality', () => {
        expect(
            isSingleSelected(NaN, NaN),
        ).toBe(true);

        expect(
            isSingleSelected(0, -0),
        ).toBe(true);
    });
});

describe('multiple selection', () => {
    it('appends new keys without mutation', () => {
        const current = Object.freeze(['a']);

        expect(
            toggleMultipleSelection(current, 'b'),
        ).toEqual(['a', 'b']);

        expect(current).toEqual(['a']);
    });

    it('removes selected keys', () => {
        expect(
            toggleMultipleSelection(['a', 'b'], 'a'),
        ).toEqual(['b']);
    });

    it('allows clearing optional selection', () => {
        expect(
            toggleMultipleSelection(['a'], 'a'),
        ).toEqual([]);
    });

    it('preserves required selection and identity', () => {
        const current = ['a'];

        expect(
            toggleMultipleSelection(current, 'a', true),
        ).toBe(current);
    });

    it('allows removing non-final required keys', () => {
        expect(
            toggleMultipleSelection(
                ['a', 'b'],
                'a',
                true,
            ),
        ).toEqual(['b']);
    });

    it('removes all occurrences of a selected key', () => {
        expect(
            toggleMultipleSelection(
                ['a', 'a', 'b'],
                'a',
            ),
        ).toEqual(['b']);
    });

    it('uses consistent NaN equality', () => {
        expect(
            isMultipleSelected([NaN], NaN),
        ).toBe(true);

        expect(
            toggleMultipleSelection([NaN, 1], NaN),
        ).toEqual([1]);
    });
});

describe('selection normalization', () => {
    it('removes duplicates while preserving order', () => {
        expect(
            normalizeMultipleSelection(
                ['b', 'a', 'b', 'c', 'a'],
            ),
        ).toEqual(['b', 'a', 'c']);
    });

    it('preserves the reference of unique values', () => {
        const current = ['a', 'b'];

        expect(
            normalizeMultipleSelection(current),
        ).toBe(current);
    });

    it('preserves distinct string and numeric keys', () => {
        expect(
            normalizeMultipleSelection([1, '1', 1]),
        ).toEqual([1, '1']);
    });

    it('normalizes repeated NaN keys', () => {
        expect(
            normalizeMultipleSelection([NaN, NaN]),
        ).toEqual([NaN]);
    });
});