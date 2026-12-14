import {test,expect} from '@playwright/test';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

test('full inspector follows authored ordering and drops empty applicable groups',async({page})=>{
  const bundle=await build({
    stdin:{
      resolveDir:fileURLToPath(new URL('../../../../',import.meta.url)),
      sourcefile:'studio-property-groups.tsx',loader:'tsx',
      contents:`
        import {createRoot} from 'react-dom/client';
        import {StudioStateProvider,useStudioActions} from './apps/docs/src/react/features/developer-studio/state/StudioStateProvider.tsx';
        import {PropertyInspector} from './apps/docs/src/react/features/developer-studio/components/PropertyInspector.tsx';
        const fields=[
          {key:'advanced',kind:'boolean',label:'Show advanced',default:true},
          {key:'first',kind:'text',label:'First field',default:''},
          {key:'second',kind:'text',label:'Second field',default:''},
          {key:'advancedText',kind:'text',label:'Advanced field',default:'',available:c=>c.advanced,hideWhenUnavailable:true},
          {key:'owned',kind:'text',label:'Owned field',default:''}
        ];
        const sections=[{label:'Mode',keys:['advanced']},{label:'Content',keys:['second','first']},{label:'Advanced',keys:['advancedText']},{label:'External',keys:['owned']}];
        function Fixture(){
          const {update}=useStudioActions();
          return <><button onClick={()=>update('advanced',false)}>Hide advanced externally</button>
            <PropertyInspector fields={fields} sections={sections} ownedFields={['owned']} studio developerStudio previewFirst ready direction="ltr"/></>;
        }
        createRoot(document.getElementById('root')).render(<StudioStateProvider fields={fields} markCustom><Fixture/></StudioStateProvider>);
      `,
    },
    bundle:true,write:false,outfile:'studio-property-groups.js',platform:'browser',format:'iife',jsx:'automatic',
    define:{'process.env.NODE_ENV':'"development"'},
  });
  await page.setContent('<div id="root"></div>');
  const script=bundle.outputFiles.find(file=>file.path.endsWith('.js'));
  const css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
  if(!script) throw Error('Inspector fixture did not emit JavaScript');
  if(css) await page.addStyleTag({content:css.text});
  await page.addScriptTag({content:script.text});
  const properties=page.getByRole('region',{name:'Properties',exact:true});
  const category=properties.getByRole('combobox',{name:'Property group'});
  await expect(category.locator('option')).toHaveText(['Mode','Content','Advanced','All properties']);
  await category.selectOption({label:'Content'});
  await expect(properties.getByRole('textbox')).toHaveCount(2);
  await expect(properties.getByRole('textbox').nth(0)).toHaveAccessibleName('Second field');
  await expect(properties.getByRole('textbox').nth(1)).toHaveAccessibleName('First field');
  await category.selectOption({label:'Advanced'});
  await expect(properties.getByRole('textbox',{name:'Advanced field'})).toBeVisible();
  await page.getByRole('button',{name:'Hide advanced externally'}).click();
  await expect(category).toHaveValue('all');
  await expect(category.locator('option')).toHaveText(['Mode','Content','All properties']);
  await expect(properties.getByRole('textbox',{name:'Advanced field'})).toHaveCount(0);
  await expect(properties.getByRole('textbox',{name:'Owned field'})).toHaveCount(0);
  await expect(properties.getByText('3 of 3 inspector properties')).toBeVisible();
});
