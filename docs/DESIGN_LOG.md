# Wrong Time — design log and decision status

**Starting snapshot: 2026-12-27.** This is a living record, not a contract.
Read [GAME_VISION.md](GAME_VISION.md) for the motivations and original design ideas, [WORLD_BUILDING.md](WORLD_BUILDING.md) for the actual prototype, and [../AGENTS.md](../AGENTS.md) for repository workflow.

## How to read this log

- **Current direction:** the owner explicitly requested this direction, or it is a verified implementation decision for the current prototype. It is still revisable.
- **Proposal:** discussed or suggested, not accepted as a required feature. Test/decide before implementation.
- **Deferred:** deliberately not part of the current milestone. May be revisited.
- **Open:** no binding design decision; do not infer a choice from the vision document.
- **Rejected/removed:** explicitly abandoned after discussion or testing. Record why before revisiting.

Development work should be based on the latest explicit owner request, current milestone and decision history, not on treating every concept as a backlog item. Update the log when a meaningful decision changes; keep the distinction between the previous and replacement decisions. Record supporting playtest/technical evidence when available.

## Initial decisions and agreements

| ID | Topic | Status | Record |
| --- | --- | --- | --- |
| D-001 | Working title | Current direction | Wrong Time. Future availability and branding undetermined. |
| D-002 | Core premise | Current direction | Ordinary person from 2026, accident/time displacement to ~3000 BCE near Kiel; no chosen-one status or superpowers, one personal character rather than a nation/dynasty. This is the owner's concept, not a final story specification. |
| D-003 | Setting | Current direction | Cimbrian peninsula / North European Neolithic (Funnel Beaker cultural context). Historical credibility with alternate technological outcomes; exact archaeological and geographical details need research. |
| D-004 | Development order | Current direction | **World building first.** Prove the peninsula can be credibly represented and explored in a 3D environment. No NPC, settlement, inventory, crafting or story implementation as part of this milestone. |
| D-005 | World topology | Current direction / experiment | Continuous compressed 3D map for this prototype. Abstraction via local levels remains a fallback, not an agreed final world system. |
| D-006 | Camera | Current direction / open | Start with a flying camera (WASD, Shift and mouse; map/altitude controls). Eventual preference is third-person character camera with management zoom-out; elevated/isometric alternative was suggested but not agreed. |
| D-007 | Engine and infrastructure | Current direction | Babylon.js, TypeScript, Vite, browser, public GitHub repository and free static GitHub Pages. Chosen for World Lab, no final engine exclusivity. |
| D-008 | Cost and assets | Current direction | No spending, paid services or assets without owner approval. Prefer reproducible procedural and properly licensed free assets, no runtime AI API/backend. Public repository does not grant an open-source code license by itself. |
| D-009 | World Lab scale/data | Current implementation, provisional | Horizontal 1:55, ~4.4 × 8.9 km world rectangle, Natural Earth contemporary land outline scaffold, synthetic elevation and seed 3000. No claim of palaeogeographic accuracy. Scale, relief, coastline and local detail are subject to inspection and replacement. |
| D-010 | Human-scale gameplay loop | Proposal | Recognise a need → gather knowledge/materials/assistance → realise improvement → get meaningful payoff → teach/delegate → new opportunities. Avoid endless grind. Validate through play before settling design. |
| D-011 | Technology | Proposal, central to vision | Theoretical knowledge, practical prerequisites and social adoption; potentially branching technology dependencies, non-military improvements and technology diffusion. No approved progression rules, tech list or research UI yet. |
| D-012 | Language | Proposal | Gesture-based basic communication and progressively understood language. Use plausible fictional representation, not claims about actual unattested Neolithic language. No agreed learning curve or dialogue implementation. |
| D-013 | Settlement and autonomy | Proposal | Independent residents, work, specialisation, relationships and persistent communities. Distant regions abstracted; no agreed population size, governance, recruitment or economy model. |
| D-014 | Equipment and exploration | Proposal | Meaningful personal gear, training, discovery, trade, worldbuilding and useful artefacts. Avoid filler collectibles and pointless repetition; no approved crafting/loot/combat systems. |
| D-015 | Anomalies and return | Open / proposal | Original concept: rare risky modern items and optional difficult return. Design concern: respawning loot bypasses applied knowledge; limited starting inventory or rare story anomalies could be better. No final story or ending. |
| D-016 | Early playable target | Proposal | Small coastal community, gestures/trade, a workshop, a tangible innovation and one NPC who can learn and perform useful work. This is a candidate future test, not the current task. |
| D-017 | Art direction | Proposal / current placeholder | Atmospheric, coherent stylised low-poly 3D instead of expensive realism. Current procedural models and materials are prototypes only; final style not selected. |
| D-018 | Testing and architecture | Current engineering direction | One authoritative world state and coordinate system, independent deterministic domain logic, renderer and UI separated; automated tests and browser checks, later long-run simulations. Avoid feature duplication and island implementations (DSM lessons). |
| D-019 | Repository continuity | Current direction | Owner explicitly: **GitHub is the truth.** Use PRs, documented coding sessions and handovers before switching chats; a fresh session must be able to continue from GitHub without the prior chat. |
| D-020 | Human-scale survey | Current implementation / experiment | The owner reiterated eventual direct control of one 3D protagonist in third person. Terrain work must support that perspective. World Lab 0.2 adds a 1.70 m terrain-following diagnostic camera (G) with slowed movement, not a character controller or confirmed gameplay speed. |
| D-021 | Relief and near detail | Current implementation / experiment | Lower, broader hills and a flatter western region, vector-seeded coast field at twice the baseline sampling density, one continuous height query, bounded nearby finer mesh and procedural ground cover. 1:55 and modern outline stay provisional; no historical coastline invented. |

