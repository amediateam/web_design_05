# Production evidence baseline
Run: https://github.com/amediateam/web_design_05/actions/runs/49475315503
Commit: 8eb29c34cdb9d97490b63042feeb4c5b1bafe628
Jobs: discovery 152305371032 SUCCESS; build 152305370659 SUCCESS.
Artifact: https://github.com/amediateam/web_design_05/actions/runs/49475315503/artifacts/16848377663
Artifact ZIP SHA256: a34dd6a2dc142597e847099c0bec68388ed33916c057545754fd91518a1fc1b2
74 requested URLs; 48 HTTP 200; 26 HTTP 404; 0 pending queue; 0 valid external maps. 21 JS files and 1 CSS file; 22 adjacent .map URLs all 404. robots.txt, index.html and site.webmanifest 200. sitemap.xml, .vite/manifest.json, manifest.json, asset-manifest.json 404.
23 route requests including /docs alias; 22 concrete routes. Privacy HTTP 200 confirmed.
Astro is strongly evidenced by named .astro chunks, /_astro/ paths and ClientRouter. GSAP and Rolldown runtime filenames confirmed. React/Vite SPA premise is unsupported by this evidence; Astro may use Vite internally. Dependency versions and original JS semantics still HOLD.
Official create-next-app generated reference app (Next 16.5.1, React 19.3.1, Tailwind 4.3.3). Independent scaffold build Next 16.5.1 compiled, typecheck passed, four known routes returned success and unknown route returned 404.
This baseline applies only to commit 8eb29c3; later revisions require their own CI. Module roles and targets in PRODUCTION_MODULE_MAP.csv are filename-based candidates, not recovered implementation. No upstream source code committed or deployed.
