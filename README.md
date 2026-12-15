# Dabbit web recovery
Next.js migration scaffold, not a verified reconstruction. See [RECOVERY_V1.md](RECOVERY_V1.md).
```sh
npm install
npm run dev
npm run build
python3 scripts/discover.py
```
The discovery script writes only a metadata report to .recovery/report.json. The workflow runs discovery and build independently. For a new clean reference scaffold use `npx create-next-app@latest dabbit-reference --ts --tailwind --app --src-dir --use-npm --yes`. No deployment configured.
