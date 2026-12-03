import { createRoot } from 'react-dom/client';
import { Example, paginationDefaults } from './pagination-demo';

const query = new URLSearchParams(window.location.search);
const requestedTotal = Number(query.get('total'));
const total =
  Number.isSafeInteger(requestedTotal) && requestedTotal >= 1 && requestedTotal <= 1000000 ? requestedTotal : 10;
const requestedSize = query.get('size');
const pageSize =
  requestedSize === '10' || requestedSize === '25' || requestedSize === '50' || requestedSize === '100'
    ? requestedSize
    : 'off';
const requestedItems = query.has('items') ? Number(query.get('items')) : 3000;
const itemCount =
  Number.isSafeInteger(requestedItems) && requestedItems >= 0 && requestedItems <= 10000000 ? requestedItems : 3000;
const pageLimit = pageSize === 'off' ? total : Math.max(1, Math.ceil(itemCount / Number(pageSize)));
const requestedPage = Number(query.get('page'));
const page =
  Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= pageLimit
    ? requestedPage
    : Math.min(2, pageLimit);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <Example
      initial={{
        ...paginationDefaults,
        total,
        page,
        pageSize,
        itemCount,
        neighbors: '1',
        firstLast: pageSize === 'off' && total === 10,
        jump: pageSize === 'off' && total === 10 ? 'static' : 'inline',
        presentation: 'numbered',
      }}
      landmark="Pagination"
    />,
  );
}
