# Wrong Time — game vision

**Concept snapshot:** 2026-12-27  
**Status:** living design document / exploratory, not an approved feature specification  
**Current milestone:** World Lab 0.4.0 — geographic world-building, free flight and human-scale ground survey
**Owner:** the project owner decides what becomes game design, what changes, and what is dropped.

This document preserves the original concept and subsequent design discussion so a new development session can pick up the project without relying on chat history. It records both the owner's ideas and the assistant's suggestions. Nothing here authorizes implementing every listed mechanic. Some ideas may be incompatible, unfun, or unaffordable; they should be tested, revised or discarded.

For the actual current implementation and its validation gates, read [WORLD_BUILDING.md](WORLD_BUILDING.md). For decision status and unresolved questions, read [DESIGN_LOG.md](DESIGN_LOG.md). For technical and collaboration constraints, read [../AGENTS.md](../AGENTS.md).

## 1. Player fantasy

You are an ordinary person from 2026 who, through an accident, finds yourself on the Baltic coast near what will later become Kiel, around 3000 BCE, in the late Neolithic cultural setting of the Funnel Beaker culture.

You are not the chosen one. You have no magical powers, precognition, unlimited supplies, special authority, or automatic superiority over the people already living there. Your extraordinary advantage is knowing what later generations of humanity will make possible.

You control **one person throughout the game**, not a country, faction, dynasty or succession of interchangeable protagonists. You must build your own place in a world that existed before your arrival and continues to exist without you.

The long-term fantasy is to go from being a nearly helpless stranger to a respected inventor, specialist, trader, community founder or leader — through knowledge, cooperation and concrete achievements rather than an arbitrary experience bar. You may instead choose a quieter life. Return to your own time, if possible, is a choice, not necessarily the only victory condition.

The working title is **Wrong Time**. Name availability for a commercial release has not been checked.

## 2. Identity and design principles

The intended genre is an **individual-character historical sandbox RPG** combining exploration, survival, technology, relationships and gradually unlocked settlement/economic management. This is a direction, not a promise of a feature-complete game in all these genres.

Three candidate design pillars from the brainstorming discussion:

1. **Knowledge is the advantage, not a cheat code.** Knowing that a technology exists is different from having the materials, skills, tooling, local knowledge and people required to build it.
2. **People multiply what you can achieve.** Cooperation, trust, trade, teaching and specialisation eventually let you do more than survive by yourself.
3. **Progress changes the world.** An invention matters because it changes how people work, live, trade or interact. It can spread beyond the player.

Additional principles:

- The player is part of the world, not its centre. NPC initiative, material constraints and consequences should create opportunities and setbacks.
- **Rags to riches, not permanent resource chores.** Personal progression should gradually replace menial work with productive systems and delegation.
- A strong core loop matters more than a huge simulation. Provide concrete reasons to explore, build, improve or cooperate.
- Do not confuse complexity with depth, or historical realism with compulsory tedium. Prefer interesting choices and meaningful trade-offs.
- Historical context should feel coherent and respectful; alternate development is the premise. Never claim an invented world is a verified archaeological reconstruction.
- Achievements must be legible in the world: more reliable food, better tools, changed production, more time, new relationships and knowledge, or visible technological breakthroughs.
- The player should be able to pursue different paths rather than finish a linear checklist of inventions and milestones.

## 3. Setting and world

### Place, time and atmosphere

The long-term geographic setting is the **Cimbrian peninsula** (Schleswig-Holstein, Jutland, surrounding islands and coastal waters), not a generic medieval fantasy map. Kiel and its surroundings are the initial point of reference. The landscape should evoke the Baltic and North Sea coast: exposed beaches, fjords/inlets, forest, heath, wetlands, rolling glacial landforms, rivers and small settlements. Megalithic graves and material culture may be points of interest.

The design target is roughly 3000 BCE. The exact starting year, local population distribution, archaeology, shoreline, sea level, vegetation, technological knowledge and climatic conditions need verification before claiming historical accuracy. The inhabitants are skilled farmers, craftspeople, gatherers and navigators of their own landscape; they are not caricatures who need the modern player to invent everything for them.

The tone is grounded, raw and atmospheric, with room for dry humour. The contrast between modern theoretical expertise and prehistoric practical competence should be a source of challenge and character rather than contempt for local people.

### World geography and presentation

