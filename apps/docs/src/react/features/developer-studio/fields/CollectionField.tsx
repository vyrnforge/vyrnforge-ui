import { useEffect, useRef, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Button } from '@vyrnforge/react/button';
import { createCollectionItem, isCollectionValue } from '../../../../../playground-config.mjs';
import type { CollectionItem, Field, Value } from '../../../../../playground-config.mjs';
import { ScalarFieldEditor, fieldDescription } from './ScalarFieldEditor.tsx';
import type { FieldPresentation } from './ScalarFieldEditor.tsx';
import type { EditorProps } from './types.ts';
import { fieldAvailable, editorMinimum, editorMaximum, editorStep, editorSampleLabel } from '../state/field-state.ts';

function ItemEditor({ field, item, id, disabled, update, presentation }: { field: Field; item: CollectionItem; id: string; disabled: boolean; update: (key: string, value: Value) => void; presentation: FieldPresentation }) {
  const props: EditorProps = { field, id, value: item.values[field.key] ?? field.default, disabled: disabled || !fieldAvailable(field,item.values),
    resolvedMin: editorMinimum(field, item.values), resolvedMax: editorMaximum(field, item.values), resolvedStep: editorStep(field, item.values), sampleLabel: editorSampleLabel(field, item.values),
    ...fieldDescription(field, id, presentation), update: value => update(field.key, value) };
  return <ScalarFieldEditor {...props} presentation={presentation} />;
}

/** Reusable bounded collection editor. The Studio reducer owns all item data;
 * local state owns only editor expansion and focus restoration. */
export function CollectionField({ field, value, disabled, id, description, describedBy, update, presentation = {} }: EditorProps & { presentation?: FieldPresentation }) {
  const items = isCollectionValue(value) ? value : [];
  const [expanded, setExpanded] = useState<string | null>(null);
  const serial = useRef(0);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const addButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<{ itemId: string } | { add: true } | null>(null);
  const active = items.some(item => item.id === expanded) ? expanded : null;
  useEffect(() => {
    if (pendingFocus.current === null) return;
    if ('add' in pendingFocus.current) addButton.current?.focus();
    else editButtons.current.get(pendingFocus.current.itemId)?.focus();
    pendingFocus.current = null;
  }, [items]);
  const name = (item: CollectionItem, index: number) => {
    const label = field.itemLabelKey ? item.values[field.itemLabelKey] : undefined;
    return typeof label === 'string' && label.trim() ? label.trim() : 'Item ' + (index + 1);
  };
  const add = () => {
    let itemId: string;
    do { itemId = 'item-' + ++serial.current; } while (items.some(item => item.id === itemId));
    setExpanded(itemId);
    pendingFocus.current = { itemId };
    update([...items, createCollectionItem(field, itemId)]);
  };
  const remove = (index: number) => {
    const next = items.filter((_, i) => i !== index);
    const target = next[Math.min(index, next.length - 1)]?.id;
    setExpanded(null);
    pendingFocus.current = target ? { itemId: target } : { add: true };
    update(next);
  };
  const move = (index: number, delta: number) => {
    const next = [...items];
    const item = next[index];
    if (!item || index + delta < 0 || index + delta >= next.length) return;
    next.splice(index, 1);
    next.splice(index + delta, 0, item);
    pendingFocus.current = { itemId: item.id };
    update(next);
  };
  return <Flow gap="xs" className="vf-docs-playground-field" role="group" aria-labelledby={id + '-label'} aria-describedby={describedBy}>
    <Flow direction="inline" wrap="wrap" align="center" justify="space-between" gap="xs">
      <Text as="span" variant="label-md" id={id + '-label'}>{field.label}</Text>
      <Button ref={addButton} size="sm" variant="secondary" disabled={disabled || items.length >= (field.maxItems ?? 8)} onClick={add}>Add item</Button>
    </Flow>
    <Flow as="ol" gap="xs" className="vf-docs-collection-items">
      {items.map((item, index) => {
        const label = name(item, index);
        const open = active === item.id;
        const itemId = id + '-' + item.id;
        return <li key={item.id} className="vf-docs-collection-item">
          <Flow gap="xs">
            <Flow direction="inline" align="center" justify="space-between" gap="xs">
              <Text as="span" variant="body-sm" className="vf-docs-collection-label">{label}</Text>
              <Button ref={node => { if (node) editButtons.current.set(item.id, node); else editButtons.current.delete(item.id); }}
                size="sm" variant="ghost" disabled={disabled} aria-label={'Edit item ' + (index + 1) + ': ' + label}
                aria-expanded={open} aria-controls={open ? itemId : undefined} onClick={() => setExpanded(open ? null : item.id)}>{open ? 'Done' : 'Edit'}</Button>
            </Flow>
            {open && <Flow id={itemId} gap="sm">
              {(field.itemFields ?? []).filter(entry => !field.itemPreviewOwnedKeys?.includes(entry.key) && (!entry.hideWhenUnavailable || fieldAvailable(entry,item.values))).map(entry => <ItemEditor key={entry.key} field={entry} item={item} id={itemId + '-' + entry.key} disabled={disabled} presentation={presentation}
                update={(key, next) => {
                  if (isCollectionValue(next)) return;
                  update(items.map(existing => existing.id === item.id ? { ...existing, values: { ...existing.values, [key]: next } } : existing));
                }} />)}
              <Flow direction="inline" wrap="wrap" gap="xs">
                <Button size="sm" variant="secondary" disabled={disabled || index===0} aria-label={'Move item ' + (index+1) + ' up'} onClick={() => move(index,-1)}>Up</Button>
                <Button size="sm" variant="secondary" disabled={disabled || index===items.length-1} aria-label={'Move item ' + (index+1) + ' down'} onClick={() => move(index,1)}>Down</Button>
                <Button size="sm" variant="ghost" disabled={disabled || items.length<=(field.minItems ?? 1)} aria-label={'Remove item ' + (index+1)} onClick={() => remove(index)}>Remove</Button>
              </Flow>
            </Flow>}
          </Flow>
        </li>;
      })}
    </Flow>
    {description}
  </Flow>;
}
