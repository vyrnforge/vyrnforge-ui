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

Start with React 3D as the reference. Verify strict compilation, default/private artifact boundaries, generated source configuration, browser interactions, responsiveness, keyboard operation and actual-size visual review. Only after the reference passes review, align React 2D and other studio adapters with the accepted experience. Native guides remain available and the seven-package public architecture stays unchanged.

Canonical architecture: [Package Architecture](https://docs.google.com/document/d/1Nv8s6vHnTxEzlqFP8RhEiu1GsB1DiUuAs3FOPhyq-bo/edit), [Testing & Conformance](https://docs.google.com/document/d/1_heW8tGt61-_yx_wYQCq30pefdR3_UQAyu-cEHg4YoM/edit), [Accessibility & Interaction](https://docs.google.com/document/d/1r660FeFPUY4YBuWJ5fW-dTMtgVHbyFYAIAqRQDRo90o/edit), [Visual Design Language](https://docs.google.com/document/d/1r7O3zo2DLl-4NO2j1znEHLWtk_5oB0xJ455QU1HUnLU/edit).
