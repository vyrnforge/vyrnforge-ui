import { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Camera3D, Geometry, GeometryLOD, Mesh, PBRMaterial, Scene3D, SurfaceTexture } from '@vyrnforge/graphics/3d';
import type { BackendPreference, GraphicsViewport3D, ViewportStats } from '@vyrnforge/graphics/3d';
import { Graphics3D } from '@vyrnforge/graphics/react/3d';

function ModelLab() {
  const { scene, camera, mesh, sphere, box, texture, lod } = useMemo(() => {
    const scene = new Scene3D('model-lab');
    const sphere = Geometry.sphere(24, 32);
    const box = Geometry.box();
    const texture = SurfaceTexture.procedural(64, 42);
    const mesh = scene.add(new Mesh('Model', sphere, new PBRMaterial({color:[.28,.65,.9],roughness:.35})));
    const lod = new GeometryLOD([{minPixels:120,geometry:sphere},{minPixels:0,geometry:Geometry.sphere(8,12)}]);
    return {scene,camera:new Camera3D({eye:[0,1,5]}),mesh,sphere,box,texture,lod};
  }, []);
  const viewport = useRef<GraphicsViewport3D | null>(null);
  const [backend,setBackend] = useState<BackendPreference>('auto');
  const [playing,setPlaying] = useState(false);
  const [stats,setStats] = useState<Readonly<ViewportStats> | null>(null);
  const [selection,setSelection] = useState('No selection');
  const [shape,setShape] = useState('sphere');
  const [surface,setSurface] = useState('matte');
  const [error,setError] = useState('');
  function changeShape(value:string) {
    setShape(value);mesh.geometry=value==='box'?box:sphere;mesh.lod=value==='box'?undefined:lod;
    viewport.current?.invalidate();
  }
  function changeSurface(value:string) {
    setSurface(value);mesh.material=new PBRMaterial({color:[.28,.65,.9],roughness:value==='metal'?.15:.65,metallic:value==='metal'?.85:0,texture:value==='texture'?texture:null});
    viewport.current?.invalidate();
  }
  function selectModel() { viewport.current?.select(mesh);setSelection('Model selected'); }
  function orbit() {
    const [x,y,z]=camera.eye;camera.eye=[x*Math.cos(.35)+z*Math.sin(.35),y,z*Math.cos(.35)-x*Math.sin(.35)];
    viewport.current?.invalidate();
  }
  return <Flow gap="md">
    <Graphics3D scene={scene} camera={camera} backend={backend} mode={playing?'continuous':'demand'}
      label="Interactive 3D model" style={{height:320}} maxDpr={1.5} maxPixels={1000000}
      onReady={v=>{viewport.current=v;let last=0;v.subscribe(s=>{const now=performance.now();if(now-last>250||v.mode==='demand'){last=now;setStats(s);}});}}
      onError={e=>setError(String(e))}
      update={dt=>mesh.setRotation(0,mesh.rotation[1]+dt*.5,0)}
      onPick={(hit,v)=>{v.select(hit?.mesh??null);setSelection(hit?hit.mesh.id+' selected':'No selection');}} />
    <Flow direction="inline" wrap="wrap" gap="sm">
      <label>Renderer <NativeSelect value={backend} onChange={e=>setBackend(e.currentTarget.value as BackendPreference)}><option value="auto">Auto</option><option value="canvas">Canvas</option><option value="webgl">WebGL 2</option></NativeSelect></label>
      <label>Geometry <NativeSelect value={shape} onChange={e=>changeShape(e.currentTarget.value)}><option value="sphere">Sphere</option><option value="box">Box</option></NativeSelect></label>
      <label>Material <NativeSelect value={surface} onChange={e=>changeSurface(e.currentTarget.value)}><option value="matte">Matte</option><option value="metal">Metal</option><option value="texture">Procedural texture</option></NativeSelect></label>
    </Flow>
    <Flow direction="inline" wrap="wrap" gap="sm">
      <Button onClick={orbit}>Orbit camera</Button>
      <Button onClick={()=>{mesh.setRotation(0,mesh.rotation[1]+.35,0);viewport.current?.invalidate();}}>Rotate model</Button>
      <Button aria-pressed={playing} onClick={()=>setPlaying(v=>!v)}>{playing?'Pause rotation':'Play rotation'}</Button>
      <Button onClick={selectModel}>Select model</Button>
      <Button onClick={()=>{viewport.current?.select(null);setSelection('No selection');}}>Clear selection</Button>
    </Flow>
    <Text as="p" role="status">{selection}</Text>
    <Text as="p" data-graphics-stats>{stats ? stats.backend+' · '+stats.triangles+' triangles · '+stats.drawCalls+' draw calls · '+stats.cpuMs.toFixed(2)+' ms CPU' : 'Initializing renderer'}</Text>
    {error&&<Text as="p" role="alert">{error}</Text>}
  </Flow>;
}
createRoot(document.getElementById('graphics-preview')!).render(<ModelLab/>);
