# DABBIT FULL SOURCE RECOVERY V1.0
Status: PARTIAL / EVIDENCE_PENDING. Baseline 2026-12-15.
Origin: https://dabbit.app/. Public text rendering confirms a marketing site and documentation for a native macOS color tool. Native software, license validation and Figma local bridge are out of scope.
## Observations
- https://dabbit.app/ : landing, format demo, palette/scale demos, history, Figma, pricing, FAQ.
- https://dabbit.app/docs redirects to /docs/getting-started in the indexed rendering.
- https://dabbit.app/changelog, /privacy, /terms, /refunds, /support, /renew: public route evidence (privacy linked, not independently fetched).
- Local curl failed DNS for dabbit.app; npm registry DNS also failed. Web reader provided rendered text, not raw response bytes. robots.txt, sitemap.xml, .vite/manifest.json, manifest.json and index.html could not be retrieved via reader. No actual bundle, sourcemap, router, framework or module IDs verified.
- Indexed versions disagree on pricing and update terms. Do not hardcode commercial terms.
## Method
Run scripts/discover.py against public same-origin URLs; check response headers, sourceMappingURL directives, adjacent .map names, manifest candidates, ES import links and HTML references. Verify map JSON structure (not HTTP 200 alone); record SHA256. Candidate imports are heuristic, not confirmed module boundaries. Raw files remain ignored/local. CI publishes only the metadata report, not upstream source, source map contents or binaries.
## Acceptance
- Source map / bundle acquisition: HOLD until actual responses.
- Original module mapping / lazy loading / API / env / state / visual parity: HOLD.
- Next.js skeleton and route manifest: INFERRED, not recovered. The local UI is a neutral recovery placeholder; no real checkout or native actions.
- Build, typecheck, route smoke: NOT_RUN until CI result.
- No public deployment, no secret harvesting, no license bypass.
## Mapping (proposed, not extracted)
Landing -> src/app/page.tsx; layout -> src/components/site-shell.tsx; documentation routes -> src/app/docs/[slug]/page.tsx; public information routes -> src/app/[slug]/page.tsx; route inventory -> src/config/routes.ts; preview interaction -> src/components/color-preview.tsx, src/hooks/use-color-preview.ts, src/lib/colors.ts. API/services and original state remain HOLD. 

## Evidence update (supersedes initial observations where applicable)
See docs/CI_BASELINE.md and docs/PRODUCTION_MODULE_MAP.csv. Actual raw HTTP acquisition via GitHub Actions succeeded: 74 URLs, 48 HTTP 200, 22 adjacent map requests 404, 21 JS files, 1 CSS file, zero valid external maps. Astro markers confirmed by asset names. Baseline build and typecheck PASS for 8eb29c3. Original behavior, exact code reconstruction and visual parity remain HOLD. The module inventory lists observed chunks, not claimed original source boundaries. Later branch changes require retest.
