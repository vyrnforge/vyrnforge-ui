import { createRoot } from 'react-dom/client';
import { Switch } from '@vyrnforge/react/switch';
import { Flow } from '@vyrnforge/react/layout';
import { Icon } from '@vyrnforge/react/icon';
import { checkIcon } from '@vyrnforge/icons/check';
import { closeIcon } from '@vyrnforge/icons/close';

function App() {
  return (
    <Flow gap="sm" align="start">
      <Switch label="Small" size="sm" />
      <Switch label="Rounded outline" shape="rounded" variant="outlined" defaultChecked />
      <Switch label="Large square" size="lg" shape="square" color="success" defaultChecked />
      <Switch label="Privacy" thumbArtwork={{ checked: <Icon icon={checkIcon} />, unchecked: <Icon icon={closeIcon} /> }} />
      <Switch label="Availability" trackLabels={{ checked: 'On', unchecked: 'Off' }} defaultChecked />
      <Switch label="Saving preferences" loading defaultChecked />
      <Switch label="Managed by organization" readOnly defaultChecked />
      <Switch label="Unavailable" disabled defaultChecked />
    </Flow>
  );
}

createRoot(document.querySelector('#root')!).render(<App />);
