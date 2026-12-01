import { createElement as h, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { Link } from '@vyrnforge/react/link';

function Source({source}) {
  const [status,setStatus]=useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(source);setStatus('Copied'); }
    catch { setStatus('Copy unavailable. Select the source and copy manually.'); }
  }
  return h(Flow,{gap:'sm'},
    h(Button,{variant:'ghost',size:'sm',onClick:copy},'Copy TypeScript'),
    h(Text,{as:'p',role:'status'},status),
    h(CodeBlock,{tabIndex:0},source));
}
export function GraphicsGuide({page,links}){
  return h(Flow,{as:'article',gap:'3xl',className:'vf-docs-article','data-vf-docs-graphics':page.id},
    h('header',{className:'vf-docs-component-header'},
      h(Text,{as:'p',variant:'overline',className:'vf-docs-eyebrow'},'Graphics · Private evaluation · '+page.version),
      h(Text,{as:'h1',variant:'heading-lg'},page.title+' — React'),
      h(Text,{as:'p',variant:'body-lg',className:'vf-docs-lede'},page.intro)),
    h(Flow,{as:'nav',direction:'inline',wrap:'wrap',gap:'md','aria-label':'Graphics guides'},
      ...links.graphics.map(item=>h(Link,{key:item.id,href:item.href,'aria-current':item.id===page.id?'page':undefined},item.title))),
    ...(page.entries.length?[h(Flow,{as:'section',key:'imports',gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},'Imports and setup'),
      ...page.entries.map(entry=>h(Code,{key:entry},entry)),
      h(Text,{as:'p'},page.adaptation),
      h(Link,{href:links.graphics[0].href},'Private package installation'))]:[]),
    ...(page.source?[h(Flow,{as:'section',key:'demo',gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},page.id==='3d'?'Explore the 3D Playground Studio':'Interactive example'),
      page.id==='3d'&&page.live?h(Link,{href:'./preview/',target:'_blank',rel:'noopener noreferrer'},'Open full-width studio (new tab)'):null,
      page.live?h('iframe',{className:'vf-docs-react-example-frame',title:page.title+' React live example',src:'./preview/',sandbox:'allow-scripts',loading:'lazy',style:{minHeight:page.id==='3d'?'70rem':'32rem'}}):
        h(Text,{as:'p'},'Live execution is available in an authorized private-preview build. Set VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW=1 before building the documentation locally. This default build does not distribute the private runtime.'),
      h(Text,{as:'p'},page.id==='3d'?'Choose a preset, select an object, edit its geometry and material, then copy the generated starting scene from React TSX. The standalone studio gives more room to explore.':'The controls provide keyboard-accessible alternatives for camera movement, selection and animation.'),
      h('details',{className:'vf-docs-source-disclosure'},h('summary',null,'View React TypeScript source'),h(Source,{source:page.source})))]:[]),
    ...(page.lessons ? page.lessons.map(lesson=>h(Flow,{as:'section',key:lesson.title,gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},lesson.title),
      h(Text,{as:'p',variant:'body-lg'},lesson.goal),
      h('ol',null,...lesson.steps.map(step=>h('li',{key:step},step))),
      lesson.code?h(CodeBlock,{tabIndex:0},lesson.code):null,
      h(Text,{as:'p'},h('strong',null,'Try in the studio: '),lesson.try))) : page.sections.map(([heading,body])=>h(Flow,{as:'section',key:heading,gap:'sm'},h(Text,{as:'h2',variant:'heading-md'},heading),h(Text,{as:'p'},body)))),
    ...page.references.map(ref=>h(Flow,{as:'section',key:ref.file,gap:'sm'},h(Text,{as:'h2',variant:'heading-md'},ref.file),h(CodeBlock,{tabIndex:0},ref.source))),
    h(Text,{as:'p'},h(Link,{href:links.native},'Open the equivalent Native Web guide')));
}
