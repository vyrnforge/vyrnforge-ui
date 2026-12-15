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
const componentSurface=document.querySelector('#insight-component-surface');
if([...componentSurface.options].some(option=>option.value==='react')) componentSurface.value='react';
function applyComponentSurface() {
  for(const cell of document.querySelectorAll('[data-explorer-surface]')) cell.hidden=componentSurface.value!=='all'&&cell.dataset.explorerSurface!==componentSurface.value;
}
componentSurface.addEventListener('change',applyComponentSurface);
applyComponentSurface();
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

const bundleControls = document.querySelector('#insight-bundle-controls');
if (bundleControls) {
  const query = document.querySelector('#insight-bundle-filter');
  const rows = [...document.querySelectorAll('[data-insight-bundle]')];
  const filters=[['surface','surface'],['route','route'],['build','build'],['peer','peer']].map(([id,key])=>({control:document.querySelector('#insight-bundle-'+id),key}));
  const encoding=document.querySelector('#insight-bundle-encoding');
  function applyEncoding(){for(const cell of document.querySelectorAll('[data-bundle-format]')) cell.hidden=cell.dataset.bundleFormat!==encoding.value;}
  encoding.addEventListener('change',applyEncoding);
  applyEncoding();
  const status = document.querySelector('#insight-bundle-status');
  const prev = document.querySelector('#insight-bundle-prev'), next = document.querySelector('#insight-bundle-next');
  let index = 0;
  const pageSize = 25;
  function apply() {
    const matching = rows.filter(row=>row.textContent.toLowerCase().includes(query.value.trim().toLowerCase())&&filters.every(({control,key})=>control.value==='all'||row.dataset[key]===control.value));
    const last = Math.max(0,Math.ceil(matching.length/pageSize)-1);
    index = Math.min(index,last);
    const visible = new Set(matching.slice(index*pageSize,(index+1)*pageSize));
    rows.forEach(row=>{row.hidden=!visible.has(row);});
    status.textContent = matching.length ? (index*pageSize+1)+'–'+Math.min(matching.length,(index+1)*pageSize)+' of '+matching.length+' scenarios' : 'No matching scenarios';
    prev.disabled = index===0; next.disabled = index>=last;
  }
  query.addEventListener('input',()=>{index=0;apply();});
  for(const {control} of filters) control.addEventListener('change',()=>{index=0;apply();});
  prev.addEventListener('click',()=>{index--;apply();});
  next.addEventListener('click',()=>{index++;apply();});
  bundleControls.hidden=false;apply();
}

const sectionLinks=[...document.querySelectorAll('.insight-nav a[href^="#"]')];
function updateSectionLocation(){const hash=location.hash||'#overview';for(const link of sectionLinks){if(link.hash===hash)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
window.addEventListener('hashchange',updateSectionLocation);updateSectionLocation();
