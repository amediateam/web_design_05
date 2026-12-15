# Dabbit web recovery

Next.js reconstruction from public build evidence. V4.2 is a partial reconstruction, not a complete original source tree. See [RECOVERY_V4.md](RECOVERY_V4.md) and [V42 acceptance gates](docs/V42_ACCEPTANCE.csv).

Local setup:
```sh
npm install
npm run recover:ui
npm run build
npm run start
```

The recovery preparation downloads and validates public fixtures for local use. Original content, media, shader fixtures and generated data are excluded from Git. Without preparation the fallback scaffold remains available. No original remote JavaScript is executed by the reconstructed UI. Payment and public deployment are disabled. Use the recovery workflow for differential and visual checks; a successful build does not establish original behavior or visual parity.
