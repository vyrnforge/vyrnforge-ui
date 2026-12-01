# Graphics 0.10.0-rc.1 — release candidate

## 0.9 advanced 3D
Optional per-mesh geometry LOD based on projected conservative bounds. Selected objects, picking and shadow rendering retain canonical geometry. LOD is used by the advanced WebGL renderer; Canvas fallback uses the original geometry. Alternate LOD geometries must fit canonical bounds. No automatic simplification/hysteresis. Instance matrices reuse bounded CPU and GPU staging allocations (4096 instances per submission). GPU textures retain inactive entries within a 64 MiB estimated mipmapped RGBA8 budget; active resources may exceed it, and actual driver memory is not measured. Shadow targets are lazily allocated and released when disabled; resolution changes reallocate. World bounds use affine center/extent math.

## 0.10 conformance
Dedicated exact-commit verification: build, all Node tests, strict TS consumer and adapter checks, built export import test, browser-native/React StrictMode mount, picking, switch, retained SVG, unmount, and forced software WebGL 2 in Chromium. Browser fixture uses existing root locked dependencies in CI. Local standalone dev dependency versions remain provisional. No publication.

## Release gates
Existing PR Validation on 0.8 failed: package-artifact selector rejects unknown scope graphics (run 46544130643). This is an architectural blocker, not evidence of a rendering failure. Seven-package contract remains authoritative. Dedicated candidate validation does not replace required ci-gate. Before v1.0: successful actual build/React/browser evidence, physical GPU tests on supported hardware, browser visual parity, performance/memory measurements, accessibility review and approval of canonical package/dependency/product projection, lockfile/Nx/release integration and licensing. Do not bypass public package verifier, merge automatically or claim production certification.
