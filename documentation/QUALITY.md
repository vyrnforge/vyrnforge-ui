# Quality and release validation

Begin with `pnpm impact:plan` and validate the affected projects with `pnpm check:changed`. An unknown path, unresolved import or repository-level change selects broader validation. Use `pnpm check` for source policy, token drift, native builds, type checking, Vitest and built export validation.

Install browser runtimes once with `pnpm exec playwright install`. Run `pnpm test:browser` for Chromium Web coverage. Set `VF_COMPONENT_PORT` and optionally `VF_COMPONENTS` for a focused test. The browser matrix runs each implemented port with Chromium, Firefox and WebKit. `pnpm test:consumer` packs the workspace packages and checks clean-consumer import, declaration, SSR and bundle behavior. Release readiness also runs Changesets and the full UI and documentation browser suites. Repository-wide PR changes must pass full packed-consumer and cross-browser validation before admission. Scoped plans also run shared product and test-infrastructure suites after native builds.

Owner evidence covers native semantics, keyboard and pointer behavior, accessible labels, focus, forms, responsive and RTL layouts, light and dark themes, and applicable reduced-motion or forced-color states. Apply WCAG 2.2 AA to the library's responsibilities and validate framework-specific APIs and SSR/hydration where supported. Automated evidence is supplemented by actual-size rendered review for visual changes.

Confirm configured export targets against native build artifacts and test public specifiers from installed packages. Review the public export plan before syncing. Existing export changes require explicit review. Keep documentation examples executable and retain evidence for each public port.
