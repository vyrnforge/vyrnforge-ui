import {
  createContext,
  createElement,
  forwardRef,
  useContext,
  useMemo,
  type ComponentPropsWithoutRef,
} from 'react';
import { toggleSingleSelection, toggleMultipleSelection } from '../../shared/behaviors/selection.js';
import { useActionActivation } from '../../shared/react/use-action-activation.js';
import { useActionState } from '../../shared/react/use-action-state.js';

export type ToggleGroupType = 'single' | 'multiple';
interface ToggleGroupContextValue {
  values: string[];
  toggle(value: string): void;
}
const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);
function useToggleGroup() {
  const group = useContext(ToggleGroupContext);
  if (!group) throw new Error('ToggleGroupItem must be inside ToggleGroupRoot.');
  return group;
}
interface ToggleGroupContainerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  /** @deprecated The root always exposes role="group". Use aria-label or aria-labelledby to name it. */
  role?: ComponentPropsWithoutRef<'div'>['role'];
}

/** Exclusive pressed commands; an empty string represents no selection. */
export interface ToggleGroupSingleProps extends ToggleGroupContainerProps {
  type?: 'single';
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
}

/** Independent pressed commands with array-valued membership. */
export interface ToggleGroupMultipleProps extends ToggleGroupContainerProps {
  type: 'multiple';
  value?: string[];
  defaultValue?: string[];
  onValueChange?(value: string[]): void;
}

export type ToggleGroupRootProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;

function normalize(value: string | string[] | undefined, type: ToggleGroupType): string[] {
  const values = Array.from(new Set((typeof value === 'string' ? [value] : (value ?? [])).filter(Boolean)));
  return type === 'single' ? values.slice(0, 1) : values;
}

export const ToggleGroupRoot = forwardRef<HTMLDivElement, ToggleGroupRootProps>(function ToggleGroupRoot(input, ref) {
  const { type, value, defaultValue, onValueChange, children, ...props } = input;
  const controlledValue = useMemo(
    () => (value === undefined ? undefined : normalize(value, type ?? 'single')),
    [type, value],
  );
  const initial = useMemo(() => normalize(defaultValue, type ?? 'single'), [defaultValue, type]);
  const { value: selection, updateValue } = useActionState<string[]>({
    ...(controlledValue !== undefined && { value: controlledValue }),
    defaultValue: initial,
    fallback: [],
  });
  const group = useMemo<ToggleGroupContextValue>(() => {
    const values = type === 'multiple' ? selection : selection.slice(0, 1);
    return {
      values,
      toggle(item) {
        if (!item) return;
        if (type === 'multiple') {
          const next = updateValue((current) => [...toggleMultipleSelection(current, item)]);
          onValueChange?.([...next]);
        } else {
          const next = updateValue((current) => {
            const selected = toggleSingleSelection(current[0] ?? null, item);
            return selected === null ? [] : [selected];
          });
          onValueChange?.(next[0] ?? '');
        }
      },
    };
  }, [selection, type, updateValue, onValueChange]);
  return createElement(
    ToggleGroupContext.Provider,
    { value: group },
    createElement('div', { ...props, ref, role: 'group', 'data-vf-toggle-group-root': '' }, children),
  );
});
export interface ToggleGroupItemProps extends Omit<ComponentPropsWithoutRef<'button'>, 'value'> {
  value: string;
  /** @deprecated Items always use type="button". Use a separate submit or reset control. */
  type?: ComponentPropsWithoutRef<'button'>['type'];
  /** @deprecated Set value or defaultValue on ToggleGroupRoot to control pressed state. */
  'aria-pressed'?: ComponentPropsWithoutRef<'button'>['aria-pressed'];
}
export const ToggleGroupItem = forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem(
  { value, disabled, onClick, ...props },
  ref,
) {
  const group = useToggleGroup();
  const pressed = group.values.includes(value);
  const handleClick = useActionActivation({
    ...(disabled !== undefined && { disabled }),
    ...(onClick && { onClick }),
    onActivate: () => group.toggle(value),
  });
  return createElement('button', {
    ...props,
    ref,
    type: 'button',
    disabled,
    'aria-pressed': pressed,
    'data-vf-value': value,
    'data-vf-toggle-group-item': '',
    'data-vf-state': pressed ? 'on' : 'off',
    onClick: handleClick,
  });
});