The owner explicitly wants to test a credible **continuous 3D Cimbrian peninsula** before investing in major gameplay systems. It should be possible to fly across the world, inspect its coastline from above, and descend to assess human-scale terrain. The first prototype uses a free-flight camera (WASD, Shift, mouse, altitude controls and overview map).

The 1:55 prototype felt too compressed from human height. The owner approved testing 1:10 (approximately 24 × 49 km including water) using the same continuous world and metre-sized props. It is not the final scale. Modern Natural Earth land outlines and synthetic relief remain temporary outside the Kiel reference region; the 0.4 patch uses scaled modern Copernicus DSM and five identified lake surfaces, not historical geography. Vertical scale is independent. A recognizable modern outline is a starting point for testing, not an accurate 3000 BCE shoreline.

Potential approaches considered:

- **Continuous compressed world:** current experiment, favoured for immersion and recognizable regional geography.
- **Abstract regional travel with local 3D scenes:** fallback if a credible continuous world proves impractical.
- **Large literal-scale open world:** considered overambitious given the asset, simulation and development budget.

Prefer coherent geographical regions and interesting density over sheer area. Inspect Kiel Fjord, Schlei, Flensburg, west-coast marshland, Jutland and its northern tip. Regional climate, ecosystems, resources, travel time and trading networks may later differentiate them. The world should acquire its detail progressively, with a particularly good first playable local area rather than shallow content everywhere.

### Persistent simulation (long-term concept)

- Settlements and households have their own needs, labour, resources, leaders, ambitions and relationships.
- Other communities can prosper, decline, trade, migrate, ally or enter conflict independently of the player's proximity.
- A settlement's disappearance or destruction ought to be the causal outcome of actual conditions and decisions, not arbitrary quest scripting.
- World changes should be persistent and understandable when the player returns.
- Do not keep thousands of NPCs animated or pathfinding when they are out of view. Simulate the distant world at an appropriate level of abstraction with stable identities, inventory/production and event history, while rendering local activity at a finer detail level.
- Use one consistent source of truth for world state; different simulation resolutions must not become disconnected duplicate economies or independent fake outcomes.

Conflict is one possible emergent consequence, not a mandate to build a fully simulated war engine or to make the player conquer everyone.

## 4. Camera and the personal character

The owner's original camera preference is a third-person perspective following behind and slightly above a directly controlled person. Zoom out when managing a group, workshop or settlement. The current free camera intentionally has **no character or final third-person controller**.

A stylized, elevated, rotatable and zoomable 3D camera was suggested as a possible compromise for asset and animation cost. This is open for playtesting, not a replacement of the owner's preference by fiat. A later walking prototype needs to validate movement, follow camera, terrain clearance/collision, interactions, visibility and ground-level scale.

The character has limited time, practical ability, resources and social standing. Ordinary human needs and injury may create meaningful constraints. Survival should be consequential without imposing repetitive maintenance every few minutes. Death, ageing, family creation, difficulty, time compression and ending rules remain open. No dynastic character switching is currently part of the premise.

Possible starting setups discussed:
- A modern character with limited belongings, such as a phone with offline information and finite battery, a lighter, a multitool, clothing or a watch.
- Optional backgrounds (e.g. technician, farmer, carpenter, scientist, medical professional or generalist) affecting **starting theoretical and practical knowledge**, not providing impossible abilities.
- Randomised or selected starting circumstances for replayability.

These are concepts, not a fixed starting inventory, profession system or item list.

## 5. Proposed gameplay loop

The core loop must earn its place through actual play.

1. Encounter a real problem, opportunity or need (food spoilage, better housing, an inefficient process, needing supplies, a request from a neighbour).
2. Explore, talk, trade and find usable materials or people who know a relevant craft.
3. Translate existing knowledge into an experiment, construction or improved working method using available prerequisites.
4. Experience a concrete result: greater reliability, better equipment, reduced labour, new capabilities, goods to trade, reputation or access.
5. Teach, organise or delegate the successfully established procedure. Others continue producing while you explore or attempt the next challenge.
6. Live with the consequences and new possibilities, some of which emerge independently of you.

Unlike a standard survival loop in which every technological tier simply resets the same mining/crafting grind, a success should often free the player from an old burden. A useful innovation should actually change the economy or the player's choices.

Example: A food-preservation improvement could make winter less dangerous, reduce losses, improve trade reliability and free workers to pursue a new project. A skilled local craftsperson helps turn the idea into something practical. The player can teach the method and build productive capacity, rather than repeatedly pressing a craft button for XP.

