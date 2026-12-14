const theme = document.querySelector('#insight-theme');
const media = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  document.documentElement.dataset.vfTheme = theme.value === 'system' ? (media.matches ? 'dark' : 'light') : theme.value;
}
try {
  const preferred = localStorage.getItem('vf-docs-theme');
  if (['light','dark','system'].includes(preferred)) theme.value = preferred;
} catch { /* Preferences are optional. */ }
theme.addEventListener('change', () => {
  applyTheme();
  try { localStorage.setItem('vf-docs-theme', theme.value); } catch { /* Preferences are optional. */ }
});
media.addEventListener('change', applyTheme);
applyTheme();
const filter = document.querySelector('#insight-filter');
const rows = [...document.querySelectorAll('[data-insight-component]')];
const status = document.querySelector('#insight-filter-status');
document.querySelector('#insight-filter-control').hidden = false;
function applyFilter() {
  const query = filter.value.trim().toLowerCase();
  let visible = 0;
  for (const row of rows) {
    row.hidden = !row.querySelector('th').textContent.toLowerCase().includes(query);
    if (!row.hidden) visible++;
  }
  status.textContent = visible + ' of ' + rows.length + ' components';
}
filter.addEventListener('input', applyFilter);
applyFilter();
