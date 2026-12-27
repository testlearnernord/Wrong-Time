# Wrong Time — repository instructions

The owner decides scope and game design. Read README.md and docs/WORLD_BUILDING.md before implementation. This is a world-building prototype, not an instruction to implement the entire proposed game.

- Prefer deterministic, data-driven pure world logic separate from rendering and UI.
- Keep one authoritative world coordinate system and seed. Avoid duplicate geometry, gameplay state, or parallel systems.
- Preserve the ability to explore the entire continuous map and return to Kiel.
- Record approximations, provenance and licenses; never label modern geography or invented relief as an accurate prehistoric reconstruction.
- No paid services, runtime AI APIs, telemetry, runtime CDN dependencies, copyrighted game assets, or spending without owner approval.
- Keep assets original/procedural or compatible and verifiably licensed. Preserve third-party license notices.
- Keep changes small, reproducible, and independently testable. Run npm test and npm run build; use browser smoke tests for rendering/control changes.
- Do not silently add settlement, character, combat, crafting or story features until the world prototype is evaluated.
- Avoid committing node_modules, generated geography, build outputs or test artifacts.
