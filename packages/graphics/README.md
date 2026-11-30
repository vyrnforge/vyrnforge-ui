# Vyrnforge Graphics SDK 0.4.0 — V10

An experimental native browser graphics SDK, migrated from the V9 geometry and advanced-rendering engine. This is a release candidate for integration evaluation, not a production-certified release. Zero third-party runtime dependencies; React is supplied by a consuming application only if using its adapter. Nothing is published to a package registry.

## Quick start

Open `examples/standalone.html` in a modern browser supporting import maps (no server required). The standalone embeds modules in data URLs; restrictive CSP can block it. For source development, use `python -m http.server 8000` from this folder and open `http://localhost:8000/examples/`. Source JavaScript is readable, not minified. Build the offline demo with `python build.py`.

Install the local package in an application, using the provided tarball:

```sh
npm install ./vyrnforge-graphics-0.4.0.tgz
```

```js
import { SceneNode, Mesh, Geometry, Camera3D, PBRMaterial, GraphicsViewport } from '@vyrnforge/graphics';

const scene = new SceneNode('scene');
const cube = scene.add(new Mesh('cube', Geometry.box(), new PBRMaterial({
    color: [.22, .7, .64], metallic: .7, roughness: .3
})));
const camera = new Camera3D({ eye: [4, 3, 6] });
const host = document.querySelector('#viewport'); // assign nonzero CSS width and height
const viewport = new GraphicsViewport(host, {
    scene, camera, backend: 'auto', mode: 'demand', maxDpr: 1.5,
    label: 'Interactive equipment model',
    onError: error => console.warn(error)
});
const unsubscribe = viewport.subscribe(stats => console.log(stats));
cube.setRotation(0, .4, 0);
viewport.invalidate();
// At application unmount:
// unsubscribe(); viewport.dispose();
```

## Package boundaries

| Import | Responsibility |
|---|---|
| `@vyrnforge/graphics/core` | Scene graph, 4×4 matrices, legacy orbit camera, materials, particles, effects |
| `@vyrnforge/graphics/rendering` | Meshes, geometry, perspective camera, renderer contract, basic renderers, resource cache |
| `@vyrnforge/graphics/spatial` | Bounds, frustum, geometry-local BVH and picking |
| `@vyrnforge/graphics/advanced` | PBR, textures, HDR candidates, shadow targets, instancing, bloom |
| `@vyrnforge/graphics/viewport` | Browser lifecycle, capabilities, renderer selection, scheduling, telemetry |
| `@vyrnforge/graphics/web-component` | Explicit native custom-element registration |
| `@vyrnforge/graphics/react` | Hook factory using consumer-provided React hooks |

The root barrel exposes the engine and viewport; adapters are separate subpaths. ESM only, no CommonJS build. Modules have no import-time DOM or global namespace mutations. Side-effect metadata and subpath exports enable selective consumption; actual bundler tree-shaking sizes have not been measured. Hand-authored declarations document the supported public surface; they are not generated from strict TypeScript implementation code.

## Viewport lifecycle

- Host owns layout; viewport owns its single canvas and renderer, not scene data. Use a dedicated, nonzero-sized host. Do not put content inside the owned canvas.
- `auto` prefers WebGL 2 when present and not recognized as software; otherwise Canvas. Hardware identification can be unavailable. Explicit `webgl` tries the backend but still falls back if initialization or rendering fails. A fresh canvas is used, not a context switch on the same canvas. HDR is a candidate until actual framebuffer allocation succeeds.
- Demand rendering coalesces invalidations. Call `invalidate()` after mutations to scene, camera or renderer options. Continuous mode invokes `update(dt, viewport)` before rendering, with delta clamped to 100 ms. `setPaused(true)` stops continuous drawing, allowing a final requested frame; `setMode('demand')` stops animation. Hidden documents suspend the frame loop. ResizeObserver and window resize trigger invalidation. DPR and pixel budget bound allocation (rounding may slightly exceed the nominal budget).
- `subscribe()` returns an unsubscribe function. Stats include CPU submission time, not GPU completion time. The counts differ by backend (Canvas counts painted faces; GPU counts submissions). Do not compare raw draw counts as equivalent units.
- `pick(clientX, clientY)` expects viewport client coordinates. `select(mesh)` highlights the mesh and invalidates. Object selection can also be driven by accessible DOM controls.
- `dispose()` is idempotent and cancels scheduled frames, detaches listeners and observer, removes the owned canvas and releases renderer resources. A disposed viewport cannot be reused. Create a new viewport on remount; scene objects can be retained.
- If application update callbacks throw, the viewport pauses and reports the error. If GPU rendering fails or a context-loss event arrives, it switches to Canvas. GPU restoration is explicit via `setBackend('webgl')`; automatic GPU recovery is not implemented. No guarantee of cleanup if third-party injected factories leak resources before throwing.
- Geometry and texture buffers are immutable **by convention** after construction; rebuild and replace rather than mutate after upload/BVH caching. Transforms and visibility can change at any time. See `docs/INTEGRATION.md` for adapter use and limitations.

## Development and verification

```sh
npm test                         # no npm dependencies required
npm install                      # dev-only TypeScript compiler, if not already installed
npm run typecheck
python build.py
# optional browser tests (requires Python Playwright and installed Chromium)
python tests/browser-smoke.py
npm pack                         # creates the local SDK tarball; private prevents publish
```

The V9 reference applications remain in the original V10 source archive and are not yet migrated to this SDK. This repository candidate imports the V10 engine, not the legacy applications.

See `docs/VALIDATION.md` for test evidence and release gates. V10 preserves V9 features but does not increase astronomy detail or add WebGPU, full IBL, transparency, physically based refraction or full context restoration. This candidate is staged outside the existing seven-package workspace. See docs/ADOPTION.md for the integration decision and gates.
