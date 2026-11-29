import { createRoot } from 'react-dom/client';
import { Fab } from '@vyrnforge/react/button';
import { Flow, Float } from '@vyrnforge/react/layout';
import { Icon } from '@vyrnforge/react/icon';
import { bookmarkIcon } from '@vyrnforge/icons/bookmark';

function App() {
  return (
    <Flow gap="lg">
      <Flow direction="inline" wrap="wrap" align="center">
        <Fab size="sm" aria-label="Small bookmark"><Icon icon={bookmarkIcon} /></Fab>
        <Fab aria-label="Bookmark"><Icon icon={bookmarkIcon} /></Fab>
        <Fab size="lg" shape="round" aria-label="Large bookmark"><Icon icon={bookmarkIcon} /></Fab>
      </Flow>
      <Flow direction="inline" wrap="wrap">
        <Fab extended><Icon icon={bookmarkIcon} /> Save bookmark</Fab>
        <Fab extended variant="secondary" shape="round">Save bookmark <Icon icon={bookmarkIcon} /></Fab>
        <Fab loading aria-label="Saving"><Icon icon={bookmarkIcon} /></Fab>
        <Fab disabled aria-label="Unavailable"><Icon icon={bookmarkIcon} /></Fab>
      </Flow>
      <section aria-label="Local floating action" style={{ position: 'relative', minHeight: '12rem', border: '1px solid currentColor' }}>
        <Float><Fab aria-label="Save in region"><Icon icon={bookmarkIcon} /></Fab></Float>
      </section>
    </Flow>
  );
}
createRoot(document.querySelector('#root')!).render(<App />);
