# Wrong Time — World Lab 0.4 handover

Date: 2026-12-28. GitHub is the truth. Read AGENTS.md, GAME_VISION.md, DESIGN_LOG.md, WORLD_BUILDING.md, GEODATA.md, and current open PR/CI. Do not assume a proposed feature is accepted.

## Verified baseline and scope

0.3 PR #3 merged on main `bd9b0ad74dc40bbf159f9d33c19ae44bd5cae286`. Main CI 52147250017 and Pages 52147518741 completed successfully. Owner approved the proposed 0.4 terrain milestone, not final scale or art direction. Branch `world-lab-0.4-geography-terrain` builds on that main.

- One continuous 1:10 world. Modern reference patch around Kiel (9.60–10.77 E, 54.035–54.73 N) from two Copernicus GLO-30 DSM tiles. Height scale .40, 250 m blend collar near patch edges; old synthetic geography outside. Five independent elevated lake surfaces, DSM sea mask, shore and wetland proxies. No ancient shoreline reconstruction, no true river network, artificial modern shapes may remain. Lake beds are synthetic; camera ground survey still floats over water.
- `scripts/prepare-elevation.py` validates input GeoTIFF checksums and generates a 936×834 reference asset plus five lake fields; raw `.geo-cache/` and `src/generated/` not committed. `regional-terrain.ts` integrates the layer into `Terrain`; lake rendering and future character queries share underlying fields. Provenance/rights in GEODATA and `public/geodata-notice.txt`. Source files publicly downloadable; no backend, runtime map API, fees or art purchases. Python dependencies pinned.
- `P` enables optional diagnostics. Vite 7.3.8 fixes the existing critical audit; dev/preview default localhost. Owner hardware testing remains outstanding.

## Verification and release gate

First PR #4 CI 52282188473 passed all 14 world tests, build, and browser regression; screenshot artifact 18043742822 visually reviewed. Kiel initial view looked towards open water rather than across the fjord. Same-PR correction scores a wide corridor with a visible distant bank and constrains bearing; added a deterministic mesh/sampler error regression. Recheck the new PR head, including screenshots before merge.

Local source downloads succeeded; 3,194,856-byte generated asset SHA-256 `288c091ed7d5009a059db9ceabb4532a2393e430d618b35e73d184a4aed5340d`. Local `npm test`: 14/14 passed on first commit; new regression increases the suite to 15; `npm run build`: succeeded; `npm audit --audit-level=critical`: zero vulnerabilities. Local Chromium launcher was missing its binary, and Playwright's browser CDN returned 403 from the workspace. CI browser regression and screenshots are therefore essential. Check PR head CI and screenshot artifacts, then merge only a verified head. GitHub Pages automatic build follows successful main-push CI. Never claim a successful deployment or visual review until checked; final evidence stays in PR discussion/run history.

Reproduce (Python 3.12, Node 22 or 24, curl; use a venv for Python):

```
npm ci
python -m pip install -r scripts/requirements-geography.txt
npm run geo:dem
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```

## Next validation / risks

Inspect Kiel from ground and flight, Eckernförder Bucht, Selenter See, Plöner See and synthetic outer region; assess scale and P95 on owner's hardware. Check visible coast and lake LOD edges, wetland/canopy, frame time, mesh-vs-sampler difference. The DSM is not bare earth; research DGM/DTM and regional palaeogeography (GEODATA), identify obvious modern port/canal shapes before historical terrain passes. Rivers, further lakes, coastal erosion and historical vegetation need data/source decisions. Do not automatically widen the dataset or change scale based on a single test. 0.5 atmosphere/vegetation proposed; later a visible third-person prototype on the same terrain. No NPCs, gameplay or spending approved.
