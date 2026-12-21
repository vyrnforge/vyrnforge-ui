import {
  createContext,
  createElement,
  forwardRef,
  useContext,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { toggleSingleSelection, toggleMultipleSelection } from '../../shared/behaviors/selection.js';
import { useActionActivation } from '../../shared/react/use-action-activation.js';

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
/** Exclusive pressed commands; an empty string represents no selection. */
export interface ToggleGroupSingleProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  type?: 'single';
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  children?: ReactNode;
}

/** Independent pressed commands with array-valued membership. */
export interface ToggleGroupMultipleProps extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> {
  type: 'multiple';
  value?: string[];
  defaultValue?: string[];
  onValueChange?(value: string[]): void;
  children?: ReactNode;
}

export type ToggleGroupRootProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;

function normalize(value: string | string[] | undefined, type: ToggleGroupType): string[] {
  const values = Array.from(new Set((typeof value === 'string' ? [value] : (value ?? [])).filter(Boolean)));
  return type === 'single' ? values.slice(0, 1) : values;
}

export const ToggleGroupRoot = forwardRef<HTMLDivElement, ToggleGroupRootProps>(function ToggleGroupRoot(input, ref) {
  const { type, value, defaultValue, onValueChange, children, ...props } = input;
  const [internal, setInternal] = useState(() => normalize(defaultValue, type ?? 'single'));
  const group = useMemo<ToggleGroupContextValue>(() => {
    const values = normalize(value ?? internal, type ?? 'single');
    return {
      values,
      toggle(item) {
        if (!item) return;
        if (type === 'multiple') {
          const next = toggleMultipleSelection(values, item);
          if (value === undefined) setInternal([...next]);
          onValueChange?.([...next]);
        } else {
          const next = toggleSingleSelection(values[0] ?? null, item);
          if (value === undefined) setInternal(next === null ? [] : [next]);
          onValueChange?.(next ?? '');
        }
      },
    };
  }, [internal, type, value, onValueChange]);
  return createElement(
    ToggleGroupContext.Provider,
    { value: group },
    createElement('div', { ...props, ref, role: 'group', 'data-vf-toggle-group-root': '' }, children),
  );
});
export interface ToggleGroupItemProps extends Omit<ComponentPropsWithoutRef<'button'>, 'value'> {
  value: string;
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
