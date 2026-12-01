# Private Graphics examples

Documentation routes (default next channel):
- /next/native-web/graphics/
- /next/react/graphics/
- /next/react/graphics/3d/
- /next/react/graphics/3d/api/
- equivalent 2d and Native Web routes.

Build standard docs using pnpm build:docs. The source-backed guides and references are present in normal artifacts; the candidate's executable runtime is not bundled by default.

For an authorized local preview in PowerShell:
```powershell
pnpm install --frozen-lockfile
$env:VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW = "1"
pnpm build:docs
node apps/docs/serve.mjs
```
Open http://127.0.0.1:4173/next/react/graphics/3d/. Unset the environment variable and rebuild before publishing documentation. The flag is not an access-control mechanism. Do not deploy preview artifacts publicly until Graphics distribution is approved.

Examples use the same native engine APIs and the React TypeScript adapters, not fake visualizations. Preview frames are sandboxed and loaded only on relevant pages. Controls use the existing public VyrnForge UI responsibilities. No public component/product graph or package boundary changes.
## React 3D reference studio

The React 3D guide now contains progressive lessons and a private studio. Use its full-width link to open the standalone workspace. The generated TSX recreates the current starting scene; it deliberately excludes editor UI, selected-object state and elapsed animation time. See `documentation/graphics/REACT-STUDIO-CONTRACT.md` for the reference contract. React 2D now shares the studio workspace and developer tools. Its presets cover vector paths, layered diagrams and a 65,536-cell tilemap. Both studios are private previews; Native Web remains unchanged.
