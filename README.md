# LTR, NPS & Closed Loop Gauge

Download the [latest Power BI visual](https://github.com/mylokaye/power-bi-viz/releases/latest) and choose **Import a visual from a file** in Power BI. Bind one numeric measure to **Score** and choose the gauge mode. This visual has a separate GUID from Readiness Gauge. Existing Readiness Gauge instances require a separate visual and field binding to migrate.

| Mode | Scale | Classification |
| --- | --- | --- |
| Likelihood to recommend (LTR) | 0–10 | Below 7 Detractor, 7 to below 9 Passive, 9 and above Promoter |
| Net Promoter Score (NPS) | −100 to +100 | Up to 18 Off target, above 18 through 29 On target, above 29 Above target by default |
| Closed loop | 0–14 days by default | Up to 7 days On target by default, higher Off target |

Use score points for NPS and numeric days for Closed loop. The visual reads an already calculated measure. Classification uses the numeric value before display rounding. Set adequate precision in the model to show scores close to a boundary. The marker stops at the scale limits. Blank measures show No data.

## Report integration

Under **Gauge settings**, **Card surface → Auto** uses the host background to choose light or dark styling. It uses positive, neutral and negative palette colours when supplied. Saved colours and conditional formatting take precedence. High contrast overrides all three. Choose **Light** or **Dark** for a custom page background or to use the original colour defaults. Reports without a saved surface now use Auto.

**Font** defaults to Inter. A report theme can supply the visual-specific name `gaugeMode.fontFamily`. The visual does not assume the report's global font or inspect page wallpaper.

Below 210 px wide or 147 px high, compact mode hides the scale and removes the status pill background. At 360 × 252 px or larger, the measure name appears above the score. Intermediate sizes retain the original layout. The numeric value drives classification even when the model formats it as a percentage.

After building, run `node tests/package-smoke.mjs` in ltrNpsGauge with Chrome and unzip installed. Set CHROME_PATH for a nonstandard Chrome location. See the [Power BI regression fixture](ltrNpsGauge/tests/report.md) for Desktop and Service checks.

## Assets

Open [index.html](index.html) locally for colour and score previews. [ltr-score.svg](ltr-score.svg) and [nps-score.svg](nps-score.svg) contain named views for integer scores. Expand [the Adaptive Card template](adaptive-card/ltr-card.json) with an integer score from 0 to 10, category, customerName, submittedAt, accountName, comment and responseUrl. Its images use a pinned GitHub revision. The card host must allow raw.githubusercontent.com.

## Development and releases

Use Node 24. From the repository root run:

```sh
cd ltrNpsGauge
npm ci
npm start
```

Use Power BI's Developer Visual for live preview. Stop the server before packaging. Run `npm run build` in ltrNpsGauge for lint, type checking, version checks and packaging. The current package is copied to the ignored pbiviz-exports directory.

For the next release, update CHANGELOG.md at the root. Run `npm version patch --no-git-tag-version` inside ltrNpsGauge, then build. Commit the manifests, lockfile, source and release notes together. Pushing the version change to main triggers GitHub Actions to create the tag and release. Power BI uses the npm version with a fourth component of zero.

See [release notes](CHANGELOG.md) and [historical LTR packages](https://github.com/mylokaye/power-bi-viz/releases/tag/ltr-historical). The former Readiness Gauge is in [archived](archived/) and has its own release history.
