import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { resolveInitialState, resolveState } from '../behaviors/state.js';

export interface UseActionStateOptions<T> {
  value?: T;
  defaultValue?: T;
  fallback: T;
  onChange?: (value: T) => void;
}

export interface UseActionStateResult<T> {
  readonly value: T;
  readonly controlled: boolean;
  setValue: (value: T) => void;
  /** Return the requested value, even when a controlled parent can reject it. */
  updateValue: (transition: (current: T) => T) => T;
}

export function useActionState<T>({
  value,
  defaultValue,
  fallback,
  onChange,
}: UseActionStateOptions<T>): UseActionStateResult<T> {
  const [internal, setInternal] = useState<T>(() => resolveInitialState(defaultValue, fallback));
  const { value: committed, controlled } = resolveState(value, internal);
  const latest = useRef(committed);

  useLayoutEffect(() => {
    latest.current = committed;
  }, [committed]);

  const updateValue = useCallback(
    (transition: (current: T) => T) => {
      // Only uncontrolled requests can advance state between React commits.
      const current = controlled ? committed : latest.current;
      const next = transition(current);
      if (Object.is(current, next)) return current;
      if (!controlled) {
        latest.current = next;
        setInternal(() => next);
      }
      onChange?.(next);
      return next;
    },
    [committed, controlled, onChange],
  );

  const setValue = useCallback(
    (next: T) => {
      updateValue(() => next);
    },
    [updateValue],
  );
  return { value: committed, controlled, setValue, updateValue };
}
