import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellBody, AppShellHeader, AppShellMain } from '@vyrnforge/react/app-shell';
import { Text } from '@vyrnforge/react/text';
import { RecordManagement } from '../adaptive-workspace/workspace';
import '@vyrnforge/web/styles.css';
import './example.css';

function App() {
  return (
    <AppShell>
      <AppShellHeader><Text as="strong" variant="label-md">Record review</Text></AppShellHeader>
      <AppShellBody>
        <AppShellMain>
          <RecordManagement />
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}

createRoot(document.querySelector('#root')!).render(<App />);
