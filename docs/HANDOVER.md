# Wrong Time — World Lab 0.3 handover

Date: 2026-12-27. GitHub is the truth. Read AGENTS.md, GAME_VISION.md, DESIGN_LOG.md, WORLD_BUILDING.md and Issue #2. Inspect current main, branch/PR, CI, and live version rather than assuming release.

## Checkpoint

Branch `world-lab-0.3-scale-streaming`, based on verified main `877654c5e061247dbd254cd4b46abeee59b56b07`. Owner approved 1:10 as an experiment after finding 1:55 too small from hero perspective. Concept art is non-binding. Work is cohesive under KKPPRs.

- Scale and flight/overview adaptation: geography.ts, flight.ts, main.ts.
- Adaptive terrain: world/terrain-lod.ts and render/landscape.ts. 128 roots, 640 max resident nodes, 4 new nodes per frame, ~1.5 m finest spacing. Shared Terrain sampler, no alternate world model.
- Terrain coast resolution, clustered forest, distant canopy and grass density, procedural cloud sky/water glints. Still modern source geography and synthetic heights, no purchased or imported art.
- Ground survey uses 1.70 m eye height, 1.4 m/s / Shift 4.5 m/s. Not a real player controller.
- Unit tests cover dimensions, coast/relief, tile split coverage and travel scale; browser regression verifies ground/flight, streaming release at overview, jumps and JS errors. CI now runs browser test and uploads screenshots for review.

## Verification

PR #3: https://github.com/testlearnernord/Wrong-Time/pull/3. Local clone unavailable (container DNS cannot reach GitHub). First CI run 52146061530: 9/9 world tests and production build passed; Playwright installation failed on ubuntu-latest (26.04). Runner pinned to Ubuntu 24.04; second run 52146170941 passed installation, world tests and build, browser regression passed (run 52146170941, screenshot artifact 17990454123). Visual inspection showed a forest-obstructed Kiel preset, stretched cloud bands at the horizon and aliasing on the overview sea. Follow-up in the same PR adds deterministic land-side coastal viewpoint selection, smooth cloud projection, distance-faded water detail, original bark/leaf textures and a closer tree fork; new head requires full CI/browser re-verification. The screenshot FPS (2–3 in software rendering) is not representative of the owner's hardware. CI also reported one critical npm audit finding in the existing locked dependency set and a large JS bundle warning; investigate separately, no automatic forced dependency upgrade. The Pages workflow now dispatches automatically after successful main-push CI, pins the verified SHA and rejects stale deployments. Do NOT infer that PR is merged, browser passed or Pages deployed until verified. Check the PR head workflow, then view screenshot artifacts. Run `npm ci && npm test && npm run build`, install Chromium via `npx playwright install --with-deps chromium`, run `npm run test:browser`. Existing live version may remain 0.2.0. Use the same PR for corrections.

## Known limitations and next work

Check coastline mesh seams, ground/sampler error, initial load and memory, distant canopy transitions, FPS and actual sense of scale on owner hardware. Review aerial and ground screenshots before merging. Existing terrain remains a synthetic modern scaffold, not a reconstruction; no new DEM or archaeological sources. Ground mode floats over water; no character, collision, shadows, NPCs, settlements or crafting. Next: finish verification and fix any issues in this PR; after release, evaluate owner playtest, then improve historical geography/terrain and later third-person movement on the same surface. Do not start a parallel system or silently promote concept art to a requirement.

No new runtime dependencies or paid services. Record CI/release evidence in PR and update handover when verified.