Potential early progression (not mandatory stages or scripted quests):

| Phase | Fantasy and activity |
| --- | --- |
| Stranded | Find shelter, food, aid and learn unfamiliar surroundings. |
| Stranger | Trade, demonstrate usefulness, learn basic local skills and communication, build trust. |
| Inventor | Establish a small workshop and prove the first genuinely valuable improvement. |
| Founder or specialist | Earn enough resources and trust to organise a workshop/community or specialise within an existing one. |
| Change-maker | Develop new capabilities, teach others, and experience economic and social consequences of spreading knowledge. |

The game should not require founding a settlement, becoming a chief or completing every technology. The gameplay must also be enjoyable while the player is still a dependent stranger, artisan or traveller.

## 6. Progression systems — ideas to explore

### 6.1 Technology and applied knowledge

Technology is the most distinctive proposed progression system. Avoid the classic arbitrary research-currency gate where the character must rediscover a known fact by accumulating points.

Suggested model:

- **Theoretical knowledge:** knowing what a device/process could do and understanding relevant principles.
- **Practical realisation:** available material, quality, tools, skill, location, labour, fuel/energy and experimentation.
- **Social application:** reliable production, training, adoption by others and diffusion of the technique.

The prerequisites should be meaningful dependencies, not necessarily a rigid chronological tree. Discovering theoretical information and acquiring local craft skill may be different activities. Experiments need to provide actionable information, not merely random failure percentages. A useful earlier technique changes later options. Inventions already known locally should not be presented as miraculous player discoveries.

Candidate technology domains (not a committed recipe catalogue):

- Toolmaking, construction, agriculture, animal husbandry, food preservation, storage, sanitation/hygiene, measurement, logistics and mechanical advantage.
- Improved pottery, thermal processing, water power, mechanical tools and other enabling technologies.
- Copper access, processing and experimentation; later bronze and potentially early iron. Ore availability, trade, fuels, workshops and other material requirements need historical/geographic research. Do not assume every ore deposit exists locally.
- Very late, primitive electrical experiments or other unusually ambitious future-informed breakthroughs, if they create rewarding gameplay.

An advanced electrical device in a Neolithic settlement is an exciting long-term fantasy, not an MVP feature. Industrial factories, semiconductors, computers and full modern infrastructure are outside the current scope unless later evidence supports them. Do not mistake modern technical knowledge for a functioning industrial supply chain.

Technology should not predominantly be a weapon tier system. Agriculture, health, production, transport and labour-saving discoveries can be equally important. Breadth should come from real interactions, not hundreds of shallow recipes.

Knowledge may travel with people: a trained craftsperson can leave, teach another settlement, or develop their own work. Innovation should create opportunities and rivals as well as economic advantages, without making every invention permanently exclusive to the player. The precise diffusion model and whether NPCs innovate independently are unresolved.

### 6.2 Language and social integration

The original concept starts with an almost complete language barrier. Gesture, context, showing objects and demonstrations enable interaction; the player gradually learns the local language as a practical skill.

We should not claim to reconstruct the spoken language of the Funnel Beaker population. A consistent fictional communication system, grounded in ordinary human needs and situations, is a reasonable game abstraction.

Suggested approach: deterministic semantic vocabulary, observed context, partially understood sentences and progressively unlocked actions. No paid runtime LLM, voice service or real-time generative dialogue is required. Language should be playable quickly rather than an opaque multi-hour lockout.

Early actions should work through gestures: offer, accept, decline, request, follow, point, help and trade. Learning words through use or observation may reveal more of an utterance, improve trading, and enable teaching, negotiation or discussions. Misunderstandings should create interesting situations, not a compulsory repetitive minigame or nonsensical punishment.

The exact learning mechanism, depth, pace, dialogue UI, translation display and language families remain open.

### 6.3 Settlement, workshop and delegation

Long-term, the player may found and grow their own settlement or participate in an existing community. Build/upgrade structures, storage, workshops, fields, access to water, housing and infrastructure. Recruit people through convincing reasons to join, train them, assign or negotiate work, and gradually improve their lives and production.

The player should not automatically own every inhabitant or become a city-building god. Residents retain preferences, relationships, commitments, ability and independence; they may accept, refuse, change roles or leave. Ownership, labour assignment and governance models need to be designed.

