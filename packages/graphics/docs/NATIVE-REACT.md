# Native-first graphics — 0.5.0 candidate

Native 2D and 3D plus React are the current implementation scope. Angular, Vue and further Elements integration are deferred; the original experimental custom element remains compatible.

## Public candidate entry points

| Entry | Responsibility |
| --- | --- |
| @vyrnforge/graphics/2d | 2D scene, affine transforms, Canvas renderer, viewport and picking |
| @vyrnforge/graphics/3d | Existing 3D engine and viewport, with explicit dimensional aliases |
| @vyrnforge/graphics/react/2d | Graphics2D React host |
| @vyrnforge/graphics/react/3d | Graphics3D React host |

The original root and 0.4 subpaths are retained for compatibility. 2D does not import 3D or React. Both native viewports use a framework-neutral internal viewport implementation that owns requestAnimationFrame, coalesced invalidation, resize and pixel limits, visibility, pause, telemetry, and disposal. Renderers and picking are dimension-specific.

React is an optional peer. React owns the host div; the native engine owns the canvas and frame loop. Callbacks are updated after commit, without viewport recreation. Changing mode/backend delegates to native methods; replacing scene, camera, pixel budget or label remounts. Keep scene and camera identities stable with useMemo or equivalent. Do not copy individual frame updates into React state unless needed; provide accessible DOM selection, text alternatives and explicit animation controls.

## Run

From packages/graphics, use the repository's supported Node version. Install dev dependencies before running npm test and npm run typecheck. Run python -m http.server 8000, then open /examples/network2d.html or /examples/index.html. python build.py rebuilds the original offline 3D playground. The React TSX files are examples to import into an existing React application, not standalone bundled demos.

## Scope and limits

2D supports rectangle, circle, polygon, polyline, hierarchy, affine transforms, opacity, fill/stroke, pan/zoom, picking and Canvas 2D. It is not yet a complete vector or game engine: text rendering, sprites, paths/curves, clipping, tilemaps, spatial acceleration and SVG/GPU 2D backends remain future work. Hit tests are geometric approximations; stroke joins and CSS alpha are not fully represented. The 3D renderer algorithms are unchanged.

This is a private evaluation candidate outside the seven-package workspace. The React subpaths are provisional until the approved architecture determines whether to project them into the existing React port. No workspace registration or release is authorized by this change. Full browser and React runtime/Strict Mode validation, hardware GPU, accessibility, TypeScript and repository CI are required before promotion.
