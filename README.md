# Wrong Time

**World Lab 0.3.0** — a browser-based 3D terrain and camera prototype for a planned historical sandbox RPG set around 3000 BCE on the Cimbrian peninsula.

**Live prototype:** https://testlearnernord.github.io/Wrong-Time/

This milestone is intentionally a **world-building experiment**, not the game itself. There is no character, combat, crafting, settlement system or story yet.

## Design documentation

- [Game vision](docs/GAME_VISION.md) — the original premise, player fantasy, potential gameplay and long-term design direction; **a living brainstorming document, not a feature specification**.
- [Design log](docs/DESIGN_LOG.md) — decisions and agreements, proposals, open questions, and how to continue work across development sessions.
- [World-building brief](docs/WORLD_BUILDING.md) — implemented prototype, current milestone boundaries and validation gates.
- [Current session handover](docs/HANDOVER.md) — start here when continuing in a new chat.
- [Repository instructions](AGENTS.md) — constraints and collaboration guidance for future development.

The owner decides what to approve, revise or remove. Keep design exploration separate from the current implementation scope.

## Explore

- **WASD** / arrow keys: fly horizontally.
- **Shift**: boost.
- **Q / E** (or Ctrl / Space): descend / ascend.
- Click the world and move the mouse to look around; **Esc** releases the pointer. Drag-to-look also works if pointer lock is unavailable.
- Mouse wheel adjusts flight speed.
- **G**: toggle 1.70 m ground survey mode (or the map-panel button). WASD at 1.4 m/s, Shift at 4.5 m/s; follows terrain or water level and is **not** a walking character/physics simulation.
- **M**: whole-peninsula aerial overview.
- **R**: return to Kiel.
- **H**: toggle HUD.
- Click on the minimap or pick a regional viewpoint to jump there.

## Running locally

Node 22 or 24, npm, and a desktop WebGL-capable browser.

```sh
npm ci
npm test
npm run dev
```

Open the address printed by Vite. To test the static production build:

```sh
npm run build
npm run preview
```

For browser regression tests: `npx playwright install chromium`, then `npm run test:browser` after building. Set `CHROMIUM_PATH` to an existing Chromium executable if desired.

## Geographic and historical assumptions

- Modern land geometry is derived at build time from [Natural Earth](https://www.naturalearthdata.com/) 1:10m land polygons, supplied through [world-atlas](https://github.com/topojson/world-atlas). Natural Earth data is public domain; see [terms of use](https://www.naturalearthdata.com/about/terms-of-use/).
- Bounds: 7.60–11.46° E, 53.55–57.96° N. Includes Jutland, Schleswig-Holstein, adjacent islands and coastal waters.
- Local latitude/longitude projection with **1:10 horizontal compression**; a game metre is not a real geographical metre. World rectangle about 24 × 49 km. Elevation is independent and stylized.
- Adaptive quadtree terrain meshes (128 roots, max 640 resident nodes, up to 4 new nodes per frame), vector-seeded coast field, synthetic regional relief, denser woodland/ground cover, distant canopy approximation and procedural sky/water. Terrain inspired by broad regional contrasts, not surveyed geology.
- **This is not a palaeogeographic reconstruction.** Shorelines, sea level, rivers, lakes, peatlands, woodland distribution and archaeological sites around 3000 BCE require further research. Modern coastlines are an explicitly temporary geographic scaffold.
- No third-party art packs, no paid services, no runtime AI or map API, no accounts or telemetry. Geometry and foliage are generated locally. Dependencies are locked; see their licenses.

## Architecture

`scripts/prepare-geography.mjs` extracts and clips the public-domain land data into a generated JSON file (ignored by Git). `src/world` contains independent projection, deterministic noise and terrain fields. `src/render` contains Babylon.js terrain, water, vegetation and flight implementations; `src/main.ts` wires the UI and renderer. Pure world tests do not depend on a browser.

Design decisions are provisional until approved by the owner.

## Deploying

The static `dist/` output can be served over HTTPS. This project includes a Pages workflow; **GitHub Actions** is configured as the Pages source. Successful CI for a push to main automatically triggers Deploy World Lab for the verified commit; manual dispatch on main remains available. No backend is needed. Deployment is separate from merging; confirm the latest workflow and the in-game version before describing a change as live.

Project code: all rights reserved unless the owner later chooses a license. Third-party dependencies and geographic data retain their own licenses.
