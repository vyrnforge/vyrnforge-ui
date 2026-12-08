import { test, expect } from '@playwright/test';
import { leadersConflict } from '../../measurement-callout-routing.mjs';

// Success captures are review aids, not screenshot comparison oracles.
// Keep the complete assertion matrix; use representative captures by default.
// An explicit visual review can still collect every affected owner.
const fullVisualReview = process.env.VF_DOCS_VISUAL_REVIEW === '1';

test('Button measures the real box model independently of the component relationships', async ({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const playground=page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('button',{name:'With icon',exact:true}).click();
  const inspectorToggle=playground.getByRole('button',{name:'Inspect measurements',exact:true});
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','false');
  await expect(playground.getByRole('checkbox',{name:'Margin',exact:true})).toHaveCount(0);
  const specimen=playground.getByRole('region',{name:'Button preview'}).locator('[data-vf-button]');
  await specimen.click();
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
  await inspectorToggle.click();
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','true');
  const measurements=playground.getByRole('region',{name:'Live measurements'});
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
  await expect(measurements.getByRole('heading',{name:'Button measurements'})).toBeVisible();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
  for(const side of ['top','right','bottom','left']) {
    const marker=measurements.locator('[data-vf-docs-measurement-measure="padding-'+side+'"]');
    await expect.poll(async()=>Number(await marker.getAttribute('data-vf-docs-measurement-value'))).toBe(await specimen.evaluate((node,key)=>parseFloat(getComputedStyle(node).getPropertyValue('padding-'+key)),side));
  }
  await expect(measurements.getByRole('checkbox',{name:'Margin',exact:true})).toBeVisible();
  await measurements.getByRole('checkbox',{name:'Margin',exact:true}).check();
  await measurements.getByRole('checkbox',{name:'Padding',exact:true}).uncheck();
  await expect(measurements.locator('[data-vf-docs-measurement-layer="padding"]')).toHaveCount(0);
  await measurements.getByRole('checkbox',{name:'Padding',exact:true}).check();
  await expect(measurements.locator('[data-vf-docs-measurement-layer="padding"]')).toHaveCount(4);
  const size=await measurements.locator('[data-vf-docs-measurement-size]').textContent();
  await measurements.getByRole('button',{name:'Magnification 1×',exact:true}).click();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
  await measurements.getByRole('button',{name:'Magnification 2×',exact:true}).click();
  await expect(measurements.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
  await expect(measurements.getByRole('region',{name:'Component relationships'})).toHaveCount(0);
  await measurements.screenshot({path:testInfo.outputPath('button-live-box-model.png'),animations:'disabled'});
  await inspectorToggle.click();
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','false');
  await expect(playground.getByRole('checkbox',{name:'Margin',exact:true})).toHaveCount(0);
  await expect(specimen).toBeVisible();
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
});


test('Intrinsic Checkbox and Avatar measurements retain CSS geometry at real magnification', async ({page},testInfo)=>{
  for(const id of ['checkbox','avatar']){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const playground=page.locator('[data-vf-docs-component-playground]');
      const measurements=playground.getByRole('region',{name:'Live measurements'});
      const specimen=playground.getByRole('region',{name:/ preview$/}).locator('[data-vf-'+id+']');
      await expect(specimen).toHaveCount(1);
      await expect(playground.getByRole('region',{name:'Component relationships'})).toBeVisible();
      await expect(playground.getByText(/anatomy/i)).toHaveCount(0);
      const size=measurements.locator('[data-vf-docs-measurement-size]');
      await measurements.getByRole('button',{name:'Measurement SM',exact:true}).click();
      const cssSize=await specimen.evaluate(node=>{
        const css=getComputedStyle(node);return parseFloat(css.width)+' × '+parseFloat(css.height)+' CSS px';
      });
      await expect(size).toHaveText(cssSize);
      for(const factor of [1,2]){
        await measurements.getByRole('button',{name:'Magnification '+factor+'×',exact:true}).click();
        await expect(measurements.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification',String(factor));
        await expect.poll(()=>specimen.evaluate(node=>{
          const r=node.getBoundingClientRect(), css=getComputedStyle(node);
          return Math.round(r.width/parseFloat(css.width)*100)/100;
        })).toBe(factor);
        await expect(size).toHaveText(cssSize);
      }
      if(id==='checkbox'){
        const indicator=measurements.locator('[data-vf-docs-measurement-overview-fact="indicator"] dd');
        await expect(indicator).toHaveText(await specimen.evaluate(node=>{
          const css=getComputedStyle(node,'::before');return css.width+' × '+css.height+' (CSS)';
        }));
        await expect(measurements.locator('[data-vf-docs-measurement-overview-shape="indicator"]')).toHaveCount(0);
        await specimen.focus();await specimen.press('Space');await expect(specimen).toBeChecked();
        await expect(playground.getByRole('region',{name:'Generated React usage'})).toContainText('defaultChecked');
      }else{
        await expect(measurements.locator('[data-vf-docs-measurement-overview-fact="initials"]')).not.toContainText('Not visible');
        await measurements.getByRole('button',{name:'Measurement Square',exact:true}).click();
        await expect(specimen).toHaveCSS('border-top-left-radius','0px');
      }
      await measurements.screenshot({path:testInfo.outputPath(id+'-intrinsic-measurements-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await playground.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await playground.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await expect(size).toHaveText(cssSize);
      const heading=playground.getByRole('region',{name:/ preview$/}).getByRole('heading',{name:'Preview',exact:true});
      await expect.poll(()=>heading.evaluate(node=>getComputedStyle(node).color)).toBe(await measurements.locator('.vf-docs-measurement-canvas').evaluate(node=>getComputedStyle(node).color));
      if(id==='checkbox'){
        await specimen.focus();
        await expect.poll(()=>specimen.evaluate(node=>{
          const text=node.closest('label').querySelector(':scope > [data-vf-text]');
          const a=node.getBoundingClientRect(), b=text.getBoundingClientRect(), css=getComputedStyle(node);
          const gap=Math.max(a.left-b.right,b.left-a.right);
          const scale=a.width/parseFloat(css.width);
          return gap >= (parseFloat(css.outlineWidth)+Math.max(0,parseFloat(css.outlineOffset)))*scale;
        })).toBe(true);
      }
      await measurements.screenshot({path:testInfo.outputPath(id+'-intrinsic-measurements-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});


test('Family measurement profiles preserve real native layout and conditional targets', async ({page},testInfo)=>{
  test.setTimeout(90_000);
  const formatBox=node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' px';};
  const routes=['radio','badge','chip','toggle-button'];
  for(const id of routes){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const preview=studio.getByRole('region',{name:/ preview$/});
      const readout=inspector.locator('[data-vf-docs-measurement-size]');
      const fact=name=>inspector.locator('[data-vf-docs-measurement-overview-fact="'+name+'"] dd');
      await expect(studio.getByRole('region',{name:/ preview$/})).toHaveCount(1);
      await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
      await expect(readout).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
      await studio.getByRole('tab',{name:'All properties'}).click();
      if(id==='radio'){
        const standard=preview.getByRole('radio',{name:'Standard'});
        const express=preview.getByRole('radio',{name:'Express'});
        await expect(fact('target')).toHaveText(await standard.evaluate(formatBox));
        await standard.focus();await standard.press('ArrowRight');await expect(express).toBeChecked();
        await expect(fact('checked')).toHaveText(await express.evaluate(formatBox));
        await studio.getByRole('radio',{name:'none',exact:true}).check();
        await expect(fact('checked')).toHaveText('No checked option');
        await expect(inspector.locator('[data-vf-docs-measurement-state]')).not.toContainText('mixed');
        await page.emulateMedia({forcedColors:'active'});
        await expect(fact('indicator')).toHaveText('Not rendered');
        await page.emulateMedia({forcedColors:'none'});
      }else if(id==='badge'){
        const indicator=preview.locator('[data-vf-badge-indicator]');
        await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
        await studio.getByRole('button',{name:'Status dot',exact:true}).click();
        await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
        await studio.getByRole('tab',{name:'All properties'}).click();
        await studio.getByRole('checkbox',{name:'Invisible',exact:true}).check();
        await expect(indicator).toBeHidden();await expect(fact('indicator')).toHaveText('Not visible');
        await studio.getByRole('checkbox',{name:'Invisible',exact:true}).uncheck();
        await expect(fact('indicator')).toHaveText(await indicator.evaluate(formatBox));
      }else if(id==='chip'){
        await studio.getByRole('button',{name:'Removable avatar',exact:true}).click();
        const remove=preview.getByRole('button',{name:'Remove Engineering'});
        await expect(fact('remove')).toHaveText(await remove.evaluate(formatBox));
        await remove.click();
        await expect(readout).toHaveText('Specimen not visible');
        await expect(preview.getByRole('button',{name:'Restore'})).toBeFocused();
        await preview.getByRole('button',{name:'Restore'}).click();
        await expect(fact('remove')).toHaveText(await remove.evaluate(formatBox));
      }else{
        const toggle=preview.getByRole('button',{name:'Bookmark article'});
        await inspector.getByRole('button',{name:'Magnification 1×',exact:true}).click();
        await expect(readout).toHaveText((await toggle.evaluate(formatBox)).replace(' px',' CSS px'));
        const unscaled=await readout.textContent();
        await inspector.getByRole('button',{name:'Magnification 2×',exact:true}).click();
        await expect(readout).toHaveText(unscaled);
        await toggle.focus();await toggle.press('Space');
        await expect(toggle).toHaveAttribute('aria-pressed','true');
        await expect(inspector.locator('[data-vf-docs-measurement-state]')).toContainText('pressed');
        await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('defaultPressed');
      }
      if(id!=='toggle-button')await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
      await inspector.screenshot({path:testInfo.outputPath(id+'-family-measurements-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await inspector.screenshot({path:testInfo.outputPath(id+'-family-measurements-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});


test('Field measurement profiles follow real editors, step controls and popup lifecycle', async ({page},testInfo)=>{
  test.setTimeout(120_000);
  const geometry=node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' px';};
  const padding=node=>{const c=getComputedStyle(node);return [c.paddingTop,c.paddingRight,c.paddingBottom,c.paddingLeft].map(v=>parseFloat(v)||0).join(' / ')+' px';};
  for(const [id,root,editor,boxFact,paddingFact] of [
    ['textarea','data-vf-textarea','data-vf-textarea','surface','padding'],
    ['native-select','data-vf-native-select','data-vf-native-select','surface','padding'],
    ['text-field','data-vf-text-field','data-vf-text-field-value','editor','editor-padding'],
    ['number-field','data-vf-number-field-root','data-vf-number-field-input','editor','padding'],
    ['select','data-vf-select-field','data-vf-select-trigger','trigger','padding'],
  ]){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const preview=studio.getByRole('region',{name:/ preview$/});
      const target=preview.locator('['+editor+']').first();
      const fact=name=>inspector.locator('[data-vf-docs-measurement-overview-fact="'+name+'"] dd');
      await expect(preview.locator('['+root+']')).toHaveCount(1);
      await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
      await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
      await expect(fact(boxFact)).toHaveText(await target.evaluate(geometry));
      await expect(fact(paddingFact)).toHaveText(await target.evaluate(padding));
      if(id==='textarea'){
        await studio.getByRole('button',{name:'Auto-expanding notes',exact:true}).click();
        await target.fill('One\nTwo\nThree\nFour\nFive');
        await expect(fact(boxFact)).toHaveText(await target.evaluate(geometry));
      }else if(id==='number-field'){
        await studio.getByRole('button',{name:'Decimal temperature',exact:true}).click();
        const increment=preview.locator('[data-vf-number-field-increment]');
        await expect(fact('increment')).toHaveText(await increment.evaluate(geometry));
        await increment.click();
        await expect(target).toHaveValue('-2.4');
      }else if(id==='text-field'){
        await studio.getByRole('button',{name:'Invalid',exact:true}).click();
        await expect(fact('error')).toHaveText(await preview.locator('[data-vf-text-field-error]').evaluate(geometry));
      }else if(id==='select'){
        await expect(fact('popup')).toHaveText('Not visible');
        await target.click();
        const popup=preview.locator('[data-vf-select-content]').first();
        await expect(popup).toBeVisible();
        await expect(fact('popup')).toHaveText(await popup.evaluate(geometry));
        await target.press('Escape');
        await expect(fact('popup')).toHaveText('Not visible');
      }
      if (fullVisualReview || ['text-field','select'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-field-measurements-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (fullVisualReview || ['text-field','select'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-field-measurements-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});


// Check actual component instances and observed DOM geometry. These do not
// replace the owner-specific behavior and accessibility suites.
async function assertNativeMeasurement(page,id,hook,testInfo,route='components',before){
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/'+route+'/'+id+'/');
  const studio=page.locator('[data-vf-docs-component-playground]');
  const inspector=studio.getByRole('region',{name:'Live measurements'});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const specimen=preview.locator('['+hook+']').first();
  if(before)await before(studio,preview,inspector);
  await expect(specimen).toBeVisible();
  await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
  await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
  await expect.poll(async()=>{
    const actual=await specimen.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
    return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;
  }).toBe(true);
  if (fullVisualReview || ['slider','app-shell','loading','toast'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-desktop.png'),animations:'disabled'});
  await page.setViewportSize({width:375,height:900});
  await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
  await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (fullVisualReview || ['slider','app-shell','loading','toast'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-mobile.png'),animations:'disabled'});
}

test('Collection and composition specimens report actual geometry',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['slider','data-vf-slider'],['rating','data-vf-rating-root'],['divider','data-vf-divider'],['list','data-vf-list'],['side-nav','data-vf-side-nav'],['pagination','data-vf-pagination-root'],['app-shell','data-vf-app-shell']]){
    await test.step(id, async () => {
      await assertNativeMeasurement(page,id,hook,testInfo);
    });
  }
});
test('Feedback and loading specimens report actual geometry',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['skeleton','data-vf-skeleton'],['progress','data-vf-progress'],['backdrop','data-vf-backdrop'],['status-indicator','data-vf-status-indicator'],['alert','data-vf-alert']]){
    await test.step(id, async () => {
      await assertNativeMeasurement(page,id,hook,testInfo);
    });
  }
  await assertNativeMeasurement(page,'loading','data-vf-loading',testInfo,'patterns');
  await assertNativeMeasurement(page,'toast','data-vf-toast-root',testInfo,'components',async(studio,preview)=>{
    await studio.getByRole('button',{name:'Persistent notification',exact:true}).click();
    await preview.getByRole('button',{name:'Show notification'}).click();
  });
});
test('Native overlay measurement targets remain real, including closed modal capture',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const id of ['dialog','alert-dialog','drawer']){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const preview=studio.getByRole('region',{name:/ preview$/});
      const readout=inspector.locator('[data-vf-docs-measurement-size]');
      await expect(readout).toHaveText('Specimen not visible');
      const trigger=preview.getByRole('button',{name:'Open '+id.replace('-',' ')});
      await trigger.click();
      const modal=preview.locator('[data-vf-'+id+'-root]');
      await expect(modal).toBeVisible();
      await expect.poll(()=>modal.evaluate(node=>node.matches(':modal'))).toBe(true);
      const dimensions=await modal.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
      await expect(readout).toHaveText(dimensions);
      await page.screenshot({path:testInfo.outputPath(id+'-actual-native-open.png'),animations:'disabled'});
      await modal.getByRole('button',{name:id==='alert-dialog'?'Cancel':'Close',exact:true}).click();
      await expect(modal).toBeHidden();
      await expect(readout).toHaveText('Last open: '+dimensions);
      await expect(inspector.locator('[data-vf-docs-measurement-state]')).toContainText('not live');
      await expect(trigger).toBeFocused();
      await inspector.screenshot({path:testInfo.outputPath(id+'-last-observed-geometry.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await trigger.click();
      await expect(modal).toBeVisible();
      if (fullVisualReview || ['dialog'].includes(id)) await page.screenshot({path:testInfo.outputPath(id+'-actual-native-mobile.png'),animations:'disabled'});
      await modal.getByRole('button',{name:id==='alert-dialog'?'Cancel':'Close',exact:true}).click();
    });
  }
  for(const [id,hook,popup] of [['tooltip','data-vf-tooltip-trigger','data-vf-tooltip-content'],['menu','data-vf-menu-trigger','data-vf-menu-content'],['context-menu','data-vf-context-menu-trigger','data-vf-context-menu-content'],['menubar','data-vf-menubar-root','data-vf-menu-content']]){
    await test.step(id, async () => {
      await assertNativeMeasurement(page,id,hook,testInfo,'components',async(studio,preview,inspector)=>{
        const trigger=preview.locator('['+hook+']').first();
        if(id==='tooltip')await trigger.focus();
        else if(id==='context-menu')await trigger.click({button:'right'});
        else if(id==='menubar'){const file=preview.getByRole('menuitem',{name:'File',exact:true});await file.focus();await file.press('ArrowDown');}
        else await trigger.click();
        const surface=preview.locator('['+popup+']:popover-open').first();
        await expect(surface).toBeVisible();
        await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="popup"] dd')).not.toHaveText('Not visible');
        await page.screenshot({path:testInfo.outputPath(id+'-actual-open-popup.png'),animations:'disabled'});
        await page.keyboard.press('Escape');
      });
    });
  }
});

test('Primitive and composition Studios measure public specimens, not documentation chrome',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['text','data-vf-text'],['code','data-vf-code'],['kbd','data-vf-kbd'],['icon','data-vf-icon'],['image','data-vf-image'],['layout','data-vf-flow'],['toggle-group','data-vf-toggle-group-root']]){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const preview=studio.locator('[data-vf-docs-specimen-content]');
      const specimen=preview.locator('['+hook+']').first();
      await expect(specimen).toBeVisible();
      await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
      await expect(studio.getByRole('region',{name:'Component relationships'})).toBeVisible();
      if(id==='text'){
        await studio.getByRole('button',{name:'Heading',exact:true}).click();
        await expect(preview.locator('h2[data-vf-text]')).toBeVisible();
      }
      if(id==='icon'){
        await inspector.getByRole('button',{name:'Magnification 1×',exact:true}).click();
        await expect.poll(()=>specimen.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(0);
        const size=await specimen.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
        await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
        await inspector.getByRole('button',{name:'Magnification 3×',exact:true}).click();
        await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(size);
      }
      if(id==='image'){
        await specimen.scrollIntoViewIfNeeded();
        await expect.poll(()=>specimen.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
        await studio.getByRole('button',{name:'Decorative',exact:true}).click();
        await expect(specimen).toHaveAttribute('alt','');
      }
      if(id==='layout'){
        await studio.getByRole('button',{name:'Intrinsic grid',exact:true}).click();
        await expect(preview.locator('[data-vf-auto-grid]')).toBeVisible();
      }
      if(id==='toggle-group'){
        await preview.getByRole('button',{name:'week',exact:true}).click();
        await expect(preview.getByRole('button',{name:'week',exact:true})).toHaveAttribute('aria-pressed','true');
      }
      if (fullVisualReview || ['icon','image','layout'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-guide-studio-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (fullVisualReview || ['icon','image','layout'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-guide-studio-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});

test('Selection and command Studios measure native targets and generate usage',async({page},testInfo)=>{
  test.setTimeout(150_000);
  for(const [id,hook] of [['range-slider','data-vf-range-slider-root'],['segmented-control','data-vf-segmented-control-root'],['listbox','data-vf-listbox-root'],['multi-select','data-vf-multi-select-trigger'],['tag-group','data-vf-tag-group-root'],['split-button','data-vf-split-button-root'],['toolbar','data-vf-toolbar-root']]){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const specimen=studio.locator('[data-vf-docs-specimen-content]');
      const target=specimen.locator('['+hook+']').first();
      await expect(target).toBeVisible();
      await expect.poll(async()=>{const actual=await target.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;}).toBe(true);
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
      if(id==='range-slider'){const lower=specimen.getByRole('slider',{name:'Minimum price'});await lower.focus();await lower.press('ArrowRight');await expect(lower).toHaveValue('25');}
      if(id==='segmented-control'){await specimen.getByRole('radio',{name:'Grid'}).check();await expect(specimen.getByRole('radio',{name:'Grid'})).toBeChecked();}
      if(id==='listbox'){await specimen.getByRole('option',{name:'React'}).focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Space');await expect(specimen.getByRole('option',{name:'Vue'})).toHaveAttribute('aria-selected','true');}
      if(id==='multi-select'){await specimen.getByRole('button',{name:'Choose frameworks'}).click();await expect(specimen.getByRole('listbox')).toBeVisible();await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="popup"] dd')).not.toHaveText('Not visible');await page.keyboard.press('Escape');}
      if(id==='tag-group'){await specimen.getByRole('button',{name:'Remove Design'}).click();await expect(specimen.getByRole('button',{name:'Remove Design'})).toHaveCount(0);}
      if(id==='split-button'){await specimen.getByRole('button',{name:'More save options'}).click();await expect(specimen.getByRole('menuitem',{name:'Save as copy'})).toBeVisible();await page.keyboard.press('Escape');}
      if(id==='toolbar'){await specimen.getByRole('button',{name:'Bold'}).focus();await page.keyboard.press('ArrowRight');await expect(specimen.getByRole('button',{name:'Italic'})).toBeFocused();}
      if (fullVisualReview || ['range-slider','multi-select','toolbar'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-additional-guide-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (fullVisualReview || ['range-slider','multi-select','toolbar'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-additional-guide-mobile.png'),animations:'disabled'});
    });
  }
});

test('Field, disclosure, overlay and native-control Studios measure public specimens',async({page},testInfo)=>{
  test.setTimeout(180_000);
  for(const [id,hook] of [["color-picker","data-vf-color-picker-root"],["file-uploader","data-vf-file-uploader-root"],["otp-field","data-vf-otp-field-root"],["password-field","data-vf-password-field-root"],["search-field","data-vf-search-field-root"],["carousel","data-vf-carousel-root"],["accordion","data-vf-accordion-root"],["disclosure","data-vf-disclosure-root"],["split-panel","data-vf-split-panel-root"],["popover","data-vf-popover-trigger"],["preview-card","data-vf-preview-card-trigger"],["file-input","data-vf-file-input"],["link","data-vf-link"]]){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      const specimen=studio.locator('[data-vf-docs-specimen-content]');
      const target=specimen.locator('['+hook+']').first();
      await expect(target).toBeVisible();
      await expect.poll(async()=>{const actual=await target.evaluate(el=>{const r=el.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;}).toBe(true);
      await expect(studio.getByRole('region',{name:'Generated React usage'})).toContainText('@vyrnforge/react/'+id);
      if(id==='color-picker'){await specimen.getByRole('textbox',{name:'Color value'}).fill('#123456');await expect(specimen.locator('[data-vf-color-picker-input]')).toHaveValue('#123456');}
      if(id==='file-input'||id==='file-uploader'){const input=specimen.locator('input[type=file]');await input.setInputFiles({name:'example.txt',mimeType:'text/plain',buffer:Buffer.from('Example only')});await expect.poll(()=>input.evaluate(el=>el.files.length)).toBe(1);}
      if(id==='otp-field'){const input=specimen.getByRole('textbox',{name:'Example verification code'});await input.fill('1234');await expect(input).toHaveValue('1234');}
      if(id==='password-field'){const input=specimen.locator('[data-vf-password-field-input]');await input.fill('example-only');await specimen.getByRole('button',{name:'Show password'}).click();await expect(input).toHaveAttribute('type','text');await specimen.getByRole('button',{name:'Hide password'}).click();await input.clear();}
      if(id==='search-field'){await specimen.getByRole('button',{name:'Clear search'}).click();await expect(specimen.getByRole('searchbox')).toHaveValue('');}
      if(id==='carousel'){await specimen.getByRole('button',{name:'Next'}).click();await expect(specimen.getByRole('group',{name:'2 of 3'})).toBeVisible();}
      if(id==='accordion'){await specimen.getByRole('button',{name:'Details'}).click();await expect(specimen.getByText('Details content.',{exact:true})).toBeVisible();}
      if(id==='disclosure'){await specimen.getByRole('button',{name:'Details'}).click();await expect(specimen.getByText('Additional information.',{exact:true})).toBeVisible();}
      if(id==='split-panel'){const handle=specimen.getByRole('separator',{name:'Primary pane'});await handle.focus();await handle.press('ArrowRight');await expect(handle).toHaveAttribute('aria-valuenow','51');}
      if(id==='popover'||id==='preview-card'){if(id==='popover')await target.click();else await target.focus();await expect(specimen.locator(id==='popover'?'[data-vf-popover-content]':'[data-vf-preview-card-content]')).toBeVisible();await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="surface"] dd')).not.toHaveText('Not visible');await page.keyboard.press('Escape');}
      if(id==='link'){await expect(target).toHaveAttribute('href','#studio-link-destination');await target.focus();}
      if (fullVisualReview || ['file-input','carousel','split-panel','popover'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-remaining-guide-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      if (fullVisualReview || ['file-input','carousel','split-panel','popover'].includes(id)) await inspector.screenshot({path:testInfo.outputPath(id+'-remaining-guide-mobile.png'),animations:'disabled'});
    });
  }
});


test('Shared measurement leaders avoid crossings and retain accessible readouts across component families',async({page},testInfo)=>{
  test.setTimeout(180_000);
  const ids=['switch','checkbox','radio','tabs','combobox','select','multi-select','toolbar','split-button','tag-group','popover','app-shell'];
  async function assertRouting(inspector){
    const overlay=inspector.locator('.vf-docs-measurement-overview-overlay');
    await expect(overlay).toHaveAttribute('data-vf-docs-measurement-routed',/^\d+$/);
    const routes=await overlay.locator('[data-vf-docs-measurement-overview-callout]').evaluateAll(groups=>groups.map(group=>{
      const path=group.querySelector('path');
      const start=path.getPointAtLength(0);
      const end=path.getPointAtLength(path.getTotalLength());
      return {id:group.getAttribute('data-vf-docs-measurement-overview-callout'),segment:[{x:start.x,y:start.y},{x:end.x,y:end.y}],compact:group.getAttribute('data-compact')==='true'};
    }));
    for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
      expect(leadersConflict(routes[i].segment,routes[j].segment,5.9),routes[i].id+' / '+routes[j].id).toBe(false);
    }
    for(const route of routes)await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="'+route.id+'"] dd')).not.toBeEmpty();
    // Check actual painted text/marker bounds and leader paths against the
    // Preview heading, not its full-width containing block. Reflow may
    // schedule a measurement frame after the viewport/theme change.
    await expect(inspector.locator('.vf-docs-component-playground-preview > h3')).toBeVisible();
    await expect.poll(async()=>{
      const painted=await inspector.evaluate(region=>{
        const heading=region.querySelector('.vf-docs-component-playground-preview > h3');
        const range=document.createRange();
        range.selectNodeContents(heading);
        const bounds=rect=>({x:rect.left,y:rect.top,width:rect.width,height:rect.height});
        return {
          heading:[...range.getClientRects()].map(bounds),
          callouts:[...region.querySelectorAll('[data-vf-docs-measurement-overview-callout]')].map(group=>{
            const path=group.querySelector('path'),matrix=path.getScreenCTM();
            const screen=p=>{const q=new DOMPoint(p.x,p.y).matrixTransform(matrix);return {x:q.x,y:q.y};};
            return {id:group.getAttribute('data-vf-docs-measurement-overview-callout'),
              segment:[screen(path.getPointAtLength(0)),screen(path.getPointAtLength(path.getTotalLength()))],
              labels:[...group.querySelectorAll('text,.vf-docs-measurement-callout-marker rect')].map(node=>bounds(node.getBoundingClientRect()))};
          })
        };
      });
      const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
      return painted.callouts.filter(callout=>painted.heading.some(r=>{
        const a={x:r.x,y:r.y},b={x:r.x+r.width,y:r.y},c={x:r.x+r.width,y:r.y+r.height},d={x:r.x,y:r.y+r.height};
        const inside=p=>p.x>=a.x&&p.x<=c.x&&p.y>=a.y&&p.y<=c.y;
        return callout.labels.some(label=>overlap(label,r))||callout.segment.some(inside)||
          [[a,b],[b,c],[c,d],[d,a]].some(edge=>leadersConflict(edge,callout.segment,.1));
      })).map(callout=>callout.id);
    }).toEqual([]);
    return routes;
  }
  for(const id of ids){
    await test.step(id, async () => {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto('/next/react/components/'+id+'/');
      const studio=page.locator('[data-vf-docs-component-playground]');
      const inspector=studio.getByRole('region',{name:'Live measurements'});
      await expect(inspector.locator('[data-vf-docs-measurement-size]')).toHaveText(/\d+(\.\d+)? × \d+(\.\d+)? CSS px/);
      // Retain measured values, including unrouted facts.
      const facts=inspector.locator('[data-vf-docs-measurement-overview-fact]');
      expect(await facts.count()).toBeGreaterThan(0);
      const routes=await assertRouting(inspector);
      if(id==='switch'){
        expect(routes.length).toBeGreaterThanOrEqual(3);
        const focus=inspector.locator('[data-vf-docs-measurement-overview-fact="focus"] dd');
        if((await focus.textContent())==='On keyboard focus')await expect(inspector.locator('[data-vf-docs-measurement-overview-callout="focus"]')).toHaveCount(0);
        const highlight=inspector.getByRole('button',{name:'2 Thumb',exact:true});
        await highlight.focus();
        await expect(inspector.locator('[data-vf-docs-measurement-overview-shape="thumb"]')).toHaveAttribute('data-active','true');
        await highlight.press('Space');
        await expect(highlight).toHaveAttribute('aria-pressed','true');
        await highlight.evaluate(el=>el.blur());
        await expect(inspector.locator('[data-vf-docs-measurement-overview-shape="thumb"]')).toHaveAttribute('data-active','true');
        await highlight.press('Space');
        await expect(highlight).toHaveAttribute('aria-pressed','false');
        await highlight.evaluate(el=>el.blur());
        await page.mouse.move(0,0);
        await inspector.getByRole('button',{name:'Magnification 2×',exact:true}).click();
        await assertRouting(inspector);
        await inspector.getByRole('button',{name:'Magnification fit',exact:true}).click();
      }
      if (fullVisualReview || ['switch','combobox','toolbar'].includes(id)) await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
      await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await assertRouting(inspector);
      await expect(facts.first().locator('dd')).not.toBeEmpty();
      if (fullVisualReview || ['switch','combobox','toolbar'].includes(id)) await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});
