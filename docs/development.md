# Developing Customer Voice Gauge

[Report setup](../README.md) · [Changelog](../CHANGELOG.md) · [Power BI regression checks](../ltrNpsGauge/tests/report.md)

## Run locally

Use Node 24 and npm. From the repository root, run the following commands.

```sh
cd ltrNpsGauge
npm ci
npm start
```

Use Power BI’s Developer Visual for live testing. The standalone [browser preview](../index.html) has its own rendering code. A change to the packaged visual does not automatically update the preview.

## Build and test

Stop the development server before packaging. Run these commands from `ltrNpsGauge/`.

```sh
npm run build
node tests/package-smoke.mjs
npm audit
```

The build runs ESLint, TypeScript and version checks, packages the visual with all locales and copies it to `../pbiviz-exports/CustomerVoiceGauge-<version>.pbiviz`. Import that copy to test an unreleased change.

The smoke test needs Chrome and `unzip`. Set `CHROME_PATH` if Chrome is installed elsewhere. It runs the compiled package against a simulated host. Use the [manual checks](../ltrNpsGauge/tests/report.md) for Power BI formatting, report interactions and upgrades.

## Project map

| Location | Purpose |
| --- | --- |
| [src/visual.ts](../ltrNpsGauge/src/visual.ts) | Gauge geometry, score bands, rendering and host events |
| [src/mix.ts](../ltrNpsGauge/src/mix.ts) | Count validation, NPS calculation and segment geometry |
| [src/measures.ts](../ltrNpsGauge/src/measures.ts) | Scores, counts, targets, tooltips and drill-through identities |
| [src/settings.ts](../ltrNpsGauge/src/settings.ts) and [capabilities.json](../ltrNpsGauge/capabilities.json) | Format cards, field roles and data mappings |
| [stringResources](../ltrNpsGauge/stringResources/) | Localised strings for all five languages |
| [pbiviz.json](../ltrNpsGauge/pbiviz.json) | Visual identity, metadata, icon and version |

Preserve the visual GUID and saved formatting property names for upgrades. Keep all locale files in sync when introducing a new label. The historical Readiness Gauge was removed from Git and is ignored locally.

## Publish a release

1. Choose a version and update the [changelog](../CHANGELOG.md). If the version is already prepared, skip the bump.
2. From `ltrNpsGauge/`, run `npm version patch --no-git-tag-version` for a patch, or substitute the intended version. The version script updates the Power BI manifest with a fourth component of zero.
3. Run the build and tests above. Review the source, tests, documentation, package manifest, lockfile and Power BI manifest before committing. Keep generated packages out of Git.
4. Pushing a change to `ltrNpsGauge/package.json` on `main` triggers the [release workflow](../.github/workflows/release.yml). It builds and tests the package, then publishes the GitHub release if the tag has no existing release.
5. Check the tag and download the published package from [Releases](https://github.com/mylokaye/customer-voice-power-bi-viz/releases). [Historical LTR packages](https://github.com/mylokaye/customer-voice-power-bi-viz/releases/tag/ltr-historical) are retained separately.

## Preview and supporting files

Open [index.html](../index.html) locally in a browser to try LTR, NPS and Closed loop with colours and targets. For NPS Mix, use the packaged visual in Power BI. Its SVG previews and generated @2x PNG previews share the same gauge renderer. The standalone SVGs and Adaptive Card PNG assets contain fixed artwork.

- [LTR SVG](../ltr-score.svg) and [NPS SVG](../nps-score.svg) include named views for integer scores.
- [Adaptive Card template](../adaptive-card/ltr-card.json) uses the [LTR PNGs](../adaptive-card/). Supply `score` (integer 0–10), `category`, `customerName`, `submittedAt`, `accountName`, `comment` and `responseUrl`. The card host must allow images from `raw.githubusercontent.com`.
