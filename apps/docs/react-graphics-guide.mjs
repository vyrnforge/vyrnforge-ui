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
const react3dProps = [
  [
    "scene",
    "Scene3D",
    "Required",
    "Stable native scene identity; contains mesh nodes."
  ],
  [
    "camera",
    "Camera3D",
    "Required",
    "Stable native perspective camera."
  ],
  [
    "backend",
    "'auto' | 'canvas' | 'webgl'",
    "auto",
    "Requested renderer; the actual backend can differ."
  ],
  [
    "mode",
    "'demand' | 'continuous'",
    "demand",
    "Static invalidation or continuous frame scheduling."
  ],
  [
    "maxDpr",
    "number",
    "Engine default",
    "Cap device pixel ratio; changing it recreates the viewport."
  ],
  [
    "maxPixels",
    "number",
    "Engine default",
    "Cap pixel workload; changing it recreates the viewport."
  ],
  [
    "label",
    "string",
    "Engine default",
    "Accessible drawing surface name."
  ],
  [
    "style / className",
    "CSSProperties / string",
    "Optional",
    "Host styling; provide a nonzero height."
  ],
  [
    "onReady",
    "(viewport) => void",
    "Optional",
    "Access the mounted viewport; may be called again after recreation."
  ],
  [
    "onPick",
    "(hit | null, viewport) => void",
    "Optional",
    "Pointer hit or miss; app owns selection behavior."
  ],
  [
    "update",
    "(dt, viewport) => void",
    "Optional",
    "Native frame callback; dt in seconds."
  ],
  [
    "onError",
    "(error: unknown) => void",
    "Optional",
    "Report engine errors and offer recovery."
  ]
];
const viewportMethods = [
  ['invalidate()', 'Request a frame after mutating native objects in demand mode.'],
  ['select(mesh | null)', 'Set or clear native selection. Provide an accessible parallel control.'],
  ['pick(clientX, clientY)', 'Resolve a hit in client coordinates. Use the canonical mesh.'],
  ['setBackend(backend)', 'Returns the actual backend. Prefer the controlled React backend prop.'],
  ['setMode(mode)', 'Choose frame scheduling. Prefer the controlled React mode prop.'],
  ['subscribe(listener)', 'Observe runtime stats and retain the returned unsubscribe function.'],
  ['dispose()', 'The React adapter owns disposal; consumers must not dispose a mounted adapter viewport directly.'],
];
function ApiSummary({dimension}) {
  const is2d = dimension === '2d';
  const name = is2d ? 'Graphics2D' : 'Graphics3D';
  const props = is2d ? react3dProps.map(([key,type,def,usage]) => key === 'scene' ? [key,'Scene2D',def,'Stable native 2D scene identity; contains layers and shapes.'] : key === 'camera' ? [key,'Camera2D',def,'Stable pan and zoom camera.'] : key === 'backend' ? [key,"'auto' | 'canvas' | 'svg'",def,'Requested renderer; inspect the actual backend.'] : [key,type,def,usage]) : react3dProps;
  const methods = is2d ? viewportMethods.map(([key,description]) => key === 'select(mesh | null)' ? ['select(node | null)',description] : key.startsWith('pick(') ? [key,'Resolve a shape hit, with world/local positions and optional tile coordinates.'] : [key,description]) : viewportMethods;
  return h(Flow,{gap:'lg'},
    h(Text,{as:'h2',variant:'heading-md'},name+' props'),
    h(Text,{as:'p'},'Import '+name+' from @vyrnforge/graphics/react/'+dimension+'; import native scene types from @vyrnforge/graphics/'+dimension+'.'),
    h('div',{style:{overflowX:'auto'}},h('table',null,
      h('caption',null,'React adapter properties and callbacks'),
      h('thead',null,h('tr',null,...['Property','Type','Default','Usage'].map(name=>h('th',{key:name,scope:'col'},name)))),
      h('tbody',null,...props.map(([name,type,defaultValue,usage])=>h('tr',{key:name},
        h('th',{scope:'row'},h(Code,null,name)),h('td',null,h(Code,null,type)),h('td',null,defaultValue),h('td',null,usage)))))),
    h(Text,{as:'h2',variant:'heading-md'},'Viewport methods'),
    h('dl',null,...methods.flatMap(([name,description])=>[h('dt',{key:name},h(Code,null,name)),h('dd',{key:name+'-description'},description)])),
    h(Text,{as:'h2',variant:'heading-md'},'Native types'),
    h(Text,{as:'p'},is2d?'Scene2D contains Layer2D and Shape2D nodes. TileMap2D stores palette-indexed cells; SceneIndex2D is an explicit spatial snapshot. The source-backed declarations below are authoritative for this candidate.':'Scene3D and Mesh own the scene graph. GeometryLOD supplies projected-size levels; AdvancedRenderer exposes conditional WebGL lighting. The source-backed declarations below are authoritative for this candidate.'));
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
    ...(page.lessons?[h(Flow,{as:'nav',key:'lesson-nav',gap:'sm','aria-label':'On this page'},
      h(Text,{as:'h2',variant:'heading-md'},'Learning path'),
      h('ol',null,...page.lessons.map((lesson,index)=>h('li',{key:lesson.title},h(Link,{href:'#lesson-'+(index+1)},lesson.title)))),
      h(Link,{href:'#graphics-studio'},'Jump to Playground Studio'))]:[]),
    ...(page.source?[h(Flow,{as:'section',key:'quickstart',gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},'Quick start'),
      h(Text,{as:'p'},'Copy the minimal consumer example into an authorized React TypeScript application. The studio below generates a more detailed scene as you configure it.'),
      h('details',{className:'vf-docs-source-disclosure'},h('summary',null,'View React TypeScript source'),h(Source,{source:page.source})))]:[]),
    ...(page.source?[h(Flow,{as:'section',id:'graphics-studio',key:'demo',gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},'Explore the '+page.id.toUpperCase()+' Playground Studio'),
      page.live?h(Link,{href:'./preview/',target:'_blank',rel:'noopener noreferrer'},'Open full-width studio (new tab)'):null,
      page.live?h('iframe',{className:'vf-docs-react-example-frame',title:page.title+' React live example',src:'./preview/',sandbox:'allow-scripts',loading:'lazy',style:{minHeight:'70rem'}}):
        h(Text,{as:'p'},'Live execution is available in an authorized private-preview build. Set VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW=1 before building the documentation locally. This default build does not distribute the private runtime.'),
      h(Text,{as:'p'},page.id==='3d'?'Choose a preset, select an object, edit its geometry and material, then copy the generated starting scene from React TSX. The standalone studio gives more room to explore.':'Choose a vector, layered diagram or tilemap preset, switch Canvas and SVG, then copy the configured starting scene. The standalone studio gives more room to explore.'),
      )]:[]),
    ...(page.lessons ? page.lessons.map((lesson,index)=>h(Flow,{as:'section',id:'lesson-'+(index+1),key:lesson.title,gap:'sm'},
      h(Text,{as:'h2',variant:'heading-md'},lesson.title),
      h(Text,{as:'p',variant:'body-lg'},lesson.goal),
      h('ol',null,...lesson.steps.map(step=>h('li',{key:step},step))),
      lesson.code?h(CodeBlock,{tabIndex:0},lesson.code):null,
      h(Text,{as:'p'},h('strong',null,'Try in the studio: '),lesson.try))) : page.sections.map(([heading,body])=>h(Flow,{as:'section',key:heading,gap:'sm'},h(Text,{as:'h2',variant:'heading-md'},heading),h(Text,{as:'p'},body)))),
    page.id.endsWith('-api')?h(ApiSummary,{dimension:page.id.split('-')[0]}):null,
    ...page.references.map(ref=>page.id.endsWith('-api')?h('details',{key:ref.file,className:'vf-docs-source-disclosure'},h('summary',null,ref.file),h(CodeBlock,{tabIndex:0},ref.source)):h(Flow,{as:'section',key:ref.file,gap:'sm'},h(Text,{as:'h2',variant:'heading-md'},ref.file),h(CodeBlock,{tabIndex:0},ref.source))),
    h(Text,{as:'p'},h(Link,{href:links.native},'Open the equivalent Native Web guide')));
}
