# KVEE Website — Design & Architecture Guardrails

## Visual Identity
- **Default Dark + Strict 2-Tone**: Default theme is Dark (`--bg: #0A0A0A`, `--fg: #F4F4F0`), toggleable to Light (`--bg: #F4F4F0`, `--fg: #0A0A0A`). Never introduce accent colors, decorative grays, drop shadows, blurs, or gradients.
- **Tactile Background Grain**: Keep `GrainOverlay.tsx` active as a fixed, non-interactive monochromatic noise layer (`pointer-events: none`, opacity `0.045–0.06`) calibrated for both Dark and Light modes.
- **Swiss/Brutalist Geometry**: Enforce `border-radius: 0px` globally and `1px solid var(--fg)` structural borders.

## 3D Installation (`SculptureIntro.tsx`)
- Always load the sculpture from `/public/models/` with automatic `Box3` centering and viewport-aware scale normalization.
- Support full 360° OrbitControls exploration and strictly separate drag from click (`< 5px` threshold) before triggering the explosion.
- Keep explosion logic compatible with both multi-mesh models and single-mesh geometries (`toNonIndexed()` triangle burst).
- Keep 3D lighting and scene background synced with the global Dark/Light inversion toggle.

## Content & Layout Integrity
- Store all artworks, dates, bio, and asset paths exclusively in `src/data/kvee.ts`.
- Preserve `position: sticky` stacking cards, progressive scale depth, and clickable stacked headers across desktop and mobile.
