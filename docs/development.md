# Developing Customer Voice Gauge

[Report setup](../README.md) · [Changelog](../CHANGELOG.md) · [Power BI regression checks](../CustomerVoiceGauge/tests/report.md)

## Run locally

Use Node 24 and npm. From the repository root, run the following commands.

```sh
cd CustomerVoiceGauge
npm ci
npm start
```

Use Power BI’s Developer Visual for live testing.

## Build and test

Stop the development server before packaging. Run these commands from `CustomerVoiceGauge/`.

```sh
npm run build
npm test
npm audit
```

The build runs ESLint, TypeScript and version checks, packages the visual with all locales and exports it to `../pbiviz-exports/CustomerVoiceGauge-<version>.pbiviz`. Import that copy to test an unreleased change.

`npm test` checks the scoring rules first, then runs the package smoke test. The smoke test needs Chrome and `unzip`. Set `CHROME_PATH` if Chrome is installed elsewhere. It runs the compiled package against a simulated host. Use the [manual checks](../CustomerVoiceGauge/tests/report.md) for Power BI formatting, report interactions and upgrades.

## Certification checks

From `CustomerVoiceGauge/`, run `npm ci` and the commands below with Node 24.

```sh
npm audit --audit-level=moderate
npm run eslint
npm run pbiviz -- package
npm run audit:visual
npm run build
npm test
```

Check that the audit reports no external requests. The release workflow requires that result and compares the audited all-locale export with a second build byte for byte. The export script fixes ZIP timestamps because the packager uses the current time. Keep the tested file from `pbiviz-exports/` and its SHA-256 digest for submission. The raw archive under `dist/` still has build timestamps.

Keep formattingutils at 6.1.2 until the default localisation loader supports the ES module locale file shipped in 7.0.0. Test both plain packaging and all-locale packaging before changing this dependency.

Complete the [manual submission checklist](../CustomerVoiceGauge/tests/report.md#certification-checklist) and review [Microsoft’s certification requirements](https://learn.microsoft.com/en-us/power-bi/developer/visuals/power-bi-custom-visuals-certified#certification-requirements). Confirm Partner Center approval. When ready to submit, create the lowercase `certification` branch from the exact tested commit and keep it frozen until the next submission.

## Project map

| Location | Purpose |
| --- | --- |
| [src/visual.ts](../CustomerVoiceGauge/src/visual.ts) | Gauge geometry, rendering and host events |
| [src/scoring.ts](../CustomerVoiceGauge/src/scoring.ts) | Scale limits, score classification and threshold adjustments |
| [src/colors.ts](../CustomerVoiceGauge/src/colors.ts) | Colour conversion, contrast and gauge palettes |
| [src/formatting.ts](../CustomerVoiceGauge/src/formatting.ts) and [src/numbers.ts](../CustomerVoiceGauge/src/numbers.ts) | Callout and summary precision, localised ranges and numeric helpers |
| [src/mix.ts](../CustomerVoiceGauge/src/mix.ts) | Count validation, NPS calculation and segment geometry |
| [src/measures.ts](../CustomerVoiceGauge/src/measures.ts) | Scores, counts, targets, tooltips and drill-through identities |
| [src/settings.ts](../CustomerVoiceGauge/src/settings.ts) and [capabilities.json](../CustomerVoiceGauge/capabilities.json) | Format cards, field roles and data mappings |
| [stringResources](../CustomerVoiceGauge/stringResources/) | Localised strings for all five languages |
| [pbiviz.json](../CustomerVoiceGauge/pbiviz.json) | Visual identity, metadata, icon and version |

Preserve the visual GUID and saved formatting property names for upgrades. Keep all locale files in sync when introducing a new label.

## Publish a release

1. Choose a version and update the [changelog](../CHANGELOG.md). If the version is already prepared, skip the bump.
2. From `CustomerVoiceGauge/`, run `npm version patch --no-git-tag-version` for a patch, or substitute the intended version. The version script updates the Power BI manifest with a fourth component of zero.
3. Run the build and tests above. Review the source, tests, documentation, package manifest, lockfile and Power BI manifest before committing. Keep generated packages out of Git.
4. Pushing a change to `CustomerVoiceGauge/package.json` on `main` triggers the [release workflow](../.github/workflows/release.yml). It builds and tests the package, then publishes the GitHub release if the tag has no existing release.
5. Check the tag and download the published package from [Releases](https://github.com/mylokaye/customer-voice-power-bi-viz/releases). [Historical LTR packages](https://github.com/mylokaye/customer-voice-power-bi-viz/releases/tag/ltr-historical) are retained separately.
