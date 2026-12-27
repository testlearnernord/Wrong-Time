# Wrong Time — repository instructions

The owner decides scope and game design. Read README.md, docs/GAME_VISION.md, docs/DESIGN_LOG.md, docs/WORLD_BUILDING.md and docs/HANDOVER.md before implementation. The vision is a provisional brainstorm and the design log distinguishes current directions from proposals and unresolved questions. This is a world-building prototype, not an instruction to implement the entire proposed game. New requests and approved decisions may change the vision.

- Prefer deterministic, data-driven pure world logic separate from rendering and UI.
- Keep one authoritative world coordinate system and seed. Avoid duplicate geometry, gameplay state, or parallel systems.
- Preserve the ability to explore the entire continuous map and return to Kiel.
- Record approximations, provenance and licenses; never label modern geography or invented relief as an accurate prehistoric reconstruction.
- No paid services, runtime AI APIs, telemetry, runtime CDN dependencies, copyrighted game assets, or spending without owner approval.
- Keep assets original/procedural or compatible and verifiably licensed. Preserve third-party license notices.
- Record meaningful owner decisions and design changes in docs/DESIGN_LOG.md; keep the game vision and current milestone aligned. Never silently turn a suggested future feature into an approved task.
- Keep changes small, reproducible, and independently testable. Run npm test and npm run build; use browser smoke tests for rendering/control changes.
- Do not silently add settlement, character, combat, crafting or story features until the world prototype is evaluated.
- Avoid committing node_modules, generated geography, build outputs or test artifacts.

## GitHub is the truth

- The committed repository, current branch/PR and owner-approved decisions are the authoritative project record. Chat history and local scratch files are not. At session start, inspect main, open PRs, CI and the latest handover; do not assume the previous session succeeded.
- Use focused branches and PRs for meaningful work. Describe intent, scope/non-scope, design decisions, important files, reproducible tests and results, known limitations, and the next step. Do not mix independent features into one PR.
- Before a chat handover or the end of a meaningful coding session, update docs/HANDOVER.md with the verified current state, commands, test/deployment status, open risks and actionable next tasks. Record unfinished work and its branch/PR honestly. Do not mark an unmerged change as present on main or an unverified deployment as live.
- Separate current implementation from provisional design. Maintain stable decision IDs, update relevant docs in the same PR, and link older decisions when superseded. A new chat should be able to resume without reconstructing the conversation.
- World Lab is being built for eventual **one individually controlled human-scale 3D protagonist in third person**. The survey camera is a diagnostic; terrain/vegetation queries must be usable by future character movement and collision systems. Don't implement the character prematurely or build a separate world for ground-level play.

- KKPPRs: bundle substantial, cohesive changes with implementation, tests, documentation and handover. Avoid trivial PRs and unnecessary interruptions; do not merge failed or unverified changes. The owner approved 1:10 as a scale experiment, not final game scale. Concept art is non-binding.
