# Wrong Time — current development handover

**Updated:** 2026-12-27 · World Lab 0.2.0  
**Authoritative project location:** https://github.com/testlearnernord/Wrong-Time  
**Live prototype:** https://testlearnernord.github.io/Wrong-Time/  
**Owner's explicit workflow:** GitHub is the truth. A subsequent ChatGPT session must resume from the repo, not rely on conversation memory.

## Start here in a new session

1. Inspect the actual latest main HEAD, open PRs, CI and deploy workflow. This file describes the development checkpoint; do not assume a proposed PR has been merged or deployed.
2. Read [AGENTS.md](../AGENTS.md), [GAME_VISION.md](GAME_VISION.md), [DESIGN_LOG.md](DESIGN_LOG.md) and [WORLD_BUILDING.md](WORLD_BUILDING.md). Design ideas in the vision are provisional; only owner-approved directions and the current milestone authorize implementation.
3. Review the current PR and the implementation/tests listed below. Run local tests and build before changes. Avoid duplicate systems and unnecessary refactors. Keep updates in focused PRs with a fresh handover and relevant design log entries.

## Latest owner instruction / agreed scope

Continue world building after the initial 0.1.0 free-flight terrain. The owner explicitly reiterated that the final game follows **one 3D playable character controlled in third person**, so ground quality, human scale and future collision/movement compatibility matter as much as the regional overview.
No NPCs, settlements, combat, inventory, crafting or story yet. No paid assets or infrastructure. Keep the whole Cimbrian peninsula recognizable and free to explore; 1:55 compression is still an experiment.

## Current development checkpoint

PR: [#1 — World Lab 0.2](https://github.com/testlearnernord/Wrong-Time/pull/1), branch `world-lab-0.2-ground-survey`. Starting main commit: `0156cfe85e3fec843ed310e03f812e6ee65f129c`.  
Version 0.2.0 changes:
- `src/world/coast.ts`: one modern vector shoreline, exact coastal-band distance, higher-resolution raster, signed propagation; `terrain.ts`: continuous shared sampling, gentler regional relief, blended visual biomes.
- `src/render/landscape.ts`: bounded near detail LOD with shared query, finer surface material.
- `src/render/vegetation.ts`, `groundcover.ts`: multi-lobed tree crowns with near/far geometry levels, local deterministic grass and stones; patch streaming budget, no external art or gameplay objects.
- `src/render/flight.ts`, `main.ts`, `index.html`: G / map button toggles 1.70 m diagnostic ground view; slow WASD/Shift, returns to flight on jump/reset. This is intentionally not an actual character controller. HUD diagnostics expose state for browser tests.
- `tests/world.test.ts`, `tests/flight.spec.ts`: geographic bounds, modern shoreline accuracy at source resolution, shared height/shore sign, deterministic relief and human-scale camera controls/streaming.
- Documentation, design decisions D-019–021, PR template, this handover.

## Reproduce

Node 22 or 24, desktop WebGL browser.
```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run dev
```
For a pre-installed Chromium use `CHROMIUM_PATH=/path/to/chromium npm run test:browser`. Browser tests launch the production preview. `src/generated/geography.json`, `dist`, `node_modules` and test screenshots are generated/ignored, not source. GitHub Pages publishes via the Deploy World Lab workflow, separate from CI; check live HUD version after deploy.

## Verification at this checkpoint

- Pure world tests: **7 passed**. Terrain diagnostic peak ~39.7 game m; selected inland sample western mean ~6.1 m and eastern mean ~17.2 m. No claim these are survey elevations.
- TypeScript + Vite production build: **passed**; Vite reports a large JS chunk (~1.25 MB minified, ~311 kB gzipped).
- **Browser regression passed** (Chromium SwiftShader via `CHROMIUM_PATH=/tmp/chromium npm run test:browser`, 1 test, ~1.8 minutes for the full run). Verified the 1.70 m mode, WASD movement, close terrain/ground-cover streaming and release at overview, ascent, return to Kiel and jump to Nordjütland, no JS console/page errors. Visually inspected aerial, ground and overview screenshots. A small compact-desktop HUD layout correction followed; it does not change control or world logic.
- GitHub PR CI on implementation commit `c6b317edaeb7c573db8d630e20542d9aa04605c4`: success.
- Owner hardware performance and playability: not yet evaluated for 0.2.0. Headless software rendering is not a valid hardware FPS benchmark.
- Deployment: verify the current workflow and actual live version; do not infer success from this file.

## Known limitations / important decisions not made

- Modern geometry is still the scaffold. Smoother coastline samples do not constitute palaeogeography; actual ancient coastlines especially in northern Jutland/Limfjord and the Wadden Sea may differ considerably. See sources in the world brief.
- Synthetic elevations, no real DEM, rivers, lakes or hydrology. Far shore detail is constrained by coarse meshes and source data. Terrain mesh and continuous sampler approximate each other; they are not yet collision-tested for a body.
- Foliage and rocks are procedural placeholders, grass sparse with finite draw distance. No collisions or shadows for vegetation, character assets, walking animation, gravity or swimming. The G view deliberately floats over water where present; it is a survey tool not a movement contract.
- No final map scale, art direction, system requirements, gameplay speed, historical content, tech progression or commercial release chosen.
- No further gameplay features should be inferred from this experiment.

## Recommended next work, in order (requires iterative owner feedback)

1. Owner: load the current build, start near Kiel, press G, use WASD and Shift; compare ground height and texture, trees, water and sense of scale. Fly to Schlei, Flensburg, west coast and northern Jutland; test travel distances and FPS. Gather precise feedback/screenshots.
2. Research free/licensed geographically referenced terrain and historical coastline sources near Kiel / western Baltic; choose a small test patch and identify uncertainty. Do not silently substitute a modern DEM for a Neolithic reconstruction or guess a uniform sea-level offset. Keep source provenance, attribution and reproducibility.
3. Improve collision-grade close terrain and ground-cover density/quality based on the ground survey. Verify mesh-versus-sampler errors, coast profile, object placement and terrain LOD transitions at future player speed. Then prototype a visible single character, actual walk and third-person follow camera **only after owner agrees**.
4. Keep simulation/state architecture separate from the renderer. Settlement/NPC simulation and other game ideas remain deferred until the world feasibility gate is accepted.

Update this handover and the PR description at the end of the next meaningful coding session or before a chat switch; do not delete the design history.