Production and logistics should be coherent: resources have to exist and be accessible, work consumes time, tools and inputs matter, storage and output actually affect the same economy, and workers should be capable of acting without micromanagement.

Growing from personal labour to productive cooperation is central to the Rags-to-Riches fantasy. The first proof should be small: one genuinely useful productive process and one NPC able to perform it. Only then should we scale to more buildings, jobs, households and communities.

### 6.4 Equipment, training and personal action

The owner wants tangible improvement in tools, weapons, clothing and personal equipment through crafting, trade, materials and technology. Better equipment should make activities noticeably easier or enable new ones, not only raise numeric stats.

Train and equip NPCs according to their abilities and ambitions. Potential specialisations include craftspeople, farmers, hunters, traders, builders, scouts and defenders. The appeal should be recognising individuals and watching them become capable specialists who contribute to the world.

Possible personal threats include wilderness, harsh conditions, scarcity and social or inter-group conflict. Fighting methods, combat camera, injury model, defense, NPC training depth, inventory and crafting UX are all open design work. Do not create a combat system merely because another survival game has one.

### 6.5 Exploration, discovery and trade

The geography should be worth exploring for its own sake and because people, materials, routes and information have practical value. Terrain, seasons, hazards, travel and settlement locations should affect opportunities.

Candidate discoveries:
- Resource deposits, good farmland, water, defensible places, routes and transport opportunities.
- Plants, animals, materials and unfamiliar techniques.
- Settlements, craftspeople, traders, cultural sites and meaningful artefacts.
- Hints about the player's arrival or possible return.

Collectibles are only a useful direction if they teach, unlock, trade, reveal or tell something meaningful. Generic checklist collectibles and respawning loot boxes are low priority. Large areas of empty procedural terrain with no interesting decisions would undermine exploration.

Barter, reputation, relative scarcity and practical demand could make early trade interesting without inventing modern currency out of nowhere. Economic and social systems need to be designed together with NPC behaviour, production and geography.

### 6.6 Character stories and dynamic society

NPCs are people with their own wants, capabilities, needs, relations, memories and decisions rather than cosmetic workers. Emergent stories should come from real simulation state and choices. Important historical and cultural constraints may influence behaviour without making everyone behave identically.

One NPC moving to another village can affect family relationships, work capacity, knowledge diffusion and trade through the same persistent system. An interesting story (like a trusted artisan leaving to start a rival workshop) should be possible without scripting every variant. However, the game cannot depend on an expensive general-purpose AI-agent backend or on unconstrained procedural dialogue.

Begin with a small handful of testable, autonomous characters. Prove that their actions are understandable, believable and create enjoyable choices. Expand via shared, data-driven systems only after the small simulation works. See lessons from Dungeon Shop Master: simulation must remain separate from rendering and scale should follow validated gameplay.

## 7. Time travel, anomalies and narrative

The original framing suggests an overarching mystery around the accident, temporal anomalies and a potential return to 2026. A loose narrative could provide direction and emotional stakes without turning the sandbox into a scripted campaign.

Anomalies were proposed as **rare, unstable and risky** access to small modern items (e.g. modern components, medications or special materials). The design critique is that frequent modern loot undermines the core fantasy of applying knowledge and building capabilities from local resources. Keep this optional and unresolved; a highly limited initial inventory, occasional story clue, or rare one-off anomaly may be more compelling than respawning caches.

Returning home should be optional and difficult if that ending survives design iteration. As the character gains attachments, friends, a family or a community, returning could become an emotionally meaningful choice. It should arise from the player's actual experience rather than a fully predetermined plot. The source of time travel, how anomalies work, whether a return is possible or multiple endings exist remain undecided.

No mandatory expensive cinematic cutscenes, voice acting, massive authored campaign, licenced music or third-party narrative assets. Atmospheric writing, world changes, environmental storytelling and text-based character interactions may be sufficient for the first playable game. Narrative scope can expand only if the underlying sandbox works.

## 8. Art, audio and practical production constraints

One human project owner and AI-assisted development, not a funded studio. No budget for large commercial asset libraries, contractors, paid APIs or an always-on server. The first game must fit the actual team and resources; expensive features need explicit approval.

