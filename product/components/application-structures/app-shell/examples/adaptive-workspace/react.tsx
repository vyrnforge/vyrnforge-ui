import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { AdaptiveWorkspace } from './workspace';
import './example.css';

createRoot(document.getElementById('root')!).render(<AdaptiveWorkspace />);
