# React documentation studio — reference implementation

Status: implementation candidate; not a new public package or an amendment to approved component contracts.

## Responsibilities

The React guide teaches the task, while a studio is an optional executable documentation example. Each studio owns its typed configuration, validation, presets, runtime mapping and generated consumer source. The documentation app may reuse presentation slots and small deterministic helpers; it must not become a universal component runtime. Existing Component Playground adapters remain intact.

- Preview must use the actual implementation, not a simulation.
- Presets and reset restore the initial configuration; object selection and playback time are transient. Code exports reproduce the configured starting scene, not the live elapsed animation frame.
- Controls must have accessible labels and ordinary keyboard operation. Selection has a non-pointer alternative. Motion starts paused and is explicitly initiated.
- The workspace uses VyrnForge token-driven surfaces and existing public components, and reflows into a single column when narrow.
- Source is copyable React TypeScript using candidate package entry points; do not copy internal studio infrastructure into applications.
- Event history is bounded. Renderer metrics are measured at runtime; CPU submission is not GPU duration or FPS. Requested backend and actual backend are distinct.
- Graphics is a private evaluation package. The default documentation build must never bundle its runtime. The opt-in preview flag is not access control.

## Evidence and rollout

Start with React 3D as the reference. Verify strict compilation, default/private artifact boundaries, generated source configuration, browser interactions, responsiveness, keyboard operation and actual-size visual review. The 3D reference has passed candidate and repository CI at 8b08edac; 2D adopts the same private workspace and developer-tools presentation in this review candidate. Neither visual approval nor canonical adoption is inferred from passing CI. After visual acceptance, align other studio adapters incrementally without replacing their public contracts or verified behavior. Native guides remain available and the seven-package public architecture stays unchanged.

Canonical architecture: [Package Architecture](https://docs.google.com/document/d/1Nv8s6vHnTxEzlqFP8RhEiu1GsB1DiUuAs3FOPhyq-bo/edit), [Testing & Conformance](https://docs.google.com/document/d/1_heW8tGt61-_yx_wYQCq30pefdR3_UQAyu-cEHg4YoM/edit), [Accessibility & Interaction](https://docs.google.com/document/d/1r660FeFPUY4YBuWJ5fW-dTMtgVHbyFYAIAqRQDRo90o/edit), [Visual Design Language](https://docs.google.com/document/d/1r7O3zo2DLl-4NO2j1znEHLWtk_5oB0xJ455QU1HUnLU/edit).

## Scope of this review

The shared workspace and developer-tools panel serve both dimensions. The 2D studio exposes Canvas/SVG, vector paths, solid/gradient paint, transforms, annotation ordering, camera pan/zoom and tilemap workload. Its annotation has fixed geometry and style; the inspector edits artwork. Sprite guidance is source-only. The 3D studio has object, camera and conditional lighting controls. Both export starting-scene code, not editor UI or transient selection. Full-width private preview links remain opt-in; source and guides remain in default builds. Existing Component Playground behavior is intentionally untouched pending visual acceptance and a separate impact review.
