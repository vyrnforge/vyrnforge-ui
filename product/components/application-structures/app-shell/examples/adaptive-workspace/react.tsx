import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { AdaptiveWorkspace } from './workspace';
// Explicitly load the public styles required by this complete consumer example.
import '@vyrnforge/web/styles.css';
import './example.css';

createRoot(document.getElementById('root')!).render(<AdaptiveWorkspace />);
