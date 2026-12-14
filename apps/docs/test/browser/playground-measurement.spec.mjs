import { test, expect } from '@playwright/test';
import { leadersConflict } from '../../measurement-callout-routing.mjs';
const fullVisualReview = process.env.VF_DOCS_VISUAL_REVIEW === '1';

test('Button measures the real box model independently of the component relationships', async ({page},testInfo)=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/components/button/');
  const playground=page.locator('[data-vf-docs-component-playground="Button"]');
  await playground.getByRole('radiogroup', { name: 'Artwork', exact: true }).getByRole('radio',{name:'With icon',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await playground.getByRole('radiogroup',{name:'Size',exact:true}).getByRole('radio',{name:'Large (lg)',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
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
  // Integrated inspection keeps exactly one size editor in Properties.
  const sizes = playground.getByRole('radiogroup',{name:'Size',exact:true});
  await expect(sizes).toHaveCount(1);
  await expect(sizes.getByRole('radio',{name:'Default',exact:true}).locator('..')).toContainText('Auto');
  await expect(sizes.getByRole('radio',{name:'Large (lg)',exact:true})).toBeChecked();
  await expect(measurements.getByRole('group',{name:'Measurement Size',exact:true})).toHaveCount(0);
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
  if (fullVisualReview) await measurements.screenshot({path:testInfo.outputPath('button-live-box-model.png'),animations:'disabled'});
  await inspectorToggle.click();
  await expect(inspectorToggle).toHaveAttribute('aria-pressed','false');
  await expect(playground.getByRole('checkbox',{name:'Margin',exact:true})).toHaveCount(0);
  await expect(specimen).toBeVisible();
  await expect(playground.getByRole('region',{name:'Button preview'}).getByRole('status')).toHaveText('Activations: 1');
});

async function assertNativeMeasurement(page,id,hook,testInfo,route='components',before){
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/next/react/'+route+'/'+id+'/');
  const studio=page.locator('[data-vf-docs-component-playground]');
  const inspector=studio.getByRole('region',{name:'Live measurements'});
  const preview=studio.getByRole('region',{name:/ preview$/});
  const specimen=preview.locator('['+hook+']').first();
  // Compact workspace separates actual measurement from reference knowledge.
  await studio.getByRole('button',{name:'Inspect measurements',exact:true}).click();
  if(before)await before(studio,preview,inspector);
  await expect(specimen).toBeVisible();
  await expect(inspector.getByRole('region',{name:'Component relationships'})).toHaveCount(0);
  const relations=await page.request.get('/next/react/'+route+'/'+id+'/relationships.json');
  expect(relations.ok()).toBe(true);
  expect((await relations.json()).unit).toBe('component:'+id);
  await expect(inspector.locator('[data-vf-docs-measurement-magnification]')).toHaveAttribute('data-vf-docs-measurement-magnification','1');
  await expect.poll(async()=>{
    const actual=await specimen.evaluate(node=>{const r=node.getBoundingClientRect();return Math.round(r.width*10)/10+' × '+Math.round(r.height*10)/10+' CSS px';});
    return (await inspector.locator('[data-vf-docs-measurement-size]').textContent())===actual;
  }).toBe(true);
  if (fullVisualReview) await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-desktop.png'),animations:'disabled'});
  await page.setViewportSize({width:375,height:900});
  await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if (fullVisualReview) await inspector.screenshot({path:testInfo.outputPath(id+'-native-measurement-mobile.png'),animations:'disabled'});
}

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
      await studio.getByRole('button',{name:'Inspect measurements',exact:true}).click();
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
      await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await trigger.click();
      await expect(modal).toBeVisible();
      await page.screenshot({path:testInfo.outputPath(id+'-actual-native-mobile.png'),animations:'disabled'});
      await modal.getByRole('button',{name:id==='alert-dialog'?'Cancel':'Close',exact:true}).click();
    });
  }
  for(const [id,hook,popup] of [['menu','data-vf-menu-trigger','data-vf-menu-content']]){
    await test.step(id, async () => {
      await assertNativeMeasurement(page,id,hook,testInfo,'components',async(studio,preview,inspector)=>{
        const trigger=preview.locator('['+hook+']').first();
        await trigger.click();
        const surface=preview.locator('['+popup+']:popover-open').first();
        await expect(surface).toBeVisible();
        await expect(inspector.locator('[data-vf-docs-measurement-overview-fact="popup"] dd')).not.toHaveText('Not visible');
        await page.screenshot({path:testInfo.outputPath(id+'-actual-open-popup.png'),animations:'disabled'});
        await page.keyboard.press('Escape');
      });
    });
  }
});

test('Shared measurement leaders avoid crossings and retain accessible readouts across component families',async({page},testInfo)=>{
  test.setTimeout(180_000);
  const ids=['switch','combobox'];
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
    const headingSelector = await inspector.locator('.vf-docs-component-playground-preview > h3').count()
      ? '.vf-docs-component-playground-preview > h3'
      : '[data-vf-docs-preview-header] .vf-docs-measurement-heading-copy > h3';
    await expect(inspector.locator(headingSelector)).toBeVisible();
    await expect.poll(async()=>{
      const painted=await inspector.evaluate((region, selector)=>{
        const heading=region.querySelector(selector);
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
      }, headingSelector);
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
      if(id==='combobox') await studio.getByRole('button',{name:'Inspect measurements',exact:true}).click();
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
      if (fullVisualReview) await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:375,height:900});
      if(id==='combobox'){
        await studio.getByRole('radiogroup',{name:'Quick preview appearance'}).getByRole('radio',{name:'Dark preview',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
        await studio.getByRole('radiogroup',{name:'Quick preview direction'}).getByRole('radio',{name:'RTL',exact:true}).locator('xpath=ancestor::label[@data-vf-segmented-control-item][1]').click();
      } else {
        await studio.getByRole('combobox',{name:'Preview appearance'}).selectOption('dark');
        await studio.getByRole('combobox',{name:'Preview direction'}).selectOption('rtl');
      }
      await expect.poll(()=>page.locator('html').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
      await assertRouting(inspector);
      await expect(facts.first().locator('dd')).not.toBeEmpty();
      if (fullVisualReview) await inspector.locator('.vf-docs-measurement-frame').screenshot({path:testInfo.outputPath(id+'-clean-callouts-mobile-rtl-dark.png'),animations:'disabled'});
    });
  }
});
