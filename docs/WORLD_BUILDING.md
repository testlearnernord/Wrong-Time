# World building — milestone 0.2

## Intent
Prove that a geographically recognizable, continuous Cimbrian peninsula can be explored at both elevated and human-scale camera heights. The world is the experiment, not yet the game. Eventually the same world is navigated by one individually controlled human-scale 3D protagonist in third person, not a separate strategy map.

## Current implementation
- One continuous projected region, 1:55 horizontal compression (~4.4 × 8.9 km). Game metres remain metre-sized for the future character, vegetation and structures. This compression ratio is provisional.
- Natural Earth modern 1:10m land outlines; temporary data scaffold, not 3000 BCE reconstruction. The new coast distance field (1024 × 2048 cells) is rasterized from the same vector polygons; precise distances to segments seed the coastal band, then chamfer propagation covers inland and offshore. Artificial clip edges do not seed beaches.
- Baseline 512 × 1024 regional fields for relief, moisture proxies and forest; one continuous Terrain.heightAt / coastAt / ground query. Coastal elevation is continuous at sea level, west lower and flatter, east more gently rolling. Purely synthetic hill heights (observed peak ~39.7 game m; western inland sample mean ~6.1 m vs eastern ~17.2 m). Numbers are implementation diagnostics, NOT real survey measurements.
- 64-cell render chunks with shared boundary samples and normals, 3 baseline mesh LODs and skirts. Up to four close chunks are refined dynamically to ~4.3 m spacing below 55 m clearance, at most one created per frame. This improves the visible coast and close ground; further refinement and faithful character collision need testing.
- Opaque procedural sea and haze; non-overlapping ocean extensions to the horizon. Finer procedural material grain and smoother biome colour blending.
- Deterministic local vegetation in 144 m patches, thin instances, bounded per-frame patch creation. Multi-lobed broadleaf crowns and layered conifers replace single polygonal crowns. Nine nearest patches use detailed crowns; distant patches use cheaper versions with the same deterministic tree positions. Vegetation disabled during high overview; underlying terrain colour remains.
- Procedural grass tufts and stones are rendered in at most 25 nearby 24 m patches below 30 m clearance; generated from the same terrain queries and discarded when no longer near the camera. Two patches per frame. No resource/physics state attached.
- Free camera and map with jump targets, geographic coordinates, altitude and FPS. **G** or Bodenansicht button toggles an eye-height 1.70 m diagnostic ground survey, at 2.5 m/s / Shift 6 m/s. It follows the terrain or sea plane; water can be crossed. It does not simulate a body, collision, walking animation, gravity or swimming. Returning to flight, overview, Kiel or map jump exits the survey as appropriate.

## Geographic research and limitations
The improved relief is a qualitative artistic approximation. Research informs the regional contrasts, not precise values or the location of palaeoshorelines.
- Schleswig-Holstein, [BASIS TERRA TEST (state soil guide, natural regions)](https://www.schleswig-holstein.de/DE/fachinhalte/B/boden/Downloads/anwenderhandbuch.pdf?__blob=publicationFile&v=1#page=16) and [Boden Schleswig-Holstein, ch. 4](https://umweltanwendungen.schleswig-holstein.de/Bestellsysteme/pdf/geologie/boden_sh.pdf#page=58): coastal marsh, outwash/Geest and eastern glacial hill country. Today's marsh extent should not be assumed for the Neolithic.
- Bennike et al. (2021), [Late Glacial and Holocene shore-level changes in the Aarhus Bugt area, Denmark](https://doi.org/10.34194/geusb.v47.6530): regional relative sea-level histories differ, including different timings of flooding and land uplift.
- [Development of the western Limfjord, Denmark (2019), pp. 53–73](https://pure.au.dk/ws/files/198424953/bull67_53_73.pdf): mid-Holocene northern Jutland had a different coastal configuration, documented by marine sediments and palaeogeographical mapping. Treat Limfjord/northern Jutland separately from Schleswig-Holstein when researching a replacement coastline.
- No new third-party geographic dataset or copyrighted art assets imported. The improved raster is still limited by modern vector-source resolution; smaller bays, watercourses, palaeo-wetlands, accurate geologic elevations and all archaeological content are absent. Do not apply a single guessed sea-level adjustment to the peninsula.

## Validation gates for next milestones
1. Inspect coastal profiles from ground and aerial views, especially Kiel Fjord, Schlei, Flensburg, west coast and northern Jutland. Compare landmark silhouettes and ground scale with owner expectations.
2. Establish actual frame rate and asset budgets on the owner's desktop, decide whether compression is fun. Do not equate headless renderer performance with real hardware.
3. Research validated historical/geological approximations, regional sea-level history, candidate open elevation datasets with compatible redistribution licensing, wetlands, lakes, glacial landforms and woodlands; build a small geographically referenced test patch near Kiel before replacing the entire scaffold. Keep one world coordinate system.
4. Evaluate near-surface mesh vs authoritative height error, slope gradients, detail/vegetation pop-in and foot-level collision. Choose a ground scale and a camera transition before implementing a simple visible walking-character prototype in the same terrain.
5. Establish a world-state model with stable regional IDs **before** settlements or NPC entities. Simulate off-screen locations abstractly; do not make renderer state the source of truth.

## Deferred
Actual walking character, collisions beyond flight terrain clearance, finer collision-grade terrain, true rivers and lake hydrology, seasons/weather/audio, historical settlements, economy, NPCs, inventory, language, technologies, time travel story, archaeology and multiplayer.

Do not infer that the full game concept has been approved. Decisions need iterative playtesting and owner feedback.