## Important open design questions

Do not answer them by inventing decisions. Discuss with the owner, run a small illustrative experiment when useful, and record the result.

- **World:** Is 1:55 enjoyable on foot and in flight? How large should settlements and routes appear? How will we approximate prehistoric geography and hydrology? What far/near rendering budget is acceptable?
- **Character:** Third-person vs elevated camera comfort; speed/scale/collision; starting belongings/background; health, time, ageing, death and game-ending rules; importance of personal skills vs knowledge.
- **Core fun:** What is the most compelling first innovation? What can the player actually do while financially/socially weak? How much manual crafting or survival maintenance is rewarding? How rapidly can old chores be delegated?
- **Economy:** Barter and value, ownership, property, households, food/production, labour, storage, trade, scarcity, materials and resource distribution; which NPC actions need detail?
- **Progression:** Realistic knowledge boundaries, prerequisites and experimentation mechanic, what constitutes a technological milestone, how much tech spreads, how to avoid research grind or implausible modern tech rush.
- **Social and language:** How are gestures and vocabulary discovered? Pace of comprehension, trust, persuasion, teaching, individual goals, recruitment/assignment and NPC independence. Family/relationship gameplay, if any.
- **Conflict:** Role and cost of combat, warfare, wildlife, injury and risks; should they support the core fantasy or distract from it?
- **Narrative:** Accident, anomalies, modern inventory, actual possibility of returning, stakes of staying, amount of authored vs emergent content.
- **Production:** Final visual quality, lighting/audio, asset licensing and animation budget; desktop performance and target hardware; whether a different engine or delivery model would be justified by evidence.
- **Business:** No commercial release plan, monetisation, paid service or publication license has been approved. The public free browser prototype is a development aid.

## Changes and evidence

