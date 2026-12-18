import { loadStudioPage } from '../features/developer-studio/recipe-registry.ts';
import { hydrateRoot } from 'react-dom/client';
import { ReactReferencePage } from './DocumentationPage.tsx';
import type { PageData } from './page-model.ts';
const root=document.getElementById('vf-react-root');
const payload=document.getElementById('vf-react-page-data');
if(root && payload?.textContent) {
  const props:PageData=JSON.parse(payload.textContent);
  await loadStudioPage(props.links.studioPage);
  hydrateRoot(root,<ReactReferencePage {...props}/>,{onRecoverableError(error){console.error('React documentation hydration:',error);}});
}
