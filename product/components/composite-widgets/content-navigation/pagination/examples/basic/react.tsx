import { createRoot } from 'react-dom/client';
import { Example, paginationDefaults } from './pagination-demo';

const query = new URLSearchParams(window.location.search);
const requestedTotal = Number(query.get('total'));
const total =
  Number.isSafeInteger(requestedTotal) && requestedTotal >= 1 && requestedTotal <= 1000000 ? requestedTotal : 10;
const requestedPage = Number(query.get('page'));
const page =
  Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= total
    ? requestedPage
    : Math.min(2, total);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <Example
      initial={{
        ...paginationDefaults,
        total,
        page,
        neighbors: total === 10 ? '1' : '2',
        firstLast: total === 10,
        jump: total === 10 ? 'direct' : 'range',
        presentation: 'numbered',
      }}
      landmark="Pagination"
    />,
  );
}