- **2026-12-27 — concept discussion:** Owner provided an AI-assisted consolidated idea explicitly as inspiration for critique and possible substantial alteration. The subsequent discussion identified knowledge, people and applied progression as promising pillars; scope, third-person 3D assets, language friction, generic collectibles and anomalies are risks. These critiques are suggestions, not automatically accepted changes.
- **2026-12-27 — world-building instruction:** Owner asked to create a repo and start with the geographical/world feasibility gate, exploring the Cimbrian peninsula in a 3D free-camera prototype first.
- **2026-12-27 — World Lab 0.1.0:** Public repo, browser terrain, procedural vegetation, free camera, LOD, and free GitHub Pages deployment established. Synthetic geography is explicitly temporary. Builds, geographic tests and browser flight tests succeeded; the prototype itself has not yet been accepted as the final scale/art direction by the owner.
- **2026-12-27 — documentation:** Owner explicitly requested the game concept, vision and agreements be saved in the repo so future sessions do not rely on the current chat. This document and the game vision capture the discussion; they do not extend the approved implementation scope.

- **2026-12-27 — continuity and near-ground direction:** Owner confirmed GitHub as source of truth and requested handovers/PRs prepared for subsequent chats. Continue the existing terrain plan and keep the eventual single 3D third-person protagonist in mind. No approval to implement unrelated gameplay.
- **2026-12-27 — World Lab 0.2.0 experiment:** The intent is to improve the coast sampling, coastal slope, regional relief, foliage silhouette and local terrain detail. Added a 1.70 m camera inspection mode without introducing a second world model or a player entity. See [WORLD_BUILDING.md](WORLD_BUILDING.md) and [HANDOVER.md](HANDOVER.md) for implementation and verification.

## Updating

Add meaningful decisions below with date, status, reason, alternatives and evidence. If a direction is replaced, note the superseded ID and update the relevant document or milestone rather than retaining two competing instructions. Keep the README linked to the active documentation. When a new conversation starts, first read these files, inspect the current repository and ask only for genuinely missing decisions. Do not restart the project or reproduce completed systems because an old chat is unavailable.

## World Lab 0.3 — scale experiment (2026-12-27)

- **D-022 (owner-approved experiment; supersedes D-009 scale for this branch):** owner reports Kiel Fjord looks like a river in ground view at 1:55; approved 1:10 test. Geographic journey length increases 5.5×; human dimensions do not. Far-altitude tree cutoff is acceptable. Concept art is non-binding inspiration: wide water, wooded shores, varied ground, cloud/light atmosphere. No photorealism requirement.
- **D-023 (implementation proposal):** adaptive quadtree mesh streaming using the existing shared terrain sampler, with fixed node budget and finest spacing below 1.6 m. More distant canopy at lower density, procedural sky and water shading. Ground survey speed now 1.4 / 4.5 m/s as a test, not a final character movement contract. No hero entity or gameplay added.
- CI/build/browser results and owner hardware evaluation must be checked before release. Modern outlines and invented relief remain explicitly provisional; no historical DEM or verified 3000 BCE shoreline imported.


## World Lab 0.4 — Geography & Terrain (2026-12-28)

- **D-024 (owner-approved milestone, implementation choices provisional):** Continue with real geographical reference data focusing on Kiel; keep whole peninsula and existing 1:10 scale. Use two publicly redistributable GLO-30 modern DSM tiles and a smoothly blended cropped patch instead of a second terrain. 40% source heights are an artistic scale experiment; no ancient reconstruction or final scale choice. Source and legal notices in [GEODATA.md](GEODATA.md).
- **D-025 (implementation experiment):** data-derived coastline and five named lake surfaces as first hydrology step; wetland proxy, synthetic bed and existing vegetation are approximations, not measured history. One `Terrain` API for render, surface, ground and future character. No rivers or actual swimming until validated.
- **D-026 (engineering):** build-time checksum-pinned source and compact local asset, zero runtime API calls; P toggles diagnostic metrics; fix reported Vite security advisory within major. Continue KKPPRs with local/CI tests, screenshot inspection and verified deployment. 0.5 proposal: visual ecology/atmosphere after geography and performance playtest; actual third-person prototype remains a later milestone.
