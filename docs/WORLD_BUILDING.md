# World building — milestone 0.1

## Intent
Prove that a geographically recognizable, continuous Cimbrian peninsula can be explored at both elevated and near-ground camera heights. The world is the experiment, not yet the game.

## First implementation
- One continuous projected region, 1:55 horizontal compression.
- Natural Earth modern 1:10m land outlines; temporary data scaffold, not 3000 BCE reconstruction.
- 512 × 1024 heightfield cells, 64-cell render chunks with shared boundary samples and normals, 3 visual resolution levels and edge skirts.
- deterministic seed 3000: coast distance field, regional relief, biomes and local variation.
- Opaque procedural sea and haze; non-overlapping ocean extensions to the horizon.
- Deterministic local vegetation in 144 m patches, thin instances, bounded per-frame patch creation. Vegetation disabled during high overview; the underlying terrain color remains.
- Free camera and a map with jump targets, geographic coordinates, altitude and FPS.

## Validation gates for next milestones
1. Inspect coastal profiles from ground and aerial views, especially Kiel Fjord, Schlei, Flensburg, west coast and northern Jutland.
2. Establish actual frame rate and asset budgets on the owner's desktop, decide whether compression is fun. Do not equate headless renderer performance with real hardware.
3. Replace modern coastline and synthetic relief with better validated historical/geological approximations where appropriate. Research local shoreline migration, wetlands, lakes, glacial landforms and woodlands.
4. Add local surface/vegetation detail and persistent coordinates, then test walking-character scale and camera transition.
5. Establish a world-state model with stable regional IDs **before** settlements or NPC entities. Simulate off-screen locations abstractly; do not make renderer state the source of truth.

## Deferred
Walking character, collisions beyond flight terrain clearance, terrain streaming beyond the current static chunk LOD, true rivers and lake hydrology, seasons/weather/audio, historical settlements, economy, NPCs, inventory, language, technologies, time travel story, archaeology and multiplayer.

Do not infer that the full game concept has been approved. Decisions need iterative playtesting and owner feedback.
