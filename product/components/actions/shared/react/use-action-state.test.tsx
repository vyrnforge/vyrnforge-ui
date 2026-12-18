import {
    act,
    renderHook,
} from '@testing-library/react';

import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { useActionState } from './use-action-state.js';

describe('useActionState', () => {
    it('initializes from the fallback', () => {
        const { result } = renderHook(() =>
            useActionState({ fallback: false }),
        );

        expect(result.current.value).toBe(false);
        expect(result.current.controlled).toBe(false);
    });

    it('initializes from the default value', () => {
        const { result } = renderHook(() =>
            useActionState({
                defaultValue: true,
                fallback: false,
            }),
        );

        expect(result.current.value).toBe(true);
    });

    it('updates uncontrolled state', () => {
        const onChange = vi.fn();

        const { result } = renderHook(() =>
            useActionState({
                fallback: false,
                onChange,
            }),
        );

        act(() => {
            result.current.setValue(true);
        });

        expect(result.current.value).toBe(true);
        expect(onChange).toHaveBeenCalledWith(true);
    });

    it('preserves controlled state', () => {
        const onChange = vi.fn();

        const { result } = renderHook(() =>
            useActionState({
                value: false,
                fallback: false,
                onChange,
            }),
        );

        act(() => {
            result.current.setValue(true);
        });

        expect(result.current.value).toBe(false);
        expect(onChange).toHaveBeenCalledWith(true);
    });

    it('ignores unchanged values', () => {
        const onChange = vi.fn();

        const { result } = renderHook(() =>
            useActionState({
                fallback: false,
                onChange,
            }),
        );

        act(() => {
            result.current.setValue(false);
        });

        expect(onChange).not.toHaveBeenCalled();
    });

    it('responds to external value changes', () => {
        const { result, rerender } = renderHook(
            ({ value }) =>
                useActionState({
                    value,
                    fallback: false,
                }),
            {
                initialProps: { value: false },
            },
        );

        rerender({ value: true });

        expect(result.current.value).toBe(true);
    });

    it('ignores default changes after mount', () => {
        const { result, rerender } = renderHook(
            ({ defaultValue }) =>
                useActionState({
                    defaultValue,
                    fallback: false,
                }),
            {
                initialProps: { defaultValue: false },
            },
        );

        rerender({ defaultValue: true });

        expect(result.current.value).toBe(false);
    });
});