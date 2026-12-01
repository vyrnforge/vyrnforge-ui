import {useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Button} from '@vyrnforge/react/button';
import {Flow} from '@vyrnforge/react/layout';
import {Text} from '@vyrnforge/react/text';
import {NativeSelect} from '@vyrnforge/react/native-select';
import {Scene2D,Shape2D,Camera2D,PathBuilder2D,linearGradient2D} from '@vyrnforge/graphics/2d';
import type {Backend2D,GraphicsViewport2D} from '@vyrnforge/graphics/2d';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
function VectorLab(){
  const {scene,camera,shape}=useMemo(()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const path=new PathBuilder2D().moveTo(-85,25).cubicTo(-60,-100,40,80,85,-25).lineTo(85,55).lineTo(-85,55).close().build();
    const shape=scene.add(Shape2D.path('Wave',path,{fill:linearGradient2D(-85,0,85,0,[{offset:0,color:'#38bba7'},{offset:1,color:'#5599ee'}]),stroke:'#c2f4ec',lineWidth:2}));
    return {scene,camera,shape};
  },[]);
  const viewport=useRef<GraphicsViewport2D|null>(null);
  const [backend,setBackend]=useState<Backend2D>('canvas');
  const [selection,setSelection]=useState('No selection');
  return <Flow gap="md">
    <Graphics2D scene={scene} camera={camera} backend={backend} label="Interactive vector wave" style={{height:280}} onReady={v=>{viewport.current=v;}} onPick={(hit,v)=>{v.select(hit?.node??null);setSelection(hit?.node.id??'No selection');}}/>
    <Flow direction="inline" wrap="wrap" gap="sm">
      <label>Renderer <NativeSelect value={backend} onChange={e=>setBackend(e.currentTarget.value==='svg'?'svg':'canvas')}><option value="canvas">Canvas</option><option value="svg">SVG</option></NativeSelect></label>
      <Button onClick={()=>{shape.setRotation(shape.rotation+.25);viewport.current?.invalidate();}}>Rotate</Button>
      <Button onClick={()=>{camera.setZoom(Math.min(3,camera.zoom*1.2));viewport.current?.invalidate();}}>Zoom in</Button>
      <Button onClick={()=>{viewport.current?.select(shape);setSelection(shape.id);}}>Select wave</Button>
      <Button onClick={()=>{shape.setRotation(0);camera.setZoom(1);viewport.current?.select(null);setSelection('No selection');}}>Reset</Button>
    </Flow>
    <Text as="p" role="status">{selection}</Text>
  </Flow>;
}
createRoot(document.getElementById('graphics-preview')!).render(<VectorLab/>);
