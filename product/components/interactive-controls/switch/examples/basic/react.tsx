import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Switch } from '@vyrnforge/react/switch';

function App() {
  const [notifications, setNotifications] = useState(true);
  return <Switch label="Notifications" name="notifications" checked={notifications}
    onCheckedChange={setNotifications} />;
}

createRoot(document.querySelector('#root')!).render(<App />);