- Original procedural geometry, stylised low-poly 3D, consistent materials, colour palette, lighting, fog and environmental detail are preferable to realistic graphics we cannot sustainably produce.
- Free, verifiably licensed assets (e.g. CC0 where appropriate) are optional; record provenance, license and modifications. Do not scrape copyrighted assets or reproduce existing games' maps, art, dialogue, characters or distinctive audiovisual content.
- A cohesive visual style matters more than high resolution. The current cones and polygon canopies, flat ground textures, synthetic terrain and coarse coastlines are placeholders.
- Use original or properly licensed ambient sound and eventually music if it adds atmosphere. Environmental sound, wind and water could be especially valuable. No ongoing audio-generation spending or runtime service dependency.
- Browser-based Babylon.js + TypeScript + Vite, static GitHub Pages and deterministic tests are the current technical foundation, owing partly to experience from Dungeon Shop Master. Engine selection can be reconsidered if a measured limitation warrants it; switching engines for speculative advantages is not a goal.
- Do not add a backend, multiplayer, paid accounts, telemetry, runtime AI calls or paid asset purchases without explicit owner approval.
- Keep one reusable architecture: renderer/UI are views on domain state; authoritative coordinates, entities and data definitions are not duplicated by camera modes or simulation levels.
- Automated, deterministic tests and real browser smoke tests should accompany changes. Later, long-run simulation tests should catch impossible economies, runaway resource growth/shortages, NPC starvation despite accessible stock, and pathological settlement behaviour before release.

## 9. References and lessons

These are discussion-level references, **not templates to copy or guarantees of market originality**:

- Medieval Dynasty: embodied character, progression toward a settlement and delegated production.
- Sapiens / Ancient Cities: prehistoric settlement, environmental constraints and communities.
- Vintage Story: satisfying material and production prerequisites.
- Temporian / Grand Emprise: overlap with time-travel and technological progression; the specific execution differs.
- Mount & Blade / Kenshi: possible world-scale abstractions or character-centric sandbox design, not intended clones.

Our own project experience matters:
- Dungeon Shop Master: avoid duplicate/isolated features; maintain consistent world state, data-driven behaviour and simulations; don't wait hundreds of issues before long-run testing.
- ORCS: autonomous NPCs alone are not entertaining without an engaging player loop.
- Bloodwake: connect resources, relationships, agency and consequences.
- Space Station Simulator: separate the deterministic simulation core from presentation.
- LifeSimulator: depth and coherence beat a checklist of shallow systems.
- Shattered Snow: technical ambition can crowd out enjoyment and iteration.

Wrong Time should remain original. These references describe high-level mechanics and design lessons only.

## 10. Progressive scope and validation

The following is a **proposal for sequencing**, not a committed roadmap or schedule.

1. **Current: World Lab.** Prove the region can be recognisably rendered as a continuous, explorable 3D world with a free camera. Validate scale and terrain credibility before expanding gameplay. See [WORLD_BUILDING.md](WORLD_BUILDING.md).
2. **Local world & personal camera prototype.** Improve one geographically credible area around Kiel: historical terrain assumptions, coastal transitions, terrain/foliage detail, lighting, ambience, ground-level scale and a directly controlled character. Evaluate whether locomotion and camera feel good. No full RPG systems yet.
3. **Small interaction slice.** One local community with a handful of NPCs, fundamental needs and meaningful items, basic contextual communication and trade. Explore whether being a stranger is engaging.
4. **Applied knowledge slice.** Build, improve or establish one useful process with real dependencies and observable economic or practical payoff. Teach or delegate the process to another person. Validate whether this produces a satisfying progression loop.
5. **Expand only on evidence.** Introduce workshops, settlements, NPC goals, persistent regional simulation, production chains and technologies incrementally when the previous stages support them. More complex combat, diplomacy, metalworking, anomalies, endings and a large story are independent design decisions, not automatic subsequent tasks.

A proposed first playable vertical slice could be a small coastal area, one existing community of roughly 6–12 inhabitants, gesture-level interaction, basic barter, a shelter/workshop, one worthwhile invention, and one NPC taught to perform a related task. This is an upper-bound concept to negotiate; the minimum proof could be even smaller. We are not implementing that entire list in the current world-building milestone.

Primary acceptance question: **Is it enjoyable to build a new existence as a technologically informed stranger in a Neolithic world, even before commanding a settlement or advancing an entire civilisation?**

Until that answer is yes, we must resist writing a gigantic feature matrix, a full technology tree, a world-conquest system or a second game engine.
