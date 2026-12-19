import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useActionActivation } from '../../../shared/react/use-action-activation.js';
import { useActionState } from '../../../shared/react/use-action-state.js';

function Activation({ mode }: { mode: string }) {
  const [events, setEvents] = useState<string[]>([]);
  const disabled = mode === 'disabled';
  const ariaDisabled = mode === 'aria-disabled';
  const activate = useActionActivation({
    disabled,
    ariaDisabled,
    onClick(event) {
      setEvents(previous => [...previous, 'click']);
      if (mode === 'cancel') event.preventDefault();
      if (mode === 'disable-on-click') event.currentTarget.disabled = true;
    },
    onActivate: () => setEvents(previous => [...previous, 'activate']),
  });
  return (
    <fieldset disabled={mode === 'fieldset'}>
      <button disabled={disabled} aria-disabled={ariaDisabled} onClick={activate}>{mode}</button>
      <output>{events.join(',')}</output>
    </fieldset>
  );
}

function State({ mode }: { mode: 'controlled' | 'default' | 'fallback' }) {
  const [external, setExternal] = useState(mode === 'default');
  const [changes, setChanges] = useState<boolean[]>([]);
  const state = useActionState({
    fallback: false,
    ...(mode === 'controlled' && { value: external }),
    ...(mode === 'default' && { defaultValue: external }),
    onChange: next => setChanges(previous => [...previous, next]),
  });
  return (
    <section aria-label={mode}>
      <button onClick={() => setExternal(!external)}>Change prop</button>
      <button onClick={() => state.setValue(true)}>Set true</button>
      <button onClick={() => state.updateValue(current => !current)}>Toggle</button>
      <output>{String(state.value)}</output>
      <output>{changes.join(',')}</output>
    </section>
  );
}

createRoot(document.body.appendChild(document.createElement('main'))).render(
  <>
    {['enabled', 'cancel', 'disabled', 'aria-disabled', 'fieldset', 'disable-on-click'].map(mode =>
      <Activation key={mode} mode={mode} />
    )}
    <State mode="controlled" />
    <State mode="default" />
    <State mode="fallback" />
  </>,
);
