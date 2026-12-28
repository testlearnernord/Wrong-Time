# World building — milestone 0.4

## Intent
Prove that a geographically recognizable, continuous Cimbrian peninsula can be explored at both elevated and human-scale camera heights. The world is the experiment, not yet the game. Eventually the same world is navigated by one individually controlled human-scale 3D protagonist in third person, not a separate strategy map.

## Previous 0.2 implementation (historical baseline)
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

## 0.3 scale and adaptive terrain experiment

- Geographic rectangle now approximately 24 × 49 km at 1:10. Props, terrain vertical relief and ground eye height remain human-scale. Overview altitude, far clipping plane, water extent and flight controls adapt to the larger dimensions.
- 128 coarse geographic roots, subdivided into four children as the camera approaches. A complete child set replaces its parent in the same frame. Maximum 640 resident nodes including parents; maximum four new nodes per frame. Finest depth 6, 32×32 segments at approximately 1.5 m spacing. Parent meshes remain cached only while their descendants are resident; distant descendants are disposed. Hysteresis reduces boundary churn. Skirts mitigate LOD seams, not a mathematical watertightness guarantee.
- Shared continuous height, coast and biome sampler retained. Higher-resolution coast raster (2048 × 4096 cells) still uses modern vector data; source accuracy and coarse regional elevation grid are limitations. No real DEM or palaeogeographic claims.
- Larger clustered forest patches, bounded sparse distant canopy LOD (no trunks), denser local ground cover, procedural sky with cloud noise, sun and water glints. No external assets or paid infrastructure. Distant landscape silhouettes and fog remain approximations; no shadow mapping or physical water simulation.
- Ground survey 1.70 m, 1.4 m/s and 4.5 m/s boost, still diagnostic and able to cross water. Actual third-person character, collision, and gameplay remain deferred.
- Verify CI and screenshots from browser workflow; measure owner FPS, shoreline fidelity, pop-in, visual ground-sampler error, and travel scale before selecting final settings. The increased raster resolution and near-mesh churn need profiling.

Visual regression follow-up: select a deterministic coastal survey viewpoint within 720 game metres of the Kiel anchor, facing open water; fade high-frequency waves with distance; avoid a singular cloud projection; shared procedural bark/leaf textures and near trunk branches. This is not a fixed player spawn, accurate ancient site, or final art style.


## 0.4 Geography & Terrain — reference patch (2026-12-28)

- Owner approved a cohesive 0.4 terrain milestone on top of merged and deployed 0.3 (PR #3, main `bd9b0ad74dc40bbf159f9d33c19ae44bd5cae286`; CI 52147250017 and Pages 52147518741 successful). Keep the 1:10 scale experiment and one map.
- See [GEODATA.md](GEODATA.md) for precise modern data provenance, licence, bounds, preprocessing, historical research and remaining risks. Source DSM sampling is ~7.8 × 9.3 game m, smoothly scaled by .40 vertically and connected via a 250 m blend collar to synthetic outer regions. Finest render spacing remains ~1.5 m, which is not the accuracy of the survey data. Vegetation remains procedural and low-poly.
- Sea mask from connected zero-height surface and five named elevated lakes with independent flat surface levels; terrain, shore distance, water class and camera use the same regional dataset. Lake-bed geometry is invented. Wittensee, Westensee, Selenter See, Großer Plöner See and Kellersee now have jump presets; Eckernförder Bucht also added. A finer coastal ramp, natural measured slopes and local wet-shore proxy improve terrain heterogeneity. Rivers, other lakes and archaeological water levels remain deferred.
- Data layer is a same-origin static binary (3.2 MB uncompressed), not a runtime API; generation downloads two checksum-pinned TIFFs on first prep and caches them. Build requires `npm run geo:dem` before `npm test` and `npm run build`. Each CI/Pages job prepares verified data. Source licences and attribution included in docs and in-game link.
- P toggles diagnostic panel: rolling 120-frame P95 elapsed frame time, resident terrain nodes, active leaf count, actual CPU terrain field bytes (not total RAM/VRAM), procedural vegetation counts, terrain slope and initial build time. No performance guarantee; test on owner desktop. Vite upgraded 7.2.2 → 7.3.8 within major after audit reported critical dev-server advisory; dev and preview default bind to localhost. Local `npm audit` now reports 0 vulnerabilities at time of verification.
- No new character entity, collision, economy, NPC, settlement or crafting. `surfaceAt` keeps the diagnostic eye height over land and water; `heightAt` returns ground/bed and `slopeAt` is available for future physics. Actual water movement, walking and collision still need their own tests and design.

Visual review of first 0.4 PR head: CI browser screenshots showed the entry aimed too far into open water. The same PR adjusts the Kiel coastal survey view to prioritize water width and a visible opposite bank within 1 km; tested with fixed seed and 1:10 geography. A human-scale finest-mesh vs sampler regression guards the terrain surface, but does not guarantee physical character collision at all LODs.
