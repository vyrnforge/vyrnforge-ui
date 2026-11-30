# Vyrnforge Graphics SDK 0.6.0 — candidate

One native graphics engine family, with independent 2D and 3D entry points and thin optional React hosts. Experimental, private, outside the approved VyrnForge workspace until adoption review.

| Module | Capability |
| --- | --- |
| `@vyrnforge/graphics/2d` | Canvas 2D, scene hierarchy, affine transforms, primitives, paths, gradients, clipping, text, selection |
| `@vyrnforge/graphics/3d` | Existing 3D meshes, materials, cameras, BVH, Canvas/WebGL rendering |
| `@vyrnforge/graphics/react/2d` | React Graphics2D |
| `@vyrnforge/graphics/react/3d` | React Graphics3D |

Both dimensions share viewport scheduling, resize, resource lifecycle and pixel-budget infrastructure. The 2D entry point does not import 3D or React. Old V10 imports remain for compatibility; WebGL is experimental and React runtime validation is pending.

## Native
```js
import { Scene2D,Shape2D,Camera2D,GraphicsViewport2D } from '@vyrnforge/graphics/2d';
const scene = new Scene2D();
scene.add(Shape2D.circle('marker',40));
const viewport = new GraphicsViewport2D(document.querySelector('#host'), {
    scene, camera: new Camera2D()
});
viewport.invalidate();
// Call viewport.dispose() when removing the host.
```

## React
```jsx
import { useMemo } from 'react';
import { Scene2D,Shape2D,Camera2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';

export function Diagram(){
    const {scene,camera}=useMemo(()=>{
        const scene=new Scene2D();
        scene.add(Shape2D.circle('marker',40));
        return {scene,camera:new Camera2D()};
    },[]);
    return <Graphics2D scene={scene} camera={camera} style={{height:320}}
        onPick={(hit,viewport)=>viewport.select(hit?.node??null)}/>;
}
```

Run `npm install`, `npm run build`, `npm test`, `npm run typecheck` locally. All public entrypoints target `dist/`. React is authored in strict TypeScript; JavaScript consumers use the generated ESM. Serve this directory using `python -m http.server 8000` and open `/examples/network2d.html`, `/examples/vector2d.html` or `/examples/index.html`. `python build.py` generates the original standalone 3D example.

See [Native and React scope](docs/NATIVE-REACT.md), [Adoption gates](docs/ADOPTION.md), [validation](docs/VALIDATION.md). Angular, Vue, further Elements development, SVG/GPU 2D, sprites, tilemaps and public workspace integration are deferred.
